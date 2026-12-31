// 后院的小路：几十个路口连成一张网。鼠鼠照着走（life.js），盖好的房子之间照着铺木板（yard.js 画）
// 路口是营地页舞台上的坐标；前 14 个绕菜地一圈，后头的通到各块空地跟前。连线里第三个写 1 的是底图上本来就画着木板的
import { SITE } from './site.js'; import { toW, WLANE } from './lot.js';
const N = [[640, 347], [840, 343], [940, 303], [1060, 292], [1165, 314], [1258, 346], [1176, 450], [1122, 565], [1082, 676], [900, 684], [742, 672], [562, 604], [545, 482], [590, 394],
  [482, 436], [470, 716], [540, 748], [845, 768], [845, 862], [1165, 768], [1162, 862], [1290, 512], [1446, 520], [1438, 700], [1396, 300], [1700, 316], [436, 362], [574, 316], [245, 385]];
const E = [[0, 1], [1, 2], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 0], [12, 14], [11, 15], [15, 16], [10, 16], [9, 17], [17, 18], [8, 19], [19, 20], [18, 20], [6, 21], [21, 22], [22, 23], [5, 24], [24, 25], [0, 26, 1], [13, 27], [26, 28]];
// 西侧支路接入菜地西边的两条旧路。铺设、走动用同一张路网。
for (let x = WLANE.x0; x >= -1400; x -= WLANE.dx) {
  const i = N.length;
  N.push([x,WLANE.y[0]],[x,WLANE.y[1]]);
  E.push([i,i+1],[x === WLANE.x0 ? 28 : i-2,i],[x === WLANE.x0 ? 15 : i-1,i+1]);
}
// 每块空地的门口在哪、接哪个路口。挨着前头那排的从背后或者边上进
const DOOR = [[365, 392, 26], [330, 704, 15], [1360, 492, 21], [1300, 768, 19], [1470, 590, 22], [474, 800, 16], [690, 868, 18], [1000, 868, 18], [1465, 258, 24], [1206, 852, 20], [514, 459, 12], [155, 322, 28], [490, 308, 27], [318, 470, 14], [262, 780, 15], [545, 832, 16], [845, 846, 18], [1150, 846, 20], [1470, 742, 23]], n0 = N.length;
SITE.forEach((s, i) => { const [x, y, j] = DOOR[i]; N.push([x, y]); E.push([j, n0 + i]); });
export const NODE = N.map(p => toW(...p)), doorOf = i => n0 + i, HUB = 5;
const L = N.length, D = Array.from({ length: L }, () => new Float32Array(L).fill(1e9)), X = Array.from({ length: L }, (_, i) => new Int16Array(L).fill(-1)), dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.3);
for (let i = 0; i < L; i++) D[i][i] = 0; for (const [a, b] of E) { D[a][b] = D[b][a] = dist(N[a], N[b]); X[a][b] = b; X[b][a] = a; } for (let k = 0; k < L; k++) for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) if (D[i][k] + D[k][j] < D[i][j] - .01) { D[i][j] = D[i][k] + D[k][j]; X[i][j] = X[i][k]; }
const walk = (a, b) => { const o = [a]; while (a !== b) o.push(a = X[a][b]); return o; };
// 不把空地编号对应的旧门口当路口。实际门前是这条路的起点或终点。
const nearN = (x, y) => {
  let b = 0, d = Infinity;
  for (let i = 0; i < n0; i++) {
    const e = dist([x,y],NODE[i]);
    if (e < d) { d = e; b = i; }
  }
  return b;
};
// 从一处走到另一处经过哪些点
const R = Math.random, rr = (a, b) => a + (b - a) * R();
export const route = (x, y, X_, Y_) => { if (Math.hypot(x - X_, y - Y_) < 90) return [[X_, Y_]]; const o = walk(nearN(x, y), nearN(X_, Y_)).map(k => [NODE[k][0] + rr(-6, 6), NODE[k][1] + rr(-4, 4)]); o.push([X_, Y_]); while (o.length > 1 && (o[0][0] - x) * (o[1][0] - o[0][0]) + (o[0][1] - y) * (o[1][1] - o[0][1]) < 0) o.shift(); return o; };        // 头一个路口在身后就不回头
// 这些空地上有房子：铺哪些路。返回一块块木板 { x, y, 朝哪(0–15), 哪种, 第几块 }，从房子往外数，刚铺的一块块冒出来
const rnd = k => { const s = Math.sin(k * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, BAKED = new Set(E.filter(e => e[2]).map(([a, b]) => a * 99 + b).concat(E.filter(e => e[2]).map(([a, b]) => b * 99 + a)));
export const PSTEP = 9.4;
export const lay = (sites, positions = {}) => {
  // 房子为了避开屋檐挪动时，将支路末端接到实际门口。
  const nodes = NODE.slice();
  for (const i of sites) if (positions[i]) {
    const p = positions[i];
    nodes[doorOf(i)] = toW(p.x, Math.min(875, p.y + 58));
  }
  const S = new Map(), key = (a, b) => a < b ? a * 99 + b : b * 99 + a;
  for (const i of sites) {
    const d = doorOf(i);
    const j = positions[i] ? nearN(...nodes[d]) : DOOR[i][2];
    const w = [d, ...walk(j, HUB)];
    for (let k = 1; k < w.length; k++) if (!BAKED.has(w[k - 1] * 99 + w[k])) S.set(key(w[k - 1], w[k]), [w[k - 1], w[k]]);
  }
  const deg = new Map(), at = new Map(); for (const [a, b] of S.values()) for (const [p, q] of [[a, b], [b, a]]) { deg.set(p, (deg.get(p) || 0) + 1); at.set(p, [...(at.get(p) || []), q]); } const o = [];
  // 拐弯的地方抹圆：两边各让出一截，中间走弧线
  const cut = 24, toward = (p, q, d) => { const a = nodes[p], b = nodes[q], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(.5, d / (l || 1)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, put = (P, id) => { let acc = PSTEP * .5, n = 0; for (let k = 1; k < P.length; k++) { const [ax, ay] = P[k - 1], [bx, by] = P[k], du = (bx - ax) - .391 * (by - ay) / .826, dv = (by - ay) / .826, l = Math.hypot(du, dv); while (acc < l) { const t = acc / l, r = rnd(id * 53 + n * 7.3), r2 = rnd(id * 31 + n * 3.1), th = Math.atan2(dv, du) + Math.PI / 2 + (r - .5) * .16; o.push({ x: ax + (bx - ax) * t + (r2 - .5) * 1.6, y: ay + (by - ay) * t + (r - .5) * 1.2, d: ((Math.round(th / Math.PI * 16) % 16) + 16) % 16, v: r2 * 3 | 0, gone: rnd(id * 17 + n * 5.7) < .07, k: id * 1000 + n }); n++; acc += PSTEP; } acc -= l; } };
  for (const [k, [a, b]] of S) put([deg.get(a) === 2 ? toward(a, b, cut) : nodes[a], deg.get(b) === 2 ? toward(b, a, cut) : nodes[b]], k);
  for (const [p, q] of at) if (q.length === 2) { const A = toward(p, q[0], cut), B = toward(p, q[1], cut), C = nodes[p], P = []; for (let t = 0; t <= 1.001; t += .125) P.push([A[0] * (1 - t) ** 2 + 2 * C[0] * t * (1 - t) + B[0] * t * t, A[1] * (1 - t) ** 2 + 2 * C[1] * t * (1 - t) + B[1] * t * t]); put(P, 9900 + p); }
  return o;
};
// 路灯：头五根画在底图上（yard.py 的 lamp），一直有；后头的（life.py 的 post）立在小路边上，路铺到跟前才有。第三个写 1 的挨着底图画好的路，也一直有
const POST = [[491, 329, 1], [638, 349, 1], [885, 349, 1], [1227, 305, 1], [902, 656, 1], [1052, 324, 1], [1190, 394], [1170, 522], [1140, 655], [1200, 780], [1068, 878], [918, 874], [886, 800], [765, 882], [786, 657], [648, 606], [523, 550], [405, 432], [545, 668], [563, 772], [286, 748], [1396, 545], [1458, 668], [1352, 292], [668, 678], [392, 692],[-1240,372],[-1060,684],[-650,375],[-450,700],[-165,376]];
export const POSTS = POST.map(([x, y, k], i) => { const [X, Y] = toW(x, y); return { x: X, y: Y, bg: i < 5, k: !!k }; });
