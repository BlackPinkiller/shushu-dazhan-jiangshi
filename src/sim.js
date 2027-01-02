// 鼠鼠大战僵尸：尸群的模拟和一夜的规则。不碰画面，node 里也能跑（tools/bot.mjs 用它调难度）。
// 分几份：这里是尸群、昼夜、天上飞的、物理；fire.js 是枪炮怎么打；elite.js 是高级丧尸；support.js 是支援；rats.js 是鼠鼠；tech.js 是研发、买枪、存档。
import { KDK, KD } from './foe2.js'; import { body, hot, F32, U8, I32, AT } from './phys.js'; import { MORE, extOf } from './menwasm.js'; import { pace, nightAt, LANES, SHX, SHY, DT, MAX, NX, NY, NC, COLW, NCOL, GRAV, GU, WD, TYPES, rand, rr, clamp, wallHOf } from './base.js';
import { GUN, SLOTS } from './arms.js';
import { SKILLS, SUP, Support } from './support.js';
import { Rats } from './rats.js'; import { Stock } from './stock.js'; import { Shop } from './shop.js'; import { Lab } from './lab.js'; import { Site } from './site.js'; import { Scout } from './scout.js'; import { Patrol } from './patrol.js'; import { Stray } from './stray.js'; import { Trade } from './trade.js'; import { Rail } from './rail.js'; import { Pour, ON as POUR } from './pour.js'; import { Tide, TON, tideAt, tideK } from './tide.js'; import { Dam, DON } from './dam.js'; import { Acts } from './acts.js'; import { Goal } from './goal.js'; import { Bell } from './bell.js'; import { Save } from './save.js';
import { Elite, elitePlan, FN, tough } from './elite.js';
import { Meals } from './meals.js';
import { Fire } from './fire.js';
import { Deeds } from './deeds.js';
import { safe } from './guard.js';
import { Boss, bossAt } from './boss.js'; import { BossAct, BKEY } from './bossact.js'; import { Mobs, backPlan, FAR } from './mobs.js'; import { Hold, CLB } from './hold.js'; import { Foot } from './foot.js';
import { MyGun } from './mygun.js';
import { Intro } from './intro.js'; import { Foes, TYK } from './foe.js'; import { Weather } from './weather.js'; import { partNight, hourOf, subOf, SUB, nightLen, here } from './stage.js'; import { MAPID, of } from './realm.js';
export { SUB } from './stage.js'; export * from './base.js'; export { FIELD, WIREW } from './fire.js'; export { LINES, LINE, GUN, SLOTS } from './arms.js'; export { SKILLS, SUP, SK_MAX } from './support.js'; export { EL } from './elite.js'; export { BOSS, bossAt, bossName } from './boss.js';
const DAZE = 2.4; export const GRAV_R = 520;

// ---------- 数值 ----------
// 难度：HH 是第几小时，H 是那时候一夜尸潮多少只（tools/tune.mjs 拿“那时候该有的家当”打出来的，尸墙堆多高照设计稿的曲线），中间按对数插。ba 疾行者、巨汉砸一下墙掉多少，墙越高越不怕（按级数平方算，五级以后拳头基本砸不动，后头的难处是重甲那些）；run 尸潮跑多快、dur 多少秒涌完、tough 从走到哪一步起难死多少、往前挤得多使劲、sm 前些夜尸潮之前那几拨 [至少多少只, 走得快多少, 远处那段再快多少, 头一拨天黑前几秒上路, 一拨跟一拨少隔几秒]
// 别的据点各有一份 HH、H、E、EN，写在 TUM
const TUM = {
  mill: { HH: [31, 31.57, 32.49, 33.88, 35.6, 37.33, 39.74, 42.5, 45.49, 48.25, 50.78, 54, 71.25], H: [360, 540, 870, 1420, 2250, 3300, 5700, 11000, 18500, 26000, 33500, 43000, 50000], E: [.26, .26, .26, .3, .35, .41, .63, 1, 1.63, 2.6, 3.4, 4.3, 5], EN: [.48, .48, .48, .53, .57, .62, .78, 1, 1.38, 1.88, 2.3, 2.7, 2.9] },
  port: { HH: [54, 54.58, 55.49, 56.88, 58.6, 60.33, 62.74, 65.5, 68.49, 71.25, 73.78, 77, 94.25], H: [1050, 1800, 2950, 5200, 9300, 13000, 15500, 24000, 34000, 41000, 50000, 61000, 70000], E: [.3, .3, .3, .3, .35, .51, .63, 1.37, 3.1, 3.9, 5, 5.9, 6.6], EN: [.53, .53, .53, .53, .57, .7, .78, 1.23, 2.1, 2.5, 2.9, 3.3, 3.5] },
  dam: { HH: [77, 77.58, 78.49, 79.88, 81.6, 83.33, 85.74, 88.5, 91.49, 94.25, 96.78, 100, 117.25], H: [1200, 2050, 2850, 4700, 9700, 15000, 22000, 33000, 44000, 54000, 66000, 82000, 92000], E: [.21, .21, .21, .3, .46, .81, 1.5, 2.3, 3.7, 5.3, 5.9, 6.6, 7.2], EN: [.43, .43, .43, .53, .66, .89, 1.31, 1.74, 2.4, 3, 3.3, 3.5, 3.7] },
};
export const TU = Object.assign({ HH: [0, .1, .25, .5, .75, 1.2, 2, 3, 4.5, 6, 8, 10.5, 13.5, 17, 20.5, 24, 27.5, 31, 48], H: [8, 14, 26, 90, 290, 430, 520, 640, 800, 1200, 1540, 1540, 2400, 2800, 3800, 5300, 10500, 15000, 20000], Hk: 1, E: [1, 1, 1, 1, 1, 1.12, 1.37, 1.5, 1.5, 1.63, 1.89, 1.37, 1.76, 1.12, 1.12, 1.12, 2.2, 2.4, 2.9], EN: [1, 1, 1, 1, 1, 1.08, 1.23, 1.31, 1.31, 1.38, 1.53, 1.23, 1.46, 1.08, 1.08, 1.08, 1.67, 1.81, 2], Ek: 1, En: 1, run: 1.9, rung: .3, far: 1.2, late: .9, nearN: 2500, ba: [.0032, .015, .15], hold: 8, holdX: 520, sm: [6, .5, 1, 4.5, 2], fewK: .7, lagK: .45, deadK: .35, dur: 9, br: [.005, .06], rn: [.06, .7], tough: [8, .1, .15] }, TUM[MAPID] || {}, globalThis.TUNE || {});
// 空着、还没架过武器的位置在哪一排
const ROWX = { front: -40, mid: -158, back: -250, tower: -50 };
export const WALLMAX = 12;
export const FSLOTS = [{ x: 250, w: 2 }, { x: 430, w: 3 }, { x: 640, w: 5 }, { x: 900, w: 7 }, { x: 1180, w: 9 }];

export const FIRST = FN;      // 各是第几夜头一回来（elite.js 照 stage.js 排的）
// 高级丧尸的血量（E）、只数（EN）再乘这么多，也按钟点排：难度主要在它们身上（她说普通的是氛围组）
const byH = (h, B) => { const A = TU.HH; let i = 0; while (i < A.length - 2 && h >= A[i + 1]) i++; const u = clamp((h - A[i]) / (A[i + 1] - A[i])); return B[i] + (B[i + 1] - B[i]) * u; };
export const eliteOf = h => byH(h, TU.E) * TU.Ek, eliteN = h => byH(h, TU.EN) * TU.En;
export const hordeOf = h => { const A = TU.HH, B = TU.H; let i = 0; while (i < A.length - 2 && h >= A[i + 1]) i++; const u = (h - A[i]) / (A[i + 1] - A[i]); return B[i] * Math.pow(B[i + 1] / B[i], u); };
// 打一夜大约挣多少零件
export { partNight };
// 前些夜尸潮之前那几拨要多来点、走快点、一拨挤紧点，头一拨傍晚就从路尽头上路，不然还没进画面就让枪打光了（12-26 她说的）。1 是第 1 夜，往后越来越淡，到第 21 夜就没了
// 同屏最多多少只：前 30 夜跟原来一样，往后每夜多 550 只，50 夜 1.9 万、90 夜放到头 4.1 万（12-26 她要“同屏显示巨量的丧尸”）。这是这一夜该有的（capN）；电脑跟不上就按它流畅的数来（capD，pace.js 看着帧数定），多的排队等着
const CAP0 = 8200; export const capOf = N => Math.round(Math.min(MAX, CAP0 + 550 * Math.max(0, (pace(N) - 4.6) * 180)));
const young = p => clamp(1 - (p - 1) / 3);
// 机枪修好前，先让越来越多的普通丧尸抵近。之后逐夜并回原曲线，不根据玩家是否拿到武器调难度。
const openingWave = of({ bay: [0,0,0,5,16,30,36,34,28,24,20,12,5,2], mill: [] });
// 血月（weather.js）：1 是一年一回的，2 是通关以后的。尸潮、高级丧尸各乘多少；越往后本来就越多，还有两个小头目压着，乘得就少（跑 tools/moon.mjs 量：平常家当、塔顶不动手，大约一半守得住）
const moonK = (m, h) => { const u = clamp((h - 8) / 4); return !m ? [1, 1] : m > 1 ? [1.6, 1.4] : [1.45 - .27 * u, 1.35 - .3 * u]; };
export const nightPlan = (N, moon = 0) => {
  const h = hourOf(N), n = pace(N), fr = .35 + .65 * clamp(here(h) / 16), MK = moonK(moon, h), T0 = (50 + Math.min(n, 10) * 5) * Math.min(1, .52 + .12 * N), T = T0 + 8, tH = T0 * .45, H = Math.max(6, Math.round((TU.Hk * hordeOf(h) + (openingWave[N] || 0)) * (TON && !tideK(tideAt(N)) ? 1.14 : 1) * (moon ? MK[0] : N % 4 === 2 ? .9 : N % 4 === 0 ? 1.07 : 1))), sm = [], on = k => N >= FN[k];
  const fl = Math.max(0, n - pace(FN.crow)), vu = on('vult') ? 1 + ((n - pace(FN.vult)) * 1.2 | 0) : 0, cr = k => Math.min(18, Math.round(k * (1.6 + 1.7 * fl))), birds = !on('crow') ? [] : [{ t: tH * .3, c: cr(1), v: 0 }, { t: tH + 1, c: cr(1.4), v: vu }, { t: tH + (T - tH) * .5, c: cr(1), v: vu }]; if (on('float')) { const g = Math.min(9, 2 + ((n - pace(FN.float)) * 2 | 0)); birds[0].g = Math.ceil(g / 2); birds[1].g = g; }
  for (let t = 1.5, i = 0; t < tH - 7; t += 7.5 - TU.sm[4] * young(n) + rr(-1, 1), i++) sm.push({ t, n: Math.round(Math.max(Math.min(TU.sm[0] * n / 2, H * .12), H * .05) * (.7 + .3 * young(n) + (.4 - .05 * young(n)) * i)) });
  const E = elitePlan(N, tH, T, MK[1]); E.list.push(...backPlan(N, tH, T, moon)); E.list.sort((a, b) => a.t - b.t);
  // 原本黄昏的先头部队随入夜到达，后续各波仍按原时刻出场。
  const lead = N > 1 && sm.length && young(n) ? TU.sm[3] : 0;
  if (lead) {
    for (const wave of [sm, birds, E.list]) for (const q of wave) q.t += lead;
    sm[0].t = 0;
  }
  return { n: N, moon, T: T + lead, late: TU.late2 ?? 150, tH: tH + lead, H, birds, el: E.list, elT: E.types, small: sm, small0: sm.map(q => q.t), all: H + sm.reduce((a, q) => a + q.n, 0), dur: TU.dur + Math.min(n, 12) * .8,
    run: on('run') ? Math.min(.05 + TU.rn[0] * n, TU.rn[1]) * fr : 0, brute: on('brute') ? Math.min(.004 + TU.br[0] * n, TU.br[1]) * fr : 0, gas: on('gas') ? Math.min(.012 + .0018 * n, .03) : 0, helm: on('helm') ? Math.min(.06 + .035 * (n - pace(FN.helm)), .22) : 0, dog: on('dog') ? Math.min(.05 + .02 * (n - pace(FN.dog)), .14) : 0, split: on('split') ? .012 : 0, fireman: on('fireman') ? .02 : 0,
    ice: on('ice') ? .05 + .15 * clamp(here(h) / 40, 0, 1) : 0,
    wet: on('wet') ? .05 + .15 * clamp(here(h) / 40, 0, 1) : 0,
    slag: on('slag') ? .04 + .12 * clamp(here(h) / 40, 0, 1) : 0 };
};

// 尸堆这儿往哪边斜，斜多少
export const topSlope = (S, l, x) => clamp((S.topAt(l, x + 24) - S.topAt(l, x - 24)) / 48, -1.6, .8);
const WHY = { gren: 2, aa: 2, ig: 2, mortar: 2, barrage: 2, mine: 2, gas: 2, air: 2, log: 3, fire: 4, sun: 5, glare: 6 };
export class Sim {
  constructor() {
    const B = this.B = body(hot(), MORE); this.X = extOf(B);
    F32.forEach((k, i) => { this[k] = new Float32Array(B.buf, B.a + i * MAX * 4, MAX); }); U8.forEach((k, i) => { this[k] = new Uint8Array(B.buf, B.u + i * MAX, MAX); }); I32.forEach((k, i) => { this[k] = new Int32Array(B.buf, B.c + i * MAX * 4, MAX); });        // 碰撞要用的开在同一块内存上
    this.cs = new Int32Array(B.buf, B.c + (AT.cs - 1) * 4, NC * LANES + 2); this.top = new Float32Array(B.buf, B.a + AT.top * 4, LANES * NCOL); this.hotL = new Int32Array(B.buf, B.c + AT.hot * 4, AT.hots - AT.hot); this.hotC = new Int32Array(B.buf, B.c + AT.hots * 4, 1); this.par = new Float32Array(B.buf, B.a + AT.par * 4, 24); this.odd = new Int32Array(B.buf, B.c + AT.odd * 4, MAX); this.out = new Int32Array(B.buf, B.c + AT.out * 4, 4); this.rank = new Int32Array(B.buf, B.c + AT.rank * 4, MAX); this.bk = new Int32Array(B.buf, B.c + AT.bk * 4, 128); this.tick = 0;        // cs[格+1] 是这一格的开头；top 每条、每一列尸堆有多高
    this.cols = Object.values(this).filter(a => ArrayBuffer.isView(a) && a.length === MAX && a !== this.px && a !== this.py && ![this.cell, this.ord, this.odd, this.rank].includes(a));
    this.twin = this.pend = null; this.freed = []; this.n = 0; this.uid = 0; this.t = 0; this.ev = []; this.gridN = 0;
    this.cap = CAP0; this.capM = this.capD = MAX; this.capFix = this.lag = this.tight = 0; this.shells = []; this.logs = []; this.birds = []; this.tops = []; this.queue = []; this.pools = []; this.gasQ = []; this.el = []; this.acid = []; this.hurl = []; this.subs = []; this.lures = []; this.planes = []; this.marks = []; this.doz = []; this.craters = []; this.rally = this.rapid = this.hoseT = 0; this.spawnX = 1430; this.viewR = 1290;
    this.lights = [0, 1].map(k => ({ k, x: 300 + k * 700, y: 60, tx: 300 + k * 700, ty: 60, gx: 300 + k * 700, gy: 60, vx: 0, vy: 0, tt: 0, id: -1, r: 95, hot: 0 })); this.myInit(); this.light = this.lights[0]; this.lumT = 0; this.markT = 0; this.markX = 0;
    this.night = 1; this.best = 0; this.phase = 'day'; this.pt = 0; this.kills = 0; this.gunK = {}; this.wp = '';        /* gunK：每样武器一共打死几只（武器图鉴）；wp：眼下是哪样在打 */ this.wall = 0; this.adv = 1; this.lose2 = 0; this.playT = 0; this.kd = this.X.kd; this.bt = this.X.bt; this.jg = new Float32Array(MAX); this.jt = new Float32Array(MAX); this.own = [this.kd, this.bt, this.jg, this.jt]; this.cols.push(...this.own);        /* own 不归碰撞管，重排的时候自己挪 */
    this.sup = {}; this.deck = []; this.boss = null; this.bossN = 0; this.bossQ = []; this.bossK = 0; this.mobs = []; this.eN = 0; this.cd = {};
    this.slots = SLOTS.map((q, i) => ({ y: 0, ...q, i, x: ROWX[q.row], z0: q.z, g: null, G: null, type: null, am: 0, kills: 0, r: null, lds: [null, null], ldr: null, K: null, hot: 0 })); for (const s of this.slots) this.idle(s);
    this.fslots = FSLOTS.map((s, i) => ({ ...s, i, type: null, lv: 0, cd: 0, armed: 1, on: 0 }));
    this.over = 0; this.pile = 0; this.pileMax = 0; this.surge = 0; this.surgeT = 3; this.sunX = 9999; this.losses = 0; this.alive = 0; this.inc = 0; this.incR = 0;
    this.bellInit(); this.setNight(); this.stockInit(); this.initDefense(); this.initOutposts(); this.shopInit(); this.labInit(); this.siteInit(); this.scoutInit(); this.mkInit(); this.railInit(); this.pourInit(); this.tideInit(); this.damInit(); this.wallH = wallHOf(0); this.plan = nightPlan(1); this.vol = this.rain = this.trT = 0; this.autoSh = 1; this.myAuto = 1; this.foe = {}; this.foeNew = 0; this.autoSk = 1; this.autoP = 1; this.wxInit(); this.ratStart(); this.tune(); this.dayLen = this.dayOf(); this.overMax = 3;
    for (const k in this) if (Object.hasOwn(this, k) && typeof Sim.prototype[k] === 'function') throw new Error('数据盖住了同名的函数：' + k);
  }
  emit(t, o) { if (this.ev.length < 900) this.ev.push(Object.assign({ t }, o)); }
  get lv() { return this.lvN; }
  // 换了夜：第几小时、哪一小段、走到哪一步，都在这儿算一次
  setNight() { this.hourN = hourOf(this.night); this.lvN = pace(this.night); this.siN = SUB.indexOf(subOf(this.night)); this.partK = 0; }
  get sub() { return SUB[this.siN]; }
  dayOf() { return Math.max(24, nightLen(this.hourN) - nightPlan(this.night).T - 7) + (this.night === 2 && MAPID === 'bay' ? 20 : 0); }        // 头一个白天长一点，头一回进营地
  // 打得比计划慢就追一把：同一夜丢了两次，研究、练级快四分之一
  // 敲守夜钟：提前入夜
  ring() { if (this.truckT > 0 || this.phase !== 'day' || this.pt > this.dayLen - 6) return false; this.pt = this.dayLen - 5; this.emit('ring', {}); return true; }

  // ---------- 丧尸 ----------
  get toughN() { return 1 + TU.tough[1] * Math.max(0, this.lv - TU.tough[0]); }
  add(type, x, lane) {
    if (this.n >= MAX) return -1; const i = this.n++, T = TYPES[type];
    this.wf[i] = 1; this.x[i] = x; this.r0[i] = this.r[i] = T.r * (type === 0 ? rr(.94, 1.1) : 1); this.y[i] = this.r[i]; this.vx[i] = -T.sp; this.vy[i] = 0;
    this.hp[i] = this.mhp[i] = T.hp * rr(.8, 1.2) * this.toughN; { const k = TYK[type]; if (!this.foe[k]) this.foeSee(k); } this.lane[i] = lane; this.zo[i] = rr(-.42, .42) / LANES; this.z[i] = (lane + .5) / LANES + this.zo[i];
    this.jg[i] = 0; this.ct[i] = this.life[i] = this.fl[i] = this.tum[i] = this.burn[i] = this.bd[i] = this.hit[i] = this.rot[i] = 0; this.ph[i] = rand(); this.drv[i] = rr(.72, 1.22); this.sp[i] = T.sp * rr(.8, 1.25); this.im[i] = 1 / T.m; this.ax[i] = this.x[i]; this.ay[i] = this.y[i]; this.avx[i] = this.avy[i] = this.hs[i] = this.ant[i] = this.lu[i] = 0; this.an[i] = 255; this.tp[i] = 0;
    this.slT[i] = this.slK[i] = this.et[i] = this.mad[i] = this.es[i] = this.dn[i] = 0; this.eye[i] = 0; this.dz[i] = this.by[i] = this.why[i] = this.rg[i] = this.mi[i] = this.fr[i] = this.dro[i] = 0; this.type[i] = type; this.st[i] = 0; this.kd[i] = 0; this.bt[i] = 0; this.vr[i] = (rand() * 8) | 0; this.con[i] = 0; this.slow[i] = 1; this.id[i] = ++this.uid; return i;
  }
  del(i) { if (this.rg[i]) this.freed.push(this.rg[i] - 1); const j = --this.n; if (i !== j) { for (const a of this.cols) a[i] = a[j]; this.px[i] = this.px[j]; this.py[i] = this.py[j]; this.cell[i] = this.cell[j]; } }        // px、py 不在 cols 里，也得跟着挪：漏了的话补位的那只会瞬移到这具尸体那儿
  sx(i) { return this.x[i] + this.z[i] * SHX; } sy(i) { return this.y[i] + this.z[i] * SHY + (this.type[i] > 9 ? (this.es[i] >= 4 ? 14 : (.43 + .27 * Math.sin(this.t * 3.1 + i)) * this.tall(i) / this.gk()) * this.gk() : 0); }
  lit(i) { return this.beam(this.sx(i), this.sy(i)); }
  beam(x, y) { for (const L of this.lights) if (this.inL(L, x, y)) return true; return false; }
  inL(L, x, y) { if ((L.off || this.dark > 0) && L.hot <= 0) return false; const dx = x - L.x, dy = (y - L.y) * 1.25, r = L.r * (L.hot > 0 ? 1.75 : 1); return dx * dx + dy * dy < r * r; }
  topAt(l, x) { const c = ((x + 620) / COLW) | 0; return c < 0 || c >= NCOL ? 0 : this.top[l * NCOL + c]; }
  kill(i, c, burnt) {
    if (this.boss && !this.st[i] && (burnt || (this.burn[i]>0 && c==='smg' && GUN[this.wp]?.cl==='shot'))) {
      this.kindleBoss(i,!burnt);
    }
    if (this.st[i]) return; const ty = this.type[i], T = TYPES[ty], sun = c === 'sun'; if (this.byMe && this.meK?.lead && (ty > 3 || KD[this.kd[i]]?.el)) { if (!(this.accT > 0)) this.emit('lead', {}); this.accT = 10; }
    const lit = burnt ? this.burnOwners?.get(this.id[i]) : null, shooter = burnt ? lit?.r : this.byMe ? this.me : this.shooter;
    if (!sun && shooter) this.markKill(shooter, this.boss?.id === this.id[i] ? this.boss : null);
    this.st[i] = 1; this.ct[i] = 0; this.why[i] = WHY[c] || 1; this.life[i] = this.mi[i] === 255 ? .01 : sun ? rr(.5, 1.3) : this.burn[i] > 0 ? rr(2, 3.4) : rr(6, 10); if (ty === 2) this.life[i] *= 1.2; if (this.tight > 0 && ty < 9) this.life[i] *= TU.deadK;        /* 路口排着队：躺着的早点收，同屏的名额留给还在走的 */ if (ty === 9 && !sun) { this.st[i] = 0; this.burstBall(i, 0); } if (ty > 9) { this.mobDown(i); this.life[i] = 1.8; this.im[i] = 1 / 400; this.emit(sun ? 'gflee' : 'gdie', { x: this.x[i], y: this.y[i], z: this.z[i], ty }); if (sun) { this.life[i] = 1.8; if (this.boss && this.id[i] === this.boss.id) this.bossGone('sun'); } else if (this.boss && this.id[i] === this.boss.id) this.bossDown(this.x[i], this.y[i], this.z[i]); if (ty === 13 && !sun) for (let q = 0; q < 46 * this.scOf(i) ** 3 && this.n < this.cap - 300; q++) { const a = rr(0, 6.28), d = Math.sqrt(rand()) * 60, j = this.add(0, this.x[i] + Math.cos(a) * d, clamp((this.z[i] * LANES + rr(-2.6, 2.6)) | 0, 0, LANES - 1)); if (j < 0) break; this.y[j] = this.ay[j] = 60 + Math.sin(a) * d * .8; this.vx[j] = rr(-260, 160); this.vy[j] = rr(0, 220); this.fl[j] = .3; this.tum[j] = GU + rr(.2, 1); } } this.im[i] *= 1.6;
    if (!sun) this.foeDie(this.kd[i] ? KDK[this.kd[i]] : ty > 9 && this.vr[i] > 99 ? BKEY[this.vr[i] - 100] : TYK[ty]); const p = T.pay ** .7 * this.partK * (sun ? .4 : 1); this.add1('part', p); this.earned = (this.earned || 0) + p; this.kills++; const f = burnt && this.by[i] ? this.slots[this.by[i] - 1] : null; if (f && f.G && (!lit || f.r === lit.r)) { f.kills++; if (f.K.fx?.refuel && f.ft > 0) f.ft = Math.max(0, f.ft - .12); c = 'fire'; } if (!sun) { const w = burnt ? lit?.g || f?.g : this.wp; if (w) this.gunK[w] = (this.gunK[w] || 0) + 1; } if (this.kd[i] && !sun) this.kdDie(i, this.kd[i], c);
    this.emit('die', { x: this.x[i], y: this.y[i], z: this.z[i], c, ty }); if (ty === 3 && !sun) { this.life[i] = .01; this.shed(i, 0, 1, 210); if (this.gasQ.length < 60) this.gasQ.push([this.x[i], this.y[i], this.z[i]]); }       // 胀气的一死就炸，下一步再炸，免得一串套一串
  }
  // ---------- 一步 ----------
  step(last) {
    if (this.pend) this.reap(); if (POUR) this.slagFloor(); const dt = DT; this.t += dt; this.wxStep(dt); this.wallH += (wallHOf(this.wall) - this.wallH) * .06;
    if (this.phase === 'night') safe('守墙经历', () => this.watchWall());
    this.phaseStep(dt); this.spawnStep(dt); this.lightStep(dt); this.eliteStep(dt); this.bossStep(dt); this.weaponStep(dt); this.myStep(dt); this.supStep(dt); this.actStep(dt); this.foeStep(dt); this.birdStep(dt); this.truckStep(dt); if (POUR) this.pourStep(dt); if (TON) this.tideStep(dt); if (DON) this.damStep(dt);
    // 施工和拆车都按模拟帧推进。离线由 ecoStep 一次补齐，在线不能重复结算。
    if (this.ups.length) this.upStep(dt * this.workK);
    if (this.tick % 15 === 0) this.salvoStep(); if (this.tick % 30 === 0) { this.ecoStep(dt * 30, false); this.sqRun(); if (this.phase === 'day') this.enTo(0, Math.min(1, this.pt / this.dayLen)); else if (this.phase === 'night') this.enTo(1, Math.min(1, this.pt / this.plan.T)); } this.fieldStep(dt); if (this.gasQ.length) for (const q of this.gasQ.splice(0, 6)) this.bang(...q, .03, 0, 'gas'); this.physics(dt, last);
  }
  smallWave(w) { this.queue.push({ n: w.n, rate: w.n / (3.2 - 1.4 * young(this.lv)), small: 1 }); }
  phaseStep(dt) {
    this.pt += dt; this.musStep(dt); if (this.intro) this.introStep(dt); const P = this.plan; for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] = Math.max(0, this.cd[k] - dt); if (this.lumT > 0) this.lumT -= dt;
    if (this.phase === 'day') { if (this.pt >= this.dayLen) this.startNight(); }
    else if (this.phase === 'night') {
      const at = this.pt - this.lag * TU.lagK;        // 尸潮因为电脑跟不上排着队的时候，后面几拨也跟着往后推，不会挤到一块儿
      while (P.small.length && P.small[0].t <= at) this.smallWave(P.small.shift());
      if (this.warnK && P.birds.length && !P.birds[0].w && P.birds[0].t - at < 8) { P.birds[0].w = 1; this.warnT = 16; this.emit('warn', { n: Math.max(1, Math.round(P.birds[0].t - at)) }); for (const s of this.slots) if (s.r && s.row === 'mid' && !s.main && s.G.mag > 1 && s.mag < s.G.mag) { s.rl = 0; s.mag = s.G.mag; } }        // 警戒：提前把防空炮装满，飞来的一露头就打
      while (P.birds.length && P.birds[0].t <= at) this.flock(P.birds.shift());
      while (P.el.length && P.el[0].t <= at) { const q = P.el.shift(); if (q.pk) this.packGo(q.pk); else if (q.tr) this.mobGo(q); else { const i = this.spawnElite(q.ty); if (i >= 0 && q.kd) { this.kdSet(i, q.kd); if (KD[q.kd].el && q.ty < 4) { this.hp[i] = this.mhp[i] = this.mhp[i] / tough(this.lv) * Math.max(1, tough(this.lv) * .5); } } } }
      if (!this.bell && this.pt > P.tH - 6) { this.bell = true; this.emit('bell', {}); }
      if (!this.horde && this.pt >= P.tH) { this.horde = true; this.ratHorde(); this.queue.push({ n: P.H, rate: P.H / P.dur }); this.emit('horde', {}); }
      // 尸潮清完就天亮（12-26 她说 50 夜往后每晚都清不完，“改成打完丧尸才天亮”）。清得慢的接着打，过了 P.T 再给 P.late 秒，还剩的才归太阳；到点以后只剩零星几只、半天没动静的也不等了
      if (this.horde && !this.queue.length && !this.deep.length && !this.deepQ && !P.el.length && !P.birds.length && this.alive < 6 && !this.boss?.hp && !this.mobs.some(b => b.tr === 1)) { if ((this.clr += dt) > (this.alive ? 12 : 1.6)) this.pt = P.T + P.late + this.lag; } else this.clr = 0;
      if (this.pt >= P.T + P.late + this.lag) {
        // 提前清场会跳过倒计时，用实际战斗时间记下最近几次守住时的超时量。
        if (this.nightAt != null && !this.intro) {
          const extra = Math.max(0, this.t - this.nightAt - P.T - this.lag);
          this.guardDelay = ((this.guardDelay ?? extra) + extra) / 2;
        }
        this.phase = 'dawn'; this.pt = 0; this.queue.length = 0; for (const b of this.birds) if (b.st < 8) b.st = 5; if (this.boss && this.boss.bird) this.bossGone('sun'); this.sunX = this.spawnX + 120; this.sunV = (this.spawnX + 200) / 3.6; this.emit('dawn', {}); }
      else this.holdStep(dt);
    } else if (this.phase === 'dawn') { if (this.pt > 1.1) this.sunX -= this.sunV * dt; if (this.pt > 6.5) this.toDay(true); }
    else if (this.phase === 'lost') { if (this.pt > 6.5) this.toDay(false); }
  }
  // 后勤：半秒算一次。画面外的、离线的也走这儿，dt 可以很大
  // 在线拆车跟随每帧行走。离线和快进直接按传入的整段时间结算。
  ecoStep(dt, advanceTimed = true) { this.playT += dt; const wk = dt * this.workK; this.add1('wood', this.woodSpd * wk); this.postOut(dt); this.labStep(wk); this.shopStep(wk); if (POUR) this.slagDig(dt); else if (TON) this.wreckStep(dt); else if (DON) this.gateStep(dt); if (advanceTimed) this.upStep(wk); this.comeStep(dt); this.folkStep(dt); this.farmStep(dt); this.ratXP(dt / 3600); if (advanceTimed) this.truckStep(dt); if ((this.ecoT = (this.ecoT || 0) - dt) <= 0) { this.ecoT = 4; this.shopAuto(); this.goalStep(); if (this.auto.act2 && this.phase === 'day') this.autoPlay?.(); } }
  // 今晚还剩多少只：场上的加上还没来的
  get foesLeft() { let n = this.alive; for (const q of this.queue) n += Math.max(0, q.n); return this.phase === 'night' && !this.horde ? n + this.plan.H : n; }
  // 排队的有几成是因为电脑跟不上才没出来的：本来这会儿都该在路上
  get outK() { if (this.cap >= this.capN) return 0; let q = 0; for (const Q of this.queue) q += Math.max(0, Q.n); q = Math.min(q, this.capN - this.n); return q > 0 ? q / (q + this.alive) : 0; }
  get capN() { return this.capFix || capOf(this.night); }
  setCap(d = this.capD) { this.capD = d; this.cap = this.capFix || Math.min(this.capN, this.capM, d); }
  replan() { this.plan = nightPlan(this.night, this.moonOn(this.night)); }
  startNight() { this.nightAt = this.t; this.enDusk(); this.eat(); this.pt = 0; this.phase = 'night'; this.lag = this.tight = 0; this.setCap(); this.replan(); this.partK = partNight(this.hourN) * (this.adv ? 1 : .8) / this.plan.all; this.dusk = 0; this.bell = this.horde = false; this.clr = this.over = this.dent = 0; this.holdNight(); this.pileMax = 0; this.sunX = 9999; this.nk = this.kills;
    for (const k in this.cd) if (this.cd[k] === Infinity) this.cd[k] = 0;
    this.called={}; this.linkUntil=0; this.nextDispatch=0; this.freeSup=0;
    this.burnOwners = new Map();
    this.watchBook = { solo:{}, kills:{} };
    this.ratNight(); this.bossNight(); this.wxNight(); this.dispatchRail(); this.coreNight(); this.emit('night', { n: this.night });
    if (this.plan.small[0]?.t === 0) this.smallWave(this.plan.small.shift());
  }
  // 清理战场和结算胜负分开，离线中断的夜战不算赢也不算输。
  clearBattle(keepBodies) {
    this.burnOwners = null;
    this.watchBook = null;
    this.musEnd(); this.phase = 'day'; this.pt = 0; this.over = this.dusk = this.dent = this.gone = 0; this.brZ = -1; this.sunX = 9999;
    for (let i = this.n - 1; i >= 0; i--) if (!keepBodies || !this.st[i]) this.del(i);
    this.rounds = []; this.gridN = 0; this.lumT = 0; this.queue.length = this.gasQ.length = this.pools.length = this.shells.length = this.birds.length = this.acid.length = this.hurl.length = this.subs.length = this.lures.length = this.planes.length = this.marks.length = this.doz.length = this.craters.length = this.mobs.length = 0; this.tmp = null; this.warnT = this.dlH = this.accT = 0; this.rally = this.rapid = this.hoseT = 0;
  }
  prepareDay() {
    for (const s of this.slots) { if (s.main) this.mainBack(s); this.idle(s); }
    this.replan(); this.dayLen = this.dayOf();
  }
  leaveBattle() {
    // 已经播报的结果按原规则结算一次。尚未打完的只撤场，保留未击败的 Boss 和本夜进度。
    this.pend = null;
    if (this.phase === 'dawn' || this.phase === 'lost') this.toDay(this.phase === 'dawn', false);
    else { this.clearBattle(false); this.prepareDay(); }
    this.cs.fill(0); this.top.fill(0); this.hotC[0] = 0;
    this.boss = null; this.bossUp = this.horde = this.bell = false;
    this.logs.length = this.tops.length = this.el.length = this.boltQ.length = 0;
    if (this.rocks) this.rocks.length = 0;
    this.alive = this.pile = this.pileMax = this.nigh = this.dark = this.clr = 0;
    this.enF = this.enN = this.musC = this.partK = this.hold = 0;
    this.my.on = this.my.fire = 0;
    this.holdNight();
  }
  // 天亮。推进就往下一夜走，驻守就再守一夜一样的；丢了城退回上一夜，自动改成驻守。Boss 没打死也退回上一夜，过一夜它再来
  toDay(won, keepBodies = won) {
    this.openingDawn = !!this.watchBook?.opening;
    safe('守夜经历', () => this.closeWatch(won));
    this.dawnNight = this.night;
    this.clearBattle(keepBodies); this.won = won; if (!this.openingDawn && this.moonOn(this.night)) this.moonEnd(won && !this.bossQ.length);
    this.cycH = (this.playT - (this.cyc0 || 0)) / 3600; this.cyc0 = this.playT; if (won) { this.best = Math.max(this.best, this.night); if (this.night > (this.lostAt || 0) - 1) this.lose2 = 0; if (this.bossQ.length) this.night = Math.max(1, this.night - 1); else if (this.adv) this.night++; } else { this.lose2 = this.lostAt === this.night ? this.lose2 + 1 : 1; this.lostAt = this.night; this.night = Math.max(1, this.night - 1); this.adv = 0; for (const s of this.fslots) if (s.type === 'mine') s.armed = 1; }
    if (this.bossQ.length) { this.bossQ.length = 0; this.bossK = 0; }        // 没打死的 Boss 回去养伤，再走到这一夜它满血再来
    try { this.cycEnd(won); } finally { this.dawnNight = null; this.openingDawn = false; }
    this.prepareDay(); this.emit('day', { won, n: this.night });
  }
  // 过了一昼夜，后勤这边要结的账（离线也用）
  cycEnd(won) { if (won) this.usedDay(); this.usedN = { ammo: 0, shell: 0 }; const was = this.siN; this.setNight(); this.wxDay(); this.scoutDay(); this.ratDay(won); this.siteDay(); if (this.siN > was) { this.subUp = this.siN; this.emit('sub', { i: this.siN }); } }
  // 城墙耐久：重甲、撞墙的、巨尸、Boss 到了墙根往下砸，疾行者、巨汉也砸（elite.js 的 bashStep），砸穿了塌一个缺口（hold.js）；墙越高越结实，天亮修好
  batter(v) { if (this.lastT > 0) return; this.dent = Math.min(1, this.dent + v / (1 + .1 * this.wall) * (this.topFx('林地', 'wallhp') ? .83 : 1)); }
  lose() { if (this.phase === 'lost') return; if (this.intro) { this.over = this.dent = 0; return; } this.bossGone('lost'); this.phase = 'lost'; this.left = this.foesLeft; this.pt = 0; this.losses++; this.queue.length = 0; this.emit('lost', { left: this.left, down: this.downs?.length || 0 }); }
  spawnStep(dt) {
    const P = this.plan; let late = this.cap >= this.capN; if (this.tight > 0) this.tight -= dt;
    for (let q = this.queue.length - 1; q >= 0; q--) {
      const Q = this.queue[q]; Q.a = (Q.a || 0) + Q.rate * dt * (Q.small ? 1 : (.6 + .8 * Math.min(1, (Q.age = (Q.age || 0) + dt) / 4)));
      while (Q.a >= 1 && Q.n > 0) {
        if (this.n > this.cap - 60) { Q.a = 0; if (!late) { late = true; this.lag = Math.min(150, this.lag + dt); this.tight = .6; } break; } Q.a--; Q.n--; const u = rand(); let ty = 0;
        let kd = 0; if (DON && rand() < P.ice) kd = 20; else if (P.wet && rand() < P.wet) kd = 17; else if (P.slag && rand() < P.slag) kd = 14; else if (u < P.brute && !Q.small) { ty = 2; if (rand() < P.fireman * 8) kd = 3; else if (rand() < P.split * 14) kd = 4; } else if (u < P.brute + P.gas) ty = 3; else if (u < P.brute + P.gas + P.run) { ty = 1; if (rand() < P.dog) kd = 2; } else if (rand() < P.helm) kd = 1;
        const ln = TON ? this.tideLane(ty, kd, Q) : (rand() * LANES) | 0; if (ln < 0) continue; const i = this.add(ty, this.spawnX + rr(0, 90), ln); if (i >= 0 && kd) this.kdSet(i, kd); if (i >= 0) this.sp[i] *= Q.small ? 1 + TU.sm[1] * rr(.6, 1.4) * young(this.lv) : Math.min(3, TU.run + TU.rung * Math.max(0, this.lv - 5));
      }
      if (Q.n <= 0) this.queue.splice(q, 1);
    }
  }
  // ---------- 探照灯 ----------
  // 两盏（12-26 她要的：“一个负责里面一个负责外面半段”）：0 塔前角，管墙根到半路；1 塔后角，管半路到路尽头。只有自动和关闭两档，强光照射的时候才由玩家指地方（12-26 她定的）。
  // 自己找：每三分之一秒把自己那半段切成格子数一遍，谁那儿最要紧照谁；看中了就跟着走，别处要紧出一半以上才换，换完至少照一会儿。
  // 人多的时候隔几只抽一只数，够准，也不会每三分之一秒卡一下。
  // 灯是有分量的，拿弹簧带着转，不会一跳一跳（原来每帧随机抽 26 只算平均，人少的时候乱晃，她说“有时候会鬼畜”）
  get midL() { return 60 + this.spawnX * .5; }
  // 镜头不往右挪的时候，画面右边那条线往里一点。路长是一屏的一倍半
  get homeR() { return this.spawnX / 1.5 - 60; }
  lightStep(dt) {
    for (const L of this.lights) { if (L.hot > 0) this.glareStep(dt, L);
      if (!(L.hot > 0) && (L.tt -= dt) <= 0) { L.tt = .33; this.pickL(L); }
      if (this.intro) this.introLit();
      const w = L.id < 0 ? 1.5 : 3.4, cap = L.id < 0 ? 150 : 520, g = Math.min(1, dt * 4.5); L.gx += (L.tx - L.gx) * g; L.gy += (L.ty - L.gy) * g; L.vx += (w * w * (L.gx - L.x) - 2 * w * L.vx) * dt; L.vy += (w * w * (L.gy - L.y) - 2 * w * L.vy) * dt; const v = Math.hypot(L.vx, L.vy); if (v > cap) { L.vx *= cap / v; L.vy *= cap / v; } L.x += L.vx * dt; L.y += L.vy * dt; }
  }
  pickL(L) {
    const a = L.k ? this.midL : 20, b = L.k ? this.spawnX - 30 : this.midL, NX = 9, NY = 5, cw = (b - a) / NX, ch = (this.wallH + SHY) / NY, W = this.gl || (this.gl = new Float32Array(NX * NY)); W.fill(0); let any = 0; const q0 = Math.max(1, (this.n / 3000) | 0), i0 = (rand() * q0) | 0; L.hold = (L.hold || 0) - .33;
    // 枪械的命中点会沿身体上下变化。近灯只跟随首领躯干，避免扫过头顶又折返。
    if (!L.k && this.boss && !this.boss.bird) {
      const i = this.el.find(j => !this.st[j] && this.id[j] === this.boss.id);
      if (i !== undefined && this.sx(i) <= b && this.sx(i) >= a) {
        L.id = 1; L.hold = 0; L.tx = this.sx(i);
        L.ty = this.y[i] + this.z[i] * SHY + (this.es[i] >= 4 ? 14 * this.gk() : .43 * this.tall(i));
        return;
      }
    }
    const o = L.k && this.lights[0].id >= 0 ? this.lights[0] : null, O2 = (L.r * 1.7) ** 2;        // 里面那盏已经照着的，外面这盏往后找
    const wt = i => { const u = Math.max(0, this.y[i] - 26) / this.wallH, t = this.type[i]; return (o && (this.sx(i) - o.tx) ** 2 + (this.sy(i) - o.ty) ** 2 < O2 ? .15 : 1) * (1 + 7 * u * u) * (t > 8 ? 14 : t > 3 ? 5 : t === 2 ? 2 : 1) * (L.k ? 1.5 - .8 * (this.sx(i) - a) / (b - a) : 1.7 - 1.4 * (this.sx(i) - a) / (b - a)); };
    for (let i = i0; i < this.n; i += q0) { if (this.st[i]) continue; const X = this.sx(i); if (X < a || X > b) continue; W[clamp(((X - a) / cw) | 0, 0, NX - 1) + NX * clamp((this.sy(i) / ch) | 0, 0, NY - 1)] += wt(i); any = 1; }
    if (!any) { if (L.id >= 0 || (L.go = (L.go || 0) - .33) <= 0) { L.id = -1; L.go = rr(3, 6); L.tx = rr(a + (L.k ? 60 : 160), b - (L.k ? 100 : 60)); L.ty = rr(30, 150); } return; }        // 没人：慢慢巡
    const at = (x, y) => { let s = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (x + u >= 0 && x + u < NX && y + v >= 0 && y + v < NY) s += W[x + u + NX * (y + v)] * (u || v ? .35 : 1); return s; }; let bs = 0, bc = 0; for (let c = 0; c < NX * NY; c++) if (W[c]) { const s = at(c % NX, (c / NX) | 0); if (s > bs) { bs = s; bc = c; } }
    const cx = clamp(((L.tx - a) / cw) | 0, 0, NX - 1), cy = clamp((L.ty / ch) | 0, 0, NY - 1), now = L.id >= 0 && L.tx >= a && L.tx <= b ? at(cx, cy) : 0; let x = L.tx, y = L.ty; if (!now || L.hold <= 0 && bs > now * 1.5) { x = a + (bc % NX + .5) * cw; y = (((bc / NX) | 0) + .5) * ch; L.hold = 1.8; } L.id = 1;
    let sx = 0, sy = 0, sw = 0; const R2 = (L.r * 1.25) ** 2; for (let i = i0; i < this.n; i += q0) { if (this.st[i]) continue; const X = this.sx(i), Y = this.sy(i), d = (X - x) ** 2 + (Y - y) ** 2; if (d > R2 || X < a - 30 || X > b + 30) continue; const w = wt(i) * (1.1 - d / R2); sx += X * w; sy += (Y + 10) * w; sw += w; } L.tx = Math.min(sw ? sx / sw : x, this.spawnX - 40 - L.r * .8); L.ty = sw ? sy / sw : y;        // 别照到画面外头去
  }
  // ---------- 天上飞的 ----------
  flock({ c, v, g = 0 }) { if (this.wk.nofly) return; // 一群从天边过来
    const h = this.wallH + 120, B = (o) => this.birds.push({ x: this.spawnX + rr(0, 200), y: h + rr(0, 130), z: rr(.1, .9), vx: -200, vy: 0, st: 0, t: rr(0, 9), cd: rr(.4, 3.4), a: rr(0, 6.28), dir: -1, hit: 0, ...o });
    for (let k = 0; k < c; k++) B({ v: 0, hp: 60, sp: rr(185, 235), R: rr(70, 150) }); for (let k = 0; k < v; k++) B({ v: 1, hp: 460, sp: rr(66, 80), y: h + rr(30, 90), x: this.spawnX + 60 + k * rr(90, 200), load: (rand() * 8) | 0, dx: rr(-46, -20) }); for (let k = 0; k < g; k++) B({ v: 1, gas: 1, load: -1, hp: 300, sp: rr(38, 52), y: this.wallH + rr(30, 90), x: this.spawnX + 40 + k * rr(60, 130), dx: rr(-60, 10) }); if (g) this.foeSee('float'); if (c) this.foeSee('crow'); if (v) this.foeSee('vult'); this.emit('birds', { c, v });
  }
  birdStep(dt) {
    const cap = this.nfT > 0 ? 0 : Math.min(8, 1 + (this.lv - 3)); let busy = 0; for (const s of this.slots) s.eye = 0; for (const b of this.birds) if (b.st === 2 || b.st === 3) { busy++; b.tgt.eye = 1; }
    for (let k = this.birds.length - 1; k >= 0; k--) {
      const b = this.birds[k]; b.t += dt; if (b.hit > 0) b.hit -= dt * 5; let tx, ty, sp = b.sp, turn = 2.6;
      if (b.st === 8) { b.vy -= 760 * dt; b.vx *= .995; b.x += b.vx * dt; b.y += b.vy * dt; const f = b.x < 0 && b.x > -WD ? this.wallH : 0; if (b.y <= f + 3) { this.birds.splice(k, 1); if (b.crash) { this.shooter = b.crash.who; this.wp = b.crash.wp; this.bang(b.x, f + 8, b.z, .3, 300, 'aa'); this.shooter = null; this.wp = ''; } if (b.gas) this.bang(b.x, f + 8, b.z, f ? .02 : .9, f ? 0 : 520, 'gas'); else this.emit('splat', { x: b.x, y: f, z: b.z, v: b.v }); } continue; }        // 打下来了，往下掉
      for (const L of this.lights) if (L.hot > 0 && !b.v && b.st < 5) { const dx = b.x + b.z * SHX - L.x, dy = b.y + b.z * SHY - L.y; if (dx * dx + dy * dy < L.r * L.r * 3) { b.st = 1; b.cd = rr(4, 7); } }     // 强光晃着的不敢下来
      if (b.king) { if (!this.kingStep(b, dt)) this.birds.splice(k, 1); continue; }
      if (this.nfT > 0 && b.st < 5 && b.x < 240) b.st = 5;        // 禁飞区：到墙跟前就折回去
      if (b.gas && b.st !== 5) { // 飘尸：慢慢飘到鼠鼠头顶，自己胀破
        tx = b.dx - 40; ty = this.wallH + 66 + 9 * Math.sin(b.t * 1.1 + b.a) + Math.max(0, b.x) * .05; turn = .9; if (b.x < b.dx) { this.birds.splice(k, 1); this.emit('pop', { x: b.x, y: b.y, z: b.z }); for (const s of this.slots) if (s.r && Math.hypot(s.x - b.x, (s.z - b.z) * 150) < 74) this.wound(s, rr(12, 22), rr(1.5, 2.6)); continue; }
      } else if (b.v) { // 秃鹫：慢慢飞到墙头上空，撒手，飞走
        if (b.st === 0) { tx = b.dx; ty = this.wallH + 96 + 10 * Math.sin(b.t * 1.3) + Math.max(0, b.x) * .12; if (b.x < b.dx + 5) { this.dropOne(b, 1); b.st = 5; b.sp = 150; } } else { tx = 900; ty = this.wallH + 700; turn = 1.4; if (b.y > this.wallH + 420) { this.birds.splice(k, 1); continue; } }
      } else if (b.st === 5) { tx = b.x + 300; ty = b.y + 260; if (b.y > this.wallH + 420 || b.x > this.spawnX + 80) { this.birds.splice(k, 1); continue; } }
      else if (b.st <= 1) { // 在墙头上空打转，等空子
        const cx = 30, cy = this.wallH + 118; b.a += dt * b.sp / b.R; tx = cx + Math.cos(b.a) * b.R * 1.3; ty = cy + Math.sin(b.a) * b.R * .4; if (b.st === 0) { if (b.x < 260) b.st = 1; else { tx = 30; ty = cy + 60 + 26 * Math.sin(b.t * 1.7 + b.a); } }
        b.cd -= dt; if (b.st === 1 && b.cd <= 0 && busy < cap && this.phase === 'night') { const L = this.slots.filter(s => s.r && s.type && !s.eye && s.pin <= 0); b.cd = .5; if (L.length) { b.tgt = L[(rand() * L.length) | 0]; b.tgt.eye = 1; b.st = 2; busy++; } }
      } else { const s = b.tgt; tx = s.x + 18; ty = this.wallH + s.y + 35; b.z += (s.z - b.z) * .05; sp = 270; turn = 5.4;
        if (b.st === 2 && Math.hypot(b.x - tx, b.y - ty) < 13) { b.st = 3; b.pt = rr(2.4, 3.6); this.emit('caw', {}); }
        if (b.st === 3) { b.pt -= dt; s.pin = .35; this.wound(s, 6 * dt, .35); b.x += (tx + 5 * Math.sin(b.t * 9) - b.x) * .2; b.y += (ty + 5 * Math.abs(Math.sin(b.t * 7)) - b.y) * .2; b.vx = -40; b.vy = 0; b.dir = -1; if (rand() < dt * 5) this.emit('peck', { x: b.x - 8, y: b.y - 6, z: s.z }); if (b.pt <= 0) { b.st = 1; b.cd = rr(4, 8); b.vx = 120; b.vy = 160; } continue; } }
      const ax = tx - b.x, ay = ty - b.y, d = Math.hypot(ax, ay) || 1, q = Math.min(1, turn * dt); b.vx += (ax / d * sp - b.vx) * q; b.vy += (ay / d * sp - b.vy) * q; b.x += b.vx * dt; b.y += b.vy * dt; if (Math.abs(b.vx) > 24) b.dir = b.vx < 0 ? -1 : 1;
    }
  }
  dropOne(b, live) { // 抓着的那只掉下来：活着扔上墙头，或者连鸟一起打下来
    if (live) { this.hurlNew({ T: .8, x0: b.x, y0: b.y - 34, z: b.z, x1: b.x - 10, v: b.load }); b.load = -1; this.emit('drop', { x: b.x, y: b.y, z: b.z }); return; }
    const l = clamp((b.z * LANES) | 0, 0, LANES - 1), i = this.add(0, b.x, l); if (i < 0) return; this.vr[i] = b.load; this.z[i] = b.z; this.y[i] = this.ay[i] = b.y - 34; this.ax[i] = b.x; this.vx[i] = b.vx * .6; this.vy[i] = 0; this.fl[i] = live ? .25 : .9; b.load = -1; if (live) this.tp[i] = 1; else this.kill(i, 'fall'); this.emit(live ? 'drop' : 'lose1', { x: b.x, y: b.y, z: b.z });
  }
  // 上墙后先扑前排。扑到中后排炮手时，炮手离开炮位近身自卫。
  topGo(i, dt) {
    const S = this.baitS; if (S?.r && this.tp[i] !== S.i + 2 && Math.abs(S.z - this.z[i]) < .5) { this.tp[i] = S.i + 2; this.lane[i] = clamp((S.z * LANES) | 0, 0, LANES - 1); }        // 死守的把旁边的都引过来
    let s = this.slots[this.tp[i] - 2]; if (!s) { let d = 1e9, k = 0; const any = this.slots.some(q => q.r && q.row === 'front'); for (const q of this.slots) { if (!q.r || any && q.row !== 'front' || q.row === 'tower') continue; const e = Math.hypot(q.x + 12 - this.x[i], (q.z - this.z[i]) * SHY) + (q.x > this.x[i] ? 40 : 0); if (e < d) { d = e; k = q.i; s = q; } } if (!s) return -this.sp[i] * .5; this.tp[i] = k + 2; this.lane[i] = clamp((s.z * LANES) | 0, 0, LANES - 1); }
    if (!s.r) { this.tp[i] = 1; return 0; } const dx = s.x + 15 - this.x[i]; if (Math.abs(dx) < 9) { const defend = this.defendSlot(s, i); this.wound(s, (this.type[i] === 6 ? 16 : 7) * dt, defend ? 0 : .35); this.hp[i] -= this.mhp[i] * dt / 7; if (this.hp[i] <= 0) this.kill(i, 'melee'); return 0; } return Math.sign(dx) * this.sp[i] * .8;
  }
  flak(X, Y, R, d, charge=0) {
    this.emit('flak', { x: X, y: Y, R });
    for (const b of this.air()) {
      if (b.st >= 8) continue;
      const e = Math.hypot(b.x + b.z * SHX - X, b.y + b.z * SHY - Y) - (b.king ? 60 : b.v || b.hz ? 16 : 6);
      if (e >= R) continue;
      // 炸心打在大型目标身上才结算装药。警戒、近炸与精准均不放大这部分。
      const core = b.king && e<=0 ? Math.min(1800,2100*charge**.85) : 0;
      this.birdHurt(b, core + d * (1 - .5 * Math.max(0, e) / R));
    }
  }
  birdHurt(b, d, c = 'aa') {
    if (!(d > 0)) return; if (b.hz) return this.hurlHurt(b, d, c); if (b.st >= 8) return;
    if (b.king && this.boss?.bird === b) d = this.bossTake(this.boss, b.hp, d * (1 + (this.kingK || 0))); else if (b.mob && b.x > FAR) d *= .25;
    if (b.king && this.bruteHit) this.bruteHit(b,d/(b.mhp || this.boss?.mhp || b.hp),c,b.x<0 ? -1 : 1,'arm');
    b.hp -= d; b.hit = 1; if (b.hp > 0) return;
    const big = b.king && this.boss?.bird === b;
    this.markKill(this.byMe ? this.me : this.shooter, big ? this.boss : null);
    if (big) this.bossDown(b.x, b.y, b.z); else if (b.mob) { if (this.phase === 'night') this.mobPay(4, b.mob, b.x, b.y, b.z); } else if (b.v && b.load >= 0) this.dropOne(b, 0);
    this.foeDie(b.king ? 'king' : b.gas ? 'float' : b.v ? 'vult' : 'crow');
    b.st = 8; b.vx *= .5; b.vy = 60; b.a = rr(-9, 9); this.add1('part', (b.v ? 9 : 2.5) * this.partK); this.kills++;
    if (this.wp) this.gunK[this.wp] = (this.gunK[this.wp] || 0) + 1;
    if ((c === 'aa' || c === 'aamg') && this.crashK) b.crash = { who:this.byMe ? this.me : this.shooter, wp:this.wp };        // 坠落爆炸：落了地才炸
    this.emit('bdie', { x: b.x, y: b.y, z: b.z, v: b.v });
  }
  // 场上有诱饵：近的往那儿挤，挤到跟前就围着打转
  lureV(i, m) { const v = this.sp[i] * this.slow[i] * m; for (const L of this.lures) { const d = L.x - this.x[i]; if (Math.abs(d) < 330 && Math.abs(this.z[i] - L.z) < .75) { if (rand() < .02) { const t = clamp((L.z * LANES) | 0, 0, LANES - 1); this.lane[i] += Math.sign(t - this.lane[i]); } return Math.abs(d) < 14 ? 0 : Math.sign(d) * v; } } return -v; }
  avTop(x) { let a = 0; for (let l = 0; l < LANES; l++) a += this.topAt(l, x); return a / LANES; }
  // ---------- 物理：每只一个带体积的点，往左挤 + 重力 + 互相顶开 ----------
  physics(dt, last) {
    const { x, y, z, px, py, vx, vy, r, r0, st, lane, con, fl, tum, burn, slow, slT, slK, drv, sp, type, hit, ct, life, id, eye, dz, tp, km, cell, mad: mads } = this; const wallH = this.wallH, siege = this.phase === 'night' && this.horde;
    // 一阵一阵地往上涌
    const mad = Math.min(3, 1 + TU.tough[2] * Math.max(0, this.lv - TU.tough[0]));      // 越往后挤得越疯，尸堆越陡
    this.surgeT -= dt; if (this.surgeT <= 0) { this.surgeT = rr(2.2, 5); this.surgeL = (rand() * LANES) | 0; this.surge = 1; } this.surge *= .985;
    const WXS = this.wk.v < 1 || this.wx.snow > .02, LU = this.lures.length > 0, FX = 620 - (620 - TU.holdX) * (this.hold || 0), NR = TU.nearN * (this.cap / this.capN) ** TU.fewK, hold = this.hold = siege ? (this.hold || 0) + (clamp(((this.nigh || 0) - NR) / (NR * .48)) * clamp((this.capN - CAP0) / 3000) - (this.hold || 0)) * Math.min(1, dt * 1.5) : 0, FAR = (siege ? TU.far * Math.max(0, this.lv - 2.5) / 2 * (1 - hold) - TU.hold * hold : 0) + (this.dusk || this.phase === 'night' && !siege ? TU.sm[2] * young(this.lv) : 0);      // 路加长以后尸潮在远处那段走快些，不然没到墙根就死光了
    const SX = this.sunX, night = this.phase === 'night', lost = this.phase === 'lost', LT = this.lights.filter(L => !(L.off && L.hot <= 0)).map(L => [L.x, L.y, (L.r * (L.hot > 0 ? 1.75 : 1)) ** 2]), NL = night ? LT.length : 0, far = FAR ? (X) => X > FX ? Math.max(.06, 1 + FAR * Math.min(1, (X - FX) / 320)) : 1 : null, G2 = GRAV * dt, K0 = siege || lost ? 1 : .72;
    // NR：同屏按设备压低的时候一夜拖得长，墙根同时压的也少几只，不然反而更难（tools/capnight.mjs 量的：压到八千，输赢、伤亡跟全开差不多）
    // hold：同屏人多的时候，跟前挤满了，远处的就先站着等，跟前空出来再涌上来。画面里站得下几万只，压到墙上的还是那么多
    // 普通的走 walk（tools/wasm/phys.py，跟下面这段是同一套），剩下要一只只管的编号记在 odd 里
    const PR = this.par, snow = this.wx.snow > .02 && this.trodV > 0; PR[0] = dt; PR[1] = SX; PR[2] = FAR; PR[3] = this.surge; PR[4] = this.surgeL; PR[5] = mad; PR[6] = K0; PR[14] = FX; PR[7] = snow ? -1 : WXS ? this.wxV(0) : 1; for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) PR[8 + k * 3 + j] = k < NL ? LT[k][j] : j < 2 ? 1e6 : 0; if (snow && this.tick % 6 === 0) for (let i = 0; i < this.n; i++) if (!st[i]) this.wf[i] = this.wxV(i);
    const odd = this.odd; for (let w = this.B.walk(this.n, this.tick, night ? 1 : 0, lost ? 1 : 0, LU || this.frz ? 1 : 0) - 1; w >= 0; w--) {
      const i = odd[w], ty = type[i]; if (hit[i] > 0) hit[i] -= dt * 5; if (fl[i] > 0) { fl[i] -= dt; if (!st[i]) tum[i] = Math.max(tum[i], GU + .45 + id[i] % 8 * .1); }
      if (tum[i] > 0 && (fl[i] <= 0 && (con[i] || y[i] < r[i] + 6) || st[i])) tum[i] -= dt;      // 没落地之前不算时间：飞着、瘫着、正在爬起来的都不使劲
      if (burn[i] > 0) {
        burn[i] -= dt;
        if (!st[i]) {
          const b = type[i]>9 && this.bossOf(i);
          const d = this.bd[i]*dt;
          this.hp[i] -= b ? (b.hide || this.clad(i) ? 0 : this.bossTake(b,this.hp[i],d,'fire')) : d;
          if (this.hp[i] <= 0) this.kill(i, 'fire', 1);
          else burn[i] = Math.max(burn[i], .4);
        }
      }
      if (st[i]) { const c = (ct[i] += dt); if (x[i] < 0 && !lost && life[i] - c > .7) life[i] = c + .7; const L = life[i]; if (c >= L) { this.del(i); continue; } if (!(id[i] + this.tick & 3)) r[i] = r0[i] * (1 - .72 * c / L * Math.sqrt(Math.sqrt(c / L))); }
      else if (x[i] + z[i] * SHX > SX) this.kill(i, 'sun');
      let sl = slow[i]; const dead = st[i];
      if (!dead) { let on = false; if (NL) { const X = this.sx(i), Y = this.sy(i); for (let k = 0; k < NL; k++) { const L = LT[k], a = X - L[0], b = (Y - L[1]) * 1.25; if (a * a + b * b < L[2]) { on = true; break; } } } if (on) { eye[i] += dt; if (eye[i] < DAZE) { sl = Math.min(sl, ty === 2 || ty > 8 ? .75 : .42); dz[i] = 1; } else dz[i] = 0; } else { dz[i] = 0; if (eye[i] > 0) eye[i] -= dt * .5; } }
      if (slT[i] > 0) { slT[i] -= dt; sl = Math.min(sl, slK[i]); }
      if (burn[i]>0 && type[i]<9 && this.by[i]) sl = Math.min(sl,this.slots[this.by[i]-1]?.K?.fx?.hot || 1);
      const top = tp[i]; km[i] = top ? 2 : 0; let A = 0, vX = vx[i], vY = vy[i];
      if (this.frz && !dead) vX *= .8;
      else if (!dead && top === CLB) { if (fl[i] > 0 || x[i] > 60) tp[i] = 0; else { this.climbStep(i, dt); vx[i] = (px[i] - x[i]) / dt; vy[i] = (py[i] - y[i]) / dt; km[i] = 1; cell[i] = lane[i] * NC + (NY - 1) * NX + 1 + (id[i] % 180); continue; } }
      else if (!dead && fl[i] <= 0 && tum[i] <= 0) { const m9 = mads[i] > 0 ? 1.7 : 1; slow[i] = sl; const tv = top ? this.topGo(i, dt) : ty > 3 ? this.eliteV(i) : LU ? this.lureV(i, m9) : -sp[i] * sl * m9 * (far ? far(x[i]) : 1), want = (tv * (WXS && !top ? this.wxV(i) : 1) - vX) * 9, lim = GRAV * (con[i] ? .86 : .5) * drv[i] * (Math.abs(lane[i] - this.surgeL) < 2 ? 1 + .45 * this.surge : 1) * (ty === 2 ? 1.15 : 1) * mad * m9 * (sl < 1 ? .5 : 1) * (FAR < 0 && x[i] > FX ? 1 - FAR * Math.min(1, (x[i] - FX) / 160) : 1) * K0; A = want < -lim ? -lim : want > lim * .6 ? lim * .6 : want; }
      else if ((dead || fl[i] <= 0) && y[i] < r[i] + 3) A = -vX * (dead ? 24 : 12);
      if (ty === 6 && !this.isKin(i)) this.es[i] = 0;        // 从墙上掉下来就不算在爬了，不然地面挡不住，一直往地底下掉
      slow[i] = 1; if (ty === 6 && this.isKin(i)) { this.kinStep(i, dt); vx[i] = (px[i] - x[i]) / dt; vy[i] = (py[i] - y[i]) / dt; km[i] |= 1; cell[i] = lane[i] * NC + (NY - 1) * NX + 1 + (id[i] % 180); continue; }
      if (!dead && ty > 3 && ty < 9 && vX > 0) vX = Math.min(vX, Math.max(0, this.homeR - x[i]) * 3);        // 高级丧尸命硬，一炮掀不死，也掀不出画面：越靠边飞得越近，照样腾空打滚
      vX += A * dt; vY -= G2; const mv = fl[i] > 0 ? 1100 : 330, s2 = vX * vX + vY * vY; if (s2 > mv * mv) { const q = mv / Math.sqrt(s2); vX *= q; vY *= q; }
      vx[i] = vX; vy[i] = vY; px[i] = x[i] + vX * dt; py[i] = y[i] + vY * dt;
    }
    this.gridN = this.n; const fire = this.tick++ % 9 === 0 ? 1 : 0, lo = lost ? 1 : 0;
    // 互相推开、撞墙、画在哪、每列多高：tools/wasm/phys.py。人多的时候一帧里最后那步交给另一个线程（twin.js），下一步开头 reap 收回来
    if (last && this.n > 2500 && this.twin?.send(this.n, wallH, lo, dt, fire)) { this.pend = { n: this.n, uid: this.uid, wallH, lo, dt, fire }; return; } this.settle(this.B.run(this.n, wallH, lo, dt, fire), dt, fire);
  }
  // 收回上一帧交出去的。还没算好就自己算；中间有人动过名单（调试清场）就作废
  reap() { const P = this.pend; if (!P) return; this.pend = null; const k = this.twin.take(); if (this.n !== P.n || this.uid !== P.uid) { this.gridN = 0; return; } this.settle(k < 0 ? this.B.run(P.n, P.wallH, P.lo, P.dt, P.fire) : k, P.dt, P.fire); }
  settle(k, dt, fire) {
    this.pairs = k; const { burn, st } = this;
    if (fire) {
      const L = this.hotL, sp = this.spr || .007;
      for (let k = 0, e = this.hotC[0]; k < e; k++) if (rand() < sp) {
        const a = L[k * 2], b = L[k * 2 + 1];
        if (burn[a] > .8 || !st[a]) this.ignite(b, this.bd[a] * .9, sp, this.by[a], this.burnOwners?.get(this.id[a]));
      }
    }        // 烧到旁边的
    if (this.n > 3000 && this.tick % 45 === 0) this.resort(); this.statStep(dt);
  }
  // 人多的时候每四分之三秒按格子重新排一次队：挨着站的数据也挨着放，算的、画的都顺着读，不用满内存跳着找
  resort() {
    const n = this.n, o = this.ord; for (const a of this.own) { const t = a.slice(0, n); for (let i = 0; i < n; i++) a[i] = t[o[i]]; } this.B.sort(n); const el = this.el, m = this.B.scan(n, 0); el.length = 0; for (let k = 0; k < m; k++) el.push(this.odd[k]);        // 号都变了，高级丧尸的名单也得重记
  }
  statStep(dt) {
    const { top, wallH, tops, out, odd } = this, hs = [], m = this.B.stat(this.n, dt, wallH, (rand() * 2 ** 31) | 0); tops.length = 0; for (let k = 0; k < m; k++) tops.push(odd[k]);        // 每只都过一遍的那段：tools/wasm/phys.py 的 stat
    this.alive = out[0]; this.nigh = out[2]; if (this.phase === 'night') this.over = out[1];
    // 尸墙高度：贴墙那几列，取第三高的一条，别让一只跳起来的算数
    for (let l = 0; l < LANES; l++) { let h = 0; for (let c = 39; c < 43; c++) h = Math.max(h, top[l * NCOL + c]); hs.push(h); } hs.sort((a, b) => b - a); this.pile += ((hs[0] * .6 + hs[1] * .4) / wallH - this.pile) * .1; this.pileMax = Math.max(this.pileMax, this.pile);
  }
}
import { millFire, millGun } from './foe3.js';
import { portFire, portTide, portGun, portCycle } from './foe4.js';
import { damFire, damPower } from './foe5.js';
// 只在装配规则时选一次据点。首领降级后仍使用同一组招式。
const localFire = MAPID === 'mill' ? millFire(Fire) : DON ? damFire(Fire) : TON ? portFire(Fire) : Fire;
if (TON) Sim.prototype.cycEnd = portCycle(Sim.prototype.cycEnd);
if (localFire !== Fire) {
  for (const key of ['Init', 'Tick', 'Attack', 'Damage', 'Big'])
    localFire['map' + key] = localFire[DON && key === 'Init' ? 'damInitBoss' : MAPID + key];
}
for (const M of [localFire, Support, Deeds, Rats, Stock, Shop, Lab, Site, Meals, Scout, Patrol, Stray, Trade, Rail, Pour, TON ? portTide(Tide) : Tide, DON ? damPower(Dam) : Dam, Acts, Goal, Bell, Save, Elite, Boss,
  BossAct, Mobs, Hold, Foot, MAPID === 'mill' ? millGun(MyGun) : TON ? portGun(MyGun) : MyGun, Foes, Weather, Intro])
  for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(M))) {
    if (k in Sim.prototype) throw Error('重名：' + k);
    Object.defineProperty(Sim.prototype, k, d);
  }
