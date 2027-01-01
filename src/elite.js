// 高级丧尸：重甲、尖啸者、攀爬者、喷酸者、唤尸者、尸球、巨尸。普通丧尸管数量，难在这几种。挂在 Sim 上用。
// 什么时候来看 EL：first 第几夜头一回来，p0 从哪一步起越来越多，n 头一回几只，g 每走一步多几只，max 最多
import { SUB, BAYSUB } from './stage.js'; import { eliteOf, eliteN, TU } from './sim.js'; import { hourOf, subOf, here } from './stage.js'; import { KDN } from './foe2.js'; import { pace, paceH, LANES, SHX, SHY, WD, TYPES, GU, LEG, LEGF, rand, rr, clamp } from './base.js';
// 每种丧尸第几夜头一回来：照 stage.js 里二十七小段排的
export const FN = {}; for (const q of SUB) for (const [k] of q.foe) FN[k] = q.n0;
// 前一个据点见过的，头一夜就都有。P0 是它头一回露面走到第几步，往后越来越多从那儿算起
const P0 = {}; for (const q of BAYSUB) for (const [k] of q.foe) { P0[k] = paceH(q.t0 + q.h * .5 / q.k); FN[k] ??= -99; }
if (SUB === BAYSUB) FN.giant = SUB[10].n1; else FN.giant = -99; Object.assign(FN, { bird: FN.crow });
export const since = k => FN[k] > 0 ? pace(FN[k]) : P0[k] || 1;
export const EL = {
  4: { id: 'armor', name: '重甲丧尸', first: FN.armor, n: 2, g: 3.4, max: 34, tip: '普通弹无法击穿，使用穿甲弹、反器材步枪或火炮' },
  5: { id: 'howl', name: '尖啸者', first: FN.howl, n: 1, g: 1.3, max: 10, tip: '尖啸使附近丧尸加速，勇气低的鼠鼠会停止射击，狙击手会优先攻击' },
  6: { id: 'climb', name: '攀爬者', first: FN.climb, n: 4, g: 5, max: 40, tip: '不依靠尸墙，直接爬上城墙攻击鼠鼠，喷火器和手榴弹有效' },
  7: { id: 'spit', name: '喷酸者', first: FN.spit, n: 2, g: 1.8, max: 16, tip: '在远处向城墙喷射酸液，鼠鼠会受伤，使用狙击手或迫击炮' },
  8: { id: 'raise', name: '唤尸者', first: FN.raise, n: 1, g: 1.1, max: 9, tip: '唤醒附近完整的尸体，被炸碎或烧毁的尸体无法唤醒' },
  9: { id: 'ball', name: '尸球', first: FN.ball, n: 1, g: 1.1, max: 9, tip: '滚向城墙，撞散后形成一片尸墙，在途中用火炮击散' },
  10: { id: 'giant', name: '巨尸', first: SUB === BAYSUB ? SUB[13].n1 + 8 : -99, n: 1, g: .45, max: 4, tip: '会用手扒城墙，打断双腿后仍会爬行，使用重炮和反坦克武器' },
};
const hash = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// 这一夜来哪几种：头一回来的那种一定有；别的每夜挑两三种
// 变种精英：几只起、每走一步多几只、最多几只
const EV = { under: [6, 3, 2.1, 12], volt: [5, 2, 1.65, 10], shield: [4, 2, 1.6, 14], bomb: [1, 2, 2, 12], ram: [2, 1, 1, 7], dig: [6, 3, 2.2, 16], fog: [7, 1, 1, 6], jump: [6, 3, 2.4, 18], armor2: [4, 1, .8, 5], queen: [5, 1, .7, 4], guard: [4, 4, 2, 14], weld: [4, 2, 2.3, 12], cable: [4, 1, 1.7, 7], barn: [4, 2, 1.9, 12], net: [9, 1, .8, 4] };
export const elitePlan = (N, tH, T, more = 1) => {
  const o = [], p = pace(N), pool = [], add = (k, first) => { if (first === undefined || N < first) return; if (N === first) o.push(k); else pool.push([hash(N, k.length ? k.charCodeAt(0) + k.length * 7 : +k) + (N < first + 3 ? .5 : 0), k]); }; for (const k in EL) add(k, EL[k].first); for (const k in EV) add(k, FN[k]);
  pool.sort((a, b) => b[0] - a[0]); const u = here(hourOf(N)), m = Math.min(pool.length, u < 1.5 ? 1 : u < 5 ? 2 : u < 11 ? 3 : u < 20 ? 4 : p < 2.6 ? 1 : p < 3.6 ? 2 : p < 5.4 ? 3 : p < 7.5 ? 4 : 5) - (o.length ? 1 : 0); for (let i = 0; i < m; i++) o.push(pool[i][1]);
  const L = [], NK = eliteN(hourOf(N)) * more * (N > 1 && subOf(N).boss && N === subOf(N).n1 ? .7 : 1);        // Boss 夜别的少三成
  for (const k of o) { const E = EL[k] || EV[k], [ty, n0, g, max, first] = EL[k] ? [+k, E.n, E.g, E.max, E.first] : [...E, FN[k]], n = Math.max(1, Math.round(Math.min(max * more, (n0 + g * (p - (first > 0 ? pace(first) : since(EL[k]?.id || k)))) * (p < 3 ? .6 : 1)) * (ty === 7 || ty === 8 ? 1 : ty === 10 || ty === 5 ? Math.sqrt(NK) : NK)));        // 站在远处吐酸、唤尸的只长血不加倍数量，不然一夜把整面墙的鼠都放倒
    const count = k === 'net' ? Math.min(4, n) : ty === 7 || ty === 8 ? Math.min(n, Math.round(3 + u * .25)) : n;        // 刚到一个新据点墙上才几只鼠，远远吐酸的跟着待了多久慢慢加
    for (let i = 0; i < count; i++) { const a = ty === 10 ? tH + 3 + i * 7 : ty === 9 ? tH - 4 + (T - tH) * .7 * (i + .5) / count : tH * .45 + (T * .84 - tH * .45) * (i + rr(.1, .9)) / count; L.push({ t: a, ty, kd: EL[k] ? 0 : KDN[k] }); } }
  for (const [k, q, w] of [['pack', 2, 1], ['pack2', 3, 2], ['pack3', 4, 3]]) if (N >= FN[k] && (N === FN[k] || hash(N, 77 + w) < .55)) for (let i = 0; i < w; i++) L.push({ t: tH * .7 + i * 14 + rr(0, 5), ty: 0, pk: q });
  if (N >= FN.fog2 && (N === FN.fog2 || hash(N, 91) < .4)) { const t = tH + 6 + rr(0, 8); for (let i = 0; i < 9; i++) L.push(i < 2 ? { t: t + i, ty: 7, kd: KDN.fog } : { t: t + 1 + i * .4, ty: 6, kd: 0 }); }        // 雾里的攀爬者：起雾，一串跟着上墙
  return { list: L.sort((a, b) => a.t - b.t), types: o.map(k => EL[k]?.id || k) };
};
// 高级丧尸越往后越结实（普通的一直是 100 血）
export const tough = p => { const u = Math.max(0, p - 1.6); return 1.25 + .95 * u + .25 * u * u; };
// 砸一下多久、最后多少秒是砸下去以后收手（horde.js 照着摆动作）
export const BASH = { 1: [1.25, .34], 2: [2, .5] };
const HOLD = { 5: 330, 7: 390, 8: 350 };       // 站在多远的地方不往前走
const ty_ = (S, i) => S.type[i] === 12 ? .11 : .07;
export const Elite = {
  isKin(i) { return this.type[i] === 6 && !this.st[i] && !this.tp[i] && this.fl[i] <= 0 && this.tum[i] <= 0; },
  // 巨尸多高跟着城墙走，总要够得着墙头
  gk() { return clamp(this.wallH * .8 / 190, 1.1, 1.9); }, tall(i) { const t = this.type[i]; return t < 10 ? 0 : this.scOf(i) * (this.vr[i] >= 116 ? (this.vr[i] === 116 ? 220 * ((this.bossOf(i) || this.mobOf(i))?.size || 1) : this.vr[i] === 117 ? 310 : 259) * this.gk() : this.vr[i] >= 110 ? [156, 207, 243, 168, 141, 153][this.vr[i] - 110] * this.gk() : this.vr[i] === 105 ? 225 * this.gk() : t === 11 ? 150 * this.gk() : (this.es[i] >= 4 ? 60 : 185) * this.gk()); },
  // 站着的时候想走多快（往左是负）
  eliteV(i) { if (this.kd[i] === 22) return this.x[i] < 26 ? 0 : -this.sp[i] * Math.max(this.slow[i], this.et[i] > this.t ? 1.5 : 0);
    if (this.kd[i] >= 15 && this.kd[i] <= 16 && this.es[i]) return 0;
    const ty = this.type[i], h = HOLD[ty], bo = ty > 9 ? this.bossOf(i) || this.mobOf(i) : null; if (bo && (bo.hide || this.x[i] < (bo.hold || 0) || this.bossBusy(bo))) return 0; const far = ty > 9 ? (1 + 1.5 * clamp((this.x[i] - 560) / 380, 0, 1)) * (bo ? this.bossRun(bo) : 1) : 1; if (bo?.k === 15) return 0; if (bo?.k === 14) return -this.sp[i] * far * .5; if (bo?.k === 16) return -this.sp[i] * far * .72; if (bo?.recoil > 0) return 0; if (ty > 10 && ty !== 12) return ty === 13 ? (this.x[i] > (bo?.hold || this.bossHold()) && !this.es[i] ? -this.sp[i] * far : 0) : this.x[i] > 92 && !this.es[i] ? -this.sp[i] * far : 0; if (ty > 9) return this.es[i] >= 4 ? (this.x[i] > 70 ? -13 : 0) : this.x[i] > 96 ? -this.sp[i] * far : 0; if (this.es[i] === 1) return 0; if (h) { const q = h + this.id[i] % 6 * 22; return this.x[i] < q - 30 ? this.sp[i] * .8 : this.x[i] < q ? 0 : -this.sp[i]; }
    // 断了腿的在画面外照原来走路的快慢爬，进了画面再慢下来，不然一夜最后老在干等它（12-30 她说“造成了打后期一夜的拖沓”）
    return -this.sp[i] * this.slow[i] * (this.mi[i] & (LEG | LEGF) ? 1 + 2.3 * clamp((this.x[i] - this.homeR) / 60) : 1); },
  spawnElite(ty, l0) { const l = l0 ?? (ty === 10 ? 3 + ((rand() * 4) | 0) : ty === 9 ? 2 + ((rand() * 6) | 0) : (rand() * LANES) | 0), i = this.add(ty, this.spawnX + rr(20, 80) + (ty > 8 ? 60 : 0), l); if (i < 0) return i; this.et[i] = rr(.6, 2); if (ty < 10) this.hp[i] = this.mhp[i] = this.mhp[i] * tough(this.lv) * eliteOf(this.hourN); if (ty > 8) { this.zo[i] = 0; this.z[i] = (l + .5) / LANES; } if (ty === 10) { this.hp[i] = this.mhp[i] = this.mhp[i] * (1 + .45 * Math.max(0, this.lv - 3.9)) * eliteOf(this.hourN); this.r0[i] = this.r[i] = this.y[i] = TYPES[10].r * .84; this.emit('giant', {}); } return i; },
  // 一步里还没倒的高级丧尸各干各的
  eliteStep(dt) {
    this.rockStep(dt);
    if (this.millStep) this.millStep(dt);
    const el = this.el, m = this.B.scan(this.n, dt), od = this.odd; el.length = 0; for (let k = 0; k < m; k++) el.push(od[k]);
    if (this.phase !== 'night') return; this.bashStep(dt);
    for (const i of el) {
      if (this.kd[i] >= 21) { this.damElite(i, dt); continue; }
      if (this.kd[i] === 15 || this.kd[i] === 16) { this.millElite(i, dt); continue; }
      if (this.type[i] === 4 && !this.st[i] && this.x[i] < 44 && this.fl[i] <= 0 && this.tum[i] <= 0) { this.batter(.012 * dt); if (rand() < dt / 1.6) this.emit('pound', { x: 8, y: this.y[i] + 18, z: this.z[i] }); }
      if (this.st[i]) continue; const ty = this.type[i]; if (ty === 9) { this.rot[i] += this.vx[i] / 34 * dt; if (this.x[i] < 66) this.burstBall(i, 1); continue; }
      if (ty > 9) { const mb = this.mobOf(i); if (mb) { this.mobStep(i, mb, dt); continue; } }
      if (ty === 10 || ty === 12) { const bo = this.bossOf(i); if (bo) { if (!bo.hold && !this.bossBusy(bo) && !(bo.rush > 0)) this.giantStep(i, dt, bo); } else this.giantStep(i, dt); continue; } if (ty > 9) continue; if (ty === 4 || ty === 6 || this.fl[i] > 0 || this.tum[i] > 0) { if (ty !== 6) this.es[i] = 0; continue; }
      this.et[i] -= dt; if (this.es[i] === 1) { if (this.et[i] < 1 && !this.dn[i]) { this.dn[i] = 1; if (this.kd[i] === 9) { this.fogT = 9; this.emit('fog', { x: this.x[i], z: this.z[i] }); } else this['do' + ty](i); if (this.kd[i] === 12) this.do8(i); } if (this.et[i] <= 0) { this.es[i] = 0; this.et[i] = ty === 5 ? rr(6, 9) : ty === 7 ? rr(3.6, 5.6) : rr(6, 8.5); } }
      else if (this.et[i] <= 0) { if (this.x[i] < (ty === 7 ? 760 : 880)) { this.es[i] = 1; this.dn[i] = 0; this.et[i] = 1.7; } else this.et[i] = 1; }
    }
    for (let k = this.acid.length - 1; k >= 0; k--) { const A = this.acid[k]; if ((A.t += dt) < A.T) continue; this.acid.splice(k, 1); const s = this.slots[A.i]; this.emit('acid', { x: s.x + 6, y: this.wallH + s.y + 12, z: s.z }); this.wound(s, rr(24, 44), rr(1, 1.8), 'acid'); }
  },
  // 疾行者、巨汉挤到墙根就抡胳膊砸墙（12-27 她点的：“让它们砸墙，疾行者、巨汉到墙根砸墙，普通小丧尸照旧”）。墙根就那么宽，一条道上挤得下三只疾行者，或者一只巨汉加一只疾行者，后头的够不着
  bashStep(dt) {
    if (this.tick & 3) return; const { type, x, y, r, st, bt, lane, kd, mi } = this, d = dt * 4, room = this.room ||= new Uint8Array(LANES), W = this.bashW ||= [], K = 1 / (1 + TU.ba[2] * this.wall ** 2); room.fill(0); W.length = 0;
    for (let i = 0; i < this.n; i++) { const ty = type[i]; if (ty !== 1 && ty !== 2) continue; const was = bt[i] > 0; if (st[i] || x[i] > r[i] + (was ? 16 : 9) || x[i] < 0 || kd[i] && (ty === 1 || kd[i] > 4) || this.tp[i] || this.fl[i] > 0 || this.tum[i] > 0 || (mi[i] & (LEG | LEGF)) === (LEG | LEGF) || this.topAt(lane[i], x[i]) - y[i] > r[i] * 3) { bt[i] = 0; continue; } if (was) room[lane[i]] += ty; else W.push(i); }
    for (const i of W) { const ty = type[i], l = lane[i]; if (room[l] + ty <= 3) { room[l] += ty; bt[i] = BASH[ty][0] * rr(.6, 1); } else bt[i] = 0; }
    for (let i = 0; i < this.n; i++) if (bt[i] > 0) { const ty = type[i], [T, H] = BASH[ty], b = bt[i], c = bt[i] = b - d; if (b > H && c <= H) { this.batter(TU.ba[ty - 1] * K); if (ty === 2 || rand() < .4) this.emit('pound', { x: 6, y: y[i] + r[i] * .8, z: this.z[i], p: ty }); } if (c <= 0) bt[i] = T * rr(.85, 1.2); }
  },
  do5(i) { this.emit('howl', { x: this.x[i], y: this.y[i] + 24, z: this.z[i] }); const x = this.x[i], z = this.z[i]; for (let j = 0; j < this.n; j++) if (!this.st[j] && Math.abs(this.x[j] - x) < 270 && Math.abs(this.z[j] - z) < .6) this.mad[j] = 5.5; this.scare(); },
  do7(i) { if (this.smokeK && rand() < .5) return; const L = this.slots.filter(s => s.r && s.row !== 'back' && !(s.K.fx?.hide && rand() < .8)); if (!L.length) return; const s = L[(rand() * L.length) | 0]; this.acid.push({ i: s.i, x0: this.x[i] - 10, y0: this.y[i] + 22, z0: this.z[i], x1: s.x + 4, y1: this.wallH + s.y + 16, z1: s.z, t: 0, T: rr(.95, 1.2) }); this.emit('spit', { x: this.x[i], y: this.y[i], z: this.z[i] }); },
  // 叫醒：没断胳膊断腿、没烧过的才起得来
  do8(i) { const x = this.x[i], z = this.z[i]; let c = 7; for (let j = 0; j < this.n && c > 0; j++) { if (!this.st[j] || this.type[j] > 1 || this.mi[j] || this.burn[j] > 0 || this.ct[j] < .8 || this.life[j] - this.ct[j] < .8 || this.x[j] < 14 || Math.abs(this.x[j] - x) > 190 || Math.abs(this.z[j] - z) > .55) continue; c--; this.st[j] = 0; this.ct[j] = this.life[j] = 0; this.r[j] = this.r0[j]; this.im[j] = 1 / TYPES[this.type[j]].m; this.hp[j] = this.mhp[j] * .6; this.why[j] = 0; this.tum[j] = GU + .05; this.emit('wake', { x: this.x[j], y: this.y[j], z: this.z[j] }); } this.emit('raise', { x, y: this.y[i], z }); },
  // 尸球散开：撞上墙散成活的一堆；半路让炮打散的，大半都碎了
  burstBall(i, live) { if (this.kd[i] === 19) return this.netOpen(i, live); if (live) this.batter(.03); const x = this.x[i], y = this.y[i], z = this.z[i], n = live ? 30 + Math.min(20, this.lv * 2) : 7; this.mi[i] = 255; this.st[i] = 1; this.life[i] = .01; this.ct[i] = 0; this.emit('ball', { x, y, z, live }); for (let k = 0; k < n; k++) { const a = rr(0, 6.28), d = Math.sqrt(rand()) * 34, j = this.add(0, Math.max(12, x + Math.cos(a) * d), clamp((z * LANES + rr(-1.6, 1.6)) | 0, 0, LANES - 1)); if (j < 0) break; this.y[j] = this.ay[j] = Math.max(8, y + Math.sin(a) * d); this.vx[j] = live ? rr(-160, 40) : rr(-120, 160); this.vy[j] = rr(0, 160); this.fl[j] = .3; this.tum[j] = GU + rr(.1, .8); } },
  // 巨尸：0 走 1 扒墙头 2～3 收手 4 腿断了在地上爬
  giantStep(i, dt, bo) {
    if (this.es[i] < 4 && (bo ? bo.ph > 1 : this.hp[i] < this.mhp[i] * .42)) { this.es[i] = 4; this.et[i] = 0; this.emit('gfall', { x: this.x[i], y: this.y[i], z: this.z[i] }); return; } if (this.es[i] >= 4) { this.et[i] += dt; if (bo && this.x[i] < 110 && (bo.claw = (bo.claw ?? 2) - dt) <= 0) { bo.claw = rr(2.6, 3.6); this.bossSlam(this.z[i], 2, 12, 22, .06); } return; }
    this.et[i] -= dt; if (this.es[i] === 1) { if (this.et[i] < .95 && !this.dn[i]) { this.dn[i] = 1; const z = this.z[i]; this.frontHit(z, 4, 20, 40, 1.6, 2.6); this.batter(ty_(this, i)); this.emit('gslam', { x: -10, y: this.wallH, z }); const l = clamp((z * LANES) | 0, 0, LANES - 1), j = this.soft > 1 ? -1 : this.add(0, -36, l); if (j >= 0) { this.y[j] = this.ay[j] = this.wallH + 60; this.ax[j] = -36; this.fl[j] = .3; this.tp[j] = 1; this.vx[j] = -40; } } if (this.et[i] <= 0) { this.es[i] = 0; this.et[i] = rr(4.5, 6.5) * this.bossQ2(i); } }
    else if (this.et[i] <= 0) { if (this.x[i] < 130) { this.es[i] = 1; this.dn[i] = 0; this.et[i] = 1.9; } else this.et[i] = .6; }
  },
  // 攀爬者不跟着挤：从别人头上窜过去，到了墙根自己往上爬
  kinStep(i, dt) { if (this.kd[i] === 21 && !this.dn[i]) { this.px[i] = this.x[i] - this.sp[i] * dt; this.py[i] = this.r0[i]; return; }
    const l = this.lane[i], x = this.x[i], w = this.r0[i] + 3, tv = this.sp[i] * this.slow[i] * this.wk.v, B0 = this.blockT > 0; if (B0 && x < 80) { this.px[i] = x + 90 * dt; this.py[i] = this.y[i]; return; } if (x > w + 2) { const nx = Math.max(w, x - tv * dt), g = this.topAt(l, nx - 4), ty = (g > 14 ? g * .96 : 0) + this.r0[i], d = ty - this.y[i]; this.px[i] = nx; this.py[i] = this.y[i] + clamp(d, -260 * dt, 190 * dt); this.es[i] = 0; } else if (this.unclimbK && this.burn[i] > 0 && this.y[i] > this.r0[i] + 24) { const v = rr(100, 170); this.es[i] = 0; this.px[i] = this.x[i] + v * dt; this.py[i] = this.y[i] + 40 * dt; this.fl[i] = .4; this.tum[i] = GU + rr(.6, 1.2); } else { this.px[i] = w; this.es[i] = 1; this.py[i] = this.y[i] + 46 * dt * this.slow[i] * (this.lv > 6 ? 1.25 : 1); if (this.py[i] > this.wallH + 2) { this.px[i] = -10; this.py[i] = this.wallH + this.r0[i]; this.tp[i] = 1; this.es[i] = 0; this.emit('mount', { x: -6, y: this.wallH, z: this.z[i] }); } } },
};
