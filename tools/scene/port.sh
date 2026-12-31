#!/usr/bin/env bash
# T=1 只拍小样，不覆盖主图。
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
root="$PWD/../../art/raw/port"
mkdir -p "$root/optix"
if command -v cygpath >/dev/null; then root="$(cygpath -am "$root")"; fi
export OPTIX_CACHE_PATH="$root/optix"
export OUT="$root"
if [[ -n "${T:-}" ]]; then export OUT="$root/test"; mkdir -p "$OUT"; fi
render() {
    local scene="$1"
    shift
    "${BLENDER:-D:/Others/Blender/blender.exe}" -b -t 5 --factory-startup --python-exit-code 1 -P "$scene" -- "$@"
}
render port_wall.py face gate top
render port.py ground fore near wat bank hill city
render port.py parts shadow a b e
render port_town.py plots yard camp0 camp1 camp2 west
if [[ -z "${T:-}" ]]; then
    py="${PYTHON:-python}"
    if ! command -v "$py" >/dev/null; then py="F:/Tools/Hunyuan3Dmv2/ComfyUI-Hunyuan3D/.venv/Scripts/python.exe"; fi
    "$py" -X utf8 compile_port.py
fi
