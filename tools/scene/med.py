"""医务室四级：医务室、营救护所、野战医院、流动外科医院。一级一张小图，叠在后院那片空草地上（src/yard.js 的 MEDAT）。
T=1 sh run.sh med.py [0,2] 出小样；成品不写 T。渲完 python compile.py med 切成 art/med.webp、med.json。
原点是帐篷前头正中的地面。标志用墨绿底白十字，跟军用急救包上的一样"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tents import *
TEST = float(os.environ.get('T', 0)); K = TEST or 2.4; BOX = (-216, -72, 268, 200); LV = [int(v) for v in sys.argv[sys.argv.index('--') + 1].split(',')] if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 1 else [0, 1, 2, 3]
def lv0(G): patch(G, (6, 14), 96, 54); boards(G, (0, -30), (0, 6)); tent(G, (4, 8, 0), 94, 58, 25, 60, KHK, (-13, 13), 1, (-6, 11.5)); sign(G, -50, -14); crate(G, (62, -4, 0), (19, 13, 10), .1); crate(G, (64, -4, 11), (15, 11, 8), -.2, '#5c6443'); drumcan(G, (80, 8, 0), '#3d5a66', 5.4, 15); litter(G, (-28, -26, 0), .04)
def lv1(G):
    patch(G, (6, 16), 130, 62); boards(G, (0, -34), (0, 8)); tent(G, (6, 14, 0), 150, 64, 27, 66, OLV, (-14, 14), 2, (-38, 13)); [pole(G, x, -16, 36) for x in (-26, 28)]
    A, B = np.meshgrid(np.linspace(-34, 36, 60), np.linspace(0, 1, 30), indexing='ij'); sheet(G['tent'], A, -19 + 35 * B, 35 + 3 * B - 3.4 * np.sin(B * math.pi) - 1.4 * np.abs(np.sin(A * .1)) + .6 * fbm(A * .1, B * 4), OLV * 1.06); bagwall(G, (-92, -14), (-42, -20)); bagwall(G, (-94, 34), (-94, -10)); flag(G, 58, -14, 92); crate(G, (92, 0, 0), (20, 14, 10), .1); crate(G, (92, 0, 11), (16, 11, 8), -.15, '#5c6443'); drumcan(G, (112, 12, 0), '#3d5a66', 6, 17); drumcan(G, (100, 22, 0), '#6b6a66', 6, 17); litter(G, (-66, -34, 0), .03); litter(G, (62, -34, 0), -.03); V, F = stone((6, 6, 7), 1., 4, 0); G['win'].add(V + (0, -14, 28), F, lin('#ffc06a') * 2)
def lv2(G):
    patch(G, (24, 20), 190, 78); boards(G, (-30, -40), (-30, 16)); boards(G, (-30, -36), (110, -36), 15); tent(G, (-34, 22, 0), 178, 70, 29, 74, OLV, (-12, 16), 3, (-44, 15)); tent(G, (88, 10, 0), 74, 62, 27, 66, OLV2, gable=True); sheet_door(G, 88, 10, 62); flag(G, -136, -4, 104, 1.1)
    pole(G, -92, -22, 62); pole(G, 34, -26, 62); pole(G, 124, -26, 62); bulbs(G, [(-92, -22, 60), (34, -26, 60), (124, -26, 60)]); ambu(G, (182, -14, 0), .10, 1.); gen(G, (-146, 26, 0)); [litter(G, (x, -44, 0), R(-.05, .05)) for x in (-98, 24, 78)]; crate(G, (52, 6, 0), (18, 13, 10), .1); drumcan(G, (-118, 8, 0), '#3d5a66', 6, 17); drumcan(G, (-106, 14, 0), '#6b6a66', 6, 17); bagwall(G, (-160, -6), (-112, -14))
def lv3(G):
    patch(G, (24, 22), 208, 84); boards(G, (-160, -34), (140, -34), 16); boards(G, (-66, -30), (-66, 14)); quonset(G, (-74, 14, 0), 168, 44); tent(G, (84, 24, 0), 128, 70, 29, 72, OLV, (-14, 14), 2, (-34, 14)); flag(G, 6, -10, 116, 1.15); boards(G, (84, -30), (84, 22))
    pole(G, -150, -22, 66); pole(G, -20, -26, 66); pole(G, 118, -26, 66); bulbs(G, [(-150, -22, 64), (-20, -26, 64), (118, -26, 64)], 10); ambu(G, (196, -16, 0), .10, 1.); gen(G, (24, 18, 0)); [litter(G, (x, -48, 0), R(-.05, .05)) for x in (-126, -10, 44, 100)]; crate(G, (150, 8, 0), (18, 13, 10), .1); drumcan(G, (-164, 20, 0), '#3d5a66', 6, 17)
    tb(G['iron'], [(20, 70, 0), (20, 70, 128)], [1.6, .6], lin('#6f6b64'), 6); [tb(G['iron'], [(20 - w, 70, z), (20 + w, 70, z)], .5, lin('#6f6b64'), 5) for w, z in ((13, 100), (10, 110), (7, 120))]; [tb(G['rope'], [(20, 70, 96), (20 + e, 66, 40)], .3, lin('#8d8a84'), 4) for e in (-30, 34)]
M = setup()
ALL = []
for i in LV:
    seed(900 + i); G = {k: Geo() for k in KEY2}; globals()[f'lv{i}'](G); obs = [g.obj(f'{k}{i}', M[k], smooth=k != 'win') for k, g in G.items() if g.n]; shoot(f'med{i}', BOX, K, 24 if TEST else 96); TEST or season(f'med{i}_m', BOX, K / 2); [setattr(o, 'hide_render', True) for o in obs]; ALL.append(obs)
TH.lightsoff(M)       # 夜里自己亮的那层：灯泡、窗户
for i, obs in zip(LV, ALL): [setattr(o, 'hide_render', False) for o in obs]; shoot(f'med{i}_e', BOX, K / 2, 24 if TEST else 64); [setattr(o, 'hide_render', True) for o in obs]
