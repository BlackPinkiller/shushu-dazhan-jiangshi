import {crewSpot} from './rig-actions/crew-spots.js';
// 墙头只读枪位。炮身走场景队列，骨架与场景共用同一后坐量和脚下原点。
import {RK} from './base.js';
import {clamp} from './core.js';
import {createEmplaced,mounts} from './rig-actions/emplaced.js';
import {createLoader,loaderMount} from './rig-actions/loader.js';
import {createPose as throwing,snapshot} from './rig-actions/throw.js';
import {createPose as tube} from './rig-actions/tube.js';
import {createPose as flame,flame as burner} from './rig-actions/flame.js';
import {freezeCamp,joinCamp} from './rig-actions/camp-join.js';

// 拎起时仍让原播放器算抓点、摆角和落地。按接姿后的机匣四角装回该枪自己的附件。
const fittings={m67:['m67Pin','m67Spoon'],stick:['stickCap'],mills:['millsPin'],rg:['rgBolt','rgRound'],
  rpg7:['rpg7Head'],pzf100:['pzfHead'],carlg:['carlgCap'],m202:['m202Clip']};
export function heldParts(p){
  const g=p.config;
  if(p.bare||!portable(g))return;
  const list=p.meshes,body=p.receiver,d=body.data,dir=p.yaw;
  const i=list.indexOf(body)+1;
  if(list[i]?.name==='slide')list.splice(i,1);
  p.count=list.length;
  const n=p.count;
  const angle=Math.atan2(d[8]-d[1],dir*(d[7]-d[0])),c=Math.cos(angle),s=Math.sin(angle);
  const a=dir*(d[7]-d[0])/body.dx,b=(d[8]-d[1])/body.dx,h=dir*(d[14]-d[0])/body.dy,k=(d[15]-d[1])/body.dy;
  const x=dir*d[0]-body.x*a-body.y*h,y=d[1]-body.x*b-body.y*k;
  for(const name of fittings[p.gun]||[]){
    const mag=name==='m202Clip',u=mag?-25:0,v=mag?-6.6:0;
    const m=p.flat(name,x+a*u+h*v,y+b*u+k*v,angle,Math.hypot(a,b),mag?2:0,0,name,1,Math.hypot(h,k));
    m.weapon=true;
    if(mag)m.cut(x-20*a-6.6*h,y-20*b-6.6*k,c,s);
  }
  if(g.pack){
    const [u,v]=g.tap,A=p.joints.hip,B=p.joints.SN;
    const rot=Math.atan2(dir*(B[0]-A[0]),A[1]-B[1]),cx=Math.cos(rot),sy=Math.sin(rot);
    const X=dir*A[0]-21*cx+24*sy,Y=A[1]-21*sy-24*cx;
    p.flat(g.pack,X,Y,rot);
    const valve={x:X+u*cx-v*sy,y:Y+u*sy+v*cx};
    p.flat('fuelValve',valve.x,valve.y,rot);
    p.ox=x;p.oy=y;p.gc=a;p.gs=b;p.foreshorten=1;
    // 拎起转腕时背具可以沿背带滑动，够不到就把罐子带向喷枪，不能拉长胶管。
    const dx=p.gx(...g.inlet)-valve.x,dy=p.gy(...g.inlet)-valve.y,d=Math.hypot(dx,dy);
    if(d>g.hose){
      const u=1-(g.hose-.1)/d;
      valve.x+=dx*u;valve.y+=dy*u;
      for(let i=n;i<n+2;i++){
        const a=list[i].data;
        for(let j=0;j<a.length;j+=7){a[j]+=dx*u;a[j+1]+=dy*u;}
      }
    }
    burner.hose({valve},p);
    p.joints.socket[0]*=dir;p.joints.handle[0]*=dir;
  }
  const extra=list.splice(n);
  if(dir<0)for(const m of extra){
    for(let j=0;j<m.data.length;j+=7)m.data[j]*=-1;
    if(m.clip){m.clip[0]*=-1;m.clip[2]*=-1;}
  }
  if(g.pack){
    // 管子从背后绕到腹前，接头跟着手里的喷枪走。
    list.splice(i-1,0,extra.pop());
    list.splice(1,0,...extra);
  }
  else list.splice(i,0,...extra);
}

const drivers={mount:createEmplaced,loader:createLoader,throw:throwing,tube,flame};
export const portable=g=>g && drivers[g.group] ? g.group : '';
export const mounted=id=>id && Object.hasOwn(mounts,id);
const period=G=>60/(G.rpm||60);
const wheel={seat:'operate',console:'operate'};
const single=new Set(['mort','gun']);
const walk=a=>a==='walk'||a==='run';
const joinActs=new Set(['walk','run','jam','duck','idle','rest']);

// 连发时只给复进中的余量再加冲量，炮、掌心和出膛点都读这个值。停火后随原时间常数衰减。
export function observe(a,s,n) {
  const fast=s.G.rpm>=360;
  if(n){
    a.loop+=n; a.span=Math.max(.001,s.cd); a.fired=true;
    a.kick=fast?1-(1-a.kick)*.47**n:1;
  }
  if(fast){
    a.kick*=.92;
    a.rec+=.42*(Math.max(a.kick,s.rec*.62)-a.rec);
  }else a.rec=s.rec;
  // 没有目标时，模拟每隔一小段重新找敌。等待时稳住已经引到身后的手。
  if(s.G.kind==='stick'){
    if(n||s.cd>.16)a.ready=false;
    else if(s.cd>a.cd)a.ready=true;
    a.cd=s.cd;
  }
  if(s.jam>0)a.jam=Math.max(a.jam||0,s.jam);
  else a.jam=0;
}
export function station(o,m,s,rest,a) {
  const hand=m.j!==undefined,side=hand&&s.main,v=side||s,g=mounts[v.g],G=v.G;
  const dir=side?1:s.dir||1,hot=Math.max(s.hot||0,s.heat||0);
  const water=hand && (side||s.cooling) && v.K?.lf?.water && m.j===s.lds.findIndex(Boolean);
  const load=!side && s.rl>0, jam=!side && s.jam>0;
  const cyc=G.mag===1 && (a?.fired||G.kind==='crew'||s.i===-1) ? clamp(1-s.cd/(a?.span||period(G))) : s.cyc??1;
  o.family=hand?'loader':'mount'; o.gun=v.g; o.post=true; o.dir=dir;
  o.aim=side?-.12:a?.aim??s.aim; o.rec=side?0:a?.drawRec??s.rec;
  o.hot=hot; o.on=!side && !!(s.on||s.fire); o.cyc=cyc; o.rest=rest;
  o.seed=o.id; o.loop=side?0:a?.loop||0; o.time=m.t;
  if(load)o.rlk=clamp(1-s.rl/G.rl);
  if(g.kind==='station')o.cyc=load?o.rlk:1;
  // 速射舰炮每次送进一夹，炮长不必每发都开关舱盖。
  if(G.dual&&a?.fired&&o.on)o.cyc=((Math.max(1,a.loop)-1)%6+cyc)/6;
  if(hand){
    o.j=m.j; o.offset=m.o; o.spot=crewSpot(s,m); o.mount=loaderMount(s,m,o.spot?dir:1);
    if(o.spot?.[0]>0){o.dir=-dir;if(g.kind==='station')o.mount[0]*=-1;}
    if(g.kind==='tank'||g.kind==='station'){o.act='ldshell';o.t=o.cyc;return o;}
    const waiting=side||jam||rest&&G.hold!=='belt'||o.spot&&!load&&!o.on;
    o.act=water?'pour':waiting?'stand':'ld'+G.hold;
    o.quick=G.hold==='clip' && G.rl<1;
    o.loading=load;
    o.beltEnd=fixedBelt[v.g];
    o.stripHand=!g.strip||m.j===s.lds.findIndex(Boolean);
    if(load && G.hold==='shell')o.cyc=o.rlk;
    if(load && m.j && G.hold!=='shell')o.rlk=(o.rlk+.5)%1;
    return o;
  }
  o.hasLoader=!!s.lds?.some(Boolean);
  if(g.kind==='tank'||g.kind==='station'){o.act='hold';o.t=o.cyc;return o;}
  o.act=jam?'jam':load?'reload':rest?'rest':wheel[g.kind]||(o.on?'fire':'hold');
  o.t=jam?clamp(1-s.jam/(a?.jam||s.jam)):load?o.rlk:single.has(g.kind)&&G.mag===1?cyc:
    G.mag>1 && (g.kind==='gun'||g.kind==='amos'||g.kind==='vasilek')?1-o.rec:cyc;
  // 转管枪不能用每秒几十次回零的冷却驱动头部振动。
  if(g.kind==='hmg'){
    const beat=m.t*(g.style==='rotor'?.9:1.9);
    o.cyc=beat%1;o.loop=Math.floor(beat);
    o.burst=clamp(o.rec*.65+hot*.4);
    if(!load&&!jam)o.t=o.cyc;
  }
  return o;
}

export function carry(o,s,g,rest,a,sim) {
  const on=!!(s.on||s.fire), fired=!!a?.n;
  o.family=g.group; o.post=true; o.gun=s.g; o.dir=s.dir||1;
  o.aim=s.aim; o.on=on; o.rec=s.rec; o.seed=o.id;
  o.loop=a?.loop||0; o.effects=false;
  o.rk=s.i===-1?sim.rlK2(s):sim.rlK(s);
  if(s.jam>0){o.act='jam';o.t=clamp(1-s.jam/(a?.jam||s.jam));}
  else if(s.rl>0){o.act='reload';o.t=clamp(1-s.rl/s.G.rl);}
  else if(g.group==='flame'){
    o.ft=s.ft<0?s.ft*g.rl/s.G.off:(s.ft||0)/(1+(s.K?.on||0));
    o.act=o.ft<0?o.ft>-.86*g.rl?'reload':'fire':on?'fire':rest?'idle':'hold';
    o.auto=true;
  }else{
    // 冷却长短含连发技能与随机间隔。按本发实际剩余量倒排引手，第一发也利用上岗冷却。
    const span=a?.span||period(s.G), c=fired?0:clamp(1-s.cd/span);
    if(g.release){
      const u=a?.fired && c<.44 ? c : Math.max(.44,1-.3*clamp(s.cd/Math.min(2.5,.3*span)));
      o.cyc=fired?0:a?.ready ? .982 : u;
      if(o.cyc<.44)o.loop=Math.max(0,o.loop-1);
      o.on=on||sim.phase==='night' && (!rest||sim.alive>0||sim.pile>.01);
      o.act=o.cyc<.44||o.on&&o.cyc>=.7?'fire':rest?'idle':'hold';
      o.auto=o.act==='fire';
    }else{
      o.cyc=c;
      const end=g.group==='tube'?.84:.64;
      o.act=(fired||a?.fired&&c<.07)?'fire':g.capacity===1&&a?.fired&&c<end?'reload':rest?'idle':'hold';
      if(o.act==='fire')o.t=clamp(c/.07);
      if(o.act==='reload')o.t=clamp((c-.07)/(end-.07));
    }
  }
  return o;
}

// 旧炮画笔已画机盖和进弹口这段链。装填手只把自由段递到旧图最后一节。
const fixedBelt={sg43:[-13,18],nsv:[-10,17],kord:[-12,17],m3m:[-13,17],mk47:[-10,16],
  vickers:[-11,18],maxim10:[-13,20],m2:[-6,3],dshk:[0,19],kpv:[-14,17],
  qjz89:[-12,17],mk19:[-10,13.4]};
function trim(p) {
  if(!p.ntools)return;
  const fixed=fixedBelt[p.gun]||p.gun==='m45';
  let w=p.partsAt;
  for(let i=w;i<p.meshes.length;i++){
    const m=p.meshes[i];
    if(m.name==='cLid'||m.name==='cLink'&&fixed&&!p.loader)continue;
    if(m.name==='cRim'&&p.gun!=='zu23'&&p.gun!=='pj11')continue;
    p.meshes[w++]=m;
  }
  p.count=p.meshes.length=w;
}
export function changing(q,o) {
  return q.family!==o.family || q.weapon!==o.gun || q.dir!==o.dir || q.loading!==o.loading ||
    q.act!==o.act && (joinActs.has(q.act)||joinActs.has(o.act)||q.family==='loader'||q.act==='reload'&&q.P.progress<.94);
}
export function freezeWall(q,o) {
  q.native=q.family===o.family && q.weapon===o.gun && q.P.yaw===o.dir && !q.P.turning && !!q.P.stage;
  return q.native?snapshot(q.P):freezeCamp(q.P);
}
export function operate(data,q,o,u,dt,a) {
  const mounted=o.family==='mount',crew=mounted||o.family==='loader';
  if(q.driver!==o.family){q.driver=o.family;q.work=drivers[o.family](data);}
  o.x=q.x;o.y=q.y;o.scale=RK*q.scale;o.z=q.z;o.seed=o.id;o.effects=false;
  if(o.act==='pour'){
    if(!q.pouring)q.pourTime=0;
    o.t=(q.pourTime+=dt)/1.55%1;
  }
  q.pouring=o.act==='pour';
  if(o.auto){o.act=undefined;o.rest=q.act==='idle';}
  if(!crew && !o.auto && o.t==null)o.time=q.clock;
  const launch=o.post && !crew && (a?.n || o.family==='flame' && o.ft>=0 && o.on && !q.native);
  if(launch){q.from=null;u=1;}
  const turn=!crew && q.from && q.from.yaw!==o.dir && walk(q.act);
  if(turn){
    o.motion=o.act;o.dir=q.from.yaw;o.act='turn';o.t=u;
  }else if(q.native && q.from && u<1){o.from=q.from;o.enter=u;}
  const p=q.work.frame(o);
  if(crew)trim(p);
  if(u<1 && !turn && !q.native){
    const b=joinCamp(q.from,p,u,q.join??={});
    if(mounted){b.muzzle=p.muzzle;b.console=p.console;b.emplacement=p;}
    return b;
  }
  return p;
}

// 枪口的飞行起点只写一次。火光在存续期间另跟随活动枪口。
export function locate(p,tip,x,y,k) {
  p=p.emplacement||p;
  const m=p.muzzle,release=p.release;
  if(release?.k==='release'){tip.x=release.x;tip.y=release.y;tip.a=release.angle;return;}
  if(!m?.active)return;
  tip.x=m.x;tip.y=m.y;tip.a=m.angle;
  const rear=p.config.rear || (p.config.vent && p.config.port);
  if(rear && tip.rear){
    tip.rear.x=x+(p.stationDir||p.yaw)*p.gx(...rear)*k;tip.rear.y=y-p.gy(...rear)*k;tip.rear.a=m.angle+Math.PI;
  }
  if(tip.pending){
    for(const v of tip.pending){
      const b=v.base;
      if(b?.x==null)continue;
      const c=Math.cos(b.a-v.a),n=Math.sin(b.a-v.a),X=v.p.x-v.x,Y=v.p.y-v.y;
      v.p.x=b.x+c*X-n*Y;v.p.y=b.y+n*X+c*Y;
    }
    tip.pending=null;
  }
  if(tip.case){
    const J=p.joints.port;
    tip.case.x=x+J[0]*k*(p.stationDir===p.yaw?1:-1);tip.case.y=y-J[1]*k;
    for(const c of tip.casings||[]){c.p.x+=tip.case.x-c.x;c.p.y+=tip.case.y-c.y;}
    tip.casings=null;
  }
}
