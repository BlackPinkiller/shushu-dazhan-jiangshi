"""切盐角港的原片。与钢厂共用光影、墙高和菜地的编码，潮头单独随水位平移。"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import compile_mill as cm
from compile_mill import C,ART,grain,read,write
OUT=cm.OUT=ART/'port'
RAW=cm.RAW=ART/'raw'/'port'
OUT.mkdir(exist_ok=True)
C.OUT,C.RAW=str(OUT),str(RAW)
C.FOG=np.array([.42,.535,.56],'f')
# 远海原片另取名，旧的斜投影片仍可原样比对。雾按摆正后的深度图生成。
raw,layer=C.ld,C.layer
C.ld=lambda n:raw('sea_'+n if n.startswith(('hill','city')) else n)
C.layer=lambda n,*a,**kw:layer('sea_hill' if n=='hill' else n,*a,**kw)
TIDE=[-140,182,2500,438]
save=cm.put
def smooth(a,b,v):
    q=np.clip((v-a)/(b-a),0,1)
    return q*q*(3-2*q)

def lights(c,glow=False,source=None):
    # 先分出灯芯和玻璃。沿着每格的轮廓往里提亮，保留油漆原来的色调。
    if glow:hot=(c[...,0]>.64)&(c[...,1]>.24)
    else:hot=(c[...,0]>.71)&(c[...,1]>.48)&(c[...,0]>c[...,2]*1.3)
    if source is not None:
        hot&=C.rs(source,c.shape[1],c.shape[0])>.22
    lab,num=nd.label(hot)
    for i,sl in enumerate(nd.find_objects(lab)):
        if sl is None:continue
        a=lab[sl]==i+1
        h,w=a.shape
        if min(h,w)<2 or a.sum()<5:continue
        y,x=np.indices(a.shape,'f')
        u,v=(x+.5)/w,(y+.5)/h
        d=nd.distance_transform_edt(np.pad(a,1))[1:-1,1:-1]
        core=np.exp(-((u-.47)**2*6+(v-.56)**2*5))*(.36+.64*d/d.max())
        l=cm.gradient(core,[(0,143,54,18),(.38,249,139,48),(.71,255,200,108),(1,255,250,213)])
        q=c[sl]
        if glow:l*=.42+.56*core[...,None]
        q[a]=q[a]*.17+l[a]*.83
    if glow:
        c[:]=np.clip(.91*c+.24*nd.gaussian_filter(c,(1.65,1.65,0)),0,1)

def put(n,c,a=None,q=85):
    if n.endswith('_m'):
        if n in ('land_m','land_h_m','land_v_m','fore_m'):
            c[...,0]*={'land_m':.39,'fore_m':.53,'land_h_m':.04,'land_v_m':.43}[n]
        elif n.startswith(('camp','west','yard')):c[...,0]*=.75
    if n.endswith('_e') and n!='land_e':lights(c,True)
    if n in ['yard','west','camp0','camp1','camp2','wall_face','wall_top']:
        e=C.ld(n+'_e')
        lights(c,False,e[...,0]*e[...,3])
    save(n,c,a,q)
C.put=cm.put=put

def texture(shape,seed=237):
    h,w=shape
    rng=np.random.default_rng(seed)
    return sum(C.rs(rng.normal(0,1,(max(2,h//v),max(2,w//u))).astype('f'),w,h)*a
               for u,v,a in ((81,19,.48),(28,8,.38),(12,3,.32),(4,2,.25),(1,1,.14)))

def foam(c,dist,x,f):
    # 长浪遇到碎石后分叉成两道，背浪的一侧积白沫，中间留出透水的空隙。
    curl=.66*f+np.sin(.037*x+dist*.43)*.46
    a=np.exp(-((dist+curl*.53-.83)/1.29)**2)
    b=np.exp(-((dist-3.3-1.6*curl)/.63)**2)
    w=np.clip(a*(.61+.37*f)+b*(.21+.23*f),0,.93)
    c+=(np.array([.82,.85,.77],'f')-c)*w[...,None]
    return w

def coast(c,a):
    h,w=a.shape
    # 沿实拍滩涂的上沿留下水印。用横向中值排掉立在水边的断桩。
    lip=nd.median_filter(np.argmax(a>.8,axis=0),size=33)
    stop=int(lip.max()+174)
    v=c[:stop]
    x=np.arange(w,dtype='f')[None,:]/2.2
    d=(np.arange(stop,dtype='f')[:,None]-lip[None,:])/2.2
    n=texture(d.shape)
    v*=1-.26*np.exp(-(d/18)**2)[...,None]
    for i,p in enumerate((9,16,29,41,56)):
        off=d-p-n*1.86-3*np.sin(.025*x+i)-4*np.sin(.012*x-i)
        v*=1-.16*np.exp(-(off/2.31)**2)[...,None]
        v+=np.maximum(.07+n*.046,0)[...,None]*np.exp(-((off-1.7)/.7)**2)[...,None]
    foam(v,d,x,n)

def water():
    l,b,r,t=TIDE
    w,h=round((r-l)*2.2),round((t-b)*2.2)
    x=l+np.arange(w,dtype='f')[None,:]/2.2
    y=t-np.arange(h,dtype='f')[:,None]/2.2
    src=C.ld('wat')
    # 延用实拍横波和海色。潮头从浅滩的外沿起步，满潮抵达原石子路的北缘。
    ref=C.rs(src[44:-24,:,:3],w,h)
    c=C.grade(ref,.87,1.,.95,(.94,1.,.98))
    n=texture((h,w),446)
    roll=grain((1,w),76,[(143,2.7),(63,1.1),(24,.84),(9,.45),(3,.31)])
    line=211+7.6*np.sin((x-66)/330)+2.6*np.sin(x/97)+65*(1-smooth(135,438,x))+roll
    d=y-line
    deep=smooth(0,77,d)
    c+=(np.array([.29,.432,.418],'f')-c)*(.26+.28*deep[...,None])
    c+=n[...,None]*.042
    for j,z in enumerate((11,23,40,55,79,112)):
        wave=d-z-4*np.sin(x*(.009+.0011*j)+j*4)-n*1.4-roll*.37
        c+=np.maximum(0,.16+n*.21)[...,None]*np.exp(-(wave[...,None]/1.05)**2)
        c-=.043*np.exp(-((wave[...,None]-1.8)/2.1)**2)
    fo=foam(c,d,x,n)
    # 波面细节留在彩色层。透明度只刻浪尖，避免同一层水纹在 alpha 和 RGB 各存一遍。
    a=smooth(-1.6,.48,d+n*.6)*np.clip(.42+.52*smooth(0,43,d)+fo*.48,0,.98)
    a*=1-smooth(102,150,d)
    # 墙根以西由营地出图，不让退潮时的水边横穿箱屋。
    a*=smooth(-4,11,x-.4737*np.minimum(y,240))
    put('tide',C.bleed(c,a),a)
    m=np.zeros((h//2,w//2,3),'f')
    m[...,0]=C.rs(np.exp(-(d/2)**2)*.05,w//2,h//2)
    put('tide_m',m)

def boats(j,pigment,emit):
    def cut(im,uv):
        h,w=im.shape[:2]
        l,t,r,b=np.rint(np.array(uv)*[w,h,w,h]).astype(int)
        return im[t:b,l:r]
    for q in j['parts']:
        for o in q['sp']:
            for s in 'ab':
                if s not in o:continue
                im=cut(pigment,o[s])
                if s=='a' and 'e' in o:
                    lights(im[...,:3],False,cut(emit,o['e'])[...,0])
                if q['n'] not in ('v3','v4'):continue
                x0,y0,x1,y1=o[s+'r']
                h,w=im.shape[:2]
                sx=np.linspace(x0,x1,w,dtype='f')[None,:]
                sy=np.linspace(y1,y0,h,dtype='f')[:,None]
                d=sy-(o['g']-8.7)+1.1*np.sin(sx*.084)+texture((h,w),19)
                im[...,3]*=smooth(-2,1.1,d)
                im[...,:3]+=(np.array([.63,.7,.67],'f')-im[...,:3])*(.48*np.exp(-((d-.6)/1.17)**2))[...,None]
            if 'e' in o:lights(cut(emit,o['e']),True)

def fore():
    t=C.ld('fore');h,w=t.shape[:2]
    x0,y0,x1,y1=C.BOX['fore']
    x=x0+np.arange(w)*(x1-x0)/w
    y=y1-np.arange(h)*(y1-y0)/h
    edge=np.clip((x[None,:]-.4737*np.minimum(y[:,None],0)-6)/8,0,1)
    a=t[...,3]*edge
    c=C.sharp(C.grade(t[...,:3],.85,1.1,.89),a)
    shadow=nd.gaussian_filter(nd.shift(a,(6,5),order=1),3.2)*.62*edge
    alpha=a+shadow*(1-a)
    c=(c*a[...,None]+(alpha-a)[...,None]*np.array([.04,.036,.05],'f'))/np.maximum(alpha[...,None],.001)
    put('fore',C.bleed(c,alpha),alpha)

def land():
    j={};old=read(ART/'scene'/'scene.json')
    held={}
    def stage(n,c,a=None,q=85):
        if n=='land_p':held[n]=np.dstack([c,a]);return
        if n=='land_e':held[n]=c;return
        if n=='land':coast(c,a)
        if n=='land_v':
            # 混凝土以下是同一片海。采样框的下界必须化进 water 层。
            a[-39:]*=np.linspace(1,0,39)[:,None]
        if n=='land_h':a[-22:]*=np.linspace(1,0,22)[:,None]
        if n=='land_c':
            a[-40:]*=np.linspace(1,0,40)[:,None]
        put(n,c,a,q)
    fk=C.fogk
    C.fogk=lambda y:fk(y)*np.interp(y,[290,450,770,1380],[.58,.55,.69,.94])
    C.put=stage
    C.land(j)
    C.put,C.fogk=put,fk
    boats(j,held['land_p'],held['land_e'])
    put('land_p',held['land_p'][...,:3],held['land_p'][...,3])
    put('land_e',held['land_e'])
    held.clear()
    j['box']['trench']=old['box']['trench']
    j['box']['tide']=TIDE
    j['logs']=old['logs']
    write('scene',j)
    fore()
    C.masks()
    water()

C.NK={'wall_face_n':1.55}
if __name__=='__main__':
    for n in sys.argv[1:] or ['wall','posts','land','plots','west','yard','camp0','camp1','camp2']:
        if n=='wall':cm.wall()
        elif n=='plots':cm.plots()
        elif n=='posts':C.wallkit()
        elif n=='land':land()
        elif n=='water':water()
        else:C.town(n);C.shade(n)
    print('盐角港共',sum(p.stat().st_size for p in OUT.iterdir()),'字节')
