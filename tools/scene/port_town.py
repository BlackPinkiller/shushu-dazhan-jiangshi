"""盐角港墙后。海盐池在可建空地以外，坡上的箱屋分三批入住。"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from port import *
import mill_town as MT
from mill_town import gz,gz0
K=TEST or 2.

def floor(g):
    x,y=np.meshgrid(np.arange(-3980,130,4.5),np.r_[np.arange(-916,420,4.5),np.geomspace(424,1320,70)],indexing='ij')
    n=fbm(x*.009,y*.016,0,22)
    f=fbm(x*.074,y*.08,0,17)
    z=gz(x,y)+(fbm(x*.03,y*.03)*4-6)*pp(y)
    c=lin('#776552')+(lin('#494b42')-lin('#776552'))*ss(-.59,.53,n+.28*f)[...,None]
    c*=1-.24*np.exp(-((y-85+10*n)/11)**2)[...,None]
    v,fs=grid(x,y,z)
    ok=((gz0(x,y)>-8.6)|((y<-92)&(x<-135)))&~((y<-331)&(x>-470))
    # 后排栈道外是内港。近端贴住木板底面，远端逐渐收窄，在右侧的石堤后消失。
    ok &= ~((y>159)&(x+AX*y<-884))
    g['soil'].add(v,fs[ok.ravel()[fs].all(1)],(c*(1+.28*f)[...,None]).reshape(-1,3))
    sx,y=np.meshgrid(np.arange(-3500,-818,4.),np.arange(151,831,5.),indexing='ij')
    ripple=fbm(sx*.036,y*.21,0,42)
    reach=1-ss(-1140,-838,sx)
    fy=543+(104*reach-9)*(1-np.exp(-(y-151)/208.))+.68*ripple
    c=lin('#405c60')+(lin('#627975')-lin('#405c60'))*ss(-.42,.43,ripple)[...,None]
    g['water'].add(*grid(sx-AX*y,y,fy-BY*y),c.reshape(-1,3))
    for a in (-3140,-2430,-1565,-1124):
        with OnLocal(g,(a-AX*488,488,616-BY*488),upright(.12)) as t:
            for j in range(9):
                C.tetra(t['conc'],(j*18,0,2+4*math.sin(j*.69)),17,rot(.61,j*.8,.13))
    for j,y in enumerate(range(-752,137,63)):
        for x in range(-3710+33*(j%2),-886,101):
            if not(-1540<x<-946 and -382<y<116) and rng.random()>.22:continue
            if float(gz(x,y))<414:continue
            blk(g['conc'],(x-50,y-31,387),(x+50,y+31,415+R(-1.3,1.3)),pick(['#797364','#796e5b','#696254','#706c5f']),.11,3,.015)
    x=rng.uniform(-3750,-54,3600);y=rng.uniform(-757,220,len(x))
    keep=(gz0(x,y)>12)&~((x>-1520)&(x<-960)&(y>-372)&(y<80))
    x,y=x[keep],y[keep]
    rocks(g['soil'],np.c_[x,y,gz(x,y)-4.2],rng.uniform(1.,5.8,len(x)),('#796c54','#6d6255','#4d5043','#948967'))
    for x in range(-3470,-905,177):
        y=R(-625,-426)
        TH.blades(g['grass'],np.c_[rng.normal(x,10,24),rng.normal(y,6,24),np.full(24,414.)],rng.uniform(6,17,24),.52,['#606638','#999357','#9e8e61'])

def salt(g,x,y):
    with OnLocal(g,(x,y,417),np.eye(3)) as q:
        blk(q['wood'],(-52,-39,-6),(52,39,1),'#665c47')
        for s in (-1,1):
            blk(q['wood'],(-54,37*s-2,-3),(54,37*s+2,6),'#796946')
            blk(q['wood'],(51*s-2,-38,-4),(51*s+2,38,5),'#766147')
        a,b=np.meshgrid(np.linspace(-49,49,61),np.linspace(-35,35,43),indexing='ij')
        n=fbm(a*.083,b*.09,0,int(-x))
        d=np.maximum(abs(a)/49,abs(b)/35)+.22*n
        c=lin('#698784')+(lin('#dad6bc')-lin('#698784'))*ss(.26,.96,d)[...,None]
        q['conc'].add(*grid(a,b,1.64+n*1.66),c.reshape(-1,3))
        stacks=[((-27,13),(7,18),(28,6)),((-23,9),(23,-1)),((13,13),),((-24,-9),(-8,13),(23,2))][int(abs(x+y)//29)%4]
        for u,v in stacks:
            a,b=np.meshgrid(np.linspace(-19,19,23),np.linspace(-17,17,23),indexing='ij')
            h=R(11,25)
            z=h*(1-np.hypot(a/18,b/16))+.72*fbm(a*.27,b*.31,0,int(-x))
            q['snow'].add(*grid(a+u,b+v,z+1),pick(['#d9d3bc','#c6c3ad','#e3dfcd']))

def docks(g):
    # 海在堤后，绝对高度仍由营地坡面给出，避免在墙角露出蓝色的楔子。
    for i,x in enumerate(range(-3650,-865,33)):
        y=145
        z=float(gz(x,y))
        if x<-1850 or x>-1160:
            with OnLocal(g,(x,y+21,z+7),upright()) as q:
                C.tetra(q['conc'],(0,0,0),R(19,36),rot(.46,i*.36,.41))
        for j in range(3):
            u=x+11*j
            plank(g['wood'],(u,92,z-2),(u,157,z-2),10.7,4,pick(WOOD),seed=i*3+j)
        if i%2: continue
        p=stake(g,x,y-13,z,21)
        if i>0:cable(g['bag'],p,(x-65,y-13,z+19),9,1.5,'#93815a')
        if i%6==0:light(g,*p,2.5)
    with OnLocal(g,(-2050,184,411),upright()@np.diag([1.55,1.31,1.35])) as t:cold(t,0)
    for i,x in enumerate((-3280,-3000,-2600,-2240,-1790,-1660,-1220,-935)):
        y=184+i%2*22;z=float(gz(x,y))
        with OnLocal(g,(x,y,z),upright(.26)) as q:
            if i in (0,3,5,7):skiff(q,1.53)
            for u in (0,56):
                h=R(91,171)
                cyl(q['iron'],(u,0,-3),(u,2,h),2.25,'#4d4d43')
                cyl(q['iron'],(u-26,0,h*.81),(u+26,0,h*.81),1.48,'#817254')
                cable(q['iron'],(u,2,h),(u-74,0,1),8,1.)
                cable(q['iron'],(u,2,h),(u+46,0,3),5,.84)
                if not u:light(q,u,0,h,2.3,'#ff6b32')
    for x in (-2790,-2672,-2554,-2436):
        for y in (4,88):salt(g,x,y)
    for i,x in enumerate((-3305,-3030,-2910,-2300,-1860,-1680,-930)):
        with OnLocal(g,(x,77,416),rot(0,0,.05)) as q:
            if i in (0,2,3,6):skiff(q,.94,True)
            else: net(q,103,53,True)
            if i%2==0:
                for u in (-51,-29):crate(q,(u,-15,0),(21,17,14),R(-.1,.1),'#816044')
                buoy(q,(39,-14,6),.62)
    for j,x in enumerate((-3160,-2955,-2167,-1573,-985)):
        with OnLocal(g,(x,106,418),upright()) as t:net(t,74,53,j%2==0)
    for j,x in enumerate(range(-750,-196,39)):
        y=271;z=float(gz(x,y))
        with OnLocal(g,(x,y,z),upright(.26)) as q:
            C.tetra(q['conc'],(0,0,7),26,rot(.52,j,.414))
            if j in (1,6,12):
                cyl(q['iron'],(0,0,0),(0,0,97),1.72,'#544b3b')
                cable(q['bag'],(0,0,96),(48,0,-15),5,.82)
                light(q,0,0,97)

def home(g,i,j):
    c=BOXES[(i*3+5*j+i*j//2)%8]
    for u in (-38,38):
        for v in (-23,23):
            cyl(g['wood'],(u,v,-51),(u,v,9),3.81,'#67503b')
            ring(g['iron'],(u,v,2),4.08,1.23,'#483e33')
    for k in range(10):
        x=k*9.4-42
        plank(g['wood'],(x,-38,8),(x,26,8),9.1,3,pick(WOOD),seed=k)
    container(g,(0,0,10),82,47,42,c,math.pi/2)
    windows(g,-32,-26,24,25,17,2,True)
    windows(g,21,-26,24,13,16,1,(i+j)%3!=1)
    blk(g['wood'],(-3,-27,11),(14,-26,41),'#5b4532')
    for z in (15,35):blk(g['iron'],(-4,-28,z),(12,-27,z+1.8),'#3a382e')
    if (i+2*j+i*j)%4 in (0,1):
        corr(g['paint'],(-39,-38,44),fr((1,0,0),(0,1,.32)),78,15,lin('#52696c'),5,.66)
        if i%3!=1:tire(g['rub'],(18,-1,56),10,6)
        else:drumcan(g,(22,5,52),'#7d4a38')
        corr(g['paint'],(-29,-17,53),fr((1,0,.03),(0,1,0)),30,30,lin('#826450'))
    else:
        cable(g['bag'],(-42,-31,41),(36,-31,42),7)
        for j in range(5):
            x=-33+j*12
            z=38-4*math.sin(j*.71)
            plank(g['bag'],(x,-32,z),(x-1,-34,z-R(10,19)),R(7,11),1.4,pick(['#bba98f','#456070','#9a7c51','#8e4b39']),(0,1,0),j,5)
    if i%3==0:buoy(g,(-32,-35,16),.43,'#b37533')
    else:crate(g,(-25,-34,9),(19,12,12),.06)
    ladder(g['wood'],7,-39,-27,11,11)
    if i%3==1:
        with OnLocal(g,(43,0,14),rot(0,0,1.57)) as q:net(q,48,33)

def slope(g,s):
    for j,y in enumerate(range(-380,262,79)):
        for x in range(-759,-162,101):
            z=float(gz(x,y))
            if z<27 or z>407:continue
            a,b=x-49,x+51
            for u in range(a,b,20):
                v=float(gz(u,y-36))
                if v>0:cyl(g['wood'],(u,y-37,v-44),(u,y-37,v+10),4.4,'#634e3a',10)
            for h in (-15,-5,5):
                plank(g['wood'],(a,y-37,float(gz(a,y-36))+h),(b,y-37,float(gz(b,y-36))+h),9,4,pick(WOOD),(0,1,0),j)
    for j,y in enumerate((-290,-202,-114,-26,62,150,231)):
        for i,x in enumerate(range(-729,-210,106)):
            x+=28*(j%2)
            z=float(gz(x,y))
            if z<10 or z>412 or x+AX*y<-737:continue
            if (j*3+i*5)%11>=(2,5,9)[s]:continue
            rng.bit_generator.state=np.random.default_rng(571+j*17+i).bit_generator.state
            with OnLocal(g,(x,y,z-6),rot(0,0,R(-.08,.08))) as q:home(q,i,j)
    for j,(x,y) in enumerate(((-376,103),(-527,36),(-324,-51),(-580,-160),(-611,165),(-279,165))):
        if j>2*s+1:break
        a=(x,y,float(gz(x,y))+79)
        b=(x-123,y+12,float(gz(x-123,y+12))+76)
        for p in (a,b):cyl(g['iron'],(p[0],p[1],p[2]-87),p,1.71,'#4a453b')
        line=cable(g['rub'],a,b,12,.8)
        for p in line[2::4]:light(g,*(p-(0,0,5)),1.87,'#ffba58')

def plots(g,m):
    # 菜箱单拍，种下后才摆。木边残留船漆、绳把手和包角。
    for i in range(len(MT.PLOTS)):
        x,y=(i%4)*148+74,(i//4)*100+43
        with OnLocal(g,(x-AX*y/BY,y/BY,0),np.eye(3)) as t:
            blk(t['paint'],(-47,-29.5,1.2),(48,-28,4.3),['#506c74','#8d5037','#6d8272'][i%3])
            for a in (-38,38):
                blk(t['paint'],(a-2,-30,-1),(a+2,-28,7),'#62675d')
                cyl(t['iron'],(a,-30,5),(a,-31,5),.8,'#978975')
            cable(t['bag'],(-9,-30,6),(9,-30,6),4,1.02,'#c0a16c')
    MT.WOOD=['#705234','#746246','#796346','#68513b']
    MT.plots(g,m)

def main(n):
    g,m=fresh(220)
    if n=='plots':return plots(g,m)
    floor(g)
    # 风车转轴与游戏的叶轮共用一个点，只摆正最后排的支架。
    mark=len(g['iron'].V)
    MT.fixed(g)
    p=np.array((-1520,236,0))
    for v in g['iron'].V[mark:]:
        if len(v) and np.all(np.abs(v[:,:2]-p[:2])<18):v[:]=(v-p)@upright().T+p
    docks(g)
    slope(g,int(n[-1]) if n.startswith('camp') else 0)
    place(g,'码头营地',m)
    b={'west':(-3380,-160,-2100,800),'yard':(-2100,-160,-760,800)}.get(n,(-1090,-160,60,800))
    if TEST:return shoot(n,b,K,9)
    shoot(n,b,K,42)
    normals(n+'_n',b,K/2)
    TH.ypass(n+'_y',b,K/2)
    season(n+'_m',b,K/2)
    bake(n,b,K)
    TH.lightsoff(m,6.)
    shoot(n+'_e',b,K/2,28)

if __name__=='__main__':
    for n in ARGS or ['plots','yard','camp0','camp1','camp2','west']:main(n)
