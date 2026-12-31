#!/usr/bin/env bash
# 在 Git Bash 中顺序拍摄。T=1 的小样另存，不会替换正式成品。
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
root="$PWD/../../art/raw/dam/upright"
mkdir -p "$root/optix"
if command -v cygpath >/dev/null; then root="$(cygpath -am "$root")"; fi
export OPTIX_CACHE_PATH="$root/optix"
export OUT="$root"
if [[ -n "${T:-}" ]]; then export OUT="$root/test"; mkdir -p "$OUT"; fi
render() {
    local scene="$1"
    shift
    "${BLENDER:-D:/Others/Blender/blender.exe}" -b -t 6 --factory-startup --python-exit-code 1 -P "$scene" -- "$@"
}
render dam.py ground near wat bank hill city fore
render dam.py parts shadow a b e
render dam.py gates
render dam.py flood
render dam_wall.py face top
render dam_town.py plots yard camp0 camp1 camp2 west
if [[ -z "${T:-}" ]]; then
    py="${PYTHON:-python}"
    if ! command -v "$py" >/dev/null; then py="F:/Tools/Hunyuan3Dmv2/ComfyUI-Hunyuan3D/.venv/Scripts/python.exe"; fi
    "$py" -X utf8 compile_dam.py
fi
