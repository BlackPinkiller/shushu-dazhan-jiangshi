"""火沟：一条往纵深去的沟，两边翻起来的土，沟底倒了油、扔着木头破布"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scrap import *
import scrap as SC
K = float(os.environ.get('T', 0)) or 2.4; begin(); M = mats(); MS = SC.mats(); M['stone'] = mat('地', .93, .75, .12, .24, 0, grime=.28, stretch=(1, 1, 1), fine=1.7); M['oil'] = mat('油', .1, .12, .12, .2, grime=.1); g = SC.geos(); d = Geo(); oil = Geo(); wd = Geo(); sg = SC.geos()
D = 230.; xs = np.arange(-56, 56.1, 1.3); ys = np.arange(-8, D + 8.1, 1.6); X, Y = np.meshgrid(xs, ys, indexing='ij'); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
mid = 3.2 * fbm(Y * .02, 1.3, 0, 5); u = X - mid; end = ss(-4, 16, Y) * (1 - ss(D - 16, D + 4, Y)); wob = 1 + .32 * fbm(X * .05, Y * .05, 0, 6); a = np.abs(u) / (13.5 * wob)
Z = -13 * (1 - ss(.55, 1.1, a)) * end + 7.5 * np.exp(-((a - 1.5) / .42) ** 2) * (.55 + .45 * end) * (1 + .7 * fbm(X * .09, Y * .07, 0, 7)) + 1.1 * fbm(X * .16, Y * .16, 0, 8)
c0, c1, c2 = (lin(h)[None, None] for h in ('#6d604a', '#4d3f30', '#1d1815')); n = fbm(X * .12, Y * .12, 0, 9); k1 = np.clip(np.exp(-((a - 1.45) / .6) ** 2) + .3 * n, 0, 1)[..., None]; k2 = (1 - ss(.7, 1.12, a + .15 * n))[..., None] * end[..., None]
c = (c0 * (1 - k1) + c1 * k1) * (1 - k2) + c2 * k2; V, F = grid(X, Y, Z); d.add(V, F, np.clip((c * (1 + .25 * n[..., None])).reshape(-1, 3), .01, 1))
yo = np.arange(10, D - 9, 2.); t = np.linspace(-1, 1, 14); YO, TO = np.meshgrid(yo, t, indexing='ij'); mo = 3.2 * fbm(YO * .02, 1.3, 0, 5); V, F = grid(mo + TO * 12.5, YO, np.full_like(YO, -7.6) + .25 * fbm(YO * .2, TO * 3, 0, 4)); oil.add(V, F, lin('#0d0b0a'))
for i in range(64):                                                      # 沟里的木头、破板子
    y = R(12, D - 14); m = 3.2 * float(fbm(np.array([y * .02]), 1.3, 0, 5)[0]); az = R(-1.2, 1.2) + (0 if i % 3 else math.pi / 2); l = R(9, 21); v = np.array([math.sin(az) * .55, math.cos(az), 0]) * l / 2; o = np.array([m + R(-6, 6), y, -7 + R(0, 4)]); col = pick(['#3a2f26', '#4a3a2c', '#2b2420', '#5b4936'])
    plank(wd, o - v + (0, 0, R(-1, 2)), o + v + (0, 0, R(-1, 3)), R(1.8, 3.6), R(1.2, 2.2), col, (0, 0, 1), i, 3)
for i in range(13):                                                      # 沟沿撑土的短桩和板
    y = 12 + i * 17.2; m = 3.2 * float(fbm(np.array([y * .02]), 1.3, 0, 5)[0]); s = 1 if i % 2 else -1; x = m + s * 15.5; plank(wd, (x, y, -8), (x + s * R(1, 4), y + R(-2, 2), R(9, 15)), 2.6, 2.6, pick(['#6a563e', '#59482f', '#75624a']), (0, 1, 0), 90 + i, 3)
    if i % 3 != 1: plank(wd, (x - s, y - 9, R(1, 4)), (x - s, y + 11, R(1, 5)), 3.8, 1.3, pick(['#6a563e', '#59482f', '#75624a']), (0, 0, 1), 120 + i, 4)
for i in range(130):                                                     # 翻出来的土块石头
    y = R(-2, D + 2); m = 3.2 * float(fbm(np.array([y * .02]), 1.3, 0, 5)[0]); s = 1 if rng.random() < .5 else -1; r = R(1.2, 4.6) * R(.6, 1.1); V, F = stone((r * 1.4, r * 1.2, r), .7, 4, .16, i); d.add(V @ rot(0, 0, R(0, 6)).T + (m + s * R(15, 30), y, R(.5, 5)), F, pick(['#6d604a', '#57493a', '#7c705c']))
SC.drumcan(sg, (24, 52, 5), '#7a3b2c', lie=.5); SC.drumcan(sg, (-23, 158, 5), '#4a5f68'); SC.tire(sg['rub'], (3, 118, -4), 10, 7, rot(.5, .2, 0))
d.obj('土', M['stone']); oil.obj('油', M['oil']); wd.obj('木', M['wood']); SC.place(sg, '杂', MS); sky(.62, 2.6, (-.5, -.42, .76), .6)
bx = (-58, -14, 58 + D * AX, 26 + D * BY); shoot('trench', bx, K, 24 if os.environ.get('T') else 64); json.dump(dict(box=bx, d=D, ax=AX, by=BY), open(os.path.join(OUT, 'trench.json'), 'w'))
