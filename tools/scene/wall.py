"""临时拼起来的城墙（废土）：face = 朝丧尸那一面，从地面到加满的高度，游戏里按现在的高度截；top = 墙头，跟着高度往上走"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scrap import *
TEST = float(os.environ.get('T', 0)); K = TEST or 2.4; SPP = 24 if TEST else 80
WD, Y0, Y1, HT = 152, -840, 336, 436
UP, OUTX = (0, 0, 1), (1, 0, 0); B0 = fr((0, 1, 0), (0, 0, 1))        # 外皮：u 沿墙往远处，v 朝上，n 朝丧尸
P3 = lambda o, y, z: np.array([o, y, z], float)
def tyres(G, y0, y1, z0, z1):
    for i, z in enumerate(np.arange(z0 + 4.4, z1, 8.6)):
        for y in np.arange(y0 + 12 * (i % 2), y1, 25): tire(G['rub'], P3(-6 + R(-1, 2), y + R(-1, 1), z), 12.6, 8.8, rot(R(-.05, .05), R(-.05, .05), R(0, 6)))
def tins(G, y0, y1, z0, z1, o=1.):
    y = y0
    while y < y1: w = min(R(34, 62), y1 - y + 3); c = pick(['#8d908e', '#7f8a8c', '#9a8f84', '#86725f', '#6d5a4a', '#5b7078']); h = z1 - z0 + R(-3, 6); corr(G['paint'], P3(o + R(0, 2.4), y, z0 + R(-3, 1)), B0 @ rot(R(-.03, .03), 0, 0).T, w, h, c, 4.6, 1.7, trap=False); y += max(w - 4, 6)
def lego(G, y0, y1, z0, z1):
    y = y0
    while y < y1: w = R(30, 36); slab(G['conc'], P3(-4 + R(-1, 1.6), y, z0), B0, w - 1, z1 - z0 - .8, 10, pick(CONC), .14, 6, .02, .05); [slab(G['conc'], P3(1.6, y + w * e - 1.4, z0 + (z1 - z0) * .5), B0, 3, 7, 1.5, lin('#55524c')) for e in (.5,)]; y += w
def sleepers(G, y0, y1, z0, z1):
    for z in np.arange(z0 + 3.4, z1, 6.75):
        y = y0 - R(0, 50)
        while y < y1: w = R(70, 100); plank(G['wood'], P3(0 + R(-.6, 1), max(y, y0), z), P3(R(-.6, 1), min(y + w, y1), z), 6.2, 6, pick(['#5a4636', '#66503c', '#4b3b2f']), OUTX, int(z), 7, al=.2 * rng.random()); y += w + 1
def crushed(G, y0, y1, z0, z1):
    y = y0
    while y < y1:
        car(G, P3(-15, y + 42, z0 + 1), math.pi / 2 + (math.pi if rng.random() < .5 else 0), sq=.36, wheels=False); car(G, P3(-15, y + 40 + R(-6, 6), z0 + 13.6), math.pi / 2, sq=.36, wheels=False); y += 86
def plates(G, y0, y1, z0, z1):
    y = y0
    while y < y1:
        w = min(R(40, 72), y1 - y + 1); o = R(.5, 2.4); slab(G['paint'], P3(o, y, z0 + R(-2, 1)), B0 @ rot(R(-.02, .02), 0, 0).T, w - .6, z1 - z0 + R(-1, 4), 1.6, pick(['#6b6f70', '#5e6264', '#75706a', '#6a5a4e', '#7b5b45']), .1, 8, .01)
        for a in np.arange(4, w - 2, 9):
            for z in (z0 + 3, z1 - 3): V, F = stone((1.8, 1.8, 1.8), .9, 3, 0); G['iron'].add(V + P3(o + 1, y + a, z), F, lin('#807a70'))
        y += w
def cans(G, y0, y1, z0, z1, cols=('#7a3b2c', '#3d5a66', '#8a7340', '#4f6448', '#8b8578', '#6b4a38')):
    y = y0; k = int(rng.integers(6))
    while y < y1: container(G, P3(-24 + R(-1, 2), y + 63, z0), col=cols[k % 6], az=math.pi if k % 2 else 0); y += 128; k += 1
def base(G, y0, y1):
    """最底下：预制的混凝土挡板，一块块立着，歪的、缺角露钢筋的，拿铁皮钢板补"""
    y = y0; k = 0
    while y < y1:
        w = R(25, 28); k += 1; h = 112 + R(-5, 0); o = R(-1, 2.4); c = pick(CONC); bad = k % 7 == 3; M = B0 @ rot(R(-.012, .012), R(-.02, .02), 0).T; hh = h * R(.55, .75) if bad else h
        slab(G['conc'], P3(o - 5, y, -8), M, w - .9, hh + 8, 10, c, .1, 9, .012); slab(G['conc'], P3(o - 1, y, -8), M, w - .9, 20, 17, c * .92, .25, 7, .02, .1)
        for e in (.28, .72): slab(G['conc'], P3(o + .4, y + w * e - 2, hh * .55), M, 4, 9, .8, lin('#4a4742'), .3, 2)
        if bad:
            for q in range(5): a = P3(o - 5, y + 4 + q * 4.6, hh - 3); tb(G['iron'], [a, a + (R(-1, 2), R(-1, 1), 8), a + (R(0, 7), R(-3, 3), R(12, 20))], .6, lin('#5d3a26'), 5)
            corr(G['paint'], P3(-3, y - 3, hh - 10), B0, w + 6, h - hh + 12, pick(PAINT), 5, 1.6)
        elif k % 7 == 5: slab(G['paint'], P3(o + 1.4, y - 4, R(30, 58)), M, w + 8, R(24, 40), 1.2, pick(['#6b6f70', '#75706a', '#7b5b45']), .1, 5, .01)
        elif k % 9 == 1:
            for q in range(6): slab(G['paint'], P3(o + .5, y + 1, 22 + q * 6), M, w - 3, 3.1, .5, lin('#b08a2e' if q % 2 == 0 else '#2b2926'), .1, 3)
        y += w
FILL = [tyres, tins, None, None, lego, sleepers, crushed, plates, None, None, tins, plates]      # 每加高一截用什么补；None 是整个集装箱，占两截
def face():
    begin(); M = mats(); G = geos(); base(G, Y0, Y1)
    for i, f in enumerate(FILL):
        z = 112 + 27 * i
        if f: f(G, Y0, Y1, z, z + 27)
        elif FILL[i - 1]: cans(G, Y0 - 30 * (i % 3), Y1, z, z + 54)
        if i in (0, 4, 6, 8, 10, 12): ibeam(G['iron'], P3(3, Y0, z), P3(3, Y1, z), 6)
    A, B = np.meshgrid(np.linspace(Y0, Y1, 60), np.linspace(-10, HT, 30), indexing='ij'); V, F = grid(np.full_like(A, -12.), A, B); G['iron'].add(V, F[:, ::-1], lin('#2b2826'))
    # 立柱、斜撑、绑在外头的废铁
    for i, y in enumerate(np.arange(Y0 + 24, Y1, 86)):
        ibeam(G['iron'], P3(6 + R(-1, 1), y, -4), P3(5, y + R(-2, 2), HT), 6.4)
        if i % 2: ibeam(G['iron'], P3(26, y + 6, -2), P3(6, y + 6, 74), 5)
    # 尖的：削尖的木桩和钢筋朝外
    for y in np.arange(Y0 + 10, Y1, 17):
        if 84 < y < 156: continue
        z = R(4, 12); a = P3(1, y, z); b = P3(R(18, 27), y + R(-6, 6), z + R(10, 20)); tb(G['wood'] if rng.random() < .6 else G['iron'], [a, (a + b) / 2, b - (b - a) * .14, b], [2., 1.9, 1.5, .1], pick(['#8a7257', '#6b543d', '#5a4a3c']), 7)
    # 大门：两扇钢门，焊了横条，刷的黄黑杠，铁链
    yc = 120
    for q in (0, 1):
        slab(G['paint'], P3(4, yc - 32 + q * 32.5, -4), B0, 31.6, 88, 3, lin('#5c6462' if q else '#66594c'), .1, 8, .01)
        for z in (8, 34, 60): ibeam(G['iron'], P3(6.6, yc - 31 + q * 32.5, z), P3(6.6, yc - 1.5 + q * 32.5, z + 1), 4.4)
        ibeam(G['iron'], P3(6.6, yc - 30 + q * 32.5, 10 if q else 58), P3(6.6, yc - 3 + q * 32.5, 58 if q else 10), 3.6)
        for e in range(8): slab(G['paint'], P3(6.1, yc - 32 + q * 32.5 + e * 4, 74), B0, 2.2, 8, .5, lin('#b08a2e' if e % 2 else '#2b2926'), .1, 2)
    for y in (yc - 35, yc + 36): ibeam(G['iron'], P3(6, y, -4), P3(6, y, 96), 8)
    ibeam(G['iron'], P3(6, yc - 38, 95), P3(6, yc + 39, 95), 8)
    for z in (40, 46): t = np.linspace(0, 1, 22); [tire(G['iron'], P3(9.6, yc - 13 + 26 * u, z - 14 * u * (1 - u)), 1.7, .9, rot(0, math.pi / 2 * (j % 2), 0)) for j, u in enumerate(t)]
    # 墙根：路障、轮胎、废车、碎块
    for y in list(range(-800, -20, 74)) + [10, 52, 200, 268]:
        k = int(rng.integers(3))
        if k == 0: w = R(40, 52); V, F = cube(6); q = V[:, 2]; g2 = V * (1, w / 2, 10) ; g2[:, 0] = V[:, 0] * np.interp(q, [-1, -.5, .1, 1], [9, 8.4, 4, 3.2]); G['conc'].add(g2 @ rot(0, 0, R(-.2, .2)).T + P3(R(16, 26), y, 8), F, pick(CONC), .06)
        elif k == 1: [tire(G['rub'], P3(R(15, 24), y + R(-8, 8), 4 + 8 * j), 12, 8, rot(R(-.1, .1), R(-.1, .1), 0)) for j in range(int(R(1, 4)))]
        else: [slab(G['conc'], P3(R(12, 30), y + R(-14, 14), R(-3, 2)), rot(*rng.uniform(-1, 1, 3)), R(8, 20), R(6, 14), R(4, 9), pick(CONC), .2, 4, .08, .1) for j in range(5)]
    car(G, P3(30, -128, 0), math.pi / 2 + .22, '#6f7a78'); car(G, P3(34, 246, 0), math.pi / 2 - .1, '#7a3b2c')
    for i in range(300): y = R(Y0, Y1); s = R(2, 8) * R(.5, 1.2); V, F = stone((s * 1.3, s * 1.5, s), .5, 4, .16, i, 1.6); G['conc'].add(V @ rot(*rng.uniform(0, 3, 3)).T + P3(R(6, 34), y, s * .2), F, pick(CONC) * .85, .12)
    place(G, '墙面', M); sky(.62, 2.6, (.42, -.55, .72), .6)
    box = (-330, -140, 200, 740); shoot('wall_face', box, K, SPP); normals('wall_face_n', box, K / 2)
    override('n'); mt = bpy.context.view_layer.material_override; N, L = mt.node_tree.nodes, mt.node_tree.links; e = next(n for n in N if n.type == 'EMISSION'); ge = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], s.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'DIVIDE'; L.new(s.outputs[2], q.inputs[0]); q.inputs[1].default_value = 512; L.new(q.outputs[0], e.inputs[0]); shoot('wall_face_z', box, K / 2, 8, raw=True); override(None)
GAP = [-150, -330, -520, -700]       # 架枪的口子：垒矮麻袋
POST = [z * 230 for z in (-.12, .12, .36, .60, .84)]       # 前排五个射击口，跟 sim.js 的 SLOTS 对得上；口子里只铺一层麻袋，口子之间垒高一截
def lights(G, a, b, sag=10, n=7):
    t = np.linspace(0, 1, 17); P = np.asarray(a) + (np.asarray(b) - a) * t[:, None]; P[:, 2] -= 4 * sag * t * (1 - t); tb(G['iron'], P, .35, lin('#1d1b1a'), 4)
    for u in np.linspace(.08, .92, n): q = np.asarray(a) + (np.asarray(b) - a) * u; V, F = stone((2.3, 2.3, 3), 1., 4, 0); G['win'].add(V + (q[0], q[1], q[2] - 4 * sag * u * (1 - u) - 2), F, lin('#ffbe62') * 1.6)
def top():
    begin(); M = mats(); G = geos()
    # 地面：旧混凝土板打底，上头拼着钢板、托盘、胶合板、井盖
    y = Y0
    while y < Y1: q = R(50, 74); [slab(G['conc'], (-WD + 4 + i * 49, y, -3 + R(-.4, .4)), rot(R(-.01, .01), R(-.01, .01), 0), 48, q - 1.4, 6, pick(CONC) * .92, .1, 8, .012, .05) for i in range(3)]; y += q
    for x, yy, w, h, k in ((-86, 4, 74, 46, 'st'), (-86, -50, 74, 44, 'wd'), (-80, 60, 66, 46, 'wd'), (-84, 115, 72, 46, 'st'), (-82, 171, 70, 46, 'wd'), (-136, 40, 44, 52, 'wd'), (-138, 142, 46, 46, 'wd'), (-60, -102, 52, 40, 'st'), (-140, -70, 60, 44, 'wd'), (-70, -210, 54, 80, 'wd'), (-66, -330, 58, 60, 'st'), (-140, -420, 70, 70, 'wd')):
        if k == 'st': slab(G['paint'], (x, yy, .7), rot(0, 0, R(-.05, .05)), w, h, 1.2, pick(['#5e6264', '#6b655c', '#6a5a4e']), .06, 6, .008); [G['iron'].add((V := stone((3.4, .8, .7), .5, 1, 0))[0] @ rot(0, 0, .785 if (a + b) % 2 else -.785).T + (x + 4 + a * 5, yy + 4 + b * 5, 1.6), V[1], lin('#6d6a64')) for a in range(int(w / 5) - 1) for b in range(int(h / 5) - 1)]
        else: [plank(G['wood'], (x + R(-3, 3), yy + 2.6 + i * 5.6, .9 + R(0, .5)), (x + w + R(-5, 4), yy + 2.6 + i * 5.6 + R(-.6, .6), .9 + R(0, .5)), 5, 1.8, pick(WOOD), UP, i, 5) for i in range(int(h / 5.6))]
    # 外沿：每段都不一样：麻袋、钢板、护栏、车门、轮胎、水泥墩
    ibeam(G['iron'], (2, Y0, -5), (2, Y1, -5), 8); y = Y0; mod = 0; kinds = ['bag', 'plate', 'rail', 'tyre', 'plate', 'block', 'bag', 'door']; nogap = []; done = 0
    while y < Y1 - 6:
        if y > -66 and not done: # 从这儿起一溜五个口子
            done = 1
            for g0 in POST: [bag(G['bag'], (-5 + R(-1, 1), g0 + (i - .5) * 17 + R(-1, 1), 4 + R(-.2, .2)), R(-.1, .1)) for i in (0, 1)]
            for q in [POST[0] - 27.6] + [g0 + 27.6 for g0 in POST]: [bag(G['bag'], (-5 + R(-1, 1), q + R(-1, 1), 4 + 6.2 * j), R(-.14, .14)) for j in range(4)]; [bag(G['bag'], (-14, q + R(-2, 2), 4 + 6.2 * j), 1.57 + R(-.2, .2)) for j in range(2)]
            y = POST[-1] + 37; continue
        w = R(29, 36); w = min(w, max(12, POST[0] - 37 - y)) if not done and y + w > POST[0] - 39 else w; c = y + w / 2; near = [g for g in GAP if abs(g - c) < w / 2 + 27]
        if near:
            g0 = near[0]; [bag(G['bag'], (-5 + R(-1, 1), yy, 4 + 6.4 * j), R(-.12, .12)) for yy in np.arange(y + 8, g0 - 36, 16) for j in (0, 1, 2)]; [bag(G['bag'], (-5 + R(-1, 1), g0 + (i - 1) * 17 + R(-1, 1), 4 + R(-.2, .2)), R(-.1, .1)) for i in range(3)]; [bag(G['bag'], (-5 + R(-1, 1), g0 + s * 13 + R(-1, 1), 10.2), R(-.1, .1)) for s in (-1, 1)]; [bag(G['bag'], (-14, g0 + s * 24, 4 + 6.4 * j), .5 * s) for s in (-1, 1) for j in (0, 1, 2)]; [bag(G['bag'], (-4, g0 + s * 25, 4 + 6.4 * j), R(-.15, .15)) for s in (-1, 1) for j in (0, 1, 2)]; y = g0 + 31; continue
        k = kinds[mod % 8]; mod += 1; nogap.append((y, y + w))
        if k == 'bag': [bag(G['bag'], (-5 + R(-1, 1), y + (i + .5 + .5 * (j % 2)) * 17 * w / 34, 4 + 6.3 * j), R(-.12, .12)) for j in range(4) for i in range(2)]; [bag(G['bag'], (-14, y + (i + .5) * 17, 4 + 6.3 * j), R(-.15, .15)) for j in range(2) for i in range(2)]
        elif k == 'plate': h = R(26, 34); slab(G['paint'], (-1, y, -3), B0 @ rot(R(-.05, .05), R(-.06, .02), 0).T, w - 1, h, 1.6, pick(['#6b6f70', '#75706a', '#7b5b45', '#4f5b5e']), .1, 7, .012); [plank(G['iron'], (-20, y + e * w, 0), (-3, y + e * w, h * .7), 2.4, 2.4, pick(IRON), (0, 1, 0), 1, 2) for e in (.2, .8)]; slab(G['glass'], (.2, y + w * .3, h * .62), B0, w * .4, 3, 1.2, lin('#0b0b0c'), .1, 2)
        elif k == 'rail':
            for z in (9, 20): q = np.linspace(-1, 1, 15); A, B = np.meshgrid(np.linspace(y - 3, y + w + 3, 12), q, indexing='ij'); V, F = grid(1.6 * np.cos(B * 6.6) + fbm(A * .08, z) * 1.6 - 2, A, z + B * 4.6); G['paint'].add(V, F[:, ::-1], lin('#9a9b98')); G['paint'].add(V - (.5, 0, 0), F, lin('#8a8b88'))
            [ibeam(G['iron'], (-6, y + e * w, -3), (-6, y + e * w, 27), 4) for e in (.12, .88)]
        elif k == 'tyre':
            for e in (.27, .75):
                for j in range(3): tire(G['rub'], (-9 + R(-1, 1), y + e * w, 4 + 8.2 * j), 12, 8.4, rot(R(-.06, .06), R(-.06, .06), 0))
        elif k == 'block': V, F = cube(7); q = V.copy(); q[:, 0] = V[:, 0] * np.interp(V[:, 2], [-1, -.5, .1, 1], [10, 9, 4.6, 3.6]); q[:, 1] *= w / 2; q[:, 2] = V[:, 2] * 12 + 10; G['conc'].add(q + (-7, y + w / 2, 0), F, pick(CONC), .04); [slab(G['paint'], (-2.8 + .1, y + 4 + i * 7, 15), B0 @ rot(0, -.05, 0).T, 3.4, 5, .5, lin('#b08a2e' if i % 2 else '#7a2a1e'), .1, 2) for i in range(int(w / 7) - 0)]
        else:
            c_ = pick(PAINT)
            for e in (0, 1): slab(G['paint'], (-2, y + e * w * .5, -1), B0 @ rot(R(-.1, .1), 0, 0).T, w * .5 - 1, 17, 2.6, c_, .3, 6, .01); slab(G['glass'], (-1.6, y + e * w * .5 + 2, 16), B0, w * .5 - 5, 10, 1, lin('#14191b'), .3, 3); slab(G['paint'], (-2, y + e * w * .5 + 1, 25), B0, w * .5 - 3, 2, 2, c_, .2, 3)
        y += w
    for a, b in nogap: wire(G['iron'], (6, a - 3, 6), (6, b + 3, 6), 6.4) if rng.random() < .75 else wire(G['iron'], (-3, a, 32), (-3, b, 32), 5.5)
    # 里沿：脚手架管子、油布
    ys = [y for y in np.arange(Y0 + 6, 250, 39) if not 78 < y < 108]
    for y in ys: pipe(G['iron'], (-WD + 1, y, -30), (-WD + 1 + R(-1, 1), y, 33), 1.7)
    for a, b in zip(ys[:-1], ys[1:]):
        if b - a < 60: [pipe(G['iron'], (-WD + 1, a - 4, z + R(-1, 1)), (-WD + 1, b + 4, z + R(-1, 1)), 1.4) for z in (14, 30)]
    for y in (-60, 150, -420): A, B = np.meshgrid(np.linspace(0, 36, 20), np.linspace(0, 1, 9), indexing='ij'); V, F = grid(-WD + 3 + 2 * np.sin(A * .5) * B, y + A, 31 - B * 27); G['cloth'].add(V, F, pick(['#4f6a78', '#7c7a4e', '#8a5a3a']))
    # 墙上过日子的零碎
    for p, s, az in (((-139, 14, 0), (17, 12, 9), 1.6), ((-139, 14, 9.8), (15, 11, 8), 1.4), ((-139, 122, 0), (18, 12, 9), 1.5), ((-138, 208, 0), (17, 12, 9), 1.65), ((-137, 208, 9.8), (17, 11, 8), 1.5), ((-138, 226, 0), (16, 12, 10), 1.2), ((-24, -104, 0), (17, 12, 9), .2)): crate(G, p, s, az, '#6c6443' if az < 1.55 else '#5d5f49')
    for x, y, c in ((-136, -50, '#7a3b2c'), (-124, 232, '#4a5f68'), (-24, -128, '#7a3b2c'), (-22, -146, '#5d6a4c'), (-136, -28, '#8a7340'), (-24, -262, '#4a5f68')): drumcan(G, (x, y, 0), c)
    drumcan(G, (-20, -282, 6.6), '#8b8578', lie=.4)
    for x, y in ((-134, -118), (-26, -190)): [tire(G['rub'], (x + R(-2, 2), y + R(-2, 2), 4.3 + 8.2 * j), 12, 8.4) for j in range(2)]
    for i in range(12): bag(G['bag'], (R(-142, -122), R(-95, -70), 3.6 + 6 * (i // 5)), R(0, 6))
    # 发电机、电线、串灯
    slab(G['paint'], (-146, -160, 4), np.eye(3), 24, 36, 1, lin('#3a3936'), .1, 3); slab(G['paint'], (-144, -157, 13), np.eye(3), 20, 30, 17, lin('#a8842c'), .15, 6, .01); [slab(G['iron'], (-143 + i * 3.4, -158.6, 12), fr((1, 0, 0), UP), 1.6, 8, 1, lin('#1d1c1b'), .2, 1) for i in range(5)]; tb(G['iron'], [(-130, -136, 20), (-130, -136, 30), (-126, -134, 34)], 1.6, lin('#4a3a2e'), 8)
    lights(G, (-WD + 1, 210, 33), (-WD + 1, 118, 33), 6); lights(G, (-WD + 1, 74, 33), (-WD + 1, -32, 33), 7); lights(G, (-WD + 1, -32, 33), (-120, -196, 52), 8)
    # 集装箱改的小屋，窗里亮着，搭了块遮阳布
    container(G, (-110, -262, 0), 118, 62, 50, '#4f6f74'); slab(G['win'], (-94, -322.6, 16), fr((1, 0, 0), UP), 10, 18, .8, lin('#ffb255') * 0 + lin('#ffb255')); slab(G['win'], (-78.4, -300, 22), B0, 24, 13, .8, lin('#ffb255')); slab(G['win'], (-78.4, -246, 22), B0, 20, 13, .8, lin('#ffb255'))
    for y0 in (-300, -246): [plank(G['iron'], (-77.4, y0 + e, 21), (-77.4, y0 + e, 36), 1.2, 1, lin('#2a2725'), OUTX, 1, 2) for e in (0, 8, 16, 24 if y0 < -260 else 20)]; [plank(G['iron'], (-77.4, y0 - 1, z), (-77.4, y0 + (25 if y0 < -260 else 21), z), 1.4, 1, lin('#2a2725'), OUTX, 1, 2) for z in (21.6, 35.4)]
    A, B = np.meshgrid(np.linspace(-316, -212, 60), np.linspace(0, 1, 12), indexing='ij'); V, F = grid(-79 + 32 * B, A, 48 - 13 * B - 5 * np.sin(B * math.pi) * (.5 + .5 * np.cos(A * .12))); G['cloth'].add(V, F[:, ::-1], lin('#6e6a4c')); [pipe(G['iron'], (-48, y, 0), (-48, y, 36), 1.2) for y in (-314, -214)]
    for a in range(5): slab(G['paint'], (-138 + a * 12, -300, 51), rot(-.35, 0, 0), 11, 26, 1.2, lin('#1d2a3d'), .1, 3) if a < 4 else None
    # 瞭望塔：脚手架搭的，平台、铁皮顶、喇叭、天线
    X0, X1, Ya, Yb, H = -134, -38, 246, 326, 50; L = [(X0, Ya), (X1, Ya), (X1, Yb), (X0, Yb)]
    for x, y in L: ibeam(G['iron'], (x, y, -4), (x + (3 if x < -80 else -3), y + (2 if y < 280 else -2), H + 46), 5.4, lin('#54504a'))
    for (a, b) in ((0, 1), (1, 2), (2, 3), (3, 0)):
        p, q = L[a], L[b]; [ibeam(G['iron'], (*p, z), (*q, z), 4, lin('#5d4a3a')) for z in (22, H - 3)]; [plank(G['iron'], (*u, z0), (*v, z1), 3, 1.3, lin('#61503f'), UP, 1, 3) for u, v, z0, z1 in ((p, q, 0, 22), (q, p, 0, 22), (p, q, 22, H - 3), (q, p, 22, H - 3))]
    for i in range(16): plank(G['wood'], (X0 - 8 + R(-3, 2), Ya - 6 + i * 6, H), (X1 + 8 + R(-3, 4), Ya - 6 + i * 6, H), 5.6, 2.2, pick(WOOD), UP, i, 5)
    corr(G['paint'], (X0 - 4, Ya - 7, H + 1), fr((1, 0, 0), UP), 46, 21, lin('#6d5a4a'), 5, 1.6); corr(G['paint'], (X0 + 40, Ya - 8, H), fr((1, 0, 0), UP), 40, 17, lin('#7f8a8c'), 5, 1.6); slab(G['paint'], (X1 + 7, Ya - 4, H), B0, 40, 19, 1.6, lin('#7b5b45'), .1, 5, .01); corr(G['paint'], (X1 + 8, Ya + 38, H), B0, 46, 21, lin('#5b7078'), 5, 1.6); [bag(G['bag'], (X1 - 14 + 0 * i, Ya + 10 + 17 * i, H + 5), 0) for i in range(3)]
    corr(G['paint'], (X0 - 12, Ya - 16, H + 40), fr((1, 0, 0), (0, 1, .10)), 62, 112, lin('#86725f'), 7, 2.4, trap=False); corr(G['paint'], (X0 + 46, Ya - 13, H + 42), fr((1, 0, 0), (0, 1, .09)), 64, 108, lin('#7d8486'), 7, 2.4, trap=False); [tire(G['rub'], (x, y, H + 51 + (y - 246) * .1), 11, 7.5) for x, y in ((-112, 270), (-66, 300))]; plank(G['wood'], (-130, 300, H + 50), (-44, 292, H + 50), 4, 3, pick(WOOD), UP, 1, 4)
    tb(G['iron'], [(-122, 318, H + 48), (-122, 318, H + 104)], .9, lin('#6a655d'), 6); [pipe(G['iron'], (-132, 318, z), (-112, 318, z), .6) for z in (H + 78, H + 86, H + 94)]; [pipe(G['iron'], (-122, 318, H + 96), (-122 + a, 318 + b, H + 48), .3) for a, b in ((-20, -40), (34, -30))]
    for q in (-1, 1): t = np.linspace(0, 1, 9); tb(G['paint'], np.array([(-46 + 4 * q, Ya - 8, H + 33)]) + np.outer(t, (q * 9, -10, 1)), 1.4 + 5.5 * t ** 2, lin('#8b8f8c'), 16, cap=False)
    for i in range(9): z = 4 + i * 5.4; pipe(G['iron'], (-94, Ya - 3, z), (-80, Ya - 3, z), .8)
    [pipe(G['iron'], (x, Ya - 3, 0), (x, Ya - 3, H + 6), 1.1) for x in (-94, -80)]
    lights(G, (X0, Ya - 4, H - 4), (X1 + 4, Ya - 4, H - 4), 5, 8)
    A, B = np.meshgrid(np.linspace(0, 34, 24), np.linspace(0, 1, 8), indexing='ij'); V, F = grid(-36 + A, 324 + 3 * np.sin(A * .3), H + 78 - B * 20 - A * .16 + 1.6 * np.sin(A * .3 + 1) + (A > 27) * B * 5 * np.sin(A * 3)); G['cloth'].add(V, F, lin('#8a3324')); pipe(G['iron'], (-37, 324, H + 40), (-37, 324, H + 82), 1.)
    place(G, '墙头', M); sky(.62, 2.6, (-.5, -.42, .76), .6)
    box = (-560, -680, 150, 470); shoot('wall_top', box, K, SPP, tiles=1 if TEST else 2); normals('wall_top_n', box, K / 2); from things import lightsoff; lightsoff(M, 6.); shoot('wall_top_e', box, K / 2, SPP)
if '--' in sys.argv: [globals()[a]() for a in (sys.argv[sys.argv.index('--') + 1:] or ['face', 'top'])]
