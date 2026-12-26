// 塔顶的指挥官，就是玩家：经验、军衔、三条技能路、大招、换枪、重点目标。挂在 Sim 上用，开枪在 mygun.js
// 加技能：在 PATHS 里那条路的哪一层插一行就行。存档记的是 id
import { GUN, LINE } from './arms.js';
import { rand, rr } from './base.js';
const k = (id, n, max, d, o) => ({ id, n, max, d, ...o });
export const NEED = [0, 3, 6, 9, 12], CMAX = 30, RANKS = ['列兵', '下士', '中士', '少尉', '上尉', '少校', '上校'];        // NEED：这条路点满几点，下一层才开
export const PATHS = [
  { id: 'fire', n: '火力', d: '强化塔顶机枪', T: [[k('stable', '稳定架', 3, '散布 −10%')], [k('supp', '压制射击', 3, '命中的丧尸减速 8%'), k('trace', '曳光指示', 1, '命中高级丧尸后，全体优先攻击该目标 4 秒')], [k('vital', '要害射击', 3, '爆头率 +2%')], [k('pen', '穿甲弹链', 2, '穿透 +1'), k('mate', '副射手', 1, '不操作时自动开火，射速为 30%')], [k('rain', '弹雨', 1, '射速翻倍，战场减速 50%，持续 8 秒', { ult: 1, cd: 110 })]] },
  { id: 'order', n: '指挥', d: '强化全体鼠鼠，挂机时同样生效', T: [[k('aim', '口令', 3, '全体命中率 +1.5%')], [k('drill', '操练', 3, '全体装填速度 +2%'), k('calm', '镇定', 1, '全体勇气 +2')], [k('call', '联络官', 3, '支援冷却时间 −3%'), k('focus', '重点目标', 1, '指定一种高级丧尸，全体优先攻击')], [k('hold', '死守', 2, '尸墙达到墙高 70% 时，全体攻速 +8%')], [k('volley', '全线齐射', 1, '全体弹匣立即装满，攻速 +50%，持续 6 秒', { ult: 1, cd: 130 })]] },
  { id: 'camp', n: '后勤', d: '强化营地和小分队', T: [[k('gather', '搜集', 3, '零件获取 +4%')], [k('farm', '农事', 3, '菜园产量 +8%'), k('fame', '口碑', 1, '每天早上多一只应征的鼠鼠')], [k('guide', '向导', 3, '小分队成功率 +3%'), k('medic', '军医', 1, '受伤的鼠鼠少休息一夜')], [k('smith', '兵工', 2, '研发点获取 +5%'), k('team2', '第二小队', 1, '可同时派出两支小分队')], [k('drop', '空投补给', 1, '获得零件、食材和图纸碎片，每 3 夜可使用一次', { ult: 1, nights: 3 })]] },
];
export const CSK = {}; for (const P of PATHS) P.T.forEach((L, i) => L.forEach(q => { q.path = P; q.tier = i; CSK[q.id] = q; }));
export const cmdNeed = l => Math.round(60 + 22 * Math.pow(l, 1.25));
export const cmdNew = () => ({ n: '指挥官', coat: 0, lv: 1, xp: 0, p: {}, ult: null, foc: 0, gun: 'm2', dropN: -9, kills: 0 });
export const Cmd = {
  ck(id) { return this.cmd.p[id] || 0; },
  cmdUsed() { let n = 0; for (const id in this.cmd.p) n += this.cmd.p[id]; return n; }, cmdIn(P, t = 9) { let n = 0; for (let i = 0; i < t && i < P.T.length; i++) for (const q of P.T[i]) n += this.ck(q.id); return n; },
  cmdFree() { return Math.min(CMAX, this.cmd.lv) - this.cmdUsed(); }, cmdRank() { return Math.min(6, Math.floor(this.cmdUsed() / 5)); }, cmdOpen(q) { return this.cmdIn(q.path, q.tier) >= NEED[q.tier]; },
  cmdLearn(id) { const q = CSK[id]; if (this.cmdFree() <= 0 || this.ck(id) >= q.max || !this.cmdOpen(q)) return false; this.cmd.p[id] = this.ck(id) + 1; if (q.ult && !this.cmd.ult) this.cmd.ult = id; this.tune(); return true; },
  cmdReset() { if (this.phase !== 'day') return false; this.cmd.p = {}; this.cmd.ult = null; this.cmd.foc = 0; this.rain = this.vol = 0; this.tune(); return true; },
  cmdGain(x) { const c = this.cmd, l = c.lv; c.xp += x; while (c.lv < CMAX && c.xp >= cmdNeed(c.lv)) { c.xp -= cmdNeed(c.lv); c.lv++; } if (c.lv >= CMAX) c.xp = 0; if (c.lv > l) this.emit('cmdup', { lv: c.lv }); },
  cmdNight() { this.my.k0 = this.my.kills; this.rain = this.vol = 0; },
  cmdDay(won) { if (won) this.cmdGain(90 + 22 * this.lv + Math.min(80, 5 * Math.sqrt(Math.max(0, this.my.kills - (this.my.k0 || 0))))); },
  // 塔顶能架的：一开始就有 M2，重机枪线上研发好的都行
  cmdGuns() { return LINE.hmg.guns.filter(g => g.id === 'm2' || this.has(g.id)); },
  cmdGun(id, am) { const G = GUN[id]; if (!G || G.line !== 'hmg' || id !== 'm2' && !this.has(id)) return false; this.cmd.gun = id; Object.assign(this.my, { g: id, G, am: am ?? this.pref[id] ?? 0, cd: .4, bn: 0, heat: 0 }); this.cmdTune(); return true; },
  cmdTune() { const s = this.my, K = s.K; K.slow = this.ck('supp') ? 1 - .08 * this.ck('supp') : 0; K.hs = .02 * this.ck('vital'); K.pen = this.ck('pen'); },
  // ---- 大招 ----
  ultLeft() { const c = this.cmd, q = CSK[c.ult]; if (!q) return 0; return q.nights ? Math.max(0, c.dropN + q.nights - this.night) : this.cd.ult || 0; },
  ultReady() { const c = this.cmd, q = CSK[c.ult]; return !!q && this.ck(c.ult) > 0 && this.ultLeft() <= 0 && (q.nights ? this.phase !== 'lost' : this.phase === 'night'); },
  ultUse() {
    if (!this.ultReady()) return false; const c = this.cmd, q = CSK[c.ult]; if (q.cd) this.cd.ult = this.freeCd ? .5 : q.cd; else c.dropN = this.night;
    if (q.id === 'rain') this.rain = 4; else if (q.id === 'volley') { this.vol = 6; for (const s of this.slots) if (s.r && s.G && s.G.kind !== 'fire') { s.rl = 0; s.mag = s.G.mag || 0; s.cd = Math.min(s.cd, rr(0, .25)); } else if (s.r && s.ft < 0) s.ft = 0; }
    else { const g = { part: Math.round((this.nPart || 300) * .8), food: {} }; for (let i = 0; i < 6; i++) { const f = ['rice', 'potato', 'wheat', 'egg', 'can', 'shroom'][(rand() * 6) | 0]; g.food[f] = (g.food[f] || 0) + 1; } g.bp = this.shardIn(null, 1); this.gainAll(g); this.emit('drop9', { g }); }
    this.emit('ult', { k: q.id }); return true;
  },
  cmdStep(dt) { if (this.rain > 0) this.rain -= dt; if (this.vol > 0) this.vol -= dt; if (this.trT > 0) this.trT -= dt; },
};
