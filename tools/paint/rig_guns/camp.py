"""在根目录运行 python -B tools/paint/rig_guns/camp.py。只更新本组图层。"""
import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'tools/paint'))
os.environ['RIG_PAINT'] = '1'
os.environ['OPENBLAS_NUM_THREADS'] = '1'
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import rig
import arms
import bigrat
import camp as old
from brush import spline
from arms import rect, G

folder = ROOT / 'art/rig'
manifest = folder / 'rig.json'
out = ROOT / 'rig-out'
stage = out / 'E-stage'


def clothes():
    # 取原骨架的肩带坐标、毛场和头部基准，不写回任何主体贴图。
    cv = rig.canvas()
    def clear(name):
        cv.rgb.fill(0)
        cv.a.fill(0)
        cv.norm = None
    cv.split_rig = clear
    pose = dict(rig.combat.rifle('gew98', 0), hr=0, hat=1)
    v = bigrat.paint(cv, 'x', pose)
    bigrat.STRAP[:] = [v['lit'], v['fl']]
    for name in ('apron', 'bib', 'labcoat', 'pinny', 'sling'):
        getattr(old, name)(cv, v['at'], v['mb'], 23)
        rig.save(cv, 'E_' + name, group='camp')
    for name in ('cook', 'doc', 'nurse', 'band', 'straw'):
        old.helmet(cv, v['HM'], 0, bigrat.CAST['x']['head'], name)
        rig.save(cv, 'hatE_' + name, group='camp')


def extras(g, save):
    for name in ('axe', 'hammer', 'hoe', 'wcan', 'ladle', 'bowl', 'clip', 'book', 'guitar', 'urn'):
        getattr(old, name)(g)
        save(name)
    old.hoe(g, 82, -1)
    save('hoeBack')
    old.bowl(g, 0)
    save('empty')
    old.fan(g, 3)
    save('fan')
    old.sheet_(g, 0)
    save('sheet')
    g.rod([(-9, 0), (46, 0)], 1., old.PINE, wear=.4)
    save('pointer')
    g.plate([(-5, -3), (4, -4), (6, 2), (1, 6), (-5, 4)], old.LINEN, bev=.8, round=1.6, puff=.4, wear=.2, seed=8)
    save('rag')
    bigrat.skin(g.cv, [spline([(-5, 1), (-3.4, -3.6), (.6, -5), (4.6, -3), (5, 1.4), (2, 4.4), (-2.6, 4)], 8, True)],
                1.05, .12, np.array([.93, .86, .66]), .3, .5)
    save('bit')
    # 单独的书页绕书脊转动，正反面都留淡墨迹。
    g.plate([(0, -4.8), (11.6, -8.6), (11.6, 6), (0, 8.6)], old.PAPER, bev=.4, round=.3, wear=0)
    for y in (-2, 1, 4):
        g.line([(2, y), (10, y-2.3)], (.34, .33, .33), .45, .66)
    save('page')
    g.plate(rect(-3.5, -12, 3.5, 0), old.PAPER, bev=.4, round=.8, wear=0)
    g.disc(0, -6, 1.7, 2, mat=((.45, .08, .07), .02, 4, (.4, .4, .4), 0, 0), bev=.3)
    save('card')
    g.rod([(-8, 0), (3, 0)], .85, 'walnut')
    g.plate([(3, -.88), (6, 0), (3, .88)], 'brass', bev=.25)
    save('pen')
    g.rod([(0, 0), (0, 10)], .7, 'steel')
    g.rod([(-2, 0), (2, 0)], .8, 'steel')
    save('nail')
    # 行军锅只取锅体。炒菜时后沿、前壁分开，勺头可以没进锅里。
    g.plate([(-25, 0), (-19, -4), (0, -5.6), (19, -4), (25, 0), (20, 5), (-20, 5)], 'dark', bev=1, round=2)
    for x in (-16, -8, 2, 12):
        g.ball(x, -.6, 5, 2.5, mat=old.RICE, wear=0)
    save('soup')
    g.plate([(-27, 2), (27, 2), (26, 18), (21, 25), (-21, 25), (-26, 18)], 'olive', bev=1.6, round=3, puff=.42, rust=.05, wear=1.1, seed=12)
    g.plate(rect(-28.6, 0, 28.6, 3.5), 'steel', bev=1., round=1.2, wear=.8)
    for q in (-1, 1):
        g.rod([(q*27, 6), (q*33, 6), (q*33, 13), (q*27, 13)], 1.1, 'dark')
    save('pot')
    g.plate([(-21, -3), (21, -3), (18, 1), (-18, 1)], 'steel', round=1., bev=.9)
    g.rod([(-20, -3), (20, -3)], .85, old.ENAMEL)
    for x in (-12, -7, -2):
        g.cyl(x, x+3, 2.1, mat=old.LINEN, y=-5.5)
    g.plate(rect(5, -15, 13, -3.5), old.ENAMEL, round=1.5, bev=1.1)
    g.plate(rect(6, -17, 12, -14), 'olive', round=.6, bev=.7)
    old.plus(g, 9, -9, 2.4)
    save('tray')
    g.ball(0, 0, 4.4, 4., mat=old.LINEN, wear=0, seed=5)
    g.disc(0, 0, 1.5, mat=((.70, .68, .62), .02, 4, (.8, .8, .7), 0, 0), bev=.3, wear=0)
    g.line([(-3.4, 1), (-2, -2), (1, -3)], (.53, .51, .46), .43, .7)
    save('roll')
    g.plate(rect(0, -1.7, 12, 1.7), old.LINEN, bev=.45, round=.45, wear=0)
    save('strip')
    g.plate([(-15, -6), (9, -7), (12, 1), (6, 7), (-12, 6)], old.LINEN, bev=1., round=3., puff=.4, wear=.2, seed=9)
    save('slingPouch')
    g.plate([(-11, -4), (-6, -8), (6, -8), (11, -4), (10, 7), (6, 10), (-9, 9)], old.KHAKI, bev=1.2, round=2, puff=.45)
    g.rod([(-8, -6), (0, -4.5), (8, -6)], 1.15, old.LEATHER)
    for x in (-5, -.7, 4):
        g.ball(x, -6.7, 1.4, 1.05, mat=old.STRAW)
    save('sack')
    g.ball(0, 0, 1.18, .78, mat=old.STRAW, wear=0)
    save('seed')
    g.line([(0, 0), (.8, 3), (.9, 6)], (.67, .82, .94), .85, .86)
    save('water')
    g.cyl(-55, 36, 7.6, 7., mat='walnut', wear=1, seed=6)
    for y in (-5, -2, 2, 5):
        g.line([(-54, y), (-34, y-.8), (-2, y+.4), (36, y)], (.24, .14, .07), .7, .7)
    for r, color in ((7, old.PINE), (4.8, 'walnut'), (4, old.PINE), (1.6, 'walnut')):
        g.disc(36, 0, r*.46, r, mat=color, bev=.5)
    for x in (-29, 20):
        g.rod([(x, -7.4), (x+1, 0), (x, 7.4)], 1.1, 'web')
    save('log')
    g.rod([(-4, 0), (64, 0)], 1.3, old.PINE)
    g.plate([(60, -3), (61, 3), (78, 10), (80, -10)], old.STRAW, round=1., bev=.7)
    for y in range(-8, 9, 2):
        g.rod([(63, y*.38), (78 + y%3, y)], .62, old.STRAW)
    g.rod([(64, -4), (64, 4)], 1.25, 'web')
    save('broom')
    g.plate([(-28, 0), (-20, -5), (-12, -3), (-4, -9), (5, -4), (14, -7), (29, 0), (13, 3), (-15, 3)], old.KHAKI, bev=1., round=2., puff=.46)
    for x in (-15, -5, 9):
        g.line([(x-4, 1), (x, -3), (x+5, 0)], (.72, .64, .49), 1., .86)
    save('blanket')


def paint():
    clothes()
    cv = rig.canvas((-62, -42, 96, 48))
    extras(G(cv, (0, 0)), lambda name: rig.save(cv, 'E_' + name, group='camp'))
    data = json.loads(manifest.read_text(encoding='utf8'))
    assert data['q'] == rig.Q
    data['layers'].update(rig.layers)
    manifest.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf8')


def prepare():
    stage.mkdir(exist_ok=True)
    assert stage.resolve() == out.resolve() / 'E-stage'
    data = json.loads(manifest.read_text(encoding='utf8'))
    for name, layer in data['layers'].items():
        im = Image.open(folder / layer['file']).convert('RGBA')
        (stage / name).write_bytes(im.tobytes())
    for atlas in ('camp', 'rats', 'units'):
        entries = json.loads((ROOT / ('art/' + atlas + '.json')).read_text())['f']
        for suffix in ('', '_w'):
            im = Image.open(ROOT / ('art/' + atlas + suffix + '.webp')).convert('RGBA')
            for key, (x, y, w, h, *_) in entries.items():
                if key.startswith(('x.', 'dd.', 'ny.')):
                    tile = im.crop((x, y, x+w, y+h))
                    (stage / (key + suffix)).write_bytes(tile.tobytes())


def clean():
    if not stage.exists():
        return
    assert stage.resolve() == out.resolve() / 'E-stage'
    names = set(json.loads(manifest.read_text(encoding='utf8'))['layers'])
    names.add('E-pages.json')
    for atlas in ('camp', 'rats', 'units'):
        entries = json.loads((ROOT / ('art/' + atlas + '.json')).read_text())['f']
        names.update(k + s for k in entries if k.startswith(('x.', 'dd.', 'ny.')) for s in ('', '_w'))
    for file in stage.iterdir():
        if file.name in names and file.is_file() and not file.is_symlink():
            file.unlink()
    if not any(stage.iterdir()):
        stage.rmdir()


def sheets():
    assert stage.resolve() == out.resolve() / 'E-stage'
    font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 21)
    labels = json.loads((stage / 'E-pages.json').read_text(encoding='utf8'))
    for ch in set(''.join(row[1] for row in labels) + '原大旧图骨架'):
        if not ch.isspace():
            assert font.getmask(ch).getbbox() and bytes(font.getmask(ch)) != bytes(font.getmask('\uffff')), ch
    for name, title, n, w, h in labels:
        assert name.startswith('E_') and Path(name).name == name
        sheet = Image.new('RGB', (w*3*(n+12)+10, h*4+74), '#242c35')
        draw = ImageDraw.Draw(sheet)
        with (stage / name).open('rb') as stream:
            for z in (3, 1):
                y = 0 if z == 3 else 37+h*3
                for i in range(n+12):
                    x = i*w*z+(10 if i >= n else 0)
                    label = (title+'    旧图  ' if i == 0 else '骨架  ' if i == n else '')
                    label += str(i) if i < n else str(i-n)+'/12'
                    if z == 1 and not i:
                        label = '原大'
                    draw.text((x+8, y+3), label, font=font, fill='#ebd9bc' if i < n else '#d5e7e8')
                    tile = Image.frombytes('RGBA', (w*z, h*z), stream.read(w*h*z*z*4))
                    sheet.paste(tile, (x, y+37))
        sheet.save(out / (name+'.png'), compress_level=3)
        (stage / name).unlink()
    clean()


if __name__ == '__main__':
    dict(prepare=prepare, sheets=sheets, paint=paint, clean=clean)[sys.argv[1] if len(sys.argv) > 1 else 'paint']()
