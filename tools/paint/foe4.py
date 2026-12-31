"""盐角港。藤壶长在同一侧肩臂，壳随关节转；渔网用球面经纬线勒在尸堆外面。"""
import os, math, json
from multiprocessing import Pool
import arms, boss2 as B, foe2 as F, zomb as Z
from foe3 import ART, SCALE, HALF, OLD_LIGHT, other_light, assemble
from zomb import Canvas, Image, np, A, s, c, TAU
from arms import G
SHELL=((.64,.61,.52),.22,9,(.82,.78,.68),1.22,0)
REEF=((.38,.404,.366),.28,8,(.62,.62,.56),1.12,0)
KELP=((.168,.236,.10),.26,9,(.42,.47,.33),1.,0)
BRINE=((.14,.32,.31),.41,13,(.52,.66,.65),.87,0)
MUD=((.205,.168,.126),.29,8,(.34,.32,.24),1.05,0)
TWINE=((.425,.312,.175),.16,9,(.63,.53,.34),1.16,0)
FLOAT=((.76,.29,.10),.28,10,(.87,.63,.33),.85,0)
V=[dict(top='#394f51',bot='#373e3b',hair=None,sl=0,skin=5),dict(top='#653c31',bot='#363d48',hair='#322c28',sl=0,skin=2)]
BODY=[F.B_(tor=(3.35,3.8,4.2,3.5),leg=(2.58,2.12,1.47),arm=(1.94,1.6,1.24),head=1.11),
      F.B_(tor=(3.52,3.83,4.5,3.62),arm=(1.94,1.6,1.21))]
def weed(g,phase,side):
    for j in range(4):
        x=-3.3+j*1.8
        pts=[(x,-10.7+abs(j-1.5)),(x-1,-8.9),(x+.17,-6),(x-.63,-3.4),(x+.72*s(phase+j),.9+1.6*c(j+side))]
        g.rod(pts,[.26,.59,.52,.39,.09],KELP,seed=22+j)
        g.line([(x+.21,y-.1) for x,y in pts[:-1]],(.52,.59,.32),.22,.74)
    for j in range(3):
        x=2.3-j*2.6
        y=2+(phase*1.1+j*2)%5
        g.rod([(x,y-.74),(x+.12,y)],[.09,.34],BRINE)
        g.line([(x,y-.47),(x+.08,y)],(.72,.9,.87),.25,.94)
def cluster(g,count,sd):
    for i in range(count):
        x,y,r=[(0,2.2,1.87),(-1.55,.47,1.88),(1.51,.54,1.64),(-.21,-1.23,1.73),(-2.2,-2.56,1.68),(1.87,-2.38,1.83),(-.16,-3.68,1.71)][i]
        q=g.sub(x,y,.54*s(2*i+sd))
        q.plate([(-r,.44),(-.85*r,-.52),(-.35*r,-r*1.27),(.36*r,-1.48*r),(.84*r,-.27),(.96*r,.59),(.21*r,1.25)],REEF if (i+sd)%3==0 else SHELL,bev=.7,puff=.61,wear=1.3,seed=sd+i)
        if i%3:
            q.disc(0,-.84*r,.68*r,.52*r,mat=SHELL,bev=.39)
            q.disc(0,-.83*r,.36*r,.245*r,mat='dark',bev=.18)
            for z in (-1,1): q.line([(.49*r*z,-.64*r),(.68*r*z,.3)],(.29,.26,.19),.28,.87)
        else:
            for z in (-1,0,1):
                q.line([(0,.9),(.56*z,-.63),(.87*z,-1.64)],(.85,.82,.74),.39,.83)
def wear(g,n,sd,damage,t,side):
    if not n:
        for y in (-8,-6,-4,-2):
            g.line([(-3.25,y-.68),(-1.7,y+.32),(1.6,y-.15),(3.2,y-.86)],(.31,.43,.405),.54,.58)
        weed(g,t,side)
        return
    g.plate([(-3.84,-11.9),(.33,-11.3),(2,-8.2),(-.22,-7),(.66,-3.6),(-2.9,-1.6),(-4.4,-5.4)],F.RED,bev=1.26,wear=1.64,rust=.35,seed=sd)
    for i in range(3): g.rod([(-3.8,-9+i*2),(-1.2,-8.3+i*2),(.66,-9+i*2)],.38,REEF)
    if damage<2:
        cluster(g.sub(-3.5,-9.2,-.45),7 if not damage else 4,sd)
        if not damage: cluster(g.sub(-1,-4.35,.15),5,sd+31)
        else: g.line([(-5.2,-10.7),(-3.2,-9.8),(-4,-8.5),(-2.2,-7.6)],(.11,.08,.07),.78,1)
def draw(n,k,side=0,damage=0,K=SCALE,part=False):
    if len(Z.SK)==5: Z.SK.append(Z.hx('#90aba0'))
    sd=469+n*53+side*23
    d=26 if part else 60
    size=round(d*K)
    cv=Canvas((-13,-13,13,13.5) if part else (-30,-48,30,12.4),size*Z.UP/d,3)
    if part:
        if k<10: Z.part(cv,V[n],BODY[n],sd,Z.PN[k])
        if k==10: wear(G(cv,(0,5.6)),n,sd,damage,0,side)
        if n and k in (2,3) and damage<2: cluster(G(cv,(0,-5)),(5 if k==2 else 3)-damage*2,sd+k)
        if not n and k in (5,9): G(cv,(0,-5)).rod([(0,-3),(0,0),(0,3.8)],[1.76,1.61,1.27],MUD)
    else:
        p=Z.pose(k)
        hip,up,sid,neck,ha,o=F.fr(p)
        a,e,h,b,j,f=F.limbs(p)
        Z.draw(cv,V[n],p,BODY[n],sd)
        g=G(cv,hip,p['lean'])
        wear(g,n,sd,damage,k*TAU/8,side)
        if n:
            if damage<2:
                cluster(G(cv,(a+e)*.5,-p['ar'][0][0]),6 if not damage else 3,sd+2)
                if not damage:
                    cluster(G(cv,(e+h)*.5,-p['ar'][0][1]),3,sd+3)
                    cluster(G(cv,o,ha).sub(-2.5,-1.4),2,sd+7)
        else:
            for l,(a1,a2) in enumerate(p['lg']):
                u=hip+sid*(.4 if l else -.4)+A([s(a1),c(a1)])*8.6
                v=G(cv,u,-a2,tone=.62 if l else 1)
                v.rod([(0,.2),(.24,2),(0,4),(-.17,7.82)],[1.4,1.82,1.56,1.28],MUD,seed=sd+l)
                v.line([(.95,1.5),(1.1,3.3),(.68,5.6)],(.43,.39,.28),.36,.63)
            q=G(cv,o,ha)
            q.rod([(-3,-1),(-2.74,-3.3),(-.1,-4.21),(2,-3.3)],.55,KELP)
            q.line([(-1,-3.41),(0,-3.52),(1.17,-3)],(.67,.78,.71),.42,.88)
            cv.strands([[a+(.45,-.7),e+(.26,-.47),h+(.28,-.78)]],(.54,.69,.65),.48,.24,.83)
    return Z.down(cv,size)
def job(q):
    n,key,k=q
    side=int(key.endswith('R') or key=='right')
    Canvas.light=other_light if side else OLD_LIGHT
    arms.HALF=A([-HALF[0],HALF[1],HALF[2]]) if side else HALF
    damage=1 if key.startswith('chip') else 2 if key.startswith('bare') else 0
    return q,F.tight(draw(n,k,side,damage,part=key=='p' or key.endswith('Parts')))

def net(L):
    S=3; box=(-56,-56)
    a=np.zeros((112*S,112*S,4),np.float32)
    B.mass(a,[([(30*c(t),30*s(t)) for t in np.linspace(0,TAU,45)],.22,1.23)],S,box,L,917,.48)
    cv=Canvas((*box,56,56),S*Z.UP,3); g=G(cv,(0,0))
    for sg in (-1,1):
        for j in range(-5,6):
            v=.255*j
            pts=[]
            for t in np.linspace(-1.48,1.48,23):
                x,y=31*c(v)*s(t),32*s(v)*(.88+.18*c(t))
                pts.append((x*.8-y*.6*sg,y*.8+x*.6*sg))
            g.rod(pts,1.02,'dark')
            g.rod(pts,.7,BRINE if sg>0 else KELP)
            g.line([(x+.22,y-.34) for x,y in pts],(.52,.64,.54),.28,.63)
    for j in range(3):
        pts=[(r*c(t+.14*j),r*s(t+.14*j)) for t in np.linspace(0,TAU,47) for r in [30.2+j*1.16+1.4*s(6*t)]]
        g.rod(pts,.93,TWINE)
    for j in range(10):
        t=j*TAU/10+.22
        q=g.sub(31*c(t),31*s(t),t)
        q.plate(arms.rect(-2.54,-4.2,2.54,4.2,1.84),SHELL if j%3==0 else FLOAT,bev=2,puff=.66,wear=.92,seed=68+j)
        q.rod([(-2.48,1.1),(2.48,1.1)],.51,TWINE)
    # 卡在网眼外的四肢，掌心和靴底露出绳圈。
    for i,t in enumerate((.33,1.73,2.72,4.04,5.48)):
        q=g.sub(26*c(t),26*s(t),t-math.pi/2)
        q.rod([(0,0),(-1,6),(1,14)],[2.34,1.8,1.54],F.OLIVE if i%2 else REEF)
        if i%2: q.rod([(1,13),(3,15),(6,14)],[2,2.32,1.8],'dark')
        else: Z.hand(cv,q.P(1,14),math.pi/2-t,1.33,Z.SK[2],.91,859+i)
    return (B.comp(a,cv)[:,::-1]*255+.5).astype(np.uint8)

def build():
    jobs=[(n,key,k) for n in (0,1) for key in (['f','right','p']+(['chip','bare','chipR','bareR'] if n else [])) for k in range(11 if key=='p' else 36)]
    jobs.extend((1,key,k) for key in ('chipParts','bareParts') for k in (2,3,10))
    with Pool(int(os.environ.get('NP',5))) as pool:
        L=pool.map(B.lib,[(a,b,n,B.D.COUNT[n]-1 if j<0 else j) for a,b,n,j in B.LQ])
        frames=pool.map(job,jobs,2)
    ball=net(L)
    frames.append(((2,'net',0),F.tight(ball)))
    sheet,pos=assemble(frames)
    meta={}
    for i,n in enumerate(('wet','barn')):
        q=meta[n]=dict(i=17+i,n=round(60*SCALE),c=round(26*SCALE),cx=[-.65,4.4],pose=[Z.joints(Z.pose(k)) for k in range(36)])
        for key in ('f','right','p','chip','bare','chipR','bareR'):
            if (i,key,0) in pos: q[key]=[pos[i,key,k] for k in range(11 if key=='p' else 36)]
        if i:
            for key in ('chipParts','bareParts'): q[key]=[pos[i,key,k] for k in (2,3,10)]
    sheet.save(ART/'foe4.webp',quality=86,alpha_quality=80,method=6)
    from book import port_book
    data=dict(k=meta,net=pos[2,'net',0],book=port_book(ball))
    (ART/'foe4.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
    print(sheet.size,(ART/'foe4.webp').stat().st_size)
if __name__=='__main__': build()
