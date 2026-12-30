// 位置提示：拎着鼠鼠时墙上的工位、盖房子时能放的空地。画在场景里，鼠和房子站在上头，不浮在画面上
// 工位是旧油漆喷的框：free 空着，aim 松手就放这儿，swap 要换下谁，home 原来的位置，back 松手就回原位；房子外圈用细一点的 houseAim、houseBack
// 空地是木桩拉绳放的线：lot 能放，lotOn 松手就放这儿，lotNo 会被眼下这块占掉。sh 是脚底下的影子
import { mk, rnd, clamp } from './core.js';
const F = .5, SH = .47, TAU = Math.PI * 2;        // 地面压扁几成、往后退的时候往右斜多少，跟墙头的地砖、后院的菜畦一致
const R0 = 104, R1 = 170;
const PAD = [Math.ceil(R0 * (2 + 2 * F * SH) + 40), Math.ceil(R0 * 2 * F + 40)], LOT = [Math.ceil(R1 * (2 + 2 * F * SH) + 40), Math.ceil(R1 * 2 * F + 96)];
const W = 2 * (PAD[0] + 4) + 2 * (LOT[0] + 4) + 4, H = 2 * (LOT[1] + 4) + 4;
const COL = { free: '#f3e6c4', aim: '#ffc250', swap: '#ff7440', home: '#a6e6d6', back: '#bff5e6' };
const box = g => { g.beginPath(); g.roundRect ? g.roundRect(-.92, -.92, 1.84, 1.84, .1) : g.rect(-.92, -.92, 1.84, 1.84); };
// 四个角各一段折线。m 是没压扁的坐标：路径照地面走，线照原样描，横竖才一样粗
const corners = (g, a, l, m) => { for (const s of [-1, 1]) for (const t of [-1, 1]) { g.beginPath(); g.moveTo(s * a, t * (a - l)); g.lineTo(s * a, t * a); g.lineTo(s * (a - l), t * a); g.save(); g.setTransform(m); g.stroke(); g.restore(); } };
// 一只后脚印：脚掌加五个趾头
const paw = (g, x, y) => { g.beginPath(); g.ellipse(x, y + .1, .1, .19, 0, 0, TAU); g.fill(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .42; g.beginPath(); g.ellipse(x + Math.cos(a) * .22, y - .02 + Math.sin(a) * .25, .045, .075, a + Math.PI / 2, 0, TAU); g.fill(); } };
// 换人：两道弯箭头，首尾追着转
const turn = g => { for (const o of [0, Math.PI]) { const a = o + .35, b = o + Math.PI - .42; g.beginPath(); g.arc(0, 0, .52, a, b); g.stroke(); g.save(); g.rotate(b); g.translate(.52, 0); g.beginPath(); g.moveTo(-.2, -.06); g.lineTo(.2, -.06); g.lineTo(0, .27); g.fill(); g.restore(); } };
function pad(k) {
  const c = mk(...PAD), g = c.getContext('2d'), col = COL[k], hot = k === 'aim' || k === 'swap' || k === 'back';
  g.translate(PAD[0] / 2, PAD[1] / 2); const m = g.getTransform(); g.transform(R0, 0, -R0 * F * SH, R0 * F, 0, 0); g.strokeStyle = g.fillStyle = col; g.lineCap = 'butt'; g.lineJoin = 'miter';
  const q = g.createRadialGradient(0, 0, .1, 0, 0, 1.25); q.addColorStop(0, col); q.addColorStop(1, col + '30'); g.globalAlpha = hot ? .42 : k === 'home' ? .3 : .15; g.fillStyle = q; box(g); g.fill(); g.fillStyle = col;
  if (k !== 'free') { g.globalAlpha = hot ? .85 : .6; g.lineWidth = hot ? 6 : 4; box(g); g.save(); g.setTransform(m); g.stroke(); g.restore(); }
  g.globalAlpha = hot ? 1 : .92; g.lineWidth = hot ? 17 : 13; corners(g, .9, hot ? .5 : .42, m);
  if (k === 'home' || k === 'back') { g.globalAlpha = .95; paw(g, -.24, .06); paw(g, .24, -.1); } if (k === 'swap') { g.lineWidth = .13; g.globalAlpha = .95; turn(g); }
  // 油漆磨掉的地方：细点子和几道顺着木板的划痕
  g.setTransform(m); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; const n = hot ? 90 : 230;
  for (let i = 0; i < n; i++) { g.globalAlpha = .35 + .6 * rnd(i * 5 + 1); g.beginPath(); g.ellipse((rnd(i * 5 + 2) - .5) * PAD[0], (rnd(i * 5 + 3) - .5) * PAD[1], .6 + 2.4 * rnd(i * 5 + 4) ** 3, .5 + 1.2 * rnd(i * 5 + 5) ** 2, 0, 0, TAU); g.fill(); }
  g.lineWidth = 1.3; for (let i = 0; i < (hot ? 3 : 8); i++) { const x = (rnd(i + 900) - .5) * PAD[0], y = (rnd(i + 930) - .5) * PAD[1], l = 14 + 40 * rnd(i + 960); g.globalAlpha = .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + 2 * rnd(i + 990) - 1); g.stroke(); }
  return c;
}
// 房子外圈：四个细角，里头一层很淡的亮
function house(k) {
  const c = mk(...LOT), g = c.getContext('2d'), col = COL[k === 'houseAim' ? 'aim' : 'back'], cx = LOT[0] / 2, cy = LOT[1] - R1 * F - 20, m = g.getTransform();
  g.transform(R1, 0, -R1 * F * SH, R1 * F, cx, cy); const q = g.createRadialGradient(0, 0, .5, 0, 0, 1.2); q.addColorStop(0, col + '26'); q.addColorStop(1, col + '50'); g.fillStyle = q; box(g); g.fill(); g.strokeStyle = '#1a1408'; g.globalAlpha = .45; g.lineWidth = 9; corners(g, .92, .3, m); g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 6; corners(g, .92, .3, m); return [c, cx, cy];
}
// 木桩拉绳：四根桩，绳子绕过去，往下坠一点；放得下的那块系上小旗
function lot(k) {
  const c = mk(...LOT), g = c.getContext('2d'), on = k === 'lotOn', cx = LOT[0] / 2, cy = LOT[1] - R1 * F - 20, at = (a, b) => [cx + R1 * (a - b * F * SH), cy + R1 * b * F], rope = on ? '#ffd078' : '#fff0c8', dark = on ? '#8a4a12' : '#4a3826', P = [[-.92, -.92], [.92, -.92], [.92, .92], [-.92, .92]].map(q => at(...q)), h = 44, tie = 32;
  { const q = g.createRadialGradient(0, 0, .15, 0, 0, 1.2), col = on ? '255,194,80' : '243,230,196'; q.addColorStop(0, `rgba(${col},${on ? .46 : .26})`); q.addColorStop(1, `rgba(${col},${on ? .2 : .1})`); g.save(); g.transform(R1, 0, -R1 * F * SH, R1 * F, cx, cy); g.fillStyle = q; box(g); g.fill(); g.restore(); }
  const line = (a, b, sag) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - tie + sag, path = () => { g.beginPath(); g.moveTo(a[0], a[1] - tie); g.quadraticCurveTo(mx, my, b[0], b[1] - tie); }; g.lineCap = 'round'; g.setLineDash([]); g.strokeStyle = dark; g.lineWidth = 9; path(); g.stroke(); g.strokeStyle = rope; g.lineWidth = 6; path(); g.stroke(); g.strokeStyle = dark; g.globalAlpha = .4; g.lineWidth = 6; g.setLineDash([2, 8]); path(); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    if (on) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 52); for (let i = 0; i < n; i++) { const u = (i + .5) / n, v = 1 - u, x = v * v * a[0] + 2 * v * u * mx + u * u * b[0], y = v * v * (a[1] - tie) + 2 * v * u * my + u * u * (b[1] - tie), w = 11; g.fillStyle = i & 1 ? '#f6e9c6' : '#e0532b'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + (rnd(i + a[0]) - .5) * 5, y + 25); g.fill(); g.fillStyle = '#0003'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x, y + 24); g.fill(); } } };
  const peg = ([x, y], i) => { g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x + 7, y + 1, 13, 4, .1, 0, TAU); g.fill(); g.save(); g.translate(x, y); g.rotate((rnd(i + 40) - .5) * .16); const q = g.createLinearGradient(-6, 0, 6, 0); q.addColorStop(0, '#c49a66'); q.addColorStop(.45, '#94693d'); q.addColorStop(1, '#4b321d'); g.fillStyle = q; g.beginPath(); g.scale(1.5, 1); g.moveTo(-5.5, -h); g.lineTo(5.5, -h); g.lineTo(4.4, 1); g.lineTo(-4.4, 1); g.fill(); g.fillStyle = '#e2c08e'; g.beginPath(); g.ellipse(0, -h, 5.5, 2.4, 0, 0, TAU); g.fill(); for (const y of [-tie - 2.5, -tie + 1.5]) { g.strokeStyle = dark; g.lineWidth = 4.4; g.beginPath(); g.moveTo(-5.6, y); g.lineTo(5.6, y + .8); g.stroke(); g.strokeStyle = rope; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-5.4, y); g.lineTo(5.4, y + .8); g.stroke(); } g.restore(); };
  line(P[0], P[1], 5); peg(P[0], 0); peg(P[1], 1); line(P[3], P[0], 4); line(P[1], P[2], 4); peg(P[2], 2); peg(P[3], 3); line(P[2], P[3], 9);
  return [c, cx, cy];
}
let art = null;
const bake = R => {
  const c = mk(W, H), g = c.getContext('2d'), f = {}; let i = 0;
  const cell = (k, im, x, y, w, h, cx, cy, r) => { if (im) g.drawImage(im, x, y); f[k] = { uv: [x / W, y / H, (x + w) / W, (y + h) / H], w, h, cx, cy, r }; };
  for (const k of ['free', 'aim', 'swap', 'home', 'back']) { cell(k, pad(k), 2 + (i & 1) * (PAD[0] + 4), 2 + (i >> 1) * (PAD[1] + 4), ...PAD, PAD[0] / 2, PAD[1] / 2, R0); i++; }
  { const x = 2 + PAD[0] + 4, y = 2 + 2 * (PAD[1] + 4), w = 96, h = 48, q = g.createRadialGradient(0, 0, 2, 0, 0, 46); q.addColorStop(0, '#000a'); q.addColorStop(.6, '#0006'); q.addColorStop(1, '#0000'); g.save(); g.translate(x + 48, y + 24); g.scale(1, .5); g.fillStyle = q; g.fillRect(-48, -48, 96, 96); g.restore(); cell('sh', null, x, y, w, h, 48, 24, 46); }
  ['lot', 'lotOn', 'houseAim', 'houseBack'].forEach((k, j) => { const [im, cx, cy] = j < 2 ? lot(k) : house(k); cell(k, im, 2 + 2 * (PAD[0] + 4) + (j >> 1) * (LOT[0] + 4), 2 + (j & 1) * (LOT[1] + 4), ...LOT, cx, cy, R1); }); f.lotNo = f.lot;
  art = { t: R.tex(c, { mip: true }), f }; c.width = 1;
};
// 眼下摆着哪些。每帧先 clear，再把这一帧要的 put 上去：key 认是哪一处，好让它自己冒出来、换样子、淡掉；r 是半边多宽（世界单位）
const M = new Map(); let fr = 0;
export const Marks = {
  clear() { fr++; }, put(key, k, x, y, r) { let m = M.get(key); if (!m) M.set(key, m = { a: 0, p: 0 }); if (m.k !== k) { m.k = k; m.p = 0; } m.x = x; m.y = y; m.r = r; m.fr = fr; },
  off() { fr++; }, get any() { return M.size > 0; },
  // 装图要几十毫秒，进了游戏闲下来先备好，别等拎起来那一下
  warm(R) { if (!art) bake(R); },
  // 墙头的铺在地上，鼠都站在上头；营地的按远近插进房子和鼠中间（yard.js 排序那段）
  wall(R, C, fogc, dt, T) { const L = live(R, dt, false); if (!L.length) return; for (const m of L.sort((a, b) => b.y - a.y)) one(R.spr, m, T); R.flush(art.t, C, fogc); },
  camp(R, L, to, dt, T) { for (const m of live(R, dt, true)) L.push([m.k === 'home' || m.k === 'back' ? m.y + 2 : m.y + m.r * F + 12, () => { to(art.t); one(R.spr, m, T); }]); },
};
const live = (R, dt, camp) => {
  const L = []; if (!M.size) return L; if (!art) bake(R);
  for (const [key, m] of M) { if (m.x < -600 !== camp) continue; const on = m.fr === fr; m.a = clamp(m.a + (on ? dt / .14 : -dt / .12)); m.p = Math.min(1, m.p + dt / .2); if (!on && m.a <= 0) M.delete(key); else L.push(m); }
  return L;
};
const one = (S, m, T) => {
  const f = art.f[m.k], hot = m.k === 'aim' || m.k === 'swap' || m.k === 'back' || m.k === 'lotOn', u = 1 - (1 - m.p) ** 3, pop = m.k === 'sh' ? 1 : (.78 + .22 * u) * (1 + .1 * Math.sin(u * Math.PI)), s = m.r / f.r * pop * (hot ? 1 + .012 * Math.sin(T * 5) : 1);
  const a = m.a * (m.k === 'lotNo' ? .26 : hot ? .9 + .1 * Math.sin(T * 5) : m.k === 'home' ? .8 + .16 * Math.sin(T * 3) : m.k === 'sh' ? 1 : .85);
  S(f.uv, m.x + (f.w / 2 - f.cx) * s, m.y - (f.h / 2 - f.cy) * s, f.w * s, f.h * s, 0, 1, 1, 1, a, 0, false, 0, 20);
};
