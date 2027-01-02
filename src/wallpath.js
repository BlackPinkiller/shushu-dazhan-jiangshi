// 墙头认路。哪些格子被东西占了是照原图量的（walltop.json 的 foot：tools/scene/near.py 渲、compile.py 切），鼠自己绕开走。
// 城墙升级、开了新工位，main.js 的 topArt 跟着重拼一次。以后往墙头添东西、挪东西，重渲就行，这儿不用改
import { layout, openAt, Top } from './walltop.js';
const C = 4, HOP = 26, KY = 190 / 230;        // 一格多大；上下炮台一次折算成多走几步；前后方向在画面里短一点
let N = 0, W = 0, H = 0, X = 0, Y = 0, A = null, L = null, G, P, S, run = 0, left = Infinity;
const bits = s => { const b = atob(s), o = new Uint8Array(b.length * 8); for (let i = 0; i < o.length; i++) o[i] = b.charCodeAt(i >> 3) >> (7 - (i & 7)) & 1; return o; };
const col = x => Math.max(0, Math.min(W - 1, Math.floor((x - X) / C))), row = z => Math.max(0, Math.min(H - 1, Math.floor((z * 230 - Y) / C)));
// 一条直线走过去要多少：占着的格子贵四十倍（实在没路才踩），挨着东西的贵一倍
const line = (a, b) => { const dx = b[0] - a[0], dy = (b[1] - a[1]) * 230, l = Math.hypot(dx, dy * KY), n = Math.ceil(l / 2) + 1; let s = 0, h = -1; for (let i = 0; i <= n; i++) { const c = row(a[1] + (b[1] - a[1]) * i / n) * W + col(a[0] + dx * i / n); s += A[c]; if (h >= 0 && L[c] !== h) s += HOP * (n + 1) / l; h = L[c]; } return s / (n + 1) * l; };
const hq = []; const push = (c, f) => { let i = hq.length; hq.push([f, c]); while (i) { const p = i - 1 >> 1; if (hq[p][0] <= f) break; hq[i] = hq[p]; i = p; } hq[i] = [f, c]; };
const pop = () => { const t = hq[0], e = hq.pop(), n = hq.length; if (n) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && hq[k + 1][0] < hq[k][0]) k++; if (hq[k][0] >= e[0]) break; hq[i] = hq[k]; i = k; } hq[i] = e; } return t; };
export const Floor = {
  set(F, w, slots) {
    N = F.w * F.h; W = F.w; H = F.h; X = F.x; Y = F.y; const B = bits(F.b).slice(0, N); A = new Uint8Array(N); L = new Uint8Array(N); G = new Float32Array(N); P = new Int32Array(N); S = new Int32Array(N); run = 0;
    for (const [n, z, dx = 0] of layout(w)) { const k = bits(F.kit[n]), i0 = Math.round((230 * z - 72 - Y) / C), j0 = Math.round(dx / C); for (let i = 0; i < 36; i++) for (let j = 0; j < W; j++) if (k[i * W + j]) { const a = i + i0, b = j + j0; if (a >= 0 && a < H && b >= 0 && b < W) B[a * W + b] = 1; } }
    const on = openAt(w); for (const s of slots) if (s.row === 'mid' && on.has(s.i)) for (let y = -11; y <= 11; y += C) for (let x = -26; x <= 26; x += C) B[row(s.z + y / 230) * W + col(s.x + x)] = 1;        // 炮台上架着的炮
    for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const c = i * W + j, z = (Y + (i + .5) * C) / 230, x = X + (j + .5) * C; L[c] = x > -188 && x < -88 && z > Top.lo && z < Top.hi ? 1 : 0; let n = 0; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) n |= i + a >= 0 && i + a < H && j + b >= 0 && j + b < W && B[c + a * W + b]; A[c] = B[c] ? 40 : n ? 2 : 1; }
  },
  // 一帧里最多算几条，天黑一下子全跑起来也不顿
  begin() { left = 3; }, turn() { return left-- > 0; },
  // 站得住的地方：被占着就挪到最近的空处
  free(x, z) { if (!A || A[row(z) * W + col(x)] < 40) return [x, z]; const i = row(z), j = col(x); let m = 1e9, o = [x, z]; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const d = a * a + b * b; if (d < m && i + a >= 0 && i + a < H && j + b >= 0 && j + b < W && A[(i + a) * W + j + b] === 1) { m = d; o = [X + (j + b + .5) * C, (Y + (i + a + .5) * C) / 230]; } } return o; },
  solid(x, z) { return !!A && A[row(z) * W + col(x)] === 40; },
  way(a, b) {
    if (!Number.isFinite(b[0] + b[1])) return []; if (!A || !Number.isFinite(a[0] + a[1])) return [b]; const s = row(a[1]) * W + col(a[0]), e = row(b[1]) * W + col(b[0]); if (s === e || line(a, b) <= Math.hypot(b[0] - a[0], (b[1] - a[1]) * 190) * 1.02) return [b];
    const ei = e / W | 0, ej = e % W; run++; hq.length = 0; G[s] = 0; S[s] = run; P[s] = -1; push(s, 0);
    while (hq.length) { const [f, c] = pop(); if (c === e) break; const i = c / W | 0, j = c % W, g = G[c]; if (f > g + Math.hypot((ei - i) * C * KY, (ej - j) * C) + .01) continue;
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v || i + u < 0 || i + u >= H || j + v < 0 || j + v >= W) continue; const k = c + u * W + v, d = g + Math.hypot(u * C * KY, v * C) * (A[c] + A[k]) / 2 + (L[c] !== L[k] ? HOP : 0); if (S[k] !== run || d < G[k] - 1e-4) { S[k] = run; G[k] = d; P[k] = c; push(k, d + Math.hypot((ei - i - u) * C * KY, (ej - j - v) * C)); } } }
    const q = [b]; for (let c = P[e]; c !== s && c >= 0; c = P[c]) q.push([X + (c % W + .5) * C, (Y + ((c / W | 0) + .5) * C) / 230]); q.push(a); q.reverse();
    // 拉直：能直着过去、又不多踩东西的，中间的拐点去掉
    const o = [], D = [0]; for (let i = 1; i < q.length; i++) D.push(D[i - 1] + line(q[i - 1], q[i])); for (let i = 0; i < q.length - 1;) { let j = q.length - 1; while (j > i + 1 && line(q[i], q[j]) > (D[j] - D[i]) * 1.01 + .5) j--; o.push(q[j]); i = j; } return o;
  },
};
