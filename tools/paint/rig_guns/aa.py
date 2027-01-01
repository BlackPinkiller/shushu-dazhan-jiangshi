"""炮组的移动手柄和弹夹。轮心留在原炮座。"""
def extras(g,save):
    import combat
    from arms import rect
    combat.rounds(g)
    save('cClip')
    combat.mag20(g)
    save('cMag')
    g.rod([(0,0),(8,0)],.83,'steel')
    g.ball(0,0,1.55,mat='steel')
    g.ball(8,0,2.25,mat='walnut')
    save('cCrank')
    import math
    g.rod([(8*math.cos(i*math.pi/16),8*math.sin(i*math.pi/16)) for i in range(33)],.94,'steel',under=.2)
    for i in (2.094,4.189):
        g.rod([(0,0),(8*math.cos(i),8*math.sin(i))],.56,'steel')
    save('cRim')
    g.plate(rect(-4,-1,10,1),'steel',bev=.48,round=.6)
    for x in (-2,1,4,7):
        g.line([(x,-.7),(x+.4,.6)],(.11,.12,.13),.46,.9)
    save('cPedal')
    import arms7 as a
    # 以插槽为原点，退夹后枪上的导槽保留。
    for key,n,d in [('k61',5,4.4),('flak43',8,3.8),('bof70',4,5),('oerl',0,0)]:
        a.slider(g);save(key+'Bolt')
        if key=='flak43':
            a.tray43(g,-1);save(key+'Hand')
            a.tray43(g)
        elif n:
            # 远侧鼠会整体翻转，手中弹尖也要朝向炮口。
            a.shellclip(g.sub(0,-n*d,math.pi),n,d);save(key+'Hand')
            a.shellclip(g,n,d)
        else:a.oerldrum(g)
        save(key+'Feed')
    a.revolver75(g.sub(0,0,tone=.74),a.GREEN);save('m51Far')
    a.revolver75(g,a.NATOG);save('m51Near')
    for key,c in [('vads',a.NATOG),('skysh',a.NATOG),('ak630','grey'),('goalk',a.SALT)]:
        a.loaderDoor(g,c);save(key+'Door')
    for key,c in [('ak630','grey'),('vads',a.NATOG)]:
        g.plate(rect(-11,-3,10,3),c,bev=.79)
        g.belt([(-14,-6),(-10,-1),(-6,0),(8,0)],10,6.3)
        save(key+'Link')
    g.plate(rect(-11,-2,10,2),'blue',bev=.85)
    for i in range(5):
        h=g.sub(-8+3.6*i,0,-math.pi/2)
        h.cyl(-2,5,1.55,mat='brass');h.cyl(5,8,1.37,.55,mat='steel')
        h.cyl(4,5,1.55,mat='yellow')
    save('skyshRack')
    # 弹鼓留在机座里，开盖露出无链供弹转子。
    g.disc(0,0,8.6,mat='blue');g.disc(0,0,6.8,mat='steel',bev=.61)
    for i in range(8):
        h=g.sub(0,0,i*math.pi/4)
        h.disc(5.1,0,1.74,mat='brass');h.disc(5.1,0,.86,mat='steel')
    g.disc(0,0,2.46,mat='blue');save('goalkDrive')
