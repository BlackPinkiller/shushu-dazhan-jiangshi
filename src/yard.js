// 城墙后头的坡：菜地、伙房、鸡舍；加上白天背着饭桶上墙送饭的炊事员。规则在 camp.js，底图是 tools/scene/yard.py 渲的，菜、灶台、鸡在 art/farm
import { clamp, lerp, rnd, sstep } from './core.js';
import { SHY, SHX, RK } from './base.js';
import { CROP, PLOTMAX, STOVE } from './camp.js'; import { POST } from './post.js';
import { floorY, LADDER, DEEP, way } from './crew.js';
import { NY } from './arms.js'; import { Life, PROPS, PPROP } from './life.js';
export const at = (u, v) => [u + .391 * v - 146, 420 + .826 * v], R = Math.random, rr = (a, b) => a + (b - a) * R();       // 搭景时的平面坐标 → 画面坐标
// 菜地开垦的先后：离伙房近的先开
export const PLOTS = [[-1192, -126], [-1088, -126], [-1192, -194], [-1088, -194], [-1192, -262], [-1088, -262], [-1192, -330], [-1088, -330], [-1296, -126], [-1400, -126], [-1296, -194], [-1400, -194], [-1296, -262], [-1400, -262]];        // 头四块归温室
// 温室（前沿正中）、堆肥箱、熏房、果树（先苹果后梨，照种下去的先后）、风车轴心（画面坐标）
const GLASSAT = [-1140, -230], COMPAT = [-1016, -126], SMOKEAT = [-925, 62], TREES = [[-1140, -470], [-1044, -452], [-952, -474], [-862, -456]], MILL = [-1579, 727];
const PEN = [[-1482, 0], [-1478, -44], [-1420, -58], [-1348, -54], [-1344, 0]], inPen = (u, v) => { let c = false; for (let i = 0, j = PEN.length - 1; i < PEN.length; j = i++) { const [a, b] = PEN[i], [p, q] = PEN[j]; if ((b > v) !== (q > v) && u < (p - a) * (v - b) / (q - b) + a) c = !c; } return c; };
const SPOTS = [[52, -12], [-92, -16], [-64, -34], [22, -40]], TILL = [.42, .1, .22, .34], STOVEAT = [-1156, 4], SMOKE = { 0: [20, 44], 1: [-18, 96], 2: [14, 70], 3: [30, 92] };
// 医务室的平面位置（tools/scene/med.py 的原点），四级各自的担架、门口、门前那条道
export const MEDAT = [-1763, -95]; const LIT = [[[-28, -26]], [[-66, -34], [62, -34]], [[-98, -44], [24, -44], [78, -44]], [[-126, -48], [-10, -48], [44, -48], [100, -48]]], MDOOR = [0, 0, -30, -66], LANE = [-46, -54, -66, -70], AISLE = { front: -62, mid: -196, back: -284 };
export const EDGE = -906;       // 后院的底图画到这儿为止（画面横坐标）
const SM = {}, small = (rats, n, k) => SM[n] || (rats.f[n] ? SM[n] = Object.assign(rats.f[n].slice ? rats.f[n].slice() : {}, rats.f[n], { o: rats.f[n].o.map(v => v * k) }) : null);       // 小一号的同一格
export class Yard {
  constructor(sim) { this.sim = sim; this.hens = []; this.cooks = []; this.farm = []; this.med = []; this.nurs = []; this.t = 0; this.sm = 0; this.life = new Life(sim); }
  // 墙上走动的：送饭的炊事员、包扎的护士
  get folk() { return this.nurs.length ? [...this.cooks, ...this.nurs] : this.cooks; }
  fr(c, T) { return c.nur ? c.act === 'b' ? `x.nurb${(T * 3.4 | 0) % 3}` : `x.nurw${((c.wk % 1) * 8) | 0}` : c.act === 's' ? `x.cooks${(T * 3 + c.n) % 3 | 0}` : `x.cookw${((c.wk % 1) * 8) | 0}`; }
  // 开饭：几名炊事员一人一排，从梯子上来，挨着送
  serve(mates) {
    const S = this.sim, n = S.cookN, own = S.crew('cook'), run = [[], [], []]; for (const s of S.slots) if (s.r && s.g && s.row !== 'tower') run[{ front: 0, mid: 1, back: 2 }[s.row]].push(s); const X = [-62, -196, -284]; this.cooks = [];
    const L = []; run.forEach((r, k) => { if (!r.length) return; r.sort((a, b) => a.z - b.z); const m = k === 0 ? n > 2 ? Math.max(2, Math.round(n * .5)) : 1 : n > 5 ? Math.round(n * .25) : 1, h = Math.ceil(r.length / m); for (let i = 0; i < m; i++) { const p = r.slice(i * h, i * h + h); if (p.length) L.push([X[k], p]); } });
    for (let i = 0; i < n; i++) { const q = []; L.forEach((l, j) => { if (j % n === i) q.push(l); }); if (!q.length) continue; const c = { x: LADDER[0], z: LADDER[1], dy: -DEEP, h: 0, q: [], dir: 1, wk: R(), act: 'w', wait: i * Math.min(.9, 5 / n), coat: i < S.stove.cook ? 2 + i * 5 : own[i - S.stove.cook].coat, n: i, sp: 0 }; let p = [LADDER[0], LADDER[1]], len = 0; const go = to => { for (const w of way(p, to)) { len += Math.hypot(w[0] - p[0], (w[1] - p[1]) * SHY); c.q.push({ x: w[0], z: w[1] }); p = w; } };
      c.q.push({ climb: 1 }); for (const [x, S2] of q) { for (let j = 0; j < S2.length; j += 2) { const a = S2[j], b = S2[j + 1] || a; go([x, (a.z + b.z) / 2]); c.q.push({ give: [a.i, b.i] }); } } go(LADDER); c.q.push({ climb: -1 }); const stops = c.q.filter(o => o.give).length; c.sp = clamp(len / Math.max(5, 17 - i * .9 - stops * .75), 60, 175); this.cooks.push(c); }
  }
  // 夜里护士上墙包扎：T 秒走到，包 W 秒，原路下去
  aid(e) {
    const s = this.sim.slots[e.i], c = { nur: 1, x: LADDER[0], z: LADDER[1], dy: -DEEP, h: 0, q: [{ climb: 1 }], dir: 1, wk: R(), act: 'w', wait: 0, coat: e.coat, n: 0, sp: 0 }, to = [clamp(s.x - 30, AISLE[s.row] - 4, AISLE[s.row] + 34), s.z - .012]; let p = [LADDER[0], LADDER[1]], len = 0; const go = (to, f) => { for (const w of way(p, to)) { if (f) len += Math.hypot(w[0] - p[0], (w[1] - p[1]) * SHY); c.q.push({ x: w[0], z: w[1] }); p = w; } };
    go(to, 1); c.q.push({ wrap: e.W }); go(LADDER); c.q.push({ climb: -1 }); c.sp = clamp(len / Math.max(1.5, e.T - DEEP / 120), 70, 260); this.nurs.push(c);
  }
  // 小分队回来、天黑了还没下去的：直接走
  clear() { for (const c of this.cooks) { c.q.length = 0; c.q.push({ x: LADDER[0], z: LADDER[1] }, { climb: -1 }); c.sp = 190; } }
  step(dt, mates, vis) {
    this.t += dt; const S = this.sim;
    for (const A of [this.cooks, this.nurs]) for (let i = A.length - 1; i >= 0; i--) { const c = A[i], q = c.q[0]; if (c.wait > 0) { c.wait -= dt; continue; } if (!q) { A.splice(i, 1); continue; } c.h += (floorY(c.x, c.z) - c.h) * Math.min(1, dt * 14);
      if (q.climb) { c.act = 'w'; c.wk += dt * 2.2; c.dy = clamp(c.dy + q.climb * 120 * dt, -DEEP, 0); if (c.dy === (q.climb > 0 ? 0 : -DEEP)) { c.q.shift(); if (q.climb < 0) A.splice(i, 1); } }
      else if (q.wrap) { c.act = 'b'; c.dir = 1; if ((q.wrap -= dt) <= 0) c.q.shift(); }
      else if (q.give) { c.act = 's'; c.dir = 1; q.t = (q.t || 0) + dt; if (!q.on) { q.on = 1; for (const k of new Set(q.give)) { const m = mates[k]; if (m && m.act !== 'gone' && !(m.dy < 0)) m.meal(S); } } if (q.t > .75) c.q.shift(); }
      else { const dx = q.x - c.x, dz = (q.z - c.z) * SHY, d = Math.hypot(dx + dz * .47, dz), st = c.sp * dt; c.act = 'w'; if (d <= st + .3) { c.x = q.x; c.z = q.z; c.q.shift(); } else { const k = st / d, vx = dx + dz * .47; c.x += dx * k; c.z += (q.z - c.z) * k; if (Math.abs(vx) > 3) c.dir = vx < 0 ? -1 : 1; c.wk += st / 26; } } }
    // 奶油吃完自己那碗，去找炊事员再要
    { const m = mates[NY], c = this.cooks.find(c => !(c.dy < 0) && c.q.length > 3); if (m && m.more && c && m.act !== 'dine' && !m.q.some(q => q.do === 'dine') && S.phase === 'day' && S.dayLen - S.pt > 9) { m.more = 0; m.q.length = 0; m.sp = 92; m.go(clamp(c.x + (c.x < -120 ? 18 : -18), -276, -34), clamp(c.z, -1.2, .96), { do: 'dine', t: rr(3, 4.5) }); m.go(...m.post(S.slots[NY]), { do: 'nap', t: 99 }); } }
    this.hoe(dt); this.clinic(dt); this.life.step(dt, vis);
    // 鸡：啄两口、走两步
    const n = S.camp.hens; while (this.hens.length > n) this.hens.pop(); while (this.hens.length < n) { let u, v; do { u = rr(-1482, -1344); v = rr(-58, 0); } while (!inPen(u, v)); this.hens.push({ u, v, c: this.hens.length * 7 % 3, t: rr(0, 3), dir: R() < .5 ? -1 : 1, st: 0, k: 0 }); }
    if (S.phase === 'day' || S.phase === 'dawn') for (const h of this.hens) { h.t -= dt; h.k += dt; if (h.st === 1) { const u = h.u + h.vu * dt, v = h.v + h.vv * dt; if (inPen(u, v)) { h.u = u; h.v = v; } else h.t = 0; } if (h.t <= 0) { h.st = (R() * 3) | 0; h.t = rr(.8, 2.6); if (h.st === 1) { const a = rr(0, 6.28); h.vu = Math.cos(a) * 16; h.vv = Math.sin(a) * 9; h.dir = h.vu < 0 ? -1 : 1; } } }
  }
  // 菜农：白天在地头锄地、浇水，沿着田埂走，不踩菜；天快黑了回伙房。单数的扛锄头，双数的拎水壶
  hoe(dt) {
    const S = this.sim, F = this.farm, own = S.crew('farm'), day = S.phase === 'day' && S.pt > 1.2, late = S.dayLen - S.pt < 6, HOME = [-1190, -88]; if (!day) { F.length = 0; return; }
    if (!late) own.forEach((r, i) => { if (!F.some(q => q.id === r.id)) F.push({ id: r.id, coat: r.coat, u: HOME[0] - 14 * i, v: HOME[1] + 6 * (i % 2), q: [], act: 'w', t: 0, wk: R(), dir: -1, can: i & 1, w0: i * .5 }); }); for (let i = F.length - 1; i >= 0; i--) if (!own.some(r => r.id === F[i].id)) F.splice(i, 1);
    const GAP = [-1036, -1140, -1244, -1348, -1452], to = (f, u, v) => { const m = (f.u + u) / 2, g = GAP.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); if (Math.abs(f.v - v) > 8) f.q.push([g, f.v], [g, v]); f.q.push([u, v]); };
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; if ((f.w0 -= dt) > 0) continue; if (late && !f.home) { f.home = 1; f.q.length = 0; f.t = 0; to(f, HOME[0], HOME[1]); }
      if (f.q.length) { const [u, v] = f.q[0], a = u - f.u, b = v - f.v, d = Math.hypot(a + .391 * b, .826 * b), st = 62 * dt; f.act = 'w'; if (d <= st + .2) { f.u = u; f.v = v; f.q.shift(); if (!f.q.length) { f.t = f.can ? rr(1.8, 3) : rr(3, 5.4); f.act = f.can ? 'p' : 'h'; f.wk = 0; f.dir = R() < .5 ? -1 : 1; } } else { f.u += a * st / d; f.v += b * st / d; const vx = a + .391 * b; if (Math.abs(vx) > 2) f.dir = vx < 0 ? -1 : 1; f.wk += st / 26; } }
      else if (f.home) F.splice(i, 1); else { f.wk += dt; if ((f.t -= dt) <= 0) { let k, m = 9; do k = (R() * S.camp.plots.length) | 0; while (m-- && F.some(q => q.k === k)); f.k = k; const [u0, v0] = PLOTS[k]; to(f, u0 + rr(-26, 26), v0 - 33); } } }
  }
  // 医务室门口：护士在担架之间走，给伤员缠绷带；医生拿着夹板查房；没事就进帐篷。天黑了都在里头
  clinic(dt) {
    const S = this.sim, M = this.med; if (S.phase !== 'day' || !S.medOn || S.pt < 1) { M.length = 0; return; } const k = (S.camp.ml || 1) - 1, own = [...S.crew('nurse'), ...S.crew('doc')], D = [MDOOR[k], 4], late = S.dayLen - S.pt < 6, seat = this.seats(); this.mk = k;
    if (!late) own.forEach((r, i) => { if (!M.some(q => q.id === r.id)) M.push({ id: r.id, coat: r.coat, doc: r.job === 'doc', u: D[0], v: D[1], q: [], act: 'w', t: 0, wk: R(), dir: 1, w0: .4 + i * .9, in: 1 }); }); for (let i = M.length - 1; i >= 0; i--) if (!own.some(r => r.id === M[i].id)) M.splice(i, 1);
    const ln = LANE[k], to = (f, u, v, act, t, dir) => { if (f.v > ln + 2) f.q.push([f.u, ln]); f.q.push([u, ln]); if (Math.abs(v - ln) > 2) f.q.push([u, v]); f.nx = [act, t, dir]; };
    for (let i = M.length - 1; i >= 0; i--) { const f = M[i]; if ((f.w0 -= dt) > 0) continue; if (late && !f.home) { f.home = 1; f.q.length = 0; to(f, D[0], D[1], 'in', 9, 1); }
      if (f.q.length) { f.in = 0; const [u, v] = f.q[0], a = u - f.u, b = v - f.v, d = Math.hypot(a + .391 * b, .826 * b), st = (f.doc ? 44 : 60) * dt; f.act = 'w'; if (d <= st + .2) { f.u = u; f.v = v; f.q.shift(); if (!f.q.length) { [f.act, f.t, f.dir] = f.nx; f.in = f.act === 'in'; f.wk = R() * 3; } } else { f.u += a * st / d; f.v += b * st / d; const vx = a + .391 * b; if (Math.abs(vx) > 2) f.dir = vx < 0 ? -1 : 1; f.wk += st / 26; } }
      else if (f.home) M.splice(i, 1); else { f.wk += dt; if ((f.t -= dt) <= 0) { const n = Math.min(seat, LIT[k].length), free = LIT[k].slice(0, n).filter(([x]) => !M.some(q => q !== f && q.at === x)); f.at = null;
        if (free.length && R() < .75) { const [x, y] = free[(R() * free.length) | 0]; f.at = x; to(f, x - 25, y - 6, f.doc ? 'c' : 'b', rr(3, 5.5), 1); } else if (R() < .45 && !f.in) to(f, D[0], D[1], 'in', rr(2, 5), 1); else to(f, D[0] + rr(-60, 70), ln - rr(0, 5), f.doc ? 'c' : 's', rr(1.6, 3.4), R() < .5 ? -1 : 1); } } }
  }
  // 担架上坐着几只
  seats() { const S = this.sim, k = (S.camp.ml || 1) - 1; return Math.min(LIT[k].length, S.sick().length, S.ward.bed); }
  // 灶上冒的烟：谁来画烟谁给 part
  smoke(dt, part, vis) { const S = this.sim; if (!vis || !S.campOn) return; if ((this.sm -= dt) > 0) return; this.sm = .22; const k = S.camp.lv - 1, [x, y] = at(...STOVEAT), [a, b] = SMOKE[k]; if (S.phase !== 'night' || S.camp.lv > 3) part({ k: 'sm', x: x + a, y: y + b * RK * 1.6, vx: rr(-6, 2), vy: rr(14, 26), life: rr(1.8, 3.2), s: rr(5, 9), gr: 9, a: .26, f: (R() * 4) | 0 }); if (R() < .5) { const [fx, fy] = at(PROPS.fire[0], PROPS.fire[1] + 6); part({ k: 'sm', x: fx + rr(-3, 3), y: fy + 20, vx: rr(-6, 3), vy: rr(14, 24), life: rr(1.6, 2.8), s: rr(3, 6), gr: 8, a: .2, f: (R() * 4) | 0 }); } }
  // 画：k 亮度。灶、鸡、菜按远近排，炊事员在灶前搅锅
  draw(P, S2, ratAt, rats, nl, time) {
    const S = this.sim, F = P.f, L = [], k = 1.02, put = (n, x, y, s = 1, fl = false, l = k) => { const f = F[n]; if (!f) return; const [ox, oy, w, h] = f.o; S2(f, x + (w / 2 - ox) * s * (fl ? -1 : 1), y + (oy - h / 2) * s, w * s, h * s, 0, l, l, l, 1, 0, fl); }, prop = (A, n, u, v, dv, lum) => { const [x, y] = at(u, v); L.push([v + dv, () => 'prop', A.f[n], x, y, A, 0, lum]); };
    if (S.gardenOn) S.camp.plots.forEach((p, i) => { const [u0, v0] = PLOTS[i], c = CROP[p.c], T0 = S.cropT(p.c), g = p.br ? 0 : p.t + 1 >= T0 ? 2 : p.t > 0 || T0 === 1 ? 1 : 0, big = p.c === 'pumpkin', nx = big ? 4 : 6; for (let r = 0; r < 3; r++) for (let q = 0; q < nx; q++) { const e = rnd(i * 91 + r * 17 + q * 5); if (p.br && e < .5) continue; const u = u0 - 38 + (q + .5) * 76 / nx + (e - .5) * 5, v = v0 + (r - 1) * 16 + (rnd(i * 7 + q * 3 + r) - .5) * 3, [x, y] = at(u, v); L.push([v, () => put(p.c + g, x, y - 1, .92 + .2 * e, e < .5, k * (.93 + .14 * e))]); } });
    if (S.campOn) { const [x, y] = at(...STOVEAT); L.push([STOVEAT[1], () => put('stove' + (S.camp.lv - 1), x, y)]); if (S.phase === 'day' && this.t % 60 >= 0) { const [a, b] = at(STOVEAT[0] - 34, STOVEAT[1] - 9), f = rats.f[`x.cookt${((time * 1.6) % 1 * 4) | 0}`]; if (f && this.cooks.length < S.cookN) L.push([STOVEAT[1] - 9, () => 'cook', f, a, b, false, 7]); const own = S.crew('cook'); for (let i = 0; i < Math.min(4, own.length, S.cookN - this.cooks.length - 1); i++) { const [u, v] = SPOTS[i], [a, b] = at(STOVEAT[0] + u, STOVEAT[1] + v), f = rats.f[`x.cookt${((time * (1.1 + .13 * i) + i * .3) % 1 * 4) | 0}`]; if (f) L.push([STOVEAT[1] + v, () => 'cook', f, a, b, i & 1, own[i].coat]); } } }
    for (const f of this.farm) { if (f.w0 > 0) continue; let k = 0, u = f.wk % 1.08; while (k < 3 && u > TILL[k]) u -= TILL[k++]; const [x, y] = at(f.u, f.v), q = rats.f[f.act === 'w' ? `x.farm${f.can ? 'w' : 's'}${((f.wk % 1) * 8) | 0}` : f.act === 'p' ? `x.farmp${(f.wk * 5 | 0) % 2}` : `x.farmh${k}`]; if (q) L.push([f.v, () => 'cook', q, x, y, f.dir < 0, f.coat]); }
    { const B = S.camp.b; if (B.glass) prop(P.life, 'glass', ...GLASSAT, -2); if (B.comp) prop(P.life, 'comp', ...COMPAT, 8); if (B.smoke) prop(P.life, 'smoke', ...SMOKEAT, 10); S.camp.tree.forEach((t, i) => { const [u, v] = TREES[i], a = S.treeSt(t), [x, y] = at(u, v), n = t.k === 'apple' ? 9 : 8; prop(P.life, a ? t.k : 'sap', u, v, 4, 1.3); if (a === 2) L.push([v + 3.9, () => { for (let j = 0; j < n; j++) { const e = rnd(i * 31 + j * 7), g = rnd(i * 17 + j * 13 + 3); put('g_' + t.k, x + (t.k === 'apple' ? 12 : 14) + (e - .5) * 46, y + 50 + g * 40, .9, e < .5, 1.05); } }]); }); for (const k in PPROP) if (S.pOpen(k)) prop(P.life, k, ...PPROP[k]);
      this.mill = (this.mill || 0) + (B.mill ? Math.min(.05, Math.max(0, time - (this.mt || time))) * (.9 + 2.6 * S.wet + (S.wxId === 'storm' ? 4 : 0)) : 0); this.mt = time; L.push([260, () => 'prop', P.life.f.rotor, ...MILL, P.life, this.mill]); }
    if (S.campOn) { for (const n in PROPS) prop(P.life, n, ...PROPS[n]); for (const [v, n, u, w, up, fl, c, k] of this.life.list()) { const f = k ? small(rats, n, k) : rats.f[n], [x, y] = at(u, w); if (f) L.push([v, () => 'cook', f, x, y + up, fl, c, up ? 1 : 0]); } }
    if (S.medOn) { const k = (S.camp.ml || 1) - 1, [mu, mv] = MEDAT; prop(P.med, 'med' + k, mu, mv, 14); if (S.phase === 'day') { const L0 = S.sick(); LIT[k].slice(0, this.seats()).forEach(([a, b], i) => { const [x, y] = at(mu + a + 5, mv + b), f = rats.f[`x.pat${((time * .4 + i * .37) % 1) < .72 ? 0 : 1}`]; if (f) L.push([mv + b - .5, () => 'cook', f, x, y + 11, false, L0[i].coat, 1]); }); }
      for (const f of this.med) { if (f.w0 > 0 || f.in) continue; const [x, y] = at(mu + f.u, mv + f.v), q = rats.f[f.act === 'w' ? `x.${f.doc ? 'doc' : 'nur'}w${((f.wk % 1) * 8) | 0}` : f.act === 'b' ? `x.nurb${(f.wk * 3.2 | 0) % 3}` : f.act === 'c' ? `x.docc${(f.wk * 1.1 | 0) % 4}` : 'x.nurw0']; if (q) L.push([mv + f.v, () => 'cook', q, x, y, f.dir < 0, f.coat]); } }
    for (const h of this.hens) { const [x, y] = at(h.u, h.v), n = S.phase === 'night' ? 2 : h.st === 1 ? (h.k * 7 & 1) : h.st === 2 ? ((h.k * 3) % 1 < .5 ? 3 : 2) : 2; if (S.phase === 'night') continue; L.push([h.v, () => put(`hen${h.c}${n}`, x, y, 1, h.dir < 0)]); }
    return L.sort((a, b) => b[0] - a[0]);
  }
}
