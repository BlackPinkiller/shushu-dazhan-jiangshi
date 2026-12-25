"""Boss：python boss.py 出 art/boss.webp、boss.json；python boss.py 看.png 拼一张站着的看看。
屠夫、铁甲巨尸、巢母都是十块骨头，跟巨尸（elite.py 的 GP）一样的摆法：屠夫整个重画，后两个是巨尸换装；秃鹫王是秃鹫放大了重画，六格扇翅膀。朝向、关节跟 elite.py 一样，存的时候朝左。"""
import sys, os, json, time
from multiprocessing import Pool
import elite as E
from elite import *
import birds
LEA = ((.30, .20, .145), .16, 7, (.46, .33, .24), .8, 0); IRON = ((.235, .235, .24), .45, 14, (.50, .46, .42), 1.3, 0)
# ---- 屠夫：跟巨尸同一副骨头，一整个人，皮肉、围裙、铁面罩、砍刀 ----
BG = [('ua1', (18, -148, 15), (34, -130, 14), (48, -116, 11)), ('fa1', (48, -116, 11), (62, -104, 11), (78, -96, 7)), ('th1', (2, -88, 20), (-8, -68, 18), (-14, -47, 13)), ('sh1', (-14, -47, 13), (-22, -30, 13), (-28, -12, 9)),
      ('th0', (4, -88, 22), (14, -68, 20), (18, -47, 14)), ('sh0', (18, -47, 14), (17, -30, 14), (14, -12, 10)), ('body', (2, -86, 27), (16, -106, 35), (14, -132, 32), (10, -152, 22)), ('ua0', (0, -148, 18), (16, -132, 17), (32, -118, 12)), ('fa0', (32, -118, 12), (50, -112, 13), (70, -109, 8)), ('head', (22, -162, 13), (30, -174, 14))]
SKIN_, PANT = (.50, .43, .375), (.155, .150, .145)
def flesh(cv, P, col, sd, tone=1., vein=0, sore=0, sh=.7, mus=()):
    """一块肉：鼓起来的面上再加几条筋肉的鼓包，皮色深浅不匀，爬着筋，烂了几处"""
    k = cv.crop([P], 5); m = k.mask(P); r = np.random.default_rng(sd); nz = lambda f, i: k.noise(f, sd * 7 + i); z = k.dome(m) * sh + .30 * nz(5, 1) * m + .09 * nz(1.7, 2)
    for x, y, a, b_, ro, h in mus: z = z + h * k.blob(x, y, a, b_, ro, 2.6)
    L = k.light(k.normal(z.astype(np.float32), .55), 1.05, 1., .9); C = A(col, np.float32) * (1 + .13 * nz(8, 3) + .07 * nz(2.2, 4) + .05 * nz(.8, 5))[..., None]
    if vein or sore: q = np.clip(nz(6, 6) * .5 + nz(2.4, 7) * .25 - .10, 0, 1)[..., None]; C = C * (1 - q * A([.10, .34, .34])); q = np.clip(nz(9, 8) * .7 - .35, 0, 1)[..., None]; C = C * (1 - q * A([.32, .22, .26]))
    k.under(m, 0, 1.2, 1.5, .55); k.over(np.clip(C * L * tone, 0, 1).astype(np.float32), m); ys, xs = np.nonzero(m > .9); pick = lambda: (lambda i: (k.x0 + xs[i] / k.S, k.y0 + ys[i] / k.S))(r.integers(len(ys)))
    for _ in range(vein): x, y = pick(); a = r.uniform(0, TAU); l = r.uniform(7, 16); W = [(x, y)] + [(x + l * t * math.cos(a) + r.normal(0, 1.4), y + l * t * math.sin(a) + r.normal(0, 1.4)) for t in (.35, .7, 1.)]; keep(k, m, [W], A([.30, .20, .24]) * tone, .55, .12, .42)
    for _ in range(sore):
        x, y = pick(); q = r.uniform(2.2, 5.); w = np.clip((k.blob(x, y, q * 1.5, q, r.uniform(0, 3), 2) - .42 + .20 * nz(1.3, 9)) * 5, 0, 1) * m; e = np.clip((k.blob(x, y, q * 2.1, q * 1.5, 0, 2) - .3 + .2 * nz(1.6, 10)) * 2, 0, 1) * m; k.over(k.ones() * A([.24, .10, .09], np.float32) * tone, e * .5); k.over((A([.17, .035, .03], np.float32) * (1 + .5 * nz(.9, 11))[..., None]).clip(0, 1) * tone * (.6 + .5 * L), w)
    return k, m
def keep(k, m, pts, col, w0, w1, al): a, c = k.a.copy(), k.rgb.copy(); k.strands(pts, col, w0, w1, al); q = m[..., None]; k.rgb[:] = c * (1 - q) + k.rgb * q; k.a[:] = np.maximum(a, k.a * m)
def blood(cv, L, sd, al=.8):
    """血：边是碎的，中间干成黑的，往下淌几道"""
    r = np.random.default_rng(sd); a0 = cv.a.copy()
    for x, y, q in L:
        n1, n2, n3 = cv.noise(2.6, sd), cv.noise(.9, sd + 1), cv.noise(5, sd + 2); d = cv.blob(x, y, q, q * .8, r.uniform(-.5, .5), 2.); w = np.clip((d - .40 + .20 * n1 + .10 * n2) * 4, 0, 1); dots = np.clip((cv.blob(x, y, q * 2.2, q * 1.8, 0, 2) * .8 + .33 * cv.noise(.8, sd + 3) - .95) * 6, 0, 1); w = np.maximum(w, dots)
        for _ in range(int(q * .55)): x_ = x + r.normal(0, q * .45); l = q * r.uniform(.8, 2.4); w = np.maximum(w, np.clip((.75 - np.abs(cv.X - x_ - .3 * n3)) * 2, 0, 1) * (cv.Y > y - q * .2) * np.clip((y + l - cv.Y) * .8, 0, 1))
        cv.over((A([.19, .028, .022], np.float32) * (1 + .35 * n3 + .2 * n2)[..., None]).clip(.01, 1).astype(np.float32), w * al * (a0 > .5) * a0)
    cv.a[:] = np.where(a0 > .01, np.maximum(cv.a * 0 + a0, a0), 0)
def stitch(cv, P, sd=1): q = spline(P, 6); cv.strands([P], (.16, .05, .05), .8, .6, .8); d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; cv.strands([[p + A([-t[1], t[0]]) * 2.1, p - A([-t[1], t[0]]) * 2.1] for p, t in list(zip(q, d))[2:-1:3]], (.10, .085, .08), .5, .4, .95)
def butch(q):
    n = q; S = 3.4; w, h = 270, 280; box = (-w / 2, -(h - 34)); g_ = next(g for g in BG if g[0] == n); P = g_[1:]; T_ = tube([[*p] for p in P]); cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S * UP, 3); far = n[-1] == '1'; t = .60 if far else 1.; g = G(cv, (0, 0), 0, 2.4, t); at = lambda x, y, a=0., k=2.4: G(cv, (x, y), a, k, t); sd = [b[0] for b in BG].index(n) + 3
    def hand_(x, y, a, grip): # 手：掌一块，四根粗指头弯过来
        c_, s_ = math.cos(a), math.sin(a); X = lambda u, v: (x + u * c_ - v * s_, y + u * s_ + v * c_); flesh(cv, tube([[*X(-4, 0), 7], [*X(3, 0), 8.6], [*X(9, 0), 7.6]]), SKIN_, 31, t * .95, 2, 1)
        for i in range(4): u = 11.5 - 4.4 * i; flesh(cv, tube([[*X(u, -6.5), 2.9], [*X(u + .8, 0), 3.1], [*X(u - .2, 6.6 if grip else 9.5), 2.5]]), SKIN_, 40 + i, t, 0, 0, .8)
    if n == 'body':
        flesh(cv, T_, SKIN_, sd, t, 16, 5, .62, [(0, -140, 15, 11, .3, 3.), (22, -136, 12, 10, -.2, 2.4), (14, -104, 24, 18, 0, 2.)]); [cv.strands([[(x, y), (x + 12, y + 4), (x + 25, y + 2)]], (.24, .17, .16), .9, .3, .5) for x, y in ((-14, -118), (-16, -110))]
        stitch(cv, [(-10, -150), (-14, -136), (-12, -122)]); [g_ for g_ in ()]
        g.rod([(-3.5, -69.), (3, -61.5), (9.6, -56.5)], .95, LEA) if 0 else None; b = at(0, 0); b.rod([(-7.5, -61), (-2, -64), (3.6, -64.6)], 1.25, LEA); b.rod([(-10.8, -41.5), (-5, -39.6), (2, -39)], 1.1, LEA)
        ap = [(3, -65.5), (11.8, -64), (16.6, -56), (20.6, -46), (21.4, -36), (20., -27), (18.6, -19), (13, -17), (6, -16.4), (-1.4, -18), (-3.4, -27), (-3.2, -38), (.4, -50)]; b.plate(ap, LEA, bev=.9, puff=.42, round=1.6, wear=1.2, seed=31, rust=.15)
        for a0, a1 in (((4, -60), (6, -48)), ((14, -58), (16, -50)), ((2, -30), (5, -20)), ((11, -31), (13, -19)), ((17, -36), (16.6, -24))): b.line([a0, ((a0[0] + a1[0]) / 2 + .9, (a0[1] + a1[1]) / 2), a1], (.10, .065, .05), .5, .42)
        b.rod([(-3.2, -38.6), (8, -36.6), (21.2, -38.4)], 1.15, 'dark'); b.disc(9.5, -36.8, 2., 1.8, mat='steel', bev=.5); blood(cv, [(20, -128, 11), (40, -96, 13), (12, -62, 14), (34, -58, 8), (-12, -128, 6)], 9)
        for x, y, l in ((2.5, -36.6, 5), (6, -36.2, 6.5), (14.4, -36.4, 5.5), (17.8, -37, 6.5)): b.rod([(x, y), (x + .2, y + l), (x + 1.3, y + l + 1.7), (x + 2.6, y + l + .4)], .36, 'steel')
        for x, y, q in ((-8, -146, 6), (2, -160, 5)): pass
    elif n[:2] == 'ua': x0, y0 = P[0][:2]; x1, y1 = P[2][:2]; mx, my = P[1][:2]; flesh(cv, T_, SKIN_, sd, t, 9, 3, .7, [(x0 + 2, y0 + 3, 12, 11, .7, 3.2), (mx + 1, my + 5, 13, 7, .7, 3.)]); stitch(cv, [(mx - 9, my - 7), (mx + 1, my + 1), (mx + 5, my + 10)]) if not far else None; blood(cv, [(mx + 6, my + 2, 5)], 12)
    elif n[:2] == 'fa':
        x1, y1 = P[2][:2]; a = math.atan2(P[2][1] - P[0][1], P[2][0] - P[0][0]); flesh(cv, T_, SKIN_, sd, t, 8, 2, .7, [(P[1][0] - 4, P[1][1] - 3, 13, 6, a, 2.6)])
        if not far: # 砍刀竖在手里，刀刃朝前
            K = at(x1 + 8, y1 + 1, -1.30, 2.9); K.cyl(-8, 5.4, 1.25, 1.1, mat='walnut', wear=1.3); K.plate([(5, -3.4), (7.2, -5), (28.5, -6), (31, -4.6), (31.4, 6.2), (29, 7.4), (7, 5.6), (5, 3)], IRON, bev=.9, round=.8, wear=1.8, rust=.6, seed=41); K.plate([(7.2, 4.4), (28.6, 5.9), (30.6, 8.2), (20, 8.8), (7.4, 7)], 'steel', bev=1.6, wear=1.5, seed=42); K.slot([(27.4 + 1.2 * math.cos(q), -2.6 + 1.2 * math.sin(q)) for q in np.linspace(0, TAU, 16)], (.02, .02, .02), .95); c2 = cv.crop([K.Q([(5, -6), (31, 9)])], 4); blood(c2, [(x1 + 40, y1 - 52, 9), (x1 + 30, y1 - 24, 6)], 15, .85)
        W = at(P[1][0] + 6, P[1][1] + 1, a, 2.4); W.plate([(-3.6, -5.4), (4.6, -4.4), (4.4, 4.4), (-3.8, 5.6)], LEA, bev=.6, puff=.4, round=.6, wear=1.4, seed=21); [W.line([(x, -4.6), (x, 4.6)], (.10, .07, .05), .3, .7) for x in (-2., 2.6)]; W.dots([(.4, -3), (.4, 0), (.4, 3)], .42); hand_(x1 + 3, y1 + .5, a, not far)
        if far: chain(g, [(x1 + 8, y1 + 6), (x1 + 10, y1 + 16), (x1 + 9, y1 + 28)]) if 0 else None; H = at(x1 + 9, y1 + 4, 0, 2.4); H.rod([(0, 0), (0, 9), (2.6, 12.4), (6, 10.4), (6.2, 7.6)], .75, 'steel')
        blood(cv, [(x1 + 2, y1, 7)], 17, .7)
    elif n[:2] == 'th': flesh(cv, T_, PANT, sd, t, 0, 0, .62); mx, my = P[1][:2]; [cv.strands([[(mx + x, my + y), (mx + x + 7, my + y + 3), (mx + x + 15, my + y + 1)]], (.05, .045, .045), .9, .3, .6) for x, y in ((-14, -12), (-12, 4), (-4, 11), (0, -6))]; blood(cv, [(mx + 6, my, 7)], 21, .55)
    elif n[:2] == 'sh':
        flesh(cv, T_, PANT, sd, t, 0, 0, .62); x, y = P[2][:2]; mx, my = P[1][:2]; [cv.strands([[(mx + a, my + b_), (mx + a + 6, my + b_ + 3), (mx + a + 14, my + b_ + 1)]], (.05, .045, .045), .9, .3, .6) for a, b_ in ((-9, -8), (-10, 2), (-8, 8))]
        B = at(x, y, 0, 2.4); BOOT = ((.13, .10, .085), .2, 8, (.36, .29, .23), 1.3, 0); B.plate([(-4.8, -5.6), (4.6, -5.8), (5., -1.2), (9.6, .8), (12.4, 3.4), (12.6, 5.), (-5.2, 5.), (-5.6, 1)], BOOT, bev=1., puff=.5, round=1.4, wear=1.3, seed=61); B.plate([(-5.6, 4.2), (12.8, 4.2), (12.6, 5.7), (-5.4, 5.7)], ((.05, .045, .04), .1, 5, (.2, .18, .16), .8, 0), bev=.4); [B.line([(1.2, v), (5.4, v + .8)], (.42, .36, .28), .4, .8) for v in (-4, -2.6, -1.2)]; B.rod([(-5, -5.2), (0, -4.6), (4.8, -5.4)], .8, LEA)
    else: # 头：秃的，脖子粗，铁面罩拿皮带扣着
        flesh(cv, tube([[14, -156, 14], [22, -160, 13], [28, -166, 12]]), SKIN_, 7, .9, 5, 1); flesh(cv, [(30 + 17 * math.cos(a) * (1 + .06 * math.cos(2 * a)), -176 + 18 * math.sin(a)) for a in np.linspace(0, TAU, 40)[:-1]], SKIN_, 8, 1., 8, 2, .75, [(26, -188, 10, 6, -.4, 2.)]); flesh(cv, tube([[15.5, -178, 3.2], [15, -174, 3.6], [16.6, -170, 2.6]]), A(SKIN_) * .9, 9, .95)
        F = at(33, -175, .06, 2.5); F.rod([(-7.2, -.6), (-2, -2.6), (3, -3)], .7, LEA); F.rod([(-6.4, 3.8), (-1, 4.2), (3, 3.6)], .6, LEA); F.plate([(-2, -5.4), (2, -6.8), (5.6, -5), (6.8, -.6), (6.4, 4.4), (4.4, 8), (1, 8.6), (-1.6, 6), (-2.6, .4)], IRON, bev=1., puff=.5, round=1.3, wear=1.8, rust=.45, seed=5); F.slot([(1.2, -2.3), (5.6, -1.7), (5.7, -.1), (1.4, -.5)], (.03, .015, .015), .97); F.glow(4., -1.1, .55, (1., .42, .16)); [F.slot([(x - .28, 2.6), (x + .28, 2.6), (x + .26, 6.6 - .5 * i), (x - .26, 6.6 - .5 * i)], (.03, .02, .02), .95) for i, x in enumerate((1.4, 2.8, 4.2, 5.5))]; F.dots([(-1, -3.8), (4.6, -4.6), (-.6, 5.6), (-1.6, 1)], .42); blood(cv, [(40, -160, 7), (24, -186, 5)], 25)
        P = [(16, -160), (30, -180)]
    a = np.asarray(cv.image(), np.float32) / 255; hh, ww = a.shape[0] // UP * UP, a.shape[1] // UP * UP; a = a[:hh, :ww]; a[..., :3] *= a[..., 3:]; a = a.reshape(hh // UP, UP, ww // UP, UP, 4).mean((1, 3)); pv, nx = P[0][:2], P[-1][:2]
    return pack_('butch', n, a, S, box, pv, nx)
def pack_(kind, n, a, S, box, pv, nx):
    ys, xs = np.nonzero(a[..., 3] > .03); r = (max(0, ys.min() - 2), ys.max() + 3, max(0, xs.min() - 2), xs.max() + 3); a = a[r[0]:r[1], r[2]:r[3]]; X0, Y0 = box[0] + r[2] / S, box[1] + r[0] / S; hh, ww = a.shape[:2]; cx, cy = X0 + ww / 2 / S, Y0 + hh / 2 / S
    return kind, n, (a[:, ::-1] * 255 + .5).astype(np.uint8), dict(c=[round(-(cx - pv[0]), 2), round(-(cy - pv[1]), 2)], j=[round(-(nx[0] - pv[0]), 2), round(-(nx[1] - pv[1]), 2)], p=[-pv[0], -pv[1]], w=round(ww / S, 2), h=round(hh / S, 2))
# ---- 巨尸那套骨头换装 ----
TIN = ((.36, .37, .37), .3, 10, (.52, .42, .34), 1.2, 0); DOOR = ((.30, .39, .42), .22, 12, (.52, .55, .55), 1.3, 0); SIGN = ((.60, .47, .13), .22, 9, (.5, .42, .34), 1.2, 0); REDP = ((.45, .15, .12), .25, 10, (.5, .4, .34), 1.2, 0)
def riv(g, x0, y0, x1, y1, n=4): g.dots([(x0 + (x1 - x0) * i / (n - 1), y0 + (y1 - y0) * i / (n - 1)) for i in range(n)], .9)
def corr(g, x0, y0, x1, y1, sd, m=TIN): g.plate(rect(x0, y0, x1, y1, 1.5), m, bev=1., round=1.2, wear=1.4, rust=.75, seed=sd); [g.line([(x, y0 + 1), (x, y1 - 1)], (.10, .09, .09), .8, .5) for x in np.arange(x0 + 3, x1 - 1, 3.6)]
def chain(g, P): q = tube([[*p, 1.] for p in P]); g.rod(P, 1.25, 'dark'); [g.disc(*p, 1.9, 1.3, mat='steel', bev=.5) for p in spline(P, 5)[::2]]
def iron(n, g):
    if n in ('ua0', 'ua1'): x, y = ((30, -141) if n == 'ua0' else (42, -134)); h = g.sub(x, y, .42); corr(h, -16, -13, 15, 12, 50 + (n == 'ua1')); riv(h, -13, -10, 12, -10, 5); h2 = g.sub(x - 15, y - 9, .5); h2.disc(0, 0, 15, 13, mat=REDP if n == 'ua0' else SIGN, bev=1.4, wear=1.6, rust=.5, seed=52); h2.disc(0, 0, 9.5, 8, mat=((.62, .60, .54), .2, 5, (.5, .4, .3), 1.1, 0), bev=.5, wear=1.5, rust=.4)
    if n in ('fa0', 'fa1'): P = ((66, -114), .55) if n == 'fa0' else ((72, -92), 1.); h = g.sub(*P[0], P[1]); corr(h, -17, -11, 13, 11, 60); chain(h, [(-12, -11), (-10, 0), (-12, 11)]); chain(h, [(8, -11), (10, 0), (8, 11)])
    if n in ('th0', 'th1'): h = g.sub(*((17, -68) if n == 'th0' else (-17, -66)), .5 if n == 'th0' else -.5); h.plate([(-13, -17), (12, -18), (15, 0), (12, 18), (-11, 18), (-15, 2)], DOOR, bev=1.6, round=2., wear=1.6, rust=.6, seed=70); h.slot([(-9, -13), (8, -14), (10, -3), (-11, -2)], (.04, .035, .035), .9); riv(h, -10, 13, 9, 13)
    if n in ('sh0', 'sh1'): h = g.sub(*((23, -27) if n == 'sh0' else (-37, -27)), 0. if n == 'sh0' else .5); corr(h, -13, -17, 13, 15, 80); chain(h, [(-13, 8), (0, 11), (13, 8)])
    if n == 'body': # 胸口一块车头盖，肚子上井盖，背后焊两根钢轨
        for d in (0, 11): g.rod([(-26 + d, -164), (-24 + d, -120), (-22 + d, -82)], 2.6, 'dark')
        h = g.sub(28, -134, .10); h.plate([(-22, -26), (20, -28), (25, -8), (22, 22), (-20, 24), (-25, 0)], ((.33, .345, .29), .22, 10, (.52, .46, .38), 1.3, 0), bev=2., round=3., wear=1.6, rust=.6, seed=90); [h.slot([(-15, y), (14, y - 1), (14, y + 2.4), (-15, y + 3.4)], (.03, .03, .03), .92) for y in (-15, -8, -1)]; riv(h, -18, 18, 17, 17, 6); riv(h, -17, -22, 15, -24, 6); [h.disc(x, 9, 4.6, mat=((.62, .60, .52), .6, 16, (.6, .5, .4), .8, 0), bev=.8, wear=1.3) for x in (-13, 13)]
        h = g.sub(14, -92, .05); h.disc(0, 0, 21, 19, mat=IRON, bev=1.8, wear=1.7, rust=.5, seed=91); [h.line([(14 * math.cos(a), 13 * math.sin(a)), (6 * math.cos(a), 5.4 * math.sin(a))], (.08, .08, .08), 1.5, .8) for a in np.arange(0, TAU, TAU / 10)]; h.disc(0, 0, 4, mat='steel', bev=.8); chain(g, [(-22, -112), (4, -104), (40, -110)])
    if n == 'head': # 焊死的铁笼子
        g.plate([(24, -184), (40, -193), (60, -190), (68, -180), (66, -173), (26, -172)], IRON, bev=1.6, puff=.25, round=3, wear=1.7, rust=.5, seed=95); g.rod([(26, -172), (48, -171), (70, -172)], 2., 'dark'); [g.rod([(x, -172), (x + 2.4, -160), (x - 1, -147)], 1.5, 'dark') for x in (40, 49, 58, 66)]; g.rod([(30, -148), (48, -145), (66, -148)], 1.8, 'dark'); g.glow(56, -176, 1.5, (1., .4, .14)); g.slot([(48, -180), (64, -178), (64, -175), (48, -176)], (.03, .02, .02), .9); g.glow(58, -177.4, 1.3, (1., .45, .16))
def brood(n, g, cv):
    if n != 'body': return
    r = np.random.default_rng(8); SK_ = A([.60, .55, .34]); t = np.linspace(0, TAU, 40)[:-1]; blob = lambda x, y, rx, ry, a=0.: A([(x + rx * c(q) * math.cos(a) - ry * s(q) * math.sin(a), y + rx * c(q) * math.sin(a) + ry * s(q) * math.cos(a)) for q in t])
    # 大肚子：撑薄了的皮，里头看得见蜷着的影子，外头爬着紫筋；皮上湿的
    def sac(k, P, col, glow, x, y, q, seed, sh=.62):
        m = k.mask(P); N = k.normal(k.dome(m) * .7, .5); L = k.light(N, 1.0, 1.0, 1.0); nz = lambda f, i: k.noise(f, seed + i)[..., None]; C = A(col) * (1 + .20 * nz(7, 1) + .10 * nz(1.6, 2)); C = C * (1 - .35 * np.clip(nz(4.5, 3) - .4, 0, 1) * A([.2, .9, .6])); h = np.clip(k.blob(x + q * .22, y + q * .3, q * .78, q * .74, 0, 1.6), 0, 1)[..., None]; C = C * (1 - h * sh) + A(glow) * (1 + .22 * nz(3.4, 5)) * h * sh; k.under(m, 0, 1.1, 1.4, .55); k.over(np.clip(C * L, 0, 1).astype(np.float32), m); return m
    P = blob(33, -99, 41, 46, .2); m = sac(cv, P, (.47, .36, .33), (.66, .36, .22), 33, -99, 44, 4)
    for k in range(8): # 里头的影子：一个头连着蜷起来的身子
        x, y = 36 + r.normal(0, 14), -94 + r.normal(0, 16); a = r.uniform(0, TAU); d = A([math.cos(a), math.sin(a)]); q = np.clip(cv.blob(x, y, 5.2, 4.6, a, 2.4), 0, 1)
        for i in range(1, 6): w = a + i * .42; x += 3. * math.cos(w); y += 3. * math.sin(w); q = np.maximum(q, np.clip(cv.blob(x, y, 4.6 - .35 * i, 4. - .3 * i, w, 2.4), 0, 1))
        cv.over(cv.ones() * A([.17, .075, .06], np.float32), q * m * r.uniform(.38, .62))
    for k in range(26):
        a = r.uniform(0, TAU); p0 = A([33 + 39 * math.cos(a), -99 + 44 * math.sin(a)]); d = (A([33, -99]) - p0) * r.uniform(.4, .95); n_ = A([-d[1], d[0]]) * .16; pts = [p0, p0 + d * .3 + n_ * r.normal(), p0 + d * .6 + n_ * r.normal(), p0 + d]; w = r.uniform(.7, 1.7); cv.strands([pts], (.27, .10, .14), w, .2, .55); q = pts[1]; e = d * .4 + n_ * r.choice([-1.6, 1.6]); cv.strands([[q, q + e * .5 + n_ * .2 * r.normal(), q + e]], (.27, .10, .14), w * .6, .12, .5)
    for x, y, a, b_, o in ((20, -122, 9, 2.4, -.7), (12, -108, 4.5, 1.5, -1.1), (48, -128, 6, 1.7, .5)): cv.over(cv.ones(), np.clip(cv.blob(x, y, a, b_, o, 3), 0, 1) * m * .34)
    for i, (x, y, q) in enumerate(((4, -150, 10), (-11, -134, 8), (50, -139, 8), (-15, -106, 9), (62, -74, 7), (18, -57, 8), (38, -152, 7), (-6, -84, 6.5), (24, -160, 6))): # 一个个卵囊
        P = spline([(x + q * (1 + .12 * r.normal()) * math.cos(t_), y + q * 1.12 * (1 + .12 * r.normal()) * math.sin(t_)) for t_ in np.linspace(0, TAU, 9)[:-1]], 6, True); k = cv.crop([P], 4); mm = sac(k, P, (.44, .34, .27), (.74, .43, .20), x, y, q, 20 + i, .8); kk = np.clip(k.blob(x + 1, y + 1, q * .42, q * .34, i, 2.4), 0, 1); k.over(k.ones() * A([.17, .075, .06], np.float32), kk * mm * .6); [k.strands([[(x - q * .9 * math.cos(v), y - q * math.sin(v)), (x - q * .3 * math.cos(v + .5), y - q * .3 * math.sin(v + .5)), (x + q * .5 * math.cos(v + .3), y + q * .5 * math.sin(v))]], (.27, .10, .14), .6, .12, .6) for v in (i * .9, i * .9 + 1.7)]; k.over(k.ones(), np.clip(k.blob(x - q * .35, y - q * .5, q * .26, q * .12, -.6, 3), 0, 1) * mm * .5)
def gboss(q):
    n, L, kind = q; S = 3.; w, h = 240, 260; box = (-w / 2, -(h - 38)); im = lambda a, seg, sd, den: mass(a, seg, S, box, L, sd, den); a = np.zeros((int(h * S), int(w * S), 4), np.float32); sg = lambda P, tn: (tb_(P), math.atan2(P[-1][0] - P[0][0], P[-1][1] - P[0][1]), tn); fat = 1.12 if kind == 'brood' else 1.
    if n == 'head':
        im(a, [sg([(30, -156, 10), (46, -152, 9), (62, -154, 6)], 1.2)], 41, 1.7); cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S, 3); m = cv.mask(A([(34, -170), (66, -168), (64, -158), (50, -155), (36, -158)]), soft=1.2)[..., None]; a[..., :3] = a[..., :3] * (1 - m * .96) + A([.05, .02, .02]) * m * .96; a[..., 3:] = np.maximum(a[..., 3:], m); im(a, [sg([(26, -170, 14), (44, -180, 14), (60, -176, 9)], 1.2)], 44, 1.8); pv, nx = (26, -156), (45, -171)
    else: i = [g[0] for g in GP].index(n); g = GP[i]; P = [(x, y, r * fat) for x, y, r in g[1:-1]]; im(a, [sg(P, g[-1] * 1.12)], (111 if kind == 'brood' else 211) + i, 1.45); pv, nx = P[0][:2], P[-1][:2]
    a = np.clip(a, 0, 1)
    if kind == 'brood': a[..., :3] = np.clip((a[..., :3] * .62 + a[..., :3].mean(2, keepdims=True) * .38) * A([.98, .90, .80]), 0, 1)
    cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S * UP, 3); g = G(cv, (0, 0), tone=.62 if n[-1] == '1' else 1.); (iron(n, g) if kind == 'iron' else brood(n, g, cv)); o = np.asarray(cv.image(), np.float32)[:a.shape[0] * UP, :a.shape[1] * UP] / 255; o[..., :3] *= o[..., 3:]; o = o.reshape(a.shape[0], UP, a.shape[1], UP, 4).mean((1, 3)); al = o[..., 3:]; a[..., :3] = a[..., :3] * (1 - al) + o[..., :3]; a[..., 3:] = np.maximum(a[..., 3:], al); a = np.clip(a, 0, 1)
    return pack_(kind, n, a, S, box, pv, nx)
FLAP = [.9, .55, .12, -.45, -.85, -.25]      # 跟 bake.py 一样
def king(k): # 秃鹫王：黑一些，脖子一圈骨头，胸口一副拿链子捆的铁架子
    S = 3.1; B0 = (-112, -150, 96, 118); cv = Canvas(B0, S * UP, 3); was = birds.BROWN; birds.BROWN = ((.150, .118, .122), .20, 7, (.27, .21, .20), .5, 0); u = FLAP[k]
    def gear(cv): g = G(cv, (0, 0), 0, 2.1); [g.rod([(x, -2), (x + 1, 7), (x - 1, 14)], .7, 'dark') for x in (-9, 6)]
    birds.vulture(cv, u, gear); g = G(cv, (0, 0), 0, 2.1)
    for i in range(7): a = -2.2 + i * .52; x, y = 13 + 3.4 * math.cos(a), -4.4 + 4.6 * math.sin(a); g.plate([(x - .8, y + .5), (x + .8, y + .4), (x + 4.6 * math.cos(a), y + 4.6 * math.sin(a))], ((.72, .66, .54), .2, 9, (.8, .74, .6), .4, 0), bev=.5, round=.3)
    g.plate([(18.6, -6.2), (21, -7.6), (23.4, -6.4), (24, -4.4), (19.4, -4.4)], ((.72, .66, .54), .3, 9, (.8, .74, .6), .5, 0), bev=.6, round=.5); g.glow(21.9, -3.6, .7, (1., .34, .12)); chain(g.sub(0, 0, 0, .42), [(-22, -12), (-16, 10), (10, 12), (18, -8)]); birds.BROWN = was
    a = np.asarray(cv.image(), np.float32) / 255; h, w = a.shape[0] // UP * UP, a.shape[1] // UP * UP; a = a[:h, :w]; a[..., :3] *= a[..., 3:]; a = a.reshape(h // UP, UP, w // UP, UP, 4).mean((1, 3)); al = a[..., 3:]; a = np.dstack([a[..., :3] / np.maximum(al, 1e-4), al]); a[..., :3] *= A([.80, .74, .78]); ys, xs = np.nonzero(a[..., 3] > .02); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; q = a[y0:y1, x0:x1]
    return 'king', f'k{k}', (np.clip(q, 0, 1)[:, ::-1] * 255 + .5).astype(np.uint8), dict(o=[round((x1 / S + B0[0]), 2), round(-(y0 / S + B0[1]), 2)], w=round((x1 - x0) / S, 2), h=round((y1 - y0) / S, 2))
def run(q): f, a = q; return dict(b=butch, g=gboss, k=king)[f](a)
def show(out, L): # 按站着的姿势叠起来看一眼
    ims = {n: (a, d) for k, n, a, d in L if n not in ('k0',)}; K = 3.4; W, H = 900, 900; o = np.zeros((H, W, 3), np.float32) + A([.42, .45, .50], np.float32)
    for n in ('ua1', 'fa1', 'sh1', 'th1', 'sh0', 'th0', 'body', 'head', 'ua0', 'fa0'):
        a, d = ims[n]; cx = d['p'][0] + d['c'][0]; cy = d['p'][1] + d['c'][1]; x = int(W * .62 + cx * K - a.shape[1] / 2); y = int(H - 40 - cy * K - a.shape[0] / 2); q = a.astype(np.float32) / 255; x0, y0 = max(0, x), max(0, y); q = q[y0 - y:, x0 - x:][:H - y0, :W - x0]; o[y0:y0 + q.shape[0], x0:x0 + q.shape[1]] = o[y0:y0 + q.shape[0], x0:x0 + q.shape[1]] * (1 - q[..., 3:]) + q[..., :3]
    Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)).save(out)
if __name__ == '__main__' and sys.argv[1:2] == ['butch']:
    with Pool(10) as P: show(sys.argv[2], P.map(butch, [g[0] for g in BG]))
elif __name__ == '__main__':
    t = time.time(); PG = [g[0] for g in GP] + ['head']
    with Pool(int(os.environ.get('NP', 12))) as P:
        L = P.map(lib, [(a, b, n_, (D.COUNT[n_] - 1 if j < 0 else j) if n_ else j) for a, b, n_, j in LQ]); R = P.map(run, [('g', (n, L, k)) for k in ('iron', 'brood') for n in PG] + [('k', k) for k in range(6)] + [('b', g[0]) for g in BG], 1)
    ims = [(f'{k}.{n}', a, d) for k, n, a, d in R]; print(round(time.time() - t, 1), '秒')
    W = 2560; x = y = row = 0; J = {}; pos = []
    for nm, a, d in sorted(ims, key=lambda q: -q[1].shape[0]):
        h, w = a.shape[:2]
        if x + w > W: x = 0; y += row + 3; row = 0
        pos.append((a, x, y)); J[nm] = dict(d, x=x, y=y, pw=w, ph=h); x += w + 3; row = max(row, h)
    M = np.zeros((y + row, W, 4), np.uint8)
    for a, x, y in pos: M[y:y + a.shape[0], x:x + a.shape[1]] = a
    O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'boss'); im = Image.fromarray(M, 'RGBA'); im.save(O + '.webp', quality=86, alpha_quality=92, method=5); json.dump(J, open(O + '.json', 'w'), separators=(',', ':')); print(M.shape, os.path.getsize(O + '.webp') // 1024, 'KB', round(time.time() - t, 1), '秒')
    if len(sys.argv) > 1: b = Image.new('RGB', im.size, (104, 110, 120)); b.paste(im, (0, 0), im); b.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(sys.argv[1])
