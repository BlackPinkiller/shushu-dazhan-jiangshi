"""塔顶的自己（玩家）拿轻武器、坐防空炮的帧：大檐帽、披军大衣，出 art/u_me.webp。
python me.py            全画一遍再拼
python me.py 名字开头,…   只重画这几样再拼，比如 y.c96
重机枪那类用 camp.py 的 x.bos1，枪和架子分开画，不在这儿"""
import sys; from multiprocessing import Pool
import bake, camp, combat; from combat import T, STD, BIG
def jobs():
    seen = set(); J = []
    for n, w, left, box, q, hat in combat.jobs():
        if w != 'x' or n[:4] in ('x.ld', 'x.mo') or n[:6] in ('x.duck', 'x.stan'): continue
        id = next((i for i in sorted(T, key=len, reverse=True) if n[2:].startswith(i)), None)
        if not id or T[id][1] in ('hmg', 'mortar', 'clip', 'gun') or n in seen: continue
        seen.add(n); J.append(('y' + n[1:], 'x', left, (min(box[0], -112), min(box[1], -160), max(box[2], 130), max(box[3], 14)), q, 'officer'))
    return J
def frame(j):
    n, w, left, box, q, hat = j; p = dict(combat.pose(q)); p.update(hat=hat, front=[*p.get('front', []), camp.coat_front], behind=[*([] if q[0] == 'snipe' or q[0] == 'low' and T[q[1]][1] == 'snipe' else [camp.coat_back]), *p.get('behind', [])]); camp.CAST['x'] = dict(camp.CAST['x'], gear=('strap',)); camp.WEAR[0] = camp.greatcoat
    cv = camp.Canvas(box, bake.Q * bake.UP, 2, 8); camp.paint(cv, w, p, left); bake.save(n, w, cv, box); return n
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8'); J = jobs(); pre = sys.argv[1].split(',') if len(sys.argv) > 1 else ['']
    D = [j for j in J if any(j[0].startswith(q) for q in pre) or not (bake.OUT / (j[0] + '.npz')).exists()] if 'nopack' not in sys.argv else [j for j in J if any(j[0].startswith(q) for q in pre)]
    with Pool(12) as P: print(sum(1 for _ in P.imap_unordered(frame, D, chunksize=2)), '格 /', len(J), flush=True)
    if 'nopack' not in sys.argv: bake.sheet('u_me', J)
