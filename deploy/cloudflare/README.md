# ScriptDB Cloudflare Tunnel

The PowerShell setup script configures a remotely-managed Cloudflare Tunnel,
upserts the five proxied CNAME records, and starts `cloudflared`:

> Running the configuration command replaces the selected tunnel's remote
> ingress list with the five ScriptDB routes and a final `http_status:404` rule.

```powershell
npm run tunnel:start
```

If a tunnel was created in the Cloudflare dashboard and you already have its
connector token, start it without changing remote ingress or DNS:

```powershell
npm run tunnel:start-connector
```

This mode imports the account ID, tunnel ID, and tunnel secret embedded in the
connector token into `.env` before starting `cloudflared`.

To update Cloudflare without starting the connector:

```powershell
npm run tunnel:configure
```

Required values in `apps/server/.env`:

```dotenv
CLOUDFLARE_API_TOKEN=
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_ZONE_ID=
CLOUDFLARE_TUNNEL_NAME=
CLOUDFLARE_TUNNEL_ID=
CLOUDFLARE_TUNNEL_TOKEN=
CLOUDFLARE_ZONE_NAME=d-osc.com
```

`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_TUNNEL_ID` can be decoded from the
connector token when the token uses Cloudflare's standard format.
`CLOUDFLARE_ZONE_ID` is discovered by zone name when omitted. The API token
needs Cloudflare Tunnel Edit, Zone Read, and DNS Edit permissions.

If either `CLOUDFLARE_TUNNEL_ID` or `CLOUDFLARE_TUNNEL_SECRET` is empty, the
script generates a cryptographically random 32-byte secret, creates a new
remotely-managed tunnel, obtains its connector token, and writes the tunnel
name, ID, secret, and token back to `.env`. An old partial tunnel is not deleted.

The raw database protocol is TCP, not HTTP. Cloudflare Tunnel published TCP
applications require client-side `cloudflared`. Run:

```powershell
npm run tunnel:connect-db
```

Then connect the ScriptDB client to `scriptdb://localhost:9243`. HTTP and
WebSocket endpoints can be opened directly through their public HTTPS/WSS URLs.
