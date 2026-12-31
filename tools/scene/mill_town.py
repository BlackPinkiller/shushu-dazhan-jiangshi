"""高炉下的营地。西边、后院、营地共用同一片坡和同一组固定建筑，单独拍可开垦的木箱。"""
import os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mill import *
K=TEST or 2.
Z=420
def source(name):
    with open(os.path.join(HERE,name+'.py'),encoding='utf8') as fp: return fp.read()
town=source('town')
# 营地页的走路和点击都按这条坡计算。直接沿用原坡面，免得两处公式日后改岔。
exec(town[town.index('ys_ ='):town.index('begin(); M =')])
exec(town[town.index('edge ='):town.index('# 后院：坡顶')])
yard=source('yard')
def section(a,b): return yard[yard.index(a):yard.index(b,yard.index(a)+1)]
with open(os.path.join(HERE,'../../src/lot.js'),encoding='utf8') as fp:
    PLOTS=json.loads(re.search(r'const PLOTS = (\[.*?\]);',fp.read()).group(1))

def fixed(g):
    # 沿用棚、栅栏、锅灶前的案板、灯和小路的精确位置，地块与道具留给 plots()。
    env=dict(vars(TH),G=g,gz=gz,pp=pp)
    init=section('import scrap as S;', '# ---- 菜地')
    path=section('def path(', '# ---- 伙房').replace('z = float(gy(x, y))','z = max(416., float(gy(x, y)))')
    canopy=section('hx0, hx1, v0, v1', 'for i in range(8): pl((cx')
    pen=section('for s in (-1, 1): S.corr', 'M_ = rot(0, math.pi / 2')
    other=section('yr = np.random.default_rng(712)', 'for x in np.arange(-2294')+section('for x in (-2052, -1948)', 'n = 5200;')
    exec(init+path+canopy+pen+other,env)
    q=env['Q']
    for k,o in q.items():
        if o.n: g[k].merge(o)
    # 伙房在棚后，旧铁皮包墙，屋脊穿出排烟管。
    with OnLocal(g,(-1092,92,418),rot(0,0,.02)) as t:
        blk(t['brick'],(-55,-32,-5),(55,32,53),'#674436')
        for j in range(4):
            corr(t['paint'],(-55+j*28,-33,-2),fr((1,0,0),(0,0,1)),28,54,pick(PAINT))
        corr(t['paint'],(56,-32,0),fr((0,1,0),(0,0,1)),65,53,lin('#5e6b68'))
        for s in (-1,1): corr(t['paint'],(-60,0,78),fr((1,0,0),(0,s*40,-25)),120,49,lin('#744431'),6,2)
        for a in (-38,8,32):
            blk(t['win'],(a,-35,22),(a+16,-34,43),'#ffbc56')
            blk(t['iron'],(a+7,-36,21),(a+9,-34,44),'#382f2a')
        for a in (-39,25):
            lathe(t['iron'],(a,6,54),[(0,5),(39,5),(41,8),(43,8),(45,4)],'#58493e')
    for j in range(3):
        corr(g['paint'],(-1459+j*19.5,16.6,436),fr((1,0,0),(0,0,1)),20,42,pick(['#82412f','#733e34','#766c56']),5,.86,dent=.28)
    corr(g['paint'],(-1401,17,436),fr((0,1,0),(0,0,1)),34,42,lin('#765241'),5,.86)
    # 风车叶轮在游戏里另画，这里接一座旧泵架。
    wx,wy=-1520,236
    z=float(env['gy'](wx,wy))
    for x in (-16,16):
        for y in (-14,14): ibeam(g['iron'],(wx+x,wy+y,z),(wx+x*.16,wy+y*.16,z+134),4)
    for h in (18,52,86,120): cyl(g['iron'],(wx-16+h/10,wy-12,z+h),(wx+16-h/10,wy-12,z+h),1.3,'#645443')
    cyl(g['iron'],(wx,wy-9,z+134),(wx,wy+10,z+134),3,'#6d4a38')

def floor(g):
    x,y=np.meshgrid(np.arange(-3990,132,4.5),np.r_[np.arange(-916,420,4.5),np.geomspace(424,1320,70)],indexing='ij')
    n=fbm(x*.019,y*.014,0,20)
    f=fbm(x*.07,y*.08,0,11)
    z=gz(x,y)+(fbm(x*.03,y*.03)*4-6)*pp(y)
    c=lin('#615449')+(lin('#383635')-lin('#615449'))*ss(-.6,.5,n+.45*f)[...,None]
    v,fs=grid(x,y,z)
    # 最低一级墙后能看见坡底。让煤渣地再伸进墙下一段，遮住墙头斜边的空隙。
    ok=((gz0(x,y)>-8.6)|((y<-92)&(x<-135)))&~((y<-331)&(x>-470))
    g['soil'].add(v,fs[ok.ravel()[fs].all(1)],(c*(1+.23*f)[...,None]).reshape(-1,3))
    # 空地只铺地坪。熏黑的伸缩缝、沉降的板角、几块换过的补板，均在鼠脚下。
    for j,y in enumerate(range(-722,145,68)):
        for x in range(-3700+52*(j%2),-925,104):
            if x>-1520 and y < -400: continue
            if x < -1520 and rng.random()<.48: continue
            if x>-1016 and y<-187: continue
            z=float(gz(x,y))
            if z<410: continue
            blk(g['conc'],(x-51.4,y-33.6,360),(x+51.4,y+33.6,416+R(-1.2,.8)),pick(['#71685f','#6e665d','#68635e','#615f5b']),.13,4,.015)
            if rng.random()<.14:
                slab(g['iron'],(x-32,y-8,417),rot(0,0,R(-.13,.13)),R(22,45),18,1.3,pick(IRON))
    x=rng.uniform(-3580,-40,3000); y=rng.uniform(-698,230,len(x))
    ok=(gz0(x,y)>12)&~((x>-1520)&(x<-960)&(y>-372)&(y<80))
    x,y=x[ok],y[ok]
    rocks(g['soil'],np.c_[x,y,gz(x,y)-4],rng.uniform(1.3,6.1,len(x)))
    for j,x in enumerate(range(-3610,-887,30)):
        y=128+10*math.sin(x*.011)
        if -2900<x<-2830: continue
        z=float(gz(x,y))
        ibeam(g['iron'],(x,y,z-9),(x,y,z+29),4)
        for h in (11,24): cyl(g['iron'],(x,y,z+h),(x+30,y,z+h),1.7,'#796a59',7)
    for x in (-3230,-2455,-1834,-909):
        t=TH.geos()
        TH.tree(t,88,True,0,int(-x),lean=.16)
        g['wood'].merge(t['wood'],t=(x,167,412))
    for x in range(-3460,-980,138):
        y=R(-615,-456)
        TH.blades(g['grass'],np.c_[rng.normal(x,14,34),rng.normal(y,6,34),np.full(34,414.)],rng.uniform(5,14,34),.45,DRY)

def plant(g):
    # 后院上方留出整排厂房，在可建范围之外。所有片子连着拍，过界的管子也能接上。
    furnaces=(-2930,-1910,-885)
    for i,x in enumerate(range(-3600,-702,186)):
        if min(abs(x-X) for X in furnaces)<111: continue
        with OnLocal(g,(x,224,412),upright()@np.diag((1,.91,1.))) as t:
            shed(t,False,184,76+15*(i%3),i%5==0,i%4==0)
            if i%3==0:
                for u in (-65,-28): lathe(t['brick'],(u,18,0),[(0,17),(155,10),(159,12)],'#814837')
    for x in furnaces:
        with OnLocal(g,(x,242,float(gz(x,242))-10),upright()@np.diag([1.05,.84,.79])) as t: furnace(t,0)
    for x in range(-3580,-740,88):
        y=160
        ibeam(g['iron'],(x,y,404),(x,y,509),6)
        ibeam(g['iron'],(x,y,474),(x+31,y,501),4)
        for z in (476,501):
            cyl(g['paint'],(x,y,z),(x+88,y,z),7.4,'#8b5637')
            cyl(g['iron'],(x+6,y,z),(x+10,y,z),8.8,'#5a4737')
    for j,x in enumerate((-2590,-2388)):
        with OnLocal(g,(x,91,417),np.eye(3)) as t:
            blk(t['iron'],(-92,-26,12),(92,26,19),'#3d3934')
            for a in (-76,-55,55,76): wheel(t['iron'],a,-21,9,10)
            blk(t['paint'],(-86,-24,18),(86,24,67),['#774330','#505c55'][j])
            for a in range(-78,79,22):
                blk(t['iron'],(a-2,-26,18),(a+1,26,67),'#675546')
                blk(t['win' if (a+j)%3 else 'glass'],(a+4,-25,39),(a+17,-24,59),'#ffc875' if (a+j)%3 else '#1b2327')
            corr(t['iron'],(-91,-27,68),fr((1,0,0),(0,1,0)),182,54,lin('#6c645b'))
            lathe(t['iron'],(48,0,66),[(0,5),(26,5),(28,7),(30,7)],'#4f483e')
            ladder(t['iron'],-84,-28,6,76)

def slope(g,stage):
    for y in range(-385,320,79):
        for x in range(-780,-173,105):
            z=float(gz(x,y))
            if z<28 or z>407: continue
            for i in range(7):
                u=x-55+i*15
                h=float(gz(u,y-35))
                if h<0: continue
                blk(g['paint'],(u,y-39,h-53),(u+14.5,y-34,h+9),pick(IRON),.14,2)
                ibeam(g['iron'],(u,y-38,h-48),(u,y-38,h+12),3.8)
            ibeam(g['iron'],(x-55,y-40,float(gz(x-55,y-35))+6),(x+50,y-40,float(gz(x+50,y-35))+6),5)
    for x,y,h in ((-630,260,133),(-590,248,154),(-545,240,160)):
        with OnLocal(g,(x,y,float(gz(x,y))-23),np.eye(3)) as t:
            lathe(t['paint'],(0,0,0),[(0,20),(h,19),(h+10,12),(h+14,1)],'#785343')
            for z in range(10,h,28): ring(t['iron'],(0,0,z),20,1.6,'#483934')
    for x in range(-750,-206,56):
        y=286; z=float(gz(x,y))
        ibeam(g['iron'],(x,y,z-16),(x,y,z+97),6)
        cyl(g['paint'],(x,y,z+92),(x+56,y,float(gz(x+56,y))+92),9,'#76503a')
        if x==-246: cyl(g['paint'],(x+56,y,float(gz(x+56,y))+92),(x+56,y,float(gz(x+56,y))-6),9,'#76503a')
    # 三步由同一组住棚往坡脚扩建；老房的朝向、颜色和地基保持不动。
    for j,y in enumerate((-290,-202,-114,-26,62,150,231)):
        for i,x in enumerate(range(-729,-210,106)):
            x=x+(j%2)*28; z=float(gz(x,y))
            if z<10 or z>412 or x+AX*y<-737: continue
            if (j*3+i*5)%11>= (2,5,8)[stage]: continue
            seed=701+i+j*19
            rng.bit_generator.state=np.random.default_rng(seed).bit_generator.state
            with OnLocal(g,(x,y,z-7),rot(0,0,R(-.095,.095)) @ np.diag([R(.88,1.02),1,R(.78,1.18)])) as t:
                for u in (-38,38):
                    for v in (-23,23): ibeam(t['iron'],(u,v,-58),(u,v,9),5)
                blk(t['conc'],(-46,-31,1),(46,30,9),'#6f665c')
                if (i+j)%4==0:
                    container(t,(0,0,9),82,47,42,'#605344',1.57)
                    drumcan(t,(-33,-31,9),'#863d2e')
                    for a in (0,21): crate(t,(a,-32,9),(17,15,15),R(-.15,.15))
                    for a in (-15,12): tire(t['rub'],(a,2,54),9,6)
                    continue
                container(t,(0,0,9),82,47,42,'#6b5846' if i%2 else '#555d59',1.57)
                for a in (-27,9):
                    blk(t['iron'],(a-2,-25,22),(a+17,-23,42),'#453830')
                    on=rng.random()>.32
                    blk(t['win' if on else 'glass'],(a,-26,24),(a+15,-25,40),'#ffae53' if on else '#252424')
                    blk(t['iron'],(a+7,-27,24),(a+8.4,-25,40),'#524336')
                corr(t['paint'],(-46,-34,49),fr((1,0,0),(0,1,.19)),92,67,pick(PAINT),6,1.4)
                if (i+j)%3==0:
                    slab(t['iron'],(-37,-21,53),rot(.19,0,.1),37,29,1.5,pick(IRON))
                    tire(t['rub'],(-18,-9,59),9,6,rot(.19,0,0))
                cyl(t['iron'],(28,0,53),(28,0,77),3,'#584d41')
                crate(t,(-17,-32,9),(18,12,11),.09)
                ladder(t['iron'],33,-33,-24,12,9)
    for i,(x,y) in enumerate(((-395,120),(-537,30),(-350,-55),(-583,-164),(-651,156),(-267,160))):
        if i>stage*2+1: continue
        z=float(gz(x,y))
        a=(x,y,z+74); b=(x-119,y+14,float(gz(x-119,y+14))+78)
        for p in (a,b): cyl(g['iron'],(p[0],p[1],p[2]-84),p,1.5,'#413a33')
        u=np.linspace(0,1,24)
        P=np.outer(1-u,a)+np.outer(u,b)
        P[:,2]-=39*u*(1-u)
        tb(g['rub'],P,.65,lin('#2d2a25'),6)
        for p in P[2::4]: cyl(g['win'],p,p-(0,0,5),1.6,'#ffb34f')

def plots(g,m):
    # 各格隔开搭，木框不互相遮挡，也不会把灯杆、推车烘进田里。
    items=[]
    for i,(u,v) in enumerate(PLOTS):
        x,y=(i%4)*148+74,(i//4)*100+43
        items.append([x,y,u+AX*v-146,Z+BY*v])
        with OnLocal(g,(x-AX*y/BY,y/BY,0),np.eye(3)) as t:
            a,b=np.meshgrid(np.linspace(-45,45,56),np.linspace(-25,25,38),indexing='ij')
            z=3+2.4*np.cos(b/16.7*math.tau)+fbm(a*.24+i,b*.21,0,i+1)*1.7
            t['soil'].add(*grid(a,b,z),pick(['#553827','#483021','#61412c']))
            for s in (-1,1):
                blk(t['wood'],(-48,s*27-1.3,-2),(48,s*27+1.3,7.8),pick(WOOD),.14,4,.016)
                blk(t['wood'],(s*47-1.4,-27,-2),(s*47+1.4,27,7.6),pick(WOOD),.14,4,.018)
                for j in (-1,1): blk(t['iron'],(s*47-2,j*27-2,-3),(s*47+2,j*27+2,10),'#82664a')
            if i%3==1: blk(t['paint'],(-42,-31,5),(-36,-30,15),pick(PAINT))
    for j,(a,b,u,v) in enumerate((('M_ = rot(0, math.pi / 2','sx_, sy_ =',-1036,-120),('sx_, sy_ =','for i in range(60): s0',-1344,-228))):
        t=blank(m)
        env=dict(vars(TH),G=t,gz=gz)
        exec(section('import scrap as S;','# ---- 菜地')+section(a,b),env)
        x,y=370+148*j,322
        items.append([x,y,u+AX*v-146,Z+BY*v])
        for src in (env['Q'],t):
            for k,o in src.items():
                if o.n: g[k].merge(o,t=(x-u-AX*v,0,y-Z-BY*v))
    with open(os.path.join(OUT,'plots.json'),'w') as fp: json.dump(items,fp)
    place(g,'菜箱',m)
    photo('plots',(0,0,592,410),K,m,glow=False)

def main(n):
    g,m=start(220)
    if n=='plots': return plots(g,m)
    floor(g); fixed(g); plant(g)
    slope(g,int(n[-1]) if n.startswith('camp') else 0)
    place(g,'营地',m)
    box={'west':(-3380,-160,-2100,800),'yard':(-2100,-160,-760,800)}.get(n,(-1090,-160,60,800))
    if TEST: shoot(n,box,K,12)
    else: photo(n,box,K,m,True,tiles=2)

if __name__=='__main__':
    for n in ARGS or ['west','yard','camp0','camp1','camp2','plots']: main(n)
