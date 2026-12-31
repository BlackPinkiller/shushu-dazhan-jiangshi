// Boss 仗怎么打（12-27 她说“boss现在都是会被秒掉的…没有boss的样子, 也对不起他的压迫感, 也没有挑战”）。十个共用一套，挂在 Sim 上用：
// 血分三段，打到刻度停住、怒吼一次，后面更快更凶，还招来一批丧尸；隔一阵蓄力放一次大招，蓄力那几秒打够了就打断，踉跄一阵、多挨一半伤害。塔顶手动打中的，打断起来顶用得多
import { LANES, GU, rand, rr, clamp } from './base.js'; import { KDN } from './foe2.js'; import { SOFT } from './mobs.js';
export const gateOf = k => k === 2 ? [.8, .4, 0] : [2 / 3, 1 / 3, 0];        // 血条上刻度在哪；铁甲巨尸头一段是那层甲，短一点
// n 界面上写的名字，T 蓄力几秒，need 打掉总血的几成能打断，cd 三段各隔多久来一次，at 走到多近才放
export const HEAVY = {
  glac: { n: '冰墙冲撞', T: 3.4, need: .045, cd: [14, 12, 10], at: 128 },
  pylon: { n: '电弧横扫', T: 3.3, need: .044, cd: [16, 14, 12], at: 690 },
  deep: { n: '泥水冲墙', T: 3.6, need: .04, cd: [14, 12, 10], at: 460 },
  furn: { n: '开炉喷火', T: 3.2, need: .055, cd: [13, 11, 9], at: 660 },
  magn: { n: '吸附装甲', T: 3.4, need: .045, cd: [16, 14, 11], at: 680 },
  cast: { n: '双拳砸墙', T: 3.2, need: .04, cd: [13, 11, 9], at: 132 },
  haul: { n: '抡锚钩墙', T: 3, need: .045, cd: [11, 9, 7], at: 212 },
  whale: { n: '鲸尾拍岸', T: 3.4, need: .042, cd: [15, 12, 10], at: 375 },
  ghost: { n: '放下跳板', T: 3, need: .04, cd: [10, 10, 10], at: 0 },
  butch: { n: '重劈', far: '投掷', T: 3, need: .06, cd: [13, 11, 9], at: 760 }, giant: { n: '砸墙', far: '震地', T: 3.2, need: .055, cd: [14, 12, 10], at: 620 }, iron: { n: '砸墙', far: '冲撞', T: 3.2, need: .05, cd: [15, 12, 10], at: 760 },
  brood: { n: '产卵', T: 3.4, need: .055, cd: [15, 12, 10], at: 800 }, king: { n: '俯冲', T: 3.3, need: .06, cd: [8, 7, 6], at: 0 }, tower: { n: '倾倒', T: 3.2, need: .05, cd: [15, 12, 10], at: 520 },
  digm: { n: '掀地', T: 3, need: .05, cd: [9, 8, 7], at: 700 }, hurl: { n: '连投', T: 3.2, need: .05, cd: [17, 14, 11], at: 960 }, wail: { n: '哀嚎', T: 3, need: .05, cd: [16, 13, 11], at: 760 }, lord: { n: '号令', T: 3.4, need: .045, cd: [18, 15, 12], at: 760 },
};
// 站在远处的几个，三段各停在多远；最后一段压到墙根的，跟着砸墙
const HOLD = { glac: [101, 101, 101], pylon: [360, 228, 106], deep: [107, 107, 107], furn: [430, 265, 94], magn: [470, 310, 96], cast: [98, 98, 98], brood: [470, 300, 92], tower: [400, 260, 92], digm: [200, 200, 200], hurl: [880, 700, 520], wail: [420, 300, 170], lord: [520, 330, 92] };
const RUN = [1, 1.3, 1.55], QUICK = [1, .82, .66];        // 三段各走多快、平时出招隔多久
export const BossAct = {
  bossOf(i) { const b = this.boss; return b && !b.bird && b.id === this.id[i] ? b : null; },
  // 喷火烧死的尸群能把火带到首领脚下，霰弹打碎着火的丧尸也能引燃。
  // 火势在各喷火手之间共用，离开火场、转阶段都会熄灭。
  kindleBoss(i, scatter) {
    const b = this.boss;
    if (!b?.in || b.bird || b.hide || b.roar > 0 || this.type[i] >= 9 || this.onDeck(i)) return;
    const s = this.slots[this.by[i] - 1];
    if (s?.G?.cl !== 'fire') return;
    const j = this.el.find(j => this.id[j] === b.id && !this.st[j]);
    if (j === undefined || this.clad(j)) return;
    const reach = s.K.fx?.hot ? 165 : 125;
    const dx = this.x[j]-this.x[i], dz = (this.z[j]-this.z[i])*170;
    if (dx*dx + dz*dz > reach*reach) return;
    const h = b.hearth ||= { fuel:0, spent:0, tick:0 };
    if (h.spent>=b.mhp*.07-.001) return;
    h.fuel = Math.min(8,h.fuel + (scatter ? 1.3 : .8));
    h.x = this.x[j]; h.z = this.z[j]; h.by = this.by[i]; h.g = s.g;
    h.who = this.burnOwners?.get(this.id[i]);
  },
  bossHeat(i,b,dt) {
    const h = b.hearth;
    if (!h || h.fuel <= 0) return;
    if (b.hide || this.clad(i) || Math.hypot(this.x[i]-h.x,(this.z[i]-h.z)*170)>125) {
      h.fuel = 0;
      return;
    }
    h.fuel = Math.max(0,h.fuel-dt);
    if ((h.tick -= dt)>0 || h.fuel<1 || b.roar>0) return;
    h.tick = .5;
    const d = Math.min(48*h.fuel, b.mhp*.004, (b.mhp*.07-h.spent)/(b.sta>0 ? 1.5 : 1));
    if (d<=0) return;
    const wp = this.wp;
    this.wp = h.g;
    const damage = this.bossTake(b,this.hp[i],d,'fire');
    this.wp = wp;
    h.spent += damage;
    this.hp[i] -= damage;
    this.hit[i] = 1;
    if (h.spent>=b.mhp*.07-.001) h.fuel=0;
    if (this.hp[i]<=0) {
      this.by[i] = h.by;
      this.burnOwners?.set(this.id[i], h.who);
      this.kill(i,'fire',1);
      return true;
    }
  },
  // 冲击只能帮助打断蓄力，不能替代主伤害。霰弹和各炮组共享额度。
  bossShock(b, amount) {
    const c = b.ch;
    if (!c || !(amount>0)) return;
    const used = c.shock || 0;
    c.shock = Math.min(c.need*.42, used+amount);
    c.got += c.shock-used;
  },
  // 正在吼、在蓄力、被打断了：站着不动，平时的招也不出
  bossBusy(b) { return b.roar > 0 || b.sta > 0 || !!b.ch; },
  bossRun(b) { return b.rush > 0 ? 3.4 : RUN[b.ph]; }, bossQ2(i) { const b = this.bossOf(i); return b ? QUICK[b.ph] : 1; },
  // 挨一下实际掉多少：还没走进画面的时候远处那些炮削不动它，吼的时候几乎打不动，踉跄的时候多掉一半；一下打不穿刻度
  bossTake(b, hp, d, c) {
    if (b.k >= 10) d = this.mapDamage(b, d, c);
    if (c === 'aa' && !b.bird) d *= .55;        // 防空炮平射打大个的，穿不深
    if (!b.in) d *= .15; else if (b.roar > 0) d *= .1; else if (b.sta > 0) d *= b.k === 16 ? 2 : 1.5; if (b.ch) b.ch.got += d; const g = gateOf(b.k)[b.ph] * b.mhp; return b.ph < 2 && hp - d < g ? Math.max(0, hp - g) : d;
  },
  // 塔顶手动打中蓄力的 Boss：按这枪多久打一发算，准准地打它两秒上下就能打断，拿什么枪都一样
  bossPoke(j, G, bird) { const b = this.boss; if (!b?.ch || this.myAuto || (bird ? b.bird !== bird : b.id !== this.id[j]) || b.ch.pk === this.tick) return; b.ch.pk = this.tick; b.ch.got += b.ch.need * Math.min(.5, .45 * 60 / Math.max(10, G.rpm || 60)); },
  bossAt3(i, b) { return b.bird ? { x: b.bird.x, y: b.bird.y, z: b.bird.z } : { x: this.x[i], y: this.y[i], z: this.z[i], i }; },
  bossRoar(i, b, first) {
    b.roar = first ? 1.7 : 2.4; b.ch = null; b.sta = 0; b.rush = 0; const p = this.bossAt3(i, b); this.emit('bossroar', { ...p, ph: b.ph, first }); if (!b.bird) this.scare(); for (let j = 0; j < this.n; j++) if (!this.st[j] && Math.abs(this.x[j] - p.x) < 330) this.mad[j] = Math.max(this.mad[j], 6);
    if (!first) { const n = Math.round(clamp(this.plan.H * (b.ph > 1 ? .12 : .09), 24, 1600)); this.queue.push({ n, rate: n / 5 }); }
  },
  // 每步先走这儿；返回真，平时的招这一步就不出了
  bossCore(i, b, dt) {
    const p = this.bossAt3(i, b), hp = b.hp, H = HEAVY[BKEY[b.k]]; if (b.rush > 0 && (b.rush -= dt) <= 0) b.rush = 0;
    if (!b.in && (b.bird ? p.x < 420 : p.x < Math.min(1000, this.viewR - 90) || p.x < b.hold + 70)) { b.in = 1; this.bossRoar(i, b, 1); }
    if (b.ph < 2 && hp <= gateOf(b.k)[b.ph] * b.mhp + 1) { b.ph++; if (b.k === 14) this.whaleSplit(i,b); if (b.k === 11) this.magnetPlate(b); b.hearth = null; b.bigT = Math.min(b.bigT, 5); this.bossRoar(i, b); }
    if (HOLD[BKEY[b.k]]) { b.hold = HOLD[BKEY[b.k]][b.ph]; if (b.k !== 16 && p.x < 125 && !this.bossBusy(b) && (b.claw = (b.claw ?? 1.5) - dt) <= 0) { const lord = BKEY[b.k] === 'lord'; b.claw = rr(2.8, 3.8); b.hitT = .75; this.bossSlam(p.z, lord ? 5 : 3, lord ? 20 : 14, lord ? 34 : 26, lord ? .1 : .07); } }
    if (b.hitT > 0) b.hitT -= dt; if (b.roar > 0) { b.roar -= dt; return true; } if (b.sta > 0) { b.sta -= dt; return true; }
    const c = b.ch; if (c) {
      if (c.got >= c.need) { b.ch = null; b.sta = b.k === 17 ? 5 : b.k === 16 ? 4.5 : 3.8; if (b.k === 17) this.emit('backarc', { ...p, id: b.id }); b.brk = (b.brk || 0) + 1; b.bigT = H.cd[b.ph]; if (b.k === 13) this.loseAnchor(i,b); this.emit('bossbreak', p); return true; }
      if ((c.t += dt) < c.T) return true; b.ch = null; b.hitT = .75; b.bigT = H.cd[b.ph]; this.bossBig(i, b, c.far, p); return true;
    }
    if (b.bird || p.x > H.at || b.k === 11 && !b.bare) return b.rush > 0; b.bigT -= dt; if (b.bigT <= 0 && !b.hide && !(b.rush > 0) && ( this.es[i] !== 1 && this.es[i] < 4)) this.bossCharge(i, b); return !!b.ch || b.rush > 0;
  },
  bossCharge(i, b) { const H = HEAVY[BKEY[b.k]], far = H.far && !b.bird && this.x[i] > 130 ? 1 : 0; b.ch = { t: 0, T: H.T, need: H.need * b.mhp, got: 0, far, n: far ? H.far : H.n }; this.emit('bosscharge', { ...this.bossAt3(i, b), n: b.ch.n }); },
  // 砸在墙头上：离得近的几只挨着，墙掉耐久
  // 砸在墙头上：离得最近的 n 只前排挨一下，p0～p1 秒抬不起头。降级的 Boss 出手轻（mobs.js 的 SOFT）
  frontHit(z, n, lo, hi, p0, p1) { const [kn, kd, kp] = SOFT[this.soft | 0], L = this.slots.filter(s => s.r && s.row === 'front').sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z)).slice(0, Math.ceil(n * kn)); for (const s of L) this.wound(s, rr(lo, hi) * kd, rr(p0, p1) * kp); },
  bossSlam(z, n, lo, hi, w) { this.frontHit(z, n, lo, hi, 2, 3); this.batter(w); this.emit('gslam', { x: 2, y: this.wallH * .9, z }); },
  bossToss(x, z, n, sp = .3) { for (let q = 0; q < n; q++) this.hurlNew({ T: 1 + x / 640 + q * .16, arc: 90 + x * .06, x0: x - 24, y0: 150 * this.gk(), z: clamp(z + rr(-sp, sp), .05, .95), x1: rr(-46, -16), v: (rand() * 8) | 0 }); this.emit('throw', {}); },
  bossBig(i, b, far, { x, y, z }) {
    const k = BKEY[b.k], ph = b.ph; this.emit('bosshit', { x, y, z, k });
    if (b.k >= 10) return this.mapBig(i, b, { x, y, z });
    if (k === 'butch') far ? this.bossToss(x, z, 3 + ph) : this.bossSlam(z, 3 + ph, 20, 36, .15);
    else if (k === 'giant' && far) { this.emit('gslam', { x: x - 30, y: 0, z }); for (const s of this.slots) if (s.r && s.row !== 'tower' && rand() < .7) s.pin = Math.max(s.pin, rr(1.4, 2.6)); for (let j = 0; j < this.n; j++) if (!this.st[j] && this.x[j] < x) this.mad[j] = Math.max(this.mad[j], 6); }
    else if (k === 'iron' && far) { b.rush = 5; b.ram = 1; }
    else if (k === 'giant' || k === 'iron') this.bossSlam(z, 4 + ph, 24, 42, .17);
    else if (k === 'brood') { this.broodOut(i, 0, 12 + 4 * ph); this.broodOut(i, 1, 4 + ph); }
    else if (k === 'tower') this.bossToss(x, z, 6 + ph, .45);
    else if (k === 'digm') { this.bossSlam(z, 4, 12, 22, .09); for (let q = 0; q < 5 + ph; q++) { const j = this.spawnElite(6, clamp((z * LANES + rr(-3.5, 3.5)) | 0, 0, LANES - 1)); if (j < 0) break; this.x[j] = this.ax[j] = this.px[j] = rr(90, 260); this.kdSet(j, KDN.dig); this.emit('birth', { x: this.x[j], y: 20, z: this.z[j] }); } }
    else if (k === 'hurl') for (let q = 0; q < 2 + ph; q++) this.rockNew(x, z, q * .35);
    else if (k === 'wail') {
      // 哀嚎：离得越近，墙上被震伤的越多
      const L = this.slots.filter(s => s.r && s.row !== 'tower'); for (let q = Math.round((3 + 2 * ph) * clamp(1.25 - x / 800, .5, 1)); q > 0 && L.length; q--) { const s = L.splice((rand() * L.length) | 0, 1)[0]; this.wound(s, rr(22, 38), rr(1.6, 2.6)); }
      this.dark = this.bLv('radio') > 1 ? 2 : 8; for (let q = 0; q < 3 + ph; q++) this.do8(i); this.do5(i); }
    else if (k === 'lord') { if (this.guardLow()) this.packGo(4 + ph); this.do5(i); for (let q = 0; q < this.n; q++) if (!this.st[q]) this.mad[q] = Math.max(this.mad[q], 5); }
  },
  // 冲到墙根：撞上去
  bossRam(i, b) { if (!b.ram || this.x[i] > 110) return; b.ram = b.rush = 0; b.hitT = .75; this.bossSlam(this.z[i], 4 + b.ph, 22, 38, .2); this.emit('bosshit', { x: this.x[i], y: this.y[i], z: this.z[i], k: 'iron' }); },
  // 倒下来压着的一片
  bossFall(x, z) { for (let j = 0; j < this.n; j++) { if (this.st[j] || this.type[j] > 8) continue; const dx = this.x[j] - x, dz = Math.abs(this.z[j] - z); if (Math.abs(dx) > 190 || dz > .5) continue; const u = 1 - Math.abs(dx) / 190; this.fl[j] = .4; this.tum[j] = GU + rr(.8, 1.8); this.vx[j] += (dx < 0 ? -1 : 1) * 210 * u; this.vy[j] += 150 * u; if (Math.abs(dx) < 90 && dz < .28) this.hurt(j, 420, 'log', 0, 0); } },
};
export const BKEY = ['butch', 'giant', 'iron', 'brood', 'king', 'tower', 'digm', 'hurl', 'wail', 'lord', 'furn', 'magn', 'cast', 'haul', 'whale', 'ghost'];
BKEY[16] = 'glac'; BKEY[17] = 'pylon'; BKEY[18] = 'deep';
