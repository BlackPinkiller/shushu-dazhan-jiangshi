def split(key,m,a,kw):
    if key=='m32':
        if m=='cyl' and a[0] in (3.6,5,3,16.8):return 'm32Cylinder'
        return
    if m in ('sub','cyl','slot','line'):return 'barrel'
    if m=='plate' and a[0][0][0]>=9:return 'barrel'

def moving(key,m,a,kw):
    if split(key,m,a,kw):return 'ignoreCylinder'
    if m=='cyl' and a[0]<0 or m=='plate' and a[0][0][0]<0 or m=='rod':return 'm32Rear'


def extras(g,save):
    g.cyl(-5,2.4,2.95,mat='brass')
    g.cyl(-5.6,-5,3.25,mat='steel')
    g.cyl(2.2,5.6,2.9,1.9,mat='web')
    g.cyl(5.5,6.2,1.9,.55,mat='steel')
    save('grenade')
    import math
    # 朝镜头转开的后端面和六个弹巢，弹底与空壳另画，侧视合拢时不覆盖原画。
    g.disc(0,0,8.2,mat='steel',bev=.5)
    g.disc(0,0,7.6,mat='dark',bev=.65)
    for i in range(6):
        x,y=5.05*math.cos(i*math.pi/3),5.05*math.sin(i*math.pi/3)
        g.disc(x,y,2.43,mat='steel',bev=.32)
        g.disc(x,y,2.08,mat='rubber',bev=.35)
    g.disc(0,0,1.42,mat='steel',bev=.38)
    save('m32Face')
    g.disc(0,0,2.09,mat='brass',bev=.33)
    g.disc(0,0,.71,mat='steel',bev=.25)
    save('m32Base')
    # preview 按图键复用网格，六枚同时在空中时需要六个实例。
    for i in range(6):
        g.cyl(-4,3.2,2.56,mat='brass',seed=i)
        g.cyl(-4.5,-3.9,2.78,mat='steel')
        g.disc(3.2,0,.6,2.24,mat='dark')
        save('m32Case'+str(i))
    from rig_guns.smg import parts
    parts(g,save,('m32',),moving)
