"""python bake.py --muzzles 只写 src/muzzle.js。原来的样张工具仍可用下面的旧入口。
把所有动作画成两张大图：art/rats（平时的、鸟）、art/units（上墙打仗的），顺带写 src/muzzle.js（枪口在哪）。
python bake.py            全画一遍再拼（约 4 分钟）
python bake.py 名字开头,…   只重画这几样再拼，比如 x.gew98,crow
画好的单格存在 tools/.bake/，没改过的不重画。
帮手的鼠（x）身上的毛不带颜色，另存一张 _w：红绿蓝是底色、肚子、身上三块毛的明暗，透明那层是背深（>.5）还是嘴筒子（<.5）。毛色在 src/coats.js，游戏里现上。"""
import sys, os, re, json, time, pathlib
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from multiprocessing import Pool
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[2]; OUT = R / 'tools' / '.bake'; BOX = (-104, -152, 88, 10); Q = .88; UP = 2; WHO = ('dd', 'ny', 'x'); WK = 1.6
FLAP = [.9, .55, .12, -.45, -.85, -.25]
def jobs():
    import combat; from poses import frames
    J = [(f'{w}.{n}', w, l, BOX, ('pose', p), 0) for w in WHO for n, (l, p) in frames(w).items()] + combat.jobs()
    return J + [(f'{b}{k}', 'bird', False, (-48, -56, 44, 48) if b == 'crow' else (-112, -146, 92, 92), (b, u), 0) for b in ('crow', 'vult') for k, u in enumerate(FLAP)]
def one(j):
    nm, who, left, box, q, hat = j
    from brush import Canvas
    cv = Canvas(box, Q * UP, 2, 8 if who == 'x' else 3)
    if who == 'bird': import birds; (birds.crow if q[0] == 'crow' else birds.vulture)(cv, q[1])
    elif who is None: import combat; combat.prop(*q)(cv)
    else:
        from bigrat import paint; import combat
        p = q[1] if q[0] == 'pose' else combat.pose(q)
        if hat: p['hat'] = hat
        paint(cv, who, p, left)
    save(nm, who, cv, box); return nm
def save(nm, who, cv, box):
    im = cv.image(); w, h = im.width // UP, im.height // UP; a = np.asarray(im.crop((0, 0, w * UP, h * UP)), np.float32) / 255; pre = a.copy(); pre[..., :3] *= a[..., 3:]; pre = pre.reshape(h, UP, w, UP, 4).mean((1, 3)); al = pre[..., 3:]; o = (np.clip(np.dstack([pre[..., :3] / np.maximum(al, 1e-4), al]), 0, 1) * 255 + .5).astype(np.uint8)
    ys, xs = np.nonzero(o[..., 3] > 3); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; E = {}
    if who == 'x':
        z = (np.clip(cv.rgb[..., 3:], 0, None) * np.clip(cv.a, 0, 1)[..., None])[:h * UP, :w * UP].reshape(h, UP, w, UP, 5).mean((1, 3)); b = np.maximum(z[..., 0], .02); t = .5 + .5 * np.clip(z[..., 3] / b, 0, 1) - .5 * np.clip(z[..., 4] / b, 0, 1); t = np.where(z[..., 0] > .02, t, .5)
        E['w'] = (np.clip(np.dstack([z[..., :3] / WK, t]), 0, 1) * 255 + .5).astype(np.uint8)[y0:y1, x0:x1]
    np.savez(OUT / nm, a=o[y0:y1, x0:x1], o=(-box[0] * Q - x0, -box[1] * Q - y0), **E); return nm
def sheet(name, J):
    it = []
    for j in J: z = np.load(OUT / (j[0] + '.npz')); it.append((j[0], z['a'], *z['o'], z['w'] if 'w' in z else None))
    it.sort(key=lambda q: (q[4] is None, -q[1].shape[0])); W = 4096; x = y = row = 0; M = {}; pos = []; hw = 0        # 要上毛色的排在前头，_w 那张只有这么高
    for k, a, ox, oy, wt in it:
        h, w = a.shape[:2]
        if x + w + 2 > W or (wt is None and hw == 0): x, y, row = 0, y + row + 2, 0; hw = y if wt is None and hw == 0 else hw
        pos.append((x, y, a, wt)); M[k] = [x, y, w, h, round(float(ox), 2), round(float(oy), 2)]; x += w + 2; row = max(row, h)
    H = y + row; hw = hw or (H if it[0][4] is not None else 0); A = np.zeros((H, W, 4), np.uint8); B = np.zeros((hw, W, 4), np.uint8); B[..., 3] = 128; assert H <= 8192, H
    for x, y, a, wt in pos:
        A[y:y + a.shape[0], x:x + a.shape[1]] = a
        if wt is not None: B[y:y + a.shape[0], x:x + a.shape[1]] = wt
    f = lambda n: R / 'art' / n; Image.fromarray(A, 'RGBA').save(f(f'{name}.webp'), quality=86, alpha_quality=92, method=5, exact=False); Image.fromarray(B, 'RGBA').save(f(f'{name}_w.webp'), quality=84, alpha_quality=70, method=5, exact=True); json.dump(dict(w=W, h=H, q=Q, hw=hw, k=WK, f=M), open(f(f'{name}.json'), 'w'), separators=(',', ':')); print(name, W, H, hw, os.path.getsize(f(f'{name}.webp')) // 1024, os.path.getsize(f(f'{name}_w.webp')) // 1024, 'KB', len(it), '格')
def pack(J):
    import combat; g = {}
    ID = re.compile('(?:.*\\.)?(%s)[arixwbg]\\d*' % '|'.join(combat.GROUP))
    for q in combat.jobs(): m = ID.fullmatch(q[0]); g[q[0]] = 'u_' + combat.GROUP[m[1]] if m else 'units'
    for n in ['rats', 'units'] + ['u_' + k for k in combat.NEW]: sheet(n, [j for j in J if g.get(j[0], 'rats') == n])
    json.dump({i: 'u_' + k for i, k in combat.GROUP.items()}, open(R / 'art' / 'sheets.json', 'w'), separators=(',', ':'))
    write_muzzles(combat.muzzles())

def write_muzzles(data):
    (R / 'src' / 'muzzle.js').write_text('// tools/paint/bake.py 写的，别手改：每把武器的枪口在哪。鼠的单位，原点在脚下，往上为正；[角度, x, y] 一排，或者转轴 p、枪管长 l、偏 o，或者炮口 tip\nexport const MUZ = ' + json.dumps(data, separators=(',', ':')) + ';\n', 'utf8', newline='\n')
if __name__ == '__main__':
    if sys.argv[1:] == ['--muzzles']:
        import combat
        write_muzzles(combat.muzzles())
        sys.exit()
    sys.stdout.reconfigure(encoding='utf8'); OUT.mkdir(exist_ok=True); J = jobs(); pre = sys.argv[1].split(',') if len(sys.argv) > 1 else None; t = time.time()
    nop = 'nopack' in sys.argv; D = [j for j in J if (any(j[0].startswith(p) for p in pre) if pre else True) or (not nop and not (OUT / (j[0] + '.npz')).exists())]
    if D:
        with Pool(min(int(os.environ.get('NP', 14)), len(D))) as P: n = sum(1 for _ in P.imap_unordered(one, D, chunksize=2))
        print(n, '格', round(time.time() - t, 1), '秒', flush=True)
    if not nop: pack(J)
