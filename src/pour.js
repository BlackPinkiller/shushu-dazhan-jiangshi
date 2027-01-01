// 钢厂的守法：倒钢水（设计稿“红烟囱钢厂”）。墙头天车吊着钢包，丧尸堆到墙根就倒下去，一浇一大片。
// 铁渣冷了把墙根垫高，丧尸更好爬；白天派鼠鼠去炉前铲，铲出来就是钢材，城墙和炮塔都要它。炉子每天烧木料，断了就没有钢水。
// 倒多了渣就高，少倒又没钢，这一进一出是钢厂的取舍。挂在 Sim 上用，别的据点里全是空转；画在 pourart.js
import { MAPID } from './realm.js';
import { here } from './stage.js';
import { clamp } from './base.js';
import { bossReheat } from './foe3.js';
export const ON = MAPID === 'mill';
// 倒在哪儿：离墙多远、占多宽、纵深中间一大片。墙根的渣也堆在这一片
export const PX = 58, PRX = 78, PZ = .5, PRZ = .4;
const FILL = 26, FLOW = 2.4, DMG = 900;        // 几秒接满一包、倒几秒、每秒伤害（tools/tune.mjs 照钢厂的家当量的）
const SLAGH = 52, PUT = .17, STEEL = 42;        // 渣堆满有多高、一包添几成、铲掉一整堆出多少钢
const WOOD = h => Math.round(32 + 1.1 * here(h));
export const slagShape = (x, z) => clamp((PX + PRX - x) / 70) * clamp(1.25 - (Math.abs(z - PZ) / .5) ** 3);
export const Pour = {
  pourInit() { this.slag = 0; this.kiln = 1; this.ladle = 0; this.slagHot = 0; this.cr = { st: 0, t: 0, x: 0, tilt: 0 }; this.autoPour = 1; this.pool = 0; this.pourN = 0; },
  get fuelNeed() { return Math.round(WOOD(this.hourN) * (this.plans.blast2 ? 1.5 : 1)); },
  get ladleT() { return FILL / (this.plans.blast2 ? 1.55 : 1); },
  slagY(x, z) { return x > PX + PRX ? 0 : this.slag * SLAGH * (this.plans.granul ? .6 : 1) * slagShape(Math.max(0, x), z); },
  // 倒：满了或者至少有小半包才倒得动
  pourGo() { if (!ON || this.cr.st || this.ladle < .35 || this.phase === 'day') return false; this.cr.st = 1; this.cr.t = 0; this.cr.k = this.ladle; this.emit('crane', { s: 'out' }); return true; },
  inPour(i, k = 1) { const x = this.x[i]; if (x < -6 || x > PX + PRX * k) return 0; const a = (x - PX) / (PRX * k), b = (this.z[i] - PZ) / (PRZ * k), d = a * a + b * b; return d < 1 ? 1 - d * .55 : 0; },
  pourStep(dt) {
    const c = this.cr; if (this.slagHot > 0) this.slagHot = Math.max(0, this.slagHot - dt / 38);
    if (this.phase !== 'night') { if (c.st && c.st < 4) { c.st = 4; c.t = 0; } } else if (this.kiln && !c.st && this.ladle < 1) this.ladle = Math.min(1, this.ladle + dt / this.ladleT);
    c.t += dt; const big = this.plans.ladle2 ? 1.16 : 1;
    if (c.st === 1) { c.x = Math.min(1, c.x + dt / .9); if (c.x >= 1) { c.st = 2; c.t = 0; } }
    else if (c.st === 2) { c.tilt = Math.min(1, c.t / .6); if (c.t >= .6) { c.st = 3; c.t = 0; this.pourN++; this.milestones.pour = 1; this.emit('pour', { x: PX, z: PZ, k: c.k }); } }
    else if (c.st === 3) {
      this.ladle = Math.max(0, c.k * (1 - c.t / FLOW)); this.wp = 'pour'; this.byMe = false; const d = DMG * c.k * (this.plans.ladle2 ? 1.5 : 1) * dt * 3;
      if (this.tick % 3 === 0) for (let i = this.n - 1; i >= 0; i--) if (!this.st[i]) { const k = this.inPour(i, big); if (!k) continue; if (this.type[i] > 9) { const b = this.bossOf(i) || this.mobOf(i); if (b) bossReheat(b, .012); } this.hurt(i, d * k, 'melt', 0, 0); if (!this.st[i] && this.type[i] < 10) this.ignite(i, 26, 0); }
      this.wp = ''; this.slag = Math.min(1, this.slag + PUT * c.k * dt / FLOW * (this.plans.granul ? .75 : 1)); this.slagHot = 1; if (c.t >= FLOW) { this.ladle = 0; this.pool = 6; c.st = 4; c.t = 0; }
    } else if (c.st === 4) { c.tilt = Math.max(0, c.tilt - dt / .5); if (c.tilt <= 0) c.x = Math.max(0, c.x - dt / 1.1); if (c.x <= 0 && c.tilt <= 0) c.st = 0; }
    // 倒完一阵地上还烫，踩上来的接着烧
    if (this.pool > 0) { this.pool -= dt; if (this.tick % 12 === 0) for (let i = this.n - 1; i >= 0; i--) if (!this.st[i] && this.type[i] < 10 && this.y[i] < 40 + this.slag * SLAGH && this.inPour(i)) this.ignite(i, 16, 0); }
    if (this.autoPour && !c.st && this.ladle >= 1 && this.phase === 'night' && this.tick % 10 === 0 && this.pourWant()) this.pourGo();
  },
  // 自动什么时候倒：墙根挤了一片、尸堆起来了，或者大家伙走到跟前
  pourWant() { if (this.pile > .32) return true; let n = 0; const q = Math.max(1, this.n / 4000 | 0); for (let i = 0; i < this.n; i += q) if (!this.st[i] && this.inPour(i)) { n += this.type[i] > 9 ? 60 : this.type[i] > 3 ? 12 : 1; if (n * q >= 55) return true; } return false; },
  // 渣堆是实的：站在上头的脚底不能低过它
  slagFloor() {
    if (!(this.slag > .02)) return; const { x, y, z, r, vy, st, tp, con } = this;
    for (let i = this.n - 1; i >= 0; i--) { const X = x[i]; if (X > PX + PRX || X < 0 || tp[i]) continue; const f = this.slagY(X, z[i]) + r[i]; if (y[i] < f) { y[i] += Math.min(f - y[i], 2.4); if (vy[i] < 0) vy[i] = 0; con[i] = 1; } }
  },
  // 炉前的鼠鼠白天铲渣；一个都没派，闲着的自己去搭把手，慢一些
  slagCrew() { const n = this.units('炉前'); return n || Math.min(2, this.rats.filter(r => r.at === '休息' && !r.hurt && !r.out && !r.rt).length) * .45; },
  slagDig(dt) {
    if (!ON || this.phase === 'night' && !this.quiet || !(this.slag > 0)) return; const v = Math.min(this.slag, dt * this.slagCrew() * .0042 * (1 + (this.topFx('炉前', 'dig') || 0)));
    this.slag -= v; this.add1('steel', v * STEEL * (1 + .012 * here(this.hourN)) * (this.plans.granul ? 1.5 : 1));
  },
  // 每天亮一回：给炉子添木料。关着游戏的时候按平常倒几包算
  pourDay() {
    if (!ON) return; const w = this.fuelNeed, was = this.kiln; this.kiln = this.res.wood >= w ? 1 : 0; if (this.kiln) this.res.wood -= w; else if (was && !this.quiet) this.emit('cold', {});
    if (this.quiet && this.kiln) this.slag = Math.min(1, this.slag + .5);
  },
};
