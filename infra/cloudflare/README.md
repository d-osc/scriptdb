# Cloudflare Tunnel

The new cluster runs `cloudflared` inside Kubernetes. Public HTTP and
WebSocket hostnames route to ingress-nginx, while Harbor routes directly to
the Harbor core service.

Recommended public-hostname targets:

```text
scriptdb.example.com -> http://ingress-nginx-controller.ingress-nginx.svc.cluster.local:80
docker.example.com   -> http://ingress-nginx-controller.ingress-nginx.svc.cluster.local:80
harbor.example.com   -> http://core.harbor-scriptdb.svc.cluster.local:80
*.example.com        -> http://ingress-nginx-controller.ingress-nginx.svc.cluster.local:80
```

The wildcard must come before the final catch-all rule and after more specific
hostnames. Raw ScriptDB TCP traffic cannot be routed by ingress-nginx HTTP
rules; it needs a Cloudflare TCP public-hostname rule and a client-side
`cloudflared access tcp` connection (or Cloudflare Spectrum/WARP).

Install the connector in the cluster with:

```bash
CLOUDFLARE_TUNNEL_TOKEN=... ./infra/k8s/setup-cloudflared.sh
```
