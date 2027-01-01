"""大坝工地的混凝土浇出来的墙：下头是支模板整浇的，往上是一块块预制块垒的，塌口露着钢筋，拿钢板和枕木撑住。墙面按世界高度裁切，墙头、护栏和工位一起升降。"""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from dam import *
from kit import _h
from mill_wall import W,hatch
K=TEST or 2.4
FACE=(-330,-140,200,740)
TOP=(-560,-680,150,540)
B=fr((0,1,0),(0,0,1))

CONCW=['#7d7c74','#86847a','#74746d','#8b887c','#6f706a']
GREEN=lin('#4c5340'); DAMP=lin('#3f403b'); LIME=lin('#a9a697'); RUST=lin('#6b4128')
def cast(g, y0, y1, z0, z1, x=0., d=1.5, boards=8.6, lift=54., hurt=None):
    """整浇的混凝土面：一条条模板印、一层层浇筑缝、拉杆孔、挂下来的水渍和锈。hurt(y, z) 大于 0 的地方剥落"""
    Y,Z=np.meshgrid(np.arange(y0,y1+d,d),np.arange(z0,z1+d,d),indexing='ij')
    k=np.floor(Z/boards); q=np.floor((Y+_h(k.astype(int),3,0,1)*90)/84); fz=Z/boards-k
    o=(_h(k.astype(int),q.astype(int),0,2)-.5)*.9+.22*fbm(Y*.05,Z*.9,0,4,2)
    o-=.5*np.exp(-(np.minimum(fz,1-fz)/.09)**2)
    fl=(Z/lift)%1; o-=1.5*np.exp(-(np.minimum(fl,1-fl)*lift/1.5)**2)
    hy=(Y+1000)%42-21; hz=(Z+500)%27-13.5; h=np.hypot(hy,hz); o-=1.8*ss(2.6,1.7,h)
    c=np.array([lin(v) for v in CONCW])[(_h(k.astype(int),q.astype(int),0,5)*5).astype(int)%5]*(1+.14*fbm(Y*.03,Z*.03,0,6))[...,None]
    run=fbm(Y*.11,Z*.006,0,12,4)        # 竖着往下淌的
    wet=ss(.10,.62,run+.30*ss(.35,1.,1-fl)); lime=ss(.34,.62,fbm(Y*.17,Z*.008,0,15,3))*ss(.0,.7,1-fl)
    c=mix(c,DAMP,.62*wet); c=mix(c,LIME,.34*lime)
    c=mix(c,RUST,.5*ss(3.4,1.,abs(hy))*ss(0,-3,hz)*ss(-13,-2,hz)*(_h(np.floor((Y+1000)/42).astype(int),np.floor((Z+500)/27).astype(int),0,8)>.55))
    c=mix(c,GREEN,.55*ss(40,-4,Z+14*fbm(Y*.04,0,0,3)))
    c=mix(c,DAMP,.75*ss(2.6,1.7,h))
    if hurt is not None:
        u=hurt(Y,Z); e=ss(0,.06,u); rag=fbm(Y*.16,Z*.16,0,22,3)
        o-=e*(4.2+1.6*rag); c=mix(c,lin('#6a655b')*(1+.3*rag)[...,None],.85*e); c=mix(c,LIME*.8,.5*ss(.0,.03,u)*ss(.10,.05,u))
    v,f=grid(x+o,Y,Z); g['conc'].add(v,f[:,::-1],np.clip(c,.004,1).reshape(-1,3))
def rebar(g, y, z, w, h, x=-2.6, s=8.):
    """剥落的地方露出来的钢筋网，有几根翘出来了"""
    for u in np.arange(3,w,s): t=np.linspace(0,1,8); out=R(4,13) if rng.random()<.25 else 0; tb(g['iron'],np.c_[x+.6*np.sin(t*9+u)+out*ss(.6,1,t),y+u+R(-1,1)*t,z+h*t],.8,lin('#6f4029')*R(.8,1.2),6)
    for u in np.arange(4,h,s): cyl(g['iron'],(x-1.2,y-2,z+u),(x-1.2,y+w+2,z+u+R(-1,1)),.75,lin('#633a27')*R(.8,1.2),6)
def block(g, y, z, w, h, x=0., col=None):
    """预制块：四边抹角，当中一个吊环，面上有气孔"""
    c=lin(pick_(CONCW)) if col is None else col; V,F=stone((15,w-1.1,h-1.),.16,10,.012,int(rng.integers(1e6))); k=fbm(V[:,1]*.09,V[:,2]*.05,0,int(rng.integers(99)),3)
    C=mix(np.tile(c*R(.86,1.1),(len(V),1)),DAMP,.5*ss(.05,.6,k+.3*ss(h*.1,-h*.5,V[:,2])))
    g['conc'].add(V@rot(R(-.012,.012),0,R(-.012,.012)).T+(x-7.5+R(-.9,1.5),y+w/2,z+h/2),F,C)
    t=np.linspace(0,math.pi,9); tb(g['iron'],np.c_[x+1.5+3.4*np.sin(t),y+w/2+3.6*np.cos(t),np.full(9,z+h*.62)],.7,lin('#704531'),6)
pick_=lambda P: P[int(rng.integers(len(P)))]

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

def shack(g):
    """墙头近处的小木屋，圆木垒的。左边的墙根是点点的床（walltop.js 的 NEST）"""
    X0,X1,Y0,Y1=-148,-86,-458,-350; F=fr((1,0,0),(0,0,1))
    blk(g['wood'],(X0+4,Y0+4,1),(X1-4,Y1-3,45),'#2a231d')
    for j in range(6):
        z=4+7.6*j
        for a,b in (((X0-5,X0+33),(X0+54,X1+5)) if j in (2,3) else ((X0-5,X1+5),)): cyl(g['wood'],(a+R(-2,2),Y0,z),(b+R(-2,2),Y0,z+R(-.3,.3)),4.1,pick(CEDAR),12)
        cyl(g['wood'],(X1,Y0-6+R(-2,2),z+3.6),(X1,Y1+4,z+3.6),4.1,pick(CEDAR),12); cyl(g['wood'],(X0,Y0-6+R(-2,2),z+3.6),(X0,Y1+4,z+3.6),4.1,pick(CEDAR),12)
    W.pane(g,(X0+34,Y0-.5,14.5),F,19,15,2); slab(g['wood'],(X0+8,Y0-4.6,0),F,19,33,2,lin('#6b4f3a'),.07,5,.01); cyl(g['iron'],(X0+23,Y0-7,15),(X0+23,Y0-7,20),.8,'#8a857b',7)
    for x in np.arange(X0-7,X1+9,8.2): plank(g['wood'],(x,Y0-10+R(-3,1),47.5),(x+R(-.5,.5),Y1+7,50.5),7.7,2.4,pick(WOOD),(0,0,1),int(-x),7)
    for y in (Y0+14,Y0+78): cyl(g['wood'],(X0-9,y,52),(X1+9,y+R(-2,2),52),3.1,pick(CEDAR),10)
    pipe(g['iron'],(X1-16,Y1-18,46),(X1-16,Y1-18,72),2.8,'#5d5650'); tire(g['iron'],(X1-16,Y1-18,72),4.6,3)

def face():
    g,m=begin_dam(69)
    blk(g['conc'],(-22,-850,-19),(-15,336,440),'#35352f')
    BAD=((-700,52,64,40),(-418,20,58,46),(-250,120,72,44),(-96,46,54,38),(30,150,60,36),(198,30,64,48),(-560,150,70,40))       # 塌掉的地方：y、底、宽、高
    def hurt(y,z):
        u=np.full(np.shape(y),-1.)
        for a,c,w,h in BAD: u=np.maximum(u,1-((y-a-w/2)/(w*.56))**2-((z-c-h/2)/(h*.58))**2+.55*fbm(y*.045,z*.045,0,41,3))
        return np.maximum(u,.9*(fbm(y*.02,z*.03,0,43,4)-.56))
    cast(g,-850,336,-18,223,hurt=hurt)
    for a,c,w,h in BAD: rebar(g,a+5,c+4,w-10,h-8)
    # 222 往上：预制块错缝垒，缝里塞着枕木和袋子，几处缺块拿钢板封上
    for j,z in enumerate(np.arange(222,440,31.)):
        y=-880+R(0,40)
        while y<335:
            w=pick_((46,62,62,78)); w=min(w,336-y); q=rng.random()
            if w>14:
                if q<.07: slab(g['paint'],(-1,y+1,z),B,w-2,30,2,pick(['#5f6562','#6a5a4e','#74543c']),.08,5,.012); [cyl(g['iron'],(1,y+u,z+v),(3,y+u,z+v),1.3,'#877b6b',8) for u in (5,w-6) for v in (5,25)]
                elif q<.12: [plank(g['wood'],(-2,y,z+4+7.6*i),(-2,y+w-1,z+4+7.6*i),6.8,7,pick(['#5a4636','#66503c','#4b3b2f']),(1,0,0),i,5,al=.1) for i in range(4)]
                else: block(g,y,z,w,31)
            y+=w
        for i in range(9):
            if j and rng.random()<.5: a=R(-820,310); blk(g['wood'],(-4,a,z-2.2),(3,a+R(9,16),z+1.6),pick(WOOD),.15,2,.02)
    ibeam(g['iron'],(5,-845,220),(5,336,220),7)
    # 扶壁：下宽上窄，一跨一根，外头包着槽钢
    for y in [-792+112*k for k in range(8)]+[62,182,290]:
        z=np.linspace(-14,222,26); w=np.linspace(15,7.5,26); d=np.interp(z,[-14,30,150,222],[17,14,8,4.5])
        for s_ in (-1,1):
            vy=np.stack([np.full(26,0.),d],1); P=np.stack([vy,np.repeat((y+s_*w/2)[:,None],2,1),np.repeat(z[:,None],2,1)],-1).reshape(-1,3); i=np.arange(25)*2; F=np.c_[i,i+1,i+3,i+2]; g['conc'].add(P,F if s_>0 else F[:,::-1],lin('#6d6c65')*.8)
        A,T=np.meshgrid(z,np.linspace(-.5,.5,7),indexing='ij'); DD=np.interp(A,z,d)+.25*fbm(A*.1,T*3+y,0,3); YY=y+T*np.interp(A,z,w); run=ss(.05,.6,fbm(YY*.16,A*.01,0,51)+.15)
        v,f=grid(DD,YY,A); g['conc'].add(v,f,mix(mix(np.tile(lin('#817f76'),(*A.shape,1))*(1+.12*fbm(A*.05,T*2,0,8))[...,None],DAMP,.55*run),GREEN,.5*ss(36,0,A)).reshape(-1,3))
        for h in (34,92,150,204): dd=float(np.interp(h,z,d)); ww=float(np.interp(h,z,w)); blk(g['iron'],(-2,y-ww/2-2,h-2.4),(dd+1.6,y+ww/2+2,h+2.4),'#54483d',.1,3)
    # 泄水管，底下一道锈水印；支着塌口的枕木和钢管
    for y in (-646,-310,-36,236):
        for h in (64,172): cyl(g['iron'],(-4,y,h),(13,y,h-1.5),4.6,'#5d4a3c',16); cyl(g['rub'],(13,y,h-1.5),(13.3,y,h-1.5),3.5,'#12110f',14)
    for a,c,w,h in BAD[:4:1]:
        for u in (.2,.8): ibeam(g['iron'],(4,a+w*u,c+h*.9),(30,a+w*u+R(-3,3),-3),5)
        plank(g['wood'],(5,a-4,c+h*.92),(5,a+w+4,c+h*.92),9,8,lin('#5d4937'),(1,0,0),int(c),6)
    for y,z,w,h in ((-760,150,54,38),(-356,182,46,30),(118,178,52,34),(262,128,44,40),(-178,24,40,44),(-520,40,42,36)):
        slab(g['paint'],(1.8,y,z),B@rot(R(-.05,.05),0,0).T,w,h,2,pick(['#5f6562','#6a5a4e','#74543c','#55605e']),.08,6,.012)
        for u in (4,w-4):
            for v in (4,h-4): cyl(g['iron'],(3,y+u,z+v),(5,y+u,z+v),1.4,'#8d8272',8)
    for a,b,z in ((-285,-34,104),(-112,146,206),(6,262,338)):       # 挂下来的防护网，只留三张
        def mesh(u,h):
            t=(u-a)/(b-a)
            return (13+6*math.sin(t*math.pi),u,z+h-50*t*(1-t))
        for h in (0,46): tb(g['iron'],[mesh(u,h) for u in np.linspace(a,b,24)],1.15,lin('#48453f'),6)
        for d in range(-46,b-a+1,11):
            for side in (0,1):
                lo=max(0,-d); hi=min(46,b-a-d)
                if hi-lo<2: continue
                tb(g['iron'],[mesh(a+d+h,46-h if side else h) for h in np.linspace(lo,hi,6)],.4,lin('#5f5a53'),4)
    blk(g['iron'],(-10,79,-10),(4,161,94),'#2a2724')
    hatch(g)
    for u in (81,157):
        blk(g['conc'],(-2,u-6,-12),(17,u+6,90),'#76746b',.1,5,.01)
        cyl(g['iron'],(13,u,88),(13,u,94),5.2,'#595048')
        lathe(g['win'],(13,u,94),[(0,2),(6,3.1),(8,1)],'#ffb855')
        cyl(g['iron'],(13,u,101),(13,u,103),4,'#574c41')
    blk(g['conc'],(-2,76,84),(16,161,91),'#7d7b72',.08,6,.01)
    for y in range(-800,330,42):
        if 62<y<178: continue
        rocks(g['conc'],[(R(8,27),y+R(-24,24),R(-3,4)) for j in range(12)],rng.uniform(3,10,12),CONCW)
    place(g,'混凝土墙',m)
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

def top(only=False):
    g,m=begin_dam(29)
    # 整块整块浇的路面：伸缩缝、裂缝、啃掉的边、积水的洼印，走车的钢轨还埋在里头
    blk(g['conc'],(-300,-840,-12),(1,336,-4),'#45443e')
    d=1.7; Y,X=np.meshgrid(np.arange(-840,337,d),np.arange(-300,2.5,d),indexing='ij')
    JX=(-300,-206,-110,2); JY=np.array([-840,-752,-660,-574,-480,-392,-300,-214,-122,-36,52,138,228,337])
    i=np.clip(np.searchsorted(JX,X,'right')-1,0,2); j=np.clip(np.searchsorted(JY,Y+14*(i==1),'right')-1,0,len(JY)-2)
    e=np.minimum(np.abs(X[...,None]-np.array(JX)).min(-1),np.abs((Y+14*(i==1))[...,None]-JY).min(-1)); id_=_h(i,j,0,3); rag=fbm(X*.10,Y*.10,0,61,4)
    chip=ss(4.6,1.4,e+2.6*rag); z=(id_-.5)*1.1+.18*fbm(X*.07,Y*.07,0,5,3)-2.1*chip
    brk=fbm(X*.018,Y*.016,0,63,4)-.42; sp=ss(0,.05,brk); z-=1.7*sp*(1+.4*rag)
    line=np.abs(fbm(X*.011,Y*.011,0,66,4)); crack=ss(.016,.004,line)*ss(-.2,.15,fbm(X*.01,Y*.01,0,67)); z-=.9*crack
    c=np.array([lin(v) for v in ('#7f7e76','#8a877c','#77776f','#837f73')])[(id_*4).astype(int)%4]*(1+.13*fbm(X*.03,Y*.03,0,6)+.06*fbm(X*.25,Y*.25,0,7,2))[...,None]
    c=mix(c,DAMP,.55*ss(.06,.5,fbm(X*.02,Y*.014,0,70,4))); c=mix(c,lin('#625d52'),.8*sp); c=mix(c,DAMP*.6,.8*chip*ss(2.2,.6,e)+.75*crack); c=mix(c,GREEN,.5*ss(7,1,e)*ss(0,.4,fbm(X*.02,Y*.02,0,72)))
    c=mix(c,lin('#a8863a'),.6*(np.abs(X+62)<1.5)*ss(-.25,.1,fbm(X*.2,Y*.09,0,74))); c=mix(c,DAMP,.35*(ss(7,2,np.abs(X+246))+ss(7,2,np.abs(X+92)))*ss(-.3,.3,fbm(0,Y*.02,0,75)))
    v,f=grid(X,Y,z); g['conc'].add(v,f,np.clip(c,.004,1).reshape(-1,3))
    for k in range(26):        # 翘起来的钢筋头
        y=float(JY[1+k%12])+R(-2,2); x=(-290+k*41)%290-296; t=np.linspace(0,1,7); tb(g['iron'],np.c_[x+R(-3,3)*t,y+R(3,9)*t,3.4*np.sin(t*2.6)],.7,lin('#6f4029'),6)
    for x in (-226,-198):        # 埋着的轨，槽边包铁
        for w,h,q in ((5.2,.5,'#3a3733'),(1.5,1.5,'#857465')): blk(g['iron'],(x-w/2,-840,-1),(x+w/2,336,h),q,.1,2)
    for y in range(-824,330,58): blk(g['iron'],(-50,y,-1),(-38,y+48,.9),'#3b3935',.05,2); [blk(g['iron'],(-50,y+u,.8),(-38,y+u+2.4,1.7),'#655c50',.1,2) for u in np.arange(2,46,5.2)]        # 排水沟的箅子
    for x,y,w,h in ((-176,-252,60,48),(-120,-104,54,46),(-284,-60,46,52),(-170,70,56,44),(-104,178,50,42),(-180,-560,62,52),(-110,-690,54,50)):
        slab(g['paint'],(x,y,1),rot(0,0,R(-.05,.05)),w,h,1.3,pick(['#5f6562','#6a5a4e','#5b5f60']),.06,6,.008)
        for u in (4,w-4):
            for v_ in (4,h-4): cyl(g['iron'],(x+u,y+v_,2),(x+u,y+v_,3),1.1,'#877c6d',8)
    for x,y,w,n in ((-104,-176,58,6),(-170,-20,60,7),(-116,112,58,6),(-274,120,42,6),(-180,-540,62,7)):
        for k in range(n): plank(g['wood'],(x+R(-4,2),y+k*6.2,1.8),(x+w+R(-3,5),y+k*6.2+R(-.6,.6),1.8),5.6,1.9,pick(WOOD),(0,0,1),k,5)
    # 两头的护墙：浇的矮墙一段一段，断口露钢筋，缺的地方拿钢管拦
    for x in (-296,-5):
        for a,b in ([(-840,336)] if x<-9 else [(-840,-316),(226,336)]):
            y=a
            while y<b-12:
                w=min(R(44,76),b-y)
                if rng.random()<.68:
                    h=R(14,23); V,F=cube(9); P=V*np.array([1,w/2-.8,h/2]); P[:,0]=V[:,0]*np.interp(V[:,2],[-1,-.45,.1,1],[7,6.4,4.2,3.6]); P[:,2]+=h/2; P[:,2]-=(V[:,2]>.9)*np.maximum(0,fbm(P[:,1]*.10,x,0,int(y)%50,3))*6
                    C=mix(np.tile(lin(pick_(CONCW)),(len(V),1)),DAMP,.5*ss(0,.6,fbm(P[:,1]*.07,P[:,2]*.03,x,9)+.1)); g['conc'].add(P+(x,y+w/2,0),F,C)
                    for k in range(int(R(0,4))): u=y+R(4,w-4); t=np.linspace(0,1,6); tb(g['iron'],np.c_[x+R(-5,5)*t**2,u+R(-4,4)*t**2,h-3+R(7,13)*t],.7,lin('#6f4029'),6)
                else:
                    for u in (2,w-2): cyl(g['iron'],(x,y+u,-3),(x,y+u,23),1.7,'#655a4d',9)
                    for h in (11,21): cyl(g['iron'],(x,y-1,h),(x,y+w+1,h+R(-1,1)),1.3,'#8b7440',9)
                y+=w
    for y in range(-452,316,98):
        cyl(g['iron'],(-293,y,-5),(-293,y,45),1.8,'#5a5049',9)
        lathe(g['win'],(-293,y,43),[(0,2.1),(6,3),(8,1)],'#ffd283')
        cyl(g['paint'],(-293,y,51),(-293,y,53),4.3,'#6c5140',8)
        if y<200: W.lights(g,(-293,y,43),(-293,y+98,43),10,3)
    for y,xs in ((-384,(-276,)),(-341,(-276,)),(268,(-274,-242)),(305,(-274,-242))):        # 小房子左边、后头是去床边的路，别堆东西
        for x in xs: crate(g,(x,y,1),(26,22,18),R(-.12,.12),'#806044')
    a=W.since(g); shack(g)
    if only: return W.hutmask(g,m,a)
    for i in range(4):
        cyl(g['wood'],(-187,-612+10*i,6),(-105,-612+10*i,6),5,pick(CEDAR),10)
    for j in range(3):
        t=np.linspace(-296,292,100)
        tb(g['rub'],np.c_[-208+3*j+6*np.sin(.019*t),t,np.full(len(t),2.3)],1.07,lin('#3b342d'),6)
    for x,y in ((-236,-470),(-60,-540),(-197,236)):        # 炮坑和炮台中间是过道，绳圈不搁那儿
        t=np.linspace(0,math.tau*4,69)
        tb(g['wood'],np.c_[x+9*np.sin(t),y+13*np.cos(t),1.75+.23*t],1.4,lin('#9a8055'),7)
    for x in (-164,-112,-61):
        for y in (302,331):
            cyl(g['wood'],(x,y,-5),(x,y,102),4.3,pick(CEDAR),10)
        ibeam(g['iron'],(x,310,9),(x,362,101),4.6)
        ibeam(g['iron'],(x,302,9),(x,331,62),3.7)
    for z in (18,58,98):
        ibeam(g['iron'],(-172,302,z),(-52,302,z),4.5)
    W.landing(g,'wood','#8a6d4b',plug=True); W.cab(g)
    hut(g)
    place(g,'坝顶',m)
    if TEST: return shoot('wall_top',TOP,K,12)
    photo('wall_top',TOP,K,m,tiles=2)

if __name__=='__main__':
    for name in ARGS or ['face','top']: {'face':face,'top':top,'hut':lambda: top(True)}[name]()

