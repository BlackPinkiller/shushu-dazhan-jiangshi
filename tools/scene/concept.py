"""后面三张地图的概念图（12-31，只给设计稿用，不进游戏）：mill 钢厂、port 海港、dam 大坝。跟游戏同一套斜投影、同样的单位，丧尸和鼠用游戏里现成的图插成纸片，吃场景的光。
OUT=出图夹 sh run.sh concept.py mill；调色、天空、烟、雪在 tools/plan/concept.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scrap as SC, things as TH
from scrap import *
HOR = 340.       # 远处怎么压、地平线多高，跟 land.py 一样
def sy(Y): Y = np.asarray(Y, float); return np.where(Y <= 230, BY * Y, 190 + (HOR - 190) * (1 - np.exp(-np.maximum(Y - 230, 0) * BY / (HOR - 190))))
def pp(Y): return np.where(np.asarray(Y, float) <= 230, 1., np.exp(-np.maximum(np.asarray(Y, float) - 230, 0) * BY / (HOR - 190)))
bend = lambda Y: sy(Y) - BY * np.asarray(Y, float); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
rng = np.random.default_rng(7); ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art'); AS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'plan', 'as')
BOX = (-330, -86, 792, 545); K = float(os.environ.get('T', 0)) or 1.5; SPP = 40 if K < 1 else 160; H = 196.; UP = (0, 0, 1); I3 = np.eye(3)
X_ = lambda sx, Y: sx - AX * Y                                   # 画面上的横坐标换成场景里的
def blk(g, a, b, c, rd=.05, n=2, ro=.0, al=0.): a, b = np.minimum(a, b).astype(float), np.maximum(a, b).astype(float); V, F = stone(b - a, rd, n, ro, int(rng.integers(1e6))); g.add(V + (a + b) / 2, F, c if not isinstance(c, str) else lin(c), al)
def cyl(g, a, b, r, c, seg=20, al=0.): tb(g, [a, b], r, lin(c) if isinstance(c, str) else c, seg, a=al)
def lathe(g, p, zr, c, seg=32, al=0.): zr = np.array(zr, float); tb(g, np.c_[np.full(len(zr), p[0]), np.full(len(zr), p[1]), p[2] + zr[:, 0]], zr[:, 1], lin(c) if isinstance(c, str) else c, seg, a=al)
class On:
    """先在自己的坐标里搭，再缩放、搁到远处：sx 画面上的横位置，Y 多远，s 几倍"""
    def __init__(s, G, sx, Y, sc=1., az=0., dz=0., up=None): s.up = up; s.G, s.p, s.sc, s.az = G, (X_(sx, Y), Y, float(bend(Y)) + dz), sc, az
    def __enter__(s): s.t = {k: Geo() for k in s.G}; return s.t
    def __exit__(s, *a): M = rot(0, 0, s.az) * s.sc; M = M if s.up is None else upright(s.up) @ M; [s.G[k].merge(v, M, s.p) for k, v in s.t.items() if v.n]
def start():
    begin(); bpy.context.scene.cycles.transparent_max_bounces = 96; G = SC.geos(); M = SC.mats()
    for k in ('gun', 'hot', 'snow', 'water', 'soil', 'brick', 'beam', 'leaf', 'grass'): G[k] = Geo()
    M |= dict(gun=mat('炮漆', .5, .25, .05, .16, grime=.4, metal=.2, rust=.04, stretch=(1, 1, .3)), hot=mat('铁水', emit=9., grime=0, var=.25, bump=0, soot=0), beam=mat('光', emit=26., grime=0, var=0, bump=0, soot=0), snow=mat('雪', .8, .35, .05, .06, grime=.04), water=mat('水', .12, .45, .05, .25, grime=.1, stretch=(.2, 1, 1), fine=1.6), soil=mat('地', .92, .8, .1, .26, grime=.35, stretch=(1, 1, 1), fine=1.7), brick=mat('砖', .9, .6, .12, .22, grime=.5), leaf=mat('叶', .85, 0, .06, .3, grime=0), grass=mat('草', .85, 0, .03, .3, grime=0)); return G, M
def ground(g, col, hf, x0=-420, x1=1000, y0=-260, y1=330, d=3.2, far=0):
    xs, ys = np.arange(x0, x1, d), np.arange(y0, y1, d); ys = np.r_[ys, np.geomspace(y1, far, 60)[1:]] if far else ys; X, Y = np.meshgrid(xs, ys, indexing='ij'); X = X - (AX * np.maximum(Y - y1, 0) if far else 0); V, F = grid(X, Y, bend(Y) + hf(X, Y)); g.add(V, F, np.clip(col(X, Y).reshape(-1, 3), .004, 1))
mx = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]; L3 = lambda h: lin(h)[None, None]
# ---------- 纸片：丧尸、鼠 ----------
_im = {}
def cards(img, L, glow=0.):
    """L：[(u0, v0, u1, v1 像素, x, Y, z, 宽, 高, 明暗)]，竖着立在 Y 那一排，投影里正好不变形"""
    if img not in _im: _im[img] = bpy.data.images.load(os.path.abspath(img))
    im = _im[img]; W, Hh = im.size; n = len(L); V = np.empty((n * 4, 3)); U = np.empty((n * 4, 2)); C = np.empty((n * 4, 4))
    for i, (u0, v0, u1, v1, x, y, z, w, h, k) in enumerate(L): V[i * 4:i * 4 + 4] = [(x, y, z), (x + w, y, z), (x + w, y, z + h), (x, y, z + h)]; U[i * 4:i * 4 + 4] = [(u0 / W, 1 - v1 / Hh), (u1 / W, 1 - v1 / Hh), (u1 / W, 1 - v0 / Hh), (u0 / W, 1 - v0 / Hh)]; C[i * 4:i * 4 + 4] = (k, k, k, 1)
    me = bpy.data.meshes.new('卡'); me.from_pydata(V.tolist(), [], [tuple(range(i * 4, i * 4 + 4)) for i in range(n)]); uv = me.uv_layers.new(name='u'); uv.data.foreach_set('uv', U.astype(np.float32).ravel()); at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', C.astype(np.float32).ravel())
    m = bpy.data.materials.new('卡'); m.use_nodes = True; N, K_ = m.node_tree.nodes, m.node_tree.links; P = N['Principled BSDF']; t = N.new('ShaderNodeTexImage'); t.image = im; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'c'; q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; K_.new(t.outputs[0], q.inputs[6]); K_.new(a.outputs[0], q.inputs[7]); K_.new(q.outputs[2], P.inputs['Base Color']); K_.new(t.outputs[1], P.inputs['Alpha']); P.inputs['Roughness'].default_value = .9
    nn = N.new('ShaderNodeCombineXYZ'); [setattr(nn.inputs[i], 'default_value', v) for i, v in enumerate((.35, -.62, .70))]; K_.new(nn.outputs[0], P.inputs['Normal'])      # 纸片当成朝右上前方的，灯照得着
    o = bpy.data.objects.new('卡', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def foots(L):
    """L：[(x, Y, z, 半宽)]，脚下一团软影子"""
    V, U = [], []
    for x, y, z, w in L: V += [(x - w, y - w * .45, z), (x + w * 1.5, y - w * .45, z), (x + w * 1.5, y + w * .45, z), (x - w, y + w * .45, z)]; U += [(0, 0), (1, 0), (1, 1), (0, 1)]
    me = bpy.data.meshes.new('影'); me.from_pydata(V, [], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(L))]); me.uv_layers.new(name='u').data.foreach_set('uv', np.array(U, np.float32).ravel()); m = bpy.data.materials.new('影'); m.use_nodes = True; N, K_ = m.node_tree.nodes, m.node_tree.links; P = N['Principled BSDF']; P.inputs['Base Color'].default_value = (.01, .01, .012, 1); u = N.new('ShaderNodeUVMap'); d = N.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; d.inputs[1].default_value = (.5, .5, 0); K_.new(u.outputs[0], d.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .08; r.inputs[2].default_value = .5; r.inputs[3].default_value = .62; r.inputs[4].default_value = 0; K_.new(d.outputs['Value'], r.inputs[0]); K_.new(r.outputs[0], P.inputs['Alpha']); o = bpy.data.objects.new('影', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.visible_shadow = o.visible_diffuse = False
def horde(n, fy, dens, z=lambda x, y: 0., seed=3, tint=1.):
    """前头密、后头稀的一片丧尸"""
    r = np.random.default_rng(seed); L = []; Q = []
    while len(L) < n:
        x, y = r.uniform(40, 1000), r.uniform(*fy)
        if r.random() > dens(x, y): continue
        s, f = r.integers(8), r.integers(36); i = s * 36 + f; c, q = i % 18, i // 18; w = 62 * r.uniform(.94, 1.06) * float(pp(y)); L.append((c * 144, q * 144, c * 144 + 144, q * 144 + 144, x - w / 2, y, float(bend(y)) + z(x, y) - w * 25 / 144, w, w, tint * r.uniform(.75, 1.12))); Q.append((x, y, float(bend(y)) + z(x, y) + 1.2, w * .22))
    foots(Q); return cards(f'{ART}/zomb.webp', L)
def one(name, x, Y, z, h, k=1., flip=False):
    im = bpy.data.images.load(os.path.abspath(f'{AS}/{name}.webp')); w = h * im.size[0] / im.size[1]; W, Q = im.size; bpy.data.images.remove(im); return cards(f'{AS}/{name}.webp', [(W if flip else 0, 0, 0 if flip else W, Q, x - w / 2, Y, z, w, h, k)])
def rats(L, h=46):
    for i, (n, x, Y) in enumerate(L): one(f'm{n}', x, Y, H + 2, h)
def lamp(p, e, c=(1, .72, .4), r=6.): l = bpy.data.lights.new('灯', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('灯', l); o.location = p; bpy.context.scene.collection.objects.link(o)
def spot(p, q, e, c=(1, .93, .8), a=.35): from mathutils import Vector; l = bpy.data.lights.new('探', 'SPOT'); l.energy = e; l.color = c; l.spot_size = a; l.spot_blend = .5; l.shadow_soft_size = 4; o = bpy.data.objects.new('探', l); o.location = p; o.rotation_euler = (Vector(p) - Vector(q)).to_track_quat('Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def light(w, wc, key, kc, kd=(-.5, -.42, .76), ang=.3): sky(w, key, kd, ang); S = bpy.context.scene; S.world.node_tree.nodes['Background'].inputs[0].default_value = (*wc, 1); l = [o for o in S.objects if o.type == 'LIGHT' and o.data.type == 'SUN'][0]; l.data.color = kc
def bags(G, y0, y1, x=-6, n=2):
    for j in range(n):
        for y in np.arange(y0 + 9 * (j % 2), y1, 17.6): bag(G['bag'], (x + R(-1, 1), y, H + 4 + 6.2 * j), R(-.12, .12))
# ---------- 炮塔 ----------
def panther(G, p, az=0., c='#8c7b4e'):
    """豹式坦克炮塔，搁在混凝土座子上"""
    t = {k: Geo() for k in G}; blk(t['conc'], (-46, -40, 0), (40, 40, 15), '#8d8a82', .06, 4, .02); lathe(t['iron'], (0, 0, 14), [(0, 30), (4, 30)], '#3c3a37'); q = lambda x0, x1, y, x2, x3, y2, z0, z1: np.array([(x0, -y, z0), (x1, -y * .82, z0), (x1, y * .82, z0), (x0, y, z0), (x2, -y2, z1), (x3, -y2 * .84, z1), (x3, y2 * .84, z1), (x2, y2, z1)], float)
    V = q(-38, 34, 27, -30, 27, 20, 18, 37); F = np.array([(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]); [t['gun'].add(V[f], [(0, 1, 2, 3)], lin(c) * k) for f, k in zip(F, (1, .95, .9, .9, 1.08))]; tb(t['gun'], [(33, -20, 27), (33, 20, 27)], 9.4, lin(c) * .92, 20); lathe(t['gun'], (-16, 9, 36), [(0, 9), (6, 9), (7.4, 6), (7.5, .2)], c)
    tb(t['iron'], [(36, 0, 27), (64, 0, 29), (66, 0, 29), (136, 0, 34), (137, 0, 34), (147, 0, 35)], [4.2, 3.4, 2.9, 2.3, 4., 4.], lin('#6d6242'), 14); [blk(t['gun'], (-20 + 16 * i, -27.5 + i, 20), (-10 + 16 * i, -24.8 + i, 32), '#5c5a3a') for i in range(3)]
    M = rot(0, 0, az); [G[k].merge(v, M, p) for k, v in t.items() if v.n]
def naval(G, p, twin=False, c='#8f989c', s=1., el=.12):
    """舰炮：单管速射的圆罩子，或者双联的方罩子"""
    t = {k: Geo() for k in G}; lathe(t['iron'], (0, 0, 0), [(0, 40), (7, 40), (7.5, 36)], '#54585a', 40); d = np.array([math.cos(el), 0, math.sin(el)])
    if twin:
        prof = np.array([(-46, 8), (-50, 30), (-38, 56), (6, 60), (40, 40), (48, 16), (46, 8)]); n = len(prof)
        for sg in (-1, 1): V = np.c_[prof[:, 0], np.full(n, sg * 36.), prof[:, 1]]; V = np.vstack([V, V.mean(0)[None]]); t['gun'].add(V, [(i, (i + 1) % n, n) for i in range(n)], lin(c))
        for i in range(n - 1): a, b = prof[i], prof[i + 1]; V = np.array([(a[0], -36, a[1]), (a[0], 36, a[1]), (b[0], 36, b[1]), (b[0], -36, b[1])]); t['gun'].add(V, [(0, 1, 2, 3)], lin(c) * (1.05 if i in (2, 3) else .95))
        for y in (-13, 13): tb(t['iron'], [np.array([34, y, 34]) + d * q for q in (0, 40, 42, 168, 170, 180)], [6.4, 6, 4.2, 3, 4, 4], lin('#6f777a'), 14); blk(t['rub'], (36, y - 9, 24), (46, y + 9, 46), '#26282a', .3, 4)
    else:
        a, b = np.meshgrid(np.linspace(0, 1, 26), np.linspace(-math.pi, math.pi, 44), indexing='ij'); rr = np.sin(a * math.pi / 2) ** .62; V, F = grid(rr * 37 * np.cos(b) * (1 + .12 * (np.cos(b) > 0)), rr * 33 * np.sin(b), 8 + 50 * np.cos(a * math.pi / 2) ** .7); t['gun'].add(V, F, lin(c)); blk(t['rub'], (24, -6, 22), (45, 6, 56), '#2a2c2e', .3, 4); tb(t['iron'], [np.array([34, 0, 36]) + d * q for q in (0, 30, 32, 112, 113, 120)], [5, 4.6, 3.1, 2.3, 3.2, 3.2], lin('#6f777a'), 14)
    [G[k].merge(v, I3 * s, p) for k, v in t.items() if v.n]
def wallbox(G, c='#6f6c66', y0=-330, y1=306): blk(G['conc'], (-460, y0, -4), (-3, y1, H - 2), c, .01, 3)
def clutter(G, top=0, snow=False):
    for x, y, az in ((-150, -200, .1), (-228, -120, .2), (-300, -20, -.1), (-226, 250, .15)): crate(G, (x, y, H + top), (30, 18, 13), az, pick(['#6c6443', '#5d5f49', '#7a5a3c']) if 0 else '#6c6443'); crate(G, (x + 3, y, H + top + 13), (22, 14, 10), az - .2, '#5d5f49')
    for t in np.linspace(-2.2, 2.2, 11): [bag(G['bag'], (-250 + 33 * math.cos(t), 160 + 37 * math.sin(t), H + top + 4 + 6.2 * j), math.atan2(33 * math.sin(t), 37 * math.cos(t)), .92) for j in range(2)]
    tb(G['gun'], [(-262, 160, H + top + 6), (-226, 160, H + top + 46)], [5, 4.4], lin('#4c5a48'), 14); [cyl(G['iron'], (-262, 160 + d, H + top + 2), (-238, 160, H + top + 30), 1.2, '#3a3c3a', 6) for d in (-14, 14)]
    x, y = -330, 90; A_, B_ = np.meshgrid(np.linspace(0, 1, 20), np.linspace(-1, 1, 24), indexing='ij'); V, F = grid(x - 40 + 90 * A_, y + 44 * B_, H + top + 52 - 44 * np.abs(B_) ** 1.25 + 1.6 * np.sin(A_ * 9 + B_ * 5)); G['cloth'].add(V, F, lin('#6e6a4c'))
    for i in range(9): blk(G['beam'], (-14, -300 + 72 * i, H + 40), (-10, -296 + 72 * i, H + 45), lin('#ffc070') * .10); cyl(G['iron'], (-12, -298 + 72 * i, H), (-12, -298 + 72 * i, H + 44), 1., '#3f3c38', 5)
    tb(G['iron'], [(-12, -330 + 9 * i, H + 44 - 9 * abs(math.sin((i * 9 - 32) / 72 * math.pi))) for i in range(70)], .5, lin('#1d1c1b'), 4)
# ---------- 一、钢厂 ----------
def mill():
    global rng; G, M = start(); r = np.random.default_rng(5); pit = lambda x, Y: ss(118, 0, x) if False else (1 - ss(10, 118, x)) * np.exp(-((Y - 92) / 74) ** 2)
    hf = lambda x, Y: (fbm(x * .02, Y * .025) * 3.4 + fbm(x * .12, Y * .14, 0, 4) * 1.2) * pp(Y) + 26 * pit(x, Y) * (1 + .25 * fbm(x * .05, Y * .05, 0, 9))
    def col(x, Y): n1, n2, n3 = fbm(x * .009, Y * .012, 0, 21), fbm(x * .05, Y * .06, 0, 22), fbm(x * .22, Y * .25, 0, 23); c = mx(L3('#4d4640'), L3('#5d4636'), ss(-.2, .4, n1 + .3 * n2)); c = mx(c, L3('#2f2c2b'), ss(.0, .5, n2 - .3 * n1)); return c * (1 + .3 * n3)[..., None]
    ground(G['soil'], col, hf, far=1600)
    # 两条铁轨顺着路过来
    for Y0 in (14, 176):
        for x in np.arange(12, 1000, 13): blk(G['wood'], (x, Y0 - 27, hf(x, Y0) * .5 - 1), (x + 6.4, Y0 + 27, hf(x, Y0) * .5 + 3), pick(['#4a3d33', '#3d342d', '#55463a']), .1, 2, .02)
        for y in (-15, 15): xs = np.arange(4, 1010, 20.); tb(G['iron'], np.c_[xs, np.full(len(xs), Y0 + y), hf(xs, np.full(len(xs), Y0)) * .5 + 6], 2., lin('#8a7466'), 6)
    # 墙：钢坯垒的，外头焊着钢板
    wallbox(G); y = -330
    while y < 300:
        w = R(38, 84); z = 0
        while z < H - 8: h = min(R(26, 52), H - z); slab(G['paint' if rng.random() < .55 else 'iron'], (R(-3, 2), y, z), fr((0, 1, 0), (0, 0, 1)) @ rot(R(-.012, .012), 0, 0).T, w - 1.5, h - 1.2, 4, pick(['#5c5550', '#6f4636', '#4d5358', '#7a5a40', '#3f3e3e', '#8a4a30']), .05, 4, .008); [cyl(G['iron'], (3, y + u, z + v), (5.4, y + u, z + v), 1.5, '#8b7f74', 8) for u in (4, w - 6) for v in (4, h - 6)]; z += h
        y += w
    for x in (-120, -240, -360): [blk(G['iron'], (x - 58, yy, H - 3), (x + 58, yy + 46, H + .6 + R(0, .8)), pick(['#5a5450', '#66574b', '#4b4d50']), .02, 3, .003) for yy in np.arange(-330, 300, 47)]
    [blk(G['iron'], (-60, yy, H - 3), (-1, yy + 46, H + .8), pick(['#5a5450', '#66574b']), .02, 3, .003) for yy in np.arange(-330, 300, 47)]
    bags(G, -150, -24); bags(G, 196, 300); panther(G, (-62, -76, H)); panther(G, (-62, 250, H), 0, '#6f7466'); [drumcan(G, (-150 + 15 * i, 150 + 9 * (i % 2), H), pick(PAINT) if 0 else '#7a3b2c') for i in range(4)]; crate(G, (-150, -30, H), (30, 18, 13), .1); crate(G, (-148, -30, H + 13), (22, 15, 11), -.1)
    # 天车、钢包、倒下来的钢水
    for yy in (54, 134):
        ibeam(G['gun'], (-330, yy, H + 128), (150, yy, H + 128), 13, lin('#a87a2c')); [ibeam(G['iron'], (x, yy, H - 4), (x, yy, H + 126), 10, lin('#8a6a34')) for x in (-300, -118)]
        [ibeam(G['iron'], (-118 + sg * 46, yy, H + 122), (-118, yy, H + 84), 6, lin('#6d5a3a')) for sg in (-1, 1)]
    blk(G['paint'], (24, 52, H + 134), (88, 136, H + 152), '#a8782c', .05, 4); [cyl(G['iron'], (x, y, H + 78), (x, y, H + 136), 1.1, '#2e2c2a', 6) for x in (50, 62) for y in (62, 126)]
    t = {k: Geo() for k in G}; lathe(t['iron'], (0, 0, -34), [(0, 20), (2, 24), (30, 29), (31, 31.5), (36, 31.5), (37, 29.5), (62, 32), (63, 34.5), (68, 34.5)], '#584a42', 36); lathe(t['hot'], (0, 0, 28), [(0, 29), (.6, 28.4)], '#ff8a2a', 30); [cyl(t['iron'], (0, s * 30, 6), (0, s * 41, 6), 6, '#77706a') for s in (-1, 1)]; [G[k].merge(v, rot(0, .62, 0), (56, 94, H + 46)) for k, v in t.items() if v.n]; [plank(G['iron'], (56, y, H + 48), (56, y, H + 80), 6, 5, lin('#6a6058'), (1, 0, 0), 1, 3) for y in (56, 132)]
    u = np.linspace(0, 1, 40); tb(G['hot'], np.c_[88 + 13 * np.sqrt(u), 94 + 1.5 * np.sin(u * 17), H + 43 - (H + 22) * u ** 1.5], np.interp(u, [0, .1, .8, 1], [7.5, 5.2, 4.2, 8]), lin('#ffb04a') * 1.25, 14, wob=.6)
    for i in range(46):       # 墙根摊开的铁渣，缝里还亮着
        a, q = R(0, 6.28), rng.random() ** .6; x, y = 78 + 74 * q * math.cos(a), 92 + 92 * q * math.sin(a); s = R(10, 25) * (1.15 - .5 * q); V, F = stone((s * 1.5, s * 1.35, s * .62), .8, 6, .16, i); G['soil'].add(V @ rot(0, 0, R(0, 6)).T + (max(x, 8), y, float(hf(x, y)) + 1), F, lin('#241d1b') * R(.8, 1.3))
        if q < .84: V, F = stone((s * 1.7, s * 1.5, s * .34), .9, 6, .2, i + 99); G['hot'].add(V + (max(x, 8), y, float(hf(x, y)) - .5), F, lin('#ff5a14') * R(.22, .85) * (1.1 - q))
    clutter(G)
    # 远处：高炉、热风炉、烟囱、上料的斜桥
    for sx, Y, s in ((330, 520, 1.0), (560, 610, .86)):
        with On(G, sx, Y, s) as t:
            lathe(t['paint'], (0, 0, 0), [(0, 46), (26, 46), (28, 40), (54, 44), (120, 31), (150, 23), (152, 27), (158, 27), (160, 18), (188, 16)], '#54443c'); [lathe(t['iron'], (0, 0, z), [(0, R_), (4, R_)], '#3b3634', 28) for z, R_ in ((26, 58), (70, 50), (112, 42), (152, 36))]
            for a in (.5, 2.1, 3.7, 5.2): cyl(t['iron'], (58 * math.cos(a), 44 * math.sin(a), 0), (46 * math.cos(a), 34 * math.sin(a), 156), 3, '#4b4440', 8)
            for sg in (-1, 1): u_ = np.linspace(0, 1, 18)[:, None]; tb(t['paint'], (1 - u_) ** 2 * np.array([sg * 15, 0, 176]) + 2 * u_ * (1 - u_) * np.array([sg * 24, 0, 236]) + u_ ** 2 * np.array([0, 0, 252]), 6.4, lin('#5e4a40'), 14)
            u_ = np.linspace(0, 1, 26)[:, None]; tb(t['paint'], (1 - u_) ** 3 * np.array([0, 0, 246]) + 3 * u_ * (1 - u_) ** 2 * np.array([26, 0, 296]) + 3 * u_ ** 2 * (1 - u_) * np.array([92, 0, 236]) + u_ ** 3 * np.array([96, 0, 126]), 8.6, lin('#5e4a40'), 18); lathe(t['paint'], (96, 0, 40), [(0, 6), (16, 20), (78, 22), (96, 9)], '#4d4642'); [cyl(t['iron'], (96 + dx, dy, 0), (96 + dx, dy, 62), 2.4, '#3f3a37', 6) for dx in (-16, 16) for dy in (-14, 14)]
            for i in range(3): lathe(t['paint'], (-92 - 40 * i, 10, 0), [(0, 17), (124, 17), (134, 14), (141, 6), (142, .5)], ['#6b4a3c', '#5b4a42', '#6b5244'][i])
            ibeam(t['iron'], (-30, -52, 4), (-6, -18, 206), 11, lin('#4a423d')); [blk(t['hot'], (-9 + 9 * i, -47.5, 6), (-4 + 9 * i, -45, 15), '#ff7a22') for i in range(3)]; [blk(t['win'], (x, -44, z), (x + 5, -42, z + 6), '#ffb765') for x, z in ((-26, 74), (12, 74), (-18, 116), (16, 116), (-8, 156))]
    for sx, Y, h, c in ((228, 700, 330, '#7e3d30'), (452, 760, 372, '#8a4334'), (668, 720, 316, '#7a3c30')):       # 红烟囱
        with On(G, sx, Y, .8) as t: lathe(t['brick'], (0, 0, 0), [(0, 21), (h * .2, 18), (h, 11.5), (h + 1, 14), (h + 8, 14)], c, 28); [lathe(t['brick'], (0, 0, h * q), [(0, 21.5 - 9.4 * q), (h * .055, 21 - 9.4 * q)], '#b9ab98', 28) for q in (.72, .86)]; blk(t['beam'], (-2.4, -14, h + 9), (2.4, -9, h + 13), lin('#ff2a14') * .14)
    with On(G, 700, 480, .9) as t: # 料堆和栈桥
        for x, h in ((-60, 50), (30, 66), (118, 46)): a = np.linspace(0, 1, 14); V, F = grid(*(lambda A, B: (x + A * h * 1.25 * np.cos(B), A * h * .9 * np.sin(B), h * (1 - A) * (1 + .12 * fbm(A * 3, B * 2, x))))(*np.meshgrid(a, np.linspace(0, 2 * math.pi, 40), indexing='ij'))); t['soil'].add(V, F, lin('#2a2624'))
        [ibeam(t['iron'], (-150 + 60 * i, -10, 0), (-150 + 60 * i, -10, 64 + 20 * i), 7, lin('#4d443e')) for i in range(6)]; corr(t['paint'], (-190, -18, 54), fr((1, 0, .333), (0, 0, 1)), 360, 22, lin('#6d4a3a'), 9, 2)
    for sx, Y, c in ((300, 268, '#6b4332'), (420, 270, '#50565a'), (640, 266, '#6f4a34')):       # 翻斗车皮
        with On(G, sx, Y, .92) as t: V = np.array([(-46, -17, 14), (46, -17, 14), (46, 17, 14), (-46, 17, 14), (-54, -24, 48), (54, -24, 48), (54, 24, 48), (-54, 24, 48)], float); [t['paint'].add(V[list(f)], [(0, 1, 2, 3)], lin(c) * k) for f, k in (((0, 1, 5, 4), 1), ((1, 2, 6, 5), .9), ((3, 0, 4, 7), .9))]; [plank(t['iron'], (x, -25, 14), (x * 1.12, -27, 48), 4, 2, lin(c) * .7, (0, -1, 0), 1, 2) for x in (-40, -20, 0, 20, 40)]; [tb(t['iron'], [(x, -20, 8), (x, -15, 8)], 8, lin('#2c2a28'), 16) for x in (-36, -20, 20, 36)]; V, F = stone((98, 40, 26), .9, 8, .1, 3); t['soil'].add(V + (0, 0, 47), F, lin('#2b2725'))
    for i in range(420): x, Y = R(20, 980), R(-200, 250); s = R(1, 6); V, F = stone((s * 1.5, s * 1.2, s * .8), .5, 3, .15, i); G['soil'].add(V @ rot(0, 0, R(0, 6)).T + (x, Y, float(hf(x, Y)) + s * .2), F, pick(['#4b413a', '#3a3431', '#6a4a38']))
    for i in range(44): x, Y = R(150, 980), R(-190, 240); slab(G['iron'], (x, Y, float(hf(x, Y)) + 1), rot(R(-.2, .2), R(-.2, .2), R(0, 6)), R(8, 26), R(4, 12), 1.4, pick(IRON), .15, 3, .04)
    horde(1050, (-196, 246), lambda x, Y: np.interp(x, [60, 150, 260, 560, 1000], [.0, .35, .8, 1, .85]) * (.55 + .45 * math.sin(x * .021 + Y * .017)) * (0 if pit(x, Y) > .2 else 1), hf); one('z_iron', 330, 40, 0, 150, .9); one('z_brute', 250, -90, 0, 56); one('z_armor', 214, -40, 0, 44); one('z_brute', 430, 150, 0, 54)
    rats([(3, -30, -176), (5, -34, -136), (8, -36, -12), (0, -40, 24), (9, -30, 160), (12, -28, 196), (4, -30, 284), (15, -190, 40), (6, -200, 210)])
    light(.34, (.36, .47, .78), .9, (.55, .66, 1.)); lamp((78, 94, 74), 5.2e6, (1, .40, .10), 26); lamp((100, 60, H + 20), 3.4e6, (1, .50, .18), 12); lamp((40, 94, H + 100), 5e5, (1, .62, .3), 8); [lamp((-120, y, H + 88), 5e5, (1, .7, .38), 5) for y in (-150, 40, 250)]; spot((-40, 280, H + 150), (470, 60, 0), 3.4e7, a=.42); [lamp((X_(sx, 440), 440, float(bend(440)) + 60), 6e6, (1, .42, .14), 30) for sx in (300, 540)]; done(G, M, 'mill')
def done(G, M, n): [v.obj(f'{n}_{k}', M[k], smooth=k not in ('win', 'beam')) for k, v in G.items() if v.n]; shoot('cc_' + n, BOX, K, SPP)
# ---------- 二、海港 ----------
def ship(G, L=560, col='#7a3428'):
    n, m = 90, 22; u = np.linspace(0, 1, n); v = np.linspace(0, 1, m); U, V_ = np.meshgrid(u, v, indexing='ij'); beam = 46 * np.clip(np.minimum(((1 - U) * 5.2) ** .62, (U * 9 + .35) ** .5), 0, 1); y = -beam * (.62 + .38 * V_ ** .5) * np.where(U > .82, .35 + .65 * V_ + .0, 1); x = (U - .5) * L + 34 * (V_ - .4) * ss(.8, 1, U); z = 96 * V_ + 24 * ss(.86, 1., U) * V_ + 10 * (1 - ss(0, .12, U)) * V_
    c = np.where((V_ < .42)[..., None], lin(col), lin('#2c3a44')); c = np.where((np.abs(V_ - .43) < .02)[..., None], lin('#b8b0a0'), c)
    for sg in (1, -1): V, F = grid(x, y * sg, z); G['paint'].add(V, F if sg > 0 else F[:, ::-1], c.reshape(-1, 3))
    P = np.c_[x[:, -1], y[:, -1], z[:, -1] - 7]; Q = P * (1, -1, 1); G['iron'].add(np.vstack([P, Q]), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], lin('#5b4a40'))
    blk(G['paint'], (-L * .45, -30, 90), (-L * .31, 30, 168), '#c2bcae', .03, 3); blk(G['paint'], (-L * .44, -36, 150), (-L * .32, 36, 164), '#d0cabc', .03, 3); [blk(G['glass'], (-L * .43 + 9.4 * i, -36.8, 153), (-L * .43 + 9.4 * i + 6.4, -35.6, 160), '#182024') for i in range(7)]; lathe(G['paint'], (-L * .41, 0, 168), [(0, 11), (30, 10), (31, 11), (38, 11)], '#8c3a2c'); [blk(G['glass'], (-L * .44 + 13 * i, -31, z0), (-L * .44 + 13 * i + 6, -29.6, z0 + 7), '#1c2428') for i in range(6) for z0 in (104, 120, 136)]
    for i in range(7):
        for j in range(3 if i % 3 else 2):
            if rng.random() < .9: container(G, (-L * .26 + 52 * i, 0, 92 + 25 * j), 62, 48, 24, pick(['#7a3b2c', '#3d5a66', '#8a7340', '#5a6a55', '#6b6a66', '#a0552c']) if 0 else ['#7a3b2c', '#3d5a66', '#8a7340', '#4f6448', '#6b6a66', '#9a4f2c'][(i * 2 + j) % 6], R(-.02, .02), False)
    tb(G['iron'], [(L * .3, 0, 96), (L * .3, 0, 190)], 3, lin('#b0a48c'), 8); cyl(G['iron'], (L * .3, 0, 186), (L * .47, 0, 122), .7, '#2f3030', 5)
def crane(G, h=300, c='#3f6a86'):
    """岸桥：两副门架，一根长臂伸到水上"""
    for y in (-34, 34):
        for x in (-46, 46): ibeam(G['paint'], (x, y, 0), (x * .82, y, h * .66), 11, lin(c));
        ibeam(G['paint'], (-46, y, h * .22), (46, y, h * .22), 9, lin(c)); ibeam(G['paint'], (-46, y, h * .24), (38, y, h * .62), 6, lin(c) * .9)
    for x in (-38, 38): ibeam(G['paint'], (x, -34, h * .64), (x, 34, h * .64), 9, lin(c), (1, 0, 0))
    for y in (-10, 10): ibeam(G['paint'], (-120, y, h * .68), (236, y, h * .68), 11, lin(c)); [ibeam(G['paint'], (-120 + 44 * i, y, h * .68), (-98 + 44 * i, y, h * .75), 3.6, lin(c) * .9) for i in range(8)]; [ibeam(G['paint'], (-98 + 44 * i, y, h * .75), (-76 + 44 * i, y, h * .68), 3.6, lin(c) * .9) for i in range(8)]; ibeam(G['paint'], (-120, y, h * .75), (236, y, h * .75), 4.6, lin(c))
    [ibeam(G['paint'], (38, y, h * .66), (18, 0, h), 7, lin(c)) for y in (-20, 20)]; [cyl(G['iron'], (18, 0, h), p, 1.3, '#2b2e30', 5) for p in ((210, 0, h * .75), (110, 0, h * .75), (-112, 0, h * .75))]; blk(G['paint'], (-112, -20, h * .75), (-62, 20, h * .84), '#c9c2b0', .04, 3); blk(G['glass'], (96, -9, h * .58), (114, 9, h * .67), '#24343c', .1, 3); [cyl(G['iron'], (x, 0, h * .3), (x, 0, h * .67), .8, '#2b2e30', 4) for x in (128, 150)]; blk(G['beam'], (15, -3, h + 1), (21, 3, h + 6), lin('#ff2a14') * .2)
def tetra(g, p, s, M):
    for d in ((1, 1, 1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1)): d = np.array(d) / 3 ** .5 @ M.T; tb(g, [np.array(p) - d * s * .1, np.array(p) + d * s * .5, np.array(p) + d * s], [s * .40, s * .34, s * .27], pick(['#8f8d86', '#7f7e79', '#989184']), 12)
def port():
    G, M = start(); chan = lambda x, Y: 1 - ss(0, 15, np.abs(Y - 128 - 30 * np.sin(x / 150) - 12 * np.sin(x / 47)))
    hf = lambda x, Y: (fbm(x * .012, Y * .03) * 4.2 + fbm(x * .035, Y * .14, 0, 4) * 2.0) * pp(Y) - 5 * chan(x, Y) - 13 * ss(236, 270, Y)
    def col(x, Y): n1, n2, n3 = fbm(x * .009, Y * .02, 0, 21), fbm(x * .04, Y * .1, 0, 22), fbm(x * .2, Y * .3, 0, 23); c = mx(L3('#5d564a'), L3('#4a463e'), ss(-.2, .4, n1 + .3 * n2)); c = mx(c, L3('#3d4636'), ss(.22, .55, n2 - .2 * n1) * .8); return c * (1 + .22 * n3)[..., None]
    ground(G['soil'], col, hf); xs, ys = np.arange(-420, 1000, 5.), np.arange(-260, 262, 4.); X, Y = np.meshgrid(xs, ys, indexing='ij'); V, F = grid(X, Y, bend(Y) - 2.0 + .25 * fbm(X * .05, Y * .16, 0, 3)); G['water'].add(V, F, lin('#39464a'))       # 洼里的海水
    ys = np.r_[np.arange(236, 420, 3.), np.geomspace(420, 4200, 120)]; xs = np.linspace(0, 1, 260); Q, Y = np.meshgrid(xs, ys, indexing='ij'); X = -520 + 1500 * Q - AX * (Y - 236) * 1.0; X = X + np.where(Y > 420, 0, 0); V, F = grid(X, Y, np.where(Y < 4000, sy(Y) - BY * Y, HOR - BY * Y) - 5 + (1.5 * fbm(X * .03, Y * .08, 0, 3) + 1.1 * np.sin(Y * .35 + 2 * fbm(X * .01, Y * .02, 0, 8))) * pp(Y)); G['water'].add(V, F, lin('#33474d'))
    # 墙：集装箱码四层
    blk(G['conc'], (-460, -330, -4), (-54, 306, H - 6), '#5f5c57', .01, 3); C = ['#8a3f2c', '#3d5f70', '#94783c', '#4f6b52', '#7b7872', '#a4582c', '#54708a', '#6a3a34']; k = 0
    for j in range(4):
        for i, y in enumerate(np.arange(-300 + 30 * (j % 2), 300, 104)): container(G, (-27 + R(-2.5, 2.5), y, 49 * j), 101, 53, 48.4, C[(k := k + 3) % 8], R(-.012, .012), door=True)
    for x in (-80, -160, -240, -320): [plank(G['wood'], (x - 40, yy, H), (x + 40, yy, H), 14, 3, pick(WOOD), UP, int(yy), 3) for yy in np.arange(-320, 300, 14.6)]
    slab(G['paint'], (4, -40, 40), fr((0, 1, 0), (0, 0, 1)), 92, 66, 3, lin('#6d3a2e'), .06, 5, .02); slab(G['iron'], (5, 120, 88), fr((0, 1, .05), (0, 0, 1)), 74, 52, 3, lin('#4c5358'), .06, 5, .02); [tire(G['rub'], (9, y, z), 15, 9, rot(0, math.pi / 2, 0)) for y, z in ((-110, 60), (-74, 58), (30, 120), (84, 60), (226, 70), (258, 66))]
    [bag(G['bag'], (-8 + R(-1, 1), y, H + 6 + 6.2 * j), R(-.12, .12)) for j in range(2) for y in np.arange(-320 + 9 * j, 300, 17.6) if not -150 < y < -22 and not 150 < y < 272]
    naval(G, (-62, -86, H + 1), s=1.0); naval(G, (-66, 208, H + 1), True, '#7f8b92', .92, .06); [crate(G, (-150, y, H + 2), (30, 17, 12), .1, '#5d6466') for y in (-60, 130)]
    clutter(G, 3)
    # 远处：两台岸桥、一条搁浅的货轮、灯塔、码头
    with On(G, 188, 404, 1.) as t: blk(t['conc'], (-160, -40, -30), (72, 60, 6), '#7d7a73', .03, 6, .01); [tire(t['rub'], (x, -42, -8), 11, 8, rot(math.pi / 2, 0, 0)) for x in (-120, -60, 0, 50)]
    with On(G, 176, 420, .92) as t: crane(t)
    with On(G, 330, 700, .62) as t: blk(t['conc'], (-330, -40, -24), (120, 60, 4), '#77756e', .03, 5, .01); crane(t, 300, '#8a5a34')
    with On(G, 596, 352, .80, -.05, -10) as t: g2 = {k: Geo() for k in t}; ship(g2); [t[k].merge(v, rot(.10, 0, 0), (0, 0, 0)) for k, v in g2.items() if v.n]
    with On(G, 742, 900, .8) as t: V, F = stone((150, 90, 44), .6, 8, .16, 4); t['soil'].add(V, F, lin('#4a4c48')); lathe(t['conc'], (0, 0, 10), [(0, 15), (104, 10), (105, 14), (109, 14), (110, 8), (126, 8), (134, 1)], '#c9c0b0'); lathe(t['conc'], (0, 0, 46), [(0, 13.6), (26, 12.2)], '#8c3a2c'); lathe(t['beam'], (0, 0, 121), [(0, 6), (11, 6)], lin('#ffd890') * .35)
    for i in range(15): s = R(19, 27); x, Y = [(R(16, 60), R(-196, -150)), (R(120, 520), R(-202, -176)), (R(600, 980), R(-204, -172))][i % 3]; tetra(G['conc'], (x, Y, float(hf(x, Y)) + s * .32), s, rot(R(0, 6), R(0, 6), R(0, 6)))
    for x, Y, c in ((330, -128, '#a8442c'), (720, 214, '#a8442c'), (520, 226, '#b08a2c')): z = float(hf(x, Y) + bend(Y)); t = Geo(); lathe(t, (0, 0, 0), [(-14, 2), (0, 17), (8, 17), (10, 8), (34, 3), (36, 3)], c, 24); G['paint'].merge(t, rot(.5, .5, 0), (x, Y, z + 10))
    for x, Y, az, c in ((262, 206, .3, '#8c8676'), (640, -120, 2.7, '#4c6a74')):       # 翻在滩上的小渔船
        t = {k: Geo() for k in G}; ship(t, 560, c); [G[k].merge(v, rot(0, 0, az) @ rot(.35, 0, 0) * .15, (x, Y, float(hf(x, Y) + bend(Y)) - 2)) for k, v in t.items() if v.n and k in ('paint', 'iron')]
    for i in range(300): x, Y = R(20, 980), R(-200, 232); s = R(1, 6); V, F = stone((s * 1.5, s * 1.2, s * .7), .7, 3, .12, i); G['soil'].add(V @ rot(0, 0, R(0, 6)).T + (x, Y, float(hf(x, Y)) + s * .15), F, pick(['#5a564c', '#454740', '#6d675a']))
    horde(720, (-190, 224), lambda x, Y: np.interp(x, [50, 100, 300, 640, 1000], [.9, 1, .7, .75, .9]) * (.4 + .6 * math.sin(x * .017 + Y * .023) ** 2), lambda x, Y: float(hf(x, Y)), 4, .95); L = [];
    horde(110, (238, 282), lambda x, Y: float(x > 160), lambda x, Y: -26., 9, .8)                                  # 正从水里走上来的，只露上半截
    one('z_giant', 420, 60, -4, 146, .85); one('z_gas', 210, -60, 0, 44); one('z_gas', 520, 130, 0, 44); one('z_spit', 300, 10, 0, 46)
    rats([(2, -36, -190), (7, -34, -140), (10, -38, -14), (1, -34, 30), (13, -36, 84), (5, -34, 124), (16, -40, 286), (11, -200, 40), (4, -190, 220)])
    light(.8, (.62, .78, .92), 1.7, (1., .80, .62), (.72, -.2, .5), .5); lamp((X_(176, 420) + 100, 400, float(bend(420)) + 170), 9e6, (1, .74, .42), 14); [lamp((-90, y, H + 80), 3.4e5, (1, .72, .42), 5) for y in (-150, 60, 250)]; [lamp((120, y, 120), 9e5, (1, .80, .58), 16) for y in (-120, 60, 220)]; spot((-40, 290, H + 150), (420, 20, 0), 2.6e7, a=.40); done(G, M, 'port')
# ---------- 三、大坝 ----------
def pylon(g, h=170, c='#7d8488'):
    w = lambda z: 21 * (1 - z / h) ** 1.1 + 3.4; zs = np.linspace(0, h, 9)
    for a, b in zip(zs[:-1], zs[1:]):
        p, q = w(a), w(b); C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for i in range(4): A, B, D = C[i], C[(i + 1) % 4], 0; cyl(g, (A[0] * p, A[1] * p, a), (A[0] * q, A[1] * q, b), 1.3, c, 5); cyl(g, (A[0] * p, A[1] * p, a), (B[0] * q, B[1] * q, b), .8, c, 4); cyl(g, (B[0] * p, B[1] * p, a), (A[0] * q, A[1] * q, b), .8, c, 4)
    for z, l in ((h * .72, 40), (h * .86, 32), (h * .98, 22)): [cyl(g, (0, 0, z + 4), (s * l, 0, z), 1.2, c, 5) for s in (-1, 1)]; [cyl(g, (0, 0, z - 6), (s * l, 0, z), 1., c, 4) for s in (-1, 1)]; [cyl(g, (s * l, 0, z), (s * l, 0, z - 11), 1.8, '#4a3a34', 8) for s in (-1, 1)]
    return [(s * l, 0, z - 11) for z, l in ((h * .72, 40), (h * .86, 32), (h * .98, 22)) for s in (-1, 1)]
def pine(t, h, sd):
    r = np.random.default_rng(sd); cyl(t['wood'], (0, 0, 0), (0, 0, h), h * .018, '#3a2f28', 6)
    for i in range(9):
        q = i / 9; z = h * (.16 + .8 * q); R_ = h * .25 * (1 - q) ** .8 + 1.5; n = 14; a = np.arange(n) / n * 6.283 + r.random(); rr = R_ * (.72 + .5 * r.random(n)); V = np.vstack([np.c_[rr * np.cos(a), rr * np.sin(a), z - h * .055 - rr * .22], [[0, 0, z + h * .07]]]); t['leaf'].add(V, [(j, (j + 1) % n, n) for j in range(n)], lin('#2c3a34') * R(.8, 1.2)); V2 = V * (.86, .86, 1) + (-.6, -.6, 1.8); t['snow'].add(V2, [(j, (j + 1) % n, n) for j in range(n) if (j + i) % 4], lin('#d5dde6'))
def dam():
    G, M = start(); road = lambda x: 78 + 14 * np.sin(np.asarray(x) / 210)
    hf = lambda x, Y: (fbm(x * .013, Y * .018) * 7 + fbm(x * .05, Y * .06, 0, 4) * 1.8) * pp(Y) * ss(24, 60, np.abs(Y - road(x)) + 14) + 9 * (1 - ss(0, 60, x)) * ss(60, 130, np.abs(Y - 60)) - 30 * ss(214, 246, Y) + 1.2 * np.sin(Y * .42) * (1 - ss(20, 44, np.abs(Y - road(x))))
    def col(x, Y): n2, n3 = fbm(x * .04, Y * .06, 0, 22), fbm(x * .2, Y * .24, 0, 23); d = np.abs(Y - road(x)); c = mx(L3('#cfd8e2'), L3('#b4c0cd'), ss(-.1, .5, n2)); rut = (1 - ss(28, 46, d + 9 * n2)) * (.45 + .4 * ss(-.2, .4, np.sin(Y * .42) + n3)); c = mx(c, L3('#6a625a'), rut); c = mx(c, L3('#58534d'), ss(.5, .75, n2 + .2 * n3) * .7); return c * (1 + .07 * n3)[..., None]
    ground(G['snow'], col, hf); xs, ys = np.arange(-420, 1000, 4.), np.arange(222, 330, 2.6); X, Y = np.meshgrid(xs, ys, indexing='ij'); fo = ss(.1, .55, fbm(X * .02, Y * .07, 0, 31)); V, F = grid(X, Y, bend(Y) - 15 + 2.4 * fbm(X * .04, Y * .12, 0, 3)); G['water'].add(V, F, mx(L3('#24404c'), L3('#b9cbd2'), fo).reshape(-1, 3))
    # 大坝：整面混凝土墙，六道闸门，两道开着往外泄水
    Yd = 540.; x0, x1, hd = X_(196, Yd), X_(860, Yd), 236.; zb = float(bend(Yd)) - 24; A, B = np.meshgrid(np.linspace(0, 1, 170), np.linspace(0, 1, 60), indexing='ij'); X = x0 + (x1 - x0) * A; Z = zb + hd * B; Yy = Yd + 46 * np.sin(A * math.pi) - 74 * (1 - B) ** 1.6 + 1.2 * fbm(X * .02, Z * .05, 0, 5); n1 = fbm(X * .06, Z * .008, 0, 41); c = mx(L3('#8e8c86'), L3('#5e5e5c'), ss(-.05, .6, n1)); c = c * np.where((Z % 26 < 1.4) | (X % 44 < 1.2), .72, 1.)[..., None]; V, F = grid(X, Yy, Z); G['conc'].add(V, F, c.reshape(-1, 3))
    yt = lambda x: Yd + 46 * math.sin((x - x0) / (x1 - x0) * math.pi); T = np.arange(x0, x1, 30.)
    for a in T: y = yt(a + 15); blk(G['conc'], (a, y - 10, zb + hd - 4), (a + 30.4, y + 30, zb + hd + 6), '#9a978f', .03, 2); blk(G['snow'], (a, y - 9, zb + hd + 6), (a + 30, y + 28, zb + hd + 9), '#dbe3ec', .3, 3); [cyl(G['iron'], (a + q, y - 9, zb + hd + 6), (a + q, y - 9, zb + hd + 17), .9, '#55585a', 4) for q in (0, 10, 20)]; cyl(G['iron'], (a, y - 9, zb + hd + 16), (a + 30, y - 9, zb + hd + 16), .9, '#55585a', 4)
    for i in range(6):
        a = x0 + 210 + 58 * i; y = yt(a + 20); blk(G['conc'], (a - 9, y - 30, zb + hd * .52), (a, y + 6, zb + hd + 34), '#8b8880', .04, 3); blk(G['conc'], (a - 9, y - 30, zb + hd + 34), (a + 50, y + 6, zb + hd + 42), '#908d85', .04, 3); blk(G['snow'], (a - 9, y - 30, zb + hd + 42), (a + 50, y + 6, zb + hd + 45), '#dbe3ec', .3, 3); op = i in (1, 2); blk(G['paint'], (a, y - 12, zb + hd * (.86 if op else .56)), (a + 49, y - 6, zb + hd * (1.12 if op else .98)), '#7a3f30', .03, 3)
        if op:       # 水柱
            u = np.linspace(0, 1, 60); w = np.linspace(-1, 1, 26); U, W_ = np.meshgrid(u, w, indexing='ij'); V, F = grid(a + 24 + W_ * (22 + 16 * U) + 2.4 * fbm(U * 7, W_ * 3, i), y - 14 - 92 * U ** .8 - 5 * (1 - W_ ** 2) + 5 * fbm(W_ * 7, U * 3, i, 6), zb + hd * .80 - hd * .84 * U ** 1.7); G['snow'].add(V, F, np.repeat((lin('#aebfc9') * (1.0 + .28 * fbm(w * 9, 0, i, 5))[:, None])[None], 60, 0).reshape(-1, 3));
            for q in range(46): s = R(8, 24); V, F = stone((s, s, s * .8), 1., 4, .3, q); G['snow'].add(V + (a + 24 + R(-46, 46), y - 104 + R(-18, 14), zb + R(-8, 22)), F, lin('#c9d5dc') * R(.8, 1.1))
    blk(G['conc'], (x0 + 30, yt(x0 + 90) - 120, zb - 8), (x0 + 176, yt(x0 + 90) - 60, zb + 62), '#807d76', .02, 4); blk(G['snow'], (x0 + 28, yt(x0 + 90) - 122, zb + 62), (x0 + 178, yt(x0 + 90) - 58, zb + 67), '#dbe3ec', .3, 4); [blk(G['win'], (x0 + 42 + 17 * i, yt(x0 + 90) - 121.4, zb + 20), (x0 + 52 + 17 * i, yt(x0 + 90) - 119, zb + 46), '#ffbe72') for i in range(8)]      # 厂房，亮着灯
    # 雪山
    ys = np.geomspace(900, 2300, 70); xs = np.linspace(-700, 1500, 330); Q, Y = np.meshgrid(xs, ys, indexing='ij'); X = Q - AX * Y; q = np.abs(noise(Q * .0052, Y * .0012, 0, 3)); rid = 1 - q; hh = 215 * ss(900, 1700, Y) * (.25 + .9 * rid ** 2.2) * (1 + .3 * fbm(Q * .02, Y * .006, 0, 5)) * (.62 + .38 * ss(150, 520, Q)); sl = np.abs(np.gradient(hh, axis=0)) * .5 + .4 * fbm(Q * .03, Y * .02, 0, 7); c = mx(L3('#b9c6d6'), L3('#4c5664'), ss(.62, 1.5, sl)); V, F = grid(X, Y, sy(Y) - BY * Y + hh); G['snow'].add(V, F, c.reshape(-1, 3))
    for i in range(130):
        sx, Y = R(-300, 860), R(300, 520) if i % 2 else R(330, 880);
        if 180 < sx and Y > 330: continue
        with On(G, sx, Y, .9 * float(pp(Y)) ** .35, 0, -14 if Y < 420 else -4) as t: pine(t, R(70, 120), i)
    P = []
    for sx, Y, s in ((250, 236, 1.05), (520, 232, 1.05), (800, 236, 1.05)):
        with On(G, sx, Y, s, .2, -8) as t: E = pylon(t['iron'])
        P.append([np.array((X_(sx, Y), Y, float(bend(Y)) - 8)) + rot(0, 0, .2) @ np.array(e) * s for e in E])
    for a, b in zip(P[:-1], P[1:]):
        for p, q in zip(a, b): t = np.linspace(0, 1, 26); v = np.outer(1 - t, p) + np.outer(t, q); v[:, 2] -= 72 * t * (1 - t); tb(G['iron'], v, .55, lin('#202326'), 4)
    # 墙：坝肩的混凝土挡墙，积着雪
    wallbox(G, '#85837d')
    for y in np.arange(-330, 300, 63):
        for z in (0, 66, 132): slab(G['conc'], (-1, y + .8, z + .8), fr((0, 1, 0), (0, 0, 1)), 61.4, 64.4 if z < 130 else 62, 3.6, pick(CONC), .03, 5, .006)
        blk(G['conc'], (0, y - 6, 0), (17, y + 6, 150), '#7a7872', .05, 4, .01); V, F = stone((20, 15, 9), .7, 5, .1, int(y)); G['snow'].add(V + (8, y, 152), F, lin('#dde5ee'))
    blk(G['snow'], (-456, -330, H - 3), (-20, 304, H + 2.4), '#c4cedb', .02, 6, .004); blk(G['conc'], (-20, -330, H - 2), (2, 304, H + 13), '#8f8c85', .06, 6, .01); [G['snow'].add((lambda v, f: v + (-9, y, H + 14.5))(*stone((23, 30, 6), .8, 5, .12, int(y) + 400)), stone((23, 30, 6), .8, 5, .12, 1)[1], lin('#e2e9f1')) for y in np.arange(-320, 300, 27)]
    # 电磁炮：两根方导轨，后头一排电容柜；激光炮：圆转塔
    t = {k: Geo() for k in G}; lathe(t['iron'], (0, 0, 0), [(0, 36), (8, 36), (9, 30), (15, 30)], '#4d5256', 36); blk(t['gun'], (-62, -21, 15), (30, 21, 50), '#8d979c', .05, 4); t2 = Geo(); blk(t2, (0, -12, 2), (196, -3.6, 25), '#6a747a', .04, 3); blk(t2, (0, 3.6, 2), (196, 12, 25), '#6a747a', .04, 3); [blk(t2, (x, -15, -1), (x + 7, 15, 28), '#3f4549', .06, 3) for x in np.arange(6, 190, 21)]; t['gun'].merge(t2, rot(0, -.07, 0), (22, 0, 20)); g3 = Geo(); blk(g3, (4, -2.6, 9), (199, 2.6, 18), lin('#5ab4ff') * .16); t['beam'].merge(g3, rot(0, -.07, 0), (22, 0, 20)); [G[k].merge(v, None, (-70, -66, H + 2)) for k, v in t.items() if v.n]
    for i in range(4): blk(G['paint'], (-196, -118 + 27 * i, H + 1), (-164, -95 + 27 * i, H + 50), '#5a6a70', .04, 4); blk(G['snow'], (-197, -119 + 27 * i, H + 50), (-163, -94 + 27 * i, H + 54), '#dbe3ec', .4, 4); blk(G['beam'], (-163.6, -112 + 27 * i, H + 36), (-163, -101 + 27 * i, H + 40), lin('#58c8ff') * .1); tb(G['rub'], [(-164, -107 + 27 * i, H + 8), (-140, -100 + 24 * i, H + 4), (-110, -76 + 6 * i, H + 5)], 2.4, lin('#1b1c1d'), 8)
    t = {k: Geo() for k in G}; lathe(t['iron'], (0, 0, 0), [(0, 25), (22, 22), (24, 27), (30, 27)], '#555b5f', 32); [blk(t['gun'], (-14, s * 21 - 5, 30), (14, s * 21 + 5, 66), '#a9b0b2', .12, 4) for s in (-1, 1)]; tb(t['gun'], [(-26, 0, 58), (-24, 0, 58), (24, 0, 56), (26, 0, 56), (30, 0, 56)], [9, 17, 17.5, 15.5, 15.5], lin('#b6bdbf'), 28); tb(t['glass'], [(30, 0, 56), (31, 0, 56)], 13.5, lin('#0f2c33'), 28); [G[k].merge(v, None, (-46, 208, H + 2)) for k, v in t.items() if v.n]
    clutter(G, 2)
    a, b = np.array((-15, 208, H + 58.)), np.array((372, 58, 28.)); tb(G['beam'], [a, b], 1.5, lin('#ff5a4a') * .8, 8);
    [blk(G['iron'], (30, y, 0), (33, y + 3, 40), '#6c6f70', .1, 2) for y in np.arange(-190, 200, 42)]; [cyl(G['beam'], (31, y, z), (31, y + 42, z), .45, lin('#7cc8ff') * .14, 4) for y in np.arange(-190, 160, 42) for z in (14, 25, 36)]
    for i in range(130): x, Y = R(40, 980), R(-200, 210); s = R(3, 15) * R(.4, 1.); V, F = stone((s * 1.5, s * 1.3, s * .9), .6, 4, .14, i); W = rot(0, 0, R(0, 6)).T; G['soil'].add(V @ W + (x, Y, float(hf(x, Y)) + s * .15), F, pick(['#5b5a58', '#4a4a4b'])); V, F = stone((s * 1.35, s * 1.15, s * .4), .9, 4, .12, i); G['snow'].add(V @ W + (x, Y, float(hf(x, Y)) + s * .55), F, lin('#dde5ee'))
    x, Y = rng.uniform(60, 980, 1500), rng.uniform(-200, 210, 1500); k = np.abs(Y - road(x)) > 46; x, Y = x[k], Y[k]; TH.blades(G['grass'], np.c_[x, Y, hf(x, Y) + bend(Y) - .5], 9, .4, ['#8d8260', '#76694a', '#9a8a64'], .35, 4)
    SC.car(G, (690, 196, float(hf(690, 196))), .2, '#5a6e78'); blk(G['snow'], (662, 180, float(hf(690, 196)) + 30), (716, 214, float(hf(690, 196)) + 38), '#dde5ee', .7, 6)
    horde(820, (-190, 196), lambda x, Y: np.interp(x, [44, 90, 220, 520, 1000], [.85, .9, .55, .85, 1]) * (.35 + .65 * math.exp(-((Y - float(road(x))) / 84) ** 2)), lambda x, Y: float(hf(x, Y)), 6, 1.05); one('z_iron', 480, 110, 0, 150, 1.1); one('z_armor', 260, -10, 0, 44); one('z_brute', 330, -70, 0, 56); one('z_armor', 392, 40, 0, 44)
    rats([(14, -40, -190), (3, -36, -150), (9, -40, 2), (0, -36, 44), (6, -40, 88), (12, -36, 130), (5, -38, 280), (17, -210, 60), (8, -200, 240)])
    light(.42, (.48, .64, 1.), 1.5, (.70, .82, 1.), (-.5, -.42, .76), .15); [lamp((-90, y, H + 84), 1.5e5, (1, .70, .38), 5) for y in (-160, 60, 264)]; lamp((x0 + 110, yt(x0 + 90) - 170, zb + 40), 4e6, (1, .66, .34), 12); lamp((360, 56, 46), 9e5, (1, .30, .2), 8); [lamp((44, y, 24), 1.6e5, (.45, .75, 1.), 6) for y in (-130, 0, 130)]; spot((-40, 290, H + 150), (560, 70, 0), 2.8e7, (.92, .96, 1.), .36); done(G, M, 'dam')
def goods():
    """贸易站样张里三样新货的小图标：奶酪、熏鱼、钢芯弹"""
    G, M = start(); M['cheese'] = mat('奶酪', .55, .25, .5, .08, grime=.08); M['fish'] = mat('鱼', .38, .3, .5, .2, grime=.25, stretch=(.4, 1, 1)); M['brass'] = mat('铜', .28, .1, .3, .1, grime=.15, metal=.85); M['tip'] = mat('弹头', .35, .1, .3, .1, grime=.1, metal=.5); G = {k: Geo() for k in ('cheese', 'fish', 'brass', 'tip', 'wood')}
    # 奶酪：切下来的一角，侧面有眼
    r = np.random.default_rng(2); n = 90; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, 50), indexing='ij'); holes = [(r.uniform(.08, .94), r.uniform(.12, .86), r.uniform(.05, .12)) for _ in range(9)]; dep = sum(.0 + 5 * np.sqrt(np.clip(1 - (((u - a) * 1.5) ** 2 + (v - b) ** 2) / c ** 2, 0, 1)) * c * 9 for a, b, c in holes); V, F = grid(-34 + 74 * u, -14 - 4 * u + dep, 34 * v); G['cheese'].add(V, F, lin('#f2c24e') * np.where(dep[..., None] > .1, .82, 1.).reshape(-1, 1))
    T = np.array([(-34, -14, 34), (40, -18, 34), (26, 34, 34), (-34, -14, 0), (40, -18, 0), (26, 34, 0)], float); G['cheese'].add(T[[0, 1, 2]], [(0, 1, 2)], lin('#f7d06a')); a = np.linspace(0, 1, 20); A, B = np.meshgrid(a, np.linspace(0, 1, 12), indexing='ij'); V, F = grid(40 - 14 * A + 7 * np.sin(A * math.pi), -18 + 52 * A, 34 * B); G['cheese'].add(V, F, lin('#c4702a'))
    # 熏鱼：两条并排
    for k, (dx, dz) in enumerate(((0, 0), (8, 17))):
        s_, a = np.meshgrid(np.linspace(0, 1, 70), np.linspace(0, 2 * math.pi, 40), indexing='ij'); h = 11.5 * np.sin(np.clip(s_ * 1.03, 0, 1) * math.pi) ** .62 * (1 - .35 * s_) + .8; V, F = grid(200 + dx - 40 + 74 * s_, 4 + k * 7 + h * .55 * np.sin(a), 13 + dz + h * np.cos(a)); c = mx(L3('#b8702c'), L3('#5a3018'), ss(-.2, .9, np.cos(a) + .25 * np.sin(s_ * 60))); G['fish'].add(V, F, c.reshape(-1, 3))
        for sg in (-1, 1): P = np.array([(200 + dx + 31, 4 + k * 7, 13 + dz), (200 + dx + 52, 4 + k * 7, 13 + dz + sg * 14), (200 + dx + 45, 4 + k * 7, 13 + dz)], float); G['fish'].add(P, [(0, 1, 2)], lin('#6a3a1c'))
        V, F = stone((4.4, 2, 4.4), 1, 5, 0); G['tip'].add(V + (200 + dx - 31, -1 + k * 7 - 2.5, 16 + dz), F, lin('#1a1512')); tb(G['wood'], [(200 + dx + 24, 0 + k * 7, 13 + dz - 8), (200 + dx + 24, 0 + k * 7, 13 + dz + 8)], 1.6, lin('#c9b48a'), 8)
    # 钢芯弹：三发，弹尖涂绿
    for i, (x, y) in enumerate(((-17, 8), (0, 0), (17, -8))):
        lathe(G['brass'], (400 + x, y, 0), [(0, 7.4), (2, 7.4), (2.4, 6.2), (3.4, 6.2), (4, 7.2), (34, 6.9), (39, 4.6), (45, 4.5)], '#c9923c', 30); lathe(G['tip'], (400 + x, y, 45), [(0, 4.3), (8, 4.1), (16, 2.7)], '#a8a39a', 26); lathe(G['tip'], (400 + x, y, 61), [(0, 2.7), (5, 1.5), (7.6, .2)], '#3f7a3c', 26)
    [v.obj('货_' + k, M[k]) for k, v in G.items() if v.n]; sky(.9, 3.2, (-.5, -.6, .7), .4)
    for n, x in (('cheese', 0), ('fish', 200), ('core', 400)): shoot('gd_' + n, (x - 52, -26, x + 60, 76), 2.4, 64)
def cars():
    """通关以后搬家坐的火车：机车、客车、平板（空的，炮由 tools/plan/mapsbuild.py 拿游戏里现成的图摆上去）、货车，各一张"""
    G, M = start(); W = 24
    def truck(t, x, n=2, r=8.5):
        for i in range(n):
            for sg in (-1, 1): cyl(t['iron'], (x + (i - (n - 1) / 2) * 21, sg * 15, r), (x + (i - (n - 1) / 2) * 21, sg * 19, r), r, '#4a4643', 26); cyl(t['iron'], (x + (i - (n - 1) / 2) * 21, sg * 19, r), (x + (i - (n - 1) / 2) * 21, sg * 20.5, r), r * .45, '#7a726a', 16)
        blk(t['iron'], (x - 11 * n, -20, 9), (x + 11 * n, 20, 15), '#3a3735', .1, 4)
    def bed(t, L, c='#4a4440'): blk(t['iron'], (-L / 2, -W + 2, 15), (L / 2, W - 2, 21), c, .05, 4); [blk(t['iron'], (sg * (L / 2 + 7) - 7, -3, 15), (sg * (L / 2 + 7) + 7, 3, 20), '#2f2c2a', .1, 2) for sg in (-1, 1)]; [cyl(t['iron'], (sg * L / 2, y, 19), (sg * (L / 2 + 6), y, 19), 3.4, '#55504b', 14) for sg in (-1, 1) for y in (-15, 15)]
    def loco(t):
        truck(t, -52, 2, 10); truck(t, 52, 2, 10); bed(t, 176); c = '#5d6b46'; blk(t['paint'], (-86, -W + 5, 21), (34, W - 5, 62), c, .06, 5); blk(t['paint'], (34, -W + 1, 21), (72, W - 1, 80), c, .05, 5); blk(t['paint'], (72, -W + 5, 21), (90, W - 5, 52), c, .12, 5); blk(t['paint'], (30, -W - 1, 80), (76, W + 1, 84), '#4d5a3c', .3, 5); [blk(t['glass'], (x, -W + .4, 56), (x + 13, -W + 2, 72), '#1d2a2e', .1, 2) for x in (38, 55)]; [[blk(t['iron'], (-80 + 14 * i, -W + 4, 28 + 5 * j), (-69 + 14 * i, -W + 5.6, 30.6 + 5 * j), '#3f4a32', .1, 1) for j in range(5)] for i in range(7)]
        blk(t['paint'], (-86, -W + 4.2, 46), (90, -W + 5.4, 51), '#c08a2c', .1, 2); [cyl(t['iron'], (x, 0, 62), (x, 0, 72), 4.6, '#3a3735', 16) for x in (-58, -14)]; [cyl(t['beam'], (90, y, 40), (91.4, y, 40), 3.6, lin('#ffd890') * .12, 16) for y in (-12, 12)]; [bag(t['bag'], (-76 + 19 * i, -4, 66), 1.57) for i in range(3)]; tb(t['iron'], [(-86 + 4 * i, -W + 1, 34 + 0 * i) for i in range(31)], .8, lin('#8a8378'), 5); [cyl(t['iron'], (-86 + 24 * i, -W + 1, 21), (-86 + 24 * i, -W + 1, 34), .7, '#8a8378', 5) for i in range(6)]
    def coach(t):
        truck(t, -58); truck(t, 58); bed(t, 176); blk(t['paint'], (-88, -W, 21), (88, W, 70), '#7a3f32', .04, 6); A, B = np.meshgrid(np.linspace(-90, 90, 30), np.linspace(-1, 1, 20), indexing='ij'); V, F = grid(A, B * (W + 2), 68 + 12 * (1 - B ** 2) ** .6); t['paint'].add(V, F, lin('#4c4844')); blk(t['paint'], (-88, -W - .8, 36), (88, -W + .6, 39), '#c9b48a', .1, 2)
        for i in range(7): on_ = i in (1, 2, 4); blk(t['win'] if on_ else t['glass'], (-76 + 21 * i, -W - .7, 44), (-61 + 21 * i, -W + .8, 62), '#ffbe72' if on_ else '#1d2a2e', .1, 2)
        [slab(t['paint'], (-76 + 21 * i, -W - 1.4, 43), fr((1, 0, R(-.03, .03)), (0, 0, 1)), 17, 11, 1.2, pick(PAINT), .1, 3, .01) for i in (0, 3, 6)]; pipe(t['iron'], (30, 0, 78), (30, 0, 96), 2.6, '#4a4643'); lathe(t['iron'], (30, 0, 95), [(0, 5), (4, 1)], '#4a4643', 12)
    def flat(t):
        truck(t, -58); truck(t, 58); bed(t, 176); [plank(t['wood'], (-88 + 8 * i, -W, 22), (-88 + 8 * i, W, 22), 7.4, 2.4, pick(WOOD), UP, i, 3) for i in range(23)]; [cyl(t['iron'], (x, -W, 22), (x + dx, -W + 12, 40), .8, '#2c2a28', 5) for x, dx in ((-84, 12), (-14, -12), (18, 10), (72, -10))]
    def boxcar(t):
        truck(t, -58); truck(t, 58); bed(t, 176); blk(t['wood'], (-86, -W + 2, 21), (86, W - 2, 74), '#5f4634', .02, 4); [plank(t['wood'], (-86, -W + 1, 24 + 5 * j), (86, -W + 1, 24 + 5 * j), 4.6, 2, pick(['#7a4a36', '#6d4030', '#84513b']), (0, -1, 0), j, 6) for j in range(10)]; [plank(t['iron'], (x, -W - .6, 21), (x, -W - .6, 74), 4, 2.4, lin('#4a3d36'), (0, -1, 0), 1, 3) for x in (-84, -52, -24, 24, 52, 84)]; A, B = np.meshgrid(np.linspace(-89, 89, 30), np.linspace(-1, 1, 20), indexing='ij'); V, F = grid(A, B * (W + 1), 74 + 8 * (1 - B ** 2) ** .7); t['paint'].add(V, F, lin('#55504b')); blk(t['wood'], (-20, -W - 1.8, 22), (20, -W + .4, 72), '#2b211a', .02, 2); [crate(t, (x, -W + 2, z), (17, 10, 11), 0, k) for x, z, k in ((-9, 23, '#8a7257'), (9, 23, '#6c6443'), (-6, 35, '#7a5a3c'), (9, 35, '#8a7257'), (-1, 47, '#6c6443'))]
    for i, f in enumerate((loco, coach, flat, boxcar)): t = {k: Geo() for k in G}; f(t); [G[k].merge(v, None, (i * 400, 0, 0)) for k, v in t.items() if v.n]
    [v.obj('车_' + k, M[k], smooth=k not in ('win', 'beam')) for k, v in G.items() if v.n]; sky(.85, 3., (-.4, -.65, .65), .4)
    for i, n in enumerate(('loco', 'coach', 'flat', 'box')): shoot('tr_' + n, (i * 400 - 112, -24, i * 400 + 112, 116), 2.4, 64, by=.42, ax=.0)
if '--' in sys.argv: [globals()[a]() for a in sys.argv[sys.argv.index('--') + 1:]]
