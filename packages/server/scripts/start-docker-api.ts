import { startDockerApiHttpServer } from '../src/utils/dockerApiHttpServer'
import { createOAuthServerConfig } from '../src/utils/oauthAuth'

const host = process.env.SCRIPTDB_HOST || '0.0.0.0'
const port = Number(process.env.SCRIPTDB_DOCKER_API_PORT) || 9246
const jwtSecret = process.env.SCRIPTDB_JWT_SECRET || 'default-dev-secret-change-in-production'

const oauth = createOAuthServerConfig({
  host,
  oauthPort: Number(process.env.SCRIPTDB_OAUTH_PORT) || 9247,
  jwtSecret,
})

startDockerApiHttpServer({ host, port, oauth })
console.log(`Docker API HTTP server started on ${host}:${port}`)
