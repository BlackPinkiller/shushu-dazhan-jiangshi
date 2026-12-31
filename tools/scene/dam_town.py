"""白水坝后院和牧场。三段地形共享坡度与随机种子，活动范围内只铺低矮草石。"""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from dam import *
from mill_town import gz,gz0,section,PLOTS,Z
K=TEST or 2.
def fixed(g):
    # 原路、棚下的案板和鸡栏连同灯的位置都与鼠鼠的动作对齐。
    env=dict(vars(TH),G=g,gz=gz,pp=pp)
    init=section('import scrap as S;', '# ---- 菜地')
    path=section('def path(', '# ---- 伙房')
    canopy=section('hx0, hx1, v0, v1', 'for i, x in enumerate(np.arange(hx0')
    yard=section('# 棚子底下：案板','for i in range(8): pl((cx')
    pen=section('V, F = cube(1); Q[\'glass\'].add(V * (7,', 'M_ = rot(0, math.pi / 2')
    other=section('yr = np.random.default_rng(712)', 'for x in np.arange(-2294')+section('for x in (-2052, -1948)', 'n = 5200;')
    exec(init+path+canopy+yard+pen+other,env)
    for k,o in env['Q'].items():
        if o.n: g[k].merge(o)
    with OnLocal(g,(-1092,94,Z-3),rot(0,0,.018)) as t:
        cabin(t,False,119,62,68,7)
        lathe(t['iron'],(-38,-6,84),[(0,5),(26,5),(29,7),(31,7)],'#544839')
    for x in range(-1240,-1039,12):
        plank(g['wood'],(x,7,Z+59),(x,83,Z+82),11.9,4.6,pick(CEDAR),n=3,rough=.014)
    for y in (9,42,75):
        cyl(g['wood'],(-1246,y,Z+62+(y-9)*.30),(-1030,y,Z+62+(y-9)*.30),2.1,pick(WOOD),8)
    with OnLocal(g,(-1430,34,Z+15),np.eye(3)) as t: cabin(t,False,58,33,39,4)
    wx,wy=-1520,236
    z=float(env['gy'](wx,wy))
    with OnLocal(g,(wx,wy,z),upright()) as t:
        for x in (-16,16):
            for y in (-14,14): ibeam(t['iron'],(x,y,0),(x*.16,y*.16,134),4)
        for h in (18,52,86,120):
            cyl(t['iron'],(-16+h/10,-12,h),(16-h/10,-12,h),1.3,'#645443')
        cyl(t['iron'],(0,-9,134),(0,10,134),3,'#6d4a38')

def floor(g):
    x,y=np.meshgrid(np.arange(-3990,132,4.5),np.r_[np.arange(-916,420,4.5),np.geomspace(424,1320,70)],indexing='ij')
    z=gz(x,y)+(fbm(x*.03,y*.03)*4-6)*pp(y)
    c,v=meadow(x,y)
    c=mix(c,lin('#806d52'),.63*ss(.06,.6,v+.38*fbm(x*.007,y*.007,0,4)))
    vs,fs=grid(x,y,z)
    ok=((gz0(x,y)>-8.6)|((y<-92)&(x<-135)))&~((y<-331)&(x>-470))
    g['soil'].add(vs,fs[ok.ravel()[fs].all(1)],c.reshape(-1,3))
    x=rng.uniform(-3680,-46,14520); y=rng.uniform(-715,250,len(x))
    ok=(gz0(x,y)>9)&~((x>-1510)&(x<-975)&(y>-379)&(y<80))
    x,y=x[ok],y[ok]
    z=gz(x,y)+fbm(x*.03,y*.03)*4-6
    points=np.c_[x,y,z]
    TH.blades(g['grass'],points,rng.uniform(2,9,len(z)),.42,MEADOW,.46,5)
    rocks(g['rock'],points[::4],rng.uniform(1.2,5.8,len(z[::4])),GRANITE)
    for x in range(-3590,-884,28):
        y=128+10*math.sin(x*.011)
        if -2900<x<-2830: continue
        z=float(gz(x,y))
        cyl(g['wood'],(x,y,z-12),(x,y,z+27),2.45,pick(CEDAR),8)
        for h in (9,21):
            cyl(g['wood'],(x,y,z+h),(x+28,y+3,z+h),1.75,pick(WOOD),8)

def pasture(g):
    # 引水管靠近西侧山坡，围栏后留出足够距离放宿舍和牛棚。
    row=(-3300,-3030,-2570,-2180,-1632,-1330,-940)
    for i,x in enumerate(row):
        with OnLocal(g,(x,224,408),upright()@rot(0,0,.025*(i-3))) as t:
            cabin(t,False,184 if i%2 else 157,75,61 if i%2 else 82,i+12)
            if i%2==0:
                for j,a in enumerate(range(-65,68,19)):
                    blk(t['wood'],(a-6,-41,45),(a+6,-38,67),'#4e392f')
                    window(t,a,-41.4,48,10,15,i*15+j,(i+j)%5 in (1,2,4))
            else:
                for a in (-58,-18,22):
                    blk(t['wood'],(a,-42,0),(a+35,-37,49),'#53372b')
                    for u in (1,-1): cyl(t['wood'],(a+2,-43,25-21*u),(a+33,-43,25+21*u),1.6,'#927454',7)
                for j in range(6):
                    x=90+14*(j%3)
                    blk(t['bag'],(x,-46,j//3*13),(x+14,-26,j//3*13+13),'#9c8653',.42,4,.043)
    pipes=(-2980,-2927,-1891,-1847)
    for x in pipes:
        b=np.zeros(3); a=np.array((-222,149,119.))
        foot=np.array((x+68,150,429.))
        with OnLocal(g,foot,upright()) as t:
            if x in pipes[::2]:
                # 进水口落在管线后方，共用闸室和检修栈道。
                blk(t['conc'],(-254,150,-63),(-139,204,144),'#73716a',.13,4,.019)
                for u in (-254,-202,-145):
                    blk(t['conc'],(u,145,-62),(u+7,152,145),'#8b8274',.07,4)
                blk(t['conc'],(-258,142,143),(-135,205,148),'#888177')
                for u in range(-255,-134,20):
                    cyl(t['iron'],(u,142,147),(u,142,161),1,'#77573f')
                for h in (154,161):
                    cyl(t['iron'],(-255,142,h),(-135,142,h),1,'#815e40')
            cyl(t['paint'],a,b,18,'#536868',24)
            for p in np.linspace(0,1,11):
                c=a+(b-a)*p
                cyl(t['iron'],c,c+(b-a)*.012,20.7,'#756758',22)
                if round(p*10)%3==0:
                    u,v,z=foot+upright()@c
                    base=float(gz(u,v))-z+c[2]-15
                    blk(t['conc'],(c[0]-11,c[1]-13,base),c+(11,13,-10),'#747571')
            tb(t['paint'],[b,b+(16,-10,-9),b+(18,-12,-11),b+(24,-14,-32)],18,lin('#506362'),24)
    def crowded(x,y):
        u=x+AX*y
        return (any(abs(u-a-AX*224)<99 for a in row) or
                any(-191<u-a-AX*150<99 for a in pipes))
    for j in range(99):
        x=R(-3770,-802); y=R(248,335)
        z=float(gz(x,y))-12
        h=R(72,148)
        if crowded(x,y): continue
        with OnLocal(g,(x,y,z),upright(.26)) as t: pine(t,h,620+j)
    for j in range(28):
        x=R(-3590,-750); y=R(152,211)
        if -1640<x<-1360: continue
        h=R(63,151)
        if crowded(x,y): continue
        with OnLocal(g,(x,y,float(gz(x,y))-12),upright()) as t: pine(t,h,520+j)
    for j,x in enumerate((-3550,-3441,-2778,-2360,-1473,-1155,-1095,-806)):
        with OnLocal(g,(x,238,402),upright(.26)) as t: pine(t,91+(j*43)%63,826+j)

def slope(g,stage):
    for j,y in enumerate(range(-380,321,84)):
        for x in range(-855,-188,32):
            z=float(gz(x,y))
            if z<10 or z>414: continue
            for u in range(3):
                a=x+u*3
                blk(g['rock'],(a-17,y-4,z-36+12*u),(a+15,y+10,z-23+12*u),pick(GRANITE),.34,3,.06)
    for j in range(43):
        y=R(-267,280); x=R(-745,-208); z=float(gz(x,y))
        if z<24 or z>413: continue
        if any(abs(x-u-(i%2)*28)<50 and abs(y-v)<32 for i,v in enumerate((-290,-202,-114,-26,62,150,231)) for u in range(-729,-210,106)): continue
        with OnLocal(g,(x,y,z-10),upright() if y>=205 else np.eye(3)) as t: pine(t,R(44,107),190+j)
    for j,y in enumerate((-290,-202,-114,-26,62,150,231)):
        for i,x in enumerate(range(-729,-210,106)):
            x=x+(j%2)*28; z=float(gz(x,y))
            if z<10 or z>412 or x+AX*y<-721: continue
            if (j*3+i*5)%11>=(2,5,8)[stage]: continue
            seed=701+i+j*19
            rng.bit_generator.state=np.random.default_rng(seed).bit_generator.state
            C.rng=np.random.default_rng(seed)
            M=rot(0,0,R(-.095,.095))@np.diag([R(.84,1.02),.91,R(.8,1.07)])
            with OnLocal(g,(x,y,z-1),upright()@M if y==231 else M) as t:
                for u in (-37,0,37):
                    for v in (-20,20):
                        cyl(t['wood'],(u,v,-64),(u,v,5),3.3,pick(CEDAR),8)
                    ibeam(t['iron'],(u,-21,-29),(u,21,4),3)
                blk(t['rock'],(-44,-28,-6),(44,28,5),'#756e62',.21,3,.025)
                width=73+6*((i+j)%3)
                cabin(t,False,width,43+5*(j%2),39+6*((i+j)%3),seed)
                if (i+j)%3==1:
                    for x1 in (-32,32): cyl(t['wood'],(x1,-33,-18),(x1,-33,38),2.1,pick(WOOD),7)
                    slab(t['wood'],(-38,-39,37),fr((1,0,0),(0,20,8)),76,21,3.4,pick(WOOD))
                if i%2: crate(t,(23,-32,6),(14,13,12),.12,'#845837')
                ladder(t['wood'],28,-31,-34,10,10)
    for i,(x,y) in enumerate(((-395,120),(-537,30),(-350,-55),(-583,-164),(-651,156),(-267,160))):
        if i>stage*2+1: continue
        a=(x,y,float(gz(x,y))+74); b=(x-119,y+14,float(gz(x-119,y+14))+78)
        for p in (a,b): cyl(g['wood'],(p[0],p[1],p[2]-86),p,2.3,'#4d3d2d')
        u=np.linspace(0,1,24)
        points=np.outer(1-u,a)+np.outer(u,b)
        points[:,2]-=50*u*(1-u)
        tb(g['rub'],points,.74,lin('#2d2a25'),6)
        for p in points[2::4]: cyl(g['win'],p,p-(0,0,5),1.65,'#ffb34f')

def plots(g,m):
    # 木质冷床侧面嵌旧窗扇，两端高、中间敞开，种植层仍能看到土垄。
    items=[]
    for i,(u,v) in enumerate(PLOTS):
        x,y=(i%4)*148+74,(i//4)*100+43
        items.append([x,y,u+AX*v-146,Z+BY*v])
        with OnLocal(g,(x-AX*y/BY,y/BY,0),np.eye(3)) as t:
            a,b=np.meshgrid(np.linspace(-45,45,56),np.linspace(-25,25,38),indexing='ij')
            z=3+2.4*np.cos(b/16.7*math.tau)+fbm(a*.24+i,b*.21,0,i+1)*1.7
            t['soil'].add(*grid(a,b,z),pick(['#553827','#483021','#61412c']))
            for s in (-1,1):
                blk(t['wood'],(-48,s*27-1.3,-2),(48,s*27+1.3,6.7),pick(WOOD),.14,4,.016)
                blk(t['wood'],(s*47-1.4,-27,-2),(s*47+1.4,27,7.6),pick(WOOD),.14,4,.018)
                h=14+s*2
                for j in range(6):
                    a=-47+j*15.7
                    blk(t['glass'],(a,s*27-.4,6),(a+15.3,s*27+.5,h-1),'#506970')
                    blk(t['wood'],(a,s*27-1,6),(a+1.4,s*27+1,h),pick(WOOD))
                blk(t['wood'],(-48,s*27-1.3,h-1),(48,s*27+1.3,h+1),pick(WOOD))
                for j in (-1,1):
                    blk(t['wood'],(s*47-2,j*27-2,-3),(s*47+2,j*27+2,16),'#846345')
                    cyl(t['wood'],(s*47,0,23),(s*47,j*27,14+j*2),1.47,'#967550',7)
                for j in range(4):
                    a=-26+j*13
                    blk(t['glass'],(s*47-.4,a,7),(s*47+.5,a+12,14),'#576b6a')
                    cyl(t['wood'],(s*47,a,6),(s*47,a,15),.9,'#957049',6)
            cyl(t['wood'],(-47,0,23),(47,0,23),1.05,'#806247',7)
            for x in (-29,29):
                cyl(t['iron'],(x,0,22),(x,0,18),.76,'#363530',6)
                lathe(t['win'],(x,0,15),[(0,.8),(2,2.3),(4,1.7)],'#ffbc57',12)
                lathe(t['paint'],(x,0,18),[(0,3.8),(2,1.7),(3,1.4)],'#516f65',12)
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
    place(g,'冷床',m)
    if TEST: return shoot('plots',(0,0,592,410),K,12)
    photo('plots',(0,0,592,410),K,m)

def main(n):
    g,m=begin_dam(220)
    if n=='plots': return plots(g,m)
    floor(g); fixed(g); pasture(g)
    slope(g,int(n[-1]) if n.startswith('camp') else 0)
    place(g,'山坡牧场',m)
    box={'west':(-3380,-160,-2100,800),'yard':(-2100,-160,-760,800)}.get(n,(-1090,-160,60,800))
    if TEST: shoot(n,box,K,12)
    else: photo(n,box,K,m,True,tiles=2)

if __name__=='__main__':
    for n in ARGS or ['plots','yard','camp0','camp1','camp2','west']: main(n)

