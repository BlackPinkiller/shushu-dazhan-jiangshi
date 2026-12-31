"""贸易站的图进 art/ui：顶上那条画（tools/scene/market.py 渲的）、三样新货（concept.py goods）、两样新菜（farm.py 的 d_fish d_cheese）。
项目目录里：python tools/paint/market.py"""
import json, os, sys, numpy as np; from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); L = Image.LANCZOS
raw = lambda n: np.clip(np.load(f'art/raw/{n}.npy').astype(np.float32), 0, 1); u8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def trim(im): a = np.asarray(im)[..., 3]; y, x = np.nonzero(a > 8); return im.crop((x.min(), y.min(), x.max() + 1, y.max() + 1))
def fit(im, w=112, h=112): k = min(w / im.width, h / im.height); p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; q = np.asarray(Image.fromarray(p.astype(np.uint8), 'RGBA').resize((round(im.width * k), round(im.height * k)), L)).astype(np.float32); q[..., :3] = q[..., :3] * 255 / np.maximum(q[..., 3:], 1); return Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA')
def blur(x, n):
    for ax in (0, 1): k = np.ones(2 * n + 1) / (2 * n + 1); x = np.apply_along_axis(lambda r: np.convolve(np.pad(r, n, 'edge'), k, 'valid'), ax, x); x = np.apply_along_axis(lambda r: np.convolve(np.pad(r, n, 'edge'), k, 'valid'), ax, x)
    return x
def banner():
    a = raw('ui_market'); c = a[..., :3] * a[..., 3:] + np.float32([.50, .57, .60]) * (1 - a[..., 3:]); s = np.asarray(u8(c).resize((c.shape[1] // 6, c.shape[0] // 6), L)).astype(np.float32) / 255; hot = np.clip(s - .74, 0, 1) * np.float32([1.5, 1.2, .8]); g = np.dstack([blur(hot[..., i], 9) + .5 * blur(hot[..., i], 3) for i in range(3)]); g = np.asarray(u8(g * .9).resize((c.shape[1], c.shape[0]), Image.BICUBIC)).astype(np.float32) / 255
    c = 1 - (1 - np.clip(c, 0, 1)) * (1 - g); l = c @ np.float32([.3, .59, .11]); c = l[..., None] + (c - l[..., None]) * 1.10; c = np.clip(c, 0, 1); c = c + .16 * (c * c * (3 - 2 * c) - c) + .012; x = np.linspace(-1, 1, c.shape[1])[None, :, None]; c = c * np.float32([1.03, 1., .95]) * (1 - .22 * np.abs(x) ** 5); return u8(c)
def main():
    import farm; J = json.load(open('art/ui.json', encoding='utf8')); S = J['S']
    def put(n, im, q=84): im.save(f'art/ui/{n}.webp', quality=q, method=6, alpha_quality=88); S[n] = [im.width, im.height]
    put('market', banner().resize((2560, 496), L), 74)
    for a, b in (('gd_cheese', 'f_cheese'), ('gd_fish', 'f_fish'), ('gd_core', 'i_core')): put(b, fit(trim(u8(raw(a)))))
    for n in ('d_fish', 'd_cheese'): put('f_' + n, fit(trim(Image.fromarray(farm.job(('food', n, 4))[2]))))
    J['food'] = [k[2:] for k in S if k.startswith('f_')]; json.dump(J, open('art/ui.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__': main()
