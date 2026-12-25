"""房子、树、草、桥这些会反复摆的东西。g 是一组 Geo：wall 墙皮、stone 石头、wood 木头、tile 瓦、win 亮着的窗、leaf 叶子、grass 草、metal 铁"""
from kit import *
def geos(): return {k: Geo() for k in ('wall', 'stone', 'wood', 'tile', 'win', 'leaf', 'grass', 'metal')}
class At:
    """先按自己的坐标攒，再整个缩放、转、挪到位"""
    def __init__(s, g, p, sc=1., az=0.): s.g, s.p, s.sc, s.az, s.t = g, np.asarray(p, float), sc, az, geos()
    def __enter__(s): return s.t
    def __exit__(s, *a):
        M = rot(0, 0, s.az) * s.sc
        for k, v in s.t.items():
            if v.n: s.g[k].merge(v, M, s.p)
R = lambda a, b: a + (b - a) * rng.random()
pick = lambda P, v=.1: lin(P[rng.integers(len(P))]) * R(1 - v, 1 + v)
WOOD = ['#5b4431', '#6a5038', '#4d3a2b', '#74593f']; PLA = ['#b3a68c', '#a5967f', '#aaa090', '#978b78', '#ab967a', '#8f9187', '#a08c7c']; TIL = [['#6b453a', '#785044', '#5c3b32', '#7f5a4c'], ['#55595c', '#64686a', '#494d52', '#6f6f6b'], ['#6a4f3c', '#7a5d46', '#5c4535', '#83674f']]; ST = ['#8d8a80', '#7f7b70', '#9a9284', '#747168', '#86806f']
def box(g, a, b, col, rd=.08, n=2, al=0., ro=0.): a, b = np.asarray(a, float), np.asarray(b, float); V, F = stone(b - a, rd, n, ro, int(rng.integers(1e6))); g.add(V + (a + b) / 2, F, col, al)
def house(t, w=80, d=56, h=46, pitch=.75, along=True, ruin=False, lit=.6, down=0., pal=None, tile=None, chim=1, base=True, shed=False, sd=0):
    """屋脊 along=True 沿 x（正面看见一大片瓦），False 沿 y（正面是山墙）"""
    r = np.random.default_rng(sd * 131 + 7); RR = lambda a, b: a + (b - a) * r.random(); wall = lin((pal or PLA)[r.integers(len(pal or PLA))]) * RR(.9, 1.08); TP = TIL[r.integers(3) if tile is None else tile]; X, Y = w / 2, d / 2; sp = (Y if along else X); rise = sp * pitch; so = lambda z: float(np.clip(.25 + .75 * z / h, 0, 1)) if ruin else 0.
    # 墙：一块块垒，塌了的缺口参差
    step = 3.6; W4 = [((-X, -Y), (X, -Y)), ((X, -Y), (X, Y)), ((X, Y), (-X, Y)), ((-X, Y), (-X, -Y))]
    wins = []
    for k, (a, b) in enumerate(W4):
        a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); u = (b - a) / L; nrm = np.array([u[1], -u[0]]); gable = (k in (1, 3)) if along else (k in (0, 2)); top0 = lambda s: h + (rise * (1 - abs(s / L * 2 - 1)) if gable else 0)
        if not ruin:
            q = np.array([[*a, -down], [*b, -down], [*b, h], [*((a + b) / 2), h + rise], [*a, h]]) if gable else np.array([[*a, -down], [*b, -down], [*b, h], [*a, h]]); n = 26; ss = np.linspace(0, L, n); zz = np.linspace(-down, 1, 14); S, Z = np.meshgrid(ss, np.linspace(0, 1, 16), indexing='ij'); H = np.array([[top0(s)] * 16 for s in ss]); ZZ = -down + (H + down) * Z; o = fbm(S * .08, ZZ * .08, k * 9. + sd, 3) * .5; P = a[None, None] + u * S[..., None] + nrm * o[..., None]; V, F = grid(P[..., 0], P[..., 1], ZZ); t['wall'].add(V, F, wall, np.clip(.16 - V[:, 2] / 60, 0, .16) + .06 * (V[:, 2] > h - 5))
        else:
            for s in np.arange(step / 2, L, step):
                T = top0(s) * np.clip(.62 + .6 * noise(s * .07, k * 3.3 + sd, 0, 5) + .1 * noise(s * .3, k, 0, 6), .16, 1.)
                for z in np.arange(-down + 2, T, 3.8): c = a + u * (s + (1.8 if int(z / 3.8) % 2 else 0)); V, F = stone((step + .2, 4, 3.7), .16, 1, .05, int(r.integers(1e6))); M = rot(0, 0, math.atan2(u[1], u[0])); t['wall'].add(V @ M.T + (*c, z), F, wall * RR(.62, 1.), min(1, so(z) * RR(.6, 1.1)))
        # 窗和门，只做看得见的两面
        if k in (0, 1):
            fl = 2 if h > 44 else 1; nw = max(1, int(L / 26)); fh = h / fl
            for f in range(fl):
                for i in range(nw):
                    s = (i + .5) * L / nw + RR(-1.5, 1.5); z = fh * f + fh * .56; ww, wh = 9, min(13, fh * .5); door = f == 0 and k == 0 and i == sd % nw; c = a + u * s
                    if door: z, wh, ww = 10.5, 21, 11
                    if ruin and z + wh / 2 > top0(s) * .75: continue
                    M = rot(0, 0, math.atan2(u[1], u[0])); on = r.random() < lit and not ruin and not door; V, F = cube(1); G = t['win'] if on else t['wood']; G.add((V * (ww / 2, .5, wh / 2)) @ M.T + (*(c + nrm * .6), z), F, lin('#ffb255') * RR(.6, 1.1) if on else lin('#453322' if door else '#1a2026'), so(z) * .9)
                    if ruin: V, F = stone((ww + 5, .6, wh + 9), .5, 4, 0); t['wall'].add(V @ M.T + (*(c + nrm * .2), z + 7), F, wall, .97)
                    fr = lin('#5a4a3a') * RR(.8, 1.3); [t['wood'].add((V0 := stone(sz, .1, 1, 0))[0] @ M.T + (*(c + u * ox + nrm * 1.1), z + oz), V0[1], fr, so(z)) for sz, ox, oz in (((ww + 3, 1.6, 1.8), 0, wh / 2 + .6), ((ww + 4, 3, 1.8), 0, -wh / 2 - .8), ((1.6, 1.4, wh), -ww / 2, 0), ((1.6, 1.4, wh), ww / 2, 0), *([] if door else [((.8, 1.2, wh), 0, 0), ((ww, 1.2, .8), 0, 1)]))]
                    if not door and not ruin and sd % 3: sc = lin(['#4f6257', '#5d4a3c', '#48566a'][sd % 3]); [t['wood'].add((V0 := stone((4.6, 1.2, wh + 1), .1, 2, 0))[0] @ M.T + (*(c + u * q * (ww / 2 + 3.2) + nrm * 1.3), z), V0[1], sc * RR(.9, 1.1)) for q in (-1, 1)]
    if base:
        for k in (0, 1):
            a, b = np.array(W4[k][0], float), np.array(W4[k][1], float); L = np.linalg.norm(b - a); u = (b - a) / L; s = 0
            while s < L: q = RR(5, 9); V, F = stone((min(q, L - s) - .5, 3, 7), .45, 3, .08, int(r.integers(1e6))); t['stone'].add(V @ rot(0, 0, math.atan2(u[1], u[0])).T + (*(a + u * (s + q / 2)), 3), F, pick(ST), .1 + so(0) * .5); s += q
            if down > 6: 
                for z in np.arange(-down, 0, 7):
                    s = 0
                    while s < L: q = RR(7, 13); V, F = stone((min(q, L - s) - .5, 4, 6.6), .45, 3, .08, int(r.integers(1e6))); t['stone'].add(V @ rot(0, 0, math.atan2(u[1], u[0])).T + (*(a + u * (s + q / 2)), z + 3), F, pick(ST) * .85, .1); s += q
    # 屋顶
    ov, tw, tl = 5., 4.2, 5.4; Lr = (X if along else Y) + ov; sl = math.hypot(sp, rise); nv = int((sl + ov) / tl); nu = int(2 * Lr / tw)
    for sg in (-1, 1):
        for i in range(nu):
            for j in range(nv):
                if ruin and noise(i * .21 + sd, j * .3, sg * 4, 8) + .25 * noise(i * .9, j * .9, sg, 9) < .34: continue
                s0 = -Lr + (i + .5) * tw; q = (j + .5) * tl; dz = h + rise - q * rise / sl; out = q * sp / sl; an = math.atan2(rise, sp); V, F = cube(1); V = V * (tw / 2 * .93, tl / 2 * 1.18, .55); V = V @ rot(-(an - .1) * -1 if sg > 0 else (an - .1), 0, RR(-.04, .04)).T if False else V @ rot(sg * -(an - .11), 0, RR(-.05, .05)).T; p = np.array([s0, sg * out, dz + 1.3 + RR(-.2, .25) - .5 * math.sin(s0 / Lr * 3.14 + 1.57)]); V = V + p; V = V if along else V[:, [1, 0, 2]] * (1, 1, 1); t['tile'].add(V, F if along else F[:, ::-1], lin(TP[r.integers(4)]) * RR(.8, 1.18), .5 * so(h) if ruin else .1 * r.random())
        for i in range(int(2 * Lr / 11) + 1):
            s0 = -Lr + 2 + i * 11
            if s0 > Lr: break
            if ruin and r.random() < .25: continue
            e = RR(.55, 1.04) if ruin else 1.; p0, p1 = np.array([s0, 0, h + rise - .6]), np.array([s0, sg * (sp + ov) * e, h + rise - .6 - (rise + ov * rise / sp) * e]); f_ = lambda p: p if along else p[[1, 0, 2]]; plank(t['wood'], f_(p0), f_(p1), 2.4, 2.4, pick(WOOD), (0, 0, 1) if abs(rise) < 1e3 else 0, i, 2, al=.93 if ruin else 0)
    if not ruin:
        for i in range(int(2 * Lr / 6)): V, F = stone((6.4, 4.4, 3.2), .8, 3, 0); V = V + (-Lr + 3 + i * 6, 0, h + rise + 1.8); t['tile'].add(V if along else V[:, [1, 0, 2]], F if along else F[:, ::-1], lin(TP[r.integers(4)]) * 1.05)
    for c in range(chim):
        cx, cy = (RR(-.7, .7) * X, sp * .3 * (1 if c else -1)); z1 = h + rise + RR(8, 14); z0 = h * .8; cx, cy = (cx, cy) if along else (cy, cx)
        for z in np.arange(z0, z1, 4.4): V, F = stone((9, 8, 4.2), .2, 2, .05, int(r.integers(1e6))); t['wall'].add(V + (cx, cy, z), F, lin('#80523f') * RR(.8, 1.1), .2 + .5 * ruin)
        V, F = stone((11.5, 10.5, 2.6), .3, 3, .03); t['stone'].add(V + (cx, cy, z1 + 1), F, pick(ST), .2 + .4 * ruin)
        if not ruin: tb(t['tile'], [(cx, cy, z1), (cx, cy, z1 + 7)], 2.2, lin('#8a5240'), 8)
    if ruin:
        V, F = cube(1); t['wood'].add(V * (X - 4, Y - 4, .5) + (0, 0, 2), F, (.02, .018, .017), .8)
        for i in range(60): s = RR(2.5, 8); V, F = stone((s * 1.4, s, s * .8), .5, 3, .14, i); q = RR(0, 6.28); e = RR(.2, 1.35); t['stone' if i % 3 else 'wall'].add(V @ rot(RR(0, 3), RR(0, 3), 0).T + (math.cos(q) * X * e, math.sin(q) * Y * e, s * .3), F, wall * .6 if i % 3 == 0 else pick(ST) * .7, RR(.3, .8))
        for i in range(7): x, y = RR(-X, X), RR(-Y * 1.2, Y); plank(t['wood'], (x, y, RR(0, 4)), (x + RR(-26, 26), y + RR(-14, 14), RR(4, h * .7)), 2.6, 2.6, pick(WOOD), (0, .3, 1), i, 2, al=.92)
def tree(t, H=110, burnt=False, leaves=900, sd=0, spread=.62, col=('#5d6236', '#6f6d3c', '#4c5530', '#7d6f3f'), lean=0.):
    r = np.random.default_rng(sd + 991); tips = []; bark = lin('#54483b')
    def br(p, d, L, w, dep):
        n = 5; P = [p]; q = d
        for i in range(n): q = q + r.normal(0, .13, 3) + (0, 0, .05); q /= np.linalg.norm(q); P.append(P[-1] + q * L / n)
        tb(t['wood'], P, np.linspace(w, w * .62, n + 1), bark * (.8 + .4 * r.random()), 7 if w > 2 else 4, a=.88 if burnt else .05, cap=False)
        if dep == 0 or w < .35: tips.append(P[-1]); return
        if dep < 3: tips.append(P[3])
        for k in range(r.integers(2, 4)): a = r.random() * 6.28; e = q + spread * np.array([math.cos(a), math.sin(a), .25 * r.random()]); br(P[-1 if k < 2 else 3], e / np.linalg.norm(e), L * (.62 + .24 * r.random()), w * .62, dep - 1)
    br(np.array([0., 0, -3]), np.array([lean, 0, 1.]), H * .34, H * .038, 5); T = np.array(tips)
    if leaves and not burnt:
        n = leaves; c = T[r.integers(len(T), size=n)] + r.normal(0, H * .055, (n, 3)); s = H * .017 * (.6 + .9 * r.random(n)); u = r.normal(0, 1, (n, 3)); u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(u, r.normal(0, 1, (n, 3))); v /= np.linalg.norm(v, axis=1)[:, None]; V = np.stack([c - u * s[:, None], c + v * s[:, None] * .6, c + u * s[:, None], c - v * s[:, None] * .6], 1).reshape(-1, 3); F = np.arange(n * 4).reshape(n, 4); C = np.repeat(np.array([lin(col[i]) for i in r.integers(len(col), size=n)]) * (.7 + .6 * r.random((n, 1))), 4, 0); t['leaf'].add(V, F, C)
def blades(g, P, h, w, cols, lean=.35, k=5, r=rng):
    """P 一堆草根的位置，每处 k 根"""
    n = len(P) * k; B = np.repeat(P, k, 0) + np.c_[r.normal(0, 1.5, (n, 2)) * np.repeat(np.broadcast_to(h, len(P)), k)[:, None] * .16, np.zeros(n)]; H = np.repeat(np.broadcast_to(h, len(P)), k) * (.5 + .8 * r.random(n)); a = r.random(n) * 6.28; d = np.c_[np.cos(a), np.sin(a), np.zeros(n)]; s = np.c_[-np.sin(a), np.cos(a), np.zeros(n)] * np.repeat(np.broadcast_to(w, len(P)), k)[:, None]; l = (r.random(n) * lean * H)[:, None]; m = B + d * l * .3 + np.c_[np.zeros((n, 2)), H * .6]; e = B + d * l + np.c_[np.zeros((n, 2)), H]
    V = np.stack([B - s, B + s, m + s * .7, m - s * .7, e], 1).reshape(-1, 3); i = np.arange(n) * 5; c = np.array([lin(q) for q in cols])[np.repeat(r.integers(len(cols), size=len(P)), k)] * (.7 + .55 * r.random((n, 1))); C = np.repeat(c, 5, 0) * np.tile(np.array([.55, .55, .9, .9, 1.15]), n)[:, None]; g.add(V, np.c_[i, i + 1, i + 2, i + 3], C); g.F.append(np.c_[i + 3, i + 2, i + 4] + g.n - len(V)); g.V.append(np.zeros((0, 3))); g.C.append(np.zeros((0, 4)))
def mats(): return dict(wall=mat('墙皮', .92, .7, .14, .2, .1, 20, .62, stretch=(1, 1, .3)), stone=mat('石', .9, .7, .16, .3, .45, 30, .55), wood=mat('木', .85, .5, .1, .3, 0, grime=.35, grain=.5), tile=mat('瓦', .85, .4, .1, .3, .35, 400, .5, stretch=(1, 1, 1)), win=mat('窗', emit=1.2, grime=0, var=.1, bump=0, soot=1), leaf=mat('叶', .8, 0, .06, .3, grime=0), grass=mat('草', .85, 0, .03, .3, grime=0), metal=mat('铁', .55, .3, .1, .35, grime=.6, metal=.4))
def place(g, tag, M): return [v.obj(f'{tag}_{k}', M[k], smooth=k not in ('win', 'city')) for k, v in g.items() if v.n]
def hide(objs, on=True):
    for o in objs: o.hide_render = on
def lightsoff(M, e=6.):
    S = bpy.context.scene; S.world.node_tree.nodes['Background'].inputs[1].default_value = 0; [bpy.data.objects.remove(o) for o in list(S.objects) if o.type == 'LIGHT']; M['win'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = e
def cut(g, which, n):
    """一组 Geo 按 which(x, Y) 分成 n 组；一件东西整个归一层，成片的草按一根一根分"""
    out = [{k: Geo() for k in g} for _ in range(n)]
    for k, v in g.items():
        if not v.n: continue
        V, C = np.vstack(v.V), np.vstack(v.C); lab = np.concatenate([np.full(len(q), int(which(q[:, 0].mean(), q[:, 1].mean()))) if np.ptp(q[:, 1]) < 60 else which(q[:, 0], q[:, 1]) for q in v.V if len(q)])
        for i in range(n):
            fs = [f[lab[f[:, 0]] == i] for f in v.F if len(f)]; fs = [f for f in fs if len(f)]
            if not fs: continue
            u = np.unique(np.concatenate([f.ravel() for f in fs])); m = np.zeros(len(V), int); m[u] = np.arange(len(u)); o = out[i][k]; o.V, o.C, o.F, o.n = [V[u]], [C[u]], [m[f] for f in fs], len(u)
    return out
def see(vis, hold=()):
    """只拍 vis；hold 自己不拍，挡住的地方留空；别的不拍，影子照投"""
    a, b = {o.name for o in vis}, {o.name for o in hold}
    for o in bpy.context.scene.objects:
        if o.type == 'MESH': o.is_holdout = o.name in b; o.visible_camera = o.name in a or o.name in b
def ypass(name, box, K):
    """每个像素离多远（Y / 1600），切图的时候照它加雾"""
    override('n'); mt = bpy.context.view_layer.material_override; N, L = mt.node_tree.nodes, mt.node_tree.links; e = next(n for n in N if n.type == 'EMISSION'); ge = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], s.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'DIVIDE'; L.new(s.outputs[1], q.inputs[0]); q.inputs[1].default_value = 1600; L.new(q.outputs[0], e.inputs[0]); shoot(name, box, K, 8, raw=True); override(None)
