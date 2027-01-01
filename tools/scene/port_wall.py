"""海运箱码起来的墙。墙面按真实高度截断，墙头就是最上一层箱子的顶，跳板、轮胎和栏杆随它一起上移。"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from port import *
from mill_wall import W,mark,B,gate,hatch
K=TEST or 2.4

def door(g,y,z,w,h,c):
    # 部分箱子横放，门朝海。四根锁杠和两扇门之间要有暗缝。
    blk(g['iron'],(-51,y,z),(.4,y+w,z+h),'#353733')
    for j in range(2):
        a=y+w*.5*j
        slab(g['paint'],(1,a+1,z+1.2),B,w*.5-2,h-2.4,2.4,lin(c),.038,3)
        for v in (6,19,32):
            slab(g['paint'],(2.7,a+2,z+v),B,w*.5-4,6,1.1,lin(c)*.77,.08,3)
        for b in (6,w*.5-6):
            cyl(g['iron'],(4,a+b,z+2),(4,a+b,z+h-2),1.04,'#ada28b',10)
            for u in (4,20,h-5):blk(g['iron'],(3.6,a+b-1.6,z+u),(5.6,a+b+1.6,z+u+2.1),'#695e4d')
            cyl(g['iron'],(5,a+b,z+15),(6.5,a+b+5-10*j,z+13),.86,'#bcb299',7)

def hut(g):
    """半截海运箱搁在瞭望亭底下，朝里那面开了窗，门朝外"""
    W.loft(g); F=fr((1,0,0),(0,0,1)); Z=W.LZ
    blk(g['iron'],(-136,246,Z+1),(-44,318,Z+45),'#2b2926')
    corr(g['paint'],(-138,242,Z+3),F,98,42,lin('#3d5a66'),6.4,2.2); corr(g['paint'],(-40,244,Z+3),B,76,42,lin('#3d5a66')*.9,6.4,2.)
    for z in (Z,Z+44): blk(g['iron'],(-141,239,z),(-37,243,z+4),'#3a4f58',.1,3); blk(g['iron'],(-41,239,z),(-37,323,z+4),'#3a4f58',.1,3)
    for x in (-139,-39): blk(g['iron'],(x-2.4,238,Z),(x+2.4,243,Z+48),'#33474f',.1,3)
    n={k:len(q.V) for k,q in g.items()}; door(g,262,Z+4,54,40,'#8c4a34')        # 门是照墙面 x = 0 画的，挪到箱子这头
    for k,q in g.items(): q.V[n[k]:]=[v+(-40.,0,0) for v in q.V[n[k]:]]
    W.pane(g,(-104,239,Z+11),F,25,16,2); W.pane(g,(-70,239,Z+11),F,22,16,2)
    slab(g['paint'],(-134,238.6,Z+9),F,24,20,1.2,lin('#8a7340'),.1,4,.01)
    ring(g['bag'],(-122,236,Z+17),6.5,1.9,'#b5643c')
    corr(g['paint'],(-144,218,W.LTOP-1.6),fr((1,0,0),(0,1,0)),58,84,lin('#4a6a76'),6.4,1.2,trap=False); corr(g['paint'],(-88,218,W.LTOP-1.2),fr((1,0,0),(0,1,0)),60,84,lin('#456470'),6.4,1.2,trap=False)
    for x in (-144,-86,-30): ibeam(g['iron'],(x,217,W.LTOP-4.6),(x,301,W.LTOP-4.6),4.4)
    for y in (232,262,288): plank(g['wood'],(-142,y,W.LTOP),(-32,y+R(-2,2),W.LTOP),11,2,pick(WOOD),(0,0,1),int(y),5)
    W.parapet(g)

def shack(g):
    """墙头近处的小屋：半截海运箱，朝里那头开了门窗。左边的墙根是点点的床（walltop.js 的 NEST）"""
    X0,X1,Y0,L=-150,-87,-462,117; c=lin('#54707c'); F=fr((1,0,0),(0,0,1))
    cargo(g,Y0,0,L,c,X1,X1-X0,47.); blk(g['iron'],(X0+3,Y0+2.4,2),(X1-3,Y0+L-4,44),'#26231f')
    corr(g['box'],(X0+4,Y0+1.6,4),F,X1-X0-8,39,c*.94,7.4,2.2,dent=1.2)
    slab(g['paint'],(X0+9,Y0-1.,1.5),F,19,33,2,lin('#8c4a34'),.07,4,.01); cyl(g['iron'],(X0+24,Y0-3.4,15),(X0+24,Y0-3.4,20),.8,'#bcb299',7)
    slab(g['iron'],(X0+33,Y0-.6,15),F,23,18,1.4,lin('#3a4a52'),.08,3,.01); W.pane(g,(X0+35,Y0-2.2,17),F,19,14,2)
    slab(g['paint'],(X0+12,Y0+30,48.4),rot(0,0,.05),34,30,1.3,lin('#7a5340'),.06,5,.01); tire(g['rub'],(X0+20,Y0+88,51),10,6.5); tire(g['rub'],(X0+46,Y0+12,51),8.6,6)
    pipe(g['iron'],(X1-14,Y0+92,46),(X1-14,Y0+92,66),2.6,'#5d5650'); tire(g['iron'],(X1-14,Y0+92,66),4.4,3)
    for y in (Y0+50,Y0+70): plank(g['wood'],(X0+4,y,49.4),(X1-4,y+R(-2,2),49.4),8,2,pick(WOOD),(0,0,1),int(y),5)

FADE=['#7e4a3d','#4f6570','#5d6c56','#8c7b52','#7d7b73','#6c4f42','#465b62','#8b6249']       # 晒退了色的箱子
def paints(g,m): g['box']=Geo(); m['box']=mat('箱漆',.62,.32,.06,.22,grime=.66,metal=.1,rust=.34,stretch=(1,1,.14))
def cargo(g,y,z,L,c,x1=0.,W_=50,H=48.6,roof=True,side=True,n=None):
    """一只箱子：长边沿墙。x1 是朝外那面，z 是箱底。侧板是竖着的大波纹，顶板的棱横着走，四角有锁孔"""
    c=lin(c) if isinstance(c,str) else c; x0=x1-W_; ed=c*1.12
    if side:
        corr(g['box'],(x1-1.8,y+3,z+3.6),B,L-6,H-7.4,c,7.4,3.,dent=1.5)
        if n: slab(g['box'],(x1-.9,y+L*.60,z+H*.56),B,46,15,1.3,c*.94,.05,3); mark(g['box'],x1+.3,y+L*.60+5,z+H*.56+2,n,.72)
    else: blk(g['iron'],(x1-4,y+2,z+2),(x1-2,y+L-2,z+H-2),'#332f2b')
    if roof:
        corr(g['box'],(x1-2.5,y+3,z+H-.8),np.stack([(0,1,0),(-1,0,0),(0,0,1)]),L-6,W_-5,c,11.7,2.3,dent=.9)
        blk(g['iron'],(x0+2,y+2,z+H-5),(x1-2,y+L-2,z+H-3),'#2f2c29')
    for x in (x0+2,x1-2):
        for v in (1.9,H-1.9): blk(g['box'],(x-2.2,y+1,z+v-1.9),(x+2.2,y+L-1,z+v+2.1),ed*R(.9,1.1),.12,5,.006)
    for u in (y+1.8,y+L-1.8):
        for v in (1.9,H-1.9): blk(g['box'],(x0+1,u-1.8,z+v-1.9),(x1-1,u+1.8,z+v+1.9),ed*R(.9,1.1),.12,4,.006)
        for x in (x0+1.8,x1-1.8): blk(g['box'],(x-2,u-1.9,z),(x+2,u+1.9,z+H),ed,.12,3)
        for x in (x0+2.6,x1-2.2):
            for v in (0,H-5): blk(g['iron'],(x-3,u-3,z+v-.2),(x+3,u+3,z+v+5.2),'#57504a',.14,3)
            blk(g['rub'],(x-1.1,u-1.7,z+H+.1),(x+1.1,u+1.7,z+H+.4),'#15130f',0,1)
        blk(g['rub'],(x1+.9,u-1.2,z+1.2),(x1+1.3,u+1.2,z+3.8),'#15130f',0,1); blk(g['rub'],(x1+.9,u-1.2,z+H-3.8),(x1+1.3,u+1.2,z+H-1.2),'#15130f',0,1)

def face():
    g,m=fresh(502); paints(g,m)
    # 两种长度的海运箱错开码，一层压一层。掉漆、凹坑、焊上的补丁留在箱子自己身上，别的零碎少放。
    blk(g['iron'], (-106,-849,-18),(-10,348,441),'#2c2a27')
    for j in range(9):
        z=j*50-5; y=-900+(j*73)%160; i=0
        while y<336:
            L=234 if (i*2+j)%3 else 117
            if 336-y-L<60: L=336-y
            c=FADE[(3*i+j*5+i*j//3)%8]
            if j<2 and y<160 and y+L>80:        # 门这儿让开
                for a,b in ((y,79),(161,y+L)):
                    if b-a>30: cargo(g,a,z,b-a,c,R(-.5,1),H=48.6)
            elif (2*i+3*j)%7==3 and L==117: door(g,y,z,58,48.6,c); door(g,y+59,z,57,48.6,FADE[(i+3*j)%8])
            else: cargo(g,y,z,L-1.4,c,R(-.6,1.4),n=(110+(j*211+i*77)%780) if (i+j)%2 else None)
            if (i+2*j)%5==1: slab(g['paint'],(2.4,y+R(20,60),z+R(6,16)),B@rot(R(-.06,.06),0,0).T,R(30,52),R(20,28),1.8,lin(['#5b6062','#6a5a4e','#54585a'][j%3]),.1,4,.02)
            y+=L; i+=1
        for a in np.arange(-830,290,58): blk(g['wood'],(-3,a+(j%3)*17,z+47.6),(3.6,a+5+(j%3)*17,z+50.2),'#7d5d3f',.12,2,.02)
    blk(g['iron'],(-12,79,-10),(-2,161,96),'#2a2724')
    hatch(g)
    # 绑箱子的拉杆和花篮螺丝，隔几只一副；防撞胎只挂下面两排
    for y,z in ((-760,45),(-560,145),(-404,45),(-214,145),(-60,45),(36,145),(210,45),(-330,245),(120,245),(276,145)):
        for s in (1,-1):
            cyl(g['iron'],(6,y-20*s,z+3),(6.6,y+20*s,z+46),1.05,'#8b7d68',7); cyl(g['iron'],(6,y-20*s+6*s,z+9),(6.2,y-20*s+11*s,z+14.6),1.9,'#6a5f50',8)
    for y in range(-768,342,186):
        for z in (34,82):
            if 60<y<175: continue
            for s in (-1,1): cyl(g['iron'],(4,y,z+25),(9,y+s*6,z+8),.9,'#4c4335',7)
            tire(g['rub'],(9,y,z),14,8,rot(0,math.pi/2,0))
    rocks(g['soil'],np.c_[rng.uniform(5,24,240),rng.uniform(-820,330,240),np.zeros(240)],rng.uniform(1,5.5,240),('#57534b','#48453e','#6a6357'))
    place(g,'箱墙',m)
    box=(-330,-140,200,740)
    render('wall_face',box,K,m,face=True,glow=False)
    if TEST:return
    override('n')
    mt=bpy.context.view_layer.material_override
    n,l=mt.node_tree.nodes,mt.node_tree.links
    e=next(v for v in n if v.type=='EMISSION')
    geo,s,q=[n.new('ShaderNode'+v) for v in ('NewGeometry','SeparateXYZ','Math')]
    q.operation='DIVIDE'
    q.inputs[1].default_value=512
    l.new(geo.outputs['Position'],s.inputs[0]);l.new(s.outputs[2],q.inputs[0]);l.new(q.outputs[0],e.inputs[0])
    shoot('wall_face_z',box,K/2,8,raw=True)
    override(None)

def top(only=False):
    g,m=fresh(614); paints(g,m)
    # 六排箱子并着码，人就在箱顶上走。箱缝里露着黑，常走的地方搭了跳板和花纹钢板。
    blk(g['iron'],(-300,-840,-13),(1,336,-6),'#26241f')
    for i in range(6):
        y=-960+(i*97)%190; j=0
        while y<336:
            L=117 if (i*3+j*2)%5==1 else 234
            if 336-y-L<60: L=336-y
            cargo(g,y,-48.4+R(-.5,.2),L-3,lin(FADE[[0,6,3,5,4,2,7,1,5,0,2,4,7][(i*4+j*3+(i*j)%2)%13]]),1.4-50.2*i,W_=47.4,H=48.6,side=i==0)
            y+=L; j+=1
    wd=['#917956','#877054','#746044','#766351','#84755f']
    for x,y,w,n in ((-126,-256,70,7),(-76,-120,66,8),(-176,-40,62,6),(-124,86,68,7),(-226,148,64,7),(-76,196,60,6),(-226,-176,62,6),(-176,-520,70,8),(-76,-640,64,7),(-228,-700,66,7)):        # 横跨箱缝的跳板
        for k in range(n): plank(g['wood'],(x+R(-4,3),y+k*6.4,1.9),(x+w+R(-4,5),y+k*6.4+R(-.6,.6),1.9),5.9,2,pick(wd),(0,0,1),k+int(-x),5)
    for x,y,w,h in ((-72,-44,52,46),(-122,-6,56,44),(-276,-250,56,50),(-170,212,54,44),(-64,96,48,44),(-270,40,50,48),(-122,-390,60,54),(-270,-560,58,52)):
        slab(g['paint'],(x,y,1),rot(0,0,R(-.04,.04)),w,h,1.3,pick(['#5b605e','#60605a','#665a50']),.06,5,.008)
        for v in np.arange(y+5,y+h-4,5):
            for u in np.arange(x+5,x+w-5,8): cyl(g['iron'],(u-2,v,2.4),(u+2,v+2.6,2.4),.6,'#7b7770',5)
    for y in range(-788,326,36):
        cyl(g['iron'],(-298,y,-6),(-298,y,23),1.8,'#787669',8)
        if y<283:cable(g['bag'],(-298,y,22),(-298,y+36,22),4,1.12,'#8e8264')
    for y in range(-400,320,89):
        bollard(g,-278,y,0,5)
        cyl(g['iron'],(-297,y,-5),(-297,y,40),1.6,'#534b40')
        light(g,-297,y,40,3.4)
        if y<229:W.lights(g,(-297,y,41),(-297,y+89,41),9,3)
    for y in (-620,-520,-342,248):        # 炮坑之间的缝是过道，绳圈不搁那儿
        for i in range(4):ring(g['bag'],(-264,y,2+i*1.5),10+i*.5,1.6,'#9d8765')
    for y in np.arange(-752,325,132):
        cable(g['bag'],(1,y,0),(12,y+4,-24),2,1.34,'#95825c')
        tire(g['rub'],(12,y+4,-25),15,8,rot(0,math.pi/2,0))
    a=W.since(g); shack(g)
    if only: return W.hutmask(g,m,a)
    for x,y in ((-230,-580),(-190,-580),(-44,-372),(-230,275),(-190,275)):        # 小房子左边、后头是去床边的路，别堆东西
        crate(g,(x,y,1),(31,24,23),R(-.12,.1),'#735a40')
    for x in (-146,-110,-74):
        ibeam(g['iron'],(x,303,0),(x,303,102),6)
        ibeam(g['iron'],(x,303,65),(x+18,325,101),4)
        ibeam(g['iron'],(x,328,2),(x,363,101),5)
        ibeam(g['iron'],(x,303,16),(x,354,79),3.6)
    for z in (18,64,98): ibeam(g['iron'],(-152,304,z),(-64,304,z),4)
    W.landing(g); W.cab(g)
    hut(g)
    place(g,'港口甲板',m)
    render('wall_top',(-560,-680,150,540),K,m)

if __name__=='__main__':
    for n in ARGS or ['face','gate','top']: {'face':face,'gate':gate,'top':top,'hut':lambda: top(True)}[n]()

