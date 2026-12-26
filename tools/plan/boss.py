"""塔顶的自己：大檐帽、披军大衣，每类枪各拿一张。在项目目录跑：python boss.py v3目录 [2.4 只重画哪几类，0 就只切图]　切成 as/y_枪类.webp 和头像 hy，记进 as.json"""
import sys, os, json, pathlib; V = os.path.abspath(sys.argv[1]).replace('\\', '/'); sys.path[:0] = [V, str(pathlib.Path('tools/paint').resolve())]
ARGS = sys.argv[3].split(',') if len(sys.argv) > 3 else []; import numpy as np; from PIL import Image; from multiprocessing import Pool; import hires, bake, camp; from pathlib import Path
OUT = Path(V + '/mice'); bake.OUT = OUT; bake.Q = 2.4; bake.UP = 1; KIND = dict(pistol='x.idle0', bare='x.idle0', dd='dd.idle0', ny='ny.idle0', rifle='x.gew98i0', smg='x.mp18i0', shot='x.w1897i0', lmg='x.lewisi0', gren='x.sq1g0', fire='x.grofa3', hmg='x.bos1i0'); L = Image.LANCZOS
def c96(H, a, k=1.4): # 手攥住握把，另一只手从下头托着弹仓
    r = camp.rot; o = H + r((6.4, .8), a) - r((-4.1 * k, 3.3 * k), a); D = float(np.degrees(a)); return dict(an=tuple(H), han=D, af=tuple(H + r((7.5, 2.4), a)), haf=D - 14, grip=1., hold=[camp.draw('c96', o, a, k)])
def go(k):
    n = KIND[k]; J = {j[0]: j for j in bake.jobs()}; C = {j[0]: j for j in camp.jobs()}; j = J.get(n)
    if j:
        nm, who, left, box, q, hat = j; import combat; p = dict(q[1] if q[0] == 'pose' else combat.pose(q))
    else: nm, who, left, box, _, _, p, hat, _ = C[n]; p = dict(p)
    if k in ('pistol', 'bare', 'dd', 'ny'): p.update(c96(camp.A([34., -62.]), -.04))
    if k in ('dd', 'ny'): cv = camp.Canvas(box, bake.Q, 2, 3); camp.paint(cv, k, p); return bake.save('p.' + k, k, cv, box)
    if k == 'bare': cv = camp.Canvas(box, bake.Q, 2, 8); camp.paint(cv, 'x', p); return bake.save('x.pist0', 'x', cv, box)
    camp.CAST['x'] = dict(camp.CAST['x'], gear=('strap',)); cv = camp.Canvas(box, bake.Q, 2, 8); camp.WEAR[0] = camp.greatcoat; p.update(front=[camp.coat_front], behind=[camp.coat_back], hat='officer'); camp.paint(cv, 'x', p); bake.save('y.' + k, 'x', cv, box)
def fit(im, k): p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; q = Image.fromarray(np.clip(p, 0, 255).astype(np.uint8), 'RGBA').resize((round(im.width * k), round(im.height * k)), L); r = np.asarray(q).astype(np.float32); r[..., :3] = np.clip(r[..., :3] / np.maximum(r[..., 3:] / 255, 1e-3), 0, 255); return Image.fromarray(r.astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    K = [k for k in KIND if (not ARGS or k in ARGS) and ARGS != ['0']]
    if K:
        with Pool(5) as P: P.map(go, K, 1)
    [KIND.pop(k) for k in ('bare', 'dd', 'ny')]
    J = json.load(open(V + '/as.json', encoding='utf8')); sh = Image.new('RGB', (1500, 700), (70, 74, 82))
    for i, k in enumerate(KIND):
        z = np.load(OUT / f'y.{k}.npz'); im = Image.fromarray((np.clip(hires.color(z, 0), 0, 1) * 255).astype(np.uint8)); a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > 6); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); im = im.crop(b); im.save(f'{V}/as/y_{k}.webp', quality=84, method=6); J['y_' + k] = [im.width, im.height, round(float(z['o'][0] - b[0]), 1), round(float(z['o'][1] - b[1]), 1)]
        sh.paste(im, (i % 5 * 300 + 10, i // 5 * 340 + 10), im)
        if k == 'pistol': H = 2.6; al = np.asarray(im)[..., 3] > 90; top = int(np.nonzero(al.any(1))[0][0]); cx = np.nonzero(al[top:top + round(16 * H)])[1].mean() + 5 * H; cy = top + 23 * H; s = 27 * H; f = fit(im.crop((round(cx - s), round(cy - s), round(cx + s), round(cy + s))), 104 / (2 * s)); f.save(f'{V}/as/hy.webp', quality=84); J['hy'] = [f.width, f.height]; sh.paste(f, (1380, 580), f)
    for n, f, c in (('p_dd', 'p.dd', 0), ('p_ny', 'p.ny', 0), ('p_hj', 'x.pist0', 0)): q = Image.fromarray((np.clip(hires.color(np.load(OUT / (f + '.npz')), c), 0, 1) * 255).astype(np.uint8)); q = q.crop(q.getchannel('A').point(lambda v: 255 * (v > 6)).getbbox()); q.save(f'{V}/as/{n}.webp', quality=84); J[n] = [q.width, q.height]
    # 鼠鼠拿手枪的底图、手枪图、洒水壶
    z = np.load(OUT / 'x.pist0.npz'); A, w = Image.fromarray(z['a']), z['w']; ys, xs = np.nonzero(np.asarray(A)[..., 3] > 6); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); S = (round((b[2] - b[0]) * .8), round((b[3] - b[1]) * .8)); ox, oy = z['o']; q = fit(A.crop(b), .8); q.save(f'{V}/as/k_pistol.webp', quality=84); J['k_pistol'] = [q.width, q.height, round(float(ox - b[0]) * .8, 1), round(float(oy - b[1]) * .8, 1)]
    Image.fromarray(w[..., :3]).crop(b).resize(S, L).save(f'{V}/as/k_pistol_w.webp', quality=84); Image.fromarray(w[..., 3]).crop(b).resize(S, L).save(f'{V}/as/k_pistol_t.webp', quality=80)
    if os.path.exists(V + '/guns/c96_420.png'): q = Image.open(V + '/guns/c96_420.png'); q = q.resize((round(q.width * .5), round(q.height * .5)), L); q.save(f'{V}/as/g_c96.webp', quality=86); J['g_c96'] = [q.width, q.height]
    cv = camp.Canvas((-40, -50, 50, 40), 6, 2); camp.wcan(camp.G(cv, (0, 0), 0, 1)); q = cv.image(); a = np.asarray(q)[..., 3]; ys, xs = np.nonzero(a > 8); q = q.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); k = 120 / q.width; q = q.resize((120, round(q.height * k)), L); q.save(f'{V}/as/i_can.webp', quality=86); J['i_can'] = [q.width, q.height]
    json.dump(J, open(V + '/as.json', 'w', encoding='utf8'), ensure_ascii=False); sh.save(V + '/s/D.jpg', quality=88)
