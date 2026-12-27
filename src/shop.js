// 工坊：照图纸造武器、造弹药、维修。先排先做，点一张就插到前面。挂在 Sim 上用
import { GUN } from './arms.js'; import { SUP } from './support.js'; import { rand, clamp } from './base.js'; import { CL, costOf, workOf, clsOf, atOf, heavy, shellGun, nameOf } from './goods.js'; import { nightAmmo } from './stock.js';
export const QMAX = 6;
// 工匠的本事决定品质：五档各几成
export const oddsOf = (l, fine = 0) => { const w = [0, 1, 2, 3, 4].map((q, i) => Math.exp(-((q - l) ** 2) / 1.5) * [1, 1, 1, .85, .5][i] * (i > 1 ? 1 + fine * 3 : 1)), s = w.reduce((a, b) => a + b); return w.map(v => v / s); };
export const Shop = {
  shopInit() { this.jobs = []; this.jid = 0; },
  get shopPw() { const L = this.seated('工坊'), night = this.phase === 'night'; let v = 0; for (const r of L) v += this.unit(r, '工坊') * (night && this.tired(r) && this.has(r, 'night') ? 1.15 : 1); return v * (1 + this.nearK('ammo', 'shop')) * (this.nearBeds('shop') ? .92 : 1); },
  shopLv() { return this.seated('工坊').reduce((a, r) => Math.max(a, this.lvOf(r, '工匠')), 0); },
  get odds() { return oddsOf(this.shopLv() * .33 + Math.max(0, this.bLv('shop') - 1) * .25, this.topFx('工坊', 'fine')); },
  // 缺什么造不了；空就是能造
  makeWhy(id) { const c = clsOf(id), l = this.bLv('shop'); if (!l) return '需要工坊'; if (!this.know(id)) return '无图纸'; const h = atOf(id); if ((heavy(id) || h > 9) && l < 2 && id !== 'vickers' && id !== 'stokes') return '工坊 2 级'; if (h > 40 && l < 3) return '工坊 3 级'; if (c === 'sup' && h > 50 && l < 4) return '工坊 4 级'; return ''; },
  costOf(id) { const c = { ...costOf(id) }, k = (1 - this.topFx('工坊', 'cost')) * (1 - (atOf(id) > this.hourN - 3 ? this.topFx('研究所', 'ncost') : 0)); c.part = Math.round(c.part * k); for (const q in c) if (!c[q]) delete c[q]; return c; },
  // 一批弹药：零件、几份
  batch(id, k = 0) { const B = CL[clsOf(id)].bat, f = .5 + .5 * Math.min(1, this.hourN / 1.2); return B ? { part: Math.max(1, Math.round(B[0] * f * (1 + .5 * k))), n: Math.round(B[1] * (1 + .3 * this.bSum('ammo') + this.nearK('shop', 'ammo')) * (this.topFx('工坊', 'bulk') || 1)), work: B[0] * 5 * (1 + .3 * k) } : null; },
  fixCost(it) { return Math.max(1, Math.ceil((100 - it.hp) / 100 * costOf(it.g).part * (heavy(it.g) ? .42 : .34))); }, fixWork(it) { return this.fixCost(it) * 9 * (1 + atOf(it.g) / 60) / (1 + this.topFx('工坊', 'fix')); },
  // 下单。n 几件（弹药几批）；front 插到最前面
  order(k, o, front = 0) {
    if (this.jobs.length >= QMAX) return '队列已满'; const j = { id: ++this.jid, k, n: 1, m: 0, ...o }; if (k === 'gun') { const w = this.makeWhy(j.g); if (w) return w; j.c = this.costOf(j.g); j.w = workOf(j.g); } else if (k === 'ammo') { if (!this.bLv('shop')) return '需要工坊'; const b = this.batch(j.g, j.a); if (!b || !this.amHas(j.g, j.a)) return '无图纸'; const q = this.jobs.find(q => q.k === 'ammo' && q.g === j.g && q.a === j.a); j.c = { part: b.part }; j.w = b.work; j.q = b.n; if (q && this.can(j.c)) { this.pay(j.c, j.n); q.n += j.n; return ''; } } else { const it = this.itm(j.u); if (!it || it.fx) return '无法维修'; if (heavy(it.g) && it.hp <= 0 && !this.bLv('shop')) return '需要工坊'; j.g = it.g; j.c = { part: this.fixCost(it) }; j.w = this.fixWork(it); it.fx = j.id; if (it.hp > 0) j.keep = 1; }
    const T = {}; for (const q in j.c) T[q] = j.c[q] * j.n; if (!this.can(T)) { const it = this.itm(j.u); if (it) it.fx = 0; return '材料不足'; } this.pay(T); j.left = j.w; if (front) this.jobs.unshift(j); else this.jobs.push(j); this.emit('order', { id: j.id }); return '';
  },
  jobFirst(id) { const i = this.jobs.findIndex(j => j.id === id); if (i < 1) return false; this.jobs.unshift(this.jobs.splice(i, 1)[0]); return true; },
  // 取消：没动工的全退，正在做的退八成
  jobDrop(id) { const i = this.jobs.findIndex(j => j.id === id); if (i < 0) return false; const j = this.jobs.splice(i, 1)[0], k = j.n - 1 + (j.left >= j.w ? 1 : .8 * j.left / j.w); for (const q in j.c) this.add1(q, j.c[q] * k); const it = this.itm(j.u); if (it) it.fx = 0; return true; },
  shopStep(dt) { if (!this.jobs.length) return; let pw = this.shopPw * dt, g = 0; while (pw > 0 && this.jobs.length && g++ < 20) { const j = this.jobs[0], v = Math.min(pw, j.left); j.left -= v; pw -= v; if (j.left > 1e-6) return; this.jobDone(j); if (--j.n > 0) { j.m++; j.left = j.w * (1 - Math.min(.4, j.m * this.topFx('工坊', 'line'))); } else this.jobs.splice(this.jobs.indexOf(j), 1); } },
  rollQ() { const o = this.odds; let u = rand(), q = 0; while (q < 4 && (u -= o[q]) > 0) q++; if (this.topFx('工坊', 'first') && this.firstD !== this.night) { this.firstD = this.night; q = Math.max(q, 3); } this.madeN++; const M = this.topFx('工坊', 'master'); if (M && this.madeN % M === 0) q = 4; return q; },
  jobDone(j) {
    if (j.k === 'gun') { const q = this.rollQ(), L = this.seated('工坊').sort((a, b) => this.lvOf(b, '工匠') - this.lvOf(a, '工匠')), r = L[0], it = this.itNew(j.g, q, q > 3 ? { by: r?.n || '', sp: ['barrel', 'scope', 'rust', 'light'][(rand() * 4) | 0] } : q > 2 && r && this.has(r, 'barrel') ? { sp: 'barrel' } : {}); this.made[j.g] = (this.made[j.g] || 0) + 1; if (SUP[j.g]) this.supGet(j.g); this.emit('made', { id: j.g, q, u: it.u }); this.handOut(it); }
    else if (j.k === 'ammo') { if (j.a) { const k = j.g + ':' + j.a; this.amo[k] = Math.min(this.amCap(j.g), (this.amo[k] || 0) + j.q); } else this.add1(shellGun(j.g) ? 'shell' : 'ammo', j.q); this.emit('madeA', { id: j.g, a: j.a || 0, n: j.q }); }
    else { const it = this.itm(j.u); if (it) { const was = it.hp <= 0; it.hp = 100; it.fx = 0; if (was && SUP[it.g]) this.supGet(it.g); if (this.topFx('研究所', 'rev')) this.labGift(.6); this.emit('fixed', { id: it.g, u: it.u }); if (was) this.handOut(it); } }
  },
  amCap(id) { return Math.round((this.batch(id, 1)?.n || 100) * 60 * (1 + this.bLv('depot'))); },
  // 新到手的：墙上谁空着手、谁拿的差，就给谁
  handOut(it) { if (!this.auto.gear || SUP[it.g]) return; const L = this.rats.filter(r => !r.hurt && !r.out && !r.lock && this.onWall(r) && r.at !== '装填手' && this.seatFits(r.at, it.g)); let b = null, bs = .2; for (const r of L) { const n = this.itm(r.gun), v = this.worthIt(r, it) / Math.max(.4, n && this.seatFits(r.at, n.g) ? this.worthIt(r, n) : .5) - 1; if (v > bs) { bs = v; b = r; } } if (b) { const n = this.itm(b.gun); if (n && heavy(it.g) && !heavy(n.g)) b.side = b.gun; b.gun = it.u; b.am = 0; this.sync(); } },
  // 自动补弹、自动保养：够几夜用的
  shopAuto() {
    if (!this.bLv('shop') || !this.seated('工坊').length) return; const N = this.needAmmo(), D = 5, has = (g, a) => this.jobs.some(j => j.k === 'ammo' && (a ? j.g === g && j.a === a : !j.a && shellGun(j.g) === shellGun(g)));
    if (this.auto.ammo) { const S = this.slots.filter(s => s.r && s.g !== 'c96').map(s => s.g); for (const [k, v] of [['ammo', N.ammo], ['shell', N.shell]]) if (v > 0 && this.res[k] < Math.min(v * D, this.capR(k) * .8)) { const id = S.filter(g => shellGun(g) === (k === 'shell') && CL[clsOf(g)].bat && nightAmmo(g)).sort((a, b) => CL[clsOf(b)].bat[1] / CL[clsOf(b)].bat[0] - CL[clsOf(a)].bat[1] / CL[clsOf(a)].bat[0])[0]; const low = this.res[k] < v * 1.5; if (id && !has(id)) this.order('ammo', { g: id, a: 0, n: 1 }, low); else if (id && low && this.jobs[0].k !== 'ammo') this.jobFirst(this.jobs.find(j => j.k === 'ammo' && !j.a && shellGun(j.g) === (k === 'shell'))?.id); }        // 见底了：已经排着的那批弹药插到最前面
      for (const k in N.sp) { const [g, a] = k.split(':'); if ((this.amo[k] || 0) < N.sp[k] * D && !has(g, +a)) this.order('ammo', { g, a: +a, n: 1 }); } }
    if (this.auto.fix && this.jobs.length < 4) { const it = this.inv.filter(q => !q.fx && q.hp > 0 && q.hp < 52 && this.holder(q.u)).sort((a, b) => a.hp - b.hp)[0]; if (it) this.order('fix', { u: it.u }, it.hp < 25); }
  },
  // 拆掉：退一些零件；坏的重武器还能摸出一截图纸
  scrapIt(u) { const i = this.inv.findIndex(q => q.u === u); if (i < 0) return 0; const it = this.inv[i]; if (it.fx || this.holder(u)?.out) return 0; for (const r of [...this.rats, this.me]) { if (r.gun === u) r.gun = 0; if (r.side === u) r.side = 0; } this.inv.splice(i, 1); const n = Math.round(costOf(it.g).part * .3 * (1 + this.topFx('工坊', 'scrap'))); this.add1('part', n); if (heavy(it.g)) { const bp = this.topFx('研究所', 'bpx'); if (bp && this.know(it.g)) this.add1('book', 2); else this.fragAdd(it.g, bp ? 1 : it.hp > 0 ? .7 : .4); } this.sync(); return n; },        // 额外图纸：拆一件就画得出整张；早有这张的，多得两本书
};
