"""把 Blender 渲出来的原图（art/raw/*.npy）调好颜色、加上远近的雾，切成游戏用的贴图：python compile.py"""
import os, json, numpy as np; from PIL import Image; from scipy import ndimage as nd
H_ = os.path.dirname(os.path.abspath(__file__)); RAW, OUT = os.environ.get('RAW', f'{H_}/../../art/raw'), f'{H_}/../../art/scene'; os.makedirs(OUT, exist_ok=True)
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
NK = {}        # 哪张图的法线加深几倍
def normal(name, src, sg=9, z=None, k=1.):
    """只留细处的起伏：减掉大块面本来朝哪的那一份"""
    k = NK.get(name, k)
    n = ld(src); a = n[..., 3]; v = (n[..., :3] * 2 - 1); w = nd.gaussian_filter(a, sg) + 1e-3; m = np.dstack([nd.gaussian_filter(v[..., i] * a, sg) / w for i in range(2)]); d = np.clip((v[..., :2] - m * .82) * k, -1, 1); out = np.dstack([d * .5 + .5, np.ones_like(a)]); put(name, bleed(out, a), z if z is not None else None, 80)
def cutz(z, B):
    """墙面每个像素归哪个高度，墙按它截断。凸在墙外的东西（护网、管子）按它背后的墙面算，不然正好卡在墙顶时会抠出小洞"""
    h, w = z.shape[:2]; X = B[0] + (np.arange(w) + .5) * (B[2] - B[0]) / w; Y = B[3] - (np.arange(h)[:, None] + .5) * (B[3] - B[1]) / h
    v = np.where(z[..., 3] > .3, z[..., 0] / np.maximum(z[..., 3], .3), 1.)
    return np.clip(np.minimum(v, (Y - X / .47368 + 2) / 512), 0, 1)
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
def fogk(Y): p = np.where(Y <= 230, 1., np.exp(-np.maximum(np.asarray(Y, float) - 230, 0) * (190 / 230) / 150)); return .80 * np.clip(1 - p, 0, 1) ** 1.35       # 离这么远，雾有几成
def haze(c, Y): f = np.asarray(fogk(Y), np.float32); f = f[..., None] if f.ndim else f; return c * (1 - f) + FOG * f
def layer(name, to, q=86, bake=None, sh=.72):
    a = ld(name); H, W = a.shape[:2]
    if name in ('wat', 'hill'): bad = nd.binary_dilation(a[..., :3].max(-1) < .07, iterations=3); a[..., :3] = bleed(a[..., :3], a[..., 3] * ~bad)       # 压在别层石头、树底下的是黑的，填上旁边的颜色
    c = sharp(grade(a[..., :3]), a[..., 3])
    if bake is not None: c = c * (1 - bake[..., None])
    if os.path.exists(f'{RAW}/{name}_y.npy'): c = haze(c, rs(ld(name + '_y')[..., 0], W, H, Image.BILINEAR) * 1600)
    if name == 'city': c = haze(c, 1500)
    if name == 'wat': y = 320 + 5 - (np.arange(H) + .5) / H * 130; c = haze(c, np.repeat((230 - 150 * 230 / 190 * np.log(1 - np.clip(y - 190, 0, 140) / 150))[:, None], W, 1))       # 水面是平的，多高就是多远
    al = a[..., 3].copy()
    if name in ('bank', 'wat'): n = max(4, int(H * .16)); al[:n] *= np.linspace(0, 1, n)[:, None] ** 1.5       # 上沿化开，跟后面一层接上
    put(to, bleed(c, a[..., 3]), al, q); return c, a[..., 3]
def baked(n, W, H, k): d = dark(n); d = rs(d.astype(np.float32), W, H, Image.BILINEAR); return k * (1 - (1 - np.clip(d[..., 0], 0, 1)) * (1 - np.clip(d[..., 1], 0, 1)))
def land(J):
    """城外分层：各层的地各一张，房子和树一栋一栋拼一张。光影：远处的直接烘进去；河这边的单独一张，游戏里白天夜里两样浓"""
    I = json.load(open(f'{RAW}/land.json')); J['box'] = {**BOX, **{k: list(v) for k, v in I['box'].items() if k != 'fore'}}; bx = I['box']
    hw = ld('bank').shape; layer('city', 'land_c', 80); layer('hill', 'land_h', 84); layer('bank', 'land_v', 84, baked('bank', hw[1], hw[0], .62)); layer('near', 'land', 86); normal('land_n', 'near_n')
    # 河这边的影子：塌没塌都有的一张；只有完好才有的、只有塌了才有的，跟着那棵树、那座桥走
    A, B = np.clip(dark('sha') * 1.3, 0, 1), np.clip(dark('shb') * 1.3, 0, 1); m = np.minimum(A, B) / 1.3; A, B = np.maximum(A, m), np.maximum(B, m); H, W = m.shape[:2]; b = bx['near']; K = W / (b[2] - b[0]); al = rs(ld('near')[..., 3], W, H, Image.BILINEAR)[..., None]; puts('land_ns', m * al)
    # 桥投在水上的影子不烘进水里：水跟着对岸平移，桥跟着前景，烘死了会跟桥错开。留给桥自己那张
    wx = b[0] + (np.arange(W) + .5) / K; r = next(([min(q['a'][0], q['b'][0]), max(q['a'][2], q['b'][2])] for q in I['sp'] if q['n'] == 'bridge' and not q['up']), [9e9, 9e9]); own = (np.clip((wx - r[0] + 45) / 25, 0, 1) * np.clip((r[1] + 170 - wx) / 40, 0, 1))[None, :, None] * (1 - al)
    w_ = ld('wat'); wh, ww = w_.shape[:2]; bw = bx['wat']; q0, q1 = int((b[3] - bw[3]) * K), int((b[3] - bw[1]) * K); d = rs((m * (1 - al - own))[q0:q1].astype(np.float32), ww, wh, Image.BILINEAR); layer('wat', 'land_w', 86, .45 * (1 - (1 - d[..., 0]) * (1 - d[..., 1])))
    SP = I['sp']; near = [q for q in SP if q['near'] and not q['up']]; parts = {}; ims, who, es, ew = [], [], [], []; sheets = {}
    def sheet(n):
        if n not in sheets: a = ld(n); sheets[n] = (sharp(grade(a[..., :3]) if n[0] == 'a' else grade(a[..., :3], .66, 1.12, .98), a[..., 3]) * (1 - baked(n, a.shape[1], a.shape[0], .45 if n[1] == '1' else .34)[..., None]), a[..., 3]) if n[0] != 'e' else (ld(n), None)
        return sheets[n]
    def crop(r, bb, k, W, H): return max(0, int((r[0] - bb[0]) * k)), min(W, int((r[2] - bb[0]) * k) + 1), max(0, int((bb[3] - r[3]) * k)), min(H, int((bb[3] - r[1]) * k) + 1)
    def world(q, bb, k): return [round(float(v), 2) for v in (bb[0] + q[0] / k, bb[3] - q[3] / k, bb[0] + q[1] / k, bb[3] - q[2] / k)]
    for q in SP:
        bb = bx['fore' if q['near'] else 'far']; Y = q['Y']; g = 190 / 230 * Y if Y <= 230 else 190 + 150 * (1 - np.exp(-(Y - 230) * (190 / 230) / 150)); p = parts.setdefault(q['n'], dict(n=q['n'], near=q['near'], fire=[], sp=[])); o = dict(g=round(float(q['a'][1] + 1.5 if q['up'] else g), 1), **({'up': 1} if q['up'] else {})); p['sp'].append(o)
        for s in 'ab':
            c, a = sheet(f"{s}{q['near']}{q['g']}"); hh, w = a.shape; k = w / (bb[2] - bb[0]); x0, x1, y0, y1 = crop(q[s], bb, k, w, hh); al = a[y0:y1, x0:x1]; ys, xs = np.nonzero(al > .02)
            if len(ys) < 20: continue
            e = (x0 + xs.min(), x0 + xs.max() + 1, y0 + ys.min(), y0 + ys.max() + 1); al = a[e[2]:e[3], e[0]:e[1]]; im = np.dstack([bleed(haze(c[e[2]:e[3], e[0]:e[1]], Y), al), al]); ims.append(im); who.append((o, s)); o[s + 'r'] = world(e, bb, k)
            if s == 'b': # 着火的点：塌了以后的轮廓里，偏上的几处
                r = np.random.default_rng(len(p['fire']) + len(parts)); cols = np.nonzero((al > .5).any(0))[0]
                for t in np.linspace(.2, .8, max(1, int(len(cols) / k / 30))) if len(cols) else []: x = cols[int(t * (len(cols) - 1))]; v = np.nonzero(al[:, x] > .5)[0]; p['fire'].append([round(bb[0] + (e[0] + x) / k, 1), round(float(bb[3] - (e[2] + v[0] + (v[-1] - v[0]) * (.35 + .4 * r.random())) / k), 1), round(float((v[-1] - v[0]) / k), 1), o['g']])
        E, _ = sheet(f"e{q['near']}{q['g']}"); hh, w = E.shape[:2]; k = w / (bb[2] - bb[0]); x0, x1, y0, y1 = crop(q['a'], bb, k, w, hh); e = np.clip(E[y0:y1, x0:x1, :3] * E[y0:y1, x0:x1, 3:], 0, 1)
        if (e.max(-1) > .03).sum() > 6: es.append(e); ew.append(o); o['er'] = world((x0, x1, y0, y1), bb, k)
    S, p = pack(ims, 2400); put('land_p', S[..., :3], S[..., 3], 84); [who[i][0].__setitem__(who[i][1], [round(v, 5) for v in q]) for i, q in p.items()]; S, p = pack(es, 1200); put('land_e', S, None, 84); [ew[i].__setitem__('e', [round(v, 5) for v in q]) for i, q in p.items()]
    bb = bx['fore']; D = []
    for q in near: a = np.maximum(sheet(f"a1{q['g']}")[1], sheet(f"b1{q['g']}")[1]); k = a.shape[1] / (bb[2] - bb[0]); M = np.zeros((int((b[3] - b[1] + 60) * K), W), np.float32); u = rs(a, int((bb[2] - bb[0]) * K), int((bb[3] - bb[1]) * K), Image.BILINEAR); r = [min(q['a'][0], q['b'][0]), min(q['a'][1], q['b'][1]), max(q['a'][2], q['b'][2]), max(q['a'][3], q['b'][3])]; x0, x1, y0, y1 = crop(r, bb, K, u.shape[1], u.shape[0]); t = int(round((bb[3] - (b[3] + 60)) * K)); yy = np.arange(y0, y1) - t; ok = (yy >= 0) & (yy < M.shape[0]); M[yy[ok], x0:x1] = u[y0:y1, x0:x1][ok]; M = M[int(60 * K):int(60 * K) + H]; M = np.pad(M, ((0, H - M.shape[0]), (0, 0))); D.append(nd.distance_transform_edt(M < .5) / K if (M > .5).any() else np.full((H, W), 1e3))
    D = np.stack(D); w = np.exp(-(D - D.min(0)) / 5) * (D < 110); w /= np.maximum(w.sum(0), 1e-5); ims, who = [], []; SY = b[3] - (np.arange(H) + .5) / K
    for i, q in enumerate(near):
        for key, c in (('sa', A), ('sb', B)):
            e = (c - m * (1 - own * (q['n'] == 'bridge'))) * w[i][..., None]; e = e * (SY > 190)[:, None, None] if q['n'] == 'bridge' else e; ys, xs = np.nonzero(nd.uniform_filter(e.max(-1), 3) > .035)
            if len(ys) < 80 * (K / 1.1) ** 2: continue
            r = (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1); ims.append(np.dstack([e[r[2]:r[3], r[0]:r[1]], np.zeros((r[3] - r[2], r[1] - r[0]))])); who.append((parts[q['n']], key)); parts[q['n']][key + 'r'] = world(r, b, K)
    S, p = pack(ims, 1600); puts('land_ps', S[..., :2]); [who[i][0].__setitem__(who[i][1], [round(v, 5) for v in q]) for i, q in p.items()]
    for p in parts.values(): R_ = [q['br'] for q in p['sp'] if 'br' in q]; p['r'] = [min(r[0] for r in R_), min(r[1] for r in R_), max(r[2] for r in R_), max(r[3] for r in R_)]; p['g'] = round(sum(q['g'] for q in p['sp']) / len(p['sp']), 1)
    J['parts'] = list(parts.values())
def main():
    J = {}; land(J); trench(J)
    L = ld('logs'); put('logs', bleed(sharp(grade(L[..., :3], .9, 1.2, 1.05), L[..., 3], .8), L[..., 3]), L[..., 3], 88); J['logs'] = json.load(open(f'{RAW}/logs.json'))
    # 前头的草、镇子、墙
    F = ld('fore'); h, w = F.shape[:2]; bx = BOX['fore']; k = w / (bx[2] - bx[0]); gx, gy = np.meshgrid(bx[0] + np.arange(w) / k, bx[3] - np.arange(h) / k); F[..., 3] *= np.clip((gx - .4737 * np.minimum(gy, 0) - 6) / 8, 0, 1); put('fore', bleed(sharp(grade(F[..., :3], .7, 1.1, .72), F[..., 3]), F[..., 3]), F[..., 3], 82)
    for w in CAMP: town(w)
    walltop(); wallkit()
    T = ld('wall_face'); z = ld('wall_face_z'); put('wall_face', bleed(sharp(grade(T[..., :3], .86, 1.12, 1.0), T[..., 3], .7), T[..., 3]), T[..., 3], 88); normal('wall_face_n', 'wall_face_n', z=np.where(z[..., 3] > .3, z[..., 0] / np.maximum(z[..., 3], .3), 1.))
    json.dump(J, open(f'{OUT}/scene.json', 'w'), separators=(',', ':')); print('一共', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
# ---------- 光影层 ----------（shade.py 渲的 *_s：红 有遮挡的太阳，绿 没遮挡的，蓝 角落）出来的图：红 太阳照不到多少，绿 角落多暗。游戏里叠在原来的画上，原来的画不动
def dark(n, r=.55):
    s = ld(n + '_s'); k = np.clip((s[..., 1] - .05) / .22, 0, 1); v = np.clip(1 - s[..., 0] / np.maximum(s[..., 1], .02), 0, 1) * k; o = np.clip((1 - s[..., 2] - .04) / .8, 0, 1)
    return np.dstack([nd.gaussian_filter(v, r), nd.gaussian_filter(o, r)]) * s[..., 3:]
def puts(name, d): im = (np.clip(np.dstack([d, np.zeros(d.shape[:2])]), 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(im).save(f'{OUT}/{name}.webp', quality=82, method=5, use_sharp_yuv=True); print(name, im.shape, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
def shade(which): n = {'top': 'wall_top', 'face': 'wall_face'}.get(which, which); puts(n + '_s', dark(n))        # 城外的在 land() 里
CAMP = ['yard', 'west', 'camp0', 'camp1', 'camp2', 'camp3', 'camp4']
def town(w): T = ld(w); Y = rs(ld(w + '_y')[..., 0], T.shape[1], T.shape[0], Image.BILINEAR) * 1600; put(w, bleed(haze(sharp(grade(T[..., :3], .78, 1.1, 1.0), T[..., 3]), Y), T[..., 3]), T[..., 3], 84); normal(w + '_n', w + '_n'); e = ld(w + '_e'); put(w + '_e', e[..., :3] * e[..., 3:], None, 84); season(w)
# ---------- 换季、积雪的遮罩 ----------（kit.season 拍的 *_m：红 朝上几成，绿 草木几成，蓝 是不是地面）半大的一张，跟着原图用
def season(n):
    m = ld(n + '_m'); c = bleed(m[..., :3], m[..., 3])
    if n == 'yard': T = np.asarray(Image.open(f'{OUT}/{n}.webp').convert('RGB').resize((m.shape[1], m.shape[0]), Image.BILINEAR)).astype(np.float32) / 255; c[..., 1] *= 1 - np.clip((T.max(-1) - .56) * 9, 0, 1) * (T[..., 1] - T[..., 2] < .16)       # 晾着的布跟叶子是一份材质：浅的不当草
    put(n + '_m', c, None, 78)
def masks():
    for n, to in (('near', 'land'), ('bank', 'land_v'), ('hill', 'land_h'), ('wall_top', 'wall_top'), ('wall_face', 'wall_face'), ('fore', 'fore')):
        m = ld(n + '_m'); m = bleed(m[..., :3], m[..., 3]); s, v = {'bank': (1.5, .62), 'hill': (5, .42)}.get(n, (0, 1)); m = nd.gaussian_filter(m, (s, s, 0)) if s else m; m[..., 1] *= v
        if n == 'near': b = BOX['land']; k = m.shape[1] / (b[2] - b[0]); y, x = slice(int((b[3] - 306) * k), int((b[3] - 250) * k)), slice(int((458 - b[0]) * k), int((546 - b[0]) * k)); m[y, x, 1] *= m[y, x, 2] > .5       # 干草垛一年四季都是黄的
        put(to + '_m', m, None, 78)       # 远处隔着雾：颜色换得少，雪抹匀
    # 城外一栋栋的房子、树：照 land_p 那张的排法裁
    J = json.load(open(f'{OUT}/scene.json')); I = json.load(open(f'{RAW}/land.json')); W, H = Image.open(f'{OUT}/land_p.webp').size; o = np.zeros((H // 2, W // 2, 3), np.float32); at = {}; sheets = {}
    for q in I['sp']:
        k = at[q['n']] = at.get(q['n'], -1) + 1; w = next(p for p in J['parts'] if p['n'] == q['n'])['sp'][k]; bb = I['box']['fore' if q['near'] else 'far']
        for s in 'ab':
            if s not in w: continue
            n = f"{s}{q['near']}{q['g']}"; M = sheets.get(n)
            if M is None: m = ld(n + '_m'); M = sheets[n] = bleed(m[..., :3], m[..., 3])
            K = M.shape[1] / (bb[2] - bb[0]); u, r = w[s], w[s + 'r']; x0, y0, x1, y1 = (round(u[0] * W / 2), round(u[1] * H / 2), round(u[2] * W / 2), round(u[3] * H / 2)); a, b, c, d = max(0, round((r[0] - bb[0]) * K)), max(0, round((bb[3] - r[3]) * K)), round((r[2] - bb[0]) * K), round((bb[3] - r[1]) * K); e = M[b:d, a:c] * ((1, 1 if q['near'] else .5, 1))
            if e.size and x1 > x0 and y1 > y0: o[y0:y1, x0:x1] = rs(e, x1 - x0, y1 - y0, Image.BILINEAR)[:o.shape[0] - y0, :o.shape[1] - x0]
    put('land_p_m', o, None, 80)
    # 地里的菜、灶台是画出来的，没有遮罩：上沿离空的近的地方算朝上；鸡不盖雪
    A = f'{OUT}/..'; T = np.asarray(Image.open(f'{A}/farm.webp').convert('RGBA')).astype(np.float32)[..., 3] / 255; q = json.load(open(f'{A}/farm.json'))['f']; o = np.zeros((*T.shape, 3), np.float32)
    for n, (x, y, w, h, *_) in q.items():
        if n.startswith('hen'): continue
        a = np.pad(T[y:y + h, x:x + w], ((9, 0), (0, 0))); u = np.ones_like(a)
        for i in range(1, 9): u[9:] = np.minimum(u[9:], np.where(a[9 - i:-i] < .3, i / 9, 1.))
        o[y:y + h, x:x + w, 0] = np.clip(1.15 - u[9:] * 1.1, 0, 1) * .95
    Image.fromarray((rs(o, T.shape[1] // 2, T.shape[0] // 2, Image.BILINEAR) * 255).clip(0, 255).astype(np.uint8)).save(f'{A}/farm_m.webp', quality=80, method=5); print('farm_m')
def walltop(): T = ld('wall_top'); put('wall_top', bleed(sharp(grade(T[..., :3], .86, 1.12, .98), T[..., 3], .7), T[..., 3]), T[..., 3], 88); normal('wall_top_n', 'wall_top_n'); e = ld('wall_top_e'); put('wall_top_e', e[..., :3] * e[..., 3:], None, 84)
def wallkit(K=2.4, W_=1024):
    """墙头工位的零件（wall3.py parts、shade.py parts 渲的 wp_*）拼成一张：walltop 是颜色，影子落在地上的那一圈是带透明度的黑；_n 朝向、_m 积雪带着轮廓，_s 光影不带。游戏里 src/walltop.js 照坐标贴到空墙头上"""
    import re
    fs = sorted({m[1] for m in (re.match(r'(wp_\w+)_1\.npy$', f) for f in os.listdir(RAW)) if m}); box = json.load(open(f'{RAW}/wp.json')); C, N, M, S, J = [], [], [], [], {}; J_ = {}
    for f in fs:
        F, a = ld(f + '_1'), ld(f + '_a')[..., 3]; g = grade(F[..., :3], .86, 1.12, .98); h, w = a.shape; fl = np.median(g[(a < .01) & (F[..., 3] > .99)][-400:], 0) if ((a < .01) & (F[..., 3] > .99)).any() else np.ones(3); free = (a < .01).astype(np.float32); lum = nd.gaussian_filter((g / fl).mean(-1) * free, 1.2) / (nd.gaussian_filter(free, 1.2) + 1e-3); ii = nd.distance_transform_edt(free < .5, return_distances=False, return_indices=True); lum = lum[tuple(ii)]; q = np.clip((.965 - lum) * 1.06, 0, .8)        # 轮廓那一圈半透明的地方也要压上影子，不然露一道白边
        b = box[f[3:-1]]; sy = b[3] - (np.arange(h)[:, None] + .5) / K; sx = b[0] + (np.arange(w)[None] + .5) / K; gx = sx - sy * 90 / 190; q = q * np.clip((gx + 299) / 3, 0, 1) * np.clip(-gx / 2, 0, 1)        # 影子不落到墙外头
        ys, xs = np.nonzero(a > .02); bx = np.array([xs.min() - 14, ys.min() - 14, xs.max() + 15, ys.max() + 15]); x0, y0 = max(0, bx[0] // 2 * 2), max(0, bx[1] // 2 * 2); x1, y1 = min(w // 2 * 2, (bx[2] + 1) // 2 * 2), min(h // 2 * 2, (bx[3] + 1) // 2 * 2); ex, ey = np.meshgrid(np.arange(w), np.arange(h)); q = q * np.clip(np.minimum(np.minimum(ex - x0, x1 - 1 - ex), np.minimum(ey - y0, y1 - 1 - ey)) / 6, 0, 1); al = a + (1 - a) * q
        c = bleed(sharp(g, a, .7), a) * (a / np.maximum(al, 1e-4))[..., None]; n = ld(f + '_n'); m = ld(f + '_m'); m[..., 0] *= f[3:7] not in ('nest', 'bowl'); s = dark(f + '_1'); half = lambda i: i[y0 // 2:y1 // 2, x0 // 2:x1 // 2]
        C.append(np.dstack([c, al])[y0:y1, x0:x1]); an = n[..., 3]; v = n[..., :3] * 2 - 1; ww = nd.gaussian_filter(an, 9) + 1e-3; md = np.dstack([nd.gaussian_filter(v[..., i] * an, 9) / ww for i in range(2)]); d = np.clip(v[..., :2] - md * .82, -1, 1); N.append(half(np.dstack([bleed(np.dstack([d * .5 + .5, np.ones_like(an)]), an), an]))); M.append(half(np.dstack([bleed(m[..., :3], m[..., 3]), m[..., 3]]))); S.append(half(np.dstack([s, np.zeros(s.shape[:2])])))
        J_[f] = (x0, y0)
        J[f[3:]] = [0, 0, int(x1 - x0), int(y1 - y0), round(float(-b[0] * K - x0), 1), round(float(b[3] * K - y0), 1)]
    x = y = row = 0; at = {}
    for i in sorted(range(len(fs)), key=lambda i: -C[i].shape[0]):
        h, w = C[i].shape[:2]
        if x + w > W_: x = 0; y += row + 2; row = 0
        at[i] = (x, y); x += w + 2; row = max(row, h)
    H = y + row
    def sheet(L, k): o = np.zeros((H // k, W_ // k, L[0].shape[2]), np.float32); [o.__setitem__((slice(at[i][1] // k, at[i][1] // k + q.shape[0]), slice(at[i][0] // k, at[i][0] // k + q.shape[1])), q) for i, q in enumerate(L)]; return o
    for i, f in enumerate(fs): J[f[3:]][:2] = at[i]
    c, n, m, s = sheet(C, 1), sheet(N, 2), sheet(M, 2), sheet(S, 2); put('walltop', c[..., :3], c[..., 3], 88); put('walltop_n', n[..., :3], n[..., 3], 80); put('walltop_m', m[..., :3], m[..., 3], 78); put('walltop_s', s, None, 86); 
    # 小房子的轮廓（各图 hut 渲的 wall_hut）：裁到边，记下在墙头图上的位置
    a = ld('wall_hut')[..., 3]; ys, xs = np.nonzero(a > .01); x0, y0, x1, y1 = [int(v) // 2 * 2 for v in (xs.min(), ys.min(), xs.max() + 2, ys.max() + 2)]; q = (np.clip(a[y0:y1, x0:x1], 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(np.dstack([np.full((*q.shape, 3), 255, np.uint8), q])).save(f'{OUT}/wall_hut.webp', lossless=True, method=6); HUT = [x0 + round(100 * K), y0 + round(700 * K), x1 - x0, y1 - y0]
    # 远近图（near.py 渲的 *_p）：高出地面的东西离镜头多近，一格 5 单位（walltop.js 的 NEAR 跟着它；4 的话瞭望塔顶超出 254，塔顶的鼠会整只被盖住），255 是地面。游戏里鼠站在哪儿就拿哪儿去比，近的挡在他前头
    # 绿的那层是这样东西最右到哪儿（连成一片的算一样）：整个在鼠左边的，挡不着他。两样东西交界的像素位置是掺出来的，改拿旁边近的那样
    def near(f):
        p = ld(f); X, Y, h = p[..., 0] * 1000 - 700, p[..., 1] * 1600 - 800, p[..., 2] * 250; t = lambda v, m: (nd.maximum_filter(v, 3) - nd.minimum_filter(v, 3)) < m; k = (p[..., 3] > .97) & ((Y - nd.minimum_filter(Y, 3) < 3) | (nd.maximum_filter(Y, 3) - Y < 3)); s = k & (h > 4)
        L, n = nd.label(s & t(Y, 9) & t(X, 9)); i = nd.distance_transform_edt(L == 0, return_distances=False, return_indices=True); L = L[i[0], i[1]] if n else L; G = np.concatenate([[-560], nd.maximum(np.where(s, X, -560), L, range(1, n + 1))])[L] if n else X * 0 - 560
        y = np.where(s, np.clip(np.round((Y + 700) / 5), 0, 254), 255); m = ~k & (p[..., 3] > .3); y = np.where(m, nd.minimum_filter(y, 3), y); return np.dstack([y, np.clip(np.round((G + 560) / 4), 0, 255), y * 0]).astype(np.uint8)
    o = np.full((H // 2, W_ // 2, 3), (255, 0, 0), np.uint8)
    for i, f in enumerate(fs): x, y = at[i]; h, w = C[i].shape[:2]; x0, y0 = round(J_[f][0]), round(J_[f][1]); q = near(f + '_p')[y0 // 2:y0 // 2 + h // 2, x0 // 2:x0 // 2 + w // 2]; o[y // 2:y // 2 + q.shape[0], x // 2:x // 2 + q.shape[1]] = q
    Image.fromarray(o).save(f'{OUT}/walltop_d.webp', lossless=True, method=6); Image.fromarray(near('wall_top_p')).save(f'{OUT}/wall_top_d.webp', lossless=True, method=6)
    # 占了地方、走不过去的格子（4 单位一格）：整面墙头一张，零件各一张（相对自己那个位置）。炮台、踏板能踩，只记上头摆着的；炮坑外沿矮的那圈麻袋跨得过去
    # 轮廓边上的像素是前后两样掺出来的，位置是假的，不算
    import base64
    def solid(f, lo, x0, y0, w, h):
        p = ld(f); v = p[..., 1] * 1600; k = (p[..., 3] > .97) & ((v - nd.minimum_filter(v, 3) < 3) | (nd.maximum_filter(v, 3) - v < 3)); x, y, z = (p[k][:, i] * m - b for i, m, b in ((0, 1000, 700), (1, 1600, 800), (2, 250, 0))); g = np.zeros((h, w), np.uint8); i, j = np.floor((y - y0) / 4).astype(int), np.floor((x - x0) / 4).astype(int); q = ~((x < -298) & (y > 77) & (y < 109)) & (z > (np.where(x < -272, 6.5, 10.5) if lo == 'pit' else lo)) & (i >= 0) & (i < h) & (j >= 0) & (j < w); np.add.at(g, (i[q], j[q]), 1); return base64.b64encode(np.packbits((g > 1).ravel()).tobytes()).decode()
    lo = lambda n: {'pit': 'pit', 'deck': 29, 'amm': 27, 'step': 99, 'nest': 4, 'bowl': 3}.get(n.rstrip('0123456789'), 6.5); foot = {'x': -304, 'y': -500, 'w': 77, 'h': 188, 'b': solid('wall_top_p', 6.5, -304, -500, 77, 188), 'kit': {f[3:]: solid(f + '_p', lo(f[3:]), -304, -72, 77, 36) for f in fs}}
    json.dump({'k': K, 'f': J, 'hut': HUT, 'foot': foot}, open(f'{OUT}/walltop.json', 'w'), separators=(',', ':')); print(len(fs), '件', W_, H)
def lane(K=2.4): # 小路：life.py 的 lane 一张大图裁成十六个朝向、各三块木板，和四块边上化开的土。返回 {名: (原图, 遮罩, 范围)}
    T, M = ld('life_lane'), ld('life_lane_m'); H = T.shape[0]; o = {}; C, R_ = 34, 26
    for v in range(3):
        for d in range(16): x0, y1 = d * C, (v + 1) * R_; a, b = round(x0 * K), H - round(y1 * K); w, h = round(C * K), round(R_ * K); a, b = a // 2 * 2, b // 2 * 2; o[f'pk{d}{"abc"[v]}'] = (T[b:b + h, a:a + w], M[b // 2:(b + h) // 2, a // 2:(a + w) // 2], (-C / 2, -R_ / 2, C / 2, R_ / 2))
    rn = np.random.default_rng(4)
    for i in range(4):
        w, h = 180, 76; a, b = 60 + i * 300, 16; t = T[b:b + h, a:a + w].copy(); y, x = np.mgrid[:h, :w]; n = nd.gaussian_filter(rn.normal(0, 1, (h, w)), 7) * 9 + nd.gaussian_filter(rn.normal(0, 1, (h, w)), 2.4) * 1.6; r = np.hypot((x / w - .5) * 2.05, (y / h - .5) * 2.1) + n * .16; t[..., 3] = np.clip((1 - r) / .5, 0, 1) ** 1.3 * .8; o[f'dt{i}'] = (t, M[b // 2:(b + h) // 2, a // 2:(a + w) // 2], (-w / K / 2, -h / K / 2, w / K / 2, h / K / 2))
    return o
def small(out, NS, B, K=2.4, more={}): # 后院的小件：各裁掉空的，拼成一张；记着原点在哪。NS 是 {文件名: 图里叫什么}
    ims = []; M = {}; W = 0; y = 0; F_ = {b: a for a, b in NS.items()}; B0 = B; X = 0; row = 0
    for fn, i in [*NS.items(), *((None, i) for i in more)]:
        T, B = (ld(fn), B0) if fn else (more[i][0], more[i][2])
        if i == 'farm' and out == 'site': T = T.copy(); T[:, round((-B[0] + 19.3) * K):] = 0        # 木牌边上单独一根草，不要
        c = bleed(sharp(grade(T[..., :3], .80, 1.1, 1.0), T[..., 3], .7), T[..., 3]); a = T[..., 3]; ys, xs = np.nonzero(a > .02); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; ims.append(np.dstack([c, a])[y0:y1, x0:x1]); 
        if not fn and X + x1 - x0 + 2 > W: X = 0; y += row; row = 0        # 零碎的一排排摆，不各占一行
        M[i] = [X, y, int(x1 - x0), int(y1 - y0), round(float(-B[0] * K - x0), 1), round(float(B[3] * K - y0), 1)]
        if fn: y += y1 - y0 + 2; W = max(W, x1 - x0)
        else: X += int(x1 - x0 + 3) // 2 * 2; row = max(row, int(y1 - y0 + 3) // 2 * 2)
    y += row
    o = np.zeros((y, W, 4), np.float32)
    for (n, r), q in zip(M.items(), ims): o[r[1]:r[1] + r[3], r[0]:r[0] + r[2]] = q
    M = {n: [float(v) if i > 3 else int(v) for i, v in enumerate(r)] for n, r in M.items()}; im = (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8); p = os.path.join(os.path.dirname(OUT.rstrip('/\\')), out); Image.fromarray(im).save(p + '.webp', quality=88, alpha_quality=95, method=5, exact=True); json.dump(dict(w=int(W), h=int(y), q=K, f=M), open(p + '.json', 'w'), separators=(',', ':')); print(out, im.shape, os.path.getsize(p + '.webp') // 1024, 'KB')
    q = np.zeros((y // 2 + 1, W // 2 + 1, 3), np.float32); B = B0
    for n, r in M.items(): # 亮灯那层，一半大小
        if n in more: continue
        e = ld(F_[n] + '_e'); e = np.clip(e[..., :3] * e[..., 3:], 0, 1); x0, y0 = round((-B[0] * K - r[4]) / 2), round((B[3] * K - r[5]) / 2); h, w = r[3] // 2, r[2] // 2; q[r[1] // 2:r[1] // 2 + h, :w] = e[y0:y0 + h, x0:x0 + w]
    Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)).save(p + '_e.webp', quality=86, method=5); print('亮灯', q.shape, os.path.getsize(p + '_e.webp') // 1024, 'KB'); q[:] = 0
    for n, r in M.items(): # 换季、积雪的遮罩，也一半大小
        e, B = (more[n][1], more[n][2]) if n in more else (ld(F_[n] + '_m'), B0); e = bleed(e[..., :3], e[..., 3]); x0, y0 = round((-B[0] * K - r[4]) / 2), round((B[3] * K - r[5]) / 2); h, w = r[3] // 2, r[2] // 2; e = e[y0:y0 + h, x0:x0 + w]; q[r[1] // 2:r[1] // 2 + e.shape[0], r[0] // 2:r[0] // 2 + e.shape[1]] = e
    Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)).save(p + '_m.webp', quality=80, method=5)
import sys
if sys.argv[1:] == ['top']: walltop(); shade('top'); m = ld('wall_top_m'); put('wall_top_m', bleed(m[..., :3], m[..., 3]), None, 78); wallkit()  # 只切墙头和工位的零件
elif sys.argv[1:2] == ['camp']: J = json.load(open(f'{OUT}/scene.json')); J['box'].pop('town', 0); J['box'].update(camp=list(BOX['camp']), yard=list(BOX['yard']), west=list(BOX['west'])); [(town(w), os.path.exists(f'{RAW}/{w}_s.npy') and shade(w)) for w in sys.argv[2:] or CAMP]; json.dump(J, open(f'{OUT}/scene.json', 'w'), separators=(',', ':'))  # 只切营地四步和后院
elif sys.argv[1:] == ['posts']: wallkit()  # 只切工位的零件和点点的床
elif sys.argv[1:] == ['mask']: masks()  # 只切换季、积雪的遮罩（城外、城墙、菜）
elif sys.argv[1:] == ['med']: small('med', {f'med{i}': f'med{i}' for i in range(4)}, (-216, -72, 268, 200))  # 医务室四级
elif sys.argv[1:] == ['site']: small('site', {'site_' + n: n for n in 'scL1b scL1f scL2b scL2f scM1b scM1f scM2b scM2f grL grM beds2 beds3 beds4 shop2 shop3 lab1 lab2 farm'.split()}, (-170, -70, 230, 215))  # 脚手架、往上升的房子
elif sys.argv[1:] == ['life']: small('life', {'life_' + n: n for n in 'table board bench fire ftop fback beds saw stump ammo radio depot smoke post'.split()}, (-130, -60, 180, 210), more=lane())  # 后院的房子和家什。life.py 里还有温室、果树、避雷针那些，现在的营地没有，不装
elif sys.argv[1:2] == ['shade']: [shade(w) for w in sys.argv[2:] or [*CAMP, 'top', 'face']]  # 只切光影层
elif sys.argv[1:] == ['land']: J = json.load(open(f'{OUT}/scene.json')); [J.pop(k, 0) for k in ('front', 'shade')]; t = J['box']['trench']; land(J); J['box']['trench'] = t; json.dump(J, open(f'{OUT}/scene.json', 'w'), separators=(',', ':'))  # 只切城外
elif sys.argv[1:] == ['trench']: J = json.load(open(f'{OUT}/scene.json')); trench(J); json.dump(J, open(f'{OUT}/scene.json', 'w'), separators=(',', ':'))  # 只切火沟
else: main()
