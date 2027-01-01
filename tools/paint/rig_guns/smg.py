import arms
import combat
from brush import Canvas


# 子画笔包含同件的高光和槽口，拆件时一起带走。
joints={
    'vector':((13.4,9.86),(14.7,-5),(9.5,.4)),
    'saiga12':((15.6,1),(11.8,-3.42),(14,-4)),
    'mp7':((-1.29,9.44),(-9.4,-6),(5.36,-4.6)),
    'sten':((11.6,-2.5),(3,-2.2),(8,-2.9)),
    'uzi':((-.35,9.1),(2,-8.4),(7,-4.5)),
    'pps43':((11.8,3.3),(8.8,-2.8),(11.4,-3.3)),
    'mac10':((0,8.46),(2.2,-7.3),(5.19,-3.5)),
}
pumps={'i37':(22,1),'spas12':(25,1)}
def mechanism(key,a):
    if pumps.get(key)==a:return key+'Pump'
    for pt,part in zip(joints.get(key,()),('_mag','_handle','_bolt')):
        if a==pt:return key+part

def split(key,m,a,kw):
    if m=='sub' and (key in joints or key in pumps):return mechanism(key,a)
    if key=='w1897' and m=='cyl' and a[0]>=24 and kw.get('mat')=='walnut':return 'forest'
    if key=='mp18':
        if m=='plate' and tuple(a[0][0])==(10.6,-2.4):return 'snail'
        if m=='disc' and a[0]==13 and a[1]==11.4:return 'snail'
        if m=='rod' and len(a[0])==18:return 'snail'
    if key=='mp40':
        if m=='plate' and kw.get('seed')==103 or m=='line' and a[0][0][1]==4:return 'mp40Mag'
        if m=='rod' and a[0][0]==(3,-4):return 'mp40Bolt'
    if key=='m1928':
        if m=='disc' and a[0]==10.4 or m=='dots' and len(a[0])==1:return 'm1928Drum'
        if m=='plate' and a[0][0]==(2,-7.4):return 'm1928Bolt'
    if key=='mp5':
        if m=='plate' and kw.get('seed')==112 or m=='line' and len(a[0])==3:return 'mp5Mag'
        if m=='rod' and a[0][0]==(20,-5):return 'mp5Bolt'
    if key=='ppsh':
        if m=='disc' or m=='rod' and a[0][0]==(8.4,11.6):return 'ppshDrum'
        if m=='rod' and a[0][0]==(8,-2.6):return 'ppshBolt'
    if key=='p90':
        if m=='plate' and kw.get('seed')==117 or m=='sub' and a[1]==-6.4:return 'p90Mag'
    if key=='aa12':
        if m=='disc' or m=='line' and a[0][0][1]>5:return 'aa12Drum'
        if m=='cyl' and a[0]==5.4:return 'aa12Bolt'
    if key=='ks23':
        if m=='cyl' and 19<=a[0]<30:return 'ks23Pump'
        if m=='cyl' and a[0]==4.4:return 'ks23Bolt'


# 复用原笔画的先后次序。合拢时 under() 在前一笔上投影，分层后不能用简单的透明叠加还原。
# 独立重放一遍作为闭合缓存。只在拆装时切换成分件，架腿始终交给骨架。
def parts(g,save,keys,select):
    from rig_guns import Split
    c=g.cv
    box=(-42,-42,99,45)
    c.__init__(box,c.S,2,c.C)
    for key in keys:
        for closed in (True,False):
            def route(m,a,kw):
                if combat.T[key][1]=='lmg' and m=='sub' and 'tone' in kw:return 'legs'
                return None if closed else select(key,m,a,kw)
            pen=Split(lambda box:Canvas(box,c.S,2,c.C),'body',route)
            combat.part(combat.T[key][0])(pen)
            for name,b in pen.buffers.items():
                if name=='legs' or name.startswith('ignore'):continue
                dest=key+('Closed' if closed else 'Frame') if name=='body' else name
                c.a[:]=b.cv.a
                c.rgb[:]=b.cv.rgb
                save(dest)


def moving(key,m,a,kw):
    if key=='m1014' and (m=='cyl' and a[0]==6.4 or m=='rod' and a[0][0]==(12,-3.4)):
        return 'm1014Bolt'
    name=split(key,m,a,kw)
    if name:return 'ignore'+name

def extras(g,save):
    g.cyl(-4.2,3.8,1.8,mat='walnut')
    g.cyl(-4.4,-2.85,1.94,mat='brass')
    g.cyl(-4.9,-4.25,2.1,mat='brass')
    g.line([(-2.8,-.3),(3.5,-.3)],(.81,.17,.10),1.5,.93)
    save('shotShell')
    g.cyl(-5.8,5.6,2.38,mat='red')
    g.cyl(-6,-3.8,2.54,mat='brass')
    g.cyl(-6.5,-5.9,2.72,mat='brass')
    g.line([(-3.6,-.65),(5,-.65)],(.85,.32,.18),1.55,.78)
    save('ks23Shell')
    g.cyl(-5.7,-.3,2.46,mat='brass')
    g.cyl(-6.2,-5.6,2.68,mat='brass')
    save('ks23Case')
    # 原笔画只表现了拉柄槽，单独补侧向投影，合拢时收进槽里。
    g.rod([(-1.1,0),(1.2,0)],.79,'poly')
    g.ball(-.7,0,.84,mat='steel')
    save('p90Bolt')
    from rig_guns.rifle import closed_layers
    closed_layers(g,save,joints)
    parts(g,save,('mp40','m1928','mp5','ppsh','p90','aa12','m1014','ks23'),moving)
