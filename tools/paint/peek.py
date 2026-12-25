"""拼几格看看：python peek.py 出图.png 名字开头,… [几列] [放大]。帮手的鼠临时上个灰毛"""
import sys, numpy as np, pathlib; from PIL import Image
O = pathlib.Path(__file__).resolve().parents[1] / '.bake'; pre = sys.argv[2].split(','); C = int(sys.argv[3]) if len(sys.argv) > 3 else 6; Z = float(sys.argv[4]) if len(sys.argv) > 4 else 2
L = [f for p in pre for f in sorted(O.glob(p + '*.npz'), key=lambda f: (len(f.stem), f.stem))]; W, H = 250, 200; im = Image.new('RGB', (C * W, -(-len(L) // C) * H), (108, 114, 124)); K = np.array([[.47, .50, .56], [.955, .94, .905], [.47, .50, .56], [.36, .385, .44], [.60, .62, .66]])
for i, f in enumerate(L):
    z = np.load(f); a = z['a'].astype(float) / 255; rgb = a[..., :3] * a[..., 3:]
    if 'w' in z: w = z['w'] / 255; t = w[..., 3:]; b = K[0] + (K[3] - K[0]) * np.clip(t * 2 - 1, 0, 1) + (K[4] - K[0]) * np.clip(1 - t * 2, 0, 1); rgb = rgb + 1.6 * (w[..., :1] * b + w[..., 1:2] * K[1] + w[..., 2:3] * K[2])
    ox, oy = z['o']; x0, y0 = int(110 - ox), int(155 - oy); bg = np.array(im.crop((i % C * W, i // C * H, i % C * W + W, i // C * H + H))) / 255.; h, w_ = a.shape[:2]; X0, Y0 = max(0, x0), max(0, y0); X1, Y1 = min(W, x0 + w_), min(H, y0 + h); s = (slice(Y0 - y0, Y1 - y0), slice(X0 - x0, X1 - x0)); bg[Y0:Y1, X0:X1] = rgb[s] + bg[Y0:Y1, X0:X1] * (1 - a[s][..., 3:]); im.paste(Image.fromarray((np.clip(bg, 0, 1) * 255).astype(np.uint8)), (i % C * W, i // C * H))
im.resize((int(im.width * Z), int(im.height * Z)), Image.LANCZOS).save(sys.argv[1]); print(len(L), im.size)
