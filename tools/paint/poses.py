"""全套动作：每个动作一串姿势。坐标跟 bigrat 一样；枪、炮在哪跟 sim.js / main.js 里的 GK、K 对得上。"""
import math
s, c, pi = math.sin, math.cos, math.pi
def lerp(a, b, t): return a + (b - a) * t
def ss(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def tail(hx, hy, up=0., sway=0., low=False): # 从屁股后面拖出去；up 翘起来多少
    x, y = hx - 11, hy + (4 if low else 0); return [(x, y, 5.2), (x - 11, lerp(-8.5, y + 2, up), 4.7), (x - 27, lerp(-4.6, y + 1 - 6 * up, up), 4.1), (x - 46, lerp(-3.4, y - 9, up) - 1.5 * sway, 3.4), (x - 62, lerp(-6, y - 20, up) - 5 * sway, 2.6), (x - 73, lerp(-13, y - 33, up) - 9 * sway, 1.8), (x - 78, lerp(-23, y - 45, up) - 11 * sway, 1.1), (x - 76, lerp(-31, y - 54, up) - 12 * sway, .7)]
STAND = dict(hx=-2, hy=-22)
def idle(k, n):
    b = s(k / n * 2 * pi); return dict(STAND, breath=b, hdy=-.5 * b, an=(25, -59 - .5 * b), af=(32, -62 - .5 * b), tail=tail(-2, -22, 0, .5 + .5 * c(k / n * 2 * pi)))
def walk(k, n):
    a = k / n * 2 * pi; f = lambda q: (13 * c(q), -9 * max(0, -s(q)) if s(q) < 0 else 0, (-26 * max(0, -s(q)) * (1 if c(q) < 0 else .2)))
    x, y, r = f(a); X, Y, Q = f(a + pi); hy = -23.5 + 1.6 * abs(c(a)) * 1.3
    return dict(hx=-2, hy=hy, lean=.10 + .02 * s(2 * a), fn=(x - 3, y), rn=-r, ff=(X + 5, Y - 3), rf=-Q, an=(24 - 5 * c(a), -54 - 2 * c(a)), af=(31 + 5 * c(a), -57 + 2 * c(a)), hr=7, hdy=.8 * c(2 * a), tail=tail(-2, hy, .12, .5 + .5 * s(a)))
def run(k, n):
    a = k / n * 2 * pi; f = lambda q: (21 * c(q), -13 * max(0, -s(q) + .15), (-40 * max(0, -s(q)) * (1 if c(q) < .2 else .1))); x, y, r = f(a); X, Y, Q = f(a + pi); hy = -25 - 3 * abs(s(a))
    return dict(hx=-4, hy=hy, lean=.30, bend=.05, fn=(x - 2, y), rn=-r, ff=(X + 4, Y - 3), rf=-Q, an=(37 - 9 * c(a), -57 - 6 * c(a)), af=(43 + 9 * c(a), -61 + 6 * c(a)), han=-8, haf=-8, grip=.55, hr=-2, ear=28, eye=1.15, tail=tail(-4, hy, .55, .5 + .5 * s(a)))
def look(k, n): # 手搭在眼睛上头往外看
    b = s(k / n * 2 * pi); return dict(hx=-1, hy=-24, lean=-.03, breath=b, hr=1 + 2 * b, hdx=1.5 * b, af=(41, -108 + .6 * b), haf=12, grip=.1, an=(24, -57), tail=tail(-1, -24, .1, .5 + .5 * b))
SIT = dict(hx=-6, hy=-9, lean=.06, bend=.10, fn=(8, 0), ff=(16, -3))
def wash(k, n): a = k / n * 2 * pi; return dict(SIT, hr=30 + 7 * s(a), hdx=2, hdy=3 + 1.5 * s(a), eye=.1 if k % n in (1, 2, 3) else 1, an=(36 + 5 * s(a), -64 - 8 * c(a)), af=(41 + 5 * s(a + .5), -66 - 8 * c(a + .5)), han=-95, haf=-95, grip=.6, tail=tail(-6, -9, 0, .3, True))
def eat(k, n): a = k / n * 2 * pi; return dict(SIT, hr=20 + 2.5 * s(a), hdy=1 + .8 * s(a), an=(38, -55), af=(44, -56), han=-55, haf=-60, grip=.8, prop='bit', tail=tail(-6, -9, 0, .4 + .2 * s(a), True))
def dig(k, n): a = k / n * 2 * pi; return dict(hx=-14, hy=-23 + s(2 * a), lean=.62, bend=.55, hr=44, fn=(-12, 0), ff=(-1, -3), an=(40 + 9 * c(a), -8 - 8 * max(0, s(a))), af=(47 - 9 * c(a), -10 - 8 * max(0, -s(a))), han=50, haf=50, grip=.4, tail=tail(-14, -23, .5, .5 + .5 * s(a)))
def cheer(k, n): a = k / n * 2 * pi; j = max(0, s(a)); q = 1 - 2 * abs((k / n) % 1 - .5); return dict(hx=-2, hy=-22 - 16 * j + 5 * max(0, -s(a)), lean=-.05, hr=-14, fn=(-2, -13 * j), rn=18 * j, ff=(10, -13 * j - 3), rf=18 * j, an=(13, -113 - 14 * j), af=(42, -112 - 14 * j), han=-95, haf=-65, grip=.1, eye=1.05, tail=tail(-2, -22 - 16 * j, .35, .5 + .5 * s(a)))
def ball(k, n): b = s(k / n * 2 * pi); return dict(hx=-20, hy=-13, lean=.52, bend=1.28, breath=1.6 * b, hr=40, hdx=-5, hdy=2, eye=0, ear=12, fn=(4, 0), ff=(9, -2), an=(27, -7), af=(31, -8), han=20, haf=20, tail=[(-32, -10, 5), (-37, -4.4, 4.6), (-24, 1.5, 4), (-4, 3, 3.4), (15, 2.6, 2.6), (31, 1.8, 1.8), (43, .8, 1), (49, -.4, .7)], front_tail=1)
def back(k, n): b = s(k / n * 2 * pi); return dict(hx=12, hy=-21, lean=-1.46, bend=-.12, breath=1.6 * b, hr=-62, hdx=1, hdy=2, eye=0, fn=(36, -31 - b), rn=-62, ff=(38, -24 - b), rf=-50, an=(-14, -46 - b), af=(-9, -49 - b), han=25, haf=25, grip=1., tail=[(23, -14, 5), (31, -5, 4.7), (44, -3.4, 4), (57, -2.6, 3.2), (68, -2, 2.4), (76, -1.4, 1.5), (82, -1, .8)])
def slump(k, n): b = s(k / n * 2 * pi); return dict(hx=-8, hy=-8, lean=-.06, bend=.22, breath=1.6 * b, hr=34 + 1.5 * b, hdx=2, hdy=5 + b, eye=0, ear=8, fn=(14, 0), rn=-14, ff=(21, -2), rf=-14, an=(17, -36), af=(24, -38), han=30, haf=30, tail=tail(-8, -8, 0, .2, True))
def duck(q, b=0): return dict(hx=lerp(-3, -9, q), hy=lerp(-22, -13, q), lean=lerp(.05, .16, q), bend=.2 * q, fn=(-8, 0), ff=(9, -3), hr=lerp(9, 34, q), hdy=6 * q, eye=1 - .95 * q, ear=30 * q, an=(lerp(25, 12, q), lerp(-59, -78 + b, q)), af=(lerp(32, 25, q), lerp(-62, -84 + b, q)), han=lerp(10, -100, q), haf=lerp(10, -80, q), grip=.4, tail=tail(lerp(-3, -9, q), lerp(-22, -13, q), .2 * q, .5))
# 装炮一轮：打响缩头捂耳朵 → 转身弯腰从箱子里抱一发 → 转回来举到炮口 → 松手、再缩头。前面的 L 是朝左
MORTAR = [('', duck(1, 1)), ('', duck(1, -1)), ('', duck(.45)), ('L', dict(STAND, lean=.08, hr=16, an=(28, -48), af=(34, -50), tail=tail(-2, -22, .1, .6))),
    ('L', dict(hx=-9, hy=-21, lean=.42, bend=.30, hr=36, fn=(-10, 0), ff=(4, -3), an=(37, -30), af=(43, -33), han=45, haf=45, grip=.2, tail=tail(-9, -21, .3, .5))), ('L', dict(hx=-10, hy=-20, lean=.50, bend=.36, hr=40, fn=(-10, 0), ff=(4, -3), an=(38, -24), af=(45, -27), han=20, haf=10, grip=.8, prop='shell', pa=-1.4, tail=tail(-10, -20, .35, .4))),
    ('L', dict(hx=-3, hy=-20, lean=-.02, hr=8, fn=(-6, 0), ff=(9, -3), an=(27, -50), af=(35, -62), han=-30, haf=-45, grip=.75, prop='shell', pa=-1.25, tail=tail(-3, -20, .2, .7))), ('', dict(hx=1, hy=-21, lean=-.10, bend=-.05, hr=1, fn=(-4, 0), ff=(12, -3.4), an=(27, -54), af=(35, -68), han=-35, haf=-50, grip=.75, prop='shell', pa=-1.2, tail=tail(1, -21, .1, .8))),
    ('', dict(hx=2, hy=-22, lean=.02, hr=-2, fn=(-5, 0), ff=(14, -3.4), an=(38, -70), af=(43, -84), han=-35, haf=-45, grip=.75, prop='shell', pa=-1.15, tail=tail(2, -22, .2, .6))), ('', dict(hx=4, hy=-24, lean=.10, hr=-4, fn=(-6, 0), rn=10, ff=(17, -3.4), an=(44, -88), af=(49, -101), han=-30, haf=-40, grip=.75, prop='shell', pa=2.05, tail=tail(4, -24, .3, .4))),
    ('', dict(hx=5, hy=-25, lean=.14, hr=0, fn=(-6, 0), rn=16, ff=(18, -3.4), an=(47, -93), af=(52, -104), han=-25, haf=-35, grip=.75, prop='shell', pa=2.09, tail=tail(5, -25, .35, .6))), ('', dict(hx=5, hy=-24.4, lean=.13, hr=1, fn=(-6, 0), rn=14, ff=(18, -3.4), an=(47, -91), af=(52, -102), han=-25, haf=-35, grip=.75, prop='shell', pa=2.09, tail=tail(5, -24, .35, .3))),
    ('', dict(hx=4, hy=-23, lean=.10, hr=8, fn=(-6, 0), ff=(16, -3.4), an=(46, -86), af=(52, -90), han=-10, haf=-10, grip=.05, eye=1.1, tail=tail(4, -23, .3, .6))), ('', duck(.4)), ('', duck(.85)), ('', duck(1))]
def frames(who):
    """不打仗的时候：名字 → (朝左吗, 姿势)。上墙打仗的在 combat.py"""
    O = {}; add = lambda nm, L, left=False: O.update({f'{nm}{i}': (left, p) for i, p in enumerate(L)}); seq = lambda f, n: [f(k, n) for k in range(n)]
    for sd in ('', 'L') if who in ('dd', 'ny') else ('',): add('walk' + sd, seq(walk, 8), sd == 'L'); add('run' + sd, seq(run, 8), sd == 'L'); add('idle' + sd, seq(idle, 4), sd == 'L'); add('nap' + sd, seq({'dd': ball, 'ny': back}.get(who, slump), 4), sd == 'L')
    add('look', seq(look, 4)); add('wash', seq(wash, 6)); add('cheer', seq(cheer, 6)); add('eat', seq(eat, 4))
    if who in ('dd', 'ny'): add('dig', seq(dig, 6), False)
    if who == 'ny': add('digL', seq(dig, 6), True); add('eatL', seq(eat, 4), True)
    return O
