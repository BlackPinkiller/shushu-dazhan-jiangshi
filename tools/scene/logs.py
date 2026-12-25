"""滚木：带皮的原木，箍着铁圈、钉着铁刺，滚一圈 12 格，两种。沿纵深躺着，出图是一张大图"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scrap import *
K = 2.4; LEN, RAD, N = 85., 13., 12; begin(); M = mats(); M['bark'] = mat('树皮', .95, 1., .22, .45, grime=.4, stretch=(1, .16, 1), fine=2.2, grain=0); M['cut'] = mat('断面', .85, .3, .2, .25, grime=.25)
bx = (-24, -20, 24 + LEN * AX, 20 + LEN * BY); W, H = round((bx[2] - bx[0]) * K), round((bx[3] - bx[1]) * K); out = np.zeros((2 * H, N * W, 4), np.float32)
for v in (0, 1):
    G = geos(); G['bark'] = Geo(); G['cut'] = Geo(); n, m = 40, 61; ys = np.linspace(0, LEN, m); th = np.arange(n) / n * 2 * math.pi; T, Y = np.meshgrid(th, ys, indexing='ij'); q = RAD * (1 + .035 * np.cos(2 * T + v) + .05 * fbm(np.cos(T) * 1.6 + v * 9, np.sin(T) * 1.6, Y * .03, v, 3)) + 1.1 * np.abs(fbm(np.cos(T) * 7, np.sin(T) * 7, Y * .05 + v * 5, 4, 3)); P = np.stack([np.cos(T) * q, Y, np.sin(T) * q], -1); i = (np.arange(n)[:, None] * m + np.arange(m - 1)).ravel(); j = ((np.arange(n)[:, None] + 1) % n * m + np.arange(m - 1)).ravel(); col = lin(['#6a5440', '#5c4a3a'][v]) * (1 + .35 * fbm(np.cos(T) * 5, np.sin(T) * 5, Y * .06, 8, 3))[..., None]; G['bark'].add(P.reshape(-1, 3), np.c_[i, i + 1, j + 1, j], np.clip(col.reshape(-1, 3), .01, 1))
    for y, s in ((-.3, 1), (LEN + .3, -1)):
        rr = np.linspace(0, 1, 15); A, B = np.meshgrid(np.arange(n + 1) / n * 2 * math.pi, rr, indexing='ij'); q0 = np.r_[q[:, 0 if s > 0 else -1], q[:1, 0 if s > 0 else -1]][:, None] * .985; V, F = grid(np.cos(A) * B * q0, np.full_like(A, y) + .3 * fbm(A * 4, B * 6, v), np.sin(A) * B * q0); d = B * RAD; ring = .82 + .2 * np.sin(d * 3.2 + .8 * fbm(A * 2, d * .2, v)); crk = np.abs(((A * 1.3 + v + .3 * fbm(A * 3, d * .3)) % 2.1) - 1) < .035 + .03 * B; c = lin('#a9875c') * ring[..., None] * np.where(B > .9, .55, 1)[..., None] * np.where(crk & (B > .12), .35, 1)[..., None]; G['cut'].add(V, F if s > 0 else F[:, ::-1], c.reshape(-1, 3))
    for y in (13, LEN / 2, LEN - 13):
        t = np.linspace(0, 2 * math.pi, 41); tb(G['iron'], np.c_[np.cos(t) * (RAD + 1.3), np.full(41, y), np.sin(t) * (RAD + 1.3)], 1.5, lin('#5b544c'), 8, cap=False)
    for k in range(17): a = k * 2.4 + v; y = 6 + (k * 23.7 + v * 11) % (LEN - 12); d = np.array([math.cos(a), R(-.15, .15), math.sin(a)]); o = np.array([math.cos(a) * RAD, y, math.sin(a) * RAD]); tb(G['iron'], [o - d * 2, o + d * 4, o + d * R(8, 10.5)], [1.5, 1.2, .12], lin('#77706a'), 6)
    for k in range(4): a = k * 1.7 + v * .8; y = 20 + k * 17; d = np.array([math.cos(a), .25, math.sin(a)]); o = np.array([math.cos(a) * RAD * .9, y, math.sin(a) * RAD * .9]); tb(G['bark'], [o, o + d * 5, o + d * 8], [3.4, 2.9, 2.6], lin('#5c4a3a'), 9)
    obs = [g.obj(f'{k}{v}', M[k]) for k, g in G.items() if g.n]; sky(.62, 2.6, (-.5, -.42, .76), .6)
    for f in range(N):
        for o in obs: o.rotation_euler = (0, f / N * 2 * math.pi, 0)       # 往右滚
        a = shoot('_log', bx, K, 40); out[v * H:(v + 1) * H, f * W:(f + 1) * W] = a[:H, :W]
    hide = [setattr(o, 'hide_render', True) for o in obs]
os.remove(os.path.join(OUT, '_log.npy')); save('logs', out); json.dump(dict(w=W, h=H, n=N, box=bx, len=LEN, r=RAD), open(os.path.join(OUT, 'logs.json'), 'w')); print('滚木', out.shape)
