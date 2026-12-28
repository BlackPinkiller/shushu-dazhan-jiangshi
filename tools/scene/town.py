"""墙后头的坡：废土营地（房子在 waste.py，STAGE=1～4 长到第几步）和左边的后院（yard.py）。两张图是同一个场景拍的，接得上。
bash run.sh town.py yard 后院（一张，不带房子） | camp 营地（STAGE 每步一张，0 是还没开荒的空坡）| yard camp 两张都要"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from things import *
import waste as W, scrap as S
TEST = float(os.environ.get('T', 0)); K = TEST or 2.; SPP = 24 if TEST else 80; WHAT_ = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['camp']; WEST = 'west' in WHAT_; HUTS = 'camp' in WHAT_; ST_ = W.STAGE if HUTS else 0
# 远近跟城外（land.py）用同一套：230 以内是斜投影，再往后往地平线收，东西跟着缩小（12-25 她看出来：“像是角度和远处的透视不太能对的上”，原来这边一直按近处的斜角往上铺）
HOR = 340.; pp = lambda y: np.where(np.asarray(y, float) <= 230, 1., np.exp(-np.maximum(np.asarray(y, float) - 230, 0) * BY / (HOR - 190)))
def bend(y): y = np.asarray(y, float); return np.where(y <= 230, 0., 190 + (HOR - 190) * (1 - pp(y)) - BY * y)
ys_ = lambda y: np.where(np.asarray(y, float) <= 230, y, 230 + 170 * (1 - np.exp(-np.maximum(np.asarray(y, float) - 230, 0) / 170)))
hz0 = lambda x, y: np.clip(.60 * (-np.asarray(x, float) - 186) + .30 * ys_(y), -10, 420)       # 坡有多高
hz = lambda x, y: bend(y) + hz0(x, y) * pp(y)       # 摆到画面里的高度
FREE = lambda x, y: x + .391 * y > -690        # 再往左是后院：房子由她自己摆（12-26），固定的不占那片地
begin(); M = mats(); G = geos(); i = 0
rows = np.array([-230, -146, -62, 22, 106, 190, 274.])
for ri, y in enumerate(rows):
    x = -212 - 50 * (ri % 2) - max(0, y - 150) * .35
    while x > -900:
        w = R(92, 122); cx = x - w / 2; z = float(hz(cx, y)); i += 1
        if hz0(cx, y) < 400 and rng.random() < .94:
            with W.At2(G, (cx, y, z), 1.55 * float(pp(y)), R(-.1, .1)) as t: a_, b_, _ = R(36, 42), [30, 46, 34, 48][i % 4] + R(-3, 4), R(.6, .85); HUTS and FREE(cx, y) and W.hut(w / 1.55, a_, b_, sd=i)
        x -= w + R(4, 22)
# 再往后几排，越远越小
r3 = np.random.default_rng(77); q3 = lambda a, b: a + (b - a) * r3.random()
for ri, y in enumerate((330, 388, 446, 510, 590, 690)):
    p = float(pp(y)); x = -250 - .30 * (y - 230) - q3(0, 40)
    while x > -980:
        w = q3(92, 122) * p; cx = x - w / 2
        if hz0(cx, y) < 400 and r3.random() < .86:
            with W.At2(G, (cx, y, float(hz(cx, y))), 1.55 * p, q3(-.1, .1)) as t: a_, b_ = q3(36, 42), [30, 46, 34, 48][int(4 * r3.random())] + q3(-3, 4); HUTS and FREE(cx, y) and W.hut(w / 1.55 / p, a_, b_, sd=300 + ri * 40 + int(-x) % 37)
        x -= w * q3(1.05, 1.5)
# 坡顶的水塔
bx, by_ = -600, 300; z = float(hz(bx, by_)) - 4
with At(G, (bx, by_, z), float(pp(by_))) as t:
    for a in range(6 if ST_ > 2 else 0): q = a / 6 * 6.283; tb(t['metal'], [(34 * math.cos(q), 34 * math.sin(q), 0), (22 * math.cos(q), 22 * math.sin(q), 116)], 2.6, lin('#5d5a54'), 8); [tb(t['metal'], [(m * math.cos(q), m * math.sin(q), h0), (n * math.cos(q + 1.047), n * math.sin(q + 1.047), h1)], 1.1, lin('#5d5a54'), 6) for m, n, h0, h1 in ((34, 28, 0, 58), (28, 22, 58, 116))]
    if ST_ > 2: tb(t['metal'], np.c_[np.zeros(7), np.zeros(7), [112, 116, 118, 160, 166, 178, 184]], [12, 30, 33, 33, 34, 16, 3], lin('#8a8f8a'), 40)
# 坡地、挡墙、台阶、树、路灯、晾的衣服
# 地面：房子底下跟着 hz；过了最右边那排房子，坡自己慢慢落下去，落到平地就到头（那儿是城外的地了）。原来地到 -150 一刀切，断口露着
edge = lambda y: -222 - .32 * np.maximum(0, np.asarray(y, float) - 190)
def gz0(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); e = edge(y); d = np.maximum(0, x - e); z = np.where(x < e, hz0(x, y), hz0(e, y) - d * (.36 + .5 * np.clip(d / 120, 0, 1)) + 6 * fbm(x * .021, y * .017, 0, 41) * np.clip(d / 40, 0, 1)); q = (z + 10) / 9; return np.where(x < e, z, -10 + 9 * np.log1p(np.exp(np.clip(q, -30, 30))))
gz = lambda x, y: bend(y) + gz0(x, y) * pp(y)
# 后院：坡顶那块平地往左接一段，菜地、伙房、鸡舍（yard.py 里摆）
A, B = np.meshgrid(np.r_[-1500 - 1620 / 329 * np.arange(465 if WEST else 110, 0, -1), np.linspace(-1500, 120, 330)], np.r_[-330 - 750 / 149 * np.arange(90, 0, -1), np.linspace(-330, 420, 150), np.geomspace(428, 1300, 60)], indexing='ij'); g0 = Geo(); V, F = grid(A, B, gz(A, B) + (fbm(A * .03, B * .03) * 4 - 6) * pp(B)); F = F[gz0(V[:, 0], V[:, 1])[F].min(1) > -8.6]; F = F[~((V[F[:, 0], 1] < -331) & (V[F[:, 0], 0] > -470))]; g0.add(V, F, lin('#7a6c50')); g0.obj('坡', mat('土', .95, .9, .1, .4, .45, 900, .5, stretch=(1, 1, 1)))
for k in range(20):
    x, y = R(-820, -190), R(-180, 330); z = float(gz(x, y)); u_ = R(1., 1.6)
    if hz0(x, y) < 400 and k % 2 == 0:
        with At(G, (x, y, z - 4), u_ * float(pp(y))) as t: tree(t, 100, sd=400 + k, leaves=1700, spread=.5 if k % 3 else .22, col=[('#6a7446', '#78804c', '#5c6a3e', '#8d8048'), ('#8f7c40', '#7f7c46', '#a07a3c', '#6d7044')][k % 2] if k % 3 else ('#4a5b3b', '#566846', '#425238'))
P = np.c_[rng.uniform(-900, -165, 5200), rng.uniform(-300, 380, 5200)]; blades(G['grass'], np.c_[P, gz(P[:, 0], P[:, 1]) - 7 * pp(P[:, 1])], rng.uniform(5, 13, 5200) * pp(P[:, 1]), .5, ['#5d6236', '#6f6d3c', '#7d7446', '#4c5530'])
for k in range(26):
    x, y = R(-560, -185), R(-150, 300); z = float(gz(x, y)); p = float(pp(y))
    if k >= (0, 3, 14, 20, 26)[ST_]: continue
    tb(G['metal'], [(x, y, z - 6 * p), (x, y, z + 70 * p), (x + 7 * p, y - 4, z + 74 * p)], 1.5 * p, lin('#3b3835'), 6); V, F = stone((7 * p,) * 3, 1., 4, 0); G['win'].add(V + (x + 9 * p, y - 5, z + 70 * p), F, lin('#ffc06a') * 1.6)
for k in range(9):
    x, y = R(-480, -200), R(-100, 280); z = float(hz(x, y)) + 62; L = R(60, 90); s = np.linspace(0, 1, 9)
    if k >= (0, 0, 4, 7, 9)[ST_]: [R(10, 16) + R(15, 24) for _ in range(4)]; continue
    tb(G['wood'], np.c_[x + L * s, np.full(9, y), z - 8 * s * (1 - s) * 2], .4, lin('#3a342c'), 4)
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
# 坡面上的东西：树、灌木、矮石墙、草。都用自己的随机数，别处的位置不跟着变
r2 = np.random.default_rng(905); q2 = lambda a, b: a + (b - a) * r2.random()
for k, (dx, y, sc, thin) in enumerate(((22, 200, .85, 0), (64, 226, .95, 1), (20, 262, 1.1, 0), (92, 280, 1., 0), (40, 330, 1.2, 1), (130, 330, 1.05, 0), (14, 400, 1.3, 0), (96, 420, 1.25, 1), (170, 440, 1.1, 0), (50, 520, 1.4, 0), (140, 560, 1.4, 0), (20, 650, 1.6, 1), (110, 720, 1.6, 0), (190, 640, 1.4, 0))):
    x = float(edge(y)) + dx
    with At(G, (x, y, float(gz(x, y)) - 4 * float(pp(y))), sc * float(pp(y))) as t: tree(t, 104, sd=640 + k, leaves=1300, spread=.24 if thin else .5, col=('#4f5f3c', '#5d6c44', '#465538') if thin else [('#8f7c40', '#7f7c46', '#a87a38', '#6d7044'), ('#76804c', '#858a50', '#67713f', '#948a50')][k % 2])
for i in range(420): # 灌木：一丛一丛，坡脚那条线上密
    y = 150 + 900 * r2.random() ** 1.7; d = q2(-10, 300); x = float(edge(y)) + d; h = float(gz0(x, y)); p = float(pp(y))
    if h < -8.8 or (h > 0 and fbm(x * .02, y * .012, 0, 77) < .02): continue
    s0 = q2(5, 13) * p ** .8
    for j in range(1 + int(3 * r2.random())): s1 = s0 * q2(.6, 1.1); V, F = stone((s1 * 1.3, s1 * 1.2, s1), 1., 4, .24, i * 5 + j); X, Y = x + q2(-9, 9) * p, y + q2(-6, 6); G['leaf'].add(V + (X, Y, float(gz(X, Y)) + s1 * .25), F, lin(['#6a7446', '#5f693f', '#7d7a48', '#8d8048'][int(4 * r2.random())]) * q2(.85, 1.15))
for y0, a, b in ((206, 4, 96), (268, -6, 120), (352, 10, 150)): # 矮石墙，顺着坡下来，断了几处
    x = x0 = float(edge(y0)) + a; p = float(pp(y0))
    while x < x0 + b - a:
        w = q2(7, 13) * p; z = float(gz(x + w / 2, y0))
        if r2.random() < .9:
            for h in range(3 if r2.random() < .75 else 2): V, F = stone((w - .6 * p, 7 * p, 6.2 * p), .3, 4, .07, int(x * 3) + h); G['stone'].add(V + (x + w / 2 + q2(-1, 1) * p, y0 + q2(-.8, .8), z + (5.8 * h - 3) * p), F, lin(['#8d877b', '#7c766b', '#99917f'][int(3 * r2.random())]) * q2(.85, 1.1), .05)
        x += w
P2 = np.c_[r2.uniform(-900, 60, 26000), 120 + 700 * r2.random(26000) ** 1.6]; k_ = (P2[:, 0] > edge(P2[:, 1]) - 60) & (gz0(P2[:, 0], P2[:, 1]) > -9.2); P2 = P2[k_]; p_ = pp(P2[:, 1]); blades(G['grass'], np.c_[P2, gz(P2[:, 0], P2[:, 1]) - 6 * p_], r2.uniform(5, 13, len(P2)) * p_ ** .8, .5 * p_ ** .6, ['#72743f', '#857f48', '#958851', '#656c3c'], r=r2)
r4 = np.random.default_rng(404); P4 = np.c_[r4.uniform(-1080, -480, 9000), r4.uniform(-760, -290, 9000)]; P4 = P4[(gz0(P4[:, 0], P4[:, 1]) > 0) & ~((P4[:, 1] > -372) & (P4[:, 0] < -1036))]; blades(G['grass'], np.c_[P4, gz(P4[:, 0], P4[:, 1]) - 7], r4.uniform(5, 13, len(P4)), .5, ['#5d6236', '#6f6d3c', '#7d7446', '#4c5530'], r=r4)      # 最前头那片地（12-26 接后院的时候补的）
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yard.py'), encoding='utf8').read(), 'yard.py', 'exec'))
# 营地空地上添的：第三步的风力发电机，第二步起一年年多起来的灯串，头一步的篝火
if ST_:
    for x, y, H in ((-330, 236, 120), (-520, 120, 128))[:2 if ST_ > 2 else 0]:
        z = float(hz(x, y)); p = float(pp(y)); tb(W.QQ['iron'], [(x, y, z - 8), (x, y, z + H * p)], [2.6 * p, 1.6 * p], lin('#5d5a54'), 8); tb(W.QQ['iron'], [(x, y - 5, z + H * p), (x, y + 10, z + H * p)], 3.2 * p, lin('#6e3a2b'), 9)
        for k in range(3): a = k * 2.094 + x; d = np.array([math.cos(a), 0, math.sin(a)]); plank(W.QQ['paint'], np.array([x, y - 6, z + H * p]) + d * 3, np.array([x, y - 6, z + H * p]) + d * 34 * p, 8 * p, 1.4, lin('#8b8578'), (0, -1, 0), k, 5)
    for x, y, L in ((-250, -40, 120), (-420, -120, 150), (-300, 90, 130), (-560, 0, 150), (-430, 190, 120), (-690, -90, 140))[:(0, 0, 3, 5, 6)[ST_]]:
        a, b = (x, y, float(hz(x, y)) + 66), (x - L, y + 22, float(hz(x - L, y + 22)) + 60); s = np.linspace(0, 1, 7); W.TT.bulbs(W.QQ, np.c_[np.interp(s, (0, 1), (a[0], b[0])), np.interp(s, (0, 1), (a[1], b[1])), np.interp(s, (0, 1), (a[2], b[2])) - 42 * s * (1 - s)], 2); [tb(W.QQ['wood'], [(q[0], q[1], float(gz(q[0], q[1])) - 4), q], 1.4, lin('#6b543d'), 6) for q in (a, b)]
    for x, y in W.FIRES if ST_ == 1 else ():
        with W.At2(G, (x, y, float(gz(x, y))), 1.3) as t: W.camp(W.CUR[0])
place(G, '镇', M); QM = S.mats(); QM.update(tent=mat('篷布', .95, .55, .16, .16, grime=.42, fine=1.5), rope=mat('绳', .9, .2, .2, .2), wood2=mat('牌面', .7, .25, .12, .16, grime=.3), soil=mat('土', .97, 1., .3, .4, grime=.2, fine=1.6), grass=M['grass']); S.place(W.QQ, '废', QM); sky(.62, 2.6, (-.5, -.42, .76), .6)
box_, nm_ = ((-1090, -160, 60, 800), f'camp{ST_}') if HUTS else ((-2100, -160, -760, 800), 'yard'); ONLY = os.environ.get('ONLY', '')      # ONLY=色 只要颜色那张，看小样用
if WEST: box_, nm_ = (-3380, -160, -2100, 800), 'west'
shoot(nm_, box_, K, SPP); ypass(nm_ + '_y', box_, K / 2)
if not ONLY: normals(nm_ + '_n', box_, K / 2); season(nm_ + '_m', box_, K / 2); lightsoff(M); QM['win'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 6.; shoot(nm_ + '_e', box_, K / 2, SPP)
