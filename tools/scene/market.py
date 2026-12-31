"""铁桥贸易站（买卖页顶上那条画）：铁路桥底下一条旧驳船，甲板上三个摊——左钢厂、中海港、右大坝。正对着看。
OUT=art/raw sh run.sh market.py；调色、天空、进 art/ui 在 tools/paint/market.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concept import *
from tents import bulbs, pole, KHK
def lantern(G, x, y, z): tb(G['iron'], [(x, y, z + 9), (x, y, z + 5.4)], .5, lin('#3b3835'), 5); V, F = stone((5, 5, 6.6), .8, 4, 0); G['win'].add(V + (x, y, z), F, lin('#ffc06a') * 2.1); V, F = stone((6.4, 6.4, 1.6), .5, 3, 0); G['iron'].add(V + (x, y, z + 4.2), F, lin('#4a4743'))
K = float(os.environ.get('T', 0)) or 3.2; BY_ = .30; W3 = (-300, 0, 300)
def awning(G, x, c1, c2, w=118, y0=-30, y1=40, h=88, n=9, tin=False):
    """摊的顶：四根杆子，前低后高，前沿垂一条边"""
    for sx in (-1, 1): cyl(G['wood'], (x + sx * w / 2, y0 + 2, 0), (x + sx * w / 2, y0 + 2, h - 8), 1.7, pick(WOOD), 8); cyl(G['wood'], (x + sx * w / 2, y1, 0), (x + sx * w / 2, y1, h + 8), 1.7, pick(WOOD), 8)
    if tin: [corr(G['paint'], (x + (i - 1.5) * (w + 10) / 3, y0 - 9, h - 9), fr((1, 0, 0), (0, 1, .20)), w / 3 + 5, 86, lin(c1 if i % 2 else c2), 5.5, 1.4, 0, 1.6) for i in range(3)]; return
    u, v = np.meshgrid(np.linspace(-.5, .5, 150), np.linspace(0, 1, 40), indexing='ij'); X = x + u * (w + 12); Y = y0 - 8 + v * (y1 - y0 + 12); Z = h - 8 + 17 * v - 3.2 * np.abs(np.sin((u + .5) * math.pi * 2)) * np.sin(v * math.pi) + 1. * fbm(u * 9, v * 5, 0, int(x) & 7)
    st = ((u + .5) * n).astype(int) % 2 == 0; C = np.where(st[..., None], lin(c1), lin(c2)) * (1 + .16 * fbm(u * 14, v * 9, 3))[..., None]; V, F = grid(X, Y, Z); G['bag'].add(V, F, np.clip(C, .003, 1).reshape(-1, 3))
    v2 = np.linspace(0, 1, 12); U, V2 = np.meshgrid(np.linspace(-.5, .5, 200), v2, indexing='ij'); sc = 7 + 3.4 * np.abs(np.sin((U + .5) * n * math.pi)); st = ((U + .5) * n).astype(int) % 2 == 0; C = np.where(st[..., None], lin(c1), lin(c2)) * .86; V, F = grid(x + U * (w + 12), y0 - 8.4 - .8 * np.sin(U * 60), h - 8 - V2 * sc); G['bag'].add(V, F, C.reshape(-1, 3))
def counter(G, x, c, w=96, y=-22, h=27):
    [plank(G['wood'], (x - w / 2, y - 12 + 8 * i, h), (x + w / 2, y - 12 + 8 * i, h), 7.6, 2.6, pick(WOOD), UP, int(x) + i, 4) for i in range(4)]; [slab(G['wood'], (x - w / 2 + 10 + i * 19.2, y - 14, h - 14), fr((1, 0, R(-.02, .02)), (0, 0, 1)), 18.4, 25, 1.6, lin(c) * R(.86, 1.1), .1, 3, .02) for i in range(5)]
def sign(G, x, z, w, c, y=-40): slab(G['paint'], (x, y, z), fr((1, 0, .02), (0, 0, 1)), w, 15, 1.6, lin(c), .1, 4, .02); [cyl(G['iron'], (x + s * w * .4, y, z + 7), (x + s * w * .4, y + 8, z + 16), .4, '#2c2a28', 4) for s in (-1, 1)]
def shellr(G, x, y, z, h=26, r=3.6, c='#6a6f4a', cs=True): lathe(G['gun'], (x, y, z + (h * .42 if cs else 0)), [(0, r * .92), (h * .3, r), (h * .44, r * .82), (h * .55, r * .42), (h * .6, .2)], c, 18); cs and lathe(G['brass'], (x, y, z), [(0, r * 1.14), (1, r * 1.14), (1.2, r), (h * .42, r * .94)], '#b98a3a', 18)
def mill(G, x):
    awning(G, x, '#7a4636', '#8c8478', tin=True); counter(G, x, '#5a3a2e')
    [shellr(G, x - 40 + 8.6 * i, -20 + (i % 2) * 5, 28.4, 24 - (i % 3) * 2) for i in range(5)]; [blk(G['iron'], (x + 6 + 8 * i, -28, 28.4 + 5 * j), (x + 13.4 + 8 * i, -8, 33 + 5 * j), pick(['#7d8287', '#8c9094', '#6d7277']), .12, 3) for j in range(2) for i in range(3 - j)]; crate(G, (x + 41, -19, 28.6), (17, 14, 10), .1, '#5c6443')
    [shellr(G, x - 47 + 10 * i, -44, 0, 34, 4.6, '#5d5a4c', False) for i in range(3)]; [cyl(G['iron'], (x + 20 + 9 * i + 4.5 * j, -46, 4.4 + 7.8 * j), (x + 20 + 9 * i + 4.5 * j, -8, 4.4 + 7.8 * j), 4.3, pick(['#8b5a3a', '#7d7b76', '#6d6a64']), 16) for j in range(2) for i in range(4 - j)]
    [cyl(G['iron'], (x + s * 30, 26, 72), (x + s * 30, 26, 88), .5, '#2c2a28', 4) for s in (-1, 1)]; cyl(G['iron'], (x - 34, 26, 72), (x + 34, 26, 72), .9, '#3a3735', 6); [tb(G['iron'], [(x - 24 + 12 * i, 26, 72), (x - 24 + 12 * i, 26, 60 - i % 2 * 4), (x - 21 + 12 * i, 26, 56 - i % 2 * 4), (x - 24 + 12 * i, 26, 54 - i % 2 * 4)], .9, lin('#55504b'), 6) for i in range(5)]
    lathe(G['paint'], (x + 66, -30, 0), [(0, 9), (22, 9), (22.2, 8), (6, 7.6)], '#4a3d36', 20); V, F = stone((13, 13, 6), .8, 5, .3, 3); G['hot'].add(V + (x + 66, -30, 20), F, lin('#ff6a1c') * .30)
def port_(G, x):
    awning(G, x, '#2f5f7c', '#d8d0ba'); counter(G, x, '#3d5f70')
    cyl(G['wood'], (x - 54, -34, 72), (x + 54, -34, 72), 1., '#8a7257', 7)
    for i in (0, 1, 2, 3, 8, 9):                                       # 挂着的熏鱼
        px, l = x - 44 + 11 * i, R(17, 22); s_, a = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 2 * math.pi, 20), indexing='ij'); r = 3.7 * np.sin(np.clip(s_ * 1.04, 0, 1) * math.pi) ** .6 + .3; c = mx(L3('#b8702c'), L3('#54301a'), ss(-.6, .8, np.cos(a) + .4 * np.sin(s_ * 40 + i))); V, F = grid(px + r * np.cos(a), -34 + r * .5 * np.sin(a), 69 - s_ * l); G['fish'].add(V, F, c.reshape(-1, 3)); T = np.array([(px, -34, 69 - l + 1), (px - 4, -34, 64 - l), (px + 4, -34, 64 - l)]); G['fish'].add(T, [(0, 1, 2)], lin('#5a3018')); cyl(G['wood'], (px, -34, 72), (px, -34, 68), .35, '#c9b48a', 4)
    for j in range(3):
        for i in range(5 - j): lathe(G['paint'], (x - 42 + 8.8 * i + 4.4 * j, -22, 28.4 + 9 * j), [(0, 4), (.4, 4.2), (8, 4.2), (8.4, 4), (8.5, .2)], ['#a8432c', '#3f6a86', '#a8432c', '#c08a2c'][(i + j) % 4], 18)
    [(lathe(G['glass'], (x + 14 + 7.5 * i, -24 + (i % 2) * 6, 28.4), [(0, 2.8), (9, 2.8), (11, 1.8), (12, 1.8)], ['#7a2f1c', '#8a7a3c', '#3c4a2a', '#6a4a2a'][i % 4], 14), lathe(G['paint'], (x + 14 + 7.5 * i, -24 + (i % 2) * 6, 40), [(0, 2.1), (2.6, 2.1), (2.7, .1)], '#b8432c' if i % 2 else '#4a4743', 14)) for i in range(5)]
    for px, py, c in ((x - 58, -44, '#c4562c'), (x + 60, -40, '#d0b070')): lathe(G['paint'], (px, py, 0), [(0, 4), (3, 9), (10, 10.4), (17, 9), (22, 3), (26, 2)], c, 22)
    M = rot(math.pi / 2, 0, 0); a = np.linspace(0, 2 * math.pi, 44); tb(G['paint'], np.c_[x + 36 + 12 * np.cos(a), np.full(44, -44.), 13 + 12 * np.sin(a)], 3.2, lin('#d8d0ba'), 12); [tb(G['paint'], np.c_[x + 36 + 12 * np.cos(q), np.full(9, -44.), 13 + 12 * np.sin(q)], 3.5, lin('#a8432c'), 12) for q in (np.linspace(b - .3, b + .3, 9) for b in (0, 1.57, 3.14, 4.71))]
    crate(G, (x - 28, -44, 0), (26, 16, 13), .08, '#8a7257'); crate(G, (x - 26, -44, 13.4), (22, 14, 10), -.1, '#7a5a3c')
def dam_(G, x):
    awning(G, x, '#6f8f86', '#c9c6b6', n=7); counter(G, x, '#4f6458')
    def cheese(px, py, pz, r, h, c): lathe(G['cheese'], (px, py, pz), [(0, r * .96), (h * .2, r), (h * .8, r), (h, r * .95), (h + .05, .1)], c, 40)
    for i, (dx, r) in enumerate(((-34, 12), (-8, 11))): [cheese(x + dx + R(-.6, .6), -20, 28.4 + 8 * j, r - j * .8, 7.4, ['#d79a34', '#c4702a', '#e0b04c'][(i + j) % 3]) for j in range(3 - i)]
    lathe(G['wood'], (x + 22, -22, 28.4), [(0, 14), (1.6, 14), (1.7, .1)], '#a5825a', 30)
    for i in range(3): t = Geo(); P = np.array([(0, 0, 0), (12, -4, 0), (12, 4, 0), (0, 0, 7), (12, -4, 7), (12, 4, 7)], float); t.add(P[[0, 1, 4, 3]], [(0, 1, 2, 3)], lin('#f0c558')); t.add(P[[2, 0, 3, 5]], [(0, 1, 2, 3)], lin('#f0c558')); t.add(P[3:], [(0, 1, 2)], lin('#d79a34')); t.add(P[[1, 2, 5, 4]], [(0, 1, 2, 3)], lin('#c4702a')); G['cheese'].merge(t, rot(0, 0, -2.0 + i * 1.2), (x + 22, -23, 30.2))
    [(lathe(G['paint'], (x + 40 + 7 * (i % 2), -26 + 9 * (i // 2), 28.4), [(0, 3), (2, 4.6), (3, 3), (5, 4.4), (6, 2.6), (8, 3.8), (9, 2), (11, 1.4)], '#dcd8cc' if i % 3 else '#6a4030', 18)) for i in range(4)]                # 瓷瓶子
    [tb(G['bag'], [(x - 46, -46 + R(-1, 1), 4 + 6.4 * j), (x - 16, -46, 4 + 6.4 * j)], 4.2, lin(c), 14) for j, c in enumerate(('#7a3f32', '#c9c2ae', '#4c6a64'))]                                                      # 毛毯卷
    for k in (0, 1): tb(G['wood'], [(x + 52 + 5 * k, -36, 0), (x + 54 + 5 * k, -34, 58), (x + 54.6 + 5 * k, -36, 64), (x + 55 + 5 * k, -39, 67)], 1.7, lin(['#a5502c', '#8a7340'][k]), 8)      # 靠着的雪板
    drumcan(G, (x + 26, -44, 0), '#3d5a66', 9, 24); crate(G, (x + 4, -46, 0), (20, 15, 12), -.06, '#6c6443')
def scale_(G, x, y):         # 台秤：装车的货在这儿过一遍
    blk(G['iron'], (x - 16, y - 12, 0), (x + 16, y + 12, 5), '#4c5358', .1, 3); [cyl(G['iron'], (x + 12, y + 10, 5), (x + 12, y + 10, 44), 1.8, '#4c5358', 10)]; t = Geo(); lathe(t, (0, 0, 0), [(0, 10), (4, 10), (4.4, 9)], '#5a6468', 36); lathe(t, (0, 0, 4.2), [(0, 9), (.2, 9), (.3, .1)], '#e2dac2', 36); G['paint'].merge(t, rot(math.pi / 2, 0, 0), (x + 12, y + 6, 46)); tb(G['iron'], [(x + 12, y + .8, 46), (x + 17, y + .8, 51)], .5, lin('#a8432c'), 5); [bag(G['bag'], (x - 4 + R(-1, 1), y - 1, 9 + 6.4 * j), 1.57 + R(-.1, .1), 1.1) for j in range(2)]
def market():
    G, M = start(); M['brass'] = mat('铜', .3, .1, .3, .1, grime=.2, metal=.85); M['cheese'] = mat('奶酪', .55, .25, .5, .08, grime=.1); M['fish'] = mat('鱼', .4, .3, .5, .2, grime=.25); M['water'] = mat('水', .07, .5, .035, .2, grime=.1, stretch=(.22, 1, 1), fine=1.4); [G.__setitem__(k, Geo()) for k in ('brass', 'cheese', 'fish')]
    # 河
    xs = np.linspace(-720, 720, 420); ys = np.r_[np.arange(-160, 200, 2.6), np.geomspace(200, 2400, 90)]; X, Y = np.meshgrid(xs, ys, indexing='ij'); V, F = grid(X * (1 + np.maximum(Y, 0) / 900), Y, -19 + .8 * fbm(X * .02, Y * .07, 0, 2) + .3 * fbm(X * .09, Y * .25, 0, 5)); G['water'].add(V, F, lin('#2b3a38'))
    # 驳船：铁壳子、甲板、挂着的轮胎
    L = 490; prof = [(-17, -40), (-19, -52), (-16, -57), (-3, -58), (-2, -60), (1, -60), (1, -56)]; xs = np.linspace(-L, L, 260); P = np.array([(z, y) for z, y in prof], float); U, J = np.meshgrid(xs, np.arange(len(P)), indexing='ij'); V, F = grid(U, P[J, 1] + .5 * fbm(U * .03, J * .4, 0, 4), P[J, 0]); c = mx(L3('#6a3426'), L3('#3a4a4e'), ss(.0, .5, fbm(U * .012, J * .5, 0, 9))); c = np.where((J >= 4)[..., None], lin('#8c8478'), c); G['paint'].add(V, F, c.reshape(-1, 3)); blk(G['paint'], (-L, -52, -17), (L, 74, -1), '#4a3a32', .02, 2)
    [plank(G['wood'], (x, -56, 0), (x, 72, 0), 8.2, 2.4, pick(WOOD), UP, int(x) + 999, 5) for x in np.arange(-L + 4, L, 8.6)]; [tire(G['rub'], (x, -63, -8), 9, 6, rot(math.pi / 2, 0, 0)) for x in (-446, -214, -120, 104, 214, 430)]; [tb(G['rope'] if 'rope' in G else G['wood'], [(x, -60, 1), (x, -63, -2)], .5, lin('#b8a988'), 4) for x in (-446, -214, -120, 104, 214, 430)]
    for x in (-468, 468): lathe(G['iron'], (x, -44, 1), [(0, 5), (1, 5), (1.4, 3), (8, 3), (9, 4.6), (11, 4.6), (11.2, .2)], '#4a4643', 16)
    # 桥：石墩、钢桁架、挂下来的灯
    for x in (-456, -152, 152, 456): blk(G['conc'], (x - 24, 128, -40), (x + 24, 190, 90), '#6f6a60', .05, 7, .02); [blk(G['conc'], (x - 26, 126, z), (x + 26, 192, z + 4), '#7d776b', .1, 3) for z in (-14, 86)]; [slab(G['conc'], (x + R(-14, 14), 127.4, z), fr((1, 0, 0), (0, 0, 1)), R(14, 22), 9, 1.4, pick(['#77715f', '#69645a', '#5d5a52']), .1, 3, .03) for z in range(-6, 84, 13)]
    zb = 92
    for y in (134, 186): ibeam(G['iron'], (-560, y, zb + 5), (560, y, zb + 5), 11, lin('#4c4f4a'), up=(0, 0, 1)); [ibeam(G['iron'], (x, y, zb + 6), (x + 30 * (1 if i % 2 else -1) + 0, y, zb + 74), 5, lin('#565a52')) for i, x in enumerate(np.arange(-560, 560, 32))]
    [ibeam(G['iron'], (x, 130, zb + 8), (x, 190, zb + 8), 6, lin('#45483f'), up=(0, 0, 1)) for x in np.arange(-552, 560, 24)]
    # 岸：远处一线树和土坡
    X, Y = np.meshgrid(np.linspace(-700, 700, 380), np.linspace(296, 560, 60), indexing='ij'); V, F = grid(X, Y, -22 + 26 * ss(296, 372, Y + 14 * np.sin(X / 90) + 9 * fbm(X * .02, 0 * Y, 0, 8)) + 3 * fbm(X * .03, Y * .03, 0, 3)); G['soil'].add(V, F, lin('#8b8c74')); r = np.random.default_rng(3)
    for i in range(170): x, y = r.uniform(-640, 640), r.uniform(352, 470); s = r.uniform(9, 24) * (.6 + .6 * math.sin(x * .013) ** 2); V, F = stone((s * 1.1, s, s * 1.1), .95, 5, .34, i); G['leaf'].add(V + (x, y, 2 + s * .35), F, lin(['#74806a', '#828a70', '#8e8c6e', '#7a846c'][i % 4]))
    for i in range(520): x = r.uniform(-640, 640); y, h = 306 + 12 * r.random(), r.uniform(9, 20); tb(G['grass'], [(x, y, -20), (x + r.uniform(-1, 1), y, -20 + h * .6), (x + r.uniform(-4, 4), y, -20 + h)], [.7, .6, .1], lin(['#a39c6c', '#969468', '#b0a678'][i % 3]), 4)
    mill(G, W3[0]); port_(G, W3[1]); dam_(G, W3[2]); scale_(G, -158, -30)
    # 摊跟摊之间：码着的货、一条系着的小划子、站岗的沙袋
    [crate(G, (x, y, z), (22, 16, 13), R(-.1, .1), c) for x, y, z, c in ((112, 24, 0, '#7a5a3c'), (136, 22, 0, '#5c6443'), (124, 24, 13.6, '#8a7257'), (-198, 38, 0, '#6c6443'), (-166, 40, 0, '#7a5a3c'), (-184, 40, 13.6, '#5d6466'), (196, 34, 0, '#8a7257'), (420, 30, 0, '#5c6443'), (440, 26, 0, '#7a5a3c'), (428, 28, 13.6, '#6c6443'), (-424, 26, 0, '#7a5a3c'))]; [drumcan(G, (x, y, 0), c, 8, 23) for x, y, c in ((160, 40, '#6e3a2b'), (-116, 44, '#3d5a66'), (398, 20, '#6e3a2b'), (-450, 20, '#54604a'), (-404, 34, '#6e3a2b'))]; [bag(G['bag'], (-436 + (j % 2) * 5 + 18.6 * i, -48, 4 + 6.4 * j), 1.57) for j in range(2) for i in range(2)]
    [pole(G, x, 60, 112) for x in (-388, -212, -88, 88, 212, 388)]; bulbs(G, [(-500, 58, 98), (-388, 60, 108), (-212, 60, 106), (-88, 60, 108), (88, 60, 106), (212, 60, 108), (388, 60, 106), (500, 58, 98)], 7)
    [lantern(G, x, -30, z) for x, z in ((W3[0] + 46, 62), (W3[1] - 1, 62), (W3[2] + 46, 62))]
    # 鼠：摊主站柜台后头，来买货的在前头
    def rat(n, x, Y, z=1.4, h=47, k=1., flip=False): foots([(x, Y - .5, z + .3, h * .2)]); one('m' + n, x, Y, z, h, k, flip)
    rat('12', W3[0] + 6, 4, 5, 50); rat('13', W3[1] + 14, 4, 5, 50); rat('2', W3[2] + 4, 4, 5, 50)
    rat('15', -228, -48, h=48, flip=True); rat('11', -96, -50, h=48); rat('19', 92, -52, h=48, flip=True); rat('8', 206, -50, h=48); rat('5', 420, -46, h=48); rat('16', -392, -26, h=47)
    light(.86, (.72, .80, .88), 1.5, (1., .84, .66), (-.55, -.5, .55), .5); [lamp((x + 40, -50, 58), 5.2e4, (1, .76, .48), 7) for x in W3]; [lamp((x, 44, 92), 5.5e4, (1, .74, .44), 8) for x in (-400, -200, 200, 400)]
    [v.obj('站_' + k, M.get(k) or M['wood'], smooth=k not in ('win', 'beam')) for k, v in G.items() if v.n]; shoot('ui_market', (-480, -40, 480, 146), K, 40 if K < 2 else 200, ax=0., by=BY_)
if __name__ == '__main__': market()
