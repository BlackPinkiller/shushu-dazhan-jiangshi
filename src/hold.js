// 守不守得住（12-27 她定的：“城墙改成所有鼠鼠受伤撤离才算失守, 只有这样才能和尸潮, 高级丧尸, boss之类的拉扯, 不然很容易溢出一点就结束, 没法让他有弹性, 改成这样也能让民兵更有用, 临时顶”）。挂在 Sim 上用
// 丧尸翻上来就在墙头上打；墙砸穿了塌出一个缺口，丧尸从那儿往上爬，天亮修好。墙上一只鼠都不剩、丧尸又上来了，留几秒给玩家敲铃，还没有顶上来的才丢
import { LANES, rand, rr, clamp } from './base.js';
export const GRACE = 7, CLB = 250;        // CLB：tp 是这个数的正从缺口往上爬
export const Hold = {
  // 墙上还站着几只（哨塔上的不算，丧尸够不着，光靠他们也守不住墙）；民兵、敲铃上来的都算
  get standN() { let n = 0; for (const s of this.slots) if (s.r && s.row !== 'tower') n++; return n; },
  holdNight() { this.gone = 0; this.brT = 0; this.brZ = -1; this.downs = []; this.stand0 = this.standN; this.standL = this.stand0; },
  holdStep(dt) {
    if (this.god || this.intro) { this.over = this.dent = this.gone = 0; return; }
    for (const i of this.tops) if (i < this.n && !this.tp[i] && !this.st[i] && this.type[i] < 9 && this.x[i] < -2 && this.y[i] > this.wallH - 4 && this.fl[i] <= 0) this.tp[i] = 1;        // 从尸堆上翻过来的，去扑最近的鼠鼠
    if (this.dent >= 1) this.breachStep(dt); const n = this.standN; this.standL = Math.min(this.standL, n); if (n) { this.gone = 0; return; }
    // 一开始墙上就没有鼠鼠的（开局、都在养伤）：指挥官一个打不到墙头，上来三只才算
    if (!(this.gone > 0) && this.over < (this.stand0 ? 1 : 3) && this.dent < 1) return; if (!(this.gone > 0)) this.emit('empty', { T: GRACE });
    if ((this.gone += dt) >= GRACE) this.lose();
  },
  breachStep(dt) {
    if (this.brZ < 0) { this.brZ = this.boss && !this.boss.bird ? clamp(this.z[this.el.find(j => this.id[j] === this.boss.id)] ?? .5, .15, .85) : rr(.2, .8); this.emit('breach', { x: 4, y: this.wallH * .5, z: this.brZ }); }
    if ((this.brT -= dt) > 0) return; this.brT = .3; const { x, y, z, st, tp, fl, tum, type } = this; for (let i = 0; i < this.n; i++) { if (st[i] || tp[i] || type[i] > 1 || x[i] > 34 || y[i] > this.wallH * .6 || Math.abs(z[i] - this.brZ) > .17 || fl[i] > 0 || tum[i] > 0) continue; tp[i] = CLB; this.brT = rr(1.1, 1.7) - Math.min(.5, .05 * this.lv); return; }
  },
  // 从缺口往上爬的那只，一步
  climbStep(i, dt) {
    const w = this.r0[i] + 2; this.px[i] = this.x[i] + clamp(w - this.x[i], -80 * dt, 80 * dt); this.py[i] = this.y[i] + 62 * dt; this.lane[i] = clamp((this.brZ * LANES) | 0, 0, LANES - 1); if (this.py[i] <= this.wallH + 2) return;
    this.px[i] = -10; this.py[i] = this.wallH + this.r0[i]; this.tp[i] = 1; this.emit('mount', { x: -6, y: this.wallH, z: this.z[i] });
  },
  // 丢了城，今晚撤下来的轻伤歇一天就回得来，至少留一半能上墙，不会一输就没人守
  holdBack() { const L = this.rats.filter(r => r.hurt > 0 && this.downs?.includes(r.id)).sort((a, b) => (a.sev || 0) - (b.sev || 0)), k = Math.ceil(L.length * .7); L.forEach((r, i) => { if (i < k) { r.sev = 0; r.hurt = 1; } }); },
};
