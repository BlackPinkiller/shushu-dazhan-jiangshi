"""给在线版记一份清单 art/files.json：每张图多大、内容的指纹。src/assets.js 照它接着下、照它认哪些图没变。pack.py 每次都会重做。"""
import hashlib, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
# 图放在哪几个夹子里：scene 是河湾的，后三个是别的据点各自的一整套景
DIRS = ('art', 'art/scene', 'art/ui', 'art/font', 'art/mill', 'art/port', 'art/dam')
def table():
    o = {}
    for d in DIRS:
        for p in sorted((R / d).glob('*')):
            if p.suffix not in ('.webp', '.json', '.woff2') or p.name == 'files.json': continue
            b = p.read_bytes() if p.suffix != '.json' else p.read_bytes().replace(b'\r\n', b'\n')
            o[p.relative_to(R).as_posix()] = [len(b), hashlib.sha256(b).hexdigest()[:12]]
    return o
def main():
    t = table(); (R / 'art/files.json').write_text('{' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in t.items()) + '}\n', 'utf8', newline='\n'); return t
if __name__ == '__main__': print(len(main()), '份')
