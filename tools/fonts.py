"""游戏里的字体：python tools/fonts.py。照游戏里真用到的字，从整份开源字体里裁出一小份放进 art/font/，pack.py 每次先看一眼，写了新字就重裁。
整份的放在 art/raw/fonts/in/（不进仓库），每款从哪来、什么授权写在 art/font/授权.txt。裁过的按 OFL 的要求改了名，叫 SD 什么。"""
import glob, pathlib, re, sys
from multiprocessing import Pool
R = pathlib.Path(__file__).resolve().parent.parent; IN, OUT = R / 'art/raw/fonts/in', R / 'art/font'
# 名字：原字体，粗细留哪一段。字面都摆在一样的高度上，换字体不会忽高忽低
F = {'cut': ('tiejili.ttf', None), 'din': ('dinvf.ttf', dict(wdth=850, wght=(500, 700))), 'say': ('marker.ttf', None), 'pen': ('wenkai-medium.ttf', None), 'draft': ('zhuque.ttf', None)}
BOOT = {'boot_cut': 'cut', 'boot_din': 'din'}        # 加载画面先要的几个字
def strip(t): return re.sub(r'(?m)(^|\s)//.*$', '', re.sub(r'/\*.*?\*/', '', t, flags=re.S))
def read(*g): return ''.join(strip(pathlib.Path(p).read_text('utf8')) for q in g for p in sorted(glob.glob(str(R / q))))
def used(): return {ord(c) for c in read('src/*.js', 'src/rig-actions/*.js', 'src/arms/*.js', 'src/*.css', 'index.html', 'art/*.json') if ord(c) > 126 and c.isprintable()} | set(range(32, 127))
def boot(): t = read('index.html') + ''.join(re.findall(r"LD\.(?:step|set|err|net\?\.)\([^;\n]*", read('src/main.js', 'src/assets.js'))); return {ord(c) for c in t if ord(c) > 126 and c.isprintable()} | set(range(32, 127))
def cut(job):
    from fontTools import subset; from fontTools.ttLib import TTFont; from fontTools.varLib import instancer
    n, k, U = job; src, ax = F[k]; f = TTFont(IN / src); o = subset.Options(); o.hinting = False; o.layout_features = ['kern', 'ccmp', 'locl', 'tnum']; o.name_IDs = [0, 1, 2, 4, 6, 13, 14]; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=U); s.subset(f)
    if ax: f = instancer.instantiateVariableFont(f, {**ax, 'wght': 600} if n in BOOT else ax)
    em = f['head'].unitsPerEm; a, d = round(em * .88), round(em * .12); f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = a, -d, 0; q = f['OS/2']; q.sTypoAscender, q.sTypoDescender, q.sTypoLineGap, q.usWinAscent, q.usWinDescent = a, -d, 0, a, d; q.fsSelection |= 128
    for r in f['name'].names:
        if r.nameID in (1, 4, 6): r.string = 'SD' + k.title()
    f.flavor = 'woff2'; f.save(OUT / f'{n}.woff2'); return n, (OUT / f'{n}.woff2').stat().st_size
def missing():
    from fontTools.ttLib import TTFont
    U, B, bad = used(), boot(), {}
    for n in [*F, *BOOT]:
        p = OUT / f'{n}.woff2'; have = set(TTFont(p).getBestCmap()) if p.exists() else set(); bad[n] = (B if n in BOOT else U) - have
    return bad
def main(force=False):
    han = lambda s: {c for c in s if 0x4e00 <= c <= 0x9fff}; todo = [n for n, m in missing().items() if force or han(m)]
    if not todo: return print('字体不用重裁')
    if not all((IN / v[0]).exists() for v in F.values()): return print('有新字，但整份字体不在 art/raw/fonts/in/，这几个字会用系统字体：', ''.join(sorted({chr(c) for m in missing().values() for c in han(m)})))
    OUT.mkdir(exist_ok=True); U, B = sorted(used()), sorted(boot())
    with Pool(min(5, len(todo))) as p:
        for n, z in p.imap_unordered(cut, [(n, BOOT.get(n, n), B if n in BOOT else U) for n in todo]): print('字体', n, z >> 10, 'KB')
    for n, m in missing().items():
        if han(m): print(n, '原字体里没有：', ''.join(chr(c) for c in sorted(han(m))))
if __name__ == '__main__': sys.stdout.reconfigure(encoding='utf8'); main('all' in sys.argv)
