import sys, json, base64, glob, os, re; V, out = sys.argv[1], sys.argv[2]; rd = lambda n: open(f'{V}/{n}', encoding='utf8').read(); js = '\n'.join(rd(n) for n in ('skills.js', 'ui0.js', 'ui.js', 'ui1.js', 'ui2.js')); J = json.loads(rd('as.json')); dyn = ('s_', 'm', 'h', 'i_', 'z_', 'u_', 'g_', 'b_', 'G_'); A = {}
used = lambda n: re.search(r"['\"`]" + re.escape(n) + r"['\"`]", js) is not None or re.search(r"AS\." + re.escape(n) + r"\b", js) is not None
KEEP = lambda n: used(n) or re.fullmatch(r'[mh]\d+', n) or n[:2] in ('k_', 'f_', 'y_') or n in ('crop', 'crew', 'rack', 'cloth', 'paper') or n.startswith('big') or n.startswith('s_sc') or n.startswith('s_gr') or (n[:2] in ('g_', 'b_', 'z_') and re.search(r"['\"`]" + re.escape(n[2:]) + r"[:'\"`]", js)) or n.startswith('i_') and used(n); GD = {k: v[:6] for k, v in json.loads(rd('gdat.json')).items() if re.search(r"['\"`{ ]" + re.escape(k) + r"['\"`:]", js)}
for f in sorted(glob.glob(V + '/as/*.webp')):
    n = os.path.basename(f)[:-5]
    if KEEP(n): A[n] = 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
strip = lambda s: re.sub(r"\nif \(typeof module.*", '', s)
h = f'''<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>鼠鼠大战僵尸　界面样张</title><style>{rd('ui.css')}</style></head><body><div id="wrap"><div id="st"></div></div><nav id="jump"></nav><script>const AS={json.dumps(A)},SZ={json.dumps(J, ensure_ascii=False)},GD={json.dumps(GD, ensure_ascii=False)};
{strip(rd('exp.js'))}
{js}</script></body></html>'''
open(out, 'w', encoding='utf8', newline='\n').write(h); print(len(A), '张图', len(h) // 1024, 'KB')
