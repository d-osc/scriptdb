import { createHash, randomBytes } from "node:crypto";
import * as path from "node:path";
import { spawn } from "node:child_process";

const DNS_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const STORAGE_RE = /^[1-9][0-9]*(?:Mi|Gi|Ti|Mib|Gib|Tib)$/;

export interface ScriptDBServerUser {
  username: string;
  password: string;
}

export interface CreateScriptDBServerInput {
  name: string;
  ownerName?: string;
  image?: string;
  storageSize?: string;
  memoryMi?: number;
  cpuM?: number;
  authMode?: "none" | "users";
  users?: ScriptDBServerUser[];
  domains?: string[];
  corsAllowOrigins?: string[];
}

export interface UpdateScriptDBServerInput {
  memoryMi?: number;
  cpuM?: number;
  storageSize?: string;
  authMode?: "none" | "users";
  users?: ScriptDBServerUser[];
  domains?: string[];
  corsAllowOrigins?: string[];
}

export interface ScriptDBServerPublicEndpoint {
  domain: string;
  database: string;
  websocket: string;
  api: string;
}

export interface ScriptDBServerSummary {
  id: string;
  name: string;
  image: string;
  authMode: "none" | "users";
  userCount: number;
  storageSize: string;
  status: "running" | "starting" | "stopped";
  readyReplicas: number;
  replicas: number;
  createdAt: string;
  corsAllowOrigins: string[];
  endpoints: {
    database: string;
    websocket: string;
    api: string;
  };
  publicEndpoints: ScriptDBServerPublicEndpoint[];
  resources: {
    memoryMi: number | null;
    cpuM: number | null;
  };
}

export interface ScriptDBServerLimits {
  perServerMemoryMi: number | null;
  perServerCpuM: number | null;
  maxMemoryMi: number | null;
  maxCpuM: number | null;
  maxServers: number | null;
  maxStorageGi: number | null;
}

export interface ScriptDBServerUsage {
  servers: number;
  memoryMi: number;
  cpuM: number;
  storageGi: number;
}

export interface ScriptDBServerList {
  servers: ScriptDBServerSummary[];
  defaults: {
    image: string;
    storageSize: string;
    memoryMi: number;
    cpuM: number;
    namespace: string;
  };
  quota: {
    limits: ScriptDBServerLimits;
    usage: ScriptDBServerUsage;
  };
}

type KubernetesList<T> = { items?: T[] };
export type ScriptDBQuotaFailure = {
  ok: false;
  resource: keyof ScriptDBServerLimits;
  limit: number;
  used: number;
  requested: number;
  message: string;
};

export class ScriptDBQuotaExceededError extends Error {
  readonly result: ScriptDBQuotaFailure;

  constructor(result: ScriptDBQuotaFailure) {
    super(result.message);
    this.name = "ScriptDBQuotaExceededError";
    this.result = result;
  }
}

type StatefulSetResource = {
  metadata?: {
    name?: string;
    creationTimestamp?: string;
    labels?: Record<string, string>;
    annotations?: Record<string, string>;
  };
  spec?: {
    replicas?: number;
    template?: {
      spec?: {
        containers?: Array<{
          image?: string;
          resources?: {
            limits?: { cpu?: string; memory?: string };
            requests?: { cpu?: string; memory?: string };
          };
        }>;
      };
    };
    volumeClaimTemplates?: Array<{ spec?: { resources?: { requests?: { storage?: string } } } }>;
  };
  status?: { readyReplicas?: number; replicas?: number };
};

export class ScriptDBServerManager {
  private readonly env: NodeJS.ProcessEnv;
  private readonly userLocks = new Map<string, Promise<void>>();

  constructor(env: NodeJS.ProcessEnv = process.env) {
    this.env = env;
  }

  async list(userId: string): Promise<ScriptDBServerList> {
    await this.assertScriptDBContext();
    const namespace = this.namespace();
    const owner = this.ownerId(userId);
    const resources = await this.listResources(namespace, owner);
    const limits = this.limits();
    const servers = resources
      .map((resource) => this.toSummary(resource, namespace))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      servers,
      defaults: {
        image: this.defaultImage(),
        storageSize: this.storageDisplayValue(this.defaultStorageSize()),
        memoryMi: this.defaultMemoryMi(limits),
        cpuM: this.defaultCpuM(limits),
        namespace,
      },
      quota: {
        limits,
        usage: this.computeUsage(resources),
      },
    };
  }

  async create(userId: string, input: CreateScriptDBServerInput): Promise<ScriptDBServerSummary> {
    return this.withUserLock(userId, () => this.createUnlocked(userId, input));
  }

  async update(
    userId: string,
    id: string,
    patch: UpdateScriptDBServerInput
  ): Promise<ScriptDBServerSummary> {
    return this.withUserLock(userId, () => this.updateUnlocked(userId, id, patch));
  }

  private async createUnlocked(
    userId: string,
    input: CreateScriptDBServerInput
  ): Promise<ScriptDBServerSummary> {
    await this.assertScriptDBContext();
    const namespace = this.namespace();
    const owner = this.ownerId(userId);
    const name = this.validateName(input.name);
    const resourceName = this.resourceName(owner, name);
    const image = this.validateImage(input.image || this.defaultImage());
    const storageSize = this.validateStorageSize(input.storageSize || this.defaultStorageSize());
    const limits = this.limits();
    const memoryMi = this.validateResourceSpec(
      input.memoryMi ?? this.defaultMemoryMi(limits),
      "Memory"
    );
    const cpuM = this.validateResourceSpec(
      input.cpuM ?? this.defaultCpuM(limits),
      "CPU"
    );
    const authMode = input.authMode === "users" ? "users" : "none";
    const users = authMode === "users" ? this.validateUsers(input.users || []) : [];
    const domains = this.validateDomains(input.domains || []);
    const corsAllowOrigins = this.validateCorsAllowOrigins([
      ...this.defaultCorsOrigin(),
      ...(input.corsAllowOrigins || []),
    ]);
    const publicPrefix = this.publicPrefix(input.ownerName || userId);

    const resources = await this.listResources(namespace, owner);
    if (resources.some((resource) => resource.metadata?.name === resourceName)) {
      throw new Error(`A server named "${name}" already exists.`);
    }
    const usage = this.computeUsage(resources);
    this.assertWithinQuota(limits, usage, {
      servers: 1,
      memoryMi,
      cpuM,
      storageGi: this.storageToGi(storageSize),
    });

    const labels = {
      "app.kubernetes.io/name": "scriptdb-server",
      "app.kubernetes.io/part-of": "scriptdb",
      "app.kubernetes.io/instance": resourceName,
      "scriptdb.io/managed-by": "server-manager",
      "scriptdb.io/owner": owner,
    };
    const annotations = {
      "scriptdb.io/display-name": name,
      "scriptdb.io/auth-mode": authMode,
      "scriptdb.io/user-count": String(users.length),
      "scriptdb.io/storage-size": storageSize,
      "scriptdb.io/domains": JSON.stringify(domains),
      "scriptdb.io/cors-allow-origins": JSON.stringify(corsAllowOrigins),
      "scriptdb.io/public-prefix": publicPrefix,
      "scriptdb.io/memory-mi": String(memoryMi),
      "scriptdb.io/cpu-m": String(cpuM),
    };
    const usersJson = JSON.stringify(users.map((user) => ({
      username: user.username,
      password: user.password,
    })));
    const jwtSecret = String(
      this.env.SCRIPTDB_JWT_SECRET || "default-dev-secret-change-in-production"
    ).trim();

    const manifest = {
      apiVersion: "v1",
      kind: "List",
      items: [
        {
          apiVersion: "v1",
          kind: "Secret",
          metadata: { name: `${resourceName}-auth`, namespace, labels },
          type: "Opaque",
          stringData: { SCRIPTDB_USERS_JSON: usersJson, SCRIPTDB_JWT_SECRET: jwtSecret },
        },
        {
          apiVersion: "v1",
          kind: "Service",
          metadata: { name: resourceName, namespace, labels, annotations },
          spec: {
            type: "ClusterIP",
            selector: { "app.kubernetes.io/instance": resourceName },
            ports: [
              { name: "database", port: 9343, targetPort: "database" },
              { name: "websocket", port: 9344, targetPort: "websocket" },
              { name: "api", port: 9345, targetPort: "api" },
            ],
          },
        },
        ...(domains.length > 0 ? [{
          apiVersion: "networking.k8s.io/v1",
          kind: "Ingress",
          metadata: {
            name: resourceName,
            namespace,
            labels,
            annotations: {
              ...annotations,
              "nginx.ingress.kubernetes.io/proxy-read-timeout": "3600",
              "nginx.ingress.kubernetes.io/proxy-send-timeout": "3600",
            },
          },
          spec: {
            ingressClassName: "nginx",
            rules: domains.flatMap((domain) => [
              {
                host: `${publicPrefix}-dbws-scriptdb.${domain}`,
                http: {
                  paths: [{
                    path: "/",
                    pathType: "Prefix",
                    backend: { service: { name: resourceName, port: { name: "websocket" } } },
                  }],
                },
              },
              {
                host: `${publicPrefix}-api-scriptdb.${domain}`,
                http: {
                  paths: [{
                    path: "/",
                    pathType: "Prefix",
                    backend: { service: { name: resourceName, port: { name: "api" } } },
                  }],
                },
              },
            ]),
          },
        }] : []),
        {
          apiVersion: "apps/v1",
          kind: "StatefulSet",
          metadata: { name: resourceName, namespace, labels, annotations },
          spec: {
            serviceName: resourceName,
            replicas: 1,
            selector: { matchLabels: { "app.kubernetes.io/instance": resourceName } },
            template: {
              metadata: { labels, annotations },
              spec: {
                serviceAccountName: "scriptdb-runner",
                terminationGracePeriodSeconds: 20,
                containers: [{
                  name: "scriptdb",
                  image,
                  imagePullPolicy: "Always",
                  ports: [
                    { name: "database", containerPort: 9343 },
                    { name: "websocket", containerPort: 9344 },
                    { name: "api", containerPort: 9345 },
                  ],
                  env: [
                    { name: "SCRIPTDB_HOST", value: "0.0.0.0" },
                    { name: "SCRIPTDB_PORT", value: "9343" },
                    { name: "SCRIPTDB_WS_PORT", value: "9344" },
                    { name: "SCRIPTDB_API_PORT", value: "9345" },
                    { name: "SCRIPTDB_AUTH_MODE", value: authMode },
                    {
                      name: "SCRIPTDB_USERS_JSON",
                      valueFrom: { secretKeyRef: { name: `${resourceName}-auth`, key: "SCRIPTDB_USERS_JSON" } },
                    },
                    {
                      name: "SCRIPTDB_JWT_SECRET",
                      valueFrom: { secretKeyRef: { name: `${resourceName}-auth`, key: "SCRIPTDB_JWT_SECRET" } },
                    },
                    { name: "SCRIPTDB_CORS_ALLOW_ORIGINS", value: corsAllowOrigins.join(",") },
                  ],
                  readinessProbe: {
                    tcpSocket: { port: "database" },
                    initialDelaySeconds: 5,
                    periodSeconds: 10,
                  },
                  livenessProbe: {
                    tcpSocket: { port: "database" },
                    initialDelaySeconds: 20,
                    periodSeconds: 20,
                  },
                  resources: {
                    requests: {
                      cpu: `${Math.min(100, cpuM)}m`,
                      memory: `${Math.min(128, memoryMi)}Mi`,
                    },
                    limits: {
                      cpu: `${cpuM}m`,
                      memory: `${memoryMi}Mi`,
                    },
                  },
                  volumeMounts: [{ name: "data", mountPath: "/root/.scriptdb" }],
                }],
              },
            },
            volumeClaimTemplates: [{
              metadata: { name: "data", labels },
              spec: {
                accessModes: ["ReadWriteOnce"],
                resources: { requests: { storage: storageSize } },
              },
            }],
          },
        },
      ],
    };

    await this.runKubectl(["apply", "-f", "-"], `${JSON.stringify(manifest)}\n`);
    const created = await this.captureKubectl([
      "-n", namespace, "get", "statefulset", resourceName, "-o", "json",
    ]);
    return this.toSummary(JSON.parse(created) as StatefulSetResource, namespace);
  }

  private async updateUnlocked(
    userId: string,
    idRaw: string,
    patch: UpdateScriptDBServerInput
  ): Promise<ScriptDBServerSummary> {
    await this.assertScriptDBContext();
    const namespace = this.namespace();
    const owner = this.ownerId(userId);
    const id = this.validateResourceId(idRaw);

    const raw = await this.captureKubectl([
      "-n", namespace, "get", "statefulset", id, "-o", "json",
    ]);
    const current = JSON.parse(raw) as StatefulSetResource;
    if (current.metadata?.labels?.["scriptdb.io/owner"] !== owner) {
      throw new Error("You do not have access to this server.");
    }
    const currentSummary = this.toSummary(current, namespace);
    const currentAnnotations = current.metadata?.annotations || {};
    const currentStorageSize = String(
      currentAnnotations["scriptdb.io/storage-size"]
        || current.spec?.volumeClaimTemplates?.[0]?.spec?.resources?.requests?.storage
        || "1Gi"
    );
    const currentMemoryMi = currentSummary.resources.memoryMi ?? 0;
    const currentCpuM = currentSummary.resources.cpuM ?? 0;
    const currentAuthMode = currentSummary.authMode;
    const currentDomains = currentSummary.publicEndpoints.map((endpoint) => endpoint.domain);

    const nextMemoryMi = patch.memoryMi !== undefined
      ? this.validateResourceSpec(patch.memoryMi, "Memory")
      : currentMemoryMi;
    const nextCpuM = patch.cpuM !== undefined
      ? this.validateResourceSpec(patch.cpuM, "CPU")
      : currentCpuM;
    const nextAuthMode = patch.authMode === "users" || patch.authMode === "none"
      ? patch.authMode
      : currentAuthMode;

    let nextStorageSize: string | null = null;
    if (patch.storageSize !== undefined) {
      nextStorageSize = this.validateStorageSize(patch.storageSize);
      const currentGi = this.storageToGi(currentStorageSize);
      const nextGi = this.storageToGi(nextStorageSize);
      if (nextGi < currentGi) {
        throw new Error(
          `Storage cannot be reduced from ${this.formatQuantity(currentGi)}Gib to ${this.formatQuantity(nextGi)}Gib. PVC shrink is not supported.`
        );
      }
    }

    let nextUsers: ScriptDBServerUser[] | null = null;
    if (nextAuthMode === "users") {
      if (patch.users !== undefined) {
        nextUsers = this.validateUsers(patch.users);
      }
    } else {
      nextUsers = [];
    }

    let nextDomains: string[] | null = null;
    if (patch.domains !== undefined) {
      nextDomains = this.validateDomains(patch.domains);
    }

    let nextCorsAllowOrigins: string[] | null = null;
    if (patch.corsAllowOrigins !== undefined) {
      nextCorsAllowOrigins = this.validateCorsAllowOrigins([
        ...this.defaultCorsOrigin(),
        ...patch.corsAllowOrigins,
      ]);
    }

    const limits = this.limits();
    if (limits.perServerMemoryMi !== null && nextMemoryMi > limits.perServerMemoryMi) {
      throw new Error(`Memory exceeds the per-server limit of ${this.formatQuantity(limits.perServerMemoryMi)}Mib.`);
    }
    if (limits.perServerCpuM !== null && nextCpuM > limits.perServerCpuM) {
      throw new Error(`CPU exceeds the per-server limit of ${this.formatQuantity(limits.perServerCpuM)}m.`);
    }

    const allResources = await this.listResources(namespace, owner);
    const others = allResources.filter((resource) => resource.metadata?.name !== id);
    const othersUsage = this.computeUsage(others);
    this.assertWithinQuota(limits, othersUsage, {
      servers: 1,
      memoryMi: nextMemoryMi,
      cpuM: nextCpuM,
      storageGi: this.storageToGi(nextStorageSize || currentStorageSize),
    });

    const resourceName = id;
    const annotationsUpdate: Record<string, string> = {
      "scriptdb.io/memory-mi": String(nextMemoryMi),
      "scriptdb.io/cpu-m": String(nextCpuM),
      "scriptdb.io/auth-mode": nextAuthMode,
    };
    if (nextStorageSize) {
      annotationsUpdate["scriptdb.io/storage-size"] = nextStorageSize;
    }
    if (nextUsers !== null) {
      annotationsUpdate["scriptdb.io/user-count"] = String(nextUsers.length);
    }
    if (nextDomains !== null) {
      annotationsUpdate["scriptdb.io/domains"] = JSON.stringify(nextDomains);
    }
    if (nextCorsAllowOrigins !== null) {
      annotationsUpdate["scriptdb.io/cors-allow-origins"] = JSON.stringify(nextCorsAllowOrigins);
    }

    const statefulSetPatch = {
      metadata: { annotations: annotationsUpdate },
      spec: {
        template: {
          metadata: { annotations: annotationsUpdate },
          spec: {
            containers: [{
              name: "scriptdb",
              resources: {
                requests: {
                  cpu: `${Math.min(100, nextCpuM)}m`,
                  memory: `${Math.min(128, nextMemoryMi)}Mi`,
                },
                limits: {
                  cpu: `${nextCpuM}m`,
                  memory: `${nextMemoryMi}Mi`,
                },
              },
              env: [
                { name: "SCRIPTDB_AUTH_MODE", value: nextAuthMode },
                ...(nextCorsAllowOrigins !== null
                  ? [{ name: "SCRIPTDB_CORS_ALLOW_ORIGINS", value: nextCorsAllowOrigins.join(",") }]
                  : []),
              ],
            }],
          },
        },
      },
    };
    await this.runKubectl(
      ["-n", namespace, "patch", "statefulset", id, "-p", JSON.stringify(statefulSetPatch)]
    );

    if (nextUsers !== null) {
      const usersJson = JSON.stringify(nextUsers.map((user) => ({
        username: user.username,
        password: user.password,
      })));
      const jwtSecret = String(
        this.env.SCRIPTDB_JWT_SECRET || "default-dev-secret-change-in-production"
      ).trim();
      const secretManifest = {
        apiVersion: "v1",
        kind: "Secret",
        metadata: {
          name: `${resourceName}-auth`,
          namespace,
          labels: current.metadata?.labels || {},
        },
        type: "Opaque",
        stringData: { SCRIPTDB_USERS_JSON: usersJson, SCRIPTDB_JWT_SECRET: jwtSecret },
      };
      await this.runKubectl(["apply", "-f", "-"], `${JSON.stringify(secretManifest)}\n`);
    }

    if (nextStorageSize) {
      const pvcName = `data-${resourceName}-0`;
      const pvcPatch = {
        spec: { resources: { requests: { storage: nextStorageSize } } },
      };
      await this.runKubectl(
        ["-n", namespace, "patch", "pvc", pvcName, "--type=merge", "-p", JSON.stringify(pvcPatch)]
      );
    }

    if (nextDomains !== null) {
      const labels = current.metadata?.labels || {};
      const publicPrefix = currentAnnotations["scriptdb.io/public-prefix"];
      const baseAnnotations = {
        ...annotationsUpdate,
        "nginx.ingress.kubernetes.io/proxy-read-timeout": "3600",
        "nginx.ingress.kubernetes.io/proxy-send-timeout": "3600",
      };
      await this.runKubectl(
        ["-n", namespace, "delete", "ingress", resourceName, "--ignore-not-found=true"]
      );
      if (nextDomains.length > 0 && publicPrefix) {
        const ingressManifest = {
          apiVersion: "networking.k8s.io/v1",
          kind: "Ingress",
          metadata: {
            name: resourceName,
            namespace,
            labels,
            annotations: baseAnnotations,
          },
          spec: {
            ingressClassName: "nginx",
            rules: nextDomains.flatMap((domain) => [
              {
                host: `${publicPrefix}-dbws-scriptdb.${domain}`,
                http: {
                  paths: [{
                    path: "/",
                    pathType: "Prefix",
                    backend: { service: { name: resourceName, port: { name: "websocket" } } },
                  }],
                },
              },
              {
                host: `${publicPrefix}-api-scriptdb.${domain}`,
                http: {
                  paths: [{
                    path: "/",
                    pathType: "Prefix",
                    backend: { service: { name: resourceName, port: { name: "api" } } },
                  }],
                },
              },
            ]),
          },
        };
        await this.runKubectl(["apply", "-f", "-"], `${JSON.stringify(ingressManifest)}\n`);
      }
    }

    const memoryChanged = nextMemoryMi !== currentMemoryMi;
    const cpuChanged = nextCpuM !== currentCpuM;
    const authChanged = nextAuthMode !== currentAuthMode;
    const usersChanged = nextUsers !== null;
    const domainsChanged = nextDomains !== null && (
      nextDomains.length !== currentDomains.length
      || nextDomains.some((d) => !currentDomains.includes(d))
    );
    if (memoryChanged || cpuChanged || authChanged || usersChanged || domainsChanged) {
      await this.runKubectl([
        "-n", namespace, "rollout", "restart", `statefulset/${id}`,
      ]);
    }

    const updated = await this.captureKubectl([
      "-n", namespace, "get", "statefulset", id, "-o", "json",
    ]);
    return this.toSummary(JSON.parse(updated) as StatefulSetResource, namespace);
  }

  async restart(userId: string, id: string): Promise<void> {
    await this.assertOwnership(userId, id);
    await this.runKubectl([
      "-n", this.namespace(), "rollout", "restart", `statefulset/${id}`,
    ]);
  }

  async get(userId: string, idRaw: string): Promise<ScriptDBServerSummary> {
    await this.assertScriptDBContext();
    const id = this.validateResourceId(idRaw);
    await this.assertOwnership(userId, id);
    const raw = await this.captureKubectl([
      "-n", this.namespace(), "get", "statefulset", id, "-o", "json",
    ]);
    return this.toSummary(JSON.parse(raw) as StatefulSetResource, this.namespace());
  }

  async remove(userId: string, id: string): Promise<void> {
    const owner = await this.assertOwnership(userId, id);
    const namespace = this.namespace();
    await this.runKubectl([
      "-n", namespace, "delete",
      "statefulset,service,secret,pvc,ingress",
      "-l", `scriptdb.io/managed-by=server-manager,scriptdb.io/owner=${owner},app.kubernetes.io/instance=${id}`,
      "--ignore-not-found=true",
    ]);
  }

  private async assertOwnership(userId: string, idRaw: string): Promise<string> {
    await this.assertScriptDBContext();
    const id = this.validateResourceId(idRaw);
    const owner = this.ownerId(userId);
    const raw = await this.captureKubectl([
      "-n", this.namespace(), "get", "statefulset", id,
      "--ignore-not-found=true", "-o", "json",
    ]);
    if (!raw.trim()) throw new Error("Server not found.");
    const resource = JSON.parse(raw) as StatefulSetResource;
    if (resource.metadata?.labels?.["scriptdb.io/owner"] !== owner) {
      throw new Error("You do not have access to this server.");
    }
    return owner;
  }

  private toSummary(resource: StatefulSetResource, namespace: string): ScriptDBServerSummary {
    const metadata = resource.metadata || {};
    const spec = resource.spec || {};
    const status = resource.status || {};
    const id = String(metadata.name || "");
    const replicas = status.replicas ?? spec.replicas ?? 0;
    const readyReplicas = status.readyReplicas ?? 0;
    const domains = this.parseDomains(metadata.annotations?.["scriptdb.io/domains"]);
    // Merge the always-on default (auth public URL) at display time so the
    // summary reflects what the manager will enforce on the next save.
    // Servers created before this default existed still show it as allowed.
    const corsAllowOrigins = this.validateCorsAllowOrigins([
      ...this.defaultCorsOrigin(),
      ...this.parseCorsAllowOrigins(metadata.annotations?.["scriptdb.io/cors-allow-origins"]),
    ]);
    const publicPrefix = metadata.annotations?.["scriptdb.io/public-prefix"];
    return {
      id,
      name: metadata.annotations?.["scriptdb.io/display-name"] || id,
      image: spec.template?.spec?.containers?.[0]?.image || "",
      authMode: metadata.annotations?.["scriptdb.io/auth-mode"] === "users" ? "users" : "none",
      corsAllowOrigins,
      userCount: Number.parseInt(metadata.annotations?.["scriptdb.io/user-count"] || "0", 10) || 0,
      storageSize: this.storageDisplayValue(
        metadata.annotations?.["scriptdb.io/storage-size"]
          || spec.volumeClaimTemplates?.[0]?.spec?.resources?.requests?.storage
          || ""
      ),
      status: readyReplicas > 0 ? "running" : replicas > 0 ? "starting" : "stopped",
      readyReplicas,
      replicas,
      createdAt: metadata.creationTimestamp || "",
      endpoints: {
        database: `scriptdb://${id}.${namespace}.svc.cluster.local:9343`,
        websocket: `scriptdb+ws://${id}.${namespace}.svc.cluster.local:9344`,
        api: `http://${id}.${namespace}.svc.cluster.local:9345`,
      },
      publicEndpoints: domains.map((domain) => publicPrefix
        ? {
            domain,
            database: `scriptdb://${publicPrefix}-db-scriptdb.${domain}`,
            websocket: `scriptdb+wss://${publicPrefix}-dbws-scriptdb.${domain}`,
            api: `https://${publicPrefix}-api-scriptdb.${domain}`,
          }
        : {
            domain,
            database: `scriptdb://${id}-db.${domain}`,
            websocket: `scriptdb+wss://${id}-dbws.${domain}`,
            api: `https://${id}-api.${domain}`,
          }),
      resources: {
        memoryMi: this.resourceMemoryMi(resource),
        cpuM: this.resourceCpuM(resource),
      },
    };
  }

  private async listResources(namespace: string, owner: string): Promise<StatefulSetResource[]> {
    const raw = await this.captureKubectl([
      "-n", namespace,
      "get", "statefulsets",
      "-l", `scriptdb.io/managed-by=server-manager,scriptdb.io/owner=${owner}`,
      "-o", "json",
    ]);
    const resources = JSON.parse(raw) as KubernetesList<StatefulSetResource>;
    return resources.items || [];
  }

  private limits(): ScriptDBServerLimits {
    const maxMemoryMi = this.envLimit("SCRIPTDB_QUOTA_DEFAULT_MAX_MEMORY_MIB");
    const maxCpuM = this.envLimit("SCRIPTDB_QUOTA_DEFAULT_MAX_CPU_M");
    return {
      perServerMemoryMi: maxMemoryMi,
      perServerCpuM: maxCpuM,
      maxMemoryMi,
      maxCpuM,
      maxServers: this.envLimit("SCRIPTDB_QUOTA_DEFAULT_MAX_SERVERS"),
      maxStorageGi: this.envLimit("SCRIPTDB_QUOTA_DEFAULT_MAX_STORAGE_GIB"),
    };
  }

  private envLimit(key: string): number | null {
    const raw = String(this.env[key] || "").trim();
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  private computeUsage(resources: StatefulSetResource[]): ScriptDBServerUsage {
    return resources.reduce<ScriptDBServerUsage>((usage, resource) => ({
      servers: usage.servers + 1,
      memoryMi: usage.memoryMi + (this.resourceMemoryMi(resource) ?? 0),
      cpuM: usage.cpuM + (this.resourceCpuM(resource) ?? 0),
      storageGi: usage.storageGi + this.resourceStorageGi(resource),
    }), { servers: 0, memoryMi: 0, cpuM: 0, storageGi: 0 });
  }

  private assertWithinQuota(
    limits: ScriptDBServerLimits,
    used: ScriptDBServerUsage,
    requested: ScriptDBServerUsage
  ): void {
    this.assertQuota(
      "perServerMemoryMi",
      limits.perServerMemoryMi,
      0,
      requested.memoryMi,
      "memory for one server",
      "Mi"
    );
    this.assertQuota(
      "perServerCpuM",
      limits.perServerCpuM,
      0,
      requested.cpuM,
      "CPU for one server",
      "m"
    );
    this.assertQuota(
      "maxMemoryMi",
      limits.maxMemoryMi,
      used.memoryMi,
      requested.memoryMi,
      "memory",
      "Mi"
    );
    this.assertQuota(
      "maxCpuM",
      limits.maxCpuM,
      used.cpuM,
      requested.cpuM,
      "CPU",
      "m"
    );
    this.assertQuota(
      "maxServers",
      limits.maxServers,
      used.servers,
      requested.servers,
      "database servers",
      ""
    );
    this.assertQuota(
      "maxStorageGi",
      limits.maxStorageGi,
      used.storageGi,
      requested.storageGi,
      "storage",
      "Gi"
    );
  }

  private assertQuota(
    resource: keyof ScriptDBServerLimits,
    limit: number | null,
    used: number,
    requested: number,
    label: string,
    unit: string
  ): void {
    if (limit === null || used + requested <= limit) return;
    const next = used + requested;
    throw new ScriptDBQuotaExceededError({
      ok: false,
      resource,
      limit,
      used,
      requested,
      message: `Creating this server would use ${this.formatQuantity(next)}${unit} of ${label}, exceeding your ${this.formatQuantity(limit)}${unit} limit.`,
    });
  }

  private resourceMemoryMi(resource: StatefulSetResource): number | null {
    const annotation = resource.metadata?.annotations?.["scriptdb.io/memory-mi"];
    if (annotation === "unlimited") return null;
    const annotated = Number(annotation);
    if (annotation && Number.isFinite(annotated) && annotated >= 0) return annotated;
    return this.memoryToMi(resource.spec?.template?.spec?.containers?.[0]?.resources?.limits?.memory);
  }

  private resourceCpuM(resource: StatefulSetResource): number | null {
    const annotation = resource.metadata?.annotations?.["scriptdb.io/cpu-m"];
    if (annotation === "unlimited") return null;
    const annotated = Number(annotation);
    if (annotation && Number.isFinite(annotated) && annotated >= 0) return annotated;
    return this.cpuToM(resource.spec?.template?.spec?.containers?.[0]?.resources?.limits?.cpu);
  }

  private resourceStorageGi(resource: StatefulSetResource): number {
    const storage = resource.metadata?.annotations?.["scriptdb.io/storage-size"]
      || resource.spec?.volumeClaimTemplates?.[0]?.spec?.resources?.requests?.storage
      || "0Gi";
    return this.storageToGi(storage);
  }

  private memoryToMi(raw: string | undefined): number | null {
    if (!raw) return null;
    const match = String(raw).trim().match(/^([0-9]+(?:\.[0-9]+)?)(Ki|Mi|Gi|Ti)?$/);
    if (!match) return null;
    const value = Number(match[1]);
    const unit = match[2] || "";
    if (unit === "Ki") return value / 1024;
    if (unit === "Gi") return value * 1024;
    if (unit === "Ti") return value * 1024 * 1024;
    if (unit === "Mi") return value;
    return value / 1024 / 1024;
  }

  private cpuToM(raw: string | undefined): number | null {
    if (!raw) return null;
    const value = String(raw).trim();
    if (value.endsWith("m")) {
      const milli = Number(value.slice(0, -1));
      return Number.isFinite(milli) ? milli : null;
    }
    const cores = Number(value);
    return Number.isFinite(cores) ? cores * 1000 : null;
  }

  private storageToGi(raw: string): number {
    const match = String(raw).trim().match(/^([0-9]+(?:\.[0-9]+)?)(Mi|Gi|Ti|Mib|Gib|Tib)$/);
    if (!match) return 0;
    const value = Number(match[1]);
    if (match[2] === "Mi" || match[2] === "Mib") return value / 1024;
    if (match[2] === "Ti" || match[2] === "Tib") return value * 1024;
    return value;
  }

  private formatQuantity(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }

  private async withUserLock<T>(userId: string, action: () => Promise<T>): Promise<T> {
    const previous = this.userLocks.get(userId) || Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => { release = resolve; });
    const tail = previous.then(() => current);
    this.userLocks.set(userId, tail);
    await previous;
    try {
      return await action();
    } finally {
      release();
      if (this.userLocks.get(userId) === tail) this.userLocks.delete(userId);
    }
  }

  private namespace(): string {
    const namespace = String(this.env.SCRIPTDB_APPS_NAMESPACE || "scriptdb-apps").trim();
    if (!DNS_LABEL_RE.test(namespace)) throw new Error("SCRIPTDB_APPS_NAMESPACE is invalid.");
    return namespace;
  }

  private defaultImage(): string {
    const host = String(this.env.HARBOR_HOST || "core.harbor-scriptdb.svc.cluster.local:80").trim();
    const project = String(this.env.HARBOR_PROJECT || "scriptdb").trim();
    return String(this.env.SCRIPTDB_RUNTIME_IMAGE || `${host}/${project}/scriptdb:latest`).trim();
  }

  private defaultStorageSize(): string {
    return this.validateStorageSize(
      String(this.env.SCRIPTDB_SERVER_STORAGE_SIZE || "1Gib").trim()
    );
  }

  private defaultMemoryMi(limits: ScriptDBServerLimits): number {
    const configured = this.positiveInteger(
      this.env.SCRIPTDB_SERVER_MEMORY_MIB,
      1024
    );
    return limits.perServerMemoryMi === null
      ? configured
      : Math.min(configured, limits.perServerMemoryMi);
  }

  private defaultCpuM(limits: ScriptDBServerLimits): number {
    const configured = this.positiveInteger(this.env.SCRIPTDB_SERVER_CPU_M, 1000);
    return limits.perServerCpuM === null
      ? configured
      : Math.min(configured, limits.perServerCpuM);
  }

  private positiveInteger(raw: string | undefined, fallback: number): number {
    const value = Number.parseInt(String(raw || ""), 10);
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  private ownerId(userId: string): string {
    return createHash("sha256").update(userId).digest("hex").slice(0, 16);
  }

  private resourceName(owner: string, name: string): string {
    return `sdb-${owner.slice(0, 8)}-${name}`.slice(0, 63).replace(/-+$/, "");
  }

  private publicPrefix(ownerName: string): string {
    const user = this.publicUserSlug(ownerName);
    return `${randomBytes(4).toString("hex")}-${user}`;
  }

  private publicUserSlug(raw: string): string {
    const source = String(raw || "").trim().split("@")[0] || "user";
    const slug = source
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28)
      .replace(/-+$/, "");
    return slug || "user";
  }

  private validateName(raw: string): string {
    const name = String(raw || "").trim().toLowerCase();
    if (!DNS_LABEL_RE.test(name)) {
      throw new Error("Server name must use lowercase letters, numbers, and hyphens.");
    }
    if (name.length > 45) throw new Error("Server name must be 45 characters or fewer.");
    return name;
  }

  private validateResourceId(raw: string): string {
    const value = String(raw || "").trim().toLowerCase();
    if (!DNS_LABEL_RE.test(value)) throw new Error("Server ID is invalid.");
    return value;
  }

  private validateImage(raw: string): string {
    const image = String(raw || "").trim();
    if (!image || image.length > 512 || /\s/.test(image)) {
      throw new Error("Runtime image must be a valid container image reference.");
    }
    return image;
  }

  private validateStorageSize(raw: string): string {
    const size = String(raw || "").trim();
    if (!STORAGE_RE.test(size)) {
      throw new Error("Storage size must look like 512Mib, 1Gib, or 1Tib.");
    }
    return size.replace(/Mib$/, "Mi").replace(/Gib$/, "Gi").replace(/Tib$/, "Ti");
  }

  private storageDisplayValue(raw: string): string {
    return String(raw || "")
      .replace(/Mi$/, "Mib")
      .replace(/Gi$/, "Gib")
      .replace(/Ti$/, "Tib");
  }

  private validateResourceSpec(raw: number, label: string): number {
    const value = Number(raw);
    if (!Number.isInteger(value) || value <= 0) {
      throw new Error(`${label} spec must be a positive whole number.`);
    }
    return value;
  }

  private validateDomains(rawDomains: string[]): string[] {
    if (!Array.isArray(rawDomains)) return [];
    const domains = [...new Set(rawDomains.map((domain) => String(domain || "").trim().toLowerCase()))];
    if (domains.length > 10) throw new Error("A server can use at most 10 domains.");
    for (const domain of domains) {
      if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(domain)) {
        throw new Error(`Cloudflare domain ${domain || "<empty>"} is invalid.`);
      }
    }
    return domains;
  }

  private parseDomains(raw: string | undefined): string[] {
    if (!raw) return [];
    try {
      return this.validateDomains(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  private validateCorsAllowOrigins(rawOrigins: string[] | undefined): string[] {
    if (!Array.isArray(rawOrigins)) return [];
    const origins = [...new Set(rawOrigins.map((origin) => String(origin || "").trim()))]
      .filter((origin) => origin.length > 0);
    if (origins.length > 50) throw new Error("A server can allow at most 50 CORS origins.");
    for (const origin of origins) {
      if (!/^https?:\/\/[a-zA-Z0-9\-._~%!$&'()*+,;=:@/?#]+$/.test(origin)) {
        throw new Error(`CORS origin ${origin || "<empty>"} is invalid. Use the form https://example.com.`);
      }
    }
    return origins;
  }

  /**
   * Origin that every server allows by default: the public URL of the
   * management UI (apps/app), read from SCRIPTDB_AUTH_PUBLIC_URL. The
   * dashboard always needs to call its database servers — without this
   * default, users would have to type their own dashboard URL into every
   * server's CORS allowlist. Returns [] if the env var is unset or malformed.
   */
  private defaultCorsOrigin(): string[] {
    const raw = String(this.env.SCRIPTDB_AUTH_PUBLIC_URL || "").trim().replace(/\/$/, "");
    if (!raw) return [];
    try {
      return this.validateCorsAllowOrigins([raw]);
    } catch {
      return [];
    }
  }

  private parseCorsAllowOrigins(raw: string | undefined): string[] {
    if (!raw) return [];
    try {
      return this.validateCorsAllowOrigins(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  private validateUsers(users: ScriptDBServerUser[]): ScriptDBServerUser[] {
    if (!Array.isArray(users) || users.length === 0) {
      throw new Error("Add at least one username and password.");
    }
    const seen = new Set<string>();
    return users.map((entry) => {
      const username = String(entry?.username || "").trim();
      const password = String(entry?.password || "");
      if (!/^[A-Za-z0-9_.@-]{1,64}$/.test(username)) {
        throw new Error("Each username must be 1-64 characters.");
      }
      if (!password) throw new Error(`Password is required for ${username}.`);
      const key = username.toLowerCase();
      if (seen.has(key)) throw new Error(`Username ${username} is duplicated.`);
      seen.add(key);
      return { username, password };
    });
  }

  private async assertScriptDBContext(): Promise<void> {
    const clusterName = String(this.env.SCRIPTDB_CLUSTER_NAME || "scriptdb").trim();
    if (!/^scriptdb(?:-[a-z0-9-]+)?$/.test(clusterName)) {
      throw new Error(`Refusing Kubernetes mutation: ${clusterName || "<empty>"} is not a ScriptDB cluster.`);
    }
    const expected = `k3d-${clusterName}`;
    const actual = (await this.captureKubectl(["config", "current-context"])).trim();
    if (actual !== expected) {
      throw new Error(`ScriptDB expected context ${expected}, but its kubeconfig points to ${actual || "<none>"}.`);
    }
  }

  private kubectlInvocation(args: string[]): string[] {
    const kubeconfig = String(this.env.SCRIPTDB_KUBECONFIG || "").trim();
    if (!kubeconfig) {
      throw new Error("SCRIPTDB_KUBECONFIG is required. Global kubeconfig access is disabled.");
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
      const child = spawn("kubectl", isolatedArgs, {
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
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
      const child = spawn("kubectl", isolatedArgs, {
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      });
      let stderr = "";
      child.stderr.on("data", (chunk) => { stderr += String(chunk); });
      child.on("error", (error) => reject(new Error(`Could not run kubectl: ${error.message}`)));
      child.on("close", (code) => code === 0
        ? resolve()
        : reject(new Error(`kubectl ${args[0]} failed: ${stderr.trim() || `exit ${code}`}`))
      );
      child.stdin.end(input || "");
    });
  }
}
