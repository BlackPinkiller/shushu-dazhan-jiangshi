"""盐角港的舰炮、反潜炮和舰队。每种炮架的枢轴与战斗和骨架共用。"""
from tank import Metal as BaseMetal, parts, Q, ROOT, tone, iron, bolt, dark, rust, hatch, scars, assemble
from PIL import Image
from brush import spline
import numpy as np
from scipy import ndimage as nd
import math, json

class Metal(BaseMetal):
    def oval(self,x,y,rx,ry,c,r=1.3,roundness=0,**kw):
        super().oval(x,y,rx,ry,c,r,roundness=roundness,**kw)

naval=(137,150,154)
deck=(80,93,98)
chalk=(190,191,177)
black=(29,33,36)
glass=(51,93,103)
gold=(184,140,67)
geo={'b57':(62,78,181,-23,120,-78,53), 'oto76':(72,78,212,-24,137,-88,57),
     'mk45':(86,83,263,-33,143,-100,64), 'ak130':(83,84,250,-38,153,-110,67),
     'mk38':(84,84,216,-34,146,-102,62),'creus':(80,80,236,-28,140,-92,60)}

def plate(m,x,y,w,h,c):
    m.rect(x-1,y-1,w+2,h+2,deck,2)
    m.rect(x,y,w,h,c,2,fade=.12)
    for v in (x+3,x+w-3):
        for u in (y+3,y+h-3):m.oval(v,u,1.2,1.2,bolt,1)
    m.rect(x+w-5,y+h*.42,3,7,iron)
def vent(m,x,y,w,n,c=deck):
    m.rect(x-3,y-3,w+6,n*4+5,c,1.9)
    for j in range(n):
        m.rect(x,y+j*4,w,2,black,.5)
        m.line(x,y+j*4+2,x+w,y+j*4+2,1,tone(c,1.6),shadow=0)
def streak(m,x,y,h):
    for j in range(6):
        dx=m.rng.uniform(-3,4)
        m.line(x+dx,y,x+dx-1,y+h*m.rng.uniform(.18,1),m.rng.uniform(.5,1.4),tone((144,82,46),m.rng.uniform(.72,1.33)),shadow=0)
    m.oval(x,y,3.8,1.8,rust,shadow=.2)
def turntable(m,w,c):
    for y,r,k in [(-5,1,.46),(-10,1,.83),(-15,.97,.5),(-21,.94,.83),(-25,.94,1.1)]:
        m.oval(0,y,w*r,12,tone(c,k),3,roundness=.48,fade=.18)
    for t in np.linspace(-1.28,1.28,15):
        m.oval(w*.96*math.sin(t),-13+10*math.cos(t),1.4,1.85,bolt,1)
def socket(m,name,g,c):
    x,y,L,h,v,b,t=g
    hatch(m,h,v,c)
    m.rect(b-6,-t-16,26,32,deck,2)
    m.rect(b-4,-t-12,21,23,black)
    m.result(name+'b')
    for op in (0,1):
        l=Metal((-47,-65,44,21),134+v+op)
        if op:
            l.poly([(-28,3),(-38,-33),(-36,-45),(-25,-48),(-17,-5)],c,3)
            l.oval(-28,-25,6,18,deck,3)
            l.oval(-28,-23,3,13,iron,1)
            l.rect(-34,-3,14,7,iron)
        else:
            l.oval(0,1,31,8,tone(c,.73),3)
            l.oval(0,-2,30,7,c,2,roundness=.86)
            for a in (-8,8):l.line(a,-2,a,-9,2.5,deck)
            l.line(-9,-9,9,-9,2.6,iron)
        l.result(name+('Open' if op else 'Shut'))
    l=Metal((-19,-24,25,24),v)
    l.rect(-8,-14,23,28,c,3);l.rect(-10,-8,5,16,deck)
    l.rect(-2,-8,8,13,iron);l.line(1,-7,1,4,2.6,bolt)
    l.result(name+'Tail')
def mount38(m,c):
    m.poly([(-111,-38),(-110,-120),(-80,-146),(24,-145),(73,-119),(96,-94),(93,-32),(66,-20),(-78,-20)],c,3,.57,fade=.39)
    m.poly([(-109,-119),(-79,-146),(25,-145),(74,-118),(45,-111),(-76,-110)],tone(c,1.19),2)
    m.poly([(45,-111),(76,-118),(96,-95),(93,-32),(56,-28)],tone(c,.79),2)
    m.weld(-79,-108,44,-110);m.weld(43,-110,56,-29)
    m.rect(-102,-144,26,15,deck);m.oval(-90,-145,14,4,c)
    for u in (-93,-82):m.rect(u,-141,7,6,black,1)
    m.line(-102,-127,-104,-48,2,deck);m.line(-91,-128,-93,-48,2,deck)
    for v in range(-122,-45,9):m.line(-102,v,-92,v,1.8,deck)
    plate(m,-70,-98,43,57,c);plate(m,-19,-96,47,25,tone(c,.95))
    m.oval(-45,-68,9,9,deck);m.line(-53,-69,-39,-69,2.4,bolt)
    vent(m,-58,-121,30,2);vent(m,5,-132,21,3)
    m.rect(13,-158,24,17,deck);m.rect(17,-154,15,6,glass)
    m.line(-32,-104,-30,-36,1.4,deck);m.rivets(-67,-37,9,13,1.4)
    m.rect(61,-120,29,72,deck,3);m.rect(68,-112,19,61,black,3)
    for x,y in [(-56,-113),(-31,-94),(35,-74)]:streak(m,x,y,25)
def compact100(m,c):
    m.poly(spline([(-99,-47),(-92,-100),(-68,-127),(-30,-139),(20,-136),(63,-116),(89,-88),(96,-53),(77,-24),(-67,-22)],close=True),c,9,4.3,fade=.54)
    m.poly([(-97,-55),(-79,-43),(3,-37),(88,-48),(79,-30),(32,-20),(-65,-22),(-93,-32)],tone(c,.86),4,.75,fade=.27)
    for x in range(-79,80,11):m.oval(x,-31-.0011*x*x,1.45,1.74,deck)
    for a in range(-78,60,7):
        m.line(a,-111+.002*a*a,a+7,-111+.002*(a+7)**2,1.54,tone(c,.67))
    m.oval(-40,-79,23,29,deck,2);m.oval(-40,-79,21,27,tone(c,.93),3,1)
    m.rect(-52,-82,24,5,iron);m.oval(-40,-80,4,4,bolt)
    vent(m,-53,-123,26,2,tone(c,.79))
    m.oval(26,-116,15,10,deck,3);m.oval(28,-117,11,7,glass,2)
    m.line(23,-120,31,-121,2,chalk);m.rect(-4,-98,31,5,tone(c,.77))
    m.rivets(-1,-95,4,8,1.21);streak(m,-68,-85,23);streak(m,38,-69,18)
def shipBarrel(n,c,L):
    m=Metal((-50,-38,265,41),648+L)
    if n=='mk38':
        m.poly([(-26,-9),(L,-5.4),(L,5.4),(-26,9)],deck,5,1.83,fade=.44)
        m.rect(-28,-11,64,22,tone(c,.76),5,roundness=1.4)
        m.rect(29,-9,56,18,tone(c,.69),5,roundness=1.2)
        for x in (-17,5,28,81):m.rect(x,-10,4,20,iron)
        m.line(-18,-8,41,-8,2.5,naval);m.oval(-9,0,6,7,iron)
    else:
        m.poly([(-23,-9),(L,-4.54),(L,4.54),(-23,9)],tone(c,.64),5,1.86,fade=.51)
        m.rect(-23,-20,51,40,deck,6,roundness=1.2)
        for x in (-15,-7,1,9,17):m.rect(x,-19,6,38,iron,3,roundness=.8)
        m.rect(23,-11,85,22,tone(c,.93),6,roundness=1.51)
        for u in (28,55,102,109):m.rect(u,-12,4,24,deck,2)
        m.line(19,13,113,9,3,iron);m.line(113,9,125,5,3,iron)
        m.rect(L-26,-7,25,14,deck,3,roundness=1.3)
    m.rect(L-4,-7,5,14,iron);m.oval(L,0,1.6,5.7,black);m.result(n+'g')
def shipgun(n,j,g):
    x,y,L,h,v,b,t=g
    m=Metal((-146,-202,134,26),133+j)
    c=[(146,154,152),chalk,(151,158,160),(119,133,137),(132,143,147),(182,186,178)][j]
    turntable(m,-b-4,c)
    if n=='mk38':mount38(m,c)
    elif n=='creus':compact100(m,c)
    elif j==0:
        m.poly([(-80,-36),(-70,-82),(-46,-112),(-12,-120),(27,-113),(61,-92),(76,-46),(55,-21),(-58,-22)],c,8,2.6,fade=.31)
        m.poly([(-76,-40),(-58,-86),(-41,-101),(-15,-103),(24,-99),(54,-81),(69,-43),(54,-25),(-57,-24)],tone(c,.92),5,1.65,fade=.3)
        m.line(-69,-38,53,-35,2.4,deck)
        plate(m,-44,-76,25,31,c)
        m.oval(15,-89,9,8,deck);m.oval(16,-90,5,4,glass)
        vent(m,-36,-92,18,2)
    elif j==1:
        # 低圆顶的铸造弧线与外面的玻璃钢罩各有一圈接缝。
        m.oval(-1,-66,93,74,c,8,4.3,fade=.49)
        m.oval(0,-38,89,23,tone(c,.78),4,1,fade=.45)
        m.poly([(-93,-60),(-87,-92),(-76,-110),(-59,-124),(-32,-134),(5,-135),(35,-130),(60,-115),(79,-95),(87,-68),(83,-48),(57,-31),(-63,-30),(-86,-40)],c,11,3,fade=.42)
        m.line(-72,-44,49,-41,1.8,deck)
        plate(m,-58,-87,27,35,c)
        vent(m,-48,-106,30,2,tone(c,.74))
        for z in [-.6,-.3,0,.3,.6]:m.oval(88*math.sin(z),-39-6*z*z,1.3,1.5,iron)
        for p in [(-45,-86,28),(35,-74,25),(-22,-36,16)]:streak(m,*p)
    else:
        P=[(b,-37),(b+14,-110),(b+48,-v),(25,-v+2),(x,-y-21),(x+15,-43),(65,-21),(-76,-21)]
        if j==3:P=[(b,-30),(b,-129),(-86,-151),(24,-153),(78,-133),(97,-95),(96,-37),(69,-21),(-86,-21)]
        m.poly(P,tone(c,.88),4,1.2,fade=.26)
        m.poly([P[1],P[2],P[3],P[4],(44,-v+33),(b+35,-v+31)],tone(c,1.19),3,fade=.16)
        m.poly([(b+10,-38),(b+35,-v+31),(44,-v+33),(74,-46),(54,-28),(b+21,-28)],c,3,.28,fade=.21)
        m.line(b+35,-v+31,b+19,-31,1.9,deck)
        m.weld(b+26,-31,53,-30)
        if j==3:
            for a in [-64,-25,14]:plate(m,a,-111,34,35,tone(c,.95))
            vent(m,-66,-65,26,5)
            m.rect(13,-149,29,15,deck);m.rect(16,-146,21,6,glass)
            for a in [-100,-83]:m.line(a,-121,a-4,-174,2,iron)
            m.line(-104,-168,-87,-168,2,deck)
        else:
            plate(m,-56,-93,37,53,c)
            m.rect(-46,-79,18,5,iron);m.rivets(-39,-105,6,13)
            m.line(37,-108,52,-47,1.6,deck)
            m.line(-59,-116,-35,-136,3,tone(c,1.25))
        streak(m,b+32,-106,33);streak(m,41,-65,20)
    m.rivets(-32,-27,7,10,1.35,deck)
    scars(m,[(28,-55,3.3),(38,-62,2.1),(-14,-74,2.1)])
    m.stamp(4,-57,['57','76','45','130','52','100'][j],17)
    m.rect(x-21,-y-27,31,54,deck,5,roundness=1.3)
    m.oval(x-13,-y,16,26,tone(c,.87),4,1.4)
    m.oval(x-10,-y,10,17,iron,3)
    socket(m,n,g,c)
    if j>=4:return shipBarrel(n,c,L)
    m=Metal((-42,-38,304,39),146+j)
    r=[4.2,5.8,7,7.8][j]
    m.poly([(-14,-r-1),(L,-r*.72),(L,r*.72),(-14,r+1)],tone(c,.76),5,1.8,fade=.5)
    m.rect(-18,-r*2.4,47,4.8*r,c,5,roundness=1)
    m.rect(15,-r*1.57,L*.35,3.14*r,tone(c,.86),4,roundness=.9)
    for u in [22,30,L*.35+12,L*.58,L-7]:
        f=1.82 if u<L*.5 else 1.18
        m.rect(u,-r*f,4,2*r*f,deck,1.55)
    if j==3:
        m.line(8,-11,97,-9,4,deck)
        for i in range(4):m.rect(57+i*6,-15,3,27,iron)
    if j==0:m.rect(L-22,-6,20,12,deck,3,roundness=.6)
    m.rect(L-4,-r*1.1,5,r*2.2,iron);m.oval(L,0,1.8,r*.94,black)
    m.result(n+'g')
def stand(m,c):
    turntable(m,69,c)
    m.poly([(-55,-20),(-30,-69),(-5,-83),(21,-83),(51,-18)],c,4,1,fade=.3)
    m.rect(-33,-36,65,15,deck,2);m.rivets(-26,-30,6,10)
    m.rect(-73,-67,26,18,deck,2);m.rect(-70,-65,17,9,glass)
    m.line(-53,-49,-42,-18,6,iron)
    m.line(-45,-49,-17,-32,5,deck)
    m.oval(-68,-48,11,10,iron,3)
    m.oval(-68,-48,7,6,deck)
    m.line(-71,-49,-77,-45,3,bolt)
def depth():
    for n,j,x,y in [('hedge',0,10,65),('rbu',1,11,79)]:
        m=Metal((-128,-146,109,22),200+j)
        stand(m,[deck,naval][j])
        m.oval(x,-y,24,23,deck,3,1)
        m.result(n+'b')
    m=Metal((-70,-101,115,89),210)
    # 四排、每排六杆。战斗中装好的弹头与杆架分开提交。
    m.rect(-42,-64,23,132,deck,4,roundness=.6)
    m.rect(-30,-60,28,123,(108,119,104),4,roundness=.76)
    for j in range(4):
        a=Metal((-55,-103,118,90),221+j)
        for i in range(6):
            y=-60+i*21+j*3
            x=-23+j*23
            m.rect(x-6,y-5,18,10,(118,122,104),2)
            m.line(x+5,y,x+27,y-5,3.5,(104,109,102))
            m.oval(x+27,y-5,2.3,2.6,bolt)
            a.poly([(x+7,y-5),(x+24,y-10),(x+33,y-9),(x+37,y-6),(x+32,y-2),(x+9,y+4)],(88,98,76),3,1.1,fade=.35)
            a.line(x+29,y-9,x+30,y-2,2.5,gold)
            a.rect(x+5,y-6,4,12,iron)
        a.result('hedgeRow'+str(j))
    m.oval(-22,0,16,20,deck,3,1);m.oval(-22,0,9,11,bolt)
    m.result('hedgeg')
    m=Metal((-115,-130,135,118),245)
    m.oval(-4,0,55,68,deck,4,1);m.oval(-5,0,44,58,iron,4)
    # 远侧先画，近侧衬圈压在其上，留下马蹄口与耳轴之间的空隙。
    tubes=[(52+46*math.cos(t),70*math.sin(t)) for t in np.linspace(-2.46,2.46,12)]
    for x,y in sorted(tubes):
        t=math.atan2(y/70,(x-52)/46)
        back=-max(13,math.sqrt(max(0,70**2-y*y)))
        m.line(back,y+8,x-3,y+8,4,dark)
        m.rect(back,y-11,x-back,22,tone(naval,.89+.16*math.cos(t)),4,roundness=2,fade=.51)
        for u in [back+2,(back+x)*.5,x-25,x-7]:m.rect(u,y-12,5,24,deck,2.3)
    for x,y in tubes:
        m.oval(x,y,8.5,12,tone(naval,1.22),2.5)
        m.oval(x+1,y,6,9,black,2.4)
        m.oval(x+2,y+1,3,6,(38,42,47),1)
    m.oval(-14,2,32,29,deck,4,1)
    m.oval(-13,0,23,21,naval,4,1)
    m.oval(-13,0,11,11,iron,3)
    m.rivets(-27,13,4,9)
    m.result('rbug')
def iowa():
    m=Metal((-373,-228,383,28),295,1.55)
    c=(132,145,150)
    m.poly([(-350,-49),(105,-48),(356,-64),(330,-18),(303,1),(-303,1),(-347,-16)],(74,85,92),4,.8,fade=.44)
    m.poly([(-335,-16),(331,-20),(304,0),(-305,0)],(109,59,48),2)
    m.poly([(-348,-50),(-315,-65),(268,-73),(362,-65),(125,-43),(-338,-42)],(146,135,109),3)
    m.line(-344,-45,353,-64,3,deck)
    for i in range(41):
        x=-316+i*15
        m.oval(x,-32-x*.026,2,2,black)
        if i%6==0:streak(m,x,-39-x*.026,14)
    for x,w,h in [(-218,405,25),(-162,312,28),(-125,237,36)]:
        m.rect(x,-60-h,w,h,c,3,fade=.34);m.rect(x-4,-61-h,w+8,4,deck)
    for x in (-120,-27):
        m.rect(x,-146,42,62,deck,6,roundness=2,fade=.28)
        m.rect(x-3,-147,48,13,black,3);m.oval(x+21,-148,25,7,deck)
        for j in range(4):m.line(x+7+9*j,-134,x+7+9*j,-91,2,iron)
    for x,top in [(48,-167),(-69,-131)]:
        for i in range(4):
            w=82-i*10;y=-93-i*17
            m.rect(x-w/2,y-16,w,18,c,3)
            for k in range(int(w/10)-1):m.rect(x-w/2+6+10*k,y-12,6,5,black)
            m.rect(x-w/2-4,y-3,w+8,4,deck)
            if y-15<top:break
        m.line(x,top,x,-86,7,deck);m.line(x-27,-93,x,top-35,3,deck);m.line(x+29,-93,x,top-35,3,deck)
        m.line(x,top-45,x,top+10,4,deck);m.line(x-29,top-20,x+29,top-20,3,deck)
        m.rect(x-17,top-44,34,15,iron,1)
        for u in range(-12,15,6):m.line(x+u,top-43,x+u,top-31,1.3,naval)
    for x in (-170,-132,-90,-46,0,52,96):
        m.rect(x-10,-79,20,14,deck,2)
        m.line(x-8,-80,x+17,-88,2.5,iron)
        m.rect(x-7,-76,11,4,black)
    for x in range(-205,223,18):
        m.line(x,-65,x,-56,1.4,deck)
    m.line(-210,-65,211,-65,1.4,iron)
    for x in (-190,-135,95):
        m.line(x,-84,x,-139,2,iron)
        m.line(x-16,-116,x+11,-116,1.5,iron)
    for x,X in [(-190,-69),(-69,48),(48,95)]:
        m.line(x,-139 if x<-120 else -168,X,-137 if X>70 else -166,1.2,deck)
    for x,y,dir in [(-250,-62,-1),(157,-88,1),(243,-68,1)]:
        m.oval(x,y-4,43,10,deck)
        m.poly([(x-42,y-5),(x-38,y-30),(x+20,y-35),(x+42,y-21),(x+42,y-5)],c,4,.8,fade=.4)
        for i in range(3):
            x0=x+dir*(21-4*i);y0=y-24+7*i
            m.line(x0,y0,x0+dir*94,y0-21,5,iron)
            m.line(x0,y0,x0+dir*29,y0-6.5,7,deck)
        m.rivets(x-29,y-8,7,9,1.4)
    m.stamp(280,-38,'61',15)
    m.result('iowa')
def atlas(name,ui):
    for n,seq in ui.items():
        im=assemble(seq)
        im.thumbnail((640,300),Image.Resampling.LANCZOS)
        a=np.asarray(im.getchannel('A'),float)/255
        l=np.asarray(im.convert('L'),float)*a
        w=nd.gaussian_gradient_magnitude(l,.72)*5+nd.gaussian_gradient_magnitude(a,.77)*345+23*a
        bp=Image.new('RGBA',im.size,(232,243,225,0))
        bp.putalpha(Image.fromarray(np.clip(w,0,244).astype('uint8')))
        parts['b_'+n]=bp,0,0
    def fit(width):
        x=y=2;h=0;F={}
        for k,(im,ox,oy) in sorted(parts.items(),key=lambda v:-v[1][0].height):
            if x+im.width+2>width:x=2;y+=h+4;h=0
            F[k]=[x,y,*im.size,ox,oy];x+=im.width+4;h=max(h,im.height)
        return width,y+h+2,F
    w,h,F=min((fit(i) for i in range(832,2049,32)),key=lambda q:q[0]*q[1])
    a=Image.new('RGBA',(w,h))
    for key,(im,ox,oy) in parts.items():a.paste(im,F[key][:2])
    file=ROOT/'art'/(name+'.webp')
    a.save(file,quality=88,method=6,alpha_quality=92)
    file.with_suffix('.json').write_text(json.dumps(dict(w=w,h=h,q=Q,f=F,ui=ui),separators=(',',':'))+'\n',encoding='utf8',newline='\n')
    print(name,w,h,file.stat().st_size)
def unit(n,x,y,L,h,v,b,t):
    seq=[[n+'b',0,0,0],[n+'g',x*Q,-y*Q,0]]
    if n in ('ak130','mk38'):
        seq[1][2]+=10*Q
        seq.insert(1,[n+'g',(x-9)*Q,(-y-10)*Q,0])
    if v:seq.extend([[n+'Shut',h*Q,-v*Q,0],[n+'Tail',b*Q,-t*Q,0]])
    return seq
if __name__=='__main__':
    for j,(n,g) in enumerate(geo.items()):shipgun(n,j,g)
    depth();iowa()
    ui={n:unit(n,*g) for n,g in geo.items()}
    ui['hedge']=unit('hedge',10,65,0,0,0,0,0)+[['hedgeRow'+str(j),10*Q,-65*Q,0] for j in range(4)]
    ui['rbu']=unit('rbu',11,79,0,0,0,0,0)
    ui['iowa']=[['iowa',0,0,0]]
    atlas('navy',ui)
