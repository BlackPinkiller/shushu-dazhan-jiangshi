"""营地的新角色：炊事员、菜农、护士、医生、探索小分队、指挥官。衣帽、背的、手里拿的都在这儿画，鼠还是 bigrat 那只。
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
    g.plate([(8.2, -2.6), (13, -3.4), (18, -3), (21.8, -1.2), (24, 1.2), (23, 2), (19.6, 1), (15.6, .5), (11.4, .7), (8.8, .9)], ((.062, .058, .062), .02, 5, (.16, .15, .15), .2, 2), bev=1., round=1., wear=.25, seed=8); g.line([(12.6, -2.3), (17.8, -1.9), (21.4, -.3)], (.52, .52, .54), .5, .6); g.rod([(2.6, -1.2), (8.4, -2.7), (13.4, -2.9)], .7, 'brass', wear=.3); g.disc(8.6, -8.2, 2.7, 3.2, mat='brass', bev=1.1, wear=.3); g.disc(8.6, -7.4, 1.1, 1.2, mat='dark', bev=.4, wear=0); [g.disc(8.6 + x, -9.4 + y, .5, .6, mat='dark', bev=.2, wear=0) for x, y in ((-1.2, .2), (0, -.5), (1.2, .2))]
STRAW = ((.70, .575, .32), .05, 5, (.86, .75, .48), .3, 2); DENIM = (.255, .315, .375)
def cap_straw(g): # 草帽：宽檐，帽顶缠一圈红布
    g.plate([(-28, -1.6), (-20, -6.6), (-6, -8.6), (8, -8.4), (21, -5), (28.6, 1.4), (20, 4.4), (6, 4), (-8, 4.2), (-20, 3.6)], STRAW, bev=1., round=3, puff=.35, wear=.5, seed=4); [g.line([(-26 * q, -1.2 * q - 1), (-8 * q, -7.6 * q), (9 * q, -7.4 * q), (26 * q, .8)], (.44, .34, .17), .4, .45) for q in (.72, .86, .97)]
    g.plate([(-13, -3.4), (-13.4, -11), (-9, -17.6), (0, -19.4), (8.6, -17.4), (13, -10.4), (13.4, -2.6), (0, -5)], STRAW, bev=.6, round=3.4, puff=.7, wear=.4, seed=5); [g.line([(x * 1.02, -4), (x * .96, -12), (x * .6, -18)], (.44, .34, .17), .35, .4) for x in (-9, -4.6, 0, 4.6, 9)]
    g.plate([(-13.6, -3), (-13.6, -7.4), (0, -9.6), (13.4, -6.8), (13.5, -2.4), (0, -5)], ((.42, .13, .095), .05, 5, (.55, .25, .2), .3, 2), bev=.7, round=.6, seed=7)
CROSS = ((.17, .36, .235), .1, 7, (.4, .5, .42), .3, 0)
def plus(g, x, y, r, m=LINEN, c=CROSS): g.plate(rect(x - r * 1.3, y - r * 1.3, x + r * 1.3, y + r * 1.3), c, bev=.4, round=r * .3, under=.2, wear=.2); g.plate(rect(x - r, y - r * .34, x + r, y + r * .34), m, bev=.2, round=.2, under=0, wear=0); g.plate(rect(x - r * .34, y - r, x + r * .34, y + r), m, bev=.2, round=.2, under=0, wear=0)
def cap_nurse(g): # 护士帽：白的，前头翻起一道边，别着标志
    g.plate([(-12.6, -1), (-15.4, -8), (-11, -13.6), (0, -15), (9.6, -12.6), (12.6, -5), (11.6, -1.6), (0, -4.6)], LINEN, bev=.6, round=2.6, puff=.55, wear=.2, seed=3); g.plate([(-13.4, 2.8), (-14.8, -5.4), (-6, -9.4), (4, -10.4), (13.6, -8), (13.4, .2), (5, -1.8), (-4, -.8), (-9, 1)], LINEN, bev=1., round=1., wear=.3, seed=5); g.line([(-14.2, -4.2), (-5, -7.9), (4, -8.9), (13.2, -6.7)], CROSS[0], .8, .9); plus(g, 5, -5.2, 2.5)
def cap_doc(g): # 额镜：一圈黑带子，圆镜子翻在额头上
    g.plate([(-13.4, 2), (-13.8, -2.6), (-5, -5.4), (4, -6), (12.4, -4.2), (12.8, -.6), (4, -2), (-5, -1.2)], ((.105, .10, .095), .2, 8, (.25, .24, .22), .3, 0), bev=.7, round=.7, seed=4); g.disc(9.6, -9.6, 6.8, 7.4, mat='steel', bev=1.5, wear=.25, seed=6); g.disc(9.6, -9.6, 4.9, 5.4, mat=((.74, .80, .84), .95, 26, (.9, .95, 1), .1, 0), bev=.6, wear=0); g.disc(9.8, -9.4, 1.1, 1.2, mat='dark', bev=.2, wear=0); g.line([(6.4, -12.4), (8.6, -13.6)], (1, 1, 1), .8, .8)
def cap_band(g): # 头上缠的绷带
    g.plate([(-14.2, 2.4), (-14.6, -5.6), (-7, -10.6), (2, -11.8), (11.4, -9), (13.6, -2.6), (12.4, .6), (4, -2), (-5, -1)], LINEN, bev=.8, round=2.2, puff=.4, wear=.15, seed=21); [g.line(p, (.66, .63, .56), .7, .75) for p in ([(-14, -2.6), (-5, -6.4), (4, -7.4), (13, -4.6)], [(-12.6, -7.4), (-3, -3.4), (6, -4.2), (12.6, -1.4)], [(-10, 0), (-2, -8.6), (6, -11)])]; g.plate([(3.6, -8.8), (8.4, -8.2), (8, -4.6), (3.4, -5)], ((.40, .15, .12), .02, 4, (.5, .25, .2), .2, 0), bev=.2, round=1.2, under=0, wear=0)
def folded(g, x, y, *k, **kw): g.rod([(x, y + 1.4), (x - 15, y + 2.6)], .8, 'blue'); g.rod([(x, y + 2.6), (x - 15, y + 4)], .8, 'blue')
HATS = dict(cook=cap_cook, officer=cap_officer, straw=cap_straw, nurse=cap_nurse, doc=cap_doc, band=cap_band); _helmet = arms.helmet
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
def bib(cv, at_, mb, sd): # 菜农的旧牛仔围裙
    b0, b1 = A(at_(.25, 1.02)), A(at_(.3, -.12)); strap(cv, [at_(4.55, .1), at_(4.2, .34), at_(3.5, .5)], 1.3, (.24, .29, .34), sd, mb, False); cloth_on(cv, [at_(3.4, .30), at_(3.38, 1.), at_(2.6, 1.05), at_(1.6, 1.07), b0 + (1.6, 6), b0 + (-3, 11), b1 + (5, 12), b1 + (-1, 9), at_(.8, -.16), at_(1.6, -.2), at_(2.6, .02)], DENIM, sd + 3); strap(cv, [at_(1.72, -1.), at_(1.62, -.5), at_(1.52, .1), at_(1.5, .6), at_(1.56, 1.02)], 1.5, (.22, .265, .31), sd + 1, mb, False)
    for t, u, r in ((1.2, .5, 2.8), (.7, .8, 2.2)): x, y = at_(t, u); cv.rgb[:] *= 1 - .3 * cv.blob(x, y, r, r * 1.3, .4)[..., None]        # 泥印子
def pinny(cv, at_, mb, sd): # 护士的白围裙，胸口一个标志
    b0, b1 = A(at_(.25, 1.02)), A(at_(.3, -.12)); strap(cv, [at_(4.55, .1), at_(4.2, .34), at_(3.8, .5)], 1.2, (.84, .82, .77), sd, mb, False); strap(cv, [at_(4.4, -.7), at_(4.1, -.3), at_(3.8, .2)], 1.2, (.80, .78, .73), sd + 5, mb, False)
    cloth_on(cv, [at_(3.85, .22), at_(3.82, .98), at_(3., 1.05), at_(2, 1.06), at_(1, 1.07), b0 + (1.6, 7), b0 + (-3, 12.6), b1 + (6, 13.6), b1 + (-1.4, 10), at_(.8, -.34), at_(1.6, -.36), at_(2.6, -.1), at_(3.4, .1)], (.875, .865, .82), sd + 3); strap(cv, [at_(1.72, -1.), at_(1.62, -.5), at_(1.52, .1), at_(1.5, .6), at_(1.56, 1.02)], 1.6, CROSS[0], sd + 1, mb, False)
    g = G(cv, A(at_(2.75, .58)), .06); plus(g, 0, 0, 3.4); p0, p1 = A(at_(.9, .12)), A(at_(.86, .72)); cv.strands([[p0, (p0 + p1) / 2 + (0, 6.6), p1]], (.56, .54, .50), .34, .34, .7)
def labcoat(cv, at_, mb, sd): # 医生的白大褂：敞着怀，听诊器挂在脖子上
    b0, b1 = A(at_(.25, 1.02)), A(at_(.3, -.12)); W_ = (.86, .855, .825)
    cloth_on(cv, [at_(4.5, -1.1), at_(4.5, -.2), at_(4.2, .3), at_(3.2, .46), at_(2.1, .52), at_(1, .6), b0 + (-8, 13), b1 + (-2, 17), b1 + (-15, 14), at_(.6, -1.2), at_(2., -1.2), at_(3.6, -1.2)], W_, sd + 3, .55, .7, 1.2); cloth_on(cv, [at_(4.3, .62), at_(3.6, .8), at_(2.4, .92), at_(1.2, 1.), b0 + (1, 9), b0 + (4.6, 7), at_(1.4, 1.08), at_(3, 1.08), at_(4.1, .96)], W_, sd + 4, .4, .5, .8)
    q = [at_(4.6, -.1), at_(4., .34), at_(3.3, .6), at_(2.7, .66)]; strap(cv, q, .9, (.10, .10, .10), sd + 6, mb, False); strap(cv, [at_(4.5, .6), at_(3.9, .74), at_(3.3, .62)], .9, (.10, .10, .10), sd + 7, mb, False); G(cv, A(at_(2.6, .66))).disc(0, 0, 2.5, mat='steel', bev=.8, wear=.2)
    e = G(cv, A(at_(3.2, -.05)), .06); e.plate([(-3.4, -.6), (3.4, -.6), (3.2, 5), (-3.2, 5)], ((.80, .795, .765), .02, 4, (.9, .9, .85), .1, 2), bev=.5, round=.6, puff=.1); e.rod([(-1, -2.4), (-1, 2)], .55, 'dark'); e.rod([(1, -2), (1, 2)], .5, ((.42, .13, .095), .4, 9, (.6, .3, .2), .1, 0))
def sling(cv, at_, mb, sd): # 吊着胳膊的三角巾
    strap(cv, [at_(4.5, -.5), at_(4.1, 0), at_(3.7, .5)], 1.7, (.80, .77, .69), sd, mb, False); strap(cv, [at_(4.4, .75), at_(4., .8), at_(3.5, .8)], 1.7, (.80, .77, .69), sd + 2, mb, False)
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
def hoe(g, L=82, s=1): g.rod([(-2, 0), (L * .5, -.7), (L, 0)], 1.35, ((.44, .32, .19), .1, 7, (.62, .5, .34), .5, 1), wear=.6); g.plate([(x, y * s) for x, y in ((L - 3, -2.4), (L + 3, -2.4), (L + 4, 4), (L + 6.6, 17), (L - 4, 17.6), (L - 2.4, 4))][::s], 'steel', bev=.9, round=1., rust=.3, wear=.9, seed=3)
def wcan(g, pour=0): # 洒水壶
    g.rod([(-6, -9), (-10, -19), (2, -23), (8, -9)], 1., 'steel', wear=.5); g.rod([(8, 3), (19, -5), (25, -13)], 1.7, 'steel', wear=.6); g.plate([(22.6, -15.6), (28.4, -11.4), (26.6, -9.4), (21.6, -13.4)], 'steel', bev=.6, round=.8, wear=.7)
    g.plate([(-10, -9), (9, -9), (10.4, 9), (-11, 9)], 'steel', bev=1.2, round=1.6, puff=.4, rust=.12, wear=1., seed=8); g.line([(-10.4, 3.4), (10, 3.4)], (.24, .26, .27), .5, .6)
    if pour: [g.line([(25 + q * 1.1, -10.4 + q), (31 + q * 2.4, -3 + q * 2), (34 + q * 3, 9 + (q + pour) % 3 * 5)], (.62, .74, .80), .42, .75) for q in range(-1, 4)]
def medbag(g): # 急救箱：帆布面、皮带扣，盖上一个标志
    g.rod([(-5, -9), (-4.4, -14), (4.4, -14), (5, -9)], 1., LEATHER, wear=.4); g.plate([(-13, -9), (13, -9), (14, 9.6), (-14, 9.6)], KHAKI, bev=1.6, round=2., puff=.28, seed=12); g.plate([(-13.6, -9.8), (13.6, -9.8), (13.6, -.6), (-13.6, -.6)], KHAKI, bev=1.2, round=1.4, puff=.16, seed=13); plus(g, 0, -.4, 4.6); [g.plate(rect(x - 1.1, -5, x + 1.1, 4), LEATHER, bev=.4, round=.4) for x in (-9.4, 9.4)]
def roll(g, k=0): g.ball(0, 0, 4.4, 4., mat=LINEN, wear=0, seed=5); g.disc(0, 0, 1.5, mat=((.70, .68, .62), .02, 4, (.8, .8, .7), 0, 0), bev=.3, wear=0); g.line([(-3.4, 2.6), (-9, 6 + k), (-15, 5.4 + k * 2)], (.86, .84, .78), 1.7, .95)      # 绷带卷，拖着一截
def clip(g): g.plate(rect(-8, -11, 8, 11), ((.44, .32, .19), .1, 7, (.62, .5, .34), .5, 1), bev=.8, round=1.); g.plate(rect(-6.8, -8.6, 6.8, 9.8), LINEN, bev=.3, round=.4, wear=0); g.plate(rect(-3.4, -12.4, 3.4, -9), 'steel', bev=.7, round=.6); [g.line([(-5, y), (5 - (i % 3) * 1.6, y)], (.35, .37, .42), .4, .7) for i, y in enumerate((-5.4, -2.6, .2, 3., 5.8))]
# 后勤日常用的东西（12-26：“城墙后面新增后勤鼠鼠的活动…种地,做饭,日常,学习等等”）
PINE, PAPER = ((.44, .32, .19), .1, 7, (.62, .5, .34), .5, 1), ((.84, .80, .69), .02, 4, (.95, .92, .82), .1, 0)
def book(g, k=0): # 翻开的书；k=2 正翻着一页
    g.plate([(-13, -7), (0, -4.4), (13, -8), (13, 7.6), (0, 10.4), (-13, 8.4)], ((.36, .16, .13), .12, 7, (.55, .35, .3), .3, 0), bev=1., round=.6); g.plate([(-11.6, -7.6), (-.3, -4.8), (-.3, 8.6), (-11.6, 6.8)], PAPER, bev=.5, round=.3, wear=0); g.plate([(.3, -4.8), (11.6, -8.6), (11.6, 6), (.3, 8.6)], PAPER, bev=.5, round=.3, wear=0); [g.line([(x0, y + s * x0 * .24), (x1, y + s * x1 * .24)], (.34, .33, .33), .42, .7) for y in (-2.6, 0, 2.6, 5.2) for x0, x1, s in ((-9.8, -2, -.3), (2, 9.6, -.8 + .5 * (y > 2)))]
    if k == 2: g.plate([(-.2, -4.8), (4, -13), (6.4, 1), (.2, 8.6)], PAPER, bev=.4, round=.3, wear=0)
def axe(g): g.rod([(-2, 0), (22, -.8), (44, 0)], 1.5, PINE, wear=.6); g.plate([(37, -3), (44, -3), (45, 3), (47.4, 11.6), (35, 12), (37.4, 3)], 'steel', bev=1.3, round=.8, rust=.3, wear=.9, seed=4)
def hammer(g): g.rod([(-3, 0), (17, 0)], 1.35, PINE, wear=.6); g.cyl(-4.6, 6, 2.4, 2.4, y=0, mat='steel') if 0 else g.plate([(15, -6.4), (20.4, -6.4), (20.4, 5.6), (15, 5.6)], 'steel', bev=1.4, round=1., rust=.25, wear=.8)
def fan(g, n=4): [g.sub(0, 0, math.radians(-34 + 22 * i)).plate(rect(-3.4, -15, 3.4, -3), PAPER, bev=.4, round=.8, wear=0) for i in range(n)]; [g.sub(0, 0, math.radians(-34 + 22 * i)).disc(0, -9, 1.5, 1.8, mat=(((.45, .08, .07) if i % 2 else (.08, .08, .09)), .02, 4, (.4, .4, .4), 0, 0), bev=.2, wear=0) for i in range(n)]
def guitar(g): # 木吉他
    W = ((.50, .29, .13), .22, 12, (.75, .55, .35), .5, 1); g.plate([(10, -2.6), (50, -2), (50, 2), (10, 2.6)], ((.20, .13, .09), .15, 8, (.4, .3, .2), .4, 1), bev=.8, round=.4); g.plate([(48, -3.4), (58, -4.4), (59, 4), (48, 3.4)], PINE, bev=.9, round=.8); g.plate([(-20, -9), (-12, -13), (-4, -9.4), (4, -10), (11, -7), (13, 0), (11, 7), (4, 10), (-4, 9.4), (-12, 13), (-20, 9), (-22, 0)], W, bev=1.8, round=5, puff=.3, seed=6); g.disc(1.4, 0, 4, 4, mat=((.05, .03, .02), .02, 4, (.1, .1, .1), 0, 0), bev=.4, wear=0); g.plate(rect(-14.6, -4, -12.4, 4), 'dark', bev=.4, round=.3); [g.line([(-13, y), (52, y * .7)], (.72, .70, .64), .28, .8) for y in (-1.6, -.5, .6, 1.7)]
def box_(g, c=None): # 弹药箱
    m = c or KHAKI; g.plate(rect(-17, -11, 17, 11), m, bev=1.6, round=1.2, puff=.14, seed=22); g.plate(rect(-17.8, -11.6, 17.8, -4.6), m, bev=1.2, round=1., puff=.1, seed=23); [g.plate(rect(x - 1.2, -7, x + 1.2, 0), 'steel', bev=.5, round=.4) for x in (-9, 9)]; g.line([(-8, 4), (8, 4)], (.80, .74, .52), .9, .7); g.line([(-5, 7), (5, 7)], (.80, .74, .52), .7, .6)
def sheet_(g, k): g.plate([(-14, 0), (-7, 1.6), (0, .4), (7, 1.8), (14, 0), (13 + k, 13), (14, 26), (6, 24 + k), (-2, 26), (-12, 24.6), (-13 - k, 12)], LINEN, bev=1., round=2., puff=.3, wear=.1, seed=31)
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
def till(k): # 锄地：举、落、刨、拖
    a, P, ln = ((-1.12, (22, -54), .02), (-.36, (20, -61), .10), (.80, (25, -67), .22), (.98, (17, -72), .15))[k]; d, P = A([math.cos(a), math.sin(a)]), A(P, float); return dict(hx=-4, hy=-22, lean=ln, bend=.05, hr=(6, 10, 18, 16)[k], fn=(-14, 0), ff=(11, -3.4), an=tuple(P + 9 * d), han=math.degrees(a) * .5 + 6, af=tuple(P + 33 * d), haf=math.degrees(a) * .5, grip=1., eye=.95, tail=tail(-4, -22, .15, (.7, .5, .3, .4)[k]), hold=[lambda cv: hoe(G(cv, P, a, .98))])
def water(k): w = walk(k, 8); H = A([31., -37.]); return dict(w, lean=.12, hr=4, an=tuple(H), han=-60, grip=1., hold=[lambda cv: wcan(G(cv, H + (0, 18), .04 * math.sin(k * .8), .95))])
def medic(k): w = walk(k, 8); H = A([33., -36.]); return dict(w, lean=.16, hr=4, eye=1., ear=1, an=tuple(H), han=-62, grip=1., hold=[lambda cv: medbag(G(cv, H + (0, 16), .05 * math.sin(k * .8), .95))])        # 拎着急救箱跑
def wrap(k): # 蹲下来缠绷带
    H = A([(41., -40.), (45., -47.), (37., -49.)][k]); return dict(hx=-4, hy=-17, lean=.22, bend=.10, hr=(18, 14, 16)[k], hdy=2, fn=(-13, 0), ff=(12, -3.4), an=tuple(H), han=(6, -10, 10)[k], af=(44, -34), haf=-6, grip=.9, eye=.95, ear=1, tail=tail(-4, -17, .1, (.5, .6, .4)[k]), hold=[lambda cv: roll(G(cv, H + (4, -2), .2 * k), k)])
def patient(k): # 坐在担架边上：腿搭在外头，一条胳膊吊着，另一只手撑着膝盖
    H = A([28., -31.]); return dict(hx=-6, hy=-10, lean=.02, bend=.06, hr=(8, 14)[k], hdy=(0, 1.2)[k], fn=(17, -1), ff=(23, -3.4), an=tuple(H), han=-24, af=(27, -20), haf=20, grip=.5, eye=(.9, .55)[k], ear=1, tail=tail(-6, -10, -.2, .4 + .1 * k), hold=[lambda cv: G(cv, H + (-6, 3), -.18).plate([(-15, -6), (9, -7), (12, 1), (6, 7), (-12, 6)], LINEN, bev=1., round=3., puff=.4, wear=.2, seed=9)])
def sit(hr=8, **k): return dict(dict(hx=-6, hy=-10, lean=.03, bend=.06, hr=hr, fn=(17, -1), ff=(23, -3.4), an=(26, -24), han=-10, af=(31, -22), haf=0, grip=.5, eye=.95, ear=1, tail=tail(-6, -10, -.2, .45)), **k)
def read_(k): H = A([33., -36.]); return sit((18, 14, 16)[k], an=tuple(H + ((0, -7) if k == 2 else (0, 0))), han=-30, af=(43, -38), haf=-20, grip=.85, eye=(.8, .7, .8)[k], hold=[lambda cv: book(G(cv, H + (5, -6), -.16), k)])
def teach(k): a = (-.62, -.42, -.80)[k]; H = A([40., -62. + 3 * k]); return dict(hx=-3, hy=-24, lean=.03, hr=(-4, 4, -8)[k], hdy=(0, .6, -.4)[k], fn=(-10, 0), ff=(8, -3.4), an=tuple(H), han=math.degrees(a), af=(30, -44 - 5 * k), haf=-40, grip=1., eye=1.05, ear=k, tail=tail(-3, -24, .15, .4 + .12 * k), hold=[lambda cv: G(cv, H, a).rod([(-9, 0), (46, 0)], 1., PINE, wear=.4)])
def listen(k): return sit((-6, 10, -10)[k], **(dict(af=(33, -86), haf=-80, grip=.1) if k == 2 else {}), eye=(1.05, .9, 1.1)[k], hdy=(0, 1.4, -.6)[k])
def chop(k): # 抡斧子：举过头、落下、劈进去、拔出来
    a, P, ln = ((-2.0, (12, -76), -.04), (-.7, (27, -64), .12), (.42, (30, -44), .26), (.30, (26, -48), .18))[k]; d, P = A([math.cos(a), math.sin(a)]), A(P, float); return dict(hx=-4, hy=-22, lean=ln, bend=.05, hr=(0, 8, 18, 14)[k], fn=(-14, 0), ff=(12, -3.4), an=tuple(P + 2 * d), han=math.degrees(a) * .4, af=tuple(P + 17 * d), haf=math.degrees(a) * .4, grip=1., eye=.95, tail=tail(-4, -22, .15, (.7, .5, .3, .4)[k]), hold=[lambda cv: axe(G(cv, P, a, 1.05))])
def clean(k): # 枪横在腿上擦
    O, a, q = A([22., -28.]), -.20, 1.12; u = A([math.cos(a), math.sin(a)]); H = O + u * (18, 27, 34)[k] + (0, -4); return sit((16, 18, 14)[k], an=tuple(H), han=8, af=tuple(O + u * 4 + (4, 2)), haf=0, grip=.8, eye=.82, hold=[draw('rifle2', O, a, q), lambda cv: G(cv, H + (0, 1), a).plate([(-5, -3), (4, -4), (6, 2), (1, 6), (-5, 4)], LINEN, bev=.8, round=1.6, puff=.4, wear=.2, seed=8)])
def hang(k): H = A([32., -82. + 2 * k]); return dict(hx=-2, hy=-27, lean=-.02, hr=-14, fn=(-8, 0), ff=(7, -3.4), an=tuple(H), han=-70, af=(45, -84 + k), haf=-64, grip=.8, eye=1., ear=1, tail=tail(-2, -27, .1, .5 + .15 * k), hold=[lambda cv: sheet_(G(cv, H + (8, -1), .03), k * 1.6)])
def haul(k): w = walk(k, 8); H = A([35., -37. + .8 * math.sin(k * 1.57)]); return dict(w, lean=.02, hr=0, an=tuple(H), han=-6, af=tuple(H + (10, -3)), haf=0, grip=.8, eye=1., hold=[lambda cv: box_(G(cv, H + (7, -14), .02))])
def knock(k): # 跪着敲木板：举、落、敲中
    a, H = ((-1.7, (30, -56)), (-.8, (36, -46)), (.12, (37, -30)))[k]; H = A(H, float); return dict(hx=-4, hy=-17, lean=.20, bend=.10, hr=(8, 14, 20)[k], fn=(-13, 0), ff=(12, -3.4), an=tuple(H), han=math.degrees(a) * .5, af=(42, -22), haf=20, grip=1., eye=.92, ear=1, tail=tail(-4, -17, .1, .5 - .1 * k), hold=[lambda cv: hammer(G(cv, H, a, 1.1))])
def cards(k): H = A([32., -38.]); return sit((12, 2)[k], an=tuple(H), han=-40, af=((38, -32), (50, -34))[k], haf=(0, 10)[k], grip=.9, eye=(.85, 1.05)[k], hold=[lambda cv: fan(G(cv, H + (3, -2), .1, .95), 4 - k)])
def strum(k): O, a = A([18., -29.]), -.34; u = A([math.cos(a), math.sin(a)]); return sit((6, -2)[k], hdy=(0, .8)[k], an=tuple(O + (1 + 2 * k, -5 + 9 * k)), han=60, af=tuple(O + u * 42 + (0, 3)), haf=-50, grip=.7, eye=(.5, .75)[k], ear=k, hold=[lambda cv: guitar(G(cv, O, a, .95))])
def warm(k): return sit((4, 8)[k], an=(39, -33 - 2 * k), han=-20, af=(43, -29 + k), haf=-10, grip=.1, eye=(.8, .55)[k])
DAILY = dict(lrd=(read_, 3), ltc=(teach, 3), lls=(listen, 3), lch=(chop, 4), lcl=(clean, 3), lhg=(hang, 2), lca=(haul, 8), lhm=(knock, 3), lcd=(cards, 2), lgt=(strum, 2), lwm=(warm, 2))
def chart(k): # 医生：拿着夹板看，抬头看一眼病床
    b = (0, .8, .3, -.5)[k]; H = A([35., -53. + b]); return dict(hx=-3, hy=-23, lean=.05, hr=(18, 18, 2, 16)[k], hdy=b, fn=(-10, 0), ff=(9, -3.4), an=tuple(H + ((3, -2) if k == 1 else (0, 0))), han=-16, af=(44, -56 + b), haf=-24, grip=.9, eye=(.8, .75, 1.05, .8)[k], ear=0, tail=tail(-3, -23, .15, .5 + .08 * k), hold=[lambda cv: clip(G(cv, (42, -61 + b), .22, 1.))])
def pace_(k): w = walk(k, 8); H = A([30., -50.]); return dict(w, lean=.06, hr=6, an=tuple(H), han=-10, af=(37, -53), haf=-16, grip=.9, hold=[lambda cv: clip(G(cv, (36, -58), .3, .95))])
def shoulder(k): # 扛着锄头走
    w = walk(k, 8); H = A([35., -52.]); a = math.pi + .56; P = H + (6, 4); return dict(w, lean=.10, hr=4, an=tuple(H), han=-30, grip=1., hold=[lambda cv: hoe(G(cv, P, a, .98), 82, -1)])
def pour(k): H = A([44., -58. + k]); return dict(hx=-3, hy=-23, lean=.12, hr=14, fn=(-12, 0), ff=(10, -3.4), an=tuple(H), han=-20, af=(40, -50), haf=-10, grip=1., eye=.95, tail=tail(-3, -23, .15, .5 + .1 * k), hold=[lambda cv: wcan(G(cv, H + (6, 17), .62, .95), 1 + k)])
# 三个年代的步枪、轻机枪、榴弹怎么端着走
RIFLE = {1: lambda k, i: march(k, 'rifle1', .24, 13, 1.22, 2.6, (-3.4, 3.2), seed=i), 2: lambda k, i: march(k, 'rifle2', .26, 14.4, 1.22, 3, (-3.4, 3.8), seed=i), 3: lambda k, i: march(k, 'rifle3', .30, 15.4, 1.26, 1.4, seed=i)}
LMG = {1: lambda k, i: march(k, 'lmg1', .22, 12, 1.16, 3.4, (-.3, 5.4), seed=i), 2: lambda k, i: march(k, 'lmg2', .22, 11, 1.18, 3.2, (-.3, 5.4), seed=i), 3: lambda k, i: march(k, 'lmg3', .24, 15.4, 1.2, 1.6, (-.3, 5.4), seed=i)}
GREN = {1: nade, 2: lambda k, i: march(k, 'gren2', .16, 14.4, 1.12, 3, (-3.4, 3.8), seed=i), 3: lambda k, i: march(k, 'gren3', .20, 17.4, 1.3, 5., (.2, 5.2), seed=i)}
SMG = {1: lambda k, i: march(k, 'mp18', .24, 12.4, 1.22, 2.8, (-5, 4), seed=i), 2: lambda k, i: march(k, 'mp40', .24, 11, 1.24, 5, seed=i), 3: lambda k, i: march(k, 'mp5', .28, 12, 1.26, 3, seed=i)}
def squad(e): # 一个步兵班九只：班长，两个火力组各四只。现代的名字不带尾巴，一战二战是 rf1_1、rf1_2
    t = '' if e == 3 else f'_{e}'; return {'lead' + t: rat('hei', lead(e), e, webbing), **{n + t: rat(w, f[e](k, i), e, webbing) for i, (n, w, f, k) in enumerate([('tl1', 'lan', RIFLE, 0), ('rf1', 'zong', RIFLE, 4), ('ar1', 'hui', LMG, 1), ('gr1', 'xian', GREN, 6), ('tl2', 'xiang', RIFLE, 5), ('rf2', 'tou', RIFLE, 2), ('ar2', 'zong', LMG, 4), ('gr2', 'hui', GREN, 3)])}}
WHO = dict(
    cook1=rat('xiang', carry(1), 'cook', apron), cook2=rat('xian', serve(), 'cook', apron), cook3=rat('hui', carry(5), 'cook', apron), dd=rat('dd', dine()), ny=rat('ny', dine(1)), eat1=rat('zong', dine()),
    **squad(1), **squad(2), **squad(3),
    farm0=rat('xiang', till(0), 'straw', bib), farm1=rat('hui', till(1), 'straw', bib), farm2=rat('xiang', till(2), 'straw', bib), farm3=rat('hui', till(3), 'straw', bib), farm4=rat('xian', water(1), 'straw', bib), farm5=rat('zong', shoulder(2), 'straw', bib),
    nur0=rat('xian', medic(1), 'nurse', pinny), nur1=rat('xiang', wrap(1), 'nurse', pinny), nur2=rat('hui', medic(5), 'nurse', pinny), doc0=rat('zong', chart(0), 'doc', labcoat), doc1=rat('hei', chart(2), 'doc', labcoat), doc2=rat('hui', pace_(1), 'doc', labcoat), pat0=rat('xian', patient(0), 'band', sling), **{f'd_{n}{k}': rat(('hei', 'zong', 'hui', 'xian', 'xiang', 'lan', 'tou')[i % 7], f(k)) for i, (n, (f, m)) in enumerate(DAILY.items()) for k in range(min(m, 4))}, smg1=rat('zong', SMG[1](0, 4), 1, webbing), smg2=rat('hui', SMG[2](1, 4), 2, webbing), smg3=rat('xiang', SMG[3](4, 4), 3, webbing), pat1=rat('hui', patient(1), 'band', sling),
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
    J += [(f'x.farmh{k}', 'x', till(k), 'straw', bib) for k in range(4)] + [(f'x.farmw{k}', 'x', water(k), 'straw', bib) for k in range(8)] + [(f'x.farmp{k}', 'x', pour(k), 'straw', bib) for k in range(2)] + [(f'x.farms{k}', 'x', shoulder(k), 'straw', bib) for k in range(8)]
    J += [(f'x.nurw{k}', 'x', medic(k), 'nurse', pinny) for k in range(8)] + [(f'x.nurb{k}', 'x', wrap(k), 'nurse', pinny) for k in range(3)] + [(f'x.docc{k}', 'x', chart(k), 'doc', labcoat) for k in range(4)] + [(f'x.docw{k}', 'x', pace_(k), 'doc', labcoat) for k in range(8)] + [(f'x.pat{k}', 'x', patient(k), 'band', sling) for k in range(2)] + [(f'x.{n}{k}', 'x', f(k), 0, None) for n, (f, m) in DAILY.items() for k in range(m)]
    for e in (1, 2, 3):
        for r, f in (('r', RIFLE), ('m', LMG), ('g', GREN), ('s', SMG)): J += [(f'x.sq{e}{r}{k}', 'x', f[e](k, 1 + 'rmgs'.index(r)), e, webbing) for k in range(8)]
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
