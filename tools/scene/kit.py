"""搭景用的底子：拿 Blender 在后台把城墙、镇子、田野搭出来，按游戏的斜投影渲成一张张 2D 图。
游戏里 sx = x + 90z，sy = y + 190z；这里 X = x，Z = y（朝上），Y = z * D（往远处）。1 米大约 21 个单位（丧尸 36 高）。"""
import bpy, math, os, sys, json, time
import numpy as np
D = 230.; AX, BY = 90 / D, 190 / D
OUT = os.environ.get('OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'raw')); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
def lin(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
# ---------- 噪声 ----------
def _h(i, j, k, s):
    n = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xFFFFFFFF; n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF; return ((n ^ (n >> 16)) & 0xFFFFFF) / 0xFFFFFF
def noise(x, y=0., z=0., s=0):
    x, y, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float)); i, j, k = (np.floor(v).astype(np.int64) for v in (x, y, z)); a, b, c = x - i, y - j, z - k; a, b, c = (v * v * (3 - 2 * v) for v in (a, b, c)); r = 0
    for di in (0, 1):
        for dj in (0, 1):
            for dk in (0, 1): r = r + _h(i + di, j + dj, k + dk, s) * (a if di else 1 - a) * (b if dj else 1 - b) * (c if dk else 1 - c)
    return r * 2 - 1
def fbm(x, y=0., z=0., s=0, o=4): return sum(noise(np.asarray(x) * 2 ** i, np.asarray(y) * 2 ** i, np.asarray(z) * 2 ** i, s + i * 17) * .5 ** i for i in range(o))
# ---------- 攒网格 ----------
class Geo:
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def add(s, V, F, col=(.5, .5, .5), a=0.):
        V = np.asarray(V, float); F = np.asarray(F, int); s.V.append(V); s.F.append(F + s.n); c = np.asarray(col, float); C = np.empty((len(V), 4)); C[:, :3] = c; C[:, 3] = a; s.C.append(C); s.n += len(V); return s
    def merge(s, g, M=None, t=(0, 0, 0)):
        for V, F, C in zip(g.V, g.F, g.C): s.V.append((V if M is None else V @ np.asarray(M).T) + np.asarray(t)); s.F.append(F + s.n - 0); s.C.append(C)
        s.n += g.n; return s
    def obj(s, name, mat, smooth=True, coll=None):
        V = np.vstack(s.V); C = np.vstack(s.C); me = bpy.data.meshes.new(name); fs = [f for f in s.F if len(f)]; L = np.concatenate([f.ravel() for f in fs]); N = np.concatenate([np.full(len(f), f.shape[1]) for f in fs]); st = np.r_[0, np.cumsum(N)[:-1]]
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(len(L)); me.loops.foreach_set('vertex_index', L.astype(np.int32)); me.polygons.add(len(N)); me.polygons.foreach_set('loop_start', st.astype(np.int32)); me.update(calc_edges=True)
        at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', C.astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.full(len(N), smooth)); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return o
def rot(ax=0, ay=0, az=0):
    c, s = math.cos, math.sin; return np.array([[c(az), -s(az), 0], [s(az), c(az), 0], [0, 0, 1]]) @ np.array([[c(ay), 0, s(ay)], [0, 1, 0], [-s(ay), 0, c(ay)]]) @ np.array([[1, 0, 0], [0, c(ax), -s(ax)], [0, s(ax), c(ax)]])
def upright(t=.34):
    """立着的东西绕自己的底座摆正：斜投影会把越往里的点往右上错，圆口就成了歪椭圆。乘上它就跟从正面稍微俯看一样，圆口是平的椭圆，t 是俯看多少（0 正平视，BY 跟地面一样陡）。只在搁到场上那一步乘一回"""
    return np.array([[1, -AX, 0], [0, 1, 0], [0, t - BY, 1]])
LEAN = .34
def across(G, sy, fn, *a, y0=238):
    """往里走的长东西（桥、栈桥）：照原来的坐标搭好，再把往右错的量改成跟画面高度成正比。远处本来就按高度收小，两边收成一个比例，边就是直的；只留 LEAN 那么一点斜"""
    t = {k: Geo() for k in G}; fn(t, *a)
    for k, v in t.items():
        for V in v.V:
            if len(V): V[:, 0] += LEAN * (sy(V[:, 1]) - sy(y0)) - AX * (V[:, 1] - y0)
        if v.n: G[k].merge(v)
_cube = {}
def cube(n):
    if n not in _cube:
        V, F, k = [], [], 0; t = np.linspace(-1, 1, n + 1); A, B = np.meshgrid(t, t, indexing='ij')
        for ax in range(3):
            for sg in (-1, 1):
                P = np.zeros((n + 1, n + 1, 3)); P[..., ax] = sg; P[..., (ax + 1) % 3] = A; P[..., (ax + 2) % 3] = B; V.append(P.reshape(-1, 3)); i = np.arange(n * (n + 1)).reshape(n, n + 1)[:, :n].ravel() + k; q = np.c_[i, i + n + 1, i + n + 2, i + 1]; F.append(q if sg > 0 else q[:, ::-1]); k += (n + 1) ** 2
        V = np.vstack(V); F = np.vstack(F); u, inv = np.unique(np.round(V, 6), axis=0, return_inverse=True); _cube[n] = (u, inv.reshape(-1)[F])
    return _cube[n]
def stone(size, rd=.35, n=5, rough=.08, seed=0, fr=2.2):
    """圆角的石头、麻袋、木块都从这儿来：方块磨圆再加疙瘩"""
    V, F = cube(n); h = np.asarray(size, float) / 2; r = min(h) * rd; P = V * h; Q = np.clip(P, -(h - r), h - r); d = P - Q; l = np.linalg.norm(d, axis=1)[:, None]; P = np.where(l > 1e-6, Q + d / np.maximum(l, 1e-6) * r, P)
    if rough: m = min(size); nn = P / (np.linalg.norm(P, axis=1)[:, None] + 1e-6); P = P + nn * (fbm(P[:, 0] / m * fr + seed * 3.1, P[:, 1] / m * fr, P[:, 2] / m * fr, seed, 3) * rough * m)[:, None]
    return P, F
def tube(path, rad, seg=8, cap=True, wob=0., seed=0):
    P = np.asarray(path, float); R = np.broadcast_to(np.asarray(rad, float), (len(P),)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; ref = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([1., 0, 0]); V = []
    for p, t, r in zip(P, T, R): a = np.cross(ref, t); a /= np.linalg.norm(a) + 1e-9; b = np.cross(t, a); th = np.arange(seg) / seg * 2 * math.pi; V.append(p + (np.cos(th)[:, None] * a + np.sin(th)[:, None] * b) * r)
    V = np.vstack(V); m = len(P); i = np.arange(m - 1)[:, None] * seg; j = np.arange(seg)[None]; k = (j + 1) % seg; F = np.stack([i + j, i + k, i + seg + k, i + seg + j], -1).reshape(-1, 4)
    if wob: V = V + (fbm(V[:, 0] * .3, V[:, 1] * .3, V[:, 2] * .3, seed)[:, None] * wob) * (V - np.repeat(P, seg, 0)) / np.repeat(np.maximum(R, 1e-6), seg)[:, None]
    if cap: V = np.vstack([V, P[:1], P[-1:]]); a, b = m * seg, m * seg + 1; j = np.arange(seg); k = (j + 1) % seg; e = (m - 1) * seg; F = [F, np.c_[np.full(seg, a), k, j], np.c_[np.full(seg, b), e + j, e + k]]
    else: F = [F]
    return V, F
def tb(g, path, rad, col, seg=8, a=0., **k):
    V, F = tube(path, rad, seg, **k); n0 = g.n; g.add(V, F[0], col, a)
    for f in F[1:]: g.F.append(f + n0); g.V.append(np.zeros((0, 3))); g.C.append(np.zeros((0, 4)))
def grid(X, Y, Z):
    n, m = X.shape; V = np.stack([X, Y, Z], -1).reshape(-1, 3); i = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)[None]).ravel(); return V, np.c_[i, i + m, i + m + 1, i + 1]
def plank(g, a, b, w, t, col, up=(0, 0, 1), seed=0, n=3, rd=.18, rough=.05, al=0.):
    """一根木料：从 a 到 b，宽 w，厚 t"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; l = np.linalg.norm(d); d /= l; u = np.asarray(up, float); s = np.cross(u, d); s /= np.linalg.norm(s); u = np.cross(d, s); V, F = cube(n); h = np.array([l, w, t]) / 2; r = min(h) * rd; P = V * h; Q = np.clip(P, -(h - r), h - r); e = P - Q; q = np.linalg.norm(e, axis=1)[:, None]; P = np.where(q > 1e-6, Q + e / np.maximum(q, 1e-6) * r, P)
    P[:, 1:] += np.c_[noise(P[:, 0] * .06, seed * 1.7, 0, seed), noise(P[:, 0] * .06, seed * 1.7, 5, seed)] * rough * w; g.add((a + b) / 2 + P @ np.stack([d, s, u]), F, col, al)
# ---------- 材质 ----------
def mat(name, rough=.85, bump=.5, scale=.25, var=.35, moss=0., mossz=60., grime=.4, stretch=(1, 1, .35), emit=0., metal=0., soot=1., fine=1.2, grain=0., rust=0., crack=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; P = N['Principled BSDF']; new = lambda k, **v: (lambda n: [setattr(n, a, b) for a, b in v.items()] and n or n)(N.new(k))
    at = new('ShaderNodeAttribute', attribute_name='c'); ge = new('ShaderNodeNewGeometry')
    def nz(sc, det=5, vec=None, ro=.6):
        n = new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ro; L.new(vec or ge.outputs['Position'], n.inputs['Vector']); return n.outputs[0]
    def mr(x, a, b, c=0., d=1.): n = new('ShaderNodeMapRange'); L.new(x, n.inputs[0]); [setattr(n.inputs[i + 1], 'default_value', v) for i, v in enumerate((a, b, c, d))]; return n.outputs[0]
    def ma(op, a, b): n = new('ShaderNodeMath', operation=op); [L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, b))]; return n.outputs[0]
    def mixc(f, a, b, bt='MIX'):
        n = new('ShaderNodeMix', data_type='RGBA', blend_type=bt); L.new(f, n.inputs[0]) if hasattr(f, 'links') else setattr(n.inputs[0], 'default_value', f)
        for i, v in ((6, a), (7, b)): L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', (*v, 1) if len(v) == 3 else v)
        return n.outputs[2]
    def mapv(sc): n = new('ShaderNodeMapping'); L.new(ge.outputs['Position'], n.inputs[0]); n.inputs['Scale'].default_value = sc; return n.outputs[0]
    f1, f2 = nz(scale), nz(scale * 5.3 * fine); g = mr(f1, .3, .72, 1 - var, 1 + var); g2 = mr(f2, .3, .7, 1 - var * .6, 1 + var * .6); k = ma('MULTIPLY', g, g2); cc = new('ShaderNodeCombineColor'); [L.new(k, cc.inputs[i]) for i in range(3)]; col = mixc(1., at.outputs['Color'], cc.outputs[0], 'MULTIPLY')
    if grain: gr = mr(nz(1., 4, mapv((.05 * grain, .9 * grain, .9 * grain))), .35, .65, .72, 1.18); c2 = new('ShaderNodeCombineColor'); [L.new(gr, c2.inputs[i]) for i in range(3)]; col = mixc(1., col, c2.outputs[0], 'MULTIPLY')
    if rust:
        q = mr(ma('ADD', nz(.05, 7, None, .72), ma('MULTIPLY', nz(.33, 5), .22)), .665 - .1 * rust, .72 - .1 * rust, 0, 1); q2 = mr(nz(.05, 7, mapv((1, 1, .12)), .7), .60, .74, 0, .7); q = ma('MAXIMUM', q, q2); col = mixc(q, col, mixc(mr(nz(.4, 6), .38, .62), (.040, .018, .010), (.165, .062, .023)))
    if crack:
        v = new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value = .028; dv = new('ShaderNodeVectorMath', operation='ADD'); nn = new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value = .09; nn.inputs['Detail'].default_value = 5; L.new(ge.outputs['Position'], nn.inputs['Vector']); sc = new('ShaderNodeVectorMath', operation='SCALE'); sc.inputs[3].default_value = 26; L.new(nn.outputs[1], sc.inputs[0]); L.new(ge.outputs['Position'], dv.inputs[0]); L.new(sc.outputs[0], dv.inputs[1]); L.new(dv.outputs[0], v.inputs['Vector']); col = mixc(ma('MULTIPLY', mr(v.outputs[0], .004, .022, 1, 0), mr(nz(.03, 2), .45, .6, 0, crack)), col, (.03, .027, .024))
    if grime: gm = mr(nz(scale * .55, 6, mapv(stretch), .7), .47, .68, 0, grime); col = mixc(gm, col, (.035, .03, .026))
    if moss:
        se = new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Normal'], se.inputs[0]); sp = new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], sp.inputs[0]); hz = mr(sp.outputs[2], mossz * .2, mossz, .16, -.12); w = ma('ADD', ma('ADD', nz(scale * .8, 6), hz), ma('MULTIPLY', se.outputs[2], .16)); w = mr(w, .60, .70, 0, moss); col = mixc(w, col, mixc(nz(scale * 6), (.045, .062, .018), (.125, .135, .040)))
    if soot: col = mixc(at.outputs['Alpha'], col, (.012, .011, .011))
    L.new(col, P.inputs['Base Color']); P.inputs['Roughness'].default_value = rough; P.inputs['Metallic'].default_value = metal
    if rust: L.new(mr(q, 0, 1, rough, .95), P.inputs['Roughness']); L.new(mr(q, 0, 1, metal, .1), P.inputs['Metallic'])
    if bump: b = new('ShaderNodeBump'); b.inputs['Strength'].default_value = min(1, bump); b.inputs['Distance'].default_value = 1.2 * max(1, bump); L.new(ma('ADD', ma('MULTIPLY', f1, .7), ma('MULTIPLY', f2, .5)), b.inputs['Height']); L.new(b.outputs[0], P.inputs['Normal'])
    if emit: L.new(at.outputs['Color'], P.inputs['Emission Color']); P.inputs['Emission Strength'].default_value = emit
    return m
# ---------- 渲染 ----------
def begin():
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    S.cycles.device = 'GPU'; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 5; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; return S
def sky(k=1., key=2.2, kd=(-.55, -.35, .76), ang=.5):
    S = bpy.context.scene; b = S.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.86, .93, 1., 1); b.inputs[1].default_value = k
    for o in [o for o in S.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    if key: l = bpy.data.lights.new('k', 'SUN'); l.energy = key; l.angle = ang; l.color = (1, .95, .86); o = bpy.data.objects.new('k', l); S.collection.objects.link(o); from mathutils import Vector; o.rotation_euler = Vector(kd).to_track_quat('Z', 'Y').to_euler()
def shoot(path, box, K, spp=48, ax=AX, by=BY, tiles=1, raw=False, ss=1.2, shift=(0, 0)):
    """box = (sx0, sy0, sx1, sy1) 游戏坐标；K 每单位几个像素。正交相机沿投影的方向看，拍完再把图拉正"""
    from mathutils import Matrix
    S = bpy.context.scene; S.view_settings.view_transform = 'Raw' if raw else 'Standard'; S.cycles.samples = spp; S.cycles.use_denoising = not raw; S.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
    f = np.array([-ax, 1, -by]); f /= np.linalg.norm(f); r = np.array([1, ax, 0]) / math.hypot(1, ax); u = np.cross(r, f); cam = S.camera
    if not cam: c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.clip_start = 1; c.clip_end = 20000; cam = bpy.data.objects.new('c', c); S.collection.objects.link(cam); S.camera = cam
    x0, y0, x1, y1 = box; W, H = round((x1 - x0) * K), round((y1 - y0) * K); out = np.zeros((H, W, 4), np.float32); t0 = time.time(); KK = K * ss
    for t in range(tiles):
        a, b = round(W * t / tiles), round(W * (t + 1) / tiles); X0, X1 = x0 + a / K - 3, x0 + b / K + 3; c = np.array([[X, Y] for X in (X0, X1) for Y in (y0 - 3, y1 + 3)]) - np.asarray(shift); pr = r[0] * c[:, 0]; pu = u[0] * c[:, 0] + u[2] * c[:, 1]; w, h = pr.max() - pr.min(), pu.max() - pu.min(); S.render.resolution_x, S.render.resolution_y = int(w * KK) + 1, int(h * KK) + 1; S.render.resolution_percentage = 100
        cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = S.render.resolution_x / KK; o = r * (pr.min() + pr.max()) / 2 + u * (pu.min() + pu.max()) / 2 - f * 6000; cam.matrix_world = Matrix(((r[0], u[0], -f[0], o[0]), (r[1], u[1], -f[1], o[1]), (r[2], u[2], -f[2], o[2]), (0, 0, 0, 1)))
        tmp = os.path.join(OUT, f'_t{os.getpid()}.png'); S.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp); im.colorspace_settings.name = 'Non-Color'; w_, h_ = im.size; px = np.empty(w_ * h_ * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h_, w_, 4); bpy.data.images.remove(im); os.remove(tmp); px[..., :3] *= px[..., 3:]
        i = np.arange(a, b) + .5; j = np.arange(H) + .5; SX, SY = np.meshgrid(x0 + i / K - shift[0], y1 - j / K - shift[1]); U = (r[0] * SX - (pr.min() + pr.max()) / 2) * KK + w_ / 2 - .5; Vv = (u[0] * SX + u[2] * SY - (pu.min() + pu.max()) / 2) * KK + h_ / 2 - .5
        U = np.clip(U, 0, w_ - 1.001); Vv = np.clip(Vv, 0, h_ - 1.001); iu, iv = U.astype(int), Vv.astype(int); fu, fv = (U - iu)[..., None].astype(np.float32), (Vv - iv)[..., None].astype(np.float32)
        out[:, a:b] = (px[iv, iu] * (1 - fu) + px[iv, iu + 1] * fu) * (1 - fv) + (px[iv + 1, iu] * (1 - fu) + px[iv + 1, iu + 1] * fu) * fv
    out[..., :3] /= np.maximum(out[..., 3:], 1e-5); save(path, out); print('渲好', os.path.basename(path), W, H, round(time.time() - t0, 1), '秒', flush=True); return out
def save(path, a):
    np.save(os.path.join(OUT, path + '.npy'), np.clip(a, 0, 1).astype(np.float16))
def override(kind):
    """整场换成一种纯发光的材质：'n' 出朝向，'w' 出白的（做蒙版），None 换回来"""
    L = bpy.context.view_layer
    if not kind: L.material_override = None; return
    m = bpy.data.materials.new('ov'); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); K.new(e.outputs[0], o.inputs[0])
    if kind == 'n':
        g = N.new('ShaderNodeNewGeometry'); v = N.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; K.new(g.outputs['Normal'], v.inputs[0]); v.inputs[1].default_value = (.5, .5, .5); v.inputs[2].default_value = (.5, .5, .5); K.new(v.outputs[0], e.inputs[0])
    else: e.inputs[0].default_value = (1, 1, 1, 1)
    L.material_override = m
def normals(path, box, K, **k):
    """出法线：先记世界朝向，再换成画面里的（右、上、朝外）"""
    override('n'); a = shoot(path, box, K, spp=8, raw=True, **k); override(None); f = np.array([-AX, 1, -BY]); f /= np.linalg.norm(f); r = np.array([1, AX, 0]) / math.hypot(1, AX); u = np.cross(r, f); n = a[..., :3] * 2 - 1; l = np.linalg.norm(n, axis=-1, keepdims=True); n /= np.maximum(l, 1e-4); q = np.stack([n @ r, n @ u, -(n @ f)], -1); a[..., :3] = q * .5 + .5; save(path, a); return a

VEG = {'叶': 1., '草': 1., '土': .62, '坡': .62, '菜土': .1, '地': -1.}; FLAT = {'土', '菜土', '地', '坡'}
def season(path, box, K, spp=12, only=None):
    """换季、积雪用的遮罩：红 这一面多朝上（往上往外一点，雪落得住的地方），绿 是不是草木（草、叶、长草的土），蓝 是不是地面（下雨积水、踩出脚印的地方）。每种材质换成一样只发光的，拍完换回来"""
    S = bpy.context.scene; MS, back = {}, []; new = lambda n: (N.new('ShaderNode' + n))
    for o in S.objects:
        if o.type != 'MESH': continue
        for sl in o.material_slots:
            m = sl.material
            if not m: continue
            nm = m.name.split('.')[0]
            if nm not in MS:
                q = MS[nm] = bpy.data.materials.new('季_' + nm); q.use_nodes = True; N, L = q.node_tree.nodes, q.node_tree.links; N.clear(); g, d, r, c, e, u = new('NewGeometry'), new('VectorMath'), new('MapRange'), new('CombineColor'), new('Emission'), new('OutputMaterial'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = (0, -.610, .792); L.new(g.outputs['Normal'], d.inputs[0]); L.new(d.outputs['Value'], r.inputs[0]); L.new(r.outputs[0], c.inputs[0]); v = VEG.get(nm, 0.)
                if v >= 0: c.inputs[1].default_value = v
                else: # 城外的地：路是灰褐的，长草的地方偏绿，照画上去的颜色分
                    a, s, f = new('Attribute'), new('SeparateColor'), new('Math'); a.attribute_name = 'c'; L.new(a.outputs['Color'], s.inputs[0]); f.operation = 'DIVIDE'; L.new(s.outputs[2], f.inputs[0]); L.new(s.outputs[1], f.inputs[1]); h = new('MapRange'); L.new(f.outputs[0], h.inputs[0]); [setattr(h.inputs[i + 1], 'default_value', w) for i, w in enumerate((.72, .56, .16, .72))]; L.new(h.outputs[0], c.inputs[1])
                c.inputs[2].default_value = 1. if nm in FLAT else 0.; L.new(c.outputs[0], e.inputs[0]); L.new(e.outputs[0], u.inputs[0])
            back.append((sl, m)); sl.material = MS[nm]
    b = S.world.node_tree.nodes['Background'].inputs[1]; b0 = b.default_value; b.default_value = 0; shoot(path, box, K, spp, raw=True); b.default_value = b0
    for sl, m in back: sl.material = m
