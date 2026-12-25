"""丧尸：python zomb.py 出图.webp [联系图]。整只的每种 36 格，倒地、爬起来那些动作在 death.py，另外拆成 10 块零件（断胳膊断腿、炸碎的时候按关节拼），旁边一份 json 记关节。每格 60×60 单位，脚底中点在 (30,48)，画的时候朝右（光从右上来），存的时候翻成朝左。"""
import sys, os, math, time
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from multiprocessing import Pool
from PIL import Image
from brush import Canvas, tube, spline
import death as D
A = lambda v, t=float: np.asarray(v, t); s, c, TAU = math.sin, math.cos, 2 * math.pi
hx = lambda q: np.array([int(q[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 1.15
mix = lambda a, b, k: a * (1 - k) + A(b, np.float32) * k
SK = [hx('#a9ae9f'), hx('#b8ad9a'), hx('#98a39d'), hx('#ab9c8b'), hx('#a0a78f')]
V = [dict(top='#4d5964', bot='#2f3440', hair='#231e1c', sl=1, skin=0, open=1), dict(top='#8f8a7c', bot='#35322f', hair='#2f2520', sl=1, skin=1, tie=1), dict(top='#643f36', bot='#343c4a', hair='#1b1919', sl=0, skin=2), dict(top='#86683a', bot='#323b3c', hair='#26211e', sl=1, skin=3, vest=1),
     dict(top='#4f5942', bot='#463d32', hair='#3b2f24', sl=0, skin=4), dict(top='#5e505a', bot='#5e505a', hair='#463729', sl=0, skin=1, dress=1), dict(top='#363c46', bot='#3f4148', hair=None, sl=1, skin=0, hood=1), dict(top='#5c7371', bot='#4a5f5f', hair='#4a4038', sl=0, skin=2)]
SHOE = ((-1.05, -.35), (-.3, -.85), (.6, -.75), (1.5, -.3), (2.6, -.02), (3.3, .42), (3.1, .9), (1.5, .84), (.3, .98), (-.75, .98), (-1.25, .45))      # 鞋：头圆、跟圆，腿横过来也看得出是只脚
BODY = dict(leg=(2.35, 1.75, 1.35), arm=(1.55, 1.25, .95), tor=(3.0, 3.0, 3.75, 3.1), head=1., hand=1.)
BRUTE = dict(leg=(3.9, 3.0, 2.3), arm=(3.0, 2.6, 1.9), tor=(4.9, 5.8, 6.7, 4.8), head=.98, hand=1.65)
def cloth(cv, polys, col, tone, sd, fold=.34, skin=False, hem=0., blood=0., under=.5):
    q = cv.crop(polys, 3); m = q.mask(*polys)
    if hem: m = m * np.clip(1.2 - np.clip(q.noise(.7, sd + 6) * .9 + .2, 0, 1) * np.clip((q.Y - hem) / 1.6, 0, 1) * 1.6, 0, 1)
    z = q.dome(m); f = 0 if skin else q.noise(.9, sd) * .20 + q.noise(2., sd + 1) * .34
    N = q.normal(z * (.95 if skin else .82) + f * fold * 2.4 * m, .22); L = q.light(N, 1.05, .92, .8); b = np.ones_like(q.rgb) * A(col, np.float32) * (1 + (.05 if skin else .06) * q.noise(.4, sd + 2)[..., None])
    d = np.clip(q.noise(2.6, sd + 3) - .1, 0, 1)[..., None]; b = b * (1 - d * .42) + A([.13, .105, .08], np.float32) * d * .42
    if blood: d = np.clip((q.noise(1.5, sd + 4) - 1.25 + blood) * 2.4, 0, 1)[..., None]; b = mix(b, [.17, .045, .04], d * .85)
    q.under(m, 0, .3, .55, under); q.over((b * L * tone * 1.3).astype(np.float32), m)
def hand(cv, e, a, k, sk, tone, sd):
    d = A([s(a), c(a)]); n = A([d[1], -d[0]]); cloth(cv, [tube([[*(e - d * .3), .85 * k], [*(e + d * 1.3 * k), .95 * k]])], sk * .9, tone, sd, skin=True, blood=.7)
    for j, t in enumerate((-.75, -.25, .25, .8)): p = e + d * 1.5 * k + n * t * .8 * k; w = a + t * .6; cv.strands([[p, p + A([s(w), c(w)]) * 1.2 * k ** .7, p + A([s(w - .35), c(w - .35)]) * 2.3 * k ** .6]], sk * (.62 if j % 2 else .75) * tone, .40 * k, .24 * k, 1.)
def draw(cv, v, p, B, sd, gas=False, brute=False, only=None):
    sk = SK[v['skin']] * (A([.88, .93, .74]) if gas else 1.); top, bot = hx(v['top']), hx(v['bot']); hip = A([p.get('hx', 0.), -p['hy']]) + (A([0., 6.]) if only == 'torso' else A([0., 16.5]) if only else 0); nz = p.get('nz', 0.); up = A([s(p['lean']), -c(p['lean'])]); sid = A([-up[1], up[0]]); neck = hip + up * 11.5; sh = neck - up * 1.9
    def limb(o, a, b, l1, l2, W, c1, c2, tone, sd, arm=False):
        k = o + A([s(a), c(a)]) * l1; e = k + A([s(b), c(b)]) * l2; mid = lambda u, w, t: [*(u + (w - u) * t)]
        if c1 is c2: cloth(cv, [tube([[*o, W[0]], [*mid(o, k, .5), W[0] * .96], [*k, W[1] * 1.06], [*mid(k, e, .5), W[1]], [*e, W[2] * (1.16 if not arm else 1.)]])], c1, tone, sd, hem=0)
        else: cloth(cv, [tube([[*mid(o, k, .6), W[1] * .92], [*k, W[1]], [*mid(k, e, .45), W[1] * .94], [*e, W[2] * .82]])], c2, tone, sd + 1, skin=True, blood=.1 if B is BRUTE else .55); cloth(cv, [tube([[*o, W[0]], [*mid(o, k, .5), W[0] * 1.04], [*mid(o, k, .85), W[0] * 1.08]])], c1, tone, sd)
        return e
    def leg(q, far):
        t = .58 if far else 1.; o = hip + sid * (.7 if far else -.4) * (1.6 if brute else 1) * (1 - nz) + A([0, (-1.3 if far else .9) * nz])
        if p.get('nl'):        # 腿没了：剩半截大腿，断口是烂的
            d = A([s(q[0]), c(q[0])]); W = B['leg'][0]; m = o + d * (6.2 if far else 4.8); cloth(cv, [tube([[*o, W], [*(o + d * 2.6), W * .98], [*m, W * .82]])], sk if v.get('dress') else bot, t, sd + 11 + far); cloth(cv, [spline([m + A([x, y]) * W * .8 for x, y in ((-1.15, -.5), (-.5, -.95), (.35, -.8), (.7, 0), (.3, .85), (-.45, .95), (-1.35, .35))], 5, True)], A([.20, .035, .03]), t * 1.1, sd + 31, .5); return
        e = limb(o, q[0], q[1], 8.6 * p.get('ll', 1), 8.2 * p.get('ll', 1), B['leg'], sk if v.get('dress') else bot, sk if v.get('dress') else bot, t, sd + 11 + far)
        f = q[1] - 1. * clip((abs(q[1]) - .5) / .9, 0, 1) if p.get('down') else clip(q[1] * .7, -.9, .5); d = A([c(f), -s(f)]); n = A([s(f), c(f)]); w = B['leg'][2]; cloth(cv, [spline([e + d * x * w + n * y * w for x, y in SHOE], 5, True)], A([.185, .135, .105]), t * 1.25, sd + 30, .1)
    def arm(q, far):
        t = .58 if far else 1.; o = sh + sid * (.5 if far else -.6) * (2.6 if brute else 1) * (1 - nz) + A([0, (-1.2 if far else 1.2) * nz]); e = limb(o, q[0], q[1], 6.4 * p.get('al', 1), 6.4 * p.get('al', 1), B['arm'], top, top if v['sl'] else sk, t, sd + 21 + far, True); hand(cv, e, q[1], B['hand'], sk, t, sd + 41)
    clip = lambda x, a, b: max(a, min(b, x)); only or (arm(p['ar'][1], True), leg(p['lg'][1], True), leg(p['lg'][0], False))
    # 身子：下摆、胸、肩
    T = B['tor']; at = lambda u, w=0: hip + up * u + sid * w
    if only != 'head':
        if v.get('dress'): cloth(cv, [spline([at(4, -3), at(4, 3), at(-1, 4), at(-8.6, 5.4), at(-7.6, 1), at(-9, -2), at(-8, -5), at(-1, -3.7)], 6, True)], bot, .92, sd + 3, .5, hem=hip[1] + 5)
        if brute: cloth(cv, [tube([[*at(9.4, -3.6), 2.8], [*at(11.4, .2), 3.], [*at(11.8, 3.4), 2.4]])], sk, .95, sd + 9, skin=True)
        cloth(cv, [tube([[*at(-1.7), T[0]], [*at(2), T[1]], [*at(6.4, .25), T[2]], [*at(9.6), T[3]]])], top, 1., sd + 5, .26 if brute else .46, hem=hip[1] + 1.2, blood=.12 if brute else .45)
        if gas: b = at(3.6, 2.4); cloth(cv, [spline([b + A([x, y]) for x, y in ((-5.6, .4), (-4, -4.8), (.8, -6.4), (5.2, -4.2), (6.6, .8), (4.6, 5.2), (0, 6.6), (-4.2, 4.8))], 7, True)], A([.47, .455, .34]), 1., sd + 6, skin=True, blood=.2); cv.strands([[b + A([1 + j, -5 + 2 * j]), b + A([3.2 + .5 * j, -2 + 1.7 * j]), b + A([4. - j, 1.5 + 1.4 * j])] for j in (0, 1, 1.9)], (.22, .25, .17), .16, .05, .5)
        if v.get('vest'): [cv.strands([[at(u, -3.1), at(u - .35, 0), at(u, 3.3)]], (.52, .51, .42), .42, .42, .75) for u in (1.6, 4.6)]
        if v.get('open'): cloth(cv, [spline([at(9.6, .9), at(9, 3.2), at(4, 3.7), at(-1, 3.1), at(1, 1.7), at(6, 1.5)], 5, True)], hx('#7d7768'), .95, sd + 7, blood=.7)
        if v.get('tie'): cv.strands([[at(9.6, 2.3), at(7, 3.7), at(4.2, 3.2), at(2.6, 4.1)]], (.26, .08, .075), .55, .5, .95)
    if only == 'torso': return
    # 头：脑壳、张开的下巴、眼窝
    hk = B['head']; ha = p['lean'] * .7 + p['hd']; o = neck + A([s(ha), -c(ha)]) * 3.7 * hk + (A([3.4, -.4]) if brute else 0); ca, sa = c(ha), s(ha); H = lambda q: (A(q) * hk) @ A([[ca, sa], [-sa, ca]]) + o; jw = .16 + .42 * p['jaw']
    J = lambda q: H(A([-1., .9]) + (A(q) - A([-1., .9])) @ A([[c(jw), s(jw)], [-s(jw), c(jw)]])); cloth(cv, [tube([[*(neck - up * 1.2), 1.75 * (1.5 if brute else 1)], [*H((-1., 1.6)), 1.6]])], sk * .8, .8, sd + 8, skin=True)
    if v.get('hood'): cloth(cv, [spline([H(q) for q in ((-3.9, 3.2), (-4.3, -1.6), (-2.2, -5), (1.4, -5), (3., -3.4), (1.6, -1.8), (.4, 1), (.4, 3.8))], 6, True)], top, .9, sd + 12)
    cv.over(np.ones_like(cv.rgb) * A([.075, .03, .03], np.float32), cv.mask(A([H((-.6, .8)), H((2.7, 1.)), J((2.5, 2.2)), J((0, 2.6))])))
    cloth(cv, [spline([J(q) for q in ((-1.7, .4), (-1.4, 2.3), (.7, 3.35), (2.5, 3.2), (2.75, 2.3), (1.5, 2.2), (-.2, 1.7))], 5, True)], sk * .92, .95, sd + 13, skin=True, blood=.9)
    cloth(cv, [spline([H(q) for q in ((-3.3, -.4), (-2.9, -2.6), (-1.1, -3.9), (1., -3.9), (2.5, -2.9), (2.85, -1.6), (2.75, -.9), (3.75, .35), (3., .75), (2.9, 1.45), (1.2, 1.35), (-.6, 1.5), (-2.5, 1.6))], 5, True)], sk, 1.05, sd + 14, skin=True, blood=0 if brute else .3)
    x, y = H((1.75, -.75)); cv.over(np.ones_like(cv.rgb) * A([.05, .035, .035], np.float32), cv.blob(x, y, .85 * hk, .62 * hk, ha) * .85); x, y = H((1.1, .75)); cv.over(np.ones_like(cv.rgb) * A([.10, .08, .07], np.float32), cv.blob(x, y, 1. * hk, .4 * hk, ha + .6) * .28); e = H((2.05, -.72)); cv.strands([[e, e + A([.12, 0]), e + A([.24, 0])]], (.80, .80, .50) if gas else (.78, .74, .60), .27, .27, 1.)
    cv.strands([[H((-.9, -.6)), H((-1.4, .1)), H((-.8, .7))]], sk * .55, .42, .3, .8)
    if v['hair'] and not brute:
        m = cv.mask(spline([H(q) for q in ((-3.5, .9), (-3.5, -2.2), (-1.5, -4.2), (1., -4.2), (2.3, -3.2), (1., -2.9), (-.7, -2.3), (-1.5, -.6), (-1.7, 1.2))], 5, True)); hc = hx(v['hair']); L = cv.light(cv.normal(cv.dome(m), .2)); cv.over((L * hc * 1.1).astype(np.float32), m * .95); a = ha + 2.5; cv.fur(m, (L * hc * 1.7).astype(np.float32), (np.full_like(m, c(a)), np.full_like(m, s(a))), 1.7 if not v.get('dress') else 4.6, -cv.X, n=380, wid=.15, jit=.28, amp=.35, seed=sd, vary=.2)
    if not only: arm(p['ar'][0], False)
R_ = np.random.default_rng(5).random((8, 9)); rr = lambda i, j, a, b: a + (b - a) * R_[i, j]
def pose(k):
    if k < 8: a = k / 8 * TAU; S, C = s(a), c(a); return dict(lean=.24 + .05 * s(2 * a), hy=16.4 + .5 * abs(C), hd=.12 + .12 * S, jaw=.4, lg=[(.44 * S, .44 * S - .12 - .55 * max(0, C)), (-.44 * S, -.44 * S - .12 - .55 * max(0, -C))], ar=[(1.12 + .15 * S, 1.42 + .12 * C), (.72 - .2 * S, 1.2)])
    if k < 16: a = k / 8 * TAU; S, C = s(a), c(a); return dict(lean=.55 + .06 * s(2 * a), hy=15.6 + 1.1 * abs(C), hd=-.25, jaw=1, lg=[(.25 + .85 * S, .25 + .85 * S - .25 - 1.15 * max(0, C)), (.25 - .85 * S, .25 - .85 * S - .25 - 1.15 * max(0, -C))], ar=[(1.5 + .5 * C, 1.8 + .3 * C), (1.3 - .5 * C, 1.7 - .4 * C)])
    if k < 22: S = s((k - 16) / 6 * TAU); return dict(lean=.5, hy=14.5, hd=-.55, jaw=.9, lg=[(1.15 + .4 * S, -.25 + .2 * S), (.45 - .5 * S, -.5 - .25 * S)], ar=[(2.35 + .5 * S, 2.75 + .25 * S), (2.2 - .55 * S, 2.7 - .3 * S)])
    if k < 26: S = s((k - 22) / 4 * TAU); return dict(lean=.16, hy=16.6, hd=-.7, jaw=1, lg=[(.25, -.05), (-.2, -.3)], ar=[(2.6 + .3 * S, 2.95 - .3 * S), (2.45 - .3 * S, 2.8 + .3 * S)])
    if k < 30: j = k - 26; return dict(lean=rr(j, 0, -.5, .7), hy=16, hd=rr(j, 1, -.6, .6), jaw=.8, lg=[(rr(j, 2, -.6, 1.3), rr(j, 3, -1.4, .3)), (rr(j, 4, -1.2, .6), rr(j, 5, -1.7, 0))], ar=[(rr(j, 6, .6, 3), rr(j, 7, .8, 3.4)), (rr(j, 8, -1.8, .4), rr(j, 0, -2.2, .2))])
    if k >= 32: S = s((k - 32) / 4 * TAU); C = c((k - 32) / 4 * TAU); return dict(lean=-.12 + .04 * S, hy=16.2, hd=-.05 + .06 * C, jaw=.7, lg=[(.22 + .14 * S, .02 + .1 * S), (-.24 - .14 * S, -.42)], ar=[(2.05 + .07 * S, 3.75 + .06 * C), (1.75 - .06 * S, 3.45)])
    j = k - 30; return dict(lean=.1 - .25 * j, hy=16.5, hd=.5 if j else -.3, jaw=.5, lg=[(.15 + .3 * j, -.1 - .5 * j), (-.2, -.35)], ar=[(.5 + 1.9 * j, .3 + 2 * j), (-.4, -.1)])
def joints(p, brute=False):
    """一格里各个关节在哪（朝左，脚底中点是原点，y 朝上）：头、脖子、胯、近臂肘手、远臂肘手、近腿膝踝、远腿膝踝"""
    hip = A([p.get('hx', 0.), -p['hy']]); nz = p.get('nz', 0.); up = A([s(p['lean']), -c(p['lean'])]); sid = A([-up[1], up[0]]); neck = hip + up * 11.5; sh = neck - up * 1.9; ha = p['lean'] * .7 + p['hd']; hd = neck + A([s(ha), -c(ha)]) * 3.7 + (A([3.4, -.4]) if brute else 0); P = [hd, neck, hip]
    for i in (0, 1): o = sh + sid * (.5 if i else -.6) * (2.6 if brute else 1) * (1 - nz) + A([0, (-1.2 if i else 1.2) * nz]); a, b = p['ar'][i]; k = o + A([s(a), c(a)]) * 6.4; P += [k, k + A([s(b), c(b)]) * 6.4]
    for i in (0, 1): o = hip + sid * (.7 if i else -.4) * (1.6 if brute else 1) * (1 - nz) + A([0, (-1.3 if i else .9) * nz]); a, b = p['lg'][i]; k = o + A([s(a), c(a)]) * 8.6; P += [k, k + A([s(b), c(b)]) * 8.2]
    return [[round(-float(q[0]), 2), round(-float(q[1]), 2)] for q in P]
def part(cv, v, B, sd, name, gas=False, brute=False):
    """一块零件：上头的关节在 (0,-9)，朝下伸；身子的胯在 (0,6) 朝上；头的脖子在 (0,5)"""
    sk = SK[v['skin']] * (A([.88, .93, .74]) if gas else 1.); top, bot = hx(v['top']), hx(v['bot']); far = name.endswith('F'); t = .58 if far else 1.; n = name.rstrip('F'); o = A([0., -9.]); at = lambda y, x=0.: [x, -9. + y]
    if n in ('uarm', 'farm'):
        W = B['arm']; sl = v['sl']
        if n == 'uarm': cloth(cv, [tube([[*at(-.3), W[0]], [*at(3.2), W[0] * .98], [*at(6.4), W[1] * 1.04]])], top, t, sd + 21 + far)
        else: cloth(cv, [tube([[*at(0), W[1] * 1.02], [*at(3.2), W[1]], [*at(6.4), W[2] if sl else W[2] * .82]])], top if sl else sk, t, sd + 22 + far, skin=not sl, blood=0 if sl else .55); hand(cv, A(at(6.4)), 0., B['hand'], sk, t, sd + 41)
    elif n in ('thigh', 'shin'):
        W = B['leg']; col = sk if v.get('dress') else bot
        if n == 'thigh': cloth(cv, [tube([[*at(.3 if brute else -.4), W[0]], [*at(4.3), W[0] * .96], [*at(8.6), W[1] * 1.04]])], col, t, sd + 11 + far)
        else:
            cloth(cv, [tube([[*at(0), W[1] * 1.03], [*at(4.1), W[1]], [*at(8.2), W[2] * 1.16]])], col, t, sd + 12 + far); w = W[2]; e = A(at(8.2)); cloth(cv, [spline([e + A([x * w, y * w]) for x, y in SHOE], 5, True)], A([.185, .135, .105]), t * 1.25, sd + 30, .1)
    else:
        p = dict(lean=0., hy=0., hd=0., jaw=.75, lg=[(0, 0)] * 2, ar=[(0, 0)] * 2)
        draw(cv, v, p, B, sd, gas, brute, only=n)
ZK, UP = 2.4, 2
ZD = 2.                      # 倒地的格子一单位几像素
def one(q):
    kind, v, k = q; K = ZK * (1.35 if kind == 'b' else 1.); n = round(60 * K); cv = Canvas((-30, -48, 30, 12.4), K * UP, 3); p = pose(k)
    if kind == 'b': p = brutep(k); draw(cv, BV, p, BRUTE, 91, brute=True)
    elif kind == 'g': draw(cv, GV, p, GB, 33, gas=True)
    else: draw(cv, V[v], p, BODY, 100 + v * 57)
    return down(cv, n)
DW = (-48, -48, 48, 28)      # 倒地的动作画在多大一块上，原点是 (0,0)
def oned(q):
    kind, v, name, j = q; br, gas = kind == 'b', kind == 'g'; K = ZD * (1.62 if br else 1.); B = BRUTE if br else GB if gas else BODY; p = D.frames(name, B, br)[j]; W, H = round(96 * K / 2) * 2, round(76 * K / 2) * 2
    cv = Canvas(DW, W * UP / 96, 3); draw(cv, BV if br else GV if gas else V[v], p, B, 91 if br else 33 if gas else 100 + v * 57, gas, br); return down(cv, W, H)
def down(cv, n, m=None):
    m = m or n; im = np.asarray(cv.image(), np.float32)[:m * UP, :n * UP] / 255; pre = im.copy(); pre[..., :3] *= im[..., 3:]; pre = pre.reshape(m, UP, n, UP, 4).mean((1, 3)); al = pre[..., 3:]; return (np.clip(np.dstack([pre[..., :3] / np.maximum(al, 1e-4), al]), 0, 1) * 255 + .5).astype(np.uint8)[:, ::-1]
BV = dict(top='#5d5348', bot='#343841', hair=None, sl=0, skin=3); GV = dict(top='#5a5c44', bot='#3b3a33', hair='#2a2622', sl=0, skin=4); GB = dict(BODY, tor=(3.6, 4.4, 4.4, 3.2), arm=(1.7, 1.4, 1.05))
def brutep(k): p = pose(k); return dict(p, lean=p['lean'] * .8 + (.2 if k < 16 else 0), hd=p['hd'] + .1, lg=[(a * .8, b * .8) for a, b in p['lg']])
PN = ['head', 'torso', 'uarm', 'farm', 'thigh', 'shin', 'uarmF', 'farmF', 'thighF', 'shinF']; PC = 26   # 零件一格 26×26 单位（大块头也是，画的时候按 1.35 倍的精度）
def onep(q):
    kind, v, j = q; K = ZK * (1.35 if kind == 'b' else 1.); n = round(PC * K); cv = Canvas((-PC / 2, -PC / 2, PC / 2, PC / 2 + .5), n * UP / PC, 3); part(cv, dict(b=BV, g=GV).get(kind) or V[v], dict(b=BRUTE, g=GB).get(kind) or BODY, dict(b=91, g=33).get(kind) or 100 + v * 57, PN[j], kind == 'g', kind == 'b'); a = down(cv, n)
    if kind == 'n' and j == 1 and V[v].get('dress'):      # 裙子比一格长，下摆撕成一条条的，不留一道平口
        rg = np.random.default_rng(7); h = np.repeat(rg.integers(1, 9, n // 3 + 1), 3)[:n]
        for x in range(n): a[n - h[x] - 1:, x, 3] = 0
    return a
if __name__ == '__main__':
    import json; W = [('n', v) for v in range(8)] + [('g', 0), ('b', 0)]; NF = 36; J = [(*w, k) for w in W for k in range(NF)]; JP = [(*w, j) for w in W for j in range(10)]; t = time.time(); test = '联系图' in sys.argv
    if test: J = [(*w, k) for w in W for k in (2, 11, 32, 34)]
    with Pool(min(int(os.environ.get('NP', 12)), len(J))) as P: F = P.map(one, J, chunksize=2); FP = P.map(onep, JP, chunksize=2)
    print(len(F), len(FP), round(time.time() - t, 1), '秒'); g = lambda a, m: Image.fromarray(a, 'RGBA').resize((int(a.shape[1] * m), int(a.shape[0] * m)), 1)
    if test:
        im = Image.new('RGB', (1500, 1350), (96, 100, 108)); m = 1.
        for i, a in enumerate(F): q = g(a, m if i < 36 else .74); im.paste(q, (i // 4 * 150, i % 4 * 150), q)
        for i, a in enumerate(FP): q = g(a, 1.1 if i < 90 else .8); im.paste(q, (i // 10 * 150 + (i % 10 % 2) * 72, 610 + i % 10 // 2 * 142), q)
        im.save(sys.argv[1], quality=92); sys.exit()
    n, N, pc, C = round(60 * ZK), round(60 * ZK * 1.35), round(PC * ZK), round(PC * ZK * 1.35); COL = 18; R0 = 9 * NF // COL; RB = -(-NF // 13); H = R0 * n + RB * N + 5 * pc + C; M = np.zeros((H, COL * n, 4), np.uint8)
    for i, a in enumerate(F[:9 * NF]): M[i // COL * n:i // COL * n + n, i % COL * n:i % COL * n + n] = a
    for i, a in enumerate(F[9 * NF:]): y, x = R0 * n + i // 13 * N, i % 13 * N; M[y:y + N, x:x + N] = a
    y0 = R0 * n + RB * N
    for i, a in enumerate(FP[:90]): y, x = y0 + i // 20 * pc, i % 20 * pc; M[y:y + pc, x:x + pc] = a
    for i, a in enumerate(FP[90:]): M[y0 + 5 * pc:y0 + 5 * pc + C, i * C:i * C + C] = a
    # 倒地的：同一格十个样子裁一样大，一个样子排一块，一块块往下摞
    JD = [(*w, nm, j) for w in W for nm in D.ORDER for j in range(D.COUNT[nm])]; nd = len(JD) // 10
    with Pool(min(int(os.environ.get('NP', 12)), 12)) as P: FD = P.map(oned, JD, chunksize=3)
    print(len(FD), round(time.time() - t, 1), '秒'); out = {}; Y0 = M.shape[0]; sheets = [M]; WW = M.shape[1]
    for key, vs in (('n', range(9)), ('b', range(9, 10))):
        K = ZD * (1.62 if key == 'b' else 1.); R = []; x = y = row = 0
        for j in range(nd):
            al = np.max([FD[v * nd + j][..., 3] for v in vs], 0) > 5; ys, xs = np.where(al); a, b, c0, d = max(0, ys.min() - 1), ys.max() + 2, max(0, xs.min() - 1), xs.max() + 2; w, h = d - c0, b - a
            if x + w > WW: x = 0; y += row; row = 0
            R.append([int(q) for q in (x, y, w, h)] + [round((c0 + w / 2) / K - 48, 2), round(48 - (a + h / 2) / K, 2), int(a), int(c0)]); x += w; row = max(row, h)
        BH = int(y + row); S = np.zeros((BH * len(vs), WW, 4), np.uint8)
        for i, v in enumerate(vs):
            for j, (x, y, w, h, _, _, a, c0) in enumerate(R): S[i * BH + y:i * BH + y + h, x:x + w] = FD[v * nd + j][a:a + h, c0:c0 + w]
        out[key] = dict(y=int(Y0), h=BH, f=[r[:6] for r in R]); sheets.append(S); Y0 += BH * len(vs)
    M = np.vstack(sheets); Image.fromarray(M, 'RGBA').save(sys.argv[1], quality=86, alpha_quality=92, method=5); print(M.shape, os.path.getsize(sys.argv[1]) // 1024, 'KB'); cl = {}; k = 0
    for nm in D.ORDER: cl[nm] = [k, D.COUNT[nm]]; k += D.COUNT[nm]
    dj = lambda B, br: [joints(p, br) for nm in D.ORDER for p in D.frames(nm, B, br)]
    json.dump(dict(n=n, N=N, c=pc, C=C, col=COL, nf=NF, y=y0, pose=[joints(pose(k)) for k in range(NF)], poseB=[joints(brutep(k), True) for k in range(NF)], fps=D.FPS, clips=cl, dn=out['n'], db=out['b'], dpose=dj(BODY, False), dposeB=dj(BRUTE, True)), open(os.path.splitext(sys.argv[1])[0] + '.json', 'w'), separators=(',', ':'))
