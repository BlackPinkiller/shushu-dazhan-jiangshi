"""四张铺满屏幕的界面底图（工作台、枪墙、图板、地图桌）切进 art/ui/，大小记进 art/ui.json。项目目录里：python tools/plan/bgs.py
渲的时候四边都多铺了一截（tools/scene/ui.py 的 EX），窗口比 16:9 宽或高就露出真的木板，没有接缝。
名字.webp 是 3200×900，中间 1600 是原来那块；名字_v.webp 是上、下各 300 高，叠成一张，外沿化进底色。"""
import json, os, numpy as np; from PIL import Image
BG = dict(bench='ui_bench', rack='ui_rack', mapt='ui_mapt', draftb='uk_draftb'); O = 'art/ui'; BASE = np.array([10, 14, 21])
def main():
    S = {}
    for n, r in BG.items():
        a = np.clip(np.load(f'art/raw/{r}.npy')[..., :3].astype(np.float32), 0, 1) * 255; k = np.clip(np.arange(300) / 130, 0, 1)[:, None, None]; k = k * k * (3 - 2 * k)
        v = np.concatenate([BASE + (a[:300, 800:2400] - BASE) * k, BASE + (a[1200:, 800:2400] - BASE) * k[::-1]])
        for m, q in ((n, a[300:1200]), (n + '_v', v)): im = Image.fromarray((q + .5).astype(np.uint8)); im.save(f'{O}/{m}.webp', quality=78, method=6); S[m] = [im.width, im.height]
    return S
if __name__ == '__main__':
    J = json.load(open('art/ui.json', encoding='utf8')); J['S'].update(main()); json.dump(J, open('art/ui.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
