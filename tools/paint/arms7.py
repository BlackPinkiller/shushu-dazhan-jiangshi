"""防空机枪、防空炮、火炮（2027-01-01 研发线拉长那批）。画法跟 arms4.py 一样，原点、方向、材质名都照老的。
TAKE 是 combat.py 里 NEW 那张表的样子：兵种 → 编号 → (画笔名, 种类, 第几代盔, 怎么拿)。ICON 是研发卡片上要带架子、带罐子的，写怎么摆。"""
from arms4 import *
import arms, arms2, arms3, arms4
SEAT=dict(k61=(6,-42,(31,-54),(42,-59),(36,-12),(44,-15)),flak43=(6,-36,(32,-49),(44,-53),(34,-11),(43,-14)),
          m51=(6,-44,(33,-55),(44,-60),(35,-12),(44,-16)),bof70=(6,-40,(31,-54),(42,-59),(34,-12),(43,-15)),
          vads=(7,-36,(35,-49),(46,-54),(35,-11),(45,-14)))
def take(c): # c 是 combat.py 里的名字（HK、P3、FK……）
    return dict(aa=dict(
        k61=('k61','crew',2,dict(at=99,up=0,k=1.4)),
        oerl=('oerl','aa1',2,dict(at=66,k=1.3,gx=-31)),
        flak43=('flak43','crew',2,dict(at=78,up=0,k=1.4)),
        m51=('m51','crew',2,dict(at=117,up=0,k=1.33)),
        bof70=('bof70','crew',2,dict(at=104,up=0,k=1.4)),
        vads=('vads','crew',2,dict(at=78,up=0,k=1.38)),
        skysh=('skysh','cram',3,dict(at=104,up=0,k=1.42)),
        ak630=('ak630','cram',3,dict(at=103,up=0,k=1.48)),
        goalk=('goalk','cram',3,dict(at=111,up=0,k=1.41))),ig=dict(
        k27=('k27','gun',2,dict(at=83,up=0,k=1.3)),
        b10=('b10','gun',2,dict(at=105,up=0,k=1.21)),
        qf25=('qf25','gun',2,dict(at=87,up=0,k=1.23)),
        sig33=('sig33','gun',2,dict(at=90,up=0,k=1.24)),
        spg9=('spg9','gun',2,dict(at=112,up=0,k=1.2)),
        mt12=('mt12','gun',2,dict(at=93,up=0,k=1.24))),mort=dict(
        m2_60=('m2_60','mortar',2,dict(k=.79)),
        b14=('b14','mortar',2,dict(k=.98)),
        rt120=('rt120','mortar',2,dict(k=1.24)),
        cardom=('cardom','mortar',3,dict(k=1.15))))
AAY.update(k61=-51,oerl=-51,flak43=-46,m51=-61,bof70=-54,vads=-48)
DUST=((.425,.39,.285),.23,9,(.53,.48,.37),.62,0)
SALT=((.59,.61,.61),.29,10,(.42,.39,.35),.41,0)
def panel(g,x,y,w,h,c,seed=0):
    g.plate(rect(x,y,x+w,y+h),c,bev=1.15,round=.95,wear=1.35,seed=seed)
    g.dots([(u,v) for u in (x+2,x+w-2) for v in (y+2,y+h-2)],.67)
def collar(g,at,r,c='steel',w=2,y=0):
    for x in at:g.cyl(x,x+w,r,y=y,mat=c,wear=1.25,seed=int(x+150))
def trunnion(g,c,r=5):
    g.disc(0,0,r,mat=c,bev=1.1);g.disc(0,0,r*.64,mat='steel');g.disc(0,0,r*.3,mat='blue')
def jack(g,x,c):
    g.rod([(x,-17),(x,-2)],1.6,'steel');g.plate(rect(x-6,-3,x+6,.4),c,bev=.85,round=.85,rust=.18)
    g.disc(x,-17,3,1.3,mat=c);g.plate(rect(x-3,-10,x+3,-5),c,bev=.9);g.ball(x,-7,1,mat='steel')
def saddle(g,x,y,u,v,c):
    g.rod([(-7,-16),(x+7,y+5),(x,y)],2.2,c);seat(g,x,y)
    g.rod([(-5,v-3),(u,v)],2,c);ring(g,u,v,6.4,.8);g.disc(u,v,1.65,mat='steel')
    g.rod([(-6,-14),(u-2,-8)],1.4,'steel');g.plate(rect(u-8,-9,u+7,-7),c)
def dish(g,x,y,r,c):
    h=g.sub(x,y,-.35)
    h.rod([(0,0),(r*.82,0)],1,'steel')
    h.plate([(-r*.53,-2),(-r*.23,-r*.68),(1,-r),(4,-r),(1,0),(4,r),(0,r),(-r*.33,r*.6)],c,bev=1.5,round=2,puff=.6)
    h.disc(3,0,r*.23,r,mat='steel',bev=1.4);h.disc(4,0,r*.15,r*.92,mat=c)
    for s in (-1,1):h.rod([(4,s*r*.78),(r*.84,0)],.67,'blue')
    h.cyl(.69*r,.99*r,2.6,1.6,mat='dark')
def shellclip(g,n,pitch=4.4):
    for i in range(n):
        h=g.sub(0,-pitch*(i+.5))
        h.cyl(-12,5,1.98,1.85,mat='brass',seed=i);h.cyl(-13,-11.8,2.13,mat='brass')
        h.cyl(5,11,1.69,1.52,mat='olive');h.cyl(11,15,1.5,.31,mat='blue');h.cyl(8,9.3,1.84,mat='yellow')
    g.plate(rect(-12,-pitch*n,-10,.6),'steel',bev=.51);g.plate(rect(-7,-pitch*n,-6,.6),'blue',bev=.45)
def tray43(g,flip=1):
    # 八发夹沿横向导轨推入，远端露出弹尖和底缘。
    g.plate([(flip*x,y) for x,y in [(-14,-2),(-5,-17),(12,-17),(5,1)]],'blue',bev=.64)
    for i in reversed(range(8)):
        h=g.sub(flip*1.02*i,-1.84*i-2,0 if flip==1 else math.pi,.83,.98-i*.041)
        h.cyl(-13,6,2,1.7,mat='brass',seed=31+i);h.cyl(-14,-12.8,2.14,mat='steel')
        h.cyl(6,12,1.64,1.41,mat='olive');h.cyl(12,16,1.43,.21,mat='blue')
        h.cyl(8,9,1.77,mat='yellow')
    for x in (-11,-6):
        g.rod([(x*flip,.8),((x+7.2)*flip,-13.4)],.76,'steel')
    g.rod([(-13*flip,.3),(6*flip,.3)],.9,FELDG)
def slider(g):
    g.cyl(-7,2,1.1,mat='steel');g.rod([(0,0),(-2,3)],.9,'steel');g.ball(-2,3,1.53,mat='walnut')
def loaderDoor(g,c):
    panel(g,-19,-3,20,6,c,39);g.rod([(-16,-3),(-15,-5),(-8,-5),(-7,-3)],.73,'steel');g.disc(0,0,1.6,mat='steel')
def k61_b(g):
    for x in (-61,59):
        g.rod([(0,-14),(x,-7)],[5,3.6],RUSG);jack(g,x,RUSG);wheel(g,x*.6,-16,14,hub=GREEN,tone=.6)
    g.plate([(-49,-20),(37,-20),(41,-10),(-49,-11)],RUSG,bev=1.6,rust=.14)
    for x in (-45,30):wheel(g,x,-14,14,hub=RUSG)
    g.sub(0,0,-math.pi/2).cyl(12,23,24,21,mat=GREEN)
    g.plate([(-23,-19),(-15,-49),(4,-55),(13,-47),(20,-20)],RUSG,bev=1.7,round=2,wear=1.5,seed=701)
    panel(g,-10,-39,19,16,GREEN);saddle(g,-66,-23,-43.57,-36,RUSG)
@gun
def k61(g,full=True):
    g.cyl(11,96,3.25,2.25,mat=RUSG,seed=702);g.cyl(94,105,2.7,4.8,mat='blue');g.cyl(104,106,5.1,mat='steel')
    g.slots(99,103,3,.87,0,3.4,.45);g.cyl(8,39,4,mat='blue');collar(g,range(15,37,3),4.74,RUSG,1.6)
    g.cyl(3,48,2.35,1.83,y=6,mat='steel');collar(g,[12,36,45],2.86,GREEN,2,6)
    g.plate([(-37,-8),(-32,-12),(11,-11),(19,-6),(17,7),(2,11),(-35,9)],RUSG,bev=1.6,round=1.25,wear=1.35,seed=703)
    panel(g,-34,-8,21,14,GREEN);g.slot(rect(-30,-4,-14,-1));g.slots(-30,-20,5,.92,2,2.5)
    g.plate([(-12,-19),(9,-20),(13,-9),(-14,-9)],RUSG,bev=1.25,round=1)
    g.rod([(7,-9),(17,-14),(20,-26)],1.3,'steel');ring(g,21,-31,6.2,.64)
    g.rod([(-29,8),(-33,14),(-20,16)],1.2,'steel');trunnion(g,GREEN)
    if full:shellclip(g.sub(-2,-19),5);slider(g.sub(-18,-2))
def oerl_b(g):
    t=g.sub(0,0,-math.pi/2);t.cyl(2,35,13,6.4,mat='grey',rust=.13,seed=704)
    t.cyl(0,5,20,18,mat='steel');t.cyl(32,46,5.8,mat='steel');collar(t,[30,39,43],7,'grey')
    g.plate([(-10,-55),(8,-55),(6,-41),(-6,-41)],'grey',bev=1.4,round=2)
    for x in (-1,1):g.rod([(x*5,-30),(x*13,-5)],1.36,'grey')
    g.dots([(x,-3) for x in (-16,-9,0,9,16)],.97)
    g.rod([(-6,-34),(-14,-35),(-16,-31)],1,'steel');g.ball(-16,-31,1.63,mat='walnut')
def oerldrum(g):
    drum(g,0,0,13,'blue',705);g.disc(0,0,10.8,mat='steel',bev=.6)
    drum(g,0,0,9.7,'dark',706);g.dots([(8*math.cos(a),8*math.sin(a)) for a in np.arange(0,6.28,math.pi/3)],.76)
    g.rod([(-5,-11),(-4,-15),(4,-15),(5,-11)],.87,'steel');g.cyl(-2,2,1.5,mat='brass')
@gun
def oerl(g,full=True):
    g.cyl(8,73,2.6,1.59,mat='blue',wear=1.3);g.cyl(71,76,1.94,2.26,mat='steel')
    g.cyl(9,39,3.45,2.94,mat='steel');collar(g,range(12,37,2),3.85,'blue',1.26)
    g.cyl(-26,10,4.7,5.2,mat='blue',seed=707);collar(g,[-26,-21,-14,6,10,37],5.35,'steel',1.6)
    g.plate([(-20,-4),(-5,-7),(9,-6),(7,5),(-8,6),(-20,3)],'blue',bev=.95);g.slot(rect(-20,-2,1,.4))
    for y in (-6,4):g.rod([(-20,y*.64),(-28,y),(-43,y)],1.38,'steel')
    g.rod([(-31,-6),(-31,4)],2,'walnut');g.rod([(-43,-8),(-45,-2),(-43,7)],2.37,'rubber')
    g.rod([(-26,-5),(-25,1),(-30,2)],.62,'blue');g.rod([(14,-2),(15,-18),(22,-21)],.87,'steel')
    ring(g,27,-21,6.1,.56);ring(g,27,-21,3.2,.38);g.rod([(41,-2),(42,-10)],.6,'steel')
    trunnion(g,'grey',3.76)
    if full:oerldrum(g.sub(0,-17));slider(g.sub(-9,-1))
def flak43_b(g):
    feet(g,[(51,.68),(-56,1),(33,1)],FELDG,-13)
    for x in (-55,33):jack(g,x,FELDG)
    h=g.sub(0,0,-1.5708);h.cyl(7,14,27,26,mat='steel');h.cyl(14,18,26,22,mat=FELDG)
    g.plate([(-19,-17),(-17,-39),(4,-52),(12,-44),(21,-17)],FELDG,bev=2,wear=1.5,seed=708)
    panel(g,-11,-38,20,14,'field');saddle(g,-51,-20,-28,-33,FELDG)
    g.plate([(12,-79),(21,-77),(32,-48),(26,-12),(16,-10),(20,-46)],FELDG,bev=1.4,round=1.2,rust=.1)
    g.dots([(18,-72),(24,-56),(26,-39),(22,-17)],1)
@gun
def flak43(g,full=True):
    g.cyl(9,98,3.07,2.06,mat=FELDG,seed=709);g.cyl(94,99,3,mat='blue');g.cyl(99,111,2.8,5.6,mat='steel')
    for y in (-1.6,1.6):g.slots(102,109,4,1.1,y,1.8,.26)
    g.cyl(6,55,2.15,1.6,y=5,mat='blue');g.rod([(54,5),(57,1)],2,'steel');collar(g,[16,21,26,55],3.86,'steel')
    g.plate([(-39,-7),(-35,-11),(12,-11),(21,-5),(14,10),(-36,10)],FELDG,bev=1.8,round=1,seed=710)
    g.plate([(-40,-8),(-27,-8),(-24,6),(-40,5)],'blue',bev=1.15);g.slot(rect(-37,-4,-16,-1))
    g.plate([(-20,-10),(8,-15),(11,-5),(-14,-2)],'steel',bev=.95);g.slot(rect(-16,-9,7,-5))
    g.rod([(9,-9),(6,-19),(16,-25)],1.23,'steel');scope(g,12,34,-25,1.75,3,feet=(16,25),fy=-16);g.rod([(16,-16),(25,-16),(17,-7)],1.2,'steel')
    g.dots([(-34,5),(-26,5),(-10,6),(12,4)],.86);trunnion(g,'field')
    if full:tray43(g.sub(-5,-9,-.13));slider(g.sub(-25,-2))
def m51_b(g):
    for x in (-54,54,-85,85):
        g.sub(0,0,tone=.69 if abs(x)==54 else 1).rod([(0,-16),(x*.52,-12),(x,-6)],[6.5,5.4,3.9],NATOG);jack(g,x,NATOG)
    h=g.sub(0,0,-1.5708);h.cyl(8,20,33,27,mat=GREEN);collar(h,[11,17],32,NATOG,3)
    g.plate([(-28,-18),(-22,-56),(6,-67),(15,-56),(23,-17)],NATOG,bev=2.3,round=1.4,wear=1.35,seed=711)
    panel(g,-18,-45,29,21,GREEN);g.slots(-12,5,6,1.6,-35,9)
    g.rod([(-11,-43),(-32,-60),(-43,-101)],3.2,GREEN);g.rod([(-39,-80),(-21,-41)],1.7,'steel')
    dish(g,-41,-105,22,NATOG);saddle(g,-83,-25,-58.3,-38,NATOG)
def revolver75(g,c):
    drum(g,0,0,16.4,c,712)
    for a in np.arange(0,6.28,math.pi/5):
        x,y=11.5*math.cos(a),11.5*math.sin(a)
        g.disc(x,y,3.09,mat='blue');g.disc(x,y,2.44,mat='brass');g.disc(x,y,.93,mat='steel')
    g.disc(0,0,4.2,mat='steel',bev=1.25);g.dots([(0,0)],1.5,'blue')
@gun
def m51(g,full=True):
    g.cyl(8,151,5.25,2.97,mat=NATOG,seed=713);collar(g,[51,79,126,147],4.48,GREEN,3.3)
    g.cyl(148,156,3.78,mat='steel');g.cyl(7,71,2.8,2.3,y=8,mat='steel');g.cyl(6,54,3.2,y=-9,mat=GREEN)
    g.plate([(-40,-13),(18,-14),(32,-7),(29,9),(21,14),(-43,12)],NATOG,bev=1.9,round=1.5,seed=714)
    panel(g,-13,-11,35,21,GREEN);g.slots(7,18,5,1.27,0,10)
    g.rod([(-46,1),(-43,14),(-9,17),(6,10)],2.1,'steel');trunnion(g,NATOG,6)
    if full:revolver75(g.sub(-34,-10,tone=.74),GREEN);revolver75(g.sub(-23,4),NATOG)
def bof70_b(g):
    g.plate([(-57,-20),(49,-20),(50,-10),(-56,-10)],GREEN,bev=1.5,wear=1.3)
    for x in (-46,43):
        wheel(g,x+7,-17,14,hub=NATOG,tone=.67);wheel(g,x,-15,15,hub=NATOG)
        g.rod([(0,-14),(1.52*x,-6)],[4,3],NATOG);jack(g,x*1.52,NATOG)
    g.sub(0,0,-1.57).cyl(9,22,29,24,mat='steel')
    g.plate([(-25,-19),(-21,-50),(2,-59),(16,-50),(22,-18)],NATOG,bev=1.83,round=2.1,seed=715)
    panel(g,-15,-44,29,18,'olive');g.slots(-9,9,7,1.43,-34,9)
    saddle(g,-70,-22,-47.43,-36,NATOG);abox(g,16,-35,36,-16,GREEN,716)
@gun
def bof70(g,full=True):
    g.cyl(8,125,3.64,2.42,mat=NATOG,seed=717);g.cyl(121,132,3.2,4.1,mat='blue')
    collar(g,[120,130],4.35,'steel');g.slots(124,128,3,1.05,0,3.7,.5)
    g.cyl(8,58,4.92,4.14,mat=GREEN);collar(g,[18,23,28,33,38,53],5.33,NATOG,2.4)
    g.cyl(-3,54,2.5,y=7.8,mat='steel')
    g.plate([(-44,-9),(-40,-14),(-12,-14),(-9,-11),(13,-11),(28,-7),(27,10),(2,14),(-43,11)],NATOG,bev=1.83,round=1.2,seed=718)
    panel(g,-40,-9,24,16,GREEN);g.slot(rect(-38,-5,-16,-1));g.slots(-36,-20,6,1.1,3,3)
    g.plate([(-20,-25),(14,-24),(12,-10),(-18,-9)],NATOG,bev=1.2,round=1.45)
    g.plate(rect(-17,-22,10,-14),GREEN);g.dots([(-13,-18),(-2,-18),(7,-18)],1)
    g.rod([(22,-7),(24,-26)],1.35,'steel');panel(g,15,-34,21,11,GREEN)
    g.cyl(32,39,3.5,y=-29,mat='dark');trunnion(g,'steel',5.36)
    if full:shellclip(g.sub(-3,-24),4,5);slider(g.sub(-23,-3))
def vads_b(g):
    for x in (-49,48):
        g.rod([(0,-17),(x,-6)],[5,2.8],NATOG);jack(g,x,NATOG)
    wheel(g,21,-19,17,hub=GREEN,tone=.62)
    g.plate([(-32,-14),(-24,-39),(-6,-52),(19,-46),(29,-12)],NATOG,bev=2,seed=719)
    wheel(g,11,-16,16,hub=GREEN);saddle(g,-51,-20,-26,-33,GREEN)
    g.rod([(2,-37),(-9,-68)],2.46,NATOG);dish(g,-10,-77,13.65,'olive')
    abox(g,-34,-34,-9,-13,GREEN,720)
def rotor(g,n,x,L,r,w,clamps):
    for i in range(n):
        y=(i-(n-1)/2)*r
        h=g.sub(0,y,tone=.6+.4*((i+1)%3)/2)
        h.cyl(x,L,w,mat='steel',wear=.87,seed=724+i);h.cyl(L-3,L,w+.2,mat='blue')
    for a,b in clamps:g.cyl(a,b,(n-1)*r*.5+w+.78,mat='blue');g.cyl(a,a+1,(n-1)*r*.5+w+.97,mat='steel')
@gun
def vads(g,full=True):
    rotor(g,6,7,73,2.36,1.06,[(21,24),(49,52),(65,69)])
    g.cyl(-24,15,10.3,9,mat='blue');collar(g,[-21,-12,1,10],10.8,NATOG,3)
    g.plate([(-31,-10),(-8,-11),(4,-7),(2,12),(-33,10)],NATOG,bev=1.55,round=1.2,seed=722)
    g.cyl(-37,-16,3.6,y=-5,mat='steel');g.rod([(-29,21),(-38,11),(-36,2),(-19,0)],3.7,'dark')
    g.belt([(-29,21),(-38,10),(-36,2),(-22,0)],14,7);trunnion(g,GREEN,5.95)
    if full:loaderDoor(g.sub(-10,-9),NATOG)
AAY.update(skysh=-52,ak630=-48,goalk=-64)
def pedestal(g,w,c):
    h=g.sub(-9,0,-math.pi/2);h.cyl(0,9,w,w-2,mat=c,wear=1.34,rust=.12)
    h.cyl(9,14,w-4,mat='blue');h.cyl(13,19,w-2,w-6,mat='steel')
    g.dots([(x-9,-5) for x in range(5-w,w,7)],.9)
def skysh_b(g):
    pedestal(g,44,NATOG)
    g.plate([(-58,-17),(-61,-51),(-37,-75),(6,-75),(26,-42),(18,-16)],NATOG,bev=2.3,round=1.2,wear=1.32,seed=730)
    g.plate([(-61,-51),(-37,-75),(6,-75),(-6,-60)],OLIVE,bev=1.2)
    g.plate([(-6,-60),(6,-75),(26,-42),(18,-16),(-2,-25)],GREEN,bev=1.35)
    panel(g,-52,-48,31,26,GREEN);g.slots(-46,-28,8,1.6,-36,11,.72)
    g.plate(rect(-38,-81,-10,-74),GREEN);g.slot(rect(-21,-80,-11,-76),(.14,.28,.32))
    g.line([(-45,-55),(-13,-59),(-10,-24)],(.14,.15,.1),.83);g.dots([(-31,-56),(-15,-58),(-13,-24)],.9)
    g.disc(0,-52,13,mat='blue')
@gun
def skysh(g,full=True):
    g.cyl(5,114,3.84,2.4,mat='steel');g.cyl(11,64,5.6,4,mat=NATOG,seed=731)
    g.plate([(-13,-11),(25,-11),(43,-6),(42,6),(12,11),(-14,10)],GREEN,bev=1.54,round=1.3,seed=732)
    g.slots(13,33,7,1.8,0,8,.82);trunnion(g,NATOG,8.6)
    collar(g,[44,58],5.4,'steel');g.cyl(93,106,4.55,mat='blue');g.slots(96,103,4,1.26,0,5.8,.6)
    g.rod([(103,4),(105,7),(123,7),(125,4)],.9,NATOG)
    g.cyl(106,127,3.15,mat='steel');collar(g,[107,113,122],6.25,'dark',3.7);collar(g,[109,115,124],6.42,'grey',1)
    if full:loaderDoor(g.sub(8,-9),NATOG)
def ak630_b(g):
    pedestal(g,39,'grey')
    g.plate([(-50,-17),(-52,-40),(-47,-60),(-34,-73),(-15,-79),(4,-77),(18,-68),(27,-52),(29,-31),(25,-16)],SALT,bev=3,round=9,puff=1.1,seed=733)
    g.line([(-48,-33),(-21,-31),(27,-33)],(.19,.21,.23),.88)
    g.plate([(-10,-71),(6,-69),(19,-58),(23,-20),(0,-20)],'grey',bev=1.35,round=3)
    panel(g,-42,-53,19,25,'grey');g.rod([(-37,-42),(-39,-40),(-37,-37)],.87,'steel')
    g.dots([(x,-22) for x in range(-42,22,7)],.71);g.disc(0,-48,16,mat='blue')
    g.rod([(-9,-73),(-10,-80),(-4,-80),(-4,-73)],1,'steel')
@gun
def ak630(g,full=True):
    rotor(g,6,2,85,2.45,1.13,[(36,39),(77,81)])
    g.cyl(2,58,10.2,8.6,mat='steel',seed=734);collar(g,[20,29,49,55],10.4,'blue',2)
    g.cyl(-11,18,13.4,11.2,mat='grey');g.cyl(11,15,13,mat='blue')
    g.rod([(10,10),(25,12),(49,10),(54,7)],1,'blue');trunnion(g,'steel',7.74)
    if full:loaderDoor(g.sub(4,-9),'grey')
def goalk_b(g):
    pedestal(g,47,'grey')
    g.plate([(-59,-18),(-55,-76),(-37,-91),(-7,-94),(19,-73),(23,-22)],'grey',bev=2.2,round=3,wear=1.26,seed=735)
    panel(g,-52,-71,26,46,SALT,736);g.slots(-47,-31,6,1.55,-59,11)
    g.rod([(-35,-38),(-32,-38),(-32,-48),(-35,-48)],1,'steel')
    g.plate([(-23,-20),(-25,-72),(-10,-90),(14,-77),(18,-21)],SALT,bev=2.2,puff=.36,round=2)
    g.disc(0,-64,18,mat='steel');g.dots([(x,-22) for x in range(-49,18,8)],.9)
    g.rod([(-37,-85),(-34,-119)],3.4,'steel');g.sub(-34,-117,-.11).plate(rect(-23,-9,23,9),'grey',bev=2,round=2,seed=737)
    g.slots(-51,-16,13,1.4,-116,9,.45);g.rod([(-23,-84),(-14,-99)],2,'steel');dish(g,-8,-99,13.7,SALT)
    g.glow(-34,-128,1.9,(1,.36,.15))
@gun
def goalk(g,full=True):
    rotor(g,7,10,108,2.72,1.25,[(29,34),(56,60),(88,92),(100,105)])
    g.cyl(-14,24,14,11.9,mat='blue');collar(g,[-10,6,19],14.7,'steel',3.75)
    g.plate([(-26,-10),(-16,-16),(8,-14),(12,12),(-28,13)],'grey',bev=1.4,round=1.6,seed=738)
    g.cyl(-24,-8,3.25,y=6,mat='dark');g.rod([(-23,7),(-18,16),(-5,17),(7,8)],2.4,'steel')
    trunnion(g,SALT,8.3)
    if full:loaderDoor(g.sub(-2,-11),SALT)
AAY.update(k27=-43,b10=-50,qf25=-48,sig33=-47,spg9=-52,mt12=-50)
def shield7(g,x,y,h,c,s):
    g.plate([(x,y),(x+6,y-1),(x+13,y+.41*h),(x+12,y+.72*h),(x+9,y+h),(x+2,y+h),(x+4,y+.36*h)],c,bev=1.32,round=1,wear=1.45,rust=.12,seed=s)
    g.dots([(x+4,y+4),(x+7,y+h-4),(x+7,y+.34*h),(x+8,y+.7*h)],.83)
    g.slot(rect(x+3,y+7,x+7,y+11));g.rod([(x+4,y+.81*h),(-3,y+h)],1.37,c)
def spade7(g,x,c):
    g.plate([(x-11,-3),(x+5,-9),(x+9,-2),(x-7,3)],c,bev=1.15,rust=.3)
    g.dots([(x-2,-3),(x+3,-4)],.85)
def breech7(g,c,x,y,r,u,v,full):
    g.plate([(x,y-r+1),(x+15,y-r),(x+15,y+r),(x,y+r-1)],'steel',bev=1.34,round=.8,wear=1.3,seed=760+x)
    g.slot(rect(x+1,y-r+2,x+8,y+r-2))
    g.rod([(x+11,y+2),(u,v)],1.21,'steel');g.ball(u,v,1.71,mat='walnut')
    if full:wedge7(g.sub(x+4,y,k=r/7),c)
def wedge7(g,c):
    g.plate(rect(-3,-6,4,6),c,bev=1.2,round=.74);g.dots([(0,-3),(0,3)],.78)
    g.rod([(0,-2),(3,2),(5,3)],.8,'steel');g.ball(5,3,1.17,mat='blue')
def k27_b(g):
    spoked(g,12,-22,22,RUSG,tone=.6)
    g.plate([(-79,-2),(-69,-11),(-21,-26),(13,-29),(8,-18),(-65,-3)],RUSG,bev=1.63,round=1.4,seed=741)
    g.slot([(-58,-10),(-25,-22),(-22,-18),(-56,-8)])
    g.rod([(-70,-7),(-27,-11),(-13,-24)],1.45,'steel');spade7(g,-76,'steel')
    shield7(g,9,-73,57,RUSG,742)
    g.plate([(-17,-23),(-10,-43),(3,-47),(15,-36),(17,-19)],GREEN,bev=1.6)
    spoked(g,-2,-23,23,RUSG,n=12);g.disc(-2,-23,5.1,mat=RUSG)
    ring(g,-21,-35,6.2,.83);g.rod([(-22,-34),(-6,-36)],1,'steel')
@gun
def k27(g,full=True):
    g.cyl(1,45,5,3.44,y=-2,mat=RUSG,seed=743);g.cyl(43,48,4.36,y=-2,mat=GREEN)
    g.cyl(-10,25,6.2,5.26,y=-2,mat=RUSG);collar(g,[17,23],5.9,GREEN,1.95,-2)
    g.cyl(-16,36,3.67,3.11,y=7,mat=GREEN);g.cyl(31,39,2.71,y=7,mat='steel')
    g.plate([(-23,-10),(-3,-10),(9,-6),(6,8),(-23,8)],RUSG,bev=1.6,round=1.43,seed=744)
    g.rod([(-12,-6),(-13,-16)],1.76,'steel');g.cyl(-17,-9,1.97,y=-16,mat='blue')
    g.dots([(-15,-7),(-9,-7),(-14,4)],.83);trunnion(g,GREEN,4.2)
    breech7(g,GREEN,-32,-2,7,-27,7,full)
def b10_b(g):
    g.rod([(1,-41),(33,-2)],[2.1,1.35],GREEN);g.rod([(-4,-37),(-34,-2)],[2.5,1.54],RUSG)
    g.rod([(2,-42),(14,-11)],2.46,RUSG);g.rod([(-21,-16),(31,-11)],1.8,'steel')
    for x,t in ((27,.64),(-17,1)):wheel(g,x,-11,11,hub=RUSG,tone=t)
    g.plate([(-10,-51),(8,-52),(11,-36),(-9,-37)],RUSG,bev=1.55,round=1.2)
    g.rod([(-20,-16),(-11,-42)],1,'steel');ring(g,-12,-39,4.5)
def nozzle7(g,c):
    g.cyl(-1,12,8,5.86,mat=c);g.cyl(-2,1,8.4,mat='steel')
    g.slots(2,7,3,1,0,8,.47);g.cyl(10,13,6.74,mat='blue')
    g.disc(10,5,1.86,mat='steel')
def vent7(g,x,y,c,full):
    g.cyl(x+10,x+27,6.23,5.9,y=y,mat=c);collar(g,[x+13,x+23],6.8,'steel',2,y)
    g.rod([(x+18,y+3),(x+9,y+6)],1.3,'steel');g.ball(x+9,y+6,1.58,mat='walnut')
    if full:nozzle7(g.sub(x,y),c)
@gun
def b10(g,full=True):
    g.cyl(-26,63,4.64,3.76,y=-3,mat=RUSG,wear=1.31,seed=745);collar(g,[32,60],4.62,GREEN,3,-3)
    g.cyl(-22,6,5.18,y=-3,mat=GREEN);collar(g,[-20,-5,6],5.62,RUSG,2.1,-3)
    vent7(g,-49,-3,GREEN,full)
    g.rod([(37,-7),(39,-12),(54,-12),(56,-7)],1.2,'steel');g.rod([(48,-11),(49,-15)],.72,'steel')
    panel(g,-18,-7,14,10,RUSG);g.rod([(-16,0),(-20,9)],1.46,'walnut')
    scope(g,-24,0,-13,1.6,2.5,feet=(-17,-7),fy=-5);trunnion(g,RUSG,4)
def qf25_b(g):
    g.disc(0,-4,46,7,mat='steel',bev=1.56);g.disc(0,-5,43,5.3,mat=DUST)
    for x in range(-40,42,8):g.rod([(0,-6),(x,-2.2)],.71,'steel')
    wheel(g,13,-25,21,hub=DUST,tone=.61)
    g.plate([(-95,-5),(-72,-17),(-21,-29),(8,-30),(10,-20),(-20,-17),(-73,-7)],DUST,bev=1.76,round=1.3,seed=746)
    for x in (-73,-55,-37):g.plate(rect(x,-14-(x+73)*.23,x+3,-7-(x+73)*.23,-2),'steel',bev=.54)
    spade7(g,-88,'steel');g.rod([(-84,-9),(-82,-14),(-74,-15)],1.1,'steel')
    g.plate([(-24,-19),(-15,-45),(3,-53),(17,-41),(15,-22)],DUST,bev=1.64,seed=747)
    shield7(g,11,-83,64,DUST,748);g.plate([(9,-83),(15,-86),(21,-70),(14,-68)],DUST,bev=1)
    wheel(g,-3,-25,21,hub=DUST);ring(g,-24,-38,6.4,.78);g.rod([(-24,-37),(-9,-37)],1.36,'steel')
@gun
def qf25(g,full=True):
    g.cyl(-7,97,5.73,3.67,y=-3,mat=DUST,seed=749);g.cyl(-9,44,6.83,5.45,y=-3,mat=DUST,seed=750)
    collar(g,[41,92],5.62,'steel',3,-3);g.cyl(96,109,6.28,y=-3,mat=DUST)
    g.slot(rect(99,-7,106,1));g.cyl(107,110,6.74,y=-3,mat='steel')
    g.cyl(-9,58,3.5,y=7,mat='steel');g.cyl(-14,39,4.66,y=7,mat=DUST)
    g.plate([(-26,-10),(-7,-11),(19,-7),(15,10),(-24,9)],DUST,bev=1.75,round=1.2,seed=751)
    panel(g,-20,-6,12,12,'olive');g.cyl(-17,-13,2.2,y=-16,mat='blue');g.rod([(-13,-7),(-13,-19)],1.75,'steel')
    trunnion(g,'steel');breech7(g,DUST,-36,-3,8,-30,7,full)
def sig33_b(g):
    pw_(g,12,-23,22,FELDG,.62)
    g.plate([(-92,-3),(-76,-16),(-29,-26),(3,-31),(8,-16),(-74,-4)],FELDG,bev=2,rust=.14,seed=752)
    g.rod([(-82,-7),(-39,-19),(-14,-19)],1.53,'steel');spade7(g,-88,FELDG)
    g.plate([(-23,-17),(-20,-44),(2,-57),(21,-41),(24,-21)],FELDG,bev=2,round=1.2,seed=753)
    shield7(g,14,-89,72,FELDG,754)
    g.plate([(10,-83),(15,-81),(11,-51),(6,-54)],'steel',bev=1.1)
    pw_(g,-2,-24,24,FELDG);g.dots([(-2+7*math.sin(a),-24+7*math.cos(a)) for a in np.arange(0,6.28,.7854)],.84)
    ring(g,-26,-35,7,.88);g.rod([(-26,-35),(-11,-40)],1.29,'steel')
@gun
def sig33(g,full=True):
    g.cyl(-15,48,10,8.3,y=-4,mat=FELDG,wear=1.38,seed=755);g.cyl(45,52,9.24,y=-4,mat='field')
    g.cyl(-9,25,11.5,10.45,y=-4,mat=FELDG,seed=756);collar(g,[19,23],11.34,'steel',2,-4)
    g.cyl(-11,37,4.62,y=11,mat='steel');g.cyl(31,39,5.24,y=11,mat=FELDG)
    g.plate([(-29,-15),(-18,-17),(8,-14),(15,-4),(12,11),(-28,11)],FELDG,bev=2.13,round=1.6,wear=1.35,seed=757)
    panel(g,-22,-10,14,16,'field');g.rod([(-16,-12),(-15,-22)],1.86,'steel');g.cyl(-20,-11,2.2,y=-21,mat='blue')
    trunnion(g,'steel',6.5);breech7(g,FELDG,-38,-4,11,-32,8,full)
def spg9_b(g):
    for x,t in ((32,.57),(-46,.92),(17,1)):
        h=g.sub(0,0,tone=t);h.rod([(0,-43),(x*.65,-19),(x,-2)],[2.2,1.7,1.16],GREEN)
        h.plate(rect(x-4,-3,x+4,0),RUSG,bev=.78);h.rod([(0,-29),(x*.73,-14)],.94,'steel')
    g.plate([(-10,-54),(8,-54),(9,-43),(1,-37),(-10,-42)],RUSG,bev=1.32,round=.82)
    g.rod([(-7,-42),(-14,-25),(-20,-21)],1.48,'steel');ring(g,-17,-25,4.76,.6)
    g.rod([(-8,-41),(-15,-37)],1.4,'steel');g.ball(-15,-37,1.74,mat='walnut')
@gun
def spg9(g,full=True):
    g.cyl(-33,73,4.33,3.43,y=-3,mat=RUSG,seed=758);g.cyl(68,75,4.26,y=-3,mat=GREEN)
    g.cyl(-31,-6,5.15,y=-3,mat='olive');collar(g,[-29,-10,4,27,52],4.89,GREEN,2.2,-3)
    vent7(g,-55,-3,RUSG,full)
    g.rod([(-20,-7),(-19,-13),(4,-13),(7,-6)],1,'steel');scope(g,-23,9,-15,1.84,3.14,feet=(-15,2),fy=-7)
    g.plate([(-17,-5),(-6,-5),(-7,3),(-14,5)],GREEN,bev=.86)
    g.rod([(-12,1),(-15,8)],1.8,'walnut');g.rod([(27,-6),(28,-10),(42,-10),(43,-6)],1.1,GREEN)
    g.rod([(-35,2),(-20,7),(-6,4)],.76,'dark');trunnion(g,GREEN,3.9)
def mt12_b(g):
    g.rod([(-5,-22),(-40,-16),(-83,-4)],[5,4.5,3],GREEN);spade7(g,-81,GREEN)
    wheel(g,12,-26,25,hub=GREEN,tone=.65)
    g.plate([(-21,-24),(-15,-52),(8,-55),(23,-32),(23,-19)],RUSG,bev=1.8,wear=1.38,seed=759)
    shield7(g,10,-78,54,RUSG,760);g.rod([(0,-24),(-41,-17),(-94,-4)],[5.7,4.8,3.6],RUSG)
    spade7(g,-96,'steel');g.rod([(-61,-12),(-49,-22),(0,-23)],1.25,'steel')
    wheel(g,-3,-25,25,hub=RUSG)
    for a in np.arange(0,6.28,.2618):
        h=g.sub(-3,-25,a);h.line([(21,-2),(24,2)],(.18,.17,.15),1)
    ring(g,-26,-40,6.3,.82);g.rod([(-27,-40),(-14,-38)],1.28,'steel')
@gun
def mt12(g,full=True):
    g.cyl(-4,146,5.23,3.54,y=-3,mat=RUSG,seed=761);g.cyl(-9,46,6.92,5.77,y=-3,mat=GREEN,seed=762)
    collar(g,[42,46],6.32,'steel',2.3,-3);g.cyl(139,145,4.6,6.28,y=-3,mat=RUSG);g.cyl(144,166,6.24,y=-3,mat=GREEN)
    for j in range(3):
        for x in range(147+j%2,165,3):
            g.slot([(x+1.04*math.cos(a),-6.1+j*3.1+1.08*math.sin(a)) for a in np.linspace(0,6.28,13)])
    g.cyl(165,167,6.36,y=-3,mat='steel');g.cyl(-17,55,3.89,y=7,mat='steel');g.cyl(4,42,4.32,y=7,mat=GREEN)
    g.plate([(-30,-13),(-8,-13),(17,-8),(25,7),(16,10),(-30,10)],RUSG,bev=1.8,round=1.24,seed=763)
    panel(g,-23,-8,15,14,GREEN);scope(g,-22,7,-17,1.93,3.16,feet=(-15,0),fy=-9)
    trunnion(g,GREEN,5.6);breech7(g,GREEN,-41,-3,8,-35,7,full)
def mortarSight(g,x,y,c):
    h=g.sub(x,y);h.rod([(6,7),(0,0),(0,-8)],1.4,'steel')
    h.cyl(-5,3,1.63,y=-8,mat='blue');h.cyl(-6,-3,2.23,y=-8,mat='dark')
    h.disc(0,-1,3.24,mat=c);h.disc(0,-1,1.56,mat='brass')
def strut7(g,x,y,end,c):
    for d,t in ((13,.65),(-8,1)):
        h=g.sub(0,0,tone=t);u=end+d
        h.rod([(x,y),((u+x)/2,y*.5),(u,-2)],[2.1,1.7,1.1],c)
        h.plate(rect(u-4,-3,u+4,.3),c,bev=.8,rust=.1)
    g.rod([(end-8+(x-end+8)*7/(-y-2),-9),(end+13+(x-end-13)*7/(-y-2),-9)],.52,'steel')
    g.rod([(x-2,y-16),(x+3,y+6)],1.35,'steel')
    g.cyl(x-7,x+10,1.71,y=y-9,mat=c);ring(g,x+11,y-9,4.43,.63)
    panel(g,x-4,y-5,9,9,c)
@gun
def m2_60(g):
    g.plate([(-17,-6),(17,-7),(22,-1),(-17,0)],'olive',bev=1.24,round=1,rust=.11)
    g.rod([(-14,-6),(-10,-11),(1,-11),(3,-7)],.83,'steel')
    g.rod([(8,-4),(53,-2)],.61,'steel');strut7(g,43,-33,57,'olive')
    t=tubeat(g);t.cyl(-4,87,4.35,3.72,mat='blue',seed=770)
    t.cyl(-7,5,4.35,5.36,mat='olive');collar(t,[8,53,58,83],4.64,'steel',2.2)
    t.cyl(49,66,2.65,y=6,mat='olive');collar(t,[49,54,63],3,'steel',1.6,6)
    t.rod([(53,7),(44,17)],1.4,'steel');mortarSight(g,25,-57,'olive')
    t.line([(11,-2),(44,-2)],(.51,.53,.52),.45,.74)
@gun
def b14(g):
    g.plate([(-23,-5),(-15,-9),(21,-9),(29,-4),(28,0),(-22,0)],RUSG,bev=1.22,round=1,seed=771)
    for x in (-16,-8,6,15):g.plate(rect(x,-10,x+3,-3,2),GREEN,bev=.67)
    g.rod([(-19,-6),(-15,-12),(-6,-12)],1,'steel')
    strut7(g,38,-25,45,GREEN)
    t=tubeat(g);t.cyl(-4,87,5.56,4.51,mat=RUSG,seed=772);t.cyl(-8,4,5.6,6.73,mat=GREEN)
    collar(t,[14,36,43,81],5.95,GREEN,2.74);t.cyl(36,46,6.66,mat='steel')
    t.cyl(32,52,2.74,y=8,mat=GREEN);collar(t,range(33,46,2),3.2,'steel',1,8)
    t.rod([(41,8),(30,21)],1.8,RUSG);mortarSight(g,17,-46,GREEN)
    t.rod([(57,-5),(58,-8),(70,-8),(71,-4)],.94,'steel')
    t.cyl(85,87,5.18,mat='blue');t.line([(56,2),(78,2)],(.7,.68,.43),.68)
@gun
def rt120(g):
    g.plate([(-23,0),(-21,-7),(-5,-12),(17,-10),(27,-1)],NATOG,bev=1.31,rust=.18)
    g.rod([(10,-5),(69,-6)],2.48,'steel');wheel(g,65,-17,17,hub=GREEN,tone=.69)
    g.plate([(31,-51),(45,-55),(66,-19),(51,-14),(32,-27)],NATOG,bev=1.7,round=2,seed=773)
    g.rod([(29,-32),(55,-20),(72,-23)],2.64,'steel')
    t=tubeat(g);t.cyl(-6,87,7.8,6.32,mat=NATOG,seed=774)
    t.cyl(-7,8,8.78,mat='steel');collar(t,range(10,39,3),9.1,GREEN,1.84)
    collar(t,range(56,80,3),8.2,GREEN,1.7);t.cyl(39,55,9.56,mat=NATOG)
    t.cyl(82,87,7.82,mat='steel');t.cyl(30,57,3.6,y=11,mat='steel');collar(t,[30,42,52],4.22,GREEN,3,11)
    mortarSight(g,17,-57,'olive');g.rod([(18,-54),(39,-50),(54,-52)],1.56,'steel')
    ring(g,56,-52,5.1,.72);wheel(g,47,-18,18,hub=NATOG)
    g.rod([(55,-20),(65,-35),(74,-34)],1.22,'steel');g.ball(74,-34,1.79,mat='walnut')
@gun
def cardom(g):
    g.disc(18,-4,47,6,mat='steel',bev=1.34);g.disc(18,-9,42,5,mat=DUST,bev=1.6)
    g.plate([(-18,-10),(-13,-26),(25,-36),(47,-27),(54,-11)],DUST,bev=2,seed=775)
    g.rod([(48,-15),(38,-47)],4.72,'steel');g.rod([(47,-18),(43,-33)],5.67,DUST)
    t=tubeat(g);t.cyl(0,87,7.76,6.78,mat='steel',seed=776);t.cyl(2,38,9.26,8.42,mat=DUST)
    collar(t,[39,45,76,84],7.95,'blue',2.45);t.cyl(5,53,3.5,y=11,mat=DUST);t.cyl(15,53,3.28,y=-11,mat='steel')
    collar(t,[17,21,46],4.08,'olive',2.67,11)
    g.plate([(4,-10),(7,-33),(19,-46),(31,-42),(40,-12)],DUST,bev=1.6,seed=777)
    trunnion(g.sub(21,-35),'olive',7.3);g.dots([(x,-8) for x in range(-18,57,8)],.88)
    g.rod([(46,-16),(62,-31),(61,-47)],2.6,'steel');g.rod([(55,-42),(51,-33),(38,-29),(33,-32)],1.2,'dark')
    h=g.sub(61,-47,.11);panel(h,-12,-11,24,22,DUST);h.slot(rect(-9,-8,9,5),(.06,.15,.16))
    for y in (-6,-3,0):h.line([(-7,y),(4+y*.5,y)],(.45,.81,.56),.62)
    h.dots([(x,7) for x in (-6,-2,2,6)],.8,'blue');h.glow(8,7,1,(.46,1,.5))
def icon7(n):
    if n not in AAY:return lambda cv:GUNS[n](G(cv,(0,0)))
    a=-.065 if n in take(None).get('ig',{}) else -.17
    return lambda cv:(globals()[n+'_b'](G(cv,(0,0))),GUNS[n](G(cv,(0,AAY[n]),a)))
ICON={n:icon7(n) for group in take(None).values() for n in group}

def gear7(ids):
    import json,combat
    from pathlib import Path
    root=Path(__file__).resolve().parents[2]
    dst=root/'out'/'gear'
    dst.mkdir(parents=True,exist_ok=True)
    q=json.loads((root/'art/gear.json').read_text('utf8'))['q']
    args=[]
    for n in ids:
        _,kind,_,o=combat.T[n]
        for part in ('b',) if kind=='mortar' else ('b','g','Core'):
            cv=Canvas((-135,-220,290,144),q,2)
            if part=='Core':GUNS[n](G(cv,(0,0),0,o['k']),False)
            else:combat.prop(n,part)(cv)
            im=cv.image();x,y,r,b=im.getbbox()
            assert x*y and r<im.width and b<im.height,n
            file=dst/(n+part+'.png');im.crop((x,y,r,b)).save(file)
            args+=['--add',n+part,str(file),str(round(-cv.x0*q-x,3)),str(round(-cv.y0*q-y,3))]
    return args
if __name__=='__main__':
    import gear,sys
    args=gear7(sys.argv[1:] or list(ICON))
    import json,tempfile,shutil
    from pathlib import Path
    items=[args[i+1:i+5] for i in range(0,len(args),5)]
    # 重画时仅撤本批的旧格，等 gear 校验通过再换图。
    with tempfile.TemporaryDirectory(dir=gear.ART) as tmp:
        dst=Path(tmp)
        d=gear.read(gear.ART/'gear.json')
        for n,*_ in items:d['f'].pop(n,None)
        (dst/'gear.json').write_text(json.dumps(d,separators=(',',':')),'utf8')
        shutil.copyfile(gear.ART/'gear.webp',dst/'gear.webp')
        gear.build(dst,items)
        for f in ('gear.webp','gear.json'):(dst/f).replace(gear.ART/f)
