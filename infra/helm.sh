#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# shellcheck source=lib/windows-tools.sh
. "${SCRIPT_DIR}/lib/windows-tools.sh"
# shellcheck source=lib/context.sh
. "${SCRIPT_DIR}/lib/context.sh"
scriptdb_resolve_windows_tools kubectl helm

scriptdb_require_context

scriptdb_helm "$@"
