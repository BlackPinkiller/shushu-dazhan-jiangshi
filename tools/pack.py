"""打成一个能双击打开的 html：python tools/pack.py。代码走 importmap + data:，图也塞进去，不依赖任何外面的东西。"""
import base64, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; b = lambda d: base64.b64encode(d).decode()
mods = {}
for f in sorted((R / 'src').glob('*.js')):
    s = f.read_text('utf8'); s = re.sub(r"from '\./(\w+)\.js'", r"from 'sd/\1'", s); mods['sd/' + f.stem] = 'data:text/javascript;base64,' + b(s.encode())
T = {'.json': 'application/json', '.webp': 'image/webp'}
NO = {'icons', 'food'}  # 只给 tools/plan/gameart.py 当底图，游戏里不用
art = {p.relative_to(R).as_posix(): f'data:{T[p.suffix]};base64,' + b(p.read_bytes()) for d in ('art', 'art/scene', 'art/ui') for p in sorted((R / d).glob('*')) if p.is_file() and p.suffix in T and p.stem not in NO}
import json; h = (R / 'index.html').read_text('utf8'); tag = '<script type="module" src="src/main.js"></script>'; assert tag in h; css = '<link rel="stylesheet" href="src/ui.css">'; assert css in h; h = h.replace(css, '<style>' + (R / 'src/ui.css').read_text('utf8') + '</style>')
h = h.replace(tag, f'<script type="importmap">{json.dumps({"imports": mods})}</script>\n<script>window.__PACK={json.dumps(art)}</script>\n<script type="module">import "sd/main";</script>')
o = R / '鼠鼠大战僵尸.html'; o.write_text(h, 'utf8'); print(o.name, round(o.stat().st_size / 1e6, 2), 'MB')
