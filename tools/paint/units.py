"""兵种：谁、拿什么、怎么站。每条线（LINES）是一个兵种，线上一格一格是武器，中间随时能插新的（以后接研发树）。
python units.py 出图夹 [线,线] [每单位几像素]  → 每格一张透明图"""
import os, sys, math
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from brush import Canvas
from poses import tail, STAND, MORTAR, lerp
import arms
from arms import G, GUNS
A = np.array; D = math.degrees
def rot(v, a): return A([v[0] * math.cos(a) - v[1] * math.sin(a), v[0] * math.sin(a) + v[1] * math.cos(a)])
draw = lambda name, at, a, k=1.: (lambda cv: (GUNS.get(name) or getattr(arms, name))(G(cv, at, a, k)))
HK = 1.18     # 手里拿的比真比例放大一点，小图里才看得清
def aimed(name, a, supp, rec=0, low=0., sup_y=3.4, grip=(-.4, 5.6), q=HK, drop=0, **k):
    """抵着肩膀打：a 是枪往下压多少（画布上顺时针），supp 是托着的那只手在枪上哪儿"""
    lean = .12 + .16 * a; hx, hy = -8 - rec * 1.4, -21 + 9 * low; p = dict(hx=hx, hy=hy, lean=lean - .04 * rec, bend=.05, fn=(-15, 0), ff=(12, -3.4), hr=13 + 34 * a, hdx=2.5 - rec, hdy=6.5 - rec, eye=.82 if not rec else .5, ear=6 + 12 * rec)
    sh = A([hx + 16.5 + 26 * lean, hy - 47.5 + 9 * lean]); O = sh + (0, drop) + rot((20 * q - 3 - 2.2 * rec, -.8), a); g = lambda x, y: O + rot((x * q, y * q), a); d = D(a); supp = supp[0] if isinstance(supp, tuple) else supp
    return {**p, 'an': tuple(g(*grip)), 'af': tuple(g(supp, sup_y)), 'han': d - 24, 'haf': d - 34, 'grip': 1., 'hold': [draw(name, O, a, q)], 'tail': tail(hx, hy, .1 + .1 * rec, .45), 'O': O, **k}
def aimed_up(p, dx, dy): p['hdx'] += dx; p['hdy'] += dy; return p      # 头抬高一点，枪不挡脸
def rifle(i, a=.16, rec=0): return aimed_up(aimed(f'rifle{i}', a, (13, 14.4, 15.4)[i - 1], rec, q=(HK, HK, 1.26)[i - 1], sup_y=(2.6, 3, 1.4)[i - 1], grip=((-3.4, 3.2), (-3.4, 3.8), (.2, 5.4))[i - 1]), -1, -2)
def lmg(i, a=.10, rec=0): return aimed_up(aimed(f'lmg{i}', a, (12, 11, 15.4)[i - 1], rec, low=.62, sup_y=(3.4, 3.2, 1.6)[i - 1], grip=(-.3, 5.4), behind=[lambda cv: bags(G(cv, (74, 0), 0, 1.24), 2)]), -4, -6)      # 蹲低，两脚架搁在麻袋上
def hmg(i, a=.14, rec=0):
    P = A([62., -59.4]); g = lambda x, y: P + rot((x - 2 * rec, y), a); hx = -10; H = g(-29 if i < 3 else -28, -3)
    return dict(hx=hx, hy=-21.5, lean=.17 + .1 * a, bend=.05, fn=(-16, 0), ff=(12, -3.4), an=tuple(H + (1.5, 1.6)), af=tuple(H + (4.5, -2.)), han=D(a) + 6, haf=D(a) - 6, grip=1., hr=10 + 26 * a, hdx=2, hdy=3, eye=.82, ear=6, tail=tail(hx, -21.5, .15, .5), behind=[lambda cv: arms.PODS[f'hmg{i}'](G(cv, P))], hold=[draw(f'hmg{i}', g(0, 0), a)])
def grenade(i, a=0):
    box = lambda k=1.1: [lambda cv: getattr(arms, f'crate{i}')(G(cv, (-50, 0), 0, k))]
    if i == 1: # 胳膊往后抡
        H = A([-17., -88]); return dict(hx=-7, hy=-22, lean=-.10, bend=-.06, fn=(-15, 0), rn=0, ff=(17, -3.4), hr=-5, hdx=2, af=(38, -72), haf=-38, grip=1., an=tuple(H), han=-128, sn=-1, eye=1.02, ear=4, tail=tail(-7, -22, .25, .7), hold=[draw('gren1', H + rot((4, -.4), -2.2), -2.2, 1.25)], behind=box(1.15))
    if i == 2: a = -.62; O = A([22., -46.]); q = 1.1; g = lambda x, y: O + rot((x * q, y * q), a); return dict(hx=-6, hy=-21.5, lean=.04, bend=.03, fn=(-15, 0), ff=(13, -3.4), an=tuple(g(-4, 1.5)), af=tuple(g(14, 3)), han=D(a) - 6, haf=D(a) - 18, grip=1., hr=-6, hdx=1, hdy=3, eye=.9, ear=5, tail=tail(-6, -21.5, .15, .6), hold=[draw('gren2', O, a, q)], behind=box())
    return aimed_up(aimed('gren3', -.42, (17.4, 0), q=1.14, sup_y=5., grip=(.2, 5.2), drop=7, behind=box()), -5, -6)
def flame(i, a=.52):
    q = 1.14; O = A([30., -57.]); g = lambda x, y: O + rot((x * q, y * q), a); sx = (21, 22, 20)[i - 1]; p = dict(hx=-9, hy=-20.5, lean=.02, bend=.06, fn=(-17, 0), ff=(13, -3.4), an=tuple(g(*((1, 1) if i == 1 else (.2, 5.6)))), af=tuple(g(sx - (0 if i == 1 else 4.6), 1 if i == 1 else 5.6)), han=D(a) - (30 if i == 1 else 20), haf=D(a) - 34, grip=1., hr=8 + 14 * a, hdx=0, hdy=3, eye=.85, ear=8, tail=tail(-9, -20.5, .1, .5), hold=[draw(f'fire{i}', O, a, q)])
    e = g((-13, -14, -16)[i - 1], 0)
    if i == 1: p['behind'] = [lambda cv: arms.hose(G(cv, (0, 0)), [(-52, -46), (-47, -58), (-34, -30), (-6, -26), (10, -46), tuple(e)], 1.7), lambda cv: arms.tank1(G(cv, (-52, 0), 0, .92))]
    else: p['behind'] = [lambda cv: (arms.pack2 if i == 2 else arms.pack3)(G(cv, (-22, -51), .06, 1.02)), ]; p['hold'] = [lambda cv: arms.hose(G(cv, (0, 0)), [(-33, -37), (-30, -25), (-16, -17), (2, -22), (10, -38), tuple(e)], 1.6), draw(f'fire{i}', O, a, q)]; p['straps'] = 1; p['gear'] = 0
    return p
def snipe(i, a=.05):
    q = 1.12; O = A([(25., -19.), (23., -17.), (23., -17.)][i - 1]); g = lambda x, y: O + rot((x * q, y * q), a); hx, hy = -50, -22
    return dict(hx=hx, hy=hy, lean=1.12, bend=.18, hr=6, hdx=-3, hdy=-8, eye=.75, ear=10, fn=(-44, 0), rn=0, ff=(-34, -3.4), rf=0, an=tuple(g(*((-3.4, 3.2) if i == 1 else (0, 5)))), af=tuple(g(14, 3.2)), han=D(a) - 14, haf=D(a) - 24, grip=1., hold=[draw(f'snipe{i}', O, a, q)],
        tail=[(hx - 2, -19, 5.4), (hx - 12, -13, 5.1), (hx - 24, -6.4, 4.6), (hx - 38, -3.6, 4), (hx - 53, -2.6, 3.2), (hx - 65, -4, 2.4), (hx - 74, -9.5, 1.6), (hx - 78, -18, 1)], behind=[lambda cv: bags(G(cv, (62, 0), 0, .92), 1)] if i == 1 else [])
def bags(g, n=2): # 垫枪的麻袋
    M = ((.50, .435, .315), .03, 4, (.60, .54, .42), .3, 2)
    for r in range(n):
        for k in range(n - r): x = (k - (n - r - 1) / 2) * 25; y = -7.6 - r * 13.4; g.plate([(x - 14, y + 5), (x - 13.4, y - 5.4), (x - 5, y - 7.6), (x + 6, y - 7.2), (x + 13.6, y - 5), (x + 14, y + 5.4), (x + 6, y + 7.4), (x - 7, y + 7.2)], M, bev=.01, round=5, puff=.7, seed=r * 3 + k)
def mortar(i): # 抱着一发，正要往炮口送
    return dict(hx=-3, hy=-21.5, lean=-.06, bend=-.02, fn=(-9, 0), ff=(11, -3.4), hr=2, hdx=-3, hdy=0, an=(30, -62), af=(41, -72), han=-26, haf=-30, grip=.9, prop='shell', pa=-.80, pk=.94, eye=1., tail=tail(-3, -21.5, .15, .6), behind=[lambda cv: getattr(arms, f'mort{i}')(G(cv, (30, 0)))])
FK = 1.3      # 防空炮比别的大一号
def flak(i):
    n = f'aa{i}'; Y = arms.AAY[n] * FK; b = getattr(arms, n + '_b'); q = FK
    if i == 1: a = -.40; P = A([66., Y]); H = P + rot((-42 * q, -1 * q), a); return dict(hx=-12, hy=-21.5, lean=.10, bend=.04, fn=(-19, 0), ff=(9, -3.4), an=tuple(H + (1, 3)), af=tuple(H + (4, -2)), han=4, haf=-10, grip=1., hr=-10, hdx=0, hdy=0, eye=.95, ear=6, tail=tail(-12, -21.5, .15, .5), behind=[lambda cv: b(G(cv, (P[0], 0), 0, q))], hold=[draw(n, P, a, q)])
    if i == 2: a = -.40; P = A([80., Y - 12]); return dict(hx=9, hy=-32, lean=-.06, bend=.08, fn=(38, -7), rn=-6, ff=(46, -9), rf=-6, an=(36, -47), af=(49, -55), han=24, haf=10, grip=1., hr=-10, hdx=0, hdy=0, eye=.95, ear=5, tail=[(-4, -28, 5.2), (-15, -20, 4.8), (-26, -10, 4.2), (-40, -4.4, 3.5), (-56, -4, 2.7), (-68, -9, 1.8), (-75, -18, 1.1), (-75, -26, .7)], behind=[lambda cv: b(G(cv, (P[0], 0), 0, q)), draw(n, P, a, q)])
    a = -.62; P = A([78., Y]); return dict(hx=-24, hy=-21, lean=.12, bend=.08, fn=(-29, 0), ff=(-10, -3.4), an=(6, -46), af=(12, -47), han=30, haf=30, grip=.6, hr=16, hdx=1, hdy=2, eye=.9, ear=5, tail=tail(-24, -21, .1, .4), behind=[lambda cv: b(G(cv, (P[0], 0), 0, q)), draw(n, P, a, q), lambda cv: arms.aa3_box(G(cv, (8, 0), 0, 1.15))])
# 线：名字、谁站、姿势、[武器名…]
LINES = dict(
    rifle=('步枪兵', 'hui', rifle, ['栓动步枪', '半自动步枪', '突击步枪']), lmg=('轻机枪兵', 'xiang', lmg, ['弹盘机枪', '弹匣机枪', '弹链机枪']), hmg=('重机枪兵', 'dd', hmg, ['水冷重机枪', '大口径重机枪', '六管转轮机枪']),
    gren=('掷弹兵', 'zong', grenade, ['木柄手榴弹', '枪榴弹', '转轮榴弹枪']), fire=('喷火兵', 'hei', flame, ['立罐喷火器', '背罐喷火器', '高压喷火枪']), snipe=('神射手', 'xian', snipe, ['带镜步枪', '反坦克枪', '反器材步枪']),
    mortar=('迫击炮兵', 'ny', mortar, ['光管迫击炮', '中型迫击炮', '重型迫击炮']), aa=('防空炮兵', 'tou', flak, ['水冷机关炮', '四联机关炮', '雷达近防炮']))
BOX = (-170, -165, 190, 12)
def one(a):
    from bigrat import paint
    ln, i, S, who, box = a; n, w, f, _ = LINES[ln]; p = f(i); p['hat'] = i; cv = Canvas(box or BOX, S, 2); paint(cv, who or w, p); return ln, i, cv.image()
if __name__ == '__main__':
    from multiprocessing import Pool
    out = sys.argv[1]; L = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else list(LINES); S = float(sys.argv[3]) if len(sys.argv) > 3 else 5; os.makedirs(out, exist_ok=True)
    with Pool(min(14, 3 * len(L))) as P:
        for ln, i, im in P.imap_unordered(one, [(l, i, S, None, None) for l in L for i in (1, 2, 3)]): im.save(f'{out}/{ln}{i}.png')
