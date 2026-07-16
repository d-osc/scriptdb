# ScriptDB infrastructure

This folder is the new deployment root for ScriptDB. It follows the same
layout as `web-deploy` and replaces host Docker-container management with a
k3d/Kubernetes control plane.

## Target architecture

- k3d provides the local Kubernetes cluster.
- ingress-nginx routes HTTP and WebSocket hostnames.
- Harbor stores ScriptDB runtime images.
- Kaniko jobs in `scriptdb-build` build and push images without mounting the
  Docker socket.
- ScriptDB workloads run in `scriptdb-apps` as StatefulSets, persistent volume
  claims, and ClusterIP Services.
- cloudflared runs inside the cluster. Cloudflare terminates public TLS.

Harbor replaces only the image registry part of the old Docker API. Runtime
actions such as run, stop, restart, scaling, configuration, and ingress belong
to Kubernetes.

## Bootstrap

Copy `.env.example` to `.env`, replace all secrets/default domains, then run
from Git Bash or WSL:

```bash
./infra/setup.sh
```

On Windows, `k3d` and `helm` installed with WinGet are exposed to WSL as
`k3d.exe` and `helm.exe`. The setup script creates temporary command shims
automatically, so no manual PATH changes are required.

The setup script recreates only the `scriptdb` k3d cluster. It does not touch
the existing `web-deploy` cluster or the global `~/.kube/config`.

ScriptDB stores its Kubernetes and Helm state under `infra/.state/`. This
includes its kubeconfig, repository list, chart cache, and registry config.
Use the project wrappers so commands can never target another cluster:

Useful checks:

```bash
npm run infra:kubectl -- get pods -A
npm run infra:helm -- list -A
npm run infra:kubectl -- -n harbor port-forward svc/harbor-core 8090:80
```

Every wrapper and setup script checks that both the current context and cluster
name are exactly `k3d-scriptdb`. It stops before making changes if the
dedicated kubeconfig points anywhere else. Normal `kubectl` and `helm`
commands outside these wrappers continue using the user's global context.

After port forwarding, Harbor is available at `http://localhost:8090`.

## Database Server limits

Database Server quotas are enforced per signed-in user before Kubernetes
resources are created. All limits are optional and default to Unlimited:

```dotenv
SCRIPTDB_QUOTA_DEFAULT_MAX_MEMORY_MIB=
SCRIPTDB_QUOTA_DEFAULT_MAX_CPU_M=
SCRIPTDB_QUOTA_DEFAULT_MAX_SERVERS=
SCRIPTDB_QUOTA_DEFAULT_MAX_STORAGE_GIB=
```

Like `web-deploy`, the CPU and memory maximums are also the cap assigned to
each new server. Users can choose CPU, memory, and persistent storage while
creating a server. The API checks compute against both the per-server ceiling
and remaining aggregate quota, and checks storage against the remaining
storage quota. The usage meter sums the specification actually reserved by
each server.

The Create Server form starts with these defaults:

```dotenv
SCRIPTDB_SERVER_MEMORY_MIB=1024
SCRIPTDB_SERVER_CPU_M=1000
SCRIPTDB_SERVER_STORAGE_SIZE=1Gib
```

When a default is above the current per-server limit, the form automatically
uses the limit instead. Restart the ScriptDB server process after changing
these environment values.

## Database Server public hostnames

New servers use an OAuth-user-aware, random public prefix:

```text
[random]-[user]-db-scriptdb.example.com
[random]-[user]-dbws-scriptdb.example.com
[random]-[user]-api-scriptdb.example.com
```

The random prefix is stored on the StatefulSet, so it remains unchanged after
refreshes and restarts. WebSocket and HTTP API hostnames route through
ingress-nginx. The raw Database TCP hostname requires Cloudflare Access TCP,
Spectrum, or WARP as described in `infra/cloudflare/README.md`.

Each new server also receives exact Cloudflare Tunnel ingress rules and
proxied CNAME records for all three hostnames. Deleting the Database Server
removes those exact Cloudflare rules and DNS records before its StatefulSet,
Service, Secret, Ingress, and persistent volume claim are deleted.

## Layout

- `k3d/`: cluster definition and cluster lifecycle.
- `helm/`: Harbor and ingress-nginx values.
- `k8s/`: namespaces, registry secrets, cloudflared, and node registry setup.
- `nginx/`: legacy local reverse-proxy configuration kept for reference.
- `cloudflare/`: Cloudflare notes for the previous host-based setup.

The ScriptDB Control Plane and the new runtime Dockerfile can be added on top
of this base. `k8s/kaniko-job.example.yaml` intentionally requires an explicit
`DOCKERFILE_PATH`; the old Local/Cloud runtime Dockerfiles were removed.
