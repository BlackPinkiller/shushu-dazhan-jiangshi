// 四季和天气（12-26 她要的：“加入天气和季节系统,有雨天,暴风雨,雷暴,雪天.分为四季”）。挂在 Sim 上用；画面在 sky.js、gl.js，应对的装备在 build.js
// 一季 8 夜，从秋天开始轮。天气一夜一变，白天到夜里是同一个天气。对两边都有影响，不单单让守夜更难
import { LANES, SHX, rand, rr, clamp, REST } from './base.js';
import { bossAt } from './boss.js'; import { MAPID } from './realm.js'; import { LAST } from './stage.js';
export const SLEN = 8, SPR = 0, SUM = 1, AUT = 2, WIN = 3;
// 白水坝在山里，雪季占两季，没有夏天
export const YR = MAPID === 'dam' ? [AUT, WIN, WIN, SPR] : [AUT, WIN, SPR, SUM];
export const seasonOf = n => YR[((n - 1) / SLEN | 0) % 4], sdayOf = n => (n - 1) % SLEN + 1;
// w 各种天气来的机会；fx 给界面看的
export const SEASON = [
  { n: '春', d: '雨多，菜长得快', w: { sun: 36, rain: 44, bolt: 12, storm: 8 }, fx: [['菜地', '生长速度 +25%'], ['菜地', '胡萝卜、豌豆、草莓丰收']] },
  { n: '夏', d: '白天长，雷暴多', w: { sun: 44, rain: 10, bolt: 34, storm: 12 }, fx: [['白天', '晴天多'], ['菜地', '小麦、玉米、番茄丰收'], ['火焰', '燃烧时间 +20%']] },
  { n: '秋', d: '收成好，适合存粮', w: { sun: 52, rain: 34, bolt: 6, storm: 8 }, fx: [['菜地', '收成 +20%'], ['菜地', '土豆、白菜、南瓜丰收']] },
  { n: '冬', d: '地里长得少，靠存粮', w: { sun: 44, snow: 56 }, fx: [['菜地', '只能种胡萝卜、白菜、蘑菇'], ...(REST ? [['疲劳', '守夜的鼠鼠更容易疲劳']] : []), ['丧尸', '移动速度 −10%，更容易被打碎']] },
];
// v 丧尸走多快，see 没照到的地方看多远，fire 火烧多久，mor 迫击炮散布，frag 破片，nofly 天上飞不了
export const WX = {
  sun: { n: '晴', d: '没有影响', fx: [['视野', '正常'], ['飞机', '可以支援']] },
  rain: { n: '雨', d: '地面泥泞，火焰持续更短', v: .92, see: .85, fire: .7, wet: .75, fx: [['丧尸', '移动速度 −8%'], ['视野', '无照明处 −15%'], ['火焰', '燃烧时间 −30%'], ['菜地', '生长更快']] },
  storm: { n: '暴风雨', d: '风大，看不远', v: .85, see: .8, fire: .4, mor: 1.25, nofly: 1, wet: 1, fx: [['丧尸', '移动速度 −15%'], ['空中', '尸鸦不会出现，飞机无法支援'], ['视野', '无照明处 −20%'], ['迫击炮', '散布 +25%'], ['火焰', '燃烧时间 −60%'], ['菜地', '生长更快']] },
  bolt: { n: '雷暴', d: '闪电照亮战场', v: .92, see: .85, fire: .7, wet: .9, fx: [['闪电', '亮起时能看到全场'], ['落雷', '一夜 2～3 次，击倒一片丧尸'], ['其他', '与雨天相同']] },
  snow: { n: '雪', d: '积雪拖慢脚步', fire: .8, frag: .9, fx: [['丧尸', '移动速度约 −18%，积雪越厚越慢'], ['炮弹', '破片伤害 −10%'], ['火焰', '燃烧时间 −20%'], ['脚印', '丧尸踩出的路走起来更快']] },
  blood: { n: '血月', d: '丧尸倾巢而出', v: 1.12, see: 1.15, fx: [['丧尸', '数量大增，移动速度 +12%'], ['高级丧尸', '数量增加'], ['小头目', '最多同时出现两个'], ['奖励', '守住后获得大批物资']] },
};
export const TW = 384, TH = 20, TX0 = -60, TSX = 6.8;        // 踩踏图：路面分成多少格，从哪儿起，一格多宽
// 血月（12-29 她定的，一周目就有）：从第二年起，每个秋天最后一夜，丰收完正好存着粮。32 夜一次，头一回是第 40 夜，大约两小时；撞上 Boss 就提前一夜。通关以后不错开，更凶
const YEAR = SLEN * 4, MOON1 = YEAR + SLEN;
export const moonAt = n => { const q = n % YEAR; if (n < MOON1 - 1) return 0; if (n > LAST) return q === SLEN ? 2 : 0; return q === SLEN && !bossAt(n) || q === SLEN - 1 && bossAt(n + 1) ? 1 : 0; };
export const RODX = [[90, '城墙前'], [430, '道路中段'], [860, '道路外段']];
const K1 = { v: 1, see: 1, fire: 1, mor: 1, frag: 1, frz: 1, nofly: 0 };
export const Weather = {
  wxInit() { this.wx = { L: {}, snow: 0, moon: 0 }; this.trod = new Float32Array(TW * TH); this.trodV = 0; this.flash = 0; this.boltQ = []; this.wk = { ...K1 }; this.wxRoll(); this.wxSet(); },
  get season() { return seasonOf(this.night); }, get wxId() { return this.wxOf(this.night); }, wxOf(n) { return this.moonOn(n) ? 'blood' : this.wx.L[n] || 'sun'; },
  // 过去了的那一夜再守就是平常夜了
  moonOn(n) { return n > (this.wx.moon || 0) ? moonAt(n) || +(this.wx.L[n] === 'blood') : 0; },
  // 再过几夜是血月，far 夜以内没有就是 -1
  moonIn(far = 3) { for (let d = 0; d <= far; d++) if (this.moonOn(this.night + d)) return d; return -1; },
  // 血月只有一夜：守住给一批物资，没守住也过去了，不会卡在这儿
  moonEnd(won) {
    this.wx.moon = this.night; if (!won) return;
    const h = this.hourN, w = { wood: Math.round(60 + 20 * h ** .8), part: Math.round(40 + 26 * h ** .85), build: Math.round(h > 4 ? 8 + h * .7 : 0), med: 2 + (h / 12 | 0), book: 1 + (h / 18 | 0) };
    for (const k in w) w[k] = this.add1(k, w[k]); this.emit('moonwin', { got: w });
  }, get wet() { return WX[this.wxId].wet || 0; },
  // 往后几夜的天气先定好，预报说的就是真的。头两夜晴，第 4 夜头一场雨，入冬头一夜下雪；boss 来的那夜不刮暴风雨
  wxPick(n) {
    if (n < 3) return 'sun'; if (n === 4) return 'rain'; if (seasonOf(n) === WIN && sdayOf(n) === 1) return 'snow';
    const w = { ...SEASON[seasonOf(n)].w }, p = this.wx.L[n - 1]; if (p === 'storm' || bossAt(n)) delete w.storm; if (p && p !== 'sun' && p !== 'snow' && w[p]) w[p] *= .6; let u = rand() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((u -= w[k]) <= 0) return k; return 'sun';
  },
  wxRoll() { const L = this.wx.L; for (const n in L) if (+n < this.night - 1) delete L[n]; for (let n = this.night; n <= this.night + 6; n++) if (!L[n]) L[n] = this.wxPick(n); },
  // 今天的天气、季节、装备合起来
  wxSet() {
    const W = WX[this.wxId], s = this.season, c = 0;
    this.wk = { v: (W.v || 1) * (s === WIN ? .9 : 1), see: 1 - (1 - (W.see || 1)) * (c ? .35 : 1), fire: (W.fire || 1) * (s === SUM ? 1.2 : 1), mor: 1 + ((W.mor || 1) - 1) * (c ? .4 : 1), frag: W.frag || 1, frz: s === WIN ? 1.7 : 1, nofly: W.nofly || 0 };
  },
  wxDay() { this.wxRoll(); this.wxSet(); this.boltQ.length = 0; },
  wxNight() { const P = this.plan; this.boltQ = this.wxId === 'bolt' ? [P.tH * rr(.45, .75), P.tH + rr(3, 6), ...(rand() < .6 ? [P.tH + P.dur * rr(.7, 1.1)] : [])] : []; this.flT = rr(3, 7); },
  // 预报看得到几夜（今晚算第 0）
  get foreN() { return this.bLv('radio') ? 3 : 2; },
  // 丧尸这儿走多快：雪越厚越慢，踩实了的路快一点
  wxV(i) { const s = this.wx.snow; if (s < .02) return this.wk.v; const t = this.trodV > 0 ? this.trodAt(this.x[i], this.z[i]) : 0; return this.wk.v * (1 - (.04 + .22 * s) * (1 - .65 * t)); },
  trodAt(x, z) { const a = ((x - TX0) / TSX) | 0, b = (z * TH) | 0; return a < 0 || a >= TW ? 0 : this.trod[(b < 0 ? 0 : b >= TH ? TH - 1 : b) * TW + a]; },
  // 炮弹炸过的地方雪没了
  thaw(x, z, r) { if (this.wx.snow < .02) return; const T = this.trod, rz = r / 170 * TH, rx = r / TSX, cx = (x - TX0) / TSX, cz = z * TH; for (let b = Math.max(0, cz - rz | 0); b <= Math.min(TH - 1, cz + rz | 0); b++) for (let a = Math.max(0, cx - rx | 0); a <= Math.min(TW - 1, cx + rx | 0); a++) { const u = ((a + .5 - cx) / rx) ** 2 + ((b + .5 - cz) / rz) ** 2; if (u < 1) T[b * TW + a] = Math.max(T[b * TW + a], Math.min(1, 1.5 - 1.5 * u)); } this.trodV = 1; },
  wxStep(dt) {
    const k = this.wxId, w = this.wx, night = this.phase === 'night'; if (this.flash > 0) this.flash -= dt;
    w.snow = clamp(w.snow + dt * (k === 'snow' ? .0045 : this.season === WIN ? -.0016 : k === 'sun' ? -.009 : -.014));
    if (w.snow > .02 && (this.trT0 = (this.trT0 || 0) - dt) <= 0) { this.trT0 = .25; this.trodStep(k === 'snow' ? .0055 : 0); } else if (w.snow <= .02 && this.trodV) { this.trod.fill(0); this.trodV = 0; }
    if (k === 'bolt' && this.phase !== 'lost') { if ((this.flT = (this.flT ?? 4) - dt) <= 0) { this.flT = rand() < .3 ? rr(.2, .4) : rr(5, 12); this.flash = Math.max(this.flash, .45); this.emit('flash', { x: rr(200, this.spawnX), k: rr(.45, .9) }); } if (night && this.boltQ.length && this.pt >= this.boltQ[0]) { this.boltQ.shift(); this.strike(); } }
  },
  trodStep(fall) {
    const T = this.trod; if (fall && this.trodV) for (let i = 0; i < T.length; i++) if (T[i] > 0) T[i] = Math.max(0, T[i] - fall);
    for (let i = 0; i < this.n; i++) { if (this.y[i] > this.r[i] + 16) continue; const x = this.x[i], a = ((x - TX0) / TSX) | 0, b = (this.z[i] * TH) | 0; if (a < 0 || a >= TW || b < 0 || b >= TH) continue; const q = b * TW + a; T[q] = Math.min(1, T[q] + (this.st[i] ? .1 : .2)); this.trodV = 1;
      if (!this.st[i] && x > 260 && rand() < .05) { const l = this.lane[i], me = this.trodAt(x - 40, (l + .5) / LANES); for (const d of rand() < .5 ? [-1, 1] : [1, -1]) if (l + d >= 0 && l + d < LANES && this.trodAt(x - 40, (l + d + .5) / LANES) > me + .35) { this.lane[i] = l + d; break; } } }        // 顺着前面踩出来的路走
  },
  // 落雷：有避雷针就劈避雷针那儿，没有就劈丧尸最挤的地方。普通的倒一片，高级的掉一大截血
  strike() {
    const rod = 0; let X, Z = .5; { const c = this.cluster(80); X = c ? c.x : rr(300, this.spawnX * .7); Z = c ? c.z : rand(); }
    const R = rod ? 130 : 100, R2 = R * R, by = []; for (let i = 0; i < this.n; i++) { const dx = this.x[i] - X, dz = (this.z[i] - Z) * 170, d = dx * dx + dz * dz; if (d < R2) by.push([i, d]); }
    this.flash = 1; this.emit('strike', { x: X, z: Z, y: this.topAt(clamp((Z * LANES) | 0, 0, LANES - 1), X), rod: rod ? 1 : 0 }); this.thaw(X, Z, R * .8);
    for (const [i, d] of by) { const k = 1 - d / R2 * .6, ty = this.type[i], im = Math.min(1, this.im[i]); this.vx[i] += (this.x[i] - X) / R * 260 * k * im + rr(-60, 60) * im; this.vy[i] += rr(120, 340) * k * im; this.fl[i] = .35; this.tum[i] = Math.max(this.tum[i], rr(.8, 2)); if (this.st[i]) continue; if (ty < 4) { if (rand() < .3) this.ignite(i, 20, .003); this.kill(i, 'bolt'); } else { this.hp[i] -= this.mhp[i] * (ty > 9 ? .05 : .4); this.hit[i] = 1; this.slT[i] = 2; this.slK[i] = .3; if (this.hp[i] <= 0) this.kill(i, 'bolt'); } }
  },
};
