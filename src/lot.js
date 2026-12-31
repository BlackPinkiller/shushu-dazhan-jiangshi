// 后院各样东西在哪：平面坐标、营地页的舞台坐标、画面坐标怎么换算；十几块空地和菜地的位置。yard.js（画房子）、life.js（鼠鼠走动）、uicamp.js（点哪儿）都从这儿取
// 10、11 号地原先压着固定的伙房和鸡舍，连同门口移到菜地左侧和营地左上。保留编号以兼容旧档。
// S 是优先吸附的尺寸，实际可用范围由建筑轮廓决定。存档记的是第几块，只能往后加，不能换次序。
export const SITE = [[365, 330, 'L'], [330, 640, 'L'], [1360, 430, 'L'], [1300, 706, 'L'], [1510, 636, 'M'], [390, 830, 'L'], [690, 806, 'L'], [1000, 806, 'L'], [1465, 214, 'M'], [1290, 868, 'M'], [496, 417, 'M'], [128, 278, 'M'], [490, 255, 'M'], [172, 486, 'L'], [142, 792, 'L'], [545, 868, 'M'], [845, 870, 'M'], [1146, 870, 'M'], [1482, 790, 'M']].map(([x, y, S]) => ({ x, y, S }));
export const at = (u, v) => [u + .391 * v - 146, 420 + .826 * v], fromAt = (x, y) => { const v = (y - 420) / .826; return [x - .391 * v + 146, v]; };       // 搭景时的平面坐标 ↔ 画面坐标
// 营地页的镜头：1600×900 的舞台对着后院这一块。SITE 里的坐标都是舞台上的
// 西侧空地上铺的两条横路在哪两行，隔多远一条竖的连着（path.js 照着铺，placement.js 的开拓牌躲着它）
export const WLANE = { y: [373, 694], x0: -25, dx: 330 };
export const PXU = 1.3278, toW = (px, py) => [(px + 179.253) / PXU - 2246, 800 - (py + 255.975) / PXU], CAMV = { left: -2111, bottom: -70.6, vw: 1600 / PXU };
export const SPOT = SITE.map(s => toW(s.x, s.y));
// 向西的草地与原营地共用一套坐标。地块编号只负责保存，同一片空地可以微调位置。
export const WEST = -1500, SNAP = 230;
// 每次开出一段连续营地，第一段可单独容纳研究所。总面积和总耗材沿用旧版。
export const CLEAR = [
  {edge:-400, c:{wood:24}, w:35},
  {edge:-800, c:{wood:50,part:6}, w:75},
  {edge:-1150,c:{wood:75,part:12}, w:130},
  {edge:WEST, c:{wood:110,part:24}, w:200}
];
export const landEdge = lv => CLEAR[lv-1]?.edge ?? 0;
export const ground = (x,y) => [(x + 2246) * PXU - 179.253, (800 - y) * PXU - 255.975];
// 相邻推荐点较近时只收窄虚线圈，不改变建筑大小和落位。
export function spotRadius(places, p) {
  let r = 92;
  for (const q of places) if (q && q !== p) r = Math.min(r, Math.hypot(p.x - q.x, 2 * (p.y - q.y)) / 2 - 7);
  return r;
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
export const fixedAt = (x, y) => inR(KIT, x, y) || inR(COOP, x, y) || inR(PEN, x, y) || plotAt(x, y) >= 0;
export const placedAt = (sim, k) => { const p = sim.spotOf(k); return p && toW(p.x, p.y); };
export function buildSpot(sim, k, x, y) {
  if (fixedAt(x, y)) return -1;
  if (Object.keys(sim.at_).some(key => key !== k && sim.occupies(key, x, y))) return -1;
  let best = -1, distance = SNAP / PXU;
  sim.buildPlaces(k).forEach((p, i) => {
    if (!p) return;
    const [a, b] = toW(p.x, p.y);
    const d = Math.hypot(a - x, (b - y) * 1.5);
    if (d < distance) { best = i; distance = d; }
  });
  return best;
}
export const STOVEAT = [-1156, 4], EDGE = -906;       // 灶台；后院的底图画到 EDGE 为止（画面横坐标）
