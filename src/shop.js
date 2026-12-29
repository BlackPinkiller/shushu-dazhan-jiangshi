// 工坊：照图纸造武器、造弹药、维修。先排先做，点一张就插到前面。3 级起、每多一座，能多一件同时做，新造的重武器总给别的留一条线。挂在 Sim 上用
import { POSTS, LOADS } from './outposts.js';
import { DEVICES } from './defense.js'; import { NTH } from './retrofit.js';
import { SUP } from './support.js'; import { rand, clamp } from './base.js'; import { nameOf, costOf, workOf, clsOf, atOf, heavy } from './goods.js';
export const QMAX = 6;
// 弹药只造这两样（12-27 她定的：“直接简化为生产弹药和炮弹得了,各枪械得特殊子弹在研发解锁后可以直接使用”）：[零件, 几份]
const BATCH = { ammo: [8, 400], shell: [12, 60] };
// 一批出多少跟着工坊等级涨。炮弹一夜的用量从 32 小时到 95 小时涨三十倍，工坊只快三倍，不涨的话后期全天造炮弹都补不上（12-29 她说“制作不过来”，量出来的）
const YIELD = [1, 1, 1, 1.4, 2.3, 3];
// 占一条线要占很久的
const big = j => j.k === 'gun' && heavy(j.g) || j.k === 'restore';
// 工匠的本事决定品质：五档各几成
export const oddsOf = (l, fine = 0) => { const w = [0, 1, 2, 3, 4].map((q, i) => Math.exp(-((q - l) ** 2) / 1.5) * [1, 1, 1, .85, .5][i] * (i > 1 ? 1 + fine * 3 : 1)), s = w.reduce((a, b) => a + b); return w.map(v => v / s); };
export const Shop = {
  // 好几座的时候，这一单给哪座做最划算：等级够的先，再看改造对不对口
  shopFor(k, g) {
    const L = this.kin('shop'); if (L.length < 2) return L[0] || 'shop';
    const mod = { gun: [['press', 10], ['tools', 8], [g && heavy(g) ? 'crane' : 'rifling', 12]], fix: [['bench', 25], ['service', 15]], ammo: [['reload', 20]], kit: [['reload', 20]] }[k] || [];
    const v = q => (k === 'gun' ? 100 : 12) * this.bLv(q) + mod.reduce((a, [id, n]) => a + n * this.modOn(id, q), 0);
    return L.reduce((a, q) => v(q) > v(a) ? q : a);
  },
  shopInit() { this.jobs = []; this.jid = 0; },
  // 同时能做几件，现在在做哪几件。头一件总在做；新造的重武器最多占到只剩一条线，弹药、维修和轻武器不用等它
  get lanes() { return Math.min(4, this.kin('shop').length + (this.bMax('shop') > 2)); },
  running() {
    const J = this.jobs, n = this.lanes, o = J.slice(0, 1); if (n < 2 || J.length < 2) return o;
    let b = +big(o[0]); for (let i = 1; i < J.length && o.length < n; i++) { if (big(J[i]) && b++ >= n - 1) continue; o.push(J[i]); } return o;
  },
  // 这一件还要多久：工匠平分到在做的几件上
  jobT(j) { return j.left / this.shopPw * Math.max(1, this.running().length); },
  get shopPw() { const night = this.phase === 'night'; let v = 0; for (const [r, q, k] of this.crewAt('工坊')) v += this.unit(r, '工坊') * (night && this.has(r, 'night') ? 1.25 : 1) * k * (this.modOn('belt', q) ? 1.1 : 1) * (this.bLv(q) > 4 ? 1.25 : 1); return v * this.mealK * (1 + this.nearK('ammo', 'shop')) * (this.nearBeds('shop') ? .92 : 1); },
  // 伙房给工坊、研究所加的速度：夜里的夜宵，守住一夜以后白天的庆功宴
  get mealK() { return 1 + (this.phase === 'night' ? this.dishFx('snack') : this.won !== false ? this.dishFx('feast') : 0); },
  shopLv() { return this.seated('工坊').reduce((a, r) => Math.max(a, this.lvOf(r, '工匠')), 0); },
  get odds() { return this.oddsAt(this.jobs[0]); }, oddsAt(j) { const q = this.siteOf(j); return oddsOf(this.shopLv() * .33 + Math.max(0, this.bLv(q) - 1) * .25 + (this.modOn('tools', q) ? .5 : 0), this.topFx('工坊', 'fine')); },
  siteOf(j) { return j && this.bLv(j.site) ? j.site : this.shopFor(j?.k, j?.g); },
  // 缺什么造不了；空就是能造
  makeWhy(id) { const c = clsOf(id), l = this.bMax('shop'); if (!l) return '需要工坊'; if(id==='gustav')return this.posts.railgun===2?'专列已就位':'货运站的专列'; if (!this.know(id)) return '无图纸'; const h = atOf(id); if ((heavy(id) || h > 9) && l < 2 && id !== 'vickers' && id !== 'stokes') return '工坊 2 级'; if (h > 40 && l < 3) return '工坊 3 级'; if (c === 'sup' && h > 50 && l < 4) return '工坊 4 级'; return ''; },
  costOf(id) { const at = this.shopFor('gun', id), c = { ...costOf(id) }, k = (1 - this.topFx('工坊', 'cost')) * (1 - (atOf(id) > this.hourN - 3 ? this.topFx('研究所', 'ncost') : 0)); c.part = Math.round(c.part * k * (this.modOn('press', at) ? .9 : 1) * (this.modOn(heavy(id) ? 'crane' : 'rifling', at) ? .88 : 1)); for (const q in c) if (!c[q]) delete c[q]; return c; },
  workFactor(kind, site = this.shopFor(kind)) {
    if (kind === 'ammo' && this.modOn('reload',site)) return .8;
    if (kind === 'fix' && this.modOn('service',site)) return .75;
    return 1;
  },
  // 一批弹药、一批炮弹：零件、几份
  batch(k) { const at = this.shopFor('ammo'), B = BATCH[k], f = .5 + .5 * Math.min(1, this.hourN / 1.2); return { part: Math.max(1, Math.round(B[0] * f)), n: Math.round(B[1] * YIELD[this.bLv(at)] * (1 + this.ranked('ammo').reduce((a, q, i) => a + NTH[i] * (.3 + (k === 'ammo' ? .15 * this.modOn('case', q) : .2 * this.modOn('powder', q))), 0) + (this.by2(at, 'ammo') ? .1 : 0)) * (this.topFx('工坊', 'bulk') || 1)), work: B[0] * 5 * this.workFactor('ammo') }; },
  fixCost(it) { return Math.max(1, Math.ceil((100 - it.hp) / 100 * (this.modOn('bench', this.shopFor('fix')) ? .75 : 1) * costOf(it.g).part * this.serviceFactor(it.g) * (SUP[it.g] && this.modOn('supplyNet') ? .8 : 1) * (heavy(it.g) ? .42 : .34))); },
  // 损坏程度和维修台影响用料和工时，取整后最多耗费新造一件的一半工时。
  fixWork(it) {
    const work = this.fixCost(it) * 9 * (1 + atOf(it.g) / 60);
    return Math.min(work, workOf(it.g) / 2) * this.workFactor('fix') / (1 + this.topFx('工坊', 'fix'));
  },
  // 下单。g 是哪把枪，造弹的时候是 ammo（弹药）或者 shell（炮弹）；n 几件（弹药几批）；front 插到最前面
  order(k, o, front = 0) {
    if (k === 'device' && !this.bLv('shop')) return '需要工坊';
    if (k === 'device' && (!DEVICES[o.g] || !this.deviceMax(o.g))) return '未解锁';
    if (o.n !== undefined && (!Number.isSafeInteger(o.n) || o.n < 1)) return '数量无效';
    if (k==='gun' && o.g==='gustav' && o.n>1) return '仅有一列';
    if (k==='restore') {
      if (!Object.hasOwn(POSTS,o.g) || (o.n??1)!==1) return '项目无效';
      const why=this.postWhy(o.g);
      if (why) return why;
    }
    if (k==='kit' && (!Object.hasOwn(LOADS,o.g) || !this.linked(o.g) || !this.bLv('shop') || !this.know(o.g) && !this.ownN(o.g))) return '未解锁';
    if(k==='kit' && this.kitWhy(o.g))return this.kitWhy(o.g);
    const recipe = k==='kit' ? this.kitRecipe(o.g) : k==='restore' ? POSTS[o.g] : k === 'device' && this.deviceRecipe(o.g);
    const site = this.shopFor(k, o.g), merge = recipe
      ? k!=='restore' && !o.restock && this.jobs.find(q => q.k === k && q.g === o.g && !q.restock && q.site === site && q.w === recipe.work && q.c.part === recipe.cost.part)
      : k === 'ammo' && this.jobs.find(q => q.k === 'ammo' && q.g === o.g && (q.site || 'shop') === site && q.q === this.batch(o.g).n);
    if (!merge && this.jobs.length >= QMAX + (o.auto || 0)) return '队列已满';
    const j = { id: ++this.jid, k, n: 1, m: 0, ...o, site }; delete j.auto; if (recipe) {
      j.c = recipe.cost;
      j.w = recipe.work / (k==='restore' ? 1+this.topFx('工坊','fix') : 1);
    } else if (k === 'gun') { const w = this.makeWhy(j.g); if (w) return w; j.c = this.costOf(j.g); j.w = workOf(j.g); } else if (k === 'ammo') { if (!this.bLv('shop')) return '需要工坊'; const b = this.batch(j.g); j.c = { part: b.part }; j.w = b.work; j.q = b.n; } else { const it = this.itm(j.u); if (!it || it.fx) return '无法维修'; if (heavy(it.g) && it.hp <= 0 && !this.bLv('shop')) return '需要工坊'; j.g = it.g; j.c = { part: this.fixCost(it) }; j.w = this.fixWork(it); it.fx = j.id; if (it.hp > 0) j.keep = 1; }
    const T = {}; for (const q in j.c) T[q] = j.c[q] * j.n; if (!this.can(T)) { const it = this.itm(j.u); if (it) it.fx = 0; return '材料不足'; } this.pay(T); if (k==='fix' && SUP[j.g]) this.supSet(); if (merge) { merge.n += j.n; if (front) this.jobFirst(merge.id); return ''; } j.left = j.w; if (front) this.jobs.splice(this.frontAt, 0, j); else this.jobs.push(j); this.emit('order', { id: j.id }); return '';
  },
  // 急着要的弹药插在哪儿：台上是新造的重武器、又有别的线空得出来，就排它后面一起做，不把它换下来
  get frontAt() { return this.lanes > 1 && this.jobs.length && big(this.jobs[0]) ? 1 : 0; },
  jobFirst(id) { const i = this.jobs.findIndex(j => j.id === id); if (i < 1) return false; this.jobs.unshift(this.jobs.splice(i, 1)[0]); return true; },
  // 取消：没动工的全退，正在做的退八成
  jobDrop(id) { const i = this.jobs.findIndex(j => j.id === id); if (i < 0) return false; const j = this.jobs.splice(i, 1)[0], k = j.n - 1 + (j.left >= j.w ? 1 : .8 * j.left / j.w); for (const q in j.c) this.add1(q, j.c[q] * k); const it = this.itm(j.u); if (it) { it.fx = 0; if (SUP[it.g]) this.supSet(); } return true; },
  shopStep(dt) {
    let g = 0; while (dt > 1e-9 && this.jobs.length && g++ < 40) {
      const R = this.running(), pw = this.shopPw / R.length; if (!(pw > 0)) return;
      const t = Math.min(dt, ...R.map(j => j.left / pw)); dt -= t; for (const j of R) j.left -= t * pw;
      for (const j of R) if (j.left <= 1e-6) { this.jobDone(j); if (--j.n > 0) { j.m++; j.left = j.w * (1 - Math.min(.4, j.m * this.topFx('工坊', 'line'))); } else this.jobs.splice(this.jobs.indexOf(j), 1); }
    }
  },
  rollQ(j) { const o = this.oddsAt(j); let u = rand(), q = 0; while (q < 4 && (u -= o[q]) > 0) q++; if (this.topFx('工坊', 'first') && this.firstD !== this.night) { this.firstD = this.night; q = Math.max(q, 3); } this.madeN++; const M = this.topFx('工坊', 'master'); if (M && this.madeN % M === 0) q = 4; return q; },
  jobDone(j) {
    if (j.k==='kit' || j.k==='restore') {
      if (j.k==='kit') this.loadFor(j.g).stock++;
      else this.restoreDone(j.g);
      this.emit('madeA',{id:j.g,n:1});
    } else if (j.k === 'device') {
      this.deviceStock[j.g]++;
      this.emit('madeA', {id:j.g,n:1});
    } else if (j.k === 'gun') {
      const q = this.rollQ(j), L = this.seated('工坊').sort((a, b) => this.lvOf(b, '工匠') - this.lvOf(a, '工匠')), r = L[0],
        it = this.itNew(j.g, q, q > 3 ?
          { by: r?.n || '', sp: ['barrel', 'scope', 'rust', 'light'][(rand() * 4) | 0] }
          : q > 2 && r && this.has(r, 'barrel') ? { sp: 'barrel' } : {});
      if (this.topFx('工坊', 'scope') && ['rifle', 'snip'].includes(clsOf(j.g))) it.sc = 1;
      this.made[j.g] = (this.made[j.g] || 0) + 1; if (SUP[j.g]) this.supGet(j.g);
      this.emit('made', { id: j.g, q, u: it.u }); this.handOut(it);
      if (q === 4 && it.by) this.engrave(r, 'make', { name:nameOf(j.g) });
    }
    else if (j.k === 'ammo') { this.add1(j.g, j.q); if (j.g === 'ammo') this.milestones.ammo = 1; this.emit('madeA', { id: j.g, n: j.q }); }
    else { const it = this.itm(j.u); if (it) { const was = it.hp <= 0; it.hp = 100; it.fx = 0; if (SUP[it.g]) this.supGet(it.g); if (this.topFx('研究所', 'rev')) this.labGift(.6); this.emit('fixed', { id: it.g, u: it.u }); if (was) this.handOut(it); } }
  },
  // 新到手的：墙上谁空着手、谁拿的差，就给谁
  handOut(it) { if (!this.auto.gear || SUP[it.g]) return; const L = this.rats.filter(r => !r.hurt && !r.out && !r.lock && this.onWall(r) && r.at !== '装填手' && this.seatFits(r.at, it.g)); let b = null, bs = .2; for (const r of L) { const n = this.itm(r.gun), v = this.worthIt(r, it) / Math.max(.4, n && this.seatFits(r.at, n.g) ? this.worthIt(r, n) : .5) - 1; if (v > bs) { bs = v; b = r; } } if (b) { const n = this.itm(b.gun); if (n && heavy(it.g) && !heavy(n.g)) b.side = b.gun; b.gun = it.u; b.am = 0; this.sync(); } },
  // 自动补弹、自动保养：够几夜用的
  shopAuto() {
    if (!this.bLv('shop') || !this.seated('工坊').length) return; const N = this.supplyNeed(), on = this.running();
    // 离线驻守备两夜，在线备五夜。库存见底时优先补弹。
    if (this.auto.ammo) for (const k of ['ammo', 'shell']) { const v = N[k]; if (!(v > 0) || this.res[k] >= Math.min(v * (this.quiet ? 2 : 5), this.capR(k) * .8)) continue; const j = this.jobs.find(j => j.k === 'ammo' && j.g === k), low = this.res[k] < v * 1.5; if (!j) this.order('ammo', { g: k, auto: +low }, low); else if (low && !on.includes(j)) { this.jobs.splice(this.jobs.indexOf(j), 1); this.jobs.splice(this.frontAt, 0, j); } }
    if (this.auto.fix && this.jobs.length < 4) { const it = this.inv.filter(q => !q.fx && (q.hp < 52 && q.hp > 0 && this.holder(q.u) || SUP[q.g] && q.hp < 30 && this.linked(q.g) && this.loadFor(q.g).target>0 && this.phase==='day')).sort((a, b) => a.hp - b.hp)[0]; if (it) this.order('fix', { u: it.u }, it.hp < 25); }
    if (this.jobs.length < QMAX-1) this.restockDevice();
    if (this.jobs.length < QMAX-1) this.restockSupport();
  },
  // 拆掉：退一些零件；坏的重武器还能摸出一截图纸
  scrapIt(u) { const i = this.inv.findIndex(q => q.u === u); if (i < 0) return 0; const it = this.inv[i]; if (it.g==='gustav' || it.fx || this.holder(u)?.out) return 0; for (const r of [...this.rats, this.me]) { if (r.gun === u) r.gun = 0; if (r.side === u) r.side = 0; } this.inv.splice(i, 1); if (SUP[it.g]) this.supSet(); const n = Math.round(costOf(it.g).part * .3 * (1 + this.topFx('工坊', 'scrap'))); this.add1('part', n); if (heavy(it.g)) { const bp = this.topFx('研究所', 'bpx'); if (bp && this.know(it.g)) this.add1('book', 2); else this.fragAdd(it.g, bp ? 1 : it.hp > 0 ? .7 : .4); } this.sync(); return n; },        // 额外图纸：拆一件就画得出整张；早有这张的，多得两本书
};
