"""在 rig.py 之后单独运行。只追加炮组手里的物件，保留已有图集与手持枪表。"""
from pathlib import Path
import sys, json, os

def extras(g, save):
    from arms import rect
    import combat
    for i in range(1,4):
        combat.ammobox(g,i)
        save('cBox'+str(i))
    g.plate(rect(-20,-1.2,0,1.1),'blue',bev=.65,round=.5)
    g.line([(-19,-.75),(-2,-.75)],(.5,.48,.41),.35,.8)
    g.disc(0,0,1.35,mat='steel')
    g.rod([(-20,0),(-20,-1.8)],.85,'steel')
    save('cLid')
    g.cyl(-2.4,3,1.05,mat='steel')
    g.ball(0,0,1.9,mat='blue')
    save('cKnob')
    g.cyl(-4.4,2,1.05,mat='brass')
    g.cyl(2,4.6,.9,.2,mat='walnut')
    g.plate(rect(-1.8,-1.32,-.45,1.32),'blue',bev=.3)
    g.plate(rect(.4,-1.25,1.2,1.25),'steel',bev=.25)
    save('cLink')
    # 提梁与桶底各一个抓点。水线和蒸汽归战斗特效。
    g.rod([(-9,-8),(-7,-16),(0,-19),(7,-16),(9,-8)],.88,'steel')
    g.cyl(-3.8,3.8,1.25,y=-19,mat='walnut')
    g.plate([(-10,-9),(10,-9),(7.4,10),(-7.4,10)],'steel',bev=2,round=1)
    g.cyl(-10.4,10.4,1.23,y=-9,mat='blue')
    g.cyl(-7.6,7.6,1.02,y=9.3,mat='blue')
    g.line([(-6,-7),(-4.2,7)],(.69,.71,.72),1,.55)
    g.dots([(-8,-6),(8,-6)],.85)
    save('cPail')
    from brush import tube
    import bigrat
    bigrat.skin(g.cv,[tube([[-3,.1,1.7],[-1,-.65,1.43],[1.3,0,1.12]])],1.,.03,sig=.24)
    save('cThumb')

def paint():
    import rig, arms
    from rig_guns import aa, gun, mortar
    manifest=rig.out/'rig.json'
    data=json.loads(manifest.read_text(encoding='utf8'))
    for group,fn in [('hmg',extras),('aa',aa.extras),('mortar',mortar.extras),('gun',gun.extras)]:
        c=rig.canvas((-42,-44,44,44))
        fn(arms.G(c,(0,0)),lambda name:rig.save(c,name,group=group))
    data['layers'].update(rig.layers)
    manifest.write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')

if __name__=='__main__':
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
    os.environ['RIG_PAINT']='1'
    paint()
