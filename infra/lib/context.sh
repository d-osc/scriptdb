#!/usr/bin/env bash

# ScriptDB owns a dedicated kubeconfig so its infrastructure commands never
# read, merge, or switch the global context used by web-deploy.
SCRIPTDB_INFRA_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPTDB_INFRA_STATE_DIR="${SCRIPTDB_INFRA_STATE_DIR:-${SCRIPTDB_INFRA_DIR}/.state}"
SCRIPTDB_KUBECONFIG="${SCRIPTDB_KUBECONFIG:-${SCRIPTDB_INFRA_STATE_DIR}/kubeconfig}"
SCRIPTDB_HELM_STATE_DIR="${SCRIPTDB_HELM_STATE_DIR:-${SCRIPTDB_INFRA_STATE_DIR}/helm}"
SCRIPTDB_HELM_REPOSITORY_CONFIG="${SCRIPTDB_HELM_REPOSITORY_CONFIG:-${SCRIPTDB_HELM_STATE_DIR}/repositories.yaml}"
SCRIPTDB_HELM_REPOSITORY_CACHE="${SCRIPTDB_HELM_REPOSITORY_CACHE:-${SCRIPTDB_HELM_STATE_DIR}/repository}"
SCRIPTDB_HELM_REGISTRY_CONFIG="${SCRIPTDB_HELM_REGISTRY_CONFIG:-${SCRIPTDB_HELM_STATE_DIR}/registry.json}"

mkdir -p "${SCRIPTDB_INFRA_STATE_DIR}" "${SCRIPTDB_HELM_REPOSITORY_CACHE}"
export SCRIPTDB_INFRA_DIR
export SCRIPTDB_INFRA_STATE_DIR
export SCRIPTDB_KUBECONFIG
export SCRIPTDB_HELM_STATE_DIR
export SCRIPTDB_HELM_REPOSITORY_CONFIG
export SCRIPTDB_HELM_REPOSITORY_CACHE
export SCRIPTDB_HELM_REGISTRY_CONFIG
export KUBECONFIG="${SCRIPTDB_KUBECONFIG}"

scriptdb_expected_context() {
  printf 'k3d-%s' "${SCRIPTDB_CLUSTER_NAME:-scriptdb}"
}

scriptdb_require_cluster_name() {
  local cluster_name="${SCRIPTDB_CLUSTER_NAME:-scriptdb}"
  case "${cluster_name}" in
    scriptdb|scriptdb-*) ;;
    *)
      echo "ERROR: Refusing non-ScriptDB cluster name: ${cluster_name}"
      echo "       SCRIPTDB_CLUSTER_NAME must be scriptdb or start with scriptdb-."
      return 1
      ;;
  esac
}

scriptdb_require_context() {
  local expected actual cluster
  scriptdb_require_cluster_name
  expected="$(scriptdb_expected_context)"

  if [ ! -s "${SCRIPTDB_KUBECONFIG}" ]; then
    echo "ERROR: ScriptDB kubeconfig does not exist: ${SCRIPTDB_KUBECONFIG}"
    echo "       Run npm run infra:setup first."
    return 1
  fi

  actual="$(kubectl config current-context 2>/dev/null || true)"
  cluster="$(kubectl config view --minify -o jsonpath='{.contexts[0].context.cluster}' 2>/dev/null || true)"
  if [ "${actual}" != "${expected}" ] || [ "${cluster}" != "${expected}" ]; then
    echo "ERROR: Refusing to run ScriptDB infrastructure against another cluster."
    echo "       Expected: ${expected}"
    echo "       Context:  ${actual:-<none>}"
    echo "       Cluster:  ${cluster:-<none>}"
    return 1
  fi
}

scriptdb_helm() {
  helm \
    --kubeconfig "${SCRIPTDB_KUBECONFIG}" \
    --repository-config "${SCRIPTDB_HELM_REPOSITORY_CONFIG}" \
    --repository-cache "${SCRIPTDB_HELM_REPOSITORY_CACHE}" \
    --registry-config "${SCRIPTDB_HELM_REGISTRY_CONFIG}" \
    "$@"
}
