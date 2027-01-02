// 丧尸绘制的快路子：编好的那段（menwasm.js，tools/wasm/men.py 写出来的）要的表在这儿摆好；它不认得的停下来，交还给 horde.js
import { XB, CODE } from './menwasm.js'; import { CUT, keepOf } from './body.js'; import { KSC } from './horde.js';
const FULL = [0, 0, 1, 1, 0, 0, 1, 1];
export class Men {
  static async make(...a) { const m = new Men(...a), { instance } = await WebAssembly.instantiate(Uint8Array.from(atob(CODE), c => c.charCodeAt(0)), { env: { __linear_memory: m.B.mem, sin: Math.sin, cos: Math.cos, atan: Math.atan, atan2: Math.atan2 } }); m.fn = instance.exports.men; return m; }
  constructor(R, Z, KZ, X, bodies, rags, sim) {
    const E = this.E = sim.X; Object.assign(this, { R, B: sim.B }); R.adopt(E.data); this.ret = new Int32Array(sim.B.buf, 0, 1);
    const rect = (A, o, r) => { if (!r) { A.fill(0, o, o + 8); return; } const q = r.t || r, t = r.t || FULL; for (let k = 0; k < 4; k++) { A[o + k] = q[k]; A[o + 4 + k] = t[4 + k]; } }, parts = (o, P) => { for (let k = 0; k < 10; k++) rect(E.pt, o + k * 8, P[k]); rect(E.pt, o + 80, P.up); rect(E.pt, o + 88, P.lo); rect(E.pt, o + 96, P.wear); rect(E.pt, o + 104, P.stump || X.stump); };
    for (let k = 0; k < 10; k++) { const F = k === 9 ? Z.brute : k === 8 ? Z.gas : Z.n[k], D = k === 9 ? Z.db : Z.dn[k]; for (let f = 0; f < 36; f++) rect(E.fr, (k * 36 + f) * 8, F[f]); for (let f = 0; f < 134; f++) for (let c = 0; c < 4; c++) { E.dn[(k * 134 + f) * 8 + c] = D[f][c]; E.dn[(k * 134 + f) * 8 + 4 + c] = D[f].o[c]; } parts(k * 112, k === 9 ? Z.pb : k === 8 ? Z.pg : Z.pn[k]); }
    E.kdk.fill(-1); E.kdk[0] = E.kdk[1] = -2; let w = 10; for (const kd of [2, 3, 4, 16, 17, 20]) { const q = KZ.k[kd]; if (!q || q.d || q.f.length < 36) continue; for (let f = 0; f < 36; f++) { rect(E.fr, (w * 36 + f) * 8, q.f[f]); E.pose.set(bodies.joints(f, 0, kd), (340 + (w - 10) * 36 + f) * 24); } parts(w * 112, q.p); E.kdk[kd] = w++; }
    for (const [ty, o] of [[0, 0], [2, 170]]) { for (let f = 0; f < 36; f++) E.pose.set(bodies.joints(f, ty), (o + f) * 24); for (let f = 0; f < 134; f++) E.pose.set(bodies.joints(1000 + f, ty), (o + 36 + f) * 24); }
    rect(E.helm, 0, KZ.helm); for (const k in KSC) E.ksc[k] = KSC[k]; for (let id = 0; id < 4; id++) for (let m = 0; m < 64; m++) E.keep[id * 64 + m] = keepOf(m, id);
    CUT.forEach(([p, j, r, q, to], k) => { E.cutI.set([p, q, j, to], k * 4); const a = j * 1.7 + to; E.cut.set([r, a, Math.cos(a), Math.sin(a)], k * 4); });
    bodies.N.forEach((n, k) => { const c = bodies.C[n]; E.clip.set([c[0], c[1], n[0] === 'a' ? 0 : n === 'reel' ? 1 : n[0] === 'g' ? 2 : n[0] === 'l' ? 3 : n === 'slump' ? 4 : 5], k * 4); E.dur[k] = bodies.dur(n); });
    ['b', 'c'].forEach((s, a) => X.fl[s].forEach((r, k) => { for (let c = 0; c < 4; c++) E.fl[(a * 20 + k) * 4 + c] = r[c]; }));
  }
  frame(s, h, H) { const p = this.E.par; p[0] = h.l; p[1] = h.r; p[2] = h.nl; p[3] = h.T; p[4] = s.t; p[5] = h.al; p[6] = h.ka; p[7] = h.kb; p[8] = h.kr; p[9] = h.k; p[10] = h.lazy ? 1 : 0; p[11] = H + 6; for (let k = 0; k < 2; k++) { const L = s.lights[k]; p[16 + k * 4] = L.x; p[17 + k * 4] = L.y; p[18 + k * 4] = L.r; p[19 + k * 4] = L.lk; } }
  // 从第 q 只画到第 e 只；停在哪只就是那只它不认得，返回它排第几
  run(q, e, behind) { const B = this.B; this.fn(0, 8, B.a, B.c, B.u, XB, XB, XB, q, e, this.R.at, behind ? 1 : 0); this.R.at = this.E.out[0]; return this.ret[0]; }
}
