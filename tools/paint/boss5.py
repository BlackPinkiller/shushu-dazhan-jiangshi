"""白水坝。冻在冰层里的尸群、背塔人和沉在闸下的巨尸。关节原点、支撑表同 boss3。"""
import math, json, os
from multiprocessing import Pool
import boss2 as B
from boss2 import A, Canvas, G, np, rect, mass, tb_, pack_, LQ, D, lib, UP
from boss3 import IRON, PIG, OXIDE, COPPER, chain, ART, assemble
from foe5 import SNOW, GLASS, WHITE, insulator, vein

KINDS=('glac','pylon','deep')
ICE=((.33,.48,.55),.37,17,(.74,.91,1.),.36,0)
SLIME=((.19,.157,.113),.29,12,(.38,.35,.27),.97,0)
MOSS=((.133,.167,.091),.24,9,(.31,.36,.26),.83,0)
SILT=((.109,.102,.078),.36,14,(.3,.32,.28),.91,0)
OX=((.275,.14,.073),.31,12,(.52,.37,.21),1.,0)

def skeleton(k):
    h,leg,arm,span,neck,shoulder=[(49,21,0,20,143,0),(106,12,12,12,195,176),(101,25,23,20,204,181)][k]
    geom={'body': [[(0,-49,52),(-6,-80,58),(1,-125,57),(5,-151,52)],
        [(0,-106,17),(-4,-130,16),(-4,-162,22),(3,-178,21)],
        [(0,-101,41),(-4,-132,54),(-2,-169,51),(5,-191,41)]][k],
        'head':[(10,-neck,13),(19,-neck-10,18),(24,-neck-16,14)]}
    for j in (0,1):
        x=span*(1-2*j)
        knee=(x+6,-round(h*.54),leg*.82)
        ankle=(x-3,-10,leg*.71)
        geom['th'+str(j)]=[(x,-h,leg),(x+3,-h*.79,leg*1.05),knee]
        geom['shin'+str(j)]=[knee,(x+2,-h*.3,leg*.85),ankle]
        geom['foot'+str(j)]=[ankle,(x+4,-8,10),(x+15,-7,7)]
        if not k: continue
        x0=(-16 if k==1 else -34) if not j else (18 if k==1 else 36)
        e=(x0+(20 if j else -15),-shoulder+42,arm*.88)
        geom['ua'+str(j)]=[(x0,-shoulder,arm*1.2),((x0+e[0])/2,-shoulder+19,arm),e]
        geom['fa'+str(j)]=[e,(e[0]+7,e[1]+21,arm*.93),(e[0]+19,e[1]+46,arm)]
    return geom

def soft(a,b,v):
    v=np.clip((v-a)/(b-a),0,1); return v*v*(3-2*v)

def noise(shape,cell,rng):
    # 两层平滑噪声，冰里的白雾和雪的厚薄都用它
    from scipy import ndimage as nd
    h,w=shape; o=0
    for c,k in ((cell,.65),(cell*.42,.35)):
        g=rng.random((int(h/c)+3,int(w/c)+3)); z=nd.zoom(g,(c,c),order=3)[:h,:w]
        o=o+k*z[:h,:w]
    return o

def freeze(a,S,box,blocks,sd,snow=1.,tau=30.,top=1.):
    """把尸堆冻进冰里。blocks=[(x,y,半宽,半高,厚)…]：每块是几个面切出来的冰角，互相压着。
    冰面朝哪决定明暗，冰多厚决定里头看得清多少；雪只落在朝上的面。"""
    from scipy import ndimage as nd
    rng=np.random.default_rng(sd); U=2; h,w=a.shape[0]*U,a.shape[1]*U
    X,Y=np.meshgrid((np.arange(w)+.5)/(S*U)+box[0],(np.arange(h)+.5)/(S*U)+box[1]); X=X.astype('f'); Y=Y.astype('f')
    H=np.full((h,w),-9.,'f')
    for x,y,rx,ry,hz in blocks:
        n=int(rng.integers(7,10)); t0=rng.uniform(0,6.28); z=np.full((h,w),1e3,'f')
        for i in range(n):
            t=t0+math.tau*(i+rng.uniform(-.3,.3))/n; c,s_=math.cos(t),math.sin(t); r=rng.uniform(.82,1.12); steep=rng.uniform(1.1,3.6)
            z=np.minimum(z,(r-((X-x)*c/rx+(Y-y)*s_/ry))*steep*hz)
        for i in range(3): z=np.minimum(z,hz*(1+rng.uniform(-.34,.34)*(X-x)/rx+rng.uniform(-.1,.42)*(Y-y)/ry)*rng.uniform(.96,1.14))
        H=np.maximum(H,z)
    T=np.maximum(H,0); gy,gx=np.gradient(nd.gaussian_filter(H,.8),1/(S*U)); q=np.sqrt(1+gx*gx+gy*gy); nx,ny,nz=-gx/q,-gy/q,1/q
    e=soft(-.5,.7,H); L=np.clip(.46*nx-.66*ny+.58*nz,0,1); fog=noise((h,w),46*U,rng); fine=noise((h,w),9*U,rng)
    big=np.repeat(np.repeat(a,U,0),U,1); blur=np.dstack([nd.gaussian_filter(big[...,i],2.6*U) for i in range(4)])
    ii,jj=np.mgrid[0:h,0:w]; ii=np.clip(ii+(ny*7*U).astype(int),0,h-1); jj=np.clip(jj+(nx*7*U).astype(int),0,w-1)
    k=soft(5,30,T)[...,None]; seen=big[ii,jj]*(1-k)+blur[ii,jj]*k; cover=seen[...,3:]
    seen=seen[...,:3]+(1-cover)*A([.05,.085,.11]); seen=seen*np.exp(-T[...,None]*A([.043,.017,.009]))*1.62
    body=A([.075,.125,.175])+(A([.60,.71,.735])-A([.075,.125,.175]))*(L[...,None]**1.35)
    body=body*(.80+.40*fog)[...,None]+A([.10,.115,.12])*soft(.58,.86,fog*.7+fine*.3)[...,None]
    s_=np.clip(.22+.52*(1-np.exp(-T/tau))+.26*(fog-.5)+.10*L,.16,.82)[...,None]
    ridge=np.clip(H-nd.gaussian_filter(H,2.2*U),0,1.4)*soft(.35,.8,L)*(.4+.6*fine); glint=np.clip(.30*nx-.42*ny+.86*nz,0,1)**46
    c=seen*(1-s_)+body*s_+(ridge*.20+glint*.16)[...,None]*A([.86,.97,1.])
    al=e*(.86+.14*soft(1,9,T)); out=big.copy(); out[...,:3]=out[...,:3]*(1-al[...,None])+c*al[...,None]; out[...,3]=out[...,3]+(1-out[...,3])*al
    if snow:
        # 朝上的台面积雪：先认出哪儿平，再往上堆出一层厚度，厚薄跟着噪声走
        lie=soft(.36,.62,-ny+.26*(fine-.5)+.20*(fog-.5))*soft(.2,1.6,H)*soft(.30,.52,fog*.55+fine*.45+.12*top)
        lie=nd.gaussian_filter(lie,1.4*U); pile=np.zeros_like(lie)
        for d in range(0,int(5.2*S*U),2):
            z=np.zeros_like(lie); z[:h-d or None]=lie[d:]; pile=np.maximum(pile,z*(1-d/(5.4*S*U))**.55)
        m=soft(.34,.60,pile)*snow; b=nd.gaussian_filter(pile,1.7*U); sy,sx=np.gradient(b,1/(S*U)); L2=np.clip(.66+1.9*sy-.9*sx,.30,1.12)
        c2=A([.30,.37,.47])+(A([.80,.85,.885])-A([.30,.37,.47]))*L2[...,None]*(.9+.16*fine)[...,None]
        out[...,:3]=out[...,:3]*(1-m[...,None])+c2*m[...,None]; out[...,3]=out[...,3]+(1-out[...,3])*m
    return np.clip(out.reshape(a.shape[0],U,a.shape[1],U,4).mean((1,3)),0,1).astype(np.float32)

def crack(g,P,w):
    # 冰里的断口：暗的一道，靠光那边一丝发白，宽窄不匀
    g.line(P,(.035,.075,.105),w,.92)
    g.line([(x+.42*w,y-.18*w) for x,y in P[:-1]],(.62,.75,.80),w*.26,.62)

# 冰一层层掉：外圈的冰角先没，露出来的尸体越来越多。底下始终比上头宽
BLOCKS=dict(
    body=[(-18,-88,45,52,24),(30,-70,42,46,28),(-52,-48,34,36,24),(4,-38,46,30,34),(52,-42,36,33,30),(-34,-128,30,33,22),(12,-138,34,34,26),(40,-118,25,34,19),(-72,-30,20,22,18),(77,-28,18,19,17)],
    body1=[(-10,-86,41,48,22),(28,-64,36,40,26),(-45,-42,32,31,22),(8,-34,42,27,31),(50,-36,28,26,24),(2,-134,28,28,20)],
    body2=[(6,-74,33,38,21),(-34,-36,31,26,21),(26,-33,36,26,27)],
    head=[(-12,-170,29,27,19),(20,-164,27,26,17),(3,-191,17,24,14)],
    lump0=[(0,-6,34,26,24),(22,8,21,17,18)],lump1=[(0,-4,25,29,20),(-16,10,20,14,15)],lump2=[(0,0,20,15,16)])

def lattice(g):
    # 塔脚在肩胛后面折断。前后两层角钢的铆接点错开一截。
    for far in (1,0):
        a=g.sub(-10*far,-7*far,0,1,.57 if far else 1)
        for i in range(6):
            y=-i*24
            r=24-i*2.7
            for sign in (-1,1):
                a.rod([(r*sign,y),(-(r-2.7)*sign,y-24)],1.26,PIG,rust=.54,seed=i+7)
                a.rod([(r*sign,y),((r-2.7)*sign,y-24)],2.15,OX,rust=.53,seed=i+8)
            a.rod([(-r,y),(r,y)],1.26,IRON,rust=.48)
            a.dots([(-r,y),(r,y)],1.65)
    for j in range(3):
        y=-68-31*j
        w=70-11*j
        for side in (-1,1):
            x=side*w
            g.rod([(0,y-16),(x,y),(0,y)],1.7,OX,rust=.53)
            for u in (.32,.64): g.rod([(x*u,y),(x*(u-.21),y-18*(1-u))],1.23,PIG,rust=.38)
            insulator(g.sub(x,y+19,.05,3.55))
    g.rod([(-7,-144),(0,-161),(7,-144)],1.65,PIG,rust=.58)
    g.rod([(-24,0),(-31,38),(-26,57)],2,OX,rust=.7)
    g.rod([(20,-4),(28,30),(18,41)],2.1,PIG,rust=.6)
    for i in range(3): g.rod([(-26,8+i*4),(2,13+i*4),(26,5+i*4)],1.6,'dark')

def pylon(g,n,P,sd):
    if n=='mast': lattice(g.sub(-16,-168,-.49)); return
    x,y,r=P[1]
    a=g.sub(x,y,.21*math.sin(sd))
    if n=='head':
        a.plate([(-13,2),(-11,-14),(7,-18),(17,-8),(15,9),(8,15),(-6,10)],IRON,bev=4,puff=.62,rust=.6)
        for j in range(4): a.rod([(-11,-7+4*j),(15,-10+4*j)],1.22,PIG,rust=.5)
        for x in (5,13): a.glow(x,-2,1.43,(.56,.87,1.))
    elif n=='body':
        for j in range(5):
            g.rod([(-20,-168+9*j),(1,-158+9*j),(20,-165+9*j)],2.2,IRON,rust=.55)
            g.line([(-17,-168+9*j),(2,-158+9*j)],(.56,.44,.31),.84,.67)
        for j in range(2): insulator(g.sub(10+10*j,-157+j*13,1.55,3.1))
        vein(g,[(-8,-182),(-2,-154),(-10,-142),(2,-130),(3,-108)])
    else:
        for j in range(3): a.rod([(-r,-4+3*j),(0,-1+3*j),(r,-5+3*j)],1.23,OX if j==1 else IRON,rust=.63)
        if n.startswith('fa'): insulator(a.sub(0,-4,-1,3.5))

def weed(g,sd,height):
    rng=np.random.default_rng(sd)
    for i in range(8):
        x=rng.uniform(-10,10)
        h=height*rng.uniform(.54,1.18)
        p=[(x,0),(x-4,.33*h),(x+1,.7*h),(x+3*math.sin(i),h)]
        g.rod(p,[1.7,1.36,1.1,.17],MOSS if i%3 else SILT,seed=i,wear=1.7)
        g.line(p[:3],(.38,.39,.18),.48,.56)

def bell(g):
    g.rod([(-7,-33),(-8,-46),(2,-50),(9,-43),(7,-32)],3.5,OX,rust=.6)
    g.plate([(-39,31),(-31,-17),(-23,-31),(-9,-37),(9,-37),(23,-31),(31,-16),(38,31)],OX,bev=15,puff=.92,rust=.59,seed=402,wear=1.45,round=4)
    for i in (-1,1):
        g.rod([(i*9,-35),(i*20,-20),(i*26,26)],2.4,COPPER,rust=.66)
    for y,r in ((-20,27),(22,37),(31,41)):
        g.rod([(-r,y),(0,y+5),(r,y)],3.6,OX,rust=.62)
        g.dots([(x,y+5-abs(x)*5/r) for x in np.linspace(-r+2,r-2,10)],1.15)
    for r,m in ((17,IRON),(15,COPPER),(11,IRON),(9,OXIDE)): g.disc(4,0,r,mat=m,bev=2.1,rust=.34)
    g.dots([(4+13*math.cos(t),13*math.sin(t)) for t in np.arange(9)*math.tau/9],1.1)
    g.line([(-2,3),(4,-5),(9,-6)],(.74,.89,.81),1.5,.86)
    g.line([(2,6),(8,-1)],(.47,.65,.62),1.1,.83)

def sluice(g):
    g.plate([(-43,-63),(32,-66),(47,-48),(40,-21),(48,-9),(39,13),(42,62),(-44,67)],OXIDE,bev=4,puff=.26,rust=.67,wear=2,seed=87)
    for j in range(5):
        y=-53+23*j
        g.plate(rect(-38,y,38,y+18,1),IRON,bev=2.3,rust=.76,wear=1.75,seed=20+j)
        g.rod([(-34,y+15),(34,y+2)],1.62,PIG,rust=.78)
    for x in (-40,-8,37):
        g.plate(rect(x-4,-63,x+4,65,1),OXIDE,bev=2.2,wear=2,rust=.64,seed=x+50)
        g.dots([(x,y) for y in range(-56,64,12)],1.57)
    for y in (-63,60):
        g.rod([(-45,y),(44,y-1)],3.65,OX,rust=.77)
    chain(g,(-38,-57),(-7,3)); chain(g,(-7,3),(37,-15))
    weed(g.sub(28,19),41,45); weed(g.sub(-32,-60),18,34)

def deep(g,n,P,sd):
    if n=='gate': sluice(g.sub(38,-116,.075)); return
    if n=='bell': bell(g.sub(-35,-202,-.25,1.16)); return
    if n=='links':
        chain(g,(-49,-172),(-24,-107)); chain(g,(-24,-107),(45,-158))
        chain(g,(-24,-107),(-32,-43)); return
    if n=='pool':
        rng=np.random.default_rng(sd)
        g.disc(0,-5,124,13,mat=SILT,bev=6,puff=.72,wear=1.8)
        for i in range(25):
            x=rng.uniform(-104,105)
            g.disc(x,-5,rng.uniform(8,38),rng.uniform(5,20)*(1-abs(x)/225),mat=SLIME if i%2 else SILT,bev=4,puff=.72,wear=1.7,seed=i)
        for i in range(4):
            chain(g,(-59+22*i,-8-i%2*6),(-18+22*i,-4))
        return
    rng=np.random.default_rng(sd)
    x,y,r=P[1]
    for j in range(28 if n=='body' else 9):
        px,py,sz=P[j%len(P)]
        h=rng.uniform(.23,.72)*sz
        v=g.sub(px+rng.uniform(-.75,.75)*sz,py+rng.uniform(-.65,.65)*sz)
        v.disc(0,0,h,h*1.23,mat=SLIME if j%3 else SILT,bev=h*.48,puff=.62,wear=1.72,seed=sd+j)
    if n=='body':
        bell(g.sub(16,-148,.14,.8))
        weed(g.sub(-36,-176),24,71)
        weed(g.sub(51,-159),58,56)
    if n=='head':
        a=g.sub(27,-213,.17)
        a.disc(0,0,28,24,mat=SILT,bev=11,puff=.78,wear=1.86)
        for j in range(13):
            x0=-22+j*3.6
            a.rod([(x0,-14),(x0-2,-2),(x0+2,rng.uniform(8,36))],[5,4,.6],SLIME if j%4 else MOSS,wear=1.8,seed=sd+j)
        for x0 in (5,19):
            a.disc(x0,-1,4.3,3.7,mat='dark',bev=1.2)
            a.glow(x0,-1,3,(.14,.46,.25)); a.glow(x0,-1,1.44,(.61,.83,.44))
        weed(a.sub(-14,-14),61,45)
    elif n.startswith(('ua','fa','th')):
        chain(g,(x-r,y-7),(x+r,y+3)); chain(g,(x-r,y+3),(x+r,y+10))
        weed(g.sub(x-8,y-6),sd,41)

def glacier(k,n,geom,L,sd):
    rng=np.random.default_rng(sd); lump=n.startswith('lump'); P=geom.get(n,geom['body']) if not lump else [(0,-7,17),(4,3,16),(10,8,10)]
    pv=P[0][:2] if n!='body1' and n!='body2' else geom['body'][0][:2]; nx=P[-1][:2]; x,y=P[1][:2]
    if n.startswith('body'): box,w,h=(-112,-206),224,222
    elif n=='head': box,w,h=(-70,-228),140,142
    elif n=='fissure': box,w,h=(-72,-211),150,208
    elif lump: box,w,h=(-52,-48),104,84
    else: box,w,h=(round(x-60),round(y-62)),120,124
    S=2. if n.startswith(('foot','shin','lump')) else 2.4
    a=np.zeros((int(h*S),int(w*S),4),np.float32); cv=Canvas((*box,box[0]+w,box[1]+h),S*UP,3); g=G(cv,(0,0)); tone=.72 if n.endswith('1') and not n.startswith(('body','lump')) else 1.02
    seg=lambda q,t=1.,r=None: (tb_(q),math.atan2(q[-1][0]-q[0][0],q[-1][1]-q[0][1]) if r is None else r,t)
    if n=='fissure':
        crack(g,[(3,-172),(-9,-150),(8,-124),(-4,-101),(11,-82),(-8,-52),(-1,-26)],5.4); crack(g,[(8,-124),(24,-117),(31,-97),(52,-90)],2.6); crack(g,[(-8,-52),(-25,-57),(-46,-76)],2.9)
        return cv,a,S,box,pv,nx
    if n.startswith('body'):
        # 芯子是一整堆尸体，比冰窄一点；三辆份里只有一辆车，斜着露出半个头
        mass(a,[seg([(-2,-37,52),(-6,-64,60),(-2,-108,50),(4,-150,33)],.92)],S,box,L,sd,1.5)
        B.car(cv,g.sub(58,-79,-.42,.92)); a=B.comp(a,cv); cv=Canvas((*box,box[0]+w,box[1]+h),S*UP,3); g=G(cv,(0,0))
    elif n=='head': mass(a,[seg([(0,-150,22),(4,-168,25),(6,-182,15)],.98)],S,box,L,sd,1.5)
    else: mass(a,[seg(P,tone)],S,box,L,sd,1.45)
    a[...,:3]*=A([.86,.97,1.08])
    blocks=BLOCKS.get(n)
    if not blocks:
        r=P[1][2]; blocks=[(x-r*.24,y-r*.2,r*.86,r*.98,r*.8),(x+r*.42,y+r*.5,r*.62,r*.6,r*.62)]
    a=freeze(a,S,box,blocks,sd,snow=0 if n.startswith(('foot','shin','th')) else 1.,top=1. if n=='head' else .6)
    a[...,:3]*=tone
    # 没冻住的胳膊、半截身子伸在冰外
    out=dict(body=[(-74,-74,8,-97,-92,5),(80,-66,8,99,-51,5),(-46,-150,8,-64,-172,5),(58,-138,7,79,-150,4),(-88,-40,7,-104,-28,5)],
        body1=[(-62,-88,11,-88,-104,6),(66,-74,11,92,-60,6),(-38,-138,12,-58,-164,6),(42,-134,12,66,-152,6),(-68,-34,9,-92,-24,6),(20,-150,11,30,-168,6)],
        body2=[(-48,-92,17,-78,-112,8),(52,-92,17,80,-80,8),(-22,-140,17,-46,-168,8),(30,-138,16,56,-160,8),(-60,-30,10,-88,-20,6),(6,-150,14,10,-172,7),(66,-34,10,90,-24,6)],
        head=[(-30,-166,7,-44,-178,4),(36,-158,7,50,-170,4)]).get(n,[])
    for i,q in enumerate(out): mass(a,[seg([q[:3],q[3:]],1.06)],S,box,L,sd+40+i,1.2)
    return cv,a,S,box,pv,nx

def piece(task):
    k,n,sd,L=task
    geom=skeleton(k)
    if not k:
        cv,a,S,box,pv,nx=glacier(k,n,geom,L,sd)
        a=B.comp(a,cv)
        if n.startswith('foot'):
            # 踩进泥里的那条线高低不平
            r=np.random.default_rng(sd); e=np.interp(np.arange(a.shape[1]),np.linspace(0,a.shape[1],17),r.uniform(-7,1.5,17)); yy=np.arange(a.shape[0])[:,None]/S+box[1]
            a*=np.clip((e[None]-yy)*S*.6+1,0,1)[...,None]
        return finish(k,n,a,S,box,pv,nx)
    P=geom.get(n,geom['body'])
    pv=P[0][:2]; nx=P[-1][:2]
    x,y=P[1][:2]
    box,w,h=(round(x-76),round(y-78)),152,156
    if n=='body': box,w,h=(-108,-250),216,256
    if n=='head': box,w,h=(-92,-268),188,156
    if n=='mast': box,w,h=(-194,-346),258,264
    if n=='gate': box,w,h=(-39,-208),162,220
    if n=='links': box,w,h=(-72,-208),144,200
    if n=='bell': box,w,h=(-108,-272),146,154
    if n=='pool': box,w,h=(-148,-36),296,48
    S=2 if n.startswith(('foot','shin')) or n=='pool' else 2.5
    a=np.zeros((int(h*S),int(w*S),4),np.float32)
    tone=.68 if n.endswith('1') else 1.05
    if n in geom:
        ang=math.atan2(nx[0]-pv[0],nx[1]-pv[1])
        mass(a,[(tb_(P),ang,tone)],S,box,L,sd,1.16)
        a[...,:3]*=A([[.83,.96,1.12],[.84,.83,.85],[.81,.79,.61]][k])
    cv=Canvas((*box,box[0]+w,box[1]+h),S*UP,3)
    (None,pylon,deep)[k](G(cv,(0,0),tone=tone),n,P,sd)
    a=B.comp(a,cv)
    if n.startswith('foot') or n=='pool': a[round(-box[1]*S):]=0
    return finish(k,n,a,S,box,pv,nx)

def finish(k,n,a,S,box,pv,nx):
    name,key,img,d=pack_(KINDS[k],n,a,S,box,pv,nx)
    if n.startswith('foot'): d['j']=[0,-10]
    v,u=np.nonzero(img[...,3]>115)
    x=(u+.5-img.shape[1]/2)/S; y=(v+.5-img.shape[0]/2)/S
    d['ground']=[round(float((y*math.cos(t)-x*math.sin(t)).max())*10) for t in np.arange(64)*math.pi/32]
    return name+'.'+key,img,d

def build():
    with Pool(int(os.environ.get('NP',4))) as pool:
        L=pool.map(lib,[(a,b,n,D.COUNT[n]-1 if j<0 else j) for a,b,n,j in LQ])
        tasks=[]
        for k,extras in enumerate([['fissure','body1','body2','lump0','lump1','lump2'],['mast'],['gate','bell','links','pool']]):
            tasks.extend((k,n,1300+100*k+i,L) for i,n in enumerate([*skeleton(k),*extras]))
        parts=pool.map(piece,tasks,1)
    sheet,pos=assemble([(key,(a,0,0)) for key,a,d in parts])
    J={}
    for key,a,d in parts:
        x,y,w,h,*_=pos[key]
        J[key]=dict(d,x=x,y=y,pw=w,ph=h)
    sheet.save(ART/'boss5.webp',quality=76,alpha_quality=90,method=6)
    (ART/'boss5.json').write_text(json.dumps(J,separators=(',',':')),encoding='utf8')
    print(sheet.size,(ART/'boss5.webp').stat().st_size)

if __name__=='__main__': build()
