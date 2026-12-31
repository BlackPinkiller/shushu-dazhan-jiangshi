"""河湾的桥单独换（原片没留，整张重出不划算）：land.py span 渲好以后，把桥身、影子、积雪遮罩补进 art/scene 现成的图里，别的一格不动。
先渲：OUT=art/raw/bay_bridge 跑 land.py -- span、shade.py -- land span、mask.py -- land span；再 python tools/scene/bay_bridge.py 旧图所在的文件夹（只认没换过的那份，免得补两回）"""
import os, sys, json, numpy as np
from PIL import Image
H_ = os.path.dirname(os.path.abspath(__file__)); os.environ['RAW'] = f'{H_}/../../art/raw/bay_bridge'
import types; C = types.ModuleType('scene_compile'); C.__file__ = f'{H_}/compile.py'; exec(open(C.__file__, encoding='utf8').read().split('\nimport sys\nif sys.argv')[0], vars(C))        # 只取函数，不跑它的入口
LEAN, AX, BY = .34, 90 / 230, 190 / 230        # 跟 kit.py 的 across 一样
OLD, OUT = sys.argv[1], f'{H_}/../../art/scene'
img = lambda n: np.asarray(Image.open(f'{OLD}/{n}.webp').convert('RGBA' if n in ('land_p', 'land', 'land_w') else 'RGB')).astype(np.float32) / 255
def save(n, a, q=93): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=q, alpha_quality=97, method=6, exact=a.shape[2] == 4, use_sharp_yuv=True); print(n, a.shape, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB')
J = json.load(open(f'{OLD}/scene.json', encoding='utf8')); q = next(p for p in J['parts'] if p['n'] == 'bridge'); body = q['sp'][0]; BB = (690, 170, 830, 310); R = (640, 180, 940, 345)
P = img('land_p'); PH, PW = P.shape[:2]; Mk = img('land_p_m'); r = np.random.default_rng(4); q['fire'] = []
for s in 'ab':
    t = C.ld(s + '90'); c, a = t[..., :3], t[..., 3]; h, w = a.shape; k = w / (BB[2] - BB[0])
    c = C.sharp(C.grade(c) if s == 'a' else C.grade(c, .66, 1.12, .98), a) * (1 - C.baked(s + '90', w, h, .45))[..., None]
    ys, xs = np.nonzero(a > .02); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; al = a[y0:y1, x0:x1]; im = np.dstack([C.bleed(C.haze(c[y0:y1, x0:x1], 300), al), al])
    u = body[s]; X0, Y0, X1, Y1 = round(u[0] * PW), round(u[1] * PH), round(u[2] * PW), round(u[3] * PH); hh, ww = al.shape; assert ww <= X1 - X0 + 1 and hh <= Y1 - Y0 + 1, (s, ww, hh, X1 - X0, Y1 - Y0)
    P[Y0:Y1, X0:X1] = 0; P[Y0:Y0 + hh, X0:X0 + ww] = im; body[s] = [round(v, 5) for v in (X0 / PW, Y0 / PH, (X0 + ww) / PW, (Y0 + hh) / PH)]
    body[s + 'r'] = [round(float(v), 2) for v in (BB[0] + x0 / k, BB[3] - y1 / k, BB[0] + x1 / k, BB[3] - y0 / k)]
    m = C.ld(s + '90_m'); m = C.bleed(m[..., :3], m[..., 3]); m = C.rs(m, w, h, Image.BILINEAR)[y0:y1, x0:x1]; a2 = slice(Y0 // 2, Y0 // 2 + hh // 2), slice(X0 // 2, X0 // 2 + ww // 2); Mk[a2] = C.rs(m, ww // 2, hh // 2, Image.BILINEAR)
    if s == 'b':
        cols = np.nonzero((al > .5).any(0))[0]
        for f in (.25, .75): x = cols[int(f * (len(cols) - 1))]; v = np.nonzero(al[:, x] > .5)[0]; q['fire'].append([round(BB[0] + (x0 + x) / k, 1), round(float(BB[3] - (y0 + v[0] + (v[-1] - v[0]) * (.35 + .4 * r.random())) / k), 1), round(float((v[-1] - v[0]) / k), 1), body['g']])
# 灯杆一直是直的，只挪脚下那点横位置
Yw, sy = (lambda g: 230 - 150 / BY * np.log(1 - (g - 190) / 150)), (lambda Y: 190 + 150 * (1 - np.exp(-(Y - 230) * BY / 150)))
for w in q['sp'][1:]:
    dx = float(LEAN * (w['g'] - sy(238)) - AX * (Yw(w['g']) - 238))
    for k in ('ar', 'er'): w[k] = [round(w[k][0] + dx, 2), w[k][1], round(w[k][2] + dx, 2), w[k][3]]
rr = [body['ar'], body['br']]; q['r'] = [min(v[0] for v in rr), min(v[1] for v in rr), max(v[2] for v in rr), max(v[3] for v in rr)]
# 影子：旧桥烘进地里、水里的那份先还回去，再放新的。R 那一块之外不碰
b = J['box']['near']; NS = img('land_ns')[..., :2]; H, W = NS.shape[:2]; K = W / (b[2] - b[0]); X0, X1, Y0, Y1 = round((R[0] - b[0]) * K), round((R[2] - b[0]) * K), round((b[3] - R[3]) * K), round((b[3] - R[1]) * K); Y0 = max(0, Y0)
def grab(v):
    out = []
    for s in 'ab': d = np.clip(C.dark(f'{s}9{v}') * 1.3, 0, 1); full = C.rs(d.astype(np.float32), round((R[2] - R[0]) * K), round((R[3] - R[1]) * K), Image.BILINEAR); out.append(full[full.shape[0] - (Y1 - Y0):, :X1 - X0])
    A, B = out; m = np.minimum(A, B) / 1.3; return np.maximum(A, m), np.maximum(B, m), m
al = C.rs(img('land')[..., 3], W, H, Image.BILINEAR)[Y0:Y1, X0:X1, None]; n, w = Y1 - Y0, X1 - X0; ex = np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / 14, 0, 1)[None, :, None]; ey = np.clip((n - 1 - np.arange(n)) / 10, 0, 1)[:, None, None]; edge = ex * ey
A, B, m = grab(1); _, _, m0 = grab(2); os.environ.get('SEE') and Image.fromarray((np.clip(np.vstack([np.dstack([v, np.zeros(v.shape[:2])]) for v in (NS[Y0:Y1, X0:X1], m0 * al, m * al, np.repeat(al, 2, 2), m0)]), 0, 1) * 255).astype(np.uint8)).save(os.environ['SEE']); print('旧影子对得上吗：', round(float(np.abs(NS[Y0:Y1, X0:X1] - m0 * al).mean()), 4))
NS[Y0:Y1, X0:X1] = np.clip(NS[Y0:Y1, X0:X1] + (m - m0) * al * edge, 0, 1); save('land_ns', np.dstack([NS, np.zeros((H, W))]), 82)
LW = img('land_w'); wb = J['box']['wat']; k = LW.shape[1] / (wb[2] - wb[0]); d = (m0 * (1 - al) * edge)[..., :2]; d = .45 * (1 - (1 - d[..., 0]) * (1 - d[..., 1])); x0, x1 = round((R[0] - wb[0]) * k), round((R[0] - wb[0]) * k) + round(w / K * k); y0 = round((wb[3] - R[3]) * k); full = C.rs(d.astype(np.float32), x1 - x0, round(n / K * k), Image.BILINEAR); t = max(0, -y0); full = full[t:]; y0 = max(0, y0); full = full[:LW.shape[0] - y0]; LW[y0:y0 + full.shape[0], x0:x1, :3] /= (1 - full[..., None]); save('land_w', LW, 90)
PS = img('land_ps')[..., :2]; h, w_ = PS.shape[:2]; Sy = b[3] - (np.arange(Y0, Y1) + .5) / K
for key, c in (('sa', A), ('sb', B)):
    e = np.clip((c - m * al) * edge * (Sy > 190)[:, None, None], 0, 1); u, v = q[key], q[key + 'r']; X, Y, XX, YY = round(u[0] * w_), round(u[1] * h), round(u[2] * w_), round(u[3] * h); hh, ww = YY - Y, XX - X
    i0, j0 = max(0, round((b[3] - v[3]) * K) - Y0), round((v[0] - b[0]) * K) - X0; g = e[i0:i0 + hh, j0:j0 + ww]; PS[Y:YY, X:XX] = 0; PS[Y:Y + g.shape[0], X:X + g.shape[1]] = g
save('land_ps', np.dstack([PS, np.zeros((h, w_))]), 82); save('land_p', P, 86); save('land_p_m', Mk, 84)
json.dump(J, open(f'{OUT}/scene.json', 'w', encoding='utf8'), separators=(',', ':')); print(json.dumps(q)[:500])
