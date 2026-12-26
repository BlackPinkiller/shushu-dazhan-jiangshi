// 营地：炊事班、鸡舍、伙房。生命值和士气也在这儿管。挂在 Sim 上用；菜园在 farm.js，后院什么样在 yard.js，界面在 campui.js
// 加一道菜：DISH 里插一行，图在 tools/paint/farm.py 里画。存档记的是 id
import { rand, clamp } from './base.js'; import { KP } from './rats.js'; import { CROP, FOOD, PLOTMAX, FRUIT } from './farm.js';
export { CROP, FOOD, PLOTMAX };
export const CAMP_N = 3, GARDEN_N = 5;        // 第几夜起有炊事班、有菜园
// k 哪一类，c 用掉什么，hp 回多少生命，mo 涨多少士气，fx 今晚的加成
export const DISH = {
  oat: { k: 'main', n: '燕麦粥', a: 'd_oat', c: {}, hp: 25 }, rice: { k: 'main', n: '白米饭', a: 'd_rice', c: { rice: 2 }, hp: 35, mo: 18 }, bake: { k: 'main', n: '烤土豆', a: 'd_bake', c: { potato: 2 }, hp: 45, mo: 6 }, bread: { k: 'main', n: '面包', a: 'd_bread', c: { flour: 2 }, hp: 32, mo: 9 }, noodle: { k: 'main', n: '鸡蛋面', a: 'd_noodle', c: { flour: 2, egg: 1 }, hp: 42, mo: 14 }, corn: { k: 'main', n: '煮玉米', a: 'd_corn', c: { corn: 2 }, hp: 38, mo: 11 }, gruel: { k: 'main', n: '干粮糊', a: 'd_gruel', c: { ration: 1 }, hp: 34, mo: 5 },
  egg: { k: 'dish', n: '炒鸡蛋', a: 'd_egg', c: { egg: 2 }, mo: 4, fx: { acc: .04 }, d: '命中率 +4%' }, carrot: { k: 'dish', n: '炖胡萝卜', a: 'd_carrot', c: { carrot: 2 }, mo: 3, fx: { dark: .1 }, d: '无照明处命中率 +10%' }, pea: { k: 'dish', n: '豌豆炖肉', a: 'd_pea', c: { pea: 1, can: 1 }, mo: 6, fx: { rl: .06 }, d: '装填速度 +6%' }, roast: { k: 'dish', n: '烤鸡', a: 'd_roast', c: { hen: 1 }, hp: 10, mo: 14 },
  tomegg: { k: 'dish', n: '番茄炒蛋', a: 'd_tomegg', c: { tomato: 1, egg: 1 }, mo: 9, fx: { acc: .04 }, d: '命中率 +4%' }, cabbage: { k: 'dish', n: '白菜炖肉', a: 'd_cabbage', c: { cabbage: 1, can: 1 }, hp: 12, mo: 8 }, pie: { k: 'dish', n: '苹果派', a: 'd_pie', c: { flour: 1, apple: 2 }, mo: 18 },
  veg: { k: 'soup', n: '蔬菜汤', a: 's_veg', c: { carrot: 1, potato: 1 }, mo: 7 }, pump: { k: 'soup', n: '南瓜浓汤', a: 's_pump', c: { pumpkin: 1 }, hp: 20 }, shroom: { k: 'soup', n: '蘑菇鸡汤', a: 's_shroom', c: { shroom: 1, hen: 1 }, mo: 5, fx: { med: 1 }, d: '受伤的鼠鼠少休息一夜' }, tom: { k: 'soup', n: '番茄白菜汤', a: 's_tom', c: { tomato: 1, cabbage: 1 }, hp: 8, mo: 9 },
};
export const KIND = { main: '主食', dish: '菜', soup: '汤' };
// 伙房四级：一顿几道菜、有没有汤、几名炊事员
export const STOVE = [{ n: '土灶', dish: 0, soup: 0, cook: 1, cost: 0, d: '每顿一道主食' }, { n: 'Hf.13 野战炊事车', dish: 1, soup: 0, cook: 2, cost: 5000, d: '每顿一道主食、一道菜，炊事员 2 只' }, { n: 'M1937 野战灶', dish: 1, soup: 1, cook: 3, cost: 90000, d: '每顿一道主食、一道菜和汤，炊事员 3 只' }, { n: 'MKT 拖车厨房', dish: 2, soup: 1, cook: 4, cost: 900000, d: '每顿一道主食、两道菜和汤，后半夜加送宵夜，炊事员 4 只' }];
// 炊事班、菜园能派几只（伙房四级各几只；两块地一只）。派进去的每只：做饭效率、菜园收获加几成；一只炊事员趁热送得完几只
export const STAGE = [0, 30, 60, 90];       // 名单上到多少只，营地长大一步
const COOKS = [2, 4, 6, 8], HOT = 6, HOTK = .05; export const cookV = r => .05 + .002 * r.lv + (r.pro === 'cook' ? .08 : 0), farmV = r => .06 + .003 * r.lv + (r.pro === 'farm' ? .1 : 0), GROW = .04;
const PCOST = [400, 900, 2000, 4500, 10000, 22000, 46000, 90000, 180000, 340000];
export const campNew = () => ({ lv: 1, food: { potato: 4, carrot: 3 }, seed: ['potato', 'carrot'], plots: [0, 1, 2, 3].map(i => ({ c: i & 1 ? 'carrot' : 'potato', t: 0 })), hens: 0, hk: 0, b: {}, tree: [], har: {}, comp: 0, autoF: 1, post: {}, rodX: 0, sz: 1, menu: { auto: 1, main: 'oat', dish: [], soup: null }, mor: 50, ate: null, ml: 1 });
export const morK = m => m >= 85 ? .1 : m >= 70 ? .06 : m >= 60 ? .03 : 0, morTxt = m => m >= 85 ? ['士气高昂', '装填速度 +10%，不受尖啸影响'] : m >= 70 ? ['士气良好', '装填速度 +6%'] : m >= 60 ? ['士气稳定', '装填速度 +3%'] : ['士气一般', '无加成'];
export const Camp = {
  get campOn() { return this.night >= CAMP_N; }, get gardenOn() { return this.night >= GARDEN_N; }, get stove() { return STOVE[this.camp.lv - 1]; },
  hpOf(r) { return r.hp ?? 100; },
  // ---- 炊事班和菜园的鼠鼠（12-26 她要的：“我可以分配其他鼠去炊事班,提高做饭效率分发效率,以及种菜的收获和数量”）----
  crew(k) { return this.bench().filter(r => r.job === k).slice(0, this.crewCap(k)); }, crewCap(k) { return k[1] === '_' ? this.pOpen(k.slice(2)) ? 3 : 0 : k === 'nurse' || k === 'doc' ? this.medOn ? this.ward[k] : 0 : k === 'cook' ? this.campOn ? COOKS[this.camp.lv - 1] : 0 : this.gardenOn ? Math.ceil(this.camp.plots.length / 2) : 0; },
  get cookN() { return this.stove.cook + this.crew('cook').length; }, get cookK() { return this.crew('cook').reduce((a, r) => a + cookV(r), 0); }, get farmK() { return this.crew('farm').reduce((a, r) => a + farmV(r), 0); }, get growK() { return this.crew('farm').length * GROW; },
  // 趁热送到的占几成：炊事员的只数对墙上的只数
  get hotK() { let n = 0; for (const s of this.slots) if (s.r) n += 1 + this.ldHave(s); return n ? Math.min(1, this.cookN * HOT / n) : 1; }, hotN() { let n = 0; for (const s of this.slots) if (s.r) n += 1 + this.ldHave(s); return [Math.min(n, this.cookN * HOT), n]; },
  // 派一只去、叫一只回来。r 不给就自己挑：先挑本来就会的，再挑等级高的（八个岗位谁去都一样，挑等级低的），装填手留给炮
  crewAdd(k, r) { if (this.crew(k).length >= this.crewCap(k)) return null; r = r || this.bench().filter(q => !q.core && !KP[q.job] && (k === 'doc') === (q.pro === 'doc')).sort((a, b) => (b.pro === k) - (a.pro === k) || (a.cls === 'loader') - (b.cls === 'loader') || (k[1] === '_' ? a.lv - b.lv : b.lv - a.lv))[0]; if (!r) return null; r.job = k; this.tune(); return r; },
  crewOff(r) { r.job = 'part'; this.tune(); },
  // ---- 吃 ----
  can(id, use = {}) { const c = DISH[id].c; for (const f in c) if ((this.camp.food[f] || 0) - (use[f] || 0) < c[f]) return false; return true; },
  // 今天端上来什么：自己配的按她点的来，材料不够就往下换；自动的看缺什么补什么
  menuNow() {
    const C = this.camp, S = this.stove, use = {}, out = [], take = id => { for (const f in DISH[id].c) use[f] = (use[f] || 0) + DISH[id].c[f]; out.push(id); };
    const L = this.rats.filter(r => !r.out), hurt = L.length ? L.reduce((a, r) => a + 100 - this.hpOf(r), 0) / L.length : 0, val = id => { const q = DISH[id], f = q.fx || {}; return (q.hp || 0) * Math.min(1, .15 + hurt / 45) + (q.mo || 0) * (C.mor < 90 ? 1.5 : .4) + (f.acc || 0) * 260 + (f.dark || 0) * 90 + (f.rl || 0) * 230 + (f.med ? this.rats.some(r => r.hurt > 0) ? 22 : 3 : 0); };
    const pick = (k, want) => { if (!C.menu.auto && want && this.can(want, use)) return take(want); if (!C.menu.auto && !want) return k === 'main' ? take('oat') : 0; let b = null, bs = -1; for (const id in DISH) if (DISH[id].k === k && !out.includes(id) && this.can(id, use)) { let v = val(id); for (const f in DISH[id].c) v *= Math.min(1, .5 + .1 * (C.food[f] || 0)); if (v > bs) { bs = v; b = id; } } if (b) take(b); };
    pick('main', C.menu.main); for (let i = 0; i < S.dish; i++) pick('dish', C.menu.dish[i]); if (S.soup) pick('soup', C.menu.soup); return { L: out, use, fruit: C.mor < 92 && FRUIT.find(f => C.food[f] > 0) || null };
  },
  // 开饭：扣食材、回血、涨士气，记下今晚的加成
  eat() {
    if (this.fed || !this.campOn) return; this.fed = 1; const C = this.camp, m = this.menuNow(); let hp = 0, mo = 0; this.mfx = {}; for (const f in m.use) C.food[f] -= m.use[f]; const ck = 1 + this.cookK, hot = this.hotK; for (const id of m.L) { const q = DISH[id]; hp += (q.hp || 0) * ck; mo += (q.mo || 0) * (1 + (ck - 1) / 2); for (const f in q.fx) this.mfx[f] = (this.mfx[f] || 0) + q.fx[f] * (f === 'med' ? 1 : ck); } hp = Math.round(hp + 10 * hot); mo = Math.round(mo); this.mfx.rl = (this.mfx.rl || 0) + HOTK * hot; if (m.fruit) { C.food[m.fruit]--; mo += 8; }
    for (const r of this.rats) if (!r.out) { r.hp = Math.min(100, this.hpOf(r) + hp); if (this.mfx.med && r.hurt > 0) r.heal = (r.heal || 0) + 1; } C.mor = clamp(C.mor + mo, 0, 100); C.ate = { L: m.L, fruit: m.fruit, hp, mo, hot }; this.emit('ate', C.ate);
  },
  // ---- 早上：鸡下蛋、地里收（farm.js）、伤口长一半、医务室手术（med.js）----
  campDay(won) {
    const C = this.camp; this.fed = 0; this.mfx = {}; this.snack = 0; if (!won) { for (const r of this.rats) r.hp = 100; C.mor = Math.max(0, C.mor - 8); this.dayFood = null; return; }
    for (const r of this.rats) r.hp = Math.min(100, Math.round(this.hpOf(r) + (100 - this.hpOf(r)) * (.5 + this.mornK))); C.mor = C.mor > 40 ? Math.max(40, C.mor - (this.postE('camp') > 2 ? 6 : 7)) : Math.min(40, C.mor + 4); const got = {};
    if (C.hens > 0) { got.egg = Math.max(1, Math.round(C.hens * .7)); if ((C.hk = (C.hk || 0) + 1) >= Math.max(2, 6 - C.hens)) { C.hk = 0; got.hen = 1; } }
    this.farmDay(got); this.dayFood = got; this.medDay(); this.grow();
  },
  campStep() { if (this.phase === 'day') { if (!this.fed && this.pt > 3) this.eat(); } else if (this.phase === 'night' && this.camp.lv > 3 && !this.snack && this.pt > this.plan.T * .62) { this.snack = 1; for (const r of this.rats) if (!r.out) r.hp = Math.min(100, this.hpOf(r) + 12); for (const s of this.slots) if (s.r) s.meal = 8; this.emit('snack', {}); } },
  // ---- 花零件 ----
  plotCost() { const n = this.camp.plots.length; return n >= PLOTMAX ? 1e99 : PCOST[n - 4]; }, buyPlot() { const c = this.plotCost(); if (!this.gardenOn || this.money < c) return false; this.money -= c; this.camp.plots.push({ c: this.pickCrop(this.camp.plots.length), t: 0 }); return true; },
  stoveCost() { return this.camp.lv >= STOVE.length ? 1e99 : STOVE[this.camp.lv].cost; }, buyStove() { const c = this.stoveCost(); if (!this.campOn || this.money < c) return false; this.money -= c; this.camp.lv++; return true; },
  // 名单长了，营地跟着长大；只长不缩
  grow() { const n = this.rats.length, k = 1 + STAGE.filter(v => v && n >= v).length; if (k > this.camp.sz) { this.camp.sz = k; this.emit('grow', { k }); } },
  // ---- 士气 ----
  get morK() { return this.campOn ? morK(this.camp.mor) : 0; }, get high() { return this.campOn && this.camp.mor >= 85; },
};
