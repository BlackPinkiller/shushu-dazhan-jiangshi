"""在仓库根目录运行。所有图层都沿用原画笔，坐标向下为正。"""
import os, json, math
from pathlib import Path
os.environ['RIG_PAINT']='1'
import numpy as np
from PIL import Image
import bigrat as b, arms, combat
strap=b.bandolier
import camp
from brush import Canvas, tube, nd
out=Path(__file__).resolve().parents[2]/'art'/'rig'
out.mkdir(exist_ok=True)
Q=1.76
layers={}
cache={}
data=dict(q=Q,layers=layers,guns={},count=len(combat.T),sides={'x':['x','x'],'y':['y','y'],'dd':['dd','ddL'],'ny':['ny','nyL']},profiles={})
def canvas(box=(-110,-144,89,22),channels=8):
    c=Canvas(box,Q,2,channels)
    light=c.light
    def record(n,*args,**kw):
        c.norm=n
        return light(n,*args,**kw)
    c.light=record
    c.norm=None
    c.split_rig=lambda name:save(c,name)
    return c

def save(c,name,fade=1,group=None):
    a=np.clip(c.a*fade,0,1)
    y,x=np.where(a>.006)
    l,t=max(0,x.min()-2),max(0,y.min()-2)
    r,d=min(c.W,x.max()+3),min(c.H,y.max()+3)
    sl=np.s_[t:d,l:r]
    # 四块不透明的三通道，避免浏览器把毛色权重当成透明度预乘。
    z=c.rgb[sl][...,3:] if c.C==8 else np.zeros((*a[sl].shape,5),np.float32)
    u=np.maximum(z[...,0],.02)
    w=.5+.5*np.clip((z[...,3]-z[...,4])/u,-1,1)
    nx,ny=(q[sl] for q in c.norm[:2]) if c.norm is not None else (a[sl]*0,a[sl]*0)
    planes=[np.asarray(c.image())[sl][...,:3]/255,z[...,:3]/1.6,np.dstack([a[sl],w,.5+.5*nx]),np.dstack([.5+.5*ny,0*nx,0*nx])]
    # 只在颜色和毛色权重中混入肩部，覆盖率取未渐隐的毛皮轮廓。
    if name=='body':
        cache['body']=(np.stack(planes),l/Q+c.x0,t/Q+c.y0)
    if name=='arm':
        skin,sx,sy=cache['body']
        X,Y=c.X[sl],c.Y[sl]
        a0,b0=data['bind']['SN']
        i=np.clip(np.rint((a0-Y+.24*X-sx)*Q).astype(int),0,skin.shape[2]-1)
        j=np.clip(np.rint((b0+X-sy)*Q).astype(int),0,skin.shape[1]-1)
        root=skin[:,j,i]
        w=np.clip((12-X)/14,0,1)*root[2,:,:,0]
        w=w*w*(3-2*w)
        for n in (0,1):
            planes[n]=planes[n]*(1-w[...,None])+root[n]*w[...,None]
        planes[2][:,:,1]=planes[2][:,:,1]*(1-w)+root[2,:,:,1]*w
        # 肩根的光已经在身子上算过，别再按肱骨角度转一次。
        for n,ch in ((2,2),(3,0)):
            planes[n][:,:,ch]=planes[n][:,:,ch]*(1-w)+.5*w
    if name.split('_')[-1] in ('arm','armF','body','coat','back','legF','head','shoulder'):
        coverage=planes[2][:,:,0]
        coverage[:]=np.where(coverage>.63,1,coverage/.63)
    im=Image.fromarray((np.clip(np.vstack(planes),0,1)*255+.5).astype('uint8'))
    folder=out/group if group else out
    folder.mkdir(exist_ok=True)
    path=folder/(name+'.png')
    im.save(path,optimize=True)
    layers[name]=dict(file=path.relative_to(out).as_posix(),x=c.x0+l/Q,y=c.y0+t/Q,w=int(r-l),h=int(d-t),bytes=path.stat().st_size)
    print(name,path.stat().st_size,flush=True)
    if name=='body':
        # 大衣领口到胸骨是一片深毛。只转移腹色权重，保留原有的明暗、法线和毛尖。
        blend=np.clip((-c.Y-47+c.noise(.85,19)*1.25)/8,0,1)
        shift=c.rgb[...,4]*blend
        c.rgb[...,3]+=shift
        c.rgb[...,4]-=shift
        save(c,'y_body',group='views')
    elif name in ('arm','armF','dd_arm','dd_armF','ny_arm','ny_armF','y_arm'):
        # 空手时没有枪托隔在下面，肩头从同色体毛中长出来，掌侧仍按腕毛轮廓收口。
        u=np.clip((c.X+4)/12,0,1)
        save(c,name.replace('arm','loose'),u*u*(3-2*u),'views')
    c.rgb.fill(0);c.a.fill(0);c.norm=None

def animal():
    c=canvas()
    p=combat.rifle('gew98',0)
    p.update(hr=0,hat=1)
    v=b.paint(c,'x',p)
    data['bind']={k:v[k].tolist() for k in ('hd','sp','SN','SF','hip','hipF')}
    b.STRAP[:]=[v['lit'],v['fl']]
    for name,f in [('strap',strap),('chain',camp.greatcoat),('back',lambda c,*_:camp.coat_back(c)),('coat',lambda c,*_:camp.coat_front(c))]:
        f(c,v['at'],v['mb'],23);save(c,name)
    # 耳、眼、帽分别出图，鼻尖仍需头部的透明度。
    hm=v['HM']; hs=b.CAST['x']['head']
    ear,eye,hat=b.ear,b.eye,arms.helmet
    b.ear=b.eye=arms.helmet=lambda *args:None
    try:b.head(c,'x',b.CAST['x'],{**b.REST,**p},hm,0,hs,None,23,False)
    finally:b.ear,b.eye,arms.helmet=ear,eye,hat
    save(c,'head')
    for i in [1,2,3,'officer']:
        hat(c,hm,0,hs,i);save(c,'hat'+str(i))
    for far in (False,True):
        base=(5.4,-14.6) if far else (-5.4,-8.6)
        ear(c,hm,0,base,16 if far else -28,(.84 if far else .95)*hs,.72 if far else 1,'x')
        save(c,'earF' if far else 'ear')
    for o in (.85,0):
        eye(c,lambda x,y:hm((x,y)),hs,0,dict(eye=o),'x');save(c,'eye' if o else 'lid')
    for far in (False,True):
        suffix='F' if far else ''
        c=canvas((-25,-25,56,52))
        b.foot(c,(0,0),.97 if far else 1,.74 if far else 1,0);save(c,'foot'+suffix)
        for leg in (False,True):
            k=(.94 if leg else .95) if far else 1
            line=[(0,0,15.8),(0,9,12.8),(0,18.5,8.4),(0,28,5.6),(0,37,3.9)] if leg else [(0,0,7.2),(8,0,6.8),(16.5,0,5.4),(24,0,4.4),(31,0,3.2)]
            poly=tube([(x,y,r*k) for x,y,r in line])
            alb=np.ones_like(c.rgb)*b.CAST['x']['coat']
            if not leg:
                w=np.clip((c.X-24+c.noise(1.2,3)*1.4)/4+.5,0,1)[...,None]
                alb=alb*(1-w)+np.array(b.ZONE['belly'])*w
            elif not far:
                w=np.clip((c.X-4+c.noise(1,5))/5,0,1)[...,None]
                alb=alb*0+np.array(b.ZONE['trunk'])*(1-w)+np.array(b.ZONE['belly'])*w
            ang=math.pi/2 if leg else 0
            b.furpart(c,poly,alb,lambda L:L*(.7 if far else 1),[(x,y,ang) for x,y,_ in line],3 if leg else 2.6,5200,31,order=-c.Y if leg else -c.X)
            pos=c.Y if leg else c.X
            u=np.clip((pos+(5 if leg else 2))/(19 if leg else 14),0,1)
            save(c,('leg' if leg else 'arm')+suffix,1 if far or not leg else u*u*(3-2*u))

def equipment():
    c=canvas((-48,-72,36,8))
    g=arms.G(c,(0,0))
    # 按肚皮切腰带，先画压毛的暗线，在上下边缘各留几绺毛。
    skin,x0,y0=cache['body']
    i=np.clip(np.rint((c.X-x0)*Q).astype(int),0,skin.shape[2]-1)
    j=np.clip(np.rint((c.Y-y0)*Q).astype(int),0,skin.shape[1]-1)
    edge=skin[2,j,i,0]
    pts=[(x,-34.8-.0074*(x+7)**2+.033*(x+7)) for x in np.arange(-38,24,1.)]
    g.rod(pts,2.04,'walnut')
    g.rod([(x,y-.38) for x,y in pts],1.47,'web')
    g.line([(x,y-1.45) for x,y in pts],(.63,.46,.27),.42,.73)
    c.a*=np.clip(edge*1.5,0,1)*np.clip((2.6-abs(c.Y+34.8+.0074*(c.X+7)**2-.033*(c.X+7))+c.noise(.6,4)*.85)*1.45,0,1)
    save(c,'waist')
    g.cyl(-4,4,1.25,mat='steel');g.ball(-3,1,1.2,mat='blue')
    save(c,'slide')
    g.cyl(-3,3,1,mat='brass')
    save(c,'case')

if __name__=='__main__':
    import subprocess,sys,rig_guns
    from rig_hands import hands
    data['guns']=json.loads(subprocess.check_output(['node',str(out.parents[1]/'tools/rig-data.mjs'),'--json']))
    # 加 guns：鼠身、衣帽、手都用已经画好的，只画枪。后面跟编号就画那几把，不跟就画还没画过的
    if 'guns' in sys.argv:
        old=json.loads((out/'rig.json').read_text(encoding='utf8'))
        for k in ('bind','profiles'):data[k]=old[k]
        layers.update(old['layers'])
    else:
        animal()
        equipment()
        from rig_views import views
        views(canvas,save,data)
        hands(canvas,save)
    todo=data['guns']
    if 'guns' in sys.argv:
        ids=sys.argv[sys.argv.index('guns')+1:] or [k for k in todo if k not in layers]
        todo={k:todo[k] for k in ids}
    rig_guns.draw(todo,canvas,save)
    (out/'rig.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
