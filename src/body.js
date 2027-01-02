// 丧尸怎么倒、怎么断、碎块往哪飞。只管画面，尸群的物理还是一个个球（sim.js）。
// 倒下去、炸飞是布娃娃（rag.js），爬起来是画好的动作（tools/paint/death.py）；布娃娃的名额用完了，倒地也用画好的顶上。缺胳膊少腿的用拆开的零件拼。
import { LANES, SHX, SHY, WD, clamp, HEAD, ARM, ARMF, LEG, LEGF, HALF } from './sim.js';
export const NP = 12;      // 头 颈 腰 胯 | 近肘 近手 远肘 远手 | 近膝 近脚 远膝 远脚
// 零件：0 头 1 上身 2 近大臂 3 近小臂 4 近大腿 5 近小腿 6～9 远的那边 10 下身
const bit = (...a) => a.reduce((m, k) => m | 1 << k, 0), ALLP = (1 << 11) - 1;
const keep = (mi, id) => { let m = ALLP; if (mi & HEAD) m &= ~bit(0); if (mi & ARM) m &= ~(id & 1 ? bit(2, 3) : bit(3)); if (mi & ARMF) m &= ~(id & 2 ? bit(6, 7) : bit(7)); if (mi & LEG) m &= ~bit(5); if (mi & LEGF) m &= ~bit(9); if (mi & HALF) m &= ~bit(10, 4, 5, 8, 9); return m; };
export const keepOf = keep;
const JOF = [[1, 0], [1, 2], [1, 4], [4, 5], [3, 8], [8, 9], [1, 6], [6, 7], [3, 10], [10, 11], [3, 2]];     // 每块零件两头是哪两个关节
export const CUT = [[0, 1, 1.9, 1, 0], [2, 1, 1.7, 1, 4], [3, 4, 1.45, 2, 5], [6, 1, 1.5, 1, 6], [7, 6, 1.3, 6, 7], [4, 3, 2.4, 10, 8], [5, 8, 1.9, 4, 9], [8, 3, 2.2, 10, 10], [9, 10, 1.7, 8, 11], [10, 2, 3.3, 1, 3]];      // 零件、断在哪个关节、断口多大、接在哪块上、往哪个关节去
const rr = (a, b) => a + (b - a) * Math.random(), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export class Bodies {
  constructor(J, E, F) {      // J 是 zomb.json，E 是 elite.json，F 是 foe2.json
    const conv = P => P.map(q => { const [h, n, p, ...r] = q; return Float32Array.from([h, n, [(n[0] + p[0]) / 2, (n[1] + p[1]) / 2], p, ...r].flat()); });
    this.pose = conv(J.pose); this.poseB = conv(J.poseB); this.dp = conv(J.dpose); this.dpB = conv(J.dposeB); this.eP = E ? E.pose.map(conv) : []; this.eD = E ? E.dpose.map(conv) : []; this.kP = []; if (F) for (const n in F.k) this.kP[F.k[n].i] = conv(F.k[n].pose); this.C = J.clips; this.N = Object.keys(J.clips); this.id = Object.fromEntries(this.N.map((k, i) => [k, i])); this.fps = J.fps; this.f = 0; this.ro = 0; this.air = false; this.gibs = []; this.out = new Float32Array(NP * 2);
  }
  // kd 是哪一种变种（foe2.js）。尸犬没有倒地的动作，趴着的顶上；披甲冲撞者是大块头的骨架
  joints(f, ty, kd = 0) { const e = ty - 4, K = kd > 1 && this.kP[kd]; if (K) { if (kd === 2) return K[f >= 1000 ? 32 : f]; if (f < 1000) return K[f]; if (kd === 11) return this.dpB[f - 1000]; } return f >= 1000 ? (ty === 2 ? this.dpB : this.eD[e] || this.dp)[f - 1000] : (ty === 2 ? this.poseB : this.eP[e] || this.pose)[f]; }
  // 躺在坡上就顺着坡
  lean(S, i, dep, k = 1) { const x = S.x[i], l = S.lane[i], til = (S.id[i] * 7919 % 100) / 100 - .5, sl = k && S.topAt(l, x) > 26 ? (S.topAt(l, x - 22) - S.topAt(l, x + 22)) / 44 : 0; return k * (-Math.atan(clamp(sl, -.7, 1.7)) + til * (dep > 6 || S.ay[i] > 24 ? .55 : .12)); }
  // 一死，看它当时在干什么、让什么打的，挑一种倒法
  how(S, i, dep) {
    const w = S.why[i], u = Math.random(), sp = -S.avx[i]; if ((S.mi[i] & (LEG | LEGF)) === (LEG | LEGF)) return 'landf'; if (S.mi[i] & (LEG | LEGF)) return u < .6 ? 'fwd' : 'sink'; if (S.mi[i] & HEAD) return u < .55 ? 'sink' : 'back';
    if (S.ay[i] > S.r0[i] + 12 || dep > 12) return u < .72 ? 'slump' : u < .88 ? 'sink' : 'back'; if (w === 4 || w === 5) return u < .6 ? 'sink' : 'fwd'; if (sp > 88) return u < .66 ? 'dive' : u < .82 ? 'back' : 'fwd'; if (w === 2) return u < .5 ? 'back' : u < .8 ? 'fwd' : 'sink'; return u < .32 ? 'back' : u < .68 ? 'sink' : 'fwd';
  }
  dur(n) { return (this.C[n][1] - 1) / this.fps; }
  // 倒着的、飞着的、正在爬起来的这会儿是哪一格。没倒就返回 false
  down(S, i, dep) {
    const t = S.t, dead = S.st[i], fl = S.fl[i] > 0, tum = S.tum[i] > 0, on = S.an[i] >= 10 && S.an[i] < 200; if (!dead && !fl && !tum && !on) return false;
    const vx = S.vx[i], sp = Math.hypot(vx, S.vy[i]), touch = S.con[i] > 0 || S.y[i] < S.r[i] + 3, fly = fl && sp > 110 && !(touch && S.vy[i] < 40), crawl = (S.mi[i] & (LEG | LEGF)) === (LEG | LEGF), rate = S.type[i] === 2 ? .78 : 1;
    let n = on ? this.N[S.an[i] - 10] : ''; const go = (k, at = 0) => { n = k; S.an[i] = 10 + this.id[k]; S.ant[i] = t - at / rate; };
    if (!on) { if (!dead && crawl) return false; if (fly) go(vx > 0 ? 'airb' : 'airf'); else if (dead) go(this.how(S, i, dep)); else if (S.tum[i] > .56 || fl) go(vx > -10 ? 'back' : 'fwd'); else go('reel'); }
    let u = (t - S.ant[i]) * rate; const D = this.dur(n);
    if (n === 'airb' || n === 'airf') { if (!fly && (touch || !fl)) { go(n === 'airb' ? 'landb' : 'landf'); u = 0; } }
    else if (fly && S.fl[i] > .2 && sp > 170 && u > .1) { go(vx > 0 ? 'airb' : 'airf', .4); u = .4; }        // 躺着的又被掀起来
    else if (dead) { if (n === 'reel') { go(this.how(S, i, dep)); u = 0; } else if (n[0] === 'g') { go(n === 'getb' ? 'landb' : 'landf', u < .3 ? 1 : 0); u = (t - S.ant[i]) * rate; } }
    else if (n === 'reel' || n[0] === 'g') { if (u >= D) { S.an[i] = 255; return false; } }
    else if (!fl && S.tum[i] <= .56 && u > .34) { if (crawl) { S.an[i] = 255; return false; } go(n === 'back' || n === 'landb' ? 'getb' : 'getf'); u = 0; }
    const c = this.C[n]; this.f = 1000 + c[0] + Math.min(c[1] - 1, Math.max(0, u * this.fps | 0)); this.air = n[0] === 'a';
    const k = n[0] === 'a' || n === 'reel' ? 0 : n[0] === 'g' ? 1 - ss(0, .4, u) : n[0] === 'l' ? 1 : n === 'slump' ? ss(0, .3, u) : ss(.3, .6, u), to = this.air ? ((S.id[i] * 7919 % 100) / 100 - .5) * .5 : this.lean(S, i, dep, k);
    this.ro = S.dro[i] = S.dro[i] + (to - S.dro[i]) * (this.air ? .1 : .2); return true;
  }
  // ---------- 碎块 ----------
  // e：在哪、哪种丧尸、断的时候是哪一格、断了哪几样（all 整个打碎）、多大劲
  gib(e, sc) {
    const J = e.J || this.joints(e.f, e.ty, e.kd) || this.pose[0], add = (m, k) => {
      let cx = 0, cy = 0, c = 0; for (let q = 0; q < 11; q++) if (m >> q & 1) for (const j of JOF[q]) { cx += J[j * 2]; cy += J[j * 2 + 1]; c++; } cx /= c; cy /= c; let q0 = 0; while (!(m >> q0 & 1)) q0++; const [a, b] = JOF[q0 === 10 ? 4 : q0];
      const C = Math.cos(e.ro), Q = Math.sin(e.ro), w = e.p * rr(.45, 1.15) * k, d = rr(.25, 2.5), dx = Math.cos(d) * .8 + (e.vx > 0 ? .35 : e.vx < 0 ? -.35 : 0); if (this.gibs.length > 760) this.gibs.shift();
      this.gibs.push({ m, J, cx, cy, v: e.v, ty: e.ty, kd: e.kd, id: e.id, sc, x: e.x + (C * cx - Q * cy) * sc, y: e.y + (Q * cx + C * cy) * sc, z: clamp(e.z + rr(-.02, .02), .01, 1), vz: rr(-.05, .05), vx: e.vx * .5 + dx * w, vy: Math.max(0, e.vy) * .4 + Math.sin(d) * w * .85, a: e.ro, va: rr(-1, 1) * Math.min(13, 3 + w / 26), ax: Math.atan2(J[b * 2 + 1] - J[a * 2 + 1], J[b * 2] - J[a * 2]), t: 0, rest: 0, life: rr(7, 13), burn: e.burn });
    }, K = keep(e.had, e.id);
    if (e.all) { for (const m of [bit(0), bit(1, 2, 3), bit(6, 7), bit(10, 4, 5), bit(8, 9)]) if ((m & K) && Math.random() < .92) add(m & K, 1); return; }
    const L = K & ~keep(e.had | e.m, e.id); if (L & bit(0)) add(bit(0), .9); if (L & bit(3)) add(L & bit(2, 3), .9); if (L & bit(7)) add(L & bit(6, 7), .9); if (e.m & HALF) add(L & bit(10, 4, 5, 8, 9), .35); else { if (L & bit(5)) add(bit(5), .7); if (L & bit(9)) add(bit(9), .7); }
  }
  step(dt, S, drip) {
    for (let k = this.gibs.length - 1; k >= 0; k--) { const g = this.gibs[k]; g.t += dt; const l = clamp((g.z * LANES) | 0, 0, LANES - 1), top = S.topAt(l, g.x), fy = (g.x < 0 && g.x > -WD && g.y > S.wallH - 14 ? S.wallH : top > 20 ? top * .93 : 0) + 2.2 * g.sc;
      if (g.t > g.life) { this.gibs.splice(k, 1); continue; }
      if (g.rest) { g.y += (fy - g.y) * Math.min(1, dt * 6); g.a += g.da * Math.min(1, dt * 9); g.da -= g.da * Math.min(1, dt * 9); if (g.y - fy > 16) g.rest = 0; continue; }
      g.vy -= 1050 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z = clamp(g.z + g.vz * dt, .01, 1); g.a += g.va * dt; if (g.t < .7 && Math.random() < dt * 26) drip(g);
      if (g.x < 4 && g.x > -8 && g.y < S.wallH) { g.x = 4; g.vx = Math.abs(g.vx) * .3; }
      if (g.y < fy) { g.y = fy; if (g.vy < -150) { g.vy *= -.24; g.vx *= .5; g.va *= -.45; g.vz *= .4; drip(g); } else { g.rest = 1; let d = -(g.a + g.ax) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; g.da = d + rr(-.12, .12); } }
    }
  }
  // 身子这一格的关节在哪
  at(f, ty, x, y, ro, sc, piv, kd = 0) { const J = this.joints(f, ty, kd), o = this.out, C = Math.cos(ro), Q = Math.sin(ro); for (let k = 0; k < NP; k++) { const a = J[k * 2] * sc, b = (J[k * 2 + 1] - piv) * sc; o[k * 2] = x + C * a - Q * b; o[k * 2 + 1] = y + piv * sc + Q * a + C * b; } return o; }
}
// 断口：m 里有的零件，它本来接着的那块没了，就在接的地方露一截
export const cuts = (m, fn) => { for (const [p, j, r, q, to] of CUT) { const a = m >> p & 1, b = m >> q & 1; if (a !== b) fn(j, r, to, a); } };
