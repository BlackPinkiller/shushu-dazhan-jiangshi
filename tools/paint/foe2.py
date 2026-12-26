"""变种丧尸：python foe2.py 出 art/foe2.webp、foe2.json；python foe2.py 看.jpg [名字,…] 只拼联系图。
笔法、朝向、36 格的排法跟 zomb.py、elite.py 一样（画的时候朝右，存的时候翻成朝左）；没有单画倒地的格子，倒地、爬起来拿零件拼。钢盔丧尸只画一顶钢盔，戴在普通丧尸头上（horde.js）。
每种：衣服、身材、胳膊腿多长、姿势照谁、身后的披挂、身前的披挂、胳膊腿上的东西。存成一格格裁过空白的，json 里记在格子的哪儿。"""
import sys, os, math, time, json
from multiprocessing import Pool
import zomb as Z
from zomb import *
from arms import G, rect
import elite as E
KN = 2.4; KB = KN * 1.35
S1 = E.S1; RUST = E.RUST
BONE = ((.62, .57, .49), .1, 4, (.5, .4, .35), .3, 0); STEEL = ((.27, .28, .29), .35, 12, (.52, .44, .36), 1.3, 0); BLACK = ((.105, .11, .125), .28, 10, (.36, .33, .30), 1.1, 0); RED = ((.36, .105, .085), .25, 9, (.55, .42, .36), 1.1, 0); OLIVE = ((.21, .235, .165), .22, 8, (.42, .36, .28), 1.1, 0); DOORM = ((.225, .19, .165), .25, 10, (.45, .40, .36), 1.0, 0)
def fr(p, br=False):   # 这个姿势下身子各处在哪
    hip, up, sid, neck, ha, o = E.frame(p); return hip, up, sid, neck, ha, o + (A([3.4, -.4]) if br else 0)
def limbs(p, br=False):   # 近的胳膊肘、手，近的膝、踝
    hip, up, sid, neck, *_ = fr(p); sh = neck - up * 1.9; r = []
    for q, o, l1, l2 in ((p['ar'][0], sh - sid * .6 * (2.6 if br else 1), 6.4 * p.get('al', 1), 6.4 * p.get('al', 1)), (p['lg'][0], hip - sid * .4 * (1.6 if br else 1), 8.6 * p.get('ll', 1), 8.2 * p.get('ll', 1))): a, b = q; k = o + A([s(a), c(a)]) * l1; r += [o, k, k + A([s(b), c(b)]) * l2]
    return r
band = lambda cv, a, b, u, w, col=(.60, .60, .52), th=.9: (lambda m, d: cv.strands([[m - d * w, m, m + d * w]], col, th, th, .92))(a + (b - a) * u, (lambda v: A([-v[1], v[0]]) / (np.hypot(*v) or 1))(b - a))      # 胳膊腿上横一道
def at_(p, br=False): hip, up, sid, *_ = fr(p, br); return lambda u, w=0.: hip + up * u + sid * w
# ---- 消防丧尸 ----
def fire_b(cv, p): at = at_(p); g = G(cv, at(6.6, -7.4), p['lean']); g.cyl(-5, 5, 2.1, 2.1, mat=((.62, .50, .14), .22, 9, (.5, .42, .34), 1.1, 0)) if 0 else g.plate([(-2.1, -5.4), (-1.2, -6.6), (1.2, -6.6), (2.1, -5.4), (2.1, 5.4), (-2.1, 5.4)], ((.60, .47, .13), .22, 9, (.5, .42, .34), 1.1, 0), bev=1.4, puff=.7, round=.8); g.plate(rect(-.8, -7.8, .8, -6.4), 'steel', bev=.4); [g.line([(-2, y), (2, y)], (.12, .11, .10), .5, .8) for y in (-3, 2.6)]
def fire_w(cv, p):
    at = at_(p, True); _, _, _, _, ha, o = fr(p, True)
    for u, w in ((1.4, 5.6), (7.4, 6.6)): cv.strands([[at(u, -w), at(u - .7, 0), at(u, w)]], (.42, .37, .15), 1.7, 1.7, .8); cv.strands([[at(u, -w), at(u - .7, 0), at(u, w)]], (.62, .62, .55), .8, .8, .9)
    if not p.get('part'): fhat(cv, o, ha)
def fhat(cv, o, ha):   # 消防盔：帽檐后头长
    h = G(cv, o, ha - .04); h.plate([(-6.6, 1.7), (-5.2, -.2), (-4.4, -3.2), (-2, -5.4), (1.2, -5.7), (3.4, -4.1), (4.2, -1.2), (5.8, .1), (5.6, 1.), (-3, 1.3)], RED, bev=1.7, puff=.5, round=.7, wear=1.3, seed=12); h.plate([(-3.4, -4.3), (-1, -6.6), (1.6, -6.4), (1.2, -5.3), (-1.6, -4.7)], RED, bev=.8, puff=.3, wear=1.2); h.plate([(2.2, -4.2), (3.9, -3.), (4., -1.), (2.6, -1.1)], ((.70, .60, .30), .2, 5, (.5, .42, .34), 1., 0), bev=.4, round=.3)
def fire_l(cv, n, L): a, k, h, a2, k2, f = L; [band(cv, *q) for q in ((k, h, .62, 1.9), (k2, f, .55, 2.5), (a2, k2, .72, 3.1))]
# ---- 分裂者：几具身子粘在一个大的身上 ----
def split_x(p, i): hip = fr(p)[0]; k = p['lean']; return [dict(p, lean=k - 1.05, hx=hip[0] - 2.2, hy=-hip[1] + 4.2, hd=-.55, jaw=1., nl=1, ll=1., al=1., ar=[(k - 2.3 + .2 * i, k - 2.9), (k - 1.1, k - .4)]), dict(p, lean=k + .85, hx=hip[0] + 1.6, hy=-hip[1] + 5.4, hd=-.5, jaw=1.1, nl=1, ll=1., al=1., ar=[(k + 1.2, k + .6), (k + .7, k + 1.4)]), dict(p, lean=k - .12, hx=hip[0] - 1., hy=-hip[1] + 8.6, hd=-.35, jaw=.8, nl=1, ll=1., al=1., ar=[(k + 2.2, k + 2.7), (k - 2.6, k - 2.2)])][i]
def split_b(cv, p): draw(cv, V[2], split_x(p, 0), BODY, 214); draw(cv, V[7], split_x(p, 2), BODY, 499)
def split_w(cv, p):
    if p.get('part'): q = dict(p, lean=0.); draw(cv, V[2], dict(split_x(q, 0), hy=p['hy'] + 6), dict(BODY, head=.95), 214, only=None)
    draw(cv, V[5], split_x(p, 1), BODY, 385); at = at_(p); sk = SK[3]
    for u, w, r, i in ((5.6, 2.6, 3.4, 1), (9.4, -2.4, 3.2, 2), (2.4, -2.8, 2.8, 3)): b = at(u, w); cloth(cv, [spline([b + A([x, y]) * r for x, y in ((-1.2, -.2), (-.5, -.95), (.5, -.8), (1.25, .1), (.6, .9), (-.5, .8))], 6, True)], sk * .9, 1., 60 + i, skin=True, blood=.8)      # 粘在一起的那几处，肉长过来了
# ---- 举盾者 ----
def shield_w(cv, p):
    at = at_(p); q = at(4.4, 8.6); d = G(cv, q, p['lean'] * .5); d.plate([(-3.4, -12.6), (3.6, -11.6), (4.2, 11.6), (-2.8, 12.6)], DOORM, bev=.9, round=.5, wear=1.3, rust=.35, seed=71); d.plate([(-4.6, -12.2), (-3.4, -12.6), (-2.8, 12.6), (-4., 12.)], ((.12, .105, .095), .2, 6, (.4, .36, .32), 1., 0), bev=.4)
    for y0, y1 in ((-10, -2.4), (.6, 9.6)): d.plate([(-1.9, y0), (2.4, y0 + .5), (2.7, y1 - .4), (-1.5, y1)], DOORM, bev=.8, round=.4, wear=1.4, seed=int(y0 + 20)); d.line([(-1.9, y0), (2.4, y0 + .5), (2.7, y1 - .4)], (.07, .06, .055), .3, .7)
    d.disc(.4, -6.4, .75, .85, mat='brass', bev=.3); d.slot([(.1, -6.7), (.7, -6.6), (.7, -6.1), (.1, -6.2)]); d.plate(rect(-2.6, -1.7, -1.5, .3, .2), 'brass', bev=.3); d.rod([(-2., -.6), (-.2, -.4)], .42, 'brass'); [d.slot([(x + .62 * c(t), y + .62 * s(t)) for t in np.linspace(0, 6.28, 10)], (.03, .025, .025), .92) or d.line([(x - .9, y - .8), (x + .1, y - 1.), (x + .9, y - .6)], (.70, .68, .62), .2, .8) for x, y in ((1.4, -8.6), (3., -3.4), (-.8, 2.6), (1.7, 5.4), (.2, 8.2), (2.6, 1.4))]
# ---- 爆破者：腰上、背上捆满炸药 ----
def sticks(g, n, w=1.5, h=5.2, sd=0): [g.plate(rect((i - (n - 1) / 2) * w - w * .46, -h / 2 + .3 * (i % 2), (i - (n - 1) / 2) * w + w * .46, h / 2 + .3 * (i % 2), .5), ((.56, .15, .11), .16, 6, (.62, .46, .36), .8, 0), bev=.7, puff=.6, seed=sd + i) for i in range(n)]; g.plate(rect(-n * w / 2 - .2, -.6, n * w / 2 + .2, .8), ((.13, .12, .11), .1, 4, (.3, .28, .26), .6, 0), bev=.25); [g.rod([((i - (n - 1) / 2) * w, -h / 2), ((i - (n - 1) / 2) * w + .4, -h / 2 - 1.3)], .22, 'steel') for i in range(n)]
def bomb_b(cv, p): at = at_(p); [sticks(G(cv, at(u, -4.4), p['lean'] + .06), 2, 1.5, 5.4, 7) for u in (8.2, 3.)]
def bomb_w(cv, p):
    at = at_(p); [sticks(G(cv, at(u, w), p['lean'] + a), n, 1.55, 5.4, int(u * 3)) for u, w, a, n in ((2.2, .2, .05, 4), (7.8, .9, -.1, 3))]; cv.strands([[at(10.6, 1.2), at(9.4, 4.4), at(6, 4.8), at(3.4, 3.6)], [at(10.4, -.6), at(8.4, -3.6), at(4.6, -3.4)]], (.62, .52, .14), .3, .3, .95); cv.strands([[at(10.2, 2.4), at(6.4, 3.2), at(.4, 3.2)]], (.12, .20, .34), .3, .3, .95); d = G(cv, at(5.2, 2.2), p['lean']); d.plate(rect(-1.3, -1., 1.3, 1., .3), 'dark', bev=.4); d.glow(.6, 0, .55, (1., .22, .12))
# ---- 冲撞者 ----
def hump(cv, p, col, sd): at = at_(p); cloth(cv, [spline([at(4.6, -6.6), at(9.4, -7.8), at(13.4, -5.8), at(15.8, -1.6), at(15., 2.8), at(11.6, 5.6), at(8.2, 3.6), at(5., -1.)], 7, True)], col, 1.02, sd, skin=True, blood=.1); cv.strands([[at(12.8 - 2.2 * i, -6 + .3 * i), at(13.4 - 2.4 * i, -2), at(11.4 - 2 * i, 2)] for i in range(3)], tuple(col * .55), .5, .14, .6)
def ram_w(cv, p):
    hump(cv, p, SK[3] * .98, 93); at = at_(p); _, _, _, _, ha, o = fr(p, True); [G(cv, at(u, w), p['lean'] + a).ball(0, 0, r, r * .62, mat=BONE) for u, w, a, r in ((15.2, -2.6, -.6, 1.6), (13., -5.8, -.9, 1.5), (10., -7.4, -1.2, 1.4), (6.8, -7.4, -1.4, 1.2))]
    if not p.get('part'): brow(cv, o, ha)
def brow(cv, o, ha): h = G(cv, o, ha); h.plate([(-2.6, -3.2), (-.4, -4.8), (2.4, -4.4), (4.4, -2.6), (4.2, -1.), (2., -1.7), (-1.4, -1.5)], BONE, bev=1.1, puff=.5, round=.7, wear=1.4, seed=4)      # 额头上长出来一块骨头
def arm2_w(cv, p):
    hump(cv, p, SK[2] * .8, 95); at = at_(p); _, _, _, _, ha, o = fr(p, True); L = p['lean']
    h = G(cv, at(11.4, -3.6), L - .5); h.plate([(-6, -3.6), (-1, -5.6), (5.4, -4.2), (7., .4), (4.4, 4.2), (-4.4, 4.)], STEEL, bev=1.2, puff=.35, round=1., wear=1.6, rust=.55, seed=31); h.dots([(-4.4, -2.4), (0, -4), (4.4, -2.6), (5.2, 1), (-3.4, 2.8), (3, 2.9)], .5); h.line([(-1.6, -5.2), (-.6, 0), (-1.6, 4)], (.42, .36, .30), .55, .8)
    h = G(cv, at(4.6, 1.4), L); h.plate([(-6.4, -5.4), (5.8, -6), (6.8, 0), (5.2, 6.2), (-5.4, 6.4), (-6.8, 0)], STEEL, bev=1.2, puff=.3, round=1., wear=1.6, rust=.6, seed=33); h.line([(-6.4, .4), (0, 1.1), (6.6, .2)], (.42, .36, .30), .6, .85); h.dots([(-5, -4), (0, -4.6), (4.8, -4.6), (-4.6, 4.8), (0, 5), (4.4, 4.8)], .5); h.plate([(-4.4, 1.8), (.6, 2.2), (.4, 4.8), (-4, 4.6)], RUST, bev=.4, wear=1.4)
    h = G(cv, at(12.4, 5.6), L - .2); h.plate([(-3.6, -3.4), (3.4, -3.8), (4.6, .4), (3.2, 3.8), (-3.4, 3.4)], STEEL, bev=1., puff=.3, round=.8, wear=1.7, rust=.5, seed=35); [h.plate([(x - .9, -3.4), (x, -7.4 + .5 * abs(x)), (x + .9, -3.4)], 'steel', bev=.6, wear=1.5) for x in (-2.2, .2, 2.5)] if 0 else [h.plate([(3.2, y - .9), (7.4 - .4 * abs(y), y), (3.2, y + .9)], 'steel', bev=.6, wear=1.5) for y in (-2.4, .1, 2.5)]
    if not p.get('part'): visor(cv, o, ha)
def visor(cv, o, ha): h = G(cv, o, ha); h.plate([(-3.6, 1.2), (-3.8, -2.4), (-1.6, -5), (1.6, -5.1), (3.8, -3.4), (4.6, .4), (3.6, 2.6), (.4, 2.2)], STEEL, bev=1.3, puff=.4, round=.8, wear=1.7, rust=.5, seed=37); h.slot([(1., -1.6), (4.5, -1.1), (4.5, -.3), (1., -.7)], (.03, .015, .015), .97); h.glow(3.2, -.9, .34, (.95, .52, .22)); h.dots([(-2.4, -2.8), (-2.4, .2), (.4, 1.2)], .42)
def arm2_l(cv, n, L):
    a, k, h, a2, k2, f = L
    for p0, p1, u, w, l in ((k, h, .45, 5., 5.4), (a2, k2, .62, 6.8, 6.8), (k2, f, .5, 5.6, 6.6)): v = p1 - p0; m = p0 + v * u; q = G(cv, m, math.atan2(v[1], v[0]) - math.pi / 2); q.plate(rect(-w / 2, -l / 2, w / 2, l / 2, .9), STEEL if w != 5.6 else RUST, bev=.9, puff=.35, round=.6, wear=1.6, rust=.5, seed=int(w * 9)); q.dots([(-w * .3, -l * .34), (w * .3, -l * .34), (-w * .3, l * .34), (w * .3, l * .34)], .36)
# ---- 掘地者：两只手是铲子 ----
def spade(cv, h, a, t=1.): g = G(cv, h, -a, 1., t); g.plate([(-1.3, -.8), (1.3, -.8), (2.6, 1.2), (2.7, 4.6), (1.5, 7.4), (0, 8.8), (-1.5, 7.4), (-2.7, 4.6), (-2.6, 1.2)], ((.47, .41, .33), .2, 6, (.62, .56, .46), 1.3, 0), bev=1.2, puff=.35, round=.7, wear=1.6, seed=21); [g.line([(x, .8), (x * 1.25, 6.4 - abs(x))], (.20, .16, .13), .32, .75) for x in (-1.3, 0, 1.3)]
def clods(cv, L, sd): r = np.random.default_rng(sd); [cloth(cv, [spline([q + A([x, y]) * k * (1 + .3 * r.normal()) for x, y in ((-1, -.2), (-.3, -.9), (.7, -.7), (1.1, .2), (.3, .8), (-.7, .7))], 4, True)], A([.20, .15, .11]), .95 + .2 * r.random(), sd + i) for i, (q, k) in enumerate(L)]
def dig_b(cv, p):
    if p.get('part'): return
    q = p['ar'][1]; hip, up, sid, neck, *_ = fr(p); k = neck - up * 1.9 + sid * .5 + A([s(q[0]), c(q[0])]) * 6.4 * p.get('al', 1); spade(cv, k + A([s(q[1]), c(q[1])]) * (6.4 * p.get('al', 1) + 1.4), q[1], .58)
def dig_w(cv, p): E.wear_climb(cv, p); at = at_(p); clods(cv, [(at(10.4, -2.6), 1.5), (at(7.2, -3.), 1.8), (at(3.4, -2.8), 1.3), (at(11.6, .6), 1.1)], 5)
def dig_l(cv, n, L): a, k, h, *_ = L; v = h - k; spade(cv, h + v / np.hypot(*v) * 1.2, math.atan2(v[0], v[1]))
# ---- 吐雾者：胸口敞着，里头往外冒白气 ----
def fog_w(cv, p):
    at = at_(p); hole = spline([at(u, w) for u, w in ((9.6, 1.), (9.2, 4.6), (5.6, 5.8), (1.8, 5.), (1., 1.6), (5., -.4))], 7, True); q = cv.crop([hole], 3); m = q.mask(hole, soft=.8); q.over(q.ones() * A([.07, .05, .055], np.float32), m * .95); b = at(5.4, 3.2); q.over(q.ones() * A([.86, .90, .92], np.float32), np.clip(q.blob(*b, 3.6, 3.2, 0, 2) * 1.25 + .28 * q.noise(1.6, 9) - .15, 0, 1) * m * .85)
    cv.strands([[at(8.8 - 1.75 * j, -.6), at(8.3 - 1.75 * j, 3.2), at(8.9 - 1.75 * j, 6.2 - .25 * abs(j - 1.5))] for j in range(5)], (.72, .68, .60), .72, .34, .96); r = np.random.default_rng(3)
    if not p.get('part'):
        _, _, _, _, ha, o = fr(p); mo = o + A([c(ha), s(ha)]) * 2.8 + A([-s(ha), c(ha)]) * 1.6; L = [(b + A([3.4, -.6]), 2.6, .5), (b + A([6.6, -2.4]), 3.4, .34), (mo + A([1.6, .8]), 1.9, .55), (mo + A([4.4, .2]), 2.8, .36)]
        for (x, y), k, al in L: d = cv.crop([A([(x, y), (x, y)])], k * 2.2); d.over(d.ones() * A([.80, .85, .87], np.float32), np.clip(d.blob(x, y, k * 1.25, k, 0, 2) * 1.2 + .3 * d.noise(1.4, int(k * 10)) - .25, 0, 1) * al)
# ---- 尖啸唤尸者 ----
def queen_b(cv, p):
    _, up, sid, neck, ha, o = fr(p); at = at_(p); b = A([-c(ha), -s(ha)]); r = np.random.default_rng(8); cv.strands([[o + A([s(ha), -c(ha)]) * (2.6 - .3 * j) + b * (.4 + .24 * j), o + b * (3.6 + .16 * j), at(8. - .3 * j, -4.2 - .2 * j + r.normal(0, .3)), at(2.6 - r.random() * 3, -5.2 - .28 * j + r.normal(0, .5))] for j in range(12)], (.085, .07, .075), .85, .3, .96)
def queen_w(cv, p):
    at = at_(p); hip = fr(p)[0]; dn = abs(p['lean']) > 1. or p.get('part'); k = .45 if dn else 1.
    cloth(cv, [spline([at(6, -3.4), at(6, 3.6), at(-3 * k, 4.8), at(-11 * k, 7.2 * k), at(-17 * k, 6.4 * k), at(-15.4 * k, 3.), at(-18.6 * k, 1.), at(-15.8 * k, -1.4), at(-18.2 * k, -4.4 * k), at(-15.4 * k, -7.6 * k), at(-5 * k, -5.2)], 6, True)], hx('#4a1f24'), .95, 92, .6, hem=999 if dn else hip[1] + 11, blood=.35); [G(cv, at(10.4 - .5 * abs(j), j * 1.1 + .6), p['lean']).ball(0, 0, .62, .72, mat=BONE) for j in (-2, -1, 0, 1, 2)]      # 脖子上一串牙
def queen_h(cv, o, ha): cv.strands([[o + A([[c(ha), -s(ha)], [s(ha), c(ha)]]) @ A(q) for q in ((-1.6 + .4 * j, -4.1), (-3.4 + .15 * j, -2.4), (-3.8 + .3 * j, .6), (-3.6 + .5 * j, 5.4 - .4 * j))] for j in range(7)], (.085, .07, .075), .9, .25, .96)
# ---- 尸王卫队 ----
MARK = (.74, .70, .60)
def guard_w(cv, p):
    at = at_(p); L = p['lean']; _, _, _, _, ha, o = fr(p); h = G(cv, at(5.4, .6), L); h.plate([(-3.6, -5.6), (3.2, -6), (4.8, -2), (4.2, 3.4), (2.6, 6), (-3.2, 6), (-4.2, 0)], BLACK, bev=1.1, puff=.5, round=.9, wear=1.3, seed=51); h.line([(-4, 1.8), (0, 2.3), (4.4, 1.6)], (.03, .03, .035), .4, .8); h = G(cv, at(11., -2.6), L - .5); h.plate([(-4, 2), (-3.6, -2), (0, -3.8), (3.8, -1.6), (4.2, 2.2), (0, 3)], BLACK, bev=1.2, puff=.6, round=.8, wear=1.4, seed=52)
    if not p.get('part'): ghelm(cv, o, ha)
    d = G(cv, at(4.2, 8.4), L * .5); d.plate([(-3.6, -9.4), (0, -11.4), (3.8, -9.8), (4.4, 8.8), (0, 11.6), (-3.2, 9.6)], BLACK, bev=1.2, puff=.3, round=.9, wear=1.5, rust=.25, seed=53); d.line([(-3.2, -8.8), (0, -10.6), (3.4, -9.1), (4., 8.4), (0, 10.8), (-2.8, 9)], (.34, .33, .33), .35, .75)
    d.line([(-2.1, 1.4), (-2.3, -4.4), (-.9, -1.4), (.3, -5.4), (1.5, -1.3), (2.9, -4.2), (2.7, 1.5), (-2.1, 1.4)], MARK, .62, .92); d.line([(-1.9, 3.2), (2.6, 3.3)], MARK, .62, .92)      # 盾上的记号：一顶三个尖的冠
def ghelm(cv, o, ha): h = G(cv, o, ha); h.plate([(-4.2, 2.6), (-4., -2.2), (-1.8, -4.9), (1.4, -5.1), (3.6, -3.4), (4.2, -.4), (3.8, 2.8), (.6, 3.), (-1.4, 1.8)], BLACK, bev=1.4, puff=.5, round=.8, wear=1.3, seed=54); h.slot([(1.2, -1.5), (4.1, -1.), (4.1, -.2), (1.2, -.6)], (.03, .015, .015), .97); h.glow(3., -.8, .32, (.95, .30, .18)); h.plate([(-2.6, -4.6), (0, -7.2), (1.6, -6.6), (1.2, -4.9)], BLACK, bev=.6, puff=.3)
def guard_l(cv, n, L):
    *_, a2, k2, f = L
    for p0, p1, u, w, l in ((a2, k2, .55, 4.8, 6.4), (k2, f, .45, 4., 6.4)): v = p1 - p0; q = G(cv, p0 + v * u, math.atan2(v[1], v[0]) - math.pi / 2); q.plate(rect(-w / 2, -l / 2, w / 2, l / 2, .8), BLACK, bev=.9, puff=.45, round=.6, wear=1.4, seed=int(w * 9))
# ---- 尸犬：同一副关节，人的胳膊当前腿，身子横着 ----
FUR, TAN = hx('#37312c'), hx('#7d6246'); PAW = ((-1., -.5), (-.2, -.9), (.9, -.6), (2.1, -.1), (2.4, .5), (1.6, .85), (-.4, .9), (-1.1, .3)); DW_ = dict(ua=(1.75, 1.25), fa=(1.2, .82), th=(2.7, 1.6), sh=(1.35, .85))
def seg(cv, a, b, w0, w1, col, t, sd): m = a + (b - a) * .45; cloth(cv, [tube([[*a, w0], [*m, (w0 + w1) / 2 * 1.04], [*b, w1]])], col, t, sd, .3)
def paw(cv, e, d, t, sd): n = A([-d[1], d[0]]); cloth(cv, [spline([e + d * x + n * y for x, y in PAW], 5, True)], TAN, t * .8, sd, .1)
def dhead(cv, o, ha, jaw, sd=7):
    a = ha + .98; d = A([s(a), -c(a)]); n = A([-d[1], d[0]]); H = lambda x, y: o + d * x + n * y; j = .16 + .4 * jaw; dj = d * c(j) + n * s(j); nj = A([-dj[1], dj[0]])
    cloth(cv, [spline([H(-.9, -2.), H(-3.4, -4.6), H(-2.5, -.9)], 4, True)], FUR, .6, sd + 1, .2)      # 远的耳朵
    cloth(cv, [tube([[*H(.2, 1.3), 1.25], [*(H(.4, 1.3) + dj * 2.6), .95], [*(H(.4, 1.3) + dj * 4.9), .55]])], TAN, .8, sd + 2, .2, blood=.9); cv.strands([[H(.6, 1.) + dj * (1.4 + .8 * i) - nj * .4, H(.6, 1.) + dj * (1.5 + .8 * i) - nj * 1.5] for i in range(4)], (.80, .76, .64), .34, .1, .95)
    cloth(cv, [spline([H(-2.6, -.6), H(-1.6, -2.3), (H(.6, -2.2)), H(2.2, -1.3), H(5., -.95), H(5.9, -.2), H(5.6, .7), H(2.6, 1.1), H(0, 1.7), H(-2.2, 1.6)], 6, True)], FUR, 1.05, sd + 3, .3); cloth(cv, [spline([H(1.6, -.6), H(4.8, -.4), H(5.5, .5), H(2.4, 1.), H(.6, 1.2)], 5, True)], TAN, .95, sd + 4, .25, blood=.5); cv.strands([[H(2.3 + .8 * i, .8), H(2.4 + .8 * i, 1.9)] for i in range(4)], (.82, .78, .66), .36, .1, .95)
    cloth(cv, [spline([H(-1.4, -1.5), H(-3.2, -4.4), H(-.1, -2.3)], 4, True)], FUR, 1.15, sd + 5, .2); e = H(1.3, -.85); G(cv, H(5.6, -.35), 0).ball(0, 0, .55, .5, mat='dark'); cv.over(np.ones_like(cv.rgb) * A([.04, .03, .03], np.float32), cv.blob(*e, .72, .55, a) * .9); cv.strands([[e, e + A([.12, 0]), e + A([.24, 0])]], (.86, .82, .52), .34, .34, 1.)
def dbody(cv, at, t=1., tail=True):
    if tail: P = [at(-1.6, -.6), at(-4.4, -1.6), at(-7.2, .4), at(-9., 3.2)]; cloth(cv, [tube([[*P[0], 1.1], [*P[1], 1.15], [*P[2], .95], [*P[3], .3]])], FUR, .92, 31, .5)
    cloth(cv, [tube([[*at(-1.6, .2), 2.5], [*at(1.8, .1), 2.75], [*at(5, -.2), 2.5], [*at(8.6, .7), 3.7], [*at(11.2, .1), 2.6]])], FUR, 1., 32, .5); q = spline([at(u, w) for u, w in ((-1, 1.4), (3, 1.2), (5.4, .9), (8, 2.2), (10.8, 1.6), (10, 3.9), (7.6, 4.), (5, 2.1), (1.6, 2.5))], 6, True); cloth(cv, [q], TAN, .85, 33, .4)
    b = spline([at(u, w) for u, w in ((3.6, -1.7), (6.6, -2.2), (8.8, -.6), (7.2, 1.7), (4.4, 1.2))], 6, True); cloth(cv, [b], A([.30, .10, .085]), 1., 34, .2, blood=.6); cv.strands([[at(4.4 + 1.25 * i, -1.7), at(4.7 + 1.25 * i, 0), at(4.2 + 1.25 * i, 1.5)] for i in range(4)], (.70, .64, .54), .46, .22, .95)      # 肋条露在外头
def dog(cv, p):
    hip, up, sid, neck, ha, o = fr(p); at = at_(p); sh = neck - up * 1.9
    def leg(q, o, l1, l2, w, far, sd, hind): t = .58 if far else 1.; a, b = q; k = o + A([s(a), c(a)]) * l1; e = k + A([s(b), c(b)]) * l2; seg(cv, k, e, *w[1], TAN, t, sd, ); seg(cv, o, k, *w[0], FUR, t, sd + 1); f = max(-1.3, min(1.3, b * .5)); paw(cv, e, A([c(f), -s(f)]), t, sd + 2)
    F, Hd = (DW_['ua'], DW_['fa']), (DW_['th'], DW_['sh']); leg(p['ar'][1], sh + sid * 1.2, 6.4, 6.4, F, True, 50, 0); leg(p['lg'][1], hip + sid * .6, 8.6, 8.2, Hd, True, 54, 1); dbody(cv, at); leg(p['lg'][0], hip + sid * .2, 8.6, 8.2, Hd, False, 58, 1); cloth(cv, [tube([[*at(9.4, -.4), 3.], [*neck, 2.5], [*o, 1.9]])], FUR, 1.02, 40, .5); dhead(cv, o, ha, p['jaw']); leg(p['ar'][0], sh + sid * .6, 6.4, 6.4, F, False, 62, 0)
def dpart(cv, j):
    n = Z.PN[j]; far = n.endswith('F'); t = .58 if far else 1.; n = n.rstrip('F'); o = A([0., -9.]); y = lambda v: o + A([0, v])
    if n in ('uarm', 'thigh'): w = DW_['ua' if n == 'uarm' else 'th']; seg(cv, o, y(6.4 if n == 'uarm' else 8.6), *w, FUR, t, 51)
    elif n in ('farm', 'shin'): l = 6.4 if n == 'farm' else 8.2; seg(cv, o, y(l), *DW_['fa' if n == 'farm' else 'sh'], TAN, t, 50); paw(cv, y(l), A([1., 0.]), t, 52)
    elif n == 'torso': dbody(cv, lambda u, w=0.: A([w, 6. - u]) if 0 else A([-w * -1, 6. - u]))
    else: q = A([0., 5.]); h = A([0., 1.3]); cloth(cv, [tube([[*(q + A([0, .8])), 2.6], [*q, 2.5], [*h, 1.9]])], FUR, 1.02, 40, .5); dhead(cv, h, 0., .8)
def dogp(k):
    rr_ = Z.rr
    if k < 8: a = k / 8 * TAU; S, C = s(a), c(a); return dict(lean=1.47 + .03 * s(2 * a), hy=13.9 + .35 * abs(C), hd=-.35 + .06 * S, jaw=.5, lg=[(.42 + .34 * S, -.52 + .3 * S - .45 * max(0, C)), (.42 - .34 * S, -.52 - .3 * S - .45 * max(0, -C))], ar=[(-.08 - .42 * S, .10 - .3 * S - .7 * max(0, -C)), (-.08 + .42 * S, .10 + .3 * S - .7 * max(0, C))])
    if k < 16: a = k / 8 * TAU; h = lambda f, m, r, fo: (m + r * s(a + f), m + r * s(a + f) - .55 * (fo > 0) - fo * max(0, c(a + f)) if fo > 0 else m + r * s(a + f) + fo * max(0, c(a + f))); return dict(lean=1.45 + .22 * s(a + .5), hy=13.2 + 2. * max(0, s(a + 1.2)), hd=-.2 - .16 * s(a + .5), jaw=1., lg=[h(0, .25, .95, .7), h(-.45, .25, .95, .7)], ar=[h(2.6, .1, 1.05, -.95), h(2.1, .1, 1.05, -.95)])
    if k < 22: S = s((k - 16) / 6 * TAU); return dict(lean=.62, hy=13.6, hd=-.1, jaw=.9, lg=[(.8 + .35 * S, -.5 + .2 * S), (.3 - .4 * S, -.75 - .2 * S)], ar=[(2.1 + .5 * S, 2.5 + .3 * S), (1.9 - .5 * S, 2.3 - .3 * S)])
    if k < 26: S = s((k - 22) / 4 * TAU); return dict(lean=.34, hy=14.6, hd=.05, jaw=1.1, lg=[(.5, -.45), (.1, -.7)], ar=[(2.3 + .35 * S, 2.75 - .3 * S), (2.1 - .35 * S, 2.6 + .3 * S)])
    if k < 30: j = k - 26; return dict(lean=rr_(j, 0, .5, 2.2), hy=13, hd=rr_(j, 1, -.7, .3), jaw=.9, lg=[(rr_(j, 2, -.4, 1.4), rr_(j, 3, -1.4, .3)), (rr_(j, 4, -.9, .9), rr_(j, 5, -1.7, 0))], ar=[(rr_(j, 6, -.4, 1.7), rr_(j, 7, -.9, 1.4)), (rr_(j, 8, -1., 1.2), rr_(j, 0, -1.6, .6))])
    if k < 32: j = k - 30; return dict(lean=1.60 + .05 * j, hy=3.4, hd=.42 - .2 * j, jaw=.9, lg=[(1.38 - .3 * j, 1.12 + .2 * j), (1.1 + .2 * j, 1.42)], ar=[(1.3, 1.05 + .2 * j), (1.05 + .3 * j, 1.38)])
    S = s((k - 32) / 4 * TAU); return dict(lean=1.36 + .03 * S, hy=12.4, hd=.12 + .05 * S, jaw=.6, lg=[(.62, -.62), (.4, -.7)], ar=[(.05, .3), (-.1, .16)])
def jumpp(k):   # 跳着走：蹲下去，两条长腿一蹬
    if k < 16: f = (k % 8) / 8 * TAU; b = max(0., s(f)); q = min(1., max(0., s(f + .9))); fast = 1.25 if k > 7 else 1.; return dict(lean=.95 - .25 * b, hy=12.2 + 7.5 * b * fast, hd=-.85, jaw=1., lg=[(1.15 - 1.15 * q, -.95 + .55 * q), (1.0 - 1.35 * q, -1.05 + .45 * q)], ar=[(.35 + .9 * b, .5 + 1. * b), (.1 + .7 * b, .3 + .9 * b)])
    if k >= 32: S = S1(k); return dict(lean=.75, hy=11.4 + .5 * S, hd=-.75, jaw=1., lg=[(1.22, -1.0), (1.05, -1.1)], ar=[(.5 + .1 * S, .7), (.2 - .1 * S, .5)])
    p = dict(pose(k)); p['hy'] *= 1.12; return p
P0 = lambda k: dict(pose(k)); PB = lambda k: Z.brutep(k); PE = lambda e: lambda k: E.epose(e, k)
def pshield(k): p = E.epose(0, k); p['ar'] = [(.95 + .05 * S1(k), 1.7), (1.25, 1.55)] if k < 16 or k > 29 else p['ar']; return p
def pram(k): p = PB(k); return dict(p, lean=p['lean'] + (.34 if 8 <= k < 16 else .12), hd=p['hd'] + .1, ar=[(-.5 + .5 * s(k / 8 * TAU), -.2 + .4 * s(k / 8 * TAU)), (-.3 - .5 * s(k / 8 * TAU), .1)] if 8 <= k < 16 else p['ar'])
B_ = E.B_; BR = lambda **k: dict(BRUTE, **k)
# 名字：[号, 衣服, 身材, 腿长, 胳膊长, 姿势, 身后, 身前, 胳膊腿上, 头上（零件用）, 种子, 是不是大块头]
L_ = dict(
    dog=(2, None, BODY, 1., 1., dogp, None, None, None, None, 7, 0),
    fireman=(3, dict(top='#7a6840', bot='#6f5e3a', hair=None, sl=1, skin=3), BRUTE, 1., 1., PB, fire_b, fire_w, fire_l, fhat, 191, 1),
    split=(4, dict(top='#6f5f52', bot='#33323a', hair=None, sl=0, skin=3), BR(tor=(5.2, 6., 6.4, 4.4)), 1., 1., PB, split_b, split_w, None, None, 292, 1),
    shield=(5, dict(top='#5b5548', bot='#35363c', hair='#241f1c', sl=1, skin=1), B_(leg=(2.7, 2.1, 1.6), arm=(1.8, 1.5, 1.1), tor=(3.4, 3.5, 4.3, 3.6)), 1., 1., pshield, None, shield_w, None, None, 393, 0),
    bomb=(6, dict(top='#4b4438', bot='#393a35', hair='#1f1a18', sl=0, skin=2), B_(), 1., 1., P0, bomb_b, bomb_w, None, None, 494, 0),
    ram=(7, dict(top='#8f7f70', bot='#2f2d33', hair=None, sl=0, skin=3), BR(tor=(5.2, 6.8, 8., 6.2), leg=(4.2, 3.2, 2.4), head=.86), 1., 1., pram, None, ram_w, None, brow, 595, 1),
    dig=(8, dict(top='#5a4c3a', bot='#41382c', hair=None, sl=0, skin=3), B_(leg=(2., 1.5, 1.1), arm=(1.9, 1.7, 1.35), tor=(2.4, 2.7, 4., 3.1), head=.95, hand=1.2), 1.02, 1.3, PE(2), dig_b, dig_w, dig_l, None, 696, 0),
    fog=(9, dict(top='#69717a', bot='#3a4048', hair='#8f9296', sl=0, skin=0), B_(tor=(3.4, 4., 4.8, 3.6), head=1.04), 1., 1., PE(3), None, fog_w, None, None, 797, 0),
    jump=(10, dict(top='#6b3f35', bot='#2f3b45', hair='#201c1a', sl=0, skin=1), B_(leg=(2.7, 1.8, 1.15), arm=(1.3, 1.05, .8), tor=(2.6, 2.6, 3.3, 2.7), head=.98), 1.34, .92, jumpp, None, None, None, None, 898, 0),
    armor2=(11, dict(top='#5d564e', bot='#28292d', hair=None, sl=0, skin=2), BR(tor=(5.2, 6.8, 8., 6.), leg=(4.2, 3.2, 2.4), head=.86), 1., 1., pram, None, arm2_w, arm2_l, visor, 995, 1),
    queen=(12, dict(top='#46222a', bot='#331a20', hair='#151113', sl=1, skin=0, dress=1), B_(leg=(1.9, 1.45, 1.1), arm=(1.3, 1.05, .8), tor=(2.3, 2.6, 3.9, 2.9), head=1.1, hand=1.4), 1.14, 1.3, PE(1), queen_b, queen_w, None, queen_h, 1096, 0),
    guard=(13, dict(top='#2a2c31', bot='#232428', hair=None, sl=1, skin=2), B_(leg=(2.9, 2.3, 1.7), arm=(2., 1.7, 1.25), tor=(3.6, 3.7, 4.5, 3.8)), 1.02, 1., pshield, None, guard_w, guard_l, ghelm, 1197, 0))
def one(q):
    n, k = q; i, v, B, ll, al, ps, bh, wr, lb, hd, sd, br = L_[n]; K = KB if br else KN; cv = Canvas((-30, -48, 30, 12.4), K * UP, 3); p = dict(ps(k)); p.setdefault('ll', ll); p.setdefault('al', al); p['ll'], p['al'] = (p['ll'], p['al']) if n == 'queen' and 0 else (ll, al)
    if n == 'dog': dog(cv, p); return down(cv, round(60 * K))
    bh and bh(cv, p); draw(cv, v, p, B, sd, brute=bool(br)); wr and wr(cv, p); lb and lb(cv, n, limbs(p, br)); n == 'queen' and queen_h(cv, fr(p)[5], fr(p)[4]); return down(cv, round(60 * K))
def onep(q):
    n, j = q; i, v, B, ll, al, ps, bh, wr, lb, hd, sd, br = L_[n]; K = KB if br else KN; m = round(Z.PC * K); cv = Canvas((-Z.PC / 2, -Z.PC / 2, Z.PC / 2, Z.PC / 2 + .5), m * UP / Z.PC, 3)
    if n == 'dog': j < 10 and dpart(cv, j); return down(cv, m)
    if j == 10: wr and wr(cv, dict(lean=0., hy=-5.75, hd=0., jaw=.6, lg=[(0., 0.)] * 2, ar=[(0., 0.)] * 2, part=1)); return down(cv, m)
    part(cv, v, B, sd, Z.PN[j], False, bool(br)); nm = Z.PN[j]; o = A([0., -9.])
    if j == 0 and hd: hd(cv, A([0., 1.3]) + (A([3.4, -.4]) if br else 0), 0.)
    if lb:
        far = nm.endswith('F'); nm = nm.rstrip('F'); z = o + A([0, 40.]); L = None
        if nm == 'farm': L = [o, o, o + A([0, 6.4]), z, z, z]
        elif nm == 'thigh': L = [z, z, z, o, o + A([0, 8.6]), o + A([0, 8.6])]
        elif nm == 'shin': L = [z, z, z, o, o, o + A([0, 8.2])]
        if L is not None: lpart(cv, n, nm, L, .6 if far else 1.)
    return down(cv, m)
def lpart(cv, n, nm, L, t):   # 零件上只画这一节的东西
    if n == 'dig': nm == 'farm' and spade(cv, L[2] + A([0, 1.2]), 0., t); return
    g = L_[n][8]; a, k, h, a2, k2, f = L; far = A([500., 500.]); g(cv, n, [far, k if nm == 'farm' else far, h if nm == 'farm' else far + A([0, 6.]), a2 if nm == 'thigh' else far, (k2 if nm in ('thigh', 'shin') else far + A([0, 8.])), f if nm == 'shin' else (k2 if nm == 'thigh' else far) + A([0, 300.])])
def hat(cv, o, a): h = G(cv, o, a); h.plate([(-5.2, 1.5), (-4.2, -.1), (-3.9, -2.6), (-2, -4.7), (.8, -5.), (3., -3.6), (3.9, -1.4), (4.9, -.1), (4.7, .7), (-2.4, 1.2)], OLIVE, bev=1.7, puff=.5, round=.7, wear=1.5, rust=.25, seed=9); h.line([(-4.4, .4), (0, .5), (4.2, -.3)], (.09, .10, .07), .3, .6); h.slot([(x - 1.3 + .5 * c(t), -2.6 + .5 * s(t)) for x in (0,) for t in np.linspace(0, 6.28, 10)], (.03, .025, .02), .9); cv.strands([[(o[0] + x, o[1] + y) for x, y in ((-1.6, .9), (-.4, 2.6), (1.2, 3.4))]], (.16, .12, .09), .4, .3, .9)
def helm(): m = round(14 * KN); cv = Canvas((-7, -7, 7, 7.4), m * UP / 14, 3); hat(cv, (0, 0), 0.); return down(cv, m)   # 守军的钢盔，戴在普通丧尸头上：原点在头中间
def mound():  # 掘地者在底下拱：一溜鼓起来的土
    im = []
    for f in range(4):
        cv = Canvas((-30, -16, 30, 4), KN * UP, 3); r = np.random.default_rng(40 + f); pr = lambda x: 7.6 * math.exp(-((x - 3) / (8. if x > 3 else 14.)) ** 2); X = np.linspace(-26, 20, 30); top_ = [(x, -max(.1, pr(x) * r.uniform(.82, 1.12))) for x in X]; cloth(cv, [[*top_, (20, 1.1), (6, 2.1), (-10, 1.9), (-26, 1.1)]], A([.185, .145, .11]), 1., 280 + f, .62)
        for i in range(34): x = r.normal(1, 10); k = r.uniform(.4, 1.25) * (1 if i > 6 else 1.6); q = A([x, -pr(x) * r.uniform(.2, 1.02) + .6]); cloth(cv, [spline([q + A([a, b]) * k * (1 + .22 * r.normal()) for a, b in ((-1, -.1), (-.4, -.8), (.6, -.75), (1.1, .1), (.4, .7), (-.7, .6))], 4, True)], A([.20, .158, .12]) * r.uniform(.75, 1.15), 1., 300 + f * 40 + i, .3)
        im.append(down(cv, round(60 * KN), round(20 * KN)))
    return im
def floaty(q=0):   # 飘尸：肚子胀得像气球，手脚往外支着、往下耷拉。原点在肚子中间
    cv = Canvas((-22, -26, 22, 30), round(44 * KN) * UP / 44, 3); w = .12 * (1 if q else -1); p = dict(lean=.1, hy=-7., hx=-.6, hd=-.28 + w * .6, jaw=1., lg=[(.42 + w, -.1 - w), (-.12 - w, -.55 + w)], ar=[(1.75 + w, 1.15 - w), (-1.25 - w, -.7 + w)]); v = dict(Z.GV, top='#5f5d49', bot='#34373d', hair='#2a2420'); B = dict(Z.GB, tor=(3.4, 5., 5.2, 3.4), arm=(1.9, 1.7, 1.35), leg=(2.5, 2., 1.5))
    draw(cv, v, p, B, 33, gas=True); P = [(9.6 * math.cos(t) * (1 + .04 * math.sin(3 * t + 1)) + .4, 8.6 * math.sin(t) * (1 + .05 * math.sin(2 * t)) + 1.6) for t in np.linspace(0, 2 * math.pi, 26)[:-1]]; sk = Z.SK[4] * A([.80, .84, .66]); cloth(cv, [spline(P, 3, True)], sk, 1., 471, .22, skin=True, blood=.12, under=.9)
    cloth(cv, [spline([(-8.4, -2.6), (-5.6, -6.6), (0, -8.4), (5.4, -6.9), (8.6, -3.), (6.4, -3.6), (4.6, -1.7), (2., -3.4), (-.4, -1.4), (-3., -3.6), (-5.6, -1.6)], 3, True)], hx('#5f5d49'), 1., 482, .55, under=.6); cloth(cv, [spline([(-7.8, 6.4), (-3.6, 7.6), (.6, 6.6), (5., 7.8), (8., 6.), (5.6, 9.4), (.4, 10.8), (-5., 9.6)], 3, True)], hx('#34373d'), 1., 483, .5, under=.5)
    r = np.random.default_rng(8)
    for _ in range(9): a = r.uniform(-.6, 3.6); x, y = .4 + 3 * math.cos(a), 2.4 + 2.4 * math.sin(a); L = [(x, y)]; [L.append((L[-1][0] + 1.5 * math.cos(a + r.normal(0, .5)), L[-1][1] + 1.3 * math.sin(a + r.normal(0, .5)))) for _ in range(3)]; cv.strands([L], (.25, .23, .30), .42, .1, .5)
    draw(cv, v, dict(p, hy=p['hy'] + 16.5), B, 33, gas=True, only='head'); return down(cv, round(44 * KN), round(56 * KN))
def tight(a):
    ys, xs = np.nonzero(a[..., 3] > 3)
    if not len(ys): return None
    y0, y1, x0, x1 = max(0, ys.min() - 1), min(a.shape[0], ys.max() + 2), max(0, xs.min() - 1), min(a.shape[1], xs.max() + 2); return a[y0:y1, x0:x1], int(x0), int(y0)
def job(q): return q, (one if q[0] == 'f' else onep)(q[1:]) if q[0] != 'x' else dict(helm=helm, mound=mound, float=lambda: [floaty(i) for i in (0, 1)])[q[1]]()
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8'); t = time.time(); look = sys.argv[1] if len(sys.argv) > 1 else None; N = sys.argv[2].split(',') if len(sys.argv) > 2 else list(L_)
    if look:
        KS = (0, 3, 9, 13, 17, 23, 27, 30, 32, 34); J = [('f', n, k) for n in N for k in KS] + [('p', n, j) for n in N for j in range(11)] + [('x', 'helm', 0), ('x', 'mound', 0)]
        with Pool(min(12, len(J))) as P: R = dict(P.imap_unordered(job, J, 2))
        W = Image.new('RGB', (10 * 170 + 260, len(N) * 170 + 60), (112, 112, 108))
        for y, n in enumerate(N):
            for x, k in enumerate(KS): a = Image.fromarray(R[('f', n, k)], 'RGBA'); a = a.resize((170, 170), 1); W.paste(a, (x * 170, y * 170), a)
            for j in range(11): a = Image.fromarray(R[('p', n, j)], 'RGBA').resize((62, 62), 1); W.paste(a, (1700 + j % 4 * 64, y * 170 + j // 4 * 56), a)
        a = Image.fromarray(R[('x', 'helm', 0)], 'RGBA'); W.paste(a, (10, len(N) * 170 + 10), a); [W.paste(Image.fromarray(a, 'RGBA'), (100 + i * 160, len(N) * 170 + 6), Image.fromarray(a, 'RGBA')) for i, a in enumerate(R[('x', 'mound', 0)])]; W.save(look, quality=93); print(round(time.time() - t, 1), '秒'); sys.exit()
    J = [('f', n, k) for n in L_ for k in range(36)] + [('p', n, j) for n in L_ for j in range(11)] + [('x', 'helm', 0), ('x', 'mound', 0), ('x', 'float', 0)]
    with Pool(12) as P: R = dict(P.imap_unordered(job, J, 2))
    it = [(q, a) for q, a in R.items() if q[0] != 'x'] + [(('x', 'helm', 0), R[('x', 'helm', 0)])] + [(('x', 'mound', i), a) for i, a in enumerate(R[('x', 'mound', 0)])] + [(('x', 'float', i), a) for i, a in enumerate(R[('x', 'float', 0)])]; it = [(q, a.shape, tight(a)) for q, a in it]; it.sort(key=lambda q: -(q[2][0].shape[0] if q[2] else 0)); W = 2560; x = y = row = 0; pos = []; O = {}
    for q, sh, z in it:
        if z is None: O[q] = 0; continue
        a, x0, y0 = z; h, w = a.shape[:2]
        if x + w + 2 > W: x = 0; y += row + 2; row = 0
        pos.append((a, x, y)); O[q] = [x, y, w, h, x0, y0]; x += w + 2; row = max(row, h)
    M = np.zeros((y + row, W, 4), np.uint8)
    for a, x, y in pos: M[y:y + a.shape[0], x:x + a.shape[1]] = a
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'foe2'); Image.fromarray(M, 'RGBA').save(out + '.webp', quality=86, alpha_quality=92, method=5); print(M.shape, os.path.getsize(out + '.webp') // 1024, 'KB', round(time.time() - t, 1), '秒')
    json.dump(dict(k={n: dict(i=q[0], n=round(60 * (KB if q[11] else KN)), c=round(Z.PC * (KB if q[11] else KN)), f=[O[('f', n, k)] for k in range(36)], p=[O[('p', n, j)] for j in range(11)], pose=[Z.joints(q[5](k), bool(q[11])) for k in range(36)], cx=[.0, 3.6] if n == 'dog' else [-.4, 7.4] if q[11] else [-.65, 4.4]) for n, q in L_.items()}, helm=dict(n=round(14 * KN), r=O[('x', 'helm', 0)]), mound=[O[('x', 'mound', i)] for i in range(4)], mn=[round(60 * KN), round(20 * KN)], float=[O[('x', 'float', i)] for i in (0, 1)], fn=[round(44 * KN), round(56 * KN)]), open(out + '.json', 'w'), separators=(',', ':'))
