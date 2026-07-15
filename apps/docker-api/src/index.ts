import { startDockerApiHttpServer as startServer } from "./dockerApiHttpServer";
import { createOAuthServerConfig } from "@scriptdb/server";

// Re-export everything packages/server needs for socket protocol dispatch
// and HTTP server startup. Keep this list in sync with packages/server
// consumers: dockerInfoDispatch.ts, index.ts.
export {
  startDockerApiHttpServer,
} from "./dockerApiHttpServer";
export {
  buildDockerImageCommand,
  buildLocalDockerImage,
  createDefaultDockerRuntimeConfig,
  getLocalDockerInventory,
  isDockerImageRef,
  listDockerImagesCommand,
  listLocalDockerImages,
  listLocalDockerContainers,
  listDockerContainersCommand,
  runDockerImageCommand,
  runLocalDockerImage,
  stopDockerContainerCommand,
  stopLocalDockerContainer,
  removeLocalDockerContainer,
  removeLocalDockerImage,
  removeDockerImageCommand,
  restartLocalDockerContainer,
} from "./dockerInfoCommands";
export type { RuntimeConfig } from "./dockerInfoCommands";
export {
  deleteDockerRuntimeConfig,
  getDockerRuntimeConfig,
  listDockerRuntimeConfigs,
  normalizeRuntimeConfig,
  saveDockerRuntimeConfig,
} from "./dockerRuntimeConfigStore";

// When run directly (bun src/index.ts / bun run start), boot the standalone server.
if (import.meta.main || process.env.SCRIPTDB_DOCKER_API_STANDALONE === "1") {
  const host = process.env.SCRIPTDB_HOST || "0.0.0.0";
  const port = Number(process.env.SCRIPTDB_DOCKER_API_PORT) || 9246;
  const jwtSecret =
    process.env.SCRIPTDB_JWT_SECRET || "default-dev-secret-change-in-production";

  const oauth = createOAuthServerConfig({
    host,
    oauthPort: Number(process.env.SCRIPTDB_OAUTH_PORT) || 9247,
    jwtSecret,
  });

  startServer({ host, port, oauth });
  console.log(`Docker API HTTP server started on ${host}:${port}`);
}
