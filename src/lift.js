// 拎在手里的那只鼠：后颈吊在鼠标上，跟着甩；松手落到放下的地方。坐标是窗口里的像素（镜头会换地方，手不会），main.js 照着画
import { clamp } from './base.js';
const SWING = 40, DRAG = 3.4, LAG = .0042, FALL = .2, LAND = .3;
export class Lift {
  // k：画多大，1 是站在场景里那么大。px：从鼠鼠页拎起来的，那边画了多高，就从那么大缩过来
  constructor(r, x, y, px = 0) { Object.assign(this, { r, id: r.id, x, y, tx: x, ty: y, vx: 0, a: 0, v: 0, k: 1, px, dir: 1, t: 0, st: 'held', seed: (Math.random() * 1e6) | 0 }); }
  to(x, y) { this.tx = x; this.ty = y; }
  // 脚落在 (x, y)。len：现在从鼠标到脚有多长（像素），画的那边每帧写进来
  len = 90;
  drop(x, y) { this.st = 'drop'; this.t = 0; this.x0 = this.x; this.y0 = this.y; this.fx = x; this.fy = y; this.a0 = this.a; return new Promise(r => this.done = r); }
  end() { this.over = true; this.done?.(); this.done = null; }
  step(dt) {
    dt = Math.min(dt, .05); if (dt <= 0) return; this.t += dt;
    if (this.st === 'drop') {
      const u = clamp(this.t / FALL), q = u * u; this.a = this.a0 * (1 - u); this.k += (1 - this.k) * Math.min(1, dt * 16);
      this.x = this.x0 + (this.fx - this.x0) * u; this.y = this.y0 + (this.fy - this.len - this.y0) * q; this.land = clamp((this.t - FALL) / LAND);
      if (this.t >= FALL + LAND) this.end();
      return;
    }
    this.k += (1.5 - this.k) * Math.min(1, dt * 14);
    const e = 1 - Math.exp(-dt * 26), nx = this.x + (this.tx - this.x) * e, vx = (nx - this.x) / dt, ax = clamp((vx - this.vx) / dt, -26000, 26000);
    this.x = nx; this.y += (this.ty - this.y) * e; this.vx = vx;
    // 小步算，掉帧的时候也不会甩飞
    for (let n = Math.ceil(dt / .008), h = dt / n, i = 0; i < n; i++) { this.v += (-SWING * Math.sin(this.a) - DRAG * this.v - ax * LAG * Math.cos(this.a)) * h; this.a += this.v * h; if (Math.abs(this.a) > 1.05) { this.a = Math.sign(this.a) * 1.05; this.v *= -.2; } }
    if (Math.abs(this.vx) > 260) this.dir = this.vx > 0 ? 1 : -1;
  }
}
