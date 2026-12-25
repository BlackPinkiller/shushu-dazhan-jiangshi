// 基础：尺寸、缓动、关键帧、噪声、镜头比例
export const W = 1920, H = 1080, FPS = 30, BEAT = 0.6;   // 100 BPM
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const E = {
  lin: t => t,
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  o: t => 1 - Math.pow(1 - t, 3),
  o5: t => 1 - Math.pow(1 - t, 5),
  i: t => t * t * t,
  s: t => -(Math.cos(Math.PI * t) - 1) / 2,
  back: t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  el: t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * (TAU / 3)) + 1,
  step: t => t < 1 ? 0 : 1,
};
export const mix = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u;
// key(t, [[t0, v0], [t1, v1, 'io'], ...])：每一段用后一个点写的缓动
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const [t0, v0] = ks[i - 1], [t1, v1, e = 'io'] = ks[i];
      return mix(v0, v1, E[e](t1 > t0 ? (t - t0) / (t1 - t0) : 1));
    }
  }
  return ks[ks.length - 1][1];
}
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const pulse = (t, at, len = 0.25) => { const u = (t - at) / len; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };
// 一下一下的动作：at 之前 pre 开始进，at 到，之后 post 回去
export const dip = (t, at, pre = 0.3, post = 0.32, hold = 0.06) => { const u = t - at; return u < -pre || u > hold + post ? 0 : u < 0 ? E.io(1 + u / pre) : u < hold ? 1 : 1 - E.s((u - hold) / post); };
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57), hash(i + 1 + seed * 57), u) * 2 - 1; }
export const rnd = (i) => hash(i * 1.618 + 0.37);
export const lerpA = (a, b, u) => { const d = ((b - a) % TAU + TAU * 1.5) % TAU - Math.PI; return a + d * u; };
export const angKey = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, a0] = ks[i - 1], [t1, a1, e = 'io'] = ks[i]; return lerpA(a0, a1, E[e]((t - t0) / (t1 - t0))); } return ks[ks.length - 1][1]; };

// 现在屏幕上一个单位是几个像素（engine 每画一层之前写进来；层里自己再缩放的话用 withScale）
export const view = { z: 1 };
export const blur = (ctx, r) => { const p = Math.min(r * view.z, 48); ctx.filter = p > 0.3 ? `blur(${p.toFixed(2)}px)` : 'none'; };
export function withScale(ctx, s, fn) { const z = view.z; ctx.save(); ctx.scale(s, s); view.z = z * s; try { fn(); } finally { view.z = z; ctx.restore(); } }

// 路径：Catmull-Rom 过关键点 [t, x, y]，首尾缓
export function spl(t, ks) {
  const n = ks.length;
  if (t <= ks[0][0]) return [ks[0][1], ks[0][2]];
  if (t >= ks[n - 1][0]) return [ks[n - 1][1], ks[n - 1][2]];
  let i = 0; while (t > ks[i + 1][0]) i++;
  let u = (t - ks[i][0]) / (ks[i + 1][0] - ks[i][0]);
  if (n === 2) u = E.s(u); else if (i === 0) u = 2 * u * u - u * u * u; else if (i === n - 2) u = u + u * u - u * u * u;
  const p0 = ks[Math.max(0, i - 1)], p1 = ks[i], p2 = ks[i + 1], p3 = ks[Math.min(n - 1, i + 2)];
  const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return [cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])];
}
// 沿路径走：位置、朝向、迈步相位（跟走过的路程走，脚不打滑）
export function path(t, ks, L) {
  const [x, y] = spl(t, ks);
  const t0 = ks[0][0], t1 = ks[ks.length - 1][0];
  const tc = clamp(t, t0 + 0.05, t1 - 0.02);
  const [xa, ya] = spl(tc - 0.05, ks), [xb, yb] = spl(tc + 0.02, ks);
  const a = Math.atan2(yb - ya, xb - xa);
  const [x1, y1] = spl(t + 0.03, ks), [x0, y0] = spl(t - 0.03, ks);
  const sp = Math.hypot(x1 - x0, y1 - y0) / 0.06;
  let d = 0; const tt = clamp(t, t0, t1), n = 40; let prev = spl(t0, ks);
  for (let i = 1; i <= n; i++) { const p = spl(t0 + (tt - t0) * i / n, ks); d += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; }
  return { x, y, a, sp, d, walk: sp > 8 ? d / (0.1 * L) : null };
}
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
