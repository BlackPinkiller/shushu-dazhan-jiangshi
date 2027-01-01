"""钢坯墙。墙面按世界高度裁，墙头跟着等级升降，工位和塔顶站位沿用河湾。"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mill import *
W = library('wall3', "if '--' in sys.argv")
K = TEST or 2.4
B = fr((0, 1, 0), (0, 0, 1))
PLATES = ['#635952','#744634','#525a60','#866347','#464442','#8c5035','#525a56']
def mark(g, x, y, z, num, s=1):
    # 断开的喷字模板，字也随板面吃光、受锈蚀。
    for i, d in enumerate(str(num)):
        for j in ('012345','12','01346','01236','1256','02356','023456','012','0123456','012356')[int(d)]:
            u,v,w,h = [(1,14,6,1.7),(7,8,1.8,6),(7,1,1.8,6),(1,0,6,1.7),(0,1,1.8,6),(0,8,1.8,6),(1,7,6,1.6)][int(j)]
            slab(g,(x,y+(u+11*i)*s,z+v*s),B,w*s,h*s,.21,lin('#cfb581')*R(.72,1),.1,2,.03)

def hut(g):
    """行车上拆下来的驾驶室，架在瞭望亭底下"""
    W.loft(g,arms=((326,-16,14),(326,-16,55))); F=fr((1,0,0),(0,0,1)); Z=W.LZ; yel='#9b7428'
    blk(g['iron'],(-134,246,Z),(-44,322,Z+44),'#2b2826')
    for x,w in ((-138,34),(-103,33),(-69,32)):
        slab(g['paint'],(x,241,Z),F,w-.8,11,2.2,lin(yel)*R(.85,1.1),.08,4,.01); slab(g['paint'],(x,241,Z+29),F,w-.8,17,2.2,lin(yel)*R(.8,1.05),.08,4,.01)
    for x in (-138,-104,-70,-41): blk(g['paint'],(x-2,238,Z),(x+2,243,Z+46),yel,.14,3)
    for x,w,c in ((-102,31,'#5a5048'),(-68,26,'#4b5154')): slab(g['paint'],(x,240.5,Z+12),F,w,17,2,lin(c),.1,5,.01)
    slab(g['paint'],(-136,240.5,Z+12),F,31,17,2,lin('#565a59'),.1,5,.01)
    slab(g['paint'],(-41,242,Z),B,78,18,2.4,lin(yel)*.95,.08,5,.01); slab(g['paint'],(-41,242,Z+37),B,78,9,2.4,lin(yel)*.85,.08,5,.01); slab(g['paint'],(-41,277,Z+17),B,43,21,2.2,lin('#5e4b3c'),.1,5,.01)
    W.pane(g,(-38.5,278,Z+20),B,32,16,2)
    for i in range(7): slab(g['bag'],(-38.5,243+11*i,Z+2),B @ rot(0,0,0).T,5,13,.6,lin('#2c2a28' if i%2 else '#c9a13a'),.05,2,.01)
    slab(g['paint'],(-40.5,243,Z+18),B,33,19,2,lin('#6b5a2c'),.1,5,.01); mark(g['bag'],-38,249,Z+20,17,1.)
    for i,y in enumerate(range(218,302,21)):
        for j,x in enumerate((-148,-109,-69)): slab(g['iron'],(x,y,W.LTOP-2.4),np.eye(3),38.5,20.5,2.4,lin(['#5b5650','#4f5152','#6a5340'][(i+2*j)%3])*R(.9,1.1),.05,4,.008)
    for x in (-146,-90,-34): ibeam(g['iron'],(x,217,W.LTOP-5),(x,301,W.LTOP-5),4.4)
    W.parapet(g)

def face():
    g, m = start(81)
    # 里面一层错缝钢坯，外板之间留出窄缝，透出暗底。
    blk(g['iron'], (-16,-850,-14), (-7,336,439), '#282523')
    for i,z in enumerate(range(-10,439,17)):
        for y in range(-880 + 36*(i%2),336,72):
            blk(g['iron'],(-9,y,z),(-2.4,min(y+71.2,336),z+16.4),pick(IRON),.16,3,.014)
    y = -830
    while y < 332:
        w = min(R(45,89),336-y)
        z = -R(6,32)
        while z < 437:
            h = R(30,60)
            x = R(-.9,1.4)
            slab(g['paint' if rng.random()<.65 else 'iron'],(x,y,z),B,w-1.3,h-1.4,4.5,pick(PLATES),.12,5,.012)
            for u in (4,w-5):
                for v in (4,h-5,h/2):
                    cyl(g['iron'],(x+1.8,y+u,z+v),(x+4.1,y+u,z+v),1.55,'#958879',8)
            q = rng.random()
            if q < .15 and w>44: mark(g['bag'],x+2.5,y+9,z+8,int(R(101,896)),min(1.25,(h-14)/16))
            elif q < .40:
                a, b = y+R(4,12), z+R(4,12)
                slab(g['paint'],(x+3.1,a,b),B @ rot(R(-.14,.14),0,0).T,w*.53,h*.45,1.8,pick(PAINT),.12,4,.01)
                for v in (2,h*.4): cyl(g['iron'],(x+4,a+4,b+v),(x+5,a+4,b+v),1.2,'#857c70',8)
            else:
                for j in range(2):
                    u,v=R(4,w-6),R(3,h-5)
                    cyl(g['iron'],(x+2.3,y+u,z+v),(x+2.3,y+u+4,z+v+R(-4,3)),.34,'#ada290',5)
            z += h
        y += w
    for y in range(-792,337,112):
        ibeam(g['iron'],(5,y,-5),(5,y,438),6.3)
        for z in range(7,436,86):
            slab(g['paint'], (8.1,y-5,z), B,10,13,1.8,pick(PLATES))
            for v in (2,10): cyl(g['iron'],(9,y,z+v),(10,y,z+v),1.15,'#8d8476',8)
        if y < 0 or y>212: ibeam(g['iron'],(21,y,-2),(7,y,68),6)
    for y in (-106, 86, 280):
        for z in (42,194,338):
            t = np.linspace(0,1,32)
            tb(g['rub'],np.c_[np.full(32,9.),y-86+100*t,z-84*t*(1-t)],1.25,lin('#262527'))
    # 通往铁路的检修门，两侧设立柱，留出墙脚的倾倒位置。
    for j in range(2):
        a=85+34*j
        slab(g['paint'],(10,a,-5),B,33.6,83,3,lin(['#4c504b','#544a40'][j]),.08,6)
        for z in (6,35,65): ibeam(g['iron'],(13,a,z),(13,a+33,z),4)
        ibeam(g['iron'],(13,a,7+58*j),(13,a+33,65-58*j),3.6)
        for i in range(6): slab(g['bag'],(11.8,a+5*i,69),B @ rot(-.35,0,0).T,4.92,7,.5,lin('#b08030' if i%2 else '#262525'),.1,2)
    for y in (82,155): ibeam(g['iron'],(12,y,-5),(12,y,85),8)
    ibeam(g['iron'],(12,78,84),(12,159,84),8)
    for y in (-96,-61,210,255):
        wheel(g['iron'],18,y,10,12)
        cyl(g['iron'],(18,y,10),(18,y+24,10),3,'#51443b')
    rocks(g['soil'],np.c_[rng.uniform(5,25,210),rng.uniform(-190,330,210),np.zeros(210)],rng.uniform(1,6,210))
    place(g,'墙面',m)
    box=(-330,-140,200,740)
    photo('wall_face',box,K,m,face=True,glow=False)
    override('n')
    mt=bpy.context.view_layer.material_override
    n,l=mt.node_tree.nodes,mt.node_tree.links
    e=next(v for v in n if v.type=='EMISSION')
    geo,s,q=[n.new('ShaderNode'+v) for v in ('NewGeometry','SeparateXYZ','Math')]
    q.operation='DIVIDE'
    q.inputs[1].default_value=512
    l.new(geo.outputs['Position'],s.inputs[0]); l.new(s.outputs[2],q.inputs[0]); l.new(q.outputs[0],e.inputs[0])
    shoot('wall_face_z',box,K/2,8,raw=True)
    override(None)

def gate():
    # 门梁始终在最低墙高以下，门柱上的两盏警示灯不跟着墙头升高。
    g,m=start(77)
    for y in (82,155):
        blk(g['iron'],(9,y-4,87),(16,y+4,89),'#423f39')
        lathe(g['win'],(13,y,89),[(0,2.8),(5,2.8),(6,1)],'#ff5e18',16)
        cyl(g['iron'],(13,y,95),(13,y,96),3.2,'#554435')
    place(g,'门灯',m)
    box=(-330,-140,200,740)
    shoot('gate',box,K,24)
    TH.lightsoff(m,5)
    shoot('wall_face_e',box,K/2,24)

def top():
    g,m=start(65)
    blk(g['iron'],(-300,-840,-12),(2,336,-2),'#373432')
    for i,(a,b) in enumerate(zip((-300,-224,-120,-54),(-224,-120,-54,2))):
        y=-840
        while y<335:
            h=min(R(36,68),336-y)
            blk(g['iron' if rng.random()<.55 else 'paint'],(a+.45,y,-3),(b-.42,y+h-.9,R(.05,.68)),pick(['#645b51','#67554c','#505357','#5e5249','#514c47']),.09,4,.008)
            for x in (a+4,b-4):
                for v in (y+4,y+h-5): cyl(g['iron'],(x,v,0),(x,v,1.2),1.1,'#7b7367',8)
            if i in (0,2) and rng.random()<.24:
                for v in np.arange(y+3,y+h-4,3.5): blk(g['rub'],(a+9,v,.7),(a+24,v+1.4,1.1),'#211f1e',0,1)
            y+=h
    for x in (-295,-62,-17):
        for y in range(-800,324,17):
            if rng.random()>.22: blk(g['bag'],(x,y,.58),(x+2.4,y+12,.84),'#a07d43',0,2)
    for x in (-298,2):
        for a,b in ([(-810,334)] if x<0 else [(-810,-312),(225,334)]):
            for y in np.arange(a,b,38): cyl(g['iron'],(x,y,-4),(x,y,22),1.65,'#65564b',9)
            for z in (10,21): cyl(g['iron'],(x,a,z),(x,b,z),1.3,'#9d7134',9)
    for y in np.arange(-380,335,94):
        cyl(g['iron'],(-296,y,-3),(-296,y,44),1.6,'#5a5049')
        blk(g['win'],(-298,y-2,41),(-294,y+2,47),'#ffb763')
        blk(g['paint'],(-301,y-5,47),(-291,y+5,48.4),'#81674c')
        if y<260: W.lights(g,(-296,y,42),(-296,y+94,42),9,3)
    for j in range(3):
        y=np.linspace(-455,316,160)
        x=-207+7*np.sin(y*.022)+3*j+3*np.cos(y*.08+j)
        tb(g['rub'],np.c_[x,y,np.full(len(y),1.6)],1.2,lin('#2d2724'),8)
    for y in (-257,-62,100,218):
        t=np.linspace(0,1,50)
        tb(g['rub'],np.c_[-210+190*t,y+12*np.sin(8*t),np.full(50,1.6)],1.,lin('#342923'),7)
    for y in (-383,-347,257,286):
        for x in (-278,-244): crate(g,(x,y,1),(27,23,18),R(-.15,.15),'#766047')
    for i in range(4): drumcan(g,(-32-20*(i%2),-358+23*(i//2),1),'#853e2c')
    container(g,(-123,-409,0),112,61,49,'#595c56',.02)
    for x in (-146,-110,-74):
        ibeam(g['iron'],(x,303,0),(x,303,102),6)
        ibeam(g['iron'],(x,303,65),(x+18,325,101),4)
        ibeam(g['iron'],(x,328,2),(x,363,101),5)
        ibeam(g['iron'],(x,303,16),(x,354,79),3.6)
    for z in (18,64,98): ibeam(g['iron'],(-152,304,z),(-64,304,z),4)
    W.cab(g)
    hut(g)
    place(g,'墙头',m)
    photo('wall_top',(-560,-680,150,540),K,m,tiles=2)

if __name__ == '__main__':
    for name in ARGS or ['face','gate','top']: {'face':face,'gate':gate,'top':top}[name]()
