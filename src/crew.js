// 墙头的动作、行走路线和岗位装备。姿势由骨骼播放器按游戏时钟求出。
import { crewSpot } from './rig-actions/crew-spots.js';
import { clamp } from './core.js';
import { SHX, SHY, RK } from './sim.js';
import { MUZ } from './muzzle.js'; import { Top, NEST, BOWL } from './walltop.js'; import { Floor } from './wallpath.js'; import { clsOf } from './goods.js';
const R = Math.random, rr = (a, b) => a + (b - a) * R();
export const LADDER = [-306, .405], DEEP = 62;   // 墙后头的梯子；下到 DEEP 就整只藏到墙后面了
const WALK = 52 * RK, RUN = 84 * RK;
// 脚底下多高：中排那几门炮站的台子，城墙几级搭到哪儿看 walltop.js；上台子的三级踏板；翻过梯子头；点点的床也垫高一点
export const floorY = (x, z) => x < -299 && Math.abs(z - LADDER[1]) < .06 ? 11 : Math.abs(x - NEST[0]) < 24 && Math.abs(z - NEST[1]) < .05 ? 8 : x > -188 && x < -88 && z > Top.lo && z < Top.hi ? 21 : x > -205 && x <= -188 && Top.hi > -9 && Math.abs(z - .07) < .075 ? 5 + 5 * Math.floor((x + 205) / 5.7) : 0;
// 岗位上不归鼠拿着的东西：[图, 横, 竖, 转, 红不红]。held：鼠正拿着枪；worn：头盔在头上
const rests={idle:'idle',hold:'idle',look:'look',wash:'wash',eat:'eat',dine:'dine',nap:'nap',cheer:'cheer',dig:'dig',duck:'duck',stand:'stand',w:'cookw',s:'serve'};
// 位置和后坐由场景、离线核对图共用，一门炮用完这份暂存表再算下一门。
export function piece(o,name,x=0,y=0,a=0,h=0) {
  const i=o.length,pool=o.pool??=[],v=pool[i]??=[];
  v[0]=name;v[1]=x;v[2]=y;v[3]=a;v[4]=h;o.push(v);
}
export function gear(s,held,worn,o=[]) {
  o.length=0;
  const G=s.G,id=s.g,P=MUZ[id],k=G?.kind;
  if(!P)return o;
  if(P.p){
    const q=-(k==='hmg'?1.7:2.4)*s.rec;
    piece(o,id+'b');piece(o,id+'g',P.p[0]*RK+Math.cos(s.aim)*q,P.p[1]*RK+Math.sin(s.aim)*q,s.aim,s.heat);
    if(k==='cram'&&!held)piece(o,'aaboxb');
  }else if(k==='mortar'||k==='clip')piece(o,id+'b',0,-1.4*s.rec);
  else if(!held)piece(o,id+'r');
  if(!worn)piece(o,'hat'+G.hat+'h',k==='fire'||k==='stick'||k==='lob'||k==='rg'||k==='tube'?-7:0);
  return o;
}
export function wallRest(m,key,held) {
  const act=m.act==='post'?key:!held&&rests[m.act];
  if (act==='nap' && Math.abs(m.x-NEST[0])<16 && Math.abs(m.z-NEST[1])<.04) return 'sleep';
  return act;
}
const seated={mortar:1,clip:1,gun:1},front={look:1,wash:1,cheer:1,dine:1,duck:1,gone:1};
function action(m,rest,flip=false,held=false,worn=held){
  const a=m.motion??=[];
  a[0]=rest;a[1]=flip;a[2]=held;a[3]=worn;
  return a;
}
export const ME_={i:-1,act:'post',t:0,idle:0,action(sim,dt){
  const s=sim.my,day=sim.phase!=='night';
  this.t+=dt;this.idle=s.fire||s.on?0:this.idle+dt;
  const sit=day&&(this.t/7|0)%3===1;
  return action(this,sit?'idle':seated[s.G.kind]&&this.idle>(day?1.2:2.4)?'stand':null,false,true);
}};
// 重武器留在墙上，空手走。
const CARRY = { smg: 's', shot: 's', pistol: 's', lmg: 'm', gren: 'g', rifle: 'r', snip: 'r' };
export class Mate {
  rat(s) { return s.du && !s.tmp ? null : s.r; }        // 一只管两门炮的，第二门那儿没有鼠
  constructor(i) { this.i = i; this.x = -300; this.z = .4; this.dir = 1; this.q = []; this.act = 'post'; this.t = R() * 9; this.wk = R(); this.idle = 0; this.sp = 46; this.joy = 0; this.dy = 0; this.h = this.px = this.pz = this.still = this.late = 0; this.coat = -1; }
  kin(s) { const r = this.rat(s); return this.old || !r ? this.who || 'x' : r.core || 'x'; }        // 点点、奶油用自己的图，别的都用 x 上毛色
  post(s) { return [s.x, s.z]; }
  go(x, z, then) { this.q.push({ go: 1, way: 1, x, z }); if (then) this.q.push(then); return this; }
  day(sim, all) { // 白天的打算：每次不一样
    const s = sim.slots[this.i]; this.q.length = 0; const u = R(), dd = all.find(m => m.who === 'dd' && m.act !== 'gone'), nap = { do: 'nap', t: 99 }, home = () => this.go(...this.post(s), { ...nap }), low = sim.wall < 4;        // 城墙 4 级以前，小房子和床在画面下头，先不过去
    this.who = this.kin(s);
    this.q.push({ do: 'idle', t: rr(.3, 1.4) });
    if (s.row === 'tower' || (this.who === 'x' && R() < .55)) { this.q.push(u < .4 ? { do: 'look', t: rr(2, 5) } : { do: 'wash', t: rr(2, 4) }, { ...nap }); return; }      // 塔顶那只不下来；别的也不会一窝蜂地乱走
    if (this.who === 'dd') {
      if (u < .4) { this.go(...Floor.free(rr(-76, -64), rr(.2, .8)), { do: 'look', t: rr(1.6, 3) }); if (R() < .6) this.go(...Floor.free(rr(-84, -66), rr(.3, .95)), { do: 'dig', t: rr(.8, 1.6) }); home(); }
      else if (u < .7 && !low) this.go(NEST[0] - 3, NEST[1] + .004, nap);
      else { this.q.push({ do: 'wash', t: rr(2, 3.6) }); home(); }
    } else if (this.who === 'ny' && dd) {
      if (u < .36 && !low) { this.go(BOWL[0] - 15, BOWL[1], { do: 'eat', t: rr(3, 5) }); this.q.push({ do: 'near', to: dd }); }
      else if (u < .64 && !low) { this.go(NEST[0] - 8, NEST[1] - .02, { do: 'dig', t: rr(2, 3.4) }); if (R() < .6) this.go(NEST[0] + 2, NEST[1] - .004, nap); else this.q.push({ do: 'near', to: dd }); }
      else this.q.push({ do: 'near', to: dd }, { do: 'wash', t: 2.4 });
      this.q.push(nap);
    } else { if (u < .35) this.q.push({ do: 'wash', t: rr(2, 4) }); else if (u < .55 && !low) this.go(...Floor.free(BOWL[0] - 15 - 9 * (this.i % 3), BOWL[1] - .008 * (this.i % 3)), { do: 'eat', t: rr(2, 4) }); else if (u < .8) this.go(...Floor.free(rr(-78, -62), clamp(s.z + rr(-.1, .1), -1.2, .96)), { do: 'look', t: rr(2, 4) }); home(); }
  }
  // 已经在岗位上：拿好家伙，不走开
  stand(s) { this.old = 0; this.who = this.kin(s); this.act = 'post'; this.q = [{ do: 'post', t: 1e9 }]; }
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
    // 刚下岗又回到原岗位：人还在墙上就转身走回去，在梯子上就掉头爬上来
    if (this.actorId === r.id && this.act !== 'gone' && s.row !== 'tower') {
      const dy = this.dy;
      this.old = this.cy = this.more = this.joy = 0;
      this.seat(s);
      this.who = this.kin(s);
      this.q = [];
      if (dy < 0) this.q.push({climb:1});
      this.q.push({sp});
      this.go(...this.post(s),{do:'post',t:1e9});
      return;
    }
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
  // 人真站到枪后面了没有。枪能不能响、丧尸够不够得着他，都等这一个（fire.js 的 arr），不另外估他要走几秒
  here(s) { const [x, z] = this.post(s); return this.act === 'post' && Math.abs(this.x - x) < 14 && Math.abs(this.z - z) * SHY < 14; }
  // 直接站过去
  settle(sim) { const s = sim.slots[this.i]; [this.x, this.z] = this.post(s); this.dy = this.joy = this.late = 0; this.h = s.y; this.sp = 46; if (this.rat(s)) { this.seat(s); this.stand(s); } else this.vanish(); }
  // 不绕了，前头这一路直直走过去，挡着的东西穿过去就行（2027-01-02 她定的：“如果卡住来不了, 就直接穿过卡住的物体就行了”）
  through() { let n = 0, e = null; while (this.q[n]?.go) e = this.q[n++]; if (e) this.q.splice(0, n, { go: 1, x: e.x, z: e.z }); }
  // 该走却一秒没挪窝：穿过去；还不动就是走路本身坏了，直接到那儿
  stuck(dt) { const c = this.q[0]; if (!c?.go || this.joy > 0 || Math.hypot(this.x - this.px, (this.z - this.pz) * SHY) > .2) { this.still = 0; this.px = this.x; this.pz = this.z; return; } if ((this.still += dt) > 1) this.through(); if (this.still > 2) { const e = this.q.shift(); this.x = e.x; this.z = e.z; this.still = 0; } }
  // 夜里该在岗的：没到位就不许开火；忘了回来的叫回来；五秒还没到（平时三秒多）就抄直线跑过去，九秒还没到直接站过去
  duty(dt, sim) {
    const s = sim.slots[this.i], r = this.rat(s); if (!r || sim.phase !== 'night') { this.late = 0; if (r && sim.phase === 'dawn' && this.j === undefined && this.act !== 'post') this.hold(sim, s, .5); return; }        // 天亮放下枪欢呼了，枪也就停了
    if (this.here(s)) { if (this.late && this.j === undefined) this.hold(sim, s, 0); this.late = 0; return; }
    if (this.j === undefined) this.hold(sim, s, .5);
    const c = this.q[0]; if (c?.do === 'gone' && c.t < 1e8) { this.late ||= .01; return; }        // 还在从营地过来
    if (this.q[this.q.length - 1]?.do !== 'post') this.act === 'gone' ? this.climbUp(s, 0, 150, 'post') : this.back(sim);
    if ((this.late = (this.late || 0) + dt) > 9) this.settle(sim); else if (this.late > 5 && c?.go) { this.through(); this.sp = Math.max(this.sp || 0, 180); }
  }
  // 一只管两门炮的，两门一起等他
  hold(sim, s, t) { for (const q of s.r ? sim.slots : [s]) if (q.r === s.r && q.g) q.arr = t ? Math.max(q.arr || 0, t) : 0; }
  update(dt, sim) { if (!Number.isFinite(this.x + this.z + this.dy + this.h)) this.settle(sim); this.move(dt, sim); this.stuck(dt); this.duty(dt, sim); }
  move(dt, sim) {
    this.t += dt; const s = sim.slots[this.i]; if (s.G) this.K = { hat: s.G.hat, id: s.g, c: CARRY[clsOf(s.g)] || '', i: ['rifle', 'lmg', 'snipe'].includes(s.G.kind) }; if (this.rat(s)) { if (!this.old) this.seat(s); } else if (this.act !== 'gone' && (!this.q.length || this.act === 'post')) this.flee(s); const c = this.q[0]; this.who = this.kin(s); if (s.row === 'tower') this.h = s.y; else this.h += (floorY(this.x, this.z) - this.h) * Math.min(1, dt * 16);
    if (this.joy > 0) { this.joy -= dt; this.act = 'cheer'; this.dir = 1; return; }
    if (!c) this.act = 'post';
    else if (c.sp) { this.sp = c.sp; this.q.shift(); return; }
    else if (c.climb) { this.act = 'run'; this.dir = 1; this.wk += dt * 2.4; this.dy = clamp(this.dy + c.climb * 130 * dt, -DEEP, 0); if (this.dy === (c.climb > 0 ? 0 : -DEEP)) this.q.shift(); }
    else if (c.way) { if (!Floor.turn()) return; this.q.splice(0, 1, ...Floor.way([this.x, this.z], [c.x, c.z]).map(p => ({ go: 1, x: p[0], z: p[1] }))); }
    else if (c.go) { const dx = c.x - this.x, dz = (c.z - this.z) * SHY, d = Math.hypot(dx + dz * .47, dz), st = this.sp * dt; this.act = this.sp > 80 ? 'run' : 'walk'; if (d <= st + .3) { this.x = c.x; this.z = c.z; this.q.shift(); if (!this.q[0]?.go) this.sp = 46; } else { const k = st / d, vx = dx + dz * .47; this.x += dx * k; this.z += (c.z - this.z) * k; if (Math.abs(vx) > 3) this.dir = vx < 0 ? -1 : 1; this.wk += st / (this.act === 'run' ? RUN : WALK); } }
    else { if (c.do === 'near') { const o = c.to, up = floorY(o.x, o.z); this.q.shift(); const q = this.q; this.q = []; this.go(...Floor.free(clamp(o.x - 20 - 14 * R(), up ? -180 : -276, -34), clamp(o.z - .06, -1.72, .97)), { do: R() < .5 ? 'nap' : 'idle', t: rr(4, 8) }); this.q.push(...q); return; }
      if (!c.on) { c.on = 1; this.t0 = this.t; if (c.seat) this.old = 0; if (c.do === 'post' || c.do === 'look') this.dir = 1; if (c.do === 'eat') this.dir = this.x < BOWL[0] ? 1 : -1; } this.act = c.do; if (this.t - this.t0 > c.t) this.q.shift(); }
    if (this.act === 'post') { this.dir = 1; const [px, pz] = this.post(s); if (s.mv) this.wk += Math.abs(pz - this.z) * SHY / WALK; this.x += (px - this.x) * .2; this.z += (pz - this.z) * .2; if (Math.abs(px - this.x) < 2) this.h = s.y; }
    if (s.on || (s.type === 'mortar' && s.cyc < .9 && s.cyc > 0) || s.rl > 0) this.idle = 0; else this.idle += dt;
  }
  action(sim) {
    const s=sim.slots[this.i],act=this.act,lf=this.dir<0;
    this.who=this.kin(s);
    if(act!=='post'){
      const carry=!!(this.cy&&this.K?.c&&(act==='walk'||act==='run'||act==='hold'));
      return action(this,act,lf&&!front[act]&&!(carry&&act==='hold'&&this.K.i),carry,carry||act==='duck');
    }
    const day=sim.phase!=='night';
    if(this.j!==undefined){
      const stand=(day||this.idle>2.4)&&(s.main?.G||s.G)?.hold!=='belt';
      return action(this,s.pin>0?'duck':stand?'stand':null,false,false,true);
    }
    if(s.mv&&s.lt)return action(this,null,s.md<0,true);
    if(s.dz>0)return action(this,'nap');
    if(s.pin>0)return action(this,'duck',false,false,true);
    const stand=seated[s.G?.kind]&&this.idle>(day?1.2:2.4);
    return action(this,stand?'stand':null,!stand&&s.dir<0,true);
  }
}

// 装填手：站在炮边上，照着这门炮这会儿在干什么递弹链、送弹匣、抱炮弹。站哪：[离射手多远, 往近处挪多少]
const SPOT = { hmg: [[11, -.078]], aa: [[-24, -.085], [-20, .10]], aamg: [[-24, -.085], [-20, .10]], mortar: [[-23, -.05], [-25, .06]], ig: [[-27, -.085], [-31, .08]] };
export class Hand extends Mate {
  constructor(i, j) { super(i); this.j = j; this.o = R(); }
  rat(s) { return s.lds[this.j]; }
  post(s) {
    const spot=crewSpot(s,this);
    if(spot){
      const dz=spot[1]*RK/SHY,dir=s.main?1:s.dir||1;
      return [s.x+dir*spot[0]*RK-dz*SHX,s.z+dz];
    }
    const [x, z] = (SPOT[(s.main?.G || s.G)?.kind === 'hmg' ? 'hmg' : s.main?.G.line || s.type] || SPOT.hmg)[this.j] || [-20, .05]; return [s.x + x, s.z + z]; }
}
