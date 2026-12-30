"""首次从旧图集取景物。以后 python tools/paint/gear.py --add 编号r 新图.png 锚点X 锚点Y
锚点按原图像素计，可多次 --add。原有格子和四周留白都不搬动。"""
from pathlib import Path
from io import BytesIO
import argparse, json
from PIL import Image

ART = Path(__file__).resolve().parents[2] / 'art'
MOUSE = ('x.', 'dd.', 'ny.', 'y.')
PAD = 8

def read(p):
    return json.loads(p.read_text('utf8'))

def initial(src):
    for p in [src/'rats.json', src/'units.json', src/'camp.json', *sorted(src.glob('u_*.json'))]:
        j = read(p)
        with Image.open(p.with_suffix('.webp')) as page:
            for name, (x,y,w,h,ox,oy) in j['f'].items():
                if name.startswith(MOUSE): continue
                # 连同原来的边沿一起取，保留半图和前几级 mip 的采样相位。
                im = page.crop((x-PAD,y-PAD,x+w+PAD,y+h+PAD)).convert('RGBA')
                yield name, im, ox, oy, x%8, y%8, j['q']

def build(dst, add, src=None):
    info, art = dst/'gear.json', dst/'gear.webp'
    old = None
    if src or not info.exists():
        items = list(initial(src or dst))
        j = dict(w=2048, h=0, q=items[0][-1], f={})
    else:
        j, items = read(info), []
        old = Image.open(art).convert('RGBA')
    for name,path,ox,oy in add:
        im = Image.open(path).convert('RGBA')
        items.append((name, im.crop((-PAD,-PAD,im.width+PAD,im.height+PAD)), float(ox), float(oy), 0,0,j['q']))
    W, F = j['w'], j['f']
    # 从最上面能容下的空档开始找，追加时优先用既有空位。
    align = lambda a: (a+7)//8*8
    skyline = [0]*(W//8)
    def occupy(x,y,w,h):
        for i in range((x-PAD)//8,align(x+w+PAD)//8):
            skyline[i] = max(skyline[i],align(y+h+PAD))
    for x,y,w,h,*_ in F.values(): occupy(x,y,w,h)
    placed = {}
    for name,im,ox,oy,dx,dy,q in sorted(items,key=lambda a:-a[1].height):
        if name in F or name.startswith(MOUSE) or j['q']!=q: raise ValueError(name)
        n = align(im.width+dx)//8
        y,i = min((max(skyline[i:i+n]),i) for i in range(len(skyline)-n+1))
        x,y = 8*i+PAD+dx,y+PAD+dy
        w,h = im.width-PAD*2,im.height-PAD*2
        occupy(x,y,w,h)
        F[name] = [x,y,w,h,ox,oy]
        placed[name] = im
    j['h'] = max(j['h'],max(skyline))
    if j['h']>4096: raise ValueError('图集太高')
    page = Image.new('RGBA',(W,j['h']))
    if old: page.paste(old)
    for name,im in placed.items():
        x,y = F[name][:2]
        page.paste(im,(x-PAD,y-PAD))
    stream = BytesIO()
    page.save(stream,'WEBP',lossless=True,exact=True,method=6)
    decoded = Image.open(stream).convert('RGBA')
    for key,(x,y,w,h,*_) in F.items():
        box = (x-PAD,y-PAD,x+w+PAD,y+h+PAD)
        ref = placed[key] if key in placed else old.crop(box)
        if decoded.crop(box).tobytes()!=ref.tobytes(): raise ValueError(key)
    art.write_bytes(stream.getvalue())
    info.write_text(json.dumps(j,separators=(',',':'))+'\n','utf8',newline='\n')
    print(len(F),page.size,art.stat().st_size,info.stat().st_size)

if __name__=='__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--add',action='append',nargs=4,default=[])
    p.add_argument('--source',type=Path,help='从旧图集重新生成')
    args = p.parse_args()
    build(ART,args.add,args.source)
