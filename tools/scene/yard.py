"""后院：坡顶的平地上，十四块菜地、伙房、鸡舍。YARD=1 跑 town.py 的时候接着摆进去（同一个场景，跟镇子的图接得上）。
地里长的菜、灶台、炊事车、鸡是游戏里叠上去的（tools/paint/farm.py），这儿只有地方。游戏里的画面坐标 = (u + .391 v - 146, 420 + .826 v)，src/camp.js 的 YARD 照这个写"""
import scrap as S; Q = S.geos(); QM = S.mats(); yr = np.random.default_rng(1226); yq = lambda a, b: a + (b - a) * yr.random(); Z = 420.
PLOTS = [(u, v) for v, us in ((-126, (-1400, -1296, -1192, -1088)), (-194, (-1400, -1296, -1192, -1088)), (-262, (-1400, -1296, -1192, -1088)), (-330, (-1192, -1088))) for u in us]
gy = lambda x, y: gz(x, y) + (fbm(np.asarray(x, float) * .03, np.asarray(y, float) * .03) * 4 - 6) * pp(y)
def pl(a, b, w, t, c=None, up=(0, 0, 1)): plank(Q['wood'], a, b, w, t, S.pick(S.WOOD) if c is None else lin(c), up, int(yr.integers(999)), 4, rough=.06)
# ---- 菜地：木板围一圈，翻过的土，三道垄 ----
soil = Geo()
for k, (u, v) in enumerate(PLOTS):
    A1, B1 = np.meshgrid(np.linspace(-45, 45, 60), np.linspace(-25, 25, 46), indexing='ij'); h = 4.4 + 2.6 * np.cos(B1 / 16.7 * 2 * math.pi) + fbm(A1 * .22 + k * 7, B1 * .22, 0, 30 + k) * 1.7 + fbm(A1 * .7, B1 * .7 + k, 0, 31) * .6; V, F = grid(u + A1, v + B1, Z + h - 1.5); soil.add(V, F, lin(['#4b3826', '#54402b', '#463424'][k % 3]) * yq(.9, 1.1), np.clip(.35 - h.ravel() * .05, 0, .4))
    for s in (-1, 1): pl((u - 48, v + s * 27, Z + 3.4 + yq(-.5, .5)), (u + 48, v + s * 27, Z + 3.4 + yq(-.5, .5)), 2.4, 9, up=(0, 0, 1)); pl((u + s * 47.4, v - 28, Z + 3.2), (u + s * 47.4, v + 28, Z + 3.2), 2.4, 8.4)
    [pl((u + a * 47, v + b * 27, Z - 3), (u + a * 47, v + b * 27, Z + 10.5), 3, 3, up=(1, 0, 0)) for a in (-1, 1) for b in (-1, 1)]
    if k % 3 == 1: V, F = stone((9, 1.4, 6.4), .1, 2, .02); pl((u - 39, v - 30, Z), (u - 39, v - 30, Z + 15), 1.6, 1.6, up=(1, 0, 0)); Q['paint'].add(V + (u - 39, v - 31, Z + 16), F, lin(['#8a7340', '#4f6448', '#7a3b2c', '#6b6a66'][k % 4]))
soil.obj('菜土', mat('菜土', .97, 1.1, .3, .4, grime=.2, fine=1.6))
# ---- 路：踩出来的土路上铺着板子、石板 ----
def path(P, step=11., w=19, kind=0):
    P = spline_(P); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s = 0
    while s < d[-1]:
        x, y = np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1]); i = min(len(P) - 2, int(np.searchsorted(d, s))); a = math.atan2(*(P[i + 1] - P[i])[::-1]); n = np.array([-math.sin(a), math.cos(a)]) * w / 2; j = yq(-1.6, 1.6); z = float(gy(x, y))
        if yr.random() < .93: pl((x + n[0] + j, y + n[1] + j, z + 1.6 + yq(-.4, .4)), (x - n[0] + yq(-2, 2), y - n[1], z + 1.6 + yq(-.4, .4)), step * .82, 2.2)
        s += step
def spline_(P): P = np.asarray(P, float); t = np.linspace(0, len(P) - 1, 60); return np.c_[np.interp(t, range(len(P)), P[:, 0]), np.interp(t, range(len(P)), P[:, 1])]
path([(-1240, -32), (-1140, -42), (-1050, -60), (-985, -84)]); path([(-1246, -36), (-1246, -96), (-1245, -160), (-1244, -230), (-1243, -296)], 13, 9)
# ---- 伙房：石头小屋，前头搭一个瓦楞铁棚子，灶就在棚子前头 ----
with At(G, (-1092, 92, Z - 2), 1.62, .02) as t: house(t, 66, 40, 32, .72, True, False, .95, 26, pal=['#b3a68c'], tile=0, sd=4, chim=2)
hx0, hx1, v0, v1 = -1236, -1040, 18, 62; [pl((x, v0, Z - 6), (x + yq(-1, 1), v0, Z + 58), 4.6, 4.6, '#6b543d', (1, 0, 0)) for x in np.linspace(hx0 + 6, hx1 - 6, 4)]; [pl((x, v1 + 14, Z - 6), (x, v1 + 14, Z + 76), 4.6, 4.6, '#6b543d', (1, 0, 0)) for x in (hx0 + 6, hx0 + 62)]
pl((hx0, v0, Z + 58), (hx1, v0, Z + 58), 4.4, 5, '#7a6248'); pl((hx0, v1 + 14, Z + 76), (hx0 + 66, v1 + 14, Z + 76), 4.4, 5, '#7a6248')
for i, x in enumerate(np.arange(hx0 - 6, hx1, 30)): S.corr(Q['paint'], (x + yq(-1, 1), v0 - 12 + yq(-2, 2), Z + 57 + yq(0, 1)), S.fr((1, 0, 0), (0, 74, 23.4)), 32, 78 + yq(-3, 3), S.lin(['#7a3b2c', '#6b6a66', '#8b8578', '#3d5a66', '#6b6a66', '#7a3b2c', '#8b8578'][i % 7]) * yq(.9, 1.1), 5.6, 1.7, dent=1.3)
# 棚子底下：案板、一排罐子、麻袋、劈柴
pl((-1216, 40, Z + 24), (-1132, 40, Z + 24), 22, 3, '#9a8468'); [pl((x, 40 + s * 8, Z - 4), (x, 40 + s * 8, Z + 23), 3.4, 3.4, '#6b543d', (1, 0, 0)) for x in (-1210, -1138) for s in (-1, 1)]
for i, x in enumerate(np.arange(-1210, -1140, 11.5)): r_ = yq(3, 4.6); h_ = yq(7, 12); tb(Q['paint' if i % 2 else 'iron'], [(x, 40 + yq(-3, 3), Z + 25.6), (x, 40, Z + 25.6 + h_), (x, 40, Z + 26.4 + h_), (x, 40, Z + 27 + h_)], [r_, r_, r_ * .8, .4], lin(['#8b8578', '#7a3b2c', '#6b6a66', '#4f6448'][i % 4]), 16)
for i in range(7): S.bag(Q['bag'], (-1118 + (i % 4) * 15 + yq(-2, 2) + (7 if i > 3 else 0), 30 + yq(-3, 3), Z + 4 + 8 * (i > 3)), yq(-.4, .4), 1.05)
for j in range(5):
    for i in range(11 - j): x = -1262 + i * 0 ; tb(Q['wood'], [(-1266 + yq(-1, 1), 74 - i * 6.6 - j * 3.3, Z + 2 + j * 5.8), (-1248 + yq(-1, 1), 74 - i * 6.6 - j * 3.3, Z + 2 + j * 5.8)], yq(2.7, 3.4), S.pick(S.WOOD), 9)
[S.drumcan(Q, p, c) for p, c in (((-1022, 26, Z), '#3d5a66'), ((-1010, 38, Z), '#6e3a2b'))]; S.crate(Q, (-1060, 2, Z), (22, 15, 11), .2); S.crate(Q, (-1058, 3, Z + 12), (17, 12, 9), -.25, '#7a6248'); S.crate(Q, (-1090, 0, Z), (19, 13, 10), .05, '#5c6443')
# 门口一盏灯，棚檐下挂两盏
def lamp(x, y, z, h=70): tb(Q['iron'], [(x, y, z - 6), (x, y, z + h), (x + 7, y - 4, z + h + 4)], 1.5, lin('#3b3835'), 6); V, F = stone((7,) * 3, 1., 4, 0); G['win'].add(V + (x + 9, y - 5, z + h), F, lin('#ffc06a') * 1.6)
for x in (-1200, -1130, -1064): V, F = stone((6, 6, 7), 1., 4, 0); tb(Q['iron'], [(x, v0, Z + 56), (x, v0, Z + 48)], .5, lin('#3b3835'), 5); G['win'].add(V + (x, v0, Z + 45), F, lin('#ffc06a') * 1.7)
[lamp(x, y, Z) for x, y in ((-1262, -92), (-1020, -52), (-1448, -92), (-1140, -372))]
# ---- 晾着的围裙、抹布 ----
for x in (-1300, -1376): pl((x, 66, Z - 4), (x, 66, Z + 62), 3.4, 3.4, '#6b543d', (1, 0, 0)); pl((x, 56, Z + 60), (x, 76, Z + 60), 2.6, 2.6, '#6b543d')
s_ = np.linspace(0, 1, 10); tb(G['wood'], np.c_[-1376 + 76 * s_, np.full(10, 58.), Z + 60 - 14 * s_ * (1 - s_)], .4, lin('#3a342c'), 4)
for u0, w, h, c in ((.10, 12, 20, '#b9b2a0'), (.30, 11, 18, '#c4bda9'), (.48, 6, 9, '#8f5f55'), (.60, 12, 21, '#b2ab98'), (.80, 7, 10, '#8b95a0')): A1, B1 = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 9), indexing='ij'); V, F = grid(-1376 + 76 * u0 + A1 * w * (1 - .16 * (1 - B1)), 57.4 + np.sin(A1 * 5) * (.4 + B1), Z + 59 - 14 * u0 * (1 - u0) - B1 * h); G['leaf'].add(V, F, lin(c))
# ---- 鸡舍：架高的木板小屋，梯子，一圈铁丝网栅栏 ----
cx, cy = -1430, 34
[pl((cx + a * 24, cy + b * 14, Z - 4), (cx + a * 24, cy + b * 14, Z + 18), 4, 4, '#6b543d', (1, 0, 0)) for a in (-1, 1) for b in (-1, 1)]
for i in range(8): pl((cx - 29, cy - 17, Z + 19 + i * 5), (cx + 29, cy - 17, Z + 19 + i * 5), 1.8, 4.7, ['#7a3b2c', '#8a4634', '#6f3428'][i % 3], (0, 0, 1)); pl((cx + 29, cy - 17, Z + 19 + i * 5), (cx + 29, cy + 17, Z + 19 + i * 5), 1.8, 4.7, ['#6f3428', '#7a3b2c'][i % 2], (0, 0, 1))
for s in (-1, 1): S.corr(Q['paint'], (cx - 35, cy, Z + 74), S.fr((1, 0, 0), (0, s * 24, -19)) if s < 0 else S.fr((-1, 0, 0), (0, 24, -19)) if 0 else S.fr((1, 0, 0), (0, s * 24, -19)), 70, 32, S.lin('#6b6a66'), 5.6, 1.6)
V, F = grid(*[np.array(q, float).reshape(2, 2) for q in ([cx + 28.6] * 4, [cy - 17, cy, cy + 17, cy], [Z + 57, Z + 73, Z + 57, Z + 73])]); Q['wood'].add(V, F, lin('#6f3428'))
V, F = cube(1); Q['glass'].add(V * (7, .7, 8) + (cx - 12, cy - 18.2, Z + 30), F, lin('#14110e')); [pl((cx - 12 + a, cy - 18.6, Z + 21), (cx - 12 + a, cy - 18.6, Z + 40), 1.8, 1.4, '#9a8468', (0, 1, 0)) for a in (-8, 8)]; G['win'].add(V * (5, .7, 4) + (cx + 14, cy - 18.2, Z + 42), F, lin('#ffb255') * .9)
pl((cx - 12, cy - 19, Z + 20), (cx - 22, cy - 50, Z + 1), 9, 1.8, '#9a8468'); [pl((cx - 16.6 - .323 * q * 10, cy - 24 - q * 10, Z + 18.6 - q * 6.1), (cx - 8.4 - .323 * q * 10, cy - 24 - q * 10, Z + 18.6 - q * 6.1), 1.6, 1.4, '#6b543d') for q in np.arange(0, 2.8, .55)]
FN = [(-1496, 8), (-1504, -62), (-1420, -74), (-1330, -70), (-1322, 12)]
for a, b in zip(FN[:-1], FN[1:]):
    a, b = np.array(a, float), np.array(b, float); L_ = np.linalg.norm(b - a); n = max(2, int(L_ / 24))
    for i in range(n + 1): p = a + (b - a) * i / n; pl((*p, Z - 4), (*(p + (yq(-1, 1), 0)), Z + 25 + yq(-1.5, 1.5)), 2.8, 2.8, None, (1, 0, 0))
    for z in (6, 15, 23): tb(Q['iron'], [(*a, Z + z), (*((a + b) / 2), Z + z - .7), (*b, Z + z)], .36, lin('#8d8a84'), 4)
    for q in np.arange(0, L_, 4.4): p, p2 = a + (b - a) * q / L_, a + (b - a) * min(1, (q + 6) / L_); tb(Q['iron'], [(*p, Z + 3), (*p2, Z + 23)], .2, lin('#8d8a84'), 3); tb(Q['iron'], [(*p2, Z + 3), (*p, Z + 23)], .2, lin('#8d8a84'), 3)
# ---- 水井泵、水桶、独轮车、稻草人、堆肥 ----
tb(Q['iron'], [(-1296, -62, Z - 3), (-1296, -62, Z + 26), (-1296, -62, Z + 30)], [4, 4, 4.8], lin('#3d5a66'), 14); tb(Q['iron'], [(-1296, -62, Z + 22), (-1286, -65, Z + 20), (-1284, -65.6, Z + 15)], 1.7, lin('#3d5a66'), 8); tb(Q['iron'], [(-1296, -62, Z + 30), (-1306, -58, Z + 36), (-1322, -52, Z + 22)], 1.2, lin('#4a4743'), 7)
V, F = stone((30, 16, 9), .2, 4, .04); Q['conc'].add(V + (-1282, -68, Z + 3), F, S.pick(S.CONC)); V, F = cube(1); Q['glass'].add(V * (12.6, 5.6, .3) + (-1282, -68, Z + 7.6), F, lin('#33454a'))
def pail(x, y, c): tb(Q['iron'], [(x, y, Z), (x, y, Z + 9), (x, y, Z + 9.01), (x, y, Z + 2)], [3.6, 4.8, 4.2, 3.4], lin(c), 16); tb(Q['iron'], [(x - 4.6, y, Z + 9), (x - 3, y, Z + 14.5), (x + 3, y, Z + 14.5), (x + 4.6, y, Z + 9)], .35, lin('#5a5750'), 5)
pail(-1262, -72, '#8f918c'); pail(-1252, -64, '#7d807c'); pail(-1140, -92, '#8f918c')
M_ = rot(0, math.pi / 2, .3); wx, wy = -1036, -120; S.tire(Q['rub'], (wx + 22, wy, Z + 7), 8, 3, rot(math.pi / 2, 0, 0)); V, F = stone((34, 20, 12), .25, 4, .03); V[:, 0] *= 1 + .25 * (V[:, 2] / 6); Q['paint'].add(V + (wx, wy, Z + 17), F, lin('#4f6448')); [pl((wx - 40, wy + s * 8, Z + 17), (wx + 20, wy + s * 5, Z + 9), 2, 2, '#7a6248') for s in (-1, 1)]; [pl((wx - 12, wy + s * 8, Z + 11), (wx - 14, wy + s * 8, Z), 1.8, 1.8, '#4a4743') for s in (-1, 1)]
for i in range(16): s0 = yq(3, 5); V, F = stone((s0 * 1.3, s0, s0), 1., 4, .1, i); G['leaf'].add(V + (wx + yq(-13, 13), wy + yq(-6, 6), Z + 23 + yq(0, 4)), F, lin(['#c0762c', '#b8692a', '#8f7c40'][i % 3]))
sx_, sy_ = -1344, -228; pl((sx_, sy_, Z - 3), (sx_, sy_, Z + 66), 3, 3, '#6b543d', (1, 0, 0)); pl((sx_ - 26, sy_, Z + 47), (sx_ + 26, sy_ + 1, Z + 49), 2.6, 2.6, '#6b543d')
A1, B1 = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 12), indexing='ij'); [Q['cloth'].add(*grid(sx_ + A1 * (11 + 5 * B1), sy_ + s * (4.4 * np.sqrt(np.clip(1 - A1 ** 2, 0, 1)) + .4), Z + 52 - B1 * 30 + 1.4 * np.sin(A1 * 9) * B1), lin('#5a6b72')) for s in (-1, 1)]; [Q['cloth'].add(*grid(sx_ + s * (8 + B1 * 18), sy_ + A1 * 3.4, Z + 50 - (1 - A1 ** 2) * 0 + A1 * 3.6 - B1 * 3), lin('#566870')) for s in (-1, 1)]
V, F = stone((17, 15, 16), 1., 7, .06); Q['bag'].add(V + (sx_, sy_ - 1, Z + 62), F, lin('#a39271')); [Q['bag'].add(*((lambda V, F: (V + (sx_ + s * 7.4, sy_, Z + 70), F))(*stone((9, 2.6, 9), 1., 5, .04))), lin('#8d7a5c')) for s in (-1, 1)]; [Q['glass'].add(*((lambda V, F: (V + (sx_ + s * 3, sy_ - 8.4, Z + 63), F))(*stone((2., 1., 2.), 1., 3, 0))), lin('#14110e')) for s in (-1, 1)]; tb(Q['cloth'], [(sx_, sy_, Z + 68), (sx_, sy_, Z + 69), (sx_, sy_, Z + 70), (sx_, sy_, Z + 76), (sx_, sy_, Z + 77)], [15, 15, 8, 7, 2], lin('#8a7340'), 20)
for i in range(60): s0 = yq(3, 7); a_ = yq(0, 6.28); r_ = yq(0, 20); V, F = stone((s0 * 1.4, s0, s0 * .7), .8, 4, .1, i); G['leaf' if i % 3 else 'wood'].add(V + (-1008 + r_ * math.cos(a_), -196 + r_ * .7 * math.sin(a_), Z + max(0, 15 - r_ * .75) * yq(.4, 1)), F, lin(['#4a3b28', '#5d6236', '#6b5a3a'][i % 3]))
# ---- 后头：果树、木栅栏、风车水泵；地上的草，路和菜地上不长 ----
for k, (x, y, s0, c) in enumerate(((-1560, 150, 1.25, 0), (-1470, 190, 1.4, 1), (-1330, 176, 1.15, 0), (-1230, 240, 1.35, 1), (-1652, 92, 1.1, 1), (-1400, 300, 1.4, 0), (-1130, 270, 1.3, 0), (-1560, 330, 1.4, 1), (-1010, 236, 1.1, 1), (-1640, 240, 1.5, 0), (-1290, 390, 1.5, 0), (-1480, 470, 1.6, 1), (-1130, 450, 1.5, 1), (-1985, -340, 1.2, 0))):
    with At(G, (x, y, float(gy(x, y)) - 2), s0 * float(pp(y))) as t: tree(t, 100, sd=1200 + k, leaves=1900, spread=.52, col=[('#6a7446', '#78804c', '#5c6a3e', '#8d8048'), ('#8f7c40', '#7f7c46', '#a07a3c', '#6d7044')][c])
for x in np.arange(-1700, -970, 27): y = 128 + 10 * math.sin(x * .011); z = float(gy(x, y)); pl((x, y, z - 4), (x + yq(-1, 1), y, z + 27 + yq(-2, 2)), 3.6, 3.6, None, (1, 0, 0)); [pl((x - 1, y - 2, z + h + yq(-1, 1)), (x + 28, 128 + 10 * math.sin((x + 27) * .011) - 2, float(gy(x + 27, y)) + h + yq(-1, 1)), 4.4, 1.6, None, (0, 1, 0)) for h in (11, 21) if yr.random() < .94]
wx, wy = -1520, 236; pz = float(pp(wy)); z = float(gy(wx, wy)); [pl((wx + a * 15, wy + b * 15, z), (wx + a * 3, wy + b * 3, z + 128), 2.6, 2.6, '#6f6b64', (1, 0, 0)) for a in (-1, 1) for b in (-1, 1)]; [pl((wx - 15 * (1 - h / 160), wy - 15 * (1 - h / 160), z + h), (wx + 15 * (1 - h / 160), wy - 15 * (1 - h / 160), z + h), 1.8, 1.8, '#6f6b64') for h in (30, 62, 94)]
# 风车的叶轮另外一张小图（life.py 的 rotor），游戏里会转；这儿只留架子和尾巴
V = np.array([(wx, wy + 4, z + 135), (wx + 26, wy + 16, z + 146), (wx + 30, wy + 18, z + 135), (wx + 26, wy + 16, z + 124)], float); Q['paint'].add(np.vstack([V, V]), np.array([[0, 1, 2, 3], [7, 6, 5, 4]]), lin('#7a3b2c')); pl((wx, wy - 8, z + 134), (wx + 6, wy + 8, z + 134), 4, 4, '#4a4743', (0, 0, 1))
n = 16000; P = np.c_[yr.uniform(-1990, -930, n), -640 + 1100 * yr.random(n)]; ok = np.ones(n, bool)
for u, v in PLOTS: ok &= ~((np.abs(P[:, 0] - u) < 51) & (np.abs(P[:, 1] - v) < 31))
ok &= ~((P[:, 0] > -1250) & (P[:, 1] > -56 - .05 * (P[:, 0] + 1250)) & (P[:, 1] < 66) & (P[:, 0] < -1000)); ok &= ~((P[:, 0] > -1500) & (P[:, 0] < -1326) & (P[:, 1] > -70) & (P[:, 1] < 20) & (yr.random(n) < .8)); ok &= ~((np.abs(P[:, 0] + 1245) < 8) & (P[:, 1] > -300) & (P[:, 1] < -30)); ok &= ~((P[:, 0] > -1140) & (np.abs(P[:, 1] + 60 + .2 * (P[:, 0] + 1050)) < 13)); ok &= P[:, 0] < edge(P[:, 1]) - 600; ok &= ~((np.abs(P[:, 1] + 92) < 11) & (P[:, 0] > -1610) & (P[:, 0] < -1260)); P = P[ok]; p_ = pp(P[:, 1]); P = P[(P[:, 0] < -1010 - 70 * yr.random(len(P))) | (P[:, 1] > -290)]; p_ = pp(P[:, 1]); blades(G['grass'], np.c_[P, gy(P[:, 0], P[:, 1]) - 1], yr.uniform(5, 13, len(P)) * p_, .55 * p_ ** .6, ['#5d6236', '#6f6d3c', '#7d7446', '#4c5530', '#767a42'], r=yr)
for i in range(70): # 灌木、石头
    x, y = yq(-1700, -960), yq(120, 420) if i % 4 else yq(-600, -390); p = float(pp(y)); s0 = yq(5, 12) * p; V, F = stone((s0 * 1.3, s0 * 1.2, s0), 1., 4, .24, i); (G['leaf'] if i % 3 else G['stone']).add(V + (x, y, float(gy(x, y)) + s0 * .3), F, lin(['#8d877b', '#6a7446', '#5f693f'][i % 3]) * yq(.85, 1.15))
# ---- 再往左一段：医务室的空地（12-26 加的）。帐篷四级是 med.py 渲的，游戏里叠上去，这儿只有路、栅栏、树、晾着的床单 ----
yr = np.random.default_rng(712); path([(-1262, -84), (-1400, -89), (-1530, -92), (-1606, -100)], 12, 15); lamp(-1566, -74, Z)
for x in np.arange(-2294, -1727, 27): y = 128 + 10 * math.sin(x * .011); z = float(gy(x, y)); pl((x, y, z - 4), (x + yq(-1, 1), y, z + 27 + yq(-2, 2)), 3.6, 3.6, None, (1, 0, 0)); [pl((x - 1, y - 2, z + h + yq(-1, 1)), (x + 28, 128 + 10 * math.sin((x + 27) * .011) - 2, float(gy(x + 27, y)) + h + yq(-1, 1)), 4.4, 1.6, None, (0, 1, 0)) for h in (11, 21) if yr.random() < .94]
for k, (x, y, s0, c) in enumerate(((-1800, 176, 1.2, 0), (-1925, 214, 1.4, 1), (-2070, 160, 1.15, 0), (-1745, 300, 1.4, 1), (-1880, 370, 1.5, 0), (-2160, 270, 1.4, 1), (-2020, 420, 1.6, 0), (-2190, 440, 1.6, 1))):
    with At(G, (x, y, float(gy(x, y)) - 2), s0 * float(pp(y))) as t: tree(t, 100, sd=1300 + k, leaves=1900, spread=.52, col=[('#6a7446', '#78804c', '#5c6a3e', '#8d8048'), ('#8f7c40', '#7f7c46', '#a07a3c', '#6d7044')][c])
for x in (-2052, -1948): pl((x, 62, Z - 4), (x, 62, Z + 62), 3.4, 3.4, '#6b543d', (1, 0, 0)); pl((x, 52, Z + 60), (x, 72, Z + 60), 2.6, 2.6, '#6b543d')
tb(G['wood'], np.c_[-2052 + 104 * s_, np.full(10, 54.), Z + 60 - 14 * s_ * (1 - s_)], .4, lin('#3a342c'), 4)
for u0, w, h, c in ((.05, 22, 34, '#c4bda9'), (.29, 23, 36, '#bdb6a4'), (.55, 7, 26, '#cfc8b6'), (.64, 5, 30, '#c9c2b0'), (.73, 21, 33, '#b9b2a0')): A1, B1 = np.meshgrid(np.linspace(0, 1, 12), np.linspace(0, 1, 12), indexing='ij'); V, F = grid(-2052 + 104 * u0 + A1 * w, 53.4 + np.sin(A1 * 7 + u0 * 9) * (.5 + 1.3 * B1), Z + 59 - 14 * u0 * (1 - u0) - B1 * h - np.sin(A1 * math.pi) * .8); G['leaf'].add(V, F, lin(c))
n = 5200; P = np.c_[yr.uniform(-2420, -1960, n), -640 + 1100 * yr.random(n)]; p_ = pp(P[:, 1]); blades(G['grass'], np.c_[P, gy(P[:, 0], P[:, 1]) - 1], yr.uniform(5, 13, n) * p_, .55 * p_ ** .6, ['#5d6236', '#6f6d3c', '#7d7446', '#4c5530', '#767a42'], r=yr)
for i in range(34): x, y = yq(-2260, -1700), yq(130, 420) if i % 4 else yq(-600, -300); p = float(pp(y)); s0 = yq(5, 12) * p; V, F = stone((s0 * 1.3, s0 * 1.2, s0), 1., 4, .24, i); (G['leaf'] if i % 3 else G['stone']).add(V + (x, y, float(gy(x, y)) + s0 * .3), F, lin(['#8d877b', '#6a7446', '#5f693f'][i % 3]) * yq(.85, 1.15))
if WEST:
    # 围栏顺着坡顶往西延伸，入口留在两段短栅栏之间。可建区域只铺草石。
    yr = np.random.default_rng(1524)
    for x in np.arange(-3536,-2294,27):
        if -2900 < x < -2830: continue
        y = 128 + 10 * math.sin(x * .011)
        z = float(gy(x, y))
        pl((x,y,z-4),(x+yq(-1,1),y,z+yq(25,29)),3.6,3.6,None,(1,0,0))
        for h in (11,21):
            if yr.random() < .95:
                pl((x-1,y-2,z+h),(x+28,126+10*math.sin((x+27)*.011),float(gy(x+27,y))+h+yq(-1,1)),4.4,1.6,None,(0,1,0))
    for j in range(21):
        x, y = yq(-3650,-2300), yq(155,420)
        with At(G, (x,y,float(gy(x,y))-2), yq(.82,1.55)*float(pp(y))) as t:
            tree(t, 110, sd=2400+j, leaves=1600, spread=.47)
    n = 21500
    P = np.c_[yr.uniform(-3770,-2420,n),yr.uniform(-760,480,n)]
    p_ = pp(P[:,1])
    blades(G['grass'], np.c_[P,gy(P[:,0],P[:,1])-1],yr.uniform(5,13,n)*p_,.55*p_**.6,['#5d6236','#6f6d3c','#7d7446','#4c5530','#767a42'],r=yr)
    for j in range(96):
        x, y = yq(-3480,-2260), yq(-650,230)
        s0 = yq(3,10) * float(pp(y))
        V,F = stone((s0*1.3,s0*1.2,s0),1.,4,.24,j)
        G['stone'].add(V+(x,y,float(gy(x,y))+s0*.28),F,lin(['#8d877b','#6a7446','#5f693f'][j%3])*yq(.85,1.12))
S.place(Q, '院', QM)
