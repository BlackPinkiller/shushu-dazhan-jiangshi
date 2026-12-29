"""界面的底板、开关、徽章、小图标（12-26 她嫌纯蓝、纯棕的底“比较廉价”，“没有设计感”）：铁皮牌、木板、抽屉、路牌、拨动开关、布徽章，跟 ui.py 那几张大图一个做法。
T=1 bash run.sh uikit.py tino,board 小样；成品不写 T。正对着拍，x 往右，z 往上，y 往里"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ui as U; from ui import *
def ring(g, x, z, r, w, y, c, n=72): A, B = np.meshgrid(np.linspace(0, 2 * math.pi, n), np.linspace(0, 2 * math.pi, 15), indexing='ij'); V, F = grid(x + np.cos(A) * (r + w * np.cos(B)), y + w * np.sin(B), z + np.sin(A) * (r + w * np.cos(B))); g.add(V, F, c)
def arc(g, x, z, R_, a0, a1, w, y, c, n=40, tail=()): # 一段弯管，w 可以是一串粗细
    t = np.linspace(a0, a1, n); C = np.c_[x + np.cos(t) * R_, z + np.sin(t) * R_]; C = np.r_[C, np.array(tail).reshape(-1, 2)] if len(tail) else C; w = np.broadcast_to(w, (n,)) if np.ndim(w) == 0 else w; w = np.r_[w, np.full(len(C) - n, w[-1])]; T_ = np.gradient(C, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True); N_ = np.c_[-T_[:, 1], T_[:, 0]]; B = np.linspace(0, 2 * math.pi, 15); cb, sb = np.cos(B), np.sin(B)
    V, F = grid(C[:, :1] + N_[:, :1] * w[:, None] * cb, y + w[:, None] * sb, C[:, 1:] + N_[:, 1:] * w[:, None] * cb); g.add(V, F, c)
def rivet(G, x, z, r=2.6, y=-2.4, c='#7d7f7c'): tb(G['iron'], [(x, y, z), (x, y - 1.2, z), (x, y - 1.8, z)], [r, r * .92, r * .46], lin(c) * R(.85, 1.1), 14)
def tin(c, w=300, h=200, rim=1): # 掉漆的铁皮牌，边上卷起一道
    def f(G):
        V, F = stone((w, 5, h), .06 if h > 100 else .2, 34, 0); G['paint'].add(V + (w / 2, 0, h / 2), F, np.ones((len(V), 3)) * lin(c))
        if rim: q = 5.; P = [(q, q), (w / 2, q), (w - q, q), (w - q, h / 2), (w - q, h - q), (w / 2, h - q), (q, h - q), (q, h / 2)]; P = [*P, P[0]]; [tb(G['paint'], [(a[0], -2.6, a[1]), (b[0], -2.6, b[1])], 1.9, lin(c) * 1.12, 8) for a, b in zip(P, P[1:])]
        [rivet(G, x, z) for x in (15, w - 15) for z in (15, h - 15)]
    return f
def board(G): # 几块横板钉在两道竖条上，四角包铁
    W, H = 460, 300; q = 0; i = 0
    for v in (54, 48, 52, 46, 50, 50): plank(G['wood'], (R(-2, 2), 0, q + v / 2), (W + R(-2, 2), 0, q + v / 2), v - 1.3, 8, pick(['#6a5038', '#735840', '#614a34', '#6f543a'], .1), OUTW, int(rng.integers(999)), 14, .1, .02); q += v
    for x in (17, W - 17): plank(G['wood'], (x, -6, 1), (x, -6, H - 1), 21, 5, pick(['#7d6246', '#76593f'], .08), OUTW, int(x), 12, .12, .02); [rivet(G, x + R(-3, 3), z, 1.9, -8.6, '#5f605c') for z in (26, 76, 128, 176, 226, 274)]
    for x, sx in ((0, 1), (W, -1)):
        for z, sz in ((0, 1), (H, -1)): slab(G['iron'], (x + (0 if sx > 0 else -40), -10.4, z + (0 if sz > 0 else -11)), FACE, 40, 11, 1.8, lin('#4a4f50')); slab(G['iron'], (x + (0 if sx > 0 else -11), -10.4, z + (0 if sz > 0 else -40)), FACE, 11, 40, 1.8, lin('#4a4f50')); [rivet(G, x + sx * a, z + sz * b, 1.8, -11.6, '#8b8d88') for a, b in ((5.5, 5.5), (32, 5.5), (5.5, 32))]
SIGN = [('#4d6a6c', -.018), ('#8f7a56', .014), ('#7a4030', -.01), ('#5f6845', .02), ('#8f7a56', -.022), ('#4d6a6c', .012), ('#6b6252', -.008)]
def post(G): # 菜单：一根电线杆上钉着七块路牌
    tb(G['bark'], [(176, 14, -20), (177, 14, 150), (175, 14, 320), (176, 14, 480)], [17, 16, 15.4, 15], lin('#5a4632'), 26)
    for i, (c, a) in enumerate(SIGN):
        z = 366 - i * 50; M_ = rot(0, a, 0); t = {k: Geo() for k in G}; plank(t['wood'], (-94 + (i % 2) * 7, 0, 0), (88 - (i % 3) * 5, 0, 0), 40, 5, lin('#7b6146') * R(.85, 1.05), OUTW, 7 + i, 14, .12, .02); V, F = stone((172 - (i % 3) * 6, 1.6, 33), .1, 20, .01, i); t['paint'].add(V + (-2 + (i % 2) * 3, -3.2, 0), F, np.ones((len(V), 3)) * lin(c)); [rivet(t, x, dz, 2.1, -4, '#6a6b66') for x in (68, 80) for dz in (7, -7)]; [G[k].merge(v, M_, (108, -4, z)) for k, v in t.items() if v.n]
def tab(c, w=66, h=132): # 贴在画面边上的小木牌：竖着一块板，漆了底，钉两颗钉（12-27 她说进出营地的按钮“在左侧边缘一个较为显眼但是不占地方不夺取视线的东西”）
    def f(G):
        t = {k: Geo() for k in G}; plank(t['wood'], (0, 0, -h / 2), (0, 0, h / 2), w, 6, lin('#8a6d4c'), OUTW, 11, 40, .1, .02)
        V, F = stone((w - 13, 1.8, h - 16), .1, 30, .006, 5); t['paint'].add(V + (0, -3.8, 0), F, np.ones((len(V), 3)) * lin(c)); [rivet(t, w / 2 - 14, z, 2.2, -5, '#8b8d88') for z in (h / 2 - 15, 15 - h / 2)]; [G[k].merge(v, np.eye(3), (0, 0, 0)) for k, v in t.items() if v.n]
    return f
def drawer(G): # 拉开的木抽屉：两边帮、前脸朝着人，前脸上两只铜拉手
    W, H = 800, 218; flatw(G, 6, 794, 20, H + 4, 66, ['#5e4831', '#67503a', '#57432e'], 14, 1.2, True, .3); [plank(G['wood'], (x, -16, 14), (x, -16, H + 6), 15, 44, lin('#7d6246') * R(.9, 1.05), OUTW, int(x), 14, .1, .02) for x in (7.5, W - 7.5)]
    plank(G['wood'], (-8, -34, 15), (W + 8, -34, 15), 31, 12, lin('#8a6d4c'), OUTW, 5, 20, .1, .015); [plank(G['wood'], (-8, -41, z), (W + 8, -41, z), 3.4, 3, lin('#9a7b57'), OUTW, 6, 10, .3, .01) for z in (28.6, 2)]
    for x in (250, 550): slab(G['brass'], (x - 21, -40.6, 9), FACE, 42, 13, 1.6, BRASS * .8); tb(G['brass'], [(x - 15, -42, 17), (x - 14, -50, 13), (x - 8, -53, 9), (x + 8, -53, 9), (x + 14, -50, 13), (x + 15, -42, 17)], 2., BRASS, 10); [rivet(G, x + s * 17, 13, 1.6, -42, '#b08a3e') for s in (-1, 1)]
def shelfw(G): # 营地的料架：一层搁板，后头是竖板，两头铁撑
    W = 800; flatw(G, 0, W, 14, 118, 44, ['#574431', '#604b36', '#4e3d2b'], 16, 1.4, True, 1.); plank(G['wood'], (-8, -12, 9), (W + 8, -12, 9), 15, 58, lin('#8a6d4c'), OUTW, 9, 22, .08, .015); plank(G['wood'], (-8, 6, 112), (W + 8, 6, 112), 12, 20, lin('#7a5f43'), OUTW, 3, 18, .1, .02)
    for x in (40, 400, 760): slab(G['iron'], (x - 5, -42, 1), FACE, 10, 15, 2, lin('#4a4f50')); [rivet(G, x, z, 1.7, -44, '#8b8d88') for z in (4.6, 12.6)]
def bez(c): # 圆表盘：钢圈、旧漆面
    def f(G): disc(G['paint'], (0, 2, 0), 47, lin(c), 60); V = np.linspace(0, 1, 60); ring(G['iron'], 0, 0, 48, 4.2, -1.5, lin('#8b8f8c')); ring(G['iron'], 0, 0, 43, 1.1, -1.2, lin('#3a3d3d')); [rivet(G, math.cos(a) * 48, math.sin(a) * 48, 1.7, -5, '#6b6e6a') for a in np.arange(8) * math.pi / 4 + .39]
    return f
def sw(on): # 拨动开关：上头是开，边上一盏小灯
    def f(G):
        V, F = stone((30, 4, 44), .2, 12, 0); G['paint'].add(V + (0, 0, 0), F, np.ones((len(V), 3)) * lin('#30383a')); [rivet(G, x, z, 1.5, -2, '#8b8d88') for x in (-11.4, 11.4) for z in (-18, 18)]; tb(G['iron'], [(0, -2, 0), (0, -6, 0), (0, -6.6, 0)], [8, 7.6, 6], lin('#9a9d98'), 6); s = 1 if on else -1; tb(G['iron'], [(0, -5, 0), (0, -9, s * 5), (0, -13, s * 12), (0, -14, s * 14.5)], [3., 3.1, 4.3, 3.4], lin('#c4c7c2'), 16)
    return f
def ups(G): t = lin('#e0a33a'); [G['paint'].add(V_ + (0, 0, 0), F_, np.ones((len(V_), 3)) * t) for V_, F_ in (stone((30, 9, 11.4), .3, 8, 0), stone((11.4, 9.3, 30), .3, 8, 0))]
def zz(G): # 困：弯月亮
    s = np.linspace(-1, 1, 40); arc(G['cloth'], 3, 0, 12, math.pi - 2.15, math.pi + 2.15, .5 + 6.2 * np.clip(np.cos(s * math.pi / 2), 0, 1) ** .8, 0, lin('#a9c4dc'))
    for x, z, k in ((7, 2, 1.), (14, 11, .7)): [tb(G['cloth'], [(x + a * k, -4, z + b * k), (x + c * k, -4, z + d * k)], 1.2 * k + .3, lin('#f2f7fa'), 8) for a, b, c, d in ((-4, 4, 4, 4), (4, 4, -4, -4), (-4, -4, 4, -4))]
def hurt(G): # 伤：两条交叉的创可贴
    for a, y in ((.78, 0), (-.78, -2.6)): M_ = rot(0, a, 0); V, F = stone((40, 2.4, 13), .5, 14, 0); G['cloth'].add(V @ M_.T + (0, y, 0), F, np.ones((len(V), 3)) * lin('#d8a878')); [disc(G['dark'], (np.array([x, -1.4, z]) @ M_.T) + (0, y, 0), .8, lin('#8a6040'), 8) for x in (-15, -11, 11, 15) for z in (-2.6, 2.6)]
    V, F = stone((13, 2.6, 13), .3, 8, 0); G['cloth'].add(V @ rot(0, -.78, 0).T + (0, -4, 0), F, lin('#efe3cf')); [plank(G['paint'], a, b, 2.6, .5, lin('#b0321f'), OUTW, 1, 2, .1, 0) for a, b in (((-4, -5.6, 0), (4, -5.6, 0)), ((0, -5.6, -4), (0, -5.6, 4)))]
def lock(G): V, F = stone((26, 10, 20), .3, 8, 0); G['brass'].add(V + (0, 0, -6), F, BRASS); arc(G['iron'], 0, 9, 8, 0, math.pi, 2.5, 0, lin('#a3a7a4')); [tb(G['iron'], [(q, 0, 2), (q, 0, 9.4)], 2.5, lin('#a3a7a4'), 14) for q in (-8, 8)]; disc(G['dark'], (0, -5.2, -4), 2.6, lin('#17130c')); plank(G['dark'], (0, -5.4, -4), (0, -5.4, -11), 2.2, .3, lin('#17130c'), OUTW)
def swap_(G): # 对换：两支弯箭头
    for k in (0, 1):
        s = np.linspace(.25, 2.35, 20) + k * math.pi; P = np.c_[np.cos(s) * 14, np.zeros(20), np.sin(s) * 14]; arc(G['paint'], 0, 0, 14, .25 + k * math.pi, 2.35 + k * math.pi, 3.2, 0, lin('#ece2c6')); d = P[-1] - P[-2]; d /= np.linalg.norm(d); tb(G['paint'], [P[-1] - d * 1, P[-1] + d * .5, P[-1] + d * 11], [7.4, 7.4, .3], lin('#ece2c6'), 16)
def patch(c, edge): # 布徽章：一圈锁边
    def f(G):
        V, F = stone((61, 3.4, 61), .62, 22, .004, 3); G['cloth'].add(V, F, np.ones((len(V), 3)) * lin(c)); t = np.linspace(0, 2 * math.pi, 220, endpoint=False); p = 3.6; x = np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (2 / p) * 26.6; z = np.sign(np.sin(t)) * np.abs(np.sin(t)) ** (2 / p) * 26.6; d = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]
        for q in np.arange(0, d[-1], 2.05): a, b = np.interp(q, d, x), np.interp(q, d, z); n = np.array([a, b]) / math.hypot(a, b); tb(G['rope'], [(a - n[0] * 1.8, -2, b - n[1] * 1.8), (a, -2.9, b), (a + n[0] * 1.8, -1.6, b + n[1] * 1.8)], .92, lin(edge) * R(.9, 1.1), 6)
    return f
def tapec(G): # 卷尺
    V, F = stone((40, 18, 38), .36, 14, 0); G['paint'].add(V + (0, 0, 0), F, np.ones((len(V), 3)) * lin('#d9992e')); V, F = stone((43, 15, 9), .4, 8, 0); G['rub'].add(V + (0, 0, -15.6), F, lin('#26292a')); disc(G['iron'], (0, -9.2, 3), 12, lin('#3a3f40'), 40); ring(G['iron'], 0, 3, 12, 1.1, -9.4, lin('#9a9d98')); disc(G['paint'], (0, -9.6, 3), 7.4, lin('#ddd2b4'), 30); slab(G['dark'], (17, -7, -13), FACE, 5, 8, 4, lin('#141414'))
def clip(G): V, F = stone((56, 7, 15), .3, 10, 0); G['iron'].add(V + (0, 0, -4), F, lin('#565b5c')); [arc(G['iron'], 0, 7, 9, -.3, math.pi + .3, 1.5, y, lin('#b4b8b6')) for y in (-3, 1)]; tb(G['iron'], [(-28, -3, -10.6), (28, -3, -10.6)], 1.7, lin('#7d8283'), 10)
def pin(G): tb(G['paint'], [(0, 0, 0), (0, -3, 0), (0, -4, 0)], [7, 7, 4.6], lin('#a8432c'), 24)
def draftb(G): n0 = {k: g.n for k, g in G.items()}; draft(G); G['cloth'] = Geo(); G['paint'] = Geo()
def bluep(G): t = {k: Geo() for k in G}; draft(t); G['cloth'].merge(t['cloth'], np.eye(3), (0, 0, 0))
def skyf(G): # 天色表：一条长圆的窗看天色，右边连一个小圆窗看明天的天气。窗洞是空的，天和天气在网页里画
    HX, PC = 196, lin('#2c3a36'); q = np.linspace(-math.pi / 2, math.pi / 2, 40); cap = lambda r: np.r_[np.c_[HX + np.cos(q) * r, np.sin(q) * r], np.c_[-HX - np.cos(q) * r, -np.sin(q) * r]]
    def tube(g, r, w, y, c, x0=None): # 沿着窗边绕一圈的管子
        C = cap(r); C = np.r_[C, C[:1]]; N_ = C - np.c_[np.clip(C[:, 0], -HX, HX), np.zeros(len(C))]; N_ /= np.linalg.norm(N_, axis=1, keepdims=True); B = np.linspace(0, 2 * math.pi, 15); V, F = grid(C[:, :1] + N_[:, :1] * w * np.cos(B), y + w * np.sin(B) * np.ones((len(C), 1)), C[:, 1:] + N_[:, 1:] * w * np.cos(B)); g.add(V, F, c)
    def flat(g, A, B_): P_ = np.stack([np.r_[A, A[:1]], np.r_[(A + B_) / 2, (A[:1] + B_[:1]) / 2], np.r_[B_, B_[:1]]], 1); V, F = grid(P_[..., 0], np.broadcast_to(np.array([.6, -.6, .6]), P_.shape[:2]), P_[..., 1]); g.add(V, F, PC); V, F = grid(P_[:, ::-1, 0], np.full(P_.shape[:2], 1.4), P_[:, ::-1, 1]); g.add(V, F, PC)
    flat(G['paint'], cap(25), cap(37)); tube(G['iron'], 37, 3.6, -1.4, lin('#8b8f8c')); tube(G['iron'], 26, 1.5, -1.6, lin('#3a3d3d')); X = 296; t = np.linspace(0, 2 * math.pi, 72, endpoint=False); cir = lambda r: np.c_[X + np.cos(t) * r, np.sin(t) * r]
    V, F = stone((34, 4, 30), .16, 10, 0); G['paint'].add(V + (245, 2, 0), F, np.ones((len(V), 3)) * PC); [plank(G['iron'], (232, -.4, z), (259, -.4, z), 3.4, 2.4, lin('#7f8380'), OUTW) for z in (-11.4, 11.4)]
    flat(G['paint'], cir(26), cir(38)); ring(G['iron'], X, 0, 38, 3.8, -1.5, lin('#8b8f8c')); ring(G['iron'], X, 0, 27, 1.5, -1.6, lin('#3a3d3d')); [rivet(G, x, z, 1.7, -2.2, '#767a77') for x in np.linspace(-HX, HX, 7) for z in (-31.4, 31.4)]; [rivet(G, X + math.cos(a) * 32.4, math.sin(a) * 32.4, 1.6, -2.2, '#767a77') for a in np.arange(6) * math.pi / 3 + .52]
P3 = (0, .42); FR = dict(tino=(tin('#4a5238'), (-6, -6, 306, 206), 3), tins=(tin('#363f42'), (-6, -6, 306, 206), 3), tiny=(tin('#d2953a', 300, 80), (-6, -6, 306, 86), 3), ting=(tin('#5d6662', 300, 80), (-6, -6, 306, 86), 3), board=(board, (-4, -4, 464, 304), 3), post=(post, (0, 0, 216, 450), 3), drawer=(drawer, (0, 0, 800, 218), 2), shelfw=(shelfw, (0, 0, 800, 118), 2),
    bez=(bez('#2c3a36'), (-56, -56, 56, 56), 4), bezr=(bez('#4a2a20'), (-56, -56, 56, 56), 4), skyf=(skyf, (-240, -44, 342, 44), 4), sw1=(sw(1), (-18, -25, 18, 25), 5), sw0=(sw(0), (-18, -25, 18, 25), 5), ups=(ups, (-18, -18, 18, 18), 6), zz=(zz, (-20, -20, 24, 24), 5), hurt=(hurt, (-22, -22, 22, 22), 5), lock=(lock, (-18, -20, 18, 24), 6), swap=(swap_, (-27, -27, 27, 27), 5), pto=(patch('#59623c', '#a8ac78'), (-32, -32, 32, 32), 5), ptb=(patch('#6b4128', '#c79a5c'), (-32, -32, 32, 32), 5), ptx=(patch('#33352c', '#6a6a58'), (-32, -32, 32, 32), 5), tapec=(tapec, (-25, -23, 27, 23), 5), clip=(clip, (-32, -16, 32, 22), 5), pin=(pin, (-10, -10, 10, 10), 5), draftb=(draftb, (-EX[0], -EX[1], 800 + EX[0], 450 + EX[1]), 2), bluep=(bluep, (0, 0, 800, 450), 2), tabl=(tab('#5f6b45'), (-36, -69, 36, 69), 4))
if __name__ == '__main__':
    N = A_[0].split(',') if A_ else [*FR]; M = setup(); TM = TH.mats(); M.update(stone=TM['stone'], leaf=TM['leaf'], brass=mat('铜', .34, .12, .1, .12, grime=.22, metal=.85), dark=mat('黑', .8, .1, .1, .1, grime=0), bark=mat('树皮', .95, 1., .5, .3, grime=.3, stretch=(1, .16, 1)), blue=mat('蓝纸', .85, .1, .1, .08, grime=.1), bone=mat('骨头', .8, .3, .2, .15, grime=.35)); M['iron'] = mat('小铁', .42, .1, .1, .14, grime=.18, metal=.7); M['paint'] = mat('旧漆', .5, .16, .18, .12, grime=.26, rust=.008 if N[0] in ('tino', 'tins', 'tiny', 'ting', 'ups', 'swap') else .035)
    KY = (*KEY2, 'stone', 'leaf', 'brass', 'dark', 'bark', 'blue', 'bone')
    for i, n in enumerate(FR):
        if n not in N: continue
        f, b, k = FR[n]; seed(5200 + i); G = {q: Geo() for q in KY}; f(G); OB = [g.obj(f'{q}{n}', M[q], smooth=q != 'win') for q, g in G.items() if g.n]; big = n in ('drawer', 'shelfw', 'board', 'post')
        if n in ('draftb', 'bluep'): lights('draft')
        elif big: sky(.26, 1.2, (-.5, -.8, .5), .5); cx = (b[0] + b[2]) / 2; lamp((cx, -300, b[3] + 60), 2.6e6 if n != 'post' else 1.1e6, 90, (1, .82, .6), at=(cx, 0, (b[1] + b[3]) / 2))
        else: sky(.46, 2.3, (-.5, -.7, .6), .4)
        shoot('uk_' + n, b, 1 if TEST else k, 24 if TEST else 80, 0., 0.); [bpy.data.objects.remove(o) for o in OB]
