// 城墙后头的后院：她自己摆的房子（几级、搭着脚手架往上盖）、一级一级开的菜地、伙房、鸡舍，加上白天背着饭桶上墙送饭的炊事员。
// 规则在 site.js，底图是 tools/scene/yard.py 渲的，房子和脚手架在 art/site life med，菜、灶台、鸡在 art/farm。院子里的鼠鼠怎么走动在 life.js
import { clamp, rnd } from './core.js';
import { SHY, SHX, RK } from './base.js';
import { BLD, ZK, FORD, OPEN, baseOf } from './site.js'; import { lay, POSTS } from './path.js';
import { floorY, LADDER, DEEP } from './crew.js'; import { Floor } from './wallpath.js';
import { at, toW, PXU, PLOTS, STOVEAT, placedAt } from './lot.js'; import { Life } from './life.js';
const R = Math.random, rr = (a, b) => a + (b - a) * R();
const PEN = [[-1482, 0], [-1478, -44], [-1420, -58], [-1348, -54], [-1344, 0]], inPen = (u, v) => { let c = false; for (let i = 0, j = PEN.length - 1; i < PEN.length; j = i++) { const [a, b] = PEN[i], [p, q] = PEN[j]; if ((b > v) !== (q > v) && u < (p - a) * (v - b) / (q - b) + a) c = !c; } return c; };
const SMOKE = { 0: [20, 44], 1: [-18, 96], 2: [14, 70], 3: [30, 92] };
const SHEET = { beds: 'life', bench: 'life', saw: 'life', fire: 'life', ftop: 'life', fback: 'life', table: 'life', ammo: 'life', depot: 'life', radio: 'life', board: 'life', smoke: 'life', post: 'life', med0: 'med', med1: 'med', med2: 'med', med3: 'med' };
export const STAKE = [60 / PXU, 75 / PXU];        // 开拓空地的木牌多大；点它的钮在 uicamp.js，看不见，照这个大小盖在上头
const ROOF = [['fback', 42], ['ftop', 3]];        // 篝火的雨棚：背后那面在鼠身后，顶棚盖在鼠头上
// 这张房子图上横几成、竖几成（从上往下）的地方是不是实的（A.a：main.js 装图的时候缩成八分之一留的一份透明度）
const solid = (f, u, v) => { if (u < 0 || v < 0 || u >= 1 || v >= 1) return false; const { w, h, d } = f.A.a; return d[((f[1] + v * (f[3] - f[1])) * h | 0) * w + ((f[0] + u * (f[2] - f[0])) * w | 0)] > 120; };
export class Yard {
  constructor(sim) { this.sim = sim; this.hens = []; this.cooks = []; this.crossing = new Set(); this.t = 0; this.wink = 0; this.sm = 0; this.life = new Life(sim, this); this.C = {}; this.part = null; this.posts = POSTS.map(q => ({ ...q, t0: q.k ? -9 : 1e9, fl: false, on: 0, hid: false })); }
  get folk() { return this.cooks; }
  // 一张房子图，按这个大小缩放好
  pic(farm, n, z = 1) { const k = n + z; if (this.C[k]) return this.C[k]; const A = farm[SHEET[n] || (n[1] === 'k' && n[0] === 'p' || n[0] === 'd' && n[1] === 't' ? 'life' : 'site')], f = A?.f[n]; if (!f) return null; const q = f.slice(); q.o = f.o.map(v => v * 1.2 * z); q.t = A.t; q.A = A; return this.C[k] = q; }
  // 盖好的各在哪（画面坐标）
  pos(k) { return placedAt(this.sim, k); }
  get hearths() { return this.sim.kin('fire').map(k => { const p = this.pos(k); return [p[0] + 2, p[1] + 4]; }); }
  isO(i) { return FORD.indexOf(i) < this.sim.openN; }
  nextP() { const S = this.sim, l = S.bLv('farm'); return FORD.slice(OPEN[l], OPEN[l + 1] || 0); }
  workPlots() { return this.sim.upOf('farm')?.mod ? FORD.slice(0,this.sim.openN) : this.nextP(); }
  // 菜地的木牌插在下一级要开的地上；升满了、正在升就收起来
  sign() { const S = this.sim, n = S.nextOf('farm'); if (!n || S.upOf('farm') ) return null; const c = i => at(PLOTS[i][0] - 8, PLOTS[i][1]), O = FORD.slice(0, Math.max(1, S.openN)).map(c), mx = O.reduce((a, v) => a + v[0], 0) / O.length, my = O.reduce((a, v) => a + v[1], 0) / O.length, q = this.nextP().map(c).sort((a, b) => Math.hypot(a[0] - mx, (a[1] - my) * 1.6) - Math.hypot(b[0] - mx, (b[1] - my) * 1.6))[0]; return q && [q[0], q[1] - 15]; }
  // 开饭：伙房的一只一排，从梯子上来，挨着送。nt：夜里送饭上墙，去一两只，不坐下来吃
  serve(mates, nt = 0) {
    this.nt = nt; this.off = 0; const S = this.sim, own = S.seated('伙房').filter(r=>!S.slots.some(s=>s.r===r || s.lds.includes(r))), n = Math.min(nt ? 2 : 6, own.length), run = [[], [], []]; this.cooks = []; if (!n) return; for (const s of S.slots) if (s.r && s.row !== 'tower') run[{ front: 0, mid: 1, back: 2 }[s.row] ?? 0].push(s); const X = [-62, -196, -284];
    const L = []; run.forEach((r, k) => { if (!r.length) return; r.sort((a, b) => a.z - b.z); const m = k === 0 ? n > 2 ? Math.max(2, Math.round(n * .5)) : 1 : n > 5 ? Math.round(n * .25) : 1, h = Math.ceil(r.length / m); for (let i = 0; i < m; i++) { const p = r.slice(i * h, i * h + h); if (p.length) L.push([X[k], p]); } });
    for (let i = 0; i < n; i++) { const q = []; L.forEach((l, j) => { if (j % n === i) q.push(l); }); if (!q.length) continue; const c = { x: LADDER[0], z: LADDER[1], dy: -DEEP, h: 0, q: [], dir: 1, wk: R(), act: 'w', wait: i * Math.min(.9, 5 / n), who: own[i].core, coat: own[i].coat, id: own[i].id, n: i, sp: 0 }; let p = [LADDER[0], LADDER[1]], len = 0; const go = to => { const w = Floor.free(...to); len += 1.12 * Math.hypot(w[0] - p[0], (w[1] - p[1]) * SHY); c.q.push({ x: w[0], z: w[1], way: 1 }); p = w; };
      c.q.push({ climb: 1 }); for (const [x, S2] of q) { for (let j = 0; j < S2.length; j += 2) { const a = S2[j], b = S2[j + 1] || a; go([x, (a.z + b.z) / 2]); c.q.push({ give: [a.i, b.i] }); } } go(LADDER); c.q.push({ climb: -1 }); const stops = c.q.filter(o => o.give).length; c.sp = clamp(len / Math.max(5, 17 - i * .9 - stops * .75), 60, 175); this.cooks.push(c); }
    if (!this.life.off) this.life.toGate(this.cooks.map(c=>c.id));
  }
  clear(crew = this.cooks) {
    for (const c of crew) {
      c.q = [{x:LADDER[0],z:LADDER[1],way:1}, {climb:-1}];
      c.sp = 190;
      c.off = 1;
      c.wait = 0;
    }
  }
  // 每支出城队伍独立等自己的成员。离岗时岗位已经清空，要看仍在走动的角色。
  assemble(ids, all) {
    const wall = all.filter(m => ids.includes(m.actorId) && m.act !== 'gone');
    const cooks = this.cooks.filter(c => ids.includes(c.id));
    this.clear(cooks);
    this.life.toGate(ids.filter(id => !wall.some(m => m.actorId === id) && !cooks.some(c => c.id === id)));
    return () => !this.life.departing.some(f=>ids.includes(f.id)) &&
      !wall.some(m => m.act !== 'gone' && ids.includes(m.actorId)) &&
      !this.cooks.some(c => ids.includes(c.id));
  }
  gatherTruck(all) {
    const S = this.sim;
    if (!S.truckT) return;
    this.gathering = this.assemble(S.truckL,all);
    this.waitAtGate();
  }
  waitAtGate() {
    const S = this.sim;
    // 记录出门时的剩余时间，只从拆卸动画里借用集合时间，读档后继续同一段路。
    S.truckExit = Math.max(0,S.truckT - .35);
    if (!S.truckT || this.gathering()) this.gathering = null;
  }
  step(dt, mates, vis, wall = mates, road = []) {
    this.t += dt; const S = this.sim, A = this.cooks;
    // 返程、下墙和撤伤途中仍有本人在画面上，走完才交还营地。
    this.crossing.clear();
    for (const m of wall) if (m.act!=='gone') this.crossing.add(m.actorId);
    for (const r of road) if (!r.out) this.crossing.add(r.id);
    for (let i = A.length - 1; i >= 0; i--) {
      const c = A[i], rat = S.ratOf(c.id);
      if (!rat || rat.hurt || rat.at!=='伙房' || this.crossing.has(c.id)) {
        if (c.wait>0 || c.dy<=-DEEP || this.crossing.has(c.id)) { A.splice(i,1); continue; }
        if (!c.off) this.clear([c]);
      }
      if (this.life.departing.some(f=>f.id===c.id)) { c.wait=Math.max(c.wait,.05); continue; }
      if (!Number.isFinite(c.x + c.z)) { A.splice(i,1); continue; }
      const q = c.q[0];
      if (c.wait > 0) { c.wait -= dt; continue; } if (!q) { A.splice(i, 1); continue; } c.h += (floorY(c.x, c.z) - c.h) * Math.min(1, dt * 14);
      if (q.climb) { c.act = 'w'; c.wk += dt * 2.2; c.dy = clamp(c.dy + q.climb * 120 * dt, -DEEP, 0); if (c.dy === (q.climb > 0 ? 0 : -DEEP)) { c.q.shift(); if (q.climb < 0) A.splice(i, 1); } }
      else if (q.give) { c.act = 's'; c.dir = 1; q.t = (q.t || 0) + dt; if (!q.on) { q.on = 1; for (const k of new Set(q.give)) { const m = mates[k]; if (m && m.act !== 'gone' && !(m.dy < 0)) this.nt ? this.fed?.(m) : m.meal(S); } } if (q.t > .75) c.q.shift(); }
      else if (q.way) { if (Floor.turn()) c.q.splice(0, 1, ...Floor.way([c.x, c.z], [q.x, q.z]).map(p => ({ x: p[0], z: p[1] }))); }
      else { const dx = q.x - c.x, dz = (q.z - c.z) * SHY, d = Math.hypot(dx + dz * .47, dz), st = c.sp * dt; c.act = 'w'; if (d <= st + .3) { c.x = q.x; c.z = q.z; c.q.shift(); } else { const k = st / d, vx = dx + dz * .47; c.x += dx * k; c.z += (q.z - c.z) * k; if (Math.abs(vx) > 3) c.dir = vx < 0 ? -1 : 1; c.wk += st / 26; } } }
    // 奶油吃完自己那碗，去找炊事员再要
    { const m = mates.find(m => m.who === 'ny' && m.act !== 'gone'), c = m && A.find(c => !(c.dy < 0) && c.q.length > 3); if (m && m.more && c && m.act !== 'dine' && !m.q.some(q => q.do === 'dine') && S.phase === 'day' && S.dayLen - S.pt > 9) { m.more = 0; m.q.length = 0; m.sp = 92; m.go(...Floor.free(clamp(c.x + (c.x < -120 ? 18 : -18), -276, -34), clamp(c.z, -1.2, .96)), { do: 'dine', t: rr(3, 4.5) }); m.go(...m.post(S.slots[m.i]), { do: 'nap', t: 99 }); } }
    this.life.step(dt, vis);
    if (this.gathering) this.waitAtGate();
    // 鸡：啄两口、走两步
    const n = Math.min(12, S.hens); while (this.hens.length > n) this.hens.pop(); while (this.hens.length < n) { let u, v; do { u = rr(-1482, -1344); v = rr(-58, 0); } while (!inPen(u, v)); this.hens.push({ u, v, c: this.hens.length * 7 % 3, t: rr(0, 3), dir: R() < .5 ? -1 : 1, st: 0, k: 0 }); }
    if (S.phase === 'day' || S.phase === 'dawn') for (const h of this.hens) { h.t -= dt; h.k += dt; if (h.st === 1) { const u = h.u + h.vu * dt, v = h.v + h.vv * dt; if (inPen(u, v)) { h.u = u; h.v = v; } else h.t = 0; } if (h.t <= 0) { h.st = (R() * 3) | 0; h.t = rr(.8, 2.6); if (h.st === 1) { const a = rr(0, 6.28); h.vu = Math.cos(a) * 16; h.vv = Math.sin(a) * 9; h.dir = h.vu < 0 ? -1 : 1; } } }
  }
  // 一阵土：盖好了、搬东西、种下去
  dust(x, y, n, w = 60, big = 1) { if (this.part) for (let i = 0; i < n; i++) this.part({ k: 'sm', x: x + rr(-w, w), y: y + rr(-5, 8), vx: rr(-16, 16), vy: rr(6, 24), life: rr(.6, 1.3), s: rr(6, 14) * big, gr: 14 * big, a: .34, f: (R() * 4) | 0, dirt: 1 }); }
  // 灶上、篝火冒的烟
  smoke(dt, part, vis) { this.part = part; const S = this.sim; if (!vis || (this.sm -= dt) > 0) return; this.sm = .22; const l = this.stoveLv, [x, y] = at(...STOVEAT); if (l >= 0 && (S.phase !== 'night' || l > 2)) { const [a, b] = SMOKE[l]; part({ k: 'sm', x: x + a, y: y + b * RK * 1.6, vx: rr(-6, 2), vy: rr(14, 26), life: rr(1.8, 3.2), s: rr(5, 9), gr: 9, a: .26, f: (R() * 4) | 0 }); } for (const h of this.hearths) if (R() < .5) part({ k: 'sm', x: h[0] + rr(-3, 3), y: h[1] + 20, vx: rr(-6, 3), vy: rr(14, 24), life: rr(1.6, 2.8), s: rr(3, 6), gr: 8, a: .2, f: (R() * 4) | 0 }); const p = S.bLv('smoke') && this.pos('smoke'); if (p && R() < .7) part({ k: 'sm', x: p[0] + 14, y: p[1] + 92, vx: rr(-6, 3), vy: rr(10, 20), life: rr(2, 3.4), s: rr(5, 8), gr: 9, a: .26, f: (R() * 4) | 0 }); }
  // 刚拎着放下的是谁、落在哪儿：只认这一次调岗
  landedNow() { const q = this.landed; return q && Math.abs(this.sim.t - q.t) < 2 ? q : null; }
  // 灶台有几级：人越多灶越大。没有伙房的时候是个小土灶
  get stoveLv() { const S = this.sim; return !S.bLv('beds') ? -1 : S.seated('伙房').length ? clamp(S.bMax('beds') - 1, 1, 3) : 0; }
  // 底图是整片草地；开到哪块就把哪块田画上去：木框落在草上的影子 → 田 → 田里的光影。推车跟着头一块，稻草人站在第八、第十块之间
  ground(T, C, fogc, R_, sw) { const S2 = R_.spr, J = this.gj; if (!J) return; const u = this.sim.upOf('farm'), A = J.p.map((_, i) => +this.isO(i)); if (u && !u.mod) this.nextP().forEach((i, k, L) => { A[i] = clamp((1 - u.left / u.w) * L.length - k, 0, 1); }); if (!A.some(a => a > 0)) return;
    const at_ = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1], 0], all = f => { J.p.forEach((q, i) => A[i] > 0 && f(q.uv, q.b, A[i])); for (const [q, a] of [[J.cart, A[0]], [J.crow, Math.min(A[8], A[10])]]) if (a > 0) f(q.uv, q.b, a); }, k = [sw[0], sw[1]];
    J.p.forEach((q, i) => A[i] > 0 && S2(J.x.uv, ...at_(q.b.map((v, j) => v + J.x.d[j])), ...k, 0, A[i])); R_.flush(T.yard_g_s, C, fogc); all((uv, b, a) => S2(uv, ...at_(b), .94, .94, .96, a)); R_.flush(T.yard_g, C, fogc, T.yard_g_n); all((uv, b, a) => S2(uv, ...at_(b), ...k, 0, a)); R_.flush(T.yard_g_s, C, fogc); }
  // 按远近穿插绘制建筑和骨骼，返回亮灯的房子。
  draw(o) {
    const S = this.sim, { S2, to, cast, farm, T } = o, F = farm.f, L = [], lit = [], cov = [], k = 1.02, put = (n, x, y, s = 1, fl = false, l = k) => { const f = F[n]; if (!f) return; to(farm.t); const [ox, oy, w, h] = f.o; S2(f, x + (w / 2 - ox) * s * (fl ? -1 : 1), y + (oy - h / 2) * s, w * s, h * s, 0, l, l, l, 1, 0, fl); };
    const spr = (f, x, y, l = 1, a = 1) => { const [ox, oy, w, h] = f.o; to(f.t); S2(f, x + w / 2 - ox, y + oy - h / 2, w, h, 0, l, l, l * 1.01, a); }, people=this.life.list();
    // 脚手架在工地前片之后画，普通鼠照脚下的 y 穿插到房子和庄稼中间。
    const who=q=>{
      const p=o.rigs.camp(q);
      if (p) {
        if (!q.up) cast(q.x,q.y);
        to(o.mesh); o.rigs.draw(o.mesh,p);
      }
    };
    // 菜
    for (let i = 0; i < 14; i++) { const p = S.plots[i]; if (!p.c || !this.isO(i)) continue; const [u0, v0] = PLOTS[i], g = p.g > .74 ? 2 : p.g > .3 ? 1 : 0, nx = p.c === 'pumpkin' ? 4 : 6; for (let r = 0; r < 3; r++) for (let q = 0; q < nx; q++) { const e = rnd(i * 91 + r * 17 + q * 5), [x, y] = at(u0 - 38 + (q + .5) * 76 / nx + (e - .5) * 5, v0 + (r - 1) * 16 + (rnd(i * 7 + q * 3 + r) - .5) * 3); L.push([y, () => put(p.c + g, x, y - 1, .92 + .2 * e, e < .5, k * (.93 + .14 * e))]); } }
    { const g = this.sign(), f = g && this.pic(farm, 'farm', 1.155); if (f) L.push([g[1], () => spr(f, ...g, o.hot === 'farm' ? 1.3 : 1.04)]); }
    // 开拓空地的木牌：还有地能开就立着，动工了收起来
    if (S.clearingCost && !S.upOf('land')) { const p = S.clearingPoint, [x, y] = toW(p.x, p.y), [w, h] = STAKE, f = [0, 0, 1, 1], b = Math.max(0, this.wink - this.t); f.o = [w / 2, h, w, h]; f.t = farm.stake; L.push([y, () => { cast(x - 7, y + 6); spr(f, x, y, (o.hot === 'land' ? 1.45 : 1.15) + (b % .65) * 1.6); }]); }
    if (this.stoveLv >= 0) { const [x, y] = at(...STOVEAT); L.push([y, () => put('stove' + this.stoveLv, x, y)]); }
    // 小路：盖好的、正在盖的都通上。新铺的一块块冒出来
    this.lanes(farm, S2, to, L); { const f = this.pic(farm, 'post', .833); if (f) for (const p of this.posts) if (!p.bg && this.t > p.t0) L.push([p.y, () => { const s = 1 - (1 - clamp((this.t - p.t0) * 2.6)) ** 2, [ox, oy, w, h] = f.o; to(f.t); S2(f, p.x + (w / 2 - ox) * (p.fl ? -1 : 1), p.y + (oy - h / 2) * s, w, h * s, 0, k, k, k, 1, 0, p.fl); }]); }
    // 房子
    for (const b in S.at_) { const [x, y] = this.pos(b), u = S.upOf(b), lv = S.bLv(b), D = BLD[b], z = ZK(b), hot = o.hot === b ? 1.2 : 1; if (!u && !lv) continue; const n = D.im[(u ? u.lv : lv) - 1].slice(2); { const f = this.pic(farm, n, z); if (f) cov.push([f, x, y]); }
      if (!u || u.mod) { const f = this.pic(farm, n, z); if (!f) continue; const e = [y, () => { spr(f, x, y, hot); lit.push([f, x, y]); const q = baseOf(b); if (q === 'depot' || q === 'saw') this.extra(farm, q, lv, x, y, spr); }]; if (D.flat) e[0] = 1e4 + y; else e[0] += 10; L.push(e); if (D.roof) for (const [m, dy] of ROOF) L.push([y + dy, () => { const f = this.pic(farm, m, z); spr(f, x, y, hot); lit.push([f, x, y]); }]); continue; }
      L.push([y + 10, () => this.raise(farm, u, D, n, lv, x, y, z, spr, to, S2, who, hot, people)]); }
    for (const q of people) if (!q.on) L.push([q.y, () => who(q)]); o.marks?.(L);
    if (S.phase !== 'night') for (const h of this.hens) { const [x, y] = at(h.u, h.v), n = h.st === 1 ? (h.k * 7 & 1) : h.st === 2 ? ((h.k * 3) % 1 < .5 ? 3 : 2) : 2; L.push([y, () => put(`hen${h.c}${n}`, x, y, 1, h.dir < 0)]); }
    L.sort((a, b) => b[0] - a[0]); for (const l of L) l[1]();
    // 路灯亮不亮：刚立起来的闪两下才亮；让前头的房子挡住灯泡的不画光晕，地上的光也收着点
    for (const p of this.posts) { const u = this.t - p.t0 - .7, dx = p.fl ? -7 : 7, bx = p.x + dx, by = p.y + 66; p.on = u <= 0 ? 0 : u < .5 ? +(Math.sin(u * 47) > .1) : 1; p.bx = bx; p.by = by; p.hid = cov.some(([f, x, y]) => y < p.y - 4 && solid(f, (bx - x + f.o[0]) / f.o[2], (y + f.o[1] - by) / f.o[3])); }
    return lit;
  }
  // 小路：底下一层踩实的土，上头一块块木板
  lanes(farm, S2, to, L) {
    const S = this.sim, K = Object.keys(S.at_).filter(b => S.bLv(b) || S.upOf(b)).map(b => S.at_[b]).sort((a, b) => a - b), key = K.join() + JSON.stringify(S.lotXY); if (key !== this.lk) { const old = this.lp && new Set(this.lp.map(q => q.k)); this.lk = key; this.lp = lay(K, S.lotXY); let n = 0; for (const q of this.lp) q.t0 = old && !old.has(q.k) ? this.t + .5 + n++ * .035 : -9;
      for (const p of this.posts) { let d = 1e9, b = null; for (const q of this.lp) { const e = Math.hypot(q.x - p.x, (q.y - p.y) * 1.3); if (e < d) { d = e; b = q; } } if (d < 90 && b && !p.bg) p.fl = b.x < p.x - 2; if (!p.k) { const on = d < 46; if (!on) p.t0 = 1e9; else if (p.t0 > 1e8) p.t0 = b.t0 < 0 ? -9 : b.t0 + .5; } } } if (!this.lp.length) return;
    L.push([3e4, () => { const D = [0, 1, 2, 3].map(i => this.pic(farm, 'dt' + i, 1)); if (!D[0]) return; to(D[0].t); const T = this.t, one = (f, x, y, s, a) => { const [ox, oy, w, h] = f.o; S2(f, x + (w / 2 - ox) * s, y + (oy - h / 2) * s, w * s, h * s, 0, 1, 1, 1, a); };
      for (let i = 0; i < this.lp.length; i += 3) { const q = this.lp[i], a = clamp((T - q.t0) * 3); if (a > 0) one(D[i / 3 & 3], q.x, q.y, .62, .9 * a); }
      for (const q of this.lp) { const a = clamp((T - q.t0) * 5); if (a <= 0 || q.gone) continue; one(this.pic(farm, `pk${q.d}${'abc'[q.v]}`, 1), q.x, q.y + (1 - a) * 9, 1, a); } }]);
  }
  // 仓库、伐木场升了级：旁边的东西多起来
  extra(farm, b, lv, x, y, spr) { if (lv < 2) return; const f = this.pic(farm, 'stump', .8), g = this.pic(farm, 'depot', .56), A = b === 'saw' ? [[-104, -26, f], [96, -30, f]] : [[118, -34, g], [-126, -30, g], [10, -58, g]]; for (let i = 0; i < Math.min(A.length, lv - 1); i++) if (A[i][2]) spr(A[i][2], x + A[i][0], y + A[i][1]); }
  // 正在盖：地基、旧的一点点拆掉、脚手架往上搭、新的一片一片往上铺；帐篷是撑起来的
  raise(farm, u, D, n, was, x, y, z, spr, to, S2, who, hot, people) {
    const p = 1 - u.left / u.w, L = D.S === 'L', f = this.pic(farm, n, z), tops = D.roof ? ROOF.map(q => this.pic(farm, q[0], z)) : [], w0 = f.o[2] * PXU, k = clamp(w0 / 440, .82, 1.3), soft = u.lv - 1 < (D.soft || 0), rise = clamp(p / .14, 0, 1), end = clamp((1 - p) / .03, 0, 1), g = was ? 2 : 1, sc = L ? `scL${g}` : '';
    const rev = (q, v, tent) => { if (!q || v < .01) return; if (v >= 1) return spr(q, x, y, hot); const [ox, oy, w, h] = q.o; to(q.t); if (tent) { const s = .3 + .7 * (1 - (1 - v) ** 2), b = h - oy; S2(q, x + w / 2 - ox, y - b + h * s / 2, w, h * s, 0, hot, hot, hot, Math.min(1, v * 5)); return; }
      const r = 20 / h, H = Math.floor(v / r) * r, bar = (v0, v1, u1) => { const V = q[3] - q[1], U = q[2] - q[0]; S2([q[0], q[3] - v1 * V, q[0] + U * u1, q[3] - v0 * V], x - ox + w * u1 / 2, y + oy - h + h * (v0 + v1) / 2, w * u1, h * (v1 - v0), 0, hot, hot, hot, 1); }; if (H > 0) bar(0, H, 1); const e = Math.round((.14 + .72 * (v - H) / r) * w / 14) * 14 / w; if (e > 0) bar(H, Math.min(1, H + r), Math.min(1, e)); };
    if (!u.compact) spr(this.pic(farm, L ? 'grL' : 'grM', L ? k : .8), x, y); if (was && p < .42) { const q = this.pic(farm, D.im[was - 1].slice(2), z); rev(q, p < .16 ? 1 : 1 - (p - .16) / .26); } if (L && !u.compact) rev(this.pic(farm, sc + 'b', k), Math.min(rise, end)); const a = was ? .42 : L ? .2 : .1; if (p > a) { const v = (p - a) / (.97 - a); if (tops.length) { rev(f, clamp(v * 2.2)); rev(tops[0], clamp(v * 2.2 - .7)); rev(tops[1], clamp(v * 2.2 - 1.2), 1); } else rev(f, v, soft); } if (L && !u.compact) rev(this.pic(farm, sc + 'f', k), Math.min(rise, end)); for (const q of people) if (q.on === u) who(q);
  }
}
