#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

# shellcheck source=../lib/windows-tools.sh
. "${SCRIPT_DIR}/../lib/windows-tools.sh"
# shellcheck source=../lib/context.sh
. "${SCRIPT_DIR}/../lib/context.sh"
scriptdb_resolve_windows_tools kubectl
scriptdb_require_context

if [ -z "${CLOUDFLARE_TUNNEL_TOKEN:-}" ] && [ -f "${REPO_ROOT}/.env" ]; then
  CLOUDFLARE_TUNNEL_TOKEN="$(grep -E '^CLOUDFLARE_TUNNEL_TOKEN=' "${REPO_ROOT}/.env" | head -1 | cut -d= -f2-)"
fi
if [ -z "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]; then
  echo "ERROR: CLOUDFLARE_TUNNEL_TOKEN is required."
  exit 1
fi

kubectl create namespace cloudflared --dry-run=client -o yaml | kubectl apply -f -
kubectl -n cloudflared create secret generic cloudflared-token \
  --from-literal=token="${CLOUDFLARE_TUNNEL_TOKEN}" \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f "${SCRIPT_DIR}/cloudflared.yaml"
kubectl -n cloudflared rollout status deploy/cloudflared --timeout=120s
