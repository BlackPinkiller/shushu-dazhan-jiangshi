"""天上飞过来的：尸鸦（一群一群）、抓着丧尸往墙头上扔的秃鹫。朝右画，用的时候翻过来。python birds.py 出图夹 [每单位几像素]"""
import sys, math, numpy as np
from brush import *
from arms import G
A = np.array
def fan(g, at, a0, a1, n, l0, l1, w, mat, skip=(), seed=0, curl=.18): # 一把羽毛：从 a0 张到 a1，长度从 l0 到 l1
    for i in range(n):
        if i in skip: continue
        t = i / max(1, n - 1); a = a0 + (a1 - a0) * t; L = l0 + (l1 - l0) * t; L *= 1 + .06 * math.sin(i * 7.3 + seed); x, y = at(t); f = g.sub(x, y, a, tone=.86 + .14 * (i % 2)); c = curl * L
        f.plate([(-1, -w * .4), (L * .4, -w * .62 + c * .12), (L * .8, -w * .5 + c * .5), (L, c * .95), (L * .86, w * .5 + c * .72), (L * .4, w * .6 + c * .2), (-1, w * .4)], mat, bev=w * .5, round=w * .35, under=.55, seed=seed + i); f.line([(0, 0), (L * .5, c * .22), (L * .92, c * .82)], (.30, .28, .28), .22, .5)
def body(cv, pts, col, sd, ln=2.2): # 一身短羽
    m = cv.mask(tube(pts)); z = cv.dome(m); L = cv.light(cv.normal(z, .4)); lit = (np.ones_like(cv.rgb) * A(col, np.float32) * L).astype(np.float32); cv.under(m, 0, .5, .6, .5); cv.over(lit * .8, m); f = (-np.ones_like(m), np.full_like(m, .22)); cv.fur(m, lit, f, ln, -cv.X, 5000, .5, .12, 2, al=.7, seed=sd, vary=.12); cv.fur(m, lit * 1.2, f, ln * .8, -cv.X, 7000, .16, .16, 2, al=.6, seed=sd + 1, vary=.12)
def wing(g, up, far, mat, k=1., skip=(), sd=0):
    """up：1 举到顶，-1 压到底"""
    r = (4, -4); e = (4 - 5 * k, -4 - 11 * k * up); w = (e[0] + 9 * k, e[1] - 13 * k * up); q = lambda a, b: (lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); s = 1 if up > 0 else -1; T = .62 if far else 1.; h = g.sub(0, 0, tone=T)
    fan(h, q(r, e), math.pi + .10 * s, math.pi + .35 * s, 5, 17 * k, 19 * k, 4.6 * k, mat, (), sd, -.10 * s); fan(h, q(e, w), math.pi + .42 * s, math.pi + 1.42 * s, 9, 21 * k, 27 * k, 4.2 * k, mat, skip, sd + 5, -.12 * s); fan(h, q(r, w), math.pi + .2 * s, math.pi + .95 * s, 8, 10 * k, 10 * k, 4 * k, mat, (), sd + 20, -.1 * s); body(g.cv, [(*g.P(*r), 3.6 * k * g.k), (*g.P(*e), 3. * k * g.k), (*g.P(*w), 1.7 * k * g.k)], A(mat[0]) * 1.25 * T, sd + 30, 2. * g.k)
BLACK = ((.120, .120, .150), .42, 8, (.22, .22, .27), .3, 0); BROWN = ((.235, .180, .140), .14, 6, (.36, .29, .23), .4, 0)
def crow(cv, up):
    g = G(cv, (0, 0)); wing(g.sub(4.6, -1, .34 if up > 0 else -.30), up * .9, 1, BLACK, .96, (2,), 3); fan(g, lambda t: (-13, -1 + 2 * t), math.pi - .16, math.pi + .22, 5, 15, 14, 4, BLACK, (3,), 9, 0); body(cv, [(-15, 0, 2.6), (-6, .4, 6), (4, -.6, 6.4), (12, -3, 4.8)], (.15, .15, .18), 4); body(cv, [(11, -4, 4.4), (16, -5.6, 5), (18.6, -5.4, 4.2)], (.15, .15, .18), 6, 1.5)
    g.plate([(20.6, -8), (26, -7), (31.4, -3.6), (26, -4), (21, -4)], ((.17, .16, .16), .5, 12, (.4, .38, .34), .4, 0), bev=1.1, round=.8); g.plate([(20.8, -3.6), (26, -3), (29.4, -.9), (25, -1.2), (20.4, -2)], ((.15, .14, .14), .4, 12, (.4, .38, .34), .4, 0), bev=.8, round=.6); g.ball(18.2, -6.5, 1.25, mat=((.16, .08, .08), .2, 9, (0, 0, 0), 0, 0)); g.ball(18.3, -6.5, .8, mat=((.80, .82, .78), .5, 18, (.9, .9, .8), 0, 0), under=0)
    g.plate([(-3, 3.4), (0, 1.8), (4, 2), (6.4, 3.6), (4, 5.4), (-1, 5.6)], ((.30, .09, .07), .25, 9, (.4, .2, .15), .2, 0), bev=.8, round=1.4, under=.2); [g.rod([(x, 2), (x + 1.2, 3.8), (x + .8, 5.6)], .34, ((.70, .62, .50), .2, 9, (.8, .7, .6), 0, 0), under=.2) for x in (-.8, 1.6, 4)]; g.rod([(-4, 6), (-9, 8), (-13, 7.4)], [1, .8, .7], ((.25, .20, .18), .2, 8, (.4, .35, .3), .2, 0)); wing(g, up, 0, BLACK, 1., (4,), 3)
def vulture(cv, up, z=None):
    g = G(cv, (0, 0), 0, 2.1); wing(g.sub(4.6, -1, .34 if up > 0 else -.30), up * .9, 1, BROWN, 1.18, (1, 5), 13); fan(g, lambda t: (-13, -1 + 2 * t), math.pi - .22, math.pi + .26, 6, 13, 12, 4.4, BROWN, (4,), 19, 0)
    if z is not None: z(cv)
    for t, x in ((.7, 3), (1., -1)): h = g.sub(0, 0, tone=t); h.rod([(x, 4), (x + 3.4, 9), (x + 2, 14.4)], [2.2, 1.3, .9], ((.56, .46, .36), .15, 8, (.7, .6, .5), .3, 0)); [h.rod([(x + 2, 14.2), (x + 2 + d, 16.4), (x + 1.4 + d * 1.1, 18.8)], [.75, .7, .3], ((.40, .33, .26), .2, 8, (.6, .5, .4), .2, 0)) for d in (-2.2, 0, 2.4)]
    body(cv, [(-32, 0, 6), (-12, 1.6, 13), (10, -1, 14), (24, -5, 10)], (.27, .205, .16), 8, 4.4); body(cv, [(20, -9, 9.4), (27, -8, 9.4)], (.56, .50, .43), 10, 4); g.rod([(12.4, -3.4), (17, -4.8), (20.4, -2.6)], [2.7, 2.2, 2.4], ((.56, .36, .33), .16, 7, (.7, .5, .45), .3, 0)); g.ball(21, -2.8, 3., 2.7, mat=((.57, .37, .34), .18, 7, (.7, .5, .45), .3, 0))
    g.plate([(23, -4.8), (27, -4.6), (29.4, -2.4), (29.2, .6), (27.6, -1.4), (23.4, -1.6)], ((.50, .43, .33), .4, 12, (.7, .62, .5), .3, 0), bev=.8, round=.6); g.ball(21.8, -3.6, .75, mat=((.88, .82, .60), .6, 18, (.9, .9, .8), 0, 0)); wing(g, up, 0, BROWN, 1.24, (3,), 13)
if __name__ == '__main__':
    out, S = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 4; import os; from PIL import Image
    def hang(cv): # 吊着的丧尸：从 art/zomb.webp 里取一格抬手的
        R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'zomb.webp'); im = Image.open(R).convert('RGBA'); n = 36 * 2 + 23; w = 144; col = im.width // w; c = im.crop((n % col * w, n // col * w, n % col * w + w, n // col * w + w)).transpose(Image.FLIP_LEFT_RIGHT); k = cv.S / .33 / 2.4; c = c.resize((int(w * k), int(w * k)), Image.LANCZOS); a = np.asarray(c, np.float32) / 255; x0, y0 = int((-6 - cv.x0) * cv.S - c.width * .5), int((19 - cv.y0) * cv.S - c.height * .12); H, W = a.shape[:2]; y1, x1 = min(cv.H, y0 + H), min(cv.W, x0 + W); s = (slice(max(0, y0), y1), slice(max(0, x0), x1)); q = a[max(0, -y0):y1 - y0, max(0, -x0):x1 - x0]; m = q[..., 3:]; cv.rgb[s] = cv.rgb[s] * (1 - m) + q[..., :3] * m; cv.a[s] = np.maximum(cv.a[s], m[..., 0])
    for n, f in (('crow1', lambda c: crow(c, .9)), ('crow2', lambda c: crow(c, -.8)), ('crow3', lambda c: crow(c, .35)), ('vult1', lambda c: vulture(c, .85, hang)), ('vult2', lambda c: vulture(c, -.45, hang))):
        cv = Canvas((-100, -138, 80, 170) if n[0] == 'v' else (-45, -50, 40, 45), S * (1 if n[0] == 'v' else 1.6), 3); f(cv); cv.image().save(f'{out}/{n}.png')
