"""在 rig.py 之后单独运行。只追加炮组手里的物件，保留已有图集与手持枪表。"""
from pathlib import Path
import sys, json, os

# 机匣进 gear，盖、拉柄和供弹件在同一转轴下分层。硬板只有一个刚性变换。
parts={
    'hotch14':((-10,-1.6),(1,-6.88)),
    't92hmg':((-3,-.45),(2,-6.6)),
    'sg43':((-10,-2.37),(4,-9)),
    'nsv':((-7,-2),(8,-9.65)),
    'kord':((-5,-2.3),(7,-9.54)),
    'm3m':((-11,-2.35),(6,-9.27)),
    'mk47':((-11,-.94),(6,-12.17)),
}

def split(key,m,a,kw):
    if key=='mk47' and m=='sub' and a==(-2,-5.52):return key+'Belt'
    if m=='belt':return key+'Belt'
    if m!='sub' or key not in parts:return
    handle,feed=parts[key]
    if a[:2]==handle:return key+'Handle'
    if a[:2]==feed:return key+('Strip' if key in ('hotch14','t92hmg') else 'Lid')

def components(key):
    from rig_guns import Split
    from brush import Canvas
    import arms
    pen=Split(lambda box:Canvas(box,1.76,2,8),key,lambda m,a,kw:split(key,m,a,kw))
    arms.GUNS[key](pen)
    return pen.buffers

def equipment(g,save):
    c=g.cv
    c.__init__((-42,-42,99,45),c.S,2,c.C)
    for key in parts:
        for name,h in components(key).items():
            if name==key or name.endswith('Belt'):continue
            c.a[:]=h.cv.a
            c.rgb[:]=h.cv.rgb
            x,y=parts[key][1] if name.endswith('Strip') else (0,0)
            c.x0-=x; c.y0-=y
            save(name)
            c.x0+=x; c.y0+=y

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
    g.rod([(0,-2),(0,2)],.95,'dark')
    g.cyl(-4.8,1.6,1.04,mat='brass'); g.cyl(-4.96,-4.42,1.23,mat='brass')
    g.cyl(1.43,2.5,1.01,.64,mat='brass'); g.cyl(2.5,5.12,.63,.14,mat='walnut')
    g.cyl(-1.66,-.28,1.24,mat='steel')
    save('hmgLink')
    g.rod([(0,-3.4),(0,3.4)],1.51,'dark')
    g.cyl(-4,1.34,2.26,mat='brass'); g.cyl(.7,1.67,2.44,mat='dark')
    g.ball(2.74,0,2.14,2.25,mat='olive'); g.cyl(1.6,2.4,2.15,mat='yellow')
    save('mk47Link')
    equipment(g,save)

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


def gear_images(folder):
    """沿用 bake 的二倍采样和小数锚点。只输出静止件，余下的随手和转轴动。"""
    import arms6,combat,bake,numpy as np
    from PIL import Image
    from brush import Canvas
    out=Path(folder)
    out.mkdir(exist_ok=True,parents=True)
    args=[]
    def export(name,c):
        im=c.image()
        w,h=im.width//2,im.height//2
        im=im.crop((0,0,2*w,2*h)).resize((w,h),Image.Resampling.BOX)
        y,x=np.where(np.asarray(im)[...,3]>3)
        l,t,r,b=int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)
        path=out/(name+'.png')
        im.crop((l,t,r,b)).save(path)
        args.extend(['--add',name,str(path),str(round(-c.x0*bake.Q-l,5)),str(round(-c.y0*bake.Q-t,5))])
    for line in arms6.take(combat).values():
        for key in line:
            if key in parts:
                c=Canvas((-28,-108,153,12),bake.Q*2,2)
                combat.prop(key,'b')(c)
                export(key+'b',c)
                export(key+'g',components(key)[key].cv)
            else:
                c=Canvas((-112,-110,200,34),bake.Q*2,2)
                arms6.rest6(c,key)
                export(key+'r',c)
    return args

if __name__=='__main__':
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
    os.environ['RIG_PAINT']='1'
    if '--gear' in sys.argv:
        import subprocess
        subprocess.run([sys.executable,'-X','utf8','tools/paint/gear.py',*gear_images('out/gear')],check=True)
    else:paint()
