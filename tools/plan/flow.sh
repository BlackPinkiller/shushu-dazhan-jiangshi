# 每条流程一个无头浏览器，真实时间，同时跑：flow.sh V night shop …
V="$1"; shift; cd "$V"; python -X utf8 uibuild.py "$V" ui_test.html >/dev/null; python -X utf8 - <<'P'
s=open('ui_test.html',encoding='utf8').read(); open('ui_flow.html','w',encoding='utf8').write(s.replace('</body>','<script>'+open('flow.js',encoding='utf8').read()+'</script></body>'))
P
P0=$(date +%s); for f in "$@"; do (T=11; [ $f = camp ] && T=29; [ $f = night ] && T=22; [ $f = dragg ] && T=16; [ $f = shop ] && T=15; [ $f = lab ] && T=16; node cdp.mjs ui_flow.html "$V/s/r" 1600x938 "0.6:_a=void F.$f().catch(e=>{console.error('◆✗'+e.stack);done()})" "$T:_z=0" > s/f_$f.txt 2>&1) & done; wait; for f in "$@"; do echo "== $f"; cut -c1-520 s/f_$f.txt; done
