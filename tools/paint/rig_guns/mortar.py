def extras(g,save):
    import numpy as np
    import bigrat as b
    from arms import rect
    # 与原迫击炮弹同一支笔。图层原点是弹心，弹尖在 +17.6，尾翼在 -19。
    old=b.PROP.copy()
    try:
        b.PROP.update(k=1,a=0)
        p=np.array([-1.5,5.5/1.32])
        b.shell(g.cv,p,p)
        save('cBomb')
    finally:
        b.PROP.clear()
        b.PROP.update(old)
    # 保持弹尖与尾翼位置，沿用同一对掌心和炮口遮罩。
    for key,c,r,band in [('m2_60','olive',4.1,'yellow'),('b14','field',4.4,'steel'),('rt120','olive',4.8,'brass'),('cardom','field',4.7,'yellow')]:
        g.cyl(-18,-5,1.44,mat='steel')
        for d in (-1,1):
            g.plate([(-19,0),(-19,d*3.9),(-16,d*3.9),(-12,d*1.4),(-12,0)],c,bev=.55)
        for x in (-12,-10,-8):g.cyl(x,x+.84,1.79,mat='brass')
        g.cyl(-8,-1,1.7,r,mat=c);g.cyl(-1,6,r,mat=c)
        g.cyl(6,14,r,1.68,mat=c);g.cyl(13.7,17.6,1.87,.74,mat='steel')
        g.cyl(5,6.4,r+.12,mat=band)
        for x in (0,1.4,2.8):g.cyl(x,x+.67,r+.27,mat='brass' if key=='rt120' else c)
        save(key+'Bomb')
    for i in range(4):
        h=g.sub(0,(i-1.5)*6.2)
        h.cyl(-12,-6,1.65,mat='steel')
        h.cyl(-6,5,2.93,mat='olive',seed=i)
        h.cyl(5,11,2.9,.65,mat='olive')
        h.cyl(2,3,3,mat='yellow')
        h.plate(rect(-13,-2.6,-10,2.6),'field',bev=.5)
    g.plate(rect(-9,-13,-7,13),'blue',bev=.5)
    save('cRack')
