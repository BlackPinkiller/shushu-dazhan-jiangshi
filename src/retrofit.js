// 槽位和互斥组都属于一座建筑，移动时沿用建筑键。
const pair = (lv, a, b) => ({ lv, options: [a, b].map(([id, n, d]) => ({ id, n, d })) });
export const PLANS = {
  fire: [pair(1, ['awning','避雨棚','多留 1 位访客'], ['stove','引路灯','访客更容易找到营地'])],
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
// 扩建也是主楼的一个永久槽位。追加在旧槽位之后，原存档的选择仍按原下标读取。
const wings = {
  beds: pair(1, ['sickroom','静养间','住客养伤速度 +20%'],['restroom','休息间','住客夜间休息恢复 +35%']),
  fire: pair(1, ['lodging','留客席','路过的访客多留 2 夜'],['hiring','招工台','路过的访客优先补齐缺少的职业']),
  shop: pair(1, ['reload','装弹间','弹药和炮弹工时 −20%'],['service','检修间','武器维修工时 −25%']),
  saw: pair(1, ['lumber','堆木场','木料容量 +25%'],['joinery','木工间','建造和升级少用 10% 木料']),
  lab: pair(1, ['skylight','采光室','白天研究速度 +20%'],['nightlab','夜研室','夜间研究速度 +30%']),
  radio: pair(1, ['silence','静默台','探索隐蔽率 +8%'],['dispatch','救援席','探索战斗受伤概率 −15%'])
};
for (const [k, plan] of Object.entries(wings)) PLANS[k].push({...plan, expand:true});
// 旧存档的第三项是扩建，后续通信设备按原下标追加。
PLANS.radio.push(
  pair(1,['fastLink','直通专线','支援响应时间 −20%'],['spotNet','前沿观测','炮击与空袭散布 −25%']),
  pair(2,['supplyNet','补给调度','支援装箱及保养零件 −20%'],['dualNet','双频联络','不同据点可同时呼叫'])
);
const lookup = Object.fromEntries(Object.entries(PLANS).flatMap(([k,L]) => L.flatMap((p,i) => p.options.map(a => [a.id, { k, i, n:a.n, lv:p.lv, expand:p.expand }]))));
// 同一种造好几座，头一座全额，往后一座比一座打折（12-29 她定的：能造多座，“强度也按多座平衡, 只是别默认玩家会造多座”）。难度只照一座算
export const NTH = [1, .7, .5, .35, .25, .2];
const CREW = { 工坊: 'shop', 研究所: 'lab', 林地: 'saw', 训练场: 'board', 医务室: 'med' };
export const Retrofit = {
  modOn(id, k = lookup[id]?.k) {
    const p = lookup[id];
    return !!p && k?.split('_')[0] === p.k && this.mods?.[k]?.[p.i] === id && this.bLv(k) >= p.lv;
  },
  // 等级高的排前头，先坐满它
  ranked(base) { const L = this.kin(base); return L.length < 2 ? L : L.sort((a, b) => this.bLv(b) - this.bLv(a)); },
  nthOf(k) { return Math.max(0, this.ranked(k.split('_')[0]).indexOf(k)); },
  // 第几座、算几成。床位和仓库照实加，工坊各干各的，都不打折
  nthTx(k, i = this.nthOf(k)) { return i > 0 && ['lab', 'saw', 'board', 'ammo'].includes(k.split('_')[0]) ? `${Math.round(NTH[i] * 100)}%` : ''; },
  seatsAt(base, k, i) {
    const l = this.bLv(k), first = i ? 0 : 1;
    if (base === 'shop') return 2 * l + 2 * this.modOn('belt', k);
    if (base === 'lab') return 2 * l + first * Math.min(4, this.sciN || 0);
    if (base === 'saw') return 3 + first * (l > 2 ? 3 : l > 1 ? 1 : 0);
    if (base === 'med') return 2 * l;
    return 2 + first * (this.bMax('shop') > 2 ? 2 : 0);
  },
  siteCap(k) { return this.seatsAt(k.split('_')[0], k, this.nthOf(k)); },
  // 这个岗位上谁在哪一座。派到某一座的（r.ws）就在那一座；没指定的，本事大的先去头一座。
  // 工坊各有各的活（12-29 她要的：“他不应该是个单独的新的工坊制作页面吗”），坐下就不自己换座
  siteMap(role) {
    const base = CREW[role], M = new Map(), own = base === 'shop', K = this.kin(base), L = this.staff(role);
    if (K.length < 2) { for (const r of L) { M.set(r, K[0] || ''); if (own) r.ws = K[0]; } return M; }
    const R = this.ranked(base), room = new Map(R.map((k, i) => [k, this.seatsAt(base, k, i)])), rest = [];
    const sit = (r, k) => { M.set(r, k); room.set(k, room.get(k) - 1); };
    for (const r of L) if (room.get(r.ws) > 0) sit(r, r.ws); else rest.push(r);
    if (rest.length > 1 && !own) { const v = new Map(rest.map(r => [r, role === '研究所' ? this.labOne(r) : this.unit(r, role) * (role === '林地' ? 1 + this.has(r, 'wood') : 1)])); rest.sort((a, b) => v.get(b) - v.get(a)); }
    for (const r of rest) {
      const free = R.filter(k => room.get(k) > 0), used = new Set(M.values());
      const k = own && free.find(k => !used.has(k) && this.jobsAt(k).length) || free[0] || R[0];
      sit(r, k); if (own) r.ws = k;
    }
    return M;
  },
  siteAt(r, role = this.busyAt(r) || r.at) { return CREW[role] ? this.siteMap(role).get(r) || '' : ''; },
  // 某一座的花名册；crewIn 只算眼下真在岗的
  siteStaff(role, k) { const M = this.siteMap(role); return this.staff(role).filter(r => M.get(r) === k); },
  crewIn(role, k) { const M = this.siteMap(role); return this.seated(role).filter(r => M.get(r) === k); },
  // 在岗的各在哪一座、那一座算几成
  crewAt(role) { const M = this.siteMap(role), at = new Map(this.ranked(CREW[role]).map((k, i) => [k, NTH[i]])); return this.seated(role).map(r => [r, M.get(r), at.get(M.get(r)) ?? 1]); },
  modCount(id) { return this.kin(lookup[id].k).filter(k => this.modOn(id, k)).length; },
  modPrice(id) {
    const p = lookup[id];
    if (p.expand) return { wood:45, part:12 };
    return { wood: [18,90,280,150,420][p.i], part: [6,42,170,65,230][p.i] };
  },
  modName(id) { return lookup[id].n; },
  modTime(id) { return lookup[id].expand ? 90 : [45,150,420,210,540][lookup[id].i]; },
  modWhy(id, k = lookup[id]?.k) {
    const p = lookup[id];
    if (!p || k?.split('_')[0] !== p.k || this.bLv(k) < p.lv) return '等级不足';
    if (this.upOf(k)) return '施工中';
    if (this.modOn(id, k)) return '已安装';
    if (this.mods[k]?.[p.i]) return '已定型';
    if (this.ups.length >= 3) return '最多同时建造 3 处';
    return this.can(this.modPrice(id, k)) ? '' : '材料不足';
  },
  install(id, k = lookup[id]?.k, crew = []) {
    if (this.modWhy(id, k)) return false;
    return this.beginWork({k, lv:this.bLv(k), mod:id, expand:lookup[id].expand, w:this.modTime(id), c:this.modPrice(id), compact:true}, crew);
  },
  finishMod(u) {
    const plan = lookup[u.mod];
    (this.mods[u.k] ||= [])[plan.i] = u.mod;
    // 保持施工前后的订单进度比例，新增批次并入原队列时也按新工时生产。
    if (plan.expand && plan.k === 'shop') {
      for (const j of this.jobs) if ((j.site || 'shop') === u.k) {
        const scale = this.workFactor(j.k==='kit'?'ammo':j.k,u.k);
        j.w *= scale;
        j.left *= scale;
      }
    }
  },
};
