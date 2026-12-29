// 墙上的鼠：在岗位上打枪、扔手榴弹、装炮、喷火；白天各干各的。帧都是 tools/paint/ 离线画好的：平时的在 art/rats，上墙打仗的在 art/units
import { crewSpot } from './rig-actions/crew-spots.js';
import { clamp } from './core.js';
import { SHX, SHY, RK } from './sim.js';
import { MUZ, AIMS } from './muzzle.js'; import { Top } from './walltop.js'; import { clsOf } from './goods.js';
const R = Math.random, rr = (a, b) => a + (b - a) * R();
export const LADDER = [-306, .405], NEST = [-232, 1.12], BOWL = [-190, 1.14], DEEP = 62;   // 墙后头的梯子；下到 DEEP 就整只藏到墙后面了
const WALK = 52 * RK, RUN = 84 * RK, MO = [0, 1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 10, 12, 13];   // 装一发炮的先后
// 脚底下多高：中排那几门炮站的台子，城墙几级搭到哪儿看 walltop.js
export const floorY = (x, z) => x > -188 && x < -88 && z > Top.lo && z < Top.hi ? 21 : 0;
// 后排是麻袋坑，口朝后；进出、穿过去都从坑和坑之间走
const GAP = [.53, .07, -.39, -.85], back = p => Top.pits && p[0] < -204 && p[1] > -1.3 && p[1] < 1; export const way = (a, b) => { const A = back(a), B = back(b); if (!A && !B) return [b]; const o = [], g = GAP.reduce((m, v) => Math.abs(v - a[1]) + Math.abs(v - b[1]) < Math.abs(m - a[1]) + Math.abs(m - b[1]) ? v : m); if (A && a[0] > -284) o.push([-290, a[1]]); if (A !== B) o.push(...(A ? [[-290, g], [-203, g]] : [[-203, g], [-290, g]])); if (B && b[0] > -284) o.push([-290, b[1]]); o.push(b); return o; };
// 瞄到这个角度该用第几格、还差多少（剩下的靠整只歪一点补上）
const cell = (k, aim) => { const [a, b, n] = AIMS[k], u = clamp(Math.round((-aim - a) / (b - a) * (n - 1)), 0, n - 1); return [u, clamp(aim + a + (b - a) * u / (n - 1), -.3, .3)]; };
// 岗位上不归鼠拿着的东西：[图, 横, 竖, 转, 红不红]。held：鼠正拿着枪；worn：头盔在头上
export function gear(s, held, worn) {
  const G = s.G, id = s.g, P = MUZ[id], o = [], k = G?.kind; if (!P) return o;
  if (P.p) { const q = -(k === 'hmg' ? 1.7 : 2.4) * s.rec, c = Math.cos(s.aim), n = Math.sin(s.aim); o.push([id + 'b', 0, 0, 0], [id + 'g', P.p[0] * RK + c * q, P.p[1] * RK + n * q, s.aim, s.heat]); if (k === 'cram' && !held) o.push(['aaboxb', 0, 0, 0]); }
  else if (k === 'mortar' || k === 'clip') o.push([id + 'b', 0, -1.4 * s.rec, 0]); else if (!held) o.push([id + 'r', 0, 0, 0]);
  if (!worn) o.push([`hat${G.hat}h`, k === 'fire' || k === 'stick' || k === 'lob' || k === 'rg' || k === 'tube' ? -7 : 0, 0, 0]); return o;
}
// frame 已替枪位决定是否打盹、缩头或空手站着。只认这些整组格名，避免把递弹、持枪待机当作空手。
const rests={idle:'idle',hold:'idle',look:'look',wash:'wash',eat:'eat',dine:'dine',nap:'nap',cheer:'cheer',dig:'dig',duck:'duck',stand:'stand',w:'cookw',s:'serve'};
export function wallRest(m,key,held) {
  if (m.i===-1 && key.startsWith('x.bos1s')) return 'idle';
  const post=m.act==='post', tag=post && /^\w+\.(nap|duck|stand)\d+$/.exec(key);
  const act=post ? tag && tag[1] : !held && rests[m.act];
  if (act==='nap' && Math.abs(m.x-NEST[0])<16 && Math.abs(m.z-NEST[1])<.04) return 'sleep';
  return act;
}
// 塔顶的自己：跟墙头的鼠用同一套取帧，名字用 y 那套（tools/paint/me.py），白天坐着歇的用 x.bos1s
export const ME_ = { i: -1, act: 'post', t: 0, idle: 0, c: 0, frame(sim, dt) { const s = sim.my, G = s.G, day = sim.phase !== 'night'; this.t += dt; this.idle = s.fire || s.on ? 0 : this.idle + dt; if (s.rec > .9) this.c = 0; else this.c = Math.min(1, this.c + dt * Math.max(G.rpm, 20) / 60); const br = (this.t * .45 % 1 * 2) | 0; if (day && (this.t / 7 | 0) % 3 === 1) return [`x.bos1s${br}`, false, 0]; const q = Mate.prototype.frame.call({ i: -1, who: 'y', kin: () => 'y', act: 'post', dir: 1, wk: 0, t: this.t, idle: this.idle }, { phase: sim.phase, slots: { [-1]: { ...s, cyc: this.c, dz: 0, pin: 0, dir: 1, mv: 0 } } }); return q; } };
// 拿着走的家伙是哪一种（端枪走路的图按这个分）；重武器留在墙上，空手走
const CARRY = { smg: 's', shot: 's', pistol: 's', lmg: 'm', gren: 'g', rifle: 'r', snip: 'r' };
export class Mate {
  rat(s) { return s.du && !s.tmp ? null : s.r; }        // 一只管两门炮的，第二门那儿没有鼠
  constructor(i) { this.i = i; this.x = -300; this.z = .4; this.dir = 1; this.q = []; this.act = 'post'; this.t = R() * 9; this.wk = R(); this.idle = 0; this.sp = 46; this.joy = 0; this.dy = 0; this.h = 0; this.coat = -1; }
  kin(s) { const r = this.rat(s); return this.old || !r ? this.who || 'x' : r.core || 'x'; }        // 点点、奶油用自己的图，别的都用 x 上毛色
  post(s) { return [s.x, s.z]; }
  go(x, z, then) { let a = [this.x, this.z]; for (const c of this.q) if (c.go) a = [c.x, c.z]; for (const p of way(a, [x, z])) this.q.push({ go: 1, x: p[0], z: p[1] }); if (then) this.q.push(then); return this; }
  day(sim, all) { // 白天的打算：每次不一样
    const s = sim.slots[this.i]; this.q.length = 0; const u = R(), dd = all.find(m => m.who === 'dd' && m.act !== 'gone'), nap = { do: 'nap', t: 99 }, home = () => this.go(...this.post(s), { ...nap });
    this.who = this.kin(s);
    this.q.push({ do: 'idle', t: rr(.3, 1.4) });
    if (s.row === 'tower' || (this.who === 'x' && R() < .55)) { this.q.push(u < .4 ? { do: 'look', t: rr(2, 5) } : { do: 'wash', t: rr(2, 4) }, { ...nap }); return; }      // 塔顶那只不下来；别的也不会一窝蜂地乱走
    if (this.who === 'dd') {
      if (u < .4) { this.go(rr(-76, -64), rr(.2, .8), { do: 'look', t: rr(1.6, 3) }); if (R() < .6) this.go(rr(-84, -66), rr(.3, .95), { do: 'dig', t: rr(.8, 1.6) }); home(); }
      else if (u < .7) this.go(NEST[0] - 3, NEST[1] + .004, nap);
      else { this.q.push({ do: 'wash', t: rr(2, 3.6) }); home(); }
    } else if (this.who === 'ny' && dd) {
      if (u < .36) { this.go(BOWL[0] - 15, BOWL[1], { do: 'eat', t: rr(3, 5) }); this.q.push({ do: 'near', to: dd }); }
      else if (u < .64) { this.go(NEST[0] + 12, NEST[1] - .02, { do: 'dig', t: rr(2, 3.4) }); if (R() < .6) this.go(NEST[0] + 2, NEST[1] - .004, nap); else this.q.push({ do: 'near', to: dd }); }
      else this.q.push({ do: 'near', to: dd }, { do: 'wash', t: 2.4 });
      this.q.push(nap);
    } else { if (u < .35) this.q.push({ do: 'wash', t: rr(2, 4) }); else if (u < .55) this.go(BOWL[0] + 14 + 7 * (this.i % 3), BOWL[1] + .05 * (this.i % 4 - 1), { do: 'eat', t: rr(2, 4) }); else if (u < .8) this.go(rr(-78, -62), clamp(s.z + rr(-.1, .1), -1.2, .96), { do: 'look', t: rr(2, 4) }); home(); }
  }
  // 炊事员递过来一碗：手上的事放下，先吃。奶油吃完去找炊事员再要，点点闷头吃自己的
  meal(sim) { const s = sim.slots[this.i], w = this.who; if (!this.rat(s) || this.act === 'gone' || this.joy > 0 || s.on) return; const e = { do: 'dine', t: w === 'ny' ? rr(4, 5.5) : w === 'dd' ? rr(6, 8) : rr(4.5, 7.5) }, k = this.q.findIndex(q => !q.go && !q.sp && !q.climb); if (k === 0) this.q[0].on = 0; this.q.splice(k < 0 ? this.q.length : k, 0, e); this.more = w === 'ny' && R() < .85 ? 1 : 0; }
  back(sim) { this.old = 0; this.q.length = 0; this.joy = 0; const s = sim.slots[this.i]; if (this.dy < 0) { const y = this.dy; this.climbUp(s, 0, 150, 'post'); this.dy = y; return; } const d = Math.abs(this.x - s.x) + Math.abs(this.z - s.z) * SHY; this.sp = Math.max(rr(108, 126), d / 2.6); if (s.row !== 'tower') this.go(...this.post(s)); this.q.push({ do: 'post', t: 1e9 }); }
  // 离岗（集结散了、调去别处，12-27 她要的“走下城墙的动画”）：原地等轮到自己，拿着家伙走到梯子，一只跟一只下去。受了伤的照旧跑
  leave(s, wait = 0) { this.more = 0; const n = this.q.length; if (n > 1 && this.q[n - 1].do === 'gone') return; if (this.act === 'gone' || s.row === 'tower' || this.dy < 0) return this.flee(s); this.old = this.joy = 0; this.q = [{ do: 'hold', t: wait }, { sp: rr(70, 79) }]; this.go(...LADDER, { climb: -1 }); this.q.push({ do: 'gone', t: 1e9 }); this.act = 'hold'; this.dir = 1; this.cy = 1; }
  flee(s) { this.old = this.cy = 0; this.q.length = 0; this.joy = 0; if (this.act === 'gone') { this.q.push({ do: 'gone', t: 1e9 }); return; } if (!s.g) this.act = s.row === 'tower' ? 'gone' : 'run'; if (s.row === 'tower') { this.q.push({ do: this.rat(s) ? 'duck' : 'gone', t: 1e9 }); return; } if (this.dy < 0) { this.q.push({ climb: -1 }, { do: 'gone', t: 1e9 }); return; } this.sp = rr(175, 225); this.go(...LADDER, { climb: -1 }); this.q.push({ do: 'gone', t: 1e9 }); }
  // 换班：原来那只先从梯子下去，换的那只再上来，接着干自己白天的事
  swap(s, wait) { if (s.row === 'tower' || this.dy < 0 || this.act === 'gone' ) { this.old = 0; return; } const rest = this.q; this.q = []; this.old = 1; this.q.push({ do: 'idle', t: wait }, { sp: rr(82, 104) }); this.go(...LADDER, { climb: -1 }); this.q.push({ do: 'gone', t: .5, seat: 1 }, { climb: 1 }, { sp: rr(82, 104) }); this.go(...this.post(s)); this.q.push(...rest); }
  // 刚打开游戏，还没动的时候
  seat(s) { const r = this.rat(s); if (r) { this.coat = r.coat; this.actorId = r.id; } }
  // 拎上来放下的：落在哪儿就从哪儿走到位。原来那个位置上的直接撤掉，不再走梯子
  land(s, p) { this.old = this.cy = 0; this.seat(s); this.who = this.kin(s); this.q.length = 0; this.joy = this.dy = this.h = 0; [this.x, this.z] = this.post(s); if (s.row === 'tower') this.h = s.y; this.q.push({ do: 'idle', t: .5 }, { do: 'post', t: 1e9 }); }
  vanish() { this.q.length = 0; this.q.push({ do: 'gone', t: 1e9 }); this.act = 'gone'; this.actorId = 0; }
  // 从墙外翻上来的（开局的点点）：站稳了先洗把脸，再到自己的位置上
  vault(s, z) { this.old = 0; this.seat(s); this.who = this.kin(s); this.q.length = 0; this.joy = this.dy = this.h = 0; this.x = -12; this.z = z; this.q.push({ sp: 104 }); this.go(...this.post(s)); this.q.push({ do: 'wash', t: 2.1 }, { do: 'post', t: 1e9 }); }
  // 装填手直接过来顶上：从炮边上走到枪后头。w：原来那只受了伤，自己跑下去（借装填手那个位置画）
  shift(h, s, w) { const { x, z, h: y } = h, me = [this.x, this.z, this.h, this.coat, this.who, this.actorId]; if (w && this.act !== 'gone' && !(this.dy < 0)) { h.old = h.dy = h.joy = 0; [h.x, h.z, h.h, h.coat, h.who, h.actorId] = me; h.act = 'run'; h.flee(s); } else { h.q.length = 0; h.q.push({ do: 'gone', t: 1e9 }); h.act = 'gone'; } this.old = this.dy = this.joy = 0; this.seat(s); this.who = this.kin(s); this.x = x; this.z = z; this.h = y; this.act = 'run'; this.q.length = 0; this.q.push({ sp: 150 }); this.go(...this.post(s)); this.q.push({ do: 'post', t: 1e9 }); if (!h.rat(s)) return; if (h.act === 'gone') return h.climbUp(s, .6, 150, 'post'); h.old = 1; h.q.pop(); h.q.push({ do: 'gone', t: .5, seat: 1 }, { climb: 1 }, { sp: 150 }); h.go(...h.post(s)); h.q.push({ do: 'post', t: 1e9 }); }        // 最后那段：又有装填手补上来了，等受伤的下去再爬上来
  // 墙上直接调岗，沿用离开旧岗位的本人，避免他还没下梯子就又爬上来。
  takePost(sim, all, wait, sp) {
    const s = sim.slots[this.i], r = this.rat(s);
    if (!r) return;
    const from = all.find(m => m !== this && m.actorId === r.id && m.act !== 'gone' && !m.rat(sim.slots[m.i]));
    if (!from) return this.climbUp(s,wait,sp,'post');
    from.act = 'gone';
    from.q = [{do:'gone',t:1e9}];
    if (s.row === 'tower' || sim.slots[from.i].row === 'tower' || from.dy < 0) {
      this.climbUp(s,wait,sp,'post');
      if (s.row !== 'tower' && from.dy < 0) this.dy = from.dy;
      return;
    }
    this.old = this.cy = this.more = this.joy = this.dy = 0;
    this.seat(s);
    this.who = this.kin(s);
    this.x = from.x; this.z = from.z; this.h = from.h; this.wk = from.wk;
    this.act = 'run'; this.sp = sp; this.q = [];
    this.go(...this.post(s),{do:'post',t:1e9});
  }
  climbUp(s, wait, sp, act) { this.old = this.cy = 0; this.seat(s); this.who = this.kin(s); this.q.length = 0; this.joy = 0; this.h = 0; if (s.row === 'tower') { [this.x, this.z] = this.post(s); this.dy = 0; this.h = s.y; this.q.push({ do: act, t: 1e9 }); return; } [this.x, this.z] = LADDER; this.dy = -DEEP; this.q.push({ do: 'gone', t: wait }, { climb: 1 }, { sp }); this.go(...this.post(s)); this.q.push({ do: act, t: 1e9 }); }
  update(dt, sim) {
    this.t += dt; const s = sim.slots[this.i]; if (s.G) this.K = { hat: s.G.hat, id: s.g, c: CARRY[clsOf(s.g)] || '', i: ['rifle', 'lmg', 'snipe'].includes(s.G.kind) }; if (this.rat(s)) { if (!this.old) this.seat(s); } else if (this.act !== 'gone' && (!this.q.length || this.act === 'post')) this.flee(s); const c = this.q[0]; this.who = this.kin(s); if (s.row === 'tower') this.h = s.y; else this.h += (floorY(this.x, this.z) - this.h) * Math.min(1, dt * 16);
    if (this.joy > 0) { this.joy -= dt; this.act = 'cheer'; this.dir = 1; return; }
    if (!c) this.act = 'post';
    else if (c.sp) { this.sp = c.sp; this.q.shift(); return; }
    else if (c.climb) { this.act = 'run'; this.dir = 1; this.wk += dt * 2.4; this.dy = clamp(this.dy + c.climb * 130 * dt, -DEEP, 0); if (this.dy === (c.climb > 0 ? 0 : -DEEP)) this.q.shift(); }
    else if (c.go) { const dx = c.x - this.x, dz = (c.z - this.z) * SHY, d = Math.hypot(dx + dz * .47, dz), st = this.sp * dt; this.act = this.sp > 80 ? 'run' : 'walk'; if (d <= st + .3) { this.x = c.x; this.z = c.z; this.q.shift(); if (!this.q[0]?.go) this.sp = 46; } else { const k = st / d, vx = dx + dz * .47; this.x += dx * k; this.z += (c.z - this.z) * k; if (Math.abs(vx) > 3) this.dir = vx < 0 ? -1 : 1; this.wk += st / (this.act === 'run' ? RUN : WALK); } }
    else { if (c.do === 'near') { const o = c.to, up = floorY(o.x, o.z); this.q.shift(); const q = this.q; this.q = []; this.go(clamp(o.x - 20 - 14 * R(), up ? -180 : -276, -34), clamp(o.z - .06, -1.24, .97), { do: R() < .5 ? 'nap' : 'idle', t: rr(4, 8) }); this.q.push(...q); return; }
      if (!c.on) { c.on = 1; this.t0 = this.t; if (c.seat) this.old = 0; if (c.do === 'post' || c.do === 'look') this.dir = 1; if (c.do === 'eat') this.dir = this.x < BOWL[0] ? 1 : -1; } this.act = c.do; if (this.t - this.t0 > c.t) this.q.shift(); }
    if (this.act === 'post') { this.dir = 1; const [px, pz] = this.post(s); if (s.mv) this.wk += Math.abs(pz - this.z) * SHY / WALK; this.x += (px - this.x) * .2; this.z += (pz - this.z) * .2; if (Math.abs(px - this.x) < 2) this.h = s.y; }
    if (s.on || (s.type === 'mortar' && s.cyc < .9 && s.cyc > 0) || s.rl > 0) this.idle = 0; else this.idle += dt;
  }
  // 现在该用哪一格：[名字, 翻不翻, 歪多少, 枪在手里吗, 头盔戴着吗]
  frame(sim) {
    const s = sim.slots[this.i], w = this.who = this.kin(s), lf = this.dir < 0, two = w === 'dd' || w === 'ny', T = this.t, br = (n, sp) => ((T * sp % 1) * n) | 0, G = s.G || {}, id = s.g, K = G.kind, hat = G.hat ?? this.K?.hat ?? 0;
    const D = (nm, k) => [`${w}.${nm}${lf && two ? 'L' : ''}${k}`, lf];
    if (this.cy && this.K?.c && (this.act === 'walk' || this.act === 'run' || this.act === 'hold')) return this.act === 'hold' && this.K.i ? [`${w}.${this.K.id}i${br(2, .45)}`, false, 0, true, true] : [`x.sq${Math.max(1, hat)}${this.K.c}${this.act === 'hold' ? 0 : ((this.wk % 1) * 8) | 0}`, lf, 0, true, true];
    switch (this.act) {
      case 'gone': return ['', false];
      case 'hold': return D('idle', br(4, .5));
      case 'walk': return D('walk', ((this.wk % 1) * 8) | 0);
      case 'run': return D('run', ((this.wk % 1) * 8) | 0);
      case 'nap': return D('nap', [0, 1, 2, 1, 0, 3][br(6, .28)]);
      case 'idle': return D('idle', br(4, .5));
      case 'look': return [`${w}.look${br(4, .35)}`, false];
      case 'wash': return [`${w}.wash${br(6, 1.7)}`, false];
      case 'cheer': return [`${w}.cheer${br(6, 1.9)}`, false];
      case 'dine': return [`${w}.dine${br(4, 1.5)}`, false];
      case 'eat': return w === 'ny' && lf ? [`ny.eatL${br(4, 2.2)}`, true] : [`${w}.eat${br(4, 2.2)}`, lf];
      case 'dig': return two ? w === 'ny' && lf ? [`ny.digL${br(6, 1.8)}`, true] : [`${w}.dig${br(6, 1.8)}`, lf] : D('idle', br(4, .5));
      case 'duck': return [`${w}.duck${hat}${br(2, 3)}`, false, 0, false, true];
    }
    // 在岗位上
    if (this.j !== undefined) return this.hand(s, sim);
    if (s.mv && s.lt) return [`x.sq${Math.max(1, hat)}${{ smg: 's', shot: 's', pistol: 's', lmg: 'm', gren: 'g' }[clsOf(id)] || 'r'}${((this.wk % 1) * 8) | 0}`, s.md < 0, 0, true, true];        // 换个地方打：端着枪走过去
    if (s.dz > 0) return [`${w}.nap${[0, 1, 2, 1, 0, 3][br(6, .28)]}`, false];        // 熬夜，守着守着睡着了
    if (s.pin > 0) return [`${w}.duck${hat}${br(2, 4)}`, false, 0, false, true];
    const rest = sim.phase !== 'night' || this.idle > 2.4, low = br(2, .45), fl = s.dir < 0, o = (k, a = 0) => [`${w}.${id}${k}`, fl, fl ? -a : a, true, true], c = s.cyc;
    switch (K) {
      case 'rifle': case 'lmg': case 'snipe': case 'hmg': { if (rest || s.rl > 0) return o('i' + (s.rl > 0 ? br(2, 1.6) : low)); const [k, d] = cell(K, s.aim); return o((s.rec > .5 ? 'r' : 'a') + k, K === 'hmg' ? 0 : d); }
      case 'fire': { const [k, d] = cell('fire', rest ? -.5 : s.aim); return o((s.on && T * 17 & 1 ? 'r' : 'a') + k, d); }
      case 'tube': { const [k, d] = cell('tube', rest ? -.2 : s.aim); return c < .07 ? o('r' + k, d) : c < .5 ? o('x0') : c < .84 ? o('x1') : o('a' + k, d); }
      case 'stick': return o('x' + (rest ? 0 : c < .1 ? 4 : c < .24 ? 5 : c < .44 ? 1 : c < .84 || !s.on ? 0 : c < .95 ? 2 : 3));
      case 'rg': return o('x' + (rest ? 0 : c < .07 ? 1 : c < .32 ? 2 : c < .52 ? 3 : 0));
      case 'lob': return o('x' + (s.rec > .5 ? 1 : G.mag > 1 ? (s.rl > 0 ? 2 : 0) : c > .08 && c < .62 ? 2 : 0), G.ammo[s.am].shot && !rest ? clamp(s.aim - .36, -.4, .1) : 0);      // 霰弹是平着打的，整只往下压
      case 'mortar': { if (rest && this.idle > 1.2) return [`${w}.stand${hat}${low}`, false, 0, true, true]; const k = MO[clamp((c * MO.length) | 0, 0, MO.length - 1)], L = k >= 3 && k <= 6; return [`${w}.mort${hat}m${k}`, L, 0, true, true]; }
      case 'clip': { if (rest && this.idle > 1.2) return [`${w}.stand${hat}${low}`, false, 0, true, true]; return o('x' + (s.rl > 0 ? c < .16 ? 1 : c < .52 ? 2 : c < .9 ? 3 : 0 : s.rec > .3 ? 1 : 0)); }
      // 步兵炮：看瞄具、开炮（缩头捂耳朵）、弯腰抱炮弹、往炮尾塞
      case 'gun': { if (rest && this.idle > 1.2) return [`${w}.stand${hat}${low}`, false, 0, true, true]; if (G.mag > 1) return o('x' + (s.rl > 0 ? 2 + (c * G.mag * 2 & 1) : s.rec > .25 ? 1 : 0)); return o('x' + (c < .12 ? 1 : c < .5 ? 2 : c < .86 ? 3 : 0)); }
      case 'aa1': { const [k] = cell('aa1', s.aim); return o((s.rec > .5 ? 'r' : 'a') + k); }
      default: return o('w' + (K === 'cram' ? br(3, s.on ? 1.6 : .5) : Math.floor(((s.aim * 5) % 3 + 3) % 3)));
    }
  }
}

// 装填手：站在炮边上，照着这门炮这会儿在干什么递弹链、送弹匣、抱炮弹。站哪：[离射手多远, 往近处挪多少]
const SPOT = { hmg: [[11, -.078]], aa: [[-24, -.085], [-20, .10]], aamg: [[-24, -.085], [-20, .10]], mortar: [[-23, -.05], [-25, .06]], ig: [[-27, -.085], [-31, .08]] };
export class Hand extends Mate {
  constructor(i, j, legacy=false) { super(i); this.legacy=legacy; this.j = j; this.o = R(); }
  rat(s) { return s.lds[this.j]; }
  post(s) {
    const spot=crewSpot(s,this);
    if(spot){
      const dz=spot[1]*RK/SHY,dir=s.main?1:s.dir||1;
      return [s.x+dir*spot[0]*RK-dz*SHX,s.z+dz];
    }
    const [x, z] = (SPOT[(s.main?.G || s.G)?.kind === 'hmg' ? 'hmg' : s.main?.G.line || s.type] || SPOT.hmg)[this.j] || [-20, .05]; return [s.x + x, s.z + z]; }
  hand(s, sim) {
    const G = s.main?.G || s.G, h = G.hat, p = G.hold, T = this.t, br = (n, sp) => ((T * sp % 1) * n) | 0, o = k => [`x.ld${p}${h}${k}`, false, 0, false, true]; if (s.pin > 0) return [`x.duck${h}${br(2, 4)}`, false, 0, false, true];
    const rest = sim.phase !== 'night' || this.idle > 2.4;
    if (p === 'belt') return o(s.rl > 0 ? (T * 1.5 + this.o) % 1 < .45 ? 2 : 3 : s.on && !rest ? br(2, 5) : 0);
    if (rest) return [`x.stand${h}${br(2, .45)}`, false, 0, false, true];
    // 送炮弹的跟着炮的节奏；两名错开半拍
    if (p === 'shell') { const c = (s.cyc + (this.j ? .5 : 0)) % 1; return o(c < .1 ? 4 : c < .3 ? 1 : c < .45 ? 2 : c < .7 ? 0 : c < .92 ? 3 : 4); }
    const q = s.rl > 0 ? (T * .8 + this.o) % 1 : s.on ? (T * .42 + this.o + this.j * .5) % 1 : .2; return o(q < .3 ? 0 : q < .48 ? 1 : q < .64 ? 2 : q < .86 ? 3 : 4);
  }
}
