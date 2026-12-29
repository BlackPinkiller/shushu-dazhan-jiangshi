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
