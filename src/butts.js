// 试枪场（2027-01-01 她要的：“新加试枪场,可以测试每个武器装备的威力”）：在真的城墙上、真的战斗里打，只有这一门炮、这一只鼠，数一分钟放倒几只。
// 进场时把正在玩的那局整个换下来（引用照留，不存不读），出来原样换回去，什么都不会少。画面在 uibutts.js；tools/power.mjs 量威力表用的也是这里的喂法
import { Sim, GUN, SUP, SUB, LANES, clamp, wallHOf } from './sim.js';
import { atOf, clsOf, jobOf, heavy, needLv, CL } from './goods.js';
import { groundRange } from './range.js'; import { tankNear } from './arms/tank.js'; import { RK } from './base.js';
import { ONLINE, siteKey } from './outposts.js';
import { FOES } from './foe.js';
import { KD, KDN } from './foe2.js';
import { BKEY } from './bossact.js';
import { spawn, boss } from './debugSim.js';

const rnd = Math.random;
export const SEC = 60, VOL = 26;        // 枪炮打一分钟；支援叫一次，看二十六秒
/* ---------- 喂丧尸、记伤害（跟 tools/power.mjs 共用） ---------- */
// 一直补：平时一千六百只，新来的从远处来；每四秒一只大的
export function feed(s, big, first) {
  let al = 0; for (let i = 0; i < s.n; i++) if (!s.st[i]) al++;
  while (al < 1600 && s.n < 5200) { const i = s.add(rnd() < .15 ? 1 : 0, first ? 60 + rnd() * 1500 : 1150 + rnd() * 500, (rnd() * LANES) | 0); if (i < 0) break; s.sp[i] *= 1.9; al++; }
  if (big.t-- <= 0) { big.t = 16; let c = 0; for (let i = 0; i < s.n; i++) if (!s.st[i] && (s.type[i] === 2 || s.type[i] === 4)) c++; if (c < 14) { const i = s.add(big.k++ & 1 ? 4 : 2, 900 + rnd() * 300, (rnd() * LANES) | 0); if (i >= 0) big.m.set(s.id[i], [s.mhp[i], s.hp[i]]); } }
}
export const mark = (s, big) => { for (let i = 0; i < s.n; i++) { const q = big.m.get(s.id[i]); if (q) q[1] = s.st[i] ? 0 : Math.max(0, s.hp[i]); } }, hurt = big => { let t = 0; for (const [m, h] of big.m.values()) t += m - h; return t; };
// 固定武器单独测的时候没有步兵清墙根。穿过盲区的活靶移回路上，不算击杀，保持来敌密度
export const keep = (s, blind = 0, back = 1200, span = 300) => {
  s.over = 0;
  for (let i = 0; i < s.n; i++) if (!s.st[i] && (s.x[i] < 40 && s.y[i] > s.wallH * .75 || s.x[i] < blind && s.y[i] < 40)) { s.x[i] = s.ax[i] = back + rnd() * span; s.y[i] = s.ay[i] = 12; }
};

// 据点自己的机关（钢水、潮水、开闸、电网）都停下，打死的才全是这一样武器的
export const calm = s => { s.autoPour = s.kiln = s.ladle = s.slag = 0; s.autoFlood = 0; s.water = 1; s.pw = { ...s.pw, wire: 0 }; s.tdN = s.night; s.tdV = .5; };

// 架着的炮打不着墙根那一截，从那儿清走。炮塔、激光炮的炮管压到头才够得着的地方算起，不然全挤在死角里，路上反而没人可打
export const blindOf = (s, id, am, K) => { const g = GUN[id]; if (!g || !heavy(id)) return 0; return g.cl === 'tank' || g.line === 'laser' ? tankNear(g, s.wallH, RK) + 20 : Math.max(0, groundRange(s, g, g.ammo[am], K).near - 70); };

/* ---------- 换局 ---------- */
// 画面、碰撞线程都拿着原来那个实例和那块内存，所以实例不换，只换里头的东西
const KEEP = new Set(['B', 'X', 'cols', 'own', 'twin', 'bruteHit', 'capM', 'capD', 'spawnX', 'viewR', 'uid', 'freed']);
function swap(s, next) {
  s.reap(); for (let i = s.n - 1; i >= 0; i--) s.del(i);
  const old = {}; for (const k of Object.keys(s)) if (!KEEP.has(k) && !ArrayBuffer.isView(s[k])) { old[k] = s[k]; delete s[k]; }
  for (const k of Object.keys(next)) if (!(k in s)) s[k] = next[k];
  for (const k of ['cs', 'top']) s[k].fill(0);
  s.trod.fill(0); s.setCap(); s.mySync(); s.ev.length = 0; return old;
}
// 靶场：同一座城墙、同样的营地，人和家当清空，今晚不下雨，永远不天亮
function pitch(src) {
  const s = new Sim(); s.load(JSON.parse(JSON.stringify(src.save())));
  for (const q of s.sqs) Object.assign(q, { st: 'home', G: null, res: null, ids: [], auto: 0 });
  for (const q of s.fslots) Object.assign(q, { type: null, lv: 0 });
  for (const k of ['rats', 'inv', 'guests', 'ups', 'jobs', 'deck', 'bossQ', 'lostL']) s[k] = [];
  s.cur = s.cur2 = s.clue = null; s.sup = {}; s.supW = {}; s.gunK = {}; s.folk = s.folkQ = 0; s.slag = 0; s.autoSh = 0; s.auto = { ...s.auto, gear: 0, rot: 0, ammo: 0, fix: 0, plant: 0, act: 0 };
  s.wall = Math.max(6, s.wall); s.wallH = wallHOf(s.wall); s.me.gun = 0; s.me.am = 0; s.me.sk = [];
  s.sync(); s.startNight(); calm(s); s.mfx = {}; s.wx.L[s.night] = 'sun'; s.wx.moon = s.night; s.wxSet(); s.god = true; s.fed = s.snack = 1;
  s.queue.length = 0; s.plan.small = []; s.plan.birds = []; s.plan.el = []; s.plan.T = s.plan.tH = 1e9; s.boltQ = []; s.bell = s.horde = false; s.bossUp = true;        /* horde 一开，场上空着就会自己天亮 */ s.ev.length = 0; return s;
}

export const DIST = ['走过来', '近处', '中段', '远处'];
export class Butts {
  constructor(sim, all) {
    this.s = sim; this.all = all; this.trod = sim.trod.slice(); this.old = null; this.hist = []; this.k = 1; this.q = [];
    this.id = 'c96'; this.am = 0; this.foe = 'mix'; this.dist = 0; this.hand = 0; this.run = false;
    const p = pitch(sim); this.old = swap(sim, p); this.mount(this.id);
  }
  close() { swap(this.s, this.old); this.s.trod.set(this.trod); }
  get sup() { return !!SUP[this.id]; }
  get secs() { return this.sup ? VOL : this.q.length || this.batch ? SEC / 2 : SEC; }
  // 换一样上来。等级刚够用，重武器配齐装填手，跟量威力表一样
  mount(id, am = 0) {
    const s = this.s; this.stop(); this.id = id; this.am = am; if (!this.canHand) this.hand = 0;
    s.rats = []; s.inv = []; s.sup = {}; s.supW = {}; s.me.gun = 0; s.me.am = 0; s.planes.length = s.subs.length = 0;
    const who = (job, lv, at) => { const r = s.ratNew(job, 0, { st: [5, 5, 5], tr: [] }); for (let h = 0; h < 400 && s.lvOf(r, job) < lv; h += .1) { r.px[job] = h; s.regrade(r); } r.sk = []; r.at = at; s.rats.push(r); return r; };
    if (this.sup) { const q = SUP[id]; s.done.add(id); s.b.radio = Math.max(1, s.b.radio || 0); s.posts[siteKey(q)] = ONLINE; s.relays.track = 3; s.itNew(id, 1); s.supGet(id); s.useSup(id); s.loadFor(id).stock = 99; s.freeCd = 1; }
    else {
      const it = s.itNew(id, 1), set = r => { r.gun = it.u; r.am = am; r.amg = id; }; s.amk[id] = GUN[id].ammo.map((_, k) => k).slice(1);
      if (this.hand) { set(s.me); s.myAuto = 0; }
      else { set(who(jobOf(id), heavy(id) ? needLv(id) : 1, CL[clsOf(id)].seat)); for (let j = 0; j < (GUN[id].ld || 0); j++) who('装填', 1, '装填手'); }
    }
    s.mute0 = !this.hand; s.sync(); s.mySync(); this.top(); this.clear();
  }
  get canHand() { const g = GUN[this.id]; return !!g && !heavy(this.id) && g.kind !== 'fire'; }
  get slot() { return this.sup ? null : this.hand ? this.s.my : this.s.slots.find(q => q.r && q.g === this.id && !q.du); }
  // 弹药、燃料、水一直够；人不累
  top() { const s = this.s; for (const k of ['ammo', 'shell', 'fuel', 'steel']) if (k in s.res) s.res[k] = 1e9; if ('water' in s) s.water = Math.max(s.water || 0, .9); s.fed = s.snack = 1; for (const r of s.rats) { r.en = r.hp = 100; r.hurt = 0; } if (!this.sup && !this.slot) s.sync();        /* 让 Boss 打下去了，扶回来 */
    const q = this.slot; if (q) q.night = 0; s.plan.T = s.plan.tH = 1e9; s.queue.length = s.clr = 0; s.horde = false; }
  clear() {
    const s = this.s; for (let i = s.n - 1; i >= 0; i--) s.del(i); s.boss = null; s.bossQ.length = 0; for (const k of ['el', 'mobs', 'birds', 'hurl', 'acid', 'tops', 'gasQ', 'shells', 'pools', 'rocks']) if (s[k]) s[k].length = 0;
    s.cs.fill(0); s.top.fill(0); s.alive = s.pile = s.over = s.gone = 0;
  }
  start() { const s = this.s; this.stop(); this.clear(); s.tdN = s.night; s.tdV = s.tideV = { whale: .95, ghost: .95, haul: .05 }[this.foe] ?? .5;        /* 鲸、鬼船要有水，拖锚的要退潮 */
    this.run = true; this.f = 0; this.t = 0; this.on = 0; this.k0 = s.kills; this.sh = 0; this.big = { t: 0, k: 0, m: new Map() }; this.ttk = []; this.born = new Map(); this.wait = 0; this.done_ = null; if (!this.sup && !this.slot) this.mount(this.id, this.am), this.run = true; const q = this.slot; if (q) { s.arm && !this.hand && s.arm(q, this.id, this.am); this.bn = q.bn; } this.blind = q ? blindOf(s, this.id, this.am, q.K) : 0; s.frz = +!!this.dist; }
  stop() { if (this.run && this.t > 8) this.keepIt(); this.run = false; this.s.frz = 0; }
  // 在哪儿放：走过来的从路那头来；站着的摆在那三分之一里
  put(ty, kd) {
    const s = this.s, L = s.spawnX / 3, x = this.dist ? Math.max(70, (this.dist - 1) * L) + rnd() * (L - 60) : this.f ? s.spawnX + rnd() * 260 : 60 + rnd() * (s.spawnX - 60), i = s.add(ty, x, (rnd() * LANES) | 0); if (i >= 0 && kd) s.kdSet(i, kd); return i;
  }
  fill() {
    const s = this.s, k = this.foe, f = FOES[k];
    if (k === 'mix' && !this.dist) return feed(s, this.big, !this.f);
    if (k === 'mix' || f.c === 'n') { let al = 0; for (let i = 0; i < s.n; i++) if (!s.st[i]) al++; const top = this.dist ? 900 : 1600, kd = f && KDN[k]; while (al < top && s.n < 5200) { const i = this.put(k === 'mix' ? +(rnd() < .15) : kd ? KD[kd].base : f.ty, kd); if (i < 0) break; if (!this.dist) s.sp[i] *= 1.5; al++; } return; }
    if (f.c === 'b') { if (!s.boss && (this.wait -= .25) <= 0) { boss(s, BKEY.indexOf(k)); this.wait = 3; } return; }
    if (f.c === 'a') { if (s.birds.filter(b => b.st < 8).length < 12) spawn(s, k, 4); return; }
    let al = 0; for (let i = 0; i < s.n; i++) if (!s.st[i]) al++; while (al < 8) { const n = s.n; spawn(s, k, 1); if (s.n === n) break; if (this.dist) { const L = s.spawnX / 3; s.x[n] = s.ax[n] = Math.max(90, (this.dist - 1) * L) + rnd() * (L - 90); } al++; }
  }
  // 每走一步算一回。从打出头一发开始计时
  step() {
    const s = this.s; if (this.f % 60 === 0 || !this.run) this.top(); if (!this.run) return; const q = this.slot;
    if (this.f % 15 === 0) this.fill();
    if (this.sup && this.f === (this.dist ? 60 : 60 * 9)) { this.k0 = s.kills; this.d0 = hurt(this.big); const L = s.spawnX / 3, [X, Z] = this.mark_() || [this.dist ? (this.dist - .5) * L : 420, .47]; if (s.use(SUP[this.id].line, X, Z * 190)) this.on = 1; else this.why = s.skWhy(SUP[this.id].line) || '打不到'; }
    if (q) { if (q.bn > this.bn) { if (!this.on) { this.on = 1; this.k0 = s.kills; this.d0 = hurt(this.big); } this.sh += q.bn - this.bn; } this.bn = q.bn; if ((GUN[this.id].kind === 'fire' || GUN[this.id].line === 'laser') && !this.on && s.kills > this.k0) { this.on = 1; this.d0 = 0; } }
    if (this.f % 3 === 0) this.look();
    if (!FOES[this.foe] || FOES[this.foe].c === 'n') keep(s, this.dist ? 0 : this.blind, s.spawnX, 260);
    this.f++; if (this.on) this.t += 1 / 60; if (this.t >= this.secs) { this.keepIt(); if (this.q.length) this.next(); else if (this.batch) this.run = this.batch = false; else if (!this.sup) { const t = this.done_; this.start(); this.done_ = t; } else this.run = false; }
  }
  // 支援往哪儿落：成群的落在路中间，单只的落在它身上
  mark_() { const s = this.s, f = FOES[this.foe]; if (!f || f.c === 'n' || f.c === 'a') return null; let b = -1; for (let i = 0; i < s.n; i++) if (!s.st[i] && (s.boss?.id === s.id[i] || f.c === 'e' && (b < 0 || s.x[i] < s.x[b]))) b = i; return b < 0 ? null : [Math.max(60, s.x[b]), s.z[b]]; }
  look() {
    const s = this.s, m = this.big.m; for (let i = 0; i < s.n; i++) { const e = s.type[i] > 1 || KD[s.kd[i]]?.el || s.boss?.id === s.id[i]; if (!e) continue; const id = s.id[i]; let q = m.get(id); if (!q && !s.st[i]) { m.set(id, q = [s.mhp[i], s.hp[i]]); } if (q && !this.born.has(id) && q[1] > s.hp[i] && !s.st[i]) this.born.set(id, this.f); if (q && s.st[i] && q[1] > 0 && this.born.has(id)) this.ttk.push((this.f - this.born.get(id)) / 60); } mark(s, this.big);
    for (const b of s.birds) if (!m.has(b)) m.set(b, [b.hp, b.hp]); for (const [b, q] of m) if (typeof b === 'object') { if (!this.born.has(b) && b.hp < q[0]) this.born.set(b, this.f); if (q[1] > 0 && b.hp <= 0) this.ttk.push((this.f - this.born.get(b)) / 60); q[1] = Math.max(0, b.hp); }        // 天上的不在丧尸那张表里
  }
  get now() {
    const s = this.s, t = Math.max(.01, this.t), k = this.on ? s.kills - this.k0 : 0, d = this.on ? hurt(this.big) - (this.d0 || 0) : 0, m = this.sup ? 1 : 60 / Math.max(t, 3);
    return { id: this.id, am: this.am, foe: this.foe, dist: this.dist, hand: this.hand, t: this.t, k, km: k * m, per: this.sh ? k / this.sh : 0, sh: this.sh, dm: d * m, ttk: this.ttk.length ? this.ttk.reduce((a, b) => a + b, 0) / this.ttk.length : 0 };
  }
  // 成绩：同样的枪、弹、靶子、距离只留最近一回
  keepIt() { const r = this.now; this.done_ = r; this.hist = [r, ...this.hist.filter(q => !['id', 'am', 'foe', 'dist', 'hand'].every(k => q[k] === r[k]))].slice(0, 80); }
  // 一类从头测到尾
  all_(L) { this.q = L.slice(); this.batch = 1; this.next(); }
  next() { const [id, am] = this.q.shift(); this.run = false; this.mount(id, am); this.start(); }
}
