"""从现有 WebP 按原画像素裁出活动零件。坐标仍然以父关节为原点，向上为正。"""
import json, math, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ART = Path(__file__).resolve().parents[2] / 'art'
src, pieces, pages = {}, [], {}
for name in ('boss', 'boss2', 'elite'):
    sheet = Image.open(ART / (name+'.webp')).convert('RGBA')
    pages[name] = sheet
    data = json.loads((ART / (name+'.json')).read_text())
    if name == 'elite':
        data = {'giant.'+n: b for n,b in data['big'].items()}
    for key,b in data.items():
        x,y = b['x'],b['y']
        src[key] = sheet.crop((x,y,x+b['pw'],y+b['ph'])), b

def cut(key, part, poly=None, pivot=None, mask=None, joint=None, scale=1):
    im,b = src[key]
    k = im.width / b['w']
    if pivot is None:
        pivot = (im.width/2-b['c'][0]*k, im.height/2+b['c'][1]*k)
    if poly:
        mask = Image.new('L', im.size)
        ImageDraw.Draw(mask).polygon(poly,255)
    im = im.copy()
    if mask is not None:
        im.putalpha(ImageChops.multiply(im.getchannel('A'),mask.filter(ImageFilter.GaussianBlur(.85))))
    x,y,x2,y2 = im.getbbox()
    cx,cy = ((x+x2)/2-pivot[0])/k,(pivot[1]-(y+y2)/2)/k
    m = dict(c=[round(cx,3),round(cy,3)], w=round((x2-x)/k,3), h=round((y2-y)/k,3))
    if joint is not None:
        m['j'] = joint
    im = im.crop((x,y,x2,y2))
    if not key.startswith('king.'):
        scale *= .76
    if scale != 1:
        im = im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
    pieces.append((key.split('.')[0]+'.'+part,im,m))

# 脚踝重叠一段。两侧留弧形，胫骨旋转时直切边不会露在鞋口外面。
for who in ('butch','wail','giant','iron','brood','digm','hurl','lord'):
    for i in '01':
        key = who+'.sh'+i
        im,b = src[key]
        k = im.width/b['w']
        px,py = im.width/2-b['c'][0]*k, im.height/2+b['c'][1]*k
        x,y = b['j']
        shoe = who in ('butch','wail')
        if not shoe:
            x -= 2 if i=='0' else 6
            y += 5
        else:
            y += 4
            x -= 1
        cx,cy = px+x*k,py-y*k
        v,u = np.indices((im.height,im.width))
        dx,dy = (u-cx)/k,(v-cy)/k
        if shoe:
            rim = (117 if who=='butch' else 127) - (3 if i=='1' else 0)
            foot = (v >= rim+np.maximum(0,abs(dx)-11)*.85) | ((dx**2+(dy+6)**2)<11.7**2)
            shin = (v < rim-14) | ((dx**2+(dy+11)**2)<14.3**2)
            floor = (214 if who=='butch' else 196) - (3 if i=='1' else 0)
            sc = 1
        else:
            # 脚趾和交错的碎肢全部沿用原图外沿。
            foot = dy > -12+dx*dx*.012
            shin = dy < 6-dx*dx*.022
            floor = cy+17.5*k
            sc = .52
        for name,sel in (('shin',shin),('foot',foot)):
            cut(key,name+i,mask=Image.fromarray((sel*255).astype('uint8')),
                pivot=(px,py) if name=='shin' else (cx,cy),
                joint=[x,y] if name=='shin' else [0,round((cy-floor)/k,3)],scale=sc)
            if name=='foot' and not shoe:
                # 脚底一直留到原图的透明边。缩短踝下垂落的部分，保留零碎手脚的天然外沿。
                _,p,m=pieces[-1]
                ratio=19/(m['h']/2-m['c'][1])
                m['h']=round(m['h']*ratio,3)
                m['c'][1]=round(m['c'][1]*ratio,3)
                m['j'][1]=-19

cut('butch.fa0','arm',[(110,287),(137,283),(155,277),(180,273),(195,267),(360,210),(360,351),(185,333),(150,344),(102,350)])
# 手心遮掉的刀柄取同一把刀露在拳头下方的一截，重叠铺回去。
arm,meta=src['butch.fa0']
blade=arm.copy()
blade.paste((0,0,0,0),(190,0,360,389))
blade.paste((0,0,0,0),(105,272,360,389))
grip=arm.crop((153,339,197,387))
for x,y in [(135,264),(144,300),(153,339)]:
    blade.paste(grip,(x,y),grip)
src['butch.weapon']=blade,meta
cut('butch.weapon','blade',pivot=(156,308))
cut('butch.weapon','grip',[(130,262),(160,259),(194,389),(145,389)],(156,308))
cut('butch.fa1','rear',[(0,0),(240,0),(240,160),(69,166),(49,153),(0,152)])
cut('butch.fa1','hook',[(0,165),(54,164),(55,133),(67,133),(69,235),(0,235)],(60,141))
cut('wail.fa1','rear',[(0,0),(230,0),(230,165),(65,139),(54,146),(26,190),(0,190)])
cut('wail.fa1','lamp',[(55,135),(63,135),(63,170),(100,180),(100,266),(25,266),(28,190),(55,172)],(59,138))
cut('wail.body','gown',[(0,180),(300,179),(300,530),(0,530)],(148,199))
cut('wail.body','chest',[(0,0),(300,0),(300,210),(0,210)])
cut('lord.fa0','arm',[(0,275),(36,270),(42,322),(67,327),(68,225),(300,172),(300,460),(74,448),(70,388),(47,393),(39,440),(0,460)])
cut('lord.fa0','flag',[(0,0),(200,0),(184,189),(57,203),(61,333),(46,333),(39,207),(0,207)],(55,352))
cut('lord.fa0','staff',[(49,374),(68,374),(79,600),(60,600)],(55,352))
cut('iron.body','plate',[(30,110),(155,104),(170,165),(160,251),(37,258),(20,177)],(94,116))
cut('iron.body','disc',[(75,308),(87,273),(112,260),(160,259),(191,278),(202,319),(185,352),(143,374),(98,359)],(141,267))
for n in ('iron','hurl'):
    p = [(56,256),(147,272),(196,271),(252,248),(252,259),(195,284),(146,285),(56,267)] if n=='iron' else [(38,202),(101,220),(192,218),(257,199),(260,214),(180,232),(95,232),(38,212)]
    cut(n+'.body','chain',p,(150,268 if n=='iron' else 218))
# 同一块囊分为有重叠的两瓣，活着时贴合。
sac = Image.new('L',src['brood.body'][0].size)
d = ImageDraw.Draw(sac)
d.ellipse((-2,177,249,453),255)
for side in range(2):
    v,u = np.indices((sac.height,sac.width))
    line = 125+10*np.sin(v*.062)+5*np.sin(v*.18)
    cut('brood.body','sac'+str(side),pivot=(126,318),mask=Image.fromarray(np.where((u-line)*(1-2*side)<5,np.asarray(sac),0).astype('uint8')))
cut('brood.body','egg',[(183,134),(219,118),(249,156),(236,188),(211,200),(179,179)],(212,156))
# 原图 k0 的肩、肘、腕和各根外侧飞羽。远翅复用同源切片。
key = 'king.k0'
cut(key,'breast',[(98,371),(116,353),(144,363),(174,382),(234,386),(304,397),(361,388),(361,479),(207,466),(205,454),(135,455),(85,433)],(192,418))
cut(key,'neck',[(0,330),(92,350),(101,363),(110,344),(114,362),(130,346),(139,342),(131,357),(147,363),(149,405),(103,432),(0,439)],(127,389))
cut(key,'claws',[(128,447),(207,452),(220,544),(118,544)],(166,450))
cut(key,'belt',[(139,391),(150,392),(161,425),(184,449),(220,441),(241,426),(246,383),(259,383),(251,439),(200,460),(156,450),(144,424)],(197,402))
cut(key,'upper',[(132,383),(185,320),(168,292),(196,262),(365,235),(362,351),(300,382),(227,382),(183,399),(156,402),(137,394)],(164,388),joint=[14.52,28.39])
cut(key,'fore',[(119,207),(134,181),(168,161),(199,193),(243,250),(231,296),(207,323),(166,274)],(209,300),joint=[-21.61,28.71])
# 逐根顺着羽轴裁。每片留一段羽根，动作时被前臂盖住。
tips = [(191,0),(221,37),(244,75),(270,104),(300,127),(347,187),(353,225)]
for i,(x,y) in enumerate(tips):
    u = i/6
    a,b = 141+67*u,211+88*u
    dx,dy = x-a,y-b
    h = np.hypot(dx,dy)
    def pt(t,w): return round(a+t*dx-w*dy/h),round(b+t*dy+w*dx/h)
    poly=[pt(t,w) for t,w in [(-.08,-12),(.22,-16),(.72,-14),(.91,-8),(1.02,0),(.94,8),(.74,14),(.25,17),(-.06,12)]]
    cut(key,'feather'+str(i),poly,(a,b))

W=1536
j={}
x=y=row=0
out=Image.new('RGBA',(W,2600))
def pack(key,im,m):
    global x,y,row
    if x+im.width+8>W: x=0; y+=row+8; row=0
    out.paste(im,(x+4,y+4))
    j[key]=dict(m,x=x+4,y=y+4,pw=im.width,ph=im.height)
    x+=im.width+8
    row=max(row,im.height)
for piece in sorted(pieces,key=lambda p:-p[1].height):
    pack(*piece)
pages['brute']=out
# 凸包的支撑函数。运行时按角度查贴地高度，不必读取像素或依赖浏览器。
def support(p,b):
    v,u=np.nonzero(np.asarray(p.getchannel('A'))>115)
    x=(u+.5-p.width/2)*b['w']/p.width
    y=(v+.5-p.height/2)*b['h']/p.height
    return [int(round((y*np.cos(a)-x*np.sin(a)).max()*10)) for a in np.arange(64)*np.pi/32]
ground={key:support(p,b) for key,(p,b) in src.items() if not key.startswith('king.') and key!='giant.ball'}
ground.update({key:support(p,b) for key,p,b in pieces})
# 先按实际层次在透明底上画完整具尸体。九只地面 Boss 共用现有图集，
# 铁甲剥落后使用另一张。游戏、阴影与离线回放都只需一次透明混合。
script=ART.parent/'tools/boss-look/rest.mjs'
raw=subprocess.run(['node',str(script),str(ART.parent)],check=True,capture_output=True,
                   input=json.dumps(dict(parts=j,ground=ground)).encode())
def composite(frame):
    z=3
    canvas=Image.new('RGBA',(960*z,450*z))
    pose={}
    for tag,(name,x,y,pw,ph),X,Y,w,h,a,al in frame:
        pose[tag]=[X,Y,w,h,a,al]
        if al<=0: continue
        patch=pages[name].crop((x,y,x+pw,y+ph)).resize((round(w*z),round(h*z)),Image.Resampling.LANCZOS)
        patch=patch.rotate(math.degrees(a),expand=True,resample=Image.Resampling.BICUBIC)
        if al<1: patch.putalpha(patch.getchannel('A').point(lambda v:round(v*al)))
        canvas.alpha_composite(patch,(round((480+X)*z-patch.width/2),round((350-Y)*z-patch.height/2)))
    l,t,r,b=canvas.getbbox()
    assert l and t and r<canvas.width and b<canvas.height
    w,h=(r-l)/z,(b-t)/z
    c=[(l+r)/(2*z)-480,350-(t+b)/(2*z)]
    image=canvas.crop((l,t,r,b)).resize((round(w*.86),round(h*.86)),Image.Resampling.LANCZOS)
    return image,dict(w=w,h=h,c=c,pose=pose)
for key,frame in json.loads(raw.stdout).items():
    pack(key,*composite(frame))
assert y+row+8<=out.height
im=out.crop((0,0,W,y+row+8))
im.save(ART/'brute.webp',quality=69,alpha_quality=57,method=5)
(ART/'brute.json').write_bytes(json.dumps(dict(parts=j,ground=ground),separators=(',',':')).encode())
print(im.size,(ART/'brute.webp').stat().st_size)
