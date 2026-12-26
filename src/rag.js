// 布娃娃：打死的、炸飞的、挨了重的一下没死的，拆成 12 个关节点拿绳子连着自己往下瘫，所以每只倒得都不一样。没死的瘫一会儿再爬起来。
// 只管画面，尸群的物理照旧是一个个球（sim.js）：瘫多久看 S.tum，剩 GU 秒的时候开始爬起来。断了的胳膊腿画的时候不画（body.js）。
import { HEAD, LEG, LEGF, WD, GU, MAX } from './base.js'; import { GRAV_R, topSlope } from './sim.js';
export const RN = 2200, NP = 12, BLEND = .34;                              // 头 颈 腰 胯 | 近肘 近手 远肘 远手 | 近膝 近脚 远膝 远脚
const ST = [[0, 1, 3.7], [1, 2, 5.75], [2, 3, 5.75], [1, 4, 6.9], [4, 5, 6.4], [1, 6, 6.9], [6, 7, 6.4], [3, 8, 8.7], [8, 9, 8.2], [3, 10, 8.7], [10, 11, 8.2]];   // 两点之间多长
const FAR = [[1, 3, 8.6], [0, 2, 8.2], [8, 1, 8.5], [10, 1, 8.5], [3, 9, 6.5], [3, 11, 6.5], [1, 5, 4], [1, 7, 4]];                                                      // 至少离多远（不会对折穿过去）
const LAX = [[1, 3, 11.3, .13], [0, 2, 9.3, .10], [3, 9, 15.6, .035], [3, 11, 15.2, .03], [1, 5, 12, .02], [1, 7, 12.4, .02]];                                                                         // 松松地想伸直，躺下来才是摊开的
const FOLD = [[1, 9, 19, .045], [1, 11, 21, .045], [0, 3, 13, .05], [1, 5, 10, .03], [1, 7, 11, .03]];                                                                                               // 飞在天上的时候蜷着，不伸直
const HINGE = [[3, 8, 9, 1], [3, 10, 11, 1], [1, 4, 5, -1], [1, 6, 7, -1]];                                                                                          // 膝盖、胳膊肘只往一边弯
// 摊平了算得快：关节号先乘 2
const flat = (A, idx) => Float64Array.from(A.flatMap(q => q.map((v, k) => k < idx ? v * 2 : v))), cST = flat(ST, 2), cFAR = flat(FAR, 2), cLAX = flat(LAX, 2), cFOLD = flat(FOLD, 2), cHI = flat(HINGE, 3);
const rr = (a, b) => a + (b - a) * Math.random(), H = 1 / 60;
export class Rags {
  constructor(B) {      // B：body.js 的 Bodies，要它每一格的关节
    this.B = B; this.get = new Uint8Array(RN); this.p = new Float32Array(RN * NP * 2); this.q = new Float32Array(RN * NP * 2); this.body = new Int32Array(RN).fill(-1); this.sc = new Float32Array(RN); this.age = new Float32Array(RN); this.still = new Uint8Array(RN); this.miss = new Uint8Array(RN); this.up = new Float32Array(RN); this.flp = new Float32Array(RN); this.soft = new Uint8Array(RN); this.bx = new Float32Array(RN); this.by = new Float32Array(RN); this.ga = new Float32Array(RN); this.air = new Uint8Array(RN); this.fs = new Float32Array(RN); this.ss = new Float32Array(RN); this.pre = new Float32Array(NP * 2); this.free = []; this.tv = new Int16Array(RN).fill(-1);        // tv：存着的样子还作不作数（horde.js），-1 是又动过了；ga 落地多久了，air 离地几帧了，fs、ss 平滑过的地面高低和坡度
    for (let i = RN - 1; i >= 0; i--) this.free.push(i); this.active = this.cur = this.ln = 0; this.list = new Int32Array(MAX);
  }
  reset(S) { for (let r = 0; r < RN; r++) if (this.body[r] >= 0) { this.body[r] = -1; this.free.push(r); } S.rg.fill(0); }
  drop(S, r, i) { if (this.body[r] < 0) return; this.body[r] = -1; this.free.push(r); if (i !== undefined) S.rg[i] = 0; }
  // 从它现在这一格的姿势开始软
  make(S, i, sc, kind) {
    if (S.rg[i]) return S.rg[i] - 1; if (!this.free.length) return -1; const r = this.free.pop(), f = S.fr[i], brute = S.type[i] === 2, J = this.B.joints(f, S.type[i], S.kd[i]) || this.B.joints(0, S.type[i]), pv = f < 1000 ? 18 : 3, o = r * NP * 2, p = this.p, q = this.q, x = S.ax[i], y0 = S.ay[i] - (S.st[i] ? S.r[i] : S.r0[i]), cy = y0 + pv * sc, rot = S.dro[i], c = Math.cos(rot), s = Math.sin(rot); let vx = S.vx[i], vy = S.vy[i]; const m = Math.hypot(vx, vy), cap = 520; if (m > cap) { vx *= cap / m; vy *= cap / m; }
    S.rg[i] = r + 1; this.tv[r] = -1; this.body[r] = i; this.soft[r] = kind === 'fall' && S.y[i] < S.r0[i] + 8 ? 1 : 0; this.sc[r] = sc; this.age[r] = 0; this.still[r] = 0; this.miss[r] = 0; this.up[r] = 0; this.ga[r] = 0; this.air[r] = 255; this.fs[r] = -1; this.ss[r] = 0; this.bx[r] = x; this.by[r] = S.ay[i];
    const L = J, big = brute ? .55 : 1, V = new Float32Array(NP * 2), add = (k, a, b) => { V[k * 2] += a * big; V[k * 2 + 1] += b * big; }; for (let k = 0; k < NP; k++) add(k, vx / big * .8, vy / big * .8);
    if (kind === 'blast' || kind === 'log') { const w = rr(3, 8.5) * (Math.random() < .5 ? 1 : -1) * (kind === 'log' ? .8 : 1); for (let k = 0; k < NP; k++) { add(k, -w * (L[k * 2 + 1] - (f < 1000 ? 17 : 4)) * sc, w * L[k * 2] * sc); add(k, rr(-70, 70), rr(-50, 90)); } }
    else if (kind === 'tumble') { const w = rr(1.5, 4) * (vx > 0 ? -1 : 1); for (let k = 0; k < NP; k++) add(k, -w * (L[k * 2 + 1] - (f < 1000 ? 17 : 4)) * sc, w * L[k * 2] * sc); add(0, rr(-40, 40), 0); add(5, rr(-60, 60), rr(0, 80)); add(9, rr(-60, 60), rr(0, 50)); }
    else { const nh = S.mi[i] & HEAD, u = nh ? Math.random() * .62 + (Math.random() < .4 ? .38 : 0) : Math.random();
      if (u < .36) { add(0, rr(170, 280), rr(20, 70)); add(1, rr(90, 140), 10); add(2, 30, 0); add(5, rr(20, 120), rr(60, 160)); add(7, rr(20, 120), rr(40, 160)); add(3, -30, 0); }        // 头上挨一枪，往后仰
      else if (u < .70) { for (const k of [9, 11]) { V[k * 2] *= .1; } add(0, rr(-150, -60), -10); add(1, rr(-90, -40), 0); add(5, -30, rr(-20, 60)); add(8, rr(-30, 10), 20); }           // 脚底下一绊，往前扑
      else { add(3, rr(-10, 30), -70); add(1, rr(-20, 20), -50); add(0, rr(-90, 90), 0); add(8, rr(-60, -20), 0); add(10, rr(-50, 0), 0); add(5, rr(-60, 60), 0); }                       // 膝盖一软，坐下去
    }
    for (let k = 0; k < NP; k++) { const lx = L[k * 2] * sc, ly = (L[k * 2 + 1] - pv) * sc, X = x + c * lx - s * ly, Y = cy + s * lx + c * ly; p[o + k * 2] = X; p[o + k * 2 + 1] = Y; q[o + k * 2] = X - V[k * 2] * H; q[o + k * 2 + 1] = Y - V[k * 2 + 1] * H; }
    return r;
  }
  // 谁该软下去、谁该爬起来
  sync(S, scOf) {
    // 名额不够的时候，埋住看不见的先让出来，留给正在飞、正在倒的。满屏都是的时候名额收紧，免得拖慢画面（反正也看不清哪一只）
    const keep = Math.max(0, Math.min(S.n > 12000 ? Math.min(1550, 1000 + (S.n - 12000) * .05) : 1000, (S.n - 3500) * .28)), bur = keep > 300 ? 17 : 30;
    const N = this.ln = S.B.limp(S.n, GU), L = this.list; L.set(S.odd.subarray(0, N));        // 只看用得着的那些，不用每帧把几万只都过一遍
    if (N && this.free.length < 500 + keep) { let m = 160; for (let k = 0; k < N && m; k++) { const i = L[this.cur = (this.cur + 1) % N]; if (S.rg[i] && S.hs[i] > bur) { this.drop(S, S.rg[i] - 1, i); m--; } } }
    const { rg, st, fl, tum, type, mi, hs } = S, room = this.free, a1 = 1 + keep, a2 = 60 + keep * .6;
    for (let k = 0; k < N; k++) {
      const i = L[k]; let r = rg[i] - 1; const dead = st[i], limp = !dead && (fl[i] > 0 || tum[i] > GU); if (r < 0 && !dead && !limp || type[i] > 8) continue;
      if (r < 0) { if (mi[i] === 255 || room.length < (dead ? a1 : a2) || hs[i] > bur) continue; if (dead && S.topAt(S.lane[i], S.x[i]) - S.y[i] - S.r[i] > 24) continue; const w = S.why[i]; r = this.make(S, i, scOf(i), dead ? (w === 2 ? 'blast' : w === 3 ? 'log' : 'fall') : S.fl[i] > .2 ? 'blast' : 'tumble'); if (r >= 0) this.flp[r] = S.fl[i]; continue; }
      if (S.fl[i] > this.flp[r] + .06) { this.up[r] = 0; this.kick(S, i, r); } this.flp[r] = S.fl[i];
      if (dead || limp) { this.up[r] = 0; continue; }
      // 爬起来：仰着的往后撑、趴着的往前撑；两条腿都没了的直接接着爬
      const o = r * NP * 2; if (!this.up[r]) this.get[r] = (S.mi[i] & (LEG | LEGF)) === (LEG | LEGF) ? 2 : this.p[o] > this.p[o + 6] ? 0 : 1;
      this.up[r] += H / BLEND; if (this.up[r] >= 1) { const g = this.get[r]; this.drop(S, r, i); if (g < 2 && S.tum[i] > .1) { S.an[i] = 10 + this.B.id[g ? 'getf' : 'getb']; S.ant[i] = S.t; } else S.an[i] = 255; }
    }
  }
  clip(r) { return 1000 + this.B.C[['getb', 'getf', 'crawl'][this.get[r]]][0]; }      // 爬起来那段动作的头一格
  kick(S, i, r, w = 6) { // 已经躺着的又被炸了一下
    const o = r * NP * 2, p = this.p, q = this.q; let vx = S.vx[i], vy = S.vy[i]; const m = Math.hypot(vx, vy) || 1; if (m > 520) { vx *= 520 / m; vy *= 520 / m; } const cx = p[o + 4], cy = p[o + 5], a = rr(-w, w); for (let k = 0; k < NP; k++) { const j = o + k * 2; q[j] = p[j] - (vx * .8 - a * (p[j + 1] - cy) + rr(-50, 50)) * H; q[j + 1] = p[j + 1] - (vy * .8 + a * (p[j] - cx) + rr(-30, 60)) * H; } this.still[r] = 0; this.up[r] = 0; this.ga[r] = 0;
  }
  // 不抽搐靠四条（12-26 她说“死了的布娃娃偶尔会原地抽搐, 是不是和自己身体部位碰撞有点问题”，说中了）：膝盖胳膊肘的限位、不许对折、想摊平，这些自己跟自己的约束只摆位置、不变成速度（q 一起挪），落了地还要软（.1、.2，原来 .4、.5），不然互相顶着越弹越欢；离地要连着 LIFT 帧才算离地（底下那个球一会儿碰着一会儿没碰着，绷紧蜷起来回换）；
  // 地面高低、坡度取平滑的（活的从上面踩过去，那一列一直在抖）；死了的落地以后动静一点点收到零，收完就定住，只慢慢跟着底下的球挪（那个球让活的踩着挤着一直在抖，跟紧了整只就在原地颤），真被炸起来（kick）、真悬空了才重新软
  step(S) {
    const LIFT = 10, pre = this.pre, p = this.p, q = this.q, HH = H * H, busy = this.active > 600; let act = 0;
    while (S.freed.length) this.drop(S, S.freed.pop());
    const rg = S.rg, L = this.list; for (let k = 0; k < this.ln; k++) {
      const i = L[k];
      const r = rg[i] - 1; if (r < 0 || this.up[r] > 0) continue; this.body[r] = i; const o = r * NP * 2, sc = this.sc[r], x = S.ax[i], y = S.ay[i], rad = S.r[i], dead = S.st[i] > 0, raw = S.con[i] > 0 || y < rad + 2.5; if (raw) this.air[r] = 0; else if (this.air[r] < 255) this.air[r]++; const touch = raw || this.air[r] < LIFT && S.fl[i] <= 0; this.age[r] += H; if (touch) this.ga[r] += H; else if (this.ga[r] > 0) { this.ga[r] = 0; this.still[r] = 0; this.fs[r] = -1; }
      const hid = S.hs[i] > 34; if (this.still[r] > 14 || hid) { const ex = x - this.bx[r], ey = y - this.by[r], fk = !dead ? 1 : Math.abs(ex) + Math.abs(ey) > 14 ? .22 : .09, mx = ex * fk, my = ey * fk; this.bx[r] += mx; this.by[r] += my; if (!hid && !dead && Math.abs(mx) + Math.abs(my) > 3.2) { this.still[r] = 0; } else { for (let k = 0; k < NP; k++) { p[o + k * 2] += mx; p[o + k * 2 + 1] += my; q[o + k * 2] += mx; q[o + k * 2 + 1] += my; } continue; } }
      this.tv[r] = -1; const ga = this.ga[r], set = dead && touch && S.fl[i] <= 0 ? Math.max(0, Math.min(1, busy ? (ga - .5) / .6 : (ga - .75) / .75)) : 0, fk = 1 - .91 * set, mvx = (x - this.bx[r]) * fk, mvy = (y - this.by[r]) * fk; this.bx[r] += mvx; this.by[r] += mvy; act++; if (set > 0) for (let k = 0; k < NP * 2; k++) pre[k] = p[o + k];
      const l = S.lane[i], pile = S.topAt(l, x), sl = touch ? (this.ss[r] += ((pile > 26 ? topSlope(S, l, x) : 0) - this.ss[r]) * (ga < .1 ? 1 : .08)) : 0, fl = touch ? (this.fs[r] = this.fs[r] < 0 || ga < .1 ? y - rad : this.fs[r] + (y - rad - this.fs[r]) * (ga < .5 ? .4 : .14)) : 0, g = GRAV_R * HH * (this.soft[r] ? Math.min(1, .3 + this.age[r] * 1.9) : 1), damp = touch ? .982 - .14 * Math.max(0, Math.min(1, (ga - .4) / .8)) : .994; const heavy = touch && this.age[r] > .5 ? 1.6 : 1; let mv = 0;
      for (let k = 0; k < NP; k++) { const j = o + k * 2, dm = !touch && (k === 0 || k > 4 && k & 1) ? .968 : damp, vx = (p[j] - q[j]) * dm, vy = (p[j + 1] - q[j + 1]) * dm; q[j] = p[j]; q[j + 1] = p[j + 1]; p[j] += vx; p[j + 1] += vy - (k === 2 || k === 3 ? g * heavy : g); }
      // 整个人跟着尸群里的那个球走
      { let cx = (p[o + 2] + p[o + 4] + p[o + 6]) / 3, cy = (p[o + 3] + p[o + 5] + p[o + 7]) / 3; const kx = touch ? .05 : .22, ex = (x - cx) * kx, ey = touch ? 0 : (y + 3 - cy) * .22; for (let k = 0; k < NP; k++) { const j = o + k * 2; p[j] += ex; p[j + 1] += ey; if (!touch) { q[j] += ex * .5; q[j + 1] += ey * .5; } } }
      const bend = .72 + .42 * ((r * .618) % 1);
      for (let it = 0, m = touch && !busy ? 5 : 3; it < m; it++) {
        for (let c = 0; c < cST.length; c += 3) { const u = o + cST[c], v = o + cST[c + 1], ex = p[v] - p[u], ey = p[v + 1] - p[u + 1], d = Math.sqrt(ex * ex + ey * ey) || .01, k = (d - cST[c + 2] * sc) / d * .5, kx = ex * k, ky = ey * k; p[u] += kx; p[u + 1] += ky; p[v] -= kx; p[v + 1] -= ky; }
        for (let c = 0; c < cFAR.length; c += 3) { const u = o + cFAR[c], v = o + cFAR[c + 1], ex = p[v] - p[u], ey = p[v + 1] - p[u + 1], dd = ex * ex + ey * ey, m = cFAR[c + 2] * sc; if (dd < m * m) { const d = Math.sqrt(dd) || .01, k = (d - m) / d * (touch ? .1 : .4), kx = ex * k, ky = ey * k; p[u] += kx; p[u + 1] += ky; p[v] -= kx; p[v + 1] -= ky; q[u] += kx; q[u + 1] += ky; q[v] -= kx; q[v + 1] -= ky; } }
        if (it === 0) { const T = touch ? cLAX : cFOLD, z = touch ? sc : sc * bend; for (let c = 0; c < T.length; c += 4) { const u = o + T[c], v = o + T[c + 1], ex = p[v] - p[u], ey = p[v + 1] - p[u + 1], d = Math.sqrt(ex * ex + ey * ey) || .01, m = T[c + 2] * z; if (touch ? d < m : d > m) { const k = (d - m) / d * T[c + 3], kx = ex * k, ky = ey * k; p[u] += kx; p[u + 1] += ky; p[v] -= kx; p[v + 1] -= ky; if (touch) { q[u] += kx * .7; q[u + 1] += ky * .7; q[v] -= kx * .7; q[v + 1] -= ky * .7; } } } }
        if (it & 1) for (let c = 0; c < cHI.length; c += 4) { const A = o + cHI[c], B = o + cHI[c + 1], C = o + cHI[c + 2], sg = cHI[c + 3], tx = p[B] - p[A], ty = p[B + 1] - p[A + 1], ux = p[C] - p[B], uy = p[C + 1] - p[B + 1], cr0 = (tx * uy - ty * ux) * sg; if (cr0 < 0) { const tl = Math.sqrt(tx * tx + ty * ty) || 1, k = -cr0 / tl * (touch ? .2 : .5) * sg, hx = -ty / tl * k, hy = tx / tl * k; p[C] += hx; p[C + 1] += hy; p[B] -= hx * .5; p[B + 1] -= hy * .5; q[C] += hx; q[C + 1] += hy; q[B] -= hx * .5; q[B + 1] -= hy * .5; } }
        for (let k = 0; k < NP; k++) { const j = o + k * 2, th = (k < 4 ? 2.7 : 1.3) * sc, f = Math.max(th, fl + sl * (p[j] - x) + th); if (p[j + 1] < f && (touch || p[j + 1] < th)) { p[j + 1] = f; const fr = k === 0 || k === 5 || k === 7 || k === 9 || k === 11 ? (this.age[r] > .5 ? .06 : .2) : .42; q[j] += (p[j] - q[j]) * fr; q[j + 1] = Math.max(q[j + 1], p[j + 1] - .15); } if (x > -4 && p[j] < 2.5 && p[j] > -70 && p[j + 1] < S.wallH) { p[j] = 2.5; if (q[j] < 2.5) q[j] = 2.5; } }
      }
      for (let k = 0; k < NP; k++) { const j = o + k * 2, a = p[j] - q[j], b = p[j + 1] - q[j + 1], s2 = a * a + b * b; if (s2 > mv) mv = s2; if (s2 > 170) { const t = 13 / Math.sqrt(s2); q[j] = p[j] - a * t; q[j + 1] = p[j + 1] - b * t; } }
      if (set > 0) { const u = 1 - set; for (let k = 0; k < NP * 2; k++) { const b = k & 1 ? mvy : mvx, v = (p[o + k] - q[o + k]) * u; p[o + k] = pre[k] + b + (p[o + k] - pre[k] - b) * u; q[o + k] = p[o + k] - v; } if (set >= 1) { this.still[r] = 15; continue; } }
      if (touch && (mv < .035 || (!dead && this.age[r] > (busy ? 1.7 : 2.6) && S.fl[i] <= 0))) { if (this.still[r] < 255) this.still[r]++; } else this.still[r] = 0;
    }
    this.active = act;
  }
}
