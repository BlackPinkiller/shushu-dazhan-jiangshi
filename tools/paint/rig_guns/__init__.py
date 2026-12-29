"""把原有画笔的绘制调用按活动件分到不同的画布，所有画布保留同一原点。"""
import arms, arms2, arms3, combat
from importlib import import_module

class Split:
    def __init__(self, canvas, key, select):
        self.canvas,self.key,self.select=canvas,key,select
        self.buffers={}

    def __getattr__(self, method):
        def call(*args,**kw):
            dest=self.select(method,args,kw)
            if dest=='skip':return
            k=dest or self.key
            if k not in self.buffers:
                self.buffers[k]=arms.G(self.canvas((-42,-42,99,45)),(0,0))
            return getattr(self.buffers[k],method)(*args,**kw)
        return call

def draw(guns,canvas,save):
    for key,d in guns.items():
        script=import_module('rig_guns.'+d['group'])
        def select(method,args,kw):return script.split(key,method,args,kw)
        g=Split(canvas,key,select)
        # 架脚交给骨架，不能同时烙在枪身上。
        hooks=[(m,m.bipod) for m in (arms,arms2,arms3) if hasattr(m,'bipod')]
        try:
            if 'pivot' in d:
                for mod,_ in hooks:mod.bipod=lambda *a,**kw:None
            combat.part(combat.T[key][0])(g)
        finally:
            for mod,f in hooks:mod.bipod=f
        for part,brush in g.buffers.items():
            if part=='skiUnused':continue
            save(brush.cv,part,group=d['group'])
    for group in sorted({d['group'] for d in guns.values()}):
        script=import_module('rig_guns.'+group)
        if hasattr(script,'extras'):
            c=canvas((-40,-40,48,48))
            script.extras(arms.G(c,(0,0)),lambda k:save(c,k,group=group))

# 桥夹和弹链的笔只写一次，产物归各自类别，独立画笔也可以复用。
def ammunition(g,save,names):
    for name in names:
        if name.startswith('rail'):
            h=10 if name=='rail5' else 13
            g.plate(arms.rect(-.8,-h,.7,.3),'steel',bev=.35)
            g.rod([(-.5,-h+.3),(1.6,-h+.3)],.45,'steel')
            g.line([(-.2,-h+1),(-.2,-.6)],(.12,.12,.14),.36,.9)
        elif name in ('round','small','link'):
            k=.72 if name=='small' else 1.
            g.cyl(-3.4*k,1.6*k,.81*k,y=0,mat='brass')
            g.cyl(1.6*k,3.7*k,.66*k,.12*k,y=0,mat='walnut')
            g.plate(arms.rect(-3.55*k,-.87*k,-3.1*k,.87*k),'brass',bev=.12)
            if name=='link':
                g.plate(arms.rect(-1.4,-1.15,-.3,1.15),'blue',bev=.35)
                g.plate(arms.rect(.6,-.86,1.3,.86),'dark',bev=.25)
        elif name=='chamber':
            g.plate(arms.rect(-6,-1.2,5,.9),'steel',bev=.46)
            g.slot(arms.rect(-5.6,-.7,4.6,.36))
        elif name=='catch':g.disc(0,0,1.1,mat='steel',bev=.36)
        save(name)
