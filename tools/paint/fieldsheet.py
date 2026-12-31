"""探索地图和日志用的小画拼成一张：python tools/paint/fieldsheet.py [重画哪几样，逗号隔开]
画法在 fieldcamp.py（帐篷、火堆、行李签、布章、行动图标）、fieldplaces.py（地方小画）和 fieldlost.py（失踪的鼠鼠、线索）。出 art/ui/fsheet.webp，哪张在哪儿写进 art/ui.json 的 F"""
import os, sys, json, glob
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, '..', '..', 'art'); RAW = os.path.join(A, 'raw', 'field'); sys.path.insert(0, H)
import fieldcamp, fieldplaces, fieldlost
# 画的时候一像素当四个用，收到界面上够用的大小（她那块屏一像素当一点六个）
K = {'s_': .75, 'tent': .5, 'fire': .5, 'k_': .5, 'r_': .5, 'rope': .5, 'tag': .5, 'patch': .5, 'u_': .5, 'swash': 1, 'bell': .5, 'foe': .6, 'dead': .6, 'stake': .5, 'c_': .6, 'seek': .6, 'loop': .6, 'ask': .6, 'tick': .6}
LOST = ('c_', 'seek', 'loop', 'ask', 'tick')
def main(only=None):
    W = (only or '').split(','); P = [q[2:] for q in W if q.startswith('s_')]; Q = [q for q in W if q.startswith(LOST)]; C = [q for q in W if q and not q.startswith(('s_',) + LOST)]
    if not os.path.isdir(RAW): P = C = Q = ['']
    if C: fieldcamp.main(RAW, ','.join(C))
    if P: fieldplaces.main(RAW, ','.join(P))
    if Q: fieldlost.main(RAW, ','.join(Q))
    I = {}
    for f in sorted(glob.glob(RAW + '/q_*.webp')):
        n = os.path.basename(f)[2:-5]; k = next(v for p, v in K.items() if n.startswith(p)); q = Image.open(f).convert('RGBA'); w, h = round(q.width * k), round(q.height * k)
        I[n] = q.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    W, x, y, row, F = 1400, 0, 0, 0, {}
    for n, q in sorted(I.items(), key=lambda t: (-t[1].height, t[0])):
        if x + q.width > W: x, y, row = 0, y + row + 3, 0
        F[n] = [x, y, q.width, q.height]; x += q.width + 3; row = max(row, q.height)
    m = Image.new('RGBA', (W, y + row))
    for n, q in I.items(): m.paste(q, F[n][:2])
    m.save(A + '/ui/fsheet.webp', quality=86, method=6, alpha_quality=92)
    J = json.load(open(A + '/ui.json', encoding='utf8')); J['S']['fsheet'] = [m.width, m.height]; J['F'] = F
    json.dump(J, open(A + '/ui.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':')); print(len(I), '张', m.size, os.path.getsize(A + '/ui/fsheet.webp') >> 10, 'KB')
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else None)
