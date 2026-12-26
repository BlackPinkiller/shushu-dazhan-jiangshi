"""样张后来补的几样：开灯、关灯两张夜景（tools/.shots/ui_n1、ui_n0，同一时刻截的，左边的营地从 ui_night 补），研究棚、研究所、菜地的木牌。
在项目目录跑 python -X utf8 tools/plan/more.py 放中间文件的文件夹。要在 assets.py 之后跑"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
V = sys.argv[1]
S = 'tools/.shots/'
L = Image.LANCZOS
J = json.load(open(V + '/as.json', encoding='utf8'))


def save(im, n, q, o=None):
    im.save(f'{V}/as/{n}.webp', quality=q, method=6)
    J[n] = [im.width, im.height] + ([round(float(v), 1) for v in o] if o else [])


full = lambda n: Image.open(S + n + '.jpg').convert('RGB').resize((1600, 900), L)
old = full('ui_night')
m = Image.new('L', (1600, 900), 0)
ImageDraw.Draw(m).polygon([(0, 220), (190, 220), (190, 440), (130, 590), (20, 860), (0, 900)], fill=255)
m = m.filter(ImageFilter.GaussianBlur(9))
for n, t in (('ui_n1', 'night'), ('ui_n0', 'night0')):
    save(Image.composite(old, full(n), m), t, 80)

k = 440 / (400 * 2.4)                                     # 跟 assets.py 里别的房子一样大
ref = J['s_shop2']
raw = np.load('art/raw/site_shop2.npy').astype(np.float32)[..., 3]
ys, xs = np.nonzero(raw * 255 > 6)
k = ref[0] / (xs.max() + 1 - xs.min())
for n in ('lab1', 'lab2', 'farm'):
    a = np.clip(np.load(f'art/raw/site_{n}.npy').astype(np.float32), 0, 1)
    if n == 'farm':
        a[:, round((170 + 19.3) * 2.4):] = 0                    # 边上单独一根草，不要
    q = k * 1.8 if n == 'farm' else k                     # 木牌小，出大一号，画的时候再缩
    if n == 'farm':
        a[..., :3] = np.clip((a[..., :3] - .3) * 1.22 + .29, 0, 1)
    a[..., :3] *= a[..., 3:]
    im = Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA').resize((round(a.shape[1] * q), round(a.shape[0] * q)), L)
    p = np.asarray(im).astype(np.float32)
    p[..., :3] = np.clip(p[..., :3] / np.maximum(p[..., 3:], 1) * 255, 0, 255)
    im = Image.fromarray(p.astype(np.uint8), 'RGBA')
    ys, xs = np.nonzero(p[..., 3] > 6)
    b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    save(im.crop(b), 's_' + n, 82, (170 * 2.4 * q - b[0], 215 * 2.4 * q - b[1]))
# 有的图底下留着一层极淡的方底，清掉
for f in sorted(os.listdir(V + '/as')):
    im = Image.open(f'{V}/as/{f}')
    if im.mode == 'RGBA':
        p = np.array(im)
        c = [int(p[y, x, 3]) for y in (1, -2) for x in (1, -2)]
        if min(c) > 0 and max(c) < 12:
            p[..., 3] = np.where(p[..., 3] < 10, 0, p[..., 3])
            Image.fromarray(p, 'RGBA').save(f'{V}/as/{f}', quality=90, method=6)
json.dump(J, open(V + '/as.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('好了', J['s_lab1'], J['s_lab2'], ref)
