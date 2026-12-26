"""界面样张要的图全切好放进 as/，as.json 记大小和锚点。在项目目录跑：python assets.py v3目录"""
import sys, json, os, glob, numpy as np; from PIL import Image, ImageDraw, ImageFilter; sys.path.insert(0, sys.argv[1]); V = sys.argv[1]; A = V + '/as'; os.makedirs(A, exist_ok=True); J = {}; import hires
L = Image.LANCZOS; sz = 0
def save(im, n, q=82, **k): im.save(f'{A}/{n}.webp', quality=q, method=6, alpha_quality=88); J[n] = [im.width, im.height, *k.get('o', ())]
def raw(n): a = np.load(f'art/raw/{n}.npy').astype(np.float32); return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def fit(im, k): p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; q = Image.fromarray(np.clip(p, 0, 255).astype(np.uint8), 'RGBA').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), L); r = np.asarray(q).astype(np.float32); r[..., :3] = np.clip(r[..., :3] / np.maximum(r[..., 3:] / 255, 1e-3), 0, 255); return Image.fromarray(r.astype(np.uint8), 'RGBA')
def trim(im, o=(0, 0), t=6): a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > t); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); return im.crop(b), (round(float(o[0] - b[0]), 1), round(float(o[1] - b[1]), 1))
# 大图
for n in ('bench', 'rack', 'draft', 'mapt'): save(raw('ui_' + n).convert('RGB'), n, 80)
nt = Image.open('tools/.shots/ui_night.jpg').convert('RGB'); save(nt.resize((1600, 900), L), 'night', 80); dy = Image.open('tools/.shots/ui_day.jpg').convert('RGB'); save(dy.resize((1600, 900), L), 'day', 80)
sky = nt.crop((1500, 0, 2400, 300)).resize((1600, 520), L).filter(ImageFilter.GaussianBlur(5)); save(sky, 'sky', 70); save(raw('ui_gate'), 'gate', 78); save(raw('ui_rack').convert('RGB').crop((0, 206, 1600, 246)), 'shelf', 80)
y = Image.open(V + '/yardbg.webp').convert('RGB'); y = y.resize((1600, round(y.height * 1600 / y.width)), L); save(y.crop((0, 90, 1600, 990)), 'yard', 82); print('yard', y.size)
b = raw('ui_bench').convert('RGB').crop((330, 200, 1190, 620)); q = np.asarray(b).astype(np.float32); lo = np.asarray(b.filter(ImageFilter.GaussianBlur(70))).astype(np.float32); q = np.clip((q - lo) * .8 + np.array([92, 96, 64]), 0, 255).astype(np.uint8); save(Image.fromarray(np.concatenate([q, q[:, ::-1]], 1)), 'cloth', 78)
p = Image.open('art/raw/fieldmap.png').convert('RGB').crop((1720, 200, 2560, 640)).filter(ImageFilter.GaussianBlur(14)); r = np.random.default_rng(3).normal(0, 3.2, (440, 840, 1)); save(Image.fromarray(np.clip(np.asarray(p) * 1.05 + r, 0, 255).astype(np.uint8)), 'paper', 78)
# 小物件：都按同一个比例
for n in 'wood food part ammo shell med tags vise roll comp hammer book drum flare boom abox tentr pick rope barrow skull fuel seeds brick'.split(): im, _ = trim(fit(raw('ui_' + n), .62)); save(im, 'i_' + n, 84)
for n in 'pblue pred polive pdark pcream'.split(): save(raw('ui_' + n).resize((468, 138), L), n, 80)
t = raw('ui_bigtag'); m = Image.new('L', t.size, 0); ImageDraw.Draw(m).rounded_rectangle((16, 16, t.width - 17, t.height - 17), 58, fill=255); a = np.asarray(t).copy(); a[..., 3] = np.minimum(a[..., 3], np.asarray(m.filter(ImageFilter.GaussianBlur(.8)))); save(Image.fromarray(a), 'bigtag', 82)
# 鼠
W = hires.WANT
def mouse(n, c, k): z = np.load(f'{V}/mice/{n}.npz'); return fit(Image.fromarray((np.clip(hires.color(z, c), 0, 1) * 255).astype(np.uint8)), k), [v * k for v in z['o']]
ROW = [('花卷', 'x.m1i0', 0), ('点点', 'dd.idle0', 0), ('奶油', 'ny.idle0', 0), ('板栗', 'x.lewisi0', 5), ('芝麻', 'x.mp18i0', 1), ('年糕', 'x.gew98i0', 3), ('土豆', 'x.w1897i0', 9), ('豆包', 'x.m1928i0', 7), ('麻薯', 'x.sq1r0', 6), ('榆钱', 'x.sq1m0', 9), ('铁蛋', 'x.sq1s0', 8), ('小满', 'x.sq1g0', 10), ('米粒', 'x.lhm0', 13), ('馒头', 'x.ltc0', 11), ('纽扣', 'x.lcl0', 0), ('螺丝', 'x.lca0', 4), ('扳手', 'x.lrd0', 12), ('火柴', 'x.nurw0', 15), ('铆钉', 'x.cookw0', 2), ('麦子', 'x.farmw0', 3), ('高粱', 'x.nap0', 14), ('山楂', 'x.docw0', 8)]
for i, (nm, n, c) in enumerate(ROW):
    im, o = mouse(n, c, 1.); im, o = trim(im, o); save(im, f'm{i}', 84, o=o)
    H = 2.6; al = np.asarray(im)[..., 3] > 90; top = int(np.nonzero(al.any(1))[0][0]); cx = np.nonzero(al[top:top + round(13 * H)])[1].mean() + 7 * H; cy = top + 27 * H; s = 31 * H        # 头像：从最高那点（耳朵、帽子）往下找
    save(im.crop((round(cx - s), round(cy - s), round(cx + s), round(cy + s))).resize((104, 104), L), f'h{i}', 82)
J['row'] = [r[0] for r in ROW]
# 营地里走动干活的小鼠：一排一只的毛色
JS = [json.load(open(f'art/{n}.json')) for n in ('camp', 'rats')]; IM = [(Image.open(f'art/{n}.webp').convert('RGBA'), Image.open(f'art/{n}_w.webp').convert('RGBA')) for n in ('camp', 'rats')]
FR = [f'x.walk{k}' for k in range(8)] + [f'x.lhm{k}' for k in range(3)] + [f'x.lch{k}' for k in range(4)] + [f'x.lca{k}' for k in range(8)] + [f'x.look{k}' for k in range(4)] + [f'x.farmh{k}' for k in range(4)] + [f'x.farmp{k}' for k in range(2)] + [f'x.cooks{k}' for k in range(3)] + [f'x.eat{k}' for k in range(4)]; CW, CH, OX, OY = 132, 100, 74, 96; k = .8; SH = Image.new('RGBA', (CW * len(FR), CH * 5))
for r, c in enumerate((0, 1, 2, 5, 9)):
    for q, n in enumerate(FR): i = 0 if n in JS[0]['f'] else 1; x, y0, w, h, ox, oy = JS[i]['f'][n]; bx = (x, y0, x + w, y0 + h); z = dict(a=np.asarray(IM[i][0].crop(bx)), w=np.asarray(IM[i][1].crop(bx))); im = fit(Image.fromarray((np.clip(hires.color(z, c), 0, 1) * 255).astype(np.uint8)), k); SH.paste(im, (q * CW + round(OX - ox * k), r * CH + round(OY - oy * k)))
save(SH, 'crew', 82); J['crewf'] = dict(cw=CW, ch=CH, ox=OX, oy=OY, walk=[0, 8], ham=[8, 3], chop=[11, 4], haul=[15, 8], look=[23, 4], hoe=[27, 4], pickc=[31, 2], cook=[33, 3], eat=[36, 4])
# 同一只鼠换枪：每样枪一张底图，毛色在网页里上（a 底、w 三份毛色、t 深浅）
for q, n in dict(rifle='x.gew98i0', smg='x.mp18i0', shot='x.w1897i0', lmg='x.lewisi0', gren='x.sq1g0', snip='x.gew98si0', pistol='x.idle0').items():
    z = np.load(f'{V}/mice/{n}.npz'); a, w = Image.fromarray(z['a']), z['w']; al = np.asarray(a)[..., 3]; ys, xs = np.nonzero(al > 6); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); ox, oy = z['o']; sz_ = (round((b[2] - b[0]) * .8), round((b[3] - b[1]) * .8))
    save(fit(a.crop(b), .8), 'k_' + q, 84, o=(round(float(ox - b[0]) * .8, 1), round(float(oy - b[1]) * .8, 1))); save(Image.fromarray(w[..., :3]).crop(b).resize(sz_, L), 'k_' + q + '_w', 84); save(Image.fromarray(w[..., 3]).crop(b).resize(sz_, L), 'k_' + q + '_t', 80)
def KO(i): N, f = hires.COAT(); a, b = hires.CO[i % 16].split(); return np.round(np.array(f[a](*N[b])), 3).tolist()
J['coat'] = [KO(r[2]) for r in ROW]
# 菜地和饭菜
im = Image.open('art/farm.webp').convert('RGBA'); save(im, 'crop', 84); J['cropf'] = {k: v for k, v in json.load(open('art/farm.json'))['f'].items() if not k.startswith('stove')}
FJ = json.load(open('art/food.json')); im = Image.open('art/food.webp').convert('RGBA'); cw, ch = im.width // FJ['c'], im.height // FJ['r']
for n in 'potato carrot rice wheat pea pumpkin corn tomato cabbage shroom berry egg d_tomegg d_cabbage d_pie d_carrot d_bread d_roast s_tom s_pump'.split(): v = FJ['f'][n]; v = v if isinstance(v, list) else [v % FJ['c'], v // FJ['c']]; x, y0 = (v[0], v[1]) if v[0] < FJ['c'] and v[1] < FJ['r'] else (v[0] // cw, v[1] // ch); c, _ = trim(im.crop((x * cw, y0 * ch, x * cw + cw, y0 * ch + ch))); save(c, 'f_' + n, 84)
# 枪
for f in glob.glob(V + '/guns/*_420.png'): n = os.path.basename(f)[:-8]; save(Image.open(f).resize([round(v * .8) for v in Image.open(f).size], L), 'g_' + n, 84); im = Image.open(V + f'/guns/{n}_bp.png'); save(im, 'b_' + n, 70)
for n in ('m1928', 'm1', 'vickers'): im = Image.open(V + f'/guns/{n}_1300.png'); save(im.resize([round(v * .86) for v in im.size], L), 'big_' + n, 86)
# 房子、脚手架
k = .6634
for n in 'beds2 beds3 beds4 shop2 shop3 scL1b scL1f scL2b scL2f scM1b scM1f scM2b scM2f grL grM'.split(): im, o = trim(fit(raw('site_' + n), k), (170 * 2.4 * k, 215 * 2.4 * k)); save(im, 's_' + n, 82, o=o)
for n in 'beds bench ammo depot board radio fire table smoke comp saw'.split(): im, o = trim(fit(raw('life_' + n), k), (130 * 2.4 * k, 210 * 2.4 * k)); save(im, 's_' + n, 82, o=o)
MJ = json.load(open('art/med.json')); mi = Image.open('art/med.webp').convert('RGBA')
for n, (x, y0, w, h, ox, oy) in MJ['f'].items(): im, o = trim(fit(mi.crop((x, y0, x + w, y0 + h)), k), (ox * k, oy * k)); save(im, 's_' + n, 82, o=o)
# 丧尸头像、支援图
B = json.load(open('art/book.json')); im = Image.open('art/book.webp').convert('RGBA')
for n, (x, y0) in B['f'].items(): c, _ = trim(im.crop((x * 300, y0 * 330, x * 300 + 300, y0 * 330 + 330))); save(fit(c, .5), 'z_' + n, 80)
I = json.load(open('art/icons.json')); im = Image.open('art/icons.webp').convert('RGBA')
for n in ('gun75', 's1917', 'm240fr', 'nbw41', 'il2', 'katyusha', 'gun152', 'ac47'):
    if n in I['f']: x, y0 = I['f'][n]; c, _ = trim(im.crop((x * I['w'], y0 * I['h'], (x + 1) * I['w'], (y0 + 1) * I['h']))); save(fit(c, .5), 'u_' + n, 82)
    else: print('没图', n)
json.dump(J, open(V + '/as.json', 'w', encoding='utf8'), ensure_ascii=False); print(len(J), sum(os.path.getsize(f) for f in glob.glob(A + '/*.webp')) // 1024, 'KB')
