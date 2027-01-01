"""研发线卡片上的图：每件枪炮带着架子、底座画一张，拼成 art/icons.webp + icons.json。python tools/paint/icons.py。枪的名单从 combat.py 的 T 里拿"""
import sys, os, json, math; H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '..', '..', 'art')
import numpy as np
from PIL import Image
from arms import *
import arms, arms2, arms3, arms4
from arms4 import *
from combat import arms5, arms6, arms7, MODS
S = 4; W, HH = 420, 200         # 每张多大
def draw(n):
    g = lambda cv, x=0, y=0, a=0, k=1: G(cv, (x, y), a, k)
    P = {**PODS, 'kpv': pod_kpv, 'gau19': pod_gau, 'mk19': pod_mk19, 'maxim10': pod_maxim, 'dshk': pod_dshk, 'qjz89': pod_qjz, 'm45': pod_m45, 'ags17': pod_ags, 'qlz87': pod_qlz}
    for m in (arms5, arms6, arms7):
        if n in m.ICON: return m.ICON[n]
    if n in P: return lambda cv: (P[n](g(cv)), GUNS[n](g(cv, a=-.04)))
    if n in AAY: a = -.08 if n in ('m1916', 't92', 'leig18', 'zis3', 'm40rr', 'nap12', 'ontos') else -.24; return lambda cv: (next(getattr(m, n + '_b') for m in MODS if hasattr(m, n + '_b'))(g(cv)), GUNS[n](g(cv, 0, AAY[n], a)))
    if n in ('mort1', 'mort2', 'mort3', 'grw34', 'vasilek', 'm120', 'm2_107', 'amos'): return lambda cv: next(getattr(m, n) for m in MODS if hasattr(m, n))(g(cv))
    if n == 'mills': return lambda cv: [GUNS[n](g(cv, i * 17, (i % 2) * 4, -.35 + .5 * i, 1.)) for i in range(3)]
    if n == 'livens': return lambda cv: (tank_livens(g(cv, -34, 40, 0, .8)), hose(g(cv), [(-20, 6), (-14, 14), (0, 8), (4, 0)], 1.8), GUNS[n](g(cv, 24, -10, -.05)))
    if n == 'type41': return lambda cv: (pack41(g(cv, -24, 8)), hose(g(cv), [(-34, 22), (-14, 30), (4, 24), (8, 8), (15, 2)], 1.5), GUNS[n](g(cv, 28, -4, .08)))
    if n == 'gren1': return lambda cv: [GUNS[n](g(cv, i * 9, (i % 2) * 3, -.5)) for i in range(3)]
    if n in ('fire1', 'fire2', 'lpo'):
        t = dict(fire1=lambda cv: tank1(g(cv, -30, 26)), fire2=lambda cv: pack2(g(cv, -24, 8)), lpo=lambda cv: pack_lpo(g(cv, -26, 8)))[n]; e = dict(fire1=-12, fire2=-14, lpo=-20)[n]
        return lambda cv: (t(cv), hose(g(cv), [(-34, 22), (-14, 30), (4, 24), (8, 8), (18 + e * .2, 2)], 1.6), GUNS[n](g(cv, 28, -4, .08)))
    return lambda cv: GUNS[n](g(cv))
def one(n):
    cv = Canvas((-110, -150, 170, 80), S, 2); draw(n)(cv); a = np.asarray(cv.image()); ys, xs = np.nonzero(a[..., 3] > 8); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); k = min(W / im.width, HH / im.height, 1.1); return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
# 支援装备和技能的图在 support.py 里；这里按游戏里的 id 存
SUPN = dict(m1897='gun75', ml20='gun152', b4='gun203', m240='mort240', bm13='katyusha'); BACK = {v: k for k, v in SUPN.items()}
def sup(n):
    import support; a = np.asarray(support.job(BACK.get(n, n))[1]); im = Image.fromarray(a); k = min(W / im.width, HH / im.height, 1.1); return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
def run(q): return sup(q[0]) if q[1] else one(q[0])
if __name__ == '__main__':
    from combat import T; from multiprocessing import Pool; import support; SL = [SUPN.get(n, n) for n in support.ALL]
    L = list(json.load(open(os.path.join(OUT, 'icons.json')))['f']); L += [v[0] for v in T.values() if v[0] not in L]; L += [n for n in SL if n not in L]; C = 7; im = Image.new('RGBA', (C * W, -(-len(L) // C) * HH)); J = {}
    with Pool(10) as P: R = P.map(run, [(n, n in SL) for n in L], 2)
    for i, (n, a) in enumerate(zip(L, R)): x, y = i % C * W + (W - a.width) // 2, i // C * HH + (HH - a.height) // 2; im.paste(a, (x, y)); J[n] = [i % C, i // C]
    im.save(os.path.join(OUT, 'icons.webp'), quality=86); json.dump(dict(c=C, r=-(-len(L) // C), w=W, h=HH, f=J), open(os.path.join(OUT, 'icons.json'), 'w')); print(im.size, len(L), os.path.getsize(os.path.join(OUT, 'icons.webp')) // 1024, 'KB')
