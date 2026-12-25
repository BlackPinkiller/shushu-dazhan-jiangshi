#!/bin/sh
# 全部渲成品，一张接一张（几分钟）
cd "$(dirname "$0")"; for a in ground whole ruin; do bash run.sh land.py $a & done; wait; for a in ground whole ruin; do bash run.sh shade.py land $a & done; wait       # 城外：分三份一起渲；显存紧就一份一份来，断了加 RESUME=1 接着渲
for a in "land.py fore" "town.py" "wall.py top" "wall.py face"; do echo "== $a"; bash run.sh $a; done
bash run.sh logs.py; bash run.sh trench.py; for a in town top face; do bash run.sh shade.py $a; done
