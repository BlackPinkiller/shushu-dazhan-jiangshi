"""拼兵种设计稿：python unitboard.py 单格图夹 鸟图夹 场景图夹 出图夹"""
import sys
from PIL import Image, ImageDraw, ImageFont
from units import LINES, BOX
U, B, D, O = sys.argv[1:5]; F = lambda s, b=1: ImageFont.truetype('C:/Windows/Fonts/' + ('msyhbd.ttc' if b else 'msyh.ttc'), s); INK, PAPER, RED = (43, 37, 33), (236, 226, 203), (168, 57, 42); BG = (112, 117, 126)
ROLE = dict(rifle=('前排', ['便宜，打得准，一枪一只', '清零散的']), lmg=('前排', ['扫一片，打中的会踉跄、', '走慢']), hmg=('前排 · 点点守着', ['一条线打穿一串', '打久了要停下来凉一凉']), gren=('前排', ['往墙根扔', '把堆起来的炸散']), fire=('前排', ['烧墙根', '把尸堆烧塌']), snipe=('瞭望塔顶上', ['一枪放倒一个大块头', '打得最远']), mortar=('后排 · 奶油守着', ['炸远处成团的']), aa=('后排', ['打天上飞的', '天上没有就放平了轰地面']))
def text(d, xy, s, f, c, a='la'): d.text(xy, s, font=f, fill=c, anchor=a)
def table():
    W, L, CW, TOP, K = 2400, 432, 656, 96, 2.3; n = len(LINES); HS = [{'snipe': 330, 'aa': 440, 'mortar': 410}.get(k, 396) for k in LINES]; im = Image.new('RGB', (W, TOP + sum(HS) + 520), BG); d = ImageDraw.Draw(im); d.rectangle((0, 0, W, TOP), fill=INK)
    for i, t in enumerate(('一战', '二战', '现代')): text(d, (L + CW * i + CW // 2, TOP // 2), t, F(44), PAPER, 'mm')
    text(d, (36, TOP // 2), '空格：以后插新型号', F(28, 0), (217, 204, 175), 'lm')
    for r, (k, (nm, who, f, ws)) in enumerate(LINES.items()):
        RH = HS[r]; y = TOP + sum(HS[:r]); d.rectangle((0, y, W, y + RH), fill=BG if r % 2 else (103, 108, 117)); d.rectangle((0, y, L - 24, y + RH), fill=(58, 54, 50)); pos, role = ROLE[k]; text(d, (36, y + 60), nm, F(56), PAPER); text(d, (38, y + 142), pos, F(28), (240, 194, 110)); [text(d, (38, y + 196 + 42 * j), s, F(29, 0), (217, 204, 175)) for j, s in enumerate(role)]
        ly = y + RH - 34
        for i in range(2): # 一条线往后爬，中间留着以后插新型号的格子
            a, b = L + CW * i + CW // 2 + 150, L + CW * (i + 1) + CW // 2 - 150; d.line((a, ly, b, ly), fill=(74, 77, 84), width=4); m = (a + b) // 2; [d.rectangle((m + q - 22, ly - 14, m + q + 22, ly + 14), fill=(120, 125, 134), outline=(74, 77, 84), width=3) for q in (-46, 46)]; d.polygon([(b, ly - 11), (b + 18, ly), (b, ly + 11)], fill=(74, 77, 84))
        for i in (1, 2, 3):
            a = Image.open(f'{U}/{k}{i}.png'); k_ = {'aa': 2.0, 'snipe': 2.1}.get(k, K); a = a.resize((round((BOX[2] - BOX[0]) * k_), round((BOX[3] - BOX[1]) * k_)), Image.LANCZOS); up = {'snipe': 14}.get(k, 0); dx = {'snipe': 10}.get(k, 0); cx = L + CW * (i - 1); x0 = round((-BOX[0] - 122) * k_) - dx; y0 = a.height - (RH - 62) - 12 + up; c = a.crop((x0, max(0, y0), x0 + CW, a.height)); im.paste(c, (cx, y + RH - 62 - c.height + 12 - up), c); w = d.textlength(ws[i - 1], font=F(28)); d.rounded_rectangle((cx + CW // 2 - w / 2 - 18, ly - 22, cx + CW // 2 + w / 2 + 18, ly + 22), 4, fill=PAPER); text(d, (cx + CW // 2, ly - 1), ws[i - 1], F(28), INK, 'mm')
    y = TOP + sum(HS); d.rectangle((0, y, W, y + 520), fill=(46, 58, 82)); d.rectangle((0, y, L - 24, y + 520), fill=(58, 54, 50)); text(d, (36, y + 60), '天上来的', F(56), PAPER); text(d, (38, y + 142), '给防空炮打的', F(28), (240, 194, 110))
    for n_, x, yy, q in (('crow1', 470, 60, .92), ('crow2', 760, 30, .80), ('crow3', 640, 250, .62)): a = Image.open(f'{B}/{n_}.png').transpose(Image.FLIP_LEFT_RIGHT); a = a.resize((int(a.width * q), int(a.height * q)), Image.LANCZOS); im.paste(a, (x, y + yy), a)
    a = Image.open(f'{B}/vult1.png').transpose(Image.FLIP_LEFT_RIGHT); q = 450 / a.height; a = a.resize((int(a.width * q), 450), Image.LANCZOS); im.paste(a, (1500, y + 50), a); text(d, (1060, y + 150), '尸鸦', F(44), PAPER); [text(d, (1060, y + 220 + 42 * j), s, F(29, 0), (217, 204, 175)) for j, s in enumerate(('吃了尸体变的，一群一群来', '专啄墙上的鼠，被啄的鼠', '缩着头，几秒打不了枪'))]
    text(d, (1880, y + 150), '秃鹫', F(44), PAPER); [text(d, (1880, y + 220 + 42 * j), s, F(29, 0), (217, 204, 175)) for j, s in enumerate(('抓着一只丧尸飞过来', '往墙头上扔', '半路打下来就没事'))]
    im.save(f'{O}/兵种-一览.jpg', quality=92); print(im.size)
def scene():
    W, CH = 2400, 1180; a = Image.open(f'{D}/d3.png').convert('RGB').resize((W, 1350), Image.LANCZOS); im = Image.new('RGB', (W, 1350 + 12 + CH), INK); im.paste(a, (0, 0)); d = ImageDraw.Draw(im); cw = 792
    for i, t in enumerate(('一战', '二战', '现代')): # 近景：从塔顶的神射手到最近的步枪兵
        s = Image.open(f'{D}/d{i + 1}.png').convert('RGB'); q = s.width / 1920; x0, y0 = NEAR[i]; s = s.crop((round(x0 * q), round(y0 * q), round((x0 + 382) * q), round((y0 + 569) * q))).resize((cw, CH), Image.LANCZOS); x = i * (cw + 12); im.paste(s, (x, 1362)); d.rectangle((x, 1362, x + 124, 1362 + 60), fill=PAPER); text(d, (x + 62, 1391), t, F(36), INK, 'mm')
    im.save(f'{O}/兵种-上墙.jpg', quality=92); print(im.size)
NEAR = [(330, 168), (328, 166), (306, 152)]     # 三张近景从哪儿裁（1920 宽的图上）
if __name__ == '__main__': table(); scene()
