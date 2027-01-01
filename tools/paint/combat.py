"""上墙打仗用的帧。每把枪一套：瞄准的角度画成一排；架在地上的（三脚架、炮座、炮身）单独出图，游戏里自己转。
T 是每把枪怎么拿。加一把新枪：arms2.py 里画上，T 里加一行，重跑 bake.py。
jobs() 给 bake.py 用；muzzles() 算每把枪枪口在哪，写进 src/muzzle.js。角度在这儿是往下为正，到游戏里反过来。"""
import math, numpy as np
import arms, units
from arms3 import *
import arms2, arms3, arms4, arms5, arms6, arms7; from arms4 import *; from arms5 import *; from arms6 import *; from arms7 import *
MODS = (arms, arms2, arms3, arms4, arms5, arms6, arms7)
from units import rot, draw, aimed, aimed_up, bags, FK, HK, A, D
from poses import duck, idle, MORTAR, tail
s, c, pi = math.sin, math.cos, math.pi
NP = {k: np.linspace(*v) for k, v in dict(rifle=(-.56, .88, 10), lmg=(-.12, .86, 8), hmg=(-.22, .86, 7), fire=(-.1, 1.16, 7), snipe=(-.08, .60, 5), aa1=(-1., .5, 7), tube=(-.05, .75, 5), pistol=(-.56, .88, 10)).items()}
BIG = (-112, -150, 160, 44); WIDE = (-150, -120, 190, 84); STD = (-112, -152, 100, 12)
# 名字 → 图, 种类, 戴第几代的盔, 怎么拿：q 放大多少，sup 托着的手在枪上哪儿，sy 托着的手多低，grip 扣扳机的手
P3 = dict(q=1.26, sup=15.4, sy=1.4, grip=(.2, 5.4)); T = dict(
    gew98=('rifle1', 'rifle', 1, dict(q=HK, sup=13, sy=2.6, grip=(-3.4, 3.2))), m1=('rifle2', 'rifle', 2, dict(q=HK, sup=14.4, sy=3, grip=(-3.4, 3.8))), stg44=('stg44', 'rifle', 2, dict(P3, q=1.2, sup=20, sy=2.6)), akm=('akm', 'rifle', 2, dict(P3, q=1.2, sup=19, sy=2.6)), m4a1=('rifle3', 'rifle', 3, P3),
    lewis=('lmg1', 'lmg', 1, dict(sup=12, sy=3.4, up=(-3, -7))), bren=('lmg2', 'lmg', 2, dict(sup=11, sy=3.2)), mg42=('mg42', 'lmg', 2, dict(sup=12, sy=3.4)), pkm=('pkm', 'lmg', 2, dict(sup=13, sy=3.4)), m249=('lmg3', 'lmg', 3, dict(sup=15.4, sy=1.6)),
    vickers=('hmg1', 'hmg', 1, dict(h=-29)), m2=('hmg2', 'hmg', 2, dict(h=-29)), kpv=('kpv', 'hmg', 2, dict(h=-29, pod=pod_kpv)), m134=('hmg3', 'hmg', 2, dict(h=-28)), gau19=('gau19', 'hmg', 3, dict(h=-28, pod=pod_gau)), mk19=('mk19', 'hmg', 3, dict(h=-28, pod=pod_mk19)),
    stick=('gren1', 'stick', 1, {}), rg=('gren2', 'rg', 2, {}), m79=('m79', 'lob', 2, dict(q=1.2, sup=16, sy=2.6, box='crate3')), m32=('gren3', 'lob', 3, dict(q=1.36, sup=17.4, sy=5, box='crate3')), rpg7=('rpg7', 'tube', 2, dict(q=1.12, sup=12.6, sy=3, box='rockets')), rpoa=('rpoa', 'tube', 3, dict(q=1.1, sup=21.8, sy=5, box='tubes')),
    grof=('fire1', 'fire', 1, {}), m2f=('fire2', 'fire', 2, {}), lpo=('lpo', 'fire', 2, {}),
    gew98s=('snipe1', 'snipe', 1, dict(at=(25., -19.), grip=(-3.4, 3.2))), ptrd=('snipe2', 'snipe', 2, dict(at=(23., -17.), grip=(0, 5))), svd=('svd', 'snipe', 2, dict(at=(24., -18.), grip=(0, 5), bag=1)), m82=('snipe3', 'snipe', 3, dict(at=(23., -17.), grip=(0, 5))), ntw=('ntw', 'snipe', 3, dict(at=(22., -17.), grip=(0, 5))),
    pdr2=('aa1', 'aa1', 1, {}), flak38=('aa2', 'crew', 2, dict(at=80, up=12, k=FK)), bofors=('bofors', 'crew', 2, dict(at=78, up=0, k=1.45)), zu23=('zu23', 'crew', 2, dict(at=80, up=0, k=1.45)), gdf=('gdf', 'crew', 2, dict(at=80, up=0, k=1.4)), cram=('aa3', 'cram', 3, dict(at=88, up=0, k=FK * 1.28)),
    stokes=('mort1', 'mortar', 1, {}), grw34=('grw34', 'mortar', 2, {}), pm38=('mort2', 'mortar', 2, dict(k=1.08)), vasilek=('vasilek', 'clip', 2, {}), m252=('mort3', 'mortar', 3, {}), m120=('m120', 'mortar', 3, {}))
part = lambda n: GUNS.get(n) or next(getattr(m, n) for m in MODS[1:] if hasattr(m, n))
# 12-26 加的，一个兵种一张小图（art/u_*.webp），游戏里有了哪把才装哪张；老的都在 units 那张里
NEW = dict(
    rifle=dict(leef=('leef', 'rifle', 2, dict(q=HK, sup=14, sy=2.6, grip=(-5, 3.6))), fal=('fal', 'rifle', 2, dict(P3, q=1.2, sup=20, sy=2.6)), qbz95=('qbz95', 'rifle', 3, dict(P3, sup=18.6, sy=2.6)), hk416=('hk416', 'rifle', 3, dict(P3, sup=20, sy=2.6)), fg42=('fg42', 'rifle', 2, dict(P3, q=1.2, sup=20.6, sy=2.6, grip=(-2.6, 5))), an94=('an94', 'rifle', 3, dict(P3, q=1.2, sup=19, sy=3)), g43=('g43', 'rifle', 2, dict(q=HK, sup=16, sy=2.8, grip=(-3.4, 3.8))), m2c=('m2c', 'rifle', 2, dict(q=HK, sup=18, sy=2, grip=(-3.2, 3.6))), m14=('m14', 'rifle', 2, dict(q=HK, sup=20, sy=3, grip=(-3.4, 3.8)))),
    smg=dict(mp18=('mp18', 'rifle', 1, dict(q=HK, sup=12.4, sy=2.8, grip=(-5, 4))), w1897=('w1897', 'rifle', 1, dict(q=HK, sup=26, sy=3.4, grip=(-6, 2.4))), m1928=('m1928', 'rifle', 2, dict(P3, q=1.2, sup=19.6, sy=5, grip=(-1, 5.4))), mp40=('mp40', 'rifle', 2, dict(P3, q=1.24, sup=11, sy=5)), ppsh=('ppsh', 'rifle', 2, dict(P3, q=1.2, sup=11, sy=4, grip=(-5, 4))), mp5=('mp5', 'rifle', 3, dict(P3, q=1.34, sup=15.6, sy=2.8, grip=(-.4, 5.4))), m1014=('m1014', 'rifle', 3, dict(P3, q=1.22, sup=21, sy=4)), p90=('p90', 'rifle', 3, dict(P3, q=1.4, sup=9, sy=5, grip=(-1.6, 5))), aa12=('aa12', 'rifle', 3, dict(P3, q=1.22, sup=19, sy=2.6)), ks23=('ks23', 'rifle', 2, dict(q=HK, sup=21, sy=4.2, grip=(-6, 3)))),
    lmg=dict(zb26=('zb26', 'lmg', 1, dict(sup=11, sy=3.2)), dp27=('dp27', 'lmg', 2, dict(sup=12, sy=3, up=(-3, -5))), m60=('m60', 'lmg', 2, dict(sup=17, sy=3.2)), qjy88=('qjy88', 'lmg', 3, dict(sup=18, sy=2.4)), bar=('bar', 'lmg', 2, dict(sup=18, sy=3.2))),
    hmg=dict(maxim10=('maxim10', 'hmg', 1, dict(h=-30, pod=pod_maxim)), dshk=('dshk', 'hmg', 2, dict(h=-32, pod=pod_dshk)), qjz89=('qjz89', 'hmg', 3, dict(h=-29.6, pod=pod_qjz)), m45=('m45', 'hmg', 2, dict(h=-30, pod=pod_m45))),
    gren=dict(mills=('mills', 'stick', 1, {}), pzf100=('pzf100', 'tube', 2, dict(q=1.14, sup=11, sy=0, box='pzfs', dy=13)), ags17=('ags17', 'hmg', 2, dict(h=-29.6, pod=pod_ags)), qlz87=('qlz87', 'hmg', 3, dict(h=-30.4, pod=pod_qlz)), carlg=('carlg', 'tube', 3, dict(q=1.1, sup=19, sy=4, box='rounds84'))),
    fire=dict(type41=('type41', 'fire', 2, {}), m202=('m202', 'tube', 2, dict(q=1.02, sup=15, sy=7, box='rockets66')), livens=('livens', 'fire', 1, {}), mosin=('mosin', 'snipe', 2, dict(at=(25., -19.), grip=(-3.4, 3.2))), awm=('awm', 'snipe', 3, dict(at=(24., -17.4), grip=(0, 5))), lahti=('lahti', 'snipe', 2, dict(at=(24., -17.4), grip=(0, 6)))),
    aa=dict(flak36=('flak36', 'crew', 2, dict(at=80, up=0, k=1.35)), s60=('s60', 'crew', 2, dict(at=80, up=0, k=1.35)), pj11=('pj11', 'cram', 3, dict(at=98, up=0, k=1.5))),
    # 防空机枪：站着握把手的走 aa1（gx 是把手离转轴多远），坐着摇的走 crew
    aamg=dict(lewis2=('lewis2', 'aa1', 1, dict(at=62., k=1.3, gx=-28)), max4m=('max4m', 'aa1', 2, dict(at=66., k=1.3, gx=-32)), qjg02=('qjg02', 'aa1', 3, dict(at=66., k=1.3, gx=-36)), t93=('t93', 'crew', 2, dict(at=80, up=0, k=1.4)), zpu2=('zpu2', 'crew', 2, dict(at=80, up=0, k=1.4)), vz53=('vz53', 'crew', 2, dict(at=80, up=0, k=1.4)), zpu4=('zpu4', 'crew', 2, dict(at=82, up=0, k=1.4))),
    ig=dict(m1916=('m1916', 'gun', 1, dict(at=66, up=0, k=1.3)), t92=('t92', 'gun', 2, dict(at=72, up=0, k=1.3)), leig18=('leig18', 'gun', 2, dict(at=76, up=0, k=1.3)), zis3=('zis3', 'gun', 2, dict(at=78, up=0, k=1.2)), m40rr=('m40rr', 'gun', 2, dict(at=104, up=0, k=1.12)), nap12=('nap12', 'gun', 1, dict(at=96, up=0, k=1.25)), ontos=('ontos', 'gun', 2, dict(at=94, up=0, k=1.15))),
    mort=dict(m2_107=('m2_107', 'mortar', 2, {}), amos=('amos', 'clip', 3, {})))
T['c96'] = ('c96', 'pistol', 1, dict(q=1.5))      # 谁都有的那把手枪，跟老的几把放一张图
for m in (arms5, arms6, arms7):
    for k, d in m.take(type('C', (), dict(globals()))).items(): NEW.setdefault(k, {}).update(d)
GROUP = {i: k for k, d in NEW.items() for i in d}; [T.update(d) for d in NEW.values()]
def base_of(n): return next(getattr(m, n + '_b') for m in MODS if hasattr(m, n + '_b'))
HP = A([62., -59.4])                                # 重机枪的转轴
def pivot(id): # 防空炮的转轴
    n, kind, _, o = T[id]; return A([o.get('at', 66.), arms.AAY[n] * o.get('k', FK)]) if kind == 'aa1' else A([o['at'], arms.AAY[n] * o['k'] - o['up']])
MX = 26                                             # 迫击炮座板在脚前头多远
# ---------- 端着打的 ----------
def rifle(id, a, rec=0): n, _, _, o = T[id]; return aimed_up(aimed(n, a, o['sup'], rec, q=o['q'], sup_y=o['sy'], grip=o['grip']), -1, -2)
def lmg(id, a, rec=0):
    n, _, _, o = T[id]; rise = 46 * (s(a) - s(.1)); hy = max(-31, min(-13.4, -15.4 - rise)); return aimed_up(aimed(n, a, o['sup'], rec, low=(hy + 21) / 9, sup_y=o['sy'], grip=(-.3, 5.4), behind=[lambda cv: bags(G(cv, (74, 0), 0, 1.24), 2)]), -4 + o.get('up', (0, 0))[0], -6 + o.get('up', (0, 0))[1])
def hmg(id, a, rec=0):
    H = HP + rot((T[id][3]['h'] - 2 * rec, -3), a); hx, hy = -10 + (H[0] - 33) * .45, -21.5 - 9 * max(0, a - .14) + 6 * max(0, .14 - a)
    return dict(hx=hx, hy=hy, lean=.17 + .24 * a, bend=.05, fn=(-16, 0), ff=(12, -3.4), an=tuple(H + (1.5, 1.6)), af=tuple(H + (4.5, -2.)), han=D(a) + 6, haf=D(a) - 6, grip=1., hr=10 + 26 * a, hdx=2 - rec, hdy=2 - 2 * rec, eye=.82 if not rec else .55, ear=6 + 10 * rec, tail=tail(hx, hy, .15 + .1 * rec, .5))
def stand_livens(cv): g = G(cv, (0, 0)); g.rod([(52, -46), (46, -20), (40, -1)], [2., 1.8, 1.7], 'steel'); g.rod([(52, -46), (60, -20), (68, -1)], [2., 1.8, 1.7], 'steel'); [g.plate(rect(x - 6, -2.6, x + 6, .6), 'steel', bev=.8, round=.8, rust=.2) for x in (40, 68)]
def fire(id, a, j=0): # 喷起来抖
    i = dict(grof=1, m2f=2, lpo=4, livens=5, type41=6)[id]
    if i < 4: p = units.flame(i, a)
    elif i == 5: # 利文斯：罐子摞在身后，喷管架在叉架上
        q = 1.1; O = A([32., -57.]); g = lambda x, y: O + rot((x * q, y * q), a); p = units.flame(1, a); e = g(-24, 12); p.update(an=tuple(g(-6, 5)), af=tuple(g(12, 6)), behind=[lambda cv: tank_livens(G(cv, (-66, 0), 0, .92)), lambda cv: arms.hose(G(cv, (0, 0)), [(-48, -34), (-30, -42), (-14, -30), tuple(e)], 2.1), stand_livens], hold=[draw('livens', O, a, q)])
    elif i == 6:
        q = 1.14; O = A([30., -57.]); g = lambda x, y: O + rot((x * q, y * q), a); p = units.flame(2, a); e = g(-14, 0); p.update(an=tuple(g(-1, 1)), af=tuple(g(18, 1)), behind=[lambda cv: pack41(G(cv, (-22, -51), .06, 1.04))], hold=[lambda cv: arms.hose(G(cv, (0, 0)), [(-33, -37), (-30, -25), (-16, -17), (2, -22), (10, -38), tuple(e)], 1.5), draw('type41', O, a, q)])
    else:
        q = 1.12; O = A([29., -56.]); g = lambda x, y: O + rot((x * q, y * q), a); hx, hy = -9, -20.5; e = g(-21, 4); p = dict(hx=hx, hy=hy, lean=.04, bend=.06, fn=(-17, 0), ff=(13, -3.4), an=tuple(g(.2, 6)), af=tuple(g(20, 2.4)), han=D(a) - 20, haf=D(a) - 34, grip=1., hr=8 + 14 * a, hdx=0, hdy=2, eye=.85, ear=8, tail=tail(hx, hy, .1, .5), behind=[lambda cv: pack_lpo(G(cv, (-22, -51), .06, 1.02))], hold=[lambda cv: arms.hose(G(cv, (0, 0)), [(-33, -37), (-30, -25), (-16, -17), (-4, -24), tuple(e)], 1.5), draw('lpo', O, a, q)], straps=1, gear=0)
    w = .9 if j else -.4; p['hdx'] += w; p['hx'] -= w * .5; p['eye'] = .62 if j else .85; p['ear'] = 8 + 8 * j; return p
def pistol(id, a, rec=0): # 两只手伸直了端着：一只攥握把，一只从下头托弹仓
    k = T[id][3]['q']; lean = .07 + .10 * a; hx, hy = -6 - rec, -22; sh = A([hx + 16.5 + 26 * lean, hy - 47.5 + 9 * lean]); e = a - .16 * rec; H = sh + (0, 1) + rot((26 - 3 * rec, 0), a); O = H + rot((6.4 + 4.1 * k, .8 - 3.3 * k), e); d = D(e)
    return dict(hx=hx, hy=hy, lean=lean, bend=.05, fn=(-13, 0), ff=(12, -3.4), hr=6 + 30 * a, hdx=0, hdy=1, eye=.9 if not rec else .5, ear=6 + 12 * rec, an=tuple(H), han=d, af=tuple(H + rot((7.5, 2.4), e)), haf=d - 14, grip=1., hold=[draw(T[id][0], O, e, k)], tail=tail(hx, hy, .12, .5), O=O)
def snipe(id, a, rec=0):
    n, _, _, o = T[id]; q = 1.12; O = A(o['at']); g = lambda x, y: O + rot((x * q, y * q), a); hx, hy = -50, -22
    return dict(hx=hx, hy=hy, lean=1.12, bend=.18, hr=6 + 14 * a + 0 * rec, hdx=-3 - 2.4 * rec, hdy=-8 - 1.5 * rec, eye=.5 if rec else .75, ear=10, fn=(-44, 0), rn=0, ff=(-34, -3.4), rf=0, an=tuple(g(*o['grip'])), af=tuple(g(14, 3.2)), han=D(a) - 14, haf=D(a) - 24, grip=1., hold=[draw(n, O, a, q)],
        tail=[(hx - 2, -19, 5.4), (hx - 12, -13, 5.1), (hx - 24, -6.4, 4.6), (hx - 38, -3.6, 4), (hx - 53, -2.6, 3.2), (hx - 65, -4, 2.4), (hx - 74, -9.5, 1.6), (hx - 78, -18, 1)], behind=[])
def rockets(g): # 一箱火箭弹，头朝上
    for i in range(3): h = g.sub(-7 + i * 7, -14, -1.57); h.cyl(-4, 3, 2.7, mat=GREEN, seed=i); h.cyl(3, 9, 2.6, 1.1, mat=GREEN); h.cyl(8.6, 11, .9, mat='brass')
    g.plate(rect(-14, -14, 14, 0), 'birch', bev=.9, round=.6, seed=8); g.plate(rect(-14.6, -14.6, 14.6, -11), 'birch', bev=.7, round=.4, seed=9); g.plate(rect(-14.6, -3.6, 14.6, 0), 'birch', bev=.7, round=.4, seed=10)
def tubes(g): # 靠着放的两根筒子
    for i, (x, a) in enumerate(((-6, -1.42), (4, -1.5))): h = g.sub(x, -2, a); h.cyl(0, 52, 3.9, mat=GREEN, wear=1.1, seed=i); h.cyl(-1, 5, 4.6, mat='poly'); h.cyl(49, 54, 4.6, mat='poly'); h.cyl(20, 22, 4.4, mat='dark')
BOX = dict(crate1=lambda cv: arms.crate1(G(cv, (-50, 0), 0, 1.15)), crate2=lambda cv: arms.crate2(G(cv, (-50, 0), 0, 1.1)), crate3=lambda cv: arms.crate3(G(cv, (-50, 0), 0, 1.1)), rockets=lambda cv: rockets(G(cv, (-54, 0), 0, 1.2)), tubes=lambda cv: tubes(G(cv, (-58, 0), 0, 1.1)), pzfs=lambda cv: pzfs(G(cv, (-58, 0), 0, 1.05)), rounds84=lambda cv: rounds84(G(cv, (-54, 0), 0, 1.15)), rockets66=lambda cv: rockets66(G(cv, (-54, 0), 0, 1.15)), cratem=lambda cv: crate_mills(G(cv, (-50, 0), 0, 1.15)))
def tube(id, a, rec=0): # 筒子扛在肩上，眼睛贴着瞄具
    n, _, _, o = T[id]; q = o['q']; hx, hy, lean = -7 - 1.6 * rec, -21 + 3 * a, .06 + .14 * a; sh = A([hx + 15 + 26 * lean, hy - 57 + 9 * lean + o.get('dy', 0)]); O = sh + rot((13 - 3 * rec, 0), a); g = lambda x, y: O + rot((x * q, y * q), a); d = D(a)
    return dict(hx=hx, hy=hy, lean=lean - .05 * rec, bend=.04, fn=(-17, 0), ff=(13, -3.4), hr=8 + 40 * a, hdx=-3 - rec, hdy=1, eye=.8 if not rec else .45, ear=6 + 14 * rec, an=tuple(g(-1.4, 4.6)), af=tuple(g(o['sup'], o['sy'])), han=d - 20, haf=d - 30, grip=1., hold=[draw(n, O, a, q)], tail=tail(hx, hy, .1 + .12 * rec, .5), O=O, behind=[BOX[o['box']]])
def reload(id, k): # 筒口朝上斜抱在身前，换一发：0 扶着等 1 往筒口里塞
    n, _, _, o = T[id]; q = o['q']; a = (-.98, -.86)[k]; O = A([(17., -47.), (18., -45.)][k]); g = lambda x, y: O + rot((x * q, y * q), a)
    return dict(hx=-7, hy=-21, lean=(.02, -.02)[k], bend=.04, fn=(-15, 0), ff=(13, -3.4), hr=(4, -6)[k], hdx=-3, hdy=1, eye=.95, ear=4, an=tuple(g(-1.4, 4.6)), af=tuple(g(o['sup'] + 13 * k, o['sy'] - 1 * k)), han=D(a) + 10, haf=D(a) + 10, grip=.95, hold=[draw(n, O, a, q)], tail=tail(-7, -21, .1, .5), behind=[BOX[o['box']]])
def stick(k, id='stick'):
    n, z = ('gren1', (4, -.4)) if id == 'stick' else ('mills', (3, -1.)); nade = lambda H, a: [draw(n, A(H) + rot(z, a), a, 1.25)]; box = [BOX['crate1' if id == 'stick' else 'cratem']]; b = dict(hx=-7, hy=-22, lean=.02, bend=0., fn=(-13, 0), ff=(15, -3.4), eye=1., ear=4, tail=tail(-7, -22, .2, .6), behind=box, grip=1.)
    if k == 0: return {**b, 'an': (27, -47), 'han': -20, 'af': (30, -40), 'haf': 10, 'hr': 6, 'hold': [draw(n, A([27., -47.]) + rot((z[0] + 1, z[1]), -1.0), -1.0, 1.5)]}                      # 攥在手里等着
    if k == 1: return {**b, 'lean': -.04, 'an': (-6, -46), 'han': 118, 'sn': -1, 'af': (30, -58), 'hr': 12, 'grip': .4}                       # 从挎包里摸一颗
    if k == 2: return {**units.grenade(1), 'behind': box, **({} if id == 'stick' else dict(hold=[draw('mills', A(units.grenade(1)['an']) + rot((2, -1.), .6), .6, 1.25)]))}                                                                                    # 往后抡
    if k == 3: return {**b, 'hx': -4, 'hy': -24, 'lean': .16, 'an': (20, -112), 'han': -70, 'af': (22, -52), 'hr': 4, 'rn': 12, 'hold': nade((20, -112), -1.7), 'eye': .9}
    if k == 4: return {**b, 'hx': -1, 'hy': -22, 'lean': .36, 'bend': .1, 'an': (55, -56), 'han': 34, 'af': (14, -42), 'hr': 18, 'rn': 20, 'grip': .1, 'tail': tail(-1, -22, .45, .4)}   # 撒手
    return {**b, 'lean': .16, 'an': (38, -52), 'han': 20, 'af': (28, -52), 'hr': 10, 'grip': .3}
def rg(k): # 0 瞄 1 打出去了 2 放平 3 往枪口上插一颗
    box = [BOX['crate2']]
    if k == 0: return {**units.grenade(2), 'behind': box}
    a = (0, -.66, -.38, -.38)[k]; O = A([22., -46.]) + ((-3, 1.6) if k == 1 else (0, 0)); q = 1.1; g = lambda x, y: O + rot((x * q, y * q), a); p = {**units.grenade(2), 'behind': box, 'an': tuple(g(-4, 1.5)), 'af': tuple(g(14, 3)), 'hold': [draw('gren2' if k == 3 else 'rifle2', O, a, q)]}
    if k == 1: p.update(hdx=-1, hdy=1.5, eye=.5, ear=16)
    if k == 3: p.update(af=tuple(g(34, -2)), hr=10, lean=.16, haf=-20)
    return p
def lob(id, k): # 0 抬着瞄 1 打出去了 2 放低装弹
    n, _, _, o = T[id]; a = (-.36, -.44, .30)[k]; p = aimed_up(aimed(n, a, o['sup'] if k < 2 else o['sup'] - 8, k == 1, q=o['q'], sup_y=o['sy'] if k < 2 else o['sy'] + 2, grip=(.2, 5.2) if id == 'm32' else (-3., 4.2), drop=14 if k < 2 else 15, behind=[BOX[o['box']]]), -5, -6); p['eye'] = .9
    if k == 2: p['hr'] = 24
    return p
# ---------- 炮 ----------
def aa1(a, rec=0, id='pdr2'):
    o = T[id][3]; k = o.get('k', FK); P = pivot(id); H = P + rot(((o.get('gx', -42) - 2 * rec) * k, -1 * k), a); q = max(0, H[1] + 60) / 40; hx, hy = H[0] - 24 + 3 * q, -21.5 + 7 * q - 5 * max(0, a)
    return dict(hx=hx, hy=hy, lean=.10 + .34 * q, bend=.04 + .1 * q, fn=(hx - 7, 0), ff=(hx + 21, -3.4), an=tuple(H + (1, 3)), af=tuple(H + (4, -2)), han=4 + 20 * q, haf=-10 + 20 * q, grip=1., hr=8 + 34 * a, hdx=0, hdy=0, eye=.95 - .3 * rec, ear=6 + 10 * rec, tail=tail(hx, hy, .15, .5))
SEAT = dict(flak38=(9, -32, (36, -47), (47, -54), (38, -7), (46, -9)), bofors=(8, -41, (31, -56), (39, -61), (35, -14), (43, -17)), zu23=(7, -34, (33, -50), (42, -55), (37, -9), (45, -11)), gdf=(3, -36, (27, -51), (36, -57), (32, -10), (40, -13)), flak36=(5, -40, (33, -49), (42, -55), (30, -13), (38, -16)), s60=(5, -43, (32, -53), (40, -59), (30, -15), (38, -18)), t93=(6, -34, (39, -50), (47, -54), (37, -9), (45, -11)), zpu2=(8, -35, (37, -47), (45, -51), (37, -9), (45, -11)), vz53=(7, -36, (36, -50), (44, -54), (37, -9), (45, -11)), zpu4=(8, -39, (39, -49), (47, -54), (37, -13), (45, -15)))
def crew(id, k): # 坐着摇手轮
    hx, hy, an, af, fn, ff = SEAT[id]; t = k / 3 * 2 * pi; u = (-22 - hy) / 10
    return dict(hx=hx, hy=hy, lean=-.06, bend=.08, fn=fn, rn=-6, ff=ff, rf=-6, an=(an[0] + 6 * c(t), an[1] + 6 * s(t)), af=(af[0] + 5 * c(t + 2.6), af[1] + 5 * s(t + 2.6)), han=24, haf=10, grip=1., hr=-6, hdx=0, hdy=.8 * s(t), eye=.95, ear=5, tail=[(hx - 13, hy + 4, 5.2), (hx - 24, hy + 12, 4.8), (hx - 35, max(hy + 22, -12), 4.2), (hx - 49, -5, 3.5), (hx - 65, -4, 2.7), (hx - 77, -9, 1.8), (hx - 84, -18, 1.1), (hx - 84, -26, .7)])
def cram(k): p = units.flak(3); p['an'] = (6 + 2.5 * (k == 1), -46 - 3.6 * (k == 1)); p['af'] = (12, -47 - 3.6 * (k == 2)); p['hr'] = (16, 13, 19)[k]; p['behind'] = p['behind'][2:]; return p
def mort(k): # 装一发：鼠单独一套，炮另画。往炮口送的那几下脚往前挪一步
    l, p = MORTAR[k]; p = dict(p); d = {7: 5, 8: 14, 9: 22, 10: 24, 11: 24, 12: 18, 13: 8, 0: 0}.get(k, 0)
    if d: p['hx'] = p['hx'] + d; p['fn'] = (p['fn'][0] + d, p['fn'][1]); p['ff'] = (p['ff'][0] + d, p['ff'][1]); p['an'] = (p['an'][0] + d, p['an'][1]); p['af'] = (p['af'][0] + d, p['af'][1]); p['tail'] = [(x + d * (1 - j / 7), y, r) for j, (x, y, r) in enumerate(p['tail'])]
    p['pk'] = .94; return p
def clip(k): # 矢车菊：0 扶着炮尾 1 缩头 2 弯腰抱一夹 3 往炮尾上送
    if k == 1: return dict(duck(.8), hx=-16)
    b = dict(hx=-12, hy=-22, lean=.10, fn=(-20, 0), ff=(4, -3.4), hr=10, eye=.95, ear=6, tail=tail(-12, -22, .1, .5), an=(20, -56), af=(29, -62), han=4, haf=-6, grip=.6)
    if k == 2: return {**b, 'lean': .36, 'bend': .2, 'hr': 30, 'hy': -20, 'an': (22, -30), 'af': (30, -34), 'han': 20, 'haf': 10, 'grip': .8, 'prop': 'shell', 'pa': -1.3, 'pk': .94}
    if k == 3: return {**b, 'lean': .02, 'hr': -4, 'hy': -24, 'an': (17, -82), 'af': (25, -90), 'han': -30, 'haf': -40, 'grip': .75, 'prop': 'shell', 'pa': -.62, 'pk': .94}
    return b
# 步兵炮：站在炮尾后头。0 弯腰看着瞄具 1 拉绳，捂耳朵缩一下 2 弯腰抱一发 3 往炮尾里塞
def gun(id, k):
    n, _, _, o = T[id]; bx = 34; by = (arms.AAY[n] - 1) * o['k']; b = dict(hx=-10, hy=-21, lean=.16, bend=.08, fn=(-18, 0), ff=(7, -3.4), hr=12, eye=.85, ear=6, tail=tail(-10, -21, .1, .5), an=(bx - 8, by + 9), af=(bx + 1, by + 12), han=0, haf=8, grip=.8)
    if k == 1: return dict(duck(.8), hx=-15)
    if k == 2: return {**b, 'lean': .46, 'bend': .28, 'hr': 36, 'hy': -20, 'an': (22, -26), 'af': (31, -30), 'han': 20, 'haf': 10, 'prop': 'shell', 'pa': -1.35, 'pk': 1.02, 'eye': .95}
    if k == 3: return {**b, 'lean': .14, 'hr': 6, 'hy': -23, 'an': (bx - 14, by + 1), 'af': (bx - 5, by - 3), 'han': 4, 'haf': -8, 'prop': 'shell', 'pa': .02, 'pk': 1.02, 'eye': .95}
    return b
# ---------- 装填手 ----------
# 手里拿的：shell 迫击炮弹，clip 一夹四发 40 毫米，mag 20 毫米弹匣，box 弹药箱；belt 蹲着给重机枪供弹
def rounds(g): # 一夹四发，弹头朝上
    for i in range(4): h = g.sub(-7.2 + i * 4.8, 9, -1.5708); h.cyl(0, 14, 2.3, 2.2, mat='brass', seed=i); h.cyl(14, 21, 1.9, 1.7, mat='olive', seed=i + 4); h.cyl(21, 25.5, 1.7, .4, mat='dark'); h.cyl(17, 18.2, 2., mat='yellow', wear=.5)
    g.plate(rect(-10, 3.4, 10, 6.6), 'steel', bev=.5, round=.5); g.plate(rect(-10, -3, 10, -1), 'steel', bev=.4, round=.4)
def mag20(g): g.plate([(-4.4, 13), (-5, -11), (-3.4, -14), (4, -14), (5.2, -11), (4.6, 13)], 'field', bev=1.1, round=1., wear=1.3, seed=3); [g.line([(x, -10), (x, 11)], (.13, .15, .14), .5, .7) for x in (-1.8, 1.6)]; g.cyl(-2.4, 4.6, 1.5, .5, y=-15, mat='brass')
def ammobox(g, i): # 弹药箱：一战木头的，后来铁皮的
    m = ('birch', 'olive', 'olive')[i - 1]; g.plate(rect(-11, -7, 11, 8), m, bev=1., round=.8, wear=1.3, seed=12 + i); g.plate(rect(-11.6, -8.6, 11.6, -5.2), m, bev=.8, round=.6, seed=13 + i); g.rod([(-5, -8.6), (-4, -12), (4, -12), (5, -8.6)], .75, 'dark')
    g.plate(rect(8.6, -6, 10.6, -.4), 'steel', bev=.4, round=.3); [g.line([(-7.6, y), (4, y)], (.62, .52, .22), .55, .75) for y in (-.6, 2.4)]; i > 1 and g.line([(-11, 5.6), (11, 5.6)], (.62, .5, .2), .9, .8)
HOLD = dict(clip=lambda g, h: rounds(g), mag=lambda g, h: mag20(g), box=ammobox)
def ldr(pr, k, h): # 0 抱在胸前等着 1 弯腰拿 2 抱起来 3 往上送 4 空着手收回来
    p = [dict(hx=-4, hy=-22, lean=.03, hr=6, fn=(-13, 0), ff=(10, -3.4), an=(27, -52), af=(36, -58), han=-10, haf=-24, grip=.8, tail=tail(-4, -22, .1, .5)),
         dict(hx=-10, hy=-20, lean=.50, bend=.36, hr=40, fn=(-12, 0), ff=(4, -3), an=(37, -22), af=(45, -26), han=20, haf=10, grip=.8, tail=tail(-10, -20, .35, .4)),
         dict(hx=-4, hy=-20, lean=.10, hr=16, fn=(-12, 0), ff=(9, -3), an=(29, -42), af=(37, -48), han=-6, haf=-20, grip=.8, tail=tail(-4, -20, .2, .7)),
         dict(hx=2, hy=-24, lean=.12, hr=-6, fn=(-10, 0), rn=8, ff=(17, -3.4), an=(43, -78), af=(50, -86), han=-30, haf=-40, grip=.8, eye=1.05, tail=tail(2, -24, .3, .5)),
         dict(hx=-1, hy=-22, lean=.08, hr=2, fn=(-11, 0), ff=(14, -3.4), an=(36, -66), af=(43, -72), han=-6, haf=-12, grip=.15, tail=tail(-1, -22, .2, .5))][k]
    if k == 4: return p
    if pr == 'shell': return {**p, 'prop': 'shell', 'pa': (-1.2, -1.4, -1.25, -1.0)[k], 'pk': .94}
    c0 = (A(p['an']) + A(p['af'])) / 2 + (1, -4 if pr != 'box' else 1); return {**p, 'hold': [lambda cv: HOLD[pr](G(cv, c0, (-.12, .1, -.08, -.42)[k], 1.12), h)]}
def feed(k, h): # 蹲在重机枪边上：0、1 托着弹链往里送 2 弯腰去够新的一箱 3 把新的一箱提起来
    b = dict(hx=-9, hy=-12.5, lean=.10, bend=.04, fn=(-15, 0), ff=(12, -3.4), hr=8, eye=.95, ear=6, tail=tail(-9, -12.5, .05, .4, True)); m = 'canvas' if h == 1 else 'dark'
    bx = lambda cv: ammobox(G(cv, (44, -8.4), 0, 1.06), h)
    def link(pts, n): return lambda cv: G(cv, (0, 0)).belt(pts, n, 7.4, 1.57)
    if k < 2: d = (0, 2.6)[k]; return {**b, 'hdy': d * .3, 'an': (31, -39 - d), 'af': (45, -50 - d), 'han': -24, 'haf': -34, 'grip': .55, 'hold': [bx, link([(45, -17), (41, -28), (44, -42 - d), (56, -55 - d)], 15)]}
    if k == 2: return {**b, 'lean': .52, 'bend': .3, 'hr': 36, 'an': (36, -17), 'af': (46, -19), 'han': 20, 'haf': 8, 'grip': .7, 'hold': [bx]}
    return {**b, 'hy': -15, 'lean': .16, 'hr': 4, 'an': (34, -44), 'af': (46, -47), 'han': -10, 'haf': -16, 'grip': .85, 'hold': [lambda cv: ammobox(G(cv, (41, -45), -.12, 1.06), h)]}
LDS = [('belt', (1, 2, 3)), ('shell', (1, 2, 3)), ('clip', (2,)), ('mag', (2,)), ('box', (1, 2, 3))]      # 哪种拿法配哪一代的盔
def low(p, b): p = dict(p); p.update(eye=1., breath=b, ear=2); p['hr'] = p['hr'] * .3 + 4 + b; p['hdy'] -= 2; return p     # 没事的时候端着枪站着
def lay(id, cv): # 鼠不在的时候东西怎么搁着
    n, kind, _, o = T[id]
    if kind == 'pistol': bags(G(cv, (30, 0), 0, 1.24), 1); draw(n, (28, -20), .05, o['q'])(cv)
    elif kind == 'rifle': bags(G(cv, (34, 0), 0, 1.24), 1); draw(n, (24, -22.5), .05, o['q'])(cv)
    elif kind == 'lmg': bags(G(cv, (74, 0), 0, 1.24), 2); draw(n, (28, -54.5), .02, HK)(cv)
    elif kind in ('stick', 'rg', 'lob', 'tube'):
        BOX[o.get('box') or ('crate1' if id == 'stick' else 'cratem' if kind == 'stick' else 'crate2')](cv)
        if kind != 'stick': bags(G(cv, (30, 0), 0, 1.24), 1); draw('rifle2' if kind == 'rg' else n, (22, -23.5 + (6 if kind == 'tube' else 0)), .05, o.get('q', 1.1))(cv)
    elif kind == 'fire':
        if id == 'grof': arms.tank1(G(cv, (-52, 0), 0, .92)); arms.hose(G(cv, (0, 0)), [(-52, -46), (-46, -60), (-34, -20), (-18, -4), (0, -5), (12, -20)], 1.7); bags(G(cv, (30, 0), 0, 1.24), 1); draw(n, (26, -21), .04, 1.1)(cv)
        elif id == 'livens': tank_livens(G(cv, (-66, 0), 0, .92)); arms.hose(G(cv, (0, 0)), [(-48, -34), (-30, -30), (-14, -24), (2, -40)], 2.1); stand_livens(cv); draw(n, (32, -57), .04, 1.1)(cv)
        else: (arms.pack2 if id == 'm2f' else pack41 if id == 'type41' else pack_lpo)(G(cv, (-24, -23), 0, 1.02)); arms.hose(G(cv, (0, 0)), [(-34, -8), (-20, -3), (-4, -4), (6, -18)], 1.6); bags(G(cv, (30, 0), 0, 1.24), 1); draw(n, (26, -23), .04, 1.1)(cv)
    elif kind == 'snipe':
        draw(n, o['at'], .05, 1.12)(cv)
def boxx(cv, i): # 一箱炮弹，在鼠身后
    g = G(cv, (-66, 0), 0, 1.25)
    for k in range(4): h = g.sub(-9 + k * 6, -14, -1.57); h.cyl(-4, 3, 2.7, mat='olive', seed=k); h.cyl(3, 7, 2.7, .5, mat='olive'); h.cyl(-.8, .5, 2.8, mat='yellow', wear=.6)
    g.plate([(-15, -13), (15, -13), (15, 0), (-15, 0)], 'olive' if i > 1 else 'birch', bev=.9, round=.6, seed=8); g.plate([(-15.6, -13.6), (15.6, -13.6), (15.6, -10), (-15.6, -10)], 'olive' if i > 1 else 'birch', bev=.7, round=.4, seed=9)
def prop(id, t): # 不带鼠的东西：b 架子、炮座，g 转的那截，r 搁着
    def f(cv):
        if id[:3] == 'hat': arms.helmet(cv, lambda q: A(q, float) * 1.08 + (0, {1: 5.6, 2: 1.6, 3: 1.6}[int(id[3])]), -.04, 1.08, int(id[3]), False); return
        if id == 'aabox': arms.aa3_box(G(cv, (8, 0), 0, 1.15)); return
        n, kind, h, o = T[id]
        if t == 'r': lay(id, cv)
        elif kind == 'hmg': (o.get('pod') or arms.PODS[n])(G(cv, HP)) if t == 'b' else GUNS[n](G(cv, (0, 0)))
        elif kind == 'mortar': boxx(cv, h); part(n)(G(cv, (MX, 0), 0, o.get('k', 1)))
        elif kind == 'clip': boxx(cv, h); part(n)(G(cv, (MX + (14 if id == 'vasilek' else 26), 0), 0, 1.12))
        else: k = o.get('k', FK); base_of(n)(G(cv, (pivot(id)[0], 0), 0, k)) if t == 'b' else GUNS[n](G(cv, (0, 0), 0, k))
    return f
AIM = dict(rifle=rifle, lmg=lmg, hmg=hmg, fire=fire, snipe=snipe, tube=tube, pistol=pistol)
def pose(q):
    k, id, a, r = q
    if k in AIM: return AIM[k](id, a, r)
    if k == 'low': return low({'pistol': lambda: pistol(id, .55), 'rifle': lambda: rifle(id, .44), 'lmg': lambda: lmg(id, .12), 'hmg': lambda: hmg(id, .12), 'snipe': lambda: snipe(id, .05)}[T[id][1]](), r)
    if k == 'ldr': return feed(a, r) if id == 'belt' else ldr(id, a, r)
    return dict(stick=lambda: stick(a, id), gun=lambda: gun(id, a), rg=lambda: rg(a), lob=lambda: lob(id, a), load=lambda: reload(id, a), mort=lambda: mort(a), aa1=lambda: aa1(a, r, id), crew=lambda: crew(id, a), cram=lambda: cram(a), clip=lambda: clip(a), duck=lambda: duck(1, (1, -1)[a]), stand=lambda: idle(a * 2 + 1, 4))[k]()
def jobs(): # [(名字, 谁, 朝左, 框, 姿势|道具, 盔)]。x 是帮手，毛色在游戏里上；点点只架重机枪，奶油只装迫击炮，各画各的
    J = []; add = lambda n, who, q, box, hat, left=False: J.append((n, who, left, box, q, hat))
    for id, (n, kind, hat, o) in T.items():
        for w in ('x', 'dd', 'ny') if kind == 'pistol' else ('x', 'dd') if kind == 'hmg' and id not in ('mk19', 'ags17', 'qlz87') else ('x', 'ny') if kind == 'clip' else ('x',):
            if kind in AIM:
                box = WIDE if kind == 'snipe' else STD if kind == 'hmg' else BIG
                for k, a in enumerate(NP[kind]): add(f'{w}.{id}a{k}', w, (kind, id, float(a), 0), box, hat); add(f'{w}.{id}r{k}', w, (kind, id, float(a), 1), box, hat)
                if kind == 'tube': [add(f'{w}.{id}x{k}', w, ('load', id, k, 0), BIG, hat) for k in (0, 1)]
                elif kind != 'fire': [add(f'{w}.{id}i{k}', w, ('low', id, 0, (1, -1)[k]), box, hat) for k in (0, 1)]
            elif kind == 'aa1': [add(f'{w}.{id}{r}{k}', w, ('aa1', id, float(a), i), STD, hat) for k, a in enumerate(NP['aa1']) for i, r in enumerate('ar')]
            elif kind == 'mortar': pass
            else: m = dict(stick=6, rg=4, lob=3, crew=3, cram=3, clip=4, gun=4)[kind]; [add(f'{w}.{id}{"w" if kind in ("crew", "cram") else "x"}{k}', w, (kind, id, k, 0), BIG if kind in ('rg', 'lob', 'stick', 'gun') else STD, hat) for k in range(m)]
        big = (-150, -190, 240, 60)
        for t in 'bg' if kind in ('hmg', 'aa1', 'crew', 'cram', 'gun') else 'b' if kind in ('mortar', 'clip') else 'r': add(f'{id}{t}', None, (id, t), big if t != 'r' else (-112, -110, 200, 34), 0)
    for pr, H in LDS:
        for h in H: [add(f'x.ld{pr}{h}{k}', 'x', ('ldr', pr, k, h), STD, h) for k in range(4 if pr == 'belt' else 5)]
    for i in (1, 2, 3):
        for w in ('x', 'ny'):
            for k in range(len(MORTAR)): add(f'{w}.mort{i}m{k}', w, ('mort', '', k, 0), STD, i, MORTAR[k][0] == 'L')
            for k in (0, 1): add(f'{w}.stand{i}{k}', w, ('stand', '', k, 0), STD, i)      # 没炮打的时候
        for w in ('x', 'dd', 'ny'): [add(f'{w}.duck{i}{k}', w, ('duck', '', k, 0), STD, i) for k in (0, 1)]
        add(f'hat{i}h', None, (f'hat{i}', 'h'), (-112, -100, 180, 30), 0)
    add('aaboxb', None, ('aabox', 'b'), STD, 0); return J
TIP = dict(rifle1=(58, -1.6), m202=(32, -6.6), m45=(81, 0), ontos=(85, 0))     # 刺刀不算枪口
def tip(name): # 枪口在枪自己的坐标里哪儿
    if name in TIP: return TIP[name]
    from brush import Canvas
    cv = Canvas((-60, -60, 175, 60), 2, 1); GUNS[name](G(cv, (0, 0))); a = np.asarray(cv.image())[..., 3] > 90; x = np.nonzero(a.any(0))[0].max(); ys = np.nonzero(a[:, x - 3:x + 1].any(1))[0]; return (x / 2 - 60, (ys.min() + ys.max()) / 4 - 60)
def muzzles():
    """每把枪：[[角度（往上为正）, 枪口 x, 枪口 y（往上为正）], …]，画鼠的单位，原点在脚下；架着的是转轴 p、枪管多长 l、偏多少 o；炮是炮口 tip"""
    M = {}; r2 = lambda v: round(float(v), 2)
    for id, (n, kind, _, o) in T.items():
        if kind in ('rifle', 'lmg', 'snipe', 'fire', 'tube', 'pistol'):
            t = tip(n); L = []
            for a in NP[kind]:
                if kind == 'fire': O, q = {'lpo': (A([29., -56.]), 1.12), 'livens': (A([32., -57.]), 1.1)}.get(id, (A([30., -57.]), 1.14))
                elif kind == 'snipe': O, q = A(o['at']), 1.12
                else: O, q = AIM[kind](id, float(a))['O'], o.get('q', HK)
                m = O + rot((t[0] * q, t[1] * q), a); L.append([r2(-a), r2(m[0]), r2(-m[1])])
            M[id] = L[::-1]
        elif kind == 'hmg': t = tip(n); M[id] = dict(p=[r2(HP[0]), r2(-HP[1])], l=r2(t[0]), o=r2(-t[1]))
        elif kind in ('aa1', 'crew', 'cram', 'gun'): t = tip(n); k = o.get('k', FK); P = pivot(id); M[id] = dict(p=[r2(P[0]), r2(-P[1])], l=r2(t[0] * k), o=r2(-t[1] * k) if kind in ('aa1', 'gun') else 0)
        elif kind == 'mortar': ta = arms.TUBEA; k = o.get('k', 1); ln = dict(m120=103, m2_107=97).get(id, 87); M[id] = dict(tip=[r2(MX + (4 + ln * c(ta)) * k), r2((8 - ln * s(ta)) * k)])
        elif id == 'amos': m = A([MX + 26, 0]) + (A([4, -42]) + rot((93, 0), -.98)) * 1.12; M[id] = dict(tip=[r2(m[0]), r2(-m[1])])
        elif kind == 'clip': m = A([MX + 14, 0]) + (A([14, -44]) + rot((68, 0), -.62)) * 1.12; M[id] = dict(tip=[r2(m[0]), r2(-m[1])])
        elif kind == 'stick': M[id] = dict(tip=[50, 96])
        elif kind == 'rg': m = A([22., -46.]) + rot((80 * 1.1, -2 * 1.1), -.62); M[id] = dict(tip=[r2(m[0]), r2(-m[1])])
        elif id == 't89gd':
            q,a = o['q'],-.78
            m = A([35.,-q*(-2*math.sin(a)+8*math.cos(a))]) + rot((39*q,0),a)
            M[id] = dict(tip=[r2(m[0]),r2(-m[1])])
        elif kind == 'lob': p = lob(id, 0); t = tip(n); m = p['O'] + rot((t[0] * o['q'], t[1] * o['q']), -.36); M[id] = dict(tip=[r2(m[0]), r2(-m[1])])
    return M
if __name__ == '__main__':
    import json; J = jobs(); print(len(J), '格', len(T), '件'); print(json.dumps(muzzles())[:900])
