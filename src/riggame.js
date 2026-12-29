export const NECK = 112;        // 骨架站着的时候后颈离脚多高（画笔单位），拎起来量的
// 只读枪位。播放器、步相和还没画出来的枪口都留在画面这边。
import { RK, SHX, SHY } from './base.js';
import { heavy } from './goods.js';
import { clamp } from './core.js';
import { createCampRig, walking, joinCamp } from './rig-actions/camp.js';
import { freezeCamp } from './rig-actions/camp-join.js';
import { campBeat } from './rig-actions/camp-time.js';
import { floorY, wallRest } from './crew.js';
import { createRig, fromSlot, gait, seconds } from './rig.js';
import { createRigPlayer } from './rigplayer.js';

const moving = a => a === 'walk' || a === 'run';
const available = (r, id) => id && Object.hasOwn(r.guns, id);
const visible = (cam, x, y, k) => x + 84*k >= cam.left && x - 84*k <= cam.left + cam.vw &&
  y + 65*k >= cam.bottom && y - 10*k <= cam.bottom + cam.vh;

// 小鼠的四肢只有几像素宽。隔一排取原网格顶点，首尾、纹理坐标和手脚接点不动。
// 只在提交时用，播放器仍保留完整姿势，放大和中途接动作都能直接用。
const reduced=new WeakMap();
function smallMesh(m) {
  if (m.nx<4 && m.ny<4 || m.clip || m.weapon) return m;
  let q=reduced.get(m);
  if (!q) {
    const nx=Math.ceil(m.nx/2), ny=Math.ceil(m.ny/2), index=[];
    for (let j=0;j<=ny;j++) for (let i=0;i<=nx;i++)
      index.push(7*(Math.round(j*m.ny/ny)*(m.nx+1)+Math.round(i*m.nx/nx)));
    const mesh=new m.constructor(m.name,{x:m.x,y:m.y,w:m.dx*m.nx,h:m.dy*m.ny},1,nx,ny);
    q={mesh,index}; reduced.set(m,q);
  }
  const a=m.data,b=q.mesh.data;
  q.mesh.alpha=m.alpha;
  for (let i=0,j=0;i<q.index.length;i++,j+=7) {
    const n=q.index[i];
    b[j]=a[n]; b[j+1]=a[n+1]; b[j+2]=a[n+2]; b[j+3]=a[n+3];
    b[j+4]=a[n+4]; b[j+5]=a[n+5]; b[j+6]=a[n+6];
  }
  return q.mesh;
}
const quiet=new Set(['idle','look','stand','nap','sleep','sick','listen','read','warm','dine','eat','card','duck','chart','wash','hang','pour']);
// 同一岗位上，射手、装填手和来送饭的各有自己的播放器。
function wallAction(r, sim, m, s, key, flip, held) {
  const me = m.i === -1, post = m.act === 'post', hand = m.j !== undefined;
  const o = { who: me ? 'y' : m.who || 'x', id: Math.abs(m.actorId ?? m.id ?? m.i), dir: flip ? -1 : 1 };
  const rest=wallRest(m,key,held);
  if (rest) {
    o.act=rest; o.camp=true; o.seed=o.id; o.seated=me;
    o.time=post || m.joy>0 ? m.t : undefined; o.give=m.act==='s';
    if (!me && (rest==='duck' || rest==='stand')) o.hat=(s.main?.G || s.G)?.hat || m.K?.hat || 1;
    return o;
  }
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
  if (!roam && !moving(m.act) && m.act!=='hold') return null;
  const going = !hand && !post && !m.old && (s.lt || s.mil) && m.q?.[m.q.length-1]?.do === 'post';
  const gun = roam || going ? s.g : held && m.cy ? m.K?.id : null;
  if (gun && !available(r,gun)) return null;
  const danger = sim.phase === 'night' && (sim.tops.length || sim.pile > .01 || sim.nigh > 0 || s.pin > 0);
  o.mode = roam && danger ? 'alert' : 'relax';
  o.act = roam ? (o.mode === 'alert' && Math.abs(s.zt-s.z) > .08 ? 'run' : 'walk') :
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
    this.bits = createRig(data); this.small={meshes:[]};
    this.hasCamp=!!data.layers.E_axe && !!data.atlas?.boxes?.E_axe;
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
  camp(r) {
    const k=r.k || 1;
    if (this.off || !this.hasCamp) return null;
    const o={act:r.act,who:r.who,dir:r.dir,id:Math.abs(r.seed),seed:r.seed,time:r.time,up:r.up,
      camp:!moving(r.act),yard:true,mode:'relax',empty:true,externalPot:r.externalPot,potX:r.potX,potY:r.potY,
      wrapX:r.wrapX,wrapY:r.wrapY,bowlY:r.bowlY};
    const q=this.sample(r.actor,o,r.x,r.y,k,null,null,k<.7);
    if (!q) return null;
    q.coat=Math.max(0,r.actor.r?.coat ?? r.c); q.light=this.pressed!=null && this.pressed===r.id ? 1.38 : 1.1; q.shadow=!r.up;
    return q;
  }
  wall(sim,m,s,key,flip,held,x,y,scale=1) {
    if (this.off) return null;
    const o=wallAction(this.data,sim,m,s,key,flip,held);
    if (!o || o.camp && !this.hasCamp) return null;
    const q=this.sample(m,o,x,y,scale,s,sim);
    if (q) {
      q.coat=Math.max(0,m.i===-1 ? sim.me.coat : m.coat);
      q.light=this.pressed!=null && this.pressed===(m.actorId??m.id??m.i) ? 1.4 : m.i===-1 ? 1.2 : 1.16;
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
    if (this.off || !visible(this.cam,x,y+(o.up||0),scale)) return null;        // off：量帧时间的时候临时换回旧格子
    let q=this.actors.get(actor);
    if (!q) {
      // 批次每个顶点都要读光照。营地、墙头、路上的记录保持同一种布局。
      q={player:createRigPlayer(this.data),worker:null,P:null,from:null,cycle:null,id:0,who:'',act:'',camp:false,small:false,
        drawn:-1,cache:null,last:-1,dir:1,phase:0,clock:0,started:0,skip:0,due:false,elapsed:0,span:0,startUp:0,offset:0,up:0,
        x:0,y:0,ground:0,scale:1,z:0,H:0,tower:0,coat:0,light:1,alpha:1,fog:0,red:0,hot:0,shadow:false};
      this.actors.set(actor,q);
    }
    const fresh=q.last!==this.frame-1 || q.id!==o.id || q.who!==o.who;
    const camp=!!o.camp, up=o.up || 0, dt=this.dt;
    const farCamp=(camp || o.yard) && (this.cam.u || this.cam.vw/1920)>scale;
    if (farCamp && (moving(o.act) || camp && o.act!=='knock' && o.act!=='chop')) far=true;
    const change=!fresh && (q.camp!==camp || q.act!==o.act || q.dir!==o.dir || q.up!==up);
    if (fresh) {
      q.player.reset(); q.phase=(actor.wk ?? actor.ph ?? 0)%1; q.id=o.id; q.who=o.who;
      q.clock=0; q.cycle=q.from=null; q.skip=0; q.due=false; q.offset=up;
    } else if (change) {
      // 枪的射击、抛壳、装填仍由原播放器逐帧处理，不能用过渡挡住枪口。
      if (camp || q.camp || q.from || o.yard && q.act!==o.act) {
        q.from=freezeCamp(q.P); q.startUp=q.offset; q.elapsed=0; q.span=q.P.yaw===o.dir ? .21 : .26;
        if (!camp) q.player.reset();
        q.cycle=null; q.due=false; q.skip=0;
      }
    }
    if (o.post && (s.on || s.fire || s.rec>0 || s.rl>0 || s.jam>0)) q.from=null;
    const dist=fresh ? 0 : Math.hypot(x-q.x,y-q.ground);
    q.x=x; q.ground=y; q.scale=scale; q.last=this.frame;
    q.act=o.act; q.camp=camp; q.dir=o.dir; q.up=up; q.small=!!farCamp || !!o.yard && scale<.7;
    if (s) { q.z=actor.z ?? s.z; q.H=sim.wallH; q.tower=s.y>=90 ? s.y : 0; }
    if (!o.gun) o.gun=this.empty;
    if (fresh && o.act==='reload' && o.t>.08) o.resume=true;
    if (!fresh && !change && !dt && (camp || q.P.gun===o.gun && q.P.bare===!!o.empty)) return q;
    if (q.P && q.P.gun!==o.gun) q.due=false;
    if (moving(o.act) || walking.has(o.act)) {
      const stats=gait(o.id,o.act==='run',o.mode==='alert'?1:0,q.player.rig.walkStats);
      if (fresh && o.yard) q.phase=(q.phase+1-stats.offset)%1;
      if (fresh && s) q.phase=(1+stats.stance*(.25+.5*q.phase)-stats.offset)%1;
      q.phase=(q.phase+dist*stats.stance/(stats.span*scale*RK))%1;
      o.phase=o.t=q.phase;
    } else if (!camp && o.act!=='reload') o.t=(q.clock/seconds[o.act])%1;
    q.clock+=dt;
    if (camp && (fresh || change)) q.started=q.clock;
    const u=q.from?clamp((q.elapsed+=dt)/q.span):1;
    q.offset=u<1?q.startUp+(up-q.startUp)*u*u*(3-2*u):up;
    q.y=y+q.offset;
    // 只省求姿，位置和步相每帧都走。按编号错帧，工作落点和交接不降频。
    if (!fresh && !change && !q.from && (far || camp && quiet.has(o.act)) &&
        (camp || q.P.gun===o.gun && q.P.yaw===o.dir) && dt+q.skip<1/30-.0001 &&
        (q.skip || ((this.frame+o.id)&1))) { q.skip+=dt; return q; }
    const delta=dt+q.skip; q.skip=0;
    const a=o.post && this.counters.get(s);
    if (camp) {
      if (o.time==null) o.time=q.clock-q.started;
      q.P=(q.worker ??= createCampRig(this.data)).frame(campBeat(o));
    } else q.P=this.play(q,o,delta,s,a);
    if (u<1) q.P=joinCamp(q.from,q.P,u);
    else q.from=null;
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
  draw(batch,q) {
    // 歇着时隔帧求姿。前面的角色没有改动这段缓冲时，直接重用上帧已排好的顶点和索引。
    if (q.camp && !q.from && batch.vertices) {
      const c=q.cache ??= {};
      const same=q.drawn===this.frame-1 && q.skip && c.batch===batch && c.n===batch.n && c.i===batch.count &&
        c.x===q.x && c.y===q.y && c.scale===q.scale && c.red===q.red && c.coat===q.coat && c.small===q.small && c.light===q.light && c.shadow===q.shadow;
      q.drawn=this.frame;
      if (same) { batch.n=c.end; batch.count=c.stop; return; }
      c.batch=batch; c.n=batch.n; c.i=batch.count; c.x=q.x; c.y=q.y; c.red=q.red;
      c.coat=q.coat; c.scale=q.scale; c.small=q.small; c.light=q.light; c.shadow=q.shadow;
    }
    let p=q.P;
    if (q.small && !q.from && p.bare && !p.receiver && !p.barrel) {
      const a=this.small.meshes;
      a.length=p.meshes.length;
      for (let i=0;i<a.length;i++) a[i]=smallMesh(p.meshes[i]);
      p=this.small;
    }
    batch.spr(p,q.x,q.y,q.scale*RK,q.coat,q.alpha,q);
    if (q.drawn===this.frame) { q.cache.end=batch.n; q.cache.stop=batch.count; }
  }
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
