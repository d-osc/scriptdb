import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";

const getHomeDir = (): string => os.homedir();

const CF_API_BASE = "https://api.cloudflare.com/client/v4";
const BASE_DOMAIN_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
const TUNNEL_SECRET_RE = /^[0-9a-f]{64}$/i;

export interface CloudflareAccountSummary {
  id: string;
  label: string;
  accountId: string;
  tunnelId: string;
  domain: string;
  cnameTarget: string;
  connectedAt: string;
}

export interface PlatformCloudflareStatus {
  accountId: string;
  tunnelId: string;
  domain: string;
  cnameTarget: string;
}

export interface CloudflareDomainOption {
  id: string;
  label: string;
  domain: string;
  isDefault: boolean;
}

export interface CloudflareServerEndpoint {
  domain: string;
  database: string;
  websocket: string;
  api: string;
}

interface StoredCloudflareAccount {
  id: string;
  label: string;
  apiToken: string;
  accountId: string;
  tunnelId: string;
  tunnelSecret: string;
  domain: string;
  connectedAt: string;
}

interface CloudflareStore {
  version: 1;
  users: Record<string, StoredCloudflareAccount[]>;
}

interface CfResponse<T> {
  result: T | null;
  success: boolean;
  errors?: Array<{ message?: string; code?: number } | string>;
}

interface TunnelConfig {
  ingress: Array<{ hostname?: string; service: string; originRequest?: Record<string, unknown> }>;
  "warp-routing"?: { enabled: boolean };
}

interface TunnelConfigResponse {
  config: TunnelConfig;
}

export interface CloudflareManagerOptions {
  encryptionSecret: string;
  storagePath?: string;
  env?: NodeJS.ProcessEnv;
}

export class CloudflareManager {
  private readonly key: Buffer;
  private readonly storagePath: string;
  private readonly env: NodeJS.ProcessEnv;

  constructor(options: CloudflareManagerOptions) {
    this.key = createHash("sha256")
      .update(options.encryptionSecret || "scriptdb-cloudflare-development-secret", "utf8")
      .digest();
    this.storagePath = options.storagePath
      || path.join(getHomeDir(), ".scriptdb", "cloudflare-accounts.json");
    this.env = options.env || process.env;
  }

  list(userId: string): CloudflareAccountSummary[] {
    return this.getAccounts(userId).map((account) => this.toSummary(account));
  }

  getPlatformDefault(): PlatformCloudflareStatus | null {
    const accountId = String(
      this.env.CLOUDFLARE_ACCOUNT_ID || this.env.CF_ACCOUNT_ID || ""
    ).trim();
    const tunnelId = String(this.env.CLOUDFLARE_TUNNEL_ID || "").trim();
    const domain = String(this.env.APPS_BASE_DOMAIN || "").trim().toLowerCase();
    if (!accountId || !tunnelId || !domain || !BASE_DOMAIN_RE.test(domain)) return null;
    return { accountId, tunnelId, domain, cnameTarget: `${tunnelId}.cfargotunnel.com` };
  }

  listDomains(userId: string): CloudflareDomainOption[] {
    const platform = this.getPlatformDefault();
    const platformToken = String(
      this.env.CLOUDFLARE_API_TOKEN || this.env.CF_API_TOKEN || ""
    ).trim();
    const candidates: Array<Omit<CloudflareDomainOption, "isDefault">> = [
      ...(platform && platformToken ? [{
        id: "platform-default",
        label: "Base domain",
        domain: platform.domain,
      }] : []),
      ...this.getAccounts(userId).map((account) => ({
        id: account.id,
        label: account.label,
        domain: account.domain,
      })),
    ];
    const seen = new Set<string>();
    const unique = candidates.filter((entry) => {
      if (seen.has(entry.domain)) return false;
      seen.add(entry.domain);
      return true;
    });
    return unique.map((entry) => ({ ...entry, isDefault: entry.id === "platform-default" }));
  }

  resolveDomains(userId: string, requestedIds: string[]): CloudflareDomainOption[] {
    const available = this.listDomains(userId);
    if (available.length === 0) return [];
    const requested = new Set(requestedIds.map((id) => String(id || "").trim()).filter(Boolean));
    const known = new Set(available.map((entry) => entry.id));
    for (const id of requested) {
      if (!known.has(id)) throw new Error("One or more selected Cloudflare domains are unavailable.");
    }
    return available.filter((entry) => entry.isDefault || requested.has(entry.id));
  }

  async ensureDomainRouting(userId: string, domains: CloudflareDomainOption[]): Promise<void> {
    for (const domain of domains) {
      const target = this.domainTarget(userId, domain.id);
      if (!target || target.domain !== domain.domain) {
        throw new Error(`Cloudflare domain ${domain.domain} is unavailable.`);
      }
      await this.ensureHostnameRule(
        target.apiToken,
        target.accountId,
        target.tunnelId,
        `*.${target.domain}`
      );
      await this.ensureCnameRecord(
        target.apiToken,
        target.domain,
        `*.${target.domain}`,
        `${target.tunnelId}.cfargotunnel.com`,
        target.zoneId
      );
    }
  }

  async ensureServerRouting(
    userId: string,
    domains: CloudflareDomainOption[],
    server: {
      id: string;
      namespace: string;
      publicEndpoints: CloudflareServerEndpoint[];
    }
  ): Promise<void> {
    const origin = `${server.id}.${server.namespace}.svc.cluster.local`;
    const completed: Array<{
      target: NonNullable<ReturnType<CloudflareManager["domainTarget"]>>;
      hostname: string;
    }> = [];
    try {
      for (const endpoint of server.publicEndpoints) {
        const domain = domains.find((entry) => entry.domain === endpoint.domain);
        if (!domain) throw new Error(`Cloudflare domain ${endpoint.domain} is unavailable.`);
        const target = this.domainTarget(userId, domain.id);
        if (!target || target.domain !== endpoint.domain) {
          throw new Error(`Cloudflare domain ${endpoint.domain} is unavailable.`);
        }
        const routes = [
          { hostname: this.hostnameFromUrl(endpoint.database), service: `tcp://${origin}:9343` },
          { hostname: this.hostnameFromUrl(endpoint.websocket), service: `http://${origin}:9344` },
          { hostname: this.hostnameFromUrl(endpoint.api), service: `http://${origin}:9345` },
        ];
        for (const route of routes) {
          await this.ensureHostnameRule(
            target.apiToken,
            target.accountId,
            target.tunnelId,
            route.hostname,
            route.service
          );
          await this.ensureCnameRecord(
            target.apiToken,
            target.domain,
            route.hostname,
            `${target.tunnelId}.cfargotunnel.com`,
            target.zoneId
          );
          completed.push({ target, hostname: route.hostname });
        }
      }
    } catch (error) {
      for (const entry of completed.reverse()) {
        await this.removeHostnameRule(
          entry.target.apiToken,
          entry.target.accountId,
          entry.target.tunnelId,
          entry.hostname
        ).catch(() => undefined);
        await this.removeCnameRecord(
          entry.target.apiToken,
          entry.target.domain,
          entry.hostname
        ).catch(() => undefined);
      }
      throw error;
    }
  }

  async removeServerRouting(
    userId: string,
    endpoints: CloudflareServerEndpoint[]
  ): Promise<void> {
    const available = this.listDomains(userId);
    for (const endpoint of endpoints) {
      const domain = available.find((entry) => entry.domain === endpoint.domain);
      if (!domain) continue;
      const target = this.domainTarget(userId, domain.id);
      if (!target) continue;
      for (const hostname of [
        this.hostnameFromUrl(endpoint.database),
        this.hostnameFromUrl(endpoint.websocket),
        this.hostnameFromUrl(endpoint.api),
      ]) {
        await this.removeHostnameRule(
          target.apiToken,
          target.accountId,
          target.tunnelId,
          hostname
        );
        await this.removeCnameRecord(target.apiToken, target.domain, hostname);
      }
    }
  }

  async add(
    userId: string,
    input: {
      apiToken: string;
      label?: string;
      domain: string;
      tunnelId?: string;
      tunnelSecret?: string;
    }
  ): Promise<CloudflareAccountSummary> {
    const apiToken = String(input.apiToken || "").trim();
    if (apiToken.length < 16) throw new Error("Cloudflare API token looks invalid (too short).");
    const domain = this.validateDomain(input.domain);
    const label = String(input.label || "").trim() || `Account ${new Date().toLocaleDateString()}`;
    const adopting = Boolean(input.tunnelId || input.tunnelSecret);
    if (adopting && (!input.tunnelId || !input.tunnelSecret)) {
      throw new Error("Tunnel ID and Tunnel Secret must both be provided when using an existing tunnel.");
    }
    if (input.tunnelSecret && !TUNNEL_SECRET_RE.test(input.tunnelSecret.trim())) {
      throw new Error("Tunnel Secret must be 64 hexadecimal characters.");
    }

    await this.verifyApiToken(apiToken);
    const accountId = await this.resolveAccountId(apiToken);
    const accounts = this.getAccounts(userId);
    const duplicate = accounts.find((account) => account.accountId === accountId);
    if (duplicate) {
      throw new Error(`Cloudflare account ${accountId.slice(0, 8)} is already connected as “${duplicate.label}”.`);
    }

    const id = randomUUID();
    let tunnelId = String(input.tunnelId || "").trim();
    let tunnelSecret = String(input.tunnelSecret || "").trim();
    let createdTunnel = false;
    if (adopting) {
      await this.lookupTunnel(apiToken, accountId, tunnelId);
    } else {
      const created = await this.createTunnel(apiToken, accountId, userId, id);
      tunnelId = created.tunnelId;
      tunnelSecret = created.tunnelSecret;
      createdTunnel = true;
    }

    const tunnelToken = this.deriveTunnelToken(accountId, tunnelId, tunnelSecret);
    try {
      await this.ensureConnector(userId, id, tunnelToken);
      await this.ensureHostnameRule(apiToken, accountId, tunnelId, `*.${domain}`);
      await this.ensureCnameRecord(
        apiToken,
        domain,
        `*.${domain}`,
        `${tunnelId}.cfargotunnel.com`
      );
    } catch (error) {
      await this.removeConnector(userId, id).catch(() => undefined);
      if (createdTunnel) await this.deleteTunnel(apiToken, accountId, tunnelId).catch(() => undefined);
      throw error;
    }

    const record: StoredCloudflareAccount = {
      id,
      label,
      apiToken: this.encrypt(apiToken),
      accountId,
      tunnelId,
      tunnelSecret: this.encrypt(tunnelSecret),
      domain,
      connectedAt: new Date().toISOString(),
    };
    this.setAccounts(userId, [...accounts, record]);
    return this.toSummary(record);
  }

  async update(
    userId: string,
    id: string,
    patch: {
      label?: string;
      apiToken?: string;
      domain?: string;
      tunnelId?: string;
      tunnelSecret?: string;
    }
  ): Promise<CloudflareAccountSummary> {
    const accounts = this.getAccounts(userId);
    const index = accounts.findIndex((account) => account.id === id);
    if (index < 0) throw new Error("Cloudflare account not found.");
    const current = accounts[index]!;
    let apiToken = this.decrypt(current.apiToken);
    let tunnelSecret = this.decrypt(current.tunnelSecret);
    let tunnelId = current.tunnelId;
    let domain = current.domain;

    if (patch.apiToken?.trim()) {
      const replacement = patch.apiToken.trim();
      await this.verifyApiToken(replacement);
      const replacementAccountId = await this.resolveAccountId(replacement);
      if (replacementAccountId !== current.accountId) {
        throw new Error("The replacement API token belongs to a different Cloudflare account.");
      }
      apiToken = replacement;
    }
    if (patch.tunnelSecret?.trim()) {
      const replacement = patch.tunnelSecret.trim();
      if (!TUNNEL_SECRET_RE.test(replacement)) {
        throw new Error("Tunnel Secret must be 64 hexadecimal characters.");
      }
      tunnelSecret = replacement;
    }
    if (patch.tunnelId?.trim() && patch.tunnelId.trim() !== current.tunnelId) {
      tunnelId = patch.tunnelId.trim();
      await this.lookupTunnel(apiToken, current.accountId, tunnelId);
    }
    if (patch.domain?.trim()) {
      const replacement = this.validateDomain(patch.domain);
      if (replacement !== current.domain) {
        await this.removeHostnameRule(apiToken, current.accountId, current.tunnelId, `*.${current.domain}`);
        await this.removeCnameRecord(apiToken, current.domain, `*.${current.domain}`).catch(() => undefined);
        await this.ensureHostnameRule(apiToken, current.accountId, tunnelId, `*.${replacement}`);
        await this.ensureCnameRecord(
          apiToken,
          replacement,
          `*.${replacement}`,
          `${tunnelId}.cfargotunnel.com`
        );
        domain = replacement;
      }
    }

    const next: StoredCloudflareAccount = {
      ...current,
      label: patch.label?.trim() || current.label,
      apiToken: this.encrypt(apiToken),
      tunnelId,
      tunnelSecret: this.encrypt(tunnelSecret),
      domain,
    };
    if (tunnelId !== current.tunnelId || patch.tunnelSecret?.trim()) {
      await this.ensureConnector(
        userId,
        id,
        this.deriveTunnelToken(current.accountId, tunnelId, tunnelSecret)
      );
      await this.ensureCnameRecord(
        apiToken,
        domain,
        `*.${domain}`,
        `${tunnelId}.cfargotunnel.com`
      );
    }
    accounts[index] = next;
    this.setAccounts(userId, accounts);
    return this.toSummary(next);
  }

  async remove(userId: string, id: string): Promise<void> {
    const accounts = this.getAccounts(userId);
    const account = accounts.find((entry) => entry.id === id);
    if (!account) return;
    const apiToken = this.decrypt(account.apiToken);
    await this.removeHostnameRule(
      apiToken,
      account.accountId,
      account.tunnelId,
      `*.${account.domain}`
    ).catch(() => undefined);
    await this.removeCnameRecord(apiToken, account.domain, `*.${account.domain}`).catch(() => undefined);
    await this.deleteTunnel(apiToken, account.accountId, account.tunnelId).catch(() => undefined);
    await this.removeConnector(userId, id).catch(() => undefined);
    this.setAccounts(userId, accounts.filter((entry) => entry.id !== id));
  }

  async rotateTunnelSecret(apiTokenRaw: string, tunnelIdRaw: string) {
    const apiToken = apiTokenRaw.trim();
    const tunnelId = tunnelIdRaw.trim();
    if (!apiToken || !tunnelId) throw new Error("API token and Tunnel ID are required.");
    const accountId = await this.resolveAccountId(apiToken);
    const existing = await this.cfApiCall<{ name?: string }>(
      apiToken,
      "GET",
      `/accounts/${accountId}/cfd_tunnel/${tunnelId}`
    );
    const tunnelName = existing.result?.name;
    if (!tunnelName) throw new Error("Cloudflare returned a tunnel without a name.");
    const tunnelSecret = randomBytes(32).toString("hex");
    await this.cfApiCall(
      apiToken,
      "PATCH",
      `/accounts/${accountId}/cfd_tunnel/${tunnelId}`,
      { name: tunnelName, tunnel_secret: tunnelSecret }
    );
    return { tunnelSecret, tunnelName, cnameTarget: `${tunnelId}.cfargotunnel.com` };
  }

  private validateDomain(raw: string): string {
    let domain = String(raw || "").trim().toLowerCase();
    if (domain.startsWith("*.")) domain = domain.slice(2);
    if (!domain || domain.length > 253 || !BASE_DOMAIN_RE.test(domain)) {
      throw new Error("Domain must be a valid base domain such as example.com.");
    }
    return domain;
  }

  private async verifyApiToken(apiToken: string): Promise<void> {
    const response = await this.cfApiCall<{ status?: string }>(apiToken, "GET", "/user/tokens/verify");
    if (response.result?.status !== "active") {
      throw new Error(`Cloudflare token is ${response.result?.status || "not active"}.`);
    }
  }

  private async resolveAccountId(apiToken: string): Promise<string> {
    try {
      const response = await this.cfApiCall<Array<{ id?: string }>>(apiToken, "GET", "/accounts");
      const id = response.result?.[0]?.id;
      if (id) return id;
    } catch {
      // Scoped tokens can be unable to list accounts; use their first visible zone.
    }
    const response = await this.cfApiCall<Array<{ account?: { id?: string } }>>(apiToken, "GET", "/zones");
    const id = response.result?.[0]?.account?.id;
    if (!id) throw new Error("Cloudflare token has no accessible account or zone.");
    return id;
  }

  private async createTunnel(apiToken: string, accountId: string, userId: string, id: string) {
    const tunnelSecret = randomBytes(32).toString("hex");
    const suffix = createHash("sha256").update(userId).digest("hex").slice(0, 8);
    const response = await this.cfApiCall<Array<{ id?: string }> | { id?: string }>(
      apiToken,
      "POST",
      `/accounts/${accountId}/cfd_tunnel`,
      {
        name: `scriptdb-${suffix}-${id.replace(/-/g, "").slice(0, 8)}`,
        tunnel_secret: tunnelSecret,
        is_remote_modified: false,
      }
    );
    const result = response.result;
    const tunnelId = Array.isArray(result) ? result[0]?.id : result?.id;
    if (!tunnelId) throw new Error("Cloudflare created the tunnel but did not return its ID.");
    return { tunnelId, tunnelSecret };
  }

  private async lookupTunnel(apiToken: string, accountId: string, tunnelId: string): Promise<void> {
    await this.cfApiCall(apiToken, "GET", `/accounts/${accountId}/cfd_tunnel/${tunnelId}`);
  }

  private async deleteTunnel(apiToken: string, accountId: string, tunnelId: string): Promise<void> {
    await this.cfApiCall(apiToken, "DELETE", `/accounts/${accountId}/cfd_tunnel/${tunnelId}`);
  }

  private async ensureHostnameRule(
    apiToken: string,
    accountId: string,
    tunnelId: string,
    hostname: string,
    serviceOverride?: string
  ): Promise<void> {
    // Newly created tunnels return 404 on GET /configurations until the first
    // PUT seeds an initial config. Treat that case as an empty ingress list.
    let config: { ingress?: Array<{ hostname?: string; service: string }> } | undefined;
    try {
      const response = await this.cfApiCall<TunnelConfigResponse>(
        apiToken,
        "GET",
        `/accounts/${accountId}/cfd_tunnel/${tunnelId}/configurations`
      );
      config = response.result?.config;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/failed \(404\)/.test(message)) throw error;
      config = { ingress: [] };
    }
    if (!config) throw new Error("Cloudflare tunnel configuration is unavailable.");
    const ingress = config.ingress || [];
    const service = serviceOverride || String(
      this.env.SCRIPTDB_CLOUDFLARE_ORIGIN_SERVICE
      || "http://ingress-nginx-controller.ingress-nginx.svc.cluster.local:80"
    );
    const existingIndex = ingress.findIndex((rule) => rule.hostname === hostname);
    if (existingIndex >= 0) {
      if (ingress[existingIndex]?.service === service) return;
      const next = ingress.map((rule, index) => index === existingIndex
        ? { ...rule, hostname, service }
        : rule
      );
      await this.cfApiCall(
        apiToken,
        "PUT",
        `/accounts/${accountId}/cfd_tunnel/${tunnelId}/configurations`,
        { config: { ...config, ingress: next } }
      );
      return;
    }
    const wildcard = ingress.findIndex((rule) => rule.hostname?.startsWith("*."));
    const catchAll = ingress.findIndex(
      (rule) => !rule.hostname || rule.service.startsWith("http_status:")
    );
    const insertAt = wildcard >= 0 ? wildcard : catchAll;
    const rule = { hostname, service };
    const next = insertAt >= 0
      ? [...ingress.slice(0, insertAt), rule, ...ingress.slice(insertAt)]
      : [...ingress, rule, { service: "http_status:404" }];
    await this.cfApiCall(
      apiToken,
      "PUT",
      `/accounts/${accountId}/cfd_tunnel/${tunnelId}/configurations`,
      { config: { ...config, ingress: next } }
    );
  }

  private async removeHostnameRule(
    apiToken: string,
    accountId: string,
    tunnelId: string,
    hostname: string
  ): Promise<void> {
    const response = await this.cfApiCall<TunnelConfigResponse>(
      apiToken,
      "GET",
      `/accounts/${accountId}/cfd_tunnel/${tunnelId}/configurations`
    );
    const config = response.result?.config;
    if (!config || !config.ingress.some((rule) => rule.hostname === hostname)) return;
    await this.cfApiCall(
      apiToken,
      "PUT",
      `/accounts/${accountId}/cfd_tunnel/${tunnelId}/configurations`,
      { config: { ...config, ingress: config.ingress.filter((rule) => rule.hostname !== hostname) } }
    );
  }

  private domainTarget(userId: string, id: string): {
    apiToken: string;
    accountId: string;
    tunnelId: string;
    domain: string;
    zoneId?: string;
  } | null {
    if (id === "platform-default") {
      const platform = this.getPlatformDefault();
      const apiToken = String(
        this.env.CLOUDFLARE_API_TOKEN || this.env.CF_API_TOKEN || ""
      ).trim();
      if (!platform || !apiToken) return null;
      return {
        apiToken,
        accountId: platform.accountId,
        tunnelId: platform.tunnelId,
        domain: platform.domain,
        zoneId: String(this.env.CLOUDFLARE_ZONE_ID || "").trim() || undefined,
      };
    }
    const account = this.getAccounts(userId).find((entry) => entry.id === id);
    if (!account) return null;
    return {
      apiToken: this.decrypt(account.apiToken),
      accountId: account.accountId,
      tunnelId: account.tunnelId,
      domain: account.domain,
    };
  }

  private async resolveZoneIdForDomain(apiToken: string, domain: string): Promise<string> {
    const response = await this.cfApiCall<Array<{ id?: string; name?: string }>>(
      apiToken,
      "GET",
      `/zones?name=${encodeURIComponent(domain)}`
    );
    const zone = response.result?.find((entry) => entry.name === domain) || response.result?.[0];
    if (!zone?.id) throw new Error(`Cloudflare zone ${domain} is unavailable to this API token.`);
    return zone.id;
  }

  private async ensureCnameRecord(
    apiToken: string,
    domain: string,
    hostname: string,
    target: string,
    knownZoneId?: string
  ): Promise<void> {
    const zoneId = knownZoneId || await this.resolveZoneIdForDomain(apiToken, domain);
    const response = await this.cfApiCall<Array<{
      id?: string;
      content?: string;
      proxied?: boolean;
    }>>(
      apiToken,
      "GET",
      `/zones/${zoneId}/dns_records?type=CNAME&name=${encodeURIComponent(hostname)}`
    );
    const existing = response.result?.[0];
    const payload = {
      type: "CNAME",
      name: hostname,
      content: target,
      proxied: true,
      ttl: 1,
      comment: "Managed by ScriptDB",
    };
    if (!existing?.id) {
      await this.cfApiCall(apiToken, "POST", `/zones/${zoneId}/dns_records`, payload);
      return;
    }
    if (existing.content === target && existing.proxied === true) return;
    await this.cfApiCall(apiToken, "PUT", `/zones/${zoneId}/dns_records/${existing.id}`, payload);
  }

  private async removeCnameRecord(
    apiToken: string,
    domain: string,
    hostname: string
  ): Promise<void> {
    const zoneId = await this.resolveZoneIdForDomain(apiToken, domain);
    const response = await this.cfApiCall<Array<{ id?: string }>>(
      apiToken,
      "GET",
      `/zones/${zoneId}/dns_records?type=CNAME&name=${encodeURIComponent(hostname)}`
    );
    for (const record of response.result || []) {
      if (record.id) {
        await this.cfApiCall(apiToken, "DELETE", `/zones/${zoneId}/dns_records/${record.id}`);
      }
    }
  }

  private hostnameFromUrl(raw: string): string {
    const hostname = new URL(raw).hostname.trim().toLowerCase();
    if (!hostname || !BASE_DOMAIN_RE.test(hostname)) {
      throw new Error(`Cloudflare hostname ${hostname || "<empty>"} is invalid.`);
    }
    return hostname;
  }

  private async cfApiCall<T = unknown>(
    apiToken: string,
    method: string,
    apiPath: string,
    body?: unknown
  ): Promise<CfResponse<T>> {
    const response = await fetch(`${CF_API_BASE}${apiPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${apiToken}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const parsed = await response.json().catch(() => null) as CfResponse<T> | null;
    if (!response.ok || !parsed?.success) {
      const message = parsed?.errors?.map((error) =>
        typeof error === "string" ? error : error.message || `Error ${error.code || ""}`
      ).join("; ");
      throw new Error(`Cloudflare ${method} ${apiPath} failed (${response.status})${message ? `: ${message}` : ""}.`);
    }
    return parsed;
  }

  private deriveTunnelToken(accountId: string, tunnelId: string, tunnelSecret: string): string {
    return Buffer.from(JSON.stringify({ a: accountId, t: tunnelId, s: tunnelSecret }), "utf8").toString("base64");
  }

  private connectorNames(userId: string, accountId: string) {
    const user = createHash("sha256").update(userId).digest("hex").slice(0, 8);
    const account = accountId.replace(/-/g, "").slice(0, 8);
    return {
      deployment: `cloudflared-${user}-${account}`,
      secret: `cloudflared-token-${user}-${account}`,
    };
  }

  private k8sEnabled(): boolean {
    return !/^(0|false|no)$/i.test(String(this.env.SCRIPTDB_CLOUDFLARE_K8S_ENABLED ?? "true"));
  }

  private async ensureConnector(userId: string, accountId: string, tunnelToken: string): Promise<void> {
    if (!this.k8sEnabled()) return;
    await this.assertScriptDBContext();
    const names = this.connectorNames(userId, accountId);
    await this.kubectlApply({
      apiVersion: "v1",
      kind: "Namespace",
      metadata: { name: "cloudflared", labels: { "app.kubernetes.io/part-of": "scriptdb" } },
    });
    await this.kubectlApply({
      apiVersion: "v1",
      kind: "Secret",
      metadata: { name: names.secret, namespace: "cloudflared" },
      type: "Opaque",
      stringData: { token: tunnelToken },
    });
    const labels = {
      "app.kubernetes.io/name": "cloudflared",
      "app.kubernetes.io/part-of": "scriptdb",
      "scriptdb/account-id": accountId,
    };
    const tunnelTokenHash = createHash("sha256").update(tunnelToken).digest("hex").slice(0, 16);
    await this.kubectlApply({
      apiVersion: "apps/v1",
      kind: "Deployment",
      metadata: { name: names.deployment, namespace: "cloudflared", labels },
      spec: {
        replicas: 1,
        selector: { matchLabels: { "scriptdb/account-id": accountId } },
        template: {
          metadata: { labels, annotations: { "scriptdb/tunnel-token-hash": tunnelTokenHash } },
          spec: {
            containers: [{
              name: "cloudflared",
              image: "cloudflare/cloudflared:2024.10.0",
              args: ["tunnel", "--no-autoupdate", "--metrics", "0.0.0.0:2000", "run"],
              env: [{ name: "TUNNEL_TOKEN", valueFrom: { secretKeyRef: { name: names.secret, key: "token" } } }],
              ports: [{ name: "metrics", containerPort: 2000 }],
              readinessProbe: { httpGet: { path: "/metrics", port: "metrics" }, initialDelaySeconds: 5, periodSeconds: 10 },
              livenessProbe: { httpGet: { path: "/metrics", port: "metrics" }, initialDelaySeconds: 10, periodSeconds: 30 },
              resources: { requests: { cpu: "50m", memory: "32Mi" }, limits: { cpu: "200m", memory: "128Mi" } },
              securityContext: { runAsNonRoot: true, runAsUser: 65532, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, capabilities: { drop: ["ALL"] } },
              volumeMounts: [{ name: "tmp", mountPath: "/tmp" }],
            }],
            volumes: [{ name: "tmp", emptyDir: {} }],
          },
        },
      },
    });
  }

  private async removeConnector(userId: string, accountId: string): Promise<void> {
    if (!this.k8sEnabled()) return;
    await this.assertScriptDBContext();
    const names = this.connectorNames(userId, accountId);
    await this.runKubectl([
      "delete", "deployment", names.deployment,
      "secret", names.secret,
      "-n", "cloudflared", "--ignore-not-found=true",
    ]);
  }

  private async kubectlApply(manifest: unknown): Promise<void> {
    await this.runKubectl(["apply", "-f", "-"], `${JSON.stringify(manifest)}\n`);
  }

  private async assertScriptDBContext(): Promise<void> {
    const clusterName = String(this.env.SCRIPTDB_CLUSTER_NAME || "scriptdb").trim();
    if (!/^scriptdb(?:-[a-z0-9-]+)?$/.test(clusterName)) {
      throw new Error(
        `Refusing Kubernetes mutation: ${clusterName || "<empty>"} is not a ScriptDB cluster name.`
      );
    }
    const expected = `k3d-${clusterName}`;
    const actual = (await this.captureKubectl(["config", "current-context"])).trim();
    if (actual !== expected) {
      throw new Error(
        `Refusing Kubernetes mutation: ScriptDB expected context ${expected}, but kubeconfig points to ${actual || "<none>"}.`
      );
    }
  }

  private kubectlInvocation(args: string[]): string[] {
    const kubeconfig = String(this.env.SCRIPTDB_KUBECONFIG || "").trim();
    if (!kubeconfig) {
      throw new Error(
        "SCRIPTDB_KUBECONFIG is required for Cloudflare Kubernetes operations. Global kubeconfig access is disabled."
      );
    }
    return ["--kubeconfig", path.resolve(kubeconfig), ...args];
  }

  private captureKubectl(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      let isolatedArgs: string[];
      try {
        isolatedArgs = this.kubectlInvocation(args);
      } catch (error) {
        reject(error);
        return;
      }
      const child = spawn("kubectl", isolatedArgs, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
      let stdout = "";
      let stderr = "";
      child.stdout.on("data", (chunk) => { stdout += String(chunk); });
      child.stderr.on("data", (chunk) => { stderr += String(chunk); });
      child.on("error", (error) => reject(new Error(`Could not run kubectl: ${error.message}`)));
      child.on("close", (code) => code === 0
        ? resolve(stdout)
        : reject(new Error(`kubectl ${args[0]} failed: ${stderr.trim() || `exit ${code}`}`))
      );
    });
  }

  private runKubectl(args: string[], input?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      let isolatedArgs: string[];
      try {
        isolatedArgs = this.kubectlInvocation(args);
      } catch (error) {
        reject(error);
        return;
      }
      const child = spawn("kubectl", isolatedArgs, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
      let stderr = "";
      child.stderr.on("data", (chunk) => { stderr += String(chunk); });
      child.on("error", (error) => reject(new Error(`Could not run kubectl: ${error.message}`)));
      child.on("close", (code) => code === 0
        ? resolve()
        : reject(new Error(`kubectl ${args[0]} failed: ${stderr.trim() || `exit ${code}`}`))
      );
      if (input) child.stdin.end(input);
      else child.stdin.end();
    });
  }

  private toSummary(account: StoredCloudflareAccount): CloudflareAccountSummary {
    return {
      id: account.id,
      label: account.label,
      accountId: account.accountId,
      tunnelId: account.tunnelId,
      domain: account.domain,
      cnameTarget: `${account.tunnelId}.cfargotunnel.com`,
      connectedAt: account.connectedAt,
    };
  }

  private encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    return [iv, encrypted, cipher.getAuthTag()].map((part) => part.toString("base64")).join(":");
  }

  private decrypt(value: string): string {
    const [ivRaw, encryptedRaw, tagRaw] = value.split(":");
    if (!ivRaw || !encryptedRaw || !tagRaw) throw new Error("Stored Cloudflare secret is malformed.");
    const decipher = createDecipheriv("aes-256-gcm", this.key, Buffer.from(ivRaw, "base64"));
    decipher.setAuthTag(Buffer.from(tagRaw, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedRaw, "base64")),
      decipher.final(),
    ]).toString("utf8");
  }

  private readStore(): CloudflareStore {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, "utf8")) as CloudflareStore;
      if (parsed?.version === 1 && parsed.users && typeof parsed.users === "object") return parsed;
    } catch (error: any) {
      if (error?.code !== "ENOENT") throw error;
    }
    return { version: 1, users: {} };
  }

  private getAccounts(userId: string): StoredCloudflareAccount[] {
    return [...(this.readStore().users[userId] || [])];
  }

  private setAccounts(userId: string, accounts: StoredCloudflareAccount[]): void {
    const store = this.readStore();
    store.users[userId] = accounts;
    fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
    const temporary = `${this.storagePath}.${process.pid}.tmp`;
    fs.writeFileSync(temporary, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 });
    fs.renameSync(temporary, this.storagePath);
  }
}
