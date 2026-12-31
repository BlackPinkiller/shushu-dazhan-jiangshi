"""钢厂、盐角港和白水坝的界面小图。可在命令后面列图名，只重出这几张。
tools/scene 下 bash run.sh icons4.py [i_steel ...]，再回项目根目录 python tools/scene/icons4.py [i_steel ...]。
"""
import os, sys, json, math
from pathlib import Path
from contextlib import contextmanager
import numpy as np

HERE = Path(__file__).resolve().parent
ART = HERE.parents[1] / 'art'
RAW = ART / 'raw' / 'mill'
NAMES = ('i_steel i_ladle i_stove i_slagw i_canline i_saltpan i_buoy i_depth '
         'i_shock i_shock2 i_turbine i_gate i_canal c_laser c_coil c_lamp i_level').split()
if '--' in sys.argv:
    os.environ['OUT'] = str(RAW)
    sys.path.insert(0, str(HERE))
    from kit import Geo, AX, BY, lin, rot, stone, plank, tb, grid, mat, begin, sky, shoot, fbm, bpy
    import scrap
else:
    sys.path.insert(0, str(HERE.parent / 'paint'))
    from market import trim, fit, u8

def icon(name):
    raw = np.load(RAW / ('gd4_' + name + '.npy')).astype(np.float32)
    return fit(trim(u8(raw)))

def pack(names):
    sizes = {}
    for name in names:
        im = icon(name)
        im.save(ART / 'ui' / (name + '.webp'), quality=84, method=6, alpha_quality=88)
        sizes[name] = list(im.size)
    # 其他图也会并进同一张表，所有图写完才读最新的表。
    path = ART / 'ui.json'
    data = json.loads(path.read_text(encoding='utf8'))
    data['S'].update(sizes)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf8', newline='\n')

def render(names):
    global rng
    begin()
    m = scrap.mats()
    # 小图按 ui.py 收细锈斑，钢包和炉身保留 scrap 里整片的旧铁。
    m.update(steel=mat('铁净', .42, .2, .25, .22, grime=.3, metal=.75),
             enamel=mat('漆净', .55, .2, .2, .16, grime=.34, rust=.10),
             brass=mat('铜', .28, .1, .3, .1, grime=.15, metal=.85),
             china=mat('瓷', .26, .08, .18, .1, grime=.09),
             stone=mat('碎石', .85, .75, .45, .38, grime=.22),
             salt=mat('盐', .6, .42, .55, .15, grime=.035),
             leaf=mat('菜叶', .58, .22, .33, .26, grime=.04),
             water=mat('水', .16, .28, .1, .18, grime=.025, stretch=(.2, 1, 1)),
             lens=mat('镀膜', .13, 0, .08, .06, grime=0, metal=.58),
             hot=mat('钢水', .48, .2, .25, .15, emit=3.6, grime=0),
             arc=mat('电弧', .38, 0, .1, 0, emit=2.8, grime=0))
    sky(.9, 3.2, (-.5, -.6, .7), .4)
    for name in names:
        rng = np.random.default_rng(107 + NAMES.index(name))
        g = {k: Geo() for k in m}
        globals()[name](g)
        objects = [v.obj(name + k, m[k], smooth=k not in ('stone', 'salt')) for k, v in g.items() if v.n]
        # 用和 shoot 一致的斜投影算取景框，免得裁掉手柄、细线等突出物。
        x, y, z = np.vstack([p for v in g.values() for p in v.V]).T
        X, Y = x + AX * y, z + BY * y
        shoot('gd4_' + name, (X.min()-4, Y.min()-4, X.max()+4, Y.max()+4), 2.4, 64)
        for o in objects:
            bpy.data.objects.remove(o)

Z = (0, 0, 1)
FRONT = (0, -1, 0)
IRON, CUT, DARK, GOLD = '#727679', '#b5b9b7', '#373638', '#bf873b'
tau = math.tau

def col(c):
    return lin(c) if isinstance(c, str) else c

@contextmanager
def part(g, p, M):
    t = {k: Geo() for k in g}
    yield t
    for k, v in t.items():
        if v.n: g[k].merge(v, M, p)

def box(g, p, size, c, rd=.23, rough=0, M=None):
    v, f = stone(size, rd, 7, rough, int(rng.integers(100000)))
    g.add((v if M is None else v @ M.T) + p, f, col(c))

def rod(g, a, b, r, c, n=20):
    tb(g, [a, b], r, col(c), n)

def bar(g, a, b, w, d, c, up=FRONT):
    plank(g, a, b, w, d, col(c), up, int(rng.integers(100000)), 6, .3, .012)

def circle(n, start=0):
    a = np.arange(n) * tau / n + start
    return zip(np.cos(a), np.sin(a))

def axes(axis):
    w = np.array(axis, float)
    w /= np.linalg.norm(w)
    u = np.cross(FRONT if abs(w[2]) > .9 else Z, w)
    u /= np.linalg.norm(u)
    return u, np.cross(w, u), w

def turn(g, p, profile, c, axis=Z, n=48):
    # 截面可以沿着内壁折回来，敞口的钢包、尾翼环和灯罩都要看得见里面。
    u, v, w = axes(axis)
    a = np.arange(n)[:, None] * tau / n
    e = np.cos(a)*u + np.sin(a)*v
    V = np.vstack([p + h*w + r*e for h, r in profile])
    i = np.arange(n * (len(profile)-1))
    j = i//n*n + (i+1)%n
    g.add(V, np.c_[i, j, j+n, i+n], col(c))

def band(g, p, r, h, c, axis=Z, n=40):
    d = min(h*.18, r*.12)
    turn(g, p, [(-h/2, 0), (-h/2, r-d), (d-h/2, r), (h/2-d, r), (h/2, r-d), (h/2, 0)], c, axis, n)

def hoop(g, p, r, w, c, axis=Z):
    turn(g, p, [(w*math.sin(t), r+w*math.cos(t)) for t in np.linspace(0, tau, 13)], c, axis)

def studs(g, z, radius, n, r=1.1, c=CUT):
    for x, y in circle(n):
        band(g, (radius*x, radius*y, z), r, r*1.25, c, (x, y, 0), 10)

def i_steel(g):
    for x, y, h0, a in ((-13, 7, 4.2, -.56), (12, -4, 0, -.13)):
        with part(g, (x, y, h0), rot(az=a)) as t:
            for z, w, h in ((2, 25, 4), (15, 4.8, 24), (28, 25, 4)):
                box(t['enamel'], (0, 0, z), (w, 68, h), '#556b7a' if w == 25 else '#374452')
                box(t['steel'], (0, -34, z), (w, 1.5, h), '#b4bcc0')
            for u in (-11.8, 11.8):
                rod(t['steel'], (u, -33, 29.8), (u, 33, 29.8), .52, '#94a1a7')
    with part(g, (1, 2, 33.6), rot(ay=.12, az=-.31)) as t:
        # 四角穿孔，孔壁压暗，最上面一圈露出新切的亮边。
        for sx in (-1, 1):
            for sy in (-1, 1):
                x, y = sx*21, sy*10
                a = np.linspace(0, tau, 33)
                k = np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a)))
                u, v = np.cos(a)/k, np.sin(a)/k
                A = np.c_[np.where(u*sx > 0, 8*u, 21*u), np.where(v*sy > 0, 8*v, 10*v)]
                B = np.c_[np.cos(a), np.sin(a)]
                for L, R, h, j, m, c in ((A, 4.25*B, 7, 7, 'paint', '#8095a4'),
                                        (4.25*B, 3.45*B, 7, 6.3, 'steel', CUT),
                                        (3.45*B, 3.45*B, 6.3, 0, 'steel', DARK),
                                        (3.45*B, A, 0, 0, 'iron', IRON)):
                    P = np.vstack([np.c_[L, np.full(33, h)], np.c_[R, np.full(33, j)]])
                    i = np.arange(32)
                    t[m].add(P + (x, y, 0), np.c_[i, i+1, i+34, i+33], lin(c))
        for s in (-1, 1):
            box(t['steel'], (0, 18*s, 3.5), (58, 1, 7), '#8997a0')
            box(t['steel'], (29*s, 0, 3.5), (1, 36, 7), '#a0adb3')
            rod(t['steel'], (-28, 18*s, 7), (28, 18*s, 7), .5, CUT)

def i_ladle(g):
    # 包嘴和内衬同一圈，往前右方挑出一截。
    t = np.linspace(-math.pi, math.pi, 129)
    lip = np.clip(1-abs(t+.31)/.38, 0, 1)
    prof = [(0, 0, 0), (0, 23, 0), (3, 26, 0), (46, 32, 0), (51, 34, 1),
            (55, 34, 1), (56, 33, 1), (56, 29, 1), (54, 28, 1), (42, 27, 0), (3, 0, 0)]
    for i, ((z, r, k), (h, s, b)) in enumerate(zip(prof, prof[1:])):
        R = np.stack([r+23*k*lip, s+23*b*lip], axis=1)
        V, F = grid(R*np.cos(t[:, None]), R*np.sin(t[:, None]), np.array([z, h])+lip[:, None]*[k, b])
        g['paint' if i < 4 else 'steel'].add(V, F, lin('#895e45' if i < 4 else '#786759' if i < 7 else '#5b3325'))
    for z, r in ((5, 27), (22, 29.6), (42, 32)):
        turn(g['iron'], (0, 0, z), [(-3, r-2), (-2.6, r+1), (2, r+1.5), (3, r-1)], '#514c46')
        studs(g['steel'], z, r+1.4, 18, 1.35, '#aa9880')
    for s in (-1, 1):
        band(g['iron'], (34*s, 0, 32), 9, 14, '#635646', (1, 0, 0))
        band(g['steel'], (42*s, 0, 32), 6.5, 4, '#a28e71', (1, 0, 0))
        box(g['iron'], (36*s, 0, 46), (8, 11, 28), '#736153')
        hoop(g['steel'], (36*s, 0, 65), 7.5, 3.5, '#857566', FRONT)
    a, q = np.meshgrid(np.linspace(0, tau, 129), np.linspace(0, 1, 50), indexing='ij')
    X, Y = q*28*np.cos(a), q*28*np.sin(a)
    f = fbm(X*.075, Y*.075, s=70)
    V, F = grid(X, Y, 50 + f*.65)
    k = np.clip(.95 + .52*f - q**4*.7, 0, 1)
    g['hot'].add(V, F[:, ::-1], np.stack([.58+.4*k, .008+.128*k**2, .001+.011*k**4], -1).reshape(-1, 3))

def i_stove(g):
    for x, y, h in ((-31, 0, 62), (0, 6, 70), (31, 0, 61)):
        with part(g, (x, y, 0), np.eye(3)) as t:
            turn(t['paint'], (0, 0, 0), [(0, 0), (0, 14), (3, 14.5), (h, 14.5)] +
                 [(h+14*math.sin(a), 14.5*math.cos(a)) for a in np.linspace(.1, math.pi/2, 12)], '#985239')
            for z in (5, 23, h-3):
                band(t['steel'], (0, 0, z), 15.8, 5, '#414a51')
                studs(t['steel'], z, 15.5, 14, .98, '#c1a586')
            band(t['steel'], (0, -14, 14), 5, 3, '#968369', FRONT)
            band(t['iron'], (0, -16, 14), 3.7, 1, DARK, FRONT)
            rod(t['iron'], (0, -11, 42), (0, -24, 42), 5.6, '#7c7164')
            band(t['steel'], (0, -16, 42), 7, 2, '#ab8969', FRONT)
    rod(g['enamel'], (-37, -23, 42), (36, -23, 42), 6.3, '#777774')
    for x in (-36, -16, 16, 36):
        band(g['steel'], (x, -23, 42), 7.8, 3, '#aa8d6a', (1, 0, 0))

def i_slagw(g):
    with part(g, (0, 0, 0), rot(az=-.32)) as t:
        # 铲板的两侧卷起，中间的渣压住木柄前端的套筒。
        u, v = np.meshgrid(np.linspace(-1, 1, 35), np.linspace(0, 1, 18), indexing='ij')
        X, Y = u*(30-7*v), v*52-28
        H = v**2*10 + u**8*(4+6*v)
        for h, c in ((0, '#78848c'), (-2.4, '#444853')):
            V, F = grid(X, Y, H+h)
            t['steel'].add(V, F if h == 0 else F[:, ::-1], lin(c))
        for e in (0, -1):
            tb(t['steel'], np.c_[X[e], Y[e], H[e]-1], 1.5, lin('#989e9c'), 10)
        tb(t['steel'], np.c_[X[:, 0], Y[:, 0], H[:, 0]-1], 1.8, lin(CUT), 12)
        a, b = np.array([0, 11, 7]), np.array([10, 46, 49])
        rod(t['wood'], a, b, 4.8, '#9e6138')
        for f, r, w, c in ((.23, 6.2, 18, IRON), (.41, 6.7, 3, CUT), (.96, 5.2, 6, '#996637')):
            band(t['steel'], a+(b-a)*f, r, w, c, b-a)
        for j in range(110):
            f, a = rng.random()**.55, rng.uniform(0, tau)
            x, y = f*23*math.cos(a), f*19*math.sin(a)
            z = 6 + (1-f)*18 + .11*y + rng.uniform(-3, 2)
            size = rng.uniform(4, 10)
            box(t['stone'], (x, y-3, z), (size, size*.95, size*.88), rng.choice(
                ['#20242a', '#41454b', '#56575a', '#302e31', '#625958']), .52, .19, rot(*rng.uniform(0, 3, 3)))
    p = np.array([-25, -5, 50])
    d = np.array([.78, .1, -.62])
    for f, r, h, c, m in ((-21, 7, 15, '#346278', 'enamel'), (-14, 9, 5, GOLD, 'brass'),
                          (-8, 7, 9, '#8d9695', 'steel'), (-3, 5.5, 6, '#c09b5d', 'brass'), (0, 4, 1, DARK, 'rub')):
        band(g[m], p+d*f, r, h, c, d, 12 if f == -14 else 28)
    for i in range(5):
        u = np.linspace(0, 1, 15)
        P = p + np.c_[u*(19+i), u*(i-2)*3, -13*u-(9+1.4*i)*u**2]
        tb(g['water'], P, np.linspace(1.8, .85, len(u)), lin(('#51a2c5', '#92d4e7', '#e6f6f1')[i%3]), 10)
        for j in range(3):
            q = P[-1] + rng.uniform([-6, -8, 1], [8, 2, 9])
            box(g['water'], q, (2, 2, 3), '#98d7ec', .95)

def i_canline(g):
    green = '#357274'
    box(g['enamel'], (0, 0, 3), (59, 34, 7), green, .48)
    for x in (-23, 23):
        for y in (-11, 11):
            band(g['steel'], (x, y, 6.7), 2.5, 2.8, CUT, Z, 6)
    box(g['enamel'], (-20, 4, 35), (15, 17, 62), green, .58)
    box(g['enamel'], (-6, 4, 65), (44, 19, 14), green, .57)
    bar(g['enamel'], (-20, 5, 40), (-3, 5, 63), 10, 12, green)
    box(g['steel'], (-20, -5, 33), (5, 1.8, 43), '#818984')
    for z in (15, 51): band(g['brass'], (-20, -6, z), 2.3, 2, GOLD, FRONT, 6)
    # 罐头托盘、封轮和罐沿在同一条轴上。
    with part(g, (10, -1, 0), np.eye(3)) as t:
        for z, r, h, c in ((10, 10, 7, IRON), (14, 16, 4, CUT), (28, 12.7, 24, '#a4aaa8'),
                           (17, 13.5, 2, CUT), (39, 13.5, 2, CUT), (42, 10, 4, '#525858'),
                           (48, 6, 9, CUT), (55, 12, 6, '#797e79'), (74, 7, 12, CUT)):
            band(t['steel'], (0, 0, z), r, h, c)
        for z in (20, 35):
            band(t['enamel'], (0, 0, z), 13, 5, '#aa3824')
        band(t['china'], (0, 0, 27.5), 13, 10, '#e4cf95')
        band(t['enamel'], (0, 0, 64), 12, 15, green)
        for x in (-13, 13):
            band(t['steel'], (x, 0, 45), 4, 10, IRON)
        band(t['brass'], (0, 0, 78), 8, 6, '#ca9b51', Z, 8)
        bar(t['steel'], (0, 0, 80), (32, -5, 80), 6, 4, CUT, Z)
        rod(t['steel'], (31, -5, 79), (31, -5, 99), 2.4, IRON)
        turn(t['wood'], (31, -5, 82), [(0, 0), (1, 4), (6, 4), (13, 5.7), (17, 5), (18, 0)], '#a44c28')

def i_saltpan(g):
    a, f = np.meshgrid(np.linspace(0, tau, 70), np.linspace(.01, 1, 28), indexing='ij')
    X, Y = f*40*np.cos(a), f*27*np.sin(a)
    H = (1-f**1.34)*31 + fbm(.14*X, .14*Y, s=3)*4
    V, F = grid(X, Y, H)
    g['salt'].add(V, F[:, ::-1], lin('#dad6c7'))
    for i in range(260):
        a, f = rng.uniform(0, tau), rng.random()**.55
        x, y = 41*f*math.cos(a), 28*f*math.sin(a)
        z = max(0, (1-f**1.34)*31)+rng.uniform(-1, 2)
        size = rng.uniform(1.7, 5.7)
        box(g['salt'], (x, y, z), (size, size, size*.85), rng.choice(
            ['#c5c4bd', '#eee9d7', '#d5d6ce', '#dcd9ce']), .24, .11, rot(*rng.uniform(0, 3, 3)))
    with part(g, (-5, -24, 14), rot(az=-.43)) as t:
        box(t['wood'], (0, 0, 0), (54, 6, 7), '#92552d', .36, .025)
        for x in range(-24, 25, 6):
            bar(t['wood'], (x, 0, -1), (x, -5, -13), 3, 3.6, '#a06531')
        rod(t['wood'], (0, 0, 0), (27, 35, 52), 3.85, '#90552f')
        for x in (-18, 18):
            bar(t['wood'], (x, 1, 0), (6, 8, 11), 2.7, 2.8, '#97663a')
            band(t['steel'], (x, -3, 0), 1.5, 1.4, IRON, FRONT, 6)
        band(t['iron'], (7, 9, 13), 4.3, 5, IRON, (27, 35, 52))

def i_buoy(g):
    red = '#bc3825'
    turn(g['enamel'], (0, 0, 0), [(0, 0), (0, 12), (2, 16), (11, 29), (15, 30),
                                  (18, 30), (49, 12), (52, 12), (52, 0)], red)
    turn(g['enamel'], (0, 0, 0), [(28, 24.5), (37, 19.35)], '#e5dbba')
    for z, r, w, c in ((15, 30, 2, '#88291d'), (19, 29, 1.2, '#d76739'), (49, 13, 1.5, '#8c3025')):
        hoop(g['paint'], (0, 0, z), r, w, c)
    studs(g['steel'], 15, 32, 16, 1.2, '#ba8a64')
    for x, y in circle(6):
        rod(g['paint'], (29*x, 29*y, 18), (12*x, 12*y, 49), .83, '#8c3926')
    for z, r, h, c in ((53, 15, 4, DARK), (56, 11, 3, GOLD), (75, 13, 3, '#754734')):
        band(g['steel'], (0, 0, z), r, h, c)
    turn(g['win'], (0, 0, 57), [(0, 5), (3, 8), (13, 8), (17, 5)], '#ffab38')
    for x, y in circle(6, .35):
        rod(g['iron'], (12*x, 12*y, 54), (11*x, 11*y, 76), 1.25, '#443930')
    hoop(g['brass'], (0, 0, 66), 11.5, .83, '#775530')
    turn(g['enamel'], (0, 0, 75), [(0, 0), (0, 15), (2, 15), (8, 5), (8, 0)], red)
    hoop(g['iron'], (0, 0, 86), 4.7, 1.65, IRON, FRONT)

def i_depth(g):
    # 环尾翼与尾杆之间是通的，侧转一点才看得见里面的四片支撑。
    axis = (1, -.12, .72)
    with part(g, (0, 0, 0), np.stack(axes(axis), axis=1)) as t:
        turn(t['enamel'], (0, 0, 0), [(0, 0), (0, 6), (4, 13), (9, 17), (12, 17.7), (41, 17.7),
             (46, 17), (52, 14.5), (56, 10), (57, 6), (57, 0)], '#626840')
        band(t['enamel'], (0, 0, 39), 18, 6, '#cd9935')
        for z, r in ((12, 17.8), (43, 17.8), (5, 14.4)):
            hoop(t['steel'], (0, 0, z), r, .85, '#767968')
        band(t['brass'], (0, 0, 58), 6, 5, '#a9824a', Z, 8)
        band(t['steel'], (0, 0, 61), 3, 3, '#a9ab99')
        band(t['steel'], (0, 0, -19), 4.2, 45, '#777968')
        for z in (-4, -39):
            band(t['iron'], (0, 0, z), 6, 4, '#57604d')
        for x, y in circle(4, .5):
            bar(t['enamel'], (0, 0, -34), (14*x, 14*y, -37), 14, 1.8, '#7d815a', (-y, x, 0))
        turn(t['enamel'], (0, 0, 0), [(-44, 12), (-44, 14), (-30, 14), (-30, 12), (-44, 12)], '#5a6146')
        for z in (-44, -30):
            hoop(t['steel'], (0, 0, z), 13.5, .85, '#a6a794')

def spark(g, path, width):
    # 蓝边和白芯分两道，印在亮纸上还能看见电弧的折角。
    P = np.array(path, float)
    for a, b in zip(P, P[1:]):
        for w, c, shift in ((width, '#164aa9', 0), (width*.49, '#82dbff', 1)):
            offset = np.array([AX, -1, BY])*width*shift
            rod(g['arc'], a+offset, b+offset, w, c, 10)

def cable(g, a, b, r, sag, c):
    u = np.linspace(0, 1, 32)[:, None]
    P = (1-u)*a+u*b-u*(1-u)*[0, 0, 4*sag]
    tb(g['steel'], P, r, lin(c), 14)

def i_shock(g):
    box(g['wood'], (-19, 0, 39), (19, 18, 78), '#a77342', .42, .042)
    for x, h, c in ((-25, 39, '#7a4a29'), (-18, 12, '#77512c'), (-14, 64, '#d1965c')):
        rod(g['wood'], (x, -9, h-10), (x+.65, -9, h+10), .67, c)
    for z in (28, 64):
        box(g['iron'], (-19, -9, z), (17, 4, 14), '#68574a')
        rod(g['steel'], (-19, -9, z), (-19, -29, z), 3.8, IRON)
        turn(g['china'], (-19, -11, z), [(0, 5), (3, 9), (6, 9), (7, 5), (10, 5),
                                         (11, 9), (14, 9), (16, 6), (16, 0)], '#f2e8cd', FRONT)
        band(g['brass'], (-19, -28, z), 3.1, 3, '#b78f46', FRONT, 6)
        cable(g, (-45, -26, z+6), (-19, -26, z+6), 1.72, .9, '#636f74')
        cable(g, (-19, -26, z+6), (49, -26, z+17), 1.72, 3, '#636f74')
    spark(g, [(18, -28, 74), (11, -28, 65), (14, -28, 64), (10, -28, 58),
              (22, -28, 61), (16, -28, 51), (19, -28, 49), (12, -28, 37)], 1.7)
    spark(g, [(18, -28, 54), (25, -28, 52), (29, -28, 56)], .83)

def i_shock2(g):
    for s in (-1, 1):
        bar(g['enamel'], (-24+s*14, 0, 0), (-24+s*7, 0, 90), 5.5, 7, '#52606a')
        for j in range(3):
            w = 14-j*2.3
            bar(g['steel'], (-24+s*w, 0, 29*j+1), (-24-s*(w-2), 0, 29*j+29), 3.1, 4, '#9b9583')
    for j in range(3):
        z = 16+j*29
        box(g['enamel'], (-21, 0, z), (36, 10, 7), '#64737c')
        for x in (-33, -23):
            band(g['steel'], (x, -5, z), 2, 2.5, CUT, FRONT, 6)
        rod(g['steel'], (-5, 0, z), (24, 0, z), 3.6, '#697079')
        for x in (0, 7, 14):
            turn(g['china'], (x, 0, z), [(-4, 4), (-1, 5), (1, 9.5), (3, 9.5), (3.5, 8), (2.4, 4)], '#bfdbda', (1, 0, 0))
        band(g['brass'], (20, 0, z), 5, 5, GOLD, (1, 0, 0), 8)
        cable(g, (22, 0, z), (62, 1, z+7), 2.55, 2, '#62666a')
    spark(g, [(51, -3, 79), (40, -3, 70), (42, -3, 67), (34, -3, 57), (47, -3, 61),
              (41, -3, 50), (43, -3, 48), (31, -3, 39), (46, -3, 42),
              (35, -3, 25), (40, -3, 25), (35, -3, 17)], 2.45)
    spark(g, [(36, -4, 45), (27, -4, 38), (29, -4, 32), (21, -4, 26)], 1.25)
    spark(g, [(43, -4, 36), (53, -4, 33), (51, -4, 28), (60, -4, 24)], 1.28)

def i_turbine(g):
    with part(g, (0, 0, 0), np.stack(axes((.08, -1, .2)), axis=1)) as t:
        turn(t['paint'], (0, 0, 0), [(-20, 0), (-20, 19), (-18, 29), (-12, 39), (-8, 41),
                                     (-5, 41), (-5, 0)], '#51776c')
        band(t['iron'], (0, 0, -6), 36, 4.5, '#42301c')
        # 从出水口看进去，叶片从轮毂卷到外缘，出口端沿轴向扭转。
        u, v = np.meshgrid(np.linspace(0, 1, 28), np.linspace(0, 1, 19), indexing='ij')
        for i in range(11):
            a = i*tau/11 + 1.14*u - .56*v*(.5+u)
            r = 8 + (29-3*v)*u
            h = -5 + (1-(1-v)**2.6)*(23-4*np.sin(u*math.pi))
            V, F = grid(r*np.cos(a), r*np.sin(a), h)
            tint = (.56+.50*v+.12*np.sin(u*math.pi))[..., None]*lin('#e8ae59')
            t['brass'].add(V, F, tint.reshape(-1, 3))
            tb(t['brass'], V.reshape(*u.shape, 3)[:, -1], 1.5, lin('#e2b564'), 12)
        turn(t['enamel'], (0, 0, 0), [(5, 35), (2, 41), (6, 42), (16, 40), (18, 38),
                                      (18, 33), (16, 32), (5, 35)], '#6d786c')
        for z, r in ((4, 41), (17, 39), (18, 33)):
            hoop(t['brass'], (0, 0, z), r, 1.35, '#c19c5a')
        for x, y in circle(12):
            band(t['steel'], (36*x, 36*y, 18), 1.4, 1.7, '#b7b196', Z, 6)
        turn(t['brass'], (0, 0, 0), [(-5, 12), (12, 12), (21, 10), (24, 6), (24, 0)], '#a16c2e')
        band(t['steel'], (0, 0, 25), 6.7, 5, '#999286', Z, 6)
        band(t['iron'], (0, 0, 28), 3.2, 1, '#473e31')

def i_gate(g):
    box(g['enamel'], (0, 0, 30), (67, 7, 56), '#416471')
    for s in (-1, 1):
        x = 36*s
        box(g['iron'], (x, 0, 31), (9, 16, 62), '#686259')
        box(g['steel'], (x, -8, 31), (10, 3, 62), '#8f9290')
        bar(g['enamel'], (0, -6, 30), (s*31, -6, 5), 4.5, 5, '#77929a')
        bar(g['enamel'], (0, -6, 30), (s*31, -6, 55), 4.5, 5, '#77929a')
        for z in (5, 30, 55):
            band(g['steel'], (x, -10, z), 2.5, 2.5, DARK, FRONT, 6)
    for z in (5, 30, 55):
        box(g['enamel'], (0, -7, z), (64, 6, 5), '#809294')
    box(g['steel'], (0, -8, 30), (5, 5, 54), '#848d8b')
    box(g['iron'], (0, 0, 62), (83, 16, 6), '#726350')
    band(g['brass'], (0, 0, 67), 9, 6, GOLD, Z, 8)
    rod(g['steel'], (0, 0, 67), (0, 0, 91), 4.3, '#535757')
    a = np.linspace(0, 12*math.pi, 150)
    tb(g['steel'], np.c_[4.5*np.cos(a), 4.5*np.sin(a), 70+a*.48], 1.15, lin(CUT), 9)
    hoop(g['enamel'], (0, 0, 90), 20, 3.1, '#b63721')
    for x, y in circle(5):
        rod(g['enamel'], (0, 0, 90), (20*x, 20*y, 90), 1.7, '#a73324')
    band(g['brass'], (0, 0, 91), 5.5, 6, '#c79a57', Z, 6)

def i_canal(g):
    with part(g, (0, 0, 0), rot(az=.54)) as t:
        for y in (-14, 0, 14):
            box(t['wood'], (0, y, 0), (88, 14, 5), '#735037', .22, .025)
        for s in (-1, 1):
            for z, c in ((6, '#86542d'), (16, '#a57844')):
                box(t['wood'], (0, 21*s, z), (89, 4, 9.7), c, .21, .045)
            rod(t['wood'], (-44, 21*s, 20), (44, 21*s, 20), 1.35, '#d0a467')
            for x in (-36, -3, 33):
                box(t['iron'], (x, 24*s, 9), (5, 3.4, 25), '#5c5550')
                for z in (3, 16):
                    band(t['steel'], (x, 26*s, z), 1.5, 2, CUT, (0, 1, 0), 8)
        for x in (-36, -3, 33):
            box(t['wood'], (x, 0, -4), (8, 53, 6), '#966a40')
        u, v = np.meshgrid(np.linspace(0, 1.22, 93), np.linspace(-1, 1, 44), indexing='ij')
        spill = np.maximum(u-1, 0)/.22
        x = 44-88*np.minimum(u, 1)-(12+1.5*np.sin(v*17))*spill**.7
        y = v*(19-3*spill)
        w = fbm(x*.035, y*.3, s=21)
        z = 14+u+w*1.55-spill**1.8*(18+6*w+2.5*np.sin(v*18))
        V, F = grid(x, y, z)
        k = np.clip(.4+.38*w+.38*abs(v)**8+.12*spill, 0, 1)
        t['water'].add(V, F[:, ::-1], (lin('#14465b')+k[..., None]*lin('#63b3c3')).reshape(-1, 3))
        for j in (1, 12, 17, 29, 37):
            P = V.reshape(*x.shape, 3)[77:, j]
            tb(t['water'], P+[-.45, 0, .6], np.linspace(1.05, .28, len(P)), lin('#98d6dc'), 10)
            box(t['water'], P[-1]+[-1, 0, -3], (1.65, 1.7, 3.8), '#8cc8d2', .95)
        for j in range(13):
            a = rng.integers(0, 78)
            P = V.reshape(*x.shape, 3)[a:a+14, rng.integers(1, 43)]
            tb(t['water'], P, .66*np.sin(np.linspace(.02, 3.1, len(P))), lin('#cbe7de'), 8)

def c_laser(g):
    for z, r, h, c in ((4, 29, 8, '#4f5455'), (10, 25, 5, '#868987'), (15, 22, 6, '#37393c')):
        band(g['steel'], (0, 0, z), r, h, c)
    studs(g['steel'], 5, 29, 16, 1.4, CUT)
    box(g['enamel'], (0, 0, 21), (35, 39, 11), '#76837f', .4)
    for s in (-1, 1):
        box(g['enamel'], (0, 18*s, 31), (23, 7, 28), '#858e86', .65)
        band(g['steel'], (0, 22*s, 39), 9, 5, '#404c53', FRONT)
        band(g['brass'], (0, 25*s, 39), 5, 3, '#ad884e', FRONT, 8)
    with part(g, (0, 0, 40), np.stack(axes((1, -.40, .78)), axis=1)) as t:
        box(t['enamel'], (0, 0, -11), (31, 30, 41), '#777e77', .47)
        for z in range(-29, -10, 5):
            band(t['steel'], (0, 0, z), 18, 2.6, '#4b5053')
        for z, r, h, c in ((19, 17, 31, '#a4a794'), (8, 18.5, 5, '#42494d'),
                           (29, 18, 3, '#646d6e'), (38, 19, 12, '#a1aa9f')):
            band(t['enamel'], (0, 0, z), r, h, c)
        for x, y in circle(10):
            rod(t['steel'], (16.5*x, 16.5*y, 11), (16.5*x, 16.5*y, 27), 1.2, '#d0cbb4')
        turn(t['steel'], (0, 0, 0), [(42, 18), (44, 20), (49, 20), (50, 18), (50, 15), (44, 14)], '#434852')
        hoop(t['brass'], (0, 0, 49.8), 15.5, .92, '#b69054')
        # 镀膜颜色沿镜片曲面变化，留一道窄的反光，玻璃外没有光晕。
        a, r = np.meshgrid(np.linspace(0, tau, 92), np.linspace(.001, 15, 38), indexing='ij')
        X, Y = np.cos(a)*r, np.sin(a)*r
        V, F = grid(X, Y, 49.6-.017*r*r)
        tint = (lin('#15113f') + np.exp(-((Y+.35*X+7)/5)**2)[..., None]*lin('#512c9f')
                + np.exp(-((Y+.47*X-8)/2.4)**2)[..., None]*lin('#466ad2'))
        t['lens'].add(V, F[:, ::-1], tint.reshape(-1, 3))
        for x, y, r in ((-7, 6, 2.7), (-3, 9, .93)):
            box(t['china'], (x, y, 49.6-.017*(x*x+y*y)), (r*2.5, r*1.3, r*.78), '#a8ceff', 1, M=rot(az=.55))

def c_coil(g):
    with part(g, (0, 0, 0), np.stack(axes((1, -.14, .66)), axis=1)) as t:
        box(t['enamel'], (0, 0, -36), (26, 26, 25), '#485662', .3)
        for x in (-1, 1):
            box(t['steel'], (x*7, 0, 10), (6, 14, 116), '#85929b')
            box(t['enamel'], (x*7, 0, 48), (9, 18, 6), '#3b4249')
            box(t['steel'], (x*7, 0, 68), (6.8, 14.5, 2), CUT)
        band(t['iron'], (0, 0, 2), 12.1, 69, DARK)
        for z in (-29, -6, 17, 40):
            band(t['enamel'], (0, 0, z), 16, 5, '#4f5b5e', Z, 10)
            hoop(t['steel'], (0, 0, z+2), 14.8, .95, '#acb2ae')
        for z in (-26, -3, 20):
            a = np.linspace(0, 5*tau, 186)
            P = np.c_[13.2*np.cos(a), 13.2*np.sin(a), z+1.7+a*3.51/tau]
            tb(t['brass'], P, 1.85, lin('#dc7738'), 14)
        for s in (-1, 1):
            rod(t['steel'], (s*14, 0, -43), (s*14, 0, 40), 1.65, IRON)
            band(t['brass'], (s*14, 0, -37), 3, 8, GOLD)
            tb(t['rub'], [(s*14, 0, -40), (s*18, 0, -48), (s*17, 0, -54),
                          (s*11, 0, -57), (s*6, 0, -56), (s*4, 0, -46)], 2.6, lin('#392c25'), 12)

def c_lamp(g):
    # 让灯口略向外，罩子的里沿和灯泡在斜投影下也能露出来。
    with part(g, (0, 0, 72), rot(ax=-.48)) as t:
        turn(t['enamel'], (0, 0, 0), [(0, 35), (2, 35), (4, 31), (11, 22), (18, 18), (23, 16),
                                      (25, 11), (25, 0)], '#286659')
        turn(t['china'], (0, 0, 0), [(0, 35), (.4, 33), (10, 20), (16, 13), (17, 0)], '#e5cf9e')
        hoop(t['steel'], (0, 0, 0), 35, 1.75, '#424f48')
        for z, r, h, c in ((26, 11, 4, '#383e38'), (31, 7, 7, '#9e7c4e'), (35, 5, 4, DARK)):
            band(t['steel'], (0, 0, z), r, h, c)
        tb(t['rub'], [(0, 0, 36), (0, -2, 41), (-3, -4, 46), (-4, -5, 50)], 2.6, lin('#3a3431'), 16)
        band(t['brass'], (0, 0, 7), 9, 14, '#ad8144')
        bulb = [(-24, 0), (-23, 5), (-20, 9), (-16, 12), (-10, 12.5), (-6, 11), (0, 7), (4, 7)]
        warm = ['#f88827', '#ff9731', '#ffc059', '#ffd978', '#ffbc44', '#eb8522', '#df6d16', '#ad581a']
        turn(t['win'], (0, 0, 0), bulb, np.repeat([lin(c) for c in warm], 48, axis=0))
    for i, (x, y, h) in enumerate(((-29, 1, 18), (27, 4, 20), (-14, 5, 28), (12, 5, 27),
                                    (24, -7, 16), (-19, -9, 17), (2, -12, 20))):
        a, b = np.meshgrid(np.linspace(.01, 1, 22), np.linspace(-1, 1, 13), indexing='ij')
        w = np.sin(math.pi*a)**.65 * (8+2*(i%3)) * b * (1+.11*np.sin(18*a))
        L = math.hypot(x, y)
        X, Y = x*a**1.45-w*y/L, y*a**1.45+w*x/L
        H = h*(1.55*a-.55*a**2) + .28*abs(w) + .68*np.sin(19*a)*b
        V, F = grid(X, Y, H)
        c = lin(('#62842d', '#779735', '#48722c')[i%3])*(.5+.85*a[..., None])
        g['leaf'].add(V, F, c.reshape(-1, 3))
        tb(g['leaf'], V.reshape(*X.shape, 3)[:, 6]+[0, 0, .4], np.linspace(1.7, .22, 22), lin('#acbc55'), 8)

def i_level(g):
    # 在水面处断开刻度，用泡沫勾出标尺与水的交线。
    box(g['wood'], (0, 0, 36), (24, 8, 88), '#786448', .17, .018)
    box(g['china'], (0, -4, 40), (22, 2, 80), '#ebe7d1')
    for j in range(4):
        z = 6+j*18
        s = 1 if j%2 else -1
        box(g['enamel'], (s*6, -5.2, z+8), (9.8, .9, 17), '#bc3221')
        for i in range(4):
            w = 9 if i == 0 else 5
            box(g['enamel'], (-s*(10.7-w/2), -5.4, z+2+i*4), (w, .75, 1.8), '#bd3422')
    band(g['steel'], (0, -5.5, 78), 1.5, 1.2, IRON, FRONT, 6)
    a, f = np.meshgrid(np.linspace(0, tau, 140), np.linspace(.03, 1, 45), indexing='ij')
    k = 1+.072*np.sin(7*a)+.037*np.cos(13*a)
    X, Y = f*34*k*np.cos(a), f*18*k*np.sin(a)
    W = np.sin(20*f+np.sin(3*a)+.3*fbm(X*.4, Y*.4))
    H = 3 + W*1.26 + fbm(X*.14, Y*.27, s=4)*.92
    V, F = grid(X, Y, H)
    c = lin('#205977')+(.38+.32*W[..., None])*lin('#69bcc9')
    g['water'].add(V, F[:, ::-1], c.reshape(-1, 3))
    for j in range(14):
        a = rng.uniform(0, tau)
        b = a+rng.uniform(.28, 1.6)
        r = rng.uniform(.5, 1)
        q = np.linspace(a, b, 24)
        P = np.c_[32*r*np.cos(q), 18*r*np.sin(q), 4.6+.48*np.sin(q*8)]
        tb(g['water'], P, np.sin(np.linspace(.03, 3.11, 24))*.94, lin('#b8e3e6'), 9)
    for x in (-12, 12):
        tb(g['water'], [(x*1.5, -6, 4), (x, -6, 6.5), (x*.45, -6, 5), (0, -6, 4)], [1, 2, 1.5, .2], lin('#cef2ee'), 10)

if __name__ == '__main__':
    blender = '--' in sys.argv
    args = sys.argv[sys.argv.index('--')+1:] if blender else sys.argv[1:]
    if set(args) - set(NAMES): raise ValueError(args)
    (render if blender else pack)(args or NAMES)
