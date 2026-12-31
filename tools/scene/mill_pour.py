"""天车、钢包和凝固的渣。所有吊具相对吊钩作图，转轴取耳轴中心，渣层相对墙根。"""
import os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mill import *

def girder(g,s):
    y=s*39
    gold=lin('#b47c29')
    ibeam(g['gun'],(-300,y,133),(99,y,133),14,gold)
    for x in (-279,-114):
        ibeam(g['iron'],(x,y,-1),(x,y,130),11,lin('#825e35'))
        blk(g['iron'],(x-10,y-8,0),(x+10,y+8,4),'#594d43')
        for side in (-1,1):
            ibeam(g['gun'],(max(-296,x+side*38),y,130),(x,y,90),6,gold*.74)
            for j in (-6,6): cyl(g['iron'],(x+7*side,y+j,4),(x+7*side,y+j,6),1.8,'#8b8271',8)
        for z in range(22,119,30): blk(g['paint'],(x-6,y-6,z),(x+6,y+6,z+3),'#75614a')
    for x in np.arange(-295,99,21):
        blk(g['iron'],(x,y-6,127),(x+1.6,y+6,139),'#755136')
        cyl(g['gun'],(x,y-7,134),(x,y-8.2,134),1.5,'#bda270',7)
    blk(g['paint'],(85,y-8,125),(99,y+8,148),'#925632')
    for i in range(3): slab(g['rub'],(86+4*i,y-8.4,127),fr((1,0,0),(0,0,1)),2.2,17,.5,lin('#2c2823'))
    for x in (-246,-203,-160):
        u=np.linspace(0,1,23)
        tb(g['rub'],np.c_[x+43*u,np.full(len(u),y),125-56*u*(1-u)],.92,lin('#2c2824'),7)
    if s==1: ladder(g['iron'],-277,y-7,1,128,10)

def trolley(g):
    blk(g['gun'],(-34,-45,145),(34,45,158),'#bb812d',.18,4)
    for y in (-40,40):
        for x in (-22,22):
            wheel(g['iron'],x,y,145,6.4)
        blk(g['paint'],(-35,y-3,140),(35,y+3,150),'#8b6127')
        for x in range(-31,27,10):
            slab(g['rub'],(x,y-3.4,141),fr((1,0,0),(.48,0,1)),5,9,.5,lin('#2d2924'))
    for x in (-19,0,19):
        cyl(g['iron'],(x,-28,159),(x,28,159),7.8,'#5d5346')
        for y in np.arange(-22,24,4):
            cyl(g['rub'],(x,y,159),(x,y+2,159),8.4,'#433b33',14)
    for s in (-1,1):
        y=38*s
        for x in (-10,10):
            cyl(g['rub'],(x,y,144),(x*.45,y,92),1.08,'#39332d',8)
            for j,z in enumerate(np.arange(95,138,4)):
                a=x*(.45+.55*(z-92)/52)
                t=np.linspace(0,math.tau,13)
                tb(g['iron'],np.c_[a+np.cos(t)*(1.15 if j%2 else .5),y+.76*np.cos(t),z+2.46*np.sin(t)],.49,lin('#817467'),6,cap=False)
        wheel(g['iron'],0,y,90,7.5)
        ibeam(g['iron'],(0,y,91),(0,y,55),6)
        cyl(g['iron'],(0,y-4,55),(0,y+4,55),7.3,'#6a5845')
    cyl(g['iron'],(0,-38,95),(0,38,95),3.4,'#67523c')
    blk(g['gun'],(-34,-34,155),(-19,-14,169),'#8b652e')

def bucket(g,fill,angle):
    th=math.radians(angle)
    with OnLocal(g,(0,0,0),rot(0,th,0)) as t:
        # 钢壳有内壁和耐火衬，敞口处留沿；不能用带端盖的实心圆台盖住液面。
        zr=np.array([(-36,.1),(-36,21),(-33,24),(-6,28),(-5,31),(0,31),(1,28),(22,31),(23,33.8),(29,33.8),(30,29),(29,27),(24,27),(-29,20),(-30,.1)])
        # 包唇折回时同一高度有两个半径，不能用依赖路径切线的管材网格。
        a=np.arange(48)*math.tau/48
        v=np.stack([np.c_[r*np.cos(a),r*np.sin(a),np.full(48,z)] for z,r in zr]).reshape(-1,3)
        i=np.arange(48*(len(zr)-1)); j=i//48*48+(i+1)%48
        t['iron'].add(v,np.c_[i,j,j+48,i+48],lin('#665247'))
        for z,r in ((-29,24),(-11,28),(18,31)): ring(t['iron'],(0,0,z),r,1.6,'#493932')
        for a in np.arange(0,math.tau,.4):
            x,y=math.cos(a),math.sin(a)
            cyl(t['iron'],(29*x,29*y,-3),(31.5*x,31.5*y,-3),1.28,'#897563',8)
        for s in (-1,1):
            cyl(t['iron'],(0,s*24,0),(0,s*40,0),6.2,'#816951')
            cyl(t['gun'],(0,s*39,0),(0,s*42,0),4.7,'#ad7a38')
            ibeam(t['iron'],(0,s*29,1),(-7,s*30,23),4)
        for a in (-1,1):
            slab(t['iron'],(25,a*10,29),fr((1,-a*.24,-.17),(0,0,1)),14,4,1.8,lin('#6e5340'))
        slab(t['iron'],(27,-9,28.5),fr((1,0,-.16),(0,1,0)),12,18,1.3,lin('#71533f'))
    # 钢包会挡住小车图里靠前的吊臂，耳轴外的这一段随钢包一起画，保持竖直。
    ibeam(g['iron'],(0,-41,0),(0,-41,36),5)
    cyl(g['gun'],(0,-46,0),(0,-40,0),6.1,'#ae762a')
    if not fill: return
    # 取耐火衬内侧母线和水平面的交圈。超过包唇就溢出，不能斜着粘在包内。
    h=min((-4 if fill==1 else 23)*math.cos(th),29*math.cos(th)-26.5*math.sin(th)-.35)
    a=np.linspace(0,math.tau,80,endpoint=False)
    c,s=math.cos(th),math.sin(th)
    z=(h+23.56*s*np.cos(a))/(c-.126*s*np.cos(a))
    r=23.56+.126*z
    # 大倾角截面同时切到底面；把出界点沿圆周收回到底边。
    x=r*np.cos(a); y=r*np.sin(a)
    if s>0:
        lo=(-29*c-h)/s
        if lo>-20:
            ok=x>=lo
            x,y,z=x[ok],y[ok],z[ok]
            u=math.sqrt(max(0,20**2-lo**2))
            j=int(np.argmax(y))+1
            x=np.insert(x,j,[lo,lo]); y=np.insert(y,j,[u,-u]); z=np.insert(z,j,[-29,-29])
    v=np.c_[x,y,z]@rot(0,th,0).T
    i=np.arange(len(v))
    g['hot'].add(np.vstack([v,v.mean(0)]),np.c_[i,(i+1)%len(v),np.full(len(v),len(v))],lin('#ff8b26')*(1.25 if fill==2 else .76))
    # 薄渣贴在液面，聚在包沿一侧，避免每个倾角都出现一圈等距暗块。
    for i in (5,8,13,47,51):
        p=v[i%len(v)]*.89+v.mean(0)*.11
        w,f=stone((R(.8,2.4),R(.5,1.2),.24),.62,3,.05,i)
        g['iron'].add(w@rot(0,0,i)+p,f,lin('#bc521d'))

def slag(g,level,variant):
    # 用不规则多边形拼成收缩开裂的黑壳。下面一层铁水只从裂隙露出，边缘压进地面。
    r=np.random.default_rng(517+variant*227+level*53)
    h=(4,17,35,52)[level]
    centers=r.uniform((-1.05,-1.05),(1.05,1.05),(82,2))
    def xyz(a):
        x,y=a[:,0],a[:,1]
        d=np.hypot(x,y)
        z=(1-ss(.04,1.07,d))**.8
        return np.c_[84+82*x+3.6*np.sin(y*6)+2*np.sin(21*y+3*x),31*y+2*np.cos(x*13+y*5),(h+1)*z+z*(2.2+level*.76)*fbm(x*4,y*3,0,12+variant)]
    def clip(poly,n,b):
        d=poly@n-b
        if d.max()<=0: return poly
        out=[]
        for i,v in enumerate(poly):
            if (d[i-1]>0)!=(d[i]>0): out.append(v+(poly[i-1]-v)*d[i]/(d[i]-d[i-1]))
            if d[i]<=0: out.append(v)
        return np.array(out)
    a=np.arange(72)*math.tau/72
    boundary=np.c_[np.cos(a),np.sin(a)]
    for i,p in enumerate(centers):
        poly=boundary.copy()
        for j in np.argsort(((centers-p)**2).sum(1))[1:]:
            q=centers[j]; poly=clip(poly,q-p,(q@q-p@p)/2)
            if len(poly)<3: break
        if len(poly)<3: continue
        o=poly.mean(0)
        size=1-np.linalg.norm(o)
        poly=np.stack([poly*.67+np.roll(poly,1,axis=0)*.33,poly,poly*.67+np.roll(poly,-1,axis=0)*.33],axis=1).reshape(-1,2)
        n=len(poly)
        def fan(v):
            j=np.arange(n)
            return np.vstack([v,v.mean(0)]),np.c_[j,(j+1)%n,np.full(n,n)]
        # 两层共用边缘采样点，陡坡上也不露出整片发光的三角面。
        base=xyz(poly)
        col=lin('#39322d')*r.uniform(.52,1.58)
        g['soil'].add(*fan(base),col*.55)
        if size>.08:
            g['hot'].add(*fan(base+(0,0,.21)),lin('#ff5009')*r.uniform(.4,1.2)*min(1,size*2.7))
        low=base+(0,0,-1)
        # 斜面收边时沿着下面三角面的母线退，让高堆也只在裂缝处露出热层。
        mean=base.mean(0)
        mid=mean+(base-mean)*r.uniform(.91,.993,(n,1))+(0,0,.6)
        cap=mean+(base-mean)*r.uniform(.68,.81)
        cap[:,2]+=r.uniform(1,3,n)*(.4+size)
        j=np.arange(n); f=np.c_[j,(j+1)%n,(j+1)%n+n,j+n]
        g['soil'].add(np.vstack([low,mid,cap]),np.vstack([f,f+n]),col*.84)
        g['soil'].add(*fan(cap),col)
    rocks(g['soil'],np.c_[r.uniform(8,157,42),r.choice((-1,1),42)*r.uniform(20,32,42),np.zeros(42)],r.uniform(1,5,42))

def main():
    G,m=start(503)
    k=TEST or 2.4
    # 在同一个摄影棚摆开拍，记录投影原点，烘焙后再按实际透明边界裁一次。
    cells={}
    def cell(name,x,y,w,h,ox,oy,draw):
        cells[name]=[x,y,w,h,ox,oy]
        with OnLocal(G,(x+ox,0,1140-y-oy),upright(.4) if x>=650 else np.eye(3)) as t: draw(t)
    for j,s in enumerate((1,-1)):
        cell(('back','front')[j],0,j*248,480,248,340,198,lambda t:girder(t,s))
    cell('trolley',488,0,150,244,75,219,trolley)
    for state in range(3):
        for j,angle in enumerate(range(0,61,12)):
            cell(f'ladle{state}_{angle}',(j%3)*142+650,(state*2+j//3)*130,142,130,70,66,lambda t:bucket(t,state,angle))
    for i in range(8):
        cell(f'slag{i//2}_{i%2}',(i%2)*228,(i//2)*143+508,228,143,19,99,lambda t:slag(t,i//2,i%2))
    # 渣与两根梁上下分开，防止互相遮挡。
    box=(0,0,1080,1140)
    place(G,'吊装',m)
    shoot('pour',box,k,12 if TEST else 72,tiles=2)
    TH.lightsoff(m,5)
    shoot('pour_e',box,k,10 if TEST else 48,tiles=2)
    with open(os.path.join(OUT,'pour.json'),'w') as fp: json.dump(dict(k=k,cells=cells),fp)

if __name__=='__main__': main()
