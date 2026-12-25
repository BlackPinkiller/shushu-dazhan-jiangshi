#!/bin/sh
# 全部渲成品，一张接一张（几分钟）
cd "$(dirname "$0")"; for a in "land.py main" "land.py fore" "town.py" "wall.py top" "wall.py face"; do echo "== $a"; bash run.sh $a; done
bash run.sh logs.py; bash run.sh trench.py
