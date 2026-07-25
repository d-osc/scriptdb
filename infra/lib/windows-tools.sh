#!/usr/bin/env bash

# WSL can execute Windows programs, but executables installed by WinGet are
# exposed as `tool.exe`. The infrastructure scripts intentionally use the
# portable names (`k3d`, `helm`, ...), so create temporary shims when only
# the Windows executable is available.
scriptdb_resolve_windows_tools() {
  local shim_dir="${TMPDIR:-/tmp}/scriptdb-infra-tools-${UID:-0}"
  local tool windows_tool

  mkdir -p "${shim_dir}"

  for tool in "$@"; do
    if command -v "${tool}" >/dev/null 2>&1; then
      continue
    fi

    windows_tool="$(command -v "${tool}.exe" 2>/dev/null || true)"
    if [ -n "${windows_tool}" ]; then
      rm -f "${shim_dir}/${tool}"
      {
        printf '%s\n' '#!/usr/bin/env bash'
        printf 'windows_tool=%q\n' "${windows_tool}"
        cat <<'SCRIPTDB_WINDOWS_SHIM'
args=()
for arg in "$@"; do
  if [[ "${arg}" == /mnt/* ]] && command -v wslpath >/dev/null 2>&1; then
    args+=("$(wslpath -w "${arg}")")
  else
    args+=("${arg}")
  fi
done
exec "${windows_tool}" "${args[@]}"
SCRIPTDB_WINDOWS_SHIM
      } > "${shim_dir}/${tool}"
      chmod +x "${shim_dir}/${tool}"
    fi
  done

  export PATH="${shim_dir}:${PATH}"
}
