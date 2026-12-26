"""后院的底图和菜地：底图里没有田，整片都是草；每块地、稻草人、推车单独抠出来，开一块画一块（12-26 设计稿：菜地一级一级开；12-27 她说“刚开始应该是0级田地, 就是没有田”）。
项目目录里：python -X utf8 tools/scene/plots.py → art/scene/yard*.webp（草地，自己从 art/raw 重切，不用先跑 compile.py camp yard）、
yard_g.webp（田，_n 起伏，_s 光影，_m 换季遮罩）、yard_g.json（p 十四块地，crow 稻草人，cart 推车，x 木框落在草上的影子）"""
import json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D, K = 'art/scene/', 2                                                 # 底图一个单位几个像素
C = dict(__file__='tools/scene/compile.py', __name__='c'); src = open('tools/scene/compile.py', encoding='utf8').read().split('\nimport sys\nif sys.argv')[0]; exec(compile(src, 'tools/scene/compile.py', 'exec'), C)
got = {}; put, puts = C['put'], C['puts']; C['put'] = lambda n, c, a=None, q=88: (got.__setitem__(n, (c, a, q)), put(n, c, a, q)); C['puts'] = lambda n, d: got.__setitem__(n, d); C['town']('yard'); C['shade']('yard')
P = [(-1192, -126), (-1088, -126), (-1192, -194), (-1088, -194), (-1192, -262), (-1088, -262), (-1192, -330), (-1088, -330), (-1296, -126), (-1400, -126), (-1296, -194), (-1400, -194), (-1296, -262), (-1400, -262)]
Y = np.clip(got['yard'][0], 0, 1).astype(np.float32); H0, W0 = Y.shape[:2]; px = lambda u, v: ((u + .391 * v + 2100) * K, (380 - .826 * v) * K)
CROW = [(1302, 1003), (1304, 993), (1313, 985), (1322, 979), (1334, 974), (1345, 973), (1357, 976), (1364, 983), (1366, 992), (1363, 1001), (1354, 1011), (1347, 1019), (1350, 1025), (1388, 1031), (1387, 1041), (1383, 1055), (1358, 1052), (1360, 1062), (1365, 1091), (1350, 1101), (1342, 1098), (1335, 1100), (1325, 1097), (1315, 1099), (1304, 1096), (1302, 1090), (1307, 1062), (1310, 1051), (1279, 1055), (1282, 1040), (1285, 1030), (1312, 1025), (1317, 1023), (1306, 1015)]
CART = [(1948, 934), (1989, 938), (1991, 935), (1987, 928), (1988, 918), (1996, 910), (2001, 898), (2026, 897), (2030, 894), (2035, 899), (2042, 895), (2046, 899), (2050, 893), (2057, 891), (2064, 893), (2068, 898), (2081, 900), (2074, 910), (2068, 925), (2070, 930), (2080, 928), (2091, 932), (2095, 941), (2092, 953), (2083, 960), (2072, 959), (2066, 953), (2064, 946), (2052, 949), (2023, 950), (2002, 948), (1993, 944), (1948, 939)]
LAMP = [(1627, 1231), (1637, 1231), (1655, 1236), (1652, 1254), (1637, 1254), (1636, 1387), (1627, 1387)]
def mask(*L, r=0): # 几个多边形盖住的地方，边上化开 r
    M = Image.new('L', (W0 * 2, H0 * 2), 0); d = ImageDraw.Draw(M); [d.polygon([(x * 2, y * 2) for x, y in q], fill=255) for q in L]; a = np.asarray(M.resize((W0, H0), Image.BOX)).astype(np.float32) / 255; return nd.gaussian_filter(a, r) if r else a
quad = lambda q, a: [px(q[0] + s, q[1] + t) for s, t in a]
lamp = mask(LAMP); grow = lambda m, n: nd.binary_dilation(m > .01, iterations=n)
m = grow(mask(*[quad(q, [(-55, -39), (55, -39), (55, 47), (-55, 47)]) for q in P]), 1) | grow(mask(CROW, CART), 5) | grow(mask([(1836, 880), (1858, 880), (1858, 912), (1836, 912)], [(2030, 945), (2108, 945), (2104, 985), (2020, 1042), (1988, 1042)]), 1)
# 木框右边那道影子、推车的影子也得跟着没
ms = m | grow(mask(*[quad(q, [(50, -45), (92, -45), (92, 45), (50, 45)]) for q in P if q[0] == -1088]), 3) | grow(mask([(2040, 920), (2130, 920), (2130, 975), (2040, 975)]), 2); ms &= mask([(1992, 1050), (2088, 1040), (2094, 1115), (1992, 1118)]) < .01
ys, xs = np.nonzero(ms); x0, y0, x1, y1 = (int(xs.min()) - 90) // 2 * 2, (int(ys.min()) - 60) // 2 * 2, (int(xs.max()) + 90) // 2 * 2, (int(ys.max()) + 90) // 2 * 2; W, H = x1 - x0, y1 - y0
N_ = nd.gaussian_filter(np.random.default_rng(3).normal(0, 1, (H, W)), 26); N_ = np.clip(N_ / N_.std() * .9 + .5, 0, 1)


def grass(I, m, k=1):
    """左边一整片草地搬过来当细处，明暗按周围的来，接缝看不出。k 这张图比底图小几倍"""
    I = np.asarray(I, np.float32); bl = lambda a, q: np.dstack([nd.gaussian_filter(a[..., i], q / k) for i in range(a.shape[2])]); a, b, c, d = x0 // k, y0 // k, x1 // k, y1 // k; w, h = c - a, d - b
    L = I[:, 2:min(a + 24 // k, 2 + w)]; L = np.concatenate([L, L[:, ::-1], L], 1)[:, :w]; t, t2 = L[b + 116 // k:d + 116 // k], L[b + 116 // k:d + 116 // k, ::-1]; n = N_[::k, ::k][:h, :w, None]; t = t * n + t2 * (1 - n); hi = t - bl(t, 34)
    c_ = I[b:d, a:c]; mk = np.asarray(Image.fromarray(((m | (lamp > .01)) * 255).astype(np.uint8)).resize((W0 // k, H0 // k), Image.BOX))[b:d, a:c] > 8; ok = (~nd.binary_dilation(mk, iterations=max(1, 7 // k))).astype(np.float32)[..., None]
    lw = lambda q: (bl(c_ * ok, q) + 1e-4 * c_.mean((0, 1))) / (bl(ok, q) + 1e-4); e = np.clip(bl(ok, 40) * 3, 0, 1); G = np.clip(lw(40) * e + lw(120) * (1 - e) + hi, 0, 1)
    al = nd.gaussian_filter(np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W0 // k, H0 // k), Image.BOX)).astype(np.float32) / 255, 2.4 / k)[..., None] * (1 - np.asarray(Image.fromarray((np.clip(lamp, 0, 1) * 255).astype(np.uint8)).resize((W0 // k, H0 // k), Image.BOX)).astype(np.float32)[..., None] / 255)
    o = I.copy(); o[b:d, a:c] = o[b:d, a:c] * (1 - al[b:d, a:c]) + G * al[b:d, a:c]; return o


AL = np.clip(got['yard'][1], 0, 1).astype(np.float32); top = 392
def left(I, al, k=1):
    """左边地到头了，宽屏和手机上会露出后面的天：从下面挪一片草地垫过来。草地是斜着平拍的，往哪挪都对得上"""
    I = np.asarray(I, np.float32); h, w = 700 // k, 520 // k; y = top // k; a = al[y:y + h, :w]; g = I[y + 690 // k:y + 690 // k + h, 460 // k:460 // k + w]; g = g[:h]; h = g.shape[0]; a = a[:h]
    b = nd.gaussian_filter(np.where(np.arange(h)[:, None] * k + top > 660, nd.minimum_filter(a, 5), a), 5 / k); f = np.clip((b - .5) * 2, 0, 1); q = np.where(np.arange(h)[:, None] * k + top > 660, np.minimum(a, f), a)[..., None]
    r = I[y + 300 // k:y + 600 // k, 240 // k:480 // k].mean((0, 1)) / np.maximum(g.mean((0, 1)), 1e-3); g = np.clip(g * np.clip(r, .85, 1.15), 0, 1); o = I.copy(); o[y:y + h, :w] = o[y:y + h, :w] * q + g * (1 - q); return o
half_ = lambda a, k: np.asarray(Image.fromarray(a).resize((W0 // k, H0 // k), Image.BOX)); al2 = half_(AL, 2)
got['yard'] = (got['yard'][0], np.pad(np.ones((H0 - top, 520), np.float32), ((top, 0), (0, W0 - 520))).clip(AL), got['yard'][2]); Y = left(Y, AL)
Yn, Ys, Ym = left(got['yard_n'][0], al2, 2), left(got['yard_s'], al2, 2), left(got['yard_m'][0], al2, 2); k2 = W0 // Yn.shape[1]; assert Ys.shape[1] == Yn.shape[1] == Ym.shape[1], (Yn.shape, Ys.shape, Ym.shape)
put('yard', grass(Y, m), got['yard'][1], got['yard'][2]); put('yard_n', grass(Yn, m, k2), got['yard_n'][1], got['yard_n'][2]); puts('yard_s', grass(Ys, ms, k2)); put('yard_m', grass(Ym, m, k2), None, got['yard_m'][2])
# ---- 田：一块一块，木框也带着。x 木框落在草上的那圈影子，十四块一个样
up = lambda I: np.asarray(np.dstack([np.asarray(Image.fromarray(I[..., i].astype(np.float32)).resize((W0, H0), Image.BILINEAR)) for i in range(I.shape[2])])); Yn, Ys, Ym = up(np.asarray(Yn)), up(np.asarray(Ys)), up(np.asarray(Ym)); T = []
def cut(a, n, *c): ys, xs = np.nonzero(a > .004); b = (int(xs.min()) // 2 * 2 - 2, int(ys.min()) // 2 * 2 - 2, (int(xs.max()) + 4) // 2 * 2, (int(ys.max()) + 4) // 2 * 2); s = np.s_[b[1]:b[3], b[0]:b[2]]; T.append((n, b, np.dstack([Y[s], a[s]]), Yn[s], Ys[s] * a[s][..., None], Ym[s])); return b
for q in P: B0 = cut(mask(quad(q, [(-51, -32), (51, -32), (51, 41), (-51, 41)]), r=.9) * (1 - lamp), 'p')
cut(mask(CROW, r=.7), 'crow'); cut(mask(CART, r=.7), 'cart')
f = mask(quad(P[-1], [(-51, -32), (51, -32), (51, 41), (-51, 41)])); sh = np.maximum(nd.gaussian_filter(np.roll(f, (3, 15), (0, 1)), 4) * .85, 0); ao = np.clip(nd.gaussian_filter(f, 7) * 1.1, 0, 1) * .8; a = np.clip(nd.gaussian_filter(f, 8) * 8, 0, 1); ys, xs = np.nonzero(a > .02); b = (int(xs.min()) // 2 * 2, int(ys.min()) // 2 * 2, int(xs.max()) // 2 * 2 + 2, int(ys.max()) // 2 * 2 + 2); s = np.s_[b[1]:b[3], b[0]:b[2]]; z = np.zeros((b[3] - b[1], b[2] - b[0], 3), np.float32); T.append(('x', b, np.dstack([z, z[..., 0]]), z + .5, np.dstack([sh[s], ao[s]]), z))
CW, x, y, r, at = 1200, 0, 0, 0, []
for t in T:
    w, h = t[1][2] - t[1][0], t[1][3] - t[1][1]
    if x + w > CW: x = 0; y += r + 4; r = 0
    at.append((x, y)); x += w + 4; r = max(r, h)
S = (y + r + 1) // 2 * 2; A = [np.zeros((S, CW, c), np.float32) for c in (4, 3, 2, 3)]; A[1][:] = (.5, .5, 1); J = dict(p=[])
for t, (x, y) in zip(T, at):
    a, b, c, d = t[1]
    for o, i in zip(A, t[2:]): o[y:y + d - b, x:x + c - a] = i
    q = dict(uv=[x / CW, y / S, (x + c - a) / CW, (y + d - b) / S], b=[a / K - 2100 - 146, 800 - d / K, c / K - 2100 - 146, 800 - b / K]); J['p'].append(q) if t[0] == 'p' else J.__setitem__(t[0], q)
o = [u - v for u, v in zip(J['x']['b'], J['p'][-1]['b'])]; J['x'] = dict(uv=J['x']['uv'], d=o)
half = lambda I: np.dstack([np.asarray(Image.fromarray(I[..., i]).resize((CW // 2, S // 2), Image.BOX)) for i in range(I.shape[2])])
put('yard_g', A[0][..., :3], A[0][..., 3], 88); put('yard_g_n', half(A[1]), None, 82); puts('yard_g_s', half(A[2])); put('yard_g_m', half(A[3]), None, 80); json.dump(J, open(D + 'yard_g.json', 'w'), separators=(',', ':'))
