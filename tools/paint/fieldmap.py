"""探索那页的手绘地图：等高线、河、路、铁路、林子、房子。地名和图钉是界面上另外叠的。python tools/paint/fieldmap.py 出图.png
坐标按 1600×900 算，营地在 (230, 560)，离营地大约 205 是一夜的路；地点在哪写在 AT，界面上用同一份"""
import sys, math, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as nd
S = 2; W, H = 1600, 900; rn = np.random.default_rng(7)
AT = dict(camp=(230, 560), village=(425, 470), farm=(400, 690), gas=(372, 352), market=(640, 520), post=(520, 262), police=(610, 640), store=(560, 755), clinic=(655, 395), school=(822, 600), rail=(800, 762), quarry=(655, 130), depot=(1015, 330), dock=(1045, 812), range=(935, 112), field=(1240, 640), lab=(1290, 225))
RIV = [(452, -20), (420, 90), (330, 200), (292, 330), (318, 450), (322, 560), (300, 680), (380, 800), (560, 846), (760, 838), (930, 862), (1120, 868), (1340, 838), (1640, 872)]
ROAD = [[(120, 548), (230, 560), (322, 548), (425, 478), (530, 505), (640, 528), (740, 575), (822, 606), (1000, 640), (1240, 648), (1420, 610), (1640, 590)], [(425, 478), (380, 410), (372, 352), (430, 300), (520, 268), (590, 200), (655, 140), (780, 118), (935, 120), (1100, 90), (1240, 40), (1300, -20)], [(640, 528), (655, 460), (655, 395), (760, 350), (880, 345), (1015, 335), (1130, 290), (1290, 236)], [(640, 528), (618, 600), (610, 640), (585, 700), (560, 755), (470, 740), (400, 690), (395, 600), (425, 478)], [(822, 606), (815, 690), (800, 762), (920, 800), (1045, 806)]]
RAIL = [(-20, 800), (180, 770), (350, 790), (560, 792), (690, 778), (800, 770), (960, 752), (1120, 700), (1300, 700), (1460, 740), (1640, 750)]
def spline(P, n=24):
    P = np.array([P[0]] + list(P) + [P[-1]], float); o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-2]])
def fb(sc, o=5, sd=1): r = np.random.default_rng(sd); z = np.zeros((H * S, W * S), np.float32); [z.__iadd__(nd.zoom(r.normal(0, 1, (int(H / sc * 2 ** k) + 3, int(W / sc * 2 ** k) + 3)).astype(np.float32), (H * S / (int(H / sc * 2 ** k) + 3), W * S / (int(W / sc * 2 ** k) + 3)), order=3 if k < 3 else 1)[:H * S, :W * S] * .5 ** k) for k in range(o)]; return z
def main(out):
    Y, X = np.mgrid[:H * S, :W * S].astype(np.float32) / S; rv = spline(RIV); m = Image.new('L', (W * S, H * S), 255); ImageDraw.Draw(m).line([tuple(p * S) for p in rv], fill=0, width=3); dr = nd.distance_transform_edt(np.asarray(m) > 0) / S
    h = fb(260, 5, 3) * .55; bump = lambda x, y, r, k: k * np.exp(-((X - x) ** 2 + (Y - y) ** 2) / (2 * r * r)); h += bump(640, 90, 130, 1.5) + bump(1330, 180, 190, 2.1) + bump(1010, 60, 150, 1.2) + bump(90, 230, 170, 1.4) + bump(1480, 420, 160, 1.1) + bump(150, 860, 120, .7) - .9 * np.exp(-dr / 90); h -= bump(640, 560, 130, .9) + bump(1240, 650, 130, 1.)
    P = np.array([204, 193, 164], np.float32); g = fb(90, 6, 11); f = rn.normal(0, 1, (H * S, W * S)).astype(np.float32); C = P[None, None] * (1 + .035 * g + .012 * nd.gaussian_filter(f, .8) * 2)[..., None]
    gx, gy = np.gradient(h, 1 / S); sh = np.clip(-(gx * .7 + gy * .7) * 34, -1, 1); C *= (1 + .075 * sh)[..., None]                                   # 山的阴阳
    C = C * (1 - (.30 * np.clip((nd.gaussian_filter(h, 6) - .5) / 2.4, 0, 1))[..., None] * (1 - np.array([196, 172, 128]) / 255 * 1.12))       # 高处上一层淡赭
    gr = np.hypot(gx, gy) + 1e-4; ink = np.zeros((H * S, W * S), np.float32)
    for step, w, k in ((.22, .55, .34), (1.1, .95, .55)): fr_ = h / step; d = np.abs(fr_ - np.round(fr_)) * step / gr; ink = np.maximum(ink, np.clip(1.2 - d / w, 0, 1) * k)
    ink *= (dr > 15) * (.72 + .28 * np.clip(fb(40, 3, 5), -1, 1)); C = C * (1 - ink[..., None]) + np.array([126, 92, 58]) * ink[..., None]
    wob = fb(60, 3, 21) * 2.4; wv = 13 + 5 * np.clip((X - 400) / 700, 0, 1) + wob; wt = np.clip((wv - dr) / 1.2, 0, 1); wash = .62 + .12 * fb(30, 3, 8); C = C * (1 - (wt * .72)[..., None]) + np.array([116, 142, 146]) * ((wt * .72) * (1.02 - .1 * wash))[..., None]; ed = np.clip(1.1 - np.abs(dr - wv) / .9, 0, 1) * .8; C = C * (1 - ed[..., None]) + np.array([52, 74, 84]) * ed[..., None]
    for q in (5, 9): l = np.clip(1 - np.abs(dr - wv + q + wob * .5) / .6, 0, 1) * .28 * wt; C = C * (1 - l[..., None]) + np.array([58, 84, 96]) * l[..., None]
    im = Image.fromarray(np.clip(C, 0, 255).astype(np.uint8)); D = ImageDraw.Draw(im, 'RGBA'); INK = (54, 42, 32)
    def path(P, w, c, off=0.): q = spline(P); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-6; q = q + np.c_[-t[:, 1], t[:, 0]] * off + nd.gaussian_filter1d(rn.normal(0, 1, q.shape), 3, axis=0) * .8; D.line([tuple(p * S) for p in q], fill=c, width=int(w * S), joint='curve'); return q
    allr = []
    for i, r in enumerate(ROAD): path(r, 7.4 if i == 0 else 5.2, (*INK, 200)); allr.append(spline(r))
    for i, r in enumerate(ROAD): path(r, 4.6 if i == 0 else 3., (222, 206, 170, 255) if i else (196, 140, 92, 255))
    q = path(RAIL, 1.6, (*INK, 235)); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-6; L = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    for s in np.arange(0, L[-1], 9): i = np.searchsorted(L, s); i = min(i, len(q) - 1); n = np.array([-t[i, 1], t[i, 0]]) * 4; D.line([tuple((q[i] - n) * S), tuple((q[i] + n) * S)], fill=(*INK, 230), width=int(1.3 * S))
    RP = np.vstack(allr + [q]); near = lambda x, y, r: np.min(np.hypot(RP[:, 0] - x, RP[:, 1] - y)) < r; dv = lambda x, y: dr[min(H * S - 1, max(0, int(y * S))), min(W * S - 1, max(0, int(x * S)))]
    # 田
    for cx, cy, a in ((455, 720, .3), (440, 655, .2), (350, 640, -.1), (505, 690, .4), (900, 505, -.2), (960, 470, -.15), (1120, 480, .1), (180, 690, .05), (1400, 800, .1), (900, 690, .3)):
        ux, uy = math.cos(a), math.sin(a); w, h_ = rn.uniform(24, 36), rn.uniform(16, 24); c = lambda u, v: ((cx + ux * u - uy * v) * S, (cy + uy * u + ux * v) * S); D.polygon([c(-w, -h_), c(w, -h_), c(w, h_), c(-w, h_)], fill=(150, 146, 92, 70), outline=(*INK, 120)); [D.line([c(-w + 2, v), c(w - 2, v + rn.uniform(-.6, .6))], fill=(92, 84, 50, 130), width=S) for v in np.arange(-h_ + 4, h_ - 1, 5)]
    # 房子：镇上一片，村子、哨所、货场、船厂零星几栋
    def bld(x, y, w, h_, a, dk=1): ux, uy = math.cos(a), math.sin(a); c = lambda u, v, o=0: ((x + ux * u - uy * v + o) * S, (y + uy * u + ux * v + o) * S); D.polygon([c(-w, -h_, 1.4), c(w, -h_, 1.4), c(w, h_, 1.4), c(-w, h_, 1.4)], fill=(40, 30, 22, 90)); D.polygon([c(-w, -h_), c(w, -h_), c(w, h_), c(-w, h_)], fill=(118, 74, 54, 235) if dk else (150, 134, 108, 240), outline=(*INK, 255))
    for cx, cy, sx, sy, n in ((632, 545, 92, 118, 120), (425, 470, 38, 26, 18), (640, 400, 34, 22, 12), (822, 600, 40, 26, 14), (1045, 806, 60, 16, 12), (1015, 330, 40, 24, 12), (1240, 640, 50, 20, 9), (800, 762, 50, 16, 10), (520, 262, 16, 12, 5), (372, 352, 14, 10, 4), (1290, 225, 26, 16, 7), (935, 112, 34, 16, 7)):
        k = 0
        for _ in range(n * 7):
            if k >= n: break
            x, y = cx + rn.normal() * sx * .6, cy + rn.normal() * sy * .6
            if near(x, y, 7.5) or dv(x, y) < 26 or not near(x, y, 40): continue
            i = np.argmin(np.hypot(RP[:, 0] - x, RP[:, 1] - y)); j = min(i + 1, len(RP) - 1); a = math.atan2(*(RP[j] - RP[max(0, i - 1)])[::-1]); big = n < 13; bld(x, y, rn.uniform(3, 5.4) * (1.5 if big else 1), rn.uniform(2.6, 4) * (1.3 if big else 1), a, rn.random() < .6); k += 1
    # 林子：一棵一棵的小圈，右下加一笔影子
    wd = fb(150, 4, 31) + .35 * np.clip(h, -1, 2); pts = []
    for _ in range(15000):
        x, y = rn.uniform(6, W - 6), rn.uniform(6, H - 6)
        if wd[int(y * S), int(x * S)] < .74 or dv(x, y) < 26 or near(x, y, 11) or any((x - a) ** 2 + (y - b) ** 2 < 74 for a, b in pts[-900:]) or min(math.hypot(x - a, y - b) for a, b in AT.values()) < 34: continue
        pts.append((x, y))
    for x, y in sorted(pts, key=lambda p: p[1]): r = rn.uniform(3.4, 5.4); D.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r * .9) * S], fill=(108, 114, 74, 150), outline=(62, 62, 40, 190), width=S // 2 + 1); D.arc([(x - r * .7) * S, (y - r * .7) * S, (x + r * .8) * S, (y + r * .7) * S], 10, 110, fill=(44, 46, 28, 200), width=S)
    # 桥、跑道、采石坑、码头
    [D.line([((x + a) * S, (y + b) * S), ((x + c) * S, (y + d) * S)], fill=(*INK, 255), width=int(1.6 * S)) for x, y in ((322, 549),) for a, b, c, d in ((-22, -3, 20, -11), (-20, 7, 22, -1))]
    D.polygon([(a * S, b * S) for a, b in ((1180, 700), (1186, 690), (1352, 726), (1346, 737))], fill=(160, 150, 126, 240), outline=(*INK, 230)); [D.line([((1196 + i * 24) * S, (699 + i * 5.2) * S), ((1206 + i * 24) * S, (701 + i * 5.2) * S)], fill=(*INK, 200), width=S) for i in range(6)]
    for k in range(3): D.arc([(618 + k * 7) * S, (92 + k * 5) * S, (692 - k * 7) * S, (138 - k * 5) * S], 0, 360, fill=(*INK, 190), width=int(1.2 * S)); [D.line([((655 + math.cos(t) * (37 - k * 7)) * S, (115 + math.sin(t) * (23 - k * 5)) * S), ((655 + math.cos(t) * (32 - k * 7)) * S, (115 + math.sin(t) * (19 - k * 5)) * S)], fill=(*INK, 170), width=S) for t in np.arange(0, 6.28, .3)]
    [D.rectangle([(1010 + i * 34) * S, 826 * S, (1030 + i * 34) * S, 850 * S], fill=(150, 134, 108, 240), outline=(*INK, 230)) for i in range(3)]
    a = np.asarray(im).astype(np.float32); f1 = lambda v, w: np.exp(-(v / w) ** 2)
    for x in (400, 800, 1200): j = X - x + nd.gaussian_filter1d(rn.normal(0, 1, H * S), 30)[:, None] * 4; a *= (1 - .13 * f1(j, 1.5) + .08 * f1(j - 3, 2.4) - .05 * f1(j + 6, 9))[..., None]
    for y in (450,): j = Y - y + nd.gaussian_filter1d(rn.normal(0, 1, W * S), 30)[None] * 4; a *= (1 - .13 * f1(j, 1.5) + .08 * f1(j - 3, 2.4) - .05 * f1(j + 6, 9))[..., None]
    r = np.hypot(X - 1476, Y - 96); a *= (1 - .17 * f1(r - 46 + 1.5 * np.sin(np.arctan2(Y - 96, X - 1476) * 3), 2.6) * (.6 + .4 * np.sin(np.arctan2(Y - 96, X - 1476) + 1)) - .035 * (r < 46))[..., None]
    e = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y)) + fb(50, 4, 41) * 6; a *= (1 - .22 * np.exp(-np.clip(e, 0, None) / 26))[..., None]; Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(out); print(out, a.shape)
if __name__ == '__main__': main(sys.argv[1])
