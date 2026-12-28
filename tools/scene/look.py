"""把渲好的几张按游戏坐标叠起来看一眼：python look.py 出图 K x0,y0,x1,y1 名字[@往上挪][^截到多高] …"""
import sys, os, re, json, numpy as np; from PIL import Image
RAW = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'raw')
BOX = dict(wall_face=(-330, -140, 200, 740), wall_top=(-560, -680, 150, 540), camp=(-1090, -160, 60, 800), west=(-3380, -160, -2100, 800), yard=(-2100, -160, -760, 800), land=(-140, -150, 2500, 420), fore=(-140, -150, 2500, 60))
def base(n): return max((k for k in BOX if n.startswith(k)), key=len)
def put(im, n, dy, cut, K, x0, y1, add=False):
    a = np.load(f'{RAW}/{n}.npy').astype(np.float32); b = BOX[base(n)]; k = a.shape[1] / (b[2] - b[0])
    if cut: z = np.load(f'{RAW}/{base(n)}_z.npy').astype(np.float32); z = np.asarray(Image.fromarray(z[..., 0]).resize((a.shape[1], a.shape[0]), 2)) * 512; a[..., 3] *= z < cut
    H, W = im.shape[:2]; pre = np.dstack([a[..., :3] * a[..., 3:], a[..., 3]]); P = [Image.fromarray(pre[..., i]).transform((W, H), Image.AFFINE, (k / K, 0, (x0 - b[0]) * k, 0, k / K, (b[3] + dy - y1) * k), Image.BILINEAR if k <= K * 1.2 else Image.BICUBIC) for i in range(4)]; p = np.dstack([np.asarray(q) for q in P]); im[:] = im + p[..., :3] if add else im * (1 - p[..., 3:]) + p[..., :3]
if __name__ == '__main__':
    out, K, bx = sys.argv[1], float(sys.argv[2]), [float(v) for v in sys.argv[3].split(',')]; im = np.ones((int((bx[3] - bx[1]) * K), int((bx[2] - bx[0]) * K), 3), np.float32) * np.array([.45, .55, .66], np.float32)
    for q in sys.argv[4:]: m = re.match(r'(\+?)([a-z_0-9]+)(?:@(-?[\d.]+))?(?:\^([\d.]+))?$', q); put(im, m[2], float(m[3] or 0), float(m[4] or 0), K, bx[0], bx[3], bool(m[1]))
    Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(out, quality=92)
