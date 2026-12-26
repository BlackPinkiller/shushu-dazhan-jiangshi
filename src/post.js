// 后勤八个岗位（12-26 她要的：“种植和后勤系统在细化一下,自由发挥”）：后院里看得见的地方，都能派鼠鼠去。挂在 Sim 上用，界面在 campui.js，站在哪儿干活在 life.js
// 每个岗位 5 级，升级花零件。级高了要的人手多：1～2 级一只，3～4 级两只，5 级三只，人不够就按人够的那级算
import { KP } from './rats.js';
export const POST_N = 4, PLV = 5, needP = lv => lv > 4 ? 3 : lv > 2 ? 2 : 1; const FULL = [0, 2, 4, 5], COST = [0, 0, 2500, 18000, 120000, 700000];
export const POST = {
  radio: { n: '无线电', d: '收听预报、联络幸存者', u: '天气预报和招募', at: 4, fx: ['天气预报 3 天', '每天招募名额 +1', '天气预报 5 天', '小分队成功率 +4%', '每天招募名额 +2'] },
  gun: { n: '修枪台', d: '保养武器', u: '装填速度', at: 5, v: [.02, .04, .06, .08, .1], fx: ['装填速度 +2%', '装填速度 +4%', '装填速度 +6%', '装填速度 +8%', '装填速度 +10%'] },
  camp: { n: '篝火和铺盖', d: '吃饱睡好', u: '每夜恢复精力', at: 6, v: [3, 6, 9, 12, 15], fx: ['每夜精力 +3', '每夜精力 +6', '每夜精力 +9，士气每天少掉 1', '每夜精力 +12', '每夜精力 +15'] },
  depot: { n: '仓库', d: '清点、码放', u: '菜园和小分队的收获', at: 7, v: [.03, .06, .09, .12, .15], fx: ['收获 +3%', '收获 +6%', '收获 +9%', '收获 +12%', '收获 +15%'] },
  saw: { n: '木工架', d: '锯木板、做工事', u: '工事和城墙价格', at: 8, v: [.03, .06, .09, .12, .15], fx: ['工事和城墙价格 −3%', '价格 −6%', '价格 −9%，地雷补充时间减半', '价格 −12%', '价格 −15%'] },
  wash: { n: '洗衣房', d: '清洗绷带、缝制冬衣', u: '伤员恢复和冬衣', at: 9, v: [0, 10, 30, 60, 999], fx: ['轻伤少休息半夜', '冬衣 10 件', '冬衣 30 件', '冬衣 60 件', '全员冬衣'] },
  ammo: { n: '弹药所', d: '手工装填精制弹药', u: '开火前几秒的伤害', at: 11, v: [[10, .1], [15, .1], [20, .15], [25, .15], [30, .2]], fx: ['每夜开火的前 10 秒，伤害 +10%', '前 15 秒', '前 20 秒，伤害 +15%', '前 25 秒', '前 30 秒，伤害 +20%'] },
  class: { n: '课堂', d: '上课、认地图', u: '后勤鼠鼠的经验', at: 12, v: [10, 20, 30, 40, 60], fx: ['每天经验 +10', '每天经验 +20', '每天经验 +30，可以改学其他兵种', '每天经验 +40', '每天经验 +60'] },
};
export const Post = {
  pOpen(k) { return this.night >= POST[k].at; }, postLv(k) { return this.camp.post[k] || 1; },
  // 眼下按几级算：没派鼠鼠是 0
  postE(k) { return this.pOpen(k) ? Math.min(this.postLv(k), FULL[Math.min(3, this.crew('p_' + k).length)]) : 0; }, postV(k) { const e = this.postE(k); return e ? POST[k].v[e - 1] : 0; },
  postCost(k) { const l = this.postLv(k); return l >= PLV ? 1e99 : COST[l + 1]; }, buyPost(k) { const c = this.postCost(k); if (!this.pOpen(k) || this.money < c) return false; this.money -= c; this.camp.post[k] = this.postLv(k) + 1; this.tune(); return true; },
  // 后勤里闲着的，留够换班的（人少的时候最多留六成）和小分队的，多出来的才往岗位上派；再紧也有四分之一去岗位。等级低的先去
  postSpare() { const L = this.bench().filter(r => !r.core && !KP[r.job]), q = this.shiftSum(); let on = 0; for (const k in POST) on += this.crew('p_' + k).length; return Math.max(0, Math.floor((L.length + on) / 4) - on, L.length - (this.shiftOn ? Math.min(q.need, Math.ceil(L.length * .6)) : 1) - (this.squadOn ? this.sqAuto ? this.sqSize : 4 : 0)); },
  postDay() { if (!this.autoP) return; let n = this.postSpare(); const L = this.bench().filter(r => !r.core && !KP[r.job] && r.cls !== 'loader').sort((a, b) => a.lv - b.lv); for (let q = 1; q < 4; q++) for (const k in POST) if (n > 0 && L.length && this.pOpen(k) && this.crew('p_' + k).length < q && needP(this.postLv(k)) >= q) { L.shift().job = 'p_' + k; n--; } this.tune(); },
  setAutoP(on) { this.autoP = on ? 1 : 0; if (on && this.phase === 'day') this.postDay(); },
  // 冬衣先给守夜的。件数够不够全体在岗的
  get coatN() { const e = this.postE('wash'); return e ? POST.wash.v[e - 1] : 0; },
  // 课堂 3 级：后勤的鼠鼠改学别的兵种，一天一只，掉 2 级，专精重选
  canRe(r) { return this.postE('class') >= 3 && this.phase === 'day' && this.camp.rt !== this.night && !r.core && !r.hurt && !r.out && !this.postOf(r); },
  retrain(r, cls) { if (!this.canRe(r) || r.cls === cls) return false; this.camp.rt = this.night; r.cls = cls; r.lv = Math.max(1, r.lv - 2); r.xp = 0; r.sp = null; r.op = null; this.offer(r); this.tune(); return true; },
};
