"""装车页切图：python depart.py [名字…]，原片在 art/raw/depart（tools/scene/depart.py 渲的）。底图的天、雾在这儿画，船身下沿化进水里。尺寸记进 art/ui.json 的 S"""
import json, os, sys; import numpy as np; from PIL import Image; from scipy import ndimage as nd
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art'); RAW = A + '/raw/depart/'; OUT = os.environ.get('OUT_', A + '/ui/')
L = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'f'); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def cloud(sh, cx, cy, sd):
    r = np.random.default_rng(sd); h, w = sh; o = np.zeros(sh, 'f'); t = 0
    for i in range(5): k = .55 ** i; x, y = cx / 2 ** i, cy / 2 ** i; g = r.random((int(h / y) + 4, int(w / x) + 4)); o += k * nd.zoom(g, (y, x), order=3)[:h, :w] if y > 1.2 else 0; t += k if y > 1.2 else 0
    return o / t
# 天：[从上到下的颜色, 地平线在画面几成高, 云的亮边, 云的暗面, 云多少, 雾]
SKY = dict(trainb=(['#121a2b', '#1f2b41', '#4a4a55', '#a2664a', '#c98652'], .36, '#c07a56', '#262c3c', .60, ('#8a6a58', .20, .30, .13)), boatb=(['#27323d', '#43505a', '#7d817d', '#b89f86', '#c6a98a'], .34, '#c9b39a', '#46505a', .56, ('#b7a590', .30, .27, .10)), truckb=(['#141d30', '#2a3a55', '#5d6b85', '#a98f8c', '#d0a285'], .30, '#c79a86', '#33405a', .58, ('#8e9bb0', .26, .26, .10)))
def bg(n):
    a = np.load(RAW + n + '.npy').astype('f'); h, w = a.shape[:2]; cs, hz, hi, lo, th, (fc, fa, fy, fh) = SKY[n]; y = np.arange(h)[:, None] / h; s = np.stack([np.interp(y[:, 0] / hz, np.linspace(0, 1, 5), [L(c)[i] for c in cs]) for i in range(3)], -1)[:, None].repeat(w, 1).astype('f')
    c = cloud((h, w), w * .16, h * .055, 3); d = ss(th - .10, th + .12, c); e = np.clip((c - np.roll(c, 5, 0)) * 26 + .45, 0, 1); f = ss(.02, .14, y / hz) * (1 - ss(.86, 1.05, y / hz)); m = (d * f * .72)[..., None]; s = s * (1 - m) + (L(lo) * (1 - e[..., None]) + L(hi) * e[..., None]) * m
    if n != 'boatb': r = np.random.default_rng(4); q = np.zeros((h, w), 'f'); i = r.integers(0, int(h * hz * .55), 120), r.integers(0, w, 120); q[i] = r.uniform(.2, .8, 120); s += (nd.gaussian_filter(q, .7 * h / 900) * 3 * (1 - d) * (1 - ss(.2, .55, y / hz)))[..., None]
    al = a[..., 3:]; o = np.clip(a[..., :3], 0, 1) * al + s * (1 - al); g = (fa * np.exp(-((y - fy) / fh) ** 2) * (.55 + .9 * cloud((h, w), w * .2, h * .08, 9)))[..., None]; o = o * (1 - g) + L(fc) * g        # 远处那一带起雾，车跟背景拉开
    o = o * (1 - .46 * ss(.47, .62, y))[..., None]; x = np.abs(np.arange(w) / w - .5)[None, :, None]; return Image.fromarray((np.clip(o * (1 - .16 * ss(.3, .5, x)), 0, 1) * 255 + .5).astype('uint8'))
def car(n):
    a = np.clip(np.load(RAW + n + '.npy').astype('f'), 0, 1); h, w = a.shape[:2]
    if n.startswith('bo'): k = h / 140; e = h - 17.5 * k - 1.6 * k * np.interp(np.arange(w), np.linspace(0, w, 40), np.random.default_rng(3).random(40)); y = np.arange(h)[:, None]; a[..., 3] *= 1 - ss(0, 5.5 * k, y - e[None]); m = np.exp(-((y - e[None] + .6 * k) / (1.1 * k)) ** 2)[..., None] * .32; a[..., :3] = a[..., :3] * (1 - m) + L('#a9b5b0') * m
    return Image.fromarray((a * 255 + .5).astype('uint8'))
if __name__ == '__main__':
    N = sys.argv[1:] or ['trainb', 'boatb', 'truckb'] + [f'{p}_{c}' for p in ('tr', 'bo', 'tk') for c in ('loco', 'coach', 'flat', 'box')]; Z = {}
    for n in N: im = bg(n) if n.endswith('b') and '_' not in n else car(n); im.save(OUT + n + '.webp', quality=74 if im.mode == 'RGB' else 86, method=6); Z[n] = list(im.size); print(n, im.size, os.path.getsize(OUT + n + '.webp'))
    if 'OUT_' not in os.environ: J = json.load(open(A + '/ui.json', encoding='utf8')); J['S'].update(Z); open(A + '/ui.json', 'w', encoding='utf8', newline='\n').write(json.dumps(J, ensure_ascii=False, separators=(',', ':')))
