// 铁桥贸易站（12-31）：铁路桥底下一条旧驳船，别的据点都派鼠来摆摊，零件当钱。去一趟照旧派小队（scout.js 的 PLACE.bridge），
// 这里管价钱、摊主手里有多少零件、进货、交情、大单、自动买卖。价钱出发时说定，路上被打退就没成交，货带回来
import { rand, rr, clamp } from './base.js'; import { MAPID, of, isHere } from './realm.js';
import { GUN } from './arms.js'; import { heavy, costOf, atOf, clsOf } from './goods.js'; import { knows } from './rail.js';
import { partNight } from './stage.js'; import { ingN } from './site.js'; import { PLACE, legs } from './scout.js';
// 三家摊主就是另外三个据点。人到了钢厂，钢厂那个摊子换成河湾的（键还是 mill，交情单算在 rel 里，搬家时带着走）
const N3 = { mill: { n: '钢厂', full: '红烟囱钢厂' }, port: { n: '海港', full: '盐角港' }, dam: { n: '大坝', full: '白水坝' } };
export const HOMEW = MAPID === 'bay' ? '' : MAPID;
export const WHO = HOMEW ? { ...N3, [HOMEW]: { n: '河湾', full: '河湾据点' } } : N3;
// 收什么：[一份多少, 一个几公斤, 几个换一个零件, 哪家收]
const RAW = w => ({ egg: [60, .15, 6, w], potato: [90, .25, 9, w], carrot: [90, .25, 9, w], wheat: [90, .25, 9, w], corn: [90, .25, 9, w], cabbage: [60, .25, 5.5, w], pea: [60, .25, 5.5, w], shroom: [60, .2, 5.5, w], tomato: [40, .25, 3.4, w], pumpkin: [40, .3, 3.4, w], berry: [40, .2, 3.4, w], food: [90, .2, 11, w], meat: [20, .35, 1.5, w], spice: [20, .1, 2, w] });
const KNOWHOW = { med: [20, .15, 2.5, 'dam'], book: [15, .8, 1.5, 'dam'], fuel: [20, .8, 2, 'dam'] };
const SELLS = {
  bay: { wood: [200, .25, 14, 'port'], build: [40, .4, 4, 'port'], ...RAW('mill'), ...KNOWHOW },
  mill: { steel: [20, .5, .9, 'port'], build: [40, .4, 4, 'port'], wood: [200, .25, 14, 'port'], ...KNOWHOW },
  port: { fish: [20, .3, 1.5, 'mill'], meat: [20, .35, 1.5, 'mill'], spice: [20, .1, 2, 'mill'], steel: [20, .5, 1.1, 'dam'], build: [40, .4, 4, 'port'], ...KNOWHOW },
  dam: { cheese: [20, .3, 1.3, 'mill'], ...RAW('mill'), wood: [200, .25, 14, 'port'], build: [40, .4, 4, 'port'], book: [15, .8, 1.5, 'dam'] },
};
export const SELL = of(SELLS);
// 几个换一个零件，四张图的都在里头：大单会跟着搬家，新据点不一定收那样东西
const PERS = Object.assign({}, ...Object.values(SELLS).map(o => Object.fromEntries(Object.entries(o).map(([k, q]) => [k, q[2]]))));
// 卖什么：一份几样、一样几公斤、一份多少零件
const FOODS = { food: { n: 60, kg: .2, px: 11 }, potato: { n: 60, kg: .25, px: 10 }, wheat: { n: 60, kg: .25, px: 10 } }, by = (o, w) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, w }]));
const SEA = { meat: { n: 10, kg: .35, px: 20, w: 'port' }, spice: { n: 10, kg: .1, px: 15, w: 'port' }, fish: { n: 10, kg: .3, px: 22, w: 'port' } }, HILL = { cheese: { n: 10, kg: .3, px: 25, w: 'dam' } }, CORE = w => ({ core: { n: 3, kg: 6, px: 60, w }, shell: { n: 50, kg: .4, px: 40, w } });
export const BUY = of({
  bay: { ...SEA, ...HILL, ...CORE('mill') },
  mill: { ...by(FOODS, 'mill'), ...SEA, ...HILL, ...CORE('dam') },
  port: { ...by({ wood: { n: 200, kg: .25, px: 24 }, ...FOODS }, 'port'), ...HILL, ...CORE('mill') },
  dam: { ...by(FOODS, 'dam'), med: { n: 20, kg: .15, px: 16, w: 'dam' }, fuel: { n: 20, kg: .8, px: 18, w: 'port' }, ...SEA, steel: { n: 20, kg: .5, px: 34, w: 'mill' }, ...CORE('mill') },
});
export const LARDER = new Set(['egg', 'potato', 'carrot', 'wheat', 'corn', 'cabbage', 'pea', 'shroom', 'tomato', 'pumpkin', 'berry', 'meat', 'spice', 'fish', 'cheese']);
const DOWN = .93, UP = .16;                 // 每多卖一份便宜这么多；一夜涨回来几成
const FILL = 4;                             // 摊主的零件几夜攒满。满了大约是一夜自产，长期来回跑多挣两成多，再多武器和研发的价钱就卡不住了（tools/trade.mjs 量过）
export const REL = [0, 200, 700, 1800, 4000], RELK = .04;
const GUNKG = 28, nice = n => { const k = 10 ** Math.max(1, Math.floor(Math.log10(n)) - 1); return Math.round(n / k) * k; };
const ORDER = { steel: ['修龙门吊', '换闸门'], wood: ['修码头', '补栈桥'], build: ['补防波堤', '修仓库'], med: ['医务室空了', '有鼠发烧'], book: ['机房的图纸泡了水', '学堂缺书'], fuel: ['发电机等着用', '救护车跑不动了'], food: ['食堂见底了', '夜班不够吃'] };
// 货单上勾的是哪一件特别货。摊主换了货就不算数了
export const itKey = it => it ? [it.t, it.id, it.p].join(':') : 0;
export const Trade = {
  mkInit() { this.mk = { on: 0, cash: 0, dn: {}, hot: '', cold: '', st: {}, it: null, nx: 0, rel: { mill: 0, port: 0, dam: 0 }, rule: { sell: {}, buy: {} }, big: null, bigAt: 0, due: [], n: 0 }; this.core = 0; this.coreT = 0; },
  relLv(w) { let i = 0; while (i < 4 && this.mk.rel[w] >= REL[i + 1]) i++; return i; },
  // 去铁桥来回几夜。各据点离得不一样远
  get tradeN() { const L = PLACE.bridge, k = this.knowLv('bridge'); return legs(L, 'none', k, 0) + legs(L, 'none', k, 1) + (this.freightKg('bridge') ? 0 : 1); },
  get mkCap() { return Math.round(partNight(this.hourN) * 1.05 * (1 + .03 * (this.relLv('mill') + this.relLv('port') + this.relLv('dam')))); },
  // ---- 东西在哪个库里 ----
  tHave(k) { return Math.floor((LARDER.has(k) ? this.larder[k] || 0 : k === 'core' ? this.core : this.res[k]) + 1e-6); },
  // 装了补给以后还剩多少能动。use 是这一趟补给要用掉的
  tFree(k, use) { return Math.max(0, this.tHave(k) - (use?.[k] || 0)); },
  tCap(k) { return LARDER.has(k) ? this.larCap : k === 'core' ? 60 : this.capR(k); },
  tRoom(k) { return Math.max(0, this.tCap(k) - (k === 'food' ? this.amountOf('food') : this.tHave(k))); },
  tTake(k, n) { if (LARDER.has(k)) this.larder[k] = Math.max(0, (this.larder[k] || 0) - n); else this.res[k] = Math.max(0, this.res[k] - n); },
  // 放进去，返回真放下多少
  tPut(k, n) {
    if (!(n > 0)) return 0;
    if (k === 'core') { this.core += Math.round(n); return Math.round(n); }
    if (!LARDER.has(k)) return this.add1(k, n);
    const was = this.larder[k] || 0; this.larIn(k, n); return this.larder[k] - was;
  },
  // ---- 价钱 ----
  // 卖第 i 份能换几个零件；买一份要几个
  lotPx(k, i = 0) { const M = this.mk, [n, , per, w] = SELL[k]; return n / per * (M.hot === k ? 1.5 : M.cold === k ? .7 : 1) * (M.dn[k] ?? 1) * DOWN ** i * (1 + RELK * this.relLv(w)); },
  // 钢芯弹跟着日子涨价，大约是一夜自产的三成，别的一直是那个价
  buyPx(k) { return Math.round((k === 'core' ? Math.round(clamp(partNight(this.hourN) * .28, 25, 95) / 5) * 5 : BUY[k].px) * (1 - RELK * this.relLv(BUY[k].w))); },
  // 一张货单算下来：bk 是 { sell: {什么: 几份}, buy: {…}, it: 要不要那件特别货 }
  bkSum(bk) {
    let gain = 0, spend = 0, out = 0, back = 0;
    for (const k in bk.sell) for (let i = 0; i < bk.sell[k]; i++) { gain += this.lotPx(k, i); out += SELL[k][0] * SELL[k][1]; }
    for (const k in bk.buy) { spend += this.buyPx(k) * bk.buy[k]; back += BUY[k].n * BUY[k].kg * bk.buy[k]; }
    if (bk.it && bk.it === itKey(this.mk.it)) { spend += this.mk.it.p; back += this.mk.it.t === 'bp' ? .5 : GUNKG; }
    gain = Math.floor(gain); return { gain, spend, net: gain - spend, out, back, kg: Math.max(out, back), left: Math.floor(this.mk.cash) + spend - gain };
  },
  // 填好以后库存、现货又变了（交了大单、工坊用掉了、换了货）：多出来的份数减掉
  bkTrim(bk, use = bk.use) {
    for (const k in bk.sell) { const n = Math.min(bk.sell[k], Math.floor(this.tFree(k, use) / SELL[k][0])); if (n > 0) bk.sell[k] = n; else delete bk.sell[k]; }
    for (const k in bk.buy) { const n = Math.min(bk.buy[k], this.mk.st[k] || 0); if (n > 0) bk.buy[k] = n; else delete bk.buy[k]; }
    if (bk.it !== itKey(this.mk.it)) bk.it = 0; return bk;
  },
  bkWhy(bk, use = bk.use) {
    const M = this.mk, s = this.bkSum(bk); if (!s.out && !s.back) return '货单是空的';
    for (const k in bk.sell) if (bk.sell[k] * SELL[k][0] > this.tFree(k, use)) return '库存不足';
    for (const k in bk.buy) if (bk.buy[k] > (M.st[k] || 0)) return '摊上缺货';
    return s.left < 0 ? '摊主零件不足' : s.net < 0 && this.res.part - (use?.part || 0) < -s.net ? '零件不足' : '';
  },
  // ---- 自动填：仓里多出来的卖掉，好吃的补到够几夜 ----
  // 留多少、补到多少。没设过的按仓库和人口算，-1 是不买卖
  keepOf(k) { const r = this.mk.rule.sell[k]; if (r !== undefined) return r; const lot = SELL[k][0], v = k === 'food' ? this.eatN() * 15 : k === 'meat' || k === 'spice' ? this.tCap(k) * .5 : LARDER.has(k) ? this.tCap(k) * .3 : k === 'med' ? Math.max(this.tCap(k) * .3, 40) : this.tCap(k) * .6; return Math.ceil(v / lot) * lot; },
  goalOf(k) { const r = this.mk.rule.buy[k]; if (r !== undefined) return r; const e = this.eatN(); if (k === 'core' || k === 'shell') return -1; if (k === 'cheese' && !(this.larder.corn > e)) return -1; const u = { food: e * 8, potato: -1, wheat: -1, wood: this.capR('wood') * .3, steel: this.capR('steel') * .5, med: 30, fuel: -1 }[k]; if (u !== undefined) return u < 0 ? -1 : Math.ceil(u / BUY[k].n) * BUY[k].n; return Math.max(10, Math.round(e * ({ meat: 1.5, spice: 1.2 }[k] || .75) / 10) * 10); },
  tradeAuto(kg, use) {
    const M = this.mk, bk = { sell: {}, buy: {}, use }, part = this.tRoom('part'), own = Math.max(0, (this.res.part - (use?.part || 0)) * .25);
    for (let go = 1; go;) {
      go = 0;
      for (;;) {        // 一公斤换得最多的先装，零件仓放不下的不卖
        const s = this.bkSum(bk); let b = null;
        for (const k in SELL) { const [n, w] = SELL[k], i = bk.sell[k] || 0, keep = this.keepOf(k), v = this.lotPx(k, i); if (keep < 0 || (M.dn[k] ?? 1) * DOWN ** i < .5 || this.tFree(k, use) - (i + 1) * n < keep || s.out + n * w > kg || s.left < v || s.net + v > part) continue; const q = v / (n * w); if (!b || q > b[0]) b = [q, k]; }
        if (!b) break; bk.sell[b[1]] = (bk.sell[b[1]] || 0) + 1; go = 1;
      }
      for (;;) {        // 最缺的先买，花的不超过卖的，外加手上零件的一小截
        const s = this.bkSum(bk); let b = null;
        for (const k in BUY) { const B = BUY[k], i = bk.buy[k] || 0, goal = this.goalOf(k), have = this.tHave(k) + i * B.n; if (goal <= 0 || have >= goal || i >= (M.st[k] || 0) || this.tRoom(k) < (i + 1) * B.n || s.back + B.n * B.kg > kg || s.spend + this.buyPx(k) > s.gain + own) continue; const q = have / goal; if (!b || q < b[0]) b = [q, k]; }
        if (!b) break; bk.buy[b[1]] = (bk.buy[b[1]] || 0) + 1; go = 1;
      }
    }
    return bk;
  },
  // 自己来回跑的那支，天亮在家等什么
  tradeWait(kg, use) { if (this.mk.cash < this.mkCap * .7) return '摊主零件不足'; const s = this.bkSum(this.tradeAuto(kg, use)); const v = s.gain + s.spend; return v < 8 || v < this.mk.cash * .25 && s.kg < kg * .6 ? '没有要买卖的货' : ''; },
  // ---- 一趟 ----
  tradeLoad(S, bk) {
    const M = this.mk, s = this.bkSum(bk), sold = [], bought = [];
    for (const k in bk.sell) if (bk.sell[k] > 0) { const n = SELL[k][0] * bk.sell[k]; this.tTake(k, n); sold.push([k, n]); M.dn[k] = (M.dn[k] ?? 1) * DOWN ** bk.sell[k]; }
    for (const k in bk.buy) if (bk.buy[k] > 0) { M.st[k] -= bk.buy[k]; bought.push([k, BUY[k].n * bk.buy[k]]); }
    const it = bk.it && bk.it === itKey(M.it) ? M.it : null; if (it) M.it = null;
    const cash = M.cash; M.cash = clamp(M.cash - s.net, 0, this.mkCap * 1.5); if (s.net < 0) this.res.part = Math.max(0, this.res.part + s.net);
    S.bk = { sold, bought, it, gain: s.gain, spend: s.spend, kg: s.kg, cash: cash - M.cash };
  },
  // 回来了。没走到就掉头的，货原样带回来，摊位上当没来过；keep 是路上还剩几成
  tradeHome(S, G) {
    const b = S.bk; delete S.bk; if (!b) return null;
    const M = this.mk, keep = G.keep ?? 1, net = b.gain - b.spend, got = {}, put = (k, n) => { const v = this.tPut(k, n); if (v > 0) got[k] = (got[k] || 0) + v; };
    if (!G.deal) {
      for (const [k, n] of b.sold) { this.tPut(k, n * keep); M.dn[k] = Math.min(1, (M.dn[k] ?? 1) / DOWN ** (n / SELL[k][0])); }
      for (const [k, n] of b.bought) M.st[k] = (M.st[k] || 0) + n / BUY[k].n; if (b.it && !M.it) M.it = b.it;
      M.cash = clamp(M.cash + (b.cash ?? net), 0, this.mkCap * 1.5); if (net < 0) this.add1('part', -net * keep);
      return { ok: 0, keep, sold: b.sold, got, part: 0 };
    }
    for (const [k, n] of b.bought) put(k, Math.round(n * keep));
    const part = net > 0 ? this.add1('part', Math.round(net * keep)) : net; let it = null;
    if (b.it && rand() < keep) { const q = b.it; if (q.t === 'bp') { this.unlock(q.id); it = ['bp', q.id, 0]; } else it = ['whole', q.id, this.itNew(q.id, q.q, { hp: q.hp }).u]; }
    for (const [k, n] of b.sold) M.rel[SELL[k][3]] += n / SELL[k][2]; for (const [k, n] of b.bought) M.rel[BUY[k].w] += n / BUY[k].n * BUY[k].px; M.n++;
    return { ok: 1, keep, sold: b.sold, got, part, gain: b.gain, spend: b.spend, it };
  },
  // ---- 每天 ----
  // 大单没交齐就散了：交过的按市价付
  bigOff(wait) { const M = this.mk, b = M.big; if (b.got > 0) M.due.push({ c: this.cyc + 1, w: b.w, r: { part: Math.max(1, Math.round(b.got / PERS[b.k] * .9)) } }); M.big = null; M.bigAt = this.cyc + wait; },
  // 读档时看一眼是不是刚换了据点：这边不收的大单结掉，摊位天亮重新进货
  tradeMove() {
    const M = this.mk; if (M.big && !SELL[M.big.k]) this.bigOff(4);
    if ((M.at || 'bay') === MAPID) return; M.at = MAPID; if (!M.on) return;
    // 特别货这边没有的收走，不然买了也用不了
    if (M.it && (!knows(M.it.id, MAPID) || !GUN[M.it.id])) M.it = null;
    M.nx = Math.min(M.nx, this.cyc); if (!SELL[M.hot]) M.hot = ''; if (!SELL[M.cold]) M.cold = ''; for (const k in M.st) if (!BUY[k]) delete M.st[k];
  },
  tradeOpen() { const M = this.mk; if (M.on) return; M.on = 1; M.at = MAPID; M.cash = this.mkCap; M.bigAt = this.cyc + 7; this.restock(); if (!this.quiet) this.emit('railStory', { text: MAPID === 'bay' ? '货运站的黑板上写着：铁桥底下收粮食、收木料，付零件。' : '电台里有鼠在报价。\n铁桥底下收货，付零件。' }); },
  restock() {
    const M = this.mk, e = this.eatN(), K = Object.keys(SELL).filter(k => k !== 'meat' && k !== 'spice' && this.tHave(k) >= SELL[k][0]), one = L => L[rand() * L.length | 0] || '', r = v => Math.max(1, Math.round(v * rr(.7, 1.3) / 10));
    M.nx = this.cyc + 4; M.hot = rand() < .8 ? one(K) : ''; M.cold = rand() < .6 ? one(K.filter(k => k !== M.hot)) : '';
    M.st = { meat: r(e * 1.1), spice: r(e * .9), core: rand() < .8 ? 1 + (rand() < .35) : 0, shell: r(clamp(this.capR('shell') * .03, 10, 60)) }; M.st[rand() < .5 ? 'fish' : 'cheese'] = r(e * .7); if (rand() < .45) M.st.fish ||= r(e * .5), M.st.cheese ||= r(e * .5);
    if (MAPID !== 'bay') { const lot = (k, v) => M.st[k] ??= Math.max(1, Math.round(v * rr(.7, 1.3) / BUY[k].n)), Q = { food: e * 7, potato: e * 5, wheat: e * 5, wood: this.capR('wood') * .3, steel: this.capR('steel') * .22, med: 45, fuel: 40 }; for (const k in BUY) if (Q[k]) lot(k, Q[k]); for (const k in M.st) if (!BUY[k]) delete M.st[k]; }
    M.it = rand() < .32 ? this.tradeItem() : null;
  },
  // 特别货。超前的没有卖的：落后了才有当前这一级的图纸，别的是稀有轻武器的图纸，或者一件早就会造的重武器
  tradeItem() {
    const next = this.tierId(), p = v => Math.max(20, Math.round(v / 5) * 5);
    if (next && next !== 'stokes' && this.findLead(next) < -.3 && rand() < .55) return { id: next, t: 'bp', p: p(costOf(next).part * .5 + partNight(this.hourN) * 1.6) };
    const id = this.rarePick(); if (id) return { id, t: 'bp', p: p(costOf(id).part * 1.2 + partNight(this.hourN) * .5) };
    const L = Object.keys(GUN).filter(g => heavy(g) && isHere(g) && this.know(g) && clsOf(g) !== 'sup' && this.findLead(g) <= .3).sort((a, b) => atOf(b) - atOf(a)).slice(0, 5); if (!L.length) return null;
    const g = L[rand() * L.length | 0], q = rand() < .3 ? 3 : 2; return { id: g, t: 'whole', q, hp: 60 + rand() * 35 | 0, p: p(costOf(g).part * (q > 2 ? 1.15 : .85)) };
  },
  tradeDay() {
    const M = this.mk; if (!M.on) { if (this.sqMax && (MAPID !== 'bay' || this.kn.rail > 0)) this.tradeOpen(); return; }        // 河湾要去过货运站才听说；别的据点没有货运站，电台一通就知道
    const cap = this.mkCap; if (M.cash < cap) M.cash = Math.min(cap, M.cash + cap / FILL);
    for (const k in M.dn) if ((M.dn[k] += (1 - M.dn[k]) * UP) > .985) delete M.dn[k];
    if (this.cyc >= M.nx) this.restock();
    for (const d of M.due.filter(d => this.cyc >= d.c)) this.bigPay(d); M.due = M.due.filter(d => this.cyc < d.c);
    const b = M.big; if (b && this.cyc > b.c) { this.bigOff(5 + (rand() * 4 | 0)); if (!this.quiet) this.emit('bulk', { s: 'off', w: b.w }); }
    if (!M.big && this.cyc >= M.bigAt) this.bigNew();
  },
  // ---- 大单：隔些夜有一家要一大批货，直接从营地装船，不用派小队。专挑仓里堆得多的 ----
  bigNew(want) {
    const M = this.mk, C = Object.keys(SELL).filter(k => k !== 'meat' && k !== 'spice').map(k => [k, this.tHave(k) / this.tCap(k)]).filter(([k, f]) => want ? k === want : f > .42 && this.tHave(k) >= SELL[k][0] * 3);
    if (!C.length) { M.bigAt = this.cyc + 3; return false; }
    let r = rand() * C.reduce((a, q) => a + q[1] ** 2, 0), k = C[0][0]; for (const q of C) if ((r -= q[1] ** 2) <= 0) { k = q[0]; break; }
    const [, , per, w] = SELL[k], n = nice(Math.max(SELL[k][0] * 3, this.tCap(k) * rr(.28, .46))), V = n / per * 1.55, why = ORDER[LARDER.has(k) ? 'food' : k];
    M.big = { w, k, n, got: 0, c: this.cyc + 6, r: this.bigPrize(V), y: why[rand() * why.length | 0] }; if (!this.quiet) this.emit('bulk', { s: 'new', w, k, n }); return true;
  },
  bigPrize(V) {
    const L = Object.keys(GUN).filter(g => heavy(g) && isHere(g) && this.know(g) && this.findLead(g) <= .3 && costOf(g).part > V * .5 && costOf(g).part < V * 1.5).sort((a, b) => atOf(b) - atOf(a)).slice(0, 4), u = rand();
    if (L.length && u < .5) return { gun: L[rand() * L.length | 0] };
    if (u < .78 || V < 60) return { meat: Math.max(10, Math.round(V * .62 / 20) * 10), spice: Math.max(10, Math.round(V * .38 / 15) * 10) };
    return { core: Math.max(3, Math.round(V / this.buyPx('core')) * 3) };
  },
  bigGive(n) {
    const M = this.mk, b = M.big; if (!b) return 0; n = Math.min(Math.floor(n), b.n - b.got, this.tHave(b.k)); if (!(n > 0)) return 0;
    this.tTake(b.k, n); b.got += n; M.rel[b.w] += n / SELL[b.k][2];
    if (b.got >= b.n) { M.due.push({ c: this.cyc + 2, w: b.w, r: b.r }); M.big = null; M.bigAt = this.cyc + 8 + (rand() * 5 | 0); this.emit('bulk', { s: 'done', w: b.w }); } return n;
  },
  bigPay(d) { const got = []; for (const k in d.r) { if (k === 'gun') { this.itNew(d.r.gun, 3); got.push(['gun', d.r.gun]); } else { const v = Math.round(this.tPut(k, d.r[k])); if (v > 0) got.push([k, v]); } } if (!this.quiet) this.emit('bulk', { s: 'pay', w: d.w, got }); },
  // 钢芯弹：入夜发一夜的，步枪和机枪多穿一只
  coreNight() { this.coreT = this.core > 0 ? 1 : 0; if (this.coreT) this.core--; },
};
export const coreFit = G => G.cl === 'rifle' || G.cl === 'lmg' || G.cl === 'hmg';
