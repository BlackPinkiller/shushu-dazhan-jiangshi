// 拎在手里的那只鼠：后颈吊在鼠标上，跟着甩；松手落到放下的地方。坐标是窗口里的像素（镜头会换地方，手不会），main.js 照着画。
// 手指按着的时候整只抬到手指上头，不然全让手挡住了。能放的地方（snap）会把他吸过去一点，甩得快的时候不吸，免得一路磕磕绊绊
import { SHX, SHY } from './base.js'; import { clamp, sstep } from './core.js';
const SWING = 40, DRAG = 3.4, LAG = .0042, LAND = .24, FINGER = 26, HOVER = 9, GAP = 23;
export class Lift {
  // k：画多大，1 是站在场景里那么大。px：从鼠鼠页拎起来的，那边画了多高，就从那么大缩过来。foot：从场景里拎起来的，原来脚在哪儿
  constructor(r, x, y, { px = 0, touch = false, foot = null } = {}) { Object.assign(this, { r, id: r.id, x, y, tx: x, ty: y, px, touch, foot, at: [x, y], ox: 0, oy: 0, vx: 0, sp: 0, a: 0, v: 0, k: 1, dir: 1, t: 0, st: 'held', snap: null, seed: (Math.random() * 1e6) | 0 }); }
  to(x, y) { this.tx = x; this.ty = y; }
  // len：从后颈到脚有多长（像素），画的那边每帧写进来
  len = 90;
  // 不吸的时候后颈该在哪儿、脚在哪儿。挑地方只看脚
  neck() { return [this.tx, this.touch ? this.ty - FINGER - this.len : this.ty]; }
  feet() { const [x, y] = this.neck(); return [x, y + this.len]; }
  drop(x, y) { this.st = 'drop'; this.t = 0; this.x0 = this.x; this.y0 = this.y; this.fx = x; this.fy = y; this.a0 = this.a; this.fall = clamp(Math.hypot(x - this.x, y - this.len - this.y) / 900, .07, .2); return new Promise(r => this.done = r); }
  end() { this.over = true; this.done?.(); this.done = null; }
  step(dt) {
    dt = Math.min(dt, .05); if (dt <= 0) return; this.t += dt;
    if (this.st === 'drop') {
      const u = clamp(this.t / this.fall), q = u * u; this.a = this.a0 * (1 - u); this.k += (1 - this.k) * Math.min(1, dt * 16);
      this.x = this.x0 + (this.fx - this.x0) * u; this.y = this.y0 + (this.fy - this.len - this.y0) * q; this.land = clamp((this.t - this.fall) / LAND);
      if (this.t >= this.fall + LAND) this.end();
      return;
    }
    this.k += (1.4 - this.k) * Math.min(1, dt * 14);
    const [bx, by] = this.neck(), ez = n => 1 - Math.exp(-dt * n);
    if (this.foot) { this.ox = this.foot[0] - bx; this.oy = this.foot[1] - this.len - by; this.foot = null; this.x = bx + this.ox; this.y = by + this.oy; this.bx = bx; this.by = by; }
    this.sp += (Math.hypot(bx - (this.bx ?? bx), by - (this.by ?? by)) / dt - this.sp) * ez(16); this.bx = bx; this.by = by;
    const g = this.snap ? .86 * clamp(1.5 - this.sp / 800) : 0; this.ox += ((g ? (this.snap[0] - bx) * g : 0) - this.ox) * ez(20); this.oy += ((g ? (this.snap[1] - HOVER - this.len - by) * g : 0) - this.oy) * ez(20);
    // 手到哪儿他就到哪儿，一点不拖；慢半拍的只有身子
    const x0 = this.x, was = this.vx; this.x = bx + this.ox; this.y = by + this.oy; this.vx += ((this.x - x0) / dt - this.vx) * ez(24); const ax = clamp((this.vx - was) / dt, -26000, 26000);
    // 小步算，掉帧的时候也不会甩飞
    for (let n = Math.ceil(dt / .008), h = dt / n, i = 0; i < n; i++) { this.v += (-SWING * Math.sin(this.a) - DRAG * this.v - ax * LAG * Math.cos(this.a)) * h; this.a += this.v * h; if (Math.abs(this.a) > 1.05) { this.a = Math.sign(this.a) * 1.05; this.v *= -.2; } }
    if (Math.abs(this.vx) > 260) this.dir = this.vx > 0 ? 1 : -1;
  }
}
// 窗口小的时候工位挨得太近，点不准：手里拎着就把城墙拉近，让工位隔开 GAP 那么多像素。从拎起来的地方往外放，所有工位都留在屏里；窗口够大就不动
let zk = 0, zz = 1, zp = [0, 0];
const axis = (a, b, lo, hi, z, p) => clamp(p, (b * z - hi) / (z - 1), (a * z - lo) / (z - 1));
export function closeUp(cam, sim, L, on, dt) {
  zk += ((on ? 1 : 0) - zk) * (1 - Math.exp(-dt * 10)); if (!on && zk < .003) zk = 0; if (on && zk > .997) zk = 1; if (!zk) return;
  const W = innerWidth, H = innerHeight;
  if (on && L) {
    const P = sim.slots.filter(s => s.row !== 'tower').map(s => [(s.x + s.z0 * SHX - cam.left) / cam.u, H - (sim.wallH + s.y + s.z0 * SHY - cam.bottom) / cam.u]), X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    const lo = H * .2, hi = H * .93, r = W * .6, gap = Math.abs(P[0][1] - P[1][1]) || 1; zz = clamp(Math.min(GAP / gap, (hi - lo) / (y1 - y0), (r - 60) / (x1 - x0)), 1, 2.3);
    if (zz > 1.02) zp = [axis(x0, x1, 60, r, zz, L.at[0]), axis(y0, y1, lo, hi, zz, L.at[1])]; else zz = 1;
  }
  if (zz === 1) return; const u = cam.u, z = 1 + (zz - 1) * sstep(0, 1, zk); cam.u = u / z; cam.left += zp[0] * (u - cam.u); cam.bottom += (H - zp[1]) * (u - cam.u); cam.vw = W * cam.u; cam.vh = H * cam.u; cam.x = cam.left + cam.vw / 2; cam.y = cam.bottom + cam.vh / 2;
}
