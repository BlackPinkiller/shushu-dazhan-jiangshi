"""游戏界面用的图全放进 art/ui/（样张 as/ 里的底板、图标照搬，武器图全出，鼠鼠底图多备几样姿势），大小和锚点记在 art/ui.json。
先跑 guns.py 出到 tools/.shots/guns（带 id 清单），再在项目目录跑 python -X utf8 tools/plan/gameart.py"""
import sys, json, os, glob, shutil, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, 'tools/plan'); sys.argv = sys.argv[:1]; import hires
V, O, G = 'tools/plan', 'art/ui', 'tools/.shots/guns'
os.makedirs(O, exist_ok=True); L = Image.LANCZOS; J = json.load(open(V + '/as.json', encoding='utf8')); S = {}
IDS = open(V + '/s/ids.txt').read().split()
def fit(im, k): p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; q = Image.fromarray(np.clip(p, 0, 255).astype(np.uint8), 'RGBA').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), L); r = np.asarray(q).astype(np.float32); r[..., :3] = np.clip(r[..., :3] / np.maximum(r[..., 3:] / 255, 1e-3), 0, 255); return Image.fromarray(r.astype(np.uint8), 'RGBA')
def save(im, n, q=84, o=()): im.save(f'{O}/{n}.webp', quality=q, method=6, alpha_quality=88); S[n] = [im.width, im.height, *[round(float(v), 1) for v in o]]
def trim(im, t=8): a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > t); return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
def line(im): # 蓝图：描边加里头的明暗转折（跟 guns.py 一样）
    g = np.asarray(im).astype(np.float32) / 255; al = g[..., 3]; lu = nd.gaussian_filter((g[..., :3] @ [.3, .59, .11]) * al, .8); e = np.hypot(nd.sobel(lu, 0), nd.sobel(lu, 1)); q = nd.gaussian_filter(al, .7); ed = np.hypot(nd.sobel(q, 0), nd.sobel(q, 1)); A = np.clip(np.maximum(np.clip(e * 1.7 - .10, 0, .85), np.clip(ed * .62, 0, 1)) + al * .07, 0, 1); o = np.zeros((*A.shape, 4), np.uint8); o[..., :3] = (222, 238, 246); o[..., 3] = (A * 255).astype(np.uint8); return Image.fromarray(o)
# 照搬的：底板、图标、饭菜、房子、手枪那几张
SKIP = ('bench', 'rack', 'mapt', 'draftb', 'night', 'night0', 'day', 'draft', 'yard', 'yard0', 'plots', 'crew', 'crop', 'p_dd', 'p_ny', 'p_hj', 'pblue', 'pred', 'polive', 'pdark', 'pcream', 'shelf')  # cloth、paper 样式里当底纹用
for f in sorted(glob.glob(V + '/as/*.webp')):
    n = os.path.basename(f)[:-5]
    if n in SKIP or n[:2] in ('g_', 'b_', 'u_', 'k_') or n.startswith('big_') or n[0] in 'mh' and n[1:].isdigit(): continue
    shutil.copyfile(f, f'{O}/{n}.webp'); S[n] = J[n]
# 武器：小图、蓝图、工作台上的大图。支援没有单画的，用图标那张
IJ = json.load(open('art/icons.json')); IM = Image.open('art/icons.webp').convert('RGBA'); no = []
for n in IDS:
    if os.path.exists(f'{G}/{n}_420.png'): im = Image.open(f'{G}/{n}_420.png').convert('RGBA'); bp = Image.open(f'{G}/{n}_bp.png'); big = Image.open(f'{G}/{n}_900.png').convert('RGBA')
    elif n in IJ['f']: x, y = IJ['f'][n]; w, h = IJ['w'], IJ['h']; im = trim(IM.crop((x * w, y * h, x * w + w, y * h + h))); bp = line(im); big = None
    else: no.append(n); continue
    save(fit(im, min(.8, 336 / im.width, 300 / im.height)), 'g_' + n); k = min(1, 420 / bp.height); save(bp if k == 1 else fit(bp, k), 'b_' + n, 68)
    if big: k = min(1, 560 / big.height); save(big if k == 1 else fit(big, k), 'big_' + n, 80)
print('没图的', no)
# 鼠鼠的底图：a 底、w 三份毛色、t 深浅，网页里照毛色上色
KIND = dict(rifle='x.gew98i0', smg='x.mp18i0', shot='x.w1897i0', lmg='x.lewisi0', gren='x.sq1g0', snip='x.gew98si0', fire='x.grofa3', pistol='x.pist0', idle='x.idle0', nurse='x.nurw0', doc='x.docw0', cook='x.cookw0', farm='x.farmw0', wood='x.lch1', tool='x.lca0', read='x.lrd0', teach='x.ltc0', ham='x.lhm0', nap='x.nap0', dd='dd.idle0', ny='ny.idle0')
for q, n in KIND.items():
    z = np.load(f'{V}/mice/{n}.npz'); a = Image.fromarray(z['a']); al = np.asarray(a)[..., 3]; ys, xs = np.nonzero(al > 6); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); ox, oy = z['o']; sz = (round((b[2] - b[0]) * .8), round((b[3] - b[1]) * .8))
    im = fit(Image.fromarray((np.clip(hires.color(z, 0), 0, 1) * 255).astype(np.uint8)).crop(b) if 'w' not in z else a.crop(b), .8); save(im, 'k_' + q, 84, ((ox - b[0]) * .8, (oy - b[1]) * .8))
    if 'w' in z: w = z['w']; Image.fromarray(w[..., :3]).crop(b).resize(sz, L).save(f'{O}/k_{q}_w.webp', quality=84, method=6); Image.fromarray(w[..., 3]).crop(b).resize(sz, L).save(f'{O}/k_{q}_t.webp', quality=80, method=6)
    # 头像取哪一块：从最高那点（耳朵、帽子）往下找
    H = 2.6 * .8; m = np.asarray(im)[..., 3] > 90; top = int(np.nonzero(m.any(1))[0][0]); cx = np.nonzero(m[top:top + round(13 * H)])[1].mean() + 7 * H; S['k_' + q] += [round(cx - 31 * H, 1), round(top - 4 * H, 1), round(62 * H, 1)]
import bgs; S.update(bgs.main())        # 铺满屏幕的四张另切
json.dump({'S': S, 'food': [k[2:] for k in S if k.startswith('f_')]}, open('art/ui.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
fs = glob.glob(O + '/*.webp'); print(len(fs), '张', sum(map(os.path.getsize, fs)) // 1024, 'KB')
