"""石头城墙，留给以后的地图用（现在这张图的墙在 wall.py）：face = 朝丧尸那一面，top = 墙头"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
TEST = float(os.environ.get('T', 0)); K = TEST or 2.4; SPP = 24 if TEST else 80
WD, Y0, Y1, HT = 152, -840, 232, 440; TX, TY, TR = -72., 290., 58.     # 墙道宽、近头、远头、最高；角楼的圆心和半径
R = lambda a, b: a + (b - a) * rng.random()
STONE = ['#8d8a80', '#7f7b70', '#9a9284', '#747168', '#86806f', '#8f8576', '#6d6c68']
pick = lambda P, v=.12: lin(P[rng.integers(len(P))]) * R(1 - v, 1 + v)
def wallset(g, y0, y1, z0, z1, kind, at):
    """at(y, z, out) → 世界坐标，直墙和圆角楼共用；out 往外凸多少"""
    if kind in ('stone', 'brick', 'block'):
        lo, hi, wa, wb, dp, pal, rd, ro, gap = dict(stone=(6.5, 11, 9, 23, 7, STONE, .55, .10, 1.), brick=(4., 4.4, 9.5, 11, 4, ['#7d4b3a', '#8a5541', '#6f4335', '#935f49', '#75503f'], .3, .06, .9), block=(12.5, 13.5, 26, 30, 5, ['#8b8d8b', '#979893', '#7e8181'], .16, .035, .9))[kind]; z = z0
        while z < z1 - 1.5:
            h = min(R(lo, hi), z1 - z); h = z1 - z if z1 - z - h < 3 else h; y = y0 - R(0, wb)
            while y < y1:
                w = R(wa, wb); a, b = max(y, y0), min(y + w, y1)
                if b - a > 2.5 and not (kind == 'brick' and rng.random() < .012):
                    V, F = stone((dp, b - a - gap, h - gap), rd, 5 if kind == 'stone' else 4, ro, int(rng.integers(1e6))); o = R(-1.4, 1.8) if kind == 'stone' else R(-.5, .5); P = V @ rot(R(-.03, .03), 0, R(-.05, .05)).T; g.add(at((a + b) / 2 + P[:, 1], z + h / 2 + P[:, 2], P[:, 0] + o), F, pick(pal), .12 * rng.random())
                y += w
            z += h
    elif kind == 'sleeper':
        for z in np.arange(z0 + 3.4, z1, 6.75):
            y = y0
            while y < y1: w = min(R(64, 96), y1 - y); V, F = stone((6, w - 1.2, 6.2), .25, 8, .03, int(rng.integers(1e6))); g.add(at(y + w / 2 + V[:, 1], z + V[:, 2], V[:, 0] + R(-.6, 1)), F, pick(['#5a4636', '#66503c', '#4b3b2f']), .25 * rng.random()); y += w
    elif kind == 'bag':
        for i, z in enumerate(np.arange(z0 + 3.2, z1, 6.)):
            y = y0 - 8 * (i % 2)
            while y < y1:
                if y + 8 > y0: V, F = stone((9, 17.5, 7.4), .95, 6, .05, int(rng.integers(1e6)), 1.4); g.add(at(y + 8 + V[:, 1], z + V[:, 2] - .7 * (1 - (V[:, 1] / 9) ** 2), V[:, 0] + R(-.5, .8)), F, pick(['#a39271', '#978867', '#ab9b7c', '#8a7d60']), .1)
                y += 16
    elif kind == 'tin':
        y = y0
        while y < y1:
            w = min(R(34, 46), y1 - y); a = np.linspace(0, w + 2, int(w / 1.1) + 2); b = np.linspace(-1, z1 - z0 + 2, 9); A, B = np.meshgrid(a, b, indexing='ij'); t = R(-.02, .02); V, F = grid(A, B, 1.1 * np.sin(A * 1.55) + fbm(A * .06, B * .08, y, 3) * 1.2); g.add(at(y + V[:, 0] + V[:, 1] * t, z0 + V[:, 1], V[:, 2] + 1.5 + R(0, 1.4)), F[:, ::-1], pick(['#8d908e', '#7f8a8c', '#9a8f84', '#86725f']), .05); y += w
        for z in (z0 + 4, z1 - 4): V, F = stone((3, y1 - y0, 3.2), .2, 40, .02, 3); g.add(at((y0 + y1) / 2 + V[:, 1], z + V[:, 2], V[:, 0] + 3.6), F, lin('#4d4038'))
    elif kind == 'steel':
        y = y0
        while y < y1:
            w = min(R(50, 72), y1 - y); V, F = stone((3, w - .8, z1 - z0 - .5), .2, 8, .015, int(rng.integers(1e6))); c = pick(['#6b6f70', '#5e6264', '#75706a', '#6a5a4e']); o = R(0, 1.2); g.add(at(y + w / 2 + V[:, 1], (z0 + z1) / 2 + V[:, 2], V[:, 0] + 1 + o), F, c, .08)
            for a in np.arange(3, w - 1, 7.5):
                for z in (z0 + 2.6, z1 - 2.6): V, F = stone((2, 1.7, 1.7), .9, 3, 0); g.add(at(y + a + V[:, 1], z + V[:, 2], V[:, 0] + 2.7 + o), F, c * 1.1)
            y += w
BAND = ['brick', 'brick', 'block', 'block', 'tin', 'sleeper', 'stone', 'steel', 'bag', 'brick', 'block', 'steel']
def flat(y, z, o): z = np.asarray(z); return np.stack(np.broadcast_arrays(o + 7.5 * np.exp(-z / 26) + fbm(np.asarray(y) * .02, z * .02, 0, 5, 2) * 1.6 * (z > 8), y, z), -1)
def drum(y, z, o, r=TR):
    th = np.asarray(y) / r; q = r - 3 + o + 9 * np.exp(-np.asarray(z) / 30); return np.stack(np.broadcast_arrays(TX + q * np.sin(th), TY - q * np.cos(th), z), -1)     # y 沿着圆周走，0 正对我们
def face():
    begin(); g, w, m, bg, tn = Geo(), Geo(), Geo(), Geo(), Geo(); C = TR * math.pi
    dst = lambda k: dict(sleeper=w, tin=tn, steel=m, bag=bg).get(k, g)
    for rng_, at, a, b in ((0, flat, Y0, Y1 + 30), (1, drum, -C * .62, C * .62)):
        wallset(g, a, b, -14, 112, 'stone', at)
        for i, k in enumerate(BAND): wallset(dst(k), a, b, 112 + 27 * i, 139 + 27 * i, k, at)
        # 每加高一截，压一道木梁
        for i in range(1, 13):
            if BAND[i - 1] != 'sleeper': wallset(w, a, b, 112 + 27 * i - 4, 112 + 27 * i, 'sleeper', lambda y, z, o, at=at: at(y, z, o + 1))
    # 后头垫一层灰缝
    ys, zs = np.meshgrid(np.linspace(Y0, Y1 + 30, 300), np.linspace(-16, HT, 120), indexing='ij'); P = flat(ys, zs, -2.2); V, F = grid(P[..., 0], P[..., 1], P[..., 2]); g.add(V, F[:, ::-1], lin('#4f4a42')); ys, zs = np.meshgrid(np.linspace(-C * .64, C * .64, 90), np.linspace(-16, HT, 120), indexing='ij'); P = drum(ys, zs, -2.2); V, F = grid(P[..., 0], P[..., 1], P[..., 2]); g.add(V, F[:, ::-1], lin('#4f4a42'))
    # 扶壁：一段一根，顶上收进去
    for y in list(range(-800, 60, 128)) + [196]:
        z = -10
        while z < 98:
            h = R(8, 12); k = 1 if z < 78 else 1 - (z - 78) / 24
            for q in (-1, 1): V, F = stone((17 * k + 3, 12.5, h - 1), .42, 5, .08, int(rng.integers(1e6))); g.add(flat(y + q * 6.3 + V[:, 1], z + h / 2 + V[:, 2], V[:, 0] + 3 * k), F, pick(STONE), .08)
            z += h
    # 城门：拱、门板、铁条、顶住的木头
    yc, gw, gh = 118, 27, 44
    for t in np.linspace(0, math.pi, 13): V, F = stone((9, 11, 9.5), .35, 5, .07, int(rng.integers(1e6))); P = V @ rot(t - math.pi / 2, 0, 0).T; g.add(np.c_[P[:, 0] + 3.4 + 7.5 * math.exp(-gh / 26), yc + math.cos(t) * (gw + 5) + P[:, 1], gh + math.sin(t) * (gw + 5) + P[:, 2]], F, pick(STONE) * 1.12)
    for z in np.arange(4, gh, 10):
        for q in (-1, 1): V, F = stone((9, 11, 9), .35, 5, .07, int(rng.integers(1e6))); g.add(np.c_[flat(yc + q * (gw + 5) + V[:, 1], z + V[:, 2], V[:, 0] + 3.6)], F, pick(STONE) * 1.12)
    for i, y in enumerate(np.arange(yc - gw + 2, yc + gw, 5.8)): top = gh + math.sqrt(max(1, gw ** 2 - (y - yc) ** 2)); plank(w, (6 + 7 * .3, y, -6), (5, y, top), 5.5, 3, pick(['#5b4431', '#6a5038', '#4d3a2b']), (1, 0, 0), i, 8)
    for z in (12, 34, 56): plank(m, (10 - z * .06, yc - gw + 2, z), (10 - z * .06, yc + gw - 2, z), 4, 1.6, lin('#3f3d3b'), (1, 0, 0), z)
    for a, b in (((13, yc - 24, 2), (8, yc + 22, 46)), ((14, yc + 26, 3), (9, yc - 14, 52)), ((12.5, yc - 30, 26), (12, yc + 30, 23))): plank(w, a, b, 6.5, 5, pick(['#7a5f43', '#8a6d4e']), (1, 0, 0), int(a[1]), 8)
    # 补丁：几块木板、铁皮钉在破口上
    for y, z in ((-60, 60), (20, 78), (-210, 40), (180, 40), (-380, 66), (-560, 50)):
        for k in range(4): plank(w, flat(y - R(13, 19), z + k * 6.4, 5), flat(y + R(13, 19), z + k * 6.4 + R(-2.4, 2.4), 5), 5.8, 2, pick(['#7d6549', '#6b543c', '#8b7356']), (1, 0, 0), k, 5)
    # 根上的石头、草
    for i in range(260): y = R(Y0, 300); s = R(3, 10) * R(.6, 1.2); V, F = stone((s * 1.3, s * 1.5, s), .8, 5, .16, i, 1.6); x = R(6, 22) if y < 235 else R(6, 40) - 4; g.add(V + (x + 3, y, s * .2), F, pick(STONE) * .8, .1)
    mats = mat('石', .9, .7, .16, .32, .85, 88, .62), mat('木', .85, .6, .1, .3, .12, 40, .5, grain=.5), mat('铁', .55, .4, .08, .4, 0, grime=.6, metal=.55), mat('袋', .95, .8, .3, .2, .1, 30, .45), mat('瓦楞', .5, .3, .05, .45, 0, grime=.75, metal=.5)
    [o.obj(n, q) for o, n, q in zip((g, w, m, bg, tn), 'gwmbt', mats)]; sky(.62, 2.6, (.42, -.55, .72), .6)
    box = (-330, -140, 140, 760); shoot('wall_face', box, K, SPP); normals('wall_face_n', box, K / 2)
    # 高度：游戏里按它截
    override('n'); mt = bpy.context.view_layer.material_override; N, L = mt.node_tree.nodes, mt.node_tree.links; e = next(n for n in N if n.type == 'EMISSION'); ge = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], s.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'DIVIDE'; L.new(s.outputs[2], q.inputs[0]); q.inputs[1].default_value = 512; L.new(q.outputs[0], e.inputs[0]); shoot('wall_face_z', box, K / 2, 8, raw=True); override(None)
def bag(g, p, az=0, s=1., tilt=0): V, F = stone((10 * s, 19 * s, 8.2 * s), .95, 7, .05, int(rng.integers(1e6)), 1.4); V[:, 2] -= 1.1 * (1 - (V[:, 1] / 10) ** 2) * (V[:, 2] > 0); g.add(V @ rot(tilt, 0, az).T + p, F, pick(['#a8977a', '#9b8b6c', '#b0a084', '#8d8064']), .06)
def crate(w, m, p, s, az, c='#6c6443'):
    M = rot(0, 0, az); L, W, H = s; g2 = Geo()
    for z in np.arange(H * .17, H, H / 3): [plank(g2, (-L / 2, q * W / 2, z), (L / 2, q * W / 2, z), H / 3 - .5, 1.2, lin(c) * R(.85, 1.15), (0, 1, 0), int(z), 3) for q in (-1, 1)]; [plank(g2, (q * L / 2, -W / 2, z), (q * L / 2, W / 2, z), H / 3 - .5, 1.2, lin(c) * R(.85, 1.15), (1, 0, 0), int(z), 3) for q in (-1, 1)]
    for y in np.arange(-W / 2 + 2, W / 2, 4.2): plank(g2, (-L / 2 - .6, y, H), (L / 2 + .6, y, H), 4, 1.2, lin(c) * R(.9, 1.2), (0, 0, 1), int(y), 3)
    w.merge(g2, M, p)
def top():
    begin(); g, w, m, b, f, tn = Geo(), Geo(), Geo(), Geo(), Geo(), Geo()
    # 墙道：石板，大小不一，磨得凹凸，缝里长草
    V, F = grid(*np.broadcast_arrays(*np.meshgrid(np.linspace(-WD, 0, 40), np.linspace(Y0, Y1 + 40, 260), indexing='ij'), -3.)); V[:, 2] += fbm(V[:, 0] * .05, V[:, 1] * .05) * 1.2; f.add(V, F, lin('#544c40'))
    y = Y0
    while y < Y1 + 20:
        h = R(9, 15); x = -WD - R(0, 14)
        while x < -8:
            q = R(12, 25); a, c = max(x, -WD), min(x + q, -7)
            if c - a > 4: V, Fq = stone((c - a - .9, h - .9, 6), .28, 6, .05, int(rng.integers(1e6))); yy = y + h / 2; dip = -1.6 * math.exp(-((a + c) / 2 + 58) ** 2 / 900); f.add(V @ rot(R(-.03, .03), R(-.03, .03), R(-.03, .03)).T + ((a + c) / 2, yy, -3.2 + R(-.5, .5) + dip), Fq, pick(STONE) * 1.12, .1 * rng.random())
            x += q
        y += h
    # 铺木板的几块：架枪的地方、补过的洞
    for x, yy, L_, n in ((-60, 30, 52, 9), (-60, 120, 52, 8), (-60, 204, 50, 8), (-112, 66, 50, 7), (-112, 168, 50, 7), (-74, -96, 80, 10), (-50, -290, 60, 9), (-90, -470, 90, 12)):
        for i in range(n): a = R(-4, 4); plank(w, (x - L_ / 2 + a, yy + (i - n / 2) * 5.2, .5 + R(-.2, .3)), (x + L_ / 2 + a + R(-5, 5), yy + (i - n / 2) * 5.2 + R(-.5, .5), .5 + R(-.2, .3)), 4.8, 1.8, pick(['#7b6248', '#6d553d', '#8a7055', '#806a50']), (0, 0, 1), i, 5)
    # 外沿：挑檐、垛子；架枪的口子留矮，垒麻袋
    for y in np.arange(Y0, Y1 + 6, 13): V, F = stone((9, 7.5, 9), .4, 5, .06, int(rng.integers(1e6))); g.add(V + (2, y, -11), F, pick(STONE))
    y = Y0
    while y < Y1 + 6: q = R(15, 24); V, F = stone((15, q - .8, 5.5), .35, 6, .05, int(rng.integers(1e6))); g.add(V + (-1.5, y + q / 2, -4.2), F, pick(STONE) * 1.08); V, F = stone((13, q - .8, 9), .32, 6, .06, int(rng.integers(1e6))); g.add(V + (-2, y + q / 2, 2.6), F, pick(STONE) * 1.05); y += q
    gaps = [z * D for z in (.10, .48, .86, -.62, -1.35, -2.05, -2.8)]; y = Y0
    while y < Y1 + 2:
        q = R(24, 31); c = y + q / 2
        if not any(abs(c - k) < 25 for k in gaps):
            hh, zz = R(15, 23), 6.5
            while zz < 6.5 + hh:
                h = R(6, 9); a = y
                while a < y + q - 2: v = min(R(9, 15), y + q - a); V, F = stone((12.5, v - .7, h - .6), .42, 6, .08, int(rng.integers(1e6))); g.add(V + (-2 + R(-.6, .6), a + v / 2, zz + h / 2), F, pick(STONE) * 1.05, .06); a += v
                zz += h
            if rng.random() < .8: V, F = stone((16, q + 1, 4), .4, 6, .06, int(rng.integers(1e6))); g.add(V @ rot(R(-.03, .03), 0, 0).T + (-2, c, zz + 1.6), F, pick(STONE) * 1.15)
        y += q + R(9, 13)
    for c in gaps:
        for r_, (n, z0) in enumerate(((3, 10), (2, 16.4))):
            for i in range(n): bag(b, (-3 + R(-1, 1), c + (i - (n - 1) / 2) * 17 + R(-1.5, 1.5), z0 + R(-.3, .3)), R(-.12, .12)) if not (r_ and abs(i - .5) < .4 and c > 0) else None
        for q in (-1, 1): bag(b, (-13, c + q * 24, 4), .5 * q); bag(b, (-12, c + q * 25, 11), .3 * q)
    # 里沿：石条、木桩、绳子
    y = Y0
    while y < Y1 + 10: q = R(17, 28); V, F = stone((11, q - .8, 8), .36, 6, .06, int(rng.integers(1e6))); g.add(V + (-WD + 2, y + q / 2, 1.2), F, pick(STONE)); y += q
    P = [y for y in np.arange(Y0 + 10, Y1, 44) if abs(y - .40 * D) > 14]
    for i, y in enumerate(P): plank(w, (-WD + 2, y, 0), (-WD + 2 + R(-1, 1), y + R(-1, 1), 25), 3.4, 3.4, pick(['#6a523a', '#5c4632']), (0, 1, 0), i, 4)
    for a, c in zip(P[:-1], P[1:]):
        if c - a < 50:
            for z in (22, 13): t = np.linspace(0, 1, 9); tb(w, np.c_[np.full(9, -WD + 2), a + (c - a) * t, z - 9 * t * (1 - t)], .75, lin('#8a7757'), 6)
    # 墙上过日子的东西：弹药箱、桶、水缸、绳盘、油布
    for x, y, az in ((-139, 28, .1), (-138, 104, -.1), (-139, 198, .05), (-140, -20, .2)): crate(w, m, (x, y, 0), (17, 12, 9), az + 1.57); crate(w, m, (x + 1, y + 1, 9.8), (15, 11, 8), az + 1.35, '#74683f') if y != 104 else None
    for x, y, r_, h, c in ((-136, 128, 6.5, 17, '#6e3a2b'), (-122, 214, 7, 18, '#3f5146'), (-137, 216, 7, 18, '#4a4f54'), (-138, -48, 6.5, 17, '#5b5046'), (-20, -66, 6.5, 17, '#6e3a2b'), (-34, -58, 6.5, 17, '#44545c'), (-24, -240, 7, 18, '#5b5046')): t = np.linspace(0, h, 7); tb(m, np.c_[np.full(7, x), np.full(7, y), t], r_ * (1 + .05 * np.array([0, .1, 1, .1, 1, .1, 0])), lin(c), 22)
    for x, y in ((-28, -100), (-130, -330)): [tb(w, np.c_[x + np.cos(t := np.linspace(0, 6.3, 26)) * r_, y + np.sin(t) * r_, np.full(26, 1.2 + k * 2)], 1.2, lin('#94805c') * R(.8, 1.1), 6) for k, r_ in enumerate((8, 7.6, 7.2))]
    for i in range(26): bag(b, (R(-140, -118), R(-128, -96), 3.4 + 6 * (i % 3)), R(0, 6)) if i < 11 else None
    # 哨屋：木板墙、铁皮顶
    hx, hy, hw, hd, hh = -112, -196, 66, 74, 50
    for z in np.arange(3, hh, 6): plank(w, (hx - hw / 2, hy - hd / 2, z), (hx + hw / 2, hy - hd / 2, z + R(-.4, .4)), 5.7, 2.4, pick(['#6f5842', '#7c644b', '#5f4b38']), (0, 1, 0), int(z), 6); plank(w, (hx + hw / 2, hy - hd / 2, z), (hx + hw / 2, hy + hd / 2, z + R(-.4, .4)), 5.7, 2.4, pick(['#6f5842', '#7c644b', '#5f4b38']), (1, 0, 0), int(z), 6)
    A, B = np.meshgrid(np.linspace(-hw / 2 - 9, hw / 2 + 9, 90), np.linspace(-hd / 2 - 8, hd / 2 + 8, 14), indexing='ij'); V, F = grid(hx + A, hy + B, hh + 6 + .22 * -A + 1.1 * np.sin(A * 1.6 * 0 + B * 1.9) + fbm(A * .05, B * .05) * 1.6); tn.add(V, F, lin('#80807a'))
    A, B = np.meshgrid(np.linspace(-hw / 2 - 9, hw / 2 + 9, 14), np.linspace(-hd / 2 - 8, hd / 2 + 8, 130), indexing='ij'); V, F = grid(hx + A, hy + B, hh + 7.4 - .22 * A + 1.1 * np.sin(B * 1.5) + fbm(A * .05, B * .05, 2) * 1.6); tn.add(V, F, lin('#8b7f72'))
    win = Geo(); V, F = cube(1); win.add(V * (7, .8, 7) + (hx + 10, hy - hd / 2 - 1.6, 27), F, lin('#ffb45a')); win.add(V * (.8, 8, 7) + (hx + hw / 2 + 1.6, hy + 6, 28), F, lin('#ffb45a'))
    for a, c in (((hx + 3, hy - hd / 2 - 2.6, 27), (hx + 17, hy - hd / 2 - 2.6, 27)), ((hx + 10, hy - hd / 2 - 2.6, 20), (hx + 10, hy - hd / 2 - 2.6, 34))): plank(w, a, c, 1.3, 1.3, lin('#3e3126'), (0, 1, 0))
    for q in (-1, 1): plank(w, (hx + 10 + q * 8, hy - hd / 2 - 2.6, 19), (hx + 10 + q * 8, hy - hd / 2 - 2.6, 35), 2, 2, lin('#4b3b2d'), (0, 1, 0)); plank(w, (hx + 1, hy - hd / 2 - 2.6, 27 + q * 8), (hx + 19, hy - hd / 2 - 2.6, 27 + q * 8), 2, 2, lin('#4b3b2d'), (0, 1, 0))
    plank(w, (hx + hw / 2 + 2.6, hy + 6, 20), (hx + hw / 2 + 2.6, hy + 6, 36), 1.3, 1.3, lin('#3e3126'), (1, 0, 0)); plank(w, (hx + hw / 2 + 2.6, hy - 3, 28), (hx + hw / 2 + 2.6, hy + 15, 28), 1.3, 1.3, lin('#3e3126'), (1, 0, 0))
    tb(m, [(hx - 20, hy + 14, hh), (hx - 20, hy + 14, hh + 28)], 3.4, lin('#57504a'), 12)
    # 角楼：圆的，高出墙头一截，挑檐、垛子，顶上架灯
    TH = 46; wallset(g, -TR * 3.0, TR * 3.0, -16, TH, 'stone', lambda y, z, o: drum(y, np.asarray(z) + 400, o) - (0, 0, 400))
    yy, zz = np.meshgrid(np.linspace(-TR * 3.1, TR * 3.1, 120), np.linspace(-16, TH + 6, 14), indexing='ij'); P = drum(yy, zz + 400, -2.4); V, F = grid(P[..., 0], P[..., 1], P[..., 2] - 400); g.add(V, F[:, ::-1], lin('#4f4a42'))
    for t in np.arange(0, 6.28, 6.283 / 26): V, F = stone((7, 13, 10), .4, 5, .06, int(rng.integers(1e6))); g.add(V @ rot(0, 0, t + 1.571).T + (TX + math.cos(t) * (TR + 3.5), TY + math.sin(t) * (TR + 3.5), TH - 4), F, pick(STONE))
    for t in np.arange(0, 6.28, 6.283 / 22): V, F = stone((20, 13, 6), .35, 6, .05, int(rng.integers(1e6))); g.add(V @ rot(0, 0, t + 1.571).T + (TX + math.cos(t) * (TR + 4), TY + math.sin(t) * (TR + 4), TH + 4), F, pick(STONE) * 1.08)
    for i, t in enumerate(np.arange(0, 6.28, 6.283 / 22)):
        if i % 2 == 0:
            for z, h in ((TH + 12, 9.5), (TH + 21, 8.5)): V, F = stone((21, 11, h), .4, 6, .07, int(rng.integers(1e6))); g.add(V @ rot(0, 0, t + 1.571).T + (TX + math.cos(t) * (TR + 5), TY + math.sin(t) * (TR + 5), z), F, pick(STONE) * 1.08)
    t = np.linspace(0, 6.283, 48); rr = np.linspace(0, TR + 2, 8); A, B = np.meshgrid(t, rr, indexing='ij'); V, F = grid(TX + np.cos(A) * B, TY + np.sin(A) * B, np.full_like(A, TH + 3) + fbm(A * 3, B * .1) * .8); w.add(V, F[:, ::-1], lin('#6a5640'))
    # 角楼的门、小窗、楼梯
    for i in range(5): plank(w, (TX - 10 + i * 5, TY - TR - 3.4, 0), (TX - 10 + i * 5, TY - TR - 3.4, 32 - abs(i - 2) * 1.5), 4.8, 2.4, pick(['#5b4431', '#6a5038']), (0, 1, 0), i, 4)
    for z in (8, 25): plank(m, (TX - 12, TY - TR - 5, z), (TX + 12, TY - TR - 5, z), 2.4, 1, lin('#3a3836'), (0, 1, 0))
    V, F = cube(1); win.add(V * (3.6, 1, 6) + (TX + 32, TY - TR * .88 - 1, 32), F, lin('#ffb45a')); win.add(V * (3.6, 1, 6) + (TX - 34, TY - TR * .86 - 1, 34), F, lin('#ffb45a'))
    mats = mat('石', .9, .7, .16, .32, .5, 26, .5), mat('木', .85, .6, .1, .3, .05, 20, .45, grain=.5), mat('桶', .55, .3, .1, .35, 0, grime=.75, metal=.35), mat('袋', .95, .8, .3, .2, 0, grime=.4), mat('石板', .85, .8, .12, .34, .34, 8, .8, stretch=(1, 1, 1), fine=1.6), mat('铁皮', .5, .3, .05, .5, 0, grime=.9, metal=.45, stretch=(1, 1, 1)), mat('窗', emit=1.4)
    [o.obj(n, q) for o, n, q in zip((g, w, m, b, f, tn, win), 'gwmbftn', mats)]; sky(.62, 2.6, (-.5, -.42, .76), .6)
    box = (-560, -680, 150, 470); shoot('wall_top', box, K, SPP, tiles=1 if TEST else 2); normals('wall_top_n', box, K / 2)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'LIGHT']; mats[-1].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 5; shoot('wall_top_e', box, K / 2, SPP)
for a in (sys.argv[sys.argv.index('--') + 1:] or ['face', 'top']): globals()[a]()
