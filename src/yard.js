// 城墙后头的坡：菜地、伙房、鸡舍；加上白天背着饭桶上墙送饭的炊事员。规则在 camp.js，底图是 tools/scene/yard.py 渲的，菜、灶台、鸡在 art/farm
import { clamp, lerp, rnd, sstep } from './core.js';
import { SHY, SHX, RK } from './base.js';
import { CROP, PLOTMAX, STOVE } from './camp.js';
import { floorY, LADDER, DEEP, way } from './crew.js';
import { NY } from './arms.js';
const at = (u, v) => [u + .391 * v - 146, 420 + .826 * v], R = Math.random, rr = (a, b) => a + (b - a) * R();       // 搭景时的平面坐标 → 画面坐标
// 菜地开垦的先后：离伙房近的先开
export const PLOTS = [[-1192, -126], [-1088, -126], [-1192, -194], [-1088, -194], [-1296, -126], [-1296, -194], [-1192, -262], [-1088, -262], [-1400, -126], [-1400, -194], [-1296, -262], [-1400, -262], [-1192, -330], [-1088, -330]];
const PEN = [[-1482, 0], [-1478, -44], [-1420, -58], [-1348, -54], [-1344, 0]], inPen = (u, v) => { let c = false; for (let i = 0, j = PEN.length - 1; i < PEN.length; j = i++) { const [a, b] = PEN[i], [p, q] = PEN[j]; if ((b > v) !== (q > v) && u < (p - a) * (v - b) / (q - b) + a) c = !c; } return c; };
const STOVEAT = [-1156, 4], SMOKE = { 0: [20, 44], 1: [-18, 96], 2: [14, 70], 3: [30, 92] };
export const EDGE = -906;       // 后院的底图画到这儿为止（画面横坐标）
export class Yard {
  constructor(sim) { this.sim = sim; this.hens = []; this.cooks = []; this.t = 0; this.sm = 0; }
  // 开饭：几名炊事员一人一排，从梯子上来，挨着送
  serve(mates) {
    const S = this.sim, n = S.stove.cook, run = [[], [], []]; for (const s of S.slots) if (s.r && s.g && s.row !== 'tower') run[{ front: 0, mid: 1, back: 2 }[s.row]].push(s); const X = [-62, -196, -284]; this.cooks = [];
    const L = []; run.forEach((r, k) => { if (!r.length) return; r.sort((a, b) => a.z - b.z); const m = k === 0 && n > 2 ? 2 : 1, h = Math.ceil(r.length / m); for (let i = 0; i < m; i++) { const p = r.slice(i * h, i * h + h); if (p.length) L.push([X[k], p]); } });
    for (let i = 0; i < n; i++) { const q = []; L.forEach((l, j) => { if (j % n === i) q.push(l); }); if (!q.length) continue; const c = { x: LADDER[0], z: LADDER[1], dy: -DEEP, h: 0, q: [], dir: 1, wk: R(), act: 'w', wait: i * .9, coat: 2 + i * 5, n: i, sp: 0 }; let p = [LADDER[0], LADDER[1]], len = 0; const go = to => { for (const w of way(p, to)) { len += Math.hypot(w[0] - p[0], (w[1] - p[1]) * SHY); c.q.push({ x: w[0], z: w[1] }); p = w; } };
      c.q.push({ climb: 1 }); for (const [x, S2] of q) { for (let j = 0; j < S2.length; j += 2) { const a = S2[j], b = S2[j + 1] || a; go([x, (a.z + b.z) / 2]); c.q.push({ give: [a.i, b.i] }); } } go(LADDER); c.q.push({ climb: -1 }); const stops = c.q.filter(o => o.give).length; c.sp = clamp(len / Math.max(5, 17 - i * .9 - stops * .75), 60, 175); this.cooks.push(c); }
  }
  // 小分队回来、天黑了还没下去的：直接走
  clear() { for (const c of this.cooks) { c.q.length = 0; c.q.push({ x: LADDER[0], z: LADDER[1] }, { climb: -1 }); c.sp = 190; } }
  step(dt, mates) {
    this.t += dt; const S = this.sim;
    for (let i = this.cooks.length - 1; i >= 0; i--) { const c = this.cooks[i], q = c.q[0]; if (c.wait > 0) { c.wait -= dt; continue; } if (!q) { this.cooks.splice(i, 1); continue; } c.h += (floorY(c.x, c.z) - c.h) * Math.min(1, dt * 14);
      if (q.climb) { c.act = 'w'; c.wk += dt * 2.2; c.dy = clamp(c.dy + q.climb * 120 * dt, -DEEP, 0); if (c.dy === (q.climb > 0 ? 0 : -DEEP)) { c.q.shift(); if (q.climb < 0) this.cooks.splice(i, 1); } }
      else if (q.give) { c.act = 's'; c.dir = 1; q.t = (q.t || 0) + dt; if (!q.on) { q.on = 1; for (const k of new Set(q.give)) { const m = mates[k]; if (m && m.act !== 'gone' && !(m.dy < 0)) m.meal(S); } } if (q.t > .75) c.q.shift(); }
      else { const dx = q.x - c.x, dz = (q.z - c.z) * SHY, d = Math.hypot(dx + dz * .47, dz), st = c.sp * dt; c.act = 'w'; if (d <= st + .3) { c.x = q.x; c.z = q.z; c.q.shift(); } else { const k = st / d, vx = dx + dz * .47; c.x += dx * k; c.z += (q.z - c.z) * k; if (Math.abs(vx) > 3) c.dir = vx < 0 ? -1 : 1; c.wk += st / 26; } } }
    // 奶油吃完自己那碗，去找炊事员再要
    { const m = mates[NY], c = this.cooks.find(c => !(c.dy < 0) && c.q.length > 3); if (m && m.more && c && m.act !== 'dine' && !m.q.some(q => q.do === 'dine') && S.phase === 'day' && S.dayLen - S.pt > 9) { m.more = 0; m.q.length = 0; m.sp = 92; m.go(clamp(c.x + (c.x < -120 ? 18 : -18), -276, -34), clamp(c.z, -1.2, .96), { do: 'dine', t: rr(3, 4.5) }); m.go(...m.post(S.slots[NY]), { do: 'nap', t: 99 }); } }
    // 鸡：啄两口、走两步
    const n = S.camp.hens; while (this.hens.length > n) this.hens.pop(); while (this.hens.length < n) { let u, v; do { u = rr(-1482, -1344); v = rr(-58, 0); } while (!inPen(u, v)); this.hens.push({ u, v, c: this.hens.length * 7 % 3, t: rr(0, 3), dir: R() < .5 ? -1 : 1, st: 0, k: 0 }); }
    if (S.phase === 'day' || S.phase === 'dawn') for (const h of this.hens) { h.t -= dt; h.k += dt; if (h.st === 1) { const u = h.u + h.vu * dt, v = h.v + h.vv * dt; if (inPen(u, v)) { h.u = u; h.v = v; } else h.t = 0; } if (h.t <= 0) { h.st = (R() * 3) | 0; h.t = rr(.8, 2.6); if (h.st === 1) { const a = rr(0, 6.28); h.vu = Math.cos(a) * 16; h.vv = Math.sin(a) * 9; h.dir = h.vu < 0 ? -1 : 1; } } }
  }
  // 灶上冒的烟：谁来画烟谁给 part
  smoke(dt, part, vis) { const S = this.sim; if (!vis || !S.campOn || (S.phase === 'night' && S.camp.lv < 4)) return; if ((this.sm -= dt) > 0) return; this.sm = .22; const k = S.camp.lv - 1, [x, y] = at(...STOVEAT), [a, b] = SMOKE[k]; part({ k: 'sm', x: x + a, y: y + b * RK * 1.6, vx: rr(-6, 2), vy: rr(14, 26), life: rr(1.8, 3.2), s: rr(5, 9), gr: 9, a: .26, f: (R() * 4) | 0 }); }
  // 画：k 亮度。灶、鸡、菜按远近排，炊事员在灶前搅锅
  draw(P, S2, ratAt, rats, nl, time) {
    const S = this.sim, F = P.f, L = [], k = 1.02, put = (n, x, y, s = 1, fl = false, l = k) => { const f = F[n]; if (!f) return; const [ox, oy, w, h] = f.o; S2(f, x + (w / 2 - ox) * s * (fl ? -1 : 1), y + (oy - h / 2) * s, w * s, h * s, 0, l, l, l, 1, 0, fl); };
    if (S.gardenOn) S.camp.plots.forEach((p, i) => { const [u0, v0] = PLOTS[i], c = CROP[p.c], g = p.t + 1 >= c.t ? 2 : p.t > 0 || c.t === 1 ? 1 : 0, big = p.c === 'pumpkin', nx = big ? 4 : 6; for (let r = 0; r < 3; r++) for (let q = 0; q < nx; q++) { const e = rnd(i * 91 + r * 17 + q * 5), u = u0 - 38 + (q + .5) * 76 / nx + (e - .5) * 5, v = v0 + (r - 1) * 16 + (rnd(i * 7 + q * 3 + r) - .5) * 3, [x, y] = at(u, v); L.push([v, () => put(p.c + g, x, y - 1, .92 + .2 * e, e < .5, k * (.93 + .14 * e))]); } });
    if (S.campOn) { const [x, y] = at(...STOVEAT); L.push([STOVEAT[1], () => put('stove' + (S.camp.lv - 1), x, y)]); if (S.phase === 'day' && this.t % 60 >= 0) { const [a, b] = at(STOVEAT[0] - 34, STOVEAT[1] - 9), f = rats.f[`x.cookt${((time * 1.6) % 1 * 4) | 0}`]; if (f && this.cooks.length < S.stove.cook) L.push([STOVEAT[1] - 9, () => 'cook', f, a, b]); } }
    for (const h of this.hens) { const [x, y] = at(h.u, h.v), n = S.phase === 'night' ? 2 : h.st === 1 ? (h.k * 7 & 1) : h.st === 2 ? ((h.k * 3) % 1 < .5 ? 3 : 2) : 2; if (S.phase === 'night') continue; L.push([h.v, () => put(`hen${h.c}${n}`, x, y, 1, h.dir < 0)]); }
    return L.sort((a, b) => b[0] - a[0]);
  }
}
