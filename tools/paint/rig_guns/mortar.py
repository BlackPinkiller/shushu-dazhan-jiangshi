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
    for i in range(4):
        h=g.sub(0,(i-1.5)*6.2)
        h.cyl(-12,-6,1.65,mat='steel')
        h.cyl(-6,5,2.93,mat='olive',seed=i)
        h.cyl(5,11,2.9,.65,mat='olive')
        h.cyl(2,3,3,mat='yellow')
        h.plate(rect(-13,-2.6,-10,2.6),'field',bev=.5)
    g.plate(rect(-9,-13,-7,13),'blue',bev=.5)
    save('cRack')
