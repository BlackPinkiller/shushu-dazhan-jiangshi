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
if __name__=='__main__':
    optical('laws',0,25,99,70);optical('beam',1,24,111,94);railgun();truck()
    atlas('beam',{'laws':unit('laws',25,99,70,0,0,0,0),'beam':unit('beam',24,111,94,0,0,0,0),
                  'rgun':unit('rgun',71,82,323,-36,130,-99,52),'himars':[['himars',0,0,0]]})
