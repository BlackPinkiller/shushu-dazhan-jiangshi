"""打成一个能双击打开的 html：python tools/pack.py。不依赖任何外面的东西。
图按字节原样塞进 <script type="text/plain">，网页声明成单字节编码（windows-1252，256 个字节一个对一个字），不用转 base64，省下三分之一。
只有几个字节要躲开：0、回车（网页会改掉它们）和 =，写成 = 加上这个字节加 64。代码和小文件先用 gzip 压。
index.html 里的 UNPACK 是对应的拆法；每塞一段就报一次读到哪了，加载画面跟着走。"""
import base64, gzip, json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent; sys.stdout.reconfigure(encoding='utf8'); sys.path.insert(0, str(R / 'tools'))
ESC = {0: b'=@', 13: b'=M', 61: b'=}'}
def raw(b):
    b = b.replace(b'=', ESC[61]); return re.sub(rb'<(?=[/!])', b'=|', b.replace(b'\0', ESC[0]).replace(b'\r', ESC[13]))        # </ 和 <! 会让网页以为到头了
def unraw(s): return re.sub(rb'=(.)', lambda m: bytes([(m[1][0] - 64) & 255]), s, flags=re.S)
uni = lambda s: ''.join(c if ord(c) < 128 else f'\\{ord(c):x} ' for c in s)                       # 样式里的中文
ent = lambda s: ''.join(c if ord(c) < 128 else f'&#{ord(c)};' for c in s)                         # 网页里的中文
def main():
    import shrink, files, fonts, rigatlas
    rigatlas.main(); shrink.main(); fonts.main(); files.main()
    css = re.sub(r'/\*.*?\*/', '', ''.join((R / 'src' / f).read_text('utf8') for f in ('ui.css', 'small.css')), flags=re.S)
    src = R / 'src'; name = lambda p: p.resolve().relative_to(src).with_suffix('').as_posix()        # 骨架的动作分在 src/rig-actions/ 里，按路径起名
    mods = {name(f): re.sub(r"from '(\.\.?/[\w/-]+\.js)'", lambda m: f"from 'sd/{name(f.parent / m[1])}'", f.read_text('utf8')) + f'\n//# sourceURL={f.name}' for f in sorted([*src.glob('*.js'), *src.glob('rig-actions/*.js'), *src.glob('arms/*.js')])}
    assert not (bad := [k for k, t in mods.items() if re.search(r"(from|import\()\s*['\"]\.", t)]), bad
    NO = {'icons', 'food', 'files', 'boot_cut', 'boot_din'}  # 前两张只给 tools/plan/gameart.py 当底图，files 是在线版的清单，单文件版都不用
    fs = [p for d in files.DIRS for p in sorted((R / d).glob('*')) if p.suffix in ('.json', '.webp', '.woff2') and p.stem not in NO]
    big = [p for p in fs if p.suffix != '.json']; js = {p.relative_to(R).as_posix(): p.read_text('utf8') for p in fs if p.suffix == '.json'}
    parts = [('code', gzip.compress(json.dumps(dict(mods=mods, json=js), ensure_ascii=False).encode(), 9, mtime=0))] + [(p.relative_to(R).as_posix(), p.read_bytes()) for p in big]
    h = (R / 'index.html').read_text('utf8'); tag = '<script type="module" src="src/main.js"></script>'; link = '<link rel="stylesheet" href="src/ui.css"><link rel="stylesheet" href="src/small.css">'; assert tag in h and link in h and '<meta charset="utf-8">' in h
    h = re.sub(r'art/(?:ui|font)/\w+\.(webp|woff2)', lambda m: f'data:{"image" if m[1] == "webp" else "font"}/{m[1]};base64,' + base64.b64encode((R / m[0]).read_bytes()).decode(), h)        # 加载画面自己的图和字要最先有
    h = h.replace('<meta charset="utf-8">', '<meta charset="windows-1252">').replace(link, '<style>' + uni(css) + '</style>'); a, b = h.split(tag)
    a, b = (re.sub(r'(<script[^>]*>)(.*?)(</script>)|([^<]+)|(<[^>]*>)', lambda m: m[1] + re.sub(r'[^\x00-\x7f]', lambda c: f'\\u{ord(c[0]):04x}', m[2]) + m[3] if m[1] else ent(m[0]), s, flags=re.S) for s in (a, b))
    o, n, tot, last = [a.encode('ascii')], 0, sum(len(d) for _, d in parts), 0
    for u, d in parts:
        e = raw(d); assert unraw(e) == d and not {0, 13} & set(e); o.append(b'<script type="text/plain" data-u="%s">%s</script>' % (u.encode(), e)); n += len(d)
        if n - last > 1.5e6 or n == tot: o.append(b'<script>LD.read(%.3f)</script>' % (n / tot)); last = n
    o.append(b'<script>UNPACK()</script>' + b.encode('ascii')); f = R / '鼠鼠大战僵尸.html'; f.write_bytes(b''.join(o)); print(f.name, round(f.stat().st_size / 1e6, 2), 'MB，图', len(big), '张')
if __name__ == '__main__': main()
