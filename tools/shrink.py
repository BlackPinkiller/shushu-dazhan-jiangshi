"""把 art/ 里图的透明通道无损重压一遍，颜色那部分一个字节不动：python tools/shrink.py。改过的图才重压，压完逐点比过才换。打包时会自己跑。"""
import hashlib, io, json, pathlib, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent; LOG = R / 'tools/.shrunk.json'
sha = lambda b: hashlib.sha1(b).hexdigest()[:16]
def chunks(b):
    i, o = 12, []
    while i < len(b): n = int.from_bytes(b[i + 4:i + 8], 'little'); o.append((b[i:i + 4], b[i + 8:i + 8 + n])); i += 8 + n + (n & 1)
    return o
def join(C): s = b''.join(k + len(d).to_bytes(4, 'little') + d + b'\0' * (len(d) & 1) for k, d in C); return b'RIFF' + (len(s) + 4).to_bytes(4, 'little') + b'WEBP' + s
px = lambda b: np.asarray(Image.open(io.BytesIO(b)).convert('RGBA'))
def one(p):
    b = pathlib.Path(p).read_bytes(); C = chunks(b); d = dict(C)
    if b'ALPH' not in d or (d[b'ALPH'][0] & 3) != 1: return p, len(b), len(b), sha(b)
    A = px(b); g = np.zeros(A.shape[:2] + (3,), np.uint8); g[..., 1] = A[..., 3]; o = io.BytesIO(); Image.fromarray(g).save(o, 'webp', lossless=True, quality=100, method=6, exact=True)
    a = bytes([d[b'ALPH'][0] & 0x30 | 1]) + dict(chunks(o.getvalue()))[b'VP8L'][5:]        # 透明通道就是一张只有绿色的无损图，去掉五个字节的头
    n = join([(k, a if k == b'ALPH' else v) for k, v in C])
    if len(n) < len(b) and (px(n) == A).all(): pathlib.Path(p).write_bytes(n); return p, len(b), len(n), sha(n)
    return p, len(b), len(b), sha(b)
def main():
    done = json.loads(LOG.read_text()) if LOG.exists() else {}; key = lambda p: pathlib.Path(p).relative_to(R).as_posix()
    L = sorted((p for d in ('art', 'art/scene', 'art/ui') for p in (R / d).glob('*.webp')), key=lambda p: -p.stat().st_size); L = [str(p) for p in L if done.get(key(p)) != sha(p.read_bytes())]
    if not L: return
    with ProcessPoolExecutor(10) as ex:
        a = b = 0
        for p, x, y, h in ex.map(one, L): a += x; b += y; done[key(p)] = h
    LOG.write_text(json.dumps(dict(sorted(done.items())), indent=0)); print(f'透明通道重压 {len(L)} 张：{a / 1e6:.1f} → {b / 1e6:.1f} MB')
if __name__ == '__main__': sys.stdout.reconfigure(encoding='utf8'); main()
