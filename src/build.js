// 营地里造的东西：避雷针、雨棚、火炉，温室、堆肥箱、磨坊、熏房、果树。造好一直有效。加一样：BUILD 里插一行
import { WX } from './weather.js';
export const GLASS = [0, 1, 2, 3], GROWN = 8;        // 温室罩着第几块到第几块地（从 0 数）；果树种下去几夜能结果
export const BUILD = {
  rod: { n: '避雷针', at: 4, cost: 1500, g: 'wx', d: '雷暴时落雷固定劈向避雷针，范围 +30%，位置可选' },
  canopy: { n: '雨棚', at: 4, cost: 2200, g: 'wx', d: '城墙上搭起雨棚。坏天气的视野和迫击炮散布影响减少 60%' },
  heat: { n: '火炉', at: 8, cost: 3200, g: 'wx', d: '城墙上生火取暖。冬夜守夜少消耗 2 精力' },
  comp: { n: '堆肥箱', at: 6, cost: 700, g: 'farm', d: '鸡粪和厨余每天攒成肥料，施一次肥收获 +30%' },
  mill: { n: '磨坊', at: 6, cost: 1200, g: 'farm', d: '修好后院的风车，每天把小麦磨成面粉，可以做面包、面条、苹果派' },
  smoke: { n: '熏房', at: 8, cost: 3600, g: 'farm', d: '把多余的食材做成干粮。小分队携带 2 份可提高成功率' },
  glass: { n: '温室', at: 9, cost: 7000, g: 'farm', d: '罩住 4 块地，全年都能种，不怕暴风雨' },
  apple: { n: '苹果树', at: 5, cost: 900, max: 2, g: 'farm', d: '8 夜长成，每年秋天收苹果' },
  pear: { n: '梨树', at: 5, cost: 900, max: 2, g: 'farm', d: '8 夜长成，每年秋天收梨' },
};
export const Build = {
  bN(id) { return +(this.camp.b[id] || 0); }, bMax(id) { return BUILD[id].max || 1; }, bCost(id) { return this.bN(id) >= this.bMax(id) ? 1e99 : BUILD[id].cost * (this.bN(id) ? 3 : 1); },
  bOpen(id) { return this.night >= BUILD[id].at; }, bWhy(id) { return !this.bOpen(id) ? `第 ${BUILD[id].at} 夜解锁` : id === 'glass' && this.camp.plots.length < 4 ? `需要 4 块地，现有 ${this.camp.plots.length} 块` : ''; },
  build(id) {
    const c = this.bCost(id); if (this.bWhy(id) || this.money < c) return false; this.money -= c; const C = this.camp; C.b[id] = this.bN(id) + 1; if (id === 'apple' || id === 'pear') C.tree.push({ k: id, n: this.night }); this.wxSet(); this.tune(); this.emit('built', { id }); return true;
  },
  setRod(i) { this.camp.rodX = i; },
  // 眼下的坏天气，哪样装备还没造（给界面提示）
  wxTip() { for (let n = this.night; n <= this.night + this.foreN; n++) { const k = this.wxOf(n); if (k === 'bolt' && !this.bN('rod') && !this.bWhy('rod')) return 'rod'; if (WX[k].see && !this.bN('canopy') && !this.bWhy('canopy')) return 'canopy'; } return ''; },
};
