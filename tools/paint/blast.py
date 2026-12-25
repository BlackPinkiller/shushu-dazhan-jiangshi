"""爆炸：一格一格的动图 → art/blast.webp + blast.json。python tools/paint/blast.py（要 numba，十几秒）
三样，各两个样子：
  smoke 翻滚的烟团（当东西画，吃场景的光）和 fire 烟缝里透出来的火（自己发光）：同一团气，拿三维噪声撑出疙瘩，从正面一层一层看进去；胀到头就凉，火先灭、烟后散
  plume 炸点掀起来的一柱土：中间一柱、两边十来股往外射，慢慢揉散、塌下来（土块另外一粒粒算，在 shots.js）
时间前密后疏：第 i 格是整个过程的 (i/(n-1))^1.8。"""
import json, pathlib
import numpy as np, numba as nb
from PIL import Image
OUT = pathlib.Path(__file__).resolve().parents[2] / 'art'; N, NF, PW = 22, 13, 1.8
rng = np.random.default_rng(7); G3 = rng.normal(size=(64, 64, 64, 3)); G3 = (G3 / np.linalg.norm(G3, axis=-1, keepdims=True)).astype(np.float32)

@nb.njit(fastmath=True)
def gn(V, x, y, z):        # 梯度噪声，约 -1～1
    xi, yi, zi = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); fx, fy, fz = x - xi, y - yi, z - zi; ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10); uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10); uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10); o = 0.
    for a in range(2):
        for b in range(2):
            for c in range(2): g = V[(xi + a) & 63, (yi + b) & 63, (zi + c) & 63]; o += (g[0] * (fx - a) + g[1] * (fy - b) + g[2] * (fz - c)) * (ux if a else 1 - ux) * (uy if b else 1 - uy) * (uz if c else 1 - uz)
    return o * 1.55
@nb.njit(fastmath=True)
def turn(x, y, z): return .36 * x + .48 * y - .8 * z, -.8 * x + .6 * y, .48 * x + .64 * y + .6 * z
@nb.njit(fastmath=True)
def bil(V, x, y, z, n):        # 菜花一样一疙瘩一疙瘩鼓着，疙瘩之间是缝
    o, a, s = 0., .6, 0.
    for i in range(n): o += a * (abs(gn(V, x, y, z)) * 2.7 - .8); s += a; a *= .5; x, y, z = turn(x * 2.07 + 5.1, y * 2.07 + 1.7, z * 2.07 + 9.2)
    return o / s
@nb.njit(fastmath=True)
def fbm(V, x, y, z, n):
    o, a, s = 0., .5, 0.
    for i in range(n): o += a * gn(V, x, y, z); s += a; a *= .5; x, y, z = turn(x * 2.03 + 3.3, y * 2.03 + 8.1, z * 2.03 + 1.9)
    return o / s
@nb.njit(fastmath=True)
def dens(V, x, y, z, R, cy, t, sd, n):
    px, py, pz = x / R, (y - cy) / R, z / R; r = np.sqrt(px * px + py * py * (1.0 if py > 0 else 1.7) + pz * pz)
    if r > 1.45: return -1.
    k = 1.9; w = .22 * gn(V, px * 1.3 + sd, py * 1.3 - t, pz * 1.3); b = bil(V, px * k + sd + w, py * k + sd * .7 - t * .9, pz * k + 3 + t * .5 + w, n); return .80 + .34 * b + .30 * gn(V, px * 1.1 + 9, py * 1.1 + sd, pz * 1.1) - r - max(0., t - .25) * (.42 + .85 * (.5 - .5 * b))
@nb.njit(parallel=True, fastmath=True)
def ball(V, W, t, sd):
    F = np.zeros((W, W, 4), np.float32); S = np.zeros((W, W, 4), np.float32); R = .30 + .50 * (1 - np.exp(-t * 9)) + .10 * t; cy = -.16 + .34 * t ** .8; Q = 56; dz = 2. * 1.0 / Q; lx, ly, lz = -.52, .72, -.46; cool = 2.9 * t ** .85; thin = 1 - max(0., (t - .45) / .55) ** 1.4
    for j in nb.prange(W):
        for i in range(W):
            x, y = (i + .5) / W * 2 - 1, 1 - (j + .5) / W * 2; tr, sr, sg, sb, er, eg, eb = 1., 0., 0., 0., 0., 0., 0.; z = -1. + dz * gn(V, i * .91, j * .83, sd) * .5
            for q in range(Q):
                z += dz
                if x * x + (y - cy) ** 2 + z * z > (1.45 * R) ** 2: continue
                d = dens(V, x, y, z, R, cy, t, sd, 5)
                if d <= 0: continue
                a = min(1., d * 3.6) * 11 * thin; sh = 0.
                for s in range(1, 5): e = dens(V, x + lx * s * .085, y + ly * s * .085, z + lz * s * .085, R, cy, t, sd, 3); sh += max(0., min(1., e * 4))
                li = .34 + .86 * np.exp(-sh * .60); T = d * 2.3 + 1.0 * gn(V, x / R * 3.1 + sd, y / R * 3.1 - t * 2, z / R * 3.1) + 1.02 - cool; T = max(0., min(1., T)); op = 1 - np.exp(-a * dz); w = tr * op
                n = .5 + .5 * gn(V, x * 5 + 2, y * 5, z * 5 + sd); sr += w * li * (.50 + .10 * n); sg += w * li * (.455 + .085 * n); sb += w * li * (.41 + .07 * n)
                if T > 0: g = T * T * (3 - 2 * T); er += w * min(1., g * 2.6); eg += w * min(1., g * g * 1.25 + g * .22); eb += w * g ** 4 * .8
                tr *= 1 - op
                if tr < .01: break
            al = 1 - tr
            if al > .003: S[j, i, 0], S[j, i, 1], S[j, i, 2], S[j, i, 3] = sr / al, sg / al, sb / al, al
            m = max(er, eg, eb)
            if m > .003: F[j, i, 0], F[j, i, 1], F[j, i, 2], F[j, i, 3] = er / m, eg / m, eb / m, min(1., m)
    return S, F

@nb.njit(parallel=True, fastmath=True)
def plume(V, W, H, t, sd):        # 三层叠着：每层拿角度上的噪声定哪股射得远，再顺着往外的方向拉出丝；越往后越让湍流揉散、往下塌
    O = np.zeros((H, W, 4), np.float32); A = (.16 + 1.30 * (1 - np.exp(-t * 7.5))) * (1 - .12 * max(0., t - .3)); soft = min(1., t * 2.6); fade = 1 - max(0., (t - .34) / .66) ** 1.15
    for j in nb.prange(H):
        for i in range(W):
            X, Y = ((i + .5) / W * 2 - 1) * 1.02, (H - 14 - j - .5) / W * 2; tr, cr, cg, cb = 1., 0., 0., 0.
            for l in range(4):
                q = sd + l * 7.7; m = (.05 + .24 * soft); x = X + m * fbm(V, X * 2.6 + q, Y * 2.6 - t * 1.6, q, 4) + (l - 1.5) * .03; y = Y + m * .8 * fbm(V, X * 2.6 + q + 20, Y * 2.6 - t * 1.6, q + 4, 4)
                if y < -.03: continue
                r = np.sqrt(x * x + y * y) + 1e-5; th = np.arctan2(x, y + .02 + .10 * t); e = abs(th)
                j1 = max(0., .5 + .75 * gn(V, th * 3.1 + q, q * 1.3, .5) + .42 * gn(V, th * 8.3 + q, q, 2.5)); mid = np.exp(-(th / .42) ** 2); L = A * (.20 + .50 * j1 ** 1.6 * (1.12 - .45 * e) + .62 * mid * (.62 + .5 * j1)) * (1. if e < 1.2 else max(0., 1 - (e - 1.2) * 3))
                if r > L * 1.05: continue
                u = r / (L + 1e-5); st = .5 + .8 * gn(V, th * 21 + q, r * 1.5 / (A + .2) - t * 2, q); st2 = .5 + .8 * gn(V, th * 55 / (1 + r) + q, r * 3 - t * 3, q + 3); f = fbm(V, x * 5 + q, y * 5 - t * 2, q, 4)
                d = min(1., (1 - u) * (5 - 2.6 * soft)) * (.55 + (.75 - .45 * soft) * st + (.45 - .3 * soft) * st2 + .55 * f * soft) - (1 - fade) * (.75 + .9 * f)
                if d <= 0: continue
                a = min(1., d * 1.15) * (.86 - .34 * soft * u); w = tr * a; li = (.62 + .16 * l) * (.86 - .34 * th / 1.3 + .55 * f + .3 * (st - .5)) * (.72 + .5 * u); c = min(1., .25 + .75 * soft * (.35 + .65 * u))
                cr += w * li * (92 + 66 * c); cg += w * li * (75 + 62 * c); cb += w * li * (55 + 54 * c); tr *= 1 - a
            al = 1 - tr
            if al > .004: O[j, i, 0], O[j, i, 1], O[j, i, 2], O[j, i, 3] = cr / al, cg / al, cb / al, al * 255
    return O

def shrink(a, K): h, w = a.shape[0] // K, a.shape[1] // K; a = a.astype(float); p = a.copy(); p[..., :3] *= a[..., 3:] / 255; p = p.reshape(h, K, w, K, 4).mean((1, 3)); p[..., :3] /= np.maximum(p[..., 3:] / 255, 1e-4); return np.clip(p, 0, 255).astype(np.uint8)
def main():
    B, K = 168, 2; rows, J, y, WW = [], {'n': N, 'nf': NF, 'pw': PW}, 0, 0
    def put(name, cells):
        nonlocal y, WW
        h, w = cells[0].shape[:2]; per = 2040 // (w + 2); im = Image.new('RGBA', (per * (w + 2), -(-len(cells) // per) * (h + 2)))
        for i, c in enumerate(cells): im.paste(Image.fromarray(c, 'RGBA'), (i % per * (w + 2), i // per * (h + 2)))
        J[name] = dict(y=y, w=w, h=h, per=per); rows.append((im, y)); y += im.height; WW = max(WW, im.width)
    for v, sd in enumerate((3.3, 21.7)):
        S, F = [], []
        for i in range(N): s, f = ball(G3, B * K, (i / (N - 1)) ** PW, sd); S.append(shrink(s * 255, K)); F.append(shrink(f * 255, K))
        put(f'smoke{v}', S); put(f'fire{v}', F[:NF])
    for v, sd in enumerate((5, 18)): put(f'plume{v}', [shrink(plume(G3, 168 * K, 200 * K, (i / (N - 1)) ** PW, sd), K) for i in range(N)])
    S = Image.new('RGBA', (WW, y))
    for im, yy in rows: S.paste(im, (0, yy))
    S.save(OUT / 'blast.webp', quality=82, method=4); (OUT / 'blast.json').write_text(json.dumps(J)); print(S.size, round((OUT / 'blast.webp').stat().st_size / 1e3), 'KB')
if __name__ == '__main__': main()
