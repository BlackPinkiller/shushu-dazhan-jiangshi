// 天上飞的支援怎么画：影子、机身、螺旋桨或旋翼、炮口的火。数据在 support.js，图在 art/support.webp
import { SHX, SHY } from './base.js';
// 螺旋桨在机身图上的位置（离图中心几个像素，y 朝上）和桨盘多高；喷气的没有
const PROPS = { il2: [[84, 0]], ju87: [[86, 0]], po2: [[64, 4, 42]], p47: [[75, 0, 54]], ac47: [[91, -17]], ac130: [[9, 6, 30], [29, 0, 32], [52, -7, 34], [72, -13, 38]] };
// 在天上打的时候，火光从机身哪儿冒：几个炮口的位置
const GUNS = { ac47: [[-20, 0], [5, -1], [21, 0]], ac130: [[-46, -46], [-29, -40], [73, -38]], ah1: [[88, -18]], ah64: [[84, -26]] };
export function drawPlanes(sim, S, X, hub, T) {
  for (const p of sim.planes) {
    const r = X.sup[p.id];
    if (!r) continue;
    const through = p.pass || p.dive, d = through ? 1 : p.dir ?? 1, near = through || p.hov ? 1 : 1 - .16 * (p.dep || 0), k = 1.05;
    const x = p.x + p.z * SHX, y = p.y + p.z * SHY + (p.hov ? 0 : 3 * Math.sin(p.t * 3));
    const a = p.hov ? (p.a || 0) * d : p.dive ? p.a : p.pass ? -.05 : -.06 * d * (1 + .5 * (p.dep || 0)), c = Math.cos(a), s = Math.sin(a);
    // 机身图上的一点（朝右画的）落在屏幕哪儿
    const at = (u, v) => [x + (u * d * c - v * s) * near, y + (u * d * s + v * c) * near];
    S(X.shadow, x + 20, p.z * SHY, 150, 16, 0, 1, 1, 1, p.dive ? .3 : .5);
    S(r, x, y, r.w * near, r.h * near, a, k, k, k, 1, .05, d < 0);
    const H = hub?.[p.id];
    if (H) {
      const g = X.sup[`${p.id}_r${(T * 26 | 0) & 3}`], [hx, hy] = at(H[0], H[1]);
      if (g) S(g, hx, hy, g.w * near, g.h * near, a, k, k, k, .9, .05, d < 0);
    }
    for (const [u, v, h = 60] of PROPS[p.id] || []) { const [px, py] = at(u, v); S(X.soft, px, py, 5, h * near, a, .7, .72, .75, .35); }
    if (!p.on) continue;
    const f = Math.random();
    if (p.pass) S(X.glow, x + r.w * .5, y - 6, 40 + 22 * f, 26 + 14 * f, -.3, 1.6, 1.2, .6, .9);
    else for (const [u, v] of GUNS[p.id] || []) if (Math.random() < .7) { const [gx, gy] = at(u, v); S(X.glow, gx, gy, p.hov ? 22 : 16, p.hov ? 16 : 12, 0, 1.6, 1.2, .6, .9); }
  }
}
