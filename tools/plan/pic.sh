# 真实时间截几组，拼成 s/C.jpg：pic.sh V "组1 步骤…" "组2 …"，步骤写 名字=js，用 ;; 隔开
V="$1"; shift; cd "$V"; python -X utf8 uibuild.py "$V" ui_test.html >/dev/null; mkdir -p s/r; rm -f s/r/*.png; N=()
for g in "$@"; do A=(); while IFS= read -r l; do [ -n "$l" ] && A+=("${W:-0.7}:$l") && N+=("${l%%=*}"); done < <(printf '%s\n' "$g" | sed 's/;;/\n/g'); node cdp.mjs ui_test.html "$V/s/r" ${SIZE:-1600x938} "${A[@]}" 2>&1 | grep -v '^$' & done; wait
cd s/r; python - "${N[@]}" <<'P'
import sys,os; from PIL import Image; N=[n for n in sys.argv[1:] if os.path.exists(n+'.png')]; r=-(-len(N)//2); im=Image.new('RGB',(2560,750*r))
for i,n in enumerate(N): im.paste(Image.open(n+'.png').convert('RGB').resize((1280,750),Image.LANCZOS),(i%2*1280,i//2*750))
im.save('../C.jpg',quality=88); print(N)
P
