"""盐角港首领。锚眼、尾根、跳板铰链是动作支点，船吃水线为零。"""
from multiprocessing import Pool
import math, os, json
import boss2 as B, boss3 as M, zomb as Z
from boss2 import Canvas, G, rect, mass, tb_, pack_, LQ, D, lib, UP, Image, np
from foe3 import ART, IRON, OXIDE, assemble
from foe4 import SHELL, MUD, TWINE, FLOAT, cluster, BRINE
from math import sin,cos,pi
RUST=((.34,.18,.104),.22,12,(.55,.39,.24),1.28,0)
WHALE=((.198,.253,.29),.19,8,(.49,.52,.58),1.5,0)
PALE=((.481,.442,.37),.15,7,(.63,.59,.51),1.07,0)
BLUBBER=((.476,.324,.235),.19,8,(.68,.46,.33),1.24,0)
GAS=((.52,.459,.258),.36,11,(.73,.68,.42),1.,0)
HULL=((.18,.25,.263),.31,11,(.56,.51,.43),1.55,0)
CABIN=((.56,.555,.48),.22,8,(.65,.61,.5),1.27,0)
BLUE=((.161,.252,.346),.24,8,(.37,.48,.53),1.17,0)
RED=((.43,.16,.096),.21,8,(.63,.28,.12),1.37,0)
def ellipse(x,y,w,h):
    return [(x+w*cos(q),y+h*sin(q)) for q in np.arange(32)*pi/16]
def rend(name,n,a,S,box,pv=(0,0),nx=(0,0)):
    _,_,img,d=pack_(name,n,a,S,box,pv,nx)
    v,u=np.nonzero(img[...,3]>100)
    x=(u+.5-img.shape[1]/2)/S; y=(v+.5-img.shape[0]/2)/S
    d['ground']=[round(float((y*cos(t)-x*sin(t)).max())*10) for t in np.arange(64)*pi/32]
    return name+'.'+n,img,d

def anchor(g):
    g.plate([(-4,4),(-3,-2),(3,-2),(4,38),(8,46),(2,53),(-3,53),(-6,47)],IRON,bev=2.91,puff=.64,rust=.79,wear=1.54,seed=16)
    g.rod([(-17,12),(0,10),(18,9)],[3.6,2.41,3.6],M.PIG,rust=.7)
    g.disc(0,0,6.42,mat=IRON,bev=2.3,rust=.66)
    g.disc(0,0,2.85,mat='dark',bev=.57)
    for l in (-1,1):
        g.plate([(x*l,y) for x,y in [(0,42),(9,42),(16,38),(19,31),(14,32),(23,20),(29,36),(24,33),(22,41),(16,47),(4,52),(0,54)]],M.PIG,bev=2.6,puff=.41,wear=1.76,rust=.74,seed=14+l)
        g.line([(3*l,44),(11*l,43),(18*l,39),(21*l,33)],(.51,.401,.256),.88,.85)
    cluster(g.sub(3,40),5,83)
def haul(n,L):
    if n in ('anchor','link'):
        cv=Canvas((-34,-10,34,58) if n=='anchor' else (-9,-6,9,6),3*UP,3)
        g=G(cv,(0,0))
        if n=='anchor': anchor(g)
        else:
            g.disc(0,0,7.55,4.25,mat=IRON,bev=2.18,rust=.58,wear=1.87)
            g.disc(0,0,4.55,1.54,mat='dark',bev=.66)
            g.line([(-5,-1.46),(-3,-2.77),(3,-2.77),(5,-1.8)],(.7,.56,.381),.81,.76)
        shape=(68,68) if n=='anchor' else (12,18)
        return rend('haul',n,B.comp(np.zeros((shape[0]*3,shape[1]*3,4),np.float32),cv),3,(-34,-10) if n=='anchor' else (-9,-6))
    geom=M.skeleton(0)
    geom['body']=[(0,-56,32),(-19,-86,42),(-15,-115,43),(18,-119,29),(42,-96,20)]
    geom['head']=[(34,-104,13),(47,-101,13),(57,-91,10)]
    geom['ua0']=[(-18,-111,19),(-32,-88,17),(-42,-63,13)]
    geom['fa0']=[(-42,-63,13),(-53,-43,12),(-66,-31,14)]
    geom['ua1']=[(24,-106,20),(52,-79,16),(60,-60,14)]
    geom['fa1']=[(60,-60,14),(68,-42,14),(79,-22,13)]
    P=geom[n]; pv=P[0][:2]; nx=P[-1][:2]
    x,y=P[1][:2]; S=2.5
    box=(-102,-192) if n=='body' else (int(x)-68,int(y)-68)
    w,h=(204,198) if n=='body' else (136,136)
    cv=Canvas((*box,box[0]+w,box[1]+h),S*UP,3)
    a=np.zeros((int(h*S),int(w*S),4),np.float32)
    sd=320+list(geom).index(n)
    tone=.7 if n.endswith('1') else 1.15
    mass(a,[(tb_(P),math.atan2(nx[0]-pv[0],nx[1]-pv[1]),tone)],S,box,L,sd,1.3)
    a[...,:3]*=np.array([.81,.94,.968])
    g=G(cv,(0,0),tone=tone)
    if n=='body':
        for j in (-1,0,1):
            M.chain(g,(-53,-119+j*10),(7,-63+j*8))
            M.chain(g,(-42,-82+j*7),(11,-140+j*9))
        for i,j in ((-32,-127),(-6,-85),(-12,-95)):
            g.disc(i,j,9,mat=RUST,bev=2.45,rust=.83)
            g.disc(i,j,5.5,mat='dark')
            M.chain(g,(i-4,j-3),(i+6,j+4))
        g.rod([(-27,-123),(-43,-151),(-41,-167)],[5.5,4,4.86],M.PIG,rust=.78)
        g.rod([(-58,-158),(-25,-161)],3.27,RUST,rust=.64)
        for j in range(4): cluster(g.sub(-20+8*j,-140+3*sin(j)),5,32+j)
    elif n=='head':
        g.plate([(27,-109),(36,-119),(55,-116),(64,-104),(62,-95),(52,-87),(39,-91)],OXIDE,bev=4.2,puff=.55,rust=.69,wear=1.6)
        M.chain(g,(26,-111),(61,-103))
        g.rod([(45,-99),(58,-97)],2.33,'dark')
        for x in (48,57): g.glow(x,-98,1.56,(.92,.61,.26))
        cluster(g.sub(37,-106),7,22)
    else:
        for j in (-1,1):
            M.chain(g,(x-14,y-6+j*4),(x+14,y+4+j*4))
        if n.startswith('fa'):
            g.rod([(x,y),(nx[0],nx[1])],[5,9],OXIDE,rust=.66)
            M.chain(g,(nx[0]-8,nx[1]-6),(nx[0]+7,nx[1]+4))
    a=B.comp(a,cv)
    if n.startswith('foot'): a[round(-box[1]*S):]=0
    return rend('haul',n,a,S,box,pv,nx)
def belly(g):
    # 蓝鲸下颌的纵褶收束在鳍根。腹腔用暗紫褐和漂白的断骨分层。
    pts=[(173,-37),(178,-22),(174,-12),(168,-5),(146,1),(105,8),(55,13),(3,14),(-53,7),(-108,-9),(-149,-14),(-151,-38),(-107,-49),(-78,-75),(-79,-92),(-66,-86),(-53,-72),(-24,-83),(18,-91),(54,-90),(100,-81),(146,-62),(165,-51)]
    g.plate(pts,WHALE,bev=23,puff=.82,round=4.5,wear=1.4,rust=.19,seed=88)
    g.plate([(-116,-16),(-69,-26),(-22,-22),(37,-30),(72,-28),(106,-19),(154,-21),(176,-26),(173,-10),(162,-4),(118,5),(54,14),(24,12),(-13,11),(-49,4)],PALE,bev=9.32,puff=.45,round=3,seed=15)
    for j in range(7):
        g.line([(46,-22+5*j),(82,-19+3.6*j),(129,-18+2.69*j),(162,-21+2.15*j),(173,-23+1.7*j)],(.19,.132,.105),1.12,.68)
    g.rod([(69,-34),(100,-26),(129,-23),(161,-26),(175,-31)],[2.67,2.56,1.85,1.83,.77],'dark')
    g.disc(96,-42,7.1,4.4,mat=M.SOOT,bev=1.81)
    g.disc(95,-43,3.75,3.06,mat=SHELL,bev=1.1)
    g.disc(94,-42.6,2.21,mat='dark')
    g.line([(84,-46),(98,-49),(107,-44)],(.55,.54,.49),.92,.71)
    g.plate([(-102,-40),(-76,-52),(-50,-56),(-39,-67),(-16,-65),(0,-72),(19,-67),(31,-74),(52,-64),(54,-55),(71,-41),(49,-9),(38,-14),(15,-3),(7,-14),(-10,-6),(-24,-18),(-57,-14),(-76,-30)],BLUBBER,bev=4.6,round=1.83,wear=1.6,rust=.4,seed=55)
    g.plate([(-89,-41),(-48,-50),(-33,-61),(-4,-58),(14,-64),(41,-58),(55,-43),(39,-21),(1,-17),(-45,-24)],B.CLO,bev=6.6,puff=.72,round=2,seed=77)
    g.rod([(-76,-38),(-25,-47),(11,-48),(44,-44)],[6,13,12,7],M.SOOT)
    for i in range(10):
        x=-72+i*13; d=abs(i-6)
        g.rod([(x,-64+d*3),(x+7,-57+d*2.4),(x+11,-39+d),(x+9,-21-d*1.1),(x+2,-8-d*2.87 if i%3 else -23-d)],[4.33,3.32,2.68,2.35,1.65],B.BONE,wear=1.6,rust=.21,seed=92+i)
        g.line([(x,-61+d*3),(x+5,-54+d*2),(x+9,-39+d)],(.93,.86,.71),.76,.78)
    for i in range(4):
        cluster(g.sub(128+i*7,-50+i*3),4+i%3,36+i)
    for i in range(8):
        x=88+i*8; y=-65+i*2.18
        g.line([(x,y),(x+4,y-1.6),(x+9,y+1)],(.54,.57,.53),.78,.58)
def whale(g,n):
    if n=='body': belly(g)
    elif n=='tail':
        g.plate([(12,-11),(-16,-8),(-38,-27),(-72,-52),(-81,-50),(-73,-24),(-46,1),(-62,13),(-81,31),(-75,38),(-44,34),(-24,23),(-14,9),(12,12)],WHALE,bev=7.4,puff=.56,round=2.5,seed=95)
        for i in range(3):
            g.line([(-10,3+i*3),(-42,7+i*5),(-73,31+i)],(.57,.53,.46),1.15,.72)
    elif n=='fin':
        g.plate([(5,-7),(-5,-9),(-32,-1),(-66,19),(-76,28),(-68,32),(-27,27),(3,14)],WHALE,bev=8.4,puff=.67,seed=29)
        g.rod([(-2,12),(-27,25),(-62,30)],[2,2.8,.65],PALE)
    elif n=='sac':
        g.plate([(-19,9),(-17,0),(-9,-6),(11,-7),(19,4),(23,12),(12,11),(5,16),(-5,13),(-14,15)],BLUBBER,bev=3.2,puff=.65,round=2.2,seed=63)
        g.plate([(-17,3),(-15,-6),(-9,-11),(-1,-15),(8,-14),(13,-11),(16,-5),(17,5),(11,11),(-8,12),(-16,9)],GAS,bev=12,puff=.97,round=3.3,wear=1.45,seed=15)
        for i in (-1,1):
            g.line([(i*9,11),(i*12,4),(i*10,-2),(i*14,-5)],(.24,.15,.115),.84,.74)
            g.line([(i*11,1),(i*6,-3),(i*4,-1)],(.36,.23,.17),.64,.78)
        g.line([(1,-10),(6,-9),(9,-6)],(.93,.84,.61),1.6,.67)
        g.plate([(-22,9),(-17,4),(-11,8),(-6,6),(3,11),(10,8),(15,3),(16,7),(21,10),(7,15),(-3,12),(-16,14)],WHALE,bev=2.4,round=1.3,seed=82)
        g.rod([(-16,9),(-11,10),(-6,8),(1,12)],[.6,1.9,1.6,.6],PALE)
    elif n=='rib': g.rod([(-13,9),(-9,-3),(0,-8),(11,-7)],[1.45,2.4,2.12,3.8],B.BONE)
    else: g.rod([(-9,0),(-4,-4),(3,-2),(8,4),(6,8)],[2.63,4,4.8,3.64,1.6],BLUBBER)
def carriers(g,cv,n):
    frame,k=divmod(int(n[-1]),2)
    for j in range(4):
        v=(k*3+j*5)%8
        p=Z.pose((k*4+j*2+frame*2)%8)
        p.update(hx=-21+13*j+3*sin(j*4+k),lean=.18+.1*sin(j*2),ar=[(2.56,3.16),(3.45,2.89)])
        Z.draw(cv,Z.V[v],p,Z.BODY,117+v*57)
    g.rod([(-33,-35),(-4,-36),(34,-34)],1.6,B.WOOD)
def boat(g,n):
    if n=='ramp':
        g.plate([(-4,-5),(93,-5),(101,3),(0,5)],HULL,bev=2.2,rust=.7,wear=1.7)
        g.rod([(0,-4),(94,-5)],1.5,TWINE)
        for i in range(11): g.rod([(7+i*8,-5),(12+i*8,3)],1.3,IRON)
        g.disc(0,0,4,mat=M.PIG,bev=1)
        return
    small=n=='barge'
    w=120 if small else 188
    for j in range(2 if small else 3):
        x=-35+j*62
        for r in range(1 if small or j==2 else 2):
            q=g.sub(x,-56-26*r,.03*sin(13*j+3*r))
            q.plate(rect(-31,-27,30,0,1.6),[OXIDE,RED,BLUE,RED][j+r],bev=2.13,puff=.41,rust=.55,seed=71+4*j+r,wear=1.5)
            for i in range(-26,29,5): q.rod([(i,-24),(i,-2)],.92,IRON,rust=.73)
            q.line([(-27,-26),(27,-26)],(.72,.63,.51),1.09,.69)
            q.plate(rect(18,-22,25,-17),SHELL,bev=.5,wear=2)
    x=-w+56
    a=g.sub(x,-48)
    a.plate([(-40,-6),(-35,-51),(28,-50),(36,-2)],CABIN,bev=5,rust=.47,wear=1.55,seed=21)
    a.plate(rect(-44,-73,40,-41,2.8),CABIN,bev=3.5,puff=.4,wear=1.35,rust=.38,seed=109)
    a.rod([(-46,-73),(42,-74)],2.15,OXIDE,rust=.53)
    for i in range(-36,36,11):
        a.plate(rect(i,-68,i+8,-56,1),IRON,bev=1.2)
        a.line([(i+1,-64),(i+5,-67)],(.52,.67,.64),1.65,.6)
    for j in range(-27,29,11):
        a.disc(j,-28,3.5,mat=IRON,bev=1.17)
        a.disc(j,-28,2.2,mat='dark')
    a.plate([(-23,-74),(-32,-109),(-10,-110),(-3,-75)],IRON,bev=5.2,rust=.73,wear=1.4)
    a.rod([(-29,-99),(-8,-100)],3.64,RED)
    a.rod([(-34,-110),(-9,-111)],2.3,'dark')
    a.rod([(18,-74),(17,-105),(6,-108)],1.32,M.PIG)
    a.disc(31,-33,8,mat=FLOAT,bev=2.22)
    a.disc(31,-33,4.5,mat=IRON)
    if small:
        g.rod([(74,-64),(77,-131)],2.14,RUST)
        g.line([(112,-72),(77,-129),(-48,-113)],(.056,.05,.046),1.3,1)
        g.plate(rect(74,-133,80,-125,1),M.PIG,bev=1)
        g.glow(77,-130,2.45,(1,.64,.25))
    else:
        g.rod([(126,-56),(126,-158)],[3.67,1.74],RUST)
        for y in (-117,-144): g.rod([(109,y),(140,y)],1.26,IRON)
        for pts in [[(-116,-153),(-40,-129),(37,-131),(126,-154)],[(171,-68),(126,-153),(82,-85)],[(126,-131),(39,-105)]]:
            g.line(pts,(.062,.056,.052),1.46,1)
        g.plate(rect(123,-161,129,-154,1),M.PIG,bev=1.35)
        g.glow(126,-158,2.61,(1,.64,.25))
    g.plate([(-w,-63),(-w+39,-59),(-35,-57),(w-51,-61),(w,-73),(w-9,-48),(w-16,-21),(w-31,3),(-w+12,3),(-w+2,-14)],HULL,bev=9.6,puff=.71,wear=1.78,rust=.75,seed=114)
    g.plate([(-w+5,-14),(w-18,-17),(w-28,6),(-w+16,6)],RED,bev=3.3,wear=1.7,rust=.8)
    g.rod([(-w,-61),(-28,-56),(w-45,-62),(w,-72)],2.4,M.PIG,rust=.78)
    for i in range(-w+24,w-24,23):
        g.dots([(i,-22),(i,-45)],1.18,'steel')
        g.line([(i,-52),(i+.5,-19)],(.066,.057,.042),.8,.73)
        if i%4: g.rod([(i+3,-47),(i+3,-32),(i+1,-21+6*sin(i))],[1.33,1.04,.23],RUST)
    for i in (-w+34,8,w-58):
        a=g.sub(i,-34)
        a.plate([(-18,-4),(-12,-11),(-7,-7),(6,-13),(14,-9),(19,-1),(12,9),(7,6),(-2,11),(-12,9)],RUST,bev=1.6,wear=1.67)
        a.slot([(-15,-1),(-9,-8),(0,-5),(7,-10),(15,-4),(9,6),(2,4),(-6,9)],(.04,.033,.027),.96)
        a.rod([(7,-9),(7,6)],1.34,IRON)
    for j in range(3):
        x=w-24-j*9
        g.line([(x,-56),(x-5,-40)],(.78,.75,.62),2.15,.93)
    if not small:
        M.chain(g,(160,-52),(141,-24))
        g.disc(161,-51,5.5,mat='dark')
    for i in range(-w+31,w-66,48):
        g.rod([(i,-61),(i-6,-34)],1.33,TWINE)
        B.tyre(g,i-6,-32,9,0,1.05)
def piece(task):
    kind,n,L=task
    if kind=='haul': return haul(n,L)
    box,S={
        'body':((-168,-105,194,26),2.5) if kind=='whale' else ((-196,-174,198,12),2.5),
        'tail':((-91,-61,21,48),2.5),'fin':((-85,-17,16,40),2.5),'sac':((-25,-21,25,21),3),
        'rib':((-18,-16,19,16),3),'gut':((-17,-15,17,16),3),
        **{'row'+str(i):((-41,-49,41,4),2.5) for i in range(8)},
        'ramp':((-9,-11,106,11),3),'barge':((-131,-171,130,11),2)}[n]
    x,y,x1,y1=box
    w,h=math.floor((x1-x)*S),math.floor((y1-y)*S)
    a=np.zeros((h,w,4),np.float32)
    cv=Canvas((x,y,x1+1,y1+1),S*UP,3);g=G(cv,(0,0))
    if n.startswith('row'): carriers(g,cv,n)
    elif kind=='whale': whale(g,n)
    else:
        if n!='ramp':
            # 尸群从货箱后面探出来。上层和舷边分开堆，留出驾驶台的轮廓。
            deck=[(-23,-89),(34,-105),(83,-79),(84,-54),(-24,-54)] if n=='barge' else [(-92,-59),(-71,-109),(-13,-134),(47,-122),(83,-92),(129,-87),(142,-55)]
            mass(a,[(deck,.35,1.14)],S,box[:2],L,257,.86)
        boat(g,n)
    return rend(kind,n,B.comp(a,cv),S,box[:2])

def stand(name):
    J=json.loads((ART/'boss4.json').read_text())
    src=Image.open(ART/'boss4.webp').convert('RGBA')
    o=Image.new('RGBA',(1350,780))
    def add(n,x=None,y=None):
        b=J[name+'.'+n]
        a=src.crop((b['x'],b['y'],b['x']+b['pw'],b['y']+b['ph'])).resize((round(b['w']*3),round(b['h']*3)),Image.LANCZOS)
        x,y=b['p'] if x is None else (x,y)
        o.alpha_composite(a,(round(675+3*(x+b['c'][0])-a.width/2),round(700-3*(y+b['c'][1])-a.height/2)))
    if name=='haul':
        for n in ('ua1','fa1','foot1','shin1','th1','foot0','shin0','th0','body','head','ua0','fa0'): add(n)
        for i in range(8): add('link',66+i*9,31+i*3.1-8*sin(i*pi/7))
        add('anchor',129,54)
    if name=='whale':
        for i in range(5): add('row'+str(i%2),-124+57*i,0)
        add('tail',132,65); add('body',0,39);add('fin',-55,72)
        for x,y in ((-47,115),(1,120),(57,101)): add('sac',x,y)
    if name=='ghost': add('body')
    return np.asarray(o)
def build():
    with Pool(int(os.environ.get('NP',4))) as pool:
        L=pool.map(lib,[(a,b,n,D.COUNT[n]-1 if j<0 else j) for a,b,n,j in LQ])
        jobs=[(k,n,L if k=='haul' or k=='ghost' else None) for k,names in [
            ('ghost',['body','barge','ramp']),('whale',['body','fin','tail','sac','rib','gut']+['row'+str(i) for i in range(8)]),
            ('haul',list(M.skeleton(0))+['anchor','link'])] for n in names]
        parts=pool.map(piece,jobs,1)
    sheet,pos=assemble([(key,(a,0,0)) for key,a,d in parts])
    J={}
    for key,a,d in parts:
        x,y,w,h,*_=pos[key]; J[key]=dict(d,x=x,y=y,pw=w,ph=h)
    sheet.save(ART/'boss4.webp',quality=86,alpha_quality=90,method=6)
    (ART/'boss4.json').write_text(json.dumps(J,separators=(',',':')),encoding='utf8')
    print(sheet.size,(ART/'boss4.webp').stat().st_size)
if __name__=='__main__': build()
