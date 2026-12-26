// 研发、买枪、发枪、换弹药、存档。挂在 Sim 上用
import { LINES, LINE, GUN, SLOT18 } from './arms.js';
import { SKILLS, SUP, OLDSK, SK_MAX } from './support.js';
import { wallHOf, nightAt } from './base.js'; import * as SIM from './sim.js'; const FIRST = () => SIM.FIRST;
import { cmdNew, CSK, CMAX } from './cmd.js'; import { campNew, CROP, STAGE } from './camp.js'; import { seasonOf, WIN } from './weather.js'; import { BUILD } from './build.js'; import { POST } from './post.js'; import { PLACE } from './squad.js';
const MODC = [0, 900, 12000, 12000, 52000, 120000, 300000, 480000, 700000], MODK = [1, 5, 14, 40, 110];          // 支援和技能升一级多少零件：看它是第几代，再乘第几级的倍数
const WIRE3 = [0, 1, 5, 10];        // 以前的单层、双层、三层铁丝网算现在几级
// 三条研发同时走：武器、支援装备、技能。打死丧尸得的研发点三条各记一份
export const TRK = ['gun', 'sup', 'sk'], trkOf = id => GUN[id] ? 'gun' : SUP[id] ? 'sup' : 'sk';
// 12-25 把夜数拉长了十几倍，枪价、研发点跟着涨：以前的档换算过来，尸潮多大、背景沦陷到哪、手里的钱值多少都跟原来一样
const PF = [1, 1, 80, 72, 69, 83], stretch = d => { const n = d.night, k = [1, 3, 4, 6, 12, 16, 18, 20, 26, 34, 45, 55][Math.min(n, 11)], pts = {}; for (const id in d.pts || {}) { const q = GUN[id] || SUP[id] || SKILLS[id]; if (q && q.rp) pts[id] = Math.min(q.rp * .95, d.pts[id] * PF[q.rank]); } return { ...d, night0: n, night: nightAt(n), best: d.best ? nightAt(d.best) : 0, prog: d.prog ?? n - 1, money: Math.round(d.money * k), inc: 0, bank: (d.bank || 0) * 10, pts }; };
export const Tech = {
  has(id) { return this.done.has(id); },
  item(id) { return GUN[id] || SUP[id] || SKILLS[id]; },
  // 能不能研发：同一条线上一格要先有；支援装备和技能还要先有同一代的枪，免得炮比枪先进太多
  rankOK(r) { return r < 2 || LINES.some(l => l.guns.some(q => q.rank >= r && !q.bp && this.has(q.id))); },
  open(id) { if (this.has(id) || this.item(id).bp) return false; const g = GUN[id]; if (g) return !g.prev || this.has(g.prev.id); const k = SUP[id] || SKILLS[id]; return (!k.prev || this.has(k.prev.id)) && this.rankOK(k.rank); },
  need(id) { return this.item(id).rp; },
  get cur() { return this.curs.gun; }, set cur(v) { this.curs.gun = v; },
  isCur(id) { return this.curs[trkOf(id)] === id; },
  study(id) { if (!this.open(id)) return false; const t = trkOf(id); this.curs[t] = id; this.useBank(t); return true; },
  useBank(t) { const b = this.banks[t]; if (this.curs[t] && b) { this.banks[t] = 0; this.addTo(t, b); } },
  addRP(v, line) { this.rpA = (this.rpA || 0) + v; this.addTo('gun', line && GUN[this.curs.gun]?.line === line ? v * 2 : v); this.addTo('sup', v); this.addTo('sk', v); },
  addTo(t, v) {
    const c = this.curs[t]; if (!c) { this.banks[t] += v; return; } const n = this.need(c), p = (this.pts[c] || 0) + v; if (p < n) { this.pts[c] = p; return; }
    delete this.pts[c]; this.done.add(c); this.curs[t] = null; this.banks[t] += p - n; if (t === 'sk') this.deckIn(c); this.emit('done', { id: c }); this.nextStudy(); this.useBank(t);
  },
  // 研发完了自己接着挑下一样：先便宜的，用得多的兵种占先。她随时能改
  nextStudy() { const use = {}; for (const s of this.slots) if (s.g) use[s.type] = (use[s.type] || 0) + 1; const L = { gun: Object.keys(GUN), sup: Object.keys(SUP), sk: Object.keys(SKILLS).filter(k => !SKILLS[k].items) };
    for (const t of TRK) { if (this.curs[t]) continue; let b = null, bs = 1e99; for (const id of L[t]) { if (!this.open(id)) continue; const v = (this.need(id) - (this.pts[id] || 0)) / (GUN[id] ? .6 + .4 * Math.min(4, use[GUN[id].line] || 0) : 1); if (v < bs) { bs = v; b = id; } } this.curs[t] = b; } },
  get rankTop() { let t = 1; for (const id of this.done) if (GUN[id] && !GUN[id].bp) t = Math.max(t, GUN[id].rank); return t; },
  // ---- 升级：0 弹药、1 人员训练、2 校射（只有支援装备有）。支援装备五级，技能三级 ----
  mod(k, w) { return this.mods[k]?.[w] || 0; }, modMax(k) { return SKILLS[k].items ? 5 : 3; }, modWays(k) { return SKILLS[k].items ? 3 : 2; },
  modCost(k, w) { const l = this.mod(k, w); return l >= this.modMax(k) || w >= this.modWays(k) ? 1e99 : Math.round(MODC[Math.max(1, SKILLS[k].rank)] * MODK[l] * (w === 2 ? .6 : 1) / 10) * 10; },
  buyMod(k, w) { const c = this.modCost(k, w); if (!this.hasSk(k) || this.money < c) return false; this.money -= c; (this.mods[k] ||= [0, 0, 0])[w] = this.mod(k, w) + 1; return true; },
  // ---- 墙上 ----
  opened(s) { return this.night >= s.night; },
  fits(s, id) { const g = GUN[id]; return g.L.row === s.row && (!s.only || s.only === g.line) && this.has(id); },
  // 换上这把枪要多少零件：仓库里有就不用买
  capped(id) { const g = GUN[id]; return !!g.bp && !(this.rack[id] > 0) && this.own(id) >= g.bp; },        // 图纸造的枪炮有件数限制
  price(s, id) { return (s.g === id || this.rack[id] > 0 ? 0 : GUN[id].cost); },
  give(s, id, ammo) {
    if (s.g === id || !this.opened(s) || !this.fits(s, id) || this.capped(id)) return false; const c = this.price(s, id); if (this.money < c) return false; this.money -= c; const was = s.g; if (this.rack[id] > 0) this.rack[id]--; if (was) this.rack[was] = (this.rack[was] || 0) + 1;
    this.arm(s, id, ammo ?? this.pref[id] ?? 0); s.cd = .6; this.trimLd(s); this.fillLd(); this.emit('build', { x: s.x, z: s.z, y: this.wallH + s.y, i: s.i, k: was ? 'swap' : 'new' }); return true;
  },
  load_(s, k) { const g = s.G; if (!g || !g.ammo[k] || s.am === k) return false; s.am = k; this.pref[g.id] = k; if (g.kind !== 'fire') { s.mag = 0; s.rl = 0; } return true; },
  arm(s, id, am = 0) { const g = GUN[id]; s.g = id; s.G = g; s.type = g.line; s.am = g.ammo[am] ? am : 0; s.x = g.x; this.idle(s); s.mag = g.mag || 0; },
  idle(s) { Object.assign(s, { cd: 1, aim: -.2, aimT: -.2, rec: 0, cyc: 1, on: 0, heat: 0, pin: 0, dir: 1, tid: -1, ti: -1, tb: null, rl: 0, bn: 0, ft: 0, gc: null, tk: 0, wt: 0, tg: null, nb: 0 }); if (s.G) s.mag = s.G.mag || 0; },
  // 枪架上的旧枪能卖
  sell(id) { if (!(this.rack[id] > 0)) return false; this.rack[id]--; this.money += Math.round(GUN[id].cost * .4); return true; },
  // ---- 存档 ----
  save() { return { v: 11, wx: this.wx, autoP: this.autoP, foe: this.foe, myAuto: this.myAuto ? 1 : 0, autoSh: this.autoSh, autoSk: this.autoSk ? 1 : 0, cmd: this.cmd, camp: this.camp, fed: this.fed, mfx: this.mfx, sqs: this.sqs, sqK: this.sqK, bpS: this.bpS, found: this.found, sqAuto: this.sqAuto, sqGun: this.sqGun, sqLuck: this.sqLuck, sqLog: this.sqLog, nPart: this.nPart, nRP: this.nRP, myK: this.my.kills, loot: this.loot, lootN: this.lootN, lootQ: this.lootQ, bossN: this.bossN, bossQ: this.bossQ, bossK: this.bossK, eN: this.eN, rN: this.rN, curs: this.curs, banks: this.banks, scrap: this.scrap, mods: this.mods, money: this.money, night: this.night, best: this.best, wall: this.wall, slots: this.slots.map(s => s.g ? [s.g, s.am, s.r ? s.r.id : 0, s.hold ? 1 : 0, s.lds[0] ? s.lds[0].id : 0, s.lds[1] ? s.lds[1].id : 0] : 0), rats: this.rats, cands: this.cands, ruid: this.ruid, sup: this.sup, sown: this.sown, deck: this.deck, rack: this.rack, pref: this.pref, done: [...this.done], pts: this.pts, f: this.fslots.map(s => [s.type, s.lv]), kills: this.kills, inc: this.inc, incR: this.incR, at: Date.now(), losses: this.losses, prog: this.prog }; },
  load(d) {
    this.retree = d.v < 7; this.newV = d.v < 9 ? 1 : d.v < 10 ? 2 : d.v < 11 ? 3 : 0; if (d.v < 4 || !d.v) d = stretch(d); this.night = d.night; this.best = d.best || 0; this.scrap = d.scrap || 0; this.mods = {}; for (const k in d.mods || {}) { const q = OLDSK[k] || k, a = this.mods[q] || [0, 0]; if (SKILLS[q]) this.mods[q] = [Math.max(a[0], d.mods[k][0]), Math.max(a[1], d.mods[k][1]), Math.max(a[2] || 0, d.mods[k][2] || 0)]; }
    this.loot = d.loot || {}; this.lootN = d.lootN || 0; this.lootQ = d.lootQ || []; this.bossN = d.bossN || 0; this.bossQ = d.bossQ || []; this.bossK = d.bossK || 0; this.eN = d.eN || 0; this.rN = d.rN || 0; this.curs = { gun: null, sup: null, sk: null }; this.banks = { gun: 0, sup: 0, sk: 0, ...d.banks }; this.kills = d.kills || 0; this.losses = d.losses || 0; this.prog = d.prog ?? d.night - 1; this.money = d.money;
    const known = k => GUN[k] || SUP[k] || SKILLS[k] && !SKILLS[k].items;
    if (d.v >= 3) { this.wall = d.wall; this.inc = d.inc || 0; this.incR = d.incR || 0; this.done = new Set([...this.done, ...d.done.filter(known)]); for (const c of d.curs ? Object.values(d.curs) : [d.cur]) if (c && known(c) && !this.done.has(c)) this.curs[trkOf(c)] = c; this.pts = d.pts || {}; for (const id in this.pts) { const q = GUN[id] || SUP[id] || SKILLS[id]; if (!q || this.done.has(id)) { if (q) this.banks[trkOf(id)] += this.pts[id]; delete this.pts[id]; } else if (this.pts[id] >= q.rp) { this.banks[trkOf(id)] += this.pts[id] - q.rp; this.done.add(id); delete this.pts[id]; for (const t of TRK) if (this.curs[t] === id) this.curs[t] = null; } } if (d.bank) this.banks.gun += d.bank; this.rack = d.rack || {}; this.pref = d.pref || {};
      for (const s of this.slots) { s.g = s.G = s.type = null; s.r = null; s.lds = [null, null]; } d.slots.forEach((q, i) => { const s = this.slots[d.v < 5 ? SLOT18(i) : i]; if (q && GUN[q[0]] && s) { this.arm(s, q[0], q[1]); s.hold = q[3] || 0; } }); d.f.forEach(([t, l], i) => { this.fslots[i].type = t; this.fslots[i].lv = d.v < 8 && t === 'wire' ? WIRE3[l] : l; }); }
    else this.old(d);
    if (!(d.v >= 9)) this.old8();
    if (d.v >= 5) { this.rats = d.rats; this.cands = d.cands || []; this.ruid = d.ruid; d.slots.forEach((q, i) => { if (q && q[2] && this.slots[i]) this.slots[i].r = this.ratOf(q[2]); if (q && this.slots[i]) for (const j of [0, 1]) if (q[4 + j]) this.slots[i].lds[j] = this.ratOf(q[4 + j]); }); this.sup = d.sup; this.sown = d.sown; this.deck = d.deck.filter(k => SKILLS[k] && !SKILLS[k].items).slice(0, SK_MAX); if (d.v < 6) { this.ldOld(Math.max(1, Math.round(this.rats.reduce((a, r) => a + r.lv, 0) / this.rats.length))); this.crewed = 6; } this.tune(); }
    else { // 以前的档：研发过的支援装备都算买过，用最新的那件；墙上的鼠鼠补成名册里的
      this.sown = {}; this.sup = {}; this.deck = []; for (const id in SUP) if (this.done.has(id)) { for (let q = SUP[id].prev; q; q = q.prev) this.done.add(q.id); } for (const id in SUP) if (this.done.has(id)) { this.sown[id] = 1; this.sup[SUP[id].line] = id; } for (const k of ['log', 'drum', 'flare', 'glare']) if (this.hasSk(k)) this.deckIn(k); this.ratOld(); this.crewed = true; }
    if (!(d.v >= 10)) this.old9(); this.camps(d); this.reRow(); if (!(d.v >= 10)) this.medOld(); this.wxLoad(d); if (d.foe) this.foe = d.foe; else this.foeOld(FIRST()); this.nextStudy(); for (const t of TRK) this.useBank(t); if (d.night0 > 1 && !this.moved) this.slowed = [d.night0, d.night]; this.wallH = wallHOf(this.wall); this.replan();
  },
  // 12-26 科技树加长以前的档：已经研发到哪一格，那一格前面新插进来的都算会了
  old8() { for (const l of LINES) { let k = -1; l.guns.forEach((g, i) => { if (!g.bp && this.done.has(g.id)) k = i; }); for (let i = 0; i <= k; i++) this.done.add(l.guns[i].id); } for (const id of [...this.done]) if (SUP[id]) for (let q = SUP[id].prev; q; q = q.prev) this.done.add(q.id); for (const id in this.pts) if (this.done.has(id)) { this.banks[trkOf(id)] += this.pts[id]; delete this.pts[id]; } for (const t of TRK) if (this.curs[t] && (this.done.has(this.curs[t]) || !this.open(this.curs[t]))) this.curs[t] = null; },
  // 12-26 加防空机枪以前的档：防空炮研发到第几级，防空机枪就算会到第几级
  old9() { const q = Math.max(...LINE.aa.guns.map(g => !g.bp && this.done.has(g.id) ? g.rank : 0)); for (const g of LINE.aamg.guns) if (!g.bp && g.rank <= q) this.done.add(g.id); },
  // 换过排的武器（步兵炮去了后排，四联 M2 去了中排）：那一排有空位就连鼠带炮挪过去，没有就收进仓库；空出来的中排位置补一挺防空机枪
  reRow() {
    const best = l => LINE[l].guns.filter(g => !g.bp && this.done.has(g.id)).pop(); this.rowed = 0;
    for (const s of this.slots) { if (!s.g || GUN[s.g].L.row === s.row) continue; const { g, am, r, lds, hold } = s, ro = GUN[g].L.row; s.g = s.G = s.type = null; s.r = null; s.lds = [null, null]; this.rowed++; const t = r?.core ? null : this.slots.find(q => q.row === ro && !q.only && !q.g && !q.r && this.opened(q)); if (t) { this.arm(t, g, am); t.r = r; t.lds = lds; t.hold = hold; if (r) r.home = t.i; } else this.rack[g] = (this.rack[g] || 0) + 1;
      if (s.only) { this.arm(s, best(s.only).id); s.r = r; s.lds = lds; } else if (s.row === 'mid') this.arm(s, best('aamg').id); }
    for (const s of this.slots) this.trimLd(s); if (this.rowed) { this.fillIn(); this.fillLd(); }
  },
  // 营地、小分队、指挥官。没有这几样的旧档：到了夜数的直接全开，指挥官按守过的夜数补等级
  camps(d) {
    this.cmd = { ...cmdNew(), ...d.cmd }; for (const id in this.cmd.p) if (!CSK[id]) delete this.cmd.p[id]; if (!CSK[this.cmd.ult]) this.cmd.ult = null; this.camp = { ...campNew(), ...d.camp }; this.camp.plots = this.camp.plots.filter(p => CROP[p.c]); this.myAuto = d.myAuto ?? (this.ck('mate') ? 1 : 0); this.fed = d.fed || 0; this.mfx = d.mfx || {}; this.sqInit(); for (const k of ['autoSh', 'autoSk', 'sqK', 'bpS', 'found', 'sqAuto', 'sqGun', 'sqLuck', 'sqLog', 'nPart', 'nRP']) if (d[k] !== undefined) this[k] = d[k]; this.sqs = (d.sqs || []).filter(s => PLACE[s.pl]); const L = new Set(this.sqs.map(s => s.id)); for (const r of this.rats) if (r.out && !L.has(r.out)) delete r.out; for (const s of this.sqs) s.in = 0; this.my.kills = d.myK || 0;
    if (!(d.v >= 9)) { this.cmd.lv = Math.min(CMAX, 1 + Math.floor(1.9 * Math.sqrt(this.night - 1))); if (this.night >= 20) this.camp.lv = 2; const n = Math.min(4, this.night / 12 | 0), F = this.camp.food; for (const f of ['rice', 'wheat', 'can']) if (n) F[f] = (F[f] || 0) + 2 * n; for (const c of ['rice', 'wheat', 'pea'].slice(0, n)) if (!this.camp.seed.includes(c)) this.camp.seed.push(c); if (n > 1) this.camp.hens = 2; }
    if (this.cmd.gun !== 'm2' && !this.has(this.cmd.gun)) this.cmd.gun = 'm2'; this.cmdGun(this.cmd.gun); this.tune();
  },
  // 季节、天气、种植、岗位。12-26 加这几样以前的档：季节按夜数接上，冬天地里先有雪；磨坊送给已经在种小麦的，岗位按夜数给到几级，营地按名单给到第几步
  wxLoad(d) {
    const C = this.camp; this.wx = { L: {}, snow: 0, ...d.wx }; this.trod.fill(0); this.trodV = 0; this.autoP = d.autoP ?? 1;
    if (!(d.v >= 11)) { if (seasonOf(this.night) === WIN) this.wx.snow = .5; if (C.seed.includes('wheat') && this.night >= BUILD.mill.at) C.b.mill = 1; const l = this.night >= 40 ? 3 : this.night >= 20 ? 2 : 1; for (const k in POST) if (this.night >= POST[k].at) C.post[k] = l; C.plots.forEach((p, i) => { if (!this.fitOf(p.c, i)) { p.w = p.c; p.c = this.pickCrop(i); p.t = 0; } }); C.sz = 1 + STAGE.filter(v => v && this.rats.length >= v).length; }
    for (const k in C.post) if (!POST[k]) delete C.post[k]; this.wxRoll(); this.wxSet(); if (!(d.v >= 11)) this.postDay(); this.tune();
  },
  // 以前的档：夜数、零件、城墙、场上的东西照旧；旧武器换成对应的真枪，多出来的位置招满，研发给到这一夜该有的地方
  old(d) {
    const n = d.night0, UP = { hmg: ['vickers', 'm2', 'm134'], mortar: ['stokes', 'pm38', 'm252'], rifle: ['gew98', 'm1', 'm4a1'], lmg: ['lewis', 'bren', 'm249'], gren: ['stick', 'rg', 'm32'], fire: ['grof', 'm2f', 'lpo'], snipe: ['gew98s', 'ptrd', 'm82'], aa: ['pdr2', 'flak38', 'cram'], mg: ['vickers'] };
    this.wall = Math.min(12, d.up.wall || 0); this.inc = 0; const rank = n >= 11 ? 8 : n >= 9 ? 6 : n >= 7 ? 4 : n >= 4 ? 3 : 1;
    const learn = id => { for (let g = GUN[id]; g; g = g.prev) this.done.add(g.id); }; for (const l of LINES) for (const g of l.guns) if (!g.bp && g.rank <= rank) this.done.add(g.id); for (const k of ['katyusha', 'gun152', 'gun203', 'mort240']) if (SUP[k].rank < rank) this.done.add(k); for (const k of ['drum', 'flare', 'glare']) if (SKILLS[k].rank < rank || (k === 'glare' && (d.up.lamp || 0) >= 5)) this.done.add(k);
    const best = (line, r = rank) => { const G = LINE[line].guns.filter(g => !g.bp && g.rank <= r); return G[G.length - 1].id; }, FR = ['rifle', 'lmg', 'gren', 'rifle', 'hmg', 'fire', 'rifle', 'lmg', 'rifle', 'hmg'];
    this.slots.forEach((s, i) => { if (!this.opened(s)) return; const line = s.row === 'front' ? s.only || FR[(i + 6) % 10] : s.row === 'mid' ? 'aa' : s.row === 'back' ? 'mortar' : 'snipe'; this.arm(s, best(line, Math.max(1, rank - (i % 3 === 2 ? 1 : 0)))); });
    // 原来手里的枪照她配的来
    const F0 = [6, 10, 7, 11, 5, 12], M0 = [17, 18, 16, 19], B0 = [22, 24]; (d.slots || []).forEach((q, i) => { if (!q || !q[0]) return; let t = q[0], m = d.v >= 2 ? +String(q[1]).slice(-1) - 1 : 0; if (t === 'mg') t = 'hmg'; const id = UP[t]?.[Math.max(0, m)]; if (!id) return; const L = GUN[id].L, k = i === 0 ? 8 : L.row === 'tower' ? 25 : L.row === 'mid' ? M0.shift() : L.row === 'back' ? (i === 1 ? 23 : B0.shift()) : F0.shift(); const s = this.slots[k]; if (!s || !this.opened(s)) return; if (GUN[id].rank >= rank) { learn(id); this.arm(s, id); } else this.arm(s, best(t)); });
    (d.f || []).forEach(([t, l], i) => { this.fslots[i].type = t; const q = t ? Math.min(3, 1 + (l >> 2)) : 0; this.fslots[i].lv = t === 'wire' ? WIRE3[q] : q; }); this.curs = { gun: null, sup: null, sk: null }; this.nextStudy(); this.moved = true;
  },
};
