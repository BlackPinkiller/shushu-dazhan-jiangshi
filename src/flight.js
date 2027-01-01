// 游戏内的初速档位 (m/s)，M 是场景中一米的长度。不同弹种再按弹药表的动能微调。
import { M, SHX, SHY, clamp } from './base.js';
const speed = { pistol:390, smg:410, rifle:770, shot:435, lmg:790, hmg:830, snip:860, aa:910, mort:680 };
const barrel = { c96:410, mp18:375, m1928:305, mp5:400, p90:690, gew98:790, gew98s:790, m2c:600,
  m1:825, stg44:690, m4a1:870, akm:715, vickers:745, dshk:845, m2:885, mg42:755, m82:850, awm:920, ptrd:990 };
const zero = { pistol:18, smg:32, shot:24, rifle:52, lmg:52, hmg:60, snip:72, aa:85, mort:65 };
export function trajectory(G, A, distance) {
  const metres = distance / M, ref = G.ammo?.[0]?.dep || A.dep || 1;
  const v = (barrel[G.id] || speed[G.cl] || 640) * clamp(((A.dep || ref) / ref) ** .075, .88, 1.12);
  const drag = 1 + metres * (v < 550 ? .0019 : .0008), time = metres * drag / v;
  return { v, time, drop: 4.905 * M * time * time, energy: 1 / (drag * drag) };
}
// 先定枪口方向，再由重力拉低落点。瞄具按归零距离补偿，远处的余量靠射手估算。
export function flightPath(G, A, distance, K = {}) {
  const f = trajectory(G, A, distance), sight = Math.min(1, (zero[G.cl] || 45) * M / Math.max(1,distance));
  const correction = clamp(.12 + .45 * (K.acc || 0) + .45 * (K.sniper || 0), 0, .95);
  const miss = f.drop * (1 - sight) * (1 - correction);
  return { ...f, miss };
}
export const pathHeight = (src, dst, drop, u) => src + (dst - src) * u + drop * u * (1 - u);

export const Flight = {
  // 固定发射时的瞄点。飞行过程中不跟随目标和枪口移动。
  launchRound(s, G, A, aim, show) {
    const p = aim.p || this.muzzle(s), z = aim.z;
    const d = Math.hypot(aim.x - p.x, aim.y - p.y, (z - p.z) * 170);
    const K = s.K || {};
    const { time, drop, energy, miss } = flightPath(G, A, d, K);
    const skill = G.cl === 'snip' ? .65 + .35 * (K.sniper || 0) : .8;
    const x = aim.x + (aim.vx || 0) * time * skill, y = aim.y + (aim.vy || 0) * time * skill - miss;
    const sure = s.cold > 0 && s.g === G.id && !aim.sidearm && !aim.air ? 1 : 0; if (sure) s.cold--;        // 必定爆头的次数一发扣一次
    const q = { ...aim, sure, trace:{ stop:1 }, p, origin:s, G, A, x, y, time, u:0, drop, energy, miss, who:s.r,
      K, hk:s.hk, fk:s.fk, act:s.act, dir:s.dir };
    (this.rounds ||= []).push(q);
    show(x + z * SHX, y + z * SHY, -1, undefined, undefined, 0, z, time, drop / 4, q.trace);
  },
  round(s, G, A, i, show, extra) {
    if (!extra?.free && this.stray(s, G, A, i, show, extra)) return;        // free：玩家自己瞄的，弹道说了算
    this.launchRound(s,G,A,{ i, id:this.id[i], x:this.x[i], y:this.aimY(s,i) ?? this.mid(i), z:this.z[i], deck:this.onDeck(i),
      vx:clamp(this.vx[i],-240,160), vy:clamp(this.vy[i],-140,140), ...extra },show);
  },
  // 飞到这个高度碰不碰得着它的身子。高个子从脚到头都算
  inBody(i,y) {
    if (this.type[i] < 10) return Math.abs(this.mid(i) - y) <= this.r[i] * 1.7 + 5;
    const foot = this.y[i] - this.r[i];
    return y > foot - 5 && y < foot + this.tall(i) * .97 + 5;
  },
  airRound(s,G,A,b,show,extra) {
    this.launchRound(s,G,A,{ air:b, x:b.x, y:b.y, z:b.z, vx:b.vx, vy:b.vy, ...extra },show);
  },
  flightStep(dt) {
    const L = this.rounds;
    if (!L?.length) return;
    let n = 0;
    for (const q of L) {
      const start = q.u;
      q.u = q.time > 0 ? Math.min(1, start + dt / q.time) : 1;
      const { origin:s, G, A, p, x, y, z, K } = q;
      let i = q.i;
      if (q.air) {
        if (q.u < 1) { L[n++] = q; continue; }
        const b = q.air, X = x + z * SHX, Y = y + z * SHY;
        const previous = this.wp;
        this.shooter = s.i < 0 ? this.me : q.gunner || q.who;
        this.wp = G.id;
        this.kingK = K.fx?.king || 0;
        if (q.blast) this.flak(X,Y,q.blast,q.damage,A.W);
        else if (!(b.st >= 8) && this.air().includes(b) &&
          Math.hypot(b.x + b.z * SHX - X, b.y + b.z * SHY - Y) <= (b.king ? 65 : b.hz ? 32 : 26)) {
          if (b.king && s.i < 0) this.bossPoke(-1,G,b);
          this.birdHurt(b, (q.damage ?? A.dep / 13) * q.energy, G.line);
          this.emit('imp',{g:G.id,z,x:X,y:Y,h:b.hz ? 1 : 4,p:A.dep,my:s.i < 0});
        }
        this.shooter = null; this.kingK = 0;
        this.wp = previous;
        continue;
      }
      if (i >= 0 && (i >= this.n || this.id[i] !== q.id)) i = this.id.subarray(0, this.n).indexOf(q.id);
      // 每帧只查刚刚穿过的网格。已经飞过的地方不能再挡截这颗子弹。
      const front = q.scatter || q.fuse ? -1 : this.fore(p,x,y,z,i,!q.deck,q.drop,start,q.u);
      if (this.cables?.size && !q.cut && !q.scatter && !q.explosive) this.cutFlight(q,start,front);
      if (front >= 0) {
        i = front;
        q.stop = q.trace.stop = clamp((this.x[i]-p.x)/(x-p.x));
      } else if (q.u < 1) { L[n++] = q; continue; }
      const hit = front >= 0 || i >= 0 && !this.st[i] && (q.deck || !this.onDeck(i)) &&
        (q.spot!=null ? this.portContact(i,q) : Math.abs(this.x[i] - x) <= 2.8 * this.r[i] + 4 && this.inBody(i,y)) &&
        Math.abs(this.z[i] - z) * 170 <= this.r[i] + 5;
      if (q.hook && front < 0) continue;
      if(q.spot!=null && hit && q.id===this.id[i]) this.portAim=q;
      // 没打着的接着往前飞，落到地上扬起一股土。平着飞出去的落得太远，不画
      if (!hit && !q.explosive && !q.scatter) {
        const fall = y < 9 ? 0 : y * (x - p.x) / Math.max(1e-6, p.y - y + q.drop), X = x + fall;
        if (!q.deck && x > 12 && fall >= 0 && fall < 420) this.emit('imp',{ g:G.id, z, x:X + z*SHX, y:z*SHY, h:0, p:A.dep, my:s.i < 0 });
        continue;
      }
      if (!hit && q.dud) continue;        // dud：往天上打偏了的炮弹，飞出去就没了
      const owner = s.r === q.who && s.g === G.id;
      const energy = q.stop == null ? q.energy : 1 / (1 + (1 / Math.sqrt(q.energy) - 1) * q.stop) ** 2;
      const a = { ...q, i:s.i, z:p.z, row:s.row, g:G.id, r:q.who, kills:0, cold:q.sure,
        h3:owner ? s.h3 : 0, fk:(q.fk || 1) * energy, hk:(q.hk ?? 1) * clamp(1 - q.miss / 18, .15, 1) };
      this.shooter = q.gunner || q.who;
      this.wp = G.id; this.byMe = +(s.i < 0); this.exK = K.fx?.exec; this.bhd = K.fx?.behead; this.apA = K.fx?.bap; this.burnK = K.fx?.burnT || 0;
      if (A.mark && hit) { this.markT = 1.2; this.markX = this.x[i]; }
      const before = this.kills;
      if (hit && this.kd[i]===15 && (q.tank && this.id[i]===q.id || !q.scatter && !q.explosive && this.hitsTank(i,q))) this.tankHit(i);
      else if (q.sidearm) {
        const d = q.damage * energy;
        if (!q.head || !this.headshot(i,d,'pistol',40,10)) this.hurt(i,d,'pistol',40,10);
        this.emit('imp',{g:G.id,z:this.z[i],x:this.sx(i),y:this.sy(i)+this.up(i),h:this.mat(i,0),p:A.dep,my:s.i < 0});
        if (s.r === q.who) s.kills += this.kills - before;
      } else if (q.scatter) this.scat(a,G,A,x,z,hit ? i : -1,q.min,q.far,p,y);
      else if (q.explosive) {
        if (hit && A.dep) {
          this.ap = A.ap;
          const d = A.dep / 13 * energy * (q.direct ?? 1); this.tagHit(a,G,i);
          if (a.cold || s.i < 0 && this.aceT > 0 ? this.headshot(i,d,G.line,120,40) && (a.hd = 1, this.st[i]) || !this.st[i] && !a.hd && this.hurt(i,d,G.line,120,40) : this.hurt(i,d,G.line,120,40)) a.kills++;
          this.ap = 0;
        }
        this.land(A,hit ? this.x[i] : x,hit && this.type[i] < 10 ? this.y[i] : Math.max(0,hit ? pathHeight(p.y,y,q.drop,q.stop ?? 1) : y),hit ? this.z[i] : z,G.line,s);
      } else this.pierce(a,G,A,i,(x1,y1,h,hx,hy,th,hz,tail) => {
        // 头一只身上、最后一只身上各报一次，穿没穿过去、往哪边喷都带上
        const Z = this.z[i], Y = this.type[i] > 9 ? pathHeight(p.y,y,q.drop,q.stop ?? 1) + Z*SHY : hy, o = { g:G.id, z:Z, h, p:A.dep, my:s.i < 0, a:Math.atan2(Y - p.y - p.z*SHY, hx - p.x - p.z*SHX) };
        // 瞄着弱点打的（鲸背的凸起、船尾的驾驶台），画在瞄的那儿，不画在身子正中
        if (q.spot != null && q.id === this.id[i]) return this.emit('imp',{ ...o, x:q.x + q.z*SHX, y:q.y + q.z*SHY, th:0 });
        this.emit('imp',{ ...o, x:hx, y:Y, th:th & 1 });
        if (tail && Math.abs(x1 - hx) > 14) this.emit('imp',{ ...o, h:tail.h, z:tail.z, p:A.dep * .7, x:x1, y:y1 + Y - hy, th:th & 2 });
      },p);
      if (owner && !q.sidearm) {
        s.kills += a.kills; s.hd = (s.hd || 0) + (a.hd || 0); s.h3 = a.h3;
        if (a.nrT) s.nrT = a.nrT;
        if (q.act === 'reap' && this.kills > before) { s.cd = .1; s.tid = -1; if (G.mag > 1) s.mag = Math.min(G.mag,s.mag+1); }
      }
      this.shooter = null;
      if(q.spot!=null) this.portAim=null;
      this.wp = ''; this.byMe = this.exK = this.bhd = this.apA = this.burnK = this.ap = 0;
    }
    L.length = n;
  },
};
