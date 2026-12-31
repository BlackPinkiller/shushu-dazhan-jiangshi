"""装车页的车船和底图（12-31）：火车、驳船、车队三套各四节，月台、栈桥、山口车场三张底图。
机位正侧面、稍微俯看一点（画面高 = z + .42·往里），圆的东西是平放的椭圆，柱子是竖的。
WHAT=tr,bo,tk,trainb,boatb,truckb  T=小样每单位像素  blender -b -P depart.py；切图 tools/paint/depart.py"""
import os, sys, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scrap as SC, things as TH
from concept import *
BYE = .42; W = 24.; SEATS = [-75.4 + 22.43 * i for i in range(8)]      # 鼠头像落在这八扇窗上（ui.css 的 .car .st）
FL = fr((1, 0, 0), (0, 0, 1))
Z0 = float(os.environ.get('T', 0))
def show(n, G, M, box, k, spp):
    for a, g in G.items():
        if g.n: g.obj(f'{n}_{a}', M[a], smooth=a not in ('win', 'beam'))
    shoot(n, box, Z0 or k, spp if not Z0 else 24, by=BYE, ax=0.)
def four(pre, fs):
    G, M = start(); M['win'] = mat('窗', emit=1., grime=.2, var=.25, bump=0)
    for i, f in enumerate(fs):
        t = {k: Geo() for k in G}; f(t); [G[k].merge(v, None, (i * 400, 0, 0)) for k, v in t.items() if v.n]
    [v.obj('车_' + k, M[k], smooth=k not in ('win', 'beam')) for k, v in G.items() if v.n]; sky(.85, 3., (-.4, -.65, .65), .4)
    for i, n in enumerate(('loco', 'coach', 'flat', 'box')): shoot(f'{pre}_{n}', (i * 400 - 112, -24, i * 400 + 112, 116), Z0 or 2.4, 96 if not Z0 else 24, by=BYE, ax=0.)
# ---------- 共用的零件 ----------
def pane(t, x, z, w, h, on, y=-W, frame='#3a2a22'):
    """一扇窗：里头暗，亮着的看得到椅背，外头一圈框、中间一根横档"""
    blk(t['win'] if on else t['glass'], (x - w / 2, y - .2, z), (x + w / 2, y + 1.2, z + h), lin('#d08a48') * R(.24, .36) if on else '#1a262b', .04, 2)
    if on: blk(t['glass'], (x - w * R(.30, .38), y - .5, z), (x + w * R(-.02, .1), y + .4, z + h * R(.36, .5)), '#1b1210', .5, 4); blk(t['win'], (x - w / 2, y - .4, z + h * .8), (x + w / 2, y + .4, z + h), lin('#c9823c') * .13, .04, 2)
    for a, b in (((x - w / 2 - 1, z - .6), (x + w / 2 + 1, z - .6)), ((x - w / 2 - 1, z + h + .6), (x + w / 2 + 1, z + h + .6)), ((x - w / 2 - .6, z - 1), (x - w / 2 - .6, z + h + 1)), ((x + w / 2 + .6, z - 1), (x + w / 2 + .6, z + h + 1))): plank(t['wood'], (a[0], y - 1, a[1]), (b[0], y - 1, b[1]), 1.9, 1.7, lin(frame), (0, -1, 0), 1, 2)
    plank(t['wood'], (x - w / 2, y - .9, z + h * .64), (x + w / 2, y - .9, z + h * .64), 1.1, 1.1, lin(frame), (0, -1, 0), 1, 2)
def snowcap(t, x0, x1, y0, y1, z, h=4.):
    """顶上积的雪：边是啃出来的、厚薄不匀，薄的地方露出底下的漆"""
    sd = int(rng.integers(99)); n = max(16, int((x1 - x0) / 1.6)); A, B = np.meshgrid(np.linspace(x0, x1, n), np.linspace(y0, y1, 34), indexing='ij'); w = 6 * fbm(A * .09, B * .12, 0, sd, 3)
    e = np.minimum(np.minimum(A - x0, x1 - A) * .8, np.minimum(B - y0, y1 - B) * 1.6) + w; k = np.clip(e / 7., 0, 1) ** .6 * np.clip(.86 + .9 * fbm(A * .045, B * .07, 0, sd + 5, 3), 0, 1.2); V, F = grid(A, B, z - 1.6 + (h + 1.6) * k); t['snow'].add(V, F, lin('#b9c5d2'))
    for i in range(int((x1 - x0) / 17)): x = R(x0 + 4, x1 - 4); l = R(1.4, 6); tb(t['snow'], [(x, y0 + 1, z), (x, y0 - .4, z - .6), (x, y0 - .4, z - l)], [1.6, 1.4, .3], lin('#bccad8'), 7)
def rope(t, a, b, sag, r=.8, c='#8a7a5c'): u = np.linspace(0, 1, 24)[:, None]; v = np.array(a) * (1 - u) + np.array(b) * u; v[:, 2] -= 4 * sag * (u * (1 - u))[:, 0]; tb(t['bag'], v, r, lin(c), 6)
# ---------- 火车 ----------
def truck(t, x, n=2, r=8.5):
    for i in range(n):
        q = x + (i - (n - 1) / 2) * 21
        for sg in (-1, 1): cyl(t['iron'], (q, sg * 15, r), (q, sg * 19, r), r, '#4a4643', 26); cyl(t['iron'], (q, sg * 19, r), (q, sg * 20.5, r), r * .45, '#7a726a', 16)
    blk(t['iron'], (x - 11 * n, -20, 9), (x + 11 * n, 20, 15), '#3a3735', .1, 4)
def bed(t, L=176, c='#4a4440'):
    blk(t['iron'], (-L / 2, -W + 2, 15), (L / 2, W - 2, 21), c, .05, 4)
    for sg in (-1, 1): blk(t['iron'], (sg * (L / 2 + 7) - 9, -3, 15), (sg * (L / 2 + 7) + 9, 3, 20), '#2f2c2a', .1, 2); [cyl(t['iron'], (sg * L / 2, y, 19), (sg * (L / 2 + 6), y, 19), 3.4, '#55504b', 14) for y in (-15, 15)]
def tr_loco(t):
    """柴油机车，长机罩朝前（往左开），大灯在左头"""
    c = '#5d6b46'; truck(t, -52, 2, 10); truck(t, 52, 2, 10); bed(t); blk(t['paint'], (-86, -W + 5, 21), (34, W - 5, 62), c, .06, 5); blk(t['paint'], (34, -W + 1, 21), (72, W - 1, 80), c, .05, 5); blk(t['paint'], (72, -W + 5, 21), (90, W - 5, 52), c, .12, 5); blk(t['paint'], (30, -W - 1, 80), (76, W + 1, 84), '#4d5a3c', .3, 5); [pane(t, x, 55.5, 12, 15, x > 50, -W + .8, '#33392a') for x in (45, 61)]
    for i in range(7): blk(t['iron'], (-81 + 14 * i, -W + 4.4, 26.6), (-69 + 14 * i, -W + 5.4, 43), '#39422d', .05, 2); [blk(t['iron'], (-80 + 14 * i, -W + 3.8, 28 + 3 * j), (-70 + 14 * i, -W + 5.2, 29.6 + 3 * j), '#4d5839', .1, 1) for j in range(5)]
    blk(t['paint'], (-86.6, -W + 4.2, 46), (90, -W + 5.4, 51), '#c08a2c', .1, 2); [lathe(t['iron'], (x, 0, 61), [(0, 5), (8, 4.6), (9, 5.6), (11, 5.4)], '#3a3735', 18) for x in (-58, -14)]; [bag(t['bag'], (-80 + 14 * i, -6, 65), 1.5, .9) for i in range(2)]; [lathe(t['iron'], (x, 2, 62), [(0, 9), (2, 9.4), (3, 8)], '#4a4643', 24) for x in (-36, 10)]
    cyl(t['iron'], (-91, -4, 57), (-85, -4, 57), 5.4, '#3a3735', 20); cyl(t['beam'], (-92, -4, 57), (-91, -4, 57), 4.4, lin('#ffd890') * .1, 20); blk(t['iron'], (-97, -W + 1, 13), (-92, W - 1, 22), '#b98a2c', .1, 3)
    for x in np.arange(-86, 34, 23.6): cyl(t['iron'], (x, -W + 1, 21), (x, -W + 1, 35), .8, '#8a8378', 6)
    cyl(t['iron'], (-87, -W + 1, 35), (34, -W + 1, 35), .8, '#8a8378', 6)
def tr_coach(t):
    truck(t, -58); truck(t, 58); bed(t); blk(t['paint'], (-90, -W, 21), (92, W, 70), '#7a3f32', .04, 6); A, B = np.meshgrid(np.linspace(-92, 94, 30), np.linspace(-1, 1, 20), indexing='ij'); V, F = grid(A, B * (W + 2), 68 + 12 * (1 - B ** 2) ** .6); t['paint'].add(V, F, lin('#4c4844')); blk(t['paint'], (-90, -W - .8, 35.4), (92, -W + .6, 38.4), '#c9b48a', .1, 2)
    for i, x in enumerate(SEATS): pane(t, x, 43.5, 15.4, 18.5, i in (1, 2, 4, 6))
    for i in (0, 5): slab(t['paint'], (SEATS[i] - 9, -W - 2.6, 41), fr((1, 0, R(-.04, .04)), (0, 0, 1)), 18, 9, 1.2, pick(PAINT), .1, 3, .01)
    pipe(t['iron'], (30, 0, 78), (30, 0, 96), 2.6, '#4a4643'); lathe(t['iron'], (30, 0, 95), [(0, 5), (4, 1)], '#4a4643', 12); [bag(t['bag'], (-70 + 12 * i, -2, 82), 1.5, .8) for i in range(3)]
def deckload(t, z=23.4):
    """空平板上的零碎：插桩、铁链盘、三角木。炮由页面摆上去"""
    for x in (-86, -44, 0, 44, 88): blk(t['iron'], (x - 1.6, -W - 2.4, 15), (x + 1.6, -W + .4, z + 8), '#4b4540', .1, 3); blk(t['iron'], (x - 1.6, W - .4, 15), (x + 1.6, W + 2.4, z + 11), '#4b4540', .1, 3)
    for x, y in ((-60, 9), (61, 7)):
        for j in range(3): a = np.linspace(0, 2 * math.pi, 22); r = 7.4 - j * 1.6; tb(t['iron'], np.c_[x + r * np.cos(a), y + r * np.sin(a), np.full(22, z + 1.2 + j * 1.5)], 1.2, lin('#5d5852'), 6)
    [plank(t['wood'], (x, -3, z + 1.6), (x, 17, z + 1.6), 4.4, 3.4, lin('#6f5b45'), UP, 2, 4) for x in (-26, 28)]
def tr_flat(t):
    truck(t, -58); truck(t, 58); bed(t, 184); [plank(t['wood'], (-92 + 8 * i, -W, 22), (-92 + 8 * i, W, 22), 7.4, 2.8, pick(WOOD), UP, i, 3) for i in range(24)]; deckload(t)
def stock(t, x0, x1, z, y=-W + 6, rows=3):
    """敞着口看得到的几只箱子、几袋东西"""
    for j in range(rows):
        x = x0 + R(1, 6) + j * 3
        while x < x1 - 14 - j * 6: w = R(13, 19); crate(t, (x + w / 2, y + 5, z + j * 11.6), (w, 13, 11), 0, ['#8a7257', '#6c6443', '#7a5a3c', '#5d6b46'][rng.integers(4)]); x += w + R(.6, 7)
def tr_box(t):
    truck(t, -58); truck(t, 58); bed(t); blk(t['wood'], (-86, -W + 9, 21), (86, W - 2, 74), '#241b15', .02, 4)
    for x0, x1 in ((-86, -25), (25, 86)): [plank(t['wood'], (x0, -W + 1, 24 + 5 * j), (x1, -W + 1, 24 + 5 * j), 4.6, 2, pick(['#7a4a36', '#6d4030', '#84513b']), (0, -1, 0), j, 6) for j in range(10)]
    blk(t['wood'], (-86, -W + 1, 70), (86, -W + 4, 75), '#5f4634', .1, 4); [plank(t['iron'], (x, -W - .6, 21), (x, -W - .6, 74), 4, 2.4, lin('#4a3d36'), (0, -1, 0), 1, 3) for x in (-84, -54, -26, 26, 54, 84)]; plank(t['iron'], (-60, -W - 2, 73), (60, -W - 2, 73), 2.4, 2, lin('#3b3632'), (0, -1, 0), 1, 3)
    A, B = np.meshgrid(np.linspace(-89, 89, 30), np.linspace(-1, 1, 20), indexing='ij'); V, F = grid(A, B * (W + 1), 74 + 8 * (1 - B ** 2) ** .7); t['paint'].add(V, F, lin('#55504b')); stock(t, -24, 25, 22.4, rows=2)
# ---------- 驳船 ----------
def hull(t, x0, x1, top, beam=W + 2, bow=0., stern=0., c='#2c3234', boot='#6e2f24', deck='#6b5a45'):
    """船身：水线在 z=0 上下，底下一道红漆，两头往里收、往上翘"""
    n = 120; u = np.linspace(0, 1, n); x = x0 + (x1 - x0) * u; b = beam * np.minimum(np.minimum(1, (np.clip((x - x0) / max(bow, 1), .02, 1)) ** .55), (np.clip((x1 - x) / max(stern, 1), .03, 1)) ** .5); zt = top(x)
    prof = np.linspace(0, 1, 26); P, S_ = np.meshgrid(u, prof, indexing='ij'); Bm, Zt, X = b[:, None], zt[:, None], x[:, None]; z = -9 + (Zt + 9) * S_; tap = .82 + .18 * np.clip(S_ * 1.6, 0, 1); rake = (np.clip((x0 + bow * .8 - X) / max(bow, 1), 0, 1)) * (1 - S_) * bow * .5
    for sg in (-1, 1): V, F = grid(X + rake, sg * Bm * tap, z); q = np.where(z < 5., 1., 0.)[..., None]; col = lin(c) * (1 - q) + lin(boot) * q; col = np.where((np.abs(z - 5.6) < .9)[..., None], lin('#b8ae98'), col); t['paint'].add(V, F if sg < 0 else F[:, ::-1], col.reshape(-1, 3))
    A, B = np.meshgrid(u, np.linspace(-1, 1, 12), indexing='ij'); V, F = grid(x0 + (x1 - x0) * A, B * Bm * .97, np.repeat(zt[:, None] - 1.6, 12, 1)); t['wood'].add(V, F, lin(deck))
    for sg in (-1, 1): tb(t['iron'], np.c_[x, sg * b, zt], 1.7, lin('#4d4741'), 8)
def fender(t, x, z=10, y=-W - 4.5, r=8.5): SC.tire(t['rub'], (x, y, z), r, 6, rot(math.pi / 2)); [tb(t['bag'], [(x + d, y - .5, z + r * .7), (x + d * .4, y + 2, z + r + 7)], .5, lin('#6e6350'), 5) for d in (-2.6, 2.6)]
def bitt(t, x, y, z): [cyl(t['iron'], (x + d, y, z - 2), (x + d, y, z + 7), 2, '#3d3a37', 14) for d in (-3.6, 3.6)]; cyl(t['iron'], (x - 6, y, z + 5), (x + 6, y, z + 5), 1, '#4b4743', 8)
def bo_loco(t):
    top = lambda x: 21 + 17 * np.clip((-30 - x) / 70, 0, 1) ** 1.7 + 3 * np.clip((x - 40) / 50, 0, 1) ** 2; hull(t, -104, 92, top, W + 1, 62, 26, '#2f4438'); [fender(t, x, z) for x, z in ((-62, 15), (-34, 12), (-6, 11), (22, 11), (50, 11), (76, 12))]
    blk(t['paint'], (-46, -15, 21), (44, 15, 42), '#a8a08c', .05, 5); [pane(t, x, 28, 7.4, 8, x > 0, -15) for x in (8, 22, 36)]; blk(t['wood'], (-34, -15.8, 22), (-22, -14.4, 40), '#5a4030', .05, 3)
    blk(t['paint'], (-42, -13, 42), (0, 13, 68), '#b3aa94', .05, 5); [pane(t, x, 51, 10.6, 11, x == -21, -13) for x in (-34, -21, -8)]; blk(t['paint'], (-47, -16, 68), (4, 16, 71.4), '#6d3126', .2, 4); blk(t['paint'], (-42, -13.8, 44), (0, -12.4, 46.6), '#6d3126', .1, 2)
    cyl(t['iron'], (-14, 0, 71), (-14, 0, 103), 1., '#4a4643', 8); cyl(t['iron'], (-22, 0, 92), (-6, 0, 92), .7, '#4a4643', 6); cyl(t['beam'], (-14, -2, 98), (-14, -2, 101.4), 1.6, lin('#ffcf86') * .1, 12); rope(t, (-14, 0, 101), (-92, 0, 37), 4, .35, '#2d2a27'); rope(t, (-14, 0, 101), (74, 0, 25), 5, .35, '#2d2a27')
    lathe(t['paint'], (24, 0, 42), [(0, 9), (4, 8.2), (32, 7.6), (34, 8.4), (36, 8.2)], '#3a3633', 30); lathe(t['paint'], (24, 0, 58), [(0, 8.1), (8, 8)], '#a8432c', 30); lathe(t['iron'], (24, 0, 77.6), [(0, 7.4), (.1, 0)], '#0d0c0b', 24)
    bitt(t, 66, -8, 22); bitt(t, 66, 10, 22); cyl(t['iron'], (84, 0, 18), (84, 0, 30), 2.4, '#3d3a37', 14); rope(t, (66, -8, 25), (108, -4, 19), 1, 1.1); lathe(t['wood'], (-66, -4, 26), [(0, 5.6), (7, 6.2), (13, 5.6)], '#6b4b33', 18); [bag(t['bag'], (50 + 0 * i, -10 + 9 * i, 23), .2) for i in range(2)]
    SC.tire(t['paint'], (-4, -17, 36), 5.6, 2.4, rot(math.pi / 2)); a = np.linspace(0, 2 * math.pi, 30); tb(t['cloth'], np.c_[-4 + 5 * np.cos(a), np.full(30, -17.6), 36 + 5 * np.sin(a)], 1.7, lin('#c8562f'), 10)
def barge(t, c, sd=0):
    hull(t, -103, 103, lambda x: np.full_like(np.asarray(x, float), 21.4), W + 2, 13, 12, c); [fender(t, x, 9) for x in (-78, -40 + sd, 2, 41 - sd, 80)]; [bitt(t, x, y, 21) for x in (-93, 93) for y in (-14, 15)]; rope(t, (-93, -14, 25), (-114, -8, 21), .6, 1.); rope(t, (93, -14, 25), (114, -8, 21), .6, 1.)
def bo_coach(t):
    barge(t, '#33434c'); [plank(t['wood'], (-86, -19, 24.4 + 5.1 * j), (90, -19, 24.4 + 5.1 * j), 5, 2, pick(['#6f7a6a', '#667363', '#7b8372']), (0, -1, 0), j, 8) for j in range(9)]; blk(t['wood'], (-85, -18, 22), (89, 18, 69), '#4c5146', .02, 4)
    for i, x in enumerate(SEATS): pane(t, x, 47.6, 15.4, 17.4, i in (0, 2, 3, 5), -20.4, '#d2c6a8')
    A, B = np.meshgrid(np.linspace(-91, 95, 60), np.linspace(-1, 1, 12), indexing='ij'); V, F = grid(A, B * 23, 69 + 9 * (1 - np.abs(B)) + .35 * np.sin(A * 1.1)); t['paint'].add(V, F, lin('#5d4a40')); pipe(t['iron'], (-40, 4, 72), (-40, 4, 92), 2.4, '#4a4643'); lathe(t['iron'], (-40, 4, 91), [(0, 4.6), (4, 1)], '#4a4643', 12)
    rope(t, (0, -21, 76), (92, -21, 74), 7, .3, '#2d2a27'); [blk(t['cloth'], (x, -21.6, 60 + (x - 46) ** 2 * .004), (x + 8, -20.8, 71 + (x - 46) ** 2 * .002), c, .2, 4) for x, c in ((22, '#8e4a36'), (36, '#b0a68c'), (50, '#4f6470'))]; SC.tire(t['rub'], (62, 6, 79), 8, 6)
def bo_flat(t): barge(t, '#4a3b33', 6); [plank(t['wood'], (-86 + 8 * i, -W + 1, 22), (-86 + 8 * i, W - 1, 22), 7.4, 2.8, pick(WOOD), UP, i, 3) for i in range(22)]; deckload(t)
def bo_box(t):
    barge(t, '#3b4636', -5); blk(t['iron'], (-74, -W + 5, 21), (74, W - 6, 34), '#54504a', .03, 4); blk(t['iron'], (-69, -W + 8, 30), (69, W - 9, 34.8), '#12100f', .03, 3)
    for j in range(2):
        x = -66 + 5 * j
        while x < 46 - 12 * j: w = R(15, 22); crate(t, (x + w / 2, -2 + R(-3, 4), 31 + j * 12.4), (w, 17, 12.4), 0, ['#8a7257', '#6c6443', '#7a5a3c', '#5d6b46'][rng.integers(4)]); x += w + R(1, 9)
    [drumcan(t, (x, y, 31), c, 7, 18) for x, y, c in ((56, -8, '#6e3a2b'), (64, 5, '#4f6448'), (49, 6, '#6b6a66'))]
    for i in range(3): slab(t['paint'], (74 + i * 2.2, -W + 5, 22), fr((0, 1, 0), (.24, 0, 1)), 36, 30, 1.6, lin('#5a4a40'), .1, 3)
    A, B = np.meshgrid(np.linspace(-74, -30, 30), np.linspace(-1, 1, 16), indexing='ij'); V, F = grid(A + 2, B * 18 - 1, 58 + 3 * noise(A * .08, B * 2, 0, 4) - 10 * np.abs(B) ** 3 - 4 * ((A + 52) / 22) ** 4); t['cloth'].add(V, F, lin('#56604a'))
# ---------- 车队 ----------
def tyre(t, x, y=-W + 2, r=12.):
    M_ = rot(math.pi / 2); SC.tire(t['rub'], (x, y, r), r, 8, M_); cyl(t['iron'], (x, y - 3.4, r), (x, y - 2.2, r), r * .58, '#5c564f', 22); cyl(t['iron'], (x, y - 4.6, r), (x, y - 3, r), r * .22, '#7a726a', 12); [cyl(t['iron'], (x + r * .4 * math.cos(a), y - 3.9, r + r * .4 * math.sin(a)), (x + r * .4 * math.cos(a), y - 3.2, r + r * .4 * math.sin(a)), .8, '#8a8378', 6) for a in np.arange(6) * math.tau / 6]
    a = np.linspace(0, math.tau, 34); tb(t['iron'], np.c_[x + r * .8 * np.cos(a), np.full(34, y - 4.4), r + r * .8 * np.sin(a)], .45, lin('#8b8780'), 5)       # 防滑链
    for q in np.arange(9) * math.tau / 9 + R(0, .6): c, s_ = math.cos(q), math.sin(q); tb(t['iron'], [(x + r * .8 * c, y - 4.4, r + r * .8 * s_), (x + r * 1.02 * c, y - 3.4, r + r * 1.02 * s_), (x + r * 1.03 * c, y + 3, r + r * 1.03 * s_)], .5, lin('#8b8780'), 5)
def axle(t, x): tyre(t, x); SC.tire(t['rub'], (x, W - 4, 12), 12, 8, rot(math.pi / 2))
def arch(t, x, c, y=-W, r=14.5): a = np.linspace(.12, math.pi - .12, 18); A, B = np.meshgrid(a, np.linspace(y - .5, y + 9, 4), indexing='ij'); V, F = grid(x + r * np.cos(A), B, 11 + r * np.sin(A)); t['paint'].add(V, F, lin(c)); blk(t['rub'], (x - r + 1, y + 1.6, 10), (x + r - 1, y + 8, 23), '#0f0e0e', .4, 4)
def chassis(t, x0, x1): blk(t['iron'], (x0, -14, 13), (x1, 14, 19), '#33302d', .08, 4)
def cabin(t, x, c, w=34, z=17, h=52):
    """平头驾驶室，朝左"""
    V, F = stone((w, 2 * W - 2, h), .16, 8, .0); V[:, 0] += np.clip(V[:, 2] / h + .05, 0, 1) * 6 * (V[:, 0] < 0); t['paint'].add(V + (x + w / 2, 0, z + h / 2), F, lin(c)); pane(t, x + w * .58, z + h * .5, w * .44, h * .32, False, -W + .6, '#2c2825'); blk(t['iron'], (x + w * .3, -W + .2, z + 5), (x + w * .34, -W + 1.6, z + h * .48), '#2a2624', .1, 2); blk(t['iron'], (x + w * .82, -W - .6, z + h * .36), (x + w * .94, -W + .6, z + h * .4), '#8a8378', .2, 2)
    blk(t['iron'], (x - 5, -W + 2, z - 5), (x + 2, W - 2, z + 3), '#3b3734', .2, 4); cyl(t['beam'], (x - 1.4, -W + 6, z + 11), (x - .2, -W + 6, z + 11), 3.4, lin('#ffd890') * .06, 16); tb(t['iron'], [(x + 4, -W, z + h * .8), (x + 1, -W - 5, z + h * .78), (x + 1, -W - 5, z + h * .6)], .6, lin('#2c2a28'), 6); blk(t['glass'], (x - .4, -W - 7, z + h * .52), (x + 1.4, -W - 3, z + h * .74), '#2b3336', .2, 3)
def tk_loco(t):
    c = '#8a6a2c'; chassis(t, -84, 92); [axle(t, x) for x in (-52, 40, 68)]; blk(t['paint'], (-84, -W + 5, 20), (-50, W - 5, 46), c, .16, 7); [blk(t['iron'], (-85 + .4, y, 24), (-83.4, y + 2, 42), '#2a2624', .2, 2) for y in np.arange(-15, 16, 5.)]; blk(t['iron'], (-80, -W + 4.4, 25), (-56, -W + 5.6, 40), '#3b332b', .1, 2); [blk(t['iron'], (-79, -W + 3.8, 26.4 + 3 * j), (-57, -W + 5, 28 + 3 * j), c, .2, 2) for j in range(5)]
    blk(t['paint'], (-52, -W + 1, 19), (-14, W - 1, 72), c, .1, 7); pane(t, -31, 47, 20, 17, True, -W + .9, '#2c2825'); blk(t['iron'], (-46.4, -W + .4, 22), (-45.6, -W + 1.4, 70), '#4b3a1c', .1, 2); blk(t['iron'], (-20, -W - .4, 41), (-15, -W + 1, 42.8), '#8a8378', .2, 2); [cyl(t['beam'], (x, -8, 74), (x, -8, 77), 2.6, lin('#ff9a3c') * .07, 14) for x in (-34,)]
    A, B = np.meshgrid(np.linspace(-.7, 1.05, 24), np.linspace(-1, 1, 14), indexing='ij'); V, F = grid(-93 - 13 * np.cos(A * 1.25) + 9 * (B + 1) * .4, B * 29, 17 + 21 * np.sin(A)); stripe = (np.floor((A * 3.2 + B * 4.4)) % 2 == 0)[..., None]; t['paint'].add(V, F, np.where(stripe, lin('#c79a2e'), lin('#2a2826')).reshape(-1, 3)); [tb(t['iron'], [(-94, y, 20), (-78, y * .7, 17)], 1.8, lin('#33302d'), 8) for y in (-15, 15)]; tb(t['iron'], [(-96, -W - 1, 30), (-80, -W + 6, 27)], 1.4, lin('#6b6660'), 8)
    blk(t['wood'], (-10, -W + 1, 19), (92, W - 1, 24), '#4f4034', .1, 4); [plank(t['wood'], (-10, -W, 27 + 6.4 * j), (92, -W, 27 + 6.4 * j), 6, 2, pick(['#5f6b46', '#56613f', '#69744f']), (0, -1, 0), j, 5) for j in range(3)]; [blk(t['iron'], (x, -W - 1.6, 19), (x + 3, -W, 46), '#3a3633', .1, 3) for x in (-9, 24, 57, 88)]
    [drumcan(t, (x, -8, 24), k, 7.4, 21) for x, k in ((2, '#6e3a2b'), (18, '#4f6448'))]; [bag(t['bag'], (36 + 13 * i, -11 + 3 * (i % 2), 40 + (i % 2) * 5), 1.5, 1.1) for i in range(4)]; crate(t, (46, 6, 24), (40, 16, 16)); SC.tire(t['rub'], (80, -6, 41), 12, 8); pipe(t['iron'], (-11, -W + 6, 24), (-11, -W + 6, 84), 2.2, '#4a4643')
    arch(t, -52, c); [arch(t, x, '#3f3a34') for x in (40, 68)]; snowcap(t, -51, -15, -W + 1, W - 2, 72, 5); snowcap(t, -82, -54, -W + 7, W - 6, 46, 3); snowcap(t, 30, 66, -14, 12, 46, 4)
def tk_coach(t):
    c = '#4f6a78'; chassis(t, -84, 84); [axle(t, x) for x in (-58, 56)]; V, F = stone((186, 2 * W, 58), .22, 14, 0); q = V + (0, 0, 44); k = np.where((q[:, 2] > 36)[:, None], lin('#b7ad95'), lin(c)); t['paint'].add(q, F, k); blk(t['paint'], (-91, -W - .8, 35), (91, -W + .6, 37.6), '#8e4a36', .1, 2)
    for i, x in enumerate(SEATS): pane(t, x, 44.5, 16.4, 17.6, i in (1, 3, 4, 6), -W - .1, '#31404a')
    [arch(t, x, c) for x in (-58, 56)]; blk(t['iron'], (-97, -W + 2, 13), (-89, W - 2, 20), '#6b6660', .3, 4); blk(t['iron'], (89, -W + 2, 13), (95, W - 2, 19), '#6b6660', .3, 4); cyl(t['beam'], (-94, -W + 6, 27), (-92.6, -W + 6, 27), 3.6, lin('#ffd890') * .06, 16); blk(t['iron'], (-30, -W - .6, 16), (30, -W + .6, 31), '#3f5662', .05, 3); [blk(t['iron'], (-26 + 9 * i, -W - 1, 19), (-21 + 9 * i, -W - .2, 28), '#2c3d46', .2, 2) for i in range(6)]
    [cyl(t['iron'], (-70, y, 79), (76, y, 79), .9, '#4a4643', 8) for y in (-15, 15)]; [cyl(t['iron'], (x, -15, 79), (x, 15, 79), .8, '#4a4643', 8) for x in np.arange(-70, 77, 24.3)]; [cyl(t['iron'], (x, y, 72), (x, y, 79), .8, '#4a4643', 6) for x in (-70, 3, 76) for y in (-15, 15)]
    crate(t, (-50, 0, 80), (30, 20, 12), 0, '#8a7257'); crate(t, (-16, -2, 80), (22, 18, 10), 0, '#5d6b46'); [blk(t['cloth'], (4 + d, -9, 79), (4 + d + w, 9, 79 + h), k_, .3, 6) for d, w, h, k_ in ((0, 19, 12, '#7a5a3c'), (21, 15, 9, '#5b6652'), (38, 18, 11, '#7a4636'))]; snowcap(t, -90, 88, -W + 5, W - 8, 71.6, 4); snowcap(t, -64, -36, -10, 9, 92, 3.4); snowcap(t, -26, -6, -10, 7, 90, 3); snowcap(t, 3, 40, -9, 11, 89.6, 3)
def tk_flat(t):
    blk(t['iron'], (-92, -14, 14), (92, 14, 20), '#33302d', .08, 4); [axle(t, x) for x in (40, 68)]; tyre(t, -66, r=12.); [tb(t['iron'], [(-90, y, 17), (-111, 0, 14)], 2.2, lin('#3a3633'), 8) for y in (-13, 13)]; [plank(t['wood'], (-92 + 8 * i, -W, 24), (-92 + 8 * i, W, 24), 7.4, 2.8, pick(WOOD), UP, i, 3) for i in range(24)]; blk(t['iron'], (-95, -W, 20), (96, -W + 3, 25), '#4b4540', .1, 4); blk(t['iron'], (91, -W + 1, 15), (97, W - 1, 22), '#6b6660', .2, 4)
    deckload(t, 25.4); [blk(t['paint'], (x, -W - .8, 20.6), (x + 7, -W + .4, 23.8), '#a8432c' if i % 2 else '#c9bfa6', .1, 2) for i, x in enumerate(np.arange(-90, 88, 25.3))]; snowcap(t, -88, -70, -10, W - 3, 25, 2.4); snowcap(t, 70, 92, -6, W - 3, 25, 2.4)
def tk_box(t):
    c = '#5d6b46'; chassis(t, -84, 92); [axle(t, x) for x in (-66, 42, 70)]; cabin(t, -92, c); arch(t, -66, c); [arch(t, x, '#3f3a34') for x in (42, 70)]; blk(t['wood'], (-52, -W + 1, 19), (94, W - 1, 24), '#4f4034', .1, 4); [plank(t['wood'], (-52, -W, 27 + 6 * j), (94, -W, 27 + 6 * j), 5.6, 2, pick(['#5f6b46', '#56613f']), (0, -1, 0), j, 6) for j in range(2)]
    blk(t['cloth'], (-50, -W + 11, 24), (92, W - 2, 76), '#1c1d17', .02, 4)
    def canvas(x0, x1):
        n = int((x1 - x0) / 1.6); s_ = np.linspace(0, 1, 46); A, B = np.meshgrid(np.linspace(x0, x1, n), s_, indexing='ij'); a = B * math.pi; y = -np.cos(a) * (W + .6); y = np.clip(y * 1.35, -W - .6, W + .6); z = np.where(B < .5, 1, 1) * 0 + 37 + 45 * np.clip(np.sin(a) * 1.5, 0, 1) ** .55; z = np.where(z > 80, 80 + (z - 80) * .5, z); sag = 1.7 * np.abs(np.sin((A - x0) / 24.3 * math.pi)) ** .7; fold = .7 * noise(A * .16, z * .05, 0, 9); V, F = grid(A, y + (1.7 - sag) * np.sign(y) * -.0 - np.where(y < -W * .7, 1.6 - sag + fold, 0), z - np.where(z > 74, 1.7 - sag, 0) * 1.4); t['cloth'].add(V, F, lin('#6f6d4c'))
    canvas(-52, -12); canvas(44, 95); blk(t['cloth'], (-13, -W + 2, 70), (45, W, 81), '#6a6848', .3, 6); cyl(t['cloth'], (-13, -W - 1.6, 70), (45, -W - 1.6, 70), 4.2, '#64623f', 16); [tb(t['bag'], [(x, -W - 6, 73), (x, -W - 5.6, 66), (x, -W - 1, 64)], .7, lin('#2f2a22'), 6) for x in (-2, 16, 34)]; stock(t, -11, 45, 37, -W + 6, 2)
    blk(t['iron'], (90, -W + 2, 13), (97, W - 2, 19), '#6b6660', .3, 4); snowcap(t, -88, -60, -W + 3, W - 3, 69, 4.4); snowcap(t, -48, 92, -W + 9, W - 7, 81, 4.)
# ---------- 底图 ----------
BX = (-1176.5, -378.3, 1176.5, 283.5)      # 3200×900，车轮着地在画面 y≈397
def deck(G, y0=-92, z=14., cols=WOOD, w=21., y1=-960):
    """近处的木板台，板子往里铺；前沿一根大梁、几根桩"""
    for x in np.arange(-1190, 1200, w):
        y = y0 + R(-3, 3)
        while y > y1: l = R(90, 210); plank(G['wood'], (x, y, z - 1.6), (x + R(-.5, .5), max(y - l, y1 - 30), z - 1.6 + R(-.7, .7)), w * .94, 3.4, pick(cols) * R(.62, 1.02), UP, int(rng.integers(999)), 5); y -= l + .8
    blk(G['wood'], (-1190, y0 - 2, z - 15), (1190, y0 + 7, z - 3), '#4d3e30', .1, 9); [cyl(G['wood'], (x, y0 + 4, -60), (x, y0 + 4, z + 1), 6.5, '#44372b', 14) for x in np.arange(-1150, 1200, 118)]
def eave_lamp(G, x, y, z, e=2.2e5): e *= 14; cyl(G['iron'], (x, y, z), (x, y, z + 14), .5, '#1d1b1a', 6); lathe(G['paint'], (x, y, z - 5), [(0, 8.4), (3, 7), (6, 1.6)], '#39443c', 24); lathe(G['beam'], (x, y, z - 9.4), [(0, .4), (.8, 3), (4.4, 3.8)], lin('#ffc476') * .3, 14); lamp((x, y - 4, z - 13), e, (1, .66, .33), 5)
def pine(g, h, sd):       # 跟白水坝的松树同一种长法（dam.py）
    r = np.random.default_rng(sd); tb(g['wood'], [(0, 0, -3), (0, 0, h * .5), (.8, 0, h)], [.035 * h, .022 * h, .007 * h], lin('#493528'), 8)
    for j in range(12):
        n = 24; a = np.arange(n) * math.tau / n + r.random(); q = j / 12; w = h * (.19 * (1 - q) ** .74 + .019) * r.uniform(.77, 1.13); d = w * r.uniform(.67, 1.17, n) * np.where(np.arange(n) % 2, .76, 1.); z = h * (.125 + .82 * q); P = np.c_[d * np.cos(a), d * np.sin(a), z - d * .36 + r.uniform(-.023, .02, n) * h]; m = P * (.52, .52, 1) + (0, 0, h * .064); i = np.arange(n); b = (i + 1) % n
        g['leaf'].add(np.vstack([P, m, [[0, 0, z + h * .116]]]), np.vstack([np.c_[i, b, b + n], np.c_[i, b + n, i + n], np.c_[i + n, b + n, np.full(n, 2 * n)]]), lin(['#294538', '#314a3b', '#405643', '#394c3b'][sd % 4]) * r.uniform(.73, 1.28) * (1 + .24 * q))
def firs(G, L):
    for i, (x, y, z, h) in enumerate(L): t = {k: Geo() for k in G}; pine(t, h, 40 + i); [G[k].merge(v, None, (x, y, z)) for k, v in t.items() if v.n]
def woods(G, L, col=('#3d4a2c', '#4b5130', '#5b5230')):
    for i, (x, y, z, h) in enumerate(L): t = {k: Geo() for k in G}; TH.tree(t, h, sd=70 + i, leaves=1100, col=col); [G[k].merge(v, None, (x, y, z)) for k, v in t.items() if v.n]
def tiles(G, x0, x1, y, z, d, c):   # 一面往前斜的瓦楞顶
    n = int((x1 - x0) / 44)
    for i in range(n): corr(G['tin' if 'tin' in G else 'paint'], (x0 + 44 * i, y, z), fr((1, 0, 0), (0, 1, d)), 45, 66, pick(c), 5.5, 1.6)
def trainb():
    G, M = start(); M['gravel'] = mat('道砟', .95, .9, .35, .3, grime=.4); G['gravel'] = Geo(); M['tin'] = mat('旧铁皮', .6, .3, .06, .3, grime=.5, metal=.2, rust=.12, stretch=(1, 1, .14)); G['tin'] = Geo(); low = lambda Y: -np.maximum(np.asarray(Y, float) - 230, 0) * .405
    X, Y = np.meshgrid(np.arange(-1210, 1212, 5.), np.r_[np.arange(-120, 330, 5.), np.geomspace(332, 1500, 40)], indexing='ij'); z = -9 + 3 * fbm(X * .05, Y * .05, 0, 4) + low(Y); k = np.clip(np.minimum(np.abs(Y), np.abs(Y - 92)) / 42, 0, 1) ** 3; z = z + 3.4 * (1 - k); V, F = grid(X, Y, z); G['soil'].add(V, F, mx(L3('#6b655c'), L3('#5a5138'), np.clip(k + .3 * fbm(X * .02, Y * .02, 0, 8), 0, 1)).reshape(-1, 3))
    for i in range(15000): x = R(-1200, 1200); y = [0, 92][rng.integers(2)] + rng.normal(0, 21); s = R(1.4, 3.4); V, F = stone((s * 1.3, s, s * .8), .6, 2, .1, i); G['gravel'].add(V @ rot(0, 0, R(0, 6)).T + (x, y, -5.6 + R(-1, .6)), F, pick(['#77766f', '#61615d', '#87857c', '#53534f']))
    for y in (0, 92):
        for x in np.arange(-1200, 1210, 21): blk(G['wood'], (x - 5.4, y - 33, -9), (x + 5.4 + R(-1, 1), y + 33, -4), pick(['#4a3b2e', '#54432f', '#3e332a']), .12, 3)
        for s_ in (-17, 17): blk(G['iron'], (-1200, y + s_ - 1.4, -4), (1200, y + s_ + 1.4, 0), '#8a7f74' if y == 0 else '#5b4335', .2, 3)
    # 货棚：砖砌的站台、铁皮墙、几扇大推拉门、前头一排柱子挑着檐
    x0, x1 = -1190, 470; blk(G['brick'], (x0, 146, -14), (x1, 330, 15), '#5a4438', .02, 6); blk(G['conc'], (x0, 141, 13), (x1 + 6, 330, 18), '#8f8d86', .1, 9)
    for i in range(int((x1 - x0) / 46)): corr(G['tin'], (x0 + 46 * i, 214, 18), FL, 47, 104, pick(['#3d4648', '#434b46', '#4a4d4a', '#363f45', '#4b4f43', '#3f4a48']), 5.5, 1.7)
    for x in (-930, -560, -180, 215): blk(G['iron'], (x - 44, 209, 18), (x + 44, 213, 92), '#2a2320', .02, 3); [plank(G['wood'], (x - 40 + 11.6 * i, 207, 19), (x - 40 + 11.6 * i, 207, 89), 11, 3, pick(['#54633f', '#4d5a3a', '#5f6e48']), (0, -1, 0), i, 5) for i in range(5)]; plank(G['iron'], (x - 60, 206, 93), (x + 74, 206, 93), 4, 4, lin('#3a3633'), (0, -1, 0), 1, 4); lamp((x + 24, 236, 60), 3e5, (1, .62, .3), 8)
    for x in np.arange(x0 + 20, x1, 124): plank(G['wood'], (x, 152, 18), (x, 152, 112), 8, 8, lin('#5b4938'), (0, 1, 0), int(x), 5); [plank(G['wood'], (x, 152, 92), (x + s_ * 22, 152, 112), 4.6, 4.6, lin('#5b4938'), (0, 1, 0), 3, 4) for s_ in (-1, 1)]
    blk(G['wood'], (x0, 147, 110), (x1, 157, 118), '#4d3e30', .1, 9); tiles(G, x0, x1, 138, 117, .36, ['#555b5c', '#4e5452', '#60625f', '#5b5048']); blk(G['iron'], (x0, 134, 113), (x1, 139, 118), '#3b3632', .2, 9)
    [eave_lamp(G, x, 146, 98, 1.7e5) for x in np.arange(x0 + 82, x1, 248)]
    for i in range(34): x = R(x0, x1 - 20); (crate(G, (x, R(166, 196), 18 + 0 * i), (R(18, 30), R(14, 20), R(12, 20)), R(-.1, .1), ['#8a7257', '#6c6443', '#7a5a3c'][i % 3]) if i % 3 else drumcan(G, (x, R(164, 190), 18), pick(PAINT) if 0 else '#4f6448', 7, 20))
    # 右头：信号杆、水塔、枕木垛、停着的旧货车
    for x, h, c in ((560, 176, 1), (-0, 0, 0)):
        if h: cyl(G['iron'], (x, 60, -8), (x, 60, h), 2.6, '#4a4643', 14); [cyl(G['iron'], (x - 5, 56, z), (x + 5, 56, z), .7, '#4a4643', 6) for z in np.arange(8, h - 10, 9)]; blk(G['paint'], (x - 2, 55, h - 12), (x + 40, 57, h - 3), '#a8432c', .1, 3); blk(G['paint'], (x - 9, 54, h - 18), (x - 1, 60, h - 1), '#23211f', .2, 4); cyl(G['beam'], (x - 5, 53.6, h - 6), (x - 5, 53, h - 6), 2.8, lin('#ff5a34') * .16, 18); lamp((x - 5, 48, h - 6), 3e4, (1, .3, .15), 3)
    t = {k: Geo() for k in G}; tr_box(t); [G[k].merge(v, None, (720, 92, 0)) for k, v in t.items() if v.n]; t = {k: Geo() for k in G}; tr_flat(t); [G[k].merge(v, None, (930, 92, 0)) for k, v in t.items() if v.n]
    for j in range(6): [blk(G['wood'], (600 + 9 * i, 38 - 0 * j, -8 + 8 * j), (607.6 + 9 * i, 86 - 40, 0 + 8 * j), pick(['#4a3b2e', '#54432f']), .1, 3) for i in range(6 - j % 2)]
    lathe(G['paint'], (1010, 250, 66), [(0, 42), (2, 44), (50, 44), (52, 46), (66, 24), (74, 2)], '#6a4636', 48); [lathe(G['iron'], (1010, 250, z), [(0, 44.8), (3, 44.8)], '#3b3632', 48) for z in (76, 92, 107)]; [plank(G['iron'], (1010 + sx * 30, 250 + sy_ * 26, -20), (1010 + sx * 27, 250 + sy_ * 24, 68), 6, 6, lin('#4a4643'), (0, 1, 0), 1, 4) for sx in (-1, 1) for sy_ in (-1, 1)]; [tb(G['iron'], [(1010 - s_ * 29, 224, 4), (1010 + s_ * 27, 224, 60)], 1.3, lin('#4a4643'), 6) for s_ in (-1, 1)]; tb(G['iron'], [(970, 240, 74), (944, 200, 74), (936, 180, 70), (934, 172, 52)], 3.2, lin('#4a4643'), 12)
    woods(G, [(480 + 38 * i + R(-20, 20), 420 + R(-60, 160), float(low(470)) - 6, R(70, 128)) for i in range(20)] + [(-1190 + 70 * i + R(-24, 24), 460, float(low(460)) - 6, R(120, 168)) for i in range(23)]); x, y = rng.uniform(-1190, 1190, 2600), rng.uniform(40, 400, 2600); k = (np.abs(y - 92) > 38) & ((x > 480) | (y < 140)); TH.blades(G['grass'], np.c_[x[k], y[k], np.full(k.sum(), -8.) + low(y[k])], 9, .4, ['#6d6a42', '#7d6f48', '#57593a'], .35, 4)
    for i in range(3): x = 640 + 170 * i; cyl(G['wood'], (x, 330, -30), (x, 330, 130), 3, '#40352b', 10); blk(G['wood'], (x - 19, 327, 118), (x + 19, 331, 122), '#40352b', .1, 3)
    for z in (124,): [rope(G, (640 + 170 * i + s_, 328, z), (640 + 170 * (i + 1) + s_, 328, z), 14, .45, '#1d1b1a') for i in range(3) for s_ in (-16, 16)]
    deck(G); light(.62, (.50, .64, 1.), 2.4, (1., .66, .42), (-.62, -.44, .34), .12); [lamp((x, -40, 120), 7e5, (1, .74, .46), 10) for x in (-620, -120, 380, 860)]; show('trainb', G, M, BX, 1.36, 160)
def boatb():
    G, M = start(); M['water'] = mat('水', .09, .0, .05, .12, grime=0); M['water'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .9
    X, Y = np.meshgrid(np.arange(-1210, 1212, 3.4), np.arange(-130, 300, 1.7), indexing='ij'); z = -5 + .62 * fbm(X * .018, Y * .10, 0, 3) + .30 * fbm(X * .06, Y * .33, 0, 9); V, F = grid(X, Y, z); G['water'].add(V, F, mx(L3('#20332f'), L3('#33443a'), ss(-60, 280, Y)).reshape(-1, 3))
    low = lambda Y: -np.maximum(np.asarray(Y, float) - 300, 0) * .40
    X, Y = np.meshgrid(np.arange(-1210, 1212, 7.), np.r_[np.arange(262, 420, 5.), np.geomspace(424, 1500, 40)], indexing='ij'); e = 286 + 16 * fbm(X * .006, 0, 0, 3); z = -14 + 22 * ss(0, 46, Y - e) + 5 * fbm(X * .03, Y * .03, 0, 6) + low(Y); V, F = grid(X, Y, z); G['soil'].add(V, F, mx(L3('#4a4334'), L3('#565a38'), ss(8, 34, Y - e)).reshape(-1, 3))
    for i in range(300): x = R(-1200, 1200); s = R(4, 15); V, F = stone((s * 1.5, s, s * .8), .6, 4, .14, i); G['conc'].add(V + (x, 278 + 16 * float(fbm(x * .006, 0, 0, 3)) + R(-7, 9), -5 + R(0, 4)), F, pick(['#6b675e', '#57544d', '#7a7468']))
    woods(G, [(x + R(-20, 20), 380 + R(-40, 150), 2 + float(low(420)), R(70, 138)) for x in np.r_[np.arange(-1190, -240, 33), np.arange(310, 1200, 34)]] + [(x + R(-20, 20), 470, 2 + float(low(470)), R(110, 156)) for x in np.arange(-250, 330, 44)]); x, y = rng.uniform(-1190, 1190, 5200), rng.uniform(268, 330, 5200); TH.blades(G['grass'], np.c_[x, y, np.full(5200, -5.) + 14 * ss(280, 330, y)], 15, .5, ['#6f7044', '#8a7d4e', '#5a603c'], .3, 4)
    # 对岸的船坞：几间高脚木屋、一段木码头、灯
    for x, w, h, c in ((-190, 118, 58, '#5a5245'), (-40, 150, 74, '#6a4a3c'), (150, 96, 52, '#4e5a58')):
        blk(G['wood'], (x, 300, 14), (x + w, 356, 14 + h), c, .02, 4); [plank(G['wood'], (x, 298.6, 17 + 7.2 * j), (x + w, 298.6, 17 + 7.2 * j), 7, 2.4, lin(c) * R(.8, 1.2), (0, -1, 0), j, 7) for j in range(int(h / 7.2))]; [slab(G['paint'], (x - 6, 294, 14 + h - 2), fr((1, 0, 0), (0, 1, .5)), w + 12, 44, 3, lin('#4c4239'), .1, 6), slab(G['paint'], (x - 6, 363, 14 + h - 2), fr((1, 0, 0), (0, -1, .5)), w + 12, 40, 3, lin('#4c4239'), .1, 6)]
        for i in range(int(w / 34)): q = x + 20 + 34 * i; on = R(0, 1) < .62; blk(G['win'] if on else G['glass'], (q - 6, 295.6, 34), (q + 6, 297.4, 50), lin('#ffb060') * .8 if on else '#1a262b', .05, 2); [plank(G['wood'], (q + d, 295, 33), (q + d, 295, 51), 1.6, 1.6, lin('#2f2720'), (0, -1, 0), 1, 2) for d in (-6.6, 0, 6.6)]
        [cyl(G['wood'], (q, 298, -20), (q, 298, 15), 3.6, '#3a3028', 10) for q in np.arange(x + 6, x + w, 27)]
    blk(G['wood'], (-230, 272, 10), (300, 300, 14), '#5d4d3c', .1, 8); [cyl(G['wood'], (q, 274, -20), (q, 274, 22), 3.2, '#3a3028', 10) for q in np.arange(-224, 300, 34)]
    for x in (-200, -20, 130, 270): cyl(G['wood'], (x, 276, 12), (x, 276, 66), 1.8, '#3a3028', 8); eave_lamp(G, x + 7, 276, 62, 1.8e5)
    for i, x in enumerate((-880, -640, 640, 900)):      # 泊着的旧驳船
        t = {k: Geo() for k in G}; hull(t, -103, 103, lambda q: np.full_like(np.asarray(q, float), 21.4), 26, 13, 12, ['#3b4636', '#4a3b33', '#33434c', '#4c4440'][i]); (crate(t, (-30, 0, 21), (44, 26, 20)), crate(t, (24, 2, 21), (30, 24, 16), 0, '#8a7257')) if i % 2 else blk(t['cloth'], (-60, -16, 20), (50, 16, 38), '#56604a', .5, 8); [G[k].merge(v, None, (x, 196, -3)) for k, v in t.items() if v.n]
    for x in np.arange(-1130, 1180, 187): h = R(34, 58); xx = x + R(-20, 20); cyl(G['wood'], (xx, 78, -40), (xx + R(-2, 2), 78, h), 6.4, '#4a3b2e', 14); cyl(G['iron'], (xx, 78, h - 9), (xx, 78, h - 5), 6.9, '#5b4d40', 14); (cyl(G['wood'], (xx + 11, 84, -40), (xx + 9, 84, h - 8), 5.6, '#40342a', 12), rope(G, (xx + 8, 78, h - 12), (xx + 187, 78, 30), 16, .8, '#6e6350')) if rng.random() < .7 else None
    deck(G, cols=['#7a6a55', '#6b5c49', '#8a7a62', '#615443']); [(lathe(G['iron'], (x, -112, 14), [(0, 8), (2, 7), (4, 5), (12, 5), (14, 9), (18, 9), (20, 6)], '#33302d', 26), [tb(G['bag'], np.c_[x + 7 * np.cos(np.linspace(0, 6.28, 24)), -112 + 7 * np.sin(np.linspace(0, 6.28, 24)), np.full(24, 18 + 2.2 * j)], 1.5, lin('#8a7a5c'), 6) for j in range(3)]) for x in np.arange(-1070, 1190, 268)]
    light(.72, (.66, .78, .94), 2.2, (1., .80, .60), (-.62, -.40, .36), .2); [lamp((x, -40, 130), 6e5, (1, .76, .5), 10) for x in (-620, -120, 380, 860)]; show('boatb', G, M, BX, 1.36, 160)
def truckb():
    G, M = start(); low = lambda Y: -np.maximum(np.asarray(Y, float) - 230, 0) * .37
    X, Y = np.meshgrid(np.arange(-1210, 1212, 3.2), np.r_[np.arange(-130, 330, 2.4), np.geomspace(333, 1300, 60)], indexing='ij'); rut = sum(np.exp(-((Y - y - 3 * np.sin(X * .011 + y)) / 4.6) ** 2) for y in (-19, 19, 78, 112)); z = -2.4 + 3.2 * fbm(X * .02, Y * .025, 0, 4) * ss(20, 90, np.abs(Y)) + 1.3 * fbm(X * .12, Y * .12, 0, 7) - 3.4 * np.clip(rut, 0, 1) + low(Y); V, F = grid(X, Y, z); k = np.clip(rut * .95 + .55 * fbm(X * .04, Y * .05, 0, 9), 0, 1); G['snow'].add(V, F, mx(L3('#c2cfdd'), L3('#6b6259'), k * .8).reshape(-1, 3))
    # 车棚：原木柱、斜顶、里头亮着
    for x0, w, c in ((-940, 420, 0), (-330, 330, 1), (420, 360, 0)):
        blk(G['wood'], (x0, 214, 0), (x0 + w, 220, 112), '#3b3028', .02, 5); [plank(G['wood'], (x0 + 11 * i, 212, 0), (x0 + 11 * i, 212, 106), 10.6, 3, pick(['#5a4838', '#4f4032', '#665240']), (0, -1, 0), i, 5) for i in range(int(w / 11) + 1)]
        for x in np.arange(x0, x0 + w + 1, w / round(w / 100)): cyl(G['wood'], (x, 146, -6), (x, 146, 94), 5.4, '#5b4938', 14); [tb(G['wood'], [(x, 146, 74), (x + s * 20, 146, 94)], 2.8, lin('#5b4938'), 8) for s in (-1, 1)]
        cyl(G['wood'], (x0 - 16, 146, 97), (x0 + w + 16, 146, 97), 5, '#4d3e30', 12); [slab(G['wood'], (x0 - 18 + 24 * i, 132, 98), fr((1, 0, 0), (0, 1, .26)), 24.4, 74, 3.4, pick(['#4d3e30', '#56473a']), .1, 4) for i in range(int((w + 36) / 24))]
        n = int(w / 5); A, B = np.meshgrid(np.linspace(x0 - 20, x0 + w + 20, n), np.linspace(0, 1, 26), indexing='ij'); h = 9 * np.clip(np.minimum(B * 14, 1), 0, 1) ** .5 * (.8 + .4 * noise(A * .03, B * 3, 0, 5)); V, F = grid(A, 130 + 70 * B - 1.4 * noise(A * .06, 0, 0, 3), 100 + 18 * B + h); G['snow'].add(V, F, lin('#cbd8e5')); [G['snow'].add(stone((R(16, 44), 7, R(6, 11)), .9, 5, .12, i)[0] + (R(x0 - 14, x0 + w + 14), 131, 101), stone((3, 3, 3), .9, 5, .12, i)[1], lin('#d3dee9')) for i in range(int(w / 26))]
        for i in range(int(w / 9)): l = R(4, 15); q = R(x0 - 14, x0 + w + 14); tb(G['snow'], [(q, 130, 100), (q, 130, 100 - l)], [1.2, .15], lin('#b9cddd'), 6)
        [eave_lamp(G, x, 140, 84, 1.9e5) for x in np.arange(x0 + 60, x0 + w, 150)]; lamp((x0 + w / 2, 180, 70), 3.4e5, (1, .62, .3), 10)
        for i in range(int(w / 26)): x = R(x0 + 8, x0 + w - 8); (drumcan(G, (x, R(160, 196), -1), ['#6e3a2b', '#4f6448', '#3d5a66'][i % 3], 7.4, 21) if i % 2 else crate(G, (x, R(166, 196), 0), (R(18, 30), 18, R(12, 22)), R(-.1, .1), ['#8a7257', '#6c6443'][i % 4 // 2])); (SC.tire(G['rub'], (x + 14, 170, 5), 12, 8), SC.tire(G['rub'], (x + 14, 170, 13), 12, 8)) if i % 5 == 0 else None
    for i in range(26): x = [R(-60, 300), R(740, 1190), R(-1190, -840)][i % 3]; V, F = stone((R(12, 40), R(10, 26), R(7, 17)), .8, 6, .16, i); G['conc'].add(V + (x, R(120, 220), 0), F, pick(['#5d6066', '#4b4e54'])); V, F = stone((R(14, 34), R(10, 22), 8), .95, 5, .1, i); G['snow'].add(V + (x, R(120, 210), 7), F, lin('#d6e0ea'))
    for x, s in ((90, 1), (860, 1)):   # 一垛劈柴
        for j in range(7): [cyl(G['wood'], (x + 8.6 * i + 4.3 * (j % 2), 150, 4 + 7.6 * j), (x + 8.6 * i + 4.3 * (j % 2), 176, 4 + 7.6 * j), 4.2, pick(['#8a6a4a', '#7a5a3c', '#9a7a55']), 10) for i in range(16 - j % 2)]
        snowcap(G, x - 4, x + 138, 148, 178, 58, 7)
    L = [(x + R(-24, 24), 330 + R(-30, 60), float(low(340)) - 2, R(90, 150)) for x in np.arange(-1180, 1200, 74)] + [(x + R(-24, 24), 520 + R(-60, 120), float(low(540)) - 2, R(80, 130)) for x in np.arange(-1190, 1200, 52)]; firs(G, L)
    for x, y, z, h in L:       # 树上压着的雪
        for j in range(9): a, q = R(3.4, 6.1), R(.16, .92); r = h * .17 * (1 - q) ** .74; V, F = stone((h * .10 * (1.2 - q), h * .06, h * .028), .95, 3, .16, int(rng.integers(1e5))); G['snow'].add(V + (x + r * math.cos(a), y + r * math.sin(a), z + h * (.14 + .82 * q) + 1), F, lin('#a9b6c5'))
    # 山
    X, Y = np.meshgrid(np.arange(-1300, 1300, 4.), np.arange(0, 420, 4.), indexing='ij'); q = np.interp(X, [-1500, -1180, -900, -690, -420, -160, 90, 330, 560, 800, 1050, 1250, 1500], [120, 200, 130, 236, 150, 205, 120, 176, 250, 150, 214, 160, 230]); rd = 1 - np.abs(fbm(X * .006, Y * .006, 0, 3)) * 1.5; h = q * np.clip(1 - np.abs(Y - 210 - 40 * fbm(X * .004, 0, 0, 5)) / 200, 0, 1) ** 1.15 * (.62 + .42 * rd) + 9 * fbm(X * .03, Y * .03, 0, 8) + 5 * (1 - np.abs(fbm(X * .07, Y * .05, 0, 12))); h = h * .72; gx, gy = np.gradient(h, 4.); st_ = np.hypot(gx, gy); V, F = grid(X, Y + 900, h - 342); G['snow'].add(V, F, mx(L3('#c3d0de'), L3('#4a5058'), ss(.58, .92, st_ + .30 * fbm(X * .05, Y * .05, 0, 2))).reshape(-1, 3))
    deck(G, cols=['#6a5a4a', '#5c4e40', '#76654f', '#524539'])
    X, Y = np.meshgrid(np.arange(-1200, 1202, 3.), np.arange(-420, -88, 3.), indexing='ij'); k = ss(-.06, .16, fbm(X * .016, Y * .03, 0, 6, 4) + .62 * ss(-190, -96, Y) - .34); V, F = grid(X, Y, 12.6 + 5.4 * k ** .7 + 1.6 * fbm(X * .05, Y * .05, 0, 2)); G['snow'].add(V, F, lin('#b4c1cf'))
    light(.56, (.50, .66, 1.), 2.1, (1., .78, .62), (-.66, -.40, .32), .12); [lamp((x, -40, 130), 6e5, (1, .74, .46), 10) for x in (-620, -120, 380, 860)]; show('truckb', G, M, BX, 1.36, 160)
SETS = dict(tr=(tr_loco, tr_coach, tr_flat, tr_box), bo=(bo_loco, bo_coach, bo_flat, bo_box), tk=(tk_loco, tk_coach, tk_flat, tk_box))
for w_ in os.environ.get('WHAT', 'tr,bo,tk,trainb,boatb,truckb').split(','): four(w_, SETS[w_]) if w_ in SETS else globals()[w_]()
