// 鼠鼠：招募、属性、技能、升级、专精、受伤、后勤。挂在 Sim 上用。枪炮多厉害只看枪炮，鼠鼠管的是装得多快、打得多准、怕不怕。
// 加一种技能：在 TRAITS 里插一行；加名字：在 NAMES 里加。存档记的是 id，插新的不坏旧档。
import { LINES, LINE, GUN, SLOTS, START, DD, NY } from './arms.js';
import { COATS } from './coats.js';
import { POST } from './post.js';
import { rand, rr, clamp } from './base.js';
// 爆头率 = 精准度 × 这种枪的系数，封顶不动：鼠鼠越准爆头越多
export const HSK = { rifle: .3, smg: .22, lmg: .2, hmg: .16, aamg: .1, snipe: .6 }, HSCAP = l => l === 'snipe' ? .5 : .25;
export const LVMAX = 30, PICKLV = [5, 10, 15], SPECLV = 20, ROOM = 120;
export const clsName = c => c === 'loader' ? '装填手' : LINE[c].name;
const NAMES = '花卷 板栗 芝麻 年糕 土豆 豆包 麻薯 小满 铁蛋 米粒 馒头 橡皮 纽扣 螺丝 扳手 火柴 铆钉 煎饼 麦子 高粱 榆钱 山楂 冬瓜 南瓜 萝卜 白菜 豆芽 蘑菇 木耳 海带 虾皮 鱼丸 汤圆 元宵 粽子 麻花 油条 豆腐 豆浆 酱油 陈醋 花椒 八角 桂皮 茴香 孜然 胡椒 肉松 锅巴 窝头 烧饼 麻团 米糕 蛋挞 布丁 果冻 曲奇 可可 拿铁 摩卡 墨水 铅笔 橡子 松果 石榴 柿子 杏仁 桃酥 雪糕 冰棍 毛线 棉花 绒球 围巾 手套 雨靴 闹钟 灯泡 电池 罐头 水壶 饭盒 小雨 大雪 立冬 谷雨 惊蛰 白露 霜降 小寒 阿福 阿旺 阿贵 老六 十七 初八 半夏 当归 陀螺 弹珠 风筝 口琴 竹竿 斗笠 蓑衣 灯笼 算盘 秤砣 门闩 井盖 磨盘 油灯 火钳 锅铲 擀面杖 搪瓷 帆布 麻绳 号角'.split(' ');
// k：改哪几样。rl 装填 rof 攻速 acc 命中 spr 散布 rng 距离 nerve 勇气 dark 没照明时命中 mov 打跑着的 elite 打高级丧尸 air 对空 near 左右两只装填 nrof 左右两只攻速 calm 不怕尖啸 save 不耗弹药 heat 越打越快 tough 受伤 xp 左右两只经验 part 零件 rp 研发点 on 喷多久 wide 喷多宽 first 尸潮来的时候弹匣是满的 mob 优先打高级丧尸 slow 打中的减速 pile 优先打墙根
const t = (n, d, k, L) => ({ n, d, k, L }), GUNL = ['rifle', 'smg', 'lmg', 'hmg', 'snipe'], AMMO = ['rifle', 'smg', 'lmg', 'hmg', 'snipe', 'aa', 'aamg'], LOB = ['gren', 'mortar', 'ig'];
export const TRAITS = {
  dark: t('夜视', '没有照明的地方命中率 +15%', { dark: .15 }, GUNL), calm: t('冷静', '不受尖啸影响', { calm: 1 }), mov: t('稳当', '对移动目标命中率 +10%', { mov: .1 }, GUNL), near: t('帮忙装弹', '左右两只装填速度 +8%', { near: .08 }),
  far: t('远投', '投掷和发射距离 +20%', { rng: .2 }, ['gren']), heat: t('越打越快', '连续击杀 10 只后攻速 +20%', { heat: .2 }), quick: t('手快', '装填速度 +12%', { rl: .12 }), prone: t('趴稳了', '连续射击时散布 −25%', { spr: .25, acc: .12 }, ['lmg', 'hmg', 'aa', 'aamg']),
  save: t('省弹药', '15% 概率不消耗弹药', { save: .15 }, AMMO), tough: t('皮实', '受到的伤害 −50%', { tough: .5 }), brave: t('胆大', '勇气 +4', { nerve: 4 }), bird: t('打鸟准', '对空命中率 +25%', { air: .25 }, ['rifle', 'lmg', 'aa', 'aamg']),
  eye: t('眼尖', '优先攻击高级丧尸，对其命中率 +15%', { elite: .15, mob: 1 }, GUNL), rate: t('先估距离', '炮弹散布 −20%', { spr: .2 }, [...LOB, 'aa']), first: t('提前压弹', '尸潮到来时弹匣立即装满', { first: 1 }, AMMO), pile: t('盯墙根', '优先清理贴墙的尸堆', { pile: 1, rl: .05 }, ['gren', 'fire']),
  strong: t('力气大', '火炮装填速度 +15%', { rlBig: .15 }, ['loader']), ready: t('提前备弹', '尸潮到来时弹匣立即装满', { first: 1 }, ['loader']), belt: t('理弹链', '重机枪和防空机枪装填速度 +20%', { rlHmg: .2 }, ['loader']),
  hose: t('省着喷', '单次喷射时间 +20%', { on: .2 }, ['fire']), teach: t('带新兵', '左右两只获得的经验 +20%', { xp: .2 }), thrift: t('会过日子', '零件获取 +3%', { part: .03 }), read: t('爱琢磨', '研发点获取 +4%', { rp: .04 }), steady: t('手稳', '命中率 +8%', { acc: .08 }, GUNL),
};
const s = (id, n, d, k) => ({ id, n, d, k });
export const SPECS = {
  rifle: [s('mark', '神枪手', '优先攻击高级丧尸，对其命中率 +25%', { elite: .25, mob: 1, acc: .1 }), s('storm', '突击手', '攻速 +25%', { rof: .25 }), s('nco', '班长', '左右各两只攻速 +8%，不受尖啸影响', { nrof: .08, wideN: 1, ncalm: 1, calm: 1 })],
  smg: [s('close', '近战专家', '攻速 +15%，命中率 +15%', { rof: .15, acc: .15 }), s('quick', '快速换弹', '装填速度 +60%', { rl: .6 }), s('bold', '突击组长', '左右各两只攻速 +6%，勇气 +3', { nrof: .06, wideN: 1, nerve: 3 })],
  lmg: [s('supp', '火力压制', '命中的丧尸减速 30%', { slow: .7 }), s('mate', '副射手', '装填速度 +50%', { rl: .5 }), s('move', '机动射手', '攻速 +10%，对移动目标命中率 +20%', { rof: .1, mov: .2 })],
  hmg: [s('bipod', '精确射击', '散布 −40%，命中率 +15%', { spr: .4, acc: .15 }), s('belt', '供弹手', '装填速度 +60%', { rl: .6 }), s('hunt', '重型猎手', '优先攻击高级丧尸，对其命中率 +25%', { elite: .25, mob: 1 })],
  gren: [s('arm', '远投手', '投掷和发射距离 +35%', { rng: .35 }), s('fast', '速射手', '装填速度 +25%', { rl: .25 }), s('breach', '破障手', '优先清理贴墙的尸堆，散布 −40%', { pile: 1, spr: .4 })],
  fire: [s('long', '长喷', '单次喷射时间 +45%', { on: .45 }), s('swap', '快换罐', '换罐速度 +60%', { rl: .6 }), s('broad', '封锁', '喷射宽度 +30%', { wide: .3 })],
  snipe: [s('head', '猎手', '优先攻击高级丧尸，对其命中率 +25%', { elite: .25, mob: 1, rof: .1 }), s('spot', '观察员', '全体命中率 +4%', { allacc: .04 }), s('semi', '速射', '攻速 +30%', { rof: .3 })],
  aa: [s('sky', '对空专家', '对空命中率 +45%', { air: .45 }), s('flat', '平射手', '对地散布 −35%', { spr: .35 }), s('crew', '装填组', '装填速度 +45%', { rl: .45 })],
  aamg: [s('sky', '对空专家', '对空命中率 +45%', { air: .45 }), s('belt', '供弹手', '装填速度 +55%', { rl: .55 }), s('sweep', '平射手', '对地散布 −30%，攻速 +8%', { spr: .3, rof: .08 })],
  ig: [s('lay', '精确瞄准', '散布 −45%', { spr: .45 }), s('rapid', '急速射', '装填速度 +30%', { rl: .3 }), s('range', '远程射击', '射程 +25%，装填速度 +10%', { rng: .25, rl: .1 })],
  loader: [s('hands', '老练装填手', '装填速度 +35%', { rl: .35 }), s('ammo', '弹药手', '20% 概率不消耗弹药', { save: .2 }), s('vet', '炮组长', '炮组不受尖啸影响，受到的伤害 −50%', { calm: 1, tough: .5 })],
  mortar: [s('rapid', '急速射', '装填速度 +30%', { rl: .3 }), s('fine', '精确射击', '散布 −45%', { spr: .45 }), s('fdc', '校射员', '所有迫击炮散布 −20%', { morspr: .2 })],
};
// 自动学技能的时候怎么挑：越大越先学；带兵种的按兵种另算
const PREF = { steady: 9, prone: 9, belt: 9, strong: 8.5, quick: 8, heat: 8, far: 8, rate: 8, hose: 8, save: 7, pile: 6, mov: 6, eye: 5, dark: 5, first: 5, near: 5, calm: 4, tough: 3, bird: 3, brave: 3, thrift: 3, read: 3, teach: 2, 'snipe.eye': 10, 'aa.bird': 7, 'aamg.bird': 8, 'aa.rate': 8.5 }, PREFS = { rifle: 'storm', smg: 'close', lmg: 'move', hmg: 'belt', gren: 'fast', fire: 'long', snipe: 'head', aa: 'crew', aamg: 'belt', ig: 'rapid', loader: 'hands', mortar: 'rapid' };
export const JOBS = { part: ['收集零件', '零件获取'], rp: ['协助研发', '研发点获取'], wall: ['维修城墙', '城墙升级费用'], cook: ['炊事班', '做饭效率'], farm: ['照看菜园', '菜园收获'], nurse: ['护士', '看护效率'], doc: ['医生', '查房效率'], p_radio: ['无线电', '岗位等级'], p_gun: ['修枪台', '岗位等级'], p_camp: ['篝火和铺盖', '岗位等级'], p_depot: ['仓库', '岗位等级'], p_saw: ['木工架', '岗位等级'], p_wash: ['洗衣房', '岗位等级'], p_ammo: ['弹药所', '岗位等级'], p_class: ['课堂', '岗位等级'] };
// 点点、奶油是固定岗位，技能是他们自己的
export const CORE = {
  dd: { n: '点点', cls: 'hmg', st: [6, 8, 7], tr: [{ n: '早班巡逻', d: '每夜开始后 30 秒，全体命中率 +10%', k: { dawnacc: .1 } }, { n: '趴稳了', d: '连续射击时散布 −25%', k: { spr: .25, acc: .12 } }] },
  ny: { n: '奶油', cls: 'mortar', st: [8, 6, 9], tr: [{ n: '开饭', d: '每 40 秒为左右两只加速装填，持续 8 秒', k: { meal: 1 } }, { n: '搬窝', d: '每夜开始时自动修复一处工事', k: { mend: 1 } }] },
};
export const KP = { cook: 1, farm: 1, nurse: 1, doc: 1, p_radio: 1, p_gun: 1, p_camp: 1, p_depot: 1, p_saw: 1, p_wash: 1, p_ammo: 1, p_class: 1 };       // 炊事班、菜园、医务室、八个岗位（post.js）的：算在后勤里，但是不去补墙上的空、不自动编进小分队
export const STN = ['装填', '命中', '勇气'];
export const xpNeed = l => Math.round(30 + 12 * Math.pow(l, 1.3));
export const statOf = (r, j) => r.st[j] + Math.floor((r.gr[j] || 0) * (r.lv - 1));
const ROWK = { front: 1, mid: 1.8, back: 1.6, tower: 1.8 }, CLSW = { rifle: 5, smg: 4, lmg: 4, hmg: 3, gren: 4, fire: 3, snipe: 1.4, aa: 3.4, aamg: 3, ig: 2.6, mortar: 3 };
const LDT = new Set(['calm', 'near', 'quick', 'tough', 'brave', 'teach', 'thrift', 'read', 'strong', 'ready', 'belt', 'save']);      // 装填手能学的
const pickOf = L => L[(rand() * L.length) | 0], traitsFor = (cls, no) => Object.keys(TRAITS).filter(k => !no.includes(k) && (cls === 'loader' ? LDT.has(k) : !TRAITS[k].L || TRAITS[k].L.includes(cls)));
export const K0 = { rl: 0, rof: 0, acc: 0, spr: 0, rng: 0, dark: 0, mov: 0, elite: 0, air: 0, save: 0, heat: 0, on: 0, wide: 0, mob: 0, pile: 0, slow: 0, calm: 0, first: 0, tough: 0, xp: 0, nerve: 5 };
export const Rats = {
  ratOf(id) { return this.rats.find(r => r.id === id) || null; },
  name1() { const u = new Set([...this.rats, ...this.cands].map(r => r.n)), L = NAMES.filter(n => !u.has(n)); return L.length ? pickOf(L) : pickOf(NAMES) + ((rand() * 90 + 10) | 0); },
  // 生一只：cls 擅长什么，q 0～1 底子多好
  ratNew(cls, q = rand(), o = {}) {
    const st = [0, 1, 2].map(() => clamp(Math.round(3 + q * 2.4 + rr(-1.6, 2.6)), 2, 9)), g = [rr(.2, .5), rr(.2, .5), rr(.1, .4)], a = pickOf(traitsFor(cls, [])), b = pickOf(traitsFor(cls, [a]));
    return { id: ++this.ruid, n: this.name1(), coat: (rand() * COATS.length) | 0, cls, st, gr: g.map(v => +(v * (.8 + .4 * q)).toFixed(2)), lv: 1, xp: 0, tr: [a, b], sp: 0, op: null, hurt: 0, home: -1, job: 'part', kills: 0, day: this.night, ...o };
  },
  coreNew(w) { const C = CORE[w]; return { id: ++this.ruid, core: w, n: C.n, coat: -1, cls: C.cls, st: C.st, gr: [.35, .35, .3], lv: 1, xp: 0, tr: [], sp: 0, op: null, hurt: 0, home: -1, job: 'part', kills: 0, day: 1 }; },
  traits(r) { return [...(r.core ? CORE[r.core].tr : []), ...r.tr.map(k => TRAITS[k]).filter(Boolean)]; },
  spec(r) { return r.sp ? SPECS[r.cls].find(q => q.id === r.sp) : null; },
  // 新开一局：点点、奶油，还有三只初始成员
  ratStart() {
    this.rats = []; this.cands = []; this.ruid = 0; for (const s of this.slots) { s.r = null; s.lds = [null, null]; } const put = (i, r) => { this.rats.push(r); this.slots[i].r = r; };
    put(DD, this.coreNew('dd')); put(NY, this.coreNew('ny')); const N = [['石头', 0, ['dark', 'calm'], [5, 7, 6]], ['小满', 3, ['steady', 'near'], [6, 5, 5]], ['板凳', 5, ['rate', 'brave'], [6, 5, 4]]]; let k = 0;
    for (const i in START) if (!SLOTS[i].who) { const [n, coat, tr, st] = N[k++]; put(+i, this.ratNew(GUN[START[i]].line, .5, { n, coat, tr, st })); }
    // 点点和奶油各有一名装填手；防空炮那名留着让她自己招
    for (const [i, n, coat, tr, st] of [[DD, '火柴', 5, ['belt', 'brave'], [6, 4, 6]], [NY, '秤砣', 9, ['strong', 'calm'], [7, 3, 6]]]) { const r = this.ratNew('loader', .5, { n, coat, tr, st }); this.rats.push(r); this.slots[i].lds[0] = r; }
    this.cands = [this.ratNew('loader', .5, { n: '扳手', coat: 3, st: [6, 4, 5], tr: ['strong', 'near'], cost: 120 }), this.ratNew('lmg', .5, { n: '煤球', coat: 11, st: [6, 4, 7], tr: ['mov', 'near'], cost: 360 }), this.ratNew('gren', .4, { n: '饼干', coat: 14, st: [4, 6, 5], tr: ['far', 'heat'], cost: 300 })]; this.tune();
  },
  hireK() { return 150 * (1 + .2 * Math.pow(Math.max(0, this.night - 1), .92)); },
  // 每天早上来几只。空着的位置缺什么，来的就多半会什么
  candsNew() {
    const lk = this.shiftLack(), n = 1 + (rand() < .62) + (rand() < .3) + (this.ck('fame') ? 1 : 0) + (lk ? 1 : 0) + ((e => e > 4 ? 2 : e > 1 ? 1 : 0)(this.postE('radio'))), need = this.slots.filter(s => this.opened(s) && !s.r && !s.who).map(s => s.row); this.cands = [];
    for (let i = 0; i < n; i++) { const row = i === 0 && need.length ? pickOf(need) : 0, L = LINES.filter(l => !row || l.row === row); let u = rand() * L.reduce((a, l) => a + CLSW[l.id], 0), cls = L[0].id; for (const l of L) if ((u -= CLSW[l.id]) <= 0) { cls = l.id; break; } if (lk && i === n - 1) cls = lk;
      this.cands.push(this.cand(cls)); }
    // 缺装填手的时候另外多来一两名
    const lack = this.ldLack(); for (let i = 0; i < Math.min(3, Math.ceil(lack / 2)); i++) this.cands.push(this.cand('loader'));
  },
  cand(cls, q = Math.pow(rand(), 1.3), lv = 1 + (rand() * Math.min(8, this.night / 16) | 0)) { const r = this.ratNew(cls, q, { lv }); for (const l of PICKLV) if (lv >= l) r.tr.push(pickOf(traitsFor(cls, r.tr))); r.cost = Math.round(this.hireK() * (cls === 'loader' ? .55 : ROWK[LINE[cls].row]) * (.7 + .5 * q) * (1 + .06 * lv) / 10) * 10; return r; },
  hireRat(r) { const i = this.cands.indexOf(r); if (i < 0 || this.money < r.cost || this.rats.length >= ROOM) return false; this.money -= r.cost; this.cands.splice(i, 1); delete r.cost; r.day = this.night; this.rats.push(r); this.emit('hired', { id: r.id }); if (r.cls === 'loader') this.fillLd(); return true; },
  fire1(r) { if (r.core || r.out) return false; const o = this.postOf(r); if (o) o.k < 0 ? this.leave(o.s) : this.leaveLd(o.s, o.k); this.rats.splice(this.rats.indexOf(r), 1); this.tune(); return true; },
  slotOf(r) { return this.slots.find(s => s.r === r) || null; }, bench() { const on = new Set(); for (const s of this.slots) { on.add(s.r); on.add(s.lds[0]); on.add(s.lds[1]); } return this.rats.filter(r => !r.hurt && !r.out && !on.has(r)); },
  // 在哪个位置：k 是 -1 就是射手，0、1 是第几名装填手
  postOf(r) { for (const s of this.slots) { if (s.r === r) return { s, k: -1 }; const k = s.lds.indexOf(r); if (k >= 0) return { s, k }; } return null; },
  // ---- 装填手 ----
  ldNeed(s) { return s.G && this.opened(s) ? s.G.ld : 0; }, ldHave(s) { let n = 0; for (let j = 0; j < this.ldNeed(s); j++) if (s.lds[j]) n++; return n; },
  // 还差几名：架着枪炮的位置要的，减掉已经上岗的和后勤里闲着的
  ldLack() { let n = 0; for (const s of this.slots) if (s.r) n += this.ldNeed(s) - this.ldHave(s); return n - this.bench().filter(r => r.cls === 'loader' && !r.stay && !KP[r.job]).length; },
  manLd(s, j, r) { if (r.core || r.hurt || r.out || j >= this.ldNeed(s)) return false; const o = this.postOf(r); if (o && o.s === s && o.k === j) return true; if (o) o.k < 0 ? (o.s.who || (o.s.r = null, o.s.hold = 1, this.idle(o.s), this.emit('unman', { i: o.s.i }))) : (o.s.lds[o.k] = null, this.emit('unmanld', { i: o.s.i, j: o.k })); const was = s.lds[j]; s.lds[j] = r; r.home = s.i; r.stay = r.fil = 0; if (was) was.home = -1; this.emit('manld', { i: s.i, j }); this.tune(); return true; },
  leaveLd(s, j) { const r = s.lds[j]; if (!r) return false; s.lds[j] = null; r.home = -1; r.stay = 1; this.emit('unmanld', { i: s.i, j }); this.tune(); return true; },
  // 换了枪，用不着的装填手回后勤
  trimLd(s) { for (let j = 0; j < 2; j++) if (s.lds[j] && j >= this.ldNeed(s)) { s.lds[j].home = -1; s.lds[j] = null; this.emit('unmanld', { i: s.i, j }); } },
  // 闲着的装填手自己补上去：先补一个都没有的，再补缺第二名的。她手动撤下来的不动
  fillLd() { const L = this.bench().filter(r => r.cls === 'loader' && !r.stay && !KP[r.job]).sort((a, b) => a.lv - b.lv - 100 * (this.tired(a) - this.tired(b))); for (let q = 0; q < 2 && L.length; q++) for (const s of this.slots) { if (!L.length) break; if (!s.r || this.ldHave(s) !== q || this.ldNeed(s) <= q) continue; const j = s.lds[0] ? 1 : 0, r = L.pop(); s.lds[j] = r; r.home = s.i; this.emit('manld', { i: s.i, j }); } this.tune(); },
  // 上岗。原来站着的那只回后勤
  man(s, r) {
    if (s.who && r.core !== s.who || r.core && !s.who || r.hurt || r.out || !this.opened(s)) return false; const p = this.postOf(r), o = p && p.k < 0 ? p.s : null; if (p && p.k >= 0) { p.s.lds[p.k] = null; this.emit('unmanld', { i: p.s.i, j: p.k }); } if (o === s) return true; const was = s.r; if (o) o.r = null; s.r = r; r.home = s.i; r.sub = 0; s.hold = 0; if (was) { was.home = -1; if (o && o.g) { o.r = was; was.home = o.i; this.emit('man', { i: o.i }); } } this.idle(s); this.emit('man', { i: s.i }); this.fillLd(); return true;
  },
  leave(s) { if (!s.r || s.who) return false; s.r.home = -1; s.r = null; s.hold = 1; this.idle(s); this.emit('unman', { i: s.i }); this.tune(); return true; },
  // ---- 每只现在的加成。上岗、升级、换枪的时候重算 ----
  tune() {
    let part = 0, rp = 0, wall = 0, allacc = .015 * this.ck('aim'), morspr = 0; this.dawnAcc = 0; const cr = .02 * this.ck('drill'), cn = this.ck('calm') ? 2 : 0; for (const s of this.slots) { const r = s.r, k = s.K = { ...K0 }; s.calmN = 0; if (!r) continue; const rl = statOf(r, 0), ac = statOf(r, 1); k.nerve = statOf(r, 2) + cn; k.rl += .022 * (rl - 5) + cr; k.acc += .035 * (ac - 5); k.spr += .03 * (ac - 5); if (s.G && r.cls === s.G.line) { k.rl += .1; k.acc += .1; k.spr += .1; }
      const add = q => { for (const f in q) k[f] = (k[f] || 0) + q[f]; }; for (const t of this.traits(r)) add(t.k); const sp = this.spec(r); if (sp && s.G && s.G.line === r.cls) add(sp.k); // 装填手：配齐是十成，一个都没有是五成；手艺和技能另算
      const nd = this.ldNeed(s); k.ldk = 1; if (nd) { const hv = this.ldHave(s); k.ldk = .5 + .5 * hv / nd; for (let j = 0; j < nd; j++) { const q = s.lds[j]; if (!q) continue; let v = .022 * (statOf(q, 0) - 5) + (q.cls === 'loader' ? .1 : 0) - this.enLd(q); const T = this.traits(q), P = this.spec(q); for (const t of P ? [...T, P] : T) { const K = t.k; v += (K.rl || 0) + (s.type === 'hmg' || s.type === 'aamg' || s.G.kind === 'hmg' ? K.rlHmg || 0 : K.rlBig || 0); for (const f of ['part', 'rp', 'near', 'save', 'first', 'calm', 'xp']) if (K[f]) k[f] = (k[f] || 0) + K[f]; if (K.tough) k.tough = Math.max(k.tough, K.tough); } k.rl += v / nd; } }
      part += k.part || 0; rp += k.rp || 0; allacc += k.allacc || 0; morspr += k.morspr || 0; this.dawnAcc += k.dawnacc || 0; }
    for (const s of this.slots) if (s.r) { const k = s.K, w = k.wideN ? 2 : 1; for (let d = -w; d <= w; d++) { const q = d ? this.slots[s.i + d] : null; if (!q || q.row !== s.row || !q.r) continue; if (Math.abs(d) === 1) { q.K.rl += k.near || 0; q.K.xpN = (q.K.xpN || 0) + (k.xp || 0); } q.K.rof += k.nrof || 0; if (k.ncalm) q.K.calm = 1; } }
    for (const s of this.slots) { const k = s.K; k.acc = clamp(k.acc + allacc, -.4, .85); if (s.type === 'mortar') k.spr += morspr; k.spr = clamp(k.spr, -.4, .8); k.rl = clamp(k.rl, -.2, 1.6); }
    for (const r of this.bench()) { const v = .015 + .001 * r.lv; if (r.job === 'rp') rp += v; else if (r.job === 'wall') wall += v; else if (!KP[r.job]) part += v; } const L = this.loot || {}; this.ratPart = 1 + Math.min(.6, part) + .1 * (L.part || 0) + .04 * this.ck('gather'); this.ratRP = 1 + Math.min(.6, rp) + .1 * (L.rp || 0) + .05 * this.ck('smith'); this.ratWall = (1 - Math.min(.35, wall)) * Math.pow(.92, L.wall || 0); { const e = this.postE('ammo'), v = e ? POST.ammo.v[e - 1] : null; this.goodT = v ? v[0] : 0; this.goodK = v ? 1 + v[1] : 1; } const gk = this.postV('gun'); for (const s of this.slots) { s.K.rl += .06 * (L.load || 0) + gk; s.K.acc = Math.min(.9, s.K.acc + .05 * (L.acc || 0)); if (L.med) s.K.tough = Math.max(s.K.tough, 0) + (1 - s.K.tough) * Math.min(.6, .2 * L.med); }
    this.cmdTune(); for (const s of this.slots) if (s.r) this.enTune(s);
  },
  // 装填快几倍、出手快几倍
  rlK(s) { return (1 + s.K.rl + (s.meal > 0 ? .4 : 0) + this.morK + (this.mfx.rl || 0)) * s.K.ldk * (this.rapid > 0 && (s.row === 'mid' || s.row === 'back') ? 2 : 1); }, rofK(s) { return 1 + s.K.rof + (s.hot > 0 ? s.K.heat : 0) + (this.vol > 0 ? .5 : 0) + (this.pile > .7 ? .08 * this.ck('hold') : 0); },
  // 打 i 的时候少打空几成
  accK(s, i) { const k = s.K; let a = k.acc + (this.dawnAcc && this.phase === 'night' && this.pt < 30 ? this.dawnAcc : 0); const fx = this.mfx; if (fx.acc) a += fx.acc; if ((k.dark || fx.dark) && !(this.lumT > 0) && !this.lit(i)) a += k.dark + (fx.dark || 0); if (k.mov && Math.abs(this.vx[i]) > 60) a += k.mov; if (k.elite && this.type[i] > 1) a += k.elite; return Math.min(.92, a); },
  // 精准度：命中属性、技能、专精都算在里头。i 不给就是平常的
  precOf(s, i = -1) { return clamp(.5 + .53 * (i < 0 ? s.K.acc : this.accK(s, i)), .2, .98); },
  prec0(r) { let a = .035 * (statOf(r, 1) - 5) + .1; for (const t of this.traits(r)) a += t.k.acc || 0; return clamp(.5 + .53 * a, .2, .98); },      // 不在岗的，按用本兵种的武器算
  hsOf(s, i = -1) { const l = s.G?.line, near = l === 'smg' && i >= 0 && (this.x[i] < 260 || this.y[i] > this.wallH * .6); return HSK[l] ? Math.min(near ? .5 : HSCAP(l), this.precOf(s, i) * HSK[l] * (near ? 2.4 : 1) + (s.K.hs || 0)) : 0; },        // 突击兵贴近了打，专往脑袋上招呼
  ratStep(dt) { // 夜里：开饭、连杀
    for (const s of this.slots) { if (s.meal > 0) s.meal -= dt; if (s.hot > 0) s.hot -= dt; if (s.r && s.K.heat) { if (s.kills - (s.hk0 || 0) >= 10) { s.hot = 5; s.hk0 = s.kills; } } if (s.r && s.K.meal && this.phase === 'night') { s.mt = (s.mt ?? 12) - dt; if (s.mt <= 0) { s.mt = 40; for (const d of [-1, 1]) { const q = this.slots[s.i + d]; if (q && q.row === s.row && q.r) q.meal = 8; } s.meal = 8; this.emit('meal', { i: s.i }); } } }
  },
  ratNight() { for (const s of this.slots) { s.k0 = s.kills; s.gdT = this.goodT; s.hd = 0; s.hk0 = s.kills; if (s.r && s.K.mend) { const f = this.fslots.find(f => f.type === 'mine' && !f.armed); if (f) f.armed = 1; this.mend = 1; } } },
  ratHorde() { for (const s of this.slots) if (s.r && s.K.first && s.G?.mag > 1) { s.mag = s.G.mag; s.rl = 0; } },
  // 挨了一下：躲几秒，掉生命值。伤留到第二天，吃饭、睡觉慢慢回（camp.js）；见底了下去休息一两夜，不会死。有装填手的位置，三成是装填手挨的
  wound(s, d, pin) { if (!s.r || this.god) return; s.pin = Math.max(s.pin, pin); const j = s.lds[0] ? 0 : s.lds[1] ? 1 : -1, q = j >= 0 && rand() < .3, r = q ? s.lds[j] : s.r; r.hp = Math.max(0, this.hpOf(r) - d * (1 - s.K.tough)); s.hitT = this.t; if (r.hp > 0) return; if (r.core) { r.hp = 1; return; }        // 点点和奶油只躲不下去
    this.injure(r, .3, 1 + (rand() < .5), 45); r.home = s.i; if (q) { s.lds[j] = null; this.emit('hurtld', { i: s.i, j, id: r.id }); } else { s.r = null; s.on = 0; this.emit('hurt', { i: s.i, id: r.id }); } this.tune(); },
  // 尖啸：勇气低的先缩一会儿
  scare() { for (const s of this.slots) if (s.r && !s.K.calm && !this.high && !(this.rally > 0) && rand() < clamp(.82 - .06 * s.K.nerve, .04, .75)) s.pin = Math.max(s.pin, rr(1.5, 3)); },
  // 天亮：长经验、伤好了的回来、来新的
  ratDay(won) {
    this.enDay(won); this.autoN = 0; const L = []; for (const r of this.healDay()) { if (r.cls === 'loader') { r.home = -1; continue; } const s = this.slots[r.home]; if (s && s.g && !s.r) { s.r = r; this.emit('man', { i: s.i }); } else if (s && s.r && s.r.sub) { s.r.home = -1; s.r.sub = 0; s.r = r; this.emit('man', { i: s.i }); } }
    if (won) { for (const r of this.rats) { if (r.out) continue; const o = this.postOf(r), s = o && o.s; let x = 26 + 9 * this.lv; if (s && o.k >= 0) { const k = Math.max(0, s.kills - (s.k0 ?? s.kills)); r.ast = (r.ast || 0) + k; x += Math.min(32, 1.8 * Math.sqrt(k)); x *= 1 + (s.K.xpN || 0); } else if (s) { const k = Math.max(0, s.kills - (s.k0 ?? s.kills)); r.kills += k; r.hd = (r.hd || 0) + (s.hd || 0); x += Math.min(40, 2.2 * Math.sqrt(k)); x *= 1 + (s.K.xpN || 0); } else x = x * .4 + (this.postV('class') || 0); x *= 1 + .15 * ((this.loot || {}).xp || 0); if (this.gain(r, x)) L.push(r); } this.candsNew(); }
    this.fillIn(); this.fillLd(); this.shiftDay(); this.postDay(); this.tune(); this.lvUp = L;
  },
  fillIn() { for (const s of this.slots) if (s.g && !s.r && !s.who && !s.hold && this.opened(s)) { const b = this.bench().filter(r => !r.core && r.cls !== 'loader').sort((a, b) => (KP[a.job] || 0) - (KP[b.job] || 0) || this.tired(a) - this.tired(b) || (b.cls === s.type) * 40 + b.lv - (a.cls === s.type) * 40 - a.lv)[0]; if (!b) continue; s.r = b; b.home = s.i; b.sub = 1; this.idle(s); this.emit('man', { i: s.i }); } },
  gain(r, x) { let up = false; r.xp += x; while (r.lv < LVMAX && r.xp >= xpNeed(r.lv)) { r.xp -= xpNeed(r.lv); r.lv++; up = true; } if (r.lv >= LVMAX) r.xp = 0; this.offer(r); if (this.autoSk) this.autoPick(r); return up; },
  // 学过几个、该学几个：差着就给三个挑
  offer(r) { const own = r.tr.length - (r.core ? 0 : 2), due = PICKLV.filter(l => r.lv >= l).length; if (own >= due) { r.op = null; return; } if (r.op) return; const had = r.core ? CORE[r.core].tr.map(t => t.n) : [], L = traitsFor(r.cls, r.tr).filter(k => !had.includes(TRAITS[k].n)), o = []; while (o.length < 3 && L.length) o.push(L.splice((rand() * L.length) | 0, 1)[0]); r.op = o; },
  learn(r, k) { if (!r.op || !r.op.includes(k)) return false; r.tr.push(k); r.op = null; this.offer(r); this.tune(); return true; },
  // 自动学（她 12-26 要的：“鼠鼠的技能可以自动点和手动点,设置一个开关”）：autoSk 开着，升级就自己挑，专精也一样
  autoPick(r) { let n = 0; const v = k => PREF[`${r.cls}.${k}`] ?? PREF[k] ?? 1; while (r.op) { r.tr.push([...r.op].sort((a, b) => v(b) - v(a))[0]); r.op = null; n++; this.offer(r); } if (this.specOpen(r)) { r.sp = PREFS[r.cls]; n++; } this.autoN = (this.autoN || 0) + n; return n; },
  setAuto(on) { this.autoSk = on ? 1 : 0; let n = 0; if (on) for (const r of this.rats) n += this.autoPick(r); if (n) this.tune(); return n; },
  specOpen(r) { return r.lv >= SPECLV && !r.sp; }, setSpec(r, id) { if (!this.specOpen(r) || !SPECS[r.cls].some(q => q.id === id)) return false; r.sp = id; this.tune(); return true; },
  todo() { return this.rats.reduce((a, r) => a + (r.op ? 1 : 0) + (this.specOpen(r) ? 1 : 0), 0); },
  // 以前的档墙上只有枪没有名册：站着的每只补一个，等级按夜数给。城墙加长多出来的位置也补上（留两个空着等招募），不然转过来头一夜就守不住
  // 以前的档没有装填手：架着的枪炮一次配齐，免得一转过来整面墙慢一半
  ldOld(lv) { for (const s of this.slots) { s.lds = s.lds || [null, null]; if (!s.r) continue; for (let j = 0; j < this.ldNeed(s); j++) if (!s.lds[j]) { const r = this.ratNew('loader', rr(.3, .8)); r.lv = Math.max(1, lv - 2); for (const l of PICKLV) if (r.lv >= l) r.tr.push(pickOf(traitsFor('loader', r.tr))); this.rats.push(r); s.lds[j] = r; r.home = s.i; } } },
  ratOld() {
    this.rats = []; this.cands = []; this.ruid = 0; const lv = Math.min(18, 1 + Math.floor(1.5 * Math.pow(this.night, .56))); const E = this.slots.filter(s => !s.g && !s.who && this.opened(s) && s.row !== 'tower'); for (const s of E.slice(0, Math.max(0, E.length - 2))) { const L = LINES.filter(l => l.row === s.row), l = L[(s.i * 7) % L.length], G = l.guns.filter(g => this.has(g.id)); if (G.length) this.arm(s, G[G.length - 1].id); }
    for (const s of this.slots) { s.r = null; s.lds = [null, null]; if (!s.g) continue; const r = s.who ? this.coreNew(s.who) : this.ratNew(s.type, rr(.3, .9)); r.lv = lv; r.kills = 0; if (!r.core) for (const l of PICKLV) if (lv >= l) r.tr.push(pickOf(traitsFor(r.cls, r.tr))); this.rats.push(r); s.r = r; r.home = s.i; this.offer(r); }
    this.ldOld(lv);
    for (const w of ['dd', 'ny']) if (!this.rats.some(r => r.core === w)) { const s = this.slots[w === 'dd' ? DD : NY], r = this.coreNew(w); r.lv = lv; this.rats.push(r); if (s.g) s.r = r; } this.candsNew(); this.tune();
  },
};
