"""白水坝。激光炮共用双轴座架，外露镜头和铁芯导轨独立俯仰。"""
from navy import Metal, Q, tone, deck, iron, dark, black, naval, bolt, glass, gold, chalk, plate, vent, stand, socket, scars, streak, turntable, unit, atlas
import math
import numpy as np

ice=(145,158,167)
blue=(72,94,108)
bluegray=(101,119,128)
rubber=(44,46,47)
tan=(154,140,101)
def cable(m,P,w=5):
    for a,b in zip(P,P[1:]):m.line(*a,*b,w,rubber,shadow=.45)
    for x,y in P[1:-1]:m.oval(x,y,w*.52,w*.52,rubber,1,shadow=0)
    for a,b in zip(P,P[1:]):m.line(a[0],a[1]-w*.19,b[0],b[1]-w*.19,w*.19,(105,100,90),shadow=0)
def cabinet(m,x,y,w,h,c):
    m.rect(x,y,w,h,tone(c,.72),3)
    m.poly([(x,y),(x+7,y-6),(x+w+6,y-6),(x+w,y)],tone(c,1.2),2)
    m.poly([(x+w,y),(x+w+6,y-6),(x+w+6,y+h-7),(x+w,y+h)],tone(c,.51),1)
    plate(m,x+3,y+3,w-6,h-7,c)
    vent(m,x+11,y+10,w-22,4,bluegray)
    m.rect(x+9,y+h-22,w-19,12,blue)
    for j in range(3):m.oval(x+13+j*6,y+h-16,1.6,1.6,[gold,(94,170,147),iron][j])
    m.oval(x+w-7,y+34,2,2,black)
def lens(m,x,y,r):
    for q,c in [(1.3,deck),(1.17,ice),(1.04,black),(.89,blue),(.73,(37,76,91)),(.52,(27,48,56))]:
        m.oval(x,y,q*r*.43,q*r,c,1.74,roundness=.53,fade=.38)
    m.oval(x-r*.11,y-r*.5,r*.104,r*.21,(176,216,221),.6,shadow=0)
    m.oval(x+.12*r,y+.52*r,.09*r,.13*r,(66,133,159),.6)
def optical(name,j,x,y,L):
    c=[(165,164,146),ice][j]
    m=Metal((-148,-160,121,23),349+j)
    stand(m,bluegray)
    m.rect(-29,-68,93,23,iron,4);m.oval(18,-66,48,13,c,4,1.3)
    cabinet(m,37,-75,39,61,bluegray)
    for n in range(3):
        cable(m,[(x+7*n,-y+7),(70+6*n,-90),(78+5*n,-75),(79+n*4,-53),(68+4*n,-31),(68,-29)],4)
    m.poly([(-24,-50),(-15,-y-21),(x+20,-y-23),(x+33,-68),(39,-44)],c,4,1.35,fade=.3)
    m.rect(-4,-y-12,54,55,tone(c,.87),4)
    m.oval(x,-y,29,29,deck,4,.68);m.oval(x,-y,23,23,c,4,1)
    m.rect(-78,-85,36,25,iron,2);m.rect(-74,-81,28,16,black)
    m.rect(-72,-80,23,12,glass)
    m.line(-64,-78,-64,-69,1,(140,174,152))
    m.line(-70,-74,-52,-74,1,(144,168,150))
    m.result(name+'b')
    m=Metal((-93,-80,133,81),361+j)
    if not j:
        m.rect(-49,-32,74,64,c,9,roundness=2,fade=.45)
        m.rect(-26,-20,84,48,tone(c,.89),7,roundness=2,fade=.35)
        m.rect(22,-23,40,50,c,5,roundness=.84)
        for u in [-45,-39,27,53]:m.rect(u,-26,4,55,deck,2)
        m.rect(11,-45,42,22,deck,4,roundness=1.4)
        lens(m,55,-34,8)
        lens(m,L,2,19)
        vent(m,-32,-15,22,5)
    else:
        m.poly([(-59,-30),(-33,-45),(48,-45),(87,-21),(89,25),(64,37),(-44,37),(-58,21)],c,6,1.1,fade=.24)
        m.poly([(-55,-28),(-31,-45),(48,-45),(74,-30)],tone(c,1.21),2)
        m.rect(-48,-29,96,59,tone(c,.86),3)
        plate(m,-36,-23,52,44,c)
        vent(m,-28,-14,27,6)
        for v in [24,34,48]:m.rect(v,-28,5,55,deck,2.4)
        m.rect(58,-32,28,63,bluegray,5,roundness=1.2)
        lens(m,L,-1,24)
        m.rect(10,-58,48,17,deck,3)
        lens(m,57,-50,7)
        m.line(-40,35,56,33,4,iron)
    m.oval(-8,5,17,17,deck,4);m.oval(-8,5,10,10,c,4)
    m.oval(-8,5,4,4,iron,2)
    m.rivets(-35,24,6,12,1.25)
    m.result(name+'g')
def railgun():
    m=Metal((-256,-190,117,24),533)
    c=bluegray
    for k in range(3):
        cabinet(m,-233+43*k,-87-3*k,42,79+3*k,[bluegray,ice,bluegray][k])
    for j in range(4):
        cable(m,[(-211+j*12,-12),(-195+j*12,-5),(-163+j*12,-5),(-132+j*9,-21),(-116+j*10,-59),(-78+j*10,-78)],5)
    turntable(m,89,c)
    m.poly([(-99,-30),(-100,-104),(-62,-126),(15,-126),(73,-107),(80,-41),(49,-20),(-65,-20)],c,6,1.12,fade=.21)
    m.poly([(-96,-104),(-66,-127),(14,-127),(67,-109),(40,-98),(-71,-98)],tone(ice,.9),2)
    m.rect(-76,-97,116,61,bluegray,3)
    plate(m,-68,-92,61,48,ice)
    vent(m,-58,-83,36,7)
    m.rect(1,-88,19,41,deck,2)
    for i in range(6):m.rect(4,-85+i*6,13,3,(122,111,75),1)
    for j in range(3):cable(m,[(-130,-76+7*j),(-112,-96+7*j),(-89,-100+8*j),(-59,-83+j*7)],6)
    m.rivets(-58,-31,9,11)
    m.oval(57,-83,27,33,deck,4);m.oval(57,-83,21,27,ice,5)
    streak(m,-30,-42,13)
    socket(m,'rgun',(71,82,323,-36,130,-99,52),c)
    m=Metal((-51,-53,349,59),547)
    m.rect(-32,-20,178,40,black,4)
    for j in [-1,1]:
        y=j*12
        m.rect(-25,y-7,348,14,bluegray,3,roundness=.67,fade=.47)
        m.rect(41,y-4,277,5,(123,97,71),1.45)
        m.line(6,y-7,319,y-7,2,ice)
    for j,x in enumerate([-12,13,39,65,91,117,147,180,217,258,298,319]):
        h=max(19,32-j*1.4)
        m.rect(x-6,-h,12,2*h,deck,2)
        m.rect(x-4,-h+1,7,h*2-2,ice if j%2==0 else naval,2,roundness=.65)
        for y in [-h+5,h-5]:m.oval(x,y,2,2,iron)
    m.rect(-15,-29,50,59,deck,4)
    m.rect(-10,-25,18,51,c,3)
    for x in [8,17,26]:m.rect(x,-31,5,62,tone(blue,1.22),2.3)
    m.rect(319,-7,6,14,black,1)
    m.result('rgung')
def truck():
    m=Metal((-348,-243,326,33),482,1.85)
    c=tan
    m.rect(-294,-75,554,52,iron,3);m.rect(-319,-61,621,23,deck,3)
    for x in [-213,-95,172]:
        m.oval(x,-39,46,46,rubber,7,roundness=1.6)
        for a in np.arange(0,math.tau,.29):
            u=x+42*math.cos(a);v=-39+42*math.sin(a)
            m.line(u,v,u+5*math.sin(a),v-5*math.cos(a),5,deck)
        m.oval(x,-39,31,31,dark,4);m.oval(x,-39,23,23,c,4,roundness=1)
        for a in np.arange(0,math.tau,.78):m.oval(x+16*math.cos(a),-39+16*math.sin(a),2.6,2.6,iron)
        m.oval(x,-39,10,10,iron)
    m.poly([(65,-83),(65,-187),(173,-190),(205,-175),(244,-127),(268,-116),(272,-69),(230,-65),(209,-95),(138,-94),(124,-65),(65,-65)],c,4,1,fade=.34)
    for u,w in [(81,39),(130,55)]:
        m.rect(u,-172,w,48,iron,2);m.rect(u+4,-168,w-8,38,glass,2)
        m.line(u+7,-159,u+w-10,-165,3,(114,146,149))
    m.poly([(194,-171),(209,-164),(238,-129),(201,-129)],black,2)
    m.line(81,-119,181,-119,3,iron);m.rect(105,-109,19,6,iron)
    m.rect(67,-192,116,9,deck);m.line(91,-190,82,-224,2,iron)
    m.rect(229,-83,65,18,deck);m.rect(242,-104,15,12,chalk)
    vent(m,214,-116,18,4)
    m.rect(-38,-73,104,31,tone(c,.7));plate(m,-26,-66,55,22,c)
    m.rect(-269,-96,278,18,deck)
    m.poly([(-288,-97),(-311,-199),(1,-173),(35,-86)],tone(c,.8),3,fade=.25)
    for n in range(3):
        x=-294+100*n
        m.poly([(x,-191+8*n),(x+92,-183+8*n),(x+107,-104+6*n),(x+14,-112+6*n)],c,3)
        for t in range(6):m.line(x+12+t*13,-186+8*n,x+25+t*13,-113+6*n,4,tone(c,.69))
    m.poly([(-310,-199),(-251,-217),(36,-191),(0,-173)],tone(c,1.2),2)
    for j in range(5):m.line(-284+65*j,-202+5.7*j,-235+65*j,-211+5.7*j,3,deck)
    m.poly([(-312,-199),(-268,-209),(-243,-110),(-291,-96)],tone(c,.56),2)
    for j in range(3):
        for i in range(2):
            x=-299+20*i+7*j;y=-179+29*j-5*i
            m.oval(x,y,10,14,deck,2)
            m.oval(x,y,7.5,11,black,1)
    m.stamp(-121,-129,'M142',17)
    m.result('himars')
optics7=dict(silent=(24,96,62),dragon=(25,104,80),helios=(25,106,84))
rails7=dict(blitz=(66,78,250,-34,124,-92,50),gmr10=(69,80,286,-35,128,-96,51))
def pedestal(n,x,y,c,j):
    m=Metal((-144,-165,155,26),734+j)
    stand(m,c)
    m.oval(18,-58,50,14,deck,4,1);m.oval(18,-64,52,13,c,4,1.3)
    cabinet(m,52,-69,42,59,tone(c,.86))
    for i in range(3):
        cable(m,[(x,-y),(49,-80-i*6),(85+i*5,-86),(106+i*5,-61),(101+i*5,-30),(88,-24)],4)
    if n=='helios':
        m.oval(x,-y+14,57,52,ice,7,4,fade=.3)
        m.rect(-32,-y+16,114,32,ice,4,roundness=.85)
        m.rect(-31,-y+39,112,6,deck);m.rivets(-25,-y+42,10,11)
    else:
        m.poly([(-13,-58),(-10,-y-19),(x+13,-y-25),(x+29,-y-8),(61,-53),(42,-40)],c,5,1.3,fade=.22)
        m.rect(3,-81,44,28,tone(c,.82),3);m.rivets(9,-58,5,8)
    m.oval(x,-y,28,28,deck,4);m.oval(x,-y,22,22,c,4,1)
    m.rect(-79,-83,33,20,blue,2);m.rect(-75,-80,25,12,black)
    for i in range(3):m.line(-73,-78+i*4,-58+i*3,-78+i*4,1.1,(103,167,133))
    m.result(n+'b')
def glasshead(n,x,y,L):
    j=list(optics7).index(n);c=[(129,133,92),(161,161,140),ice][j]
    pedestal(n,x,y,c,j)
    m=Metal((-93,-82,133,81),764+j)
    if n=='silent':
        m.rect(-49,-26,83,54,c,4,roundness=.55,fade=.3)
        m.poly([(-49,-25),(-35,-35),(34,-35),(51,-25)],tone(c,1.21),2)
        m.rect(-45,-21,52,42,tone(c,.83),2);vent(m,-39,-15,24,6,deck)
        m.rect(-33,-47,56,14,deck,2);m.rect(-14,-54,23,10,c);lens(m,23,-40,5)
        m.rect(14,-25,42,50,deck,4,roundness=1.2)
        for u in [22,31,43,50]:m.rect(u,-26,4,52,c)
        m.rect(53,-17,9,35,black,4);lens(m,L,0,15)
        m.line(-43,26,45,26,3.4,iron);m.stamp(-25,18,'30',8)
    elif n=='dragon':
        m.poly([(-59,-12),(-50,-35),(-34,-41),(19,-41),(51,-26),(56,19),(29,39),(-40,33),(-59,18)],c,5,1.4,fade=.43)
        m.oval(-32,-1,25,34,tone(c,.82),4,1)
        m.rect(-25,-31,78,65,c,8,roundness=1.3);plate(m,-20,-24,35,41,tone(c,.89))
        m.rect(22,-27,49,55,deck,7,roundness=1.6)
        for u in [29,36,43,54,65]:m.rect(u,-29,5,58,c,2)
        m.rect(66,-23,12,46,iron,4);lens(m,L,0,20)
        for u,v,r in [(15,-46,8),(38,-38,6),(25,35,5)]:
            m.rect(u-19,v-r,19,r*2,bluegray,3);lens(m,u,v,r)
        cable(m,[(-40,8),(-47,33),(-32,48),(8,47),(17,31)],4)
        m.stamp(-1,-16,'DF',10)
    else:
        m.oval(-3,0,55,49,ice,8,4.2,fade=.49)
        m.poly([(-46,-25),(-20,-42),(21,-41),(53,-28),(52,26),(20,43),(-17,43),(-44,26)],ice,7,2.6,fade=.35)
        m.rect(20,-31,49,63,naval,7,roundness=2);m.rect(50,-33,25,66,deck,6,roundness=1.7)
        lens(m,L,0,27);m.rect(14,-38,23,6,bluegray)
        for v in (-19,17):lens(m,31,v,8)
        m.oval(-23,-17,10,14,deck,2);m.oval(-22,-16,6,10,glass,2)
        m.line(-46,16,-26,29,2.6,bluegray);m.line(-26,29,8,32,2.4,bluegray)
        m.rivets(-17,23,4,8,1.1);m.stamp(-3,-22,'60',10)
    for r,col in [(13,deck),(10,c),(5,iron),(2,bolt)]:m.oval(0,0,r,r,col,2)
    m.result(n+'g')
def accelerator(n,g):
    x,y,L,h,v,b,t=g
    light=n=='blitz';c=tan if light else (102,124,135)
    m=Metal((-246,-175,123,28),812+x)
    for i in range(1 if light else 2):
        cabinet(m,-157-i*44,-86,42,74,c)
        cable(m,[(-135-i*45,-36),(-125-i*44,-6),(-112,-9),(-86,-62)],6)
    turntable(m,79,c)
    if light:
        m.poly([(-93,-23),(-98,-77),(-58,-116),(17,-123),(65,-91),(79,-39),(57,-19)],c,3,1.15,fade=.39)
        m.poly([(-96,-77),(-57,-117),(17,-123),(58,-94),(1,-96)],tone(c,1.25),2)
        plate(m,-59,-86,52,54,c);vent(m,-51,-77,30,5,iron)
        for i in range(4):m.line(2+7*i,-86,13+7*i,-42,5,deck)
    else:
        m.poly([(-101,-30),(-99,-109),(-72,-127),(20,-125),(64,-104),(84,-50),(58,-20)],c,4,.83,fade=.42)
        m.weld(-86,-106,42,-106)
        for i in range(3):
            a=-77+34*i
            plate(m,a,-98,29,62,naval);vent(m,a+8,-88,13,6,blue)
            m.rect(a+5,-54,19,5,gold,1)
        for i in range(3):cable(m,[(-118,-58-i*6),(-94,-76-i*6),(-80,-57-i*6)],4)
    m.stamp(-21,-28,'B1' if light else 'GA 10',9)
    m.oval(x-9,-y,25,31,deck,4,1);m.oval(x-4,-y,23,23,c,4,1)
    streak(m,-59,-40,15);socket(m,n,g,c)
    m=Metal((-45,-49,323,55),901+x)
    if light:
        m.poly([(-27,-25),(78,-25),(136,-15),(136,16),(46,24),(-27,22)],iron,5,.6,fade=.4)
        for d in (-1,1):
            u=d*10
            m.rect(-15,u-6,L+15,12,c,3,roundness=.65)
            m.line(69,u,245,u,3,(169,106,61))
            m.rect(12,u-5,75,10,deck);m.rivets(19,u,6,12,1.4)
        for i in (17,52,89,137,190,236):
            m.line(i-6,-18,i+4,18,7,blue)
            for a in (-12,12):m.oval(i+a*.28,a,1.86,1.86,bolt)
        m.rect(-23,-28,27,56,c,4);m.rect(244,-7,6,14,black)
    else:
        m.rect(-31,-24,164,48,deck,4,roundness=1.56)
        for d in (-1,1):
            u=d*12
            m.rect(19,u-7,L-20,14,iron,3);m.rect(63,u-4,L-71,8,(142,96,68),1.76)
        for i,w in [(21,67),(92,58),(154,54),(212,43)]:
            m.poly([(i,-23),(i+w-9,-21),(i+w,-13),(i+w-4,18),(i+9,21),(i,13)],c,3,.91,fade=.37)
            vent(m,i+9,-11,w-21,5,blue);m.rivets(i+9,15,3,(w-20)/2)
        m.rect(-24,-30,46,60,naval,4);m.rect(-12,-33,10,66,blue,2.8)
        for i in (26,81,142,201,250,274):
            m.rect(i,-23,6,46,ice,2);m.oval(i+3,18,1.83,1.83,iron)
        m.rect(L-5,-9,6,18,black)
    m.result(n+'g')
if __name__=='__main__':
    for n,g in optics7.items():glasshead(n,*g)
    for n,g in rails7.items():accelerator(n,g)
    optical('laws',0,25,99,70);optical('beam',1,24,111,94);railgun();truck()
    atlas('beam',{**{n:unit(n,*g,0,0,0,0) for n,g in optics7.items()},**{n:unit(n,*g) for n,g in rails7.items()},
                  'laws':unit('laws',25,99,70,0,0,0,0),'beam':unit('beam',24,111,94,0,0,0,0),
                  'rgun':unit('rgun',71,82,323,-36,130,-99,52),'himars':[['himars',0,0,0]]})
