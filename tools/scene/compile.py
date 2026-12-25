"""把 Blender 渲出来的原图（art/raw/*.npy）调好颜色、加上远近的雾，切成游戏用的贴图：python compile.py"""
import os, json, numpy as np; from PIL import Image; from scipy import ndimage as nd
H_ = os.path.dirname(os.path.abspath(__file__)); RAW, OUT = f'{H_}/../../art/raw', f'{H_}/../../art/scene'; os.makedirs(OUT, exist_ok=True)
from look import BOX
ld = lambda n: np.load(f'{RAW}/{n}.npy').astype(np.float32); FOG = np.array([.36, .45, .56], np.float32)
def grade(c, sat=.74, con=1.10, lift=1.06, warm=(1.02, 1., .965)):
    """压旧一点：去掉些颜色，加一点反差"""
    l = c @ np.array([.3, .59, .11], np.float32); c = l[..., None] + (c - l[..., None]) * sat; c = np.clip(c * lift, 0, 1.2); m = .34; c = m + (c - m) * con; return np.clip(c * np.array(warm, np.float32), 0, 1)
def sharp(c, a, k=.55, s=1.1): b = nd.gaussian_filter(c, (s, s, 0)); return np.clip(c + (c - b) * k * (a[..., None] > .9), 0, 1)
def rs(a, w, h, how=Image.BICUBIC): return np.dstack([np.asarray(Image.fromarray(a[..., i]).resize((w, h), how)) for i in range(a.shape[2])]) if a.ndim == 3 else np.asarray(Image.fromarray(a).resize((w, h), how))
def bleed(c, a):
    """透明的地方填上旁边的颜色，缩放的时候不出黑边"""
    m = a > .02; i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); return c[i[0], i[1]]
def put(name, c, a=None, q=88): im = (np.clip(np.dstack([c, a]) if a is not None else c, 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(im).save(f'{OUT}/{name}.webp', quality=q, alpha_quality=95, method=5, exact=a is not None); print(name, im.shape, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
def normal(name, src, sg=9, z=None, k=1.):
    """只留细处的起伏：减掉大块面本来朝哪的那一份"""
    n = ld(src); a = n[..., 3]; v = (n[..., :3] * 2 - 1); w = nd.gaussian_filter(a, sg) + 1e-3; m = np.dstack([nd.gaussian_filter(v[..., i] * a, sg) / w for i in range(2)]); d = np.clip((v[..., :2] - m * .82) * k, -1, 1); out = np.dstack([d * .5 + .5, np.ones_like(a)]); put(name, bleed(out, a), z if z is not None else None, 80)
def pack(ims, W_):
    x = y = row = 0; pos = []
    for i in sorted(range(len(ims)), key=lambda i: -ims[i].shape[0]):
        h, w = ims[i].shape[:2]
        if x + w > W_: x = 0; y += row + 2; row = 0
        pos.append((i, x, y)); x += w + 2; row = max(row, h)
    S = np.zeros((y + row, W_, ims[0].shape[2]), np.float32); out = {}
    for i, x, y in pos: h, w = ims[i].shape[:2]; S[y:y + h, x:x + w] = ims[i]; out[i] = [x / W_, y / S.shape[0], (x + w) / W_, (y + h) / S.shape[0]]
    return S, out
def trench(J):
    # 火沟：外沿化到地里去
    t = ld('trench'); q = json.load(open(f'{RAW}/trench.json')); bx = q['box']; h, w = t.shape[:2]; py, px = np.mgrid[:h, :w].astype(np.float32); sx = bx[0] + (px + .5) / w * (bx[2] - bx[0]); sy = bx[3] - (py + .5) / h * (bx[3] - bx[1]); Y = sy / q['by']; rn = np.random.default_rng(5); N = nd.zoom(rn.normal(0, 1, (h // 12 + 2, w // 12 + 2)), 12, order=1)[:h, :w] * 3.2 + nd.gaussian_filter(rn.normal(0, 1, (h, w)), 1.2) * 5
    u = np.abs(sx - q['ax'] * Y) + N; k = np.clip((51 - u) / 12, 0, 1) * np.clip((Y + 5 + N * .5) / 8, 0, 1) * np.clip((q['d'] + 9 - Y + N * .5) / 9, 0, 1); a = t[..., 3] * k * k * (3 - 2 * k); put('trench', bleed(sharp(grade(t[..., :3]), t[..., 3]), t[..., 3]), a, 88); J['box'] = {**J['box'], 'trench': bx}
def main():
    J = {}
    # 城外
    A, B, E = ld('land_a'), ld('land_b'), ld('land_e'); H, W = A.shape[:2]; b = BOX['land']; K = W / (b[2] - b[0])
    def haze(c, y):
        Y = rs(y[..., 0], W, H, Image.BILINEAR) * 1600; p = np.where(Y <= 230, 1., np.exp(-np.maximum(Y - 230, 0) * (190 / 230) / 150)); f = .80 * np.clip(1 - p, 0, 1) ** 1.35; return c * (1 - f[..., None]) + FOG * f[..., None]
    ca = haze(sharp(grade(A[..., :3]), A[..., 3]), ld('land_ya')); cb = haze(sharp(grade(B[..., :3], .66, 1.12, .98), B[..., 3]), ld('land_yb')); normal('land_n', 'land_n')
    names = sorted(f[7:-4] for f in os.listdir(RAW) if f.startswith('land_m_')); hw, hh = E.shape[1], E.shape[0]; M = {n: rs(ld('land_m_' + n)[..., 3], W, H, Image.BILINEAR) for n in names}
    near = [n for n in names if n[0] == 't' or n == 'farm']; soft = lambda m, d, s: np.clip(nd.gaussian_filter((nd.gaussian_filter(m, d * K * .5) > .12).astype(np.float32), s * K), 0, 1); dil = {n: soft(m, 5, 2.2) for n, m in M.items()}; front = np.zeros((H, W), np.float32)
    for n in near: front = np.maximum(front, dil[n])
    E[..., :3] *= np.clip((b[3] - (np.arange(hh) + .5) * (b[3] - b[1]) / hh - 192) / 26, 0, 1)[:, None, None]; g = {n: nd.gaussian_filter(rs(m, hw, hh, Image.BILINEAR), 13 * K / 2) + 2.5 * rs(m, hw, hh, Image.BILINEAR) for n, m in M.items()}; tot = sum(v * v for v in g.values()) + 1e-5; sheets = {'b': [], 'e': []}; parts = []
    for n in names:
        m = dil[n] * (1 - front) if n not in near else dil[n]; ys, xs = np.nonzero(m > .01); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; al = m[y0:y1, x0:x1] * 1.; w = g[n] ** 2 / tot; e = np.clip(E[..., :3] * E[..., 3:] * w[..., None], 0, 1); lum = e.max(-1); ey, ex = np.nonzero(lum > .015); eb = (ex.min(), ex.max() + 1, ey.min(), ey.max() + 1) if len(ex) > 20 else None
        # 着火的点：塌了以后的轮廓里，偏上的几处
        s = M[n] > .5; f = []; r = np.random.default_rng(len(parts)); cols = np.nonzero(s.any(0))[0]
        for q in np.linspace(.06, .94, max(2, int(len(cols) / K / 26))): c = cols[int(q * (len(cols) - 1))]; r_ = np.nonzero(s[:, c])[0]; f.append([round(b[0] + c / K, 1), round(b[3] - (r_[0] + (r_[-1] - r_[0]) * (.35 + .4 * r.random())) / K, 1), round(float((r_[-1] - r_[0]) / K), 1)])
        parts.append(dict(n=n, r=[round(b[0] + x0 / K, 2), round(b[3] - y1 / K, 2), round(b[0] + x1 / K, 2), round(b[3] - y0 / K, 2)], fire=f)); sheets['b'].append((np.dstack([cb[y0:y1, x0:x1], al * B[y0:y1, x0:x1, 3] + al * 0])))
        if eb: k = hw / (b[2] - b[0]); parts[-1]['er'] = [round(b[0] + eb[0] / k, 2), round(b[3] - eb[3] / k, 2), round(b[0] + eb[1] / k, 2), round(b[3] - eb[2] / k, 2)]; sheets['e'].append((e[eb[2]:eb[3], eb[0]:eb[1]], len(parts) - 1))
    S, p = pack(sheets['b'], 2400); put('land_b', bleed(S[..., :3], S[..., 3]), S[..., 3], 84); [parts[i].__setitem__('b', [round(v, 5) for v in q]) for i, q in p.items()]; S, p = pack([q[0] for q in sheets['e']], 1600); put('land_e', S, None, 84); [parts[sheets['e'][i][1]].__setitem__('e', [round(v, 5) for v in q]) for i, q in p.items()]
    # 顶上露在天上的（钟楼尖、树冠）：底图里不留，单独一片，塌了才收得走
    ca0, a0 = ca.copy(), A[..., 3].copy(); sky = []; who = []
    for i, n in enumerate(names):
        d = np.clip((A[..., 3] - B[..., 3]) * 1.02, 0, 1) * dil[n]; d[d < .03] = 0; ys, xs = np.nonzero(d > .05)
        if len(ys) < 60: continue
        q = (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1); sky.append(np.dstack([ca[q[0]:q[1], q[2]:q[3]], d[q[0]:q[1], q[2]:q[3]]])); who.append(i); a0 = np.minimum(a0, np.where(d > 0, 1 - (1 - B[..., 3]), 1) * 1.); w = nd.gaussian_filter((d > 0).astype(np.float32), 1.)[..., None]; ca0 = ca0 * (1 - w) + cb * w; parts[i]['ar'] = [round(float(v), 2) for v in (b[0] + q[2] / K, b[3] - q[1] / K, b[0] + q[3] / K, b[3] - q[0] / K)]
    put('land', bleed(ca0, a0), a0, 86); S, p = pack(sky, 1200); put('land_a', bleed(S[..., :3], S[..., 3]), S[..., 3], 86); [parts[who[i]].__setitem__('a', [round(v, 5) for v in q]) for i, q in p.items()]; print('单独的', [names[i] for i in who])
    # 河这边的树、电线杆、草、桥：远处的丧尸和漂在河里的要从它们后面过
    Yn = lambda x: 262 + 9 * np.sin(x / 330) + 5 * np.sin(x / 97); X, SY = np.meshgrid(b[0] + (np.arange(W) + .5) / K, b[3] - (np.arange(H) + .5) / K)
    def near_mask(y, al):
        Y = rs(y[..., 0], W, H, Image.BILINEAR) * 1600; wx = X - 90 / 230 * np.minimum(Y, 400); m = ((Y < Yn(wx) + 1.5) & (SY > 203) & (al > .3)).astype(np.float32); return np.clip(nd.gaussian_filter(m, .8), 0, 1) * np.clip((SY - 203) / 6, 0, 1) * al
    fa, fb = near_mask(ld('land_ya'), A[..., 3]), near_mask(ld('land_yb'), B[..., 3]); br = rs(ld('land_m_bridge')[..., 3], W, H, Image.BILINEAR); fa = np.maximum(fa, np.clip(br * 1.3 - .15, 0, 1) * (ld_wat := (rs(ld('land_ya')[..., 0], W, H, Image.BILINEAR) * 1600 < 361))); nd_ = near + ['bridge']; cover = np.zeros((H, W), np.float32)
    for n in nd_: cover = np.maximum(cover, dil[n])
    st = fa * (1 - cover); y1 = int((b[3] - 203) * K) + 1; ys = np.nonzero((st > .02).any(1))[0]; y0 = ys.min(); put('land_f', bleed(ca, A[..., 3])[y0:y1], st[y0:y1], 84); J['front'] = [b[0], round(b[3] - y1 / K, 2), b[2], round(b[3] - y0 / K, 2)]; ims = []; where = []
    for n in nd_:
        p_ = next(q for q in parts if q['n'] == n)
        for key, m, c in (('fa', fa, ca), ('fb', fb, cb)):
            m = m * dil[n]; ys, xs = np.nonzero(m > .02)
            if len(ys) < 30: continue
            q = (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1); ims.append(np.dstack([bleed(c[q[0]:q[1], q[2]:q[3]], m[q[0]:q[1], q[2]:q[3]]), m[q[0]:q[1], q[2]:q[3]]])); where.append((p_, key)); p_[key + 'r'] = [round(float(v), 2) for v in (b[0] + q[2] / K, b[3] - q[1] / K, b[0] + q[3] / K, b[3] - q[0] / K)]
    S, p = pack(ims, 2048); put('land_fp', S[..., :3], S[..., 3], 84); [where[i][0].__setitem__(where[i][1], [round(v, 5) for v in q]) for i, q in p.items()]
    J['parts'] = parts; J['box'] = BOX
    trench(J)
    L = ld('logs'); put('logs', bleed(sharp(grade(L[..., :3], .9, 1.2, 1.05), L[..., 3], .8), L[..., 3]), L[..., 3], 88); J['logs'] = json.load(open(f'{RAW}/logs.json'))
    # 前头的草、镇子、墙
    F = ld('fore'); h, w = F.shape[:2]; bx = BOX['fore']; k = w / (bx[2] - bx[0]); gx, gy = np.meshgrid(bx[0] + np.arange(w) / k, bx[3] - np.arange(h) / k); F[..., 3] *= np.clip((gx - .4737 * np.minimum(gy, 0) - 6) / 8, 0, 1); put('fore', bleed(sharp(grade(F[..., :3], .7, 1.1, .72), F[..., 3]), F[..., 3]), F[..., 3], 82)
    town()
    walltop()
    T = ld('wall_face'); z = ld('wall_face_z'); put('wall_face', bleed(sharp(grade(T[..., :3], .86, 1.12, 1.0), T[..., 3], .7), T[..., 3]), T[..., 3], 88); normal('wall_face_n', 'wall_face_n', z=np.where(z[..., 3] > .3, z[..., 0] / np.maximum(z[..., 3], .3), 1.))
    json.dump(J, open(f'{OUT}/scene.json', 'w'), separators=(',', ':')); print('一共', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
# ---------- 光影层 ----------（shade.py 渲的 *_s：红 有遮挡的太阳，绿 没遮挡的，蓝 角落）出来的图：红 太阳照不到多少，绿 角落多暗。游戏里叠在原来的画上，原来的画不动
def dark(n, r=.55):
    s = ld(n + '_s'); k = np.clip((s[..., 1] - .05) / .22, 0, 1); v = np.clip(1 - s[..., 0] / np.maximum(s[..., 1], .02), 0, 1) * k; o = np.clip((1 - s[..., 2] - .04) / .8, 0, 1)
    return np.dstack([nd.gaussian_filter(v, r), nd.gaussian_filter(o, r)]) * s[..., 3:]
def puts(name, d): im = (np.clip(np.dstack([d, np.zeros(d.shape[:2])]), 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(im).save(f'{OUT}/{name}.webp', quality=82, method=5, use_sharp_yuv=True); print(name, im.shape, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
def shade(which):
    if which == 'land': return shadeland()
    puts({'town': 'town_s', 'top': 'wall_top_s', 'face': 'wall_face_s'}[which], dark({'town': 'town', 'top': 'wall_top', 'face': 'wall_face'}[which]))
def shadeland():
    """城外：完好和沦陷都有的影子一张（河这边、对岸分开，中间要过丧尸）；只有完好才有的、只有塌了才有的，按户拆开"""
    J = json.load(open(f'{OUT}/scene.json')); A, B = dark('land_a'), dark('land_b'); H, W = A.shape[:2]; b = BOX['land']; K = W / (b[2] - b[0]); X, SY = np.meshgrid(b[0] + (np.arange(W) + .5) / K, b[3] - (np.arange(H) + .5) / K); Yn = lambda x: 262 + 9 * np.sin(x / 330) + 5 * np.sin(x / 97)
    def far(y): Y = rs(ld(y)[..., 0], W, H, Image.BILINEAR) * 1600; p = np.where(Y <= 230, 1., np.exp(-np.maximum(Y - 230, 0) * (190 / 230) / 150)); return 1 - .85 * np.clip(1 - p, 0, 1) ** 1.2, Y < Yn(X - 90 / 230 * np.minimum(Y, 400)) + 1.5
    (fa, na), (fb, nb) = far('land_ya'), far('land_yb'); A *= fa[..., None]; B *= fb[..., None]; near = nd.gaussian_filter((na | nb).astype(np.float32), .7)[..., None]; m = np.minimum(A, B); y0 = int((b[3] - 330) * K)
    puts('land_s', (m * (1 - near))[y0:]); puts('land_ns', (m * near)[y0:]); J['shade'] = [b[0], b[1], b[2], round(b[3] - y0 / K, 2)]
    ps = J['parts']; D = []
    for q in ps: M = ld('land_m_' + q['n'])[..., 3]; D.append(rs((nd.distance_transform_edt(M < .5) / (M.shape[1] / (b[2] - b[0]))).astype(np.float32), W, H, Image.BILINEAR))
    D = np.stack(D); w = np.exp(-(D - D.min(0)) / 5) * (D < 110); w /= np.maximum(w.sum(0), 1e-5); ims, who = [], []
    for i, q in enumerate(ps):
        for key, c in (('sa', A), ('sb', B)):
            q.pop(key, 0); e = (c - m) * w[i][..., None]; ys, xs = np.nonzero(nd.uniform_filter(e.max(-1), 3) > .035)
            if len(ys) < 80: continue
            r = (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1); ims.append(np.dstack([e[r[0]:r[1], r[2]:r[3]], np.zeros((r[1] - r[0], r[3] - r[2]))])); who.append((q, key)); q[key + 'r'] = [round(float(v), 2) for v in (b[0] + r[2] / K, b[3] - r[1] / K, b[0] + r[3] / K, b[3] - r[0] / K)]
    S, p = pack(ims, 1600); puts('land_ps', S[..., :2]); [who[i][0].__setitem__(who[i][1], [round(v, 5) for v in q]) for i, q in p.items()]; json.dump(J, open(f'{OUT}/scene.json', 'w'), separators=(',', ':'))
def town(): T = ld('town'); put('town', bleed(sharp(grade(T[..., :3], .78, 1.1, 1.0), T[..., 3]), T[..., 3]), T[..., 3], 84); normal('town_n', 'town_n'); e = ld('town_e'); put('town_e', e[..., :3] * e[..., 3:], None, 84)
def walltop(): T = ld('wall_top'); put('wall_top', bleed(sharp(grade(T[..., :3], .86, 1.12, .98), T[..., 3], .7), T[..., 3]), T[..., 3], 88); normal('wall_top_n', 'wall_top_n'); e = ld('wall_top_e'); put('wall_top_e', e[..., :3] * e[..., 3:], None, 84)
import sys
if sys.argv[1:] == ['top']: walltop()  # 只切墙头
elif sys.argv[1:] == ['town']: town()  # 只切村子
elif sys.argv[1:2] == ['shade']: [shade(w) for w in sys.argv[2:] or ['land', 'town', 'top', 'face']]  # 只切光影层
elif sys.argv[1:] == ['trench']: J = json.load(open(f'{OUT}/scene.json')); trench(J); json.dump(J, open(f'{OUT}/scene.json', 'w'), separators=(',', ':'))  # 只切火沟
else: main()
