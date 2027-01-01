"""防线上交错码放的海运箱。箱身按真实高度截断，甲板、轮胎和栏杆随墙顶一起上移。"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from port import *
from mill_wall import W,mark,B,gate
K=TEST or 2.4

def door(g,y,z,w,h,c):
    # 部分箱子横放，门朝海。四根锁杠和两扇门之间要有暗缝。
    blk(g['iron'],(-51,y,z),(.4,y+w,z+h),'#353733')
    for j in range(2):
        a=y+w*.5*j
        slab(g['paint'],(1,a+1,z+1.2),B,w*.5-2,h-2.4,2.4,lin(c),.038,3)
        for v in (6,19,32):
            slab(g['paint'],(2.7,a+2,z+v),B,w*.5-4,6,1.1,lin(c)*.77,.08,3)
        for b in (6,w*.5-6):
            cyl(g['iron'],(4,a+b,z+2),(4,a+b,z+h-2),1.04,'#ada28b',10)
            for u in (4,20,h-5):blk(g['iron'],(3.6,a+b-1.6,z+u),(5.6,a+b+1.6,z+u+2.1),'#695e4d')
            cyl(g['iron'],(5,a+b,z+15),(6.5,a+b+5-10*j,z+13),.86,'#bcb299',7)

def hut(g):
    """半截海运箱搁在瞭望亭底下，朝里那面开了窗，门朝外"""
    W.loft(g); F=fr((1,0,0),(0,0,1)); Z=W.LZ
    blk(g['iron'],(-136,246,Z+1),(-44,318,Z+45),'#2b2926')
    corr(g['paint'],(-138,242,Z+3),F,98,42,lin('#3d5a66'),6.4,2.2); corr(g['paint'],(-40,244,Z+3),B,76,42,lin('#3d5a66')*.9,6.4,2.)
    for z in (Z,Z+44): blk(g['iron'],(-141,239,z),(-37,243,z+4),'#3a4f58',.1,3); blk(g['iron'],(-41,239,z),(-37,323,z+4),'#3a4f58',.1,3)
    for x in (-139,-39): blk(g['iron'],(x-2.4,238,Z),(x+2.4,243,Z+48),'#33474f',.1,3)
    n={k:len(q.V) for k,q in g.items()}; door(g,262,Z+4,54,40,'#8c4a34')        # 门是照墙面 x = 0 画的，挪到箱子这头
    for k,q in g.items(): q.V[n[k]:]=[v+(-40.,0,0) for v in q.V[n[k]:]]
    W.pane(g,(-104,239,Z+11),F,25,16,2); W.pane(g,(-70,239,Z+11),F,22,16,2)
    slab(g['paint'],(-134,238.6,Z+9),F,24,20,1.2,lin('#8a7340'),.1,4,.01)
    ring(g['bag'],(-122,236,Z+17),6.5,1.9,'#b5643c')
    corr(g['paint'],(-144,218,W.LTOP-1.6),fr((1,0,0),(0,1,0)),58,84,lin('#4a6a76'),6.4,1.2,trap=False); corr(g['paint'],(-88,218,W.LTOP-1.2),fr((1,0,0),(0,1,0)),60,84,lin('#456470'),6.4,1.2,trap=False)
    for x in (-144,-86,-30): ibeam(g['iron'],(x,217,W.LTOP-4.6),(x,301,W.LTOP-4.6),4.4)
    for y in (232,262,288): plank(g['wood'],(-142,y,W.LTOP),(-32,y+R(-2,2),W.LTOP),11,2,pick(WOOD),(0,0,1),int(y),5)
    W.parapet(g)

def face():
    g,m=fresh(502)
    blk(g['iron'],(-106,-849,-18),(-10,348,441),'#3d3b36')
    for j in range(9):
        z=j*50-5
        y=-841+(j%2)*29
        for i in range(16):
            if y>340:break
            short=(3*i+2*j)%7 in (1,4)
            w=58 if short else 111
            c=BOXES[(3*i+j*5+i*j//3)%8]
            if short:door(g,y,z,w,48,c)
            else:
                container(g,(-26.8,y+w/2,z),w-1.2,54,48.6,c,R(-.009,.009))
                if (i+j)%3!=1:
                    blk(g['paint'],(.8,y+10,z+19),(2.7,y+63,z+39),c)
                    mark(g['paint'],2.9,y+14,z+21,110+(j*21+i*7)%780,.94)
                if (j+i)%4==0:
                    slab(g['paint'],(3,y+59,z+4),B@rot(-.07,0,0).T,47,29,2.1,lin('#526063'),.14,4,.02)
                    for h in (8,29):
                        for a in range(63,104,8):cyl(g['iron'],(4,y+a,z+h),(5.7,y+a,z+h),1.05,'#968572',8)
            for a in (y+2,y+w-3):
                for b in (z+3,z+46):
                    blk(g['iron'],(0,a-2.5,b-2),(4,a+2.5,b+2),'#807462')
                    cyl(g['rub'],(4,a,b),(4.5,a,b),1.14,'#272423',8)
            if i%4==j%4:
                for s in (1,-1):cyl(g['iron'],(5,y+5 if s>0 else y+w-5,z+3),(6,y+w-5 if s>0 else y+5,z+46),1.3,'#a89775',7)
            if (i+j)%5==2:
                for a in (14,32,49):bag(g['bag'],(4,y+a,z+1),R(-.1,.1))
            for a in (7,w-11):
                blk(g['wood'],(-3,y+a,z+47.6),(5,y+a+5,z+50.2),'#926c44',.12,2,.02)
            y+=w
    for y in range(-768,342,93):
        for z in range(28,425,113):
            if (y+z)%4==2: continue
            r=R(12,17)
            for s in (-1,1):cyl(g['iron'],(4,y,z+25),(10,y+s*6,z+6),1.1,'#4c4335',7)
            tire(g['rub'],(10,y,z),r,8,rot(0,math.pi/2,0))
    place(g,'箱墙',m)
    box=(-330,-140,200,740)
    render('wall_face',box,K,m,face=True,glow=False)
    if TEST:return
    override('n')
    mt=bpy.context.view_layer.material_override
    n,l=mt.node_tree.nodes,mt.node_tree.links
    e=next(v for v in n if v.type=='EMISSION')
    geo,s,q=[n.new('ShaderNode'+v) for v in ('NewGeometry','SeparateXYZ','Math')]
    q.operation='DIVIDE'
    q.inputs[1].default_value=512
    l.new(geo.outputs['Position'],s.inputs[0]);l.new(s.outputs[2],q.inputs[0]);l.new(q.outputs[0],e.inputs[0])
    shoot('wall_face_z',box,K/2,8,raw=True)
    override(None)

def top():
    g,m=fresh(614)
    blk(g['iron'],(-300,-840,-13),(3,336,-2),'#393931')
    for i,(a,b) in enumerate(((-300,-245),(-245,-167),(-167,-91),(-91,-45),(-45,2))):
        for j,y in enumerate(np.arange(-840,336,56.)):
            if i in (1,2) or (i==4 and j%4==0):
                for t in range(4):
                    v=y+t*14+7
                    plank(g['wood'],(a+.5,v,-1),(b-.4,v,-1),13.65,3.7,pick(['#917956','#877054','#746044','#766351','#84755f']),(0,0,1),52*j+i+t,4)
                    for x in (a+3,b-3):cyl(g['iron'],(x,v,0),(x,v,1.25),.82,'#574b3b',7)
            else:
                blk(g['paint'],(a+.45,y+.4,-3),(b-.48,y+55.5,.58),pick(['#575853','#46585a','#575f58','#61544b']),.045,3,.007)
                for x in (a+4,b-4):
                    for v in (y+4,y+51): cyl(g['iron'],(x,v,0),(x,v,1.2),1.1,'#95846b',8)
                if i==3:
                    for v in np.arange(y+4,y+52,5):
                        for x in np.arange(a+6,b-6,8):
                            cyl(g['iron'],(x-2,v,.69),(x+2,v+2.8,.69),.69,'#7b7770',5)
    for y in range(-788,326,36):
        cyl(g['iron'],(-298,y,-6),(-298,y,23),1.8,'#787669',8)
        if y<283:cable(g['bag'],(-298,y,22),(-298,y+36,22),4,1.12,'#8e8264')
    for y in range(-400,320,89):
        bollard(g,-278,y,0,5)
        cyl(g['iron'],(-297,y,-5),(-297,y,40),1.6,'#534b40')
        light(g,-297,y,40,3.4)
        if y<229:W.lights(g,(-297,y,41),(-297,y+89,41),9,3)
    for y in (-342,-197,122,248):
        for i in range(4):ring(g['bag'],(-264,y,1.3+i*1.5),10+i*.5,1.6,'#9d8765')
    for y in np.arange(-752,325,66):
        cable(g['bag'],(1,y,0),(12,y+4,-24),2,1.34,'#95825c')
        tire(g['rub'],(12,y+4,-25),15,8,rot(0,math.pi/2,0))
    for y in (-408,-335,275):
        for x in (-230,-190):crate(g,(x,y,1),(31,24,23),R(-.12,.1),'#735a40')
    for x in (-146,-110,-74):
        ibeam(g['iron'],(x,303,0),(x,303,102),6)
        ibeam(g['iron'],(x,303,65),(x+18,325,101),4)
        ibeam(g['iron'],(x,328,2),(x,363,101),5)
        ibeam(g['iron'],(x,303,16),(x,354,79),3.6)
    for z in (18,64,98): ibeam(g['iron'],(-152,304,z),(-64,304,z),4)
    W.cab(g)
    hut(g)
    place(g,'港口甲板',m)
    render('wall_top',(-560,-680,150,540),K,m)

if __name__=='__main__':
    for n in ARGS or ['face','gate','top']: {'face':face,'gate':gate,'top':top}[n]()

