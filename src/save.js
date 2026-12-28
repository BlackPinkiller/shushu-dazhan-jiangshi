// 存档。12-26 大改以后另起一份，旧档不读（她说“存档不用适配, 这波是大改”）。只存后勤和进度，战场不存：回来从白天开始
import { GUN } from './arms.js'; import { SUP } from './support.js'; import { atOf, shellGun, twOk, RL } from './goods.js'; import { BLD } from './site.js'; import { nightLen } from './stage.js'; import { partNight } from './sim.js';
import { SLEN } from './weather.js';
import { dietGrade } from './meals.js';
import { existingLand } from './placement.js';
import { CLEAR } from './lot.js';
// 据点版存档的专用补给拆回材料，取消失效的订单和电台施工。已取得的武器照常保留。
function retireOutposts(s, d) {
  const crates = {
    gun75:[5,10], m101:[12,16], d30:[20,24], m777:[32,30],
    s1917:[15,20], gun203:[28,26], gun152:[32,32], s7:[54,42], pzh:[78,50],
    m240fr:[20,15], mort240:[36,24], s4:[80,40],
    nbw41:[24,18,2], katyusha:[35,30,4], m270:[95,54,7], bm21:[120,60,8], tos1:[155,80,10],
    il2:[36,8,6,180], ju87:[54,28,7], ac47:[70,0,10,800], a10:[90,0,12,400],
    bertha:[190,48,0,0,4], karl:[290,64,0,0,7], gustav:[450,80,0,0,10]
  };
  const refund = (cost, n = 1) => {
    for (const k in cost) if (Object.hasOwn(s.res, k) && cost[k] > 0) s.res[k] += cost[k] * n;
  };
  const radio = {fastLink:[150,65], spotNet:[150,65], supplyNet:[420,230], dualNet:[420,230]};
  const discount = s.mods.radio?.includes('supplyNet') ? .8 : 1;
  for (const [id, [part,shell,fuel,ammo,build]] of Object.entries(crates)) {
    const n = d.loads?.[id]?.stock;
    if (n > 0) refund({part:Math.ceil(part*discount), shell, fuel, ammo, build}, n);
  }
  for (const id of s.mods.radio?.splice(3) || []) if (radio[id]) {
    const [wood, part] = radio[id];
    refund({wood, part});
  }
  s.jobs = s.jobs.filter(j => {
    if (j.k !== 'kit' && j.k !== 'restore') return true;
    refund(j.c, j.n);
    return false;
  });
  s.ups = s.ups.filter(u => {
    if (!Object.hasOwn(radio, u.mod)) return true;
    refund(u.c);
    for (const id of u.cr) s.offSite(s.ratOf(id));
    return false;
  });
}

const KEYS = ['deviceStock', 'deviceTarget', 'volley', 'plans', 'landLevel', 'night', 'best', 'adv', 'lose2', 'lostAt', 'wall', 'playT', 'kills', 'gunK', 'losses', 'res', 'got', 'inv', 'iuid', 'amk', 'frag', 'auto', 'made', 'madeN', 'jobs', 'jid', 'cur', 'cur2', 'pts', 'lackB', 'b', 'at_', 'lotXY', 'ups', 'plots', 'hens', 'larder', 'dishW', 'dishW2', 'dishes', 'diet', 'hungry', 'rawN', 'rats', 'ruid', 'guests', 'visitProgress', 'visitMiss', 'welcomed', 'hiredN', 'oldMap', 'mods', 'shopSite', 'guideV', 'milestones', 'folk', 'folkQ', 'folkT', 'townN', 'me', 'sqs', 'kn', 'stk', 'exp', 'jumped', 'clue', 'lostR', 'tripN', 'cyc', 'cycT', 'guardDelay', 'known1', 'newP', 'supW', 'deck', 'cd0', 'bossN', 'bossQ', 'bossK', 'foe', 'gdone', 'opd', 'truck', 'truckT', 'truckL', 'truckExit', 'cropN', 'wx', 'autoSh', 'myAuto', 'autoSk', 'autoP', 'noSci', 'bigN', 'spk', 'tip'];
export const Save = {
  save() { const o = { v: 24, at: Date.now(), done: [...this.done], f: this.fslots.map(s => [s.type, s.lv]), sk: this.slots.map(s => Math.round(s.kills)), si: this.rats.filter(r => r.si !== undefined).map(r => [r.id, r.si]) }; for (const k of KEYS) if (this[k] !== undefined) o[k] = this[k];
    // 胜负已定、过场还没播完时关页，读档时补上这一次天亮结算。
    if (this.phase === 'dawn' || this.phase === 'lost') o.pendingDay = { won: this.phase === 'dawn', downs: this.downs, enF: this.enF, enN: this.enN };
    return o; },
  load(d) {
    for (const k of KEYS) if (d[k] !== undefined && k !== 'wx') this[k] = d[k]; this.done = new Set(d.done); if (this.truck) this.done.add('vickers');        /* 12-27 有几个钟头卡车上不带图纸，那时候存的补上 */ d.f?.forEach((q, i) => { if (this.fslots[i]) { this.fslots[i].type = q[0]; this.fslots[i].lv = q[1]; } }); d.sk?.forEach((v, i) => { if (this.slots[i]) this.slots[i].kills = v; }); this._c = null; this.inv = this.inv.filter(q => GUN[q.g] || SUP[q.g]); for (const u of this.ups) if (!BLD[u.k] && u.k !== 'wall' && u.k !== 'land') this.ups = this.ups.filter(q => q !== u);
    // 老存档的器械退回常驻栏，指挥技能仍按原顺序装备。
    this.deck = this.deck.filter(k => k !== 'log' && k !== 'drum');
    // 旧卡车机枪维修单撤掉除锈加时，保留原下单时的工匠加成和已经完成的工时。
    for (const it of this.inv) if (it.seized) {
      const j = this.jobs.find(j => j.k === 'fix' && j.u === it.u);
      if (j) {
        const normal = j.c.part * 9 * (1 + atOf(it.g) / 60);
        const extra = j.w * 210 / (normal + 210);
        j.w -= extra;
        j.left = Math.max(0, j.left - extra);
      }
      delete it.seized;
    }
    // 旧档里的口粮全是干粮。旧的指定菜有货时继续做，空白菜单默认自动。
    this.lotXY = { ...d.lotXY };
    this.guideV = d.guideV || 1;
    this.milestones = d.milestones || {};
    if (this.bLv('shop')) this.milestones.devices = 1;
    this.at_ = {...this.at_};
    this.mods = d.mods || {};
    this.shopSite = d.shopSite || 'shop';
    this.guests = d.guests || [];
    this.visitProgress = d.visitProgress || 0;
    this.visitMiss = d.visitMiss || 0;
    this.guests.forEach((r,i)=>{ if (!Number.isInteger(r.stay)) r.stay = 5+i; });
    this.hiredN = d.hiredN ?? Math.max(0, this.rats.length - 1);
    this.welcomed = d.welcomed ?? +!!this.bMax('fire');
    this.oldMap = d.oldMap ?? +!!((d.v || 0) < 21 && (d.truck || d.tripN || this.sqs.some(q => q.st === 'out')));
    for (const r of this.rats) r.grade ??= 0;
    const oldLand = !Number.isInteger(d.landLevel) || d.landLevel<0 || d.landLevel>CLEAR.length;
    if (oldLand) this.landLevel=CLEAR.length;
    else if ((d.v||0)<22) this.landLevel=[0,2,3,4][d.landLevel] ?? CLEAR.length;
    if (d.posts || d.loads || d.v === 23) retireOutposts(this, d);
    this.settleCamp(d.attached);
    if (oldLand) this.landLevel=existingLand(this);
    this.auto.cook ??= this.dishW ? 0 : 1;
    this.auto.dryReserve ??= 0;
    this.diet = { wall: dietGrade(d.diet?.wall), camp: dietGrade(d.diet?.camp) };
    for (const r of this.rats) {
      r.en ??= 100;
      if (!d.diet && r.bk && r.at === '休息' && !r.hurt) this.returnPost(r);
    }
    this.setNight(); if (d.wx) { this.wx.L = d.wx.L || {}; this.wx.snow = d.wx.snow || 0; } this.wxRoll(); this.wxSet(); for (const r of [...this.rats, this.me]) { const i = r.sk?.indexOf('节省柴火'); if (i >= 0) r.sk[i] = '物尽其用'; /* 改过名 */ this.regrade(r); }
    for (const r of this.rats) this.restoreMorale(r);
    /* 12-27 塔顶去掉了重武器和升级：架着的放回武器库，花掉的木料、零件、建材退回来 */ if (d.twr) { const n = d.twr + (d.ups || []).some(u => u.k === 'tower'); [[60, 20, 0], [120, 70, 0], [0, 160, 40]].slice(0, n - 1).forEach(q => ['wood', 'part', 'build'].forEach((k, i) => this.add1(k, q[i]))); for (const u of d.ups || []) if (u.k === 'tower') for (const i of u.cr) { const r = this.ratOf(i); if (r) this.offSite(r); } } if (!twOk(this.gid(this.me))) this.me.gun = twOk(this.sid(this.me)) ? this.me.side : 0; this.me.side = 0;
    this.musT = 0; this.musL = []; this.supSet(); if (this.auto.learn) this.setAutoLearn(true, false); this.sync(); this.plan = null; this.replan(); this.dayLen = this.dayOf(); this.wallH = 112 + 27 * this.wall; /* 从前特殊弹各存各的，并进弹药、炮弹 */ for (const l of RL) if (!l.out) { let on = 0; for (const id of [...l.G].reverse()) if (this.done.has(id)) on = 1; else if (on) this.done.add(id); }        /* 中间插了新枪：后面的已经解锁了，前面的补上 */ const pool = g => GUN[g] && shellGun(g) ? 'shell' : 'ammo'; for (const k in d.amo || {}) this.add1(pool(k.split(':')[0]), d.amo[k]); for (const j of this.jobs) if (j.k === 'ammo' && GUN[j.g]) { j.g = pool(j.g); delete j.a; } if (d.folk === undefined) this.folkInit(this.night); this.townN = this.townLv; this.goalOld(); if (!d.auto?.g1) this.auto.gear = 0; this.auto.g1 = 1;
    if (d.pendingDay) {
      const { won, downs, enF, enN } = d.pendingDay;
      this.downs = downs; this.enF = enF; this.enN = enN;
      this.toDay(won); this.ev.length = 0;
    }
  },
  // 离开的时候：后勤接着干，最多八小时，城墙照驻守算。返回这段时间多了什么
  offline(sec, paused = false) {
    if (!Number.isFinite(sec) || !(sec > 0) || this.intro) return null;
    // 短暂切走只走营地工时。按秒结算，让刚完工的工人能接着做原来的工作。
    if (sec < 90) {
      if (!paused) for (let t = 0; t < sec; t++) {
        const dt = Math.min(1, sec - t), wk = dt * this.workK;
        this.labStep(wk);
        this.shopStep(wk);
        this.farmStep(dt);
        this.upStep(wk);
        this.truckStep(dt);
      }
      return null;
    }
    const T = Math.min(sec, 8 * 3600), leftBattle = this.phase !== 'day' || !!this.dusk;
    if (leftBattle) this.leaveBattle();
    const was = { ...this.res, food: this.amountOf('food') }, n0 = this.rats.length, v0 = this.guests.length, g0 = { ...this.made }, D = new Set([...this.done, ...Object.keys(this.plans)]), push = this.adv; this.adv = 0; this.quiet = 1; let t = 0, aid = 0;
    const L = nightLen(this.hourN);
    // 清场慢四分之一个昼夜以内仍按原速掉落。再慢最多减半，后勤和小队不受影响。
    const guardTime = L + Math.min(L, Math.max(0, (this.guardDelay || 0) - L / 4));
    const partsPerSec = partNight(this.hourN) * .5 / guardTime;
    // 前八夜缺餐全补，接下来三季逐渐撤掉接济。
    const protection = Math.min(1, Math.max(0, (4 * SLEN - this.night) / (3 * SLEN)));
    while (t < T) {
      const d = Math.min(20, T - t);
      t += d; this.cycT = (this.cycT || 0) + d;
      this.add1('part', partsPerSec * d);
      this.phase = this.cycT % L < L * .5 ? 'day' : 'night';
      this.ecoStep(d);
      if (this.cycT >= L) {
        this.cycT -= L;
        this.enDusk(); this.stockLogs(); aid += this.eat(protection);
        this.offlineAmmo();
        this.cycH = L / 3600; this.scoutDay(); this.ratDay(true, protection); this.siteDay();
      }
    }
    this.phase = 'day'; this.pt = 0; this.cyc0 = this.playT; this.adv = push; this.quiet = 0; this.ev.length = 0; const got = {}; for (const k in this.res) { const v = Math.round(this.amountOf(k) - was[k]); if (v) got[k] = v; } return { t: T, leftBattle, got, aid, rats: this.rats.length - n0, visits: this.guests.length - v0, done: [...this.done, ...Object.keys(this.plans)].filter(k => !D.has(k)), made: Object.keys(this.made).filter(k => this.made[k] > (g0[k] || 0)) };
  },
};
