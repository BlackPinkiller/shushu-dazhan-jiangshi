"""营地的新角色：炊事员、探索小分队、指挥官。衣帽、背的、手里拿的都在这儿画，鼠还是 bigrat 那只。
看图：python camp.py 出图夹 [名字,…] [每单位几个像素]"""
import os, sys
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import math, numpy as np
import bigrat, arms, units
from combat import *
from bigrat import CAST, strap, flat, paint
from poses import walk, idle, SIT, STAND, tail
from brush import tube as pipe
LINEN = ((.87, .835, .755), .02, 4, (.93, .90, .84), .2, 2); KHAKI = ((.36, .345, .225), .05, 5, (.50, .47, .35), .3, 2); COAT = ((.235, .225, .160), .04, 5, (.38, .35, .26), .3, 2); LEATHER = ((.150, .095, .062), .55, 13, (.40, .28, .19), .5, 0); ENAMEL = ((.80, .81, .78), .75, 18, (.20, .22, .30), .25, 0); RICE = ((.93, .905, .83), .06, 4, (1, 1, 1), 0, 0)

# ---------- 帽子：在头盔那个坐标里画 ----------
def _hat(cv, HM, hr, hs): return G(cv, HM((.6, -9.6)), hr - .06, hs * 1.22)
def cap_cook(g): # 软塌塌的白厨帽
    g.plate([(-13.4, -2), (-18.6, -8), (-17.4, -15), (-10, -19.4), (-1, -18.4), (7, -20), (13.6, -15.4), (15.2, -8.6), (11.4, -3), (0, -5)], LINEN, bev=.01, round=4, puff=.75, wear=.3, seed=3)
    for a, b, q in (((-9, -5), (-12, -13), -14), ((-3, -5.6), (-3.6, -13), -3), ((4, -5.6), (5.4, -13.6), 6.4), ((9.4, -4.6), (12, -11), 13)): g.line([a, b, (q, -15.6)], (.60, .56, .49), .5, .5)
    g.plate([(-13.8, 3.4), (-13.8, -3), (-6, -5.4), (3, -6), (11.4, -4.2), (13, .6), (5, -.8), (-4, 0), (-9, 1.8)], LINEN, bev=.8, round=.8, wear=.4, seed=5)
def cap_officer(g): # 大檐帽
    g.plate([(-13.4, -2.4), (-19.6, -8.6), (-18.6, -12.4), (-8, -15), (5, -16.4), (15.4, -15.4), (18, -11.6), (12.4, -4), (0, -6)], COAT, bev=.01, round=2.6, puff=.55, wear=.5, seed=6); g.line([(-18.4, -9.4), (-6, -10.6), (6, -11.6), (17, -11)], (.42, .13, .10), .75, .85)
    g.plate([(-13.4, 3), (-13.6, -3), (-6, -5.6), (3, -6.4), (11.6, -4.8), (13, .2), (5, -1), (-4, 0), (-9, 1.6)], ((.42, .13, .095), .05, 5, (.55, .25, .2), .3, 2), bev=.8, round=.6, seed=7)
    g.plate([(8.4, -1.6), (13, -2), (19, 1.6), (22.6, 5.6), (20.6, 6.8), (14.6, 3.6), (9, 1.2)], LEATHER, bev=1.1, round=1.3, wear=.7, seed=8); g.rod([(3, -.8), (9, -1.8), (13.6, -.9)], .7, 'brass', wear=.3); g.disc(8.6, -8.2, 2.7, 3.2, mat='brass', bev=1.1, wear=.3); g.disc(8.6, -7.4, 1.1, 1.2, mat='dark', bev=.4, wear=0); [g.disc(8.6 + x, -9.4 + y, .5, .6, mat='dark', bev=.2, wear=0) for x, y in ((-1.2, .2), (0, -.5), (1.2, .2))]
def folded(g, x, y, *k, **kw): g.rod([(x, y + 1.4), (x - 15, y + 2.6)], .8, 'blue'); g.rod([(x, y + 2.6), (x - 15, y + 4)], .8, 'blue')
HATS = dict(cook=cap_cook, officer=cap_officer); _helmet = arms.helmet
def helmet(cv, HM, hr, hs, era, worn=True): HATS[era](_hat(cv, HM, hr, hs)) if isinstance(era, str) else _helmet(cv, HM, hr, hs, era, worn)
arms.helmet = helmet; BIPOD = arms.bipod

# ---------- 穿在身上的：借斜挎带那一步画，压在毛上、头和近的胳膊之前 ----------
WEAR = [None]
bigrat.bandolier = lambda cv, at_, mb, sd: WEAR[0] and WEAR[0](cv, at_, mb, sd)
def cloth_on(cv, pts, col, sd, puff=.5, under=.6, fold=1., close=True):
    P = spline(A(pts, float), 10, True); X, Y = cv.X, cv.Y; n = cv.noise(5, sd) * .5 + cv.noise(2, sd + 1) * .2; wv = 1 + .05 * np.sin(X * 9) * np.sin(Y * 9); f = np.sin((X * .9 + n * 2.2 + Y * .05) * .62) * fold
    C = A(col, np.float32) * (wv * (1 + .05 * cv.noise(1.3, sd + 2)))[..., None]; flat(cv, P, C.astype(np.float32), puff, f * .34 + n * .10, under)
def apron(cv, at_, mb, sd):
    b0, b1 = A(at_(.25, 1.02)), A(at_(.3, -.12)); strap(cv, [at_(4.55, .1), at_(4.2, .34), at_(3.8, .5)], 1.2, (.80, .765, .69), sd, mb, False)
    cloth_on(cv, [at_(3.85, .34), at_(3.82, .98), at_(3., 1.05), at_(2, 1.06), at_(1, 1.07), b0 + (1.6, 8), b0 + (-3, 14.6), b1 + (6, 15.6), b1 + (-1.4, 11), at_(.8, -.2), at_(1.6, -.24), at_(2.6, -.02), at_(3.4, .16)], (.845, .81, .73), sd + 3)
    strap(cv, [at_(1.72, -1.), at_(1.62, -.5), at_(1.52, .1), at_(1.5, .6), at_(1.56, 1.02)], 1.5, (.76, .725, .65), sd + 1, mb, False)
    p0, p1 = A(at_(.9, .12)), A(at_(.86, .72)); cv.strands([[p0, (p0 + p1) / 2 + (0, 6.6), p1]], (.50, .46, .39), .34, .34, .7)            # 前兜
    for t, u, r in ((1.1, .5, 2.6), (2.5, .66, 1.7), (.55, .3, 1.9)): x, y = at_(t, u); cv.rgb[:] *= 1 - .22 * cv.blob(x, y, r, r * 1.3, .4)[..., None]     # 油渍
def webbing(cv, at_, mb, sd): # 背包带、腰带、弹匣包
    strap(cv, [at_(4.45, -1.), at_(4.42, -.45), at_(4.1, .1), at_(3.4, .26), at_(2.7, .0), at_(2.3, -.55), at_(2.2, -1.)], 2., (.32, .31, .205), sd, mb); q, T = strap(cv, [at_(1.74, -.99), at_(1.63, -.7), at_(1.48, -.2), at_(1.42, .3), at_(1.46, .72), at_(1.56, .985)], 2.2, (.30, .29, .19), sd + 1, mb)
    for u in (.30, .47, .64): i = int(u * (len(q) - 1)); a = math.atan2(T[i][1], T[i][0]); g = G(cv, q[i], a); g.plate([(-3.6, -2.6), (3.6, -2.6), (3.9, 6.6), (-3.9, 6.6)], 'web', bev=1., round=1., puff=.3, seed=int(u * 90)); g.plate([(-3.9, -3.2), (3.9, -3.2), (3.7, 1.2), (-3.7, 1.2)], 'web', bev=.8, round=.8, puff=.2, seed=int(u * 70)); g.disc(0, 0, .7, mat='brass', bev=.3, wear=0)
def greatcoat(cv, at_, mb, sd): AT[:] = [at_, mb, sd]; strap(cv, [at_(3.75, .2), at_(3.45, .6), at_(3.4, 1.)], 1., (.56, .42, .17), sd + 2, mb, False)      # 胸前一根链子
AT = [None] * 3; OLIVE_ = (.285, .272, .186)
def coat_front(cv): # 披着的军大衣：肩头盖住胳膊根，空袖子垂着
    at_, mb, sd = AT; b = A(at_(0, -.6))
    cloth_on(cv, [at_(4.6, -1.14), at_(4.55, -.2), at_(4.15, .42), at_(3.5, .44), at_(2.9, .16), at_(2.2, -.08), at_(1.2, -.2), at_(.4, -.26), b + (4, 8), b + (-12, 9), at_(1, -1.3), at_(2.4, -1.24), at_(3.8, -1.24)], OLIVE_, sd, .7, .8, 1.5)
    S, E, W = A(at_(3.45, -.42)), A(at_(2.2, -.62)), A(at_(.95, -.66)); sl = pipe([[*S, 7.6], [*(S * .5 + E * .5), 8], [*E, 7.4], [*W, 7.2]]); m = cv.mask(sl); n = cv.noise(4, sd + 9); L = cv.light(cv.normal(np.minimum(cv.dome(m), 5) + .3 * np.sin((cv.Y + n * 2) * .8), .3)); cv.under(m, .4, .9, 1.2, .6); cv.over((A(OLIVE_, np.float32) * 1.04 * L * (1 + .05 * cv.noise(1.3, sd + 2))[..., None]).astype(np.float32), m)
    g = G(cv, W, math.atan2(*(W - E)[::-1])); g.plate([(-3, -7.6), (1.6, -7.8), (1.6, 7.8), (-3, 7.6)], ((.42, .13, .095), .05, 5, (.55, .25, .2), .3, 2), bev=.8, round=.8); g.dots([(-.8, 3.4), (-.8, 5.6)], .8, 'brass')
    q, u = A(at_(4.05, -.62)), A(at_(3.6, .22)); e = G(cv, (q + u) / 2, math.atan2(*(u - q)[::-1])); w = np.hypot(*(u - q)) / 2 - 1; e.plate([(-w, -2.3), (w - 2, -2.3), (w, 0), (w - 2, 2.3), (-w, 2.3)], ((.42, .13, .095), .05, 5, (.55, .25, .2), .3, 2), bev=.7, round=.6); e.dots([(-w * .5, 0), (0, 0), (w * .5, 0)], 1.15, 'brass')
    c = [A(at_(4.75, -1.1)), A(at_(4.9, -.5)), A(at_(4.5, .4)), A(at_(4.05, .4)), A(at_(4.3, -.3)), A(at_(4.2, -1.12))]; cloth_on(cv, c, (.33, .315, .22), sd + 5, .5, .7, .4)
def coat_back(cv): # 大衣拖在身后的那一大片，里子是红的
    P = [(-2, -92), (-13, -86), (-26, -70), (-37, -46), (-43, -22), (-41, -11), (-31, -8), (-21, -11), (-10, -9), (-4, -20), (-4, -60)]; cloth_on(cv, [(x + 3.4, y + 1.6) for x, y in P], (.36, .105, .08), 21, .4, .3, 1.8); cloth_on(cv, P, (.265, .252, .172), 20, .5, .5, 2.2)

# ---------- 背的 ----------
def urn(g): # 背在身后的保温饭桶
    g.rod([(-1, -19), (-19, -20), (-20.6, 16), (-2, 18)], 1., 'dark'); h = g.sub(-10.6, 0, -1.5708); h.cyl(-18, 14, 9.6, mat='olive', rust=.06, wear=1.3, seed=4); h.cyl(-18.6, -15.6, 10.1, mat='olive', wear=1.4, seed=5); h.cyl(-3.4, -1.4, 9.95, mat='web', wear=.6); h.cyl(6, 8, 9.95, mat='web', wear=.6)
    h.cyl(13.4, 17, 10.6, mat='steel', wear=.8, seed=6); h.ball(17.4, 0, 3., 10.2, mat='steel', wear=.7, seed=7); h.rod([(18.6, -3.4), (22.6, -2), (22.6, 2), (18.6, 3.4)], .85, 'dark'); [g.plate([(-10.6 + x - 1.4, -17), (-10.6 + x + 1.4, -17), (-10.6 + x + 1.1, -9), (-10.6 + x - 1.1, -9)], 'steel', bev=.5, round=.5) for x in (-5.4, 4.8)]
def ruck(g, seed=1): # 行军包：上头卷着毯子，边上挂个搪瓷缸
    M_ = 'canvas' if seed % 2 else 'web'; g.plate([(0, -17), (-15, -19), (-21, -12), (-22.6, 6), (-19, 14.6), (-3, 15.4), (1, 8)], M_, bev=2.4, round=4, puff=.42, seed=seed); g.plate([(1, -18.4), (-14, -20.6), (-22, -13.4), (-22.6, -3.6), (-18, -1.8), (-2, -3)], M_, bev=1.6, round=3, puff=.28, seed=seed + 3); g.plate([(-24, 1.6), (-17.4, .6), (-16.4, 12.6), (-23, 12.4)], M_, bev=1.6, round=2, puff=.4, seed=seed + 5)
    [g.rod([(x, -20), (x - .6, -8), (x - .4, .8)], .8, LEATHER, wear=.5) for x in (-6, -13.6)]; [g.plate(rect(x - 1.5, -.6, x + .9, 1.8), 'brass', bev=.4, round=.4) for x in (-6, -13.6)]
    g.disc(-9.6, -24.4, 6.2, 5.7, mat=((.345, .325, .255), .03, 4, (.45, .42, .34), .3, 2), bev=2.2, seed=seed + 8); [g.line([(-9.6 + r * math.cos(t), -24.4 + r * .92 * math.sin(t)) for t in np.linspace(.4, 5.4, 16)], (.17, .16, .12), .45, .7) for r in (1.7, 3.7)]; g.rod([(-4.6, -19.4), (-6, -30), (-13.4, -30), (-14.6, -19.8)], .8, LEATHER, wear=.4)
    h = g.sub(-23.4, 9, .16); h.cyl(-4., 4., 3.4, 3.6, mat=ENAMEL, wear=.8, seed=seed); h.rod([(-1.6, 3.2), (-1.4, 6.4), (2.2, 6.4), (2.6, 3.2)], .55, 'steel')

# ---------- 手里拿的 ----------
def ladle(g): g.rod([(-5, 0), (12, -.4), (29, 0)], .95, 'steel', wear=.4); g.rod([(-5, 0), (-7.4, -1.6), (-6.4, -3.6)], .8, 'steel'); g.plate([(27, -4.4), (38, -3.4), (37, 2.6), (32.6, 5), (28, 2.8)], 'steel', bev=.9, round=2.4, puff=.5, wear=.5)
def bowl(g, full=1): # 搪瓷碗，盛着米饭和菜
    if full: g.plate([(-9.6, -.6), (-8, -5), (-3, -8.2), (3, -8.4), (8, -5.4), (9.6, -.6)], RICE, bev=.01, round=2, puff=.8, seed=2); [g.sub(x, y, a).plate([(-1.1, 0), (0, -.55), (1.1, 0), (0, .55)], RICE, bev=.2, round=.3, under=.5, wear=0) for x, y, a in ((-5, -4.6, .5), (-2, -6.6, -.4), (1.6, -5.2, 1.), (4.6, -5.4, .2), (-.4, -3.6, -.9), (6.4, -2.8, .7), (-6.6, -2.4, -.3))]; g.ball(4.4, -7, 2.5, 2., mat=((.80, .36, .10), .2, 8, (.9, .5, .2), .1, 0), wear=0); g.ball(.4, -8.4, 2.3, 1.7, mat=((.26, .46, .16), .12, 6, (.4, .6, .3), .1, 0), wear=0); g.ball(7, -4.8, 1.8, 1.5, mat=((.26, .46, .16), .12, 6, (.4, .6, .3), .1, 0), wear=0)
    g.plate([(-11, -1.2), (11, -1.2), (9.6, 4.4), (5, 8.4), (-5, 8.4), (-9.6, 4.4)], ENAMEL, bev=1.6, round=2., puff=.45, wear=.7, seed=9); g.plate(rect(-11.4, -2.1, 11.4, -.4), ((.10, .16, .34), .6, 14, (.05, .05, .07), .5, 0), bev=.5, round=.6)
def bigpot(g): # 行军锅：架在炉子上，冒着热气
    g.plate([(-22, 0), (-21, -20), (21, -20), (22, 0)], 'dark', bev=1.4, round=1.6, rust=.22, seed=11); g.slot(rect(-9, -14, 9, -4)); [g.glow(x, -6, 1.7, (1., .45, .12)) for x in (-6, -1.6, 3, 6.6)]; [g.plate(rect(x - 2, 0, x + 2, 5), 'dark', bev=.6) for x in (-17, 17)]
    g.plate([(-27, -47), (27, -47), (26, -27), (21, -20), (-21, -20), (-26, -27)], 'olive', bev=1.6, round=3, puff=.42, rust=.05, wear=1.1, seed=12); g.plate(rect(-28.6, -50, 28.6, -46), 'steel', bev=1., round=1.2, wear=.8); g.plate([(-25, -50), (-17, -56), (0, -59), (17, -56), (25, -50)], RICE, bev=.01, round=2, puff=.5); [g.rod([(q * 27, -41), (q * 33, -41), (q * 33, -34), (q * 27, -34)], 1.1, 'dark') for q in (-1, 1)]
def bino(g, k=1.): # 望远镜
    for y, t in ((-2.6, .72), (0, 1.)): h = g.sub(0, y, tone=t); h.cyl(-8, -3, 2.3, 2.6, mat='poly'); h.cyl(-3, 5, 3.2, 3.8, mat='poly', wear=.6); h.cyl(5, 9, 4.2, mat='dark', wear=.7); h.disc(9.2, 0, 1., 3.4, mat='lens', bev=.4, wear=0)

# ---------- 谁、什么姿势 ----------
def rat(who, pose, hat=0, wear=None): return dict(who=who, pose=dict(pose, hat=hat), wear=wear)
def march(k, name, a, sup, q=1.22, sy=2.6, grip=(.2, 5.4), dy=0, seed=1): # 端着枪走
    w = walk(k, 8); p = aimed_up(aimed(name, a, sup, 0, q=q, sup_y=sy, grip=grip, drop=10 + dy), -3, -7); p.update(fn=w['fn'], ff=w['ff'], rn=w['rn'], rf=w['rf'], hr=8, eye=1., ear=2, behind=[lambda cv: ruck(G(cv, (-12, -55), .08), seed)]); return p
def lead(e=3): # 班长：一手竖着枪，一手往前指
    q = 1.2; a = .52; O = A([17., -52.]); g = lambda x, y: O + rot((x * q, y * q), a); w = walk(2, 8); return dict(hx=-3, hy=-23, lean=.08, hr=2, eye=1.05, ear=0, fn=w['fn'], ff=w['ff'], rn=w['rn'], rf=w['rf'], an=tuple(g(.2, 5.4)), han=D(a) - 10, af=(63, -80), haf=-12, grip=.4, hold=[draw(f'rifle{e}', O, a, q)], tail=tail(-3, -23, .2, .6), behind=[lambda cv: ruck(G(cv, (-12, -56), .06), 1)])
def serve(): # 给碗里盛饭
    a = -.62; H = A([44., -72.]); return dict(hx=-4, hy=-22, lean=.12, bend=.06, hr=16, fn=(-12, 0), ff=(10, -3.4), an=tuple(H), han=8, sn=1, af=(40, -50), haf=-6, grip=.9, eye=.95, tail=tail(-4, -22, .15, .6), hold=[lambda cv: bowl(G(cv, (47, -52), -.04, 1.05)), lambda cv: ladle(G(cv, H + (1, -1), .78, .92))], behind=[lambda cv: bigpot(G(cv, (86, 0), 0, .98))])
def carry(k=1): # 背着饭桶上墙
    w = walk(k, 8); H = A([39., -45.]); return dict(w, lean=.20, hr=2, an=tuple(H), han=-24, grip=.95, behind=[lambda cv: urn(G(cv, (-11, -54), .16))], hold=[lambda cv: ladle(G(cv, H + (0, -1), -.42, .9))])
def dine(b=0, d=0): return dict(SIT, hr=24, hdy=2 + b, an=(36, -47 + b), af=(47, -49 + b), han=-20, haf=-34, grip=.7, eye=.85, tail=tail(-6, -9, 0, .4, True), hold=[lambda cv: bowl(G(cv, (43, -50 + b), -.05, 1.12))])
def gunner(a=.06): # 指挥官打塔顶那挺
    p = hmg('m2', a); H = A(p['an']); p.update(front=[coat_front], behind=[coat_back, lambda cv: arms.PODS['hmg2'](G(cv, HP))], hold=[draw('hmg2', HP, a)], hr=8, eye=.95, hdy=1); return p
def scout(): # 举着望远镜
    return dict(hx=-2, hy=-23, lean=.0, hr=4, hdx=0, fn=(-7, 0), ff=(10, -3.4), an=(41, -88), han=-58, af=(45, -93), haf=-56, grip=.8, eye=.7, tail=tail(-2, -23, .15, .6), front=[coat_front], behind=[coat_back], hold=[lambda cv: bino(G(cv, (47, -96), -.05, 1.25))])
def nade(k, i): # 一战没有榴弹发射器，手里攥着木柄手榴弹走
    w = walk(k, 8); H = A([37., -50.]); return dict(w, lean=.12, hr=6, eye=1., ear=2, an=tuple(H), han=-24, grip=1., behind=[lambda cv: ruck(G(cv, (-12, -55), .08), i)], hold=[draw('gren1', H + rot((5, -.4), -.9), -.9, 1.5)])
# 三个年代的步枪、轻机枪、榴弹怎么端着走
RIFLE = {1: lambda k, i: march(k, 'rifle1', .24, 13, 1.22, 2.6, (-3.4, 3.2), seed=i), 2: lambda k, i: march(k, 'rifle2', .26, 14.4, 1.22, 3, (-3.4, 3.8), seed=i), 3: lambda k, i: march(k, 'rifle3', .30, 15.4, 1.26, 1.4, seed=i)}
LMG = {1: lambda k, i: march(k, 'lmg1', .22, 12, 1.16, 3.4, (-.3, 5.4), seed=i), 2: lambda k, i: march(k, 'lmg2', .22, 11, 1.18, 3.2, (-.3, 5.4), seed=i), 3: lambda k, i: march(k, 'lmg3', .24, 15.4, 1.2, 1.6, (-.3, 5.4), seed=i)}
GREN = {1: nade, 2: lambda k, i: march(k, 'gren2', .16, 14.4, 1.12, 3, (-3.4, 3.8), seed=i), 3: lambda k, i: march(k, 'gren3', .20, 17.4, 1.3, 5., (.2, 5.2), seed=i)}
def squad(e): # 一个步兵班九只：班长，两个火力组各四只。现代的名字不带尾巴，一战二战是 rf1_1、rf1_2
    t = '' if e == 3 else f'_{e}'; return {'lead' + t: rat('hei', lead(e), e, webbing), **{n + t: rat(w, f[e](k, i), e, webbing) for i, (n, w, f, k) in enumerate([('tl1', 'lan', RIFLE, 0), ('rf1', 'zong', RIFLE, 4), ('ar1', 'hui', LMG, 1), ('gr1', 'xian', GREN, 6), ('tl2', 'xiang', RIFLE, 5), ('rf2', 'tou', RIFLE, 2), ('ar2', 'zong', LMG, 4), ('gr2', 'hui', GREN, 3)])}}
WHO = dict(
    cook1=rat('xiang', carry(1), 'cook', apron), cook2=rat('xian', serve(), 'cook', apron), cook3=rat('hui', carry(5), 'cook', apron), dd=rat('dd', dine()), ny=rat('ny', dine(1)), eat1=rat('zong', dine()),
    **squad(1), **squad(2), **squad(3),
    boss=rat('hood', gunner(), 'officer', greatcoat), boss2=rat('hood', scout(), 'officer', greatcoat))
for k in ('xiang', 'xian', 'hui', 'zong', 'hei', 'lan', 'tou'): CAST[k] = dict(CAST[k], gear=('strap',))
CAST['hood'] = dict(CAST['tou'], coat=(.47, .50, .56), back=(.36, .385, .44), muz=(.60, .62, .66), seed=97)
BOXES = dict(cook2=(-100, -140, 126, 14), boss=(-100, -146, 150, 14))
def one(j):
    n, out, S = j; w = WHO[n]; cv = Canvas(BOXES.get(n, (-100, -146, 126 if '_' in n else 104, 14)), S, 2); WEAR[0] = w['wear']; arms.bipod = folded if n[:2] == 'ar' else BIPOD; paint(cv, w['who'], w['pose']); im = cv.image(); im.save(f'{out}/{n}.png'); return n, im.size
# ---------- 游戏里用的帧：python camp.py bake，出 art/camp.webp。帮手的毛色到游戏里再上，跟 bake.py 一样 ----------
def serving(k): # 从背着的桶里舀一勺，递碗
    H = A([(46., -74.), (47., -66.), (38., -58.)][k]); a = (-.5, -.2, .3)[k]; return dict(hx=-4, hy=-22, lean=(.10, .14, .08)[k], bend=.05, hr=(10, 18, 8)[k], fn=(-12, 0), ff=(10, -3.4), an=tuple(H), han=(0, 20, 30)[k], af=(40, -50), haf=-6, grip=.9, eye=.95, tail=tail(-4, -22, .15, (.6, .4, .5)[k]), behind=[lambda cv: urn(G(cv, (-11, -54), .10))], hold=[lambda cv: bowl(G(cv, (47, -52), -.04, 1.05), k > 0), lambda cv: ladle(G(cv, H + (1, -1), .78 + a * .5, .92))])
def stir(k): # 在灶台前头搅锅：锅是另一张图
    q = k / 4 * 2 * math.pi; H = A([48 + 7 * math.cos(q), -76 + 2.5 * math.sin(q)]); return dict(hx=-3, hy=-23, lean=.12 + .02 * math.cos(q), hr=14, fn=(-13, 0), ff=(9, -3.4), an=tuple(H), han=30, af=(37, -58), haf=0, grip=.9, eye=.95, tail=tail(-3, -23, .15, .5 + .3 * math.sin(q)), hold=[lambda cv: ladle(G(cv, H + (0, -1), 1.15 + .16 * math.cos(q), .95))])
def post_(look, a, rec, low=None): # 塔顶那挺后头：枪和架子游戏里另画
    p = hmg('m2', a, rec)
    if low is not None: p.update(eye=1., ear=2, breath=low); p['hr'] = p['hr'] * .3 + 4 + low; p['hdy'] -= 2
    if look: p.update(front=[coat_front], behind=[coat_back])
    return p
def peer(look, b): p = scout(); p.update(breath=b, hr=4 + b); p.update({} if look else dict(front=[], behind=[])); return p
def jobs():
    J = [(f'x.cookw{k}', 'x', carry(k), 'cook', apron) for k in range(8)] + [(f'x.cooks{k}', 'x', serving(k), 'cook', apron) for k in range(3)] + [(f'x.cookt{k}', 'x', stir(k), 'cook', apron) for k in range(4)]
    J += [(f'{w}.dine{k}', w, dine((0, 1.4, .4, -.6)[k]), 0, None) for w in ('x', 'dd', 'ny') for k in range(4)]
    for e in (1, 2, 3):
        for r, f in (('r', RIFLE), ('m', LMG), ('g', GREN)): J += [(f'x.sq{e}{r}{k}', 'x', f[e](k, 1 + 'rmg'.index(r)), e, webbing) for k in range(8)]
    for look, (hat, wear) in enumerate(((2, webbing), ('officer', greatcoat))):
        N = NP['hmg']; J += [(f'x.bos{look}a{k}', 'x', post_(look, float(a), 0), hat, wear) for k, a in enumerate(N)] + [(f'x.bos{look}r{k}', 'x', post_(look, float(a), 1), hat, wear) for k, a in enumerate(N)] + [(f'x.bos{look}i{k}', 'x', post_(look, .1, 0, (1, -1)[k]), hat, wear) for k in (0, 1)] + [(f'x.bos{look}s{k}', 'x', peer(look, (1, -1)[k]), hat, wear) for k in (0, 1)]
    return [(n, w, False, (-112, -152, 104, 14), None, 0, p, h, q) for n, w, p, h, q in J]
def frame(i):
    import bake; n, w, _, box, _, _, p, hat, wear = jobs()[i]; CAST['x'] = dict(CAST['x'], gear=('strap',) if wear else CAST['x'].get('gear', ())); cv = Canvas(box, bake.Q * bake.UP, 2, 8 if w == 'x' else 3); WEAR[0] = wear; arms.bipod = folded if n[:4] == 'x.sq' and n[5] == 'm' else BIPOD
    if hat: p['hat'] = hat
    paint(cv, w, p); bake.save(n, w, cv, box); return n
if __name__ == '__main__' and sys.argv[1] == 'bake':
    from multiprocessing import Pool; import bake; J = jobs(); pre = sys.argv[2].split(',') if len(sys.argv) > 2 else ['']
    with Pool(14) as P: print(sum(1 for _ in P.imap_unordered(frame, [i for i, j in enumerate(J) if any(j[0].startswith(q) for q in pre)], chunksize=2)), '格')
    bake.sheet('camp', J); sys.exit()
if __name__ == '__main__':
    from multiprocessing import Pool; out = sys.argv[1]; os.makedirs(out, exist_ok=True); L = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'all' else list(WHO); S = float(sys.argv[3]) if len(sys.argv) > 3 else 6
    with Pool(8) as P:
        for r in P.imap_unordered(one, [(n, out, S) for n in L]): print(*r, flush=True)
