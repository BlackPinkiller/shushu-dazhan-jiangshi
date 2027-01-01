"""狙击枪沿用 combat.T 的原画笔。分件坐标和整枪相同。"""
import arms
import combat
from rig_guns.rifle import charging_tab, closed_layers, stroke, component

MAG = {'ntw': (16, -2.6), 'awm': (9, 2), 'svd': (8, 1),
       'm82': (9, 2), 'lahti': (9, -8.2)}
HANDLE = {
    'gew98s': [('rod', (4.6, -4)), ('ball', (3.2, .8))],
    'mosin': [('rod', (4.4, -4)), ('ball', (2, 3.4))],
    'ptrd': [('rod', (8, -3.8)), ('ball', (5.2, 3.4))],
    'ntw': [('rod', (9, -4.4)), ('ball', (5.8, 3.8))],
    'awm': [('rod', (2, -4)), ('ball', (-.9, 3.6))],
    'svd': [], 'm82': [('cyl', 8.4)],
    'lahti': [('rod', (-6, 0))],
}
BOLT = {'ptrd': 9.4, 'ntw': 8.4, 'mosin': 3.4}


def part(key, method, a):
    if key == 'lahti':
        if method == 'plate' and a[0][0] == (20,13):return 'ski'
    if key in MAG:
        if method == 'plate' and tuple(a[0][0]) == MAG[key]:
            return key + '_mag'
        if method == 'line':
            x, y = a[0][0]
            if ((key == 'lahti' and y == -10) or (key == 'ntw' and x == 17)
                    or (key == 'svd' and x == 9.6)):
                return key + '_mag'
    if stroke(method, a) in HANDLE[key]:
        return key + '_handle'
    if method == 'cyl' and a[0] == BOLT.get(key):
        return key + '_bolt'


def split(key, method, a, kw):
    if 'part' in kw:return component(key,kw)
    if key=='ptrs':return 'skip'
    if key in ('boys','m1c','psg1','m200','qbu10'):return
    # 普通 Split 到 x=99 截止。PTRD 从 x=105 才开始画制退器。
    if key == 'ptrd':
        return 'skip'
    if key=='lahti' and method=='sub' and 'tone' in kw:return 'skiUnused'
    return part(key, method, a)


class LongReceiver:
    """把长枪画入本类自己的宽画布，按原调用顺序分选枪身、栓和柄。"""
    def __init__(self, g, layer):
        self.g, self.layer = g, layer

    def __getattr__(self, method):
        def call(*a, **kw):
            if method == 'sub':
                return self
            if method in ('rod', 'plate') and a[0][0][0] >= 35 and a[0][0][1] >= 0:
                return
            if part('ptrd', method, a) == self.layer:
                return getattr(self.g, method)(*a, **kw)
        return call


def extras(g, save):
    g.cyl(-.2, 15, .83, mat='steel')
    save('sniper_shaft')
    # 只补手里的弹，不改原画中的固定弹仓。
    g.cyl(-6.8, 2.6, 1.28, mat='brass')
    g.cyl(2.5, 3.6, 1.28, .86, mat='brass')
    g.cyl(3.6, 4.6, .86, mat='brass')
    g.cyl(4.6, 8.1, .86, .11, mat='walnut')
    g.cyl(-7.2, -6.6, 1.39, mat='brass')
    save('ptrd_round')
    # 闭锁图也不带架脚，开合时共用一副架子。
    import arms2, arms3
    hooks=[(m,m.bipod) for m in (arms,arms2,arms3) if hasattr(m,'bipod')]
    try:
        for mod,_ in hooks:mod.bipod=lambda *a,**kw:None
        closed_layers(g, save, [k for k in HANDLE if k!='lahti']+['psg1','m200','qbu10'])
        combat.part('boys')(g,stand=False)
        save('boys_closed')
    finally:
        for mod,f in hooks:mod.bipod=f
    class Receiver:
        def __getattr__(self, m):
            def draw(*a,**kw):
                if part('lahti',m,a)!='ski':return getattr(g,m)(*a,**kw)
            return draw
    class Dummy:
        def rod(self,*a,**kw):pass
    body=Receiver()
    body.sub=lambda *a,**kw:Dummy()
    combat.part(combat.T['lahti'][0])(body)
    save('lahti_closed')
    charging_tab(g, save, 'svd', 10.4, -3.8)
    # 和普通 Split 一样，架脚另画，避免收枪时留在枪管上。
    for key in (None, 'ptrd_bolt', 'ptrd_handle'):
        combat.part(combat.T['ptrd'][0])(LongReceiver(g, key))
        save(key or 'ptrd')

    from rig_guns.rifle import clip
    clip(g,save,'ptrs',6.9,9.8)
    # 长枪的制退器超过常规裁口，复用同一分件入口，只加宽固定层。
    from rig_guns import Split
    from brush import Canvas
    c=g.cv
    c.__init__((-42,-42,125,45),c.S,2,c.C)
    pen=Split(lambda _:Canvas((-42,-42,125,45),c.S,2,c.C),'ptrs',
              lambda m,a,kw:component('ptrs',kw) if 'part' in kw else None)
    leg=arms.bipod
    try:
        arms.bipod=lambda *a:None
        combat.part('ptrs')(pen)
    finally:arms.bipod=leg
    body=pen.buffers['ptrs'].cv
    c.a[:]=body.a;c.rgb[:]=body.rgb
    save('ptrs')
