#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=../lib/windows-tools.sh
. "${SCRIPT_DIR}/../lib/windows-tools.sh"
# shellcheck source=../lib/context.sh
. "${SCRIPT_DIR}/../lib/context.sh"
scriptdb_resolve_windows_tools kubectl curl
scriptdb_require_context

HARBOR_NAMESPACE="${HARBOR_NAMESPACE:-harbor}"
HARBOR_PROJECT="${HARBOR_PROJECT:-scriptdb}"
HARBOR_USER="${HARBOR_USER:-admin}"
HARBOR_PASS="${HARBOR_PASS:-Harbor12345}"
FORWARD_PORT="${HARBOR_FORWARD_PORT:-18090}"

LOG_FILE="$(mktemp)"
kubectl -n "${HARBOR_NAMESPACE}" port-forward svc/harbor-core "${FORWARD_PORT}:80" >"${LOG_FILE}" 2>&1 &
FORWARD_PID=$!
cleanup() {
  kill "${FORWARD_PID}" >/dev/null 2>&1 || true
  rm -f "${LOG_FILE}"
}
trap cleanup EXIT

for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${FORWARD_PORT}/api/v2.0/health" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

STATUS="$(curl -sS -o /tmp/scriptdb-harbor-project-response -w '%{http_code}' \
  -u "${HARBOR_USER}:${HARBOR_PASS}" \
  -X POST "http://127.0.0.1:${FORWARD_PORT}/api/v2.0/projects" \
  -H 'Content-Type: application/json' \
  -d "{\"project_name\":\"${HARBOR_PROJECT}\",\"metadata\":{\"public\":\"false\"}}")"
if [ "${STATUS}" != "201" ] && [ "${STATUS}" != "409" ]; then
  echo "ERROR: Harbor project creation failed with HTTP ${STATUS}."
  cat /tmp/scriptdb-harbor-project-response
  rm -f /tmp/scriptdb-harbor-project-response
  exit 1
fi
rm -f /tmp/scriptdb-harbor-project-response
echo "Harbor project ${HARBOR_PROJECT} is ready."
