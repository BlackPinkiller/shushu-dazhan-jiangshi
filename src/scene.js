// 背景：城外、对岸的村子、河、墙后的营地、城墙。图是 tools/scene 用 Blender 搭好渲出来的（art/scene/），这里管一户一户沦陷、漂在河里的、对岸的尸潮和逃过来的人。
import { clamp, lerp, sstep, rnd, TAU } from './core.js';
import { ANIM, HOR } from './art.js';
import { stepOf, WK, SHX, SHY } from './base.js';
const rr = (a, b) => a + (b - a) * Math.random(), AX = 90 / 230, BY = 190 / 230;
const depY = Y => Y <= 230 ? BY * Y : 190 + (HOR - 190) * (1 - Math.exp(-(Y - 230) * BY / (HOR - 190)));
export const depS = y => y <= 190 ? 1 : Math.max(.03, 1 - (y - 190) / (HOR - 190));     // 画面上这么高的地方，东西缩成多大
// 分层移动：河对岸切成一层一层，左右挪镜头时每层整块平移，谁也不斜着拉（她：“变成多层但是不扭曲的, 不然整体扭曲太厉害了”）。越远的层在画面上越不动，到地平线那儿几乎钉住。
// 每行是 [从多高, 到多高, 让几成]，让几成 × (镜头中心 - 750) 就是往旁边让多少；750 是桥那儿，看着桥的时候都在原位。两层之间那几格化过去，站在上头的丧尸、火、烟才不会断开
const LX = 750, LAY = [[0, 200, 0], [207, 250, .045], [258, 275, .13], [279, 292, .31], [296, 312, .52], [318, 400, .76]], HILL = .95, CITY = .98;
export const lag = y => { let i = LAY.length - 1; while (i && y < LAY[i][0]) i--; const [, b, v] = LAY[i], n = LAY[i + 1]; return y <= b || !n ? v : lerp(v, n[2], sstep(b, n[0], y)); };
// 单独一座大房子照它站得多远算，一座一层
const deep = g => g < 262 ? lag(g) : Math.min(.96, .09 + (g - 262) * .87 / (HOR - 262));
// 桥是前景：镜头挪的时候只跟着转一点点，不跟对岸一起扯。桥上走的也照这个，下了桥再合到对岸去
const BR = .00017, walkLag = y => y <= 200 ? 0 : lerp((y - 200) * BR, lag(y), sstep(264, 277, y));
const key = (K, p) => { if (p <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (p <= K[i][0]) return lerp(K[i - 1][1], K[i][1], sstep(K[i - 1][0], K[i][0], p)); return K[K.length - 1][1]; };
const FAR = []; for (let i = 0; i < 2700; i++) FAR.push({ a: rnd(i * 3 + 1), d: rnd(i * 5 + 2), u: rnd(i * 7 + 3), v: (rnd(i * 11) * 8) | 0, k: rnd(i * 13) }); FAR.sort((a, b) => b.d - a.d);
const BOD = []; for (let i = 0; i < 420; i++) BOD.push({ x: rnd(i * 3 + 9), v: rnd(i * 5 + 4), r: rnd(i * 7 + 1), f: (rnd(i * 11 + 2) * 8) | 0, k: rnd(i * 13 + 5), up: rnd(i * 17 + 3) < .3 }); BOD.sort((a, b) => b.v - a.v);
// 站在水里的：脚底下 d 那么高的一截不画
const dip = (u, r, d) => { const f = Math.min(.45, d / (r[3] - r[1])); return [[u[0], u[1], u[2], u[3] - (u[3] - u[1]) * f], [r[0], r[1] + (r[3] - r[1]) * f, r[2], r[3]]]; };
const wade = (w, d) => { const o = { ...w }; if (w.a) [o.a, o.ar] = dip(w.a, w.ar, d); if (w.b) [o.b, o.br] = dip(w.b, w.br, d); return o; };
export class Scene {
  constructor(R, map, J, T) { this.R = R; this.m = map; this.J = J; this.T = T; this.parts = J.parts; this.by = Object.fromEntries(J.parts.map(q => [q.n, q])); this.off = 0; for (const q of this.parts) { q.f = map.fall[q.n] ?? 99; const at = q.sp.length > 1 ? lag : deep; q.l = q.near ? 0 : q.sp.length ? q.sp.reduce((a, w) => a + at(w.g), 0) / q.sp.length : at(q.g); for (const w of q.sp) { w.p = q; w.l = q.near ? w.up ? (w.g - 200) * BR : 0 : at(w.g); w.sl = q.n === 'bridge' && !w.up; } for (const f of q.fire) f[3] = q.near ? q.n === 'bridge' ? 36 * BR : 0 : at(f[3] ?? 0); } this.far = this.parts.filter(q => !q.near).flatMap(q => q.sp).sort((a, b) => b.g - a.g); this.p = 0; this.smoke = []; this.ref = []; this.drift = 0; this.blown = false; this.first = true; this.sq = []; }
  st(q) { // 这一户现在什么样
    const u = this.p - q.f; if (this.m.boom[q.n]) return { light: u < 0 ? 1 : 0, burn: u < 0 ? 0 : .5 * (1 - sstep(.05, .5, u)), ruin: u < 0 ? 0 : 1, smoke: u < 0 ? 0 : .8 * (1 - sstep(.1, .8, u)) };
    const tr = q.n[0] === 't'; return { light: u < -.05 ? 1 : u < 0 ? (Math.sin(u * 900) > -.2 ? 1 : .1) : 0, burn: sstep(0, .04, u) * (1 - sstep(tr ? .12 : .3, tr ? .3 : .75, u)), ruin: sstep(.05, .24, u), smoke: u < 0 ? 0 : tr ? .5 * (1 - sstep(.1, .4, u)) : Math.max(.55 * (1 - sstep(.9, 2.2, u)), sstep(0, .04, u) * (1 - sstep(.4, 1, u))) };
  }
  step(dt, sim, view, fx) {
    if (this.m.reservoir) {
      const f = sim.fwv;
      const open = f?.st === 2 || (f?.st === 3 && f.t < .6) ? 2 : f?.st === 1 || sim.water > .25 ? 1 : 0, far = 9;
      // 六孔闸门各开各的：k 提起几成，t 开或关了多久。关了以后，半空里那截水照样落完
      this.sluice ||= [0, 1, 2, 3, 4, 5].map(i => { const on = open > 1 || open && i === 2; return { on, k: +!!on, t: far }; });
      this.pool ||= [+(open > 0), +(open > 1)];
      this.sluice.forEach((q, i) => { const on = !!(open > 1 || open && i === 2); if (on !== q.on) { q.on = on; q.t = 0; } q.t += dt; q.k = clamp(q.k + (on ? dt : -dt) / .9); });
      const wet = q => q.on ? q.t > 1.1 : q.t < 1.5;
      [wet(this.sluice[2]), wet(this.sluice[0])].forEach((w, i) => { this.pool[i] = clamp(this.pool[i] + (w ? dt : -dt) / .7); });
      this.damp = f?.st === 3 ? 1 : Math.max(0, (this.damp || 0) - dt / 14);
    }
    if (this.was && (this.was.k += dt / 1.5) >= 1) { this.was.del(); this.was = null; }
    if (this.wasTop && (this.wasTop.k += dt / 1.1) >= 1) { this.wasTop.del(); this.wasTop = null; }
    const ph = sim.phase, now = stepOf(sim.night + (ph === 'night' ? clamp(sim.pt / sim.plan.T) : ph === 'dawn' ? 1 : 0)) - 1; if (ph !== 'lost') sim.prog = Math.max(sim.prog || 0, now); const tp = sim.prog || 0;
    if (this.first) { this.p = tp; this.first = false; this.blown = tp > (this.m.fall.bridge ?? 99); } else this.p += clamp(tp - this.p, 0, dt * .25); this.drift += dt;
    const right = view.right;
    for (const q of this.parts) { const s = q.s = this.st(q); if (s.smoke < .02 || q.r[0] > right + 200 || !q.fire.length) continue; if (this.smoke.length < 420 && Math.random() < dt * (1 + 5 * s.smoke) * (q.n[0] === 't' ? .5 : 1)) { const f = q.fire[(Math.random() * q.fire.length) | 0], c = depS(q.r[1] + 10); this.smoke.push({ l: f[3], x: f[0] + rr(-6, 6), y: f[1] + rr(4, 12), s: rr(13, 24) * c + 6, g: rr(6, 11), vx: rr(-12, -4), vy: rr(11, 20), t: 0, life: rr(7, 12), a: .3 + .42 * s.smoke, f: (Math.random() * 4) | 0, b: s.burn }); } }
    // 还没熄的烟囱一直冒着：[横坐标, 高度, 归哪栋, 多大]，那栋塌了就不冒了
    if (this.m.smoke) for (const q of this.m.smoke) { const o = this.by[q[2]]; if (!o || o.s?.ruin > .1 || q[0] > right + 260 || Math.random() > dt * .95) continue; this.smoke.push({ l: q[1] > 550 ? CITY : o.l, x: q[0] + rr(-2, 2) * q[3], y: q[1] + 3, s: rr(9, 13) * q[3], g: rr(7, 10) * q[3], vx: rr(-15, -8), vy: rr(12, 17), t: 0, life: rr(9, 13), a: .42, f: (Math.random() * 4) | 0, b: .5 }); }
    for (let i = this.smoke.length - 1; i >= 0; i--) { const p = this.smoke[i]; p.t += dt; if (p.t > p.life) { this.smoke[i] = this.smoke[this.smoke.length - 1]; this.smoke.pop(); continue; } p.x += p.vx * dt * (1 + p.t * .12); p.y += p.vy * dt; p.s += p.g * dt; }
    if (!this.blown && this.p > (this.m.fall.bridge ?? 99)) { this.blown = true; fx.bridge(); }
    // 正在往这边跑的（refIn 加进来的）
    for (let i = this.ref.length - 1; i >= 0; i--) { const r = this.ref[i], F = r; const y = r.y ?? F.path[0][1], c = depS(y); r.d += r.sp * dt * c * (ph === 'night' ? 1.2 : 1); let d = Math.max(0, r.d), k = 0; for (; k < F.path.length - 1; k++) { const [a, b] = [F.path[k], F.path[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < l) { r.x = lerp(a[0], b[0], d / l) + r.k * c; r.y = lerp(a[1], b[1], d / l) + r.k * .6 * c; r.left = b[0] < a[0]; r.a = Math.min(1, r.d < 0 ? 0 : (r.d + 4) / 30) * (k === F.path.length - 2 ? clamp((l - d) / 14) : 1); break; } d -= l; } if (k === F.path.length - 1) this.ref.splice(i, 1); else r.ph += r.sp * dt / 28 / r.sc; }
  }
  // 小分队出门、回来：沿着逃过来的那条路反着走；桥炸了以后走河这边的大路
  march(s, sim, out, ready) {
    // 提前召回、立即再派遣都接管原队员，走散的队员不再出现在返程队列。
    this.sq = this.sq.filter(m=>!s.ids.includes(m.id));
    const F = this.m.flee.path, g = F[F.length - 1], P = this.blown ? [g, [690, 105], [1500, 101]] : [...F].reverse(), L = out ? P : [...P].reverse(); s.ids.map(id=>sim.ratOf(id)).filter(Boolean).forEach((r, j) => {
      const two = j % 2, gap = 25, gun = sim.gid(r);
      this.sq.push({ id:r.id, gun, who:r.core, ready, out, path: L, d: -(j >> 0) * gap - (j > 4 ? 26 : 0) - 6, k: (two ? -7 : 6), kx: rr(-3, 3), ph: Math.random(), w: r.coat, sp: out ? 78 : 118, bag: !out }); });
  }
  sqGo(dt, sim) {
    for (let i = this.sq.length - 1; i >= 0; i--) {
      const r = this.sq[i], member = sim.ratOf(r.id);
      const transferred = !r.out && member && (!member.hurt && member.at!=='探索队' ||
        sim.slots.some(s=>s.r===member || s.lds.includes(member)));
      if (!member || !!member.out !== r.out || transferred) {
        this.sq.splice(i,1);
        continue;
      }
      if (r.ready && !r.ready()) continue;
      r.ready = null;
      const P = r.path, c = depS(r.y ?? P[0][1]); r.d += r.sp * dt * (.35 + .65 * c); let d = Math.max(0, r.d), k = 0; for (; k < P.length - 1; k++) { const [a, b] = [P[k], P[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < l) { r.x = lerp(a[0], b[0], d / l) + r.kx * c; r.y = lerp(a[1], b[1], d / l) + r.k * c; r.left = b[0] < a[0] - 1; r.a = r.d < 0 ? 0 : Math.min(1, k ? 1 : (r.d + 3) / 22, k === P.length - 2 ? (l - d) / 18 : 1); break; } d -= l; } if (k === P.length - 1) this.sq.splice(i, 1); else r.ph += r.sp * dt / 34; } }
  box(n, dy = 0) { const b = this.J.box[n]; return [(b[0] + b[2]) / 2 - (n === 'camp' || n === 'yard' || n === 'west' ? 146 : 0), (b[1] + b[3]) / 2 + dy, b[2] - b[0], b[3] - b[1]]; }
  rc(r, dx = 0) { return [(r[0] + r[2]) / 2 + dx, (r[1] + r[3]) / 2, r[2] - r[0], r[3] - r[1]]; }
  // 一条横着的地：下沿、上沿各挪各的，中间斜着拉过去（m 每高一单位多挪几成，y0 从哪儿起，k0 那儿挪几成）
  slant(uv, r, y0, k0, m, c, a = 1) { const w = this.rc(r), sk = m * this.off; w[0] += this.off * (k0 + m * (w[1] - y0)); this.R.spr(uv, ...w, 0, c[0], c[1], c[2], a, 0, false, sk); }
  // 对岸的地：一层一条，远的先画，近的盖在上头，上沿几格化开
  bands(r, c) {
    const H = r[3] - r[1], X = (r[0] + r[2]) / 2, W = r[2] - r[0], row = (a, b, v, k) => { a = Math.max(a, r[1]); b = Math.min(b, r[3]); if (b > a) this.R.spr([0, (r[3] - b) / H, 1, (r[3] - a) / H], X + this.off * v, (a + b) / 2, W, b - a, 0, ...c, k); };
    for (let i = LAY.length - 1; i > 1; i--) { const [a, b, v] = LAY[i], top = LAY[i + 1]?.[0] ?? 1e3, e = (top - b) / 6; row(i > 2 ? LAY[i - 1][1] - 2 : 0, b, v, 1); if (top < 1e3) for (let k = 0; k < 6; k++) row(b + k * e, b + (k + 1) * e, v, 1 - (k + .5) / 6); }
  }
  // 一栋房子、一棵树：塌的垫在底下，完好的盖在上头慢慢没掉
  piece(w, k, kb, g = 1, b = 1) { const S = this.R.spr, u = w.p.s.ruin, br = w.sl, c = [k, k * g, k * b], d = [kb, kb * g, kb * b]; if (br) { if (u > .004 && w.b) this.slant(w.b, w.br, 200, 0, BR, d); if (u < .996 && w.a) this.slant(w.a, w.ar, 200, 0, BR, c, 1 - u); return; } const dx = w.l * this.off; if (u > .004 && w.b) S(w.b, ...this.rc(w.br, dx), 0, ...d); if (u < .996 && w.a) S(w.a, ...this.rc(w.ar, dx), 0, ...c, 1 - u); }
  // 城外的地、对岸、河
  land(C, fogc, o) {
    const R = this.R, S = R.spr, T = this.T, U = [0, 0, 1, 1], k = 1 + .22 * o.nl, kk = [k, k, k], B = this.J.box, off = this.off = o.cx - LX;       // 画的时候算：暂停着也能拖
    // 血月：越远的越被天染透。贴图里烘着一层灰蓝的远气，不跟着变就会泛白，跟天脱开
    const m = Math.sqrt(o.blood), red = (r, g, b) => [k * (1 + (r - 1) * m), k * (1 + (g - 1) * m), k * (1 + (b - 1) * m)], hue = red(1.72, .80, .66), bk = red(1.18, .84, .72), far = 1 - .3 * o.blood;
    { const h = this.box('city'); h[0] += CITY * off; S(U, ...h, 0, ...hue); R.flush(T.land_c, C, fogc); } if (o.omen) o.omen(this.box('hill'), HILL * off); { const h = this.box('hill'); h[0] += HILL * off; S(U, ...h, 0, ...hue); R.flush(T.land_h, C, fogc); }
    S(U, ...this.rc(B.wat, LAY[1][2] * off), 0, ...bk); R.flush(T.land_w, C, fogc); this.bands(B.bank, bk); R.flush(T.land_v, C, fogc);
    for (const w of this.far) {
      this.piece(w, k * (1 + .12 * o.blood), (1 + .5 * o.nl) * (1 + .12 * o.blood), far, far - .1 * o.blood);
      // 闸水与坝身同深，先贴闸门，再让厂房、电线和松林挡住它。
      if (this.m.reservoir && w.p.n === 'dam') {
        R.flush(T.land_p, C, fogc);
        this.spill(w.l * off, bk, C, fogc, o);
      }
    }
    R.flush(T.land_p, C, fogc);
    const { Z, X, tZ, time, farK, right } = o, p = this.p, fr = key(this.m.front, p), run = ANIM.run[0], wk = ANIM.walk[0];
    // 对岸：远的先画
    for (const f of FAR) { const den = .16 + .9 * farK; if (f.a > den) continue; const y = 258 + 66 * Math.pow(f.d, 1.15), c = depS(y), span = right + 260 - fr, x = fr + span - ((f.u * span + time * 58 * c * (.6 + .6 * f.k)) % span), lim = fr + (y - 262) * 1.6 * (p < 5.4 ? 1 : .2), al = clamp((x - lim) / 46); if (al <= 0) continue; const dx = lag(y) * off, far = farK > .3 || f.k > .5, k = ((time * (far ? 1.5 : .9) * (.8 + f.k * .5) + f.u * 9) % 1 * 8) | 0, v = (.5 + .3 * f.k) * (1 + .9 * o.nl); S(Z.n[f.v][(far ? run : wk) + k], x + dx, y + 18 * c, 60 * c, 60 * c, 0, v, v, v, al, .2 + .4 * f.d); }
    // 河里漂着的：先是零星几具顺着水走，后来堵住了
    const den = sstep(...this.m.bodies, p) * .97 + clamp((p - this.m.bodies[0]) * .06, 0, .06), jam = sstep(.45, 1, den);
    if (den > 0) for (const b of BOD) { if (b.k > den) continue; const w = 1900, X0 = ((b.x * w - this.drift * lerp(9, .4, jam) * (.8 + .4 * b.r)) % w + w) % w - 60, Yn = this.m.near(X0), Yf = this.m.far(X0), Y = lerp(Yn + 7, Yf - 5, b.v), c = depS(depY(Y)), y = depY(Y) - 6.4 * c + .7 * Math.sin(time * 1.3 + b.r * 9), x = X0 + AX * Y + lag(y) * off, q = (.46 + .22 * b.r) * (1 + .5 * o.nl), e = Math.min(1, (X0 + 60) / 40) ;
      if (b.up && jam > .3) { const f = Z.n[b.f][ANIM.claw[0] + ((time * 1.1 + b.r * 5) % 1 * 4 | 0)], g = [f[0], f[1], f[2], f[1] + (f[3] - f[1]) * .56], s = 60 * c; S(X.shadow, x, y, 24 * c, 6 * c, 0, 1, 1, 1, .8 * e); S(g, x, y + s * .28 - 1, s, s * .56, 0, q, q * 1.02, q, e * jam, .12); }
      else { const s = 60 * c; S(X.shadow, x, y - 1.5 * c, 40 * c, 9 * c, 0, 1, 1, 1, .7 * e); S(Z.n[b.f][ANIM.tumble[0] + (b.r * 4 | 0)], x, y, s * .6, s, (b.r < .5 ? 1 : -1) * (Math.PI / 2 + (b.k * 37 % 1 - .5) * .7), q, q * 1.04, q * 1.02, e * .96, .1); } }
    const nl = o.nl; for (const s of this.smoke) { const u = s.t / s.life, w = lerp(.15, .30, nl) + .2 * u, g = s.b * nl * (1 - u) * .5; S(X.smoke[s.f], s.x + s.l * off, s.y, s.s, s.s, s.t * .12 + s.f, w + g, w * .97 + g * .4, w * .96 + g * .1, s.a * Math.min(1, s.t * 1.6) * (1 - u) ** 1.2, .1); }
  }
  // 闸门和瀑布。水帘是一段上下接得上的画，切成一条条往下卷：越往下越快、越宽，叠两层错开，看不出重样
  spill(dx, bk, C, fogc, o) {
    const R = this.R, S = R.spr, T = this.T, J = this.J.spill, [x0, y0, x1, y1] = this.J.box.gate0, Q = this.sluice, t = o.time;
    if (!Q) return;
    const H = y1 - y0, RISE = 72.5, END = 205, V0 = 90, G = 90, RATE = 132, N = 24, top = y0 + RISE, tau = d => (Math.sqrt(V0 * V0 + 2 * G * d) - V0) / G;
    Q.forEach((q, i) => { const a = (62 * i - 3) / (x1 - x0), b = (62 * i + 56) / (x1 - x0), u0 = clamp(a), u1 = clamp(b), c = q.k * RISE, l = x0 + u0 * (x1 - x0), r = x0 + u1 * (x1 - x0); S([u0, c / H, u1, 1], (l + r) / 2 + dx, y1 - (H - c) / 2, r - l, H - c, 0, ...bk); });
    R.flush(T.gate0, C, fogc);
    const [u0, v0, u1, v1] = J.uv, half = (v1 - v0) / 2;
    Q.forEach((q, i) => {
      if (!q.on && q.t > 1.6) return;
      const cx = x0 + 62 * i + 26.6 + dx;
      for (const [lay, sp, wide, al] of [[0, 1, 1, 1], [1, 1.23, .86, .42]]) for (let n = 0; n < N; n++) {
        const d = END * n / N, e = END * (n + 1) / N, m = (d + e) / 2, tm = tau(m);
        if (q.on ? tm > q.t : tm < q.t || top - d < y0 + RISE * q.k) continue;
        const s = tau(d) * RATE / J.seg - t * RATE * sp / J.seg + i * .377 + lay * .51, a = s - Math.floor(s), b = a + (tau(e) - tau(d)) * RATE / J.seg, u = m / END;
        const w = (46 + 17 * u ** 1.6) * wide * J.wide / 48, k = .9 + .14 * u, edge = q.on ? Math.min(1, (q.t - tm) * 6) : Math.min(1, (tm - q.t) * 6);
        S([u0, v0 + half * a, u1, v0 + half * b], cx, top - m, w, e - d, 0, bk[0] * k, bk[1] * k, bk[2] * k, al * edge, 0, !!((i + lay) & 1));
      }
    });
    const ph = t * 5.2, f = Math.floor(ph), g = ph - f;
    J.pool.forEach((p, i) => { const a = this.pool[i]; if (a < .01) return; const r = this.rc(p.box, dx); S(p.uv[f % 6], ...r, 0, ...bk, a); S(p.uv[(f + 1) % 6], ...r, 0, ...bk, a * g); });
    R.flush(T.spill, C, fogc);
    // 刚开闸：水头前面裹着一团水花
    Q.forEach((q, i) => { const d = V0 * q.t + G * q.t * q.t / 2; if (!q.on || d > END + 20) return; for (let k = 0; k < 5; k++) { const s = 24 + 20 * rnd(i * 5 + k) + d * .1; S(o.X.smoke[(i + k) % o.X.smoke.length], x0 + 62 * i + 26.6 + dx + (k - 2) * 11, top - Math.min(d, END) + 8 * rnd(i + k * 3), s * 1.2, s, k + q.t, .9 * bk[0], .96 * bk[1], .98 * bk[2], .62, .1); } });
    // 水雾从池子里一团团翻上来
    for (let i = 0; i < 20; i++) {
      const wide = i > 5, a = this.pool[+wide]; if (a < .01) continue;
      const c = t * (.2 + .12 * rnd(i * 7)) + rnd(i * 3), u = c - Math.floor(c), n = Math.floor(c), x = wide ? x0 + rnd(i * 11 + n) * (x1 - x0) : x0 + 150.6 + (rnd(i * 11 + n) - .5) * 84, s = 34 + 62 * u;
      S(o.X.smoke[(i + n) % o.X.smoke.length], x + dx + (rnd(i + n * 5) - .5) * 30 * u, 292 + 62 * u, s * 1.35, s, i + u, .86 * bk[0], .92 * bk[1], .95 * bk[2], .26 * a * Math.sin(Math.PI * u), .1);
    }
    R.flush(o.tZ, C, fogc);
  }
  // 河这边：地、电线杆、草；叠上预先烘好的光影（sw = [太阳的影子几成, 角落的暗几成]，一棵树、一座桥塌了，它的影子跟着换）；再是桥、树、农场
  // tide：[画水的, 横坐标 x 那儿淹掉多高]。潮水、洪水盖在地上，栈桥、桩子、树站在水里
  front(C, fogc, nl, blood = 0, tide = null) {
    const R = this.R, S = R.spr, T = this.T, U = [0, 0, 1, 1], k = 1 + .22 * nl, [a, b] = this.sw, N = this.parts.filter(q => q.near);
    // 天气参数在实际绘制时读取，退水后的湿痕只作用于河这边的地。
    let wet;
    if (this.damp) R.op(() => { wet = R.wea.w[1]; R.wea.w[1] = Math.max(wet, this.damp); });
    S(U, ...this.box('near'), 0, k, k, k); R.flush(T.land, C, fogc, T.land_n);
    if (this.damp) R.op(() => { R.wea.w[1] = wet; });
    S(U, ...this.box('near'), 0, a, b, 0); R.flush(T.land_ns, C, fogc);
    if (tide) tide[0]();
    for (const q of N) for (const [uv, r, v] of [[q.sa, q.sar, 1 - q.s.ruin], [q.sb, q.sbr, q.s.ruin]]) if (uv && v > .004) q.n === 'bridge' ? this.slant(uv, r, 200, 0, BR, [a, b, 0], v) : S(uv, ...this.rc(r), 0, a, b, 0, v); R.flush(T.land_ps, C, fogc); for (const q of N) for (const w of q.sp) this.piece(tide && q.n !== 'bridge' && tide[1](q.r[0]) > .5 ? wade(w, tide[1](q.r[0])) : w, k, 1 + .3 * nl, 1 - .16 * blood, 1 - .24 * blood); R.flush(T.land_p, C, fogc);
  }
  // 水面沿道路的纵深倾斜。浪尖跟随判定线，木头和冰块流得慢一些，露出底下的动态水纹。
  surge(C, fogc, sim, yard) {
    this.greenhouse = this.yard ? yard : null;
    const f = sim.fwv;
    if (!f || f.st < 2) return;
    const R = this.R, B = this.J.box, skew = SHX / SHY, out = f.st === 3;
    const x = out ? sim.spawnX + 60 + f.t * 900 : f.x, end = out ? -200 + f.t * 420 : x - 1500;
    const band = (name, start, lo, hi, alpha) => {
      const [l, b, r, t] = B[name], left = Math.max(2, lo, start + l), right = Math.min(hi, start + r);
      if (right <= left) return;
      const y = (b + t) / 2, u = v => (v - start - l) / (r - l);
      R.spr([u(left), 0, u(right), 1], (left + right) / 2 + skew * y, y, right - left, t - b, 0, 1, 1, 1, alpha, 0, false, skew);
    };
    const width = B.flood[2], tx = x * .66, lo = Math.max(2, end + 80), hi = Math.min(sim.spawnX + 100, x - 61);
    for (let u = tx + Math.floor((lo - tx) / width) * width; u < hi; u += width) {
      for (let i = 0; i < 8; i++) band('flood', u, end + 80 + i * 22, Math.min(hi, end + 102 + i * 22), .065 * (i + 1));
      band('flood', u, end + 256, hi, .52);
    }
    R.flush(this.T.flood, C, fogc);
    if (x < sim.spawnX + 274) {
      band('floodf', x, 2, x + B.floodf[2], .9);
      R.flush(this.T.floodf, C, fogc);
    }
  }
  // 逃过来的鼠：q 是画那张片子的参数，x、y 是脚踩着的地方。影子跟丧尸一起投（main.js 的 R.cast），人在影子之后画
  // 有鼠来投奔的那天，从村子那边跑过来（w 他的毛色）；村子没了就不从那儿来。folk：每天逃难来的普通鼠鼠，大小不一，桥炸了以后从河这边的大路来
  refIn(w, folk, who) { const F = this.m.flee, ok = F && this.p < F.until && !this.blown; if (ok || folk && F) this.ref.push({ who, s: 0, path: ok ? F.path : [[1500, 101], [690, 105], F.path[F.path.length - 1]], d: -rr(0, 60), k: rr(-5, 5), w, sp: rr(88, 112), ph: Math.random(), lan: !folk || Math.random() < .4, sc: folk && Math.random() < .25 ? .74 : rr(.92, 1.02) }); }
  // 去拆机枪的：从墙根跑过去，在车头那儿忙一阵，再跑回来
  truckMen(L, S) {
    const exit = S.truckExit ?? WK.T, t = exit - S.truckT;
    if (t <= 0) return;
    const travel = Math.min(4.4, exit * .36);
    S.truckL.forEach((id,j) => {
      const r = S.ratOf(id);
      if (!r) return;
      // 领队走到卡车远端，返程时近端的先走，两只一路不交叉。
      const far = j === 0 && S.truckL.length > 1;
      const leg = Math.min(t, S.truckT) - j * .55, u = clamp(leg / travel);
      if (!u) return;
      const w = r.core || 'x', y = 176 - j * 12, distance = WK.x + (far ? 78 : -26) - 12;
      const fl = u < 1 ? t > exit / 2 : far;
      const x = 12 + distance * u + y / SHY * SHX;
      L.push({id,x,y,c:1,a:clamp(u*9),actor:r,act:u<1?'walk':w==='x'?'look':'dig',who:w,dir:fl?-1:1,coat:r.core?-1:r.coat,light:1.1});
    });
  }
  refs(S) {
    const L=[];
    if(S.truckT>0)this.truckMen(L,S);
    for(const group of [this.ref,this.sq])for(const r of group)if(r.a>0){
      const run=group===this.ref;
      L.push({actor:r,act:run?'run':'walk',who:r.who,gun:run?null:r.gun,x:r.x+walkLag(r.y)*this.off,y:r.y,
        c:depS(r.y)*(run?r.sc:1),a:r.a,dir:r.left?-1:1,coat:r.w,light:run?1.1:1.12});
    }
    return L;
  }
  // 墙后的废土营地，四步长大（12-26 她要的：“后面城镇换成废土风的营地”），用到哪一步装哪一步的图；镜头往左挪了才画后院（菜地、伙房、鸡舍）
  // 后院在的时候，营地那张从左边裁掉五十格：那一条后院的图里也有，留着的话没开田也露着半辆推车
  // 同一块坡面分开拍摄。颜色、阴影和夜间遮光始终使用同一组地块。
  grounds(C) {
    if (!this.yard) return ['camp'];
    return C[0] - 1/C[2] < this.J.box.yard[0] - 146 ? ['west','yard','camp'] : ['yard','camp'];
  }
  tb(n) { const [x, y, w, h] = this.box(n), c = n === 'camp' && this.yard ? 52 : 0; return [[c / w, 0, 1, 1], x + c / 2, y, w - c, h]; }
  // 小营地升级（was：换下来的那套图，k 融到几成）：新图叠在旧图上慢慢显出来，影子和灯先暗下去再亮起来
  half(n, q) { const w = n === 'camp' && this.was; return w ? [w.k < .5 ? w.t[q] : this.T[n + q], Math.abs(1 - 2 * w.k)] : [this.T[n + q], 1]; }
  town(C, fogc, ground) { const R = this.R; for (const n of this.grounds(C)) { const w = n === 'camp' && this.was; if (w) { R.spr(...this.tb(n), 0, .94, .94, .96); R.flush(w.t[''], C, fogc, w.t._n); } R.spr(...this.tb(n), 0, .94, .94, .96, w ? w.k : 1); R.flush(this.T[n], C, fogc, this.T[n + '_n']); const [s, v] = this.half(n, '_s'); R.spr(...this.tb(n), 0, ...this.sw.map(q => q * v), 0); R.flush(s, C, fogc); if (n === 'yard') ground(this.sw); } }
  wall(C, fogc, H) { const R = this.R, S = R.spr, U = [0, 0, 1, 1]; S(U, ...this.box('wall_face')); R.flush(this.T.wall_face, C, fogc, this.T.wall_face_n, H); S(U, ...this.box('wall_face'), 0, ...this.sw, 0); R.flush(this.T.wall_face_s, C, fogc, this.T.wall_face_n, H); const b = this.box('wall_top', H), w = this.wasTop, v = w ? Math.abs(1 - 2 * w.k) : 1; S(U, ...b); if (w) { R.flush(w.t.wall_top, C, fogc, w.t.wall_top_n); S(U, ...b, 0, 1, 1, 1, w.k); } R.flush(this.T.wall_top, C, fogc, this.T.wall_top_n); S(U, ...b, 0, ...this.sw.map(q => q * v), 0); R.flush(w && w.k < .5 ? w.t.wall_top_s : this.T.wall_top_s, C, fogc); }
  // 刚画完的那只鼠，被墙头上比他近的东西挡着的地方，照墙头图再盖一遍。q 是 walltop.js 的 Deep.hit 给的
  cover(C, fogc, H, q) { if (!q || !this.T.wall_top) return; const R = this.R, T = this.T, [x0, y0, x1, y1, ...n] = q, [x, y, w, h] = this.box('wall_top', H), l = x - w / 2, t = y + h / 2, U = [(x0 - l) / w, (t - y1 - H) / h, (x1 - l) / w, (t - y0 - H) / h], B = [(x0 + x1) / 2, (y0 + y1) / 2 + H, x1 - x0, y1 - y0]; R.spr(U, ...B); R.flush(T.wall_top, C, fogc, T.wall_top_n, 0, n); R.spr(U, ...B, 0, ...this.sw, 0); R.flush(T.wall_top_s, C, fogc, null, 0, n); }
  // 自己发光的：窗户、火。对岸的先亮，再让河这边的地、桥、树挡一遍，近处的土坡不透亮
  glowFar(C, fogc, nl, X, tZ, time) {
    const R = this.R, [x, y, w, h] = this.box('near'), t = y + h / 2, y0 = 160;
    if (!this.shine(C, fogc, nl, X, tZ, time, 0)) return;
    R.add(0);
    R.spr([0, 0, 1, (t - y0) / h], x, (t + y0) / 2, w, t - y0, 0, 0, 0, 0); R.flush(this.T.land, C, fogc);
    for (const q of this.parts) if (q.near) for (const p of q.sp) this.piece(p, 0, 0); R.flush(this.T.land_p, C, fogc);
    R.add(1);
  }
  // near：1 河这边的，0 对岸的。返回画了东西没有
  shine(C, fogc, nl, X, tZ, time, near) {
    const R = this.R, S = R.spr, T = this.T; let any = 0;
    for (const q of this.parts) if (!!q.near === !!near && q.s.light > .02) { const k = nl * 1.15 * q.s.light; for (const w of q.sp) if (w.e) { const b = this.rc(w.er, w.l * this.off), v = k * this.vis(b[0], b[1], b[3] * 1.3); if (v < .01) continue; any = 1; w.sl ? this.slant(w.e, w.er, 200, 0, BR, [v, v, v]) : S(w.e, ...b, 0, v, v, v); } } R.flush(T.land_e, C, fogc);
    const dk = .55 + .45 * nl; for (let n = 0; n < this.parts.length; n++) { const q = this.parts[n]; if (!!q.near !== !!near) continue; const b0 = q.s.burn, rest = q.n[0] === 't' || q.n === 'bridge' ? 0 : clamp((this.p - q.f - .5) * 4) * .34 * (.25 + .75 * nl); if (b0 < .02 && rest < .02) continue; any = 1;
      q.fire.forEach((f, i) => { const b = Math.max(b0, (i + n) % 4 === 0 ? rest : 0); if (b < .02) return; const c = depS(q.r[1] + 24), h = clamp(f[2] / 26, .55, 1.7), fx = f[0] + f[3] * this.off; S(X.glow, fx, f[1] + 2, 120 * h * c, 84 * h * c, 0, .34 * b, .12 * b, .025 * b);
        for (let k = 0; k < 4; k++) { const e = rnd(i * 7 + k * 3 + n), s = h * c * (.42 + .75 * e) * (.6 + .5 * b) * (.86 + .2 * Math.sin(time * (4 + 3 * e) + i * 3 + k)), x = fx + (rnd(i * 5 + k * 11) - .5) * 34 * c * h, y = f[1] - 7 * c + (rnd(i * 3 + k * 7) - .5) * 16 * c * h; S(X.flame[((time * 12 + i * 3.7 + k * 2.3) % 8) | 0], x, y + 15 * s, 30 * s, 48 * s, 0, .46 * b * dk, .33 * b * dk, .24 * b * dk, 1, 0, (i + k) & 1); } }); }
    R.flush(tZ, C, fogc); return any;
  }
  glow(C, fogc, H, nl, X, tZ, time) {
    const R = this.R, S = R.spr, T = this.T, U = [0, 0, 1, 1];
    this.shine(C, fogc, nl, X, tZ, time, 1);
    for (const r of this.ref) if (r.lan && r.a > 0) { const c = depS(r.y), x = r.x + walkLag(r.y) * this.off; S(X.glow, x - 7 * c, r.y + 17 * c, 30 * c, 30 * c, 0, .8 * nl * r.a, .5 * nl * r.a, .2 * nl * r.a); S(X.soft, x - 7 * c, r.y + 17 * c, 4.4 * c, 6 * c, 0, r.a, .8 * r.a, .5 * r.a); }
    R.flush(tZ, C, fogc);
    // 营地、城墙挡住后面的亮光，再加上它们自己的灯
    R.add(0); for (const n of this.grounds(C)) { S(...this.tb(n), 0, 0, 0, 0); R.flush(T[n], C, fogc); } R.add(1); for (const n of this.grounds(C)) { const [e, v] = this.half(n, '_e'), q = nl * .95 * v; S(...this.tb(n), 0, q, q, q); R.flush(e, C, fogc); }
    if (this.greenhouse && nl > .02) {
      const yard = this.greenhouse, v = nl * yard.sim.pwK('shop');
      if (v > .01) {
        yard.gj.p.forEach((q, i) => { if (yard.isO(i)) S(q.uv, ...this.rc(q.b), 0, v, v, v); });
        R.flush(T.yard_g_e, C, fogc);
      }
    }
    for (const A of new Set(this.lit.map(q => q[0].A))) { const L = this.lit.filter(q => q[0].A === A), dr = k => { for (const [f, x, y] of L) { const [ox, oy, w, h] = f.o; S(f, x + w / 2 - ox, y + oy - h / 2, w, h, 0, k, k, k); } }; R.add(0); dr(0); R.flush(A.t, C, fogc); R.add(1); dr(nl); R.flush(A.e, C, fogc); }
    if (this.posts && nl > .02) { R.add(1); for (const p of this.posts) if (p.on && !p.hid) { const v = nl * p.on; S(X.glow, p.bx, p.by, 54, 54, 0, .5 * v, .33 * v, .16 * v); const q = p.bg ? 7 : 9; S(X.soft, p.bx, p.by, q, q, 0, 1.1 * v, .92 * v, .62 * v); } R.flush(tZ, C, fogc); }
    for (const [x, y] of this.hearths || []) { const dk = .5 + .5 * nl; R.add(1); S(X.glow, x, y + 8, 96, 70, 0, .34 * dk, .13 * dk, .03 * dk); for (let k = 0; k < 3; k++) { const e = rnd(k * 7 + 3), s = (.36 + .2 * e) * (.9 + .16 * Math.sin(time * (5 + 3 * e) + k * 2)); S(X.flame[((time * 12 + k * 2.7) % 8) | 0], x + (k - 1) * 5, y + 6 + 17 * s, 26 * s, 48 * s, 0, .5 * dk, .36 * dk, .25 * dk, 1, 0, k & 1); } R.flush(tZ, C, fogc); }
    R.add(0); S(U, ...this.box('wall_face'), 0, 0, 0, 0); R.flush(T.wall_face, C, fogc, T.wall_face_n, H); S(U, ...this.box('wall_top', H), 0, 0, 0, 0); R.flush(T.wall_top, C, fogc); R.add(1); S(U, ...this.box('wall_top', H), 0, nl, nl, nl); R.flush(T.wall_top_e, C, fogc);
    if (T.wall_face_e && nl > .01) { S(U, ...this.box('wall_face'), 0, nl, nl, nl); R.flush(T.wall_face_e, C, fogc); }
  }
  lights(A, nl, time, soft) {
    // 路灯：脚下一大片匀的，照得见路；灯杆跟前再亮一点
    if (this.posts && nl > .02) for (const p of this.posts) if (p.on) { const v = nl * p.on * (p.hid ? .4 : 1), x = p.x + (p.bx - p.x) * 1.6; A(x, p.y - 6, 150, [1, .78, .5], .62 * v, .62, soft); A(x, p.y + 4, 120, [1, .74, .42], .5 * v, .7); }
    if (this.yard) { A(-1330, 440, 170, [1, .74, .42], .7 * nl); A(-1150, 455, 130, [1, .7, .4], .4 * nl); for (const [f, x, y] of this.lit) if (f.o[2] > 70) A(x, y + 18, Math.min(190, 60 + f.o[2] * .55), [1, .74, .42], .62 * nl); for (const [x, y] of this.hearths || []) { A(x, y + 14, 215, [1, .54, .22], 1.3 * nl * (1 + .1 * Math.sin(time * 9) + .07 * Math.sin(time * 23))); } }
    for (const q of this.parts) { const [x, y, w] = this.rc(q.r, q.l * this.off), b = q.s.burn, r = q.n[0] === 't' || q.n === 'bridge' ? 0 : clamp((this.p - q.f - .5) * 4) * .3 * nl; if (b > .02 || r > .02) { const k = Math.max(b, r) * (1 + .13 * Math.sin(time * 9 + x) + .1 * Math.sin(time * 23 + x)); A(x, y - 14, Math.max(90, w * .8), [1, .45, .14], 2.3 * k, .5); A(x, y - 40, Math.max(150, w * 1.3), [1, .42, .13], .8 * k, .42); } }
    for (const r of this.ref) if (r.lan && r.a > 0) { const c = depS(r.y); A(r.x + walkLag(r.y) * this.off - 7 * c, r.y + 14 * c, 80 * c, [1, .68, .34], .95 * nl * r.a); }
  }
}
