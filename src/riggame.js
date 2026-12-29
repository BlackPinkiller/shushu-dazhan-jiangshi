import {crewSpot} from './rig-actions/crew-spots.js';
export const NECK = 112;        // 骨架站着的时候后颈离脚多高（画笔单位），拎起来量的
// 只读枪位。播放器、步相和还没画出来的枪口都留在画面这边。
import { RK, SHX, SHY } from './base.js';
import { heavy } from './goods.js';
import { clamp } from './core.js';
import { createCampRig, walking, joinCamp } from './rig-actions/camp.js';
import { freezeCamp } from './rig-actions/camp-join.js';
import { campBeat } from './rig-actions/camp-time.js';
import { floorY, wallRest, gear } from './crew.js';
import { createRig, fromSlot, gait, seconds } from './rig.js';
import { createRigPlayer } from './rigplayer.js';

import {reserves,reserveFrame} from './rig-actions/reserves.js';
import { mounted, portable, station, carry, observe, changing, freezeWall, operate, locate, heldParts } from './rigwall.js';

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
function wallAction(r, sim, m, s, key, flip, held, a) {
  const me = m.i === -1, post = m.act === 'post', hand = m.j !== undefined;
  const o = { who: me ? 'y' : m.who || 'x', id: Math.abs(m.actorId ?? m.id ?? m.i), dir: flip ? -1 : 1 };
  const rest=wallRest(m,key,held || m.act==='hold' && m.cy && portable(r.guns[m.K?.id]));
  const id=hand && s.main ? s.main.g : s.g;
  const idle=(sim.phase!=='night'||m.idle>2.4) && !s.on && !s.fire && !(s.rl>0||s.jam>0);
  if (post && mounted(id) && (hand || held) && (!rest || rest==='stand'))
    return station(o,m,s,!!rest||idle,a);
  if(post && !hand && rest==='duck' && portable(r.guns[id])){
    // 受压时筒和背罐仍在手里，解除后从当前姿势接回剩余的装填进度。
    o.gun=id; o.family=r.guns[id].group; o.post=true; o.dir=s.dir||1;
    o.act='duck';o.aim=s.aim;o.t=.42;
    return o;
  }
  if (rest) {
    o.act=rest; o.camp=true; o.seed=o.id; o.seated=me;
    o.time=post || m.joy>0 ? m.t : undefined; o.give=m.act==='s';
    if (!me && (rest==='duck' || rest==='stand')) o.hat=(s.main?.G || s.G)?.hat || m.K?.hat || 1;
    return o;
  }
  if (me && !key.startsWith('y.')) return null;
  if (post && !hand && held && !(s.mv && s.lt)) {
    if (!available(r,s.g)) return null;
    const g=r.guns[s.g];
    if (portable(g)) return carry(o,s,g,idle,a,sim);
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
  const idOnRoad=roam || going ? s.g : !hand && m.cy ? m.K?.id : null;
  const gun=mounted(idOnRoad)?null:idOnRoad;
  if (gun && !available(r,gun)) return null;
  const danger = sim.phase === 'night' && (sim.tops.length || sim.pile > .01 || sim.nigh > 0 || s.pin > 0);
  o.mode = roam && danger ? 'alert' : 'relax';
  o.act = roam ? (o.mode === 'alert' && Math.abs(s.zt-s.z) > .08 ? 'run' : 'walk') :
    going && o.mode === 'relax' ? 'walk' : moving(m.act) ? m.act : 'idle';
  o.empty = !gun || !!r.guns[gun].heavy;
  o.gun = gun;
  if (gun && portable(r.guns[gun])) o.family=r.guns[gun].group;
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
    this.people=new Map(); this.off=mode==='old'; this.wallCount=0;
    this.bits = createRig(data); this.small={meshes:[]};
    this.hasCamp=!!data.layers.E_axe && !!data.atlas?.boxes?.E_axe;
  }
  begin(dt,cam) {
    this.frame++; this.dt=dt; this.cam=cam;
    // 满墙时只给稳定的持握姿势错帧，击发、装填、压制和大幅转炮仍立即求姿。
    this.stride=this.wallCount>=64?5:this.wallCount>=48?3:this.wallCount>=24?2:1; this.wallCount=0;
    if(this.frame%120===0)for(const [id,q] of this.people)if(q.last<this.frame-1)this.people.delete(id);
  }
  // 快枪隔发才发 shot，bn 每发都加。每一步读一次，换匣清零也不会漏掉最后一发。
  watch(s) {
    if (!mounted(s.g) && !available(this.data,s.g)) { this.counters.delete(s); return; }
    let a = this.counters.get(s);
    if (!a || a.gun !== s.g || a.r !== s.r) {
      a = {gun:s.g,r:s.r,bn:0,loop:0,rec:s.rec,kick:0,special:mounted(s.g)||portable(this.data.guns[s.g])}; this.counters.set(s,a);
    }
    if (a.frame !== this.frame) { a.frame=this.frame; a.n=0; a.tip=null; }
    const n=s.bn>a.bn && s.rec>0 ? s.bn-a.bn : 0;
    if (a.special) observe(a,s,n);
    a.n+=n;
    a.bn=s.bn;
    // 同一炮组共用一个采样拍。高速连射按屏幕帧积累后坐，开火事件本身一步也不省。
    if(a.special){
      const stale=a.stamp!==this.frame-1;
      if(a.stamp!==this.frame){
        a.wait=(a.wait||0)+this.dt;
        const stride=this.stride;
        a.skip=stride>1 && !stale && a.wait<stride/60-.0001 && (a.wait>this.dt || (s.i+this.frame)%stride!==0);
        a.stamp=this.frame;
      }
      if(s.rl>0||s.pin>0||s.jam>0||s.cooling||s.dir!==a.dir||Math.abs(s.aim-a.aim)>.04||
          !mounted(s.g)&&(this.stride<3||n||s.G.kind==='stick'&&s.cd<.45||s.ft<0)||
          n&&(!a.shooting||s.G.rpm<360))a.skip=false;
      if(!a.skip){a.aim=s.aim;a.drawRec=a.rec;a.dir=s.dir;a.wait=0;a.shooting=s.on||s.fire;}
    }
  }
  mountState(s) {
    const a=this.counters.get(s);
    if(!a || a.gun!==s.g || a.drawRec===s.rec && a.aim===s.aim)return s;
    const v=a.mount??={};
    v.g=s.g;v.G=s.G;v.aim=a.aim;v.heat=s.heat;v.rec=a.drawRec;
    return v;
  }
  tick(sim) {
    this.watch(sim.my);
    for (const s of sim.slots) if (s.g || this.counters.has(s)) this.watch(s);
  }
  // 特效先生成，稍后用本帧的握枪姿势填坐标。不要动飞行记录。
  source(s,g,shells) {
    const a=this.counters.get(s);
    if (this.off || !a || a.gun!==g || a.frame!==this.frame) return;
    const tip=a.tip ??= a.special?{rear:{},case:mounted(g)?{}:null,z:s.z,flash:a.flash??={rear:{}}}:{};
    if (shells) for (const p of shells) {
      if (p.s===s.i && p.g===g && !this.shells.has(p)) this.shells.set(p,tip);
    }
    return tip;
  }
  // 喷火粒子在求姿前生成，不得因可见性少取随机数。喷嘴求出后只搬新生的这一批。
  jets(s) {
    const a=this.counters.get(s);
    if(!a || this.off || a.gun!==s.g)return;
    const v=a.jets??=[];
    v.length=0;
    return v;
  }
  nozzle(s) {
    const a=this.counters.get(s);
    return a?.last===this.frame && a.gun===s.g?a.live:null;
  }
  // 烟迹在排墙头姿势之前生成，先存下出生点，和弹体走同一段校正。
  trail(s,p,x,y) {
    const tip=this.shells.get(s);
    if(!tip)return;
    if(tip.x==null)(tip.trails??=[]).push({s,p,x,y});
    else {
      const a=this.shell(s,x,y);
      if(a){p.x+=a[0]-x;p.y+=a[1]-y;}
    }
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
    const a=this.counters.get(s);
    if(a && a.frame!==this.frame)a.n=0;
    // 满墙连射时，炮组共用已锁定的炮身。即使复用这一姿，也要把本帧的新弹壳、火光接到它上面。
    const saved=a?.skip && a.frame===this.frame && this.actors.get(m);
    if(saved && !saved.from && saved.last===this.frame-1 && saved.weapon===s.g && !s.main && !s.dz && !s.mv &&
        m.act==='post' && saved.id===Math.abs(m.actorId??m.i) && saved.scale===scale &&
        saved.live===!!(s.on||s.fire) && saved.idle===(sim.phase!=='night'||m.idle>2.4) &&
        !saved.loading && saved.act!=='jam' && saved.act!=='reload' && saved.act!=='pour' &&
        (saved.family==='mount' || saved.family==='loader')){
      const X=s.x+s.z*SHX,Y=sim.wallH+s.y+s.z*SHY;
      const gunner=saved.family==='mount';
      if((!gunner||held) && saved.x===(gunner?X:s.dir<0&&!crewSpot(s,m)?2*X-x:x) && saved.y===(gunner?Y:y) && visible(this.cam,saved.x,saved.y,scale)){
        saved.skip+=this.dt;saved.clock+=this.dt;saved.last=this.frame;this.wallCount++;
        if(gunner)this.outlet(saved,a);
        this.style(saved,sim,m,s,true);
        return saved;
      }
    }
    const o=wallAction(this.data,sim,m,s,key,flip,held,a?.gun===s.g?a:null);
    if (!o || o.camp && !this.hasCamp) return null;
    // 交接时 Mate 和 Hand 换了对象，仍从这个人最后一次上屏的位置接姿。
    const id=m.actorId, prev=id && this.people.get(id);
    if (prev && prev.last===this.frame-1 && prev!==this.actors.get(m)) this.actors.set(m,prev);
    if (m.j!==undefined && !crewSpot(s,m) && (o.family==='loader'?o.dir:s.dir)<0 && m.act==='post') x=2*(s.x+s.z*SHX)-x;
    if (o.family==='mount') { x=s.x+s.z*SHX; y=sim.wallH+s.y+s.z*SHY; }
    const q=this.sample(m,o,x,y,scale,s,sim);
    if(q){q.barrel=null;this.wallCount++;}
    if (q && id) this.people.set(id,q);
    if (q) {
      q.live=!!(s.on||s.fire);q.idle=sim.phase!=='night'||m.idle>2.4;
      // 炮手俯身、装填手绕台时，点选和挡光跟着当帧躯干，保留原来的点选半径。
      if(o.family==='mount'||o.family==='loader'){
        const {hip,SN}=q.P.joints,k=RK*scale*.5;
        q.cx=q.x+k*(hip[0]+SN[0]);q.cy=q.y-k*(hip[1]+SN[1]);
      }
      this.style(q,sim,m,s,o.post);
    }
    return q;
  }
  style(q,sim,m,s,post){
    q.coat=Math.max(0,m.i===-1 ? sim.me.coat : m.coat);
    q.light=this.pressed!=null && this.pressed===(m.actorId??m.id??m.i) ? 1.4 : m.i===-1 ? 1.2 : 1.16;
    q.shadow=m.h<90; q.hot=post && (!q.P.partsAt || q.P.ntools) ? s.heat**2 || 0 : 0;
    q.red=clamp(1-(sim.t-(s.hitT ?? -99))*4);
  }
  bodyAt(m) {
    const q=this.actors.get(m);
    return !this.off && q?.last===this.frame && (q.family==='mount'||q.family==='loader')?q:null;
  }
  // 开场翻滚、跃起和爬墙沿用剧情的绕身转角。只转刚提交的顶点，下一次接姿仍读局部骨点。
  intro(batch,r,x,y,a,down) {
    const q=this.sample(r,{act:down?'nap':'run',camp:down,mode:'relax',empty:true,who:'dd',dir:-1,id:0,seed:0},x,y,1);
    if(!q)return;
    const start=batch.n*batch.stride;
    q.light=1.16; q.coat=0;
    batch.spr(q.P,x,y,RK,0,1,q);
    if(a){
      const v=batch.vertices,c=Math.cos(a),s=Math.sin(a);
      for(let i=start;i<batch.n*batch.stride;i+=batch.stride){
        const u=v[i]-x,w=v[i+1]-y,h=v[i+4],k=v[i+5];
        v[i]=x+c*u-s*w;v[i+1]=y+s*u+c*w;
        v[i+4]=c*h+s*k;v[i+5]=c*k-s*h;
      }
    }
    return q;
  }
  road(r) {
    if (!r.actor || r.gun && !available(this.data,r.gun) && !mounted(r.gun)) return null;
    const o={act:r.act, mode:'relax', gun:mounted(r.gun)?null:r.gun, empty:!r.gun||mounted(r.gun), who:r.who || 'x',
      id:Math.abs(r.actor.id ?? r.q[13] ?? 0), dir:r.q[11] ? -1 : 1,camp:!moving(r.act),seed:r.actor.id};
    if (portable(this.data.guns[r.gun])) o.family=this.data.guns[r.gun].group;
    const q=this.sample(r.actor,o,r.x,r.y,r.c,null,null,r.gun && r.c<.7);
    if (q) {
      q.coat=Math.max(0,r.q[13]); q.light=r.q[6]; q.alpha=r.a; q.fog=r.q[10];
    }
    return q;
  }
  sample(actor,o,x,y,scale,s,sim,far=false) {
    if (this.off || !visible(this.cam,x,y+(o.up||0),scale)) return null;        // off：量帧时间的时候临时换回旧格子
    let q=this.actors.get(actor);
    if (!q || q.last===this.frame && q.id!==o.id) {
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
    const special=q.family||o.family;
    const change=!fresh && (special ? changing(q,o) : q.camp!==camp || q.act!==o.act || q.dir!==o.dir || q.up!==up);
    if (fresh) {
      q.player.reset(); q.phase=(actor.wk ?? actor.ph ?? 0)%1; q.id=o.id; q.who=o.who;
      q.clock=0; q.slide=0; q.cycle=q.from=null; q.native=q.pouring=false; q.skip=0; q.due=false; q.offset=up;
    } else if (change) {
      // 枪的射击、抛壳、装填仍由原播放器逐帧处理，不能用过渡挡住枪口。
      if (special || camp || q.camp || q.from || o.yard && q.act!==o.act) {
        q.from=special?freezeWall(q,o):freezeCamp(q.P); q.startUp=q.offset; q.elapsed=0; q.span=q.P.yaw===o.dir ? .21 : .26;
        // 镜像站位换回实际行走坐标时，把横移分给整个交接段，不算成一步的步幅。
        q.slide=(q.family==='loader'||o.family==='loader'||q.slide) && Math.abs(q.x-x)>3 ? q.x-x : 0;
        if (!camp) q.player.reset();
        q.cycle=null; q.due=false; q.skip=0;
      }
    }
    if (!special && o.post && (s.on || s.fire || s.rec>0 || s.rl>0 || s.jam>0)) q.from=null;
    const dist=fresh ? 0 : Math.hypot(x-q.targetX,y-q.ground);
    q.targetX=x;
    q.x=x; q.ground=y; q.scale=scale; q.last=this.frame;
    q.family=o.family; q.weapon=o.gun; q.loading=o.loading; q.act=o.act; q.camp=camp; q.dir=o.dir; q.up=up; q.small=!!farCamp || !!o.yard && scale<.7;
    if (s) { q.z=actor.z ?? s.z; q.H=sim.wallH; q.tower=s.y>=90 ? s.y : 0; }
    if (!o.gun) o.gun=this.empty;
    if (fresh && o.act==='reload' && o.t>.08) o.resume=true;
    if (!fresh && !change && !dt && !special && (camp || q.P.gun===o.gun && q.P.bare===!!o.empty)) return q;
    if (q.P && q.P.gun!==o.gun) q.due=false;
    if (moving(o.act) || walking.has(o.act)) {
      const stats=gait(o.id,o.act==='run',o.mode==='alert'?1:0,q.player.rig.walkStats);
      if (fresh && o.yard) q.phase=(q.phase+1-stats.offset)%1;
      if (fresh && s) q.phase=(1+stats.stance*(.25+.5*q.phase)-stats.offset)%1;
      q.phase=(q.phase+dist*stats.stance/(stats.span*scale*RK))%1;
      o.phase=o.t=q.phase;
    } else if (!camp && !o.family && o.act!=='reload') o.t=(q.clock/seconds[o.act])%1;
    q.clock+=dt;
    if (camp && (fresh || change)) q.started=q.clock;
    const u=q.from?clamp((q.elapsed+=dt)/q.span):1;
    if(u>=1)q.slide=0;
    else if(q.slide)q.x+=q.slide*(1-u*u*(3-2*u));
    q.offset=u<1?q.startUp+(up-q.startUp)*u*u*(3-2*u):up;
    q.y=y+q.offset;
    // 只省求姿，位置和步相每帧都走。按编号错帧，工作落点和交接不降频。
    // 墙头没在打、没换弹的和装填手，一秒算三十遍，在忙的封顶六十遍。出膛那一帧必算，枪口、抛壳都要用当帧的姿势。
    const shot=s && this.counters.get(s), busy=s && !!(s.on || s.fire || s.rec>.02 || s.rl>0 || s.jam>0 || s.dz || s.mv || moving(o.act));
    const slow=far || camp && quiet.has(o.act) || s && !camp && (!busy || o.family==='loader' && !s.mv);
    if (!fresh && !change && !q.from && q.P && (slow || s && !shot?.n) &&
        (camp || (q.P.gun===o.gun || o.family) && q.P.yaw===o.dir) && dt+q.skip<(slow ? 1/30 : 1/60)-.0001 &&
        (q.skip || ((this.frame+o.id)&1))) {
      q.skip+=dt;
      if (o.family && o.family!=='loader' && shot?.gun===o.gun) this.outlet(q,shot);
      return q;
    }
    const delta=dt+q.skip; q.skip=0;
    const counter=o.post && this.counters.get(s); // 两个模拟步之间也可能有一帧喷焰。
    const a=counter?.gun===o.gun ? counter : null;
    if (o.family) {
      const reuse=a?.frame===this.frame && a.skip && !change && !fresh && !q.from && !dist && o.act!=='pour' && (o.act!=='reload'||o.t>.1&&o.t<.9);
      if(reuse) q.skip=delta;
      else q.P=operate(this.data,q,o,u,delta,a);
      if (u>=1) q.from=null;
      if (o.family!=='loader' && a)this.outlet(q,a);
      return q;
    }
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
  outlet(q,a) {
    const {x,y,scale}=q;
    if (a.frame===this.frame && a.tip) {
      locate(q.P,a.tip,x,y,scale*RK);
      if(a.tip.trails && a.tip.x!=null){
        for(const t of a.tip.trails)this.trail(t.s,t.p,t.x,t.y);
        a.tip.trails=null;
      }
    }
    const m=q.P.muzzle;
    if (m?.active) {
      a.live=m; a.last=this.frame;
      if(a.flash)locate(q.P,a.flash,x,y,scale*RK);
      if(a.jets?.length){
        for(const p of a.jets){
          const b=m.angle+p.spread,c=Math.cos(b),n=Math.sin(b);
          p.x=m.x+p.start*c;p.y=m.y+p.start*n;
          p.vx=c*p.speed;p.vy=n*p.speed;
        }
        a.jets.length=0;
      }
    }
  }
  play(q,o,dt,s,a) {
    const player=q.player, g=this.data.guns[o.gun], end=player.time+dt;
    player.rig.reserve=o.post && reserves[o.gun];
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
      const s=sim.slots.find(s=>s.r===L.r), id=s?.g || (from?.j==null && from?.cy && from.K?.id);
      const g=id && (!s?.main || portable(this.data.guns[id])) && !heavy(id) && available(this.data,id) ? id : null;
      q={player:createRigPlayer(this.data),g:g || this.empty,bare:!g,alpha:1,fog:0,red:0,hot:0,shadow:false,fromPose:this.actors.get(from)?.P};
      this.actors.set(L,q);
    }
    const down=L.st==='drop' && L.land>0, k=L.k*RK, act=down ? 'drop' : L.t<seconds.pick && L.st==='held' ? 'pick' : 'held';
    const P=q.P=q.player.step({who:L.r.core || 'x',id:L.id,seed:L.seed,dir:L.dir,gun:q.g,empty:q.bare,act,
      t:down ? L.land : act==='pick' ? L.t/seconds.pick : 0,heldTime:L.t,swing:down ? 0 : -L.a,swingV:down ? 0 : -L.v,fromPose:q.fromPose},dt);
    heldParts(P);
    q.scale=L.k; q.coat=Math.max(0,L.r.core ? 0 : L.r.coat); q.light=1.16; q.z=0;
    [q.x,q.y]=down ? foot : [x-P.grab[0]*k,y+P.grab[1]*k];
    return q;
  }
  // 炮身的纹理跟鼠不同。两次只提交各自的一段，阴影和挡光仍复用整段索引。
  segment(batch,q,front) {
    const p=q.P,v=q.slice??={meshes:[]},at=q.barrel.at,lo=front?at:0,hi=front?p.meshes.length:at;
    v.receiver=front?p.receiver:null;v.barrel=front?p.barrel:null;
    const c=front?(q.front??={}):(q.back??={});
    if(this.reuse(batch,q,c,lo,hi))return;
    v.meshes.length=hi-lo;
    for(let i=lo;i<hi;i++)v.meshes[i-lo]=p.meshes[i];
    batch.spr(v,q.x,q.y,q.scale*RK,q.coat,q.alpha,q);
    c.end=batch.n;c.stop=batch.count;
  }
  // 炮组没有手持枪的遮罩。同一批次、同一组网格只改变形量，UV、索引和灯光原样保留。
  refresh(batch,q,c,lo,hi){
    const a=q.P.meshes,prev=c.layout;
    if(!prev||prev.length!==hi-lo)return false;
    for(let i=lo;i<hi;i++)if(prev[i-lo]!==a[i])return false;
    const v=batch.vertices,k=q.scale*RK;
    let j=batch.n*23;
    for(let i=lo;i<hi;i++){
      const m=a[i],d=m.data,clip=m.clip,alpha=m.alpha*q.alpha;
      for(let u=0;u<d.length;u+=7,j+=23){
        const x=d[u],y=d[u+1];
        v[j]=q.x+k*x;v[j+1]=q.y-k*y;
        v[j+4]=d[u+4];v[j+5]=d[u+5];v[j+6]=d[u+6];v[j+7]=alpha;
        v[j+8]=clip?(x-clip[0])*clip[2]+(y-clip[1])*clip[3]:-1;
      }
    }
    return true;
  }
  reuse(batch,q,c,lo=0,hi=q.P.meshes.length){
    const same=c.frame===this.frame-1 && batch.vertices && c.batch===batch && c.n===batch.n && c.i===batch.count &&
      c.alpha===q.alpha && c.fog===q.fog && c.x===q.x && c.y===q.y && c.red===q.red && c.hot===q.hot && c.light===q.light && c.coat===q.coat && c.scale===q.scale && c.shadow===q.shadow;
    c.frame=this.frame;
    const crew=batch.stride===23&&!q.from&&(q.family==='mount'||q.family==='loader');
    if(same&&(q.skip||crew&&this.refresh(batch,q,c,lo,hi))){batch.n=c.end;batch.count=c.stop;return true;}
    if(crew){
      const prev=c.layout??=[];prev.length=hi-lo;
      for(let i=lo;i<hi;i++)prev[i-lo]=q.P.meshes[i];
    }else c.layout=null;
    c.batch=batch;c.n=batch.n;c.i=batch.count;c.x=q.x;c.y=q.y;c.red=q.red;c.hot=q.hot;
    c.light=q.light;c.coat=q.coat;c.scale=q.scale;c.shadow=q.shadow;c.alpha=q.alpha;c.fog=q.fog;
    return false;
  }
  draw(batch,q) {
    // 歇着时隔帧求姿。前面的角色没有改动这段缓冲时，直接重用上帧已排好的顶点和索引。
    if (q.family && !q.from && batch.vertices) {
      const c=q.whole??={};
      if(this.reuse(batch,q,c))return;
      batch.spr(q.P,q.x,q.y,q.scale*RK,q.coat,q.alpha,q);
      c.end=batch.n;c.stop=batch.count;
      return;
    }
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
    if(q.barrel){
      // 岗位刚交接时来人的纵深还在变，炮座和两段鼠沿用炮位的排号。
      z=q.barrel.z;
      add(z,()=>rigs.segment(mesh,q,false),mesh);
      add(z,q.barrel.draw,q.barrel.tex);
      add(z,()=>rigs.segment(mesh,q,true),mesh);
    }else add(z,()=>rigs.draw(mesh,q),mesh);
    if (!rigs.both) return;
    x+=52*scale; foot(x+1,y+.6,44*scale,9*scale,1,sl);
  }
  if (!f || rigs && !rigs.off && !rigs.both) return;
  if (sl) tcs(f.t || rats.t,ratQ(f,x,y,rot,fl),x,y,1);
  add(z,()=>mask.push(ratAt(f,x,y,rot,fl,k,q?.red || 0,coat)),f.t);
};

// 同一炮位只有这一处入队。老图模式保留原来的图、顺序和朝向。
export function queueGear(layer,s,q,x,y,held,worn,chief=false) {
  const {rats,mask,ratAt,add,tcs,rigs}=layer, k=chief?s.sc:1;
  const active=rigs && !rigs.off && mounted(s.g), flip=active && s.dir<0;
  const d=flip?-1:1, z=chief?s.z:s.z+.002;
  if(q)q.barrel=null;
  const state=active?rigs.mountState(s):s;
  const list=gear(state,held,worn);
  // 箱子锚在岗位。卸枪时 gear 已经画了整张，拎起和移动时不跟脚。
  const stock=held && q && !s.mv && reserves[s.g] && rats.f[s.g+'r'];
  if(stock)list.push([s.g+'r',0,0,0]);
  const panel=active&&(q?.P?.console || s.g==='cram'&&'aaboxb');
  if(panel&&!list.some(b=>b[0]===panel))list.push([panel,0,0,0]);
  for(const [name,u,v,a,h=0] of list){
    if(active && name==='aaboxb' && s.g==='pj11')continue;
    const raw=stock && name===s.g+'r'?reserveFrame(stock):rats.f[name];
    if(!raw){if(!chief)layer.miss(name);continue;}
    const f=chief?{...raw,o:raw.o.map(n=>n*k)}:raw;
    const X=x+d*u*k,Y=y+v*k,A=d*a,mirror=stock&&name===s.g+'r'?s.dir<0:flip;
    if(!chief && s.y<90)tcs(f.t,ratQ(f,X,Y,A,mirror),x,y,.92);
    const draw=()=>mask.push(ratAt(f,X,Y,A,mirror,chief?1.25:1.12,h*h));
    // 备弹插在尾巴和后腿之间，尾巴不会横穿箱子，伸回来的手仍在箱前。
    const at=stock && name===s.g+'r' && q.P.meshes[0]?.slot==='tail'?1:
      active && name===s.g+'g'?q?.P?.partsAt:0;
    if(at)q.barrel={draw,tex:f.t,z:chief?s.z-.001:s.z,at};
    else add(z,draw,f.t);
  }
}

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
