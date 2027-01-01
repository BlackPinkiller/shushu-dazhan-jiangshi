"""白水坝切图。复用城外分层和菜地坐标，只在 art/dam 写成品。"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import compile_mill as base
from compile_mill import ART, C, read

RAW, OUT = ART/'raw'/'dam'/'upright', ART/'dam'
OUT.mkdir(exist_ok=True)
base.RAW,base.OUT=RAW,OUT
# 固定的水坝不进废墟图集，边界取完好时的轮廓，跟着同一纵深平移。
source=base.src
a="R_ = [q['br'] for q in p['sp'] if 'br' in q]"
assert source.count(a)==1
source=source.replace(a,a+" or [q['ar'] for q in p['sp']]")
# 河湾干草垛的特殊遮罩不适用于山坡。雪线由山脊自身的法线决定。
source='\n'.join(v for v in source.splitlines() if '干草垛一年四季' not in v)
exec(compile(source,C.__file__,'exec'),vars(C))
C.RAW,C.OUT=str(RAW),str(OUT)
C.FOG=np.array([.428,.54,.64],np.float32)
def put(n,c,a=None,q=85):
    # 发光贴图用黑底相加。把灯芯的反光留在窗棂、灯罩和近处的木板上。
    if n.endswith('_e') or n=='land_e':
        c=np.maximum(c-.006,0)
        core=c*.76+nd.gaussian_filter(c,(1.5,1.5,0))*.18+nd.gaussian_filter(c,(6,6,0))*.12
        # 连排的窗子相互照亮。单独收回这一部分能量，避免夜里整排过曝。
        crowd=nd.gaussian_filter(c[...,0],4)
        c=core*np.array([1,.90,.82],np.float32)/(1+1.8*crowd[...,None])
        q=85
    elif n.endswith(('_s','_ns','_ps')): q=68
    elif n.endswith('_m'): q=73 if n in ('land_p_m','wall_face_m') else 59
    elif n.endswith('_n'): q=81 if n=='wall_face_n' else 65
    else:
        q={'land':75,'land_p':83,'land_w':82,'land_c':76,'wall_face':86,'wall_top':83,
           'flood':84,'floodf':88,'yard_g':87,'fore':71}.get(n,86 if n.startswith('gate') else 77)
    if n.startswith('camp') and a is not None and not n.endswith('_n'):
        # 给墙后斜坡延长背衬。最高墙下方的三角形也必须铺实。
        a=a.copy(); a[:,-32:]*=np.linspace(1,0,32)
        y,x=np.ogrid[0:640,0:620]
        pad=np.clip((y-15)/48,0,1)*np.clip((568-x)/28,0,1)
        alpha=a[-640:,-620:]
        col=c[-640:,-620:]
        fill=pad*(1-alpha)
        col[:]+=(c[-640:,-1240:-620]*.70-col)*fill[...,None]
        alpha[:]+=fill
    if n.startswith('camp'):
        # 后院和营地重叠 330 格。同一盏灯分两次追踪会有轻微不同，沿坡面渐变过渡。
        path=OUT/('yard'+n[5:]+'.webp')
        scale=c.shape[1]//1150
        w=178*scale
        with Image.open(path) as prev:
            x=1010*scale
            ref=np.array(prev.crop((x,0,x+w,len(c))).convert('RGBA'),dtype='f')/255
        fade=np.clip((np.arange(w)/scale-60)/118,0,1).astype('f')
        c[:,:w]=c[:,:w]*fade[None,:,None]+ref[...,:3]*(1-fade[None,:,None])
        if a is not None: a[:,:w]=a[:,:w]*fade+ref[...,3]*(1-fade)
    if n=='land_h_m':
        # 远山已有常年不化的雪。换季只在山脚和林冠加一层，岩壁不被抹白。
        c[...,0]*=np.clip((np.arange(len(c))[:,None]/len(c)-.54)*2.8,0,.72)
    if n=='land_p_m':
        # 闸墩迎面有反光，竖直面上不该铺满雪。针叶则保留枝梢朝上的分量。
        v=c[...,0]; green=c[...,1]
        c[...,0]=np.where(green>.24,v,np.clip((v-.625)*4.2,0,1))
    if n in ('land_m','yard_m','west_m') or n.startswith('camp') and n.endswith('_m'):
        # 砂砾路和木板的色调相近，只有地表中的草甸换色。
        c[...,1]*=np.where(c[...,2]>.6,np.clip((c[...,1]-.20)*1.9,0,1),1)
    p=OUT/(n+'.webp')
    if n in ('fore','land_p'):
        # 透明轮廓外留足缩小采样的余量，更远的空处不存沿草叶延伸的噪点。
        outer=nd.maximum_filter(a,11)<.006
        c[outer]=0
    im=np.uint8(np.clip(np.dstack([c,a]) if a is not None else c,0,1)*255+.5)
    Image.fromarray(im).save(p,quality=q,alpha_quality=76 if n=='fore' else 94,method=5,exact=a is not None,use_sharp_yuv=True)
    print(n,im.shape,p.stat().st_size,flush=True)
base.put=C.put=put
C.puts=lambda n,d:put(n,np.dstack([d,np.zeros(d.shape[:2],np.float32)]))

def wall():
    C.walltop()
    t,z=C.ld('wall_face'),C.ld('wall_face_z')
    a=t[...,3]
    put('wall_face',C.bleed(C.sharp(C.grade(t[...,:3],.87,1.12,1.03),a,.7),a),a)
    C.normal('wall_face_n','wall_face_n',z=C.cutz(z,C.BOX['wall_face']))
    e=C.ld('wall_face_e')
    put('wall_face_e',e[...,:3]*e[...,3:])
    for n in ('wall_face','wall_top'):
        C.shade(n); C.season(n)

def gates(j):
    for i in range(3):
        name='gate'+str(i)
        t=C.ld('sluice'+str(i)); a=t[...,3]; h,w=a.shape
        # 泄流末端已经在河面里，沿河床化开，拖动时不露出切边。
        a*=np.clip((600-396*(np.arange(h)+.5)/h-247)/24,0,1)[:,None]
        y,x=np.nonzero(a>.012)
        l,r,b,d=int(x.min()),int(x.max()+1),int(y.min()),int(y.max()+1)
        assert l>0 and r<w and b>0 and d<h
        c=C.sharp(C.grade(t[...,:3],.84),a)
        # 湍流隔着同一层水雾，白沫比坝面的湿混凝土亮。
        c=C.haze(c,536)
        al=a[b:d,l:r]
        put(name,C.bleed(c[b:d,l:r],al),al)
        j['box'][name]=[round(v,3) for v in (554+500*l/w,600-396*d/h,554+500*r/w,600-396*b/h)]

def flood():
    t=C.ld('flood'); m=C.ld('flood_m')
    # 两端各多渲 48 像素，宽窄的浪花在循环边界共用同一条水纹。
    for a,k in ((t,48),(m,24)):
        L=a[:,:2*k].copy(); R=a[:,-2*k:]
        blend=np.linspace(0,1,2*k,dtype='f')[None,:,None]
        a[:,:2*k]=a[:,-2*k:]=R+(L-R)*blend
    a=t[:,48:-48,3].copy(); c=C.grade(t[:,48:-48,:3],.84,1.09,.94)
    feather=np.clip(np.minimum(np.arange(350),np.arange(350)[::-1])/22,0,1)[:,None]
    put('flood',C.sharp(c,a),a*feather)
    # 流动的白水不积雪，浮冰以外的水面也不长草。
    mask=m[:,24:-24,:3].copy()
    mask[...,0]*=.22
    mask[...,1:]=0
    put('flood_m',mask)
    t=C.ld('floodf'); a=t[...,3]
    alpha=a*np.clip(np.arange(a.shape[1])/167,0,1)[None,:]*np.repeat(feather,2,axis=0)
    put('floodf',C.bleed(C.sharp(C.grade(t[...,:3],.85,1.09,.98),a),a),alpha)

def land():
    j={}
    old=read(ART/'scene'/'scene.json')
    original,default=C.fogk,C.layer
    C.fogk=lambda y:original(y)*np.interp(y,[310,445,545,930],[.72,.55,.47,.76])
    def layer(n,to,q,*args):
        if n not in ('city','hill'): return default(n,to,q,*args)
        t=C.ld(n); a=t[...,3]
        far=n=='city'
        c=C.sharp(C.grade(t[...,:3],.82,1.02,.92),a)
        fog=.68 if far else .31
        c=c*(1-fog)+np.array([.55,.647,.74] if far else [.45,.56,.66],np.float32)*fog
        put(to,C.bleed(c,a),a)
    C.layer=layer
    C.land(j)
    gates(j)
    C.layer,C.fogk=default,original
    j['box'].update(trench=old['box']['trench'],flood=[0,-113,1600,237],floodf=[-169,-113,46,237])
    j['logs']=old['logs']
    base.write('scene',j)
    t=C.ld('fore'); h,w=t.shape[:2]
    x0,y0,x1,y1=C.BOX['fore']
    x=x0+np.arange(w)*(x1-x0)/w
    y=y1-np.arange(h)*(y1-y0)/h
    edge=np.clip((x[None,:]-.4737*np.minimum(y[:,None],0)-6)/8,0,1)
    a=t[...,3]*edge
    c=C.sharp(C.grade(t[...,:3],.8,1.1,.86),a)
    shadow=nd.gaussian_filter(nd.shift(a,(6,5),order=1),3.2)*.62*edge
    alpha=a+shadow*(1-a)
    c=(c*a[...,None]+(alpha-a)[...,None]*np.array([.04,.046,.05],np.float32))/np.maximum(alpha[...,None],.001)
    put('fore',C.bleed(c,alpha),alpha)
    C.masks()

def plots():
    base.plots()
    e=C.ld('plots_e')
    put('yard_g_e',e[...,:3]*e[...,3:])

C.NK={'wall_face_n':1.25,'wall_top_n':1.2}
if __name__=='__main__':
    for n in sys.argv[1:] or ['wall','flood','land','plots','west','yard','camp0','camp1','camp2']:
        if n=='gates':
            j=read(OUT/'scene.json')
            gates(j); base.write('scene',j)
        elif n in ('wall','land','flood','plots'): globals()[n]()
        else: C.town(n); C.shade(n)
    size=sum(p.stat().st_size for p in OUT.iterdir())
    print('白水坝合计',size,'字节')
    if size>8_000_000: raise ValueError('超过白水坝体积上限')

