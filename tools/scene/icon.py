"""界面上的建筑小图：从 art/life.webp 里把一样东西的几层叠起来，出 art/ui/s_名字.webp，尺寸记进 art/ui.json。python icon.py fire fire,fback,ftop"""
import sys, os, json; from PIL import Image
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art'); n, L = sys.argv[1], sys.argv[2].split(','); J = json.load(open(f'{H}/life.json')); A = Image.open(f'{H}/life.webp').convert('RGBA'); F = [J['f'][k] for k in L]
x0, y0, x1, y1 = -max(f[4] for f in F), -max(f[5] for f in F), max(f[2] - f[4] for f in F), max(f[3] - f[5] for f in F); im = Image.new('RGBA', (round(x1 - x0), round(y1 - y0)))
for f in F: im.alpha_composite(A.crop((f[0], f[1], f[0] + f[2], f[1] + f[3])), (round(-x0 - f[4]), round(-y0 - f[5])))
k = 1.2 * 1.3278 / J['q']; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); im.save(f'{H}/ui/s_{n}.webp', quality=90, alpha_quality=95, method=6); U = json.load(open(f'{H}/ui.json')); U['S']['s_' + n] = [im.width, im.height, round(-x0 * k, 1), round(-y0 * k, 1)]; json.dump(U, open(f'{H}/ui.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(n, U['S']['s_' + n])
