import { clueHint } from './scout.js';
// 存档。12-26 大改以后另起一份，旧档不读（她说“存档不用适配, 这波是大改”）。只存后勤和进度，战场不存：回来从白天开始
import { GUN } from './arms.js'; import { SUP } from './support.js'; import { atOf, shellGun, twOk, RL, RKEY } from './goods.js'; import { BLD } from './site.js'; import { nightLen } from './stage.js'; import { partNight } from './sim.js';
import { SLEN } from './weather.js';
import { dietGrade } from './meals.js';
import { existingLand } from './placement.js';
import { CLEAR } from './lot.js';
import { MAPID } from './realm.js';
import { strayed } from './stray.js'; import { LAB } from './lab.js';
const KEYS = ['cycTo', 'roadSeen', 'mapSeen', 'posts', 'loads', 'relays', 'deviceStock', 'deviceTarget', 'volley', 'plans', 'landLevel', 'night', 'best', 'adv', 'lose2', 'lostAt', 'wall', 'playT', 'kills', 'gunK', 'losses', 'res', 'got', 'inv', 'iuid', 'amk', 'frag', 'auto', 'made', 'madeN', 'usedAvg', 'jobs', 'jid', 'duty', 'cur', 'cur2', 'pts', 'lackB', 'b', 'at_', 'lotXY', 'ups', 'plots', 'hens', 'larder', 'dishW', 'dishW2', 'dishes', 'diet', 'hungry', 'rawN', 'rats', 'ruid', 'guests', 'visitProgress', 'visitMiss', 'welcomed', 'hiredN', 'oldMap', 'mods', 'guideV', 'milestones', 'folk', 'folkQ', 'folkT', 'townN', 'me', 'sqs', 'kn', 'stk', 'exp', 'luckSpentAt', 'fieldCases', 'clue', 'lostL', 'tripN', 'cyc', 'cycT', 'guardDelay', 'known1', 'newP', 'supW', 'deck', 'cd0', 'bossN', 'bossQ', 'bossK', 'foe', 'gdone', 'opd', 'truck', 'truckT', 'truckL', 'truckExit', 'cropN', 'wx', 'autoSh', 'myAuto', 'autoSk', 'autoP', 'noSci', 'bigN', 'mk', 'core', 'spk', 'tip', 'train', 'bases', 'far', 'ship', 'bill', 'slag', 'kiln', 'autoPour', 'water', 'pw', 'autoFlood'];
export const Save = {
  save() { const o = { v: 28, map: MAPID, at: Date.now(), done: [...this.done], f: this.fslots.map(s => [s.type, s.lv]), sk: this.slots.map(s => Math.round(s.kills)), si: this.rats.filter(r => r.si !== undefined).map(r => [r.id, r.si]) }; for (const k of KEYS) if (this[k] !== undefined) o[k] = this[k];
    // 胜负已定、过场还没播完时关页，读档时补上这一次天亮结算。
    if (this.phase === 'dawn' || this.phase === 'lost') o.pendingDay = {
      watch:this.watchBook, won: this.phase === 'dawn', downs: this.downs, enF: this.enF, enN: this.enN };
    return o; },
  load(d) {
    for (const k of KEYS) if (d[k] !== undefined && k !== 'wx') this[k] = d[k]; for (const k of RKEY) if (!(this.res[k] >= 0)) this.res[k] = 0; this.done = new Set(d.done); if (this.truck) this.done.add('hotch14');        /* 2027-01-02 卡车上那挺从维克斯换成哈奇开斯，以前拆过的把图纸补上 */ d.f?.forEach((q, i) => { if (this.fslots[i]) { this.fslots[i].type = q[0]; this.fslots[i].lv = q[1]; } }); d.sk?.forEach((v, i) => { if (this.slots[i]) this.slots[i].kills = v; }); this._c = null; this.inv = this.inv.filter(q => GUN[q.g] || SUP[q.g]); for (const u of this.ups) if (!BLD[u.k] && u.k !== 'wall' && u.k !== 'land') this.ups = this.ups.filter(q => q !== u);
    // 搬家以前正在研究的，这张图不一定有：后面据点的武器的特殊弹药、别的据点自己的工艺。换下来，做到一半的进度留在 pts 里
    for (const k of ['cur', 'cur2']) if (this[k] && !(this[k] in LAB)) this[k] = null;
    for (const k in this.pts) if (!(this.pts[k] >= 0)) delete this.pts[k];
    // 从前只记一只失踪的，七夜找不到就没了
    this.lostL = d.lostL || (d.lostR ? [strayed(d.lostR.r, d.lostR.pl, d.lostR.c - 7)] : []);
    this.tradeMove();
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
    this.guests = d.guests || [];
    this.visitProgress = d.visitProgress || 0;
    this.visitMiss = d.visitMiss || 0;
    this.guests.forEach((r,i)=>{ if (!Number.isInteger(r.stay)) r.stay = 5+i; });
    this.hiredN = d.hiredN ?? Math.max(0, this.rats.length - 1);
    this.welcomed = d.welcomed ?? +!!this.bMax('fire');
    this.oldMap = d.oldMap ?? +!!((d.v || 0) < 21 && (d.truck || d.tripN || this.sqs.some(q => q.st === 'out')));
    for (const r of this.rats) r.grade ??= 0;
    // 12-31 岗位“据点”改叫“前哨”，免得跟别的据点弄混
    for (const r of this.rats) { for (const k of ['at', 'bk', 'bk0', 'bk1']) if (r[k] === '据点') r[k] = '前哨'; if (r.desk?.job === '据点') r.desk.job = '前哨'; }
    if (this.opd?.林场据点) this.opd.林场前哨 = 1;
    const oldLand = !Number.isInteger(d.landLevel) || d.landLevel<0 || d.landLevel>CLEAR.length;
    if (oldLand) this.landLevel=CLEAR.length;
    else if ((d.v||0)<22) this.landLevel=[0,2,3,4][d.landLevel] ?? CLEAR.length;
    this.settleCamp(d.attached);
    if (oldLand) this.landLevel=existingLand(this);
    this.auto.cook ??= this.dishW ? 0 : 1;
    this.auto.dryReserve ??= 0;
    this.diet = { wall: dietGrade(d.diet?.wall), camp: dietGrade(d.diet?.camp) };
    // 旧档里顶岗的又受伤，第三只记的是替他，改成替原来那个
    for (const r of this.rats) for (let o; r.sub && (o = this.ratOf(r.sub))?.sub;) { r.sub = o.sub; o.at = o.bk = o.sb || '休息'; o.sub = 0; o.sb = ''; }
    for (const r of this.rats) {
      r.en ??= 100;
      if (!d.diet && r.bk && r.at === '休息' && !r.hurt) this.returnPost(r);
    }
    this.setNight();
    this.luckSpentAt = d.luckSpentAt ?? (d.jumped ? this.tierX() : -3);
    this.fieldCases = d.fieldCases ?? Object.fromEntries(this.inv.map(it=>[it.g,1]));
    if (d.wx) { this.wx.L = d.wx.L || {}; this.wx.snow = d.wx.snow || 0; this.wx.moon = d.wx.moon || 0; } this.wxRoll(); this.wxSet(); for (const r of [...this.rats, this.me]) { this.renameSk(r); this.regrade(r); }
    for (const r of this.rats) { this.restoreMorale(r); this.jabOff(r); }
    /* 12-27 塔顶去掉了重武器和升级：架着的放回武器库，花掉的木料、零件、建材退回来 */ if (d.twr) { const n = d.twr + (d.ups || []).some(u => u.k === 'tower'); [[60, 20, 0], [120, 70, 0], [0, 160, 40]].slice(0, n - 1).forEach(q => ['wood', 'part', 'build'].forEach((k, i) => this.add1(k, q[i]))); for (const u of d.ups || []) if (u.k === 'tower') for (const i of u.cr) { const r = this.ratOf(i); if (r) this.offSite(r); } } if (!twOk(this.gid(this.me))) this.me.gun = twOk(this.sid(this.me)) ? this.me.side : 0; this.me.side = 0;
    this.musT = 0; this.musL = []; this.initOutposts(d); this.supSet(); if (this.auto.learn) this.setAutoLearn(true, false); this.sync(); this.plan = null; this.replan(); this.dayLen = this.dayOf(); this.sqMorning(d.pendingDay ? 1 : 0); this.wallH = 112 + 27 * this.wall; /* 从前特殊弹各存各的，并进弹药、炮弹 */ for (const l of RL) if (!l.out) { let on = 0; for (const id of [...l.G].reverse()) if (this.done.has(id)) on = 1; else if (on) this.done.add(id); }        /* 中间插了新枪：后面的已经解锁了，前面的补上 */ const pool = g => GUN[g] && shellGun(g) ? 'shell' : 'ammo'; for (const k in d.amo || {}) this.add1(pool(k.split(':')[0]), d.amo[k]); for (const j of this.jobs) if (j.k === 'ammo' && GUN[j.g]) { j.g = pool(j.g); delete j.a; } if (d.folk === undefined) this.folkInit(this.night); this.townN = this.townLv; this.goalOld(); if (!d.auto?.g1) this.auto.gear = 0; this.auto.g1 = 1;
    // 旧线索只有地点，等进度和已知图纸恢复后再确定装备。
    if (typeof this.clue === 'string') {
      const id = this.clue && clueHint(this);
      this.clue = id ? { pl: this.clue, id, u: this.iuid } : null;
    }
    if (d.fresh) this.settleIn();
    // 改版前的档：这会儿已经露出来的算看过。得赶在补算离线以前记，不然关着游戏时新发现的就不当面露了
    if (!d.mapSeen) this.mapSeen = this.mapNow();
    this.watchBook = d.pendingDay?.watch || null;
    if (d.pendingDay) {
      const { won, downs, enF, enN } = d.pendingDay;
      this.downs = downs; this.enF = enF; this.enN = enN;
      this.toDay(won); this.ev.length = 0;
    }
  },
  // 离开的时候：后勤接着干，最多八小时，城墙照驻守算。返回这段时间多了什么
  offline(sec, paused = false) {
    const o = this.offRun(sec, paused);
    if (this.cycTo) { this.cyc = Math.max(this.cyc, this.cycTo); this.cycTo = 0; }
    return o;
  },
  offRun(sec, paused) {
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
    const was = { ...this.res, food: this.amountOf('food') }, n0 = this.rats.length, v0 = this.guests.length, q0 = this.sqs.map(q => q.n), run0 = this.sqs.filter(q => q.auto), l0 = { ...this.larder }, g0 = { ...this.made }, D = new Set([...this.done, ...Object.keys(this.plans)]), push = this.adv; this.adv = 0; this.quiet = 1; let t = 0, aid = 0;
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
        this.cycH = L / 3600;
        this.dawnNight = this.night;
        try { this.scoutDay(); this.ratDay(true, protection); } finally { this.dawnNight = null; }
        this.siteDay();
      }
    }
    this.phase = 'day'; this.pt = 0; this.sqMorning(); this.cyc0 = this.playT; this.adv = push; this.quiet = 0; this.ev.length = 0; const got = {}; for (const k in this.res) { const v = Math.round(this.amountOf(k) - was[k]); if (v) got[k] = v; } for (const k of ['meat', 'spice', 'fish', 'cheese']) { const v = Math.round((this.larder[k] || 0) - (l0[k] || 0)); if (v > 0) got[k] = v; } return { t: T, trips: this.sqs.reduce((a, q, i) => a + q.n - q0[i], 0), halts: run0.filter(q => !q.auto).map(q => [q.i, q.halt]), leftBattle, got, aid, rats: this.rats.length - n0, visits: this.guests.length - v0, done: [...this.done, ...Object.keys(this.plans)].filter(k => !D.has(k)), made: Object.keys(this.made).filter(k => this.made[k] > (g0[k] || 0)) };
  },
};
