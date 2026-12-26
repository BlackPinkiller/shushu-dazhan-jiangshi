"""后院搭景的零件：帐篷、行军床、担架、牌子、旗、踩秃的地、木板路、灯泡串、铁皮屋。med.py（医务室四级）、life.py（日常那些家什）用。随机数用 scrap 的 rng，换种子用 seed()"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scrap import *
import scrap, things as TH
def seed(n): global rng; rng = scrap.rng = np.random.default_rng(n)
OLV, OLV2, KHK, GRN, WHT = lin('#6d6c4c'), lin('#5f6246'), lin('#8b8260'), lin('#2f5a3a'), lin('#e6e1d2')
def cross(u, v, r, w=.32): return (np.abs(u) < r) & (np.abs(v) < r * w) | (np.abs(v) < r) & (np.abs(u) < r * w)
def paintx(C, u, v, r): # 绿方块、白十字，边上磨掉一点
    e = r * .10 * fbm(u * .3, v * .3, 5, 3); m = (np.abs(u) < r * 1.32 + e) & (np.abs(v) < r * 1.32 + e); C = np.where(m[..., None], GRN, C); return np.where((cross(u, v, r) & (fbm(u * .5, v * .5, 9, 4) > -.95))[..., None], WHT, C)
def sheet(g, X, Y, Z, C): V, F = grid(X, Y, Z); g.add(V, F, C.reshape(-1, 3) if np.ndim(C) == 3 else C)
def tent(G, c, L, W, hw, hr, col, door=(-14, 14), bays=1, mark=None, gable=False, lit=1.):
    """c 是前墙正中的地面。屋脊沿 x；gable 就沿 y（正面是山墙，门开在山墙上）"""
    t = {k: Geo() for k in G}; g = t['tent']; sd = float(rng.integers(99)); wr = lambda a, b, s=0.: .9 * fbm(a * .06 + sd, b * .09, s) + .35 * fbm(a * .2, b * .24 + sd, s + 3)
    s = np.linspace(-L / 2, L / 2, int(L * 1.1)); q = np.linspace(-.13, 1, 60); S, Q = np.meshgrid(s, q, indexing='ij'); dip = 2.6 * np.abs(np.sin((S / L + .5) * math.pi * bays)) * (.35 + .65 * np.clip(Q, 0, 1)); sag = 3.2 * np.sin(np.clip(Q, 0, 1) * math.pi)
    Zr = hw + (hr - hw) * Q - dip - sag + wr(S, Q * W); ln = 1 - .16 * (np.abs(((S + L / 2) / 23) % 1 - .5) > .485)
    for d in (-1, 1): # 前坡、后坡
        C = np.ones(S.shape + (3,)) * col * ln[..., None] * (1.04 if d < 0 else .9)
        if mark and d < 0: C = paintx(C, S - mark[0], (Q - .5) * math.hypot(W / 2, hr - hw), mark[1])
        a, b, z = (S, d * W / 2 * (1 - Q), Zr); sheet(g, *((a, b, z) if d < 0 else (a[::-1], b[::-1], z[::-1])), C if d < 0 else C[::-1])
    def wall(x0, x1, y): # 前墙、后墙的一段
        A, B = np.meshgrid(np.linspace(x0, x1, max(4, int((x1 - x0) * .9))), np.linspace(0, 1, 16), indexing='ij'); o = 1.5 * np.sin(A * .55 + sd) * (.3 + B * (1 - B) * 2) + wr(A, B * hw, 7); sheet(g, A, y + o, -1 + (hw + 1) * B - 2.4 * B * np.abs(np.sin((A / L + .5) * math.pi * bays)) * .35, col * .92)
    if gable: wall(-L / 2, L / 2, -W / 2)
    else: wall(-L / 2, door[0], -W / 2); wall(door[1], L / 2, -W / 2)
    wall(L / 2, -L / 2, W / 2)
    for x, sg in ((L / 2, 1), (-L / 2, -1)): # 两头的山墙
        A, B = np.meshgrid(np.linspace(-W / 2, W / 2, 50) * sg, np.linspace(0, 1, 30), indexing='ij'); top = hw + (hr - hw) * (1 - np.abs(A) / (W / 2)); C = np.ones(A.shape + (3,)) * col * .95; op = gable and sg < 0 and 0
        if gable and sg > 0: Zt = B * top; m = (np.abs(A) < 13 * (1 - .35 * Zt / 34)) & (Zt < 34); C = np.where(m[..., None], lin('#15120e'), C)
        sheet(g, x + sg * (.6 * np.sin(A * .5) + wr(A, B * hr, 11)), A, -1 + (top + 1) * B - 1.6 * B, C)
    if not gable: # 门：两边的帘子卷起来扎着，里头亮着灯，看得见一张行军床
        x0, x1 = door; y = -W / 2; box = t['cloth']; sheet(box, *np.meshgrid(np.linspace(x0 - 4, x1 + 4, 8), [y + W * .62], np.linspace(0, hw + 4, 8), indexing='ij')[0].__class__ and [q[:, 0, :] for q in np.meshgrid(np.linspace(x0 - 4, x1 + 4, 8), [y + W * .62], np.linspace(0, hw + 4, 8), indexing='ij')], lin('#8a6a40')); t['win'].add(*grid(*[q[:, 0, :] for q in np.meshgrid(np.linspace(x0 - 3, x1 + 3, 6), [y + W * .6], np.linspace(1, hw, 6), indexing='ij')]), lin('#c98a45') * .34); [tb(g, [(x, y - .6, hw - 2), (x + e * 2.2, y - 1.8, hw * .55), (x + e * .6, y - 1.2, 1)], [3.2, 2., 3.4], col * .8, 9) for x, e in ((x0, -1), (x1, 1))]
        V, F = stone((5, 5, 6.4), 1., 4, 0); t['win'].add(V + ((x0 + x1) / 2 - 2, y + 3, hw - 8), F, lin('#ffc06a') * 2.2 * lit); cot(t, ((x0 + x1) / 2 + 3, y + W * .4, 0), 30)
    for x in np.linspace(-L / 2 + 1, L / 2 - 1, bays + 1): # 柱子、拉绳、地钉
        [tb(t['rope'], [(x, d * W / 2 * 1.1, hw - 3), (x * 1.02 + (3 if x > 0 else -3), d * (W / 2 + 15), 0)], .42, lin('#b8a988'), 4) for d in (-1, 1)]; tb(t['wood'], [(x * 1.02 + (3 if x > 0 else -3), -W / 2 - 15, -3), (x * 1.02 + (3 if x > 0 else -3), -W / 2 - 16.4, 4.4)], .9, pick(WOOD), 6)
    tb(t['wood'], [(L / 2 + 1, 0, hr - 3), (L / 2 + 1, 0, hr + 5)], 1.1, pick(WOOD), 6); tb(t['wood'], [(-L / 2 - 1, 0, hr - 3), (-L / 2 - 1, 0, hr + 5)], 1.1, pick(WOOD), 6)
    M = rot(0, 0, -math.pi / 2) if gable else np.eye(3); o = np.asarray(c, float) + ((0, L / 2, 0) if gable else (0, W / 2, 0)); [G[k].merge(v, M, o) for k, v in t.items() if v.n]
def cot(G, p, L=34, col='#7d7a58', pil=True): # 行军床：头在左边
    x, y, z = p; [tb(G['wood'], [(x - L / 2, y + d * 6.4, z + 8), (x + L / 2, y + d * 6.4, z + 8)], .9, pick(WOOD), 6) for d in (-1, 1)]; [(tb(G['wood'], [(x + e, y - 7, z), (x + e, y + 7, z + 8)], .7, pick(WOOD), 5), tb(G['wood'], [(x + e, y + 7, z), (x + e, y - 7, z + 8)], .7, pick(WOOD), 5)) for e in (-L * .42, 0, L * .42)]
    A, B = np.meshgrid(np.linspace(-L / 2 + 1, L / 2 - 1, 24), np.linspace(-1, 1, 12), indexing='ij'); sheet(G['cloth'], x + A, y + B * 6.6, z + 8.2 - 1.2 * (1 - B ** 2) + .3 * fbm(A * .2, B * 2), lin(col))
    if pil: V, F = stone((7, 10, 3), .9, 5, .05, 3); G['cloth'].add(V + (x - L / 2 + 5, y, z + 9), F, lin('#d8d2c2'))
def litter(G, p, az=0., L=40): # 担架，搁在两个木架子上
    M = rot(0, 0, az); t = {k: Geo() for k in G}; [tb(t['wood'], [(-L / 2 - 5, d * 6, 12), (L / 2 + 5, d * 6, 12)], .95, pick(WOOD), 6) for d in (-1, 1)]; A, B = np.meshgrid(np.linspace(-L / 2, L / 2, 24), np.linspace(-1, 1, 12), indexing='ij'); sheet(t['cloth'], A, B * 6.2, 12 - 1.6 * (1 - B ** 2) + .3 * fbm(A * .2, B * 2, 4), lin('#8a8462')); [(tb(t['wood'], [(e, -8, 0), (e, 5, 11.5)], .8, pick(WOOD), 5), tb(t['wood'], [(e, 8, 0), (e, -5, 11.5)], .8, pick(WOOD), 5)) for e in (-L * .36, L * .36)]; [G[k].merge(v, M, p) for k, v in t.items() if v.n]
def sign(G, x, y, h=44, w=17, two=False): # 牌子
    tb(G['wood'], [(x, y + 1.4, -4), (x + .6, y + 1.4, h)], 1.7, pick(WOOD), 7); A, B = np.meshgrid(np.linspace(-1, 1, 60), np.linspace(-1, 1, 60), indexing='ij'); C = paintx(np.ones(A.shape + (3,)) * GRN, A * w / 2, B * w / 2, w * .32); sheet(G['wood2'], x + A * w / 2, np.full(A.shape, y - 1.), h - 8 + B * w / 2, C); V, F = stone((w + 1.6, 1.8, w + 1.6), .1, 3, .02); G['wood'].add(V + (x, y + .2, h - 8), F, lin('#6b543d'))
def flag(G, x, y, h, s=1.): # 旗：迎风打着褶
    tb(G['wood'], [(x, y, -4), (x + .8, y, h)], [1.7, 1.2], lin('#8a7257'), 7); A, B = np.meshgrid(np.linspace(0, 1, 70), np.linspace(-1, 1, 44), indexing='ij'); w, q = 34 * s, 11.5 * s; o = np.sin(A * 7.5) * 2.4 * A; C = np.ones(A.shape + (3,)) * GRN * (1 + .3 * np.cos(A * 7.5))[..., None]; m = cross((A - .5) * w, B * q, 7.6 * s); C = np.where(m[..., None], WHT * (1 + .16 * np.cos(A * 7.5))[..., None], C); sheet(G['cloth'], x + 1.4 + A * w * .96, y + o, h - 3 - q + B * q - 2.6 * A ** 2 + .7 * np.sin(A * 7.5), C)
def patch(G, c, rx, ry, col='#6a5a42'): # 踩秃了的一块地，边上长着草
    x, y = c; t, r = np.meshgrid(np.linspace(0, 2 * math.pi, 140), np.linspace(0, 1, 40), indexing='ij'); e = 1 + .16 * fbm(np.cos(t) * 2.2, np.sin(t) * 2.2, 4, 5) + .05 * fbm(np.cos(t) * 9, np.sin(t) * 9, 4, 6); X, Y = x + rx * r * e * np.cos(t), y + ry * r * e * np.sin(t); Z = -.4 - 3.4 * r ** 5 + .5 * fbm(X * .07, Y * .07, 2) * (1 - r ** 3); C = lin(col) * (1 + .28 * fbm(X * .05, Y * .05, 8))[..., None] * (1 - .25 * r[..., None] ** 4); sheet(G['soil'], X, Y, Z, C)
    n = int(rx * 13); a = rng.uniform(0, 2 * math.pi, n); k = 1 + rng.normal(0, .055, n); E = 1 + .16 * fbm(np.cos(a) * 2.2, np.sin(a) * 2.2, 4, 5); TH.blades(G['grass'], np.c_[x + rx * k * E * np.cos(a), y + ry * k * E * np.sin(a), np.full(n, -4.4)], rng.uniform(5, 12, n), .55, ['#5d6236', '#6f6d3c', '#7d7446', '#4c5530'])
def boards(G, a, b, w=17, step=7.4): # 木板路
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); d = (b - a) / L; n = np.array([-d[1], d[0]]) * w / 2
    for s in np.arange(step / 2, L, step): c = a + d * s + rng.normal(0, .5, 2); plank(G['wood'], (*(c - n * R(.92, 1.06)), 1 + R(-.2, .3)), (*(c + n * R(.92, 1.06)), 1 + R(-.2, .3)), step * .84, 1.8, pick(WOOD), (0, 0, 1), int(s * 7), 3)
def bagwall(G, a, b, rows=2):
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); d = (b - a) / L; az = math.atan2(d[1], d[0]) - math.pi / 2
    for z in range(rows): [bag(G['bag'], (*(a + d * (s + 8 * (z % 2))), 3.4 + z * 6.2), az + R(-.1, .1), .95) for s in np.arange(4, L - 6 * (z % 2), 16)]
def bulbs(G, P, n=9): # 一串灯泡
    P = np.asarray(P, float)
    for a, b in zip(P[:-1], P[1:]):
        s = np.linspace(0, 1, 20); q = a + (b - a) * s[:, None]; q[:, 2] -= 9 * np.sin(s * math.pi); tb(G['iron'], q, .32, lin('#26241f'), 4)
        for u in np.linspace(.1, .9, n): p = a + (b - a) * u; V, F = stone((2.6, 2.6, 3.2), 1., 3, 0); G['win'].add(V + (p[0], p[1], p[2] - 9 * math.sin(u * math.pi) - 2), F, lin('#ffc77c') * 2.4)
def pole(G, x, y, h=60): tb(G['wood'], [(x, y, -4), (x + R(-1, 1), y, h)], [1.9, 1.5], pick(WOOD), 7)
def ambu(G, p, az=0., sc=1.): # 救护车：带篷的卡车头，车身刷着标志
    n0 = {k: g.n for k, g in G.items()}; car(G, p, az, '#5b5f44', 1., True, sc, van=True); M = rot(0, 0, az); A, B = np.meshgrid(np.linspace(-1, 1, 50), np.linspace(-1, 1, 50), indexing='ij'); s = 6.6; C = paintx(np.ones(A.shape + (3,)) * GRN, A * s, B * s, s * .7); V, F = grid(-1 + A * s, np.full(A.shape, -18.9), 14.6 + B * s); G['wood2'].add((V * sc) @ M.T + p, F, C.reshape(-1, 3))
def quonset(G, c, L, r): # 半圆铁皮屋：手术室
    t = {k: Geo() for k in G}; col = lin('#7f8478'); n = int(L / 5.6 * 8); s = np.linspace(-L / 2, L / 2, n); a = np.linspace(0, math.pi, 60); S, A = np.meshgrid(s, a, indexing='ij'); q = r + np.clip(np.sin(S / 5.6 * 2 * math.pi) * 2, -1, 1) * .8 + .8 * fbm(S * .04, A * 2, 3); C = np.ones(S.shape + (3,)) * col; a2, s2 = np.linspace(.66, 1.22, 50), np.linspace(-17, 17, 50); S2, A2 = np.meshgrid(s2, a2, indexing='ij'); q2 = r + 2.6; v2 = (A2 - .94) * r; ok = np.ones(S2.shape + (3,)) * GRN; sheet(t['wood2'], S2 - L * .27, -np.cos(A2) * q2, np.sin(A2) * q2 * 1.04, paintx(ok, S2, v2, 9.6)); sheet(t['paint'], S, -np.cos(A) * q, np.sin(A) * q * 1.04, C)
    y = np.linspace(-1, 1, 50); Y, B = np.meshgrid(y * r, np.linspace(0, 1, 20), indexing='ij'); [sheet(t['paint'], np.full(Y.shape, x), Y * e, B * np.sqrt(np.maximum(0, r * r - Y ** 2)) * 1.04, lin('#8c8a76')) for x, e in ((L / 2 - 1, 1), (-L / 2 + 1, -1))]
    V, F = cube(1); X = L / 2; t['wood'].add(V * (.8, 8.4, 15) + (X, -2, 15), F, lin('#4a5a48')); t['win'].add(V * (.9, 4.4, 4) + (X + .3, -2, 21), F, lin('#fff0cf') * 1.5);
    for x in (-L * .02, L * .20, L * .38): # 侧面凸出来的窗
        yy = -r * .93; t['paint'].add(V * (9, 5, 9) + (x, yy + 1.4, 20), F, col * .9); t['win'].add(V * (6.6, .8, 6) + (x, yy - 3.8, 20.4), F, lin('#fff0cf') * 1.5); t['wood'].add(V * (.6, 1., 6) + (x, yy - 4.2, 20.4), F, lin('#4a4743')); t['wood'].add(V * (6.6, 1., .6) + (x, yy - 4.2, 20.4), F, lin('#4a4743'))
    tb(t['iron'], [(-L * .3, r * .2, r * .8), (-L * .3, r * .2, r * 1.42)], 2.6, lin('#5a524a'), 10); V2, F2 = stone((9, 9, 3), .4, 3, 0); t['iron'].add(V2 + (-L * .3, r * .2, r * 1.46), F2, lin('#5a524a')); [G[k].merge(v, None, np.asarray(c, float) + (0, r, 0)) for k, v in t.items() if v.n]
def gen(G, p): # 发电机
    x, y, z = p; V, F = stone((26, 15, 14), .16, 5, .01); G['paint'].add(V + (x, y, z + 11), F, lin('#6b6a4a')); [corr(G['paint'], (x - 11 + i * 8, y - 7.9, z + 7), fr((1, 0, 0), (0, 0, 1)), 6, 8, lin('#4c4c38'), 2., .8) for i in range(3)]; tb(G['iron'], [(x + 8, y, z + 17), (x + 8, y, z + 27), (x + 12, y, z + 29)], 1.4, lin('#4a4743'), 7); [plank(G['wood'], (x - 13, y + d * 6, z + 2), (x + 13, y + d * 6, z + 2), 3, 3, pick(WOOD)) for d in (-1, 1)]
def sheet_door(G, x, y, W): # 山墙朝前的那顶：门洞、灯、上头的标志
    V, F = cube(1); G['wood2'].add(V * (13, .5, 17) + (x, y - 1.6, 17), F, lin('#1a1510')); [tb(G['tent'], [(x + e * 13, y - 2.4, 34), (x + e * 15, y - 3.2, 18), (x + e * 13.4, y - 2.6, 1)], [2.8, 2., 3.2], OLV2 * .8, 9) for e in (-1, 1)]; V, F = stone((6, 5, 7), 1., 4, 0); G['win'].add(V + (x, y - 4, 29), F, lin('#ffc06a') * 2.2); A, B = np.meshgrid(np.linspace(-1, 1, 50), np.linspace(-1, 1, 50), indexing='ij'); sheet(G['wood2'], x + A * 8.4, np.full(A.shape, y - 2.6), 47 + B * 8.4, paintx(np.ones(A.shape + (3,)) * GRN, A * 8.4, B * 8.4, 5.8)); cot({**G}, (x + 2, y - .4, 0), 18, pil=False) if 0 else None
KEY2 = (*KEYS, 'tent', 'rope', 'wood2', 'soil', 'grass')
def setup(): begin(); M = mats(); TM = TH.mats(); M.update(tent=mat('篷布', .95, .55, .16, .16, grime=.42, fine=1.5), rope=mat('绳', .9, .2, .2, .2), wood2=mat('牌面', .7, .25, .12, .16, grime=.3), soil=mat('土', .97, 1., .3, .35, grime=.25, fine=1.6), grass=TM['grass'], cloth=mat('布', .95, .4, .15, .2, grime=.32)); sky(.62, 2.6, (-.5, -.42, .76), .6); return M
