"""换季、积雪的遮罩（kit.season）：城外、城墙这些不用重画的，照原来的脚本搭一遍，只拍遮罩。后院、营地、医务室、家什出成品的时候自己带着拍了。
bash run.sh mask.py land ground|whole|ruin|fore | top | face；拍完 python compile.py mask"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit, re
A_ = sys.argv[sys.argv.index('--') + 1:]; WHAT = {'land': ('land.py', A_[1:]), 'top': ('wall3.py', ['top3']), 'face': ('wall.py', ['face'])}[A_[0]]; real = kit.shoot
def shoot(path, box, K, spp=48, **k):
    if k.get('raw'): return real(path, box, K, spp, **k)
    if path in ('near', 'bank', 'hill', 'wall_top', 'wall_face', 'fore') or re.fullmatch(r'[ab]\d+', path): kit.season(path + '_m', box, K / 2)
kit.shoot = shoot; kit.normals = kit.ypass = lambda *a, **k: None; kit.SHADE = False
f = os.path.join(HERE, WHAT[0]); sys.argv = [f, '--', *WHAT[1]] if WHAT[1] else [f]; exec(compile(open(f, encoding='utf8').read(), f, 'exec'), {'__name__': '__main__', '__file__': f})
