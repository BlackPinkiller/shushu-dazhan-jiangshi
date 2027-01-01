"""白水坝外景。地面沿用河湾的坡度，河床两岸按同一条水线放石笼。"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.abspath(os.path.join(HERE, '../../art/raw/dam'))
os.environ.setdefault('OUT', os.path.join(ROOT, 'upright', 'test' if os.getenv('T') else ''))
if os.path.commonpath((ROOT, os.path.abspath(os.environ['OUT']))) != ROOT:
    raise ValueError('白水坝原片只存到 art/raw/dam 下')
from mill import *

BX = dict(L.BX, hill=(-1100,271,2500,615), city=(-1100,291,2500,710),
          far=(-200,214,2500,650), fore=(-140,136,2500,440))
GRANITE = ['#645f55','#686e6a','#494c49','#858076','#595550']
MEADOW = ['#727742','#5b6a38','#67764c','#82784b','#606641']
CEDAR = ['#7a5740','#614531','#8a664b','#684e3f','#775c48']
def begin_dam(seed=51):
    _,m=start(seed)
    # 同机还要渲别处，分层时复用显卡去噪，避免反复在主存展开整张片子。
    if seed!=51 or TEST: bpy.context.scene.cycles.denoiser='OPTIX'
    m['soil']=mat('地',.92,.76,.12,.28,grime=.28,stretch=(1,1,1),fine=1.68)
    m['pud']=mat('水洼',.12,.04,.1,.14,grime=.02)
    m['rock']=mat('山石',.95,.7,.095,.25,grime=.35,crack=.48,fine=1.5)
    m['foam']=mat('浪沫',.66,.38,.17,.14,grime=.02,stretch=(.5,1,1))
    return blank(m),m

def mix(a,b,v): return a+(b-a)*v[...,None]
def meadow(x,y):
    n=fbm(x*.011,y*.014,0,21); v=fbm(x*.053,y*.056,0,22)
    c=mix(lin('#536044'),lin('#767548'),ss(-.52,.5,n+.29*v))
    return mix(c,lin('#585346'),ss(.14,.74,v-.28*n)),v

def valley(g,bank=False):
    step=3.8 if TEST else 2.35
    x,y=np.meshgrid(np.arange(-450,2600,step), np.arange(304 if bank else -210,645 if bank else 430,step),indexing='ij')
    z,r,_=surf(x,y)
    c,v=meadow(x,y)
    f=fbm(x*.23,y*.25,0,42)
    d=np.abs(y-L.road(x)+1.75*v+2.1*np.sin(x*.031))
    # 砂石压实以后只剩两道较深的车辙，桥头的岔路沿原路面延伸。
    edge=1-ss(.86,1.65,r+.19*v+.1*f)
    rut=(1-ss(1.3,5.3,abs(d-15)+f))*(.67+.22*v)
    z-=rut*1.35
    gravel=mix(lin('#8d806a'),lin('#645c52'),ss(-.12,.74,v+.29*f))
    c=mix(c,mix(gravel,lin('#463f36'),rut),edge)
    c=mix(c,lin('#58564d'),1-ss(5,18,np.abs(y-(Yf(x) if bank else Yn(x)))+v*6))
    for u,b,r in L.CR:
        c=mix(c,lin('#39332b'),1-ss(.58,1.56,np.hypot(x-u,(y-b)*1.15)/r+.12*v))
    for u,b,w,h in L.PUD:
        c=mix(c,lin('#3d382f'),1-ss(.68,1.65,np.hypot((x-u)/w,(y-b)/(1.6*h))+.22*v))
    V,F=grid(x,y,z)
    keep=y>=Yf(x)-8 if bank else y<=Yn(x)+5
    g['soil'].add(V,F[keep.ravel()[F].all(1)],(c*(1+.29*f)[...,None]).reshape(-1,3))
    if not bank:
        for x,y,w,h in L.PUD:
            t=np.arange(64)*math.pi/32
            a=1+.22*fbm(np.cos(t)*1.6+x,np.sin(t)*1.6,0,12,3)
            z=float(surf(x,y)[0])+.42
            g['pud'].add(np.vstack([np.c_[x+w*a*np.cos(t),y+1.6*h*a*np.sin(t),np.full(64,z)],(x,y,z)]),
                         np.c_[np.arange(64),(np.arange(64)+1)%64,np.full(64,64)],lin('#373b38'))
    gabions(g,bank)

def gabions(g,bank):
    # 两面铁丝网和上盖各顺着弯道，石头高低不齐，桥的两端留出路口。
    fn=Yf if bank else Yn
    for i,x in enumerate(range(-300,2520,35)):
        if abs(x-XB)<40: continue
        y=float(fn(x)); p=float(pp(y))
        def pt(u,v,h):
            b=float(fn(x+u))+v
            return (x+u,b,float(bend(b))+p*h)
        for j in range(2):
            a=pt(-17,-5,-10+j*7)
            b=pt(17,5,-3+j*7)
            blk(g['rock'],a,b,pick(GRANITE),.29,3,.052)
        pts=[pt(R(-16,16),R(-5,5),R(.2,4.7)) for j in range(16)]
        rocks(g['rock'],pts,rng.uniform(2.6,6.7,len(pts))*p**.35,GRANITE)
        if i%7 in (1,2): continue
        for a in range(-17,18,5):
            tb(g['iron'],[pt(a,-6,-8),pt(a,-6,6),pt(a,6,6),pt(a,6,-6)],.42,lin('#49463e'),4)
        for v,h in ((-6,-1),(-6,5.8),(0,6),(6,6)):
            cyl(g['iron'],pt(-17,v,h),pt(17,v,h),.62,'#5b554a',5)

def rapids(g):
    x,t=np.meshgrid(np.arange(-500,2680,1.9),np.linspace(-1.15,2.1,162),indexing='ij')
    y=Yn(x)+(Yf(x)-Yn(x))*t
    n=fbm(x*.024,y*.087,0,31)
    fold=fbm(x*.036+n*.18,y*.16+n*.28,0,44)
    foam=ss(.22,.73,n+.45*fold+.38*np.abs(t-.5))
    z=bend(y)+pp(y)*(-6.4+3.4*n+fold*1.3)
    col=mix(lin('#214354'),lin('#5b8285'),ss(-.52,.42,n))
    col=mix(col,lin('#d9e4e2'),foam*.93)
    g['water'].add(*grid(x,y,z),col.reshape(-1,3))
    for i in range(137):
        x=R(-100,2490); y=R(Yn(x)+4,Yf(x)-4); p=float(pp(y)); z=float(bend(y))-6*p
        r=R(2,9)
        rocks(g['rock'],[(x,y,z)],[r],GRANITE)
        for j in range(4):
            a=np.linspace(0,1,12)
            u=x+r*.37-a*(r+R(4,26)); v=y+(1 if j%2 else -1)*(r*.56+a*R(1,6))
            tb(g['foam'],np.c_[u,v,bend(v)-4.6*p+np.sin(7*a+j)*.72],(.25+np.sin(a*math.pi)*R(.4,1.3))*p,lin('#b3c9cf'),5)

def pine(g,h,seed,burn=False):
    r=np.random.default_rng(seed)
    H=h*(r.uniform(.35,.85) if burn else 1)
    tb(g['wood'],[(0,0,-3),(0,0,H*.5),(.8,0,H)],[.035*h,.022*h,.007*h],lin('#312823' if burn else '#493528'),8)
    if burn:
        for j in range(14):
            a=j*2.4; z=R(.17,.96)*H; b=(1-z/h)*R(.07,.21)*h
            tb(g['wood'],[(0,0,z),(b*math.cos(a),b*math.sin(a),z+R(-.1,.09)*h)],[1.4,.2],lin('#272321'),5)
        return
    # 成簇的枝梢向下弯，枝叶的顶面留给季节遮罩积雪。
    for j in range(12):
        n=24; a=np.arange(n)*math.tau/n+r.random()
        q=j/12; w=h*(.19*(1-q)**.74+.019)*r.uniform(.77,1.13)
        rad=w*r.uniform(.67,1.17,n)*np.where(np.arange(n)%2,.76,1.)
        z=h*(.125+.82*q)
        pts=np.c_[rad*np.cos(a),rad*np.sin(a),z-rad*.36+r.uniform(-.023,.02,n)*h]
        mid=pts*(.52,.52,1)+(0,0,h*.064)
        v=np.vstack([pts,mid,[[0,0,z+h*.116]]])
        f=[]
        for i in range(n):
            b=(i+1)%n
            f.extend(((i,b,b+n),(i,b+n,i+n),(i+n,b+n,2*n)))
        col=lin(['#294538','#314a3b','#405643','#394c3b'][seed%4])
        g['leaf'].add(v,f,col*r.uniform(.73,1.28)*(1+.24*q))

def peaks(g,far):
    # 两条山脊各自有连续的鞍部和支脊。坡下冲沟汇入河谷，陡壁留岩，积雪顺缓坡铺开。
    Y,s=(985,35) if far else (650,13)
    profile=([(-1200,112),(-1010,240),(-880,174),(-710,289),(-581,193),(-520,204),
              (-404,134),(-218,250),(-156,225),(-57,298),(25,219),(90,196),(176,140),
              (403,278),(523,196),(698,260),(767,217),(862,245),(1023,146),(1220,277),
              (1334,207),(1418,225),(1566,151),(1747,256),(1877,183),(1997,262),
              (2099,218),(2193,307),(2316,213),(2490,153),(2640,231)] if far else
             [(-1200,83),(-1025,164),(-968,153),(-756,54),(-595,160),(-498,122),
              (-390,193),(-307,132),(-213,88),(-157,119),(-90,109),(9,172),(106,118),
              (168,147),(296,66),(455,172),(511,155),(658,78),(910,201),(1120,97),
              (1220,134),(1309,111),(1446,203),(1508,187),(1594,113),(1706,71),
              (1790,121),(1860,108),(2012,199),(2096,165),(2240,82),(2399,155),(2620,56)])
    x,y=np.meshgrid(np.arange(-1210,2622,2.8),np.linspace(-394,131,154),indexing='ij')
    ridge=38*noise(x*.003,0,0,s)+13*noise(x*.009,0,0,s+3)
    depth=ridge-y
    u=x+depth*(.18+.28*noise(x*.003,y*.002,0,s+7))
    h=np.interp(u,*zip(*profile))
    h+=9*fbm(u*.023,y*.006,0,s+8)+3*fbm(u*.085,y*.028,0,s+9,3)
    h-=np.maximum(.65*depth,-1.52*depth)
    f=fbm(u*.012,y*.006,0,s+5)
    h+=ss(0,78,depth)*(22*f-17*np.abs(fbm(u*.026+f*.26,y*.009,0,s)))
    h=np.maximum(h,-8+9*f)
    dx,dy=np.gradient(h,x[1,0]-x[0,0],y[0,1]-y[0,0])
    slope=np.hypot(dx,dy)
    ledge=fbm(u*.056,h*.085,0,s+21,3)
    cover=ss(47,112,h+19*f)*(1-ss(.83,1.45,slope+ledge*.33))
    c=mix(lin('#424c59'),lin('#727978'),ss(-.85,.78,f+.5*ledge))
    c=mix(c,lin('#afbfd1'),cover)
    c=mix(c,lin('#354b47'),(1-ss(8,65,h+f*18))*.82)
    with OnLocal(g,(-AX*Y,Y,float(bend(Y))),upright(.12 if far else .25)) as t:
        t['snow'].add(*grid(x,y,h),c.reshape(-1,3))
    if not far:
        for j in range(385):
            sx=R(-1130,2510); Y=R(543,710)
            with On(g,sx,Y,.35,dz=R(-9,14),up=.26) as t: pine(t,R(48,110),j)

def guard(g,x,y,n):
    # 波形公路护栏，末端绕着断柱拧下去。
    z=float(surf(x,y)[0])
    for i in range(n):
        a=x+22*i
        b=y+3*np.sin(i*.7)
        h=z+14-(7 if i==n-1 else 0)
        blk(g['iron'],(a-1.7,b-1.6,z-6),(a+1.7,b+1.6,h+2),'#62564b')
        if i:
            for d in (-2,1.6): cyl(g['paint'],(a-22,prev[0]-2,prev[1]+d),(a,b-2,h+d),1.48,'#a9aaa0',7)
            cyl(g['iron'],(a,b-4,h),(a,b,h),1,'#514436',7)
        prev=b,h

def verge(g,front=False,bank=False):
    n=1250 if front or bank else 4100
    x=rng.uniform(-165,2520,n)
    y=rng.uniform(-190,-30,n) if front else Yf(x)+rng.uniform(4,170,n) if bank else rng.uniform(-174,248,n)
    z,r,_=surf(x,y)
    sizes=rng.uniform(.9,4.4,n)*np.where(r<1,.44,1.)
    rocks(g['rock'],np.c_[x,y,z],sizes,GRANITE)
    m=r>1.55
    TH.blades(g['grass'],np.c_[x[m],y[m],z[m]-.62],rng.uniform(2,8,len(z[m])),.44,MEADOW,.53,6)
    for j in range(64 if not bank else 30):
        a=R(50,2460); b=R(-161,-42) if front else Yf(a)+R(24,99) if bank else R(198,241) if j%2 else R(-70,55)
        u=rng.normal(a,11,21); v=rng.normal(b,5,21)
        z=surf(u,v)[0]
        TH.blades(g['grass'],np.c_[u,v,z-.7],rng.uniform(5,17,21),.62,MEADOW,.54,7)
        if j%3==1:
            rocks(g['rock'],np.c_[u[:5],v[:5],z[:5]-1],rng.uniform(5,19,5),GRANITE)
        if not front and not bank:
            for X,Y,Z in zip(u,v,z):
                cyl(g['wood'],(X,Y,Z+.4),(X+R(-5,6),Y+R(-5,6),Z+.68),.29,'#745231',4)
    if bank: return
    for j,x in enumerate((130,385,828,1105,1430,1775,2012,2313)):
        y=-78 if front else L.road(x)+(-1 if j%3==1 else 1)*54
        guard(g,x,y,3+j%4)
        if not front:
            a=x-16; z=float(surf(a,y)[0])
            blk(g['conc'],(a-4,y-3,z-3),(a+4,y+3,z+15),'#b1aca0',.22,4)
            blk(g['paint'],(a-4.2,y-3.25,z+11),(a+4.2,y+3.2,z+16),'#93392b',.22,3)
            for k in range(1+j%4): blk(g['iron'],(a-3+1.6*k,y-3.4,z+5),(a-2+1.6*k,y-3,z+9),'#333337')
        else:
            p=(x+42,y-16,5)
            cyl(g['wood'],p,(p[0]+69,y-22,7),7.2,'#614735')
            rocks(g['rock'],[p,(x+80,y-4,2)],[19,12],GRANITE)

def ground(which):
    for name in which:
        g,m=begin_dam(52 if name in ('hill','city') else 51)
        if name in ('near','bank'):
            bank=name=='bank'
            valley(g,bank); verge(g,bank=bank)
        elif name=='wat': rapids(g)
        elif name=='fore': verge(g,True)
        else: peaks(g,name=='city')
        place(g,name,m)
        box=BX[name] if name!='fore' else (-140,-150,2500,60)
        k=K*(.60 if name in ('hill','city') else 1.)
        shoot(name,box,k,N,tiles=1 if TEST else 3)
        if TEST: continue
        if name in ('near','hill','bank'): TH.ypass(name+'_y',box,k/2)
        if name=='near': normals('near_n',box,k/2)
        if name not in ('city','wat'): season(name+'_m',box,k/2)
        if name=='bank': bake(name,box,k)

if __name__=='__main__' and 'ground' in ARGS:
    ground(ARGS[1:] or ['near','wat','bank','hill','city','fore'])

# 坝面和水柱共用同一条弧线，闸孔及水舌的起点随弧度改变。
DY, WIDTH, HEIGHT = 536., 852., 207.
DAM_BASE=(389.-AX*DY,DY,float(bend(DY))-9)
def dam_frame(g):
    # 闸孔和水舌单独拍摄，三个状态都以左坝肩为准，才不会在切换时错位。
    return OnLocal(g,DAM_BASE,upright())
def crown(x): return 46*np.sin(np.asarray(x)*math.pi/WIDTH)
def sluice(i):
    a=239+i*62
    return a,float(crown(a+26)),HEIGHT

def barrage(g):
    a,b=np.meshgrid(np.linspace(0,1,465),np.linspace(0,1,128),indexing='ij')
    x=a*WIDTH
    z=b*HEIGHT
    y=crown(x)-55*(1-b)**1.62+.53*fbm(x*.025,z*.055,0,6)
    # 迎水面竖缝的石灰和下游面的湿印分开着色，坝脚的冲蚀带顺着谷底走。
    n=fbm(x*.053,z*.006,0,41)
    c=mix(lin('#96938c'),lin('#5b5c5d'),ss(-.08,.68,n))
    c=mix(c,lin('#474d4c'),ss(.42,.68,fbm(x*.12,z*.008,0,10)+b*.23)*.67)
    seam=(x%43<1.7)|(z%25<1.3)
    c*=np.where(seam,.74,1)[...,None]
    c*= (.58+.42*ss(.06,.43,b+n*.067))[...,None]
    g['conc'].add(*grid(x,y,z),c.reshape(-1,3))
    for i in range(28):
        a=WIDTH*i/28; b=a+WIDTH/28
        y=float(crown((a+b)/2)); t=HEIGHT
        blk(g['conc'],(a-.6,y-10,t-5),(b+.5,y+15,t+6),'#9e9c94',.09,3)
        for d in (-9,12):
            for u in (a,a+15):
                cyl(g['iron'],(u,y+d,t+4),(u,y+d,t+17),.9,'#5e5b56',6)
            for h in (10,16):
                cyl(g['iron'],(a,y+d,t+h),(b,float(crown(b+15))+d,t+h),.8,'#7e6551',6)
        if i%2==0:
            p=np.linspace(0,1,21)
            u=a+np.zeros_like(p); yy=crown(a)-55*(1-p)**1.62
            tb(g['conc'],np.c_[u,yy-1,HEIGHT*p],np.linspace(8,3,len(p)),lin('#817f78'),7)
        if 7<=i<=20: continue
        v=y-27
        blk(g['conc'],(a-.4,v-5,t-98),(b+.5,v+14,t-93),'#756f66')
        for d in (a+4,a+16):
            cyl(g['iron'],(d,v-4,t-95),(d,v-4,t-84),.8,'#665640',5)
        cyl(g['iron'],(a,v-4,t-84),(b,v-4,t-84),.87,'#7b6245',5)
        blk(g['iron'],(a+9,v-7,t-100),(a+15,v-4,t-97),'#574937')
        blk(g['win'],(a+10,v-6,t-102),(a+14,v-4,t-99),'#ffc478')
    for i in range(7):
        x,y,t=sluice(i)
        blk(g['conc'],(x-10,y-33,t-113),(x,y+6,t+26),'#8e8b82',.13,4,.009)
        if i==6: break
        blk(g['conc'],(x-10,y-32,t+22),(x+53,y+6,t+29),'#aca99e')
        blk(g['rub'],(x,y-11,t-85),(x+52,y-7,t+22),'#242529')
        # 闸门机架、卷扬筒、双吊索和带门窗的操作箱。
        for u in (x+4,x+47):
            for v in (y-26,y-6):
                ibeam(g['iron'],(u,v,t+28),(u,v,t+46),2.8)
            cyl(g['iron'],(u,y-23,t-3),(u,y-23,t+48),.88,'#4c4540',7)
        for v in (y-27,y-6):
            ibeam(g['paint'],(x,v,t+45),(x+52,v,t+45),4.5,lin('#b1703d'))
        cyl(g['iron'],(x+8,y-16,t+40),(x+43,y-16,t+40),5.5,'#403b35')
        for u in range(10,44,5):
            cyl(g['iron'],(x+u,y-16,t+40),(x+u+1.2,y-16,t+40),6.1,'#857667')
        if i in (0,4):
            blk(g['paint'],(x+7,y-29,t+46),(x+32,y-9,t+60),'#677577')
            blk(g['glass'],(x+9,y-30,t+51),(x+30,y-29,t+58),'#293d45')
            blk(g['conc'],(x+4,y-32,t+60),(x+35,y-8,t+62),'#aaa8a1')
            cyl(g['iron'],(x+14,y-17,t+62),(x+14,y-17,t+78),.95,'#6b665e')
            cyl(g['win'],(x+14,y-17,t+78),(x+14,y-17,t+81),1.7,'#ff461e')
        if i%2==0: ladder(g['iron'],x-5,y-34,t-101,t+26,7)
    # 两端嵌进坝肩，坝基用消力池和碎石封住，拖动时不露出直切的下边。
    for side in (0,1):
        x=WIDTH*side
        for j in range(14):
            r=R(26,62)
            a=x+(1 if side else -1)*R(3,41); h=R(12,129)
            v,f=stone((r,r,h),.49,4,.15,j)
            g['rock'].add(v+(a,-35,h/2),f,pick(GRANITE))
    for j in range(58):
        x=14.8*j; y=float(crown(x))-64
        blk(g['conc'],(x-6,y-6,-5),(x+9,y+17,12),'#575854',.18,3,.015)
        rocks(g['rock'],[(x+R(-5,6),y-6,2) for a in range(5)],rng.uniform(4,17,5),GRANITE)

def shutters(g):
    for i in range(6):
        x,y,t=sluice(i); z=t-84
        blk(g['paint'],(x+.2,y-15,z),(x+51.8,y-11,t+19),'#8b4530',.045,4)
        for u in (2,16,35,49): ibeam(g['paint'],(x+u,y-16,z),(x+u,y-16,t+19),2.8,lin('#6a392e'))
        for h in np.arange(z+2,t+19,15):
            ibeam(g['iron'],(x,y-17,h),(x+52,y-17,h),2.6)
            for u in (3,49): cyl(g['iron'],(x+u,y-19,h),(x+u,y-17,h),1.1,'#aa9175',6)

# 水帘：上下能接上的一段，游戏里一直往下卷。高 FALL，前后各多铺半段
FALL=180.
def curtain(g):
    x,y,t=sluice(2)
    u,w=np.meshgrid(np.linspace(-.5,1.5,460),np.linspace(-1,1,90),indexing='ij')
    a=u*math.tau; loop=lambda fw,fu,s,o=4: fbm(w*fw,np.cos(a)*fu/math.tau,np.sin(a)*fu/math.tau,s,o)
    n=loop(8,3.2,14); m=loop(21,2.1,13,3); q=loop(3.1,5,23,3)
    edge=.5*(1-w*w)
    yy=y-60-7*edge+n*7+m*2.6
    xx=x+26+w*(24+2.2*q)+1.6*loop(5,4,7,3)
    zz=t-FALL*(u+.5)+t*0
    c=mix(lin('#5f8ea6'),lin('#e6f1f4'),ss(-.56,.5,n+.62*m))
    g['foam'].add(*grid(xx,yy,zz),c.reshape(-1,3))
    for j in range(70):
        # 一缕一缕的白沫，接头处也连着
        k=R(-.9,.9); b=R(0,1); l=R(.08,.34); v=np.linspace(b,b+l,24); W=np.full(24,k)+.02*np.sin(v*9+j); r=R(.25,1.15)
        for d in (-1,0,1):
            A=(v+d)*math.tau; N=fbm(W*8,np.cos(A)*3.2/math.tau,np.sin(A)*3.2/math.tau,14)*7+fbm(W*21,np.cos(A)*2.1/math.tau,np.sin(A)*2.1/math.tau,13,3)*2.6
            tb(g['foam'],np.c_[x+26+W*24,y-61.4-3.5*(1-W*W)+N,t-FALL*(v+d+.5)],r*np.sin(np.linspace(.15,math.pi-.15,24)),lin('#eef6f8'),5)

# 池子里的水花，FR 帧转一圈。wide：六孔齐放
FR=6
def pool(g,wide,f):
    ph=f/FR*math.tau; roll=lambda A,B,C,s,o=4: fbm(A+.42*math.cos(ph),B+.42*math.sin(ph),C,s,o)
    q=np.random.default_rng(81)
    for i in range(6) if wide else (2,):
        x,y,t=sluice(i)
        for j in range(230):
            big=j<110; r=q.uniform(1.1,4.6) if big else q.uniform(.5,2.3); a=q.uniform(-40,40); b=q.uniform(-16,24); k=(q.random()+f/FR)%1; h=q.uniform(8,20) if big else q.uniform(16,58); sz=r*math.sin(math.pi*min(1,.12+k*.88))
            if sz<.3: continue
            v,F=stone((sz*1.72,sz,sz*1.23),.91,2,.28,j)
            g['foam'].add(v+(x+26+a*(1+.26*k),y-110+b-5*k,8+h*4*k*(1-k)),F,lin('#d2e4eb')*q.uniform(.7,1.17))
    u,v=np.meshgrid(np.linspace(-1,1,313),np.linspace(0,1,108),indexing='ij')
    n=roll(u*11,v*4-.55*f/FR*0,3,29)
    r=roll(u*42,v*10,2,9)
    half=(190 if wide else 46)+(10+21*n)*np.sin(v*np.pi)
    if wide: half*=1-.45*ss(.28,1,v)
    x=(420 if wide else 389)+u*half+v*12+4*n
    y=-51-145*v+5*r
    z=6+11*(1-v)+n*4+3*r
    z+=np.exp(-((v-.18)/.106)**2)*(7+6*n+6*r)
    foam=ss(-.46,.74,n+.43*r+1.06*(1-v)-.19)
    color=mix(lin('#284e5a'),lin('#bcd5de'),foam)
    g['foam'].add(*grid(x,y,z),color.reshape(-1,3))

def gates():
    for what in (ARGS[1:] or ['door','fall','pool']):
        jobs={'door':[('sluice0',shutters)],'fall':[('curtain',curtain)],
              'pool':[(f'pool{int(w)}{f}',lambda g,w=w,f=f:pool(g,w,f)) for w in (False,True) for f in range(FR)]}[what]
        for name,build in jobs:
            g,m=begin_dam(335)
            with dam_frame(g) as t: build(t)
            place(g,'闸门',m)
            shoot(name,(554,204,1054,600),K*.76,12 if TEST else 48)

def window(g,x,y,z,w,h,seed,on=True,industrial=False):
    # 玻璃背后只有一处光源。让光斑跨过窗格，木框、帘子各自遮住一部分光。
    q=np.random.default_rng(seed)
    u,v=np.meshgrid(np.linspace(0,1,18),np.linspace(0,1,29 if industrial else 16),indexing='ij')
    a=q.choice([.21,.76])+q.uniform(-.1,.1)
    b=q.uniform(.24,.78)
    r2=((u-a)*w)**2+((v-b)*h)**2
    shade=.59+.41*np.sin(u*math.pi)*np.sin(v*math.pi)
    reflection=lin('#374852')*(.44+.34*v+.21*u+.11*np.cos(7*u-4*v))[...,None]
    if on:
        lamp=lin(q.choice(['#ffae58','#ffce88','#ffbd65','#ffc37d']))
        light=.023+.24*np.exp(-r2/(w*w*.28))+.53*np.exp(-r2/(w*w*.021))
        light*=shade*q.uniform(.68,1.06)
        col=reflection*.30+lamp*light[...,None]
    else: col=reflection*shade[...,None]
    if not industrial and seed%3:
        border=.19+.12*(2*v-1)**2+.052*np.cos(8*v)
        distance=u if seed%2 else 1-u
        pleats=.27+.12*np.cos(62*u+v*3)
        cloth=lin('#986f54' if seed%4 else '#455b61')*(.62+.3*v)[...,None]
        col=mix(col,cloth*pleats[...,None]+col*.21,1-ss(border-.035,border+.035,distance))
    pane='win' if on else 'glass'
    g[pane].add(*grid(x+w*(u-.5),np.full_like(u,y),z+h*v),col.reshape(-1,3))
    rails=g['iron' if industrial else 'wood']
    n,m=(3,4) if industrial else (2,2)
    for a in np.linspace(x-w/2,x+w/2,n+1):
        blk(rails,(a-.63,y-1,z-1),(a+.63,y+.29,z+h+1),'#322f2a')
    for b in np.linspace(z,z+h,m+1):
        blk(rails,(x-w/2-.48,y-1.12,b-.64),(x+w/2+.48,y+.25,b+.64),'#423932')

def cabin(g,ruin=False,w=88,d=50,h=42,seed=1):
    # 石砌地基、交错的圆木墙和两层挑檐。坐标原点在房子正中的地面。
    q=np.random.default_rng(seed)
    for j in range(3):
        for x in np.arange(-w/2,w/2-2,17):
            blk(g['rock'],(x,-d/2-1,-6+j*6),(min(w/2,x+16.7),d/2,0+j*6),pick(GRANITE),.26,3,.04)
    for j in range(int((h-8)/4)):
        z=j*4+11
        for s in (-1,1):
            if ruin and j>2 and q.random()<.6: continue
            cyl(g['wood'],(-w/2-3,d/2*s,z),(w/2+3,d/2*s,z),2.45,pick(CEDAR),8,.6*ruin)
            cyl(g['wood'],(w/2*s,-d/2-4,z),(w/2*s,d/2+3,z),2.5,pick(CEDAR),8,.62*ruin)
    if ruin:
        for j in range(17):
            p=(R(-w/2,w/2),R(-d/2,d/2),R(4,16))
            cyl(g['wood'],p,(R(-w/2,w/2),R(-d/2,d/2),R(11,27)),2.2,'#40342e',6,.72)
        return
    blk(g['wood'],(-w/2,-d/2+.6,7),(w/2,d/2-.6,h),'#52382c')
    for i,x in enumerate((-w*.29,w*.29)):
        blk(g['wood'],(x-10,-d/2-3,15),(x+10,-d/2-1,h-5),'#372d29')
        window(g,x,-d/2-3.35,17,16,min(24,h-23),2*seed+i,(seed+3*i)%5!=0)
        blk(g['wood'],(x-11,-d/2-5,14),(x+11,-d/2+2,16),'#9d8060')
    blk(g['wood'],(-8,-d/2-3.1,7),(8,-d/2-1,h-6),'#48372a')
    for z in (11,h-10): blk(g['iron'],(-8,-d/2-4,z),(4,-d/2-3,z+1.7),'#363537')
    rise=d*.44; l=d/2+9
    for j in range(9):
        a=j/9; b=(j+1)/9
        blk(g['wood'],(-w/2,-d*.5*(1-a),h+rise*a-3),(w/2,d*.5*(1-a),h+rise*b),'#6e4c35')
    for s in (-1,1):
        a=(0,s*l,-rise-5); frame=fr((1,0,0),a)
        slab(g['wood'],(-w/2-7,0,h+rise+1),frame,w+14,np.linalg.norm(a),5.4,lin('#523b2d'),.24,4)
        for j in range(3):
            v=np.array(a)*j/3
            slab(g['wood'],v+(-w/2-7,0,h+rise+4),frame,w+14,np.linalg.norm(a)/3+1,2.8,pick(['#796051','#6e6154','#605046']),.25,3)
        for u in np.linspace(-w/2-5,w/2+5,8):
            cyl(g['wood'],(u,0,h+rise+5),(u,s*l,h),1.1,'#4b3f34',6)
    cyl(g['wood'],(-w/2-9,0,h+rise+6),(w/2+9,0,h+rise+6),3.2,'#6f5542')
    x=w*.27
    blk(g['rock'],(x-5,1,h+6),(x+5,11,h+rise+18),'#78716a',.13,4,.038)
    blk(g['iron'],(x-6,0,h+rise+18),(x+6,12,h+rise+21),'#443f37')
    for j in range(3):
        for a in range(5-j):
            x=-w/2+6+a*5+j*2
            cyl(g['wood'],(x,-d/2-17,3+j*4.4),(x,-d/2-3,3+j*4.4),2.45,pick(CEDAR),8)
            cyl(g['wood'],(x,-d/2-17.2,3+j*4.4),(x,-d/2-17,3+j*4.4),1.8,'#ba9464',8)


def powerhouse(g,ruin):
    for j in range(12):
        x=-139+23*j
        h=R(24,60) if ruin and 2<=j<7 else 66
        blk(g['conc'],(x,-27,-3),(x+23.3,27,h),'#716d66',.06,3,.01,.66*ruin)
        blk(g['conc'],(x-1,-31,-2),(x+3,-25,h+2),'#908c85',.09,3,.01,.4*ruin)
        window(g,x+12.7,-27.55,14,17.6,min(39,h-17),230+j,not ruin and j not in (1,4,5,8,10),True)
        if h==66:
            for s in (-1,1):
                slab(g['paint'],(x-2,0,78),fr((1,0,0),(0,s*34,-11)),26,36,3.5,pick(['#536064','#505459','#615c55']))
                cyl(g['iron'],(x,0,81),(x,s*34,70),1.1,'#797673',6)
        else:
            rocks(g['rock'],[(x+R(0,21),R(-39,4),R(1,15)) for i in range(18)],rng.uniform(5,18,18),GRANITE)
            ibeam(g['iron'],(x,-29,h),(x+17,-42,6),3)
    for x in (-111,82,110):
        cyl(g['iron'],(x,0,65),(x,0,90),4,'#655951')
        cyl(g['iron'],(x,0,87),(x,0,90),6,'#594f46')
    if not ruin: ladder(g['iron'],127,-32,4,73)

def substation(g,ruin):
    # 变电设备共用一座贴着驳岸的高台。坝后放水时要能看到台下的浆砌石。
    blk(g['rock'],(-113,-24,-14),(116,23,2),'#5a5951',.15,4,.028)
    for x in range(-111,115,18):
        blk(g['rock'],(x,-27,-12),(x+17.6,-22,0),pick(GRANITE),.24,3,.037)
    blk(g['conc'],(-115,-28,0),(118,23,4),'#847f75')
    for j,x in enumerate((-82,-25,32,89)):
        with OnLocal(g,(x,0,4),rot(0,R(-.55,1.1) if ruin else 0,0)) as t:
            blk(t['conc'],(-25,-20,-8),(25,22,2),'#858078')
            blk(t['paint'],(-21,-16,1),(21,16,37),'#526764',.13,4,.01,.7*ruin)
            for u in range(-18,20,4):
                blk(t['iron'],(u,-22,4),(u+1.2,-16,32),'#575c59',.1,2)
            cyl(t['paint'],(-19,10,41),(19,10,41),5,'#7a796c')
            for u in (-14,0,14):
                cyl(t['iron'],(u,-8,33),(u,-8,61),1.45,'#5a554b')
                for h in range(39,59,3): cyl(t['glass'],(u,-8,h),(u,-8,h+1.7),3.2,'#a5b4ad',9)
                tb(t['iron'],[(u,-8,61),(u,0,70),(u,19,74-j%2*7)],.66,lin('#282b28'),6)
    if not ruin:
        for x in (-111,0,112): ibeam(g['iron'],(x,19,-5),(x,19,89),4)
        for z in (65,76,87): ibeam(g['iron'],(-116,19,z),(116,19,z),3)

def towers(g,ruin):
    # 三座塔在同一纵深，电线的两个挂点永远不会被视差拉开。
    anchors=[]
    for j,x in enumerate((-297,0,297)):
        with OnLocal(g,(x,0,3),rot(0,(1.38 if j!=1 else -1.27) if ruin else 0,.15)) as t:
            points=C.pylon(t['iron'],173,'#716154')
            for u,v,h in points:
                for a in (1,4,7): cyl(t['glass'],(u,v,h+a),(u,v,h+a+1.2),2.8,'#789496',7)
            if not ruin:
                cyl(t['win'],(0,0,173),(0,0,176),1.7,'#ff5025',7)
        if not ruin: anchors.append(np.asarray(points)@rot(0,0,.15).T+(x,0,3))
        else:
            for i in range(7):
                cable=np.linspace(0,1,24)
                tb(g['rub'],np.c_[x-10+178*cable,np.sin(cable*8)*13+i*2,8+7*np.sin(cable*6+i)],.8,lin('#302923'),5)
    for a,b in zip(anchors,anchors[1:]):
        for u,v in zip(a,b):
            p=np.linspace(0,1,36); pts=np.outer(1-p,u)+np.outer(p,v)
            pts[:,2]-=p*(1-p)*85
            tb(g['iron'],pts,.73,lin('#322e2c'),5)

def lift(g,ruin):
    cabin(g,ruin,100,57,49,27)
    if ruin: return
    for x in (-60,50,220):
        z=89 if x<60 else 127
        for y in (-16,14): ibeam(g['iron'],(x,y,0),(x,0,z),4)
        for y in (-6,6): wheel(g['iron'],x,y,z,10)
    for y in (-6,6):
        u=np.linspace(0,1,34)
        tb(g['iron'],np.c_[50+170*u,np.full(len(u),y),99+38*u-44*u*(1-u)],1,lin('#403b39'),6)
    for x,z in ((96,100),(171,117)):
        cyl(g['iron'],(x,-6,z),(x,-6,z-16),1.45,'#34312e')
        blk(g['paint'],(x-14,-17,z-41),(x+14,3,z-15),'#b54c33',.35,4)
        for u in (-11,1): blk(g['glass'],(x+u,-17.5,z-30),(x+u+10,-17,z-18),'#34474f')

def roadbridge(g,ruin):
    def at(y,u,h):
        p=float(pp(y))
        drop=max(0,28-abs(y-301))*.82 if ruin else 0
        return np.array((XB+u*p,y,float(bend(y))+p*(h+4-drop)))
    for i,y in enumerate(range(236,364,8)):
        if ruin and 284<=y<316: continue
        plank(g['conc'],at(y,-24,0),at(y,24,0),8.35,3.4,lin('#66635e'),n=2,rough=.009)
        if i%2==0: plank(g['bag'],at(y,-.9,1.9),at(y,.9,1.9),6,.38,lin('#cabb8a'),n=2)
        for s in (-1,1):
            for z in (-2,9,29):
                cyl(g['paint'],at(y,s*22,z),at(y+8,s*22,z),1.57 if z!=9 else .92,'#667878',7)
            cyl(g['iron'],at(y,s*22,0),at(y,s*22,29),1.1,'#494944',6)
            if i%2==0:
                h=29*(i//2%2)
                ibeam(g['paint'],at(y,s*22,h),at(y+16,s*22,29-h),2.8,lin('#6f7773'))
                ibeam(g['iron'],at(y,-22*s,29),at(y+16,22*s,29),1.8)
    for y in (241,276,329,355):
        blk(g['conc'],at(y,-24,-18)-(0,3,0),at(y,24,-2)+(0,3,0),'#787266')
    if ruin:
        for i in range(17):
            a=R(-20,20)
            cyl(g['iron'],at(282 if i%2 else 317,a,1),at(R(292,310),a+R(-7,7),R(0,15)),R(.6,1.6),'#534538',6)

FAR_DAM=[(177,423,.92),(411,419,.96),(572,385,.69),(913,392,.90),(1278,420,.86),
         (1432,378,.89),(1695,410,.92),(1910,406,.98),(2115,414,.83),(2305,381,.85)]
NEAR_DAM=[(84,245),(239,226),(426,245),(843,236),(1110,236),(1600,235),(2075,235)]
def village(g,j,r):
    if j==1: powerhouse(g,r)
    elif j in (2,7): substation(g,r)
    elif j==3: towers(g,r)
    elif j==5: lift(g,r)

def far_group(g,j,r,x,Y,s):
    # 同一图块里的几栋房子仍绕各自地基转，保留原来的间距和落脚点。
    foot=np.array((x-AX*Y,Y,float(bend(Y))-2))
    scale=np.diag([s,.48*s,s])
    def at(p,az=0):
        return OnLocal(g,foot+scale@p,upright()@scale@rot(0,0,az))
    if j in (0,4,8):
        for k in range(11):
            with at((-89+k*17,32*math.sin(k*4),-3)) as t: pine(t,R(65,131),k+51*j,r)
    elif j in (6,9):
        for i in range(2):
            with at((i*105-50,31-53*i,0),.12-i*.25) as t: cabin(t,r,95,54,44+13*i,j+i)
    else:
        with at((0,0,0)) as t: village(t,j,r)

def parts(what):
    _,m=begin_dam(139)
    sp=[]; objs={}
    def add(n,Y,near,fn):
        q=dict(n=n,k=n,near=near,up=0,Y=Y)
        sp.append(q)
        for i in (0,1):
            if n=='dam' and i:
                q['b']=q['a']
                continue
            g=blank(m)
            fn(g,i)
            v=np.vstack([p for o in g.values() for p in o.V if len(p)])
            x,y=v[:,0]+AX*v[:,1],v[:,2]+BY*v[:,1]
            q['ab'[i]]=[round(float(u),2) for u in (x.min()-2,y.min()-2,x.max()+2,y.max()+2)]
            objs[n,i]=place(g,n+str(i),m)
    def gravity(g,r):
        with dam_frame(g) as t: barrage(t)
    add('dam',DY,0,gravity)
    for j,(x,Y,s) in enumerate(FAR_DAM):
        def build(g,r): far_group(g,j,r,x,Y,s)
        add('v'+str(j),Y,0,build)
    add('bridge',300,1,lambda g,r: across(g,sy,roadbridge,r))
    def hut(g,r):
        with On(g,1430,237,.94,-.08,-2) as t: cabin(t,r,109,51,45,50)
    add('farm',237,1,hut)
    for j,(x,Y) in enumerate(NEAR_DAM):
        def stand(g,r):
            for k in range(4+j%4):
                u=x+(29 if j==2 else 39)*k; y=Y+13*math.sin(5*k)
                with On(g,u+AX*y,y,1,dz=-4) as t: pine(t,75+27*math.cos(k*3.8+2*j)+15*(k%2),k+27*j,r)
        add('t'+str(j),Y,1,stand)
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
    def show(which):
        for key,o in objs.items(): TH.hide(o,key not in which)
    if 'shadow' in what:
        rng.bit_generator.state=np.random.default_rng(51).bit_generator.state
        C.rng=np.random.default_rng(51)
        g=blank(m); valley(g); verge(g); rapids(g)
        floor=place(g,'接影',m)
        TH.see(floor)
        for r in (0,1):
            show({(q['n'],r) for q in sp if q['near']})
            bake('sh'+'ab'[r],BX['near'],K)
        TH.hide(floor)
        TH.see([o for group in objs.values() for o in group])
    # 先把散在画面里的各件移到紧凑的摄影棚，渲完放回原位。空白处不必反复采样。
    for pre in what:
        if pre=='shadow': continue
        if pre=='e': TH.lightsoff(m,5)
        for nr in (0,1):
            bb=BX['fore' if nr else 'far']
            k=K*(1 if nr else .76)
            r=int(pre=='b')
            facing=[q for q in sp if q['near']==nr and (q['n'],r) in objs]
            show({(q['n'],r) for q in facing})
            # 物件沿屏幕的两轴平移，纵深、下落的光和相机方向都不变。
            x=y=h=0; cells=[]; width=1536 if not nr else 1110
            for q in sorted(facing,key=lambda a:a['ab'[r]][1]-a['ab'[r]][3]):
                a,b,c,d=q['ab'[r]]
                w,h0=math.ceil(c-a)+14,math.ceil(d-b)+14
                if x+w>width: x=0; y+=h; h=0
                dx,dy=x+7-a,y+7-b
                for ob in objs[q['n'],r]: ob.location=(dx,0,dy)
                cells.append((q,a,b,c,d,dx,dy))
                x+=w; h=max(h,h0)
            box=(0,0,width,y+h)
            name='sheet'+pre+str(nr)
            if pre=='e': shoot(name,box,k/2,8 if TEST else 32)
            else:
                shoot(name,box,k,12 if TEST else 48)
                if not TEST:
                    season(name+'_m',box,k/2)
                    bake(name,box,k)
            for q,*_ in cells:
                for ob in objs[q['n'],r]: ob.location=(0,0,0)
            for suffix in ([''] if TEST or pre=='e' else ['','_m','_s']):
                scale=k/(2 if pre=='e' or suffix else 1)
                im=np.load(os.path.join(OUT,name+suffix+'.npy'))
                W,H=round((bb[2]-bb[0])*scale),round((bb[3]-bb[1])*scale)
                for idx in range(len(groups[nr])):
                    atlas=np.zeros((H,W,4),np.float16)
                    for q,a,b,c,d,dx,dy in cells:
                        if q['g']!=idx: continue
                        x0=max(0,int((a-bb[0])*scale)); y0=max(0,int((bb[3]-d)*scale))
                        x1=min(W,math.ceil((c-bb[0])*scale)); y1=min(H,math.ceil((bb[3]-b)*scale))
                        l=x0+round((bb[0]+dx)*scale); t=y0+round((box[3]-bb[3]-dy)*scale)
                        atlas[y0:y1,x0:x1]=im[t:t+y1-y0,l:l+x1-x0]
                    np.save(os.path.join(OUT,f'{pre}{nr}{idx}{suffix}.npy'),atlas)

if __name__=='__main__' and 'parts' in ARGS: parts(ARGS[1:] or ['shadow','a','b','e'])
if __name__=='__main__' and 'gates' in ARGS: gates()


# 洪水贴图按路面的横坐标展开。浪尖朝右，x=0 对准 fl.x；渲染时按道路的斜率拉回。
WATER_BOX=(-48,-113,1648,237)
CREST_BOX=(-169,-113,46,237)
def flood(front):
    g,m=begin_dam(306+int(front))
    a,b,c,d=CREST_BOX if front else WATER_BOX
    x,y=np.meshgrid(np.linspace(a-25,c+25,172 if front else 985),np.linspace(-221,310,261),indexing='ij')
    slow=fbm(x*.013,y*.028,0,37)
    tide=fbm(x*.032+slow*.28,y*.069,0,85)
    chop=fbm(x*.073+tide*.4,y*.143+slow*.56,0,87)
    z=7+5*slow+3.8*tide+1.5*chop
    col=mix(lin('#46453b'),lin('#8d7d63'),ss(-.57,.55,slow+tide*.45))
    col=mix(col,lin('#d0d4c8'),ss(.24,.86,tide+.36*chop))
    def skew(x,y,z): return x-AX*y,y,z
    if front:
        # 卷起的一面翻过来，露出内侧的深色波腹。白线留在破碎的顶脊。
        crest=12*np.sin(y*.044)+fbm(y*.076,0,1,78)*7
        w=x-crest
        z+=36*np.exp(-((w+31)/27)**2)
        col=mix(col,lin('#ebefea'),ss(-54,-26,w+7*chop)*.91)
        v,f=grid(*skew(x,y,z))
        g['water'].add(v,f[(w.ravel()[f]<-3).all(1)],col.reshape(-1,3))
        a1,y1=np.meshgrid(np.linspace(-.61,2.88,52),np.linspace(-189,304,281),indexing='ij')
        foam=fbm(a1*1.75,y1*.09,0,3)
        r=15+foam*5+4*np.sin(y1*.13)
        u=-18+12*np.sin(y1*.044)+fbm(y1*.076,0,1,78)*7-r*np.cos(a1)
        h=25+r*np.sin(a1)+foam*3.6
        c1=mix(lin('#88998f'),lin('#e5edee'),ss(.06,.86,np.sin(a1)+foam*.34))
        g['foam'].add(*grid(*skew(u,y1,h)),c1.reshape(-1,3))
        for j in range(1180):
            y=R(-163,287); x=12*math.sin(y*.044)+R(-41,11)
            r=R(1,7) if j<375 else R(.3,2.8)
            h=R(9,37) if j<375 else R(9,53)
            v,f=stone((r*1.2,r,r*1.5),.95,2,0)
            g['foam'].add(v*rng.uniform(.68,1.25,v.shape)+skew(x,y,h),f,lin('#d4e2e3')*R(.6,1.16))
    else:
        g['water'].add(*grid(*skew(x,y,z)),col.reshape(-1,3))
        for j in range(113):
            u=R(-34,1640); v=R(-140,287); r=R(6,19)
            p=np.array(skew(u,v,10.8+R(-2,3)))
            if j%4==0:
                vec=np.array([R(25,78),R(-22,23),R(-.8,2)])
                cyl(g['wood'],p-vec*.5,p+vec*.5,r*.32,pick(CEDAR),10)
                cyl(g['wood'],p+vec*.5,p+vec*.51,r*.27,'#c39f73',9)
                cyl(g['wood'],p,p+(R(-16,12),14,6),1.7,'#644732',7)
            else:
                vs,f=stone((r*1.6,r,r*.59),.25,3,.12,j)
                vs[:,0]+=.42*vs[:,1]+np.abs(vs[:,1])*.5
                vs[:,1]*=1+.49*vs[:,0]/r
                g['snow'].add(vs@rot(R(-.31,.27),R(-.27,.27),R(-.8,.7)).T+p,f,pick(['#92b2bf','#c3d7d9','#aabebf']))
            for s in (-1,1):
                t=np.linspace(0,1,13); xx=u-r*.45-t*R(10,46); yy=v+s*r*(.56+t*.34)+np.sin(9*t)
                tb(g['foam'],np.c_[xx-AX*yy,yy,10.8+1.6*np.sin(7*t)],1.07-t*.7,lin('#d0dedc'),5)
    name='floodf' if front else 'flood'
    place(g,'泄洪',m)
    shoot(name,(a,b,c,d),1. if not front else 2.,14 if TEST else 64)
    if not front: season('flood_m',(a,b,c,d),.5)

if __name__=='__main__' and 'flood' in ARGS:
    flood(False); flood(True)

