// 后院各样东西在哪：平面坐标、营地页的舞台坐标、画面坐标怎么换算；十几块空地和菜地的位置。yard.js（画房子）、life.js（鼠鼠走动）、uicamp.js（点哪儿）都从这儿取
import { SITE, BLD, baseOf } from './site.js';
export const at = (u, v) => [u + .391 * v - 146, 420 + .826 * v], fromAt = (x, y) => { const v = (y - 420) / .826; return [x - .391 * v + 146, v]; };       // 搭景时的平面坐标 ↔ 画面坐标
// 营地页的镜头：1600×900 的舞台对着后院这一块。SITE 里的坐标都是舞台上的
export const PXU = 1.3278, toW = (px, py) => [(px + 179.253) / PXU - 2246, 800 - (py + 255.975) / PXU], CAMV = { left: -2111, bottom: -70.6, vw: 1600 / PXU };
export const SPOT = SITE.map(s => toW(s.x, s.y));
export const PLOTS = [[-1192, -126], [-1088, -126], [-1192, -194], [-1088, -194], [-1192, -262], [-1088, -262], [-1192, -330], [-1088, -330], [-1296, -126], [-1400, -126], [-1296, -194], [-1400, -194], [-1296, -262], [-1400, -262]];
export const STOVEAT = [-1156, 4], EDGE = -906;       // 灶台；后院的底图画到 EDGE 为止（画面横坐标）
// 各样房子画多大：跟营地页的样张一样
export const ZK = k => (k = baseOf(k)) === 'med' ? .78 : k === 'lab' ? .82 : BLD[k]?.S === 'M' ? .85 : 1;
