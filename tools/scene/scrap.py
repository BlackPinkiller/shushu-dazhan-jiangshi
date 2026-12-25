"""废土的零碎：混凝土板、集装箱、瓦楞铁、轮胎、汽车、麻袋、铁丝网、脚手架。g 里 conc 混凝土、paint 掉漆的铁皮、iron 型钢、wood、bag、rub 橡胶、glass、win 灯"""
from kit import *
R = lambda a, b: a + (b - a) * rng.random()
pick = lambda P, v=.1: lin(P[rng.integers(len(P))]) * R(1 - v, 1 + v)
CONC = ['#8f8d86', '#a09d94', '#7f7e79', '#979184', '#88857c']; PAINT = ['#7a3b2c', '#3d5a66', '#4f6448', '#8a7340', '#6b6a66', '#8b8578', '#5a3d38']; IRON = ['#4a4743', '#5a524a', '#3f3e3d', '#61503f']; WOOD = ['#8a7257', '#7a6248', '#6b543d', '#9a8468', '#75695a']; BAG = ['#a39271', '#978867', '#ab9b7c', '#8a7d60', '#8b8a6a']
KEYS = ('conc', 'paint', 'iron', 'wood', 'bag', 'rub', 'glass', 'win', 'cloth')
def geos(): return {k: Geo() for k in KEYS}
def mats(): return dict(conc=mat('混凝土', .93, .7, .10, .22, grime=.62, stretch=(1, 1, .16), crack=.9, fine=1.5), paint=mat('铁皮', .55, .3, .06, .28, grime=.45, metal=.25, rust=.85, stretch=(1, 1, .14)), iron=mat('型钢', .6, .3, .1, .3, grime=.4, metal=.4, rust=1.2), wood=mat('木', .88, .5, .1, .3, grime=.45, grain=.5), bag=mat('袋', .95, .8, .3, .2, grime=.5), rub=mat('橡胶', .8, .4, .2, .3, grime=.2), glass=mat('玻璃', .25, 0, .1, .3, grime=.6), win=mat('灯', emit=1.2, grime=0, var=.1, bump=0), cloth=mat('布', .95, .5, .15, .25, grime=.5))
def fr(u, v):
    """贴着一个面：u 横、v 竖、n 朝外"""
    u, v = np.asarray(u, float), np.asarray(v, float); u /= np.linalg.norm(u); v /= np.linalg.norm(v); return np.stack([u, v, np.cross(u, v)])
def corr(g, o, B, w, h, col, per=5.5, amp=1.5, a=0., dent=1., trap=True, al=0.):
    """瓦楞板：o 左下角，B = fr(u, v)"""
    n = max(4, int(w / per * 8)); s = np.linspace(0, w, n + 1); t = np.linspace(0, h, 9); S, T = np.meshgrid(s, t, indexing='ij'); q = np.sin(S / per * 2 * math.pi); q = np.clip(q * 2.2, -1, 1) if trap else q; sd = R(0, 99); Z = q * amp / 2 + fbm(S * .035 + sd, T * .05, sd) * dent * 1.6; V, F = grid(S, T, Z); g.add(np.asarray(o) + V @ B, F, col, al)
def slab(g, o, B, w, h, t, col, rd=.12, n=5, ro=.02, al=0.):
    V, F = stone((w, h, t), rd, n, ro, int(rng.integers(1e6))); g.add(np.asarray(o) + (V + (w / 2, h / 2, 0)) @ B, F, col, al)
def ibeam(g, a, b, s=5., col=None, up=(1, 0, 0)): c = pick(IRON) if col is None else col; a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; d /= np.linalg.norm(d); u = np.asarray(up, float); u = np.array([0, 0, 1.]) if abs(u @ d) > .95 else u; u = u - d * (u @ d); u /= np.linalg.norm(u); [plank(g, a + u * q * s * .45, b + u * q * s * .45, s, s * .18, c, u, 1, 4, rough=.01) for q in (-1, 1)]; plank(g, a, b, s * .2, s * .9, c * .85, u, 1, 4, rough=.01)
def tire(g, p, r=12., w=8., M=None, al=0.):
    t = np.linspace(0, 2 * math.pi, 25)[:-1]; prof = np.array([(.55, -.36), (.60, -.5), (.86, -.5), (.97, -.34), (1., -.12), (1., .12), (.97, .34), (.86, .5), (.60, .5), (.55, .36)]); T, J = np.meshgrid(t, np.arange(len(prof)), indexing='ij'); q = prof[J, 0] * r * np.where((np.abs(prof[J, 1]) < .35) & (prof[J, 0] > .9) & (np.round(T / .2618) % 2 == 0), .965, 1); V = np.stack([np.cos(T) * q, np.sin(T) * q, prof[J, 1] * w], -1).reshape(-1, 3); m = len(prof); i = (np.arange(24)[:, None] * m + np.arange(m - 1)).ravel(); F = np.c_[i, (i + m) % (24 * m), (i + m + 1) % (24 * m), i + 1]; V = V if M is None else V @ np.asarray(M).T; g.add(V + p, F, lin('#2b2a29') * R(.8, 1.5), al)
def bag(g, p, az=0, s=1., tilt=0): V, F = stone((10 * s, 18.5 * s, 7.8 * s), .95, 7, .05, int(rng.integers(1e6)), 1.4); V[:, 2] -= 1.1 * (1 - (V[:, 1] / 10) ** 2) * (V[:, 2] > 0); g.add(V @ rot(tilt, 0, az).T + p, F, pick(BAG), .06)
def container(G, p, L=126, W=50, H=54, col=None, az=0., door=True, al=0., open_=False):
    """长边沿 y"""
    c = pick(PAINT) if col is None else lin(col); t = {k: Geo() for k in KEYS}; X, Y = W / 2, L / 2
    corr(t['paint'], (X - .8, -Y + 2, 3), fr((0, 1, 0), (0, 0, 1)), L - 4, H - 6, c, 6.4, 2., al=al); corr(t['paint'], (-X + .8, Y - 2, 3), fr((0, -1, 0), (0, 0, 1)), L - 4, H - 6, c, 6.4, 2., al=al); corr(t['paint'], (-X + 2, -Y + 1.5, H - .8), fr((1, 0, 0), (0, 1, 0)), W - 4, L - 3, c * 1.04, 6.4, 1.2, al=al)
    for x in (-X, X):
        for y in (-Y, Y): plank(t['paint'], (x * .96, y * .985, 0), (x * .96, y * .985, H), 4, 4, c * .85, (1, 0, 0), 1, 4, .1, .01, al)
        for z in (2, H - 2): plank(t['paint'], (x * .96, -Y, z), (x * .96, Y, z), 4, 4, c * .85, (0, 0, 1), 1, 4, .1, .01, al)
    for y in (-Y, Y):
        for z in (2, H - 2): plank(t['paint'], (-X, y * .985, z), (X, y * .985, z), 4, 4, c * .85, (0, 0, 1), 1, 4, .1, .01, al)
    for q in (0, 1): slab(t['paint'], (-X + 3 + q * (X - 3), -Y + .6, 4), fr((1, 0, 0), (0, 0, 1)), X - 3.6, H - 8, 1.6, c * .96, al=al); [tb(t['iron'], [(-X + 3 + q * (X - 3) + e * (X - 3), -Y - 1.2, 5), (-X + 3 + q * (X - 3) + e * (X - 3), -Y - 1.2, H - 5)], .9, lin('#6f6b64'), 6) for e in (.3, .7)]
    M = rot(0, 0, az); [G[k].merge(v, M, p) for k, v in t.items() if v.n]
def car(G, p, az=0., col=None, sq=1., wheels=True, sc=1., al=0., van=False, M=None):
    """一辆车：长沿 x，84×36×30；sq 压扁到几成"""
    c = pick(PAINT) if col is None else lin(col); t = {k: Geo() for k in KEYS}; n = 56; xs = np.linspace(-42, 42, n); K = np.array
    lo = np.interp(xs, K([-42, -40, 40, 42]), K([9, 6, 6, 9])); hi = np.interp(xs, K([-42, -40, -24, -14, 18, 38, 42]), K([14, 19.5, 21, 21.5, 21.5, 19, 14] if not van else [14, 21, 22, 22, 22, 22, 18])); wd = np.interp(xs, K([-42, -38, -20, 20, 38, 42]), K([13, 16.4, 17.6, 17.6, 16.6, 14])); th = np.linspace(0, 2 * math.pi, 41)[:-1]; e = .32; cs, sn = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** e, np.sign(np.sin(th)) * np.abs(np.sin(th)) ** e
    Vb = np.stack([np.repeat(xs, 40).reshape(n, 40), wd[:, None] * cs, (lo + hi)[:, None] / 2 + (hi - lo)[:, None] / 2 * sn], -1); wx = (-26, 25); arch = np.zeros((n, 40)); [arch.__iadd__((np.hypot(Vb[..., 0] - w, Vb[..., 2] - 7) < 9.4) * (np.abs(cs) > .8)) for w in wx]; Vb[..., 1] *= 1 - .22 * (arch > 0); i = (np.arange(n - 1)[:, None] * 40 + np.arange(40)).ravel(); j = (np.arange(n - 1)[:, None] * 40 + (np.arange(40) + 1) % 40).ravel(); F = np.c_[i, j, j + 40, i + 40]
    dn = fbm(Vb[..., 0] * .09, Vb[..., 1] * .09, Vb[..., 2] * .12, int(rng.integers(999)), 3) * (1.5 + 5 * (1 - sq)); Vb[..., 1] += dn * np.sign(Vb[..., 1]) * .5; Vb[..., 2] += dn * .5; C = np.where(arch[..., None] > 0, lin('#171615'), c).reshape(-1, 3); t['paint'].add(Vb.reshape(-1, 3), F, C, al); [t['paint'].add(np.vstack([Vb[k], Vb[k].mean(0)]), np.c_[np.arange(40), (np.arange(40) + 1) % 40, np.full(40, 40), np.full(40, 40)][:, ::(1 if k else -1)], c * .8, al) for k in (0, n - 1)]
    m = 40; zs = np.linspace(0, 1, 11); a0, a1, b0, b1 = (-30, 16, -21, 6) if not van else (-40, 24, -39, 14); top = 13. * (1 if not van else 1.5); fw = 15.6; Q = []
    for z in zs: x0, x1 = a0 + (b0 - a0) * z, a1 + (b1 - a1) * z; w = fw - 3.2 * z; u = np.linspace(0, 1, m // 4 + 1)[:-1]; ring = np.vstack([np.c_[x0 + (x1 - x0) * u, np.full(10, -w)], np.c_[np.full(10, x1), -w + 2 * w * u], np.c_[x1 + (x0 - x1) * u, np.full(10, w)], np.c_[np.full(10, x0), w - 2 * w * u]]); Q.append(np.c_[ring, np.full(m, 20.5 + top * z)])
    Q = np.array(Q); sd = np.arange(m) // 10; pos = np.arange(m) % 10; glass = np.zeros((11, m), bool); glass[2:9] = ((sd % 2 == 0) & (pos != 0) & (pos != 5) & (pos != 9))[None] | ((sd % 2 == 1) & (pos > 0))[None]; Q[..., 2] += fbm(Q[..., 0] * .1, Q[..., 1] * .1, 3, 4, 2) * 3 * (1 - sq); CC = np.where(glass[..., None], lin('#12171a'), c).reshape(-1, 3); i = (np.arange(10)[:, None] * m + np.arange(m)).ravel(); j = (np.arange(10)[:, None] * m + (np.arange(m) + 1) % m).ravel(); t['paint'].add(Q.reshape(-1, 3), np.c_[i, j, j + m, i + m], CC, al)
    A, B = np.meshgrid(np.linspace(b0, b1, 9), np.linspace(-1, 1, 7), indexing='ij'); V, F = grid(A, B * (fw - 3.2), 20.5 + top + .8 * (1 - B ** 2)); t['paint'].add(V, F, c * 1.04, al)
    for s in (-1, 1): V, F = stone((1.6, 6, 3.4), .5, 3, 0); t['glass'].add(V + (42 * 1, s * 11, 16), F, lin('#b8b09a'), al); t['glass'].add(V + (-42, s * 12, 16), F, lin('#6e1f18'), al)
    for x in (-42.6, 42.6): V, F = stone((2.6, 31, 4), .5, 5, .02); t['iron'].add(V + (x, 0, 9), F, lin('#54514c'), al)
    if wheels:
        for x in wx:
            for s in (-1, 1):
                if rng.random() < .8: tire(t['rub'], (x, s * 14.6, 7), 7.6, 5.4, rot(math.pi / 2, 0, 0), al); V, F = tube([(x, s * 13, 7), (x, s * 17.4, 7)], 4, 10); t['iron'].add(V, F[0], lin('#77736c'), al); t['iron'].F.append(F[2] + t['iron'].n - len(V)); t['iron'].V.append(np.zeros((0, 3))); t['iron'].C.append(np.zeros((0, 4)))
    MM = (rot(0, 0, az) if M is None else M) @ np.diag([sc, sc, sc * sq]); [G[k].merge(v, MM, p) for k, v in t.items() if v.n]
def wire(g, a, b, r=7., turns=None, col='#8d8a84'):
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); d = (b - a) / L; u = np.cross(d, (0, 0, 1.)); u /= np.linalg.norm(u); v = np.cross(u, d); k = turns or L / 7.; s = np.linspace(0, 1, int(k * 14)); th = s * k * 2 * math.pi; rr = r * (1 + .12 * np.sin(s * 37)); P = a + d * (s[:, None] * L + (np.sin(th * .5) * 2)[:, None]) + u * (np.cos(th) * rr)[:, None] + v * (np.sin(th) * rr)[:, None]; tb(g, P, .34, lin(col), 4, cap=False); q = P[::5]; V, F = cube(1); [g.add(V * (1.5, .3, .3) @ rot(*rng.uniform(0, 3, 3)).T + p, F, lin('#a9a59c')) for p in q[::2]]
def pipe(g, a, b, r=1.5, col=None): tb(g, [a, b], r, pick(IRON) * 1.3 if col is None else lin(col), 8)
def drumcan(G, p, col='#6e3a2b', r=6.6, h=18, lie=None, al=0.):
    t = Geo(); z = np.array([0, .5, .5001, h * .33, h * .345, h * .36, h * .64, h * .655, h * .67, h - .6, h - .5, h]); rr = r * np.array([.95, 1, 1, 1, 1.07, 1, 1, 1.07, 1, 1, .97, .9]); tb(t, np.c_[np.zeros(12), np.zeros(12), z], rr, lin(col) * R(.85, 1.1), 24, a=al); G['paint'].merge(t, None if lie is None else rot(math.pi / 2, 0, lie), p)
def crate(G, p, s=(17, 12, 9), az=0, c='#6c6443'):
    M = rot(0, 0, az); L, W, H = s; g2 = Geo()
    for z in np.arange(H * .17, H, H / 3): [plank(g2, (-L / 2, q * W / 2, z), (L / 2, q * W / 2, z), H / 3 - .5, 1.2, lin(c) * R(.85, 1.15), (0, 1, 0), int(z), 3) for q in (-1, 1)]; [plank(g2, (q * L / 2, -W / 2, z), (q * L / 2, W / 2, z), H / 3 - .5, 1.2, lin(c) * R(.85, 1.15), (1, 0, 0), int(z), 3) for q in (-1, 1)]
    for y in np.arange(-W / 2 + 2, W / 2, 4.2): plank(g2, (-L / 2 - .6, y, H), (L / 2 + .6, y, H), 4, 1.2, lin(c) * R(.9, 1.2), (0, 0, 1), int(y), 3)
    G['wood'].merge(g2, M, p)
def place(g, tag, M): return [v.obj(f'{tag}_{k}', M[k], smooth=k not in ('win',)) for k, v in g.items() if v.n]
