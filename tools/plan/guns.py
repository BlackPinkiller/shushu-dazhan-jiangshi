"""把枪炮画大：python guns.py 出到哪 [全部 id 的清单文件]。大的给工作台，中的挂枪架，还有蓝图用的白线稿。给了清单就全出，大的 900 宽"""
import sys, pathlib; P = pathlib.Path('tools/paint').resolve(); sys.path.insert(0, str(P)); import numpy as np; from PIL import Image, ImageFilter; from multiprocessing import Pool
OUT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
BIG = ['m1928', 'm1', 'mg42', 'vickers']; MID = 'gew98 leef m1895 svt40 m1 w1897 mp18 mp40 m1928 lewis bren vickers maxim10 m2 stokes stick gew98s mosin mp5 stg44 m4a1 dshk grof m79 bofors pdr2 grw34 t92 rg an94 w1897 flak36 pm38 mk19 m134'.split()
def go(q):
    n, S, W = q; import combat, icons
    try: icons.draw(n) and icons.one
    except KeyError: return n, 'no'
    from brush import Canvas; cv = Canvas((-110, -150, 170, 80), S, 2 if S < 7 else 1);
    try: icons.draw(combat.T.get(n, (n,))[0])(cv)
    except KeyError: return n, 'no'
    a = np.asarray(cv.image()); ys, xs = np.nonzero(a[..., 3] > 8); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); k = min(1, W / im.width); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); im.save(OUT / f'{n}_{W}.png')
    if W < 600: # 蓝图：描边加里头的明暗转折
        g = np.asarray(im).astype(np.float32) / 255; al = g[..., 3]; lum = (g[..., :3] @ [.3, .59, .11]) * al; from scipy import ndimage as nd; lu = nd.gaussian_filter(lum, .8); e = np.hypot(nd.sobel(lu, 0), nd.sobel(lu, 1)); ed = np.hypot(nd.sobel(nd.gaussian_filter(al, .7), 0), nd.sobel(nd.gaussian_filter(al, .7), 1)); A = np.clip(np.maximum(np.clip(e * 1.7 - .10, 0, .85), np.clip(ed * .62, 0, 1)) + al * .07, 0, 1); o = np.zeros((*A.shape, 4), np.uint8); o[..., :3] = (222, 238, 246); o[..., 3] = (A * 255).astype(np.uint8); Image.fromarray(o).save(OUT / f'{n}_bp.png')
    return n, im.size
if __name__ == '__main__':
    OUT.mkdir(exist_ok=True); 
    A = open(sys.argv[2]).read().split() if len(sys.argv) > 2 else None
    with Pool(10) as p: print([r for r in p.imap_unordered(go, [(n, 9, 900) for n in A] + [(n, 6, 420) for n in A] if A else [(n, 14, 1300) for n in BIG] + [(n, 6, 420) for n in dict.fromkeys(MID)]) if r[1] == 'no' or not A])
