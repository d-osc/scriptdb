#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLUSTER_NAME="${SCRIPTDB_CLUSTER_NAME:-scriptdb}"

# shellcheck source=../lib/context.sh
. "${SCRIPT_DIR}/../lib/context.sh"
scriptdb_require_cluster_name

echo "==> Recreating k3d cluster ${CLUSTER_NAME}"
k3d cluster delete "${CLUSTER_NAME}" >/dev/null 2>&1 || true
k3d cluster create \
  --config "${SCRIPT_DIR}/cluster.yaml" \
  --kubeconfig-update-default=false \
  --kubeconfig-switch-context=false \
  --wait

# Write only ScriptDB's dedicated config. Never merge it into ~/.kube/config.
KUBECONFIG_TEMP="$(mktemp "${SCRIPTDB_INFRA_STATE_DIR}/kubeconfig.XXXXXX")"
trap 'rm -f "${KUBECONFIG_TEMP}"' EXIT
k3d kubeconfig get "${CLUSTER_NAME}" > "${KUBECONFIG_TEMP}"
mv "${KUBECONFIG_TEMP}" "${SCRIPTDB_KUBECONFIG}"
chmod 600 "${SCRIPTDB_KUBECONFIG}"

# Docker Desktop on Windows commonly exposes the API through localhost more
# reliably than host.docker.internal.
SERVER_URL="$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')"
SERVER_PORT="${SERVER_URL##*:}"
kubectl config set-cluster "k3d-${CLUSTER_NAME}" --server="https://localhost:${SERVER_PORT}" >/dev/null

scriptdb_require_context
kubectl get nodes
