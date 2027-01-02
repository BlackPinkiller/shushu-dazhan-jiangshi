// 鼠鼠（12-26 她定的：“全部变自由职业, 根据装备来做相对应的事情”）：名册、岗位、职业和技能、疲劳、受伤、士气。挂在 Sim 上用
// 干什么就长什么的本事：r.px 是每个职业干了几个小时，最多的是主职业（到 10 级），第二多的是副职业（到 6 级，只加属性）。玩家可以指定主职业，自动时跟随经验最高的职业
// 岗位在 r.at；墙上的四种岗位再由 sync 排到 arms.js 的位置（SLOTS）上，打仗的那一层只认 slots[].r、g、K、lds
import { SLOTS, GUN, BIGAA } from './arms.js'; import { COATN } from './coats.js'; import { rand, rr, clamp, REST } from './base.js';
import { BEDN } from './site.js'; import { Visitors, rollGrade, recruitLevel } from './visitors.js'; import { CL, clsOf, jobOf, needLv, heavy, heatOf, QACC } from './goods.js'; import { JOBS, OLDSK, SKD, SLV, WAR, XPH } from './jobs.js'; import { subOf } from './stage.js'; import { seasonOf, WIN } from './weather.js';
const NAMES = '花卷 板栗 芝麻 年糕 土豆 豆包 麻薯 小满 铁蛋 米粒 馒头 橡皮 纽扣 螺丝 扳手 火柴 铆钉 煎饼 麦子 高粱 榆钱 山楂 冬瓜 南瓜 萝卜 白菜 豆芽 蘑菇 木耳 海带 虾皮 鱼丸 汤圆 元宵 粽子 麻花 油条 豆腐 豆浆 酱油 陈醋 花椒 八角 桂皮 茴香 孜然 胡椒 肉松 锅巴 窝头 烧饼 麻团 米糕 蛋挞 布丁 果冻 曲奇 可可 拿铁 摩卡 墨水 铅笔 橡子 松果 石榴 柿子 杏仁 桃酥 雪糕 冰棍 毛线 棉花 绒球 围巾 手套 雨靴 闹钟 灯泡 电池 罐头 水壶 饭盒 小雨 大雪 立冬 谷雨 惊蛰 白露 霜降 小寒 阿福 阿旺 阿贵 老六 十七 初八 半夏 当归 陀螺 弹珠 风筝 口琴 竹竿 斗笠 蓑衣 灯笼 算盘 秤砣 门闩 井盖 磨盘 油灯 火钳 锅铲 擀面杖 搪瓷 帆布 麻绳 号角'.split(' ');
// 岗位：[在哪儿, 练什么, 图标, 涨什么, 说明]。加一种岗位：这儿一行，seatCap 里给它几个位子
import { MAPID, of } from './realm.js';
export const SEAT = {
  ...of({bay:{}, mill:{炮塔位:['墙上','火炮',of({mill:'g_panther',port:'g_b57',dam:'g_rgun'}),'直射火力','优先攻击首领、重甲和巨尸。舱内免疫酸液、鸟抓和爪击，爆炸和砸墙只受三成伤害']}}),
  前排: ['墙上', '步兵', 'g_m1', '火力', '用步枪、冲锋枪、轻机枪射击，自己找位置'], 机枪位: ['墙上', '重机枪', 'g_vickers', '火力', '操作城墙上的重机枪'], 后排: ['墙上', '火炮', 'g_stokes', '炮击', '越墙炮击，遇袭时用随身武器自卫'], 防空位: ['墙上', '防空', 'g_bofors', '防空火力', '优先对空，直射有墙下盲区。遇袭时用随身武器自卫'], 装填手: ['墙上', '装填', 'i_abox', '装填速度', '给重武器装填、散热。无装填手时装填 −50%'],
  探索队: ['小队', '侦察', 'i_comp', '队伍侦察', '编入探索小队，跟队出发'], 林地: ['后勤', '伐木', 'i_wood', '木料产量', '砍树、锯木板'], 工坊: ['后勤', '工匠', 'i_vise', '生产速度', '制造武器、弹药，维修重武器'], 工地: ['后勤', '工匠', 'i_hammer', '建造速度', '建造、升级营地建筑'], 研究所: ['后勤', '研究', 'i_roll', '研究速度', '研究新图纸'],
  训练场: ['后勤', '步兵', 's_board', '经验', '带其他鼠鼠训练'], 菜地: ['后勤', '种植', 'f_carrot', '收成', '种植、收割'], 伙房: ['后勤', '烹饪', 'f_d_carrot', '备餐速度', '做菜、储存成菜、分餐'], 医务室: ['后勤', '医疗', 'i_med', '恢复速度', '治疗伤员'], 前哨: ['后勤', '侦察', 'i_barrow', '物资产量', '驻守林场前哨，运回木料、零件、建材。小队路程 −1 夜'], 休息: ['后勤', '', 's_beds', '', '精力恢复最快'], ...of({ bay: {}, mill: { 炉前: ['后勤', '工匠', 'i_steel', '钢材产量', '白天铲铁渣，得到钢材，降低墙根'] }, port: { 码头: ['后勤', '烹饪', 'f_fish', '渔获', '打鱼、晒盐、做罐头'], 拆船: ['后勤', '伐木', 'i_steel', '钢材产量', '拆搁浅的船，得到钢材和木料'] }, dam: { 机房: ['后勤', '工匠', 'c_lamp', '发电量', '检修水轮机'], 检修: ['后勤', '伐木', 'i_steel', '钢材产量', '拆换旧闸门和管道，得到钢材'] } }) };
// 墙有几级，各排能站几只
export const CAPW = of({bay: { 前排: [2, 3, 4, 5, 6, 7, 7, 8, 9, 10, 11, 12, 12], 机枪位: [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4], 后排: [0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5], 防空位: [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 6] }, mill: {
  前排:[2,2,3,4,5,5,6,6,7,8,8,9,9], 机枪位:[1,1,1,2,2,2,3,3,3,3,4,4,4],
  防空位:[0,0,1,1,1,2,2,3,3,4,4,5,5], 后排:[0,0,1,1,1,2,2,3,3,4,4,5,5],
  炮塔位:[0,0,0,1,1,1,1,2,2,2,3,3,3]
}});
// 墙上的位置先开哪几个。前排空出来的四个架重机枪；哨塔那两个给狙击手
const POSTS = ['机枪位', '防空位', '后排', '前排', '炮塔位', '装填手'].filter(k => SEAT[k]);
export const ORD = of({bay: { 机枪位: [8, 4, 12, 1], 防空位: [17, 18, 16, 19, 15, 14], 后排: [23, 22, 24, 21, 20], 前排: [6, 10, 2, 9, 5, 13, 0, 11, 3, 7], 塔: [25, 26] }, mill: {
  机枪位:[6,10,2,0], 防空位:[16,18,15,19,14], 后排:[23,22,24,21,20], 前排:[7,1,11,9,5,13,3,8,12], 塔:[25,26], 炮塔位:[39,40,41]
}});
export const LOAD_ORDER = of({bay:[8,17,23,4,18,22,12,16,24,1,19,21,15,20,14],mill:[39,40,41,6,16,23,10,18,22,2,15,24,0,19,21,14,20]});
export const LSLOT = new Set([...ORD.前排, ...ORD.塔]);        // 拿轻武器的位置，会自己挪
export const SP = Object.fromEntries(Object.entries(CL).map(([k, c]) => [k, c.job]));
// 干满几个小时升到几级
export { XPH };
export const lvAt = h => { let l = 0; while (l < 10 && h >= XPH[l + 1]) l++; return l; };
// 脾气：每只两条。k 里的键跟技能通用
export const TEMP = {
  discipline: ['扳机纪律', '手枪守近段，冲锋枪和轻机枪守中近段，重武器等敌人聚集', { discipline: 1 }],
  spray: ['泼水射手', '重武器更早开火，自动武器连射第 3 发起挽回三分之一远段命中损失', { spray: 1 }],
  thrifty: ['惜弹如金', '节省 10% 弹药，余弹不足时优先拦截威胁', { thrifty: 1, ammo: .1 }],
  finish: ['补枪老手', '优先打残血目标，命中提高 12%', { finish: 1 }],
  relief: ['交替掩护', '相邻队友换弹时保留余弹，掩护射击加快 15%', { relief: 1 }],
  relay: ['火力交接', '优先接手靠墙目标，近距精准提高 10%', { relay: 1 }],
  litShot: ['追光手', '对照亮的目标精准提高 15%', { litShot: 1 }],
  owl: REST ? ['夜猫子', '守夜不容易疲劳', { owl: .5 }] : ['夜猫子', '夜间换弹速度 +5%', { rl: .05 }], shy: ['胆小', '前排精准降低，爆头率 +5%', { acc: -.08, hs: .05 }], bold: ['胆大', '不受尖啸影响', { calm: 1 }], keen: ['眼尖', '精准提高', { acc: .06 }], quick: ['手快', '换弹、工作速度 +8%', { rl: .08, spd: .08 }], tough: ['皮实', '受到的伤害 −25%', { tough: .25 }],
  glut: ['贪吃', '吃得多，生命值恢复快', { hungry: .5, heal: .3 }], lazy: REST ? ['懒散', '工作速度 −8%，疲劳恢复快', { spd: -.08, rest: .4 }] : ['懒散', '工作速度 −8%，生命值恢复快', { spd: -.08, heal: .3 }], hard: ['勤快', '工作速度 +12%', { spd: .12 }], pal: ['合群', '旁边有鼠鼠时精准提高', { pal: .06 }], lone: ['独来独往', '旁边没有鼠鼠时精准提高', { lone: .1 }], neat: ['细心', '武器耐久下降减慢', { rust: .25 }],
  hasty: ['急性子', '更早开火，射速 +8%，精准降低', { hasty: 1, rof: .08, acc: -.05 }], calm: ['慢性子', '重武器等待密集目标，精准提高，射速 −5%', { calmAim: 1, acc: .09, rof: -.05 }], nose: ['好奇', '探索时物资 +8%', { loot: .08 }], study: ['好学', '经验 +15%', { xp: .15 }] };
// 性格保留取舍，适用面窄的专长进中档，跨岗位或收益较高的专长进高档。
const TALENTS = [
  ['discipline','shy','bold','glut','lazy','pal','lone','hasty','calm'],
  ['spray','relief','relay','litShot','owl','keen','neat','nose'],
  ['thrifty','finish','quick','tough','hard','study']
];
const tiers = Object.fromEntries(TALENTS.flatMap((group,i) => group.map(t => [t,i])));
export const talentTier = id => tiers[id];
export const talentName = id => ['基础','进阶','高级'][tiers[id]] + '天赋';
const conflicts = [['spray','discipline'],['spray','thrifty'],['pal','lone'],['shy','bold'],['lazy','hard'],['hasty','calm']];
export function rollTalents(grade) {
  const first = grade === 3 ? 2 : grade ? 1 : 0;
  const second = grade < 2 ? 0 : rand() < (grade === 2 ? .35 : .25) ? 2 : 1;
  const a = pickOf(TALENTS[first]);
  const b = pickOf(TALENTS[second].filter(t => t !== a && !conflicts.some(pair => pair.includes(t) && pair.includes(a))));
  return [a,b];
}
// 某一档里挑一样，跟留着的那样不冲突
export const moreTalent = (tier, keep) => pickOf(TALENTS[tier].filter(t => t !== keep && !conflicts.some(pair => pair.includes(t) && pair.includes(keep))));
// 点点和奶油：头两只来的。样子是照他们自己画的，岗位、职业跟别的鼠鼠一样由她安排
export const CORE = { dd: { n: '点点', px: { 重机枪: .2 }, tr: ['bold', 'keen'] }, ny: { n: '奶油', px: { 火炮: .2 }, tr: ['glut', 'pal'] } };
export const K0 = { sniper: 0, rl: 0, rof: 0, acc: 0, spr: 0, rng: 0, dark: 0, mov: 0, elite: 0, air: 0, save: 0, on: 0, wide: 0, mob: 0, pile: 0, slow: 0, calm: 0, first: 0, tough: 0, hs: 0, nerve: 5, pen: 0, jam: 1, heat: 0, cool: 0, side: 0, ldk: 1, gap: 0 };
const FX = new WeakMap(), pickOf = L => L[(rand() * L.length) | 0], sum = (L, f) => L.reduce((a, b) => a + f(b), 0);
export const fullLevel = (r, job) => Object.hasOwn(r.px, job) ? Math.max(1, lvAt(r.px[job])) : 0;
// 一格一点。新手和开局两只老鼠能靠干粮达标，副职业不重复计入需求。
export const MOR_CAP = 12;
const TIRED = 30;
export const moraleNeed = r => r.me ? 0 : Math.max(2, r.lv || 0);
export const moraleGap = r => r.me ? 0 : (r.mor ?? moraleNeed(r)) - moraleNeed(r);
// 根据与个人需求的差距结算。指挥官不分餐，始终使用正常倍率。
export const MORALE = [
  { min: -MOR_CAP, name: '低落', speed: -.10, recovery: .45 },
  { min: -2, name: '不振', speed: -.05, recovery: .7 },
  { min: 0, name: '正常', speed: 0, recovery: 1 },
  { min: 1, name: '振奋', speed: .05, recovery: 1.12 },
  { min: 2, name: '高昂', speed: .10, recovery: 1.25 },
];
export const moraleOf = r => {
  const gap = moraleGap(r);
  return MORALE.findLast(q => gap >= q.min);
};
export const moraleScore = (r, meal) => {
  // 没吃饱不能靠一口好菜或营地设施拿到超额奖励。
  const cap = meal.full < .999 ? Math.floor(moraleNeed(r) * meal.full) : MOR_CAP;
  const value = meal.points + Object.values(meal.camp).reduce((v, n) => v + n, 0);
  return Math.max(0, clamp(value, 0, cap) - (meal.lost || 0) - (meal.injuries || 0));
};
export const Rats = {
  ...Visitors,
  get ratWant() { return this.ratWantOf(); },
  get guestLimit() { return this.guestLimitOf(); },
  get visitWait() { return this.visitWaitOf(); },
  ratOf(id) { return id === -1 ? this.me : this.rats.find(r => r.id === id) || null; },
  name1() { const u = new Set([...this.rats, ...this.guests, ...this.lostL.map(q => q.r)].map(r => r.n)), L = NAMES.filter(n => !u.has(n)); return L.length ? pickOf(L) : pickOf(NAMES) + ((rand() * 90 + 10) | 0); },
  // 来一只：job、h 以前干过什么、干了几个小时
  ratNew(job = '', h = 0, o = {}) {
    const grade = o.core || o.mil ? 0 : (o.grade ?? rollGrade());
    const r = { id: ++this.ruid, n: this.name1(), coat: (rand() * COATN) | 0, px: job ? { [job]: h } : {},
      sk: [], at: '休息', gun: 0, side: 0, en: 100, hp: 100, hurt: 0, kills: 0, day: this.night,
      ...o, grade, tr: o.tr ?? rollTalents(grade) };
    this.regrade(r); r.mor ??= moraleNeed(r); return r;
  },
  arrival(job, o = {}, rescued = false) {
    const grade = o.grade ?? rollGrade();
    const lv = recruitLevel(grade, rescued ? Math.max(rand(),rand()) : rand());
    const h = XPH[lv] + (XPH[lv + 1] - XPH[lv]) * rr(.05,.32);
    return this.ratNew(job, h, { ...o, grade });
  },
  coreNew(w) { const C = CORE[w]; return this.ratNew('', 0, { core: w, n: C.n, coat: COATN + (w === 'dd' ? 0 : 1), px: { ...C.px }, tr: [...C.tr] }); },
  ratStart() { this.guests = []; this.visitProgress = this.hiredN = 0; this.visitMiss = 0; this.rats = []; this.ruid = 0; this.lvUp = []; this.me = { me: 1, id: -1, n: '指挥官', px: { 指挥官: 0 }, sk: [], tr: [], at: '塔顶', gun: 0, side: 0, en: 100, hp: 100, hurt: 0, kills: 0, day: 1, coat: 0, tw: 1 }; this.regrade(this.me); },
  join(r, road = 0) { this.rats.push(r); if (this.auto.learn) this.autoPick(r); this.emit('hired', { id: r.id, road }); return r; },        // road：自己从村子那边跑来的，画面上看得到他过来
  // ---- 职业 ----
  // 重新算主职业、副职业和等级；升了级返回 true
  regrade(r) {
    const L = Object.entries(r.px).sort((a, b) => b[1] - a[1]);
    const m = r.me ? '指挥官' : r.main || L[0]?.[0] || '';
    const s = r.me ? '' : L.find(q => q[0] !== m && q[1] >= XPH[1])?.[0] || '';
    const prev = r.lv || 0;
    if (r.job && r.job !== m) {
      // 只启用主职业的技能。其他选择按职业保存，切回来仍是同一条技能路线。
      const book = r.learned ??= {};
      if (r.sk.length) book[r.job] = r.sk;
      r.sk = book[m] || [];
      delete book[m];
      FX.delete(r);
    }
    r.job = m; r.lv = m ? fullLevel(r, m) : 0;
    r.job2 = s; r.lv2 = s ? Math.min(6, lvAt(r.px[s])) : 0;
    if (!r.me && !r.meal && r.lv !== prev) r.mor = moraleNeed(r);
    return r.lv > prev;
  },
  // 空字符串恢复按经验自动选择。专精与岗位、武器独立。
  setSpecialty(r, job) {
    if (!r || r.me || r.out || r.rt || (job !== '' && (!Object.hasOwn(JOBS, job) || job === '指挥官'))) return false;
    r.main = job; if (job) this.milestones.spec = 1;
    this.regrade(r);
    r.mor = r.meal ? moraleScore(r, r.meal) : moraleNeed(r);
    if (this.auto.learn) this.autoPick(r, false);
    this.sync();
    return true;
  },
  lvOf(r, job) { return r.me ? WAR.has(job) ? r.lv : 0 : r.job === job ? r.lv : r.job2 === job ? r.lv2 : 0; },
  // 属性：[精准或手艺, 换弹或速度, 体力]
  att(r) { const j = (r.id + 40) * 7 % 5 - 2; return [50 + 4 * r.lv + j + (r.grade || 0), 46 + 4 * r.lv - j + (r.grade || 0), 58 + 3 * r.lv + j + (r.grade || 0) + this.topFx('医务室', 'hpall')]; },
  // 学过的技能和脾气合在一起
  fx(r) { let f = FX.get(r); if (f) return f; f = {}; const add = q => { for (const k in q) if (k !== 'act' && k !== 'cd') f[k] = (f[k] || 0) + q[k]; }; for (const n of r.sk) if (n && SKD[r.job + '.' + n]) add(SKD[r.job + '.' + n].k); for (const t of r.tr) if (TEMP[t]) add(TEMP[t][2]); FX.set(r, f); return f; },
  has(r, k) { return r ? this.fx(r)[k] || 0 : 0; },
  slots4(r) { return SLV.filter(l => r.lv >= l).length; }, canLearn(r) { return !r.rt && this.slots4(r) > r.sk.length; },
  // 旧存档里改过名的技能换成接替它的那样，存在别的职业名下的也换
  renameSk(r) { const f = (j, L) => { const M = OLDSK[j]; if (M && L) for (let i = 0; i < L.length; i++) if (Object.hasOwn(M, L[i])) L[i] = M[L[i]]; }; f(r.job, r.sk); for (const j in r.learned || {}) f(j, r.learned[j]); FX.delete(r); },
  learn(r, n, sync = true) { const k = r.sk.length; if (!this.canLearn(r) || !JOBS[r.job]?.T[k].some(q => q[0] === n)) return false; r.sk.push(n); FX.delete(r); if (sync) this.sync(); return true; },
  // 自动学：照脾气挑，选出来各不一样，但同一只每次都一样
  autoPick(r, sync = true) {
    const before = r.sk.length;
    while (this.canLearn(r)) {
      const choices = JOBS[r.job]?.T[r.sk.length];
      if (!choices?.length) break;
      // 指挥官的编号是 -1。负数取余仍可能为负。
      const key = r.id * 7 + r.sk.length * 3 + (r.tr[0] || '').length;
      const i = (key % choices.length + choices.length) % choices.length;
      if (!this.learn(r, choices[i][0], false)) break;
    }
    const n = r.sk.length - before;
    if (n && sync) this.sync();
    return n;
  },
  setAutoLearn(on, sync = true) {
    this.auto.learn = +!!on;
    if (!on) return 0;
    let n = this.autoPick(this.me, false);
    for (const r of this.rats) n += this.autoPick(r, false);
    if (n && sync) this.sync();
    return n;
  },
  // 重学：从第几档起重来，去训练场占两夜
  relearn(r, k) { if (r.hurt || r.out || r.rt || k >= r.sk.length) return false; r.sk.length = k; r.rt = 2; FX.delete(r); const was = r.sub ? '' : this.busyAt(r) || r.at, si = r.si; this.free(r); r.at = '训练场'; if (POSTS.includes(was)) { r.bk = was; r.si = si; } this.sync(); return true; },        // 练完回原岗位
  act(r) { for (const n of r.sk) { const q = SKD[r.job + '.' + n]; if (q?.k.act) return q; } return null; },
  // ---- 岗位 ----
  seatCap(k) { const w = Math.min(12, this.wall); if (CAPW[k]) return CAPW[k][w]; const L = q => this.bLv(q); switch (k) { case '装填手': return this.seatCap('机枪位') + this.seatCap('防空位') + this.seatCap('后排');        /* 解锁几个重武器位就有几个，城墙不另外限（12-27 她定的） */ case '林地': return L('saw') ? 3 * this.kin('saw').length + (L('saw') > 1 ? 1 : 0) + (L('saw') > 2 ? 2 : 0) : 0; case '工坊': return this.bSum('shop') * 2 + this.modCount('belt') * 2; case '工地': return 8; case '研究所': return this.bSum('lab') * 2 + (this.sciN ? Math.min(4, this.sciN) : 0); case '训练场': return L('board') ? this.kin('board').length * 2 + (this.bMax('shop') > 2 ? 2 : 0) : 0; case '菜地': return [0, 2, 3, 4, 6][L('farm')]; case '伙房': return L('farm') ? Math.max(this.beds > 24 ? 4 : 3, Math.min(8, 3 + (this.beds / 24 | 0))) : 0; case '医务室': return this.bSum('med') * 2; case '前哨': return this.bMax('depot') < 4 ? 0 : L('radio') < 2 ? 4 : 6; case '探索队': return this.sqMax * 9; case '炉前': case '拆船': case '检修': return 3 + (this.wall > 6) + (this.wall > 9); case '码头': return 3 + (this.wall > 5) + (this.wall > 8); case '机房': return 2 + (this.wall > 6); } return 999; },
  // 工地和拆车只借人。原岗位保留名额和顺序，计算产量时只算在岗者。
  busyAt(r) {
    const k = r.at === '工地' ? r.bk0
      : r.out && this.truckT > 0 && this.truckL.includes(r.id) ? r.bk1
      : this.musT > 0 && this.musL.some(q => q.r === r) ? r.at : '';
    return k && k !== '休息' && k !== '工地' ? k : '';
  },
  staff(k) { return this.seated(k, true); },
  seated(k, roster = false) {
    const L = this.rats.filter(r => !r.hurt && !r.rt && (roster ? (this.busyAt(r) || r.at) === k : r.at === k));
    // 首位伐木工、工作台等依赖工位顺序，不能为换人重排整个花名册。
    if (L.length > 1 && L.some(r => r.desk?.job === k)) {
      const pos = r => r.desk?.job === k ? r.desk.index : Infinity;
      L.sort((a, b) => pos(a) - pos(b));
    }
    return L;
  },
  onWall(r) { return SEAT[r.at]?.[0] === '墙上' && !r.hurt && !r.out; },
  // 一只顶几只：等级、手快手慢、困不困、士气
  unit(r, k) { const f = this.fx(r); return (1 + .18 * this.lvOf(r, SEAT[k][1])) * (1 + (f.spd || 0)) * (this.tired(r) ? .85 : 1) * (1 + moraleOf(r).speed) * (r.sci && k === '研究所' ? 2.2 : 1); },
  units(k) { return sum(this.seated(k), r => this.unit(r, k)); }, topFx(k, q) { let m = 0; for (const r of this.seated(k)) m = Math.max(m, this.has(r, q)); return m; }, sumFx(k, q) { return sum(this.seated(k), r => this.has(r, q)); },
  // 指定头像始终替换本人。没有指定时，满员的岗位才需要自动挑人。
  // site 是哪一座（同一种盖了好几座的时候），不写就自己找空位
  post(r, k, other, site = '') {
    if (!r || !SEAT[k] || !this.rats.includes(r) || r.me || r.hurt || r.out || r.rt) return false;
    if (r.at === k) return !!site && this.moveSite(r, k, other, site);
    const L = this.staff(k).filter(q => q !== r), cap = this.seatCap(k);
    if (!cap) return false;
    if (site && other == null && this.siteStaff(k, site).length >= this.siteCap(site)) return false;
    if (other != null) {
      if (!L.includes(other) || this.busyAt(other) || other.out || k === '休息') return false;
    } else if (L.length >= cap) {
      const sp = SEAT[k][1];
      other = L.filter(q => !this.busyAt(q) && !q.out).sort((a, b) => this.lvOf(a, sp) - this.lvOf(b, sp))[0];
      if (!other) return false;
    }
    const home = this.busyAt(r) || (r.at === '工地' ? '休息' : r.at);
    if (r.at === '工地') {
      for (const u of this.ups) u.cr = u.cr.filter(id => id !== r.id);
      r.bk0 = '';
    }
    if (SEAT[k][0] === '后勤' && k !== '休息') {
      if (other) L[L.indexOf(other)] = r;
      else L.push(r);
      L.forEach((q, index) => { q.desk = { job: k, index }; });
    } else r.desk = undefined;
    const seat = other ? site || (k === '工坊' ? this.siteAt(other, k) : other.ws || '') : site;
    // 这一排算上养伤的就站不下了：上来的是替他站岗，等他好了换回去。换下来的那只本来就在替，接着替
    if (r.sub) this.unsub(r);
    const own = other ? this.ratOf(other.sub) : this.claim(k, r);
    if (other) r.si = other.si;
    r.bk = '';
    if (own) this.standFor(own, r, home);
    else { if (other) this.free(other); r.sb = ''; r.g0 = 0; r.at = k; }
    r.ws = seat;
    this.stow(r, k);
    this.sync();
    return true;
  },
  // 还是这个岗位，换到另一座去；那边点了谁就跟谁对调
  moveSite(r, k, other, site) {
    const from = this.siteAt(r, k), L = this.siteStaff(k, site); if (!from || from === site) return false;
    if (other != null) { if (!L.includes(other) || this.busyAt(other)) return false; other.ws = from; } else if (L.length >= this.siteCap(site)) return false;
    r.ws = site; this.sync(); return true;
  },
  // 同一排里换个工位；那儿有人就两个对调。seat：在落位之前要做的
  canReseat(r, i) { const s = this.slots[i], k = r.at; if (!s || r.out || r.hurt || this.busyAt(r) || !['前排', '机枪位', '防空位', '后排', '装填手'].includes(k)) return false; return !(k === '前排' && this.wall >= 4 && clsOf(this.gid(r)) === 'snip'); },
  standR(s) { return s.du && !s.tmp ? null : s.r; },        // 这个位置上真站着谁。一只管两门炮的，第二门那儿没有鼠，算空位
  reseat(r, i, before) {
    const k = r.at, at = r => this.slots.findIndex(s => k === '装填手' ? s.lds[0] === r : this.standR(s) === r), from = at(r), o = k === '装填手' ? this.slots[i]?.lds[0] : this.slots[i] && this.standR(this.slots[i]);
    if (!this.canReseat(r, i) || from < 0 || from === i || o && !o.mil && (o.at !== k || this.busyAt(o))) return false;
    before?.(); r.si = i; if (o && !o.mil) o.si = from; this.sync(); return true;
  },
  free(r) { if (r.sub) this.unsub(r); r.g0 = 0; r.desk = undefined; r.ws = ''; r.bk = r.sb = ''; r.sub = 0; r.si = undefined; r.at = '休息'; this.stow(r, '休息'); },
  tired(r) { return !r.me && this.tiredOn && r.en < TIRED; }, get tiredOn() { return !!REST; },
  // ---- 把鼠鼠排到墙上的位置 ----
  sync() {
    this.subTidy(); for (const r of this.rats) if (!r.hurt && !r.out) this.dropHeavy(r);
    const S = this.slots, was = S.map(s => [this.standR(s), s.lds[0], s.lds[1]]), use = new Set(); for (const s of S) { s.r = null; s.du = s.tmp = s.hlp = 0; s.lds[0] = s.lds[1] = null; }
    for (const k of ['机枪位', '防空位', '后排', '前排', ...(ORD.炮塔位 ? ['炮塔位'] : [])]) { const cap = this.seatCap(k), L = this.seated(k).filter(r => !r.out).slice(0, cap), O = ORD[k].slice(0, cap), put = (r, i) => { r.si = i; use.add(i); S[i].r = r; };
      if (k === '前排' && this.wall >= 4) for (const r of L) if (clsOf(this.gid(r)) === 'snip') { const i = ORD.塔.find(i => !use.has(i)); if (i !== undefined) put(r, i); }
      const N = L.filter(r => S[r.si]?.r !== r || !use.has(r.si)); for (const r of N) if (O.includes(r.si) && !use.has(r.si)) put(r, r.si); for (const r of N) if (!(S[r.si]?.r === r)) { const i = O.find(i => !use.has(i)); if (i !== undefined) put(r, i); } if (k === '前排') for (const r of L) if (S[r.si]?.r !== r) { const i = ORD.塔.find(i => !use.has(i)); if (i !== undefined) put(r, i); } }        // 河湾的前排能站 12 只，平地上只有 10 个位置，狙击手没占的哨塔给别的枪用
    if (this.bLv('shop')) this.siteMap('工坊'); this.twoGuns(S); this.manGun(S); this.musMan(S);
    for (const s of S) { const du = s.du && this.itm(s.du), id = du ? du.g : s.r ? this.gid(s.r) : null, G = id && GUN[id], am0 = du || !G?.ammo[s.r?.am] ? 0 : s.r.am; const now = s.main ? s.main.g : s.g; if (now !== id || s.main && was[s.i][0] !== s.r) { if (id) this.arm(s, id, am0); else { s.main = null; s.g = s.G = s.type = null; s.hot = 0; s.lt = 0; s.z = s.zt = s.z0; this.idle(s); } } else if (id && !s.main && !s.sp1 && s.am !== am0) { s.am = am0; s.mag = 0; } if (!s.main) s.it = du || (s.r ? this.itm(s.r.gun) : null); else s.main.it = s.r ? this.itm(s.r.gun) : null; s.who = s.r?.core === 'dd' && G?.line === 'hmg' ? 'dd' : s.r?.core === 'ny' && G?.line === 'mortar' ? 'ny' : null; }
    // 装填手：先守着一只都没有的，接力的能照看两门
    const H = LOAD_ORDER.map(i => S[i]).filter(s => s.r && (s.main?.G || s.G)?.ld && !s.du);
    const L = this.seated('装填手').slice(0, this.seatCap('装填手')).filter(r => r.id !== this.tmp?.r);
    // 分装弹的两道工序各占一个人。先还原手动指定的炮组，再分派余下的人。
    const room = s => !s.lds[0] || s.row==='tank' && s.G?.ld===2 && !s.lds[1];
    const seat = (s,r) => { s.lds[s.lds[0] ? 1 : 0] = r; r.si = s.i; };
    for (const r of L) { const s = H.find(s => s.i === r.si && room(s)); if (s) seat(s,r); }
    for (const r of L) if (!H.some(s => s.lds.includes(r))) {
      const s = H.find(s => !s.lds[0]) || H.find(room);
      if (s) seat(s,r); else r.si = undefined;
    }
    // 同一炮位有两个落脚点，换手时保留刚拖到的那一侧。
    for(const i of ORD.炮塔位 || []){
      const L=S[i].lds;
      if(!L[1]){if(L[0])delete L[0].ldj;continue;}
      if(L[0].ldj===1 || L[1].ldj===0)[L[0],L[1]]=[L[1],L[0]];
      L[0].ldj=0;L[1].ldj=1;
    }
    for (const s of S) s.ldr = s.lds[0]; for (const r of L) if (this.has(r, 'two')) { const s = H.find(s => !s.ldr); if (s) s.ldr = r; }
    if (ORD.炮塔位) for (const i of ORD.前排) if (S[i].inset) S[i].x=S[i].inset;
    for (const i of ORD.炮塔位 || []) {
      const s = S[i];
      if (!s.g) s.x = -51;
      if (s.lds[1] !== was[i][2]) this.emit(s.lds[1] ? 'manld' : 'unmanld', {i,j:1});
    }
    // 夜里换上来的要从梯子爬上来、走到位才打得了；“调度”换岗立即生效。mv 是装填手直接挪过去顶上（坚守、上阵）
    const mv = this.mvTo; S.forEach((s, i) => { const r = this.standR(s); if (r !== was[i][0]) { s.dn = 0; s.lastT = 0; const go = mv && mv.i === i; if (r && this.phase === 'night' && !this.intro) s.arr = go ? 1.2 : (this.meK?.swift ? .3 : 3) + (s.mil ? s.d0 : 0); this.emit(go ? 'shift' : r ? 'man' : 'unman', go ? mv : { i, sw: this.meK?.swift ? 1 : 0, d: s.mil ? s.d0 : 0 }); } if (s.lds[0] !== was[i][1] && !(mv && mv.f === i)) this.emit(s.lds[0] ? 'manld' : 'unmanld', { i, j: 0 }); }); this.mvTo = null; this.tune();
  },
  // 一鼠双炮：旁边空着的防空位（只算城墙已经开了的）、库里闲着的小口径炮，一起管。没有空位或者没有闲炮，就去旁边那门没装填手的炮帮忙供弹
  twoGuns(S) {
    const small = id => clsOf(id) === 'aa' && !BIGAA.has(id), O = ORD.防空位.slice(0, this.seatCap('防空位')).map(i => S[i]), got = new Set(); for (const s of O) { if (!s.r || s.du || !this.has(s.r, 'twoG') || !small(this.gid(s.r))) continue; const by = (a, b) => Math.abs(a.z - s.z) - Math.abs(b.z - s.z), e = O.filter(q => !q.r).sort(by)[0], it = e && this.freeIt(q => small(q.g) && !got.has(q.u)).sort((a, b) => this.worthIt(s.r, b) - this.worthIt(s.r, a))[0]; if (it) { got.add(it.u); e.r = s.r; e.du = it.u; } else { const n = O.filter(q => q !== s && q.r && !q.du && !q.hlp).sort(by)[0]; if (n) n.hlp = 1; } }
  },
  // 上阵：装填手去打一挺闲着的机枪，时间到了回来
  manGun(S) { const M = this.tmp; if (!M) return; const r = this.ratOf(M.r), e = S[M.i]; if (this.phase === 'night' && r && r.at === '装填手' && !r.hurt && !e.r && this.itm(M.u)?.hp > 0 && !this.holder(M.u)) { e.r = r; e.du = M.u; e.tmp = 1; } else this.tmp = null; },
  // ---- 每只现在的加成：上岗、升级、换枪的时候重算 ----
  kOf(r, id, u = r.gun) {
    const k = { ...K0 }, f = this.fx(r), [a, b] = this.att(r), l = this.lvOf(r, jobOf(id)), gap = Math.max(0, needLv(id) - l), it = this.itm(u); k.fx = f; k.gap = gap; k.tower = !!r.me || this.slots[r.si]?.row === 'tower'; k.sniper = clsOf(id) === 'snip' ? clamp(l / 10) : 0; k.acc = (a - 58) * .009 + (f.acc || 0) - .07 * gap + (it ? QACC[it.q] + (it.sp === 'barrel' ? .06 : 0) + (it.sp === 'scope' || it.sc ? .08 : 0) - Math.max(0, 50 - it.hp) * .002 : 0) + .02 * Math.min(l, 6); k.rl = (b - 54) * .009 + (f.rl || 0) - .07 * gap + moraleOf(r).speed + this.dishK(r, 'rl'); k.rof = (f.rof || 0) + moraleOf(r).speed; k.acc += this.dishK(r, 'acc'); if (it?.sp === 'light') k.rl += .1; for (const q of ['spr', 'rng', 'air', 'on', 'wide', 'mob', 'pile', 'slow', 'calm', 'tough', 'hs', 'pen', 'side']) if (f[q]) k[q] += f[q]; if (f.high && k.tower) k.rof += f.high; k.spr += (a - 58) * .006 - .05 * gap; if (f.hp) k.tough += f.hp * .7; if (f.leg) k.leg = f.leg;
    if (r.job === '火炮' && clsOf(id) === 'mort') k.save = f.save || 0;
    k.jam = 1 - Math.min(.8, f.jam || 0); k.heat = f.heat || 0; k.cool = f.cool || 0; if (this.tired(r)) { k.rl -= .15; k.rof -= .15; k.acc -= .06; } if (f.any && !heavy(id) && jobOf(id) !== '步兵') { k.acc += f.any; k.rl += f.any; } return k;
  },
  sideStats(s) {
    const k = this.kOf(s.r, s.g, s.it?.u || 0);
    if (k.fx.side) k.acc = Math.min(.85, k.acc + .3);
    return k;
  },
  tune() {
    const sc = this.slots.some(s => s.r && this.has(s.r, 'fo') === 0 && s.r.job === '侦察'), chili = this.dishFx('chili'), meFx = this.fx(this.me); this.my.K = this.kOf(this.me, this.my.g);
    for (const s of this.slots) { const r = s.r; if (!r) { s.K = { ...K0 }; continue; } const gm = s.main ? s.main.g : s.g, k = this.kOf(r, gm, s.du || r.gun), f = k.fx, q = s.ldr; if (s.main) { s.main.K = k; s.K = this.sideStats(s); } else s.K = k; if (chili) k.rl += .15; if (GUN[gm].ld) { k.ldk = q || f.solo || s.du || s.hlp ? 1 : .5; if (q) { const u = this.fx(q); k.rl += .035 * this.lvOf(q, '装填') + (u.ldrl || 0) + moraleOf(q).speed + (this.tired(q) ? -.1 : 0); k.cool += u.ldcool || 0; k.save += u.ldsave || 0; k.jam *= 1 - (u.jam || 0); k.lf = u; if (u.water) k.cool += 1; if (u.dbl) k.dbl = 1; } }
      if (f.wx) k.wx = 1; const mate = f.fo && sc; if (mate) k.spr += f.fo; if (f.pair && this.slots.some(o => o.r && o !== s && o.r.job === '侦察')) k.acc += f.pair; const N = this.slots.some(o => o.r && o !== s && o.row === s.row && Math.abs(o.z - s.z) < .2); if (N) k.acc += f.pal || 0; else k.acc += f.lone || 0; }
    for (const s of this.slots) for (const k of s.main ? [s.K, s.main.K] : [s.K]) { k.acc = clamp(k.acc, -.55, .85); k.spr = clamp(k.spr, -.5, .8); k.rl = clamp(k.rl, -.45, 2); k.tough = clamp(k.tough, 0, .8); k.save = Math.min(.6, k.save); }
    this.meK = meFx; const any = q => this.slots.some(s => s.r && this.has(s.r, q)); this.smokeK = any('smoke'); this.unclimbK = any('unclimb'); this.crashK = any('crash'); this.warnK = any('warn'); this.weakK = this.topFx('研究所', 'weak'); this.trainK = this.topFx('医务室', 'train'); this.tourK = this.topFx('医务室', 'tour'); this.soupK = this.dishFx('soup'); this.stakeK = this.topFx('林地', 'stake'); this.dlvK = this.dishFx('deliver'); this.wireK = this.topFx('林地', 'wire');
  },
  // 齐射：中排同时在打的够三门才有，停火就没了
  salvoStep() {
    const on = this.slots.filter(s => s.r && s.row === 'mid' && s.on && !(s.rl > 0)).length > 2;
    for (const s of this.slots) { const k = s.K; if (!k || !!k.salv === (on && !!k.fx?.salvo)) continue; k.salv = on; k.acc += on ? .2 : -.2; }
  },
  rlK(s) { const k = s.K; return Math.max(.2, (1 + k.rl) * k.ldk * (this.plans.automated && heavy(s.g) ? 1.12 : 1) * (this.rapid > 0 && (s.row === 'mid' || s.row === 'back') || this.volB > 0 && s.row === 'back' || s.nrT > this.t && s.G?.mag < 2 ? 2 : 1)); },
  rofK(s) { const k = s.K; return Math.max(.3, 1 + k.rof + (this.vol > 0 ? .5 : 0) + (this.cheerT > 0 ? this.meK?.cheer || 0 : 0) + (s.act === 'guer' ? .3 : 0)); },
  accK(s, i) { const k = s.K, f = k.fx || K0; let a = k.acc + (this.accT > 0 ? .1 : 0); if (i >= 0) {
      if (f.far && this.x[i] > this.spawnX / 3) a += f.far;
      if (f.finish && this.hp[i] < .45 * this.mhp[i]) a += .12;
      if (f.relay && this.x[i] < this.wallH * 1.75) a += .10;
      if (f.litShot && (this.lumT > 0 || this.flash || this.lit(i))) a += .15;
      if (s.G?.cl === 'snip' && !k.wx && this.wk.see < 1) a -= (1 - this.wk.see) * .6;
    } if (f.cross && this.crossed(s, i)) a += f.cross; if (this.focT > 0 && s.row === 'front') a += .3; if (this.inSect(s)) a += .1; if (this.markT > 0 && Math.abs(this.x[i] - this.markX) < 70) a += .15; return Math.min(.93, a); },
  // 重点防守：塔顶瞄着的那一段墙头
  inSect(s) { return !!this.meK?.sect && this.sectZ !== undefined && Math.abs(s.z - this.sectZ) < .3; },
  // 交叉火力：挑旁边步兵正打着的那只打；打的是同一只、或者紧挨着的，就更准
  nextTo(s) { const L = this.slots.filter(o => o !== (s.origin || s) && o.on && o.r && o.row === 'front' && o.ti >= 0 && o.ti < this.n && !this.st[o.ti] && !heavy(o.g)); let b = null, d = .6; for (const o of L) if (Math.abs(o.z - s.z) < d) { d = Math.abs(o.z - s.z); b = o; } return b; },
  mateT(s, see) { const o = this.nextTo(s), t = o ? o.ti : -1; if (t < 0) return -1; if (this.type[t] > 3) return this.sees(t, see) && !(this.off(s, this.sx(t), this.sy(t)) > 0) ? t : -1; const near = i => i >= 0 && i < this.n && i !== t && !this.st[i] && Math.abs(this.x[i] - this.x[t]) < 56 && Math.abs(this.z[i] - this.z[t]) < .2 && this.sees(i, see) && !(this.off(s, this.sx(i), this.sy(i)) > 0); for (let k = 0; k < 60; k++) { const i = k < 24 ? t + (k & 1 ? -1 : 1) * (1 + (k >> 1)) : (rand() * this.n) | 0; if (near(i)) return i; } return -1; },
  crossed(s, i) { const j = this.nextTo(s)?.ti ?? -1; return j >= 0 && Math.abs(this.x[j] - this.x[i]) < 60 && Math.abs(this.z[j] - this.z[i]) < .22; },
  precOf(s, i = -1) { return clamp(.5 + .53 * (i < 0 ? s.K.acc : this.accK(s, i)), .15, .98); },
  // 爆头率 = 精准 × 这种枪的系数，封顶不动
  hsOf(s, i = -1) { const l = clsOf(s.g), q = HSK[l]; if (!q) return 0; const near = (l === 'smg' || l === 'shot') && i >= 0 && (this.x[i] < 260 || this.y[i] > this.wallH * .6); return Math.min(near ? .5 : l === 'snip' ? .5 : .25, this.precOf(s, i) * (l === 'snip' ? .31 + .31 * s.K.sniper : q) * (near ? 2.4 : 1) * (s.hk ?? 1) + s.K.hs + (i >= 0 && this.type[i] > 3 ? (s.K.fx?.hsE || 0) + (this.tagT > 0 ? .1 : 0) + (this.weakK || 0) : 0)); },
  // ---- 挨打 ----
  hpOf(r) { return r.hp ?? 100; },
  wound(s, d, pin, c = '') { if (!s.r || this.god) return; if (s.act === 'stand') return; s.pin = Math.max(s.pin, pin); const q = s.lds[0] && rand() < .3, r = q ? s.lds[0] : s.r, f = this.fx(r); d *= (1 - (q ? f.tough || 0 : s.K.tough)) * (70 / this.att(r)[2]) * (this.inSect(s) ? 1 - this.meK.sect : 1) * (1 - (this.soupK || 0)) * (this.trainK && this.hpOf(r) < 35 ? 1 - this.trainK : 1); r.hp = Math.max(0, this.hpOf(r) - d); s.hitT = this.t; if (c) r.hc = c; if (r.hp > 0) return; if (f.last && !q && !s.lastT) { s.lastT = f.last; r.hp = 1; return; } if (s.lastT > 0) { r.hp = 1; return; }
    if (this.seated('医务室').some(n => this.has(n, 'back')) && rand() < .5) { r.hp = 35; s.pin = Math.max(s.pin, 12); return; } const h = !q && !s.du && s.lds[0] && !s.lds[0].sub && this.has(s.lds[0], 'take') ? s.lds[0] : null; this.injure(r, r.hc); if (!r.hurt) { this.emit('aided', { i: s.i, j: q ? 0 : -1, n: r.n }); return; } if (r.hurt && this.meK?.cheer) this.cheerT = 12; const tk = h && r.hurt ? 1 : 0; if (tk) { this.standFor(r, h); h.si = s.i; this.mvTo = { i: s.i, f: s.i, w: 1 }; } else if (r.hurt) this.standIn(r); this.emit(q ? 'hurtld' : 'hurt', { i: s.i, j: 0, id: r.id, tk }); this.sync(); },
  // 调度：夜里有守军撤下，休息着的鼠鼠立即顶他的岗，枪也接过来
  standIn(r) {
    const k = r.at, n = this.meK?.swift; if (!n || this.phase !== 'night' || (this.swN || 0) >= n || SEAT[k]?.[0] !== '墙上') return;
    const j = SEAT[k][1], q = this.rats.filter(q => q !== r && q.at === '休息' && !q.hurt && !q.out && !q.rt && !q.bk && !this.slots.some(s => s.r === q)).sort((a, b) => this.lvOf(b, j) - this.lvOf(a, j) || b.hp - a.hp)[0];
    if (!q) return; this.swN = (this.swN || 0) + 1; this.standFor(r, q); q.si = r.si;
  },
  // 重伤要歇得久；救护当场救一把
  injure(r, c = '') {
    const sv = rand() < .3 * (1 - this.topFx('医务室', 'sev'));
    if (sv && this.topFx('医务室', 'save1') && this.saved !== this.night) { this.saved = this.night; r.hp = 50; return; }
    this.woundMark(r);
    r.sev = sv ? 1 : 0; r.hurt = sv ? 3 + (rand() < .5) : 1 + (rand() < .35); this.downs?.push(r.id);
    r.sour = c === 'acid' ? 1 : 0;
    r.heal = 0; r.hp = 45; r.bk = r.at; r.hurt0 = r.hurt;
  },
  scare() { for (const s of this.slots) if (s.r && !s.K.calm && !(this.rally > 0) && rand() < clamp(.49 - .035 * s.r.lv - moraleOf(s.r).speed, .04, .6)) s.pin = Math.max(s.pin, rr(1.5, 3)); },
  sick() { return this.rats.filter(r => r.hurt > 0).sort((a, b) => (b.pri || 0) - (a.pri || 0) || (b.sev || 0) - (a.sev || 0) || a.id - b.id); },
  // 一夜好几分：没床位一夜顶一夜；有床位的看医务室几级、几个护士、本事多大
  quarters(r, patients) {
    let i = (patients || this.rats).indexOf(r);
    if (i < 0) return '';
    for (const k of this.kin(patients ? 'med' : 'beds')) {
      i -= patients ? [0, 2, 4, 8, 16][this.bLv(k)] + 3 * this.modOn('cot', k)
        : BEDN[this.bLv(k)] + 3 * this.modOn('bunk', k);
      if (i < 0) return k;
    }
    return '';
  },
  healV(r, L = this.sick()) { const rest = this.modOn('sickroom',this.quarters(r)) ? 1.2 : 1, site = this.quarters(r, L), lv = this.bLv(site), i = L.indexOf(r); if (!lv || i < 0 || i >= this.medN) return rest; const n = this.seated('医务室').length, per = this.topFx('医务室', 'beds') || 3; return rest * (this.careNear(site,r) ? 1.2 : 1) * (this.modOn('ward', site) ? 1.25 : !r.sev && this.modOn('aid', site) ? 1.45 : 1) * (r.sev && this.modOn('surgery', site) ? 1.4 : 1) * (1 + [0, .25, .5, 1, 1.4][lv] + (n ? Math.min(1, n * per / Math.max(1, Math.min(L.length, 16))) * this.units('医务室') / n * .35 : 0)) * (1 + this.sumFx('医务室', 'heal') + (r.sev ? 0 : this.sumFx('医务室', 'light')) + (r.sour ? this.topFx('医务室', 'acid') : 0) + this.dishFx('heal') * .5 + this.topFx('菜地', 'ward') + (this.dishK(r, 'heal') || 0) + (this.has(r, 'heal'))) * (r.sev && this.topFx('医务室', 'sur') ? 2 : 1); },
  restN(r) { return Math.max(1, Math.ceil((r.hurt - (r.heal || 0)) / this.healV(r) - 1e-6)); },
  // 天黑：记下每个位置打了多少，预装、冷枪、备滚木
  ratNight() { this.saved = 0; this.swN = 0; this.cheerT = 0; this.stockLogs(); for (const s of this.slots) { s.k0 = s.kills; const f = s.K?.fx || {}; s.cold = f.cold || 0; s.n3 = s.n3T = s.nrT = 0; if (s.r) s.r.ac = 0; } for (const r of this.rats) { r.ac = 0; if (!r.hurt) r.hc = ''; } this.me.ac = 0; this.gearDay(); },
  // 尸潮来的那一下：绊雷、燃烧瓶、巨木
  ratHorde() {
    let d = 0; for (const s of this.slots) {
      const f = s.r ? this.fx(s.r) : {};
      if (f.trip) for (let i = 0; i < f.trip; i++) this.shells.push({ who:s.r, T: .1, t: -(6 + i * 2.5),
        x0: 300 + i * 90, y0: 0, z0: .5, x1: 300 + i * 90, z1: rr(.15, .85),
        fx: { W: .5, N: 600 }, c: 'gren', s: s.i, k: .5, arc: 0 });
      if (f.molo) for (let i = 0; i < f.molo; i++) this.shells.push({ who:s.r, T: .9, t: -(8 + i * 3),
        x0: s.x, y0: this.wallH + 30, z0: s.z, x1: rr(60, 190), z1: rr(.1, .9),
        fx: { W: .05, N: 0, fire: [44, 9] }, c: 'gren', s: s.i, k: 1 });
    } if (this.topFx('林地', 'giant')) this.rollLog(1, this.deviceLane(), true);
  },
  // 供给正常时，连续守墙也能在白天补回一夜的消耗。缺餐和士气分别影响恢复。
  enDusk() { this.enTo(0, 1); this.enF = 0; this.enN = 1; },
  daySupply() {
    // 上餐决定个人恢复，下一餐库存不足再少量减速。生食两份抵一餐。
    const need = this.eatN();
    return need > 0 ? .8 + .2 * clamp((this.amountOf('food') + (this.larSum - (this.larder.spice || 0)) / 2) / need) : 1;
  },
  dayRecovery(r, camp = this.restBonus() * this.daySupply()) {
    const meal = r.meal, fed = meal?.full ?? 1, raw = meal?.rawShare || 0;
    const base = r.at === '休息' || r.hurt ? 44 : this.onWall(r) ? 32 : 26;
    return base * (REST && this.nearBeds('fire') ? 1.15 : 1) * (.2 + .8 * fed) * (1 - .2 * raw) * moraleOf(r).recovery * camp
      * (1 + this.dishK(r, 'en')) * (1 + this.has(r, 'rest'));
  },
  restBonus() { return this.bMax('beds') >= 3 ? 1.5 : 1; },
  enTo(night, to, protection = 0) {
    const k = to - (this.enF || 0); if (k <= 0) return; this.enF = to;
    if (!this.tiredOn) return;
    const camp = this.restBonus() * (night ? 1 : this.daySupply());
    const cold = seasonOf(this.night) === WIN ? 3 : 0;
    const table = this.kin('table');
    let ch = false;
    for (const [i, r] of this.rats.entries()) {
      if (r.out) continue;
      const tired = this.tired(r), f = this.fx(r), bed = this.quarters(r), seat = table.length ? table[i % table.length] : null;
      let d;
      if (!night) d = this.dayRecovery(r, camp) * (this.modOn('quiet', bed) ? 1.12 : 1) * (this.modOn('boxed', seat) ? 1.08 : 1);
      else if (r.at === '休息' || r.hurt) d = 14 * (1 + .35 * this.modOn('restroom',bed)) * (1 + .35 * this.modOn('tea', seat)) * camp * (1 + (f.rest || 0));
      else if (this.onWall(r)) d = -(this.modOn('watch', bed) ? .85 : 1) * (22 - (this.att(r)[2] - 64) / 7 + cold) * (1 - (f.owl || 0));
      else d = -12 * (this.modOn('lamp', bed) ? .75 : 1);
      // 开荒期离线吃饱才能少消耗。原本就疲劳的鼠仍靠白天恢复。
      const floor = night && protection && r.meal?.full >= .999 ? Math.min(r.en, TIRED * protection) : 0;
      r.en = clamp(r.en + d * k, floor, 100);
      if (tired !== this.tired(r)) ch = true;
    }
    if (ch) this.tune();
  },
  // ---- 天亮 ----
  ratDay(won, protection = 0) {
    for (const r of this.rats) this.jabOff(r);
    if (!this.enN) this.enDusk(); this.enTo(1, 1, protection); this.enF = this.enN = 0;
    if (!won) this.holdBack();
    // 同一晚按同一份病床名单结算，不能让先康复的伤员把当晚的病床再算给下一只。
    const med = this.res.med, patients = this.sick();
    for (const r of patients) { const v = this.healV(r, patients); if (r.sev && med > 0 && this.bLv('med') && this.res.med >= 1) { this.res.med -= rand() < this.topFx('医务室', 'med') ? 0 : 1; r.heal = (r.heal || 0) + .5; } r.heal = (r.heal || 0) + v; if (r.heal >= r.hurt - 1e-6) this.well(r); }
    const recovery = !REST && this.nearBeds('fire') ? 1.15 : 1;
    for (const r of this.rats) {
      const w = this.onWall(r);
      if (!r.hurt) r.hp = Math.min(100, r.hp + recovery * (45 + 60 * this.dishK(r, 'hp')) * (1 + this.dishFx('heal')));
      if (r.rt && !--r.rt) { r.rt = 0; r.at = '休息'; if (r.bk) this.returnPost(r); }
      if (w && won) r.nights = (r.nights || 0) + 1;
    }
    if (won && !this.intro && !this.openingDawn) this.me.nights = (this.me.nights || 0) + 1;
    this.storyDay();
    for (const s of this.slots) s.k0 = s.kills; this.shiftDay(); this.morDay(won); if (this.auto.learn) this.setAutoLearn(true, false); this.sync();
  },
  well(r) {
    if (r.sev && r.hurt) this.engrave(r, 'hurt');
    r.hurt = 0; r.sev = 0; r.heal = 0; r.hc = ''; r.sour = 0; r.pri = 0; r.hp = Math.max(r.hp, 70);
    const xb = this.topFx('医务室', 'xpb'); if (xb) this.gain(r, r.job, xb * (XPH[r.lv + 1] - XPH[r.lv] || 0));
    this.returnPost(r);
  },
  // ---- 养伤和顶岗 ----
  // 岗位一直算伤员的：bk 记岗位，si 记位置。顶岗的 sub 记替谁，sb 记自己原来在哪。两边原来的枪都记在 g0，换回来各拿各的。
  // 一个伤员同时只有一只在替；替的那只也受伤了，第三只接着替原来那个，不是替他
  standOf(o) { return this.rats.find(q => q.sub === o.id); },
  // 替岗只在那只真在养伤的时候算数，别的标记一律清掉，谁站着就是谁的岗。
  // 旧版会留下替一只好好的鼠的标记，手动再派一次又接着传，那只哪天受伤养好，站着的就被当成替岗的赶去休息（2027-01-02 她报的：没受伤、自动补位也关着，机枪位、防空位的自己下来休息了）
  subTidy() {
    const got = new Set();
    for (const r of this.rats) {
      const o = r.sub && this.ratOf(r.sub);
      if (r.sub && (!o || o === r || !(o.hurt > 0) || o.sub || got.has(r.sub))) { r.sub = 0; r.sb = ''; r.g0 = 0; }
      if (r.sub) got.add(r.sub);
    }
    for (const r of this.rats) {
      if (!r.hurt && !r.sub) r.g0 = 0;
      if (r.hurt > 0 && !r.sub && !r.out && r.bk !== r.at && POSTS.includes(r.at)) r.bk = r.at;
    }
  },
  // r 下来了，q 上去替。r 自己就是在替别人的，q 接着替那个人，r 回自己原来的地方
  standFor(r, q, home = q.at) {
    const o = this.ratOf(r.sub) || r, p = this.standOf(o), k = (p || o).at;
    if (p) this.subOff(p);        // 枪先还给原来那个人，再交给新上来的，别把 p 自己的枪也交出去
    q.g0 = [q.gun || 0, q.side || 0]; o.g0 = [o.gun || 0, o.side || 0]; this.swapGun(o, q);
    q.sub = o.id; q.sb = home; q.at = k; q.si ??= o.si;
  },
  // 不替了，原来那个人的枪还给他，自己的拿回来
  unsub(q) {
    const o = this.ratOf(q.sub), u = o?.g0?.[0]; q.sub = 0; q.sb = '';
    if (o && !this.standOf(o)) { if (!o.g0) this.swapGun(q, o); else { if (u && q.gun === u) q.gun = 0; if (u && q.side === u) q.side = 0; this.regain(o); } }
    this.regain(q);
  },
  regain(r) {
    const w = r.g0; r.g0 = 0; if (!w) return;
    const L = [...new Set([...w, r.gun, r.side])].filter(u => this.itm(u)?.hp > 0 && [null, r].includes(this.holder(u))), big = u => heavy(this.itm(u).g);
    r.gun = L.find(u => !big(u) || this.seatFits(r.at, this.itm(u).g)) || 0; r.side = (r.gun && big(r.gun)) ? L.find(u => u !== r.gun && !big(u)) || 0 : L.find(u => u !== r.gun && u === w[1] && !big(u)) || 0; r.am = this.bestAm(r);
  },
  subOff(q) {
    const k = q.sb, to = k && this.staff(k).filter(p => p !== q).length < this.seatCap(k) ? k : '休息';
    if (q.at === '工地') q.bk0 = to; else if (q.out && this.truckL?.includes(q.id)) q.bk1 = to; else q.at = to;
    if (q.hurt) q.bk = to; this.unsub(q);
  },
  // 养好了。别把他自己也数进“满没满”里（2027-01-02 她报的：编制正好满的一排，养好的总被打发去休息）
  returnPost(r) {
    const k = r.bk, room = k => this.staff(k).filter(q => q !== r).length < this.seatCap(k); r.bk = '';
    if (r.sub) { if (!(this.ratOf(r.sub)?.hurt > 0) || !room(r.at)) this.subOff(r); return; }        // 他替的那个还没好，接着替
    if (!k || k === '休息') return;
    r.at = k; const q = this.standOf(r); if (q) this.subOff(q); else this.regain(r);
    if (!room(k)) { r.at = '休息'; this.dropHeavy(r); } else if (['机枪位', '防空位', '后排'].includes(k) && !this.seatFits(k, this.gid(r))) this.stow(r, k);        // 养伤的时候枪给了别人：库里有闲着的就架上
  },
  // 有伤员的岗位、算上他就站不下了，返回新上来的是在替谁；站得下就是 null，两只都留着
  claim(k, r) {
    if (!POSTS.includes(k)) return null;
    const L = this.rats.filter(o => o.hurt > 0 && !o.sub && o.at === k && !(this.standOf(o) && !this.standOf(o).hurt));
    return !L.length || this.staff(k).filter(q => q !== r).length + 1 + L.length <= this.seatCap(k) ? null : L.find(o => o.si === r.si) || L[0];
  },
  // 只为伤员补位。低精力影响效率，不换人、不换枪。
  shiftDay() {
    if (!this.auto.rot) return;
    for (const k of POSTS) for (const r of this.rats) {
      if (!(r.hurt > 0) || r.sub || r.at !== k || this.staff(k).length >= this.seatCap(k)) continue;
      const p = this.standOf(r), j = SEAT[k][1]; if (p && !p.hurt) continue;
      const q = this.rats.filter(q => ['休息', '林地', '菜地', '训练场'].includes(q.at) && !q.hurt && !q.out && !q.rt && !q.bk && !q.sub).sort((a, b) => (b.at === '休息') - (a.at === '休息') || this.lvOf(b, j) - this.lvOf(a, j))[0];
      if (!q) break; this.standFor(r, q); q.si = r.si;
    }
  },
  // ---- 经验 ----
  gain(r, job, h) {
    if (!job || !(h > 0)) return false;
    const was = r.job, secondary = r.lv2;
    r.px[job] = (r.px[job] || 0) + h * (1 + .05 * (r.grade || 0));
    const up = this.regrade(r);
    if (up || was !== r.job) {
      if (!r.me) r.mor = r.meal ? moraleScore(r, r.meal) : moraleNeed(r);
      if (up) { this.lvUp.push(r.id); this.emit('lvup', { id: r.id, lv: r.lv }); }
      if (this.auto.learn) this.autoPick(r);
    }
    if ((up || was !== r.job || secondary !== r.lv2) && this.onWall(r)) this.tune();
    return up;
  },
  // 跑过 h 小时：各岗位长各自的本事。墙上的夜里才长，算双倍；训练场有老手带着快
  ratXP(h) {
    const T = this.seated('训练场'), at = this.crewAt('训练场'), tb = job => at.reduce((v, [t, q, k]) => v + .045 * t.lv * k * (this.modOn(WAR.has(job) ? 'drill' : 'class', q) ? 2 : 1), 1), all = 1 + this.topFx('研究所', 'xpall'), shop = 1 + this.topFx('工坊', 'teach');
    for (const r of this.rats) { if (r.hurt || r.at === '休息') continue; const w = this.onWall(r); if (w && this.phase !== 'night') continue; const job = w && r.at !== '装填手' ? jobOf(this.gid(r)) : r.at === '训练场' ? r.job : r.out || r.at !== '探索队' ? SEAT[r.at][1] : ''; this.gain(r, job, h * (w ? 1.8 : 1) * tb(job) * all * (1 + this.has(r, 'xp')) * (T.some(t => t.job === job && t !== r) ? 1.35 : 1) * (r.at === '工坊' ? shop : 1)); }
    if (this.phase === 'night') this.gain(this.me, '指挥官', h * 1.6 * all);
  },
  // ---- 士气 ----
  get moraleStats() {
    let count = 0, value = 0, need = 0, low = 0, high = 0;
    for (const r of this.rats) if (!r.out) {
      count++; value += r.mor; need += moraleNeed(r);
      const gap = moraleGap(r);
      if (gap < 0) low++; else if (gap > 0) high++;
    }
    return { count, value: value / (count || 1), need: need / (count || 1), low, high };
  },
  get mor() { return this.moraleStats.value; },
  // 黄昏记录当时的营地条件。预览、实际分餐和存档恢复用同一套加减项。
  campMorale() {
    const bonus = {};
    if (this.rats.length > this.beds) bonus.床位不足 = -2;
    if (this.wet > .5 && this.bMax('beds') < 4) bonus.淋雨 = -1;
    return bonus;
  },
  morDay(won) {
    const injuries = this.rats.some(r => !r.out && r.hurt) ? 1 : 0;
    // 合并后取整，失守先记，剩下的才记作伤员扣减。
    const divisor = this.bLv('fire') ? 2 : 1, loss = won ? 0 : 2;
    const lost = loss / divisor, penalty = Math.floor((loss + injuries) / divisor);
    for (const r of this.rats) if (!r.out && r.meal) {
      r.meal.lost = lost;
      r.meal.injuries = penalty - lost;
      r.mor = moraleScore(r, r.meal);
    }
  },
  // 序章的两位老友有固定身份。其余新成员按同一套初始专精分布生成。
  come(o = {}, road = 0) { const w = ['dd', 'ny'].find(w => !this.rats.some(r => r.core === w)); if (w) return this.join(this.coreNew(w), road); const J = Object.keys(JOBS).filter(j => j !== '指挥官'), lack = J.filter(j => !this.rats.some(r => r.job === j)); return this.join(this.arrival(rand() < .55 && lack.length ? pickOf(lack) : pickOf(J), o), road); },
};
export const HSK = { rifle: .3, smg: .22, shot: .16, lmg: .2, hmg: .16, snip: .6, pistol: .18 };
