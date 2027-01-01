"""墙头的远近图：每个像素是墙头上哪一点（横、前后、多高），游戏里拿它判谁挡着谁（src/walltop.js 的 Near）。
blender -b -P near.py -- wall3 top3   整面墙头；  -- wall3 parts、-- posts mill   工位的零件。跟 shade.py 一样：换掉拍照那一步，搭景还是原来的脚本"""
import os, sys, re; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
WHAT = sys.argv[sys.argv.index('--') + 1:]; RAW = os.path.join(HERE, '..', '..', 'art', 'raw'); sys.argv = [WHAT[0] + '.py', '--', *WHAT[1:]]
os.environ['OUT'] = os.path.abspath(os.path.join(RAW, {'mill': 'mill', 'port': 'port', 'dam': 'dam/upright'}.get(WHAT[1] if WHAT[0] == 'posts' else WHAT[0].split('_')[0], '')))        # 各图的原片存在哪儿，要赶在 kit 之前定
import bpy, kit; real = kit.shoot
def where(dy):
    """整场换成只发光的材质：红 横 (x+700)/1000，绿 前后 (y+800)/1600，蓝 多高 h/250"""
    m = bpy.data.materials.new('near'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); g = N.new('ShaderNodeNewGeometry'); v = N.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'
    L.new(g.outputs['Position'], v.inputs[0]); v.inputs[1].default_value = (1 / 1000, 1 / 1600, 1 / 250); v.inputs[2].default_value = (.7, (800 - dy) / 1600, 0); L.new(v.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0]); return m
def shoot(path, box, K, spp=8, shift=(0, 0), tiles=1, **k):
    if path != 'wall_top' and not re.fullmatch(r'wp_\w+_1', path): return
    V = bpy.context.view_layer; V.material_override = where(-shift[1] / kit.BY); real(path.removesuffix('_1') + '_p', box, K / 2, 16, raw=True, shift=shift); V.material_override = None
    if path == 'wall_top': sys.stdout.flush(); os._exit(0)
kit.shoot = shoot; kit.normals = kit.season = kit.ypass = lambda *a, **k: None
f = os.path.join(HERE, WHAT[0] + '.py'); exec(compile(open(f, encoding='utf8').read(), f, 'exec'), {'__name__': '__main__', '__file__': f})
