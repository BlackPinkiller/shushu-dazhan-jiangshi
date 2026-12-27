// 营地：建筑（几级、摆哪块地、谁去盖）、城墙和塔、菜地、伙房、床位、士气相关的加成。挂在 Sim 上用
// 盖房子要派鼠鼠去，多一只只快一点；盖到一半也能换人。位置：空地（SITE），菜地、城墙、塔不占地。有些能盖好几份（MORE），每份自己升级、自己占一块地
import { rand, rr, clamp, REST } from './base.js'; import { seasonOf, sdayOf, SPR, AUT, WIN } from './weather.js'; import { heavy } from './goods.js'; import { SEAT } from './rats.js'; import { nightLen } from './stage.js';
const B = (n, pre, L, im, d, c, t, o = {}) => ({ n, pre, L, im, d, c, t, S: 'L', ...o });
// 没有哪样按第几夜锁（12-27 她定：“应该根据已有资源来解锁”，“可以把资源需求上调, 让他卡在某些天数之后才能轻松解锁, 提前解锁需要付出的资源对于当时状态会稍微多, 再提前就资源不可能够”）。
// pre 先要有哪座建筑（@trip 是先探索过一次），只管头一级的次序；c 每级的价钱就是节奏，照 tools/eco.mjs 量出来的收入定；t 一只没练过的盖多少秒
export const BLD = {
  beds: B('鼠窝', '', ['两顶帐篷', '铁皮棚屋', '集装箱楼', '带水箱的大屋'], ['s_beds', 's_beds2', 's_beds3', 's_beds4'], ['床位 8', '床位 24', REST ? '床位 56，疲劳恢复 +50%' : '床位 56', '床位 120，雨天不降士气'], [{ wood: 20 }, { wood: 110, part: 15 }, { wood: 500, part: 200 }, { wood: 1600, part: 900, build: 60 }], [10, 300, 3000, 10800], { soft: 1 }),
  saw: B('伐木场', 'beds', ['伐木场', '带锯棚', '锯木厂'], ['s_saw', 's_saw', 's_saw'], ['可派鼠鼠伐木', '木料产量 +60%', '木料产量 +150%'], [{ wood: 15 }, { wood: 130, part: 45 }, { wood: 500, part: 320, build: 15 }], [15, 600, 3600], { S: 'M', flat: 1 }),
  shop: B('工坊', 'saw', ['露天工作台', '铁皮工棚', '砖墙车间', '铸炮车间', '兵工厂'], ['s_bench', 's_shop2', 's_shop3', 's_shop3', 's_shop3'], ['制造人员 2，可造步枪、手榴弹', '制造人员 4，可造冲锋枪、维修重武器', '制造人员 6，可造现代武器', '制造人员 8，可造重型支援武器', '制造人员 10，制造速度 +25%'], [{ wood: 30 }, { wood: 160, part: 80 }, { wood: 800, part: 650, build: 20 }, { part: 2200, build: 100 }, { part: 5200, build: 240 }], [20, 900, 4800, 14400, 28800]),
  fire: B('篝火', 'beds', ['篝火'], ['s_fire'], ['士气 +6，挨着鼠窝再 +4'], [{ wood: 8 }], [10], { S: 'M', flat: 1, roof: 1 }),
  lab: B('研究所', 'shop', ['研究棚', '研究所'], ['s_lab1', 's_lab2'], ['研究员 2', '研究员 4，可研究高级项目'], [{ wood: 40 }, { wood: 800, part: 700, build: 30 }], [60, 5400], { S: 'M' }),
  table: B('饭棚', 'farm', ['饭棚'], ['s_table'], ['用餐士气 +6'], [{ wood: 35, part: 4 }], [60], { soft: 1 }),
  ammo: B('弹药棚', 'shop', ['弹药棚'], ['s_ammo'], ['每批弹药 +30%，挨着工坊再 +10%'], [{ wood: 45, part: 10 }], [90], { soft: 1 }),
  depot: B('仓库', 'shop', ['木棚仓库', '木板仓库', '铁皮仓库', '集装箱仓库'], ['s_depot', 's_depot', 's_depot', 's_depot'], ['材料上限 ×2.5', '材料上限 ×7', '材料上限 ×18', '材料上限 ×45'], [{ wood: 45 }, { wood: 320, part: 110 }, { wood: 1200, part: 600, build: 25 }, { wood: 3200, part: 2400, build: 120 }], [60, 900, 3600, 10800]),
  radio: B('电台', '@trip', ['电台', '发电机'], ['s_radio', 's_radio'], ['提前 2 夜显示来袭丧尸，支援到达时间 −10%', '停电后 1 秒恢复照明'], [{ wood: 40, part: 20 }, { part: 2600, fuel: 40, build: 110 }], [120, 5400], { S: 'M' }),
  med: B('医务室', 'farm', ['救护帐篷', '医务室', '战地医院', '野战医院'], ['s_med0', 's_med1', 's_med2', 's_med3'], ['病床 2，护士 2', '病床 4，护士 4', '病床 8，恢复速度 +100%', '病床 16，可治疗重伤'], [{ wood: 40, part: 6 }, { wood: 220, part: 110, med: 6 }, { wood: 700, part: 500, build: 40, med: 14 }, { part: 2200, build: 110, med: 40 }], [60, 1200, 3600, 10800], { soft: 3 }),
  board: B('训练场', 'lab', ['训练场'], ['s_board'], ['可带徒弟，训练经验 +50%'], [{ wood: 70, part: 12 }], [120], { S: 'M', flat: 1 }),
  smoke: B('熏房', 'farm', ['熏房'], ['s_smoke'], ['口粮消耗 −15%，探索口粮重量 −30%'], [{ wood: 260 }], [180], { S: 'M' }),
  farm: B('菜地', 'shop', ['2 块', '4 块', '8 块', '14 块'], [], ['2 块地', '4 块地', '8 块地', '14 块地'], [{ wood: 8 }, { wood: 40 }, { wood: 200, part: 30 }, { wood: 800, part: 220 }], [10, 180, 900, 2700], { fix: 1 }),
};
// 能反复造的（12-27 她要的：“建筑可以反复建”）：第二座跟头一座一样的价钱、一样的作用，各升各的级、各占一块地，造几座看空地。键是 beds_2 这样，of 是哪一种
const REP = ['beds', 'saw', 'shop', 'lab', 'ammo', 'depot', 'med', 'board', 'fire', 'table'], SAME = { fire: '士气不叠加', table: '士气不叠加' };
export const KIN = {}; for (const k of Object.keys(BLD)) KIN[k] = [k]; for (const k of REP) for (let i = 2; i < 7; i++) { const q = `${k}_${i}`; BLD[q] = { ...BLD[k], of: k, d: SAME[k] ? BLD[k].d.map(() => SAME[k]) : BLD[k].d }; KIN[k].push(q); }
export const baseOf = k => BLD[k]?.of || k;
// 空地：营地页上的坐标（1600×900）。S 是放得下多大的；n 两边挨得紧，医务室太宽放不下。存档记的是第几块，只能往后加，不能换次序
export const SITE = [[365, 330, 'L'], [330, 640, 'L'], [1360, 430, 'L'], [1300, 706, 'L'], [1510, 636, 'M'], [390, 830, 'L', 1], [690, 806, 'L'], [1000, 806, 'L'], [1465, 214, 'M'], [1290, 868, 'M'], [1130, 214, 'M'], [820, 214, 'M'], [560, 214, 'M'], [172, 486, 'L', 1], [142, 792, 'L', 1], [545, 868, 'M'], [845, 870, 'M'], [1146, 870, 'M'], [1482, 790, 'M']].map(([x, y, S, n]) => ({ x, y, S, n }));
export const BEDN = [0, 8, 24, 56, 120], OPEN = [0, 2, 4, 8, 14], FORD = [0, 1, 2, 3, 4, 5, 8, 10, 12, 9, 11, 13, 6, 7];        // 菜地几级开几块、先开哪块
// 城墙第几级：[木料, 零件, 建材]，多少活。到那时候轻松够的钟点大约是 .07 .3 .5 2.3 4.5 8 13 20 29 40 54 72
const WL = [[30], [60], [90, 10], [420, 45], [700, 75], [1000, 120, 12], [1500, 200, 18], [2100, 320, 27], [2900, 500, 40], [3900, 800, 60], [5100, 1200, 90], [6600, 1800, 130]], WC = l => { const o = {}; ['wood', 'part', 'build'].forEach((k, i) => WL[l][i] && (o[k] = WL[l][i])); return o; }, WT = [20, 90, 150, 480, 900, 1500, 2400, 3600, 4800, 6000, 7200, 9000];
// 菜：几夜熟、一块地收几份食材、春夏秋冬（0 不长、1 能种、2 丰收）、做成什么、吃了有什么用
export const CROP = {
  potato: { n: '土豆', t: 2, y: 9, s: [1, 1, 2, 0], dish: '烤土豆', d: '生命恢复 +30%', k: { hp: .3 } }, carrot: { n: '胡萝卜', t: 1.6, y: 6, s: [2, 1, 2, 1], dish: '炖胡萝卜', d: '精准 +4%', k: { acc: .04 } }, wheat: { n: '小麦', t: 2, y: 9, s: [1, 2, 1, 0], dish: '面包', d: '士气 +5', k: { mor: 5 } }, pea: { n: '豌豆', t: 2, y: 8, s: [2, 1, 1, 0], dish: '豌豆炖肉', d: '换弹速度 +5%', k: { rl: .05 } },
  cabbage: { n: '白菜', t: 2, y: 8, s: [1, 0, 2, 1], dish: '白菜炖肉', ...(REST ? { d: '疲劳恢复 +20%', k: { en: .2 } } : { d: '生命恢复 +20%', k: { hp: .2 } }) }, tomato: { n: '番茄', t: 2.4, y: 9, s: [0, 2, 1, 0], dish: '番茄炒蛋', w: { tomato: .8, egg: .2 }, d: '精准 +3%，士气 +3', k: { acc: .03, mor: 3 } }, corn: { n: '玉米', t: 3, y: 14, s: [0, 2, 1, 0], dish: '煮玉米', d: '生命恢复 +20%，士气 +3', k: { hp: .2, mor: 3 } }, shroom: { n: '蘑菇', t: 2, y: 7, s: [1, 0, 1, 1], dish: '蘑菇鸡汤', d: '伤势恢复 +25%', k: { heal: .25 } }, berry: { n: '草莓', t: 3, y: 7, s: [2, 1, 0, 0], dish: '草莓', d: '士气 +8', k: { mor: 8 } }, pumpkin: { n: '南瓜', t: 4, y: 20, s: [0, 1, 2, 0], dish: '南瓜浓汤', d: '生命恢复 +50%', k: { hp: .5 } } };
// 一份菜用哪几样食材：没写的就是它自己。鸡蛋是鸡舍下的，不能种
export const mixOf = c => CROP[c].w || { [c]: 1 }, ingN = c => c === 'egg' ? '鸡蛋' : CROP[c].n;
// 种子是小队带回来的：农场、小镇、超市一共探索过几次就有
export const SEEDN = { potato: 0, carrot: 0, wheat: 1, cabbage: 2, pea: 3, tomato: 5, corn: 7, shroom: 9, berry: 12, pumpkin: 16 };
const WORK = new Set(['shop', 'farm', 'lab', 'depot', 'med', 'board', 'radio']);
const near = (a, b) => a && b && Math.hypot(a.x - b.x, (a.y - b.y) * 1.6) < 460;
const TOWN = [4, 40, 100, 150];
export const Site = {
  siteInit() { this.b = {}; this.at_ = {}; this.ups = []; this.plots = Array.from({ length: 14 }, () => ({ c: '', g: 0 })); this.hens = 0; this.larder = {}; this.dish = ''; this.dish2 = ''; this.hungry = 0; this.forest = 1; this.mlog = {}; this.folk = this.folkQ = this.folkT = this.townN = 0; },
  bLv(k) { return this.b?.[k] || 0; }, upOf(k) { return this.ups.find(u => u.k === k) || null; }, spotOf(k) { return SITE[this.at_[k]] || null; },
  // 同一种的几份：盖好的是哪几份、各几级，加起来几级、最高几级
  kin(k) { return KIN[k].filter(q => this.bLv(q)); }, bSum(k) { return this.kin(k).reduce((a, q) => a + this.bLv(q), 0); }, bMax(k) { return this.kin(k).reduce((a, q) => Math.max(a, this.bLv(q)), 0); },
  by2(a, b) { return this.kin(b).some(q => near(this.spotOf(a), this.spotOf(q))); }, nearK(a, b) { return this.kin(a).some(q => this.by2(q, b)) ? .1 : 0; }, nearBeds(k) { return this.kin(k).some(q => this.by2(q, 'beds')); },
  get medN() { return this.kin('med').reduce((a, q) => a + [0, 2, 4, 8, 16][this.bLv(q)], 0); },
  get beds() { return this.kin('beds').reduce((a, q) => a + BEDN[this.bLv(q)], 0); },
  wallMax: 12,
  // 下一级要什么：城墙 wall、塔 tower、建筑
  nextOf(k) { if (k === 'wall') { const l = this.wall; return l >= 12 ? null : { lv: l + 1, c: WC(l), t: WT[l], lk: '', d: '墙高 +1.2 米，墙上岗位增加' }; } const D = BLD[k], l = this.bLv(k); return D.c[l] ? { lv: l + 1, c: this.woodK(D.c[l]), t: D.t[l], lk: l ? '' : this.preOf(k), d: D.d[l] } : null; },
  // 还差哪样才能盖头一座；空的就是能盖
  preOf(k) { const p = BLD[k].pre; return !p ? '' : p === '@trip' ? this.tripN > 0 ? '' : '完成一次探索' : this.bMax(p) ? '' : '建造' + BLD[p].n; },
  woodK(c) { const v = this.topFx('林地', 'wcost'); if (!v || !c.wood) return c; return { ...c, wood: Math.round(c.wood * (1 - v)) }; },
  upWhy(k) { const n = this.nextOf(k); if (!n) return '已满级'; if (this.upOf(k)) return '建造中'; if (n.lk) return '需要' + n.lk; if (this.ups.length >= 3) return '最多同时建造 3 处'; return this.can(n.c) ? '' : this.capLack(n.c) ? '仓库容量不足' : '材料不足'; }, capLack(c) { return Object.keys(c).some(k => c[k] > this.capR(k)); },
  // 小的先用小空地，小空地没了才占大的，不然大的没处放（12-27 她第 29 夜碰上了）
  fitsAt(k, i) { const s = SITE[i], S = BLD[k].S, U = Object.values(this.at_); return !!s && !U.includes(i) && (S === 'L' ? s.S === 'L' && !(s.n && baseOf(k) === 'med') : s.S === 'M' || !SITE.some((q, j) => q.S === 'M' && !U.includes(j))); },
  // 大空地没了、却有小建筑占着大的：是哪一样
  bigBy() { return Object.keys(this.at_).find(k => BLD[k].S === 'M' && SITE[this.at_[k]].S === 'L' && this.bLv(k) && !this.upOf(k) && SITE.some((q, j) => q.S === 'M' && this.fitsAt(k, j))) || ''; },
  // 架子上能不能再来一座：前头几座盖好了或者正在盖
  canMore(k) { const b = BLD[k].of; if (!b) return true; const K = KIN[b]; return this.bLv(b) && K.slice(0, K.indexOf(k)).every(q => this.bLv(q) || this.upOf(q)); },
  // 拆掉，腾出空地：材料退一半。除了菜地都能拆（12-27 她要的，原来只有多造的那几座能拆）。鼠窝拆了住不下、工坊里还排着活就先不让拆
  razeWhy(k) { const D = BLD[k], b = baseOf(k), only = !KIN[b].some(q => q !== k && this.bLv(q)); if (!D || D.fix || !this.bLv(k)) return '无法拆除'; if (this.upOf(k)) return '建造中'; if (only && KIN[b].some(q => this.upOf(q))) return '另一座建造中'; if (b === 'shop' && only && this.jobs.length) return '制造队列未清空'; if (b === 'beds' && this.rats.length > this.beds - BEDN[this.bLv(k)]) return '床位不足'; return ''; },
  raze(k) { if (this.razeWhy(k)) return null; const g = {}; for (let l = 0; l < this.bLv(k); l++) for (const q in BLD[k].c[l]) g[q] = (g[q] || 0) + BLD[k].c[l][q] * .5; for (const q in g) this.add1(q, g[q] = Math.round(g[q])); delete this.b[k]; delete this.at_[k]; const sib = BLD[k].of ? '' : KIN[k].find(q => this.bLv(q)); if (sib) { this.b[k] = this.b[sib]; this.at_[k] = this.at_[sib]; delete this.b[sib]; delete this.at_[sib]; const u = this.upOf(sib); if (u) u.k = k; }        // 拆的是头一座：别的那座顶上来，好多地方只认头一座
    for (const s of ['工坊', '研究所', '林地', '训练场', '医务室', '伙房', '据点']) { const L = this.seated(s).sort((a, b) => this.lvOf(a, SEAT[s][1]) - this.lvOf(b, SEAT[s][1])); for (let n = L.length - this.seatCap(s), i = 0; i < n; i++) this.free(L[i]); } this.sync(); return g; },
  // 开工：第一级要说摆在哪；L 派谁去，至少一只（12-27 她说“没鼠建造不了东西, 至少需要一只鼠”）；盖到一半一只都不剩就停着
  build(k, i, L = []) { const w = this.upWhy(k) || (L.some(id => { const r = this.ratOf(id); return r && !r.hurt && !r.out && !r.rt; }) ? '' : '需要至少 1 只鼠鼠'); if (w) return w; const n = this.nextOf(k), D = BLD[k]; if (D && !D.fix && !this.bLv(k)) { if (!this.fitsAt(k, i)) return '无法放置'; this.at_[k] = i; } this.pay(n.c); const u = { k, lv: n.lv, w: n.t, left: n.t, c: n.c, cr: [] }; this.ups.push(u); this.crew(u, L); this.emit('site', { k }); return ''; },
  // 换工人、加人、撤人：中途随时
  crew(u, L) { L = L.slice(0, 4); for (const id of u.cr) if (!L.includes(id)) this.offSite(this.ratOf(id)); for (const id of L) { const r = this.ratOf(id); if (!r || r.hurt || r.out || r.rt) continue; for (const o of this.ups) if (o !== u) o.cr = o.cr.filter(q => q !== id); if (r.at !== '工地') { const was = r.at; r.at = '工地'; r.bk0 = was; r.bk = ''; if (SEAT[was][0] === '墙上' && heavy(this.gid(r))) { r.gun = r.side; r.side = 0; } } } u.cr = L.filter(id => this.ratOf(id)?.at === '工地'); this.sync(); },
  offSite(r) { if (!r || r.at !== '工地') return; const k = r.bk0; r.bk0 = ''; if (k && k !== '工地' && this.seated(k).length < this.seatCap(k)) { r.at = k; this.stow(r, k); } else r.at = '休息'; },
  // 盖得多快：手艺最好的打头，后来的一只比一只帮得少
  upSpd(u, plan) { const L = u.cr.map(id => this.ratOf(id)).filter(r => r && (plan || r.at === '工地')).map(r => (1 + .06 * Math.max(this.lvOf(r, '工匠'), this.lvOf(r, '伐木'))) * (1 + this.has(r, 'bld') + (this.has(r, 'spd') > 0 ? .1 : 0)) * (this.has(r, 'carp') && u.lv < 3 ? 2 : 1) * (this.tired(r) ? .85 : 1)).sort((a, b) => b - a); let v = L.reduce((a, q, i) => a + q * [1, .3, .2, .15][i], 0); if (!L.length) return 0; if (this.rats.length < 5) v += .6; return v * (this.wet > .3 ? .88 : 1); },
  upT(u) { const v = this.upSpd(u); return v > 0 ? u.left / v : Infinity; },
  upStep(dt) { for (const u of [...this.ups]) { u.left -= this.upSpd(u) * dt; if (u.left > 0) continue; this.ups.splice(this.ups.indexOf(u), 1); if (u.k === 'wall') { this.wall = u.lv; this.skNew(u.lv - 1, u.lv); this.emit('wall', { lv: u.lv }); } else this.b[u.k] = u.lv; const C = u.cr.map(id => this.ratOf(id)); u.cr = []; for (const r of C) this.offSite(r); this.emit('built', { k: u.k, lv: u.lv }); if (u.lv === 1 && (u.k === 'beds' || u.k === 'farm' && this.rats.length < 4)) this.come({}, 1); else if (baseOf(u.k) === 'beds') { const n = this.nestN(u.k, u.lv); if (n) { this.comeN = (this.comeN || 0) + n; this.comeT = 1.5; } } else if (u.lv === 1 && WORK.has(u.k) && Math.min(this.ratWant, this.beds) > this.rats.length + (this.comeN || 0)) { this.comeN = (this.comeN || 0) + 1; this.comeT = 1.5; }        /* 新开一样，有活干了，就来一只 */ this.sync(); } },
  // 取消：还没盖好的退八成
  upDrop(k) { const i = this.ups.findIndex(u => u.k === k); if (i < 0) return; const u = this.ups.splice(i, 1)[0]; for (const q in u.c) this.add1(q, u.c[q] * .8 * (.2 + .8 * u.left / u.w)); for (const id of u.cr) this.offSite(this.ratOf(id)); if (BLD[k] && !this.bLv(k)) delete this.at_[k]; this.sync(); },
  // 挪地方：盖好的可以搬
  move(k, i) { if (!this.bLv(k) || this.upOf(k) || !this.fitsAt(k, i)) return false; this.at_[k] = i; return true; },
  // ---- 木料 ----
  // 平时自己就有一份（12-27 她说“木头也别让手动点击了, 自动好了”）：头三小时多给一点，那时候还没几只鼠砍树；派了鼠去林地再往上加
  get woodBase() { return .1 * (!this.bLv('shop') ? 1 : 1 + .25 * this.me.lv) + .25 * this.woodYoung; }, get woodYoung() { return clamp(1 - (this.hourN - 1) / 3); },
  get woodSpd() { const L = this.seated('林地'); if (!L.length) return this.woodBase; const M = this.sawK; let v = 0; L.map(r => this.unit(r, '林地') * (1 + this.has(r, 'wood'))).sort((a, b) => b - a).forEach((u, i) => { v += u * M[Math.min(M.length - 1, i / 3 | 0)]; }); return (this.woodBase + .05 * L.length * this.woodYoung + v * .0125 * (1 + this.topFx('林地', 'team')) * (1 + this.topFx('林地', 'over') * .5) * (this.season === WIN && !this.topFx('林地', 'cold') ? .8 : 1)) * (1 + this.topFx('林地', 'regrow')); },
  // 几座伐木场各是几倍，高的在前；手艺好的先占好的，一座三只
  get sawK() { const K = this.kin('saw').map(q => [1, 1, 1.6, 2.5][this.bLv(q)]).sort((a, b) => b - a); return K.length ? K : [1]; },
  // 据点（第 21 小段起）：住在外头的鼠往回运东西
  postOut(dt) { const L = this.seated('据点'); if (!L.length) return; let v = 0; for (const r of L) v += this.unit(r, '据点'); this.add1('part', v * dt * 110 * (1 + this.hourN) ** .82 / 3600 * .025); v *= dt / nightLen(this.hourN); this.add1('wood', v * 45); this.add1('build', v * 1.2); },
  // ---- 菜地 ----
  get openN() { return OPEN[this.bLv('farm')]; }, plotOn(i) { return FORD.indexOf(i) < this.openN; }, get seedK() { return (this.kn.farm || 0) + (this.kn.village || 0) + (this.kn.market || 0); }, get seeds() { const n = this.seedK; return Object.keys(CROP).filter(c => n >= SEEDN[c]); },
  fitOf(c, n = this.night) { const v = CROP[c].s[seasonOf(n)]; return v || (this.topFx('菜地', 'glass') ? 1 : 0); },
  plant(i, c) { const p = this.plots[i]; if (!p || !this.plotOn(i) || c && (!this.seeds.includes(c) || !this.fitOf(c))) return false; if (p.c === c) return false; p.c = c; p.g = 0; p.w = c; return true; },
  pickCrop() { let b = '', bs = -1e9; for (const c of this.seeds) { const f = this.fitOf(c); if (!f) continue; const v = f * 3 - (this.larder[c] || 0) / this.larCap * 8 - 2 * this.plots.filter(p => p.c === c).length + rand(); if (v > bs) { bs = v; b = c; } } return b; },
  growSpd(c) { const L = this.seated('菜地'); return (.55 + Math.min(1.1, this.units('菜地') / Math.max(2, this.openN) * 1.6)) * (1 + this.topFx('菜地', 'grow')) * (this.season === SPR ? 1.25 : 1) * (this.wet > 0 ? this.topFx('菜地', 'rain') ? 1.3 : 1.1 : 1); },
  yieldOf(c) { return CROP[c].y * (this.fitOf(c) > 1 ? 1.4 : 1) * (this.season === AUT ? 1.2 : 1) * (1 + .05 * this.seated('菜地').reduce((a, r) => Math.max(a, this.lvOf(r, '种植')), 0)) * (1 + this.topFx('菜地', 'yld') + this.topFx('菜地', 'rot') + this.topFx('菜地', 'mix') + this.topFx('菜地', 'hq') + this.topFx('菜地', 'extra') * .25); },
  farmStep(dt) { if (!this.openN || this.season === undefined) return; const g = this.growSpd() * dt / this.cycL; for (let i = 0; i < 14; i++) { const p = this.plots[i]; if (!this.plotOn(i)) continue; if (!p.c) { if (this.auto.plant || this.topFx('菜地', 'auto')) p.c = p.w && this.fitOf(p.w) ? p.w : this.pickCrop(); if (p.c) p.g = 0; continue; } if (!this.fitOf(p.c)) { p.c = ''; continue; } p.g += g / CROP[p.c].t; if (p.g >= 1) this.reap1(i); } },
  reap1(i) { const p = this.plots[i], c = p.c, v = this.yieldOf(c); this.larIn(c, v); this.cropN = (this.cropN || 0) + 1; if (this.topFx('菜地', 'seed')) this.add1('seed', .5); p.g = 0; if (!(this.auto.plant || this.topFx('菜地', 'auto'))) p.c = p.w || c; this.emit('crop', { i, c, n: Math.round(v) }); },
  // ---- 伙房 ----
  // 收的菜先算食材（larder），伙房做成菜才算口粮（12-27 她定的）。天黑前做一回、吃一顿：主菜先够在家的吃，剩下的手脚拿存得最多的做成口粮存着，小队也从那儿带。
  // 没厨师、做不过来，口粮又没了，就直接吃食材，两份顶一份，也没有菜的加成
  get larCap() { return Math.round(60 * this.depK); }, get larSum() { let v = 0; for (const c in this.larder) v += this.larder[c]; return v; },
  larIn(c, n) { if (n > 0) this.larder[c] = Math.max(this.larder[c] || 0, Math.min(this.larCap, (this.larder[c] || 0) + n)); },
  // cookN 一天最多做几份（没练过的一只 7 份，厨艺 4 级 17 份，10 级 30 份：厨艺比别的岗位更顶用，不然中期光做饭就占掉三四只，小队出不了门），cookK 一份食材做出几份：看手艺最好的那只
  get cookLv() { return this.seated('伙房').reduce((a, r) => Math.max(a, this.lvOf(r, '烹饪')), 0); }, get cookK() { return 1 + .04 * this.cookLv + this.topFx('伙房', 'save'); },
  get cookN() { return this.seated('伙房').length ? this.seated('伙房').reduce((a, r) => { const l = this.lvOf(r, '烹饪'); return a + this.unit(r, '伙房') * 7 * (1 + .35 * l) / (1 + .18 * l); }, 0) * (1 + this.topFx('伙房', 'team')) + this.topFx('伙房', 'pot') : 0; },
  dishK(k) { let v = 0; const m = (1 + .06 * this.cookLv + this.topFx('伙房', 'sig')) * (this.dishP ?? 1); for (const c of [this.dish, this.dish2]) if (c && CROP[c]) v += (CROP[c].k[k] || 0) * m; return v; }, dishFx(k) { return this.topFx('伙房', k); },
  eatN() { return this.rats.reduce((a, r) => a + (r.out ? 0 : 1 + (this.fx(r).eat > .3 ? .5 : 0)), 0) * (this.bLv('smoke') ? .85 : 1) * (1 - this.topFx('伙房', 'meat') * .5); },
  // 做什么：点过的排最前，再挑能做得最多的；一道至少得够半顿。dishCan 是现有的食材够做几份
  dishCan(c) { const w = mixOf(c); let v = Infinity; for (const q in w) v = Math.min(v, (this.larder[q] || 0) / w[q]); return v * this.cookK; }, get dishMin() { return Math.max(1, Math.min(this.eatN(), this.cookN || Infinity) * .5); },
  menu() { return Object.keys(CROP).filter(c => this.dishCan(c) >= this.dishMin).sort((a, b) => (b === this.dishW) - (a === this.dishW) || this.dishCan(b) - this.dishCan(a)).slice(0, this.topFx('伙房', 'two') ? 2 : 1); },
  // 今晚怎么做：M 主菜，U 各用掉多少食材，n 一共几份，k 主菜够几成鼠鼠吃（菜的加成照它打折）。界面上看的和真做的都从这儿来
  // 存的口粮够吃三天以后，每样食材留一顿的量，好让她换着点
  cookPlan() {
    const need = this.eatN(), K = this.cookK, cap = Math.min(this.cookN, Math.max(0, this.capR('food') - this.res.food + need)), M = cap > 0 ? this.menu() : [], U = {}, left = c => this.larder[c] - (U[c] || 0); let n = 0;
    for (const c of M) { const v = Math.min(need / M.length, cap - n, this.dishCan(c)), w = mixOf(c); for (const q in w) U[q] = (U[q] || 0) + v / K * w[q]; n += v; } const k = need > 0 ? Math.min(1, n / need) : 0, keep = this.res.food > need * 3 ? need / K : 0;
    if (cap > n) for (const c of Object.keys(this.larder).sort((a, b) => (a === this.dishW) - (b === this.dishW) || left(b) - left(a))) { const v = Math.min(cap - n, (left(c) - keep) * K); if (v > 1e-6) { U[c] = (U[c] || 0) + v / K; n += v; } } return { M, U, n, k };
  },
  // hungry 差几成没吃上，士气照着掉
  eat() {
    const n = this.eatN(), P = this.cookPlan(), was = this.rawN || 0; let have = this.res.food + P.n, raw = 0; for (const c in P.U) this.larder[c] = Math.max(0, this.larder[c] - P.U[c]);
    if (have < n) for (const c of Object.keys(this.larder).sort((a, b) => this.larder[b] - this.larder[a])) { const v = Math.min(this.larder[c], (n - have) * 2); if (v > 1e-6) { this.larder[c] -= v; raw += v; have += v / 2; } }
    this.res.food = Math.max(0, have - n); this.got.food = (this.got.food || 0) + P.n; this.hungry = n > 0 && have < n - .05 ? 1 - have / n : 0; this.rawN = raw; this.dish = P.M[0] || ''; this.dish2 = P.M[1] || ''; this.dishP = P.k;
    this.emit('eat', { n: Math.round(n), hungry: this.hungry, dish: this.dish, raw: raw > 0 && !was }); this.sync();
  },
  // 天亮前后的零碎：鸡、烧炭、草药……
  siteDay() { const F = (s, k) => this.topFx(s, k); this.larIn('egg', this.hens + F('菜地', 'egg') * 3); this.larIn('shroom', F('菜地', 'shroom') * 5); this.larIn('pumpkin', F('菜地', 'pump') * 7.5); if (F('菜地', 'herb')) this.add1('med', .4); if (F('林地', 'coal')) this.add1('fuel', .5); if (F('林地', 'over')) this.add1('wood', this.woodSpd * this.cycL * .3); this.comeDay(); this.folkDay(); this.gearDay(); },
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
