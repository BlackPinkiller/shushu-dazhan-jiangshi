"""解码场景图集，给 rig-crew.mjs 的离线光栅器和遮挡检查共用。"""
import sys,json,base64,zlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

def sprites(names):
    ans={}
    for sheet in {'units','rats',*json.loads(Path('art/sheets.json').read_text()).values()}:
        meta=json.loads(Path('art/'+sheet+'.json').read_text(encoding='utf8'))
        keys=names & meta['f'].keys()
        if not keys: continue
        im=Image.open('art/'+sheet+'.webp').convert('RGBA')
        for key in keys:
            f=meta['f'][key]
            x,y,w,h=f[:4]
            data=im.crop((x,y,x+w,y+h)).tobytes()
            ans[key]=[f,base64.b64encode(zlib.compress(data,2)).decode()]
    print(json.dumps(ans))

def sheet(a):
    font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc' if sys.platform=='win32' else 'DejaVuSans.ttf',16)
    W,H=a['w'],a['h']
    cols=a['cols']
    rows=(len(a['frames'])+cols-1)//cols
    im=Image.new('RGB',((W+3)*cols,(H+30)*rows),'#192129')
    draw=ImageDraw.Draw(im)
    for i,(title,raw) in enumerate(a['frames']):
        assert all(font.getmask(c).getbbox() for c in title if c!=' ')
        x=i%cols*(W+3); y=i//cols*(H+30)
        tile=Image.frombytes('RGBA',(W,H),zlib.decompress(base64.b64decode(raw)))
        im.paste(tile,(x,y+27))
        draw.text((x+10,y+2),title,font=font,fill='#f8e0b9')
    im.save('rig-out/'+a['name']+'.png')

if __name__=='__main__':
    if sys.argv[1]=='sprites': sprites(set(sys.argv[2:]))
    else: sheet(json.loads(sys.stdin.buffer.read()))
