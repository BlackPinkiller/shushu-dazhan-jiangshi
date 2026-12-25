"""墙后头的山镇：一层层往左上摞上去"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from things import *
TEST = float(os.environ.get('T', 0)); K = TEST or 2.4; SPP = 24 if TEST else 80
hz = lambda x, y: np.clip(.60 * (-np.asarray(x, float) - 186) + .30 * np.asarray(y, float), -10, 420)
begin(); M = mats(); G = geos(); i = 0
rows = np.arange(-230, 380, 84.)
for ri, y in enumerate(rows):
    x = -212 - 50 * (ri % 2) - max(0, y - 150) * .35
    while x > -900:
        w = R(92, 122); cx = x - w / 2; z = float(hz(cx, y)); i += 1
        if z < 400 and rng.random() < .94:
            with At(G, (cx, y, z), 1.55, R(-.1, .1)) as t: house(t, w / 1.55, R(36, 42), [30, 46, 34, 48][i % 4] + R(-3, 4), R(.6, .85), i % 3 != 0, False, .62, 34, sd=i, chim=1)
        x -= w + R(4, 22)
# 坡顶的水塔；墙根后头的帐篷和水箱
S_ = __import__('scrap'); bx, by_ = -600, 300; z = float(hz(bx, by_)) - 4
with At(G, (bx, by_, z)) as t:
    for a in range(6): q = a / 6 * 6.283; tb(t['metal'], [(34 * math.cos(q), 34 * math.sin(q), 0), (22 * math.cos(q), 22 * math.sin(q), 116)], 2.6, lin('#5d5a54'), 8); [tb(t['metal'], [(m * math.cos(q), m * math.sin(q), h0), (n * math.cos(q + 1.047), n * math.sin(q + 1.047), h1)], 1.1, lin('#5d5a54'), 6) for m, n, h0, h1 in ((34, 28, 0, 58), (28, 22, 58, 116))]
    tb(t['metal'], np.c_[np.zeros(7), np.zeros(7), [112, 116, 118, 160, 166, 178, 184]], [12, 30, 33, 33, 34, 16, 3], lin('#8a8f8a'), 40)
for k, (x, y) in enumerate(((-262, 236), (-318, 300), (-236, 330))):
    z = float(hz(x, y)); L, W, H = 92, 60, 52; A, B = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(-1, 1, 21), indexing='ij'); zz = H * (1 - np.abs(B) ** 1.5 * .55) - 3 * np.cos(A * 6.3) * (1 - np.abs(B)); V, F = grid(x + A * L / 2, y + B * W / 2, z + zz); G['leaf'].add(V, F, lin(['#66694a', '#5a5f45', '#726e50'][k])); [G['leaf'].add((V := grid(*(np.broadcast_arrays(A * L / 2 + x, y + s * (W / 2 + 2 * (1 - (B + 1) / 2)), z - 6 + (H * .45 + 6) * (B + 1) / 2))))[0], V[1], lin(['#5d6044', '#52573f', '#686448'][k])) for s in (-1, 1)]
    for s in (-1, 1): yy = np.linspace(-1, 1, 21); top = H * (1 - np.abs(yy) ** 1.5 * .55) - 3; V = np.vstack([np.c_[np.full(21, x + s * L / 2), y + yy * W / 2, np.full(21, z - 6)], np.c_[np.full(21, x + s * L / 2), y + yy * W / 2, z + top]]); k_ = np.arange(20); G['leaf'].add(V, np.c_[k_, k_ + 1, k_ + 22, k_ + 21][:, ::s], lin('#4d5139'))
# 坡地、挡墙、台阶、树、路灯、晾的衣服
A, B = np.meshgrid(np.linspace(-950, -150, 160), np.linspace(-330, 420, 150), indexing='ij'); g0 = Geo(); V, F = grid(A, B, hz(A, B) - 6 + fbm(A * .03, B * .03) * 4); g0.add(V, F, lin('#6b5f48')); g0.obj('坡', mat('土', .95, .9, .1, .4, .45, 900, .5, stretch=(1, 1, 1)))
for k in range(20):
    x, y = R(-820, -190), R(-180, 330); z = float(hz(x, y))
    if z < 400:
        with At(G, (x, y, z - 4), R(1., 1.6)) as t: tree(t, 100, sd=400 + k, leaves=1700, spread=.5 if k % 3 else .22, col=('#4b5a38', '#5a6640', '#3f4d32', '#6d6d40') if k % 3 else ('#35452f', '#3f5036', '#2d3c2a'))
P = np.c_[rng.uniform(-900, -165, 5200), rng.uniform(-300, 380, 5200)]; blades(G['grass'], np.c_[P, hz(P[:, 0], P[:, 1]) - 7], rng.uniform(5, 13, 5200), .5, ['#5d6236', '#6f6d3c', '#7d7446', '#4c5530'])
for k in range(26):
    x, y = R(-560, -185), R(-150, 300); z = float(hz(x, y)); tb(G['metal'], [(x, y, z - 6), (x, y, z + 70), (x + 7, y - 4, z + 74)], 1.5, lin('#3b3835'), 6); V, F = stone((7, 7, 7), 1., 4, 0); G['win'].add(V + (x + 9, y - 5, z + 70), F, lin('#ffc06a') * 1.6)
for k in range(9):
    x, y = R(-480, -200), R(-100, 280); z = float(hz(x, y)) + 62; L = R(60, 90); s = np.linspace(0, 1, 9); tb(G['wood'], np.c_[x + L * s, np.full(9, y), z - 8 * s * (1 - s) * 2], .4, lin('#3a342c'), 4)
    # 晾的东西：衬衫、裤子、床单、毛巾，长短宽窄不一样，洗得发白，挂得有点歪
    for _ in range(4): R(10, 16); R(15, 24)  # 下一根绳子还挂在原来的地方
    cr = np.random.default_rng(70 + k); u = cr.uniform(.05, .12)
    while u < .86:
        kind = cr.choice(['衫', '裤', '单', '巾', '袜'], p=[.32, .24, .12, .2, .12]); c = lin(cr.choice(['#b9b2a0', '#8b95a0', '#8f5f55', '#a8946a', '#6f7a68', '#a7a39a', '#5f6672'])) * cr.uniform(.72, 1.); lean = cr.uniform(-.12, .12); ph = cr.uniform(0, 6)
        def rag(x0, w, h, dz=0., tp=0., sk=0.):
            A, B = np.meshgrid(np.linspace(0, 1, 6), np.linspace(0, 1, 8), indexing='ij'); X = x0 + (A - .5) * w * (1 + tp * B) + w / 2 + (lean * h + sk) * B; V, F = grid(x + L * u + X, y + np.sin(A * w * .5 + ph) * (.4 + .9 * B) + B * cr.uniform(-1, 1), z - 8 * u * (1 - u) * 2 - 1 + dz - h * B - np.sin(A * np.pi) * .7 + np.sin(A * w * .7 + ph) * .6 * B); G['leaf'].add(V, F, c)
        if kind == '衫': w = cr.uniform(8, 11); h = w * cr.uniform(1.15, 1.4); rag(0, w, h, 0, .08); rag(-2.6, 3.4, h * .55, -.6, 0, -2.2); rag(w - .8, 3.4, h * .55, -.6, 0, 2.2)
        elif kind == '裤': w = cr.uniform(6.5, 8); h = cr.uniform(16, 20); rag(0, w, 5); rag(0, w * .46, h, -3); rag(w * .54, w * .46, h * cr.uniform(.94, 1), -3)
        elif kind == '单': w = cr.uniform(17, 23); rag(0, w, cr.uniform(15, 20), 0, cr.uniform(-.06, .02))
        elif kind == '巾': w = cr.uniform(5, 8); rag(0, w, cr.uniform(8, 12))
        else: w = 5.; rag(0, 1.8, 5.5); rag(3, 1.8, 5.2)
        u += (w + cr.uniform(2.5, 9)) / L
place(G, '镇', M); sky(.62, 2.6, (-.5, -.42, .76), .6); box_ = (-760, -160, 60, 800)
shoot('town', box_, K, SPP); normals('town_n', box_, K / 2); lightsoff(M); shoot('town_e', box_, K / 2, SPP)
