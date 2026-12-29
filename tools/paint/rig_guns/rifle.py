import arms

# 只认原画笔的起笔点。擦痕、冲压筋和侧匣端盖也跟匣走。
MAG = {
    'g43': [(7, 1.8)], 'm2c': [(7, 1.8)], 'm14': [(6.8, 2.2)],
    'stg44': [(7.6, .8)], 'qbz95': [(-15.4, 3.6)], 'fal': [(8.4, .8)],
    'akm': [(7, 1)], 'hk416': [(7, 1.4)], 'an94': [(6.6, 1)],
    'fg42': [(8.4, -3.4), (9.4, -2.4)],
}

# 原画有些只给了拉柄槽，侧视时用槽内可见的那段枪机。
HANDLE = {
    'leef': [('rod', (-1.2, -4.4)), ('ball', (-2.6, 1.2))],
    'g43': [('cyl', 5.8)], 'm14': [('rod', (14.6, -3.6)), ('plate', (16, -2.2))],
    'm2c': [('plate', (10.6, -3.6)), ('rod', (11.4, -2.6))],
    'stg44': [], 'fal': [('cyl', 6.4)],
    'akm': [('rod', (10, -3.2))], 'hk416': [('cyl', 6.4)],
    'fg42': [], 'an94': [('rod', (8, -3.6))],
    'qbz95': [],
}

def stroke(method, a):
    if method in ('plate', 'slot', 'rod', 'line'):
        return method, tuple(a[0][0])
    if method == 'ball':
        return method, tuple(a[:2])
    if method == 'cyl':
        return method, a[0]

def split(key,method,a,kw):
    if key in MAG:
        if method == 'plate' and tuple(a[0][0]) in MAG[key]:
            return key + '_mag'
        if method == 'line' and a[0][0][1] > 0:
            return key + '_mag'
    if key in HANDLE and stroke(method, a) in HANDLE[key]:
        return key + '_handle'
    if key == 'leef' and method == 'cyl' and a[0] == -2.4:
        return 'leef_bolt'
    if key=='m4a1':
        if method=='plate' and tuple(a[0][0])==(7.2,1.2):return 'mag'
        if method=='line' and a[0][0][1]>=6:return 'mag'
    if key=='gew98':
        if method=='rod' and tuple(a[0][0])==(4.6,-4):return 'skip'
        if method=='ball' and a[0]==3.2:return 'skip'

def extras(g,save):
    for name in ('block','empty'):
        g.plate(arms.rect(-5,-1,5,1),'steel',bev=.5)
        g.plate(arms.rect(-5,-1,5,6),'blue',bev=.6)
        if name=='empty':g.slot(arms.rect(-3.7,.3,3.7,4.7))
        else:
            for i in range(4):g.cyl(-3.8,3.8,.46,mat='brass',y=.6+i*1.35)
        save(name)
    # 枪机头和根部套筒压住钢杆，球心到轴心八单位。
    g.rod([(0,-.6),(0,8)],[1.04,.86],'steel')
    g.rod([(.36,0),(.36,7.5)],.24,'steel')
    g.ball(0,0,1.38,mat='blue')
    g.ball(0,8,1.92,mat='steel')
    g.glow(.56,7.25,.54,(.95,.95,1))
    save('knob')
    from rig_guns import ammunition
    ammunition(g,save,["rail5","round","chamber","catch"])
    # 两枚空夹会同时出现在落地预览中，使用独立的网格键。
    ammunition(g,lambda _: save('leef_rail'),['rail5'])
    closed_layers(g, save, HANDLE)
    for key, x, y in [('stg44', 8, -5), ('fg42', 16.1, -4), ('qbz95', 6.8, -5.4)]:
        charging_tab(g, save, key, x, y)


def charging_tab(g, save, key, x, y):
    # 原笔只画了固定槽。手翻过来拉柄时才露出端头，绝不把抛壳口一起拉走。
    g.cyl(x - 1.25, x + 1.3, .63, y=y, mat='steel')
    g.disc(x, y, .86, mat='blue', bev=.3)
    save(key + '_handle')


def closed_layers(g, save, keys):
    """扣合时用未分层的原笔，保留背带压匣、底色投影和抗锯齿的原顺序。"""
    import combat
    # extras 的默认画布只到 x=48。沿用 Split 的采样原点，留足长枪管。
    c = g.cv
    c.__init__((-42, -42, 120, 45), c.S, 2, c.C)
    for key in keys:
        combat.part(combat.T[key][0])(g)
        save(key + '_closed')
