#!/usr/bin/env bash
# 在 Git Bash 里运行。T=1 另存小样，不把缺少遮罩的小图切进游戏。
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
root="$PWD/../../art/raw/mill"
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
render mill.py ground near wat bank
render mill.py ground hill city fore
render mill.py parts shadow a b e
render mill_wall.py face gate top
render mill_town.py plots yard camp0 camp1 camp2 west
render mill_pour.py run
if [[ -z "${T:-}" ]]; then
    py="${PYTHON:-python}"
    if ! command -v "$py" >/dev/null; then py="F:/Tools/Hunyuan3Dmv2/ComfyUI-Hunyuan3D/.venv/Scripts/python.exe"; fi
    "$py" -X utf8 compile_mill.py
fi
