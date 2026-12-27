// 天气的画面和声音：阴云、雨丝、雪花、闪电、湿地、积雪都在着色器里画（gl.js），这里管它们眼下各有多浓，慢慢变过去。规则在 weather.js
import { clamp, lerp } from './core.js'; import { WIN } from './weather.js'; import { snd } from './audio.js';
// 阴云盖住几成、雨多大、多湿、风、雪花多密、天多黑
const G = { sun: [0, 0, 0, 0, 0, 0], rain: [.85, .55, .75, .1, 0, .25], storm: [1, 1, 1, .42, 0, 1], bolt: [1, .7, .9, .16, 0, .6], snow: [.92, 0, 0, .06, 1, 0] };
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u); let tr = 0, u8 = null, had = 0, later = [];
export const Sky = {
  v: [0, 0, 0, 0, 0, 0], sea: [0, 0, 1, 0], fl: 0, bo: [0, 0, 0, 0], T: 0,
  // 直接摆成眼下的样子（刚打开、跳夜）
  set(sim) { this.v = [...(G[sim.wxId] || G.sun)]; this.sea = [0, 1, 2, 3].map(i => +(i === sim.season)); this.n = sim.night; },
  step(dt, sim, R, on) {
    if (this.n === undefined || Math.abs(sim.night - this.n) > 1) this.set(sim); this.n = sim.night; this.T += dt; const g = G[sim.wxId] || G.sun, a = Math.min(1, dt * .45); this.v = this.v.map((x, i) => x + (g[i] - x) * a * (i === 2 && g[2] < x ? .25 : 1)); this.sea = this.sea.map((x, i) => x + (+(i === sim.season) - x) * Math.min(1, dt * .6));
    this.fl = Math.max(0, this.fl - dt * (this.fl > .6 ? 5 : 2.2)); if (this.bo[2] > 0) this.bo[2] = Math.max(0, this.bo[2] - dt * 3.4);
    // 踩踏图：四分之一秒传一次
    if ((tr -= dt) <= 0) { tr = .25; const T = sim.trod; if (sim.trodV || had || !u8) { u8 = u8 || new Uint8Array(T.length); for (let i = 0; i < T.length; i++) u8[i] = T[i] * 255; R.trod(u8); had = sim.trodV; } }
    for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { snd.thunder(later[i][1]); later.splice(i, 1); }
    // 小雨多是雨点，雨越大雨幕越厚
    if (on) { const [, r, , w] = this.v, q = Math.min(1, r * 2.2) * (.02 + .026 * r); snd.level('rain', q); snd.level('pour', r ** 2.2 * .062); snd.level('gale', clamp((w - .05) * .44) + this.v[4] * .06); }
  },
  // 远处一道闪电，隔一会儿才听见雷；劈在跟前的马上就响
  flash(e) { this.fl = Math.max(this.fl, e.k); this.bo = [e.x, 300, e.k * 1.1, -1 - Math.random() * 40]; later.push([.5 + 2 * Math.random(), .35 + .5 * e.k]); },
  strike(x, y) { this.fl = 1.5; this.bo = [x, y, 1.7, 1 + Math.random() * 40]; later.push([.06, 1.3]); },
  // 白天、黑夜的底光：阴天灰一点冷一点，下雪亮一点，夏天蓝一点
  day(D) { const [c, , , , f, k] = this.v, [p, s, , w] = this.sea, o = mix(mix([.86, .90, .94], [.66, .71, .79], k), [.96, 1, 1.05], f); return mix(D.map((v, i) => v * lerp(1, [.98, 1.04, 1.10][i], (s * .8 + p * .7 + w * .8) * (1 - c)) * (1 + .06 * s)), o, c * .92); },
  dawn(D) { return mix(D, [.80, .82, .85], this.v[0] * .75); },
  night(N, snow) { const c = this.v[0]; return N.map((v, i) => v * lerp(1, [.86, .93, 1.0][i], c) * (1 + .22 * snow)); },
  get cover() { return this.v[0]; },
  // 给场景贴图和合成用的
  put(R, sim, nl) { const [, r, wet] = this.v; R.wea.sea = this.sea; R.wea.w = [sim.wx.snow, wet, nl, Math.min(.98, r) + (Math.floor(this.T * 11) % 64)]; },
  out(nl) { const [c, r, , w, f] = this.v, [p, s, , i] = this.sea; return { cl: [c, r, f, w], fl: this.fl, bo: this.bo, nt: nl, bu: (s * .75 + p * .55 + i * .45) * (1 - c) }; },
};
