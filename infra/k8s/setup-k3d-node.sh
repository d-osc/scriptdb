#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=../lib/windows-tools.sh
. "${SCRIPT_DIR}/../lib/windows-tools.sh"
# shellcheck source=../lib/context.sh
. "${SCRIPT_DIR}/../lib/context.sh"
scriptdb_resolve_windows_tools docker kubectl
scriptdb_require_context

CLUSTER_NAME="${SCRIPTDB_CLUSTER_NAME:-scriptdb}"
NODE="${K3D_NODE:-k3d-${CLUSTER_NAME}-server-0}"
HARBOR_NAMESPACE="${HARBOR_NAMESPACE:-harbor}"
HARBOR_ALIAS_NAMESPACE="${HARBOR_ALIAS_NAMESPACE:-harbor-scriptdb}"
HARBOR_ALIAS_SERVICE="${HARBOR_ALIAS_SERVICE:-core}"
HARBOR_BACKEND_SERVICE="${HARBOR_BACKEND_SERVICE:-harbor-core}"
HARBOR_HOST="${HARBOR_HOST:-core.harbor-scriptdb.svc.cluster.local:80}"
HARBOR_USER="${HARBOR_USER:-admin}"
HARBOR_PASS="${HARBOR_PASS:-Harbor12345}"
HARBOR_DNS="${HARBOR_HOST%:*}"
HARBOR_BACKEND_DNS="${HARBOR_BACKEND_SERVICE}.${HARBOR_NAMESPACE}.svc.cluster.local"

echo "==> Creating Harbor DNS alias ${HARBOR_DNS}"
kubectl create namespace "${HARBOR_ALIAS_NAMESPACE}" --dry-run=client -o yaml | kubectl apply -f -
cat <<EOF | kubectl apply -f -
apiVersion: v1
kind: Service
metadata:
  name: ${HARBOR_ALIAS_SERVICE}
  namespace: ${HARBOR_ALIAS_NAMESPACE}
  labels:
    app.kubernetes.io/name: harbor-alias
    app.kubernetes.io/part-of: scriptdb
spec:
  type: ExternalName
  externalName: ${HARBOR_BACKEND_DNS}
EOF

echo "==> Locating Harbor ClusterIP"
HARBOR_IP="$(kubectl -n "${HARBOR_NAMESPACE}" get svc "${HARBOR_BACKEND_SERVICE}" -o jsonpath='{.spec.clusterIP}')"

echo "==> Adding ${HARBOR_DNS} to ${NODE} /etc/hosts"
docker exec "${NODE}" sh -c "grep -v '# scriptdb-harbor$' /etc/hosts > /tmp/hosts.new || true"
docker exec "${NODE}" sh -c "echo '${HARBOR_IP} ${HARBOR_DNS} ${HARBOR_BACKEND_DNS} # scriptdb-harbor' >> /tmp/hosts.new && cat /tmp/hosts.new > /etc/hosts"

echo "==> Configuring containerd HTTP registry trust"
CERTS_DIR="/var/lib/rancher/k3s/agent/etc/containerd/certs.d"
BASIC_B64="$(printf '%s:%s' "${HARBOR_USER}" "${HARBOR_PASS}" | base64 | tr -d '\r\n')"
for registry in "${HARBOR_DNS}" "${HARBOR_DNS}:80"; do
  docker exec "${NODE}" sh -c "mkdir -p '${CERTS_DIR}/${registry}'"
  docker exec "${NODE}" sh -c "cat > '${CERTS_DIR}/${registry}/hosts.toml' <<EOF
server = \"http://${HARBOR_DNS}:80/v2\"

[host.\"http://${HARBOR_DNS}:80/v2\"]
  capabilities = [\"pull\", \"resolve\", \"push\"]
  authorizations = [\"Basic ${BASIC_B64}\"]
EOF"
done

kubectl -n "${HARBOR_NAMESPACE}" patch configmap "${HARBOR_BACKEND_SERVICE}" --type merge \
  -p "{\"data\":{\"EXT_ENDPOINT\":\"http://${HARBOR_DNS}:80\"}}" >/dev/null || true
kubectl -n "${HARBOR_NAMESPACE}" rollout restart "deploy/${HARBOR_BACKEND_SERVICE}" >/dev/null
kubectl -n "${HARBOR_NAMESPACE}" rollout status "deploy/${HARBOR_BACKEND_SERVICE}" --timeout=120s
