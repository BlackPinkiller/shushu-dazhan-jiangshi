// 鼠鼠大战僵尸：尸群的模拟和一夜的规则。不碰画面，node 里也能跑（tools/bot.mjs 用它调难度）。
// 分几份：这里是尸群、昼夜、天上飞的、物理；fire.js 是枪炮怎么打；elite.js 是高级丧尸；support.js 是支援；rats.js 是鼠鼠；tech.js 是研发、买枪、存档。
import { pace, nightAt, LANES, SHX, SHY, DT, MAX, CELL, X0, NX, NY, NC, COLW, NCOL, GRAV, GU, WD, TYPES, rand, rr, clamp, wallHOf } from './base.js';
import { GUN, SLOTS, START } from './arms.js';
import { SKILLS, SUP, Support } from './support.js';
import { Rats } from './rats.js';
import { Elite, elitePlan } from './elite.js';
import { Fire } from './fire.js';
import { Boss, BOSS, bossAt, bossName } from './boss.js';
import { Tech } from './tech.js';
import { MyGun } from './mygun.js';
import { Cmd, cmdNew } from './cmd.js'; import { Camp, campNew } from './camp.js'; import { Squad } from './squad.js';
export * from './base.js'; export { FIELD, WIREW } from './fire.js'; export { LINES, LINE, GUN, SLOTS } from './arms.js'; export { SKILLS, SUP, SK_MAX } from './support.js'; export { EL } from './elite.js'; export { BOSS, LOOT, bossAt, bossName } from './boss.js';
const DAZE = 2.4, ITER = 4; export const GRAV_R = 520;

// ---------- 数值 ----------
// 难度的总旋钮（tools/bot.mjs 可以换着试）：H 每夜尸潮多少只、run 尸潮跑多快、dur 多少秒涌完、tough 从第几夜起，一夜比一夜难死多少、往前挤得多使劲多少、wall 城墙价、sm 前些夜尸潮之前那几拨 [至少多少只, 走得快多少, 远处那段再快多少, 头一拨天黑前几秒上路, 一拨跟一拨少隔几秒]、scrap 收零件的升级（头一级多少钱、每级贵几倍、每级多拿几成）、pay 一只给多少零件、rp 一只给多少研发点
export const TU = Object.assign({ H: [520, 1000, 2800, 7000, 12500, 18000, 24000, 30000, 36000, 43000, 50000, 58000], Hg: 1.13, Hk: 1, run: 1.9, rung: .3, far: 1.2, late: .9, sm: [90, .5, 1, 4.5, 2], scrap: [240, 1.62, .15], dur: 9, wall: 260, wallg: 2, pay: 1, rp: 1, br: [.005, .06], rn: [.06, .7], tough: [8, .1, .15] }, globalThis.TUNE || {});
// 空着、还没架过武器的位置在哪一排
const ROWX = { front: -40, mid: -158, back: -250, tower: -50 };
export const WALLMAX = 12, SCRAPMAX = 30;
export const FSLOTS = [{ x: 250, night: 1 }, { x: 430, night: 6 }, { x: 640, night: 12 }, { x: 900, night: 24 }, { x: 1180, night: 38 }];

const BIRDS = 4, VULT = 7;       // 走到哪一步起有尸鸦、有秃鹫（pace，见 base.js）
export const FIRST = { run: nightAt(2), brute: nightAt(3), bird: nightAt(BIRDS), vult: nightAt(VULT) };      // 各是第几夜头一回来
const HP = p => { const A = TU.H, i = Math.min(A.length - 2, p - 1 | 0), u = p - 1 - i; return i + 1 + u >= A.length ? A[A.length - 1] * Math.pow(TU.Hg, p - A.length) : A[i] * Math.pow(A[i + 1] / A[i], u); };
// 前些夜尸潮之前那几拨要多来点、走快点、一拨挤紧点，头一拨傍晚就从路尽头上路，不然还没进画面就让枪打光了（12-26 她说的）。1 是第 1 夜，往后越来越淡，到第 21 夜就没了
const young = p => clamp(1 - (p - 1) / 3);
export const nightPlan = N => {
  const n = pace(N), T0 = 56 + Math.min(n, 10) * 4.5, T = T0 + 8, tH = T0 * .45, H = Math.round(TU.Hk * HP(n) * (1 + TU.late * Math.max(0, n - 3) / 2) / 10) * 10, sm = [];
  const fl = Math.max(0, n - BIRDS), vu = n >= VULT ? 1 + (n - VULT >> 1) : 0, cr = k => Math.min(18, Math.round(k * (2.4 + 1.5 * fl))), birds = n < BIRDS ? [] : [{ t: tH * .3, c: cr(1), v: 0 }, { t: tH + 1, c: cr(1.4), v: vu }, { t: tH + (T - tH) * .5, c: cr(1), v: vu }];
  for (let t = 1.5, i = 0; t < tH - 7; t += 7.5 - TU.sm[4] * young(n) + rr(-1, 1), i++) sm.push({ t, n: Math.round(Math.max(TU.sm[0] * (n + 3) / 4, H * .04) * (.7 + .3 * young(n) + (.4 - .05 * young(n)) * i)) });
  const E = elitePlan(N, tH, T);
  return { n: N, T, tH, H, birds, el: E.list, elT: E.types, small: sm, small0: sm.map(q => q.t), dur: TU.dur + Math.min(n, 12) * .8,
    run: n >= 2 ? Math.min(.05 + TU.rn[0] * n, TU.rn[1]) : 0, brute: n >= 3 ? Math.min(.004 + TU.br[0] * n, TU.br[1]) : 0, gas: n >= 3 ? Math.min(.012 + .0018 * n, .03) : 0 };
};

// 尸堆这儿往哪边斜，斜多少
export const topSlope = (S, l, x) => clamp((S.topAt(l, x + 24) - S.topAt(l, x - 24)) / 48, -1.6, .8);
const WHY = { gren: 2, aa: 2, ig: 2, mortar: 2, barrage: 2, mine: 2, gas: 2, air: 2, log: 3, fire: 4, sun: 5, glare: 6 };
export class Sim {
  constructor() {
    const F = () => new Float32Array(MAX), I = () => new Int32Array(MAX), U = () => new Uint8Array(MAX);
    Object.assign(this, { x: F(), y: F(), px: F(), py: F(), vx: F(), vy: F(), r: F(), r0: F(), hp: F(), mhp: F(), z: F(), zo: F(), ct: F(), life: F(), fl: F(), tum: F(), burn: F(), bd: F(), ph: F(), rot: F(), hit: F(), drv: F(), sp: F(), im: F(), slow: F(), slT: F(), slK: F(), dro: F(), eye: F(), ax: F(), ay: F(), avx: F(), avy: F(), hs: F(), ant: F(), et: F(), mad: F(), es: U(), dn: U(), tp: new Int16Array(MAX), an: U(),
      lane: U(), type: U(), st: U(), vr: U(), con: U(), dz: U(), why: U(), by: U(), rg: new Int16Array(MAX), fr: new Int16Array(MAX), mi: U(), id: I(), cell: I() });
    this.freed = []; this.n = 0; this.uid = 0; this.t = 0; this.ev = []; this.gridN = 0;
    this.cs = new Int32Array(NC * LANES + 1); this.ord = I(); this.pair = new Int32Array(MAX * 14); this.np = 0;
    this.top = new Float32Array(LANES * NCOL);   // 每条、每一列尸堆有多高
    this.cap = MAX; this.shells = []; this.logs = []; this.birds = []; this.tops = []; this.queue = []; this.pools = []; this.gasQ = []; this.el = []; this.acid = []; this.hurl = []; this.subs = []; this.lures = []; this.planes = []; this.marks = []; this.doz = []; this.rally = this.rapid = this.hoseT = 0; this.spawnX = 1430; this.viewR = 1290;
    this.scrap = 0; this.mods = {}; this.lights = [0, 1].map(k => ({ k, x: 300 + k * 700, y: 60, tx: 300 + k * 700, ty: 60, gx: 300 + k * 700, gy: 60, vx: 0, vy: 0, tt: 0, id: -1, r: 95, hot: 0 })); this.myInit(); this.light = this.lights[0]; this.lumT = 0; this.markT = 0; this.markX = 0;
    this.money = 0; this.night = 1; this.best = 0; this.phase = 'day'; this.pt = 0; this.kills = 0; this.earned = 0; this.wall = 0;
    this.done = new Set([...Object.values(GUN).filter(g => !g.i).map(g => g.id), ...Object.keys(SKILLS).filter(k => !SKILLS[k].items && !SKILLS[k].rp), 'gun75']); this.sown = { gun75: 1 }; this.sup = { field: 'gun75' }; this.deck = ['log']; this.curs = { gun: null, sup: null, sk: null }; this.banks = { gun: 0, sup: 0, sk: 0 }; this.pts = {}; this.loot = {}; this.lootN = 0; this.lootQ = []; this.boss = null; this.bossN = 0; this.bossQ = []; this.bossK = 0; this.eN = 0; this.rN = 0; this.rack = {}; this.pref = {}; this.cd = {};
    this.slots = SLOTS.map((q, i) => ({ y: 0, ...q, i, x: ROWX[q.row], g: null, G: null, type: null, am: 0, kills: 0, r: null, lds: [null, null], K: null })); for (const s of this.slots) this.idle(s); for (const k in START) this.arm(this.slots[k], START[k]);
    this.fslots = FSLOTS.map((s, i) => ({ ...s, i, type: null, lv: 0, cd: 0, armed: 1, on: 0 }));
    this.over = 0; this.pile = 0; this.pileMax = 0; this.surge = 0; this.surgeT = 3; this.sunX = 9999; this.losses = 0; this.alive = 0; this.inc = 0; this.incR = 0;
    this.wallH = wallHOf(0); this.plan = nightPlan(1); this.dayLen = 30; this.cmd = cmdNew(); this.camp = campNew(); this.mfx = {}; this.fed = 0; this.vol = this.rain = this.trT = 0; this.sqInit(); this.ratStart(); this.nextStudy(); this.duty();
  }
  emit(t, o) { if (this.ev.length < 900) this.ev.push(Object.assign({ t }, o)); }
  wallCost() { return this.wall >= WALLMAX ? 1e99 : Math.round(TU.wall * Math.pow(TU.wallg, this.wall) * (this.ratWall || 1) / 10) * 10; }
  get lv() { return pace(this.night); }
  // 收零件：一级多拿一点
  get scrapK() { return 1 + TU.scrap[2] * this.scrap; }
  get scrapStep() { return TU.scrap[2]; }
  scrapCost() { return this.scrap >= SCRAPMAX ? 1e99 : Math.round(TU.scrap[0] * Math.pow(TU.scrap[1], this.scrap) / 10) * 10; }
  buyScrap() { const c = this.scrapCost(); if (this.money < c) return false; this.money -= c; this.scrap++; return true; }
  buyWall() { const c = this.wallCost(); if (this.money < c) return false; this.money -= c; this.wall++; this.emit('wall', { lv: this.wall }); return true; }

  // ---------- 丧尸 ----------
  add(type, x, lane) {
    if (this.n >= MAX) return -1; const i = this.n++, T = TYPES[type];
    this.x[i] = x; this.r0[i] = this.r[i] = T.r * (type === 0 ? rr(.94, 1.1) : 1); this.y[i] = this.r[i]; this.vx[i] = -T.sp; this.vy[i] = 0;
    this.hp[i] = this.mhp[i] = T.hp * rr(.8, 1.2) * (1 + TU.tough[1] * Math.max(0, this.lv - TU.tough[0])); this.lane[i] = lane; this.zo[i] = rr(-.42, .42) / LANES; this.z[i] = (lane + .5) / LANES + this.zo[i];
    this.ct[i] = this.life[i] = this.fl[i] = this.tum[i] = this.burn[i] = this.bd[i] = this.hit[i] = this.rot[i] = 0; this.ph[i] = rand(); this.drv[i] = rr(.72, 1.22); this.sp[i] = T.sp * rr(.8, 1.25); this.im[i] = 1 / T.m; this.ax[i] = this.x[i]; this.ay[i] = this.y[i]; this.avx[i] = this.avy[i] = this.hs[i] = this.ant[i] = 0; this.an[i] = 255; this.tp[i] = 0;
    this.slT[i] = this.slK[i] = this.et[i] = this.mad[i] = this.es[i] = this.dn[i] = 0; this.eye[i] = 0; this.dz[i] = this.by[i] = this.why[i] = this.rg[i] = this.mi[i] = this.fr[i] = this.dro[i] = 0; this.type[i] = type; this.st[i] = 0; this.vr[i] = (rand() * 8) | 0; this.con[i] = 0; this.slow[i] = 1; this.id[i] = ++this.uid; return i;
  }
  del(i) { if (this.rg[i]) this.freed.push(this.rg[i] - 1); const j = --this.n; if (i !== j) for (const k of ['x', 'y', 'px', 'py', 'vx', 'vy', 'r', 'r0', 'hp', 'mhp', 'z', 'zo', 'ct', 'life', 'fl', 'tum', 'burn', 'bd', 'ph', 'rot', 'hit', 'drv', 'sp', 'im', 'slow', 'slT', 'slK', 'lane', 'type', 'st', 'vr', 'con', 'id', 'eye', 'dz', 'why', 'by', 'rg', 'mi', 'fr', 'dro', 'ax', 'ay', 'avx', 'avy', 'hs', 'ant', 'an', 'tp', 'et', 'mad', 'es', 'dn']) this[k][i] = this[k][j]; }
  sx(i) { return this.x[i] + this.z[i] * SHX; } sy(i) { return this.y[i] + this.z[i] * SHY + (this.type[i] > 9 ? (this.es[i] >= 4 ? 14 : (.43 + .27 * Math.sin(this.t * 3.1 + i)) * this.tall(i) / this.gk()) * this.gk() : 0); }
  lit(i) { return this.beam(this.sx(i), this.sy(i)); }
  beam(x, y) { for (const L of this.lights) if (this.inL(L, x, y)) return true; return false; }
  inL(L, x, y) { if (L.off && L.hot <= 0) return false; const dx = x - L.x, dy = (y - L.y) * 1.25, r = L.r * (L.hot > 0 ? 1.75 : 1); return dx * dx + dy * dy < r * r; }
  topAt(l, x) { const c = ((x + 620) / COLW) | 0; return c < 0 || c >= NCOL ? 0 : this.top[l * NCOL + c]; }
  kill(i, c, burnt) {
    if (this.st[i]) return; const ty = this.type[i], T = TYPES[ty], sun = c === 'sun';
    this.st[i] = 1; this.ct[i] = 0; this.why[i] = WHY[c] || 1; this.life[i] = this.mi[i] === 255 ? .01 : sun ? rr(.5, 1.3) : this.burn[i] > 0 ? rr(2, 3.4) : rr(6, 10); if (ty === 2) this.life[i] *= 1.2; if (ty === 9 && !sun) { this.st[i] = 0; this.burstBall(i, 0); } if (ty > 9) { this.life[i] = 1.8; this.im[i] = 1 / 400; this.emit(sun ? 'gflee' : 'gdie', { x: this.x[i], y: this.y[i], z: this.z[i], ty }); if (sun) { this.life[i] = 1.8; if (this.boss && this.id[i] === this.boss.id) this.bossGone('sun'); } else if (this.boss && this.id[i] === this.boss.id) this.bossDown(this.x[i], this.y[i], this.z[i]); if (ty === 13 && !sun) for (let q = 0; q < 46 && this.n < 7900; q++) { const a = rr(0, 6.28), d = Math.sqrt(rand()) * 60, j = this.add(0, this.x[i] + Math.cos(a) * d, clamp((this.z[i] * LANES + rr(-2.6, 2.6)) | 0, 0, LANES - 1)); if (j < 0) break; this.y[j] = this.ay[j] = 60 + Math.sin(a) * d * .8; this.vx[j] = rr(-260, 160); this.vy[j] = rr(0, 220); this.fl[j] = .3; this.tum[j] = GU + rr(.2, 1); } } this.im[i] *= 1.6;
    const k = sun ? .4 : 1, p = T.pay * TU.pay * k * this.scrapK * this.ratPart; this.money += p; this.earned += p; this.incA = (this.incA || 0) + p; this.kills++; const f = burnt && this.by[i] ? this.slots[this.by[i] - 1] : null; if (f && f.G) { f.kills++; c = f.type; } this.addRP((T.rp || (ty === 2 ? 5 : 1)) * TU.rp * k * this.ratRP, c); if (f) c = 'fire'; this.incB = (this.incB || 0) + TU.rp * k;
    this.emit('die', { x: this.x[i], y: this.y[i], z: this.z[i], c, ty }); if (ty === 3 && !sun) { this.life[i] = .01; this.shed(i, 0, 1, 210); if (this.gasQ.length < 60) this.gasQ.push([this.x[i], this.y[i], this.z[i]]); }       // 胀气的一死就炸，下一步再炸，免得一串套一串
  }
  // ---------- 一步 ----------
  step() {
    const dt = DT; this.t += dt; this.wallH += (wallHOf(this.wall) - this.wallH) * .06;
    this.phaseStep(dt); this.spawnStep(dt); this.lightStep(dt); this.eliteStep(dt); this.bossStep(dt); this.weaponStep(dt); this.cmdStep(dt); this.myStep(dt); this.supStep(dt); this.ratStep(dt); this.campStep(); this.sqStep(dt); this.birdStep(dt); this.fieldStep(dt); if (this.gasQ.length) for (const q of this.gasQ.splice(0, 6)) this.bang(...q, .03, 0, 'gas'); this.physics(dt); this.statStep(dt);
  }
  smallWave(w) { this.queue.push({ n: w.n, rate: w.n / (3.2 - 1.4 * young(this.lv)), small: 1 }); }
  phaseStep(dt) {
    this.pt += dt; const P = this.plan; for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] = Math.max(0, this.cd[k] - dt); if (this.lumT > 0) this.lumT -= dt;
    if (this.phase === 'day') { this.strayStep(dt); if (!this.dusk && P.small.length && young(this.lv) && this.pt > this.dayLen - TU.sm[3]) { this.dusk = 1; this.smallWave(P.small[0]); } if (this.pt >= this.dayLen) this.startNight(); }
    else if (this.phase === 'night') {
      while (P.small.length && P.small[0].t <= this.pt) this.smallWave(P.small.shift());
      while (P.birds.length && P.birds[0].t <= this.pt) this.flock(P.birds.shift());
      while (P.el.length && P.el[0].t <= this.pt) this.spawnElite(P.el.shift().ty);
      if (!this.bell && this.pt > P.tH - 6) { this.bell = true; this.emit('bell', {}); }
      if (!this.horde && this.pt >= P.tH) { this.horde = true; this.ratHorde(); this.queue.push({ n: P.H, rate: P.H / P.dur }); this.emit('horde', {}); }
      if (this.pt >= P.T) { this.phase = 'dawn'; this.pt = 0; this.queue.length = 0; for (const b of this.birds) if (b.st < 8) b.st = 5; if (this.boss && this.boss.bird) this.bossGone('sun'); this.sunX = this.spawnX + 120; this.sunV = (this.spawnX + 200) / 3.6; this.emit('dawn', {}); }
      else if (this.over >= 3) { if (this.god) this.over = 0; else this.lose(); }
    } else if (this.phase === 'dawn') { if (this.pt > 1.1) this.sunX -= this.sunV * dt; if (this.pt > 6.5) { this.best = Math.max(this.best, this.night); this.night++; this.toDay(true); } }
    else if (this.phase === 'lost') { if (this.pt > 6.5) this.toDay(false); }
  }
  // 白天零星走来几只（12-26 她要的：“让丧尸在白天也来一些零星的, 增加一些氛围感”）。走得慢，让太阳晒得冒烟，从画面外头进来；几只值班的鼠会打。不算进尸潮，也不影响输赢
  strayStep(dt) {
    if ((this.sg -= dt) > 0) return; this.sg = rr(2.2, 4.6); if (this.pt > this.dayLen - 5 || this.alive > 3) return;
    const z = rand(), v = this.seeR ? Math.max(430, this.seeR + 40) - z * SHX : 1e9, i = this.add(0, Math.min(this.spawnX + 40, v) + rr(0, 90), Math.min(LANES - 1, (z * LANES) | 0)); if (i < 0) return; this.sp[i] *= rr(.55, .85); this.hp[i] *= .7;
  }
  // 白天谁值班：先是狙击手、步枪，不够了再叫机枪；点点和奶油歇着
  duty() { const N = this.slots.filter(s => s.r).length, m = N < 7 ? 1 : N < 16 ? 2 : 3, o = { snipe: 0, rifle: 1, lmg: 2, hmg: 3 }; for (const s of this.slots) s.duty = 0; this.slots.filter(s => s.r && s.g && s.G && o[s.G.line] !== undefined).map(s => [s, o[s.G.line] + (s.r.core ? 9 : 0) + rand() * 1.4]).sort((a, b) => a[1] - b[1]).slice(0, m).forEach(q => { q[0].duty = 1; }); this.sg = rr(.2, 1.2); }
  replan() { this.plan = nightPlan(this.night); }
  startNight() { if (this.campOn && !this.fed) this.eat(); this.sqNight(); this.cmdNight(); for (const k in this.cd) if (this.cd[k] > 900) this.cd[k] = 0; this.phase = 'night'; this.pt = 0; this.plan = nightPlan(this.night); if (this.dusk) this.plan.small.shift(); this.dusk = 0; this.bell = this.horde = false; this.over = 0; this.pileMax = 0; this.sunX = 9999; this.nk = this.kills; this.ratNight(); this.bossNight(); this.emit('night', { n: this.night }); }
  toDay(won) { this.phase = 'day'; this.pt = 0; this.over = this.dusk = 0; this.sunX = 9999; this.won = won; for (let i = this.n - 1; i >= 0; i--) if (!won || !this.st[i]) this.del(i); this.gridN = 0; this.lumT = 0; this.queue.length = this.gasQ.length = this.pools.length = this.shells.length = this.birds.length = this.acid.length = this.hurl.length = this.subs.length = this.lures.length = this.planes.length = this.marks.length = this.doz.length = 0; this.rally = this.rapid = this.hoseT = 0; this.cmdDay(won); this.sqDay(won); this.campDay(won); this.ratDay(won); for (const s of this.slots) this.idle(s); this.duty(); this.plan = nightPlan(this.night); this.emit('day', { won, n: this.night }); }
  lose() { this.bossGone('lost'); this.phase = 'lost'; this.left = this.plan.T - this.pt; this.pt = 0; this.losses++; this.queue.length = 0; this.emit('lost', { left: this.left }); }
  spawnStep(dt) {
    const P = this.plan;
    for (let q = this.queue.length - 1; q >= 0; q--) {
      const Q = this.queue[q]; Q.a = (Q.a || 0) + Q.rate * dt * (Q.small ? 1 : (.6 + .8 * Math.min(1, (Q.age = (Q.age || 0) + dt) / 4)));
      while (Q.a >= 1 && Q.n > 0) {
        if (this.n > this.cap - 60) { Q.a = 0; break; } Q.a--; Q.n--; const u = rand(); let ty = 0;
        if (u < P.brute && !Q.small) ty = 2; else if (u < P.brute + P.gas) ty = 3; else if (u < P.brute + P.gas + P.run) ty = 1;
        const i = this.add(ty, this.spawnX + rr(0, 90), (rand() * LANES) | 0); if (i >= 0) this.sp[i] *= Q.small ? 1 + TU.sm[1] * rr(.6, 1.4) * young(this.lv) : Math.min(3, TU.run + TU.rung * Math.max(0, this.lv - 5));
      }
      if (Q.n <= 0) this.queue.splice(q, 1);
    }
  }
  // ---------- 探照灯 ----------
  // 两盏（12-26 她要的：“一个负责里面一个负责外面半段”）：0 塔前角，管墙根到半路；1 塔后角，管半路到路尽头。只有自动和关闭两档，强光照射的时候才由玩家指地方（12-26 她定的）。
  // 自己找：每三分之一秒把自己那半段切成格子数一遍，谁那儿最要紧照谁；看中了就跟着走，别处要紧出一半以上才换，换完至少照一会儿。
  // 灯是有分量的，拿弹簧带着转，不会一跳一跳（原来每帧随机抽 26 只算平均，人少的时候乱晃，她说“有时候会鬼畜”）
  get midL() { return 60 + this.spawnX * .5; }
  lightStep(dt) {
    for (const L of this.lights) { if (L.hot > 0) this.glareStep(dt, L);
      if (!(L.hot > 0) && (L.tt -= dt) <= 0) { L.tt = .33; this.pickL(L); }
      const w = L.id < 0 ? 1.5 : 3.4, cap = L.id < 0 ? 150 : 520, g = Math.min(1, dt * 4.5); L.gx += (L.tx - L.gx) * g; L.gy += (L.ty - L.gy) * g; L.vx += (w * w * (L.gx - L.x) - 2 * w * L.vx) * dt; L.vy += (w * w * (L.gy - L.y) - 2 * w * L.vy) * dt; const v = Math.hypot(L.vx, L.vy); if (v > cap) { L.vx *= cap / v; L.vy *= cap / v; } L.x += L.vx * dt; L.y += L.vy * dt; }
  }
  pickL(L) {
    const a = L.k ? this.midL : 20, b = L.k ? this.spawnX - 30 : this.midL, NX = 9, NY = 5, cw = (b - a) / NX, ch = (this.wallH + SHY) / NY, W = this.gl || (this.gl = new Float32Array(NX * NY)); W.fill(0); let any = 0; L.hold = (L.hold || 0) - .33;
    const o = L.k && this.lights[0].id >= 0 ? this.lights[0] : null, O2 = (L.r * 1.7) ** 2;        // 里面那盏已经照着的，外面这盏往后找
    const wt = i => { const u = Math.max(0, this.y[i] - 26) / this.wallH, t = this.type[i]; return (o && (this.sx(i) - o.tx) ** 2 + (this.sy(i) - o.ty) ** 2 < O2 ? .15 : 1) * (1 + 7 * u * u) * (t > 8 ? 14 : t > 3 ? 5 : t === 2 ? 2 : 1) * (L.k ? 1.5 - .8 * (this.sx(i) - a) / (b - a) : 1.7 - 1.4 * (this.sx(i) - a) / (b - a)); };
    for (let i = 0; i < this.n; i++) { if (this.st[i]) continue; const X = this.sx(i); if (X < a || X > b) continue; W[clamp(((X - a) / cw) | 0, 0, NX - 1) + NX * clamp((this.sy(i) / ch) | 0, 0, NY - 1)] += wt(i); any = 1; }
    if (!any) { if (L.id >= 0 || (L.go = (L.go || 0) - .33) <= 0) { L.id = -1; L.go = rr(3, 6); L.tx = rr(a + (L.k ? 60 : 160), b - (L.k ? 100 : 60)); L.ty = rr(30, 150); } return; }        // 没人：慢慢巡
    const at = (x, y) => { let s = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (x + u >= 0 && x + u < NX && y + v >= 0 && y + v < NY) s += W[x + u + NX * (y + v)] * (u || v ? .35 : 1); return s; }; let bs = 0, bc = 0; for (let c = 0; c < NX * NY; c++) if (W[c]) { const s = at(c % NX, (c / NX) | 0); if (s > bs) { bs = s; bc = c; } }
    const cx = clamp(((L.tx - a) / cw) | 0, 0, NX - 1), cy = clamp((L.ty / ch) | 0, 0, NY - 1), now = L.id >= 0 && L.tx >= a && L.tx <= b ? at(cx, cy) : 0; let x = L.tx, y = L.ty; if (!now || L.hold <= 0 && bs > now * 1.5) { x = a + (bc % NX + .5) * cw; y = (((bc / NX) | 0) + .5) * ch; L.hold = 1.8; } L.id = 1;
    let sx = 0, sy = 0, sw = 0; const R2 = (L.r * 1.25) ** 2; for (let i = 0; i < this.n; i++) { if (this.st[i]) continue; const X = this.sx(i), Y = this.sy(i), d = (X - x) ** 2 + (Y - y) ** 2; if (d > R2 || X < a - 30 || X > b + 30) continue; const w = wt(i) * (1.1 - d / R2); sx += X * w; sy += (Y + 10) * w; sw += w; } L.tx = Math.min(sw ? sx / sw : x, this.spawnX - 40 - L.r * .8); L.ty = sw ? sy / sw : y;        // 别照到画面外头去
  }
  // ---------- 天上飞的 ----------
  flock({ c, v }) { // 一群从天边过来
    const h = this.wallH + 120, B = (o) => this.birds.push({ x: this.spawnX + rr(0, 200), y: h + rr(0, 130), z: rr(.1, .9), vx: -200, vy: 0, st: 0, t: rr(0, 9), cd: rr(.4, 3.4), a: rr(0, 6.28), dir: -1, hit: 0, ...o });
    for (let k = 0; k < c; k++) B({ v: 0, hp: 60, sp: rr(185, 235), R: rr(70, 150) }); for (let k = 0; k < v; k++) B({ v: 1, hp: 460, sp: rr(66, 80), y: h + rr(30, 90), x: this.spawnX + 60 + k * rr(90, 200), load: (rand() * 8) | 0, dx: rr(-46, -20) }); this.emit('birds', { c, v });
  }
  birdStep(dt) {
    const cap = Math.min(8, 1 + (this.lv - 3)); let busy = 0; for (const s of this.slots) s.eye = 0; for (const b of this.birds) if (b.st === 2 || b.st === 3) { busy++; b.tgt.eye = 1; }
    for (let k = this.birds.length - 1; k >= 0; k--) {
      const b = this.birds[k]; b.t += dt; if (b.hit > 0) b.hit -= dt * 5; let tx, ty, sp = b.sp, turn = 2.6;
      if (b.st === 8) { b.vy -= 760 * dt; b.vx *= .995; b.x += b.vx * dt; b.y += b.vy * dt; const f = b.x < 0 && b.x > -WD ? this.wallH : 0; if (b.y <= f + 3) { this.emit('splat', { x: b.x, y: f, z: b.z, v: b.v }); this.birds.splice(k, 1); } continue; }        // 打下来了，往下掉
      for (const L of this.lights) if (L.hot > 0 && !b.v && b.st < 5) { const dx = b.x + b.z * SHX - L.x, dy = b.y + b.z * SHY - L.y; if (dx * dx + dy * dy < L.r * L.r * 3) { b.st = 1; b.cd = rr(4, 7); } }     // 强光晃着的不敢下来
      if (b.king) { if (!this.kingStep(b, dt)) this.birds.splice(k, 1); continue; }
      if (b.v) { // 秃鹫：慢慢飞到墙头上空，撒手，飞走
        if (b.st === 0) { tx = b.dx; ty = this.wallH + 96 + 10 * Math.sin(b.t * 1.3) + Math.max(0, b.x) * .12; if (b.x < b.dx + 5) { this.dropOne(b, 1); b.st = 5; b.sp = 150; } } else { tx = 900; ty = this.wallH + 700; turn = 1.4; if (b.y > this.wallH + 420) { this.birds.splice(k, 1); continue; } }
      } else if (b.st === 5) { tx = b.x + 300; ty = b.y + 260; if (b.y > this.wallH + 420 || b.x > this.spawnX + 80) { this.birds.splice(k, 1); continue; } }
      else if (b.st <= 1) { // 在墙头上空打转，等空子
        const cx = 30, cy = this.wallH + 118; b.a += dt * b.sp / b.R; tx = cx + Math.cos(b.a) * b.R * 1.3; ty = cy + Math.sin(b.a) * b.R * .4; if (b.st === 0) { if (b.x < 260) b.st = 1; else { tx = 30; ty = cy + 60 + 26 * Math.sin(b.t * 1.7 + b.a); } }
        b.cd -= dt; if (b.st === 1 && b.cd <= 0 && busy < cap && this.phase === 'night') { const L = this.slots.filter(s => s.r && s.type && !s.eye && s.pin <= 0); b.cd = .5; if (L.length) { b.tgt = L[(rand() * L.length) | 0]; b.tgt.eye = 1; b.st = 2; busy++; } }
      } else { const s = b.tgt; tx = s.x + 18; ty = this.wallH + s.y + 35; b.z += (s.z - b.z) * .05; sp = 270; turn = 5.4;
        if (b.st === 2 && Math.hypot(b.x - tx, b.y - ty) < 13) { b.st = 3; b.pt = rr(2.4, 3.6); this.emit('caw', {}); }
        if (b.st === 3) { b.pt -= dt; s.pin = .35; b.x += (tx + 5 * Math.sin(b.t * 9) - b.x) * .2; b.y += (ty + 5 * Math.abs(Math.sin(b.t * 7)) - b.y) * .2; b.vx = -40; b.vy = 0; b.dir = -1; if (rand() < dt * 5) this.emit('peck', { x: b.x - 8, y: b.y - 6, z: s.z }); if (b.pt <= 0) { b.st = 1; b.cd = rr(4, 8); b.vx = 120; b.vy = 160; } continue; } }
      const ax = tx - b.x, ay = ty - b.y, d = Math.hypot(ax, ay) || 1, q = Math.min(1, turn * dt); b.vx += (ax / d * sp - b.vx) * q; b.vy += (ay / d * sp - b.vy) * q; b.x += b.vx * dt; b.y += b.vy * dt; if (Math.abs(b.vx) > 24) b.dir = b.vx < 0 ? -1 : 1;
    }
  }
  dropOne(b, live) { // 抓着的那只掉下来：活着扔上墙头，或者连鸟一起打下来
    const l = clamp((b.z * LANES) | 0, 0, LANES - 1), i = this.add(0, b.x, l); if (i < 0) return; this.vr[i] = b.load; this.z[i] = b.z; this.y[i] = this.ay[i] = b.y - 34; this.ax[i] = b.x; this.vx[i] = b.vx * .6; this.vy[i] = 0; this.fl[i] = live ? .25 : .9; b.load = -1; if (live) this.tp[i] = 1; else this.kill(i, 'fall'); this.emit(live ? 'drop' : 'lose1', { x: b.x, y: b.y, z: b.z });
  }
  // 墙头上的那只往最近的鼠那儿去，够着了就扑住，鼠打不了枪；扑上几秒自己也让鼠推下去了
  topGo(i, dt) {
    let s = this.slots[this.tp[i] - 2]; if (!s) { let d = 1e9, k = 0; const any = this.slots.some(q => q.r && q.row === 'front'); for (const q of this.slots) { if (!q.r || any && q.row !== 'front' || q.row === 'tower') continue; const e = Math.hypot(q.x + 12 - this.x[i], (q.z - this.z[i]) * SHY) + (q.x > this.x[i] ? 40 : 0); if (e < d) { d = e; k = q.i; s = q; } } if (!s) return -this.sp[i] * .5; this.tp[i] = k + 2; this.lane[i] = clamp((s.z * LANES) | 0, 0, LANES - 1); }
    if (!s.r) { this.tp[i] = 1; return 0; } const dx = s.x + 15 - this.x[i]; if (Math.abs(dx) < 9) { s.pin = .35; if (this.type[i] === 6) this.wound(s, 16 * dt, .35); this.hp[i] -= this.mhp[i] * dt / 7; if (this.hp[i] <= 0) this.kill(i, 'melee'); return 0; } return Math.sign(dx) * this.sp[i] * .8;
  }
  flak(X, Y, R, d) { this.emit('flak', { x: X, y: Y, R }); for (const b of this.birds) { if (b.st >= 8) continue; const e = Math.hypot(b.x + b.z * SHX - X, b.y + b.z * SHY - Y) - (b.king ? 60 : b.v ? 16 : 6); if (e < R) this.birdHurt(b, d * (1 - .5 * Math.max(0, e) / R)); } }
  birdHurt(b, d) { if (b.st >= 8) return; b.hp -= d; b.hit = 1; if (b.hp > 0) return; if (b.king) this.bossDown(b.x, b.y, b.z); else if (b.v && b.load >= 0) this.dropOne(b, 0); b.st = 8; b.vx *= .5; b.vy = 60; b.a = rr(-9, 9); const p = (b.v ? 24 : 4) * TU.pay * this.scrapK; this.addRP(b.v ? 20 : 4, 'aa'); this.money += p; this.earned += p; this.incA = (this.incA || 0) + p; this.kills++; this.emit('bdie', { x: b.x, y: b.y, z: b.z, v: b.v }); }
  // 场上有诱饵：近的往那儿挤，挤到跟前就围着打转
  lureV(i, m) { const v = this.sp[i] * this.slow[i] * m; for (const L of this.lures) { const d = L.x - this.x[i]; if (Math.abs(d) < 330 && Math.abs(this.z[i] - L.z) < .75) { if (rand() < .02) { const t = clamp((L.z * LANES) | 0, 0, LANES - 1); this.lane[i] += Math.sign(t - this.lane[i]); } return Math.abs(d) < 14 ? 0 : Math.sign(d) * v; } } return -v; }
  avTop(x) { let a = 0; for (let l = 0; l < LANES; l++) a += this.topAt(l, x); return a / LANES; }
  // ---------- 物理：每只一个带体积的点，往左挤 + 重力 + 互相顶开 ----------
  physics(dt) {
    const { x, y, px, py, vx, vy, r, r0, st, lane, con, fl, tum, burn, im, slow, drv, sp, type } = this; const wallH = this.wallH, siege = this.phase === 'night' && this.horde;
    // 一阵一阵地往上涌
    const mad = Math.min(3, 1 + TU.tough[2] * Math.max(0, this.lv - TU.tough[0]));      // 越往后挤得越疯，尸堆越陡
    this.surgeT -= dt; if (this.surgeT <= 0) { this.surgeT = rr(2.2, 5); this.surgeL = (rand() * LANES) | 0; this.surge = 1; } this.surge *= .985;
    const sun = this.sunX, LU = this.lures.length > 0, FAR = (siege ? TU.far * Math.max(0, this.lv - 2.5) / 2 : 0) + (this.dusk || this.phase === 'night' && !siege ? TU.sm[2] * young(this.lv) : 0);      // 路加长以后尸潮在远处那段走快些，不然没到墙根就死光了
    for (let i = this.n - 1; i >= 0; i--) {
      if (this.hit[i] > 0) this.hit[i] -= dt * 5; if (fl[i] > 0) { fl[i] -= dt; if (!st[i]) tum[i] = Math.max(tum[i], GU + .45 + this.id[i] % 8 * .1); }
      if (tum[i] > 0 && (fl[i] <= 0 && (con[i] || y[i] < r[i] + 6) || st[i])) tum[i] -= dt;      // 没落地之前不算时间：飞着、瘫着、正在爬起来的都不使劲
      if (burn[i] > 0) { burn[i] -= dt; if (!st[i]) { this.hp[i] -= this.bd[i] * dt; if (this.hp[i] <= 0) this.kill(i, 'fire', 1); else burn[i] = Math.max(burn[i], .4); } }
      if (st[i]) { const c = (this.ct[i] += dt); if (x[i] < 0 && this.phase !== 'lost' && this.life[i] - c > .7) this.life[i] = c + .7; const L = this.life[i]; if (c >= L) { this.del(i); continue; } r[i] = r0[i] * (1 - .72 * Math.pow(c / L, 1.3)); }
      else if (x[i] + this.z[i] * SHX > sun) { this.kill(i, 'sun'); }
      if (!st[i]) { if (this.phase === 'night' && this.lit(i)) { this.eye[i] += dt; if (this.eye[i] < DAZE) { slow[i] = Math.min(slow[i], type[i] === 2 || type[i] > 8 ? .75 : .42); this.dz[i] = 1; } else this.dz[i] = 0; } else { this.dz[i] = 0; if (this.eye[i] > 0) this.eye[i] -= dt * .5; } }
      if (this.slT[i] > 0) { this.slT[i] -= dt; slow[i] = Math.min(slow[i], this.slK[i]); }
      const base = type[i] === 2 ? 1.15 : 1, k = Math.abs(lane[i] - this.surgeL) < 2 ? 1 + .45 * this.surge : 1;
      let A = 0; if (this.frz && !st[i]) { vx[i] *= .8; } else if (!st[i] && fl[i] <= 0 && tum[i] <= 0) { const m9 = this.mad[i] > 0 ? 1.7 : 1, tv = this.tp[i] ? this.topGo(i, dt) : type[i] > 3 ? this.eliteV(i) : LU ? this.lureV(i, m9) : -sp[i] * slow[i] * m9 * (FAR && x[i] > 620 ? 1 + FAR * Math.min(1, (x[i] - 620) / 320) : 1), want = (tv - vx[i]) * 9, lim = GRAV * (con[i] ? .86 : .5) * drv[i] * k * base * mad * m9 * (slow[i] < 1 ? .5 : 1) * (siege || this.phase === 'lost' ? 1 : .72); A = clamp(want, -lim, lim * .6); }
      else if ((st[i] || fl[i] <= 0) && y[i] < r[i] + 3) A = -vx[i] * (st[i] ? 24 : 12);
      if (type[i] === 6 && this.isKin(i)) { this.kinStep(i, dt); vx[i] = (px[i] - x[i]) / dt; vy[i] = (py[i] - y[i]) / dt; slow[i] = 1; continue; }
      slow[i] = 1; vx[i] += A * dt; vy[i] -= GRAV * dt; const mv = fl[i] > 0 ? 1100 : 330, s2 = vx[i] * vx[i] + vy[i] * vy[i]; if (s2 > mv * mv) { const q = mv / Math.sqrt(s2); vx[i] *= q; vy[i] *= q; }
      px[i] = x[i] + vx[i] * dt; py[i] = y[i] + vy[i] * dt;
    }
    const n = this.gridN = this.n, cs = this.cs, ord = this.ord, cell = this.cell, P = this.pair; cs.fill(0);
    for (let i = 0; i < n; i++) { const cx = clamp(((px[i] - X0) / CELL) | 0, 1, NX - 2), cy = clamp((py[i] / CELL) | 0, 0, NY - 2), c = type[i] === 6 && this.isKin(i) ? lane[i] * NC + (NY - 1) * NX + 1 + (this.id[i] % 180) : lane[i] * NC + cy * NX + cx; cell[i] = c; cs[c + 1]++; con[i] = 0; }
    for (let c = 0, m = NC * LANES; c < m; c++) cs[c + 1] += cs[c];
    for (let i = n - 1; i >= 0; i--) ord[--cs[cell[i] + 1]] = i;   // 之后 cs[c+1] 是 c 的开头
    let np = 0; const PM = P.length - 4, big = [];
    const st0 = c => cs[c + 1], en = c => c + 2 <= NC * LANES ? cs[c + 2] : n;
    for (let a = 0; a < n; a++) { const i = ord[a], c = cell[i], xi = px[i], yi = py[i], ri = r[i]; if (ri > 10) big.push(i);
      for (let q = 0; q < 5; q++) { const c2 = q === 0 ? c : q === 1 ? c + 1 : c + NX + q - 3; let b = q === 0 ? a + 1 : st0(c2); const e = en(c2);
        for (; b < e; b++) { const j = ord[b], dx = px[j] - xi, dy = py[j] - yi, m = ri + r[j] + 1.5; if (dx * dx + dy * dy < m * m && np < PM) { P[np++] = i; P[np++] = j; } } } }
    for (const i of big) { const cx = cell[i] % NX, cy = ((cell[i] % NC) / NX) | 0, l = lane[i], w = r[i] > 18 ? 3 : 2; if (cy >= NY - 1) continue; for (let gy = Math.max(0, cy - w); gy <= Math.min(NY - 2, cy + w); gy++) for (let gx = Math.max(0, cx - w); gx <= Math.min(NX - 1, cx + w); gx++) { if (Math.abs(gx - cx) < 2 && Math.abs(gy - cy) < 2) continue; const c2 = l * NC + gy * NX + gx; for (let b = st0(c2), e = en(c2); b < e; b++) { const j = ord[b]; if (r[j] > 10 && j < i) continue; const dx = px[j] - px[i], dy = py[j] - py[i], m = r[i] + r[j]; if (dx * dx + dy * dy < m * m && np < PM) { P[np++] = i; P[np++] = j; } } } }
    // 躺在野地里的尸体谁也推不动：活的从上面迈过去，后倒的叠在上面。埋进尸堆里的照旧一起挤
    const lie = this.lie || (this.lie = new Float32Array(MAX)); for (let i = 0; i < n; i++) lie[i] = st[i] && fl[i] <= 0 && this.ct[i] > .2 && y[i] < r[i] + 14 ? 1 - clamp((this.topAt(lane[i], x[i]) - 46) / 40, 0, 1) : 0;
    for (let it = 0; it < ITER; it++) {
      for (let k = 0; k < np; k += 2) { const i = P[k], j = P[k + 1]; let dx = px[j] - px[i], dy = py[j] - py[i]; const m = r[i] + r[j], d2 = dx * dx + dy * dy; if (d2 >= m * m) continue;
        let d = Math.sqrt(d2); if (d < .01) { dx = rand() - .5; dy = rand() - .5; d = Math.hypot(dx, dy) || 1; } const w = im[i] + im[j], c = (m - d) / d / w * .82, qi = 1 - lie[i], qj = 1 - lie[j], ki = 1 - (st[i] ? .97 : .75) * lie[j], kj = 1 - (st[j] ? .97 : .75) * lie[i]; px[i] -= dx * c * im[i] * qi * ki; py[i] -= dy * c * im[i]; px[j] += dx * c * im[j] * qj * kj; py[j] += dy * c * im[j]; if (!it) { con[i]++; con[j]++; } }
      for (let i = 0; i < n; i++) { const ri = r[i];
        if (type[i] === 6 && this.es[i] === 1 && !st[i]) continue; if (this.tp[i]) { px[i] = clamp(px[i], -WD + 8, -6); if (py[i] < wallH + ri * .8) { py[i] = wallH + ri * .8; con[i] = con[i] || 1; } continue; }
        if (px[i] < ri) { if (px[i] < -WD - ri) { if (px[i] < -600) px[i] = -600; } else if (py[i] > wallH - ri * .35 && (x[i] < 0 || st[i] && this.phase === 'lost' || !st[i] && this.topAt(lane[i], 18) > wallH * .82)) { if (py[i] < wallH + ri * .8) py[i] = wallH + ri * .8; } else if (px[i] > -40) px[i] = ri; else px[i] = -WD - ri; }
        if (py[i] < ri * .85) { py[i] = ri * .85; } }
    }
    const idt = 1 / dt;
    // 画在哪（ax、ay）：挤在一起的时候真位置一直在抖，画的只跟它大概往哪去；飞着的、没人挤的跟得紧
    const { ax, ay, avx, avy } = this;
    for (let i = 0; i < n; i++) { const free = fl[i] > 0 || tum[i] > 0, k = free ? .6 : con[i] > 1 ? .045 : .2, ex = px[i] - ax[i], ey = py[i] - ay[i], far = .1 * clamp((Math.abs(ex) + Math.abs(ey) - 10) / 30, 0, 1);
      avx[i] += ((px[i] - x[i]) * idt - avx[i]) * k; avy[i] += ((py[i] - y[i]) * idt - avy[i]) * k; ax[i] += avx[i] * dt + ex * (k + far); ay[i] += avy[i] * dt + ey * (k + far); }
    for (let i = 0; i < n; i++) { let nx = (px[i] - x[i]) * idt, ny = (py[i] - y[i]) * idt; if (con[i]) { const q = st[i] ? .86 : .93; nx *= q; ny *= q; } if (ny > vy[i] + 260 && fl[i] <= 0) ny = vy[i] + 260; vx[i] = nx; vy[i] = ny; x[i] = px[i]; y[i] = py[i]; }
    for (let k = 0; k < np; k += 2) { const i = P[k], j = P[k + 1], a = lie[i] + lie[j] > .5 ? 0 : (vx[j] - vx[i]) * .05, b = (vy[j] - vy[i]) * .05; vx[i] += a; vy[i] += b; vx[j] -= a; vy[j] -= b; }   // 身上蹭着，带一点摩擦
    this.pairs = np >> 1;
    // 烧到旁边的
    if (((this.t * 60) | 0) % 9 === 0) { const sp = (this.spr || .007); for (let k = 0; k < np; k += 2) { const i = P[k], j = P[k + 1]; if ((burn[i] > 0) !== (burn[j] > 0) && rand() < sp) { const a = burn[i] > 0 ? i : j, b = a === i ? j : i; if (this.burn[a] > .8 || !st[a]) this.ignite(b, this.bd[a] * .9, sp, this.by[a]); } } }
    // 每列多高
    const top = this.top; for (let k = 0; k < top.length; k++) top[k] *= .8;
    for (let i = 0; i < n; i++) { if (fl[i] > 0 || (!con[i] && y[i] > 24) || type[i] > 8) continue; const c = ((x[i] + 620) / COLW) | 0; if (c < 0 || c >= NCOL) continue; const o = lane[i] * NCOL + c, h = y[i] + r[i]; if (h > top[o]) top[o] = h; }
  }
  statStep(dt) {
    const { x, y, z, zo, lane, st, con, tum, ph, vx, vy, rot, r, top } = this; let al = 0, over = 0; const tops = this.tops; tops.length = 0;
    const hs = [], wallH = this.wallH;
    for (let i = 0; i < this.n; i++) {
      const l = lane[i]; z[i] += ((l + .5) / LANES + zo[i] - z[i]) * (this.tp[i] ? .025 : .09); const sp = Math.hypot(this.avx[i], this.avy[i]);
      if (!st[i]) { al++; ph[i] += dt * (con[i] > 2 && sp < 34 ? .5 + .3 * (this.id[i] % 7) / 7 + sp / 130 : .9 + sp / 62); if (x[i] < -5 && y[i] > wallH && this.fl[i] <= 0) { if (this.type[i] !== 6) over++; if (x[i] > -WD) tops.push(i); }
        // 换条：旁边那条低就往那边去，整堵尸墙才齐
        if (con[i] && !this.tp[i] && this.type[i] < 9 && rand() < .05) { const c = ((x[i] + 620) / COLW) | 0, d = rand() < .5 ? -1 : 1, m = l + d; if (m >= 0 && m < LANES && c > 0 && c < NCOL - 1) { const T = top[m * NCOL + c]; if (T < y[i] - r[i] * 1.1 || (y[i] < 14 && T < 10)) lane[i] = m; } if (y[i] > 40 && rand() < .035 && top[l * NCOL + c] - y[i] < r[i] * 2) { tum[i] = GU + rr(.1, .5); vx[i] += rr(60, 190); vy[i] += rr(20, 120); } } }
    }
    this.alive = al; if (this.phase === 'night') { this.over = over; }
    // 尸墙高度：贴墙那几列，取第三高的一条，别让一只跳起来的算数
    for (let l = 0; l < LANES; l++) { let h = 0; for (let c = 39; c < 43; c++) h = Math.max(h, top[l * NCOL + c]); hs.push(h); } hs.sort((a, b) => b - a); this.pile += ((hs[0] * .6 + hs[1] * .4) / wallH - this.pile) * .1; this.pileMax = Math.max(this.pileMax, this.pile);
    this.incT = (this.incT || 0) + dt; if (this.incT > 5) { this.inc += ((this.incA || 0) / this.incT - this.inc) * .35; this.incA = 0; this.incT = 0; }
  }
}
for (const M of [Fire, Support, Rats, Elite, Boss, MyGun, Tech, Cmd, Camp, Squad]) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(M))) { if (k in Sim.prototype) throw Error('重名：' + k); Object.defineProperty(Sim.prototype, k, d); }
