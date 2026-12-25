"""火：一格一格的动图 → art/flame.webp + flame.json。python tools/paint/flame.py
先定火舌长多高、多宽，再让往上窜的噪声把它推歪、啃出豁口，噪声首尾相接，所以动图也接得上。
a 立着的一团（两个样子）、b 贴地的一片、c 身上烧着的一簇。芯是亮黄，外头橙，边和尖暗红，边收得干脆：缩到一两厘米高也看得出火舌，压得住后面的东西。
（试过拿二维流体真算：翻出来是蘑菇云，缩小了认不出是火。）"""
import json, pathlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
OUT = pathlib.Path(__file__).resolve().parents[2] / 'art'; N = 20

def lattice(seed, px, py): a = np.random.default_rng(seed).uniform(0, 2 * np.pi, (py, px)); return np.cos(a), np.sin(a)
def noise(x, y, seed, px=16, py=4):
    """两头接得上的噪声，-1～1：x 每 px、y 每 py 转回来"""
    gx, gy = lattice(seed, px, py); x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - x0, y - y0; s = lambda t: t * t * t * (t * (t * 6 - 15) + 10); o = 0
    for i in (0, 1):
        for j in (0, 1): a, b = (x0 + i) % px, (y0 + j) % py; o = o + (gx[b, a] * (fx - i) + gy[b, a] * (fy - j)) * (s(fx) if i else 1 - s(fx)) * (s(fy) if j else 1 - s(fy))
    return o * 1.55

def flame(w, h, t, tongues, seed, asp, sway=.3, bite=1.0, fx=2.6, fy=1.5, lift=0):
    """t 0～1 走一圈。tongues：每条火舌 [中心, 半宽, 多高, 晃动错开多少]"""
    yy, xx = np.mgrid[0:h, 0:w].astype(float); x = (xx + .5) / w; y = 1 - (yy + .5) / h; X = x * asp; y = y - lift * (.5 + .9 * noise(X * 1.7 + .4, y * 0 + .37, seed + 8)) if lift else y        # lift：底下高低不平
    # 往上窜：噪声往上走整整几圈。越高推得越歪
    n1 = noise(X * 1.3 + 3, y * 1.1 - t * 4, seed); n2 = noise(X * 3.2 + 7, y * 2.6 - t * 8, seed + 1, 16, 8); n5 = noise(X * 7 + 2, y * 5 - t * 16, seed + 5, 32, 16); dx = (n1 * sway + n2 * sway * .55 + n5 * sway * .2) * np.clip(y * 1.35, 0, 1)
    n3 = noise(X * fx + 1 + n1 * .5, y * fy - t * 4, seed + 2); n4 = noise(X * fx * 2.1 + 5, y * fy * 2 - t * 8, seed + 3, 16, 8); n6 = noise(X * fx * 4.3 + 9, y * fy * 4 - t * 16, seed + 4, 32, 16); er = .55 * n3 + .33 * n4 + .2 * n6
    T = np.zeros((h, w))
    for k, (c, r, H, p) in enumerate(tongues):
        hh = H * (1 + .2 * np.sin(2 * np.pi * (t + p)) + .1 * np.sin(2 * np.pi * (2 * t + p * 1.7))); v = np.clip(y / hh, 0, 1.2); u = (x + dx / asp * (.75 + .35 * np.sin(k * 2.1)) - c) / r
        wid = np.clip(1 - v, 0, 1) ** .7 * (.7 + .5 * np.exp(-((v - .24) / .2) ** 2)); q = 1 - np.abs(u) / np.maximum(wid, 1e-3); q = np.where(v < 1, np.clip(q, -1, 1), -1)
        T = np.maximum(T, q * (1.02 - .42 * v) + er * bite * (.42 + 1.0 * v) - .06)
    # 底下不是一刀齐：贴着地的一截发暗、有豁口
    b = np.clip(y / .1 - .3 - .9 * np.abs(noise(X * 3.1 + 4, y * 0 + t * 4, seed + 6)), 0, 1); return np.where(y < 0, 0, np.clip(T, 0, 1.3) * b)

ramp = [(0, (96, 8, 0)), (.14, (176, 26, 2)), (.30, (236, 74, 6)), (.50, (252, 122, 16)), (.74, (255, 182, 50)), (1, (255, 234, 158))]
def shade(T, lo=.10, edge=.13):
    t = np.clip((T - lo) / (1.02 - lo), 0, 1); P = np.array([p for p, _ in ramp]); C = np.array([c for _, c in ramp], float); rgb = np.stack([np.interp(t, P, C[:, i]) for i in range(3)], -1)
    a = np.clip((T - lo) / edge, 0, 1); a = a * a * (3 - 2 * a) * np.clip(.52 + .62 * t, 0, .93); return np.dstack([rgb, a * 255])

KIND = {  # 存多大、几条火舌
    'a0': dict(out=(96, 156), seed=3, tg=[(.50, .27, .92, 0), (.27, .15, .52, .4), (.74, .15, .62, .7)]),
    'a1': dict(out=(96, 156), seed=14, tg=[(.37, .20, .74, .2), (.62, .21, .95, .65), (.83, .10, .40, .1)]),
    'b': dict(out=(216, 84), seed=29, tg=[(.10 + .8 * i / 8, .085 + .02 * (i % 3), [.42, .7, .5, .88, .6, .95, .55, .74, .4][i], i * .37 % 1) for i in range(9)], sway=.24, lift=.3),
    'c': dict(out=(60, 96), seed=41, tg=[(.46, .27, .95, 0), (.70, .17, .60, .5)], sway=.26, bite=.9),
}
K = 2
def cells(k):
    q = KIND[k]; ow, oh = q['out']; o = []
    for i in range(N):
        c = shade(flame(ow * K, oh * K, i / N, q['tg'], q['seed'], ow / oh * 1.6, q.get('sway', .3), q.get('bite', 1), lift=q.get('lift', 0))); c[..., :3] *= c[..., 3:] / 255; p = c.reshape(oh, K, ow, K, 4).mean((1, 3)); p[..., :3] = np.clip(p[..., :3] * 255 / np.maximum(p[..., 3:], 1), 0, 255); o.append(p.astype(np.uint8))
    return o
def main():
    J, rows, y, W = {'n': N}, [], 0, 0
    with ProcessPoolExecutor(4) as ex: C = dict(zip(KIND, ex.map(cells, KIND)))
    for k, q in KIND.items():
        ow, oh = q['out']; per = min(N, 1960 // (ow + 2)); im = Image.new('RGBA', (per * (ow + 2), -(-N // per) * (oh + 2)))
        for i, c in enumerate(C[k]): im.paste(Image.fromarray(c, 'RGBA'), (i % per * (ow + 2), i // per * (oh + 2)))
        J[k] = dict(y=y, w=ow, h=oh, per=per); rows.append((im, y)); y += im.height; W = max(W, im.width)
    S = Image.new('RGBA', (W, y))
    for im, yy in rows: S.paste(im, (0, yy))
    S.save(OUT / 'flame.webp', quality=88, method=4); (OUT / 'flame.json').write_text(json.dumps(J)); print(S.size, round((OUT / 'flame.webp').stat().st_size / 1e3), 'KB')
if __name__ == '__main__': main()
