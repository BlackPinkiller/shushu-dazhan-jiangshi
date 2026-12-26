"""怪物图鉴的立绘：python book.py [看.png]，出 art/book.webp、book.json。跟游戏里同一套画法，单独画大；boss 按站着的姿势把十块骨头拼起来。
每张都朝左（跟游戏里走过来的方向一样），脚踩在格子底边，格子 W×H，h 是占格子多高。加一种怪就在 JOBS 里加一行。"""
import sys, os, json, time
from multiprocessing import Pool
import boss as B, elite as E, zomb as Z, birds
from elite import *
W, H = 300, 330; HERE = os.path.dirname(os.path.abspath(__file__))
def big(box, K, f): cv = Canvas(box, K * UP, 3); f(cv); return down(cv, cv.W // UP, cv.H // UP)
BX = (-30, -48, 30, 12.4)
def norm(v, k, body=None, sd=None, **o): return big(BX, 8, lambda cv: Z.draw(cv, V[v], dict(Z.pose(k), **o), Z.BODY, 100 + v * 57))
def el(e, k):
    v, b, _, _, wr, sd = LOOK[e]; p = epose(e, k)
    def f(cv): Z.draw(cv, v, p, b, sd, gas=e == 3); wr(cv, p)
    return big(BX, 8, f)
def bird(f, box, u, z=None): return big(box, 4.2, lambda cv: f(cv, u, z) if z else f(cv, u))
def stand(kind, L): # 十块骨头按站着的样子叠起来
    P = [B.butch(g[0]) for g in B.BG] if kind == 'butch' else [B.gboss((n, L, kind)) for n in [g[0] for g in GP] + ['head']] if kind != 'giant' else [('', n, *E.gpart((n, L))[1:]) for n in [g[0] for g in GP] + ['head']]
    ims = {n: (a, d) for _, n, a, d in P}; K = 3.; w, h = 780, 840; o = np.zeros((h, w, 4), np.float32)
    for n in ('ua1', 'fa1', 'sh1', 'th1', 'sh0', 'th0', 'body', 'head', 'ua0', 'fa0'):
        a, d = ims[n]; im = Image.fromarray(a).resize((round(d['w'] * K), round(d['h'] * K)), Image.LANCZOS); q = np.asarray(im, np.float32) / 255; x = round(w * .56 + (d['p'][0] + d['c'][0]) * K - q.shape[1] / 2); y = round(h - 60 - (d['p'][1] + d['c'][1]) * K - q.shape[0] / 2); y0, x0 = max(0, -y), max(0, -x); q = q[y0:, x0:][:h - max(0, y), :w - max(0, x)]; s_ = o[max(0, y):max(0, y) + q.shape[0], max(0, x):max(0, x) + q.shape[1]]; al = q[..., 3:]; s_[:] = s_ * (1 - al) + (q if kind != 'x' else q)
    al = o[..., 3:]; return (np.clip(np.dstack([o[..., :3] / np.maximum(al, 1e-4), al]), 0, 1) * 255 + .5).astype(np.uint8)
def king(L): return B.king(0)[2]
JOBS = dict(walk=lambda L: norm(0, 1), run=lambda L: norm(3, 11), brute=lambda L: big(BX, 8, lambda cv: Z.draw(cv, Z.BV, Z.brutep(1), Z.BRUTE, 91, brute=True)), gas=lambda L: big(BX, 8, lambda cv: Z.draw(cv, Z.GV, Z.pose(1), Z.GB, 33, gas=True)),
    armor=lambda L: el(0, 1), howl=lambda L: el(1, 33), climb=lambda L: el(2, 12), spit=lambda L: el(3, 33), raise_=lambda L: el(4, 33), ball=lambda L: np.asarray(E.ball(L)),
    crow=lambda L: bird(birds.crow, (-48, -56, 44, 48), .9), vult=lambda L: bird(birds.vulture, (-112, -146, 92, 92), .9), butch=lambda L: stand('butch', L), giant=lambda L: stand('giant', L), iron=lambda L: stand('iron', L), brood=lambda L: stand('brood', L), king=king)
TALL = dict(walk=.74, run=.70, brute=.92, gas=.76, armor=.80, howl=.80, climb=.66, spit=.76, raise_=.84, ball=.74, crow=.52, vult=.80, butch=.98, giant=.98, iron=.98, brood=.98, king=.98)
def job(q): n, L = q; return n, JOBS[n](L)
if __name__ == '__main__':
    t = time.time(); C = 6
    with Pool(int(os.environ.get('NP', 10))) as P: L = P.map(lib, [(a, b, n_, (D.COUNT[n_] - 1 if j < 0 else j) if n_ else j) for a, b, n_, j in LQ]); R = dict(P.imap_unordered(job, [(n, L if n in ('ball', 'giant', 'iron', 'brood', 'butch') else None) for n in reversed(JOBS)]))
    J = {}; R_ = -(-len(JOBS) // C); o = Image.new('RGBA', (C * W, R_ * H))
    for i, n in enumerate(JOBS):
        a = R[n]; ys, xs = np.nonzero(a[..., 3] > 10); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); k = min(W * .97 / im.width, H * TALL[n] / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); fly = n in ('crow', 'vult', 'king'); o.paste(im, (i % C * W + (W - im.width) // 2, i // C * H + ((H - im.height) // 2 if fly else H - 6 - im.height))); J[n.strip('_')] = [i % C, i // C]
    O = os.path.join(HERE, '..', '..', 'art', 'book'); o.save(O + '.webp', quality=86, alpha_quality=92, method=5); json.dump(dict(c=C, r=R_, w=W, h=H, f=J), open(O + '.json', 'w'), separators=(',', ':')); print(o.size, os.path.getsize(O + '.webp') // 1024, 'KB', round(time.time() - t, 1), '秒')
    if len(sys.argv) > 1: b = Image.new('RGB', o.size, (58, 51, 45)); b.paste(o, (0, 0), o); b.save(sys.argv[1], quality=90)
