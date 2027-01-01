// 盐角港的守法：看潮水（设计稿“盐角港”）。八夜一个来回，早就算得出来，潮水表能看到后三天。
// 退潮的夜里滩全露着，尸潮铺开了走，慢一点、多一点；涨潮的夜里路只剩中间一条，一部分丧尸从水底走，到跟前才冒出来，在水里只有深弹打得到。
// 退潮的白天小队能去搜搁浅的船（places.js 里带 low 的），涨潮去不了。挂在 Sim 上用，别的据点里全是空转；水面画在 tideart.js
import { MAPID } from './realm.js';
import { here } from './stage.js';
import { LANES, rand, rr, clamp } from './base.js';
import { bossAt, bossName } from './boss.js';
export const TON = MAPID === 'port';
const PER = 8, LOW = .3, HIGH = .7, TN = ['退潮', '平潮', '涨潮'];
// 第 n 夜的水位，0 退到底，1 涨到顶。鲸和鬼船要有水才来得了，拖锚的趁退潮
export const tideAt = n => {
  const b = TON && bossAt(n) ? bossName(bossAt(n)) : '', q = .5 + .5 * Math.cos((n - 7) / PER * Math.PI * 2);
  return b === '鲸' || b === '鬼船' ? Math.max(.92, q) : b === '拖锚的' ? Math.min(.08, q) : q;
};
export const tideK = v => v < LOW ? 0 : v > HIGH ? 2 : 1, tideName = v => TN[tideK(v)];
export const Tide = {
  tideInit() { this.deep = []; this.deepQ = null; this.tideV = TON ? tideAt(this.night || 1) : 0; },
  get tide() { if (!TON) return 0; if (this.tdN !== this.night) { this.tdN = this.night; this.tdV = tideAt(this.night); } return this.tdV; },
  // 出怪的时候问一句：该走哪条道；涨潮的时候一部分下水，返回 -1
  tideLane(ty, kd, Q) {
    const k = tideK(this.tide); if (k === 0) return (rand() * LANES) | 0;
    if (k === 2 && ty < 3 && rand() < .4) { this.deepIn(ty, kd, Q); return -1; }
    const w = k === 2 ? .42 : .8; return clamp(((.5 + (rand() - .5) * w) * LANES) | 0, 0, LANES - 1);
  },
  get tideRun() { return [.92, 1, 1.04][tideK(this.tide)]; }, get tideHk() { return TON ? [1.14, 1, 1][tideK(this.tide)] : 1; },
  // ---- 水底下的 ----
  // 一伙一伙走：攒够一伙再下水，顺着路两边的深水过来
  deepIn(ty, kd, Q) {
    let g = this.deepQ; if (!g) g = this.deepQ = { q: [], cap: Math.round(rr(12, 20) + Math.min(26, (this.lv || 0) * .4)), t: 0 };
    g.q.push([ty, kd, !!Q?.small]); if (g.q.length >= g.cap) this.deepGo();
  },
  deepGo() { const g = this.deepQ; if (!g?.q.length) return; this.deepQ = null; const s = rand() < .5; this.deep.push({ id: ++this.uid, x: this.spawnX + rr(-40, 60), z: s ? rr(.05, .22) : rr(.78, .95), at: rr(210, 430), v: rr(30, 40), q: g.q, w: rand() * 9, up: 0 }); },
  tideStep(dt) {
    const want = this.tide; this.tideV += clamp(want - this.tideV, -dt / 40, dt / 40); if (this.phase !== 'night') { if (this.deep.length && this.phase !== 'day') this.deep.length = 0; return; }
    // 路两边是水，走在路上的被挤回中间；快到墙根地势高，才散得开
    if (want > HIGH && this.tick % 3 === 0) { const { x, z, st, tp, n } = this; for (let i = 0; i < n; i++) if (x[i] > 330 && !st[i] && !tp[i]) { const d = z[i] - .5; if (d > .27) z[i] -= Math.min(.02, d - .27); else if (d < -.27) z[i] += Math.min(.02, -.27 - d); } }
    if (this.deepQ && ((this.deepQ.t += dt) > 7 || !this.queue.length)) this.deepGo();
    for (let k = this.deep.length - 1; k >= 0; k--) {
      const g = this.deep[k]; g.w += dt; if (g.st > 0) g.st -= dt; else if (g.x > g.at) g.x -= g.v * dt * (this.plans.buoy ? .75 : 1);
      else { if (!g.up) this.emit('surface', { x: g.x, z: g.z, n: g.q.length }); g.up += dt; for (let m = Math.min(g.q.length, Math.max(1, Math.ceil(dt * 22))); m-- > 0;) this.deepOut(g, g.q.pop()); }
      if (!g.q.length) this.deep.splice(k, 1);
    }
  },
  deepOut(g, [ty, kd, small], dead) {
    const l = clamp(((g.z + rr(-.07, .07)) * LANES) | 0, 0, LANES - 1), i = this.add(ty, g.x + rr(-46, 46), l); if (i < 0) return -1;
    if (kd) this.kdSet(i, kd); this.sp[i] *= small ? 1 : 1.25; this.soak?.(i); if (!dead) { this.vy[i] = rr(60, 130); this.y[i] += 6; } return i;
  },
  // 深弹、近处落水的重炮：在水里炸开，震死的翻着肚皮浮上来
  deepBang(x, z, R, dmg, by = 0) {
    let n = 0; for (const g of this.deep) {
      const dx = (g.x - x) / R, dz = (g.z - z) * 190 / R, d = dx * dx + dz * dz; if (d > 1) continue; const m = Math.min(g.q.length, Math.ceil(dmg / 60 * (1 - d * .7))); g.st = Math.max(g.st || 0, 1.4);
      for (let j = 0; j < m; j++) { const i = this.deepOut(g, g.q.pop(), 1); if (i < 0) break; if (by) this.by[i] = by; this.vy[i] = rr(120, 260); this.hurt(i, 9999, 'depth', rr(-60, 60), 0); n++; }
    }
    return n;
  },
  // 深弹手找哪儿扔：离墙近的、人多的先来
  deepAim(x0, x1) { let b = null, v = 0; for (const g of this.deep) if (g.x >= x0 && g.x <= x1) { const q = g.q.length / (1 + Math.max(0, g.x - g.at) / 260); if (q > v) { v = q; b = g; } } return b; },
  get deepN() { return this.deep.reduce((a, g) => a + g.q.length, 0) + (this.deepQ?.q.length || 0); },
  // 搁浅的船：今天的潮水让不让去。去了几夜才到，按出发那天看
  tideShut(low) { return TON && low && tideK(this.tide) === 2 ? '涨潮，去不了' : ''; },
  // 拆船：钢材主要从这儿来，顺带一点木料
  wreckStep(dt) { if (!TON) return; const v = this.units('拆船'); if (v) { this.add1('steel', v * dt * .0058 * (1 + .012 * here(this.hourN))); this.add1('wood', v * dt * .02); } },
  // ---- 打鱼和晒盐：码头上派了鼠鼠，每天亮一批 ----
  portDay() {
    if (!TON) return; const n = this.units('码头'), k = tideK(this.tide) === 1 ? 1.35 : 1; if (!n) return;
    const f = n * 1.5 * k, got = {}; got.fish = this.tPut('fish', f * .8); got.meat = this.tPut('meat', f * .5 * (this.plans.canning ? 1.8 : 1)); got.spice = this.tPut('spice', n * .5 * (this.plans.saltpan ? 1.7 : 1)); if (!this.quiet) this.emit('fish', { got });
  },
};
