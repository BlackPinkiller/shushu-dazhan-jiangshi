// 绝活：鼠鼠十级那一档里带动作的技能，点头顶的图标或者自动放。挂在 Sim 上用
import { rand, rr, clamp, LANES } from './base.js'; import { SKD } from './jobs.js'; import { clsOf } from './goods.js';
import { lobMin, lobPath, maxRange } from './range.js';
const T = { stand: 12, focus: 10, guer: 15, nohot: 12, block: 10, sweep: 5, nore: 10, ice: 6, haul: 1, man: 20, fireline: 8, firewall: 10, blaze: 8, nofly: 12, barr: 10, allguns: 10, markall: 12, sure: 8, reap: 10, aidall: 15, jab: 30, repair: 1 };
export const Acts = {
  // 这只现在有没有绝活能放，还要等几秒
  actOf(r) { const q = r.me ? this.act(r) : this.act(r); return q ? { ...q, a: q.k.act, cd: q.k.cd || 90, left: Math.max(0, (r.ac || 0) - this.t) } : null; },
  slotOf(r) { return this.slots.find(s => s.ldr === r || s.r === r && (!s.du || s.tmp)) || null; },
  useAct(r, free = 0) {
    const q = this.actOf(r); if (!q || q.left > 0 && !free || this.phase !== 'night' || r.hurt || r.out) return false; const a = q.a, s = r.me ? this.my : this.slotOf(r), me = s && s.r === r; if (!r.me && !s && !['repair', 'jab', 'aidall'].includes(a)) return false;
    const C = () => this.cluster(60, 1200, 1400) || { x: 420, z: .5 },
      B = (x, z, W, N, d = 0) => this.shells.push({ who:r, T: .9 + d, t: -d, x0: s.x, y0: this.wallH + 30, z0: s.z || .5,
        x1: x, z1: z, fx: { W, N }, c: 'gren', s: me ? s.i : -1, k: 1, big: W > 2 ? 1.6 : 1.1, act: 1 });
    if (['triple','sweep','barr'].includes(a)) {
      const cl=s?.G?.cl;
      if (s?.main || !(a==='sweep' ? cl==='hmg' : cl==='mort' || a==='triple' && cl==='gren') || !this.hasRound(s)) return false;
    }
    if (!free) r.ac = this.t + q.cd * (1 - (this.meK?.cdall || 0)); const set = o => { Object.assign(o, { act: a, actT: T[a] || 8 }); };
    switch (a) {
      case 'stand': case 'focus': case 'guer': case 'nohot': case 'sweep': case 'nofly': case 'sure': case 'reap': case 'barr': case 'precise': set(s); if (a === 'reap') { s.rl = 0; s.cd = Math.min(s.cd, .1); s.mag = Math.max(1, s.mag); } if (a === 'barr') { s.bx = clamp(C().x + 30, 170, this.viewR - 60); s.bq = 0; } if (a === 'nohot') s.hot = 0; if (a === 'nofly') { this.nfT = 20; for (const b of this.birds) if (!b.king && b.st < 5) b.st = 5; } if (a === 'focus') this.focT = 8; if (a === 'stand') { s.pin = 0; r.hp = 100; } if (a === 'focus' || a === 'nohot') s.mag = Math.max(s.mag, s.G.mag || 1); if (a === 'precise') { s.mag = Math.max(1, s.mag); s.rl = 0; s.actT = 6; } break;
      case 'block': this.blockT = 10; this.blockX = 60; break;
      case 'man': { const e = [8, 4, 12, 1].map(i => this.slots[i]).filter(q => !q.r).sort((p, q) => Math.abs(p.z - s.z) - Math.abs(q.z - s.z))[0], it = this.freeIt(q => clsOf(q.g) === 'hmg').sort((p, q) => this.worthIt(r, q) - this.worthIt(r, p))[0]; set(s); if (e && it) { this.tmp = { r: r.id, i: e.i, u: it.u, t: T.man }; this.mvTo = { i: e.i, f: s.i, w: 0 }; this.sync(); } else s.cvA = T.man; } break;        // 没有空着的机枪就掏随身的手枪，在射手旁边打二十秒
      case 'nore': case 'ice': { const m = me ? s : s; set(m); if (a === 'ice') { m.hot = 0; m.hotOff = 0; } if (a === 'nore') { m.rl = 0; m.mag = m.G?.mag || 1; } } break;
      case 'haul': for (const o of this.slots) if (o.r && o.G?.ld) { o.rl = 0; o.mag = o.G.mag || 1; } break;
      case 'fireline': for (let i = 0; i < 5; i++) {
        this.pools.push({ who:r, x: 26, z: (i + .5) / 5, r: 46, t: 0, T: 8 * this.wk.fire, c: 'fire', by: s.i + 1 });
        this.emit('pool', { x: 26, y: 0, z: (i + .5) / 5, r: 46 });
      } break;
      case 'blaze': { let m = 0; for (let i = 0; i < this.n && m < 45; i++) if (!this.st[i] && this.burn[i] > 0 && rand() < .5) { m++; this.gasQ.push([this.x[i], this.y[i], this.z[i]]); } } break;
      case 'triple': { const c = C(); for (let i = 0; i < 3 && this.expend(s); i++) B(c.x + rr(-50, 50), clamp(c.z + rr(-.2, .2), .05, .95), s.row === 'back' ? 4 : 1.6, s.row === 'back' ? 1800 : 700, i * .35); } break;
      case 'satchel': B(40, rr(.2, .8), 9, 2400); break; case 'crater': { const x = clamp(C().x, 230, 760); B(x, .5, 7, 1400); this.shells[this.shells.length - 1].fx.crater = 15; for (const z of [.2, .8]) B(x + rr(-20, 20), z, 3.5, 900, rr(.05, .15)); } break; case 'mines': for (let i = 0; i < 6; i++) B(120 + i * 70, rr(.1, .9), .9, 700, i * .12); break;
      case 'firewall': for (let i = 0; i < 6; i++) { this.pools.push({ x: 60, z: (i + .5) / 6, r: 42, t: 0, T: 11 * this.wk.fire, c: 'fire', by: s.i + 1 }); this.emit('pool', { x: 60, y: 0, z: (i + .5) / 6, r: 42 }); } break;
      case 'markall': this.tagT = T[a]; for (const i of this.el) if (!this.st[i]) this.hit[i] = 1; break; case 'allguns': this.vol = Math.max(this.vol, 10); this.rapid = Math.max(this.rapid, 8); break;
      case 'repair': { const L = this.inv.filter(i => i.hp > 0 && i.hp < 70 && this.holder(i.u)).sort((a, b) => a.hp - b.hp)[0]; if (L) L.hp = 100; for (const o of this.slots) { o.jam = 0; } } break;
      case 'jab': { const r2 = this.sick()[0]; if (r2) { r2.jab = this.t + 30; this.well(r2); r2.hp = 60; this.sync(); } } break; case 'aidall': this.aidT = 15; break;
      case 'allout': for (const o of this.rats) if (o !== r && this.act(o)) this.useAct(o, 1); break; case 'freesup': this.freeSup = 1; break; case 'last': this.lastT = 15; break; case 'ace': this.aceT = 10; break;
    }
    this.emit('act', { id: r.id, a, i: s ? s.i : -9, n: q.n }); return true;
  },
  actStep(dt) {
    for (const k of ['blockT', 'tagT', 'lastT', 'aceT', 'aidT', 'focT', 'accT', 'nfT', 'warnT']) if (this[k] > 0) this[k] -= dt; for (const s of this.slots) { if (s.actT > 0 && (s.actT -= dt) <= 0) s.act = ''; if (s.lastT > 0) s.lastT -= dt; }
    if (this.tmp && (this.tmp.t -= dt) <= 0) { this.tmp = null; this.sync(); }
    // 拦阻射击也要越过墙沿。炮手拔枪自卫时不再从原来的炮位发射。
    for (const s of this.slots) if (s.act === 'barr' && s.r && s.actT > .6 && s.G.cl === 'mort') {
      s.bq -= dt;
      while (s.bq <= 0) {
        s.bq += .4;
        const G = s.G, A = G.ammo[0], min = lobMin(s, this.wallH, A), far = maxRange(this, G, A, s.K);
        if (min > far || !this.expend(s)) break;
        const x1 = clamp(s.bx + rr(-34, 34), min, far), { q, angle, arc } = lobPath(s, this.wallH, x1);
        s.aimT = angle;
        this.shells.push({ who:s.r, T: 1.1, t: 0, x0: q.x, y0: q.y, z0: s.z, x1, z1: rr(.03, .97),
          fx: { W: clamp(A.W || 1, .9, 3), N: clamp(A.N || 0, 500, 1500) }, c: G.line, g: G.id, s: s.i, arc, k: G.k || 1 });
        s.bl = (s.bl || 0) + 1;
        if (s.bl % 3 === 0) this.emit(G.kind === 'gun' ? 'toss' : 'launch', { i: s.i, g: G.id, x: q.x, y: q.y, z: s.z, a: angle });
      }
    }
    // 送饭上墙：尸潮来了以后隔半分钟送一趟，吃上的慢慢回血
    if (this.phase === 'night' && this.horde && this.dlvK && (this.dlT = (this.dlT ?? 5) - dt) <= 0) { this.dlT = 30; this.dlH = 12; this.emit('serve', {}); } if (this.dlH > 0) { this.dlH -= dt; for (const s of this.slots) for (const r of [s.r, s.lds[0]]) if (r && !(s.du && !s.tmp)) r.hp = Math.min(100, r.hp + dt * 2.6); }
    if (this.aidT > 0) for (const s of this.slots) if (s.r) s.r.hp = Math.min(100, s.r.hp + dt * 4); if (this.phase !== 'night') return; if ((this.actQ = (this.actQ || 0) - dt) > 0 || !this.auto.act) return; this.actQ = .7;
    // 自动放：墙前头压得紧、有大家伙的时候才用
    if (this.pile < .28 && !this.boss?.hp && !(this.over > .3)) return; for (const s of this.slots) for (const r of [s.r, s.lds[0]]) if (r && !(r.ac > this.t) && this.act(r) && rand() < .5) { if (this.useAct(r)) return; }
  },
};
