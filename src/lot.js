// 后院各样东西在哪：平面坐标、营地页的舞台坐标、画面坐标怎么换算；十几块空地和菜地的位置。yard.js（画房子）、life.js（鼠鼠走动）、uicamp.js（点哪儿）都从这儿取
import { SITE, BLD, baseOf } from './site.js';
export const at = (u, v) => [u + .391 * v - 146, 420 + .826 * v], fromAt = (x, y) => { const v = (y - 420) / .826; return [x - .391 * v + 146, v]; };       // 搭景时的平面坐标 ↔ 画面坐标
// 营地页的镜头：1600×900 的舞台对着后院这一块。SITE 里的坐标都是舞台上的
export const PXU = 1.3278, toW = (px, py) => [(px + 179.253) / PXU - 2246, 800 - (py + 255.975) / PXU], CAMV = { left: -2111, bottom: -70.6, vw: 1600 / PXU };
export const SPOT = SITE.map(s => toW(s.x, s.y));
export const spotRadius = i => SITE[i].S === 'L' ? 128 : 92;
export function onSpot(i, x, y) {
  const [a, b] = SPOT[i];
  return Math.hypot(x - a, (y - b) * 2) * PXU <= spotRadius(i);
}
export const PLOTS = [[-1192, -126], [-1088, -126], [-1192, -194], [-1088, -194], [-1192, -262], [-1088, -262], [-1192, -330], [-1088, -330], [-1296, -126], [-1400, -126], [-1296, -194], [-1400, -194], [-1296, -262], [-1400, -262]];
export function plotAt(x, y) {
  const [u, v] = fromAt(x, y);
  return PLOTS.findIndex(([a, b]) => Math.abs(u - a) < 47 && Math.abs(v - b) < 30);
}
// 固定建筑在底图上。即使尚未开伙、没有养鸡，点到屋顶或围栏内也不能吸附到附近的地块。
const rect = (x0, y0, x1, y1) => [...toW(x0, y1), ...toW(x1, y0)];
export const KIT = rect(925, 30, 1300, 265), COOP = rect(655, 100, 800, 270);
const PEN = rect(575, 210, 915, 335);
export const inR = (r, x, y) => r && x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
export function buildSpot(sim, k, x, y) {
  if (inR(KIT, x, y) || inR(COOP, x, y) || inR(PEN, x, y) || plotAt(x, y) >= 0) return -1;
  if (Object.values(sim.at_).some(i => onSpot(i, x, y))) return -1;
  let best = -1, distance = 230 / PXU;
  SPOT.forEach(([a, b], i) => {
    const d = Math.hypot(a - x, (b - y) * 1.5);
    if (d < distance && sim.fitsAt(k, i)) { best = i; distance = d; }
  });
  return best;
}
export const STOVEAT = [-1156, 4], EDGE = -906;       // 灶台；后院的底图画到 EDGE 为止（画面横坐标）
// 各样房子画多大：跟营地页的样张一样
export const ZK = k => (k = baseOf(k)) === 'med' ? .78 : k === 'lab' ? .82 : BLD[k]?.S === 'M' ? .85 : 1;
