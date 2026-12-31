"""盐角港。沿用河湾的海拔投影、道路和两条岸线，潮头单独切一层。"""
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,HERE)
base=os.path.abspath(os.path.join(HERE,'../../art/raw/port'))
os.environ.setdefault('OUT',os.path.join(base,'test' if os.getenv('T') else ''))
if os.path.normcase(os.path.abspath(os.environ['OUT'])) in [os.path.normcase(os.path.dirname(base)),os.path.normcase(os.path.join(os.path.dirname(base),'mill'))]:
    raise ValueError('盐角港原片要单独存放')
import mill as M
from mill import *

BOXES=['#873e2a','#46687a','#a47a3b','#456555','#9d4d32','#5e7379','#624031','#7a7e68']
K=TEST or 2.2
def fresh(seed=284):
    g,m=start(seed)
    # 岸桥的索具和空白天际线共占一张宽原片，留在渲染设备上去噪，免去大图回读。
    if not TEST and ('parts' in ARGS or any(a.endswith('port_town.py') for a in sys.argv)):
        bpy.context.scene.cycles.denoiser='OPTIX'
    m['soil']=mat('潮滩',.79,.57,.12,.25,grime=.14,stretch=(1,1,1),fine=1.45)
    kit.VEG['潮滩']=0.
    kit.FLAT.add('潮滩')
    g['pud']=Geo()
    m['pud']=mat('水洼',.055,0,.1,.14,grime=.01)
    return g,m

def cable(g,a,b,drop=7,r=.86,c='#423a30'):
    u=np.linspace(0,1,25)
    p=np.outer(1-u,a)+np.outer(u,b)
    p[:,2]-=4*drop*u*(1-u)
    tb(g,p,r,lin(c),6)
    return p

def bollard(g,x,y,z,r=6):
    lathe(g['iron'],(x,y,z),[(0,r*1.5),(3,r*1.5),(4,r),(r*2.6,r*.88),(r*2.8,r*1.34),(r*3.3,r*1.32)],'#48423b')
    for h in (.86,1.16,1.47):ring(g['bag'],(x,y,z+h*r),r*1.05,r*.145,'#948064')

def light(g,x,y,z,r=2.6,c='#ffc084'):
    lathe(g['iron'],(x,y,z),[(0,r*1.4),(1,r*1.38)],'#494a43',12)
    lathe(g['win'],(x,y,z+1),[(0,r),(r*1.6,r*.88),(r*2,.65)],c,14)
    cyl(g['iron'],(x,y,z+2*r),(x,y,z+2*r+1),r*1.31,'#565146',12)

def render(n,box,k,m,depth=False,face=False,glow=True):
    if TEST:
        sky(.62,2.6,(.42,-.55,.72) if face else KD,.6)
        shoot(n,box,k,10)
    else:
        photo(n,box,k,m,depth,face,tiles=2,glow=glow)


def buoy(g,p,s,color='#bd532c',tilt=.63):
    with OnLocal(g,p,rot(.23,tilt,.12)*s) as q:
        lathe(q['paint'],(0,0,-16),[(0,4),(6,14),(12,18),(26,18),(32,11),(33,5),(45,4)],color,32)
        lathe(q['paint'],(0,0,1),[(0,18.2),(5,18.2)],'#e6d6ac')
        for z in (-5,10,16): ring(q['iron'],(0,0,z),17.7 if z<15 else 10,1.1,'#5f4a36')
        ring(q['iron'],(0,0,29),5,1.6,'#4d4136')
        cyl(q['iron'],(0,-5,27),(0,-5,37),1.6,'#403e3b',8)

def stake(g,x,y,z,h=21):
    p=x+R(-6,6),y+R(-4,4),z+h
    cyl(g['wood'],(x,y,z-6),p,4.5,'#524938',12)
    cyl(g['wood'],p,np.add(p,(0,0,1)),4,'#978369',12)
    for i in range(2): ring(g['iron'],np.add(p,(0,0,-5-2*i)),4.6,.88,'#473b2f')
    return p

def beach(g,front=False):
    # 同一组潮沟控制细部高度、深色水边和洼地，不挪动路和桥。
    if not front:
        d=3.65 if TEST else 2.6
        x,y=np.meshgrid(np.arange(-451,2630,d),np.arange(-209,442,d),indexing='ij')
        z,r,fu=surf(x,y)
        n=fbm(x*.009,y*.016,0,21)
        ripple=fbm(x*.019,y*.104,0,8)
        gravel=fbm(x*.184,y*.154,0,45)
        pave=1-ss(.70,1.52,r+n*.26+ripple*.13)
        channel=1-ss(0,12,np.abs(y-151-15*np.sin(x*.024)-25*np.sin(x*.009)-ripple*6))
        z+=((1-pave)*(.68*ripple-2.8*channel)-1.86*fu*np.sin(y*.78+x*.012))*pp(y)
        def mix(a,b,t):return a+(b-a)*t[...,None]
        c=mix(lin('#77644e'),lin('#4e5145'),ss(-.26,.53,n+.22*ripple))
        c=mix(c,lin('#383f38'),.75*ss(.21,.66,n-.33*ripple))
        c=mix(c,lin('#393f3d'),np.clip(channel*.75+.18*ss(170,239,y),0,1))
        c=mix(c,lin('#79705f'),pave*(.76+.18*gravel))
        # 退潮后多道湿线，靠海的几条有盐沫。
        for i,h in enumerate((26,53,156,177,207,223,244)):
            dist=y-h-7*np.sin(.017*x+2*i)-9*n-5*ripple
            c*=1-(.11+.14*ss(130,205,y))[...,None]*np.exp(-(dist[...,None]/5.8)**2)
            c+=np.exp(-((dist[...,None]+5)/2.6)**2)*lin('#6d6856')*(.2+.15*gravel[...,None])
        v,f=grid(x,y,z)
        ok=y<Yn(x)+3.8
        g['soil'].add(v,f[ok.ravel()[f].all(1)],(c*(1+.24*gravel)[...,None]).reshape(-1,3))
        for idx,(a,b,w,h) in enumerate(list(L.PUD)+[(x,165+20*math.sin(x*.023),R(25,59),R(4,9)) for x in range(63,2510,132)]):
            t=np.arange(70)*math.tau/70
            r=1+.22*fbm(np.cos(t)*1.45+a,np.sin(t)*1.39,0,idx)
            X=a+w*r*np.cos(t);Y=b+1.26*h*r*np.sin(t)
            height=float(surf(a,b)[0])+.57
            v=np.vstack([np.c_[X,Y,np.full(70,height)],(a,b,height)])
            g['pud'].add(v,np.c_[np.arange(70),(np.arange(70)+1)%70,np.full(70,70)],lin('#384642')*R(.72,1.23))
        # 石子只在车辙间密铺，细碎贝壳随冲积带聚成小滩。
        x=rng.uniform(-196,2570,1990)
        y=L.road(x)+rng.uniform(-31,31,len(x))
        rocks(g['soil'],np.c_[x,y,surf(x,y)[0]-.3],rng.uniform(.47,1.8,len(x)),('#89765c','#5f594b','#494635','#877c6b'))
    for j in range(48 if front else 65):
        a=R(-120,2550)
        b=R(-154,-29) if front else R(174,241) if j%2 else R(-12,57)
        ss0=rng.uniform(1.2,4.7,19)
        X=rng.normal(a,12,len(ss0));Y=rng.normal(b,4,len(ss0))
        Z=surf(X,Y)[0]-.4 if not front else np.zeros(len(X))
        rocks(g['soil'],np.c_[X,Y,Z],ss0,('#5c503e','#4d493e','#342f26'))
        if j%3==0:
            TH.blades(g['grass'],np.c_[X,Y,Z],rng.uniform(6,17,len(X)),.53,['#66724b','#847744','#596143','#959466'],.58)
        if j%4==1:
            for i in range(22):
                x,y=a+R(-21,17),b+R(-5,6)
                z=0 if front else float(surf(x,y)[0])
                v,f=stone((R(2,5),R(1.8,3.1),R(1,2.2)),.84,3,.16,i)
                g['bag'].add(v@rot(.14,.35,R(-3,3))+(x,y,z+.65),f,pick(['#c3b391','#92846a','#b7a685','#918070']))
        if j%4==0:
            for i in range(6):
                t=np.linspace(0,1,16)
                x=a+R(-16,24)*t;y=b+R(-18,10)*t+1.6*np.sin(10*t+i)
                z=np.ones_like(t) if front else surf(x,y)[0]+.86
                tb(g['grass'],np.c_[x,y,z],np.maximum(.12,1.23*np.sin(t*2.8)),pick(['#42492e','#545830','#4b4830']),5)
    for j,a in enumerate(range(53 if front else 165,2420,184 if front else 231)):
        b=R(-117,-59) if front else R(185,234) if j%3==0 else R(-26,16)
        z=0 if front else float(surf(a,b)[0])
        if j%3==1:
            tire(g['rub'],(a,b,z+3),R(10,15),8,rot(.17,.16,.9))
            if front:tire(g['rub'],(a+21,b+2,z+6),12,8,rot(-.1,.38,.7))
        if j%5==0:
            buoy(g,(a,b,z+6),.98,'#b39138' if j%2 else '#a95033',1.14)
        if j%3!=1:
            p=stake(g,a+28,b,z,R(18,32))
            u=stake(g,a+57,b+3,z,R(11,31))
            cable(g['bag'],p,u,9,1.25,'#837156')
        if front:
            for i in range(j%4):
                plank(g['wood'],(a-58,b+i*9,1),(a-11,b+i*7-5,1.5),8,2.7,lin('#705e46'),(0,0,1),i,5)

def waterplane(g,y0,y1,x0=-860,x1=2780):
    x,y=np.meshgrid(np.arange(x0,x1,4.),np.arange(y0,y1,2.6),indexing='ij')
    n=fbm(x*.007,y*.019,0,15)
    v=fbm(x*.028,y*.144,0,43)
    f=fbm(x*.08,y*.41,0,16)
    z=bend(y)+pp(y)*(-4+.68*v+.82*np.sin(y*.39+n*3.4+v))
    c=lin('#365355')+(lin('#547566')-lin('#365355'))*ss(-.53,.51,n+.2*v)[...,None]
    c*=np.clip(1+.16*v+.13*f,.5,1.56)[...,None]
    c+=lin('#6b9089')*(ss(.29,.79,f*.56+v*.46)*.51)[...,None]
    a,b=grid(x,y,z)
    g['water'].add(a,b,c.reshape(-1,3))

def shore(g):
    waterplane(g,302,645)
    for k,(a,b,y) in enumerate(((-150,760,380),(1332,1920,389),(1920,2450,435))):
        z=float(bend(y))
        blk(g['conc'],(a-AX*y,y,-BY*y+float(sy(y))-15),(b-AX*y,y+49,z+.5),'#817e6f',.014,5)
        for j,x in enumerate(np.arange(a,b,38)):
            X=x-AX*y
            blk(g['conc'],(X,y-4,z-4),(X+37.7,y+8,z+2),'#847e70',.065,2)
            if j%3==1:tire(g['rub'],(X,y-5,z-5),8,5,rot(math.pi/2,0,0))
            if j%4==1:bollard(g,X+19,y+4,z+2,2.4)
    for j in range(142):
        x=R(1850,2540);y=R(408,495)
        C.tetra(g['conc'],(x-AX*y,y,float(bend(y))+R(-6,5)),R(9,26),rot(R(0,4),R(0,5),R(0,5)))

def horizon(g,deep=False):
    if deep:
        for x,y,s in ((-300,890,.24),(165,1000,.18),(545,1210,.26),(968,1050,.35),(1320,1240,.22),(1602,1040,.30),(2131,1070,.28)):
            with On(g,x,y,s,dz=-8,up=.12) as t:C.ship(t)
        for i,x in enumerate((-590,590,1670,2200)):
            w=R(212,411)
            X,Y=np.meshgrid(np.linspace(-w,w,122),np.arange(-81,84,5),indexing='ij')
            z=np.maximum(-14,(1-(X/w)**2)*(1-(Y/90)**2)*(R(23,66)+27*fbm(X*.01,Y*.016,0,i))-11)
            with On(g,x,1450,up=.12) as q:q['soil'].add(*grid(X,Y,z),lin('#4a5252'))
    else:
        waterplane(g,428,1180,-1750,2670)
        for x in (-760,-205,357,898,1532,1960,2390):
            with On(g,x,746,.40,dz=-3,up=.24) as q:
                for j in range(5):
                    u=R(-180,160)
                    C.tetra(q['conc'],(u,0,3),R(9,28),rot(.3,j,-.8))
                for j in range(3):
                    u=R(-185,185)
                    cyl(q['iron'],(u,0,0),(u,0,56+j*8),1.75,'#475257',8)
                    cable(q['iron'],(u-15,0,10),(u,0,56+j*8),3,.64)
                    cable(q['iron'],(u+29,0,7),(u,0,56+j*8),3,.64)

BX=dict(M.BX,city=(-1050,290,2500,510),hill=(-1100,278,2500,443),far=(-140,206,2500,654),fore=(-140,135,2500,425))
def ground(names):
    for n in names:
        g,m=fresh(183)
        if n in ('near','fore'): beach(g,n=='fore')
        elif n=='wat':waterplane(g,214,590)
        elif n=='bank':shore(g)
        else:horizon(g,n=='city')
        place(g,n,m)
        b=BX[n] if n!='fore' else (-140,-150,2500,60)
        k=K*(.60 if n in ('hill','city') else 1.)
        key='sea_'+n if n in ('hill','city') else n
        shoot(key,b,k,10 if TEST else 48,tiles=1 if TEST or n in ('hill','city') else 3)
        if TEST:continue
        if n=='near': normals('near_n',b,k/2)
        if n in ('near','hill','bank'):TH.ypass(key+'_y',b,k/2)
        if n not in ('wat','city'):season(key+'_m',b,k/2)
        if n=='bank':bake(n,b,k)

if __name__=='__main__' and 'ground' in ARGS:
    ground(ARGS[1:] or ['near','wat','bank','hill','city','fore'])


# 岸桥的走行台、司机室和索具各有支点。垮塌时上横梁摔到海侧，陆侧的腿留在轨道上。
def gantry(g,i,r):
    h=300 if not i else 274
    c=['#ad4935','#914033'][i]
    for x in (-46,46):
        for y in (-34,34):
            blk(g['iron'],(x-13,y-6,1),(x+13,y+6,12),'#524439')
            for u in (-7,7):wheel(g['iron'],x+u,y-5,5,5)
            if r:
                ibeam(g['paint'],(x,y,7),(x+R(-6,30),y+R(-9,14),R(35,85)),10,lin(c)*.62)
    with OnLocal(g,(9,0,18),rot(-.23,-.14,.04)@np.diag([.96,1,.20])) if r else OnLocal(g,(0,0,0),np.eye(3)) as t:
        C.crane(t,h,c)
        for y in (-34,34):
            for x in (-46,46):
                for a,b in ((.07,.145),(.32,.41),(.55,.64)):
                    ibeam(t['paint'],(x*(1-a*.27),y,a*h),(x*(1-b*.27),y,b*h),11.6,lin('#d0c5ac'))
            ibeam(t['iron'],(-45,y,.63*h),(45,y,.63*h),6,lin('#634c3d'))
        ladder(t['iron'],-35,-41,8,.68*h,10,8)
        for x in (-119,-31,57,145):
            ibeam(t['paint'],(x,-10,.68*h),(x+44,-10,.68*h),11.6,lin('#d7d1be'))
        for y in (-12,12):
            rail(t['iron'],-119,y,h*.76,355)
            ibeam(t['paint'],(-119,y,h*.75),(236,y,h*.75),3,lin(c))
            cable(t['iron'],(-81,y,h*.77),(19,0,h),2,.91)
            cable(t['iron'],(19,0,h),(233,y,h*.75),3,1.03)
        for u in (-108,-100,-92,-84,-76):
            blk(t['iron'],(u,-21,h*.77),(u+4,-19,h*.81),'#4e5049')
        for z in (h*.59,h*.65):
            blk(t['paint'],(94,-11,z),(116,11,z+3),'#c8b590')
        blk(t['iron'],(123,-17,h*.65),(156,17,h*.68),'#624739')
        blk(t['paint'],(122,-7,h*.3-5),(156,7,h*.3+1),'#dba34a')
        for u in range(124,154,6):
            cyl(t['iron'],(u,-7,h*.3),(u+3,-7,h*.3-5),1.4,'#392e21')
        if not i and not r:container(t,(139,0,h*.30-32),53,24,26,'#486777',1.57)
        else:hook(t,139,0,h*.3-5)
        if not r:
            light(t,18,0,h+4,3.4,'#ff5638')
            light(t,233,0,h*.75,2.7,'#ffb15e')
            blk(t['win'],(98,-10,h*.6),(107,-9,h*.645),'#ffc47a')
            for x in (-45,45):light(t,x,-34,h*.23)
        else:t['beam']=Geo()

def hook(g,x,y,z):
    a=np.linspace(-.64,3.86,26)
    cyl(g['iron'],(x,y,z),(x,y,z-8),2.1,'#957242')
    tb(g['iron'],np.c_[x-7*np.sin(a),y+0*a,z-14+7*np.cos(a)],np.linspace(3.3,.48,len(a)),lin('#a37236'),10)

def vessel(g,keel,r):
    if not keel:
        with OnLocal(g,(0,3,-48-24*r),rot(.38+r*.44,.06+.06*r,-.061)) as t:
            C.ship(t)
            for x in range(-210,248,41):
                tire(t['rub'],(x,-46,78),9,5,rot(1.57,0,0))
                cable(t['iron'],(x,-46,80),(x+4,-47,99),2,1.2)
            rail(t['iron'],-205,-45,98,435)
            for x in (-186,174):
                cyl(t['paint'],(x,0,94),(x,0,201),2.3,'#b9b098')
                cable(t['iron'],(x,0,199),(x+88,-22,109),9,1.05)
                if not r:light(t,x,0,201,4.3)
            if not r:
                for x in (-239,-228,-217,-206):
                    blk(t['win'],(x,-38,153),(x+6,-36,159),'#ffc88b')
            else:
                for a in (-120,27,95,180):
                    blk(t['iron'],(a,-33,106),(a+29,34,R(140,169)),'#302d29')
    else:
        # 倾覆的船露出弧形船底、龙骨、肋条、舵和螺旋桨。
        with OnLocal(g,(0,0,5-19*r),rot(-.31,.042+r*.12,.08)) as t:
            u,v=np.meshgrid(np.linspace(-1,1,110),np.linspace(-1.76,1.76,44),indexing='ij')
            w=np.minimum(1,(1.03-np.abs(u))**.54*2.12)
            x=u*196;y=np.sin(v)*w*53;z=np.cos(v)*48*w-9
            n=fbm(x*.043,y*.075,0,55)
            c=lin('#99492d')*(1+.41*n)[...,None]
            c[np.abs(v)>1.26]=lin('#313e40')
            t['paint'].add(*grid(x,y,z),c.reshape(-1,3))
            for j in (0,10,21,33,46,59,71,83,96,105):
                tb(t['iron'],np.c_[x[j],y[j],z[j]],1.42,lin('#694231'),8)
            tb(t['iron'],np.c_[x[:,22],y[:,22],z[:,22]+1],3,lin('#6a4534'),8)
            cyl(t['iron'],(-219,0,25),(-151,0,25),5,'#534c3d')
            for a in np.arange(0,math.tau,math.pi/2):
                v,f=stone((8,15,30),.76,5,.08,3)
                t['iron'].add((v+(0,0,13))@rot(a,.09,.56).T+(-210,0,25),f,lin('#8e6743'))
            if not r:
                cyl(t['iron'],(72,-6,32),(72,-6,57),1.6,'#61513f')
                light(t,72,-6,57,4.1,'#ff6a3c')
    if r:
        for o in g.values():
            for v in o.C: v[:,:3]*=.38

def windows(g,x,y,z,w,h,n=3,on=True):
    blk(g['iron'],(x-1,y,z-1),(x+w+1,y+1,z+h+1),'#373d3a')
    for j in range(n):
        a=x+w*j/n
        lit=on and j%4!=2
        blk(g['win' if lit else 'glass'],(a,y-1,z),(a+w/n-1.35,y,z+h),'#ffb660' if lit else '#202c31')
    blk(g['iron'],(x,y-1.4,z+h*.69),(x+w,y,z+h*.69+1),'#554333')

def cold(g,r):
    blk(g['conc'],(-91,-37,-7),(91,37,16),'#797568')
    for i in range(6):
        x=-90+30*i;h=R(15,74) if r else 81
        corr(g['paint'],(x,-36,13),fr((1,0,0),(0,0,1)),30,h-11,lin('#8e9288' if not r else '#554e43'),5,.86)
        if h>57:windows(g,x+2,-39,42,25,12,3,not r)
        blk(g['paint'],(x,-37,12),(x+30,-36,23),'#496066')
        x2=x+R(-10,12)*r
        corr(g['paint'],(x2,-44,h),fr((1,0,r*R(-.63,.52)),(0,1,.13+r*.34)),32,91,lin('#4c6268'),5,1.15)
        if not r:blk(g['iron'],(x,-44,77),(x+31,-41,81),'#494a40')
    corr(g['paint'],(90,-36,8),fr((0,1,0),(0,0,1)),72,74-r*49,lin('#7e847b'))
    for x in (-64,-8,48):
        h=37 if not r else 21
        blk(g['iron'],(x-15,-41,4),(x+15,-38,h),'#333535')
        for z in np.arange(6,h,4):blk(g['paint'],(x-13,-42,z),(x+13,-41,z+3),'#546569')
        if not r:light(g,x,-44,37)
    if not r:
        for x in (-64,-26,12):
            blk(g['paint'],(x,-19,81),(x+26,15,99),'#a4a38f')
            cyl(g['rub'],(x+13,-19,90),(x+13,-20,90),7,'#363e3b')
            for z in range(84,99,3):cyl(g['iron'],(x+4,-21,z),(x+21,-21,z),.72,'#747566')
        ladder(g['iron'],80,-43,1,94)

def net(g,w=62,h=41,fish=False):
    for x in (-w/2,w/2): cyl(g['wood'],(x,0,0),(x,0,h+6),1.83,'#836646')
    for j in range(2 if fish else 7):
        p=cable(g['bag'],(-w/2,0,h-j*h*.12),(w/2,0,h-j*h*.12),4+j*.53,.68,'#958568' if fish else '#685c48')
        if fish and j==0:
            for a in p[2:-1:2]:
                v,f=stone((4.5,4,R(12,18)),.83,5,.04,5)
                g['bag'].add(v@rot(.05,R(-.34,.34),0).T+a-(0,0,10),f,pick(['#aca487','#c8b48b','#87988d']))
                cyl(g['bag'],a,a-(0,0,5),1.06,'#705f4c')
        if not fish:
            if not j:
                for a in p[1::3]:cyl(g['paint'],a,a+(0,0,3),2.15,'#b47637')
            else:
                for a,b in zip(prev[::2],p[1::2]):
                    for x in (a,a+(w/12,0,0)): cyl(g['bag'],x,b,.48,'#726447',5)
            prev=p

def skiff(g,size=1,flip=False):
    with OnLocal(g,(0,0,15 if flip else 0),rot(math.pi if flip else 0,.035,-.13)*size) as t:
        u,v=np.meshgrid(np.linspace(-1,1,26),np.linspace(-1.57,1.57,17),indexing='ij')
        w=np.clip(1.05-.95*u**4,0,1)
        x=u*52;y=15*np.sin(v)*w;z=17*(1-np.cos(v))+6*u**4
        t['paint'].add(*grid(x,y,z),lin('#46676d'))
        for j in (0,16):tb(t['wood'],np.c_[x[:,j],y[:,j],z[:,j]],1.8,lin('#bb9b69'),9)
        for j in (3,7,13):tb(t['wood'],np.c_[x[:,j],y[:,j],z[:,j]],.91,lin('#876446'),8)
        for a in (-26,0,26):blk(t['wood'],(a-4,-14,13),(a+4,14,15),'#876d50')


def tower(g,r):
    for a in np.arange(0,math.tau,.63):
        C.tetra(g['conc'],(47*math.sin(a),45*math.cos(a),6),R(14,25),rot(a,.53,a))
    lathe(g['conc'],(0,0,0),[(0,39),(10,33),(15,26),(24,26)],'#77695a')
    lathe(g['paint'],(0,0,21),[(0,24),(34,21),(65,18.8)],'#bdb9a5',42)
    lathe(g['paint'],(0,0,48),[(0,22),(26,19.93)],'#933c2e',42)
    with OnLocal(g,(14*r,0,84-58*r),rot(.12*r,r*1.53)) as t:
        lathe(t['paint'],(0,0,0),[(0,19),(55,15),(61,22),(65,22),(66,14)],'#cec7b4',42)
        lathe(t['paint'],(0,0,15),[(0,18.14),(23,16.59)],'#9e3826',42)
        lathe(t['glass' if r else 'win'],(0,0,66),[(0,13),(22,13)],'#403f36' if r else '#ffb768')
        for a in np.arange(0,math.tau,math.tau/10):
            for d,h in ((14,23),(22,11)):
                x,y=d*math.sin(a),d*math.cos(a)
                cyl(t['iron'],(x,y,65),(x,y,65+h),.96,'#363a32',8)
        for h in (70,76):ring(t['iron'],(0,0,h),22,1,'#574d42')
        lathe(t['paint'],(0,0,87),[(0,17),(3,17),(14,3),(21,1)],'#72362a')
        for z in (7,44):blk(t['glass'],(-2,-19,z),(2,-14,z+9),'#27282a')
    blk(g['iron'],(-7,-26,18),(7,-20,39),'#393a32')
    if not r:light(g,0,-26,39,3.3)

def factory(g,k,r):
    if k in (0,1):gantry(g,k,r)
    elif k==2:
        for i,x in enumerate(range(-81,83,40)):
            for j in range([3,4,2,3,2][i]-r):
                with OnLocal(g,(x,0,2+j*31),rot(0,r*R(-.46,.6),R(-.07,.07)+r*R(-.37,.26))) as t:
                    container(t,(0,0,0),72,39,31,BOXES[(i*4+j*3)%7])
        if not r:
            for x in (-41,39):light(g,x,-29,125 if x<0 else 95)
    elif k in (3,4):vessel(g,k==4,r)
    elif k==5:cold(g,r)
    elif k==6:
        for j,x in enumerate((-57,0,57)):
            with OnLocal(g,(x,j*6,0),rot(.51*r,.59*r*(-1)**j)) as t:
                for a in (-24,24):
                    for y in (-31,31):cyl(t['wood'],(a,y,0),(a,y,53),2.4,'#69523f')
                for i in range(7):
                    for s in (-1,1):
                        plank(t['bag'],(-22+i*7.5,0,67),(-22+i*7.5,s*39,49),7.6,2,pick(['#af9d7f'] if i%2 else [BOXES[j]]),seed=i)
                for i in range(6):
                    crate(t,(R(-22,22),R(-33,7),i//3*14),(23,16,14),R(-.12,.12))
                if not r:light(t,0,-35,45)
        with OnLocal(g,(-17,-43,1),np.eye(3)) as q:net(q,72,36,True)
    elif k==7:
        for j,x in enumerate((-61,48)):
            with OnLocal(g,(x,0,1),np.diag([.76,.76,.93-.29*j])) as t:tank(t,r)
        if not r:
            for z in (18,28):cyl(g['paint'],(-87,-43,z),(83,-43,z),4.6,'#934938')
    elif k==8:tower(g,r)
    elif k==9:
        for j,x in enumerate((-68,64)):
            with OnLocal(g,(x,-25+j*36,-5),rot(r*.57,r*.32,.16-.36*j)) as q:
                skiff(q,1.39)
                blk(q['paint'],(-43,-13,19),(-6,13,51),'#aba794')
                windows(q,-40,-14,35,30,11,3,not r)
                blk(q['paint'],(-46,-17,51),(-3,17,55),'#79402e')
                for a in (-21,36):
                    h=121 if a<0 else 76
                    cyl(q['iron'],(a,0,15),(a,0,h),1.6,'#806149')
                    cable(q['iron'],(a,0,h),(-59 if a<0 else 59,0,20),4)
                    if not r:light(q,a,0,h)
                cable(q['iron'],(-21,0,114),(36,0,74),7)
                for a in range(0,47,13):tire(q['rub'],(a,-20,19),6,4,rot(1.57,0,0))

def pier(g,r):
    def at(y,u,h):
        p=float(pp(y))
        drop=max(0,23-abs(y-301))*.58*r
        return np.array((XB+u*p,y,float(bend(y))+p*(h+5-drop)))
    for y in range(235,389,5):
        if r and 286<=y<315:continue
        plank(g['wood'],at(y,-24,0),at(y,24,0),4.8,2.8,pick(WOOD),seed=y,rough=.02)
        for s in (-1,1):
            cyl(g['wood'],at(y,s*20,-2),at(y+5,s*20,-2),2.3,'#433b2f')
            if y%25!=10:continue
            cyl(g['wood'],at(y,s*22,-17),at(y,s*22,14),3.1,'#685035')
            if y<380 and not (r and 280<=y<315):
                cable(g['bag'],at(y,s*22,12),at(y+25,s*22,12),3.6,1.05,'#89785b')
            if y%50==10:tire(g['rub'],at(y,s*25,-1),5.5,4,rot(0,math.pi/2,0))
    if r:
        for j in range(14):
            x=R(-19,19)
            plank(g['wood'],at(285 if j%2 else 315,x,0),at(R(290,312),x+R(-8,8),R(-5,9)),R(2,4),2,pick(WOOD),seed=j)

def office(g,r):
    for j in range(15):
        y=j*6-44
        plank(g['wood'],(-87,y,3),(86,y,3),5.9,4,pick(WOOD),seed=j)
    with OnLocal(g,(-14,0,4),rot(.11*r,.28*r,.014)) as t:
        container(t,(0,0,0),104,50,38,'#535f5c',math.pi/2)
        if not r:
            container(t,(7,0,38),83,49,37,'#98886c',math.pi/2)
            windows(t,-24,-27,47,65,17,7)
            rail(t['iron'],-37,-36,39,87)
            corr(t['paint'],(-40,-36,75),fr((1,0,0),(0,1,.09)),96,66,lin('#42606e'))
            ladder(t['iron'],-43,-34,0,44)
            cyl(t['iron'],(38,4,77),(38,4,122),1.26,'#433c34')
            for h in (104,111,117):cyl(t['iron'],(27,4,h),(49,4,h),.85,'#403732')
            light(t,38,4,122,2.5,'#fe6633')
        else:
            with OnLocal(t,(28,0,20),rot(.37,.63,-.24)) as u:container(u,(0,0,0),78,45,36,'#5f5244',math.pi/2)
        windows(t,-21,-27,11,34,16,4,not r)
        blk(t['wood'],(25,-27,0),(42,-26,30),'#503f32')
    for j in range(4):crate(g,(51+j%2*23,-23,j//2*17+5),(22,17,16),-.08)
    bollard(g,-78,-36,4,4)

def equipment(g,k,r):
    with OnLocal(g,(0,0,3),rot(.49*r,r*(.64 if k%2 else -.6),.1)) as q:
        if k==0:
            for x in (-32,30):bollard(q,x,0,0,8)
            for z in (2,5,8):ring(q['bag'],(0,-4,z),16,2,'#9c835f')
            cable(q['bag'],(-32,0,16),(30,0,16),12,1.9,'#99805f')
        if k in (1,6):
            net(q,87,58,k==6)
            for x in (-20,7,30):crate(q,(x,-10,0),(24,18,15),R(-.19,.19))
        if k==2:
            for j in range(5):buoy(q,((j%3-1)*29,j//3*13,11+j//3*23),.79,BOXES[(2*j)%5],R(-1.4,1.4))
        if k==3:
            ibeam(q['paint'],(-18,0,0),(-15,0,102),7,lin('#8c5434'))
            ibeam(q['paint'],(-20,0,100),(41,0,100),7,lin('#995831'))
            ibeam(q['iron'],(-15,0,54),(23,0,101),4)
            for x in (29,37):cyl(q['iron'],(x,0,97),(x,0,52),1,'#524538')
            blk(q['paint'],(27,-5,47),(39,5,55),'#c58434')
            hook(q,33,0,47)
        if k==4:
            blk(q['iron'],(-39,-18,0),(39,18,11),'#4e3d31')
            for a,b,d in ((-25,25,14),(-27,-22,19),(22,27,19)):
                cyl(q['iron'],(a,0,25),(b,0,25),d,'#774a31',24)
            for x in range(-20,22,3):
                with OnLocal(q,(x,0,25),rot(0,math.pi/2)) as t:ring(t['bag'],(0,0,0),14.8,1.6,'#827159')
        if k==5:skiff(q,1.03,True)
        if not r:
            x=42 if k in (1,6) else -24
            h=(27,59,49,105,48,29,59)[k]
            cyl(q['iron'],(x,0,1),(x,0,h),1.34,'#4b4840')
            light(q,x,0,h,2.3)

FAR=[(310,390,.96),(537,425,.78),(689,389,.85),(947,408,.57),(1212,401,.6),
     (1441,402,.94),(1622,391,.93),(1812,409,.92),(2025,439,.98),(2254,413,.89)]
def sheet(name,box,k,*args,**opts):
    # 桥头灯单独占一张原片，实际只在中间几十格。相机只拍有模型的一块，
    # 在内存里补回透明外沿，投影、像素密度和裁图坐标与整张拍完全一样。
    if name[:3] not in ('a11','b11','e11'):
        return shoot(name,box,k,*args,**opts)
    l,b,r,t=box
    out=np.zeros((round((t-b)*k),round((r-l)*k),4),'f')
    if name[0]!='b':
        x,y=round((722-l)*k),round((t-317)*k)
        win=(l+x/k,151,l+x/k+105,t-y/k)
        a=shoot(name,win,k,*args,**opts)
        out[y:y+a.shape[0],x:x+a.shape[1]]=a
    save(name,out)
    return out

def layers(what):
    # 分组和阴影投影沿用钢厂相机。只在这个离线脚本的进程内换成海港的模型。
    M.FAR,M.BX,M.K=FAR,BX,K
    M.shoot=kit.shoot=sheet
    M.start,M.factory,M.bridge,M.signal,M.equipment=fresh,factory,pier,office,equipment
    def shadows(g):
        # 影子里的石块和漂浮物要与 near 完全重合。
        rng.bit_generator.state=np.random.default_rng(183).bit_generator.state
        C.rng=np.random.default_rng(183)
        beach(g)
    M.terrain,M.channel=shadows,lambda g:waterplane(g,214,590)
    M.rails=M.junk=lambda g:None
    M.parts(what)
if __name__=='__main__' and 'parts' in ARGS:
    layers(ARGS[1:] or ['shadow','a','b','e'])
