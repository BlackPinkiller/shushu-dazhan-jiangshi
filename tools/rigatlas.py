"""拼运行用的骨骼图集。原画的四块数据全用不透明 RGB 存，手机减半也不会丢毛色。"""
import json, pathlib
import numpy as np
from PIL import Image

ART = pathlib.Path(__file__).resolve().parents[1] / 'art'
PAD = 4


def layout(layers, width):
    # 高的先排。四像素对齐，缩两级后仍有一圈隔离。
    rows, boxes, height = [], {}, 0
    for name, l in sorted(layers.items(), key=lambda item: -item[1]['h']):
        w, h = [(l[k] + 3) // 4 * 4 + 2 * PAD for k in ('w', 'h')]
        if w > width:
            return 1 << 24, {}
        row = next((r for r in rows if r[0] + w <= width), None)
        if row is None:
            row = [0, height]
            rows.append(row)
            height += h
        boxes[name] = dict(x=row[0] + PAD, y=row[1] + PAD, w=l['w'], h=l['h'])
        row[0] += w
    return height, boxes


def main():
    root = ART / 'rig'
    r = json.loads((root / 'rig.json').read_text('utf8'))
    layers = r['layers']
    sizes = [(w, *layout(layers, w)) for w in range(512, 2049, 32)]
    W, H, boxes = min(sizes, key=lambda p: (max(p[:2]) > 2048, max(p[:2]) > 1024, p[0]*p[1]))
    if max(W, H) > 2048:
        raise ValueError('骨骼图集超过 4096，需拆页')
    atlas = np.zeros((2 * H, 2 * W, 3), np.uint8)
    for name, box in boxes.items():
        l = layers[name]
        x, y, w, h = box.values()
        with Image.open(root / l.pop('file')) as im:
            assert im.size == (w, 4 * h), name
            c, weights, mask, normal = np.split(np.asarray(im.convert('RGB')), 4)
        l.pop('bytes', None)
        # 先预乘再过滤。遮罩里依次是覆盖、花纹、法线横分量，第四面存纵分量。
        a = mask[:, :, :1].astype(np.uint16)
        premul = lambda p: ((p * a + 127) // 255).astype(np.uint8)
        for u, v, p in [(0, 0, premul(c)), (W, 0, premul(weights)),
                        (0, H, np.dstack((a, premul(mask[:, :, 1:])))),
                        (W, H, premul(normal[:, :, :1]))]:
            atlas[y+v-PAD:y+v+h+PAD, x+u-PAD:x+u+w+PAD, :p.shape[2]] = np.pad(
                p, ((PAD, PAD), (PAD, PAD), (0, 0)), mode='edge')
    r['atlas'] = dict(w=W, h=H, boxes=boxes)
    path = ART / 'rig.webp'
    # 编码时本地游戏还能读旧图。回读通过再换掉。
    tmp = path.with_suffix('.webp.tmp')
    Image.fromarray(atlas).save(tmp, format='WEBP', lossless=True, quality=100, method=6)
    with Image.open(tmp) as im:
        assert np.array_equal(atlas, np.asarray(im.convert('RGB')))
    tmp.replace(path)
    meta = ART / 'rig.json.tmp'
    meta.write_text(json.dumps(r, ensure_ascii=False, separators=(',', ':')), 'utf8')
    meta.replace(ART / 'rig.json')
    print(f'骨骼 {len(boxes)} 层，{W*2} x {H*2}，{path.stat().st_size} 字节')


if __name__ == '__main__':
    main()
