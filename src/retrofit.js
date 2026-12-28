// 槽位和互斥组都属于一座建筑，移动时沿用建筑键。
const pair = (lv, a, b) => ({ lv, options: [a, b].map(([id, n, d]) => ({ id, n, d })) });
export const PLANS = {
  fire: [pair(1, ['awning','避雨棚','多留 1 位访客'], ['stove','引路灯','路过的访客抵达速度 +15%'])],
  radio: [
    pair(1, ['listen','监听台','途中遇袭 −30%，伏击减半'], ['freight','货运频道','搜索物资收益 +15%']),
    pair(2, ['beacon','返航信标','撤退时物资损失率降低 40%'], ['survey','测绘天线','50% 概率多得 1 点熟悉度'])],
  beds: [
    pair(1,['quiet','隔音帘','白天精力恢复 +12%'],['bunk','折叠铺','多容纳 3 只鼠鼠']),
    pair(2,['watch','轮值表','守墙精力消耗降低 15%'],['lamp','夜灯','后勤夜间精力消耗降低 25%'])],
  saw: [
    pair(1,['saws','双人锯','派驻 2 只以上时木料产量 +20%'],['cart','运木车','最高效的伐木工产量 +30%']),
    pair(2,['shed','防雨棚','冬季正常伐木，雨天产量 +20%'],['mill','细锯片','非冬季产量 +10%'])],
  shop: [
    pair(1,['bench','维修台','修理少用 25% 零件'],['press','冲压机','制造新武器节省 10% 零件']),
    pair(2,['tools','精工间','武器品质按工坊高 2 级计算'],['belt','装配间','制造工位 +2，流水线提速 10%']),
    pair(4,['rifling','枪管车床','制造轻武器再省 12% 零件'],['crane','龙门吊','制造重武器再省 12% 零件'])],
  lab: [
    pair(1,['chem','化验台','特殊弹药研究速度 +25%'],['draft','制图桌','武器图纸研究速度 +15%']),
    pair(2,['archive','资料柜','有科学家驻场时研究速度 +25%'],['desk','共研桌','至少 3 位研究员时研究速度 +20%'])],
  farm: [
    pair(1,['water','蓄水池','无人耕作时生长速度 +35%'],['soil','育苗床','有人耕作时收成 +20%']),
    pair(2,['cover','保温膜','反季作物也能生长'],['compost','堆肥箱','当季优势作物收成 +20%'])],
  depot: [
    pair(1,['rack','材料架','本仓木料、零件扩容量 +35%'],['cold','冷藏室','本仓食物、食材扩容量 +50%']),
    pair(2,['stack','军需架','本仓弹药、炮弹扩容量 +50%'],['pack','加固地窖','本仓建材、燃料扩容量 +50%'])],
  med: [
    pair(1,['ward','留观室','伤势恢复速度 +25%'],['aid','急救台','轻伤恢复速度 +45%']),
    pair(2,['surgery','手术灯','重伤恢复速度 +40%'],['cot','临时病床','增加 3 张病床'])],
  board: [pair(1,['drill','靶场','驻场教官的战斗教学效果 +100%'],['class','教室','驻场教官的后勤教学效果 +100%'])],
  smoke: [pair(1,['salt','腌肉架','营地每餐用量降低 8%'],['dried','风干架','探索口粮消耗降低 15%'])],
  ammo: [pair(1,['powder','装药机','炮弹增产基础产量的 20%'],['case','弹壳回收','子弹增产基础产量的 15%'])],
  table: [pair(1,['tea','热茶炉','在此用餐者夜间休息恢复 +35%'],['boxed','早餐摊','在此用餐者白天精力恢复 +8%'])]
};
const lookup = Object.fromEntries(Object.entries(PLANS).flatMap(([k,L]) => L.flatMap((p,i) => p.options.map(a => [a.id, { k, i, lv:p.lv }]))));
export const Retrofit = {
  modOn(id, k = lookup[id]?.k) {
    const p = lookup[id];
    return !!p && k?.split('_')[0] === p.k && this.mods?.[k]?.[p.i] === id && this.bLv(k) >= p.lv;
  },
  // 一项工作只使用一个场地，工位按该座的容量依次分配。
  workSite(base, index) {
    const sites = this.kin(base);
    for (const k of sites) {
      index -= base === 'lab' ? 2 * this.bLv(k) : base === 'saw' ? 3 : 2;
      if (index < 0) return k;
    }
    return sites.at(-1) || null;
  },
  modCount(id) { return this.kin(lookup[id].k).filter(k => this.modOn(id, k)).length; },
  modPrice(id, k = lookup[id].k) {
    const p = lookup[id], mult = this.mods[k]?.[p.i] ? 2 : 1;
    return { wood: [18,90,280][p.i] * mult, part: [6,42,170][p.i] * mult };
  },
  modWhy(id, k = lookup[id]?.k) {
    const p = lookup[id];
    if (!p || k?.split('_')[0] !== p.k || this.bLv(k) < p.lv) return '等级不足';
    if (this.upOf(k)) return '施工中';
    if (this.modOn(id, k)) return '已安装';
    if (p.k === 'beds' && p.i === 0 && this.modOn('bunk', k) && this.beds - 3 < this.rats.length) return '床位不足';
    if (this.modOn('belt', k) && p.i === 1 && this.seated('工坊').length > this.seatCap('工坊') - 2) return '需空出 2 个工位';
    if (this.phase !== 'day' || this.dusk) return '白天改造';
    return this.can(this.modPrice(id, k)) ? '' : '材料不足';
  },
  install(id, k = lookup[id]?.k) {
    if (this.modWhy(id, k)) return false;
    const { i } = lookup[id];
    this.pay(this.modPrice(id, k));
    (this.mods[k] ||= [])[i] = id;
    this.sync();
    return true;
  },
};
