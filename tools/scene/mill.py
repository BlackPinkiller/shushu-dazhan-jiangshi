"""红烟囱钢厂城外。分层、景深、地表起伏和桥位沿用 land.py，单栋楼的两种样子各拍一份。"""
import os, sys, types
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
raw = os.path.abspath(os.path.join(HERE, '../../art/raw'))
os.environ.setdefault('OUT', os.path.join(raw, 'mill', 'test' if os.getenv('T') else ''))
if os.path.normcase(os.path.abspath(os.environ['OUT'])) == os.path.normcase(raw):
    raise ValueError('钢厂原片要单独存放，请把 OUT 指到 art/raw/mill')
os.makedirs(os.environ['OUT'], exist_ok=True)
import kit, scrap as SC, things as TH
from scrap import *
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
# 这些脚本的末尾按命令行开拍，取零件时不运行它们的入口。
def library(name, end):
    f = os.path.join(HERE, name + '.py')
    mod = types.ModuleType(name)
    mod.__file__ = f
    with open(f, encoding='utf8') as fp: src = fp.read()
    exec(compile(src[:src.rindex(end)], f, 'exec'), vars(mod))
    return mod

C = library('concept', "if '--' in sys.argv")
L = library('land', 'for a in (sys.argv')
blk, cyl, lathe, On = C.blk, C.cyl, C.lathe, C.On
pp, bend, sy, ss, surf, Yn, Yf, XB = L.pp, L.bend, L.sy, L.ss, L.surf, L.Yn, L.Yf, L.XB
TEST = L.TEST
KD = (-.5, -.42, .76)
kit.VEG['煤渣'] = 0.
kit.FLAT.add('煤渣')
def start(seed=7):
    rng.bit_generator.state = np.random.default_rng(seed).bit_generator.state
    C.rng = np.random.default_rng(seed)
    g, m = C.start()
    m['soil'] = mat('煤渣', .93, .75, .12, .29, grime=.28, stretch=(1, 1, 1), fine=1.7)
    m['hot'] = mat('炉火', emit=4, bump=0, grime=0, soot=0)
    sky(.62, 2.6, KD, .6)
    return g, m

def blank(m): return {k: Geo() for k in m}
def bake(name, box, k, kd=KD):
    # 和 shade.py 一样分开记太阳与环境遮挡，拍完还原场景，下一张不用再搭模型。
    from mathutils import Vector
    S = bpy.context.scene
    sky(0, 0)
    for col, cast in (((1, 0, 0), True), ((0, 1, 0), False)):
        l = bpy.data.lights.new('日照', 'SUN')
        l.energy, l.angle, l.color, l.use_shadow = math.pi * .95, .10, col, cast
        o = bpy.data.objects.new('日照', l)
        S.collection.objects.link(o)
        o.rotation_euler = Vector(kd).to_track_quat('Z', 'Y').to_euler()
        if hasattr(l, 'cycles') and hasattr(l.cycles, 'cast_shadow'): l.cycles.cast_shadow = cast
    m = bpy.data.materials.new('白模')
    m.use_nodes = True
    N, links = m.node_tree.nodes, m.node_tree.links
    N.clear()
    d, e, a, c, s, o = [N.new('ShaderNode' + n) for n in ('BsdfDiffuse', 'Emission', 'AmbientOcclusion', 'CombineColor', 'AddShader', 'OutputMaterial')]
    d.inputs[0].default_value = (1, 1, 1, 1)
    a.inputs['Distance'].default_value, a.samples = 34, 12
    for x, y in ((a.outputs['AO'], c.inputs[2]), (c.outputs[0], e.inputs[0]), (d.outputs[0], s.inputs[0]), (e.outputs[0], s.inputs[1]), (s.outputs[0], o.inputs[0])): links.new(x, y)
    b = S.cycles.max_bounces
    S.cycles.max_bounces = 0
    bpy.context.view_layer.material_override = m
    shoot(name + '_s', box, k / 2, 12 if TEST else 96, raw=True)
    bpy.context.view_layer.material_override = None
    S.cycles.max_bounces = b
    sky(.62, 2.6, kd, .6)

def photo(name, box, k, m, depth=False, face=False, tiles=1, glow=True):
    kd = (.42, -.55, .72) if face else KD
    sky(.62, 2.6, kd, .6)
    shoot(name, box, k, 14 if TEST else 80, tiles=1 if TEST else tiles)
    normals(name + '_n', box, k / 2)
    if depth: TH.ypass(name + '_y', box, k / 2)
    season(name + '_m', box, k / 2)
    bake(name, box, k, kd)
    if glow:
        TH.lightsoff(m, 6.)
        shoot(name + '_e', box, k / 2, 12 if TEST else 48)

def ladder(g, x, y, a, b, w=8, dx=0):
    for s in (-1, 1): cyl(g, (x + s*w/2, y, a), (x + s*w/2 + dx, y, b), .93, '#74624b', 7)
    for z in np.arange(a + 2, b, 5):
        u = x + dx * (z-a)/(b-a)
        cyl(g, (u - w/2, y, z), (u + w/2, y, z), .68, '#a08b6d', 6)

def wheel(g, x, y, z, r=9):
    for a, b, t, c in ((-3, 2, r, '#353232'), (-1.8, 1.8, r*1.04, '#79736c'), (-4, 3, r*.34, '#4c443c'), (-5, -4, r*.19, '#9b8c79')):
        cyl(g, (x,y+a,z), (x,y+b,z), t, c, 20)

def rocks(g, points, sizes, pal=('#3b3430','#2f2b29','#564336')):
    for i, (p,s) in enumerate(zip(points, sizes)):
        v,f = stone((s*1.4,s*1.15,s*.84), .46, 2, 0)
        v *= rng.uniform(.76,1.19,v.shape)
        g.add(v @ rot(.2,.15,R(0,6)).T + p, f, pick(pal), .08)

BX = dict(L.BX, hill=(-1100,278,2500,492), city=(-620,290,2500,685), far=(-140,211,2500,610), fore=(-140,143,2500,425))
K = TEST or 2.2
N = 14 if TEST else 72
DRY = ['#816c48','#97845f','#675938','#8b7146']
def terrain(g, bank=False):
    # 道床下稍微压平碎石，保留原来的路、弹坑、水洼和冷却渠高差。
    d = 3.6 if TEST else 2.6
    x,y=np.meshgrid(np.arange(-440,2620,d), np.arange(310 if bank else -200,590 if bank else 435,d),indexing='ij')
    z,r,fu=surf(x,y)
    n=fbm(x*.009,y*.012,0,21); m=fbm(x*.05,y*.06,0,22); f=fbm(x*.22,y*.25,0,23)
    mix=lambda a,b,k:a+(b-a)*k[...,None]
    col=mix(lin('#534e48'),lin('#664b3b'),ss(-.2,.4,n+.3*m))
    col=mix(col,lin('#312e2b'),ss(.0,.55,m-.3*n))
    col=mix(col,lin('#58534e'),(1-ss(.65,1.18,r+.20*m))*.69)
    if not bank:
        dist=np.minimum(abs(y-16.1),abs(y-213.9))
        bed=1-ss(21,34,dist+3*m)
        z=z+(bend(y)+1.4+f*.68-z)*bed*.84
        col=mix(col,lin('#393635'),bed*.82)
        for X,Y,a,b in L.PUD:
            col=mix(col,lin('#492817'),(1-ss(.86,1.64,np.hypot((x-X)/a,(y-Y)/(1.6*b))+.27*m))*.85)
    else: col=mix(col,lin('#756b60'),.45+.17*m)
    v,fs=grid(x,y,z)
    ok=y>Yf(x)-10 if bank else y<Yn(x)+5
    g['soil'].add(v,fs[ok.ravel()[fs].all(1)],(col*(1+.32*f)[...,None]).reshape(-1,3))

def rails(g):
    for y in (16.1,213.9):
        xs=np.arange(-18,2560,12.8)
        for i,x in enumerate(xs):
            h=R(2.3,3.1)
            blk(g['wood'],(x,y-26+R(-1,1),.2),(x+6.2,y+26+R(-1,1),h),pick(['#4a3a30','#42352c','#554437','#67503a']),.16,3,.027)
            for s in (-15,15):
                blk(g['iron'],(x+.8,y+s-4,h-.4),(x+5.5,y+s+4,h+.85),'#655242',.14,2)
                for t in (-3.2,3.2): cyl(g['iron'],(x+3,y+s+t,h),(x+3,y+s+t,h+1.55),.75,'#94826a',6)
        for s in (-15,15):
            for x in np.arange(-8,2550,125):
                for z,w,c,k in ((3.4,2.4,'#674735','iron'),(4.7,.92,'#7e5037','iron'),(6,1.6,'#a1917b','gun')):
                    blk(g[k],(x,y+s-w,z-.71),(x+124.6,y+s+w,z+.68),c,.18,2)
                blk(g['iron'],(x-4,y+s-2,3.5),(x+4,y+s+2,5.4),'#75513a')
        x=rng.uniform(-80,2550,2850)
        u=y+rng.uniform(-31,31,len(x))
        rocks(g['soil'],np.c_[x,u,rng.uniform(.7,1.7,len(x))],rng.uniform(.7,3.8,len(x)),('#655d55','#4c4744','#3b3937','#69605a'))
    # 进桥的岔线与后排轨道相交。整座桥向远处收窄，活动桥面另拍。
    for s in (-1,1):
        u=np.linspace(0,1,32)
        tb(g['iron'],np.c_[XB-77+77*np.sin(u*1.57)+s*10*np.sin(u*1.57), 214+27*(1-np.cos(u*1.57))+s*15*np.cos(u*1.57),np.full(32,6.8)],1.35,lin('#8d7b66'))

def channel(g):
    x,t=np.meshgrid(np.arange(-480,2700,3.),np.linspace(-1.75,2.35,142),indexing='ij')
    y=Yn(x)+(Yf(x)-Yn(x))*t
    z=bend(y)-6.4*pp(y)+.42*fbm(x*.05,y*.16,0,3)
    v,f=grid(x,y,z)
    oil=fbm(x*.016,y*.06,0,43)+.14*fbm(x*.06,y*.31,0,22)
    c=lin('#263f39')+(lin('#594a35')-lin('#263f39'))*ss(.18,.58,oil)[...,None]
    c+=(lin('#545365')-lin('#263f39'))*np.exp(-((oil-.35)/.065)**2)[...,None]
    g['water'].add(v,f,c.reshape(-1,3))
    for side,fn in ((1,Yn),(-1,Yf)):
        for i,x in enumerate(np.arange(-440,2630,27)):
            y=float(fn(x))
            dz=float(bend(y))
            s=float(pp(y))
            # 以堤岸切线搭混凝土挡墙，压弯处也顺着水线连续走。
            a=np.linspace(x-13.7,x+13.7,6)
            ys=fn(a)
            for h,b,c in ((-14,1,'#706a5d'),(1,4,'#908777')):
                pos=np.c_[a,ys,bend(ys)+(h+b)*pp(ys)/2]
                v,f=cube(5)
                xx=x+13.32*v[:,0]
                yy=fn(xx)+v[:,1]*(5.3 if h==1 else 4.7)
                zz=bend(yy)+pp(yy)*(h+(v[:,2]+1)*(b-h)/2)
                g['conc'].add(np.c_[xx,yy,zz],f,lin(c)*R(.84,1.09))
            if i%7==2 and abs(x-XB)>48:
                for u in (-5,5):
                    p=(x+u,y+side*6,dz-7*s)
                    cyl(g['iron'],p,(x+u,y+side*6,dz+11*s),.95,'#896341')
                for z in np.arange(-5,12,4): cyl(g['iron'],(x-5,y+side*6,dz+z*s),(x+5,y+side*6,dz+z*s),.85,'#957855')
            if i%(13 if side==1 else 11)==(4 if side==1 else 8) and abs(x-XB)>55:
                for u in ((0,15) if i%3 else (0,)):
                    yy=y+side*12
                    tb(g['iron'],[(x+u,y-side*16,dz+3),(x+u,yy,dz+3),(x+u,yy+side*.1,dz+3),(x+u,yy-side*6,dz+3)], [6,6,4.6,4.6],lin('#604633'),18,cap=False)
                    cyl(g['rub'],(x+u,yy-side*6,dz+3),(x+u,yy-side*5,dz+3),4.55,'#151615')
                    cyl(g['iron'],(x+u,yy-side*3,dz+3),(x+u,yy-side*1.5,dz+3),6.8,'#80624a')

def junk(g, front=False):
    x=rng.uniform(-120,2560,750 if front else 1850)
    y=rng.uniform(-166,-32,len(x)) if front else rng.uniform(-180,240,len(x))
    z=np.zeros(len(x)) if front else surf(x,y)[0]
    rocks(g['soil'],np.c_[x,y,z],rng.uniform(1,10 if front else 5,len(x)))
    for i,(a,b,c) in enumerate(zip(x[:115],y[:115],z[:115])):
        if not front and min(abs(b-16),abs(b-214))<26: continue
        M=rot(R(-.18,.18),R(-.2,.2),R(0,6))
        w,h=R(8,27),R(4,14)
        slab(g['paint'],(a,b,c+.9),M,w,h,1.2,pick(IRON+PAINT),.12,3,.03)
        for u in (2,w-2):
            p=np.array([a,b,c+.9])+np.array([u,2,.45])@M
            cyl(g['iron'],p,p+M[2]*1.4,1.2,'#9c8877',7)
    for i in range(45 if front else 24):
        a=R(20,2540); b=R(-125,-35) if front else R(240,250) if i%2 else R(-140,-22)
        x=rng.normal(a,8,30); y=rng.normal(b,4,30)
        z=np.zeros(len(x)) if front else surf(x,y)[0]
        TH.blades(g['grass'],np.c_[x,y,z-.7],rng.uniform(5,16,30),.44,DRY,.38)
    if front:
        for j0,x in enumerate((175,420,920,1340,1870,2280)):
            y=R(-77,-43)
            for j in range(1+j0%3):
                a,b=x+j*3,y-12*j
                w=R(48,102)
                tb(g['iron'],[(a,b,7),(a+w,b,7),(a+w+.1,b,7),(a+w-10,b,7)],[6.4,6.4,5,5],pick(IRON),18,cap=False)
                cyl(g['rub'],(a+w-13,b,7),(a+w-12,b,7),5,'#171514')
            for a in (x+123,x+155)[:1+j0%2]:
                for d in (0,30): wheel(g['iron'],a,y+d,11,12)
                cyl(g['iron'],(a,y,11),(a,y+30,11),3,'#564337')
    else:
        for x,y,a,b in L.PUD:
            t=np.arange(60)*math.pi/30
            d=1+.24*fbm(np.cos(t)*1.3+x,np.sin(t)*1.3,0,5,3)
            z=float(surf(x,y)[0])+.44
            v=np.vstack([np.c_[x+a*d*np.cos(t),y+1.6*b*d*np.sin(t),np.full(60,z)],(x,y,z)])
            g['pud'].add(v,np.c_[np.arange(60),(np.arange(60)+1)%60,np.full(60,60)],lin('#432c20'))

def pile(g,x,y,z,h,c='#322d2a'):
    a,t=np.meshgrid(np.linspace(.02,1,18),np.linspace(0,2*math.pi,48),indexing='ij')
    u,v=a*np.cos(t),a*np.sin(t)
    p,f=grid(x+u*h*1.6,y+v*h, z+h*(1-a+.12*fbm(u*3,v*3,x)+.06*fbm(u*10,v*10,0,44)))
    g.add(p,f,lin(c))

def siding(g):
    for j in range(3):
        x=np.arange(-320,2640,8)
        y=365+j*26+22*np.sin(x/310)+48*ss(490,1130,x) * j
        y=np.maximum(Yf(x)+17,y)
        for s in (-7,7): tb(g['iron'],np.c_[x,y+s,bend(y+s)+3],1.2,lin('#99826b'),6)
        for a,b in zip(x,y):
            z=float(bend(b))
            blk(g['wood'],(a,b-11,z+.2),(a+3,b+11,z+2),pick(IRON),.1,1)
    for i,x in enumerate(range(-146,2490,104)):
        y=max(float(Yf(x))+48,R(405,474))
        pile(g['soil'],x,y,float(bend(y))-2,R(13,29),['#422d22','#302c2b','#554034'][i%3])

def skyline(g,city):
    if city:
        for i in range(162):
            x=R(-720,2480)
            with On(g,x,1500,1,up=.12) as t:
                w,h=R(12,43),R(13,56)
                blk(t['conc'],(-w,-5,-28),(w,6,h),'#777675')
                blk(t['iron'],(-w*.82,-4,h),(w*.22,3,h+R(3,12)),'#676666')
                if i%5==0: cyl(t['iron'],(3,0,h),(3,0,h+24),.7,'#353433',5)
        for sx,h in ((238,268),(472,315),(746,239),(1082,294)):
            with On(g,sx,720,1,up=.24) as t:
                lathe(t['brick'],(0,0,-18),[(0,20),(62,16),(h,10),(h+1,12),(h+8,12)],'#98412e',36)
                for q in (.70,.84):
                    r=18-8*q
                    lathe(t['brick'],(0,0,h*q-18),[(0,r+1),(h*.054,r+.65)],'#d6c5a9')
                for z in np.arange(45,h-12,32):
                    r=17-7*z/h
                    lathe(t['iron'],(0,0,z-18),[(0,r+1.6),(1.6,r+1.6)],'#57473e')
                ladder(t['iron'],3,-14,35,h-10,5)
                cyl(t['rub'],(0,0,h-10),(0,0,h-9),9,'#211d1a')
                blk(t['beam'],(-2.1,-11,h-10),(2.1,-7,h-5),lin('#ff210e')*.15)
        return
    x,y=np.meshgrid(np.arange(-1650,2690,5),np.geomspace(458,1500,78),indexing='ij')
    z=surf(x,y)[0]+(18*fbm(x*.006,y*.005,0,9)+10)*ss(520,840,y)
    v,f=grid(x,y,z)
    g['soil'].add(v,f,lin('#514c47'))
    for i,x in enumerate(range(-1080,2550,88)):
        with On(g,x,R(553,680),R(.53,.87),up=.26) as t:
            for j in range(3):
                w,h=R(24,38),R(32,82)
                a=36*j
                blk(t['brick'],(a,-8,-36),(a+w,14,h),'#675b50')
                blk(t['iron'],(a-1,-10,h),(a+w+2,16,h+4),'#4a4541')
                for u in np.arange(a+4,a+w-4,6): blk(t['glass'],(u,-9,h-14),(u+4,-8,h-5),'#303333')
            if i%4==0: cyl(t['iron'],(-5,0,0),(-5,0,118),5,'#574c43')
            if i%2==0: pile(t['soil'],-24,-20,-9,R(48,99))

def ground(which):
    for name in which:
        g,m=start(11)
        m['pud']=mat('水洼',.09,.04,.1,.16,grime=.02)
        g['pud']=Geo()
        if name=='near': terrain(g); rails(g); junk(g)
        elif name=='wat': channel(g)
        elif name=='bank': terrain(g,True); siding(g)
        elif name=='fore': junk(g,True)
        else: skyline(g,name=='city')
        place(g,name,m)
        box=BX[name] if name!='fore' else (-140,-150,2500,60)
        k=K*(.60 if name in ('hill','city') else 1.)
        shoot(name,box,k,N,tiles=1 if TEST else 3)
        if name in ('near','hill','bank'): TH.ypass(name+'_y',box,k/2)
        if name=='near': normals('near_n',box,k/2)
        if name not in ('city','wat'): season(name+'_m',box,k/2)
        if name=='bank': bake(name,box,k)

if __name__=='__main__' and 'ground' in ARGS:
    ground(ARGS[1:] or ['near','wat','bank','hill','city','fore'])

# 工业建筑留在独立的透明层上。钢架先搭好，再把破坏后的断口、倒下来的部分另搭一遍。
def rail(g,x,y,z,w):
    for u in np.linspace(x,x+w,max(2,int(w/13)+1)):
        cyl(g,(u,y,z),(u,y,z+10),.74,'#78603e',6)
    for h in (4,10): cyl(g,(x,y,z+h),(x+w,y,z+h),.77,'#b48241',7)

def ring(g,p,r,d,c):
    t=np.linspace(0,math.tau,45)
    tb(g,np.c_[r*np.cos(t),r*np.sin(t),np.zeros(len(t))]+p,d,lin(c),8,cap=False)

def conveyor(g,a,b,w,ruin=False):
    a,b=np.array(a,float),np.array(b,float)
    for s in (-1,1):
        for h in (0,13):
            v=np.array([0,s*w,h])
            cyl(g['iron'],a+v,b+v,1.65,'#624c38',8)
        for i in range(11):
            p=a+(b-a)*i/11
            q=a+(b-a)*(i+1)/11
            cyl(g['iron'],p+(0,s*w,13*(i%2)),q+(0,s*w,13*(1-i%2)),1.16,'#836245',7)
    plank(g['rub'],a,b,w*2,4,lin('#403730'),n=5,rough=.01)
    for u in (.21,.52,.83):
        x,y,z=a+(b-a)*u
        for v in (y-w,y+w): ibeam(g['iron'],(x+ruin*R(-26,18),v,-4),(x,v,max(z,1)),4)
        if z>26 and not ruin:
            cyl(g['iron'],(x,y-w,4),(x,y+w,z),1.5,'#494744',6)
            cyl(g['iron'],(x,y+w,4),(x,y-w,z),1.5,'#494744',6)

def furnace(g,ruin,index=0):
    h=88 if ruin else 188
    lathe(g['paint'],(0,0,-5),[(0,46),(26,46),(28,40),(54,44),(h-16,36 if ruin else 23),(h,34 if ruin else 16)],'#664b3e',44,.5*ruin)
    for z,r in ((26,58),(70,50),(112,42),(152,36)):
        if z>h: continue
        lathe(g['iron'],(0,0,z),[(0,r),(3,r),(4,r-2)],'#423d39',36)
        ring(g['paint'],(0,0,z+14),r-1,.96,'#bc7936')
        for a in np.arange(0,math.tau,.28):
            x,y=(r-1)*math.cos(a),(r-1)*math.sin(a)
            cyl(g['iron'],(x,y,z),(x,y,z+14),.8,'#71614d',6)
        if not ruin:
            ladder(g['iron'],-32 if z in (26,112) else -12,-r,z+2,z+40,8,19 if z in (26,112) else -19)
            for x in (-11,18): blk(g['win'],(x,-r+2,z+7),(x+4,-r+5,z+12),'#ffb659')
    for a in (.5,2.1,3.7,5.2):
        ibeam(g['iron'],(58*math.cos(a),44*math.sin(a),-3),(46*math.cos(a)+ruin*R(-24,20),34*math.sin(a),h*.84),6)
    for z,r in ((43,47),(56,46),(90,39),(131,32)):
        if z<h: ring(g['iron'],(0,0,z),r,2.4,'#8a7059')
    for a in np.arange(-2.92,-.16,.27):
        x,y=math.cos(a),math.sin(a)
        tb(g['iron'],[(x*r,y*r,z) for z,r in ((28,45),(36,48),(56,46),(65,43))],1.48,lin('#786758'),8)
        if not ruin: cyl(g['hot'],(x*43,y*43,34),(x*46,y*46,34),1.7,'#f45112',8)
    for i in range(3):
        x=-89-i*38; r=16
        top=R(43,94) if ruin else 131-i*5
        lathe(g['paint'],(x,13,-4),[(0,r),(top-12,r),(top-4,13),(top+2,6),(top+3,.3)],['#7c4f3d','#705548','#805a46'][i],30,.48*ruin)
        for z in range(12,int(top-10),28): ring(g['iron'],(x,13,z),r,1.32,'#544841')
        if not ruin: tb(g['iron'],[(x,13,top),(x,13,top+10),(x,-11,top+11),(x,-12,34)],3.2,lin('#6c4f41'),10)
    for z in (18,32): cyl(g['iron'],(-179,-10,z),(-35,-10,z),4,'#695346')
    blk(g['rub'],(-21,-48,0),(21,-42,23),'#241f1a')
    for x in (-20,19): ibeam(g['iron'],(x,-49,0),(x,-49,26),5)
    if ruin:
        with OnLocal(g,(26,-13,67),rot(0,1.19,.07)) as t:
            lathe(t['iron'],(0,0,0),[(0,35),(42,27),(70,19),(92,15)],'#54433b',28,.56)
            for z,r in ((22,32),(61,26)): ring(t['iron'],(0,0,z),r,3,'#55463a')
        tb(g['iron'],[(12,0,85),(43,-5,128),(102,-8,97),(131,3,24)],7,lin('#423a34'),12)
        conveyor(g,(-96,-24,4),(-40,-30,36),7,True)
        return
    blk(g['hot'],(-14,-49,3),(14,-48,17),'#ff6012')
    for x in (-8,0,8): blk(g['iron'],(x,-50,3),(x+2,-48,18),'#493020')
    blk(g['hot'],(-15,-68,1),(14,-46,3),'#ff550b')
    for s in (-1,1):
        u=np.linspace(0,1,22)[:,None]
        tb(g['paint'],(1-u)**2*[s*15,0,168]+2*u*(1-u)*[s*24,0,230]+u**2*[0,0,247],6.4,lin('#715145'),16)
    u=np.linspace(0,1,34)[:,None]
    P=(1-u)**3*[0,0,243]+3*u*(1-u)**2*[26,0,296]+3*u**2*(1-u)*[92,0,236]+u**3*[96,0,126]
    tb(g['paint'],P,8.6,lin('#765648'),18)
    for i in (4,12,21,30): cyl(g['iron'],P[i],P[i]+(P[i+1]-P[i])*.42,9.8,'#5a493e')
    lathe(g['paint'],(96,0,40),[(0,6),(16,20),(78,22),(96,9)],'#5d4a41')
    for x in (80,112):
        for y in (-14,14): ibeam(g['iron'],(x,y,-4),(x,y,63),5)
    for z in (61,97,113): ring(g['iron'],(96,0,z),21,1.5,'#4f423a')
    conveyor(g,(-153,-35,3),(-14,-22,180),7)
    blk(g['paint'],(-23,-20,175),(8,10,195),'#56443d')
    for x in (-15,2): blk(g['win'],(x,-21,184),(x+4,-20,189),'#ffbe80')

class OnLocal:
    def __init__(self,g,p,M): self.g,self.p,self.M=g,p,M
    def __enter__(self): self.t=blank(self.g); return self.t
    def __exit__(self,*args):
        for k,v in self.t.items():
            if v.n: self.g[k].merge(v,self.M,self.p)

def shed(g,ruin,w=172,h=66,offices=False,hot=False):
    a=w/2; b=32; bays=int(w/30)
    for i in range(bays):
        x,x1=-a+w*i/bays,-a+w*(i+1)/bays
        z=h*(R(.18,.74) if ruin else 1)
        blk(g['brick'],(x,-b,-8),(x1-.5,b,z),pick(['#874e3c','#815142','#70534a']),.05,2,0,.49*ruin)
        ibeam(g['iron'],(x,-b-1,-4),(x+ruin*R(-12,9),-b-1,z+3),4)
        if ruin:
            corr(g['paint'],(x,-b,z),fr((1,0,R(-.7,.5)),(0,1,R(-.5,.22))),x1-x+4,R(26,68),pick(IRON),dent=3,al=.63)
            continue
        for j in range(3 if offices else 1):
            for t in (4,14,24):
                if x+t+6>x1: continue
                y=z-18-22*j
                on=rng.random()<.59
                blk(g['win' if on else 'glass'],(x+t,-b-1,y),(x+t+7,-b,y+11),'#ffb96a' if on else '#232727')
                blk(g['iron'],(x+t,-b-1.4,y+5),(x+t+7,-b-1,y+6),'#4a3d34')
        if not offices and i%2==0:
            blk(g['iron'],(x+4,-b-2,0),(x1-3,-b,h*.59),'#302821')
            if hot: blk(g['hot'],(x+7,-b-3,2),(x1-6,-b-2,h*.41),'#fe5410')
            for j in range(3): blk(g['iron'],(x+5,-b-3,h*.58-3*j),(x1-4,-b-2,h*.59-3*j),'#665349')
    if ruin: return
    for s in (-1,1):
        corr(g['paint'],(-a-4,0,h+14),fr((1,0,0),(0,s*36,-14)),w+8,40,pick(['#56595b','#6b5548','#614636']),5.5,1.8)
    blk(g['iron'],(-a*.74,-6,h+10),(a*.78,7,h+21),'#51493e')
    for x in np.arange(-a*.69,a*.74,10): blk(g['glass'],(x,-7,h+14),(x+7,-6,h+19),'#242829')
    for x in (-a*.7,a*.45):
        cyl(g['iron'],(x,11,h),(x,11,h+36),4.8,'#655143')
        cyl(g['iron'],(x,11,h+35),(x,11,h+38),6,'#3a322b')

def tank(g,ruin,water=False):
    r=33 if water else 62
    h=108 if water else 12
    for a in np.arange(0,math.tau,.7854):
        x,y=r*math.cos(a),r*math.sin(a)
        z=h+(5 if water else 101)
        ibeam(g['iron'],(x,y,0),(x+ruin*R(-26,23),y,z*(R(.25,.72) if ruin else 1)),5)
        if water and not ruin: cyl(g['iron'],(x,y,10),(r*math.cos(a+.7854),r*math.sin(a+.7854),h),1.4,'#625343',6)
    with OnLocal(g,(32 if ruin else 0,0,24 if ruin else h),rot(0,1.15 if ruin else 0)) as t:
        H=54 if water else 88
        lathe(t['paint'],(0,0,0),[(0,r*.68),(9,r),(H,r),(H+3,r+2),(H+18,6)],'#675249' if water else '#53605e',42,.43*ruin)
        for z in range(12,H,18): ring(t['iron'],(0,0,z),r+1,1.6,'#6a5547')
        if not ruin:
            ladder(t['iron'],0,-r-3,-h,H+5)
            blk(t['win'],(-3,-r-5,H),(3,-r-2,H+5),'#ff4a1a')

def factory(g,k,ruin):
    if k<2: furnace(g,ruin,k)
    elif k==2: shed(g,ruin,185,72,hot=True)
    elif k==3:
        shed(g,ruin,152,40,hot=True)
        for i in range(10):
            x=-76+i*16
            h=R(16,46) if ruin else 70
            cyl(g['iron'],(x,-35,0),(x+ruin*R(-6,10),-35,h),3.3,'#635143')
            if not ruin: cyl(g['iron'],(x,-35,h),(x,5,h),3.3,'#665648')
        if not ruin: cyl(g['iron'],(-80,4,70),(82,4,70),6,'#675040')
    elif k in (4,8): tank(g,ruin,k==8)
    elif k==5:
        for i in range(3):
            x=52*i-50
            lathe(g['paint'],(x,8,4),[(0,7),(27,24),(R(38,60) if ruin else 86,24)],'#776958',28,.35*ruin)
            for u in (-18,18): ibeam(g['iron'],(x+u,-5,0),(x+u,-5,35),4)
        conveyor(g,(-112,-15,6),(88,-11,32 if ruin else 105),9,ruin)
    else:
        shed(g,ruin,172 if k!=9 else 143,86 if k==7 else 59,k==7,k==6)
        if k==6:
            for x in (-60,-28): lathe(g['brick'],(x,15,0),[(0,14),(R(42,84) if ruin else 154,8)],'#814632')
        if k==9: conveyor(g,(-99,-48,8),(80,-44,30 if ruin else 63),8,ruin)
    if ruin:
        rocks(g['soil'],np.c_[rng.uniform(-80,70,130),rng.uniform(-45,18,130),rng.uniform(0,8,130)],rng.uniform(3,17,130))
        for i in range(9): slab(g['iron'],(R(-65,55),R(-42,-20),R(4,14)),rot(R(-.6,.6),R(-.62,.7),R(-2,2)),R(15,34),R(9,25),2,pick(IRON),.1,3,.03,.35)
    else:
        cyl(g['iron'],(64,-38,-4),(64,-38,37),1.2,'#484039')
        blk(g['win'],(61,-41,34),(67,-36,42),'#ffac42')

def bridge(g,ruin):
    # 整座桁架跟桥面一起斜拉；直立的信号灯单独按各自脚下的纵深移动。
    def at(y,u,h):
        p=float(pp(y))
        gap=abs(y-301)
        drop=max(0,24-gap)*.69 if ruin else 0
        return np.array((XB+u*p,y,float(bend(y))+p*(h+5-drop)))
    for y in np.arange(236,360,4):
        if ruin and 288<=y<=312: continue
        a,b=at(y,-21,0),at(y,21,0)
        plank(g['wood'],a,b,3.6,2.6,pick(WOOD),n=2,rough=.02)
        for s in (-1,1):
            for x,h,d,c in ((s*11,2,1.43,'#98826f'),(s*21,-2,2.15,'#594539'),(s*21,17,1.65,'#7b5037')):
                cyl(g['iron'],at(y,x,h),at(y+4,x,h),d,c,8)
            if y%8==4:
                j=int(y//8)%2
                cyl(g['iron'],at(y,s*21,0),at(y,s*21,17),1.16,'#76513c',7)
                cyl(g['paint'],at(y,s*21,j*17),at(y+8,s*21,17-j*17),1.46,'#9b5a3e',7)
    for y in (244,279,326,351):
        a=at(y,-22,-19); b=at(y,22,-2)
        blk(g['conc'],a-(0,3,1),b+(0,3,0),'#736e64')
    if ruin:
        for i in range(12):
            a=R(-19,19)
            cyl(g['iron'],at(286 if i%2 else 316,a,0),at(R(295,308),a+R(-10,10),R(-5,7)),R(1,2.3),'#483931',7)

def wagon(g,ruin,ladle=False):
    blk(g['iron'],(-53,-17,9),(53,17,15),'#443c36')
    for x in (-38,-21,21,38):
        for s in (-1,1): wheel(g['iron'],x,16*s,8,8.5)
    if ladle:
        lathe(g['iron'],(0,0,12),[(0,15),(4,20),(38,25),(43,28),(46,28),(46,22),(12,15)],'#685143',32)
        for z in (21,37,51): ring(g['iron'],(0,0,z),21+(z-21)*.18,1.8,'#473d35')
        if not ruin: lathe(g['hot'],(0,0,58),[(0,22),(1,22)],'#ff741b')
        for x in (-36,36): blk(g['paint'],(x-4,-12,13),(x+4,12,36),'#76604b')
    else:
        v=np.array([(-46,-17,14),(46,-17,14),(46,17,14),(-46,17,14),(-54,-24,48),(54,-24,48),(54,24,48),(-54,24,48)],float)
        for i in range(4):
            j=(i+1)%4
            g['paint'].add(v[[i,j,j+4,i+4]],[(0,1,2,3)],lin('#81482f')*R(.8,1.2))
            cyl(g['iron'],v[i+4],v[j+4],1.8,'#655046',9)
        for x in (-40,-20,0,20,40): ibeam(g['iron'],(x,-18,14),(x*1.12,-25,48),3.7)
        v,f=stone((98,40,23),.85,7,.09,38)
        g['soil'].add(v+(0,0,45),f,lin('#352e2b'))
        rocks(g['soil'],np.c_[rng.uniform(-44,44,80),rng.uniform(-17,17,80),rng.uniform(49,55,80)],rng.uniform(2,7,80))
    if not ruin: blk(g['win'],(46,-20,13),(51,-16,18),'#ff7124')

def equipment(g,k,ruin):
    if k in (0,1,5):
        with OnLocal(g,(0,0,3 if ruin else 0),rot(.87*ruin,.29*ruin,.12*ruin)) as t: wagon(t,ruin,k==1)
    if k in (2,6):
        for a in (-6,6):
            ibeam(g['iron'],(a,0,-4),(a+ruin*56,1,38 if ruin else 114),4)
        if not ruin:
            ladder(g['iron'],0,-2,0,107,12)
            blk(g['paint'],(-26,-8,104),(26,8,111),'#65503d')
            for x in (-18,-6,6,18):
                blk(g['iron'],(x-5,-8,110),(x+5,5,122),'#48443d')
                blk(g['win'],(x-4,-9,112),(x+4,-8,120),'#ffcc87')
        else: blk(g['paint'],(35,-13,0),(84,14,11),'#4e4135')
    if k==3:
        for j in range(2):
            for i in range(6-j):
                x=-48+i*20+10*j
                with OnLocal(g,(x,-8,21*j*(1-ruin*.7)),rot(.1,ruin*R(-1,1),.05)) as t:
                    lathe(t['iron'],(0,0,0),[(0,9),(4,9),(21,7),(21,5),(5,6)],'#5a5047',8)
        if not ruin: blk(g['win'],(43,-16,14),(46,-14,19),'#ff7121')
    if k==4:
        ibeam(g['iron'],(-51,0,0),(-50+ruin*45,0,46 if ruin else 118),9)
        if not ruin:
            ibeam(g['paint'],(-61,0,118),(52,0,118),9,lin('#a37637'))
            ibeam(g['iron'],(-51,0,64),(7,0,117),6)
            for x in (17,29): cyl(g['rub'],(x,0,119),(23,0,67),1.1,'#252321',6)
            blk(g['win'],(-59,-7,103),(-48,-4,110),'#ffd478')
        with OnLocal(g,(23,0,0 if ruin else 32),rot(0,.72*ruin,0)) as t:
            for s in (-1,1):
                ibeam(t['iron'],(0,0,36),(s*22,0,14),5)
                slab(t['paint'],(s*23,-14,19),fr((-s,0,-.85),(0,1,0)),28,28,3,lin('#a06a32'))
                cyl(t['iron'],(s*15,-15,22),(s*15,15,22),3.6,'#5a493c')
    if ruin: rocks(g['soil'],np.c_[rng.uniform(-50,57,48),rng.uniform(-14,15,48),np.zeros(48)],rng.uniform(3,10,48))

def signal(g,ruin):
    blk(g['conc'],(-102,-18,-8),(91,18,6),'#847b6d')
    for i in range(16): blk(g['bag'],(-99+12*i,-19,4),(-93+12*i,-18,6.6),'#d0a45b')
    with OnLocal(g,(-23,0,5),rot(0,0,0)*.85) as t: shed(t,ruin,95,76,True)
    x=64
    ibeam(g['iron'],(x,0,0),(x-ruin*46,0,31 if ruin else 88),4)
    if not ruin:
        ladder(g['iron'],x,-4,6,79)
        blk(g['paint'],(x-10,-6,46),(x+10,5,85),'#363432')
        for i in range(3):
            cyl(g['win' if i==1 else 'glass'],(x,-6,54+i*11),(x,-9,54+i*11),4,'#ff8128' if i==1 else '#2a2725')
        rail(g['iron'],20,-15,6,68)

FAR=[(425,390,.91),(665,407,.80),(887,390,.95),(1066,403,.88),(1230,420,.89),(1432,396,.88),(1655,415,1),(1862,389,.89),(2050,407,.92),(2240,388,.92)]
NEAR=[(316,247),(536,244),(1000,245),(1502,245),(1770,246),(1992,244),(2310,242)]
def parts(what):
    _,m=start(139)
    objs,sp={},[]
    def add(name,Y,near,fn):
        q=dict(n=name,k=name+str(near)+'.0',near=min(near,1),up=near//2,Y=Y)
        sp.append(q)
        for r in (0,1):
            g=blank(m)
            fn(g,r)
            v=np.vstack([p for a in g.values() for p in a.V if len(p)])
            x,y=v[:,0]+AX*v[:,1],v[:,2]+BY*v[:,1]
            q['ab'[r]]=[round(float(u),2) for u in (x.min()-1.5,y.min()-1.5,x.max()+1.5,y.max()+1.5)]
            objs[q['k'],r]=place(g,name+str(r),m) if not (q['up'] and r) else []
    for k,(x,Y,s) in enumerate(FAR):
        def build(g,r):
            # 厂房的地基也要顺着远处收；不然出铁口会越过驳岸，伸到水面上。
            with OnLocal(g,(x-AX*Y,Y,float(bend(Y))-1),upright()@np.diag([s,s*float(pp(Y))*.83,s])) as t: factory(t,k,r)
        add('v'+str(k),Y,0,build)
    add('bridge',300,1,lambda g,r: across(g,sy,bridge,r))
    for Y in (246,348):
        def mast(g,r):
            p=float(pp(Y))
            def post(q):
                with On(q,XB+AX*Y+21*p,Y,p,dz=5*p) as t:
                    cyl(t['iron'],(0,0,0),(0,0,39),1.4,'#5b4b3b')
                    blk(t['win'],(-3,-3,37),(3,3,44),'#ffac55')
            across(g,sy,post)
        add('bridge',Y,2,mast)
        q=sp[-1]
        if Y==246:
            for r in (0,1): objs['mast',r]=objs.pop((q['k'],r))
            q['k']='mast'
    def station(g,r):
        with On(g,1373,246,.93,dz=-1) as t: signal(t,r)
    add('farm',246,1,station)
    for k,(x,Y) in enumerate(NEAR):
        def build(g,r):
            # 渣罐车和堆着的铁桶是圆口的，也摆正
            with On(g,x+AX*Y,Y,.88,dz=-2,up=.5 if k in (0,1,3,5) else None) as t: equipment(t,k,r)
        add('t'+str(k),Y,1,build)
    groups=[[],[]]
    for q in sp:
        nr=q['near']; a,b=q['a'],q['b']
        u=[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])]
        hit=lambda v:u[0]<v[2]+4 and v[0]<u[2]+4 and u[1]<v[3]+4 and v[1]<u[3]+4
        group=next((i for i,c in enumerate(groups[nr]) if not any(hit(v) for v in c)),len(groups[nr]))
        if group==len(groups[nr]): groups[nr].append([])
        groups[nr][group].append(u)
        q['g']=group
    with open(os.path.join(OUT,'land.json'),'w') as fp: json.dump(dict(box=BX,sp=sp),fp)
    print('分组',list(map(len,groups)),flush=True)
    def show(which):
        for key,o in objs.items(): TH.hide(o,key not in which)
    for pre in what:
        # 近景工件投到地上的影子另出，不能留在亮灯图里。
        if pre=='shadow':
            m['pud']=mat('水洼',.09,.04,.1,.16,grime=.02)
            rng.bit_generator.state = np.random.default_rng(11).bit_generator.state
            C.rng = np.random.default_rng(11)
            g=blank(m)
            terrain(g); rails(g); junk(g); channel(g)
            floor=place(g,'接影',m)
            TH.see(floor)
            for r in (0,1):
                show({(q['k'],r) for q in sp if q['near']})
                bake('sh'+'ab'[r],BX['near'],K)
            TH.hide(floor)
            TH.see([o for group in objs.values() for o in group])
            continue
        if pre=='e': TH.lightsoff(m,5)
        for nr in (0,1):
            k=K*(1 if nr else .76)
            bb=BX['fore' if nr else 'far']
            for i in range(len(groups[nr])):
                n=f'{pre}{nr}{i}'
                r=int(pre=='b')
                show({(q['k'],r) for q in sp if q['near']==nr and q['g']==i})
                if pre=='e': shoot(n,bb,k/2,8 if TEST else 32)
                else:
                    shoot(n,bb,k,10 if TEST else 40)
                    if not TEST:
                        season(n+'_m',bb,k/2)
                        bake(n,bb,k)

if __name__=='__main__' and 'parts' in ARGS:
    parts(ARGS[1:] or ['shadow','a','b','e'])
