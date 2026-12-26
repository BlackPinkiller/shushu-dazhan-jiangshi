// 后勤的鼠鼠在后院怎么过（12-26 她要的：“城墙后面新增后勤鼠鼠的活动,能看到他们在种地,做饭,日常,学习等等”）：吃饭、上课、修枪、劈柴、补木板、晾衣服、搬箱子、打牌、看书、烤火、打盹。
// 只管样子，不碰数值。后勤有几只，院子里就有几只；种地、做饭、看病的归 yard.js 画。
// 加一样活动：FR 里写用哪几格，SPOT 里写在哪儿、白天夜里各多想去；画在 tools/paint/camp.py 的 DAILY，家什在 tools/scene/life.py
const R = Math.random, rr = (a, b) => a + (b - a) * R();
// 家什摆在哪（后院的平面坐标）；第三个数是它挡住谁：比这个远的鼠先画
export const PROPS = { table: [-1856, -250, 12], bench: [-1698, -250, 10], board: [-1546, -248, 12], fire: [-1820, -352, 6], cards: [-1696, -350, 8], beds: [-1560, -372, 14], saw: [-1350, -338, 9], stump: [-972, 10, 8] };       // 高的靠后，矮的靠前，免得挡住
// 后勤岗位自己的家什：岗位开了才摆出来
export const PPROP = { ammo: [-1450, -455, 10], radio: [-1570, 64, 12], depot: [-1270, -490, 12], wash: [-1338, 34, 8] };
// 一个活动用哪几格：t 走到第几秒
const cyc = (n, s, k) => t => n + ((t * s) | 0) % k, FR = {
  eat: cyc('x.dine', 5, 4), read: t => 'x.lrd' + (t % 6 < 3 ? 0 : t % 6 < 5.6 ? 1 : 2), teach: t => 'x.ltc' + [0, 1, 0, 2][(t * .8 | 0) % 4], listen: (t, s) => 'x.lls' + (s > .72 && t % 7 < 1.6 ? 2 : (t * .5 + s * 5 | 0) % 3 === 1 ? 1 : 0),
  chop: t => { const u = t % 1.5; return 'x.lch' + (u < .5 ? 0 : u < .62 ? 1 : u < 1.1 ? 2 : 3); }, clean: t => 'x.lcl' + [0, 1, 2, 1][(t * 2.6 | 0) % 4], hang: cyc('x.lhg', 1.3, 2), knock: t => { const u = t % .8; return 'x.lhm' + (u < .36 ? 0 : u < .44 ? 1 : 2); },
  till: t => { let u = t % 1.08, k = 0; for (const a of [.42, .1, .22]) { if (u <= a) break; u -= a; k++; } return 'x.farmh' + k; }, pour: cyc('x.farmp', 5, 2),
  card: (t, s) => 'x.lcd' + ((t + s * 6) % 5 < 1.1 ? 1 : 0), play: cyc('x.lgt', 2.4, 2), warm: (t, s) => 'x.lwm' + ((t * .4 + s * 3 | 0) % 2), nap: t => 'x.nap' + [0, 1, 2, 1, 0, 3][(t * 1.6 | 0) % 6], wash: cyc('x.wash', 10, 6), look: cyc('x.look', 1.4, 4), idle: cyc('x.idle', 2, 4),
};
// 位置：家什、离它多少、脚底抬多高、朝左、做什么；d 白天多想去，n 夜里多想去；j 哪种活计的更爱去；w 从哪条道过去；o 只有派到那个岗位的才去
// 各个岗位守着哪些家什；AT 反过来查
const AT = { gun: ['bench'], ammo: ['ammo'], saw: ['saw'], class: ['board'], camp: ['fire', 'beds'], wash: ['wash'], radio: ['radio'], depot: ['depot'] }, OWN = {}; for (const k in AT) for (const p of AT[k]) OWN[p] = k;
const S_ = (p, L) => L.map(([a, b, up, l, act, d, n, j]) => ({ u: (PROPS[p] || PPROP[p])[0] + a, v: (PROPS[p] || PPROP[p])[1] + b, o: PPROP[p] ? 1 : 0, up, l, act, d, n, j, p })), at0 = (u, v, act, d, n, j, l = 0) => ({ u, v, up: 0, l, act, d, n, j });
export const SPOT = [
  ...S_('table', [[-40, -11, 9, 0, 'eat', 9, 1], [-14, -11, 9, 1, 'eat', 9, 1], [12, -11, 9, 0, 'read', 5, 5], [38, -11, 9, 1, 'eat', 9, 2], [-26, 26, 8, 0, 'eat', 8, 1], [20, 26, 8, 1, 'eat', 8, 1]]),
  ...S_('board', [[10, -3, 0, 0, 'teach', 8, 4, 'rp'], [-28, 4, 10, 0, 'listen', 7, 3, 'rp'], [-56, 6, 10, 0, 'listen', 7, 3, 'rp'], [-84, 3, 10, 0, 'listen', 6, 2, 'rp'], [-42, -18, 10, 0, 'listen', 7, 3, 'rp'], [-70, -16, 10, 0, 'listen', 6, 2, 'rp'], [66, -12, 0, 1, 'read', 4, 3, 'rp']]),
  ...S_('bench', [[-62, 1, 11, 0, 'clean', 7, 8, 'part'], [-14, -13, 0, 0, 'clean', 7, 7, 'part'], [38, -15, 0, 1, 'clean', 5, 6, 'part']]),
  ...S_('fire', [[-50, 12, 8, 0, 'warm', 2, 8], [-54, -3, 8, 0, 'play', 3, 9], [48, 14, 8, 1, 'eat', 3, 6], [44, -1, 8, 1, 'warm', 2, 8], [-10, 35, 7, 0, 'read', 4, 5], [12, 36, 7, 1, 'warm', 2, 7]]),
  ...S_('cards', [[-35, 3, 10, 0, 'card', 5, 7], [35, 3, 10, 1, 'card', 5, 7]]),
  ...S_('beds', [[-74, -12, 3, 0, 'nap', 2, 7, 'z'], [-22, -16, 3, 1, 'nap', 2, 7, 'z'], [30, -14, 3, 0, 'nap', 1, 7, 'z'], [80, -10, 3, 1, 'nap', 1, 7, 'z']]),
  ...S_('saw', [[-36, -6, 0, 0, 'knock', 7, 4, 'wall'], [36, -8, 0, 1, 'knock', 6, 3, 'wall']]), ...S_('stump', [[-28, 3, 0, 0, 'chop', 6, 2, 'part']]),
  ...S_('beds', [[-46, -32, 0, 0, 'look', 9, 6], [12, -34, 0, 1, 'idle', 9, 6]]).map(s => ({ ...s, o: 1 })),
  ...S_('ammo', [[-24, -14, 0, 0, 'clean', 9, 6], [22, -15, 0, 1, 'knock', 9, 6], [54, -20, 0, 1, 'clean', 7, 4]]), ...S_('radio', [[-14, -14, 0, 0, 'listen', 9, 9], [20, -15, 0, 1, 'read', 8, 6], [54, -14, 0, 1, 'look', 6, 3]]),
  ...S_('depot', [[-42, -18, 0, 0, 'look', 7, 4], [6, -20, 0, 1, 'read', 8, 5], [46, -17, 0, 0, 'idle', 6, 3]]), ...S_('wash', [[-10, -14, 0, 0, 'pour', 9, 5], [8, 10, 0, 0, 'hang', 9, 3], [-30, 10, 0, 1, 'hang', 8, 3]]),
  at0(-1346, 44, 'hang', 5, 0, 'wall'), at0(-2004, 42, 'hang', 4, 0, 'wall'), at0(-1272, -80, 'wash', 4, 1), at0(-1246, -78, 'wash', 3, 1, null, 1), at0(-1424, -84, 'idle', 1, 1), at0(-1640, -302, 'look', 1, 2), at0(-1950, -300, 'nap', 1, 4, 'z'), at0(-1070, -30, 'eat', 4, 1), at0(-1108, -26, 'eat', 4, 1, null, 1), at0(-1300, 0, 'read', 2, 1, 'rp'), at0(-1096, -159, 'till', 40, 0, 'farm'), at0(-1104, -227, 'pour', 40, 0, 'farm', 1),
];
// 走的道：绕开菜地、鸡舍和医务室
const NODE = [[-1040, -72], [-1262, -90], [-1462, -94], [-1590, -98], [-1458, -190], [-1640, -192], [-1780, -192], [-1950, -192], [-1458, -302], [-1624, -304], [-1786, -304], [-1418, -326], [-1240, -40], [-1120, -44], [-1012, -26], [-1400, -84], [-1500, 40], [-1960, -40], [-1350, 26], [-1036, -159], [-1036, -227], [-1372, -440], [-1366, -486]], EDGES = [[11, 21], [21, 22], [0, 19], [19, 20], [0, 1], [0, 13], [1, 12], [12, 13], [13, 14], [0, 14], [1, 15], [15, 2], [2, 3], [2, 4], [4, 5], [5, 6], [6, 7], [4, 8], [8, 9], [9, 10], [5, 9], [6, 10], [8, 11], [3, 16], [16, 18], [7, 17]];
const G_ = NODE.map((a, i) => EDGES.filter(e => e.includes(i)).map(e => { const j = e[0] === i ? e[1] : e[0], b = NODE[j]; return [j, Math.hypot(a[0] - b[0], a[1] - b[1])]; })), near = (u, v) => { let b = 0, bd = 1e9; NODE.forEach(([a, c], i) => { const d = Math.hypot(a - u, (c - v) * 1.6); if (d < bd) { bd = d; b = i; } }); return b; };
const route = (u, v, u2, v2) => { if (Math.hypot(u - u2, v - v2) < 90) return [[u2, v2]]; const a = near(u, v), b = near(u2, v2), D = NODE.map(() => 1e9), P = [], Q = new Set([a]); D[a] = 0; while (Q.size) { let i = -1; for (const q of Q) if (i < 0 || D[q] < D[i]) i = q; Q.delete(i); if (i === b) break; for (const [j, d] of G_[i]) if (D[i] + d < D[j]) { D[j] = D[i] + d; P[j] = i; Q.add(j); } } const o = [[u2, v2]]; for (let i = b; i !== undefined; i = P[i]) o.unshift(NODE[i].map((q, k) => q + rr(-5, 5) * (k ? .5 : 1))); return o; };
const HAUL = [[0, 6], [0, 5], [6, 0], [11, 3], [0, 11], [5, 0]];       // 搬箱子：从哪个路口到哪个路口
export class Life {
  constructor(sim) { this.sim = sim; this.L = []; this.K = []; this.V = Array.from({ length: 14 }, (_, i) => ({ id: -1 - i, coat: (i * 7 + 2) % 16, job: 'v' })); }
  // 院子里有谁：后勤里闲着的；夜里菜农、炊事员收了工也算
  // 镇上的住户补到十几只：头几夜后勤没几只鼠，院子也不空；没派菜农的时候下地的也是他们
  who() { const S = this.sim, d = S.phase === 'day', W = this.staff(S, d); return W.concat(this.V.slice(0, Math.max(4, (d ? 14 : 9) - W.length))); }
  staff(S, d) { return S.bench().filter(r => !r.core && r.job !== 'nurse' && r.job !== 'doc' && !(d && (r.job === 'cook' || r.job === 'farm') && S.crewCap(r.job))); }
  pick(f, r) {
    const S = this.sim, night = S.phase !== 'day', P = r.job && r.job.slice(0, 2) === 'p_' ? r.job.slice(2) : '', at = P && AT[P], duty = at && (night ? R() < .6 : S.pt > 12 || R() < .4), z = r.job === 'v' ? 0 : S.tired(r), used = new Set(this.L.filter(q => q !== f && q.s).map(q => q.s)); let T = 0; const C = [];
    for (const s of SPOT) { if (used.has(s) || s === f.s0 && !duty) continue; let w = night ? s.n : s.d; if (!w || s.o && OWN[s.p] !== P || s.p && OWN[s.p] !== P && (s.p === 'bench' || s.p === 'saw' || s.act === 'teach') && S.crew('p_' + OWN[s.p]).length || s.j === 'farm' && (r.job !== 'v' || !S.gardenOn || S.crew('farm').length)) continue; if (s.act === 'eat' && !night && S.pt < 14) w *= 2; if (duty) w *= at.includes(s.p) && s.act !== 'nap' ? 40 : .02; if (s.j === r.job) w *= 2.6; if (s.j === 'z' && z) w *= 4 * z; if (f.u !== undefined) w *= 1 / (1 + Math.hypot(f.u - s.u, f.v - s.v) / 420); C.push([s, w]); T += w; }
    if ((P === 'depot' ? R() < .4 : (r.job === 'part' || r.job === 'wall') && R() < .16 && !z) || !C.length) return null; let q = R() * T; for (const [s, w] of C) if ((q -= w) <= 0) return s; return C[C.length - 1][0];
  }
  // 找下一件事做。now：直接摆在那儿，不走过去
  next(f, r, now) {
    const s = this.pick(f, r); f.s0 = f.s; f.s = s; f.box = 0; f.q = []; f.t = rr(8, 20); f.wk = R() * 9; if (s) { if (now) { f.u = s.u; f.v = s.v; f.act = s.act; } else f.q = route(f.u, f.v, s.u, s.v); return; }
    if (r.job === 'part' || r.job === 'wall' || r.job === 'p_depot' || R() < .4) { const [a, b] = r.job === 'p_depot' ? (R() < .5 ? [0, 22] : [22, 0]) : HAUL[(R() * HAUL.length) | 0]; if (f.u === undefined) [f.u, f.v] = NODE[a]; const A = route(f.u, f.v, ...NODE[a]), B = route(...NODE[a], ...NODE[b]); f.q = [...A, ['box'], ...B, ['drop']]; f.t = .6; f.act = 'idle'; } else { const n = NODE[(R() * NODE.length) | 0], u = n[0] + rr(-24, 24), v = n[1] + rr(-6, 6); if (now) { f.u = u; f.v = v; } else f.q = route(f.u, f.v, u, v); f.act = R() < .5 ? 'look' : 'idle'; f.t = rr(3, 7); }
  }
  step(dt, on) {
    const S = this.sim; if (!S.campOn) { this.L.length = 0; return; } if (!on) { this.off = 1; return; } const W = this.who(), ids = new Map(W.map(r => [r.id, r])), first = this.off || !this.L.length; if (first) this.L.length = 0; this.off = 0; const night = S.phase !== 'day'; this.kids(dt); if (night !== this.nt) { this.nt = night; for (const f of this.L) if (!f.q.length) f.t = Math.min(f.t, rr(.5, 9)); }
    for (let i = this.L.length - 1; i >= 0; i--) if (!ids.has(this.L[i].id)) this.L.splice(i, 1); if (this.L.length < W.length) { const H = new Set(this.L.map(f => f.id)); for (const r of W) if (!H.has(r.id)) { const f = { id: r.id, coat: r.coat, sd: R(), dir: 1, q: [], wk: 0, act: 'idle' }; if (!first) [f.u, f.v] = NODE[0]; this.next(f, r, first); if (first) f.t *= R(); this.L.push(f); } }
    for (const f of this.L) {
      if (f.q.length) { const [u, v] = f.q[0]; if (u === 'box' || u === 'drop') { f.box = u === 'box' ? 1 : 0; f.q.shift(); if (!f.q.length) f.walk = 0; continue; } const a = u - f.u, b = v - f.v, d = Math.hypot(a + .391 * b, .826 * b), st = (f.box ? 50 : 62) * dt; f.walk = 1; if (d <= st + .2) { f.u = u; f.v = v; f.q.shift(); if (!f.q.length) { f.walk = 0; if (f.s) { f.act = f.s.act; f.dir = f.s.l ? -1 : 1; } } } else { f.u += a * st / d; f.v += b * st / d; const vx = a + .391 * b; if (Math.abs(vx) > 2) f.dir = vx < 0 ? -1 : 1; f.wk += st / 26; } continue; }
      if (f.s) f.dir = f.s.l ? -1 : 1; f.wk += dt; if ((f.t -= dt) <= 0) this.next(f, ids.get(f.id), 0);
    }
  }
  // 鼠崽：两三只，追着跑，跑一阵停下来喘口气。天黑了回屋
  kids(dt) {
    const S = this.sim, K = this.K; if (S.phase !== 'day' || S.night < 5) { K.length = 0; return; } if (!K.length) for (let i = 0; i < (S.night > 14 ? 3 : 2); i++) K.push({ coat: [9, 3, 12][i], wk: R(), dir: 1, q: [], t: .2 + i * .34, u: 0, v: 0 }); const A = K[0];
    if (A.u === 0) { const n = NODE[4]; for (const k of K) { k.u = n[0] + rr(-20, 20); k.v = n[1]; } }
    for (const k of K) { if (!k.q.length) { k.run = 0; k.wk += dt; if ((k.t -= dt) > 0) continue; if (k === A) { const n = [2, 5, 6, 8, 9, 15, 3][(R() * 7) | 0], P = route(A.u, A.v, NODE[n][0] + rr(-20, 20), NODE[n][1] + rr(-8, 8)); K.forEach((q, i) => { q.nx = P.map(([a, b]) => [a + rr(-9, 9), b + rr(-5, 5)]); q.t = i * .34; }); A.t = 0; } if (k.nx) { k.q = k.nx; k.nx = null; } else k.t = .1; continue; }
      const [u, v] = k.q[0], a = u - k.u, b = v - k.v, d = Math.hypot(a + .391 * b, .826 * b), st = 118 * dt; k.run = 1; if (d <= st + .2) { k.u = u; k.v = v; k.q.shift(); if (!k.q.length) k.t = k === A ? rr(1.4, 3.6) : .1; } else { k.u += a * st / d; k.v += b * st / d; const vx = a + .391 * b; if (Math.abs(vx) > 2) k.dir = vx < 0 ? -1 : 1; k.wk += st / 24; } }
  }
  // [远近, 帧名, u, v, 抬高, 朝左, 毛色, 多大]
  list() { return this.K.map(k => [k.v, k.run ? 'x.run' + (((k.wk % 1) * 8) | 0) : 'x.idle' + ((k.wk * 3 | 0) % 4), k.u, k.v, 0, k.dir < 0, k.coat, .66]).concat(this.people()); }
  people() { return this.L.map(f => f.walk ? [f.v, (f.box ? 'x.lca' : 'x.walk') + (((f.wk % 1) * 8) | 0), f.u, f.v, 0, f.dir < 0, f.coat] : [f.v, FR[f.act](f.wk, f.sd), f.u, f.v, f.s ? f.s.up : 0, f.dir < 0, f.coat]); }
}
