"""后三张图探索页的手绘地图，纸、墨、画法照河湾那张（fieldmap.py）。地点和路从 src/places.js 来，改了地点就重画。
python tools/paint/fieldmaps.py mill|port|dam 出图.png"""
import sys, math, json, subprocess, numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as nd
import fieldmap as F
S, W, H = F.S, F.W, F.H; INK = (54, 42, 32)
def places(m): return json.loads(subprocess.run(['node', '-e', "import('./src/places.js').then(q=>console.log(JSON.stringify(q.PLACES[process.argv[1]])))", m], capture_output=True, text=True, encoding='utf8', check=True).stdout)
# 水面：river 沿线的河（宽），sea 围起来的一片（海、水库）
MAP = {
 'mill': dict(seed=17, river=[(-20, 770), (110, 742), (225, 770), (330, 800), (470, 820), (640, 800), (820, 812), (1010, 780), (1220, 812), (1400, 790), (1640, 830)], rw=(11, 15), sea=[],
  hills=[(700, 90, 170, 2.2), (980, 130, 150, 1.6), (260, 260, 120, 1.3), (1360, 260, 220, 2.1), (1180, 560, 130, 1.7), (90, 120, 160, 1.3), (1500, 640, 140, 1.4)], flat=[(600, 520, 190, 1.2)], wood=.92, trunk=['homes', 'canteen', 'office'],
  rail=[[(-20, 640), (110, 620), (230, 612), (322, 640), (420, 664), (530, 652), (640, 624), (760, 634), (920, 612), (1080, 596), (1240, 560), (1420, 520), (1640, 505)], [(420, 664), (330, 700), (270, 760), (262, 820), (240, 920)], [(530, 652), (600, 560), (560, 430), (520, 300), (520, 215)]],
  town=[('homes', 40, 34, 40), ('canteen', 30, 20, 12), ('clinic', 26, 16, 9), ('office', 34, 24, 18), ('power', 40, 20, 8), ('coke', 34, 22, 14), ('rolling', 56, 24, 18), ('yard', 40, 14, 8), ('mine', 26, 14, 6), ('armor', 38, 24, 9)]),
 'port': dict(seed=23, river=[(60, 800), (150, 812), (230, 832), (310, 828), (400, 822), (520, 850)], rw=(13, 20),
  sea=[[(-30, 270), (40, 300), (112, 390), (158, 480), (184, 560), (178, 640), (196, 720), (170, 800), (150, 870), (160, 960), (-30, 960)], [(470, 960), (462, 860), (440, 790), (446, 744), (478, 728), (512, 742), (534, 776), (590, 786), (604, 730), (600, 664), (622, 624), (668, 616), (720, 600), (780, 540), (822, 494), (876, 478), (915, 420), (930, 330), (956, 266), (1010, 226), (1080, 170), (1180, 90), (1260, 20), (1290, -30), (1660, -30), (1660, 960), (470, 960)]],
  hills=[(480, 90, 170, 1.8), (800, 120, 180, 2.0), (70, 120, 150, 1.4), (930, 200, 80, 1.6)], flat=[(520, 480, 170, 1.1)], wood=.9, trunk=['boxes', 'customs', 'navy'], rail=[[(170, -20), (190, 120), (215, 260), (262, 400), (340, 492), (430, 522), (540, 492), (640, 440)]],
  town=[('customs', 54, 34, 44), ('cannery', 34, 20, 14), ('boxes', 40, 18, 0), ('navy', 34, 20, 14), ('clinic', 28, 18, 10), ('breakers', 26, 12, 8), ('coast', 18, 12, 6)]),
 'dam': dict(seed=31, river=[(226, 604), (262, 660), (300, 730), (360, 800), (470, 838), (640, 862), (900, 852), (1140, 872), (1400, 850), (1640, 880)], rw=(9, 15),
  sea=[[(196, 430), (206, 520), (196, 610), (120, 640), (40, 610), (-30, 640), (-30, 300), (40, 320), (90, 250), (140, 160), (190, 150), (186, 240), (222, 330)], [(850, 600), (900, 560), (980, 545), (1060, 572), (1120, 560), (1150, 600), (1080, 640), (1000, 630), (930, 650), (870, 640)]],
  hills=[(420, 120, 190, 2.6), (760, 230, 170, 2.6), (1100, 160, 210, 3.0), (1420, 340, 200, 2.7), (520, 590, 120, 1.7), (1180, 760, 170, 2.2), (690, 620, 90, 1.5), (60, 120, 130, 2.0), (1450, 720, 150, 2.0)], flat=[(400, 480, 90, .7), (930, 250, 110, 1.2)], wood=.42, snow=1, trunk=['ski', 'pass', 'radar', 'silo'], rail=[],
  town=[('ski', 40, 26, 26), ('lodge', 14, 10, 4), ('ranch', 24, 14, 6), ('sanat', 24, 14, 6), ('grid', 24, 14, 5), ('radar', 18, 12, 4), ('laser', 26, 16, 7), ('airfield', 30, 14, 6), ('silo', 36, 22, 8), ('mine', 14, 10, 4), ('pass', 12, 8, 2)]),
}
def main(m, out):
    Q = MAP[m]; PL = places(m); PL.pop('start'); AT = {k: tuple(v['at']) for k, v in PL.items()}; AT['camp'] = (230, 560); rn = np.random.default_rng(Q['seed']); F.rn = rn; sd = Q['seed']; fb, spline = F.fb, F.spline
    Y, X = np.mgrid[:H * S, :W * S].astype(np.float32) / S
    im = Image.new('L', (W * S, H * S), 255); D = ImageDraw.Draw(im); D.line([tuple(p * S) for p in spline(Q['river'])], fill=0, width=3); dr = nd.distance_transform_edt(np.asarray(im) > 0) / S
    wob = fb(60, 3, sd + 4) * 2.4; w0, w1 = Q['rw']; wv = w0 + (w1 - w0) * np.clip((X - 200) / 900, 0, 1) + wob; inn = wv - dr                 # 水里是正的：离岸多远
    for P in Q['sea']:
        im = Image.new('L', (W * S, H * S), 0); q = spline(P + [P[0]]); ImageDraw.Draw(im).polygon([tuple(p * S) for p in q], fill=255); a = np.asarray(im) > 0; inn = np.maximum(inn, (nd.distance_transform_edt(a) - nd.distance_transform_edt(~a)) / S + wob * 1.3)
    sm = np.zeros((H * S, W * S), bool)
    for P in Q['sea']: t = Image.new('L', (W * S, H * S), 0); ImageDraw.Draw(t).polygon([tuple(p * S) for p in spline(P + [P[0]])], fill=255); sm |= np.asarray(t) > 0
    far = -inn; wet = np.clip(inn / 1.2, 0, 1); h = fb(260, 5, sd + 1) * .55
    for x, y, r, k in Q['hills']: h += k * np.exp(-((X - x) ** 2 + (Y - y) ** 2) / (2 * r * r))
    for x, y, r, k in Q['flat']: h -= k * np.exp(-((X - x) ** 2 + (Y - y) ** 2) / (2 * r * r))
    h -= .9 * np.exp(-np.clip(far, 0, None) / 70)
    P = np.array([204, 193, 164], np.float32); f = rn.normal(0, 1, (H * S, W * S)).astype(np.float32); C = P[None, None] * (1 + .035 * fb(90, 6, sd + 2) + .024 * nd.gaussian_filter(f, .8))[..., None]
    gx, gy = np.gradient(nd.gaussian_filter(h, 7), 1 / S); sh = np.clip(-(gx * .7 + gy * .7) * 38, -1, 1); gx, gy = np.gradient(h, 1 / S); C *= (1 + (.12 if Q.get('snow') else .075) * sh)[..., None]; up = np.clip((nd.gaussian_filter(h, 6) - .5) / 2.4, 0, 1)
    if Q.get('snow'): k = np.clip((nd.gaussian_filter(h, 3) + .5 * nd.gaussian_filter(fb(70, 3, sd + 9), 9) - .75) * 2.2, 0, 1) * .62; C = C * (1 - k[..., None]) + np.array([226, 228, 222]) * (1 + .11 * sh)[..., None] * k[..., None]
    else: C = C * (1 - (.30 * up)[..., None] * (1 - np.array([196, 172, 128]) / 255 * 1.12))
    gr = np.hypot(gx, gy) + 1e-4; ink = np.zeros((H * S, W * S), np.float32)
    for step, w, k in ((.22, .55, .34), (1.1, .95, .55)): z = h / step; d = np.abs(z - np.round(z)) * step / gr; ink = np.maximum(ink, np.clip(1.2 - d / w, 0, 1) * k)
    ink *= (far > 3) * (.72 + .28 * np.clip(fb(40, 3, 5), -1, 1)); C = C * (1 - ink[..., None]) + np.array([126, 92, 58]) * ink[..., None]
    wash = .62 + .12 * fb(30, 3, 8); a = wet * (.72 - .10 * np.clip(inn / 160, 0, 1)); C = C * (1 - a[..., None]) + np.array([116, 142, 146]) * (a * (1.02 - .1 * wash))[..., None]; e = np.clip(1.1 - np.abs(inn) / .9, 0, 1) * .8; C = C * (1 - e[..., None]) + np.array([52, 74, 84]) * e[..., None]
    for q, k in ((5, .28), (9, .28)) + (((17, .2), (28, .14), (42, .1)) if Q['sea'] else ()): l = np.clip(1 - np.abs(inn - q - wob * .5) / .6, 0, 1) * k; C = C * (1 - l[..., None]) + np.array([58, 84, 96]) * l[..., None]
    im = Image.fromarray(np.clip(C, 0, 255).astype(np.uint8)); D = ImageDraw.Draw(im, 'RGBA')
    dv = lambda x, y: far[min(H * S - 1, max(0, int(y * S))), min(W * S - 1, max(0, int(x * S)))]
    def path(P, w, c): q = spline(P); q = q + nd.gaussian_filter1d(rn.normal(0, 1, q.shape), 3, axis=0) * .8; D.line([tuple(p * S) for p in q], fill=c, width=int(w * S), joint='curve'); return q
    # 路：同一段只画一遍。海上的那几处走船，画成虚线
    seg, allr = {}, []
    for k, v in PL.items():
        W_ = [tuple(p) for p in v['way']]
        for a, b in zip(W_, W_[1:]): seg[(a, b)] = max(seg.get((a, b), 0), k in Q['trunk'])
    chains = []; used = set()
    for k, v in sorted(PL.items(), key=lambda t: (t[0] not in Q['trunk'], -len(t[1]['way']))):
        W_ = [tuple(p) for p in v['way']]; i = 0
        while i < len(W_) - 1 and (W_[i], W_[i + 1]) in used: i += 1
        if i < len(W_) - 1: L = W_[i:]; [used.add(s) for s in zip(L, L[1:])]; chains.append((L, k in Q['trunk']))
    wetp = lambda a, b: np.mean([sm[min(H * S - 1, int((a[1] + (b[1] - a[1]) * t) * S)), min(W * S - 1, int((a[0] + (b[0] - a[0]) * t) * S))] for t in np.linspace(0, 1, 9)]) > .5
    runs = []
    for L, big in chains:
        a = 0; c = [wetp(*s) for s in zip(L, L[1:])]
        for i in range(1, len(c) + 1):
            if i == len(c) or c[i] != c[a]: runs.append((L[a:i + 1], big, c[a])); a = i
    chains = [(L, big) for L, big, _ in runs]; wset = {id(L) for L, _, w in runs if w}; sea = lambda L: id(L) in wset
    for L, big in chains:
        if not sea(L): q = path(L, 7.4 if big else 5.2, (*INK, 200)); allr.append(spline(L))
    for L, big in chains:
        if not sea(L): path(L, 4.6 if big else 3., (196, 140, 92, 255) if big else (222, 206, 170, 255))
        else:
            q = spline(L); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
            for a in np.arange(0, s[-1], 13): p0, p1 = [np.array([np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])]) for t in (a, a + 7)]; D.line([tuple(p0 * S), tuple(p1 * S)], fill=(38, 58, 68, 220), width=int(1.5 * S))
    for R in Q['rail']:
        q = path(R, 1.6, (*INK, 235)); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-6; L = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; allr.append(q)
        for s in np.arange(0, L[-1], 9): i = min(np.searchsorted(L, s), len(q) - 1); n = np.array([-t[i, 1], t[i, 0]]) * 4; D.line([tuple((q[i] - n) * S), tuple((q[i] + n) * S)], fill=(*INK, 230), width=int(1.3 * S))
    RP = np.vstack(allr); near = lambda x, y, r: np.min(np.hypot(RP[:, 0] - x, RP[:, 1] - y)) < r
    def bld(x, y, w, h_, a, dk=1, col=None): ux, uy = math.cos(a), math.sin(a); c = lambda u, v, o=0: ((x + ux * u - uy * v + o) * S, (y + uy * u + ux * v + o) * S); D.polygon([c(-w, -h_, 1.4), c(w, -h_, 1.4), c(w, h_, 1.4), c(-w, h_, 1.4)], fill=(40, 30, 22, 90)); D.polygon([c(-w, -h_), c(w, -h_), c(w, h_), c(-w, h_)], fill=col or ((118, 74, 54, 235) if dk else (150, 134, 108, 240)), outline=(*INK, 255))
    for k_, sx, sy, n in Q['town']:
        cx, cy = AT[k_]; k = 0
        for _ in range(n * 9):
            if k >= n: break
            x, y = cx + rn.normal() * sx * .6, cy + rn.normal() * sy * .6
            if near(x, y, 7.5) or dv(x, y) < 7 or not near(x, y, 46): continue
            i = np.argmin(np.hypot(RP[:, 0] - x, RP[:, 1] - y)); j = min(i + 1, len(RP) - 1); a = math.atan2(*(RP[j] - RP[max(0, i - 1)])[::-1]); big = n < 19; bld(x, y, rn.uniform(3, 5.4) * (1.5 if big else 1), rn.uniform(2.6, 4) * (1.3 if big else 1), a, rn.random() < .6); k += 1
    ring = lambda cx, cy, a, b, n: [D.arc([(cx - a + k * 7) * S, (cy - b + k * 5) * S, (cx + a - k * 7) * S, (cy + b - k * 5) * S], 0, 360, fill=(*INK, 190), width=int(1.2 * S)) for k in range(n)]
    L_ = lambda *p, w=1.4, c=(*INK, 235): D.line([(x * S, y * S) for x, y in p], fill=c, width=int(w * S))
    if m == 'mill':
        for i in range(3): x, y = 168 + i * 13, 520 - i * 3; D.ellipse([(x - 5) * S, (y - 5) * S, (x + 5) * S, (y + 5) * S], fill=(118, 74, 54, 235), outline=(*INK, 255), width=S)        # 高炉
        ring(330, 262, 36, 20, 3); ring(735, 98, 30, 17, 3)
        for i in range(3): D.ellipse([(1000 + i * 21 - 8) * S, 178 * S, (1000 + i * 21 + 8) * S, 194 * S], fill=(178, 168, 144, 240), outline=(*INK, 240), width=S)        # 冷却塔
        for i in range(6): bld(792 + i * 13, 742 + (i % 2) * 11, 4.2, 2.3, .3 + i * .2, 0)        # 坦克
        for i in range(4): L_((388, 636 + i * 5), (470, 640 + i * 5), w=.9)
        D.arc([1120 * S, 572 * S, 1146 * S, 600 * S], 90, 270, fill=(*INK, 255), width=2 * S)
    if m == 'port':
        cols = [(150, 86, 60, 240), (96, 112, 110, 240), (168, 146, 96, 240), (118, 74, 54, 240)]
        for i in range(26): bld(398 + (i % 9) * 9.4, 526 + (i // 9) * 7, 4.1, 2, .02, col=cols[int(rn.integers(4))])
        for (x, y, a, l) in ((790, 726, .3, 30), (1000, 634, -.35, 24), (690, 640, .9, 13), (452, 716, .5, 9), (474, 722, -.4, 7), (1330, 520, .1, 26)):
            ux, uy = math.cos(a), math.sin(a); c = lambda u, v: ((x + ux * u - uy * v) * S, (y + uy * u + ux * v) * S); D.polygon([c(-l, -l * .2), c(l * .7, -l * .2), c(l, 0), c(l * .7, l * .2), c(-l, l * .2)], fill=(150, 134, 108, 240), outline=(*INK, 255)); D.polygon([c(-l * .8, -l * .13), c(-l * .4, -l * .13), c(-l * .4, l * .13), c(-l * .8, l * .13)], fill=(118, 74, 54, 240), outline=(*INK, 255))
        for (a, b) in ((640, 600), (675, 604), (846, 484), (872, 478), (470, 560), (500, 560)): pass
        for (x0, y0, x1, y1) in ((836, 492, 862, 526), (866, 484, 892, 516), (664, 622, 678, 650)): L_((x0, y0), (x1, y1), w=3.4); L_((x0, y0), (x1, y1), w=1.6, c=(178, 160, 128, 255))
        D.ellipse([562 * S, 742 * S, 572 * S, 752 * S], fill=(240, 226, 190, 255), outline=(*INK, 255), width=S)
        for a in np.arange(-.9, 1.4, .38): L_((567 + math.cos(a) * 9, 747 + math.sin(a) * 9), (567 + math.cos(a) * 20, 747 + math.sin(a) * 20), w=1)
        D.rectangle([1184 * S, 742 * S, 1216 * S, 766 * S], fill=(150, 134, 108, 240), outline=(*INK, 255), width=S); [D.ellipse([(x - 2.4) * S, (y - 2.4) * S, (x + 2.4) * S, (y + 2.4) * S], fill=(*INK, 255)) for x in (1184, 1216) for y in (742, 766)]; L_((1200, 748), (1194, 730), (1206, 730), (1200, 748)); L_((1200, 730), (1200, 722))
        # 深浅：几条虚的等深线外再点些小波纹
        for _ in range(150):
            x, y = rn.uniform(620, 1585), rn.uniform(20, 880)
            if dv(x, y) > -34 or min(math.hypot(x - a, y - b) for a, b in AT.values()) < 40: continue
            w = rn.uniform(5, 9); D.arc([(x - w) * S, (y - 2.5) * S, x * S, (y + 2.5) * S], 180, 360, fill=(48, 74, 86, 110), width=S); D.arc([x * S, (y - 2.5) * S, (x + w) * S, (y + 2.5) * S], 180, 360, fill=(48, 74, 86, 110), width=S)
    if m == 'dam':
        q = spline([(192, 470), (216, 520), (222, 566), (206, 616)]); D.line([tuple(p * S) for p in q], fill=(*INK, 255), width=9 * S); D.line([tuple(p * S) for p in q], fill=(196, 188, 166, 255), width=int(6 * S)); [L_(tuple(q[i]), tuple(q[i] + np.array([9, 1.5])), w=1) for i in range(4, len(q), 8)]
        L_((842, 596), (858, 612), (858, 636), w=5); L_((842, 596), (858, 612), (858, 636), w=2.8, c=(196, 188, 166, 255))
        a = [(906, 214), (912, 203), (1062, 176), (1066, 188)]; D.polygon([(x * S, y * S) for x, y in a], fill=(150, 146, 130, 240), outline=(*INK, 235)); [L_((924 + i * 22, 204.5 - i * 4), (934 + i * 22, 202.7 - i * 4), w=1, c=(236, 230, 212, 255)) for i in range(6)]
        for x0, y0 in ((398, 440), (438, 432)): L_((x0, y0), (x0 + 44, y0 - 118), w=1); [L_((x0 + 44 * t - 3, y0 - 118 * t), (x0 + 44 * t + 3, y0 - 118 * t), w=1.6) for t in np.arange(.08, 1, .15)]        # 缆车
        for i in range(5): D.ellipse([(1150 + i * 16) * S, (522 + (i % 2) * 14) * S, (1161 + i * 16) * S, (533 + (i % 2) * 14) * S], fill=(178, 168, 144, 240), outline=(*INK, 240), width=S)
        T = [(640, 700), (700, 640), (760, 600), (700, 500), (610, 560), (500, 560), (400, 566), (290, 560)]; [L_(a, b, w=.8, c=(*INK, 150)) for a, b in zip(T, T[1:])]; [(L_((x - 4, y + 7), (x, y - 7), (x + 4, y + 7), w=1.1), L_((x - 5, y - 2), (x + 5, y - 2), w=1.1)) for x, y in T]
        L_((600, 500), (608, 516), w=2.4)
    # 林子：山里是针叶的，画小尖塔
    wd = fb(150, 4, sd + 5) + .3 * np.clip(h, -1, 2); pts = []; cell = {}
    t = Image.new('L', (W, H), 255); [ImageDraw.Draw(t).line([tuple(p) for p in q], fill=0, width=1) for q in allr]; rd_ = nd.distance_transform_edt(np.asarray(t) > 0)
    for _ in range(15000):
        x, y = rn.uniform(6, W - 6), rn.uniform(6, H - 6)
        if wd[int(y * S), int(x * S)] < Q['wood'] or dv(x, y) < 6 or rd_[int(y), int(x)] < 11 or any((x - a) ** 2 + (y - b) ** 2 < 74 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in cell.get((int(x // 9) + i, int(y // 9) + j), ())) or min(math.hypot(x - a, y - b) for a, b in AT.values()) < 36: continue
        if m == 'dam' and (h[int(y * S), int(x * S)] > 2.35 or 900 < x < 1070 and 170 < y < 222): continue
        pts.append((x, y)); cell.setdefault((int(x // 9), int(y // 9)), []).append((x, y))
    for x, y in sorted(pts, key=lambda p: p[1]):
        r = rn.uniform(3.4, 5.4)
        if m == 'dam': D.polygon([((x - r * .8) * S, (y + r) * S), (x * S, (y - r * 1.5) * S), ((x + r * .8) * S, (y + r) * S)], fill=(92, 106, 82, 190), outline=(52, 58, 44, 215)); D.line([((x + r * .15) * S, (y - r) * S), ((x + r * .55) * S, (y + r * .8) * S)], fill=(40, 46, 34, 190), width=S)
        else: D.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r * .9) * S], fill=(108, 114, 74, 150), outline=(62, 62, 40, 190), width=S // 2 + 1); D.arc([(x - r * .7) * S, (y - r * .7) * S, (x + r * .8) * S, (y + r * .7) * S], 10, 110, fill=(44, 46, 28, 200), width=S)
    a = np.asarray(im).astype(np.float32); f1 = lambda v, w: np.exp(-(v / w) ** 2)
    if m == 'mill': a *= (1 - .13 * np.clip(fb(210, 3, 77) + .25, 0, 1) * np.exp(-((X - 420) ** 2 + (Y - 480) ** 2) / 260000))[..., None]        # 煤灰
    for x in (400, 800, 1200): j = X - x + nd.gaussian_filter1d(rn.normal(0, 1, H * S), 30)[:, None] * 4; a *= (1 - .13 * f1(j, 1.5) + .08 * f1(j - 3, 2.4) - .05 * f1(j + 6, 9))[..., None]
    for y in (450,): j = Y - y + nd.gaussian_filter1d(rn.normal(0, 1, W * S), 30)[None] * 4; a *= (1 - .13 * f1(j, 1.5) + .08 * f1(j - 3, 2.4) - .05 * f1(j + 6, 9))[..., None]
    e = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y)) + fb(50, 4, 41) * 6; a *= (1 - .22 * np.exp(-np.clip(e, 0, None) / 26))[..., None]; Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(out); print(m, len(pts))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
