"""三代的枪炮和头盔，跟鼠用同一支笔、同一盏灯。
每样东西自己的坐标：x 朝枪口，y 往下，原点是扣扳机那只手（架着的是转轴，炮是座板）；单位跟鼠一样（站直 108）。
G(cv, 位置, 朝向) 是摆好的一支笔；GUNS[名字](g) 把东西画上去。"""
import math, sys
import numpy as np
from brush import *
A = np.array
# 料：底色、亮斑多强、亮斑多窄、边上磨出来的颜色、磨掉多少、纹
M = dict(
    blue=((.195, .206, .228), .85, 22, (.50, .51, .52), .55, 0), steel=((.330, .340, .350), .70, 16, (.62, .62, .60), .5, 0), dark=((.125, .130, .140), .42, 14, (.30, .30, .30), .35, 0),
    walnut=((.415, .245, .130), .22, 9, (.60, .43, .27), .35, 1), birch=((.560, .400, .235), .18, 9, (.70, .56, .38), .3, 1), brass=((.620, .440, .170), .75, 14, (.86, .70, .38), .4, 0),
    olive=((.285, .300, .185), .20, 8, (.40, .37, .32), .55, 0), field=((.290, .325, .305), .20, 8, (.42, .39, .35), .55, 0), grey=((.520, .540, .545), .22, 8, (.36, .33, .30), .45, 0),
    poly=((.150, .154, .164), .30, 7, (.24, .24, .25), .25, 0), tan=((.500, .420, .300), .14, 6, (.62, .55, .43), .3, 0), canvas=((.445, .395, .275), .03, 4, (.56, .51, .39), .3, 2), web=((.330, .335, .225), .03, 4, (.45, .44, .32), .3, 2),
    rubber=((.095, .090, .090), .16, 5, (.20, .19, .18), .3, 0), red=((.500, .175, .105), .28, 9, (.42, .33, .27), .6, 0), carbon=((.120, .115, .110), .45, 10, (.30, .28, .24), .3, 3), yellow=((.640, .480, .130), .22, 8, (.42, .36, .28), .5, 0), helm=((.300, .315, .205), .62, 11, (.47, .45, .37), .75, 0), helm3=((.520, .445, .325), .26, 7, (.64, .57, .45), .4, 0), lens=((.050, .085, .110), 1.2, 26, (.2, .3, .35), 0, 0))
KEY = A([.50, -.62, .60]); KEY = KEY / np.linalg.norm(KEY); HALF = KEY + A([0, 0, 1.]); HALF /= np.linalg.norm(HALF)

class G:
    def __init__(s, cv, at, a=0., k=1., tone=1.): s.cv, s.at, s.a, s.k, s.tone = cv, A(at, float), a, k, tone; s.c, s.s = math.cos(a), math.sin(a)
    def P(s, x, y): return s.at + s.k * A([x * s.c - y * s.s, x * s.s + y * s.c])
    def Q(s, pts): return A([s.P(*p) for p in pts])
    def sub(s, x, y, a=0., k=1., tone=1.): return G(s.cv, s.P(x, y), s.a + a, s.k * k, s.tone * tone)
    def paint(s, poly, mat, norm, under=.5, wear=1., rust=0., seed=0, tone=1., m=None, hole=None):
        """poly 画布坐标；norm(c) 给出 (nx, ny, nz, 离边多远)"""
        c = s.cv.crop([poly], 5); m = c.mask(poly) if m is None else m(c)
        if hole is not None: m = m * (1 - c.mask(*hole))
        nx, ny, nz, d = norm(c, m); b, sp, pw, wc, wk, tx = M[mat] if isinstance(mat, str) else mat; b = A(b, np.float32); X, Y = (c.X - s.at[0]) * s.c + (c.Y - s.at[1]) * s.s, -(c.X - s.at[0]) * s.s + (c.Y - s.at[1]) * s.c; X, Y = X / s.k, Y / s.k; f = lambda q, sd: grain(X * q + sd * 7.3, Y * q + sd * 3.1)
        col = b * (1 + .07 * f(.5, seed)[..., None] + .05 * f(2.2, seed + 1)[..., None])
        if tx == 1: g = f2(X * .16 + seed, Y * 1.9 + .35 * f(.12, seed + 2)); col = col * (1 + .20 * g + .10 * f2(X * .5, Y * 5.5 + seed))[..., None]
        elif tx == 2: col = col * (1 + .09 * np.sin(X * 9) * np.sin(Y * 9))[..., None]
        elif tx == 3: col = col * (1 + .30 * np.sign(np.sin(X * 2.2 + Y * 2.2) * np.sin(X * 2.2 - Y * 2.2)))[..., None]
        w = np.clip(1.15 - d / .75, 0, 1) * np.clip(f(.9, seed + 4) * .6 + .55, 0, 1) * wk * wear; w = np.maximum(w, np.clip(f(1.5, seed + 5) - 1.35, 0, 1) * wk * wear * 1.1); col = col * (1 - w[..., None]) + A(wc, np.float32) * w[..., None]
        if rust: q = np.clip(f(.42, seed + 6) * .8 + f(1.6, seed + 7) * .4 - .55 + rust, 0, 1)[..., None] * .75; col = col * (1 - q) + A([.36, .19, .10]) * (1 + .3 * f(2.6, seed + 8)[..., None]) * q; sp = sp * (1 - .8 * q[..., 0])
        N = (nx, ny, nz); L = c.light(N, 1., 1.05, .8); h = np.clip(nx * HALF[0] + ny * HALF[1] + nz * HALF[2], 0, 1) ** pw * sp; sky = np.clip(-ny, 0, 1) ** 3 * .16 * min(1, sp if np.isscalar(sp) else .4)
        c.under(m, 0, .35, .35, under); c.under(m, -.2, 1.4, 1.3, under * .5); c.over(((col * L * 1.12 + h[..., None] * A([1., .95, .85]) * .62 + sky[..., None] * A([.6, .75, 1.])) * s.tone * tone).astype(np.float32), m); return c, m
    # ---- 几种形状 ----
    def cyl(s, x0, x1, r0, r1=None, y=0., y1=None, mat='blue', **k):
        """圆管：一头 (x0, y) 半径 r0，另一头 (x1, y1) 半径 r1，两头是平的"""
        r1 = r0 if r1 is None else r1; y1 = y if y1 is None else y1; a, b = s.P(x0, y), s.P(x1, y1); L = np.hypot(*(b - a)); d = (b - a) / L; n = A([-d[1], d[0]]); q = s.k
        def nm(c, m): t = ((c.X - a[0]) * d[0] + (c.Y - a[1]) * d[1]) / L; r = (r0 + (r1 - r0) * np.clip(t, 0, 1)) * q; v = np.clip(((c.X - a[0]) * n[0] + (c.Y - a[1]) * n[1]) / r, -1, 1); z = np.sqrt(np.maximum(1 - v * v * .96, .02)); return n[0] * v * .98, n[1] * v * .98, z, np.minimum(np.minimum(t, 1 - t) * L / q, 9)
        return s.paint(A([a + n * r0 * q, b + n * r1 * q, b - n * r1 * q, a - n * r0 * q]), mat, nm, **k)
    def plate(s, pts, mat='blue', bev=.8, round=0, puff=0., **k):
        """平的一块，边上倒角 bev；round 把角磨圆；puff 整块鼓起来"""
        Q = s.Q(pts); Q = soft(Q, round * s.k) if round else Q
        def nm(c, m):
            d = nd.distance_transform_edt(m > .5) / c.S; z = np.minimum(d, bev * s.k) * .95; z = z + c.dome(m) * puff if puff else z; nx, ny, nz = c.normal(z.astype(np.float32), max(.10, .6 / c.S)); return nx, ny, nz, d / s.k
        return s.paint(Q, mat, nm, **k)
    def ball(s, x, y, r, ry=None, mat='blue', **k): t = np.linspace(0, 2 * math.pi, 40)[:-1]; ry = ry or r; return s.plate([(x + r * math.cos(q), y + ry * math.sin(q)) for q in t], mat, bev=.01, puff=1., **k)
    def disc(s, x, y, r, ry=None, mat='blue', bev=.6, **k): t = np.linspace(0, 2 * math.pi, 40)[:-1]; ry = ry or r; return s.plate([(x + r * math.cos(q), y + ry * math.sin(q)) for q in t], mat, bev=bev, **k)
    def rod(s, pts, r, mat='blue', **k):
        """弯的管子、软管、把手"""
        Q = s.Q(pts); P = np.c_[Q, np.full(len(Q), r * s.k)] if np.isscalar(r) else np.c_[Q, A(r) * s.k]
        if len(P) == 2: P = np.vstack([P[0], P.mean(0), P[1]])
        def nm(c, m): nx, ny, nz = c.normal(c.dome(m), .12); return nx, ny, nz, nd.distance_transform_edt(m > .5) / c.S / s.k
        return s.paint(tube(P), mat, nm, **k)
    def slot(s, pts, col=(.02, .02, .025), al=.9): c = s.cv.crop([s.Q(pts)], 2); c.over(c.ones() * A(col, np.float32), c.mask(s.Q(pts)) * al)
    def slots(s, x0, x1, n, w, y, h, sk=0., **k): [s.slot([(x - w / 2 + sk, y - h / 2), (x + w / 2 + sk, y - h / 2), (x + w / 2 - sk, y + h / 2), (x - w / 2 - sk, y + h / 2)], **k) for x in np.linspace(x0, x1, n)]
    def line(s, pts, col, w=.3, al=.8): s.cv.strands([[s.P(*p) for p in pts]], col, w * s.k, w * s.k, al)
    def dots(s, pts, r=.55, mat='steel'): [s.disc(x, y, r, mat=mat, bev=.3, under=.3, wear=0) for x, y in pts]
    def glow(s, x, y, r, col): p = s.P(x, y); c = s.cv.crop([A([p, p])], r * s.k * 3 + 2); c.over(c.ones() * A(col, np.float32), np.clip(c.blob(*p, r * s.k, r * s.k, 0, 4), 0, 1))
    def belt(s, pts, n, L=4.2, a=1.57): # 一串子弹：沿着一条弯线挂下来
        q = spline(pts, 16); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
        for u in np.linspace(0, d[-1], n): x, y = np.interp(u, d, q[:, 0]), np.interp(u, d, q[:, 1]); i = min(len(q) - 2, int(np.searchsorted(d, u))); t = q[i + 1] - q[i]; g = s.sub(x, y, math.atan2(t[1], t[0])); g.cyl(-.62, .62, 1, y=0, mat='dark', under=.2) if 0 else None; h = g.sub(0, 0, -a); h.cyl(-L * .5, L * .22, .72, mat='brass', under=.35, wear=.3); h.cyl(L * .22, L * .5, .6, .15, mat=((.45, .27, .17), .5, 14, (.6, .4, .3), .2, 0), under=.2)
def f2(x, y): return grain(x, y)
_R = np.random.default_rng(5).standard_normal((256, 256)).astype(np.float32); _R = nd.gaussian_filter(_R, .0)
def grain(x, y): # 贴在东西身上的噪点，枪转了也不会爬
    x, y = x % 256, y % 256; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); i1, j1 = (i + 1) % 256, (j + 1) % 256; i, j = i % 256, j % 256
    return (_R[j, i] * (1 - u) + _R[j, i1] * u) * (1 - v) + (_R[j1, i] * (1 - u) + _R[j1, i1] * u) * v
def soft(P, r):
    out = []; n = len(P)
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; u, v = a - b, c - b; lu, lv = np.hypot(*u), np.hypot(*v); q = min(r, lu * .45, lv * .45); p0, p1 = b + u / lu * q, b + v / lv * q
        out += [(1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1 for t in np.linspace(0, 1, 5)]
    return A(out)
def rect(x0, y0, x1, y1, sk=0.): return [(x0 + sk, y0), (x1 + sk, y0), (x1, y1), (x0, y1)]

GUNS = {}
def gun(f): GUNS[f.__name__] = f; return f
def cloth(g, x0, x1, r, y=0., n=4, mat='canvas', sd=0): # 缠上去的麻布条
    for i, x in enumerate(np.linspace(x0, x1, n)): g.plate([(x - 1.9, y - r - .3), (x + 1.3, y - r - .5), (x + 2.3, y + r + .3), (x - .9, y + r + .5)], mat, bev=.5, round=.8, puff=.35, seed=sd + i)
def bipod(g, x, y, l=17, sp=6.5, mat='blue', foot=True):
    for q, t in ((-1, .7), (1, 1.)): g.sub(0, 0, tone=t).rod([(x, y), (x + q * sp * .55, y + l * .55), (x + q * sp, y + l)], [1.0, .85, .8], mat); foot and g.sub(0, 0, tone=t).plate(rect(x + q * sp - 1.8, y + l - .8, x + q * sp + 1.8, y + l + .8), mat, bev=.5, round=.5)

# ================= 步枪 =================
@gun
def rifle1(g): # 栓动步枪，上着刺刀
    g.cyl(33, 55, 1.25, 1.05, y=-1.6, mat='blue'); g.plate([(48, .9), (52, .5), (73, .2), (76.5, .7), (73, 1.5), (52, 1.9), (48, 1.7)], 'steel', bev=.7, wear=.5); g.plate(rect(46.5, -.6, 50, 2.2), 'blue', bev=.6, round=.5); g.line([(53, .75), (72, .6)], (.18, .18, .19), .22, .6)
    g.plate([(-19.5, -1.2), (-17, -2), (-6, -2.6), (-1, -3), (3, -3.6), (44, -3.3), (44, .2), (18, 1.4), (12, 2.2), (4, 2.2), (1.5, 1.6), (-3, 3.6), (-8, 4.6), (-19, 8.2), (-20.4, 7.6)], 'walnut', bev=1.7, round=1.1, puff=.25, seed=2)
    g.plate([(-20.6, -1.2), (-19.2, -1.3), (-18.8, 8.1), (-20.4, 8.2)], 'steel', bev=.5, round=.5); g.plate(rect(42, -3.8, 45.6, .7), 'blue', bev=.8, round=.7); g.plate(rect(27, -3.7, 29.4, 1.2), 'blue', bev=.7, round=.6)
    g.plate([(1, -4.9), (15, -4.8), (17, -3.6), (17, -2.2), (0, -2.2)], 'blue', bev=.9, round=.9); g.cyl(3.5, 12, .95, y=-4.1, mat='steel'); g.rod([(4.6, -4), (4.2, -1.4), (3.4, .2)], [.7, .6, .6], 'steel'); g.ball(3.2, .8, 1.25, mat='steel'); g.plate([(6, 1.6), (13.5, 1.4), (13, 4.4), (7, 4.8)], 'blue', bev=.7, round=.6)
    g.rod([(1.6, 2), (1.8, 5), (5, 5.4), (6.6, 3.2)], .5, 'blue'); g.rod([(3.6, 2), (3.2, 3.8)], .42, 'blue'); g.plate(rect(18.5, -5.7, 21.4, -3.5, .3), 'blue', bev=.4); g.plate(rect(53, -4.3, 54.2, -2.4), 'blue', bev=.3)
    g.rod([(28, 1), (14, 7.2), (-2, 8.6), (-14, 6.4)], [.75, .8, .8, .75], 'canvas', wear=.5)
@gun
def rifle2(g): # 半自动步枪
    g.cyl(34, 52, 1.35, 1.2, y=-2., mat='blue'); g.cyl(36, 46, .95, y=.6, mat='blue'); g.plate(rect(44.5, -4.8, 47.6, 1.5), 'blue', bev=.6, round=.5); g.plate([(45.4, -7), (46.6, -7), (47, -4.4), (45, -4.4)], 'blue', bev=.3); g.cyl(50, 53, 1.7, y=-2., mat='blue')
    g.plate([(-19.5, -2.2), (-15, -2.6), (-7, -2.4), (-2, -2.2), (3, -2.6), (20, -2.8), (35.5, -1.4), (35.5, 1.6), (14, 3), (4, 3), (1, 2.6), (-1.6, 5.6), (-5, 5.8), (-7.5, 4.6), (-19, 8.8), (-20.4, 8.2)], 'walnut', bev=1.8, round=1.2, puff=.25, seed=9)
    g.plate([(19, -4.2), (35.5, -3.9), (35.5, -1.6), (19, -2.2)], 'walnut', bev=1.2, round=.7, seed=12); g.plate(rect(26.4, -4.4, 28.4, 2.1), 'blue', bev=.6, round=.5); g.plate([(-20.8, -2.2), (-19.2, -2.3), (-18.8, 8.7), (-20.4, 8.8)], 'steel', bev=.5, round=.5)
    g.plate([(2, -5.6), (6, -6), (17, -5.4), (19, -4), (19, -1.8), (0, -1.8), (.5, -4)], 'blue', bev=.9, round=.9); g.plate(rect(2.6, -7.6, 5.6, -5.4), 'blue', bev=.5, round=.4); g.slot(rect(8, -4.9, 14.6, -3.6)); g.cyl(8.4, 14, .62, y=-4.2, mat='steel'); g.rod([(14.8, -3.6), (16.4, -2.2)], .8, 'steel'); g.plate(rect(6.6, 2.4, 13.2, 4.), 'blue', bev=.6, round=.5)
    g.rod([(1.2, 2.8), (1.6, 6.), (5, 6.2), (6.6, 3.8)], .5, 'blue'); g.rod([(3.6, 3), (3.1, 4.8)], .42, 'blue'); g.rod([(27.4, 1.8), (14, 8.4), (-2, 9.6), (-14, 7.4)], [.75, .85, .85, .75], 'web', wear=.5)
@gun
def rifle3(g): # 突击步枪：短，弯弹匣，全息瞄具
    g.cyl(32, 40, 1.15, y=-2.4, mat='blue'); g.cyl(38.6, 43.4, 1.6, y=-2.4, mat='dark'); g.slots(40, 42.4, 3, .5, -2.4, 1.8); g.cyl(-12, -2, 1.5, y=-2.4, mat='poly'); g.plate([(-18.6, -4.2), (-8, -4.4), (-7.4, -1.2), (-13, .6), (-16.4, 6.4), (-18.8, 6.2)], 'poly', bev=1., round=1.); g.plate(rect(-19.6, -4.3, -18, 6.4), 'rubber', bev=.5, round=.5); g.slot([(-15.6, -1.4), (-11.4, -1.4), (-15.4, 3)], al=.8)
    g.plate([(-3, -4.6), (14.5, -4.6), (14.5, 1.2), (8, 1.6), (-1, 1.2), (-3.4, -1.6)], 'poly', bev=.8, round=.7); g.line([(-2.4, -1.6), (14, -1.6)], (.03, .03, .03), .25, .8); g.slot(rect(6.2, -3.8, 11, -2.3)); g.cyl(6.6, 10.6, .55, y=-3., mat='steel')
    g.plate([(14.5, -4.9), (33, -4.7), (33, .2), (14.5, .6)], 'tan', bev=1., round=.5); g.slots(17.6, 30.4, 5, 2.4, -2.2, 1.1); g.slots(17.6, 30.4, 5, 2.4, -.2, .7, al=.6); [g.plate(rect(x, -5.9, x + 1.1, -4.6), 'dark', bev=.25, under=.2) for x in np.arange(-2, 32.4, 1.9)]
    g.plate([(7.2, 1.2), (12.8, 1.2), (14.2, 6.6), (17.6, 13.4), (12.6, 15.2), (9.2, 8.4)], 'poly', bev=.8, round=.8); [g.line([(8.8 + i * 1.1, 6 + i * 2.2), (13.6 + i * 1.2, 5 + i * 2.2)], (.30, .30, .31), .3, .5) for i in range(4)]
    g.plate([(-1.4, .8), (3.4, .8), (2, 8.8), (-2.6, 8.4)], 'poly', bev=1., round=1.); g.rod([(3, 1.4), (4, 4), (7.4, 3.6)], .45, 'poly'); g.plate([(20.6, .4), (23.4, .4), (23, 7.4), (21, 7.4)], 'poly', bev=.8, round=.8)
    g.plate(rect(2.6, -11.6, 10.6, -5.6), 'dark', bev=.8, round=1.); g.slot(rect(8.4, -10.6, 9.8, -6.8), (.16, .32, .30), 1.); g.glow(9.2, -8.8, .38, (1., .25, .12)); g.plate(rect(28, -7.4, 30, -5.6), 'poly', bev=.4); g.cyl(25, 31, 1.1, y=-6.9, mat='dark')

# ================= 轻机枪 =================
@gun
def lmg1(g): # 粗筒子、顶上一个圆弹盘
    bipod(g, 36, 1.5, 17); g.cyl(50, 57, 1.5, y=-2.6, mat='blue'); g.cyl(14, 51, 4.5, 4.4, y=-2.6, mat='blue'); g.cyl(50.4, 54, 3.4, 2.6, y=-2.6, mat='dark')
    for x in (15.4, 37, 50): g.cyl(x - .9, x + .9, 4.9, y=-2.6, mat='blue')
    g.line([(17, -4.6), (49, -4.4)], (.40, .41, .42), .3, .4); g.plate([(-22, -4.2), (-19, -5), (-7, -4.4), (-1, -4.4), (-1, 1), (-6, 1.6), (-20, 7), (-22.6, 6.4)], 'walnut', bev=1.7, round=1.1, puff=.25, seed=4); g.plate([(-23, -4.4), (-21.4, -4.6), (-21.2, 6.9), (-22.8, 6.8)], 'steel', bev=.5, round=.5)
    g.plate([(-2, -5.8), (15, -6.4), (15, 1.4), (3, 2), (-2, 1.2)], 'blue', bev=.9, round=.8); g.slot(rect(2.4, -1.8, 9.4, -.6)); g.plate([(-2, 1), (2.8, 1), (1.6, 8.4), (-3, 8)], 'walnut', bev=1., round=1., seed=5); g.rod([(2.6, 1.6), (3.6, 4.8), (7.4, 4.2)], .5, 'blue')
    g.plate([(-2.4, -12), (23, -12), (23, -8.4), (20, -6.4), (.6, -6.4), (-2.4, -8.4)], 'blue', bev=1., round=1.4); g.slots(-.6, 21.2, 12, .7, -9.2, 3.6, col=(.03, .03, .035), al=.8); g.disc(10.3, -12.6, 12.8, 4., mat='steel', bev=.7); [g.line([(10.3 + 5 * math.cos(q), -12.6 + 1.5 * math.sin(q)), (10.3 + 11.6 * math.cos(q), -12.6 + 3.4 * math.sin(q))], (.13, .13, .14), .5, .8) for q in np.arange(0, 6.28, .4488)]; g.disc(10.3, -13, 4., 1.5, mat='blue'); g.cyl(9, 11.6, 1.1, y=-14.4, mat='steel'); g.plate(rect(46, -9.6, 47.2, -6.8), 'blue', bev=.3); g.dots([(1, -4.2), (12.6, -4.2), (12.6, .2)], .5)
@gun
def lmg2(g): # 弯弹匣插在顶上，锥形消焰器
    bipod(g, 40, 0, 18.6, 7); g.cyl(22, 48, 1.7, 1.45, y=-2.2, mat='blue'); g.cyl(24, 39, 1., y=1.4, mat='blue'); g.cyl(47, 55, 1.5, 2.8, y=-2.2, mat='blue'); g.plate(rect(38.4, -4.6, 41.8, 2.8), 'blue', bev=.6, round=.5)
    g.plate([(-22, -3.2), (-9, -4.4), (-1, -4), (-1, 1.4), (-6, 1.8), (-13, 6.4), (-20.6, 7.6), (-22.6, 7)], 'walnut', bev=1.7, round=1.1, puff=.25, seed=14); g.plate([(-23, -3.4), (-21.4, -3.6), (-21, 7.5), (-22.8, 7.4)], 'steel', bev=.5, round=.5)
    g.plate([(-2, -5), (22.5, -5.4), (24, -4), (24, .6), (16, 2.2), (-2, 2.2)], 'blue', bev=.9, round=.8); g.slot(rect(12, -1.6, 20, -.4)); g.plate([(-2, 1.6), (2.8, 1.6), (1.4, 9), (-3.2, 8.4)], 'walnut', bev=1., round=1., seed=15); g.rod([(2.6, 2.2), (3.6, 5.4), (7.6, 4.8)], .5, 'blue')
    g.plate([(7.4, -5), (13.6, -5), (15, -11.4), (19.8, -19.6), (13.2, -22.4), (8.8, -13.4)], 'blue', bev=.9, round=.8); [g.line([(9.4 + i * .9, -10 - i * 2.8), (14.6 + i * 1.3, -9 - i * 2.8)], (.42, .42, .42), .3, .45) for i in range(4)]
    g.rod([(26, -4), (25, -7.6), (32.6, -7.6), (31.8, -4)], .6, 'blue'); g.cyl(25.4, 32.2, 1.35, y=-7.8, mat='walnut'); g.plate(rect(45, -5.8, 46.2, -3.4), 'blue', bev=.3); g.dots([(2, -2.6), (8, 0), (20.6, -3.4)], .5)
@gun
def lmg3(g): # 弹链、帆布弹袋、塑料件
    bipod(g, 33, .4, 18.4, 6.4, 'dark'); g.cyl(24, 46, 1.55, 1.4, y=-2.6, mat='blue'); g.cyl(45, 49.6, 2., y=-2.6, mat='dark'); g.slots(46.2, 48.6, 3, .5, -2.6, 2.4); g.cyl(24, 38, .9, y=.6, mat='dark')
    g.plate([(-20, -5), (-9, -5), (-6, -3.2), (-2, -3.2), (-2, .8), (-9, 1.2), (-16.6, 6.6), (-20, 6.6)], 'poly', bev=1.1, round=1.); g.slot([(-15.6, -2.4), (-9.8, -2.4), (-9.8, -.6), (-15.6, 2.6)], al=.85); g.plate(rect(-21, -5.1, -19.6, 6.8), 'rubber', bev=.5, round=.5)
    g.plate([(-3, -5.4), (17, -5.6), (18.4, -4), (18.4, 1.6), (-3, 1.8)], 'dark', bev=.8, round=.7); g.plate([(1, -7.6), (15, -7.8), (17, -5.4), (0, -5.2)], 'poly', bev=.8, round=.8); g.plate([(18, -5), (33, -4.6), (33, -1.2), (18, .8)], 'poly', bev=1., round=.7); g.slots(20.6, 31, 5, 1.5, -3., 1.2)
    g.plate([(-1.4, 1.4), (3.2, 1.4), (1.8, 9.2), (-2.8, 8.8)], 'poly', bev=1., round=1.); g.rod([(3, 2), (4, 4.8), (7, 4.4)], .45, 'dark'); g.belt([(6.6, -2.4), (8.6, 1), (9.6, 4.6)], 6, 4.4, 1.45)
    g.plate([(6.6, 3.8), (18, 3.6), (18.8, 13.6), (17, 15), (7.4, 15), (5.8, 13.8)], 'tan', bev=1.4, round=1.4, puff=.5); g.line([(6.6, 7.4), (18.2, 7.2)], (.30, .25, .17), .4, .8); g.line([(12.2, 7.4), (12.2, 14.6)], (.32, .27, .18), .35, .6)
    g.plate(rect(3.4, -13, 11.6, -7.6), 'dark', bev=.8, round=.9); g.slot(rect(10.2, -12, 11.2, -8.8), (.14, .30, .34), 1.); g.rod([(20.6, -4.6), (21.6, -8.4), (29.4, -8.4)], .8, 'poly'); g.plate(rect(41.6, -6.4, 42.8, -3.8), 'dark', bev=.3)

# ================= 重机枪：原点是架子上的转轴 =================
def legs3(g, y=2.5, h=54, mat='steel', far=.7):
    g.sub(0, 0, tone=far).rod([(-1, y), (5, y + h * .5), (10, h + 1)], [1.6, 1.4, 1.2], mat); g.rod([(-1, y), (-13, y + h * .5), (-25, h + 5.4)], [1.7, 1.5, 1.4], mat); g.rod([(0, y), (9, y + h * .5), (18, h + 5.4)], [1.7, 1.5, 1.4], mat)
    for x, yy in ((-25, h + 5.4), (18, h + 5.4)): g.plate(rect(x - 3, yy - .8, x + 3, yy + 1.), mat, bev=.5, round=.6)
def pod1(g): legs3(g, mat='olive'); g.rod([(-21, 18), (-7, 6)], 1., 'steel'); g.rod([(-5, 27), (-1, 14)], 1., 'steel'); g.cyl(-2.6, 2.6, 3.4, y=4.4, mat='brass'); g.plate(rect(-22, 17, -3, 31), 'birch', bev=.8, round=.5, seed=4); g.plate(rect(-22.6, 26, -2.4, 28.6), 'steel', bev=.5); g.rod([(-12, 17), (-12, 12.6), (-6, 10)], .7, 'steel')
@gun
def hmg1(g): # 水冷的：粗水筒，帆布弹带，一根管子接到水壶
    g.cyl(43, 50, 1.6, y=-3, mat='steel'); g.cyl(49, 52.6, 2.9, 3.4, y=-3, mat='blue'); g.cyl(3, 44, 6., y=-3, mat='olive', wear=1.3)
    for x in np.arange(6, 42, 4.4): g.cyl(x, x + 1.2, 6.25, y=-3, mat='olive', under=.2)
    g.cyl(42.6, 45, 6.5, y=-3, mat='brass'); g.cyl(2, 4.6, 6.5, y=-3, mat='brass'); g.cyl(13, 16, 1.4, y=-10, mat='brass'); g.plate([(-24, -8.6), (3, -8.6), (3, 4.6), (-24, 4.2)], 'blue', bev=.9, round=.7); g.plate([(-22, -10), (-2, -10), (0, -8.4), (-23, -8.4)], 'blue', bev=.7, round=.5); g.line([(-23, -2), (2, -2)], (.04, .04, .05), .3, .7); g.dots([(-21, -6), (-14, -6), (-7, -6), (-21, 1.6), (-7, 1.6)], .6, 'steel')
    g.plate(rect(-10, -10.2, -2, -6), 'brass', bev=.7, round=.5); g.belt([(-5, -7.6), (-7, 0), (-7.6, 9), (-11, 18)], 12, 6.4, 1.5); g.rod([(-24, -6), (-29, -6.6), (-30.6, -3), (-29.6, 2.4), (-24, 1.6)], [1., 1.2, 1.5, 1.2, 1.], 'walnut'); g.cyl(-14, -13, 2.2, y=-12, mat='blue'); g.rod([(-13.4, -10), (-13.4, -15)], .5, 'blue')
@gun
def hmg2(g): # 大口径，长管子，弹箱挂在边上
    g.cyl(20, 62, 1.9, 1.6, y=-3, mat='blue'); g.cyl(61, 66, 2.5, y=-3, mat='blue'); g.cyl(6, 24, 3.7, 3.4, y=-3, mat='blue'); g.slots(9, 21, 4, 1.8, -3, 2.8); g.cyl(23.4, 26, 2.8, y=-3, mat='steel'); g.rod([(27, -5), (28, -9.6), (35, -9.6)], [.7, .8, 1.3], 'blue')
    g.plate([(-26, -8), (7, -8), (7, 3.8), (-26, 3.8)], 'blue', bev=.9, round=.6); g.plate([(-22, -9.6), (3, -9.6), (6, -8), (-24, -8)], 'blue', bev=.6, round=.5); g.slot(rect(-3, -5.4, 5, -4)); g.rod([(-6, -1.6), (-2, .6)], 1.1, 'steel'); g.dots([(-24, -6), (-16, -6), (-24, 1.6), (-10, 1.6), (3, 1.6)], .6); g.plate([(-28, -7), (-26, -7), (-26, 3), (-28, 3)], 'steel', bev=.4)
    g.rod([(-28, -5.4), (-33, -5.4), (-33.4, 1.4), (-28, 1.4)], [1., 1.3, 1.3, 1.], 'walnut'); g.belt([(-3, -6.4), (-5, -2), (-6, 3)], 5, 7.4, 1.5); g.plate([(-15, 1), (2, 1), (2, 14), (-15, 14)], 'olive', bev=.8, round=.6, seed=3); g.line([(-14.4, 4), (1.4, 4)], (.14, .15, .09), .4, .8); g.line([(-11, 8.4), (-2, 8.4)], (.60, .55, .25), .5, .7)
def pod2(g): legs3(g, mat='field'); g.plate(rect(-4, 1, 4, 8), 'steel', bev=.8, round=.7); g.cyl(-14, -12, 1., y=10, y1=26, mat='steel'); g.cyl(-14, -10, 2.2, y=9, mat='steel')
@gun
def hmg3(g): # 六根管子一起转，电机带动，弹链走一条槽进大弹箱
    for y, t in ((-6.6, .62), (-5.6, .8), (-.4, .8), (.6, .62)): g.sub(0, 0, tone=t).cyl(8, 46, 1.25, y=y, mat='steel')
    for y in (-4.4, -1.6): g.cyl(8, 47, 1.3, y=y, mat='steel')
    for x in (22, 36, 44.6): g.cyl(x - 1.1, x + 1.1, 5.7, y=-3, mat='dark')
    g.cyl(2, 10, 6.4, 5.8, y=-3, mat='dark'); g.plate([(-18, -8.4), (3, -9.2), (3, 3.6), (-18, 3)], 'dark', bev=1.1, round=1.); g.cyl(-14, 1, 3.2, y=-10.6, mat='poly'); g.cyl(-15, -13, 3.6, y=-10.6, mat='steel'); g.dots([(-15.6, -5.6), (-7, -5.6), (-15.6, .4), (0, .4)], .6)
    g.plate([(-23, -7.6), (-18, -7.6), (-18, 2.6), (-23, 2.6)], 'poly', bev=.8, round=.7); g.rod([(-23, -6), (-29, -6.6), (-30, -2), (-29, 2.4), (-23, 1.6)], [1.1, 1.4, 1.7, 1.4, 1.1], 'rubber'); g.glow(-20.4, -5.4, .6, (1., .30, .14)); g.plate(rect(-8, -17, 0, -13.4), 'dark', bev=.7, round=.8); g.rod([(-4, -13), (-4, -11)], .8, 'dark')
    ch = spline([(-3, 1), (-5, 9), (-14, 19), (-20, 32), (-20, 42)], 5); [g.sub(*(ch[i] + ch[i + 1]) / 2, math.atan2(*(ch[i + 1] - ch[i])[::-1]), 1., .82 if i % 2 else 1.1).plate(rect(-1.3, -2., 1.3, 2.), 'brass' if i % 2 else 'dark', bev=.5, round=.4, wear=.4) for i in range(len(ch) - 1)]
def pod3(g): legs3(g, mat='dark'); g.cyl(-3.4, 3.4, 4.6, 3.6, y=5, mat='dark'); g.plate(rect(-34, 40, -8, 59.4), 'olive', bev=1., round=.8, seed=6); g.plate(rect(-35, 38, -7, 42), 'olive', bev=.8, round=.7, seed=7); g.line([(-31, 50), (-13, 50)], (.66, .60, .26), .7, .8); g.line([(-31, 53), (-20, 53)], (.66, .60, .26), .5, .7)
PODS = dict(hmg1=pod1, hmg2=pod2, hmg3=pod3)

# ================= 掷弹 =================
@gun
def gren1(g): # 木柄手榴弹：原点握着柄
    g.cyl(-8.4, 9, 1.35, 1.2, mat='birch'); g.cyl(-10, -8, 1.55, mat='steel'); g.cyl(9, 18.4, 3.6, mat='field', wear=1.2); g.cyl(8.2, 9.8, 2.2, 3.4, mat='field'); g.cyl(18, 19, 3.2, mat='field'); g.line([(11, .8), (16.6, .8)], (.66, .62, .50), .5, .6)
@gun
def gren2(g): # 枪榴弹：步枪头上插着带尾翼的弹
    rifle2(g); g.cyl(52, 60, 1.05, y=-2, mat='steel')
    for y in (-4.4, .4): g.plate([(58, -2 + (y + 2) * .4), (59.4, y), (65, y), (66, -2 + (y + 2) * .4)], 'olive', bev=.3, wear=.6)
    g.cyl(58, 66, 1.5, y=-2, mat='olive'); g.cyl(65.6, 69, 1.7, 3.6, y=-2, mat='olive'); g.cyl(69, 76, 3.7, 3.6, y=-2, mat='olive', seed=2); g.cyl(76, 80.6, 3.4, 1.2, y=-2, mat='olive'); g.cyl(71, 72.6, 3.85, y=-2, mat='yellow', wear=.6)
@gun
def gren3(g): # 六连发：转轮粗，管子短粗
    g.cyl(17, 36, 2.7, y=-3.4, mat='dark'); g.cyl(34.4, 37, 3.2, y=-3.4, mat='dark'); g.cyl(-14, 0, 1.4, y=-3.4, mat='dark'); g.plate([(-18.6, -5.6), (-10, -5.6), (-9, -1.4), (-14, .4), (-16, 5.6), (-18.6, 5.6)], 'poly', bev=1., round=1.); g.plate(rect(-19.8, -5.8, -18, 6), 'rubber', bev=.6, round=.6)
    g.plate([(-3, -5.8), (4, -6.4), (4, 1.6), (-3, 1.4)], 'dark', bev=.9, round=.8); g.cyl(3.6, 18, 8., y=-1.6, mat='dark', wear=1.2)
    for y in (-6.2, -1.6, 3.2): g.cyl(5, 16.6, 2., y=y, mat=((.19, .195, .20), .6, 14, (.45, .45, .45), .4, 0), under=.7)
    g.cyl(3, 5, 8.3, y=-1.6, mat='steel', wear=.6); g.cyl(16.8, 18.8, 8.2, y=-1.6, mat='dark'); g.plate([(-1.6, 1), (3.2, 1), (1.8, 9), (-2.8, 8.6)], 'poly', bev=1., round=1.); g.rod([(3, 1.8), (3.8, 5), (7.6, 7.6)], .5, 'dark')
    g.plate([(20.4, -.8), (24.4, -.8), (23.8, 9.4), (21, 9.4)], 'poly', bev=1., round=1.); g.plate(rect(6, -11.4, 20, -9.4), 'dark', bev=.5); g.plate(rect(8, -16.6, 15, -11.2), 'dark', bev=.8, round=.9); g.slot(rect(13.6, -15.6, 14.6, -12.2), (.14, .30, .34), 1.)
def crate1(g): # 一箱木柄手榴弹
    for i in range(6): h = g.sub(-9 + i * 3.7, -13 - (i * 5 % 3), -1.57 + .05 * (i % 3 - 1)); h.cyl(-6, 8, 1.15, mat='birch'); h.cyl(7, 8.6, 1.4, mat='steel')
    g.plate(rect(-13, -13, 13, 0), 'birch', bev=.8, round=.5, seed=8); g.plate(rect(-13.6, -13.6, 13.6, -10.2), 'birch', bev=.7, round=.4, seed=9); g.plate(rect(-13.6, -3.4, 13.6, 0), 'birch', bev=.7, round=.4, seed=10)
def crate2(g):
    for i in range(5): h = g.sub(-9 + i * 4.6, -14, -1.57); h.cyl(-4, 3, 2., mat='olive', seed=i); h.cyl(3, 6, 2., .5, mat='olive'); h.cyl(-.6, .4, 2.1, mat='yellow', wear=.6)
    g.plate(rect(-13, -14, 13, 0), 'olive', bev=.9, round=.6, seed=8); g.line([(-9, -7), (5, -7)], (.62, .58, .30), .8, .7); g.line([(-9, -4), (-2, -4)], (.62, .58, .30), .6, .6)
def crate3(g):
    for i in range(4): h = g.sub(-8 + i * 5.4, -15, -1.57); h.cyl(-4, 1.4, 2.4, mat='brass', seed=i); h.ball(2, 0, 2.6, 2.3, mat='yellow')
    g.plate(rect(-14, -15, 14, 0), 'poly', bev=1.4, round=1.6, seed=8); g.plate(rect(-14.6, -15.6, 14.6, -12), 'poly', bev=.9, round=1.); [g.plate(rect(x - 1.6, -13.4, x + 1.6, -8.6), 'dark', bev=.6, round=.5) for x in (-8, 8)]

# ================= 喷火 =================
def hose(g, pts, r=1.5): g.rod(pts, r, 'rubber')
@gun
def fire1(g): # 一根长杆子，头上一个点火筒
    g.cyl(-10, 42, 1.7, 1.5, mat='brass', wear=1.4, rust=.12); g.cyl(40, 50, 3., 3.4, mat='blue', rust=.2); g.cyl(49, 51, 3.8, mat='dark'); g.slots(42.4, 47.6, 3, 1., 0, 3.4); g.cyl(-3, 5, 2.6, mat='walnut', seed=3); g.cyl(16, 25, 2.5, mat='walnut', seed=4); g.rod([(6.6, -1), (7.6, -5.6), (11, -5.8)], [.9, .7, .7], 'steel'); g.cyl(-13, -9, 2.2, mat='steel')
def tank1(g): # 立在地上的大铁罐
    g.cyl(0, 0.01, 1, mat='dark') if 0 else None; h = g.sub(0, 0, -1.5708); h.cyl(2, 40, 11.6, mat='field', rust=.25, wear=1.2, seed=2); h.ball(40, 0, 7, 11.5, mat='field'); [h.cyl(x, x + 2.4, 12.3, mat='steel', rust=.2) for x in (6, 33)]; h.cyl(0, 3.4, 12.6, mat='steel', rust=.2); h.cyl(45, 50, 2.2, mat='brass'); h.cyl(49, 51.4, 3.6, mat='brass'); g.disc(-3, -21, 3.4, mat='brass'); g.disc(-3, -21, 2.6, mat=((.86, .84, .76), .3, 8, (.8, .8, .7), 0, 0)); g.line([(-3, -21), (-1.4, -22.8)], (.3, .05, .03), .4, 1.); g.rod([(11, -30), (15.6, -30), (15.6, -16)], .9, 'steel')
@gun
def fire2(g): # 带扳机的喷枪，头上一圈点火弹
    g.cyl(-14, 36, 1.7, mat='blue', rust=.08); g.cyl(34, 45, 3.6, 3.2, mat='blue'); g.cyl(44, 46.4, 3.8, mat='dark'); g.slots(36.4, 42, 3, 1.2, 0, 4.6); g.plate([(-2.4, 1), (2.6, 1), (1.6, 9), (-3, 8.6)], 'walnut', bev=1., round=1.); g.rod([(2.6, 1.8), (4, 4.6), (7, 2)], .55, 'steel'); g.plate([(20, 1), (24.4, 1), (23.6, 8.6), (20.6, 8.6)], 'walnut', bev=1., round=1.); g.cyl(-8, -2, 2.8, mat='olive')
@gun
def fire3(g): # 封起来的一体喷枪
    g.cyl(24, 46, 2.4, mat='steel', wear=.4); g.cyl(27, 45, 3.6, mat='dark'); g.slots(29, 43, 6, 1.2, 0, 4.4, .5); g.cyl(45, 48.4, 3., 3.8, mat='steel'); g.plate([(-16, -4), (24, -4.4), (27, -3), (27, 3), (4, 4.4), (-6, 4), (-16, 3)], 'poly', bev=1.4, round=1.2); g.plate([(-12, -2.4), (18, -2.6), (18, -.6), (-12, -.4)], 'yellow', bev=.3, wear=.7); g.plate([(-2, 3), (3, 3), (1.8, 11), (-3, 10.6)], 'poly', bev=1., round=1.); g.rod([(3, 3.8), (4.2, 6.6), (8, 5)], .5, 'poly'); g.plate([(18, 3), (22, 3), (21.4, 10), (18.6, 10)], 'poly', bev=.9, round=.9); g.cyl(26, 40, .9, y=5, mat='brass'); g.glow(41, 5, .9, (.45, .75, 1.))
def pack2(g): # 背着的两个大罐，中间一个小压力瓶；原点贴着背
    for x, t in ((-15, .72), (-6, 1.)): h = g.sub(x, 0, -1.5708, tone=t); h.cyl(-15, 15, 5.6, mat='olive', rust=.1, wear=1.2, seed=int(-x)); h.ball(15, 0, 3.4, 5.5, mat='olive'); h.ball(-15, 0, 3.4, 5.5, mat='olive'); [h.cyl(q, q + 1.6, 6, mat='web') for q in (-8, 8)]
    h = g.sub(-10.6, 2, -1.5708); h.cyl(-8, 10, 2.9, mat='steel', wear=.6); h.ball(10, 0, 1.8, 2.8, mat='steel'); h.cyl(11, 14, 1., mat='brass'); g.rod([(-15, -18), (-10.6, -21.6), (-6, -18)], 1., 'brass')
def pack3(g): # 一个缠碳布的高压罐，外头一圈防滚架
    h = g.sub(-10, 0, -1.5708); h.cyl(-14, 14, 8.4, mat='carbon', wear=.4); h.ball(14, 0, 5, 8.3, mat='carbon'); h.ball(-14, 0, 5, 8.3, mat='carbon'); h.cyl(-3, 4, 8.6, mat='yellow', wear=.7); g.line([(-14.6, -.6), (-6, -.6)], (.10, .09, .08), .9, .8); h.cyl(18, 22, 2.2, mat='steel'); h.cyl(21, 23.4, 3.2, mat='dark'); g.rod([(-20, 17), (-21, 0), (-20, -20), (-10, -25), (-1, -20)], 1., 'dark'); g.disc(-10, 9, 2.3, mat='dark'); g.glow(-10, 9, 1.1, (.35, .85, .45))

# ================= 神射手：趴着打 =================
@gun
def snipe1(g): # 栓动，长筒瞄准镜，缠了麻布
    rifle1_nobay(g); g.cyl(-2, 21, 1.35, y=-8.2, mat='brass', wear=1.2); g.cyl(18, 23, 1.6, 2.1, y=-8.2, mat='brass'); g.cyl(-4.6, -1.4, 2., 1.6, y=-8.2, mat='brass'); [g.plate(rect(x - 1, -8.4, x + 1, -4.4), 'blue', bev=.5) for x in (3, 15)]; g.cyl(8, 10, 1.9, y=-8.2, mat='blue'); cloth(g, 22, 42, 2.9, -1.4, 6); cloth(g, -14, -7, 4., 2, 2, sd=9)
def rifle1_nobay(g): c = g.cv; keep = [f for f in ()]; g.cyl(33, 58, 1.25, 1.05, y=-1.6, mat='blue'); g.plate([(-19.5, -1.2), (-17, -2), (-6, -2.6), (-1, -3), (3, -3.6), (44, -3.3), (44, .2), (18, 1.4), (12, 2.2), (4, 2.2), (1.5, 1.6), (-3, 3.6), (-8, 4.6), (-19, 8.2), (-20.4, 7.6)], 'walnut', bev=1.7, round=1.1, puff=.25, seed=2); g.plate([(-20.6, -1.2), (-19.2, -1.3), (-18.8, 8.1), (-20.4, 8.2)], 'steel', bev=.5, round=.5); g.plate(rect(42, -3.8, 45.6, .7), 'blue', bev=.8, round=.7); g.plate([(1, -4.9), (15, -4.8), (17, -3.6), (17, -2.2), (0, -2.2)], 'blue', bev=.9, round=.9); g.rod([(4.6, -4), (4.2, -1.4), (3.4, .2)], [.7, .6, .6], 'steel'); g.ball(3.2, .8, 1.25, mat='steel'); g.plate([(6, 1.6), (13.5, 1.4), (13, 4.4), (7, 4.8)], 'blue', bev=.7, round=.6); g.rod([(1.6, 2), (1.8, 5), (5, 5.4), (6.6, 3.2)], .5, 'blue')
@gun
def snipe2(g): # 反坦克枪：管子长得出奇
    bipod(g, 45, 0, 13, 7, 'blue'); g.cyl(26, 106, 2.1, 1.5, y=-2.6, mat='blue'); g.cyl(105, 113, 3.2, y=-2.6, mat='blue'); g.slots(107, 111, 2, 1.2, -2.6, 3.8); g.plate([(101, -7.4), (102.4, -7.4), (103, -4), (100.4, -4)], 'blue', bev=.3); g.cyl(26, 58, 1.15, y=1.6, mat='steel'); g.plate(rect(56, -5, 59.4, 2.6), 'blue', bev=.6, round=.5); g.plate([(-23, -4), (-15, -4.6), (-2, -4), (-2, 1.6), (-8, 1.8), (-14, 5.6), (-22.4, 6)], 'walnut', bev=1.6, round=1.1, puff=.25, seed=21); g.plate(rect(-26, -4.4, -22.6, 6.4), 'canvas', bev=1.2, round=1.2, puff=.5)
    g.plate([(-3, -6), (24, -6.2), (27, -4.6), (27, 1), (-3, 2.2)], 'blue', bev=1., round=.8, seed=5); g.slot(rect(9, -4.6, 18, -3)); g.cyl(9.4, 17.6, .8, y=-3.8, mat='steel'); g.plate([(8, 1.4), (20, 1), (19, 9.4), (9.6, 9.8)], 'blue', bev=.9, round=.8); g.plate([(-2, 1.6), (2.8, 1.6), (1.4, 9.4), (-3.2, 8.8)], 'walnut', bev=1., round=1., seed=22); g.rod([(2.6, 2.2), (3.6, 5.4), (7.6, 4.8)], .5, 'blue'); g.plate([(2, -9.4), (5, -9.4), (6, -5.8), (1, -5.8)], 'blue', bev=.5); g.rod([(8, -3.8), (7.4, .6), (5.4, 3)], [1., .9, .9], 'steel'); g.ball(5.2, 3.4, 1.7, mat='steel'); g.rod([(30, -4), (29, -8), (36.6, -8), (35.8, -4)], .7, 'walnut')
@gun
def snipe3(g): # 反器材步枪：方壳子，箭头一样的枪口
    bipod(g, 36, 1.4, 13, 7.4, 'dark'); g.cyl(40, 66, 1.9, 1.7, y=-2.6, mat='blue'); g.slots(44, 60, 5, 1.6, -2.6, .7, col=(.05, .05, .055)); g.plate([(65, -4), (68, -6.4), (72, -6.8), (75, -4.6), (75, -.6), (72, 1.6), (68, 1.2), (65, -1.2)], 'dark', bev=1., round=.5); g.slot([(68.6, -5.6), (70.6, -5.8), (70, .4), (68.2, .2)])
    g.plate([(-20, -5.4), (40, -5.6), (41, -4), (41, .4), (18, 2.4), (-20, 2)], 'tan', bev=1.1, round=.7); g.slots(23, 37, 5, 2.2, -2.4, 2.); g.line([(-18, -.4), (18, -.2)], (.24, .19, .13), .3, .7); g.slot(rect(8, -4.4, 16, -2.8)); g.cyl(8.4, 15.6, .7, y=-3.6, mat='steel'); g.plate([(9, 2), (19.4, 1.6), (18.8, 10.6), (10, 11)], 'dark', bev=.9, round=.8); g.plate(rect(-23, -6, -19.8, 5), 'rubber', bev=1., round=1.); g.plate([(-18, -7.4), (-7, -7.4), (-6, -5.4), (-18, -5.4)], 'poly', bev=.7, round=.8)
    g.plate([(-2, 1.6), (3, 1.6), (1.6, 9.6), (-3, 9.2)], 'poly', bev=1., round=1.); g.rod([(2.8, 2.2), (3.8, 5.4), (8, 4.6)], .5, 'dark'); g.rod([(-17, 2), (-17, 7)], [.9, 1.], 'dark'); [g.plate(rect(x, -6.7, x + 1.2, -5.3), 'dark', bev=.25, under=.2) for x in np.arange(-3, 26, 2)]
    g.cyl(-2, 20, 2., y=-11, mat='dark'); g.cyl(16, 25, 2.2, 3.6, y=-11, mat='dark'); g.cyl(24.4, 26, 3.7, y=-11, mat='dark'); g.cyl(-6, -1, 2.7, 2.2, y=-11, mat='dark'); g.cyl(8, 11, 2.8, y=-11, mat='dark'); g.cyl(-1.3, 1.3, 1.6, y=-14, mat='dark') if 0 else None; g.plate(rect(8, -15.2, 11, -12.6), 'dark', bev=.6); [g.plate(rect(x - 1.2, -10.4, x + 1.2, -6), 'dark', bev=.5) for x in (3, 14)]

# ================= 迫击炮：原点在座板中间的地上，炮口在 (56, -85) 上下 =================
TUBEA = -1.05
def tubeat(g): return g.sub(4, -8, TUBEA)
def mort1(g): # 一根光管子、两条腿
    g.plate([(-15, -3.6), (18, -3.6), (22, 0), (-19, 0)], 'steel', bev=1., rust=.25); g.plate([(-6, -7), (12, -7), (14, -3.4), (-8, -3.4)], 'steel', bev=.8, rust=.2); t = tubeat(g); g.sub(0, 0, tone=.7).rod([(36, -57), (43, -28), (48, -1)], [1.4, 1.2, 1.2], 'steel'); t.cyl(-2, 86, 6., mat='blue', wear=1.3, rust=.1, seed=3); t.cyl(-6, 1, 5., 6.6, mat='steel', rust=.2); t.cyl(83, 87, 6.7, mat='blue'); t.cyl(54, 58, 7.2, mat='steel'); g.rod([(33, -56), (31, -28), (31, -1)], [1.7, 1.5, 1.4], 'steel'); g.rod([(35, -57), (41, -45)], [2.4, 1.6], 'brass'); g.plate(rect(27, -1.6, 35, .4), 'steel', bev=.5, round=.5); g.rod([(31, -20), (47, -20)], .9, 'steel')
def mort2(g): # 圆座板、缓冲簧、方向螺杆
    g.plate([(-20, -3), (-14, -6), (18, -6), (24, -3), (22, 0), (-18, 0)], 'olive', bev=1.2, round=1., rust=.12, seed=2); [g.plate([(x - 1.4, -10), (x + 1.4, -10), (x + 2.4, -5.4), (x - 2.4, -5.4)], 'olive', bev=.6) for x in (-8, 4, 15)]; t = tubeat(g); g.sub(0, 0, tone=.7).rod([(37, -50), (46, -26), (53, -1)], [1.6, 1.4, 1.3], 'olive'); t.cyl(-2, 86, 6.6, mat='olive', wear=1.2, seed=5); t.cyl(-7, 2, 5.4, 7.2, mat='steel'); t.cyl(80, 87, 7.4, mat='olive'); [t.cyl(x, x + 1.6, 7.1, mat='olive') for x in (14, 24, 70)]; t.cyl(47, 54, 8., mat='steel'); t.cyl(40, 60, 1.7, y=9.4, mat='steel', wear=.4)
    g.rod([(34, -50), (30, -26), (28, -1)], [1.9, 1.6, 1.5], 'olive'); g.rod([(35, -51), (36, -36), (36.6, -24)], [1.8, 2.2, 2.2], 'steel'); g.rod([(29.4, -20), (49, -20)], 1., 'steel'); g.disc(44, -40, 3.6, mat='steel'); g.rod([(36, -39), (44, -40)], .9, 'steel'); [g.plate(rect(x - 4, -1.8, x + 4, .4), 'olive', bev=.6, round=.6) for x in (28, 53)]; h = t.sub(50, -9); h.plate(rect(-4, -5, 4, 1), 'dark', bev=.7, round=.7); h.cyl(-6, 6, 1.3, y=-6, mat='brass'); t.line([(66, -2), (69, -2)], (.7, .65, .35), 1.6, .8)
def mort3(g): # 粗管子带散热圈，喇叭口，电子瞄具亮着
    g.plate([(-26, -2), (-16, -8), (20, -8), (30, -2), (28, 1), (-24, 1)], 'olive', bev=1.6, round=1., seed=12); [g.plate([(x - 1.8, -13), (x + 1.8, -13), (x + 3, -7), (x - 3, -7)], 'olive', bev=.7) for x in (-11, 2, 16)]; t = tubeat(g); g.sub(0, 0, tone=.7).rod([(39, -52), (50, -26), (59, -1)], [2.1, 1.9, 1.8], 'dark'); t.cyl(-2, 80, 8., mat='tan', wear=1.1, seed=15); t.cyl(-8, 2, 6.6, 8.8, mat='dark'); [t.cyl(x, x + 1.7, 9.1, mat='tan', under=.4) for x in np.arange(8, 38, 3.6)]; t.cyl(47, 56, 9.6, mat='dark'); t.cyl(78, 88, 8.4, 12.4, mat='dark'); t.cyl(87, 89, 12.8, mat='dark')
    g.rod([(34, -52), (29, -26), (26, -1)], [2.2, 2., 1.9], 'dark'); g.rod([(36, -52), (38, -34), (39, -20)], [2.2, 2.6, 2.6], 'steel'); g.rod([(28, -18), (55, -18)], 1.2, 'dark'); [g.plate(rect(x - 5, -2, x + 5, .6), 'dark', bev=.7, round=.7) for x in (26, 59)]; h = g.sub(18, -50, -.12); h.plate(rect(-9, -8, 7, 5), 'poly', bev=1.2, round=1.4); h.slot(rect(-7, -6, 4.6, 2.4), (.05, .16, .10), 1.); h.line([(-6, -3.6), (0, -3.6)], (.40, .95, .55), .5, .9); h.line([(-6, -1.6), (3.4, -1.6)], (.40, .95, .55), .5, .7); h.line([(-6, .4), (-2, .4)], (.40, .95, .55), .5, .7); g.rod([(24, -48), (29, -47)], 1.4, 'dark')

# ================= 防空炮：底座 aaN_b 不转，炮身 aaN 原点是转轴 =================
AAY = dict(aa1=-52, aa2=-47, aa3=-62)
def aa1_b(g): h = g.sub(0, 0, -1.5708); h.cyl(3, 44, 15, 7, mat='field', rust=.12, wear=1.1, seed=2); h.cyl(0, 5, 20, 17, mat='field', rust=.2); h.cyl(43, 48, 8.6, mat='steel'); [g.dots([(x, -2.6)], 1.2) for x in (-16, -8, 0, 8, 16)]; g.plate([(-8, -58), (8, -58), (9, -44), (-9, -44)], 'field', bev=1., round=1.); [g.plate([(x - 1, -30), (x + 1, -30), (x * 1.5 + 1.6, -4), (x * 1.5 - 1.6, -4)], 'field', bev=.6) for x in (-7, 7)]
@gun
def aa1(g): # 大号水冷机关炮
    g.cyl(60, 78, 3., mat='steel'); g.cyl(76, 82, 4.4, 5., mat='blue'); g.cyl(4, 62, 9.4, mat='field', wear=1.2, seed=3); [g.cyl(x, x + 2.4, 9.9, mat='brass') for x in (4, 31, 59.6)]; g.cyl(16, 20, 2., y=-11, mat='brass'); g.plate([(-34, -11), (5, -11), (5, 8), (-34, 7)], 'blue', bev=1.2, round=.8, seed=6); g.plate([(-31, -13.4), (-3, -13.4), (0, -11), (-33, -11)], 'brass', bev=.8, round=.6); g.line([(-32, -1.6), (3, -1.6)], (.04, .04, .05), .4, .7); g.dots([(-31, -8), (-20, -8), (-9, -8), (-31, 4), (-9, 4)], .9); g.belt([(-6, -8), (-9, 3), (-9.6, 12), (-13, 21)], 13, 12, 1.5); g.rod([(-34, -8), (-41, -9), (-43, -2), (-41, 5), (-34, 4)], [1.4, 1.7, 2.1, 1.7, 1.4], 'walnut')
    r = g.sub(30, -22); [r.rod([(9.4 * math.cos(t), 9.4 * math.sin(t)) for t in np.linspace(q, q + .9, 5)], 1.15, 'blue', under=.1) for q in np.arange(0, 6.28, .7854)]; [r.rod([(4.6 * math.cos(t), 4.6 * math.sin(t)) for t in np.linspace(q, q + 1.7, 5)], .8, 'blue', under=.1) for q in np.arange(0, 6.28, 1.5708)]; [r.rod([(0, 0), (9.4 * math.cos(q), 9.4 * math.sin(q))], .75, 'blue', under=.1) for q in np.arange(.4, 6.28, 1.5708)]; g.rod([(30, -13), (30, -8)], 2.6, 'blue'); g.cyl(26, 34, 2., y=-10.4, mat='blue'); g.rod([(-14, -11), (-14, -23)], 1.5, 'blue')
def aa2_b(g):
    for x, t in ((38, 1.), (-38, 1.), (12, .7)): g.sub(0, 0, tone=t).rod([(0, -9), (x * .6, -7), (x, -2)], [3.4, 2.8, 2.2], 'field'); g.sub(0, 0, tone=t).plate(rect(x - 5, -2.4, x + 5, .4), 'field', bev=.8, round=.8)
    g.plate(rect(-44, -5, -20, -1.6), 'steel', bev=.6, round=.5); h = g.sub(0, 0, -1.5708); h.cyl(5, 12, 19, 15, mat='field', wear=1.2, seed=4); h.cyl(11, 15, 17, mat='steel'); g.plate([(-15, -46), (4, -52), (12, -46), (15, -14), (-17, -14)], 'field', bev=1.3, round=1.2, rust=.08, seed=5); g.rod([(-12, -36), (-28, -37)], 2., 'field'); [g.rod([(-28 + 6.6 * math.cos(t), -37 + 6.6 * math.sin(t)) for t in np.linspace(q, q + 1.7, 6)], 1., 'steel', under=.2) for q in np.arange(0, 6.28, 1.5708)]; [g.rod([(-28, -37), (-28 + 6.4 * math.cos(q), -37 + 6.4 * math.sin(q))], .6, 'steel', under=.1) for q in (.5, 2.6, 4.7)]; g.ball(-28, -37, 1.8, mat='steel')
    g.rod([(-15, -10), (-40, -9), (-56, -11)], [2.2, 2., 2.], 'field'); g.plate([(-70, -16), (-44, -15), (-44, -11), (-70, -11.6)], 'walnut', bev=1., round=1.2, seed=8); g.plate([(-75, -34), (-71, -34), (-69, -13), (-73, -13)], 'walnut', bev=.8, round=1., seed=9)
@gun
def aa2(g): # 四联：上两根下两根，前头挡一块钢板
    for y, t in ((-17, .72), (3, .72), (-10, 1.), (10, 1.)):
        h = g.sub(0, y, tone=t); h.cyl(8, 74, 1.9, 1.6, mat='blue'); h.cyl(72, 80, 1.8, 3.3, mat='blue'); h.cyl(14, 36, 2.9, mat='blue'); h.slots(17, 33, 5, 1.6, 0, 1.6); h.plate(rect(-24, -3.6, 14, 3.8), 'blue', bev=1., round=.8, seed=int(y + 20)); h.dots([(-20, 0), (8, 0)], .8)
    for y in (-10, 10): g.plate([(-6, y - 1), (4, y - 1), (6, y + 10), (-3, y + 11)] if y > 0 else [(-6, y + 1), (4, y + 1), (3, y - 11), (-7, y - 10)], 'dark', bev=.9, round=.8, seed=int(y))
    g.plate([(16, -28), (20, -29), (24, -8), (24, 10), (20, 24), (16, 23)], 'field', bev=1., round=.6, rust=.1, seed=3); g.plate([(-3, -23), (8, -23), (8, -16), (-3, -16)], 'field', bev=.8, round=.7); r = g.sub(12, -33); [r.rod([(5.4 * math.cos(t), 5.4 * math.sin(t)) for t in np.linspace(q, q + 1.3, 5)], .5, 'steel', under=.1) for q in np.arange(0, 6.28, 1.2566)]; r.rod([(-5, 0), (5, 0)], .4, 'steel', under=.1); r.rod([(0, -5), (-3, 10)], .7, 'steel', under=.1)
def aa3_b(g):
    g.plate([(-30, -19), (-21, -25), (31, -25), (24, -19)], ((.60, .62, .62), .15, 8, (.42, .39, .35), .5, 0), bev=.4, wear=1.2, seed=3); g.plate([(24, -20), (31, -25), (34, -5), (27, 0)], ((.33, .345, .35), .1, 8, (.3, .28, .25), .5, 0), bev=.3, seed=4); g.plate([(-30, -20), (24, -20), (27, 0), (-33, 0)], 'grey', bev=1.6, round=1., wear=1.4, rust=.1, seed=2); g.line([(-28, -11), (24, -11)], (.26, .27, .28), .5, .7); [g.plate(rect(x, -17, x + 11, -5), 'grey', bev=.7, round=.8, seed=x) for x in (-26, -11, 6)]; h = g.sub(-2, 0, -1.5708); h.cyl(19, 27, 21, 19, mat='steel', wear=.7); [g.plate([(x, -20), (x + 4, -20), (x + 1, -15), (x - 3, -15)], 'yellow', bev=.2, under=.1) for x in range(-26, 20, 8)]
    g.plate([(-20, -72), (-6, -76), (9, -70), (12, -26), (-22, -26)], 'grey', bev=1.6, round=1.4, wear=1.2, rust=.06, seed=6); g.plate(rect(-16, -58, -5, -34), 'grey', bev=.7, round=.8, seed=7); g.dots([(-14.4, -56), (-6.6, -56), (-14.4, -36), (-6.6, -36)], .8)
    t = g.sub(-6, -76, -1.5708); t.cyl(-2, 6, 13, mat='dark'); dm = ((.68, .69, .67), .16, 7, (.62, .58, .50), .4, 0); g.plate([(-18.4, -80)] + [(-6 - 12.4 * math.cos(q), -97 - 13.4 * math.sin(q)) for q in np.linspace(0, math.pi, 34)] + [(6.4, -80)], dm, bev=.01, puff=1., wear=1.); g.line([(-18, -96.6), (6, -96.6)], (.45, .45, .44), .4, .7); g.glow(-6, -89, 1.2, (1., .32, .16))
@gun
def aa3(g): # 雷达自己找的近防炮：六管
    g.cyl(-12, 10, 12.4, mat='dark', wear=1.1); [g.cyl(x, x + 1.8, 12.9, mat='steel', wear=.5) for x in (-9, 0, 7)]
    for y, t in ((-6.2, .62), (6.2, .62), (-3.6, .85), (3.6, .85), (-1., 1.), (1.4, 1.)): g.sub(0, 0, tone=t).cyl(8, 74, 1.5, y=y, mat='steel')
    [g.cyl(x - 1.4, x + 1.4, r, mat='dark') for x, r in ((22, 8.8), (46, 8.2), (70, 8.))]; g.cyl(8, 16, 10.4, 9., mat='dark')
def aa3_box(g): # 操作的箱子：掀开的屏幕
    g.plate(rect(-14, -24, 14, 0), 'olive', bev=1.4, round=1.6, seed=4); g.plate(rect(-14.6, -26, 14.6, -21.6), 'olive', bev=.9, round=1., seed=5); h = g.sub(9, -26, .16); h.plate(rect(-1, -21, 3, 0), 'poly', bev=.9, round=.8); h.plate(rect(-3, -20, -.8, -1.6), ((.07, .20, .13), .3, 9, (.1, .3, .2), 0, 0), bev=.4); h.glow(-2, -13, 1., (.45, 1., .6)); g.plate([(-13, -28), (7, -28), (8, -26), (-13.6, -26)], 'poly', bev=.6, round=.5)

# ================= 头盔：在头的坐标里画，near 耳朵之后再盖上来 =================
def helmet(cv, HM, hr, hs, era, worn=True):
    """hr 头朝哪；era 1 盘子盔 2 钢盔 3 现代。压到眉毛上头，近的那只耳朵之后再盖上来，盔上给它开个口"""
    g = G(cv, HM((.6, -9.6)), hr - .06, hs * 1.22)
    def notch(): # 耳朵伸出来的口子；搁在地上的时候看不见里头
        if not worn: return
        e = G(cv, HM((-5.4, -8.2)), hr - .35, hs); t = np.linspace(0, 2 * math.pi, 26)[:-1]; e.plate([(7.4 * math.cos(q), -1.4 + 6.4 * math.sin(q)) for q in t], ((.20, .17, .13), .1, 6, (.3, .27, .22), .3, 0), bev=.6, under=.3); e.slot([(6.3 * math.cos(q), -1.2 + 5.4 * math.sin(q)) for q in t], (.035, .03, .03), .92)
    if era == 1: # 浅碗、一圈宽边
        IR = ((.345, .375, .385), .55, 11, (.60, .60, .56), .8, 0); g.plate([(-15.4, 1), (-14.6, -4.6), (-11, -9), (-4.6, -11.6), (2.4, -11.6), (8.4, -9), (11.8, -4.4), (12.4, 1)], IR, bev=.01, round=3., puff=.8, wear=.7, rust=.05, seed=4); g.plate([(-22, 3.4), (-17.4, -.4), (-10, -2.2), (0, -3), (9, -2.4), (15.4, -.6), (20, 3.2), (15, 3.5), (8, 2.4), (0, 2), (-10, 2.6), (-17, 3.7)], IR, bev=1.1, round=1.4, wear=1.3, seed=5, under=.75); g.line([(-21.4, 3.2), (-16.6, 3.3), (-10, 2.3), (0, 1.7), (8, 2.1), (14.6, 3.1), (19.4, 3)], (.66, .66, .62), .34, .6); notch()
    elif era == 2: # 深钢盔，套网，插了几片叶子
        g.plate([(-14.6, 6.6), (-15, -1), (-12, -7.4), (-5.6, -11.4), (2.6, -11.8), (9.4, -8.8), (13.4, -3.2), (17.4, 1.4), (17, 3), (11, 2), (2, 2.4), (-5, 4.4), (-9, 7.4), (-13.6, 8)], 'helm', bev=.8, round=2.2, puff=.8, wear=.6, seed=8)
        for a, b in ((-13, -7), (-9.6, -4.4), (-6, -1), (-2, 2.6), (2, 6), (6, 9.4), (10, 12.6)): g.line([(a, 3.4 if a < -4 else 1.6), (a * .8 + .4, -4.6), (a * .42 + 1, -11.2)], (.17, .175, .11), .32, .62); g.line([(b, 3 if b < -4 else 1.6), (b * .75 - .8, -4.6), (b * .4 - 2.6, -11)], (.17, .175, .11), .32, .62)
        g.plate([(-14.6, 1.4), (-6, -1.2), (3, -2), (13.6, -1.4), (14.8, .6), (3, .2), (-6, 1.4), (-14.4, 4)], 'web', bev=.5, round=.6)
        for x, y, a in ((-2.6, -.6, .2), (6.6, -1, -.45), (10, -.8, .35)): g.sub(x, y, -1.57 + a).plate([(0, -1.1), (3.6, -1.7), (7, 0), (3.6, 1.7), (0, 1.1)], ((.27, .37, .15), .08, 5, (.4, .45, .2), .3, 0), bev=.4, round=.9, seed=int(x + 9))
        notch()
    else: # 高切口的轻盔：侧轨、夜视仪翻在额头上
        g.plate([(-15, 6), (-15.4, -1.4), (-12, -8), (-5.4, -11.8), (3, -12), (9.8, -9), (13.8, -3.6), (14.8, 1.2), (13.6, 2.6), (5, 1.2), (1, -2), (-6.4, -2.4), (-9, 2.4), (-10.6, 7.4), (-13.6, 7.8)], 'helm3', bev=.9, round=1.8, puff=.75, wear=.6, seed=9)
        g.plate([(-12.4, -5.2), (.6, -5.8), (5.4, -2.6), (4, -1), (0, -3.6), (-12, -3)], 'poly', bev=.5, round=.7); g.plate([(-9, -10.6), (-2, -12.4), (-1.6, -10), (-8, -8.2)], 'poly', bev=.5, round=.6); g.plate([(9.2, -9.8), (13, -6), (14.6, -1.6), (12, -.8), (8.4, -7)], 'dark', bev=.7, round=.7)
        for y, t in ((-1.6, .75), (0, 1.)): h = g.sub(11.4, -8.2 + y * -.4, -1.25, tone=t); h.cyl(0, 5.2, 1.9, 2.3, y=y * 1., mat='dark'); h.cyl(4.6, 5.8, 2.5, y=y * 1., mat='steel', wear=.4)

def board(out, names, S=6, cols=3, box=(-62, -36, 112, 34)):
    from PIL import Image; W, H = int((box[2] - box[0]) * S), int((box[3] - box[1]) * S); im = Image.new('RGB', (W * cols, H * -(-len(names) // cols)), (120, 124, 132))
    for i, n in enumerate(names): cv = Canvas(box, S, 2); GUNS[n](G(cv, (0, 0))); a = cv.image(); im.paste(a, (i % cols * W, i // cols * H), a)
    im.save(out, quality=92); print(im.size)
if __name__ == '__main__': board(sys.argv[1], sys.argv[2].split(','), float(sys.argv[3]) if len(sys.argv) > 3 else 6)
