"""主角的侧身直接走原画笔。转头按颧骨和口鼻的投影另铺毛，不混合两张脸。"""
import math
import numpy as np
import bigrat as b, arms, camp, combat
from brush import spline,tube,field
A=np.asarray

def face(c,who,q):
    s=b.CAST[who]; seed=s['seed']; h=s['head']; mz=s['muzzle']
    # 眼距随偏航投影，远眼略窄。鼻子朝向观众，须垫和嘴角有独立的高度。
    nose=16.2*q*mz
    E=[(-9.4+8.4*q,-4.15,1),(9.4+7.15*q,-4.65,.99-.42*q)]
    P=lambda x,y:A([x*h,y*h])
    B=lambda x,y,w,r,a=0:c.blob(*P(x,y),w*h,r*h,a)
    pts=[(-18,2),(-15,-7),(-9,-12.6),(0,-14.8),(10,-12.6),(15.8,-7.5),
         (18+3.6*q,-2),(18+5*q,5),(15+6*q,11.5),(9+7*q,15),(6*q,17.6),
         (-10+4*q,15.4),(-16+2*q,10)]
    m=c.mask(spline([P(*v) for v in pts],12,True))
    z=c.dome(m)*.78+3.8*B(nose,4,7,9)+1.9*B(nose,10,7,4)
    alb=np.ones_like(c.rgb)*A(s['coat'])
    def tint(col,k):
        nonlocal alb
        f=np.clip(k,0,1)[...,None]
        alb=alb*(1-f)+A(col)*f
    for j in [-1,1]:
        z+=2.8*B(nose+j*4,6,4.8,4.5)+1.7*B(j*11+q*2,7,6,7)
    for x,y,k in E:
        z-=1.55*B(x,y,4*k,3.8)
        z+=1.3*B(x,y-4,5,2.5)
    if who=='dd':
        tint((.93,.82,.76),B(nose,3,6,5)*.4)
        for x,y,w,r,a,f in ((10.4,-11.2,.8,2.1,1.15,.95),(5.2,-12.6,.9,1.7,1.35,.85),(1.4,-12.2,1,1.4,.9,.7),(-3.4,-11.2,1.5,1.2,.3,.75),(13.6,-9.2,.8,1.3,1,.6)):
            tint((.40,.405,.43),B((x-5)*.86+3*q,y,w,r,a)*f)
    else:
        generic=who=='x'
        tint(b.ZONE['back'] if generic else (.545,.44,.36),.75*B(0,-12,17,7))
        tint(b.ZONE['muz'] if generic else (.8,.7,.6),.85*B(nose,6,10,7))
        if not generic:
            for x,y,k in E:tint((.86,.78,.68),B(x,y-5,2.9*k,1.25,.3 if x<3 else -.3))
            tint((.87,.75,.66),B(nose,3,5,5)*.6)
    n=c.normal(z,.42); L=c.light(n)
    for x,y,k in E:L*=1-.3*B(x,y,k*5,4)[...,None]
    lit=(alb*c.lum(L)).astype(np.float32)
    c.under(m,-.5,3,2,.5);c.over(lit*.88,m)
    fl=b.splay(field(c,[(*P(x,y),math.atan2(y-3,(x-nose)*1.25)) for x in range(-18,25,5) for y in range(-14,19,5)]),n,.3)
    d=np.hypot(c.X-nose*h,c.Y-4*h)
    ln=np.clip(.72+.135*d,.7,4.3)
    for count,w,al,sd,gain in [(4800,.26,.5,30,.95),(21500,.105,.7,31,1.045)]:
        c.fur(m,lit*gain,fl,ln,d,count,w,.15,1.8,al=al,seed=seed+sd,vary=.08,amp=.2)
    for x,y,k in E:
        b.eye(c,lambda u,v:P(x+(u-9.2)*k*.93,y+v+4.6),h,0,dict(eye=1),who)
    N=lambda x,y:P(nose+x,y+3.9-.6*q)
    b.skin(c,[spline([N(*v) for v in [(-3,-1),(-2.1,-2),(2.1,-2),(3,-1),(2,1.2),(0,2.6),(-2,1.2)]],10,True)],1.1,.02,A([.82,.575,.545]))
    line=(.34,.18,.17)
    for j in [-1,1]:
        c.strands([[N(2.55*j,-.4),N(1.6*j,-.1),N(1.1*j,1.)]],line,.5,.15,.94)
        c.strands([[N(0,2),N(0,5),N(j*2,6),N(j*5,5.4)]],line,.31,.1,.85)
        whisk=[]
        for i,(x,y,a) in enumerate([(3,1,-.31),(5,2,-.16),(4,3,.18),(6,3,.03),(5,4,.33),(7,1,-.47)]):
            c.over(c.ones()*A(line,np.float32),c.blob(*N(j*x,y),.31,.28)*.57)
            w=(24-i*.49)*(1-.43*q*j)
            whisk.append([N(j*x,y),N(j*(x+w*.5),y+w*.5*a-1),N(j*(x+w),y+w*a+1)])
        c.strands(whisk,(.98,.965,.94),.145,.04,.85)

def front_body(c,v,who,q):
    # 以原画背腹的周向位置取色。斜侧仍用各自的花纹，正中露出腹面。
    s=b.CAST[who]; heights=np.r_[0,np.cumsum(s['seg'])]
    radii=(A(s['rf'])+s['rb'])*.5*(.91+.06*q)
    center=lambda u:q*u*.105
    a=[(center(z)+j*r,-z) for j in [-1,1] for z,r in list(zip(heights,radii))[::(-j)]]
    poly=spline(a[:6]+[(center(heights[-1]),-heights[-1]-7)]+a[6:]+[(0,6)],12,True)
    x=c.X;y=c.Y
    u=np.clip((x-center(-y))/np.interp(-y,heights,radii),-1,1)
    phi=np.arcsin(u)+math.pi*.5-.86*q
    bdy=np.clip(np.sin(phi),-1,1)
    arr=v['alb']; sp=v['sp']
    def project(i):
        return np.interp(-y,heights,sp[:,i])+bdy*np.interp(-y,heights,s['rf'])*(1 if i==0 else .23)
    ix=np.clip(np.rint((project(0)+110)*c.S).astype(int),0,arr.shape[1]-1)
    iy=np.clip(np.rint((project(1)+144)*c.S).astype(int),0,arr.shape[0]-1)
    b.furpart(c,poly,arr[iy,ix],lambda L:L*(1-.32*c.blob(center(65),-63,19,9)[...,None]),
              [(j*14,-h,math.pi/2-j*.25) for j in [-1,0,1] for h in [8,32,60]],3.6,26000,s['seed'])

def hats(c,q,save):
    name='q_' if q else 'front_'
    for era in [1,2,3]:
        arms.helmet(c,lambda p:A(p)*1.08+A([1.6*q,0]),.045*q,1.08,era,False)
        save(c,name+'hat'+str(era),group='views')
    g=arms.G(c,(0,-10),0,1.29)
    g.plate([(-13,-2),(-19,-9),(-17,-14),(0,-16.4),(17,-14),(19,-9),(13,-2)],camp.COAT,round=3,puff=.6)
    g.line([(-18,-10),(0,-11.5),(18,-10)],(.42,.13,.1),.8,.86)
    g.plate([(-14,1),(-14,-5),(0,-6.6),(14,-5),(14,1),(0,-.2)],((.42,.13,.095),.05,5,(.55,.25,.2),.3,2),round=1)
    k=7*q
    g.plate([(k-14,-1),(k,-2.6),(k+14,-1),(k+13,1),(k,2.4),(k-13,1)],'dark',round=1,bev=.9)
    g.rod([(k-10,-1.2),(k,-2.5),(k+10,-1.2)],.67,'brass')
    g.disc(k,-8,3,3.4,'brass')
    g.dots([(k,-7.2),(k-1.2,-9),(k+1.2,-9),(k,-9.9)],.73,'dark')
    save(c,name+'hatofficer',group='views')
    g=arms.G(c,(0,0))
    for j in [-1,1]:
        g.rod([(j*21,-18),(j*12,-15),(0,-14)],1.68,'web')
        g.rod([(j*14+q*4,-60),(j*12+q*2,-40),(j*10,-16)],1.6,'walnut')
        for i in range(5):g.rod([(j*(11-i*.5)+q*2,-50+i*6),(j*(15-i*.5)+q*2,-50+i*6)],.74,'brass')
    save(c,name+'strap',group='views')
    # 转向观者时只露后摆外褶，里衬藏在袖后。
    camp.cloth_on(c,[(-16,-59),(17,-60),(26,3),(15,6),(0,-2),(-20,5)],tuple(.68*v for v in camp.OLIVE_),33)
    save(c,name+'back',group='views')
    for j in [-1,1]:
        x=5*q
        p=lambda a,y:(x+j*a,y)
        camp.cloth_on(c,[p(8,-62),p(19,-61),p(25,-46),p(29,4),p(17,6),p(14,-34)],camp.OLIVE_,16+j,.7,.8,1.5)
        camp.cloth_on(c,[p(5,-62),p(16,-66),p(23,-56),p(17,-52),p(10,-57)],(.33,.315,.22),24+j)
        g.rod([p(12,-58),p(20,-54)],2,'walnut')
        g.dots([p(13,-57),p(16,-56),p(19,-55)],1,'brass')
    save(c,name+'coat',group='views')

def views(canvas,save,data):
    for who in ('x','dd','ny'):
        s=b.CAST[who];hs=s['head'];sd=s['seed'];ch=8 if who=='x' else 3
        data['profiles'][who]=dict(seg=s['seg'],rf=s['rf'],head=hs,muzzle=s['muzzle'])
        prefix='' if who=='x' else who+'_'
        for left in ([False,True] if ch==3 else [False]):
            side=who+('L' if left else '')+'_' if ch==3 else ''
            c=canvas(channels=ch)
            c.split_rig=lambda n:save(c,side+n,group='views') if ch==3 and n=='body' else (c.a.fill(0),c.rgb.fill(0))
            v=b.paint(c,who,dict(combat.rifle('gew98',0),hr=0,hat=1),left)
            if ch==3:
                b.STRAP[:]=[v['lit'],v['fl']]
                (b.belt if who=='dd' else b.satchel)(c,v['at'],v['mb'],sd)
                if not left:
                    c.a[c.a<.025]=0
                    save(c,prefix+'strap',group='views')
            for q in ([1] if left else [0,1]):
                c=canvas((-46,-92,46,20),ch)
                front_body(c,v,who,q)
                mask=c.a.copy()
                save(c,side+('q_' if q else 'front_')+'body',group='views')
                if ch==3 and not left:
                    g=arms.G(c,(0,0))
                    if who=='dd':
                        pts=[(x,-21-.009*x*x) for x in range(-21,22,3)]
                        g.rod(pts,2.9,'walnut')
                        for x,y in pts:
                            g.rod([(x,y-4.1),(x,y+3.5)],1.1,'brass')
                            g.rod([(x,y-6.2),(x,y-4)],.53,'brass')
                            g.line([(x-1,y),(x+1,y)],(.27,.165,.10),1.6,.97)
                    else:
                        x=-17-q
                        g.rod([(x+11,-62),(x+5,-43),(x,-21)],2.1,'web')
                        g.plate([(x-7,-28),(x+8,-28),(x+8,-10),(x-7,-10)],'web',round=1.5,puff=.38)
                        g.plate([(x-7,-28),(x+8,-28),(x+8,-21),(x,-19),(x-7,-20)],'web',round=.9,puff=.3)
                        g.rod([(x,-22),(x,-17)],1.35,'walnut')
                    save(c,prefix+('q_' if q else 'front_')+'strap',group='views')
        for q in [0,1]:
            c=canvas((-52,-84,53,35),ch)
            face(c,who,q)
            save(c,prefix+('q_' if q else 'front_')+'head',group='views')
            if who=='x':hats(c,q,save)
        c=canvas((-25,-28,56,53),ch)
        for far in [False,True]:
            for leg in [False,True]:
                if who=='x' and (far or leg):continue
                k=(.94 if leg else .95) if far else 1
                line=[(0,0,15.8),(0,9,12.8),(0,18.5,8.4),(0,28,5.6),(0,37,3.9)] if leg else [(0,0,7.2),(8,0,6.8),(16.5,0,5.4),(24,0,4.4),(31,0,3.2)]
                alb=np.ones_like(c.rgb)*A(s['coat'])
                if not leg:
                    w=np.clip((c.X-(19.5 if who=='ny' else 24)+c.noise(1.2,3)*1.4)/4+.5,0,1)[...,None]
                    alb=alb*(1-w)+A(b.ZONE['belly'] if who=='x' else b.WHITE)*w
                elif who=='ny':
                    # 外胯延续背毛，内侧和远腿才是白肚皮。
                    if far:alb[:]=b.WHITE*.97
                    else:
                        edge=c.X+.18*c.Y+c.noise(1.4,3)*1.2
                        w=np.clip((edge-5)/7,0,1)[...,None]
                        alb=alb*(.82+.18*w)*(1-w)+b.WHITE*w
                b.furpart(c,tube([(x,y,r*k) for x,y,r in line]),alb,lambda L:L*(.7 if far else 1),[(x,y,math.pi/2 if leg else 0) for x,y,_ in line],3 if leg else 2.6,5200,sd+8,order=-c.Y if leg else -c.X)
                u=np.clip((c.Y+5)/19,0,1)
                save(c,('y_' if who=='x' else prefix)+('leg' if leg else 'arm')+('F' if far else ''),1 if far or not leg else u*u*(3-2*u),'views')
        if ch==8:
            line=[(-5,0,8.4),(-1,1,8.8),(3,2,7.6)]
            b.furpart(c,tube(line),np.ones_like(c.rgb)*A(s['coat']),lambda L:L*.82,[(x,y,1.72) for x,y,_ in line],2.35,3900,32)
            save(c,'y_shoulder',group='views')
            continue
        c=canvas(channels=3)
        hm=lambda p:A(data['bind']['hd'])+A(p)*hs
        ear,eye,hat=b.ear,b.eye,arms.helmet
        b.ear=b.eye=arms.helmet=lambda *a:None
        try:b.head(c,who,s,dict(b.REST,hat=1),hm,0,hs,None,sd,False)
        finally:b.ear,b.eye,arms.helmet=ear,eye,hat
        save(c,prefix+'head',group='views')
        for far in (False,True):
            ear(c,hm,0,(5.4,-14.6) if far else (-5.4,-8.6),16 if far else -28,(.84 if far else .95)*hs,.72 if far else 1,who)
            save(c,prefix+('earF' if far else 'ear'),group='views')
        for o in (1,0):
            eye(c,lambda x,y:hm((x,y)),hs,0,dict(eye=o),who)
            save(c,prefix+('eye' if o else 'lid'),group='views')
        line=[(-8.5,0,2.45),(-6.2,-.1,2.94),(-4.1,-.2,2.15),(-3.35,0,1.45)]
        b.furpart(c,tube(line),np.ones_like(c.rgb)*b.WHITE,lambda L:.76*L+.16,[(x,y,0) for x,y,_ in line],1.82,1260,42,order=-c.X)
        save(c,prefix+'cuff',group='views')
