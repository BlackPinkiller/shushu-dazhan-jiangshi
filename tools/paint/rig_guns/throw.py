"""原手榴弹的盖、环以及枪口外的尾翼和弹体。"""



def split(key, method, a, kw):
    if key=='m67' and method=='sub':
        return {(10.3,4.6):'m67Pin',(9.8,-1.7):'m67Spoon'}.get(a)
    if key == 'stick' and method == 'cyl' and a[0] == -10:
        return 'stickCap'
    if key == 'mills' and method == 'rod' and (len(a[0]) > 5 or len(a[0]) == 2):
        return 'millsPin'
    if key == 'rg':
        if method == 'cyl' and a[0] >= 52 or method == 'plate' and a[0][0][0] == 58:
            return 'rgRound'
        if method == 'cyl' and a[0] == 8.4 or method == 'rod' and a[0][0][0] == 14.8:
            return 'rgBolt'


def extras(g, save):
    from arms import rect
    g.rod([(0, 0), (12, 0)], .46, 'canvas')
    g.ball(12, 0, 1.3, 1.3, mat='birch')
    save('stickCord')
    g.cyl(-4.2, 3.4, 1.05, mat='brass')
    g.cyl(3, 4.4, 1.02, .7, mat='red')
    g.plate(rect(-4.5, -1.2, -3.9, 1.2), 'steel', bev=.16)
    save('rgBlank')
    g.cyl(-6.4,-2,1.74,3,mat='olive'); g.cyl(-2,5.7,3,mat='olive',seed=69)
    g.cyl(4.1,5.3,3.16,mat='brass'); g.cyl(-7.6,-6.2,1.34,mat='steel')
    save('t89gdRound')


# 下面仅在单独运行此文件时使用。按行合成，避免同时把所有大图解码到内存。
def sheets():
    from pathlib import Path
    from PIL import Image, ImageFont, ImageDraw
    import json, zlib, struct, sys
    out = Path('rig-out')
    data = json.loads(Path('art/rig/rig.json').read_text(encoding='utf8'))
    guns = {k:v for k,v in data['guns'].items() if v['group'] in ('throw', 'flame', 'tube')}
    legacy = out / 'D_legacy.bin'
    font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 20)
    def preflight(words):
        missing = bytes(font.getmask(chr(0x10ffff)))
        for c in set(words) - {' ', '\n'}:
            mask = font.getmask(c)
            if not mask.getbbox() or bytes(mask) == missing:
                raise ValueError('缺字 ' + c)
    preflight('中文 English 123，。→ 木柄手榴弹 指挥官')
    if sys.argv[1] == '--prepare':
        with legacy.open('wb') as stream:
            for name in ('units', 'u_fire', 'u_gren', 'u_me'):
                boxes = json.loads(Path('art/' + name + '.json').read_text(encoding='utf8'))['f']
                for ext in ('', '_w'):
                    with Image.open('art/' + name + ext + '.webp') as src:
                        for key, (x, y, w, h, *_) in boxes.items():
                            if key[:2] not in ('x.', 'y.') or key[2:-2] not in guns:
                                continue
                            if key[-2] not in 'arx' or not key[-1].isdigit():
                                continue
                            stream.write((key + ext + ' ' + str(w*h*4) + '\n').encode())
                            stream.write(src.crop((x,y,x+w,y+h)).convert('RGBA').tobytes())
        return
    if sys.argv[1] != '--join':
        raise ValueError('使用 --prepare 或 --join')
    def integer(n):
        return struct.pack('>I', n)
    def chunk(f, kind, a):
        f.write(integer(len(a)) + kind + a + integer(zlib.crc32(kind+a)))
    for gun in sys.argv[2:] or guns:
        assert gun in guns
        file = out / ('D_' + gun + '.rows')
        with file.open('rb') as f:
            spec = json.loads(f.readline())
            w,h,rows,cols = (spec[k] for k in ('w','h','rows','cols'))
            width = w*3*cols
            height = 4*h+62
            preflight(''.join(x for row in rows for x in row))
            dest = out / ('D_' + gun + '.png')
            with dest.open('wb') as png:
                png.write(b'\x89PNG\r\n\x1a\n')
                chunk(png,b'IHDR',struct.pack('>IIBBBBB',width,height*len(rows),8,2,0,0,0))
                z = zlib.compressobj(3)
                for labels in rows:
                    row = Image.new('RGB',(width,height),'#232c35')
                    draw = ImageDraw.Draw(row)
                    old = len(labels)-12
                    for scale,top in ((3,32),(1,3*h+61)):
                        for i, label in enumerate(labels):
                            nbytes = int.from_bytes(f.read(4),'big')
                            cell = Image.frombytes('RGBA',(w*scale,h*scale),zlib.decompress(f.read(nbytes)))
                            x = i*w*3+(3-scale)*w//2
                            row.paste(cell,(x,top))
                            if scale == 3:
                                color = '#ecc68b' if i < old else '#d2e7e2'
                                draw.text((x+11,3),label,font=font,fill=color)
                            else:
                                draw.text((x,top-28),'原大',font=font,fill='#b5c0c9')
                    draw.line((old*w*3-1,0,old*w*3-1,height-1),'#d3b078',3)
                    pixels = memoryview(row.tobytes())
                    for y in range(height):
                        part = z.compress(b'\0'+pixels[3*y*width:3*(y+1)*width])
                        if part: chunk(png,b'IDAT',part)
                chunk(png,b'IDAT',z.flush())
                chunk(png,b'IEND',b'')
                assert not f.read(1)
        file.unlink()
        print(dest,width,height*len(rows),flush=True)
    legacy.unlink(missing_ok=True)


if __name__ == '__main__':
    sheets()
