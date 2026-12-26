"""12-26 她要的“中排可以新加为防空炮和防空机枪的区别”：防空机枪。画法跟 arms3.py 一样，原点是转轴，XX_b 是不转的架子。
python arms4.py 出图   出一张大图自己看"""
from arms3 import *
import arms, arms3
AAY.update(lewis2=-50, max4m=-48, t93=-44, qjg02=-48, zpu2=-44, vz53=-46, zpu4=-48)
PEA = ((.300, .335, .240), .26, 8, (.46, .43, .35), .55, 0)          # 日军枪架那种发黄的绿
feet = lambda g, X, mat, y=-6: [(g.sub(0, 0, tone=t).rod([(0, y), (x * .6, y + 2), (x, -2)], [3.2, 2.7, 2.1], mat), g.sub(0, 0, tone=t).plate(rect(x - 5, -2.4, x + 5, .4), mat, bev=.8, round=.8)) for x, t in X]
def drum(g, x, y, r, mat, seed=0): g.disc(x, y, r, mat=mat, bev=r * .2, wear=1.3, seed=seed); g.disc(x, y, r * .66, mat=mat, bev=.8); g.disc(x, y, r * .2, mat='steel', bev=.4); [g.line([(x + r * .3 * math.cos(q), y + r * .3 * math.sin(q)), (x + r * .6 * math.cos(q), y + r * .6 * math.sin(q))], (.10, .11, .09), .5, .7) for q in np.arange(.3, 6.28, 1.0472)]
def seat(g, x, y, mat='poly', back=1): g.plate([(x - 10, y), (x + 10, y), (x + 10, y + 4), (x - 10, y + 3.4)], mat, bev=1., round=1.2); back and g.plate([(x - 14, y - 15), (x - 10, y - 15), (x - 8, y + 3), (x - 12, y + 3)], mat, bev=.8, round=1.)

# ---------- 双联刘易斯：飞机后座上拆下来的枪架，钉在一根立柱上 ----------
def lewis2_b(g):
    feet(g, ((30, .7), (-30, .8), (22, 1.), (-20, 1.)), 'steel', -10); h = g.sub(0, 0, -1.5708); h.cyl(4, 44, 4.2, 3.4, mat='steel', wear=1.2, seed=301); h.cyl(3, 8, 7, 6, mat='steel'); h.cyl(40, 45, 5.2, mat='blue')
    g.plate([(-10, -50), (10, -50), (8, -42), (-8, -42)], 'blue', bev=1., round=1.); g.rod([(-3, -28), (-16, -18)], 1.4, 'steel'); g.plate(rect(16, -13, 38, 0), 'birch', bev=.9, round=.6, seed=302); g.disc(27, -14.4, 10.6, 2.8, mat='steel', bev=.6); g.disc(27, -17, 10.6, 2.8, mat='steel', bev=.6)
def lew(h, seed): # 一挺：粗散热筒，双层弹盘
    h.cyl(46, 54, 1.4, mat='blue'); h.cyl(8, 47, 4.3, 4.2, mat='blue', wear=1.1, seed=seed); h.cyl(46, 50, 3.2, 2.4, mat='dark'); [h.cyl(x - .8, x + .8, 4.7, mat='blue') for x in (10, 32, 46)]; h.line([(12, -2), (44, -1.8)], (.40, .41, .42), .3, .4)
    h.plate([(-22, -4), (9, -4.4), (9, 4), (-20, 3.6)], 'blue', bev=1., round=.8, wear=1.3, seed=seed + 1); h.plate([(-9, -12), (15, -12), (15, -7), (11, -4), (-6, -4), (-9, -7)], 'blue', bev=1., round=1.4); h.slots(-7, 13.4, 11, .7, -8, 4.6, col=(.03, .03, .035), al=.8); h.disc(3, -12.6, 12.6, 3.8, mat='steel', bev=.7); [h.line([(3 + 5 * math.cos(q), -12.6 + 1.5 * math.sin(q)), (3 + 11.4 * math.cos(q), -12.6 + 3.3 * math.sin(q))], (.13, .13, .14), .5, .8) for q in np.arange(0, 6.28, .4488)]; h.cyl(1.6, 4.4, 1.1, y=-15.6, mat='steel')
@gun
def lewis2(g): # 两挺并着，后头一副合在一起的握把，中间一根环形瞄具
    lew(g.sub(3, -8, tone=.68), 311); lew(g.sub(0, 0), 314); g.plate([(-6, 3), (8, 3), (6, 9), (-4, 9)], 'steel', bev=.9, round=.8)
    g.rod([(-20, -5), (-27, -5.6), (-29, -1), (-27, 4), (-20, 3)], [1., 1.3, 1.7, 1.3, 1.], 'walnut'); g.rod([(26, -5), (26, -16)], .8, 'blue'); ring(g, 26, -21, 5.6)

# ---------- 四联马克沁 M1931 ----------
def max4m_b(g):
    feet(g, ((40, .7), (-40, .75), (30, 1.), (-30, 1.)), GREEN, -8); h = g.sub(0, 0, -1.5708); h.cyl(4, 12, 16, 13, mat=GREEN, wear=1.2, seed=321); h.cyl(12, 40, 6.4, 5.4, mat=GREEN, wear=1.2, seed=322); g.plate([(-14, -46), (14, -46), (10, -35), (-10, -35)], GREEN, bev=1.2, round=1.)
    g.plate(rect(-16, -31, 22, -13), GREEN, bev=1.1, round=.8, wear=1.3, seed=323); g.plate(rect(-17, -32.4, 23, -28), GREEN, bev=.8, round=.6); g.line([(-11, -21), (9, -21)], (.66, .60, .30), .9, .8); g.rod([(17, -13), (25, -6), (33, -7)], 1.2, 'rubber')
@gun
def max4m(g): # 四挺水冷的并成一排，枪口一条横档，弹链各进各的
    for i, (y, t) in enumerate(((-13, .56), (-8, .68), (-3, .82), (2.4, 1.))):
        h = g.sub(5 - i * 1.6, y, tone=t); h.cyl(50, 60, 1.6, mat='steel'); h.cyl(59, 62.4, 2.5, 3., mat='blue'); h.cyl(8, 52, 4.6, mat=GREEN, wear=1.1, seed=331 + i); [h.cyl(x, x + 1.6, 5., mat=GREEN) for x in (8, 50)]; h.plate([(-24, -4.4), (9, -4.8), (9, 3.6), (-24, 3.4)], 'blue', bev=1., round=.7, wear=1.3, seed=336 + i)
    for x in (14, 44): g.plate([(x - 1, -18.4), (x + 6, -18.4), (x + 2, 8), (x - 4, 8)], 'dark', bev=.8, round=.7)
    h = g.sub(-1, 0); h.belt([(-3, -1), (-6, 6), (-6, 13), (-3, 21)], 11, 6.6, 1.5); h.dots([(-20, 0), (-9, .4), (5, 0)], .7); g.rod([(8, 7), (4, 14), (6, 24)], 1.2, 'rubber'); g.rod([(-24, -12), (-31, -13), (-33, -4), (-31, 5), (-24, 4)], [1.1, 1.5, 1.8, 1.5, 1.1], 'walnut'); g.rod([(20, -17), (20, -27)], .9, 'blue'); ring(g, 20, -33, 6.6, .6)

# ---------- 九三式双联 13.2 毫米 ----------
def t93_b(g):
    feet(g, ((44, .72), (-52, .8), (34, 1.)), PEA, -8); g.rod([(0, -8), (-30, -6), (-60, -3)], [3.2, 2.8, 2.2], PEA); h = g.sub(0, 0, -1.5708); h.cyl(5, 13, 15, 12, mat=PEA, wear=1.2, seed=341); g.plate([(-11, -42), (8, -44), (12, -13), (-14, -13)], PEA, bev=1.3, round=1.1, wear=1.2, seed=342); g.rod([(-10, -34), (-26, -36)], 1.8, PEA); ring(g, -27, -36, 6.2, .9); g.plate(rect(-60, -19, -40, -15), 'walnut', bev=1., round=1.2, seed=343); g.plate([(-64, -33), (-60, -33), (-58, -16), (-62, -16)], 'walnut', bev=.8, round=1.); g.rod([(-50, -15), (-46, -8), (-14, -10)], 1.9, PEA)
@gun
def t93(g): # 哈奇开斯：散热片一圈圈，弯弹匣插在顶上
    for y, x0, t in ((-7, 3, .66), (1, 0, 1.)):
        h = g.sub(x0, y, tone=t); h.cyl(12, 78, 1.9, 1.6, mat='blue'); [h.cyl(x, x + .8, 3.5 - .016 * x, mat='blue', under=.25, wear=1.2) for x in np.arange(14, 48, 1.9)]; h.cyl(76, 84, 2., 3.8, mat='blue'); h.cyl(12, 44, 1.2, y=4.6, mat='steel'); h.plate([(-26, -4.6), (13, -5), (13, 4.6), (-26, 4.2)], 'blue', bev=1.1, round=.8, wear=1.4, seed=int(350 + y)); h.dots([(-22, 0), (-10, 0), (9, 0)], .8)
        h.plate([(-6, -4.6), (5, -4.8), (6.4, -14), (4.6, -25), (-5.6, -23.6), (-4.4, -13)], 'blue', bev=1., round=1., wear=1.4, seed=int(360 + y)); [h.line([(-3.4 + i * 3, -7), (-3 + i * 3, -14), (-3.6 + i * 3, -22)], (.40, .41, .42), .35, .5) for i in range(3)]
    g.plate([(15, -13), (18, -13), (18, 7), (15, 7)], PEA, bev=.8, round=.6); g.rod([(-26, 0), (-32, 1)], 1.3, 'steel'); g.rod([(19, -10), (20, -20)], .8, 'steel'); ring(g, 21, -26, 6.4, .6)

# ---------- 02 式 14.5 毫米 ----------
def qjg02_b(g):
    for x, t in ((42, .62), (-44, 1.), (40, 1.)): g.sub(0, 0, tone=t).rod([(0, -34), (x * .55, -18), (x, -1.4)], [2.6, 2.2, 1.8], 'dark'); g.sub(0, 0, tone=t).plate(rect(x - 5, -2.4, x + 5, .4), 'dark', bev=.8, round=.8)
    h = g.sub(0, 0, -1.5708); h.cyl(28, 44, 5.6, 4.6, mat='dark', wear=1.2, seed=371); g.plate([(-10, -48), (10, -48), (8, -40), (-8, -40)], 'dark', bev=1., round=1.); g.plate(rect(-16, -30, 8, -13), 'tan', bev=1., round=.9, seed=372); g.plate(rect(-17, -31.4, 9, -27), 'tan', bev=.8, round=.8); g.line([(-11, -21), (3, -21)], (.20, .16, .10), .8, .8)
@gun
def qjg02(g): # 一根细长管子，枪口长长的锥形消焰器，光学瞄具架得高
    g.cyl(10, 84, 2.3, 1.8, y=-2, mat='blue'); g.cyl(8, 26, 3.6, 3., y=-2, mat='dark'); g.cyl(82, 96, 2.4, 4., y=-2, mat='dark'); g.slots(85, 93, 4, 1.1, -2, 4.4); g.cyl(12, 42, 1.4, y=3, mat='steel'); g.plate([(-28, -7.6), (9, -8), (11, -5), (11, 5), (-28, 4.4)], 'dark', bev=1.1, round=.8, wear=1.4, seed=373); g.plate([(-20, -10.6), (2, -10.8), (6, -8), (-22, -8)], 'poly', bev=.9, round=.9)
    g.slot(rect(-8, -6, 5, -3.8)); g.belt([(-2, -5), (-3, 2), (-5, 9), (-6, 17)], 8, 10.4, 1.5); g.rod([(-28, -6), (-36, -6.6), (-37, -1.4), (-36, 3.4), (-28, 2.6)], [1.1, 1.5, 1.7, 1.5, 1.1], 'poly'); g.cyl(-12, 8, 2.6, y=-18, mat='dark'); g.cyl(7, 13, 2.6, 3.6, y=-18, mat='dark'); g.cyl(-17, -11, 3.2, 2.6, y=-18, mat='rubber'); g.plate(rect(-6, -16, 2, -10.4), 'dark', bev=.6); g.dots([(-25, -4), (-14, -4), (-25, 2), (7, 2)], .75)

# ---------- ZPU ----------
def kp(h, seed): # 一挺 KPV：带圆孔的散热筒，锥形消焰器
    h.cyl(56, 80, 2., 1.8, mat='blue'); h.cyl(78, 87, 2.2, 4., mat='blue', wear=1.2); h.cyl(14, 60, 3.9, 3.5, mat='blue', wear=1.2, seed=seed); [h.slot([(x + 1.05 * math.cos(q), dy + .8 * math.sin(q)) for q in np.linspace(0, 6.28, 12)]) for x in np.arange(18, 58, 4.4) for dy in (-1.6, 1.4)]; h.cyl(13, 17, 4.7, mat='steel', wear=.6); h.plate(rect(-28, -4.8, 14, 4.8), 'blue', bev=1.1, round=.8, wear=1.3, seed=seed + 1); h.dots([(-24, 0), (-10, 0), (10, 0)], .85)
def abox(g, x0, y0, x1, y1, mat, seed): g.plate(rect(x0, y0, x1, y1), mat, bev=1.3, round=1.1, wear=1.4, seed=seed); g.plate(rect(x0 - 1, y0 - 1.4, x1 + 1, y0 + 3), mat, bev=.8, round=.7); m = (y0 + y1) / 2 + 1; g.line([(x0 + 4, m), (x1 - 6, m)], (.66, .62, .34), .9, .75)
def zpu2_b(g):
    feet(g, ((46, .72), (-56, .8), (38, 1.)), GREEN, -8); wheel(g, 26, -18, 11, hub=GREEN, tone=.62); g.rod([(0, -8), (-34, -6), (-58, -3)], [3.4, 2.9, 2.3], GREEN); h = g.sub(0, 0, -1.5708); h.cyl(5, 13, 16, 13, mat=GREEN, wear=1.2, seed=381); g.plate([(-12, -42), (9, -44), (13, -13), (-16, -13)], GREEN, bev=1.3, round=1.1, wear=1.3, seed=382); wheel(g, -10, -15.6, 11.6, hub=GREEN); g.rod([(-9, -34), (-27, -34)], 1.7, GREEN); ring(g, -28, -34, 6.2, .9); seat(g, -48, -20); g.rod([(-48, -16), (-44, -8), (-14, -10)], 1.9, GREEN)
@gun
def zpu2(g): # 两根，外侧各一个弹箱
    kp(g.sub(3, -8, tone=.68), 385); kp(g.sub(0, 3), 388); abox(g, -20, 7, 10, 25, GREEN, 391); g.belt([(-4, 2), (-5, 5), (-5, 9)], 4, 10.4, 1.57); g.plate([(-6, -20), (6, -20), (8, -11), (-8, -11)], GREEN, bev=1., round=.8); g.rod([(13, -12), (15, -20)], 1.4, 'steel'); ring(g, 16, -26, 6.4, .6)
def zpu4_b(g): # 四轮车，架放下来，轮子离地
    for x in (60, -62): g.rod([(0, -10), (x * .6, -9), (x, -5)], [4., 3.4, 2.8], GREEN); g.plate(rect(x - 6, -2.8, x + 6, .4), GREEN, bev=.9, round=.9); g.rod([(x, -15), (x, -2)], 1.6, 'steel')
    wheel(g, 40, -13, 11, hub=GREEN, tone=.6); wheel(g, -34, -13, 11, hub=GREEN, tone=.6); h = g.sub(0, 0, -1.5708); h.cyl(7, 15, 20, 17, mat=GREEN, wear=1.2, seed=401); wheel(g, 32, -12, 11.6, hub=GREEN); wheel(g, -42, -12, 11.6, hub=GREEN); g.plate([(-16, -48), (10, -50), (16, -40), (18, -15), (-20, -15)], GREEN, bev=1.6, round=1.4, wear=1.3, seed=402); g.rod([(-12, -36), (-28, -35)], 1.9, GREEN); ring(g, -28, -35, 6.6, .9); seat(g, -50, -23); g.rod([(-50, -19), (-46, -12), (-18, -13)], 2., GREEN)
@gun
def zpu4(g): # 上两根下两根，外侧两只大弹箱
    for i, (x, y, t) in enumerate(((4, -19, .6), (4, 5, .6), (0, -11, 1.), (0, 13, 1.))): kp(g.sub(x, y, tone=t), 405 + i * 3)
    g.plate([(12, -26), (17, -27), (20, -10), (20, 8), (17, 23), (12, 22)], GREEN, bev=1.1, round=.8, wear=1.3, seed=419); abox(g, -24, -8, 7, 8, GREEN, 420); g.belt([(-8, -9), (-9, -7)], 2, 10.4, 1.57); g.plate(rect(-7, -31, 7, -22), 'dark', bev=1., round=1.); g.rod([(12, -26), (13, -32)], 1.4, 'steel'); ring(g, 14, -38, 6.6, .7)

# ---------- 捷克 M53 四联 ----------
def vz53_b(g):
    feet(g, ((52, .7), (-58, .8), (44, 1.)), OLIVE, -9); wheel(g, 28, -19, 12, hub=OLIVE, tone=.62); g.rod([(0, -9), (-34, -7), (-60, -3)], [3.6, 3., 2.4], OLIVE); h = g.sub(0, 0, -1.5708); h.cyl(5, 14, 18, 15, mat=OLIVE, wear=1.2, seed=431); g.plate([(-14, -46), (10, -48), (15, -14), (-18, -14)], OLIVE, bev=1.4, round=1.2, wear=1.3, seed=432); wheel(g, -12, -17, 12.6, hub=OLIVE); g.rod([(-10, -36), (-28, -36)], 1.8, OLIVE); ring(g, -29, -36, 6.4, .9); seat(g, -50, -21); g.rod([(-50, -17), (-46, -9), (-16, -11)], 2., OLIVE)
def dk(h, seed): # 一挺德什卡：散热片，扁制退器
    h.cyl(10, 72, 1.9, 1.6, mat='blue'); [h.cyl(x, x + .8, 3.3 - .02 * x, mat='blue', under=.25, wear=1.2) for x in np.arange(14, 50, 2.)]; h.plate([(70, -1.8), (73, -4.6), (80, -5), (82, -3), (82, 3), (80, 5), (73, 4.6), (70, 1.8)], 'blue', bev=1.1, round=.7, wear=1.4, seed=seed); h.slots(74.4, 78.4, 2, 1.2, 0, 7.4); h.plate(rect(-26, -4.4, 12, 4.4), 'blue', bev=1.1, round=.8, wear=1.4, seed=seed + 1); h.dots([(-22, 0), (8, 0)], .8)
@gun
def vz53(g): # 四挺德什卡，每挺边上一个圆弹鼓
    for i, (x, y, t) in enumerate(((4, -18, .6), (4, 6, .6), (0, -11, 1.), (0, 13, 1.))): dk(g.sub(x, y, tone=t), 435 + i * 3)
    g.plate([(12, -25), (16, -26), (19, -9), (19, 9), (16, 24), (12, 23)], OLIVE, bev=1.1, round=.8, wear=1.3, seed=447); drum(g, -6, -13, 10.6, OLIVE, 448); drum(g, -8, 14, 10.6, OLIVE, 449); g.rod([(10, -25), (12, -32)], 1.3, 'steel'); ring(g, 13, -38, 6.4, .6)
if __name__ == '__main__':
    import sys; from PIL import Image; N = ('lewis2', 'max4m', 't93', 'qjg02', 'zpu2', 'vz53', 'zpu4'); S = 4; o = Image.new('RGB', (4 * 760, 2 * 520), (150, 138, 118))
    for i, n in enumerate(N): cv = Canvas((-80, -100, 110, 30), S, 2); globals()[n + '_b'](G(cv, (0, 0))); GUNS[n](G(cv, (0, AAY[n]), -.2)); im = cv.image(); o.paste(im, (i % 4 * 760, i // 4 * 520), im)
    o.save(sys.argv[1], quality=90)
