// 左上角那张单子。做到了自己打勾，没有惩罚，做完给点材料。挂在 Sim 上用
import { GUN } from './arms.js'; import { clsOf, atOf, heavy, nameOf } from './goods.js'; import { BLD } from './site.js'; import { PLACE } from './scout.js'; import { bossName } from './boss.js'; import { WK } from './base.js';
const G = (t, now, need, go = '', gv = null) => ({ t, now, need, go, gv }), bl = (k, l = 1) => ({ ...G(l > 1 ? `${BLD[k].n}升到 ${l} 级` : `建造${BLD[k].n}`, s => s.bLv(k), l, 'camp'), bk: k }), rats = n => G('拥有鼠鼠', s => s.rats.length, n, 'rats'), wall = l => ({ ...G(l > 1 ? `城墙升到 ${l} 级` : '升级城墙', s => s.wall, l, 'camp'), bk: 'wall' }), gun = (n, t, f, go = 'shop') => G(t, s => s.inv.filter(q => q.hp > 0 && f(q.g)).length, n, go), seat = (k, n = 1) => ({ ...G(`${k}安排鼠鼠`, s => s.seated(k).length, n, k === '林地' || k === '伙房' ? 'camp' : k === '研究所' ? 'lab' : 'rats'), sk: k }), trip = n => G('完成探索', s => s.sqs[0].won + s.sqs[1].won, n, 'map'), cl = c => id => clsOf(id) === c, at = h => id => atOf(id) >= h && !heavy(id), lv = (l, n) => G(`${l} 级鼠鼠`, s => s.rats.filter(r => r.lv >= l).length, n, 'rats'), hv = (n, t, h) => gun(n, t, id => heavy(id) && atOf(id) >= h, 'map');
// 新手单子：一组做完就换下一组，跟着手里有什么走，不管第几夜；半小时左右走完，主要系统就全开了，指路的小三角也到这儿为止（12-27 她定：“半小时解锁所有东西, 然后就可以靠玩家自己来探索就行了”）
export const TUT = [
  [bl('beds'), wall(1)], [bl('saw'), seat('林地'), bl('fire')], [G('拆回卡车上的机枪', s => +!!s.truck, 1, 'truck'), bl('shop'), { ...gun(1, '修好维克斯重机枪', cl('hmg')), cl: 'hmg' }, seat('机枪位')],
  [bl('farm'), seat('伙房'), bl('lab'), seat('研究所')], [G('派出探索小队', s => s.tripN || 0, 1, 'map'), wall(2), bl('depot')], [{ ...gun(1, '制造步枪', cl('rifle')), cl: 'rifle' }, G('小队探索归来', s => s.sqs[0].n + s.sqs[1].n, 1, 'map'), bl('med'), { ...G('装备步枪', s => s.rats.filter(r => clsOf(s.gid(r)) === 'rifle').length, 1, 'rats'), eq: 'rifle' }], [wall(3), bl('radio'), bl('board')]];
// 后面的一串：没做完的头三样摆在单子上，做完一样补一样，先做哪样都行，一样卡住不耽误别的
export const FREE = [
  rats(10), gun(1, '获得迫击炮', cl('mort'), 'map'), G('研究 1 种特殊弹药', s => Object.keys(s.amk).length, 1, 'lab'), bl('beds', 2), trip(4), bl('shop', 2), gun(4, '拥有轻武器', id => !heavy(id)), bl('farm', 2), gun(1, '获得防空武器', cl('aa'), 'map'), wall(4), lv(3, 3), G('获得支援武器', s => Object.keys(s.sup).length, 1, 'map'),
  bl('depot', 2), gun(3, '拥有半自动步枪', id => clsOf(id) === 'rifle' && atOf(id) >= 3.8), gun(2, '拥有火炮', cl('mort'), 'map'), wall(5), bl('smoke'), rats(18), trip(10), lv(5, 3), bl('beds', 3), gun(3, '拥有自动武器', id => !heavy(id) && GUN[id]?.rpm > 300), gun(1, '获得 12.7 毫米机枪', id => ['m2', 'dshk'].includes(id), 'map'), wall(6), G('拥有支援武器', s => Object.keys(s.sup).length, 3, 'map'), wall(7),
  bl('shop', 3), G('造出优秀武器', s => s.inv.filter(q => q.q > 2).length, 2, 'shop'), lv(6, 4), G('找到科学家', s => s.rats.filter(r => r.sci).length, 1, 'map'), bl('lab', 2), gun(3, '拥有防空武器', cl('aa'), 'map'), wall(8), gun(4, '拥有自动步枪', id => clsOf(id) === 'rifle' && atOf(id) >= 22), lv(7, 4), hv(1, '获得 88 毫米高射炮', 29), wall(9), trip(30),
  bl('depot', 4), bl('beds', 4), rats(45), bl('shop', 4), hv(1, '获得 PM-38 迫击炮', 38), hv(1, '获得 Mk 19 榴弹发射器', 48), wall(10), lv(9, 6), G('拥有支援武器', s => Object.keys(s.sup).length, 5, 'map'), hv(1, '获得 M134“米尼岗”', 62), wall(11), rats(70), trip(90), lv(10, 8), bl('shop', 5), hv(1, '获得“密集阵”', 87), wall(12)];
// 有了什么就开了什么：头一回够的时候说一声
const OPN = { 探索: s => s.sqMax > 0, 后排炮位: s => s.seatCap('后排') > 0, 防空炮位: s => s.seatCap('防空位') > 0, 第二支小队: s => s.sqMax > 1, 手推车: s => s.cartOn('hand'), 骡子: s => s.cartOn('mule'), 卡车: s => s.cartOn('truck'), 林场据点: s => s.seatCap('据点') > 0 };
export const Goal = {
  // 新手单子走到第几组，走完了是 -1
  get tutN() { const D = this.gdone ||= {}; return TUT.findIndex((L, k) => L.some((g, i) => !D[`t${k}.${i}`])); },
  get goals() {
    const D = this.gdone ||= {}, T = this.tutN, o = [], put = (g, id) => { const n = D[id] ? g.need : Math.min(g.need, Math.floor((g.now(this) || 0) * 2) / 2); o.push({ ...g, id, i: o.length, n, ok: n >= g.need }); };
    if (T >= 0) TUT[T].forEach((g, i) => put(g, `t${T}.${i}`)); else for (let i = 0; i < FREE.length && o.length < 3; i++) if (!D['f' + i]) put(FREE[i], 'f' + i); return o;
  },
  goalStep() { for (const g of this.goals) if (g.ok && !this.gdone[g.id]) { this.gdone[g.id] = 1; const h = this.hourN; this.add1('part', Math.round(3 + 5 * h ** .8)); this.add1('wood', Math.round(6 + 5 * h ** .7)); this.emit('goal', { n: g.t }); } this.opened(); },
  opened(q) { const O = this.opd ||= {}; for (const n in OPN) if (!O[n] && OPN[n](this)) { O[n] = 1; if (!q) this.emit('open', { n }); } },
  // 旧存档：已经有的直接算做完，不补奖励；玩了很久的不再走新手单子
  // 单子里后来加进来的：那一组早走过了，就算做完，不把人拉回去
  goalOld() { const E = this.gdone ||= {}, K = TUT.reduce((a, L, k) => L.some((g, i) => E[`t${k}.${i}`]) ? k : a, -1); TUT.forEach((L, k) => { if (k < K || k === K && k === TUT.length - 1 && FREE.some((g, i) => E['f' + i])) L.forEach((g, i) => E[`t${k}.${i}`] = 1); }); if (Object.keys(E).some(k => /^[tf]/.test(k))) return; const D = this.gdone = {}; TUT.forEach((L, k) => L.forEach((g, i) => { if (this.night > 30 || g.now(this) >= g.need) D[`t${k}.${i}`] = 1; })); FREE.forEach((g, i) => { if (g.now(this) >= g.need) D['f' + i] = 1; }); this.opened(1); },
  // 抛锚的卡车：枪和制造图纸一起拿到（12-27 去掉过图纸，知道前期只有一个机枪位以后又让改回来）。派一两只去拆机枪，路上捡回来第二只鼠（前两只总是点点和奶油，修枪得有人手）
  get truckOn() { return this.bLv('saw') > 0; },
  truckGo() { if (!this.truckOn || this.truck || this.truckT) return false; const L = this.rats.filter(r => !r.hurt && !r.out).slice(0, 2); if (!L.length) return false; this.truckT = WK.T; this.truckL = L.map(r => r.id); for (const r of L) { r.bk1 = r.at; r.at = '休息'; r.out = 1; } this.sync(); this.emit('truck', {}); return true; },
  truckStep(dt) { if (!(this.truckT > 0) || (this.truckT -= dt) > 0) return; this.truckT = 0; this.truck = 1; for (const id of this.truckL) { const r = this.ratOf(id); if (r) { r.out = 0; r.at = r.bk1 || '休息'; } } this.done.add('vickers'); delete this.frag.vickers; const it = this.itNew('vickers', 1, { hp: 0 }); this.add1('part', 24); this.add1('ammo', 260); if (this.rats.length < 3) this.come(); this.sync(); this.emit('truckHome', { u: it.u }); },
};
