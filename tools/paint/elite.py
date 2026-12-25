"""高级丧尸：python elite.py sheet 出 art/elite.webp、elite.json（游戏里用的：五种人形的整套动作、尸球、巨尸拆开的身子）；python elite.py 出图夹 [名字,…] 出单张大图。笔法、朝向跟 zomb.py 一样（画的时候朝右，存的时候翻成朝左）。每只存一张透明 png，一单位 8 像素，脚底在画布下沿往上 6 单位。"""
import sys, os, math, time, json
from multiprocessing import Pool
import zomb as Z
from zomb import *
from arms import G, rect
import death as D
KE = 8
RUST = ((.42, .30, .22), .3, 9, (.55, .40, .28), 1.2, 0)
def fin(cv): return Image.fromarray(down(cv, cv.W // UP, cv.H // UP), 'RGBA')
def cvs(w, h, up=6): return Canvas((-w / 2, -(h - up), w / 2, up), KE * UP, 3)
def drool(cv, P, col, w=.35): cv.strands(P, col, w, w * .4, .95)
def armor(): # 身前绑一扇车门，肩上路牌，头上铁锅；打正面只听见响
    cv = cvs(56, 56); g = G(cv, (0, 0)); v = dict(V[4], top='#3f4238', bot='#33353a', hair=None); B = dict(BODY, leg=(2.7, 2.1, 1.6), arm=(1.9, 1.6, 1.2), tor=(3.5, 3.6, 4.4, 3.7))
    p = dict(lean=.2, hy=16.2, hd=.1, jaw=.5, lg=[(.42, .12), (-.4, -.72)], ar=[(1.15, 1.75), (.9, 1.5)]); draw(cv, v, p, B, 410)
    for x, y, a, w, h, c in ((4.4, -6.2, -.18, 4.6, 7.4, 'dark'), (-1.2, -8.6, .35, 4.2, 6.2, RUST)): h_ = g.sub(x, y, a); h_.plate(rect(-w / 2, -h / 2, w / 2, h / 2), c, bev=.7, round=.8, wear=1.4, seed=int(x * 9) + 40); h_.dots([(-w * .3, -h * .36), (w * .3, h * .36)], .35)
    d = g.sub(8.6, -23.4, .16); d.plate([(-5.2, -4.6), (-3.4, -11.2), (4.6, -11.6), (5.4, -4.2), (5.6, 9.2), (3.6, 11), (-4.4, 10.6), (-5.6, 8.4)], ((.30, .39, .42), .22, 12, (.52, .55, .55), 1.3, 0), bev=1.1, round=1., wear=1.5, rust=.7, seed=61)
    d.slot([(-3.2, -5.2), (-2., -10), (3.6, -10.3), (4.1, -4.9)], (.04, .035, .035), .92); d.line([(-5, -3.4), (5.3, -3.2)], (.10, .12, .12), .5, .8); d.line([(-4.6, 6.6), (5, 6.8)], (.12, .14, .14), .4, .7); d.plate(rect(-3.6, -1.6, -.4, -.4), 'steel', bev=.4, round=.4)
    [d.slot([(x + .75 * math.cos(t), y + .75 * math.sin(t)) for t in np.linspace(0, 6.28, 10)], (.03, .025, .025), .9) or d.line([(x - 1, y - .9), (x + .2, y - 1.15), (x + 1., y - .7)], (.72, .72, .68), .22, .8) for x, y in ((1.2, 2.2), (3.4, 4.6), (-2.2, 4.4), (.2, 8.2), (3., .2))]
    [g.rod([(x0, y0), (x1, y1), (x2, y2)], .32, 'web') for x0, y0, x1, y1, x2, y2 in ((-1.2, -27.8, 3, -29.6, 6.6, -30), (-3, -19, 2, -17.6, 6, -16.8))]
    s_ = g.sub(-1.4, -29.6, -.3); s_.disc(0, 0, 4.4, 3.8, mat=((.56, .20, .16), .2, 5, (.6, .5, .42), 1.2, 0), bev=.8, wear=1.6); s_.disc(0, 0, 2.9, 2.5, mat=((.62, .60, .54), .2, 5, (.5, .4, .3), 1.1, 0), bev=.3, wear=1.5)
    h_ = g.sub(4.0, -32.9, .16); h_.plate([(-4.7, 1.2), (-4.6, -2.2), (-2.4, -4.8), (1, -5.2), (3.6, -3.4), (4.4, .4), (4.2, 1.3)], 'dark', bev=1.8, puff=.5, round=.6, wear=1.6, seed=8); h_.rod([(-5.2, 1.2), (5.2, 1.)], .5, 'steel'); return fin(cv)
def howl(): # 瘦长，胸口撑开，下巴掉到胸前，仰着头嚎
    cv = cvs(60, 62); v = dict(top='#4a3d44', bot='#2d2c33', hair='#1c1817', sl=0, skin=2); B = dict(BODY, leg=(1.9, 1.45, 1.1), arm=(1.2, 1., .75), tor=(2.2, 2.7, 4.3, 3.1), head=1.12, hand=1.25)
    p = dict(lean=-.2, hy=19., hd=-.42, jaw=2.3, ll=1.16, al=1.28, lg=[(.5, .02), (-.34, -.62)], ar=[(-.55, .35), (.75, 1.3)]); draw(cv, v, p, B, 520); hip = A([0, -19.]); up = A([s(-.2), -c(-.2)]); sid = A([-up[1], up[0]]); at = lambda u, w=0: hip + up * u + sid * w
    cv.strands([[at(9.6 - 1.5 * j, .4), at(8.9 - 1.5 * j, 2.4), at(9.4 - 1.5 * j, 4.2 - .3 * j)] for j in range(4)], (.16, .12, .12), .34, .12, .7)
    return fin(cv)
def climb(): # 四肢老长，手上是钩子，贴着墙一窜一窜
    cv = cvs(76, 48); v = dict(top='#7f8077', bot='#3a3330', hair='#2a2422', sl=0, skin=0); B = dict(BODY, leg=(2., 1.5, 1.1), arm=(1.5, 1.2, .85), tor=(2.2, 2.3, 3.4, 2.7), head=.98, hand=1.55)
    p = dict(lean=1.25, hy=15.5, hd=-1.35, jaw=1.3, hx=-6., al=1.62, ll=1.05, lg=[(1.2, -1.0), (-.2, -1.75)], ar=[(1.02, -.22), (1.75, .9)]); draw(cv, v, p, B, 633); hip = A([-6., -15.5]); up = A([s(1.25), -c(1.25)]); sid = A([-up[1], up[0]])
    for j in range(7): q = hip + up * (.5 + 1.75 * j) - sid * (2.3 + .55 * s(j * .5)); g = G(cv, q, 1.25 - 1.57); g.ball(0, 0, .75, .5, mat=((.62, .57, .49), .1, 4, (.5, .4, .35), .2, 0))      # 一节节脊梁骨顶出来
    return fin(cv)
def spit(): # 喉咙鼓成一个袋子，嘴里往外淌
    cv = cvs(56, 56); v = dict(V[1], top='#5b5f4a', bot='#34332c', hair=None, tie=0, sl=0, skin=4); B = dict(BODY, tor=(3.3, 3.5, 4., 3.5), head=1.06)
    p = dict(lean=.46, hy=15.6, hd=-.35, jaw=1.5, lg=[(.5, .1), (-.4, -.7)], ar=[(.35, .9), (-.5, -.1)]); draw(cv, v, p, B, 744, gas=True); n = A([s(.46), -c(.46)]) * 11.5 + A([0, -15.6]); b = n + A([3.8, 2.6])
    cloth(cv, [spline([b + A([x, y]) for x, y in ((-3.6, -1.8), (-.6, -3.2), (3., -2.6), (4.9, .6), (4.2, 4.2), (.8, 5.6), (-2.8, 3.8))], 7, True)], A([.52, .56, .26]), 1.08, 81, skin=True, blood=.1); cv.strands([[b + A([-1 + 1.6 * j, -2.6]), b + A([.6 + 1.5 * j, .6]), b + A([-.4 + 1.3 * j, 4.2])] for j in range(3)], (.30, .20, .13), .2, .06, .6)
    m = n + A([4.4, 1.2]); drool(cv, [[m + A([j * .5, .6]), m + A([1. + j * .55, 4 + j]), m + A([.9 + j * .6, 9.5 + 3 * (j % 2)])] for j in range(4)], (.66, .76, .20), .42); [cv.over(cv.ones() * A([.74, .84, .28], np.float32), np.clip(cv.blob(*(m + A([1.2 + j * .55, 11 + 3 * (j % 2)])), .5, .72) * 1.5, 0, 1)) for j in range(4)]; return fin(cv)
def raise_(): # 披着床单，胳膊拖到地上；走过的地方，囫囵的尸体又爬起来
    cv = cvs(80, 58); lay = lambda kind, vv, name, j, x, y, tn: (kind, vv, name, j, x, y, tn)
    for vv, name, j, x, y in ((3, 'getf', 3, 24, 0), (7, 'getf', 6, -25, -1), (0, 'getb', 2, 12, 3)):
        q = D.frames(name, BODY, False)[min(j, D.COUNT[name] - 1)]; w = dict(q); w['hx'] = q.get('hx', 0) + x; w['hy'] = q['hy'] - y; draw(cv, V[vv], w, BODY, 100 + vv * 57)
    v = dict(top='#8a8474', bot='#77705f', hair=None, sl=1, skin=2, dress=1, hood=1); B = dict(BODY, arm=(1.9, 1.7, 1.2), tor=(3.4, 3.2, 3.5, 2.8), hand=1.35); p = dict(lean=.3, hy=19.5, hd=.25, jaw=.9, ll=1.14, al=1.42, lg=[(.24, .02), (-.2, -.4)], ar=[(.62, .95), (.15, .5)]); draw(cv, v, p, B, 855)
    hip = A([0., -19.5]); up = A([s(.3), -c(.3)]); sid = A([-up[1], up[0]]); at = lambda u, w=0: hip + up * u + sid * w; cloth(cv, [spline([at(11.6, -1.5), at(10, 2.6), at(4, 3.4), at(-3, 4.4), at(-13, 6.6), at(-16.6, 4.), at(-15, 1.), at(-17.4, -2.5), at(-15.6, -6), at(-6, -5), at(4, -4.4), at(9, -3.8)], 6, True)], hx('#7d7766'), .9, 91, .6, hem=hip[1] + 9, blood=.5); return fin(cv)
# ---- 一堆身子长在一起的 ----
def lib(q):
    k, v, name, j = q; K = 4.; cv = Canvas(DW, K * UP, 3); draw(cv, V[v], D.frames(name, BODY, False)[j] if name else pose(j), BODY, 100 + v * 57); return down(cv, cv.W // UP, cv.H // UP)
LQ = [(0, v, n, j) for i, (n, j) in enumerate([('fwd', -1), ('back', -1), ('sink', -1), ('airb', 1), ('airf', 2), (None, 18), (None, 23), (None, 11), ('landb', 0), ('reel', 3)]) for v in ((i * 3) % 8, (i * 3 + 4) % 8)]
def mass(im, polys, S, box, L, sd, dens=1., tone=1.):
    """把 polys 围起来的地方用身子塞满：S 每单位几像素，box 画布左上角；身子顺着这一截长，露在边上的胳膊腿不裁"""
    r = np.random.default_rng(sd); H, W = im.shape[:2]; cv = Canvas((box[0], box[1], box[0] + W / S, box[1] + H / S), S, 3)
    for poly, ang, tn in polys:
        P = A(poly); m = cv.mask(P); N = cv.normal(cv.dome(m), .6); lit = cv.light(N, 1.15, .75, .9); a, b = P.min(0), P.max(0); area = float(m.sum()) / S ** 2; n = int(area / 62 * dens) + 3; bg = m[..., None] * .97; im[..., :3] = im[..., :3] * (1 - bg) + A([.10, .07, .065]) * lit * tn * bg; im[..., 3:] = np.maximum(im[..., 3:], bg); pts = []
        while len(pts) < n:
            q = a + (b - a) * r.random(2); x, y = int((q[0] - box[0]) * S), int((q[1] - box[1]) * S)
            if 0 <= x < W and 0 <= y < H and m[y, x] > .5: pts.append(q)
        pts.sort(key=lambda q: q[1] + r.normal(0, 4))
        for q in pts:
            s_ = L[r.integers(len(L))]; pi = Image.fromarray(s_, 'RGBA'); k = S / 4.; pi = pi.resize((round(pi.width * k), round(pi.height * k)), 1)
            if r.random() < .5: pi = pi.transpose(Image.FLIP_LEFT_RIGHT)
            ar = np.asarray(pi)[..., 3]; ys, xs = np.nonzero(ar > 40); pi = pi.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); lie = pi.width > pi.height; t = math.degrees(ang) + (90 if lie else 0) + r.normal(0, 34) + 180 * (r.random() < .5); pi = pi.rotate(t, expand=True, resample=Image.BICUBIC); z = np.asarray(pi, np.float32) / 255
            x0, y0 = int((q[0] - box[0]) * S - pi.width / 2), int((q[1] - box[1]) * S - pi.height / 2); u0, v0, u1, v1 = max(0, x0), max(0, y0), min(W, x0 + pi.width), min(H, y0 + pi.height)
            if u1 <= u0 or v1 <= v0: continue
            z = z[v0 - y0:v1 - y0, u0 - x0:u1 - x0]; cx, cy = np.clip(int((q[0] - box[0]) * S), 0, W - 1), np.clip(int((q[1] - box[1]) * S), 0, H - 1); mm = m[v0:v1, u0:u1, None]; ll = lit[v0:v1, u0:u1] * mm + lit[cy, cx] * (1 - mm); al = z[..., 3:]; d = im[v0:v1, u0:u1]; sh = nd_blur(al, S * .9); d[..., :3] *= 1 - .5 * sh * (1 - al); d[..., :3] = d[..., :3] * (1 - al) + z[..., :3] * (ll * 1.05 + .06) * tn * al; d[..., 3:] = np.maximum(d[..., 3:], al)
from scipy import ndimage as nd
nd_blur = lambda a, s_: np.roll(nd.gaussian_filter(a, (s_, s_, 0)), int(s_ * .8), 0)
def tb_(P): return tube([[*q] for q in P])
def fin2(im): return Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[:, ::-1], 'RGBA')
def ball(L): # 滚尸团
    S = 6.; w, h = 116, 104; im = np.zeros((int(h * S), int(w * S), 4), np.float32); t = np.linspace(0, TAU, 60)[:-1]; mass(im, [([(30 * c(q) * (1 + .05 * s(3 * q)), -31 + 29 * s(q) * (1 + .04 * c(5 * q))) for q in t], .4, 1.)], S, (-w / 2, -(h - 22)), L, 5, 1.5, 1.); return fin2(im)
def giant(L): # 巨尸：四层楼高，一百来具身子长成一个
    S = 4.; w, h = 230, 210; im = np.zeros((int(h * S), int(w * S), 4), np.float32); box = (-w / 2, -(h - 10)); far, near = .7, 1.12
    seg = lambda P, tn: (tb_(P), math.atan2(P[-1][0] - P[0][0], P[-1][1] - P[0][1]), tn)
    mass(im, [seg([(16, -150, 15), (44, -134, 13), (62, -112, 11)], far), seg([(62, -112, 11), (74, -92, 10), (80, -70, 11)], far), seg([(-4, -88, 19), (-18, -66, 17), (-26, -46, 14)], far), seg([(-26, -46, 14), (-38, -26, 12), (-48, -7, 12)], far)], S, box, L, 11, 1.35)
    mass(im, [seg([(4, -88, 21), (18, -68, 18), (24, -46, 15)], near), seg([(24, -46, 15), (22, -26, 13), (20, -7, 14)], near)], S, box, L, 12, 1.35)
    mass(im, [seg([(0, -84, 25), (3, -108, 30), (12, -134, 36), (22, -154, 26)], near)], S, box, L, 13, 1.5)
    cv = Canvas((-14, -14, 14, 15), S * 3.0 * UP / 2, 3); part(cv, dict(V[4], skin=3, hair=None), dict(BRUTE, head=1.), 91, 'head', brute=True); hd = down(cv, cv.W // UP, cv.H // UP)[:, ::-1]; H_ = Image.fromarray(hd, 'RGBA'); H_ = H_.resize((round(28 * 3.7 * S), round(29 * 3.7 * S)), 1).rotate(-14, resample=Image.BICUBIC, expand=True)
    z = np.asarray(H_, np.float32) / 255; x0, y0 = int((45 - box[0]) * S - H_.width / 2), int((-171 - box[1]) * S - H_.height / 2); u0, v0 = max(0, x0), max(0, y0); z = z[v0 - y0:, u0 - x0:]; d = im[v0:v0 + z.shape[0], u0:u0 + z.shape[1]]; z = z[:d.shape[0], :d.shape[1]]; al = z[..., 3:]; d[..., :3] *= 1 - .5 * nd_blur(al, 8) * (1 - al); d[..., :3] = d[..., :3] * (1 - al) + z[..., :3] * al; d[..., 3:] = np.maximum(d[..., 3:], al)
    mass(im, [seg([(6, -152, 19), (28, -146, 16), (46, -128, 13)], near)], S, box, L, 14, 1.4); mass(im, [seg([(46, -128, 13), (64, -112, 11), (84, -104, 13)], near)], S, box, L, 15, 1.4); return fin2(im)
# ---- 游戏里用的整套动作：五种人形的，每种 36 格走跑爬抓、倒地爬起，跟 zomb.py 一个排法；第 32～35 格是各自的绝活 ----
S1 = lambda k, n=4: s(k / n * TAU)
def frame(p):      # 这个姿势下身子各处在哪
    hip = A([p.get('hx', 0.), -p['hy']]); up = A([s(p['lean']), -c(p['lean'])]); sid = A([-up[1], up[0]]); neck = hip + up * 11.5; ha = p['lean'] * .7 + p['hd']; o = neck + A([s(ha), -c(ha)]) * 3.7
    return hip, up, sid, neck, ha, o
def wear_armor(cv, p):
    hip, up, sid, neck, ha, o = frame(p); g = G(cv, (0, 0)); L = p['lean']; at = lambda u, w: hip + up * u + sid * w; (a, b) = p['lg'][0]; kn = hip + A([s(a), c(a)]) * 8.6
    for q, r, w, h, m in () if p.get('part') else ((kn + A([s(b), c(b)]) * 3., -b, 4.2, 6.8, 'dark'), (hip + A([s(a), c(a)]) * 4.6, -a, 4.6, 6.2, RUST)): h_ = g.sub(q[0], q[1], r); h_.plate(rect(-w / 2, -h / 2, w / 2, h / 2), m, bev=.7, round=.8, wear=1.4, seed=int(w * 9) + 40)
    q = at(8.8, 7.); d = g.sub(q[0], q[1], L - .04); d.plate([(-5.2, -4.6), (-3.4, -11.2), (4.6, -11.6), (5.4, -4.2), (5.6, 9.2), (3.6, 11), (-4.4, 10.6), (-5.6, 8.4)], ((.30, .39, .42), .22, 12, (.52, .55, .55), 1.3, 0), bev=1.1, round=1., wear=1.5, rust=.7, seed=61)
    d.slot([(-3.2, -5.2), (-2., -10), (3.6, -10.3), (4.1, -4.9)], (.04, .035, .035), .92); d.line([(-5, -3.4), (5.3, -3.2)], (.10, .12, .12), .5, .8); d.line([(-4.6, 6.6), (5, 6.8)], (.12, .14, .14), .4, .7); d.plate(rect(-3.6, -1.6, -.4, -.4), 'steel', bev=.4, round=.4)
    [d.slot([(x + .75 * math.cos(t), y + .75 * math.sin(t)) for t in np.linspace(0, 6.28, 10)], (.03, .025, .025), .9) for x, y in ((1.2, 2.2), (3.4, 4.6), (-2.2, 4.4), (.2, 8.2), (3., .2))]
    q = at(12.9, -4.); s_ = g.sub(q[0], q[1], L - .5); s_.disc(0, 0, 4.4, 3.8, mat=((.56, .20, .16), .2, 5, (.6, .5, .42), 1.2, 0), bev=.8, wear=1.6); s_.disc(0, 0, 2.9, 2.5, mat=((.62, .60, .54), .2, 5, (.5, .4, .3), 1.1, 0), bev=.3, wear=1.5); pot(cv, o, ha)
def pot(cv, o, ha): h_ = G(cv, (0, 0)).sub(o[0] + .37 * c(ha) + 1.98 * s(ha), o[1] + .37 * s(ha) - 1.98 * c(ha), ha - .08); h_.plate([(-4.7, 1.2), (-4.6, -2.2), (-2.4, -4.8), (1, -5.2), (3.6, -3.4), (4.4, .4), (4.2, 1.3)], 'dark', bev=1.8, puff=.5, round=.6, wear=1.6, seed=8); h_.rod([(-5.2, 1.2), (5.2, 1.)], .5, 'steel')
def wear_howl(cv, p): hip, up, sid, *_ = frame(p); at = lambda u, w=0: hip + up * u + sid * w; cv.strands([[at(9.6 - 1.5 * j, .4), at(8.9 - 1.5 * j, 2.4), at(9.4 - 1.5 * j, 4.2 - .3 * j)] for j in range(4)], (.16, .12, .12), .34, .12, .7)
def wear_climb(cv, p):
    hip, up, sid, *_ = frame(p)
    for j in range(7): q = hip + up * (.5 + 1.75 * j) - sid * (2.3 + .55 * s(j * .5)); G(cv, q, p['lean'] - 1.57).ball(0, 0, .75, .5, mat=((.62, .57, .49), .1, 4, (.5, .4, .35), .2, 0))
def wear_spit(cv, p):
    hip, up, sid, neck, ha, o = frame(p); b = neck + A([3.8, 2.6]) * (1 if abs(p['lean']) < 1.1 else .5); k = 1.18 if p.get('sp') else 1.
    cloth(cv, [spline([b + A([x, y]) * k for x, y in ((-3.6, -1.8), (-.6, -3.2), (3., -2.6), (4.9, .6), (4.2, 4.2), (.8, 5.6), (-2.8, 3.8))], 7, True)], A([.52, .56, .26]), 1.08, 81, skin=True, blood=.1); cv.strands([[b + A([-1 + 1.6 * j, -2.6]), b + A([.6 + 1.5 * j, .6]), b + A([-.4 + 1.3 * j, 4.2])] for j in range(3)], (.30, .20, .13), .2, .06, .6)
    m = o + A([c(ha), s(ha)]) * 2.4 + A([-s(ha), c(ha)]) * 1.6; drool(cv, [[m + A([j * .4, .4]), m + A([.8 + j * .4, 3 + j]), m + A([.7 + j * .4, 6.5 + 2 * (j % 2)])] for j in range(3)], (.66, .76, .20), .42)
def wear_raise(cv, p):
    hip, up, sid, *_ = frame(p); at = lambda u, w=0: hip + up * u + sid * w; dn = abs(p['lean']) > 1. or p.get('part'); k = .45 if dn else 1.
    cloth(cv, [spline([at(11.6, -1.5), at(10, 2.6), at(4, 3.4), at(-3 * k, 4.4), at(-13 * k, 6.6 * k), at(-16.6 * k, 4. * k), at(-15 * k, 1.), at(-17.4 * k, -2.5), at(-15.6 * k, -6 * k), at(-6 * k, -5), at(4, -4.4), at(9, -3.8)], 6, True)], hx('#7d7766'), .9, 91, .6, hem=999 if dn else hip[1] + 9, blood=.5)
B_ = lambda **k: dict(BODY, **k)
LOOK = [ # 衣服、身材、胳膊腿多长、披挂、种子、胀不胀
    (dict(V[4], top='#3f4238', bot='#33353a', hair=None), B_(leg=(2.7, 2.1, 1.6), arm=(1.9, 1.6, 1.2), tor=(3.5, 3.6, 4.4, 3.7)), 1., 1., wear_armor, 410),
    (dict(top='#4a3d44', bot='#2d2c33', hair='#1c1817', sl=0, skin=2), B_(leg=(1.9, 1.45, 1.1), arm=(1.2, 1., .75), tor=(2.2, 2.7, 4.3, 3.1), head=1.1, hand=1.25), 1.12, 1.2, wear_howl, 520),
    (dict(top='#7f8077', bot='#3a3330', hair='#2a2422', sl=0, skin=0), B_(leg=(2., 1.5, 1.1), arm=(1.5, 1.2, .85), tor=(2.2, 2.3, 3.4, 2.7), head=.98, hand=1.55), 1.02, 1.42, wear_climb, 633),
    (dict(V[1], top='#5b5f4a', bot='#34332c', hair=None, tie=0, sl=0, skin=4), B_(tor=(3.3, 3.5, 4., 3.5), head=1.06), 1., 1., wear_spit, 744),
    (dict(top='#8a8474', bot='#77705f', hair=None, sl=1, skin=2, dress=1, hood=1), B_(arm=(1.9, 1.7, 1.2), tor=(3.4, 3.2, 3.5, 2.8), hand=1.35), 1.1, 1.3, wear_raise, 855)]
def epose(e, k):
    p = dict(pose(k)); ll = LOOK[e][2]; p['hy'] = p['hy'] * ll if k < 32 else 16.4 * ll; S = S1(k)
    if e == 0: p['lean'] = p['lean'] * .6; p['ar'] = [(1.15 + .06 * S, 1.75), (.9 - .06 * S, 1.5)] if k < 16 or k > 29 else p['ar']
    if e == 1 and k >= 32: p.update(lean=-.24 + .05 * S, hd=-.45 + .05 * S, jaw=2.3, lg=[(.5, .02), (-.34, -.62)], ar=[(-.55 - .12 * S, .35), (.75 + .12 * S, 1.3)])
    if e == 1 and k < 16: p['ar'] = [(a * .6 - .2, b * .7 - .1) for a, b in p['ar']]
    if e == 2:
        if k < 16: f = k / 8 * TAU; b = max(0, s(f)); p = dict(lean=1.18 - .22 * s(f + .6), hy=11.2 + 4.2 * b, hx=-6., hd=-1.25, jaw=1.2, lg=[(.35 + .95 * s(f + 2.6), -.75 + .85 * s(f + 1.7)), (.15 + .85 * s(f + 2.2), -.95 + .8 * s(f + 1.3))], ar=[(.35 + .95 * s(f - .4), .1 + .75 * s(f - 1.1)), (.55 + .9 * s(f - .9), .25 + .7 * s(f - 1.6))])
        elif k >= 32: p = dict(lean=.12 + .05 * S, hy=15 + .8 * S, hd=-.55, jaw=1.2, lg=[(.95 + .45 * S, -.55 + .3 * S), (.6 - .5 * S, -.85 - .3 * S)], ar=[(2.55 + .42 * S, 2.95 + .2 * S), (2.45 - .45 * S, 2.85 - .25 * S)])
    if e == 3 and k >= 32: q = [(-.05, -.6, 1.2), (.3, -.35, 2.2), (.62, -.1, 2.4), (.4, -.2, 1.6)][k - 32]; p.update(lean=q[0], hd=q[1], jaw=q[2], sp=1, lg=[(.5, .1), (-.4, -.7)], ar=[(-.3, .2), (-.7, -.3)])
    if e == 4 and k >= 32: p.update(lean=-.06 + .05 * S, hd=-.3, jaw=1.1, lg=[(.24, .02), (-.2, -.4)], ar=[(2.2 + .16 * S, 2.5 + .1 * S), (1.95 - .16 * S, 2.3 - .1 * S)])
    if e == 4 and k < 16: p['lean'] += .06; p['ar'] = [(.62 + .08 * s(k / 8 * TAU), .95), (.15 - .08 * s(k / 8 * TAU), .5)]
    p['ll'] = ll; p['al'] = LOOK[e][3]; return p
def dpose_(e, name, j): p = dict(D.frames(name, LOOK[e][1], False)[j]); p['al'] = 1 + (LOOK[e][3] - 1) * .4; return p
def eone(q):
    e, k = q; v, B, _, _, wr, sd = LOOK[e]; cv = Canvas((-30, -48, 30, 12.4), ZK * UP, 3); p = epose(e, k); draw(cv, v, p, B, sd, gas=e == 3); wr(cv, p); return down(cv, round(60 * ZK))
def edie(q):
    e, name, j = q; v, B, _, _, wr, sd = LOOK[e]; p = dpose_(e, name, j); K = Z.ZD; W, H = round(96 * K / 2) * 2, round(76 * K / 2) * 2; cv = Canvas(Z.DW, W * UP / 96, 3); draw(cv, v, p, B, sd, gas=e == 3); wr(cv, p); return down(cv, W, H)
def epart(q):
    e, j = q; v, B, _, _, wr, sd = LOOK[e]; n = round(Z.PC * ZK)
    if j == 10: # 身上披挂的：站直了只画披挂，原点挪到上身正中
        cv = Canvas((-Z.PC / 2, -Z.PC / 2, Z.PC / 2, Z.PC / 2 + .5), n * UP / Z.PC, 3); wr(cv, dict(lean=0., hy=-5.75, hd=0., lg=[(0., 0.), (0., 0.)], ar=[(0., 0.), (0., 0.)], part=1)); return down(cv, n)
    cv = Canvas((-Z.PC / 2, -Z.PC / 2, Z.PC / 2, Z.PC / 2 + .5), n * UP / Z.PC, 3); part(cv, v, B, sd, Z.PN[j], e == 3)
    if e == 0 and j == 0: pot(cv, A([0., 1.3]), 0.)
    a = down(cv, n)
    if j == 1 and v.get('dress'):
        rg = np.random.default_rng(7); h = np.repeat(rg.integers(1, 9, n // 3 + 1), 3)[:n]
        for x in range(n): a[n - h[x] - 1:, x, 3] = 0
    return a
# 巨尸拆成十块，各绕着自己的关节转（画的时候朝右，存的时候翻过来朝左）：[名字, 一截截, 明暗, 种子, 转轴, 下一个关节]
GP = [('ua1', (16, -150, 15), (44, -134, 13), (62, -112, 11), .7), ('fa1', (62, -112, 11), (74, -92, 10), (80, -70, 11), .7), ('th1', (-4, -88, 19), (-18, -66, 17), (-26, -46, 14), .7), ('sh1', (-26, -46, 14), (-38, -26, 12), (-48, -7, 12), .7),
      ('th0', (4, -88, 21), (18, -68, 18), (24, -46, 15), 1.12), ('sh0', (24, -46, 15), (22, -26, 13), (20, -7, 14), 1.12), ('body', (0, -84, 25), (3, -108, 30), (12, -134, 36), (22, -154, 26), 1.12), ('ua0', (6, -152, 19), (28, -146, 16), (46, -128, 13), 1.12), ('fa0', (46, -128, 13), (64, -112, 11), (84, -104, 13), 1.12)]
def gpart(q):
    n, L = q; S = 3.; w, h = 230, 250; box = (-w / 2, -(h - 38))
    if n == 'head': # 脑袋也是身子堆的：先下巴，再一个黑窟窿，再上半个头
        a = np.zeros((int(h * S), int(w * S), 4), np.float32); sg = lambda P: (tb_(P), math.atan2(P[-1][0] - P[0][0], P[-1][1] - P[0][1]), 1.2); mass(a, [sg([(30, -156, 10), (46, -152, 9), (62, -154, 6)])], S, box, L, 41, 1.7); cv = Canvas((box[0], box[1], box[0] + w, box[1] + h), S, 3); m = cv.mask(A([(34, -170), (66, -168), (64, -158), (50, -155), (36, -158)]), soft=1.2)[..., None]; a[..., :3] = a[..., :3] * (1 - m * .96) + A([.05, .02, .02]) * m * .96; a[..., 3:] = np.maximum(a[..., 3:], m)
        mass(a, [sg([(26, -170, 14), (44, -180, 14), (60, -176, 9)])], S, box, L, 44, 1.8); x0, y0 = box; pv, nx = (26, -156), (45, -171)
    else:
        i = [g[0] for g in GP].index(n); g = GP[i]; P = list(g[1:-1]); a = np.zeros((int(h * S), int(w * S), 4), np.float32); mass(a, [(tb_(P), math.atan2(P[-1][0] - P[0][0], P[-1][1] - P[0][1]), g[-1] * 1.12)], S, box, L, 11 + i, 1.45); x0, y0 = box; pv, nx = P[0][:2], P[-1][:2]
    a = np.clip(a, 0, 1); ys, xs = np.nonzero(a[..., 3] > .03); r = (max(0, ys.min() - 2), ys.max() + 3, max(0, xs.min() - 2), xs.max() + 3); a = a[r[0]:r[1], r[2]:r[3]]; X0, Y0 = x0 + r[2] / S, y0 + r[0] / S; hh, ww = a.shape[:2]; cx, cy = X0 + ww / 2 / S, Y0 + hh / 2 / S
    return n, (a[:, ::-1] * 255 + .5).astype(np.uint8), dict(c=[round(-(cx - pv[0]), 2), round(-(cy - pv[1]), 2)], j=[round(-(nx[0] - pv[0]), 2), round(-(nx[1] - pv[1]), 2)], p=[-pv[0], -pv[1]], w=round(ww / S, 2), h=round(hh / S, 2))
def sheet(out):
    t = time.time(); W = 2592; NF = 36; NE = 5; n = round(60 * ZK); pc = round(Z.PC * ZK); COL = W // n; JD = [(nm, j) for nm in D.ORDER for j in range(D.COUNT[nm])]; nd = len(JD)
    with Pool(int(os.environ.get('NP', 12))) as P:
        L = P.map(lib, [(a, b, n_, (D.COUNT[n_] - 1 if j < 0 else j) if n_ else j) for a, b, n_, j in LQ]); r1 = P.map_async(gpart, [(g[0], L) for g in GP] + [('head', L)], 1); r2 = P.apply_async(ball, (L,)); F = P.map(eone, [(e, k) for e in range(NE) for k in range(NF)], 2); FP = P.map(epart, [(e, j) for e in range(NE) for j in range(11)], 2); FD = P.map(edie, [(e, *q) for e in range(NE) for q in JD], 3); GPR = r1.get(); BL = r2.get()
    print(round(time.time() - t, 1), '秒'); R0 = -(-NE * NF // COL); M = np.zeros((R0 * n + -(-NE * 11 // 40) * pc, W, 4), np.uint8)
    for i, a in enumerate(F): M[i // COL * n:i // COL * n + n, i % COL * n:i % COL * n + n] = a
    y0 = R0 * n
    for i, a in enumerate(FP): y, x = y0 + i // 40 * pc, i % 40 * pc; M[y:y + pc, x:x + pc] = a
    K = Z.ZD; R = []; x = y = row = 0
    for j in range(nd):
        al = np.max([FD[v * nd + j][..., 3] for v in range(NE)], 0) > 5; ys, xs = np.where(al); a, b, c0, d = max(0, ys.min() - 1), ys.max() + 2, max(0, xs.min() - 1), xs.max() + 2; w, h = d - c0, b - a
        if x + w > W: x = 0; y += row; row = 0
        R.append([int(q) for q in (x, y, w, h)] + [round((c0 + w / 2) / K - 48, 2), round(48 - (a + h / 2) / K, 2), int(a), int(c0)]); x += w; row = max(row, h)
    BH = int(y + row); DS = np.zeros((BH * NE, W, 4), np.uint8)
    for v in range(NE):
        for j, (x, y, w, h, _, _, a, c0) in enumerate(R): DS[v * BH + y:v * BH + y + h, x:x + w] = FD[v * nd + j][a:a + h, c0:c0 + w]
    dy = M.shape[0]; bl = BL.resize((round(BL.width * .62), round(BL.height * .62)), Image.LANCZOS); ims = [('ball', np.asarray(bl), dict(w=round(BL.width / 6., 2), h=round(BL.height / 6., 2)))] + sorted(GPR, key=lambda q: -q[1].shape[0]); x = y = row = 0; big = {}; pos = []
    for nm, a, j in ims:
        h, w = a.shape[:2]
        if x + w > W: x = 0; y += row + 2; row = 0
        pos.append((a, x, y)); big[nm] = dict(j, x=x, y=y + dy + BH * NE, pw=w, ph=h); x += w + 2; row = max(row, h)
    GS = np.zeros((y + row, W, 4), np.uint8)
    for a, x, y in pos: GS[y:y + a.shape[0], x:x + a.shape[1]] = a
    M = np.vstack([M, DS, GS]); Image.fromarray(M, 'RGBA').save(out + '.webp', quality=86, alpha_quality=92, method=5); print(M.shape, os.path.getsize(out + '.webp') // 1024, 'KB')
    json.dump(dict(n=n, c=pc, col=COL, y=y0, d=dict(y=dy, h=BH, f=[r[:6] for r in R]), pose=[[Z.joints(epose(e, k)) for k in range(NF)] for e in range(NE)], dpose=[[Z.joints(dpose_(e, *q)) for q in JD] for e in range(NE)], big=big), open(out + '.json', 'w'), separators=(',', ':'))
ALL = dict(armor=armor, howl=howl, climb=climb, spit=spit, raise_=raise_, ball=ball, giant=giant)
def job(q): n, L = q; return n, (ALL[n](L) if n in ('ball', 'giant') else ALL[n]())
if __name__ == '__main__' and sys.argv[1] == 'sheet': sheet(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'elite'))
elif __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); W = sys.argv[2].split(',') if len(sys.argv) > 2 else list(ALL); t = time.time()
    with Pool(8) as P:
        L = P.map(lib, [(a, b, n, (D.COUNT[n] - 1 if j < 0 else j) if n else j) for a, b, n, j in LQ]) if {'ball', 'giant'} & set(W) else None
        for n, im in P.imap_unordered(job, [(n, L if n in ('ball', 'giant') else None) for n in W]): im.save(f'{out}/{n}.png'); print(n, im.size, round(time.time() - t, 1))
