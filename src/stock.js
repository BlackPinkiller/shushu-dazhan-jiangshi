// 库存：材料、武器（一件一件有品质和耐久）、装备和换枪、弹药。挂在 Sim 上用
import { BATTERY, fireBias, processCost } from './ordnance.js';
import { GUN, SLOTS } from './arms.js'; import { SUP } from './support.js'; import { POWER, VOLLEY } from './power.js'; import { rand, clamp } from './base.js';
import { RKEY, CAP0, CL, clsOf, heavy, needLv, atOf, jobOf, shellGun, nameOf, QWEAR, QACC, twOk } from './goods.js'; import { SEAT } from './rats.js'; import { MAPID } from './realm.js'; import { LAB } from './lab.js';
const DEP = [1, 2.5, 7, 18, 45];        // 仓库几级，材料能放几倍
// 换弹只改变动作与弹种。库存以份为单位，防守的每一发在出膛前结算。
const USE = { pistol:0, rifle:9, smg:9, shot:9, lmg:14, snip:5, gren:4, fire:6 };
export const nightAmmo = id => BATTERY[id]?.[1] ?? USE[clsOf(id)] * (1 + atOf(id)) ** .42;
const PER = {};
function shotCost(id) {
  if (BATTERY[id]) return nightAmmo(id)/BATTERY[id][0];
  const g=GUN[id], m=Math.max(1,g.mag||1);
  const interval=m*60/Math.max(1,g.rpm||60)*(g.bst>1?1.6:1)+(g.rl||0);
  return nightAmmo(id)*Math.min(1,interval/50)/m;
}
// 自动挑枪时同样的每分钟杀伤打几折：墙上冲锋枪、霰弹枪够不着远处，实打起来只剩一半上下；小队多半在屋里，轻机枪、狙击枪、榴弹施展不开
const WALLK = { smg: .55, shot: .5 }, TEAMK = { lmg: .5, snip: .6, gren: .5, rifle: .8 };
export const Stock = {
  stockInit() { this.usedN = { ammo: 0, shell: 0 }; this.usedAvg = null; this.res = Object.fromEntries(RKEY.map(k => [k, 0])); this.res.wood = 12; this.res.food = 36; this.inv = []; this.iuid = 0; this.done = new Set(['c96']); this.amk = {}; this.frag = {}; this.auto = { learn: 0, rot: 1, ammo: 1, fix: 1, plant: 1, cook: 1, dryReserve: 0, gear: 0 }; this.made = {}; this.madeN = 0; this.got = {}; },
  get depK() { return this.kin('depot').reduce((a, q) => a + DEP[this.bLv(q)] - 1, MAPID === 'bay' ? 1 : 10); }, capR(k) { return Math.round(CAP0[k] * this.storageK(k)); },
  storageK(k) { const capacity = this.depK + this.kin('depot').reduce((v, q) => v + (DEP[this.bLv(q)] - 1) * ((k === 'build' || k === 'fuel') && this.modOn('pack', q) ? .5 : k === 'food' && this.modOn('cold', q) ? .5 : (k === 'ammo' || k === 'shell') && this.modOn('stack', q) ? .5 : (k === 'wood' || k === 'part') && this.modOn('rack', q) ? .35 : 0), 0); return k === 'wood' && this.modCount('lumber') ? capacity * 1.25 : capacity; },
  amountOf(k) { return k === 'food' ? this.res.food + this.dishSum : this.res[k]; },
  // 进账：放不下的就丢了，返回真放进去多少
  add1(k, n) { if (!(n > 0)) return 0; const c = this.capR(k), v = Math.min(n, Math.max(0, c - this.amountOf(k))); this.res[k] += v; this.got[k] = (this.got[k] || 0) + v; return v; },
  can(c) { for (const k in c) if (this.amountOf(k) + 1e-8 < c[k]) return false; return true; }, lackOf(c) { return Object.keys(c).find(k => this.amountOf(k) + 1e-8 < c[k]) || ''; },
  pay(c, n = 1) { for (const k in c) { if (k === 'food') this.packFood(c[k] * n); else this.res[k] = Math.max(0, this.res[k] - c[k] * n); } },
  know(id) { return this.done.has(id); }, unlock(id) { if (this.done.has(id)) return false; this.done.add(id); delete this.frag[id];
    if(this.relays?.pending)delete this.relays.pending[id];
    this.emit('done', { id }); return true; },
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
  // 重武器跟着岗位走：不在能架它的岗位上就放回武器库，随身的那把只能是轻武器。养伤的不动，他的炮等着换班的接
  dropHeavy(r, k = r.at) { const g = this.gid(r), d = this.itm(r.side); if (d && heavy(d.g)) r.side = 0; if (r.gun && heavy(g) && !this.seatFits(k, g)) { r.gun = r.side; r.side = 0; } },
  // 换了岗位，手里的家伙跟着换：重武器留在墙上，轻武器自己带着；没枪的自动去库里挑一把
  stow(r, k) { this.dropHeavy(r, k); const w = ['机枪位', '防空位', '后排'].includes(k); if (w) { const it = this.itm(r.gun); if (!it || !this.seatFits(k, it.g)) { const b = this.bestFor(r, k); if (b) { if (it) r.side = r.gun; r.gun = b.u; } } if (!r.side && r.gun && heavy(this.gid(r))) { const b = this.auto.gear && this.bestFor(r, '前排'); if (b && this.rats.length > 8) r.side = b.u; } } else if (k === '前排' || k === '探索队') { if (!r.gun && this.auto.gear) { const b = this.bestFor(r, k); if (b) r.gun = b.u; } } else if (k !== '休息' && r.gun && this.auto.gear && !r.keep) { r.fav = r.gun; r.gun = 0; } r.am = this.bestAm(r); },
  // 给这只换上这一件；别人拿着的就对换
  equip(r, u, side = 0) { const it = this.itm(u); if (!it || it.hp <= 0 || r.out) return false; const id = it.g, o = this.holder(u), hv = heavy(id);
    if (SUP[id] || side && hv || r.me && !twOk(id)) return false;
    const seat = clsOf(id) === 'hmg' ? '机枪位' : clsOf(id) === 'aa' ? '防空位' : '后排';
    if (hv && (r.hurt || r.at === '工地' || !this.seatCap(seat))) return false;
    if (hv && r.at !== seat && this.staff(seat).filter(q => this.busyAt(q)).length >= this.seatCap(seat)) return false;
    if (o === r && (side ? r.side : r.gun) === u) return false; if (o?.out) return false; const og = o?.hurt && !o.g0 && [o.gun || 0, o.side || 0];        // 伤员的枪给了替他站岗的，先记着是他的
    if (o && o !== r) { const mine = side ? r.side : r.gun, back = this.itm(mine); if (o.gun === u) o.gun = back && (o.me ? twOk(back.g) : !heavy(back.g) || this.seatFits(o.at, back.g)) ? mine : 0; else o.side = back && !heavy(back.g) ? mine : 0; if ((side ? r.side : r.gun) === (o.gun || o.side)) { if (side) r.side = 0; else r.gun = 0; } } else if (o === r) { if (r.gun === u) r.gun = 0; else r.side = 0; }
    if (side) r.side = u; else if (hv) { const k = seat; if (r.at !== k) { if (r.sub) this.unsub(r); const home = r.at, L = this.seated(k); if (this.staff(k).length >= this.seatCap(k)) { const q = o && o !== r && o.at === k ? o : L.sort((a, b) => this.lvOf(a, jobOf(id)) - this.lvOf(b, jobOf(id)))[0]; if (q.sub) this.unsub(q); q.at = '休息'; if (heavy(this.gid(q))) { q.gun = q.side; q.side = 0; } } const w = this.claim(k, r); r.bk = ''; r.at = k; if (w) { const p = this.standOf(w); w.g0 ||= w === o && og || [w.gun || 0, w.side || 0]; r.sub = w.id; if (p) this.subOff(p); r.sb = home; r.g0 = [r.gun || 0, r.side || 0]; } } const was = this.itm(r.gun); if (was && !heavy(was.g)) r.side = r.gun; r.gun = u; } else { if (r.gun && heavy(this.gid(r))) { if (r.sub) this.unsub(r); r.at = '前排'; } if (r.g0) r.g0 = heavy(this.itm(r.g0[0])?.g) ? [r.g0[0], u] : [u, r.g0[1]]; r.gun = u; if (!r.me && SEAT[r.at][0] === '后勤' && r.at !== '休息') r.keep = 1; }
    r.fav = u; r.am = this.bestAm(r); this.sync(); this.emit('gear', { id: r.id, g: id }); return true; },
  unequip(r, side = 0) { if (r.out) return; if (side) r.side = 0; else { r.gun = heavy(this.gid(r)) ? r.side : 0; if (r.gun === r.side) r.side = 0; } r.am = 0; this.sync(); },
  swapGun(a, b) { const g = a.gun; if (g && !heavy(this.gid(a)) && !b.gun) { b.gun = g; a.gun = 0; b.am = this.bestAm(b); } else if (g && heavy(this.gid(a))) { a.gun = a.side; a.side = 0; if (b.gun) b.side = heavy(this.gid(b)) ? 0 : b.gun; b.gun = g; b.am = this.bestAm(b); } },
  // 自动装备（12-27 她说“生产出来的武器不要自动装备”，默认关，自动规则里能开）。开着时早晚各一回：空着手的去库里拿，好的换差的。关着时只有派去守重武器位才跟着架上库里那挺
  gearDay() { if (!this.auto.gear) return; for (const r of this.rats) if (!r.hurt && !r.out && !r.lock && (this.onWall(r) || r.at === '探索队') && r.at !== '装填手') { const b = this.bestFor(r, r.at); if (!b) continue; const it = this.itm(r.gun); if (!it || !this.seatFits(r.at, it.g) || this.worthIt(r, b) > this.worthIt(r, it) * 1.25) { if (it && !heavy(it.g) && heavy(b.g)) r.side = r.gun; r.gun = b.u; r.am = this.bestAm(r); } } this.sync(); },
  // 架上这把枪；keep 是临时换手，不动别的
  arm(s, id, am = 0, keep = 0) { const g = GUN[id]; s.g = id; s.G = g; s.type = g.line; s.am = g.ammo[am] ? am : 0; if (!keep) { s.x = s.mil ? -58 : s.row === 'front' && !heavy(id) ? -38 : g.x; s.lt = heavy(id) || s.mil ? 0 : 1; s.main = null; s.cooling = 0; s.hot = 0; s.dry = 0; s.sp1 = 0; s.jam = 0; if (heavy(id)) { s.z = s.z0; s.zt = s.z0; } } this.idle(s); s.mag = g.mag || 0; },
  idle(s) { Object.assign(s, { dry: 0, readyUntil: 0, cd: 1, aim: -.2, aimT: -.2, rec: 0, cyc: 1, on: 0, heat: 0, pin: 0, dir: 1, tid: -1, ti: -1, tb: null, rl: 0, bn: 0, ft: 0, gc: null, tk: 0, wt: 0, tg: null, nb: 0, act: '', actT: 0 }); if (s.G) s.mag = s.G.mag || 0; },
  // ---- 弹药 ----
  amHas(id, k) { return !k || (this.amk[id] || []).includes(k); }, amN(id) { return this.res[shellGun(id) ? 'shell' : 'ammo']; },
  bestAm(r) { const id = this.gid(r); return r.am && this.amHas(id, r.am) && r.amg === id ? r.am : 0; },
  setAm(r, k) { const id = this.gid(r); if (!GUN[id].ammo[k] || !this.amHas(id, k)) return false; r.am = k; r.amg = id; this.sync(); return true; },
  // 射手自己的省弹技能、指挥官和研究所的减耗只应用一次。
  supplyK(id,K) {
    return (BATTERY[id]?processCost(this,id):1) * (1-Math.min(.5,K?.fx?.ammo||0))
      * (1-(this.meK?.amall||0));
  },
  roundCost(s) {
    if(s.G.kind==='fire')return nightAmmo(s.g)*this.supplyK(s.g,s.K)/3000;
    return (PER[s.g] ??= shotCost(s.g))*this.supplyK(s.g,s.K);
  },
  hasRound(s) {
    return this.amN(s.g)+1e-9>=this.roundCost(s);
  },
  expend(s,seconds=0) {
    const id=s.g;
    if (clsOf(id)==='pistol') return true;
    const k=shellGun(id)?'shell':'ammo', b=BATTERY[id];
    const share=seconds ? seconds/50 : b ? 1/b[0] : (PER[id]??=shotCost(id))/nightAmmo(id);
    const v=nightAmmo(id)*share*this.supplyK(id,s.K);
    if(this.res[k]+1e-9<v){s.dry=1;s.on=0;return false}
    s.dry=0;
    if(!s.K.save || rand()>=s.K.save){
      this.res[k]=Math.max(0,this.res[k]-v);
      this.usedA=(this.usedA||0)+v;
      this.usedN[k]+=v;
    }
    if(s.it)this.wearGun(s.it,s.K.fx,share,s.K.lf?.ldrust);
    return true;
  },
  feed(s) {
    const id=s.g,it=s.it,K=s.K;
    if(clsOf(id)==='pistol')return true;
    if(!this.hasRound(s)){s.dry=1;return false}
    s.dry=0;
    if(s.sp1){s.am=s.sp0;s.sp1=0}
    if(it && rand()<(it.hp<30 ? .12 : [.05,.025,.012,.006,.002][it.q])*K.jam*(it.hp<60?1.6:1)){
      s.jam=2.2;this.emit('jam',{i:s.i});
    }
    if(K.lf?.spec && rand()<K.lf.spec){
      const L=GUN[id].ammo.map((q,k)=>k).filter(k=>k&&!GUN[id].ammo[k].lum);
      if(L.length){s.sp0=s.am;s.am=L[Math.floor(rand()*L.length)];s.sp1=1}
    }
    return true;
  },
  wearGun(it, fx, nights, care = 0) {
    const rust = 1 - (fx?.rust || 0) - care - (it.sp === 'rust' ? .3 : 0);
    it.hp = Math.max(1, it.hp - 1.15 * nights * (BATTERY[it.g] && this.plans.hoist ? .75 : 1) * QWEAR[it.q] * Math.max(.3, rust));
  },
  // 一鼠双炮的副炮也消耗库存，临时切副武器不改变驻守备量。
  needAmmo(guns) {
    const need={ammo:0,shell:0}, seen=new Set();
    const add=(r,it,K)=>{
      if(!it||it.hp<=0||!GUN[it.g]||seen.has(it.u))return;
      seen.add(it.u);
      const id=it.g,k=shellGun(id)?'shell':'ammo',fx=this.fx(r);
      const duty=BATTERY[id]?fireBias(fx):1;
      const v=nightAmmo(id)*this.supplyK(id,K||{fx})*duty*(1-Math.min(.8,K?.save??0));
      need[k]+=v;
      if(guns&&v>0)guns.push({it,fx,k,duty,v});
    };
    for(const r of [...this.rats,this.me]){
      if(!r.me&&!this.onWall(r)||r.at==='装填手')continue;
      const s=r.me?this.my:this.slots.find(o=>o.r===r&&!o.du);
      add(r,this.itm(r.gun),s?.main?.K||s?.K);
    }
    for(const s of this.slots)if(s.du&&!s.tmp&&s.r)add(s.r,this.itm(s.du),s.K);
    return need;
  },
  // 照枪估的是平常的打法，后期尸潮长、防空炮打个不停，真用掉的能到两三倍。拿最近几夜真用掉的顶上，最多信到估数的五倍
  supplyNeed() {
    const need=this.needAmmo();
    for(const k in need)if(need[k]>0)need[k]=Math.max(need[k],Math.min(this.usedAvg?.[k]||0,need[k]*5));
    return need;
  },
  usedDay() {
    const u=this.usedN; if(!(u.ammo+u.shell>0))return;
    // 回收弹壳：几只装填手会这个就多收几份，最多两成
    const back=Math.min(.2,this.sumFx('装填手','brass')); if(back)for(const k in u)this.add1(k,u[k]*back);
    const a=this.usedAvg||={ammo:0,shell:0};
    for(const k in u)a[k]=a[k]?a[k]*.6+u[k]*.4:u[k];
    this.usedN={ammo:0,shell:0};
  },
  offlineAmmo() {
    // 离线只驻守。重武器压缩零散交火，留出下一夜的全额备弹，弹药不足按比例磨损。
    const guns=[],spare=this.supplyNeed(),need=(this.needAmmo(guns),spare),used={};
    for(const k of ['ammo','shell']){
      const patrol=guns.reduce((v,g)=>v+(g.k===k ? g.v*(BATTERY[g.it.g]?0.55:1) : 0),0);
      const n=Math.min(patrol,Math.max(0,this.res[k]-need[k]));
      this.res[k]-=n;
      used[k]=patrol?n/patrol:0;
    }
    for(const {it,fx,k,duty} of guns)if(used[k]&&!it.fx)this.wearGun(it,fx,.65*duty*used[k]*(BATTERY[it.g]?0.55:1));
  },
  // 能用的：自带的，和研究过的特殊弹
  ammoOf(id) { return GUN[id].ammo.map((q, k) => ({ q, k, ok: this.amHas(id, k) })); },
};
