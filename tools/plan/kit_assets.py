"""界面底板、徽章、小图标切进 as/（12-26 第四版加的，接在 assets.py 后面跑）。项目目录里：python kit_assets.py v3目录 [只要哪几样]"""
import sys, json, os, math, numpy as np; from PIL import Image, ImageDraw, ImageFilter; V = sys.argv[1]; A = V + '/as'; J = json.load(open(V + '/as.json', encoding='utf8')); L = Image.LANCZOS; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
def save(im, n, q=84, **k): im.save(f'{A}/{n}.webp', quality=q, method=6, alpha_quality=90); J[n] = [im.width, im.height, *k.get('o', ())]
def raw(n): a = np.load(f'art/raw/uk_{n}.npy').astype(np.float32); return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def rs(im, w, h): p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; r = np.asarray(Image.fromarray(np.clip(p, 0, 255).astype(np.uint8), 'RGBA').resize((w, h), L)).astype(np.float32); r[..., :3] = np.clip(r[..., :3] / np.maximum(r[..., 3:] / 255, 1e-3), 0, 255); return Image.fromarray(r.astype(np.uint8), 'RGBA')
def box(im, t=8): a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > t); return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
def tone(im, k, c=(1, 1, 1), con=1.): a = np.asarray(im).astype(np.float32); m = a[..., :3].reshape(-1, 3).mean(0); a[..., :3] = np.clip((m + (a[..., :3] - m) * con) * k * np.array(c), 0, 255); return Image.fromarray(a.astype(np.uint8), im.mode)
g = np.random.default_rng(26)
def noise(h, w, f): n = np.asarray(Image.fromarray((g.random((max(2, int(h / f)) + 1, max(2, int(w / f)) + 1)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255; return n
def paper(w, h, c, edge=2.2, torn=(0, 0, 0, 0), fold=(), stain=.06, m=6): # 一张纸：毛边、折痕、旧渍。torn 四边撕得多狠（上右下左）
    X, Y = np.meshgrid(np.arange(w), np.arange(h)); e = lambda n, k, f: (noise(1, n, f)[0] - .5) * 2 * k + (noise(1, n, 3)[0] - .5) * edge
    d = np.minimum.reduce([Y - m - e(w, torn[0], 9)[X], w - 1 - m - X - e(h, torn[1], 9)[Y], h - 1 - m - Y - e(w, torn[2], 9)[X], X - m - e(h, torn[3], 9)[Y]]); al = np.clip(d + .5, 0, 1)
    v = 1 + stain * (noise(h, w, 70) - .5) * 2 + .035 * (noise(h, w, 14) - .5) * 2 + g.normal(0, .013, (h, w)) - .16 * np.exp(-np.maximum(d, 0) / 7) - .05 * np.exp(-np.maximum(d, 0) / 40)
    for ax, p in fold: q = (X / w if ax == 'x' else Y / h) - p; s = w if ax == 'x' else h; v += -.10 * np.exp(-(q * s / 1.1) ** 2) + .07 * np.exp(-((q * s - 2.6) / 1.6) ** 2) + .025 * np.tanh(q * s / 26)
    rgb = np.clip(np.array(c)[None, None] * v[..., None], 0, 255); return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
def do(n): return ONLY is None or n in ONLY
if do('tin'):
    for n, k, c in (('tino', .62, (1, 1, .96)), ('tins', .66, (1, 1, 1))): save(tone(rs(raw(n), 468, 318), k, c, .9), n, 80)
    for n, k in (('tiny', 1.06), ('ting', .9)): save(tone(rs(raw(n), 468, 138), k, (1, 1, 1), .9), n, 82)
if do('board'): save(tone(rs(raw('board'), 936, 616), .50, (1, .95, .88)), 'board', 80)
if do('post'): save(rs(raw('post'), 432, 900), 'post', 84)
if do('tabl'): im = box(raw('tabl')); save(tone(rs(im, round(im.width * 264 / im.height), 264), .78, con=.8), 'tabl', 88)
if do('drawer'): save(tone(raw('drawer'), .62, (1, .95, .88)), 'drawer', 78)
if do('shelfw'): save(tone(raw('shelfw'), .74, (1, .95, .88)), 'shelfw', 78)
if do('bez'): [save(rs(raw(n), 232, 232), n, 84) for n in ('bez', 'bezr')]
if do('skyf'): save(rs(raw('skyf'), 1164, 176), 'skyf', 88)
if do('sw'): [save(rs(raw(n), 72, 100), n, 86) for n in ('sw1', 'sw0')]
if do('ic'):
    for n, h in (('ups', 92), ('zz', 92), ('hurt', 92), ('lock', 92), ('swap', 100), ('tapec', 96), ('clip', 76), ('pin', 44)): im = box(raw(n)); save(rs(im, round(im.width * h / im.height), h), 'c_' + n, 86)
if do('pt'):
    for n in ('pto', 'ptb', 'ptx'): im = raw(n); s = im.width; q = (np.arange(s) - s / 2 + .5) / (s / 2) * 32; X, Y = np.meshgrid(q, q); r = (np.abs(X) ** 3.6 + np.abs(Y) ** 3.6) ** (1 / 3.6); a = np.asarray(im).copy(); a[..., 3] = np.minimum(a[..., 3], np.clip((29.6 - r) * 5 + .5, 0, 1) * 255); save(rs(Image.fromarray(a), 176, 176), n, 86)
if do('draft'): save(raw('draftb').convert('RGB').crop((800, 300, 2400, 1200)), 'draftb', 78); save(raw('bluep'), 'bluep', 80)
if do('paper'):
    save(paper(620, 560, (226, 214, 182), torn=(0, 0, 3.4, 0), fold=(('y', .5),), stain=.07), 'pap', 80); save(paper(520, 300, (214, 196, 158), torn=(0, 0, 0, 0), stain=.09), 'kraft', 80); save(paper(560, 620, (233, 224, 198), fold=(('x', .5), ('y', .34), ('y', .67)), stain=.08), 'sheetp', 80)
    t = np.asarray(paper(300, 72, (222, 205, 156), torn=(0, 3.2, 0, 3.2), stain=.05, m=5)).astype(np.float32); y = np.arange(72); t[..., :3] *= (1 + .045 * np.sin(np.arange(300) * 2.1) * .5)[None, :, None]; save(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8), 'RGBA'), 'tape', 82)
    b = raw('bluep').convert('RGB').crop((300, 200, 876, 812)); a = np.asarray(b).astype(np.float32); h, w = a.shape[:2]; p = np.asarray(paper(w, h, (255, 255, 255), fold=(('x', .5), ('y', .5)), stain=.12, m=5)).astype(np.float32); X, Y = np.meshgrid(np.arange(w), np.arange(h)); d = np.minimum.reduce([X, w - 1 - X, Y, h - 1 - Y]) + (noise(h, w, 40) - .5) * 3; ln = np.exp(-((d - 24) / 1.5) ** 2) * (.55 + .45 * noise(h, w, 9)); a = a * .92 * p[..., :3] / 255; a = a + (235 - a) * ln[..., None] * .7; save(Image.fromarray(np.dstack([np.clip(a, 0, 255), p[..., 3]]).astype(np.uint8), 'RGBA'), 'bpc', 80)
    t = np.zeros((28, 640, 4), np.float32); x = np.arange(640); y = np.arange(28)[:, None]; base = np.array([233, 178, 52]) * (1.06 - .22 * (np.abs(y - 12) / 14) ** 2)[..., None]; t[..., :3] = base * (1 + .03 * (noise(28, 640, 18) - .5))[..., None]; t[..., 3] = 255
    for i in range(0, 640, 8): k = 17 if i % 40 == 0 else 11 if i % 40 == 20 else 7; t[:k, i:i + 2, :3] *= .22
    save(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8), 'RGBA'), 'tapes', 84)
if do('yard'): # 没开的菜地：底图上把十四块盖成草地，地块单独一张
    from scipy import ndimage as nd; Y0 = Image.open(V + '/yardbg.webp' if os.path.exists(V + '/yardbg.webp') else V + '/../yardbg.webp').convert('RGB'); Y0 = Y0.resize((1600, round(Y0.height * 1600 / Y0.width)), L).crop((0, 90, 1600, 990)); y = np.asarray(Y0).astype(np.float32)
    sc = lambda u, v: (((u + .391 * v + 2100) * 2 - 270) * .6639, ((380 - .826 * v) * 2 - 250) * .6639 - 90); P = [(-1192, -126), (-1088, -126), (-1192, -194), (-1088, -194), (-1192, -262), (-1088, -262), (-1192, -330), (-1088, -330), (-1296, -126), (-1400, -126), (-1296, -194), (-1400, -194), (-1296, -262), (-1400, -262)]
    M = Image.new('L', Y0.size, 0); D = ImageDraw.Draw(M); [D.polygon([sc(u + a, v + b) for a, b in ((-54, -38), (54, -38), (54, 46), (-54, 46))], fill=255) for u, v in P]; m = np.asarray(M) > 0; bl = lambda a, s: np.dstack([nd.gaussian_filter(a[..., i], s) for i in range(a.shape[2])])
    KP = Image.new('L', Y0.size, 0); D = ImageDraw.Draw(KP); D.ellipse((683, 389, 729, 426), fill=255); D.polygon([(670, 424), (742, 424), (742, 446), (728, 448), (727, 479), (686, 479), (686, 446), (670, 446)], fill=255); D.rectangle((899, 560, 906, 666), fill=255); D.ellipse((903, 561, 918, 578), fill=255); kp = np.asarray(KP) > 0; m &= ~kp
    f = y.copy(); f[:, 545:1100] = y[:, 0:555]; f[:, 1090:1250] = y[:, 330:490]; w = np.clip((np.arange(1600) - 1085) / 30, 0, 1)[None, :, None]; L0 = y.copy(); L0[:, 545:1130] = y[:, 0:585]; R0 = y.copy(); R0[:, 1060:1250] = y[:, 330:520]; f = L0 * (1 - w) + R0 * w; ok = (~(m | kp)).astype(np.float32)[..., None]; lw = lambda s: (bl(y * ok, s) + 1e-4 * y.mean((0, 1))) / (bl(ok, s) + 1e-4); t_ = np.clip(bl(ok, 46) * 3, 0, 1); low = lw(46) * t_ + lw(130) * (1 - t_); fl = np.clip(f - bl(f, 40) + low, 0, 255)
    a = nd.gaussian_filter(m.astype(np.float32), 1.6)[..., None] * ~kp[..., None]; out = Image.fromarray((y * (1 - a) + fl * a).astype(np.uint8)); save(out, 'yard0', 82); save(Y0.crop((520, 330, 1220, 660)), 'plots', 84)
json.dump(J, open(V + '/as.json', 'w', encoding='utf8'), ensure_ascii=False); print(len(J))
