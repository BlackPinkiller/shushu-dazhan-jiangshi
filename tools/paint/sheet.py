import sys, time, json, numpy as np
from PIL import Image
from brush import Canvas
from bigrat import paint
# python sheet.py 出图 谁 每单位几像素 '{姿势}' [透明] [朝左]
out, who, S = sys.argv[1], sys.argv[2], float(sys.argv[3]); pose = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}; clear = '透明' in sys.argv; box = pose.pop('box', (-118, -140, 66, 8)); t = time.time()
cv = Canvas(box, S, 2); paint(cv, who, pose, '朝左' in sys.argv); H, W = cv.a.shape; g = np.linspace(.40, .52, H)[:, None, None] * np.array([.98, .97, 1.])
(cv.image() if clear else Image.fromarray((cv.image(np.broadcast_to(g, (H, W, 3))) * 255).astype(np.uint8))).save(out); print(who, round(time.time() - t, 1), 's')
