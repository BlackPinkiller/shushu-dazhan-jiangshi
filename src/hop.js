// 调试用的跳图（2027-01-01 她要的：“优化调试模式,可以跳图我好测试”）。换据点要重新开页，所以分两步：
// hopTo 在这边把存档拼成那边的，开页以后 hopIn 拨到那一夜、配家当。跳之前的进度另存一份，随时回得去（debugSave.js）
import { MAPID, MAPS, isHere } from './realm.js';
import { SUB, LAST, here } from './stage.js';
import { GUN, SUP, clamp } from './sim.js';
import { VOLLEY } from './power.js';
import { RKEY, atOf, clsOf, twOk } from './goods.js';
import { SEAT } from './rats.js';
import { BLD } from './site.js';
import { PLANS } from './defense.js';
import { INDUSTRY } from './industry.js';
import { CLEAR } from './lot.js';
import { LAB } from './lab.js';
import { check, jump, back, wall, field, build, expand, research, support, grade } from './debugSim.js';

export const STOP = ['刚到', '中段', '最后一段', '最后一夜'];
export const KIT = [['fit', '配好家当'], ['load', '装一车过去'], ['bare', '只身过去']];

export function hopTo(s, to, kit) {
  check(MAPS[to], '没有这个据点');
  if (s.intro) s.introSkip();
  if (s.phase !== 'day') jump(s, s.night);
  for (const q of s.sqs) { if (q.st === 'out') back(s, q.i); q.res = null; }
  if (to === MAPID) return null;
  return s.railSend(to, kit === 'load' ? s.packCar(to) : { rats: [], guns: [], res: {} });
}
export function hopIn(s, { stop, kit }) {
  if (s.intro) s.introSkip();
  const big = SUB.filter(q => q.j === 0), n = +stop > 2 ? LAST : big[Math.round((big.length - 1) * stop / 2)].n0;
  if (n !== s.night) jump(s, n);
  if (kit === 'fit') outfit(s);
}

// 表里没写的钟点按两头的中间算
const at = (T, h) => { let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const [a, x] = T[i], [b, y] = T[i + 1]; return x + (y - x) * clamp((h - a) / (b - a)); };
// 各个钟点墙几级、营地盖到几成、鼠鼠几级：照机器人老实玩出来的存档抄的
const BAY = { wall: [[0, 0], [.5, 2], [4, 4], [16, 5], [26, 6], [38, 8], [53, 10], [72, 11], [90, 12]], camp: [[0, .05], [4, .5], [26, .75], [72, 1]], lv: [[0, 1], [4, 4], [16, 6], [38, 7], [72, 8.6], [95, 9.6]] };
const FAR = { wall: [[0, 4], [13, 6], [27, 9], [39, 11]], camp: [[0, .5], [13, .8], [27, 1]], lv: [[0, 9], [39, 10]] };
export function outfit(s) {
  const bay = MAPID === 'bay', h = s.hourN, t = bay ? h : here(h), T = bay ? BAY : FAR;
  wall(s, Math.max(s.wall, Math.round(at(T.wall, t))));
  if (h > .4) expand(s, CLEAR.length);
  const part = at(T.camp, t);
  for (const k in BLD) {
    const q = BLD[k], lv = Math.round(q.L.length * part);
    if (q.of || q.no || lv <= s.bLv(k)) continue;
    try { build(s, k, Math.max(1, lv)); } catch { /* 空地用完了就算了 */ }
  }
  const auto = { ...s.auto }; s.auto.learn = 1;
  // 图纸和特殊弹：这时候大概都研究完的
  const ids = Object.keys({ ...GUN, ...SUP }).filter(isHere).filter(id => atOf(id) <= h && !GUN[id]?.bp || GUN[id]?.bp && atOf(id) <= h - 4), ev = s.ev.length;
  for (const id of ids) if (!s.know(id)) research(s, id);
  for (const k in LAB) { const [id, am] = k.split(':'); if (am && s.know(id) && atOf(id) <= h * .85 && !s.labDone(k)) research(s, k); }
  for (const [k, p] of Object.entries({ ...PLANS, ...INDUSTRY })) if (p.at <= h && !s.plans[k] && !(p.other && s.plans[p.other])) research(s, k);
  // 鼠鼠：墙上的位子先有人，再是后勤，剩下的编进小队
  const wallK = Object.keys(SEAT).filter(k => SEAT[k][0] === '墙上' && k !== '前排'), camp = Object.keys(SEAT).filter(k => SEAT[k][0] === '后勤' && !['休息', '工地', '前哨', '训练场'].includes(k));
  const want = clamp(Math.round(s.ratWant), 2, Math.max(2, Math.min(s.beds || 2, 44))), seat = [];
  // 还没有能架的武器，那一排就先空着
  const armed = k => k === '装填手' || Object.keys(GUN).some(id => (s.know(id) || s.ownN(id)) && s.seatFits(k, id));
  for (const k of wallK) if (armed(k)) for (let i = 0; i < s.seatCap(k); i++) seat.push(k);
  seat.push('前排', '前排'); for (const k of camp) if (s.seatCap(k)) seat.push(k);
  const mid = seat.length; for (let i = 2; i < s.seatCap('前排'); i++) seat.push('前排');
  for (const k of camp) for (let i = 1; i < Math.min(3, s.seatCap(k)); i++) seat.push(k);
  for (let i = s.rats.length; i < want; i++) {
    const job = SEAT[seat[i] || '探索队'][1], r = s.join(s.arrival(job === '步兵' && i > mid + 3 && i % 3 === 0 && h > 6 ? i % 2 ? '爆破' : '狙击' : job, { sci: +(seat[i] === '研究所' && h > 20 && !s.rats.some(q => q.sci)) }));
    r.source = '调试'; grade(s, r, clamp(Math.round(at(T.lv, t) - (i % 4) * .5), 1, 10));
  }
  if (s.me.lv < Math.round(at(T.lv, t))) grade(s, s.me, clamp(Math.round(at(T.lv, t)), 1, 10));
  // 家当：每类挑这时候最好的两样，够架满再多两件
  const give = (f, n, best = 2) => {
    const L = Object.keys(GUN).filter(id => id !== 'c96' && isHere(id) && s.know(id) && f(id)).sort((a, b) => s.pw1(b) - s.pw1(a)).slice(0, best);
    L.forEach((id, i) => { for (let j = s.ownN(id); j < Math.ceil(n / L.length) + (i ? 0 : 1); j++) s.itNew(id, 2); });
  };
  const cl = (...c) => id => c.includes(clsOf(id));
  for (const [k, c] of [['机枪位', 'hmg'], ['防空位', 'aa'], ['后排', 'mort'], ['炮塔位', 'tank']]) if (SEAT[k] && s.seatCap(k)) give(cl(c), s.seatCap(k));
  give(cl('rifle', 'lmg'), s.seatCap('前排') + 4); give(cl('smg', 'shot'), 6); give(cl('gren'), 2); give(cl('fire'), 1, 1); give(cl('snip'), 2, 1);
  // 上岗：先找本行的，没有就从歇着的、小队里调一只改行
  for (const k of seat) {
    if (s.rats.filter(q => q.at === k).length >= s.seatCap(k)) continue;
    const job = SEAT[k][1], free = s.rats.filter(r => ['休息', '探索队'].includes(r.at) && !r.out && !r.hurt && !r.rt), r = free.find(r => r.job === job || k === '前排' && ['爆破', '狙击'].includes(r.job)) || free[0] || SEAT[k][0] === '墙上' && s.rats.find(r => SEAT[r.at]?.[0] === '后勤' && !r.out && !r.hurt && !r.rt && !r.sci);        // 跳回有人留守的据点，闲着的不够就从后勤调
    if (!r) continue;
    if (!r.job || r.job !== job && k !== '前排') { const lv = r.lv; s.setSpecialty(r, job); grade(s, r, lv); }
    s.post(r, k);
  }
  s.auto.gear = 1; s.gearDay();
  if (s.gid(s.me) === 'c96' && h > 3) { const g = Object.keys(GUN).filter(id => s.know(id) && twOk(id) && cl('rifle', 'lmg')(id)).sort((a, b) => s.pw1(b) - s.pw1(a))[0]; if (g) s.equip(s.me, s.itNew(g, 2).u); }
  // 支援：每一路带上最好的一样
  const line = {}; for (const id in SUP) if (s.know(id) && !(line[SUP[id].line] && VOLLEY[line[SUP[id].line]]?.[0] > (VOLLEY[id]?.[0] || 0))) line[SUP[id].line] = id;
  if (s.bLv('radio')) for (const id of Object.values(line)) try { support(s, id, 'give'); s.loadFor(id).stock = Math.max(s.loadFor(id).stock || 0, 6); } catch { /* 这个据点架不了 */ }
  const best = [...['wire', 'wire', 'mine', 'wire', 'trench']]; s.fslots.forEach((q, i) => { if (!q.type && s.wall >= q.w && best[i] && h > 1) field(s, i, best[i], Math.max(1, Math.round(at([[0, 1], [40, 8], [95, 14]], bay ? h : 95)))); });
  for (const k of RKEY) s.res[k] = Math.max(s.res[k], Math.round(s.capR(k) * .8));
  for (const k of ['potato', 'carrot', 'cabbage', 'meat']) s.larder[k] = Math.max(s.larder[k] || 0, Math.round(s.larCap * .3));
  Object.assign(s.auto, auto); s.ev.splice(ev); s.clueAt(); s.supSet(); s.sync(); s.mySync();
}
