"""山口防线。墙面按世界高度裁切，墙头、护栏和工位一起升降。"""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from dam import *
from mill_wall import W
K=TEST or 2.4
FACE=(-330,-140,200,740)
TOP=(-560,-680,150,540)
B=fr((0,1,0),(0,0,1))

def chair(g,y,z):
    # 吊椅由两股短索吊在钢轨上，朝外的一排缓冲木与墙面有间距。
    for s in (-1,1):
        u=y+s*19
        tb(g['iron'],[(19,u,z+7),(26,u,z+14),(18,u,z+26),(12,y+s*5,z+43),(7,y+s*5,z+47)],1.25,lin('#5f655d'),7)
        cyl(g['paint'],(10,u,z+3),(29,u,z+3),1.5,'#934532',7)
        cyl(g['iron'],(12,u,z+3),(12,u,z+18),1.6,'#57514a',6)
    for h in (7,13,19):
        cyl(g['wood'],(13,y-22,z+h),(13,y+22,z+h),2.45,pick(CEDAR),9)
    for x in (17,22,27):
        cyl(g['wood'],(x,y-22,z+4),(x,y+22,z+4),2.4,pick(WOOD),9)
    cyl(g['paint'],(26,y-21,z+14),(26,y+21,z+14),1.3,'#ac532c',8)
    cyl(g['iron'],(8,y-6,z+46),(8,y+6,z+46),2.9,'#65554a',8)

def hut(g):
    """整根雪松垒的小木屋，平顶铺板"""
    W.loft(g,wood=True); F=fr((1,0,0),(0,0,1)); Z=W.LZ
    blk(g['wood'],(-134,246,Z),(-44,318,Z+44),'#2d2620')
    for j in range(6):
        z=Z+4+7.6*j
        for a,b in (((-146,-105),(-68,-30)) if j in (2,3) else ((-146,-30),)): cyl(g['wood'],(a+R(-2,2),242,z),(b+R(-2,2),242,z+R(-.3,.3)),4.1,pick(CEDAR),12)
        for a,b in (((234,254),(284,326)) if j in (2,3) else ((234,326),)): cyl(g['wood'],(-39,a+R(-2,2),z+3.6),(-39,b,z+3.6),4.1,pick(CEDAR),12)
    W.pane(g,(-104,241,Z+14.5),F,35,15,3); W.pane(g,(-39,255,Z+18),B,28,15,2)
    for x0,x1 in ((-107,-107),(-67,-67)): blk(g['wood'],(x0-2,237,Z+11),(x1+2,241,Z+33),'#6b4f3a',.1,3)
    for x in np.arange(-148,-26,8.4): plank(g['wood'],(x,217+R(-3,1),W.LTOP-1.2),(x+R(-.5,.5),302,W.LTOP-1.2),7.8,2.4,pick(WOOD),(0,0,1),int(-x),6)
    for y in (222,262,296): cyl(g['wood'],(-152,y,W.LTOP-6),(-24,y,W.LTOP-6),3.5,pick(CEDAR),10)
    for i,(x,y) in enumerate(((-141,256),(-141,265),(-132,260.5))): cyl(g['wood'],(x,y-15,W.LTOP+4+(6.6 if i==2 else 0)),(x,y+15,W.LTOP+4+(6.6 if i==2 else 0)),3.9,pick(CEDAR),10)
    W.parapet(g)

def face():
    g,m=begin_dam(69)
    blk(g['wood'],(-14,-850,-19),(-8,336,440),'#332c26')
    # 一道横木压两层乱石，短木板错缝钉牢。裁到任何一级都有连续的背衬。
    for j,z in enumerate(range(-15,440,36)):
        for i in range(2):
            y=-810+R(-18,0)
            while y<335:
                w=min(336-y,R(19,41)); h=z+i*13
                blk(g['rock'],(-10,y,h),(R(-1,2),y+w-.5,h+12.8),pick(GRANITE),.42,3,.055)
                y+=w
        cyl(g['wood'],(-2,-820,z+31),(-2,336,z+31),6.3,pick(CEDAR),12)
        for a in range(-768+22*(j%2),322,72):
            if rng.random()<.3: continue
            for b in range(2 if rng.random()>.42 else 1):
                u=a+R(-3,3)
                slab(g['wood'],(3,u,z+2+10.7*b),B,min(335-u,R(47,75)),10,4,pick(WOOD),.17,4,.025)
                for d in (u+5,min(331,u+42)):
                    cyl(g['iron'],(4,d,z+7+11*b),(6,d,z+7+11*b),1.17,'#544b40',7)
    for y in range(-770,329,84):
        cyl(g['wood'],(3,y,-12),(3,y,440),6.6,pick(CEDAR),12)
        ibeam(g['iron'],(9,y+1,-9),(9,y+1,440),5.5)
        for z in range(8,435,72):
            slab(g['iron'],(11,y-6,z),B,13,7,1.5,pick(IRON))
            for v in (-4,4): cyl(g['iron'],(12,y+v,z+3),(14,y+v,z+3),1.12,'#998975',7)
        if y<62 or y>165:
            rocks(g['rock'],[(R(6,21),y+R(-24,24),R(-3,5)) for j in range(24)],rng.uniform(4,12,24),GRANITE)
    for y in range(-520,291,168):
        for z in (54,162,271,378):
            if z==54 and 0<y<165: continue
            for h in (0,5):
                cyl(g['paint'],(13,y,z+h),(13,min(y+104,333),z+h+2),2.15,'#96958b',8)
            for d in range(5,105,26):
                if y+d<335: cyl(g['iron'],(14,y+d,z+2.5),(16,y+d,z+2.5),1.3,'#5b554b',8)
    for y,z in ((-188,30),(181,35),(10,121),(125,225),(-65,307),(234,314)):
        chair(g,y,z)
    for a,b,z in ((-285,-34,113),(-35,67,18),(171,317,104),(-112,146,212),(6,262,349)):
        # 菱形网和上缘拉索沿同一条悬链线下垂。
        def mesh(u,h):
            t=(u-a)/(b-a)
            return (13+8*math.sin(t*math.pi),u,z+h-66*t*(1-t))
        for h in (0,56):
            tb(g['iron'],[mesh(u,h) for u in np.linspace(a,b,24)],1.15,lin('#48453f'),6)
        for d in range(-56,b-a+1,10):
            for side in (0,1):
                lo=max(0,-d); hi=min(56,b-a-d)
                if hi-lo<2: continue
                tb(g['iron'],[mesh(a+d+h,56-h if side else h) for h in np.linspace(lo,hi,6)],.42,lin('#696460'),4)
    for j in (0,1):
        y=85+34*j
        for i in range(5): slab(g['wood'],(13,y+i*6.8,-4),B,6.5,83,4,pick(CEDAR))
        for h in (7,46,70): ibeam(g['iron'],(16,y,h),(16,y+33,h),3.5)
        ibeam(g['iron'],(16,y,8+57*j),(16,y+33,65-57*j),3.5)
    cyl(g['wood'],(13,76,85),(13,161,85),6.3,'#624a39')
    for u in (81,157):
        cyl(g['wood'],(13,u,-10),(13,u,93),5.4,'#72553d')
        cyl(g['iron'],(13,u,84),(13,u,94),5.7,'#595048')
        lathe(g['win'],(13,u,94),[(0,2),(6,3.1),(8,1)],'#ffb855')
        cyl(g['iron'],(13,u,101),(13,u,103),4,'#574c41')
    place(g,'山口石墙',m)
    if TEST: return shoot('wall_face',FACE,K,12)
    photo('wall_face',FACE,K,m,face=True)
    override('n')
    mt=bpy.context.view_layer.material_override
    n,l=mt.node_tree.nodes,mt.node_tree.links
    e=next(v for v in n if v.type=='EMISSION')
    geo,s,q=[n.new('ShaderNode'+v) for v in ('NewGeometry','SeparateXYZ','Math')]
    q.operation='DIVIDE'; q.inputs[1].default_value=512
    l.new(geo.outputs['Position'],s.inputs[0]); l.new(s.outputs[2],q.inputs[0]); l.new(q.outputs[0],e.inputs[0])
    shoot('wall_face_z',FACE,K/2,8,raw=True)
    override(None)

def top():
    g,m=begin_dam(29)
    blk(g['wood'],(-300,-840,-12),(4,336,-3),'#473c30')
    for i in range(20):
        x=-298+15*i
        y=-815-R(0,76)
        while y<335:
            h=min(R(72,141),336-y)
            blk(g['wood'],(x,y,-4),(x+14.68,y+h-.49,R(.16,.68)),pick(['#85745f','#7d6d5b','#716451','#826e59']),.14,3,.012)
            for u in (4,11):
                for a in (y+4,y+h-4):
                    cyl(g['iron'],(x+u,a,0),(x+u,a,1.08),.78,'#524638',6)
            y+=h
    for x in (-291,-58,1):
        ibeam(g['iron'],(x,-801,-1),(x,333,-1),4)
    for x in (-298,3):
        for a,b in ([(-780,334)] if x<0 else [(-780,-316),(226,334)]):
            for y in range(a,b,34):
                cyl(g['wood'],(x,y,-5),(x,y,23),2.45,pick(WOOD),8)
            for z in (11,21): cyl(g['wood'],(x,a,z),(x,b,z),1.85,'#76634e',8)
    for y in range(-386,316,98):
        cyl(g['wood'],(-297,y,-5),(-297,y,45),2.45,pick(CEDAR),9)
        lathe(g['win'],(-297,y,43),[(0,2.1),(6,3),(8,1)],'#ffd283')
        cyl(g['paint'],(-297,y,51),(-297,y,53),4.3,'#6c5140',8)
        if y<232: W.lights(g,(-297,y,43),(-297,y+98,43),10,3)
    for y in (-384,-341,268,305):
        for x in (-274,-242): crate(g,(x,y,1),(26,22,18),R(-.12,.12),'#806044')
    for i in range(4):
        cyl(g['wood'],(-187,-372+10*i,6),(-105,-372+10*i,6),5,pick(CEDAR),10)
    for j in range(3):
        t=np.linspace(-404,292,100)
        tb(g['rub'],np.c_[-208+3*j+6*np.sin(.019*t),t,np.full(len(t),1.7)],1.07,lin('#3b342d'),6)
    for y in (-300,-106,51,236):
        t=np.linspace(0,math.tau*4,69)
        tb(g['wood'],np.c_[-197+9*np.sin(t),y+13*np.cos(t),1.75+.23*t],1.4,lin('#9a8055'),7)
    for y in range(-309,330,26):
        if rng.random()>.67:
            v,f=stone((4.7,R(7,18),1.7),.7,4,.08,y+320)
            g['snow'].add(v+(1,y,1),f,lin('#abbac4'))
    for x in (-164,-112,-61):
        for y in (302,331):
            cyl(g['wood'],(x,y,-5),(x,y,102),4.3,pick(CEDAR),10)
        ibeam(g['iron'],(x,310,9),(x,362,101),4.6)
        ibeam(g['iron'],(x,302,9),(x,331,62),3.7)
    for z in (18,58,98):
        ibeam(g['iron'],(-172,302,z),(-52,302,z),4.5)
    W.cab(g)
    hut(g)
    place(g,'木栈道',m)
    if TEST: return shoot('wall_top',TOP,K,12)
    photo('wall_top',TOP,K,m,tiles=2)

if __name__=='__main__':
    for name in ARGS or ['face','top']: {'face':face,'top':top}[name]()

