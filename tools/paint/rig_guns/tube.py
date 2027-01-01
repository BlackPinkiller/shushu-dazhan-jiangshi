"""肩射筒的固定件沿用原笔画。弹头、活动尾盖和送入尾口的装填件分开。"""
from arms import rect


def split(key, method, a, kw):
    if method != 'cyl':
        return
    if key == 'rpg7' and a[0] >= 24:
        return 'rpg7Head'
    if key == 'pzf100' and a[0] >= 29:
        return 'pzfHead'
    if key == 'carlg' and a[0] < -26:
        return 'carlgCap'


def extras(g, save):
    for name,L,r,mat in [('rpg29',43,4.09,'olive'),('pf98',41,4.97,'field'),('bazooka',30,2.28,'olive'),('m20sb',36,3.41,'field'),('smaw',37,3.94,'olive')]:
        g.cyl(0,L*.55,r*.53,mat='steel')
        g.cyl(L*.43,L*.61,r*.54,r,mat=mat)
        g.cyl(L*.6,L*.86,r,mat=mat,wear=1.26,seed=L)
        g.cyl(L*.86,L,r,.49,mat=mat)
        g.cyl(L*.65,L*.65+1.21,r+.12,mat='yellow')
        g.cyl(.3,4.1,r*.83,mat='blue'); g.cyl(0,.68,r*.97,mat='brass')
        g.plate([(1,-r),(8,-r*.53),(8,r*.53),(1,r)],mat,bev=.43)
        save(name+'Round')
    # 同 rounds84 的配色，原点在弹底。
    g.cyl(0, 20, 4.2, mat=((.60, .60, .56), .4, 12, (.4, .4, .38), .4, 0))
    g.cyl(20, 30, 4., mat='olive', seed=4)
    g.cyl(30, 38, 4., .9, mat='olive')
    g.cyl(22, 23.6, 4.2, mat='yellow', wear=.5, under=.1)
    g.cyl(-.4, 1, 4.35, mat='brass')
    save('carlgRound')
    # 从侧上方能看见两排弹和四个底圈。
    for i, (x, y) in enumerate(((3, -5), (3, 3), (0, -3), (0, 5))):
        h = g.sub(x, y, tone=.72 if i < 2 else 1)
        h.cyl(0, 17, 3.1, mat='grey', seed=i)
        h.cyl(17, 24, 3, .9, mat='red', wear=.6)
        h.cyl(0, 3, 3.35, mat='olive')
    g.plate(rect(-2, -8.7, 6, 8.8), 'olive', bev=.7, round=.7)
    for x in (0, 4):
        for y in (-4, 4):
            g.disc(x, y, 1.9, 3.35, mat='steel')
            g.disc(x, y, 1.35, 2.6, mat='dark')
            g.disc(x, y, .58, .9, mat='brass')
    save('m202Clip')
    g.plate([(-32, -3), (-17, -1), (-23, -6), (-6, -3.4), (0, -2), (0, 2),
             (-12, 5), (-9, 2), (-28, 5), (-18, 1)], 'red', bev=.35)
    g.plate([(-19, -.5), (-7, -2), (0, -1.4), (0, 1.4), (-12, 2)], 'yellow', bev=.35)
    g.glow(-3, 0, 3, (1, .58, .11))
    save('dExhaust')
