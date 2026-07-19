import { describe, expect, test } from "bun:test";
import { CloudflareManager } from "./cloudflareManager";

function manager() {
  return new CloudflareManager({
    encryptionSecret: "test-secret",
    storagePath: "cloudflare-manager-test-unused.json",
    env: {
      CLOUDFLARE_API_TOKEN: "test-api-token-long-enough",
      CLOUDFLARE_ACCOUNT_ID: "account-id",
      CLOUDFLARE_TUNNEL_ID: "tunnel-id",
      CLOUDFLARE_ZONE_ID: "zone-id",
      APPS_BASE_DOMAIN: "d-osc.com",
    },
  });
}

describe("CloudflareManager Database Server routing", () => {
  test("creates exact DB, DBWS, and API routes with their matching origins", async () => {
    const subject = manager() as any;
    const routes: Array<{ hostname: string; service: string }> = [];
    const records: string[] = [];
    subject.ensureHostnameRule = async (
      _token: string,
      _account: string,
      _tunnel: string,
      hostname: string,
      service: string
    ) => { routes.push({ hostname, service }); };
    subject.ensureCnameRecord = async (
      _token: string,
      _domain: string,
      hostname: string
    ) => { records.push(hostname); };

    await subject.ensureServerRouting("github:1", [{
      id: "platform-default",
      label: "Base domain",
      domain: "d-osc.com",
      isDefault: true,
    }], {
      id: "sdb-owner-demo",
      namespace: "scriptdb-apps",
      publicEndpoints: [{
        domain: "d-osc.com",
        database: "scriptdb://a1b2c3d4-owner-db-scriptdb.d-osc.com",
        websocket: "scriptdb+ws://a1b2c3d4-owner-dbws-scriptdb.d-osc.com",
        api: "https://a1b2c3d4-owner-api-scriptdb.d-osc.com",
      }],
    });

    expect(routes).toEqual([
      {
        hostname: "a1b2c3d4-owner-db-scriptdb.d-osc.com",
        service: "tcp://sdb-owner-demo.scriptdb-apps.svc.cluster.local:9343",
      },
      {
        hostname: "a1b2c3d4-owner-dbws-scriptdb.d-osc.com",
        service: "http://sdb-owner-demo.scriptdb-apps.svc.cluster.local:9344",
      },
      {
        hostname: "a1b2c3d4-owner-api-scriptdb.d-osc.com",
        service: "http://sdb-owner-demo.scriptdb-apps.svc.cluster.local:9345",
      },
    ]);
    expect(records).toEqual(routes.map((route) => route.hostname));
  });

  test("removes all exact routes and DNS records on server deletion", async () => {
    const subject = manager() as any;
    const routes: string[] = [];
    const records: string[] = [];
    subject.removeHostnameRule = async (
      _token: string,
      _account: string,
      _tunnel: string,
      hostname: string
    ) => { routes.push(hostname); };
    subject.removeCnameRecord = async (
      _token: string,
      _domain: string,
      hostname: string
    ) => { records.push(hostname); };

    await subject.removeServerRouting("github:1", [{
      domain: "d-osc.com",
      database: "scriptdb://a1b2c3d4-owner-db-scriptdb.d-osc.com",
      websocket: "scriptdb+ws://a1b2c3d4-owner-dbws-scriptdb.d-osc.com",
      api: "https://a1b2c3d4-owner-api-scriptdb.d-osc.com",
    }]);

    expect(routes).toEqual([
      "a1b2c3d4-owner-db-scriptdb.d-osc.com",
      "a1b2c3d4-owner-dbws-scriptdb.d-osc.com",
      "a1b2c3d4-owner-api-scriptdb.d-osc.com",
    ]);
    expect(records).toEqual(routes);
  });

  test("places exact routes before an existing wildcard route", async () => {
    const subject = manager() as any;
    let writtenIngress: unknown[] = [];
    subject.cfApiCall = async (
      _token: string,
      method: string,
      _path: string,
      body?: any
    ) => {
      if (method === "GET") {
        return {
          result: {
            config: {
              ingress: [
                { hostname: "*.d-osc.com", service: "http://ingress" },
                { service: "http_status:404" },
              ],
            },
          },
          success: true,
        };
      }
      writtenIngress = body.config.ingress;
      return { result: {}, success: true };
    };

    await subject.ensureHostnameRule(
      "token",
      "account",
      "tunnel",
      "a1b2c3d4-owner-db-scriptdb.d-osc.com",
      "tcp://database:9343"
    );

    expect(writtenIngress).toEqual([
      {
        hostname: "a1b2c3d4-owner-db-scriptdb.d-osc.com",
        service: "tcp://database:9343",
      },
      { hostname: "*.d-osc.com", service: "http://ingress" },
      { service: "http_status:404" },
    ]);
  });
});
