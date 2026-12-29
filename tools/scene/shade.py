"""场景的光影层：同一套场景换成白模，只记太阳照不照得到、缝里角落有多暗，给 compile.py shade 用。原来的画不动。
bash run.sh shade.py land [ground|whole|ruin] | camp（STAGE=0～4）| yard | top | parts | face"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit, bpy, math, re
A_ = sys.argv[sys.argv.index('--') + 1:]
WHAT = {'land': ('land.py', A_[1:] or ['main']), 'camp': ('town.py', ['camp']), 'yard': ('town.py', ['yard']), 'west': ('town.py', ['west']), 'top': ('wall3.py', ['top3']), 'parts': ('wall3.py', ['parts']), 'face': ('wall.py', ['face'])}[A_[0]]
shoot, SUN = kit.shoot, []; kit.SHADE = True
def clay():
    m = bpy.data.materials.new('白模'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); new = lambda k: N.new('ShaderNode' + k)
    d, e, a, c, s, o = new('BsdfDiffuse'), new('Emission'), new('AmbientOcclusion'), new('CombineColor'), new('AddShader'), new('OutputMaterial'); d.inputs[0].default_value = (1, 1, 1, 1); a.inputs['Distance'].default_value = 34; a.samples = 12
    L.new(a.outputs['AO'], c.inputs[2]); L.new(c.outputs[0], e.inputs[0]); L.new(d.outputs[0], s.inputs[0]); L.new(e.outputs[0], s.inputs[1]); L.new(s.outputs[0], o.inputs[0]); return m
def sky(k=1., key=2.2, kd=(-.55, -.35, .76), ang=.5): SUN[:] = [kd]; real_sky(k, key, kd, ang)
real_sky = kit.sky
def bake(path, box, K, spp=48, **k):
    if path not in ('sha', 'shb', 'bank', 'yard', 'west', 'wall_top', 'wall_face') and not re.fullmatch(r'[ab]\d+|camp\d|wp_\w+_1', path): return
    from mathutils import Vector
    S = bpy.context.scene; S.world.node_tree.nodes['Background'].inputs[1].default_value = 0; [bpy.data.objects.remove(o) for o in [o for o in S.objects if o.type == 'LIGHT']]
    for col, cast in (((1, 0, 0), True), ((0, 1, 0), False)): # 红：有遮挡的太阳；绿：没遮挡的。一除就是照不照得到
        l = bpy.data.lights.new('s', 'SUN'); l.energy = math.pi * .95; l.angle = .10; l.color = col; l.use_shadow = cast; o = bpy.data.objects.new('s', l); S.collection.objects.link(o); o.rotation_euler = Vector(SUN[0]).to_track_quat('Z', 'Y').to_euler()
        if hasattr(l, 'cycles') and hasattr(l.cycles, 'cast_shadow'): l.cycles.cast_shadow = cast
    b0 = S.cycles.max_bounces; S.cycles.max_bounces = 0; bpy.context.view_layer.material_override = clay(); shoot(path + '_s', box, K / 2, 96, raw=True); bpy.context.view_layer.material_override = None; S.cycles.max_bounces = b0; real_sky(kd=SUN[0])
kit.shoot, kit.sky, kit.normals = bake, sky, lambda *a, **k: None; kit.season = kit.ypass = lambda *a, **k: None
f = os.path.join(HERE, WHAT[0]); sys.argv = [f, '--', *WHAT[1]] if WHAT[1] else [f]; exec(compile(open(f, encoding='utf8').read(), f, 'exec'), {'__name__': '__main__', '__file__': f})
