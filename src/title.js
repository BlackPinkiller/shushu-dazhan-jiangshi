// 标题页：夜里，丧尸往这边挪，探照灯慢慢扫，镜头左右缓缓移；墙、鼠鼠、营地照存档。
// 丧尸来多少、什么种类照存档这一夜真要来的（第 1 夜就十几只），多了封顶在四百来只。分三层：前面零散几只、中间一撮一撮、后排远处连成片，撮和撮之间空着，每只在干什么都看得清（12-27 她要的，“不要乌泱泱很固定的一大片”）。
// 点开始：整个画面一秒左右从夜色变成白天（没有扫过来的光，跟守完夜的天亮分开），丧尸扭头跑散，界面当场就能用。
// 这些丧尸只是摆着看的：不碰撞、不进图鉴、不算数，演完就清掉，这一秒多 sim.step 先不走。
import { SHX, SHY, LANES, clamp, rr } from './base.js'; import { lerp } from './core.js'; import { Road } from './road.js'; import { nightPlan } from './sim.js';
const TAU = Math.PI * 2, sm = u => u * u * (3 - 2 * u), LAP = 58, OUT = 1.15, RN = Math.random; let S, G, t = 0, W = [], T = [];        // LAP：镜头来回一趟几秒；OUT：点了开始以后演几秒；T：一撮撮的走走停停
export const Title = {
  on: false, k: 1, al: 1, far: 0,        // k：天亮了几成；al：丧尸还剩多浓；far：地平线上那片有多密
  init(game) {
    G = game; S = game.sim; this.on = true; this.k = 0; t = 0; W = []; T = []; const P = nightPlan(S.night, S.moonOn(S.night)), all = P.H + P.small.reduce((a, q) => a + q.n, 0), N = !game.saved ? 6 : Math.round(all < 160 ? all : 160 + 260 * (1 - Math.exp((160 - all) / 3000))), p = game.cam.p, m = clamp((N - 13) / 140);
    this.far = .85 * clamp(Math.log(all / 60) / Math.log(40)); const x0 = 500 + 260 * p, x1 = lerp(1010, S.spawnX + 80, m), D = 200 + 130 * p, at = [], foe = S.foe, uid = S.uid; S.foe = new Proxy({}, { get: () => 1 });        // 摆着看的不算遇到过
    const kind = () => { let u = RN(); if ((u -= P.brute || 0) < 0) return 2; if ((u -= P.gas || 0) < 0) return 3; return u < (P.run || 0) * .5 ? 1 : 0; }, free = (x, z, q) => at.every(a => Math.abs(a[0] - x) > 15 * q || Math.abs(a[1] - z) > .055 * q);
    const put = (g, fx, ty = kind()) => { for (let n = 0; n < 14; n++) { const [x, z] = fx(); if (z < .01 || z > .99 || n < 13 && !free(x, z, 1 - n * .05)) continue; const i = S.add(ty, x, z * LANES | 0); if (i < 0) return; at.push([x, z]); S.z[i] = z; if (ty === 0 && RN() < P.helm) S.kdSet?.(i, 1); const run = ty === 1; W.push({ g, to: x - D * rr(.8, 1.15), v: run ? rr(92, 118) : ty === 2 ? rr(11, 15) : rr(15, 25), run, on: 0, d: rr(0, 2.5), dl: rr(0, .7), c: 0, f: rr(.5, 1.1), a: rr(0, TAU), o: rr(0, .16), fv: rr(300, 470) }); return; } };
    // 前面零散几只；中间一撮一撮（带头的有时候是大块头、高级的）；后排连成片，人少的时候没有
    const nf = Math.round(lerp(N * .4, 24, m)), nb = Math.round(N * .4 * m), ng = N - nf - nb, sz = lerp(3, 11, m), el = []; for (const q of P.el) if (q.ty > 3 && q.ty < 9 && q.ty !== 6 && el.length < 9) el.push(q.ty);
    for (let k = 0; k < nf; k++) put(null, () => [x0 + (k + RN()) / nf * lerp(330, 520, p), rr(.04, .9)]);
    let left = ng, C = []; while (left > 0) { const n = Math.min(left, Math.max(2, Math.round(sz * rr(.6, 1.5)))); left -= n; let c, b = -1; for (let k = 0; k < 12; k++) { const x = lerp(x0 + 90, x1, RN() ** .8), z = rr(.1, .86), d = Math.min(9, ...C.map(q => Math.hypot((q[0] - x) / 170, (q[1] - z) / .34))); if (d > b) { b = d; c = [x, z]; } } C.push(c); const g = { on: 1, d: rr(1, 4) }; T.push(g); const w = 17 + 8.5 * Math.sqrt(n) * 1.6; for (let k = 0; k < n; k++) put(g, () => { const a = rr(0, TAU), q = Math.sqrt(RN()); return [c[0] + Math.cos(a) * q * w, c[1] + Math.sin(a) * q * w / 330]; }, k === 0 && el.length ? el.shift() : undefined); }
    for (let k = 0; k < nb; k++) put(null, () => { const u = (k + RN()) / nb; return [lerp(x0 + 170, x1, u), 1 - .3 * RN() ** 1.5 * (.55 + .45 * Math.sin(u * 23))]; });
    S.foe = foe; S.uid = uid;
  },
  // 镜头停在哪：从平时那儿起步，先往尸潮那边挪，塔一直留在画面里
  cam(home, max, vw) { return clamp(home + vw * (.035 + .13 * Math.sin(t / LAP * TAU - .273)), 0, max); },
  // 新档：不演天亮，这几只当场变成真的，接着打（intro.js）
  hand() { if (!this.on) return; for (let i = 0; i < S.n; i++) { S.id[i] = ++S.uid; S.dz[i] = 0; S.ant[i] = 0; S.sp[i] *= .62; S.zo[i] = S.z[i] - (S.lane[i] + .5) / LANES; } S.foeSee('walk'); this.on = false; this.k = this.al = 1; W = []; T = []; Road.back(1.3); S.introGo(); },
  go() { if (!this.on) return; this.out = 0; Road.back(1.3); },
  step(dt) {
    if (!this.on) return; t += dt; const fl = this.out !== undefined; if (fl) { this.out += dt; this.k = sm(clamp(this.out / .95)); this.al = 1 - sm(clamp((this.out - .3) / .75)); if (this.out > OUT) return this.end(); } else this.k = 0;
    for (const g of T) if ((g.d -= dt) <= 0) { g.on = g.on ? 0 : 1; g.d = g.on ? rr(2, 4.5) : rr(1.2, 3.6); }
    // 走几步、停下来晃一会儿，一撮的一起走一起停；到了地方就偶尔往前蹭一步。灯照到谁谁抬手挡光、走得慢
    for (let i = 0; i < W.length; i++) { const w = W[i], ty = S.type[i]; let v = 0; S.ant[i] = -9; const X = S.x[i] + S.z[i] * SHX, Y = S.z[i] * SHY + 14, dz = !fl && S.lights.some(l => Math.hypot(X - l.x, Y - l.y) < l.r * (S.dz[i] ? 1.02 : .84)) ? 1 : 0; S.dz[i] = dz;
      if (fl) v = -w.fv * (ty === 2 ? .7 : 1) * sm(clamp((this.out - w.o) / .4)); else { if ((w.d -= dt) <= 0) { const far = S.x[i] > w.to; if (w.g) { w.on = far ? w.g.on : w.on ? 0 : RN() < .2 ? 1 : 0; w.d = far ? w.dl : rr(.5, .9) + (w.on ? 0 : 2); } else { w.on = !w.on && RN() < (far ? .75 : .2) ? 1 : 0; w.d = w.on ? w.run ? rr(.5, 1.1) : far ? rr(1.6, 4) : .8 : rr(1, 3.4); } if (S.x[i] < 170) w.on = 0; } w.c += ((w.on ? w.v * (dz ? .4 : 1) : 0) - w.c) * Math.min(1, dt * 5); v = w.c; }
      S.x[i] -= v * dt; S.ax[i] = S.x[i]; S.avx[i] = -v; S.ph[i] += Math.abs(v) * dt / (fl || w.run ? 74 : 38) + (dz ? dt * .55 : 0); S.dro[i] = .05 * Math.sin(t * w.f * 2 + w.a) * (1 - Math.min(1, Math.abs(v) / 30)); }
    S.t += dt; if (!fl) S.lightStep(dt);        // 探照灯就用游戏里自己找丧尸的那段
  },
  end() { this.on = false; this.k = this.al = 1; delete this.out; S.n = S.gridN = 0; W = []; T = []; },
};
