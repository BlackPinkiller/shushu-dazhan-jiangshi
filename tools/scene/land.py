"""城外：路、田野、河、对岸的村子、桥、河这边的农场、远处的山和城。分层渲：city 天边的城、hill 山林、wat 河、bank 对岸的地、near 河这边；房子和树一栋一栋单独一张（a 完好，b 沦陷以后），游戏里按远近各挪各的"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from things import *; import scrap as SC
TEST = float(os.environ.get('T', 0)); K = TEST or 2.2; SPP = 24 if TEST else 72; TL = 1 if TEST else 3
HOR = 340.; BX = dict(near=(-140, -150, 2500, 350), wat=(-140, 190, 2500, 320), bank=(-140, 236, 2500, 350), hill=(-640, 286, 2500, 420), city=(900, 300, 2500, 420), far=(-140, 236, 2500, 440), fore=(-140, 150, 2500, 400)); SHADE = getattr(__import__('kit'), 'SHADE', False)
def sy(Y): Y = np.asarray(Y, float); return np.where(Y <= 230, BY * Y, 190 + (HOR - 190) * (1 - np.exp(-np.maximum(Y - 230, 0) * BY / (HOR - 190))))
def pp(Y): return np.where(np.asarray(Y, float) <= 230, 1., np.exp(-np.maximum(np.asarray(Y, float) - 230, 0) * BY / (HOR - 190)))
bend = lambda Y: sy(Y) - BY * np.asarray(Y, float); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
# 河在城墙那头往后拐，从墙后头绕过来：墙脚是直着往里伸的（336 那么远），不拐的话墙角就站在河里（12-25 她看见车穿帮）。游戏里的 map.js 跟这里要一样
turn = lambda x: 140 * (1 - ss(40, 330, x)); Yn = lambda x: 262 + 9 * np.sin(np.asarray(x) / 330) + 5 * np.sin(np.asarray(x) / 97) + turn(x); Yf = lambda x: 342 + 12 * np.sin(np.asarray(x) / 270 + 1) + 4 * np.sin(np.asarray(x) / 80) + turn(x)
XB = 640.; road = lambda x: 118 + 17 * np.sin(np.asarray(x) / 260) + 7 * np.sin(np.asarray(x) / 93); CR = [(330, 40, 17), (560, 176, 13), (820, 62, 20), (1130, 150, 15), (1480, 30, 18), (1900, 180, 16), (210, 170, 11)]
PUD = [(300, 128, 34, 11), (702, 96, 44, 13), (980, 30, 30, 12), (1210, 118, 52, 14), (1420, 196, 36, 10), (1680, 84, 40, 13), (2030, 132, 46, 13), (160, 46, 26, 9), (460, 10, 38, 11), (2300, 60, 40, 12)]
def surf(x, Y):
    x, Y = np.asarray(x, float), np.asarray(Y, float); p = pp(Y); r = np.minimum(np.abs(Y - road(x)) / 30, np.where((Y > 100) & (Y < 270), np.abs(x - XB + 24 * (1 - ss(118, 250, Y))) / 24, 9)); e = (fbm(x * .02, Y * .025) * 3.6 + fbm(x * .11, Y * .13, 0, 4) * 1.4) * p * ss(.7, 1.5, r)
    for cx, cy, cr in CR: d = np.hypot(x - cx, (Y - cy) * 1.15) / cr; e += cr * (.22 * np.exp(-((d - 1.05) / .28) ** 2) - .34 * (1 - ss(.2, 1., d)))
    for x_, y_, a, b in PUD: e -= 1.6 * (1 - ss(.7, 1.3, np.hypot((x - x_) / a, (Y - y_) / b / 1.6)))
    e -= 11 * p * ss(Yn(x) - 7, Yn(x) + 5, Y) * (1 - ss(Yf(x) - 4, Yf(x) + 9, Y)); fu = ss(900, 960, x) * (1 - ss(1700, 1780, x)) * ss(172, 180, Y) * (1 - ss(232, 240, Y)); e += fu * 2.2 * np.sin(Y * .78 + x * .012)
    e += np.where(Y > 470, ss(470, 800, Y) * (26 + 30 * fbm(x * .0032, Y * .002, 0, 9, 3) + 5 * fbm(x * .03, Y * .02, 0, 2, 3)), 0) * 1.; return bend(Y) + e, r, fu
def terrain(g, x0, ys, keep):
    xs = np.arange(x0, 2620, 4. if TEST else 2.6); X, Y = np.meshgrid(xs, ys, indexing='ij'); Z, r, fu = surf(X, Y); n1, n2, n3 = fbm(X * .008, Y * .012, 0, 21), fbm(X * .045, Y * .06, 0, 22), fbm(X * .2, Y * .24, 0, 23)
    L = lambda h: lin(h)[None, None]; mx = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]; c = mx(L('#675a45'), L('#6e6747'), ss(-.25, .35, n1 + .3 * n2)); c = mx(c, L('#54493a'), ss(.05, .5, n2 - .3 * n1)); c = mx(c, L('#5b4a37'), fu * .8); c = c * (1 + .28 * n3)[..., None]
    main = np.abs(Y - road(X)) / 30; asp = (1 - ss(.80, .98, r + .16 * n2 + .06 * n3)); hole = ss(.42, .56, fbm(X * .03, Y * .04, 0, 31)); sh = 1 - ss(.95, 1.5, r); c = mx(c, L('#75684f'), sh * .8); a = L('#4c4a47') * (1 + .16 * n2 + .14 * n3)[..., None]; a = mx(a, L('#3b3937'), ss(.1, .4, np.abs(fbm(X * .02, Y * .5, 0, 8)))); line = (1 - ss(.03, .05, main)) * (np.sin(X * .11) > -.1) * ss(-.2, .2, n2 + .1); a = mx(a, L('#a8925a'), line * .7); c = mx(c, a, asp * (1 - hole * .85))
    d = np.minimum(np.abs(Y - Yn(X)), np.abs(Y - Yf(X))); c = mx(c, L('#4a4335'), (1 - ss(3, 13, d)) * .85); far = ss(430, 620, Y); c = mx(c, L('#585c4b') * (1 + .5 * fbm(X * .02, Y * .012, 0, 44))[..., None], far * .85)
    for cx, cy, cr in CR: q = np.hypot(X - cx, (Y - cy) * 1.15) / cr; c = mx(c, L('#2f2822'), (1 - ss(.7, 1.7, q + .2 * n2)) * .8)
    for x, y, a, b in PUD: q = np.hypot((X - x) / a, (Y - y) / b / 1.6); c = mx(c, L('#2c2823'), (1 - ss(.85, 1.55, q + .5 * n2 + .1 * n3)) * .85)
    V, F = grid(X, Y, Z); g['stone'].add(V, F[keep(V[:, 0], V[:, 1])[F].all(1)], np.clip(c.reshape(-1, 3), .01, 1))
def water():
    g = Geo(); xs = np.arange(-420, 2620, 3.); t = np.linspace(-.7, 1.6, 74); X, T = np.meshgrid(xs, t, indexing='ij'); Y = Yn(X) + (Yf(X) - Yn(X)) * T; V, F = grid(X, Y, bend(Y) - 6.4 * pp(Y) + .35 * fbm(X * .05, Y * .16, 0, 3)); g.add(V, F, lin('#3c4a44')); m = mat('水', .16, .35, .09, .3, grime=.25, stretch=(.2, 1, 1), fine=1.6); return g.obj('水', m)
def on(x, Y, dz=0): return (x, Y, float(surf(x, Y)[0]) + dz)
def farm(g, ruin):
    p = float(pp(248)); x = 1290
    with At(g, on(x, 262, -2), 1.62 * p, .04) as t: house(t, 74, 44, 40, .62, True, ruin, .7, 8, ['#8a4a38', '#7d4434'], 1, sd=71)
    with At(g, on(x + 118, 256, -2), 1.5 * p, -.06) as t: house(t, 42, 40, 30, .8, False, ruin, .6, 8, ['#b8a589'], 0, sd=74)
    X, Y, Z = on(x - 92, 262)
    if not ruin: tb(g['metal'], np.c_[np.full(6, X), np.full(6, Y), Z + np.array([-2, 80, 81, 88, 95, 98])], [21, 21, 22, 17, 8, 1], lin('#8f918c'), 32)
    else: tb(g['metal'], [(X, Y, Z - 2), (X + 2, Y, Z + 40)], [21, 20], lin('#5d5650'), 32, a=.6); tb(g['metal'], [(X + 8, Y - 14, Z + 14), (X + 70, Y - 26, Z + 12)], [20, 17], lin('#5d5650'), 28, a=.5)
def bridge(g, ruin):
    y0, y1 = 240, 356; n = 60; ys = np.linspace(y0, y1, n); W = 21
    for i in range(n - 1):
        a, b = ys[i], ys[i + 1]; m = (a + b) / 2; p = float(pp(m)); gone = ruin and .30 < (m - y0) / (y1 - y0) < .70 + .05 * noise(m, 3); arch = 1 - 4 * ((m - y0) / (y1 - y0) - .5) ** 2; z = float(bend(m)) + 2 + 5 * arch * p
        if gone: continue
        u = ((m - Yn(XB)) / (Yf(XB) - Yn(XB)) * 3) % 1; low = -13 * p if u < .14 or u > .86 else -2 - 9 * p * (abs(u - .5) * 2.4) ** 2.6; low = max(low, -14 * p); box(g['stone'], (XB - W * p, a, z + low), (XB + W * p, b + .3, z), lin('#8d877b') * R(.9, 1.1), .02, 1, .35 * ruin * (abs((m - y0) / (y1 - y0) - .5) < .3)); box(g['stone'], (XB - W * p * .82, a, z), (XB + W * p * .82, b + .3, z + .4), lin('#55524d') * R(.9, 1.1), .02, 1, .3 * ruin)
        for s in (-1, 1):
            if ruin and noise(m * .3, s) > .25: continue
            box(g['stone'], (XB + s * W * p - 2 * p, a, z), (XB + s * W * p + 1.6 * p, b + .3, z + (9 if i % 6 else 13) * p), lin('#99917f') * R(.88, 1.08), .1, 2, .3 * ruin)
    if ruin:
        for i in range(46): m = R(286, 326); p = float(pp(m)); s = R(6, 20) * p; V, F = stone((s * 1.5, s, s * .8), .2, 3, .1, i); g['stone'].add(V @ rot(*rng.uniform(-1.2, 1.2, 3)).T + (XB + R(-34, 34) * p, m, float(bend(m)) - 6 * p + R(-2, 5) * p), F, lin('#7d776c') * R(.7, 1.1), R(.1, .5))
BR = lambda g, r: across(g, sy, bridge, r)
def lamps(ruin):
    """桥上的灯，一根一根单独的：桥是斜着拉的，灯杆得一直站直"""
    ys = np.linspace(240, 356, 60)
    for i in range(3, 59, 18):
        for s in (-1, 1): m = (ys[i] + ys[i + 1]) / 2; p = float(pp(m)); z = float(bend(m)) + 2 + 5 * (1 - 4 * ((m - 240) / 116 - .5) ** 2) * p; g = geos(); tb(g['metal'], [(XB + s * 21 * p, m, z), (XB + s * 21 * p, m, z + 46 * p)], 1.1 * p, lin('#3b3a38'), 6); V, F = stone((6 * p,) * 3, 1, 4, 0); g['win'].add(V + (XB + s * 21 * p, m, z + 48 * p), F, lin('#ffc06a') * 1.5); q = geos(); across(q, sy, lambda t: [t[k].merge(v) for k, v in g.items()]); yield q, m
def cluster(k, x, ruin):
    r = np.random.default_rng(k * 17 + 3); q = lambda a, b: a + (b - a) * r.random(); H = [(q(-76, -58), q(382, 392)), (q(24, 50), q(366, 374)), (q(-20, 10), q(424, 440)), (q(86, 110), q(404, 424)), (q(-128, -104), q(420, 446)), (q(50, 80), q(462, 490)), (q(-70, -40), q(470, 500))]
    for i, (dx, Y) in enumerate(sorted(H, key=lambda h: -h[1])):
        Y += float(Yf(x + dx)) - 342; g = geos()
        with At(g, on(x + dx, Y, -1.5), 2.0 * float(pp(Y)), q(-.16, .16)) as t: house(t, q(52, 78), q(34, 42), [28, 44, 32][(i + k) % 3], q(.6, .9), (i + k) % 3 != 0, ruin, .72, 10, sd=k * 7 + i + 200)
        yield g, Y
    for i in range(3):
        dx, Y = q(-130, 130), q(378, 460); g = geos()
        with At(g, on(x + dx, Y, -1), q(1., 1.7) * float(pp(Y))) as t: tree(t, 105, ruin, 1100, k * 5 + i, col=('#7a6a34', '#6b6a3a', '#86602c', '#5a5e36'))
        yield g, Y
def clock(g, ruin):
    x, Y = 556, 388; p = float(pp(Y)) * 1.95; h = 118
    with At(g, on(x, Y, -2), p) as t:
        top = h * (.55 if ruin else 1)
        for a, b in (((-15, -15), (15, -15)), ((15, -15), (15, 15))):
            a, b = np.array(a, float), np.array(b, float); u = (b - a) / 30
            f = rot(0, 0, math.atan2(u[1], u[0])).T
            for k, z in enumerate(np.arange(1.9, top, 3.7)):  # 错缝砌，块有大有小
                s = -R(0, 4.5)
                while s < 29.5:
                    w = R(4.6, 8.6); s0, s1 = max(s, 0), min(s + w, 30); m = (s0 + s1) / 2; s += w
                    if s1 - s0 < 1.2 or z > top * (1 - .3 * ruin * (noise(m * .4, a[1], 0, 3) + .5)): continue
                    V, F = stone((s1 - s0 - .22, 2.6, 3.5), .16, 2, .03, k * 31 + int(m)); t['wall'].add(V @ f + (*(a + u * m), z), F, lin('#a59a83') * R(.9, 1.07), min(.95, z / h * 1.1) if ruin else .05)
        box(t['wall'], (-14.6, -14.6, 0), (14.6, 14.6, top * (.62 if ruin else 1)), lin('#9a907b'), .2, 2)
        if not ruin:
            V, F = cube(1); [t['win'].add(V * d + o, F, lin('#ffcf86') * 1.1) for d, o in (((7, .6, 7), (0, -18, 92)), ((.6, 7, 7), (18, 0, 92)), ((3, .6, 6), (0, -18, 52)))]; box(t['stone'], (-19, -19, h), (19, 19, h + 4), lin('#99917f'), .2, 3); V = np.array([[-19, -19, h + 4], [19, -19, h + 4], [19, 19, h + 4], [-19, 19, h + 4], [0, 0, h + 50.]]); t['tile'].add(V, np.array([[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]), lin('#6b3d31')); tb(t['metal'], [(0, 0, h + 46), (0, 0, h + 64)], .8, lin('#333333'), 6)
def bank(g, k, x, ruin):
    """河这边的树，一棵一组"""
    Y = [250, 246, 252, 247][k % 4]
    with At(g, on(x, Y, -2), [1.25, 1.05, 1.4, 1.15][k % 4] * float(pp(Y))) as t: tree(t, 118, ruin, 1500, 60 + k, .6, lean=[-.1, .12, .05, -.05][k % 4], col=('#7a6a34', '#6b6a3a', '#8a5f2a', '#5a5e36'))
def static(g, sg):
    # 电线杆和电线
    P = [on(x, Y) for x, Y in ((150, 240), (470, 243), (800, 238), (1110, 243), (1560, 239), (1900, 243), (2260, 239), (2580, 242))]; J = []
    for i, (x, y, z) in enumerate(P): l = R(-5, 5); tb(g['wood'], [(x, y, z - 4), (x + l * .5, y, z + 74), (x + l, y, z + 146)], [3, 2.6, 2.], lin('#574536'), 8); [plank(g['wood'], (x + l * h / 146 - 21, y - 2, z + h), (x + l * h / 146 + 21, y - 2, z + h + R(-1, 1)), 3, 2.6, lin('#4d3d30'), UP_, i, 3) for h in (136, 122)]; J.append([(x + l + q, y - 2, z + h) for h in (138, 124) for q in (-18, 18)])
    for i, (A, B) in enumerate(zip(J[:-1], J[1:])):
        for j, (a, b) in enumerate(zip(A, B)):
            if (i, j) in ((1, 2), (4, 1), (4, 3)): t = np.linspace(0, .16, 9); a = np.array(a); tb(g['metal'], np.c_[a[0] + 26 * np.sin(t * 6), np.full(9, a[1]), a[2] - 700 * t], .45, lin('#191817'), 4); continue
            t = np.linspace(0, 1, 34); q = np.outer(1 - t, a) + np.outer(t, b); q[:, 2] -= 4 * (22 + 5 * j) * t * (1 - t); tb(g['metal'], q, .45, lin('#191817'), 4)
    # 栅栏、草垛、废车、石头、轮胎、路牌
    for a, b, Y in ((180, 560, 222), (720, 1080, 226), (1780, 2300, 224)):
        x = a
        while x < b:
            if rng.random() < .86: X, y, z = on(x, Y + R(-2, 2)); l = R(-3, 3); plank(g['wood'], (X, y, z - 3), (X + l, y + R(-2, 2), z + 25), 3.2, 3.2, pick(WOOD), (0, 1, 0), int(x), 3)
            if rng.random() < .62: X, y, z = on(x, Y); X2, y2, z2 = on(x + 29, Y); [plank(g['wood'], (X, y - 2, z + h + R(-1, 1)), (X2, y2 - 2, z2 + h + R(-5, 2)), 3, 1.6, pick(WOOD), UP_, int(x), 4) for h in (10, 19) if rng.random() < .8]
            x += 29
    for x, Y, az, c in ((905, 236, .2, '#5a6e78'), (1700, 232, 2.9, '#7a3b2c'), (2120, 238, .1, '#8b8578')): SC.car(sg, on(x, Y, -1.5), az, c, van=x > 2000)
    for x, Y in ((400, 238), (424, 242), (1010, 246), (1980, 236)): X, y, z = on(x, Y); th = np.linspace(0, 6.283, 40); V, F = tube([(X - 13, y, z + 12), (X - 12, y, z + 12), (X + 12, y, z + 12), (X + 13, y, z + 12)], [11.5, 13, 13, 11.5], 40); n0 = g['grass'].n; g['grass'].add(V, F[0], lin('#867550')); [g['grass'].F.append(f + n0) for f in F[1:]]; g['grass'].V.append(np.zeros((0, 3))); g['grass'].C.append(np.zeros((0, 4)))
    for i in range(900): x, Y = R(-60, 2560), R(-190, 258); s = R(.8, 4.6) * R(.4, 1.3); V, F = stone((s * 1.4, s * 1.2, s * .8), .6, 3, .14, i); g['stone'].add(V @ rot(0, 0, R(0, 6)).T + on(x, Y, s * .15), F, pick(ST) * .85, .1)
    for i in range(300): x = R(-60, 2560); q = rng.random() < .5; Y = float(Yn(x) + R(-6, 5) if q else Yf(x) + R(-4, 6)); s = R(3, 9) * float(pp(Y)); V, F = stone((s * 1.4, s * 1.2, s * .8), .6, 4, .14, i); g['stone'].add(V + (x, Y, float(bend(Y)) - 4 * float(pp(Y))), F, pick(ST) * .7, .1)
    for x, Y, a, b in PUD:
        t = np.linspace(0, 6.283, 49)[:-1]; q = 1 + .28 * fbm(np.cos(t) * 1.3 + x, np.sin(t) * 1.3, 0, 5, 3); P = np.c_[x + np.cos(t) * a * q, Y + np.sin(t) * b * 1.6 * q]; z = float(surf(x, Y)[0].mean()) + .25; V = np.vstack([np.c_[P, np.full(48, z)], [[x, Y, z]]]); g['pud'].add(V, np.c_[np.arange(48), (np.arange(48) + 1) % 48, np.full(48, 48)], lin('#23282a'))
    for i in range(150):
        x, Y = R(60, 2500), R(4, 236); o = on(x, Y, .8); u = rng.random()
        if u < .4: a = R(0, 6.28); l = R(8, 26); plank(g['wood'], o, (x + l * math.cos(a), Y + l * math.sin(a), o[2] + R(0, 1.5)), 3, 1.4, pick(WOOD), UP_, i, 3)
        elif u < .7: SC.slab(sg['paint'], o, rot(R(-.2, .2), R(-.2, .2), R(0, 6)), R(6, 15), R(5, 11), .8, SC.pick(SC.PAINT), .2, 4, .06)
        elif u < .76: SC.tire(sg['rub'], (x, Y, o[2] + 3), 11, 8, rot(R(-.1, .1), R(-.1, .1), 0))
        elif u < .84: a = R(0, 6.28); [plank(g['bone'], (x + 2.4 * j * math.cos(a), Y + 2.4 * j * math.sin(a), o[2]), (x + 2.4 * j * math.cos(a) - 5 * math.sin(a), Y + 2.4 * j * math.sin(a) + 5 * math.cos(a), o[2] + 1.6), .9, .9, lin('#b5ab95'), UP_, j, 2) for j in range(5)]
    # 草：路上没有，边上高
    n = 30000 if TEST else 64000; x, Y = rng.uniform(-80, 2560, n), rng.uniform(-195, 440, n); z, r, fu = surf(x, Y); d = fbm(x * .013, Y * .018, 0, 61); k = (r > 1.02) & (rng.random(n) < ss(-.35, .45, d) * .9 + .1) & ~((Y > Yn(x) - 1) & (Y < Yf(x) + 2)) & (fu < .4); x, Y, z = x[k], Y[k], z[k]; edge = np.where((Y > 205) | (Y < 4), 1.9, 1.) * pp(Y); h = rng.uniform(2.6, 6., len(x)) * edge; blades(g['grass'], np.c_[x, Y, z - .4], h, .34 * edge, ['#80785a', '#6b6647', '#8d8260', '#5c5a40', '#776849'])
    x = rng.uniform(-80, 2560, 5200); q = rng.random(5200) < .5; Y = np.where(q, Yn(x) + rng.normal(0, 3, 5200), Yf(x) + rng.normal(0, 3, 5200)); k = (np.abs(x - XB) > 30) & (fbm(x * .02, Y * .01, 0, 71) > -.12); x, Y = x[k], Y[k]; p = pp(Y); blades(g['grass'], np.c_[x, Y, bend(Y) - 5 * p], rng.uniform(12, 25, len(x)) * p, .5 * p, ['#7d7446', '#686a3e', '#94834f'], .25, 6)
    # 远处的山林、城
    n = 5200; x, Y = rng.uniform(-420, 2620, n), 470 + 560 * rng.random(n) ** 1.5; z, _, _ = surf(x, Y); k = fbm(x * .006, Y * .006, 0, 81) > -.05; x, Y, z = x[k], Y[k], z[k]
    for a, b, c in zip(x, Y, z): s = max(4.5, 17 * float(pp(b)) ** .6) * R(.6, 1.3); V, F = stone((s, s, s * R(1, 1.5)), 1., 3, .2, int(a)); g['leaf'].add(V + (a, b, c + s * .3), F, pick(['#454a38', '#4f523c', '#565240', '#3f4436']))
    r2 = np.random.default_rng(31)       # 往左接到镇子后头
    x, Y = r2.uniform(-1300, -420, 2200), 470 + 560 * r2.random(2200) ** 1.5; z, _, _ = surf(x, Y); k = fbm(x * .006, Y * .006, 0, 81) > -.05
    for a, b, c in zip(x[k], Y[k], z[k]): s = max(4.5, 17 * float(pp(b)) ** .6) * r2.uniform(.6, 1.3); V, F = stone((s, s, s * r2.uniform(1, 1.5)), 1., 3, .2, int(a)); g['leaf'].add(V + (a, b, c + s * .3), F, lin(['#454a38', '#4f523c', '#565240', '#3f4436'][int(4 * r2.random())]))
    for i in range(110): x = 1150 + 1100 * rng.random() + R(-160, 160); w = R(9, 24); c = 1 - min(1, abs(x - 1740) / 760); h = R(2, 10) + 34 * c ** 1.3 * rng.random() ** 1.6; z = float(bend(1500)) - 6; box(g['city'], (x - w / 2, 1500, z), (x + w / 2, 1503, z + 22 + h), lin('#6f7478') * R(.8, 1.1), .02, 1); (rng.random() < .5) and box(g['city'], (x - w / 2, 1500, z), (x - w * R(-.1, .2), 1503, z + 24 + h * R(1.02, 1.3)), lin('#6f7478') * R(.8, 1.1), .02, 1)
UP_ = (0, 0, 1)
CX = [208, 400, 760, 960, 1160, 1380, 1600, 1830, 2060, 2290]; BT = [(320, 0), (520, 1), (1090, 2), (1510, 3), (1760, 0), (2010, 1), (2370, 2)]
def one(fn, Y, *a):
    def f(ruin): g = geos(); fn(g, *a, ruin); yield g, Y
    return f
# 名字、怎么搭、是不是河这边的
PARTS = [(f'v{i}', lambda r, i=i, x=x: cluster(i, x, r), 0) for i, x in enumerate(CX)] + [('clock', one(clock, 388), 0), ('bridge', one(BR, 300), 1), ('farm', one(farm, 258), 1)] + [(f't{i}', one(bank, [250, 246, 252, 247][k % 4], k, x), 1) for i, (x, k) in enumerate(BT)] + [('bridge', lamps, 2)]        # 2：立在桥上的，塌了就没了
def layer(x, Y): x, Y = np.asarray(x, float), np.asarray(Y, float); return np.select([Y >= 1400, Y < Yn(x) + 9, Y < Yf(x) - 9, Y < 560], [4, 0, 1, 2], 3)
def main(what=('base', 'a', 'b')):
    """base 各层的地，a 完好的房子和树，b 沦陷以后的；三份可以同时开着渲"""
    global rng
    begin(); M = mats(); M['stone'] = mat('地', .93, .75, .12, .24, 0, grime=.28, stretch=(1, 1, 1), fine=1.7); MS = SC.mats(); g = geos(); g['city'] = Geo(); g['pud'] = Geo(); g['bone'] = Geo(); M['pud'] = mat('水洼', .06, 0, .1, .1, grime=0); M['bone'] = mat('骨', .8, .2, .2, .2, grime=.4); M['city'] = mat('城', .9, 0, .1, .3, grime=.4); sg = SC.geos(); static(g, sg); d = 4. if TEST else 2.6
    L = cut(g, layer, 5); T = [(-420, np.arange(-200, 440, d), lambda x, Y: Y < Yn(x) + 11), (-420, np.arange(190, 570, d), lambda x, Y: (Y > Yn(x) - 60) & (Y < Yf(x) + 60)), (-420, np.r_[np.arange(326, 420, d), np.arange(420, 576, 5)], lambda x, Y: (Y > Yf(x) - 9) & (Y < 572)), (-1300, np.geomspace(486, 1500, 60), lambda x, Y: Y > 0)]; lay = []
    for i, q in enumerate(L): o = place(q, f'层{i}', M); i < 4 and (terrain(e := geos(), *T[i]), o.extend(place(e, f'地{i}', M))); lay.append(o)
    lay[0] += SC.place(sg, '车', MS); W = water(); near, bed, bnk, hill, city = lay; st = mat('石', .9, .7, .16, .3, .35, 30, .5); M2 = dict(M, stone=st); O, S = {}, []
    def rect(g): V = np.vstack([v for q in g.values() for v in q.V if len(v)]); x, y = V[:, 0] + AX * V[:, 1], BY * V[:, 1] + V[:, 2]; return [round(float(v), 2) for v in (x.min() - 1.5, y.min() - 1.5, x.max() + 1.5, y.max() + 1.5)]
    for name, fn, nr in PARTS:
        for i, ((ga, Y), (gb, _)) in enumerate(zip(fn(False), fn(True))): k = f'{name}{nr}.{i}'; O[k, 0], O[k, 1] = place(ga, k + 'a', M2), place(gb, k + 'b', M2) if nr < 2 else []; S.append(dict(n=name, k=k, near=min(nr, 1), up=nr // 2, Y=round(float(Y), 1), a=rect(ga), b=rect(gb)))
    # 画面上不叠着的凑一张
    G = {0: [], 1: []}
    for q in S:
        u = [min(q['a'][0], q['b'][0]), min(q['a'][1], q['b'][1]), max(q['a'][2], q['b'][2]), max(q['a'][3], q['b'][3])]; hit = lambda v: u[0] < v[2] + 3 and v[0] < u[2] + 3 and u[1] < v[3] + 3 and v[1] < u[3] + 3; q['g'] = next((i for i, c in enumerate(G[q['near']]) if not any(hit(v) for v in c)), len(G[q['near']])); q['g'] == len(G[q['near']]) and G[q['near']].append([]); G[q['near']][q['g']].append(u)
    json.dump(dict(box=BX, sp=S), open(os.path.join(OUT, 'land.json'), 'w')); print('一栋一栋的', len(S), '分几张', [len(G[0]), len(G[1])], flush=True)
    show = lambda r: [hide(v, k[1] != r) for k, v in O.items()]; sky(.62, 2.6, (-.5, -.42, .76), .6)
    if 'base' in what: base(show, near, bed, bnk, hill, city, W)
    def sheet(pre, r, k, n):       # 只留这一张上的，别的连影子都不要：挪开了露出来的那面不能是黑的
        for nr in (0, 1):
            for i in range(len(G[nr])):
                if os.environ.get('RESUME') and os.path.exists(os.path.join(OUT, f'{pre}{nr}{i}{"_s" if SHADE else ""}.npy')): continue       # RESUME=1：断了接着渲
                show(2); mine = [o for q in S if q['near'] == nr and q['g'] == i for o in O[q['k'], r]]; hide(mine, False); see(mine, (near if nr else bnk) + bed + [W]); shoot(f'{pre}{nr}{i}', BX['fore' if nr else 'far'], k if nr else k * .76, n)       # 对岸的隔着雾，小一号就够
    for r in (0, 1):
        if 'ab'[r] in what: sheet('ab'[r], r, K, SPP // 2)
    if 'a' in what and not SHADE: lightsoff(M, 6.); sheet('e', 0, K / 2, SPP // 2)
def base(show, near, bed, bnk, hill, city, W):
    have = lambda n: os.environ.get('RESUME') and os.path.exists(os.path.join(OUT, n + ('_s' if SHADE else '') + '.npy')); lands = [o for q in (near, bed, bnk, hill) for o in q if o.name.startswith('地')]
    def go(n, vis, hold, box, k, spp=SPP, tiles=1, r=2, more=()):       # 相邻两层的地叠着一段，不拍的那层要整个拿掉，不然互相投影，露出黑的碎块
        if have(n) and all(have(f'{n}_{m}') for m in more): return
        show(r); hide(lands); hide([o for o in lands if o in vis], False); see(vis, hold); have(n) or shoot(n, BX[box], k, spp, tiles=tiles); 'n' in more and (have(n + '_n') or normals(n + '_n', BX[box], K / 2)); 'y' in more and (have(n + '_y') or ypass(n + '_y', BX[box], k / 2)); hide(lands, False)
    go('near', near, [W], 'near', K, tiles=TL, more='ny'); go('wat', bed + [W], [], 'wat', K)
    if SHADE: go('shb', near + [W], [], 'near', K, r=1); go('sha', near + [W], [], 'near', K, r=0)
    go('bank', bnk, [W], 'bank', K, r=0 if SHADE else 2, more='y'); go('hill', hill, [], 'hill', K * .6, more='y'); go('city', city, [], 'city', K * .6)
def span():
    """只换河湾那座桥：桥身两份（a90 完好、b90 炸断），地上的影子连旧桥的一起再算一遍（91 新的、92 旧的），bay_bridge.py 拿去补到现成的图里"""
    begin(); M = mats(); M['stone'] = mat('地', .93, .75, .12, .24, 0, grime=.28, stretch=(1, 1, 1), fine=1.7); g = geos(); g['pud'] = Geo(); M['pud'] = mat('水洼', .06, 0, .1, .1, grime=0); M['bone'] = mat('骨', .8, .2, .2, .2, grime=.4); d = 2.6
    terrain(g, -420, np.arange(-200, 440, d), lambda x, Y: Y < Yn(x) + 11); near = place(g, '近', M); g = geos(); terrain(g, -420, np.arange(190, 570, d), lambda x, Y: (Y > Yn(x) - 60) & (Y < Yf(x) + 60)); bed = place(g, '河床', M); W = water(); M2 = dict(M, stone=mat('石', .9, .7, .16, .3, .35, 30, .5)); O = {}
    for v, fn in ((0, BR), (1, bridge)):
        for r in (0, 1): g = geos(); fn(g, r); O[v, r] = place(g, f'桥{v}{r}', M2)
    sky(.62, 2.6, (-.5, -.42, .76), .6); allo = near + bed + [W]
    for r in (0, 1):
        for v in (0, 1):
            [hide(o, k != (v, r)) for k, o in O.items()]
            if not v: see(O[v, r], allo); shoot(f'{"ab"[r]}90', (690, 170, 830, 310), K, SPP // 2)
            if SHADE: hide(bed); see(near + [W], []); shoot(f'{"ab"[r]}9{v + 1}', (640, 180, 940, 345), K, SPP); hide(bed, False)
whole, ruin, ground = (lambda: main(('a',))), (lambda: main(('b',))), (lambda: main(('base',)))
def fore():
    """最前头的一排草、桩子、废料，挡在丧尸脚前面"""
    begin(); M = mats(); MS = SC.mats(); g = geos(); sg = SC.geos(); n = 5200; x, Y = rng.uniform(-60, 2560, n), rng.uniform(-150, -26, n); k = fbm(x * .012, 0, 0, 91) + .3 * fbm(x * .05, Y * .05, 0, 92) > -.02; x, Y = x[k], Y[k]; blades(g['grass'], np.c_[x, Y, np.zeros(len(x)) - 1], rng.uniform(9, 25, len(x)), .55, ['#8d8250', '#776f42', '#9c8d58', '#5d5a36', '#7d683f'], .4, 6)
    for a, b in ((330, 640), (1240, 1500), (1900, 2160)):
        for x in np.arange(a, b, 38): l = R(-6, 6); plank(g['wood'], (x, -60, -3), (x + l, -62, R(20, 34)), 4, 4, pick(WOOD), (0, 1, 0), int(x), 3); rng.random() < .6 and plank(g['wood'], (x, -63, 18 + R(-3, 3)), (x + 38, -63, 16 + R(-8, 3)), 3.6, 1.8, pick(WOOD), UP_, int(x), 4)
    for x in (250, 860, 1130, 1700, 2280): [SC.tire(sg['rub'], (x + R(-8, 8), -52 + R(-6, 6), 4 + 8 * j), 13, 9, rot(R(-.2, .2), R(-.2, .2), 0)) for j in range(1 + int(x) % 3)]; SC.drumcan(sg, (x + 40, -58, 6), '#7a3b2c' if x % 3 else '#4a5f68', lie=R(0, 3))
    for i in range(160): x, Y = R(-60, 2560), R(-140, -30); s = R(3, 12) * R(.5, 1.2); V, F = stone((s * 1.4, s * 1.2, s * .8), .5, 4, .14, i); g['stone'].add(V @ rot(0, 0, R(0, 6)).T + (x, Y, s * .15), F, pick(ST) * .7, .15)
    place(g, '前', M); SC.place(sg, '前废', MS); sky(.62, 2.6, (-.5, -.42, .76), .6); shoot('fore', (-140, -150, 2500, 60), K, SPP, tiles=TL)
for a in (sys.argv[sys.argv.index('--') + 1:] or ['main', 'fore']): globals()[a]()
