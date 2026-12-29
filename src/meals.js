// 食材、成菜和干粮分开存。数量保留小数，贪吃、熏肉房和厨艺都可能让一份跨过两餐。
import { CROP, ingN, mixOf } from './site.js';
import { clamp } from './base.js';
import { MORALE, moraleScore, moraleGap, moraleNeed } from './rats.js';

export const GRADES = ['干粮', '家常', '精制', '大餐'];
export const dietGrade = v => Number.isInteger(v) && v >= 0 && v < GRADES.length ? v : -1;
export const GRADE = { dry: 0, carrot: 1, potato: 1, corn: 1, wheat: 1, cabbage: 2, pea: 2, shroom: 2, tomato: 3, pumpkin: 3, berry: 3 };
export const TASTE = [2, 4, 8, 12];
export const STAPLES = ['potato', 'wheat', 'corn'], DRY_YIELD = 1.5;
export const dishPoints = c => c.startsWith('raw_') ? 0 : c === 'dry' ? TASTE[0] : TASTE[GRADE[c]] + (CROP[c].k.mor || 0);
export const DISH = { wheat: 'f_d_bread', tomato: 'f_d_tomegg', pumpkin: 'f_s_pump', carrot: 'f_d_carrot', cabbage: 'f_d_cabbage', dry: 'i_food' };
export const dishName = c => c === 'dry' ? '干粮' :
  c === 'raw_meat' ? ingN('meat') : c.startsWith('raw_') ? '生' + ingN(c.slice(4)) : CROP[c].dish;
export const mealText = r => {
  if (!r.meal) return '尚未用餐';
  const names = Object.keys(r.meal.items).map(dishName);
  if (!names.length) return '没吃上饭';
  return names.join('、') + (r.meal.full < .999 ? '（没吃饱）' : '');
};
export const shortMeal = r => {
  const foods = Object.keys(r.meal?.items || {}).map(dishName);
  return foods.length > 2 ? foods[0] + '等 ' + foods.length + ' 样' : foods.join('、') || mealText(r);
};
const sum = o => Object.values(o).reduce((a, v) => a + v, 0);
const EPS = 1e-7;
const byGrade = (a, b) => GRADE[b] - GRADE[a];
const take = (pool, c, need) => {
  const v = Math.min(pool[c] || 0, need);
  if (v <= EPS) return 0;
  pool[c] -= v;
  return v;
};

export const Meals = {
  mealsInit() {
    this.larder = {}; this.dishes = {}; this.diet = { wall: -1, camp: -1 };
    this.dishW = ''; this.dishW2 = ''; this.hungry = this.rawN = 0;
  },
  get larCap() { return Math.round(60 * this.storageK('food')); },
  get larSum() { return sum(this.larder); },
  get dishSum() { return sum(this.dishes); },
  // 手动做菜时暂时停用，切回自动后沿用玩家填的份数。
  get dryReserve() { return this.auto.cook ? clamp(Math.trunc(this.auto.dryReserve) || 0, 0, this.capR('food')) : 0; },
  larIn(c, n) { if (n > 0) this.larder[c] = Math.max(this.larder[c] || 0, Math.min(this.larCap, (this.larder[c] || 0) + n)); },
  // 装包清单保留顺序和小数份。预览和出发共用，途中先吃干粮，再吃低档菜。
  foodPack(n) {
    const packed = {};
    const dry = Math.min(n, this.res.food);
    if (dry > EPS) { packed.dry = dry; n -= dry; }
    for (const c of Object.keys(this.dishes).sort((a, b) => byGrade(b, a))) {
      if (n <= EPS) break;
      const v = Math.min(n, this.dishes[c]);
      if (v > EPS) { packed[c] = v; n -= v; }
    }
    return packed;
  },
  packFood(n) {
    const packed = this.foodPack(n);
    for (const [c, v] of Object.entries(packed)) {
      if (c === 'dry') this.res.food -= v;
      else this.dishes[c] -= v;
    }
    return packed;
  },
  // 从清单末尾取回没吃的部分。仓库快满时先放好菜，返还不算新收获。
  unpackFood(packed, left = 0) {
    const returned = {};
    let room = this.capR('food') - this.amountOf('food');
    for (const [c, v] of Object.entries(packed ?? { dry: left }).reverse()) {
      const n = Math.min(left, v, room);
      if (n <= EPS) break;
      if (c === 'dry') this.res.food += n;
      else this.dishes[c] = (this.dishes[c] || 0) + n;
      returned[c] = n;
      left -= n; room -= n;
    }
    return returned;
  },
  get cookLv() { return this.seated('伙房').reduce((a, r) => Math.max(a, this.lvOf(r, '烹饪')), 0); },
  get cookK() { return (1 + .04 * this.cookLv + this.topFx('伙房', 'save')); },
  get cookN() {
    const cooks = this.seated('伙房');
    return cooks.length ? cooks.reduce((a, r) => {
      const l = this.lvOf(r, '烹饪');
      return a + this.unit(r, '伙房') * 7 * (1 + .35 * l) / (1 + .18 * l);
    }, 0) * (1 + this.topFx('伙房', 'team')) + this.topFx('伙房', 'pot') : 0;
  },
  dishFx(k) { return this.topFx('伙房', k); },
  dishK(r, k) { return r.meal?.fx?.[k] || 0; },
  needOf(r) { return r.out ? 0 : this.fx(r).hungry ? 1.5 : 1; },
  get portion() { return (this.modOn('salt') ? .92 : 1) * (this.bLv('smoke') ? .85 : 1) * (1 - this.dishFx('meat') * .5); },
  eatN() { return this.rats.reduce((a, r) => a + this.needOf(r), 0) * this.portion; },
  dishCan(c, K = this.cookK, raw = this.larder) {
    if (c === 'dry') return STAPLES.reduce((n, q) => n + (raw[q] || 0), 0) * DRY_YIELD * K;
    const w = mixOf(c);
    const n = Math.min(...Object.keys(w).map(q => (raw[q] || 0) / w[q])) * K;
    // 例如 1.4 份调料刚够 7 份番茄炒蛋，消除除法产生的尾差。
    return Math.abs(n - Math.round(n)) < 1e-12 ? Math.round(n) : n;
  },
  get menuSize() { return this.dishFx('two') ? 2 : 1; },
  // 自动选种时优先补足能满足当前需求的那档，仍然考虑季节和现有库存。
  cropDemand(blocked = 0) {
    const demand = GRADES.map(() => 0), portion = this.portion;
    const camp = Object.values(this.campMorale()).reduce((a, b) => a + b, 0);
    for (const r of this.rats) if (!r.out) {
      const grade = this.diet[this.onWall(r) ? 'wall' : 'camp'];
      const goal = TASTE.findIndex(v => v + camp >= moraleNeed(r));
      const target = grade < 0 ? (goal < 0 ? 3 : goal) : grade;
      if (grade >= 0 || target > 0) demand[target] += this.needOf(r) * portion;
    }
    for (const [c, n] of Object.entries(this.dishes)) demand[GRADE[c]] -= n;
    const dry = this.auto.cook ? demand[0] + this.dryReserve > this.res.food + EPS : [this.dishW, this.dishW2].slice(0, this.menuSize).includes('dry');
    // 配料不能种。先扣掉现有和在田的主料能用掉的份额，缺口改种家常菜。
    const left = { ...this.larder };
    if (this.hens) left.egg = Infinity;
    for (const c of Object.keys(CROP)) {
      if (GRADE[c] < 2) continue;
      const planted = this.plots.filter(p => p.c === c).length;
      if (planted) left[c] = (left[c] || 0) + planted * this.yieldOf(c);
      const n = this.dishCan(c, 1, left);
      for (const [q, cost] of Object.entries(mixOf(c))) take(left, q, n * cost);
    }
    const ready = c => Object.keys(mixOf(c)).every(q => q === c || left[q] > EPS);
    for (const g of [2, 3]) {
      if (demand[g] > EPS && !this.seeds.some(c => GRADE[c] === g && this.fitOf(c) && ready(c))) demand[1] += demand[g];
    }
    return c => !ready(c) ? blocked : dry && STAPLES.includes(c) || demand[GRADE[c]] > EPS ? 3 : 0;
  },
  // 预览和结算共用同一份计划。手动只做指定菜，自动优先补指定档次的缺口，再按品质和可做份数选。
  cookPlan() {
    const K = this.cookK, need = this.eatN(), cap = Math.min(this.cookN, Math.max(0, this.capR('food') - this.amountOf('food') + need));
    const M = [], U = {}, made = {}, size = this.menuSize;
    if (cap <= EPS) return { M, U, made, n: 0 };
    const raw = { ...this.larder }, recipes = [...Object.keys(CROP), 'dry'];
    const can = Object.fromEntries(recipes.map(c => [c, this.dishCan(c, K)]));
    const gap = GRADES.map(() => 0), portion = this.portion;
    for (const r of this.rats) {
      const grade = this.diet[this.onWall(r) ? 'wall' : 'camp'];
      if (grade >= 0) gap[grade] += this.needOf(r) * portion;
    }
    const dryMeal = gap[0], homeMeal = gap[1], reserve = this.dryReserve;
    gap[0] -= this.res.food;
    for (const [c, v] of Object.entries(this.dishes)) gap[GRADE[c]] -= v;
    const score = c => (gap[GRADE[c]] > EPS ? 20 : 0) + dishPoints(c);
    const choices = this.auto.cook
      ? recipes.filter(c => can[c] > EPS && (c !== 'dry' || gap[0] > EPS)).sort((a, b) => score(b) - score(a) || can[b] - can[a])
      : [this.dishW, this.dishW2].slice(0, size).filter(c => can[c] > EPS);
    // 自动只为当餐消耗探索食材，指定档先做，余下的好菜交给分餐按个人需求分配。
    let fine = Infinity;
    let n = 0;
    const use = (q, amount) => {
      const used = take(raw, q, amount);
      if (used) U[q] = (U[q] || 0) + used;
      return used;
    };
    const make = (c, limit) => {
      const special = this.auto.cook && GRADE[c] >= 2;
      if (special) limit = Math.min(limit, fine);
      const v = Math.min(this.dishCan(c, K, raw), cap - n, limit);
      if (v <= EPS) return 0;
      if (special) fine -= v;
      if (!made[c]) M.push(c);
      made[c] = (made[c] || 0) + v; n += v;
      if (c === 'dry') {
        let need = v / (K * DRY_YIELD);
        for (const q of [...STAPLES].sort((a, b) => (raw[b] || 0) - (raw[a] || 0))) {
          need -= use(q, need);
          if (need <= EPS) break;
        }
      } else for (const [q, cost] of Object.entries(mixOf(c))) use(q, v / K * cost);
      return v;
    };
    if (this.auto.cook) {
      // 主粮紧张时只把填饱肚子必需的部分做成干粮。试算时共用配料只扣一次。
      const trial = { ...raw };
      let shortage = need - this.amountOf('food') - can.dry / DRY_YIELD;
      for (const c of choices) {
        if (shortage <= EPS) break;
        if (c === 'dry' || STAPLES.includes(c)) continue;
        const v = this.dishCan(c, K, trial);
        shortage -= v;
        for (const [q, cost] of Object.entries(mixOf(c))) take(trial, q, v / K * cost);
      }
      if (shortage > EPS) {
        const extra = make('dry', shortage * DRY_YIELD / (DRY_YIELD - 1));
        gap[0] -= extra;
      }
      // 先补两组指定的伙食。储备不参与按比例分配，以免压缩正餐的产能。
      const total = gap.reduce((a, v) => a + Math.max(0, v), 0);
      if (total > cap - n) for (let g = 0; g < gap.length; g++) gap[g] *= (cap - n) / total;
      for (const c of choices) gap[GRADE[c]] -= make(c, gap[GRADE[c]]);
      // 库存家常只抵指定家常的份额，不能挡住高级鼠当餐的好菜。
      const common = Object.entries(this.dishes).reduce((a, [c, v]) => a + (GRADE[c] === 1 ? v : 0), 0);
      fine = need - Math.min(dryMeal, this.res.food) - n - this.dishSum + Math.max(0, common - homeMeal);
      choices.sort((a, b) => dishPoints(b) - dishPoints(a));
      const missing = reserve + dryMeal - this.res.food - (made.dry || 0);
      if (reserve && missing > EPS) {
        // 先给未指定干粮的鼠鼠备齐成菜，再用剩余主粮补到餐后目标。
        let dinner = need - dryMeal - this.dishSum - (n - (made.dry || 0));
        for (const c of choices) {
          if (dinner <= EPS) break;
          if (c !== 'dry') dinner -= make(c, dinner);
        }
        make('dry', missing);
      }
    } else if (choices.length > 1) {
      // 指定菜先取自己的原料，干粮可用其他主粮补足。共用的原料不够时平分产量。
      if (choices[0] === 'dry') choices.reverse();
      const share = choices[1] === 'dry' && STAPLES.includes(choices[0])
        ? Math.min(cap / 2, can.dry / (1 + DRY_YIELD)) : cap / 2;
      make(choices[0], share);
      make(choices[1], cap / 2);
    }
    for (const c of choices) if (c !== 'dry' || !this.auto.cook) make(c, cap - n);
    return { M, U, made, n };
  },
  // 手动档先留菜，再按需求从高到低分。需求相同的，上一餐缺口大的优先。
  serve(plan, aidLimit = 0) {
    const pool = { ...this.dishes, dry: this.res.food }, raw = { ...this.larder }, portion = this.portion;
    for (const [q, n] of Object.entries(plan.U)) raw[q] = Math.max(0, raw[q] - n);
    for (const [c, n] of Object.entries(plan.made)) pool[c] = (pool[c] || 0) + n;
    const camp = this.campMorale(), campPoints = sum(camp);
    const order = Object.keys(pool).filter(c => pool[c] > EPS).sort((a, b) => dishPoints(b) - dishPoints(a) || pool[b] - pool[a]);
    const diners = this.rats.filter(r => !r.out).sort((a, b) => moraleNeed(b) - moraleNeed(a) || moraleGap(a) - moraleGap(b) || a.id - b.id).map(r => {
      const group = this.onWall(r) ? 'wall' : 'camp', need = this.needOf(r) * portion;
      return { r, group, need, left: need, grade: this.diet[group], items: {} };
    });
    const give = (d, c, stock, rate = 1) => {
      const v = take(stock, c, d.left * rate) / rate;
      if (v > 0) { d.left -= v; const key = rate === 1 ? c : 'raw_' + c; d.items[key] = (d.items[key] || 0) + v; }
    };
    for (const d of diners) if (d.grade >= 0) for (const c of order) if (GRADE[c] === d.grade) give(d, c, pool);
    // 指定吃干粮的先领。其余优先吃成菜或多出的干粮，缺饭可以动用储备。
    const saved = { dry: Math.min(pool.dry, this.dryReserve) };
    pool.dry -= saved.dry;
    const ingredients = Object.keys(raw).filter(c => c !== 'spice' && c !== 'meat').sort((a, b) => raw[b] - raw[a]);
    if (raw.meat) ingredients.push('meat');
    let aid = 0;
    for (const d of diners) {
      if (d.left <= EPS) continue;
      if (d.grade >= 0) {
        // 手动缺货先降档，仍然不够才动用更好的菜。
        for (const c of order) if (GRADE[c] < d.grade) give(d, c, pool);
      } else {
        // 能拿到最高加成的菜有多种时，先吃够用的那种，给后续用餐留出好菜。
        const target = moraleNeed(d.r) + MORALE[MORALE.length - 1].min - campPoints;
        for (let i = order.length - 1; i >= 0 && d.left > EPS; i--) {
          if (dishPoints(order[i]) >= target) give(d, order[i], pool);
        }
      }
      for (const c of order) give(d, c, pool);
      if (d.left > EPS) give(d, 'dry', saved);
      if (d.left > EPS) for (const c of ingredients) give(d, c, raw, 2);
      // 开荒时的离线接济只补当餐缺口，按普通干粮计士气，不留库存。
      if (d.left > EPS && aidLimit > 0) {
        const n = Math.min(d.left, d.need * aidLimit);
        d.items.dry = (d.items.dry || 0) + n;
        d.left -= n;
        aid += n;
      }
    }
    const boost = 1 + .06 * this.cookLv + this.dishFx('sig') + (this.bLv('table') ? .5 : 0);
    // 双菜单：当餐桌上还有别的菜，再沾它一半的效果
    const extra = this.dishFx('two') ? order.filter(c => c !== 'dry' && Object.keys(CROP[c].k).some(k => k !== 'mor')) : [];
    for (const d of diners) {
      d.meal = this.mealOf(d.items, d.need, camp, boost);
      const c = d.meal.full > 0 && extra.find(c => !(d.items[c] > EPS));
      if (c) for (const [k, x] of Object.entries(CROP[c].k)) if (k !== 'mor') d.meal.fx[k] = (d.meal.fx[k] || 0) + x * .5 * boost;
      d.mor = moraleScore(d.r, d.meal);
    }
    const { dry, ...dishes } = pool;
    return { diners, dry: dry + saved.dry, dishes, raw, aid };
  },
  // 菜品的额外士气按实际份额算，混餐只在最后取整一次。厨艺强化其他菜品效果。
  mealOf(items, need, camp, boost) {
    const fx = {};
    let points = 0, rawShare = 0;
    for (const [c, v] of Object.entries(items)) {
      const share = v / need;
      points += dishPoints(c) * share;
      if (c.startsWith('raw_')) rawShare += share;
      else if (c !== 'dry') for (const [k, x] of Object.entries(CROP[c].k)) {
        if (k !== 'mor') fx[k] = (fx[k] || 0) + x * share * boost;
      }
    }
    return { items, full: clamp(sum(items) / need), rawShare, points: Math.round(points + EPS), fx, camp };
  },
  // 百分制旧档用上餐实物重算格数，不改库存，也不再结算一次饭菜。
  restoreMorale(r) {
    const meal = r.meal;
    if (!meal) { r.mor = moraleNeed(r); return; }
    if (meal.camp) {
      if ('篝火' in meal.camp || '饭棚' in meal.camp || '花圃' in meal.camp) {
        delete meal.camp.篝火; delete meal.camp.饭棚; delete meal.camp.花圃;
        r.mor = moraleScore(r, meal);
      }
      return;
    }
    const need = meal.full > 0 ? sum(meal.items) / meal.full : 1;
    r.meal = this.mealOf(meal.items, need, r.out ? {} : this.campMorale(), 1);
    for (const [k, v] of Object.entries(meal.fx || {})) if (k !== 'mor') r.meal.fx[k] = v;
    r.mor = moraleScore(r, r.meal);
  },
  eat(aidLimit = 0) {
    const plan = this.cookPlan(), meal = this.serve(plan, aidLimit), was = this.rawN;
    this.larder = meal.raw; this.res.food = meal.dry; this.dishes = meal.dishes;
    this.got.food = (this.got.food || 0) + plan.n;
    let need = 0, short = 0, raw = 0, low = 0;
    for (const d of meal.diners) {
      const r = d.r;
      if (d.mor < moraleNeed(r) && moraleGap(r) >= 0) low++;
      r.meal = d.meal; r.mor = d.mor;
      need += d.need; short += d.left; raw += d.meal.rawShare * d.need * 2;
    }
    this.hungry = short > EPS ? short / need : 0; this.rawN = raw;
    this.emit('eat', { n: Math.round(need), hungry: this.hungry, raw: raw > 0 && !was, low });
    this.sync();
    return meal.aid;
  },
};
