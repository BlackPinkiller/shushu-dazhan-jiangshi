// 食材、成菜和干粮分开存。数量保留小数，贪吃、熏肉房和厨艺都可能让一份跨过两餐。
import { CROP, ingN, mixOf } from './site.js';
import { clamp } from './base.js';
import { MOR_CAP, moraleScore, moraleGap, moraleNeed } from './rats.js';

export const GRADES = ['干粮', '家常', '精制', '大餐'];
export const dietGrade = v => Number.isInteger(v) && v >= 0 && v < GRADES.length ? v : -1;
export const GRADE = { dry: 0, carrot: 1, potato: 1, corn: 1, wheat: 1, cabbage: 2, pea: 2, shroom: 2, tomato: 3, pumpkin: 3, berry: 3, fish: 3, cheese: 3 };
export const TASTE = [2, 4, 8, 12];
export const STAPLES = ['potato', 'wheat', 'corn'], DRY_YIELD = 1.5;
export const dishPoints = c => c.startsWith('raw_') ? 0 : c === 'dry' ? TASTE[0] : TASTE[GRADE[c]] + (CROP[c].k.mor || 0);
export const DISH = { wheat: 'f_d_bread', tomato: 'f_d_tomegg', pumpkin: 'f_s_pump', carrot: 'f_d_carrot', cabbage: 'f_d_cabbage', fish: 'f_d_fish', cheese: 'f_d_cheese', dry: 'i_food' };
// 开罐、切块就能吃的，算不上生吃
const READY = ['meat', 'fish', 'cheese'];
export const dishName = c => c === 'dry' ? '干粮' :
  c.startsWith('raw_') && READY.includes(c.slice(4)) ? ingN(c.slice(4)) : c.startsWith('raw_') ? '生' + ingN(c.slice(4)) : CROP[c].dish;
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
  // 自动选种的账。返回一个打分的函数：种 c，收 y 份，几夜能熟，值多少。
  // 一夜能出几份 × 每份顶几格士气（顶过头的不算）× 配料配得齐几成。库存快见底就看份数，存得多就看好坏。
  cropBook() {
    const portion = this.portion, K = this.cookK, camp = sum(this.campMorale());
    const must = GRADES.map(() => 0), want = [];
    let D = 0;
    for (const r of this.rats) if (!r.out) {
      const grade = this.diet[this.onWall(r) ? 'wall' : 'camp'], n = this.needOf(r) * portion;
      D += n;
      if (grade >= 0) must[grade] += n;
      else want.push([clamp(moraleNeed(r) + 2 - camp, TASTE[1], MOR_CAP), n]);
    }
    D = D || 1;
    // 仓库里的加上地里正长的，从好到差配成菜，配料用掉就扣掉，剩下的才轮得到新种的
    const left = { ...this.larder }, held = {}, grow = {};
    if (this.hens) left.egg = (left.egg || 0) + this.hens * 6;
    for (const p of this.plots) if (p.c) { const y = this.yieldOf(p.c); grow[p.c] = (grow[p.c] || 0) + y; left[p.c] = (left[p.c] || 0) + y; }
    for (const c of Object.keys(CROP).sort((a, b) => dishPoints(b) - dishPoints(a))) {
      const n = this.dishCan(c, K, left);
      for (const [q, cost] of Object.entries(mixOf(c))) take(left, q, n / K * cost);
      held[c] = n + (this.dishes[c] || 0);
    }
    const cover = (sum(held) + this.res.food) / D, power = clamp(1.25 - cover * .1, .35, 1);
    const stock = must.map((_, g) => g ? Object.keys(held).reduce((a, c) => a + (GRADE[c] === g ? held[c] : 0), 0) : this.res.food);
    const dry = Math.max(0, this.dryReserve - this.res.food) / D + (!this.auto.cook && [this.dishW, this.dishW2].slice(0, this.menuSize).includes('dry') ? 1 : 0);
    return (c, y, nights) => {
      const mix = mixOf(c), points = dishPoints(c), n = y / mix[c] * K;
      let worth = want.reduce((a, [t, v]) => a + v * Math.min(points, t), 0) / D;
      // 点名要这一档的，只认这一档，存够八夜就不急
      must.forEach((v, g) => { if (v && (g ? GRADE[c] === g : STAPLES.includes(c))) worth += MOR_CAP * v / D * (1.1 - Math.min(1, stock[g] / v / 8)); });
      if (dry && STAPLES.includes(c)) worth += MOR_CAP * Math.min(1, dry / 2);
      let ready = 1, thrift = 1;
      for (const [q, w] of Object.entries(mix)) if (q !== c) {
        const have = left[q] || 0;
        ready = Math.min(ready, have / (w * n / K));
        // 配料撑不过八夜的时候，挑省配料的那样
        if (q !== 'egg') thrift = Math.min(thrift, .8 * (.2 / w) ** (1 - Math.min(1, have / (D * w * 8))));
      }
      // 存粮够吃八夜以上，就先囤三夜好菜的主料，配料一带回来当天能下锅
      const early = cover > 8 && GRADE[c] >= 2 ? .75 * clamp(1 - ((this.larder[c] || 0) + (grow[c] || 0)) / (D * 3 * mix[c] / K)) : 0;
      const room = clamp((this.larCap - (this.larder[c] || 0) - (grow[c] || 0)) / y, .02, 1);
      return worth * (n / nights) ** power * Math.max(ready * thrift, early) * room * (1 - .35 * Math.min(1, held[c] / D / 4));
    };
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
      this.cookFine(choices.filter(c => GRADE[c] >= 2), raw, K, fine, (c, v) => make(c, Math.min(v, fine)));
      // 家常和干粮凑不满这一餐的，才拿更多好菜填肚子
      const home = choices.reduce((a, c) => a + (GRADE[c] === 1 ? this.dishCan(c, K, raw) : 0), 0);
      fine = Math.max(0, need - n - this.dishSum - Math.max(0, this.res.food - reserve) - home);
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
  // 今晚做几份好菜：搭着家常吃，先保证人人够格。想要振奋、高昂得有富余：手上的料每夜只多拿四分之一出来，够全员连吃四夜才会顿顿都是好菜。
  // 顶到高昂也用搭着吃的话，一点点调料就能全营高昂，跑不跑食材都一样了
  cookFine(list, raw, K, most, make) {
    if (!list.length || most <= EPS) return;
    const camp = sum(this.campMorale()), base = TASTE[1];
    let goal = 0, seats = 0;
    for (const r of this.rats) if (!r.out && this.diet[this.onWall(r) ? 'wall' : 'camp'] < 0) {
      const n = this.needOf(r) * this.portion;
      seats += n; goal += n * Math.max(0, clamp(moraleNeed(r) - camp, 0, MOR_CAP) - .49 - base);        // 士气四舍五入，差半格就算到了；多做一丁点，免得最后一只差个零头
    }
    if (!seats) return;
    for (const [c, v] of Object.entries(this.dishes)) if (GRADE[c] >= 2) goal -= v * (dishPoints(c) - base);
    const add = (c, v) => { const got = v > EPS ? make(c, v) : 0; goal -= got * (dishPoints(c) - base); };
    for (const c of list) add(c, this.dishCan(c, K, raw) / 4);
    // 配料紧的时候先用省配料的那样
    const cost = c => Object.entries(mixOf(c)).reduce((a, [q, w]) => a + (q === c || q === 'egg' ? 0 : w * 30 * (1 - Math.min(1, (raw[q] || 0) / (seats * w * 8)))), 0);
    for (const c of list.map(c => [dishPoints(c) - cost(c), c]).sort((a, b) => b[0] - a[0]).map(q => q[1])) add(c, goal / (dishPoints(c) - base));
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
    const ingredients = Object.keys(raw).filter(c => c !== 'spice' && !READY.includes(c)).sort((a, b) => raw[b] - raw[a]);
    for (const c of READY) if (raw[c]) ingredients.push(c);
    this.share(diners.filter(d => d.grade < 0 && d.left > EPS), pool, order, campPoints);
    let aid = 0;
    for (const d of diners) {
      if (d.left <= EPS) continue;
      // 手动缺货先降档，仍然不够才动用更好的菜。
      if (d.grade >= 0) for (const c of order) if (GRADE[c] < d.grade) give(d, c, pool);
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
  // 自动分餐：家常打底，再拿好菜换掉一部分，换到够格为止。先让人人不低落，再到够格，再到振奋、高昂；每一轮需求高的先来。
  // 总数不够吃的时候不讲究，照老办法从高到低先填饱。
  share(diners, pool, order, camp) {
    const list = order.filter(c => pool[c] > EPS), need = diners.reduce((a, d) => a + d.left, 0);
    if (!diners.length || list.reduce((a, c) => a + pool[c], 0) < need - EPS) return;
    const put = (d, c, v) => { if (v > 0) d.items[c] = (d.items[c] || 0) + v; else if ((d.items[c] += v) <= EPS) delete d.items[c]; };
    // 家常先打底。好菜够全员吃的时候，只有家常就能顶满士气的新手照吃家常；攒到够吃四夜以上，大家都换好的
    const good = list.reduce((a, c) => a + (GRADE[c] >= 2 ? pool[c] : 0), 0);
    if (good < need * 4 - EPS) {
      const home = [...list.filter(c => GRADE[c] === 1), ...list.filter(c => c === 'dry')];
      for (const d of diners) if (good < need - EPS || moraleNeed(d.r) + 2 - camp <= TASTE[1])
        for (const c of home) { const v = take(pool, c, d.left); if (v) { d.left -= v; put(d, c, v); } }
    }
    const raise = (d, goal) => {
      const want = (goal - .499) * d.need, log = [];
      let now = Object.entries(d.items).reduce((a, [c, v]) => a + v * dishPoints(c), 0);
      while (now < want - EPS) {
        // 换掉最差的那样，还空着的先填
        let low = '', amount = d.left, at = 0;
        if (amount <= EPS) { at = Infinity; for (const [c, v] of Object.entries(d.items)) if (dishPoints(c) < at) { at = dishPoints(c); low = c; amount = v; } }
        let pick = '', x = 0, best = Infinity;
        for (const c of list) if (c !== 'dry' && pool[c] > EPS && dishPoints(c) > at) {
          const v = (want - now) / (dishPoints(c) - at), share = v / pool[c];
          if (v <= amount + EPS && share <= 1 && share < best) { best = share; pick = c; x = v; }        // 换得够的里头，挑最不心疼的
        }
        if (!pick) { pick = list.find(c => c !== 'dry' && pool[c] > EPS && dishPoints(c) > at); if (!pick) break; x = Math.min(amount, pool[pick]); }
        x = Math.min(x, amount, pool[pick]);
        pool[pick] -= x; put(d, pick, x); log.push([low, pick, x]);
        if (low) { put(d, low, -x); pool[low] = (pool[low] || 0) + x; } else d.left -= x;
        now += x * (dishPoints(pick) - at);
      }
      if (now >= want - EPS) return;
      for (const [low, c, x] of log.reverse()) { put(d, c, -x); pool[c] += x; if (low) { pool[low] -= x; put(d, low, x); } else d.left += x; }
    };
    for (const gap of [-2, 0, 1, 2]) for (const d of diners) raise(d, Math.min(MOR_CAP, moraleNeed(d.r) + gap) - camp);
    // 还空着的先拿好菜填，从差的往上，再是家常，最后干粮
    const rest = [...list.filter(c => GRADE[c] >= 2).reverse(), ...list.filter(c => GRADE[c] === 1), 'dry'];
    for (const d of diners) for (const c of rest) { const v = take(pool, c, d.left); if (v) { d.left -= v; put(d, c, v); } }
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
