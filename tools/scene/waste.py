"""废土营地的房子（12-26 她要的：“后面城镇换成废土风的营地,毕竟是丧尸末日”）：铁皮棚、集装箱、改装车、帐篷、高脚哨棚、集市、澡堂。
town.py 按坡上的位置一户一户调 hut()。营地分四步长大（STAGE 1～4，她点头的设计稿）：1 几顶帐篷、两辆抛锚的车；2 铁皮棚、灯串；3 集装箱、水塔、风力发电机；4 高脚哨棚、集市、澡堂，坡上住满"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tents import *
from tents import tent as tent_
import scrap as S, tents as TT
QK = (*TT.KEY2,); QQ = {k: Geo() for k in QK}; CUR = [None]; STAGE = int(os.environ.get('STAGE', 4))
class At2: # 跟 At 一样，另外带一份废土零件的
    def __init__(s, G, p, sc=1., az=0.): s.G, s.p, s.M = G, np.asarray(p, float), rot(0, 0, az) * sc
    def __enter__(s): s.t = {k: Geo() for k in s.G}; s.q = CUR[0] = {k: Geo() for k in QK}; return s.t
    def __exit__(s, *a): [s.G[k].merge(v, s.M, s.p) for k, v in s.t.items() if v.n]; [QQ[k].merge(v, s.M, s.p) for k, v in s.q.items() if v.n]
UP, FRONT = (0, 0, 1), fr((1, 0, 0), (0, 0, 1)); hr_ = np.random.default_rng(61); h_ = lambda a, b: a + (b - a) * hr_.random(); one = lambda L: L[int(hr_.integers(len(L)))]
RUST = ['#7a4a34', '#86725f', '#6d5a4a', '#8a5a3c', '#7b5b45']; FADE = ['#5b7078', '#7f8a8c', '#5c6b52', '#8b8578', '#8a7a4a', '#7a3b2c', '#8d908e']; TARP = ['#6b7046', '#8f8562', '#4f6a78', '#7a4a3a', '#7d7a58']
pc = lambda: lin(one(RUST if hr_.random() < .45 else FADE)) * h_(.85, 1.12)
def sheets(g, o, B, w, h, lo=14, hi=30, ov=3.): # 一片墙：大小颜色不一样的铁皮拼的
    x = 0.
    while x < w - 2: q = min(h_(lo, hi), w - x + ov); corr(g['paint'], np.asarray(o) + B[0] * x + B[2] * h_(0, 1.2) + B[1] * h_(-2, .5), B @ rot(0, 0, 0), q, h + h_(-3, 2), pc(), h_(4.4, 6), 1.5, dent=1.4); x += q - ov
def base_(g, X, Y): # 坡上垫起来的底：枕木、轮胎、碎石
    for z in range(-34, 0, 7): plank(g['wood'], (-X - 2, -Y - 1 + h_(-.5, .5), z + 3), (X + 2, -Y - 1, z + 3), 6.4, 5, lin(one(S.WOOD)) * h_(.6, .9), (0, -1, 0), int(hr_.integers(99)), 4); plank(g['wood'], (X + 1, -Y, z + 3), (X + 1, Y, z + 3), 6.4, 5, lin(one(S.WOOD)) * h_(.55, .85), (1, 0, 0), int(hr_.integers(99)), 4)
def lit(g, x, y, z, w=9, h=8, right=False): # 亮着的窗：外头钉两根条
    B = fr((0, 1, 0), UP) if right else FRONT; o = np.array([x, y, z], float); slab(g['win'], o, B, w, h, .6, lin('#ffb255') * h_(.6, 1.05)); [plank(g['wood'], o + B[0] * (-1.5) + B[1] * q + B[2] * 1.2, o + B[0] * (w + 1.5) + B[1] * (q + h_(-1, 1)) + B[2] * 1.2, 1.8, 1, lin('#5b4a38'), B[2], 3, 3) for q in (-.8, h * h_(.4, .6), h + .8)]
def stovep(g, x, y, z, h=16): tb(g['iron'], [(x, y, z - 6), (x, y, z + h)], 1.7, lin('#3f3b37'), 9); tb(g['iron'], [(x, y, z + h + 1), (x, y, z + h + 3.6)], [3.2, .6], lin('#4a4540'), 9)
def awn(g, X, y, z, w, d=16, c=None): # 门前的雨棚
    A, B = np.meshgrid(np.linspace(0, 1, 18), np.linspace(0, 1, 10), indexing='ij'); sheet(g['tent'], X + A * w, y - B * d, z - 5.5 * B - 2.6 * np.sin(A * math.pi) * B + .5 * fbm(A * 5, B * 4, X), lin(c or one(TARP))); [tb(g['wood'], [(X + q * w, y - d, -3), (X + q * w, y - d, z - 5)], 1., lin('#6b543d'), 6) for q in (.03, .97)]
def junk(g, X, Y):
    for _ in range(int(hr_.integers(2, 5))):
        x, y = h_(-X, X + 8), -Y - h_(5, 13); k = hr_.random()
        if k < .4: drumcan(g, (x, y, -2), one(['#3d5a66', '#6e3a2b', '#6b6a66', '#5c6443']), 4.6, 13)
        elif k < .7: tire(g['rub'], (x, y, 1), 6.5, 4.4)
        else: crate(g, (x, y, -1), (12, 9, 7), h_(-.4, .4), one(['#6c6443', '#7a6248', '#5c6443']))
def shed(g, w, d, h, two=False): # 铁皮棚屋
    X, Y = w / 2, d / 2; rise = h_(9, 15); sheets(g, (-X, -Y, -2), FRONT, w, h + 2); sheets(g, (X, -Y, -2), fr((0, 1, 0), UP), d, h + rise * .6, 16, 26); sheets(g, (-X, Y, -2), fr((0, -1, 0), UP), d, h + 4, 16, 26)
    L = math.hypot(d + 11, rise); x = -X - 5
    while x < X + 3: q = min(h_(18, 30), X + 7 - x); corr(g['paint'], (x, -Y - 7 + h_(-1.5, 1.5), h + h_(0, 1)), fr((1, 0, 0), (0, d + 11, rise)), q + 3, L, pc(), h_(4.6, 6), 1.6, dent=1.4); x += q
    for _ in range(int(hr_.integers(1, 4))): u = h_(.15, .8); tire(g['rub'], (h_(-X + 6, X - 6), -Y - 7 + u * (d + 11), h + rise * u + 3.4), 6.6, 4.6, fr((1, 0, 0), (0, d, rise)).T)
    dx = h_(-X + 5, X - 18); slab(g['wood'], (dx, -Y - .8, -1), FRONT, 12, 23, 1.2, lin('#2a2119')); A, B = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 1, 9), indexing='ij'); sheet(g['cloth'], dx + 1 + A * 6.4, -Y - 2.6 + np.sin(A * 9) * .8, 22 - 21 * B, lin(one(TARP))); lx = dx + 17 if dx < 0 else dx - 14; lit(g, lx, -Y - 1.4, h * .42); stovep(g, h_(-X + 8, X - 8), Y * .3, h + rise * .8, h_(12, 20)); hr_.random() < .55 and awn(g, dx - 7, -Y - 1, h - 3, h_(26, 36))
def boxes(g, w, d, h): # 集装箱：一层或两层，开了窗，搭着梯子
    L, W = min(w, 78), 34; c1, c2 = one(FADE), one(['#7a3b2c', '#3d5a66', '#8a7340', '#4f6448']); container(g, (0, 0, 0), L, W, 31, c1, math.pi / 2); lit(g, h_(-L / 2 + 8, 0), -W / 2 - .8, 13); slab(g['wood'], (L / 2 - 22, -W / 2 - .6, 0), FRONT, 12, 24, 1, lin('#241d17'))
    if h > 40: o = h_(-9, 9); container(g, (o, 2, 31.4), L * .8, W, 29, c2, math.pi / 2); lit(g, o - L * .3, 2 - W / 2 - .8, 44, 11); lit(g, o + L * .1, 2 - W / 2 - .8, 44, 8); [tb(g['iron'], [(o - L * .42 - 6 + q, -W / 2 - 3, 0), (o - L * .42 - 6 + q, -W / 2 - 1, 36)], .7, lin('#8a7340'), 6) for q in (0, 6)]; [tb(g['iron'], [(o - L * .42 - 6, -W / 2 - 3 + z * .05, z), (o - L * .42, -W / 2 - 3 + z * .05, z)], .5, lin('#8a7340'), 5) for z in range(4, 36, 5)]; stovep(g, o + 12, 6, 61); awn(g, o - 16, 2 - W / 2, 58, 34, 11)
    else: awn(g, L / 2 - 34, -W / 2, 29, 36, 17); stovep(g, -L * .3, 4, 31, 14); [bag(g['bag'], (x, -W / 2 + 5, 34.5), math.pi / 2) for x in np.arange(-L / 2 + 8, L / 2 - 4, 17)]
def bus(g, w, d, h): # 改装的面包车、巴士：垫着砖，车顶加了一层铁皮
    car(g, (0, 0, 5), 0, one(['#8a7340', '#5b7078', '#7a3b2c', '#6b6a66']), van=True, sc=w / 86 * 1.02); k = w / 86; z = 5 + 40 * k; corr(g['paint'], (-w * .46, -14, z), fr((1, 0, 0), (0, 30, 4)), w * .72, 32, pc(), 5, 1.6); [bag(g['bag'], (x, -13, z + 3), math.pi / 2, .8) for x in np.arange(-w * .42, w * .24, 14)]; awn(g, -w * .4, -15 * k, 34, w * .7, 20); lit(g, -w * .34, -18 * k, 24, 10, 7); lit(g, w * .02, -18 * k, 24, 10, 7); stovep(g, w * .12, 5, z + 4, 12)
def tents(g, w, d, h): L = min(w, 74); tent_(g, (0, -d / 2, 0), L, d, 21, 39, lin(one(['#6b7046', '#8f8562', '#5f6647', '#7d7a58'])), (-L * .1 - 11, -L * .1 + 11), 2); stovep(g, L * .3, 2, 34, 10)
def stilt(g, w, d, h): # 高脚哨棚：架在柱子上，底下堆东西
    X, Y = 24, 17; H = 34; [tb(g['wood'], [(a * X, b * Y, -30), (a * X * .94, b * Y * .94, H)], 2.4, lin('#6b543d'), 8) for a in (-1, 1) for b in (-1, 1)]; [tb(g['wood'], [(-X, -Y, a), (X, -Y, b)], 1.3, lin('#75695a'), 6) for a, b in ((2, H - 2), (H - 2, 2))]; [plank(g['wood'], (-X - 6, y, H + 1), (X + 6, y, H + 1), 6.6, 2.4, lin(one(S.WOOD)), UP, int(y) + 40, 4) for y in np.arange(-Y - 6, Y + 6, 6.8)]
    q = {k: Geo() for k in g}; shed(q, 40, 26, 22); [g[k].merge(v, np.eye(3), (2, 3, H + 2)) for k, v in q.items() if v.n]; [bag(g['bag'], (x, -Y - 3, H + 6 + z * 6.4), math.pi / 2, .8) for z in range(2) for x in np.arange(-X, X + 2, 14) + z * 5]; tb(g['iron'], [(-X - 2, Y, H), (-X - 2, Y, H + 66)], .8, lin('#4a4743'), 6); [tb(g['iron'], [(-X - 2 - q, Y, z), (-X - 2 + q, Y, z)], .5, lin('#4a4743'), 5) for q, z in ((7, H + 62), (5, H + 56), (3.4, H + 51))]
def market(g, w, d, h): # 集市：三个摊子，支着花花绿绿的篷布，摆着罐头、旧货、菜
    base_(g, 40, 18)
    for k, x in enumerate((-30, 0, 30)):
        c = ['#7a4a3a', '#4f6a78', '#8f8562'][k]; [tb(g['wood'], [(x + a * 13, y, -2), (x + a * 13, y, H)], 1.1, lin('#6b543d'), 6) for a in (-1, 1) for y, H in ((-18, 31), (8, 40))]
        A, B = np.meshgrid(np.linspace(0, 1, 26), np.linspace(0, 1, 16), indexing='ij'); C = np.where((np.floor(A * 6) % 2 == 0)[..., None], lin(c), lin('#a59a80')); sheet(g['tent'], x - 16 + A * 32, -22 + 33 * B, 30 + 10.5 * B - 3 * np.sin(A * math.pi) * np.sin(B * math.pi) + .5 * fbm(A * 5, B * 4, k), C)
        plank(g['wood'], (x - 13, -11, 12), (x + 13, -11, 12), 13, 2, lin(one(S.WOOD)), UP, k, 4); [plank(g['wood'], (x + a * 11, -11, -2), (x + a * 11, -11, 11), 2.4, 2.4, lin('#6b543d'), (1, 0, 0)) for a in (-1, 1)]
        for q in np.arange(-11, 12, 4.4): r = h_(1.4, 2.4); tb(g['paint'], [(x + q, -11 + h_(-4, 4), 13), (x + q, -11, 13 + h_(3, 6)), (x + q, -11, 17.4), (x + q, -11, 17.6)], [r, r, r * .9, .3], lin(one(['#c0762c', '#7a3b2c', '#8b8578', '#4f6448', '#b8b09a'])), 10)
        crate(g, (x + h_(-8, 8), -22, 0), (13, 10, 8), h_(-.3, .3), one(['#6c6443', '#7a6248', '#5c6443'])); V, F = stone((3.4, 3.4, 4.4), 1., 4, 0); g['win'].add(V + (x, -14, 26), F, lin('#ffc06a') * 1.8)
def bath(g, w, d, h): # 澡堂：铁皮屋顶上架着水箱，旁边一根大烟囱，门口晾着毛巾
    base_(g, 36, 19); shed(g, 72, 38, 34); [tb(g['iron'], [(a * 12 - 14, b * 7 + 4, 34), (a * 12 - 14, b * 7 + 4, 58)], 1.1, lin('#5d5a54'), 6) for a in (-1, 1) for b in (-1, 1)]; tb(g['paint'], [(-14, 4, 57), (-14, 4, 58), (-14, 4, 80), (-14, 4, 82), (-14, 4, 83)], [15, 16, 16, 13, 4], lin('#5b7078'), 24); tb(g['iron'], [(2, 4, 66), (10, 2, 60), (12, 0, 40)], 1.2, lin('#8a7340'), 7)
    tb(g['iron'], [(24, 12, 20), (24, 12, 92)], 3.6, lin('#4a4540'), 12); tb(g['iron'], [(24, 12, 94), (24, 12, 98)], [6.2, 1.], lin('#4a4540'), 12); s = np.linspace(0, 1, 8); tb(g['rope'], np.c_[-34 + 40 * s, np.full(8, -27.), 28 - 10 * s * (1 - s)], .35, lin('#b8a988'), 4); [tb(g['wood'], [(x, -27, -2), (x, -27, 30)], 1.1, lin('#6b543d'), 6) for x in (-34, 6)]
    for u, c in ((.1, '#a7a08c'), (.32, '#8b95a0'), (.55, '#a8746a'), (.76, '#a7a08c')): A, B = np.meshgrid(np.linspace(0, 1, 6), np.linspace(0, 1, 8), indexing='ij'); sheet(g['cloth'], -34 + 40 * u + A * 6, -27 + np.sin(A * 5 + u) * .8 * B, 27 - 10 * u * (1 - u) - B * 13, lin(c))
def camp(g): # 头一步还没房子的时候，坡上生的火
    [(lambda V, F: g['conc'].add(V + (9 * math.cos(a), 7 * math.sin(a), 1.4), F, lin('#77736a') * h_(.8, 1.1)))(*stone((h_(4, 6), h_(4, 5), 4), .9, 4, .14, k)) for k, a in enumerate(np.arange(0, 6.2, .7))]; [tb(g['wood'], [(6 * math.cos(a), 5 * math.sin(a), 1), (-1.6 * math.cos(a), -1.3 * math.sin(a), 7)], 1.5, lin('#2a211a'), 7) for a in (.3, 1.5, 2.8, 4.1, 5.3)]; V, F = stone((7, 6, 6), 1., 4, .3); g['win'].add(V + (0, 0, 4), F, lin('#ff8a3a') * 1.5); [tb(g['wood'], [(x - 9, y, 3), (x + 9, y + 2, 3)], 3.6, lin('#6d5843'), 12) for x, y in ((-20, 4), (20, 6), (0, 17))]
KIND = [shed, boxes, shed, tents, shed, bus, boxes, stilt, shed, tents]; FROM = {shed: 2, boxes: 3, bus: 1, tents: 1, stilt: 4}
# 头一步坡上只有这几户；第四步把几处换成集市、澡堂。号是 town.py 里第几户，看小样挑的
FIRST, SPECIAL, FIRES = {6, 11, 13, 16, 23, 31, 38, 443, 431}, {8: market, 26: bath}, ((-352, -70), (-395, 178))
def hut(w=66, d=38, h=36, sd=0):
    """摆一户。用自己的随机数：哪一步少几户，别处的位置都不跟着变"""
    global hr_; k = (sd * 7 + sd // 5) % len(KIND); f = KIND[k]; n = FROM[f]; g = CUR[0]
    if sd in SPECIAL and STAGE >= 4: f, n = SPECIAL[sd], 4
    elif n == 1 and sd not in FIRST: n = 2 + (sd % 3 > 0)
    elif n == 2 and sd % 5 == 3 or sd >= 300 and n < 4 and sd % 3 == 0: n = min(4, n + 1)
    if STAGE < n: return
    a, b = S.rng, TT.rng; S.rng = TT.rng = np.random.default_rng(sd * 17 + 5); hr_ = np.random.default_rng(sd * 31 + 61); w, d = min(w, 80), min(d, 40)
    if f in (shed, boxes, bus): base_(g, w / 2 - 1, d / 2)
    f(g, w, d, h); junk(g, w / 2, d / 2); S.rng, TT.rng = a, b
