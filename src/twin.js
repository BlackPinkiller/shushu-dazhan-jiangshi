// 碰撞的帮手：另开一个线程，算的跟 sim.js 里 B.run 是同一套（phys.js）。两边内存摆法一样，来回只拷用得着的那几段。
// 一帧里最后一步的碰撞交给它，主线程接着画，下一帧开头收。几万只的时候主线程省五毫秒左右。开不了线程（或者还没回来）就照旧自己算
import { source, AT, F32, U8, I32 } from './phys.js'; import { MAX, LANES, NC, NCOL } from './base.js';
const at = (T, L) => L.map(k => T.indexOf(k));
// 要拷哪几段：[从哪个字节起, 几个字节]
const parts = (B, n, f, u, i, more) => [...at(F32, f).map(k => [B.a + k * MAX * 4, n * 4]), [B.a + AT.top * 4, LANES * NCOL * 4], ...at(U8, u).map(k => [B.u + k * MAX, n]), ...at(I32, i).map(k => [B.c + k * MAX * 4, n * 4]), ...more];
const IN = (B, n) => parts(B, n, ['x', 'y', 'px', 'py', 'vx', 'vy', 'r', 'fl', 'tum', 'ct', 'im', 'ax', 'ay', 'avx', 'avy', 'burn'], ['lane', 'type', 'st', 'es', 'km'], ['cell'], []);
const OUT = (B, n, hot) => parts(B, n, ['x', 'y', 'vx', 'vy', 'ax', 'ay', 'avx', 'avy'], ['con'], ['ord'], [[B.c + AT.cs * 4, (NC * LANES + 2) * 4], ...(hot ? [[B.c + AT.hot * 4, (AT.hots - AT.hot + 1) * 4]] : [])]);
const pour = (mem, buf, L, out) => { let p = 0; for (const [a, l] of L) { if (out) buf.set(mem.subarray(a, a + l), p); else mem.set(buf.subarray(p, p + l), a); p += l; } };
export class Twin {
  constructor(B) {
    this.B = B; this.mem = new Uint8Array(B.buf); this.busy = true; this.got = null; this.late = 0; this.sent = this.kept = 0;
    try {
      const w = this.w = new Worker(URL.createObjectURL(new Blob([`${source()}; const q = body(), mem = new Uint8Array(q.buf), pour = ${pour}; onmessage = e => { const { b, n, wallH, lost, dt, hot, I, O } = e.data, buf = new Uint8Array(b); pour(mem, buf, I, 0); const k = q.run(n, wallH, lost, dt, hot); pour(mem, buf, O, 1); postMessage({ b, k }, [b]); }; postMessage({});`], { type: 'text/javascript' })));
      w.onmessage = e => { this.busy = false; const { b, k } = e.data; if (!b) { this.buf = new ArrayBuffer(MAX * 78 + 65536); return; } this.buf = b; this.got = this.late ? null : k; this.late = 0; }; w.onerror = () => { this.w = null; this.busy = true; };
    } catch { this.w = null; }
  }
  send(n, wallH, lost, dt, hot) { if (this.busy || !this.w) return false; const I = IN(this.B, n), O = this.O = OUT(this.B, n, hot), b = this.buf; pour(this.mem, new Uint8Array(b), I, 1); this.busy = true; this.got = null; this.sent++; this.w.postMessage({ b, n, wallH, lost, dt, hot, I, O }, [b]); return true; }
  // 收回来：有几对挨着；没赶上是 -1
  take() { if (this.busy) { this.late = 1; return -1; } const k = this.got; this.got = null; if (k === null) return -1; pour(this.mem, new Uint8Array(this.buf), this.O, 0); this.kept++; return k; }
}
