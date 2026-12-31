// 钢厂倒钢水的画面：墙头的天车、钢包，浇下去的钢水，墙根的铁渣。规矩在 pour.js，图在 art/mill/pour.webp（坐标以墙沿中心为原点，2.4 像素一单位）
// 梁和钢包按远近排进墙头那一列，铁渣排进路上那一列；亮的部分自己发光（lum 20），周围另外照亮
import { SHX, SHY, clamp } from './base.js';
import { ON, PX } from './pour.js';
const R0 = Math.random, rr = (a, b) => a + (b - a) * R0(), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const RY = 55, IN = -128, OUT = PX - 24, AN = 12;        // 吊钩多高；钢包停在哪儿、伸出去到哪儿；倾角每格几度
const HILLS = [[.86, 0, .92], [.62, 1, 1], [.38, 0, 1.04], [.14, 1, .96]];        // 铁渣一溜四堆：纵深、哪个样子、大小
let t = null, F = null, K = 2.4, W = 1, H0 = 1, seen = 0;
const q = n => { const f = F[n]; return f && { uv: [f[0] / W, f[1] / H0, (f[0] + f[2]) / W, (f[1] + f[3]) / H0], w: f[2] / K, h: f[3] / K, ox: f[4] / K, oy: f[5] / K }; };
// 以图上的原点落在 (x,y)，绕原点转 a，放大 s、竖着再乘 sy
const put = (S, n, x, y, L, { a = 0, s = 1, sy = 1, al = 1, lum = 0 } = {}) => { const f = q(n); if (!f) return; const cx = (f.w / 2 - f.ox) * s, cy = (f.oy - f.h / 2) * s * sy, c = Math.cos(a), d = Math.sin(a); S(f.uv, x + c * cx - d * cy, y + d * cx + c * cy, f.w * s, f.h * s * sy, a, L[0], L[1], L[2], al, 0, false, 0, lum); };
export const PourArt = {
  on: ON,
  init(tex, J) { t = tex; F = J.f; K = J.k; W = J.w; H0 = J.h; },
  // 钢包的吊钩现在在哪儿、倾到几度
  at(sim) { const c = sim.cr, u = ss(0, 1, c.x), x = IN + (OUT - IN) * u, sway = c.st === 1 || c.st === 4 ? Math.sin(sim.t * 3.1) * .035 * (1 - Math.abs(u * 2 - 1)) : 0; return { x, y: sim.wallH + RY, a: sway, deg: ss(0, 1, c.tilt) * 60 }; },
  lip(sim) { const p = this.at(sim); return [p.x + 33 + .5 * SHX, p.y - 13 + .5 * SHY]; },
  wall(add, sim, S, nl) {
    if (!t) return; const H = sim.wallH, k = 1.02 + .1 * nl, L = [k, k, k], p = this.at(sim), X0 = .5 * SHX, Y0 = .5 * SHY, hot = sim.kiln ? .1 + .9 * clamp(sim.ladle * 1.4) : 0;
    add(1.02, () => put(S, 'back', X0, H + Y0, L), t);
    add(.5, () => {
      put(S, 'trolley', p.x + X0, H + Y0, L);
      const v = sim.ladle > .62 ? 2 : sim.ladle > .06 ? 1 : 0, i = Math.min(5, Math.round(p.deg / AN)), n = `ladle${v}_${i * AN}`, a = p.a - (p.deg - i * AN) * Math.PI / 180, w = 1 + .06 * hot;
      put(S, n, p.x + X0, p.y + Y0, [k * w, k, k], { a }); if (v) put(S, n + '_e', p.x + X0, p.y + Y0, [1.25, 1.1, .95], { a, lum: 20, al: .9 });
    }, t);
    add(-.02, () => put(S, 'front', X0, H + Y0, L), t);
  },
  // 铁渣：按高度在四档之间换，热的时候裂缝里亮
  hills(things, sim, S, R, tZ, C, fogc, nl) {
    if (!t || !(sim.slag > .015)) return; const v = clamp(sim.slag * (sim.plans.granul ? .72 : 1)) * 4, i = Math.min(3, v | 0), f = v - i, hot = sim.slagHot, k = .84 + .22 * nl;
    for (const [z, m, s] of HILLS) things.push({ z, f: () => {
      R.flush(tZ, C, fogc); const x = z * SHX + 1, y = z * SHY - 2, sy = i === 0 ? .35 + .65 * f : .82 + .22 * f, al = i === 0 ? Math.min(1, f * 5) : 1, L = [k * (1 + .25 * hot), k * (1 + .04 * hot), k];
      put(S, `slag${i}_${m}`, x, y, L, { s, sy, al }); if (hot > .01) put(S, `slag${i}_${m}_e`, x, y, [1.35, 1.05, .8], { s, sy, al: al * Math.min(1, hot * 1.6) * (.88 + .12 * Math.sin(sim.t * 5 + z * 9)), lum: 20 }); R.flush(t, C, fogc);
    } });
  },
  // 浇着的那一股：头落到底、收的时候尾巴也落下去
  flow(sim) { const c = sim.cr; if (c.st !== 3 && !(c.st === 4 && c.t < .35 && sim.pool > 0)) return null; const [x, y] = this.lip(sim), x1 = PX + 16 + .5 * SHX, y1 = .5 * SHY + sim.slagY(PX, .5) + 6, u0 = c.st === 4 ? ss(0, .35, c.t) : 0, u1 = c.st === 3 ? ss(0, .32, c.t) : 1; return { x, y, x1, y1, u0, u1, k: c.st === 3 ? .55 + .45 * c.k : .5 }; },
  stream(S, X, sim, T) {
    const f = this.flow(sim); if (!f) return; const n = 14, P = u => [f.x + (f.x1 - f.x) * (1 - (1 - u) ** 2), f.y + (f.y1 - f.y) * u * (.35 + .65 * u)];
    for (const [w, c, a] of [[25, [1.5, .42, .08], .55], [15, [1.7, .86, .24], .95], [7, [1.9, 1.55, .95], 1]]) for (let i = 0; i < n; i++) {
      const a0 = f.u0 + (f.u1 - f.u0) * i / n, a1 = f.u0 + (f.u1 - f.u0) * (i + 1.35) / n, [x0, y0] = P(a0), [x1, y1] = P(Math.min(f.u1, a1)), l = Math.hypot(x1 - x0, y1 - y0); if (l < .5) continue;
      const um = (a0 + a1) / 2, wb = (1 + .55 * um) * (.86 + .2 * Math.sin(T * 21 + i * 2.3) + .1 * Math.sin(T * 37 + i * 5.1)) * f.k, sh = Math.sin(T * 17 + i * 1.7) * 1.6 * um;
      S(X.soft, (x0 + x1) / 2 + sh, (y0 + y1) / 2, l * 1.75, Math.min(w * wb, l * 3 + 5), Math.atan2(y1 - y0, x1 - x0), c[0], c[1], c[2], a, 0, false, 0, 20);
    }
    if (f.u1 > .92) { const g = .8 + .2 * Math.sin(T * 23); for (const [w, h, c, a] of [[190, 58, [1.4, .36, .06], .6], [120, 34, [1.7, .8, .2], .85], [58, 18, [1.9, 1.5, .85], .95]]) S(X.soft, f.x1 + 8, f.y1 - 2, w * g * f.k, h * g * f.k, 0, c[0], c[1], c[2], a, 0, false, 0, 20); }
  },
  // 火星和烟：浇着的时候每帧溅几粒，浇完冒一会儿
  spit(sim, dt, part) {
    if (!t || sim.t === seen) return; seen = sim.t; const f = this.flow(sim);
    if (f && f.u1 > .92) for (let i = 0, n = (R0() < dt * 60 * .8 ? 3 : 1); i < n; i++) { const a = rr(.25, 2.9), v = rr(90, 330) * f.k; part({ k: 'ck', x: f.x1 + rr(-14, 20), y: f.y1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, g: 620, life: rr(.35, .95), s: rr(1.2, 2.6) }); }
    if ((f || sim.pool > 0) && R0() < dt * (f ? 14 : 5)) part({ k: 'sm', x: .5 * SHX + PX + rr(-60, 70), y: .5 * SHY + rr(-50, 40) + 10, vx: rr(-10, 14), vy: rr(30, 70), life: rr(1.2, 2.4), s: rr(18, 34), gr: 26, a: .22, f: R0() * 4 | 0, dirt: 1, lt: 1.2 });
  },
  em(E, X, sim, T) {
    if (!t) return; const p = this.at(sim), l = sim.kiln ? clamp(sim.ladle * 1.3) : 0, f = this.flow(sim), X0 = .5 * SHX, Y0 = .5 * SHY; if (l > .05) E(X.glow, p.x + X0 + 8, p.y + Y0 + 12, 120, 100, 0, [1, .5, .16], .26 * l);
    if (f) { E(X.glow, (f.x + f.x1) / 2, (f.y + f.y1) / 2, 130, Math.abs(f.y - f.y1) * 1.5 + 60, 0, [1, .5, .16], .34 * f.k); E(X.glow, f.x1, f.y1 + 10, 420, 240, 0, [1, .46, .14], (.55 + .08 * Math.sin(T * 27)) * f.k); }
    if (sim.slagHot > .02 && sim.slag > .02) E(X.glow, PX + X0, Y0 + 14, 330, 330, 0, [1, .34, .08], .2 * sim.slagHot);
  },
  li(A, sim, T) {
    if (!t) return; const p = this.at(sim), l = sim.kiln ? clamp(sim.ladle * 1.3) : 0, f = this.flow(sim), X0 = .5 * SHX, Y0 = .5 * SHY; if (l > .05) A(p.x + X0, p.y + Y0 - 26, 170, [1, .55, .2], .75 * l);
    if (f) { const g = (.92 + .08 * Math.sin(T * 31)) * f.k; A(f.x1 + 30, f.y1 + 30, 460, [1, .52, .18], 1.5 * g, .8); A((f.x + f.x1) / 2, (f.y + f.y1) / 2, 260, [1, .6, .24], 1.2 * g, 1.3); }
    if (sim.slagHot > .02) A(PX + X0, Y0 + 30, 240, [1, .38, .1], (.3 + .5 * sim.slag) * sim.slagHot, .9);
  },
};
