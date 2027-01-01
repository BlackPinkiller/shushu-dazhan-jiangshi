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
export function blast(sr, W) { return whole(blastSteps(sr, W)); }
function* blastSteps(sr, W) {
  const L = Math.cbrt(W), q = Math.sqrt(L), n = Math.min(4.2, .2 + 1.4 * q) * sr | 0, d = new Float32Array(n), T = .0048 * L ** .85, t1 = .030 * q, t2 = .15 * L ** .7, t3 = .30 * L ** .62, d1 = rr(.009, .015), b1 = pole(520 / L ** .35, sr), s1 = pole(74 / L ** .28, sr), e1 = pole(9, sr); let a = 0, b = 0, bb = 0, s = 0, ss = 0, e = 0;
  for (let i = 0; i < n; i++) {
    if (!(i & 4095)) yield;
    const t = i / sr, w = N(); a += (w - a) * pole(500 + 7000 / L ** .25 * Math.exp(-t / (.05 * q)), sr); const f = b1 * (.3 + .7 * Math.exp(-t / (.22 * q))); b += (w - b) * f; bb += (b - bb) * f; s += (w - s) * s1; ss += (s - ss) * s1; e += (N() - e) * e1; const wob = cl(1 + e * 22, .35, 1.9);
    const y = 2.1 * (push(t, T) + .5 * push(t - d1, T * 1.5)) + 3.1 * a * Math.exp(-t / t1) + 5.6 * bb * Math.exp(-t / t2) * (.6 + .4 * wob) + 13 * ss * (1 - Math.exp(-t / .006)) * Math.exp(-t / t3) * wob; d[i] = Math.tanh(1.8 * y); }
  yield;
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
export function voice(sr, dur, f, F, opts) { return whole(voiceSteps(sr, dur, f, F, opts)); }
function* voiceSteps(sr, dur, f, F, { br = .2, ro = .35, at = .2, rl = .45, jit = .035, drive = 1.4 } = {}) {
  const n = dur * sr | 0, d = new Float32Array(n), way = (a, u) => { const p = u * (a.length - 1), i = Math.min(a.length - 2, p | 0); return a[i] + (a[i + 1] - a[i]) * (p - i); }, M = F.map(() => [0, 0, 0, 0, 0]); let ph = 0, c = 0, am = 1, j = 1, of = 0, f0 = f[0];
  for (let i = 0; i < n; i++) {
    if (!(i & 4095)) yield;
    const u = i / n; if (!(i & 63)) { f0 = way(f, u); F.forEach(([a, bw, v], k) => { const w = TAU * way(a, u) / sr, r = Math.exp(-PI * bw / sr), m = M[k]; m[0] = 2 * r * Math.cos(w); m[1] = -r * r; m[2] = (1 - r) * v * 2; }); }
    ph += f0 * j / sr; if (ph >= 1) { ph -= 1; c++; j = 1 + jit * N(); am = (c & 1 ? 1 - ro : 1) * (1 - .3 * R() * ro); } const fl = ph < .42 ? .5 - .5 * Math.cos(PI * ph / .42) : ph < .6 ? Math.cos(PI / 2 * (ph - .42) / .18) : 0, x = (fl - of) * sr / f0 * .06 * am + br * N() * (.15 + fl); of = fl; let y = 0; for (const m of M) { const z = m[2] * x + m[0] * m[3] + m[1] * m[4]; m[4] = m[3]; m[3] = z; y += z; }
    const e = cl(Math.min(u / at, (1 - u) / rl)); d[i] = Math.tanh(drive * y * 4) * e * e * (3 - 2 * e); }
  return level(d);
}
const mouth = k => { const a = rr(380, 560) * k, b = rr(820, 1180) * k; return [[[a * .8, a * 1.25, a * .75], 90, 1], [[b * .9, b * 1.12, b * .8], 130, .5], [[2300 * k, 2500 * k, 2200 * k], 220, .16]]; };
/** 一只丧尸哼一声 */
export const groan = (sr, d) => whole(groanSteps(sr, d));
function* groanSteps(sr, d = rr(.9, 1.9)) {
  const f = rr(68, 118);
  return yield* voiceSteps(sr, d, [f * rr(.85, 1), f * rr(1.1, 1.45), f * rr(.95, 1.2), f * .72], mouth(rr(.85, 1.1)), { br: rr(.12, .3), ro: rr(.3, .65), at: rr(.12, .3), rl: rr(.35, .6) });
}
/** 一大群：几十只各哼各的，首尾接得上。分几次加，step 一次加几只 */
export function crowd(sr, T, count) {
  const n = T * sr | 0, d = new Float32Array(n);
  function* mix(m) {
    for (; m-- > 0 && count > 0; count--) {
      const g = yield* groanSteps(sr, rr(1.1, 2.6));
      const o = R() * n | 0, far = R(), k = pole(500 + 2100 * (1 - far) ** 2, sr), v = .1 + .5 * (1 - far) ** 2.4;
      let z = 0;
      for (let i = 0; i < g.length; i++) { z += (g[i] - z) * k; d[(o + i) % n] += z * v; }
    }
    return count > 0;
  }
  return { d, add: m => whole(mix(m)), mix };
}
export const howl = (sr, big) => { const k = big ? .55 : 1, f = big ? 150 : 430; return voice(sr, big ? 1.9 : 1.35, [f, f * 1.75, f * 1.95, f * 1.7, f * .9], [[[620 * k, 1050 * k, 900 * k, 560 * k], 130, 1], [[1500 * k, 1900 * k, 1800 * k, 1200 * k], 190, .8], [[3000 * k, 3300 * k, 2900 * k], 320, .4]], { br: .5, ro: .55, at: .1, rl: .45, jit: .05, drive: 2.2 }); };
export const caw = sr => { const f = rr(430, 540); return voice(sr, rr(.2, .3), [f, f * 1.14, f * .8], [[[1150, 1450, 1100], 260, 1], [[1900, 2200, 1800], 320, .7], [[3400, 3600, 3300], 500, .3]], { br: .45, ro: .5, at: .12, rl: .4, jit: .06, drive: 2 }); };
/** 院子里的回响：近处墙和地面弹回来的几下，树林打散的一片，山坡隔一会儿再送回来的几声闷的 */
export function yard(sr, c) { return whole(yardSteps(sr, c)); }
function* yardSteps(sr, c) {
  const n = 2.6 * sr | 0, d = new Float32Array(n), hill = [[.40, .05, .50], [.66, .07, .34], [1.12, .11, .24], [1.7, .16, .12]], kb = pole(620, sr), kg = pole(210, sr); let a = 0, b = 0, e = 0, g = 0, ka = 0, va = 0, vg = 0, ve = 0;
  for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; if (!(i & 31)) { const t = i / sr; ka = pole(420 + 3600 * Math.exp(-t / .3), sr); va = .5 * (1 - Math.exp(-t / .05)) * Math.exp(-t / .24); vg = .5 * (1 - Math.exp(-t / .2)) * Math.exp(-t / .6); ve = 0; for (const [x, s, v] of hill) { const q = (t - x - c * .013) / s; if (q > -3 && q < 4) ve += v * 1.5 * Math.exp(-(q < 0 ? q * q : q * q * .35)); } } const w = N(); a += (w - a) * ka; b += (w - b) * kb; e += (b - e) * kb; g += (w - g) * kg; d[i] = a * va + g * vg + e * ve; }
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
export function downpour(k) { return whole(downpourSteps(k)); }
function* downpourSteps(k = 0) {
  const sr = 24000, n = sr * 13, d = new Float32Array(n), slow = (T, v) => { const m = Math.ceil(n / sr / T) + 3, e = Array.from({ length: m }, () => N()); return i => { const p = i / sr / T, q = p | 0, u = p - q, w = u * u * (3 - 2 * u); return 1 + v * (e[q] + (e[q + 1] - e[q]) * w); }; }, e1 = slow(1.9, .42), e2 = slow(.55, .22);
  if (k) { const e3 = slow(1.3, .3), h = pole(150, sr); let a = 0, b = 0, c = 0, p0 = 0, p1 = 0, p2 = 0; for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; const w = N(); p0 = .99765 * p0 + w * .099; p1 = .963 * p1 + w * .2965; p2 = .57 * p2 + w * 1.0527; const f = .17 * e3(i); a += ((p0 + p1 + p2 + w * .185) - a) * f; b += (a - b) * f * 1.5; c += (b - c) * h; d[i] = (b - c) * e1(i) * e2(i); } return even(seam(d, sr * 1.6 | 0)); }
  const drop = (o, f, h, l, g) => { const a1 = pole(f, sr), a2 = pole(h, sr); let a = 0, b = 0, c = 0, q = g; const up = Math.max(4, l * .06); for (let i = 0; q > g * .015 && o + i < n; i++) { a += (N() - a) * a1; b += (a - b) * a1; c += (b - c) * a2; d[o + i] += (b - c) * q * Math.min(1, i / up); q *= Math.exp(-1 / l); } }, T = n / sr;
  for (let i = 0; i < 480 * T; i++) { if (!(i & 127)) yield; const o = R() * (n - 900) | 0; if (R() * 1.6 > e1(o) * e2(o)) continue; const g = .1 + .55 * R() ** 5, t = R(); if (t < .62) drop(o, rr(700, 1700), 160, sr * rr(.002, .006), g * 1.5); else if (t < .9) drop(o, rr(1500, 3200), 500, sr * rr(.0015, .004), g * .55); else drop(o, rr(420, 900), 110, sr * rr(.010, .024), g * 1.5); }
  return even(seam(d, sr * 1.6 | 0));
}
export function gust() { return whole(gustSteps()); }
function* gustSteps() { const sr = 24000, n = sr * 9, d = new Float32Array(n); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; const t = i / sr, w = R() * 2 - 1, e = .5 + .3 * Math.sin(t * .9) + .2 * Math.sin(t * 2.3 + 1), f = .03 + .035 * e; a += (w - a) * f; b += (a - b) * f; c += (b - c) * .004; d[i] = (b - c) * (.35 + e); } return even(seam(d, sr * 1.4 | 0)); }
// 一段火声。底子是压得很低的呼呼声，一阵大一阵小；中间是火苗扑动；再稀稀拉拉几下闷的噼啪（一阵一阵来，大多很轻）。两千赫兹往上比底子低二十几分贝，再多就是刺耳的沙沙声
export function blaze(sr, jet) { return whole(blazeSteps(sr, jet)); }
function* blazeSteps(sr, jet) {
  const n = (jet ? 4 : 9) * sr | 0, x = sr * .6 | 0, m = n + x, d = new Float32Array(m), pole = f => 1 - Math.exp(-2 * Math.PI * f / sr), slow = f => { const M = (m >> 6) + 2, e = new Float32Array(M), k = 1 - Math.exp(-2 * Math.PI * f * 64 / sr); let a = 0, b = 0, q = 0; for (let i = 0; i < M; i++) { a += (R() * 2 - 1 - a) * k; b += (a - b) * k; e[i] = b; q += b * b; } q = Math.sqrt(q / M); for (let i = 0; i < M; i++) e[i] /= q; return i => { const p = i >> 6, u = (i & 63) / 64; return e[p] + (e[p + 1] - e[p]) * u; }; };
  const e1 = slow(.7), e2 = slow(jet ? 11 : 6.5), kb = pole(70), k1 = pole(jet ? 340 : 230), k2 = pole(jet ? 1300 : 950), k3 = pole(jet ? 240 : 200), k0 = pole(95); let b = 0, b0 = 0, a1 = 0, a2 = 0, c1 = 0, c2 = 0, h = 0;
  for (let i = 0; i < m; i++) { if (!(i & 8191)) yield; b += (R() * 2 - 1 - b) * kb; b0 += (b - b0) * k0; const w = (b - b0) * 14; a1 += (w - a1) * k1; a2 += (a1 - a2) * k1; c1 += (w - c1) * k2; c2 += (c1 - c2) * k2; h += (c2 - h) * k3; const u = Math.max(0, Math.min(2.4, .8 + .55 * e2(i))), v = Math.max(.25, 1 + .3 * e1(i)); d[i] = v * (a2 * (jet ? 1 : 1.15) + (c2 - h) * u * (jet ? 1.5 : 1.5)); }
  if (!jet) for (let t = .1; t < m / sr - .1;) { const N = 1 + (R() * R() * 5 | 0); for (let q = 0; q < N; q++) { const o = (t + q * rr(.02, .09)) * sr | 0, f = rr(420, 1700), dc = rr(.0025, .008) * sr, g = (.12 + .88 * R() ** 3) * 1.5, L = Math.min(dc * 7 | 0, m - o - 1); let z = 0; for (let i = 0; i < L; i++) { z += (R() * 2 - 1 - z) * .16; d[o + i] += g * Math.min(1, i / (sr * .0009)) * Math.exp(-i / dc) * (Math.sin(2 * Math.PI * f * i / sr) + z * .8); } } t += rr(.12, 1.1); }
  yield;
  const o = new Float32Array(n); let q = 0; for (let i = 0; i < n; i++) { if (!(i & 16383)) yield; const u = i < x ? i / x : 1; o[i] = i < x ? d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u) : d[i]; q += o[i] * o[i]; } q = .16 / Math.sqrt(q / n); for (let i = 0; i < n; i++) o[i] *= q; return o;
}
// 尸群的低吼：几十声叠在一起，压到一样响
export function herd() { return whole(herdSteps()); }
function* herdSteps() {
  const c = crowd(24000, 9, 46);
  yield* c.mix(46);
  yield;
  let q = 0;
  for (const x of c.d) q += x * x;
  q = .115 / Math.sqrt(q / c.d.length);
  return c.d.map(x => x * q);
}

// 营地里的物件。最后统一去直流、收首尾，各材料按自己的频带缓缓压高频，给 audio.js 留一个统一的峰值
const blank = (sr, T) => new Float32Array(Math.round(sr * T));
function finish(d, sr, low, high, tail = .1) {
  cut(d, low, sr);
  const k = pole(high, sr), up = sr * .0006;
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < d.length; i++) {
    a += (d[i] - a) * k; b += (a - b) * k;
    // 心跳保留原来的 490 赫兹三级胸腔滤波，其余物件只走两级
    if (high === 490) c += (b - c) * k;
    d[i] = (high === 490 ? c : b) * Math.min(1, i / up);
  }
  return level(fade(d, tail), 1);
}
// 一小股摩擦、喷气或撞击，两个低通夹一个高通，起音和落音各有长短
function rub(d, sr, at, T, lo, hi, v, rise = .08) {
  const o = at * sr | 0, n = T * sr | 0, k = pole(hi, sr), h = pole(lo, sr), dc = Math.exp(-4.6 / n);
  let a = 0, b = 0, c = 0, g = v;
  for (let i = 0; i < n && o + i < d.length; i++) {
    a += (N() - a) * k; b += (a - b) * k; c += (b - c) * h;
    d[o + i] += (b - c) * g * Math.min(1, i / (n * rise)); g *= dc;
  }
}
// 受敲的物体，各振型按自己的频率和时间常数衰减。递推二阶谐振器，避免长钟声逐点算三角函数
function mode(d, sr, at, f, tau, v) {
  if (f >= sr * .46) return;
  const w = TAU * f / sr, r = Math.exp(-1 / (tau * sr)), a = 2 * r * Math.cos(w), b = r * r;
  const o = at * sr | 0, n = Math.min(d.length, o + Math.ceil(8 * tau * sr));
  let x = 0, y = -v * Math.sin(w) / r;
  for (let i = o; i < n; i++) { d[i] += x; const z = a * x - b * y; y = x; x = z; }
}
function modes(d, sr, at, f, v, parts) {
  for (const [m, tau, g] of parts) mode(d, sr, at, f * m, tau, v * g * rr(.8, 1.15));
}
// 碰撞瞬间的接触力，压下再弹回，硬东西接触得短，软东西接触得久
function impact(d, sr, t, T, v) {
  const o = t * sr | 0, n = Math.min(d.length - o, 8 * T * sr | 0);
  for (let i = 0; i < n; i++) d[o + i] += v * push(i / sr, T) * cl(i / (sr * T * .32));
}
// 木头的身子是受压和回弹的宽带声，板子只有几道短、闷、互不成倍数的共振
function wood(d, sr, t, f, v) {
  v *= .68;
  impact(d, sr, t, .245 / f, v * 4.12);
  rub(d, sr, t, .068, f * .46, f * 2.8, v * 1.97, .012);
  rub(d, sr, t, .017, f, f * 7, v * 1.23, .03);
  modes(d, sr, t, f, v, [[1, .009, .17], [1.71, .007, .16], [2.62, .005, .13]]);
}
// 一层沙沙上，短促的裂响成簇出现，每簇里又有几粒特别脆的。布料纤维较软，频带更低
function folds(d, sr, t, T, f, v, count) {
  rub(d, sr, t, T, f * .12, f, v * (f > 1500 ? .64 : 1.3), .35);
  for (let j = 0; j < count; j++) {
    const u = rr(.02, .84), a = t + T * u, g = v * rr(.35, 1) * (1 - u * .55);
    rub(d, sr, a, T * .105, f * .15, f * .85, g, .2);
    for (let k = 0, m = rr(4, 16); k < m; k++) {
      rub(d, sr, a + R() ** 2 * T * .077, rr(.001, .0048), f * .24, f * rr(.8, 2), g * (.19 + 1.6 * R() ** 3), .06);
    }
  }
}
// 薄片接触有一点宽度，毛边分摊在相邻的采样上，抑制极短裂响的尖峰
function edge(d, passes = 1, side = 0) {
  for (let j = 0; j < passes; j++) {
    let prev = 0, last = 0;
    for (let i = 0; i < d.length; i++) {
      const x = d[i];
      d[i] = side ? (x + last) * side + (1 - 2 * side) * prev : (x + prev) * .5;
      last = prev; prev = x;
    }
  }
  return d;
}
// 漆片和下面的木板
export function click(sr) {
  const d = blank(sr, .052);
  wood(d, sr, .001, rr(378, 413), 1); metal(d, sr, .001, rr(2100, 2600), .003, .2, 3);
  rub(d, sr, .001, .016, 1100, 2540, .64, .047);
  mode(d, sr, .0023, 1110, .00039, 1.28);
  return finish(edge(d), sr, 467, 3810, .24);
}
// 开关先压簧，再越过死点撞上挡片
export function lever(sr, on) {
  const d = blank(sr, on ? .079 : .095), t = on ? rr(.006, .01) : rr(.011, .015);
  metal(d, sr, .001, 830, .004, .11); wood(d, sr, t, on ? 530 : 370, .7);
  metal(d, sr, t, on ? 1940 : 1290, on ? .003 : .004, .11);
  wood(d, sr, t + rr(.006, .012), 680, .19);
  rub(d, sr, t + .002, .066, 1250, 2960, 2.24, .184);
  rub(d, sr, t, .024, on ? 1590 : 959, on ? 3000 : 2410, 1.16, .03);
  return finish(edge(d, 2, .315), sr, on ? 1490 : 862, on ? 7250 : 6200);
}
// 六个去处，分别是身份牌和链子、木抽屉、卷纸、折纸、帆布、厚书页
export function page(sr, k) {
  const d = blank(sr, { rats: .26, shop: .4, lab: .35, map: .39, camp: .32, book: .28 }[k] || .28);
  if (k === 'rats') {
    for (const [t, f] of [[0, 1140], [.028, 1690], [.073, 1370], [.14, 2050]]) {
      const a = t + rr(.001, .012), v = 1 - t * 3;
      impact(d, sr, a, .186 / f, 1.83 * v);
      metal(d, sr, a, f * rr(.97, 1.03), .012, .179 * v);
      rub(d, sr, a, .037, 1310, 4050, 1.55 * v, .028);
      rain(d, sr, a, a + .038, 12, .21 * v, 880, 3300);
    }
    for (let i = 0; i < 11; i++) metal(d, sr, rr(.012, .2), rr(2400, 3500), .005, .11, 2);
  } else if (k === 'shop') {
    folds(d, sr, 0, .28, 670, .86, 19);
    for (let t = .01; t < .24; t += rr(.016, .034)) wood(d, sr, t, rr(155, 230), .13);
    wood(d, sr, .25, 225, .82);
    for (let i = 0; i < 6; i++) metal(d, sr, rr(.26, .34), rr(820, 1940), .014, .18);
  } else if (k === 'lab') {
    folds(d, sr, 0, .31, 3030, .7, 16); folds(d, sr, .12, .2, 2700, 1, 10);
    rub(d, sr, .255, .09, 420, 1680, 1.12, .05);
  } else if (k === 'map') {
    for (const a of [0, .105, .214, .289]) folds(d, sr, a + rr(0, .014), .098, rr(2180, 2670), rr(.6, 1), 9);
  } else if (k === 'camp') {
    folds(d, sr, 0, .24, 1220, .9, 17); rub(d, sr, .061, .25, 240, 950, 2.55, .22);
    folds(d, sr, .18, .135, 1090, .52, 7);
  } else {
    folds(d, sr, 0, .13, 2500, .67, 8); folds(d, sr, .07, .19, 2870, .88, 14);
    rub(d, sr, .204, .074, 426, 1550, 1.36);
  }
  if (k === 'camp') return finish(d, sr, 339, 3980);
  if (k === 'shop') return finish(d, sr, 120, 4100);
  if (k === 'rats') return finish(edge(d, 2), sr, 1170, 6590);
  return finish(edge(d), sr, 1010, 6270);
}
// 合书，封皮下的一点空气从边上挤出去
export function shut(sr) {
  const d = blank(sr, .12);
  folds(d, sr, 0, .09, 960, .4, 6); wood(d, sr, .034, 195, .72); rub(d, sr, .024, .09, 65, 370, 2.3);
  // 封皮边缘先碰到木板，短促的中频在雨声中也能听清
  rub(d, sr, .033, .026, 870, 2210, 1.33, .038);
  mode(d, sr, .034, 1450, .0013, .26);
  return finish(d, sr, 152, 3670);
}
// 橡皮章、单据和木桌
function stamp(d, sr, t, v) {
  folds(d, sr, t, .088, 1840, .29 * v, 7); wood(d, sr, t + .004, 215, v);
  rub(d, sr, t + .002, .14, 52, 320, 4 * v, .024); rub(d, sr, t + .054, .054, 280, 1010, v);
}
export function buy(sr) {
  const d = blank(sr, .3);
  for (let i = 0, n = 3 + (R() * 3 | 0); i < n; i++) {
    const t = .002 + i * rr(.019, .029);
    metal(d, sr, t, rr(980, 2240), .016, rr(.19, .33)); metal(d, sr, t, rr(335, 464), .013, .151);
  }
  stamp(d, sr, .15, 1);
  return finish(d, sr, 152, 6850);
}
// 指节敲木头两下
export function no(sr) {
  const d = blank(sr, .19), f = rr(245, 310);
  wood(d, sr, .001, f, 1); wood(d, sr, rr(.086, .098), f * .87, .58);
  return finish(d, sr, 132, 3800);
}
// 钉帽的尖响叠在木头上。钉子越短，板子贴得越紧
function nail(d, sr, t, k) {
  wood(d, sr, t, 220 + k * 28, 1); metal(d, sr, t + .001, 1420 + 135 * k, .013 - .002 * k, .36);
  rub(d, sr, t + .002, .123, 65, 410, 2.6, .04);
}
export function build(sr) {
  const d = blank(sr, .7);
  nail(d, sr, .002, 0); nail(d, sr, rr(.203, .25), 1); nail(d, sr, rr(.51, .559), 2);
  return finish(d, sr, 121, 4200);
}
// 扒土、粒子落下来、手掌按实
export function plant(sr) {
  const d = blank(sr, .31);
  folds(d, sr, 0, .18, 820, .7, 11); rain(d, sr, .032, .21, 42, .29, 490, 2220);
  impact(d, sr, .194, .00114, 1.49);
  rub(d, sr, .19, .12, 78, 550, 1.83); rain(d, sr, .204, .285, 15, .2);
  return finish(d, sr, 146, 3900);
}
// 提衣领和放回木板
export function lift(sr) {
  const d = blank(sr, .14);
  folds(d, sr, 0, .136, 980, .65, 10); rub(d, sr, .024, .116, 155, 1310, 1.4, .37);
  return finish(d, sr, 335, 3920);
}
export function drop(sr) {
  const d = blank(sr, .16);
  folds(d, sr, 0, .15, 700, .7, 9); wood(d, sr, rr(.042, .058), 230, .37);
  return finish(d, sr, 147, 3580);
}

// 钢弦。按拨点的梳状响应给延迟线初始速度，只有起始一圈需要激励。
// 弦中点轻触时只留下偶数模态，旧弦的调音误差固定在弦上
const cents = [5, -6, 4, -5, 7, -4];
function pluck(d, sr, t, f, v, string = 0, harmonic = false, stop = d.length / sr) {
  f *= 2 ** (cents[string] / 1200);
  const period = sr / f, n = Math.round(period), frac = period - n, loop = new Float32Array(n);
  const pick = rr(.105, .122), count = Math.min(15, Math.floor(.43 * period));
  for (let k = harmonic ? 2 : 1; k <= count; k += harmonic ? 2 : 1) {
    const m = harmonic ? k / 2 : k;
    const comb = Math.sin(PI * pick * k);
    const g = (m === 1 ? 1 : 1.14 * comb / Math.sqrt(.54 + .12 * m)) * Math.min(1, 6 / m);
    const w = TAU * k / n, a = 2 * Math.cos(w);
    const shift = .00053 * sr;
    let x = g * Math.cos(w * shift), y = g * Math.cos(w * (shift + 1));
    for (let j = 0; j < n; j++) { loop[j] += x; const z = a * x - y; y = x; x = z; }
  }
  // 三点分数延迟。每圈只损耗少量高频，高阶振型先灭。指尖按弦时提前截住余振
  const w = TAU / period, loss = Math.min(.61, .72 / (f * w * w));
  const o = Math.round(t * sr), len = Math.min(d.length, Math.round(stop * sr)) - o;
  const s = new Float32Array(len), damp = Math.exp(-.36 / sr), snap = Math.exp(-1 / (.084 * sr));
  let prev = loop[n - 1], first = loop[0], p = 0, slow = 1, fast = 1;
  for (let i = 0; i < len; i++) {
    const x = loop[p], next = p + 1 < n ? loop[p + 1] : first;
    if (!p) first = x;
    loop[p] = x + .5 * (frac * (prev - next) + (frac * frac + loss) * (prev + next - 2 * x));
    prev = x;
    if (++p === n) p = 0;
    s[i] = x * slow * (.645 + .355 * fast) * Math.min(1, i / (.00032 * sr), (len - 1 - i) / (.037 * sr));
    fast *= snap; slow *= damp;
  }
  level(s, v);
  for (let i = 0; i < len; i++) d[o + i] += s[i];
  rub(d, sr, t, .019, 1620, 6150, v * .23, .021);
  rub(d, sr, t + .001, .06, 99, 255, v * .78, .054);
  mode(d, sr, t, 191, .014, v * .096);
}
// 铜钟。每个振型沿两个方向振动，铸造不完全对称让它们差一点，余音里能看见拍频
const bronze = [[.5, 1.04, .47], [1, .82, .81], [1.2, .61, .58], [1.5, .38, .26],
  [2, .24, .54], [2.6, .127, .24], [3, .083, .18], [4, .061, .15], [5.38, .031, .12]];
function toll(d, sr, t, f, v, split, size = 1) {
  metal(d, sr, t, f * 3.2, .008, v * .72, 4);
  rub(d, sr, t, .034, 430, 4100, v * 1.5, .017);
  for (let j = 0; j < bronze.length; j++) {
    const [m, tau, g] = bronze[j], beat = split[j] * .5;
    // 大钟的冠音和上方三组分音在敲击时多出约六分贝，小门铃不改
    const a = v * g * rr(.74, 1.22) * (size === 1 && m >= 2 && m <= 4 ? 1.99 : 1);
    mode(d, sr, t, f * m - beat, tau * size, a * .57);
    mode(d, sr, t, f * m + beat, tau * size, a * .43);
  }
}
const splits = () => bronze.map(() => rr(.5, 2));
// 工坊砧子、收工拍灰、门铃。目标完成和打赢走乐声那几样
export function done(sr, kind) {
  if (kind === 'goal' || kind === 'win') return whole(kind === 'win' ? winSteps(sr) : goalSteps(sr));
  const d = blank(sr, { built: .62, join: 1 }[kind] || .58);
  if (kind === 'built') {
    nail(d, sr, .001, 1); nail(d, sr, rr(.198, .269), 2);
    for (const t of [.383, .488]) { rub(d, sr, t, .093, 300, 1900, 1.3); folds(d, sr, t, .12, 1420, .27, 7); }
  } else if (kind === 'join') {
    const split = splits(), f = rr(980, 1080);
    for (const t of [.002, rr(.139, .185), rr(.32, .39)]) toll(d, sr, t, f, Math.exp(-4 * t), split, .215);
  } else {
    const f = rr(665, 740);
    wood(d, sr, 0, 325, .44); metal(d, sr, .002, 1620, .01, .51);
    modes(d, sr, .002, f, .72, [[1, .121, .68], [1.46, .105, .71], [2.27, .074, .66], [3.68, .045, .51], [4.91, .02, .35]]);
  }
  return finish(d, sr, 84, kind === 'built' ? 4250 : 6900, .14);
}
// —— 成段的乐声：入夜、天亮、失守、敲钟、完成、打赢、强光。只用钢琴、弦、大鼓、大钟，不掺气流和底噪（12-30 她：“声音主要是为了听, 加那么杂音干啥”）。
// D 是 [左, 右]，几样乐器往里叠，最后 press 接成前半左、后半右的一条，audio.js 照 wide 拆开
export const wide = (name, kind) => /^(dusk|dawn|lost|bell|glare|whistle|siren)$/.test(name) || name === 'done' && /^(goal|win)$/.test(kind);
const duo = (sr, T) => [blank(sr, T), blank(sr, T)];
function place(D, part, sr, t, p, v = 1) {
  const o = Math.round(t * sr), l = v * Math.cos((p + 1) * PI / 4), r = v * Math.sin((p + 1) * PI / 4), n = Math.min(part.length, D[0].length - o);
  for (let i = 0; i < n; i++) { D[0][o + i] += part[i] * l; D[1][o + i] += part[i] * r; }
}
// 毡槌钢琴。弦有一点硬，越高的分音越偏高、越早灭；两根弦差一丝，先响亮后绵长
function* felt(D, sr, t, f, v, { p = 0, len = 1, hard = .5 } = {}) {
  const part = blank(sr, Math.min(D[0].length / sr - t, 5.5 * len)), tau = 1.5 * len * (220 / f) ** .5;
  for (let k = 1; k < 15 && f * k < sr * .4; k++) {
    const w = f * k * Math.sqrt(1 + .00042 * k * k), a = Math.exp(-(k - 1) * (.86 - .5 * hard)) * (.35 + .65 * Math.abs(Math.sin(PI * k * .125)) / .39), dc = tau / (1 + .3 * (k - 1));
    for (const [off, g] of [[-.17, .55], [.2, .45]]) { mode(part, sr, 0, w + off * k ** .5, dc * .24, a * g * .6); mode(part, sr, 0, w + off * k ** .5, dc, a * g * .4); }
    if (!(k & 3)) yield;
  }
  mode(part, sr, 0, 92, .028, .2); mode(part, sr, 0, 187, .013, .12);
  const up = sr * .003; for (let i = 0; i < up; i++) part[i] *= .5 - .5 * Math.cos(PI * i / up);
  place(D, fade(part, .2), sr, t, p, v); yield;
}
// 一组弦乐。每把琴自己走一点音、自己揉弦，拉重了才亮；琴箱在三处把声音托起来
function* bow(D, sr, at, T, f, v, { up = .8, down = 1.2, lit = .5, n = 5, trem = 0, bend } = {}) {
  const M = 2048, dark = new Float32Array(M + 1), bright = new Float32Array(M + 1), K = Math.floor(Math.min(sr * .4, 5200) / f);
  for (let k = 1; k <= K; k++) {
    const h = f * k, a = (1 + .9 * Math.exp(-(((h - 240) / 95) ** 2)) + .7 * Math.exp(-(((h - 480) / 150) ** 2)) + .5 * Math.exp(-(((h - 1150) / 420) ** 2))) / k, q = R() * TAU;
    if (!(k & 7)) yield; for (let i = 0; i <= M; i++) { const s = a * Math.sin(TAU * k * i / M + q); dark[i] += s * Math.exp(-h / 330); bright[i] += s * Math.exp(-h / 1250); }
  }
  level(dark, 1); level(bright, 1); yield;
  const o = at * sr | 0, len = Math.min(D[0].length - o, T * sr | 0);
  for (let j = 0; j < n; j++) {
    const p = n > 1 ? -.75 + 1.5 * j / (n - 1) : 0, l = v / n ** .6 * Math.cos((p + 1) * PI / 4), r = v / n ** .6 * Math.sin((p + 1) * PI / 4);
    const off = 2 ** ((rr(-6, 6)) / 1200), hz = rr(4.5, 5.7), q = R() * TAU, w1 = rr(.23, .51), w2 = rr(.5, 1.1), late = rr(0, .06) * Math.min(1, up);
    let x = R() * M, step = 0, env = 0, lamp = 0;
    for (let i = 0; i < len; i++) {
      if (!(i & 31)) {
        const t = i / sr - late, a = cl(t / up), z = cl((T - t - .06) / down);
        env = (.5 - .5 * Math.cos(PI * a)) * (.5 - .5 * Math.cos(PI * z)) * (1 + .09 * Math.sin(w2 * TAU * t + q)) * (trem ? 1 - trem * cl(t / up) * (.5 + .5 * Math.sin(TAU * 8.3 * t + q)) : 1);
        lamp = cl(lit * env * (.9 + .1 * Math.sin(w1 * TAU * t)));
        step = f * off * (1 + .0028 * cl((t - .3) / .8) * Math.sin(TAU * hz * t + q) + .0011 * Math.sin(TAU * w1 * t + q)) * (bend ? bend(at + t) : 1) * M / sr;
      }
      x += step; if (x >= M) x -= M;
      const k = x | 0, u = x - k, a = dark[k] + (dark[k + 1] - dark[k]) * u, b = bright[k] + (bright[k + 1] - bright[k]) * u, s = (a + (b - a) * lamp) * env;
      D[0][o + i] += s * l; D[1][o + i] += s * r;
      if (!(i & 16383)) yield;
    }
  }
}
// 大鼓。皮子一沉，音跟着往下落，几圈振型陆续灭掉
function* skin(D, sr, t, f, v, tau = .42) {
  const part = blank(sr, Math.min(D[0].length / sr - t, tau * 6)); let p = 0;
  for (let i = 0; i < part.length; i++) { const s = i / sr; p += TAU * f * (1 + .85 * Math.exp(-s / .024)) / sr; part[i] = Math.sin(p) * Math.exp(-s / tau) * cl(s / .002); }
  for (const [m, a, g] of [[1.59, .42, .6], [2.14, .3, .46], [2.92, .2, .34], [4.1, .12, .22], [5.6, .07, .12]]) mode(part, sr, .001, f * m * 1.04, tau * a, g);
  place(D, part, sr, t, 0, v * .62);
}
// 大钟。底音拖得最久，敲下去那一下亮的先走；每个振型分成两半差一丝，余音才会慢慢起伏
const cast = [[.5, 3.6, .42], [1, 2.4, .5], [1.19, 1.9, .5], [1.5, 1.1, .2], [2, 1.15, .62], [2.51, .6, .24], [2.66, .52, .22], [3.01, .46, .34], [4.17, .28, .32], [5.43, .18, .26], [6.8, .11, .2], [8.3, .07, .15], [9.9, .045, .1]];
const casting = () => cast.map(() => [rr(.12, .55), rr(.85, 1.15)]);
function* tower(D, sr, t, f, v, C, { p = 0, len = 1 } = {}) {
  const part = blank(sr, Math.min(D[0].length / sr - t, 7 * len)), hit = rr(.88, 1.12);
  for (const [j, [m, tau, g]] of cast.entries()) { for (const s of [-1, 1]) mode(part, sr, 0, f * m + s * C[j][0], tau * len, g * C[j][1] * (m > 2.2 ? hit : 1) * .5); if (j % 3 === 2) yield; }
  const up = sr * .0012; for (let i = 0; i < up; i++) part[i] *= i / up;
  place(D, fade(part, .2), sr, t, p, v); yield;
}
// 厅堂的余音。先打散，再在八条长短不一的回路里绕，高音先没
function* hall(D, sr, secs, wet, dark = 3000) {
  const [L, Q] = D, n = L.length, A = [142, 107, 379, 277].map(x => ({ b: new Float32Array(x * sr / 29761 | 0), i: 0, y: 0 })), B = [142, 107, 379, 277].map(x => ({ b: new Float32Array((x * 1.07) * sr / 29761 | 0), i: 0 }));
  const Z = [1031, 1327, 1523, 1801, 2053, 2311, 2539, 2749].map(x => new Float32Array(x * sr / 24000 | 0)), g = Z.map(b => 10 ** (-3 * b.length / (sr * secs))), at = new Int32Array(8), lp = new Float32Array(8), x = new Float32Array(8), k = pole(dark, sr), pre = [new Float32Array(sr * .021 | 0), new Float32Array(sr * .026 | 0)]; let a = 0, b = 0;
  const pass = (S, v) => { for (const q of S) { const w = q.b[q.i], u = v + .6 * w; q.b[q.i] = u; v = w - .6 * u; if (++q.i === q.b.length) q.i = 0; } return v; };
  for (let i = 0; i < n; i++) {
    if (!(i & 4095)) yield;
    const l = pass(A, pre[0][a]), r = pass(B, pre[1][b]); pre[0][a] = L[i]; pre[1][b] = Q[i]; if (++a === pre[0].length) a = 0; if (++b === pre[1].length) b = 0;
    let s = 0; for (let j = 0; j < 8; j++) { lp[j] += (Z[j][at[j]] - lp[j]) * k; s += x[j] = lp[j] * g[j]; } s *= .25;
    for (let j = 0; j < 8; j++) { Z[j][at[j]] = x[j] - s + (j & 1 ? r : l) * .5; if (++at[j] === Z[j].length) at[j] = 0; }
    L[i] += wet * (x[0] - x[2] + x[4] - x[6] + .5 * (x[1] + x[5])); Q[i] += wet * (x[1] - x[3] + x[5] - x[7] + .5 * (x[0] + x[4]));
  }
}
function* press(D, sr, low = 36, high = 8000, tail = .22) {
  const n = D[0].length, d = new Float32Array(n * 2), k = pole(high, sr);
  for (const [j, c] of D.entries()) { cut(c, low, sr); yield; let a = 0; for (let i = 0; i < n; i++) { a += (c[i] - a) * k; c[i] = a; } d.set(fade(c, tail), j * n); yield; }
  return level(d, 1);
}
// 几口钟的用处不一样，音高都落在入夜那个和弦里，叠着响也不打架：尸潮成对地催，集结三下一组，没人时一路急敲，守夜慢慢两下，Boss 只有两声很低的
export function bell(sr, kind) { return whole(bellSteps(sr, kind)); }
function* bellSteps(sr, kind = 'horde') {
  const [T, f, at, len] = { horde: [6, 293.66, [0, .3, .98, 1.28, 1.96, 2.26], .8], muster: [4.6, 440, [0, .2, .4, 1.02, 1.22, 1.42], .62], empty: [4.8, 349.23, [0, .19, .38, .57, .76, .95, 1.14, 1.33, 1.52], .6], ring: [6, 220, [0, 1.36], 1], boss: [7.6, 146.83, [0, 2.1], 1.2] }[kind];
  const D = duo(sr, T), C = casting();
  for (const [j, t] of at.entries()) { yield; yield* tower(D, sr, t + (t ? rr(-.012, .012) : 0), f, (j & 1 && at.length > 2 ? .82 : 1) * rr(.93, 1.04), C, { p: at.length > 2 ? j & 1 ? .22 : -.22 : 0, len }); }
  if (kind === 'horde') { for (const t of [0, .98, 1.96]) yield* skin(D, sr, t, 66, 1.05, .3); yield* bow(D, sr, 0, 5.2, 73.42, .24, { up: 1.9, down: 2.4, lit: .5 }); yield* bow(D, sr, .3, 4.6, 146.83, .24, { up: 1.7, down: 2.2, lit: .4 }); }
  if (kind === 'empty') { yield* skin(D, sr, 0, 72, .9, .3); yield* bow(D, sr, 0, 3.6, 73.42, .24, { up: 1.3, down: 1.4, lit: .6 }); yield* bow(D, sr, .2, 3.3, 155.56, .26, { up: 1.2, down: 1.3, lit: .6 }); }
  if (kind === 'boss') { for (const t of at) yield* skin(D, sr, t, 52, 1.5, .5); for (const [f, t, T, v] of [[73.42, .4, 6.8, .3], [146.83, .8, 6.3, .26], [155.56, 1.2, 5.8, .22], [207.65, 1.7, 5.2, .16]]) yield* bow(D, sr, t, T, f, v, { up: 2.2, down: 2.8, lit: .85, trem: f > 150 ? .35 : 0 }); }
  yield* hall(D, sr, kind === 'boss' ? 3.4 : 2.2, kind === 'muster' ? .24 : .34);
  return yield* press(D, sr, 38, 7000);
}
// 目标完成、解锁：往上三步，稳稳落在高的主音上，底下大三和弦一托
function* goalSteps(sr) {
  const D = duo(sr, 2.6), at = [0, .105, .21, .335];
  for (const [j, f] of [440, 587.33, 739.99, 880].entries()) yield* felt(D, sr, at[j] + (j ? rr(-.005, .005) : 0), f, [.5, .56, .62, 1][j], { p: -.3 + .2 * j, hard: .72, len: j < 3 ? .6 : 1 });
  yield* felt(D, sr, .335, 1174.66, .5, { p: .35, hard: .5 }); for (const [f, v] of [[146.83, .8], [220, .45], [293.66, .4]]) yield* felt(D, sr, .335, f, v, { hard: .35 });
  yield; for (const [f, v] of [[293.66, .16], [369.99, .12], [440, .1]]) yield* bow(D, sr, .24, 1.9, f, v, { up: .22, down: 1.45, lit: .35, n: 4 });
  yield* hall(D, sr, 1.5, .26, 4200); return yield* press(D, sr, 70, 9000, .3);
}
// 打赢 Boss：两下鼓，两个和弦，第二下落定、放开
function* winSteps(sr) {
  const D = duo(sr, 5.4), b = .66; yield* skin(D, sr, 0, 66, 1.1); yield* skin(D, sr, b, 58, 1.5, .5);
  for (const [f, v] of [[98, .8], [196, .55], [246.94, .5], [392, .5]]) yield* felt(D, sr, 0, f, v, { hard: .55, len: .5 });
  for (const [f, v] of [[73.42, .6], [146.83, .6], [220, .5], [369.99, .5], [440, .45], [587.33, .85]]) yield* felt(D, sr, b, f, v, { hard: .6, len: 1.1 });
  yield; for (const [f, v] of [[98, .28], [196, .3], [246.94, .28], [293.66, .26]]) yield* bow(D, sr, 0, .82, f, v, { up: .07, down: .3, lit: .75, n: 4 });
  for (const [f, v] of [[73.42, .28], [146.83, .32], [220, .28], [293.66, .28], [369.99, .3], [587.33, .2]]) yield* bow(D, sr, b, 4.1, f, v, { up: .13, down: 2.9, lit: .85, n: 5 });
  yield* hall(D, sr, 2.4, .3, 3800); return yield* press(D, sr, 38, 8500);
}
// 天亮。照最早那版的样子：一个和弦从低到高慢慢亮起来，一层还没退另一层又上来，七秒多才散（她：“不如之前版本有过了一夜的感觉”）。每层进来时钢琴轻轻点一下
export function dawn(sr, k) { return whole(dawnSteps(sr, k)); }
function* dawnSteps(sr, k = R() * 2 | 0) {
  const D = duo(sr, 8.6), rise = [[196, 0], [246.94, .5], [293.66, 1], [392, 1.6], [493.88, 2.3]];
  yield* bow(D, sr, 0, 7.8, 98, .22, { up: 2.2, down: 3, lit: .4 });
  for (const [f, t] of rise) { yield* felt(D, sr, t + .05 + rr(0, .03), f, .34, { p: (f - 330) / 420, hard: .32, len: 1.2 }); yield* bow(D, sr, t, 8 - t, f, .23, { up: 1.5, down: 3.6, lit: .42 }); }
  for (const [f, t] of k ? [[587.33, 3.3], [783.99, 3.95]] : [[783.99, 3.2], [739.99, 3.7], [587.33, 4.2]]) yield* felt(D, sr, t, f, .27, { p: .3, hard: .3, len: 1.1 });
  yield* hall(D, sr, 2.8, .36, 3600); return yield* press(D, sr, 48, 7500, .3);
}
// 木头、铁芯磕一下。只留下闷实的那几层，沙沙的高音全压掉
function* knock(D, sr, t, f, v, p = 0, high = 2100) {
  const d = blank(sr, .3), k = pole(high, sr); let a = 0, b = 0;
  wood(d, sr, .001, f, 1); modes(d, sr, .001, f * 1.35, .7, [[1, .036, .5], [1.57, .024, .32], [2.46, .014, .2]]);
  for (let i = 0; i < d.length; i++) { a += (d[i] - a) * k; b += (a - b) * k; d[i] = b; }
  place(D, level(d, 1), sr, t, p, v); yield;
}
// 失守：主梁一裂，跟着塌下来几块，弦乐一级一级往下掉，最后停在最低的那个音上
export function lost(sr) { return whole(lostSteps(sr)); }
function* lostSteps(sr) {
  const D = duo(sr, 6.6), b = .42; yield* knock(D, sr, 0, 330, .62); yield* knock(D, sr, .15, 236, .85);
  for (let t = .3, j = 0; t < 1.15; t += rr(.09, .17), j++) yield* knock(D, sr, t, rr(130, 270), .62 * .84 ** j, rr(-.6, .6), 1500);
  yield* skin(D, sr, b, 54, 1.5, .5); yield* skin(D, sr, b + 2.32, 50, 1.1, .55);
  for (const [f, v] of [[73.42, .5], [146.83, .5], [174.61, .45]]) yield* felt(D, sr, b, f, v, { hard: .45 });
  yield* bow(D, sr, b, 5.8, 73.42, .26, { up: .12, down: 3, lit: .75 }); yield* bow(D, sr, b, 2.5, 110, .26, { up: .12, down: 1.2, lit: .5 });
  for (const [f, t, T] of [[220, .3, .86], [196, .96, .84], [174.61, 1.6, .92], [146.83, 2.32, 3.4]]) { yield* felt(D, sr, b + t, f * 2, .34, { hard: .42 }); yield* bow(D, sr, b + t, T, f, .5, { up: .16, down: T > 2 ? 2.5 : .3, lit: .7, n: 4 }); }
  yield* bow(D, sr, b + 2.32, 3.4, 174.61, .24, { up: .3, down: 2.5, lit: .5 });
  yield* hall(D, sr, 2.8, .34, 2800); return yield* press(D, sr, 38, 6500);
}
// 入夜：总闸合上，四排灯一排接一排亮起来，每亮一排多一层音，亮齐了慢慢退下去。
// 血月中间两排头一下没点着，亮齐以后电压往下一沉，音跟着往下坠，鼓像心跳
export function dusk(sr, moon) { return whole(duskSteps(sr, moon)); }
function* duskSteps(sr, moon = false) {
  const T = moon ? 7.8 : 6.6, D = duo(sr, T), rows = [.42, .84, 1.3, 1.8], sag = moon ? t => 1 - .085 * Math.sin(PI / 2 * cl((t - 2.35) / .5)) * (1 - .75 * cl((t - 3.4) / 1.5)) : undefined;
  yield* knock(D, sr, 0, 310, .5); yield* knock(D, sr, .058, 172, 1); yield* skin(D, sr, .058, 55, moon ? 1.4 : 1.15, .42);
  yield* bow(D, sr, .1, T - .5, 73.42, .27, { up: 1.6, down: 3, lit: .6, bend: sag });
  for (const [j, at] of rows.entries()) {
    const f = (moon ? [146.83, 207.65, 293.66, 311.13] : [146.83, 220, 293.66, 349.23])[j], p = [-.45, .4, -.25, .5][j], v = .36 - .02 * j; let t = at;
    if (moon && (j === 1 || j === 2)) { yield* knock(D, sr, t, 262 - 18 * j, .5, p); yield* bow(D, sr, t + .01, .15, f, v, { up: .02, down: .06, lit: .7, n: 3 }); t += .19; }
    yield* knock(D, sr, t, 262 - 18 * j, .56 - .06 * j, p); yield* felt(D, sr, t + .012, f * 2, .32 - .03 * j, { p, hard: .42 });
    yield* bow(D, sr, t, T - .5 - t - .15 * j, f, v, { up: .2, down: 3, lit: .62, n: 4, bend: sag, trem: moon ? .25 : 0 });
  }
  if (moon) for (const [t, v] of [[2.42, 1.2], [2.76, .75], [3.9, .95], [4.24, .6]]) yield* skin(D, sr, t, 52, v, .34);
  yield* hall(D, sr, 2.8, .36, 2800); return yield* press(D, sr, 38, 6500);
}
// 强光：闸刀一合，光从低到高一层层亮上去，随后收住。分音全是同一个低音的倍数，听着是一整束
export function glare(sr) { return whole(glareSteps(sr)); }
function* glareSteps(sr) {
  const D = duo(sr, 3.6); yield* knock(D, sr, 0, 214, .7); yield* knock(D, sr, .062, 158, .9); yield* skin(D, sr, .06, 62, .8, .26);
  for (const [j, f] of [73.42, 146.83, 220, 293.66, 440, 587.33].entries()) yield* bow(D, sr, .08 + j * .055, 3.1 - j * .2, f, [.17, .24, .27, .28, .24, .18][j], { up: .34, down: 2.2 - j * .15, lit: 1, n: 4 });
  yield* hall(D, sr, 1.8, .26, 4000); return yield* press(D, sr, 40, 7500);
}
// 门上的滑栓、断续卡住的铰链和挡木。每次克服静摩擦都给铁板一小下冲击
export function gate(sr) {
  const d = blank(sr, 1.4);
  metal(d, sr, .001, 620, .037, .68); folds(d, sr, .009, .217, 1290, .64, 17);
  metal(d, sr, .167, 454, .045, .76);
  for (const [at, T, f] of [[.19, .27, 380], [.472, .42, 481], [.932, .21, 345]]) {
    let drag = 0;
    for (let t = 0; t < T;) {
      const u = t / T, g = Math.sin(PI * u);
      drag += (N() - drag) * .21;
      const step = 1 / (f * (.81 + .37 * g + drag * .32 + .045 * N()));
      mode(d, sr, at + t, f * 1.93, .003, .131 * g * rr(.5, 1.4));
      rub(d, sr, at + t, .005, 250, 1560, .62 * g, .025);
      t += step * (R() < .045 ? rr(2, 5) : 1);
    }
  }
  wood(d, sr, 1.156, 154, 1); metal(d, sr, 1.178, 332, .052, .36);
  rub(d, sr, 1.156, .24, 46, 245, 3.4);
  return finish(d, sr, 54, 2390);
}
// 麻雀快速收紧又松开鸣管
function pipe(d, sr, at, T, f, v, shape = 0) {
  let p = 0, q = 0, e = 0;
  const rate = rr(28, 41), o = at * sr | 0, n = T * sr | 0, turn = rr(.31, .67);
  rub(d, sr, at, T, 1730, 5600, v * .42, .065);
  for (let i = 0; i < n; i++) {
    const u = i / n, g = cl(Math.min(u * 10, (1 - u) * 6));
    e += (N() - e) * .12; q += TAU * rate * (1 + e * .27) / sr;
    // 鸣管有三种动作，急落、折返、短促的颤鸣。每声的转折位置也有变化
    const bend = shape === 0 ? .38 * (1 - u) ** 2 - .19 :
      shape === 1 ? .39 * Math.abs(u - turn) - .105 : .091 * Math.sin(TAU * (2 + turn) * u) - .068 * u;
    p += TAU * cl(f * (1 + bend + e * .046), 2800, 6000) / sr;
    d[o + i] += g * v * ((Math.sin(p) + .32 * Math.sin(2 * p)) * (.82 + e) + N() * .095);
  }
}
// 哨子。里头的珠子转着圈挡风，音量和音高跟着颤；只有哨音，没有气声
export function whistle(sr) {
  const n = 1.1 * sr | 0, d = blank(sr, 1.1), D = duo(sr, 1.1), f = rr(2040, 2160);
  for (const [at, T] of [[0, .17], [.235, .46]]) {
    let p = R() * TAU, q = R() * TAU;
    for (let i = 0, m = T * sr | 0; i < m; i++) {
      const t = i / sr, g = Math.sin(PI / 2 * cl(t / .018)) ** 2 * Math.sin(PI / 2 * cl((T - t) / .05)) ** 2, w = Math.sin(q); q += TAU * (24 + 8 * cl(t / .12)) / sr;
      p += TAU * f * (.955 + .045 * cl(t / .03) - .03 * cl((t - T + .06) / .06) + .008 * w) / sr; const o = (at * sr | 0) + i; if (o < n) d[o] += g * (.76 + .24 * w) * (Math.sin(p) + .07 * Math.sin(2 * p));
    }
  }
  place(D, d, sr, 0, 0); whole(hall(D, sr, .9, .13, 3400)); return whole(press(D, sr, 300, 9000, .3));
}
export function bird(sr) {
  const d = blank(sr, 1), f = rr(3780, 4820), style = R() * 3 | 0;
  let t = 0;
  for (let i = 0, n = 2 + (R() * 4 | 0); i < n; i++) {
    const T = rr(.041, .109);
    pipe(d, sr, t, T, f * rr(.93, 1.13), rr(.43, 1), (style + i) % 3); t += T + (i === n - 1 ? .008 : rr(.037, .092));
  }
  return finish(d.slice(0, Math.ceil(t * sr)), sr, 1300, rr(4100, 6900), .025);
}
// 唇口和风笛都以一连串气压脉冲激发空气柱。用递推叠加各阶分音，压力不足时高次分音先收掉
function airPulse(p, pressure, weights) {
  const c = 2 * Math.cos(p);
  let x = Math.sin(p), y = 0, g = 1, z = 0;
  for (const weight of weights) {
    z += weight * g * x;
    const u = c * x - y; y = x; x = u; g *= pressure;
  }
  return z;
}
// 军号。喇叭口在 1 到 1.5 千赫附近最响，唇振先从下方找准音，呼气的力量推着亮度走
export function horn(sr) {
  const d = blank(sr, .99);
  for (const [at, f, T] of [[0, 392, .16], [.18, 392, .1], [.3, 523, .16], [.48, 659, .5]]) {
    rub(d, sr, at, .05, 436, 2200, .5, .071);
    const n = T * sr | 0, o = at * sr | 0, slide = rr(.024, .036);
    const weights = [.51, 1.14, 1.27, 1.23, .85, .72, .58, .47, .31, .24].map((a, j) =>
      a * (1 + .61 * Math.exp(-1 * (((j + 1) * f - 1290) / 386) ** 2)));
    let p = 0, z = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, u = i / n;
      z += (N() - z) * .026;
      const breath = .82 + .14 * Math.sin(PI * u) + .082 * Math.sin(36 * t) + .29 * z;
      const g = cl(Math.min(t / .026, (T - t) / Math.min(T * .3, .096))) * breath;
      p += TAU * f * (1 - .108 * (1 - cl(t / slide)) ** 1.4 + .0051 * Math.sin(t * 32) + z * .019) / sr;
      d[o + i] += g * (airPulse(p, .61 + .386 * cl(g), weights));
    }
  }
  return finish(d, sr, 196, 7420, .02);
}
// 隔着胸腔的一重一轻，瓣膜拍合后胸壁松回来
export function heart(sr) {
  const d = blank(sr, .432);
  for (const [t, v] of [[0, 1], [.19, .64]]) {
    rub(d, sr, t, .211, 31, 128, 8 * v, .071); rub(d, sr, t + .014, .09, 69, 271, 2 * v);
    for (let i = 0; i < .163 * sr; i++) d[(t * sr | 0) + i] += v * push(i / sr, .008) * cl(i / (.006 * sr));
  }
  return finish(d, sr, 33, 490);
}

// 诱饵的破喇叭。弦各自走一点音，穿过窄频带和纸盆的失真，接触不良时断一下，断的时候是静的
export function radio(sr) { return whole(radioSteps(sr)); }
function* radioSteps(sr) {
  const d = blank(sr, 5.6);
  for (const [t, f] of [[.04, 146.83], [.38, 220], [.56, 349.23], [1.12, 293.66], [1.48, 261.63],
    [2.04, 220], [2.69, 196], [2.9, 233.08], [3.52, 174.61], [4, 220], [4.35, 277.18], [4.86, 146.83]]) {
    yield;
    pluck(d, sr, t, f * rr(.988, 1.012), rr(.54, .93), f < 210 ? 1 : 3, false, t + 1.13);
  }
  const mute = [rr(.73, 1.2), rr(3.1, 3.7)], k = pole(2800, sr), h = pole(400, sr);
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < d.length; i++) {
    if (!(i & 8191)) yield;
    const t = i / sr, g = cl((Math.min(Math.abs(t - mute[0]), Math.abs(t - mute[1])) - .048) * 62);
    a += (Math.tanh(2.2 * d[i]) * g - a) * k; b += (a - b) * h; c += (a - b - c) * h;
    d[i] = a - b - c;
  }
  cut(d, 388, sr);
  return finish(d, sr, 376, 2600, .035);
}
// 排气脉冲和气门。四冲程每两转每缸做功一次，螺旋桨另走一根减速轴
function* motor(d, sr, hz, blades, v, speed) {
  let cycle = 0;
  for (let t = rr(.001, .008); t < d.length / sr;) {
    if (!(cycle & 63)) yield;
    const r = speed(t), a = v * rr(.84, 1.12) * (++cycle % 4 ? 1 : 1.16);
    const T = (blades ? .0014 : .0041) * rr(.89, 1.12) / r;
    const o = t * sr | 0, n = Math.min(d.length - o, 7 * T * sr | 0);
    for (let i = 0; i < n; i++) d[o + i] += a * push(i / sr, T) * cl(i / (sr * T * .23));
    rub(d, sr, t, T * 6, 85, blades ? 910 : 815, a * 2.15, .041);
    if (!blades) metal(d, sr, t + .009, rr(810, 1340), .003, .123 * v, 3);
    t += rr(.989, 1.011) / (hz * r);
  }
  if (!blades) return;
  for (let t = 0; t < d.length / sr;) {
    if (!(cycle++ & 63)) yield;
    const r = speed(t), period = 1 / (blades * r);
    rub(d, sr, t, period, 57, 356, 3.8 * v, .117);
    mode(d, sr, t, 1.23 / period, period * .48, v * .61);
    t += period;
  }
}
// 推土机。慢慢的“突突突”：四个缸轮着来，每下只有低沉的几个音，履带隔一会儿闷闷磕一下。中高音全不要，不刺耳
export function engine(sr) { return whole(engineSteps(sr)); }
function* engineSteps(sr) {
  const T = 7.5, d = blank(sr, T), speed = t => 13 + 7 * cl(t / 1.5) - 2 * cl((t - 1.5) / .8) - 5 * cl((t - 5.7) / 1.7) + .3 * Math.sin(5 * t), cyl = [1, .82, .93, .74]; let j = 0;
  for (let t = .01; t < T - .1; t += rr(.985, 1.015) / speed(t)) {
    if (!(j & 31)) yield; const v = cyl[j++ & 3] * rr(.93, 1.05);
    for (const [f, tau, g] of [[74, .03, .5], [118, .024, .9], [176, .018, 1], [262, .013, .8], [395, .008, .5], [560, .005, .22]]) mode(d, sr, t, f * rr(.985, 1.015), tau, v * g);
  }
  for (let t = .5; t < T - .6; t += rr(.33, .4)) { mode(d, sr, t, rr(118, 131), .04, .5); mode(d, sr, t + .004, rr(252, 275), .02, .2); }
  const k = pole(900, sr); let a = 0, b = 0;
  for (let i = 0; i < d.length; i++) { const t = i / sr; a += (d[i] - a) * k; b += (a - b) * k; d[i] = b * cl(t / .7) * cl((T - t) / 1.3); }
  cut(d, 70, sr); return level(d, 1);
}
// 飞越或盘旋。掠过时径向速度换向，排气、桨叶和涡轮同受多普勒影响，远处空气吸收高音
export function plane(sr, id, orbit) { return whole(planeSteps(sr, id, orbit)); }
// 喷气的记压气机叫的高低，螺旋桨的记缸、桨叶一秒过几下，直升机只记桨叶
const JET = { a10: 1120, f4: 690 }, PROP = { ju87: [211, 79], po2: [72, 55], p47: [232, 90] }, ROTOR = { ah1: [10.8, 1], ah64: [19.3, .72] };
function* rotor(d, sr, [hz, v]) { // 桨叶一片片拍过来，低低的“嗒嗒嗒”，中间夹着被切碎的风
  let n = 0;
  for (let t = .004; t < d.length / sr; t += rr(.994, 1.006) / hz) {
    if (!(n++ & 31)) yield;
    const o = t * sr | 0, T = .0058 * rr(.93, 1.07), m = Math.min(d.length - o, 7 * T * sr | 0), a = v * rr(.9, 1.1);
    for (let i = 0; i < m; i++) d[o + i] += 1.5 * a * push(i / sr, T) * cl(i / (sr * T * .3));
    rub(d, sr, t, .58 / hz, 70, 780, 3.1 * a, .16);
  }
}
function* planeSteps(sr, id, orbit) {
  const T = orbit ? 14 : 3.4, d = blank(sr, T), jet = JET[id], heli = ROTOR[id];
  const radial = t => (t - T * .47) / .44;
  const speed = t => orbit ? 1 + .057 * Math.cos(1.2 * t) : 1 / (1 + .215 * radial(t) / Math.hypot(1, radial(t)));
  if (heli) yield* rotor(d, sr, heli);
  else if (id === 'ac47' || id === 'ac130') {
    const [hz, blades] = id === 'ac47' ? [224, 60] : [196, 68];
    yield* motor(d, sr, hz, blades, .67, speed); yield* motor(d, sr, hz + 2, blades * 1.009, .67, speed);
  } else if (!jet) { const [hz, blades] = PROP[id] || [181, 71]; yield* motor(d, sr, hz, blades, 1, speed); }
  // 波-2 快到跟前把发动机收到怠速，滑过来，只剩风吹着张线
  if (id === 'po2') for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] *= .1 + .9 * Math.max(cl((.92 - t) / .34), cl((t - 2.25) / .5)); }
  let a = 0, b = 0, c = 0, h = 0, p = 0;
  for (let i = 0; i < d.length; i++) {
    if (!(i & 4095)) yield;
    const t = i / sr, near = heli ? .9 + .08 * Math.sin(.9 * t) : orbit ? .71 + .24 * Math.sin(1.2 * t) : 1 / Math.hypot(1, radial(t) * .65);
    const k = pole(320 + (jet ? 3600 : 1960) * near * near, sr);
    a += (N() - a) * k; b += (a - b) * .083; h += (N() - h) * .006;
    let x = d[i] + b * 1.75 + a * .42;
    if (heli) { p += TAU * 205 / sr; x = d[i] + b * .9 + a * .1 + .05 * Math.sin(p) * (1 + h); }
    if (jet) {
      p += TAU * jet * speed(t) * (1 + h * .097) / sr;
      x = (id === 'f4' ? 1.7 * a + 5.2 * b : 1.35 * a + 3.7 * b) + (id === 'f4' ? .045 : .155 + h * .46) * (Math.sin(p) + .46 * Math.sin(p * 2.012));
    }
    c += (x - c) * k;
    d[i] = c * near * cl(t / (orbit ? 1.95 : .94));
  }
  return finish(d, sr, jet ? 75 : heli ? 84 : 126, jet ? 4700 : 3600, orbit ? .12 : .29);
}
// 斯图卡的啸叫：起落架上两个小风车，叶片把风切成一股一股，从木头腔里喊出来。总长 6.42 秒，第 4 秒掠过头顶（support.js 照这个提前叫）。
// 12-30 换过三回：她嫌“太电子音了”，是因为音一秒多冲上去就滑下来、又几乎只剩底音。真的是慢慢爬、平着叫、掠过才往下掉，最响的是第三到第五层（1200～2200 赫兹）
const sirenSteps = (() => {
  const pi = Math.PI, clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => (x = clamp(x), x*x*(3 - 2*x));
  function random(seed) {
    return () => {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      return (seed >>> 0) / 2147483648 - 1;
    };
  }
  // 风车转速（每秒过几片叶子），还没算多普勒
  const rpm = [[0,294,34],[1,329,35],[2,365,39],[2.67,393,42],
    [2.84,400,4],[3.25,402.4,10],[3.55,407.3,26],[3.8,422,105],
    [3.9,435.5,159],[4,452,150],[4.1,464,42],
    [4.28,439,-229],[4.5,393,-82],[4.76,367,-90],[5.3,332,-36],[6.7,294,-20]];
  function shaft(t) {
    let k = 1;
    while (rpm[k][0] < t) k++;
    const a = rpm[k-1], b = rpm[k], h = b[0]-a[0], u = (t-a[0])/h;
    return a[1] + ease(u)*(b[1]-a[1]) + h*u*(1-u)*((1-u)*a[2]-u*b[2]);
  }
  function doppler(t) {
    const x = t - 4;
    return 1 / (1 + .12*x/Math.sqrt(.0841+x*x));
  }
  // 慢慢变的阵风：几个随机数之间平滑过渡
  function wind(rand, step, seconds) {
    const v = Array.from({length: Math.ceil(seconds/step)+3}, rand);
    return t => {
      const u = Math.max(0,t/step), j = u|0;
      return v[j]+(v[j+1]-v[j])*ease(u-j);
    };
  }
  // 一下排气的压力波
  function front(d, x, radius, force) {
    const end = Math.min(d.length, x+radius);
    for (let i=Math.max(0,Math.ceil(x-radius)); i<end; i++) {
      const u=(i-x)/radius, y=1-u*u;
      d[i] += force*y*y;
    }
  }
  // 一只风笛。叶片扫过出气口，一股一股放气；每股带着上一股剩下的涡，撞进一长一短两根岔管再弹回来，影响下一股。每片叶子不一样匀，两只的转速各飘各的
  function* rotor(sr,n,rate,R,leg) {
    const d=new Float32Array(n), drift=wind(R,.151,n/sr);
    const neck=new Float64Array(leg?13:14), branch=new Float64Array(leg?23:21);
    const pockets=new Float64Array(22), vanes=Array.from({length:8},()=>1+.066*R());
    let a=0,b=0, i=0, wake=0, p=0, q=0, flow=0, last=0;
    for(let edge=0,j=0; i<n; j++) {
      if (!(j&3)) yield;
      const t=edge/sr;
      const gust=drift(t), pass=ease(1-Math.abs(t-4)/.55);
      const period=sr*(1+.00075*R())/(rate(t)*(1+(leg ? .0046+.0032*gust : .00125*gust)));
      wake=.54*wake+.46*R();
      const pinch=.205+.0014*R()+.002*wake+.0006*(Math.random()-.5);
      const load=vanes[j&7]*(1+.028*R()+.034*wake+.024*(Math.random()-.5));
      const width=sr*.000115*(1+.012*R()+.025*wake+.33*ease((t-4.13)/1.63));
      pockets[0]=pockets[20]; pockets[1]=pockets[21];
      if(pass>0) for(let k=2;k<=21;k++)
        pockets[k]=.21*pockets[k]+.79*(R()+.076*(Math.random()-.5));
      const tear=(.7+.26*load)*.105*pass;
      for(;i<edge+period&&i<n;i++) {
        const u=(i-edge)/period, z=(u-pinch)*period/width;
        const open=Math.max(0,1-z*z*(z<0?.68:1.58));
        const pos=u*20,k=pos|0, y=pos-k;
        const roll=.5*((1-y)**2*pockets[k]+(1+2*y-2*y*y)*pockets[k+1]+y*y*pockets[k+2]);
        const valve=open*open*load;
        const drive=valve+tear*roll*(1-.46*open);
        p+=.76*(neck[a]-p); q+=.64*(branch[b]-q);
        const head=drive-.28*p+.17*q;
        flow+=.90*(head/(1+.25*Math.abs(head))-flow);
        const mouth=flow+.12*(flow-last)+.08*q;
        neck[a]=-.79*mouth+.16*q; branch[b]=.65*mouth+.22*p;
        d[i]=mouth; last=flow;
        if(++a===neck.length) a=0;
        if(++b===branch.length) b=0;
      }
      edge+=period;
    }
    return d;
  }
  // 木头腔的几处共鸣，位置不跟着音高动
  function* section(d, sr, f, q, gain) {
    const w=2*pi*f/sr, c=Math.cos(w), s=Math.sin(w)/(2*q);
    const A=typeof gain==='number' ? 10**(gain/40) : 1, a=1/(1+s/A);
    const p=gain==='low' ? (1-c)/2 : gain==='high' ? (1+c)/2 : 1+s*A;
    const r=gain==='low' ? 2*p : gain==='high' ? -2*p : -2*c;
    const z=typeof gain==='number' ? 1-s*A : p;
    const b0=p*a, b1=r*a, b2=z*a, a1=2*c*a, a2=(s/A-1)*a;
    let u=0,v=0;
    for (let i=0; i<d.length; i++) {
      if (!(i&2047)) yield;
      const x=d[i], y=b0*x+u;
      u=b1*x+a1*y+v; v=b2*x+a2*y; d[i]=y;
    }
  }
  function* wood(d,sr) {
    const modes = [
      [350,.541,'high'],[350,1.307,'high'],[876,1.7,1.4],
      [1530,1.76,5.7],[1980,2.65,2.3],[3340,1.5,-.65],
      [4200,.5176,'low'],[4200,.7071,'low'],[4200,1.9319,'low']
    ];
    for(const [f,q,g] of modes) yield* section(d,sr,f,q,g);
  }
  // 发动机：排气和螺旋桨，每一下力道不一样
  function* engine(sr,n,R) {
    const d=new Float32Array(n), throttle=wind(R,.126,n/sr);
    for (let bank=0; bank<2; bank++) {
      for (let t=.002,j=0;t<n/sr;j++) {
        if (!(j&7)) yield;
        const rpm=.81+.28*ease(t/4.1)-.29*ease((t-4.05)/1.25)+.024*throttle(t);
        const rate=(bank?174:84)*rpm*doppler(t);
        const power=(1+.26*R()+.11*(Math.random()-.5))*(j%3===0?1.13:.96);
        const w=sr*(bank ? .00218 : .00476)*(1+.11*R())/rpm;
        front(d,t*sr,w,power*(bank?1.74:1.26));
        front(d,t*sr+w*.94,w*.89,-.62*power);
        t+=(1+.053*R())/rate;
      }
    }
    yield* section(d,sr,62,.73,'high');
    yield* section(d,sr,228,.61,'low');
    yield* section(d,sr,239,.69,'low');
    return d;
  }
  // 反射波取样，两点之间插一下
  function tap(d,j) {
    if (j<0) return 0;
    const i=j|0;
    return d[i]+(d[i+1]-d[i])*(j-i);
  }
  // 直达声加地面、机翼两路反射，路程差跟着飞机位置变，扫出一道道缺口
  function* field(a,b,m,sr,n,spread) {
    const mid=new Float32Array(n), side=new Float32Array(n);
    const ear=3.4+2.7*(Math.random()-.5), scatter=11+9*(Math.random()-.5);
    for (let i=0;i<n;i++) {
      if (!(i&511)) yield;
      const t=i/sr, x=(t-4)*41.16, h=11.94;
      const dist=Math.sqrt(x*x+h*h), u=x/dist;
      const earth=(Math.sqrt(x*x+(h+3.14)**2)-dist)*sr/343;
      const wing=(1.81+1.32*u+.77*h/dist)*sr/343;
      const direct=a[i]+.369*b[i];
      const floor=tap(a,i-earth)+.4*tap(b,i-earth-3.7);
      const body=tap(a,i-wing)+.28*tap(b,i-wing-5.3);
      mid[i]=direct+.20*floor-.174*body+.088*m[i];
      side[i]=spread*(.26*tap(b,i-ear)+.27*floor-.28*body+.17*tap(a,i-1.43*earth-scatter));
    }
    return [mid,side];
  }
  // 反射声别把方向拉偏
  function* bearing(mid,side,sr) {
    const w=1-Math.exp(-1/(.021*sr));
    const cross=new Float32Array(mid.length), energy=new Float32Array(mid.length);
    let xy=0, xx=0;
    for(let i=0;i<mid.length;i++) {
      if (!(i&1023)) yield;
      xy+=w*(mid[i]*side[i]-xy); xx+=w*(mid[i]*mid[i]-xx);
      cross[i]=xy; energy[i]=xx;
    }
    for(let i=mid.length-1;i>=0;i--) {
      if (!(i&1023)) yield;
      xy+=w*(cross[i]-xy); xx+=w*(energy[i]-xx);
      side[i]-=mid[i]*xy/(.0001+xx);
    }
  }
  // 由远到近再飞远的响度，第 4 秒最近
  function* project(mid,side,sr,n) {
    const out=new Float32Array(2*n), power=new Float32Array(n);
    const k=1-Math.exp(-1/(sr*.0041));
    let p=0, peak=0;
    for (let i=0;i<n;i++) {
      if (!(i&1023)) yield;
      p+=k*(mid[i]*mid[i]-p); power[i]=p;
    }
    for (let i=n-1;i>=0;i--) {
      if (!(i&1023)) yield;
      p+=k*(power[i]-p); power[i]=p;
    }
    for (let i=0;i<n;i++) {
      if (!(i&511)) yield;
      const t=i/sr, x=t-4, u=x/Math.sqrt(.0841+x*x);
      const approach=1/(1+.53*Math.max(0,3.21-t)**2);
      const close=.865+.098*ease((t-2.87)/1.16)+.17*Math.exp(-x*x/.0022);
      const recede=1/(1+3.9*Math.max(0,x)**1.54);
      const air=approach*close*recede*ease(i/(.009*sr))*ease((n-1-i)/(.87*sr));
      const g=air/Math.sqrt(.00016+power[i]);
      const y=g*mid[i], w=g*side[i]+.205*u*y;
      out[i]=y-w; out[i+n]=y+w;
      peak=Math.max(peak,Math.abs(out[i]),Math.abs(out[i+n]));
    }
    for (let i=0;i<out.length;i++) {
      if (!(i&2047)) yield;
      out[i]/=peak;
    }
    return out;
  }
  function* sirenSteps(sr) {
    const n=Math.round(sr*6.42), R=random(9781);
    const gust=wind(R,.147,n/sr), v=wind(R,.084,n/sr);
    const rate=t=>shaft(t)*doppler(t)*(1+(.002+.0055*ease((t-2.64)/.22))*gust(t)+.0015*v(t));
    const a=yield* rotor(sr,n,rate,R,0), b=yield* rotor(sr,n,rate,R,1);
    yield* wood(a,sr); yield* wood(b,sr);
    const m=yield* engine(sr,n,R);
    const [mid,side]=yield* field(a,b,m,sr,n,.93+.068*(2*Math.random()-1));
    yield* bearing(mid,side,sr);
    return yield* project(mid,side,sr,n);
  }
  return sirenSteps;
})();
export function siren(sr) { return whole(sirenSteps(sr)); }
// 水。水声其实是成千上万个小气泡：越小的越尖越短、越大的越低越长，每个响的时候音往上翘一点。底下垫一层很轻的水流
export const waterLoop = .45;
export function water(sr) { return whole(waterSteps(sr)); }
function* waterSteps(sr) {
  const T = 4, overlap = .16, d = blank(sr, T), n = T * sr, sweep = t => .8 + .2 * Math.sin(TAU * 4 * (t - waterLoop) / (T - waterLoop));
  for (let q = 0; q < 7600; q++) {
    if (!(q & 127)) yield;
    const t = R() * T, r = .00072 * 10.5 ** (R() ** 1.55), f = 3 / r, dc = .13 / r + .0072 * r ** -1.5, up = .12 * dc * R(), v = (.15 + R() ** 3) * (r / .003) ** .3 * sweep(t), o = t * sr | 0, m = Math.min(n - o, 6 / dc * sr | 0);
    let p = 0, g = v; const e = Math.exp(-dc / sr), rise = Math.max(1, .0007 * sr);
    for (let i = 0; i < m; i++) { p += TAU * f * (1 + up * i / sr) / sr; d[o + i] += Math.sin(p) * g * Math.min(1, i / rise); g *= e; }
  }
  { let a = 0, b = 0, c = 0; const k = pole(3600, sr), h = pole(480, sr); for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; a += (N() - a) * k; b += (a - b) * k; c += (b - c) * h; d[i] = (d[i] + .55 * (b - c) * sweep(i / sr)) * cl(i / sr / .22); } }
  // 循环的接口做等功率交叠，扫水的快慢在接点两边正好一样，让末样本和再入点同时过零
  finish(d, sr, 170, 6000, 0);
  const join = Math.round(waterLoop * sr), m = Math.round(overlap * sr);
  for (let i = 0; i < m; i++) { const u = i / m; d[n - m + i] = d[n - m + i] * Math.cos(u * PI / 2) + d[join - m + i] * Math.sin(u * PI / 2); }
  for (let i = 0; i < 7; i++) { d[n - 1 - i] *= i / 7; d[join + i] *= i / 7; d[join - i - 1] *= i / 7; }
  return level(d, 1);
}
// 点燃前一吸，火头扑出来，低压里几下劈啪
export function whoosh(sr) {
  const d = blank(sr, .867);
  // 倒放这一小股气流，让气先聚到一起，再爆开
  const breath = blank(sr, .16);
  rub(breath, sr, 0, .16, 280, 1440, 1.15, .16);
  d.set(breath.reverse()); rub(d, sr, .118, .725, 94, 326, 5.3, .127);
  rub(d, sr, .155, .665, 223, 1070, 2.97, .12); rain(d, sr, .203, .744, 51, .164, 419, 1950);
  return finish(d, sr, 114, 3950, .21);
}
// 浪头、炉火和泄压都有一阵阵的起伏。两层涡流只在这一股气或水经过时响，高处的细流先退。
function* surge(d, sr, at, T, lo, hi, v, rise, flutter = 7) {
  const start = at * sr | 0, n = Math.min(T * sr | 0, d.length - start), h = pole(lo, sr), k = pole(hi, sr);
  const step = Math.ceil(sr / flutter);
  let a = 0, b = 0, c = 0, u = 1, w = 1;
  for (let i = 0; i < n; i++) {
    if (!(i & 8191)) yield;
    if (i % step === 0) { u = w; w = rr(.52, 1.44); }
    const t = i / n, e = t < rise ? t / rise : (1 - t) / (1 - rise);
    const f = k * (.65 + .35 * e);
    a += (N() - a) * f; b += (a - b) * f; c += (b - c) * h;
    d[start + i] += (b - c) * v * e * (2 - e) * (u + (w - u) * (i % step) / step);
  }
}
// 水打碎时成团卷进空气。大泡的空腔留得久，小泡随压力升高很快破掉。
function* foam(d, sr, at, T, count, low, high, v) {
  for (let j = 0; j < count; j++) {
    if (!(j & 127)) yield;
    const u = (R() + R()) * .5, o = (at + T * u) * sr | 0, f = low * (high / low) ** R();
    const tau = rr(3.5, 8) / (f + 90), decay = Math.exp(-1 / (sr * tau)), b = rr(.025, .108) / (sr * tau);
    let p = 0, g = v * (.15 + R() ** 3) * (1 - u * .6) * Math.sqrt(f / low);
    for (let i = 0, n = Math.min(d.length - o, sr * tau * 5 | 0); i < n; i++) {
      p += TAU * f / sr * (1 + b * i); d[o + i] += g * Math.sin(p) * cl(i / (sr * .0012)); g *= decay;
    }
  }
}
// 踏面越过钢梁接缝，轮缘随后碰一下。梁和链环振动的时间差很多。
function wheel(d, sr, t, v) {
  impact(d, sr, t, .0014, 1.6 * v);
  rub(d, sr, t, .082, 140, 1180, 2.2 * v, .016);
  modes(d, sr, t, rr(172, 187), v, [[1, .057, .3], [1.71, .042, .42], [3.91, .032, .22], [6.4, .014, .13]]);
  metal(d, sr, t + rr(.009, .019), rr(630, 750), .024, .16 * v, 3);
}
export function crane(sr) { return whole(craneSteps(sr)); }
function* craneSteps(sr) {
  const d = blank(sr, 1.6);
  let p = 0;
  for (let i = 0; i < d.length; i++) {
    if (!(i & 4095)) yield;
    const t = i / sr, speed = (1 - Math.exp(-t * 7)) * cl((1.28 - t) / .43);
    p += TAU * (39 + 37 * speed + .24 * Math.sin(35 * t)) / sr;
    d[i] = speed * (.087 * Math.sin(2 * p) + .064 * Math.sin(4 * p) + .048 * Math.sin(7 * p + .6 * Math.sin(p)));
  }
  wheel(d, sr, .026, .41);
  for (let t = .11; t < 1.15; t += rr(.018, .034)) {
    rub(d, sr, t, .17, 100, rr(410, 880), rr(.34, .89), .24);
  }
  for (const t of [.32, .45, .76, .878, 1.19]) wheel(d, sr, t, rr(.26, .48));
  for (const t of [.07, .57, 1.08, 1.34]) for (let j = 0; j < 4; j++)
    metal(d, sr, t + j * rr(.013, .032), rr(880, 1610), rr(.026, .081), rr(.029, .094), 4);
  return finish(d, sr, 57, 3280, .16);
}
function* meltSteps(sr) {
  const d = blank(sr, 3.2);
  // 钢水分股砸下，先拍实再铺开。后半截只剩滚沸和飞溅的渣粒。
  for (const t of [.008, .067, .16, .274, .46]) {
    const g = 1 - .98 * t;
    impact(d, sr, t, .004, g * 1.3);
    rub(d, sr, t, .59, 49, 306, g * 6.4, .029);
    rub(d, sr, t + .014, .32, 171, 910, g * 2.18, .057);
  }
  yield* foam(d, sr, 0, .56, 260, 155, 880, .14);
  yield* surge(d, sr, .07, 2.29, 65, 326, 3.28, .19, 5);
  yield* surge(d, sr, .18, 2.36, 218, 940, 1.36, .24, 13);
  yield* surge(d, sr, .32, 2.55, 790, 2990, .42, .26, 3);
  for (let t = .39; t < 2.91; t += rr(.07, .21)) {
    const g = rr(.17, .46) * (1 - t / 4);
    rub(d, sr, t, .24, 900, 3300, g, .06);
    for (let j = 0; j < 4; j++) {
      const a = t + rr(0, .065);
      impact(d, sr, a, rr(.00014, .00051), g * 2);
      rub(d, sr, a, rr(.009, .041), 430, rr(1350, 2900), g * 1.9, .04);
    }
  }
  for (const t of [2.39, 2.67, 2.73, 2.98]) {
    const a = t + rr(-.046, .047);
    impact(d, sr, a, .00047, .63); rub(d, sr, a, .061, 330, 2130, .65, .012);
    mode(d, sr, a, rr(650, 1240), .005, .18);
  }
  return finish(d, sr, 54, 3620, .06);
}
export function melt(sr) { return whole(meltSteps(sr)); }
function* coldSteps(sr) {
  const d = blank(sr, 2.5);
  wheel(d, sr, .04, .37);
  yield* surge(d, sr, 0, 1.83, 88, 470, 1.8, .071, 2);
  yield* surge(d, sr, .045, 1.94, 470, 2290, .82, .092, 3);
  for (const t of [.74, 1.41, 1.53, 2.08]) {
    const g = rr(.34, .59);
    rub(d, sr, t, .047, 180, 2350, g * 1.65, .022);
    modes(d, sr, t, rr(278, 410), g, [[1, .081, .41], [1.48, .049, .31], [2.72, .032, .44], [4.15, .016, .21]]);
    metal(d, sr, t + .018, rr(610, 950), .028, g * .29);
  }
  return finish(d, sr, 75, 3100);
}
export function cold(sr) { return whole(coldSteps(sr)); }

// 排汽哨的几根哨管先后吃足压力，船笛的两片簧更沉、迟一点才振起来。
function* signal(d, sr, boat) {
  const pipes = boat ? [[96.6, 1], [128.1, .77]] : [[312, 1], [371.4, .73], [461, .56], [537.6, .32]];
  const weights = boat ? [.7, .84, 1, .67, .47, .36, .22, .15, .08] : [1, .47, .31, .14, .085, .027];
  for (const [f, v] of pipes) {
    const at = rr(.085, .18), T = (boat ? 2.27 : 1.82) + rr(-.08, .09), h = rr(13, 21);
    let p = R() * TAU, flutter = 0;
    for (let i = 0; i < T * sr; i++) {
      if (!(i & 4095)) yield;
      const t = i / sr, e = cl(Math.min(t / (boat ? .21 : .14), (T - t) / .32));
      flutter += (N() - flutter) * .008;
      const pressure = e * (.92 + .041 * Math.sin(h * t) + .36 * flutter);
      p += TAU * f / sr * (1 - (boat ? .021 : .054) * (1 - pressure) ** 2 + .0019 * Math.sin(t * 25) + .017 * flutter);
      d[(at * sr | 0) + i] += pressure * v * airPulse(p, pressure, weights);
    }
  }
}
// 压缩冲程靠起动机拖，着火以后气缸才轮流发力。车队各车换挡错开，船上转速低而匀。
function* diesel(d, sr, start, boat, v) {
  const f = boat ? 84 : rr(105, 126);
  let j = 0;
  for (let t = start; t < 3.96;) {
    if (!(j & 31)) yield;
    const u = t - start, crank = !boat && u < .41, speed = boat ? 12 + 6 * cl(u / 2.8) :
      crank ? 6.6 + 5 * u : 21 + 25 * cl((u - .51) / 1.12) - 15 * cl((u - 1.7) / .15) + 16 * cl((u - 1.86) / 1.1);
    const g = v * rr(.86, 1.1) * (++j % 4 ? 1 : 1.25) * (crank ? .55 : 1);
    impact(d, sr, t, .0023, .58 * g);
    modes(d, sr, t, f * rr(.97, 1.03), g, [[1, .021, .41], [1.52, .017, .5], [2.65, .013, .76], [3.61, .01, .44], [5.16, .006, .17]]);
    rub(d, sr, t + .004, .036, 160, crank ? 1760 : 780, g * (crank ? 2.2 : 1.12), .06);
    t += rr(.98, 1.02) / speed;
  }
}
function* departSteps(sr, kind) {
  const d = blank(sr, 4);
  if (kind === 'mill') {
    yield* signal(d, sr, false);
    yield* surge(d, sr, 0, 2.1, 620, 3020, 1.42, .094, 4);
    yield* surge(d, sr, .74, 3.24, 91, 620, 2.51, .68);
    for (let t = .52; t < 3.98; t += .77 / (1 + t * .89)) {
      const gap = .186 / (1 + t * .58);
      wheel(d, sr, t, .87); wheel(d, sr, t + gap, .63);
      rub(d, sr, t + .01, gap * 4, 243, 1680, 2.6, .17);
    }
  } else if (kind === 'port') {
    yield* signal(d, sr, true);
    yield* diesel(d, sr, .02, true, .99);
    yield* surge(d, sr, .37, 3.62, 110, 630, 2.4, .68, 3);
    for (const t of [.28, 1.34, 2.39, 2.92]) yield* foam(d, sr, t, 1.14, 660, 244, 1730, .096);
  } else {
    for (const t of [.023, .48, 1.02]) {
      wheel(d, sr, t, .46);
      yield* diesel(d, sr, t + .061, false, .71 - .24 * t);
      yield* surge(d, sr, t + .75, 2.45, 85, 530, 1.8, .46);
      for (let j = 0; j < 15; j++) {
        const a = t + .81 + rr(0, 2.1);
        rain(d, sr, a, a + .13, 32, .43, 450, 2100);
        wood(d, sr, a, rr(420, 820), rr(.09, .27));
      }
    }
  }
  return finish(d, sr, 54, 3650, .22);
}
export function depart(sr, kind) { return whole(departSteps(sr, kind)); }

// 从水面探出头时先破水，再听到几只不同的嗓子。深弹先有压缩和气腔回弹，水柱晚半拍落下。
function* surfaceSteps(sr) {
  const d = blank(sr, .9);
  yield* surge(d, sr, 0, .46, 132, 926, 2.6, .13, 12);
  yield* foam(d, sr, 0, .32, 342, 235, 2010, .123);
  yield* foam(d, sr, .07, .74, 267, 410, 2780, .076);
  for (let j = 0; j < 3; j++) {
    const q = yield* groanSteps(sr, rr(.31, .46)), o = (.115 + j * .137 + rr(0, .043)) * sr | 0;
    for (let i = 0; i < q.length; i++) d[o + i] += q[i] * (.42 - .077 * j);
  }
  return finish(d, sr, 103, 3100);
}
export function surface(sr) { return whole(surfaceSteps(sr)); }
function* depthSteps(sr) {
  const d = blank(sr, 1.4);
  for (const [t, g] of [[.001, 1], [.098, .54], [.174, .23]]) {
    impact(d, sr, t, .0048, g * 3.3);
    rub(d, sr, t, .54, 36, 243, g * 7.4, .013);
    rub(d, sr, t, .31, 143, 610, g * 3.8, .012);
  }
  yield* surge(d, sr, .14, .72, 80, 426, 2.2, .19);
  yield* surge(d, sr, .37, .99, 172, 1100, 1.21, .29, 13);
  yield* foam(d, sr, .3, .65, 620, 225, 1220, .104);
  yield* foam(d, sr, .52, .87, 812, 475, 2210, .079);
  return finish(d, sr, 43, 2390, .17);
}
export function depth(sr) { return whole(depthSteps(sr)); }

// 手摇警报器一圈里有两处发力，松手后转子靠惯性慢下来。两排气孔共轴，号筒在中频共鸣。
export function floodgate(sr) { return whole(floodgateSteps(sr)); }
function* floodgateSteps(sr) {
  const d = blank(sr, 1.5), weights = [.42, .77, 1, .77, .39, .24, .1, .054];
  let p = 0, wobble = 0;
  for (let i = 0; i < d.length; i++) {
    if (!(i & 2047)) yield;
    const t = i / sr, speed = (1 - Math.exp(-4.3 * t)) * Math.exp(-1.52 * Math.max(0, t - .846));
    wobble += (N() - wobble) * .009;
    const load = speed * (1 + .011 * Math.sin(23 * t) + .018 * Math.sin(11 * t + .8) + .052 * wobble);
    p += TAU * (74 + 288 * load) / sr;
    const g = load * cl((1.5 - t) / .37) * (1 + .071 * Math.sin(p / 6) + .36 * wobble);
    d[i] = g * (airPulse(p, .71 + .27 * load, weights) + .52 * airPulse(p * 5 / 6, .66 + .29 * load, weights));
  }
  return finish(d, sr, 127, 2820, .12);
}
function* floodSteps(sr) {
  const d = blank(sr, 6);
  yield* surge(d, sr, 0, 6, 45, 211, 3.72, .34, 2.1);
  yield* surge(d, sr, .16, 5.23, 154, 607, 2.5, .35, 4);
  yield* surge(d, sr, .54, 4.12, 467, 1640, .92, .39, 9);
  for (const t of [.05, .83, 1.32, 1.86, 2.47, 3.4]) {
    yield* foam(d, sr, t, 1.68, 870, 238, 1520, .073);
    yield* surge(d, sr, t, 1.6, 86, 415, 2.3, .25);
  }
  for (let t = .8; t < 4.87; t += rr(.19, .48)) {
    const g = rr(.54, .96) * cl((5.1 - t) / 2);
    wood(d, sr, t, rr(180, 396), g * 1.36);
    wood(d, sr, t + rr(.036, .134), rr(350, 680), g * .61);
    rain(d, sr, t, t + .19, 34, .39 * g, 340, 1650);
  }
  return finish(d, sr, 48, 2950, .2);
}
export function flood(sr) { return whole(floodSteps(sr)); }
export function zap(sr) {
  const d = blank(sr, .18);
  // 电弧击穿后会熄灭、重燃；分叉的几下短促，电网本身只颤一下。
  for (let t = .001; t < .121; t += rr(.007, .033)) {
    const v = rr(.76, 1.24) * Math.exp(-t * 19);
    impact(d, sr, t, rr(.0001, .00033), 1.8 * v);
    rub(d, sr, t, rr(.009, .027), 670, rr(2300, 4600), 1.96 * v, .017);
    rub(d, sr, t + .001, .058, 173, 923, 1.29 * v, .044);
  }
  mode(d, sr, .004, rr(262, 345), .014, .16);
  return finish(d, sr, 146, 4300, .23);
}
export function railgun(sr) {
  const d = blank(sr, 1.2);
  // 弹头和弹尾两道激波扫过，再从墙垛、坡面反回来。尾部是空气湍流，没有炮膛的长鸣。
  for (const [t, g] of [[.001, 1], [.014, .62], [.044, .39], [.093, .26], [.163, .15]]) {
    const a = t * rr(.92, 1.08);
    impact(d, sr, a, .00054, 2.4 * g); impact(d, sr, a + .0019, .00041, -1.77 * g);
    rub(d, sr, a, .066, 500, 5130, 2.47 * g, .007);
    rub(d, sr, a, .239, 92, 949, 3.8 * g, .027);
  }
  rub(d, sr, .026, .68, 246, 2230, 1.83, .064);
  rub(d, sr, .038, 1.14, 81, 529, 2.61, .057);
  return finish(d, sr, 72, 5320, .27);
}

// 长放的声源留两秒重叠。炉膛慢慢换气，只留低处的闷响；浪分拍岸和回抽。坝上平时没有底声，一直流水听着就是噪音，开闸才有水声。
function* landscapeSteps(sr, kind) {
  const d = blank(sr, 18);
  if (kind === 'mill') {
    for (const t of [0, 3.61, 8.4, 12.8]) {
      yield* surge(d, sr, t, 7.3, 46, 150, 3.2, .47, .91);
    }
  } else if (kind === 'port') {
    for (const t of [0, 4.36, 9.43, 13.71]) {
      yield* surge(d, sr, t, 5.63, 83, 394, 2.56, .24, 2);
      yield* surge(d, sr, t + .63, 3.86, 355, 1520, .93, .28, 4);
      yield* foam(d, sr, t + .15, 3.74, 2300, 277, 1700, .078);
      yield* foam(d, sr, t + 1.62, 3.66, 1400, 487, 2430, .053);
    }
  }
  yield;
  const loop = seam(cut(d, 52, sr), sr * 2);
  let sum = 0, peak = 0;
  for (let i = 0; i < loop.length; i++) {
    if (!(i & 16383)) yield;
    sum += loop[i] ** 2; peak = Math.max(peak, Math.abs(loop[i]));
  }
  // 个别浪尖特别高，只整体退一点，不把水花削平。
  const g = Math.min(.98 / peak, .16 / Math.sqrt(sum / loop.length));
  for (let i = 0; i < loop.length; i++) loop[i] *= g;
  return loop;
}
export function landscape(sr, kind) { return whole(landscapeSteps(sr, kind)); }
// 电源铁芯与散热风机各有自己的转速，轻微拍频。整圈都是整数周期，接缝处振幅和速度都连续。
export function laser(sr) { return whole(laserSteps(sr)); }
function* laserSteps(sr) {
  const d = blank(sr, 5);
  for (let i = 0; i < d.length; i++) {
    if (!(i & 4095)) yield;
    const t = TAU * i / d.length, p = 500 * t + .23 * Math.sin(3 * t), q = 413 * t + .6 * Math.sin(2 * t);
    d[i] = (.63 * Math.sin(p) + .37 * Math.sin(2 * p) + .25 * Math.sin(3 * p) + .12 * Math.sin(5 * p)) *
      (1 + .056 * Math.sin(11 * t)) + .35 * Math.sin(q) + .28 * Math.sin(3 * q) + .13 * Math.sin(4 * q);
  }
  return even(d);
}

// 线程里一口算完，主线程逐段续算。滤波器、振动相位和随机取样顺序都保存在迭代器里
export function whole(it) {
  let part;
  do { part = it.next(); } while (!part.done);
  return part.value;
}
const pieces = {
  crane: craneSteps, melt: meltSteps, cold: coldSteps, depart: departSteps, surface: surfaceSteps, depth: depthSteps,
  floodgate: floodgateSteps, flood: floodSteps, landscape: landscapeSteps, laser: laserSteps,
  blast: blastSteps, groan: groanSteps, yard: yardSteps, herd: herdSteps, downpour: downpourSteps, gust: gustSteps, blaze: blazeSteps,
  done: (sr, kind) => kind === 'goal' ? goalSteps(sr) : kind === 'win' ? winSteps(sr) : doneOnce(sr, kind), bell: bellSteps, dawn: dawnSteps, lost: lostSteps, dusk: duskSteps, glare: glareSteps,
  radio: radioSteps, engine: engineSteps, plane: planeSteps, siren: sirenSteps, water: waterSteps
};
function* doneOnce(sr, kind) { return done(sr, kind); }
export function* steps(name, ...args) {
  if (pieces[name]) return yield* pieces[name](...args);
  return JOB[name](...args);
}
// 开机时那一批放到另一个线程算（audio.js），这里是它要的单子和它从哪儿读这个文件
export const JOB = { blast, flesh, dirt, groan, yard, blaze, downpour, gust, herd,
  crane, melt, cold, depart, surface, floodgate, flood, zap, laser, railgun, depth, landscape,
  click, lever, page, shut, buy, no, done, build, plant, lift, drop, dusk, dawn, lost,
  bird, gate, whistle, bell, horn, heart, radio, engine, water, plane, siren, glare, whoosh
}, HERE = import.meta.url;
