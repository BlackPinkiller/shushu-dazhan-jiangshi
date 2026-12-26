"""没开的菜地：把底图上那十四块地盖成草，另外把每块地单独抠出来，开一块露一块（12-26 设计稿：菜地一级一级开）。
在 compile.py camp yard 之后跑：python -X utf8 tools/scene/plots.py → art/scene/yard_g.webp、yard_g_m.webp（换季、积雪的遮罩）、yard_g.json"""
import json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D = 'art/scene/'
P = [(-1192, -126), (-1088, -126), (-1192, -194), (-1088, -194), (-1192, -262), (-1088, -262), (-1192, -330), (-1088, -330), (-1296, -126), (-1400, -126), (-1296, -194), (-1400, -194), (-1296, -262), (-1400, -262)]
K = 2                                                                  # 底图一个单位几个像素
px = lambda u, v: ((u + .391 * v + 2100) * K, (380 - .826 * v) * K)
Y = np.asarray(Image.open(D + 'yard.webp').convert('RGB')).astype(np.float32)
Mk = np.asarray(Image.open(D + 'yard_m.webp').convert('RGB').resize((Y.shape[1], Y.shape[0]), Image.BILINEAR)).astype(np.float32)
poly = lambda q, a: Image.fromarray(np.zeros(Y.shape[:2], np.uint8)) if q is None else [px(q[0] + s, q[1] + t) for s, t in a]
B = [(-55, -39), (55, -39), (55, 47), (-55, 47)]
M = Image.new('L', (Y.shape[1], Y.shape[0]), 0); d = ImageDraw.Draw(M)
[d.polygon(poly(q, B), fill=255) for q in P]
m = np.asarray(M) > 0
# 稻草人、灯杆、小推车留着
s = K / 1.3278; S = lambda x, y: ((x + 179.253) * s, (y + 255.975) * s)
KP = Image.new('L', M.size, 0); d = ImageDraw.Draw(KP); box = lambda a, b, c, e: (*S(a, b), *S(c, e))
d.ellipse(box(683, 389, 729, 426), fill=255); d.polygon([S(*q) for q in ((671, 424), (741, 424), (741, 445), (727, 447), (725, 476), (689, 476), (687, 447), (671, 445))], fill=255); d.rectangle(box(899, 560, 906, 666), fill=255); d.ellipse(box(903, 561, 918, 578), fill=255); d.polygon([S(*q) for q in ((1113, 363), (1146, 361), (1147, 341), (1170, 335), (1196, 338), (1200, 356), (1213, 364), (1212, 380), (1200, 384), (1186, 378), (1150, 377), (1140, 370))], fill=255)
kp = np.asarray(KP) > 0; m &= ~kp
xs, ys = [px(u + a, v + b)[0] for u, v in P for a, b in B], [px(u + a, v + b)[1] for u, v in P for a, b in B]
x0, y0, x1, y1 = int(min(xs)) - 40, int(min(ys)) - 40, int(max(xs)) + 40, int(max(ys)) + 40
W, H = x1 - x0, y1 - y0


def fill(I):
    """左边一整片草地搬过来当细处，明暗按周围的来，接缝看不出"""
    bl = lambda a, q: np.dstack([nd.gaussian_filter(a[..., i], q) for i in range(a.shape[2])])
    c = I[y0:y1, x0:x1]; L = I[:, 2:min(x0 + 24, 2 + W)]; L = np.concatenate([L, L[:, ::-1]], 1)[:, :W]; t = L[y0 + 116:y1 + 116].copy(); t2 = L[y0 + 250:y1 + 250, ::-1]
    n = nd.gaussian_filter(np.random.default_rng(3).normal(0, 1, (H, W)), 26); w = np.clip(n / n.std() * .9 + .5, 0, 1)[..., None]
    t = t * w + t2 * (1 - w); hi = t - bl(t, 34)
    ok = (~nd.binary_dilation(m[y0:y1, x0:x1] | kp[y0:y1, x0:x1], iterations=7)).astype(np.float32)[..., None]
    lw = lambda q: (bl(c * ok, q) + 1e-4 * c.mean((0, 1))) / (bl(ok, q) + 1e-4); a = np.clip(bl(ok, 40) * 3, 0, 1); lo = lw(40) * a + lw(120) * (1 - a)
    return np.clip(lo + hi, 0, 255)


G, Gm = fill(Y), fill(Mk)
al = nd.gaussian_filter(m[y0:y1, x0:x1].astype(np.float32), 2.4) * ~kp[y0:y1, x0:x1]
tiles = [(np.dstack([G, al * 255]), np.dstack([Gm, al * 0]), (x0, y0, W, H))]
for q in P:                                                            # 一块地：木框也带着
    T = Image.new('L', M.size, 0); ImageDraw.Draw(T).polygon(poly(q, [(-51, -32), (51, -32), (51, 41), (-51, 41)]), fill=255); a = np.asarray(T).astype(np.float32) / 255; yy, xx = np.nonzero(a); a0, b0, a1, b1 = xx.min() - 4, yy.min() - 4, xx.max() + 5, yy.max() + 5
    a = nd.gaussian_filter(a, .9)[b0:b1, a0:a1]; tiles.append((np.dstack([Y[b0:b1, a0:a1], a * 255]), Mk[b0:b1, a0:a1], (a0, b0, a1 - a0, b1 - b0)))
CW, x, y, r, at = max(W, 1200), 0, 0, 0, []
for t, _, (_, _, w, h) in tiles:
    if x + w > CW: x = 0; y += r + 2; r = 0
    at.append((x, y)); x += w + 2; r = max(r, h)
A = np.zeros((y + r, CW, 4), np.float32); Q = np.zeros((y + r, CW, 3), np.float32)
J = []
for (t, mk, (a, b, w, h)), (x, y) in zip(tiles, at):
    A[y:y + h, x:x + w] = t; Q[y:y + h, x:x + w] = mk[..., :3]
    J.append(dict(uv=[x / CW, y / A.shape[0], (x + w) / CW, (y + h) / A.shape[0]], b=[a / K - 2100 - 146, 800 - (b + h) / K, (a + w) / K - 2100 - 146, 800 - b / K]))
Image.fromarray(A.clip(0, 255).astype(np.uint8), 'RGBA').save(D + 'yard_g.webp', quality=86, alpha_quality=95, method=5, exact=True)
Image.fromarray(Q.clip(0, 255).astype(np.uint8)).resize((CW // 2, A.shape[0] // 2), Image.BILINEAR).save(D + 'yard_g_m.webp', quality=80, method=5)
json.dump(dict(g=J[0], p=J[1:]), open(D + 'yard_g.json', 'w'), separators=(',', ':')); print(A.shape)
import sys
print(x0, y0, W, H)
if len(sys.argv) > 1: im = Y.copy(); a = al[..., None]; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - a) + G * a; Image.fromarray(im.clip(0, 255).astype(np.uint8)).crop((x0 - 200, y0 - 100, x1 + 200, y1 + 100)).save(sys.argv[1])
