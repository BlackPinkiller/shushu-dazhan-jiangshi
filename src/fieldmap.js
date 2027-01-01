// 地图上的小队：头像一步步走，天黑扎营，搜屋子打手电，碰上了就交火。照 journey.js 的 acts 画，哪件事做到哪一步就画到哪一步。
// 画的单位跟地图标记一样大（uimap.js 的 --ix/--iy 那一档），路线、地名先折成这个单位再摆，窗口怎么拉头像都是圆的
import { S, AS, FR, SZ, K, R, st, clamp, headUrl } from './uikit.js'; import { actAt } from './journey.js'; import { MAPID } from './realm.js'; import { aboard } from './industry.js';
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = v => { v = cl(v); return v * v * (3 - 2 * v); }, hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/* ---- 小画：都在 fsheet 一张上。画布用到哪样才切哪样；日志、标记直接拿整张图对准那一格，不用等 ---- */
let sheet, pic0;
export const loadInk = () => sheet ||= new Promise(ok => { const I = new Image(); I.onload = () => { pic0 = I; I.decode().catch(() => { }).then(ok); }; I.onerror = () => { sheet = null; ok(); }; I.src = AS.fsheet; });
const cut = new Map(), ink = n => { let c = cut.get(n); if (c || !pic0 || !FR[n]) return c; const [x, y, w, h] = FR[n]; c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(pic0, x, y, w, h, 0, 0, w, h); cut.set(n, c); return c; };
const at0 = n => { const [x, y, w, h] = FR[n], [W, H] = SZ.fsheet; return `url(${AS.fsheet}) ${x / (W - w) * 100}% ${y / (H - h) * 100}%/${W / w * 100}% ${H / h * 100}% no-repeat`; };
export const inkPic = n => FR[n] ? `<u class="ik" style="background:${at0(n)};aspect-ratio:${FR[n][2]}/${FR[n][3]}"></u>` : '';
const styles = () => {
  const e = document.createElement('style'); e.textContent = `.mp{--sk:${at0('seek')};--lp:${at0('loop')}}.jr{--sw:${at0('swash')}}` + ['camp', 'hide', 'look', 'find', 'climb', 'heal', 'deal'].map(a => `.nod.${a}{--i:${at0('k_' + a)}}`).join('') + `.nod.fight{--i:${at0('r_fight')}}.nod.walk{--i:${at0('k_walkl')},${at0('k_walkr')}}` + ['can', 'shell', 'pack'].map((k, i) => `.sup span:nth-child(${i + 1}){--o:${at0('u_' + k + 0)};--f:${at0('u_' + k + 1)}}`).join('');
  document.head.append(e); loadInk().then(() => { const c = ink('patch'); if (c) e.textContent += `.jr{--pt:url(${c.toDataURL()})}`; });
};
const pics = new Map(), pic = u => { if (!u) return null; let i = pics.get(u); if (!i) { pics.set(u, i = new Image()); i.src = u; if (pics.size > 90) pics.delete(pics.keys().next().value); } return i.complete && i.naturalWidth ? i : null; };
// 地图上哪儿是水：纸发黄，河和海偏灰蓝，缩成小图比着纸色认。没读好之前当全是地
let sea = null;
const loadSea = () => { if (sea) return; sea = () => 0; const I = new Image(); I.onload = () => { const W = 160, H = 92, c = document.createElement('canvas'); c.width = W; c.height = H; const p = c.getContext('2d', { willReadFrequently: true }); p.imageSmoothingQuality = 'high'; p.drawImage(I, 0, 0, W, H); const d = p.getImageData(0, 0, W, H).data, D = []; for (let i = 0; i < d.length; i += 4) D.push(d[i + 2] - d[i]); const m = [...D].sort((a, b) => a - b)[D.length >> 1] * .42, w = D.map((v, i) => +(v > m && d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] > 264)); sea = (x, y) => w[cl(Math.round(y / 900 * H), 0, H - 1) * W + cl(Math.round(x / 1600 * W), 0, W - 1)]; }; I.src = AS[MAPID === 'bay' ? 'mapp' : 'mapp_' + MAPID]; };
/* ---- 路 ---- */
const spline = P => { const o = [P[0]], n = P.length, p = i => i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i]; for (let i = 0; i < n - 1; i++) for (let k = 1; k <= 14; k++) { const t = k / 14; o.push([0, 1].map(j => { const a = p(i - 1)[j], b = p(i)[j], c = p(i + 1)[j], d = p(i + 2)[j]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); } return o; };
const road = P => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { len: D[D.length - 1], at(d) { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const t = (d - D[i - 1]) / (D[i] - D[i - 1] || 1), a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; } }; };
// 近道：去掉绕得最远的那个弯
const shortcut = P => { if (P.length < 3) return P; let b = 0, k = 1; for (let i = 1; i < P.length - 1; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) - Math.hypot(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1]); if (d > b) { b = d; k = i; } } return P.filter((_, i) => i !== k); };
/* ---- 站位 ---- */
const ZONE = [[[-70, -54], [-28, -61], [-48, -58]], [[-74, -11], [-32, -5], [-54, -8]], [[74, -11], [32, -5], [52, -8]], [[66, -55], [24, -61], [46, -58]], [[-112, -40], [-104, -66], [-108, -52]], [[112, -40], [104, -66], [108, -52]],
  [[-14, -96], [12, -92], [0, -104]], [[-76, -92], [-52, -100], [-66, -86]], [[74, -92], [52, -101], [66, -86]], [[-146, -20], [-142, -46], [-150, -34]], [[146, -20], [142, -46], [150, -34]], [[-34, -134], [30, -132], [0, -138]]], PER = [3.4, 4.1, 3.8, 3.1, 3.6, 4.3, 3.7, 4.4, 3.3, 3.9, 4.2, 3.5];
const arc = (n, r, a, b) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? mix(a, b, i / (n - 1)) : (a + b) / 2; return [Math.cos(t) * r, Math.sin(t) * r * .86]; });
const PREF = { walk: 'udrl', camp: 'urdl', hide: 'drlu', look: 'dlur', find: 'rlud', climb: 'rlud', fight: 'ulrd', heal: 'rlud', deal: 'lrud' };
const PERM = [[], [[0]]]; const perms = n => { if (!PERM[n]) { const o = [], f = (a, r) => r.length ? r.forEach((x, i) => f([...a, x], [...r.slice(0, i), ...r.slice(i + 1)])) : o.push(a); f([], [...Array(n).keys()]); PERM[n] = o; } return PERM[n]; };
// 走路：有起步、有收脚，不会闪过去
const steer = (q, max, acc, dt) => { if (!dt) return; const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy), v = d < .4 ? 0 : Math.min(max, d * 3.2), wx = d ? dx / d * v : 0, wy = d ? dy / d * v : 0, ex = wx - q.vx, ey = wy - q.vy, e = Math.hypot(ex, ey), m = e ? Math.min(1, acc * dt / e) : 0; q.vx += ex * m; q.vy += ey * m; q.x += q.vx * dt; q.y += q.vy * dt; };
const N = 7, MOST = 12;        // 一队最多九只，加上路上找回来的
const HEAL = [[0, 6], [42, 2], [-42, -2], [-2, -38], [-46, -40], [44, -40], [-84, -20], [84, -20], [22, -76], [-24, -78], [-66, -76], [64, -76]], DEAL = [[-66, -30], [66, -28], [-34, -52], [36, -52], [0, -62], [-96, -6], [98, -4], [-74, -66], [76, -64], [0, -98], [-37, -90], [39, -90]];
let g, NT = 0, FONT = 'SDPen,KaiTi,STKaiti,serif';
/* ---- 画一样东西 ---- */
const dyed = new Map(), dye = (n, nt) => { const I = ink(n), q = Math.round(nt * 8); if (!q || !I) return I; const k = n + q; if (dyed.has(k)) return dyed.get(k); const c = document.createElement('canvas'); c.width = I.width; c.height = I.height; const p = c.getContext('2d'); p.drawImage(I, 0, 0); p.globalCompositeOperation = 'source-atop'; p.fillStyle = `rgba(16,24,52,${.46 * q / 8})`; p.fillRect(0, 0, c.width, c.height); dyed.set(k, c); return c; };
const spr = (n, x, y, w, o = {}) => { const I = o.lit ? ink(n) : dye(n, NT); if (!I) return; const h = w * I.height / I.width; g.save(); g.globalAlpha = o.a ?? 1; g.translate(x, y); if (o.r) g.rotate(o.r); if (o.sx || o.sy) g.scale(o.sx || 1, o.sy || 1); g.drawImage(I, -w * (o.ax ?? .5), -h * (o.ay ?? .5), w, h); g.restore(); };
const foe = (x, y, s, a = 1, i = 0, r = 0) => spr('foe' + i % 3, x, y, s * 2.7, { a, lit: 1, r });
const room = (x, y, r, a) => { g.save(); g.globalAlpha = a; const d = g.createRadialGradient(x, y, 8, x, y, r); d.addColorStop(0, 'rgba(26,18,10,.6)'); d.addColorStop(.62, 'rgba(26,18,10,.48)'); d.addColorStop(1, 'rgba(26,18,10,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const zz = (x, y, tm, k = 0) => { g.save(); g.font = `700 17px ${FONT}`; g.fillStyle = '#f3e6c8'; for (let i = 0; i < 3; i++) { const q = (tm * .32 + i / 3 + k) % 1; g.globalAlpha = .85 * Math.sin(q * Math.PI); g.save(); g.translate(x + q * 15 + Math.sin(q * 7 + i) * 2, y - q * 30); g.scale(.6 + q * .6, .6 + q * .6); g.fillText('z', 0, 0); g.restore(); } g.restore(); };
const glow = (x, y, r, f) => { g.save(); g.globalCompositeOperation = 'lighter'; const d = g.createRadialGradient(x, y, 2, x, y, r); d.addColorStop(0, `rgba(255,176,82,${.55 * f})`); d.addColorStop(.4, `rgba(255,140,52,${.22 * f})`); d.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const nine = (I, x, y, w, h, b) => { const W = I.width, H = I.height, c = W / 5; for (const [sx, sw, dx, dw] of [[0, c, x, b], [c, W - 2 * c, x + b, w - 2 * b], [W - c, c, x + w - b, b]]) for (const [sy, sh, dy, dh] of [[0, c, y, b], [c, H - 2 * c, y + b, h - 2 * b], [H - c, c, y + h - b, b]]) g.drawImage(I, sx, sy, sw, sh, dx, dy, dw, dh); };
const ico = (a, tm) => { const I = (n, o = {}) => spr(n, o.x || 0, o.y || 0, 27, { ...o, lit: 1 }), s = Math.sin;
  if (a === 'walk') { const q = tm * 1.7 % 2, up = k => Math.max(0, s((q - k) * Math.PI)); I('k_walkl', { y: -3.2 * up(0), a: 1 - .35 * up(0) }); I('k_walkr', { y: -3.2 * up(1), a: 1 - .35 * up(1) }); }
  else if (a === 'camp') I('k_camp', { ay: .86, y: 9.7, sy: 1 + .045 * s(tm * 1.9), sx: 1 - .02 * s(tm * 1.9) });
  else if (a === 'hide') I('k_hide', { sy: 1 - .8 * Math.max(0, 1 - Math.abs(tm * .5 % 1 - .5) * 18) });
  else if (a === 'look') I('k_look', { x: 2.2 * s(tm * 1.3), r: .07 * s(tm * 1.3) });
  else if (a === 'find') I('k_find', { x: 2 * Math.cos(tm * 2.2), y: 2 * s(tm * 2.2) });
  else if (a === 'climb') I('k_climb', { ay: .1, y: -10.8, r: .12 * s(tm * 2) });
  else if (a === 'fight') { const q = tm * 2.6 % 1, k = q < .35 ? s(q / .35 * Math.PI * 3) * (1 - q / .35) : 0; I('r_fight', { x: k * 1.6, r: k * .09 }); }
  else if (a === 'deal') I('k_deal', { r: .09 * s(tm * 1.8) });
  else I('k_heal', { r: .16 * s(tm * 2.4) }); };
/* ---- 一支小队 ---- */
class Crew {
  constructor(q, env) {
    this.G = q.G; this.env = env; this.L = []; for (const m of q.G.team) this.add(m.id, m.n, m.job); this.A = this.L; this.z = 1;
    this.pops = []; this.FP = []; this.B = { x: 0, y: 0, n: -1, s: '' }; this.fresh = 1; this.n = -1; this.TB = this.RB = this.FB = this.RM = this.BM = 0; this.herd = null;
  }
  add(id, n, job, r) { const i = this.L.length; this.L.push({ id, n, job, r, u: headUrl(r || id), x: 0, y: 0, vx: 0, vy: 0, f: 0, o: 1, to: 1, s: i, d: i * 6, ph: i, b: 0 }); return this.L[i]; }
  // 路线、地点折成画的单位。窗口变了重来
  lay(q) { const { F, route, spot } = this.env, sc = ([x, y]) => [x * F[0], y * F[1]]; let P = route(q).map(sc); if (P.length < 20) { if (this.G.cut) P = shortcut(P); P = spline(P); } this.way = road(P); this.C = sc(spot(q.pl)); this.key = F.join(); this.fresh = 1; }
  at(u) { return this.way.at(u * this.way.len); }
  seat(Z, fix, no) { let b = null; const A = this.A;
    // 七只往上不一种种排了，谁离哪个位子最近谁先坐
    if (A.length > 6) { const P = [], U = new Set(), T = new Set(); for (const i in fix) { A[i].s = fix[i]; U.add(+i); T.add(fix[i]); } A.forEach((v, i) => U.has(i) || Z.forEach((z, j) => j < A.length && !T.has(j) && P.push([(v.x - z[0]) ** 2 + (v.y - z[1]) ** 2, i, j]))); for (const [, i, j] of P.sort((a, b) => a[0] - b[0])) if (!U.has(i) && !T.has(j)) { A[i].s = j; U.add(i); T.add(j); } return; }
    for (const p of perms(A.length)) { let c = 0; for (const i in fix) if (p[i] !== fix[i]) c = 1e9; if (c) continue; for (let i = 0; i < p.length; i++) c += (A[i].x - Z[p[i]][0]) ** 2 + (A[i].y - Z[p[i]][1]) ** 2 + (no?.(i, p[i]) ? 1e7 : 0); if (!b || c < b.c) b = { c, p }; } b?.p.forEach((s, i) => { A[i].s = s; }); }
  // 扎营的地方：路边找一块，不在水里、不压地名，离路近的先挑
  pitch(x, y, W) {
    const { F, H, names } = this.env, key = [x, y, names.length].map(Math.round).join(); if (this.pk === key) return this.pz; let b = null;
    for (const up of [1, 0]) for (const dx of [0, -46, 46, -92, 92, -140, 140]) {
      const X = clamp(x + 2 + dx, 120, W - 130), Y = up ? y - 76 : y + 78; let c = Math.abs(dx) * .7 + (up ? 0 : 46) + (Y < 74 || Y > H - 84 ? 900 : 0); for (const [a, b] of [[-52, 34], [-14, 40], [26, 30], [48, 18], [82, 12], [16, -6]]) c += 110 * sea((X + a) / F[0], (Y + b) / F[1]);
      for (const q of names) { const ox = Math.min(X + 100, q[0] + q[2]) - Math.max(X - 66, q[0]), oy = Math.min(Y + 42, q[1] + q[3]) - Math.max(Y - 44, q[1]); if (ox > 0 && oy > 0) c += ox * oy * .05 * q[4]; } if (!b || c < b.c) b = { c, z: [X, Y] };
    }
    this.pk = key; return this.pz = b.z;
  }
  // 签子自己找不挡地名、不挡头像的一边
  side(e, w, wall, V) {
    const { W, H, names } = this.env, x0 = Math.min(...V.map(q => q[0])) - 22, x1 = Math.max(...V.map(q => q[0])) + 22, y0 = Math.min(...V.map(q => q[1])) - 22, y1 = Math.max(...V.map(q => q[1])) + 22, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, B = this.B; let b = null;
    for (const [i, d] of [...PREF[e.a]].entries()) for (const sh of d === 'u' || d === 'd' ? [0, -70, 70, -130, 130] : [0, -34, 34]) for (const far of [0, 30, 60]) {
      const x = d === 'r' ? x1 + 30 + far : d === 'l' ? x0 - w - 12 - far : mx - w / 2 + 10 + sh, y = d === 'u' ? y0 - 32 - far : d === 'd' ? y1 + 30 + far : my + sh, id = d + sh + '.' + far; let c = i * 160 + Math.abs(sh) * 2 + far * 3 + (B.n === this.n && B.s === id ? -900 : 0);
      if (x < 30 || x + w > W - 24 || y < 40 || y > H - 46) c += 9999; for (const q of names.concat(wall)) { const ox = Math.min(x + w, q[0] + q[2]) - Math.max(x - 20, q[0]), oy = Math.min(y + 20, q[1] + q[3]) - Math.max(y - 20, q[1]); if (ox > 0 && oy > 0) c += ox * oy * q[4]; } if (!b || c < b.c) b = { x, y, c, s: id };
    } return b;
  }
  tell(p) { this.pops.push({ ...p, v: this.L.find(v => v.n === p.w) || this.A[0], t: performance.now() / 1000 + (p.late || 0) }); }
  // 谁受着伤、谁走散了，照战报说到哪儿算
  state(h) { const H = new Set(), X = new Set(); for (const e of this.G.log) { if (!(e.t <= h)) continue; if (e.hurt) H.add(e.hurt); if (e.k === 'rest') H.delete(e.who); if (e.lost) X.add(e.lost); }
    // 走散的留在丢了他的地方，找回来的从那地点里头出来，跟着队伍回家
    for (const m of this.G.met || []) if (m.f && m.t <= h && !this.L.some(v => v.id === m.id)) { const r = S.lostL.find(o => o.r.id === m.id)?.r || R(m.id); if (!r || this.L.length >= MOST) continue; Object.assign(this.add(m.id, r.n, r.job === '医疗' ? 'med' : '', r), { x: this.C[0], y: this.C[1] - 6, o: 0 }); if (!m.w) (this.sore ||= new Set()).add(r.n); }
    for (const n of this.sore || []) H.add(n);
    this.hurt = H; this.lost = X; const A = this.L.filter(v => !X.has(v.n)); if (A.length && A.length !== this.A.length) { this.A = A; this.n = -1; } }
  // 丢了他的那一刻在哪儿
  gone(v) { const G = this.G, e = G.log.find(e => e.lost === v.n), a = G.acts[actAt(G.acts, e.t)]; if (a.at === 'in') return [this.C[0] + 64, this.C[1] + 26]; const [x, y, f] = this.at(a.u[0]), s = Math.cos(f) >= 0 ? 1 : -1; return [x - Math.sin(f) * 86 * s, y - 14 + Math.cos(f) * 86 * s]; }
  draw(q, h, tm, dt, name) {
    const { G, env, B } = this, W = env.W, n = actAt(G.acts, h), e = G.acts[n]; if (!e || !this.L.length) return; if (this.key !== env.F.join()) this.lay(q); this.state(h); const A = this.A;
    const c = h - e.t, k = cl(c / (e.h || 1)), u = mix(e.u[0], e.u[1], k), a = e.a, back = !!e.back, C = this.C, sph = env.sph, real = c * sph, dur = e.h * sph, rail = !!G.rail && aboard(q.pl, u), kit = G.p?.kit || {}, [px, py, dir] = this.at(u), log = G.log, inn = e.at === 'in', m = A.length, len = this.way.len, many = m > 6, zt = many ? Math.max(.8, 1.02 - (m - 6) * .055) : 1, core = many ? m < 8 ? 1 : m < 9 ? 2 : m < 11 ? 3 : 4 : 0, FR_ = many ? core < 2 ? 35 : 43 + core * 1.6 : m > 4 ? 35 : 29;
    this.z = this.fresh ? zt : this.z + (zt - this.z) * (1 - Math.exp(-dt * 4));
    // 七只往上并成两列走，不然队伍拖得太长
    const file = (d, j) => { const [x, y, f] = this.at(d), w = many ? j % 2 ? 11 : -11 : 0; return [x - Math.sin(f) * w, y - 17 + Math.cos(f) * w]; };
    const HI = A.map((v, i) => this.hurt.has(v.n) ? i : -1).filter(i => i >= 0); let far = u; for (let i = 0; i <= n; i++) far = Math.max(far, G.acts[i].u[0], i < n ? G.acts[i].u[1] : u); const nt = NT;
    g.save(); g.strokeStyle = nt > .5 ? '#e9d8b0' : '#7d2c1c'; g.globalAlpha = .85; g.lineWidth = 3; g.setLineDash([9, 8]); g.lineCap = 'round'; g.beginPath(); const K_ = Math.max(12, Math.round(far * len / 9)); for (let i = 0; i <= K_; i++) { const [x, y] = this.at(far * i / K_); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
    /* ---- 站位 ---- */
    const camp = a === 'camp' && !e.in || a !== 'camp' && e.camp && !e.in, ent = n !== this.n, wall = []; let Z, fix = {}, no, max = 62, box = null, X = 0, Y = 0, cx = px, cy = py - 14;
    if (camp) { [X, Y] = inn ? C[1] > 178 ? [C[0] - 40, C[1] - 80] : [C[0] - 30, C[1] + 118] : this.pitch(px, py, W); cx = X; cy = Y; }
    if (a === 'walk') { const s = back ? 1 : -1; let d = 0; Z = A.map((_, j) => { if (j) d += many ? 20 : j >= m - HI.length ? 38 : 29; return file(u + s * d / len, j); }); HI.forEach((i, j) => { fix[i] = m - HI.length + j; }); max = 66; }
    else if (a === 'camp' && e.in) { const o = m - 1 || 1, sp = Math.min(37, 124 / Math.max(1, o - 1)); Z = A.map((_, j) => j < m - 1 || m < 2 ? many ? [C[0] - 78 + j % 5 * 34 + (j / 5 | 0) * 17, C[1] - 55 - (j / 5 | 0) * 33] : [C[0] - 54 - Math.max(0, o - 3) * 9 + j * sp, C[1] - (j % 2 ? 52 : 59)] : [C[0] + 70, C[1] - 22]); wall.push([C[0] - 86, C[1] - (many ? 126 : 92), 180, many ? 126 : 92, 3]); max = 40; }
    else if (a === 'camp') {
      const awake = e.open || !kit.tent; if (awake) { Z = (m > 5 ? [...arc(5, 47, -1.25, 2.05), ...arc(m - 5, 82, -1.05, 1.75)] : arc(m, 47, -1.25, 2.05)).map(([x, y]) => [X + 48 + x, Y + 12 + y]); wall.push([X - 62, Y - (m > 5 ? 74 : 44), m > 5 ? 214 : 178, m > 5 ? 166 : 110, 4]); }
      else { Z = A.map((_, j) => j < m - 1 ? this.TB >= 1 ? [X - 20 + j * 5, Y + 10, 0] : [X - 30 + j % 4 * 33, Y + 40 + (j % 2) * 6 + (j / 4 | 0) * 30] : [X + 80, Y + 6]); wall.push(e.ring ? [X - 84, Y - 58, 200, 136, 4] : [X - 62, Y - 44, 166, 90, 4]); box = [[X + 80, Y + 6]]; }
      max = 40;
    }
    else if (a === 'hide') {
      const t = [Math.cos(dir), Math.sin(dir)], v = [-t[1], t[0]]; if (ent || !this.lee) { let b = null; for (const s of v[1] >= 0 ? [1, -1] : [-1, 1]) { let c = s * v[1] > 0 ? 0 : 60; for (let j = -1.5; j < 2; j++) { const x = px + t[0] * j * 38 + v[0] * s * 58, y = py + t[1] * j * 38 + v[1] * s * 58; if (x < 40 || x > W - 40 || y < 60 || y > env.H - 50) c += 500; for (const q of env.names) if (x > q[0] - 18 && x < q[0] + q[2] + 18 && y > q[1] - 18 && y < q[1] + q[3] + 18) c += 90; } if (!b || c < b.c) b = { c, s }; } this.lee = b.s; }
      const s = this.lee; Z = A.map((_, j) => { if (rail) return file(u + (back ? 1 : -1) * j * (many ? 20 : 29) / len, j); const w = many ? ((j >> 1) - (Math.ceil(m / 2) - 1) / 2) * 36 : (j - (m - 1) / 2) * 36, z = 60 + Math.sin(j * 1.7) * 4 + (many && j % 2 ? 32 : 0); return [px + t[0] * w + v[0] * s * z, py + t[1] * w + v[1] * s * z, .72]; }); wall.push([px - 110, py - 90, 220, 170, 1]);
    }
    else if (a === 'look') { Z = A.map((_, j) => { if (!j) return [C[0] - 72, C[1] - 62]; return file(1 - (98 + (j - 1) * (many ? 20 : 35)) / len, j); }); fix = { 0: 0 }; }
    else if (a === 'find' || a === 'climb') {
      const rope = a === 'climb' ? Math.max(0, A.findIndex(v => v.n === G.w?.climb)) : -1, up = cl((k - .24) * 2.2); Z = A.map((_, j) => { if (rope >= 0 && j === 3 % m) return [C[0] + 62, C[1] + mix(4, -62, up)]; const O = ZONE[j % MOST], v = tm / PER[j % MOST] + j * .37; return [C[0] + O[Math.floor(v) % 3][0], C[1] + O[Math.floor(v) % 3][1]]; });
      if (rope >= 0) fix = { [rope]: 3 % m }; max = rope >= 0 ? 40 : 38; box = [[C[0] - (m > 9 ? 146 : m > 4 ? 108 : 72), C[1] - (many ? 96 : 60)], [C[0] + (m > 10 ? 146 : m > 5 ? 108 : 74), C[1] - 6]];
    }
    else if (a === 'fight') { if (camp) { cx = X + 96; cy = Y + 6; } else if (inn) { cx = C[0] - 34; cy = C[1] - 14; } Z = m < 2 ? [[cx, cy]] : m < 4 ? arc(m, 24, -2.4, 1.4).map(([x, y]) => [cx + x, cy + y]) : many ? Array.from({ length: m }, (_, i) => { const n = i < core ? core : m - core, t = (i < core ? i : i - core) * TAU / n + (i < core ? .3 : .3 + Math.PI / n), r = i < core ? core < 2 ? 0 : 8 + core * 3.6 : FR_; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r * .92]; })        /* 七只往上里外两层挤成一团，单排一圈中间空一大块，看着怪（2027-01-01 她说的） */ : Array.from({ length: m }, (_, i) => { const t = i * TAU / m + .78, r = FR_; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; }); wall.push(camp ? [cx - 170, cy - 60, 330, 130, 2] : inn ? [cx + 30, cy - 100, 150, 200, 2] : [cx - 150, cy - 110, 300, 220, 1.4]); max = 100; }
    else if (a === 'heal') { if (camp) { cx = X + 60; cy = Y + 20; } else if (inn) { cx = C[0] - 50; cy = C[1] - 18; } const w = log[e.of]?.hurt || log[e.of]?.band, p = Math.max(0, A.findIndex(v => v.n === w)), d = A.findIndex((v, i) => v.job === 'med' && i !== p); Z = HEAL.slice(0, m).map(([x, y]) => [cx + x, cy + y]); fix = { [p]: 0 }; if (d >= 0 && m > 1) fix[d] = 1; max = 44; }
    else { Z = DEAL.slice(0, m).map(([x, y], i) => [C[0] + x + Math.sin(tm * .4 + i * 2) * 4, C[1] + y]); max = 38; }
    if (ent || this.fresh) { const live = this.live = Z; this.seat(live, fix, no); this.n = n; }
    A.forEach((v, i) => { const z = Z[v.s] || Z[0]; [v.tx, v.ty] = z; v.to = z[2] ?? 1; });
    const X_ = this.L.filter(v => this.lost.has(v.n)); for (const v of X_) { if (!v.at || this.fresh) v.at = this.gone(v); v.lt ??= this.fresh ? tm - 99 : tm; [v.tx, v.ty] = v.at; v.to = tm - v.lt < 3.4 ? 1 : 0; }
    const inside = inn && (a === 'find' || a === 'climb' || a === 'fight' && !camp || a === 'heal' && !camp || a === 'camp' && e.in), torch = a === 'find' || a === 'climb', tentUp = camp && kit.tent;
    if (this.fresh) { for (const v of this.L) Object.assign(v, { x: v.tx, y: v.ty, vx: 0, vy: 0, o: v.to }); B.cut = 1; this.FP.length = 0; this.TB = tentUp ? 1 : 0; this.FB = this.RB = camp ? 1 : 0; this.RM = inside ? 1 : 0; this.BM = torch ? 1 : 0; this.herd = null; if (tentUp && a === 'camp' && !e.open) A.forEach(v => { if (v.s < m - 1) { v.o = 0; v.x = v.tx = X - 20; v.y = v.ty = Y + 10; v.to = 0; } }); }
    /* ---- 走 ---- */
    for (let i = 0; i < m + X_.length; i++) {
      const v = A[i] || X_[i - m]; steer(v, max, a === 'fight' ? 420 : 200, dt); if (v.to > .3 && i < m) for (let j = 0; j < i; j++) { const w = A[j], dx = v.x - w.x, dy = v.y - w.y, d = Math.hypot(dx, dy) || 1; if (d < 27 * this.z && v.o > .3 && w.o > .3) { const p = Math.min((27 * this.z - d) * Math.min(1, dt * 5) / 2, 11 * dt) / d; v.x += dx * p; v.y += dy * p; w.x -= dx * p; w.y -= dy * p; } }
      const s = Math.hypot(v.vx, v.vy), near = Math.hypot(v.tx - v.x, v.ty - v.y) < 16, march = a === 'walk' && !rail; v.o += cl((v.to || near || i >= m ? v.to : 1) - v.o, -dt * 3, dt * 4); v.ph += s > 8 ? s * dt * .17 : march ? dt * 5.6 : 0; const hop = rail && a === 'walk' ? Math.abs(Math.sin(tm * 9 + i)) * .8 : s > 8 || march ? Math.abs(Math.sin(v.ph + i)) * (s > 8 ? 3 : 2.2) : 0; v.b += (hop - v.b) * Math.min(1, dt * 18); v.d += s * dt;
      if (v.d > 15 && v.o > .4 && !(rail && a === 'walk')) { v.d = 0; v.side = -(v.side || 1); const f = Math.atan2(v.vy, v.vx), w = (3 + i % 2 * 2.4) * v.side; this.FP.push({ x: v.x - Math.sin(f) * w, y: v.y + 17 + Math.cos(f) * w, a: f, t: tm, o: v.o, l: cl(80 / Math.max(3, s), 4.5, 26) }); }
      const out = Math.atan2(v.ty - C[1] + 22, v.tx - C[0]) + Math.sin(tm * (1 + i * .13) + i) * .5, want = s > 14 ? Math.atan2(v.vy, v.vx) : out; let d = (want - v.f) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; v.f += this.fresh ? d : d * (1 - Math.exp(-dt * 4));
    }
    this.fresh = 0; const here = A.every(v => !v.to || Math.hypot(v.tx - v.x, v.ty - v.y) < 22);
    // 到了才搭帐篷，搭好才拉绳子、点火
    if (camp) { this.ox = X; this.oy = Y; this.tent = kit.tent; this.ring = !!e.ring; if (here || this.TB > 0 || this.FB > 0) this.TB = cl(this.TB + dt / .8); if (this.TB >= 1) { this.FB = cl(this.FB + dt / .6); this.RB = cl(this.RB + dt / 1.3); } } else { this.FB = cl(this.FB - dt / .4); this.RB = cl(this.RB - dt / .5); if (this.RB <= 0) this.TB = cl(this.TB - dt / .5); }
    this.RM = cl(this.RM + (inside ? dt : -dt) * 1.4); this.BM = cl(this.BM + (torch && (here || this.BM > 0) ? dt : -dt) * 1.6);
    { const F = this.FP; while (F.length && tm - F[0].t > F[0].l) F.shift(); if (F.length > 260) F.splice(0, F.length - 260); g.fillStyle = nt > .5 ? '#e9d8b0' : '#4a3020'; for (const p of F) { g.globalAlpha = .72 * cl((p.l - (tm - p.t)) / (p.l * .58)) * p.o; if (g.globalAlpha < .01) continue; g.beginPath(); g.ellipse(p.x, p.y, 2.1, 1.7, p.a, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    if (this.RM > 0) room(C[0], C[1] - (many ? 34 : 22), m > 9 ? 188 : many ? 166 : m > 4 ? 142 : 118, this.RM);
    for (const v of X_) { const t = tm - v.lt - .5; if (t > 0) { const k_ = cl(t / .35), s = k_ < 1 ? .5 + .5 * k_ + .3 * Math.sin(k_ * Math.PI) : 1; spr('ask', v.at[0], v.at[1] - (v.o > .1 ? 36 * smooth(v.o) : 0), 32 * s, { a: k_, lit: 1 }); } }
    if (e.in && a === 'camp' && here) A.forEach((v, i) => v.o > .5 && v.s < Math.max(1, m - 1) && v.s % 2 === 0 && zz(v.x + 12, v.y - 20, tm, i * .2));
    if (this.TB > 0) this.campfire(e, c, tm, sph, here, m);
    this.horde(a, e, u, k, dir, dt, rail, back, ent);
    if (a === 'look' && here) { const v = A[0]; g.save(); g.strokeStyle = nt > .5 ? '#f3e6c8' : '#4a3020'; g.globalAlpha = .75; g.lineWidth = 1.8; g.setLineDash([6, 6]); for (const d of [-.2, .2]) { const f = Math.atan2(C[1] - v.y, C[0] - v.x) + d + Math.sin(tm * .9) * .16; g.beginPath(); g.moveTo(v.x + Math.cos(f) * 24, v.y + Math.sin(f) * 24); g.lineTo(v.x + Math.cos(f) * 124, v.y + Math.sin(f) * 124); g.stroke(); } g.restore(); }
    if (this.BM > 0) { this.beam(A[0], this.BM); if (m > 2) this.beam(A[m - 1], this.BM); if (m > 6) this.beam(A[m >> 1], this.BM); }
    if (a === 'climb') spr('rope', C[0] + 62, C[1] - 92, 29, { ay: 0, lit: 1, a: cl(k * 9), r: Math.sin(tm * 1.7) * .015 });
    const kick = a === 'fight' ? this.shoot(log[e.i], n, k, dur, cx, cy, tm, camp ? [-1.7, 3.6] : inn ? [-1.15, 2.1] : [0, TAU]) : [];
    this.place(e, name(e), tm, dt, wall, box || Z.filter(z => z[2] !== 0).map(z => [z[0], z[1]])); this.cord(tm);
    for (const v of X_) if (v.o > .02) this.face(v);
    A.map((_, i) => i).sort((i, j) => A[i].y - A[j].y).forEach(i => { if (A[i].o < .02) return; g.save(); if (kick[i]) g.translate(-Math.cos(kick[i]) * 1.6, -Math.sin(kick[i]) * 1.6); this.face(A[i]); g.restore(); });
    this.badge(e, tm); this.popUp();
    const L = A.filter(v => v.o > .2); this.mid = L.length ? [L.reduce((s, v) => s + v.x, 0) / L.length, L.reduce((s, v) => s + v.y, 0) / L.length] : [px, py]; if (camp) this.mid = [X + 30, Y]; this.road = !inn;
  }
  face(v, r = 18 * this.z) {
    const { x, o } = v, y = v.y - v.b, I = pic(v.u) || v.last; if (I) v.last = I; g.save(); g.globalAlpha = o; g.shadowColor = '#0009'; g.shadowBlur = 8 * this.env.s; g.shadowOffsetY = 3 * this.env.s; g.beginPath(); g.arc(x, y, r + 2.5, 0, TAU); g.fillStyle = '#f4ecd2'; g.fill(); g.shadowColor = '#0000'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); if (I) g.drawImage(I, x - r, y - r, r * 2, r * 2); g.restore();
    if (this.hurt.has(v.n)) { g.save(); g.globalAlpha = o; g.translate(x + r * .72, y - r * .72); g.scale(this.z, this.z); g.fillStyle = '#f6edd4'; g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); g.fill(); g.fillStyle = '#9c2f20'; g.fillRect(-1.6, -5, 3.2, 10); g.fillRect(-5, -1.6, 10, 3.2); g.restore(); }
  }
  // 手电：从这只头像的中间照出去，头像盖在光的根上
  beam(v, al, len = 108) { const { x, f } = v, y = v.y - v.b, d = g.createRadialGradient(x, y, 14, x, y, len); d.addColorStop(0, 'rgba(255,238,176,.95)'); d.addColorStop(.55, 'rgba(255,228,150,.5)'); d.addColorStop(1, 'rgba(255,220,140,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = d; for (const w of [.2, .27, .34, .4]) { g.globalAlpha = .34 * al * v.o; g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, f - w, f + w); g.closePath(); g.fill(); } g.restore(); }
  campfire(e, c, tm, sph, here, m) {
    const X = this.ox, Y = this.oy, { TB, FB, RB } = this, nt = NT, f = (.8 + .12 * Math.sin(tm * 9) + .08 * Math.sin(tm * 23)) * FB, fx = X + 48, fy = Y + 12, ox = X + 16, oy = Y + 10, r = 84, ry = 52, Zs = e.bell !== undefined && e.a === 'camp' ? (c - e.bell) * sph : -9, an = .85, pop = TB < 1 ? 1 + .12 * Math.sin(TB * Math.PI) * TB : 1;
    const sk = i => { const t = i * TAU / N + .45; return [ox + Math.cos(t) * r, oy + Math.sin(t) * ry]; }, ring = near => {
      for (let i = 0; i < N; i++) { const w = cl(RB * N - i); if (!w) continue; const p = sk(i), q = sk(i + 1), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (my > oy !== near) continue; const tt = (i + .5) * TAU / N + .45, d = Math.abs((tt - an + Math.PI * 3) % TAU - Math.PI), sh = Zs >= 0 && Zs < 2.4 ? Math.max(0, 1 - d / 1.4) * (1 - Zs / 2.4) : 0, sw = Math.sin(tm * 27 + i) * sh + Math.sin(tm * 1.4 + i * 2) * .05, sag = 9 + sw * 2;
        g.save(); g.globalAlpha = w; g.lineCap = 'round'; g.strokeStyle = nt > .5 ? '#cdb98c' : '#4a3020'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(p[0], p[1] - 11); g.quadraticCurveTo(mx + sw * 3, my - 11 + sag * 2, q[0], q[1] - 11); g.stroke(); g.restore(); spr('bell', mx + sw * 3, my - 12 + sag, 12.5, { ay: .06, r: sw * .7, lit: sh > .05, a: w });
        if (sh > .1) { g.save(); g.strokeStyle = '#ffe0a0'; g.lineCap = 'round'; g.lineWidth = 2; for (const s of [-1, 1]) for (const w of [11, 16]) { g.globalAlpha = sh * (.5 + .5 * Math.sin(tm * 22 + w)); g.beginPath(); g.arc(mx, my + 5, w, s < 0 ? Math.PI - .5 : -.5, s < 0 ? Math.PI + .5 : .5); g.stroke(); } g.restore(); } }
      for (let i = 0; i < N; i++) { const p = sk(i), w = cl(RB * N - i + .5); if (w && p[1] > oy === near) spr('stake', p[0], p[1], 8, { ay: .9, a: w }); } };
    if (this.ring) ring(false);
    if (this.tent) spr('tent', X - 14, Y + 42, 104, { ay: 1, a: cl(TB * 3), sy: smooth(TB) * pop, sx: .86 + .14 * smooth(TB) });
    if (e.a === 'camp' && !e.in && !e.open && here) { if (this.tent) { if (m > 1 && this.A.every(v => v.s === m - 1 || v.o < .1)) zz(X - 18, Y - 34, tm); } else this.A.forEach((v, i) => v.o > .5 && v.s && zz(v.x + 12, v.y - 20, tm, i * .2)); }
    if (FB > 0) { glow(fx, fy, 104, f); spr('fire' + [0, 1, 2, 3, 1, 2, 0, 3][Math.floor(tm * 7) % 8], fx, fy, 33, { lit: 1, ay: .7, a: FB }); }
    if (this.ring) ring(true);
    // 外头那两只碰着绳子站住，晃半天，又走了
    if (Zs >= 0 && Zs < 8) for (let i = 0; i < 2; i++) { const t0 = Zs - i * .35, s = t0 < .9 ? smooth(t0 / .9) : smooth((6.4 - t0) / 2.4); if (s <= 0) continue; const R_ = r + 16 + i * 11 + 86 * (1 - s), t = an + i * .24 + Math.sin(tm * .7 + i * 3) * .03; foe(ox + Math.cos(t) * R_ + Math.sin(tm * 1.3 + i * 2) * 1.6, oy + Math.sin(t) * R_ * .74, 8, cl(s * 3), i, Math.sin(tm * 2.1 + i * 2) * .14); }
  }
  // 尸群：各走各的，走走停停，左右晃，晚到的还在后头
  horde(a, e, u, k, dir, dt, rail, back, ent) {
    if (a === 'hide' && (ent || !this.herd)) {
      const s = back ? -1 : 1, d0 = u * this.way.len, P = []; if (rail || back && d0 < 330) { const [x, y, f] = this.way.at(d0 + s * 150), v = [-Math.sin(f), Math.cos(f)]; for (let i = -6; i <= 6; i++) P.push([x + v[0] * i * 34 + Math.sin(i) * 6, y + v[1] * i * 34]); }
      else { for (let i = 9; i >= 0; i--) { const [x, y] = this.way.at(d0 + s * i * 30); P.push([x, y]); } const behind = back ? this.way.len - d0 : d0, [x, y, f] = this.way.at(d0), g_ = f + (s > 0 ? Math.PI : 0) + (behind > 250 ? 0 : -this.lee * s * .9); for (let i = 1; i < 8; i++) { if (behind > 250) { const q = this.way.at(d0 - s * i * 30); P.push([q[0], q[1]]); } else P.push([x + Math.cos(g_) * i * 30, y + Math.sin(g_) * i * 30]); } }
      const w = road(P), need = w.len + 130, T0 = Math.max(4, e.h * this.env.sph * .94); this.herd = { w, t: k * e.h * this.env.sph, v: cl(need / T0, 34, 74), n: 17 };
    }
    const H = this.herd; if (!H) return; if (!ent) H.t += dt; const Q = []; let any = 0; for (let i = 0; i < H.n; i++) { const v = H.v * (.88 + .3 * hash(i, 2)), w = .9 + 1.1 * hash(i, 4), am = .62 * v / w, fi = hash(i, 6) * TAU, s = 6 + v * H.t + am * (Math.sin(w * H.t + fi) - Math.sin(fi)) - hash(i, 3) * 112, lat = (hash(i, 5) - .5) * 30 + 5 * Math.sin(.6 * H.t + fi * 2) + 2.4 * Math.sin(2.1 * H.t + fi * 3); if (s < H.w.len) any = 1; if (s <= 0 || s >= H.w.len) continue; const [x, y, f] = H.w.at(s); Q.push([x - Math.sin(f) * lat, y + Math.cos(f) * lat * .8 - 8, cl(s / 34) * cl((H.w.len - s) / 50), i, Math.sin(H.t * (2.6 + hash(i, 7)) + fi) * .17, Math.abs(Math.sin(H.t * (2.6 + hash(i, 7)) + fi)) * 1.6]); }
    Q.sort((p, q) => p[1] - q[1]).forEach(([x, y, o, i, r, b]) => foe(x, y - b, 7 + 1.7 * hash(i, 9), o, i, r)); if (!any && a !== 'hide') this.herd = null;
  }
  shoot(l, n, k, dur, cx, cy, tm, [a0, aw]) {
    const A = this.A, kick = [], kill = l?.kill || 0, run = ['push', 'rout', 'screen'].includes(l?.k) || !kill, all = cl(kill + (run ? 5 : 0), 4, 16), sd = n * 7;
    for (let i = 0; i < all; i++) {
      const dies = i < Math.min(kill, all - (run ? 3 : 0)), born = i / all * .6, die = born + .27 + .12 * hash(i, sd), q = (k - born) / (die - born), d0 = 128 + 38 * hash(i, sd + 2); if (q < 0) continue; const an = a0 + aw * hash(i, sd + 1) + .07 * Math.sin(tm * 1.1 + i * 2), z = cl(q + .07 * Math.sin(q * 9 + i * 2)), dd = mix(d0, (A.length > 7 ? 74 : A.length > 4 ? 62 : 54) + 8 * hash(i, 5), z), fx = cx + Math.cos(an) * dd, fy = cy + Math.sin(an) * dd * .78, sway = Math.sin(tm * (3 + hash(i, 7)) + i) * .17;
      if (dies && q >= 1) { const f = (k - die) * dur; if (f < .28) foe(fx + Math.cos(an) * f * 26, fy + Math.sin(an) * f * 20, 8, 1 - f / .4, i, f / .28 * 1.5 * (Math.cos(an) < 0 ? -1 : 1)); spr('dead' + i % 2, fx + Math.cos(an) * 7, fy + Math.sin(an) * 5 + 3, 15, { a: cl((f - .12) * 6) * cl(1 - (f - 2) / 2), lit: 1 }); continue; } foe(fx, fy - Math.abs(sway) * 8, 7.2 + 1.7 * hash(i, 9), cl(q * 5) * cl((1.02 - k) * 14), i, sway);
      // 离它最近的那只开枪，从头像边上出去
      if (z > .22 && k < .93 && hash(Math.floor(tm * 8), i) > .76) { let w = -1, m = 1e9; A.forEach((v, j) => { if (v.o < .5) return; const z = Math.hypot(v.x - fx, v.y - fy) + hash(Math.floor(tm * 2), i + j) * 22; if (z < m) { m = z; w = j; } }); if (w < 0) continue; const v = A[w], f = Math.atan2(fy - v.y, fx - v.x), x0 = v.x + Math.cos(f) * 22, y0 = v.y + Math.sin(f) * 22, t = hash(Math.floor(tm * 30), i) * .75; kick[w] = f + TAU; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,226,150,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(mix(x0, fx, t), mix(y0, fy, t)); g.lineTo(mix(x0, fx, Math.min(1, t + .28)), mix(y0, fy, Math.min(1, t + .28))); g.stroke(); const fl = g.createRadialGradient(x0, y0, 0, x0, y0, 15); fl.addColorStop(0, 'rgba(255,242,196,1)'); fl.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = fl; g.fillRect(x0 - 15, y0 - 15, 30, 30); g.restore(); }
    }
    return kick;
  }
  // 状态是一张行李签，绳子拴在最近的那只身上
  place(e, txt, tm, dt, wall, V) {
    const B = this.B, A = this.A; g.save(); g.font = `700 20px ${FONT}`; const w = g.measureText(txt).width + 44; g.restore(); const q = this.side(e, w, wall.concat(this.env.tags), V.length ? V : [this.at(0)]); if (B.n < 0 || B.cut) Object.assign(B, { x: q.x, y: q.y, vx: 0, vy: 0, cut: 0, w, txt: txt + e.a, tt: 1, flip: 0, ex: 0 }); B.tx = q.x; B.ty = q.y; B.s = q.s; B.n = this.n; steer(B, 110, 240, dt); if (B.txt !== txt + e.a) { B.txt = txt + e.a; B.tt = 0; } B.name = txt; B.tt = cl(B.tt + dt / .5); B.w += (w - B.w) * (1 - Math.exp(-dt * 9));
    this.env.tags.push([B.tx - 22, B.ty - 20, w + 34, 40, 6]);
    const cx = B.x + B.w / 2 - 8, L = A.filter(v => v.o > .3), near = L.reduce((b, v) => { const d = Math.hypot(v.x - cx, v.y - B.y); return !b || d < b.d ? { v, d } : b; }, null)?.v || A[A.length - 1]; B.flip = B.flip ? cx < near.x + 30 : cx < near.x - 60; B.hx = B.flip ? B.x + B.w - 8 : B.x - 8; B.hy = B.y; const dx = B.hx - near.x, dy = B.hy - near.y, d = Math.hypot(dx, dy) || 1, tx = near.x + dx / d * 19, ty = near.y - near.b + dy / d * 19; if (!B.ex || !dt) { B.ex = tx; B.ey = ty; } else { const m = 1 - Math.exp(-dt * 10); B.ex += (tx - B.ex) * m; B.ey += (ty - B.ey) * m; }
  }
  cord(tm) { const { hx, hy, ex, ey } = this.B, d = Math.hypot(ex - hx, ey - hy), q = [(hx + ex) / 2 + Math.sin(tm * 1.1) * 2, (hy + ey) / 2 + Math.max(3, 20 - d * .16) + Math.sin(tm * 1.7) * 1.2]; g.save(); g.lineCap = 'round'; for (const [w, c, ds] of [[3.4, '#2b1a0e99', []], [2.2, '#a98352', []], [2.2, '#e6cf9f', [2.4, 3]]]) { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(ds); g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(q[0], q[1], ex, ey); g.stroke(); } g.restore(); }
  badge(e, tm) {
    const I = dye('tag', NT * .42), B = this.B; if (!I) return; const c1 = I.width * .16, c2 = I.width * .08, W = B.w + 16, c = e.a === 'fight' ? '#9c2f20' : '#4a3020', tilt = .018 * Math.sin(tm * 1.3) + cl((B.vx || 0) * .0009, -.06, .06); g.save(); g.translate(B.hx, B.hy); g.rotate(tilt); if (B.flip) g.scale(-1, 1); const x = -8.4; g.drawImage(I, 0, 0, c1, I.height, x, -17, 16, 34); g.drawImage(I, c1, 0, I.width - c1 - c2, I.height, x + 16, -17, W - 24, 34); g.drawImage(I, I.width - c2, 0, c2, I.height, x + W - 8, -17, 8, 34); if (B.flip) g.scale(-1, 1);
    const l = B.flip ? -W + 8.4 + 8 : 9, z = .7 + .3 * smooth(B.tt * 2); g.save(); g.translate(l + 13, .5); g.scale(z, z); ico(e.a, tm); g.restore(); g.beginPath(); g.rect(l + 28, -16, (B.w - 20) * smooth(B.tt) + 2, 32); g.clip(); g.textBaseline = 'middle'; g.font = `700 20px ${FONT}`; g.fillStyle = c; g.fillText(B.name, l + 30, 1); g.restore(); g.save(); g.beginPath(); g.arc(B.hx, B.hy, 4.6, 0, TAU); g.clip(); this.cord(tm); g.restore();
  }
  // 翻到走散那只留下的东西：举在头上看一会儿。找着了：那张启事打上勾，飘下来
  show(p, v, t) {
    const k = cl(t / .34), z = k < 1 ? .4 + .6 * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2) : 1, y = v.y - v.b - 58 - 5 * smooth(t / 1.4), q = p.back ? cl((t - 2.7) / 1.1) : 0; g.save(); g.globalAlpha = cl(t * 8) * cl((3.8 - t) * 2.6);
    if (p.clue) { g.translate(v.x, y); g.scale(z, z); g.shadowColor = '#0009'; g.shadowBlur = 8 * this.env.s; g.shadowOffsetY = 3 * this.env.s; g.beginPath(); g.moveTo(-6, 26); g.lineTo(0, 37); g.lineTo(6, 26); g.arc(0, 0, 29, 1.2, TAU + 1.94); g.fillStyle = '#f4ecd2'; g.fill(); g.shadowColor = '#0000'; spr(p.clue, 0, 0, 46, { lit: 1 }); }
    else { g.translate(v.x + Math.sin(q * 5) * 9, y + 6 + 46 * q * q); g.rotate(-.05 + .3 * q); g.scale(z, z); spr('seek', 0, 0, 46, { lit: 1 }); const I = pic(headUrl(v.r || v.id)); if (I) { g.save(); g.beginPath(); g.arc(-.6, -4, 14, 0, TAU); g.clip(); g.drawImage(I, -14.6, -18, 28, 28); g.restore(); } spr('loop', -.6, -4, 39, { lit: 1 }); const c = cl((t - .7) / .3); if (c > 0) spr('tick', 9, 12, 34 * (1.5 - .5 * smooth(c)), { lit: 1, a: c }); }
    g.restore();
  }
  // 技能起作用的那一下，布章从他头上冒出来停一会儿；翻到东西的，图标从头上飘上去
  popUp() {
    const now = performance.now() / 1000, A = this.A; this.pops = this.pops.filter(p => now - p.t < (p.sk ? 3 : p.clue || p.back ? 3.8 : 1.6)); for (const p of this.pops) {
      const v = A.includes(p.v) ? p.v : A[0], t = now - p.t; if (t < 0) continue; if (p.clue || p.back) { this.show(p, v, t); continue; } const I = pic(AS[p.pic]); if (p.sk) {
        const C = ink('patch'); if (!C) continue; const k = cl(t / .32), z = k < 1 ? .4 + .6 * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2) : 1; g.save(); g.font = `700 17px ${FONT}`; const w = 34 + g.measureText(p.sk).width + 11; g.globalAlpha = cl(t * 8) * cl((3 - t) * 2.5); const L = A.filter(q => q.o > .2 && Math.abs(q.x - v.x) < 58 && q.y > v.y - 60).map(q => q.y), yy = (L.length ? Math.min(...L) : v.y) - v.y; p.y = p.y == null ? yy : p.y + (yy - p.y) * .06; g.translate(v.x, v.y + p.y - 39 - 3 * smooth(t / 3)); g.rotate(-.05); g.scale(z, z); nine(C, -w / 2, -14, w, 28, 8);
        if (I) { const m = Math.min(20 / I.naturalWidth, 18 / I.naturalHeight), a = I.naturalWidth * m, b = I.naturalHeight * m; g.drawImage(I, -w / 2 + 18 - a / 2, -b / 2, a, b); } g.fillStyle = '#f3e6c4'; g.textBaseline = 'middle'; g.shadowColor = '#0009'; g.shadowBlur = 2; g.shadowOffsetY = 1; g.fillText(p.sk, -w / 2 + 31, 1); g.restore(); continue; }
      if (!I) continue; const q = t / 1.6, w = 30, h = w * I.naturalHeight / I.naturalWidth; g.save(); g.globalAlpha = cl(q * 6) * cl((1 - q) * 4); g.shadowColor = '#000a'; g.shadowBlur = 6; g.drawImage(I, v.x - w / 2, v.y - 30 - h / 2 - 26 * (1 - (1 - q) ** 2), w, h); g.restore(); }
  }
}
/* ---- 整张 ----
   o：box 地图那层，scale() 给 [MX, MY, 标记大小]，route(q) 路线，spot(pl) 地点，names() 地名占的地方，name(q, e) 签子上写什么，dim() 要不要跟着天黑，moved(q, crew) 画完一帧 */
export const fieldMap = o => {
  styles(); loadSea();
  const cv = document.createElement('canvas'), night = document.createElement('div'); cv.className = 'fcv'; night.className = 'fnt'; o.box.append(night, cv); const ctx = cv.getContext('2d'), crews = new Map(), env = { F: [1, 1], names: [], tags: [], route: o.route, spot: o.spot }; let raf = 0, last = 0, dk = 0, face = 0;
  const frame = t => {
    raf = 0; const L = S.sqs.filter(q => q.st === 'out' && q.G?.acts); const gap = (t - last) / 1000, dt = Math.min(.05, gap || 0); last = t;
    const [MX, MY, m] = o.scale(), d = K * (devicePixelRatio || 1), w = Math.round(1600 * MX * d), h = Math.round(900 * MY * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } env.s = m * d; env.F = [MX / m, MY / m]; env.W = 1600 * env.F[0]; env.H = 900 * env.F[1]; if (env.nk !== o.nameKey()) { env.nk = o.nameKey(); env.names = o.names().map(([x, y, a, b, w, h, k]) => [x * env.F[0] + a, y * env.F[1] + b, w, h, k]); }
    g = ctx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.setTransform(env.s, 0, 0, env.s, 0, 0);
    const H = 6 + 24 * S.cycK, nt = L.length ? cl(H % 24 < 12 ? (6.6 - H % 24) / 1.4 : (H % 24 - 17.6) / 1.6) : 0, want = o.dim() ? nt : 0; dk += cl(want - dk, -dt * 2.5, gap > 1 ? 1 : dt * 2.5); NT = dk; night.style.opacity = (.46 * dk).toFixed(3); env.sph = Math.max(1.5, (S.phase === 'day' ? S.dayLen : S.plan?.T || S.dayLen) / 12); env.tags.length = 0;
    const heads = t - face > 700; if (heads) face = t;
    for (const q of L) { let c = crews.get(q.i); if (!c || c.G !== q.G) { crews.set(q.i, c = new Crew(q, env)); } const hr = S.sqGo(q); if (gap > 1.2 || Math.abs(hr - (c.h ?? hr)) > 1.6) c.fresh = 1; c.h = hr; if (heads) for (const v of c.L) v.u = headUrl(v.r || v.id) || v.u; c.draw(q, hr, t / 1000, dt, e => o.name(q, e)); o.moved(q, c, hr, dt); }
    for (const i of crews.keys()) if (!L.some(q => q.i === i)) crews.delete(i);
    if (on && (L.length || dk > .01)) raf = requestAnimationFrame(frame);
  };
  let on = false; const start = () => { on = true; FONT = getComputedStyle(st).getPropertyValue('--kai') || FONT; loadInk(); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  return { start, wake: () => { if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } }, stop: () => { on = false; cancelAnimationFrame(raf); raf = 0; for (const c of crews.values()) c.fresh = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); dk = 0; night.style.opacity = 0; }, crew: i => crews.get(i), tell: (i, p) => crews.get(i)?.tell(p) };
};
