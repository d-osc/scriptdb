import { describe, expect, test } from "bun:test";
import {
  ScriptDBQuotaExceededError,
  ScriptDBServerManager,
} from "./scriptdbServerManager";

type TestableManager = {
  limits(): {
    perServerMemoryMi: number | null;
    perServerCpuM: number | null;
    maxMemoryMi: number | null;
    maxCpuM: number | null;
    maxServers: number | null;
    maxStorageGi: number | null;
  };
  computeUsage(resources: unknown[]): {
    servers: number;
    memoryMi: number;
    cpuM: number;
    storageGi: number;
  };
  assertWithinQuota(limits: unknown, used: unknown, requested: unknown): void;
  publicPrefix(ownerName: string): string;
  toSummary(resource: unknown, namespace: string): {
    publicEndpoints: Array<{
      domain: string;
      database: string;
      websocket: string;
      api: string;
    }>;
  };
};

function testable(env: NodeJS.ProcessEnv): TestableManager {
  return new ScriptDBServerManager(env) as unknown as TestableManager;
}

describe("ScriptDBServerManager quota", () => {
  test("defaults to unlimited when quota env vars are empty", () => {
    expect(testable({}).limits()).toEqual({
      perServerMemoryMi: null,
      perServerCpuM: null,
      maxMemoryMi: null,
      maxCpuM: null,
      maxServers: null,
      maxStorageGi: null,
    });
  });

  test("uses aggregate CPU and memory as each server cap", () => {
    const limits = testable({
      SCRIPTDB_QUOTA_DEFAULT_MAX_MEMORY_MIB: "2048",
      SCRIPTDB_QUOTA_DEFAULT_MAX_CPU_M: "1500",
      SCRIPTDB_QUOTA_DEFAULT_MAX_SERVERS: "4",
      SCRIPTDB_QUOTA_DEFAULT_MAX_STORAGE_GIB: "20",
    }).limits();

    expect(limits).toEqual({
      perServerMemoryMi: 2048,
      perServerCpuM: 1500,
      maxMemoryMi: 2048,
      maxCpuM: 1500,
      maxServers: 4,
      maxStorageGi: 20,
    });
  });

  test("computes allocated usage per owner resource", () => {
    const manager = testable({});
    const resources = [
      {
        metadata: {
          annotations: {
            "scriptdb.io/storage-size": "1Gi",
            "scriptdb.io/memory-mi": "512",
            "scriptdb.io/cpu-m": "250",
          },
        },
      },
      {
        metadata: {
          annotations: {
            "scriptdb.io/storage-size": "512Mi",
            "scriptdb.io/memory-mi": "512",
            "scriptdb.io/cpu-m": "250",
          },
        },
      },
    ];

    expect(manager.computeUsage(resources)).toEqual({
      servers: 2,
      memoryMi: 1024,
      cpuM: 500,
      storageGi: 1.5,
    });
  });

  test("returns a structured quota error before creating a server", () => {
    const manager = testable({});
    const limits = {
      perServerMemoryMi: null,
      perServerCpuM: null,
      maxMemoryMi: null,
      maxCpuM: null,
      maxServers: 2,
      maxStorageGi: 5,
    };

    expect(() => manager.assertWithinQuota(
      limits,
      { servers: 2, memoryMi: 0, cpuM: 0, storageGi: 2 },
      { servers: 1, memoryMi: 0, cpuM: 0, storageGi: 1 }
    )).toThrow(ScriptDBQuotaExceededError);

    try {
      manager.assertWithinQuota(
        limits,
        { servers: 2, memoryMi: 0, cpuM: 0, storageGi: 2 },
        { servers: 1, memoryMi: 0, cpuM: 0, storageGi: 1 }
      );
    } catch (error) {
      expect(error).toBeInstanceOf(ScriptDBQuotaExceededError);
      expect((error as ScriptDBQuotaExceededError).result).toMatchObject({
        ok: false,
        resource: "maxServers",
        limit: 2,
        used: 2,
        requested: 1,
      });
    }
  });

  test("rejects a requested spec above the per-server cap", () => {
    const manager = testable({});
    const limits = {
      perServerMemoryMi: 512,
      perServerCpuM: 250,
      maxMemoryMi: 2048,
      maxCpuM: 1000,
      maxServers: null,
      maxStorageGi: null,
    };

    try {
      manager.assertWithinQuota(
        limits,
        { servers: 0, memoryMi: 0, cpuM: 0, storageGi: 0 },
        { servers: 1, memoryMi: 1024, cpuM: 250, storageGi: 1 }
      );
      throw new Error("Expected quota rejection.");
    } catch (error) {
      expect(error).toBeInstanceOf(ScriptDBQuotaExceededError);
      expect((error as ScriptDBQuotaExceededError).result.resource)
        .toBe("perServerMemoryMi");
    }
  });

  test("rejects storage above the remaining aggregate quota", () => {
    const manager = testable({});
    const limits = {
      perServerMemoryMi: null,
      perServerCpuM: null,
      maxMemoryMi: null,
      maxCpuM: null,
      maxServers: null,
      maxStorageGi: 5,
    };

    try {
      manager.assertWithinQuota(
        limits,
        { servers: 1, memoryMi: 512, cpuM: 250, storageGi: 4 },
        { servers: 1, memoryMi: 512, cpuM: 250, storageGi: 2 }
      );
      throw new Error("Expected storage quota rejection.");
    } catch (error) {
      expect(error).toBeInstanceOf(ScriptDBQuotaExceededError);
      expect((error as ScriptDBQuotaExceededError).result).toMatchObject({
        resource: "maxStorageGi",
        limit: 5,
        used: 4,
        requested: 2,
      });
    }
  });

  test("creates a stable public hostname shape from random and OAuth username", () => {
    const manager = testable({});
    expect(manager.publicPrefix("Natthaphat Piasangka")).toMatch(
      /^[a-f0-9]{8}-natthaphat-piasangka$/
    );
    expect(manager.publicPrefix("owner@example.com")).toMatch(
      /^[a-f0-9]{8}-owner$/
    );
  });

  test("renders the new db, dbws, and api hostname format from annotations", () => {
    const manager = testable({});
    const summary = manager.toSummary({
      metadata: {
        name: "sdb-owner-demo",
        annotations: {
          "scriptdb.io/domains": JSON.stringify(["d-osc.com"]),
          "scriptdb.io/public-prefix": "a1b2c3d4-owner",
        },
      },
      spec: { replicas: 1, template: { spec: { containers: [{}] } } },
      status: {},
    }, "scriptdb-apps");

    expect(summary.publicEndpoints[0]).toEqual({
      domain: "d-osc.com",
      database: "scriptdb://a1b2c3d4-owner-db-scriptdb.d-osc.com",
      websocket: "scriptdb+wss://a1b2c3d4-owner-dbws-scriptdb.d-osc.com",
      api: "https://a1b2c3d4-owner-api-scriptdb.d-osc.com",
    });
  });
});
