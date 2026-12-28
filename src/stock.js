// 库存：材料、武器（一件一件有品质和耐久）、装备和换枪、弹药。挂在 Sim 上用
import { GUN, SLOTS } from './arms.js'; import { SUP } from './support.js'; import { POWER, VOLLEY } from './power.js'; import { rand, clamp } from './base.js';
import { RKEY, CAP0, CL, clsOf, heavy, needLv, atOf, jobOf, shellGun, nameOf, QWEAR, QACC, twOk } from './goods.js'; import { SEAT } from './rats.js'; import { LAB } from './lab.js';
const DEP = [1, 2.5, 7, 18, 45];        // 仓库几级，材料能放几倍
// 一把枪打满一夜用掉几份弹药（弹药箱里数的份，不是颗）：打得快的一颗算得少，越新的枪越费
const USE = { pistol: 0, rifle: 9, smg: 9, shot: 9, lmg: 14, snip: 5, gren: 4, fire: 6, hmg: 26, aa: 1.4, mort: 1.4 };
// 离线每夜扣的弹药比实战少。按同样时长对照，目标总磨损为实战的三至五成。
const OFFLINE_WEAR = .65;
export const nightAmmo = id => USE[clsOf(id)] * (1 + atOf(id)) ** .42;
// 装满一次算几份：一夜大约真打 50 秒
const perMag = id => { const G = GUN[id]; if (G.kind === 'fire') return nightAmmo(id) * Math.min(1, (G.on + G.off) / 50); const m = Math.max(1, G.mag || 1), t = m * 60 / Math.max(1, G.rpm || 60) * (G.bst > 1 ? 1.6 : 1) + (G.rl || 0); return nightAmmo(id) * Math.min(1, t / 50); }, PM = {};
// 自动挑枪时同样的每分钟杀伤打几折：墙上冲锋枪、霰弹枪够不着远处，实打起来只剩一半上下；小队多半在屋里，轻机枪、狙击枪、榴弹施展不开
const WALLK = { smg: .55, shot: .5 }, TEAMK = { lmg: .5, snip: .6, gren: .5, rifle: .8 };
export const Stock = {
  stockInit() { this.res = Object.fromEntries(RKEY.map(k => [k, 0])); this.res.wood = 12; this.res.food = 36; this.inv = []; this.iuid = 0; this.done = new Set(['c96']); this.amk = {}; this.frag = {}; this.auto = { learn: 0, rot: 1, ammo: 1, fix: 1, plant: 1, cook: 1, dryReserve: 0, gear: 0 }; this.made = {}; this.madeN = 0; this.got = {}; },
  get depK() { return this.kin('depot').reduce((a, q) => a + DEP[this.bLv(q)] - 1, 1); }, capR(k) { return Math.round(CAP0[k] * this.storageK(k)); },
  storageK(k) { const capacity = this.depK + this.kin('depot').reduce((v, q) => v + (DEP[this.bLv(q)] - 1) * ((k === 'build' || k === 'fuel') && this.modOn('pack', q) ? .5 : k === 'food' && this.modOn('cold', q) ? .5 : (k === 'ammo' || k === 'shell') && this.modOn('stack', q) ? .5 : (k === 'wood' || k === 'part') && this.modOn('rack', q) ? .35 : 0), 0); return k === 'wood' && this.modCount('lumber') ? capacity * 1.25 : capacity; },
  amountOf(k) { return k === 'food' ? this.res.food + this.dishSum : this.res[k]; },
  // 进账：放不下的就丢了，返回真放进去多少
  add1(k, n) { if (!(n > 0)) return 0; const c = this.capR(k), v = Math.min(n, Math.max(0, c - this.amountOf(k))); this.res[k] += v; this.got[k] = (this.got[k] || 0) + v; return v; },
  can(c) { for (const k in c) if (this.amountOf(k) + 1e-8 < c[k]) return false; return true; }, lackOf(c) { return Object.keys(c).find(k => this.amountOf(k) + 1e-8 < c[k]) || ''; },
  pay(c, n = 1) { for (const k in c) { if (k === 'food') this.packFood(c[k] * n); else this.res[k] = Math.max(0, this.res[k] - c[k] * n); } },
  know(id) { return this.done.has(id); }, unlock(id) { if (this.done.has(id)) return false; this.done.add(id); delete this.frag[id]; this.emit('done', { id }); return true; },
  // 图纸拼起来：坏的拆一件算四成，好的七成，一张图纸正好
  fragAdd(id, v) { if (this.know(id)) return 0; this.frag[id] = Math.min(1, (this.frag[id] || 0) + v); if (this.frag[id] > .995) this.unlock(id); return v; },
  // ---- 一件件的武器 ----
  itm(u) { return u ? this.inv.find(q => q.u === u) || null : null; },
  itNew(g, q = 1, o = {}) { const it = { u: ++this.iuid, g, q, hp: 100, ...o }; this.inv.push(it); return it; },
  gid(r) { return r.mg || this.itm(r.gun)?.g || 'c96'; }, sid(r) { return this.itm(r.side)?.g || 'c96'; },
  holder(u) { return this.rats.find(r => r.gun === u || r.side === u) || (this.me.gun === u || this.me.side === u ? this.me : null); },
  sqHas(u) { return this.sqs?.some(q => q.st === 'out' && q.items?.includes(u)); },
  freeIt(f) { const use = new Set(); for (const r of [...this.rats, this.me]) { use.add(r.gun); use.add(r.side); } return this.inv.filter(q => q.hp > 0 && !use.has(q.u) && !q.fx && (typeof f === 'function' ? f(q) : q.g === f)); },
  ownN(id) { return this.inv.filter(q => q.g === id && q.hp > 0).length; }, brokeN(id) { return this.inv.filter(q => q.g === id && q.hp <= 0).length; },
  // 这件枪在这只手里值多少：威力、练没练过、品质
  // 写给人看的每分钟杀伤：枪炮取已经解锁的弹药里最高的（给了 k 就只看那一种），支援是一次杀伤摊到冷却时间里
  perMin(id, k = -1) { const V = VOLLEY[id], P = POWER[id]; return V ? V[0] * 60 / this.cdOf(id) : !P ? 0 : k >= 0 ? P[k]?.[1] || 0 : Math.max(...P.map((q, i) => this.amHas(id, i) ? q[1] : 0)); },
  pw1(id, k = 0, team = 0) { const c = clsOf(id), P = c === 'pistol' ? null : POWER[id]; return P ? (P[k]?.[1] ?? P[0]?.[1] ?? 1) * ((team ? TEAMK : WALLK)[c] || 1) : c === 'pistol' ? 1 : 2; },
  worthIt(r, it) { return this.pw1(it.g, 0, r.at === '探索队') * Math.max(.2, 1 - .11 * Math.max(0, needLv(it.g) - this.lvOf(r, jobOf(it.g)))) * (1 + QACC[it.q]) * (.6 + .4 * Math.min(1, it.hp / 50)); },
  seatFits(k, id) { const c = clsOf(id); return k === '机枪位' ? c === 'hmg' : k === '防空位' ? c === 'aa' : k === '后排' ? c === 'mort' : !heavy(id); },
  bestFor(r, k) { let b = null, bs = 0; for (const it of this.freeIt(q => this.seatFits(k, q.g) && clsOf(q.g) !== 'pistol')) { const c = clsOf(it.g); let v = this.worthIt(r, it); if (!heavy(it.g)) { if (r.job && jobOf(it.g) === r.job) v *= 1.5; if (c === 'fire' || c === 'gren') v *= .55 + .45 * (this.lvOf(r, jobOf(it.g)) > 1); } if (it.u === r.fav) v *= 3; if (v > bs) { bs = v; b = it; } } return b; },
  // 换了岗位，手里的家伙跟着换：重武器留在墙上，轻武器自己带着；没枪的自动去库里挑一把
  stow(r, k) { const h = this.itm(r.gun), hv = h && heavy(h.g); if (hv && !this.seatFits(k, h.g)) { r.gun = r.side; r.side = 0; } const w = ['机枪位', '防空位', '后排'].includes(k); if (w) { const it = this.itm(r.gun); if (!it || !this.seatFits(k, it.g)) { const b = this.bestFor(r, k); if (b) { if (it) r.side = r.gun; r.gun = b.u; } } if (!r.side && r.gun && heavy(this.gid(r))) { const b = this.auto.gear && this.bestFor(r, '前排'); if (b && this.rats.length > 8) r.side = b.u; } } else if (k === '前排' || k === '探索队') { if (!r.gun && this.auto.gear) { const b = this.bestFor(r, k); if (b) r.gun = b.u; } } else if (k !== '休息' && r.gun && this.auto.gear && !r.keep) { r.fav = r.gun; r.gun = 0; } r.am = this.bestAm(r); },
  // 给这只换上这一件；别人拿着的就对换
  equip(r, u, side = 0) { const it = this.itm(u); if (!it || it.hp <= 0 || r.out) return false; const id = it.g, o = this.holder(u), hv = heavy(id);
    if (SUP[id] || side && hv || r.me && !twOk(id)) return false;
    const seat = clsOf(id) === 'hmg' ? '机枪位' : clsOf(id) === 'aa' ? '防空位' : '后排';
    if (hv && (r.hurt || r.at === '工地' || !this.seatCap(seat))) return false;
    if (hv && r.at !== seat && this.staff(seat).filter(q => this.busyAt(q)).length >= this.seatCap(seat)) return false;
    if (o === r && (side ? r.side : r.gun) === u) return false; if (o?.out) return false;
    if (o && o !== r) { const mine = side ? r.side : r.gun, back = this.itm(mine); if (o.gun === u) o.gun = back && (o.me ? twOk(back.g) : !heavy(back.g) || this.seatFits(o.at, back.g)) ? mine : 0; else o.side = back && !heavy(back.g) ? mine : 0; if ((side ? r.side : r.gun) === (o.gun || o.side)) { if (side) r.side = 0; else r.gun = 0; } } else if (o === r) { if (r.gun === u) r.gun = 0; else r.side = 0; }
    if (side) r.side = u; else if (hv) { const k = seat; if (r.at !== k) { const L = this.seated(k); if (this.staff(k).length >= this.seatCap(k)) { const q = o && o !== r && o.at === k ? o : L.sort((a, b) => this.lvOf(a, jobOf(id)) - this.lvOf(b, jobOf(id)))[0]; q.at = '休息'; if (heavy(this.gid(q))) { q.gun = q.side; q.side = 0; } } r.bk = ''; r.at = k; } const was = this.itm(r.gun); if (was && !heavy(was.g)) r.side = r.gun; r.gun = u; } else { if (r.gun && heavy(this.gid(r))) r.at = '前排'; r.gun = u; if (!r.me && SEAT[r.at][0] === '后勤' && r.at !== '休息') r.keep = 1; }
    r.fav = u; r.am = this.bestAm(r); this.sync(); this.emit('gear', { id: r.id, g: id }); return true; },
  unequip(r, side = 0) { if (r.out) return; if (side) r.side = 0; else { r.gun = heavy(this.gid(r)) ? r.side : 0; if (r.gun === r.side) r.side = 0; } r.am = 0; this.sync(); },
  swapGun(a, b) { const g = a.gun; if (g && !heavy(this.gid(a)) && !b.gun) { b.gun = g; a.gun = 0; b.am = this.bestAm(b); } else if (g && heavy(this.gid(a))) { a.gun = a.side; a.side = 0; if (b.gun) b.side = b.gun; b.gun = g; b.am = this.bestAm(b); } },
  // 自动装备（12-27 她说“生产出来的武器不要自动装备”，默认关，自动规则里能开）。开着时早晚各一回：空着手的去库里拿，好的换差的。关着时只有派去守重武器位才跟着架上库里那挺
  gearDay() { if (!this.auto.gear) return; for (const r of this.rats) if (!r.hurt && !r.out && !r.lock && (this.onWall(r) || r.at === '探索队') && r.at !== '装填手') { const b = this.bestFor(r, r.at); if (!b) continue; const it = this.itm(r.gun); if (!it || !this.seatFits(r.at, it.g) || this.worthIt(r, b) > this.worthIt(r, it) * 1.25) { if (it && !heavy(it.g) && heavy(b.g)) r.side = r.gun; r.gun = b.u; r.am = this.bestAm(r); } } this.sync(); },
  // 架上这把枪；keep 是临时换手，不动别的
  arm(s, id, am = 0, keep = 0) { const g = GUN[id]; s.g = id; s.G = g; s.type = g.line; s.am = g.ammo[am] ? am : 0; if (!keep) { s.x = s.mil ? -58 : s.row === 'front' && !heavy(id) ? -38 : g.x; s.lt = heavy(id) || s.mil ? 0 : 1; s.main = null; s.cooling = 0; s.hot = 0; s.dry = 0; s.sp1 = 0; s.jam = 0; if (heavy(id)) { s.z = s.z0; s.zt = s.z0; } } this.idle(s); s.mag = g.mag || 0; },
  idle(s) { Object.assign(s, { cd: 1, aim: -.2, aimT: -.2, rec: 0, cyc: 1, on: 0, heat: 0, pin: 0, dir: 1, tid: -1, ti: -1, tb: null, rl: 0, bn: 0, ft: 0, gc: null, tk: 0, wt: 0, tg: null, nb: 0, act: '', actT: 0 }); if (s.G) s.mag = s.G.mag || 0; },
  // ---- 弹药 ----
  amHas(id, k) { return !k || (this.amk[id] || []).includes(k); }, amN(id) { return this.res[shellGun(id) ? 'shell' : 'ammo']; },
  bestAm(r) { const id = this.gid(r); return r.am && this.amHas(id, r.am) && r.amg === id ? r.am : 0; },
  setAm(r, k) { const id = this.gid(r); if (!GUN[id].ammo[k] || !this.amHas(id, k)) return false; r.am = k; r.amg = id; this.sync(); return true; },
  // 装一次弹：扣库存，磨枪。没弹返回 false；特殊弹跟普通弹扣同一份
  feed(s) {
    const id = s.g, it = s.it, r = s.r, K = s.K; if (clsOf(id) === 'pistol') return true; if (s.sp1) { s.am = s.sp0; s.sp1 = 0; } const v = (PM[id] ??= perMag(id)) * (1 - (K.save || 0) * .5) * (K.fx?.thrifty ? .9 : 1) * (this.meK?.amall ? .9 : 1), k = shellGun(id) ? 'shell' : 'ammo', w = k === 'shell' && this.shellSave ? .9 : 1; if (this.res[k] < v * w) { s.dry = 1; return false; } this.res[k] -= v * w; s.dry = 0; this.usedA = (this.usedA || 0) + v;
    if (it) { this.wearGun(it, K.fx, v / nightAmmo(id)); if (rand() < (it.hp < 30 ? .12 : [.05, .025, .012, .006, .002][it.q]) * K.jam * (it.hp < 60 ? 1.6 : 1)) { s.jam = 2.2; this.emit('jam', { i: s.i }); } }
    if (K.lf?.spec && rand() < K.lf.spec) { const L = GUN[id].ammo.map((q, k) => k).filter(k => k && k !== s.am && !GUN[id].ammo[k].lum); if (L.length) { s.sp0 = s.am; s.am = L[(rand() * L.length) | 0]; s.sp1 = 1; } }        // 挑选弹药：这一匣是特种弹，打完换回来
    return true;
  },
  wearGun(it, fx, nights) {
    const rust = 1 - (fx?.rust || 0) - (it.sp === 'rust' ? .3 : 0);
    it.hp = Math.max(1, it.hp - 1.15 * nights * QWEAR[it.q] * Math.max(.3, rust));
  },
  // 几夜的弹药够不够（自动补用）
  needAmmo(guns) {
    const need = { ammo: 0, shell: 0 };
    for (const r of [...this.rats, this.me]) {
      if ((!this.onWall(r) && !r.me) || r.at === '装填手') continue;
      const id = this.gid(r), v = nightAmmo(id), k = shellGun(id) ? 'shell' : 'ammo';
      need[k] += v;
      if (guns && v > 0) guns.push({ r, k });
    }
    return need;
  },
  offlineAmmo() {
    // 枪弹和炮弹各留一夜。只按实际耗弹比例磨损，缺弹不影响零件收益。
    const guns = [], need = this.needAmmo(guns), used = {};
    for (const k of ['ammo', 'shell']) {
      const n = Math.min(need[k], Math.max(0, this.res[k] - need[k]));
      this.res[k] -= n;
      used[k] = need[k] ? n / need[k] : 0;
    }
    for (const { r, k } of guns) {
      const it = this.itm(r.gun);
      if (used[k] && it && !it.fx && it.hp > 0) this.wearGun(it, this.fx(r), OFFLINE_WEAR * used[k]);
    }
  },
  // 能用的：自带的，和研究过的特殊弹
  ammoOf(id) { return GUN[id].ammo.map((q, k) => ({ q, k, ok: this.amHas(id, k) })); },
};
