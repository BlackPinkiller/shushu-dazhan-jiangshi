// 营地：建筑（几级、摆哪块地、谁去盖）、城墙和塔、菜地、伙房、床位、士气相关的加成。挂在 Sim 上用
// 盖房子要派鼠鼠去，多一只只快一点；盖到一半也能换人。位置：空地（SITE），菜地、城墙、塔不占地。有些能盖好几份（MORE），每份自己升级、自己占一块地
import { here } from './places.js';
import { Retrofit } from './retrofit.js';
import { MAPID } from './realm.js';
import { SITE, CLEAR, landEdge } from './lot.js';
import { clearingPoint, resolveLot, planFor, aimAt, optionsFor, needsCompactSite, upgradeSpot, settleCamp, occupies } from './placement.js';
import { rand, rr, clamp, REST } from './base.js'; import { seasonOf, sdayOf, SLEN, SPR, AUT, WIN } from './weather.js'; import { heavy } from './goods.js'; import { SEAT, moraleOf } from './rats.js'; import { nightLen } from './stage.js';
const B = (n, pre, L, im, d, c, t, o = {}) => ({ n, pre, L, im, d, c, t, S: 'L', ...o });
// 没有哪样按第几夜锁（12-27 她定：“应该根据已有资源来解锁”，“可以把资源需求上调, 让他卡在某些天数之后才能轻松解锁, 提前解锁需要付出的资源对于当时状态会稍微多, 再提前就资源不可能够”）。
// pre 先要有哪座建筑（@trip 是先探索过一次），只管头一级的次序；c 每级的价钱就是节奏，照 tools/eco.mjs 量出来的收入定；t 一只没练过的盖多少秒
export const BLD = {
  beds: B('鼠窝', '', ['两顶帐篷', '铁皮棚屋', '集装箱楼', '带水箱的大屋'], ['s_beds', 's_beds2', 's_beds3', 's_beds4'], ['床位 8', '床位 24', REST ? '床位 56，疲劳恢复 +50%' : '床位 56', '床位 120，雨天不降士气'], [{ wood: 20 }, { wood: 110, part: 15 }, { wood: 500, part: 200 }, { wood: 1600, part: 900, build: 60 }], [10, 300, 3000, 10800], { soft: 1 }),
  saw: B('伐木场', 'beds', ['伐木场', '带锯棚', '锯木厂'], ['s_saw', 's_saw', 's_saw'], ['可派鼠鼠伐木', '木料产量 +60%', '木料产量 +150%'], [{ wood: 15 }, { wood: 130, part: 45 }, { wood: 500, part: 320, build: 15 }], [15, 600, 3600], { S: 'M', flat: 1 }),
  shop: B('工坊', MAPID === 'port' ? 'beds' : 'saw', ['露天工作台', '铁皮工棚', '砖墙车间', '铸炮车间', '兵工厂'], ['s_bench', 's_shop2', 's_shop3', 's_shop3', 's_shop3'], ['制造人员 2，可造步枪、手榴弹、滚木', '制造人员 4，可造冲锋枪、维修重武器', '制造人员 6，可造现代武器，造重武器时可同时造弹药、轻武器，每批弹药 +40%', '制造人员 8，可造重型支援武器，每批弹药 +130%', '制造人员 10，制造速度 +25%，每批弹药 +200%'], [{ wood: 30 }, { wood: 160, part: 80 }, { wood: 800, part: 650, build: 20 }, { part: 2200, build: 100 }, { part: 5200, build: 240 }], [20, 900, 4800, 14400, 28800]),
  fire: B('篝火', 'beds', ['篝火'], ['s_fire'],
    ['接待访客，士气惩罚减半，靠近鼠窝再加快' + (REST ? '精力' : '生命') + '恢复'],
    [{ wood: 8 }], [10], { S: 'M', flat: 1, roof: 1 }),
  lab: B('研究所', 'shop', ['研究棚', '研究所'], ['s_lab1', 's_lab2'], ['研究员 2', '研究员 4，可研究高级项目'], [{ wood: 40 }, { wood: 800, part: 700, build: 30 }], [60, 5400], { S: 'M' }),
  table: B('饭棚', 'farm', ['饭棚'], ['s_table'], ['菜品效果 +50%'], [{ wood: 35, part: 4 }], [60], { soft: 1 }),
  ammo: B('弹药棚', 'shop', ['弹药棚'], ['s_ammo'], ['每批弹药 +30%，挨着工坊再 +10%'], [{ wood: 45, part: 10 }], [90], { soft: 1 }),
  depot: B('仓库', 'shop', ['木棚仓库', '木板仓库', '铁皮仓库', '集装箱仓库'], ['s_depot', 's_depot', 's_depot', 's_depot'], ['材料上限 ×2.5', '材料上限 ×7', '材料上限 ×18', '材料上限 ×45'], [{ wood: 45 }, { wood: 320, part: 110 }, { wood: 1200, part: 600, build: 25 }, { wood: 3200, part: 2400, build: 120 }], [60, 900, 3600, 10800]),
  radio: B('电台', 'shop', ['电台', '发电机'], ['s_radio', 's_radio'], ['开放探索，提前 2 夜预警，支援快 10%', '停电后 1 秒恢复照明'], [{ wood: 40, part: 20 }, { part: 2600, fuel: 40, build: 110 }], [120, 5400], { S: 'M' }),
  med: B('医务室', 'farm', ['救护帐篷', '医务室', '战地医院', '野战医院'], ['s_med0', 's_med1', 's_med2', 's_med3'], ['病床 2，护士 2', '病床 4，护士 4', '病床 8，恢复速度 +100%', '病床 16，可治疗重伤'], [{ wood: 40, part: 6 }, { wood: 220, part: 110, med: 6 }, { wood: 700, part: 500, build: 40, med: 14 }, { part: 2200, build: 110, med: 40 }], [60, 1200, 3600, 10800], { soft: 3 }),
  board: B('训练场', 'lab', ['训练场'], ['s_board'], ['可带徒弟，训练经验 +50%'], [{ wood: 70, part: 12 }], [120], { S: 'M', flat: 1 }),
  smoke: B('熏房', 'farm', ['熏房'], ['s_smoke'], ['口粮消耗 −15%，探索口粮重量 −30%'], [{ wood: 260 }], [180], { S: 'M' }),
  farm: B('菜地', 'shop', ['2 块', '4 块', '8 块', '14 块'], [], ['2 块地', '4 块地', '8 块地', '14 块地'], [{ wood: 8 }, { wood: 40 }, { wood: 200, part: 30 }, { wood: 800, part: 220 }], [10, 180, 900, 2700], { fix: 1 }),
};
// 干活、存东西的都能造好几座（12-29 她说“让这类功能型建筑能造多座吧”），研究、伐木这些第二座起打折，见 retrofit.js 的 NTH；工坊每座单独干活，不打折。篝火、饭棚、电台、熏房多造没有用处，照旧一座。其余编号留着，旧营地里已有的仍可用
const expandable = new Set(['beds', 'depot', 'shop', 'saw', 'lab', 'med', 'board', 'ammo']);
const REP = ['beds', 'saw', 'shop', 'lab', 'ammo', 'depot', 'med', 'board', 'fire', 'table'], SAME = { fire: '士气不叠加', table: '士气不叠加' };
export const KIN = {}; for (const k of Object.keys(BLD)) KIN[k] = [k]; for (const k of REP) for (let i = 2; i < 7; i++) { const q = `${k}_${i}`; BLD[q] = { ...BLD[k], of: k, d: SAME[k] ? BLD[k].d.map(() => SAME[k]) : BLD[k].d }; KIN[k].push(q); }
export const baseOf = k => BLD[k]?.of || k;
if (MAPID === 'port') BLD.saw.no = 1;        // 海边没有树，木料靠拆船、买、河湾送
export { SITE };
export const ZK = k => (k = baseOf(k)) === 'med' ? .78 : k === 'lab' ? .82 : BLD[k]?.S === 'M' ? .85 : 1;
// 别的据点没那么多地：钢厂只有厂房顶上几块，海边的盐碱
const FARMN = { mill: 5, port: 5 }[MAPID] || 99, WOODK = { port: .3 }[MAPID] || 1;
const AWAY = MAPID === 'bay' ? 1 : .35;        // 别的据点房子要重盖：手艺都会了，工时短
export const BEDN = [0, 8, 24, 56, 120], OPEN = [0, 2, 4, 8, 14], FORD = [0, 1, 2, 3, 4, 5, 8, 10, 12, 9, 11, 13, 6, 7];        // 菜地几级开几块、先开哪块
// 城墙第几级：[木料, 零件, 建材]，多少活。到那时候轻松够的钟点大约是 .07 .3 .5 2.3 4.5 8 13 20 29 40 54 72
const WL = [[30], [60], [90, 10], [420, 45], [700, 75], [1000, 120, 12], [1500, 200, 18], [2100, 320, 27], [2900, 500, 40], [3900, 800, 60], [5100, 1200, 90], [6600, 1800, 130]],
  // 别的据点从 4 级修起，要钢材。一张图四十小时、八级，头一级先补好
  WS = [0, 0, 0, 0, [700, 300, 0, 20], [1000, 800, 0, 70], [1300, 1600, 40, 130], [1600, 2600, 60, 210], [1900, 3800, 90, 300], [2200, 5200, 120, 390], [2500, 6800, 150, 490], [2800, 8600, 180, 600]],
  WC = l => { const o = {}, L = MAPID === 'bay' ? WL[l] : WS[l]; ['wood', 'part', 'build', 'steel'].forEach((k, i) => L[i] && (o[k] = L[i])); return o; }, WT = [20, 90, 150, 480, 900, 1500, 2400, 3600, 4800, 6000, 7200, 9000];
// 菜：几夜熟、一块地收几份食材、春夏秋冬（0 不长、1 能种、2 丰收）、做成什么、吃了有什么用
// 每份菜的用料，未列出的只用自身一份。
const RECIPE = {
  wheat: { wheat: 1 },
  cabbage: { cabbage: .7, meat: .3 },
  pea: { pea: .7, meat: .3 },
  shroom: { shroom: .7, meat: .3 },
  tomato: { tomato: .7, egg: .2, spice: .2 },
  pumpkin: { pumpkin: .8, spice: .3 },
  berry: { berry: .8, spice: .3 },
  fish: { potato: .6, fish: .25 },
  cheese: { corn: .6, cheese: .25 },
};
export const CROP = {
  potato: { n: '土豆', t: 2, y: 9, s: [1, 1, 2, 0], dish: '烤土豆', d: '生命恢复 +30%', k: { hp: .3 } },
  carrot: { n: '胡萝卜', t: 1.6, y: 6, s: [2, 1, 2, 1], dish: '炖胡萝卜', d: '精准 +4%', k: { acc: .04 } },
  wheat: { n: '小麦', t: 2, y: 9, s: [1, 2, 1, 0], dish: '面包', d: '额外士气 +1 格', k: { mor: 1 } },
  pea: { n: '豌豆', t: 2, y: 8, s: [2, 1, 1, 0], dish: '豌豆炖肉', d: '换弹速度 +5%', k: { rl: .05 } },
  cabbage: { n: '白菜', t: 2, y: 8, s: [1, 0, 2, 1], dish: '白菜炖肉',
    ...(REST ? { d: '精力恢复 +20%', k: { en: .2 } } : { d: '生命恢复 +20%', k: { hp: .2 } }) },
  tomato: { n: '番茄', t: 2.4, y: 9, s: [0, 2, 1, 0], dish: '番茄炒蛋', d: '精准 +3%，额外士气 +1 格', k: { acc: .03, mor: 1 } },
  corn: { n: '玉米', t: 3, y: 14, s: [0, 2, 1, 0], dish: '煮玉米', d: '生命恢复 +20%，额外士气 +1 格', k: { hp: .2, mor: 1 } },
  shroom: { n: '蘑菇', t: 2, y: 7, s: [1, 0, 1, 1], dish: '蘑菇鸡汤', d: '伤势恢复 +25%', k: { heal: .25 } },
  berry: { n: '草莓', t: 3, y: 7, s: [2, 1, 0, 0], dish: '草莓酱', d: '额外士气 +2 格', k: { mor: 2 } },
  pumpkin: { n: '南瓜', t: 4, y: 20, s: [0, 1, 2, 0], dish: '南瓜浓汤', d: '生命恢复 +50%', k: { hp: .5 } },
  // 种不出来的两样，贸易站买（trade.js）
  fish: { n: '熏鱼', t: 9, y: 0, s: [0, 0, 0, 0], buy: 1, dish: '熏鱼炖土豆', d: '精准 +5%，换弹速度 +5%', k: { acc: .05, rl: .05 } },
  cheese: { n: '奶酪', t: 9, y: 0, s: [0, 0, 0, 0], buy: 1, dish: '奶酪焗玉米', d: '伤势恢复 +25%，额外士气 +2 格', k: { heal: .25, mor: 2 } } };
// 一份菜用哪几样食材：没写的就是它自己。鸡蛋是鸡舍下的，不能种
for (const [c, w] of Object.entries(RECIPE)) CROP[c].w = w;
export const mixOf = c => CROP[c].w || { [c]: 1 }, ingN = c => ({ egg: '鸡蛋', meat: '罐头肉', spice: '调料' })[c] || CROP[c].n;
// 种子是小队带回来的：农场、小镇、超市一共探索过几次就有
export const SEEDN = { potato: 0, carrot: 0, wheat: 1, cabbage: 2, pea: 3, tomato: 5, corn: 7, shroom: 9, berry: 12, pumpkin: 16 };

// 舞台纵深做等距换算。医务室和鼠窝升满后屋檐很宽，按两座大屋的间距判邻近。
const near = (a, b, limit = 460) => a && b && Math.hypot(a.x - b.x, (a.y - b.y) * 1.6) < limit;
const CARE_RANGE = 650;
const TOWN = [4, 40, 100, 150];
export const Site = {
  ...Retrofit,
  siteInit() { this.landLevel = 0; this.mods = {}; this.guideV = 4; this.milestones = {}; this.b = {}; this.at_ = {}; this.lotXY = {}; this.ups = []; this.plots = Array.from({ length: 14 }, () => ({ c: '', g: 0 })); this.hens = 0; this.mealsInit(); this.forest = 1; this.mlog = {}; this.folk = this.folkQ = this.folkT = this.townN = 0; },
  bLv(k) { return this.b?.[k] || 0; }, upOf(k) { return this.ups.find(u => u.k === k) || null; }, spotOf(k) { const i = this.at_[k]; return this.lotXY[i] || SITE[i] || null; },
  settleCamp(legacy) { settleCamp(this,legacy); },
  get campWest() { return landEdge(this.landLevel); },
  get clearingCost() { return CLEAR[this.landLevel]?.c; },
  get clearingPoint() { return this.upOf('land')?.pos || clearingPoint(this); },
  clearLand(stage, L = []) {
    const next = CLEAR[stage];
    if (!next || this.landLevel !== stage || this.upOf('land') || this.ups.length >= 3 || !this.can(next.c)) return false;
    return this.beginWork({ k:'land', pos:this.clearingPoint, lv:stage+1, w:next.w, c:next.c }, L);
  },
  occupies(k, x, y) { return occupies(this, k, x, y); },
  // 同一种的几份：盖好的是哪几份、各几级，加起来几级、最高几级
  kin(k) { return KIN[k].filter(q => this.bLv(q)); }, bSum(k) { return this.kin(k).reduce((a, q) => a + this.bLv(q), 0); }, bMax(k) { return this.kin(k).reduce((a, q) => Math.max(a, this.bLv(q)), 0); },
  by2(a, b) { return this.kin(b).some(q => near(this.spotOf(a), this.spotOf(q))); }, nearBeds(k) { return this.kin(k).some(q => this.by2(q, 'beds')); },
  careNear(med, r) {
    return !!near(this.spotOf(med), this.spotOf(this.quarters(r)), CARE_RANGE);
  },
  neighbors(k,p) {
    const around = (type,limit) => this.kin(type).filter(b => near(p,this.spotOf(b),limit));
    const base = baseOf(k), bonus = [];
    if (base === 'med' || base === 'beds') {
      const other = around(base === 'med' ? 'beds' : 'med',CARE_RANGE);
      if (other.length) bonus.push([other,'养伤速度 +20%']);
    }
    if (base === 'fire' || base === 'beds') {
      const other = around(base === 'fire' ? 'beds' : 'fire');
      if (other.length) bonus.push([other,REST ? '精力恢复 +15%' : '生命恢复 +15%']);
    }
    if (base === 'shop' || base === 'ammo') {
      const other = around(base === 'shop' ? 'ammo' : 'shop');
      if (other.length) bonus.push([other,'制造速度 +10%，每批弹药 +10%']);
    }
    if (base === 'shop' || base === 'beds') {
      const other = around(base === 'shop' ? 'beds' : 'shop');
      if (other.length) bonus.push([other,'制造速度 −8%']);
    }
    return bonus;
  },
  get medN() { return 3 * this.modCount('cot') + this.kin('med').reduce((a, q) => a + [0, 2, 4, 8, 16][this.bLv(q)], 0); },
  // 在别的据点：来时坐的客车停在边上当宿舍，当地还有八张床
  get beds() { return (MAPID === 'bay' ? 0 : 8 + 8 * this.train.filter(c => c === 'coach').length) + 3 * this.modCount('bunk') + this.kin('beds').reduce((a, q) => a + BEDN[this.bLv(q)], 0); },
  wallMax: 12,
  // 下一级要什么：城墙 wall、塔 tower、建筑
  nextOf(k) { if (k === 'wall') { const l = this.wall; return l >= 12 ? null : { lv: l + 1, c: WC(l), t: WT[l] * AWAY, lk: '', d: '墙高 +1.2 米，墙上岗位增加' }; } const D = BLD[k], l = this.bLv(k); return D.c[l] ? { lv: l + 1, c: this.woodK(D.c[l]), t: D.t[l] * AWAY, lk: l ? '' : this.preOf(k), d: D.d[l] } : null; },
  // 还差哪样才能盖头一座；空的就是能盖
  preOf(k) { if (BLD[k].of && !this.canMore(k)) return expandable.has(baseOf(k)) ? '前一座竣工' : '同类建筑限一座'; const p = BLD[k].pre; return !p ? '' : p === '@trip' ? this.tripN > 0 ? '' : '完成一次探索' : this.bMax(p) ? '' : '建造' + BLD[p].n; },
  woodK(c) { const v = 1 - (1 - this.topFx('林地', 'wcost')) * (this.modCount('joinery') ? .9 : 1); if (!v || !c.wood) return c; return { ...c, wood: Math.round(c.wood * (1 - v)) }; },
  upWhy(k) { const n = this.nextOf(k); if (!n) return '已满级'; if (!this.bLv(k) && BLD[k]?.no) return '附近没有木材'; if (!this.bLv(k) && BLD[k]?.of && !expandable.has(baseOf(k))) return '同类建筑限一座'; if (this.upOf(k)) return '建造中'; if (n.lk) return '需要' + n.lk; if (this.ups.length >= 3) return '最多同时建造 3 处'; return this.can(n.c) ? '' : this.capLack(n.c) ? '仓库容量不足' : '材料不足'; }, capLack(c) { return Object.keys(c).some(k => c[k] > this.capR(k)); },
  lotPlan(k) { return planFor(this,k,BLD[k].S); },
  aimLot(k,x,y) { return aimAt(this,k,BLD[k].S,x,y); },
  buildPlaces(k) { return optionsFor(this, k, BLD[k].S); },
  fitsAt(k, i) { return !!this.buildPlaces(k)[i]; },
  // 架子上能不能再来一座：前头几座盖好了或者正在盖
  canMore(k) { const b = BLD[k].of; if (!b) return !BLD[k].no; if (!expandable.has(b)) return false; const K = KIN[b]; return this.bLv(b) && K.slice(0, K.indexOf(k)).every(q => this.bLv(q) || this.upOf(q)); },
  // 拆掉，腾出空地：材料退一半。除了菜地都能拆（12-27 她要的，原来只有多造的那几座能拆）。鼠窝拆了住不下、工坊里还排着活就先不让拆
  razeWhy(k) { const D = BLD[k], b = baseOf(k), only = !KIN[b].some(q => q !== k && this.bLv(q)); if (!D || D.fix || !this.bLv(k)) return '无法拆除'; if (this.upOf(k)) return '建造中'; if (only && KIN[b].some(q => this.upOf(q))) return '另一座建造中'; if (b === 'shop' && this.jobs.some(j => (j.site || 'shop') === k)) return '制造队列未清空'; if (b === 'radio' && this.sqs.some(s => s.st !== 'home' || s.res)) return '小队尚未结算';
    if (b === 'beds' && this.rats.length > this.beds - BEDN[this.bLv(k)] - (this.modOn('bunk', k) ? 3 : 0)) return '床位不足'; return ''; },
  raze(k) { if (this.razeWhy(k)) return null; this.dutyDrop(k); const g = {}; for (const r of this.rats) if (r.ws === k) r.ws = ''; for (let l = 0; l < this.bLv(k); l++) for (const q in BLD[k].c[l]) g[q] = (g[q] || 0) + BLD[k].c[l][q] * .5; for (const q in g) this.add1(q, g[q] = Math.round(g[q])); delete this.lotXY[this.at_[k]]; delete this.b[k]; delete this.at_[k]; delete this.mods[k];
    const sib = BLD[k].of ? '' : KIN[k].find(q => this.bLv(q)); if (sib) {
      if (this.mods[sib]) { this.mods[k] = this.mods[sib]; delete this.mods[sib]; }
      for (const j of this.jobs) if (j.site === sib) j.site = k;
      for (const d in this.duty) this.duty[d] = this.duty[d].map(q => q === sib ? k : q);
      for (const r of this.rats) if (r.ws === sib) r.ws = k;
      this.b[k] = this.b[sib]; if (this.at_[sib] !== undefined) this.at_[k] = this.at_[sib]; delete this.b[sib]; delete this.at_[sib]; const u = this.upOf(sib); if (u) u.k = k; }        // 拆的是头一座：别的那座顶上来，好多地方只认头一座
    for (const s of ['工坊', '研究所', '林地', '训练场', '医务室', '伙房', '前哨']) { const L = this.seated(s).sort((a, b) => !!a.ws - !!b.ws || this.lvOf(a, SEAT[s][1]) - this.lvOf(b, SEAT[s][1])); for (let n = L.length - this.seatCap(s), i = 0; i < n; i++) this.free(L[i]); } this.sync(); return g; },
  canBuild(r) {
    return !!r && !r.me && !r.hurt && !r.out && !r.rt && !r.lock &&
      (!(this.phase === 'night' || this.dusk) || !this.onWall(r));
  },
  builders(L) { return [...new Set(L)].filter(id => this.canBuild(this.ratOf(id))).slice(0,4); },
  beginWork(work, L) {
    const ids = this.builders(L);
    if (!ids.length) return false;
    this.pay(work.c);
    const u = { ...work, left:work.w, cr:[] };
    this.ups.push(u);
    this.crew(u, ids);
    this.emit('site', { k:u.k });
    return true;
  },
  // 开工：第一级要说摆在哪；L 派谁去，至少一只（12-27 她说“没鼠建造不了东西, 至少需要一只鼠”）；盖到一半一只都不剩就停着
  build(k, i, L = []) { const w = this.upWhy(k) || (this.builders(L).length ? '' : '需要至少 1 只鼠鼠'); if (w) return w; const n = this.nextOf(k), D = BLD[k]; let compact = false; if (D && !D.fix) {
      if (this.bLv(k) && i != null && typeof i !== 'number') return '已建造';
      if (!this.bLv(k)) {
        const lot = resolveLot(this,k,D.S,i);
        if (!lot) return '此处无法建造';
        this.at_[k] = lot.id; this.lotXY[lot.id] = lot.p; compact = lot.compact;
      } else if (this.at_[k] !== undefined) {
        const p = upgradeSpot(this, k);
        compact = needsCompactSite(this, k, p);
        this.lotXY[this.at_[k]] = p;
      }
    }
    this.beginWork({ k, lv:n.lv, w:n.t, c:n.c, compact }, L); return ''; },
  // 换工人、加人、撤人：中途随时
  crew(u, L) { if (!this.ups.includes(u)) return; L = this.builders(L); for (const id of u.cr) if (!L.includes(id)) this.offSite(this.ratOf(id)); for (const id of L) { const r = this.ratOf(id); if (!r || r.hurt || r.out || r.rt) continue; for (const o of this.ups) if (o !== u) o.cr = o.cr.filter(q => q !== id); if (r.at !== '工地') { const was = r.at; r.at = '工地'; r.bk0 = was; r.bk = ''; if (SEAT[was][0] === '墙上' && heavy(this.gid(r))) { r.gun = r.side; r.side = 0; } } } u.cr = L.filter(id => this.ratOf(id)?.at === '工地'); this.sync(); },
  offSite(r) { if (!r || r.at !== '工地') return; const k = r.bk0; r.bk0 = ''; if (k && k !== '工地' && this.staff(k).length < this.seatCap(k)) { r.at = k; this.stow(r, k); } else r.at = '休息'; },
  // 盖得多快：手艺最好的打头，后来的一只比一只帮得少
  upSpd(u, plan) { const L = u.cr.map(id => this.ratOf(id)).filter(r => r && (plan || r.at === '工地')).map(r => (1 + .06 * Math.max(this.lvOf(r, '工匠'), this.lvOf(r, '伐木'))) * (1 + this.has(r, 'bld') + (this.has(r, 'spd') > 0 ? .1 : 0)) * (this.has(r, 'carp') && u.lv < 3 ? 2 : 1) * (this.tired(r) ? .85 : 1) * (1 + moraleOf(r).speed)).sort((a, b) => b - a); let v = L.reduce((a, q, i) => a + q * [1, .3, .2, .15][i], 0); if (!L.length) return 0; if (this.rats.length < 5) v += .6; return v * (this.wet > .3 ? .88 : 1); },
  upT(u) { const v = this.upSpd(u); return v > 0 ? u.left / v : Infinity; },
  upStep(dt) {
    for (const u of [...this.ups]) {
      u.left -= this.upSpd(u) * dt;
      if (u.left > 0) continue;
      this.ups.splice(this.ups.indexOf(u),1);
      if (u.k === 'land') this.landLevel = u.lv;
      else if (u.k === 'wall') {
        this.wall = u.lv;
        this.skNew(u.lv-1, u.lv);
        this.emit('wall', {lv:u.lv});
      } else if (u.mod) this.finishMod(u);
      else {
        this.b[u.k] = u.lv;
        if (u.k === 'shop') this.milestones.devices = 1;
      }

      for (const id of u.cr) this.offSite(this.ratOf(id));
      u.cr = [];
      if (u.k === 'land') this.emit('cleared', {lv:u.lv});
      else if (u.mod) this.emit('refitted', {k:u.k, mod:u.mod, expand:u.expand});
      else this.emit('built', {k:u.k, lv:u.lv});
      if (!u.mod && u.k === 'fire' && !this.welcomed) {
        this.welcomed = 1;
        this.invite();
      }
      this.sync();
    }
  },
  // 取消：还没盖好的退八成
  upDrop(k) { const i = this.ups.findIndex(u => u.k === k); if (i < 0) return; const u = this.ups.splice(i, 1)[0]; for (const q in u.c) this.add1(q, u.c[q] * .8 * (.2 + .8 * u.left / u.w)); for (const id of u.cr) this.offSite(this.ratOf(id)); if (BLD[k] && !this.bLv(k)) { delete this.lotXY[this.at_[k]]; delete this.at_[k]; } this.sync(); },
  // 挪地方：盖好的可以搬
  move(k, i) {
    if (!BLD[k] || BLD[k].fix || !this.bLv(k) || this.upOf(k)) return false;
    const lot = resolveLot(this,k,BLD[k].S,i);
    if (!lot) return false;
    delete this.lotXY[this.at_[k]];
    this.at_[k] = lot.id;
    this.lotXY[lot.id] = lot.p;
    return true;
  },
  // ---- 木料 ----
  // 平时自己就有一份（12-27 她说“木头也别让手动点击了, 自动好了”）：头三小时多给一点，那时候还没几只鼠砍树；派了鼠去林地再往上加
  get woodBase() { return .1 * (!this.bLv('shop') ? 1 : 1 + .25 * this.me.lv) + .25 * this.woodYoung; }, get woodYoung() { return clamp(1 - (this.hourN - 1) / 3); },
  get woodSpd() {
    const L = this.seated('林地');
    if (!L.length) return this.woodBase;
    const winter = this.season === WIN, C = {};
    let v = 0;
    for (const [r, k, f] of this.crewAt('林地')) (C[k] ||= []).push([this.unit(r, '林地') * (1 + this.has(r, 'wood')), f]);
    for (const k in C) C[k].sort((a, b) => b[0] - a[0]).forEach(([u, f], i, A) => {
      let rate = [1, 1, 1.6, 2.5][this.bLv(k)] * f;
      if (this.modOn('saws', k) && A.length > 1) rate *= 1.2;
      if (this.modOn('cart', k) && !i) rate *= 1.3;
      if (this.modOn('shed', k)) rate *= this.wet > .3 ? 1.2 : 1;
      else if (winter && !this.topFx('林地', 'winter')) rate *= .8;
      if (!winter && this.topFx('林地', 'winter')) rate *= 1.1;
      if (!winter && this.modOn('mill', k)) rate *= 1.1;
      v += u * rate;
    });
    return WOODK * (this.woodBase + .05 * L.length * this.woodYoung + v * .0125 * (1 + this.topFx('林地', 'team')) * (1 + this.topFx('林地', 'over') * .5)) * (1 + this.topFx('林地', 'regrow'));
  },
  // 几座伐木场各是几倍，高的在前；手艺好的先占好的，一座三只
  // 前哨（第 21 小段起）：住在外头的鼠往回运东西
  postOut(dt) { const L = this.seated('前哨'); if (!L.length) return; let v = 0; for (const r of L) v += this.unit(r, '前哨'); this.add1('part', v * dt * 110 * (1 + this.hourN) ** .82 / 3600 * .025); v *= dt / nightLen(this.hourN); this.add1('wood', v * 45); this.add1('build', v * 1.2); },
  // ---- 菜地 ----
  get openN() { return Math.min(OPEN[this.bLv('farm')], FARMN); }, plotOn(i) { return FORD.indexOf(i) < this.openN; }, get seedK() { return ['farm', 'village', 'market'].reduce((a, k) => a + (this.kn[here(k)] || 0), 0); }, get seeds() { const n = this.seedK; return Object.keys(CROP).filter(c => n >= SEEDN[c]); },
  // 钢厂守着高炉，冬天地里照样长；大坝的温室有灯
  fitOf(c, n = this.night) { const sn = seasonOf(n), v = CROP[c].s[sn === WIN && MAPID !== 'bay' && (MAPID === 'mill' || MAPID === 'dam') ? AUT : sn]; return v || (this.modOn('cover') || this.topFx('菜地', 'glass') ? 1 : 0); },
  plant(i, c) { const p = this.plots[i]; if (!p || !this.plotOn(i) || c && (!this.seeds.includes(c) || !this.fitOf(c))) return false; p.w = c; if (p.c === c) return false; p.c = c; p.g = 0; if (c) this.sow(p); return true; },
  // 播种：库里有种子就用一份，这一茬多收一些
  sow(p) { if (p.sd) return; if (this.res.seed >= 1) { this.res.seed--; p.sd = 1; } },
  // 自动选种：值不值照 meals.js 的 cropBook 打分。换季前熟不了、下一季又不长的不种，不然到时候全枯在地里
  pickCrop(p) {
    const score = this.cropBook(), rot = p?.pv && this.topFx('菜地', 'rot') || 0, speed = this.growSpd(), left = SLEN - sdayOf(this.night) + (this.phase === 'day' ? .7 : .2);
    let b = '', bs = -1;
    for (const c of this.seeds) {
      if (!this.fitOf(c)) continue;
      const nights = CROP[c].t / speed, then = this.night + (nights > left ? Math.ceil(nights) : 0);
      if (!this.fitOf(c, then)) continue;
      const v = score(c, this.yieldOf(c, then) * (p?.pv !== c ? 1 + rot : 1), nights) * (1 + rand() * .12);
      if (v > bs) { bs = v; b = c; }
    }
    return b;
  },
  growSpd(c) {
    const r = this.units('菜地') / Math.max(2, this.openN);
    return this.glassK * (!this.seated('菜地').length && this.modOn('water') ? 1.35 : 1) * (.42 + Math.min(1.23, r * 1.79))
      * (1 + this.topFx('菜地', 'grow') + (this.auto.plant ? .15 * this.topFx('菜地', 'auto') : 0))
      * (this.season === SPR ? 1.25 : 1) * (this.wet > 0 ? this.topFx('菜地', 'rain') ? 1.3 : 1.1 : 1);
  },
  // n：哪一夜收，不写就是现在
  yieldOf(c, n) { const fit = this.fitOf(c, n), aut = (n === undefined ? this.season : seasonOf(n)) === AUT; return (this.modOn('soil') && this.seated('菜地').length ? 1.2 : 1) * (this.modOn('compost') && fit > 1 ? 1.2 : 1) * CROP[c].y * (fit > 1 ? 1.4 : 1) * (aut ? 1.2 : 1) * (1 + .05 * this.seated('菜地').reduce((a, r) => Math.max(a, this.lvOf(r, '种植')), 0)) * (1 + this.topFx('菜地', 'yld') + this.topFx('菜地', 'mix') + this.topFx('菜地', 'extra')); },
  setPlantAuto(on) {
    this.auto.plant = +!!on;
    if (!on) for (const p of this.plots) if (p.c) p.w = p.c;
  },
  farmStep(dt) { if (!this.openN || this.season === undefined) return; const g = this.growSpd() * dt / this.cycL; for (let i = 0; i < 14; i++) { const p = this.plots[i]; if (!this.plotOn(i)) continue; if (!p.c) { p.c = this.auto.plant ? this.pickCrop(p) : p.w && this.fitOf(p.w) ? p.w : ''; if (p.c) { p.g = 0; this.sow(p); } continue; } if (!this.fitOf(p.c)) { p.c = ''; continue; } p.g += g / CROP[p.c].t; if (p.g >= 1) this.reap1(i); } },
  reap1(i) { const p = this.plots[i], c = p.c, v = this.yieldOf(c) * (p.sd ? 1.15 : 1) * (p.pv && p.pv !== c ? 1 + this.topFx('菜地', 'rot') : 1); p.pv = c; p.sd = 0; this.larIn(c, v); this.cropN = (this.cropN || 0) + 1; if (this.topFx('菜地', 'seed')) this.add1('seed', .5); p.g = 0; p.c = this.auto.plant ? '' : p.w || c; if (p.c) this.sow(p); this.emit('crop', { i, c, n: Math.round(v) }); },
  // 捡废料：一天带回多少零件，跟着等级和到手武器的价钱走
  junkN(r) { return Math.round((2 + r.lv) * (1 + this.hourN / 12)); },
  get eggN() { return this.hens + this.topFx('菜地', 'egg') * 3; },
  // 天亮前后的零碎：鸡、烧炭、草药……
  siteDay() { const F = (s, k) => this.topFx(s, k); this.larIn('egg', this.eggN); this.larIn('shroom', F('菜地', 'shroom') * 5); this.larIn('pumpkin', F('菜地', 'pump') * 7); if (F('菜地', 'herb')) this.add1('med', .8); if (F('林地', 'coal')) this.add1('fuel', 1); for (const r of this.seated('林地')) if (this.has(r, 'junk')) this.add1('part', this.junkN(r)); if (F('林地', 'over')) this.add1('wood', this.woodSpd * this.cycL * .3); this.folkDay(); this.gearDay(); this.visitorDay(); },
  // ---- 城墙后面的小营地 ----
  // 12-27 她要回来的：“每天都有从村庄逃难的普通鼠鼠,不是我可以操纵的鼠鼠,这样更像一个真实的世界”。每天来一到三只，也有接着往别处走的，几百夜以后稳在一百来只；只是背景，不吃粮、不占床
  // 人口算上自己的鼠鼠，四级各要几只在 TOWN；换图在 main.js 的 campArt
  folkDay() { this.folk += this.folkQ; const u = rand(); this.folkQ = u < .6 ? 1 : u < .9 ? 2 : 3; if (rand() < this.folk * .012) this.folk -= 1 + (this.folk > 90 && rand() < .4 ? 1 : 0); this.folkT = rr(3, Math.max(5, this.dayLen * .35)); },
  folkStep(dt) { if (this.folkQ > 0 && this.phase === 'day' && !this.intro && (this.folkT -= dt) <= 0) { this.folkQ--; this.folk++; this.folkT = rand() < .6 ? rr(.4, 1) : rr(5, 16); this.emit('folk', {}); } const l = this.townLv; if (l > this.townN) { this.townN = l; this.emit('town', { lv: l }); } },
  get people() { return this.rats.length + this.folk; }, get townLv() { return TOWN.filter(n => this.people >= n).length; },
  // 没记过的旧档：按守了几夜补上
  folkInit(n) { this.folk = Math.round(120 * (1 - Math.exp(-(n - 1) * .012))); this.folkQ = 0; this.folkT = 0; this.townN = this.townLv; },
  // 一昼夜多长、白天多长。敲守夜钟提前入夜
  get cycL() { return nightLen(this.hourN); },
  // 离墙近的旧接口：天气、画面读的
  get camp() { return this._c || (this._c = { b: this.b, plots: this.plots, S: this }); },
};
