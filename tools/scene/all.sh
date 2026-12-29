#!/bin/sh
# 全部渲成品，渲完 python compile.py 切图，再跑 plots.py 抠田（只改一样就单渲那一样，compile.py 后面写它的名字）
cd "$(dirname "$0")"; for a in ground whole ruin; do bash run.sh land.py $a & done; wait; for a in ground whole ruin; do bash run.sh shade.py land $a & done; wait       # 城外：分三份一起渲；显存紧就一份一份来，断了加 RESUME=1 接着渲
for a in "land.py fore" "town.py yard" "town.py west" "wall3.py top3" "wall3.py parts" "wall.py face" "life.py" "med.py" "site.py" "logs.py" "trench.py"; do echo "== $a"; bash run.sh $a; done
for s in 0 1 2 3 4; do echo "== 营地第 $s 步"; STAGE=$s bash run.sh town.py camp; STAGE=$s bash run.sh shade.py camp; done
for a in yard west top parts face; do bash run.sh shade.py $a; done
for a in "land ground" "land whole" "land ruin" "land fore" top face; do bash run.sh mask.py $a; done       # 换季、积雪的遮罩
