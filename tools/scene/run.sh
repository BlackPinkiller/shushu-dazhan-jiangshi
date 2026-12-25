#!/bin/sh
# 用法：T=1 sh run.sh wall.py face top（T 是小样每单位几个像素，不写就是成品）
cd "$(dirname "$0")"; "${BLENDER:-/d/Others/Blender/blender.exe}" -b --factory-startup --python-exit-code 1 -P "$1" -- "${@:2}" 2>&1 | grep -v "^$\|cycles  \|Saved\|Time:\|^Blender\|render  \|HIPEW" | tail -14
