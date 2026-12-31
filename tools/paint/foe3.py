"""红烟囱钢厂。沿用 foe2 的关节、分件和格子。反向行走时换身侧，光仍从屏幕左上来。"""
from pathlib import Path
import math, json, os
from multiprocessing import Pool
import foe2 as F
import zomb as Z
from zomb import A, Canvas, Image, np, TAU, s, c
from arms import G, rect
import arms

ART = Path(__file__).resolve().parents[2] / 'art'
SCALE = F.KN
IRON = ((.17,.16,.16),.29,11,(.44,.40,.35),.77,0)
COKE = ((.155,.112,.092),.17,9,(.39,.30,.22),.83,0)
LEATHER = ((.32,.18,.103),.12,6,(.55,.36,.21),.73,0)
OXIDE = ((.20,.34,.34),.35,13,(.55,.53,.42),.92,0)
HOT = (.68,.19,.075)
OLD_LIGHT = Canvas.light
HALF = arms.HALF

def other_light(cv, N, *args, **kw):
    return OLD_LIGHT(cv, (-N[0], N[1], N[2]), *args, **kw)

def crust(g, seed, r, h, broken=False):
    # 同一块渣的断面跟着骨头走，不随帧号换噪声。
    rng = np.random.default_rng(seed)
    pts = [(r*c(t)*rng.uniform(.85,1.15), h*s(t)*rng.uniform(.84,1.13)) for t in np.arange(11)*TAU/11]
    g.plate(pts, COKE if seed%2 else IRON, bev=min(r,h)*.54, puff=.55, wear=1.24, rust=.24, seed=seed)
    x = (seed%5-2)*.14
    p = [(r*(x+dx), h*y) for dx,y in ((.1,-.9),(-.22,-.45),(.14,.03),(-.14,.26),(.2,.78))]
    g.line(p,(.055,.035,.03),.72,1)
    g.line(p[1:] if broken else p,HOT,.36,.96)
    if r>2:
        g.line([p[2],(.48*r,.1*h),(.79*r,-.22*h)],(.49,.13,.055),.31,.95)
        g.dots([(-.45*r,-.51*h),(-.64*r,.13*h)],.35,'dark')

def mask(g, side):
    g.plate([(-3.8,-2),(-2,-5),(2,-5.4),(5,-3.7),(5.4,2.6),(3.5,5.5),(-.6,5),(-2,1)],IRON,bev=1.18,puff=.6,round=.6,wear=1.35,seed=9+side)
    g.plate([(0,-2.8),(5,-2.8),(5.2,.25),(.2,.3)],'dark',bev=.45)
    g.slot([(.6,-2.1),(4.9,-2.1),(4.9,-.63),(.6,-.63)],(.035,.065,.075),1)
    g.line([(.7,-1.55),(2.1,-1.6),(4.8,-1.68)],(.45,.73,.77),.54,.88)
    g.glow(1.5+2*side,-1.6,.39,(.78,.95,.92))
    g.rod([(-4.4,-1.4),(-1.4,-1.2)],.67,'dark')
    g.dots([(-1.6,-1.1),(3.9,3.4)],.55)

def bottles(g, side):
    for j in (0,1):
        x = -8.6+j*3.55
        h = g.sub(x,-6.5,.045*(1-2*j))
        h.plate(rect(-.72,-8.8,.72,-6.2,.2),'brass',bev=.35)
        h.rod([(-1.2,-8.7),(1.2,-8.7)],.34,'steel')
        mat = F.RED if j==side else OXIDE
        h.plate([(-1.84,-5.6),(-1.24,-6.9),(.85,-7.1),(1.88,-5.8),(1.88,5.9),(1.36,6.7),(-1.4,6.7),(-1.84,5.9)],mat,bev=1.62,round=.6,puff=.72,seed=78+j,wear=1.1)
        h.line([(-1.6,-4.2),(0,-4),(1.6,-4.2)],(.8,.66,.36),.82,.85)
    for y in (-8.8,-2.8):
        g.rod([(-10.2,y),(-4,y+.3)],.46,'dark')
        g.dots([(-7,y)],.39)

def apron(g,side):
    g.plate([(-1.7,-10),(2.9,-10.6),(3.8,-2),(5.5,6),(1.7,7.6),(-3.2,5.8),(-2.2,0)],LEATHER,bev=1.1,puff=.8,round=.45,wear=1.2,seed=42+side)
    g.line([(-1.4,-10),(.1,-1),(-1,5.7)],(.69,.46,.26),.36,.55)
    g.rod([(-4,-2),(3.5,-2.4)],.72,'dark')
    g.dots([(-1,-9),(2.4,-9.7),(.7,-2.2)],.42,'brass')
    if side: g.plate(rect(.5,-.6,3.4,3.2,.2),LEATHER,bev=.5)

def cable(g,side):
    for j in range(4):
        a = g.sub(-1.6,-6.5,.44+side*.38+j*.034)
        pts = [((5.6-j*.61)*c(t),(9-j*.62)*s(t)) for t in np.linspace(0,TAU,30)]
        a.rod(pts,.56,'dark')
        a.line([(x+.18,y-.27) for x,y in pts],(.55,.54,.49),.27,.86)
    for j in range(3):
        g.rod([(-4.1,j-2.4),(-1,j-1.65),(3.5,j-2.5)],.52,F.STEEL)
    g.plate(rect(-3,-3,-1,.7,.3),LEATHER,bev=.5)
    g.rod([(-5,-12),(-3.8,-10.6)],.65,F.RED)

def hook(g):
    g.disc(0,.7,1.28,mat='steel',bev=.44)
    g.disc(0,.7,.55,mat='dark')
    g.rod([(0,1.5),(0,6.2)],.68,F.STEEL)
    for i in (-1,1):
        g.plate([(0,5.7),(i*2.3,5.1),(i*3.6,2.9),(i*3.75,5.3),(i*2.4,6.7),(0,7.2)],F.STEEL,bev=.64,wear=1.1)
    g.rod([(0,6.5),(.9,5.6),(1.1,3.3)],.46,'steel')

def torch(g):
    g.rod([(-1,.4),(3.7,.4)],.86,'brass')
    g.rod([(2,-.45),(5.7,-.45),(7,-1.6)],.48,'steel')
    g.rod([(5.8,-.5),(7.2,-1.8)],.71,'brass')
    g.glow(7.55,-2.13,1.08,(.22,.57,.85))
    g.glow(7.78,-2.32,.6,(.87,.97,1.))

NAMES = ('slag','weld','cable')
BODY = [Z.BODY,F.B_(tor=(3.6,3.9,4.8,3.8),leg=(2.7,2.2,1.5),arm=(1.9,1.56,1.24)),F.B_(tor=(3.3,3.6,4.3,3.6),arm=(1.75,1.51,1.16))]
V = [dict(top='#554139',bot='#38312f',hair=None,sl=1,skin=3),dict(top='#514c43',bot='#343337',hair=None,sl=1,skin=1),dict(top='#645544',bot='#363e43',hair='#292523',sl=0,skin=2)]

def pose(n,k):
    p = Z.pose(k)
    a = k*TAU/8
    if n and (k<16 or k>=32):
        p['lean'] *= .75
        if n==1:
            p['ar'][0] = (.7+.1*s(a),1.64+.09*c(a)) if k<32 else (1.17+.09*c(a),1.8+.2*s(a))
        else:
            p['ar'][0] = (.22+.3*c(a),1.23+.25*s(a)) if k<32 else (1.15,1.57)
    return p

def wear(g,n,side,chip):
    if not n:
        crust(g.sub(-.6,-7.5),41+side,4.7,4.4)
        if not chip:
            crust(g.sub(.5,-2.2),34+side,3.85,3)
            crust(g.sub(-3,-9.5),67+side,2.58,2.9)
    elif n==1: apron(g,side)
    else: cable(g,side)

def head(g,n,side):
    if n==0: crust(g.sub(-.85,-2.35),53+side,3.72,2.46)
    elif n==1: mask(g,side)
    else:
        g.rod([(-3.6,-2.2),(-1,-2.8),(2.9,-2.55)],.59,F.RED)
        g.dots([(-2.9,-2.35)],.48)

def draw(n,k,side=0,chip=0,K=SCALE,part=False):
    seed = 713+n*83+side*17
    d = Z.PC if part else 60
    size = round(d*K)
    cv = Canvas((-13,-13,13,13.5) if part else (-30,-48,30,12.4),size*Z.UP/d,3)
    if part:
        if k<10: Z.part(cv,V[n],BODY[n],seed,Z.PN[k])
        if k==0: head(G(cv,(0,1.3)),n,side)
        if k==10:
            g=G(cv,(0,5.75))
            if n==1: bottles(g,side)
            wear(g,n,side,chip)
        if k==3:
            g=G(cv,(0,-2.6))
            if n==0: crust(g.sub(0,-3),39,1.6,3)
            if n==1: torch(g.sub(0,0,1.2))
            if n==2: hook(g)
        if k in (4,5) and not n: crust(G(cv,(0,-5)),38+k,2.12,3.6)
    else:
        p=pose(n,k)
        hip,up,sid,neck,ha,o=F.fr(p)
        g=G(cv,hip,p['lean'])
        if n==1: bottles(g,side)
        Z.draw(cv,V[n],p,BODY[n],seed)
        wear(g,n,side,chip)
        head(G(cv,o,ha),n,side)
        a,e,h,b,j,f=F.limbs(p)
        if n==0:
            for v,w,r,sd in [(a,e,1.94,25),(e,h,1.44,32),(b,j,2.41,65),(j,f,1.86,42)]:
                if not chip or sd==25:
                    crust(G(cv,(v+w)/2,-math.atan2(*(w-v))),sd+side,r,np.linalg.norm(w-v)*.46)
        elif n==1:
            cv.strands([[g.P(-7,-15),g.P(-10,1),g.P(-1,5),h]],(.09,.075,.062),.69,.53,1)
            torch(G(cv,h, -.12 if k<32 else -.26+.15*s(k*1.57)))
        elif k<32: hook(G(cv,h,.18*s(k*TAU/8)))
    return Z.down(cv,size)

def job(q):
    n,kind,k=q
    side=int(kind=='right')
    # 反面另画磨损、焊缝和气瓶。运行时翻 UV，画这面时先换主光和高光方向。
    Canvas.light=other_light if side else OLD_LIGHT
    arms.HALF = A([-HALF[0],HALF[1],HALF[2]]) if side else HALF
    return q,F.tight(draw(n,k,side,kind=='chip',part=kind=='p'))

def assemble(items,width=2048):
    pos={}; x=y=row=0
    for key,(a,u,v) in sorted(items,key=lambda q:(-q[1][0].shape[0],q[0])):
        h,w=a.shape[:2]
        if x+w+3>width: y+=row+3; x=row=0
        pos[key]=[x,y,w,h,u,v]
        row=max(row,h); x+=w+3
    sheet=Image.new('RGBA',(width,y+row))
    for key,(a,u,v) in items: sheet.paste(Image.fromarray(a),tuple(pos[key][:2]))
    return sheet,pos

def lights(k):
    p=pose(1,k)
    *_,ha,o=F.fr(p)
    hand=F.limbs(p)[2]
    tip=G(None,hand,-.12 if k<32 else -.26+.15*s(k*1.57)).P(7.78,-2.32)
    window=G(None,o,ha).P(2.7,-1.6)
    return [round(-float(z),2) for pair in (tip,window) for z in pair]

def build():
    jobs=[(n,key,j) for n in range(3) for key in ('f','right','p','chip') if not n or key!='chip' for j in range(11 if key=='p' else 36)]
    with Pool(int(os.environ.get('NP',5))) as pool: frames=pool.map(job,jobs,2)
    cv=Canvas((-6,-2,6,10),3*Z.UP,3)
    hook(G(cv,(0,0)))
    frames.append(((2,'hook',0),F.tight(Z.down(cv,36))))
    sheet,pos=assemble(frames)
    meta={}
    for i,n in enumerate(NAMES):
        q=meta[n]=dict(i=14+i,n=round(60*SCALE),c=round(Z.PC*SCALE),cx=[-.65,4.4],pose=[Z.joints(pose(i,k)) for k in range(36)])
        if i==1: q['lights']=[lights(k) for k in range(36)]
        if i==2: q['hook']=pos[2,'hook',0]
        for key in ('f','right','p','chip'):
            if (i,key,0) in pos: q[key]=[pos[i,key,k] for k in range(11 if key=='p' else 36)]
    store(sheet,meta)

def store(sheet,meta):
    sheet.save(ART/'foe3.webp',quality=86,alpha_quality=80,method=6)
    from book import mill_book
    (ART/'foe3.json').write_text(json.dumps(dict(k=meta,book=mill_book()),separators=(',',':')),encoding='utf8')
    print(sheet.size,(ART/'foe3.webp').stat().st_size)

if __name__=='__main__': build()
