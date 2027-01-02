// 白水坝的守法：管水和电（设计稿“白水坝”）。水库的水发电，电分给四处；撑不住就开闸，洪水把路上的丧尸整片冲走，水位也跟着掉，后面几夜电就不够用。
// 冬天来水少，春天雪化了涨水。挂在 Sim 上用，别的据点里全是空转；水库、洪水画在 damart.js
import { MAPID } from './realm.js';
import { here } from './stage.js';
import { rand, rr, clamp } from './base.js';
import { clsOf } from './goods.js';
export const DON = MAPID === 'dam';
// 四路电 [名字, 图标, 开满一档吃多少]。一档是关，二档一半，三档全开
export const PWR = { wire: ['电网', 'i_shock', 16], laser: ['激光炮', 'c_laser', 30], gun: ['电磁炮', 'c_coil', 38], shop: ['工坊和温室', 'c_lamp', 18] };
const GEN = 100, COST = .1, IN = [.17, .09, .08, .036], FLOOD = .28, NEED = .24, CD = 45;        // 满水发多少；开满一天掉几成水；四季一天来多少水；开一回闸掉多少、至少要有多少、隔几秒
export const Dam = {
  damInit() { this.water = .8; this.pw = { wire: 2, laser: 2, gun: 2, shop: 2 }; this.fwv = { st: 0, t: 0, x: 0 }; this.flCd = 0; this.autoFlood = 1; this.floodN = 0; },
  // 哪一路今晚真有东西要用电，用多少
  pwHas(k) { return k === 'shop' ? this.bLv('shop') || this.bLv('farm') ? 1 : 0 : k === 'wire' ? +!!this.plans.shock : this.slots.reduce((a, s) => a + +(s.r && s.g && (s.main?.G || s.G)?.pw === k && this.pwCls(s)), 0); },
  pwCls() { return true; },
  pwNeed(k) { const n = this.pwHas(k); return n ? PWR[k][2] * this.pw[k] / 2 * (k === 'gun' || k === 'laser' ? .55 + .45 * n : 1) : 0; },
  get pwGen() { return GEN * (.34 + .66 * Math.sqrt(this.water)) * (this.water > .02 ? 1 : 0) * (this.plans.turbine ? 1.3 : 1) * (1 + .05 * this.units('机房')); },
  gateStep(dt) { if (!DON) return; const v = this.units('检修'); if (v) this.add1('steel', v * dt * .0058 * (1 + .012 * here(this.hourN))); },
  get pwUse() { return Object.keys(PWR).reduce((a, k) => a + this.pwNeed(k), 0); },
  // 这一路吃到几成电，0～1
  pwK(k) { if (!DON) return 1; const u = this.pwUse; return this.pw[k] / 2 * (this.pwHas(k) ? Math.min(1, this.pwGen / Math.max(1, u)) : 1); },
  pwSet(k, v) { this.pw[k] = clamp(v | 0, 0, 2); },
  get waterIn() { return IN[this.season] * (this.wxId === 'rain' || this.wxId === 'bolt' ? 1.35 : this.wxId === 'storm' ? 1.7 : 1) * (this.plans.catch ? 1.25 : 1); },
  get waterOut() { return COST * Math.min(this.pwGen, this.pwUse) / GEN; },
  damDay() { if (!DON) return; const w = this.water; this.water = clamp(this.water + this.waterIn - this.waterOut, 0, 1); if (!this.quiet && w >= .25 && this.water < .25) this.emit('drywarn', {}); },
  floodWhy() { return this.phase !== 'night' ? '夜里才能开闸' : this.fwv.st ? '正在放水' : this.flCd > 0 ? '闸门还没关好' : this.water < NEED ? '水位太低' : ''; },
  // outK：同屏按设备压低的时候，一趟冲走的少，水也少放一点，早点能再开
  floodGo() { if (!DON || this.floodWhy()) return false; const c = this.fwv; c.st = 1; c.t = 0; c.x = -40; c.k = Math.min(1, .55 + this.water * .6); this.water = Math.max(0, this.water - FLOOD * (this.plans.gate ? .8 : 1)); this.flCd = CD * (this.plans.gate ? .7 : 1); { const o = this.outK; this.water = Math.min(1, this.water + FLOOD * (this.plans.gate ? .8 : 1) * o); this.flCd *= 1 - .85 * o; } this.floodN++; this.milestones.flood = 1; this.emit('flood', { s: 'horn' }); return true; },
  damStep(dt) {
    if (this.flCd > 0) this.flCd -= dt; const c = this.fwv; if (!c.st) { if (this.autoFlood && this.phase === 'night' && this.tick % 30 === 0 && this.water > .5 && this.floodWant()) this.floodGo(); return; }
    c.t += dt; if (c.st === 1) { if (c.t >= 1.5) { c.st = 2; c.t = 0; c.x = 6; this.emit('flood', { s: 'go' }); } return; }
    if (c.st === 3) { if (c.t > 5) c.st = 0; return; }
    const x0 = c.x; c.x += dt * (430 + c.t * 60); this.wp = 'flood'; this.byMe = false;
    // 浪头这一截：小的卷走，大的冲一个趔趄，往外推
    for (let i = this.n - 1; i >= 0; i--) {
      if (this.st[i]) { if (this.x[i] > x0 - 160 && this.x[i] < c.x) this.vx[i] += 900 * dt; continue; } const X = this.x[i]; if (X < x0 - 14 || X > c.x + 10) continue; const ty = this.type[i];
      if (ty > 9) { const b = this.bossOf?.(i); this.hurt(i, 900 * c.k, 'flood', 0, 0); if (b?.ch) this.bossShock(b, 4000); } else if (ty > 3) this.hurt(i, 1400 * c.k, 'flood', 240, 60); else if (rand() < .5 + .5 * c.k) this.hurt(i, 9999, 'flood', rr(260, 420), rr(20, 120)); else { this.vx[i] += 300; this.tum[i] = Math.max(this.tum[i], 1.6); }
      this.burn[i] = 0;
    }
    for (const f of this.pools) if (f.x < c.x) f.t = Math.min(f.t ?? 0, .2); this.wp = '';
    if (c.x > this.spawnX + 60) { c.st = 3; c.t = 0; this.emit('flood', { s: 'end' }); }
  },
  // 自动什么时候开：墙根堆高了，或者墙上倒下去一半
  floodWant() { return this.pile > .55 * (1 - .6 * this.outK) || this.crewDown?.() > .5; },
  // ---- 电网：铁丝网通了电 ----
  shock(i, s, dt) { const k = this.shockK(); if (!k) return; const kd = this.kd[i]; if (kd === 22) { this.slow[i] = 1.5; return; } this.hp[i] -= 46 * k * (1 + (this.plans.shock2 ? .8 : 0)) * dt; this.slow[i] *= 1 - .55 * k; if (rand() < .02 * k) this.emit('zap', { x: this.x[i], y: this.y[i] + 10, z: this.z[i] }); if (this.hp[i] <= 0) this.kill(i, 'shock'); },
  shockK() { return DON && this.plans.shock ? this.pwK('wire') : 0; },
  // 机床靠电：全开比别处快一成，断了只剩手工
  get benchPw() { return DON ? .55 + .55 * this.pwK('shop') : 1; },
  // 温室靠灯：冬天也长，看分到几成电
  get glassK() { return DON ? .35 + .85 * this.pwK('shop') : 1; },
};
