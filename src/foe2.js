// 变种丧尸和后来的 Boss。变种是在原来那几种身上加一层：kd 记是哪一种（base 是照谁的身子走路、碰撞、画）。挂在 Sim 上用（在 foe.js 里并进去）
// 加一种：KD 里插一行（号往后排，存档不记），stage.js 的 foe 里写它第几段来，FOE（foe.js）里写图鉴
import { LANES, SHX, GU, TYPES, rand, rr, clamp } from './base.js';
const K = (id, base, o = {}) => ({ id, base, sp: 1, hp: 1, ...o });
export const KD = [null, K('helm', 0, { hp: 1.5 }), K('dog', 1, { hp: .6, sp: 1.3 }), K('fireman', 2, { hp: 1.5 }), K('split', 2, { hp: 1.2 }), K('shield', 4, { hp: 2.2, el: 1 }), K('bomb', 1, { hp: 3.2, sp: .9, el: 1 }), K('ram', 2, { hp: 3.4, sp: 2.5, el: 1 }), K('dig', 6, { hp: 1.5, sp: .8, el: 1 }), K('fog', 7, { hp: 1.4, el: 1 }), K('jump', 6, { hp: 1.3, sp: 1.15, el: 1 }), K('armor2', 4, { hp: 4.2, sp: 2.1, el: 1 }), K('queen', 5, { hp: 3, el: 1 }), K('guard', 4, { hp: 5, sp: 1.1, el: 1 }),
  K('slag', 0), K('weld', 4, { sp: .86, el: 1 }), K('cable', 4, { hp: .9, sp: 1.16, el: 1 })];
KD[17] = K('wet', 0);
KD[18] = K('barn', 4, { hp: 1.24, el: 1 });
KD[19] = K('net', 9, { hp: .72, sp: .91, el: 1 });
KD[20] = K('ice', 0);
KD[21] = K('under', 6, { hp: 1.5, sp: .54, el: 1 });
KD[22] = K('volt', 5, { hp: 1.8, sp: 1.03, el: 1 });
export const KDK = KD.map(q => q?.id), KDN = Object.fromEntries(KD.map((q, i) => [q?.id, i]));
export const Foe2 = {
  // 把刚加进来的那只变成变种
  kdSet(i, k) { if (k === 19 && this.netFull(i)) return; const D = KD[k]; this.kd[i] = k; if (k >= 20 && !this.damVariant(i, k)) { this.kd[i] = 0; return; } this.hp[i] = this.mhp[i] = this.mhp[i] * D.hp; this.sp[i] *= D.sp; if (k === 16) this.et[i] = 0; if (k === 8) this.es[i] = 0; this.foeSee(D.id); },
  // 挨打之前改伤害：钢盔挡一半子弹，消防服不怕火，钻在地下的打不着，推铁门的正面打不动
  kdHurt(i, d, c, B) { switch (this.kd[i]) { case 14: return this.slagHurt(i, d, c); case 1: return B || this.ap ? d : d * .6; case 3: return c === 'fire' ? 0 : d; case 8: return this.x[i] > 170 ? d * (B ? .35 : .06) : d; case 7: return B ? d * 1.4 : d * .5; case 5: return B ? d * 1.5 : d; case 11: return B ? d * 1.2 : d; } return d; },
  kdDie(i, k, c) {
    if (k === 20 && c !== 'sun') this.iceBreak(i);
    if (k === 16) this.dropCable(this.id[i]);
    if (k === 4) for (let q = 0; q < 4 && this.n < this.capN - 100; q++) { const j = this.add(0, this.x[i] + rr(-14, 14), clamp((this.z[i] * LANES + rr(-1.4, 1.4)) | 0, 0, LANES - 1)); if (j < 0) break; this.y[j] = this.ay[j] = this.y[i] + rr(0, 26); this.vx[j] = rr(-120, 120); this.vy[j] = rr(60, 220); this.fl[j] = .3; this.tum[j] = GU + rr(0, .5); this.sp[j] *= 1.6; }
    if (k === 6 && this.x[i] > 40) this.gasQ.push([this.x[i], this.y[i], this.z[i]]);
  },
  // 变种各干各的：炸墙的、撞墙的、起跳的
  foeStep(dt) {
    if (this.fogT > 0) this.fogT -= dt; if (this.phase !== 'night') return; if ((this.kdT = (this.kdT || 0) - dt) > 0) return; const D = .1; this.kdT = D;
    for (let i = 0; i < this.n; i++) {
      const k = this.kd[i]; if (!k || this.st[i]) continue; if (k === 20) { this.iceStep(i); continue; } if (k === 6 && this.x[i] < 26) { this.bang(this.x[i], Math.max(10, this.y[i]), this.z[i], .8, 500, 'gas'); this.wallHit(this.z[i], rr(22, 40), 3, .07); if (!this.st[i]) this.kill(i, 'gas'); }
      else if (k === 17 && this.pools.length && this.y[i] <= this.r[i] + 5) this.dampen(i);
      // 撞完弹开，得退出去重新冲过来才算下一回：后头挤着弹不开的，在墙根不算撞
      else if ((k === 7 || k === 11) && this.es[i] === 2) { if (this.x[i] > 58) this.es[i] = 0; }
      else if ((k === 7 || k === 11) && this.x[i] < 34 && this.y[i] < 60 && this.fl[i] <= 0 && this.tum[i] <= 0) { this.es[i] = 2; this.wallHit(this.z[i], k === 11 ? rr(20, 34) : rr(12, 24), 3, k === 11 ? .09 : .05); this.emit('gslam', { x: 4, y: 50, z: this.z[i] }); this.vx[i] = 420; this.vy[i] = 90; this.fl[i] = .7; this.et[i] = 0; for (let q = 0; q < (k === 11 ? 5 : 3); q++) { const j = this.add(0, 20, clamp((this.z[i] * LANES + rr(-1.5, 1.5)) | 0, 0, LANES - 1)); if (j < 0) break; this.y[j] = this.ay[j] = this.wallH * .6; this.vy[j] = 380; this.fl[j] = .3; } }
      else if (k === 10 && this.x[i] < 190 && this.x[i] > 60 && this.es[i] === 0 && !this.tp[i]) { const z = this.z[i], x = this.x[i]; this.hurlNew({ T: .7, arc: this.wallH * .5, x0: x, y0: this.y[i], z, x1: rr(-40, -14), v: this.vr[i], jp: 1 }); this.del(i); i--; }
    }
  },
  // 撞在墙上：这一截城头的鼠鼠受伤、站不稳
  wallHit(z, d, n, w = .05) { this.batter(w); this.frontHit(z, n, d, d, 1, 1.8); },
  // 精英小队：举盾的在前，吐酸的、尖啸的跟在后头，一条线上来
  packGo(n) { const z = 1 + ((rand() * (LANES - 3)) | 0); for (let q = 0; q < n; q++) { const l = clamp(z + (q % 3), 0, LANES - 1), a = this.spawnElite(4, l); if (a >= 0) this.kdSet(a, KDN.shield); } for (const [ty, dx] of [[7, 90], [5, 130]]) { const a = this.spawnElite(ty, clamp(z + 1, 0, LANES - 1)); if (a >= 0) this.x[a] = this.ax[a] = this.px[a] = this.x[a] + dx; } this.emit('pack', {}); },
  // 场上精英还多，尸王就不再叫卫队：不然枪全打在卫队身上，他站在后头一直不掉血
  guardLow() { return this.el.length < 26; },
  // ---- 后来的 Boss ----
  boss2Step(i, b, dt) {
    if (b.k >= 10) return this.mapAttack(i, b, dt);
    const x = this.x[i], z = this.z[i], B = b.id2; b.u = (b.u || 0) + dt; b.cd2 = (b.cd2 ?? 5) - dt;
    if (B === 'tower') { if (x < 420 && b.cd2 <= 0) { b.cd2 = 4.2 - Math.min(1.6, this.lv * .1); for (let q = 0; q < 3; q++) this.hurlNew({ T: 1.1 + q * .12, arc: 60, x0: x - 20, y0: 170 * this.gk(), z: clamp(z + rr(-.3, .3), .05, .95), x1: rr(-46, -16), v: (rand() * 8) | 0 }); this.emit('throw', {}); } }
    else if (B === 'digm') { if (b.hide) { b.cd2 <= 0 && (b.hide = 0, b.cd2 = 8, this.x[i] = this.ax[i] = this.px[i] = rr(260, 620), this.emit('gslam', { x: this.x[i], y: 0, z }), this.wallHit(z, 8, 2)); } else { if (b.cd2 <= 5 && !b.sp) { b.sp = 1; for (let q = 0; q < 5; q++) { const j = this.spawnElite(6, clamp((z * LANES + rr(-3, 3)) | 0, 0, LANES - 1)); if (j < 0) break; this.x[j] = this.ax[j] = this.px[j] = this.x[i] - rr(20, 80); this.kdSet(j, KDN.dig); } this.emit('birth', { x: this.x[i] - 40, y: 30, z }); } if (b.cd2 <= 0) { b.hide = 1; b.sp = 0; b.cd2 = 5.5; this.emit('gfall', { x, y: 0, z }); } } }
    else if (B === 'hurl') { if (x < 900 && b.cd2 <= 0) { b.cd2 = 5.5; this.rockNew(x, z); } }
    else if (B === 'wail') { if (x < 700 && b.cd2 <= 0) { b.cd2 = 9 * this.bossQ2(i); this.dark = this.bLv('radio') > 1 ? 1 : 5; this.do8(i); this.do8(i); this.do5(i); } }
    else if (B === 'lord') { const p = this.hp[i] / this.mhp[i], s = p > .66 ? 1 : p > .33 ? 2 : 3; if (s !== b.s3) { b.s3 = s; this.emit('howl', { x, y: 180, z }); if (s > 1) { this.packGo(3 + s); if (this.guardLow()) this.packGo(3 + s); } } if (b.cd2 <= 0) { b.cd2 = 11 - s * 2; if (s === 1) { if (this.guardLow()) this.packGo(3); } else if (s === 2) { this.queue.push({ n: Math.min(2600, this.plan.H * .06), rate: 260 }); this.do5(i); } else { for (let q = 0; q < this.n; q++) if (!this.st[q] && this.x[q] < 900) this.mad[q] = 5; this.emit('howl', { x, y: 180, z }); } } }
  },
  // 朝中排、后排扔一辆车；dl 晚几秒出手
  rockNew(x, z, dl = 0) { const L = this.slots.filter(s => s.r && (s.row === 'back' || s.row === 'mid') && !(s.K.fx?.hide && rand() < .7)), s = L.length ? L[(rand() * L.length) | 0] : this.slots.find(s => s.r); if (s) { this.rocks ||= []; this.rocks.push({ t: -dl, T: 1.9, x0: x - 30, y0: 180 * this.gk(), z0: z, x1: s.x, y1: this.wallH + s.y + 20, z1: s.z, i: s.i }); this.emit('throw', {}); } },
  rockStep(dt) { if (this.dark > 0) this.dark -= dt; const L = this.rocks; if (!L?.length) return; for (let k = L.length - 1; k >= 0; k--) { const r = L[k]; r.t += dt; if (r.t < r.T) continue; L.splice(k, 1); this.emit('gslam', { x: r.x1, y: r.y1, z: r.z1, air: 1 }); for (const s of this.slots) if (s.r && Math.hypot(s.x - r.x1, (s.z - r.z1) * 170) < 42) { this.wound(s, rr(26, 46), rr(2, 3)); if (s.it) s.it.hp = Math.max(1, s.it.hp - 4); } } },
};
