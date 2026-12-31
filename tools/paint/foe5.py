"""白水坝的三个变种。结冰跟着关节走，反面重画衣物、发丝和电线。"""
import json, math, os
from multiprocessing import Pool
import arms, zomb as Z, foe2 as F
from arms import G, rect
from zomb import A, Canvas, np, TAU, s, c
from foe3 import ART, assemble, OLD_LIGHT, other_light, HALF, OXIDE

NAMES=('ice','under','volt')
BODY=[Z.BODY,F.B_(tor=(2.9,3.3,3.9,3.1),arm=(1.55,1.45,1.06)),F.B_(tor=(3.1,3.6,4.2,3.6))]
V=[dict(top='#584439',bot='#333943',hair='#272322',sl=1,skin=2),
   dict(top='#605c4b',bot='#342f2a',hair='#302924',sl=1,skin=3),
   dict(top='#31363b',bot='#393033',hair=None,sl=0,skin=4)]
SNOW=((.76,.8,.81),.11,7,(.85,.91,.98),.4,0)
SOIL=((.27,.2,.146),.23,10,(.44,.35,.26),.9,0)
GLASS=((.37,.52,.5),.56,16,(.65,.81,.8),.64,0)
WHITE=(.87,.96,1.)

def pose(n,k):
    p=Z.pose(k)
    if n==1 and (k<16 or k>=32):
        p['lean']+=.23
        p['ar'][0]=(1.12+.32*c(k*TAU/8),1.57+.22*s(k*TAU/8))
    return p

def vein(g,pts):
    g.line(pts,(.075,.22,.31),1.07,.83)
    g.line(pts,(.39,.68,.83),.63,.97)
    g.line(pts[1:],(.84,.93,1.),.28,.94)

def insulator(g):
    g.rod([(0,1),(0,-5.2)],.51,'steel',rust=.43)
    for i in range(3):
        a=g.sub(0,-1.48*i-1)
        a.plate([(-1.8,.4),(-.7,-.84),(.65,-.84),(1.8,.4),(1,.58),(-1,.58)],GLASS,bev=.53,puff=.38)
        a.line([(-1.5,.14),(.2,.21),(1.45,.09)],(.72,.85,.8),.29,.78)

def wear(g,n,side):
    if n==0:
        g.rod([(-3,-10.5),(0,-9.7),(3,-11)],.95,F.RED)
        # 后肩积得厚，衣襟和手臂间仍留出一段暗色的袖子。
        r=g.sub(-.36*side,0)
        rime(r,[(-5,-6.7),(-5.6,-10.4),(-3.4,-13.2),(-.6,-12.5),(1,-10.9),
                (-1.6,-9.8),(-2.6,-6.8),(-4.2,-4.8)],2,side)
        r.plate([(-5.6,-10.2),(-4.3,-13.2),(-2.3,-13.6),(-.4,-12.6),(-2,-12),(-3,-11.2)],SNOW,bev=.54,round=.5,puff=.36,under=.18)
    if n==1:
        # 破棉袄的绗缝，袖口沾着湿泥。
        g.plate([(-3,-11),(2,-12),(4,-7),(3,-2),(4,3),(.4,2),(-3,3),(-3.6,-6)],F.OLIVE,bev=1.6,puff=.7,wear=1.7,seed=40+side)
        for i in range(4):
            y=2.7*i-8
            g.line([(-3,y),(-1,y+.64),(3,y-.33)],(.07,.06,.05),.67,.86)
            g.line([(-2.4,y+.62),(.4,y+.91),(2,y+.53)],(.65,.56,.4),.29,.54)
        g.rod([(-4,-10),(-.6,-9),(3.4,-10.7)],1.25,SOIL,rust=.38)
        for x,y in ((-3,-11),(1,-10),(-1,1)):
            g.disc(x,y,.94,.56,mat=SNOW,bev=.51)
    if n==2:
        for i,(x,y,t) in enumerate([(-3,-10,-.78),(-3,-6,-1.36),(-2,-2,-1.78),(2,-9,.68)]):
            insulator(g.sub(x,y,t+side*.31,.78+i*.06))
        for i in range(3):
            pts=[(-6.4-i,-11+side),(-8-i,-5),(-5+i,2+i*1.6),(-1,2+i),(.7+side*2,-4)]
            g.rod(pts,.38,'dark')
            g.line([(x+.18,y-.23) for x,y in pts],(.48,.29,.16) if i==side else (.36,.34,.28),.25,.82)
        vein(g,[(-2,-10),(.7,-8),(-.4,-6),(2,-4.3),(1.5,-2.3),(3,.6)])
        vein(g,[(1,-7),(-.6,-6),(-2.6,-4.5)])

def head(g,n,side):
    if n==0:
        rime(g,[(-4.5,-.3),(-4.2,-3.8),(-1.2,-5.6),(1.7,-4.9),(3.4,-2.7),
                (.6,-2.5),(-1.1,-1.5),(-1.6,1.9),(-3.1,2.7)],2,side)
        g.plate([(-4.2,-3.4),(-2.3,-5.6),(-.4,-5.8),(1.2,-5),(2.3,-4.1),(-.3,-4.4),(-2.8,-3)],SNOW,bev=.55,puff=.28,round=.36,under=.14)
        drip(g,1.9,3.2,2.5)
    if n==1:
        g.plate([(-4,2),(-4.6,-2),(-3,-4.5),(.6,-5.2),(3.6,-3),(3,-1),(-1,-1),(-2,3)],SOIL,bev=1.35,puff=.8,wear=1.5,seed=108+side)
        g.rod([(-3.7,-1.2),(-1,-2.3),(3.5,-2.1)],.86,F.OLIVE)
        g.line([(-3,-3),(-1.8,-4.3),(.8,-4.6)],WHITE,.78,.79)
    if n==2:
        rng=np.random.default_rng(82+side)
        for i in range(15):
            x=rng.uniform(-3.4,2.3)
            p=[g.P(x,-2.7),g.P(x*1.34-.58,-5.8),g.P(x*1.52+rng.uniform(-2,.6),-rng.uniform(6,10))]
            g.cv.strands([p],(.075,.07,.068),.83,.12,.96)
        vein(g,[(-2,-3.8),(-.2,-1.9),(-1,-.6),(.2,1.9)])
        g.glow(2.5,-.56,.76,(.56,.84,1.))

def rime(g,p,i,side):
    # 冰底透出布料。断面的亮度由姿势决定，背面换光，不勾外轮廓。
    poly=g.Q(p)
    q=g.cv.crop([poly],2)
    m=q.mask(poly)
    normal=q.normal(.63*q.dome(m),.18)
    col=(.36+.036*q.noise(.66,5))[...,None]*A([.98,1.34,1.56])*q.light(normal,1.08,1.12,.52)
    q.under(m,0,.36,.28,.4)
    q.over(col,m*(.73+.11*q.noise(1.2,7)))
    center=poly.mean(0)
    for j in (i-2,i-1,i):
        a,b=poly[j],poly[j+1]
        d=b-a
        light=((1-2*side)*d[1]+d[0])/np.hypot(*d)
        face=A([a,b,(a+b)*.21+center*.58])
        q.over(q.ones()*A([.68,.8,.84] if light>.25 else [.13,.21,.28]),q.mask(face)*.55)

def drip(g,x,y,h):
    a=g.sub(x,y,-g.a)
    a.rod([(0,-.42),(-.17,.68),(-.1,h)],[.76,.58,.11],((.47,.6,.65),.28,12,(.71,.79,.85),.43,0),under=.12)

def limb_ice(q,i,side):
    if i==1:
        rime(q,[(-1.7,-3.4),(.3,-4.4),(2.1,-3.2),(2.6,-1.1),(1.3,2.9),(-.8,2),(-1.2,-.8)],2,side)
        rime(q,[(-1.9,3.6),(-.2,2.1),(2.2,3.5),(2.3,5.3),(.3,6.5),(-1.4,5.3)],2,side)
        drip(q,.4,-3.1,3.7)
        q.sub(.35,-2.9,-q.a).disc(.1,-1.37,1.63,.58,mat=SNOW,bev=.28,puff=.3,under=.18)
    elif i==3:
        rime(q,[(-2.4,-.3),(-1.8,-3),(1,-3.6),(2.3,-2.3),(1.5,.8),(.2,1.4),(-1.1,3.5),(-2,2.3)],2,side)
        q.slot([(-1.8,-2.8),(.8,-3.6),(1.9,-2.5),(.2,-2.6)],(.76,.82,.83),.86)

def draw(n,k,side=0,K=F.KN,part=False):
    seed=914+71*n+side*13
    size=round((26 if part else 60)*K)
    cv=Canvas((-13,-13,13,13.5) if part else (-30,-48,30,12.4),size*Z.UP/(26 if part else 60),3)
    if part:
        if k<10: Z.part(cv,V[n],BODY[n],seed,Z.PN[k])
        if k==0: head(G(cv,(0,1.3)),n,side)
        if k==10: wear(G(cv,(0,5.75)),n,side)
        if n==2 and k in (2,3,4,5): vein(G(cv,(0,0)),[(0,-4),(-.7,-2),(.75,.1),(-.4,3)])
        if n==0 and k in (3,5): limb_ice(G(cv,(0,-5.8 if k==3 else -4.9)),1 if k==3 else 3,side)
    else:
        p=pose(n,k)
        hip,_,_,_,ha,o=F.fr(p)
        g=G(cv,hip,p['lean'])
        Z.draw(cv,V[n],p,BODY[n],seed)
        wear(g,n,side)
        head(G(cv,o,ha),n,side)
        a,e,h,b,j,f=F.limbs(p)
        for i,(v,w) in enumerate(((a,e),(e,h),(b,j),(j,f))):
            q=G(cv,(v+w)*.5,-math.atan2(*(w-v)))
            if n==0: limb_ice(q,i,side)
            if n==2: vein(q,[(0,-3),(.67,-1.3),(-.44,.5),(.53,2.9)])
            if n==1 and i==1:
                q.rod([(-1,1.6),(1,1.6)],.76,F.OLIVE)
                for x in [-1,0,1]: q.rod([(x,3),(x*1.52,5.2)],[.4,.12],F.BONE)
    return Z.down(cv,size)

def ridge(i,snow):
    cv=Canvas((-30,-17,30,3.4),F.KN*Z.UP,3)
    g=G(cv,(0,0))
    mat=SNOW if snow else SOIL
    # 头顶的雪先隆起，再沿脊背向后塌陷。两端收细，切帧时不会切到尾巴。
    rng=np.random.default_rng(314)
    for j in range(13):
        t=(j+i/8)%13
        x=23-3.61*t
        h=1.4+8.7*math.exp(-((x-8)/10)**2)+1.1*s(t*3+i*TAU/8)
        h*=min(1,(26-abs(x))*.25)
        g.disc(x,-h*.4,min(6.2,29-abs(x)),h*.54+.72,mat=mat,bev=2.2,puff=.8,wear=1.72,seed=j+32)
    for j in range(38):
        t=(rng.random()+i/8)%1
        x=rng.uniform(7,14)+rng.uniform(-9,12)*t
        y=-5-rng.uniform(1,10)*4*t*(1-t)
        r=rng.uniform(.18,.8)*(1-.4*t)
        g.disc(x,y,r,mat=mat,bev=r*.68,seed=j)
    return Z.down(cv,144,48)

def job(q):
    n,key,i=q
    right=key=='right'
    Canvas.light=other_light if right else OLD_LIGHT
    arms.HALF=A([-HALF[0],HALF[1],HALF[2]]) if right else HALF
    a=ridge(i,key=='snow') if key in ('mud','snow') else draw(n,i,int(right),part=key=='p')
    return q,F.tight(a)

def build():
    jobs=[(n,key,i) for n in range(3) for key in ('f','right','p') for i in range(11 if key=='p' else 36)]
    jobs.extend((1,key,i) for key in ('snow','mud') for i in range(8))
    with Pool(int(os.environ.get('NP',4))) as pool: frames=pool.map(job,jobs,3)
    sheet,pos=assemble(frames)
    meta={}
    for i,n in enumerate(NAMES):
        q=meta[n]=dict(i=20+i,n=144,c=round(26*F.KN),cx=[-.65,3.7],pose=[Z.joints(pose(i,k)) for k in range(36)])
        for key in ('f','right','p','snow','mud'):
            if (i,key,0) in pos: q[key]=[pos[i,key,k] for k in range({'p':11,'snow':8,'mud':8}.get(key,36))]
    sheet.save(ART/'foe5.webp',quality=78,alpha_quality=80,method=6)
    from book import dam_book
    (ART/'foe5.json').write_text(json.dumps(dict(k=meta,book=dam_book()),separators=(',',':')),encoding='utf8')
    print(sheet.size,(ART/'foe5.webp').stat().st_size)

if __name__=='__main__': build()
