import { turrets, consoles } from './arms/tank.js';
import {crewSpot} from './rig-actions/crew-spots.js';
export const NECK = 112;        // 骨架站着的时候后颈离脚多高（画笔单位），拎起来量的
// 只读枪位。播放器、步相和还没画出来的枪口都留在画面这边。
import { RK, SHX, SHY } from './base.js';
import { heavy } from './goods.js';
import { GUN } from './arms.js';
import { clamp } from './core.js';
import { createCampRig, walking, joinCamp } from './rig-actions/camp.js';
import { freezeCamp } from './rig-actions/camp-join.js';
import { campBeat } from './rig-actions/camp-time.js';
import { floorY, wallRest, gear, piece } from './crew.js';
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
  if((turrets[id]||consoles[id]) && (post || !hand && Math.abs(m.x-s.x)<2 && Math.abs(m.z-s.z)<.01 && m.dy>=0))
    return station(o,m,s,idle,a);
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

// 骨骼是必需资源。网络层会续传，解码或版本不配套时再绕开缓存取一次。
export async function loadActors(R,scale,part,readData,readImage,release){
  for(let retry=0;;retry++){
    let im;
    try{
      im=await readImage(retry);
      const data=await readData(retry),a=data.atlas;
      if(im.width!==2*a.w||im.height!==2*a.h||!a.boxes.E_axe||!data.layers.E_axe||!data.guns.gew98)
        throw Error('骨骼图和清单不匹配');
      for(const name in a.boxes){
        const b=a.boxes[name],l=data.layers[name];
        if(!l||l.w!==b.w||l.h!==b.h||b.x<0||b.y<0||b.x+b.w>a.w||b.y+b.h>a.h)throw Error('骨骼图层不匹配 '+name);
      }
      for(const name in data.layers)if(!a.boxes[name])throw Error('缺骨骼图层 '+name);
      for(const id in GUN)if(!mounted(id)&&!data.guns[id])throw Error('缺武器动作 '+id);
      const rigs=new GameRigs(data,part);
      R.loadRig(a,im,scale);
      return rigs;
    }catch(e){
      if(retry)throw Error('骨骼加载失败 '+e.message,{cause:e});
    }finally{if(im)release(im);}
  }
}
export class GameRigs {
  constructor(data, part) {
    // 清单里带脚架的轻机枪也标了 heavy。能否端走按游戏分，站定仍用原来的支点。
    const guns={...data.guns};
    for (const id in guns) if (guns[id].heavy && !heavy(id)) guns[id]={...guns[id],heavy:false};
    this.data = {...data,guns}; this.part = part;
    this.empty = Object.keys(data.guns)[0]; this.frame = 0;
    this.actors = new WeakMap(); this.counters = new WeakMap(); this.shells = new WeakMap();
    this.people=new Map(); this.wallCount=0;
    this.bits = createRig(data); this.small={meshes:[]};
    this.ops=[]; this.pieces=[]; this.used=0;
  }
  begin(dt,cam) {
    for(let i=0;i<this.used;i++){const a=this.ops[i][1];a.layer=a.q=null;}
    this.frame++; this.dt=dt; this.cam=cam; this.used=0;
    // 满墙时只给稳定的持握姿势错帧，击发、装填、压制和大幅转炮仍立即求姿。
    this.stride=this.wallCount>=64?5:this.wallCount>=48?3:this.wallCount>=24?2:1; this.wallCount=0;
    if(this.frame%120===0)for(const id of this.people.keys())if(this.people.get(id).last<this.frame-1)this.people.delete(id);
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
    if (!a || a.gun!==g || a.frame!==this.frame) return;
    const tip=a.tip ??= a.special?{rear:{},case:mounted(g)?{}:null,z:s.z,flash:a.flash??={rear:{}}}:{};
    if (shells) for (const p of shells) {
      if (p.s===s.i && p.g===g && !this.shells.has(p)) this.shells.set(p,tip);
    }
    return tip;
  }
  // 喷火粒子在求姿前生成，不得因可见性少取随机数。喷嘴求出后只搬新生的这一批。
  jets(s) {
    const a=this.counters.get(s);
    if(!a || a.gun!==s.g)return;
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
    const o={act:r.act,who:r.who,dir:r.dir,id:Math.abs(r.seed),seed:r.seed,time:r.time,up:r.up,
      camp:!moving(r.act),yard:true,mode:'relax',empty:true,externalPot:r.externalPot,potX:r.potX,potY:r.potY,
      wrapX:r.wrapX,wrapY:r.wrapY,bowlY:r.bowlY};
    const q=this.sample(r.actor,o,r.x,r.y,k,null,null,k<.7);
    if (!q) return null;
    q.coat=Math.max(0,r.actor.r?.coat ?? r.c); q.light=this.pressed!=null && this.pressed===r.id ? 1.38 : 1.1; q.fog=r.ghost?.82:0; q.shadow=!r.up;
    return q;
  }
  wall(sim,m,s,key,flip,held,x,y,scale=1) {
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
    if (!o) return null;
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
        if(o.family==='mount' && turrets[s.g]){const [x,h]=turrets[s.g].hatch;q.cx=q.x+2*k*x;q.cy=q.y+2*k*(h+12);}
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
    return q?.last===this.frame && (q.family==='mount'||q.family==='loader')?q:null;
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
      id:Math.abs(r.actor.id ?? r.coat ?? 0), dir:r.dir,camp:!moving(r.act),seed:r.actor.id};
    if (portable(this.data.guns[r.gun])) o.family=this.data.guns[r.gun].group;
    const q=this.sample(r.actor,o,r.x,r.y,r.c,null,null,r.gun && r.c<.7);
    if (q) {
      q.coat=Math.max(0,r.coat); q.light=r.light; q.alpha=r.a; q.fog=.04;
    }
    return q;
  }
  // 界面上的立绘：放下枪站着。每画笔单位拍成 k 像素，框照这一只的大小裁，ox、oy 是脚在框里的位置（从左上量）
  still(R,{who,coat,gun},k,soft) {
    if (!available(this.data,gun)) return null;
    const {dt,cam}=this, o={act:'walk',mode:'relax',gun,empty:false,who,id:2,dir:1,seed:2};
    if (portable(this.data.guns[gun])) o.family=this.data.guns[gun].group;
    this.dt=0; this.cam={left:-1e5,bottom:-1e5,vw:2e5,vh:2e5};
    const q=this.sample({wk:.25},o,0,0,k/RK,null,null);        // 走到四分之一步，两只脚都踩着地
    this.dt=dt; this.cam=cam;
    if (!q) return null;
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for (const m of q.P.meshes) for (let i=0;i<m.data.length;i+=7) {
      x0=Math.min(x0,m.data[i]); x1=Math.max(x1,m.data[i]); y0=Math.min(y0,m.data[i+1]); y1=Math.max(y1,m.data[i+1]);
    }
    const ox=Math.ceil(-x0*k)+2, oy=Math.ceil(-y0*k)+2, w=ox+Math.ceil(x1*k)+2, h=oy+Math.ceil(y1*k)+2;
    q.coat=coat; q.light=1.16;
    return {w,h,ox,oy,px:R.snap(w,h,[w/2-ox,oy-h/2,2/w,2/h],b=>this.draw(b,q),soft)};
  }
  sample(actor,o,x,y,scale,s,sim,far=false) {
    if (!visible(this.cam,x,y+(o.up||0),scale)) return null;
    let q=this.actors.get(actor);
    // 同一帧再次提交同一动作时，不能再次推进步相和抛壳时钟。
    if(q?.last===this.frame && q.id===o.id && q.who===o.who && q.act===o.act && q.dir===o.dir &&
        q.weapon===o.gun && q.targetX===x && q.ground===y && q.scale===scale && q.up===(o.up||0))return q;
    if (!q || q.last===this.frame && q.id!==o.id) {
      // 批次按人读光照。营地、墙头、路上的记录保持同一种布局。
      q={player:createRigPlayer(this.data),worker:null,P:null,from:null,cycle:null,id:0,who:'',act:'',camp:false,small:false,
        last:-1,dir:1,phase:0,clock:0,started:0,skip:0,due:false,elapsed:0,span:0,startUp:0,offset:0,up:0,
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
    if (u<1) q.P=joinCamp(q.from,q.P,u,q.join??={});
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
      const P=this.actors.get(from)?.P, own=!L.r.me && /^E_/.test(P?.wear);        // 从灶边、地里、病床上拎起来的，帽子和衣服跟着人
      q={player:createRigPlayer(this.data),g:g || this.empty,bare:!g,hat:own || P?.config?.kind==='tank' ? P.hat : undefined,wear:own ? P.wear : undefined,alpha:1,fog:0,red:0,hot:0,shadow:false,fromPose:P};
      this.actors.set(L,q);
    }
    const down=L.st==='drop' && L.land>0, k=L.k*RK, act=down ? 'drop' : L.t<seconds.pick && L.st==='held' ? 'pick' : 'held';
    const P=q.P=q.player.step({who:L.r.core || 'x',id:L.id,seed:L.seed,dir:L.dir,gun:q.g,empty:q.bare,hat:q.hat,wear:q.wear,act,
      t:down ? L.land : act==='pick' ? L.t/seconds.pick : 0,heldTime:L.t,swing:down ? 0 : -L.a,swingV:down ? 0 : -L.v,fromPose:q.fromPose},dt);
    heldParts(P);
    q.scale=L.k; q.coat=Math.max(0,L.r.core ? 0 : L.r.coat); q.light=1.16; q.z=0;
    [q.x,q.y]=down ? foot : [x-P.grab[0]*k,y+P.grab[1]*k];
    return q;
  }
  // 炮身的纹理跟鼠不同。两次只提交各自的一段，阴影和挡光仍复用整段索引。
  segment(batch,q,front) {
    const p=q.P,v=q.slice??={meshes:[]},at=q.barrel[3],lo=front?at:0,hi=front?p.meshes.length:at;
    v.receiver=front?p.receiver:null;v.barrel=front?p.barrel:null;
    const c=front?(q.front??={}):(q.back??={});
    if(this.reuse(batch,q,c,lo,hi))return;
    v.meshes.length=hi-lo;
    for(let i=lo;i<hi;i++)v.meshes[i-lo]=p.meshes[i];
    batch.spr(v,q.x,q.y,q.scale*RK,q.coat,q.alpha,q);
    this.finish(batch,c);
  }
  finish(batch,c){
    c.end=batch.n;c.stop=batch.count;c.next=batch.used;c.lastTile=batch.tiles;
  }
  // 稳定的炮组没有枪身反投影。只更新动态分量，遮挡和裁剪发生变化时走完整提交。
  refresh(batch,q,c,lo,hi){
    const a=q.P.meshes,prev=c.layout;
    if(!prev||prev.length!==hi-lo)return false;
    const v=batch.vertices,k=q.scale*RK,x=q.x,y=q.y;
    let j=batch.n<<3;
    for(let i=lo;i<hi;i++){
      const m=a[i],l=i-lo,d=m.data;
      if(prev[l]!==m||m.clip||m.alpha!==1||m.weapon!==c.weapons[l])return false;
      const n=d.length|0;
      let u=0;
      // 大网格每四点展开一次，耳朵、掌指等四角片恰好只进一次。
      for(;u+27<n;u+=28,j=j+32|0){
        v[j]=x+k*d[u];v[j+1]=y-k*d[u+1];v[j+4]=d[u+4];v[j+5]=d[u+5];v[j+6]=d[u+6];
        v[j+8]=x+k*d[u+7];v[j+9]=y-k*d[u+8];v[j+12]=d[u+11];v[j+13]=d[u+12];v[j+14]=d[u+13];
        v[j+16]=x+k*d[u+14];v[j+17]=y-k*d[u+15];v[j+20]=d[u+18];v[j+21]=d[u+19];v[j+22]=d[u+20];
        v[j+24]=x+k*d[u+21];v[j+25]=y-k*d[u+22];v[j+28]=d[u+25];v[j+29]=d[u+26];v[j+30]=d[u+27];
      }
      for(;u<n;u+=7,j=j+8|0){
        v[j]=x+k*d[u];v[j+1]=y-k*d[u+1];v[j+4]=d[u+4];v[j+5]=d[u+5];v[j+6]=d[u+6];
      }
    }
    return true;
  }
  reuse(batch,q,c,lo=0,hi=q.P.meshes.length){
    const same=c.frame===this.frame-1 && batch.vertices && c.batch===batch && c.n===batch.n && c.i===batch.count && c.start===batch.used && c.tile===batch.tiles && c.small===q.small &&
      c.alpha===q.alpha && c.x===q.x && c.y===q.y && c.scale===q.scale;
    c.frame=this.frame;
    const crew=batch.stride===8&&!q.from&&(q.family==='mount'||q.family==='loader');
    if(same&&(q.skip||crew&&this.refresh(batch,q,c,lo,hi))){
      batch.style(c.start*4,q.y,q.coat,q.alpha,q);
      batch.n=c.end;batch.count=c.stop;batch.used=c.next;batch.tiles=c.lastTile;return true;
    }
    c.start=batch.used;c.tile=batch.tiles;c.small=q.small;
    if(crew){
      const prev=c.layout??=[],weapon=c.weapons??=[];
      prev.length=weapon.length=hi-lo;
      for(let i=lo;i<hi;i++){
        const m=q.P.meshes[i];
        if(m.clip||m.alpha!==1){prev.length=0;break;}
        prev[i-lo]=m;weapon[i-lo]=m.weapon;
      }
    }else c.layout=null;
    c.batch=batch;c.n=batch.n;c.i=batch.count;c.x=q.x;c.y=q.y;c.scale=q.scale;c.alpha=q.alpha;
    return false;
  }
  draw(batch,q) {
    // 歇着时隔帧求姿。前面的角色没有改动这段缓冲时，直接重用上帧已排好的顶点和索引。
    let c;
    if((q.family||q.camp)&&!q.from&&batch.vertices){
      c=q.whole??={};
      if(this.reuse(batch,q,c))return;
    }
    let p=q.P;
    if (q.small && !q.from && p.bare && !p.receiver && !p.barrel) {
      const a=this.small.meshes;
      a.length=p.meshes.length;
      for (let i=0;i<a.length;i++) a[i]=smallMesh(p.meshes[i]);
      p=this.small;
    }
    batch.spr(p,q.x,q.y,q.scale*RK,q.coat,q.alpha,q);
    if(c)this.finish(batch,c);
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

// 枪炮、鸟都绕锚点转。投影、挡光和本体共用算好的一只框。
export function gearQ(f,px,py,rot,fl,k=1,q=[]) {
  const o=f.o,w=o[2]*k,h=o[3]*k,cx=(w/2-o[0]*k)*(fl?-1:1),cy=o[1]*k-h/2,c=Math.cos(rot),s=Math.sin(rot);
  q[0]=f;q[1]=px+c*cx-s*cy;q[2]=py+s*cx+c*cy;q[3]=w;q[4]=h;q[5]=rot;
  q[6]=q[7]=q[8]=q[10]=0;q[9]=1;q[11]=fl;
  return q;
}
// 每帧清游标，延迟执行的排序项不能共用一个可变姿势或坐标框。
function op(layer,z,tex,mode,q){
  const r=layer.rigs,i=r.used++,entry=r.ops[i]??=[0,{box:[],shadow:[]},null];
  const a=entry[1];entry[0]=z;entry[2]=tex;a.mode=mode;a.layer=layer;a.q=q;
  return entry;
}
export function queueRat(layer,q,z){
  if(!q)return;
  const top=layer.top,b=q.barrel;
  if(b)top.push(op(layer,b[0],layer.mesh,1,q),b,op(layer,b[0],layer.mesh,2,q));
  else top.push(op(layer,z,layer.mesh,3,q));
}
export function queueBase(layer,s,H){
  const f=layer.gearArt.f.plinth, x=-51+SHX*s.z, y=H+SHY*s.z;
  const entry=op(layer,s.z+.008,f.t,0,null),a=entry[1];
  gearQ(f,x,y,0,false,1,a.box);a.light=1.06;a.hot=0;
  layer.tcs(f.t,a.box,x,y,.65);layer.top.push(entry);
}
export function stationParts(s,list){
  const v=list[1];
  if(!v)return;
  if(s.g==='hedge'){
    const n=s.rl>0?Math.floor(4*(1-s.rl/s.G.rl)):4;
    for(let j=0;j<n;j++)piece(list,'hedgeRow'+j,v[1],v[2],v[3]);
  }else if(turrets[s.g]?.twin){
    // 两门炮各有摇架，只有刚刚开火的那根后坐。
    const t=turrets[s.g].p, a=v[3], near=s.bn&1;
    piece(list,v[0],near?v[1]:t[0]*RK,(near?v[2]:t[1]*RK)-10*RK,a,v[4]);
    v[1]=(near?t[0]*RK:v[1])-9*RK;
    v[2]=(near?t[1]*RK:v[2])+10*RK;
  }
}
export function tankParts(s,p,list){
  const t=turrets[s.g], lid=p?.lid??1, u=p?.progress??1;
  const a=clamp((u-.09)*9)*clamp((.76-u)*9);
  piece(list,s.g+'Tail',t.tail[0]*RK,(t.tail[1]+16*a)*RK,-a*.48);
  const closed=lid>=.5;
  piece(list,s.g+(closed?'Shut':'Open'),t.hatch[0]*RK,t.hatch[1]*RK,closed?(1-lid)*.75:-lid*1.16);
}
export function queueGear(layer,s,q,x,y,held,worn,chief=false,parked=false){
  const {rigs,gearArt}=layer,k=chief?s.sc:1;
  const active=!parked&&mounted(s.g),flip=active&&s.dir<0,d=flip?-1:1,z=chief?s.z:s.z+.002;
  if(q)q.barrel=null;
  const list=gear(active?rigs.mountState(s):s,held,worn||!!turrets[s.g],rigs.pieces);
  if(s.g==='hedge'||turrets[s.g]?.twin)stationParts(s,list);
  if(turrets[s.g])tankParts(s,q?.P?.emplacement||q?.P,list);
  const stock=held&&q&&!s.mv&&reserves[s.g]&&gearArt.f[s.g+'r'];
  if(stock)piece(list,s.g+'r');
  const panel=active&&(q?.P?.console||s.g==='cram'&&'aaboxb');
  if(panel&&list[list.length-1]?.[0]!==panel&&!(s.G.kind==='cram'&&!held))piece(list,panel);
  for(let i=0;i<list.length;i++){
    const v=list[i],name=v[0],box=stock&&name===s.g+'r';
    if(active&&name==='aaboxb'&&s.g==='pj11')continue;
    const f=box?reserveFrame(stock):active&&name===s.g+'g'&&gearArt.f[s.g+'Core']||gearArt.f[name];        // 有活动件的炮，架好以后炮身不带那几件，零件另画
    if(!f)continue;
    // 弹箱在尾巴和后腿之间。交接时炮身和两段鼠都沿用炮位的纵深。
    const at=box&&q.P.meshes[0]?.slot==='tail'?1:active&&!turrets[s.g]&&!consoles[s.g]&&name===s.g+'g'?q?.P?.partsAt:0;
    const entry=op(layer,at?s.z-(chief ? .001 : 0):z,f.t,0,q),a=entry[1];
    const rect=gearQ(f,x+d*v[1]*k,y+v[2]*k,d*v[3],box?s.dir<0:flip,k,a.box);
    a.light=chief?1.25:1.12;a.hot=v[4]*v[4];
    if(!parked&&!chief&&s.y<90){
      const sh=a.shadow;sh[0]=rect;sh[1]=x;sh[2]=y;sh[3]=.92;if(f.t===gearArt.t)layer.shadows.push(sh);else layer.tcs(f.t,rect,x,y,.92);
    }
    if(at){entry[3]=at;q.barrel=entry;}else layer.top.push(entry);
  }
}
const depth=(a,b)=>b[0]-a[0];
// cover：刚画完的这只鼠，被墙头比他近的东西挡着的地方盖回来
export function drawTop(top,R,tZ,C,fogc,cover) {
  top.sort(depth);
  let cur=tZ;
  for(let i=0;i<top.length;i++){
    const e=top[i],a=e[1],t=e[2]||tZ;
    if(t!==cur){R.flush(cur,C,fogc);cur=t;}
    if(typeof a==='function'){a();continue;}
    const l=a.layer;
    if(!a.mode){l.gearAt(a.box,a.light,a.hot);l.mask.push(a.box);}
    else if(a.mode===3)l.rigs.draw(l.mesh,a.q);
    else l.rigs.segment(l.mesh,a.q,a.mode===2);
    if(a.mode>1)cover(a.q,()=>{R.flush(cur,C,fogc);cur=tZ;});
  }
  R.flush(cur,C,fogc);
}
