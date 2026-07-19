# ScriptDB App

Web app for ScriptDB: GUI editor + OAuth + Cloudflare account management + ScriptDB server management, served from a single origin on port 3000.

## Features

### GUI
- **Monaco Editor**: TypeScript/JavaScript editor with IntelliSense
- **Tab Management**: Multiple tabs with dirty state, reorder, recently closed
- **Database Browser**: Searchable sidebar, create/delete/rename
- **Output Panel**: Console output with expandable objects
- **Custom Dialogs**: Animated confirmation and input dialogs
- **Context Menu**: Right-click common operations

### Platform APIs (same origin)
- **OAuth**: GitHub and Google sign-in (`/_scriptdb/auth/*`)
- **Cloudflare**: account + tunnel management (`/api/me/cloudflare/*`)
- **Server management**: ScriptDB server lifecycle (`/api/me/servers`)

## Development

```bash
cd apps/app
bun install
bun run dev
```

Open http://localhost:3000.

## Scripts

| Command | Description |
|---------|-------------|
| `dev` | Start Elit dev server (port 3000) |
| `build` | Type-check + build web assets to `dist/` |
| `preview` | Preview the production build |
| `clean` | Remove `dist/` |

## Configuration

Environment variables (read at runtime, all optional):

| Variable | Default | Purpose |
|----------|---------|---------|
| `SCRIPTDB_HOST` | `0.0.0.0` | Listen host |
| `SCRIPTDB_PORT` | `3000` | Listen port |
| `SCRIPTDB_JWT_SECRET` | `default-dev-secret-change-in-production` | JWT signing secret (override in prod) |
| `SCRIPTDB_SECURE` | `false` | Force-secure mode |
| `SCRIPTDB_KUBECONFIG` | `../../../infra/.state/kubeconfig` | Kubeconfig path for server mgmt |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | — | GitHub OAuth credentials |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | Google OAuth credentials |

OAuth callback URLs (configure in provider consoles):
- GitHub: `http://localhost:3000/_scriptdb/auth/github/callback`
- Google: `http://localhost:3000/_scriptdb/auth/google/callback`

## Project Layout

```
apps/app/
├── src/
│   ├── platform/         # OAuth/Cloudflare/Server-mgmt HTTP handlers
│   │   ├── index.ts          # createApiRouter() — @elitjs/server router
│   │   ├── platformRouter.ts # dispatch ctx → handlers (lazy-loaded)
│   │   ├── oauthAuth.ts
│   │   ├── cloudflareHttp.ts
│   │   ├── cloudflareManager.ts
│   │   ├── scriptdbServerHttp.ts
│   │   └── scriptdbServerManager.ts
│   ├── components/       # UI components
│   ├── App.ts            # Main app
│   ├── main.ts           # Entry
│   └── ...
├── assets/               # Icons
├── index.html
├── elit.config.ts        # Dev/build config + API router wiring
└── package.json
```

## License

MIT
