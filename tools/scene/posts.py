"""三座新据点的墙头工位。件数、位置、大小照 wall3.py 的 parts（点点的床和碗直接用那边的），只换成当地的料，游戏里的拼法（src/walltop.js）不用动：
钢厂 旧红砖、钢梁、钢锭；盐角港 轮胎、栈板、鱼箱、缆绳；白水坝 预制块、石笼、圆木、水泥袋。
blender -P posts.py -- mill|port|dam [件名…]，再 python compile_<图>.py posts"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ARG = sys.argv[sys.argv.index('--') + 1:]; WHO = ARG[0]
if WHO == 'mill':
    from mill_wall import *
elif WHO == 'port':
    from port_wall import *
else:
    from dam_wall import *
import json, kit
from scrap import tire, bag, crate, pipe, drumcan
X0, X1, STEP, DECK, KIT = W.X0, W.X1, W.STEP, W.DECK, W.KIT
UP = (0, 0, 1); OUTX = (1, 0, 0); FRONT = (0, -1, 0)
def ring_of(n, r=(33, 37), a=2.2):        # 炮坑：半圈，朝里开口。给出每块的位置和朝向
    for t in np.linspace(-a, a, n): yield t, (-240 + r[0] * math.cos(t), r[1] * math.sin(t)), math.atan2(r[0] * math.sin(t), r[1] * math.cos(t))
def put(g, k, size, p, az, col, rd=.16, n=4, ro=.02, tilt=0):
    v, f = stone(size, rd, n, ro, int(rng.integers(1e6))); g[k].add(v @ rot(tilt, 0, az).T + np.asarray(p, float), f, lin(col) if isinstance(col, str) else col)
def rope(g, pts, r=.9, col='#a58d62'):
    tb(g['wood'], pts, r, lin(col), 7)
def sag(a, b, d, n=18): t = np.linspace(0, 1, n)[:, None]; return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t - np.c_[t * 0, t * 0, 4 * d * t * (1 - t)]

class Mill:
    def brick(g, x, y, z, az, l=10.2, w=7.6, h=4.4, top=False): put(g, 'brick', (w, l, h), (x + R(-.5, .5), y, z), az + R(-.05, .05), pick(BRICK) * R(.8, 1.18), .13, 3, .012)
    def ingot(g, p, az, l=17, w=7.4, h=6.2):        # 钢锭：上窄下宽
        v, f = cube(4); v = v * (w / 2 * 1, l / 2, h / 2) if np.abs(v).max() > .6 else v * (w, l, h); k = 1 - .13 * (v[:, 2] / h + .5); v[:, 0] *= k; v[:, 1] *= k * .5 + .5; v += .25 * fbm(v[:, 0] * .3, v[:, 1] * .3, v[:, 2] * .3 + R(0, 99))[:, None]; g['iron'].add(v @ rot(0, 0, az).T + p, f, pick(['#5b5350', '#6b5245', '#4d4a4a', '#704d3a']) * R(.85, 1.15))
    def pit(g):
        for j in range(5):
            n = 15 - (j > 3) * 2
            for i, (t, (x, y), az) in enumerate(ring_of(n, a=2.25 - .05 * j)):
                t2 = t + (.16 if j % 2 else 0)
                if t2 > 2.3 or j == 4 and rng.random() < .35 or j == 3 and rng.random() < .06: continue
                Mill.brick(g, -240 + 33 * math.cos(t2), 37 * math.sin(t2), 2.2 + 4.5 * j, math.atan2(33 * math.sin(t2), 37 * math.cos(t2)), l=11)
        for t in ((-1.1, .25) if VAR else (.7, -.35)):        # 朝外斜靠两块钢板
            a = math.atan2(33 * math.sin(t), 37 * math.cos(t)); M = np.stack([(-math.sin(a), math.cos(a), 0), (-.22 * math.cos(a), -.22 * math.sin(a), 1), (math.cos(a), math.sin(a), .22)]); slab(g['paint'], np.array([-240 + 40.5 * math.cos(t), 44.5 * math.sin(t), 0]) - M[0] * 11, M, 22, 17, 1.5, pick(PLATES), .08, 5, .012)
        crate(g, (-284, 22, 0), (18, 12, 9), 1.5, '#5b6062')
    def deck(g):
        a, b = -STEP / 2, STEP / 2
        # 工字钢搭的架子，上头铺花纹钢板，四角焊死
        for z in (3.6, 15.6): ibeam(g['iron'], (X1, a, z), (X1, b, z), 6.4, lin('#6b4836')); ibeam(g['iron'], (X0, a + 1, z), (X1, a + 1, z), 6.4, lin('#6b4836'), up=UP)
        for y in np.linspace(a + 4, b - 4, 5): ibeam(g['iron'], (X1 - 1, y, 2), (X1 - 1, y, DECK - 3), 4, lin('#574a42'))
        for x in np.linspace(X0 + 5, X1 - 5, 6): ibeam(g['iron'], (x, a + 2.4, 2), (x, a + 2.4, DECK - 3), 4, lin('#574a42'))
        blk(g['iron'], (X0 + 3, a + 6, 1), (X1 - 5, b - 1, DECK - 4), '#241f1c')
        for i in range(3):
            for j in range(3):
                c = lin(['#6a625a', '#7a4f3b', '#565c60', '#6f5845'][(i * 2 + j + VAR) % 4]) * R(.88, 1.12); w, h = (X1 - X0 + 4) / 3, STEP / 3
                slab(g['paint'], (X0 - 2 + i * w, a + j * h, DECK - 1.2), np.eye(3), w - .9, h - .9, 2, c, .05, 6, .006)
                for u in np.arange(4.5, w - 4, 6.4):
                    for v in np.arange(4.5, h - 4, 6.4): k = int(u / 6.4 + v / 6.4) % 2; blk(g['paint'], (X0 - 2 + i * w + u - (1.9 if k else .5), a + j * h + v - (.5 if k else 1.9), DECK + .7), (X0 - 2 + i * w + u + (1.9 if k else .5), a + j * h + v + (.5 if k else 1.9), DECK + 1.25), c * 1.14, .3, 2)
        slab(g['paint'], (X0 + 22 + 8 * VAR, -20 + 6 * VAR, DECK + 1.2), rot(0, 0, R(-.06, .06)), 46, 34, 1.3, lin(['#8c5035', '#4f565a', '#7b6a4c'][VAR]), .06, 6, .01)
        blk(g['paint'], (X1 - 3, a + 1, DECK + .8), (X1 + 1.4, b - 1, DECK + 2.2), '#a5802e', .1, 4, .01)        # 朝外的边漆一道黄
    def amm(g):
        crate(g, (X0 + 16, -4, DECK), (20, 12, 9), 0, '#5b6062'); crate(g, (X0 + 17, -4, DECK + 9), (18, 11, 8), 0, '#7a5a3a')
        for j in range(3):
            for i in range(3 - j): Mill.ingot(g, (X1 - 8, (i - (2 - j) / 2) * 9.2, DECK + 3.4 + 6 * j), 0, l=8.4, w=17, h=5.8)
    def step(g):
        for i in range(3):
            x = X0 - 16 + i * 5.6; slab(g['paint'], (x - 3, -8, 4 + i * 6), np.eye(3), 6.4, 16, 1.8, lin('#6f665c'), .08, 4)
            for y in (-7, 7): ibeam(g['iron'], (x, y, 0), (x, y, 4 + i * 6), 2.6, lin('#5d4a3a'))
    def gap(g):
        for j in range(2):
            for i in range(3 - j): Mill.brick(g, -5, (i - (2 - j) / 2) * 10.8, 2.2 + 4.5 * j, 0, l=10.4, w=8.6)
    def col(g):
        for j in range(5): [Mill.brick(g, -5 + (s * 2.7 if j % 2 else 0), (0 if j % 2 else s * 2.7), 2.2 + 4.5 * j, 1.57 * (j % 2 == 0) , l=10.6, w=5) for s in (-1, 1)]
        if VAR != 1: slab(g['iron'], (-11.5, -6.5, 22.2), rot(0, 0, R(-.1, .1)), 13, 13, 1.7, lin('#5d5048'), .1, 4)
    def rail(g):
        a, b = -18.4, 18.4
        for y in (a + 1, b - 1): ibeam(g['iron'], (-5, y, -2), (-5, y, 22), 3.6, lin('#6b4c39'))
        for z in (9, 19): pipe(g['iron'], (-5, a - 2, z + R(-.8, .8)), (-5, b + 2, z + R(-.8, .8)), 1.5)
        if VAR == 1: slab(g['paint'], (-3.2, a + 5, 2), B @ rot(R(-.05, .05), 0, 0).T, 25, 14, 1.5, lin('#8c5035'), .07, 5, .012)
        if VAR == 2: [pipe(g['iron'], (-5, y, 1), (-5, y, 19), .9) for y in np.linspace(a + 6, b - 6, 5)]

class Port:
    def tyre(g, x, y, z, r=8.7, w=6.3): tire(g['rub'], (x + R(-.5, .5), y + R(-.5, .5), z), r, w, rot(R(-.03, .03), R(-.03, .03), R(0, 6)))
    def box(g, p, s, c, az=0):        # 塑料鱼箱：上口宽一点，四面有提手孔
        w, d, h = s; M = rot(0, 0, az); c = lin(c); p = np.asarray(p, float)
        for (u0, v0), (u1, v1) in (((-w, -d), (w, -d)), ((w, -d), (w, d)), ((w, d), (-w, d)), ((-w, d), (-w, -d))):
            A, Z = np.meshgrid(np.linspace(0, 1, 12), np.linspace(0, 1, 6), indexing='ij'); k = .46 + .04 * Z; V, F = grid((u0 + (u1 - u0) * A) * k, (v0 + (v1 - v0) * A) * k, Z * h); g['paint'].add(V @ M.T + p, F, c); g['paint'].add(V @ M.T + p, F[:, ::-1], c * .6)
            q = np.array([[u0, v0, h], [u1, v1, h]], float) * (.5, .5, 1); tb(g['paint'], q @ M.T + p, .9, c * 1.2, 6)
        V, F = grid(*np.meshgrid(np.linspace(-w * .48, w * .48, 9), np.linspace(-d * .48, d * .48, 9), indexing='ij'), np.full((9, 9), h * .72) + .5 * rng.random((9, 9))); g['soil'].add(V @ M.T + p, F, lin('#8a7a5c'))
    def pit(g):
        for j in range(3):
            for i, (t, (x, y), az) in enumerate(ring_of(8 - j, (33, 38), 2.1 - .17 * j)):
                Port.tyre(g, x, y, 3.3 + 6.2 * j)
        t = np.linspace(-1.9, 1.9, 70); rope(g, np.c_[-240 + 33 * np.cos(t), 38 * np.sin(t), 20.6 + .9 * np.sin(t * 14)], 1.5)
        # 一圈缆绳盘在边上
        for k in range(4): u = np.linspace(0, math.tau, 40); rope(g, np.c_[-282 + (8 - .9 * k) * np.cos(u), 24 + (8 - .9 * k) * np.sin(u), 1.4 + 2.2 * k + 0 * u], 1.35, '#8f8b62' if VAR else '#a58d62')
    def deck(g):
        a, b = -STEP / 2, STEP / 2
        # 两层栈板垫底，上头铺从箱子上割下来的侧板
        blk(g['iron'], (X0 + 5, a + 7, 1), (X1 - 6, b - 1, DECK - 5), '#1f1c19')
        for j in range(2):
            z = 1 + 9.4 * j
            for y in np.linspace(a + 5, b - 5, 4): [blk(g['wood'], (x - 5, y - 4.4, z + 1.6), (x + 5, y + 4.4, z + 6.6), pick(WOOD), .1, 3) for x in (X1 - 5, X0 + 6)]
            for x in np.linspace(X0 + 7, X1 - 7, 4): blk(g['wood'], (x - 5, a + 1, z + 1.6), (x + 5, a + 9, z + 6.6), pick(WOOD), .1, 3)
            for dz in (0, 6.8): plank(g['wood'], (X1 + R(-.5, .5), a, z + dz + .8), (X1 + R(-.5, .5), b, z + dz + .8), 9, 2, pick(WOOD), UP, j, 6); plank(g['wood'], (X0, a + 4, z + dz + .8), (X1 + 1, a + 4, z + dz + .8), 8, 2, pick(WOOD), UP, j, 6)
        c = lin(FADE[(1, 3, 0)[VAR]])
        corr(g['box'], (X0 - 2, a + 1, DECK - .9), np.eye(3), 64, STEP - 2, c, 8.6, 1.5, dent=.8); corr(g['box'], (X0 + 61, a + 3, DECK - .5), np.eye(3), 42, STEP - 5, lin(FADE[(4, 6, 2)[VAR]]), 8.6, 1.5, dent=.8)
        for y in (a + 11, b - 12): plank(g['wood'], (X0 - 5, y, DECK + 1.3), (X1 + 3, y + R(-1, 1), DECK + 1.3), 7.6, 2.2, pick(WOOD), UP, int(y), 6)
        slab(g['paint'], (X0 + 20 + 6 * VAR, -18, DECK + 1), rot(0, 0, R(-.05, .05)), 50, 33, 1.3, lin(['#5b6062', '#6a5a4e', '#54585a'][VAR]), .06, 6, .01)
    def amm(g):
        for j, c in enumerate(('#47687a', '#9a5a38')): Port.box(g, (X0 + 16, -4, DECK + 8.6 * j), (20, 13, 8.2), c, R(-.05, .05))
        Port.box(g, (X1 - 9, 0, DECK), (13, 24, 8), '#4f6b57'); Port.box(g, (X1 - 9, R(-1, 1), DECK + 8.2), (13, 23, 7.6), '#47687a', R(-.05, .05))
    def step(g): [blk(g['wood'], (X0 - 19 + i * 5.6, -8, 0 + 6 * i), (X0 - 13 + i * 5.6, 8, 5.4 + 6 * i), pick(WOOD), .08, 4) for i in range(3)]; [plank(g['wood'], (X0 - 16 + i * 5.6, -9, 6 + i * 6), (X0 - 16 + i * 5.6, 9, 6 + i * 6), 6.6, 1.8, lin('#4f6b78'), UP, i, 4) for i in range(3)]
    def gap(g):
        for s in (-1, 1): Port.tyre(g, -5, s * 8.3, 3.3, 8.2, 6.2)
        if VAR == 2: rope(g, sag((-5, -14, 7.4), (-5, 14, 7.4), .8), 1.4)
    def col(g):
        if VAR == 1: drumcan(g, (-5, 0, 0), '#3f6070', 6.4, 19); return
        for j in range(3): Port.tyre(g, -5, 0, 3.2 + 6.2 * j, 7.4, 6.1)
    def rail(g):
        a, b = -18.4, 18.4
        for y in (a + 1, b - 1): pipe(g['iron'], (-5, y, -2), (-5 + R(-.6, .6), y, 22), 1.9); tb(g['wood'], [(-5, y, 17), (-5, y, 20)], 2.6, lin('#a58d62'), 8)
        for z in (11, 19): rope(g, sag((-5, a, z), (-5, b, z), 2.4 + R(0, 1)), 1.15)
        if VAR == 1:        # 一张旧渔网
            for y in np.linspace(a + 2, b - 2, 9): tb(g['wood'], sag((-4.6, y, 17.5), (-4.6, y + 4, 1), 0, 6), .3, lin('#6e7a5e'), 5); tb(g['wood'], sag((-4.6, y, 17.5), (-4.6, y - 4, 1), 0, 6), .3, lin('#6e7a5e'), 5)
        if VAR == 2:
            u = np.linspace(0, math.tau, 30); tb(g['bag'], np.c_[-2.6 + 0 * u, 6.6 * np.cos(u), 9 + 6.6 * np.sin(u)], 1.9, lin('#b5643c'), 9)

class Dam:
    GREY = ['#85837b', '#918e84', '#77776f', '#8b887c']
    def lump(g, p, s, az, c=None): put(g, 'conc', s, p, az + R(-.03, .03), (lin(c) if c else pick(Dam.GREY)) * R(.88, 1.1), .1, 6, .012)
    def cage(g, p, s, az):        # 石笼：铁丝网兜着碎石
        w, d, h = s; M = rot(0, 0, az); p = np.asarray(p, float); pts = np.c_[rng.uniform(-.43, .43, 64) * w, rng.uniform(-.43, .43, 64) * d, rng.uniform(.1, .9, 64) * h] @ M.T + p
        rocks(g['rock'], pts, rng.uniform(3.2, 5.6, 64), GRANITE)
        L = lambda a, b: cyl(g['iron'], tuple(np.array(a, float) * (w / 2, d / 2, h) @ M.T + p), tuple(np.array(b, float) * (w / 2, d / 2, h) @ M.T + p), .24, '#a8a296', 5)
        for s_ in (-1, 1):
            for t in np.linspace(-1, 1, 4): L((s_, t, 0), (s_, t, 1)); L((t, s_, 0), (t, s_, 1)); L((t, -1, 1), (t, 1, 1)); L((-1, t, 1), (1, t, 1))
            for z in (.04, .36, .68, 1): L((s_, -1, z), (s_, 1, z)); L((-1, s_, z), (1, s_, z))
    def pit(g):
        if VAR == 0:
            for j in range(2):
                for i, (t, (x, y), az) in enumerate(ring_of(8 - j, (33, 37.5), 2.05 - .2 * j)): Dam.lump(g, (x, y, 5.1 + 10 * j), (9.6, 17.4 - j, 9.7), az); tb(g['iron'], np.c_[x + 2 * np.cos(np.linspace(0, 3.14, 7)), np.full(7, y), 10 + 10 * j + 2 * np.sin(np.linspace(0, 3.14, 7))], .6, lin('#704531'), 5) if j else None
        else:
            for i, (t, (x, y), az) in enumerate(ring_of(7, (33, 37.5), 1.98)): Dam.cage(g, (x, y, 0), (11.5, 19, 12 if i in (0, 6) else 17.5), az)
        crate(g, (-284, 22, 0), (18, 12, 9), 1.5, '#6c6443')
    def deck(g):
        a, b = -STEP / 2, STEP / 2
        # 圆木码的座子，上头铺预制板，当中嵌一块铁箅子
        blk(g['iron'], (X0 + 6, a + 8, 1), (X1 - 7, b - 1, DECK - 5), '#1f1c19')
        for j in range(3):
            z = 3.4 + 6.1 * j; e = 2.6 * (j % 2)
            cyl(g['wood'], (X1 - 2.6, a, z), (X1 - 2.6, b, z), 3.3, pick(CEDAR), 14); cyl(g['wood'], (X0 - 2 + e, a + 3.4, z), (X1 + 3 - e, a + 3.4, z), 3.3, pick(CEDAR), 14)
            for x in (X0 + 9, X1 - 12): cyl(g['wood'], (x, a - 1.6 + e * .5, z + 3), (x, a + 14, z + 3), 2.9, pick(CEDAR), 12) if j < 2 else None
        n = 3
        for i in range(n):
            w = (X1 - X0 + 7) / n; Dam.lump(g, (X0 - 3 + (i + .5) * w, 0, DECK - 1.2), (w - 1, STEP - 1.4, 4.2), 0)
            for s_ in (-1, 1): u = np.linspace(0, math.pi, 7); tb(g['iron'], np.c_[X0 - 3 + (i + .5) * w + 2.4 * np.cos(u), np.full(7, s_ * 31), DECK + .6 + 1.6 * np.sin(u)], .55, lin('#704531'), 5)
        x0, y0, w, d = X0 + 26 + 5 * VAR, -19, 46, 36; blk(g['iron'], (x0, y0, DECK + .5), (x0 + w, y0 + d, DECK + 1.1), '#2a2522')
        for u in np.arange(0, w + 1, 4.6): blk(g['iron'], (x0 + u - .8, y0, DECK + 1), (x0 + u + .8, y0 + d, DECK + 2.2), '#735241')
        for v in (0, d / 2, d): blk(g['iron'], (x0 - 1, y0 + v - 1, DECK + .9), (x0 + w + 1, y0 + v + 1, DECK + 2.4), '#6a4a3a')
    def amm(g):
        crate(g, (X0 + 16, -4, DECK), (20, 12, 9), 0, '#5d5f49'); crate(g, (X0 + 17, -4, DECK + 9), (18, 11, 8), 0, '#6c6443')
        for j in range(3): bag(g['bag'], (X1 - 8, R(-1, 1), DECK + 4 + 6.2 * j), 1.57 * (j % 2) + R(-.1, .1), .98); g['bag'].C[-1][:, :3] = lin('#8f8d86') * R(.9, 1.1)
    def step(g): [Dam.lump(g, (X0 - 16 + i * 5.6, 0, 3 + 3 * i), (6.6, 17, 6 + 6 * i), 0) for i in range(3)]
    def gap(g): [Dam.lump(g, (-5, s * 8.4, 4), (9, 16, 8), 0) for s in (-1, 1)] if VAR < 2 else Dam.cage(g, (-5, 0, 0), (9.5, 32, 8.4), 0)
    def col(g):
        if VAR == 2: Dam.cage(g, (-5, 0, 0), (10.5, 11.5, 20), 0); return
        for j in range(2): Dam.lump(g, (-5, 0, 5 + 10 * j), (10.4, 11.4, 9.7), R(-.06, .06))
    def rail(g):
        a, b = -18.4, 18.4
        for y in (a + 1, b - 1): cyl(g['wood'], (-5, y, -2), (-5 + R(-.6, .6), y, 22), 2.3, pick(CEDAR), 10)
        for z in (9, 19): cyl(g['iron'], (-5, a - 2, z + R(-.8, .8)), (-5, b + 2, z + R(-.8, .8)), 1.05, '#6f4029', 7)
        if VAR: [cyl(g['iron'], (-5, y, 0), (-5 + R(-.5, .5), y, 21 + R(-2, 3)), .7, '#6f4029', 6) for y in np.linspace(a + 5, b - 5, 6)]
        if VAR == 2: slab(g['wood'], (-3, a + 5, 1.5), B @ rot(R(-.05, .05), 0, 0).T, 24, 13, 1.6, lin('#8a6b46'), .05, 5, .01)

SET = dict(mill=Mill, port=Port, dam=Dam)[WHO]
json.dump({n: b for n, (_, b) in KIT.items()}, open(os.path.join(OUT, 'wp.json'), 'w'))
for n in ARG[1:] or KIT:
    N, box = KIT[n]
    for VAR in range(N):
        g, m = (fresh if WHO == 'port' else start)(700 + VAR * 7 + len(n))
        if WHO == 'port': paints(g, m)
        if WHO == 'dam': g, m = begin_dam(700 + VAR * 7 + len(n))
        g = blank(m); getattr(SET, n, None) and getattr(SET, n)(g) or n in ('nest', 'bowl') and (setattr(W, 'VAR', VAR), getattr(W, n)(g)); place(g, n, m)
        q = bpy.data.materials.new('素地'); q.use_nodes = True; p = q.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.24, .23, .21, 1); p.inputs['Roughness'].default_value = 1.
        G0 = Geo(); G0.add([(-600, -400, 0), (2, -400, 0), (2, 400, 0), (-600, 400, 0)], [(0, 1, 2, 3)]); F0 = G0.obj('素地', q, False)
        sky(.62, 2.6, KD, .6); f = f'wp_{n}{VAR}'; shoot(f + '_1', box, K, 14 if TEST else 80)
        F0.hide_render = True; override('w'); shoot(f + '_a', box, K, 24, raw=True); override(None); normals(f + '_n', box, K / 2); season(f + '_m', box, K / 2); F0.hide_render = False
        bake(f + '_1', box, K, KD)
