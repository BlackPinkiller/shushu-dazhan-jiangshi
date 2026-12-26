// 存档。12-26 大改以后另起一份，旧档不读（她说“存档不用适配, 这波是大改”）。只存后勤和进度，战场不存：回来从白天开始
import { subOf } from './stage.js'; import { GUN } from './arms.js'; import { SUP } from './support.js'; import { SITE, BLD } from './site.js'; import { nightLen } from './stage.js'; import { partNight } from './sim.js';
const KEYS = ['night', 'best', 'adv', 'lose2', 'lostAt', 'wall', 'playT', 'kills', 'losses', 'res', 'got', 'inv', 'iuid', 'amk', 'amo', 'frag', 'auto', 'made', 'madeN', 'jobs', 'jid', 'cur', 'cur2', 'pts', 'lackB', 'b', 'at_', 'ups', 'plots', 'twr', 'hens', 'larder', 'dishW', 'rats', 'ruid', 'mor', 'me', 'sqs', 'kn', 'stk', 'exp', 'jumped', 'clue', 'lostR', 'tripN', 'cyc', 'known1', 'newP', 'supW', 'deck', 'cd0', 'bossN', 'bossQ', 'bossK', 'foe', 'gdone', 'truck', 'truckT', 'truckL', 'handN', 'cropN', 'wx', 'autoSh', 'myAuto', 'autoSk', 'autoP', 'noSci', 'spk', 'tip'];
export const Save = {
  save() { const o = { v: 20, at: Date.now(), done: [...this.done], f: this.fslots.map(s => [s.type, s.lv]), sk: this.slots.map(s => Math.round(s.kills)), si: this.rats.filter(r => r.si !== undefined).map(r => [r.id, r.si]) }; for (const k of KEYS) if (this[k] !== undefined) o[k] = this[k]; return o; },
  load(d) {
    for (const k of KEYS) if (d[k] !== undefined && k !== 'wx') this[k] = d[k]; this.done = new Set(d.done); d.f?.forEach((q, i) => { if (this.fslots[i]) { this.fslots[i].type = q[0]; this.fslots[i].lv = q[1]; } }); d.sk?.forEach((v, i) => { if (this.slots[i]) this.slots[i].kills = v; }); this._c = null; this.inv = this.inv.filter(q => GUN[q.g] || SUP[q.g]); for (const u of this.ups) if (!BLD[u.k] && u.k !== 'wall' && u.k !== 'tower') this.ups = this.ups.filter(q => q !== u);
    this.setNight(); if (d.wx) { this.wx.L = d.wx.L || {}; this.wx.snow = d.wx.snow || 0; } this.wxRoll(); this.wxSet(); for (const r of [...this.rats, this.me]) this.regrade(r); this.supSet(); this.sync(); this.plan = null; this.replan(); this.dayLen = this.dayOf(); this.wallH = 112 + 27 * this.wall;
  },
  // 离开的时候：后勤接着干，最多八小时，城墙照驻守算。返回这段时间多了什么
  offline(sec) {
    const T = Math.min(sec, 8 * 3600); if (T < 60) return null; const was = { ...this.res }, n0 = this.rats.length, g0 = { ...this.made }, D = new Set(this.done), push = this.adv; this.adv = 0; this.quiet = 1; let t = 0; const L = nightLen(this.hourN);
    while (t < T) { const d = Math.min(20, T - t); t += d; this.cycT = (this.cycT || 0) + d; this.add1('part', partNight(this.hourN) * .5 * d / L); this.phase = this.cycT % L < L * .5 ? 'day' : 'night'; this.ecoStep(d); if (this.cycT >= L) { this.cycT -= L; this.eat(); const N = this.needAmmo(), sb = k => { const h = this.res[k]; this.res[k] = Math.max(Math.min(h, N[k]), h - N[k]); }; sb('ammo'); sb('shell'); /* 离线扣弹，留够一夜的 */ this.cycH = L / 3600; this.scoutDay(); this.ratDay(true); this.siteDay(); } }
    this.phase = 'day'; this.pt = 0; this.adv = push; this.quiet = 0; this.ev.length = 0; const got = {}; for (const k in this.res) { const v = Math.round(this.res[k] - was[k]); if (v) got[k] = v; } return { t: T, got, rats: this.rats.length - n0, done: [...this.done].filter(k => !D.has(k)), made: Object.keys(this.made).filter(k => this.made[k] > (g0[k] || 0)) };
  },
};
