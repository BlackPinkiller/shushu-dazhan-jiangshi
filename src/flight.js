// 城防直射弹。场景一米为 M 个单位。速度是游戏里各类枪的档位，弹能沿用弹药表。
import { M, SHX, SHY, clamp } from './base.js';
const speed = { pistol: 390, smg: 410, rifle: 770, shot: 435, lmg: 790, hmg: 830, snip: 860, aa: 910 };
export function trajectory(G, A, distance) {
  const metres = distance / M, v = (speed[G.cl] || 640) * clamp((A.dep / 1700) ** .055, .88, 1.12);
  const drag = 1 + metres * (v < 550 ? .0019 : .0008), time = metres * drag / v;
  return { time, drop: 4.905 * M * time * time, energy: 1 / (drag * drag) };
}

// 射击时固定方向和提前量。飞行中目标可能被击倒、变道或让别的丧尸挡住。
export const Flight = {
  round(s, G, A, i, show) {
    const p = this.muzzle(s), z = this.z[i], y = this.mid(i), x = this.x[i];
    if (this.onDeck(i) || x < 45) return this.pierce(s, G, A, i, show);
    const d = Math.hypot(x - p.x, y - p.y, (z - p.z) * 170);
    const { time, drop, energy } = trajectory(G, A, d);
    const skill = G.cl === 'snip' ? .65 + .35 * s.K.sniper : .8;
    const lead = clamp(this.vx[i], -240, 160) * time * skill;
    const aim = Math.max(0, x + lead);
    const targetY = y + clamp(this.vy[i], -140, 140) * time * skill;
    const q = { p, origin: s, G, A, i, id: this.id[i], z, x: aim, y: targetY, left: time, drop, energy,
      who: s.r, K: s.K, hk: s.hk, fk: s.fk, act: s.act, dir: s.dir };
    (this.rounds ||= []).push(q);
    show(aim + z * SHX, targetY + z * SHY, -1, undefined, undefined, 0, z, time, drop / 4);
  },
  flightStep(dt) {
    const L = this.rounds;
    if (!L?.length) return;
    let n = 0;
    for (const q of L) {
      q.left -= dt;
      if (q.left > 0) { L[n++] = q; continue; }
      const { origin: s, G, A, p, x, y, z, K } = q;
      let i = q.i;
      if (i >= this.n || this.id[i] !== q.id) i = this.id.subarray(0, this.n).indexOf(q.id);
      // 射线越过尸堆时按抛物线高度判断，短时飞行只在抵达时查一次空间网格。
      const front = this.fore(p, x, y, z, i, true, q.drop);
      if (front >= 0) i = front;
      else if (i < 0 || this.st[i] || this.onDeck(i) || Math.abs(this.x[i] - x) > 2.8 * this.r[i] + 4 ||
        Math.abs(this.mid(i) - y) > this.r[i] * 1.7 + 5 || Math.abs(this.z[i] - z) * 170 > this.r[i] + 5) continue;
      const owner = s.r === q.who && s.g === G.id;
      const a = { ...q, i: s.i, z: p.z, row: s.row, g: G.id, r: q.who, kills: 0, cold: owner ? s.cold : 0, h3: owner ? s.h3 : 0,
        fk: (q.fk || 1) * q.energy };
      this.wp = G.id; this.byMe = +(s.i < 0); this.exK = K.fx?.exec; this.bhd = K.fx?.behead; this.apA = K.fx?.bap;
      if (A.mark) { this.markT = 1.2; this.markX = this.x[i]; }
      const before = this.kills;
      this.pierce(a, G, A, i, (x1,y1,h) => this.emit('imp', { g: G.id, z: this.z[i], x: this.sx(i), y: this.sy(i) + this.up(i), h, p: A.dep }), p);
      if (owner) {
        s.kills += a.kills; s.hd = (s.hd || 0) + (a.hd || 0); s.h3 = a.h3; s.cold = a.cold;
        if (a.nrT) s.nrT = a.nrT;
        if (q.act === 'sure' && !a.act && s.act === 'sure') s.act = '';
        if (q.act === 'reap' && this.kills > before) { s.cd = .1; s.tid = -1; if (G.mag > 1) s.mag = Math.min(G.mag, s.mag + 1); }
      }
      this.wp = ''; this.byMe = this.exK = this.bhd = this.apA = this.ap = 0;
    }
    L.length = n;
  },
};
