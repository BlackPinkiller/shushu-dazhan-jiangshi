"""冲锋枪、投掷、喷火器和重机枪。活动件用各自的安装点起笔，方便骨架分层。"""
from arms4 import *
import arms, arms2, arms3, arms4

def take(c):
    return dict(smg=dict(
        vector=('vector','rifle',3,dict(q=1.35,sup=16,sy=5,grip=(0,5))),
        saiga12=('saiga12','rifle',3,dict(q=1.21,sup=21,sy=2,grip=(0,5))),
        mp7=('mp7','rifle',3,dict(q=1.39,sup=12.6,sy=6,grip=(0,5))),
        sten=('sten','rifle',2,dict(q=1.22,sup=18,sy=-.2,grip=(-1,3))),
        uzi=('uzi','rifle',2,dict(q=1.34,sup=11,sy=1.8,grip=(0,5))),
        i37=('i37','rifle',2,dict(q=1.18,sup=22,sy=3,grip=(-5,3))),
        pps43=('pps43','rifle',2,dict(q=1.22,sup=18,sy=1,grip=(0,5))),
        mac10=('mac10','rifle',2,dict(q=1.42,sup=9,sy=5,grip=(0,4.8))),
        spas12=('spas12','rifle',3,dict(q=1.18,sup=25,sy=3,grip=(0,5))),
    ),hmg=dict(
        hotch14=('hotch14','hmg',1,dict(h=-31,pod=pod_hotch14)),
        t92hmg=('t92hmg','hmg',1,dict(h=-31,pod=pod_t92hmg)),
        sg43=('sg43','hmg',2,dict(h=-31,pod=pod_sg43)),
        nsv=('nsv','hmg',2,dict(h=-33,pod=pod_nsv)),
        kord=('kord','hmg',3,dict(h=-35,pod=pod_kord)),
        m3m=('m3m','hmg',3,dict(h=-34,pod=pod_m3m)),
        mk47=('mk47','hmg',3,dict(h=-31,pod=pod_mk47)),
    ),fire=dict(
        wex=('wex','fire',1,{}),
        roks3=('roks3','fire',2,{}),
        mro=('mro','tube',3,dict(q=1.12,sup=15,sy=-2,box='tubes')),
        rpom=('rpom','tube',3,dict(q=1.1,sup=19,sy=4,box='tubes')),
    ),gren=dict(
        rpg29=('rpg29','tube',3,dict(q=1.01,sup=14,sy=4,box='rockets')),
        pf98=('pf98','tube',3,dict(q=1.04,sup=19,sy=5,box='rounds84')),
        molotov=('molotov','stick',1,{}),
        m67=('m67','stick',2,{}),
        bazooka=('bazooka','tube',2,dict(q=1.1,sup=17,sy=-3.3,box='rockets')),
        m20sb=('m20sb','tube',2,dict(q=1.1,sup=20,sy=4,box='rockets')),
        law=('law','tube',2,dict(q=1.11,sup=18,sy=-2,box='tubes')),
        smaw=('smaw','tube',3,dict(q=1.06,sup=21,sy=5,box='rounds84')),
        gm94=('gm94','lob',3,dict(q=1.3,sup=19,sy=3,box='crate3')),
        xm25=('xm25','lob',3,dict(q=1.3,sup=17,sy=6,box='crate3')),
        t89gd=('t89gd','lob',1,dict(q=1.26,sup=25,sy=0,box='crate3')),
    ))
ICON = {}

def panel(g,x,y,u,v,mat='blue',seed=0,b=.6):
    g.plate(rect(x,y,u,v),mat,bev=b,round=min(b,.65),wear=1.23,seed=seed)

def vent(g,x,y,w=2,h=1):
    g.slot(soft(A(rect(x-w/2,y-h/2,x+w/2,y+h/2)),h*.5))
    line2(g,x-w*.32,x+w*.32,y+h*.55,(.49,.5,.51),.26,.56)

def stud(g,x,y,r=.84):
    g.disc(x,y,r,mat='steel',bev=.34); g.line([(x-r*.54,y+r*.42),(x+r*.54,y-r*.42)],(.07,.08,.09),.28,.95)

def tab(g,x,y,k=1):
    h=g.sub(x,y)
    h.rod([(-1*k,1.1*k),(0,0)],.65*k,'steel'); h.disc(0,0,1.08*k,mat='blue',bev=.52,wear=1.6)
    h.disc(0,0,.42*k,mat='steel',bev=.2)

def blockbolt(g,x,y,w=4):
    h=g.sub(x,y); h.cyl(-w,0,.85,y=0,mat='steel',wear=.68)
    panel(h,-w,-1,-w+.84,1,'blue',9,.26); line2(h,-w+.8,-.4,.3)

def bow(g,x,y,w=5,mat='blue'):
    g.rod([(x,y),(x+.5,y+2.9),(x+w-.7,y+3),(x+w,y+2.1),(x+w,y-.3)],.48,mat)
    g.rod([(x+1.8,y-.4),(x+1.4,y+1),(x+2,y+1.9)],.39,'steel')

def ring6(g,x,y,r,mat='steel',w=.42):
    for a in (0,math.pi):
        g.rod([(x+r*math.cos(q),y+r*math.sin(q)) for q in np.linspace(a,a+3.17,13)],w,mat,under=.18)

def hood(g,x,y,k=1):
    post(g,x,y-2.2*k,y,.45*k)
    g.rod([(x-1.4*k,y),(x-1.55*k,y-2.4*k),(x-.6*k,y-3.3*k),(x+.85*k,y-3.3*k),(x+1.4*k,y-2.5*k),(x+1.4*k,y)],.44*k,'blue')

@gun
def sten(g):
    g.cyl(-27,-10,1.26,y=-2.5,mat='blue',rust=.13)
    g.rod([(-26,-4),(-27.4,-2.2),(-27,4.6),(-25.7,7.1),(-24.6,7)],.94,'steel')
    g.rod([(-25.6,6),(-25.3,-2.4)],.55); g.cyl(-12,-8,2.7,y=-2.5,mat='steel')
    g.plate([(-8,-1),(6,-1),(5.3,2.3),(-3,2.8),(-4,4.7),(-6,4.4)],'blue',bev=.9,round=.6,rust=.18,seed=601)
    g.rod([(-4,2),(-3,5.8),(1,6.2),(2,1)],.74); bow(g,1,1,4.4)
    g.cyl(-9.6,25,2.55,y=-2.65,mat='blue',wear=1.47,seed=602)
    g.cyl(23,33,1.13,y=-2.65,mat='blue'); g.cyl(32.4,33.3,1.22,y=-2.65,mat='steel')
    g.cyl(15.6,25.6,2.8,2.5,y=-2.65,mat='blue',wear=1.5,rust=.1)
    for x in (15.2,16.5,25):g.cyl(x,x+.68,2.96 if x<20 else 2.64,y=-2.65,mat='steel')
    for i in range(4):
        for y in (-3.6,-1.7):vent(g,18.3+1.76*i,y,1.17,1.12)
    post(g,23,-7.5,-5.1,.48); ring6(g,-6,-6.1,1.17,'blue',.57)
    vent(g,1.6,-2.9,13.3,1.9); blockbolt(g,8,-2.9,4.8); tab(g,3,-2.2)
    g.dots([(-5,1),(-1,1),(4,.7)],.58); panel(g,8.1,-5.7,15.1,.8,'blue',603)
    stud(g,8.66,-4.6,.64)
    # 左插匣沿景深投影，底板露出端面。
    h=g.sub(11.6,-2.5)
    h.plate([(-2.5,-1.9),(2.7,-2),(2.7,1),(-6.6,6.6),(-12.3,6.5),(-12.5,4.1)],'blue',bev=.8,round=.42,seed=604,wear=1.6)
    for x in (-2.3,-.7,1.2):h.line([(x,-1.1),(x-9.4,4.8)],(.46,.47,.48),.42,.72)
    panel(h,-12.8,4,-6.4,6.9,'steel',605,.46); vent(h,-9.6,5.6,4.4,1.45)

@gun
def uzi(g):
    g.rod([(-23.3,-2.1),(-16.3,.3),(-8.6,-1.9)],1.18,'blue')
    g.rod([(-23.3,-.1),(-16,2),(-8.3,-.3)],.78,'steel')
    butt(g,-23,-4,6,'blue',1.5); panel(g,-24,-4,-21.6,1,'blue'); stud(g,-16.1,1,1.15)
    g.cyl(12.5,23.6,1.25,y=-3.5,mat='blue'); g.cyl(15,18.4,2.4,y=-3.5,mat='blue')
    for x in np.arange(15.3,18.3,.7):g.cyl(x,x+.32,2.48,y=-3.5,mat='steel',under=.13)
    panel(g,-10,-6.9,15.5,.2,'blue',606,1.12); panel(g,-8,-7.7,13,-6.4,'steel')
    hood(g,-8,-6.8,.86); hood(g,14,-6.6,.91); vent(g,2.9,-4.5,8.7,2.55)
    blockbolt(g,7,-4.5,5.4); h=g.sub(2,-8.4)
    h.cyl(-1.3,1.3,.8,mat='steel'); panel(h,-1.72,-1.26,1.72,-.5,'dark')
    for y in (-4.6,-2.2):g.rod([(-8.3,y),(-3,y)],.53,'blue',under=.25)
    panel(g,6.8,-2.5,15.5,2.6,'poly',607,1.3)
    for x in np.arange(7.9,15,1.19):g.rod([(x,-1.4),(x-.3,1.7)],.36,'poly',under=.33)
    bow(g,2.3,.6,4.7); panel(g,-4,-.9,4,2.1,'blue'); stud(g,-2.8,.5)
    g.plate([(-2.7,1),(3.5,1),(2.6,9.5),(-3.4,9.5)],'poly',round=.72,bev=1.1,puff=.19)
    for y in range(3,9):line2(g,-1.9,1.7,y,(.065,.068,.07),.35,.85)
    g.rod([(-3,2.7),(-3.54,7.6)],.49,'steel'); stud(g,0,5,.66); panel(g,-4.1,8,-2.4,9.3)
    h=g.sub(-.35,9.1); panel(h,-2.17,0,2.24,7.8,'blue',608)
    for x in (-1,1):h.line([(x,.4),(x,7.6)],(.47,.48,.5),.32,.62)
    panel(h,-2.48,7.3,2.52,8.3,'steel')
    for y in (1,3,5,7):vent(h,0,y,.55,.54)

@gun
def i37(g):
    g.plate([(-24,-1.7),(-17,-2.5),(-9,-1.9),(-4.3,-3.6),(1,-2.3),(.5,1.6),(-3.3,3),(-4.7,5.5),(-7.6,4.9),(-8.9,3.3),(-23.7,8.4)],'walnut',bev=1.8,puff=.24,round=1,wear=1.3,seed=609)
    butt(g,-23.5,-1.8,8.4,'rubber',1.6); line2(g,-21,-11,-.8,(.71,.47,.28),.42)
    g.line([(-23,6.7),(-14,3),(-8,2)],(.23,.1,.045),.56,.56)
    for x in range(-8,-3):g.line([(x,0),(x+1.6,3)],(.13,.06,.02),.4,.65)
    bow(g,-3,1.7,6); g.cyl(9,47,1.57,1.22,y=-3.5,mat='blue',seed=610)
    g.cyl(11,36,1.46,y=.1,mat='blue'); g.cyl(34.7,36.7,1.76,y=.1,mat='steel')
    panel(g,32.8,-4.85,34.3,1.76); g.ball(45.9,-5.1,.56,mat='brass')
    g.plate([(-4,-2.4),(-1,-5.7),(12,-5.7),(14,-4.6),(14,1),(12,1.92),(-1.8,1.9)],'blue',bev=1.17,round=.8,seed=611,wear=1.4)
    line2(g,-1,12,-4.5); line2(g,1,11,-.5); g.dots([(-1,-1),(2,.2),(12,-3)],.5)
    # 机匣侧面封闭，装填和退壳共用底口。
    vent(g,7,1.6,8.4,1.4); g.rod([(4,2.3),(10.6,2.3)],.45,'steel')
    h=g.sub(22,1); h.cyl(-8,7,2.85,2.67,mat='walnut',seed=612,wear=1.32)
    for x in np.arange(-7.1,6.9,1.1):h.cyl(x,x+.51,2.88-.013*(x+7),mat=BEECH,under=.38,seed=62)
    for x in (-8,6.9):h.cyl(x,x+.7,2.45,mat='blue')

@gun
def pps43(g):
    g.rod([(-23,-3.7),(-4,-3.7)],.96); g.rod([(-23,2.4),(-5,-1)],.79,'steel')
    g.plate([(-25,-4.3),(-22,-4.5),(-21,3.2),(-23.5,6),(-25,5)],'blue',round=.9,bev=.73,wear=1.57)
    g.plate([(13,-5.8),(34,-5.6),(34,0),(13,1)],'blue',round=.82,bev=1.24,wear=1.56,seed=613,rust=.12)
    for j in range(2):
        for i in range(6):vent(g,17.2+i*2.85+j*.8,-4.1+j*2.43,1.99,1.45)
    hood(g,32.1,-5.4,.88); g.cyl(33,36,1.28,y=-2.85,mat='steel')
    for y in (-5.2,-.37):panel(g,33.6,y-.53,37.45,y+.54)
    panel(g,36.6,-5.8,38,-.05); vent(g,37.26,-2.8,.7,2.55)
    g.plate([(-6,-5.85),(15,-5.96),(16,-4.2),(15,1.7),(5,1.98),(-5,1)],'blue',bev=1.28,round=.95,seed=614,wear=1.55)
    line2(g,-4,15,-.5); panel(g,-1,-7.7,3,-5.6); stud(g,-4.1,-2.6,1.47)
    vent(g,6,-3.3,11.5,1.75); blockbolt(g,11.4,-3.3); tab(g,8.8,-2.8)
    grip(g,WOOD,y=.9,h=9.1); stud(g,-.6,5); bow(g,2,1.6,5)
    panel(g,8.6,.2,15.1,3.7,'blue',615); g.rod([(8.4,1.2),(7.9,4)],.71,'steel')
    h=g.sub(11.8,3.3)
    h.plate([(-2.72,0),(2.72,0),(3.1,5),(4.2,9),(6.8,14),(2.2,16),(-.32,11),(-2.04,5.3)],'blue',bev=.87,round=.54,wear=1.55,seed=616)
    for x in (-1.46,-.1,1.29):h.rod([(x,.9),(x+.5,5.4),(x+2,10.4),(x+4,14.1)],.32,'steel',tone=.78,under=.15)
    h.rod([(2.1,15.8),(6.67,13.8)],.63)

@gun
def mac10(g):
    g.rod([(-21.7,-2),(-19.4,-3),(-6,-3)],.69,'steel')
    g.rod([(-21.7,4.6),(-19.1,.1),(-6,.1)],.63,'steel')
    g.rod([(-21.5,-3.1),(-22.7,-2.7),(-22.5,5.8),(-20.8,6.1)],.72)
    g.cyl(8,13.8,1.4,y=-3,mat='blue')
    for x in np.arange(11.6,13.8,.53):g.cyl(x,x+.21,1.55,y=-3,mat='steel',under=.1)
    panel(g,-7,-6.4,10.3,.5,'blue',617,1.06); panel(g,-6,-1.23,9,1.8,'dark',618)
    line2(g,-5.6,9,-5.6); hood(g,-5.68,-6.36,.69); post(g,9,-8.5,-6.1,.4)
    vent(g,2.2,-3.5,6.7,2.5); blockbolt(g,5.19,-3.5,3.8)
    h=g.sub(2.2,-7.3); h.cyl(-1.34,1.36,1,mat='blue'); vent(h,0,-.34,1.05,.54)
    bow(g,2.6,1.4,4); stud(g,-4,.18); stud(g,7.7,.2)
    panel(g,-2.9,1,2.74,8.8,'poly',619,.88); panel(g,-3.65,1.9,-2.44,7.32,'blue')
    h=g.sub(0,8.46); panel(h,-2.4,0,2.45,9,'blue',620,.8)
    for x in (-1.12,1.1):h.rod([(x,.6),(x,8.1)],.31,'steel',tone=.8)
    panel(h,-2.6,8.4,2.7,9.46,'dark')
    ring6(g,9.12,1.48,1.26)
    g.rod([(8.6,2.6),(8.8,7.3),(7.2,11.7),(6.6,9),(7.3,5.8),(8.2,3.2)],.74,'web')
    g.rod([(9.4,2.6),(9.2,6.6),(7.2,11.7)],.72,'canvas'); stud(g,8.9,4,.52)

@gun
def spas12(g):
    g.plate([(-23,-5),(-4,-4.7),(-4,-.8),(-11,.8),(-22,2)],'blue',bev=.86,round=.63,seed=621)
    for x in (-20,-16.8,-13.6,-10.4,-7.2):vent(g,x,-2.1,1.94,2.22)
    butt(g,-22.8,-5.1,6.7,'rubber',1.88)
    g.rod([(-23,5.1),(-23.9,9),(-21,11),(-16,9.8),(-14.4,7.4)],.89,'blue')
    stud(g,-22.9,4.7,1.44); g.cyl(12,47.6,1.7,y=-3.42); g.cyl(16,45,1.65,y=.7)
    panel(g,40,-5.7,42.2,2.82); g.cyl(43,45.7,1.9,y=.7,mat='steel')
    g.cyl(45.3,49.8,1.91,y=-3.42); hood(g,41,-5.6,.88)
    g.plate([(13,-7),(37.6,-6.6),(39,-4.58),(38,.43),(13,1)],'blue',round=.7,bev=1.14,wear=1.42,seed=622)
    for j in range(2):
        for x in range(16,38,3):vent(g,x+.35*j,-5.4+2.43*j,1.99,1.4)
    panel(g,-5,-6.75,15,1.94,'blue',623,1.1); g.disc(-3,-2.7,3.04,mat='blue',bev=.84); stud(g,-3,-2.7,1.41)
    panel(g,-2,-9.2,2.9,-6.7); stud(g,.3,-7.86,.76); g.rod([(2,-7),(6,-7.3)],.43); vent(g,8,-4,10.4,2.67)
    grip(g,'poly',y=1,h=9.2); bow(g,2,1.7,5.7); g.dots([(1.3,-.12),(4,.46),(13,-.2)],.57)
    g.rod([(6.3,2.5),(12.4,2.5)],.7,'steel')
    h=g.sub(25,1); h.plate([(-9,-2.7),(8.4,-2.34),(10,-.56),(10,2.9),(-6,3.7),(-9,1.5)],'poly',round=.94,bev=1,seed=624)
    for x in np.arange(-6,9,1.49):h.rod([(x,-1.7),(x+.5,2.32)],.52,'poly',wear=1.27)
    panel(h,5,-1.7,7.7,.73,'steel'); h.cyl(-19.4,-12,1.1,y=-5,mat='steel')

@gun
def vector(g):
    g.plate([(-21.6,-7.6),(-4,-7.4),(-3.7,-4.4),(-18,-4.4),(-19.6,4.2),(-22,5)],'poly',round=.96,bev=1.2,seed=625)
    g.rod([(-20,3),(-6,-5)],.99,'poly'); butt(g,-21.8,-7.3,5.7,'rubber',1.94)
    panel(g,-5.2,-8.3,-2.7,-1.4,'blue'); stud(g,-4,-6)
    g.plate([(-3.6,-8.4),(17.6,-8.4),(19,-6),(19,.1),(13.6,2.1),(11,1),(-2,0)],RAL,bev=1.1,round=.81,seed=626)
    panel(g,-3.6,-8.55,18.4,-7.6); rail(g,-3.5,17.4,-8.28); hood(g,-1.6,-9,.74); hood(g,16.8,-9,.74)
    g.cyl(16.8,23.7,1.25,y=.51); g.cyl(21.2,25,1.77,y=.51,mat='dark')
    g.slots(22,24.2,3,.4,.4,2.26,.25); g.cyl(15.5,20.5,1.31,y=-4.5)
    g.plate([(-2.5,-.95),(6,-1.3),(8,1.7),(6.4,4.3),(3.2,4.7),(.3,10.7),(-4,9.8),(-1.3,3)],'poly',round=.9,bev=.85,seed=627)
    vent(g,4.36,1.9,4,3); g.rod([(4,.3),(3.8,1.8),(4.34,2.5)],.36,'steel')
    g.plate([(6,-1.9),(18.4,-2),(19.7,1.63),(17.1,3.5),(15.9,11.1),(13.6,10.5),(7,11.8),(5.5,9.2)],'poly',round=.85,bev=1.13,seed=628)
    g.line([(6.5,8.6),(8.1,10.13),(14.8,8.62),(16.1,3.4)],(.36,.35,.32),.4,.73)
    for y in (4.4,5.9,7.4,8.9):vent(g,14,y,1.9,.67)
    vent(g,9.48,3,2.95,10.3); vent(g,10.6,-4.8,11,1.6)
    h=g.sub(9.5,.4); panel(h,-1.21,-1.7,1.23,1.8,'steel',629); stud(h,.1,-.1,.81)
    tab(g,14.7,-5); stud(g,.9,-2.3); g.rod([(1,-2.4),(3.1,-3.9)],.54)
    g.dots([(-1,-6.8),(4,-6.7),(7.46,8.2),(17.5,.1)],.51)
    h=g.sub(13.4,9.86)
    h.plate([(-2.44,.31),(2.35,-.17),(.84,9.55),(-3.64,9.2)],'blue',round=.43,bev=.76,wear=1.37)
    h.rod([(-3.7,9.23),(1,9.49)],.77,'rubber')
    for y in (2,3.4,4.8,6.2,7.6):vent(h,1.3-.14*y,y,.62,.61)

@gun
def saiga12(g):
    g.plate([(-22,-4),(-17,-4.4),(-6,-3),(-4,-3.5),(-3,1.1),(-9,1.8),(-19,6.3),(-22,6.3)],'poly',round=1.2,bev=1.38,puff=.14,seed=630)
    butt(g,-21.75,-4,6.5,'rubber',2); vent(g,-18,-.44,2,1.1); panel(g,-6,-4,-3,1.5)
    g.cyl(15,44.6,1.82,1.54,y=-2.43); g.cyl(41,45,2.01,y=-2.43)
    for x in (41.7,43,44.2):g.cyl(x,x+.37,2.1,y=-2.43,mat='steel',tone=.77)
    panel(g,13,-7.46,16,-3.94); g.cyl(14,33,1.47,y=-6.14); g.cyl(31,34,1.79,y=-6.14,mat='steel')
    panel(g,29.7,-8.2,32.4,-.1); hood(g,31,-8,.74)
    g.plate([(15,-4.6),(28.9,-4.7),(30,-2),(28.1,2.3),(15,2.5)],'poly',round=1,bev=1.31,seed=631)
    for x in range(17,28,2):vent(g,x,-3,1.28,1.16)
    for x in (17,20,23,26):g.rod([(x,-.8),(x+.7,1.27)],.51,'poly')
    panel(g,-4.6,-5.6,16.5,1.5,'blue',632,1)
    g.plate([(-4.3,-5),(-2.5,-7.4),(11,-7.65),(16.2,-5.16)],'blue',bev=1.03,round=.68,seed=633)
    line2(g,-2,15,-5.7); post(g,10.48,-9.3,-7.32,1.16); vent(g,7,-4,15.6,2.04)
    blockbolt(g,14,-4,5.8); tab(g,11.8,-3.42)
    g.rod([(-2,-.8),(4,-2),(8,-1.9)],.63); stud(g,-2,-.8); g.dots([(2,.4),(13.4,.36),(15.5,-1)],.55)
    grip(g,y=1,h=9); bow(g,2,1.45,5.6); g.rod([(7.6,1),(7.2,4.1)],.68,'steel')
    h=g.sub(15.6,1)
    h.plate([(-7,0),(.3,0),(1.1,6),(3.3,13.8),(-3.39,15.47),(-6.2,7.6)],'poly',round=.61,bev=1.17,wear=1.3,seed=634)
    for x in (-5.69,-3.53,-1.35):h.rod([(x,1.7),(x+.9,7),(x+3,13.3)],.53,'blue',under=.28)
    h.rod([(-3.61,15.32),(3.52,13.8)],.72,'dark'); h.rod([(-6.47,3),(.53,2.4)],.48,'blue')

@gun
def mp7(g):
    g.rod([(-19,-4.7),(-8,-4.7)],.81,'steel'); g.rod([(-18,1),(-9,-1)],.74)
    g.plate([(-21,-6),(-18,-5.7),(-16.3,-3.9),(-17.1,2.2),(-19,5),(-21,4.7)],'poly',round=.74,bev=1,seed=635)
    butt(g,-20.4,-5.4,5,'rubber')
    g.plate([(-10,-7.5),(15.4,-7.5),(18,-5),(17.7,.7),(9,2.34),(-3.2,1.8),(-9,.2)],QBZ,round=.9,bev=1.31,seed=636)
    g.cyl(17,22.7,1.1,y=-3); g.cyl(19.6,23.6,1.55,y=-3); g.slots(20.5,22.7,3,.58,-3,1.9,.23)
    rail(g,-8.7,16,-7.41,'blue',1.61); hood(g,-7.6,-8.3,.68); hood(g,15,-8.3,.76)
    vent(g,.73,-4.6,9.6,1.92); blockbolt(g,5.36,-4.6,4.55); tab(g,-9.4,-6,.85)
    panel(g,8,-5.6,16.69,-2.2,'dark',637)
    for i in range(5):panel(g,8.64+i*1.54,-5.5,9.6+i*1.54,-2.34,'blue',i,.3)
    g.dots([(-7,-2),(-4.6,-.6),(6,-1.6),(15,-.41)]); bow(g,2,1.17,5.6,'poly')
    g.plate([(-2.2,1),(3.4,.6),(1.2,10.1),(-4,9.1)],'poly',bev=1,round=1,seed=638)
    for y in range(4,9):line2(g,-1.5-y*.12,2-y*.16,y)
    stud(g,.2,.74); g.rod([(.12,.6),(1.5,-.53)],.44,'steel')
    g.plate([(9.7,1.3),(13.45,.7),(15.3,9.7),(14.9,11),(10.7,10.4)],'poly',bev=.89,round=.76,seed=639)
    stud(g,11.5,1.5,1.1)
    for y in (4,5.43,6.86,8.29):vent(g,11.74+.174*y,y,2.2,.6)
    h=g.sub(-1.29,9.44)
    h.plate([(-1.92,-.5),(2.05,.2),(.45,10.66),(-3.8,9.8)],'blue',round=.5,bev=.76,seed=640)
    h.rod([(-3.9,9.7),(.68,10.58)],.77,'poly')
    for x in (-1,1):h.line([(x,.61),(x-1.63,9.43)],(.43,.46,.46),.33,.65)

@gun
def gm94(g):
    g.rod([(-23,-5),(-7,-5)],.95,'blue'); g.rod([(-23,3),(-7,-2)],1,'steel')
    butt(g,-23.1,-6.6,6,'rubber',2); panel(g,-22.7,-6,-20.5,4,'blue')
    g.cyl(-4,29.4,2.64,y=-6.4,mat='blue',wear=1.3,seed=641)
    for x in (12,25.8,28):g.cyl(x,x+1.39,2.99,y=-6.4,mat='steel')
    g.plate([(-9,-6.6),(-5,-9.3),(9.5,-9),(13,-6.7),(13,2.5),(-6.2,2.2),(-9,-1)],'blue',round=1.1,bev=1.41,wear=1.41,seed=642)
    vent(g,3,-8.2,11.45,1.72); g.rod([(-2.7,-9.3),(8.57,-9.3)],.47,'steel')
    g.dots([(-6.4,-1),(9,-5.8),(11,-.89),(4,.2)],.71); stud(g,-6.5,-4.5,1.74)
    g.rod([(-4,-4.9),(7.2,-4.9)],.54); vent(g,4.1,-1.77,13.1,1.86)
    post(g,-3.7,-12,-8.6,.94); hood(g,26,-9.24,.92); grip(g,'poly',y=1.6,h=9.46); bow(g,2,2.1,6)
    h=g.sub(19,0)
    h.cyl(-9,12.65,2.5,y=-.64); h.cyl(10,13.7,2.83,y=-.64,mat='steel'); h.cyl(12.3,14,2.94,y=-.64)
    h.plate([(-7.4,-3.51),(7,-3.47),(9,2.13),(8,4.31),(-7.1,4.1)],'poly',round=1.12,bev=1.31,seed=643)
    for x in np.arange(-5.6,7.6,1.64):h.rod([(x,-1.87),(x+.6,3.13)],.58,'poly')
    h.rod([(-7,3.63),(7.4,3.83)],.64,'blue')

def firebox(g,x,y,k,mat):
    h=g.sub(x,y,0,k)
    h.cyl(-12,-6,2.45,2.2,mat='rubber'); h.cyl(6,11.8,3.13,mat='blue')
    h.cyl(11,12.4,3.42,mat='dark'); h.cyl(12.3,12.9,2.69,mat='lens')
    h.plate([(-8.8,3.6),(-8.8,-3),(-5,-4.4),(7.1,-4),(9.5,-2),(9.5,3.99)],mat,round=.97,bev=1,seed=644)
    panel(h,-6,-2.4,3.46,2.52,'dark',645); panel(h,-5.42,-1.84,2.87,1.91,'lens',2,.49)
    h.line([(-4,1.2),(-2,-1.4)],(.19,.41,.45),.83,.63); stud(h,6,-.59,1.8)
    h.dots([(4.4,2.41),(6.2,2.41),(8,2.41)],.48,'steel')
    panel(h,-6,3.3,7,5.8,'blue'); h.cyl(-2,3.2,1,y=-4.63,mat='blue')

@gun
def xm25(g):
    g.cyl(17,32.4,1.78,y=-2.5); g.cyl(29,34.6,2.3,y=-2.5,mat='blue')
    g.slots(30,33.6,4,.5,-2.5,2.74,.28)
    g.plate([(-23,-8),(15,-8),(20,-6.5),(20,.9),(16,2.4),(6,2.4),(1.4,1.1),(-5,1.7),(-7,4),(-18,4),(-21,6.4),(-23,6.2)],'tan',bev=1.56,puff=.14,round=1.03,seed=646)
    butt(g,-22,-8.35,6.5,'rubber',2.26); panel(g,-21,-8.47,-8,-5.39,'poly',647)
    vent(g,-7.73,-3.21,12.84,2.81); blockbolt(g,-2.1,-3.21,6.32)
    vent(g,7.3,-5,12.56,1.8); tab(g,11,-4.83,1.12)
    g.dots([(-19,-3),(-17,1),(0,-.67),(12,.1),(17,-5.6)],.67)
    panel(g,15,-5.4,27.3,2.36,'poly',648,1.1)
    for x in range(16,27,2):vent(g,x,-3,1.1,1.91)
    panel(g,-7,-8.54,18.4,-7.4); rail(g,-6.2,18,-8); firebox(g,5,-14.2,1.06,RAL)
    grip(g,'poly',y=1,h=9.6); bow(g,2,1.6,6.43,'poly')
    g.plate([(14,1),(20,1),(20,4.1),(18.8,4.7),(20,10.17),(15.7,10.38)],'poly',round=.94,bev=1,seed=649); stud(g,17,2.7)
    for y in (5.3,6.7,8.1):line2(g,16,18.4,y)
    h=g.sub(-12,3.44); panel(h,-4,0,4,9.52,'blue',650,1)
    for x in (-2.25,0,2.25):h.rod([(x,1.23),(x,7.67)],.56,'dark')
    panel(h,-4.37,8.5,4.39,10.26,'poly'); panel(g,-17,1.5,-7,4.34,'dark'); stud(g,-6,2)

@gun
def t89gd(g):
    g.plate([(-2,-8),(-.5,-8.2),(1.5,-4.4),(2,0),(1.5,4.4),(-.5,8.2),(-2,8),(-.6,3.2),(-.4,-3.2)],'blue',bev=.63,round=.6,wear=1.7,seed=651)
    g.rod([(-.68,-6.7),(.57,0),(-.68,6.7)],.53,'steel'); g.cyl(.2,19,1.31,mat='steel')
    g.cyl(.45,4.5,2.2,1.7,mat='blue'); g.cyl(3.4,11,1.49,mat='dark')
    for x in np.arange(4,11,.81):g.cyl(x,x+.38,1.58,mat='steel',under=.1)
    g.cyl(10,14,2.1); panel(g,10,.6,14,3.6); stud(g,12,2.8,1.46)
    g.rod([(12,3),(7,5.6),(3.5,5.5)],.58,'walnut')
    g.cyl(14.3,17,2.13,3.73); g.cyl(16.8,38,3.83,3.57,mat='blue',wear=1.42,rust=.12,seed=652)
    for x in (16.8,18.5,36.5):g.cyl(x,x+.93,4,mat='steel' if x<18 else 'blue')
    g.cyl(37,39,3.98); g.rod([(16,-3.3),(10,-2.1),(5,-2.1)],.61)
    for x in range(20,35):g.line([(x,-.5),(x,1.07 if x%4==0 else .33)],(.8,.69,.42),.23,.92)
    line2(g,19,35,-.68,(.79,.69,.42),.34,.75); stud(g,17.3,1.4,.75)

@gun
def molotov(g):
    glass=((.135,.24,.12),.87,33,(.52,.56,.3),.4,0)
    g.cyl(-8.4,5,3.85,mat=glass,wear=.47,seed=653)
    g.cyl(-8.9,-7.7,3.56,3.85,mat=glass); g.cyl(4.8,8.5,3.85,1.52,mat=glass)
    g.cyl(8.2,13.5,1.49,mat=glass); g.cyl(12,13.7,1.89,mat=GREEN)
    g.cyl(-5.8,.6,3.94,mat='canvas',wear=.92,seed=654)
    for x in (-5.34,-.2):g.cyl(x,x+.34,3.99,mat='red')
    g.disc(-2.86,0,1.75,2.56,mat='red',bev=.23); g.line([(-7.7,-2.5),(-6.6,-2.5)],(.79,.96,.7),.74,.68)
    g.line([(1.23,-2.6),(4.4,-2.6),(8.52,-1.05),(11.9,-1.05)],(.75,.93,.64),.49,.68)
    cloth(g,10,12,1.95,n=2,sd=655); g.rod([(13.5,0),(16,-1.53),(18.2,-1.1)],1.11,'canvas')
    g.rod([(12.3,1.4),(10.8,5.1),(8.26,5.76),(8,7.7)],[1.13,1.39,1,.53],'canvas')
    g.plate([(15.7,-1),(18,-4.5),(22,-3.7),(26,-6.8),(24,-2.8),(30,-3.7),(25,.4),(21,1),(17.6,.7)],'red',round=.56)
    g.plate([(16,-1),(19,-2.64),(23,-2.4),(25,-3),(23,.2),(18.5,.34)],'yellow',round=.64)
    for x,y,r in [(17,-1,1.51),(20,-1.45,1.72),(22,-1,1.12),(26,-2,.53),(28,-5,.31)]:g.glow(x,y,r,(1,.53,.076))
    g.line([(17,-.5),(19.7,-1.68),(21,-1.5)],(1,.93,.49),1,.97)

@gun
def m67(g):
    g.ball(1.2,0,5.77,mat=GREEN,wear=.88,seed=656)
    g.rod([(1.4,-5.59),(.55,-2.77),(.42,.55),(.92,3.54),(1.32,5.58)],.21,GREEN,under=.21)
    for y,w in ((-2.22,3.22),(-1,2.5),(.24,3.1)):line2(g,2,2+w,y,(.8,.66,.19),.48,.87)
    g.cyl(6.28,7.57,2.57,mat='olive'); g.cyl(7.3,9.56,2.16,1.89,mat='steel')
    panel(g,8.9,-2,10.6,1.8,'olive',657); stud(g,9.89,-1,.57)
    h=g.sub(9.8,-1.7)
    h.plate([(1.3,1.8),(1.2,-1),(-.8,-1.5),(-4.7,-4.5),(-11.8,-3.8),(-12,-2.8),(-5,-3.31),(-1,-.35),(.1,1.8)],'steel',round=.39,bev=.32)
    h.line([(-11,-3.6),(-5,-4),(-1,-1)],(.83,.8,.69),.32,.78)
    h=g.sub(10.3,4.6); ring6(h,0,0,2.69,'steel',.48); h.rod([(-1,-2.32),(-1.47,-4.5)],.49,'steel')
    h.line([(-1.6,-2.27),(-.4,-2.63),(1,-2.55)],(.88,.84,.71),.39,.9)

def band(g,x,r,y=-6,mat='blue',w=1.52):
    g.cyl(x-w/2,x+w/2,r,y=y,mat=mat,wear=1.45,seed=abs(int(x*10)))
    g.cyl(x-w/2,x-w/2+.32,r+.13,y=y,mat='steel',under=.18,tone=.84)

def shoulder6(g,x,y,mat):
    g.plate([(x-8,y),(x+5,y),(x+3,y+2),(x-4,y+2.21),(x-6,y+6),(x-8,y+5)],mat,round=.8,bev=.9,seed=658)
    g.dots([(x-5.8,y+1.22),(x+2,y+1)],.52)

def ladder(g,x,y,h,w,mat='blue'):
    g.rod([(x-w,y),(x-w,y-h),(x+w,y-h),(x+w,y)],.55,mat)
    for Y in np.arange(y-h+1.54,y,1.61):line2(g,x-w,x+.36,Y,(.57,.55,.48),.43,.97)
    stud(g,x,y,.94)

@gun
def bazooka(g):
    g.cyl(-39,58,2.97,y=-6,mat=GREEN,rust=.1,seed=659)
    g.cyl(-41,-37,4.9,3,y=-6,mat=GREEN); band(g,-40.5,5.03,w=1)
    for x in (-33,-23,-6,27,56.3):band(g,x,3.48,mat='olive',w=1.2)
    g.rod([(-36,-3.21),(-28,-3),(-20,-2.8),(-4,-2.88)],.41,'dark')
    g.plate([(-24,-3.3),(-9,-3.2),(-6,.74),(-16,.86),(-20,5.64),(-23,4.9)],'walnut',bev=1.1,round=.75,seed=660)
    panel(g,-21,-2,-13,.52,'blue'); stud(g,-22,.49); stud(g,-10,-1.5)
    panel(g,-4,-3.2,5,.6,'olive',661); grip(g,'walnut',y=-.32,h=9); bow(g,2,.2,4); stud(g,-.64,4)
    g.cyl(10,25,3.31,y=-6,mat='walnut',seed=662)
    for x in (10,24):band(g,x,3.54,w=1)
    ladder(g,17,-9,7.6,1.86); post(g,-3,-12.47,-8.5,.6)
    for y in (-7.58,-6):line2(g,34,43,y,(.76,.72,.51),.48,.69)
    g.rod([(-33,-9.2),(-31,-11),(-25,-10.43),(-23,-9.1)],.59,'blue')
    g.cyl(57.3,59.3,3.45,y=-6,mat='olive'); g.disc(59.3,-6,.48,2.8,mat='rubber')

@gun
def m20sb(g):
    g.cyl(-38,10,4.22,y=-6,mat=GREEN,wear=1.35,seed=663)
    g.cyl(10,61.4,4.38,4.05,y=-6,mat='olive',seed=664)
    g.cyl(-41,-36,6,4.32,y=-6,mat='olive'); band(g,-40.72,6.23,mat='blue',w=1.12)
    for x in (-35,-31,-21,5,13,36,59.53):band(g,x,4.75,mat=GREEN)
    band(g,9,5.2,mat='blue',w=5.2); panel(g,6,-9,12,-6,'field')
    g.rod([(10,-7.5),(8,-4.52),(5,-4.51)],.52,'steel'); stud(g,10,-7.5)
    g.rod([(-36,-1.8),(-27,-1.58),(-20,-1.8)],.5,'dark')
    shoulder6(g,-14,-2.25,'olive')
    g.rod([(-20,1),(-15,5.81),(-10,-.86)],.82,'blue')
    panel(g,-4.5,-2.75,4.52,1.3,GREEN); grip(g,y=.61,h=8.82); bow(g,2,.63,5)
    stud(g,-1,3.39); panel(g,16,-2,23,1.12,'blue')
    grip(g,'walnut',x=20,y=.5,h=7.7); stud(g,19.6,4.1)
    g.plate([(-6,-8.2),(6,-8.5),(3,-13),(-3,-13)],'field',bev=.81,round=.69)
    g.cyl(-6.9,5.3,1.7,y=-13.37); g.cyl(-8.23,-5,2.22,y=-13.37,mat='rubber')
    g.cyl(4.6,7,1.89,y=-13.37,mat='steel'); stud(g,0,-10.37,1.58)
    for x in np.arange(42,48,1.27):vent(g,x,-6,.67,1.5)

@gun
def law(g):
    g.cyl(-34,-6,3.54,y=-6,mat='field',seed=665)
    g.cyl(-11,36,4.34,y=-6,mat=GREEN,wear=1.25,seed=666)
    for x in (-34,-31,-11,34.31):band(g,x,4.69,mat='dark',w=2.6)
    g.cyl(-32.83,-31.58,4.78,y=-6,mat='yellow'); band(g,28.4,4.42,mat='yellow',w=1.13)
    panel(g,-15,-12.27,16,-9.4,GREEN,667); panel(g,-5,-13.6,4,-11.73,'rubber')
    g.rod([(-29,-9),(-23,-10.64),(-11,-10.64)],.61,'blue')
    for x in (-12,12):stud(g,x,-10.96)
    hood(g,-8,-11.87,1.47); ladder(g,15,-11.52,6.04,1.79,'steel')
    g.plate([(12.6,-11),(13,-17.43),(17,-17.49),(17.3,-11)],'lens',bev=.35,tone=1.4)
    for y in (-16,-14.5,-13):line2(g,13.7,16.6,y,(.82,.75,.59),.24,.84)
    panel(g,4,-9.25,19,-3.94,'canvas',668)
    for x in (5,9,12):panel(g,x,-8.63,x+2,-7.5,'dark',b=.2)
    for y in (-6.67,-5.87,-5.17):line2(g,5,18,y,(.1,.11,.06),.36,.85)
    g.rod([(32,-1.9),(18,1.47),(3,2.16),(-11,-2)],.66,'web')
    ring6(g,32,-1.7,1.02)

@gun
def smaw(g):
    g.cyl(-40,-6,4.88,y=-6,mat='olive',wear=1.36,seed=669)
    g.cyl(-6,53,4.16,y=-6,mat=GREEN,seed=670)
    for x in (-40,-37,-9,-5,29,52):band(g,x,5.34,mat='dark',w=2.2)
    for x in (-32,-29):band(g,x,4.97,mat='yellow',w=1.2)
    band(g,-7,5.89,mat='field',w=2.8); stud(g,-7,-6)
    panel(g,-19,-8.6,-12,-4.4,'tan'); vent(g,-15.5,-7.38,4.5,.55)
    shoulder6(g,-15,-1.42,'rubber')
    panel(g,-4,-3.21,21,1.6,'poly',671,1.1); grip(g,y=1,h=8.8); bow(g,2,.9,5.2)
    g.cyl(9,38,1.06,y=-1.7,mat='steel'); g.cyl(34,39,1.32,y=-1.7)
    panel(g,5,-4,16,.82); vent(g,10,-2,8,1.61); stud(g,11,-2)
    g.plate([(8,.2),(12,.2),(13.2,5.5),(9.32,5.97)],'blue',round=.46)
    panel(g,17,-2.26,24,2.26,'poly',672)
    grip(g,'rubber',x=21,y=1.9,h=8.51); stud(g,20,.4)
    for y in range(4,9):line2(g,19,22,y)
    panel(g,-4,-12,12,-8.4,'field')
    scope(g,-9,18,-14.25,1.94,3.1,'blue',(0,10),-10)
    g.cyl(-11,-6,2.79,y=-14.25,mat='rubber'); band(g,16,3.04,-14.25)
    stud(g,5,-11.24,1.63)

ICON.update(m67=lambda cv:[m67(G(cv,(16*i,3*(i%2)),-1.15+.26*i)) for i in range(3)],
    molotov=lambda cv:molotov(G(cv,(0,0),-1.11)),t89gd=lambda cv:t89gd(G(cv,(0,0),-1.03)))

@gun
def rpg29(g):
    g.cyl(-40,23,4.66,y=-6,mat=GREEN,seed=673)
    g.cyl(23,91,4.87,4.53,y=-6,mat='olive',seed=674)
    g.cyl(-41,-36,5.68,4.83,y=-6,mat='blue'); g.cyl(90,94,5.1,y=-6,mat='dark')
    for x in (-34,-15,-8,19,26,63,87):band(g,x,5.22,mat='dark')
    band(g,22.5,5.95,mat='blue',w=5.4); panel(g,18,-8.5,26,-4.3,'blue')
    g.rod([(23,-7),(20,-5),(16,-5)],.57,'steel'); stud(g,23,-7)
    g.cyl(30,51,5.13,y=-6,mat=GREEN,seed=675)
    for x in range(31,51,2):g.cyl(x,x+.68,5.31,y=-6,mat='olive',under=.12)
    for y in (-7.4,-6.18,-4.9):line2(g,-31,-22,y,(.77,.72,.53),.47,.68)
    shoulder6(g,-13,-1.64,'rubber'); panel(g,-5,-3,7,.68); grip(g,'walnut',y=.5,h=8.9); bow(g,2,.52,5.9); stud(g,-.72,4)
    panel(g,10,-2.2,16,.64); grip(g,'poly',x=14,y=.36,h=7.9)
    panel(g,-6,-13.3,10,-9.53,'blue'); scope(g,-10,16,-15.12,2.25,3.74,'dark',(-2,8),-11.4)
    stud(g,3,-12.2,1.94); band(g,14,3.43,-15.12,'blue',1.66)
    g.rod([(68,-1.56),(78,-.75),(87,.3)],.79,'steel'); g.rod([(68,-.92),(86,2.17)],.76)
    panel(g,65,-3.86,69,1.22); stud(g,67,-.59); panel(g,85,-.72,89,3,'rubber')
    post(g,87,-13.5,-10.39,.58); g.slots(76,82,6,.56,-5.59,2.51,.28)

@gun
def pf98(g):
    g.cyl(-40,69,5.64,y=-6,mat=GREEN,wear=1.3,seed=676)
    g.cyl(-41,-35,7.11,5.81,y=-6,mat='dark'); g.cyl(64,71.5,5.86,6.5,y=-6,mat='dark')
    g.cyl(-28,-9,6.05,y=-6,mat='rubber',seed=677)
    for x in (-33,-28,-9,11,35,49,64,70):band(g,x,6.46,mat='olive',w=2.43)
    for x in (-24,-20,-16,-12):band(g,x,6.32,mat='poly',w=1)
    g.cyl(14,32,5.99,y=-6,mat='field'); panel(g,17,-9.21,29,-4.36,'olive')
    for y in (-7.73,-6.58,-5.53):line2(g,19,26,y,(.81,.76,.45),.49,.82)
    g.rod([(38,-1.4),(47,3.4),(57,3.5),(64,-.46)],.91,'web'); stud(g,38,-1.34)
    shoulder6(g,-14,-.6,'poly'); panel(g,-5,-2,6,2.3,'dark')
    grip(g,y=1.4,h=9.56); bow(g,2,1.5,5.36); stud(g,.14,4.3)
    panel(g,14,-3.2,21,1.5); grip(g,'rubber',x=19,y=.55,h=9.36); stud(g,17.38,.34)
    panel(g,-7,-14,14,-9.64); firebox(g,4,-18.5,1.13,GREEN)
    g.cyl(7,19,1.89,y=-13.5); g.cyl(16,20,2.24,y=-13.5,mat='field')
    g.disc(19.73,-13.5,.77,1.88,mat='lens'); post(g,60,-14,-11.3,.84)

@gun
def mro(g):
    g.cyl(-30,32,3.92,y=-5.6,mat='olive',wear=1.28,seed=678)
    for x in (-30,32):band(g,x,4.83,-5.6,'rubber',3.8)
    for x in (-23,-9,11,26):band(g,x,4.21,-5.6,GREEN)
    g.cyl(-26,-24,4,y=-5.6,mat='yellow'); g.cyl(21,22,4,y=-5.6,mat='yellow')
    g.rod([(-23,-1.65),(-17,2.66),(-9,1),(11,1.54),(25,-1.57)],.63,'web')
    panel(g,-10,-11.31,8,-8.82,'blue'); panel(g,-3,-12.6,4,-10.3,'olive')
    ladder(g,7,-10.89,5.61,1.58); hood(g,-8,-10.79,1.34)
    panel(g,-4,-2.67,5,1.54,'poly'); grip(g,'poly',y=.36,h=8.3); bow(g,2,.7,4.77)
    stud(g,-2,-.56); stud(g,1.3,-.28,.61)
    for x in (-19,-18,-17,-16,-15,-14):vent(g,x,-6.34,.57,1.76)
    for y in (-7.63,-6.4,-5.2):line2(g,11,18,y,(.92,.81,.45),.49,.76)

@gun
def rpom(g):
    g.cyl(-37,38,4.42,y=-5.63,mat=GREEN,seed=679)
    g.cyl(-29,-7,4.71,y=-5.63,mat='olive',seed=680)
    for x in (-36,-29,-8,9,29,38):band(g,x,5.19,-5.63,'dark',3.21 if abs(x)>32 else 1.7)
    g.cyl(-32,-30,4.58,y=-5.63,mat='yellow'); g.cyl(30.4,31.8,4.58,y=-5.63,mat='yellow')
    for y in (-7.7,-6.32,-5,-3.86):line2(g,-23,-13,y,(.82,.77,.58),.36,.71)
    g.rod([(-28,-1.5),(-21,1.95),(-12,2.38),(-8,-.68)],.73,'web')
    panel(g,-5,-4.2,12,2,'poly',681,1.12)
    grip(g,'rubber',y=1.46,h=8.65); bow(g,2,1.55,5.32)
    g.rod([(9,.5),(12,1.61),(10.39,4.21),(4,4.46)],.56); stud(g,-2,-1.67); stud(g,9,-1)
    panel(g,16,-2.2,21.3,1.27); grip(g,x=19,y=.4,h=7.9)
    for y in (3,4.23,5.46,6.69):line2(g,17.3,20,y)
    panel(g,-5,-12,8,-8.18,'blue')
    scope(g,-8,13,-13.82,1.63,2.7,'poly',(-2,6),-10.99); stud(g,3,-10.54,1.13)
    post(g,29,-13,-10,.62); vent(g,22,-5.5,8.52,1.64)

def wex_pack(g):
    # 油罐外缘和内缘两圈焊缝，中孔后能看到背板和压力球。
    g.rod([(-1,-18),(11,-13),(13,11),(1,17)],2.5,'walnut')
    g.rod([(-6,-14),(-6,13)],1.38,'web')
    def normal(c,m):
        x,y=g.P(-2,0); dx,dy=c.X-x,c.Y-y
        d=np.maximum(.01,np.hypot(dx,dy)); v=d/g.k-14.13
        t=np.clip(v/6.16,-1,1)*.98
        return t*dx/d,t*dy/d,np.sqrt(1-t*t),6.16-abs(v)
    circle=lambda r:g.Q([(-2+r*math.cos(t),r*math.sin(t)) for t in np.linspace(0,6.28,100)])
    g.paint(circle(20.29),'field',normal,hole=[circle(7.97)],wear=1.37,seed=693)
    for r in (8.6,19.1):ring6(g,-2,0,r,GREEN,.53)
    g.ball(-2,-.1,6.62,mat='blue',wear=1.32,seed=682)
    g.rod([(-2,-6),(-1.8,-12),(-6.4,-14.64)],1.25,'brass')
    g.rod([(-1,5),(-1,11),(-8.7,15)],1.13,'steel')
    for x,y,a in ((-15.4,-4.66,.31),(10.4,-5,-.41),(-2,14,1.57)):
        h=g.sub(x,y,a); panel(h,-6.37,-1.78,6.46,1.78,'web',683); stud(h,2,0)
    g.disc(-15,7,3.18,mat='brass'); g.disc(-15,7,2.31,mat='grey')
    g.rod([(-15,7),(-14,5.27)],.3,'dark'); g.cyl(-13,-6,1.86,y=15,mat='brass')
    g.rod([(-8,-16),(-7,-22),(2,-22),(4,-17)],1.18,'steel')

@gun
def wex(g):
    g.cyl(-14,38,1.64,1.37,mat='steel',rust=.22,seed=684); g.cyl(-14,-7,2.6,mat='brass')
    for x in (-13,-10,-7,8,26):band(g,x,2.15,0,'steel',1.18)
    cloth(g,-4,4,2,n=4,mat='walnut',sd=685); cloth(g,14,23,2,n=5,sd=686)
    g.rod([(-5,1.39),(-3.3,5.57),(2,5.61),(6,1.3)],.67,'blue')
    g.rod([(-2,1),(1,4)],.54,'brass')
    g.cyl(31,41,1.92,2.84,mat='blue'); g.cyl(41,49,2.74,1.31,mat='brass')
    g.cyl(48,51,1.65,mat='steel'); band(g,39,3.1,0,'steel')
    g.rod([(33,.32),(35,3.8),(47,3.8),(49,1.6)],.52,'steel')
    g.cyl(42,48,1.09,y=3.45,mat='blue'); g.glow(49.3,2,.91,(1,.44,.09))
    g.dots([(7,0),(29,0)],.65,'brass')

def roks_pack(g):
    g.cyl(-13,9,2.76,y=-16,mat=GREEN); g.cyl(-8,3,2,y=-19,mat='steel')
    g.rod([(-7,-15),(-5,-23),(4,-23),(5,-15)],1.09,'web')
    g.plate([(-13,-15),(-9,-18),(10,-17),(14,-11),(14,16),(9,20),(-12,20),(-16,14),(-16,-8)],'web',bev=3,puff=.34,round=3,wear=1.26,seed=687)
    g.plate([(-16,-13),(-12,-17),(11,-17),(13,-8),(10,-1),(-12,1),(-16,-3)],'canvas',bev=2.1,puff=.23,round=2,seed=688)
    g.line([(-14,-4),(-11,-1),(9,-2.4),(12,-8)],(.65,.58,.38),.51,.64)
    for x in (-11,3):
        panel(g,x-3,4,x+7,16,'web',689,1.32)
        g.rod([(x+1,-16),(x,-1),(x+1,17)],1.46,'walnut')
        panel(g,x-1.28,1,x+2.98,5,'steel',690); vent(g,x+.88,3,2.72,1.74); stud(g,x+.77,8,.64)
    g.cyl(-16,-9,2.04,y=16,mat='brass'); g.rod([(-14,16),(-18,14),(-18,-9),(-12,-12)],1.06,'rubber')

@gun
def roks3(g):
    g.cyl(21,49,1.35,y=-2.6,mat='blue',rust=.19); g.cyl(42,48,2.23,y=-2.6,mat='blue')
    g.cyl(48,51,1.73,1.32,y=-2.6,mat='steel')
    g.plate([(-21,-2.6),(-16,-3.43),(-7,-1.5),(0,-4.46),(12,-3.14),(34,-2.43),(37,-.7),(35,.5),(4,2.5),(-3.46,4.23),(-6.6,2.53),(-21,7.36)],WOOD,bev=1.43,puff=.27,round=.9,wear=1.29,seed=691)
    butt(g,-20.68,-2.53,7.48); bow(g,-1.7,2,5.84)
    g.cyl(-2,13,1.96,y=-3.8,mat='blue'); vent(g,5,-3.74,8,1.48); g.rod([(6,-3.8),(5,-1.65)],.85,'steel')
    post(g,10,-7.9,-5.4,.77); hood(g,44,-4.6,.88)
    g.cyl(13,33,1.27,y=-3.94,mat='walnut',seed=692)
    for x in (16,31,35):band(g,x,3.6,-1.86,'blue',1.48)
    g.rod([(-15,5),(-9,3.3),(-5,2)],1,'rubber')
    g.cyl(-17,-12,1.44,y=5,mat='brass'); g.rod([(36,-1),(40,1.2),(47,1.2)],.77,'steel')
    g.cyl(45,50,1.32,y=1.3,mat='blue'); g.glow(50.3,.7,.91,(1,.47,.076))
    g.dots([(-3,.82),(11,0),(26,-1.43)],.56)

def pack_icon(cv,pack,nozzle,tap,end):
    pack(G(cv,(-31,0)))
    arms.hose(G(cv,(0,0)),[tap,(-32,26),(-8,26),(4,12),end],1.49)
    nozzle(G(cv,(27,-3)))
def bundle(cv):
    for i in (-1,0,1):mro(G(cv,(i*3,i*14),-.07,1,.85+.14*i))
    g=G(cv,(0,0))
    for x in (-18,19):
        g.rod([(x-1,-24),(x,-8),(x+2,13)],1.31,'web')
        panel(g,x-1,-6,x+3,-1,'steel'); vent(g,x+1,-3.5,2.5,2.5)

ICON.update(wex=lambda cv:pack_icon(cv,wex_pack,wex,(-42,15),(13,-3)),
    roks3=lambda cv:pack_icon(cv,roks_pack,roks3,(-45,16),(11,2)),mro=bundle)

# 重机枪在墙头共用 HP。架脚在原点下 59.4，底座图仍以鼠的脚底为锚。
def cradle(g,mat,w=9):
    g.plate([(-w,1),(w,1),(w-2,8),(-w+2,8)],mat,bev=1.18,round=1,wear=1.46)
    panel(g,-4,7,4,13,mat,694,1.1); stud(g,0,6,2.4)
    g.dots([(-w+2.3,3.3),(w-2.3,3.3)],.87)
    g.rod([(-6,6),(-12,15),(-14,20)],1.04,'steel')
    g.rod([(-14,18),(-18,18)],1.23,'walnut')

def shoe(g,x,y,mat):
    g.plate([(x-4,y-.9),(x-1,y-2.4),(x+3.6,y-1.6),(x+4.61,y+.5),(x-4,y+.5)],mat,bev=.7,round=.58,wear=1.6)
    stud(g,x,y-1,.69)

def strut(g,x,y,u,v,r,mat,far=1):
    h=g.sub(0,0,tone=far)
    h.rod([(x,y),(.56*x+.44*u,.56*y+.44*v),(u,v)],[r,r*.91,r*.76],mat)
    for t in (.46,.76):
        a=x*(1-t)+u*t; b=y*(1-t)+v*t
        h.rod([(a-.016*(u-x),b-.016*(v-y)),(a+.016*(u-x),b+.016*(v-y))],r*1.07,'blue')
    shoe(h,u,v,mat)

def can6(g,x,y,w,h,mat):
    panel(g,x,y,x+w,y+h,mat,695,1.32); panel(g,x-.65,y-1,x+w+.71,y+2.4,mat,696)
    for a in (x+2.6,x+w-2.6):g.rod([(a,y+3),(a,y+h-1.7)],.48,mat,under=.23)
    g.rod([(x+4,y),(x+5,y-3),(x+w-5,y-3),(x+w-4,y)],.59,'steel')
    for b in (6,8.3):line2(g,x+5,x+w-4,y+b,(.74,.65,.34),.7,.77)

def pod_hotch14(g):
    strut(g,0,14,28,55,1.98,'field',.64)
    strut(g,-4,9,-31,59,2.1,'field'); strut(g,5,11,17,59,2.29,'field')
    g.rod([(-21,39),(1,33),(14,40)],1.13,'steel')
    g.plate([(-22,5),(5,4),(0,12),(-16,13)],'field',bev=.92,round=.54,seed=697)
    g.rod([(-18,9),(-18,20),(-15,30)],1.31,'brass')
    g.rod([(-21,16),(-11,16)],.74,'blue'); ring(g,-20,17,3.66)
    cradle(g,'field'); can6(g,18,46,25,13,'walnut')

def pod_t92hmg(g):
    strut(g,4,9,12,55,2.2,PEA,.7)
    strut(g,-3,11,-32,59,2.43,PEA); strut(g,4,11,30,59,2.5,PEA)
    g.rod([(-18,35),(-3,26),(16,33)],1.24,PEA)
    g.rod([(-28,48),(26,48)],1.11,'steel'); g.rod([(-8,6),(1,16),(8,7)],2.7,PEA)
    for x,y in ((-28,49),(25,49)):
        g.cyl(x-6,x+6,2.37,y=y,mat=PEA); g.disc(x+6,y,1.11,2.47,mat='blue')
        g.disc(x+6,y,.73,1.8,mat='rubber'); band(g,x-3,2.77,y)
    panel(g,-21,4,9,9,PEA); g.rod([(-17,6),(-8,23)],1.17,'steel')
    cradle(g,PEA); can6(g,-53,45,19,14,'birch')

def pod_sg43(g):
    for x in (-28,15):can6(g,x,43,26,16,GREEN)
    panel(g,-13,43,16,59,'olive',698)
    wheel(g,11,26,16,'rubber',GREEN,.66)
    g.rod([(-6,9),(-29,18),(-39,34),(-27,42)],2.56,GREEN)
    g.rod([(-39,38),(-8,25),(7,12)],1.66,'steel')
    g.plate([(-13,4),(15,4),(18,18),(6,32),(-10,24)],GREEN,round=1.64,bev=1.46,seed=699)
    g.plate([(8,-25),(18,-24),(23,-18),(26,16),(20,20),(11,19),(7,5)],GREEN,bev=1.39,round=1,wear=1.54,rust=.11,seed=700)
    g.rod([(17,-22),(20,-18),(23,14)],.74,'olive')
    vent(g,14,-13,8.12,4.42); g.dots([(10,-21),(19,-17),(17,4),(21,14)],.8)
    cradle(g,GREEN); wheel(g,5,26,17,'rubber','olive')
    ring6(g,5,26,12,GREEN,.8); stud(g,5,26,2.98)

def pod_nsv(g):
    strut(g,1,14,16,55,1.97,GREEN,.65); strut(g,0,14,34,59,2.32,GREEN)
    strut(g,-16,12,-35,59,2.14,GREEN)
    g.rod([(-30,45),(-2,22),(25,44)],1.32,GREEN)
    g.rod([(-19,9),(-3,18),(10,10)],2.45,'blue')
    panel(g,-24,4,14,8,GREEN,701); cradle(g,GREEN); can6(g,-27,17,22,16,'olive')

def pod_kord(g):
    strut(g,3,6,24,55,2.2,'field',.66)
    strut(g,-4,9,-37,59,1.98,'field'); strut(g,6,10,29,59,1.94,'field')
    g.rod([(-23,38),(-7,19),(17,35)],1.28,'steel')
    g.rod([(-20,4),(-10,9),(17,6)],1.74,'field'); cradle(g,'field',11)
    g.rod([(-20,9),(-13,18)],1.18,'steel'); ring(g,-17,14,4.13)
    can6(g,-25,17,23,17,GREEN)

def pod_m3m(g):
    g.plate([(-33,58),(-18,51),(14,51),(32,58),(32,60),(-33,60)],'blue',bev=1.5,round=1,seed=702)
    h=g.sub(0,0,math.pi/2); h.cyl(7,55,3.7,5,mat='steel'); h.cyl(41,55,5.34,8,mat='blue')
    for x in (9,12,27,40,51):band(h,x,5.61,0,'blue',2.27)
    g.rod([(-3,25),(-18,46),(-25,55)],1.71,'steel'); g.rod([(4,31),(15,54)],1.64,'blue')
    cradle(g,'blue',12); can6(g,-35,32,26,25,'field')
    g.rod([(-29,35),(-20,29),(-21,22),(-12,16)],3.38,'rubber')
    for x,y in ((-24,31),(-20,27),(-20,23),(-18,20)):g.rod([(x-3,y-1),(x+2,y+1.4)],.65,'steel')

def pod_mk47(g):
    strut(g,1,7,11,55,1.93,'tan',.67); strut(g,2,8,28,59,2.16,'tan')
    strut(g,-8,8,-31,59,2.06,'tan')
    g.rod([(-21,38),(-3,30),(19,39)],1.27,'blue')
    panel(g,-17,4,7,9,'tan',703); cradle(g,'tan')
    g.rod([(-14,6),(-20,33)],1.25,'steel'); ring(g,-18,19,3.8)
    can6(g,-27,16,24,18,'olive')

def spades6(g,x,y,mat):
    for u,v,t in ((x+1.64,y-3.8,.72),(x,y,1)):
        h=g.sub(u,v,tone=t)
        h.rod([(6,-3.8),(.2,-4),(0,3.64),(6,3.24)],1.09,'blue')
        h.rod([(.2,-3.49),(0,.3),(.33,3.8)],1.57,mat,seed=705); stud(h,.17,3.7,.62)
    panel(g,x+4,y-5.95,x+7.5,y+4.72,'blue'); stud(g,x+5.9,y-.3,.91)

def fins6(g,x,n,step,r,mat):
    for i in range(n):
        u=x+i*step
        g.cyl(u,u+step*.53,r,r-.1,y=-3,mat=mat,under=.48,wear=1.39,seed=706+i)
        g.line([(u+.09,-2-r),(u+.09,r-4)],(.63,.52,.32) if mat=='brass' else (.43,.45,.48),.22,.47)

def plate6(g,n,step,mat):
    L=n*step
    g.plate([(-L,-.94),(1,-1.2),(1,1.37),(-L,1.62)],mat,bev=.63,round=.31,wear=1.41,seed=738)
    for i in range(n):
        h=g.sub(-L+(i+.5)*step,.13,-1.16)
        h.cyl(-1.85,1.06,.49,mat='brass',under=.17,wear=.5,seed=i)
        h.cyl(1.06,2.63,.38,.09,mat='walnut',under=.09)
        h.cyl(-2.11,-1.77,.55,mat='brass',under=.1)
    panel(g,-L,-.45,.7,.53,mat,739,.33)
    for x in np.arange(-L+.67,0,step*3):vent(g,x,.1,.5,.47)

def charger(g,x,y,L):
    vent(g,x-L*.47,y,L+3,2.14)
    h=g.sub(x,y); h.cyl(-4,1.14,1,y=0,mat='steel')
    h.rod([(-1,0),(1,.6)],1,'blue'); stud(h,.38,.3,1.08)

def cover6(g,x,y,L,mat):
    h=g.sub(x,y)
    h.plate([(-L,.79),(-L+.3,-1.55),(-L+2,-2.71),(-4,-2.4),(1,-.94),(1,.81)],mat,bev=.94,round=.61,wear=1.46,seed=740)
    line2(h,-L+2,-3,-.67); stud(h,0,0,1.21); panel(h,-L,-3,-L+2.82,.34,'blue')

    return h

@gun
def hotch14(g):
    g.cyl(7,54,2.29,1.37,y=-3,mat='blue',rust=.15,seed=741); band(g,53,1.71,-3)
    g.cyl(3,30,1.22,y=1.12,mat='steel'); g.cyl(24,30,1.74,y=1.18)
    panel(g,23,-5.69,26,2.93,'blue',742); band(g,21,2.49,-3,'brass')
    post(g,48,-8.22,-4.25,.54); band(g,48,1.92,-3,'blue',2.13)
    g.cyl(6,19,2.92,y=-3,mat='brass',tone=.74)
    fins6(g,7.54,5,2.46,5.51,'brass')
    g.plate([(-24,-7.39),(6.76,-7.77),(7.72,1.16),(4.37,3.77),(-21,3.7),(-25,.62)],'blue',bev=1.21,round=.78,rust=.12,seed=743)
    g.cyl(-30,-23,2.77,y=-3,mat='steel'); band(g,-28,3.25,-3,'brass')
    g.plate([(-29,-2),(-24,-2),(-25,1),(-28,7.4),(-32,6.3)],'walnut',bev=1.16,round=1.22,seed=744)
    g.rod([(-29.5,-2.4),(-33,2),(-32,6.49),(-28,7.2)],.63); stud(g,-29,3.55)
    g.rod([(-23,2),(-24.7,5),(-20,4.4),(-18,2)],.66)
    panel(g,-21,-9.62,-7,-7.23); ladder(g,-17,-9.44,5.6,1.27); stud(g,-9,-8.4)
    panel(g,-5.6,-9.2,4,-4.2,'brass',745); vent(g,-1,-6.93,8.2,2.7)
    line2(g,-21,4,.78); g.dots([(-20,2.24),(-8,2.33),(4,1.8),(5.3,-5.84)],.73)
    charger(g,-10,-1.6,9.5); plate6(g.sub(1,-6.88,-.14),24,1.17,'brass')

@gun
def t92hmg(g):
    g.cyl(6,50,2.16,1.37,y=-3); g.cyl(47,54,1.79,2.81,y=-3)
    band(g,47,2.17,-3,'steel'); g.cyl(5,36,1.4,y=1.14); panel(g,32,-6.57,35,2.9)
    fins6(g,9,16,1.37,4.7,'blue'); fins6(g,35.4,6,1.35,3.43,'blue')
    post(g,44,-8.22,-4.97); band(g,44,2.28,-3,'steel')
    panel(g,-25,-8.62,9,3.64,'blue',746,1.31)
    panel(g,-22.49,-10.14,7,-8,'blue',747); spades6(g,-31,-.55,'walnut')
    for x in np.arange(-22,-8,1.47):g.cyl(x,x+.85,6.34,y=-2.62,mat='blue',seed=748)
    panel(g,-13,-2.14,6,2.75,'blue',749); g.dots([(-11.6,1.73),(-3,1.77),(4.12,1.84),(6.66,-7)],.69)
    g.cyl(-7,1,2.31,y=-11.1,mat=PEA); band(g,-.16,2.78,-11,'steel',1.23)
    post(g,-14,-14,-8,1.23); g.cyl(-21,-7,1.49,y=-15,mat='blue'); band(g,-20,1.96,-15,'rubber')
    panel(g,-6,-9.21,4.17,-4.36,'blue',750); vent(g,0,-6.7,8.41,2.71)
    charger(g,-3,-.45,9); plate6(g.sub(2,-6.6,-.115),30,1.1,'steel')

@gun
def sg43(g):
    g.cyl(5,42,2.55,1.79,y=-3,mat='blue',wear=1.28,seed=751)
    for y in (-4.37,-3,-1.69):line2(g,11,34,y,(.07,.09,.09),.46,.78)
    g.cyl(3,28,1.34,y=.77,mat='steel'); panel(g,24,-5.62,26,2.42)
    band(g,36,2.67,-3,'blue',2.8); hood(g,36,-5.54,1.1)
    g.cyl(40,47,1.96,3.14,y=-3); band(g,46.8,3.18,-3,'steel',.66)
    g.rod([(11,-5),(13,-10.5),(20,-10.53)],.94)
    g.cyl(14,23,1.34,y=-10.28,mat='walnut')
    g.plate([(-25,-9),(5,-9),(9,-6.21),(9,2.47),(5,4.25),(-24.5,3.7)],'blue',round=.93,bev=1.32,seed=752,wear=1.48)
    spades6(g,-31,-1.48,WOOD)
    g.rod([(-22,.84),(6,.84)],.6,'steel',tone=.85); g.dots([(-22.8,-6),(-15,2.67),(4,2.43),(7,-4.68)],.82)
    panel(g,-9,-8.5,2,-4.1,'field'); vent(g,-3,-6,9.76,1.73)
    charger(g,-10,-2.37,10); cover6(g,4,-9,27,'blue'); g.belt([(-3,-6),(-6,1),(-8,11),(-13,18)],12,7.21,1.38)

@gun
def nsv(g):
    g.cyl(12,61,2.68,1.94,y=-3,mat='blue',wear=1.43,seed=753)
    g.cyl(9,37,1.63,y=1.87,mat='blue'); g.cyl(18,29,1.99,y=1.69,mat='steel')
    panel(g,31,-6.54,35,3.34,'blue',754); g.rod([(33,-1),(36,1.7)],1.42,'blue')
    g.cyl(58,66,2.43,3.78,y=-3,mat='blue'); band(g,65.73,3.82,-3,'steel',.78)
    band(g,53,2.93,-3); hood(g,53,-5.75,1.36)
    g.rod([(14,-5.6),(17,-12.21),(23,-13)],1.02); g.cyl(18,28,1.44,y=-13,mat='walnut')
    g.plate([(-24,-8.56),(10,-9.76),(15,-7.44),(15,4.61),(-14,4.52),(-23,2.1)],'blue',bev=1.42,round=.83,seed=755)
    g.cyl(-29,-23,2.95,y=-2.64); spades6(g,-33,-.94,'poly')
    g.rod([(-22,1.48),(-11,2.1),(11,1.64)],.74,'blue')
    g.dots([(-21,-6),(-16,-6),(-10,2),(5,2.83),(12,-6),(12,1.3)],.72)
    panel(g,-6,-8.6,6,-4.65,GREEN); vent(g,0,-6.7,10.4,1.86)
    charger(g,-7,-2,11); h=cover6(g,8,-9.65,28,'blue')
    h.cyl(-23,-15,1.52,y=-3.35); post(h,-18,-4.35,-.35,.85)
    g.belt([(0,-6.7),(-4,1),(-3,9),(-10,17)],11,9.37,1.5)

@gun
def kord(g):
    g.cyl(9,63,2.75,2.18,y=-3,mat='blue',seed=756)
    g.cyl(14,33,1.72,y=1.31); panel(g,30,-6,34,3.14)
    g.cyl(60,72,3.48,3.86,y=-3,mat='blue',wear=1.47)
    for x in (60,70.9):band(g,x,3.82,-3)
    for y in (-4.26,-1.76):g.slots(62.1,69.3,5,1.06,y,1.7,-.26)
    band(g,54,2.98,-3,'steel',2.14); hood(g,54,-5.86,1.41)
    g.rod([(11,-6),(18,-14),(22,-14),(25,-5.3)],1.01,'blue'); g.cyl(15,24,1.37,y=-13.55,mat='poly')
    g.plate([(-25,-7.2),(-16,-9.47),(12,-9.54),(16,-6),(16,3.74),(-21,4.96),(-26,.79)],RAL,round=1.14,bev=1.27,seed=757,wear=1.4)
    panel(g,-31,-5.43,-24,1,'blue'); spades6(g,-35,-.8,'rubber')
    g.rod([(-22,1.67),(13,1.18)],.76); g.rod([(-22,-5.73),(-9,-6.33)],.51,'steel')
    g.dots([(-22,-2),(-19,3),(-14,2.8),(8,-6.5),(9,2.47),(13,2.14)],.69)
    g.slots(5,13,4,1.16,-2.8,3.4,.71)
    panel(g,-7,-8.65,4,-4.13,'blue'); vent(g,-1,-6.49,9,1.92)
    h=cover6(g,7,-9.54,26,'blue'); charger(g,-5,-2.3,12)
    rail(h,-24,-5,-2.52); scope(h,-29,-2,-7.06,1.47,2.52,'dark',(-20,-12),-2.56)
    g.belt([(-1,-6.49),(-8,1),(-8,9),(-12,17)],12,9.4,1.32)

@gun
def m3m(g):
    g.cyl(9,63,2.25,1.95,y=-3.1); g.cyl(11,57,4.01,3.62,y=-3.1,mat='blue',seed=758)
    for j in range(3):
        for i in range(13):vent(g,14+i*3.19+1.49*(j%2),-5.26+2.12*j,1.92,1.45)
    for x in (11,56.45):band(g,x,4.34,-3.1,'steel',2.2)
    g.cyl(61,68,2.16,3.54,y=-3.1); band(g,67.8,3.61,-3.1,w=1.19)
    panel(g,-26,-9.46,11,4.17,'blue',759,1.28); spades6(g,-34,-.98,'rubber')
    g.rod([(-31,-6.7),(-26,-9.3),(-20,-9.3)],.92,'steel')
    panel(g,-24.6,-7.14,-11,-4.5,'poly'); line2(g,-23,10,1.35)
    g.dots([(x,y) for x in (-23,-17,-11,3,8) for y in (-7.79,2.91)],.64)
    g.cyl(-22,18,1.46,y=5.6,mat='steel'); panel(g,-26,3,-21,7.78); panel(g,9,1,14,8.37)
    panel(g,-8,-8.68,3,-4.19,'dark'); vent(g,-2,-6.51,9.4,2.4)
    h=cover6(g,6,-9.27,30,'blue'); charger(g,-11,-2.35,10)
    rail(h,-26,-11,-2.55); hood(g,8,-9.2,1.12)
    g.belt([(-2,-6.51),(-9,-.4),(-10,8),(-13,17)],11,9.66,1.46)

@gun
def mk47(g):
    g.cyl(6,37,3.34,3.06,y=-3,mat='blue'); g.cyl(29,40,4.22,y=-3,mat='blue',seed=760)
    g.slots(31,38,4,1.12,-3,4.51,.38); band(g,39.8,4.39,-3,'dark',1.23)
    g.cyl(10,24,5.21,4.8,y=-3,mat='tan'); g.slots(14,22,4,1.36,-3,5.64,.76)
    g.plate([(-25,-10.23),(-18,-12.4),(7,-12.2),(13,-8.29),(12,4.07),(6,6.26),(-20,6.18),(-26,2)],'tan',bev=1.61,round=1.14,seed=761)
    spades6(g,-31,-1,'poly'); panel(g,-21,-8.6,-12,-2.68,'blue')
    g.dots([(-22,1.4),(-15,4),(-6,4.3),(8,2.7),(8,-7.8)],.83)
    g.rod([(-23,1.5),(7,1.42)],.79,'blue'); panel(g,-9,-8.7,4,-2.6,'dark')
    vent(g,-2,-5.52,11,3.21); charger(g,-11,-.94,9.3)
    cover6(g,6,-12.17,25,'tan')
    # 火控座骑在护筒上，留出顶盖的开启空间。
    panel(g,10,-15,19,-5.43,'blue',762); firebox(g,15,-20.74,1.32,'tan')
    g.rod([(19,-14),(25,-13),(23,-8)],.66,'rubber'); stud(g,13,-10,1.26)
    h=g.sub(-2,-5.52)
    h.rod([(0,0),(-1,8),(-6,16),(-8,21.5)],1.47,'dark')
    for x,y,a in [(0,0,.19),(-.3,5.6,.17),(-2.5,11,.41),(-5.6,16,.61),(-8,21.5,.29)]:
        z=h.sub(x,y,a); z.cyl(-4,1.34,2.26,mat='brass'); z.cyl(.7,1.67,2.44,mat='dark')
        z.ball(2.74,0,2.14,2.25,mat='olive'); z.cyl(1.6,2.4,2.15,mat='yellow')

mounts6={'hotch14':pod_hotch14,'t92hmg':pod_t92hmg,'sg43':pod_sg43,'nsv':pod_nsv,
         'kord':pod_kord,'m3m':pod_m3m,'mk47':pod_mk47}
def mount_icon(key):
    return lambda cv:(mounts6[key](G(cv,(0,0))),GUNS[key](G(cv,(0,0),-.04)))
def foot6(pod):
    return lambda g:pod(g.sub(0,-59.4))
for _key,_pod in mounts6.items():
    AAY[_key]=-59.4
    globals()[_key+'_b']=foot6(_pod)
    ICON[_key]=mount_icon(_key)

def rest6(cv,key):
    import combat
    g=G(cv,(0,0))
    if key in ('wex','roks3'):
        (wex_pack if key=='wex' else roks_pack)(g.sub(-26,-24))
        arms.hose(g,[(-39,-8),(-20,-3),(-2,-4),(10,-19)],1.53)
        combat.bags(g.sub(32,0,0,1.24),1)
        GUNS[key](g.sub(26,-22,.04,1.1))
    elif key in ('m67','molotov'):
        panel(g,-67,-18,-34,0,'walnut',763)
        for x in (-62,-50,-38):
            if key=='molotov':
                g.sub(x,-19,-1.5).cyl(-7,5,3.67,mat=GREEN)
                g.sub(x,-19,-1.5).cyl(5,10,1.44,mat=GREEN)
            else:m67(g.sub(x,-18,-1.31,.76))
        panel(g,-68,-16,-33,0,'birch',764,1.04)
        for x in (-66,-39):panel(g,x,-16,x+3,0,'steel')
    elif key=='t89gd':
        combat.BOX['crate3'](cv)
        t89gd(g.sub(24,-4,-.24,1.26))
    elif key in ('law','mro','rpom'):
        for x in (-63,-50):
            GUNS[key](g.sub(x,-43,-1.47,.92))
        combat.bags(g.sub(30,0,0,1.24),1)
        GUNS[key](g.sub(22,-21,.05,combat.T[key][3]['q']))
    else:combat.lay(key,cv)
