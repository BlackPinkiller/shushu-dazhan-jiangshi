"""画鼠用的笔：把轮廓鼓成有体积的面，打光，再一根根铺毛。坐标用世界单位（站直约 108 高），y 往下，脚底 0。"""
import math
import numpy as np
from numba import njit
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

def spline(P, n=14, close=False):
    P = np.asarray(P, float); m = len(P); out = []
    for i in range(m if close else m - 1):
        g = (lambda k: P[k % m]) if close else (lambda k: P[min(max(k, 0), m - 1)])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for k in range(n):
            t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not close: out.append(P[-1])
    return np.array(out)

def tube(P, capa=True):
    """P: [x, y, r] 一串，出轮廓"""
    q = spline(P, 10); d = np.gradient(q[:, :2], axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; nrm = np.c_[-d[:, 1], d[:, 0]]; r = q[:, 2:3]
    L, R = q[:, :2] + nrm * r, q[:, :2] - nrm * r; a = np.linspace(0, math.pi, 9)[1:-1]
    e = [q[-1, :2] + q[-1, 2] * (nrm[-1] * math.cos(t) + d[-1] * math.sin(t)) for t in a]; s = [q[0, :2] - q[0, 2] * (nrm[0] * math.cos(t) + d[0] * math.sin(t)) for t in a] if capa else []
    return np.vstack([L, e, R[::-1], s]) if capa else np.vstack([L, e, R[::-1]])

NC = {}
class Canvas:
    def __init__(s, box, S=9., seed=1, C=3): # C=8：后五层是毛的明暗（底色、肚子、身上、背、嘴筒子各一层），毛色到游戏里再上
        s.x0, s.y0, s.x1, s.y1 = box; s.S = S; s.W = int((s.x1 - s.x0) * S); s.H = int((s.y1 - s.y0) * S); s.C = C; s.rgb = np.zeros((s.H, s.W, C), np.float32); s.a = np.zeros((s.H, s.W), np.float32)
        s.rng = np.random.default_rng(seed); yy, xx = np.mgrid[0:s.H, 0:s.W]; s.X = xx / S + s.x0; s.Y = yy / S + s.y0
    def crop(s, polys, pad=6.):
        """只在这一小块上画，小零件快很多"""
        P = np.vstack(polys); a, b = P.min(0) - pad, P.max(0) + pad; i0, j0 = max(0, int((a[0] - s.x0) * s.S)), max(0, int((a[1] - s.y0) * s.S)); i1, j1 = min(s.W, int((b[0] - s.x0) * s.S) + 1), min(s.H, int((b[1] - s.y0) * s.S) + 1); i0, j0 = min(i0, s.W - 8), min(j0, s.H - 8); i1, j1 = max(i1, i0 + 8), max(j1, j0 + 8); c = Canvas.__new__(Canvas); c.S, c.rng, c.C = s.S, s.rng, s.C
        c.x0, c.y0 = s.x0 + i0 / s.S, s.y0 + j0 / s.S; c.W, c.H = i1 - i0, j1 - j0; c.x1, c.y1 = c.x0 + c.W / s.S, c.y0 + c.H / s.S; c.rgb = s.rgb[j0:j0 + c.H, i0:i0 + c.W]; c.a = s.a[j0:j0 + c.H, i0:i0 + c.W]; c.X = s.X[j0:j0 + c.H, i0:i0 + c.W]; c.Y = s.Y[j0:j0 + c.H, i0:i0 + c.W]; return c
    def px(s, P): P = np.asarray(P, float); return np.c_[(P[:, 0] - s.x0) * s.S, (P[:, 1] - s.y0) * s.S]
    def mask(s, *polys, k=3, soft=0):
        im = Image.new('L', (s.W * k, s.H * k), 0); d = ImageDraw.Draw(im)
        for p in polys: d.polygon([tuple(q) for q in s.px(p) * k], fill=255)
        m = np.asarray(im.resize((s.W, s.H), Image.BOX), np.float32) / 255
        return nd.gaussian_filter(m, soft * s.S) if soft else m
    def noise(s, scale, seed=0):
        o = getattr(s, 'org', (0, 0)); k = (scale, seed, s.W, s.H, s.S)
        if k not in NC: NC[k] = s._noise(scale, seed)
        return np.roll(NC[k], (int(round(o[1] * s.S)), int(round(o[0] * s.S))), (0, 1))
    def _noise(s, scale, seed):
        r = np.random.default_rng(seed + 77); g = r.standard_normal((int(s.H / (scale * s.S)) + 4, int(s.W / (scale * s.S)) + 4)); z = nd.zoom(g, scale * s.S, order=1 if scale * s.S < 6 else 3)[:s.H, :s.W]; return (z / 1.0).astype(np.float32)
    def dome(s, m, extra=None):
        """轮廓吹鼓起来：-Δu = 4，u 开方；圆吹出来正好是半球"""
        f = max(2, int(round(s.S / 2.2))); h, w = s.H // f + 1, s.W // f + 1; mm = nd.zoom(m, 1 / f, order=1)[:h, :w]; I = mm > .5; ys, xs = np.nonzero(I); idx = -np.ones(I.shape, int); idx[ys, xs] = np.arange(len(ys)); n = len(ys); r = [np.arange(n)]; c = [np.arange(n)]; v = [np.full(n, 4.)]
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            yy, xx = np.clip(ys + dy, 0, I.shape[0] - 1), np.clip(xs + dx, 0, I.shape[1] - 1); j = idx[yy, xx]; k = j >= 0; r.append(np.arange(n)[k]); c.append(j[k]); v.append(np.full(k.sum(), -1.))
        u = spsolve(coo_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c))), (n, n)).tocsc(), np.full(n, 4. * (f / s.S) ** 2)); g = np.zeros(I.shape, np.float32); g[ys, xs] = np.sqrt(np.maximum(u, 0))
        z = nd.zoom(g, (s.H / g.shape[0], s.W / g.shape[1]), order=1)[:s.H, :s.W]; z = nd.gaussian_filter(z, s.S * .35)
        return z if extra is None else z + extra
    def blob(s, x, y, rx, ry, rot=0, p=2.):
        c, q = math.cos(rot), math.sin(rot); u = ((s.X - x) * c + (s.Y - y) * q) / rx; v = (-(s.X - x) * q + (s.Y - y) * c) / ry; return np.exp(-(u * u + v * v) ** (p / 2)).astype(np.float32)
    def normal(s, z, sig=.35):
        gx = nd.gaussian_filter(z, sig * s.S, order=(0, 1)) * s.S; gy = nd.gaussian_filter(z, sig * s.S, order=(1, 0)) * s.S; l = np.sqrt(gx * gx + gy * gy + 1); return -gx / l, -gy / l, 1 / l
    def light(s, N, key=1., amb=1., rim=1.):
        nx, ny, nz = N; k = np.array([.50, -.62, .60]); k /= np.linalg.norm(k); d = nx * k[0] + ny * k[1] + nz * k[2]; w = np.clip((d + .22) / 1.22, 0, 1) ** 1.25; up = .5 - .5 * ny; r = np.clip(-nx * .85 - ny * .4, 0, 1) ** 3 * (1 - nz) ** 1.2
        L = w[..., None] * np.array([.80, .755, .66]) * key + (up[..., None] * np.array([.30, .32, .40]) + (1 - up[..., None]) * np.array([.25, .20, .19])) * amb + r[..., None] * np.array([.40, .50, .70]) * rim; return L.astype(np.float32)
    def pad(s, col, v=0.): # 三色的东西画到八层的画布上：不是毛，后五层是 0
        return col if col.shape[-1] == s.C else np.concatenate([col, np.full(col.shape[:-1] + (s.C - 3,), v, np.float32)], -1)
    def ones(s): return np.ones((s.H, s.W, 3), np.float32)
    def lum(s, L): return L if s.C == 3 else np.concatenate([L, np.repeat((L @ np.array([.3, .59, .11], np.float32))[..., None], s.C - 3, -1)], -1)
    def over(s, col, m):
        col = s.pad(np.asarray(col, np.float32)); m = np.clip(m, 0, 1); a2 = m + s.a * (1 - m); k = (m / np.maximum(a2, 1e-6))[..., None]; s.rgb[:] = s.rgb * (1 - k) + col * k; s.a[:] = a2
    def under(s, m, dx=0, dy=0, blur=1., k=.4, tint=(.42, .36, .46)):
        """后面的东西上落一圈影子：两块叠着的地方分得开，又没有描边"""
        q = nd.shift(nd.gaussian_filter(m, blur * s.S), (dy * s.S, dx * s.S), order=1) * k; s.rgb *= 1 - q[..., None] * (1 - s.pad(np.array(tint, np.float32), .395))
    def fur(s, m, lit, flow, ln, order, n=9000, wid=.16, jit=.16, clump=3., lift=.0, N=None, al=.8, seed=0, vary=.07, amp=.22, curl=.0, tip=1.05):
        """m 哪里长毛，lit 打过光的底色，flow 每点的毛向 (fx, fy)，ln 毛长（单位），order 从哪头先铺"""
        if not (m > .35).any(): return      # 没地方长毛
        k = min(1., s.S / 6.); n = int(n * k ** 1.35); wid = wid / k ** .7; o = getattr(s, 'org', (0, 0)); cnt = max(1, int((m > .35).sum())); M = int(n * s.W * s.H / cnt); G = lambda j: np.random.default_rng((seed + 5, j)); y, x = (G(0).random(M) * s.H + o[1] * s.S) % s.H, (G(1).random(M) * s.W + o[0] * s.S) % s.W; yi, xi = np.minimum(y.astype(int), s.H - 1), np.minimum(x.astype(int), s.W - 1); g = m[yi, xi] > .35
        nr = lambda j, sd: (G(j).normal(0, 1, M) * sd)[g][i]; i = slice(None); od = order[yi, xi][g] + nr(2, .8); i = np.argsort(od, kind='stable'); y, x, yi, xi = y[g][i], x[g][i], yi[g][i], xi[g][i]; n = len(y)
        c1, c2, c3 = s.noise(clump, seed), s.noise(clump * .45, seed + 9), s.noise(clump * .8, seed + 21); a = np.arctan2(flow[1][yi, xi], flow[0][yi, xi]) + c1[yi, xi] * amp + nr(3, jit); l = (ln[yi, xi] if hasattr(ln, 'shape') else ln) * s.S * np.clip(1 + nr(4, .22) + c3[yi, xi] * .18, .35, 1.8)
        v = 1 + nr(5, vary) + c2[yi, xi] * vary * .8; col = s.pad(lit[yi, xi]) * v[:, None]; _hairs(s.rgb, s.a, x.astype(np.float32), y.astype(np.float32), a.astype(np.float32), l.astype(np.float32), np.float32(wid * s.S) * np.clip(1 + nr(6, .25), .5, 1.7).astype(np.float32), (nr(7, .35) + curl).astype(np.float32), col.astype(np.float32), np.full(n, al, np.float32), np.float32(tip))
    def strands(s, L, col, w0, w1=.03, al=.9):
        for P in L:
            q = s.px(spline(P, 24)); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k = np.arange(0, d[-1], .5); xs, ys = np.interp(k, d, q[:, 0]), np.interp(k, d, q[:, 1]); t = k / d[-1]; _dots(s.rgb, s.a, xs, ys, (w0 + (w1 - w0) * t) * s.S, s.pad(np.asarray(col, np.float32)), (al * (1 - .55 * t)).astype(np.float32))
    def image(s, bg=None):
        c = s.rgb[..., :3]; c = np.where(c > .82, .82 + .18 * np.tanh((c - .82) / .18), c); c = np.clip(c, 0, 1); a = np.clip(s.a, 0, 1)
        if bg is None: return Image.fromarray((np.dstack([c, a]) * 255 + .5).astype(np.uint8), 'RGBA')
        return c * a[..., None] + np.asarray(bg, np.float32) * (1 - a[..., None])

@njit(cache=True)
def _splat(rgb, a, x, y, r, c, f, al):
    H, W = a.shape; R = r + .6
    for j in range(max(0, int(y - R)), min(H, int(y + R) + 2)):
        for i in range(max(0, int(x - R)), min(W, int(x + R) + 2)):
            d = math.sqrt((i + .5 - x) ** 2 + (j + .5 - y) ** 2); q = r + .5 - d
            if q <= 0: continue
            m = al * (q if q < 1 else 1.) * (1. if r > .5 else r * 2); o = a[j, i]; n = m + o * (1 - m); k = m / n if n > 1e-6 else 0.
            for q_ in range(rgb.shape[2]): rgb[j, i, q_] += (c[q_] * f - rgb[j, i, q_]) * k
            a[j, i] = n
@njit(cache=True)
def _hairs(rgb, a, X, Y, A, L, Wd, K, C, AL, tip):
    for h in range(len(X)):
        n = max(3, int(L[h] / .8)); st = L[h] / n; x, y, an = X[h], Y[h], A[h]
        for i in range(n):
            t = i / n; w = Wd[h] * (1 - t) ** .75 * min(1., .45 + t * 4); f = 1 + (tip - 1) * t; al = AL[h] * min(1., st / max(.6, 1.2 * w) + .25) * min(1., t * 5 + .25)
            _splat(rgb, a, x, y, w, C[h], f, al); an += K[h] / n; x += math.cos(an) * st; y += math.sin(an) * st
@njit(cache=True)
def _dots(rgb, a, X, Y, R, c, AL):
    for i in range(len(X)): _splat(rgb, a, X[i], Y[i], max(.12, R[i]), c, 1., AL[i] * min(1., .5 / max(.35, R[i])))

def field(cv, pts, p=3.):
    """几个点上写好毛往哪倒，中间插出来"""
    fx = np.zeros((cv.H, cv.W), np.float32); fy = fx.copy(); w = fx.copy() + 1e-9
    for x, y, a in pts: k = 1 / (((cv.X - x) ** 2 + (cv.Y - y) ** 2) ** (p / 2) + 1); fx += k * math.cos(a); fy += k * math.sin(a); w += k
    l = np.hypot(fx, fy) + 1e-6; return fx / l, fy / l
