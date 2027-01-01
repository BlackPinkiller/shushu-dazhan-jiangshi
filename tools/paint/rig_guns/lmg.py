import arms, combat
from rig_guns.rifle import component
def split(key,m,a,kw):
    if 'part' in kw:return component(key,kw)
    if key=='mg42':
        if m=='belt':return 'skip'
        if m=='plate' and tuple(a[0][0]) in [(-4,-8),(12,-12)]:return 'cover'
    if key=='bren':
        if m=='plate' and tuple(a[0][0])==(7.4,-5):return 'banana'
        if m=='line' and a[0][0][1]<=-10:return 'banana'
    if key=='dp27':
        if m=='disc' and a[0]==10 and a[1]<-7:return 'pan'
        if m=='line' and a[0][0][1]<-6.9:return 'pan'
    if key=='zb26':
        if m=='plate' and kw.get('seed')==133 or m=='line' and a[0][0][1]==-7:return 'zb26Mag'
    if key=='lewis':
        if m=='plate' and a[0][0]==(-2.4,-12) or m=='slots':return 'lewisPan'
        if m=='disc' or m=='cyl' and a[0]==9 or m=='line' and a[0][0][1]<-10:return 'lewisPan'
    if key=='bar':
        if m=='plate' and kw.get('seed')==151 or m=='line' and a[0][0][1]==2.8:return 'barMag'
        if m=='cyl' and a[0]==6.4:return 'barBolt'
    if key in ('pkm','m249','qjy88','m60'):
        if m=='belt':return 'skip'
        if key=='m249' and (m=='plate' and a[0][0] in [(1,-7.6),(3.4,-13)] or m=='slot' and a[0][0][0]==10.2):return 'm249Lid'
        if key=='pkm' and (m=='plate' and kw.get('seed')==16 or m=='line' and a[0][0][1]==-7.8):return 'pkmLid'
        if key=='qjy88' and (m=='plate' and (kw.get('seed')==145 or a[0][0]==(3,-9.8)) or m=='cyl' and kw.get('y')==-10.6):return 'qjy88Lid'
        if key=='m60' and m=='plate' and (kw.get('seed')==141 or a[0][0][1]==-11.6):return 'm60Lid'


def moving(key,m,a,kw):
    if m=='belt':return key+'Belt'
    if key=='m249' and (m=='plate' and a[0][0]==(6.6,3.8) or m=='line'):return key+'Box'
    if key=='pkm' and (m=='plate' and kw.get('seed')==17 or m=='line' and a[0][0][1]>2):return key+'Box'
    if key=='qjy88' and (m=='plate' and kw.get('seed')==147 or m=='line' or m=='dots'):return key+'Box'
    if key=='bar' and m=='rod' and a[0][0]==(33,2):return 'barSling'
    name=split(key,m,a,kw)
    if name:return 'ignore'+name

def extras(g,save):
    combat.bags(g,2)
    save('bags')
    # 第三层沙袋和单侧架腿。脚垫始终水平，支腿单独转。
    combat.bags(g,2)
    c=g.cv
    c.a*=((c.Y<-14)&(abs(c.X)<15))
    save('topBag')
    g.rod([(0,0),(0,12),(0,22)],[1.08,.92,.8],'blue')
    g.rod([(0,4),(0,10)],1.18,'steel')
    g.disc(0,0,1.4,mat='blue')
    save('strut')
    g.plate(arms.rect(-2,-.86,2,.86),'blue',bev=.46,round=.6)
    save('shoe')
    from rig_guns import ammunition
    ammunition(g,save,["link"])
    # 与 arms.G.belt 的单节相同。弹链贴合时用原弯线，抬链时逐节摆动。
    for key,length in [('m249',4.4),('m60',6),('qjy88',5),('pkm',6.4)]:
        g.cyl(-length*.5,length*.22,.72,mat='brass',under=.35,wear=.3)
        g.cyl(length*.22,length*.5,.6,.15,mat=((.45,.27,.17),.5,14,(.6,.4,.3),.2,0),under=.2)
        save(key+'Link')
    from rig_guns.smg import parts
    parts(g,save,('zb26','lewis','m249','m60','qjy88','pkm','bar'),moving)

    from rig_guns.rifle import closed_layers
    import arms5
    arms5._packet(g,0,0)
    save('type11_clip')
    leg=arms.bipod
    try:
        arms.bipod=lambda *a:None
        closed_layers(g,save,['chauchat','madsen'])
    finally:arms.bipod=leg
