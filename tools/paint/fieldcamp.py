"""探索地图上小队的几样小画：帐篷、篝火、铃铛、绳子、圆牌图标、丧尸标记，日志里的物资格子、标题底下的一抹、技能布章。地方小画在 fieldplaces.py。跟 fieldmap.py 的地图一个画法：粗墨线、淡彩、纸会透出来。
项目目录里：python tools/paint/fieldcamp.py 输出文件夹 [只画哪几样，逗号隔开]"""
import os, sys, numpy as np
from PIL import Image, ImageDraw
import scipy.ndimage as nd
K = 12                                      # 一格画多少像素，画完缩到三分之一
INK, RED, CREAM = (44, 28, 18), (150, 40, 26), (246, 236, 210)
OLIVE, KHAKI, DARK, BRASS, GREY, WOOD = (134, 128, 84), (176, 164, 114), (52, 38, 25), (196, 150, 62), (140, 132, 116), (118, 78, 46)
def curve(P, n=22):
    """过这几个点的顺线"""
    P = np.float32(P)
    if len(P) < 3: t = np.linspace(0, 1, n)[:, None]; return P[0] + (P[1] - P[0]) * t
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; t = np.linspace(0, 1, n, endpoint=i == len(Q) - 3)[:, None]
        o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(o)
class Sheet:
    def __init__(s, w, h, seed=1):
        s.w, s.h, s.r = w, h, np.random.default_rng(seed); s.c = np.zeros((h * K, w * K, 4), np.float32)
        g = lambda q: nd.zoom(s.r.normal(0, 1, (int(h * K / q) + 3, int(w * K / q) + 3)), q, order=1)[:h * K, :w * K]
        s.grain, s.pool = g(5), g(46)
    def lay(s, m, col, a=1.):
        m = np.clip(m * a, 0, 1)[..., None]; A = s.c[..., 3:]; o = m + A * (1 - m)
        s.c[..., :3] = np.where(o > 0, (np.float32(col) * m + s.c[..., :3] * A * (1 - m)) / np.maximum(o, 1e-6), 0); s.c[..., 3:] = o
    def wash(s, P, col, a=.86, sm=False, holes=()):
        """淡彩：边上积一圈深的，里头深浅不匀"""
        P = curve(P) if sm else np.float32(P); im = Image.new('L', (s.w * K, s.h * K)); d = ImageDraw.Draw(im); d.polygon([tuple(p * K) for p in P], fill=255)
        for q in holes: d.polygon([tuple(np.float32(p) * K) for p in q], fill=0)
        m = nd.gaussian_filter(np.float32(im) / 255, 2.2); inn = nd.gaussian_filter(m, 11); rim = np.clip(m * (1 - inn) * 2.1, 0, 1)
        tone = 1 + .075 * s.pool + .03 * s.grain - .26 * rim; s.c_col(m * a, np.float32(col) * tone[..., None])
    def c_col(s, m, C):
        m = m[..., None]; A = s.c[..., 3:]; o = m + A * (1 - m); s.c[..., :3] = np.where(o > 0, (C * m + s.c[..., :3] * A * (1 - m)) / np.maximum(o, 1e-6), 0); s.c[..., 3:] = o
    def line(s, P, w=2., col=INK, a=.95, sm=True, tip=(.55, .3), dry=.16):
        """一笔：两头收，中间轻重不匀，墨干的地方露一点纸"""
        P = curve(P) if sm else np.vstack([curve([P[i], P[i + 1]], 16) for i in range(len(P) - 1)]); n = len(P)
        t = np.linspace(0, 1, n); ph = s.r.uniform(0, 6.3, 3); wob = 1 + .13 * np.sin(t * 7 + ph[0]) + .08 * np.sin(t * 17 + ph[1])
        W = w * wob * np.minimum(1, tip[0] + (1 - tip[0]) * t / .14) * np.minimum(1, tip[1] + (1 - tip[1]) * (1 - t) / .22); P = P + np.stack([np.sin(t * 9 + ph[2]), np.cos(t * 11 + ph[0])], 1) * .16
        im = Image.new('L', (s.w * K, s.h * K)); d = ImageDraw.Draw(im)
        for i in range(n - 1):
            p, q = P[i] * K, P[i + 1] * K; k = max(1, int(np.hypot(*(q - p)) / 2))
            for j in range(k + 1): f = j / k; x, y = p + (q - p) * f; r = (W[i] + (W[i + 1] - W[i]) * f) * K / 2; d.ellipse((x - r, y - r, x + r, y + r), fill=255)
        s.lay(nd.gaussian_filter(np.float32(im) / 255, 1.4) * (1 - dry * np.clip(s.grain - .4, 0, 1.6)), col, a)
    def blob(s, P, col=INK, a=.96): s.lay(nd.gaussian_filter(s.poly(curve(list(P) + [P[0]])), 1.6) * (1 - .12 * np.clip(s.grain - .5, 0, 1.5)), col, a)
    def poly(s, P): im = Image.new('L', (s.w * K, s.h * K)); ImageDraw.Draw(im).polygon([tuple(p * K) for p in P], fill=255); return np.float32(im) / 255
    def oval(s, x, y, a, b, r=0, n=16): t = np.linspace(0, 6.2832, n, endpoint=False) + .3; c, q = np.cos(r), np.sin(r); return [(x + a * np.cos(k) * c - b * np.sin(k) * q, y + a * np.cos(k) * q + b * np.sin(k) * c) for k in t]
    def save(s, p, k=3):
        a = s.c.copy(); a[..., :3] *= a[..., 3:]; f = a.reshape(s.h * K // k, k, s.w * K // k, k, 4).mean((1, 3)); f[..., :3] /= np.maximum(f[..., 3:], 1e-4)
        Image.fromarray(np.dstack([np.clip(f[..., :3], 0, 255), f[..., 3] * 255]).astype(np.uint8), 'RGBA').save(p, quality=90, method=6)

def tent():
    s = Sheet(112, 84, 4); A, B, C, D, E = (37, 15), (12, 64), (55, 73), (80, 9), (101, 56)
    # 地上一层影子，朝右下
    s.wash([(14, 66), (56, 76), (104, 59), (110, 63), (64, 82), (30, 76)], (96, 78, 48), .42)
    s.wash([A, (58, 14.5), D, (91, 33), E, (78, 66), C, (46, 44)], OLIVE, .95); s.wash([A, (25, 38), B, (34, 69.5), C, (46, 44)], KHAKI, .95)
    s.wash([(80, 9.5), (91, 33), E, (90, 60.5), (76, 30)], (98, 94, 60), .55)                      # 背光的一条
    s.wash([(37, 19), (30, 44), (25, 67), (44, 70.5), (40, 46)], DARK, .95)                       # 门里头是黑的
    s.wash([(37, 18), (41, 42), (45, 71), (52, 72), (47, 58), (42, 34)], (198, 186, 138), .95)     # 掀开的门帘
    s.wash([(66, 28), (78, 24.5), (83, 37), (70.5, 41)], (156, 92, 62), .92)                       # 补丁
    s.line([A, (58, 14.8), D], 2.5); s.line([A, (25, 38), B], 2.7); s.line([A, (46, 44), C], 2.6); s.line([D, (91, 33), E], 2.4)
    s.line([B, (34, 70), C], 2.3); s.line([C, (78, 66.5), E], 2.4); s.line([(37, 19), (30, 44), (25, 67)], 1.5); s.line([(38, 20), (42, 46), (45, 71)], 1.7); s.line([(45, 71), (43, 58), (47, 47)], 1.2)
    s.line([(66, 28), (78, 24.5), (83, 37), (70.5, 41), (66, 28)], 1.3, sm=False)
    for a, b in (((68.5, 26), (69.3, 29.6)), ((74, 24.6), (74.9, 28)), ((79, 29), (82.4, 28)), ((81, 34), (84.4, 33)), ((74, 38.6), (75, 42)), ((66.4, 34), (69.8, 33))): s.line([a, b], .9)
    s.line([(57, 15.5), (68, 42), (77, 65)], 1.1, a=.7)                                              # 拼缝
    for i in range(9): x = 82 + i * 2.1; s.line([(x, 38 + i * 1.6), (x + 3.4, 47 + i * 1.6)], .9, a=.62)   # 背光面排线
    for i in range(5): s.line([(16 + i * 2.4, 60 - i * 4.4), (20 + i * 2.2, 62 - i * 4.4)], .8, a=.5)
    s.line([A, (22, 44), (4, 70)], 1.1); s.line([(2, 66), (5.5, 73)], 2.2); s.line([D, (97, 28), (109, 47)], 1.1); s.line([(106.5, 44), (109.5, 51)], 2.2)   # 拉绳、地钉
    s.line([(37, 17), (36.6, 9.5)], 2.); s.line([(80, 10), (80.6, 4)], 1.8)
    for x, y in ((9, 76), (60, 79), (84, 70), (70, 77), (22, 76)):
        for q in (-2, 0, 2.2): s.line([(x + q * .5, y + 2), (x + q * 1.1, y - 3 - abs(q) * -.4)], 1., (84, 84, 48), .9)
    return s
def flame(f):
    s = Sheet(44, 48, 30 + f); R = np.random.default_rng(70 + f); j = lambda k=1.6: R.uniform(-k, k); L = [0, 1.8, -1.2, 2.4][f]
    for x, y, a, b in ((8, 39, 4.6, 3.2), (15.5, 43, 4.8, 3), (25, 43.6, 5, 3), (34, 41.4, 4.7, 3.2), (37.5, 36.4, 3.8, 2.8)): s.wash(s.oval(x, y, a, b), GREY, .95); s.line(s.oval(x, y, a, b) + [s.oval(x, y, a, b)[0]], 1.2)
    s.wash([(9, 36), (31, 40.5), (33, 37), (11, 32)], WOOD, .95); s.wash([(35, 34.5), (13, 40.5), (12, 37), (33, 31)], (98, 62, 36), .95)
    s.line([(9, 34), (32, 39)], 1.4); s.line([(35, 32), (13, 39)], 1.4)
    T = [(12, 35), (9.6 + j(), 25 + j()), (14.5 + j(), 19 + j()), (16 + j(), 11 + j()), (21.5 + L, 2.5 + j(2)), (25 + j(), 12 + j()), (30 + j(), 17 + j()), (33.5 + j(), 26 + j()), (31, 35), (22, 38)]
    s.wash(T, (200, 104, 52), .92, True); s.wash([(16, 35), (14.6 + j(1), 28), (19 + j(1), 20 + j()), (22 + L * .7, 12 + j()), (26 + j(1), 22 + j()), (28.6, 29), (27, 35), (21.5, 37)], (230, 170, 88), .94, True); s.wash([(19, 35), (18.6, 30), (22 + L * .4, 23 + j(1)), (25, 30), (24.6, 35)], (248, 226, 168), .96, True)
    s.line(T[:5], 1.3, (96, 44, 24), .9, tip=(.4, .5)); s.line(T[4:9], 1.3, (96, 44, 24), .9, tip=(.6, .3))
    return s
def bell():
    s = Sheet(20, 24, 9); P = [(10, 4.4), (6.6, 6.6), (5.6, 12), (3, 17.4), (10, 19), (17, 17.4), (14.4, 12), (13.4, 6.6)]
    s.wash(P, BRASS, .98); s.wash([(11.5, 5.4), (14, 9), (14.6, 13), (17, 17), (12, 18)], (142, 98, 38), .6); s.line([(3, 17.4), (5.8, 12), (6.6, 6.8), (10, 4.4), (13.4, 6.8), (14.2, 12), (17, 17.4)], 1.7, tip=(.9, .8)); s.line([(2.6, 17.4), (10, 19.2), (17.4, 17.4)], 1.9, tip=(.8, .8))
    s.blob(s.oval(10, 21.4, 1.9, 1.7)); s.line([(8.4, 3.2), (10, 1.6), (11.6, 3.2), (10, 4.6), (8.4, 3.2)], 1.1); s.line([(8, 9), (7.4, 13.6)], 1.2, (250, 226, 160), .9); return s
def rope():
    """带钩的绳子，挂在窗台上"""
    s = Sheet(26, 100, 12); X = lambda y: 13 + 1.8 * np.sin(y / 15) ; Y = np.linspace(17, 97, 30); P = [(X(y), y) for y in Y]
    s.line(P, 4.4, (206, 178, 122), 1, tip=(1, .8), dry=0); s.line([(x - 2.1, y) for x, y in P], 1.1, tip=(1, .8)); s.line([(x + 2.1, y) for x, y in P], 1.1, tip=(1, .8))
    for y in np.arange(19, 95, 4.6): s.line([(X(y) - 1.9, y + 1.6), (X(y) + 1.9, y - 1.4)], .9)
    for y in (42, 70): s.wash(s.oval(X(y), y, 4, 3), (206, 178, 122), 1); s.line(s.oval(X(y), y, 4, 3) + [s.oval(X(y), y, 4, 3)[0]], 1.2)
    s.line([(13.6, 17), (13.6, 6)], 2.7, tip=(1, 1)); s.line([(13.6, 6), (9, 2.6), (4, 5), (3.4, 10.5)], 2.6, tip=(1, .35)); s.line([(13.6, 6), (18, 2.6), (22.4, 5), (22.8, 10.5)], 2.6, tip=(1, .35)); s.line([(13.4, 6.4), (13, 12)], 2.); return s
def stake(): s = Sheet(10, 18, 15); s.line([(5, 1.6), (4.6, 15.6)], 2.8, tip=(.9, .5)); s.line([(5.4, 2.4), (5.2, 11)], .9, (150, 110, 70), .9); s.line([(1.4, 16), (8.6, 16.2)], 1.1, a=.7); return s
def foe(i): s = Sheet(22, 22, 50 + i); r = s.r; j = lambda: r.uniform(-.7, .7); P = [(11 + j(), 2.6), (19.6, 18.4 + j()), (11, 18.9 + j() * .5), (2.4, 18.6 + j())]; s.line([P[0], P[1], P[3], P[0]], 4., CREAM, 1, sm=False, tip=(1, 1), dry=0); s.wash(P, (176, 50, 32), .98); s.line([P[0], P[1]], 1.4, (112, 24, 14)); s.line([P[1], P[2], P[3]], 1.6, (112, 24, 14)); s.line([P[3], P[0]], 1.3, (112, 24, 14)); return s
def dead(i): s = Sheet(18, 18, 60 + i); s.line([(3, 3.4 - i * .6), (9, 9), (15, 15)], 2.7, RED, tip=(.7, .3)); s.line([(15, 3), (9.4, 8.6), (2.8, 14.6 + i * .5)], 2.7, RED, tip=(.7, .3)); return s

# ---- 圆牌和日志上的图标：40 格见方，一支笔画完 ----
def icon(n, c):
    s = Sheet(40, 40, 80 + len(n)); L = lambda P, w=2.8, **k: s.line(P, w, c, **k); O = lambda x, y, a, b, w=2.6, r=0: L(s.oval(x, y, a, b, r) + s.oval(x, y, a, b, r)[:2], w, tip=(.9, .8))
    if n == 'walkl': [s.blob(s.oval(x, y, 3, 3), c) for x, y in ((5.4, 34), (19, 26))]                    # 一串点子走过去，头上一个箭头
    if n == 'walkr': s.blob(s.oval(12.6, 31.4, 3, 3), c); L([(23.6, 21), (27.6, 10)], 3.8); L([(17.4, 13.6), (28.6, 4.6), (36, 17)], 4, sm=False, tip=(.8, .7))
    if n == 'camp': L([(20, 6), (13, 19), (4, 34)], 3); L([(20, 6), (27, 19), (36, 34)], 3); L([(3, 34), (20, 34.6), (37, 34)], 2.8); s.blob([(20, 17), (24, 26), (26.6, 33.6), (20, 33.8), (13.4, 33.6), (16, 26)], c); L([(20, 7), (22.6, 3.4)], 2.2); L([(20, 7), (17.4, 3.4)], 2.2)
    if n == 'hide': L([(4, 20), (12, 12), (20, 10), (28, 12), (36, 20)], 2.9); L([(4, 20), (12, 27.4), (20, 29.4), (28, 27.4), (36, 20)], 2.4); s.blob(s.oval(20, 19.6, 5, 5.2), c); L([(6, 35), (20, 20), (34, 5)], 3.6, tip=(.6, .4))
    if n == 'look':
        for x in (12, 28): O(x, 26.4, 7, 7.2, 2.7); L([(x - 6 if x < 20 else x + 6, 23), (x - 2.6 if x < 20 else x + 2.6, 9)], 2.8); L([(x - 3.4 if x < 20 else x + 3.4, 8.4), (x + 3 if x < 20 else x - 3, 8.4)], 3.4); L([(x + 3.4 if x < 20 else x - 3.4, 9), (x + 4.6 if x < 20 else x - 4.6, 19.6)], 2.2)
        L([(16.6, 15), (23.4, 15)], 3); L([(18.6, 25), (21.4, 25)], 3.2); s.lay(s.poly(curve(s.oval(9.4, 24, 1.5, 2.4, .5))), c, .7)
    if n == 'find': O(16.6, 16.2, 10.4, 10.4, 3.2); L([(24.6, 24.2), (35, 35)], 5.2, tip=(.6, .8)); L([(10.4, 16), (12, 11.4), (16, 9.8)], 1.8)
    if n == 'climb':
        for y in np.arange(15, 37, 4.2): L([(17.8, y + 1.8), (22.2, y - 1.2)], 2.8, tip=(.8, .8))
        L([(20, 16), (20, 8)], 2.8, tip=(1, 1)); L([(20, 8.6), (14, 3.4), (7.4, 6.6), (7, 13.6)], 3, tip=(1, .4)); L([(20, 8.6), (26, 3.4), (32.6, 6.6), (33, 13.6)], 3, tip=(1, .4))
    if n == 'fight':
        for m in (1, -1):
            q = lambda x, y: (20 + m * (x - 20), y); s.blob([q(4, 33), q(7.4, 36.6), q(12.6, 30.6), q(16, 26.6), q(13.4, 23.8), q(9, 27)], c); L([q(13.6, 26), q(24, 15.6)], 4.2, sm=False, tip=(1, 1)); L([q(23, 16.6), q(35.6, 4)], 2.4, sm=False, tip=(1, .9)); L([q(17.8, 24.4), q(20.6, 27)], 2.); L([q(32.8, 4.4), q(34.8, 6.8)], 1.7)
    if n == 'heal': O(14, 17, 9.6, 10.6, 2.8); O(14, 17, 3.4, 4, 2.2); L([(14, 6.4), (27, 7.4), (30, 16), (29.6, 26)], 2.8); L([(14, 27.8), (22, 28.6), (29, 26.8), (36, 31)], 2.8); L([(30, 15.6), (33.6, 22), (36, 31)], 2.4); L([(20.6, 15.6), (26.4, 15.6)], 2.6, tip=(.9, .9)); L([(23.5, 12.6), (23.5, 18.8)], 2.6, tip=(.9, .9))
    if n == 'deal':        # 一杆小秤
        L([(20, 5), (20, 33)], 3); L([(12, 34.6), (28, 34.6)], 3.4); L([(5, 11.6), (20, 8.4), (35, 10)], 3); s.blob(s.oval(20, 5.4, 2.6, 2.6), c)
        for x, y in ((7, 11), (33, 10)): L([(x, y), (x - 5, y + 12)], 1.7); L([(x, y), (x + 5, y + 12)], 1.7); s.blob([(x - 6.6, y + 12), (x + 6.6, y + 12), (x + 3.6, y + 16.6), (x - 3.6, y + 16.6)], c)
    return s
# ---- 三样携带的物资：一格一格的，用掉的只剩线 ----
def unit(n, on):
    s = Sheet(20, 26, 140 + len(n)); a, c, L = (.95, INK, 1.) if on else (.0, (112, 86, 60), .62); W = lambda P, q, k=.95, sm=False: on and s.wash(P, q, k, sm); l = lambda P, w=1.5, sm=True, **k: s.line(P, w if on else w * .72, c, .95 * L, sm=sm, **k)
    if n == 'can':
        B = [(3.6, 5), (16.4, 5), (16.4, 22), (10, 23.6), (3.6, 22)]; W(B, (176, 172, 156)); W([(3.6, 9), (10, 10.4), (16.4, 9), (16.4, 18), (10, 19.6), (3.6, 18)], (158, 74, 54)); on and s.wash([(5.4, 5), (7.4, 5), (7.4, 22.6), (5.4, 22.2)], (240, 226, 196), .5)
        T = s.oval(10, 5, 6.4, 2.2); W(T, (208, 204, 186)); l(T + T[:2], 1.3); l([(3.6, 5), (3.6, 22)], 1.5); l([(16.4, 5), (16.4, 22)], 1.5); l([(3.6, 22), (10, 23.8), (16.4, 22)], 1.5)
        if on: l([(3.8, 9), (10, 10.6), (16.2, 9)], .9); l([(3.8, 18), (10, 19.8), (16.2, 18)], .9)
    if n == 'shell':
        W([(5.6, 11), (14.4, 11), (14.4, 23), (5.6, 23)], BRASS); W([(6.4, 11), (6.8, 6), (10, 1.8), (13.2, 6), (13.6, 11)], (160, 98, 62)); on and s.wash([(7.2, 11), (8.8, 11), (8.8, 22.6), (7.2, 22.6)], (250, 226, 160), .6)
        l([(6.4, 11), (6.8, 6), (10, 1.6), (13.2, 6), (13.6, 11)], 1.4); l([(5.6, 11), (5.6, 23)], 1.5, False); l([(14.4, 11), (14.4, 23)], 1.5, False); l([(5.2, 11.2), (14.8, 11.2)], 1.2, False); l([(4.6, 23.4), (15.4, 23.4)], 2., False)
    if n == 'pack':
        P = [(3.4, 22.6), (2.6, 14), (5, 8), (10, 6.6), (15, 8), (17.4, 14), (16.6, 22.6), (10, 23.6)]; W(P, (138, 122, 76), .95, True); W([(3.4, 8.6), (10, 6.4), (16.6, 8.6), (16, 14.4), (10, 16), (4, 14.4)], (164, 148, 98), .95, True)
        l(P + P[:1], 1.5); l([(3.6, 12), (5.4, 15), (10, 16), (14.6, 15), (16.4, 12)], 1.2); l([(7, 7), (7.4, 3), (12.6, 3), (13, 7)], 1.4); l([(10, 15), (10, 18.6)], 1.8, False)
    return s
# ---- 挂签（头上的状态牌）、标题底下的一抹、技能布章 ----
def tag():
    """行李签：左头两个角剪掉，打个孔穿绳子；中间一截拉长用"""
    s = Sheet(100, 34, 170); s.grain *= .35; s.pool *= .4; r = s.r; j = lambda k=.35: r.uniform(-k, k)
    P = [(9, 2.6)] + [(x, 2.4 + j()) for x in range(14, 97, 7)] + [(97.4, 2.8), (97.8, 11 + j()), (97.2, 20 + j()), (97.6, 31)] + [(x, 31.4 + j()) for x in range(93, 12, -7)] + [(9, 31.2), (2.4, 24), (2.2, 10)]
    s.wash([(x + 1.6, y + 2) for x, y in P], (60, 40, 22), .3); s.wash(P, (234, 218, 180), 1)
    s.line(P + P[:1], 1.35, (92, 62, 38), .9, sm=False, tip=(.9, .9)); O = s.oval(8.4, 17, 3.5, 3.5); s.wash(O, (166, 92, 58), 1); s.line(O + O[:2], 1.1); s.wash(s.oval(8.4, 17, 1.6, 1.6), (40, 26, 16), 1); return s
def swash():
    """淡彩一抹，干笔的边"""
    s = Sheet(150, 16, 180); r = s.r
    for i in range(30): y = 2.4 + i * .39; a, b = r.uniform(0, 5) + abs(i - 15) * .16, 150 - r.uniform(0, 10) - abs(i - 15) * .3; s.line([(a, y + .4), (50, y + r.uniform(-.3, .3)), (100, y + r.uniform(-.3, .3)), (b, y)], 1.1, (190, 146, 92), .2, tip=(.4, .2), dry=.6)
    return s
def patch():
    """技能布章：军绿布，边上一圈针脚。九宫格，四边各 8"""
    s = Sheet(40, 30, 190); R4 = lambda x, y, w, h, q=2.2: [(x + q, y), (x + w - q, y), (x + w, y + q), (x + w, y + h - q), (x + w - q, y + h), (x + q, y + h), (x, y + h - q), (x, y + q)]
    s.wash([(x + 1, y + 1.5) for x, y in R4(1.4, 1.2, 36.8, 26.4)], (50, 34, 20), .34); s.wash(R4(1.4, 1.2, 36.8, 26.4), (104, 98, 62), 1)
    for i in range(34): s.line([(1.8 + i * 1.08, 1.8), (1.8 + i * 1.08, 27.2)], .34, (72, 68, 42), .3)
    for i in range(24): s.line([(1.8, 2 + i * 1.08), (37.8, 2 + i * 1.08)], .3, (142, 134, 92), .3)
    s.line(R4(1.4, 1.2, 36.8, 26.4) + R4(1.4, 1.2, 36.8, 26.4)[:1], 1.2, (54, 42, 26), .95, sm=False, tip=(.9, .9)); y = (222, 200, 144)
    for i in range(8): x = 4.6 + i * 4; [s.line([(x, q), (x + 2.4, q)], .95, y, .95, tip=(.9, .8)) for q in (4, 24.8)]
    for i in range(5): q = 5.6 + i * 4; [s.line([(x, q), (x, q + 2.3)], .95, y, .95, tip=(.9, .8)) for x in (4, 35.6)]
    return s
ICONS = ['walkl', 'walkr', 'camp', 'hide', 'look', 'find', 'climb', 'fight', 'heal', 'deal']
def main(out, only=''):
    os.makedirs(out, exist_ok=True); S = {'tent': tent, 'bell': bell, 'rope': rope, 'stake': stake, 'r_fight': lambda: icon('fight', RED)}
    S.update({f'fire{i}': lambda i=i: flame(i) for i in range(4)}); S.update({f'foe{i}': lambda i=i: foe(i) for i in range(3)}); S.update({f'dead{i}': lambda i=i: dead(i) for i in range(2)}); S.update({'k_' + n: lambda n=n: icon(n, INK) for n in ICONS})
    S.update({'tag': tag, 'swash': swash, 'patch': patch}); S.update({f'u_{n}{on}': lambda n=n, on=on: unit(n, on) for n in ('can', 'shell', 'pack') for on in (0, 1)})
    for n, f in S.items():
        if not only or n.startswith(tuple(only.split(','))): f().save(f'{out}/q_{n}.webp')      # 第二个参数只画名字这样开头的几张
if __name__ == '__main__': main(*sys.argv[1:3])
