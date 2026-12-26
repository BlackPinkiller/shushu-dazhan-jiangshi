"""盖房子那一套（12-26 她要的：“做一个脚手架类的素材, 用来堆在还没造好的建筑上”；“营地建筑应该加等级的”）：脚手架分大小两号，后半片、前半片各一张，房子夹在中间；再加鼠窝、工坊往上升的几级。
T=1.6 bash run.sh site.py [scL1b,beds2] 出小样；成品不写 T。渲完 python compile.py site 切成 art/site.webp。原点是占地前沿正中的地面，跟 life.py 一样"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tents import *
import tents as TT, waste as WS
TEST = float(os.environ.get('T', 0)); K = TEST or 2.4; BOX = (-170, -70, 230, 215); A_ = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
LOG = ['#8d7350', '#7c6446', '#9a815c', '#84694a']; RAW_ = ['#b3966a', '#a88a5e', '#bd9f74', '#9d8159']       # 新锯的木头，比旧房子亮一点
lg = lambda P=LOG: pick(P, .12)
def post(G, x, y, h): tb(G['wood'], [(x + R(-.6, .6), y, -4), (x + R(-.8, .8), y + R(-.6, .6), h * .5), (x + R(-1, 1), y + R(-.6, .6), h)], [2.1, 1.9, 1.6], lg(), 8)
def rail(G, a, b, r=1.35): a, b = np.asarray(a, float), np.asarray(b, float); d = (b - a) / np.linalg.norm(b - a); tb(G['wood'], [a - d * 5, b + d * 5], r, lg(), 7)
def lash(G, x, y, z): [tb(G['rope'], [(x + 2.7 * math.cos(t), y + 2.7 * math.sin(t), z + q) for t in np.linspace(0, 6.4, 9)], .5, lin('#c0ad84'), 5) for q in (-1.1, 0, 1.1)]
def deck(G, x0, x1, y0, y1, z, miss=()): # 跳板：一块一块搭上去，长短不齐
    n = max(2, int((y1 - y0) / 7))
    for i in range(n):
        if i in miss: continue
        y = y0 + (i + .5) * (y1 - y0) / n; plank(G['wood'], (x0 - R(2, 8), y, z + R(-.2, .3)), (x1 + R(2, 8), y + R(-.6, .6), z + R(-.2, .3)), 6.4, 1.7, lg(RAW_), (0, 0, 1), int(rng.integers(999)), 6)
def ladder(G, x, y, z0, z1, lean=8): [tb(G['wood'], [(x + e * 4.4, y - lean, z0 - 2), (x + e * 4.1, y, z1 + 7)], 1.05, lg(), 6) for e in (-1, 1)]; [tb(G['wood'], [(x - 5.6, y - lean * (1 - q), z0 + (z1 - z0) * q), (x + 5.6, y - lean * (1 - q), z0 + (z1 - z0) * q)], .8, lg(RAW_), 5) for q in np.linspace(.08, .96, 7)]
def tarp(G, x0, x1, y, z, h, c, sd=0): A, B = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 1, 22), indexing='ij'); sheet(G['tent'], x0 + A * (x1 - x0), y - 1.6 * np.sin(A * 14 + sd) * (.3 + B) - 2.4 * B * np.sin(A * 3 + sd), z - h * B * (1 - .10 * np.sin(A * 7 + sd)) - 2.2 * np.abs(np.sin(A * math.pi * 4)) * (1 - B), c); [tb(G['rope'], [(x0 + q * (x1 - x0), y, z - .4), (x0 + q * (x1 - x0), y + 1.4, z + 2.6)], .4, lin('#c0ad84'), 4) for q in (0, .25, .5, .75, 1)]
def pail(G, x, y, z, c='#6f6b64'): tb(G['paint'], [(x, y, z), (x, y, z + .4), (x, y, z + 5.6), (x, y, z + 5.7), (x, y, z + 3.6)], [2.2, 2.4, 3.1, 2.7, 2.4], lin(c), 14); tb(G['iron'], [(x - 3, y, z + 5.4), (x - 1.6, y, z + 8.6), (x + 1.6, y, z + 8.6), (x + 3, y, z + 5.4)], .3, lin('#8d8a84'), 4)
def stack(G, x, y, n=4, L=46, az=0): # 一摞新板子
    for k in range(n): [plank(G['wood'], (x - L / 2 + R(-3, 3), y + d * 6.2, 1 + k * 2.3), (x + L / 2 + R(-3, 3), y + d * 6.2, 1 + k * 2.3), 5.8, 2, lg(RAW_), (0, 0, 1), int(rng.integers(999)), 4) for d in (-1, 0, 1)]
    [plank(G['wood'], (x + q, y - 10, -1), (x + q, y + 10, -1), 3, 2.4, lg(), (0, 0, 1)) for q in (-L * .3, L * .3)]
DIM = dict(L=dict(X=86, F=-20, B=46, z=(27, 55), n=5), M=dict(X=56, F=-17, B=34, z=(23, 46), n=4))
def side(G, S, lv, back): # 半片架子：后面那片连着两头，前面那片空着门口
    d = DIM[S]; X, y = d['X'], d['B'] if back else d['F']; xs = np.linspace(-X, X, d['n']); H = d['z'][lv - 1] + 19; yi = y + (-10 if back else 11)
    for x in xs: post(G, x, y, H); lv == 2 and not back and post(G, x + 2, yi, d['z'][1] + 4)
    for z in d['z'][:lv]: rail(G, (-X, y - .4, z - 2), (X, y - .4, z - 2)); rail(G, (-X, y - .4, z + 13), (X, y - .4, z + 13), 1.1); [lash(G, x, y, z - 2) for x in xs]
    if back:
        for x in (-X, X):
            for z in d['z'][:lv]: rail(G, (x, d['F'], z - 3.4), (x, d['B'], z - 3.4)); rail(G, (x, d['F'], z + 12), (x, d['B'], z + 12), 1.)
        [deck(G, -X, X, y - 12, y + 1, z) for z in d['z'][:lv]]
    else:
        for i in range(len(xs) - 1):
            if i == len(xs) // 2 - (S == 'L') * 0 and lv == 1: continue
            a, b = (xs[i], xs[i + 1]) if i % 2 else (xs[i + 1], xs[i]); tb(G['wood'], [(a, y - 2.2, 1), (b, y - 2.2, d['z'][lv - 1] - 4)], 1.15, lg(), 6)
        [deck(G, -X if k else -X, X if k else X * .28, y - 1, yi + 2, z, () if k else (1,) if lv == 1 else ()) for k, z in enumerate(d['z'][:lv])]
def scaff(G, S, lv, back):
    d = DIM[S]; X = d['X']; side(G, S, lv, back)
    if back: return
    F = d['F']; z0 = d['z'][0]; ladder(G, X * .62, F - 2, 0, z0); stack(G, -X * .55, F - 20, 4, X * .56); pail(G, X * .18, F - 14, 0); pail(G, X * .30, F - 18, 0, '#7a4a3a'); bag(G['bag'], (X * .92, F - 14, 3), .3, .8); bag(G['bag'], (X * .78, F - 18, 3), -.2, .8); bag(G['bag'], (X * .85, F - 15, 8.4), .1, .8)
    pail(G, -X * .3, F + 5, z0 + 1); [plank(G['wood'], (X * .02 + q, F + 4, z0 + 1.4 + k * 2), (X * .02 + 22 + q, F + 5, z0 + 1.4 + k * 2), 4.6, 1.8, lg(RAW_), (0, 0, 1)) for k, q in enumerate((0, 1.5, -1))]
    if lv == 2: # 上层：一块挡风的篷布、滑轮吊着一捆板子
        z1 = d['z'][1]; tarp(G, -X * .98, -X * .30, F - 1.4, z1 + 12, 25, OLV * 1.12, 1); ladder(G, X * .30, F + 9, z0, z1, 5); pail(G, X * .62, F + 5, z1 + 1, '#5b7078'); x = X * .80; tb(G['wood'], [(x, F + 8, z1 + 22), (x, F - 14, z1 + 24)], 1.5, lg(), 7); post(G, x, F + 6, z1 + 25); tb(G['iron'], [(x, F - 12.6, z1 + 21), (x, F - 11.4, z1 + 21)], 2.8, lin('#54514c'), 14); s = np.linspace(0, 1, 5); tb(G['rope'], np.c_[np.full(5, x + 1.6), np.full(5, F - 12.), z1 + 21 - (z1 - z0 + 6) * s], .4, lin('#c0ad84'), 4); tb(G['rope'], [(x - 1.6, F - 12, z1 + 20), (x - 8, F - 9, 2)], .4, lin('#c0ad84'), 4); [plank(G['wood'], (x - 9, F - 12 + e, z0 + 11 + k * 2), (x + 12, F - 12 + e, z0 + 11 + k * 2), 4.4, 1.8, lg(RAW_), (0, 0, 1)) for k in range(2) for e in (-2.4, 2.4)]
def ground(G, S): # 刚动工：木桩拉着线，土翻开了，板子和袋子堆在边上
    d = DIM[S]; X, F, B = d['X'], d['F'], d['B']; patch(G, (0, (F + B) / 2), X * 1.06, (B - F) * .62, '#7a6243'); C = [(-X, F), (X, F), (X, B), (-X, B)]; [tb(G['wood'], [(x, y, -3), (x + R(-.6, .6), y, 13)], [1.5, 1.2], lg(RAW_), 6) for x, y in C + [(0, F), (0, B)]]; [tb(G['rope'], [(*C[i], 10), (*C[(i + 1) % 4], 10)], .42, lin('#d9c79c'), 4) for i in range(4)]
    stack(G, -X * .5, (F + B) / 2 + 6, 5, X * .6); [post(G, x, B - 6, 24) for x in (-X * .2, X * .3)]; [(lambda V, F_: G['soil'].add(V + (X * .55, F + 14, 1), F_, lin('#5e4a33')))(*stone((30, 17, 15), 1., 7, .2, 5))]; tb(G['wood'], [(X * .6, F + 10, 8), (X * .74, F + 4, 33)], .9, lin('#9a8465'), 7); pail(G, X * .2, F + 8, 0); bag(G['bag'], (X * .84, B - 14, 3), .2, .8); bag(G['bag'], (X * .72, B - 12, 3), -.2, .8)
def with_(G, sd, f): a, b = scrap.rng, TT.rng; WS.hr_ = np.random.default_rng(sd); f(G); scrap.rng, TT.rng = a, b
def bed(G, x, y, c): plank(G['cloth'], (x - 11, y, 2.4), (x + 11, y, 2.4), 11, 2.6, lin(c), (0, 0, 1), int(x) + 90, 3); V, F = stone((6, 8.4, 3), 1., 4, .05); G['cloth'].add(V + (x - 8, y, 4.6), F, lin('#d6cfba'))
def line(G, a, b, h, L): # 晾衣绳
    s = np.linspace(0, 1, 9); p = lambda u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, h - 8 * u * (1 - u)); tb(G['rope'], [p(u) for u in s], .35, lin('#c0ad84'), 4); [tb(G['wood'], [(*q, -3), (*q, h + 1)], 1.2, lg(), 6) for q in (a, b)]
    for u, w, d, c in L: A, B = np.meshgrid(np.linspace(0, 1, 8), np.linspace(0, 1, 8), indexing='ij'); x, y, z = p(u); sheet(G['cloth'], x + A * w, y + np.sin(A * 5 + u * 9) * .9 * B, z - B * d, lin(c))
def beds2(G): # 鼠窝二级：木板和铁皮钉的棚屋，门口支着雨棚
    patch(G, (0, 12), 104, 52); g = lambda q: WS.shed(q, 100, 42, 34); t = {k: Geo() for k in G}; with_(t, 5, g); [G[k].merge(v, np.eye(3), (0, 20, 0)) for k, v in t.items() if v.n]; bed(G, -66, -16, '#5b7078'); bed(G, 70, -14, '#7a4a3a'); crate(G, (-70, 14, 0), (16, 12, 9), .1); line(G, (62, 2), (100, 6), 26, ((.12, 7, 9, '#a7a08c'), (.42, 6, 11, '#8b95a0'), (.7, 7, 8, '#a8746a')))
def beds3(G): # 三级：两层集装箱，梯子、雨棚、一串灯
    patch(G, (0, 12), 108, 52); t = {k: Geo() for k in G}; with_(t, 12, lambda q: (WS.boxes(q, 78, 34, 50))); [G[k].merge(v, np.eye(3) * 1.18, (-8, 20, 0)) for k, v in t.items() if v.n]; bed(G, 66, -12, '#5b7078'); pole(G, 72, 4, 56); pole(G, -74, -8, 48); bulbs(G, [(-74, -8, 46), (0, -10, 50), (72, 4, 54)], 9); drumcan(G, (62, 16, 0), '#3d5a66', 5.6, 15); crate(G, (-76, 12, 0), (17, 12, 10), .1); crate(G, (-75, 12, 10.5), (13, 10, 8), -.2, '#5c6443')
def beds4(G): # 四级：集装箱加铁皮阁楼、水箱、旁边再接一间
    patch(G, (4, 14), 118, 58); t = {k: Geo() for k in G}; with_(t, 23, lambda q: (WS.boxes(q, 78, 34, 50))); [G[k].merge(v, np.eye(3) * 1.16, (-32, 22, 0)) for k, v in t.items() if v.n]; t = {k: Geo() for k in G}; with_(t, 41, lambda q: WS.shed(q, 54, 34, 27)); [G[k].merge(v, np.eye(3), (-34, 24, 71)) for k, v in t.items() if v.n]; t = {k: Geo() for k in G}; with_(t, 8, lambda q: (WS.shed(q, 58, 36, 34))); [G[k].merge(v, np.eye(3), (54, 20, 0)) for k, v in t.items() if v.n]
    [tb(G['iron'], [(58 + a * 10, 24 + b * 7, 44), (58 + a * 10, 24 + b * 7, 60)], 1.1, lin('#5d5a54'), 6) for a in (-1, 1) for b in (-1, 1)]; tb(G['paint'], [(58, 24, 59), (58, 24, 60), (58, 24, 80), (58, 24, 82), (58, 24, 83)], [12, 13, 13, 11, 3], lin('#5b7078'), 24); pole(G, 92, -6, 54); pole(G, -88, -8, 50); bulbs(G, [(-88, -8, 48), (0, -12, 50), (92, -6, 52)], 11); bed(G, 22, -14, '#7a4a3a'); drumcan(G, (-92, 14, 0), '#6e3a2b', 5.6, 15)
def anvil(G, x, y): tb(G['wood'], [(x, y, -2), (x, y, 9)], 5.4, lin('#6b543d'), 12); V, F = stone((13, 5, 5), .3, 4, .02); G['iron'].add(V + (x, y, 12), F, lin('#6a6661')); tb(G['iron'], [(x + 5, y, 12.6), (x + 13, y, 13)], [2.2, .5], lin('#6a6661'), 8)
def forge(G, x, y): # 砖炉子，炉口亮着
    V, F = stone((22, 18, 20), .25, 7, .05, 5); G['conc'].add(V + (x, y, 10), F, lin('#7a4f3e')); slab(G['win'], (x - 5, y - 9.7, 5), fr((1, 0, 0), (0, 0, 1)), 10, 8, .6, lin('#ff8a3a') * 1.5); tb(G['conc'], [(x, y + 2, 18), (x, y + 2, 66)], [6.4, 4.8], lin('#74503f'), 10); tb(G['iron'], [(x, y + 2, 66), (x, y + 2, 69)], 5.6, lin('#3f3b37'), 10)
def stand(G, x, y, w=46): # 工作台：台钳、零件、一支拆开的枪
    [plank(G['wood'], (x - w / 2, y + d * 6, 17), (x + w / 2, y + d * 6, 17), 5.8, 2.2, pick(WOOD), (0, 0, 1), d + 5, 4) for d in (-1, 0, 1)]; [plank(G['wood'], (x + a * w * .44, y + b * 6, -2), (x + a * w * .44, y + b * 6, 16), 3, 3, pick(WOOD), (1, 0, 0)) for a in (-1, 1) for b in (-1, 1)]; V, F = stone((6, 5, 6), .3, 4, .03); G['iron'].add(V + (x - w * .34, y - 3, 21), F, lin('#54606a')); tb(G['iron'], [(x - w * .34, y - 8, 21.5), (x - w * .34, y + 1, 21.5)], .8, lin('#8d8a84'), 6); tb(G['wood'], [(x - 4, y - 2, 19), (x + 6, y - 1, 19.6)], [1.6, .9], lin('#7a5436'), 7); tb(G['iron'], [(x + 6, y - 1, 19.8), (x + 20, y, 19.8)], .6, lin('#4a4743'), 6)
def bulb(G, x, y, z): tb(G['iron'], [(x, y, z + 7), (x, y, z + 2)], .3, lin('#3b3835'), 4); tb(G['iron'], [(x, y, z + 3.4), (x, y, z + .6)], [.8, 5], lin('#4a5a48'), 12); V, F = stone((3.6, 3.6, 3.8), 1., 4, 0); G['win'].add(V + (x, y, z - .6), F, lin('#ffc06a') * 2.1)
def shop2(G): # 工坊二级：敞着前脸的铁皮棚，工作台、砖炉、铁砧
    patch(G, (0, 12), 108, 54); c = WS.sheets; WS.hr_ = np.random.default_rng(3); c(G, (54, 42, -2), fr((-1, 0, 0), (0, 0, 1)) , 108, 56, 16, 28); [post(G, x, y, h) for x in (-54, 0, 54) for y, h in ((-12, 48), (42, 58))]; rail(G, (-54, -12, 47), (54, -12, 47), 1.7)
    x = -62
    while x < 58: q = min(WS.h_(18, 28), 64 - x); corr(G['paint'], (x, -17 + R(-1, 1), 48 + R(0, 1)), fr((1, 0, 0), (0, 66, 11)), q + 3, 67, WS.pc(), WS.h_(4.6, 6), 1.6, dent=1.4); x += q
    stand(G, -26, -2); forge(G, 34, 16); anvil(G, 24, -12); bulb(G, -26, -8, 38); crate(G, (-66, -4, 0), (17, 13, 9), .1); crate(G, (-66, -4, 9.6), (13, 11, 7), -.2, '#5c6443'); [tb(G['iron'], [(58 + q * 1.6, 2, 1 + q * 2.2), (92, 6 + q, 1 + q * 2.2)], 1.2, lin('#6f6b64'), 7) for q in range(3)]
def shop3(G): # 三级：砖墙车间，天窗、行车、两扇铁门开着
    patch(G, (4, 14), 118, 58); WS.hr_ = np.random.default_rng(14); X, Y0, Y1, H = 62, -6, 46, 46; BR = lin('#7c5442')
    def wall(x0, x1, z0, z1): # 砖
        for i, z in enumerate(np.arange(z0, z1, 5.2)):
            x = x0 - (i % 2) * 5
            while x < x1: a, b = max(x, x0), min(x + 10.4, x1); b - a > 1 and slab(G['conc'], (a + .3, Y0, z + .3), fr((1, 0, 0), (0, 0, 1)), b - a - .6, 4.6, 2.2, BR * R(.78, 1.2), .2, 3); x += 10.4
    wall(-X, -18, -2, H); wall(22, X, -2, H); wall(-18, 22, 34, H); slab(G['conc'], (-X, Y0 + 1.4, -2), fr((1, 0, 0), (0, 0, 1)), 2 * X, H, 1, lin('#5a4a40')) if 0 else None
    for y in np.arange(Y0, Y1, 10.4): [slab(G['conc'], (X + .2, y, z + .3), fr((0, 1, 0), (0, 0, 1)), 9.8, 4.6, 2, BR * R(.72, 1.1), .2, 3) for z in np.arange(-2, H + (y - Y0) * .1, 5.2)]
    slab(G['wood'], (-18, Y0 + 14, -1), fr((1, 0, 0), (0, 0, 1)), 40, 34, 1, lin('#1d1814')); slab(G['conc'], (-18, Y0 + 1, -1.4), fr((1, 0, 0), (0, 1, 0)), 40, 14, 1, lin('#4a4540')); stand(G, 2, 1, 30); bulb(G, 2, -2, 26)
    [corr(G['paint'], (x, Y0 - 2.6, 0), fr((1, 0, 0), (0, 0, 1)), 19, 33, lin('#5c6b52') * k, 5, 1.2) for x, k in ((-39, 1.), (24, .92))]; [WS.lit(G, x, Y0 - 1.6, 17, 11, 11) for x in (-56, 48)]
    x = -X - 5
    while x < X + 3: q = min(WS.h_(20, 32), X + 7 - x); corr(G['paint'], (x, Y0 - 7, H + R(0, 1)), fr((1, 0, 0), (0, Y1 - Y0 + 12, 15)), q + 3, 66, WS.pc(), WS.h_(4.6, 6), 1.6, dent=1.2); x += q
    [slab(G['win'], (x, 14, H + 10), fr((1, 0, 0), (0, 18, 4.6)), 15, 17, 1.4, lin('#ffb255') * .55) for x in (-30, 6)]; tb(G['conc'], [(46, 34, H), (46, 34, H + 58)], [7.6, 5.6], lin('#74503f'), 12); tb(G['iron'], [(46, 34, H + 58), (46, 34, H + 61)], 6.4, lin('#3f3b37'), 12)
    ibeam(G['iron'], (2, Y0 + 2, H + 3), (2, Y0 - 24, H + 3), 6, lin('#8a7340')); tb(G['iron'], [(2, Y0 - 20, H), (2, Y0 - 20, 27)], .5, lin('#8d8a84'), 5); tb(G['iron'], [(-13, Y0 - 20, 24), (17, Y0 - 20, 26)], [2.6, 1.7], lin('#5c6443'), 12); crate(G, (-78, 0, 0), (18, 13, 10), .1); drumcan(G, (80, 0, 0), '#6e3a2b', 5.8, 16); drumcan(G, (91, 8, 0), '#3d5a66', 5.8, 16); [tb(G['iron'], [(66 + q * 1.4, -14 + q, 1 + (q % 2) * 2.4), (104, -12 + q, 1 + (q % 2) * 2.4)], 1.3, lin('#6f6b64'), 7) for q in range(4)]
def desk(G, x, y): # 画图桌：斜桌面钉着蓝图，脚边一筒图纸
    plank(G['wood'], (x - 19, y - 4, 19), (x + 19, y - 4, 19), 26, 1.6, pick(WOOD), (0, -.34, 1), 4, 4); [tb(G['wood'], [(x + e * 16, y + b, -2), (x + e * 16, y + b * .8, 18 + (b > 0) * 6)], 1.3, pick(WOOD), 6) for e in (-1, 1) for b in (-9, 5)]
    slab(G['cloth'], (x - 14, y - 14, 16.9), fr((1, 0, 0), (0, 1, .34)), 28, 19, .5, lin('#2f6ea3')); [slab(G['cloth'], (x - 14 + u, y - 14 + v, 17.3 + v * .34), fr((1, 0, 0), (0, 1, .34)), w, h, .4, lin('#dce9f0')) for u, v, w, h in ((4, 8, 17, 1), (4, 8, 1, 6), (20, 8, 1, 6), (4, 14, 17, 1), (8, 3, 10, 1))]; tb(G['paint'], [(x + 26, y - 6, 0), (x + 26, y - 6, 13)], [4.4, 4.8], lin('#6b5a45'), 14); [tb(G['cloth'], [(x + 26 + p, y - 6 + q, 5), (x + 26 + p * 1.9, y - 6 + q, 23 + k)], 1.5, lin(c), 9) for p, q, k, c in ((-1.8, 0, 0, '#2f6ea3'), (1.4, 1, 3, '#d8ceb4'), (.4, -1.8, -2, '#3f7fb2'))]
def lab1(G): # 研究棚：敞着前脸的小棚，一张画图桌，后墙钉满蓝图
    patch(G, (0, 12), 92, 48); WS.hr_ = np.random.default_rng(9); WS.sheets(G, (42, 38, -2), fr((-1, 0, 0), (0, 0, 1)), 84, 50, 16, 28); [post(G, x, y, h) for x in (-42, 42) for y, h in ((-10, 44), (38, 53))]; rail(G, (-42, -10, 43), (42, -10, 43), 1.6); x = -49
    while x < 46: q = min(WS.h_(18, 28), 51 - x); corr(G['paint'], (x, -15 + R(-1, 1), 44 + R(0, 1)), fr((1, 0, 0), (0, 60, 10)), q + 3, 61, WS.pc(), WS.h_(4.6, 6), 1.6, dent=1.4); x += q
    [slab(G['cloth'], (u, 35.6, z), fr((1, .0, r), (-r, 0, 1)), w, h, .6, lin(c)) for u, z, w, h, r, c in ((-34, 17, 19, 14, .03, '#2f6ea3'), (-11, 19, 16, 13, -.04, '#d8ceb4'), (9, 16, 22, 16, .02, '#3f7fb2'))]; desk(G, -10, -2); bulb(G, -10, -6, 36); crate(G, (54, -2, 0), (16, 12, 9), .1); crate(G, (54, -2, 9.4), (12, 10, 7), -.2, '#5c6443'); stack(G, -58, -6, 2, 14) if 0 else None; bag(G['bag'], (-56, -4, 3), .2, .8)
def lab2(G): # 研究所：两节刷白的集装箱，亮着一排窗，顶上架圆盘天线，门口还是那张画图桌
    patch(G, (2, 14), 112, 56); t = {k: Geo() for k in G}; with_(t, 31, lambda q: WS.boxes(q, 78, 34, 34)); [G[k].merge(v, np.eye(3) * 1.18, (-14, 20, 0)) for k, v in t.items() if v.n]; WS.hr_ = np.random.default_rng(6); [WS.lit(G, x, -2.6, 20, 13, 11) for x in (-46, -24, 8)]
    [tb(G['iron'], [(62 + a * 9, 20 + b * 7, -2), (62 + a * 7, 20 + b * 5, 66)], 1.1, lin('#6f6b64'), 6) for a in (-1, 1) for b in (-1, 1)]; [tb(G['iron'], [(54, 14, z), (70, 14, z + 12)], .8, lin('#6f6b64'), 5) for z in (6, 24, 42)]; s = np.array([0, .25, .5, .75, 1.]); d = np.array([-.62, -.62, .48]); d /= np.linalg.norm(d); c0 = np.array([62., 18, 72]); tb(G['paint'], [c0 + d * (q * q * 7) for q in s], [1, 6, 11, 15.5, 19], lin('#b9b6a8'), 26); tb(G['iron'], [c0 + d * 3, c0 + d * 17], .7, lin('#54514c'), 6)
    desk(G, 28, -12); drumcan(G, (-84, 6, 0), '#3d5a66', 5.6, 15); crate(G, (-68, -10, 0), (17, 12, 10), .1); pole(G, -80, -8, 50); pole(G, 48, -10, 50); bulbs(G, [(-80, -8, 48), (-14, -12, 46), (48, -10, 48)], 8)
def farm(G): # 菜地的木牌：一根桩、两块板，钉着一根木头刻的胡萝卜
    patch(G, (0, 2), 13, 7); post(G, 0, 1, 47); [plank(G['wood'], (-19 + e, -2.2, z + e * .3), (18 + e, -2.2, z - .8), 10.6, 1.8, pick(WOOD), (0, -1, .06), 40 + int(z), 4) for z, e in ((40, 0), (29.2, 1.4))]
    tb(G['paint'], [(-10.5, -4.2, 27.6), (-5, -4.6, 30.6), (1, -4.9, 34), (4, -4.6, 35.8)], [.5, 2.2, 3.7, 2.6], lin('#d9742c'), 12); [tb(G['paint'], [(3.4, -4.6, 35.4), (7 + u * .6, -5, 38 + v * .5), (10 + u, -4.6, 39.6 + v)], [1.1, 1.5, .4], lin('#6f8f3c'), 7) for u, v in ((2.6, -2.4), (1.2, 1.4), (-2.4, 3.2))]; [tb(G['iron'], [(x, -3, z), (x, -3.9, z)], .7, lin('#55504a'), 6) for x in (-1.2, 1.4) for z in (43, 26.6)]
ALL = {**{f'sc{S}{l}{"b" if b else "f"}': (lambda G, S=S, l=l, b=b: scaff(G, S, l, b)) for S in 'LM' for l in (1, 2) for b in (1, 0)}, 'grL': lambda G: ground(G, 'L'), 'grM': lambda G: ground(G, 'M'), 'beds2': beds2, 'beds3': beds3, 'beds4': beds4, 'shop2': shop2, 'shop3': shop3, 'lab1': lab1, 'lab2': lab2, 'farm': farm}
if __name__ == '__main__':
    N = A_[0].split(',') if A_ else list(ALL); M = setup(); TM = TH.mats(); M['stone'], M['leaf'] = TM['stone'], TM['leaf']; OB = {}
    for i, n in enumerate(ALL):
        if n not in N: continue
        seed(2600 + i); G = {k: Geo() for k in (*KEY2, 'stone', 'leaf')}; ALL[n](G); OB[n] = [g.obj(f'{k}{n}', M[k], smooth=k != 'win') for k, g in G.items() if g.n]; shoot('site_' + n, BOX, K, 24 if TEST else 96); TEST or season(f'site_{n}_m', BOX, K / 2); [setattr(o, 'hide_render', True) for o in OB[n]]
    TH.lightsoff(M)
    for n in N: [setattr(o, 'hide_render', False) for o in OB[n]]; shoot(f'site_{n}_e', BOX, K / 2, 24 if TEST else 64); [setattr(o, 'hide_render', True) for o in OB[n]]
