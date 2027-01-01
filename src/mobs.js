// 打过的 Boss 往后怎么再来（12-29 她定的：“过了那个阶段就应该作为精英wave的小头目加入进来, 慢慢boss变小怪这样…只有第一次, 最难的时候他才是boss”）。
// 头一回是 Boss（boss.js）；过了那段当小头目，带一队精英来，没有三段血、不吼、不能打断，只留平时那一招；再往后混成硬怪，个头更小、血更少，一夜来几只。挂在 Sim 上用
import { SUB, BAYSUB, LAST, subOf, hourOf, here } from './stage.js'; import { LANES, TYPES, rand, rr, clamp } from './base.js'; import { KDN } from './foe2.js'; import { FN } from './elite.js'; import { BOSS, bossPay } from './boss.js';
// 没在这个据点露过面的：前头据点的头一夜起就是降过级的（n1 是负的），后头据点的不来（null）
const OF = BOSS.map(b => SUB.find(s => s.boss === b.name) || (SUB === BAYSUB ? null : (q => q && { ...q, n1: -99 })(BAYSUB.find(s => s.boss === b.name))));
// 第几小时起不再当小头目、混成硬怪；硬怪一夜最多几只（巨尸的硬怪就是 elite.js 里那种，这儿不重复排）；小头目、硬怪各剩 Boss 几成的血（改了跑 tools/mobs.mjs：小头目要走得到墙根）
const DOWN = { glac: [202, 2, .28, .11], pylon: [214, 2, .27, .12], deep: [232, 1, .3, .12], butch: [9, 3, .66, .3], giant: [23, 0, .8, 0], iron: [40, 3, .9, .45], brood: [47, 2, .65, .42], king: [58, 2, .6, .3], tower: [68, 3, .2, .13], digm: [84, 2, .24, .16], hurl: [112, 1, .3, .16], wail: [108, 1, .8, .3], lord: [116, 2, .6, .2], furn: [122, 2, .3, .13], magn: [133, 2, .28, .12], cast: [152, 1, .3, .12], haul: [161, 2, .28, .11], whale: [176, 1, .25, .1], ghost: [192, 1, .24, .09] };
if (SUB === BAYSUB) for (const k of ['hurl', 'wail', 'lord']) DOWN[k] = [1e9, 0, DOWN[k][2], 0];        // 河湾只排到一百小时，最后这三个在那儿一直是小头目
const SC = [1, .86, .7];        // 个头
// 站着出招的几个先停在多远，过一阵就往墙根压
const HOLD = { glac: 101, pylon: 360, deep: 107, brood: 470, tower: 400, digm: 200, hurl: 820, wail: 420, lord: 480, furn: 430, magn: 470, cast: 98 };
// 出手比当 Boss 的时候轻：打几只、多重、多久抬不起头各乘多少（0 没降级，1 小头目，2 硬怪）
export const SOFT = [[1, 1, 1], [1, 1, .6], [.5, 1, .45]];
// 打死给 Boss 那份的几成（零件木头、建材、资料）。12-29 她说“boss当小精英后奖励断崖式下降, 完全不给了是不是能优化一下”。平时几个加起来，每夜多两成多的零件，再往上就把营地和探索的收获冲淡了
const CUT = [null, { part: .08, wood: .08, build: .12, book: 1 }, { part: .005, build: .012 }];
const hash = (n, k) => { const v = Math.sin(n * 91.7 + k * 217.3) * 43758.5453; return v - Math.floor(v); };
// 第 k 个 Boss 在第几小时算什么：0 Boss，1 小头目，2 硬怪
export const rankOf = (k, h) => !OF[k] || h <= OF[k].t1 ? 0 : h < DOWN[BOSS[k].k][0] ? 1 : 2;
// 这一夜来哪几个。Boss 夜不掺，只有尸王那夜带两个小头目；血月多来
export const backPlan = (N, tH, T, moon) => {
  const L = [], h = hourOf(N), s = subOf(N), end = N === LAST; if (N <= LAST && s.boss && N === s.n1 && !end) return L;
  const C = [], M = []; let back = 0;
  BOSS.forEach((b, k) => { if (!OF[k]) return; const n0 = OF[k].n1 + 5; if (N < n0) return; const r = rankOf(k, h), q = [N === n0 ? 9 : hash(N, 40 + k), k]; if (N === n0) back = 1; if (r === 1) C.push(q); else if (r === 2 && DOWN[b.k][1]) M.push(q); });
  C.sort((a, b) => b[0] - a[0]); M.sort((a, b) => b[0] - a[0]);
  const nc = moon || end ? 2 : back ? 1 : hash(N, 7) < .38 ? h > 16 && hash(N, 8) < .4 ? 2 : 1 : 0;
  const u = here(h);        // 刚到一个新据点，河湾那些老 Boss 过几个钟头才跟来，一样一样加
  C.slice(0, u < 5 ? 0 : u < 10 ? Math.min(1, nc) : nc).forEach(([, k], i) => L.push({ t: tH + 5 + i * 12, bk: k, tr: 1 }));
  const kinds = u < 4 ? 0 : (u < 12 ? 1 : u < 24 ? 2 : h < 11 ? 1 : h < 24 ? 2 : 3) + (moon ? 1 : 0);
  if (!end) M.slice(0, kinds).forEach(([v, k]) => { if (v < (moon ? .15 : .42)) return; const [h0, max] = DOWN[BOSS[k].k], n = Math.min(max, 1 + ((h - h0) / 14 | 0), 1 + (u / 7 | 0)); for (let i = 0; i < n; i++) L.push({ t: tH + 3 + (T * .8 - tH) * (i + hash(N, 60 + k + i * 11)) / n, bk: k, tr: 2 }); });
  return L;
};
// 还在路那头的时候远处那些炮削不动，跟 Boss 一样；走进画面才照常挨打
export const FAR = 1000;
export const Mobs = {
  mobTake(i, c) { const b = this.mobOf(i); return b ? (b.k >= 10 ? this.mapDamage(b, 1, c) : 1) * (this.x[i] > FAR ? .25 : 1) * (c === 'aa' ? .55 : 1) : 1; },
  mobOf(i) { const id = this.id[i]; for (const b of this.mobs) if (b.id === id) return b; return null; },
  // 比它当 Boss 的时候小多少（只管大个子）
  scOf(i) { return this.r0[i] / TYPES[this.type[i]].r; },
  mobGo({ bk: k, tr }) {
    const B = BOSS[k], hp = Math.round(B.hp * 1000 * DOWN[B.k][1 + tr] * (this.hourN / OF[k].t1) ** 1.05 * (.25 + .75 * clamp(here(this.hourN) / 30)) * rr(.92, 1.08)), l = tr === 1 ? 3 + ((rand() * 4) | 0) : 1 + ((rand() * 8) | 0), z = (l + .5) / LANES;
    if (!B.ty) { this.birds.push({ x: this.spawnX + 160, y: this.wallH + 230, z: .5, vx: -200, vy: 0, st: 0, t: rr(0, 3), cd: 3, a: rr(0, 6), dir: -1, hit: 0, v: 2, king: 1, mob: tr, sc: SC[tr], hp, mhp: hp, sp: 170, load: 0, n: 0 }); this.foeSee('king'); }
    else {
      const i = this.add(B.ty, this.spawnX + rr(50, 100), l); if (i < 0) return;
      this.zo[i] = 0; this.z[i] = z; this.hp[i] = this.mhp[i] = hp; this.et[i] = rr(4, 6); this.r0[i] = this.r[i] = this.y[i] = TYPES[B.ty].r * SC[tr]; this.vr[i] = k > 4 ? 100 + k : 0; this.foeSee(B.k);
      this.mobs.push({ id: this.id[i], k, id2: k > 4 ? B.k : '', tr, ph: 0, t: 0, cd2: rr(4, 7), hold: HOLD[B.k] || 0, rush: 0 });
      if (k >= 10) this.mapInit(this.mobs[this.mobs.length - 1], hp, i);
    }
    if (tr > 1) return; this.emit('captain', { name: B.name, k }); this.escort(l);
  },
  // 小头目身边的一队：前头几只扛着，后头一只叫的
  escort(l) {
    const n = Math.min(6, 2 + (this.lv * .5 | 0)), kd = this.night >= FN.shield ? KDN.shield : 0; for (let q = 0; q < n; q++) { const a = this.spawnElite(4, clamp(l + (q % 3) - 1, 0, LANES - 1)); if (a < 0) return; if (kd) this.kdSet(a, kd); }
    const a = this.night >= FN.howl ? this.spawnElite(5, l) : -1; if (a >= 0) this.x[a] = this.ax[a] = this.px[a] = this.x[a] + 110;
  },
  mobStep(i, b, dt) { this.soft = b.tr; this.mobAct(i, b, dt); this.soft = 0; },
  mobAct(i, b, dt) {
    this.fl[i] = this.tum[i] = 0; b.t += dt; const x = this.x[i], z = this.z[i], k = BOSS[b.k].k;
    if (b.k >= 10) this.mapTick(i, b, dt);
    if (b.k >= 13 && b.k <= 15) return this.portAttack(i,b,dt);
    if (b.hold && k !== 'digm' && b.t > 24) b.hold = Math.max(92, b.hold - 7 * dt);
    if (k === 'iron') { // 甲打碎了露出里头的；隔着半条路冲一次墙
      if (!this.vr[i] && this.hp[i] < this.mhp[i] * .8) { this.vr[i] = 1; this.emit('gbreak', { x, y: this.y[i], z, mob: 1 }); }
      if (!b.ram && x < 640) { b.ram = 1; b.rush = 1; } else if (b.rush && x < 110) { b.rush = 0; this.bossSlam(z, 3, 16, 28, .12); }
    }
    if (k !== 'glac' && HOLD[k] && x < 125 && (b.claw = (b.claw ?? 1.5) - dt) <= 0) { b.claw = rr(3, 4.2); this.bossSlam(z, 2, 12, 20, .05); }
    if (b.id2) this.boss2Step(i, b, dt); else if (k === 'butch') this.butchStep(i, dt); else if (k === 'brood') this.broodStep(i, dt); else this.giantStep(i, dt);
  },
  mobDown(i) { if (this.vr[i]===114 && this.phase==='night') {
      const q=this.bossOf(i)||this.mobOf(i);
      if(q) this.whaleSplit(i,q,true);
    }
    const k = this.mobs.findIndex(b => b.id === this.id[i]); if (k < 0) return; const b = this.mobs[k]; this.mobs.splice(k, 1); if (this.phase !== 'night') return; if (b.tr === 1 && b.k!==14 && b.k!==15) this.bossFall(this.x[i], this.z[i]); this.mobPay(b.k, b.tr, this.x[i], this.y[i] - this.r[i] + this.tall(i) + 14, this.z[i]); },
  // 同一夜第二个小头目减半
  mobPay(k, tr, x, y, z) {
    const W = bossPay(this.hourN), C = CUT[tr], two = tr === 1 && this.captN === this.night ? .5 : 1, got = {};
    for (const q in C) { const v = this.add1(q, q === 'book' ? C[q] * (two < 1 ? 0 : 1) : Math.max(1, Math.round(W[q] * C[q] * two)) * (W[q] ? 1 : 0)); if (v >= 1) got[q] = Math.round(v); }
    if (tr === 1) { this.captN = this.night; this.labGift(.5 * two); this.emit('captdown', { name: BOSS[k].name, got }); } else this.emit('mobpay', { got, x, y, z });
  },
};
