"""blender -b --factory-startup -P tools/scene/camp_tools.py
营地开拓木牌和改造扳手。和菜地、营房共用木料、铁件和草地材质。
"""
import json
import os
import sys
from pathlib import Path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tents import *
from mathutils import Vector

art = Path(__file__).resolve().parents[2] / 'art'
manifest = art / 'ui.json'
ui = json.loads(manifest.read_text('utf-8'))

def render(name, draw, size, aim, angle, width):
    seed(2821)
    materials = setup()
    materials['steel'] = mat('旧钢', .48, .2, .12, .09, metal=.38, grime=.18)
    G = {k: Geo() for k in materials}
    draw(G)
    for k, g in G.items():
        if g.n:
            g.obj(k, materials[k], smooth=True)
    scene = bpy.context.scene
    cam = bpy.data.cameras.new('camera')
    cam.type = 'ORTHO'
    cam.ortho_scale = width
    ob = bpy.data.objects.new('lens', cam)
    scene.collection.objects.link(ob)
    scene.camera = ob
    ob.location = Vector(aim) + Vector(angle)
    ob.rotation_euler = (-Vector(angle)).to_track_quat('-Z','Y').to_euler()
    scene.cycles.samples = 80
    scene.view_settings.view_transform = 'Standard'
    r = scene.render
    r.resolution_x, r.resolution_y = size
    r.resolution_percentage = 100
    r.image_settings.file_format = 'WEBP'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.quality = 96
    r.filepath = str(art / 'ui' / (name + '.webp'))
    ui['S'][name] = size
    bpy.ops.render.render(write_still=True)

def stake(G):
    patch(G, (0, 1), 11, 6)
    tb(G['wood'], [(0,0,-3),(-1,0,17),(0,0,43)], [2.8,2.5,2.3], lin('#977753'), 8)
    for z, x in [(25,0), (35,1)]:
        plank(G['wood'], (-19+x,-2,z+.6), (18+x,-2,z-.4), 10, 2.2,
              lin('#806447' if x else '#71553d'), (0,-1,.06), z, 4)
        for i in (-15,15):
            tb(G['iron'], [(i,-3,z),(i,-4,z)], .9, lin('#574f43'), 7)
    # 斜挂的小铲
    def p(x,z):
        return (.74*x+.67*z, -5.1, 30-.67*x+.74*z)
    tb(G['wood'], [p(0,-6),p(0,8)], 1.32, lin('#f3bc65'), 9)
    tb(G['steel'], [p(-2.8,10),p(-2.8,8),p(0,6),p(2.8,8),p(2.8,10),p(-2.8,10)], 1, lin('#e9cea0'), 8)
    tb(G['steel'], [p(0,-11),p(0,-9),p(0,-7),p(0,-4),p(0,-3)],
       [.2,3.6,4.2,4.2,.8], lin('#d3d2b9'), 12)

def wrench(G):
    def p(x,z,y=0):
        return (.74*x+.67*z, y, -.67*x+.74*z)
    def steel(path, r, color='#cdd0c8'):
        tb(G['steel'], path, r, lin(color), 14)
    steel([p(0,z) for z in (-15,-10,1,9,12)], [3.1,2.9,2.55,3,4.7])
    steel([p(0,-12,-2.7),p(0,8,-2.65)], .94, '#767d7d')
    steel([p(4.5*math.sin(t),-17+4.5*math.cos(t)) for t in np.linspace(0,2*math.pi,25)], 2)
    steel([p(x,z) for x,z in [(-5,21),(-6,18),(-5,14),(0,12),(5,14),(6,18),(5,21)]],
          [.6,2.35,2.8,3.4,2.8,2.35,.6])

render('i_clear', stake, (144,180), (0,0,15), (16,-110,48), 59)
render('i_retrofit', wrench, (108,108), (0,0,0), (0,-110,15), 42)
manifest.write_text(json.dumps(ui, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
