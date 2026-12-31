"""怪物图鉴的立绘：python book.py 出 art/ui/z_*.webp（大小记进 art/ui.json）；python book.py 看.png [名字,…] 只拼联系图。跟游戏里同一套画法，单独画大；boss 按站着的姿势把十块骨头拼起来。
每张都朝左（跟游戏里走过来的方向一样），脚踩在格子底边，格子 W×H，h 是占格子多高。加一种怪就在 JOBS 里加一行。"""
import sys, os, json, time
from multiprocessing import Pool
import boss as B, elite as E, zomb as Z, birds, foe2 as F2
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
def var(n, k): F2.KN = F2.KB = 8; return F2.one((n, k))   # 变种：foe2.py 那一格画大
def cap(L):
    p = Z.pose(1); cv = Canvas(BX, 8 * UP, 3); Z.draw(cv, V[6], p, Z.BODY, 442); F2.hat(cv, F2.fr(p)[5], F2.fr(p)[4]); return down(cv, cv.W // UP, cv.H // UP)
def b2(nm, mill=False): # 后来的五个 Boss：拿 art/boss2.webp 的零件摆成站着的样子
    A_ = os.path.join(HERE, '..', '..', 'art', 'boss5' if mill=='dam' else 'boss3' if mill else 'boss2'); J = json.load(open(A_ + '.json')); I = np.asarray(Image.open(A_ + '.webp').convert('RGBA')); K = 3.; w, h = (1120, 1130) if mill=='dam' else (900, 900); o = np.zeros((h, w, 4), np.float32); y = 0
    order = (('s0', 's1', 's2', 's3') if nm == 'tower' else ('ua1', 'fa1', 'sh1', 'th1', 'sh0', 'th0', 'body', 'head', 'ua0', 'fa0'))
    if mill:
        order=['ua1','fa1','shin1','foot1','th1','shin0','foot0','th0','body','head','ua0','fa0']
        order=[p for n in order for p in (n,'door' if n=='body' else 'plate'+n) if nm+'.'+p in J]
        if mill=='dam':
            order=[p for p in ('mast','bell','ua1','fa1','shin1','foot1','th1','shin0','foot0','th0','body','head','ua0','fa0','links','gate') if nm+'.'+p in J]
    for n in order:
        d = J[nm + '.' + n]; a = Image.fromarray(I[d['y']:d['y'] + d['ph'], d['x']:d['x'] + d['pw']]).resize((round(d['w'] * K), round(d['h'] * K)), Image.LANCZOS); q = np.asarray(a, np.float32) / 255; cx, cy = (d['c'][0], d['c'][1] + y) if nm == 'tower' else (d['p'][0] + d['c'][0], d['p'][1] + d['c'][1]); y += d['j'][1]
        X, Y = round(w * .5 + cx * K - q.shape[1] / 2), round(h - 50 - cy * K - q.shape[0] / 2); y0, x0 = max(0, -Y), max(0, -X); q = q[y0:, x0:][:h - max(0, Y), :w - max(0, X)]; t = o[max(0, Y):max(0, Y) + q.shape[0], max(0, X):max(0, X) + q.shape[1]]; al = q[..., 3:]; t[..., :3] = t[..., :3] * (1 - al) + q[..., :3] * al; t[..., 3:] = t[..., 3:] * (1 - al) + al
    al = o[..., 3:]; return (np.clip(np.dstack([o[..., :3] / np.maximum(al, 1e-4), al]), 0, 1) * 255 + .5).astype(np.uint8)
VK = dict(fireman=1, split=1, shield=1, bomb=1, ram=11, dig=12, fog=33, jump=10, armor2=11, queen=33, guard=1, dog=11); JOBS['helm'] = cap; JOBS['float'] = lambda L: (setattr(F2, 'KN', 8), F2.floaty())[1]; JOBS.update({n: (lambda L, n=n: var(n, VK[n])) for n in VK}); JOBS.update({n: (lambda L, n=n: b2(n)) for n in ('tower', 'digm', 'hurl', 'wail', 'lord')})
TALL.update(float=.86, helm=.76, fireman=.92, split=.9, shield=.8, bomb=.76, ram=.92, dig=.66, fog=.78, jump=.8, armor2=.94, queen=.86, guard=.86, dog=.5, tower=1., digm=.98, hurl=.98, wail=.94, lord=.98)
def port_book(ball):
    import base64, io, foe4, boss4
    TALL.update(wet=.75,barn=.85,net=.76,haul=1.,whale=.97,ghost=.96)
    out={}
    for j,n in enumerate(('wet','barn','net','haul','whale','ghost')):
        a=foe4.draw(j,1,K=8) if j<2 else ball if j==2 else boss4.stand(n)
        p=pic(a,n)
        buf=io.BytesIO()
        p.save(buf,'WEBP',quality=82,method=6,alpha_quality=88)
        out[n]=[p.width,p.height,base64.b64encode(buf.getvalue()).decode('ascii')]
    return out

def dam_book():
    import base64, io, foe5
    TALL.update(ice=.78,under=.79,volt=.87,glac=.83,pylon=1.,deep=.98)
    out={}
    for i,n in enumerate(('ice','under','volt','glac','pylon','deep')):
        p=pic(foe5.draw(i,1,K=8) if i<3 else b2(n,'dam'),n)
        buf=io.BytesIO()
        p.save(buf,'WEBP',quality=82,method=6,alpha_quality=88)
        out[n]=[p.width,p.height,base64.b64encode(buf.getvalue()).decode('ascii')]
    return out

def mill_book():
    # 钢厂图鉴随变种清单按地图加载，河湾的 UI 清单不用带上这六张。
    import base64, io, foe3
    TALL.update(slag=.75,weld=.91,cable=.89,furn=.83,magn=.94,cast=1.)
    out={}
    for j,n in enumerate(('slag','weld','cable','furn','magn','cast')):
        a=foe3.draw(j,1,K=8) if j<3 else hot_cast() if n=='cast' else b2(n,True)
        p=pic(a,n)
        buf=io.BytesIO()
        p.save(buf,'WEBP',quality=82,method=6,alpha_quality=88)
        out[n]=[p.width,p.height,base64.b64encode(buf.getvalue()).decode('ascii')]
    return out

def hot_cast():
    # 图鉴直接取游戏里同一张热纹，黑皮和浇口的位置不会随缩图改变。
    import subprocess
    from foe3 import ART
    im=Image.open(ART/'boss3.webp').convert('RGBA')
    data=json.loads((ART/'boss3.json').read_text())
    order=['ua1','fa1','shin1','foot1','th1','shin0','foot0','th0','body','head','ua0','fa0']
    parts=[data['cast.'+k] for k in order]
    cells=[im.crop((b['x'],b['y'],b['x']+b['pw'],b['y']+b['ph'])) for b in parts]
    script="""import {castSkin} from './src/boss3.js';
import {readFileSync} from 'node:fs';
let p=0; const data=readFileSync(0);
for(const [k,b] of %s) {
  const size=b.pw*b.ph*4;
  process.stdout.write(Buffer.from(castSkin(b,k,data.subarray(p,p+size))[2]));
  p+=size;
}""" % json.dumps(list(zip(order,parts)))
    rgb=subprocess.check_output(['node','--input-type=module','-e',script],cwd=ART.parent,input=b''.join(a.tobytes() for a in cells))
    o=Image.new('RGBA',(900,900)); start=0
    for a,b in zip(cells,parts):
        end=start+a.width*a.height*4
        a.alpha_composite(Image.frombytes('RGBA',a.size,rgb[start:end]))
        a=a.resize((round(b['w']*3),round(b['h']*3)),Image.LANCZOS)
        o.alpha_composite(a,(round(450+(b['p'][0]+b['c'][0])*3-a.width/2),round(850-(b['p'][1]+b['c'][1])*3-a.height/2)))
        start=end
    return np.asarray(o)

def job(q): n, L = q; return n, JOBS[n](L)
def pic(a, n): ys, xs = np.nonzero(a[..., 3] > 10); p = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.float32); k = min(W * .97 / p.shape[1], H * TALL[n] / p.shape[0]) * .5; al = p[..., 3:] / 255; p[..., :3] *= al; q = np.asarray(Image.fromarray(np.clip(p + .5, 0, 255).astype(np.uint8), 'RGBA').resize((round(p.shape[1] * k), round(p.shape[0] * k)), Image.LANCZOS)).astype(np.float32); q[..., :3] = np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0, 255); return Image.fromarray(q.astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    if '--mill' in sys.argv:
        from foe3 import ART
        path=ART/'foe3.json'
        J=json.loads(path.read_text(encoding='utf8'))
        J['book']=mill_book()
        path.write_text(json.dumps(J,separators=(',',':')),encoding='utf8')
        sys.exit()
    sys.stdout.reconfigure(encoding='utf8'); t = time.time(); N = sys.argv[2].split(',') if len(sys.argv) > 2 else list(JOBS)
    with Pool(int(os.environ.get('NP', 10))) as P: BIG = ('ball', 'giant', 'iron', 'brood', 'butch', 'king'); L = P.map(lib, [(a, b, n_, (D.COUNT[n_] - 1 if j < 0 else j) if n_ else j) for a, b, n_, j in LQ]) if set(N) & set(BIG) else None; R = dict(P.imap_unordered(job, [(n, L if n in BIG else None) for n in reversed(N)]))
    I = {n.strip('_'): pic(R[n], n) for n in N}
    if {'shield', 'spit', 'howl'} <= set(I): # 精英小队：举盾的在前，后头跟两个
        o = Image.new('RGBA', (150, 134)); [o.alpha_composite(q.resize((round(q.width * k), round(q.height * k)), 1), (x, 132 - round(q.height * k))) for q, k, x in ((I['howl'], .84, 74), (I['spit'], .86, 46), (I['shield'], .9, 4))]; I['pack'] = o.crop(o.getbbox())
    if len(sys.argv) > 1: b = Image.new('RGB', (12 * 156, -(-len(I) // 12) * 176), (58, 51, 45)); [b.paste(q, (i % 12 * 156 + 78 - q.width // 2, i // 12 * 176 + 170 - q.height), q) for i, q in enumerate(I.values())]; b.save(sys.argv[1], quality=92); print(round(time.time() - t, 1), '秒'); sys.exit()
    O = os.path.join(HERE, '..', '..', 'art'); U = json.load(open(O + '/ui.json', encoding='utf8'))
    for n, q in I.items(): q.save(f'{O}/ui/z_{n}.webp', quality=82, method=6, alpha_quality=88); U['S']['z_' + n] = [q.width, q.height]
    json.dump(U, open(O + '/ui.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(I), '张', round(time.time() - t, 1), '秒')
