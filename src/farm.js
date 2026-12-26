// 种植：菜园、四季、温室、堆肥、良种、果树、磨坊、熏房。不管它也照样自己收、自己种，换季种不了的自动换一种。挂在 Sim 上用
// 加一种菜：FOOD、CROP 里各插一行，图在 tools/paint/farm.py 里画
import { rand } from './base.js'; import { seasonOf, sdayOf, SPR, AUT } from './weather.js'; import { GLASS, GROWN } from './build.js';
export const PLOTMAX = 14, HARN = 5, COMPMAX = 12;       // 最多几块地；连收几次留一级良种；肥料最多攒几份
export const FOOD = { rice: '大米', potato: '土豆', carrot: '胡萝卜', pea: '豌豆', wheat: '小麦', corn: '玉米', tomato: '番茄', cabbage: '白菜', pumpkin: '南瓜', shroom: '蘑菇', berry: '草莓', apple: '苹果', pear: '梨', egg: '鸡蛋', hen: '鸡', can: '罐头肉', flour: '面粉', ration: '干粮', med: '药品' };
// t 几夜熟，y 一块地收几份，s 春夏秋冬：0 不长、1 能种、2 丰收
export const CROP = {
  potato: { t: 2, y: 2, s: [1, 1, 2, 0], d: '烤土豆，恢复生命值最多' }, carrot: { t: 1, y: 1, s: [2, 1, 2, 1], d: '炖胡萝卜，提高无照明处命中率' }, rice: { t: 3, y: 3, s: [0, 2, 1, 0], d: '白米饭，提升士气最多的主食' }, wheat: { t: 2, y: 2, s: [1, 2, 1, 0], d: '磨成面粉，做面包和面条' },
  pea: { t: 2, y: 2, s: [2, 1, 1, 0], d: '豌豆炖肉，提高装填速度' }, pumpkin: { t: 4, y: 2, s: [0, 1, 2, 0], d: '南瓜浓汤，恢复大量生命值' }, berry: { t: 3, y: 2, s: [2, 1, 0, 0], d: '饭后水果，全体士气 +8' },
  corn: { t: 3, y: 3, s: [0, 2, 1, 0], d: '煮玉米，生命值和士气都有' }, tomato: { t: 2, y: 2, s: [0, 2, 1, 0], d: '番茄炒蛋，提高命中率和士气' }, cabbage: { t: 2, y: 2, s: [1, 0, 2, 1], d: '白菜炖肉，冬天也能种' }, shroom: { t: 2, y: 1, s: [1, 0, 1, 1], d: '蘑菇鸡汤，受伤的鼠鼠少休息一夜' },
};
export const FIT = ['不长', '能种', '丰收'], FRUIT = ['berry', 'apple', 'pear'];
const GROW2 = .35;        // 下雨的夜里多长一截的机会
export const Farm = {
  inGlass(i) { return !!this.camp.b.glass && GLASS.includes(i); },
  // 第 i 块地这一季种 c：0 不长、1 能种、2 丰收。温室里没有不长的
  fitOf(c, i, n = this.night) { const v = CROP[c].s[seasonOf(n)]; return this.inGlass(i) ? Math.max(1, v) : v; },
  cropT(c, n = this.night) { return Math.max(1, CROP[c].t - (seasonOf(n) === SPR ? 1 : 0)); }, seedLv(c) { return Math.min(3, Math.floor((this.camp.har[c] || 0) / HARN)); },
  // 一块地收几份
  yieldOf(c, i, f = 0, n = this.night) { return CROP[c].y * (1 + .08 * this.ck('farm') + this.farmK) * (this.fitOf(c, i, n) === 2 ? 1.5 : 1) * (seasonOf(n) === AUT ? 1.3 : 1) * (1 + .2 * this.seedLv(c)) * (f ? 1.3 : 1) * (1 + this.postV('depot')); },
  // 自己挑一种：这一季丰收的、存得少的先来
  pickCrop(i, n = this.night) { let b = 'carrot', bs = -1e9; for (const c of this.camp.seed) { const f = this.fitOf(c, i, n); if (!f) continue; const v = f * 12 - (this.camp.food[c] || 0) - 3 * this.camp.plots.filter(p => p.c === c).length + rand(); if (v > bs) { bs = v; b = c; } } return b; },
  plantWhy(i, c) { return !this.camp.seed.includes(c) ? '无种子' : this.fitOf(c, i) ? '' : `${'春夏秋冬'[this.season]}季不长`; },
  plant(i, c) { const p = this.camp.plots[i]; if (!p || p.c === c || this.plantWhy(i, c)) return false; p.c = c; p.t = 0; delete p.w; return true; },
  // 施肥：手动点一块；自动就早上挨着施
  dung(i) { const C = this.camp, p = C.plots[i]; if (!p || p.f || C.comp < 1) return false; C.comp--; p.f = 1; return true; },
  // 早上：长一夜、熟了收、换季换菜、暴风雨打坏的、树上的、磨面、熏干粮。this.night 已经是新的一夜，长的是昨夜
  farmDay(got) {
    const C = this.camp, n0 = this.night - 1, s0 = seasonOf(n0), wx = this.wxOf(n0), add = (f, v) => { got[f] = (got[f] || 0) + v; }, cut = new Set(), wet = wx === 'rain' || wx === 'storm' || wx === 'bolt'; this.farmLog = { sw: 0, br: 0 };
    if (this.gardenOn) {
      C.plots.forEach((p, i) => { delete p.br; if (!this.fitOf(p.c, i, n0)) return; const g = this.growK + (wet && !this.inGlass(i) ? GROW2 : 0); p.t += rand() < g ? 2 : 1; if (p.t < this.cropT(p.c, n0)) return; p.t = 0; const v = this.yieldOf(p.c, i, p.f, n0); delete p.f; add(p.c, Math.floor(v) + (rand() < v % 1 ? 1 : 0)); cut.add(p.c); });
      for (const c of cut) { const a = this.seedLv(c); C.har[c] = (C.har[c] || 0) + 1; if (this.seedLv(c) > a) (this.farmLog.up ||= []).push(c); }
      if (wx === 'storm') { const L = C.plots.map((_, i) => i).filter(i => !this.inGlass(i)); for (let k = 1 + (rand() < .5); k > 0 && L.length; k--) { const p = C.plots[L.splice((rand() * L.length) | 0, 1)[0]]; p.t = 0; p.br = 1; this.farmLog.br++; } }
      // 换季：种不了的先收一半，再换一种；等到又能种的季节换回来
      C.plots.forEach((p, i) => { if (p.w && this.fitOf(p.w, i)) { p.c = p.w; p.t = 0; delete p.w; } else if (!this.fitOf(p.c, i)) { if (p.t * 2 >= this.cropT(p.c, n0)) add(p.c, 1); const o = p.w || p.c; p.c = this.pickCrop(i); p.t = 0; if (p.c !== o) p.w = o; this.farmLog.sw++; } });
      if (C.b.comp) { C.comp = Math.min(COMPMAX, (C.comp || 0) + 1 + .15 * C.hens); if (C.autoF) C.plots.forEach((_, i) => this.dung(i)); }
    }
    // 果树：长成了，秋天第 3 夜起天天有
    if (s0 === AUT && sdayOf(n0) > 2) for (const t of C.tree) if (n0 - t.n >= GROWN) add(t.k, 2);
    for (const f in got) C.food[f] = (C.food[f] || 0) + got[f];
    if (C.b.mill) { const w = Math.min(6, Math.max(0, (C.food.wheat || 0) - (C.b.smoke ? 0 : 2))); if (w > 0) { C.food.wheat -= w; const v = Math.round(w * 1.5); C.food.flour = (C.food.flour || 0) + v; this.farmLog.flour = v; } }
    if (C.b.smoke) for (let k = 0; k < 3 && (C.food.ration || 0) < 30; k++) { let b = null; for (const f in FOOD) if (!['med', 'flour', 'ration', 'egg', 'hen'].includes(f) && (C.food[f] || 0) > 14 && (!b || C.food[f] > C.food[b])) b = f; if (!b) break; C.food[b] -= 2; C.food.ration = (C.food.ration || 0) + 1; this.farmLog.ration = (this.farmLog.ration || 0) + 1; }
  },
  // 树结着果没有：0 小树、1 长成了、2 挂着果
  treeSt(t) { const a = this.night - t.n; return a < GROWN ? 0 : this.season === AUT ? 2 : 1; },
};
