import {
  createOAuthServerConfig,
  startOAuthHttpServer,
} from "@scriptdb/server";

const host = process.env.SCRIPTDB_HOST || "0.0.0.0";
const port = Number(process.env.SCRIPTDB_OAUTH_PORT) || 9247;
const jwtSecret =
  process.env.SCRIPTDB_JWT_SECRET || "default-dev-secret-change-in-production";

const oauth = createOAuthServerConfig({
  host,
  oauthPort: port,
  jwtSecret,
  secure: process.env.SCRIPTDB_SECURE === "true",
});

startOAuthHttpServer({ host, port, oauth });
console.log(`OAuth HTTP server started on ${host}:${port}`);
