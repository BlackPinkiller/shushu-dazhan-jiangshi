"""墙头。top3：空墙头，小屋、发电机、瞭望塔、零碎都在，没有工位。parts：工位的零件，一样渲一两个样子，游戏里照城墙几级一件件摆上去（src/walltop.js）：
炮坑 pit、炮台板 deck、炮位之间的弹药箱 amm、上炮台的台阶 step、射击口里的矮麻袋 gap、口子之间的麻袋垛 col、还没开射击口的护栏 rail。
T=1.2 OUT=出图夹 sh run.sh wall3.py top3 parts；渲完 python compile.py top"""
import os, sys
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wall.py'), encoding='utf8').read(); exec(SRC[:SRC.rindex("if '--' in sys.argv")])
WD = 300; SH = WD - 152; FZ = [-1.24 + .16 * i for i in range(14)]; MZ = [-1.02, -.65, -.28, .09, .46, .83]; BZ = [-1.08, -.62, -.16, .30, .76]; POST = [z * 230 for z in FZ]; DECK = 21; CAB = 108
def swap(s, L):
    for a, b in L: assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
    return s
T0 = SRC[SRC.index('def top():'):SRC.index("if '--' in sys.argv")]; q = f'{-SH}'
T0 = swap(T0, [('def top():', 'def top3():'), ('for i in range(3)]; y += q', 'for i in range(6)]; y += q'), ("(-136, 40, 44, 52, 'wd'), (-138, 142, 46, 46, 'wd')", "(-290, 40, 60, 60, 'wd'), (-286, 142, 60, 56, 'wd'), (-240, -30, 52, 70, 'st'), (-236, 90, 50, 60, 'wd')"), ("(-140, -70, 60, 44, 'wd')", "(-290, -80, 60, 54, 'wd')"),
    ('if y > -66 and not done', 'if y > POST[0] - 26 and not done'), ('for g0 in POST: [bag', 'for g0 in []: [bag'), ('(-5 + R(-1, 1), g0 + (i - .5) * 17 + R(-1, 1), 4 + R(-.2, .2)), R(-.1, .1)) for i in (0, 1)]', '(-5 + R(-1, 1), g0 + (i - .5) * 15 + R(-1, 1), 4 + R(-.2, .2)), R(-.1, .1), .9) for i in (0, 1)]'),
    ('for q in [POST[0] - 27.6] + [g0 + 27.6 for g0 in POST]: [bag(G[\'bag\'], (-5 + R(-1, 1), q + R(-1, 1), 4 + 6.2 * j), R(-.14, .14)) for j in range(4)]; [bag(G[\'bag\'], (-14, q + R(-2, 2), 4 + 6.2 * j), 1.57 + R(-.2, .2)) for j in range(2)]', "if 0: pass"),
    ('y = POST[-1] + 37; continue', 'y = POST[-1] + 27; continue'), ('max(12, POST[0] - 37 - y)', 'max(12, POST[0] - 27 - y)'), ('y + w > POST[0] - 39', 'y + w > POST[0] - 29'),
    ('((-139, 14, 0)', '((-292, 14, 0)'), ('((-139, 14, 9.8)', '((-292, 14, 9.8)'), ('((-139, 122, 0)', '((-292, 122, 0)'), ('((-138, 208, 0)', '((-290, 208, 0)'), ('((-137, 208, 9.8)', '((-289, 208, 9.8)'), ('((-138, 226, 0)', '((-290, 226, 0)'),
    ("(-136, -50, '#7a3b2c')", "(-288, -50, '#7a3b2c')"), ("(-124, 232, '#4a5f68')", "(-286, -374, '#4a5f68')"), ("(-136, -28, '#8a7340')", "(-288, -28, '#8a7340')"), ("(-22, -146, '#5d6a4c')", "(-264, -352, '#5d6a4c')"), ("(-24, -128, '#7a3b2c')", "(-288, -396, '#7a3b2c')"), ('for x, y in ((-134, -118), (-26, -190))', 'for x, y in ((-286, -346), (-262, -400))'), ('R(-142, -122), R(-95, -70)', 'R(-294, -274), R(-326, -308)'), ('(-120, -196, 52), 8)', '(-WD + 1, -178, 33), 8); lights(G, (-WD + 1, -178, 33), (-WD + 1, -312, 33), 7); lights(G, (-WD + 1, -312, 33), (-139, -371, 52), 9)'), ("place(G, '墙头', M)", "landing(G, 'wood', '#8a6d4b', False); cab(G); place(G, '墙头', M)"), ('    for i in range(9): z = 4 + i * 5.4;', '    for i in range(0): z = 4 + i * 5.4;'), ('    [pipe(G[\'iron\'], (x, Ya - 3, 0), (x, Ya - 3, H + 6), 1.1) for x in (-94, -80)]', ''),
    ("    tb(G['iron'], [(-122, 318, H + 48)", "    if 0: tb(G['iron'], [(-122, 318, H + 48)"), ('((-112, 270), (-66, 300))', '((-112, 270), (-70, 258))'), ('box = (-560, -680, 150, 470)', 'box = (-560, -680, 150, 540)')])      # 原来的天线挪到瞭望亭上
HUTBOX = (-460, -440, -100, -160)
def since(g): return {k: (len(q.V), q.n) for k, q in g.items()}
def hutmask(g, m, a):
    """墙头近处那间小房子的轮廓：只留 a 以后搭的东西，拍一张剪影。游戏里照它把房子从墙头图上抠出来，挡在床和后面的鼠前头（src/walltop.js 的 shed）"""
    [bpy.data.objects.remove(o) for o in list(bpy.context.scene.objects) if o.type == 'MESH']; h = {}
    for k, q in g.items(): i, n = a.get(k, (0, 0)); h[k] = Geo(); h[k].V, h[k].F, h[k].C, h[k].n = q.V[i:], [f - n for f in q.F[i:]], q.C[i:], q.n - n
    place(h, '房子', m); sky(.62, 2.6, (-.5, -.42, .76), .6); override('w'); shoot('wall_hut', HUTBOX, 2.4, 32, raw=True); override(None)
def rungs(g, k, A, B, z, step, c, r=1.2):
    """一架梯子：两根立杆 A、B（各是一串点），横档从 z[0] 到 z[1]，接在杆子上"""
    for P in (A, B): tb(g[k], P, r, lin(c), 8)
    q = lambda P, h: [np.interp(h, [p[2] for p in P], [p[i] for p in P]) for i in (0, 1)] + [h]
    for h in np.arange(z[0], z[1], step): tb(g[k], [q(A, h), q(B, h)], r * .78, lin(c) * 1.15, 6)
def landing(g, k='iron', c='#7a5a3c', cut=True, plug=False):
    """梯口：里沿栏杆让开一截，梯子靠在墙背后（立杆一近一远，横档顺着墙走），墙头上露出梯子头，鼠从后头翻上来（src/crew.js 的 LADDER：x -306、y 93）"""
    Ya, Yb = 74, 112
    if cut:
        for q in g.values():
            if not q.n: continue
            V = np.vstack(q.V)
            for i, F in enumerate(q.F):
                if len(F): m = V[F].mean(1); q.F[i] = F[~((m[:, 0] < -286) & (m[:, 1] > Ya) & (m[:, 1] < Yb) & (m[:, 2] > 3.4) & (m[:, 2] < 28))]
        for y in (Ya, Yb): tb(g['iron'], [(-297, y, -5), (-297, y, 23)], 2.1, lin('#5b5148'), 10); tb(g['iron'], [(-297, y, 23), (-297, y, 24.4)], 2.9, lin('#7e5d33'), 10)
        if plug: [bag(g['bag'], (-295.5 + R(-1, 1), Yb - 1, 3.5 + 6.2 * j), R(-.08, .08), 1.02) for j in range(4)]        # 空心护墙锯开的那头拿麻袋堵上
        for i in range(3): plank(g['wood'], (-300 + 5.6 * i, Ya + 2, 3.4), (-300 + 5.6 * i, Yb - 2, 3.4), 5.2, 2, pick(WOOD), UP, i, 5)
    rungs(g, k, [(-314, 82, -46), (-304, 82, 27)], [(-314, 104, -46), (-304, 104, 27)], (-45.5, 15), 6.6, c, 1.75)
def tower(g, c='#5b5148', k='iron'):
    """上瞭望亭的梯子：一架到顶，从墙头一直搭到房顶，再顺着房顶接到亭子地板；跟房子拿短撑连着"""
    rungs(g, k, [(-150, 226, 0), (-150, 230, 97)], [(-138, 226, 0), (-138, 230, 97)], (5, 96), 5.6, c, 1.15)
    for x in (-150, -138): tb(g[k], [(x, 230, 96.5), (x, 303, 105)], 1.15, lin(c), 8); [tb(g[k], [(x, 226 + z * .04, z), (x + (6 if x < -140 else 0), 243, z)], .9, lin(c), 6) for z in (22, 45)]
    for y in np.arange(236, 302, 8): tb(g[k], [(-150, y, 97.2 + (y - 230) * .116), (-138, y, 97.2 + (y - 230) * .116)], .85, lin(c) * 1.15, 6)
DY = 140; T0 = swap(T0, [('(-110, -262, 0), 118', f'(-110, {-262 - DY}, 0), 118'), ('(-94, -322.6, 16)', f'(-94, {-322.6 - DY}, 16)'), ('(-78.4, -300, 22)', f'(-78.4, {-300 - DY}, 22)'), ('(-78.4, -246, 22)', f'(-78.4, {-246 - DY}, 22)'), ('for y0 in (-300, -246)', f'for y0 in ({-300 - DY}, {-246 - DY})'), ('(25 if y0 < -260 else 21)', f'(25 if y0 < {-260 - DY} else 21)'), ('(-138 + a * 12, -300, 51)', f'(-138 + a * 12, {-300 - DY}, 51)'),
    ('np.linspace(-316, -212, 60)', f'np.linspace({-316 - DY}, {-212 - DY}, 60)'), ('for y in (-314, -214)]', f'for y in ({-314 - DY}, {-214 - DY})]'), ("(-24, -262, '#4a5f68')", f"(-24, {-262 - DY}, '#4a5f68')"), ('(-20, -282, 6.6)', f'(-20, {-282 - DY}, 6.6)'), ('(-24, -104, 0)', '(-60, -340, 0)'),
    ('(-146, -160, 4)', '(-236, -356, 4)'), ('(-144, -157, 13)', '(-234, -353, 13)'), ('(-143 + i * 3.4, -158.6, 12)', '(-233 + i * 3.4, -354.6, 12)'), ('[(-130, -136, 20), (-130, -136, 30), (-126, -134, 34)]', '[(-220, -332, 20), (-220, -332, 30), (-216, -330, 34)]')]); exec(T0)
exec(swap(T0, [('def top3():', 'def hut():'), ('    # 集装箱改的小屋', '    A_ = since(G)\n    # 集装箱改的小屋'), ('    # 瞭望塔：', '    return hutmask(G, M, A_)\n    # 瞭望塔：')]))
# ---------- 零件 ----------（都以自己那个位置为原点，y = 0；X 是墙头上真的横向位置）
X0, X1, STEP = -188, -88, 85.1       # 炮台左右两沿、一段多长（正好是两门炮的间隔）
def deck(G):
    a, b = -STEP / 2, STEP / 2
    for y in (a + 6, b - 6): [ibeam(G['iron'], (x, y, -1), (x, y, DECK - 4), 5) for x in (X1 - 4, X0 + 4)]
    for z in (4, 11, 17): plank(G['wood'], (X1 + R(-.5, .5), a, z), (X1 + R(-.5, .5), b, z), 6.2, 4, pick(['#5a4636', '#66503c', '#4b3b2f']), OUTX, int(z), 6, al=.15); plank(G['wood'], (X0, a + 1, z), (X1, a + 1, z), 6.2, 4, pick(['#5a4636', '#66503c']), (0, -1, 0), int(z), 6, al=.15)
    slab(G['paint'], (X1 + 2.4, R(-34, -8), 1), B0 @ rot(R(-.04, .04), 0, 0).T, R(36, 44), 17, 1.4, pick(['#6b6f70', '#7a3b2c', '#75706a']), .12, 6, .01)
    n = 11; w = STEP / n
    for i in range(n): plank(G['wood'], (X0 + R(-5, 2), a + (i + .5) * w, DECK - 1), (X1 + R(-2, 4), a + (i + .5) * w + R(-.4, .4), DECK - 1), w - .7, 2.6, pick(WOOD), UP, i, 6)
    slab(G['paint'], (X0 + 14, -25, DECK + .6), rot(0, 0, R(-.03, .03)), 74, 50, 1.4, pick(['#5e6264', '#6b655c', '#6a5a4e']), .06, 6, .008)
def amm(G): crate(G, (X0 + 16, -4, DECK), (20, 12, 9), 0, '#5d5f49'); crate(G, (X0 + 17, -4, DECK + 9), (18, 11, 8), 0, '#6c6443'); [bag(G['bag'], (X1 - 8, (i - .5) * 15, DECK + 4 + 6.2 * j), 1.57 + R(-.1, .1), .9) for j in range(2) for i in range(2)]
def step(G): [plank(G['wood'], (X0 - 16 + i * 5.6, -8, 5 + i * 6), (X0 - 16 + i * 5.6, 8, 5 + i * 6), 6, 2.4, pick(WOOD), UP, i, 4) for i in range(3)]
def pit(G): # 半圈麻袋，朝里开口
    for j in range(3):
        for t in np.linspace(-2.2 + .2 * j, 2.2 - .2 * j, 11 - j): bag(G['bag'], (-240 + 33 * math.cos(t) + R(-.5, .5), 37 * math.sin(t), 4 + 6.2 * j), math.atan2(33 * math.sin(t), 37 * math.cos(t)) + R(-.06, .06), .92)
    crate(G, (-284, 22, 0), (18, 12, 9), 1.5, '#6c6443')
def gap(G): [bag(G['bag'], (-5 + R(-1, 1), (i - .5) * 15 + R(-1, 1), 4 + R(-.2, .2)), R(-.1, .1), .9) for i in (0, 1)]
def col(G): [bag(G['bag'], (-5 + R(-1, 1), R(-1, 1), 4 + 6.2 * j), 1.57 + R(-.2, .2), .86) for j in range(3)]
def rail(G): # 还没垒射击口的地方：两根管子横着拦一下，有的绑块铁皮
    a, b = -18.4, 18.4; [pipe(G['iron'], (-5, y, -2), (-5 + R(-.6, .6), y, 21), 1.7) for y in (a + 1, b - 1)]; [pipe(G['iron'], (-5, a - 2, z + R(-.8, .8)), (-5, b + 2, z + R(-.8, .8)), 1.3) for z in (10, 19)]
    if VAR == 1: corr(G['paint'], (-3.4, a + 5, 1), B0 @ rot(R(-.05, .05), 0, 0).T, 23, 15, lin('#7d8486'), 4.6, 1.4, trap=False)
    if VAR == 2: slab(G['paint'], (-3.4, a + 6, 2), B0 @ rot(.05, 0, 0).T, 25, 13, 1.4, lin('#6d5a4a'), .1, 5, .01)
def nest(G): # 点点的床：几块板垫着一个草垫子，紫毛毯铺在上头，中间睡出一个窝，一角搭到地上。放在哪儿看 walltop.js 的 NEST、BOWL
    x0 = -166
    for y in (-8, 8): plank(G['wood'], (x0 - 24, y, 1), (x0 + 24, y, 1), 4, 2, pick(WOOD), UP, int(y) + 20, 4)
    for i in range(7): plank(G['wood'], (x0 - 21.5 + 7.1 * i, -12 + R(-1, .6), 3), (x0 - 21.5 + 7.1 * i, 12 + R(-.6, 1), 3), 6.4, 1.8, pick(WOOD), UP, i, 4)
    V, F = stone((38, 18, 4.6), .55, 9, .05, 5, 1.2); G['bag'].add(V + (x0, 0, 5.4), F, lin('#94825f'))
    U, V = np.meshgrid(np.linspace(-1, 1, 110), np.linspace(-1, 1, 70), indexing='ij'); q = np.clip(-U, 0, 1) ** 3 * np.clip(-V, 0, 1) ** 2; X = U * 23 - 9 * q; Y = V * 11.4 - 6.5 * q
    r = np.hypot(X / 19, Y / 9.4); e = np.maximum(abs(X) - 18.6, abs(Y) - 8.6); out = np.clip(np.maximum(abs(X) - 25.4, abs(Y) - 12.8) / 1.6, 0, 1); fold = fbm(X * .13 + .6 * np.sin(Y * .3), Y * .2, 0, 31, 3); drop = np.clip(e / 3.4, 0, 1); drop = drop * drop * (3 - 2 * drop)
    Z = 10.4 + 3.1 * np.exp(-((r - .98) / .3) ** 2) - 1.5 * np.exp(-(r / .6) ** 2) + 1.5 * fold + .5 * np.sin(X * .9 + 5 * fold) * np.exp(-((r - 1) / .5) ** 2); Z = Z * (1 - drop) + drop * (4.9 + 1.2 * abs(np.sin(np.arctan2(Y, X) * 13 + 3 * fold))); Z = Z * (1 - out) + out * (1.1 + .9 * abs(np.sin(X * .7 + 2 * fold)))
    c = lin('#6f6181') * (1 + .22 * fbm(X * .5, Y * .5, 0, 7, 3) + .05 * (Z - 9))[..., None]; g, F = grid(X + x0, Y, Z); G['cloth'].add(g, F, np.clip(c, .004, 1).reshape(-1, 3)); G['cloth'].add(g - (0, 0, .5), F[:, ::-1], np.clip(c * .6, .004, 1).reshape(-1, 3))
def bowl(G): # 他的蓝碗
    x0 = -150; A, T = np.meshgrid(np.linspace(0, 2 * math.pi, 34), np.linspace(0, 1, 9), indexing='ij')
    for s, rr_, zz, col in ((1, 4.2 + 3. * T ** .6, .3 + 4.6 * T, '#3f6d8c'), (-1, 3.6 + 2.9 * T ** .6, .9 + 4. * T, '#d9d2c2')): g, F = grid(x0 + np.cos(A) * rr_, np.sin(A) * rr_, zz); G['paint'].add(g, F if s > 0 else F[:, ::-1], lin(col))
    tb(G['paint'], np.c_[x0 + 7.1 * np.cos(A[:, 0]), 7.1 * np.sin(A[:, 0]), np.full(34, 4.9)], .5, lin('#2e5069'), 6); V, F = stone((9.2, 9.2, 1.8), .9, 6, .12, 3, 3.); G['bag'].add(V + (x0, 0, 3.4), F, lin('#7a5b38'))
KIT = dict(nest=(1, (-262, -62, -110, 62)), bowl=(1, (-190, -60, -80, 50)), pit=(2, (-300, -50, -180, 70)), deck=(3, (-230, -60, -50, 80)), amm=(2, (-200, -20, -60, 80)), step=(1, (-220, -30, -160, 50)), gap=(3, (-40, -30, 40, 45)), col=(3, (-40, -25, 40, 50)), rail=(3, (-40, -30, 40, 55)))
def parts():
    """一件拍四样：a 自己的轮廓；1 站在一块素地上（影子落在地上暗几成，compile.py 拿它除一下）；n 朝向；m 积雪遮罩。光影层是 shade.py parts"""
    global VAR, rng
    import kit, scrap; json.dump({n: b for n, (_, b) in KIT.items()}, open(os.path.join(OUT, 'wp.json'), 'w'))
    for n, (N, box) in KIT.items():
        if os.getenv('ONLY') and n not in os.getenv('ONLY').split(): continue
        for VAR in range(N):
            begin(); kit.rng = scrap.rng = rng = np.random.default_rng(100 + VAR * 7 + len(n)); M = mats(); G = geos(); globals()[n](G); [setattr(q, 'V', [v + (0, VAR * 460., 0) for v in q.V]) for q in G.values()]; L = place(G, n, M); y = VAR * 460.; s = (-AX * y, -BY * y)
            m = bpy.data.materials.new('素地'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.24, .23, .21, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1.; g = Geo(); g.add([(-600, y - 400, 0), (2, y - 400, 0), (2, y + 400, 0), (-600, y + 400, 0)], [(0, 1, 2, 3)]); F = g.obj('地', m, False)
            sky(.62, 2.6, (-.5, -.42, .76), .6); f = f'wp_{n}{VAR}'; shoot(f + '_1', box, K, SPP, shift=s); F.hide_render = True; override('w'); shoot(f + '_a', box, K, 24, raw=True, shift=s); override(None); normals(f + '_n', box, K / 2, shift=s); kit.season(f + '_m', tuple(b + s[i % 2] * -1 for i, b in enumerate(box)), K / 2)
def cab(G):
    """指挥官的瞭望亭（12-26 她要的）：塔顶上再搭一层木板台，四根脚手架管，斜顶铁皮，麻袋围一圈；机枪在亭子外沿。脚踩在 z = CAB"""
    x0, x1, y0, y1, Z = -172, -52, 303, 368, CAB; P = lambda x, y, z: np.array([x, y, Z + z], float)
    for y in (308, 336, 363): ibeam(G['iron'], P(x0, y, -7), P(x1, y, -7), 5, lin('#54504a'))
    for x in (x0 + 4, -112, x1 - 4): ibeam(G['iron'], P(x, 305, -7), (x + (26 if x < -140 else 0), 300, 58), 4, lin('#5d4a3a'))
    for y in np.arange(y0 + 3, y1, 6.6): plank(G['wood'], P(x0 + R(-4, 2), y, -1.4), P(x1 + R(-2, 4), y + R(-.4, .4), -1.4), 6.1, 2.6, pick(WOOD), UP, int(y), 6)
    slab(G['paint'], P(-128, 312, .2), rot(0, 0, .05), 52, 36, 1.2, lin('#5e6264'), .06, 6, .008)
    # 四根管子，斜顶：朝外高、后头低
    for x, y, h in ((-162, 317, 80), (-90, 317, 80), (-160, 361, 65), (-90, 361, 65)): pipe(G['iron'], P(x, y, -4), P(x, y, h), 2.1, '#6f6a62'); tire(G['iron'], P(x, y, h - 8), 3.6, 3)
    for h, y in ((79, 317), (64, 361)): pipe(G['iron'], P(-170, y, h), P(-80, y, h), 1.8, '#6a655d')
    for x in (-161, -126, -91): plank(G['wood'], P(x, 312, 83), P(x, 368, 64), 3.4, 3, pick(WOOD), UP, int(-x), 4)
    pipe(G['iron'], P(-162, 317, 18), P(-160, 361, 60), 1.3); pipe(G['iron'], P(-160, 361, 14), P(-90, 361, 56), 1.3)
    B = fr((1, 0, 0), (0, 1, -.345)); corr(G['paint'], P(-174, 309, 86.5), B, 50, 64, lin('#86725f'), 7, 2.2, trap=False); corr(G['paint'], P(-128, 311, 87.6), B, 48, 61, lin('#5b7078'), 7, 2.2, trap=False)
    slab(G['paint'], P(-142, 322, 85), B @ rot(.12, 0, 0).T, 30, 22, 1.2, lin('#7a3b2c'), .08, 5, .01); tire(G['rub'], P(-104, 344, 81), 10, 6.5, rot(-.33, 0, 0)); plank(G['wood'], P(-172, 330, 83.6), P(-80, 334, 82.6), 4, 2.4, pick(WOOD), UP, 3, 5)
    # 油布：左边挡风，前檐垂一截
    A_, B_ = np.meshgrid(np.linspace(0, 1, 26), np.linspace(0, 1, 12), indexing='ij'); V, F = grid(-164 + 2.6 * np.sin(A_ * 15) * B_, 317 + 44 * A_, Z + 78 - 15 * A_ - B_ * (52 - 9 * A_) + 1.5 * np.sin(A_ * 9)); G['cloth'].add(V, F, lin('#6e6a4c')); G['cloth'].add(V + (.4, 0, 0), F[:, ::-1], lin('#5d5a41'))
    A_, B_ = np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 8), indexing='ij'); V, F = grid(-172 + 92 * A_, 309 - 1.6 * B_ + .9 * np.sin(A_ * 40) * B_, Z + 85 - B_ * (7 + 2.5 * np.abs(np.sin(A_ * 22)))); G['cloth'].add(V, F, lin('#7c4a38')); G['cloth'].add(V + (0, .4, 0), F[:, ::-1], lin('#6a3f30'))
    # 后栏杆、一块路牌；麻袋围前沿和朝外那面
    for h in (16, 30): plank(G['wood'], P(-160, 364, h), P(-58, 364, h + R(-1, 1)), 4, 2.4, pick(WOOD), (0, -1, 0), int(h), 5)
    for x in (-124, -58): pipe(G['iron'], P(x, 364, -2), P(x, 364, 34), 1.6)
    slab(G['paint'], P(-116, 361.6, 10), fr((1, 0, .06), (0, 0, 1)), 26, 15, 1, lin('#3f6a52'), .1, 4, .01); [slab(G['paint'], P(-113, 360.8, 13.4 + 4.6 * i), fr((1, 0, .06), (0, 0, 1)), w, 1.7, .5, lin('#cfc8b4'), .1, 2) for i, w in enumerate((19, 12))]
    for j in range(2):
        for x in np.arange(-166 + 8 * j, -60, 18): bag(G['bag'], P(x + R(-1, 1), 306.5 + R(-.6, .6), 3.6 + 6.3 * j), 1.57 + R(-.12, .12), .96)
        for y in np.arange(311 + 8 * j, 362, 17.6): bag(G['bag'], P(-57 + R(-.6, .6), y, 3.6 + 6.3 * j), R(-.12, .12), .96)
    # 弹药箱、电台、灯、天线、上来的梯子（tower）
    crate(G, P(-152, 352, 0), (20, 13, 10), .1, '#5d5f49'); crate(G, P(-151, 352, 10), (17, 11, 8), -.12, '#6c6443'); slab(G['paint'], P(-158, 342, 18), np.eye(3), 13, 9, 9, lin('#4c5440'), .1, 4, .01)
    G['win'].add(*((lambda V, F: (V + P(-84, 313, 68), F))(*stone((4.4, 4.4, 6), .8, 4, 0))), lin('#ffb255')); pipe(G['iron'], P(-84, 313, 72), P(-84, 313, 84), .4); slab(G['iron'], P(-87, 310, 72), np.eye(3), 6, 6, 1.4, lin('#3f3e3d'), .3, 3); lights(G, tuple(P(-170, 311, 78)), tuple(P(-86, 311, 80)), 5, 6)
    tb(G['iron'], [P(-166, 364, 58), P(-166, 364, 104)], 1., lin('#6a655d'), 6); [pipe(G['iron'], P(-175, 364, z), P(-157, 364, z), .6) for z in (86, 93, 100)]; [pipe(G['iron'], P(-166, 364, 98), P(-166 + a, 364 + b, 62), .3) for a, b in ((30, -8), (16, -44))]
    tower(G)
# 瞭望亭底下那一层（三座新据点用；河湾的在 wall.py 里）。游戏里有四样东西是照这几个地方摆的，换样子别挪高低：
# 狙击手趴在 (-50, 230) 和 (-50, 292)，顶面 z = 97；两盏探照灯的座子在 (-26, 246, 40)、(-24, 326, 55)（main.js 的 LAMPS；钢厂前面横着行车梁，低的那盏挪到后柱上 (-28, 326, 14)，正面也不开窗，不然光会透到梁前面来）；铃铛挂在前檐 (-78, 236, 49)
LX0, LX1, LY0, LY1, LZ, LTOP = -140, -38, 240, 326, 48, 97
def loft(G, col='#54504a', rust='#5d4a3a', wood=False, arms=((246, -17, 40), (326, -16, 55))):
    def post(a, b, s=5.4): tb(G['wood'], [a, b], s * .72, pick(['#7a5740', '#614531', '#684e3f']), 10) if wood else ibeam(G['iron'], a, b, s, lin(col))
    for x in (LX0, LX1): post((x, LY0, -4), (x, LY0, LTOP - 3)); post((x, LY1, -4), (x, LY1, LTOP + 2))
    post((-112, LY0, -4), (-112, LY0, LZ), 4.6)
    for z in (21, LZ - 4): post((LX0 - 3, LY0, z), (LX1 + 3, LY0, z), 4.2); post((LX1, LY0, z), (LX1, LY1, z), 4.2); post((LX0, LY0, z), (LX0, LY1, z), 4.2)
    for a, b in ((-112, LX1), (LX1, -112)): plank(G['iron'], (a, LY0 - 1, 23), (b, LY0 - 1, LZ - 6), 3, 1.3, lin(rust), (0, -1, 0), 1, 3)
    for a, b in ((LY0, LY1), (LY1, LY0)): plank(G['iron'], (LX1 + 1, a, 1), (LX1 + 1, b, 20), 3, 1.3, lin(rust), OUTX, 1, 3)
    for y in np.arange(LY0 - 5, LY1 + 6, 6.2): plank(G['wood'], (LX0 - 18 + R(-2, 2), y, LZ - 1.2), (LX1 + 9 + R(-3, 3), y, LZ - 1.2), 5.8, 2.4, pick(WOOD), UP, int(y), 5)
    # 两盏灯各有一条伸出去的托臂，底下斜撑
    for y, x1, z in arms:
        x0 = LX1
        ibeam(G['iron'], (x0 - 2, y, z - 2.4), (x1, y, z - 2.4), 4.4, lin(col)); ibeam(G['iron'], (x0, y, z - 17), (x1 - 3, y, z - 4), 3.2, lin(rust)); slab(G['iron'], (x1 - 15, y - 6, z - .6), np.eye(3), 14, 12, 1.2, lin('#4a4743'), .2, 4)
    # 铃铛的挂钩
    ibeam(G['iron'], (-78, LY0 + 2, LZ + 1.5), (-78, LY0 - 7, LZ + 1.5), 3, lin(rust)); pipe(G['iron'], (-78, LY0 - 5, LZ + 1), (-78, LY0 - 5, LZ - 5), .7)
    lights(G, (LX0, LY0 - 5, LZ - 5), (LX1 + 3, LY0 - 5, LZ - 5), 5, 7)
def parapet(G, z=LTOP):
    """顶上外沿垒一排麻袋给狙击手架枪，前沿矮一截免得挡住他"""
    for y in np.arange(224, 300, 17.6): bag(G['bag'], (-29 + R(-.6, .6), y, z + 3.6), R(-.1, .1), .94)
    for x in (-136, -119): bag(G['bag'], (x, 221, z + 3.5), 1.57 + R(-.1, .1), .92)
def pane(G, o, B, w, h, n=2):
    """亮着的窗：玻璃、窗框、中间的竖条"""
    slab(G['win'], o, B, w, h, .8, lin('#ffb255')); o = np.asarray(o, float); Q = lambda u, v, t=1.2: o + np.array([u, v, t]) @ B
    for u in np.linspace(0, w, n + 1): plank(G['iron'], Q(u, -1), Q(u, h + 1), 1.5, 1.2, lin('#2a2725'), B[2], 1, 2)
    for v in (0, h): plank(G['iron'], Q(-1, v), Q(w + 1, v), 1.6, 1.3, lin('#2a2725'), B[2], 1, 2)
if '--' in sys.argv: [globals()[a]() for a in sys.argv[sys.argv.index('--') + 1:]]
