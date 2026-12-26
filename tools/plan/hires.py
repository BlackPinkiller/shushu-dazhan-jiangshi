"""把几格鼠鼠用三倍大小重画，上好毛色存成 png。python hires.py 出到哪 倍数"""
import sys, os, re, pathlib; P = pathlib.Path('tools/paint').resolve(); sys.path.insert(0, str(P)); import numpy as np; from PIL import Image; from multiprocessing import Pool
OUT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None; Z = float(sys.argv[2]) if len(sys.argv) > 2 else 2.4
import bake; bake.OUT = OUT; bake.Q = Z; bake.UP = 1
WANT = 'x.m1i0 x.mg42i0 x.mp18i0 x.gew98i0 x.w1897i0 x.lewisi0 x.mosini0 x.m1928i0 dd.idle0 ny.idle0 x.idle0 x.idle1 x.nap0 x.wash2 x.look1 x.eat1 x.cheer2 x.nurw0 x.cookw0 x.farmw0 x.docw0 x.lca0 x.lhm0 x.lhm1 x.lch1 x.lrd0 x.lcl0 x.ltc0 x.sq1r0 x.sq1m0 x.sq1g0 x.sq1s0 x.vickersi0 x.grofa3 x.gew98si0'.split()
def COAT():
    s = open('src/coats.js', encoding='utf8').read(); W = [.955, .94, .905]; k = lambda c, m: [min(1, v * m) for v in c]; N = {m[0]: eval(m[1]) for m in re.findall(r'\b([A-Z]) = (\[\[[\d., \[\]]+\]\])', s)}
    return N, dict(berk=lambda c, b, m: [c, W, c, b, m], hood=lambda c, b, m: [c, W, W, b, m], self=lambda c, b, m: [c, k(c, 1.14), c, b, m])
CO = 'berk G,hood H,self Z,berk X,self L,hood C,self S,self V,hood G,berk R,hood F,berk H,berk L,hood Z,self C,hood X'.split(',')
def color(z, i):
    N, f = COAT(); a, b = CO[i].split(); K = np.array(f[a](*N[b])); A = z['a'].astype(float) / 255; rgb = A[..., :3] * A[..., 3:]
    if 'w' in z: w = z['w'] / 255; t = w[..., 3:]; q = K[0] + (K[3] - K[0]) * np.clip(t * 2 - 1, 0, 1) + (K[4] - K[0]) * np.clip(1 - t * 2, 0, 1); rgb = rgb + 1.6 * (w[..., :1] * q + w[..., 1:2] * K[1] + w[..., 2:3] * K[2])
    al = A[..., 3:]; rgb = np.minimum(rgb * 1.16, al); return np.dstack([rgb / np.maximum(al, 1e-4), al])
def go(q):
    import bake
    if q[0] == 'c': import camp; camp.frame(q[2])
    else: bake.one(q[2])
if __name__ == '__main__':
    OUT.mkdir(exist_ok=True); import camp; J = {j[0]: ('b', j[0], j) for j in bake.jobs()}; J.update({j[0]: ('c', j[0], i) for i, j in enumerate(camp.jobs())})
    D = [J[n] for n in WANT if n in J]; print('没有的', [n for n in WANT if n not in J])
    with Pool(12) as p: [0 for _ in p.imap_unordered(go, D)]
    print(len(D), '格'); ims = []
    for i, n in enumerate(j[1] for j in D): a = color(np.load(OUT / (n + '.npz')), i % 16); bg = np.array([.30, .32, .36]); c = a[..., :3] * a[..., 3:] + bg * (1 - a[..., 3:]); ims.append((np.clip(c, 0, 1) * 255).astype(np.uint8))
    h = max(i.shape[0] for i in ims); w = max(i.shape[1] for i in ims); C = 7; o = np.full((h * -(-len(ims) // C), w * C, 3), 80, np.uint8)
    for k, i in enumerate(ims): o[k // C * h:k // C * h + i.shape[0], k % C * w:k % C * w + i.shape[1]] = i
    Image.fromarray(o).resize((o.shape[1] // 2, o.shape[0] // 2), Image.LANCZOS).save(OUT / 'all.jpg', quality=88); print(o.shape)
