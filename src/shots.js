// 枪炮打出来什么样：弹道、枪口火、爆炸、火箭尾巴、照明弹、烧着的地。画面上的东西都在这儿，伤害在 fire.js
import { clamp, lerp, sstep, TAU } from './core.js';
import { SHX, SHY, LANES, GUN, SUP } from './sim.js';
const rr = (a, b) => a + (b - a) * Math.random(), sxy = (x, y, z) => [x + z * SHX, y + z * SHY];
const RED = [1, .60, .34], GRN = [.66, 1, .46], YEL = [1, .84, .5], EAST = new Set(['akm', 'pkm', 'kpv', 'svd', 'ptrd', 'zu23']), WEST = new Set(['m2', 'm249', 'gau19', 'm134', 'm82', 'cram', 'bofors', 'gdf', 'mk19']);
// 每种枪：弹道多粗、多长，枪口火多大、照多亮，弹道什么颜色，抛不抛壳
const STY = {}; export const style = id => STY[id] || (STY[id] = (() => { const G = GUN[id], k = G.k || 1, fast = G.rpm > 1100 ? .6 : 1, c = EAST.has(id) ? GRN : WEST.has(id) ? RED : YEL;
  switch (G.kind) { case 'rifle': return G.rpm < 100 ? [2.6, 170, .42, .7, YEL, 1] : [2.1, 120, .36, .45, c, .6]; case 'lmg': return [2.2, 130, .4 * (fast < 1 ? 1.1 : 1), .45 * fast, c, .5]; case 'snipe': return [3 + k, 440, .55 + .25 * k, 1.1, c, 1];
    case 'hmg': return id === 'mk19' ? [3.4, 30, .5, .5, YEL, .3] : [2.2 + .9 * k, 160, .4 + .14 * k, (.42 + .12 * k) * fast, c, .5]; case 'lob': return [1.6, 60, .5, .7, YEL, 0]; default: return [2.6 + 1.2 * k, 140, .5 + .26 * k, .72 * fast, c, .25]; } })());
export function makeShots({ part, flash, decal, cam, sim, snd, chutes }) {
  const smoke = (x, y, n, s, o = {}) => { for (let i = 0; i < n; i++) part({ k: 'sm', x: x + rr(-s, s) * .4, y: y + rr(-s, s) * .3, vx: rr(-20, 20), vy: rr(10, 46), life: rr(.6, 1.2), s: rr(.6, 1.1) * s, gr: s * 1.2, a: .3, f: i & 3, ...o }); };
  const shake = v => { cam.sh = Math.max(cam.sh, v); };
  // 子弹打到东西：肉上往背后喷一股血、闪一下；铁上迸火星；地上窜起一股土；鸟身上掉毛。p 是能打穿多深，口径越大动静越大。每次角度、大小、样子都随机
  // 一帧里太密就只画那一下，再密就不画了，不然尸潮里全糊住
  let bud = 0;
  // 打在土上窜多高看口径（12-26 她定的：“大口径扬尘一定更高, 小口径就稍微低一点, 不要太低, 还是要真实一点”）。口径平方乘弹壳长大致就是枪口动能，窜起来的高度大约跟动能的 0.4 次方走：
  // 5.56 到人腰，7.92 步枪弹一人高，12.7 将近两人高，20、23 毫米三人高
  const DK = {}, dustK = g => DK[g] ??= (([c, l]) => clamp((c * c * l / 3575) ** .4, .78, 3))((GUN[g] ? GUN[g].cal : g || '7.92×57').split('×').map(parseFloat));
  function impact(x, y, a, h, p, g) {
    if (h < 0 || bud > 26) return; bud++; const k = clamp((p / 1700) ** .38, .8, 2.3), full = bud < 12, dk = sim.beam(x, y) ? .25 : sim.lumT > 0 ? .5 : 1, c = Math.cos(a), q = Math.sin(a), f = (Math.random() * 4) | 0;
    if (h === 0) { const m = dustK(g), t = Math.sqrt(m), v = rr(.84, 1.18);
      part({ k: 'du', x, y: y - 1, dk, life: rr(.38, .5) * t, s: 39 * m ** .62 * rr(.85, 1.15), h: 74 * m * v, q: rr(.75, 1.2), fl: Math.random() < .5 ? -1 : 1, r: rr(-.24, .16), f });
      if (full) { for (let i = 0; i < 2 + (m > 1.5) + (m > 2.4); i++) part({ k: 'sm', x: x + rr(-3, 3) * m, y: y + (3 + 9 * i) * m, vx: rr(-16, 24), vy: rr(12, 34) * t, life: rr(.5, .95) * t, s: rr(9, 14) * t, gr: 24 * t, a: .32, f: (f + i) & 3, dirt: 1, lt: 1.5 }); for (let i = 0; i < 2 + 2 * m; i++) part({ k: 'cl', x, y: y + 2, vx: rr(-50, 60) * t, vy: rr(80, 210) * t, g: 800, life: rr(.3, .55) * t, s: rr(1.4, 2.8) * t, r: 0, vr: rr(-12, 12), fy: y - 3 }); } return; }
    if (h === 2 || h === 3) { part({ k: 'hs', x, y, life: rr(.1, .17), s: rr(32, 50) * k, r: rr(0, TAU), vr: rr(-3, 3), q: rr(.6, 1), f: (Math.random() * 4) | 0, d: 1, sl: 0, a: 0 }); for (let i = 0; i < (full ? 7 : 2); i++) { const b = Math.PI - a + rr(-1, 1), v = rr(90, 330); part({ k: 'em', x, y, vx: Math.cos(b) * v, vy: Math.abs(Math.sin(b)) * v + rr(0, 60), g: 620, life: rr(.14, .36), s: rr(1.1, 2.2) }); } if (h === 2) return; }
    if (h === 4) { for (let i = 0; i < 3; i++) part({ k: 'fe', x: x + rr(-4, 4), y: y + rr(-4, 4), vx: rr(-50, 60), vy: rr(-20, 60), g: 60, life: rr(.5, 1.1), s: rr(4, 7), r: rr(0, 6), vr: rr(-7, 7) }); }
    part({ k: 'hit', x, y, dk, a: a + rr(-.4, .4), life: rr(.16, .24) * Math.sqrt(k), s: rr(28, 42) * k ** .8, q: rr(.7, 1.2) * (Math.random() < .5 ? -1 : 1), f, z: k });
    if (full) for (let i = 0; i < 2 + k; i++) { const b = a + rr(-.6, .7), v = rr(90, 300) * Math.sqrt(k), w = i ? 1 : -.45; part({ k: 'bh', x: x + c * 3, y: y + q * 3, vx: Math.cos(b) * v * w, vy: Math.sin(b) * v * w + 50, g: 460, dg: 4, life: rr(.3, .6), s: rr(1.4, 2.8) * k, c: Math.random() }); }
  }
  const late = [];        // 子弹飞到了才炸开，跟弹道对得上
  function shot(e) {
    const s = sim.slots[e.i], G = GUN[e.g], a = Math.atan2(e.y1 - e.y0, e.x1 - e.x0), [w, len, mz, li, c, cs] = style(e.g), big = G.L.id === 'aa', fly = G.kind === 'snipe' ? .12 : big ? .1 : .08;
    if (G.kind === 'lob') for (let i = 0; i < 9; i++) { const b = a + rr(-.09, .09), d = Math.hypot(e.x1 - e.x0, e.y1 - e.y0) * rr(.85, 1.15); part({ k: 'tr', x: e.x0, y: e.y0, x1: e.x0 + Math.cos(b) * d, y1: e.y0 + Math.sin(b) * d, a: b, life: .07, w: w * rr(.8, 1.3), len: len * rr(.7, 1.3), c, b: rr(.6, 1) }); }
    else { // 写实一点（12-26 她说：“现实里子弹看不到, 除非是曳光弹”“写实一点, 但是让子弹变得可见”）：普通弹只有一道很淡的灰影，不发光。真的曳光弹才有颜色：机枪弹链里隔几发一发，防空炮密一些，装了曳光弹的发发都是
      const auto = G.rpm > 200 && G.line !== 'rifle', n = s.tn = (s.tn || 0) + 1, hot = e.m || auto && n % (big ? 2 : 4) === 0;
      part({ k: 'tr', x: e.x0, y: e.y0, x1: e.x1, y1: e.y1, a, life: fly, w: (hot ? w * rr(.85, 1.1) : Math.min(3, w) * rr(.7, 1)), len: len * (hot ? rr(.6, 1) : rr(.9, 1.5)), c: hot ? c : null, b: rr(.75, 1.1) });
      const k = G.kind === 'snipe' ? .2 : big || G.k >= 1.3 ? .08 : 0; if (k && Math.random() < (auto ? .4 : 1)) part({ k: 'vp', x: e.x0, y: e.y0, x1: e.x1, y1: e.y1, a, life: rr(.28, .5) * (G.kind === 'snipe' ? 1.6 : 1), w: rr(2, 3.4) * (G.k || 1), b: k, vx: rr(-3, 5), vy: rr(2, 8) }); }
    part({ k: 'mz', x: e.x0, y: e.y0, a, life: .045, f: (Math.random() * 3) | 0, s: mz * rr(.8, 1.2) }); if (li > .25 || Math.random() < .5) flash(e.x0 + 8 * s.dir, e.y0, 84 + 60 * mz, [1, .72, .36], li, .06);
    if (cs && Math.random() < cs) part({ k: 'cs', x: e.x0 - (big ? 46 : 24) * Math.cos(a), y: e.y0 - 24 * Math.sin(a) + 1, vx: -s.dir * rr(10, 45), vy: rr(45, 95), life: .6, g: 420, r: 0, vr: rr(-14, 14), s: big ? 1.8 : G.k > 1.3 ? 1.5 : 1 });
    if (big) shake(.35 + .3 * (G.k || 1)); if (G.kind === 'snipe') { smoke(e.x0, e.y0, 1, 9, { vx: 40 * Math.cos(a), vy: 40 * Math.sin(a) }); shake(.6 + .4 * (G.k || 1)); } else if (G.k >= 1.5 && Math.random() < .3) smoke(e.x0, e.y0, 1, 7, { vx: 34 * Math.cos(a), a: .2 });
    if (e.h >= 0) late.push([fly * .7, e, a]); snd.gun(G); if (!big && e.h > 0 && e.h < 4 && Math.random() < .3) snd.hit();
  }
  // 扔出去、打出去：手榴弹没有火，榴弹噗一声，火箭筒往后喷一大口
  function toss(e) {
    const [x, y] = sxy(e.x, e.y, e.z), G = GUN[e.g], a = e.a || .4; if (G.kind === 'stick') { snd.toss(0); return; }
    if (G.kind === 'tube') { const c = Math.cos(a), q = Math.sin(a), L = 27; part({ k: 'mz', x: x - c * L, y: y - q * L, a: a + Math.PI, life: .09, f: 1, s: 1.25 }); part({ k: 'mz', x, y, a, life: .06, f: 0, s: .5 }); flash(x - c * 44, y - q * 44, 170, [1, .68, .34], 1.3, .12); for (let i = 0; i < 6; i++) part({ k: 'sm', x: x - c * (L + 8 + i * 7), y: y - q * (L + i * 7), vx: -c * rr(60, 190), vy: -q * 60 + rr(-8, 26), life: rr(.6, 1.2), s: rr(8, 15), gr: 30, a: .34, f: i & 3 }); snd.rocket(1); shake(1.6); return; }
    part({ k: 'mz', x, y, a: .4, life: .05, f: 1, s: .45 }); flash(x, y, 90, [1, .72, .36], .7, .07); smoke(x, y, 1, 7, { vx: 26 }); snd.toss(1);
  }
  function launch(e) { const [x, y] = sxy(e.x, e.y, e.z), k = GUN[e.g].k || 1; part({ k: 'mz', x, y, a: 1.05, life: .07, f: 1, s: .75 * k }); flash(x, y + 6, 190 * k, [1, .7, .35], 1.4, .12); for (let i = 0; i < 5; i++) part({ k: 'sm', x: x + rr(-3, 3), y: y + rr(0, 7), vx: rr(4, 26), vy: rr(16, 52), life: rr(.7, 1.3), s: rr(8, 14) * k, gr: 18, a: .32, f: i & 3 }); snd.launch(k); shake(1.1 + .5 * k); }
  // 爆炸看装药：机关炮的只冒一小团，榴弹有土有火，大炮翻起一柱土、烟半天不散
  function boom(e) {
    const [x, y] = sxy(e.x, e.y, e.z), W = e.W || 0, R = e.R, low = sim.topAt(clamp((e.z * LANES) | 0, 0, LANES - 1), e.x) < 40;
    if (e.c === 'gas') { shake(1); snd.gas(); part({ k: 'fb', x, y: y + R * .3, life: .34, s: Math.max(R, 40) * 1.8, gas: 1, a: rr(0, TAU) }); flash(x, y + 24, 180, [.62, .9, .25], .9, .3); for (let i = 0; i < 4; i++) part({ k: 'sm', x: x + rr(-20, 20), y: y + rr(0, 24), vx: rr(-34, 34), vy: rr(22, 80), life: rr(.9, 2), s: rr(24, 44), gr: 30, a: .28, f: i & 3, gas: 1 }); return; }
    if (W < .02) { const s = Math.max(R, 13); part({ k: 'fb', x, y: y + 4, life: .2, s: s * rr(1.7, 2.3), a: rr(0, TAU) }); if (Math.random() < .4) flash(x, y + 6, s * 5, [1, .68, .32], .7, .1); if (Math.random() < .3) part({ k: 'sm', x, y: y + 4, vx: rr(-14, 14), vy: rr(16, 44), life: rr(.5, .9), s: s * .7, gr: 16, a: .26, f: (Math.random() * 4) | 0, d: .5 }); if (Math.random() < .5) part({ k: 'cl', x, y: y + 4, vx: rr(-120, 120), vy: rr(90, 260), g: 900, life: .5, s: rr(2, 5), r: 0, vr: rr(-12, 12), fy: y - 8 }); snd.pop(); shake(.35); return; }
    const k = R / 62, big = Math.max(e.big || 0, W < .15 ? 0 : Math.min(1.7, Math.cbrt(W))), S = W < .15 ? .55 : 1; if (low && W > .04) decal(e.x, e.z, R * (big > 1.5 ? 2.6 : 2.1), big > 1 ? 160 : 60);
    cam.sh = Math.min(big > 2 ? 15 : 9, cam.sh + (W < .15 ? .9 : 1.8 + big * 1.6) * Math.min(1.5, k + .2)); snd.boom(R, big);
    part({ k: 'fb', x, y: y + R * .3, life: .15 + .07 * Math.min(2, k), s: R * 2.3, a: rr(0, TAU) }); if (W > .03) part({ k: 'wv', x, y, r: R * 2.15, life: .2 + R / 700, a: Math.min(1, .45 + .3 * k) }); if (big > 1) part({ k: 'fb', x: x + rr(-.2, .2) * R, y: y + R * .6, life: .32, s: R * 1.25, a: rr(0, TAU) }); flash(x, y + 24, R * 7 + 60, [1, .72, .42], S * 3 + big * .6, .16 + .08 * k);
    const n = Math.round(3 + 4 * S * Math.min(2, k)); for (let i = 0; i < n; i++) part({ k: 'sm', x: x + rr(-.4, .4) * R, y: y + rr(0, .5) * R, vx: rr(-40, 40) * k, vy: rr(26, 100) * Math.sqrt(k), life: rr(.9, 2) * (1 + .4 * big), s: rr(.5, .9) * R, gr: 34 * Math.sqrt(k), a: .42, f: i & 3, d: .5 });
    for (let i = 0, m = Math.round(5 + 8 * S + 9 * big); i < m; i++) { const a = rr(.35, 2.8), v = rr(200, 560) * Math.sqrt(Math.min(k, 2.2)); part({ k: 'cl', x, y: y + 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1100, life: rr(.5, 1.1) + .2 * big, s: rr(4, 11) * (1 + .15 * big), r: 0, vr: rr(-12, 12), fy: y - 14 }); if (i < 9 * S) part({ k: 'em', x, y: y + 8, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v * .85, g: 520, life: rr(.35, .9), s: rr(2, 4) }); }
    if (W >= .4) { // 炸药没有大火球：一闪，跟着一柱土，再贴着地往两边滚一圈灰
      for (let i = 0, m = 8 + 5 * big; i < m; i++) { const u = i / m; part({ k: 'sm', x: x + rr(-12, 12) * big, y: y + u * R * .9, vx: rr(-16, 16), vy: (70 + 230 * u) * Math.sqrt(k), life: rr(1.6, 3.2) + .4 * big, s: R * lerp(.6, .34, u), gr: 26 * Math.sqrt(k), a: .62, f: i & 3, d: .5, dirt: 1 }); }
      for (let i = 0; i < 12; i++) { const d = i & 1 ? 1 : -1; part({ k: 'sm', x: x + d * R * .3, y: y + rr(-4, 12), vx: d * rr(90, 330) * Math.sqrt(k), vy: rr(2, 26), life: rr(1.1, 2.2), s: rr(16, 34), gr: 40, a: .34, f: i & 3, dirt: 1 }); } }
  }
  const pool = e => { const [x, y] = sxy(e.x, e.y, e.z); part({ k: 'fb', x, y: y + 16, life: .4, s: e.r * 1.7, a: rr(0, TAU) }); flash(x, y + 20, e.r * 4, [1, .55, .2], 1.6, .35); for (let i = 0; i < 14; i++) { const a = rr(.2, 2.95), v = rr(80, 260); part({ k: 'em', x, y: y + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, g: 420, life: rr(.4, .9), s: rr(2.4, 5) }); } snd.whoosh(); };
  const flares = e => { snd.toss(1); for (let i = 0; i < e.n; i++) chutes.push({ x: e.x + (i - (e.n - 1) / 2) * 330 + rr(-30, 30), z: .5, y0: 470 + rr(-30, 40), t: -.25 * i, T: e.T, p: rr(0, 6) }); };
  // 每一帧：火箭拖的烟
  const trail = dt => { bud = 0; for (let i = late.length - 1; i >= 0; i--) { const L = late[i]; if ((L[0] -= dt) > 0) continue; late[i] = late[late.length - 1]; late.pop(); const [, e, a] = L; impact(e.hx, e.hy, a, e.h, e.p, e.g); if (e.h > 0 && Math.abs(e.x1 - e.hx) > 14) impact(e.x1, e.y1, a, 1, e.p * .7); } for (const s of sim.shells) { if (s.t < 0 || !s.rocket && !(s.big > 2)) continue; const u = s.t / s.T, [x, y] = sxy(lerp(s.x0, s.x1, u), sim.shellY(s, u), lerp(s.z0, s.z1, u)); if (Math.random() < dt * (s.rocket === 2 ? 46 : 60)) part({ k: 'sm', x: x + rr(-3, 3), y: y + rr(-3, 3), vx: rr(-8, 8), vy: rr(-4, 14), life: rr(.6, 1.3), s: s.rocket === 2 ? 10 : 6, gr: 18, a: .32, f: (Math.random() * 4) | 0 }); } };
  return { shot, impact, toss, launch, boom, pool, flares, trail };
}
// 飞着的炮弹长什么样：[图, 长, 高]
export const shellArt = (X, s) => {
  if (s.lure) return [X.sup.lure, 24, 25]; if (s.sk === 'rs') return [X.rocket, 26, 6]; if (s.bomb) return [X.shell, 46, 15]; if (s.sk) { const K = SUP[s.sk]; return K.rocket ? [X.rocket, 30 + 10 * K.big, 6 + 2 * K.big] : K.drop ? [X.shell, 54, 22] : [X.round, 15 + 7 * s.big, 5.4 + 2.4 * s.big]; }
  const G = GUN[s.g]; if (!G) return [X.shell, 17, 6.8]; if (G.kind === 'stick') return [X.stick, 13, 5]; if (G.kind === 'tube') return [X.rocket, 24, 5.6]; if (G.line === 'gren') return [X.gren, 8, 4.8]; const k = s.k || 1; return [X.shell, 14.5 * k, 5.2 * k]; };
export const isStick = s => !s.sk && GUN[s.g]?.kind === 'stick';
// 自动放技能：k 该不该放
export const wants = (k, sim) => { const a = sim.alive, p = sim.pile; switch (k) { case 'log': return p > .5; case 'drum': return p > .3 && a > 120; case 'flare': return !(sim.lumT > 0) && a > 120; case 'glare': return p > .5; case 'field': return a > 90; case 'rocket': case 'air': return a > 320; case 'heavy': return a > 450; case 'hmort': return a > 700 || p > .6; case 'hose': return p > .55; case 'dozer': return p > .5; case 'rally': return a > 300 || p > .55; case 'rapid': return a > 400; case 'lure': return a > 150; default: return a > 900; } };
