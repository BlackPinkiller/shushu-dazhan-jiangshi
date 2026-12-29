"""大页的底图，切进 art/ui/，大小记进 art/ui.json。项目目录里：python tools/plan/bgs.py [bench rack draftb mapt]
桌面、墙是空的（3200×900，跟着窗口的高缩放，两边一直铺得到）；垫布、工具、地图纸一件一张，连着自己的影子，界面上按窗口摆（12-30 她要界面自适应：东西画死在桌面上，窗口一变就跟界面对不上）。
tools/scene/ui.py 给 bench、mapt 各拍三张：摆好的、光桌面 _0、只有东西 _p。前两张一除就是影子。"""
import json, sys, numpy as np; from PIL import Image
O = 'art/ui'; raw = lambda n: np.clip(np.load(f'art/raw/{n}.npy').astype(np.float32), 0, 1)
FULL = dict(bench='ui_bench_0', rack='ui_rack', mapt='ui_mapt_0', draftb='uk_draftb')
# 每件在 800×450 那块里占哪儿（左、下、右、上，单位）；render 四边多铺了 400、150
BOX = dict(bench=dict(bn_cloth=(142, 112, 614, 382), bn_vise=(-6, 370, 148, 446), bn_can=(626, 366, 684, 418), bn_file=(54, 100, 142, 252), bn_brush=(20, 18, 112, 50), bn_gear=(622, 30, 778, 138), bn_tube=(168, 14, 444, 80)), mapt=dict(mapp=(-2, -6, 802, 456)))
def put(S, n, a, q): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im.save(f'{O}/{n}.webp', quality=q, method=6); S[n] = [im.width, im.height]
def main(L):
    S = {}
    for n in L:
        a = raw(FULL[n]); put(S, n, a[300:1200, :, :3], 78)
        if n not in BOX: continue
        def lum(x):        # 亮度，抹掉一点噪点
            x = x[..., :3] @ np.float32([.3, .59, .11])
            for ax in (0, 1): x = sum(np.roll(x, d, ax) * w for d, w in ((-3, .06), (-2, .12), (-1, .2), (0, .24), (1, .2), (2, .12), (3, .06)))
            return x
        p, r = raw(f'ui_{n}_p'), lum(raw(f'ui_{n}')) / np.maximum(lum(a), 1e-3); sh = np.clip((1 - r - .03) / .97, 0, .9) * (p[..., 3] < .995); al = p[..., 3]; A = al + sh * (1 - al); C = p[..., :3] * (al / np.maximum(A, 1e-4))[..., None]        # 影子是黑的，压在东西底下
        for k, (x0, z0, x1, z1) in BOX[n].items(): c = np.dstack([C, A])[round(1200 - 2 * z1):round(1200 - 2 * z0), round(800 + 2 * x0):round(800 + 2 * x1)]; e = 10; f = np.minimum.outer(np.minimum(np.arange(c.shape[0]), np.arange(c.shape[0])[::-1]), np.full(c.shape[1], 9e9)); f = np.minimum(f, np.minimum(np.arange(c.shape[1]), np.arange(c.shape[1])[::-1])[None]); c = c.copy(); c[..., 3] *= np.where(c[..., 3] > .97, 1, np.clip(f / e, 0, 1)); put(S, k, c, 80)
    return S
if __name__ == '__main__':
    J = json.load(open('art/ui.json', encoding='utf8')); J['S'].update(main(sys.argv[1:] or list(FULL))); [J['S'].pop(n + '_v', 0) for n in FULL]; json.dump(J, open('art/ui.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
