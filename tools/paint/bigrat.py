"""站着的大鼠。骨架 → 轮廓 → 体积 → 光 → 毛。比例照真公鼠：蛋形的厚身子，头接在厚脖子上，耳朵小，后脚掌跟小腿一样长，尾巴跟身子一样长；头略放大，胳膊加壮好拿东西。"""
import math, sys
import numpy as np
from brush import *
R = math.radians; A = np.array
CAST = {
    'dd': dict(coat=(.955, .935, .905), size=1., rb=[14.5, 22.5, 23, 20.3, 16.6, 14], rf=[15.5, 23, 27, 22.5, 17, 13], seg=[16, 14.5, 15, 12.5, 10], head=1.1, muzzle=.87, seed=3),
    'ny': dict(coat=(.655, .545, .45), size=1.07, rb=[14, 21, 21.5, 19, 16.2, 14.4], rf=[15, 22, 25, 21.5, 17, 13.6], seg=[17.5, 16.5, 16.5, 13.5, 10.5], head=1.1, muzzle=1.06, seed=11),
    'hui': dict(coat=(.47, .50, .56), size=.98, rb=[13.5, 20.5, 20.8, 18.6, 15.6, 13.4], rf=[14.5, 21, 24, 20.6, 16, 12.6], seg=[16.5, 15.5, 15.5, 12.5, 10], head=1.08, muzzle=.98, seed=23, mark='self', back=(.36, .385, .44), muz=(.60, .62, .66), gear=('belt',)),
    'hei': dict(coat=(.215, .20, .215), size=1.02, rb=[14, 21.8, 22.2, 19.6, 16.2, 14], rf=[15, 22.2, 26, 21.8, 16.8, 13.2], seg=[16.5, 15, 15.5, 12.5, 10], head=1.1, muzzle=.93, seed=31, mark='berk', back=(.13, .12, .135), muz=(.33, .31, .32), gear=('strap',)),
    'zong': dict(coat=(.575, .43, .29), size=1., rb=[13.5, 20.6, 21, 18.8, 15.8, 13.6], rf=[14.5, 21.2, 24.4, 20.8, 16.2, 12.8], seg=[17, 16, 16, 13, 10.2], head=1.08, muzzle=1.02, seed=43, mark='agouti', back=(.38, .27, .175), muz=(.70, .58, .45), gear=('satchel',)),
    'tou': dict(coat=(.235, .195, .175), size=1., rb=[14, 21.6, 22, 19.4, 16, 13.8], rf=[15, 22, 25.6, 21.6, 16.6, 13], seg=[16.2, 15, 15.2, 12.6, 10], head=1.08, muzzle=.95, seed=53, mark='hood', back=(.16, .13, .12), muz=(.36, .31, .28), gear=('strap',)),
    'xian': dict(coat=(.845, .765, .655), size=1.01, rb=[13.8, 21, 21.4, 19, 15.8, 13.6], rf=[14.8, 21.6, 24.8, 21, 16.2, 12.8], seg=[16.8, 15.6, 15.6, 12.8, 10.2], head=1.08, muzzle=1., seed=61, mark='self', back=(.74, .64, .52), muz=(.36, .265, .21), rump=(.50, .39, .31), gear=('belt',)),
    'xiang': dict(coat=(.795, .665, .545), size=.98, rb=[13.6, 20.6, 21, 18.8, 15.6, 13.4], rf=[14.6, 21.2, 24.2, 20.6, 16, 12.6], seg=[16.6, 15.4, 15.4, 12.6, 10], head=1.09, muzzle=.96, seed=71, mark='berk', back=(.70, .56, .44), muz=(.86, .76, .66), gear=('satchel',)),
    'lan': dict(coat=(.335, .375, .445), size=1.02, rb=[14, 21.4, 21.8, 19.4, 16, 13.8], rf=[15, 22, 25.4, 21.4, 16.6, 13], seg=[16.6, 15.4, 15.6, 12.8, 10.2], head=1.09, muzzle=1., seed=83, mark='berk', back=(.235, .265, .33), muz=(.45, .48, .54), gear=('strap',)),
}
CAST['x'] = dict(CAST['hui'], coat=(0, 0, 0, 1, 0, 0, 0, 0), mark='x', gear=('strap',))      # 帮手：只画明暗，毛色在游戏里上（src/coats.js）
ZONE = dict(belly=(0, 0, 0, 0, 1, 0, 0, 0), trunk=(0, 0, 0, 0, 0, 1, 0, 0), back=(0, 0, 0, 1, 0, 0, 1, 0), muz=(0, 0, 0, 1, 0, 0, 0, 1))
for k, v in CAST.items(): v.setdefault('mark', k); v.setdefault('gear', ('belt',) if k == 'dd' else ('satchel',))
SKIN = A([.80, .605, .555]); WHITE = A([.955, .94, .905])
REST = dict(hx=-2., hy=-22., lean=0., bend=0., hr=9., hdx=0., hdy=0., an=(25., -59.), af=(32., -62.), en=1, fn=(-1., 0.), ff=(11., -3.4), han=None, haf=None, grip=.75, eye=1., tail=None, mouth=0., ear=0., rn=0., rf=0., breath=0.)
BASE = [R(-7), R(6), R(17), R(22), R(21)]
HEAD = [(-17.5, 3), (-15.5, -7), (-8, -13.2), (1, -14.6), (8.5, -13), (14.5, -9.8), (21, -7.4), (26.8, -5.8), (30.2, -3.2), (31, 1.6), (30, 7.4), (26.6, 11.6), (19.6, 14.2), (11, 16.6), (1, 18), (-9, 16.6), (-16, 11)]

def ik(a, b, l1, l2, s):
    a, b = A(a, float), A(b, float); d = b - a; L = np.hypot(*d); k = max(1, L / (l1 + l2) * 1.003); l1 *= k; l2 *= k; t = math.atan2(d[1], d[0]) + s * math.acos(max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))); return a + l1 * A([math.cos(t), math.sin(t)])

def paint(cv, who, pose=None, left=False, prop=None):
    c = CAST[who]; p = {**REST, **(pose or {})}; sd = c['seed']; rng = np.random.default_rng(sd)
    # ---- 骨架 ----
    sp = [A([p['hx'], p['hy']])]; an = []
    for i, l in enumerate(c['seg']): a = BASE[i] + p['lean'] + p['bend'] * i / 4; an.append(a); sp.append(sp[-1] + l * A([math.sin(a), -math.cos(a)]))
    sp = A(sp); an = A([an[0], *an]); nr = np.c_[np.cos(an), np.sin(an)]; rb, rf = A(c['rb'], float), A(c['rf'], float); bk = A([1, 1, 1, .8, .3, 0]) * p['breath'] * .02 + 1; rb, rf = rb * bk, rf * bk; cv.org = (p['hx'], p['hy'])
    hd = sp[-1] + A([math.sin(an[-1] + .25), -math.cos(an[-1] + .25)]) * 7.5 + A([p['hdx'], p['hdy']]); hr = R(p['hr']); hs = c['head']; ch, sh = math.cos(hr), math.sin(hr); HM = lambda q: (A(q, float) * hs) @ A([[ch, sh], [-sh, ch]]) + hd
    at = lambda i, u: sp[i] + nr[i] * (u * (rf[i] if u > 0 else rb[i]))
    # 身子轮廓：背一条弧，肚子一条弧
    bot = sp[0] + A([-math.sin(an[0]), math.cos(an[0])]) * 5.5
    body = spline([at(0, -.96), at(1, -1), at(2, -1), at(3, -1), at(4, -1), at(5, -1), HM((-12, -8)), HM((-2, -4)), HM((2, 10)), at(5, .9), at(4, 1), at(3, 1), at(2, 1), at(1, 1), at(0, 1.02), bot + nr[0] * 6, bot - nr[0] * 6], 12, True)
    # 腿：大腿就是身子的肉，下面收成一截小腿
    def leg(f, hipu, k=1., rot=0.):
        f = A(f, float); q = R(rot); ank = f + A([-.5 * math.cos(q) + 5.4 * math.sin(q), -.5 * math.sin(q) - 5.4 * math.cos(q)]); hip = at(1, hipu) + A([0, 2]); kn = ik(hip, ank, 18.5, 18.5, -1); return tube([[*hip, 15.8 * k], [*((hip + kn) / 2 + A([.2, .5])), 12.8 * k], [*kn, 8.4 * k], [*((kn * .5 + ank * .5) + A([-1.2, 0])), 5.6 * k], [*ank, 3.9 * k]]), hip, kn, ank
    LN, hipn, knn, ankn = leg(p['fn'], .22, 1., p['rn']); LF, hipf, knf, ankf = leg(p['ff'], .1, .94, p['rf'])
    SN, SF = at(3, .38) + A([0, -4]), at(4, .75) + A([0, 4]); HN, HF = A(p['an'], float), A(p['af'], float)
    # ---- 颜色 ----
    nz = cv.noise(2.2, sd); nz2 = cv.noise(.8, sd + 1); wob = lambda m, k=1.: np.clip((nd.gaussian_filter(m, .5 * cv.S) - .5) * 3.2 + .5 + (nz * .16 + nz2 * .12) * k, 0, 1)
    pol = lambda q: wob(cv.mask(spline([at_(t, u) for t, u in q], 10, True)))
    def at_(t, u): i = min(4, max(0, int(t))); k = t - i; return at(i, u) * (1 - k) + at(i + 1, u) * k
    alb = np.ones((cv.H, cv.W, cv.C), np.float32) * A(c['coat'], np.float32); mixc = lambda a, b, m: a * (1 - m[..., None]) + A(b, np.float32) * m[..., None]
    if who == 'dd':
        alb = mixc(alb, (.93, .885, .82), np.clip(cv.blob(*at(1, -.7), 16, 18) * .45, 0, 1)); w = .2 if left else 0; q = [(3.55, -1.1), (3.62, -.74 + w), (3.4, -.5 + w), (3.2, -.36 + w), (2.95, -.44 + w), (2.86, -.72 + w), (2.98, -1.1)]; alb = mixc(alb, (.40, .405, .43), np.clip(pol(q), 0, 1) * .93)
        for t, u, r in ((1.35, .78, 1.5), (1.05, .9, 1.2), (.75, .72, 1.6)): x, y = at_(t, u); alb = mixc(alb, (.5, .5, .53), cv.blob(x, y, r, r * 1.5, .4) * .75)
    elif who == 'x':
        alb = mixc(alb, ZONE['back'], np.clip(cv.blob(*at(2, -1.), 12, 46, .1) * .9, 0, 1)); alb *= (1 + nz2[..., None] * .045)
        alb = mixc(alb, ZONE['trunk'], pol([(2.75, 1.5), (2.55, .7), (2.45, .1), (2.5, -.5), (2.35, -.74), (1.6, -.8), (.5, -.72), (-.2, -.9), (-.3, 0), (0, 1.5), (1.5, 1.6)])); alb = mixc(alb, ZONE['belly'], pol([(3.9, 1.4), (3.6, .72), (2.7, .5), (1.6, .42), (.6, .4), (0, .3), (0, 1.4), (1.5, 1.5)]))
    elif c['mark'] != 'ny':
        alb = mixc(alb, c['back'], np.clip(cv.blob(*at(2, -1.), 12, 46, .1) * .9, 0, 1)); alb *= (1 + nz2[..., None] * (.09 if c['mark'] == 'agouti' else .03))
        if c.get('rump'): alb = mixc(alb, c['rump'], np.clip(cv.blob(*at(0, -.7), 13, 15) * .8, 0, 1))
        if c['mark'] == 'hood': alb = mixc(alb, WHITE, pol([(2.75, 1.5), (2.55, .7), (2.45, .1), (2.5, -.5), (2.35, -.74), (1.6, -.8), (.5, -.72), (-.2, -.9), (-.3, 0), (0, 1.5), (1.5, 1.6)]))
        elif c['mark'] != 'self': alb = mixc(alb, (.80, .74, .64) if c['mark'] == 'agouti' else WHITE, pol([(3.9, 1.4), (3.6, .72), (2.7, .5), (1.6, .42), (.6, .4), (0, .3), (0, 1.4), (1.5, 1.5)]))
    else:
        alb = mixc(alb, (.50, .40, .325), np.clip(cv.blob(*at(2, -1.), 11, 46, .1) * .8, 0, 1)); alb *= (1 + nz2[..., None] * .035)
        belly = pol([(3.05, 1.3), (2.95, .6), (2.5, .22), (1.6, .14), (.6, .1), (-.0, .0), (0, 1.4), (1.5, 1.5)]); alb = mixc(alb, WHITE, belly)
        if not left: alb = mixc(alb, WHITE, pol([(2.6, .7), (2.72, .1), (2.75, -.35), (2.45, -.62), (1.8, -.62), (1., -.5), (.35, -.2), (.1, .3), (1.4, .8)]))
        else: alb = mixc(alb, WHITE, np.maximum(pol([(3.1, .5), (3.35, -.1), (3.4, -.74), (3.1, -.8), (2.75, -.2), (2.5, .5)]), pol([(1.9, .5), (2.15, -.1), (2.2, -.66), (1.98, -.7), (1.7, -.1), (1.5, .5)])))
    grime = np.clip(nd.gaussian_filter(cv.noise(5, sd + 40) * .5 + cv.noise(1.6, sd + 41) * .35, .3 * cv.S) - .28, 0, .6) * (.55 + .75 * np.clip((cv.Y + 62) / 40, 0, 1)) + .30 * np.clip((cv.Y + 26) / 20, 0, 1); alb = alb * (1 - np.clip(grime, 0, .55)[..., None] * (1 - cv.pad(A([.60, .55, .50], np.float32), .56)))
    # ---- 尾巴 ----
    T = p['tail'] or [(*at(0, -.62), 5.2), (at(0, -1)[0] - 9, -8.5, 4.7), (at(0, -1)[0] - 25, -4.6, 4.1), (at(0, -1)[0] - 45, -3.4, 3.4), (at(0, -1)[0] - 63, -6, 2.6), (at(0, -1)[0] - 77, -14, 1.8), (at(0, -1)[0] - 84, -25, 1.1), (at(0, -1)[0] - 84, -34, .7)]
    m = cv.mask(tube(T)); z = cv.dome(m); q = spline(T, 26); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))]; near = nearest(cv, q[:, :2], m); s = d[near]
    ring = .5 + .5 * min(1., max(0., (1.35 * cv.S - 3.2) / 4)) * np.sin(s * 2 * math.pi / 1.35 + nz2 * .5); N = cv.normal(z + ring * .10 * m, .12); L = cv.light(N); base = A([.735, .575, .525]) * (1 - .10 * (s / d[-1])[..., None]) * (.90 + .13 * ring[..., None]); base = base * (1 + .05 * cv.noise(3, 8)[..., None]); base = base * (1 - .16 * np.clip(cv.noise(4, 9) - .2, 0, 1)[..., None]); cv.over((base * L * 1.08).astype(np.float32), m)
    cv.fur(m, (base * L * 1.25).astype(np.float32), (-np.ones_like(m), -.25 + 0 * m), 1.5, -cv.X, n=700, wid=.045, al=.4, jit=.3, seed=2)
    # ---- 远处的脚、腿、胳膊 ----
    dim = lambda L, k=.70: L * A([k * .97, k * .97, k * 1.06], np.float32)
    foot(cv, p['ff'], .97, .74, p['rf']); furpart(cv, LF, np.ones_like(alb) * A(WHITE * .97, np.float32) if who == 'ny' else np.ones_like(alb) * A(c['coat'], np.float32), dim, [(*hipf, R(100)), (*knf, R(115)), (*ankf, R(80))], 3.0, 2600, sd + 4)
    arm(cv, SF, HF, p, c, who, sd + 6, dim, True)
    for f in p.get('behind', ()): f(cv)
    # ---- 身子 ----
    mb = cv.mask(body, LN); zb = cv.dome(cv.mask(body)); zl = cv.dome(cv.mask(LN)); extra = 5.5 * cv.blob(hipn[0] + 1, hipn[1] + 1, 15, 17, .2, 3) + 4.2 * cv.blob(*(SN + A([-1.5, 2])), 8.5, 12, -.25, 2.4) + 2. * cv.blob(*at(2, .55), 13, 14) - 1.8 * cv.blob(*at(3, -.05), 6, 9, -.5)
    k = 5.; z = np.maximum(zb, zl) + np.log1p(np.exp(-np.abs(zb - zl) / k)) * k * .6 * (cv.mask(LN) * cv.mask(body)); z = nd.gaussian_filter(z + extra * np.clip(mb, 0, 1), .8 * cv.S); N = cv.normal(z, .5); L = cv.light(N)
    ao = 1 - .42 * cv.blob(*(HM((3, 21))), 16, 8.5, hr) - .20 * cv.blob(knn[0] - 1, knn[1] - 13, 13, 3.6, -.55); L = L * ao[..., None].astype(np.float32); cv.under(mb, 0, .6, .7, .5); cv.under(mb, .5, 2, 3, .3)
    foot(cv, p['fn'], 1., 1., p['rn'])
    lit = alb * cv.lum(L); cv.over(lit * .84, mb * (nd.gaussian_filter(mb, .3 * cv.S) > .5))
    fl = field(cv, [(*at(5, -.9), an[5] + R(100)), (*at(4, -1), an[4] + R(98)), (*at(3, -1), an[3] + R(102)), (*at(2, -1), an[2] + R(100)), (*at(1, -1), R(100)), (*at(0, -1), R(108)), (*at(4, 0), an[4] + R(94)), (*at(3, .2), an[3] + R(90)), (*at(2, .3), R(88)), (*at(1, .3), R(80)), (*at(4, 1), R(88)), (*at(3, 1), R(82)), (*at(2, 1), R(88)), (*at(1, 1), R(102)), (*at(0, 1), R(115)), (*knn, R(118)), (*ankn, R(88))])
    fl = splay(fl, N, .24); ln = 2.3 + 2.3 * np.clip((-20 - cv.Y) / 24, 0, 1); ln = ln * (1 - .6 * cv.blob(*ankn, 7, 7)) * (1 + .15 * cv.blob(*at(1, -.8), 16, 20))
    cv.fur(mb, lit * .93, fl, ln, -cv.Y, 9000, .42, .10, 3.6, al=.5, seed=sd, vary=.075, amp=.2); cv.fur(mb, lit * 1.045, fl, ln * .92, -cv.Y, 30000, .14, .13, 2.8, al=.72, seed=sd + 1, vary=.095, amp=.2)
    STRAP[:] = [lit, fl]
    if p.get('gear', 1): {'belt': belt, 'satchel': satchel, 'strap': bandolier}[c['gear'][0]](cv, at_, mb, sd)
    if p.get('straps'): strap(cv, [at_(4.4, -1.), at_(4.42, -.45), at_(4.1, .1), at_(3.5, .22), at_(2.9, -.1), at_(2.5, -.6), at_(2.35, -1.)], 2.1, (.33, .30, .22), sd, mb)      # 背罐的带子
    head(cv, who, c, p, HM, hr, hs, alb, sd, left)
    for f in p.get('hold', ()): f(cv)
    if p.get('prop') == 'shell': PROP['a'] = p.get('pa', -1.15); PROP['k'] = p.get('pk', 1.32); shell(cv, HN, HF)
    if p.get('prop') == 'bit': q = (HN + HF) / 2 + A([4.5, -4.5]); skin(cv, [spline([q + A(v) for v in ((-5, 1), (-3.4, -3.6), (.6, -5), (4.6, -3), (5, 1.4), (2, 4.4), (-2.6, 4))], 8, True)], 1.05, .12, A([.93, .86, .66]), .3, .5)
    if p.get('part') == 'back': return
    if p.get('part') == 'front': cv.rgb[:] = 0; cv.a[:] = 0
    arm(cv, SN, HN, p, c, who, sd + 8, lambda L: L, False, lit)
    for f in p.get('front', ()): f(cv)
    return dict(HM=HM, hd=hd, SN=SN, SF=SF, sp=sp)

STRAP = [None, 0]
def tuft(cv, q, w, mb, lit, fl, sd): # 带子边上压着的毛翻出来一点
    m = cv.mask(tube(np.c_[q[::8], np.full(len(q[::8]), w + .9)], False)) - cv.mask(tube(np.c_[q[::8], np.full(len(q[::8]), w)], False)); cv.fur(np.clip(m, 0, 1) * mb, lit * 1.05, fl, 1.9, -cv.Y, 900, .13, .25, 2, al=.7, seed=sd + 50)
def strap(cv, q, w, col, sd, mb, stitch=True):
    q = spline(q, 16); poly = tube(np.c_[q[::8], np.full(len(q[::8]), w)], False); m = cv.mask(poly) * np.clip(nd.gaussian_filter(mb, .5 * cv.S) * 3 - 1.1, 0, 1);  N0 = cv.normal(cv.dome(m) * .3 + 3 * nd.gaussian_filter(m, .3 * cv.S) * 0, .2); near = nearest(cv, q, m); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; e = ((cv.X - q[near, 0]) * -T[near, 1] + (cv.Y - q[near, 1]) * T[near, 0]) / w; s_ = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))][near]
    wear = np.clip(np.abs(e) - .62, 0, 1) * 1.5 + np.clip(cv.noise(1.1, sd) * .5 - .25, 0, 1) * .5; b = A(col, np.float32) * (1 + .10 * cv.noise(.5, sd + 1)[..., None]) ; b = b * (1 - wear[..., None]) + (A(col) * 1.55 + .05) * wear[..., None]; L = cv.light(N0) * (1 - .35 * np.clip(np.abs(e) - .8, 0, 1) * 5)[..., None].clip(.6, 1)
    if stitch: b = b * (1 - .55 * ((np.abs(np.abs(e) - .74) < .07) & (np.sin(s_ * 5.2) > -.1))[..., None])
    cv.under(m, .1, .9, .6, .62); cv.over((b * L * 1.05).astype(np.float32), m); tuft(cv, q, w, mb, *STRAP, sd); return q, T
def flat(cv, poly, col, puff, bump, under): # 软的、扁的东西：只在边上鼓一点
    m = cv.mask(poly); z = np.minimum(cv.dome(m), 3.2) * puff * 1.6 + bump; L = cv.light(cv.normal(z, .22)); cv.under(m, 0, .35, .35, .5); cv.under(m, -.3, 1.4, 1.4, under * .55); cv.over((col * L * 1.08).astype(np.float32), m)
def belt(cv, at_, mb, sd):
    q, T = strap(cv, [at_(1.74, -.99), at_(1.63, -.7), at_(1.48, -.2), at_(1.42, .3), at_(1.46, .72), at_(1.56, .985)], 2.9, (.27, .165, .10), sd, mb); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k = 3.
    while k < d[-1] - 4: # 一颗颗弹壳，插在皮环里
        i = int(np.searchsorted(d, k)); c, t = q[i], T[i]; n = A([-t[1], t[0]]); u = k / d[-1]; sq = math.sqrt(max(.08, 1 - (2 * u - 1) ** 2 * .9)); r = 1.12 * (.45 + .55 * sq); hi = -n if n[1] > 0 else n; br = A([.60, .435, .20]) * (.78 + .3 * ((i * 7) % 5) / 5)
        skin(cv, [tube([[*(c + hi * 3.7), r], [*(c - hi * 3.4), r]])], 1., .06, br, .12, .55); skin(cv, [tube([[*(c + hi * 6.6), .28 * r], [*(c + hi * 5.2), .72 * r], [*(c + hi * 3.8), .9 * r]])], 1., .04, A([.47, .31, .235]), .12, .4)
        skin(cv, [tube([[*(c + hi * .9 - t * r * 1.1), .95], [*(c + hi * .9 + t * r * 1.1), .95]])], .9, .05, A([.30, .185, .11]), .12, .45); k += 1.5 + 2. * sq
def bandolier(cv, at_, mb, sd): q, T = strap(cv, [at_(4.5, .15), at_(3.8, -.2), at_(3., -.5), at_(2.2, -.78), at_(1.6, -.97)], 2.6, (.30, .19, .12), sd, mb); [skin(cv, [tube([[*(q[i] - A([-T[i][1], T[i][0]]) * 2.9), 1.], [*(q[i] + A([-T[i][1], T[i][0]]) * 2.9), 1.]])], 1., .05, A([.60, .435, .20]), .12, .5) for i in range(8, len(q) - 6, 7)]
def satchel(cv, at_, mb, sd):
    strap(cv, [at_(4.5, .25), at_(3.9, -.12), at_(3.1, -.42), at_(2.3, -.62), at_(1.7, -.72)], 2.1, (.36, .315, .215), sd, mb); a, b = A(at_(1.75, -1.1)), A(at_(1.6, -.12)); d = b - a; d /= np.hypot(*d); n = A([-d[1], d[0]]); P = lambda x, y: a + d * x + n * y; w = np.hypot(*(b - a)); C = A([.43, .385, .27])
    bag = spline([P(.5, 0), P(w * .5, -1), P(w - .5, 0), P(w + 1., 9), P(w - .5, 17.5), P(w * .5, 18.8), P(1, 17.5), P(-1., 9)], 10, True); z = lambda c: 0
    X = (cv.X - a[0]) * d[0] + (cv.Y - a[1]) * d[1]; Y = (cv.X - a[0]) * n[0] + (cv.Y - a[1]) * n[1]; wv = 1 + .07 * np.sin(X * 11) * np.sin(Y * 11); ds = cv.noise(1.4, sd + 5); C0 = C; C = (C * wv[..., None] * (1 + .045 * ds[..., None]) * (1 - .22 * np.clip(Y / 18 - .55, 0, 1)[..., None])).astype(np.float32); flat(cv, bag, C, .42, ds * .035 + .16 * np.sin(X * .7 + ds) * np.clip(Y / 9 - 1, 0, 1), .6); fl = spline([P(-.2, -.6), P(w * .5, -1.8), P(w + .4, -.6), P(w + 1.2, 5), P(w - .2, 9.6), P(w * .5, 11.4), P(1, 9.6), P(-1., 5)], 10, True); flat(cv, fl, C * 1.08, .30, ds * .035, .7); e = np.clip(cv.mask(fl) - cv.mask(fl, soft=.45) + .02, 0, 1); cv.over(cv.ones() * A([.60, .555, .43], np.float32), e * .75)
    cv.strands([[P(1.2, 8.6), P(w * .5, 10.2), P(w - 1.2, 8.6)], [P(0.4, 5), P(.4, 1)], ], (.24, .20, .13), .16, .16, .6); skin(cv, [tube([[*P(w * .5, 6.5), 1.5], [*P(w * .5, 13), 1.5]])], 1., .06, A([.30, .185, .11]), .15, .5); skin(cv, [tube([[*P(w * .5 - 1.3, 10.6), .8], [*P(w * .5 + 1.3, 10.6), .8]])], 1., .02, A([.52, .42, .24]), .12, .5)

def shell(cv, HN, HF): # 迫击炮弹，抱在两只手中间
    k = PROP.get('k', 1.32); c = (HN + HF) / 2 + A([1.5, -5.5 * k / 1.32]); a = PROP.get('a', -1.15); d = A([math.cos(a), math.sin(a)]); n = A([-d[1], d[0]]); O = A([.335, .355, .255]); P = lambda x, y=0: c + (d * x + n * y) * k
    for y in (-2.6, 0, 2.6): flat(cv, A([P(-19, y - .4), P(-19, y + .4), P(-12.5, y * .5 + .5), P(-12.5, y * .5 - .5)]), O * .7, .3, 0, .3)
    skin(cv, [tube([[*P(-18.5), 2.24 * k / 1.32], [*P(-11), 2.24 * k / 1.32]])], .9, .06, O * .8, .15, .5); skin(cv, [tube([[*P(-11.5), 2.77 * k / 1.32], [*P(-6), 6.47 * k / 1.32], [*P(1), 7.92 * k / 1.32], [*P(7), 6.86 * k / 1.32], [*P(12), 4.09 * k / 1.32], [*P(14.6), 1.98 * k / 1.32]])], 1., .06, O, .2, .6); skin(cv, [tube([[*P(12.6), 3.17 * k / 1.32], [*P(16.4), 1.72 * k / 1.32], [*P(17.6), 0.92 * k / 1.32]])], 1., .05, A([.52, .40, .22]), .15, .4)
    b = cv.mask(A([P(3.4, -6.4), P(5., -6.2), P(5., 6.2), P(3.4, 6.4)])) * cv.mask(tube([[*P(-6), 6.47 * k / 1.32], [*P(1), 7.92 * k / 1.32], [*P(7), 6.86 * k / 1.32]])); cv.over((cv.ones() * A([.60, .44, .17]) * (.55 + .5 * np.clip(-(((cv.X - c[0]) * n[0] + (cv.Y - c[1]) * n[1]) * np.sign(n[1])) / 6 + .5, 0, 1))[..., None]).astype(np.float32), b)
PROP = {}

def nearest(cv, q, m):
    from scipy.spatial import cKDTree
    out = np.zeros(m.shape, int); ys, xs = np.nonzero(m > 0); out[ys, xs] = cKDTree(q).query(np.c_[xs / cv.S + cv.x0, ys / cv.S + cv.y0])[1]; return out
def splay(fl, N, k): nx, ny, nz = N; w = k * np.clip(1 - nz, 0, 1) ** 1.6; x, y = fl[0] + nx * w, fl[1] + ny * w; l = np.hypot(x, y) + 1e-6; return x / l, y / l

def furpart(cv, poly, alb, tone, fpts, ln, n, sd, root=None, order=None, wid=.14, blit=None):
    m = cv.mask(poly); z = cv.dome(m); N = cv.normal(z, .4); L = cv.lum(tone(cv.light(N)).astype(np.float32)); lit = (alb * L).astype(np.float32); mm = m
    if root is not None: k = root[..., None]; lit = (lit * k + blit * (1 - k)).astype(np.float32)
    mm = m if root is None else m * np.clip(root * 2.2, 0, 1); sh = m if root is None else m * root ** 1.3; cv.under(sh, 0, .5, .6, .5); cv.under(sh, -.2, 1.8, 2.4, .30); cv.over(lit * .9, mm); fl = splay(field(cv, fpts), N, .4); o = -cv.Y if order is None else order; mm = np.where(cv.rng.random(m.shape) < mm, m, 0) if root is not None else mm; cv.fur(mm, lit * .95, fl, ln, o, n // 3, .34, .14, 2.4, al=.5, seed=sd, amp=.2); cv.fur(mm, lit * 1.05, fl, ln * .9, o, n, wid, .18, 2, al=.72, seed=sd + 1, vary=.09, amp=.2)

def skin(cv, polys, tone=1., tex=.0, col=SKIN, sig=.18, under=.45, extra=None):
    cv = cv.crop(polys, 4); m = cv.mask(*polys); z = cv.dome(m) if extra is None else cv.dome(m) + extra; N = cv.normal(z, sig); L = cv.light(N, 1., 1.05); sss = np.clip(1 - N[2], 0, 1)[..., None] * A([.10, -.02, -.02]); b = col * (1 + tex * cv.noise(.5, 5)[..., None]); cv.under(m, 0, .3, .35, under); cv.over((b * L * tone * 1.1 + sss * .5 * tone).astype(np.float32), m); return m, N

def foot(cv, f, k, tone, rot=0.):
    f = A(f, float); c, s = math.cos(R(rot)), math.sin(R(rot)); P = lambda q: (A(q, float) * k) @ A([[c, s], [-s, c]]) + f
    toes = [((15, -1.9), (19.4, -2.6), (22.6, -1.5), 1.65), ((14.6, -.9), (20.6, -1.8), (24.6, -.9), 1.75), ((13.2, -.2), (19.6, -.6), (23.2, .1), 1.75), ((11, .4), (16.4, .7), (19.6, .9), 1.5)]
    sole = tube([[*P((-4.6, -3.1)), 3. * k], [*P((0, -4.2)), 3.7 * k], [*P((6, -3.2)), 3.0 * k], [*P((12.5, -1.8)), 2.8 * k], [*P((15.5, -1.2)), 2.1 * k]])
    for a, b, c_, r in toes[:2]: skin(cv, [tube([[*P(a), r * k], [*P(b), r * 1.06 * k], [*P(c_), r * .82 * k]])], tone * .93, .03, under=.5); claw(cv, P(c_), .15 + R(rot), k, tone)
    skin(cv, [sole], tone, .04, under=.35)
    for a, b, c_, r in toes[2:]: skin(cv, [tube([[*P(a), r * k], [*P(b), r * 1.06 * k], [*P(c_), r * .82 * k]])], tone, .03, under=.42); claw(cv, P(c_), .2 + R(rot), k, tone)
def claw(cv, q, a, k, tone): d = A([math.cos(a), math.sin(a)]); cv = cv.crop([A([q, q])], 5); m = cv.mask(tube([[*(q + d * .7 * k), .62 * k], [*(q + d * 2. * k), .42 * k], [*(q + d * 3. * k + A([0, .35])), .12 * k]])); cv.over(np.ones((cv.H, cv.W, 3), np.float32) * A([.80, .72, .64]) * tone, m)

def hand(cv, H, a, grip, k, tone, back, far=False):
    H = A(H, float); c, s = math.cos(a), math.sin(a); P = lambda q: (A(q, float) * k) @ A([[c, s], [-s, c]]) + H
    # 手背一小片白毛，四根有关节的手指从指根弯下去
    F = [[(5.2, -2.2), (8.6, -2.4), (10.4, .2), (10.2, 2.6)], [(5.6, -.7), (8.8, -.4), (10.2, 2.2), (9.6, 4.6)], [(5., .8), (7.8, 1.6), (8.6, 4.), (7.8, 6.)], [(3.8, 2.), (5.8, 3.2), (6.2, 5.2), (5.4, 6.8)]]
    O = [[(5.2, -2.6), (8.6, -3.6), (11.8, -3.4), (14.2, -2.6)], [(5.8, -1.2), (9.4, -1.5), (12.8, -.9), (15.2, .1)], [(5.4, .5), (8.8, .9), (11.8, 1.9), (13.8, 3.1)], [(4., 1.9), (6.6, 3.1), (9., 4.6), (10.4, 6.)]]
    for i in range(4):
        q = [(1 - (1 - grip)) * A(F[i][j]) + (1 - grip) * A(O[i][j]) for j in range(4)]; r = [1.75, 1.6, 1.45, 1.05]; pt = [P(v) for v in q]; skin(cv, [tube([[*pt[j], r[j] * k] for j in range(4)])], tone * (.94 if i < 2 else 1), .02, under=.5, sig=.14); e = pt[3] - pt[2]; claw(cv, pt[3], math.atan2(e[1], e[0]), k * .7, tone)
    palm = tube([[*P((-2.6, 0)), 2.9 * k], [*P((1.6, -.2)), 3.5 * k], [*P((5.2, 0)), 3.1 * k]]); skin(cv, [palm], tone, .03, under=.25)
    cv = cv.crop([A([H, H])], 16); m = cv.mask(tube([[*P((-3.4, -.4)), 2.7 * k], [*P((1., -1.2)), 2.7 * k], [*P((4., -1.4)), 1.7 * k]]), soft=.25); L = cv.light(cv.normal(cv.dome(m), .3)); cv.fur(m, (np.ones_like(L) * back * L * tone).astype(np.float32), (np.full(m.shape, c, np.float32), np.full(m.shape, s, np.float32)), 1.7, -(cv.X * c + cv.Y * s) * -1, 900, .13, .25, 1.5, al=.8, seed=4)

def arm(cv, S, H, p, c, who, sd, tone, far, blit=None):
    cv.org = tuple(S)
    a = (p['haf'] if far else p['han']); E = ik(S, H, 16.5, 16.5, p.get('sf' if far else 'sn', 1)); f = math.atan2(*(H - E)[::-1]); a = f if a is None else R(a); W = H - A([math.cos(a), math.sin(a)]) * 3.; k = .95 if far else 1.; t0 = .74 if far else 1.
    poly = tube([[*(S + (S - E) * .02), 7.2 * k], [*(S * .5 + E * .5), 6.8 * k], [*E, 5.4 * k], [*(E * .45 + W * .55), 4.4 * k], [*W, 3. * k]], True); hand(cv, H, a, p['grip'], k * 1.0, t0, WHITE * .98, far)
    s = np.clip(((cv.X - S[0]) * (H - S)[0] + (cv.Y - S[1]) * (H - S)[1]) / max(1, ((H - S) ** 2).sum()), 0, 1); dE = np.hypot(cv.X - W[0], cv.Y - W[1]); alb = np.ones((cv.H, cv.W, cv.C), np.float32) * A(c['coat'], np.float32)
    if who in ('ny', 'hei', 'tou', 'lan', 'x'): w = np.clip(((11.5 if who == 'ny' else 9. if who == 'tou' else 6.) - dE + cv.noise(1.2, 3) * 1.4) / 4 + .5, 0, 1)[..., None]; alb = alb * (1 - w) + A(ZONE['belly'] if who == 'x' else WHITE, np.float32) * w
    S, E = A(S, float), A(E, float); d = np.hypot(cv.X - S[0], cv.Y - S[1]); root = None if far else np.clip((d - 5.5) / 12., 0, 1).astype(np.float32); root = root if far else root * root * (3 - 2 * root) * np.clip(((cv.X - S[0]) * (E - S)[0] + (cv.Y - S[1]) * (E - S)[1]) / 16.5 / 5 + .1, 0, 1).astype(np.float32); u = math.atan2(*(E - S)[::-1]); fo = math.atan2(*(W - E)[::-1])
    furpart(cv, poly, alb, tone, [(*S, u), (*E, (u + fo) / 2 if abs(u - fo) < 3 else fo), (*W, fo)], 2.6, 4200, sd, root, order=-np.hypot(cv.X - S[0], cv.Y - S[1]), blit=blit)

def ear(cv, HM, hr, base, rot, k, tone, who):
    b = HM(base); a = hr + R(rot); c, s = math.cos(a), math.sin(a); P = lambda q: (A(q, float) * k) @ A([[c, s], [-s, c]]) + b
    out = spline([P(q) for q in [(-3.4, 2), (-5.6, -2.6), (-6.6, -7.4), (-5, -11.8), (-.6, -13.8), (3.8, -12), (5.6, -7.6), (4.8, -2.6), (3.2, 2)]], 10, True); m = cv.mask(out); z = cv.dome(m); inn = cv.mask(spline([P(q) for q in [(-2.2, 1), (-4, -3), (-4.7, -7.2), (-3.4, -10.6), (-.5, -12), (2.6, -10.6), (3.9, -7.2), (3.2, -3), (2, 1)]], 10, True), soft=.35)
    X = (cv.X - b[0]) * c + (cv.Y - b[1]) * s; Y = -(cv.X - b[0]) * s + (cv.Y - b[1]) * c; ang = np.arctan2(X, -Y); fold = np.sin(ang * 9 + .6) * np.clip(1 - np.hypot(X, Y) / (12 * k), 0, 1); rim = np.clip(m - cv.mask(out, soft=.8), 0, 1); z = z * .30 + rim * 1.1 * k - 2.1 * np.exp(-((X / 3.1) ** 2 + ((Y + 4.8) / 4.4) ** 2)) * k + fold * .42; N = cv.normal(z, .2); L = cv.light(N, .9, 1.2); th = np.clip(np.hypot(X, Y + 1) / (12 * k), 0, 1)[..., None]
    col = A([.62, .42, .40]) * (1 - th) + A([.85, .685, .635]) * th; vein = np.clip(1 - np.abs(np.sin(ang * 5.5 + cv.noise(1.5, 4) * .5)) * 7, 0, 1) * np.clip(np.hypot(X, Y) / 6 - .5, 0, 1) * inn; col = col * (1 - .10 * vein[..., None] * A([.5, 1, 1])); cv.under(m, .3, .5, .6, .5); cv.over((col * L * tone * 1.12 + A([.09, .02, .015]) * th * tone).astype(np.float32), m); fz = np.clip(m - inn, 0, 1); lit = (np.ones_like(cv.lum(L)) * (A(CAST[who]['coat']) * .6 + cv.pad(A([.95, .8, .74], np.float32)) * .4) * cv.lum(L) * tone).astype(np.float32); cv.fur(np.maximum(fz * (Y > -11 * k), 0), lit, (np.sin(np.arctan2(X, -Y + .01)) * c, -np.cos(np.arctan2(X, -Y)) * 1.), 1.0, -cv.Y, 500, .06, .3, 2, al=.5, seed=3)
    return b

def head(cv, who, c, p, HM, hr, hs, balb, sd, left):
    cv.org = tuple(HM((0, 0)))
    mz = c['muzzle']; sx = lambda x: x if x < 9 else 9 + (x - 9) * mz; pts = [HM((sx(x), y)) for x, y in HEAD]; H = spline(pts, 12, True); m = cv.mask(H)
    ear(cv, HM, hr, (5.4, -14.6) if p.get('hat') else (3.2, -11.6), (22 if p.get('hat') else 14) - p['ear'], .84 * hs, .72, who)      # 戴盔的时候远耳从盔后头露个尖
    P = lambda x, y: HM((sx(x), y)); B = lambda x, y, rx, ry, r=0, q=2.: cv.blob(*P(x, y), rx * hs, ry * hs, hr + r, q)
    # 骨头和肉：腮、须垫、眉骨、眼窝、嘴角
    z = cv.dome(m) * .92 + 2.7 * B(1, 7.5, 11, 8.5, -.1, 2.6) + 1.9 * B(23.4, 4, 5.6, 4.6, .1, 2.6) + 1.7 * B(9.5, -9.6, 5.4, 2.7, .28) - 1.25 * B(14.8, -3.6, 4.6, 3.6, .3) - .9 * B(16, 6.4, 4, 5, .3) + .8 * B(21, 10.6, 5, 2.4, -.2)
    N = cv.normal(z, .42); L = cv.light(N); alb = np.ones_like(cv.rgb) * A(c["coat"], np.float32); mix = lambda a, col, k: a * (1 - np.clip(k, 0, 1)[..., None]) + A(col, np.float32) * np.clip(k, 0, 1)[..., None]; nz = cv.noise(.9, sd + 2)
    if who == 'dd':
        alb = mix(alb, (.93, .82, .76), B(27, 2, 5.5, 6) * .4)
        for x, y, rx, ry, r, k in ((10.4, -11.2, .8, 2.1, 1.15, .95), (5.2, -12.6, .9, 1.7, 1.35, .85), (1.4, -12.2, 1., 1.4, .9, .7), (-3.4, -11.2, 1.5, 1.2, .3, .75), (13.6, -9.2, .8, 1.3, 1., .6)): alb = mix(alb, (.40, .405, .43), B(x, y, rx, ry, r) * k * 1.1)
    elif who == 'x': alb = mix(alb, ZONE['back'], B(-2, -11, 17, 7) * .7); alb = mix(alb, ZONE['muz'], B(24, 6, 8, 6, 0, 3) * .8); alb = alb * (1 + nz[..., None] * .045)
    elif c['mark'] != 'ny': alb = mix(alb, c['back'], B(-2, -11, 17, 7) * .7); alb = mix(alb, c['muz'], B(24, 6, 8, 6, 0, 3) * .8); alb = alb * (1 + nz[..., None] * (.09 if c['mark'] == 'agouti' else .03))
    else:
        alb = mix(alb, (.545, .44, .36), B(-2, -11, 17, 7) * .75); alb = mix(alb, (.80, .70, .60), B(23, 6, 8.5, 6.5, 0, 3) * .85); alb = mix(alb, (.87, .75, .66), B(28, 3, 4.6, 5) * .6); alb = mix(alb, (.86, .78, .68), (B(8.4, -9.9, 2.9, 1.25, .32, 3) * .95)); alb = mix(alb, (.80, .70, .60), B(12, 15, 12, 3.4, -.25) * .55); alb = alb * (1 + nz[..., None] * .03)
    ex, ey = P(9.2, -4.6); L = L * (1 - .30 * B(9.6, -4.4, 5.4, 4.2, .2, 3) - .16 * B(17.5, 9.4, 7, 2.6, .25))[..., None]
    # 底下的脖子上落影子，后脑勺那头不落
    low = m * np.clip((cv.Y - P(0, 0)[1]) / 9, 0, 1); cv.under(low, -.6, 2.4, 1.5, .40); cv.under(low, -1., 5, 4.2, .34)
    lit = (alb * cv.lum(L.astype(np.float32))).astype(np.float32); cv.over(lit * .88, m * np.clip((cv.X - P(-17, 0)[0]) / 5, 0, 1)); D = lambda x, y, d: (*P(x, y), hr + R(d))
    fl = splay(field(cv, [D(29, -2, 205), D(24, -5, 196), D(16, -9, 200), D(8, -13, 190), D(-2, -14, 178), D(-13, -9, 150), D(-15, 4, 120), D(28, 5, 170), D(22, 8, 160), D(14, 4, 172), D(14, 13, 158), D(4, 6, 150), D(3, 15, 150), D(-8, 12, 128), D(-4, -3, 165), D(9, -9, 195), D(9, 0, 168)]), N, .3)
    d = ((cv.X - P(30, 0)[0]) * -math.cos(hr) + (cv.Y - P(30, 0)[1]) * -math.sin(hr)) / hs; ln = np.interp(d, [0, 6, 14, 26, 36, 48], [.7, 1.2, 2., 3., 4.6, 6]).astype(np.float32) * hs; mask = m * (1 - B(9.3, -4.6, 3.6, 2.9, .12, 6))
    cv.fur(mask, lit * .95, fl, ln, -d, 5200, .26, .12, 2.2, al=.5, seed=sd + 30, vary=.06, amp=.2); cv.fur(mask, lit * 1.045, fl, ln * .95, -d, 24000, .105, .16, 1.6, al=.7, seed=sd + 31, vary=.085, amp=.2)
    if p.get('hat'): import arms; arms.helmet(cv, HM, hr, hs, p['hat'])
    ear(cv, HM, hr, (-5.4, -8.6), -22 - p['ear'], .95 * hs, 1., who)
    r0 = B(-5.2, -8., 5.4, 2.6, .1, 3) * (0 if p.get('hat') else 1); cv.fur(np.clip(r0 * 1.2, 0, 1) * m, lit * 1.04, (fl[0] * .3 - .1, fl[1] * 0 - .95), 2.6, -d, 700, .11, .3, 1.5, al=.75, seed=sd + 33)
    eye(cv, P, hs, hr, p, who); nose(cv, P, hs, hr, who, lit)
    whisk(cv, P, hr, hs, sd)

def eye(cv, P, hs, hr, p, who):
    cv = cv.crop([A([P(9, -4), P(9, -4)])], 12)
    # 一颗单色的珠子，杏仁形，前后两个角是尖的；靠眼皮和眉骨做表情，不画眼白
    if p['eye'] < .2: g = [P(9.2 + x, -4. + y) for x, y in ((-4.2, -.3), (-2, 1.1), (.4, 1.5), (2.8, .8), (4.4, -.6))]; cv.strands([g], (.16, .10, .10), .62, .4, .95); cv.under(cv.mask(tube([[*q, 1.] for q in g])), 0, 1, .6, .25); return
    o = p['eye']; al = [(-4.0, .5), (-2.6, -1.9 * o), (.2, -2.75 * o), (2.8, -2.0 * o), (4.3, .7), (2.5, 2.4), (-.2, 2.9), (-2.7, 2.1)]; Q = lambda k, dx=0, dy=0: spline([P(9.2 + x * k * .94 + dx, -4.6 + y * k * .94 + dy) for x, y in al], 10, True)
    lid = cv.mask(Q(1.2), soft=.14); cv.over(cv.ones() * A([.44, .30, .29] if who == 'dd' else [.23, .165, .145], np.float32), lid * .92)
    m = cv.mask(Q(1.)); b = P(9.2, -4.6); X, Y = (cv.X - b[0]) / hs, (cv.Y - b[1]) / hs; glow = np.exp(-(((X - .9) / 2.7) ** 2 + ((Y - 1.5) / 1.5) ** 2)); col = A([.045, .02, .024]) + glow[..., None] * (A([.17, .035, .035]) if who == 'dd' else A([.12, .06, .04])); sky = np.exp(-((X / 3.4) ** 2 + ((Y + 2.1) / 1.) ** 2)); col = col + sky[..., None] * A([.13, .16, .21]); cv.over(col.astype(np.float32), m)
    for (x, y, rx, ry, r, k) in ((1.2, -1.05, .8, .6, -.4, 1.), (-1.6, 1.25, .45, .3, .3, .35)): g = P(9.2 + x, -4.6 + y); cv.over(cv.ones(), np.clip(cv.blob(*g, rx * hs, ry * hs, r, 6) * 1.5, 0, 1) * k)
    sh = cv.mask(spline([P(9.2 + x * 1.1, -4.6 + y * 1.1 - .2) for x, y in al[:5]] + [P(9.2 + x, -4.6 + y + 1.15) for x, y in al[4::-1]], 6, True), soft=.3); cv.rgb *= 1 - .55 * sh[..., None]
    top = [P(9.2 + x, -4.6 + y - .35) for x, y in al[:5]]; cv.strands([top], (.10, .06, .06), .34, .16, .8)

def nose(cv, P, hs, hr, who, lit):
    cv = cv.crop([A([P(26, 4), P(26, 4)])], 18)
    # 鼻头是块上宽下窄的盾形光皮，边上跟毛化在一起；嘴是从人中下来、往后收的一道线
    q = spline([P(*v) for v in [(28.9, -3.9), (30.3, -3.4), (31.2, -1.6), (31.1, .6), (30.2, 2.2), (29.3, 1.3), (28.7, -1.4)]], 10, True); m = cv.mask(q, soft=.35) * np.clip(cv.a * 1.6 - .6, 0, 1); N = cv.normal(cv.dome(cv.mask(q)) * .55, .3); L = cv.light(N, .95, 1.05); cv.over((A([.82, .575, .545]) * L * 1.1).astype(np.float32), m)
    cv.strands([[P(30.9, -.3), P(30.1, -.8), P(29.4, -.2), P(29.3, .5)]], (.24, .11, .11), .36, .12, .9); g = P(30.3, -2.6); cv.over(cv.ones(), cv.blob(*g, .6, .3, hr + .3) * .6)
    ln = (.45, .25, .24) if who == 'dd' else (.30, .19, .165); cv.strands([[P(30.5, 1.9), P(30., 5.4), P(28., 8.4), P(24.4, 10.4), P(20.2, 11.), P(16.6, 10.)]], ln, .30, .12, .75); cv.strands([[P(28., 9.), P(24.8, 11.4), P(20.8, 12.2)]], ln, .5, .3, .16)
    for x, y in ((25.6, 1.4), (23.8, 2.8), (22., 1.2), (22.2, 4.6), (24.6, 4.9), (20.2, 3.), (20.4, 5.8)): g = P(x, y); cv.over(cv.ones() * A(ln, np.float32), cv.blob(*g, .26, .26) * .5)
def whisk(cv, P, hr, hs, sd):
    r = np.random.default_rng(sd + 60); O = []
    for x, y, a, l in ((25.6, 1.4, 206, 21), (23.8, 2.8, 190, 27), (22., 1.2, 200, 31), (22.2, 4.6, 172, 31), (24.6, 4.9, 156, 23), (20.2, 3., 184, 34), (20.4, 5.8, 160, 29), (24.8, 3.2, 176, 25)):
        b = P(x, y); a = hr + R(-a + r.normal(0, 4)) + math.pi * 2; a = math.pi - (R(a * 0) if 0 else 0) + (hr + R(180 - (180 - 0)) * 0) + R({206: 24, 190: 10, 200: 17, 172: -6, 156: -26, 184: 3, 160: -20, 176: -2}[int(round(x * 0 + [206, 190, 200, 172, 156, 184, 160, 176][len(O)]))]) + r.normal(0, .05); d = A([math.cos(a), math.sin(a)]); n = A([-d[1], d[0]]); O.append([b, b + d * l * .45 + n * l * .05, b + d * l * .8 - n * l * .02, b + d * l - n * l * .13])
    for a, l in ((-18, 17), (4, 19), (24, 16)): b = P(28.4, 3.4); d = A([math.cos(hr + R(a)), math.sin(hr + R(a))]); n = A([-d[1], d[0]]); O.insert(0, [b, b + d * l * .5 + n * .6, b + d * l + n * 2.4])
    cv.strands(O, (.98, .965, .94), .115, .035, .85)
