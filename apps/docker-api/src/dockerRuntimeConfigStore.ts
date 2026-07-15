import { mkdir, readFile, writeFile } from "node:fs/promises";
import * as path from "node:path";
import { getHomeDir } from "@scriptdb/server";
import type { RuntimeConfig } from "./dockerInfoCommands";

type RuntimeConfigMap = Record<string, RuntimeConfig>;

const configPath = () => process.env.SCRIPTDB_DOCKER_CONFIG_PATH
  || path.join(getHomeDir(), ".scriptdb", "docker-runtime-configs.json");

const validateStringArray = (value: unknown, field: string): string[] => {
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === "string")) {
    throw new Error(`${field} must be an array of strings`);
  }
  return [...value];
};

const normalizeUsers = (value: unknown) => {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error("config.users must be an array");
  return value.map((entry, index) => {
    if (!entry || typeof entry !== "object") {
      throw new Error(`config.users[${index}] must be an object`);
    }
    const user = entry as Record<string, unknown>;
    if (typeof user.username !== "string" || typeof user.password !== "string") {
      throw new Error(`config.users[${index}] must contain username and password strings`);
    }
    return { username: user.username, password: user.password };
  });
};

export const normalizeRuntimeConfig = (value: unknown): RuntimeConfig => {
  if (!value || typeof value !== "object") throw new Error("config must be an object");
  const input = value as Record<string, unknown>;
  if (typeof input.containerName !== "string") {
    throw new Error("config.containerName must be a string");
  }
  return {
    containerName: input.containerName,
    ports: validateStringArray(input.ports, "config.ports"),
    envVars: validateStringArray(input.envVars, "config.envVars"),
    volumes: validateStringArray(input.volumes, "config.volumes"),
    authMode: input.authMode === "users" ? "users" : "none",
    users: normalizeUsers(input.users),
  };
};

const readConfigs = async (): Promise<RuntimeConfigMap> => {
  try {
    const parsed = JSON.parse(await readFile(configPath(), "utf8"));
    return parsed && typeof parsed === "object" ? parsed as RuntimeConfigMap : {};
  } catch (error: any) {
    if (error?.code === "ENOENT") return {};
    throw error;
  }
};

const writeConfigs = async (configs: RuntimeConfigMap) => {
  const target = configPath();
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(configs, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
};

let writeQueue = Promise.resolve();

const serializeWrite = async <T>(operation: () => Promise<T>): Promise<T> => {
  const pending = writeQueue.then(operation, operation);
  writeQueue = pending.then(() => undefined, () => undefined);
  return pending;
};

export const listDockerRuntimeConfigs = () => readConfigs();

export const getDockerRuntimeConfig = async (imageRef: string) => {
  const configs = await readConfigs();
  return configs[imageRef] || null;
};

export const saveDockerRuntimeConfig = (imageRef: string, config: unknown) =>
  serializeWrite(async () => {
    const configs = await readConfigs();
    const normalized = normalizeRuntimeConfig(config);
    configs[imageRef] = normalized;
    await writeConfigs(configs);
    return normalized;
  });

export const deleteDockerRuntimeConfig = (imageRef: string) =>
  serializeWrite(async () => {
    const configs = await readConfigs();
    const existed = Object.prototype.hasOwnProperty.call(configs, imageRef);
    delete configs[imageRef];
    await writeConfigs(configs);
    return existed;
  });
