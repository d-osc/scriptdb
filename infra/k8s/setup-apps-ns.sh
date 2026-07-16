#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=../lib/windows-tools.sh
. "${SCRIPT_DIR}/../lib/windows-tools.sh"
# shellcheck source=../lib/context.sh
. "${SCRIPT_DIR}/../lib/context.sh"
scriptdb_resolve_windows_tools kubectl
scriptdb_require_context

NAMESPACE="${SCRIPTDB_APPS_NAMESPACE:-scriptdb-apps}"
HARBOR_HOST="${HARBOR_HOST:-core.harbor-scriptdb.svc.cluster.local:80}"
HARBOR_USER="${HARBOR_USER:-admin}"
HARBOR_PASS="${HARBOR_PASS:-Harbor12345}"

kubectl create namespace "${NAMESPACE}" --dry-run=client -o yaml | kubectl apply -f -
kubectl -n "${NAMESPACE}" create secret docker-registry harbor-pull \
  --docker-server="${HARBOR_HOST}" \
  --docker-username="${HARBOR_USER}" \
  --docker-password="${HARBOR_PASS}" \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n "${NAMESPACE}" create serviceaccount scriptdb-runner \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n "${NAMESPACE}" patch serviceaccount scriptdb-runner --type merge \
  -p '{"imagePullSecrets":[{"name":"harbor-pull"}]}' >/dev/null
