"""钢厂炮塔与铁路。与 gear 同倍率，炮耳、舱盖、后舱、车炮分件裁边，界面图也从这里取。"""
from pathlib import Path
import json, math
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from brush import Canvas, spline

ROOT = Path(__file__).resolve().parents[2]
Q = .88
parts = {}
rust = (96, 59, 38)
iron = (79, 76, 69)
dark = (42, 40, 37)
bolt = (138, 129, 105)
yellow = (169, 142, 85)
white = (205, 194, 152)
paint = [(154,132,87), (99,109,77), (103,110,81), (161,143,103)]
spec = dict(panther=(81,80,243,-36,127,-91,58), t54=(84,71,272,-24,117,-90,51),
            kv2=(79,92,169,-37,171,-93,71), m1a2=(102,76,284,-24,126,-116,60))
def tone(c,k):
    return np.asarray(c)*k

class Metal:
    def __init__(self,box,seed=1,s=2.35):
        c=self.c=Canvas(box,s,seed)
        self.rng=c.rng
        # 连续漆面跨过焊缝，同一块钢板的锈斑不随铆钉重新取样。
        a,b,f=c.noise(7,seed),c.noise(2.3,seed+1),c.noise(.8,seed+3)
        self.noise=.053*a+.054*b+.064*f
        self.wear=np.clip((a+.81*b+.56*f-1.92)*1.15,0,.83)
        self.chip=np.clip((f+.65*b-1.88)*.77,0,.56)
    def poly(self,P,col,r=1.6,roundness=0,shadow=.54,worn=1,fade=0):
        c=self.c.crop([P],pad=4)
        # 原点总是落在像素上，切小窗避免为每颗铆钉分配整幅图。
        x,y=np.rint([(c.x0-self.c.x0)*c.S,(c.y0-self.c.y0)*c.S]).astype(int)
        a=np.s_[y:y+c.H,x:x+c.W]
        m=c.mask(P,k=2)
        if not m.any(): return
        z=nd.distance_transform_edt(m>.32)/c.S
        z=np.minimum(z,r)*.78+roundness*np.sqrt(z)
        nx,ny,nz=c.normal(z,.43)
        L=c.light((-nx,ny,nz),key=1.02,amb=1.25,rim=.53)
        spec=np.maximum(0,(-nx*.31-ny*.62+nz*.717))**17
        Y=(c.Y-c.Y.min())/max(1,c.y1-c.y0)
        base=np.array(col)/255*(1+self.noise[a]+fade*(.54-Y))[...,None]
        if worn:
            w=self.wear[a][...,None]*worn
            base=base*(1-w)+w*np.array(rust)/255
            base*=1-self.chip[a][...,None]*.68*worn
        if shadow:c.under(m,1,1.7,1.15,shadow)
        c.over(base*L+.12*spec[...,None],m)
    def rect(self,x,y,w,h,c,r=1.35,**kw):
        self.poly([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],c,r,**kw)
    def oval(self,x,y,rx,ry,c,r=1.3,**kw):
        t=np.linspace(0,2*math.pi,36)
        self.poly(np.c_[x+rx*np.cos(t),y+ry*np.sin(t)],c,r,**kw)
    def line(self,x,y,X,Y,w,c,**kw):
        a=math.atan2(Y-y,X-x)
        u,v=math.sin(a)*w/2,math.cos(a)*w/2
        self.poly([(x+u,y-v),(X+u,Y-v),(X-u,Y+v),(x-u,y+v)],c,w*.6,**kw)
    def rivets(self,x,y,n,d,r=1.5,c=bolt):
        for i in range(n):self.oval(x+d*i,y,r,r,c,r,shadow=.7)
    def weld(self,x,y,X,Y):
        self.line(x,y,X,Y,2.5,dark)
        for t in np.arange(0,1,2.5/max(3,math.hypot(X-x,Y-y))):
            self.oval(x+(X-x)*t,y+(Y-y)*t,1.25,1.3,tone(bolt,self.rng.uniform(.63,1.1)),shadow=0)
    def stamp(self,x,y,st,h=17):
        c=self.c
        font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',int(h*c.S))
        m=Image.new('L',(c.W,c.H))
        ImageDraw.Draw(m).text(((x-c.x0)*c.S,(y-c.y0)*c.S),st,font=font,anchor='mm',fill=205)
        val=np.asarray(m)/255*(1-self.wear)*np.clip(.8+self.noise*3,0,1)
        c.over(np.full((c.H,c.W,3),[.85,.81,.69]),val*c.a)
    def result(self,name,f=Q):
        c=self.c
        im=c.image().resize((round(c.W*f/c.S),round(c.H*f/c.S)),Image.Resampling.LANCZOS)
        a,b,e,d=im.getbbox()
        parts[name]=im.crop((a,b,e,d)),round(-c.x0*f-a,2),round(-c.y0*f-b,2)

def track(m,x,y,n):
    for i in range(n):
        a=x+11*i
        m.rect(a,y-2,9.8,26,iron,2,shadow=.84)
        m.rect(a+2,y+2,6,14,dark)
        m.rect(a-1,y+7,12,4,(107,96,75))
        for v in [1,19]:m.oval(a+5,y+v,2,1.9,bolt)
        m.line(a+2,y+23,a+9,y+23,1.5,rust)
def scars(m,L):
    for x,y,r in L:
        m.oval(x,y,r*1.32,r,iron,shadow=.35)
        m.oval(x+.55,y+1,r*.93,r*.77,(164,139,106),shadow=0)
        m.oval(x,y-.38,r*.87,r*.72,(43,35,28),shadow=0)
        for i in range(4):
            a=m.rng.uniform(0,6.28)
            m.line(x+r*math.cos(a),y+r*math.sin(a),x+1.65*r*math.cos(a),y+1.65*r*math.sin(a),.75,rust,shadow=0)
def hatch(m,x,y,c):
    m.oval(x,-y+7,34,10,dark)
    m.rect(x-31,-y-1,62,9,tone(c,.85),2)
    m.oval(x,-y,32,9,tone(c,1.3))
    m.oval(x,-y,27,7,(24,20,16))
    for a in [-24,-10,8,23]:m.rect(x+a-3,-y+6,7,4,iron)
def barrel(name,j,c,L):
    m=Metal((-30,-42,310,42),31+j)
    r=[6.6,7.6,11.5,8.3][j]
    m.poly([(-17,-r-2),(L,-r*.78),(L,r*.78),(-17,r+2)],c,7,1.9,fade=.36)
    m.rect(-10,-r-6,43,2*r+12,tone(c,.93),6,roundness=1.2)
    m.rect(26,-r-6,6,2*r+12,iron,2.2)
    if j==0:
        m.rect(L-29,-9,28,18,tone(c,.8),3,roundness=.9)
        for v in [L-24,L-11]:
            m.oval(v,0,4,5,dark)
            m.rect(v-2,-9,2,17,tone(c,1.07))
    elif j==1:
        for v in [49,53,105,164]:m.rect(v,-9,2.4,18,iron)
        m.rect(L-49,-9.2,33,18.4,tone(c,1.07),4,roundness=1)
    elif j==2:
        m.rect(11,-18,76,36,c,6,roundness=.95)
        m.rect(17,9,59,14,iron,4)
        for v in [19,74,L-6]:m.rect(v,-14,6,28,iron,2)
    else:
        for a,b in [(40,42),(86,84),(173,76)]:
            m.rect(a,-10,b,20,tone(c,.85),6,roundness=1.3)
            m.rect(a+b-4,-10.4,5,20.8,iron)
        m.rect(97,-14,46,28,c,6,roundness=1)
        m.rect(L-15,-10,11,20,dark,2)
        m.rect(L-14,-15,8,6,iron)
    m.rect(L-4,-r-2,5,2*r+4,iron,2)
    m.oval(L,0,1.7,r,(27,24,21))
    m.result(name+'g')

def turret(name,j,geo):
    x,y,L,h,v,b,t=geo
    c=paint[j]
    m=Metal((-145,-210,145,22),71+j)
    m.oval(0,-9,87,16,dark)
    m.rect(-83,-28,166,21,iron,4,fade=.5)
    m.oval(0,-24,86,15,tone(c,.83))
    m.rivets(-75,-12,11,15,1.8)
    if j==0:
        m.poly([(-101,-57),(-77,-118),(52,-118),(84,-100),(91,-45),(68,-18),(-77,-22)],c,3,fade=.37)
        m.poly([(-77,-118),(62,-118),(82,-104),(-80,-102),(-101,-57)],tone(c,1.24),2)
        m.poly([(-97,-56),(-81,-102),(61,-103),(70,-32),(-81,-26)],c,2,fade=.4)
        m.weld(-78,-103,58,-103); m.weld(56,-99,66,-33)
        m.line(-60,-108,-56,-117,4,iron);m.line(-56,-117,-28,-117,3,iron)
        track(m,-76,-60,4)
        m.stamp(7,-73,'214',23)
        scars(m,[(44,-89,3.6),(27,-45,3),(-36,-79,2.5)])
    elif j==1:
        m.poly(spline([(-101,-50),(-82,-88),(-51,-106),(10,-110),(61,-95),(95,-70),(82,-27),(-28,-22),(-88,-26)],close=True),c,6,4.6,fade=.54)
        m.oval(10,-104,31,8,tone(c,1.15))
        m.rect(34,-119,13,15,iron)
        m.line(-78,-78,32,-83,3.5,(150,146,115))
        for q in [-76,-35,30]:m.line(q,-76,q,-68,3,iron)
        track(m,10,-57,4);m.stamp(-30,-55,'607',21)
        scars(m,[(47,-76,3.6),(-56,-42,4)])
    elif j==2:
        m.poly([(-105,-49),(-101,-149),(-83,-164),(61,-164),(88,-147),(93,-34),(67,-16),(-80,-19)],c,3,fade=.28)
        m.poly([(-100,-149),(-83,-164),(61,-164),(88,-147)],tone(c,1.34),1.7)
        m.poly([(58,-148),(87,-146),(92,-37),(60,-30)],tone(c,.75),2)
        m.weld(-98,-148,58,-148);m.weld(58,-147,60,-33)
        m.rect(-79,-136,29,9,iron);m.rect(-74,-132,20,3,dark)
        m.rect(8,-134,29,8,tone(c,1.25));m.rect(12,-130,19,3,dark)
        m.rivets(-85,-142,10,14)
        m.stamp(-20,-99,'52',31)
        m.line(-63,-77,34,-78,3,iron)
        track(m,-43,-55,7)
        scars(m,[(28,-94,4),(-75,-109,5),(-64,-112,2.8),(44,-65,3.5)])
    else:
        m.poly([(-123,-102),(-72,-117),(38,-115),(112,-86),(103,-44),(58,-19),(-97,-27),(-121,-51)],c,2,fade=.48)
        m.poly([(-124,-102),(-74,-118),(39,-117),(113,-86),(36,-96)],tone(c,1.3),2)
        m.poly([(34,-96),(112,-86),(103,-44),(62,-31),(33,-46)],tone(c,.86),3,fade=.43)
        m.line(39,-90,65,-39,4,tone(c,1.25))
        for q in [-119,-80,-41]:
            m.rect(q,-97,37,39,tone(c,.86),2)
            m.line(q+3,-92,q+33,-92,2,iron);m.rivets(q+6,-64,3,12)
        m.rect(7,-140,29,24,tone(c,.82));m.rect(10,-136,22,12,dark)
        m.rect(12,-134,16,5,(86,116,118));m.rect(-93,-128,22,13,iron)
        for q in [-104,-83]:m.line(q,-112,q-9,-182,1.5,iron)
        for i in range(4):m.line(42+6*i,-67,39+6*i,-81,5,iron)
        track(m,-78,-53,5);m.stamp(-19,-77,'B12',15)
        scars(m,[(20,-51,2),(73,-55,3.6)])
    # 外置炮盾包住炮耳，管根回缩不露出断口。
    m.rect(x-17,-y-26,32,54,tone(c,.8),5,roundness=1.45)
    m.oval(x-8,-y,14,23,c,4,roundness=1.1)
    m.oval(x-8,-y,8,12,iron)
    m.oval(x-8,-y,4,5,bolt)
    hatch(m,h,v,c)
    m.rect(b-8,-t-16,26,32,iron,2)
    m.rect(b-5,-t-11,21,22,(22,20,18))
    m.result(name+'b')
    for opened in (False,True):
        m=Metal((-46,-64,46,19),29+j)
        if opened:
            m.poly([(-32,4),(-37,-34),(-30,-46),(-21,-43),(-20,-3)],tone(c,.92),3)
            m.oval(-29,-24,6,18,iron);m.rect(-33,-2,12,7,iron)
        else:
            m.oval(0,0,30,8,c,3,roundness=1)
            m.line(-9,-4,-8,-10,2.5,iron);m.line(8,-4,8,-10,2.5,iron);m.line(-8,-10,8,-10,2.5,bolt)
        m.result(name+('Open' if opened else 'Shut'))
    m=Metal((-16,-23,23,23),8+j)
    m.rect(-7,-14,24,28,c,3);m.rect(-10,-8,5,16,iron)
    m.line(5,-8,5,6,3,bolt)
    m.result(name+'Tail')
    barrel(name,j,c,L)

def plinth():
    m=Metal((-156,-72,133,56),27)
    m.poly([(-150,10),(-102,-46),(117,-46),(101,38),(-151,38)],(131,126,116),2,fade=.55)
    m.poly([(-151,20),(-106,-57),(128,-57),(101,19)],(176,168,149),3)
    m.poly([(101,19),(128,-57),(128,-38),(101,38)],(100,94,87),2)
    m.poly([(-114,14),(-86,-49),(103,-49),(82,14)],iron,2,shadow=.8)
    m.oval(0,-10,83,22,(55,50,46))
    m.oval(0,-11,76,18,(94,84,67))
    m.rivets(-106,11,12,16,2)
    for x in [-145,-113]:
        m.rect(x,-15,30,33,(107,96,60),2)
        m.rect(x-1,-18,32,7,(136,118,78))
        for i in [4,22]:m.rect(x+i,-16,3,31,iron)
        m.line(x+11,-4,x+18,-4,2,yellow)
    m.result('plinth')

# 车厢的坐标直接用战场单位，车轮最低处为 0。先画远侧车轮和连接器。
rail=(111,109,89)
def wagon(m,w,c,axles=2,engine=False):
    l=-w/2
    m.rect(l,-18,w,8,dark)
    for d in [-1,1]:
        for j in range(axles):
            x=d*(w/2-18-14*j)
            m.oval(x,-7,7.8,7.8,iron,1.5)
            m.oval(x,-7,5.9,5.9,dark)
            m.oval(x,-7,3,3,tone(iron,1.2))
        m.rect(d*w*.28-19,-12,38,4,iron)
        m.rect(d*w*.28-14,-9,28,2.8,dark)
    m.rect(l+3,-23,w-6,7,c,1.5,fade=.43)
    m.rect(l+5,-17,w-10,3,iron)
    for x in np.arange(l+8,-l-7,15):m.rect(x,-20,2,6,iron)
    if not engine:
        m.poly([(l+4,-22),(l+10,-39),(-l-10,-39),(-l-4,-22)],c,1.4,fade=.43)
        m.poly([(l+6,-37),(l+14,-43),(-l-8,-43),(-l-5,-37)],tone(c,1.3))
        for x in np.arange(l+16,-l-10,24):
            m.rect(x,-37,1.7,15,tone(c,.84))
            m.rect(x+4,-33,10,4,dark)
            m.line(x+4,-34,x+14,-34,1.25,bolt)
        m.rivets(l+10,-24,int((w-18)/8),8,.85)
def cars():
    for i,(key,w) in enumerate([('bpRear',140),('bpWest',168),('bpEngine',164),('bpEast',168),('bpFront',140)]):
        m=Metal((-w//2-4,-94,w//2+4,4),40+i,4.3)
        c=tone(rail,[1,1.08,.75,1.03,.96][i]); d=-1 if i<2 else 1
        wagon(m,w,c,3 if i==2 else 2,i==2)
        if i==2:
            m.rect(-76,-44,150,25,c,2,fade=.56)
            m.rect(-34,-65,105,33,c,6,roundness=1.6,fade=.38)
            m.rect(-77,-64,47,45,c,2,fade=.55)
            m.poly([(-80,-64),(-77,-72),(-37,-73),(-27,-65)],tone(c,1.16))
            m.rect(-76,-66,46,3,iron)
            for x in [-70,-52]:
                m.rect(x,-60,13,11,dark)
                m.rect(x+1,-59,9,6,(62,58,50))
                m.rect(x+1,-58,5,2,(196,141,78))
                m.rect(x-1,-62,15,3,iron)
            for x in [-71,-36,0,34,66]:
                m.rect(x,-43,2,24,iron)
                m.rivets(x+4,-23,4,4,.72)
            for x in [-17,13]:
                m.rect(x,-72,17,13,c,4)
                m.oval(x+8.5,-72,8.5,3.7,iron)
            for x in [-24,7,39,65]:m.rect(x,-63,3,29,tone(iron,.75))
            m.rect(45,-81,13,20,dark,4,roundness=.8)
            m.rect(42,-82,19,5,iron)
            m.oval(51,-82,9,2.8,dark)
            m.rect(70,-49,7,17,dark,2)
            m.oval(75,-40,3.8,4,(240,171,86))
            m.line(-24,-30,53,-30,2,iron)
            for x in range(-26,58,12):m.rect(x,-29,5,6,dark)
            m.stamp(-55,-35,'BP 44',8)
            m.rect(-68,-13,128,4,(75,44,30))
            m.line(-40,-7,41,-7,2.1,(149,120,86))
            for x in [-41,0,41]:m.oval(x,-7,2.1,2.1,iron)
        else:
            x=9*d if i in (0,4) else 43*d
            m.oval(x,-42,23,4,iron)
            if i in (1,3):
                x=-45*d
                m.rect(x-17,-49,34,9,iron)
                for q in [-13,-7,7,13]:m.rect(x+q,-58,3,13,c)
                m.oval(x,-45,17,4,c)
            else:
                x=-41*d
                m.rect(x-12,-46,22,9,tone(c,.8))
                for q in [-9,-1,6]:m.rect(x+q,-46,2,9,iron)
            m.stamp(0,-28,['81','82','','84','85'][i],8)
            for x in [-w/2+5,w/2-6]:
                m.line(x,-46,x,-18,1.5,iron)
                m.oval(x,-44,1.75,1.8,(166,67,33))
        m.result(key,Q/.33)
    for mm,w,h in [(75,50,15),(105,36,17),(20,24,11)]:
        m=Metal((-27,-23,55,16),mm,5)
        if mm==20:
            for j in range(4):
                y=-6+j*3
                m.line(-6,y,w,y-.5,1.6,iron)
                m.rect(w-4,y-1.6,4,2,bolt)
            m.rect(-12,-5,18,12,rail)
            m.poly([(-9,-12),(4,-10),(8,3),(-7,6)],tone(rail,1.1))
        else:
            m.poly([(-23,6),(-19,-8),(-6,-12),(14,-10),(22,-4),(19,7),(-15,9)],rail,2,fade=.55)
            m.poly([(-19,-8),(-6,-13),(15,-11),(20,-7)],tone(rail,1.32))
            m.rect(-13,-15,11,5,iron)
            m.rect(-13,-16,12,2,bolt)
            m.rect(14,-5,10,11,iron,2,roundness=1)
            m.rect(17,-2,w-17,4 if mm==75 else 5,rail,2,roundness=1.6)
            m.rect(w-5,-3,5,6,iron)
            m.oval(-12,-1,3.5,3.6,iron)
            m.rivets(-6,4,4,5,.8)
        m.result('bp'+str(mm),Q/.33)

def k5():
    m=Metal((-311,-232,498,12),44,2.9)
    for side in (-1,1):
        x=side*197
        m.rect(x-84,-24,168,14,dark)
        for j in range(6):
            u=x-70+j*28
            m.oval(u,-12,12.6,12.6,iron,2)
            m.oval(u,-12,9,9,dark)
            m.oval(u,-12,5,5,bolt,2)
            m.rect(u-7,-27,14,11,iron)
        m.rect(x-86,-37,172,15,rail,2,fade=.62)
        m.rivets(x-76,-31,20,8,1)
        m.rect(x-68,-44,136,9,iron)
    m.rect(-286,-55,573,14,rail,2)
    m.rect(-288,-45,581,4,iron)
    m.poly([(-250,-49),(-162,-76),(-61,-124),(66,-123),(157,-74),(256,-49)],rail,2,fade=.57)
    m.rect(-280,-88,114,35,tone(rail,.8),2,fade=.32)
    m.rect(-273,-97,98,10,iron)
    for x in range(-270,-181,14):m.rect(x,-87,3,32,iron)
    for d in [-1,1]:
        for i in range(5):
            x=d*(62+25*i)
            m.line(x,-103+11*i,x+d*18,-56,5,tone(rail,.87))
        m.line(d*102,-97,d*276,-97,2,iron)
        for i in range(8):m.line(d*(106+24*i),-97,d*(106+24*i),-55,1.8,iron)
    m.line(-156,-67,471,-192,19,rail)
    m.line(-140,-70,138,-125,33,rail)
    m.line(-132,-69,42,-104,44,iron)
    m.line(-120,-83,128,-132,8,bolt)
    for x in [38,54,104,137,206,349,460]:
        y=-98-.2*x
        m.line(x-3,y-13,x+3,y+13,5,iron)
    m.oval(472,-192,4,10,dark)
    m.rect(-39,-122,90,67,rail,5,fade=.45)
    m.oval(9,-96,21,21,iron,3);m.oval(9,-96,15,15,rail,3);m.oval(9,-96,7,7,bolt)
    m.rect(-94,-88,37,31,iron)
    for i in range(6):m.rect(-89+i*5,-84,2.5,20,dark)
    m.stamp(93,-64,'K5 (E)',12)
    m.rivets(-154,-54,41,8,1.25)
    m.result('k5',Q/.33)

def assemble(pieces):
    layers=[]
    for key,x,y,flip in pieces:
        im,ox,oy=parts[key]
        if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);ox=im.width-ox
        layers.append((im,round(x-ox),round(y-oy)))
    l=min(x for im,x,y in layers);t=min(y for im,x,y in layers)
    out=Image.new('RGBA',(max(x+im.width for im,x,y in layers)-l,max(y+im.height for im,x,y in layers)-t))
    for im,x,y in layers:out.alpha_composite(im,(x-l,y-t))
    return out

def pack():
    # 不另存一套枪架图，清单给出合成顺序和锚点。只多存蓝图用的轮廓蒙版。
    ui={}
    for k,(x,y,L,h,v,b,t) in spec.items():
        ui[k]=[[k+'b',0,0,0],[k+'g',x*Q,-y*Q,0],[k+'Shut',h*Q,-v*Q,0],[k+'Tail',b*Q,-t*Q,0]]
    ui['k5']=[['k5',0,0,0]]
    f=Q/.33
    ui['bp44']=[[k,x*f,0,0] for k,x in zip(['bpRear','bpWest','bpEngine','bpEast','bpFront'],[-320,-166,0,166,320])]
    for d in [-1,1]:
        for x,y,mm in [(329,51,75),(209,52,105),(121,52,20)]:ui['bp44'].append(['bp'+str(mm),x*f*d,-y*f,int(d<0)])
    for k,L in ui.items():
        im=assemble(L)
        im.thumbnail((640,360),Image.Resampling.LANCZOS)
        # 晒图上的白线保留铆钉、检修盖、接缝和轮缘。
        a=np.asarray(im.getchannel('A'),float)/255
        l=np.asarray(im.convert('L'),float)*a
        w=nd.gaussian_gradient_magnitude(l,.72)*5+nd.gaussian_gradient_magnitude(a,.77)*345+23*a
        bp=Image.new('RGBA',im.size,(232,243,225,0))
        bp.putalpha(Image.fromarray(np.clip(w,0,244).astype('uint8')))
        parts['b_'+k]=bp,0,0
    width=2048;x=y=2;h=0;F={}
    for k,(im,ox,oy) in sorted(parts.items(),key=lambda v:-v[1][0].height):
        if x+im.width+2>width:x=2;y+=h+4;h=0
        F[k]=[x,y,*im.size,ox,oy];x+=im.width+4;h=max(h,im.height)
    a=Image.new('RGBA',(width,y+h+2))
    for key,(im,ox,oy) in parts.items():a.paste(im,F[key][:2])
    a.save(ROOT/'art/tank.webp',quality=88,method=6,alpha_quality=92)
    (ROOT/'art/tank.json').write_text(json.dumps(dict(w=a.width,h=a.height,q=Q,f=F,ui=ui),separators=(',',':'))+'\n',encoding='utf8')
    print(a.size,(ROOT/'art/tank.webp').stat().st_size)

if __name__=='__main__':
    for j,(key,data) in enumerate(spec.items()):turret(key,j,data)
    plinth();cars();k5();pack()
