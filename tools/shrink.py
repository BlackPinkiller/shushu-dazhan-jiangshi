"""新画的、改过的图压到刚好看不出差别：python tools/shrink.py。打包时自己跑，压过的记着指纹，绝不压第二遍。
线是放大两倍半并排看定的（12-30）：叠在黑、灰、白上，整张 41 dB、最差的 32×32 小块 34 dB，提亮 2.5 倍再看小块 28 dB；透明度最多差 4，烟火这类软的差 2，全透明、全不透明的点不动。
影子图（_s _ns _ps）红是太阳、绿是角落，游戏里按天气各乘各的，两样分开量，别合成一张。法线、毛色、遮罩、灯光（_n _w _t _m _e）不压。"""
import hashlib, io, json, pathlib, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import files
R = pathlib.Path(__file__).resolve().parent.parent; LOG = R / 'tools/.shrunk.json'; SOFT = {'blast', 'flame', 'sky'}
sha = lambda b: hashlib.sha1(b).hexdigest()[:16]
def chunks(b):
    i, o = 12, []
    while i < len(b): n = int.from_bytes(b[i + 4:i + 8], 'little'); o.append((b[i:i + 4], b[i + 8:i + 8 + n])); i += 8 + n + (n & 1)
    return o
def join(C): s = b''.join(k + len(d).to_bytes(4, 'little') + d + b'\0' * (len(d) & 1) for k, d in C); return b'RIFF' + (len(s) + 4).to_bytes(4, 'little') + b'WEBP' + s
px = lambda b: np.asarray(Image.open(io.BytesIO(b)).convert('RGBA'))
db = lambda e: 10 * np.log10(65025 / max(float(e), 1e-6))
def enc(rgb, q): o = io.BytesIO(); Image.fromarray(rgb).save(o, 'webp', quality=q, method=6); return o.getvalue()
def fits(X, Y):        # 两张合成好的画面，差得看不看得出来
    def worst(D): h, w = D.shape[0] // 32, D.shape[1] // 32; return D[:h * 32, :w * 32].reshape(h, 32, w, 32).mean((1, 3)).max() if h and w else D.mean()
    D = ((X - Y) ** 2).reshape(*X.shape[:2], -1).mean(2)
    if db(D.mean()) < 41 or db(worst(D)) < 34: return False
    up = lambda Z: np.minimum(Z * 2.5, 255); return db(worst(((up(X) - up(Y)) ** 2).reshape(*X.shape[:2], -1).mean(2))) >= 28
def views(A, shade):
    A = A.astype(np.float32)
    if shade: return [200 * (1 - a * (1 - A[..., 0] / 255)) * (1 - b * (1 - A[..., 1] / 255)) for a, b in ((.62, 0), (0, .62), (.62, .62), (.28, .42))]
    return [A[..., :3] * A[..., 3:] / 255 + g * (1 - A[..., 3:] / 255) for g in (0, 40, 255)]
def one(p):
    p = pathlib.Path(p); b = p.read_bytes(); C = chunks(b); d = dict(C); s = p.stem; shade = bool(re.search(r'_[np]?s$', s)) and p.parent.name in ('scene', 'mill', 'port', 'dam')
    if b'VP8 ' not in d or not shade and s != 'land_w' and re.search(r'_[nwtme]$', s): return str(p), len(b), b
    A = px(b); al = A[..., 3]; rgb = A[..., :3].copy(); N = {}
    if shade: rgb[..., 2] = (A[..., 0].astype(int) + A[..., 1]) // 2        # 蓝的没用上，填成中间值，颜色那两层就省了
    if b'ALPH' in d:        # 透明通道就是一张只有绿色的无损图，去掉五个字节的头
        k = 5 if s in SOFT else 9; t = np.arange(256); lut = np.where((t < k) | (t > 255 - k), t, (t + k // 2) // k * k).astype(np.uint8); al = lut[al]; g = np.zeros((*al.shape, 3), np.uint8); g[..., 1] = al
        o = io.BytesIO(); Image.fromarray(g).save(o, 'webp', lossless=True, quality=100, method=6, exact=True); N[b'ALPH'] = b'\1' + dict(chunks(o.getvalue()))[b'VP8L'][5:]
    V, lo, hi = views(A, shade), 20, 95
    while lo <= hi:
        q = (lo + hi) // 2; e = enc(rgb, q); B = np.dstack([px(e)[..., :3], al])
        if all(fits(x, y) for x, y in zip(V, views(B, shade))): N[b'VP8 '] = dict(chunks(e))[b'VP8 ']; hi = q - 1
        else: lo = q + 1
    n = join([(k, N[k] if k in N and len(N[k]) < len(v) else v) for k, v in C])
    return str(p), len(b), n if len(n) < len(b) and all(fits(x, y) for x, y in zip(V, views(px(n), shade))) else b
def main():
    done = set(json.loads(LOG.read_text())) if LOG.exists() else set(); L = [p for d in files.DIRS for p in (R / d).glob('*.webp') if p.stem not in ('icons', 'food', 'rig')]
    L = sorted((p for p in L if sha(p.read_bytes()) not in done), key=lambda p: -p.stat().st_size)
    if not L: return
    a = b = 0
    with ProcessPoolExecutor(8) as ex:
        for p, x, n in ex.map(one, map(str, L)): a += x; b += len(n); done.add(sha(n)); pathlib.Path(p).write_bytes(n)
    LOG.write_text(json.dumps(sorted(done), indent=0) + '\n'); print(f'压了 {len(L)} 张图：{a / 1e6:.2f} → {b / 1e6:.2f} MB')
if __name__ == '__main__': sys.stdout.reconfigure(encoding='utf8'); main()
