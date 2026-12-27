// 集结铃（12-27 她要的：“给城墙上加一个集结铃之类的, 点一下能号召民兵让大家一起临时顶过来”）。夜里敲一下，墙下干活、歇着的鼠鼠放下手里的活，连同小营地的民兵一起爬上墙，
// 站在前排后头打半分钟再下去。自己鼠鼠拿库里闲着的轻武器，没有就用手枪；民兵拿自己的旧步枪。这半分钟后勤停一部分，上过墙的更累。只能手动敲，不替玩家敲。挂在 Sim 上用
import { SLOTS } from './arms.js'; import { heavy, atOf, clsOf } from './goods.js'; import { clamp } from './base.js';
const MIL = SLOTS.map((q, i) => q.mil ? i : -1).filter(i => i >= 0);
export const BELL = { T: 34, cd: 120, en: 10 };
export const Bell = {
  bellInit() { this.musT = 0; this.musC = 0; this.musL = []; },
  // 叫得动谁：没受伤、在家、不在墙上
  get musR() { return this.rats.filter(r => !r.hurt && !r.out && !r.rt && !this.onWall(r) && r.at !== '据点' && !this.slots.some(s => s.r === r)).sort((a, b) => this.lvOf(b, '步兵') - this.lvOf(a, '步兵') || b.hp - a.hp); },
  get milN() { return Math.min(6, Math.round(this.folk / 8)); },
  musWhy() { return this.phase !== 'night' || this.intro ? '夜晚可用' : this.musT > 0 ? '集结中' : this.musC > 0 ? '冷却中' : !this.milN && !this.musR.length ? '没有可召集的鼠鼠' : ''; },
  muster() {
    if (this.musWhy()) return false; const v = this.milN, own = this.musR.slice(0, MIL.length - v), pool = this.freeIt(q => !heavy(q.g) && !['pistol', 'fire', 'gren', 'snip'].includes(clsOf(q.g))).sort((a, b) => atOf(b.g) - atOf(a.g)), h = this.hourN, mg = ['gew98', 'leef', 'm1895', 'svt40', ...this.done].filter(id => this.know(id) && clsOf(id) === 'rifle' && atOf(id) <= h * .8 + .4).sort((a, b) => atOf(b) - atOf(a))[0];
    const L = own.map(r => ({ r, u: r.gun && !heavy(this.gid(r)) ? 0 : pool.shift()?.u || 0 })); for (let k = 0; k < v; k++) L.push({ r: this.ratNew('步兵', Math.min(6, .1 + h * .05), { mil: 1, mg: mg || 'gew98' }), u: 0 });
    const at = MIL.map(i => [Math.abs(this.slots[i].z0 + .2), i]).sort((a, b) => a[0] - b[0]); L.forEach((q, k) => { q.i = at[k][1]; const s = this.slots[q.i]; s.k0 = s.kills; s.d0 = k * .32; }); this.musL = L; this.musK = 1 - own.length / Math.max(1, this.rats.filter(r => !this.onWall(r) && !r.hurt && !r.out).length); this.musT = BELL.T; this.musC = BELL.cd; for (const r of own) r.en = Math.max(0, r.en - BELL.en);
    this.sync(); this.emit('muster', { n: own.length, v }); return true;
  },
  // 排到墙上：受了伤的、换去别处的剔掉
  musMan(S) { if (!(this.musT > 0)) return; this.musL = this.musL.filter(q => !q.r.hurt && !q.r.out && !S.some(s => s.r === q.r || s.lds.includes(q.r))); for (const q of this.musL) { const s = S[q.i]; s.r = q.r; s.du = q.u && this.itm(q.u)?.hp > 0 && !this.holder(q.u) ? q.u : 0; s.tmp = 1; } },
  musStep(dt) { if (this.musC > 0) this.musC -= dt; if (this.musT > 0 && (this.musT -= dt) <= 0) { if (this.phase === 'night' && !this.slots.some(s => s.r && !s.tmp && s.row !== 'tower')) this.musT = .5; else this.musEnd(); } },        // 墙上只剩他们了就接着顶，不到点就走,
  musEnd() { if (!this.musL.length) { this.musT = 0; return; } for (const q of this.musL) { const s = this.slots[q.i]; if (!q.r.mil) q.r.kills += Math.max(0, s.kills - (s.k0 || 0)); s.k0 = s.kills; } this.musT = 0; this.musL = []; this.sync(); this.emit('musoff', {}); },
  // 手里的活停了几成
  get workK() { return this.musT > 0 ? clamp(this.musK, 0, 1) : 1; },
};
