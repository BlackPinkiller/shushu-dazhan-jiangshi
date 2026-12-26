"""后院里叠在场景上的：地里的菜（一样三个长势）、四级灶台、鸡；给界面用的食材和饭菜小图。
python farm.py [看图夹]     写 art/farm.webp+json（游戏里画的）、art/food.webp+json（界面用的）
坐标跟鼠一样（站直 108），y 往下，地面 y=0"""
import os, sys, math, json
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from PIL import Image
from arms3 import *
from support import tyre, spoke, track, YEL
C = lambda r, g, b, sp=.1, wear=0., tx=0: ((r, g, b), sp, 7, (min(1, r * 1.3), min(1, g * 1.25), min(1, b * 1.2)), wear, tx)
LEAF, LEAF2, YOUNG, DRY, STEM = C(.215, .345, .125), C(.285, .405, .150), C(.40, .52, .19), C(.66, .52, .20), C(.36, .38, .17)
GOLD, ORANGE, CARROT, RED_, WHITE_, POD = C(.78, .60, .24), C(.80, .40, .09, .3), C(.86, .42, .11, .25), C(.74, .10, .08, .5), C(.90, .88, .80), C(.42, .60, .20, .3)
rn = lambda s: np.random.default_rng(s)
def leaf(g, x, y, a, L, w, m=LEAF, bend=.0, tone=1.): h = g.sub(x, y, a, tone=tone); h.plate([(0, -.4), (L * .3, -w * .85), (L * .62, -w * .8 + bend), (L, bend * 2), (L * .62, w * .8 + bend), (L * .3, w * .85), (0, .4)], m, bev=.6, round=w * .7, puff=.35, wear=0, under=.45, seed=int(x * 7 + L)); h.line([(0, 0), (L * .5, bend * .5), (L * .9, bend * 1.7)], tuple(min(1, v * 1.5) for v in m[0]), .4, .55)
def blade(g, x, a, L, m, r=1., curl=.3, tone=1.): g.sub(0, 0, tone=tone).rod([(x, 0), (x + L * .5 * math.sin(a), -L * .55 * math.cos(a)), (x + L * math.sin(a + curl), -L * math.cos(a + curl))], [r, r * .85, r * .25], m, wear=0, under=.35)
# ---------- 菜：st 0 刚冒头 1 长到一半 2 熟了 ----------
def rice(g, st):
    q = rn(1); n = (6, 13, 17)[st]; L = (13, 30, 38)[st]
    for i in range(n): a = q.uniform(-.55, .55); blade(g, q.uniform(-4, 4), a, L * q.uniform(.75, 1.1), (YOUNG, LEAF2, DRY)[st], (.9, 1.1, 1.05)[st], .25 * np.sign(a), q.uniform(.75, 1.1))
    if st == 2:
        for i in range(8): a = q.uniform(-.5, .5); x, y = L * math.sin(a) * 1.05, -L * math.cos(a); s = 1 if a > 0 else -1; g.rod([(x * .8, y * .9), (x + s * 3, y - 1), (x + s * 9, y + 7)], [.6, .6, .5], STEM, wear=0); [g.ball(x + s * (3 + t * 6) + q.uniform(-1, 1), y - 1 + t * 8 + q.uniform(-1, 1), 1.5, 1.1, mat=GOLD, wear=0, under=.3) for t in np.linspace(0, 1, 6)]
def wheat(g, st):
    q = rn(2); n = (5, 11, 15)[st]; L = (13, 32, 42)[st]
    for i in range(n): a = q.uniform(-.3, .3); l = L * q.uniform(.8, 1.1); x = q.uniform(-7, 7); blade(g, x, a, l, (YOUNG, LEAF2, DRY)[st], .85, .06, q.uniform(.75, 1.1)); st == 2 and g.sub(x + l * math.sin(a), -l * math.cos(a), a - 1.57).plate([(-3, 0), (0, -2), (8, -1.6), (12, 0), (8, 1.6), (0, 2)], GOLD, bev=.8, round=1., wear=0, under=.4, seed=i)
    if st == 1: [leaf(g, q.uniform(-5, 5), -q.uniform(4, 14), q.uniform(-2.3, -.8), 13, 1.5, LEAF2, 1.) for _ in range(6)]
def potato(g, st):
    q = rn(3); n = (4, 11, 20)[st]; R_ = (7, 16, 23)[st]
    for i in range(n): a = -math.pi * q.uniform(.06, .94); r = R_ * q.uniform(.15, .9); leaf(g, r * math.cos(a) * 1.05, r * math.sin(a) * .85, a + q.uniform(-.5, .5), R_ * q.uniform(.38, .55), R_ * .17 + 1, (YOUNG, LEAF2, LEAF)[st] if i % 3 else LEAF2, q.uniform(-1, 1), q.uniform(.7, 1.12))
    if st == 2:
        for x, y in ((-9, -21), (6, -24), (14, -16)): [g.ball(x + 2 * math.cos(t), y + 1.8 * math.sin(t), 1.5, 1.3, mat=WHITE_, wear=0, under=.2) for t in np.arange(0, 6.28, 1.257)]; g.ball(x, y, 1, mat=GOLD, wear=0, under=.1)
        g.ball(-13, -1.6, 4.4, 3.3, mat=C(.60, .44, .25), wear=0); g.ball(16, -1.2, 3.8, 2.8, mat=C(.56, .41, .23), wear=0)
def carrot(g, st):
    q = rn(4); n = (4, 9, 13)[st]; L = (11, 23, 31)[st]
    if st == 2: g.plate([(-4.6, -4), (4.6, -4), (3.6, 2), (-3.6, 2)], CARROT, bev=1.4, round=1.6, puff=.5, wear=0)
    for i in range(n):
        a = q.uniform(-.75, .75); l = L * q.uniform(.75, 1.1); t = q.uniform(.75, 1.1); blade(g, a * 2, a, l, STEM, .7, .2 * np.sign(a), t)
        for u in np.linspace(.35, 1., (3, 5, 6)[st]): x, y = a * 2 + l * u * math.sin(a + .15 * u), -l * u * math.cos(a + .15 * u) - (3 if st == 2 else 0); [leaf(g, x, y, -1.57 + a + s * .9, 5.4 * (1.25 - u * .5), 1.3, (YOUNG, LEAF2, LEAF2)[st], 0, t) for s in (-1, 1)]
def pea(g, st):
    q = rn(5); H = (12, 34, 50)[st]; g.rod([(0, 1), (.6, -H - 5)], [1.5, 1.2], WOOD, wear=.6) if st else None; P = spline([(-2, 0), (4, -H * .25), (-4, -H * .5), (4, -H * .75), (0, -H)], 8); g.rod(P, .75, STEM, wear=0)
    for i in range((3, 11, 18)[st]): x, y = P[int(q.uniform(.1, 1) * (len(P) - 1))]; leaf(g, x, y, q.uniform(-3, 0), 8 * q.uniform(.8, 1.2), 2.9, (YOUNG, LEAF2, LEAF)[st] if i % 2 else LEAF2, 0, q.uniform(.75, 1.12))
    if st == 2:
        for x, y, a in ((-7, -14, 1.9), (7, -20, 1.2), (-6, -29, 1.8), (7, -36, 1.3), (1, -8, 1.5)): h = g.sub(x, y, a); h.plate([(0, 0), (3, -2.2), (10, -2.3), (14, 0), (10, 2.3), (3, 2.2)], POD, bev=1., round=1.4, puff=.5, wear=0); [h.ball(u, 0, 1.3, mat=C(.50, .68, .26, .3), wear=0, under=.2) for u in (4, 7, 10)]
def pumpkin(g, st):
    q = rn(6); n = (4, 8, 10)[st]; R_ = (8, 19, 27)[st]
    if st: g.rod([(-R_, -1), (-R_ * .4, -4), (R_ * .3, -2), (R_ * 1.1, -4)], .9, STEM, wear=0)
    def big(x, y, r, t): h = g.sub(x, y, 0, tone=t); h.plate([(r * math.cos(a) * (1 + .13 * math.cos(5 * a)), r * .72 * math.sin(a) * (1 + .13 * math.cos(5 * a))) for a in np.linspace(0, 6.28, 26)[:-1]], (YOUNG, LEAF2, LEAF)[st], bev=.8, round=1.4, puff=.3, wear=0, under=.55, seed=int(x + 30)); [h.line([(0, r * .1), (r * .8 * math.cos(a), r * .56 * math.sin(a))], (.48, .58, .30), .45, .5) for a in np.arange(.4, 6.28, 1.257)]
    for i in range(n): big(q.uniform(-1, 1) * R_, -R_ * q.uniform(.25, .75), R_ * q.uniform(.3, .42), q.uniform(.72, 1.1))
    if st == 2:
        for x, r, t in ((-15, 11, .9), (11, 14.5, 1.)): h = g.sub(x, -r * .74, 0, tone=t); [h.ball(d * r, 0, r * (.62 - .14 * abs(d)), r * .82, mat=ORANGE, wear=0, under=.45, seed=int(d * 9 + 20)) for d in (-.62, .62, -.32, .32, 0)]; h.rod([(0, -r * .7), (1, -r * 1.05), (4, -r * 1.2)], [1.6, 1.3, 1.1], STEM, wear=0)
def berry(g, st):
    q = rn(7); n = (4, 9, 13)[st]; R_ = (7, 14, 17)[st]
    for i in range(n): a = -math.pi * q.uniform(.05, .95); r = R_ * q.uniform(.3, 1.); x, y = r * math.cos(a) * 1.25, r * math.sin(a) * .62; g.rod([(0, 0), (x * .6, y * .9), (x, y)], .5, STEM, wear=0); [leaf(g, x, y, -1.57 + a * .3 + .5 + d, 6.4 if st else 4, 2.7, (YOUNG, LEAF2, LEAF)[st], 0, q.uniform(.75, 1.1)) for d in (-.9, 0, .9)]
    if st == 2:
        for x, y in ((-16, -3), (-7, -1.6), (5, -4), (14, -2), (19, -5), (-1, -7)): h = g.sub(x, y); h.plate([(-3, -2.2), (3, -2.2), (2.4, 1.4), (0, 4), (-2.4, 1.4)], RED_, bev=1., round=1.6, puff=.7, wear=0); [h.disc(u, v, .32, mat=GOLD, bev=.1, wear=0, under=0) for u, v in ((-1.4, -.6), (1.2, -.4), (0, 1.2))]; [leaf(h, 0, -2.4, a, 2.8, .9, LEAF2) for a in (-2.8, -1.57, -.3)]
CROPS = dict(rice=rice, potato=potato, carrot=carrot, pea=pea, wheat=wheat, pumpkin=pumpkin, berry=berry)
# ---------- 灶台 ----------
BRICK = ((.40, .235, .165), .08, 5, (.55, .38, .28), .4, 0); IRONP = ((.115, .110, .110), .4, 11, (.32, .28, .24), .5, 0)
def pot(g, r=17, h=17, lid=0, stew=None): # 大锅
    g.plate([(-r, -h), (r, -h), (r * .93, -h * .28), (r * .6, 0), (-r * .6, 0), (-r * .93, -h * .28)], IRONP, bev=1.8, round=r * .22, puff=.45, wear=.8, seed=int(r)); stew and g.disc(0, -h, r * .94, r * .2, mat=stew, bev=.4, wear=0); g.plate(rect(-r - 1.4, -h - 1.4, r + 1.4, -h + 1.2), IRONP, bev=.8, round=.9, wear=1.) if not stew else [g.rod([((r + .4) * math.cos(t), -h + r * .21 * math.sin(t)) for t in np.linspace(q, q + 1.6, 7)], 1.1, IRONP, wear=1., under=.2) for q in (0, 1.57, 3.14, 4.71)]
    [g.rod([(s * r, -h * .7), (s * (r + 5), -h * .7), (s * (r + 5), -h * .4), (s * r * .96, -h * .4)], 1., 'steel') for s in (-1, 1)]
    if lid: g.plate([(-r - 1, -h - 1), (-r * .7, -h - 5.4), (0, -h - 7.4), (r * .7, -h - 5.4), (r + 1, -h - 1)], 'steel', bev=1., round=2, puff=.3, wear=.6); g.rod([(-3, -h - 7), (-3, -h - 10), (3, -h - 10), (3, -h - 7)], .9, 'dark')
def fire_(g, x, y, w=9, h=8): g.slot(rect(x - w, y - h, x + w, y), (.03, .02, .02), 1.); [g.glow(x + d, y - 1.6, 2.2, (1., .42, .10)) for d in np.linspace(-w * .6, w * .6, 4)]; [g.glow(x + d, y - 3.6, 1.2, (1., .72, .3)) for d in (-w * .3, w * .25)]; [g.rod([(x - w * .8 + i * 3, y - 1), (x - w * .1 + i * 4, y - 3)], 1.2, WOOD) for i in range(2)]
def stove0(g): # 土灶：石头、砖垒的，一口大锅
    q = rn(11)
    for r_ in range(5):
        x = -34 + (r_ % 2) * 4
        while x < 32: w = q.uniform(8, 13); y = -r_ * 7.4; (y < -20 or not -12 < x + w / 2 < 14) and g.plate([(x, y - 7), (min(x + w, 35), y - 7), (min(x + w, 35), y), (x, y)], BRICK if q.random() < .4 else 'steel' if q.random() < .15 else ((.42, .40, .36), .08, 5, (.55, .52, .46), .4, 0), bev=1.4, round=1.8, wear=.7, seed=int(x * 3 + r_ * 50 + 200)); x += w + .3
    fire_(g, 1, -1, 12, 15); g.plate(rect(-38, -40.4, 38, -36), ((.42, .40, .36), .08, 5, (.55, .52, .46), .4, 0), bev=1.4, round=1.2, seed=9); pot(g.sub(2, -40), 24, 21, 0, C(.52, .35, .16, .3)); g.rod([(-28, -40), (-28, -78), (-25, -86)], [4.6, 4.4, 4.4], 'steel', rust=.4); g.rod([(22, -58), (34, -84)], 1.2, WOOD)
def stove1(g): # 一三式炊事车：两个轮子，一根烟囱，两口带盖的大锅
    spoked(g, 12, -23, 22, WOOD, 12, .62); g.rod([(-20, -26), (-74, -20), (-92, -17)], 2.6, 'field'); g.plate([(-46, -58), (50, -58), (52, -26), (44, -18), (-40, -18), (-48, -26)], 'field', bev=2.2, round=3, wear=1.2, rust=.08, seed=21); g.plate(rect(-49, -61, 53, -56), 'steel', bev=1., round=1., wear=.8); [g.line([(x, -55), (x, -22)], (.18, .20, .19), .9, .7) for x in (-14, 20)]
    for x, w in ((-30, 13), (3, 14), (36, 12)): g.plate(rect(x - w * .7, -50, x + w * .7, -34), 'field', bev=1.2, round=1.2, seed=x + 60); g.rod([(x - 3, -42), (x + 3, -42)], 1.1, 'steel')
    fire_(g, -30, -21, 8, 9); [g.plate([(x - w, -61), (x + w, -61), (x + w * .9, -66), (x + w * .5, -70), (x - w * .5, -70), (x - w * .9, -66)], 'field', bev=1.6, round=2, puff=.4, wear=1.1, seed=x + 90) for x, w in ((-6, 17), (31, 15))]; [g.rod([(x - 4, -70), (x - 4, -74), (x + 4, -74), (x + 4, -70)], 1.1, 'dark') for x in (-6, 31)]
    h = g.sub(-36, -60, -1.5708); h.cyl(0, 60, 5.2, 4.6, mat='steel', rust=.3, wear=1., seed=5); h.cyl(20, 23, 5.8, mat='steel', rust=.3); h.cyl(58, 62, 6.6, mat='steel', rust=.3); g.plate([(-47, -124), (-36, -131), (-25, -124)], 'steel', bev=.8, rust=.3); spoked(g, 2, -23, 23, WOOD, 12)
def stove2(g): # M1937 野战灶：三个铁皮柜子一排，汽油炉，上头搁着方烤盘
    G2 = ((.300, .315, .210), .22, 8, (.50, .48, .40), .55, 0)
    for i, x in enumerate((-52, 0, 52)):
        h = g.sub(x, 0); h.plate(rect(-24, -54, 24, -3), G2, bev=1.8, round=1.4, wear=1.2, rust=.06, seed=31 + i); h.plate(rect(-20, -50, 20, -27), G2, bev=1.2, round=1., seed=41 + i); h.rod([(-6, -38), (6, -38)], 1.3, 'steel'); h.plate(rect(-20, -24, 20, -7), 'dark', bev=1., round=1.); [h.glow(d, -11, 1.5, (.35, .6, 1.)) for d in (-9, -3, 3, 9)]; [h.glow(d, -13.4, .9, (1., .7, .3)) for d in (-6, 0, 6)]; h.dots([(-21.6, -51), (21.6, -51), (-21.6, -6), (21.6, -6)], .9); [h.plate(rect(d - 2, -3, d + 2, 1), 'dark', bev=.6) for d in (-19, 19)]
    pot(g.sub(-52, -54), 19, 20, 1); g.plate([(-22, -56), (22, -56), (20, -66), (-20, -66)], 'steel', bev=1.2, round=1., wear=.7, seed=51); g.plate([(-24, -65), (24, -65), (24, -68), (-24, -68)], 'steel', bev=.8, wear=.7); [g.ball(d, -68.6, 3.6, 2.4, mat=C(.62, .42, .18, .3), wear=0) for d in (-15, -8, -1, 6, 13)]; pot(g.sub(52, -54), 18, 18, 0, C(.72, .40, .12, .3)); g.rod([(56, -70), (70, -92)], 1.2, 'steel')
def stove3(g): # 拖车厨房：升起来的篷顶，一长条台面，四口灶，灯亮着
    N_ = ((.330, .345, .240), .2, 8, (.46, .44, .34), .45, 0); wheel(g, 6, -14, 14, hub=N_, tone=.6); g.plate([(-92, -34), (92, -34), (92, -20), (84, -14), (-84, -14), (-92, -20)], N_, bev=2., round=1.4, wear=1.2, seed=61); [g.rod([(x, -34), (x, -118)], 1.7, 'steel') for x in (-86, 86)]; [g.sub(0, 0, tone=.6).rod([(x, -34), (x, -120)], 1.5, 'steel') for x in (-70, 76)]; g.sub(0, 0, tone=.55).plate(rect(-84, -112, 84, -34), ((.33, .33, .27), .03, 4, (.4, .4, .33), .3, 2), bev=1., round=1., seed=62)
    g.plate(rect(-88, -62, 88, -34), ((.50, .52, .52), .5, 12, (.7, .7, .7), .4, 0), bev=1.4, round=1., wear=1., seed=63); [g.line([(x, -60), (x, -36)], (.25, .26, .27), .8, .7) for x in (-52, -8, 40)]; [g.plate(rect(x - 14, -56, x + 14, -40), ((.44, .46, .47), .5, 12, (.7, .7, .7), .4, 0), bev=1., round=1., seed=x + 200) for x in (-70, -30, 16, 64)]; g.plate(rect(-92, -66, 92, -61), 'steel', bev=1., round=.8, wear=.5); pot(g.sub(-68, -65), 15, 17, 1); pot(g.sub(-32, -65), 16, 15, 0, C(.80, .46, .14, .3)); g.plate(rect(-10, -72, 22, -65), 'steel', bev=1., round=1.); [g.ball(d, -74, 4.4, 3, mat=C(.66, .44, .20, .3), wear=0) for d in (-4, 5, 14)]; pot(g.sub(56, -65), 17, 18, 0, C(.88, .84, .72, .2))
    g.rod([(-76, -106), (76, -106)], .8, 'steel'); [(g.rod([(x, -106), (x, -92)], .7, 'steel'), g.disc(x, -88, 5, 4.6, mat='steel' if i % 2 else IRONP, bev=1.)) for i, x in enumerate((-60, -46, -32, 30, 44))]; [g.glow(x, -112, 2.6, (1., .78, .42)) for x in (-10, 62)]
    g.plate([(-100, -118), (-84, -136), (84, -136), (100, -118)], ((.40, .40, .27), .04, 4, (.52, .51, .37), .4, 2), bev=1.4, round=2., puff=.12, seed=64); [g.line([(x, -135), (x * 1.16, -119)], (.24, .24, .16), .8, .7) for x in (-56, -28, 0, 28, 56)]; g.plate([(-100, -119)] + [(-100 + i * 12.5 + 6.25, -119 + (6.6 if i % 1 == 0 else 0)) for i in range(16)] + [(100, -119)], ((.40, .40, .27), .04, 4, (.52, .51, .37), .4, 2), bev=.8, round=1.); wheel(g, -8, -14.6, 14.6, hub=N_); g.rod([(-92, -20), (-118, -12)], 2.6, 'steel'); [g.rod([(x, -16), (x, -1)], 2., 'steel') for x in (-78, 78)]; [g.plate(rect(x - 6, -2, x + 6, .6), 'steel', bev=.6) for x in (-78, 78)]
# ---------- 鸡 ----------
def hen(g, k, c): # 0 1 走 2 站 3 啄
    B_ = (C(.50, .27, .12), C(.80, .77, .68), C(.22, .20, .20))[c]; T_ = (C(.20, .16, .12), C(.70, .66, .57), C(.12, .13, .16))[c]; LG_ = C(.76, .54, .18); s = (4, -4, 0, 1)[k]
    for x, q in ((-1, s), (3, -s)): g.rod([(x, -10), (x + q * .5, -5), (x + q, -.6)], .75, LG_, wear=0); [g.rod([(x + q, -.6), (x + q + d, 0)], .5, LG_, wear=0) for d in (-2.4, 2.8, 3.6)]
    [g.sub(-10, -19, a).plate([(0, -2), (-11, -3), (-13, 0), (-10, 3), (0, 2.6)], T_, bev=.8, round=1.6, puff=.3, wear=0, seed=int(a * 9 + 30)) for a in (.75, .45, .15)]; a = (0, 0, -.04, .34)[k]; h = g.sub(0, -16, a); h.plate([(-13, -5), (-6, -4), (3, -6), (9, -8), (12, -2), (9, 5), (1, 8.6), (-8, 6.4), (-13, 0)], B_, bev=1., round=3.4, puff=.8, wear=0, seed=71); h.plate([(-9, -2), (2, -3), (6, 1), (0, 5), (-9, 3.4), (-13, 1)], T_ if c == 0 else B_, bev=1., round=2.4, puff=.5, wear=0, seed=72)
    n, e = ((9, -20), (13, -31)) if k < 3 else ((10, -14), (20, -5)); g.rod([n, ((n[0] + e[0]) / 2 + .6, (n[1] + e[1]) / 2 - .6), e], [6, 4.4, 3.5], B_, wear=0); d = -.1 if k < 3 else 1.1; h = g.sub(*e, d); h.ball(.4, 0, 3.7, 3.5, mat=B_, wear=0); h.plate([(3, -1.2), (7.4, .4), (3, 1.7)], LG_, bev=.6, round=.4, wear=0); [h.ball(x, y, 1.7, 2., mat=RED_, wear=0, under=.3) for x, y in ((-1.6, -3.8), (.8, -4.4), (2.9, -3.4))]; h.ball(2.4, 3.4, 1.3, 1.9, mat=RED_, wear=0); h.disc(1.4, -.5, .75, mat='dark', bev=.2, wear=0, under=0); h.disc(1.6, -.75, .24, mat=WHITE_, bev=.1, wear=0, under=0)
# ---------- 界面上的：食材、饭菜 ----------
ENAM = ((.82, .83, .80), .8, 18, (.20, .22, .30), .25, 0); SKIN = C(.60, .44, .25, .12)
def i_rice(g): [g.sub(0, 0, 0).plate(p, C(.74, .66, .50, .03, .3, 2), bev=1.4, round=5, puff=.6, seed=3) for p in ([(-19, 19), (-22, 0), (-14, -13), (14, -13), (22, 0), (19, 19)],)]; g.plate([(-11, -12), (-15, -20), (15, -20), (11, -12)], C(.70, .62, .46, .03, .3, 2), bev=1., round=3, puff=.4); g.rod([(-12, -12.6), (0, -11.4), (12, -12.6)], 1.3, DRY); g.ball(0, 5, 8, 5, mat=C(.93, .91, .84), wear=0); [g.sub(x, y, a).ball(0, 0, 2, .9, mat=WHITE_, wear=0) for x, y, a in ((-4, 3, .5), (0, 1.4, -.4), (4, 3.4, .9), (-1, 6, .1), (3, 6.6, -.7), (-5, 6.4, 1.))]
def i_potato(g): [(g.sub(x, y, a).ball(0, 0, r, r * .74, mat=SKIN, wear=.3, seed=i), [g.sub(x, y, a).ball(u, v, .9, .6, mat=C(.40, .28, .15), wear=0, under=.3) for u, v in ((-4, -2), (3, 1), (6, -3), (-2, 4))]) for i, (x, y, r, a) in enumerate(((-9, 4, 13, -.4), (10, 7, 11.5, .5), (1, -8, 11, .1)))]
def i_carrot(g):
    for x, a in ((-6, 1.15), (6, 1.85)): h = g.sub(x, -9, a); h.plate([(0, -6), (3, -7), (20, -3.6), (31, 0), (20, 3.6), (3, 7), (0, 6)], CARROT, bev=1.4, round=2.4, puff=.7, wear=0); [h.line([(u, -4 + u * .1), (u + 1, 1)], (.55, .24, .05), .5, .7) for u in (6, 11, 16, 21)]; [leaf(h, 0, 0, 3.14 + d, 15, 2.2, LEAF2, 1) for d in (-.6, -.25, .1, .45)]
def i_pea(g):
    for x, y, a in ((-3, -7, .35), (3, 6, -.2)): h = g.sub(x, y, a); h.plate([(-23, 0), (-14, -6.6), (14, -6.6), (23, 0), (14, 6.6), (-14, 6.6)], POD, bev=1.4, round=5, puff=.5, wear=0); h.plate([(-17, 0), (-10, -3.6), (10, -3.6), (17, 0), (10, 3.6), (-10, 3.6)], C(.26, .40, .12), bev=1., round=3, wear=0); [h.ball(u, 0, 3.7, mat=C(.52, .72, .28, .4), wear=0) for u in (-11.6, -4, 3.8, 11.6)]
def i_wheat(g): [(g.rod([(x * .4, 22), (x * .8, 4), (x, -8)], .8, DRY, wear=0), [g.sub(x + s * 2.2, -8 - u * 4.4, -1.57 + s * .5).ball(2.4, 0, 3.4, 1.7, mat=GOLD, wear=0) for u in range(4) for s in (-1, 1)], g.sub(x, -26, -1.57).ball(1, 0, 3.6, 1.7, mat=GOLD, wear=0)) for x in (-12, -5, 3, 11)]; g.rod([(-6, 10), (0, 11.4), (7, 10)], 1.6, C(.55, .36, .16))
def i_pumpkin(g): h = g.sub(0, 3); r = 20; [h.ball(d * r, 0, r * (.62 - .14 * abs(d)), r * .82, mat=ORANGE, wear=0, under=.45, seed=int(d * 9 + 20)) for d in (-.62, .62, -.32, .32, 0)]; h.rod([(0, -r * .7), (1, -r * 1.05), (6, -r * 1.2)], [2.6, 2., 1.8], STEM, wear=0); leaf(h, 2, -r * .8, -2.7, 14, 4.4, LEAF2)
def i_berry(g): [(lambda h: (h.plate([(-9, -7), (9, -7), (7.6, 4), (0, 13), (-7.6, 4)], RED_, bev=1.6, round=4.4, puff=.8, wear=0), [h.ball(u, v, .85, 1.1, mat=GOLD, wear=0, under=.3) for u, v in ((-5, -3), (0, -4), (5, -3), (-3, 2), (3, 2), (0, 7))], [leaf(h, 0, -7, a, 8, 2.2, LEAF2) for a in (-3., -2.2, -1.57, -.9, -.1)]))(g.sub(x, y, a)) for x, y, a in ((-10, 1, .25), (10, 3, -.3))]
def i_egg(g): [g.sub(x, y, a).plate([(r * .74 * math.cos(t) * (1 - .12 * math.sin(t)), -r * math.sin(t)) for t in np.linspace(0, 6.28, 40)[:-1]], C(*c, .3), bev=.01, puff=1., wear=0) for x, y, r, a, c in ((-9, 2, 15, -.2, (.80, .62, .44)), (9, 3, 14.6, .2, (.88, .80, .68)), (0, 8, 13.6, .02, (.76, .56, .38)))]
def i_hen(g): hen(g.sub(-3, 21, 0, 1.36), 2, 0)
def i_can(g): h = g.sub(0, 20, -1.5708); h.cyl(0, 38, 15.6, mat='steel', wear=.5); h.cyl(5, 33, 15.9, mat=C(.52, .17, .11, .2, .5), wear=.8, seed=5); [h.cyl(u, u + 1.6, 16.3, mat='steel', wear=.4) for u in (0, 36.6)]; g.plate(rect(-9, -4, 9, 9), C(.80, .72, .52, .05, .4), bev=.5, round=2, wear=.6); [g.line([(-6, y), (6, y)], (.35, .12, .08), 1.1, .9) for y in (0, 4.6)]; g.disc(0, -18, 15.4, 3.2, mat='steel', bev=.6)
def i_shroom(g): [(lambda h: (h.plate([(-r * .3, 0), (r * .3, 0), (r * .38, r * 1.1), (-r * .38, r * 1.1)], C(.80, .74, .62), bev=1.4, round=2.4, puff=.6, wear=0), h.plate([(-r, 2)] + [(-r * math.cos(t), 2 - r * .92 * math.sin(t)) for t in np.linspace(.08, 3.06, 24)] + [(r, 2), (r * .5, 4.4), (-r * .5, 4.4)], C(*c, .3), bev=1., round=1.4, puff=.7, wear=0), [h.ball(u * r, v * r, 1.5, 1.1, mat=WHITE_, wear=0, under=.2) for u, v in ((-.5, -.3), (0, -.62), (.5, -.35))]))(g.sub(x, y)) for x, y, r, c in ((-10, 1, 13, (.52, .32, .18)), (10, 6, 11, (.60, .38, .22)))]
def bowlw(g, stew, bits=()): # 一碗：里头是什么颜色、漂着什么
    g.disc(0, -4, 21.4, 7.4, mat=stew, bev=.5, wear=0, under=.1); [b(g) for b in bits]; g.plate([(-24, -4), (-23, -1), (-14, 2.6), (0, 3.6), (14, 2.6), (23, -1), (24, -4), (20, 10), (11, 18), (-11, 18), (-20, 10)], ENAM, bev=1.8, round=3, puff=.4, wear=.6, seed=9); [g.rod([(23.6 * math.cos(t), -4 + 8 * math.sin(t)) for t in np.linspace(q, q + 1.62, 9)], 1.3, ((.10, .16, .34), .6, 14, (.05, .05, .07), .5, 0), under=.2, wear=.3) for q in (0, 1.57, 3.14, 4.71)]
dot = lambda x, y, r, m, k=.7: (lambda g: g.ball(x, y, r, r * k, mat=m, wear=0, under=.35)); chunk = lambda x, y, r, m: (lambda g: g.plate([(x - r, y - r * .6), (x + r * .8, y - r * .7), (x + r, y + r * .5), (x - r * .8, y + r * .6)], m, bev=1., round=r * .4, puff=.4, wear=0, under=.4, seed=int(x * 3 + y)))
def d_oat(g): bowlw(g, C(.74, .66, .50), [dot(x, y, 1.6, C(.84, .77, .60)) for x, y in ((-12, -5), (-5, -7), (3, -4), (10, -6), (-2, -2), (14, -3), (6, -8), (-8, -2))])
def d_rice(g): bowlw(g, C(.90, .88, .80), [dot(0, -9, 18, C(.93, .91, .84), .62)] + [(lambda x, y, a: lambda g: g.sub(x, y, a).ball(0, 0, 1.9, .85, mat=WHITE_, wear=0, under=.4))(*q) for q in ((-9, -13, .5), (-3, -17, -.4), (4, -15, 1.), (9, -11, .2), (-1, -11, -.8), (-12, -8, .1), (12, -7, .7), (3, -8, -.2))])
def plate_(g, bits): g.disc(0, 6, 25, 10, mat=ENAM, bev=1.6, wear=.6); g.disc(0, 5, 18, 6.4, mat=ENAM, bev=.8, wear=0, under=.25); [b(g) for b in bits]
def d_bake(g): plate_(g, [(lambda x, y, a: lambda g: ((lambda h: (h.ball(0, 0, 10, 7, mat=C(.52, .33, .16, .25), wear=0), h.plate([(-6, -2), (0, -5), (6, -2.4), (5, 1), (-5, 1.4)], C(.90, .78, .46, .2), bev=1., round=2., puff=.5, wear=0)))(g.sub(x, y, a))))(*q) for q in ((-9, 1, -.2), (9, 2, .2), (0, -5, .05))])
def d_bread(g): h = g.sub(0, 3, -.1); h.plate([(-24, 6), (-23, -5), (-15, -12), (0, -14), (15, -12), (23, -5), (24, 6), (16, 9), (-16, 9)], C(.60, .36, .15, .22), bev=1.6, round=6, puff=.8, wear=0, seed=5); [h.plate([(x - 3, -4), (x + 3, -10), (x + 5, -8), (x - 1, -2)], C(.84, .66, .38), bev=.8, round=1.4, wear=0) for x in (-12, -2, 8)]
def d_egg(g): plate_(g, [chunk(x, y, 7, C(.93, .74, .24, .25)) for x, y in ((-9, 2), (8, 3), (-1, -3), (3, 5), (-12, 5), (12, 0))] + [dot(x, y, 1.6, POD) for x, y in ((-6, 0), (4, 1), (9, 5), (0, -5))])
def d_carrot(g): bowlw(g, C(.70, .42, .16, .3), [chunk(x, y, 4.6, CARROT) for x, y in ((-12, -6), (-3, -9), (7, -7), (13, -4), (1, -3), (-7, -3))] + [dot(x, y, 1.4, LEAF2) for x, y in ((-6, -8), (4, -5), (10, -8))])
def d_pea(g): bowlw(g, C(.42, .27, .14, .3), [chunk(x, y, 5, C(.40, .20, .13, .2)) for x, y in ((-10, -7), (6, -8), (1, -4))] + [dot(x, y, 2.2, C(.50, .70, .26, .4), .9) for x, y in ((-14, -4), (-5, -9), (0, -8), (11, -5), (14, -7), (-7, -3), (6, -3))])
def d_roast(g): plate_(g, [lambda g: g.ball(-2, -3, 17, 11, mat=C(.66, .36, .13, .5), wear=0, seed=7), lambda g: g.sub(8, 0, -.5).plate([(-6, -5), (4, -5), (12, -2), (19, -1.4), (19, 1.4), (12, 2), (3, 6), (-6, 5)], C(.70, .38, .14, .5), bev=1.4, round=3, puff=.7, wear=0), lambda g: g.sub(8, 0, -.5).ball(20, 0, 2.6, mat=WHITE_, wear=0), lambda g: g.sub(-12, -3, -2.4).ball(4, 0, 7, 3.6, mat=C(.62, .33, .12, .5), wear=0)] + [(lambda a: lambda g: leaf(g, -20, 8, a, 9, 2.6, LEAF2))(a) for a in (-.5, .1, .6)])
def s_veg(g): bowlw(g, C(.66, .46, .16, .4), [chunk(-10, -6, 3.6, CARROT), chunk(4, -8, 4, C(.86, .76, .46)), chunk(12, -5, 3.6, CARROT), chunk(-2, -3, 4, C(.86, .76, .46)), *[dot(x, y, 1.5, LEAF2) for x, y in ((-6, -8), (8, -4), (0, -6), (-14, -3))]])
def s_pump(g): bowlw(g, C(.88, .52, .13, .4), [lambda g: g.rod([(-9 * math.cos(t) * (1 - t * .09), -5 + 3 * math.sin(t) * (1 - t * .09)) for t in np.linspace(0, 9, 30)], .8, C(.96, .90, .74), wear=0, under=.1), dot(3, -6, 1.5, LEAF2), dot(-3, -4, 1.3, LEAF2)])
def s_shroom(g): bowlw(g, C(.74, .60, .36, .4), [chunk(-9, -7, 4.6, C(.84, .70, .50)), chunk(8, -5, 5, C(.84, .70, .50)), *[(lambda x, y: lambda g: (g.ball(x, y, 5, 3, mat=C(.56, .36, .21, .2), wear=0), g.ball(x, y + 1, 2.4, 1.2, mat=C(.82, .75, .62), wear=0)))(x, y) for x, y in ((0, -8), (13, -8), (-3, -3), (-15, -4))], dot(4, -3, 1.4, LEAF2)])
FOOD = dict(rice=i_rice, potato=i_potato, carrot=i_carrot, pea=i_pea, wheat=i_wheat, pumpkin=i_pumpkin, berry=i_berry, egg=i_egg, hen=i_hen, can=i_can, shroom=i_shroom, d_oat=d_oat, d_rice=d_rice, d_bake=d_bake, d_bread=d_bread, d_egg=d_egg, d_carrot=d_carrot, d_pea=d_pea, d_roast=d_roast, s_veg=s_veg, s_pump=s_pump, s_shroom=s_shroom)
def job(q):
    n, k, S = q
    if n == 'food': cv = Canvas((-30, -32, 30, 28), S, 2); FOOD[k](G(cv, (0, 0)))
    else:
        cv = Canvas((-60, -70, 60, 8) if n == 'crop' else (-126, -146, 112, 8) if n == 'stove' else (-32, -48, 36, 6), S, 2); g = G(cv, (0, 0)); {'crop': lambda: CROPS[k[:-1]](g, int(k[-1])), 'stove': lambda: globals()[k](g), 'hen': lambda: hen(g, int(k[4]), int(k[3]))}[n]()
    return n, k, np.asarray(cv.image()), (cv.x0, cv.y0)
def main():
    from multiprocessing import Pool; U = 4; Q = 1.0; ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art')      # Q：每个鼠单位几个像素
    J = [('crop', f'{c}{s}', Q * U) for c in CROPS for s in range(3)] + [('stove', f'stove{i}', Q * U) for i in range(4)] + [('hen', f'hen{c}{k}', Q * U) for c in range(3) for k in range(4)] + [('food', k, 6) for k in FOOD]
    with Pool(12) as P: R_ = P.map(job, J, 1)
    it = []
    for n, k, a, o in R_:
        if n == 'food': continue
        im = Image.fromarray(a); im = im.resize((im.width // U, im.height // U), Image.BOX); a = np.asarray(im); ys, xs = np.nonzero(a[..., 3] > 6); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; it.append((k, a[y0:y1, x0:x1], round(-o[0] * Q - x0, 1), round(-o[1] * Q - y0, 1)))
    it.sort(key=lambda q: -q[1].shape[0]); W = 720; x = y = row = 0; M = {}; pos = []
    for k, a, ox, oy in it:
        h, w = a.shape[:2]
        if x + w + 2 > W: x, y, row = 0, y + row + 2, 0
        pos.append((x, y, a)); M[k] = [x, y, w, h, ox, oy]; x += w + 2; row = max(row, h)
    A_ = np.zeros((y + row, W, 4), np.uint8)
    for x, y, a in pos: A_[y:y + a.shape[0], x:x + a.shape[1]] = a
    Image.fromarray(A_).save(f'{ART}/farm.webp', quality=88, alpha_quality=92, method=5); json.dump(dict(w=W, h=A_.shape[0], q=Q, f=M), open(f'{ART}/farm.json', 'w'), separators=(',', ':')); print('farm', A_.shape, os.path.getsize(f'{ART}/farm.webp') // 1024, 'KB')
    F = [(k, a) for n, k, a, o in R_ if n == 'food']; C_ = 6; S = 120; im = Image.new('RGBA', (C_ * S, -(-len(F) // C_) * S)); D_ = {}
    for i, (k, a) in enumerate(F): ys, xs = np.nonzero(a[..., 3] > 6); q = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); f = min((S - 8) / q.width, (S - 8) / q.height); q = q.resize((round(q.width * f), round(q.height * f)), Image.LANCZOS); im.paste(q, (i % C_ * S + (S - q.width) // 2, i // C_ * S + (S - q.height) // 2)); D_[k] = [i % C_, i // C_]
    im.save(f'{ART}/food.webp', quality=86, method=5); json.dump(dict(c=C_, r=-(-len(F) // C_), f=D_), open(f'{ART}/food.json', 'w'), separators=(',', ':')); print('food', im.size, os.path.getsize(f'{ART}/food.webp') // 1024, 'KB')
    if len(sys.argv) > 1: b = Image.new('RGB', (1440, A_.shape[0] * 2), (96, 88, 66)); z = Image.fromarray(A_).resize((1440, A_.shape[0] * 2), Image.LANCZOS); b.paste(z, (0, 0), z); b.save(sys.argv[1] + '/farm.jpg', quality=92); b = Image.new('RGB', im.size, (60, 56, 50)); b.paste(im, (0, 0), im); b.save(sys.argv[1] + '/food.jpg', quality=92)
if __name__ == '__main__': main()
