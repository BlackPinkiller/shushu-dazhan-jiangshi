"""后来的五个 Boss：python boss2.py 出 art/boss2.webp、boss2.json；python boss2.py 看.jpg [名字,…] 拼站着的样子看。
投石巨尸、掘地母体、尸王是巨尸那副骨头（elite.py 的 GP）换装；哭丧者跟屠夫同一副（boss.py 的 BG），一整个人重画；尸塔是四截身子摞起来的，main.js 单独画。car 是投石巨尸扔的车。"""
import sys, os, json, time
from multiprocessing import Pool
import boss as B
from boss import *
import foe2 as F2
BLK = ((.105, .11, .125), .28, 14, (.38, .34, .31), 1.2, 0); CLO = ((.24, .055, .06), .2, 8, (.34, .14, .12), .9, 0); PIPE = ((.33, .32, .30), .35, 12, (.52, .42, .34), 1.3, 0); YEL = ((.52, .40, .12), .25, 12, (.55, .45, .34), 1.4, 0); TYRE = ((.075, .072, .07), .12, 6, (.22, .20, .18), .9, 0); BONE = ((.62, .57, .48), .12, 8, (.42, .34, .27), .5, 0); MARK = F2.MARK
WOOD = ((.165, .125, .092), .1, 5, (.27, .215, .165), 1.2, 0)
def drape(cv, P, col, t=1., sd=1, fold=.9, hem=None, blood=0.):
    """大块的布：褶子大而软（zomb.py 的 cloth 是给巴掌大的人用的，放大了像石头）；hem 以下撕成大片的破口"""
    q = cv.crop([P], 4); m = q.mask(P)
    if hem is not None: m = m * np.clip((1.05 - np.clip(q.noise(4.2, sd + 6) * .55 + .35 + .35 * q.noise(1.5, sd + 7), 0, 1.4) * np.clip((q.Y - hem) / 16, 0, 1) * 1.35) * 4, 0, 1)
    f = q.noise(5.5, sd) * .9 + q.noise(13, sd + 1) * 1.7 + q.noise(2.4, sd + 2) * .22; N = q.normal(q.dome(m) * .55 + f * fold * 1.5 * m, 1.1); L = q.light(N, 1.05, .95, .8); b = np.ones_like(q.rgb) * A(col, np.float32) * (1 + .05 * q.noise(.5, sd + 3) + .10 * q.noise(9, sd + 4))[..., None]; d = np.clip(q.noise(11, sd + 5) * .6, 0, 1)[..., None]; b = b * (1 - d * .4) + A([.10, .08, .065], np.float32) * d * .4
    if blood: d = np.clip((q.noise(6, sd + 8) - 1.2 + blood) * 2.2, 0, 1)[..., None]; b = b * (1 - d * .8) + A([.15, .03, .025], np.float32) * d * .8
    q.under(m, 0, 1.2, 1.5, .55); q.over((b * L * t * 1.3).astype(np.float32), m)
def tyre(g, x, y, r, a=0., k=.92): h = g.sub(x, y, a); h.disc(0, 0, r, r * k, mat=TYRE, bev=r * .28, wear=1.2, seed=int(r * 7)); h.disc(0, 0, r * .56, r * .52, mat=RUST if int(x) % 2 else 'steel', bev=.9, wear=1.5, rust=.6); h.slot([(r * .2 * math.cos(q), r * .2 * math.sin(q)) for q in np.linspace(0, TAU, 12)], (.03, .025, .025), .9); [h.line([(r * .72 * math.cos(q), r * .68 * math.sin(q)), (r * .96 * math.cos(q), r * .9 * math.sin(q))], (.16, .155, .15), .5, .6) for q in np.arange(0, TAU, TAU / 16)]
def mark(g, k, w=1.1, al=.9): g.line([(-9 * k, 6 * k), (-10 * k, -9 * k), (-4 * k, -1 * k), (0, -13 * k), (4 * k, -1 * k), (10 * k, -9 * k), (9 * k, 6 * k), (-9 * k, 6 * k)], MARK, w, al); g.line([(-9 * k, 10 * k), (9 * k, 10 * k)], MARK, w, al)
def car(cv, g):   # 砸扁了的轿车，中间是原点，长 84
    P = [(-42, 9), (-42, -1), (-37, -6), (-22, -8), (-12, -21), (12, -22), (25, -8), (38, -5), (42, 1), (42, 9), (34, 12), (-34, 12)]; g.plate(P, ((.27, .36, .40), .24, 16, (.50, .44, .38), 1.4, 0), bev=3., puff=.4, round=3, wear=1.8, rust=.75, seed=11); g.slot([(-18, -9), (-10, -18.6), (-1, -19), (-1, -9)], (.035, .04, .045), .96); g.slot([(3, -9), (3, -19), (11, -19), (20, -9)], (.035, .04, .045), .96); g.line([(-16, -10), (-8, -16)], (.4, .45, .46), .6, .4)
    for x in (-1, 21, -21): g.line([(x, -7), (x + .6, 10)], (.07, .08, .085), .8, .75)
    for x in (7, -15): g.plate(rect(x, -4.4, x + 6, -2.8, .5), 'steel', bev=.4)
    [tyre(g, x, 12, 9.4, .2) for x in (-25, 25)]; g.disc(-40, .6, 2.6, 2.8, mat=((.62, .60, .52), .6, 16, (.6, .5, .4), .8, 0), bev=.7); g.plate(rect(36.6, -2.6, 41.6, 1.4, .8), ((.42, .10, .08), .4, 9, (.5, .4, .3), .8, 0), bev=.5); g.rod([(-43, 6), (-36, 8.6)], 1.4, 'steel'); g.rod([(43, 6), (35, 8.6)], 1.4, 'steel'); g.line([(-34, -4), (-28, -1), (-31, 4)], (.10, .11, .12), 1.1, .7); g.line([(26, -4), (31, 1), (27, 5)], (.10, .11, .12), 1.1, .7)
def hurl(n, g, cv):
    if n == 'body':
        for i, (x, y, r, a) in enumerate(((2, -150, 13, .3), (17, -141, 14, .1), (33, -139, 13, -.2), (47, -145, 12, -.4))): tyre(g, x, y, r, a)        # 一串轮胎挂在脖子上
        h = g.sub(20, -104, .12); h.plate([(-20, -14), (18, -17), (23, 0), (19, 16), (-18, 17), (-24, 2)], DOOR, bev=1.8, round=2.4, wear=1.7, rust=.7, seed=21); h.slot([(-15, -11), (13, -13), (16, -2), (-18, 0)], (.04, .035, .035), .9); riv(h, -16, 12, 16, 11, 5); chain(g, [(-26, -126), (-6, -119), (18, -121), (46, -118)]); chain(g, [(-24, -88), (4, -84), (34, -88)]); [g.rod([(-24 + 9 * i, -168), (-28 + 9 * i, -130)], 2.2, PIPE) for i in range(2)]
    if n in ('ua0', 'ua1'): x, y = (30, -143) if n == 'ua0' else (42, -134); h = g.sub(x, y, .5); h.plate([(-17, -10), (-3, -17), (13, -13), (17, 4), (4, 12), (-14, 10)], YEL, bev=1.8, puff=.35, round=2.4, wear=1.7, rust=.6, seed=31); riv(h, -11, -8, 11, -8, 5); h.line([(-12, 2), (12, 3)], (.08, .07, .05), 2.2, .7)
    if n in ('fa0', 'fa1'): P, a = ((66, -114), .42) if n == 'fa0' else ((73, -92), 1.1); h = g.sub(*P, a); [chain(h, [(x, -12), (x + 2, 0), (x, 12)]) for x in (-11, -5, 1)]; h.plate([(6, -9), (18, -8), (21, 1), (17, 9), (6, 9)], RUST, bev=1.2, puff=.3, round=1.4, wear=1.6, seed=41)
    if n in ('sh0', 'sh1'): h = g.sub(*((22, -26) if n == 'sh0' else (-38, -27)), 0. if n == 'sh0' else .45); tyre(h, 0, -6, 15); tyre(h, -1, 8, 15)
    if n == 'head': g.plate([(20, -177), (26, -192), (42, -199), (60, -195), (68, -182), (74, -178), (73, -174), (22, -172)], YEL, bev=2., puff=.4, round=3, wear=1.8, rust=.6, seed=51); g.disc(62, -186, 5, 5.4, mat=((.62, .60, .52), .6, 16, (.6, .5, .4), .8, 0), bev=1.); g.glow(50, -169, 1.7, (1., .5, .18)); g.glow(60, -168.4, 1.5, (1., .5, .18))      # 挖掘机驾驶室掰下来扣在头上
def digm(n, g, cv):
    if n in ('fa0', 'fa1'): # 小臂接着挖斗
        (x, y), a = ((66, -111), .30) if n == 'fa0' else ((74, -90), 1.18); h = g.sub(x, y, a); h.rod([(-16, -9), (4, -13), (18, -8)], 3., PIPE); h.plate([(-9, -8), (12, -11), (15, 8), (-8, 9)], YEL, bev=1.8, round=1.5, wear=1.8, rust=.7, seed=61); h.disc(1, 0, 4.6, mat='steel', bev=1.1); h.plate([(12, -16), (30, -20), (45, -12), (50, 4), (44, 17), (32, 20), (22, 10), (14, 9)], YEL, bev=2.4, puff=.35, round=2.6, wear=2., rust=.9, seed=62); h.slot([(29, 14), (46, 1), (43.6, 15), (33, 18.6)], (.05, .04, .035), .9)
        for i in range(4): q = h.sub(32 + 4.4 * i, 19 - 4.9 * i, .82); q.plate([(-2.2, -2), (2.2, -2), (1.3, 9), (-1.3, 9)], 'steel', bev=1., wear=1.6, rust=.4)
    if n == 'body':
        r = np.random.default_rng(12)
        for i in range(70): a = r.uniform(2.2, 4.5); q = r.uniform(.72, 1.12); x, y = 4 + 36 * q * math.cos(a), -118 + 50 * q * math.sin(a); k = r.uniform(2, 9.5) ** 1.0 * (1.35 if i < 16 else .7); cloth(cv, [spline([(x + u * k * (1 + .2 * r.normal()), y + v * k * (1 + .2 * r.normal())) for u, v in ((-1, -.2), (-.4, -.9), (.6, -.8), (1.1, .1), (.4, .8), (-.7, .7))], 5, True)], A([.145, .112, .085]) * r.uniform(.7, 1.2), 1., 700 + i, .5)        # 一背的泥
        for i in range(9): a = 2.4 + .22 * i; x, y = 4 + 40 * math.cos(a), -118 + 54 * math.sin(a); cv.strands([[(x, y), (x + 14 * math.cos(a) + r.normal(0, 3), y + 14 * math.sin(a)), (x + 24 * math.cos(a) + r.normal(0, 6), y + 20 * math.sin(a) + 8)]], (.17, .125, .09), 2.4, .5, .95)      # 带出来的树根
        for i, (x, y, q) in enumerate(((30, -138, 9), (40, -120, 8), (26, -112, 10), (38, -100, 8.5), (18, -94, 8))): h = g.sub(x, y, .3 * i); h.plate([(q * math.cos(t) * (1 + .1 * math.sin(3 * t)), q * .86 * math.sin(t)) for t in np.linspace(0, TAU, 20)[:-1]], ((.36, .30, .25), .3, 12, (.5, .4, .32), .6, 0), bev=3., puff=.8, seed=80 + i); h.slot([(q * .4 * math.cos(t), q * .3 * math.sin(t)) for t in np.linspace(0, TAU, 14)], (.05, .025, .02), .92)       # 胸口一个个洞，里头钻出来的是掘地者
    if n == 'head': g.plate([(22, -176), (28, -192), (44, -198), (60, -193), (68, -178), (66, -174), (24, -172)], BLK, bev=2., puff=.4, round=3, wear=1.6, rust=.4, seed=71); h = g.sub(66, -184, .12); h.disc(0, 0, 7, 7.6, mat='steel', bev=1.6, wear=1.4); h.glow(1, 0, 4.2, (1., .86, .52)); g.rod([(26, -181), (45, -183), (62, -184)], 1.4, 'steel'); [g.plate([(44 + 6 * i, -153 + i), (48 + 6 * i, -153 + i), (47 + 6 * i, -143 + 1.5 * i)], BONE, bev=.9) for i in range(4)]; [g.plate([(42 + 6 * i, -168), (46 + 6 * i, -168), (44.4 + 6 * i, -158)], BONE, bev=.9) for i in range(4)]
    if n in ('th0', 'th1'): h = g.sub(*((17, -68) if n == 'th0' else (-17, -66)), .5 if n == 'th0' else -.5); corr(h, -13, -15, 13, 15, 85)
def spike(h, x, y, a, l, w=3.): q = h.sub(x, y, a); q.plate([(-w, 0), (0, -l), (w, 0)], BONE, bev=1., round=.3, wear=1.2)
def lord(n, g, cv):
    if n == 'body':
        cl = spline([(-14, -166), (8, -164), (-2, -130), (-8, -92), (-12, -50), (-20, -30), (-30, -36), (-37, -24), (-46, -34), (-58, -28), (-54, -70), (-42, -120), (-30, -152)], 6, True); drape(cv, cl, hx('#3f1518'), .95, 77, 1., -62, .2); cv.strands([[(-18 - 4 * i, -156), (-26 - 5 * i, -110), (-30 - 6 * i, -46)] for i in range(4)], (.06, .02, .025), 1.6, .8, .55)     # 披风：拿帐篷布染的
        h = g.sub(24, -132, .1); h.plate([(-25, -25), (0, -32), (22, -26), (28, -6), (20, 22), (0, 30), (-22, 22), (-28, -4)], BLK, bev=2.4, puff=.3, round=3., wear=1.6, rust=.35, seed=91); mark(h.sub(1, 0, 0), 1.25, 2.4); riv(h, -20, -20, 18, -21, 6); h = g.sub(14, -90, .05); [h.plate([(-24 + i, -11 + 9 * i), (22 - i, -12 + 9 * i), (24 - i, -3 + 9 * i), (0, 1 + 9 * i), (-25 + i, -2 + 9 * i)], BLK, bev=1.6, puff=.25, round=1.4, wear=1.6, rust=.3, seed=92 + i) for i in range(3)]
        for i in range(6): x, y = -10 + 11 * i, -108 + 5 * abs(i - 2.5) * -1 + 8; q = g.sub(x, y, .1 * (i - 2)); q.plate([(-4.2, -3), (-2, -6), (2, -6), (4.2, -3), (3.4, 1.5), (1.8, 5), (-1.8, 5), (-3.4, 1.5)], BONE, bev=1.4, puff=.6, wear=1., seed=i); [q.slot([(sx * 1.8 + 1.1 * math.cos(t), -1.6 + 1.2 * math.sin(t)) for t in np.linspace(0, TAU, 10)], (.04, .025, .02), .95) for sx in (-1, 1)]     # 腰上一圈头骨
    if n in ('ua0', 'ua1'): x, y = (29, -143) if n == 'ua0' else (42, -134); h = g.sub(x, y, .45); h.plate([(-21, 4), (-19, -11), (-4, -21), (12, -17), (20, -2), (16, 10), (-4, 13)], BLK, bev=2.4, puff=.5, round=2.8, wear=1.6, rust=.3, seed=101); h.line([(-17, -4), (-2, -9), (15, -5)], (.36, .34, .32), 1., .75); [spike(h, x_, y_, a_, l_) for x_, y_, a_, l_ in ((-14, -14, -.55, 17), (-3, -19, -.12, 21), (9, -17, .35, 16))]
    if n in ('fa0', 'fa1'): P, a = ((66, -114), .45) if n == 'fa0' else ((73, -92), 1.1); h = g.sub(*P, a); h.plate([(-16, -11), (8, -13), (13, 0), (8, 12), (-15, 11)], BLK, bev=1.8, puff=.45, round=2., wear=1.6, rust=.3, seed=111); riv(h, -11, -7, 6, -8, 4); [spike(h, x_, -11, -.2, 10, 2.2) for x_ in (-9, -1)]
    if n == 'fa0': # 权杖：一根路灯杆，顶上挂旗
        g.rod([(98, -222 + 6), (92, -120), (87, -26)], 2.5, PIPE); f = spline([(97, -210), (76, -206), (54, -211), (57, -196), (50, -184), (58, -176), (52, -162), (66, -167), (78, -160), (94, -165)], 5, True); drape(cv, f, hx('#4e181b'), 1.1, 78, .8, None, .15); mark(g.sub(77, -187, -.04), .92, 2.); g.rod([(97.6, -212), (74, -209), (52, -213)], 1.3, PIPE); q = g.sub(98, -214, .06); q.plate([(-5, 1), (-3, -5), (0, -8), (3, -5), (5, 1), (3, 5), (-3, 5)], BONE, bev=1.8, puff=.6, wear=1.); [q.slot([(sx * 2 + 1.2 * math.cos(t), -.8 + 1.4 * math.sin(t)) for t in np.linspace(0, TAU, 10)], (.04, .025, .02), .95) for sx in (-1, 1)]; h = g.sub(90, -103, .1); [h.rod([(-6, -7 + 4.6 * i), (0, -8.6 + 4.6 * i), (6, -6.6 + 4.6 * i)], 2.3, ((.40, .345, .30), .12, 5, (.3, .2, .17), .4, 0)) for i in range(4)]
    if n in ('th0', 'th1'): h = g.sub(*((17, -68) if n == 'th0' else (-17, -66)), .5 if n == 'th0' else -.5); h.plate([(-14, -17), (11, -19), (16, 0), (11, 18), (-11, 18), (-16, 1)], BLK, bev=2., puff=.4, round=2.4, wear=1.6, rust=.35, seed=121); h.line([(-13, 0), (0, 3), (14, -1)], (.36, .34, .32), 1., .7)
    if n in ('sh0', 'sh1'): h = g.sub(*((23, -27) if n == 'sh0' else (-37, -27)), 0. if n == 'sh0' else .5); h.plate([(-13, -17), (0, -22), (13, -17), (12, 12), (4, 19), (-11, 14)], BLK, bev=2., puff=.45, round=2., wear=1.7, rust=.35, seed=131); spike(h, 11, -16, .7, 13)
    if n == 'head':
        g.plate([(22, -170), (24, -186), (38, -196), (56, -194), (67, -182), (68, -166), (60, -152), (50, -150), (46, -160), (34, -156)], BLK, bev=2.4, puff=.4, round=2.6, wear=1.5, rust=.25, seed=141); g.slot([(47, -180), (66, -177), (66, -172), (48, -174)], (.03, .012, .012), .97); g.glow(55, -176.4, 2., (1., .22, .10)); g.glow(63, -175.4, 1.7, (1., .22, .10)); g.line([(57, -170), (58, -153)], (.32, .30, .29), 1., .7); [g.slot([(51 + 4 * i, -165), (52.6 + 4 * i, -165), (52.4 + 4 * i, -157), (51.2 + 4 * i, -157)], (.03, .02, .02), .95) for i in range(3)]
        g.rod([(23, -186), (40, -194), (57, -193), (68, -185)], 2.8, ((.50, .38, .16), .5, 14, (.5, .4, .3), 1.3, 0)); [spike(g, x, y, a, l, 3.4) for x, y, a, l in ((25, -188, -.55, 20), (35, -194, -.25, 27), (46, -196, .02, 33), (57, -194, .26, 26), (66, -187, .55, 19))]      # 冠：一圈骨头钉
def gb(q):
    n, L, kind = q; S = 3.; w, h = 250, 270; box = (-w / 2, -(h - 38)); a = np.zeros((int(h * S), int(w * S), 4), np.float32); im = lambda seg, sd, den: mass(a, seg, S, box, L, sd, den); sg = lambda P, tn: (tb_(P), math.atan2(P[-1][0] - P[0][0], P[-1][1] - P[0][1]), tn); fat = dict(digm=1.06, hurl=1.03, lord=.98)[kind]; s0 = dict(hurl=311, digm=411, lord=511)[kind]
    if n == 'head':
        im([sg([(30, -156, 10), (46, -152, 9), (62, -154, 6)], 1.2)], s0 + 30, 1.7); cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S, 3); m = cv.mask(A([(34, -170), (66, -168), (64, -158), (50, -155), (36, -158)]), soft=1.2)[..., None]; a[..., :3] = a[..., :3] * (1 - m * .96) + A([.05, .02, .02]) * m * .96; a[..., 3:] = np.maximum(a[..., 3:], m); im([sg([(26, -170, 14), (44, -180, 14), (60, -176, 9)], 1.2)], s0 + 33, 1.8); pv, nx = (26, -156), (45, -171)
    else: i = [g[0] for g in GP].index(n); g = GP[i]; P = [(x, y, r * fat) for x, y, r in g[1:-1]]; im([sg(P, g[-1] * 1.12)], s0 + i, 1.45); pv, nx = P[0][:2], P[-1][:2]
    a = np.clip(a, 0, 1); k, tint = dict(hurl=(0., (1, 1, 1)), digm=(.55, (1.0, .84, .68)), lord=(.45, (.80, .76, .80)))[kind]
    if k: a[..., :3] = np.clip((a[..., :3] * (1 - k) + a[..., :3].mean(2, keepdims=True) * k) * A(tint), 0, 1)
    cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S * UP, 3); globals()[kind](n, G(cv, (0, 0), tone=.62 if n[-1] == '1' else 1.), cv); return pack_(kind, n, comp(a, cv), S, box, pv, nx)
def comp(a, cv): o = np.asarray(cv.image(), np.float32)[:a.shape[0] * UP, :a.shape[1] * UP] / 255; o[..., :3] *= o[..., 3:]; o = o.reshape(a.shape[0], UP, a.shape[1], UP, 4).mean((1, 3)); al = o[..., 3:]; a[..., :3] = a[..., :3] * (1 - al) + o[..., :3]; a[..., 3:] = np.maximum(a[..., 3:], al); return np.clip(a, 0, 1)
# ---- 尸塔：四截，原点在每截底下中间 ----
def tower(q):
    i, L = q; S = 3.; w, h = 170, 130; box = (-w / 2, -(h - 26)); a = np.zeros((int(h * S), int(w * S), 4), np.float32); W0, W1 = [(50, 40), (39, 33), (32, 26), (25, 15)][i]; H_ = [64, 60, 56, 50][i]
    mass(a, [([(-W0, 4), (-W0 * 1.02, -H_ * .3), (-W1, -H_), (W1, -H_), (W0 * 1.02, -H_ * .3), (W0, 4)], 0., .82 + .05 * i), ([(-W0 * .8, 2), (-W1 * .85, -H_ * .95), (W1 * .9, -H_ * .95), (W0 * .86, 2)], .3, 1.08)], S, box, L, 610 + i, 1.25)
    cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S * UP, 3); g = G(cv, (0, 0))
    if i == 0: [g.rod([(x, 4), (x * .86, -34), (x * .78, -70)], 2.6, WOOD) for x in (-40, 44)]; [tyre(g, x, -3, 11, .2) for x in (-34, -8, 30)]; h_ = g.sub(8, -34, -.08); corr(h_, -17, -11, 17, 11, 171); g.rod([(-44, -14), (0, -20), (46, -12)], 2.2, WOOD)
    if i == 1: g.rod([(-33, 4), (30, -58)], 2.2, WOOD); g.rod([(34, 2), (-28, -56)], 2.2, WOOD); chain(g, [(-36, -28), (0, -20), (36, -30)]); h_ = g.sub(-14, -38, .2); h_.plate([(-11, -13), (10, -14), (13, 0), (10, 13), (-10, 13)], DOOR, bev=1.6, round=2., wear=1.7, rust=.7, seed=172)
    if i == 2: g.rod([(-27, 2), (-22, -54)], 2., WOOD); g.rod([(28, 0), (22, -56)], 2., WOOD); g.rod([(-28, -22), (30, -28)], 1.8, WOOD); h_ = g.sub(9, -20, -.12); h_.disc(0, 0, 11, 10, mat=REDP, bev=1.2, wear=1.7, rust=.6, seed=173); h_.plate(rect(-7, -1.6, 7, 1.8), ((.62, .60, .54), .2, 5, (.5, .4, .3), 1.1, 0), bev=.4, wear=1.5)
    if i == 3: g.rod([(0, 0), (2, -44), (3, -98)], 1.9, PIPE); drape(cv, spline([(3, -98), (-12, -94), (-28, -99), (-25, -88), (-32, -78), (-16, -80), (2, -76)], 5, True), hx('#53463a'), 1., 79, .7, None, .4); chain(g, [(-22, -20), (0, -14), (22, -22)])
    k, n, im, d = pack_('tower', f's{i}', comp(np.clip(a, 0, 1), cv), S, box, (0, 0), (0, -H_)); return k, n, im, d
# ---- 哭丧者：屠夫那副骨头，一身黑，蒙着纱，瘦高 ----
VEIL, GOWN, PALE = hx('#2a272d'), hx('#1f1d23'), (.56, .555, .53)
def gown(cv, P, col, sd, t=1., hem=None, fold=.8): drape(cv, P, col, t, sd, fold, hem)
def folds(cv, L, t=1.): cv.strands(L, tuple(A((.075, .07, .085)) * t), 1.7, .5, .7); cv.strands([[(x + 1.9, y) for x, y in q] for q in L], tuple(A((.27, .26, .30)) * t), .8, .2, .4)
def wail(q):
    n = q; S = 3.4; w, h = 270, 290; box = (-w / 2, -(h - 34)); g_ = next(g for g in BG if g[0] == n); P = g_[1:]; cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S * UP, 3); far = n[-1] == '1'; t = .62 if far else 1.; thin = lambda k: tube([[x, y, r * k] for x, y, r in P]); g = G(cv, (0, 0), 0, 1., t)
    if n == 'body':
        SKT = spline([(-9, -152), (12, -156), (29, -146), (33, -126), (27, -104), (30, -84), (42, -52), (50, -22), (42, -10), (36, -18), (27, -5), (18, -15), (8, -3), (-2, -14), (-14, -4), (-22, -16), (-34, -7), (-33, -30), (-22, -62), (-12, -92), (-15, -120)], 6, True); gown(cv, SKT, GOWN, 81, 1.15, hem=-26); folds(cv, [[(4 + 3 * i, -96), (-4 + 9 * i - 8, -58), (-24 + 14 * i, -16)] for i in range(5)] + [[(2, -140), (6, -120), (8, -100)], [(20, -142), (20, -122), (17, -102)]])
        g.rod([(-13, -99), (6, -94), (28, -98)], 2.2, ((.17, .14, .13), .1, 6, (.35, .28, .24), .8, 0)); cv.strands([[(10 + 2.6 * i, -95), (8 + 3 * i, -76), (11 + 3.6 * i, -58 + 5 * i)] for i in range(3)], (.20, .17, .16), 1.2, .5, .9); fl = [(16, -136), (22, -133), (12, -130)]; [g.disc(x, y, 3.6, 3.2, mat=((.60, .57, .52), .1, 5, (.4, .35, .3), .4, 0), bev=1.3) for x, y in fl]; g.disc(17, -133, 1.6, mat=((.45, .36, .16), .1, 4, (.3, .25, .2), .4, 0), bev=.5)      # 胸口别着几朵白花
    elif n[:2] == 'ua': gown(cv, tube([[x, y, r * .78] for x, y, r in P]), GOWN, 82, t * 1.2); folds(cv, [[(P[0][0] - 4, P[0][1] + 4), (P[1][0] - 3, P[1][1] + 3), (P[2][0] - 2, P[2][1] + 3)]], t)
    elif n[:2] == 'fa':
        flesh(cv, thin(.52), PALE, 83, t, 7, 0, .7); x0, y0 = P[0][:2]; x1, y1 = P[2][:2]; a = math.atan2(y1 - y0, x1 - x0); X = lambda u, v: (x1 + u * c(a) - v * s(a), y1 + u * s(a) + v * c(a)); gown(cv, spline([(x0 - 7, y0 - 8), (x0 + 8, y0 - 6), (x0 + 19, y0 + 4), (x0 + 24, y0 + 20), (x0 + 16, y0 + 30), (x0 + 12, y0 + 22), (x0 + 4, y0 + 34), (x0 - 2, y0 + 20), (x0 - 10, y0 + 6)], 6, True), GOWN, 84, t * 1.25, hem=y0 + 18)       # 袖口宽，拖下来一截
        flesh(cv, tube([[*X(-3, 0), 5], [*X(5, 0), 5.6], [*X(10, 0), 4.6]]), PALE, 85, t, 2, 0); [flesh(cv, tube([[*X(9, v), 1.9], [*X(19 - abs(v) * .5, v * 1.35), 1.6], [*X(29 - abs(v), v * 1.5 + 4), .9]]), PALE, 86 + i, t, 0, 0, .8) for i, v in enumerate((-4.4, -1.5, 1.4, 4.2))]; [cv.strands([[X(27 - abs(v), v * 1.5 + 3.4), X(34 - abs(v), v * 1.55 + 7)]], (.12, .10, .09), 1.3, .3, .95) for v in (-4.4, -1.5, 1.4, 4.2)]
        if far: h_ = G(cv, X(14, 6), 0, 2.2, t); h_.rod([(0, 0), (0, 5)], .4, 'steel'); h_.plate([(-3.4, 5.6), (0, 4), (3.4, 5.6), (3.8, 6.6), (-3.8, 6.6)], BLK, bev=.5); h_.plate(rect(-3., 6.6, 3., 14.4, .4), ((.16, .17, .18), .5, 9, (.3, .28, .25), .8, 0), bev=.4); [h_.rod([(x, 6.4), (x, 14.6)], .36, 'dark') for x in (-3, 0, 3)]; h_.plate([(-3.8, 14.2), (3.8, 14.2), (3.2, 16), (-3.2, 16)], BLK, bev=.5)      # 提着一盏灭了的灯
    elif n[:2] == 'th': gown(cv, thin(.86), GOWN, 87, t)
    elif n[:2] == 'sh': gown(cv, thin(.8), GOWN, 88, t); x, y = P[2][:2]; G(cv, (x, y), 0, 2.2, t).plate([(-3.6, -4), (3.4, -4.4), (5, .6), (10.4, 3.2), (10.6, 5), (-4, 5)], BLK, bev=.9, puff=.4, round=1., wear=1.)
    else:
        flesh(cv, tube([[14, -152, 8], [20, -160, 6.6], [26, -168, 7]]), PALE, 7, .85, 3, 0); gown(cv, spline([(18, -196), (6, -190), (-3, -174), (-9, -150), (-17, -126), (-10, -128), (-7, -120), (0, -128), (7, -122), (13, -140), (17, -160), (22, -180)], 6, True), VEIL, 91, .95, hem=-134)      # 纱：后面这一片先画
        F = spline([(21, -190), (32, -193), (41, -187), (44, -176), (42.6, -166), (39, -154), (33, -148), (27, -153), (22, -166), (19, -178)], 6, True); flesh(cv, F, PALE, 8, 1.06, 5, 1, .75); k = cv.crop([F], 3); o = k.ones(); [k.over(o * A([.035, .025, .03], np.float32), np.clip(k.blob(x, y, rx, ry, a_, 2.6) * 1.7, 0, 1) * .97) for x, y, rx, ry, a_ in ((32.6, -178, 3.9, 4.8, -.2), (41.4, -177, 2.2, 4.2, .1), (37.4, -160, 4.2, 8.6, -.08))]; cv.strands([[(32, -174), (31, -166), (32, -157)], [(34.4, -174), (34, -168), (33.6, -161)], [(41.6, -173.6), (42, -167), (40.4, -160)]], (.05, .04, .05), 1.6, .5, .9); g.glow(32.8, -178, .9, (.74, .84, .92)); g.glow(41.2, -177, .7, (.74, .84, .92))
        gown(cv, spline([(16, -186), (22, -200), (36, -202), (45, -194), (47, -184), (39, -189), (30, -190), (23, -184), (21, -168), (18, -150), (10, -136), (3, -140), (8, -160)], 6, True), VEIL, 92, 1.25, hem=-150); folds(cv, [[(28, -199), (18, -186), (12, -160), (6, -142)], [(34, -200), (24, -194), (18, -172), (13, -146)], [(20, -192), (8, -172), (0, -140)]]); P = [(16, -160), (30, -180)]
    a = np.asarray(cv.image(), np.float32) / 255; hh, ww = a.shape[0] // UP * UP, a.shape[1] // UP * UP; a = a[:hh, :ww]; a[..., :3] *= a[..., 3:]; a = a.reshape(hh // UP, UP, ww // UP, UP, 4).mean((1, 3)); return pack_('wail', n, a, S, box, P[0][:2], P[-1][:2])
def carp(_): S = 3.; w, h = 100, 60; box = (-50, -36); cv = Canvas((-50, -36, 50, 24), S * UP, 3); car(cv, G(cv, (0, 0))); return pack_('hurl', 'car', comp(np.zeros((180, 300, 4), np.float32), cv), S, box, (0, -4), (0, 0))
def heap(_): # 掘地母体钻在底下的时候：地上拱起来一大包土
    S = 3.; box = (-95, -58); cv = Canvas((-95, -58, 95, 12), S * UP, 3); r = np.random.default_rng(5); pr = lambda x: 40 * math.exp(-(x / 44) ** 2); X = np.linspace(-90, 90, 34); drape(cv, spline([*[(x, -max(.5, pr(x) * r.uniform(.86, 1.1))) for x in X], (90, 5), (30, 9), (-40, 8), (-90, 4)], 4, True), A([.135, .105, .08]), 1., 65, 2.2)
    for i in range(120): x = r.normal(0, 34); k = r.uniform(1.5, 6.5) * (1.5 if i < 14 else .8); y = -pr(x) * r.uniform(.05, 1.02) + 3; cloth(cv, [spline([(x + u * k * (1 + .25 * r.normal()), y + v * k * (1 + .25 * r.normal())) for u, v in ((-1, -.2), (-.4, -.8), (.6, -.75), (1.1, .1), (.4, .7), (-.7, .6))], 4, True)], A([.15, .117, .088]) * r.uniform(.7, 1.2), 1., 900 + i, .5)
    for i in range(7): x = -36 + 12 * i; y = -pr(x) * .75; cv.strands([[(x, y), (x + r.normal(0, 8), y + 12), (x + r.normal(0, 14), y + 26)]], (.03, .022, .018), 2.4, .6, .85)
    return pack_('digm', 'mound', comp(np.zeros((210, 570, 4), np.float32), cv), S, box, (0, 0), (0, 0))
def go(q): f, a = q; return dict(g=gb, t=tower, w=wail, c=carp, m=heap)[f](a)
def stand(R, names, out):
    K = 3.; W = Image.new('RGB', (800 * len(names), 900), (107, 115, 128))
    for i, nm in enumerate(names):
        ims = {n: (a, d) for k, n, a, d in R if k == nm}; ox, base = 800 * i + 480, 860; y = 0
        if nm == 'tower': L = [('s0', 0), ('s1', 58), ('s2', 112), ('s3', 162)]
        else: L = [(n, None) for n in ('ua1', 'fa1', 'sh1', 'th1', 'sh0', 'th0', 'body', 'head', 'ua0', 'fa0')] + ([('car', 60)] if nm == 'hurl' else [])
        for n, up in L:
            a, d = ims[n]; k = K * d['w'] / a.shape[1]; q = np.asarray(a, np.float32) / 255; al = np.maximum(q[..., 3:], 1e-4); q[..., :3] = np.clip(q[..., :3] / al, 0, 1); p = Image.fromarray((q * 255).astype(np.uint8), 'RGBA').resize((round(a.shape[1] * k), round(a.shape[0] * k)), 1); cx, cy = (d['p'][0] + d['c'][0], d['p'][1] + d['c'][1]) if up is None else (d['c'][0] + (0 if nm == 'tower' else -90), d['c'][1] + up * (1 if nm == 'tower' else 2.8)); W.paste(p, (round(ox + cx * K - p.width / 2), round(base - cy * K - p.height / 2)), p)
    W.save(out, quality=90)
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8'); t = time.time(); look = sys.argv[1] if len(sys.argv) > 1 else None; N = sys.argv[2].split(',') if len(sys.argv) > 2 else ['tower', 'digm', 'hurl', 'wail', 'lord']; PG = [g[0] for g in GP] + ['head']
    with Pool(int(os.environ.get('NP', 12))) as P:
        L = P.map(lib, [(a, b, n_, (D.COUNT[n_] - 1 if j < 0 else j) if n_ else j) for a, b, n_, j in LQ]); R = P.map(go, [('g', (n, L, k)) for k in ('hurl', 'digm', 'lord') if k in N for n in PG] + [('t', (i, L)) for i in range(4) if 'tower' in N] + [('w', g[0]) for g in BG if 'wail' in N] + ([('c', 0)] if 'hurl' in N else []) + ([('m', 0)] if 'digm' in N else []), 1)
    print(round(time.time() - t, 1), '秒')
    if look: stand(R, N, look); sys.exit()
    W = 2560; x = y = row = 0; J = {}; pos = []
    for nm, a, d in sorted([(f'{k}.{n}', a, d) for k, n, a, d in R], key=lambda q: -q[1].shape[0]):
        h, w = a.shape[:2]
        if x + w > W: x = 0; y += row + 3; row = 0
        pos.append((a, x, y)); J[nm] = dict(d, x=x, y=y, pw=w, ph=h); x += w + 3; row = max(row, h)
    M = np.zeros((y + row, W, 4), np.uint8)
    for a, x, y in pos: M[y:y + a.shape[0], x:x + a.shape[1]] = a
    O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'boss2'); Image.fromarray(M, 'RGBA').save(O + '.webp', quality=86, alpha_quality=92, method=5); json.dump(J, open(O + '.json', 'w'), separators=(',', ':')); print(M.shape, os.path.getsize(O + '.webp') // 1024, 'KB', round(time.time() - t, 1), '秒')
