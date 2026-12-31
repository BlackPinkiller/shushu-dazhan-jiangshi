"""钢厂首领。坐标取绘画时的右侧面，按髋、膝、踝、肩、肘留出重叠，支撑高度取实际轮廓。"""
from pathlib import Path
from multiprocessing import Pool
import os, json, math
import boss2 as B
from boss2 import A, Canvas, G, Image, np, rect, mass, tb_, pack_, LQ, D, lib, UP
from foe3 import IRON, COKE, OXIDE, ART, assemble

SOOT=((.117,.113,.112),.25,11,(.34,.29,.22),1.,0)
PIG=((.221,.211,.196),.34,13,(.49,.45,.39),.96,0)
COPPER=((.53,.252,.104),.46,15,(.81,.48,.22),.9,0)
BURNT=((.43,.15,.074),.14,7,(.67,.29,.135),1.,0)
SCALE=2.5
KINDS=('furn','magn','cast')

def skeleton(k):
    # 轮廓从身子本身分开，炉膛的腰比肩宽，磁铁两肩外张，铁人直立。
    h,leg,arm,span,neck,shoulder=[
        (56,20,18,19,124,105),(91,14,15,13,181,159),(105,17,19,15,208,186)][k]
    B={
        'body': [[(0,-56,41),(2,-78,53),(1,-104,47),(5,-119,31)],
                 [(0,-91,19),(0,-120,20),(3,-151,31),(6,-165,26)],
                 [(0,-105,23),(1,-134,23),(1,-168,32),(3,-189,31)]][k],
        'head':[(10,-neck,13),(16,-neck-10,17),(21,-neck-16,12)]}
    for j in (0,1):
        sg=1-2*j
        x=span*sg
        knee=(x+6,-round(h*.53),leg*.82)
        ankle=(x-3,-10,leg*.75)
        B['th'+str(j)]=[(x,-h,leg),(x+3,-h*.79,leg*1.03),knee]
        B['shin'+str(j)]=[knee,(x+2,-h*.31,leg*.86),ankle]
        B['foot'+str(j)]=[ankle,(x+4,-8,9),(x+14,-7,7)]
        x0=[-27,-20,-18][k] if not j else [31,24,21][k]
        dx=[-17,-15,-6][k] if not j else [20,18,19][k]
        e=(x0+dx,-shoulder+[28,38,45][k],arm*.83)
        B['ua'+str(j)]=[(x0,-shoulder,arm*1.19),((x0+e[0])/2,-shoulder+16,arm),e]
        B['fa'+str(j)]=[e,(e[0]+5,e[1]+17,arm*.86),(e[0]+[15,17,12][k],e[1]+[28,39,42][k],arm)]
    return B

def bolts(g,x,y,w,h,n):
    g.dots([(u,v) for u in np.linspace(x,x+w,n) for v in (y,y+h)],1.15,'steel')

def arch(w,h):
    return [(-w,h),(-w,-h*.56),(-w*.68,-h*.88),(0,-h),(w*.68,-h*.88),(w,-h*.56),(w,h)]

def furnace(g,n):
    if n=='body':
        # 偏后的一截烟道和铸造加强筋
        a=g.sub(-31,-119,-.13)
        a.plate([(-14,6),(-10,-37),(9,-37),(14,6)],SOOT,bev=5,puff=.72,rust=.58)
        for y in (-34,-11):
            a.plate(rect(-13,y-3,13,y+2,1),PIG,bev=1.3,rust=.49)
            a.dots([(-9,y),(-2,y),(6,y)],1)
        a.disc(0,-37,12.3,3.7,mat=IRON,bev=1)
        a.slot([(10*math.cos(t),-37+2.6*math.sin(t)) for t in np.arange(24)*math.pi/12],(.03,.02,.02),1)
        g.plate([(-40,-101),(-24,-129),(15,-131),(43,-109),(57,-66),(41,-39),(-26,-34),(-45,-60)],IRON,bev=8,puff=.61,rust=.62,wear=1.45,seed=63)
        for y in (-115,-54):
            g.rod([(-41,y+3),(-6,y+7),(45,y)],3,PIG,rust=.42)
            g.dots([(x,y+6-abs(x)*.1) for x in range(-36,42,9)],1.4)
        a=g.sub(18,-79,-.055)
        a.plate(arch(34,33),SOOT,bev=4,round=2,wear=1.45,rust=.37)
        a.plate(arch(29,28),BURNT,bev=2,rust=.32)
        a.slot(arch(26,25),(.27,.051,.02),1)
        for x in range(-21,24,6):
            a.rod([(x,22),(x+2,10),(x+1,-12+math.sin(x)*5)],[4.1,3.3,.35],BURNT)
            a.glow(x,13,4.6,(1,.31,.05))
            a.glow(x+1,16,2.2,(1,.8,.31))
        for x in (-30,30): a.dots([(x,y) for y in range(-13,28,9)],1.45)
        for j in range(3): a.rod([(-29,18+j*3),(28,18+j*3)],1.15,'dark')
    elif n=='door':
        a=g.sub(18,-79,-.055)
        a.plate(arch(25.8,24),PIG,bev=4.2,puff=.32,rust=.55,seed=38,wear=1.6)
        a.plate(arch(21,19),SOOT,bev=1.8,wear=1.38,rust=.26)
        for x in range(-15,18,6):
            a.plate(rect(x-1.45,-6,x+1.55,10,1.1),IRON,bev=.8,rust=.22)
            a.line([(x,-4),(x+.1,8)],(.77,.20,.055),1.14,.94)
        for y in (-11,14):
            a.plate(rect(-30,y-3,-9,y+3,1),'steel',bev=1.5,rust=.76,seed=19+y)
            a.rod([(-26,y-5),(-26,y+5)],2.45,'dark')
            a.dots([(-12,y),(-20,y)],1.14)
        a.dots([(x,y) for x,y in ((8,-19),(19,-15),(21,17),(-4,20),(-14,20),(-8,-20))],1.35)
        a.rod([(17,-7),(21,-5),(22,6),(17,9)],1.78,'steel',rust=.4)
    elif n=='head':
        a=g.sub(18,-135,.04)
        a.plate([(-16,-2),(-11,-14),(8,-15),(18,-7),(19,4),(13,10),(-13,6)],SOOT,bev=4,puff=.4,rust=.35,seed=56)
        for x in (3,12): a.glow(x,-.2,1.35,(.94,.38,.07))
        a.rod([(-18,-5),(0,-8),(19,-6)],2.2,PIG,rust=.76)
    else:
        g.plate(rect(-16,-5,16,6,2),PIG,bev=2.4,wear=1.5,rust=.53,seed=83)
        bolts(g,-12,-3,22,7,3)

def chain(g,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]
    for i,t in enumerate(np.linspace(0,1,1+round(math.hypot(dx,dy)/4.4))):
        q=g.sub(a[0]+dx*t,a[1]+dy*t,math.atan2(-dx,dy))
        q.disc(0,0,1.3 if i%2 else 2.45,3.65,mat='steel',bev=1.12,rust=.47,seed=41+i)
        if not i%2: q.line([(0,-1.8),(0,1.75)],(.07,.055,.05),1.29,.93)

def magnet(g):
    for a,b in [((-32,-178),(-8,-136)),((4,-187),(12,-148)),((37,-175),(38,-131))]:
        chain(g,a,b)
    g=g.sub(16,-128,-.19)
    for r,m in ((32,'dark'),(30,IRON),(27,SOOT),(23,COPPER),(17,'dark'),(13,PIG)):
        g.disc(0,0,r*.92,r,mat=m,bev=2.9,puff=.28,wear=1.28,rust=.36 if r!=23 else .08,seed=r)
    for t in np.linspace(0,math.tau,53)[:-1]:
        x,y=math.cos(t)*.92,math.sin(t)
        g.line([(x*17,y*17),(x*22.8,y*22.8)],(.18,.066,.026),.9,.9)
        g.line([(x*18+.68,y*18),(x*22+.68,y*22)],(.88,.50,.23),.45,.78)
    g.dots([(25*math.cos(t),27*math.sin(t)) for t in np.arange(12)*math.pi/6],1.5)
    g.disc(0,0,7,8,mat='dark',bev=1.9)
    g.plate(rect(-3,-5,3,5,2),PIG,bev=1.6,rust=.8)

def scrap(g,sd):
    g=g.sub(0,0,.25*math.sin(sd))
    g.plate([(-20,-21),(11,-24),(21,-9),(18,24),(-17,20)],OXIDE if sd%2 else B.TIN,bev=2.6,round=1,wear=1.85,rust=.69,seed=sd)
    bolts(g,-13,-17,22,33,3)
    if sd%3:
        for y in range(-12,15,6): g.rod([(-15,y),(15,y+1)],1.3,PIG,wear=1.6,rust=.54,seed=sd+y+19)
        g.plate(rect(-21,1,-3,11,1),B.YEL,bev=1,wear=1.2,rust=.51)
        g.rod([(-19,9),(-12,3)],1.36,'dark')
    else:
        g.slot([(-15,-15),(10,-17),(14,-4),(-14,-3)],(.052,.05,.055),.91)
        g.rod([(-11,3),(0,2)],1,'steel')
    a=g.sub(-9 if sd%2 else 11,-11 if sd%3 else 11)
    pts=[]
    for j in range(48):
        t=j*math.tau/48; r=15 if j%4 in (0,1) else 12
        pts.append((r*math.cos(t),r*math.sin(t)))
    a.plate(pts,IRON,bev=1.32,wear=1.65,rust=.45,seed=sd)
    a.disc(0,0,9,mat=PIG,bev=1.7,rust=.5)
    for t in np.arange(5)*math.tau/5: a.disc(5.6*math.cos(t),5.6*math.sin(t),1.6,mat='dark')
    a.disc(0,0,3.1,mat='dark',bev=1.25)

def casting(g,n,P,sd):
    # 砂型的飞边、偏模、残留浇道，阴面保留裹在铁皮里的尸块。
    if n=='head':
        q=g.sub(16,-220,.08)
        q.plate([(-16,-10),(-9,-21),(9,-20),(19,-11),(18,15),(11,20),(-9,18),(-15,6)],PIG,bev=6,puff=.72,wear=1.12,rust=.24,seed=74)
        q.plate([(-13,-13),(11,-14),(18,-9),(18,10),(8,16),(-9,12)],IRON,bev=3,puff=.64,seed=31)
        q.rod([(4,-19),(5,-8),(6,9),(6,17)],1.25,PIG)
        q.cyl(-5,7,4,5.6,y=-21,mat=IRON)
        for x,y,r in ((0,-3,2.9),(13,-4,2.25),(-7,6,1.04),(9,11,1.34)):
            q.disc(x,y,r*1.25,r,mat='steel',bev=1.5)
            q.slot([(x+r*.84*math.cos(t),y+.72*r*math.sin(t)) for t in np.arange(9)*math.tau/9],(.025,.021,.02),1)
        return
    g.plate(tb_(P),PIG,bev=P[0][2]*.69,puff=.58,rust=.26,wear=1.25,seed=sd)
    g.rod([(x+r*.28,y) for x,y,r in P],1.12,IRON,rust=.34,seed=sd)
    for x,y,r in P:
        g.line([(x+.31*r,y-2),(x+.32*r,y+3)],(.58,.51,.39),.55,.51)
    q=g.sub(*P[1][:2])
    if n=='body':
        for i in (-1,1):
            g.plate([(3*i,-185),(32*i,-191),(40*i,-163),(24*i,-146),(4*i,-153)],IRON,bev=7,puff=.67,rust=.21,seed=23+i)
            g.rod([(24*i,-181),(25*i,-205)],[6,7],PIG,wear=1.33)
            g.disc(25*i,-205,7,2.85,mat=SOOT)
        g.rod([(0,-193),(1,-170),(1,-150),(-2,-116)],1.6,PIG)
        for j in range(3): g.rod([(-17,-142+j*9),(1,-137+j*9),(19,-142+j*9)],2,IRON)
    elif n.startswith('fa'):
        x,y,r=P[-1]
        a=g.sub(x,y,.15)
        a.plate(rect(-17,-12,18,15,4),IRON,bev=5.7,puff=.65,seed=sd)
        for j in range(4): a.rod([(-12+7*j,3),(-11+7*j,15)],3.5,PIG,rust=.3,seed=sd+j)
        if n=='fa0':
            a.rod([(-10,7),(-28,12),(-37,-14),(-42,-32)],[5,5,4,7],IRON,rust=.47)
            a.rod([(-36,-14),(-48,-10)],3,PIG)
    elif n.startswith('foot'):
        q.plate(rect(-17,-6,21,8,3),IRON,bev=3,wear=1.6,rust=.33)
    else:
        q.plate([(-19,-3),(19,-5),(21,-1),(11,1),(-17,2)],PIG,bev=1.5,seed=sd,wear=1.6)
        q.disc(3,-2,3,mat='dark',bev=1.45)

def build_piece(task):
    k,n,sd,L=task
    S=2 if n.startswith(('foot','shin')) else SCALE
    geom=skeleton(k)
    armor=n.startswith('plate')
    P=geom['body' if n=='door' else n[5:] if armor else n]
    pv=P[0][:2]; nx=P[-1][:2]
    x0,y0=P[1][:2]
    if n in ('door','body'): x0,y0=0,pv[1]-35
    # 坐标取整，避免分层后半个像素的错位。
    w,h=(180,184) if n in ('body','door') else (154,144)
    box=(round(x0-w/2),round(y0-h/2))
    a=np.zeros((int(h*S),int(w*S),4),np.float32)
    tone=.66 if n.endswith('1') else 1.05
    if not armor and n!='door':
        ang=math.atan2(nx[0]-pv[0],nx[1]-pv[1])
        mass(a,[(tb_(P),ang,tone)],S,box,L,sd,1.46 if k<2 else .91)
        a[...,:3]*=A([.98,.87,.79] if not k else [.84,.83,.85] if k==1 else [.54,.54,.57])
    cv=Canvas((*box,box[0]+w,box[1]+h),S*UP,3)
    g=G(cv,(0,0),tone=tone)
    if k==0:
        if n in ('body','door','head'): furnace(g,n)
        elif n.startswith(('fa','shin','foot')): furnace(g.sub(x0,y0),n)
    elif k==1:
        if armor: scrap(g.sub(x0,y0),sd)
        elif n=='body': magnet(g)
        elif n=='head':
            a1=g.sub(17,-193,.12)
            a1.rod([(-13,-7),(3,-11),(19,-6)],3.5,PIG,rust=.72)
            for x in (4,13): a1.glow(x,-1,1.18,(.59,.73,.78))
    else: casting(g,n,P,sd)
    a=B.comp(a,cv)
    if n.startswith('foot'):
        line=round(-box[1]*S)
        a[line:]=0
    name,key,img,d=pack_(KINDS[k],n,a,S,box,pv,nx)
    if n.startswith('foot'): d['j']=[0,-10]
    # 64 个方向预量着地深度，跟 brute.py 的表同单位。
    v,u=np.nonzero(img[...,3]>115)
    x=(u+.5-img.shape[1]/2)/S; y=(v+.5-img.shape[0]/2)/S
    d['ground']=[round(float((y*math.cos(t)-x*math.sin(t)).max())*10) for t in np.arange(64)*math.pi/32]
    return name+'.'+key,img,d

def build():
    with Pool(int(os.environ.get('NP',4))) as pool:
        L=pool.map(lib,[(a,b,n,D.COUNT[n]-1 if j<0 else j) for a,b,n,j in LQ])
        tasks=[]
        for k in range(3):
            names=list(skeleton(k))
            if k==0: names+=['door']
            if k==1: names+=['plate'+p for p in names if p.startswith(('th','fa','ua'))]
            tasks.extend((k,n,800+100*k+i,L) for i,n in enumerate(names))
        parts=pool.map(build_piece,tasks,1)
    sheet,pos=assemble([(key,(a,0,0)) for key,a,d in parts],2048)
    J={}
    for key,a,d in parts:
        x,y,w,h,*_=pos[key]
        J[key]=dict(d,x=x,y=y,pw=w,ph=h)
    sheet.save(ART/'boss3.webp',quality=86,alpha_quality=90,method=6)
    (ART/'boss3.json').write_text(json.dumps(J,separators=(',',':')),encoding='utf8')
    print(sheet.size,(ART/'boss3.webp').stat().st_size)

if __name__=='__main__': build()
