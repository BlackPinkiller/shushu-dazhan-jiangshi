// 声音的波形：一段一段算好（Float32Array），audio.js 拿去放。照真录音里有的几层来拼，不用电子音往下滑那种做法
const PI = Math.PI, TAU = PI * 2, R = Math.random, N = () => R() * 2 - 1, rr = (a, b) => a + (b - a) * R(), cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const pole = (f, sr) => 1 - Math.exp(-TAU * f / sr);
// 压力波：一下子冲到顶，几毫秒掉下来，再往负压里吸一下（爆炸波形都是这个样）。T 正压多长
const push = (t, T) => t < 0 ? 0 : (1 - t / T) * Math.exp(-1.1 * t / T);
const level = (d, pk = .95) => { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); m = pk / (m || 1); for (let i = 0; i < d.length; i++) d[i] *= m; return d; };
// 砍掉喇叭放不出来的最低那一截，不然只会闷
const cut = (d, f, sr) => { const a = pole(f, sr); let p = 0, q = 0; for (let i = 0; i < d.length; i++) { p += (d[i] - p) * a; const y = d[i] - p; q += (y - q) * a; d[i] = y - q; } return d; };
const fade = (d, k = .25) => { const n = d.length, m = n * k | 0; for (let i = 0; i < m; i++) d[n - 1 - i] *= (i / m) ** 1.5; return d; };
// 金属响一下：几个不成倍数的音一起，各自很快灭掉
const RAT = [1, 1.58, 2.31, 2.92, 3.77, 5.12];
function metal(d, sr, at, f, tau, v, n = 5) { for (let k = 0; k < n; k++) { const w = TAU * f * RAT[k] * rr(.96, 1.04) / sr, dc = Math.exp(-1 / (tau * rr(.5, 1.2) / (1 + k * .35) * sr)); let a = v * rr(.4, 1) / (1 + k * .4), p = rr(0, 6), o = at * sr | 0; if (w > 2.9) continue; for (; o < d.length && a > 1e-4; o++) { d[o] += a * Math.sin(p); p += w; a *= dc; } } let o = at * sr | 0, a = v * .8; const dc = Math.exp(-1 / (.0012 * sr)); for (; o < d.length && a > 1e-3; o++) { d[o] += a * N(); a *= dc; } }
// 土渣子落地：好多粒很短的沙沙声，密的在前、稀的在后
function rain(d, sr, t0, t1, n, v, f0 = 500, f1 = 2600) { for (let q = 0; q < n; q++) { const o = (t0 + (t1 - t0) * R() ** 1.7) * sr | 0, dc = Math.exp(-1 / (rr(.0015, .007) * sr)), a = pole(rr(f0, f1), sr), b = pole(rr(120, 420), sr); let g = v * (.12 + R() ** 4), z = 0, y = 0; for (let i = o; i < d.length && g > v * .002; i++) { z += (N() - z) * a; y += (z - y) * b; d[i] += (z - y) * g * 2.2; g *= dc; } } }

/** 一枪。k 火药多少的立方根（7.92 毫米毛瑟是 1）：药越多，压力波越长、越闷，身子越厚。auto：机件带着响一下 */
export function shot(sr, k, auto = 1) {
  const n = (.17 + .15 * k) * sr | 0, d = new Float32Array(n), T = .00075 * k ** .95, d1 = rr(.0028, .0042) * (.7 + .3 * k), d2 = rr(.008, .012), t1 = .0085 * k ** .7, t2 = .036 * k ** .62, t3 = .062 * k ** .6, b1 = pole(860 / k ** .5, sr), b2 = pole(300 / k ** .5, sr), s1 = pole(135 / k ** .45, sr); let a = 0, h = 0, b = 0, bb = 0, bh = 0, s = 0, ss = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, w = N(), fa = pole(1000 + 9500 / k ** .4 * Math.exp(-t / (.012 * k)), sr); a += (w - a) * fa; h += (a - h) * .02; b += (w - b) * b1; bb += (b - bb) * b1; bh += (bb - bh) * .006; s += (w - s) * s1; ss += (s - ss) * s1;
    const p = push(t, T) + .6 * push(t - d1, T * 1.35) + .34 * push(t - d2, T * 2), y = 2 * p + 1.5 * (a - h) * Math.exp(-t / t1) + 5.2 * (bb - bh) * Math.exp(-t / t2) + 9 * k ** .25 * ss * (1 - Math.exp(-t / .002)) * Math.exp(-t / t3); d[i] = Math.tanh(1.7 * y); }
  if (auto) { const f = rr(1700, 2300) / k ** .35; metal(d, sr, .020 * k ** .3 + rr(0, .004), f, .006, .05); metal(d, sr, .046 * k ** .3 + rr(0, .006), f * 1.22, .008, .07); }
  return level(fade(cut(d, 78 / k ** .45, sr)));
}
/** 一爆。W 装药千克 */
export function blast(sr, W) {
  const L = Math.cbrt(W), q = Math.sqrt(L), n = Math.min(4.2, .2 + 1.4 * q) * sr | 0, d = new Float32Array(n), T = .0048 * L ** .85, t1 = .030 * q, t2 = .15 * L ** .7, t3 = .30 * L ** .62, d1 = rr(.009, .015), b1 = pole(520 / L ** .35, sr), s1 = pole(74 / L ** .28, sr), e1 = pole(9, sr); let a = 0, b = 0, bb = 0, s = 0, ss = 0, e = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, w = N(); a += (w - a) * pole(500 + 7000 / L ** .25 * Math.exp(-t / (.05 * q)), sr); const f = b1 * (.3 + .7 * Math.exp(-t / (.22 * q))); b += (w - b) * f; bb += (b - bb) * f; s += (w - s) * s1; ss += (s - ss) * s1; e += (N() - e) * e1; const wob = cl(1 + e * 22, .35, 1.9);
    const y = 2.1 * (push(t, T) + .5 * push(t - d1, T * 1.5)) + 3.1 * a * Math.exp(-t / t1) + 5.6 * bb * Math.exp(-t / t2) * (.6 + .4 * wob) + 13 * ss * (1 - Math.exp(-t / .006)) * Math.exp(-t / t3) * wob; d[i] = Math.tanh(1.8 * y); }
  if (W > .03) rain(d, sr, .10 + .12 * q, Math.min(n / sr - .05, .5 + 1.05 * q), 26 + 60 * q | 0, .085 + .02 * q); return level(fade(cut(d, 34, sr), .35));
}
/** 迫击炮、榴弹发射器：主要是火药气体冲出炮口那一下闷爆，炮管的空响只带一点。空响一长就成了“嘟”的一声（12-26 她听出来的），单音别超过两成，用 tools/sfxcheck.mjs 看 */
export function tube(sr, f, v = 1) {
  const d = shot(sr, 260 / f, 0), k = pole(1500 + 1300 * v, sr); let z = 0; for (let i = 0; i < d.length; i++) { z += (d[i] - z) * k; d[i] = z * 1.2; }
  for (const [m, g] of [[1, .13], [2.7, .08], [4.4, .05]]) { const w = TAU * f * m * rr(.94, 1.06) / sr, p = rr(0, 6), dc = Math.exp(-1 / (.03 / (1 + m * .2) * sr)); let a = g; for (let i = 0; i < d.length && a > 1e-4; i++) { d[i] += a * Math.min(1, i / (.002 * sr)) * Math.sin(p + w * i); a *= dc; } } return level(d);
}
/** 火箭筒：先一爆，跟着一股往前跑远的气流 */
export function jet(sr, T = .9) { const d = new Float32Array(T * sr | 0), b = blast(sr, .12); let a = 0, h = 0, e = 0; const ke = pole(26, sr); for (let i = 0; i < d.length; i++) { const t = i / sr, u = t / T, w = N(); a += (w - a) * pole(3600 * Math.exp(-u * 2.6) + 260, sr); h += (a - h) * pole(240, sr); e += (N() - e) * ke; d[i] = (i < b.length ? b[i] * .8 : 0) + (a - h) * cl(1 + e * 11, .2, 2) * Math.min(1, t / .03) * (1 - u) ** 1.6 * 1.3; } return level(d); }
/** 打在肉上：闷的一下，带点湿 */
export function flesh(sr, bone = 0) {
  const n = (bone ? .26 : .13) * sr | 0, d = new Float32Array(n), f = rr(330, 560), a1 = pole(f * 2, sr), a2 = pole(f * .4, sr), m1 = pole(rr(1500, 2300), sr), m2 = pole(700, sr), e1 = pole(110, sr); let a = 0, b = 0, c = 0, g = 0, e = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, w = N(); a += (w - a) * a1; b += (a - b) * a2; c += (w - c) * m1; g += (c - g) * m2; e += (N() - e) * e1; d[i] = Math.tanh(1.6 * ((a - b) * 2.6 * Math.exp(-t / .011) + .9 * push(t, .0028) + (c - g) * cl(e * 9) * 1.6 * Math.min(1, t / .008) * Math.exp(-t / (bone ? .06 : .024)))); }
  if (bone) for (let q = 0; q < 4; q++) { const o = rr(0, .03) * sr | 0, w = TAU * rr(900, 2600) / sr, dc = Math.exp(-1 / (rr(.0012, .0035) * sr)); let g2 = rr(.5, 1); for (let i = o; i < n && g2 > .002; i++) { d[i] += g2 * (Math.sin((i - o) * w) * .6 + N() * .5); g2 *= dc; } } return level(fade(d));
}
/** 打进土里：噗一声，扬几粒渣子 */
export function dirt(sr) { const n = .2 * sr | 0, d = new Float32Array(n), a1 = pole(rr(700, 1200), sr), a2 = pole(180, sr); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; a += (N() - a) * a1; b += (a - b) * a2; d[i] = (a - b) * 2 * (Math.exp(-t / .014) + .25 * Math.exp(-t / .05)) + .5 * push(t, .003); } rain(d, sr, .02, .16, 9, .5, 900, 4200); return level(fade(d)); }
/** 打在铁上，偶尔跳弹：一声越来越低的嘘 */
export function clang(sr, ric) { const n = (ric ? .55 : .22) * sr | 0, d = new Float32Array(n); metal(d, sr, 0, rr(1100, 2100), .03, .7, 6); if (ric) { let p = 0, z = 0; const f0 = rr(2600, 3600), k = pole(240, sr); for (let i = 0; i < n; i++) { const t = i / sr; z += (N() - z) * k; p += TAU * (f0 * Math.exp(-t * 1.9) * (1 + z * .8)) / sr; d[i] += Math.sin(p) * .22 * Math.min(1, t / .02) * Math.exp(-t / .16); } } return level(fade(d)); }
/** 炮弹过来：空气被撕开的一阵，越来越响、到头发沉。whis 航弹带一声哨音 */
export function incoming(sr, T, f, whis = 0) { const n = T * sr | 0, d = new Float32Array(n), kf = pole(45, sr), kw = pole(14, sr); let a = 0, b = 0, e = 0, w2 = 0, p = 0; for (let i = 0; i < n; i++) { const u = i / n, F = f * (1.12 - .6 * u * u), w = N(); a += (w - a) * pole(F * 1.3, sr); b += (a - b) * pole(F * .45, sr); e += (N() - e) * kf; w2 += (N() - w2) * kw; p += TAU * F * (1 + w2 * .12) / sr; d[i] = ((a - b) * cl(1 + e * 9, .25, 1.9) * u ** 1.9 + whis * Math.sin(p) * .055 * u ** .8) * Math.min(1, (1 - u) * 22); } return level(d); }
/** 换弹：几下金属磕碰，seq [[什么时候, 多高, 多响]…] */
export function clack(sr, seq) { const d = new Float32Array((seq[seq.length - 1][0] + .16) * sr | 0); let a = 0; const k = pole(900, sr); for (const [t, f, v] of seq) { metal(d, sr, t + rr(0, .015), f * rr(.9, 1.1), .009, v); metal(d, sr, t + rr(.012, .024), f * .72, .012, v * .7); for (let i = 0, o = (t - .03) * sr | 0; i < .035 * sr; i++) { a += (N() - a) * k; if (o + i >= 0) d[o + i] += a * v * .5 * Math.sin(PI * i / (.035 * sr)); } } return level(d); }
export function brass(sr) { const d = new Float32Array(.34 * sr | 0), f = rr(3000, 4600); let t = 0, v = 1; for (let i = 0; i < 4; i++) { metal(d, sr, t, f * rr(.97, 1.03), .02, v, 3); t += rr(.05, .1) * v ** .3; v *= rr(.35, .6); } return level(d); }
/** 重东西倒地 */
export function thump(sr) { const n = .5 * sr | 0, d = new Float32Array(n), a1 = pole(260, sr), s1 = pole(70, sr); let a = 0, b = 0, s = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); a += (w - a) * a1; b += (a - b) * a1; s += (w - s) * s1; z += (s - z) * s1; d[i] = Math.tanh(1.3 * (6 * b * Math.exp(-t / .05) + 13 * z * (1 - Math.exp(-t / .004)) * Math.exp(-t / .1) + .8 * push(t, .007))); } rain(d, sr, .03, .4, 26, .12, 300, 1500); return level(fade(d)); }

/** 嗓子：声带一开一合（每一下长短、轻重都不匀，ro 越大越沙），过三四个共鸣腔。f 音高怎么走，F [[开头、中间、末尾的频率], 多宽, 多响] */
export function voice(sr, dur, f, F, { br = .2, ro = .35, at = .2, rl = .45, jit = .035, drive = 1.4 } = {}) {
  const n = dur * sr | 0, d = new Float32Array(n), way = (a, u) => { const p = u * (a.length - 1), i = Math.min(a.length - 2, p | 0); return a[i] + (a[i + 1] - a[i]) * (p - i); }, M = F.map(() => [0, 0, 0, 0, 0]); let ph = 0, c = 0, am = 1, j = 1, of = 0, f0 = f[0];
  for (let i = 0; i < n; i++) { const u = i / n; if (!(i & 63)) { f0 = way(f, u); F.forEach(([a, bw, v], k) => { const w = TAU * way(a, u) / sr, r = Math.exp(-PI * bw / sr), m = M[k]; m[0] = 2 * r * Math.cos(w); m[1] = -r * r; m[2] = (1 - r) * v * 2; }); }
    ph += f0 * j / sr; if (ph >= 1) { ph -= 1; c++; j = 1 + jit * N(); am = (c & 1 ? 1 - ro : 1) * (1 - .3 * R() * ro); } const fl = ph < .42 ? .5 - .5 * Math.cos(PI * ph / .42) : ph < .6 ? Math.cos(PI / 2 * (ph - .42) / .18) : 0, x = (fl - of) * sr / f0 * .06 * am + br * N() * (.15 + fl); of = fl; let y = 0; for (const m of M) { const z = m[2] * x + m[0] * m[3] + m[1] * m[4]; m[4] = m[3]; m[3] = z; y += z; }
    const e = cl(Math.min(u / at, (1 - u) / rl)); d[i] = Math.tanh(drive * y * 4) * e * e * (3 - 2 * e); }
  return level(d);
}
const mouth = k => { const a = rr(380, 560) * k, b = rr(820, 1180) * k; return [[[a * .8, a * 1.25, a * .75], 90, 1], [[b * .9, b * 1.12, b * .8], 130, .5], [[2300 * k, 2500 * k, 2200 * k], 220, .16]]; };
/** 一只丧尸哼一声 */
export const groan = (sr, d = rr(.9, 1.9)) => { const f = rr(68, 118); return voice(sr, d, [f * rr(.85, 1), f * rr(1.1, 1.45), f * rr(.95, 1.2), f * .72], mouth(rr(.85, 1.1)), { br: rr(.12, .3), ro: rr(.3, .65), at: rr(.12, .3), rl: rr(.35, .6) }); };
/** 一大群：几十只各哼各的，首尾接得上。分几次加，step 一次加几只 */
export function crowd(sr, T, count) { const n = T * sr | 0, d = new Float32Array(n); return { d, add(m) { for (; m-- > 0 && count > 0; count--) { const g = groan(sr, rr(1.1, 2.6)), o = R() * n | 0, far = R(), k = pole(500 + 2100 * (1 - far) ** 2, sr), v = .1 + .5 * (1 - far) ** 2.4; let z = 0; for (let i = 0; i < g.length; i++) { z += (g[i] - z) * k; d[(o + i) % n] += z * v; } } return count > 0; } }; }
export const howl = (sr, big) => { const k = big ? .55 : 1, f = big ? 150 : 430; return voice(sr, big ? 1.9 : 1.35, [f, f * 1.75, f * 1.95, f * 1.7, f * .9], [[[620 * k, 1050 * k, 900 * k, 560 * k], 130, 1], [[1500 * k, 1900 * k, 1800 * k, 1200 * k], 190, .8], [[3000 * k, 3300 * k, 2900 * k], 320, .4]], { br: .5, ro: .55, at: .1, rl: .45, jit: .05, drive: 2.2 }); };
export const caw = sr => { const f = rr(430, 540); return voice(sr, rr(.2, .3), [f, f * 1.14, f * .8], [[[1150, 1450, 1100], 260, 1], [[1900, 2200, 1800], 320, .7], [[3400, 3600, 3300], 500, .3]], { br: .45, ro: .5, at: .12, rl: .4, jit: .06, drive: 2 }); };
/** 院子里的回响：近处墙和地面弹回来的几下，树林打散的一片，山坡隔一会儿再送回来的几声闷的 */
export function yard(sr, c) {
  const n = 2.6 * sr | 0, d = new Float32Array(n), hill = [[.40, .05, .50], [.66, .07, .34], [1.12, .11, .24], [1.7, .16, .12]], kb = pole(620, sr), kg = pole(210, sr); let a = 0, b = 0, e = 0, g = 0, ka = 0, va = 0, vg = 0, ve = 0;
  for (let i = 0; i < n; i++) { if (!(i & 31)) { const t = i / sr; ka = pole(420 + 3600 * Math.exp(-t / .3), sr); va = .5 * (1 - Math.exp(-t / .05)) * Math.exp(-t / .24); vg = .5 * (1 - Math.exp(-t / .2)) * Math.exp(-t / .6); ve = 0; for (const [x, s, v] of hill) { const q = (t - x - c * .013) / s; if (q > -3 && q < 4) ve += v * 1.5 * Math.exp(-(q < 0 ? q * q : q * q * .35)); } } const w = N(); a += (w - a) * ka; b += (w - b) * kb; e += (b - e) * kb; g += (w - g) * kg; d[i] = a * va + g * vg + e * ve; }
  for (let k = 0; k < 9; k++) { const q = rr(.012, .1) * sr | 0, v = rr(.3, 1) * (k & 1 ? 1 : -1); for (let i = 0; i < .006 * sr; i++) d[q + i] += v * .16 * N() * Math.exp(-i / (.0016 * sr)); } let s = 0; for (const x of d) s += x * x; s = .3 / Math.sqrt(s); for (let i = 0; i < n; i++) d[i] *= s;        // 能量全挤在低处，得这么压，低音过一遍才不会反而变大
  return fade(d, .15);
}
/** 打得太快、听不出一发一发的：一圈连着的枪声，首尾接得上 */
export function burst(sr, k, hz, m = 18) { const P = sr / hz, n = m * P | 0, d = new Float32Array(n), S = [0, 1, 2, 3, 4].map(() => shot(sr, k, 1)); for (let i = 0; i < m; i++) { const s = S[i % 5], o = (i + rr(-.035, .035)) * P, v = rr(.82, 1); for (let j = 0; j < s.length; j++) d[((o + j | 0) % n + n) % n] += s[j] * v; } for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * .8); return level(d); }
// 首尾接得上的一段：尾巴化到开头去
function seam(d, k) { const n = d.length - k, o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = d[i]; for (let i = 0; i < k; i++) { const u = i / k; o[i] = d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u); } return o; }
const even = d => { let q = 0; for (const x of d) q += x * x; q = .16 / Math.sqrt(q / d.length); return d.map(x => x * q); };
// 雨分两层，各放各的（sky.js 按雨多大配）：k = 0 雨点，k = 1 雨幕。12-27 她说原来那条“跟噪音一样”：一千到八千赫兹一样多、响度几乎不动，就是白噪声
// 雨点落在三种地方：土和叶子上闷而短，铁皮棚上沉一点、长一点，水洼里轻而亮；大多很轻，偶尔一颗近的；一阵密一阵疏。雨点只用噪声，不带音高——带音高、往上滑的叠起来就是溪水（12-27 她听出来“一直有流水的声音”）
export function downpour(k = 0) {
  const sr = 24000, n = sr * 13, d = new Float32Array(n), slow = (T, v) => { const m = Math.ceil(n / sr / T) + 3, e = Array.from({ length: m }, () => N()); return i => { const p = i / sr / T, q = p | 0, u = p - q, w = u * u * (3 - 2 * u); return 1 + v * (e[q] + (e[q + 1] - e[q]) * w); }; }, e1 = slow(1.9, .42), e2 = slow(.55, .22);
  if (k) { const e3 = slow(1.3, .3), h = pole(150, sr); let a = 0, b = 0, c = 0, p0 = 0, p1 = 0, p2 = 0; for (let i = 0; i < n; i++) { const w = N(); p0 = .99765 * p0 + w * .099; p1 = .963 * p1 + w * .2965; p2 = .57 * p2 + w * 1.0527; const f = .17 * e3(i); a += ((p0 + p1 + p2 + w * .185) - a) * f; b += (a - b) * f * 1.5; c += (b - c) * h; d[i] = (b - c) * e1(i) * e2(i); } return even(seam(d, sr * 1.6 | 0)); }
  const drop = (o, f, h, l, g) => { const a1 = pole(f, sr), a2 = pole(h, sr); let a = 0, b = 0, c = 0, q = g; const up = Math.max(4, l * .06); for (let i = 0; q > g * .015 && o + i < n; i++) { a += (N() - a) * a1; b += (a - b) * a1; c += (b - c) * a2; d[o + i] += (b - c) * q * Math.min(1, i / up); q *= Math.exp(-1 / l); } }, T = n / sr;
  for (let i = 0; i < 480 * T; i++) { const o = R() * (n - 900) | 0; if (R() * 1.6 > e1(o) * e2(o)) continue; const g = .1 + .55 * R() ** 5, t = R(); if (t < .62) drop(o, rr(700, 1700), 160, sr * rr(.002, .006), g * 1.5); else if (t < .9) drop(o, rr(1500, 3200), 500, sr * rr(.0015, .004), g * .55); else drop(o, rr(420, 900), 110, sr * rr(.010, .024), g * 1.5); }
  return even(seam(d, sr * 1.6 | 0));
}
export function gust() { const sr = 24000, n = sr * 9, d = new Float32Array(n); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = R() * 2 - 1, e = .5 + .3 * Math.sin(t * .9) + .2 * Math.sin(t * 2.3 + 1), f = .03 + .035 * e; a += (w - a) * f; b += (a - b) * f; c += (b - c) * .004; d[i] = (b - c) * (.35 + e); } return even(seam(d, sr * 1.4 | 0)); }
// 一段火声。底子是压得很低的呼呼声，一阵大一阵小；中间是火苗扑动；再稀稀拉拉几下闷的噼啪（一阵一阵来，大多很轻）。两千赫兹往上比底子低二十几分贝，再多就是刺耳的沙沙声
export function blaze(sr, jet) {
  const n = (jet ? 4 : 9) * sr | 0, x = sr * .6 | 0, m = n + x, d = new Float32Array(m), pole = f => 1 - Math.exp(-2 * Math.PI * f / sr), slow = f => { const M = (m >> 6) + 2, e = new Float32Array(M), k = 1 - Math.exp(-2 * Math.PI * f * 64 / sr); let a = 0, b = 0, q = 0; for (let i = 0; i < M; i++) { a += (R() * 2 - 1 - a) * k; b += (a - b) * k; e[i] = b; q += b * b; } q = Math.sqrt(q / M); for (let i = 0; i < M; i++) e[i] /= q; return i => { const p = i >> 6, u = (i & 63) / 64; return e[p] + (e[p + 1] - e[p]) * u; }; };
  const e1 = slow(.7), e2 = slow(jet ? 11 : 6.5), kb = pole(70), k1 = pole(jet ? 340 : 230), k2 = pole(jet ? 1300 : 950), k3 = pole(jet ? 240 : 200), k0 = pole(95); let b = 0, b0 = 0, a1 = 0, a2 = 0, c1 = 0, c2 = 0, h = 0;
  for (let i = 0; i < m; i++) { b += (R() * 2 - 1 - b) * kb; b0 += (b - b0) * k0; const w = (b - b0) * 14; a1 += (w - a1) * k1; a2 += (a1 - a2) * k1; c1 += (w - c1) * k2; c2 += (c1 - c2) * k2; h += (c2 - h) * k3; const u = Math.max(0, Math.min(2.4, .8 + .55 * e2(i))), v = Math.max(.25, 1 + .3 * e1(i)); d[i] = v * (a2 * (jet ? 1 : 1.15) + (c2 - h) * u * (jet ? 1.5 : 1.5)); }
  if (!jet) for (let t = .1; t < m / sr - .1;) { const N = 1 + (R() * R() * 5 | 0); for (let q = 0; q < N; q++) { const o = (t + q * rr(.02, .09)) * sr | 0, f = rr(420, 1700), dc = rr(.0025, .008) * sr, g = (.12 + .88 * R() ** 3) * 1.5, L = Math.min(dc * 7 | 0, m - o - 1); let z = 0; for (let i = 0; i < L; i++) { z += (R() * 2 - 1 - z) * .16; d[o + i] += g * Math.min(1, i / (sr * .0009)) * Math.exp(-i / dc) * (Math.sin(2 * Math.PI * f * i / sr) + z * .8); } } t += rr(.12, 1.1); }
  const o = new Float32Array(n); let q = 0; for (let i = 0; i < n; i++) { const u = i < x ? i / x : 1; o[i] = i < x ? d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u) : d[i]; q += o[i] * o[i]; } q = .16 / Math.sqrt(q / n); for (let i = 0; i < n; i++) o[i] *= q; return o;
}
// 尸群的低吼：几十声叠在一起，压到一样响
export function herd() { const c = crowd(24000, 9, 46); c.add(46); let q = 0; for (const x of c.d) q += x * x; q = .115 / Math.sqrt(q / c.d.length); return c.d.map(x => x * q); }
// 开机时那一批放到另一个线程算（audio.js），这里是它要的单子和它从哪儿读这个文件
export const JOB = { blast, flesh, dirt, groan, yard, blaze, downpour, gust, herd }, HERE = import.meta.url;
