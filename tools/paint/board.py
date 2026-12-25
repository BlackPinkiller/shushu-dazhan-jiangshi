"""拼设计稿：python board.py 图片夹 场景图 出图"""
import sys, numpy as np
from PIL import Image
t, scene, out = sys.argv[1:4]; W = 2400
def crop(p, S, x0, y0, x1, y1, w, flip=False):
    a = Image.open(f'{t}/{p}.png'); b = a.crop((int((x0 + 118) * S), int((y0 + 140) * S), int((x1 + 118) * S), int((y1 + 140) * S)))
    if flip: b = b.transpose(Image.FLIP_LEFT_RIGHT)
    return b.resize((w, round(w * b.height / b.width)), Image.LANCZOS)
s = Image.open(scene).convert('RGB').crop((60, 330, 1860, 1290)); s = s.resize((W, round(W * s.height / s.width)), Image.LANCZOS)
h1, h2, h3 = s.height, 900, 860; H = h1 + h2 + h3; g = np.linspace(.40, .29, H - h1)[:, None, None] * np.array([.93, .98, 1.1]); bg = Image.fromarray((np.broadcast_to(g, (H - h1, W, 3)) * 255).astype(np.uint8)); c = Image.new('RGB', (W, H)); c.paste(s, (0, 0)); c.paste(bg, (0, h1))
def put(im, x, y): c.paste(im, (x, y), im)
fig = [('dr', 8, 0), ('dl', 6, 1), ('nr', 8, 0), ('nl', 6, 1)]
for i, (p, S, f) in enumerate(fig):
    im = crop(p, S, -58, -134, 62, 4, 640, f); put(im, (-20, 560, 1190, 1790)[i], h1 + 90)
for i, p in enumerate(('dr', 'nr')): put(crop(p, 8, -20, -138, 66, -66, 960), 170 + i * 1110, h1 + h2 + 20)
c.save(out, quality=93); print(c.size)
