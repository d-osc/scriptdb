#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${ENV_FILE:-${REPO_ROOT}/.env}"

# shellcheck source=lib/windows-tools.sh
. "${SCRIPT_DIR}/lib/windows-tools.sh"
# shellcheck source=lib/context.sh
. "${SCRIPT_DIR}/lib/context.sh"
scriptdb_resolve_windows_tools docker kubectl k3d helm curl

if [ -f "${ENV_FILE}" ]; then
  set -a
  # shellcheck disable=SC1090
  . "${ENV_FILE}"
  set +a
fi

for tool in docker kubectl k3d helm curl; do
  if ! command -v "${tool}" >/dev/null 2>&1; then
    echo "ERROR: ${tool} is required and was not found on PATH."
    exit 1
  fi
done

HARBOR_NAMESPACE="${HARBOR_NAMESPACE:-harbor}"
HARBOR_PASS="${HARBOR_PASS:-Harbor12345}"
scriptdb_require_cluster_name

echo "==> [1/7] Creating ScriptDB k3d cluster"
"${SCRIPT_DIR}/k3d/setup.sh"
scriptdb_require_context

echo "==> [2/7] Adding Helm repositories"
scriptdb_helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx >/dev/null 2>&1 || true
scriptdb_helm repo add harbor https://helm.goharbor.io >/dev/null 2>&1 || true
scriptdb_helm repo update >/dev/null

echo "==> [3/7] Installing ingress-nginx"
scriptdb_helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx --create-namespace \
  --values "${SCRIPT_DIR}/helm/ingress-nginx-values.yaml" \
  --wait --timeout 5m

echo "==> [4/7] Installing Harbor"
scriptdb_helm upgrade --install harbor harbor/harbor \
  --namespace "${HARBOR_NAMESPACE}" --create-namespace \
  --values "${SCRIPT_DIR}/helm/harbor-values.yaml" \
  --set "harborAdminPassword=${HARBOR_PASS}" \
  --wait --timeout 10m

echo "==> [5/7] Configuring the k3d node for Harbor HTTP pulls"
"${SCRIPT_DIR}/k8s/setup-k3d-node.sh"

echo "==> [6/7] Creating build/app namespaces and Harbor project"
"${SCRIPT_DIR}/k8s/setup-build-ns.sh"
"${SCRIPT_DIR}/k8s/setup-apps-ns.sh"
"${SCRIPT_DIR}/k8s/setup-harbor-project.sh"

echo "==> [7/7] Installing Cloudflare Tunnel connector"
if [ -n "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]; then
  "${SCRIPT_DIR}/k8s/setup-cloudflared.sh"
else
  echo "    CLOUDFLARE_TUNNEL_TOKEN is empty; cloudflared installation skipped."
  echo "    Add the token to .env and run infra/k8s/setup-cloudflared.sh later."
fi

echo
echo "ScriptDB infrastructure is ready."
kubectl get pods -A
echo
scriptdb_helm list -A
