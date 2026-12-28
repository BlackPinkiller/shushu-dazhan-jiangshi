"""从营地原图读透明度，生成供放置、升级和旧档校正共用的水平轮廓。"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
STEP = 5
PXU = 1.3278
art = {}
for sheet in ('life', 'site', 'med'):
    path = ROOT / 'art' / sheet
    atlas = json.loads(path.with_suffix('.json').read_text())
    alpha = np.asarray(Image.open(path.with_suffix('.webp')))[:, :, 3]
    for name, (x, y, w, h, ox, oy) in atlas['f'].items():
        art[name] = (alpha[y:y+h, x:x+w], ox, oy, 1.2 * PXU / atlas['q'])


def contour(parts):
    rows = {}
    for name, scale, dx, dy in parts:
        a, ox, oy, q = art[name]
        y, x = np.where(a >= 80)
        x = np.floor(((x - ox) * q * scale + dx * PXU) / STEP).astype(int)
        y = np.floor(((y - oy) * q * scale - dy * PXU) / STEP).astype(int)
        for j in np.unique(y):
            rows.setdefault(int(j), set()).update(x[y == j].tolist())
    # 每行保留不连通的片段。窄缝合并，屋顶和附房之间仍然可以穿插。
    result = []
    for j, cells in sorted(rows.items()):
        last = None
        for i in sorted(cells):
            if last is None or i - last > 2:
                result.extend([j, i, i+1])
            else:
                result[-1] = i+1
            last = i
    return result


def generate():
    shapes = {}
    def add(name, levels, z, large):
        for i, sprite in enumerate(levels):
            parts = [(sprite, z, 0, 0)]
            if name == 'fire':
                parts += [('fback', z, 0, 0), ('ftop', z, 0, 0)]
            if name == 'depot':
                parts += [('depot', .56, x, y) for x, y in [(118,-34), (-126,-30), (10,-58)][:i]]
            key = name + str(i+1)
            shapes[key] = contour(parts)
            if large:
                a, _, _, q = art[sprite]
                k = min(1.3, max(.82, a.shape[1] * q * z / 440))
                frame = 'scL2' if i else 'scL1'
                rig = [(s, k, 0, 0) for s in ('grL', frame+'b', frame+'f')]
            else:
                rig = [('grM', .8, 0, 0)]
            shapes[key+'work'] = contour(rig)

    add('shop', ['bench', 'shop2', 'shop3'], 1, True)
    add('beds', ['beds', 'beds2', 'beds3', 'beds4'], 1, True)
    add('med', ['med0', 'med1', 'med2', 'med3'], .78, True)
    add('lab', ['lab1', 'lab2'], .82, False)
    add('depot', ['depot'] * 4, 1, True)
    for name in ('ammo', 'table'):
        add(name, [name], 1, True)
    for name in ('board', 'fire', 'radio', 'saw', 'smoke'):
        add(name, [name], .85, False)
    names = {}
    out = ['// tools/footprints.py 生成。每三个数是一段 [行号, 左端, 右端开区间]。', f'export const STEP = {STEP};']
    for key, shape in shapes.items():
        names.setdefault(tuple(shape), key)
        if names[tuple(shape)] == key:
            out.append(f'const {key} = ' + json.dumps(shape, separators=(',', ':')) + ';')
    out.append('export const SHAPE = {')
    for key, shape in shapes.items():
        alias = names[tuple(shape)]
        out.append('  ' + (key if alias == key else key + ': ' + alias) + ',')
    out.append('};')
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    (ROOT / 'src' / 'footprints.js').write_text(generate(), encoding='utf8', newline='\n')
