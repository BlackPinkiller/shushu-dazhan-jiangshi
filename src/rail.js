// 坐火车换据点（12-31）：打倒尸王以后能带一车鼠鼠和家当去下一个据点，随时能坐回来。
// 几个据点共用一份存档：GO 里的跟着指挥官走（研究、图纸、图鉴、指引、贸易站……），别的都留在各自的据点，没去的那几份存在 bases 里。
// 换据点就是把存档重新拼一次、再重新开页（index.html 先认是哪个据点，realm.js）。挂在 Sim 上用，travel 是纯函数，tools/rail.mjs 测它
import { MAPID, MAPS, ONLY } from './realm.js';
import { rand, clamp } from './base.js';
import { heavy, clsOf, atOf } from './goods.js';
import { SUP } from './support.js'; import { GUN } from './arms.js';
import { LAST, partNight, nightLen, AT } from './stage.js';
import { XPH } from './jobs.js';
export const GO = new Set(['v', 'done', 'plans', 'posts', 'loads', 'relays', 'playT', 'kills', 'gunK', 'losses', 'iuid', 'amk', 'frag', 'auto', 'made', 'madeN', 'jid', 'cur', 'cur2', 'pts', 'lackB', 'ruid', 'hiredN', 'oldMap', 'guideV', 'milestones', 'me', 'exp', 'luckSpentAt', 'fieldCases', 'tripN', 'cyc', 'cycT', 'supW', 'deck', 'foe', 'gdone', 'opd', 'autoSh', 'myAuto', 'autoSk', 'autoP', 'noSci', 'bigN', 'mk', 'core', 'spk', 'tip', 'train', 'lamp', 'skA', 'inY', 'far']);
// 车厢：头三节现成，再挂要材料，最多七节
export const CARS = {
  coach: { n: '客车', d: '多坐 8 只鼠鼠', c: { wood: 2400, build: 400 } },
  flat: { n: '平板车', d: '多架 2 门重武器', c: { build: 500, part: 900 } },
  box: { n: '货车', d: '多装 2 吨物资', c: { wood: 1800, part: 500 } },
}, CARN = 7, SEATN = 8, GUNN = 2, TONS = 2000;
// 一样东西多重（公斤）。没写的上不了车
export const KG = { wood: .25, build: .4, part: .5, food: .2, ammo: .012, shell: .4, med: .15, book: .8, fuel: .8, seed: .05, meat: .35, spice: .1, steel: .5 };
export const LAR = new Set(['meat', 'spice']);
// 自动装的时候先装什么：[一样, 最多带库存几成]
export const FIRST = [['part', .9], ['steel', .9], ['med', .8], ['food', .75], ['build', .9], ['ammo', .6], ['shell', .7], ['book', 1], ['fuel', .8], ['meat', .8], ['spice', .8], ['seed', .8], ['wood', .5]];
// 留守那边用不完的卖给贸易站：几个换一个零件
const PER = { wood: 14, build: 4, med: 2.5, book: 1.5, fuel: 2 };
export const SHIP = 3;        // 留守的几夜送一车
// 头一回到一个据点：城墙是破的，房子要重盖
const START = { wall: 4, landLevel: 0, truck: 1, welcomed: 1 };
// 炮塔带不过来，头一回到的时候当地自己有一座，只给头几级的：给过两座后几级的，一家打掉九成，别的新武器全成了摆设（2027-01-01 量到的）
const LEFT = { port: ['mk38'], dam: ['laws'] };
// 两个据点之间走的是哪一程：看离河湾更远的那头。船跟火车装得一样多，进山的路窄，只装六成
const ORD = Object.keys(MAPS); export const legOf = (a, b) => MAPS[ORD[Math.max(ORD.indexOf(a), ORD.indexOf(b))]], LEGK = { dam: .6 };
// 同一节，坐船和车队叫别的名字
export const CARS_ = { port: { coach: '客舱', flat: '甲板', box: '货舱' }, dam: { coach: '客车', flat: '拖车', box: '卡车' } }, carName = (k, leg) => CARS_[leg]?.[k] || CARS[k].n;
const clone = o => JSON.parse(JSON.stringify(o));
// 那边有没有这样武器：各据点专属的只认自己那儿，别的按各据点从第几小时算起。那边没有的研究、图纸先收在 far 里，到了有的地方再还回去
export const knows = (id, to) => { const g = id.split(':')[0]; return ONLY[g] ? ONLY[g] === to : !(AT[g] >= (MAPS[ORD[ORD.indexOf(to) + 1]]?.h0 ?? Infinity)); };
const IDS = ['done', 'deck', 'fieldCases', 'loads', 'gunK', 'amk', 'frag', 'made', 'pts', 'supW'];
const sift = (go, to) => {
  const F = go.far || {}, out = {}; go.far = out;
  for (const k of IDS) {
    const v = go[k], f = F[k]; if (!v && !f) continue;
    if (Array.isArray(v || f)) { const all = [...new Set([...(v || []), ...(f || [])])], no = all.filter(id => !knows(id, to)); go[k] = all.filter(id => knows(id, to)); if (no.length) out[k] = no; }
    else { go[k] = {}; for (const [id, q] of Object.entries({ ...f, ...v })) { if (knows(id, to)) go[k][id] = q; else (out[k] ||= {})[id] = q; } }
  }
  for (const k of ['cur', 'cur2']) if (go[k] && !knows(go[k], to)) go[k] = '';
  if (!Object.keys(out).length) delete go.far;
};
// o 现在的整份存档，cargo { rats: [编号], guns: [哪几件], res: { 什么: 多少 } }。返回到那边以后的整份存档
export function travel(o, to, cargo, now = Date.now()) {
  o = clone(o); const from = o.map || 'bay', go = {}, here = {};
  for (const k in o) if (k !== 'map' && k !== 'bases') (GO.has(k) ? go : here)[k] = o[k];
  sift(go, to); const T = new Set(cargo.rats), U = new Set(cargo.guns), R = [], I = [];
  here.rats = here.rats.filter(r => !(T.has(r.id) || r.core) || (R.push(r), false));
  for (const r of [...R, go.me]) { U.add(r.gun); U.add(r.side); }
  here.inv = here.inv.filter(q => !U.has(q.u) || (I.push(q), false));
  if (here.si) here.si = here.si.filter(([id]) => here.rats.some(r => r.id === id));
  const res = {}; for (const k in cargo.res) { const B = LAR.has(k) ? here.larder ||= {} : here.res, v = Math.min(Math.floor(cargo.res[k]), Math.floor(B[k] || 0)); if (v > 0 && KG[k]) { B[k] -= v; res[k] = v; } }
  here.at = now; here.cycL = go.cyc; const bases = { ...o.bases, [from]: here }, dest = bases[to]; delete bases[to];
  const n = { v: go.v, map: to, ...go, ...(dest ? dest : { ...START, night: 1, fresh: 1, rats: [], inv: [], res: Object.fromEntries(Object.keys(here.res).map(k => [k, 0])), larder: {}, at: now }), bases };
  // 回来的从走的那一夜接着过，补算完再对到现在第几夜（save.js 的 offline）。不然在别处过的几夜要数两遍
  if (dest?.cycL < go.cyc) { n.cyc = dest.cycL; n.cycTo = go.cyc; } delete n.cycL;
  n.rats = [...n.rats, ...R]; n.inv = [...n.inv, ...I]; n.larder ||= {};
  for (const k in res) { const B = LAR.has(k) ? n.larder : n.res; B[k] = (B[k] || 0) + res[k]; }
  return n;
}
const roomOf = (T, k = 1) => { const n = c => T.filter(q => q === c).length; return { seats: Math.ceil(SEATN * n('coach') * k), guns: Math.ceil(GUNN * n('flat') * k), kg: Math.round(TONS * n('box') * k) }; };
export const weigh = res => Object.entries(res || {}).reduce((a, [k, n]) => a + n * (KG[k] || 0), 0);
export const Rail = {
  railInit() { this.train = ['coach', 'flat', 'box']; this.bases = {}; this.ship = 0; this.bill = []; },
  // 能去哪儿：去过的随时能回；没去过的，守完前一个据点的最后一夜才通
  railTo() { return ORD.filter(k => k !== MAPID && (this.bases[k] || k === 'bay' || MAPS[k].pre === MAPID && this.night > LAST)); },
  trainRoom(to) { return roomOf(this.train, LEGK[legOf(MAPID, to).id]); },
  carWhy(k) { return this.train.length >= CARN ? `最多 ${CARN} 节` : this.can(CARS[k].c) ? '' : '材料不足'; },
  carAdd(k) { if (!CARS[k] || this.carWhy(k)) return false; this.pay(CARS[k].c); this.train.push(k); return true; },
  // 上得了平板的：没坏的重武器、支援，还得那边架得了（专属的带不走）
  railGuns(to) { return this.inv.filter(q => q.hp > 0 && knows(q.g, to) && (GUN[q.g] ? heavy(q.g) : SUP[q.g])); },
  railWhy(to, c = {}) {
    if (!this.railTo().includes(to)) return '路没通';
    if (this.phase !== 'day' || this.dusk) return '天亮才能发车';
    if (this.sqs.some(q => q.st !== 'home')) return '等小队回营';
    const M = this.trainRoom(to), L = (c.rats || []).map(id => this.ratOf(id)).filter(r => r && !r.core);
    if (L.length > M.seats) return '座位不够'; if ((c.guns || []).length > M.guns) return '炮位不够'; if (weigh(c.res) > M.kg + 1e-6) return '超重';
    if (L.some(r => r.rt)) return '有鼠鼠在训练'; if (c.guns?.some(u => !knows(this.itm(u)?.g, to))) return '有武器在那边架不了'; return '';
  },
  // 自动装一车。鼠鼠：每个本行先挑最好的一只，剩下的座位按等级；重武器挑到手最晚的
  packCar(to) {
    const M = this.trainRoom(to), L = this.rats.filter(r => !r.core && !r.rt).sort((a, b) => b.lv - a.lv || a.id - b.id), rats = new Set(), seen = new Set(), res = {};
    for (const r of L) if (rats.size < M.seats && !seen.has(r.job)) { seen.add(r.job); rats.add(r.id); } for (const r of L) if (rats.size < M.seats) rats.add(r.id);
    const guns = this.railGuns(to).filter(q => clsOf(q.g) !== 'sup').sort((a, b) => atOf(b.g) - atOf(a.g) || b.hp - a.hp).slice(0, M.guns).map(q => q.u);
    for (const share of [.6, 1]) for (const [k, f] of FIRST) { const n = res[k] || 0, have = Math.floor((LAR.has(k) ? this.larder : this.res)[k] || 0), v = Math.min(Math.floor(have * f * share) - n, Math.floor((M.kg - weigh(res)) / KG[k] * (share < 1 ? .42 : 1))); if (v > 0) res[k] = n + v; }
    return { rats: [...rats], guns, res };
  },
  // 发车：上车的先离岗，选中的重武器先从墙上卸下来。返回那边的存档，写进去、重新开页归界面管
  railGo(to, c) { return this.railWhy(to, c) ? null : this.railSend(to, c); },
  railSend(to, c) {
    const T = this.rats.filter(r => c.rats.includes(r.id) || r.core);
    for (const r of T) { if (r.at === '工地') { for (const u of this.ups) u.cr = u.cr.filter(id => id !== r.id); r.bk0 = ''; } for (const q of this.rats) if (q.sub === r.id) this.subOff(q); this.free(r); r.keep = r.lock = 0; if (heavy(this.gid(r))) this.unequip(r); }
    for (const u of c.guns) { const r = this.holder(u); if (r) this.unequip(r, r.side === u ? 1 : 0); }
    this.sync(); const n = travel({ ...this.save(), map: MAPID, bases: this.bases }, to, c);
    n.bases[MAPID].rate = this.homeRate(n);
    return n;
  },
  // 留守的一夜净多出多少：拿留下的那份另开一局，关着跑四昼夜。库存先放一半，免得满仓看不出来
  homeRate(n) {
    const s = new this.constructor(), b = n.bases[MAPID]; s.load(clone({ ...n, ...b, map: MAPID, bases: {} })); const g = {}, D = 4;
    for (const k in s.res) s.res[k] = s.capR(k) * .5; for (const k in s.larder) s.larder[k] = Math.min(s.larder[k], s.larCap * .4); s.adv = 0;
    const F = () => s.amountOf('food') + ['potato', 'carrot', 'wheat', 'corn', 'cabbage', 'pea', 'shroom', 'tomato', 'pumpkin', 'berry', 'egg'].reduce((a, k) => a + (s.larder[k] || 0), 0);
    const r0 = { ...s.res }, l0 = { ...s.larder }, f0 = F(); s.offline(nightLen(s.hourN) * D);
    for (const k in s.res) if (k !== 'food') g[k] = (s.res[k] - r0[k]) / D; for (const k of ['meat', 'spice']) g[k] = ((s.larder[k] || 0) - (l0[k] || 0)) / D; g.food = (F() - f0) / D; g.cap = partNight(s.hourN); return g;
  },
  // 每天亮一回：留守的几个据点攒的隔几夜送来一车。吃的照样送，别的在贸易站换成零件；几个据点加起来封了顶，主要还得靠自己打
  railDay() {
    const L = ORD.filter(k => k !== MAPID && this.bases[k]?.rate); if (!L.length || ++this.ship < SHIP) return; this.ship = 0;
    let room = this.eatN() * SHIP * 1.2, cap = partNight(this.hourN) * .7; const B = { c: this.cyc, food: 0, part: 0, meat: 0, spice: 0, from: {} };
    for (const k of L) {
      const g = this.bases[k].rate, f = Math.floor(clamp(g.food * SHIP * .8, 0, room)); let v = Math.max(0, g.part) * SHIP * .5;
      for (const q of ['wood', 'build', 'med', 'book', 'fuel']) if (g[q] > 0) v += g[q] * SHIP / PER[q] * .6;
      v = Math.floor(Math.min(v, g.cap * .6, cap)); room -= f; cap -= v; if (f || v) B.from[k] = [f, v]; B.food += f; B.part += v; for (const q of ['meat', 'spice']) if (g[q] > 0) B[q] += Math.floor(g[q] * SHIP);
    }
    if (!B.food && !B.part) return;
    this.add1('food', B.food); this.add1('part', B.part); for (const q of ['meat', 'spice']) this.larIn(q, B[q]); this.bill = [B, ...this.bill].slice(0, 5); if (!this.quiet) this.emit('ship', B);
  },
  get shipIn() { return SHIP - this.ship; },
  // 头一回到：当地剩下的几只加进来，交情好的多来两只
  settleIn() {
    const J = ['工匠', '步兵', '火炮', '重机枪', '种植', '医疗', '侦察', '防空'], n = Math.min(J.length, 4 + this.relLv(MAPID === 'bay' ? 'mill' : MAPID));
    for (const job of J.slice(0, n)) { const r = this.arrival(job, { grade: 1 + (rand() < .3) }); r.px[job] = Math.max(r.px[job] || 0, XPH[5] * 1.05); this.regrade(r); r.source = '当地'; this.rats.push(r); }
    for (const id of LEFT[MAPID] || []) this.itNew(id, 1);
    this.sync();
  },
};
