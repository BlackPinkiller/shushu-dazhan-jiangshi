import { DON } from './dam.js';
import { DepthFire } from './arms/navy.js';
import { PowerFire } from './arms/power.js';
import { Stock } from './stock.js';
import { Rats, ORD } from './rats.js';
import { tankCrew, tankNear } from './arms/tank.js';
import { holdFire } from './ordnance.js';
import { spreadLane } from './defense.js';
// 枪炮怎么打，打在身上是什么样。挂在 Sim 上用。数据在 arms.js，单位是真的：一米 22。
// 丧尸 100 血，不随夜数涨。子弹：留在身子里的能量（焦耳）除以 13 是伤害，再看能穿几只。
// 爆炸分两样。冲击波看比例距离 Z = 离炸点几米 / 装药（公斤 TNT）的立方根，地面爆炸的超压：Z 1.25 以内上千千帕，身子当场碎；2.6 以内一百七十千帕往上，断肢、掀飞，活不了；3.6 以内八十千帕，内伤；6.5 以内还有二三十千帕，站不住，往外倒一圈。
// 破片往四面八方飞，前面的身子替后面的挡：小炮弹的破片轻，一个身子就挡住了；大炮弹的又重又快，能穿过去。碎掉的身子不挡。
import { Flight, pathHeight, flightPath, trajectory } from './flight.js';
import { GUN, SEE, BIGAA } from './arms.js';
import { mountLimits, directAngle, lobMin, lobPath, maxRange, fireLimit, throwMin } from './range.js';
import { CLB } from './hold.js'; import { coreFit } from './trade.js';
import { MUZ } from './muzzle.js'; import { heatOf, clsOf, heavy, fallK } from './goods.js'; import { KD } from './foe2.js';
import { LANES, SHX, SHY, DT, MAX, M, NX, NY, NC, X0, CELL, RK, WD, GRAV, GU, rand, rr, clamp, HEAD, ARM, ARMF, LEG, LEGF, HALF } from './base.js';
// 直着打的枪口能压多低、抬多高（往上为正）。抛着打的不看这个
const ARC = { rifle: [-1.12, .82], lmg: [-1.06, .4], snipe: [-.76, .22], fire: [-1.2, .32], tube: [-.95, .28], lob: [-.1, .5] };
const HSX = { 2: .45, 4: .2, 5: .34, 6: .4, 7: .3, 8: .25, 10: .008, 11: .008, 12: .008, 13: .006 };      // 高级丧尸挨一枪爆头掉几成血
const BLAST = new Set(['gren', 'aa', 'ig', 'mortar', 'barrage', 'mine', 'gas', 'air']), GUNS = new Set(['pistol', 'rifle', 'smg', 'lmg', 'hmg', 'snipe', 'aamg']);
const BI = new Int32Array(MAX), BD = new Float32Array(MAX), BO = new Int32Array(MAX), BUK = 80, BC = new Int32Array(BUK + 2), LEFT = new Float32Array(24), HITB = new Int32Array(MAX); let bangN = 0;        // HITB：这一炸已经看过它了
export const areaRound = (G, A) => !!(A.W || A.N || A.shot || A.fire || A.cone || G.line === 'gren' || G.kind === 'fire');
const rear = s => s.row === 'mid' || s.row === 'back' || s.row === 'tank';
const FARS = new Set(['rifle', 'lmg']);        // 远处的多由他们打，跟前的留给手枪、冲锋枪
const Z1 = 1.25, Z2 = 2.6, Z3 = 3.6, Z4 = 6.5;
export const waveR = W => 3 * Math.cbrt(W) * M, fragR = N => Math.min(30 * M, Math.sqrt(N * .5 / (4 * Math.PI * .08)) * M);
// 铁丝网：一道道拦在路上，从近到远整条拉满。升到 5、10、15 级各多一道；一道占 30 宽，挨着排
export const WIREW = 30, wireN = l => l < 5 ? 1 : l < 10 ? 2 : l < 15 ? 3 : 4;
const WIRE = Array.from({ length: 20 }, (_, i) => ({ n: `铁丝网 ${i + 1} 级`, k: wireN(i + 1), slow: +(.36 - .18 * (i / 19) ** .85).toFixed(3), dps: Math.round(8 + 14 * (i / 19) ** 1.4) }));
export const FIELD = {
  wire: { name: '铁丝网', desc: '使经过的丧尸减速，并造成持续伤害', cost: 14, unlock: 2, up: l => 1.2 * 1.36 ** (l - 1), lv: WIRE, more: l => l < 15 ? `升到 ${l < 5 ? 5 : l < 10 ? 10 : 15} 级增加到 ${wireN(l) + 1} 道` : '', line: s => `${s.k} 道，减速 ${Math.round(100 - s.slow * 100)}%，每秒伤害 ${s.dps}` },
  mine: { name: '地雷', desc: '丧尸经过时引爆，自动补充', cost: 26, unlock: 5, lv: [{ n: 'S 型反步兵跳雷', W: .18, N: 360, cd: 11 }, { n: 'M16 反步兵跳雷', W: .52, N: 560, cd: 10 }, { n: 'M18A1 “阔剑”地雷', W: .68, N: 1000, cd: 8 }], line: s => `${s.n}：装药 ${Math.round(s.W * 1000)} 克，${s.cd} 秒补充一次` },
  trench: { name: '燃烧壕', desc: '尸潮到来时点燃，持续灼烧经过的丧尸', cost: 60, unlock: 8, lv: [{ n: '废机油燃烧壕', dps: 18, p: .1 }, { n: '柴油燃烧壕', dps: 24, p: .2 }, { n: '凝固汽油燃烧壕', dps: 32, p: .4 }], line: s => `${s.n}：每秒伤害 ${s.dps}` },
};
const FCOST = [1, 5, 18], FPOS = [1, 1.8, 3, 4.6, 6.4];
// 原木素材的半轴沿纵深方向，先随贴图旋转，再投回地面。尺寸见 tools/scene/logs.py 和 kit.py。
const LOG_DEPTH = 230, LOG_HALF = 85 / (2 * 13);
export function logAxis(L) {
  const a = L.r * LOG_HALF / LOG_DEPTH, c = Math.cos(L.yaw), s = Math.sin(L.yaw);
  const z = a * (SHY*c + SHX*s) / SHY;
  const dx = a * (SHX*c - SHY*s) - z*SHX, dz = z*LOG_DEPTH;
  const half = Math.hypot(dx,dz);
  return {x:dx/half, z:dz/half, half, reach:Math.abs(dx)+L.r, depth:Math.abs(z)};
}

function logTouches(S, i, L, axis) {
  const dx = S.x[i]-L.x, r = S.r[i];
  if (Math.abs(dx) > axis.reach+r) return false;
  const dz = (S.z[i]-L.z)*LOG_DEPTH;
  if (Math.abs(dx*axis.x + dz*axis.z) > axis.half+r) return false;
  const across = dx*axis.z - dz*axis.x;
  const R = L.r+r;
  if (Math.abs(across) > R) return false;
  // 站立时从脚到头检测，倒地后只用物理球，避免滚木从上空经过也命中。
  const bottom = S.y[i], flat = S.st[i] || S.tum[i]>0 || S.fl[i]>0;
  const top = flat ? bottom : bottom + Math.max(0, S.bodyH(i)-2*r);
  const dy = L.y - clamp(L.y,bottom,top);
  return across*across + dy*dy <= R*R;
}

tankCrew(Stock,Rats,heavy,ORD.炮塔位);
// 高速炮弹在同一阻力档内，飞行时间反比于初速，下坠与时间平方成正比。
// 在公共弹道交给画面前同时修正提前量和落点，穿透、遮挡仍由 Flight 判定。
function tankRound(s,G,A,aim,show) {
  if(G.cl!=='tank'||!A.v)return Flight.launchRound.call(this,s,G,A,aim,show);
  const k=trajectory(G,A,0).v/A.v;
  Flight.launchRound.call(this,s,G,A,aim,()=>{
    const q=this.rounds[this.rounds.length-1];
    q.time*=k;q.drop*=k*k;q.miss*=k*k;
    q.x=aim.x+(aim.vx||0)*q.time*.8;
    q.y=aim.y+(aim.vy||0)*q.time*.8-q.miss;
    show(q.x+q.z*SHX,q.y+q.z*SHY,-1,undefined,undefined,0,q.z,q.time,q.drop/4,q.trace);
  });
}
export const Fire = {
  ...Flight, ...DepthFire, ...PowerFire,
  launchRound:ORD.炮塔位?tankRound:Flight.launchRound,
  // 三段射程：离墙 x 的地方，这把枪打得准多少（记在 s.hk）、威力剩多少（s.fk）。射程技能把三段一起推远
  band(s, G, x) { const B = G.bd; if (!B) { s.hk = s.fk = 1; return 1; } const u = 3 * Math.max(0, x) / (this.spawnX * (G.cl === 'snip' ? 1 : 1 + (s.K?.rng || 0)));
    s.fk = fallK(B.d, u);
    let h = fallK(B.h, u);
    if (s.K?.fx?.spray && u > 2 && G.rpm >= 300 && (s.bn - 1) % Math.max(3, G.bst || 1) >= 2) h += (1 - h) / 3;
    return s.hk = h; },
  // ---------- 爆炸 ----------
  // fx：W 装药（TNT 公斤），N 有杀伤的破片，up 炸点比人堆高多少，at 破甲，inc 着火，fire 落地烧一片，lum 照明
  land(fx, x, y, z, c, s, big) {
    if (fx.lure) { this.lures.push({ x, z, t: 0, T: fx.lure }); this.emit('lure', { x, z }); return 0; } if (fx.sub) { this.scatter(fx, x, z, c); return 0; }
    if (fx.lum) { this.lumT = Math.max(this.lumT, fx.lum); this.emit('flares', { x, z, T: fx.lum, n: 1 }); return 0; }
    let h = 0; if (fx.W || fx.N) h = this.bang(x, y + (fx.up || 0), z, fx.W || 0, fx.N || 0, c, fx, big, s ? s.i + 1 : 0);
    if (fx.at) { let b = -1, bd = 2500; for (let i = 0; i < this.n; i++) { const ty = this.type[i]; if (this.st[i] || s && this.onDeck(i) || ty !== 2 && ty !== 4 && ty < 9) continue; const dx = this.x[i] - x, dy = this.near(i, y) - y, dz = (this.z[i] - z) * 170, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; b = i; } } if (b >= 0 && this.hurt(b, this.type[b] > 9 ? 4200 : 1e4, 'at', 200, 60)) h++; }
    if (fx.crater) { const pit={x,z:fx.id==='iowa'?z:.5,r:fx.id==='iowa'?156:105,T:fx.crater};this.craters.push({...pit,t:0});this.emit('crater',pit); }
    if (fx.fire) {
      this.pools.push({ who:(this.byMe ? this.me : this.shooter) || null, g:this.wp, x, z, r: fx.fire[0], t: 0, T: (s?.K?.fx?.scorch ? 30 : fx.fire[1]) * this.wk.fire,
        c, by: s ? s.i + 1 : 0 });
      this.emit('pool', { x, y, z, r: fx.fire[0] });
    }
    if (s && h) s.kills += h; return h;
  },
  // 巨尸有四层楼高：炸在哪个高度都算挨着
  near(i, y) { return this.type[i] > 9 ? clamp(y, this.y[i], this.y[i] + this.tall(i)) : this.y[i]; },
  bang(x, y, z, W, N, c, fx, big, by = 0) {
    if (this.wk.frag < 1) N *= this.wk.frag; if (W > .1 && y < 60) this.thaw(x, z, Math.cbrt(W) * 34);
    const w1 = Math.cbrt(W) * M, Rf = N ? fragR(N) : 0, R = Math.max(w1 * Z4, Rf, 8), R2 = R * R, k0 = this.kills, inc = fx?.inc || 0, { ord, cs } = this; this.emit('boom', { x, y, z, R: Math.max(w1 * 3, 14), W, N, c, big: big || 0 });
    // 只看炸得到的格子。格子是上一步排好的，刚倒下的、刚来的不要紧
    let m = 0; const l0 = Math.max(0, Math.floor((z - R / 170) * LANES - .6)), l1 = Math.min(LANES - 1, Math.floor((z + R / 170) * LANES + .6)), c0 = clamp(((x - R - X0) / CELL | 0) - 1, 0, NX - 1), c1 = clamp(((x + R - X0) / CELL | 0) + 1, 0, NX - 1), r0 = clamp(((y - R) / CELL | 0) - 1, 0, NY - 1), r1 = clamp(((y + R) / CELL | 0) + 1, 0, NY - 1), n = this.n;
    const bid = ++bangN, see = i => { if (HITB[i] === bid || by && this.onDeck(i)) return; HITB[i] = bid; const dx = this.x[i] - x, dy = this.near(i, y) - y, dz = (this.z[i] - z) * 170, d = dx * dx + dy * dy + dz * dz; if (d < R2) { BI[m] = i; BD[m++] = Math.sqrt(d); } };
    if (this.gridN > 0) { for (let l = l0; l <= l1; l++) for (let r = r0; r <= r1; r++) { const a = l * NC + r * NX; for (let b = cs[a + c0 + 1], e = a + c1 + 2 <= NC * LANES ? cs[a + c1 + 2] : this.gridN; b < e; b++) { const i = ord[b]; if (i < n) see(i); } } for (const i of this.el) if (i < n && (this.type[i] > 9 && y > 60 || this.type[i] === 6 && this.isKin(i))) see(i); } else for (let i = 0; i < n; i++) see(i);
    // 从近到远
    BC.fill(0); const q = BUK / R; for (let k = 0; k < m; k++) BC[((BD[k] * q) | 0) + 1]++; for (let k = 0; k <= BUK; k++) BC[k + 1] += BC[k]; for (let k = 0; k < m; k++) BO[BC[(BD[k] * q) | 0]++] = k;
    LEFT.fill(1); const bf = by && this.slots[by - 1]?.K?.fx, stun = bf?.stun || 0, clr = bf?.clr || 0, gas = c === 'gas', V = 230 + 330 * Math.min(1.9, w1 / M), stop = clamp(1 - .3 * Math.log10(1 + W * 9), .5, .95); let nb = 0;
    for (let k = 0; k < m; k++) {
      const i = BI[BO[k]], d = BD[BO[k]], dx = this.x[i] - x, dy = this.near(i, y) - y, dz = (this.z[i] - z) * 170, im = Math.min(1, this.im[i]), ty = this.type[i], big2 = im < .4 && ty !== 4 && ty !== 8; let h = 0, Z = w1 > 0 ? d / w1 : 99; if (dy < -20) Z *= 1.25;       // 压在底下的，上面的身子替它挡一点
      if (Z < Z1) { // 炸点跟前：整个碎掉，躺着的也一样
        if (this.st[i]) { if (this.mi[i] !== 255 && nb++ < 34) this.shed(i, 0, 1, V * .7); this.mi[i] = 255; this.life[i] = .01; continue; }
        this.push(i, dx, dy, V * 1.4, d); if (!big2 && !gas && ty < 4) { if (ty !== 3) { if (nb++ < 34) this.shed(i, 0, 1, V * .75); this.mi[i] = 255; } this.kill(i, c); continue; } h = 1000; }
      else if (Z < Z2) h = 330 - 200 * (Z - Z1) / (Z2 - Z1); else if (Z < Z3) h = 90 * (Z3 - Z) / (Z3 - Z2);
      if (N) { const o = ((Math.atan2(dz, dx) / 6.2832 + .5) * 8 | 0) % 8 + (dy > d * .5 ? 8 : dy < -d * .5 ? 16 : 0), r = Math.max(.35, d / M), e = N * .5 / (12.566 * r * r) * LEFT[o]; if (e > .02) { let w = 0, p = Math.exp(-e), u = rand(), a = p; while (u > a && w < 6) { w++; p *= e / w; a += p; } h += w * rr(35, 95); LEFT[o] *= 1 - Math.min(.85, .955 / (r * r)) * stop * (fx?.fragPen??1); } }
      const dead = this.st[i], tm0 = this.tum[i]; if (Z < Z4) { const v = V * Math.exp(-(Z - 1) * .4) * rr(.75, 1.2); if (Z < Z3) { if (Z >= Z1) this.push(i, dx, dy, v, d); if (dead) { this.ct[i] += this.life[i] * .3; if (clr && rand() < clr) this.life[i] = .01; } else if (rand() < .6 && Math.abs(dz) > 9) this.lane[i] = clamp(this.lane[i] + Math.sign(dz), 0, LANES - 1); } else if (!big2) { const e = this.brace(i, .6); this.vx[i] += Math.sign(dx || 1) * v * im * e; if (!dead && e > .3 && rand() < 1.15 - .16 * (Z - Z3)) { this.vy[i] += rr(20, 70) * im * e; this.fl[i] = Math.max(this.fl[i], .22); this.tum[i] = Math.max(this.tum[i], GU + rr(.3, 1.1) * e); } } }
      if (stun && !dead && !big2 && this.tum[i] > tm0) this.tum[i] += stun; if (h <= 0 || dead) continue; if (gas && this.type[i] === 3) h *= .3; if (inc && rand() < inc) this.ignite(i, 20, .004, by);
      if (Z < Z2 && !big2 && this.type[i] !== 3 && this.hp[i] <= h && nb < 60) { const v = rand(), a = v < .3 ? LEG | LEGF : v < .5 ? HALF : v < .66 ? ARM | ARMF : v < .78 ? HEAD | ARM : v < .92 ? LEG | ARMF : 0; if (a && !(this.mi[i] & HALF)) { nb++; this.shed(i, a, 0, V * .5); this.mi[i] |= a; } this.hit[i] = 1; this.hp[i] -= h; this.kill(i, c); continue; }
      if (ty > 9 && c !== 'barrage' && !gas) h *= 1.7;        // 首领、小头目身子大，挨着炸的面也大。原来是离地 60 以上的爆炸给他们算了两遍，量下来平均多七成，改成不管炸多高都一样
      if (c==='barrage' && ty>=4 && fx) {
        if (fx.line==='rocket') h*=.3;
        if (fx.line==='heavy' && d<130) h*=2.4;
        if (fx.line==='siege' && d<230) {
          const impact=fx.id==='gustav'?.27:fx.id==='karl'?.16:.1;
          // hurt 已对首领爆炸伤害乘以 2 或 3，穿甲下限按实际总血比例计算。
          const blast=this.bossOf(i)?(this.clad(i)?2:3):1;
          h=Math.max(h*3,this.mhp[i]*impact*(1-.6*d/230)/blast);
        }
        if (fx.line==='field' && d<90 && this.bossOf(i)?.ch) h*=2;
      }
      this.hurt(i, h, c, 0, 0, W || N ? (Z<Z2?'core':'frag') : '', dx, y);
    }
    return this.kills - k0;
  },
  // 连着挨炸：一回掀起来以后，后面的推得一下比一下轻，也不再往上加瘫倒的时间，落了地总能爬起来走几步，不会一直在天上翻（12-30 她：“空中仍然会被第二次打到的爆炸位移, 但是不会像之前那样被无限连”）。伤害不打折。
  // jg 是连着掀了几回，jt 是上回真掀起来的时候，过两秒多慢慢缓过来。返回这一下还剩几成力，掀不掀得起来看有没有三成
  brace(i, n = 1) {
    if (this.st[i]) return 1; const w = this.jg[i] * clamp(1 - (this.t - this.jt[i] - 2.4) / 2.6), e = Math.max(.12, .5 ** w);
    if (e > .3) { this.jg[i] = Math.min(4, w + n); this.jt[i] = this.t; } return e;
  },
  push(i, dx, dy, v, d) {
    const on = Math.max(1, Math.hypot(dx, dy + 24)), e = this.brace(i), k = Math.min(1, this.im[i]) * e; this.vx[i] += dx / on * v * k; this.vy[i] += (dy + 24) / on * v * k * (this.aloft(i) ? e > .3 ? .6 : .2 : 1);        // 已经在半空的往上托得少，横着推的照旧，不然密集的炮能把它一直托着
    if (e > .3) { this.fl[i] = Math.max(this.fl[i], (.3 + v / 1100) * e); this.tum[i] = Math.max(this.tum[i], GU + rr(.5, 1.5) * e); }
  },
  // 被掀起来还没落地的。落没落地跟人群物理用同一条：没碰着别的身子、也没挨着地
  aloft(i) { return !this.st[i] && (this.fl[i] > 0 || this.tum[i] > 0) && !this.con[i] && this.y[i] > this.r[i] + 8; },
  // 追着打飞着的东西，枪口跟上了几成：飞得越快、离得越远越难，个头大的好打，架着的比端着的稳
  track(s, G, v, D, w) { const e = v * (heavy(G.id) ? .17 : .22) * (1 - .35 * clamp(s.K.acc || 0)) * (.6 + D / 1100); return Math.min(heavy(G.id) ? .34 : .24, 1 / (1 + (e / w) ** 2)); },        // 飞到顶上那一下几乎不动，也只是碰运气
  // 打飞着的：跟不上就从旁边过去，后头有谁算谁挨着。会炸的没碰着就落到地上才炸，不在半空炸。返回打偏了没有
  stray(s, G, A, i, fx, extra) {
    if (!this.aloft(i)) return false; const Z = extra?.p || this.muzzle(s), v = Math.hypot(this.vx[i], this.vy[i]), D = Math.hypot(this.x[i] - Z.x, this.y[i] - Z.y);
    if (rand() < this.track(s, G, v, D, 2.2 * this.r0[i] * (A.shot ? 1.7 : 1))) return false;
    const e = 14 + this.r0[i] * 2 + v * .07, a = rand() * 6.28, boom = !!(A.W || A.N), m = boom ? 3 : 1.5; let x = this.x[i] + Math.cos(a) * e, y = this.mid(i) + Math.sin(a) * e; const f = y < Z.y ? Math.min(m, Z.y / (Z.y - y)) : m;
    x = Z.x + (x - Z.x) * f; y = Math.max(0, Z.y + (y - Z.y) * f); this.launchRound(s, G, A, { ...extra, i:-1, id:0, x, y, z:clamp(this.z[i] + rr(-.05, .05), .01, .99), explosive:boom, dud:boom && y > 40 }, fx); return true;
  },
  hurt(i, d, c, ix = 0, iy = 0, blast = '', incoming = ix, height) {
    if (this.kd[i] && !this.raw && !this.st[i]) d = this.kdHurt(i, d, c, BLAST.has(c)); if (this.st[i]) { this.vx[i] += ix * .5; this.vy[i] += iy * .5; return false; } if (this.bhd && !blast && (this.type[i] === 5 || this.type[i] === 8)) this.hp[i] = Math.min(this.hp[i], .01); if (this.lit(i)) d *= 1.25; if (this.eyeT > 0 && this.id[i] === this.eyeId) d *= 1.1; const ty = this.type[i];
    if (this.rally > 0 && c !== 'glare') d *= 1.3; if (this.good > 1) d *= this.good; if (ty > 3 && !this.raw) { if (ty === 4) { if ((GUNS.has(c) || c === 'aa' && d < 600) && !this.ap) { d *= .07; if (rand() < .35) this.emit('ping', { x: this.x[i], y: this.y[i] + 8, z: this.z[i] }); } else if (BLAST.has(c)) d *= .6; } else if (ty < 9) { if (BLAST.has(c)) d *= .5; if (ty === 6 && c !== 'fire' && c !== 'gren') d *= .45; } else if (ty > 9) { const pl = this.clad(i); if (c==='aa'||c==='ig'||c==='mortar') {
        // 大口径近炸、外围破片、穿甲直击分开结算。防空平射还要过 bossTake 的穿深判定。
        const direct=!blast || this.apA;
        if(direct) d*=pl?1.4:1.25;
        else if(c==='aa' && !BIGAA.has(this.wp)) d*=pl ? .32 : blast==='core' ? 1.45 : .8;
        else d*=pl?(blast==='core'?1.4:.45):(blast==='core'?2.6:1.2);
      } else if (BLAST.has(c)) d *= pl ? 2 : 3; else if (pl && c !== 'at') { d *= this.ap ? .3 : .04; if (rand() < .3) this.emit('ping', { x: this.x[i], y: this.y[i] + rr(20, this.tall(i) * .8), z: this.z[i] }); } else if (!this.ap && ty !== 11) d *= .3; ix = iy = 0; } else if (ty === 9) { if (BLAST.has(c)) d *= 2; ix *= .1; iy = 0; } }
    if (ty > 9 && this.mobs.length) d *= this.mobTake(i, c);
    if (this.vr[i] === 106 && ty === 13 && (this.bossOf(i) || this.mobOf(i))?.hide) d *= BLAST.has(c) ? .35 : .1;        // 掘地母体钻在地下
    if (ty > 9 && this.boss?.id === this.id[i]) {
      const b = this.boss;
      d = this.bossTake(b, this.hp[i], d, c);
      if (b.ch && (c==='ig' || c==='mortar')) this.bossShock(b,d*1.5);
      if (b.ch && c==='smg' && GUN[this.wp]?.cl==='shot' && this.x[i]<290) this.bossShock(b,d*5);
    }
    if (ty>9 && this.bruteHit) this.bruteHit(this.id[i], Math.min(d,1e6)/this.mhp[i], c, incoming,
      this.raw ? 'head' : height===undefined ? (ix ? 'arm' : 'body') : height>this.tall(i)*.76 ? 'head' : height<this.tall(i)*.32 ? 'leg' : height>this.tall(i)*.57 ? 'arm' : 'body');
    this.hp[i] -= Math.min(d, 1e6); this.hit[i] = 1; this.vx[i] += ix * this.im[i]; this.vy[i] += iy * this.im[i];
    if (ty !== 3 && ty < 9) this.sever(i, d, c); if (this.exK && ty > 3 && ty < 9 && this.hp[i] < this.mhp[i] * .2 && c === 'hmg') this.hp[i] = -1; if (this.hp[i] > 0) { if (d > 30 && this.im[i] > .5 && ty !== 6 && rand() < .5 && this.brace(i, .6) > .3) this.tum[i] = Math.max(this.tum[i], GU + rr(.2, .7)); return false; }
    this.kill(i, c); return true;
  },
  // 打断。步枪子弹偶尔掀掉脑袋、打断一条胳膊；12.7 毫米往上、爆炸跟前的，胳膊腿当场就没了，正中的整个碎掉。没死的缺了胳膊接着走，腿没了就爬
  sever(i, d, c) {
    d *= this.wk.frz;        // 冬天冻硬了，碎得更厉害
    const dead = this.hp[i] <= 0, big = this.type[i] === 2 || this.type[i] === 4, had = this.mi[i], B = BLAST.has(c); if (!B && !GUNS.has(c) || had & HALF || this.st[i]) return; let m = 0; const u = rand(), v = rand();
    if (B) { if (dead && d > (big ? 420 : 235) && u < .8) { this.shed(i, 0, 1, 250); this.mi[i] = 255; return; } if (d < 55 || u > (dead ? .5 : .24) * (big ? .4 : 1)) return; m = v < .42 ? LEG | LEGF : v < .62 ? ARM : v < .76 ? ARMF : dead ? v < .92 ? HALF : HEAD : ARM; }
    else { const h = d > (big ? 500 : 260); if (u > (h ? .68 : dead ? .13 : .035) * (big && !h ? .1 : 1)) return; m = h ? dead ? v < .3 ? HALF : v < .52 ? HEAD : v < .72 ? ARM : v < .84 ? ARMF : LEG | LEGF : v < .6 ? ARM : v < .8 ? ARMF : LEG | LEGF : dead ? v < .62 ? HEAD : v < .85 ? ARM : ARMF : v < .75 ? ARM : LEG | LEGF; }
    if (!(m & ~had)) return; this.shed(i, m, 0, B ? 210 : d > 260 ? 190 : 110); this.mi[i] |= m; if (!dead && m & LEG) { this.sp[i] *= .3; this.tum[i] = Math.max(this.tum[i], GU + .5); }
  },
  shed(i, m, all, p) { this.emit('gib', { x: this.ax[i], y: this.ay[i], z: this.z[i], i, id: this.id[i], v: this.vr[i], ty: this.type[i], f: this.fr[i], ro: this.dro[i], had: this.mi[i], m, all, p, kd: this.kd[i], vx: this.vx[i], vy: this.vy[i], r0: this.r0[i], burn: this.burn[i] > 0 }); },
  // by：谁点着的（岗位序号加一），烧死了算在它头上；烧到旁边的也算它的
  ignite(i, d, sp, by = 0, who = this.byMe ? this.me : this.shooter ?? this.slots[by - 1]?.r, g = this.wp || this.slots[by - 1]?.g || '') {
    // 原有 by 供燃烧效果用。另按敌人编号记点火者，换岗和尸群重排都不丢归属。
    if (this.burnOwners && !this.st[i]) this.burnOwners.set(this.id[i], who?.own ? who : { own:1, r:who || null, g });
    if (by) this.by[i] = by;
    if (this.burn[i] <= 0) this.emit('ignite', { x: this.x[i], y: this.y[i], z: this.z[i] });
    if (this.kd[i] === 3) return;
    this.burn[i] = 3.2 * this.wk.fire * (1 + (this.burnK || 0));
    this.bd[i] = Math.max(this.bd[i] * .98, d); this.spr = sp;
    if (this.st[i] && this.life[i] - this.ct[i] > 2.6) this.life[i] = this.ct[i] + 2.6;
  },
  poolStep(dt) { // 地上烧着的一片
    for (let k = this.pools.length - 1; k >= 0; k--) { const P = this.pools[k]; P.t += dt; if (P.t > P.T) { this.pools.splice(k, 1); continue; } P.k = (P.k || 0) + 1; if (P.k % 8) continue; const r2 = P.r * P.r;
      for (let i = 0; i < this.n; i++) {
        const dx = this.x[i] - P.x; if (dx > P.r || dx < -P.r || P.by && this.onDeck(i)) continue;
        const dz = (this.z[i] - P.z) * 170; if (dx * dx + dz * dz > r2 || this.burn[i] > 1.4 || rand() > .06) continue;
        if (this.topAt(this.lane[i], this.x[i]) - this.y[i] > 34) continue;
        this.ignite(i, 26, .005, P.by || 0, P.who, P.g);
      }
    }
  },
  // 爆头。普通的一枪就倒，脑袋当场碎了；高级的按血量另算一大笔（重甲扣着铁锅，不是穿甲弹打不透多少）
  headshot(j, d, c, ix, iy) {
    const ty = this.type[j]; if (ty === 9 || this.st[j] || this.mi[j] & HEAD) return false; const at = { x: this.ax[j], y: this.ay[j], z: this.z[j], i: j, id: this.id[j], ty, kd: this.kd[j], f: this.fr[j], ro: this.dro[j], r0: this.r0[j], v: this.vr[j], vx: ix, d: 0 };
    if (ty < 4 && ty !== 2 && !(this.kd[j] === 1 && d * 13 < 3000) && this.kd[j] !== 6) { this.mi[j] |= HEAD; this.emit('head', at); this.hurt(j, this.hp[j] + this.mhp[j], c, ix, iy); return true; }
    const D = Math.round(this.bossOf(j) || ty > 9 && this.mobOf(j) ? d * 4 : d * 2.5 + this.mhp[j] * (HSX[ty] || .3) * (ty === 4 && !this.ap ? .3 : 1));        // Boss 不按总血算，不然一秒上百发的机枪几十秒就磨没了
    this.raw = 1; const k = this.hurt(j, D, c, ix, iy); this.raw = 0; if (k && ty < 9) this.mi[j] |= HEAD; at.d = D; at.dead = k; this.emit('head', at); return true;
  },
  // ---------- 找目标 ----------
  // 缺口里还在往上爬的可以打。已经翻过墙面的、空投到墙头的留给单体武器。
  onDeck(i) {
    return this.tp[i] !== CLB && (this.tp[i] > 0 || this.x[i] < 0 && this.y[i] >= this.wallH - 4);
  },
  mountAngle(s, x, y, z) {
    if(s.G.cl !== 'tank' && s.G.line!=='laser') return directAngle(s, this.wallH, x, y, z);
    const p = MUZ[s.g], dx = x - s.x - p.p[0]*RK, h = s.y + p.p[1]*RK;
    const d = Math.hypot(dx,(z-s.z)*170), a = Math.atan2(y-this.wallH-h,d);
    return dx <= 0 || d <= p.l*RK || a < p.limit[0] || a > p.limit[1] ? null : a;
  },
  // 架着的枪打高个子瞄哪儿：身子转得到就打身子；炮管压不了那么低，就往上找，最高到头。整个都够不着是 null。
  // 断腿趴下的矮了一大截，跟着就够不着了
  aimY(s, i, x = this.x[i]) {
    const y = this.mid(i), z = this.z[i];
    if (!heavy(s.g) || s.G.cl === 'mort' || this.mountAngle(s, x, y, z) !== null) return y;
    if (this.type[i] < 10) return null;
    const foot = this.y[i] - this.r[i], tall = this.tall(i);
    for (const k of [.62, .76, .88]) {
      const h = foot + tall * k;
      if (h > y && this.mountAngle(s, x, h, z) !== null) return h;
    }
    return null;
  },
  // 后排的炮弹落不到墙根，可离墙近的高个子还露在弹道上：照最近的落点打，弹半路撞在它身上
  inPath(s, A, i) {
    const x = this.x[i], X = lobMin(s, this.wallH, A);
    if (this.type[i] < 10 || x < 20 || x >= X || this.bossOf(i)?.hide) return false;
    const p = lobPath(s, this.wallH, X);
    if (!p) return false;
    const u = (x - p.q.x) / (X - p.q.x), y = p.q.y * (1 - u) + 4 * p.arc * u * (1 - u), foot = this.y[i] - this.r[i];
    return y > foot && y < foot + this.tall(i) * .9;
  },
  // 飞着的炮弹这一步里有没有撞上高个子（a、b 是飞到几成）。撞上返回 [是谁, 飞到几成]
  shellHits(S, a, b) {
    const dx = S.x1 - S.x0;
    if (!(S.s >= 0 || S.my) || S.fx.lum || S.T < .15 || Math.abs(dx) < 1) return null;
    for (const j of this.el) {
      if (j >= this.n || this.st[j] || this.type[j] < 10 || this.bossOf(j)?.hide) continue;
      const w = this.r[j] * .7, e = [(this.x[j] - w - S.x0) / dx, (this.x[j] + w - S.x0) / dx].sort((p, q) => p - q);
      const lo = Math.max(a, e[0]), hi = Math.min(b, e[1]), foot = this.y[j] - this.r[j], top = foot + this.tall(j) * .95;
      if (lo > hi) continue;
      for (let k = 0; k < 4; k++) {
        const u = lo + (hi - lo) * k / 3, y = this.shellY(S, u);
        if (y > foot && y < top && Math.abs(S.z0 + (S.z1 - S.z0) * u - this.z[j]) * 170 < this.r[j] + 4) return [j, u];
      }
    }
    return null;
  },
  groundOK(s, i) {
    if (this.onDeck(i)) return false;
    if (!s) return true;
    const A = s.G.ammo[s.am];
    if (this.x[i] > fireLimit(this, s.G, A, s.K)) return false;
    if (!heavy(s.g)) return s.G.cl !== 'snip' || this.x[i] >= 10;
    return s.G.cl === 'mort' ? this.x[i] >= lobMin(s, this.wallH, A) : this.aimY(s, i) !== null;
  },
  // 照着的更招打。远处那盏照着的只加一点，不然都去打远的，墙根反而没人管
  litK(i) { const X = this.sx(i), Y = this.sy(i); return this.inL(this.lights[0], X, Y) ? 1.6 : this.inL(this.lights[1], X, Y) ? .35 : 0; },
  // 白天的放近了再打，不急
  sees(i, R = 560) { return this.x[i] < R * this.wk.see * (this.fogT > 0 ? .55 : 1) || this.lumT > 0 || this.flash > 0 || this.burn[i] > 0 || this.lit(i); }, // 没照着的时候能看清多远，看拿的什么
  pick(R, range, k0 = 40, near = 0, mob = 0, G0 = null, min = -30) { // 随机看一些，挑最该打的
    let b = -1, bs = -1e9; const n = this.n, mk = this.markT > 0, valid = i => this.groundOK(G0, i); if (!n) return -1;
    for (let k = 0; k < k0; k++) {
      const i = (rand() * n) | 0; if (this.st[i] || this.x[i] < min || this.x[i] > range || !valid(i) || !this.sees(i, R)) continue; const dep = this.topAt(this.lane[i], this.x[i]) - this.y[i]; if (dep > this.r[i] * 3.2) continue;
      let s = this.y[i] / this.wallH * 2.4 - this.x[i] / range * 1.3 + rand() * .7 - (this.aloft(i) ? 9 : 0) + this.litK(i); if (this.type[i] === 3 && this.x[i] > 90) s += .5; if (this.y[i] > this.wallH * .7) s += 1.6; if (this.bt[i] > 0) s += this.type[i] === 2 ? .9 : .4; if (mk && Math.abs(this.x[i] - this.markX) < 70) s += 1.5; if (near && Math.abs(this.x[i] - near) < 60) s += 1.2; if (G0) {
        const f = G0.K?.fx;
        if (f?.finish && this.hp[i] < this.mhp[i] * .45) s += 2;
        if (G0.G.cl === 'rifle' && (this.x[i] < 110 || this.tp[i])) s += 1.5;
        if (f?.relay && this.x[i] < this.wallH * 1.75) s += 2;
        s -= 9 * this.off(G0, this.sx(i), this.sy(i)); if (G0.type === 'smg') s += 1.4 * Math.max(0, 1 - this.x[i] / 260) + this.y[i] / this.wallH; else if (FARS.has(G0.type)) s += this.x[i] / range * .5; }      // 突击兵专管跟前的、爬上来的
      if (s > bs) { bs = s; b = i; }
    }
    // 高级丧尸少，随机碰不上，单独看一遍：都会多打它几下，专打它的更上心；到了墙根砸墙的先打
    for (const i of this.el) { const fo = this.focOn(i), po = this.x[i] < 120 && (this.type[i] === 4 || this.type[i] > 9); if (i >= n || this.st[i] || this.x[i] < min || !valid(i) || this.x[i] > range || !this.sees(i, R * 1.15) || rand() > (fo || po ? 1 : .16 + .5 * mob) * clamp(1.3 - this.x[i] / 800, .15, 1) * (this.type[i] === 6 && this.es[i] !== 1 ? .25 : 1)) continue; if (this.topAt(this.lane[i], this.x[i]) - this.y[i] > this.r[i] * 3.2) continue; const s = 1.1 + 1.4 * mob + (fo ? 3 : po ? 2.4 : 0) + this.y[i] / this.wallH * 2.4 - this.x[i] / range * 1.3 + rand() * .9 - (this.type[i] === 4 && !this.apNow ? 2.2 : 0) - (this.aloft(i) ? 9 : 0) + (this.es[i] === 1 ? .8 : 0) - (G0 ? 9 * this.off(G0, this.sx(i), this.sy(i)) : 0); if (s > bs) { bs = s; b = i; } }
    return b;
  },
  // 指挥官点了名的那种、刚让曳光弹打中的那只
  focOn(i) { return this.trT > 0 && this.id[i] === this.trId || this.focT > 0 && this.id[i] === this.focId || this.tagT > 0 && this.type[i] > 3; },
  // 最要紧的一只高级丧尸：先 Boss，再是大个的、离墙近的。min、far 是够得着的范围，没有是 -1
  topFoe(min = 0, far = this.spawnX * .7) { let b = -1, bs = 0; for (const i of this.el) { if (i >= this.n || this.st[i] || this.x[i] < min || this.x[i] > far || this.bossOf(i)?.hide) continue; const v = (this.bossOf(i) ? 20 : this.type[i] > 9 ? 10 : 4) - this.x[i] / this.spawnX * 3; if (v > bs) { bs = v; b = i; } } return b; },
  cluster(R, far = 1e9, see = 560, min = 46, G0 = null) { // 找最挤的一团；太靠墙的不炸
    let best = null, bs = 0; const n = this.n; if (!n) return null; if (G0 && G0.row === 'back') min = Math.max(min, 80); const st = Math.max(1, (n / 200) | 0);
    for (let k = 0; k < 14; k++) { const i = (rand() * n) | 0; if (this.st[i] || this.x[i] < min || this.x[i] > Math.min(far, this.viewR) || !this.groundOK(G0, i) || (far < 1e8 && !this.sees(i, see))) continue; let s = 0; const x = this.x[i], z = this.z[i]; for (let j = k % st; j < n; j += st) { const dx = this.x[j] - x; if (dx > R || dx < -R || this.st[j]) continue; const dz = (this.z[j] - z) * 170; if (dx * dx + dz * dz < R * R) s += st; }
      s *= 1 + .9 * Math.max(0, 1 - x / 420); const lk = this.litK(i); if (lk) s = lk > 1 ? s * 1.8 + 3 : s * 1.2 + 1; if (G0 && G0.G.cl !== 'aa' && G0.G.kind !== 'tube') s *= Math.max(.02, 1 - 3 * this.off(G0, x + z * SHX, this.y[i] + z * SHY)); if (s > bs) { bs = s; best = { x, z, i, id: this.id[i], t: this.t }; } }
    return bs >= 1 ? best : null;
  },
  onTop(s, armed = false) { let b = -1, d = 230; for (const i of this.tops) { const q = Math.hypot(this.sx(i) - s.x - s.z * SHX, this.sy(i) - this.wallH - s.z * SHY); if (i < this.n && !this.st[i] && this.onDeck(i) && q < d && (!armed || !heavy(s.g) || this.mountAngle(s, this.x[i], this.mid(i), this.z[i]) !== null)) { d = q; b = i; } } return b; },
  birdNear(s, far) { let b = null, d = far; const x = s.x + s.z * SHX, y = this.wallH + s.y + s.z * SHY + 25; for (const q of this.birds) { if (q.st >= 8 || q.st === 5 || heavy(s.g) && this.offAA(s, q)) continue; const e = Math.hypot(q.x + q.z * SHX - x, q.y + q.z * SHY - y) * (q.st === 3 ? .5 : 1); if (e < d) { d = e; b = q; } } return b; },
  // ---------- 枪口 ----------
  muzzle(s) { // 鼠的姿势是一格一格画好的，枪口跟着画走（tools/paint/combat.py 算的）
    const Z = MUZ[s.g]; let a, b; if (!Z) return { x: s.x + 18, y: this.wallH + s.y + 20, z: s.z }; if (Z.tip) [a, b] = Z.tip; else if (Z.p) { const c = Math.cos(s.aim), q = Math.sin(s.aim); a = Z.p[0] + c * Z.l - q * Z.o; b = Z.p[1] + q * Z.l + c * Z.o; }
    else { const n = Z.length - 1, u = clamp((s.aim - Z[0][0]) / (Z[n][0] - Z[0][0]), 0, 1) * n, k = Math.min(n - 1, u | 0), f = u - k; a = Z[k][1] + (Z[k + 1][1] - Z[k][1]) * f; b = Z[k][2] + (Z[k + 1][2] - Z[k][2]) * f; const e = s.aim < Z[0][0] ? s.aim - Z[0][0] : s.aim > Z[n][0] ? s.aim - Z[n][0] : 0; if (e) { const c = Math.cos(e), q = Math.sin(e); [a, b] = [a * c - b * q, a * q + b * c]; } }
    if(Z.twin){if(!(s.bn&1))a-=9;b+=s.bn&1?-10:10;}
    const k = RK * (s.sc || 1); return { x: s.x + a * k * s.dir, y: this.wallH + s.y + b * k, z: s.z };
  },
  // 枪口能转到哪：[最低, 最高]。画好的格子不够的，整只再歪一点补上（crew.js 的 frame 也照这个歪）
  aimR(s) { return MUZ[s.g]?.limit || mountLimits(s.G) || ARC[s.G.kind] || ARC.rifle; },
  // 打 (tx, ty) 要转出枪口的范围多少；0 就是够得着
  off(s, tx, ty) { const R = this.aimR(s), z = s.z * SHX, a = Math.atan2(ty - this.wallH - s.y - s.z * SHY - 18, Math.abs(tx - s.x - z - 14)); return a < R[0] ? R[0] - a : a > R[1] ? a - R[1] : 0; },
  aimAt(s, tx, ty) { const Z = this.muzzle(s), mx = Z.x + Z.z * SHX, my = Z.y + Z.z * SHY, R = this.aimR(s); s.aimT = clamp(Math.atan2(ty - my, (tx - mx) * s.dir), R[0], R[1]); },
  // ---------- 每把枪 ----------
  // 中后排守在炮位冷却、等弹，只有丧尸扑到自己才离炮自卫。
  toSide(s, why) {
    if (s.main) return;
    if (s.sp1) { s.am = s.sp0; s.sp1 = 0; }
    const r = s.r, side = heavy(s.g) && this.itm(r.side);
    const it = side && side.hp > 0 && !side.fx && (why !== 'melee' || !areaRound(GUN[side.g], GUN[side.g].ammo[0]) && (clsOf(side.g) === 'pistol' || this.amN(side.g) > 0)) ? side : null;
    const foot = why === 'foot', sd = foot ? 'stick' : it ? it.g : 'c96', K = s.K;
    s.main = { g: s.g, G: s.G, am: s.am, mag: s.mag, K, it: s.it, why, t: 0, cd: s.cd, rl: s.rl, dry: s.dry, jam: s.jam };
    this.arm(s, sd, 0, 1); s.it = foot ? null : it; s.dry = s.jam = 0;
    if (why === 'melee') s.cd = .15;
    s.K = this.sideStats(s);
    this.emit('side', { i: s.i, why });
  },
  mainBack(s) {
    const m = s.main; if (!m) return;
    s.main = null; this.arm(s, m.g, m.am, 1); s.mag = m.mag; s.K = m.K; s.it = m.it;
    s.dry = s.jam = 0;
    if (m.why === 'melee' || m.why === 'foot') { s.cd = Math.max(.3, m.cd); s.rl = m.rl; s.dry = m.dry; s.jam = m.jam; }
    this.emit('sideoff', { i: s.i, why: m.why });
  },
  defendSlot(s, i) {
    if (s.G?.cl === 'tank') return true;
    if (!rear(s) || s.du || !heavy(s.main?.g || s.g)) return false;
    if (!s.main) this.toSide(s, 'melee');
    s.main.attacker = this.id[i]; s.main.index = i; s.main.t = .5;
    return true;
  },
  heatStep(s, dt) {
    const H = s.main ? heatOf(s.main.g) : heatOf(s.g), K = s.main ? s.main.K : s.K; if (!H || s.du) { s.hot = 0; return; } if (!s.main && s.on && this.phase === 'night') { if (s.act !== 'nohot') s.hot = Math.min(1, s.hot + dt / (H[0] * (1 + (K.fx?.cap || 0))) * (1 - K.heat)); } else { const boil = (s.main || s.cooling) && K.lf?.water ? 1 : 0; s.hot = Math.max(0, s.hot - dt / H[1] * (1 + K.cool) * (this.wet > .5 ? 1.25 : 1)); if (boil && rand() < dt * 3) this.emit('steam', { i: s.i }); }
    if (s.cooling && s.hot < .22) s.cooling = 0;
    if (!s.main && !s.cooling && s.hot >= 1) { if (rear(s)) { s.cooling = 1; s.on = 0; } else this.toSide(s, 'hot'); this.emit('hot', { i: s.i }); } else if (s.main?.why === 'hot' && s.hot < .22) this.mainBack(s);
  },
  // 轻武器自己挪地方：打完一个弹匣，隔一阵换个射界
  roam(s, dt) {
    if (!s.lt || s.inset) return; if (s.zt === undefined) s.zt = s.z; const d = s.zt - s.z; if (Math.abs(d) > .004) { const v = .07 * (1 + (s.K.fx?.mv || 0)) * (s.act === 'guer' ? 1.6 : 1) * dt; s.z += clamp(d, -v, v); s.mv = s.act === 'guer' ? 0 : 1; s.md = Math.sign(d); if (s.mv) { s.on = 0; s.tid = -1; } return; } s.mv = 0;
    if ((s.rt0 = (s.rt0 ?? rr(6, 14)) - dt) > 0) return; s.rt0 = rr(8, 14); if (s.on && s.mag > 0 && s.G.mag > 1) { s.rt0 = .4; return; } const z = s.z0 + rr(-.075, .075); if (s.row === 'front' && GUN.panther && this.slots.some(o => o.row === 'tank' && Math.abs(o.z-z)<.235)) return; for (const o of this.slots) if (o !== s && o.r && o.row === s.row && Math.abs(o.z - z) < (heavy(o.g || '') ? .1 : .05)) return; s.zt = s.row === 'tower' ? clamp(z, .97, 1.3) : clamp(z, -1.3, .92);        // 塔上两只各守各的，别走出塔顶
  },
  weaponStep(dt) {
    this.flightStep(dt);
    if(this.shards?.length)this.shardStep(dt);
    if (this.markT > 0) this.markT -= dt;
    if (this.phase === 'lost' || this.phase === 'day') { for (const s of this.slots) { if (!s.K) continue; if (s.main) this.mainBack(s); s.on = 0; s.rec *= .8; s.heat = 0; s.hot = Math.max(0, s.hot - dt / 12); s.jam = 0; s.dir = 1; s.aimT = -.12; if (this.phase === 'lost') s.aim += (s.aimT - s.aim) * .1; else if (s.g) this.roam(s, dt); } if (this.phase === 'lost') return; }
    for (const s of this.slots) {
      if (!s.g || !s.r || this.phase === 'day') continue; if (s.on) s.ls = this.t; if (s.arr > 0) { s.arr -= dt; s.on = 0; continue; } if (s.main?.why === 'melee' && (s.main.t -= dt) <= 0) this.mainBack(s);
      this.heatStep(s, dt);
      if (this.mute1) { s.on = 0; continue; } s.rec *= .82; const F = s.K.fx || {};
      if (F.butt || F.axe) {
        this.shooter = s.r;
        this.bash(s, F, dt);
        this.shooter = null;
      }
      if (s.cvA > 0) s.cvA -= dt;
      if (s.ldr && (s.cvA > 0 || (s.main || s).K.lf?.cover && (s.pin > 0 || this.t - (s.hitT ?? -99) < 4))) this.cover(s, dt);
      if (s.pin > 0) { s.pin -= dt; s.on = 0; s.tid = -1; s.tb = null; s.dir = 1; continue; }        // 让鸟啄着、让丧尸扑着，缩着头打不了
      if (!s.main && s.cooling) { s.on = 0; continue; }
      this.footStep(s, dt);
      if (s.jam > 0) { s.jam -= dt; s.on = 0; continue; } this.roam(s, dt); if (s.mv) { s.aim += (-.12 - s.aim) * .1; continue; }
      if (s.dry && s.main?.why === 'melee') { this.arm(s, 'c96', 0, 1); s.it = null; s.K = this.kOf(s.r, 'c96', 0); s.cd = .15; s.dry = 0; }
      if (s.dry && (s.du || rear(s) && heavy(s.g))) { s.on = 0; if (this.hasRound(s)) s.dry = 0; continue; }
      if (s.dry && !s.main) this.toSide(s, 'dry'); else if (s.main?.why === 'dry' && (s.main.t += dt) > 3) { s.main.t = 0; if (this.hasRound(s.main)) { s.dry = 0; this.mainBack(s); } }
      s.aim += (s.aimT - s.aim) * .22 * (1 + (F.turn || 0)); this.good = 1; const G = s.G, A = G.ammo[s.am]; this.wp = s.g; this.exK = F.exec; this.bhd = F.behead; this.burnK = F.burnT || 0; if (F.bap) this.apA = 1;
      this.shooter = s.r;
      if(G.line==='laser')this.laserStep(s,G,dt);
      else if(G.line==='depth')this.depthStep(s,G,A,dt);
      else if (G.kind === 'fire') this.flame(s, A, dt); else if (G.kind === 'stick' || G.kind === 'rg' || G.kind === 'lob' || G.kind === 'tube' || G.kind === 'gun' || G.kind === 'mortar' || G.kind === 'clip') this.lobber(s, G, A, dt); else this.gunner(s, G, A, dt); this.apA = 0; this.wp = '';
      this.shooter = null;
    }
    this.exK = this.bhd = this.burnK = 0; this.good = 1; this.shellStep(dt); this.good = 1; this.logStep(dt); this.poolStep(dt);
  },
  // 枪托、斧手：凑到跟前的、爬上来的一下子砸下墙去。斧手只管爬墙的，够得远，正在往上爬的也砸
  bash(s, F, dt) {
    if ((s.bsT = (s.bsT || 0) - dt) > 0) return; let b = -1, d = F.axe ? 60 : 32; for (const i of this.tops) { if (i >= this.n || this.st[i] || this.x[i] > 6) continue; const q = Math.hypot(this.x[i] - s.x - 10, (this.z[i] - s.z) * SHY); if (q < d) { d = q; b = i; } }
    if (b < 0 && F.axe) for (const i of this.el) if (i < this.n && this.type[i] === 6 && !this.st[i] && this.es[i] === 1 && this.y[i] > this.wallH - 44 && Math.abs(this.z[i] - s.z) < .26) { b = i; break; } if (b < 0) { s.bsT = .1; return; }
    s.bsT = F.axe ? 1.3 : 1.9; this.emit('bash', { i: s.i, x: this.x[b], y: this.y[b], z: this.z[b], a: F.axe ? 1 : 0 }); this.tp[b] = 0; this.es[b] = 0; this.x[b] = this.px[b] = Math.max(this.x[b], this.r[b] + 4); this.y[b] = Math.max(this.y[b], this.wallH + 6); this.vx[b] = rr(170, 270); this.vy[b] = rr(70, 150); this.fl[b] = .55; this.tum[b] = GU + rr(.6, 1.2); const k0 = this.kills; this.hurt(b, F.axe ? rr(150, 260) : rr(35, 70), 'melee', 0, 0); s.kills += this.kills - k0;
  },
  // 装填手掏手枪掩护：先打扑在射手身上的，再打跟前的
  cover(s, dt) {
    if ((s.cvT = (s.cvT || 0) - dt) > 0) return;
    s.cvT = s.cvA > 0 ? rr(.16,.24) : rr(.28,.4);
    const G = GUN.c96, A = G.ammo[0], p = {x:s.x+4,y:this.wallH+s.y+24,z:s.z-.05};
    const fx = (x1,y1,h,hx,hy,th,hz,fly,arc,trace) => this.emit('shot', {
      i:s.i,g:G.id,x0:p.x+p.z*SHX,y0:p.y+p.z*SHY,x1,y1,h,p:A.dep,hz,fly,arc,trace
    });
    const b = this.birds.find(q => q.st === 3 && q.tgt === s);
    if (b) return this.airRound(s,G,A,b,fx,{p,gunner:s.ldr,damage:A.dep/13*rr(.8,1.4)});
    let i = this.onTop(s);
    if (i < 0) i = this.pick(480,620,24,0,0,null);
    if (i < 0) return;
    const u = 3 * this.x[i] / this.spawnX, damage = A.dep / 13 * fallK(G.bd.d,u);
    if (rand() > fallK(G.bd.h,u)) return fx(this.sx(i),this.sy(i)+this.up(i),-1);
    const head = rand() < .2;
    this.round(s,G,A,i,fx,{p,gunner:s.ldr,sidearm:true,head,damage:head ? damage : damage * rr(.6,1.6)});
  },
  // 扫射：五秒钟，枪口从墙根一路扫到路尽头，不用换弹
  sweep(s, G, A, dt) {
    const u = clamp(1 - s.actT / 5, 0, 1), far = maxRange(this, G, A, s.K), X = 60 + (far - 60) * u, find = () => { let b = -1, bd = 64; for (let k = 0; k < 90; k++) { const j = (rand() * this.n) | 0; if (j >= this.n || this.st[j] || this.x[j] < 6 || !this.groundOK(s, j)) continue; const d = Math.abs(this.x[j] - X) + (this.topAt(this.lane[j], this.x[j]) - this.y[j] > this.r[j] * 3 ? 30 : 0); if (d < bd) { bd = d; b = j; } } return b; };
    let i = find(); s.rl = 0; s.mag = G.mag; s.tid = -1; s.tb = null; s.dir = 1;
    const wz = .5 + .42 * Math.sin(s.actT * 7);
    if (heavy(s.g)) {
      const a = i < 0 ? this.mountAngle(s, X, 0, wz) : this.mountAngle(s, this.x[i], this.aimY(s, i) ?? this.mid(i), this.z[i]);
      if (a === null) { s.on = 0; return; }
      s.aimT = a;
    } else this.aimAt(s, i < 0 ? X + wz * SHX : this.sx(i), i < 0 ? wz * SHY : this.sy(i));
    s.on = 1; s.aim += (s.aimT - s.aim) * .5; s.cd -= dt * 2.4; let g = 0;
    while (s.cd <= 0 && g++ < 8) {
      s.cd += 60 / G.rpm;
      if (i >= 0 && i < this.n && !this.st[i]) {
        if (!this.expend(s)) return;
        s.bn++; this.shoot(s, G, A, null, i, false);
      } else { const Z = this.muzzle(s), z = clamp(wz + rr(-.1, .1), .02, .98), x = X + rr(-30, 30); if (heavy(s.g) && this.mountAngle(s, x, 0, z) === null) continue;
        if (!this.expend(s)) return;
        s.bn++; s.rec = 1; this.emit('shot', { i: s.i, g: G.id, x0: Z.x + Z.z * SHX, y0: Z.y + Z.z * SHY, x1: x + z * SHX, y1: z * SHY, h: 0, hx: x + z * SHX, hy: z * SHY, p: A.dep || 0, m: 0, th: 0, hz: z });
      }
      i = find();
    }
  },
  // 换弹动作和卡壳独立于开火用弹。
  load1(s, G, f = 1) { if (s.nrT > this.t) { s.mag = G.mag; s.rl = 0; return true; } if (!this.feed(s)) { s.on = 0; return false; } if (s.K.dbl && !s.db2) { s.db2 = 1; s.mag = G.mag; return true; } s.db2 = 0; s.rl = G.rl * f; return true; },
  // 直着打的：步枪、机枪、狙击、防空炮
  armorTarget(s,see) {
    let target=-1, priority=-1;
    for(const i of this.el){
      if(i>=this.n || this.st[i] || !this.groundOK(s,i) || !this.sees(i,see))continue;
      const type=this.type[i];
      const score=type>9?4:type===4||type===9?3:type===2?2:0;
      if(score>0 && score>priority){target=i;priority=score}
    }
    return target;
  },
  gunner(s, G, A, dt) {
    if (s.act === 'sweep' && s.actT > 0) return this.sweep(s, G, A, dt);
    if (s.heat > 0) s.heat = Math.max(0, s.heat - dt * .16);
    if (s.rl > 0) { s.rl -= dt * this.rlK(s); s.on = 0; if (s.rl <= 0) { s.mag = G.mag; if (s.K.fx?.cold) s.cold = s.K.fx.cold; } else return; }
    if (s.mag <= 0 && G.mag < 2) { if (!this.feed(s)) return; s.mag = 1; if (s.K.fx?.cold && s.bn % 8 === 0) s.cold = s.K.fx.cold; } if (s.mag <= 0) { s.bn = 0; s.tid = -1; if (this.load1(s, G) && s.rl > 0) this.emit('reload', { i: s.i }); return; }
    const cover = s.K.fx?.relief && this.slots.some(o => o !== s && o.r && o.row === s.row && o.rl > 0 && Math.abs(s.z - o.z) < .5);
    // 分装炮只来一名装填手时还得自己搬药筒。单发炮用射击间隔作装填时钟。
    if(G.pw==='gun'){
      const k=this.pwK('gun');
      if(!k){s.on=0;return;}
      dt*=k;
    }
    const hands = G.cl === 'tank' ? +!!s.lds[0]+!!s.lds[1] : 0;
    const crew = hands ? (hands===2 ? (G.id==='kv2'?1.45:1) : G.ld===2 ? .75 : G.id==='m1a2' ? 1.2 : 1)/s.K.ldk : 1;
    s.cd -= dt * crew * (cover ? 1.15 : 1) * this.rofK(s) * (G.mag < 2 ? this.rlK(s) : 1); if (s.cd > .22) return;
    // 炮位升高后能看到更远的路面。雨雾和照明仍由 sees 处理，墙根仍由炮管俯角和墙沿限制。
    const tank = G.cl === 'tank', battery = G.cl === 'aa' || tank, see = (SEE[G.era] + this.wallH * (battery ? 3.3 : G.cl === 'hmg' ? 1.65 : 0)) / (s.K.wx ? Math.min(1, this.wk.see) : 1), w1 = 60 / G.rpm;
    // 单体武器优先清墙头。范围弹跳过墙头，缓存和交叉火力的目标也重新检查。
    const melee = s.main?.why === 'melee', area = areaRound(G, A);
    let b = s.tb, i = s.ti, top = -1;
    if (melee) {
      const m = s.main;
      if (m.index < this.n && this.id[m.index] === m.attacker && !this.st[m.index] && this.onDeck(m.index)) top = m.index;
      else { s.on = 0; return; }
    } else if (!tank && !area && this.tops.length) top = this.onTop(s, true);
    const aa = battery && top < 0;
    if (top >= 0) { b = s.tb = null; i = s.ti = top; s.tid = this.id[i]; }
    if (b && (b.st >= 8 || b.st === 5 || heavy(s.g) && this.offAA(s, b) || !(b.hz ? this.hurl : this.birds).includes(b))) b = s.tb = null;
    if (!b && top < 0 && (aa || s.tid < 0 || i >= this.n || this.id[i] !== s.tid || this.st[i] || this.t > (s.up || 0) && this.aloft(i) || !this.groundOK(s, i))) {        // 正瞄着的让炸飞了，先找一只站着的打；满天都是飞着的就先凑合，隔一会儿再找
      i = -1;
      if ((!tank||G.dual) && (this.birds.length || aa && this.hurl.length) && G.line !== 'snipe' && (aa || A.dep > 0) && !(s.nb > this.t) && (b = aa ? this.birdAA(s, this.warnT > 0 ? 1900 : 1100) : s.bn % G.bst ? null : this.birdNear(s, G.line === 'hmg' ? 260 : 380))) s.tb = b;
      else if (aa) {
        const big=tank || G.line==='aa'&&(A.dep || BIGAA.has(G.id));
        const hard=G.line==='coil'?this.railTarget(s,see):big?this.armorTarget(s,see):-1;
        if(hard>=0)s.gc={i:hard,id:this.id[hard],t:this.t};
        const g = s.gc;
        if (!g || this.t - g.t > 3 || g.i >= this.n || this.id[g.i] !== g.id || this.st[g.i] || !this.groundOK(s, g.i)) s.gc = this.cluster(40, maxRange(this, G, A, s.K), see, 16, s);
        if (!s.gc) { s.on = 0; s.cd = .16; s.aimT = .2; this.topUp(s, G); return; }
        i = s.gc.i; s.gx = this.x[i]; s.gz = this.z[i]; s.gy = this.aimY(s, i) ?? this.mid(i);
      } else {
        if (G.cl==='shot' && this.boss?.ch && !this.boss.bird) {
          const j = this.el.find(j=>this.id[j]===this.boss.id);
          if (j!==undefined && !this.st[j] && !this.boss.hide && this.x[j]<290 &&
              this.groundOK(s,j) && this.sees(j,see)) i=j;
        }
        if (i<0 && s.K.fx?.cross && rand() < .8) i = this.mateT(s, see);
        if (i < 0 || !this.groundOK(s, i)) {
          this.apNow = A.ap;
          i = G.line === 'snipe' ? this.bigOne(s) : this.pick(see, fireLimit(this, G, A, s.K), G.rpm > 700 ? 22 : 40, s.bn % G.bst ? s.nx : 0, s.K.mob ? 1 : 0, s);
        }
        if (i < 0) { s.on = 0; s.cd = Math.max(s.cd, .12); s.dir = 1; this.topUp(s, G); return; }
        s.ti = i; s.tid = this.id[i]; s.nx = this.x[i]; if (this.aloft(i)) s.up = this.t + .35;
      }
    }
    const tx = b ? b.x + b.z * SHX + b.vx * .08 : this.sx(i), ty = b ? b.y + b.z * SHY + b.vy * .08 : this.sy(i);
    s.dir = G.L.turn && tx < s.x + s.z * SHX - 6 ? -1 : 1;
    if (heavy(s.g)) {
      const angle = b ? this.mountAngle(s, b.x, b.y, b.z) : this.mountAngle(s, this.x[i], this.aimY(s, i) ?? this.mid(i), this.z[i]);
      if (angle === null) { s.on = 0; s.tid = -1; s.tb = s.gc = null; return; }
      s.aimT = angle;
    } else this.aimAt(s, tx, ty);
    s.on = 1; if (b) s.aim += (s.aimT - s.aim) * .3; if (s.cd > 0) return;
    // 枪口转到位了才打。离得近的一点点角度差不碍事；老是对不上的（绕着飞的鸟、窜得快的）换一个打
    if (Math.abs(s.aimT - s.aim) > Math.max(.1, 15 / Math.hypot(tx - s.x - s.z * SHX, ty - this.wallH - s.y - s.z * SHY))) { s.cd = .03; if ((s.wt = (s.wt || 0) + .03 + dt) > .7) { s.wt = 0; if (b) s.nb = this.t + 1.6; s.tb = s.gc = null; s.tid = -1; } return; } s.wt = 0;
    if (!b && top<0 && heavy(s.g) && holdFire(this,s,this.x[i],this.z[i],i)) {
      s.tid=-1; s.gc=null; s.on=0; s.cd=rr(.45,.64)*this.rofK(s)*(G.mag<2?this.rlK(s):1); return;
    }
    let g = 0; while (s.cd <= 0 && s.mag > 0 && g++ < 4) {
      if (!this.expend(s)) return;
      s.mag--; s.bn++; s.cd += w1 * (G.bst > 1 ? 1 : rr(.9, 1.1)) * (G.mag < 2 && s.K.dbl && s.bn % 2 ? .6 : 1); if (G.bst > 1 && s.bn % G.bst === 0) { s.cd += G.gap * rr(.85, 1.15) / (1 + (s.K.fx?.turn || 0)); s.tid = -1; s.tb = null; s.gc = null; }
      s.heat = Math.min(1, s.heat + (G.kind === 'hmg' && !A.W ? .0035 : .002) * (G.id === 'vickers' ? 0 : 1)); if (aa && !b) {
        const q = (1 - s.K.spr) * (1 - (s.K.fx?.flat || 0));
        const x = this.x[i] + rr(-34, 34) * q, z = clamp(this.z[i] + rr(-.12, .12) * q, .02, .98);
        s.gx = this.x[i]; s.gz = this.z[i];
        if (x > 0 && this.mountAngle(s, x, s.gy, z) !== null) { s.gx = x; s.gz = z; }
      } this.shoot(s, G, A, b, i, aa);
      if (G.rpm > 200 && s.bn % (G.bst > 1 ? 4 : 1) === 0) s.tid = -1; if (i >= 0 && (i >= this.n || this.st[i])) { s.tid = -1; break; } if (aa) s.tid = -1;
    }
  },
  // 天上的：鸟，还有让屠夫、秃鹫扔过来的丧尸（12-26 她要的：“扔出去的丧尸可以被防空单位拦截,更真实”）
  air() { return this.hurl.length ? [...this.hurl, ...this.birds] : this.birds; },
  topUp(s, G) { if (s.K.fx?.relief && s.mag && this.slots.some(o => o !== s && o.r && o.row === s.row && o.rl > 0 && Math.abs(s.z - o.z) < .5)) return; if (s.mag < G.mag * .5 && G.mag > 1 && (s.bn || s.mag)) { if (!this.load1(s, G)) return; if (s.rl > 0) s.mag = 0; s.bn = 0; } },       // 没得打的时候把弹匣换满
  birdAA(s, far = 1100) { let b = null, bd = far; const x0 = s.x + s.z * SHX + 10; for (const q of this.air()) { if (q.st >= 8 || q.st === 5 || q.hz && q.t < q.T * .4) continue; const X = q.x + q.z * SHX, Y = q.y + q.z * SHY - this.wallH - s.z * SHY; if (this.offAA(s, q)) continue; const d = Math.hypot(X - x0, Y) * (q.hz ? .2 : q.v ? .45 : 1); if (d < bd) { bd = d; b = q; } } return b; },
  // 空中目标直接按实际飞行高度检查，不套用平地盲区。
  offAA(s, q) { return this.mountAngle(s, q.x, q.y, q.z) === null; },
  bigOne(s) { let b = -1, bs = -1e9; const n = this.n, k0 = Math.max(1, (n / 1200) | 0); const E = this.el, m = E.length; for (let q = 0, j = 0; q < m || j < n; ) { let i0; if (q < m) i0 = E[q++]; else { i0 = j; j += k0; } const j0 = i0; if (j0 >= n) continue; { const j = j0; if (this.st[j] || this.x[j] < 10 || this.onDeck(j) || !this.groundOK(s, j) || this.z[j] > 1.06) continue; if (this.topAt(this.lane[j], this.x[j]) - this.y[j] > this.r[j] * 2.4) continue; const ty = this.type[j], v = (ty === 5 ? 12 : ty === 7 || ty === 8 ? 11 : ty === 4 ? (this.apNow ? 9 : 1) : ty > 9 ? (this.apNow ? 9.5 : 5) : ty === 9 ? 4 : ty === 2 || ty === 6 ? 9 : ty === 3 && this.x[j] > 140 ? 2 : 0) + this.y[j] / this.wallH * 3 - this.x[j] / 1800 + rand() + (this.focOn(j) ? 8 : 0) - (this.aloft(j) ? 30 : 0) - 14 * this.off(s, this.sx(j), this.sy(j)); if (v > bs) { bs = v; b = j; } } } return b; },
  shoot(s, G, A, b, i, aa) {
    if(G.line==='coil'){s.rec=1;return this.coilShot(s,i);}
    const Z = this.muzzle(s), x0 = Z.x + Z.z * SHX, y0 = Z.y + Z.z * SHY, tr = G.rpm < 700 || s.bn % (G.rpm > 2500 ? 5 : 2) === 0; s.rec = 1; const fx = (x1, y1, h = -1, hx = x1, hy = y1, th = 0, hz, fly, arc, trace) => {
      if (tr && fly == null && A.dep) {
        const path = flightPath(G,A,Math.hypot(x1-x0,y1-y0),s.K);
        fly = path.time; arc = path.drop / 4; y1 -= path.miss;
      }
      if (tr) this.emit('shot', { i: s.i, g: G.id, x0, y0, x1, y1, h, hx, hy, p: A.dep || 0, m: A.mark ? 1 : 0, th, hz, fly, arc, trace, sh:A.shot ? 1 : 0 }); };        // h：打到什么（见 mat），-1 没打到东西、0 地上、4 鸟。th：1 穿过头一只、2 从最后一只身上也穿出去了
    if (b) {
      const X = b.x + b.z * SHX, Y = b.y + b.z * SHY;
      const k = (A.air || 1) * (1 + s.K.air) * (this.warnT > 0 ? 1.35 : 1) * (b.hz ? 1 + (s.K.fx?.hz || 0) : 1);
      if (aa && (A.W || A.N)) {
        const jx = rr(-26,26)/k, jy = rr(-22,22)/k;
        const blast = (waveR(A.W)+10+A.N*.05)*Math.sqrt(k)*(s.K.fx?.prox ? 1.25 : 1);
        this.airRound(s,G,A,b,fx,{x:b.x+jx,y:b.y+jy,blast,damage:95*k});
      } else if (rand() < (b.hz ? Math.min(.16, this.track(s, G, Math.hypot(b.vx, b.vy) * 1.25, Math.hypot(X - x0, Y - y0), 17) * (A.shot ? 1.8 : 1)) : aa || A.shot ? .3 : .16) * k) {
        this.airRound(s,G,A,b,fx,{damage:A.dep/13*(A.shot ? 3 : 1)});
      } else fx(X + rr(-24, 24), Y + rr(-20, 20));
      return;
    }
    if (G.cl === 'tank') {
      const opt = A.shot ? { scatter:true, min:tankNear(G,this.wallH,RK), far:maxRange(this,G,A,s.K) } : { explosive:!!A.W };
      return this.round(s,G,A,i,fx,opt);
    }
    if (aa) { const x = s.gx, l = clamp((s.gz * LANES) | 0, 0, LANES - 1); if (A.dep) {
        if(G.line==='aa' && i>=0 && this.type[i]>=2 && this.groundOK(s,i))
          return this.round(s,G,A,i,fx,{explosive:!!(A.W||A.N)});
        let j = -1, bd = 60; for (let k = 0; k < 40; k++) { const q = (rand() * this.n) | 0; if (q >= this.n || this.st[q] || !this.groundOK(s, q)) continue; const d = Math.abs(this.x[q] - x) + Math.abs(this.lane[q] - l) * 7; if (d < bd && this.topAt(this.lane[q], this.x[q]) - this.y[q] < this.r[q] * 3) { bd = d; j = q; } } if (j < 0) { fx(x + s.gz * SHX, s.gy + s.gz * SHY); return; } this.round(s, G, A, j, fx, {explosive:!!(A.W || A.N)}); return; }
      this.launchRound(s,G,A,{ x, y:s.gy, z:s.gz, i:-1, explosive:true, fuse:A.up },fx);
      return;
    }
    const hk = this.band(s, G, this.x[i]); if (A.shot) return this.round(s,G,A,i,fx,{scatter:true});
    const ak = this.accK(s, i), far = (1 - hk) * (1 - .4 * ak); if (!(s.cold > 0) && (rand() < (1 - (G.cl === 'snip' ? .945 + .045 * s.K.sniper : G.acc)) * (1 - Math.min(.8, this.alive / 700)) * (1 - ak) || far > 0 && rand() < far * (1 - .35 * Math.min(1, this.alive / 900)))) { const gz = clamp(this.z[i] + rr(-.06, .06), .01, .99), gx = this.x[i] + rr(-26, 60), t = this.topAt(clamp((gz * LANES) | 0, 0, LANES - 1), gx); fx(gx + gz * SHX, gz * SHY + (t > 16 ? t : 0), t > 16 ? 1 : 0); return; }      // 打散的单只容易打空，人挤人的时候打不空
    this.round(s, G, A, i, fx, A.W || A.N ? { explosive:true, direct:rr(.5,1.5) } : null);
  },
  // 打在它身上是什么：1 肉、2 铁打不穿、3 铁打穿了。打在身子多高（画面上）
  mat(j, ap) { return this.type[j] === 4 || this.clad(j) ? ap ? 3 : 2 : 1; }, clad(j) { return this.type[j] === 12 && (!this.vr[j] || this.vr[j] > 99 && this.hp[j] > this.mhp[j] * .66); },        // clad：一身甲还没碎。尸王的掉到头一道刻度就碎，不然站到墙根以后枪打不动他
  up(j) { return this.type[j] > 9 ? this.tall(j) * rr(-.12, .12) : this.type[j] === 9 ? this.r[j] * rr(-.5, .7) : this.y[j] - this.r[j] > 6 ? rr(0, 10) : rr(5, 21) * this.r0[j] / 8; },
  // 画出来的身子有多高（从脚底量）；打它身子中间是多高
  bodyH(i) { const t = this.type[i]; return t > 9 ? this.tall(i) : t === 9 ? 2 * this.r[i] : 4.2 * this.r0[i]; },
  mid(i) { return this.type[i] > 8 ? this.sy(i) - this.z[i] * SHY : this.y[i] + 1.1 * this.r0[i]; },
  // 直着打的，从枪口 Z 到 (X, Y, zt) 这条线上头一个挡着的是谁，没人挡是 -1；i 是本来要打的那只（12-26 她定的：“所有直射的枪都改”，挡在前面的先挨）。
  // 从枪口往外一列一列看：先问这一列的尸堆够不够得着这条线，够得着才细看那几格，所以很省。抛着打的（迫击炮、手榴弹、榴弹发射器、后排步兵炮）不走这儿
  fore(Z, X, Y, zt, i = -1, outside = false, drop = 0, start = 0, end = 1) {
    const dx = X - Z.x; if (!(this.gridN > 0) || dx < 12) return -1; const { ord, cs } = this, sl = (Y - Z.y) / dx, lz = (zt - Z.z) / dx, height = d => pathHeight(Z.y, Y, drop, d / dx);
    const lo = Z.x + start * dx;
    let b = -1, bx = Math.min(X - 2, Z.x + end * dx);
    // 大个的自己单看，身子比一格大得多
    for (const j of this.el) { if (j === i || j >= this.n || this.st[j] || this.type[j] < 9) continue; const d = this.x[j] - this.r[j] * .6 - Z.x; if (d < 6 || d + Z.x < lo || d + Z.x >= bx || Math.abs(Z.z + lz * d - this.z[j]) > this.r[j] / 170) continue; const h = height(d) - this.y[j] + this.r[j]; if (h > 0 && h < this.bodyH(j) * .95) { bx = d + Z.x; b = j; } }
    for (let c = Math.max(1, ((Math.max(Z.x + 6, lo) - X0) / CELL) | 0), e = Math.min(NX - 2, ((bx - X0) / CELL) | 0); c <= e; c++) {
      const xm = X0 + (c + .5) * CELL, d = xm - Z.x, h = height(d), l = clamp(((Z.z + lz * d) * LANES) | 0, 0, LANES - 1), q = (Math.abs(sl) + drop / dx) * CELL * .5; if (Math.max(this.topAt(l, xm - 7), this.topAt(l, xm + 7)) + 52 < h - q) continue;
      let f = -1, fx = bx; for (let k = Math.max(0, ((h - q - 62) / CELL) | 0), m = Math.min(NY - 1, ((h + q + 12) / CELL) | 0); k <= m; k++) { const a = l * NC + k * NX + c; for (let o = cs[a + 1], z = cs[a + 2]; o < z; o++) { const j = ord[o]; if (j >= this.n || j === i || this.st[j] || outside && this.onDeck(j) || this.type[j] > 8 || this.lane[j] !== l || this.x[j] < lo || this.x[j] >= fx) continue; const g = height(this.x[j] - Z.x) - this.y[j] + this.r[j]; if (g > 1 && g < 3.9 * this.r0[j]) { fx = this.x[j]; f = j; } } }
      if (f >= 0) return f;
    }
    return b;
  },
  // 要打 i，弹道上真先碰到的是谁
  lead(Z, i, outside = false) { const j = this.fore(Z, this.x[i], this.mid(i), this.z[i], i, outside); return j < 0 ? i : j; },
  // 打中一只时的附带：认 Boss 的部位、打停、标记、观察
  tagHit(s, G, j) {
    const F = s.K.fx; if (s.i < 0 && this.type[j] > 9) this.bossPoke(j, G); if (!F) return;
    if (F.stop && (this.type[j] === 6 || this.kd[j] === 7 || this.kd[j] === 11) && rand() < .12 && this.brace(j, .6) > .3) { this.tum[j] = Math.max(this.tum[j], GU + .3); this.fl[j] = .2; }
    if (F.mark) { this.markT = 1; this.markX = this.x[j]; } if (F.eye && this.type[j] > 3) { this.eyeT = 5; this.eyeId = this.id[j]; }
  },
  // 一发子弹打中 i（前头有挡着的就先打那只），同一条线上后面的接着穿
  pierce(s, G, A, i, fx, from) {
    const Z = from || this.muzzle(s); if (!from) i = this.lead(Z, i, G.cl === 'aa' && !this.onDeck(i)); const k0 = this.kills, x0 = this.x[i], y0 = this.y[i], X = this.sx(i), Y = this.sy(i), dn = Math.hypot(x0 - Z.x, y0 - Z.y) || 1, ux = (x0 - Z.x) / dn, uy = (y0 - Z.y) / dn, l = this.lane[i], p = Math.min(200, A.dep / 25); const pen = A.pen + (s.K.pen || 0) + (this.coreT && coreFit(G) ? 1 : 0); let left = pen - 1, d = A.dep / 13 * (s.fk || 1) * (G.cl === 'snip' ? .90 + .24 * s.K.sniper : 1), ex = x0, ey = y0; const h = this.mat(i, A.ap || this.apA), oy = this.up(i);
    this.ap = A.ap; const hit = j => { this.tagHit(s, G, j); if (G.cl === 'hmg' && G.line === 'hmg') {
      for (let k = 0; k < 8; k++) {
        const u = k ? (rand() * this.n) | 0 : j;
        if (this.st[u] || this.type[u] > 8 || Math.abs(this.x[u] - this.x[j]) > 72 || Math.abs(this.z[u] - this.z[j]) > .22) continue;
        this.slK[u] = Math.min(this.slT[u] > 0 ? this.slK[u] : 1, s.K.slow || .91);
        this.slT[u] = Math.max(this.slT[u], .65);
      }
    }
    if (s.K.slow) { this.slT[j] = 1.4; this.slK[j] = this.slT[j] > 0 && this.slK[j] ? Math.min(this.slK[j], s.K.slow) : s.K.slow; } if (s.i < 0 && this.type[j] > 3 && this.meK?.mark) { this.trT = 4; this.trId = this.id[j]; } if (A.inc && rand() < A.inc) this.ignite(j, 18, .004, s.i + 1); const q = d * rr(.35, 1.65) * (A.dep > 4000 ? 1.4 : 1); if (this.apA) this.ap = 1; if (rand() < (s.cold > 0 || s.i < 0 && this.aceT > 0 ? 1 : this.hsOf(s, j)) && this.headshot(j, G.cl === 'snip' && this.type[j] >= 2 ? q * (1 + s.K.sniper * .45 + (s.K.fx?.weakShot || 0)) : q, G.line, ux * p + 20 * s.dir, 20)) { if(G.cl==='snip' && this.boss?.id===this.id[j]) this.boss.observedUntil=this.t+5;
      s.hd = (s.hd || 0) + 1; if (s.cold > 0 && !s.sure) s.cold--; if (s.K.fx?.hot3 && (s.h3 = (s.h3 || 0) + 1) > 2) { s.h3 = 0; s.nrT = this.t + 10; } } else if (s.h3 = 0, s.K.leg && this.type[j] > 3) { this.slT[j] = 3; this.slK[j] = s.K.leg; this.hurt(j, q, G.line, 0, 0, '', ux, 0); } else this.hurt(j, q, G.line, ux * p + 20 * s.dir, 20, '', ux, Y + oy - this.z[j] * SHY - this.y[j]); }; hit(i);
    let c = 1, last = i, lh = h; if (left > 0) { let m = 0; const { ord, cs } = this, a = this.gridN > 0 ? cs[l * NC + 1] : 0, e = this.gridN > 0 ? (l + 1 < LANES ? cs[(l + 1) * NC + 1] : this.gridN) : this.n; for (let b = a; b < e; b++) { const j = this.gridN > 0 ? ord[b] : b; if (j >= this.n || this.st[j] || j === i || this.lane[j] !== l) continue; const ax = this.x[j] - x0, ay = this.y[j] - y0, t = ax * ux + ay * uy; if (t < 0 || t > (A.dep > 7000 ? 340 : 220) || Math.abs(ax * uy - ay * ux) > this.r[j] * .8) continue; BI[m] = j; BD[m++] = t; }
      while (left-- > 0 && m > 0) { let q = 0; for (let k = 1; k < m; k++) if (BD[k] < BD[q]) q = k; const j = BI[q]; BI[q] = BI[--m]; BD[q] = BD[m]; d *= s.K.fx?.through ? .98 : .85; const m2 = this.mat(j, A.ap || this.apA); hit(j); c++; last = j; lh = m2; ex = this.x[j]; ey = this.y[j]; if (this.netStopped) break; } }
    this.ap = 0; s.kills += this.kills - k0; fx(X + ex - x0, Y + ey - y0 + oy, h, X, Y + oy, pen > (this.r0[i] > 14 ? 4 : 1) && !(this.netStopped && last === i) ? 1 + 2 * (c < pen && !this.netStopped) : 0, this.z[i], last === i ? null : { h:lh, z:this.z[last] });        // 身子厚的，能穿五只以上的弹才穿得透
  },
  // 一把钢珠撒出去。小的打一团，越远散得越开；大炮的（cone）从跟前一路扫过去，先打着露在上面的，穿得透的接着打后头的
  scat(s, G, A, X, Z, i0, min = 0, far = Infinity, from, Y = 0) {
    const k0 = this.kills, n = A.shot, my = s.i < 0, q = Math.ceil(n / 14), fk = G.bd ? s.fk || 1 : 1, sure = (s.cold > 0 || my && this.aceT > 0) && new Set(), hit = (j, d) => { if (this.onDeck(j)) return; this.tagHit(s, G, j); if (sure && !sure.has(this.id[j])) { sure.add(this.id[j]); if (this.headshot(j, d * fk, G.line, 90, 30)) { s.hd = (s.hd || 0) + 1; return; } } this.hurt(j, d * fk, G.line, 90, 30); }, Q = from || this.muzzle(s); this.ap = A.dep > 3000 ? 1 : 0;
    if (A.cone) { const x0 = G.cl==='tank'?min:Math.max(s.row === 'back' ? min : 24, X * .35), x1 = G.cl==='tank'?far:Math.min(far, X + 170); for (let k = 0; k < n; k++) { let x = x0 + (x1 - x0) * Math.sqrt(rand()); const radius=.05+(A.spread||.3)*x/(A.rng||700), z=A.spread ? rr(Math.max(.01,Z-radius),Math.min(.99,Z+radius)) : clamp(Z+rr(-1,1)*radius,.01,.99), l = clamp((z * LANES) | 0, 0, LANES - 1); let got = 0; for (let p = 0; p < A.pen && (!A.spread || x<=far); p++) { const j = this.upAt(l, x, Y); if (j < 0) { if (!p && k % q === 0) this.emit('imp', { z, x: x + z * SHX, y: z * SHY, h: 0, p: A.dep, g: G.id, my }); x += 26; continue; } if (k % q === 0) this.emit('imp', { z: this.z[j], x: this.sx(j), y: this.sy(j) + this.up(j), h: this.mat(j, this.ap), p: A.dep, g: G.id, my }); hit(j, A.dep / 13 * rr(1, 3.4)); x += 20; } } }
    else { const w = 46 * (G.kind === 'rifle' ? clamp(X / 300, .3, 1.5) : 1); for (let k = 0; k < n; k++) { let j = -1, bd = 50; if (i0 >= 0 && !this.st[i0] && rand() < (G.kind === 'rifle' ? clamp(1.1 - X / 460, .12, .7) : 0)) j = i0; else { const x = X + rr(-w, w), z = clamp(Z + rr(-.26, .26) * w / 46, .01, .99); j = this.upAt((z * LANES) | 0, x, Y); for (let q = 0; j < 0 && q < 12; q++) { const e = (rand() * this.n) | 0; if (!this.st[e] && Math.abs(this.x[e] - x) + Math.abs(this.z[e] - z) * 90 < bd && !this.above(e, Y)) j = e; } if (j < 0) { if (k % 2 === 0) this.emit('imp', { z, x: x + z * SHX, y: z * SHY, h: 0, p: A.dep, g: G.id, my }); continue; } } if (G.kind !== 'lob') j = this.lead(Q, j); let d = A.dep / 13 * rr(1, 3.4); for (let p = 0; p < (A.pen || 1) && j >= 0; p++) { if (k % 2 === 0 || n < 12) this.emit('imp', { z: this.z[j], x: this.sx(j), y: this.sy(j) + this.up(j), h: this.mat(j, 0), p: A.dep, g: G.id, my }); const l = this.lane[j], x = this.x[j] + this.r[j] * 2; hit(j, d); d *= .85; if (p + 1 < A.pen) j = this.upAt(l, x, Y); } } }
    this.ap = 0; s.kills += this.kills - k0;
  },
  // 飞在这把钢珠上头，够不着
  above(j, Y) { return this.aloft(j) && Math.abs(this.mid(j) - Y) > 34 + this.r[j]; },
  // 这一条、这一列里露在最上面的那只
  upAt(l, x, Y = 0) { if (!(this.gridN > 0)) return -1; const { ord, cs } = this, c = clamp(((x - X0) / CELL) | 0, 1, NX - 2); for (let r = NY - 2; r >= 0; r--) { const a = l * NC + r * NX + c; for (let b = cs[a + 1], e = cs[a + 2]; b < e; b++) { const j = ord[b]; if (j < this.n && !this.st[j] && Math.abs(this.x[j] - x) < CELL * 1.5 && !this.above(j, Y)) return j; } } return -1; },
  // 投掷、筒射和后排炮位。后排的最短落点按炮位和墙高计算。
  lobber(s, G, A, dt) {
    if (s.act === 'barr') { s.on = 1; s.cyc = this.t * 1.5 % 1; return; }
    const F = s.K.fx || {}, k = A.slow || 1, T = 60 / G.rpm * k, rk = this.rlK(s), sure = s.act === 'precise', q0 = sure ? .05 : Math.max(.1, 1 - s.K.spr - (F.walk && s.bn ? F.walk : 0) - (F.lum && this.lumT > 0 ? .5 : 0)); s.cd -= dt * this.rofK(s) * (G.mag < 2 ? rk : 1); if (s.rl > 0) { s.rl -= dt * rk; s.cyc = clamp(1 - s.rl / G.rl, 0, 1); if (s.rl <= 0) s.mag = G.mag; else return; } if (G.mag < 2) s.cyc = clamp(1 - s.cd / T, 0, 1); if (s.cd > 0) return;
    if (s.mag <= 0 && G.mag > 1) { if (this.load1(s, G) && s.rl > 0) this.emit('reload', { i: s.i }); s.cyc = 0; return; } const see = SEE[G.era], rng = maxRange(this, G, A, s.K), mor = G.line === 'mortar', gun = G.kind === 'gun', over = gun && s.row === 'back', dir = G.kind === 'tube' || gun || A.shot, G0 = dir && !over ? s : null; const fixed = mor || over, min = fixed ? lobMin(s, this.wallH, A) : throwMin(this, G, A, s.K); let X = 0, Z = 0, i = -1; const g = dir ? s.tg : null;
    const foe = s.main?.why === 'foot' ? this.footFoe(s) : -1; if (s.main?.why === 'foot' && foe < 0) { s.cd = .15; s.on = 0; return; }
    const near = foe >= 0 ? foe : fixed && !A.lum && !A.shot && rand() < .75 ? this.el.find(j => j < this.n && this.type[j] > 9 && !this.st[j] && this.sees(j, see) && this.inPath(s, A, j)) : undefined;
    if (g && this.t - g.t < 1.2 && (g.i < 0 || g.i < this.n && this.id[g.i] === g.id && !this.st[g.i] && !this.onDeck(g.i)) && ((g.i < 0 ? g.x : this.x[g.i]) >= min && (g.i < 0 ? g.x : this.x[g.i]) <= rng)) { i = g.i; X = i >= 0 ? this.x[i] : g.x; Z = i >= 0 ? this.z[i] : g.z; } else
    if (sure && fixed && !A.lum && (i = this.topFoe(min, rng)) >= 0) { X = clamp(this.x[i] + clamp(this.vx[i], -90, 0) * (.95 + this.x[i] / 1500), min, rng); Z = this.z[i]; } else
    if (near !== undefined) { X = foe >= 0 ? this.x[foe] : min; Z = this.z[near]; } else if (A.lum) { if (this.lumT > 3 || !this.horde && this.alive < 8) { s.cd = .3; s.cyc = .96; s.on = 0; return; } X = clamp(420, min, rng); Z = .5; }
    else if (A.shot || gun && A.dep) { if (over && !A.shot) i=this.armorTarget(s,see); for (let q = 0; q < 4 && i < 0; q++) { i = this.pick(see, rng, 40, 0, gun ? .6 : 0, G0, min); } if (i < 0) { s.cd = .15; s.on = 0; s.cyc = 1; return; } X = this.x[i]; Z = this.z[i]; }
    else {
      if (A.at) { let bs = 1e9; for (let j = 0; j < this.n; j++) if ((this.type[j] === 2 || this.type[j] === 4 || this.type[j] > 8) && !this.st[j] && !this.onDeck(j) && this.x[j] >= min && this.x[j] < rng && this.sees(j, see) && !(G0 && this.off(s, this.sx(j), this.sy(j)) > .06)) { const v = this.x[j] + rand() * 200; if (v < bs) { bs = v; X = this.x[j]; Z = this.z[j]; if (dir) i = j; } } }
      if (!X && mor && this.el.length && rand() < .3) { const e = this.el[(rand() * this.el.length) | 0]; if (e < this.n && !this.st[e] && !this.onDeck(e) && this.type[e] !== 6 && this.x[e] > min && this.x[e] < rng && this.sees(e, see)) { X = this.x[e]; Z = this.z[e]; } }
      if (!X && G.line === 'gren') { let h = s.K.pile ? 16 : 34; for (let l = 0; l < LANES; l++) for (let x = Math.max(min, 20); x < Math.min(300, rng); x += 16) { const t = this.topAt(l, x) - x * .12 + rand() * 12; if (t > h) { h = t; X = x; Z = (l + .5) / LANES; } } }
      if (!X) { const c = this.cluster(50, rng, see, min, G0); if (!c) { s.cd = .15; s.cyc = Math.max(s.cyc, .96); s.on = 0; return; } X = c.x; Z = c.z; } if (F.creep && !G0 && !dir) X = this.ahead(X, Z, mor ? .95 + X / 1500 : .7, min); }
    if (F.big && A.W) A = { ...A, W: A.W * 1.2, N: A.N * 1.2 }; if (F.airb && A.N) A = { ...A, N: A.N * 1.2 }; if (F.nth && G.line === 'gren' && s.bn % F.nth === F.nth - 1) A = { ...A, W: A.W * 3, N: A.N * 2 }; if (F.bap) A = { ...A, at: 1 }; if (dir && (!g || X !== g.x)) s.tg = { x: X, z: Z, i, id: i >= 0 ? this.id[i] : 0, t: g && g.i === i && i >= 0 && this.t - g.t < 1.2 ? g.t : this.t }; const l = clamp((Z * LANES) | 0, 0, LANES - 1), ty = this.topAt(l, X);
    if (fixed && !A.lum && !A.at && holdFire(this,s,X,Z,i,min)) {
      s.tg=null; s.on=0; s.cd=rr(.28,.45)*this.rofK(s)*(G.mag<2?rk:1); return;
    }
    X = clamp(X, min, rng);
    let path;
    if (fixed) {
      if (X < min || X > rng || !(path = lobPath(s, this.wallH, X))) { s.on = 0; s.tg = null; s.cd = .15; return; }
      s.aimT = path.angle; s.on = 1;
      if (over && Math.abs(s.aimT - s.aim) > .04) { s.cd = .03; return; }
      s.aim = path.angle;
    } else if (G.kind === 'tube' && !A.shot || gun && !A.dep) { this.aimAt(s, X + Z * SHX, ty * .7 + Z * SHY); s.on = 1; if (Math.abs(s.aimT - s.aim) > .1) { s.cd = .03; return; } } else if (A.shot || gun) { this.aimAt(s, X + Z * SHX, this.sy(i)); s.on = 1; if (Math.abs(s.aimT - s.aim) > .1) { s.cd = .03; return; } }
    if(!this.expend(s))return;
    s.tg = null; s.on = 1; s.mag--; s.cd = T * rr(.95, 1.05); if (F.turn) { if (s.lx !== undefined && Math.hypot(X - s.lx, (Z - s.lz) * 170) > 50) s.cd *= 1 - F.turn * .6; s.lx = X; s.lz = Z; } if (G.mag < 2) { s.mag = 1; s.cyc = 0; this.feed(s); if (s.K.dbl && s.bn % 2) s.cd *= .6; } if (F.first3) { if (this.t - (s.n3T || -99) > 30 || s.n3T > this.t) { s.n3T = this.t; s.n3 = 0; } if (++s.n3 < 4) s.cd *= .6; } if (sure) s.act = ''; s.rec = 1; s.bn++;
    const Q = path?.q || this.muzzle(s), sc = mor ? 26 * this.wk.mor : 12;
    if (gun || G.kind === 'tube') this.emit('toss', { i: s.i, g: G.id, x: Q.x, y: Q.y, z: s.z, a: s.aim });
    if (A.shot) {
      const p = over ? {x:-16,y:this.wallH+74,z:Q.z} : Q;
      this.launchRound(s,G,A,{p,x:X,y:this.y[i] || 0,z:Z,i,id:this.id[i],scatter:true,min,far:rng},
        (x1,y1,h,hx,hy,th,hz,fly,arc,trace) => this.emit('shot',{i:s.i,g:G.id,x0:p.x+p.z*SHX,y0:p.y+p.z*SHY,x1,y1,h,sh:1,q:gun || G.kind==='tube',fly,arc,trace}));
      return;
    }
    if (gun && A.dep && !over) { // 直射穿甲弹的穿透在碰撞时结算
      this.round(s,G,A,i,(x1,y1,h,hx,hy,th,hz,fly,arc,trace) => this.emit('shot',{
        i:s.i,g:G.id,x0:Q.x+Q.z*SHX,y0:Q.y+Q.z*SHY,x1,y1,h,p:A.dep,q:1,hz,fly,arc,trace
      }),{p:Q});
      return;
    }
    if ((G.kind === 'tube' || gun) && !over && !A.up) { const j = i >= 0 && i < this.n && !this.st[i] && this.x[i] === X ? this.lead(Q, i, true) : this.fore(Q, X, ty + 6, Z, -1, true); if (j >= 0 && j !== i) { X = this.x[j]; Z = this.z[j]; } }        // 前头有挡着的，就在它身上炸
    const tube = G.rocket || gun, D = Math.hypot(X - Q.x, Q.y - ty); const x1 = clamp(X + rr(-sc, sc) * q0, min, rng);
    if (fixed) path = lobPath(s, this.wallH, x1);
    this.shells.push({ who:s.r, x0: path?.q.x ?? Q.x, y0: path?.q.y ?? Q.y, z0: s.z, x1, z1: clamp(Z + rr(-.1, .1) * q0, .02, .98),
      t: 0, T: over ? .16 + D / 1500 : gun ? .05 + D / 3400 : tube ? .12 + D / 2600 : mor ? .95 + X / 1500 : .62 + this.wallH / 900 + X / 1400,
      fx: A, gd: this.good * (sure ? 2.5 : 1), c: G.line, g: G.id, s: s.i,
      arc: fixed ? path.arc : gun ? 5 : tube ? 12 : G.kind === 'stick' ? 120 : 90,
      k: G.k || 1, rocket: G.rocket ? 1 : 0 });
    if (F.tot && fixed && (s.tn = (s.tn || 0) + 1) % 4 === 0) {
      const first = this.shells[this.shells.length - 1];
      for (const sign of [-1, 1]) {
        if(!this.expend(s))break;
        const x1 = clamp(first.x1 + rr(-48, 48), min, rng), { q, arc } = lobPath(s, this.wallH, x1);
        this.shells.push({ ...first, x0: q.x, y0: q.y, x1, arc, z1: clamp(Z + sign * rr(.08, .24), .02, .98) });
      }
    }
    if (!tube) this.emit(mor ? 'launch' : 'toss', { i: s.i, g: G.id, x: Q.x, y: Q.y, z: s.z, a: s.aim });
  },
  // 徐进弹幕：照每只现在走多快，算炮弹落下那一刻哪儿最挤，往那儿打
  ahead(X, Z, T, min) { const N = new Float32Array(17), x0 = X - 200; for (let i = 0; i < this.n; i++) { if (this.st[i] || Math.abs(this.z[i] - Z) > .24) continue; const p = Math.max(18, this.x[i] + Math.min(0, this.vx[i]) * T); for (let k = Math.max(0, Math.ceil((p - 40 - x0) / 20)); k < 17 && x0 + k * 20 <= p + 40; k++) N[k] += 1; } let b = X, v = -1; for (let k = 0; k < 17; k++) { const c = x0 + k * 20, q = N[k] * (1 - Math.abs(c - X) / 1500); if (c >= min && q > v) { v = q; b = c; } } return b; },
  // 实心弹、穿甲弹落地以后贴着地接着往前钻
  ram(S, y, j0 = -1) {
    const s = this.slots[S.s], G = GUN[S.g], l = clamp((S.z1 * LANES) | 0, 0, LANES - 1); if (!s.K) return; let j = j0 < 0 ? this.upAt(l, S.x1) : j0; for (let q = 0, bd = 70; j < 0 && q < 60; q++) { const e = (rand() * this.n) | 0; if (this.st[e]) continue; const d = Math.abs(this.x[e] - S.x1) + Math.abs(this.lane[e] - l) * 9; if (d < bd) { bd = d; j = e; } }
    const imp = (x, y, h, z = S.z1, th = 0, a) => this.emit('imp', { z, x, y, h, p: S.fx.dep, g: S.g, th, a }); if (j < 0 || j >= this.n) return imp(S.x1 + S.z1 * SHX, y + S.z1 * SHY, 0); this.pierce(s, G, S.fx, j, (x1, y1, h, hx, hy, th, hz, tail) => { const a = -.09; imp(hx, j0 < 0 ? hy : y + S.z1 * SHY, h, hz, th & 1, a); if (tail && Math.abs(x1 - hx) > 14) imp(x1, y1, tail.h, tail.z, th & 2, a); }, { x: this.x[j] - 300, y: this.y[j] + 26 });
  },
  shellY(S, u) { return S.y0 + ((S.y1 || 0) - S.y0) * u + 4 * (S.arc ?? 330) * u * (1 - u); },
  shellStep(dt) {
    for (let k = this.shells.length - 1; k >= 0; k--) { const S = this.shells[k], u0 = Math.max(0, S.t / S.T); S.t += dt; if (S.t < 0) continue; const u = S.t / S.T, l = clamp((S.z1 * LANES) | 0, 0, LANES - 1), H = S.fx?.depth ? null : this.shellHits(S, u0, Math.min(1, u)); if (S.fx?.depth && u<1)continue; if (!H && u < 1 && !(u > .5 && this.topAt(l, S.x1) + (S.fx?.up || 0) > this.shellY(S, u))) continue;
      this.shells.splice(k, 1);
      if (S.mark) S.mark.hit = 1;
      // 支援弹没有射手。炮手换岗后，仍记给发射时的那只鼠。
      this.shooter = S.my ? this.me : S.who;
      if(S.fx.depth){this.wp=S.g;this.depthImpact(S);}
      else if (S.fx.dep) {
        this.wp = S.g; this.good = S.gd || 1;
        if (H) this.ram(S, this.shellY(S, H[1]), H[0]); else this.ram(S, this.topAt(l, S.x1));
      } else {
        this.good = S.gd || 1; this.byMe = S.my || 0;
        this.wp = S.wp || (S.s >= 0 || S.my ? S.g : S.sk) || '';
        const w = H ? H[1] : 1, y = H ? this.shellY(S, w) : Math.max(5, this.topAt(l, S.x1) - 6);
        this.land(S.fx, S.x0 + (S.x1 - S.x0) * w, y, S.z0 + (S.z1 - S.z0) * w, S.c, S.s >= 0 ? this.slots[S.s] : null, S.big);
        this.byMe = 0;
      }
      this.shooter = null; this.wp = ''; this.good = 1;
    }
  },
  flame(s, A, dt) { // 喷一阵歇一阵：换罐、背新罐
    const G = s.G; if (s.ft < 0) { s.ft += dt * this.rlK(s); s.on = 0; return; } const Z = this.muzzle(s), mx = Z.x + Z.z * SHX, my = Z.y + Z.z * SHY; s.range = maxRange(this, G, A, s.K); s.wide = A.wide * (1 + s.K.wide);
    s.tk -= dt; if (s.tk <= 0) { s.tk = .12; const i = this.pick(560, s.range); if (i >= 0) { s.gx = this.x[i]; s.gz = this.z[i]; s.tx = this.sx(i); s.ty = this.sy(i); if (!s.on) { s.fx = s.tx; s.fy = s.ty; } s.on = 1; } else s.on = 0; }
    if (!s.on || !this.expend(s,dt)) return; const F = s.K.fx || {};
    if (F.scorch && (s.sc = (s.sc || 0) + dt) > 1.5) { s.sc = 0;
      const own = this.pools.filter(P => P.by === s.i + 1), P = own.find(P => Math.abs(P.x - s.gx) < 44 && Math.abs(P.z - s.gz) < .25);
      if (P) P.t = Math.min(P.t, 1); else if (own.length < 5) {
        this.pools.push({ who:s.r, g:s.g, x: Math.max(16, s.gx), z: s.gz, r: 40, t: 0, T: 30 * this.wk.fire, c: 'fire', by: s.i + 1 });
        this.emit('pool', { x: s.gx, y: 0, z: s.gz, r: 40 });
      }
    }
    s.ft += dt; if (s.ft > G.on * (1 + s.K.on)) { if (!this.feed(s)) return; s.ft = -G.off; this.emit('reload', { i: s.i }); }
    const e = Math.min(1, dt * 2.6); s.fx += (s.tx - s.fx) * e; s.fy += (s.ty - s.fy) * e; this.aimAt(s, s.fx, s.fy);
    const da = Math.atan2(s.fy - my, s.fx - mx); s.sag = Math.max(0, s.aim - da);
    s.fu = Math.min(A.n * .5, (s.fu || 0) + A.n * dt);
    s.rec = .3 + .3 * rand(); s.dx = Math.cos(da); s.dy = Math.sin(da);
    for (let k = 0; k < 60 && s.fu >= 1; k++) { const i = (rand() * this.n) | 0; if (i >= this.n) break; if (this.onDeck(i) || this.burn[i] > 1 || this.st[i] && !F.ash) continue; const ax = this.sx(i) - mx, ay = this.sy(i) - my, t = ax * s.dx + ay * s.dy; if (t < 8 || this.x[i] > s.range || Math.abs(ax * s.dy - ay * s.dx) > (14 + t * .15) * s.wide) continue; if (this.st[i]) { s.fu -= .3; this.ignite(i, 10, .004, s.i + 1); this.life[i] = Math.min(this.life[i], this.ct[i] + rr(1, 1.7)); continue; } s.fu--; this.ignite(i, A.dps * (F.ash && this.tum[i] > 0 ? 3 : 1), .006, s.i + 1); if (F.spread) this.passFire(i, F.spread, A.dps, s.i + 1); }        // 焚化：躺着的尸体、倒在地上的都烧光，尸堆矮下去，唤尸者也叫不醒
  },
  // 蔓延：点着一只，挨着它的 n 只跟着着火。只看它周围那几格
  passFire(i, n, d, by) {
    if (!(this.gridN > 0)) return; const { ord, cs } = this, c = clamp(((this.x[i] - X0) / CELL) | 0, 1, NX - 2), r = clamp((this.y[i] / CELL) | 0, 0, NY - 1);
    for (const l of [this.lane[i], this.lane[i] + 1, this.lane[i] - 1]) { if (l < 0 || l >= LANES) continue;
      for (let q = Math.max(0, r - 1); q <= Math.min(NY - 1, r + 1); q++) { const a = l * NC + q * NX + c; for (let b = cs[a], e = cs[a + 3]; b < e; b++) { const j = ord[b]; if (j === i || j >= this.n || this.st[j] || this.burn[j] > 1 || this.onDeck(j)) continue; this.ignite(j, d, .006, by); if (--n <= 0) return; } } }
  },
  // ---------- 技能 ----------
  rollLog(n = 1, z = .5, giant = false) {
    const hoop = !giant && this.plans.hoop, light = !giant && this.plans.lightLog;
    const dmg = giant ? 390 : hoop ? 338 : 260, hl = giant ? .275 : .185;
    for (let k = 0; k < n; k++) {
      this.logs.push({ x:-14, y:this.wallH+22, z:spreadLane(z,k,n,hl), hl, wait:k*.2+rr(0,.06),
        vx:rr(215,270), vy:rr(120,180), r:giant ? 25 : rr(15.5,18.5), rot:rr(0,6), yaw:rr(-.07,.07),
        vyaw:rr(-.12,.12), t:0, dmg, giant, hoop, light, struck:new Set(), fire:0, v:k&1, rest:0 });
    }
    this.emit('log', {n}); return true;
  },
  rollDrum(n = 1, z = .5) {
    for (let k = 0; k < n; k++) {
      this.logs.push({ drum:1, x:-14, y:this.wallH+16, z:spreadLane(z,k,n,.09), hl:.075,
        wait:k*.38, vx:rr(190,330), vy:rr(90,170), r:12, rot:rr(0,6), yaw:0, vyaw:rr(-.1,.1),
        t:0, dmg:160, v:0, rest:0, gel:this.plans.gel, pressure:this.plans.pressure });
    }
    this.emit('log', {n}); return true;
  },
  burst(L) {
    const l = clamp((L.z * LANES) | 0, 0, LANES - 1);
    const r = L.gel ? 62.4 : L.pressure ? 93.6 : 78;
    const weather = this.wk.fire, T = L.gel ? 21 * Math.max(weather, (1+weather)/2) : (L.pressure ? 9 : 15) * weather;
    this.pools.push({x:L.x, z:L.z, r, t:0, T, c:'fire'});
    this.bang(L.x, this.topAt(l,L.x)*.8+8, L.z, L.pressure ? .256 : .16, 0, 'fire', {inc:.9}, .9);
    this.emit('pool', {x:L.x, y:L.y, z:L.z, r});
  },
  topIn(L, x) { let a = 0, c = 0; for (let l = Math.max(0, Math.floor((L.z - L.hl) * LANES)); l <= Math.min(LANES - 1, Math.floor((L.z + L.hl) * LANES)); l++) { a += this.topAt(l, x); c++; } return c ? a / c : 0; },
  logStep(dt) {
    for (let k = this.logs.length - 1; k >= 0; k--) {
      const L = this.logs[k]; if (L.wait > 0) { L.wait -= dt; if (L.wait <= 0) this.emit('logoff', { x: L.x, y: L.y, z: L.z }); continue; } L.t += dt;
      if (L.rest) { L.rest += dt; L.y += (Math.max(0, this.topIn(L, L.x) * .5) + L.r * .8 - L.y) * .1; if (L.rest > 7) this.logs.splice(k, 1); continue; }
      L.vy -= GRAV * .62 * dt; L.x += L.vx * dt; L.y += L.vy * dt; L.yaw += L.vyaw * dt;
      const axis = L.drum ? null : logAxis(L);
      if (axis) L.hl = axis.depth;
      const av = this.topIn(L, L.x), fl = (L.x < 4 ? this.wallH : av * .72) + L.r * .92;
      if (L.y < fl) { const imp = -L.vy; if (L.drum && L.x > 10 && (imp > 130 || L.t > 1.6)) { this.burst(L); this.logs.splice(k, 1); continue; } L.y += (fl - L.y) * .6; if (imp > 130) { this.emit('thud', { x: L.x, y: fl - L.r, z: L.z, p: imp, log: 1 }); L.vyaw = rr(-.5, .5) * Math.min(1, imp / 500); } L.vy = imp > 130 ? imp * rr(.22, .36) : 0; const sl = (this.topIn(L, L.x - 16) - this.topIn(L, L.x + 16)) / 32; L.vx += clamp(sl, -.25, 1.6) * 1250 * dt; L.w = L.vx / L.r; if (av < 14 && L.x > 10) L.vx *= .9955; }
      L.vx = Math.min(L.vx, 640); L.w = L.w === undefined ? 8 : L.w; L.rot += L.w * dt;
      for (let i=0; i<this.n; i++) {
        const dy = this.y[i] - L.y;
        if (axis) {
          // hit 是所有伤害共用的受击闪光。按每根木头和丧尸的稳定编号去重。
          if (!logTouches(this,i,L,axis) || L.struck.has(this.id[i])) continue;
          L.struck.add(this.id[i]);
        } else {
          const R = L.r + 9, dx = this.x[i]-L.x;
          if (dx > R+8 || dx < -R || dy > R || dy < -R-12 || Math.abs(this.z[i]-L.z) > L.hl+.03 ||
              dx*dx + dy*dy > (R+5)**2 || (this.hit[i] > .75 && !this.st[i])) continue;
        }
        const v = Math.max(120,L.vx), up = dy > -4, was = this.st[i];
        this.fl[i] = up ? .55 : .3;
        this.tum[i] = GU + rr(.5,1.2);
        this.hurt(i, L.dmg * (v / 380) * (L.light && this.im[i] < .3 ? .65 : 1), 'log', 0, 0);
        const j = Math.min(1,this.im[i]*1.1);
        if (up && rand() < .75) {
          this.vx[i] = v * rr(.7,1.5) * j; this.vy[i] = rr(140,430) * j;
        } else {
          this.vx[i] += v * .4 * j; this.vy[i] += rr(-30,60);
        }
        if (!was) L.vx *= this.im[i] < .3 ? (L.hoop ? .94 : .88) : .9975;
      }
      if ((L.t > .8 && L.vx < 46) || L.t > 9) { L.rest = .001; this.emit('logend', { x: L.x, y: L.y, z: L.z }); } if (L.x > this.spawnX + 60) this.logs.splice(k, 1);
    }
  },
  // 强光：几秒钟里把灯开到头，照着的走不动、冒烟
  glare(x, y, T = 5.5) { const L = x === undefined ? this.light : this.lights[x > this.midL ? 1 : 0]; L.hot = L.hot0 = T; if (x !== undefined) { L.x = L.tx = L.gx = x; L.y = L.ty = L.gy = y; L.vx = L.vy = 0; } this.emit('glare', {}); return true; },
  glareStep(dt, L) { L.hot -= dt; L.k = (L.k || 0) + 1; if (L.k % 6) return; for (let i = 0; i < this.n; i++) { if (!this.inL(L, this.sx(i), this.sy(i))) continue; if (this.st[i]) { this.ct[i] += .2; continue; } this.dz[i] = 1; this.eye[i] = 0; this.hp[i] -= 14 * dt * 6; if (rand() < .03) this.emit('sear', { x: this.x[i], y: this.y[i], z: this.z[i] }); if (this.hp[i] <= 0) this.kill(i, 'glare'); } },
  // ---------- 场上的东西 ----------
  fst(s, up = 0) { const L = FIELD[s.type].lv; return L[Math.min(L.length - 1, s.lv - 1 + up)]; },
  fCost(s, type) { const W = FIELD[type || s.type]; return s.type && s.lv >= W.lv.length ? 1e99 : Math.round(W.cost * (!s.type ? 1 : W.up ? W.up(s.lv) : FCOST[s.lv]) * FPOS[s.i]); },
  fldOpen(s) { return this.wall >= s.w; }, fldWhy(type) { return this.wall < FIELD[type].unlock ? '未解锁' : ''; }, fldC(s, type) { const v = this.fCost(s, type), t = type || s.type; return v > 1e90 ? null : t === 'wire' ? { part: v } : t === 'mine' ? { part: v, ammo: v * 2 } : { fuel: Math.ceil(v / 14), wood: v }; },
  buyField(s, type) { const c = this.fldC(s, type); if (!c || !this.fldOpen(s) || !s.type && this.fldWhy(type) || !this.can(c)) return false; this.pay(c); if (!s.type) { s.type = type; s.lv = 1; s.armed = 1; } else s.lv++; this.emit('build', { x: s.x, z: .3, y: 0, i: -1 }); return true; },
  // 几万只的时候每道工事都要过一遍全体：先比横坐标，绝大多数一眼就跳过；没装好的地雷、没烧起来的火沟不用看
  fieldStep(dt) {
    const { x: xs, y: ys, st } = this;
    // 炸断的路面：坑里的爬不出来、绊倒，旁边的贴着两边挤过去
    for (let k = this.craters.length - 1; k >= 0; k--) { const C = this.craters[k]; if ((C.t += dt) > C.T || this.phase !== 'night') { this.craters.splice(k, 1); continue; } for (let i = 0, n = this.n; i < n; i++) { const dx = xs[i] - C.x; if (dx > C.r + 16 || dx < -C.r || st[i] || this.tp[i] || ys[i] > 60) continue; const big = this.type[i] > 8, q = dx / C.r, hz = .37 * Math.sqrt(Math.max(.05, 1 - q * q)), dz = this.z[i] - C.z; if (Math.abs(dz) < hz) { this.slow[i] = Math.min(this.slow[i], big ? .5 : .1); if (!big) { if (this.vx[i] < 0) this.vx[i] *= .72; if (this.tum[i] <= 0 && rand() < dt * .8) this.tum[i] = GU + rr(.4, 1.2); if (rand() < .05) this.lane[i] = clamp(this.lane[i] + (dz < 0 ? -1 : 1), 0, LANES - 1); } } else { this.slow[i] = Math.min(this.slow[i], big ? .8 : .45); if (!big && this.vx[i] < -this.sp[i] * .5) this.vx[i] *= .86; } } }
    // 火力封锁：墙根前这一段走不动，已经在墙根、尸堆上的不管
    if (this.blockT > 0) for (let i = 0; i < this.n; i++) { const x = this.x[i]; if (x < 34 || x > 190 || this.st[i] || this.tp[i] || this.bossOf(i)) continue; const big = this.type[i] > 9; this.slow[i] = Math.min(this.slow[i], big ? .35 : .06); if (this.vx[i] < 0) this.vx[i] *= big ? .9 : .7; }
    for (const s of this.fslots) { if (!s.type) continue; const S = this.fst(s); if (s.type === 'mine' && !s.armed) { s.cd -= dt; if (s.cd <= 0) { s.armed = 1; } }
      if (s.type === 'trench') s.on += ((this.phase === 'night' && this.horde ? 1 : 0) - s.on) * .03;
      if (this.phase !== 'night' || s.type === 'mine' && !s.armed || s.type === 'trench' && s.on <= .5) continue; const w = s.type === 'wire' ? S.k * WIREW / 2 + 5 : s.type === 'mine' ? 12 : 22;
      for (let i = 0, n = this.n; i < n; i++) { const dx = xs[i] - s.x; if (dx > w || dx < -w || st[i] || ys[i] > 34) continue;
        if (s.type === 'wire') { this.slow[i] = S.slow * (1 - (this.stakeK || 0)); this.hp[i] -= S.dps * (1 + (this.wireK || 0)) * dt; if (this.kd[i] === 8) { this.slow[i] = 1; continue; } if (this.hp[i] <= 0) this.kill(i, 'wire'); else if (DON) this.shock(i, s, dt); n = this.n; }        // 打死了能分裂的会多出几只
        else if (s.type === 'mine') { if (rand() < .25) { s.armed = 0; s.cd = S.cd; for (const z of [.2, .5, .8]) this.bang(s.x + rr(-8, 8), 14, z, S.W, S.N, 'mine', null, 1); break; } }
        else if (rand() < S.p) { this.ignite(i, S.dps, .01); n = this.n; } } }
  },
};
