// 自动探索（12-29 她点头的）：每支小队一个开关，照上一趟的地点、队员、补给再去一次，在线、离线同一套。
// 只跑熟悉的地方，只带普通物资。图纸、武器、大批物资、幸存者要手动派才有（scout.js 里认 G.auto）：离线八小时是一百到两百多夜，都给的话阶段就冲掉了
import { REST } from './base.js'; import { PLACE, room, load } from './scout.js'; import { SELL } from './trade.js';
const ENERGY = 40, HEALTH = 60, LEFT = .4, DAYS = 1;        // 精力、生命要养到多少；那地方至少还剩几成；口粮留几天
// 自动的只拣顺手的，收获是手动的一半，罐头肉、调料再减一半（scout.js 的 haulOf）。不减的话一支队盯着超市跑，全营八成多一直高昂，
// 又成了她嫌的“直接白给”。改了跑 tools/patrol-balance.mjs
export const AUTO_HAUL = .5;
export const Patrol = {
  // 上一趟怎么去的
  lastTrip(S) { const t = PLACE[S.pl]?.trade; return { i: S.i, ids: S.ids, pl: S.pl, stay: S.stay, spirit: S.spirit, cart: S.cart, kit: S.kit, ...t && { stay: this.freightKg(S.pl) ? 1 : 2, bk: this.tradeAuto(this.freeKg(S), this.tripCost(S)) } }; },
  // 去贸易站还能装多少公斤的货
  freeKg(o) { const Q = o.ids.map(id => this.ratOf(id)).filter(Boolean).map(r => this.member(r)); return room(Q, this.tripP({ ...o, st: '', bk: null })) - load(Q, o, this.foodKg); },
  // 能不能开。返回为什么不能，空的就是能
  autoBar(S) { return !S.kit || !S.pl ? '需要先手动探索一次' : PLACE[S.pl].trade ? '' : this.knowLv(S.pl) < 2 ? '探索度达到“熟悉”后可用' : ''; },
  setAuto(i, on) {
    const S = this.sqs[i], w = on && S ? this.autoBar(S) : '';
    if (!S || w) return w || '小队未解锁';
    S.auto = on ? 1 : 0; S.halt = ''; S.chk = null; if (on) S.run = null;
    return '';
  },
  autoStop(S, why) { if (!S.auto) return; S.auto = 0; S.halt = why; this.emit('sqstop', { i: S.i, why }); },
  // 队里少了谁，或者让玩家调去干别的了，就不该再照旧出门
  autoTeam(S) { return S.ids.length > 0 && S.ids.every(id => { const r = this.ratOf(id); return r && !r.out && (r.hurt || r.at === '探索队' || r.at === '休息'); }); },
  // 在家等什么。空的就是天亮出发
  autoWait(S) {
    const w = this.autoBar(S); if (w) return w;
    const L = S.ids.map(id => this.ratOf(id)).filter(Boolean);
    if (L.some(r => r.hurt)) return '伤员休养中';
    if (L.some(r => r.rt)) return '训练中';
    if (L.some(r => r.hp < HEALTH)) return '生命恢复中';
    if (REST && L.some(r => r.en < ENERGY)) return '精力恢复中';
    if (this.auto.fix && L.some(r => { const it = this.itm(r.gun); return it && it.hp < 25; })) return '武器维修中';
    if (!PLACE[S.pl].trade && this.stockOf(S.pl) < LEFT) return '等待物资恢复';
    if (PLACE[S.pl].trade) { const w = this.tradeWait(this.freeKg(S), this.tripCost(S)); if (w) return w; }
    const o = this.lastTrip(S), c = this.tripCost(o);
    if (this.amountOf('food') - (c.food || 0) - (o.bk?.sell.food || 0) * (SELL.food?.[0] || 0) < this.eatN() * DAYS) return '口粮低于留存';
    if (this.res.ammo - (c.ammo || 0) < this.supplyNeed().ammo) return '弹药低于留存';
    return this.leaveWhy(o);
  },
  // 歇满一昼夜看一回能不能走，走不了的过一昼夜再看（scout.js 的 sqRun 叫的）
  autoGo(S) {
    if (!this.autoTeam(S)) return this.autoStop(S, '队员变动');
    S.wait = this.autoWait(S);        // 底栏的悬停照这个说，不用每帧重算
    if (!S.wait) this.leave({ ...this.lastTrip(S), kit: { ...S.kit }, auto: 1 });
  },
  // 一趟自动的回来：不出战报，记个总数。接连两趟空手就停下
  autoHome(S, R) {
    const A = S.run ||= { n: 0, got: {}, hurt: 0, dry: 0 };
    A.n++; A.hurt += R.bad.length;
    for (const k in R.got) A.got[k] = (A.got[k] || 0) + R.got[k];
    A.dry = Object.keys(R.got).length ? 0 : A.dry + 1;
    if (A.dry > 1) this.autoStop(S, '没有收获');
  },
};
