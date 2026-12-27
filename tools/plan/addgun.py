"""新添的枪补界面里的三张图（枪架上的 g_、蓝图 b_、工作台 big_），别的图不动：在项目目录跑 python -X utf8 tools/plan/addgun.py id…
先在 tools/paint 里画好、combat.py 的 NEW 里排好。尺寸和压缩跟 gameart.py 一样。"""
import sys, json, pathlib; sys.path.insert(0, 'tools/paint'); sys.path.insert(0, 'tools/plan'); import numpy as np; from PIL import Image
IDS = sys.argv[1:]; O = pathlib.Path('art/ui'); T = pathlib.Path('tools/.shots/guns'); L = Image.LANCZOS
def fit(im, k): p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; q = Image.fromarray(np.clip(p, 0, 255).astype(np.uint8), 'RGBA').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), L); r = np.asarray(q).astype(np.float32); r[..., :3] = np.clip(r[..., :3] / np.maximum(r[..., 3:] / 255, 1e-3), 0, 255); return Image.fromarray(r.astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    import guns; guns.OUT = T.resolve(); guns.OUT.mkdir(parents=True, exist_ok=True); J = json.load(open('art/ui.json', encoding='utf8')); S = J['S']; ref = S['big_m1'], S['g_m1']
    def save(im, n, q): im.save(O / f'{n}.webp', quality=q, method=6, alpha_quality=88); S[n] = [im.width, im.height]
    for n in IDS:
        print(guns.go((n, 9, 900)), guns.go((n, 6, 420))); im, bp, big = (Image.open(guns.OUT / f'{n}_{k}.png').convert('RGBA') for k in ('420', 'bp', '900'))
        save(fit(im, min(.8, 336 / im.width, 300 / im.height)), 'g_' + n, 84); k = min(1, 420 / bp.height); save(bp if k == 1 else fit(bp, k), 'b_' + n, 68); k = min(1, 560 / big.height); save(big if k == 1 else fit(big, k), 'big_' + n, 80); print(n, S['g_' + n], S['b_' + n], S['big_' + n], '对照加兰德', ref)
    json.dump(J, open('art/ui.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
