export const NECK = 112;        // 骨架站着的时候后颈离脚多高（画笔单位），拎起来量的
// 只读枪位。播放器、步相和还没画出来的枪口都留在画面这边。
import { RK, SHX, SHY } from './base.js';
import { heavy } from './goods.js';
import { clamp } from './core.js';
import { floorY } from './crew.js';
import { createRig, fromSlot, gait, seconds } from './rig.js';
import { createRigPlayer } from './rigplayer.js';

const moving = a => a === 'walk' || a === 'run';
const available = (r, id) => id && Object.hasOwn(r.guns, id);
const visible = (cam, x, y, k) => x + 84*k >= cam.left && x - 84*k <= cam.left + cam.vw &&
  y + 65*k >= cam.bottom && y - 10*k <= cam.bottom + cam.vh;

// 只给站、走、跑和真的持枪帧找骨骼。吃饭、压低身子、递炮弹等沿用原格。
function wallAction(r, sim, m, s, key, flip, held) {
  const me = m.i === -1, post = m.act === 'post', hand = m.j !== undefined;
  const o = { who: me ? 'y' : m.who || 'x', id: Math.abs(m.actorId ?? m.id ?? m.i), dir: flip ? -1 : 1 };
  if (me && !key.startsWith('y.')) return null;
  if (post && !hand && held && !(s.mv && s.lt)) {
    if (!available(r,s.g)) return null;
    Object.assign(o, fromSlot(s,r));
    o.dir = s.dir || 1;
    o.rk = me ? sim.rlK2(s) : sim.rlK(s);
    o.act = s.jam > 0 ? 'jam' : s.rl > 0 ? 'reload' :
      !s.on && !s.fire && m.idle > 2.4 ? 'idle' : 'hold';
    o.post = true;
    return o;
  }
  const roam = post && !hand && s.mv && s.lt;
  const folk = m.act === 'w' || m.act === 's';
  if (!roam && !folk && !moving(m.act) && m.act !== 'idle' && m.act !== 'hold' &&
      !(hand && key.startsWith('x.stand'))) return null;
  const going = !hand && !post && !m.old && (s.lt || s.mil) && m.q?.at(-1)?.do === 'post';
  const gun = roam || going ? s.g : held && m.cy ? m.K?.id : null;
  if (gun && !available(r,gun)) return null;
  const danger = sim.phase === 'night' && (sim.tops.length || sim.pile > .01 || sim.nigh > 0 || s.pin > 0);
  o.mode = roam && danger ? 'alert' : 'relax';
  o.act = roam ? (o.mode === 'alert' && Math.abs(s.zt-s.z) > .08 ? 'run' : 'walk') :
    folk ? (m.act === 's' ? 'idle' : m.sp > 110 ? 'run' : 'walk') :
    going && o.mode === 'relax' ? 'walk' : moving(m.act) ? m.act : 'idle';
  o.empty = !gun || !!r.guns[gun].heavy;
  o.gun = gun;
  if (hand && post) o.hat = s.G?.hat;
  return o;
}

// 与普通碎件同一个池。横向过了台沿，就按落点收住。
export function flyPart(p, dt) {
  p.x += p.vx*dt; p.y += (p.vy - .5*p.g*dt)*dt; p.vy -= p.g*dt; p.r += p.vr*dt;
  p.fy = p.base + (p.tower || floorY(p.x - p.z*SHX, p.z));
  if (p.y <= p.fy) { p.y = p.fy; p.vx = p.vy = p.g = p.vr = 0; }
}

export function spent(e, age, q) {
  const k = RK*q.scale;
  const p = { k:'cs', part:e.part, dir:e.dir, px:e.px, py:e.py,
    x:q.x+e.x*k, y:q.y+e.y*k, z:q.z, s:e.s*k, r:e.r, vr:e.vr,
    vx:e.vx*k, vy:e.vy*k, g:1320*k, life:1.8, t:age,
    base:q.H+q.z*SHY, tower:q.tower };
  flyPart(p, age);
  return p;
}

// 尾迹两端各自过渡，超过 48 单位的部分仍在原弹道上。
export function traceLine(p, f, len, draw) {
  const dx = p.x1-p.x, dy = p.y1-p.y, d = Math.hypot(dx,dy);
  if (!len || !d) return;
  const join = Math.min(1,48/d), t = Math.max(0,f-len/d);
  const ax = p.tip.x-p.x, ay = p.tip.y-p.y, arc = (p.arc || 0)*4;
  let x = p.x+dx*t+ax*Math.max(0,1-t/join), y = p.y+dy*t+arc*t*(1-t)+ay*Math.max(0,1-t/join);
  const end = u => {
    const a = Math.max(0,1-u/join), X = p.x+dx*u+ax*a, Y = p.y+dy*u+arc*u*(1-u)+ay*a;
    draw((x+X)*.5,(y+Y)*.5,Math.hypot(X-x,Y-y),Math.atan2(Y-y,X-x));
    x=X; y=Y;
  };
  if (t < join && join < f) end(join);
  end(f);
}

export class GameRigs {
  constructor(data, mode, part) {
    // 清单里带脚架的轻机枪也标了 heavy。能否端走按游戏分，站定仍用原来的支点。
    const guns={...data.guns};
    for (const id in guns) if (guns[id].heavy && !heavy(id)) guns[id]={...guns[id],heavy:false};
    this.data = {...data,guns}; this.both = mode === 'both'; this.part = part;
    this.empty = Object.keys(data.guns)[0]; this.frame = 0;
    this.actors = new WeakMap(); this.counters = new WeakMap(); this.shells = new WeakMap();
    this.bits = createRig(data);
  }
  begin(dt,cam) { this.frame++; this.dt=dt; this.cam=cam; }
  // 快枪隔发才发 shot，bn 每发都加。每一步读一次，换匣清零也不会漏掉最后一发。
  watch(s) {
    if (!available(this.data,s.g)) { this.counters.delete(s); return; }
    let a = this.counters.get(s);
    if (!a || a.gun !== s.g || a.r !== s.r) {
      a = {gun:s.g,r:s.r,bn:0}; this.counters.set(s,a);
    }
    if (a.frame !== this.frame) { a.frame=this.frame; a.n=0; a.tip=null; }
    if (s.bn > a.bn && s.rec > 0) a.n += s.bn-a.bn;
    a.bn=s.bn;
  }
  tick(sim) {
    this.watch(sim.my);
    for (const s of sim.slots) if (s.g || this.counters.has(s)) this.watch(s);
  }
  // 特效先生成，稍后用本帧的握枪姿势填坐标。不要动飞行记录。
  source(s,g,shells) {
    const a=this.counters.get(s);
    if (!a || a.gun!==g || a.frame!==this.frame) return;
    const tip=a.tip ??= {};
    if (shells) for (const p of shells) {
      if (p.s===s.i && p.g===g && !this.shells.has(p)) this.shells.set(p,tip);
    }
    return tip;
  }
  // 榴弹走模拟的曲线，只修正离开枪口的前一小段。
  shell(p,x,y) {
    const tip=this.shells.get(p);
    if (tip?.x==null) return;
    const X=p.x0+p.z0*SHX, Y=p.y0+p.z0*SHY, k=1-Math.hypot(x-X,y-Y)/48;
    if (k>0) return [x+(tip.x-X)*k,y+(tip.y-Y)*k];
  }
  wall(sim,m,s,key,flip,held,x,y,scale=1) {
    const o=wallAction(this.data,sim,m,s,key,flip,held);
    if (!o) return null;
    const q=this.sample(m,o,x,y,scale,s,sim);
    if (q) {
      q.coat=Math.max(0,m.i===-1 ? sim.me.coat : m.coat);
      q.light=m.i===-1 ? 1.2 : 1.16;
      q.shadow=m.h<90; q.hot=o.post ? s.heat**2 || 0 : 0;
      q.red=clamp(1-(sim.t-(s.hitT ?? -99))*4);
    }
    return q;
  }
  road(r) {
    if (!r.actor || r.gun && !available(this.data,r.gun)) return null;
    const o={act:r.act, mode:'relax', gun:r.gun, empty:!r.gun, who:r.who || 'x',
      id:Math.abs(r.actor.id ?? r.q[13] ?? 0), dir:r.q[11] ? -1 : 1};
    const q=this.sample(r.actor,o,r.x,r.y,r.c,null,null,r.gun && r.c<.7);
    if (q) {
      q.coat=Math.max(0,r.q[13]); q.light=r.q[6]; q.alpha=r.a; q.fog=r.q[10];
    }
    return q;
  }
  sample(actor,o,x,y,scale,s,sim,far=false) {
    if (this.off || !visible(this.cam,x,y,scale)) return null;        // off：量帧时间的时候临时换回旧格子
    let q=this.actors.get(actor);
    if (!q) {
      q={player:createRigPlayer(this.data),last:-1,alpha:1,fog:0,red:0,hot:0,shadow:false};
      this.actors.set(actor,q);
    }
    const fresh=q.last!==this.frame-1 || q.id!==o.id || q.who!==o.who;
    if (fresh) {
      q.player.reset(); q.phase=(actor.wk ?? actor.ph ?? 0)%1; q.id=o.id; q.who=o.who;
      q.clock=0; q.cycle=null; q.skip=0; q.due=false;
    }
    const dist=fresh ? 0 : Math.hypot(x-q.x,y-q.y);
    q.x=x; q.y=y; q.scale=scale; q.last=this.frame;
    if (!o.gun) o.gun=this.empty;
    if (fresh && o.act==='reload' && o.t>.08) o.resume=true;
    if (!fresh && !this.dt && q.P.gun===o.gun && q.P.bare===!!o.empty) return q;
    if (q.P && q.P.gun!==o.gun) q.due=false;
    if (s) { q.z=actor.z ?? s.z; q.H=sim.wallH; q.tower=s.y>=90 ? s.y : 0; }
    if (moving(o.act)) {
      const stats=gait(o.id,o.act==='run',o.mode==='alert'?1:0,q.player.rig.walkStats);
      // 从旧格接回时先踩稳近侧脚。之后只按世界位移走。
      if (fresh && s) q.phase=(1+stats.stance*(.25+.5*q.phase)-stats.offset)%1;
      q.phase=(q.phase+dist*stats.stance/(stats.span*scale*RK))%1;
      o.phase=o.t=q.phase;
    } else if (o.act!=='reload') o.t=(q.clock/seconds[o.act])%1;
    q.clock+=this.dt;
    if (far && !fresh && ((this.frame+o.id)&1) && q.P.gun===o.gun && q.P.yaw===o.dir) { q.skip+=this.dt; return q; }
    const dt=this.dt+q.skip; q.skip=0;
    const a=o.post && this.counters.get(s);
    q.P=this.play(q,o,dt,s,a);
    if (a?.frame===this.frame && a.tip && !q.P.bare) {
      const [u,v]=q.P.joints.muzzle;
      a.tip.x=x+u*scale*RK; a.tip.y=y-v*scale*RK;
      a.tip.a=Math.atan2(-Math.sin(q.P.e),q.P.yaw*Math.cos(q.P.e));
    }
    return q;
  }
  play(q,o,dt,s,a) {
    const player=q.player, g=this.data.guns[o.gun], end=player.time+dt;
    const emit=e=>{
      // 栓动打空会直接进换弹，提前换弹时壳可能已经拉出来了。
      if (e.act==='fire' || e.act==='bolt' || e.part==='case' && !e.reason) {
        if (!q.due) return;
        q.due=false;
      }
      this.part(spent(e,Math.max(0,end-e.time),q));
    };
    if (q.cycle?.gun!==o.gun) q.cycle=null;
    if (!o.post || o.act==='jam') {
      q.cycle=null; q.due=false;
      return player.face(o,o.dir,dt,emit);
    }
    const rounds=a?.frame===this.frame && a.gun===o.gun ? a.n : 0;
    const single=g.fire==='single' && s.G.mag===1;
    const period=60/s.G.rpm;
    const finish=()=>{
      if (q.cycle && q.due) player.step({...q.cycle,t:1},0,emit);
      q.cycle=null;
    };
    for (let i=0;i<rounds;i++) {
      finish();
      const act=single?'reload':g.fire==='bolt'||g.fire==='pump'?'bolt':'fire';
      q.cycle={...o,act,duration:period,t:0,restart:true};
      q.due=true;
      if (i+1<rounds) finish();
    }
    if (s.rl>0) {
      if (g.fire!=='bolt') finish();
      q.cycle=null;
      if (!o.resume && player.rig.act!=='reload' && o.t>0 && o.t<=.25) player.step({...o,t:0},0,emit);
    } else if (q.cycle) {
      const c=q.cycle;
      // 单发榴弹用冷却作装填时钟。普通枪位的 cyc 常驻 1，拉栓也要看 cd。
      // 点射间歇也算进 cd，不能把自动枪的壳留到下一轮才抛。
      const t=Math.max(c.t,clamp(1-s.cd/period),c.act==='fire' ? clamp(c.t+dt/period) : 0);
      c.t=single && s.cyc>0 && s.cyc<1 ? s.cyc : t;
      c.rec=o.rec; c.angle=o.angle; c.dir=o.dir;
      if (c.restart && single) player.step({...c,t:0},0,emit);
      const P=player.step(c,dt,emit);
      c.restart=false;
      if (c.t>=1 || c.act==='fire' && !q.due && s.rec<.01) q.cycle=null;
      return P;
    }
    return player.face(o,o.dir,dt,emit);
  }
  // 拎在手里的：后颈对着手，落下来的时候脚对着地。L 是 lift.js 那只，from 是他原来在工位上的样子
  held(L,sim,from,x,y,foot,dt) {
    let q=this.actors.get(L);
    if (!q) {
      const s=sim.slots.find(s=>s.r===L.r), g=s && !s.main && !heavy(s.g || '') && available(this.data,s.g) ? s.g : null;
      q={player:createRigPlayer(this.data),g:g || this.empty,bare:!g,alpha:1,fog:0,red:0,hot:0,shadow:false,fromPose:this.actors.get(from)?.P};
      this.actors.set(L,q);
    }
    const down=L.st==='drop' && L.land>0, k=L.k*RK, act=down ? 'drop' : L.t<seconds.pick && L.st==='held' ? 'pick' : 'held';
    const P=q.P=q.player.step({who:L.r.core || 'x',id:L.id,seed:L.seed,dir:L.dir,gun:q.g,empty:q.bare,act,
      t:down ? L.land : act==='pick' ? L.t/seconds.pick : 0,heldTime:L.t,swing:down ? 0 : -L.a,swingV:down ? 0 : -L.v,fromPose:q.fromPose},dt);
    q.scale=L.k; q.coat=Math.max(0,L.r.core ? 0 : L.r.coat); q.light=1.16; q.z=0;
    [q.x,q.y]=down ? foot : [x-P.grab[0]*k,y+P.grab[1]*k];
    return q;
  }
  draw(batch,q) { batch.spr(q.P,q.x,q.y,q.scale*RK,q.coat,q.alpha,q); }
  debris(batch,p) {
    const P=this.bits;
    P.count=0;
    const m=P.flat(p.part,0,0,-p.r*p.dir,p.s,p.px,p.py);
    if (p.dir<0) for (let i=0;i<m.data.length;i+=7) m.data[i]*=-1;
    P.meshes.length=1;
    batch.spr(P,p.x,p.y,1,0,clamp((p.life-p.t)/.4),{light:1.16,red:0,hot:0,fog:0,shadow:false});
  }
}

// 旧格同样绕脚底转，投影、挡光、本体用同一个框。
export const ratQ = (f, px, py, rot, fl) => { const [ox, oy, w, h1] = f.o, cx = (w / 2 - ox) * (fl ? -1 : 1), cy = oy - h1 / 2, c = Math.cos(rot), q = Math.sin(rot); return [f, px + c * cx - q * cy, py + q * cx + c * cy, w, h1, rot, 0, 0, 0, 1, 0, fl]; };
export const queueRat = ({mesh,rigs,add,foot,tcs,rats,mask,ratAt},q,f,x,y,z,rot,fl,coat,sl,k=1.16,scale=1) => {
  if (q) {
    add(z,()=>rigs.draw(mesh,q),mesh);
    if (!rigs.both) return;
    x+=52*scale; foot(x+1,y+.6,44*scale,9*scale,1,sl);
  }
  if (!f) return;
  if (sl) tcs(f.t || rats.t,ratQ(f,x,y,rot,fl),x,y,1);
  add(z,()=>mask.push(ratAt(f,x,y,rot,fl,k,q?.red || 0,coat)),f.t);
};

export function drawTop(top,R,tZ,C,fogc) {
  top.sort((a,b)=>b[0]-a[0]);
  let cur=tZ;
  for (const [,draw,tex] of top) {
    const t=tex || tZ;
    if (t!==cur) { R.flush(cur,C,fogc); cur=t; }
    draw();
  }
  R.flush(cur,C,fogc);
}
