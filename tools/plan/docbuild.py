import sys, json, base64, os, re, io; from PIL import Image; V, out = sys.argv[1], sys.argv[2]; rd = lambda n: open(f'{V}/{n}', encoding='utf8').read(); h, c, js, sk = rd('doc.html'), rd('doc.css'), rd('doc.js'), rd('skills.js'); SZ = json.loads(rd('as.json')); A = {}
enc = lambda b: 'data:image/webp;base64,' + base64.b64encode(b).decode()
def conv(im, q=80, w=None): im = im if not w or im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'webp', quality=q, method=6, alpha_quality=88); return enc(b.getvalue())
fd = lambda t: set(re.findall(r"['\"`]((?:z|g|i|s|u|y|p|c|f)_[a-zA-Z0-9_]+|m\d+|hy)['\"`]", t)); small = fd(sk) - fd(js)
need = fd(js) | small | {f'h{i}' for i in range(22)} | {'z_' + n for n in 'walk run brute gas armor howl climb spit raise ball crow vult butch giant iron brood king'.split()}
for n in sorted(need):
    f = f'{V}/as/{n}.webp'
    if os.path.exists(f): im = Image.open(f); A[n] = conv(im, 80, 104 if n in small else 300 if n[0] == 'm' or n[:2] in ('g_', 'y_', 'p_') else 64 if re.fullmatch(r'h(\d+|y)', n) else 460)
    else: print('没有', n)
A['map'] = conv(Image.open('art/raw/fieldmap.png').convert('RGB'), 72, 1500)
for n in 'day night tower rats shop rack lab tray camp'.split(): A['ui_' + n] = conv(Image.open(f'{V}/s/{n}.png').convert('RGB').crop((0, 0, 1600, 900)), 78, 1040)
for n in ('om_g1', 'om_g2', 'om_g3'): A[n] = conv(Image.open(f'{V}/{n}.webp').convert('RGB'), 76, 640)
a = Image.open(f'{V}/s/c1.png').convert('RGB'); s = Image.new('RGB', (900, 640)); s.paste(a.crop((830, 222, 1600, 770)).resize((900, 640), Image.LANCZOS)); P = {'night': A.get('night') or conv(Image.open(f'{V}/as/night.webp').convert('RGB'), 80), 'scaf': conv(s, 84)}
for k, v in P.items(): h = h.replace('@' + k, v)
K = lambda i: json.loads(rd(f'camp_{i}.json'))['res']; L = dict(a=K(0)['常派']['lvl'], c=K(2)['偶尔派']['lvl']); strip = lambda s: re.sub(r"\nif \(typeof module.*", '', s)
D = json.load(open(f'{V}/data2.json', encoding='utf8'))['L']; D = [dict(n=g['n'], G=[dict(id=w['id'], n=w['n']) for w in g['G']]) for g in D]; J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
t = f'''<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>鼠鼠大战僵尸　一百小时怎么走</title><style>{c}</style></head><body>{h}<script>const AS={J(A)},SZ={J({**{k: SZ[k][:2] for k in A if k in SZ}, 'row': SZ['row']})},CURVE={rd('curve.json')},AT_={rd('at.json')},LUCK={J(L)},ARMS={J(D)};
{strip(rd('stage.js'))}
{strip(rd('exp.js'))}
{sk}
{js}</script></body></html>'''
open(out, 'w', encoding='utf8', newline='\n').write(t); print(len(A), '张图', len(t) // 1024, 'KB')
