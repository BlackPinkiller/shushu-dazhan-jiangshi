// 先保帧数（2027-01-02 她提的）：这台电脑同屏多少只还流畅，边打边量，记在本机，下回一开局就照它来。
// 一夜该有的同屏数（sim.capN）比它多，多出来的在路口排队，前头倒下一只补上一只；难度怎么拉平看 sim.js 的 spawnStep、fewK 和 dam.js 的 outK。
// 她也要画面热闹，所以只在减丧尸真有用的时候减：帧数低不一定是丧尸多（集显在 2560×1440 上，空场就要十五毫秒，三万五千只只多三四毫秒），
// 先看主线程比人少的时候多忙了多少，不够就不动；减完没变快就放回去，隔一阵再说。最少 6000 只，再少就冷清了
const KEY = 'shuda-fit', LOW = 6000, FEW = 3000, OK = .8, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class Pace {
  constructor(max) {
    this.n = this.max = this.lid = max; this.ref = 60; this.base = 0; this.wait = 10; this.T = this.moot = this.bad = this.kept = 0; this.cut = this.back = null; this.calm();
    try { const v = +localStorage.getItem(KEY); if (v >= LOW && v < max) this.n = Math.round(v); } catch { /* 读不到就从放满开始量 */ }
  }
  calm() { this.t = this.c = this.top = this.ms = 0; }
  keep() { if (this.n === this.kept) return; this.kept = this.n; try { localStorage.setItem(KEY, this.n); } catch { /* 存不了就只管这一回 */ } }
  // 每帧一次。gap：离上一帧真的隔了多久；ms：这一帧主线程忙了多久；lim：设置里限的帧数。要改上限就返回新的，不改返回 0
  frame(gap, ms, sim, lim) {
    if (!(gap > 0) || gap > 1) { this.calm(); return 0; }         // 切走过
    this.t += gap; this.c++; this.ms += ms; this.top = Math.max(this.top, gap); this.T += gap; if (this.moot > 0) this.moot -= gap; if (this.t < .5 || this.c < 4) return 0;
    const f = (this.c - 1) / Math.max(1e-3, this.t - this.top), busy = this.ms / this.c, { n, cap } = sim, win = this.t; this.calm();        // 最慢的那一帧不算，偶尔顿一下不是丧尸多
    // 场上没几只的时候能到多少帧，就是这块屏、这张画的底，再少放丧尸也快不过它
    if (n < 600) { const v = clamp(f, 24, 60); this.ref += (v - this.ref) * (v > this.ref ? .5 : .3); }
    if (sim.phase !== 'night') { this.bad = 0; this.cut = this.back = null; if (sim.phase === 'dawn') this.keep(); return 0; }
    if (n < FEW) { this.base += (busy - this.base) * (this.base ? .2 : 1); this.bad = 0; return 0; }
    const want = Math.min(60, lim || 60, this.ref), k = f / want, set = v => (this.T = 0, this.n = Math.round(v));
    // 刚减过：等场上真少下来，再看三回，值不值
    if (this.cut) {
      const C = this.cut; if (n > cap * 1.03) return 0; C.f += f; if (++C.m < 3) return 0; this.cut = null;
      if (!C.sure && cap < C.n * .85 && C.f / 3 < C.was * 1.05) { this.moot = 60; this.lid = this.max; this.back = { n: cap, f: C.f / 3, g: 0, m: 0 }; return set(C.n); }
    }
    // 放回去以后再比一回：战况会变，刚才没变快也可能是正打得凶。放回来反而慢了一截，就说明减是有用的，照刚才减到的数来
    if (this.back) {
      const C = this.back; if (n < cap * .93) return 0; C.g += f; if (++C.m < 4) return 0; this.back = null;
      if (C.g / 4 < C.f * .92) { this.moot = 0; this.lid = Math.max(LOW, n * .9); this.hit = 1; this.cut = { n: cap, was: f, f: 0, m: 0, sure: 1 }; return set(C.n); }
    }
    if (k < OK && n > LOW * 1.05 && this.moot <= 0) {
      if (++this.bad < 2) return 0; this.bad = 0;
      const ms1 = 1000 / f, mine = Math.max(0, busy - (this.base || busy * .4)) * (1 - LOW / n); if (mine < ms1 * .12) return 0;
      const to = Math.max(LOW, n * .5, n - (n - LOW) * Math.min(1, (ms1 - 1000 / (want * OK * 1.05)) / mine)); if (to >= cap) return 0;
      this.wait = this.hit && this.T > 3 ? Math.min(60, this.wait * 1.6) : this.wait; this.hit = 1; this.lid = Math.max(LOW, n * .9); this.cut = { n: Math.min(cap, n), was: f, f: 0, m: 0 }; return set(to);
    }
    if (k < OK) return 0; this.bad = 0;
    if (this.T > this.wait) this.lid = Math.min(this.max, this.lid * (1 + .002 * win * (this.T - this.wait + 6)));        // 卡过的那个数附近，隔一阵才再往上试，免得来回抖；一直很顺就越试越快
    if (k > .92 && cap < sim.capN && n > cap * .9 && busy < 800 / want) { const T = this.T, to = Math.round(Math.min(sim.capN, this.lid, cap * (1 + .08 * win))); if (to > cap) { set(to); this.T = T; return this.n; } }
    return 0;
  }
}
