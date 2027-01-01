"""只切钢厂的原片。与 compile.py 共用雾、光影、法线和分层图集；不改河湾贴图或共用的菜。"""
import os, sys, json, types
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE=Path(__file__).resolve().parent
ART=HERE.parent.parent/'art'
RAW=ART/'raw'/'mill'
OUT=ART/'mill'
OUT.mkdir(exist_ok=True)
# 和 plots.py 一样，只取函数。换季只切到建筑图集为止，农作物仍是两张地图共用的那一份。
C=types.ModuleType('scene_compile')
C.__file__=str(HERE/'compile.py')
src=(HERE/'compile.py').read_text('utf8').split('\nimport sys\nif sys.argv')[0]
src=src[:src.index('    # 地里的菜')]+src[src.index('def walltop()'):]
exec(compile(src,C.__file__,'exec'),vars(C))
C.OUT,C.RAW=str(OUT),str(RAW)
C.FOG=np.array([.50,.46,.445],np.float32)
def read(path): return json.loads(path.read_text('utf8'))
def write(n,j): (OUT/(n+'.json')).write_text(json.dumps(j,separators=(',',':'),ensure_ascii=False),'utf8')
def put(name,c,a=None,q=85):
    # 与河湾同样的采样密度。大块煤渣的高频纹理多，压缩时给轮廓和贴近镜头的工件多留一点。
    if name.endswith(('_s','_ns','_ps')): q=68
    elif name.endswith(('_m','_n')): q=65 if name!='wall_face_n' else 81
    elif name.endswith('_e'): q=82
    else: q={'land':75,'fore':77,'wall_face':86,'wall_top':83,'land_p':84,'pour':88,'yard_g':86,'land_w':81}.get(name,77)
    if name.startswith('camp') and a is not None and not name.endswith('_n'):
        a=a.copy(); a[:,-32:]*=np.linspace(1,0,32)
        # 高墙的斜边会横跨两张地面图之间，最细的铆缝也要有背衬。
        # 借坡底相邻的煤渣把不可见的部分垫到城外地面下，保留原先的坡面和灯光。
        right=slice(-620,None)
        y,x=np.ogrid[0:640,0:620]
        pad=np.clip((y-15)/48,0,1)*np.clip((568-x)/28,0,1)
        alpha=a[-640:,right]
        col=c[-640:,right]
        fill=pad*(1-alpha)
        col[:]+=(c[-640:,-1240:-620]*.64-col)*fill[...,None]
        alpha[:]+=fill
    p=OUT/(name+'.webp')
    i=np.uint8(np.clip(np.dstack((c,a)) if a is not None else c,0,1)*255+.5)
    Image.fromarray(i).save(p,quality=q,alpha_quality=94,method=5,exact=a is not None,use_sharp_yuv=True)
    print(name,i.shape,p.stat().st_size,flush=True)
C.put=put
C.puts=lambda n,d:put(n,np.dstack([d,np.zeros(d.shape[:2],np.float32)]))
def wall():
    C.walltop()
    t,z=C.ld('wall_face'),C.ld('wall_face_z')
    gate=C.ld('gate')
    t[...,:3]+=(gate[...,:3]-t[...,:3])*gate[...,3:]
    t[...,3]=np.maximum(t[...,3],gate[...,3])
    e=C.ld('wall_face_e')
    put('wall_face_e',e[...,:3]*e[...,3:])
    a=t[...,3]
    put('wall_face',C.bleed(C.sharp(C.grade(t[...,:3],.86,1.12,1.),a,.7),a),a)
    C.normal('wall_face_n','wall_face_n',z=C.cutz(z,C.BOX['wall_face']))
    for n in ('wall_face','wall_top'):
        C.shade(n); C.season(n)

def posts(): C.wallkit()        # 墙头工位的零件（posts.py 渲的 wp_*）

def grain(shape,seed,steps):
    rng=np.random.default_rng(seed)
    h,w=shape
    return sum(C.rs(rng.normal(0,1,(max(2,h//s),max(2,w//s))).astype('f'),w,h)*a for s,a in steps)

def gradient(d,stops):
    t,r,g,b=map(np.asarray,zip(*stops))
    return np.stack([np.interp(d,t,c) for c in (r,g,b)],-1).astype('f')/255

def melt(img,light,seed,cart=False):
    # 只在实拍的水平截面上算温度。抬包后液面缩成月牙，内沿和包嘴仍以三维遮挡为准。
    mask=nd.binary_fill_holes((img[...,1]>(.58 if cart else .67))&(img[...,0]>.76)&(img[...,3]>.7))
    labels,num=nd.label(mask)
    # 摆正以后液面浅的几格让包沿挡住了，只剩内壁映着的光
    if not num or np.bincount(labels.ravel())[1:].max()<40: return
    mask=labels==(np.argmax(np.bincount(labels.ravel())[1:])+1)
    mask=nd.binary_fill_holes(nd.binary_closing(mask,iterations=2))
    d=nd.distance_transform_edt(mask)
    size=max(d.max(),3)
    y,x=np.indices(mask.shape,dtype='f')
    f=grain(mask.shape,67,[(14,.058),(5,.022),(2,.013)])
    dist=nd.gaussian_filter(d,1.4)
    white=np.clip(dist/size+f*np.minimum(1,d/5),0,1)
    temp=gradient(white,[(0,104,18,6),(.065,164,37,7),(.16,229,77,8),(.34,255,139,18),
                         (.53,255,198,55),(.72,255,227,124),(.87,255,246,199),(1,255,255,244)])
    # 浮渣随液面收缩，碎片的暗顶、炽热的断口和下沉的边分开算。
    yy,xx=np.where(mask)
    u=(x-xx.min())/max(1,np.ptp(xx));v=(y-yy.min())/max(1,np.ptp(yy))
    oxide=grain(mask.shape,18,[(7,.18),(2,.075)])
    for i,(a,b,rx,ry) in enumerate(((.26,.42,.122,.071),(.65,.21,.092,.074),(.68,.68,.142,.058),(.37,.79,.059,.048),(.8,.39,.052,.033))):
        t=np.argmin(np.where(d>max(1.2,size*.13),(u-a)**2+(v-b)**2,10))
        j,k=np.unravel_index(t,mask.shape)
        dx=(u-u[j,k])/rx
        dy=(v-v[j,k]+.23*(u-u[j,k]))/ry
        phi=np.arctan2(dy,dx)
        r=np.hypot(dx,dy)+.16*np.sin(3*phi+i)+.095*np.sin(7*phi-3*i)+oxide*.72
        slot=np.abs(dx+.18*np.sin(dy*3+i)+oxide*.48)
        crust=np.clip((1-r)*5,0,1)*np.clip((slot-.048)*9,0,1)*np.clip(d*.5,0,1)
        rock=gradient(np.clip(.45*dy+.46*r+oxide,0,1),[(0,159,46,14),(.42,106,26,10),(.83,75,14,7),(1,206,60,11)])
        temp+=(rock-temp)*crust[...,None]
    edge=nd.gaussian_filter(mask.astype('f'),.68)
    # 原片中橙光受内衬和前沿遮挡。按它衰减，不能照亮包外的吊臂。
    bounce=np.exp(-nd.distance_transform_edt(~mask)/(size*.86+5))*np.clip((img[...,0]-img[...,1]-.095)*4.3,0,1)
    bounce*=1-edge
    img[...,:3]+=(temp*(.82 if cart else 1)-img[...,:3])*edge[...,None]
    img[...,:3]+=bounce[...,None]*[.42,.11,.012]
    h,w=light.shape[:2]
    if cart:
        # 两张图的外接框各自动过半个采样点，按发光层自身的投影定位。
        target=(light[...,1]>.46)&(light[...,0]>.7)
        yy,xx=np.where(target)
        center=nd.center_of_mass(mask)
        shift=(yy[yy<h*.56].mean()-center[0]*h/len(mask),xx[yy<h*.56].mean()-center[1]*w/mask.shape[1])
        patch=nd.shift(C.rs(temp*edge[...,None],w,h),(*shift,0),order=1)
        region=nd.binary_dilation(target,iterations=3)&(np.arange(h)[:,None]<h*.55)
        light[region]=patch[region]*.50
    else:
        light[...,:3]*=np.array([.87,.63,.42])
        light[...,:3]+=(temp-light[...,:3])*edge[...,None]
        light[...,:3]+=bounce[...,None]*[.52,.106,.018]

def fissures(a,glow,index):
    # 用原来的黑壳定位裂缝，热量沿缝扩散，只有个别汇合处能看见下面的液池。
    s=np.clip((glow[...,0]-.105)*1.5,0,1)*glow[...,3]
    field=grain(s.shape,304+index,[(21,.25),(7,.14),(3,.08)])
    y,x=np.indices(s.shape,dtype='f')
    warp=[y+grain(s.shape,60+index,[(5,.62),(13,1.13)]),x+grain(s.shape,124+index,[(6,.7),(12,.86)])]
    s=nd.map_coordinates(s,warp,order=1)
    r=nd.gaussian_filter(s,.94)*.61+nd.gaussian_filter(s,2.35)*.78
    r*=np.clip(.8+field,.18,1.4)
    for j in range(3):
        yy,xx=np.unravel_index(np.argmax(r*(.5+field)),r.shape)
        d=np.hypot((x-xx)/(6+j*2),(y-yy)/(3+j))
        r+=np.clip(1-d+field*.28,0,1)*.58
        field[d<5]=-1
    c=gradient(r,[(0,67,10,3),(.1,133,25,4),(.27,217,48,5),(.52,255,91,11),(.8,255,166,39),(1.25,255,237,141)])
    glow[...,:3]=c
    glow[...,3]=np.clip(r*2.9,0,1)*a[...,3]

def panes(c,e=None):
    # 给每块窗玻璃单独留暗框。炉门的两边有立柱，上方受横梁遮挡，靠下才是火芯。
    hot=(c[...,0]>.62)&(c[...,1]>.43)&(c[...,0]>c[...,2]*1.19)
    if c.shape[2]==4: hot&=c[...,3]>.58
    labels,n=nd.label(hot)
    for i,sl in enumerate(nd.find_objects(labels)):
        if sl is None:continue
        mask=labels[sl]==i+1
        h,w=mask.shape
        if min(w,h)<2 or mask.sum()<6:continue
        y,x=np.indices(mask.shape,dtype='f')
        u=(x+.5)/w;v=(y+.5)/h
        d=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v))
        core=np.exp(-((u-.46-(i%3-1)*.11)**2*7+(v-.62)**2*5))
        mul=np.clip(.28+4*d,.25,1)*(.35+.65*core)
        if w>=7 and h>=8:
            mul*=1-.81*np.exp(-((u-.46)*w/1.02)**2)
            mul*=1-.72*np.exp(-((v-.28)*h/.91)**2)
        warm=gradient(mul,[(0,76,30,14),(.22,177,69,18),(.52,255,149,54),(.79,255,213,127),(1,255,247,199)])
        if e is None: c[sl][...,:3][mask]=warm[mask]
        else: c[sl][...,:3][mask]=(warm*np.clip(.36+mul[...,None]*.74,0,1))[mask]

def heat(j,pigment,emit):
    # 炉膛、风管和车间内侧漫反射的红光应随停炉一起消失。按实拍的轮廓和亮度烘进亮灯图，
    # 只照到本栋，左右滚动不会把后面的天空或邻楼一起染红。
    def cut(im,uv):
        h,w=im.shape[:2]
        l,t,r,b=np.rint(np.array(uv)*[w,h,w,h]).astype(int)
        return im[t:b,l:r]
    for q in j['parts']:
        if q['n'] not in ('v0','v1','v2','v3','v6','v7','t1','farm'): continue
        w=q['sp'][0]
        a=cut(pigment,w['a'])
        e=cut(emit,w['e'])
        if q['n']=='t1':
            melt(a,e,1,True)
            continue
        panes(a)
        panes(e,True)
        if q['n'] in ('v7','farm'): continue
        H,W=e.shape[:2]
        p=C.rs(a,W,H)
        y,x=np.mgrid[:H,:W]
        # 只让炉体受光，高处的管壁只吃到较暗的反光。
        bulb=nd.gaussian_filter(e[...,0],5)
        near=nd.gaussian_filter(e[...,0],19)
        bounce=bulb*.63+near*1.22
        if q['n'] in ('v0','v1'):
            u=(x/W-.58)/.39; v=(y/H-.74)/.58
            bounce+=.28*np.exp(-u*u-v*v)+.18*np.exp(-((x/W-.68)/.27)**2-((y/H-.36)/.46)**2)
        else: bounce*=.53
        m=np.clip(p[...,3],0,1)*np.clip((p[...,0]-.05)*3,0,1)
        e+=(bounce*m)[...,None]*np.array([1.,.32,.066],np.float32)

def land(heat_only=False):
    J={}
    old=read(ART/'scene'/'scene.json')
    default=C.layer
    def layer(n,to,q,*args):
        if heat_only:return
        if n!='city': return default(n,to,q,*args)
        # 烟囱比城区近。白环保留暖灰，顶上的示警灯不混进远雾。
        t=C.ld(n); a=t[...,3]
        c=C.sharp(C.grade(t[...,:3],.86),a)
        y=685-(np.arange(len(a))+.5)*395/len(a)
        f=np.interp(y,[340,397,414],[.77,.68,.32]).astype(np.float32)[:,None]
        f=f*(1-.93*((c[...,0]>.85)&(c[...,1]<.48)))
        c=c+(C.FOG-c)*f[...,None]
        put(to,C.bleed(c,a),a)
    # 保留厂房的明暗分面，雾色在矸石山后才接近远城。
    fk=C.fogk
    C.fogk=lambda y:fk(y)*np.interp(y,[310,450,720,1000],[.66,.58,.78,1.])
    C.layer=layer
    held={}
    def stage(n,c,a=None,q=85):
        if n=='land_p': held[n]=np.dstack([c,a]); return
        if n=='land_e': held[n]=c; return
        if heat_only:return
        if n=='land_w':
            c=c.copy()
            water=(c[...,1]>c[...,0]*.89)&(c[...,2]>c[...,0]*.82)
            c[water]*=np.array([.70,.91,.90],np.float32)
        put(n,c,a,q)
    old_shadows=C.puts
    if heat_only:C.puts=lambda *args:None
    C.put=stage
    C.land(J)
    C.puts=old_shadows
    C.layer,C.put,C.fogk=default,put,fk
    heat(J,held['land_p'],held['land_e'])
    put('land_p',held['land_p'][...,:3],held['land_p'][...,3])
    put('land_e',held['land_e'])
    if heat_only:return
    held.clear()
    J['box']['trench']=old['box']['trench']
    J['logs']=old['logs']
    write('scene',J)
    t=C.ld('fore'); h,w=t.shape[:2]
    x0,y0,x1,y1=C.BOX['fore']
    x=x0+np.arange(w)*(x1-x0)/w
    y=y1-np.arange(h)*(y1-y0)/h
    a=t[...,3]*np.clip((x[None,:]-.4737*np.minimum(y[:,None],0)-6)/8,0,1)
    c=C.sharp(C.grade(t[...,:3],.76,1.1,.79),a)
    # 前景里小件很多，贴地影跟物件一起裁，避免在主路上再画一遍。
    shadow=nd.gaussian_filter(nd.shift(a,(6,5),order=1),3.2)*.62
    shadow*=np.clip((x[None,:]-.4737*np.minimum(y[:,None],0)-6)/8,0,1)
    alpha=a+shadow*(1-a)
    c=(c*a[...,None]+(alpha-a)[...,None]*np.array([.04,.036,.05],np.float32))/np.maximum(alpha[...,None],.001)
    put('fore',C.bleed(c,alpha),alpha)
    C.masks()

def plots():
    t=C.ld('plots'); a=t[...,3]
    put('yard_g',C.bleed(C.sharp(C.grade(t[...,:3],.81,1.1),a),a),a)
    C.normal('yard_g_n','plots_n')
    m=C.ld('plots_m'); put('yard_g_m',C.bleed(m[...,:3],m[...,3]))
    d=C.dark('plots')
    # 车子上方的空白存木框投到水泥面上的软影，每个箱子按自己的开垦进度叠。
    y,x=np.mgrid[:78,:136]
    dx=np.abs(x-70+(y-39)*90/190)
    dy=np.abs(y-41)
    q=nd.gaussian_filter(((dx<49)&(dy<24)).astype('f'),2.3)
    d[4:43,297:433]=q.reshape(39,2,136).mean(1)[...,None]*np.array([.64,.53])
    C.puts('yard_g_s',d)
    def uv(r): return [round(v/(592 if i%2==0 else 410),7) for i,v in enumerate(r)]
    cells=[]
    for i,(x,y,sx,sy) in enumerate(read(RAW/'plots.json')):
        l,b,r,t=(-65,-31,65,41) if i<14 else (-47,-9,38,38) if i==14 else (-35,-9,35,85)
        cells.append(dict(uv=uv([x+l,410-y-t,x+r,410-y-b]),b=[round(sx+l,3),round(sy+b,3),round(sx+r,3),round(sy+t,3)]))
    write('yard_g',dict(p=cells[:14],cart=cells[14],crow=cells[15],x=dict(uv=uv([297,4,433,43]),d=[-3,-8,3,-2])))

def pour():
    j=read(RAW/'pour.json'); k=j['k']
    t,e=C.ld('pour'),C.ld('pour_e')
    frames=[]; anchors={}
    for name,(x,y,w,h,ox,oy) in j['cells'].items():
        x0,y0,x1,y1=[round(v*k) for v in (x,y,x+w,y+h)]
        a=t[y0:y1,x0:x1].copy()
        glow=e[y0:y1,x0:x1].copy()
        if name.startswith('slag'):
            # 墙脚在最左，边缘散进地表；炽热程度只影响裂纹，冷却后能看见整块黑壳。
            v,u=np.mgrid[:len(a),:a.shape[1]]
            dy=(v+y0)/k-y-oy
            height=(4,17,35,52)[int(name[4])]
            r=np.hypot(((u+x0)/k-x-ox-84)/89,(dy+np.clip(-dy,0,height))/39)
            edge=np.clip((1.05-r)/.20,0,1)
            a[...,3]*=edge; glow[...,3]*=edge
            heat=np.clip((glow[...,0]-.035)*6,0,1)[...,None]
            a[...,:3]+=(np.array([.087,.073,.068])-a[...,:3])*heat
        c=C.sharp(C.grade(a[...,:3],.89,1.13,1.04),a[...,3],.69)
        if name.startswith(('ladle1','ladle2')):
            melt(a,glow,int(name[5]))
            c=a[...,:3]
        if name.startswith('slag'): fissures(a,glow,int(name[4])*2+int(name[-1]))
        for suffix,col,alpha in (('',c,a[...,3]),('_e',glow[...,:3],glow[...,3])):
            if suffix:
                if not name.startswith(('ladle1','ladle2','slag')): continue
                if name.startswith('slag'):
                    alpha=alpha*np.clip((col[...,0]-.18)*2.1,0,1)
                else: alpha=alpha*np.clip(col.max(-1)*3,0,1)
            yy,xx=np.nonzero(alpha>.015)
            assert len(xx)>0,(name,suffix)
            l,r,b,d=xx.min(),xx.max()+1,yy.min(),yy.max()+1
            alpha=alpha[b:d,l:r]
            frames.append(np.dstack([C.bleed(col[b:d,l:r],alpha),alpha]))
            anchors[name+suffix]=[int(r-l),int(d-b),round(float((x+ox)*k-x0-l),2),round(float((y+oy)*k-y0-b),2)]
    atlas,ps=C.pack(frames,1792)
    h,w=atlas.shape[:2]
    f={n:[round(ps[i][0]*w),round(ps[i][1]*h),*q] for i,(n,q) in enumerate(anchors.items())}
    put('pour',atlas[...,:3],atlas[...,3])
    write('pour',dict(k=k,w=w,h=h,f=f,origin=dict(back='墙沿中心',front='墙沿中心',trolley='小车正下方的墙顶平面',ladle='吊钩点，两侧耳轴中心',slag='墙根中点，向墙外铺开'),hook=[0,55],angles=[0,12,24,36,48,60],fill=['空','半满','满']))

if __name__=='__main__':
    for name in sys.argv[1:] or ['wall','posts','land','plots','west','yard','camp0','camp1','camp2','pour']:
        if name=='kiln': land(True); pour()
        elif name in ('wall','land','plots','pour','posts'): globals()[name]()
        else: C.town(name); C.shade(name)
    print('钢厂共',sum(p.stat().st_size for p in OUT.iterdir()),'字节')
