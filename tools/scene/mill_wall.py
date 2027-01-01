"""老车间留下的一段红砖墙，缺口拿钢板、旧砖、枕木补。墙面按世界高度裁，墙头跟着等级升降，工位和塔顶站位沿用河湾。"""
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

BRICK = ['#7f4c3c','#734438','#895645','#673e34','#795044','#8d6350','#6c463b','#573830']
OLDCONC = ['#6b675f','#736e64','#625e57']
NEWER = ['#9a6a4c','#a5745a','#8d6048','#a3694f']
CLINKER = ['#564039','#4c3a35','#61463c','#6a4a3e']
def lay(g, o, M, w, h, c=4.2, l=10.2, dp=4.4, pal=BRICK, skip=None, soot=None, gap=.75, jit=.35, header=6, key='brick', base=.05):
    """一面砖：o 左下角，M 是 (横, 竖, 朝外)。每隔 header 层压一层丁砖。skip(u, v) 是真的地方不砌，soot(u, v) 是熏黑几成"""
    U,Z,S=[],[],[]
    for j in range(int(math.ceil(h/c))):
        ll=l*.5 if header and j%header==header-1 else l
        v=(j+.5)*c; e=min(c,h-j*c)
        if e<c*.5: break
        u=-(j%2)*ll*.5-.01
        while u<w:
            x0,x1=max(u,0),min(u+ll,w)
            if x1-x0>1.6: U.append((x0+x1)/2); Z.append(j*c+e/2); S.append((x1-x0-gap,e-gap,dp))
            u+=ll
    U,Z,S=np.array(U),np.array(Z),np.array(S)
    if skip is not None:
        ok=~skip(U,Z); U,Z,S=U[ok],Z[ok],S[ok]
    n=len(U)
    if not n: return
    V,F=stone((10,4,4),.16,3,0); V=V/np.array([5,2,2])
    P=V[None]*S[:,None]/2
    P[...,2]+=rng.normal(0,jit,n)[:,None]-dp/2
    a=rng.normal(0,.012,n)[:,None]; P[...,1]+=a*P[...,0]
    P[...,0]+=U[:,None]; P[...,1]+=Z[:,None]
    C=np.array([lin(q) for q in pal])[rng.integers(len(pal),size=n)]*rng.uniform(.82,1.14,n)[:,None]
    t=np.clip((soot(U,Z) if soot is not None else 0)+rng.uniform(-.06,.06,n)+base,0,.8)*np.ones(n)
    m=len(V)
    g[key].add(np.asarray(o,float)+P.reshape(-1,3)@M,(F[None]+np.arange(n)[:,None,None]*m).reshape(-1,F.shape[1]),np.repeat(C,m,0),np.repeat(t,m))
def arch(g, x, yc, z, w, rise, th=7.5, pal=CLINKER):
    """拱券：一圈立砌的砖，中间一块石头"""
    r=(w*w/4+rise*rise)/(2*rise); t0=math.asin(min(1,w/2/r)); n=max(5,int(2*t0*r/4.4)); n+=1-n%2
    for i in range(n):
        t=-t0+(i+.5)/n*2*t0; d=np.array([0,math.sin(t),math.cos(t)]); q=np.array([0,math.cos(t),-math.sin(t)]); c=np.array([0,yc,z+rise-r])
        k=i==n//2; M=np.stack([q,d,(1,0,0)])
        ww=2*t0*r/n-.6
        slab(g['conc' if k else 'brick'],c+d*(r-(1 if k else 0))-q*ww/2+(x-3,0,0),M,ww,th+(3 if k else 0),5+(1.4 if k else 0),lin('#8f8a80') if k else pick(pal),.14,3,.01)
def face():
    g, m = start(81)
    # 老车间留下来的一段山墙：一跨一跨的砖垛，拱窗都封死了。墙塌过的地方拿旧砖、水泥块、钢板补，越往上补得越乱。
    blk(g['conc'], (-16,-850,-14), (-5.6,336,439), '#4d463e')
    PIL=[-792+112*k for k in range(8)]+[62,174,286]        # 砖垛，躲开门
    WIN=[]                                             # (中心 y, 底, 宽, 直的有多高, 拱高, 怎么封的)
    for i,(a,b) in enumerate(zip(PIL[:-1],PIL[1:])):
        c=(a+b)/2
        if a!=62 and i%2: WIN.append((c,26,54,46,15,(0,1,4,3,0)[i//2%5]))
        if i%2==0: WIN.append((c,136,62,50,11,(4,0,1,0,4,0)[i//2%6]))
        if i%4==1: WIN.append((c,250,46,42,10,(1,0,4)[i//4%3]))
    def hole(u,v,pad=0):
        y,z=u-840,v-14; o=np.zeros(len(u),bool)
        for c,z0,w,h,r,_ in WIN:
            k=np.clip(1-((y-c)/(w/2+.1))**2,0,1)
            o|=(abs(y-c)<w/2+pad)&(z>z0-pad)&(z<z0+h+r*k+pad)
        return o
    broke=lambda u,v:fbm(u*.021,v*.03,0,31,3)+.25*fbm(u*.14,v*.2,0,32,2)
    def skip(u,v): return hole(u,v)|(broke(u,v)>.60)|(rng.random(len(u))<.008)
    def smoke(u,v):
        y,z=u-840,v-14
        s=.10*ss(.0,.6,fbm(y*.012,z*.02,0,40))+.34*ss(26,-10,z)
        for c,z0,w,h,r,q in WIN: s+=.34*np.exp(-((y-c)/(w*.42))**2)*ss(-4,10,z-z0-h)*ss(52,8,z-z0-h)
        return s
    # 一段一段的颜色：下头是老墙，222 以上是后来垒的，砖杂
    lay(g,(0,-840,-14),B,1176,236,c=6.2,l=17,dp=5,gap=1.15,pal=BRICK,skip=skip,soot=smoke,jit=.45)
    off=lambda f,d:(lambda u,v:f(u,v+d))
    yy,zz=np.meshgrid(np.arange(-840,337,3.),np.arange(-14,440,3.),indexing='ij'); v,f=grid(np.full(yy.shape,-1.7),yy,zz); U,Q=yy.ravel()+840,zz.ravel()+14
    gone=hole(U,Q,2)|(broke(U,Q)>.58); g['conc'].add(v,f[~gone[f].any(1)][:,::-1],lin('#7c7264')*(1+.2*fbm(U*.05,Q*.05,0,77))[:,None],np.clip(smoke(U,Q),0,.6))
    lay(g,(.4,-840,222),B,1176,216,c=6.6,l=18,dp=5,gap=1.25,pal=BRICK+NEWER+CLINKER,skip=off(skip,236),soot=off(smoke,236),jit=.7,header=5)
    lay(g,(-4.6,-840,-14),B,1176,452,c=6.2,l=17,gap=1.15,pal=CLINKER,skip=lambda u,v:~((broke(u,v)>.5)|hole(u,v,3)),jit=.8,base=.3)        # 塌掉的地方露出里头一层
    # 砖垛、腰线、压顶
    for y in PIL:
        for z0,z1,d in ((-14,112,8),(112,222,6),(222,438,5)):
            lay(g,(d,y-10,z0),B,20,z1-z0,header=2,c=6.2,l=20,gap=1.1,pal=BRICK,soot=lambda u,v:.05+.3*ss(30,-5,v+z0),dp=d+4)
        for z in (108,218,330): blk(g['conc'],(-2,y-11,z),(10,y+11,z+5),pick(OLDCONC),.12,3,.02)
    for z in (106,216):
        for j,(d,pal) in enumerate(((2.4,BRICK),(4.2,CLINKER))): lay(g,(d,-840,z+4.2*j),B,1176,4.2,c=4.2,l=5.4 if j==0 else 10,header=0,pal=pal,dp=7,skip=lambda u,v:((u-840)>78)&((u-840)<160)&(z<112))
    # 窗洞怎么封的：0 砌死，1 钢板，2 瓦楞铁，3 麻袋垒射击孔，4 留着旧窗框
    for c,z0,w,h,r,q in WIN:
        arch(g,2,c,z0+h,w,r)
        blk(g['conc'],(-4,c-w/2-3,z0-3.4),(4,c+w/2+3,z0),pick(OLDCONC),.1,4,.02)
        cut=lambda u,v:v>h+r*np.clip(1-((u-w/2)/(w/2))**2,0,1)-.6
        if q==0: lay(g,(-3,c-w/2,z0),B,w,h+r,pal=NEWER if z0<200 else CLINKER,skip=cut,jit=.5,header=0)
        elif q==1:
            for i in range(2): slab(g['paint'],(-1,c-w/2+1+i*w*.5+R(-2,2),z0+1),B @ rot(R(-.03,.03),0,0).T,w*.5+R(-1,3),h+r*.45,2,pick(PLATES),.1,5,.012)
            for z in (z0+9,z0+h*.5,z0+h-3): ibeam(g['iron'],(3,c-w/2-5,z),(3,c+w/2+5,z+R(-1,1)),3.6)
        elif q==2:
            corr(g['paint'],(-1,c-w/2-2,z0),B @ rot(R(-.03,.03),0,0).T,w+5,h+r*.5,pick(PAINT),6,2)
            for s in (-1,1): plank(g['wood'],(3,c-w/2-5,z0+h*.5-s*14),(3,c+w/2+5,z0+h*.5+s*14),6,2.4,pick(WOOD),(1,0,0),3+s,6)
        elif q==3:
            for j in range(int(h/6.4)):
                for i in range(3):
                    if j in (3,4) and i==1: continue
                    bag(g['bag'],(-3+R(-.6,.6),c+(i-1)*17.4+(4 if j%2 else -3),z0+3.6+6.3*j),R(-.1,.1),.98)
            ibeam(g['iron'],(-1,c-w/2,z0+h-2),(-1,c+w/2,z0+h-2),4)
        else:
            blk(g['glass'],(-5,c-w/2,z0),(-4,c+w/2,z0+h+r),'#15191a')
            for u in np.linspace(-w/2+1,w/2-1,5): blk(g['iron'],(-4,c+u-.8,z0),(-1.6,c+u+.8,z0+h+r*.6),'#4b4138',0,1)
            for v in np.linspace(2,h,4): blk(g['iron'],(-4,c-w/2,z0+v-.8),(-1.6,c+w/2,z0+v+.8),'#4b4138',0,1)
            for i in range(7): u,v=rng.integers(4),rng.integers(3); slab(g['glass'],(-3.6,c-w/2+2+u*(w-2)/4,z0+3+v*(h-2)/3),B,(w-2)/4-2,(h-2)/3-2,.6,lin('#5d6a66')*R(.6,1.1),0,1)
            for s in (-1,1): plank(g['wood'],(1,c-w/2-4,z0+h*.4+s*9),(1,c+w/2+4,z0+h*.4+s*9+R(-5,5)),6.4,2.2,pick(WOOD),(1,0,0),5+s,6)
    # 大窟窿：水泥块、钢板、旧枕木堵上
    for y,z,w,h,k in ((-742,80,46,40,1),(-430,96,44,30,0),(-214,196,50,36,1),(44,206,46,30,0),(-560,330,66,36,1),(-250,350,54,34,2),(206,344,56,34,0)):
        if k==0:
            for j in range(int(h/10)):
                for i in range(int(w/21)+1): slab(g['conc'],(.6+R(-.5,1),y+i*21-(j%2)*9,z+j*10),B @ rot(R(-.03,.03),0,0).T,20.2,9.4,5,pick(OLDCONC),.12,4,.02,.05)
        elif k==1:
            slab(g['paint'],(2.2,y,z),B @ rot(R(-.07,.07),0,0).T,w,h,2,pick(PLATES),.08,6,.012)
            for u in (4,w-4):
                for v in (4,h/2,h-4): cyl(g['iron'],(4,y+u,z+v),(6,y+u,z+v),1.4,'#8d8272',8)
        else:
            for j in range(int(h/7)): plank(g['wood'],(3,y-R(2,9),z+j*7+3),(3,y+w+R(2,9),z+j*7+3+R(-1,1)),6.4,4,pick(['#5a4636','#66503c','#4b3b2f']),(1,0,0),j,6,al=.15)
    # 拉住老墙的铁件：墙锚、通长的槽钢、拉索
    for z in (222,330): ibeam(g['iron'],(6,-845,z+3),(6,336,z+3),6)
    for y in PIL:
        for z in (92,200,300,408):
            for a in (0,.785): plank(g['iron'],(9,y-7*math.cos(a),z-7*math.sin(a)),(9,y+7*math.cos(a),z+7*math.sin(a)),2.6,1.6,lin('#51453c'),(1,0,0),1,3); plank(g['iron'],(9,y+7*math.sin(a),z-7*math.cos(a)),(9,y-7*math.sin(a),z+7*math.cos(a)),2.6,1.6,lin('#51453c'),(1,0,0),1,3)
            cyl(g['iron'],(9,y,z),(12,y,z),2.2,'#7d7468',8)
    for y in (-848+224*i for i in range(4)): ibeam(g['iron'],(25,y+30,-2),(5,y+30,72),5.4)
    ibeam(g['iron'],(25,216,-2),(5,216,72),5.4)
    for y in (-512,-176,300):        # 排水管
        cyl(g['iron'],(9,y+14,8),(9,y+14,438),2.9,'#5a4a3e',12); tb(g['iron'],[(9,y+14,9),(10,y+14,3),(17,y+15,0)],2.9,lin('#5a4a3e'),12)
        for z in range(40,430,64): blk(g['iron'],(4,y+10,z),(11,y+18,z+2.4),'#4a4038')
    for y,z in ((-330,190),(200,190)):
        t=np.linspace(0,1,32); tb(g['rub'],np.c_[np.full(32,11.),y+112*t,z-50*t*(1-t)],1.1,lin('#262527'))
    # 通往铁路的检修门，两侧设立柱，留出墙脚的倾倒位置。
    hatch(g)
    for y in (-96,-61,210,255):
        wheel(g['iron'],18,y,10,12)
        cyl(g['iron'],(18,y,10),(18,y+24,10),3,'#51443b')
    # 墙脚掉下来的砖
    for i in range(520):
        y=R(-840,330)
        if 78<y<160: continue
        v,f=stone((9.4*R(.4,1),3.8,4.4),.2,2,0); g['brick'].add(v@rot(*rng.uniform(-3,3,3)).T+(R(5,30)*R(.5,1),y,R(1,3.4)),f,pick(BRICK),.12)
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

def hatch(g):
    """通往外头的检修门，门灯在 gate 里单拍"""
    for j in range(2):
        a=85+34*j
        slab(g['paint'],(10,a,-5),B,33.6,83,3,lin(['#4c504b','#544a40'][j]),.08,6)
        for z in (6,35,65): ibeam(g['iron'],(13,a,z),(13,a+33,z),4)
        ibeam(g['iron'],(13,a,7+58*j),(13,a+33,65-58*j),3.6)
        for i in range(6): slab(g['bag'],(11.8,a+5*i,69),B @ rot(-.35,0,0).T,4.92,7,.5,lin('#b08030' if i%2 else '#262525'),.1,2)
    for y in (82,155): ibeam(g['iron'],(12,y,-5),(12,y,85),8)
    ibeam(g['iron'],(12,78,84),(12,159,84),8)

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

def top(only=False):
    g,m=start(65)
    # 砖墙的顶面：外沿、里沿各压两皮砖，中间抹的旧水泥面，裂了、脏了，靠边剥开的几处才露出底下的砖（她说满地红砖怪），洞口盖钢板和木板。
    blk(g['conc'],(-300,-840,-12),(1,336,-2.6),'#6b6256')
    UPM=np.stack([(0,1,0),(-1,0,0),(0,0,1)])
    near=lambda x:ss(34,0,np.minimum(x+283,-17-x))          # 靠里外两条边的地方
    slick=lambda y,x:.70+fbm(x*.017,y*.013,0,71,4)+.12*fbm(x*.09,y*.09,0,72,2)-.40*near(x)
    bare=lambda u,v:slick(v-840,u-283)>.10
    lay(g,(-283,-840,0),np.eye(3),266,1176,c=6.6,l=14.6,dp=4,gap=1.,pal=['#8f6150','#855648','#996a56','#7c5043','#927060'],skip=lambda u,v:bare(u,v)|(rng.random(len(u))<.006),jit=.2,header=0,soot=lambda u,v:.10*ss(-.1,.5,fbm(v*.02,u*.03,0,9)))
    # 水泥面：比砖高一点，边上啃得不齐，划着分格缝
    q=2.
    yy,xx=np.meshgrid(np.arange(-840,337,q),np.arange(-283,-17,q),indexing='ij')
    k=slick(yy,xx)-.10; z=np.where(k>0,.25+.5*ss(0,.05,k)+.16*fbm(xx*.06,yy*.06,0,5,2),-4)
    joint=(np.abs((yy+840)%78-39)>37.6)|(np.abs((xx+283)%66-33)>31.8); z=np.where(joint&(k>0),z-.5,z); z=np.where(k>0,z-.55*ss(.016,.004,np.abs(fbm(xx*.021,yy*.017,0,31,3))),z)
    v,f=grid(xx,yy,z); ok=k.ravel()[f].min(1)>-.02
    # 裂缝顺着两组噪声的零线走；油渍、铁锈水、车轮印压暗
    f1=np.abs(fbm(xx*.021,yy*.017,0,31,3)); crack=ss(.016,.004,f1)*ss(.0,.25,fbm(xx*.011,yy*.009,0,32,2)+.12)
    oil=ss(.24,.52,fbm(xx*.028,yy*.022,0,33,3)); rust=ss(.22,.6,fbm(xx*.05,yy*.014,0,34,3)); lane=np.exp(-((xx+128+9*np.sin(yy*.013))/13)**2)+np.exp(-((xx+206+9*np.sin(yy*.013))/13)**2)
    tone=1+.22*fbm(xx*.02,yy*.02,0,8)+.10*fbm(xx*.11,yy*.11,0,12,2)-.13*lane*(.6+.4*fbm(xx*.1,yy*.02,0,13,2))
    col=lin('#7f7a70')*tone[...,None]; col=col*(1-.42*oil[...,None]); col=col*(1-.34*rust[...,None])+lin('#6f4630')*(.34*rust[...,None]); col*=(np.where(joint,.60,1)*(1-.62*crack))[...,None]
    g['conc'].add(v,f[ok][:,::-1],col.reshape(-1,3),np.clip(.1*ss(.05,.5,fbm(xx*.03,yy*.03,0,14)),0,1).ravel())
    for x0,w in ((2,20),(-283,17)):        # 里外两道立砌的压顶
        lay(g,(x0,-840,1.6),UPM,1176,w,c=w/2,l=5.2,dp=5.4,pal=BRICK,jit=.3,header=0,skip=lambda u,v:rng.random(len(u))<.02,soot=lambda u,v:.06+.2*ss(.1,.6,fbm(u*.03,v,0,3)))
    for x,y,w,h in ((-204,-246,64,44),(-96,-188,52,58),(-262,-98,46,52),(-150,24,50,40),(-262,150,44,56),(-96,206,48,38),(-212,-620,60,50),(-110,-560,54,60),(-250,-470,50,42),(-92,-30,44,62),(-246,-24,58,40),(-88,110,46,52),(-176,-742,56,46)):
        slab(g['paint'],(x,y,.9),rot(0,0,R(-.05,.05)),w,h,1.3,pick(PLATES),.06,6,.008)
        for u in (4,w-4):
            for d in (4,h-4): cyl(g['iron'],(x+u,y+d,2),(x+u,y+d,3),1.1,'#877c6d',8)
    for x,y,w,n in ((-150,-130,62,6),(-252,58,56,7),(-118,92,60,6),(-232,-360,64,7),(-120,-700,60,7)):
        for i in range(n): plank(g['wood'],(x+R(-4,2),y+i*6.2,1.6),(x+w+R(-3,5),y+i*6.2+R(-.6,.6),1.6),5.6,1.9,pick(WOOD),(0,0,1),i,5)
    # 两头的矮砖垛，缺口拿管子拦着；正面留给工位
    for x in (-297,-4):
        for a,b in ([(-840,336)] if x<-9 else [(-840,-316),(226,336)]):
            y=a
            while y<b-12:
                w=min(R(34,62),b-y); h=R(10,23)
                if rng.random()<.66:
                    top_=lambda u,v,h=h,w=w,s=R(0,99):v>h-5*np.abs(fbm(u*.12,s,0,2,2))*2
                    lay(g,(x+5,y,0),np.stack([(0,1,0),(0,0,1),(1,0,0)]),w,h+4,dp=10,header=3,l=10,pal=BRICK+NEWER,skip=top_,jit=.3)
                else:
                    for u in (2,w-2): cyl(g['iron'],(x,y+u,-3),(x,y+u,23),1.6,'#65564b',9)
                    for z in (11,21): cyl(g['iron'],(x,y-1,z),(x,y+w+1,z+R(-1,1)),1.25,'#7e5d33',9)
                y+=w
    for y in np.arange(-428,335,94):
        cyl(g['iron'],(-294,y,-3),(-294,y,44),1.6,'#5a5049')
        blk(g['win'],(-296,y-2,41),(-292,y+2,47),'#ffb763')
        blk(g['paint'],(-299,y-5,47),(-289,y+5,48.4),'#81674c')
        if y<240: W.lights(g,(-294,y,42),(-294,y+94,42),9,3)
    for j in range(3):
        y=np.linspace(-380,316,160)
        x=-207+7*np.sin(y*.022)+3*j+3*np.cos(y*.08+j); x=x+ss(-296,-372,y)*(-136+2*j-x)        # 从小房子后墙接进去，房子左边留给点点的床
        tb(g['rub'],np.c_[x,y,np.full(len(y),2.6)],1.2,lin('#2d2724'),8)
    for y,xs in ((-383,(-280,)),(-347,(-280,)),(257,(-278,-244)),(286,(-278,-244))):        # 小房子左边、后头是去床边的路，别堆东西
        for x in xs: crate(g,(x,y,1),(27,23,18),R(-.15,.15),'#766047')
    for i in range(4): drumcan(g,(-32-20*(i%2),-358+23*(i//2),1),'#853e2c')
    # 一摞没用完的砖；小锅炉房，砖砌的，铁皮顶
    for x,y in ((-60,-392),(-262,226)):
        for j in range(4):
            for i in range(4):
                for k in range(2): blk(g['brick'],(x+k*11,y+i*5.2,1+j*4.4),(x+10.4+k*11,y+4.8+i*5.2,5+j*4.4),pick(BRICK),.14,2)
    X0,X1,Y0,Y1=-150,-67,-440,-358; a=W.since(g)
    blk(g['conc'],(X0+4,Y0+4,-2),(X1-4,Y1-4,45),'#3c3530')
    lay(g,(X0,Y0,0),np.stack([(1,0,0),(0,0,1),(0,-1,0)]),X1-X0,46,pal=BRICK,skip=lambda u,v:(abs(u-18)<11)&(v<31)|(abs(u-56)<13)&(v>14)&(v<31))
    lay(g,(X1,Y0,0),np.stack([(0,1,0),(0,0,1),(1,0,0)]),Y1-Y0,46,pal=BRICK)
    slab(g['paint'],(X0+8,Y0+2,0),fr((1,0,0),(0,0,1)),20,30,1.6,lin('#5c4a3a'),.1,4,.01); W.pane(g,(X0+44,Y0+2,15),fr((1,0,0),(0,0,1)),24,15,2)
    corr(g['paint'],(X0-5,Y0-7,47),fr((1,0,0),(0,1,.07)),47,97,lin('#7d8486'),6.5,2,trap=False); corr(g['paint'],(X0+40,Y0-7,47.8),fr((1,0,0),(0,1,.07)),48,97,lin('#86604a'),6.5,2,trap=False)
    lay(g,(X0+55,Y1-20,44),np.stack([(1,0,0),(0,0,1),(0,-1,0)]),16,34,header=0,l=8,pal=CLINKER); lay(g,(X0+71,Y1-20,44),np.stack([(0,1,0),(0,0,1),(1,0,0)]),16,34,header=0,l=8,pal=CLINKER); blk(g['conc'],(X0+53,Y1-22,77),(X0+73,Y1-2,81),'#6d665c',.1,3)
    if only: return W.hutmask(g,m,a)
    for x in (-146,-110,-74):
        ibeam(g['iron'],(x,303,0),(x,303,102),6)
        ibeam(g['iron'],(x,303,65),(x+18,325,101),4)
        ibeam(g['iron'],(x,328,2),(x,363,101),5)
        ibeam(g['iron'],(x,303,16),(x,354,79),3.6)
    for z in (18,64,98): ibeam(g['iron'],(-152,304,z),(-64,304,z),4)
    W.landing(g); W.cab(g)
    hut(g)
    place(g,'墙头',m)
    photo('wall_top',(-560,-680,150,540),K,m,tiles=2)

if __name__ == '__main__':
    for name in ARGS or ['face','gate','top']: {'face':face,'gate':gate,'top':top,'hut':lambda: top(True)}[name]()
