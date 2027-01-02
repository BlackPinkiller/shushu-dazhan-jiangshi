// 丧尸怎么画：站着的、倒着的是一整张，缺胳膊少腿的和布娃娃是一块块拼的。人多的时候时间全花在这儿，所以：
// 常见的几种走编好的那段（men.js），这儿管少见的、标题页往外跑的；两边是同一套，改一边要改另一边（tools/wasm/men.py）。
// 拼好的样子存下来（parts 算、R.many 往外搬），同一格、同样断法的都用同一份；躺稳了的布娃娃也只算一次；屏幕外的、埋严实的不画。
import { SHX, SHY, HEAD, clamp } from './base.js'; import { NP, cuts, keepOf } from './body.js'; import * as Art from './art.js'; import { BASH } from './elite.js';
const FULL = [0, 0, 1, 1, 0, 0, 1, 1], fr1 = v => v - Math.floor(v), D26 = 26, UP = -2.625, LO = 3.125, ST = 12, PMAX = 20;        // ST：一块存几个数 [图里的四个边, x, y, 宽, 高, 转多少, 红, 绿, 蓝]
const ESC = { 2: 1.95, 3: 1.28, 4: 1.25, 5: 1.2, 6: 1.15, 7: 1.2, 8: 1.25 }; export const KSC = { 2: 1.12, 5: 1.32, 7: 2.05, 11: 1.86, 12: 1.42, 13: 1.42 }; export const scSz = (ty, r0, kd = 0) => KSC[kd] || ESC[ty] || r0 / 8 * 1.1;
let O, k = 0; const put = (r, x, y, w, h, a, cr, cg, cb) => { const o = k++ * ST, t = r.t; if (t) { const c = Math.cos(a), s = Math.sin(a), u = t[4] * w, v = t[5] * h; x += c * u - s * v; y += s * u + c * v; w *= t[6]; h *= t[7]; r = t; } O[o] = r[0]; O[o + 1] = r[1]; O[o + 2] = r[2]; O[o + 3] = r[3]; O[o + 4] = x; O[o + 5] = y; O[o + 6] = w; O[o + 7] = h; O[o + 8] = a; O[o + 9] = cr; O[o + 10] = cg; O[o + 11] = cb; };
const limb = (r, q, a, b, sc, f) => { a *= 2; b *= 2; const x = q[a], y = q[a + 1], dx = q[b] - x, dy = q[b + 1] - y, d = 9 * sc / (Math.sqrt(dx * dx + dy * dy) || 1); put(r, x + dx * d, y + dy * d, D26 * sc, D26 * sc, Math.atan2(dx, -dy), f ? .8 : 1, f ? .8 : 1, f ? .82 : 1); };
// 拆开画一只：q 是 12 个关节，m 还剩哪几块，先画远的那边。写进 out，返回几块
export function parts(P, stump, q, sc, m, out) {
  O = out; k = 0;
  // 断口垫在后头，只从断的那头露出一点烂边
  if (m !== 2047) cuts(m, (j, r, to, a) => { const dx = (q[j * 2] - q[to * 2]) * (a ? 1 : -1), dy = (q[j * 2 + 1] - q[to * 2 + 1]) * (a ? 1 : -1), e = r * .62 * sc / (Math.sqrt(dx * dx + dy * dy) || 1), d = r * 1.9 * sc, c = to === 6 || to === 7 || to === 10 || to === 11 ? .8 : 1; if (k < PMAX) put(P.stump || stump, q[j * 2] + dx * e, q[j * 2 + 1] + dy * e, d, d, j * 1.7 + to, c, c, c); });
  if (m >> 6 & 1) limb(P[6], q, 1, 6, sc, 1); if (m >> 7 & 1) limb(P[7], q, 6, 7, sc, 1); if (m >> 9 & 1) limb(P[9], q, 10, 11, sc, 1); if (m >> 8 & 1) limb(P[8], q, 3, 10, sc, 1); if (m >> 5 & 1) limb(P[5], q, 8, 9, sc, 0); if (m >> 4 & 1) limb(P[4], q, 3, 8, sc, 0);
  for (let n = 0; n < 2; n++) { if (!(m >> (n ? 1 : 10) & 1)) continue; const a = n ? 2 : 4, ux = q[a] - q[a + 2], uy = q[a + 1] - q[a + 3], d = (n ? UP : LO) * sc / (Math.sqrt(ux * ux + uy * uy) || 1); put(n ? P.up : P.lo, (q[a] + q[a + 2]) / 2 + ux * d, (q[a + 1] + q[a + 3]) / 2 + uy * d, D26 * sc, D26 * sc, Math.atan2(-ux, uy), 1, 1, 1); }
  if (P.wear && (m >> 1 & 1)) put(P.wear, (q[2] + q[6]) / 2, (q[3] + q[7]) / 2, D26 * sc, D26 * sc, Math.atan2(q[6] - q[2], q[3] - q[7]), 1, 1, 1);
  if (m & 1) { const ux = q[0] - q[2], uy = q[1] - q[3], d = 5 * sc / (Math.sqrt(ux * ux + uy * uy) || 1); put(P[0], q[2] + ux * d, q[3] + uy * d, D26 * sc, D26 * sc, Math.atan2(-ux, uy), 1, 1, 1); }
  if (m >> 2 & 1) limb(P[2], q, 1, 4, sc, 0); if (m >> 3 & 1) limb(P[3], q, 4, 5, sc, 0); return k;
}
const tmp = new Float32Array((PMAX + 14) * ST), J1 = new Float32Array(NP * 2), DQ = new Float32Array(NP * 2);
const frozen = (P, stump, J, ox, oy, m) => { for (let n = 0; n < NP; n++) { J1[n * 2] = J[n * 2] - ox; J1[n * 2 + 1] = J[n * 2 + 1] - oy; } const c = parts(P, stump, J1, 1, m, tmp); return tmp.slice(0, c * ST); };
export class Horde {
  constructor(R, Z, ZE, KZ, X, bodies, rags, sim) { Object.assign(this, { R, Z, ZE, KZ, X, bodies, rags, sim }); this.box = new Map(); this.own = sim.X.own; this.cnt = sim.X.cnt; this.f = 0; this.ro = 0; }
  // 这一帧的灯、时间、镜头左右两边
  frame(T, nl, dim, l, r, flames, bin) { Object.assign(this, { T, nl, dim, l: l - 60, r: r + 60, flames, bin, k: (this.k || 0) + 1 & 3 }); const z = this.lazy = this.sim.n > 6000; this.ka = z ? .19 : .1; this.kb = z ? .56 : .34; this.kr = z ? .26 : .14; }
  sc(i) { return scSz(this.sim.type[i], this.sim.r0[i], this.sim.kd[i]); }
  // 这会儿该是哪一格
  pick(i, dep) {
    const s = this.sim, ty = s.type[i], A = Art.ANIM; let ro = 0;
    // 砸墙：抬手往后仰一点，砸下去整个人往前扑，再慢慢直起来。bt 是这一下还剩多久（elite.js 的 bashStep）
    if (s.bt[i] > 0) { const b = s.bt[i], [T, H] = BASH[ty], D = .13, up = clamp((T - b) / (T - H - D)), dn = clamp((H + D - b) / D), bk = clamp(1 - b / H), k = dn * (1 - bk * bk * (3 - 2 * bk)); this.f = dn < .35 ? up < .22 && bk === 0 ? 0 : A.claw[0] + (s.id[i] + (b * 5 | 0) & 3) : bk > .75 ? 0 : 4; ro = -.15 * up * (1 - dn) + .3 * k; this.px = this.lazy ? 0 : (2.5 * up * (1 - dn) - 3.5 * k) * this.sc(i); s.an[i] = 2; s.ant[i] = s.t; this.ro = s.dro[i] + (ro - s.dro[i]) * .55; return; }
    // 高级的绝活：嚎、吐、举手；攀爬者四条腿窜、贴着墙爬
    if (ty > 3) { const e = s.es[i]; if (ty === 6 && s.isKin(i)) { if (e === 1) { this.f = 32 + ((s.y[i] / 6.5 | 0) & 3); this.ro = 0; } else { this.f = (fr1(s.ph[i] * 1.1) * 8) | 0; this.ro = s.dro[i] * .8; } return; } if (e === 1 && ty !== 6) { this.f = ty === 7 ? 32 + clamp((1.7 - s.et[i]) * 2.4 | 0, 0, 3) : 32 + (this.T * (ty === 5 ? 11 : 6) & 3); this.ro = 0; return; } }
    const x = s.x[i], l = s.lane[i], id = s.id[i], P = s.ph[i];
    if ((s.mi[i] & 24) === 24) { s.an[i] = 6; const c = this.bodies.C.crawl, sl = (s.topAt(l, x - 22) - s.topAt(l, x + 22)) / 44; this.ro = s.dro[i] + (-Math.atan(clamp(sl, -.5, 1.7)) - s.dro[i]) * this.kr; this.f = 1000 + c[0] + ((fr1(P * 1.5) * 8) | 0); return; }
    // 0 走 1 跑 2 抓墙 3 抬手挡眼 4 埋在里头挣 5 往上爬。换了一个动作至少做满半秒，免得来回闪
    const sp = this.run ? s.avx[i] : -s.avx[i], onG = s.ay[i] < s.r0[i] + 5; let w; if (onG && dep < 16) w = s.dz[i] && ty !== 2 ? 3 : sp < 16 && x < 60 ? 2 : sp > 88 ? 1 : 0; else if (dep > 22) w = 4; else w = x < 30 && dep < 14 ? 2 : 5;
    const a0 = s.an[i]; if (w !== a0 && (a0 === 255 || s.t - s.ant[i] > .5)) { s.an[i] = w; s.ant[i] = s.t; } else w = a0; const tilt = (id * 7919 % 100) / 100 - .5; let a, n;
    if (w === 0) { a = A.walk; n = fr1(P * .8) * 8; } else if (w === 1) { a = A.run; n = fr1(P) * 8; } else if (w === 2) { a = A.claw; n = fr1(P * 1.6) * 4; if (!onG) ro = tilt * .5; } else if (w === 3) { a = A.daze; n = fr1(P * .9) * 4; }
    else if (w === 4) { a = (id & 3) ? A.climb : A.tumble; n = fr1(P * .7 + id * .37) * a[1]; ro = tilt * 1.7; }
    else { const sl = (s.topAt(l, x - 26) - s.topAt(l, x + 26)) / 52; a = A.climb; n = fr1(P * 1.15) * a[1]; ro = (x < 30 ? 0 : -Math.atan(clamp(sl, -.5, 2)) * .42) + tilt * .5; }
    this.ro = s.dro[i] + (ro - s.dro[i]) * this.kr; this.f = a[0] + (n | 0);
  }
  man(i) {
    const s = this.sim, zz = s.z[i], ox = zz * SHX, X0 = s.ax[i] + ox; if (X0 < this.l || X0 > this.r || s.hs[i] > 54 && (s.id[i] + this.k & 3)) return;        // 埋得严严实实的四帧才查一次露没露出来
    // 人多的时候，好好站着走着的隔一帧才重新算一次姿势、明暗、露多少，中间那帧照上一帧的样子挪个位置（一格动作要管七八帧，看不出来）
    const { Z, R, nl } = this, S = R.spr, ty = s.type[i], kd = s.kd[i] === 20 && !s.bt[i] || s.kd[i] === 14 && s.hp[i] <= s.mhp[i]*.48 ? 0 : s.kd[i], EZ = kd > 1 ? this.KZ.k[kd] : ty > 3 ? this.ZE.e[ty - 4] : null, sc = scSz(ty, s.r0[i], kd), oy = zz * SHY, id = s.id[i], old = this.lazy && (id + this.k & 1) && s.lu[i] > 0 && ty < 4 && kd < 2 && !s.st[i] && !s.rg[i] && s.burn[i] <= 0 && s.hit[i] <= 0 && s.fl[i] <= 0 && s.tum[i] <= 0 && !(s.an[i] >= 10 && s.an[i] < 200); if (old) { if (s.hs[i] > 46) return; this.old(i, ty, sc, zz, X0, oy, id); return; }
    if (kd===21 && !s.dn[i] && !s.st[i]) {
      const v=s.damSnow() ? EZ.snow : EZ.mud;
      const t=v[(s.t*11+id|0)&7].t, L=.94+.35*nl*this.dim(X0,oy+7);
      s.fr[i]=0;
      S(t,X0+t[4]*60,oy+7+t[5]*20,60*t[6],20*t[7],0,L,L,L,1,.04+.16*zz);
      return;
    }
    if (kd === 8 && s.x[i] > 170 && !s.st[i] && !s.rg[i]) { const f = this.KZ.mound[fr1(s.ph[i] * .9) * 4 | 0], t = f.t, w = 60 * 1.05, h = 20 * 1.05, b = .92 * (1 + nl * (.12 + .62 * this.dim(X0, s.y[i] + oy + 14))); s.fr[i] = 0; S(t, X0 + t[4] * w, s.ay[i] - s.r0[i] + oy + h * .3 + t[5] * h, w * t[6], h * t[7], 0, b, b, b, 1, .04 + .16 * zz); return; }        // 掘地者还在底下，只看得见一溜土拱过来
    const x = s.x[i], y = s.y[i], l = s.lane[i], dep = Math.max(0, s.topAt(l, x) - y - s.r[i]);
    // 埋得深不深，从上往下和从正面往里各算一遍，取浅的：前面三排都把它挡严了才不画，露在正面的不管上头压多高都画
    let hid = 0; if (dep > 0) { for (let n = 1; n <= 3 && n <= l; n++) hid += clamp(s.topAt(l - n, x + 9 * n) - y + 4 - 19 * n, 0, 18); if (hid > dep) hid = dep; } hid = s.hs[i] += (hid - s.hs[i]) * (s.hs[i] > 54 ? this.kb : this.ka); if (hid > 46) return;
    const st = s.st[i], burn = s.burn[i], hit = s.hit[i]; let L = (1 - .5 * clamp(hid / 58)) * (.84 + .3 * (id * 61 % 17) / 17) * (1 + nl * (.12 + .62 * this.dim(x + ox, y + oy + 14))), cr = L * .97, cg = L, cb = L * 1.03, al = this.al; s.lu[i] = L; if (hit > 0) { cr += hit * .5; cg += hit * .4; cb += hit * .3; }
    if (st) { const u = s.ct[i] / s.life[i], w = s.why[i]; al = clamp((1 - u) * 4.5); cr *= .8; cg *= .75; cb *= .75; if (s.life[i] < 1.4 || burn > 0 || w >= 4) { const q = s.life[i] < 1.4 ? clamp(u * 3) : .75; cr *= 1 - .8 * q; cg *= 1 - .84 * q; cb *= 1 - .84 * q; } } else if (burn > 0) { cr *= .46; cg *= .37; cb *= .34; } else if (s.mad[i] > 0) { cr *= 1.1; cg *= .97; cb *= .95; }
    const fog = .04 + .16 * zz, mi = s.mi[i], g = s.rg[i] - 1, P = kd === 18 ? EZ.parts[s.dn[i]] : EZ ? EZ.p : ty === 2 ? Z.pb : ty === 3 ? Z.pg : Z.pn[s.vr[i]]; let sx, sy;
    if (g >= 0) { // 布娃娃；爬起来的头三分之一秒从瘫着的样子慢慢对上画好的动作
      const G = this.rags, u = G.up[g], m = keepOf(mi & 63, id), o = g * NP * 2, at = g * (PMAX + 14) * ST, out = this.own.subarray(at, at + (PMAX + 14) * ST), bx = G.bx[g], by = G.by[g];
      if (u > 0 || G.tv[g] !== m || kd === 18 && s.dn[i]) {
        if (u > 0) { const f = G.clip(g), ro = this.bodies.lean(s, i, dep), J = this.bodies.at(f, ty, s.ax[i], s.ay[i] - s.r0[i], ro, sc, 3, kd), e = u * u * (3 - 2 * u); for (let n = 0; n < NP * 2; n++) DQ[n] = G.p[o + n] + (J[n] - G.p[o + n]) * e - (n & 1 ? by : bx); s.fr[i] = f; s.dro[i] = ro; G.tv[g] = -1; }
        else { for (let n = 0; n < NP * 2; n++) DQ[n] = G.p[o + n] - (n & 1 ? by : bx); G.tv[g] = m; }
        this.cnt[g] = parts(P, this.X.stump, DQ, sc, m, out);
      }
      R.many(out, this.cnt[g], bx + ox, by + oy, 1, 0, 1, cr, cg, cb, al, fog); sx = G.p[o + 4] + ox; sy = G.p[o + 5] + oy; if (kd === 1 && !(m & 1 ^ 1)) this.hat(G.p[o] + ox, G.p[o + 1] + oy, G.p[o + 2] + ox, G.p[o + 3] + oy, sc, cr, cg, cb, al, fog);
    } else {
      let f, ro; this.px = 0; if (st && s.an[i] >= 10 && s.an[i] < 200 && s.t - s.ant[i] > 2.6 && s.fl[i] <= 0) { f = s.fr[i]; ro = s.dro[i]; this.bodies.air = false; } else if ((st || s.fl[i] > 0 || s.tum[i] > 0 || s.an[i] >= 10 && s.an[i] < 200) && this.bodies.down(s, i, dep)) { f = this.bodies.f; ro = this.bodies.ro; } else { this.pick(i, dep); f = this.f; ro = this.ro; } if (kd === 2 && f >= 1000) f = st ? 30 + (id & 1) : (mi & 24) === 24 ? 26 : 32; s.fr[i] = f; s.dro[i] = ro; const m0 = f >= 1000 && (mi & 24) === 24 && !st ? mi & ~24 : mi; sx = X0 + this.px;
      // 站着的绕着胯转，倒着的绕着落点转；飞在天上的原点在身子中间
      const by = s.ay[i] - (st ? s.r[i] : s.r0[i]) + oy, air = f >= 1000 && this.bodies.air && s.an[i] >= 10, y1 = air ? s.ay[i] + oy + 2 : by;
      if (m0 & 63 || EZ && !EZ.d && f >= 1000) {
        const piv = f < 1000 ? 18 : 3, q = this.made(f, keepOf(m0 & 63, id), kd === 18 ? 56 + s.dn[i] : kd > 1 ? 32 + kd : EZ ? 12 + ty : ty === 2 ? 9 : ty === 3 ? 8 : s.vr[i], P, ty, piv, kd);
        R.many(q, q.length / ST, sx, y1 + piv * sc, Math.cos(ro), Math.sin(ro), sc, cr, cg, cb, al, fog, ro); sy = y1 + (air ? 0 : f < 1000 ? 18 : 6) * sc;
      } else if (f >= 1000) { const fr = (EZ ? EZ.d : ty === 2 ? Z.db : Z.dn[ty === 3 ? 8 : s.vr[i]])[f - 1000], o = fr.o, C = Math.cos(ro), Q = Math.sin(ro), a = o[0] * sc, b = o[1] * sc - 3 * sc; S(fr, sx + C * a - Q * b, y1 + 3 * sc + Q * a + C * b, o[2] * sc, o[3] * sc, ro, cr, cg, cb, al, fog); sx += a; sy = y1 + o[1] * sc; }
      else { sy = by + 18 * sc; const F = (EZ ? (kd===18 && s.dn[i] ? (s.dn[i]===1 ? this.run ? EZ.chipR : EZ.chip : this.run ? EZ.bareR : EZ.bare) : this.run && EZ.right || kd===14 && s.hp[i]<=s.mhp[i]*.76 && EZ.chip || EZ.f) : ty === 2 ? Z.brute : ty === 3 ? Z.gas : Z.n[s.vr[i]])[f], t = F.t || FULL, w = Art.ZS * sc, C = Math.cos(ro), Q = Math.sin(ro), u = t[4] * w, v = t[5] * w; S(F.t || F, sx + (this.run ? -C * u : C * u) - Q * v, sy + Q * u + C * v, w * t[6], w * t[7], ro, cr, cg, cb, al, fog, this.run); }
      if (kd>=14 && !st && f<36 && !mi) {
        const d=this.run ? -1 : 1;
        if (kd===22) {
          const hot=s.et[i]>s.t, v=.72+.21*Math.sin(s.t*18+id)+.07*Math.sin(s.t*51);
          S(EZ.veins[f+(this.run ? 36 : 0)],sx,sy+3*sc,32*sc,46*sc,ro,1,1,1,(hot ? 1 : nl*.62)*al*v,0,this.run,0,20);
          if (hot) S(this.X.glow,sx,sy+7*sc,35*sc,52*sc,0,.31,.65,1,.38*v,0,false,0,20);
        }
        if (kd===14 && nl>.05) {
          const ember=EZ.ember[f+(this.run ? 72 : s.hp[i]<=s.mhp[i]*.76 ? 36 : 0)];
          S(ember,sx,sy,34*sc,42*sc,ro,.83,.19,.07,nl*.64*al,0,this.run,0,20);
        }
        if (kd===15) {
          const p=EZ.lights[f];
          S(this.X.px,sx+d*p[2]*sc,y1+p[3]*sc,4*sc,.64*sc,ro,.43,.82,1,nl*.75,0,false,0,20);
          S(this.X.soft,sx+d*p[0]*sc,y1+p[1]*sc,4*sc,3*sc,0,.66,.93,1,1,0,false,0,20);
        }
      }
      if (kd === 1 && !(mi & HEAD)) this.hatAt(f, ty, sx, y1, ro, sc, cr, cg, cb, al, fog);
    }
    if (burn > 0 && hid < 30) { this.flames.push(sx, sy, sc * (st ? .85 : 1), id, -s.avx[i] / 600, st); this.bin[clamp(sy / 50 | 0, 0, 19) * 48 + clamp((sx + 40) / 60 | 0, 0, 47)]++; }
  }
  // 拼好的样子，拼过一次就存着
  made(f, m, kind, P, ty, piv, kd = 0) { const key = ((f < 1000 ? f : f - 936) * 2048 + m) * 64 + kind; let q = this.box.get(key); if (!q) { if (this.box.size > 9000) this.box.clear(); this.box.set(key, q = frozen(P, this.X.stump, this.bodies.joints(f, ty, kd), 0, piv, m)); } return q; }
  // 钢盔：头在哪、脖子在哪
  hat(hx, hy, nx, ny, sc, cr, cg, cb, al, fog) { const t = this.KZ.helm.t, w = 14 * sc, a = Math.atan2(nx - hx, hy - ny), c = Math.cos(a), q = Math.sin(a), u = t[4] * w, v = t[5] * w; this.R.spr(t, hx + c * u - q * v, hy + q * u + c * v, w * t[6], w * t[7], a, cr, cg, cb, al, fog); }
  hatAt(f, ty, x, y, ro, sc, ...col) { const J = this.bodies.at(f, ty, x, y, ro, sc, f < 1000 ? 18 : 3); const m = this.run ? 2 * x : 0, d = this.run ? -1 : 1; this.hat(m + d * J[0], J[1], m + d * J[2], J[3], sc, ...col); }
  // 照上一帧的样子画
  old(i, ty, sc, zz, sx, oy, id) {
    const s = this.sim, Z = this.Z, L = s.lu[i], f = s.fr[i], ro = s.dro[i], fog = .04 + .16 * zz, mi = s.mi[i], m0 = f >= 1000 && (mi & 24) === 24 ? mi & ~24 : mi, by = s.ay[i] - s.r0[i] + oy, C = Math.cos(ro), Q = Math.sin(ro);
    if (m0 & 63) { const piv = f < 1000 ? 18 : 3, q = this.made(f, keepOf(m0, id), ty === 2 ? 9 : ty === 3 ? 8 : s.vr[i], ty === 2 ? Z.pb : ty === 3 ? Z.pg : Z.pn[s.vr[i]], ty, piv); this.R.many(q, q.length / ST, sx, by + piv * sc, C, Q, sc, L * .97, L, L * 1.03, 1, fog, ro); }
    else if (f >= 1000) { const fr = (ty === 2 ? Z.db : Z.dn[ty === 3 ? 8 : s.vr[i]])[f - 1000], o = fr.o, a = o[0] * sc, b = o[1] * sc - 3 * sc; this.R.spr(fr, sx + C * a - Q * b, by + 3 * sc + Q * a + C * b, o[2] * sc, o[3] * sc, ro, L * .97, L, L * 1.03, 1, fog); }
    else { const F = (ty === 2 ? Z.brute : ty === 3 ? Z.gas : Z.n[s.vr[i]])[f], t = F.t || FULL, w = Art.ZS * sc, u = t[4] * w, v = t[5] * w; this.R.spr(F.t || F, sx + C * u - Q * v, by + 18 * sc + Q * u + C * v, w * t[6], w * t[7], ro, L * .97, L, L * 1.03, 1, fog); }
    if (s.kd[i] === 1 && !(mi & HEAD)) this.hatAt(f, ty, sx, by, ro, sc, L * .97, L, L * 1.03, 1, fog);
  }
  // 飞出去的碎块：样子不变，只是挪、转
  gib(g) {
    const ox = g.z * SHX, oy = g.z * SHY, X = g.x + ox; if (X < this.l || X > this.r) return; const Z = this.Z, P = g.kd > 1 && (g.kd < 5 || g.kd >= 14) ? this.KZ.k[g.kd].p : g.ty === 2 ? Z.pb : g.ty === 3 ? Z.pg : Z.pn[g.v & 7], q = g.q || (g.q = frozen(P, this.X.stump, g.J, g.cx, g.cy, g.m)), b = .86 * (1 + this.nl * (.12 + .62 * this.dim(X, g.y + oy))) * (g.burn ? .4 : 1);
    this.R.many(q, q.length / ST, X, g.y + oy, Math.cos(g.a), Math.sin(g.a), g.sc, b * .92, b * .86, b * .86, clamp((g.life - g.t) * 1.2), .04 + .16 * g.z, g.a);
  }
}
