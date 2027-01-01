"""沿用旧罐的材质和带箍。软管横向出图，骨架沿等长中心线蒙皮。"""
import arms
import arms2
import arms3, arms6


def split(key, method, a, kw):
    return None


def extras(g, save):
    for key, painter in [('wex', arms6.wex_pack), ('roks3', arms6.roks_pack), ('m2f', arms.pack2), ('type41', arms3.pack41), ('lpo', arms2.pack_lpo)]:
        painter(g)
        save(key + 'Tank')
    arms.tank1(g.sub(-11, 21, 0, .83))
    save('grofTank')
    arms3.tank_livens(g.sub(0, 10))
    save('livensTank')
    g.rod([(0, 0), (40, 0)], 1.65, 'rubber')
    g.line([(0, -.7), (40, -.7)], (.35, .32, .29), .42, .6)
    save('dHose')
    g.cyl(-2.6, 2.6, 2.25, mat='brass')
    g.cyl(-1, 1, 2.55, mat='steel')
    g.rod([(0, -1.8), (0, -5)], .9, 'steel')
    g.cyl(-3.2, 3.2, .95, y=-5, mat='red')
    save('fuelValve')
    g.rod([(0, -5), (-6, 20), (-12, 39)], [2., 1.8, 1.7], 'steel')
    g.rod([(0, -5), (8, 20), (16, 39)], [2., 1.8, 1.7], 'steel')
    for x in (-12, 16):
        g.plate(arms.rect(x - 6, 37.4, x + 6, 40), 'steel', bev=.8, round=.8, rust=.2)
    g.disc(0, -5, 3.1, mat='steel')
    save('livensRest')
    g.ball(0, 0, 1.25, 1.65, mat='brass')
    g.glow(0, -.6, .8, (1, .64, .16))
    save('dDrop')
    g.plate([(0, -1), (9, -3), (20, -2.6), (17, -5), (39, -1), (30, 1), (43, 4),
             (21, 3), (24, 5), (10, 2.4), (0, 1)], 'red', bev=.75)
    g.plate([(0, -.8), (13, -2.3), (11, -.6), (30, -.4), (19, 1.7), (7, 1.6)], 'yellow', bev=.4)
    for x in (4, 9, 14, 20, 26):
        g.glow(x, 0, 2.6 + x / 10, (1, .61 if x > 14 else .85, .17))
    save('dJet')
