def extras(g,save):
    from arms import rect
    g.cyl(-15,2,4.1,3.8,mat='brass')
    g.cyl(-16,-14.7,4.55,mat='brass')
    g.cyl(2,10,3.7,3.45,mat='olive')
    g.cyl(10,16.5,3.45,.64,mat='olive')
    g.cyl(6,7.4,3.8,mat='yellow')
    g.cyl(15.3,17,.98,.55,mat='steel')
    save('cRound')
    g.plate(rect(-2.6,-5.2,2.6,5.2),'steel',bev=.9,round=.5)
    g.rod([(0,0),(-4,5)],1.05,'blue')
    g.ball(-4,5,1.6,mat='walnut')
    save('cLatch')
    import arms7 as a
    for n,c in [('k27',a.GREEN),('qf25',a.DUST),('sig33',a.FELDG),('mt12',a.GREEN)]:
        a.wedge7(g,c);save(n+'Block')
    for n,c in [('b10',a.GREEN),('spg9',a.RUSG)]:
        a.nozzle7(g,c);save(n+'Bell')
    for n,r,c in [('qf25',3.9,a.DUST),('sig33',4.85,a.FELDG)]:
        g.cyl(-15,7,r,r*.96,mat=c);g.cyl(6,15,r*.96,.61,mat='blue')
        g.cyl(-13,-11,r*1.03,mat='brass');g.cyl(3,5,r,mat='yellow')
        save(n+'Shell')
        g.cyl(-15,5,r,r*.91,mat='brass');g.cyl(-16,-14,r*1.12,mat='steel')
        g.cyl(3,6,r*.96,mat='canvas')
        save(n+'Charge')

# 按 rig-sheet.py 的离线流程解出旧图。与 Node 分步运行，不另起子进程。
if __name__=='__main__':
    import sys,json,re,zlib
    from pathlib import Path
    from PIL import Image, ImageDraw, ImageFont
    out=Path('rig-out')
    tmp=out/'stage_C'
    tmp.mkdir(exist_ok=True)
    font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',19)
    def preflight(text):
        missing=font.getmask(chr(0x10ffff))
        for ch in set(text)-{' ','\n'}:
            m=font.getmask(ch)
            assert m.getbbox() and (m.size!=missing.size or bytes(m)!=bytes(missing)),ch
    preflight('骨架旧格原大炮组射手装填手')
    if '--extract' in sys.argv:
        meta={}
        for name in ('units','u_hmg','u_gren','u_aa','u_aamg','u_ig','u_mort'):
            entries=json.loads(Path('art/'+name+'.json').read_text(encoding='utf8'))['f']
            for ext in ('','_w'):
                atlas=Image.open('art/'+name+ext+'.webp').convert('RGBA')
                for key,box in entries.items():
                    if '.' in key and not key.startswith('x.'):continue
                    x,y,w,h=box[:4]
                    meta[key]=box
                    (tmp/(key+ext)).write_bytes(atlas.crop((x,y,x+w,y+h)).tobytes())
        (tmp/'meta_C.json').write_text(json.dumps(meta))
    else:
        pages=json.loads((tmp/'rows_C.json').read_text(encoding='utf8'))
        for name,rows in pages.items():
            if len(sys.argv)>1 and name not in sys.argv[1:]:continue
            for row in rows:preflight(row['title'])
            W=max(len(r['labels'])*r['w']*3 for r in rows)
            H=sum(4*r['h']+78 for r in rows)
            sheet=Image.new('RGB',(W,H),'#202933')
            ink=ImageDraw.Draw(sheet)
            y=0
            for r in rows:
                w,h=r['w'],r['h']
                for i,label in enumerate(r['labels']):
                    x=i*3*w
                    shade='#ffda91' if i<r['left'] else '#b0dec9'
                    for z in (3,1):
                        v=y if z==3 else y+h*3+39
                        dx=x if z==3 else x+w
                        im=Image.frombytes('RGBA',(z*w,z*h),zlib.decompress((tmp/(r['key']+'_'+str(i)+'_'+str(z))).read_bytes()))
                        sheet.paste(im,(dx,v+34))
                        if z==3:ink.text((x+10,v+2),label,font=font,fill=shade)
                        else:ink.text((dx+3,v+2),'原大',font=font,fill=shade)
                    ink.line((x,y+33,x,y+4*h+72),fill='#293641',width=2)
                x=3*w*r['left']
                ink.line((x,y,x,y+4*h+73),fill='#f0bf73',width=4)
                ink.text((x+180,y+2),r['title'],font=font,fill='#e7edf5')
                y+=h*4+78
            sheet.save(out/(name+'.png'),compress_level=4)
            print(name,sheet.size,flush=True)

