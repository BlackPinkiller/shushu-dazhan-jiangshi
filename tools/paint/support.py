"""支援武器的卡片图：野战炮、重炮、重型迫击炮、火箭炮、对地攻击机。python support.py 出图夹 [名字,…]。跟枪一样画：x 朝炮口（右），y 往下，地面 y=0。一单位约 5 厘米"""
import sys, os, math, time
from pathlib import Path
import json
from arms import *
from arms2 import *
from PIL import Image
S = 4; SAND = ((.46, .42, .30), .16, 7, (.58, .52, .42), .4, 0); RUS = ((.255, .315, .195), .22, 8, (.44, .42, .32), .55, 0); FELD = ((.36, .385, .37), .2, 8, (.48, .45, .40), .55, 0); NATO = ((.30, .325, .225), .18, 7, (.42, .39, .30), .45, 0)
def spoke(g, x, y, r, mat=OLIVE, n=12, tone=1.): h = g.sub(x, y, tone=tone); h.disc(0, 0, r, mat='steel', bev=1.4); h.disc(0, 0, r * .9, mat='dark', bev=.4); [h.rod([(0, 0), (r * .88 * math.cos(q), r * .88 * math.sin(q))], r * .05, mat, under=.2) for q in np.arange(0, 6.28, 6.2832 / n)]; h.disc(0, 0, r * .2, mat=mat, bev=1.2)
def tyre(g, x, y, r, mat=OLIVE, tone=1.): h = g.sub(x, y, tone=tone); h.disc(0, 0, r, mat='rubber', bev=r * .26); h.disc(0, 0, r * .56, mat=mat, bev=1.4, wear=1.3); h.disc(0, 0, r * .2, mat='steel'); h.dots([(r * .38 * math.cos(q), r * .38 * math.sin(q)) for q in np.arange(.3, 6.28, 1.047)], r * .05)
def barrel(b, L, r, mat, brake=None, sleeve=.38, rec=1., seed=1): # 管子、套筒、复进机
    b.cyl(0, L, r, r * .78, mat=mat, wear=1.1, seed=seed); b.cyl(-6, L * sleeve, r * 1.35, r * 1.2, mat=mat, seed=seed + 1); b.cyl(L - r * 1.2, L, r * .98, mat=mat)
    if rec: b.cyl(-4, L * .42 * rec, r * .72, y=r * 2., mat='steel', wear=.4); b.cyl(-4, L * .36 * rec, r * .8, y=-r * 2., mat=mat); b.plate([(-8, -r * 2.9), (L * .2, -r * 2.8), (L * .24, r * 2.9), (-8, r * 2.9)], mat, bev=1.3, round=1.2, wear=1.2, seed=seed + 2)
    if brake == 'double': [b.plate([(L - 1 + i * 7, -r * 1.05), (L + 4 + i * 7, -r * 1.7), (L + 5.4 + i * 7, -r * 1.7), (L + 5.4 + i * 7, r * 1.7), (L + 4 + i * 7, r * 1.7), (L - 1 + i * 7, r * 1.05)], mat, bev=1., round=.6, seed=i) for i in (0, 1)]
    if brake == 'slot': b.cyl(L - 2, L + 15, r * 1.45, r * 1.3, mat=mat); b.slots(L + 1, L + 12, 5, 1.5, 0, r * 1.9)
    b.plate([(-22, -r * 1.9), (-5, -r * 2.), (-5, r * 2.), (-22, r * 1.8)], 'steel', bev=1.4, round=1.1, wear=1., seed=seed + 3); b.rod([(-14, -r * 1.7), (-17, -r * 3.4)], 1.1, 'steel')
def towed(g, L, r, mat, wr, a, h, trail, wheel=tyre, shield=None, brake=None, spade=8, wx=0, tw=4., seed=1, sleeve=.38):
    f = g.sub(0, 0, tone=.68); f.rod([(4, -h * .62), (-trail * .5, -h * .32), (-trail + 8, -4)], [tw * .9, tw * .8, tw * .7], mat); wheel(g, wx + 9, -wr, wr * .97, mat, tone=.62)
    b = g.sub(-2, -h, a); barrel(b, L, r, mat, brake, sleeve, seed=seed)
    g.plate([(-14, -h * .98), (10, -h * 1.02), (16, -h * .5), (8, -h * .3), (-18, -h * .3)], mat, bev=1.6, round=1.6, wear=1.2, seed=seed + 5)
    if shield: x, y0, y1, w = shield; g.plate([(x, y0), (x + w, y0 - 1), (x + w + 5, y1), (x + 2, y1)], mat, bev=1.3, round=.8, wear=1.3, rust=.08, seed=seed + 6); g.dots([(x + w * .5 + 1, y0 + 5), (x + w * .5 + 3, y1 - 6), (x + w * .5 + 2, (y0 + y1) / 2)], .9)
    g.rod([(-2, -h * .55), (-trail * .5, -h * .3), (-trail, -3)], [tw * 1.15, tw, tw * .8], mat, wear=1.2, seed=seed + 7); g.plate([(-trail - 7, -4), (-trail + 4, -7), (-trail + 6, 0), (-trail - 3, spade)], 'steel', bev=1., round=.6, rust=.2); wheel(g, wx, -wr, wr, mat); ring(g, -13, -h * .86, 6, .8)
def m1897(g): towed(g, 74, 3.1, FELD, 23, -.16, 32, 68, spoke, shield=(8, -50, -14, 4), seed=11, tw=3.4)
def m101(g): towed(g, 72, 4.6, OLIVE, 21, -.30, 33, 82, shield=(9, -54, -12, 6), seed=21, tw=4.)
def d30(g): # 三条腿撑开，轮子抬离地，炮口多缝制退器
    [g.sub(0, 0, tone=t).rod([(0, -12), (x * .6, -8), (x, -3)], [4., 3.4, 2.8], RUS) for x, t in ((62, .7), (-74, 1.))]; tyre(g, 7, -25, 14, RUS, .62); g.plate([(-15, -44), (12, -46), (18, -12), (-20, -12)], RUS, bev=1.8, round=1.6, wear=1.2, seed=31); b = g.sub(-2, -40, -.34); barrel(b, 98, 4.6, RUS, 'slot', .42, seed=32); g.plate([(6, -62), (13, -64), (20, -24), (10, -22)], RUS, bev=1.3, round=.8, seed=33); tyre(g, -6, -25, 15, RUS); g.rod([(0, -11), (30, -7), (52, -3)], [4.2, 3.6, 3.], RUS); [g.plate(rect(x - 7, -3.4, x + 7, .8), 'steel', bev=1., round=1., rust=.15) for x in (-74, 54)]
def m777(g): # 钛合金架子：四条腿着地，炮管很长，后坐部分挂得低
    f = g.sub(0, 0, tone=.66); f.rod([(0, -16), (50, -4)], [4., 2.6], NATO); f.rod([(0, -16), (-70, -4)], [4., 2.8], NATO); tyre(g, -18, -17, 14, NATO, .62); b = g.sub(-6, -27, -.52); b.cyl(-14, 60, 2.6, y=9.6, mat='steel', wear=.4); b.cyl(-14, 60, 2.6, y=-9.4, mat='steel', wear=.4); barrel(b, 142, 5.4, NATO, 'double', .3, 0, seed=41); b.plate([(-14, -11.6), (62, -11), (66, -7), (66, 9), (60, 12), (-14, 12)], NATO, bev=1.4, round=1.4, wear=1.2, seed=42); b.slot(rect(4, -6, 44, -3.4), (.10, .11, .08), .6); b.slot(rect(4, 5, 44, 7.6), (.10, .11, .08), .6)
    g.plate([(-20, -34), (6, -38), (18, -14), (8, -8), (-22, -8)], NATO, bev=1.8, round=1.8, wear=1.2, seed=43); g.rod([(0, -13), (44, -6), (62, -2)], [4.6, 3.6, 3.], NATO); g.rod([(-6, -13), (-50, -6), (-82, -2)], [4.6, 3.6, 3.], NATO); [g.plate(rect(x - 9, -3.4, x + 9, 1), 'steel', bev=1., round=1., rust=.1) for x in (64, -86)]; tyre(g, -28, -17, 15, NATO)
def s1917(g): towed(g, 66, 6.2, FELD, 25, -.36, 34, 84, spoke, shield=(10, -48, -14, 5), seed=51, tw=5.4)
def ml20(g): towed(g, 122, 6., RUS, 26, -.34, 40, 104, shield=(10, -60, -16, 7), brake='slot', seed=61, tw=5.4)
def track(g, x0, x1, h, mat, n, y=0., tone=1.): # 履带
    k = g.sub(0, y, tone=tone); r = h / 2; P = [(x0 + r - r * math.sin(q), -r - r * math.cos(q)) for q in np.linspace(0, math.pi, 12)] + [(x1 - r + r * math.sin(q), -r + r * math.cos(q)) for q in np.linspace(0, math.pi, 12)]; k.plate(P, 'dark', bev=1.6, wear=1.4, rust=.15, seed=3); [k.line([(x, -h), (x + .4, -h + 2)], (.36, .35, .33), .7, .8) for x in np.arange(x0 + r, x1 - r, 4)]; [k.line([(x, -2), (x + .4, 0)], (.36, .35, .33), .7, .8) for x in np.arange(x0 + r, x1 - r, 4)]
    [tyre(k, x, -r * .92, r * .80, mat) for x in np.linspace(x0 + r * 1.1, x1 - r * 1.1, n)]
def b4(g): # 履带炮架，矮，管子又粗又长
    track(g, -34, 40, 24, RUS, 5, tone=.6); b = g.sub(0, -46, -.46); barrel(b, 128, 8.6, RUS, None, .36, seed=71); g.plate([(-30, -50), (16, -54), (30, -26), (20, -18), (-36, -18)], RUS, bev=2.2, round=2.2, wear=1.2, seed=72); g.rod([(-20, -30), (-66, -14), (-98, -4)], [8., 7., 5.], RUS); g.plate([(-108, -8), (-92, -12), (-88, 0), (-100, 10)], 'steel', bev=1.2, rust=.25); track(g, -42, 34, 25, RUS, 5); ring(g, -26, -44, 7, .9); g.rod([(-44, -30), (-62, -50), (-60, -58)], 1.6, 'steel')
def s7(g): # 2S7：底盘长，炮露在外头，屁股上一把大铲
    b = g.sub(-28, -46, -.34); g.plate([(-92, -44), (64, -46), (92, -38), (100, -24), (92, -16), (-92, -16)], RUS, bev=2., round=1.6, wear=1.2, seed=81); g.plate([(48, -62), (76, -62), (92, -40), (46, -42)], RUS, bev=1.6, round=1.4, seed=82); g.plate([(72, -59), (78, -59), (86, -47), (80, -47)], 'lens', bev=.6); barrel(b, 168, 8., RUS, None, .3, seed=83); g.plate([(-50, -58), (-14, -60), (-6, -40), (-56, -40)], RUS, bev=1.8, round=1.6, seed=84); track(g, -90, 92, 27, RUS, 7); g.rod([(-86, -30), (-104, -24)], 3.6, 'steel'); g.rod([(-88, -20), (-102, -12)], 3., RUS); g.plate([(-114, -36), (-103, -39), (-97, -4), (-110, 6)], 'steel', bev=1.4, round=1., rust=.2)
def pzh(g): # 炮塔大，52 倍径
    b = g.sub(8, -56, -.30); barrel(b, 132, 5.8, NATO, 'slot', .2, 0, seed=91); g.plate([(-84, -40), (62, -42), (92, -30), (92, -18), (-84, -16)], NATO, bev=2., round=1.4, wear=1.1, seed=92); g.plate([(-78, -74), (6, -76), (30, -62), (34, -42), (-82, -40)], NATO, bev=2.4, round=2., wear=1.2, seed=93); [g.line([(x, -70), (x - 1, -44)], (.18, .19, .13), .8, .7) for x in (-52, -24)]; g.plate(rect(-60, -83, -40, -74), NATO, bev=1.4, round=1.4, seed=94); g.rod([(-50, -84), (-30, -87)], 1., 'blue'); track(g, -84, 86, 26, NATO, 7); g.plate([(-84, -30), (84, -30), (80, -21), (-80, -20)], NATO, bev=1., round=.8, seed=95)
def m240fr(g): # 一战的 240 毫米战壕迫击炮：短粗管子坐在木台上
    g.plate([(-44, -8), (44, -8), (44, 0), (-44, 0)], WOOD, bev=1.2, wear=1.2, seed=1); [g.line([(x, -7.6), (x, -.4)], (.16, .09, .05), .8, .8) for x in (-22, 0, 22)]; g.plate([(-30, -22), (24, -22), (34, -8), (-36, -8)], FELD, bev=1.6, round=1.2, rust=.1, seed=2); b = g.sub(-14, -20, -1.02); b.cyl(0, 74, 12, 11, mat=FELD, wear=1.2, seed=3); b.cyl(-8, 14, 14, mat=FELD, seed=4); b.cyl(70, 76, 12.6, mat=FELD); b.cyl(34, 40, 13, mat='steel'); g.plate([(-22, -56), (-6, -60), (16, -22), (-26, -22)], FELD, bev=1.6, round=1.4, wear=1.2, seed=5); g.disc(-6, -36, 6, mat='steel', bev=1.4); ring(g, -32, -34, 7, .9)
def m240(g): # M-240：轮子架，管子从中间掰开装弹
    f = g.sub(0, 0, tone=.65); tyre(f, 14, -21, 20, RUS); b = g.sub(-6, -20, -1.12); g.plate([(-38, -8), (-14, -14), (26, -14), (40, -5), (36, 1), (-36, 1)], RUS, bev=1.6, round=1.4, rust=.12, seed=2); b.cyl(-6, 156, 9.4, 8.6, mat=RUS, wear=1.1, seed=3); b.cyl(-12, 22, 12, mat=RUS, seed=4); b.cyl(150, 158, 10, mat=RUS); b.cyl(48, 58, 11.6, mat='steel'); b.cyl(88, 94, 10.6, mat=RUS); g.rod([(24, -84), (34, -46), (30, -16)], [3., 4., 4.], 'steel'); g.plate([(-10, -52), (26, -56), (34, -20), (-10, -16)], RUS, bev=1.8, round=1.6, wear=1.2, seed=5); tyre(g, 4, -21, 21, RUS); ring(g, 30, -52, 7, .9)
def s4(g): # 2S4：炮管竖在车尾，座板顶在地上
    g.plate([(-60, -48), (70, -50), (98, -34), (98, -18), (-60, -17)], RUS, bev=2.2, round=1.6, wear=1.2, seed=1); g.plate([(28, -62), (54, -62), (64, -48), (24, -47)], RUS, bev=1.6, round=1.6, seed=2); g.slot(rect(60, -44, 74, -38), (.05, .07, .08), .9); track(g, -58, 92, 27, RUS, 6); g.plate([(-114, -6), (-74, -8), (-70, 2), (-112, 3)], 'steel', bev=1.4, round=1.2, rust=.15, seed=4); b = g.sub(-92, -8, -1.22); b.cyl(-2, 150, 9.4, 8.6, mat=RUS, wear=1.1, seed=5); b.cyl(-6, 24, 12, mat=RUS, seed=6); b.cyl(144, 152, 10, mat=RUS); b.cyl(56, 66, 11.6, mat='steel'); g.rod([(-54, -46), (-66, -66), (-70, -86)], [4., 3.4, 3.], 'steel'); g.plate([(-84, -36), (-58, -40), (-56, -22), (-84, -20)], RUS, bev=1.4, round=1.2, seed=7)
def truck(g, mat, x0, x1, cab, W, r, hood=0, seed=1): # 卡车底盘：cab 驾驶室在前头
    [tyre(g, x + 5, -r, r * .95, mat, .6) for x in W]; g.plate([(x0, -r * 2.1), (x1, -r * 2.1), (x1, -r * 1.5), (x0, -r * 1.5)], 'dark', bev=1., seed=seed); a, b = cab
    if hood: g.plate([(b, -44), (b + hood * .8, -40), (b + hood, -34), (b + hood, -19), (b, -18)], mat, bev=2., round=2., wear=1.2, seed=seed + 1); [g.line([(b + hood * q, -36 + 2 * q), (b + hood * q, -24)], (.13, .15, .10), .8, .7) for q in (.3, .42, .54)]; g.disc(b + hood * .86, -30, 2.4, mat='steel', bev=.8)
    g.plate([(a, -66), (b - 6, -66), (b + (2 if hood else 6), -44), (b + (2 if hood else 8), -18), (a, -18)], mat, bev=1.8, round=1.6, wear=1.2, seed=seed + 2); g.plate([(a + 8, -61), (b - 9, -61), (b - 3, -46), (a + 8, -46)], 'lens', bev=.7, round=.8); g.line([(a + 5, -42), (a + 5, -20)], (.13, .15, .10), .8, .7); g.rod([(a + 9, -38), (a + 13, -38)], .8, 'steel'); [tyre(g, x, -r, r, mat) for x in W]; g.plate([(W[-1] - r - 4, -r * 1.9), (W[-1], -r * 2.45), (W[-1] + r + 4, -r * 1.7), (W[-1] + r, -r * 1.6), (W[-1], -r * 2.1), (W[-1] - r, -r * 1.7)], mat, bev=.8, round=1.)
def rocket(h, L, r, mat=RUS): h.cyl(0, L * .62, r, mat=mat, wear=.8); h.cyl(L * .6, L * .78, r * 1.2, mat=mat); h.cyl(L * .77, L, r * 1.2, .5, mat='dark'); [h.plate([(1, s_ * r), (8, s_ * r), (5, s_ * r * 2.6), (0, s_ * r * 2.6)], mat, bev=.4) for s_ in (-1, 1)]
def bm13(g): # 十六发：八根导轨，上下各挂一排
    truck(g, RUS, -86, 74, (22, 58), (-66, -34, 74), 15, 34, seed=1); g.plate([(-60, -36), (-24, -36), (-16, -28), (-66, -28)], RUS, bev=1.2, seed=9); b = g.sub(-66, -44, -.30); g.rod([(-40, -30), (-22, -58)], 3., 'steel')
    for i in range(4): k = b.sub(i * 2.4, -i * 5.2, 0, 1., .66 + .11 * i); k.plate([(-4, -1.2), (104, -1.2), (106, 1.2), (-4, 1.2)], 'steel', bev=.5, wear=1.2, seed=i); [k.slot([(x + 1.4 * math.cos(q), .9 * math.sin(q)) for q in np.linspace(0, 6.28, 8)], (.05, .05, .05), .8) for x in range(6, 100, 9)]; [rocket(k.sub(4, y), 30, 1.9) for y in (-3.4, 3.4)]
def bm21(g): # 四十管：四层，一层十根
    truck(g, RUS, -92, 92, (34, 74), (-66, -30, 74), 16, 24, seed=1); g.plate([(-62, -40), (-14, -40), (-8, -30), (-68, -30)], RUS, bev=1.2, seed=9); b = g.sub(-58, -46, -.36); g.rod([(-30, -34), (-14, -62)], 3., 'steel')
    for i in range(4): k = b.sub(0, -i * 6.8); k.cyl(-10, 88, 3.1, mat=RUS, wear=1.2, seed=i); [k.cyl(x, x + 2, 3.5, mat='steel') for x in (8, 58)]; k.cyl(86, 89, 3.4, mat='dark'); k.disc(89, 0, 1.2, 2.7, mat='dark')
def m270(g): # 履带底盘上两个箱子，各六发
    g.plate([(-96, -42), (62, -42), (62, -18), (-96, -18)], NATO, bev=1.8, round=1.2, wear=1.1, seed=1); g.plate([(48, -72), (78, -72), (96, -44), (98, -20), (44, -18)], NATO, bev=2., round=1.6, wear=1.2, seed=2); g.plate([(56, -67), (76, -67), (88, -48), (56, -48)], 'lens', bev=.7, round=.8); track(g, -92, 90, 26, NATO, 7); g.rod([(-60, -40), (-34, -62)], 4., 'steel'); b = g.sub(-88, -50, -.40); b.plate([(-6, -36), (96, -36), (98, -34), (98, 0), (96, 2), (-6, 2)], NATO, bev=2., round=1.2, wear=1.2, seed=3); [b.line([(x, -34), (x, 0)], (.17, .18, .12), 1., .7) for x in (18, 44, 70)]; b.line([(-4, -17), (96, -17)], (.17, .18, .12), 1., .7); [b.disc(97.6, y, 1.6, 4.4, mat='dark') for y in (-28, -17.4, -6.6)]
def il2(g): # 伊尔-2：座舱后头有机枪手，翼下挂火箭弹
    C = RUS; g.plate([(-118, -8), (-96, -14), (-20, -20), (40, -19), (84, -13), (92, -3), (84, 7), (40, 12), (-20, 8), (-108, -2)], C, bev=5., puff=.7, round=3., wear=1.1, seed=1); g.plate([(-120, -40), (-104, -42), (-92, -14), (-118, -8)], C, bev=1.6, round=2.4, seed=2); g.plate([(-122, -10), (-94, -13), (-90, -8), (-120, -5)], C, bev=1.2, round=1.4, seed=3); g.plate([(-6, -19), (4, -32), (34, -33), (48, -19)], 'lens', bev=1.4, round=1.6); [g.line([(x, -31), (x + 2, -20)], (.30, .34, .24), 1.2, .95) for x in (6, 18, 32)]; g.rod([(2, -27), (-22, -33)], 1., 'blue')
    g.plate([(-26, 2), (34, 0), (40, 6), (22, 14), (-22, 13)], C, bev=2., round=2.4, wear=1.2, seed=4); [g.cyl(x, x + 22, 1.6, y=17 + d, mat='dark') for x, d in ((-6, 0), (4, 3))]; g.cyl(36, 58, 1.2, y=6, mat='blue'); g.plate([(-60, -15), (-54, -16), (-54, 5), (-60, 4)], ((.78, .76, .68), .1, 6, (.5, .47, .4), .5, 0), bev=.3); g.plate([(-48, -16), (-42, -16.6), (-42, 6), (-48, 5)], ((.78, .76, .68), .1, 6, (.5, .47, .4), .5, 0), bev=.3); [g.plate([(x + 6, 12), (x + 12, 12), (x + 11, 17), (x + 7, 17)], C, bev=.6) for x in (-6, 4)]; g.cyl(90, 96, 4.4, 1.4, y=-3, mat='red'); g.plate([(91, -38), (94, -38), (95, -4), (91, -4)], 'dark', bev=.5, round=1.2); g.plate([(91, -2), (95, -2), (93, 30), (90, 30)], 'dark', bev=.5, round=1.2); [g.line([(x, -15), (x + 12, -15)], (.10, .10, .09), 1.6, .6) for x in (54,)]
def ac47(g): # AC-47：左边舱窗里三挺六管机枪
    C = ((.36, .38, .29), .16, 7, (.46, .43, .34), .5, 0); g.plate([(-140, -10), (-110, -22), (-30, -32), (60, -33), (92, -24), (106, -8), (98, 5), (60, 13), (-30, 12), (-128, -2)], C, bev=6., puff=.6, round=4., wear=1., seed=1); g.plate([(-146, -58), (-122, -60), (-100, -22), (-138, -10)], C, bev=1.8, round=5., seed=2); g.plate([(-150, -14), (-112, -18), (-108, -12), (-146, -8)], C, bev=1.4, round=1.6, seed=3); g.plate([(72, -31), (88, -26), (94, -17), (76, -18)], 'lens', bev=.8, round=1.); [g.plate(rect(x, -20, x + 8, -12), 'lens', bev=.6, round=1.6) for x in (10, 26, 42)]
    for x in (-34, -18, -62): g.plate(rect(x - 1, -21, x + 10, -9), 'dark', bev=.7, round=1.); h = g.sub(x + 4, -13, .5); h.cyl(0, 15, 2.4, mat='blue'); h.cyl(14, 16, 2.8, mat='steel')
    g.plate([(-20, 4), (52, 1), (58, 7), (36, 15), (-14, 14)], C, bev=2.2, round=2.4, seed=4); g.cyl(16, 70, 11, 10, y=12, mat=C, wear=1.2, seed=5); g.cyl(68, 74, 9, 3, y=12, mat='dark'); g.plate([(74, -22), (77, -22), (78, 11), (74, 11)], 'dark', bev=.5, round=1.2); g.plate([(74, 13), (78, 13), (77, 46), (74, 46)], 'dark', bev=.5, round=1.2)
def a10(g): # A-10：机头一门七管 30 毫米，发动机背在屁股上
    C = ((.40, .42, .43), .2, 8, (.52, .52, .52), .4, 0); g.plate([(-104, -10), (-60, -16), (10, -20), (60, -18), (92, -8), (98, 0), (88, 8), (40, 12), (-40, 9), (-100, -2)], C, bev=5., puff=.6, round=3., wear=1., seed=1); g.plate([(-112, -44), (-92, -45), (-82, -12), (-108, -8)], C, bev=1.6, round=1.6, seed=2); g.plate([(-116, -12), (-84, -14), (-82, -8), (-114, -6)], C, bev=1.3, round=1.2, seed=3); g.cyl(-74, -30, 11, 12, y=-27, mat=C, wear=1.2, seed=4); g.cyl(-32, -27, 12.6, y=-27, mat='steel'); g.disc(-27, -27, 3, 11, mat='dark'); g.cyl(-80, -72, 7, 9, y=-27, mat='dark')
    g.plate([(26, -18), (36, -31), (58, -31), (74, -17)], 'lens', bev=1.6, round=1.8); g.line([(46, -31), (48, -19)], (.34, .36, .37), 1.2, .95); g.plate([(-30, 2), (32, 0), (36, 5), (18, 12), (-26, 11)], C, bev=2., round=1.6, seed=5); [g.plate([(x + 8, 10), (x + 16, 10), (x + 15, 17), (x + 9, 17)], C, bev=.6) for x in (-26, 0)]; [rocket(g.sub(x, 18), 30, 1.8, C) for x in (-26, 0)]; [g.cyl(92, 106, .9, y=y, mat='blue', under=.2) for y in (3.6, 5.8, 8.)]; g.cyl(88, 97, 3.6, y=5.8, mat='dark'); g.cyl(104, 107, 3.2, y=5.8, mat='steel')
YEL = ((.70, .52, .16), .18, 8, (.42, .34, .24), .7, 0)
def horn(g): # 鼓舞士气：杆子上的大喇叭
    g.rod([(0, 0), (0, -84)], 2.6, 'steel'); g.plate([(-22, -3), (22, -3), (26, 2), (-26, 2)], WOOD, bev=1.); g.rod([(0, -30), (-16, -2)], 1.6, 'steel'); g.rod([(0, -30), (16, -2)], 1.6, 'steel')
    for a, y, s, t in ((-.16, -86, .8, .75), (.06, -64, 1., 1.)): h = g.sub(0, y, a, s, t); h.cyl(-16, 0, 6, mat='steel', wear=.8); h.cyl(-2, 34, 4, 9, mat=OLIVE, wear=1.2); h.cyl(33, 56, 9, 21, mat=OLIVE, wear=1.3); h.cyl(55, 58, 22, mat='steel'); h.disc(58, 0, 5, 20, mat='dark')
def shells(g): # 急速射：码好的炮弹
    for i, (x, y) in enumerate([(-34, 0), (-11, 0), (12, 0), (35, 0)]): h = g.sub(x, y, -math.pi / 2); h.cyl(0, 44, 9.4, mat='brass', wear=1., seed=i); h.cyl(0, 3, 10.6, mat='brass'); h.cyl(43, 62, 9., mat=OLIVE, wear=.8, seed=i + 5); h.cyl(47, 50, 9.3, mat='brass'); h.cyl(61, 82, 9., 2.4, mat=OLIVE); h.cyl(81, 86, 2.4, 1., mat='steel')
    g.plate([(-54, -15), (54, -15), (54, 3), (-54, 3)], WOOD, bev=1.4, wear=1.3, seed=9); [g.line([(-53, y), (53, y)], (.16, .09, .05), .7, .8) for y in (-6,)]; [g.plate(rect(x - 3, -16, x + 3, 4), 'steel', bev=.7, rust=.2) for x in (-42, 42)]
def lure(g): # 诱饵：旧收音机绑着手摇警报器
    g.plate([(-46, -8), (46, -8), (46, 2), (-46, 2)], WOOD, bev=1.2, wear=1.2); [g.rod([(x, 0), (x + s_ * 6, 10)], 3., WOOD) for x, s_ in ((-36, -1), (36, 1))]; g.plate([(-42, -44), (6, -44), (8, -42), (8, -8), (-44, -8), (-44, -42)], WOOD, bev=2.4, round=2., wear=1.3, seed=3); g.disc(-26, -26, 13, mat='dark', bev=1.); [g.line([(-38, y), (-14, y)], (.50, .42, .28), 1., .8) for y in (-32, -26, -20)]; g.plate(rect(-8, -39, 4, -30), 'lens', bev=.6); [g.disc(x, -18, 3.2, mat='brass', bev=.8) for x in (-7, 2)]; g.rod([(2, -44), (18, -82)], 1.1, 'steel')
    h = g.sub(28, -26, 0); h.rod([(0, 18), (0, 2)], 4., 'steel'); h.cyl(-12, 14, 11, mat='red', wear=1.3, seed=5); h.slots(-9, 11, 5, 2.4, 0, 16); h.cyl(13, 18, 13, mat='red'); h.rod([(-12, 0), (-17, 0), (-17, 12)], 1.6, 'steel')
def hose(g): # 高压水龙：墙头上的消防炮
    g.plate([(-34, -6), (34, -6), (38, 2), (-38, 2)], 'steel', bev=1.2, rust=.25); g.cyl(-10, 10, 24, y=-22, mat='red', wear=1.3, seed=1); [g.plate(rect(x - 2, -48, x + 2, 2), 'steel', bev=.6) for x in (-10, 10)]; g.rod([(-40, -4), (-60, -2), (-78, 4)], [6., 6., 6.], 'rubber'); g.cyl(-44, -36, 7.4, y=-5, mat='brass'); g.disc(0, -48, 10, mat='red', bev=2., wear=1.2); h = g.sub(0, -52, -.26); h.cyl(-22, 40, 6.4, mat='red', wear=1.3, seed=2); h.cyl(38, 60, 6.6, 4.2, mat='brass', wear=1.); h.cyl(59, 66, 5.4, mat='brass'); h.rod([(-20, 0), (-40, 10), (-50, 12)], 1.8, 'steel'); ring(g, 0, -22, 9, 1.2)
def dozer(g): # 装甲推土机：驾驶室焊了钢板，只留一条缝
    track(g, -62, 48, 34, YEL, 5); g.plate([(-58, -46), (50, -48), (56, -34), (54, -26), (-58, -26)], YEL, bev=1.8, round=1.4, wear=1.4, rust=.1, seed=1); g.plate([(-4, -72), (48, -68), (52, -46), (-4, -46)], YEL, bev=2., round=1.8, wear=1.4, rust=.08, seed=2); [g.line([(x, -66), (x, -50)], (.24, .17, .05), 1.4, .8) for x in (18, 25, 32, 39)]; g.rod([(12, -70), (12, -94)], 2.6, 'steel'); g.plate([(-54, -98), (-8, -98), (-2, -70), (-2, -44), (-58, -44)], 'steel', bev=2., round=1., wear=1.4, rust=.35, seed=3); g.plate(rect(-34, -88, -8, -82), 'dark', bev=.5); g.dots([(x, y) for x in (-50, -30, -8) for y in (-93, -50)] + [(-54, -70), (-6, -66)], 1.2); g.line([(-32, -80), (-32, -46)], (.10, .10, .10), 1., .8)
    g.rod([(-20, -20), (40, -18), (66, -14)], 4.6, YEL); g.rod([(40, -44), (62, -28)], 2.6, 'steel'); g.plate([(64, -52), (74, -56), (70, -30), (76, -6), (88, 2), (72, 3), (62, -10), (60, -34)], 'steel', bev=2., round=1.4, wear=1.6, rust=.3, seed=4)
CIV = ((.33, .40, .40), .2, 8, (.40, .27, .18), .95, .22); BED = ((.40, .30, .20), .2, 7, (.30, .22, .15), .8, 0)
def wreck(g, gun=0): # 抛锚的卡车：引擎盖掀着，前胎瘪了，车斗木栏断了两根
    h = g.sub(0, 0, .035); W = (-62, -34); [tyre(h, x + 5, -15, 14, CIV, .6) for x in W]; h.plate([(-92, -32), (92, -32), (92, -23), (-92, -23)], 'dark', bev=1., rust=.4, seed=1)
    h.plate([(-96, -40), (16, -40), (16, -32), (-96, -32)], BED, bev=1.2, wear=1.4, seed=2); [h.rod([(x, -34), (x + d, y)], 1.5, BED, seed=i) for i, (x, d, y) in enumerate(((-94, 0, -66), (-74, 1, -65), (-54, 0, -67), (-34, -6, -52), (-12, 1, -66), (10, 0, -66)))]
    [h.plate([(a, y), (b, y + d), (b, y + d + 5), (a, y + 5)], BED, bev=.9, wear=1.5, seed=int(y + 90)) for a, b, y, d in ((-97, -36, -64, 0), (-97, 13, -51, 1), (-14, 13, -64, 0))]; h.plate([(-52, -58), (-31, -56), (-33, -40), (-54, -40)], BED, bev=1.2, wear=1.4, seed=8); [h.line([(-52 - k * .6, -52 + k * 5), (-32, -51 + k * 5)], (.14, .10, .07), .7, .8) for k in (0, 1)]; h.plate([(-88, -54), (-70, -57), (-60, -47), (-62, -40), (-90, -40)], ((.44, .42, .33), .14, 6, (.34, .31, .24), .7, 0), bev=3., puff=.7, round=3., seed=9)
    a, b = 20, 58; h.plate([(b, -45), (b + 34, -40), (b + 36, -19), (b, -18)], CIV, bev=2., round=2., wear=1.4, rust=.35, seed=3); h.plate([(b + 3, -52), (b + 31, -47), (b + 32, -39), (b + 3, -43)], 'dark', bev=1., seed=4); h.cyl(b + 6, b + 28, 3.4, y=-48, mat='steel', wear=1.4); h.rod([(b + 12, -47), (b + 15, -53), (b + 22, -52)], 1., 'steel'); h.plate([(b + 1, -46), (b + 4, -47), (b - 2 + 16, -80), (b + 11, -81)], CIV, bev=.9, round=1., wear=1.4, rust=.4, seed=5)
    [h.line([(b + 34 * q, -36 + 2 * q), (b + 34 * q, -24)], (.12, .10, .08), .8, .7) for q in (.34, .46, .58)]; h.disc(b + 33, -31, 3, mat='steel', bev=.8)
    h.plate([(a, -68), (b - 6, -68), (b + 2, -46), (b + 2, -18), (a, -18)], CIV, bev=1.8, round=2.4, wear=1.4, rust=.35, seed=6); h.plate([(a + 8, -63), (b - 9, -63), (b - 3, -48), (a + 8, -48)], 'dark', bev=.7, round=.8); h.line([(a + 10, -62), (a + 20, -54), (a + 18, -49)], (.6, .66, .68), .5, .7); h.line([(a + 5, -44), (a + 5, -20)], (.12, .10, .08), .8, .7); h.rod([(a + 9, -40), (a + 13, -40)], .8, 'steel'); h.plate([(a + 2, -17), (b - 2, -17), (b - 2, -14), (a + 2, -14)], 'steel', bev=.6, rust=.4)
    [tyre(h, x, -15, 15, CIV) for x in W]; g.plate([(77 + (15 + 5 * max(0, math.sin(q)) ** 2) * math.cos(q), min(1, -12 + 14.5 * math.sin(q))) for q in np.arange(0, 6.28, .26)], 'rubber', bev=3.4, round=1.); g.disc(77, -12, 8.4, mat=CIV, bev=1.4, wear=1.3); g.disc(77, -12, 3, mat='steel'); h.plate([(56, -26), (66, -33), (88, -33), (99, -24), (96, -22), (86, -29), (68, -29), (59, -23)], CIV, bev=.8, round=1., rust=.35)
    h.cyl(a + 6, b - 8, 2.4, y=-70, mat='steel', rust=.3)
    if gun:        # 哈奇开斯：气冷细枪管，根上五道铜散热环，弹板横插在机匣上
        k = h.sub(38, -84, -.07); h.rod([(38, -70), (38, -80)], 2.4, 'steel'); k.cyl(4, 57, 2.7, 1.9, mat='dark', wear=1.3, rust=.2, seed=11); k.cyl(4, 38, 1.5, y=4.6, mat='steel'); k.cyl(37, 41, 3.1, y=.8, mat='dark'); k.cyl(54, 57, 2.5, mat='dark'); k.rod([(51, -2), (51, -6.5)], .8, 'steel')
        k.cyl(5, 24, 3.4, mat='brass', tone=.7); [k.cyl(x, x + 1.9, 6.4, mat='brass', wear=.8) for x in (6.5, 10.2, 13.9, 17.6, 21.3)]; k.plate([(-22, -6), (5, -6), (5, 6), (-22, 6)], 'dark', bev=1.2, round=.8, wear=1.3, seed=12); k.plate([(-17, -9.4), (9, -9.4), (9, -6.2), (-17, -6.2)], 'brass', bev=.7, wear=.6, seed=13); [k.line([(x, -9.2), (x, -6.4)], (.25, .17, .08), .5, .7) for x in range(-15, 9, 3)]
        k.plate([(-27, -3), (-21, -3), (-22, 4), (-26, 13), (-30, 12), (-27, 3)], WOOD, bev=1., round=.8, seed=14); k.plate([(-8, 6), (4, 6), (2, 12), (-6, 12)], OLIVE, bev=1., round=.6, seed=15)
def wreckg(g): wreck(g, 1)
def log(g): # 滚木：三根垒着
    for x, y, q in ((-26, -14, 1), (26, -14, 5), (0, -40, 9)): h = g.sub(x - 34, y, 0); h.cyl(0, 78, 13, 12.4, mat=WOOD, wear=1.4, seed=q); h.disc(78, 0, 5, 12.4, mat=((.62, .47, .30), .1, 5, (.4, .28, .16), .8, 0), bev=.6); [h.cyl(z, z + 4, 13.8, mat='steel', wear=1.2) for z in (14, 56)]
def drum(g): # 燃烧桶
    for x, q, a in ((-34, 2, 0), (34, 6, 0), (0, 9, 0)): h = g.sub(x, 4 if x == 0 else 0, -math.pi / 2, 1.06 if x == 0 else 1.); h.cyl(0, 74, 25, mat='red', wear=1.3, seed=q); [h.cyl(z, z + 3.4, 26.4, mat='red', wear=1.4) for z in (0, 24, 47, 71)]; h.cyl(30, 42, 25.3, mat=YEL, wear=1.3, seed=q + 1)
def flare(g): # 照明弹：吊着降落伞
    g.plate([(-46, -74), (-36, -100), (0, -112), (36, -100), (46, -74), (30, -80), (15, -73), (0, -80), (-15, -73), (-30, -80)], ((.78, .74, .64), .1, 5, (.6, .56, .46), .5, 0), bev=6., puff=.7, wear=.8); [g.line([(x, -75), (0, -34)], (.5, .47, .4), 1., .9) for x in (-45, -15, 15, 45)]; h = g.sub(0, -36, math.pi / 2); h.cyl(0, 26, 9, mat=OLIVE, wear=1.); h.cyl(24, 30, 10, mat='steel'); h.disc(32, 0, 5, 9, mat=((1., .95, .74), .3, 5, (1., .95, .8), 0., 0), bev=1.)
def glare(g): # 强光照射：墙上那盏探照灯
    g.plate([(-26, -4), (26, -4), (30, 3), (-30, 3)], 'steel', bev=1.2, rust=.2); g.rod([(0, 0), (0, -34)], 6., 'steel'); [g.rod([(x, -34), (x, -64)], 4., 'steel') for x in (-4,)]; h = g.sub(0, -62, -.16); h.cyl(-34, -24, 12, 20, mat='dark'); h.cyl(-25, 26, 27, 30, mat='steel', wear=1.4, rust=.2, seed=3); h.cyl(24, 30, 32, mat='dark'); h.disc(30, 0, 8, 28, mat=((1., .95, .74), .4, 5, (1., .95, .8), 0., 0), bev=2.)
# ---- 12-26 添的：斯图卡、六管火箭炮、布拉提诺、大贝尔莎、卡尔、古斯塔夫 ----
FELD2 = ((.330, .350, .335), .2, 8, (.48, .45, .40), .5, 0)
def ju87(g): # 斯图卡：海鸥翼、固定起落架带整流罩、机腹一颗大炸弹
    C = ((.265, .320, .235), .2, 7, (.46, .44, .36), .45, 0); g.plate([(-124, -6), (-98, -13), (-24, -21), (38, -21), (74, -16), (92, -6), (90, 7), (60, 12), (-20, 9), (-112, 0)], C, bev=5., puff=.7, round=3., wear=1.1, seed=1); g.plate([(-128, -40), (-110, -43), (-94, -13), (-122, -6)], C, bev=1.6, round=1.6, seed=2); g.plate([(-128, -10), (-98, -13), (-94, -8), (-126, -5)], C, bev=1.2, round=1.4, seed=3)
    g.plate([(-34, -19), (-26, -31), (2, -36), (22, -34), (36, -20)], 'lens', bev=1.4, round=1.6); [g.line([(x, -34 + abs(x - 4) * .08), (x + 2, -20)], (.30, .34, .26), 1.3, .95) for x in (-20, -10, 0, 10, 20)]; g.rod([(-26, -27), (-46, -33)], 1., 'blue'); g.plate([(-30, 0), (30, -4), (38, 4), (30, 12), (6, 18), (-24, 9)], C, bev=2.2, round=2.4, wear=1.2, seed=4); g.plate([(66, 8), (88, 8), (86, 18), (70, 19)], C, bev=2., round=3., seed=5)
    g.plate([(8, 12), (22, 12), (24, 28), (30, 36), (22, 42), (4, 42), (-2, 36), (6, 28)], C, bev=2., round=3., wear=1.2, seed=6); g.disc(13, 43, 7, mat='rubber', bev=2.); g.cyl(24, 30, 2.6, y=22, mat='dark'); g.plate([(30, 15), (32, 15), (32, 29), (30, 29)], WOOD, bev=.4); h = g.sub(-22, 18, .06); h.cyl(0, 30, 6., mat='dark', wear=1.1, seed=7); h.cyl(29, 42, 6., 1.2, mat='dark'); h.cyl(-12, 1, 2.4, 6., mat='dark'); [h.plate([(-16, s_ * 2), (-4, s_ * 2), (-8, s_ * 8), (-16, s_ * 8)], 'dark', bev=.5) for s_ in (-1, 1)]; h.cyl(14, 16.4, 6.2, mat='yellow', wear=.6)
    [g.plate(q, ((.78, .76, .68), .1, 6, (.5, .47, .4), .5, 0), bev=.3) for q in ([(-66, -16), (-60, -16.8), (-60, 5.6), (-66, 5)], [(-54, -17.6), (-48, -18.2), (-48, 6.6), (-54, 6.2)])]; g.cyl(90, 98, 5., 1.4, y=-1, mat='yellow'); g.plate([(92, -36), (95, -36), (96, -2), (92, -2)], 'dark', bev=.5, round=1.2); g.plate([(92, 0), (96, 0), (94, 34), (91, 34)], 'dark', bev=.5, round=1.2)
def nbw41(g): # 41 型：两轮炮架上六根管子围一圈
    f = g.sub(0, 0, tone=.66); f.rod([(4, -20), (-34, -10), (-66, -4)], [3.6, 3.2, 2.8], FELD2); tyre(f, 12, -19, 18, FELD2); g.plate([(-14, -36), (14, -40), (20, -16), (-18, -14)], FELD2, bev=1.8, round=1.4, wear=1.2, seed=1); b = g.sub(-6, -44, -.42)
    for y, x, t in ((-13, 0, .74), (13, 0, .74), (-13.4, 4, .92), (12, 4, .92), (-5.6, 7, 1.04), (4.6, 7, 1.08)): k = b.sub(x, y, 0, 1., t); k.cyl(-32, 62, 5.4, mat=FELD2, wear=1.2, seed=int(y + 30)); k.cyl(60, 63.6, 6., mat=FELD2); k.disc(63.6, 0, 1.6, 4.6, mat='dark'); k.cyl(-34, -30, 5.8, mat='steel')
    [b.plate(rect(x, -20, x + 5, 20), 'steel', bev=1.4, round=1.4, wear=1., seed=int(x + 60)) for x in (-12, 34)]; g.rod([(-2, -20), (-42, -10), (-80, -3)], [4.4, 3.8, 3.2], FELD2, wear=1.2, seed=7); g.plate([(-90, -5), (-76, -8), (-74, 0), (-86, 8)], 'steel', bev=1., rust=.2); tyre(g, 2, -19, 19, FELD2); ring(g, -20, -34, 6.4, .8)
def tos1(g): # 布拉提诺：坦克底盘上扛一个三十管的大箱子
    track(g, -86, 88, 30, RUS, 6, tone=.6); g.plate([(-92, -44), (66, -45), (96, -32), (96, -22), (-92, -20)], RUS, bev=2.2, round=1.6, wear=1.2, seed=1); g.plate([(48, -52), (74, -51), (82, -42), (44, -43)], RUS, bev=1.4, round=1.4, seed=2); g.slot(rect(66, -50, 76, -46), (.05, .07, .08), .9); track(g, -88, 90, 30, RUS, 6); g.plate([(-90, -36), (90, -36), (86, -27), (-88, -26)], RUS, bev=1., round=.8, wear=1.2, seed=3); g.rod([(-30, -44), (-8, -66)], 4., 'steel')
    b = g.sub(-78, -52, -.24); b.plate([(-8, -50), (110, -50), (112, -48), (112, 2), (110, 4), (-8, 4)], RUS, bev=2.4, round=1.4, wear=1.2, rust=.05, seed=4); [b.line([(x, -48), (x, 2)], (.12, .16, .09), 1.2, .75) for x in (22, 52, 82)]; [b.line([(-6, y), (110, y)], (.12, .16, .09), 1.2, .75) for y in (-37, -23, -9)]
    for i in range(4): b.disc(112, -43.6 + i * 13.6, 2.2, 5., mat='dark'); b.disc(112.4, -43.6 + i * 13.6, 1.4, 3.4, mat='red', bev=.5)
    b.plate(rect(84, -45, 108, -27), RUS, bev=1.2, round=1., seed=6); g.dots([(x, -40) for x in (-80, -50, 20, 50)], 1.2)
def bertha(g): # 大贝尔莎：420 毫米，两个包着履带板的大铁轮，一块大防盾
    f = g.sub(0, 0, tone=.62); spoke(f, 22, -38, 36, FELD2, 12); f.rod([(4, -30), (-60, -16), (-118, -5)], [8., 7., 6.], FELD2); b = g.sub(4, -56, -.80); b.cyl(-24, 26, 19, 18, mat=FELD2, wear=1.1, seed=1); b.cyl(24, 82, 16.4, 14.6, mat=FELD2, wear=1.1, seed=2); b.cyl(78, 84, 16, mat=FELD2); b.cyl(-14, 44, 6.4, y=24, mat='steel', wear=.5); b.cyl(-14, 38, 6.4, y=-23, mat=FELD2); b.plate([(-42, -17), (-22, -19), (-22, 19), (-42, 17)], 'steel', bev=2.2, round=1.6, wear=1., seed=3); b.disc(84, 0, 3., 11.6, mat='dark')
    g.plate([(28, -104), (38, -106), (52, -34), (40, -30)], FELD2, bev=1.6, round=1., wear=1.4, rust=.1, seed=4); g.dots([(35, -94), (40, -70), (44, -48)], 1.4); g.plate([(-34, -58), (22, -62), (32, -30), (22, -18), (-44, -18)], FELD2, bev=2.4, round=2., wear=1.2, seed=5); g.rod([(-6, -34), (-70, -18), (-134, -4)], [10., 8.6, 7.], FELD2, wear=1.2, seed=6); g.plate([(-150, -10), (-124, -16), (-120, 2), (-142, 14)], 'steel', bev=1.4, rust=.25, seed=7)
    spoke(g, 2, -39, 38, FELD2, 12); [g.sub(2 + 39 * math.cos(q), -39 + 39 * math.sin(q), q + 1.5708).plate(rect(-8.4, -2.4, 8.4, 2.4), 'steel', bev=.8, round=.6, wear=1.4, rust=.18, seed=int(q * 9)) for q in np.arange(.2, 6.28, .5236)]; ring(g, -38, -56, 8, 1.)
def karl(g): # 卡尔臼炮：600 毫米，管子短得像个桶，坐在长长的履带车上
    track(g, -128, 128, 30, FELD2, 11, tone=.6); g.plate([(-138, -52), (138, -52), (148, -42), (140, -22), (-140, -22), (-148, -42)], FELD2, bev=2.6, round=2., wear=1.2, seed=1); [g.line([(x, -50), (x, -24)], (.17, .19, .17), 1.1, .7) for x in np.arange(-116, 130, 26)]; b = g.sub(-14, -70, -.86); b.cyl(-30, 40, 27, 26, mat=FELD2, wear=1.1, seed=2); b.cyl(38, 82, 23, 21.6, mat=FELD2, wear=1.1, seed=3); b.cyl(77, 84, 24, mat=FELD2); b.disc(84, 0, 4., 17.6, mat='dark'); b.cyl(-20, 50, 6.8, y=33, mat='steel', wear=.5); b.cyl(-20, 44, 6.8, y=-32, mat='steel', wear=.5); b.plate([(-50, -22), (-28, -25), (-28, 25), (-50, 22)], 'steel', bev=2.6, round=1.8, seed=4)
    g.plate([(-60, -78), (18, -82), (40, -52), (-72, -50)], FELD2, bev=2.6, round=2.2, wear=1.3, rust=.05, seed=5); g.disc(-14, -64, 9, mat='steel', bev=2.); track(g, -130, 126, 30, FELD2, 11); g.plate([(-132, -36), (132, -36), (128, -27), (-130, -27)], FELD2, bev=1., round=.8, wear=1.2, seed=6); g.rod([(-132, -54), (-132, -68), (-84, -68), (-84, -54)], 1.3, 'steel'); g.rod([(84, -54), (84, -68), (132, -68), (132, -54)], 1.3, 'steel')
def gustav(g): # 古斯塔夫：800 毫米列车炮，管子三十多米，底下是一排排车轮
    g.plate([(-160, -3), (190, -3), (190, 1), (-160, 1)], 'steel', bev=.8, rust=.3); [g.plate(rect(x, 1, x + 9, 6), WOOD, bev=.8, seed=int(x + 200)) for x in range(-156, 186, 17)]
    for x in np.arange(-140, 150, 17.4): h = g.sub(x, -9.6); h.disc(0, 0, 7.6, mat='steel', bev=1.4, wear=1.2, rust=.12); h.disc(0, 0, 5.2, mat='dark', bev=.8); h.disc(0, 0, 1.8, mat='steel')
    [g.plate([(x, -28), (x + 68, -28), (x + 66, -14), (x + 2, -14)], FELD2, bev=1.8, round=1.4, wear=1.2, seed=int(x + 300)) for x in (-150, -78, 12, 84)]; g.plate([(-150, -44), (152, -44), (156, -28), (-154, -28)], FELD2, bev=2., round=1.4, wear=1.2, seed=1); b = g.sub(-22, -78, -.44); b.cyl(-40, 60, 15, 14, mat=FELD2, wear=1.1, seed=2); b.cyl(58, 196, 12, 8.8, mat=FELD2, wear=1.1, seed=3); b.cyl(190, 198, 10, mat=FELD2); b.cyl(-20, 74, 5., y=19, mat='steel', wear=.4); b.cyl(-20, 66, 5., y=-18, mat=FELD2); b.plate([(-64, -15), (-38, -17), (-38, 17), (-64, 15)], 'steel', bev=2.4, round=1.6, seed=4)
    g.plate([(-92, -76), (-58, -94), (-6, -96), (24, -70), (48, -44), (-104, -44)], FELD2, bev=2.6, round=2., wear=1.3, rust=.05, seed=5); [g.line([(x, -88 + abs(x + 30) * .2), (x - 2, -47)], (.17, .19, .17), 1.2, .7) for x in (-70, -40, -10)]; g.disc(-22, -78, 8, mat='steel', bev=2.); g.plate([(-146, -66), (-108, -66), (-104, -44), (-148, -44)], FELD2, bev=1.6, round=1.2, seed=6); [g.rod(q, 1.2, 'steel') for q in ([(-148, -66), (-148, -78), (-108, -78), (-108, -66)], [(60, -44), (60, -58), (148, -58), (148, -44)])]; [g.rod([(x, -44), (x, -58)], .9, 'steel', under=.2) for x in (82, 104, 126)]
def qf45(g):
    spoke(g,11,-24,23,OLIVE,tone=.59)
    g.plate([(-77,-3),(-71,-11),(-14,-26),(10,-28),(13,-19),(-66,-4)],OLIVE,bev=1.7,round=1.5,wear=1.4,seed=861)
    g.plate([(-82,-1),(-70,-10),(-62,-7),(-67,1)],'steel',bev=1.1,rust=.28)
    g.rod([(-66,-9),(-66,-13),(-58,-14),(-57,-10)],1.14,'steel')
    g.dots([(x,-10-(x+59)*.26) for x in range(-59,-12,6)],.79)
    g.plate([(-17,-20),(-12,-40),(4,-46),(18,-23)],OLIVE,bev=1.9)
    g.plate([(9,-65),(14,-66),(21,-36),(20,-15),(13,-14)],OLIVE,bev=1.42,rust=.12,seed=862)
    g.plate(rect(6,-63,13,-54),'steel');g.slot(rect(7,-61,11,-57))
    b=g.sub(0,-39,-.32)
    b.cyl(-15,36,6.9,5.31,mat=OLIVE,seed=863);b.cyl(32,38,6.14,mat=GREEN)
    b.cyl(-19,15,8.4,7.3,mat=OLIVE,seed=864);b.cyl(-16,31,3.34,y=10,mat='steel')
    b.cyl(-18,25,4.21,y=10,mat=GREEN);b.plate(rect(-28,-7,-15,8),'steel',bev=1.3,round=1.1)
    b.rod([(-22,1),(-25,9)],1.23,'steel');b.ball(-25,9,1.95,mat='walnut')
    b.rod([(-13,-6),(-14,-14)],1.2,'steel');b.cyl(-17,-11,1.94,y=-14,mat='brass')
    b.disc(0,0,5,mat='steel',bev=1.34);b.dots([(-16,-4),(-12,4),(0,0)],1)
    spoke(g,-2,-23,23,OLIVE,12);g.disc(-2,-23,5.17,mat=GREEN)
    g.rod([(-23,-31),(-15,-35)],1.1,'steel');ring(g,-23,-32,5,.65)
def bm30(g):
    C=RUS;W=(-111,-75,42,81)
    for x in W:tyre(g,x+7,-17,16,C,.55)
    g.plate(rect(-137,-34,140,-22),'blue',bev=1.75);g.plate(rect(-131,-42,109,-32),C,bev=1.67,seed=873)
    for x in (-139,17):
        g.rod([(x,-33),(x,-3)],2.61,'steel');g.plate(rect(x-6,-4,x+6,0),GREEN,bev=.8)
    g.plate([(-48,-39),(-46,-56),(25,-55),(31,-28),(-32,-26)],C,bev=2.3,seed=874)
    for x in (-40,-19,2):
        g.plate(rect(x,-51,x+17,-30),GREEN,bev=1.3,round=.74);g.dots([(x+4,-47),(x+13,-47)],.82)
    g.plate([(67,-39),(68,-69),(119,-70),(132,-51),(144,-48),(144,-24),(109,-22),(96,-39)],C,bev=2.3,round=2.1,seed=875)
    g.plate(rect(66,-70,124,-67),GREEN);g.plate([(100,-65),(118,-65),(128,-51),(100,-51)],'lens',bev=.95)
    g.plate(rect(78,-64,96,-51),'lens',bev=1.03);g.line([(102,-58),(116,-63)],(.4,.58,.66),1.06)
    g.plate(rect(31,-65,66,-40),C,bev=1.3);g.slots(36,61,9,1.51,-53,14)
    g.line([(99,-50),(99,-42),(108,-28),(129,-28)],(.1,.11,.09),.73);g.rod([(105,-46),(111,-46)],.93,'steel')
    g.plate(rect(126,-28,149,-20),'steel');g.disc(140,-39,3,mat='grey')
    g.rod([(116,-48),(129,-72),(136,-71)],.94,'steel');g.plate(rect(132,-73,138,-65),'dark',round=1.1)
    g.rod([(36,-60),(29,-88)],.69,'steel')
    for x in W:
        tyre(g,x,-17,17,C)
        for a in np.arange(0,6.28,.41888):g.sub(x,-17,a).line([(14,-2),(16,2)],(.23,.22,.2),.78)
    g.plate([(-128,-41),(-93,-62),(-59,-64),(-39,-40)],GREEN,bev=2,seed=876)
    g.rod([(-64,-42),(-22,-91)],[5.22,3.1],'steel')
    b=g.sub(-93,-67,-.39)
    for j in range(3):
        y=11*j-11
        b.cyl(-38,111,5.28,y=y,mat=C,seed=890+j)
        for x in (-32,18,61,102):b.cyl(x,x+3,5.8,y=y,mat='steel')
        b.cyl(106,114,5.66,y=y,mat=GREEN)
    for u in (-28,15,59,98):
        b.plate(rect(u,-17,u+5,17),GREEN,bev=.9);b.dots([(u+2,v) for v in (-13,0,13)],.87)
    for i in range(4):
        for j in range(3):
            x,y=111+i*4,j*10-10-i*2
            b.disc(x,y,2.89,5,mat='steel');b.disc(x+.36,y,1.91,3.94,mat='dark')
    g.disc(-89,-62,9,mat=GREEN,bev=1.8);g.disc(-89,-62,4.5,mat='steel')
AIR=((.38,.42,.435),.27,9,(.54,.54,.52),.47,0)
ASH=((.286,.325,.34),.28,10,(.46,.5,.53),.47,0)
def pane(g,P):
    g.plate(P,'lens',bev=1.15,round=1.3)
    x,y=P[1];u,v=P[2];g.line([(x+1,y+2),(u-1,v+2)],(.42,.65,.73),1.05,.8)
def bomb7(g,x,y,r,c):
    h=g.sub(x,y,k=r)
    h.cyl(-12,7,2.85,3.25,mat=c);h.cyl(7,14,3.25,.47,mat=c);h.cyl(6,7,3.38,mat='yellow')
    h.plate([(-16,-4),(-11,-3),(-8,0),(-11,3),(-16,4)],c,bev=.7)
    h.cyl(14,15,.58,mat='steel')
def insignia(g,x,y,r):
    h=g.sub(x,y,k=r)
    h.plate(rect(-11,-2.82,11,2.82),'blue',bev=.44);h.slot(rect(-10,-1.92,10,1.92),(.79,.77,.64))
    h.disc(0,0,5.4,mat='blue');star7(h,0,0,4.9,(.79,.79,.71))
def star7(g,x,y,r,c=(.69,.14,.086)):
    g.slot([(x+r*k*math.sin(i*.62832),y-r*k*math.cos(i*.62832)) for i,k in enumerate([1,.425]*5)],c)
def propeller(g,x,y,r,n,angle):
    h=g.sub(x,y)
    for j in range(n):
        a=angle+math.tau*j/n;u=math.cos(a)*r*.18;v=math.sin(a)*r
        h.rod([(0,0),(u*.5,v*.5),(u,v)],[1.17,2.02,1.1],'dark')
        h.rod([(u*.86,v*.86),(u,v)],1.15,'yellow')
    h.ball(0,0,3.43,3.63,mat='steel')
def po2(g):
    C=OLIVE
    g.plate([(-89,-9),(-83,-30),(-68,-28),(-59,-10)],C,bev=1.52,round=4,puff=.36,seed=811)
    g.plate([(-89,-10),(-59,-14),(-55,-8),(-93,-6)],GREEN,bev=1.1)
    g.plate([(-87,-10),(-2,-15),(55,-15),(65,-9),(62,4),(22,8),(-77,-4)],C,bev=2.6,round=2.4,puff=.45,seed=812)
    g.line([(-73,-6),(24,5),(60,2)],(.6,.55,.37),.76);star7(g,-76,-21,6);star7(g,-33,-7,6)
    for x in (-7,19):
        g.disc(x,-15,9,3.3,mat='dark');g.ball(x-3,-18,3.45,mat='walnut')
        pane(g,[(x+4,-15),(x+6,-22),(x+8,-21),(x+10,-15)])
    g.cyl(52,65,8.86,y=-6,mat=GREEN);g.disc(65,-6,6,10,mat='blue')
    for y in (-15,-11,-5,1,4):g.cyl(61,69,1.51,y=y,mat='steel')
    propeller(g,73,-6,27,2,1.19)
    for x in (2,41):
        g.rod([(x,-30),(x+1,8)],.98,'walnut')
        g.rod([(x-4,-30),(x+9,8)],.66,'steel')
    g.rod([(2,-29),(42,8)],.39,'steel');g.rod([(41,-30),(2,7)],.39,'steel')
    for x,y in [(1,-30),(-8,6)]:
        g.plate([(x-15,y-2),(x+48,y-4),(x+53,y-1),(x+44,y+2),(x-16,y+2)],C,bev=1.45,round=1.3)
        for u in range(x-11,x+43,6):g.line([(u,y-2),(u+2,y+1)],(.61,.56,.39),.47)
    for x in (9,47):g.rod([(x,6),(31,24)],1,'steel')
    wheel(g,31,24,6,hub=GREEN);g.rod([(-78,-6),(-83,2),(-89,2)],.89,'steel')
    for i in range(3):bomb7(g.sub(-i*3,i*3,tone=1-.1*i),3,10,.61,GREEN)
def p47(g):
    C=OLIVE
    g.plate([(-88,-9),(-79,-35),(-63,-34),(-40,-10)],C,bev=2,round=4,seed=815)
    g.plate([(-88,-13),(-12,-19),(57,-22),(76,-16),(75,7),(59,15),(4,16),(-39,7),(-86,-4)],C,bev=4.5,round=4,puff=.78,seed=816)
    g.plate([(-90,-10),(-56,-12),(-50,-6),(-94,-5)],GREEN,bev=1.3,round=2)
    g.plate([(-24,-17),(-14,-28),(-3,-32),(11,-31),(25,-19)],'lens',bev=1.4,round=5.3,puff=.47)
    g.line([(-12,-27),(0,-30),(9,-29)],(.6,.76,.78),1.27);g.rod([(11,-30),(16,-20)],1.15,'steel')
    g.cyl(47,78,18.6,16.72,y=-3,mat=GREEN,seed=817);g.cyl(71,79,17.33,y=-3,mat='yellow')
    g.disc(78,-3,4,16.1,mat='blue');g.cyl(77,86,4.2,2.8,y=-3,mat='steel')
    propeller(g,86,-3,36,4,.93);g.slots(49,59,5,1.2,-4,19,.9)
    for x in (-58,-46,-34):g.plate([(x,-14),(x+5,-15),(x+6,6+(x+34)*.32),(x+1,5+(x+34)*.32)],'grey',bev=.42)
    insignia(g,-24,-5,1.2);g.line([(-65,-30),(-14,-27)],(.35,.32,.23),.41)
    g.plate([(-27,8),(24,-1),(55,3),(42,12),(5,18),(-24,14)],C,bev=2.2,round=3,seed=818)
    for i in range(4):g.cyl(42-i*2,55+i*2,1.04,y=6+i*2,mat='blue')
    for x,y in [(6,20),(24,24)]:
        g.plate(rect(x-3,12,x+4,y),GREEN);bomb7(g,x,y,1.05,'olive')
def f4(g):
    g.plate([(-114,-12),(-133,-52),(-114,-54),(-66,-18)],ASH,bev=2,round=2,seed=821)
    g.plate([(-134,-54),(-114,-55),(-110,-50),(-132,-48)],'blue',bev=.8);insignia(g,-112,-35,.69)
    g.plate([(-96,-11),(-74,-21),(33,-19),(69,-17),(99,-9),(131,-3),(95,6),(39,13),(-69,11),(-103,5)],AIR,bev=3.52,round=2.6,puff=.65,seed=822)
    g.plate([(87,-11),(126,-6),(142,-3),(95,5)],'blue',bev=1.6,round=1.8,puff=.6);g.cyl(130,149,.84,.36,y=-3,mat='steel')
    for x in (13,43):
        pane(g,[(x-4,-17),(x+4,-29),(x+14,-29),(x+28,-16)])
        g.rod([(x+13,-29),(x+17,-16)],.96,'steel')
    g.plate([(-78,-10),(20,-15),(33,3),(12,9),(-90,8)],ASH,bev=2.53,round=1.4,seed=823)
    g.plate([(19,-15),(28,-13),(36,1),(29,6),(25,4)],'dark',bev=1);g.slots(8,17,5,.81,-6,9,-1)
    for y,x in [(-6,-114),(5,-108)]:
        g.cyl(x,x+22,4.83,6.21,y=y,mat='steel')
        for d in range(0,16,3):g.cyl(x+d,x+d+1.27,5.31,y=y,mat='blue')
    g.plate([(-87,-7),(-127,6),(-112,10),(-72,-1)],ASH,bev=1.25);g.plate([(-67,7),(-19,-1),(13,9),(-92,15)],AIR,bev=1.66,round=1.5)
    g.plate([(-93,15),(-96,9),(-72,8),(-68,13)],ASH);insignia(g,57,-6,1.06)
    g.line([(-70,-17),(-23,-17),(4,-14)],(.29,.32,.31),.53)
    for x,y in [(-47,17),(17,17),(-31,24),(33,24)]:
        g.plate(rect(x-3,9,x+6,y),ASH,bev=.8)
        g.cyl(x-18,x+14,2.87,y=y,mat='grey');g.cyl(x+14,x+22,2.87,.73,y=y,mat='steel')
        g.cyl(x-24,x-18,1.24,2.84,y=y,mat='steel')
ALL = dict(wreck=wreck, wreckg=wreckg, log=log, drum=drum, flare=flare, glare=glare, horn=horn, shells=shells, lure=lure, hose=hose, dozer=dozer, m1897=m1897, m101=m101, d30=d30, m777=m777, s1917=s1917, ml20=ml20, b4=b4, s7=s7, pzh=pzh, m240fr=m240fr, m240=m240, s4=s4, bm13=bm13, bm21=bm21, m270=m270, il2=il2, ac47=ac47, a10=a10, ju87=ju87, nbw41=nbw41, tos1=tos1, bertha=bertha, karl=karl, gustav=gustav)
HUB=dict(ah1=(14,-39,99,2),ah64=(6,-46,104,4))
def rotor7(g,n,i):
    x,y,r,count=HUB[n]
    for j in range(count):
        a=(j+(i+.22)/4)*math.tau/count
        u,v=math.cos(a),math.sin(a)*.105
        h=g.sub(0,0,math.atan2(v,u),tone=.78 if v<0 else 1)
        end=max(10,r*math.hypot(u,v))
        h.plate([(3,-.88),(end*.8,-1.65),(end,-1.2),(end,.95),(6,1.37)],'blue',bev=.42)
        h.cyl(end*.92,end*.97,1.38,mat='yellow');h.cyl(1,6,1.36,mat='steel')
    g.disc(0,0,4.15,2.84,mat='steel')
    if n=='ah64':
        g.rod([(0,1),(0,-9)],1.76,'steel')
        g.disc(0,-10,10.1,5.26,mat=GREEN,bev=1.43,puff=.64)
        g.plate(rect(-9,-10,9,-8),'olive',bev=.64)
def boom(g,x,y,angle,c):
    h=g.sub(x,y,angle)
    for j in (-1,1):
        h.rod([(0,0),(14*j,0)],1.21,'blue')
        h.cyl(11*j,13*j,1.24,mat='yellow')
    h.ball(0,0,2.32,mat='steel')
def pod70(g,x,y,c):
    h=g.sub(x,y)
    h.cyl(-13,10,4.67,5.21,mat=c);h.cyl(-13,-10,4.89,mat='steel')
    h.disc(10,0,2.34,5.22,mat='steel')
    for v in (-3.2,0,3.2):
        for u in (9.3,10.96):h.disc(u,v,.7,1.13,mat='dark')
def ah1(g,blades=True):
    C=NATO
    g.plate([(-112,-8),(-122,-35),(-114,-36),(-94,-9)],C,bev=1.2,round=1.5,seed=834)
    g.plate([(-113,-15),(-25,-11),(8,-17),(52,-14),(87,-3),(92,3),(79,9),(21,12),(-8,8),(-34,-1),(-112,-9)],C,bev=2.5,round=2.5,puff=.52,seed=835)
    g.plate([(-57,-13),(-40,-19),(-28,-17),(-38,-11)],GREEN,bev=.9)
    g.plate([(-43,-12),(-28,-23),(12,-28),(25,-17),(15,-9)],GREEN,bev=2.6,round=3.5,puff=.64)
    g.cyl(-48,-26,3.28,5,y=-17,mat='steel');g.slots(-25,-12,5,1.26,-16,6,.7)
    g.disc(7,-18,8,5,mat='dark');g.rod([(14,-21),(14,-39)],1.94,'steel')
    g.cyl(9,19,2.4,y=-33,mat='blue')
    pane(g,[(18,-13),(24,-26),(41,-26),(52,-17),(63,-16),(80,-5),(79,1),(40,-6)])
    for P in [[(43,-25),(41,-7)],[(52,-17),(49,-4)],[(66,-14),(63,-2)]]:g.rod(P,1.12,GREEN)
    g.line([(21,-11),(63,-1),(85,2)],(.54,.54,.41),.7)
    g.plate([(-3,-5),(19,-7),(35,1),(25,4),(-17,2)],C,bev=1.3,seed=837)
    g.plate(rect(2,0,15,8),GREEN,bev=1.1);pod70(g,12,8,'olive')
    for x in (2,53):g.rod([(x,10),(x-6,21)],1.24,'steel')
    g.rod([(-21,21),(60,21),(71,17)],1.24,'blue')
    g.ball(74,10,7,5.53,mat=GREEN)
    for y in (10.4,12.1,13.8):g.cyl(77,92,.72,y=y,mat='steel')
    g.plate(rect(88,9,90,15),'blue');g.rod([(91,5),(99,5)],.54,'steel')
    boom(g,-115,-30,.89,GREEN)
    if blades:rotor7(g.sub(14,-39),'ah1',0)
def ah64(g,blades=True):
    C=GREEN
    g.plate([(-109,-13),(-113,-37),(-103,-37),(-88,-11)],C,bev=1.7,round=2.2,seed=839)
    g.plate([(-108,-17),(-28,-14),(-11,-23),(33,-19),(75,-13),(96,-2),(94,8),(72,13),(-18,12),(-52,-3),(-107,-9)],C,bev=3.1,round=2.32,puff=.63,seed=840)
    g.plate([(-118,-17),(-81,-19),(-74,-14),(-104,-11)],NATO,bev=1.5)
    g.rod([(-99,-11),(-106,6)],1.3,'steel');wheel(g,-106,7,3.7,hub=GREEN);boom(g,-107,-29,.7,C);boom(g,-107,-29,2.02,C)
    g.rod([(6,-21),(6,-46)],2.38,'steel');g.cyl(0,12,2.64,y=-38,mat='blue')
    g.plate([(-22,-13),(-12,-33),(13,-33),(25,-15)],NATO,bev=1.5,round=2)
    g.plate([(-49,-16),(-39,-25),(5,-26),(17,-21),(17,-9),(4,-4),(-42,-6)],NATO,bev=2.24,round=3.23,puff=.67,seed=842)
    g.plate([(-52,-20),(-37,-22),(-32,-10),(-48,-11)],'steel',bev=1.2)
    g.disc(11,-16,5.6,8.3,mat='blue');g.slots(-30,-17,6,1.06,-16,11,-.35)
    pane(g,[(19,-14),(22,-32),(42,-32),(53,-22),(66,-21),(85,-6),(57,-6)])
    for P in [[(41,-32),(40,-10)],[(53,-22),(52,-7)],[(67,-20),(65,-7)]]:g.rod(P,1.42,C)
    g.plate([(21,-7),(37,-12),(82,-5),(85,2),(74,9),(26,9)],NATO,bev=1.8,round=2.2,seed=843)
    g.slot(rect(37,-4,49,-1));g.dots([(v,5) for v in range(34,75,7)],.56)
    g.ball(93,4,7,7.9,mat='blue');g.disc(97,2,2.3,3.42,mat='lens');g.glow(98,1,.91,(.34,.76,.78))
    g.ball(83,-6,6,4,mat='steel');g.plate([(-21,-7),(7,-9),(30,1),(17,4),(-37,2)],NATO,bev=1.1)
    for x in (-21,4):g.plate(rect(x-3,0,x+5,9),C)
    pod70(g,9,9,'olive')
    for y in (6,11):rocket(g.sub(-39,y),32,1.95,C)
    g.rod([(33,3),(24,22)],2.12,'steel');wheel(g,24,23,6.84,hub=NATO)
    g.rod([(39,10),(47,18),(52,10)],1.43,'steel');g.cyl(43,58,2.67,y=18,mat='blue')
    g.cyl(56,79,1.35,y=18,mat='steel');g.cyl(77,81,1.86,y=18,mat='blue')
    if blades:rotor7(g.sub(6,-46),'ah64',0)
def ac130(g):
    C=ASH
    g.plate([(-151,-25),(-159,-82),(-138,-82),(-104,-37),(-74,-24)],C,bev=2.4,round=4.1,seed=846)
    g.line([(-148,-74),(-143,-37)],(.11,.15,.15),.95)
    g.plate([(-161,-28),(-106,-33),(-86,-24),(-148,-20)],AIR,bev=1.37,round=2)
    g.plate([(-152,-26),(-98,-31),(84,-33),(105,-29),(120,-16),(138,-11),(144,-2),(132,8),(93,15),(-72,15),(-111,-9)],C,bev=5.73,round=6.4,puff=.82,seed=847)
    g.line([(-132,-20),(-73,10),(53,11),(124,5)],(.46,.49,.45),.8)
    pane(g,[(83,-16),(84,-28),(104,-25),(116,-15)])
    for x in (94,104):g.rod([(x,-26),(x+3,-15)],1.13,AIR)
    g.plate([(121,-15),(140,-10),(146,0),(140,4),(124,4)],'blue',bev=2.32,round=3,puff=.48)
    g.ball(108,11,7,6.95,mat='dark');g.disc(112,12,2,3,mat='lens')
    for x in (-87,-72,-54,51,67):g.disc(x,-8,2.47,mat='lens')
    g.plate([(-64,4),(-47,-1),(4,-2),(32,8),(25,16),(-47,17)],C,bev=2.32,round=2.68,seed=848)
    for x in (-51,-10,18):g.line([(x,4),(x+7,13)],(.12,.15,.17),.71)
    for x,y,r,L in [(-82,-4,4.45,37),(-57,-2,2.68,26),(62,1,1.87,20)]:
        g.plate(rect(x-8,y-6,x+8,y+10),'steel',bev=1.16,round=1.3)
        g.slot(rect(x-6,y-4,x+6,y+8))
        h=g.sub(x,y,.91);h.cyl(0,L,r,r*.72,mat='blue');h.cyl(3,10,r+1,mat='steel');h.cyl(L-4,L,r*.92,mat='steel')
    g.plate([(-46,-29),(-26,-39),(45,-40),(64,-29),(12,-19),(-44,-21)],AIR,bev=1.74,round=2.34,seed=849)
    for i,(x,y) in enumerate([(-17,-34),(4,-26),(29,-19),(50,-12)]):
        h=g.sub(x,y,k=.84+.05*i,tone=.76+i*.08)
        h.cyl(-13,17,6.82,7.82,mat=C,seed=i);h.cyl(16,22,7.32,3,mat='steel')
        h.cyl(-16,-11,5.34,mat='blue');h.slots(-8,1,4,.77,0,6)
        propeller(h,23,0,22,4,.48+.18*i)
    insignia(g,-118,-20,.78);g.rod([(53,-31),(48,-42)],1,'steel')
    g.line([(-149,-79),(47,-42)],(.32,.34,.34),.56,.7)
NEW7=dict(qf45=qf45,bm30=bm30,po2=po2,p47=p47,f4=f4,ah1=ah1,ah64=ah64,ac130=ac130)
ALL.update(NEW7)
ART=Path(__file__).resolve().parents[2]/'art'
def supportUI():
    meta=json.loads((ART/'ui.json').read_text('utf8'))
    for n in NEW7:
        im=job(n)[1]
        for tag,w,h,quality in [('big_',900,560,80),('g_',336,300,84),('b_',420,420,68)]:
            a=im.copy();a.thumbnail((w,h),Image.Resampling.LANCZOS)
            if tag=='b_':
                mask=np.asarray(a.getchannel('A'),float)/255
                l=np.asarray(a.convert('L'),float)*mask
                edge=nd.gaussian_gradient_magnitude(l,.76)*5+nd.gaussian_gradient_magnitude(mask,.7)*370+20*mask
                a=Image.new('RGBA',a.size,(222,238,246,0));a.putalpha(Image.fromarray(np.clip(edge,0,255).astype('uint8')))
            a.save(ART/'ui'/(tag+n+'.webp'),quality=quality,method=6,alpha_quality=88)
            meta['S'][tag+n]=list(a.size)
    (ART/'ui.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':')),'utf8')
def job(n):
    cv = Canvas((-165, -180, 200, 60), S, 2); ALL[n](G(cv, (0, 0))); a = np.asarray(cv.image()); ys, xs = np.nonzero(a[..., 3] > 8); return n, Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
if __name__ == '__main__' and sys.argv[1]=='ui':supportUI()
if __name__ == '__main__' and sys.argv[1] not in ('sheet','ui'):
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); W = sys.argv[2].split(',') if len(sys.argv) > 2 else list(ALL); t = time.time()
    for n,im in map(job,W):im.save(f'{out}/{n}.png')
    print(len(W), round(time.time() - t, 1), '秒')
# 游戏里要用的几张小图拼成一条：python support.py sheet
def sheet():
    import json; U = 2.4; L = dict(il2=172, ju87=172, ac47=236, a10=186, dozer=122, lure=28, hose=34, wreck=150, wreckg=150); ims = {}
    for n,im in map(job,L):w=round(L[n]*U);ims[n]=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    hub={}
    for n,width in dict(qf45=128,bm30=255,po2=135,p47=163,f4=223,ah1=189,ah64=205,ac130=272).items():
        if n in HUB:
            cv=Canvas((-165,-110,162,66),S,2);ALL[n](G(cv,(0,0)),False)
            a=cv.image();box=a.getbbox();im=a.crop(box)
            x,y,r,count=HUB[n];u,v=(x-cv.x0)*S-box[0],(y-cv.y0)*S-box[1]
        else:im=job(n)[1]
        w=round(width*U);h=round(im.height*w/im.width)
        ims[n]=im.resize((w,h),Image.Resampling.LANCZOS)
        if n in HUB:
            # 相对裁边后机身左上角，用图集像素。四帧中心不随桨叶投影变动。
            hub[n]=[round(u*w/im.width,2),round(v*h/im.height,2)]
            for i in range(4):
                a=Canvas((-r-4,-18,r+4,18),S,2)
                rotor7(G(a,(0,0)),n,i)
                ims[n+'_r'+str(i)]=a.image().resize((round(a.W*w/im.width),round(a.H*h/im.height)),Image.Resampling.LANCZOS)
    x=y=h=0;J={};W=0
    for n,i in ims.items():
        if x+i.width>3072 or n.endswith('_r0'):
            y+=h+4;x=h=0
        J[n]=[x,y,i.width,i.height,round(i.width/U,1),round(i.height/U,1)]
        x+=i.width+4;h=max(h,i.height);W=max(W,x)
    o=Image.new('RGBA',(W,y+h))
    for n,i in ims.items():o.paste(i,J[n][:2])
    J['hub']=hub
    o.save(ART/'support.webp',quality=88)
    (ART/'support.json').write_text(json.dumps(J,separators=(',',':')),'utf8')
    print(o.size,hub)

if __name__ == '__main__' and sys.argv[1] == 'sheet': sheet()
