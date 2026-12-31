// 港口的首领和水迹。前臂的末端就是第一环，末环始终穿过锚眼。
import { DT, SHX, SHY, clamp, rr } from './base.js';
import { sacs } from './foe4.js';
const {sin,cos,PI,hypot,atan2}=Math;
const mix=(a,b,f)=>a+(b-a)*f;
const ramp=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x);};
function chain(p,u,v,x,y,sag) {
  const n=Math.min(24,Math.max(4,Math.ceil((hypot(x-u,y-v)+sag*.85)/9)));
  let a=u,b=v;
  for(let i=1;i<=n;i++) {
    const t=i/n,c=mix(u,x,t),d=mix(v,y,t)-4*t*(1-t)*sag;
    p.put(p.B.link,(a+c)*.5,(b+d)*.5,atan2(d-b,c-a),(hypot(c-a,d-b)+4)/15,i&1?.58:1,'link');
    a=c;b=d;
  }
}
function haul(p,o,dx,charge) {
  const B=p.B,t=p.t,fall=ramp(.08,1.1,p.fall),u=charge, wind=2*PI*3*u,
    arc=ramp(0,.16,u)*(1-ramp(.88,1,u)),pull=ramp(.9,1,u), hook=clamp((o.hook||0)/.85);
  p.walk(dx,p.dead || !!o.ch || o.sta>0);
  p.fold=fall; p.tapLeg=0;
  p.hx=3*p.phase+13*arc-58*fall;
  p.hy=55+3*p.lift+1.4*sin(t*2.4)-40*fall;
  p.lean=.04+.04*p.phase+.065*sin(wind)*arc+.24*(o.sta>0)+1.14*fall+(.14*pull-.21*sin(PI*hook));
  const C=cos(p.lean),S=sin(p.lean);
  const put=(b,a,ox=0,oy=0)=>{
    const x=b.p[0]+ox,y=b.p[1]-56+oy;
    return p.put(b,p.hx+C*x-S*y,p.hy+S*x+C*y,a);
  };
  const arm=(i,a,b)=>{
    const up=B['ua'+i],lo=B['fa'+i], q=put(up,a);
    const x=q.x+cos(a)*(up.j[0]-up.c[0])-sin(a)*(up.j[1]-up.c[1]);
    const y=q.y+sin(a)*(up.j[0]-up.c[0])+cos(a)*(up.j[1]-up.c[1]);
    p.put(lo,x,y,b);
    return [x+cos(b)*lo.j[0]-sin(b)*lo.j[1],y+sin(b)*lo.j[0]+cos(b)*lo.j[1]];
  };
  arm(1,.17*p.phase-.62*arc-.42*fall,-.24-.14*p.phase-.85*arc);
  p.leg(1);p.leg(0);
  put(B.body,p.lean);
  put(B.head,p.lean+.065*sin(t*2.28)-.33*arc,0,2*sin(t*2.28));
  const lift=ramp(0,.21,u)*(1-ramp(.9,1,u)), h=clamp(pull+hook*2);
  const [a,b]=arm(0,.094*p.phase+lift*(1.97+.34*cos(wind))+h*2.72-.65*fall,
    .24+.1*sin(t*3)+lift*(1.89+.56*sin(wind))+h*2.2+fall*.65);
  const ready=clamp(pull+hook*2);
  let x=mix(131,a+87*cos(wind),arc), y=mix(47.5+1.1*sin(t*8),b+36+65*sin(wind),arc),r=wind+mix(.51,PI*.5,arc);
  x=mix(x,(-p.simX+5)/p.scale,ready);
  y=mix(y,p.wallH/p.scale+42,ready);
  r=mix(r,(o.ch?6*PI:0)-.26,ready);
  if(o.loose>0 || o.sta>0) {
    const d=clamp(1-(o.loose||0)/.58), f=ramp(1.25,0,o.sta||0);
    x=mix(mix(p.lastX??x,49,d),131,f);
    y=mix(mix(p.lastY??y,47,d)+205*d*(1-d),47.5,f);
    const a=p.lastR??r;
    r=mix(atan2(sin(a-.65),cos(a-.65))*(1-d)+.65,.51,f);
  } else {p.lastX=x;p.lastY=y;p.lastR=r;}
  if(p.dead) {x=mix(x,105,fall);y=mix(y,29,fall);r=mix(r,1.49,fall);}
  p.anchorX=x; p.anchorY=y; p.handX=a; p.handY=b;
  // 锚爪触地后仍以锚眼为链端。链节按到地面的距离逐个落地。
  const n=p.count;
  const anchor=p.put(B.anchor,x,y,r);
  if(p.dead) {
    const shift=Math.min(anchor.floor,anchor.floor*ramp(.58,1,fall));
    y-=shift;
  }
  chain(p,a,b,x,y,(1-arc)*(1-ready)*Math.min(24,Math.max(0,(y+b-25)*.29))+3);
  p.dragging=!p.dead && !o.ch && !(o.hook>0 || o.loose>0 || o.sta>0);
  if(p.dead) {
    settle(p,fall,n+1);
    for(let i=n+1;i<p.count;i++) p.quads[i].y-=Math.min(0,p.quads[i].floor);
  }
}
function settle(p,f,n=p.count) {
  for(let i=0;i<n;i++) {
    const q=p.quads[i];
    q.y-=Math.min(q.floor,q.floor*ramp(.58,1,f));
  }
}
function whale(p,o,dx,u) {
  p.travel+=Math.abs(dx)/p.scale;
  const B=p.B,t=p.t,d=p.fall,drop=ramp(.04,.66,d), bob=1.7*sin(t*1.6)+2.3*sin(p.travel*.27);
  const v=38+bob+14*u-32*drop, roll=-.013*cos(t*2.4)+u*.093-.13*drop;
  p.hy=v;p.hx=0;
  // 两排抬鲸的轮流落脚，木杠的起伏与鲸腹同步。
  for(let row=0;row<2;row++) for(let j=0;j<5;j++) {
    const x=j*55-117+row*13, phase=p.travel*.37+j*2.3+row*PI;
    const h=Math.max(0,3.6*sin(phase))*(1-drop);
    const frame=(Math.floor(p.travel*.16+j*.6+row*2)&3)*2+((j+row)&1);
    p.put(B['row'+frame],x+1.5*cos(phase),h+5*(1-row),.046*sin(phase)+drop*(j%2?1.25:-1.37),1,1+.03*sin(phase)+.24*u,'bearer',row?1:.63,1-drop);
  }
  const skin=1-ramp(.43,1.39,d);
  p.put(B.tail,132,v+26+132*roll,.17*sin(t*2.7)-.14+.84*u-.82*drop,1,1,'tail',1,skin);
  p.put(B.body,0,v,roll,1,1-.23*drop,'body',1,skin);
  p.put(B.fin,-56,v+32-56*roll,.12*sin(t*2.5)+.54*u-.5*drop,1,1,'fin',1,skin);
  if(o.sacs) p.sacs=o.sacs;
  for(let j=0;j<3;j++) if((!p.sacs || p.sacs[j]>0) && !p.dead) {
    const [x,y]=sacs[j];
    p.put(B.sac,x-5*roll,v+y-39+x*roll,roll,1+.067*sin(t*3+j),1+.14*u+.07*cos(t*3+j));
  }
  if(p.dead) {
    settle(p,drop);
    // 肋骨和脂块分别沿抛物线落下，落地后滚过最后一小段。
    for(let i=0;i<21;i++) {
      const b=i%3?B.rib:B.gut, a=17.91*i, speed=70+236*Math.abs(sin(a));
      const q=p.put(b,67*sin(a)+Math.min(1.12,d)*158*cos(i*6.9),66+18*sin(i)+speed*d-336*d*d,
        i+(i%2?6:-7)*Math.min(1.15,d),1.06);
      if(q.floor<0) q.y-=q.floor;
    }
  }
}
function ghost(p,o,u) {
  const B=p.B, t=p.t,d=p.fall;
  if(o.mhp) p.ship=o;
  const b=p.ship||o;
  p.barge=!!b.tr;
  const tilt=.021*sin(t*1.7)+.034*(1-(b.hull>0))+.52*ramp(.05,1.5,d);
  const swell=2.4*sin(t*2.4)+p.water*4;
  p.hy=swell;p.hx=0;
  const hull=p.barge?B.barge:B.body;
  const fog=p.reveal=ramp(.55,4.1,b.reveal??b.elapsed??5)*(1-ramp(.4,5,b.leave||0));
  p.lamp=clamp(1-d*1.32)*(1-ramp(2,5,b.leave||0));
  const y=swell-242*ramp(.1,1.69,d);
  const mast=p.barge?-77:-126, mh=p.barge?130:158;
  p.lampX=mast*cos(tilt)-mh*sin(tilt); p.lampY=y+mast*sin(tilt)+mh*cos(tilt);
  const q=p.put(hull,0,y,tilt,1,1,'ship',1,fog);
  if(p.dead) {
    // 斜着沉下去的船在水面处裁断，水下的船舷不能盖到前景滩涂。
    q.alpha=0;
    const c=cos(tilt),s=sin(tilt),N=36;
    for(let j=0;j<N;j++) {
      const x=hull.w*((j+.5)/N-.5)+hull.c[0], cut=(swell-y-s*x)/c, top=hull.c[1]+hull.h*.5;
      const h=clamp(top-cut,0,hull.h);
      if(h<=0) continue;
      const r=hull.r, uv=Array.isArray(r)?[mix(r[0],r[2],j/N),r[1],mix(r[0],r[2],(j+1)/N),mix(r[1],r[3],h/hull.h)]:r;
      const part={...hull,r:uv,w:hull.w/N+.36,h,c:[x,top-h*.5]};
      p.put(part,0,y,tilt,1,1,'wreck',1,fog);
    }
  } else if(b.dock) {
    const x=p.barge?-82:-141, v=45;
    p.put(B.ramp,x*cos(tilt)-v*sin(tilt),swell+x*sin(tilt)+v*cos(tilt),tilt+mix(-1.41,.43,clamp((b.ramp||0)+.38*u)),1);
  }
}
export function portPose(p,o,s,i) {
  const dx=s.ax[i]-p.x, ct=s.st[i]?s.ct[i]:0;
  p.dead=!!s.st[i]; p.fall=ct; p.x=s.ax[i];p.y=p.k==='ghost'?0:Math.max(0,s.ay[i]-s.r0[i]);p.z=s.z[i];
  p.wallH=s.wallH;p.water=s.tideV||0;
  p.alpha=p.dead ? clamp((s.life[i]-ct)/.38) : 1;
  if(p.frozen) return;
  p.t+=DT;p.count=0;
  const u=o.ch?clamp(o.ch.t/o.ch.T):0;
  if(p.k==='haul') haul(p,o,dx,u);
  else if(p.k==='whale') whale(p,o,dx,u);
  else ghost(p,o,u);
  if(p.dead && !p.impact && ct>=p.style[0]) {
    p.impact=true;
    if(p.k!=='ghost') p.contact(p.x,true,p.y);
  }
  p.frozen=ct>=p.style[1];
}
export function portOmen(B,part,x,y,k,f,c) {
  const put=(b,a=0,u=b.p[0],v=b.p[1])=>part(b,x+u*k,y+v*k,a);
  if(B.barge) {put(B.body,.016*f);return;}
  if(B.sac) {
    for(let j=0;j<5;j++) put(B['row'+(j&1)],f*.045,j*55-117,2);
    put(B.tail,.12*f,132,65);put(B.body,0,0,39);put(B.fin,.12*c,-56,71);
    for(const [x,y] of sacs) put(B.sac,0,x,y);
    return;
  }
  for(const n of ['ua1','fa1','foot1','shin1','th1','foot0','shin0','th0','body','head','ua0','fa0'])
    put(B[n],n.startsWith('th')?.26*f*(n.endsWith('1')?1:-1):.024*c);
  for(let j=0;j<8;j++) put(B.link,.35,65+9*j,31+j*2.4-7*sin(j*PI/7));
  put(B.anchor,.43,129,48);
}

const bursts=[];
export function portEvent(e,s,snd,part,flash) {
  const k=e.t;
  if(k==='foghorn' || k==='unload') {snd.harbor(15);return true;}
  if(!['shellchip','netopen','whalegas','whalesplit','whaleburst','anchordrop','shipbreak'].includes(k)) return false;
  const x=e.x+e.z*SHX,y=e.y+e.z*SHY,gas=k==='whalegas',burst=k==='whaleburst',chip=k==='shellchip';
  if(k==='netopen') bursts.push({...e,start:s.t});
  if(chip || k==='anchordrop') snd.ping(x);
  if(gas) snd.fizz(); else if(!chip) snd.thud(burst?810:490,x);
  if(chip) flash(x,y+9,31,[1,.81,.48],.55,.1,12,null,0,0,e.z);
  for(let j=0;j<(burst?34:gas?19:7);j++) {
    const smoke=gas||burst||k==='shipbreak';
    part({k:smoke?'sm':chip?'ch':'cl',x:x+rr(-9,9),y:y+rr(1,12),z:e.z,f:j&3,fy:e.z*SHY,
      vx:rr(-132,146),vy:rr(42,gas?255:180),g:smoke?36:535,life:rr(.48,1.17),a:.35,
      gr:smoke?38:0,s:smoke?rr(11,26):rr(2,6),r:rr(0,6),vr:rr(-10,11)});
  }
  return true;
}
export function drawPort(s,S,X,brutes,T) {
  const glow=(x,y,w,h,r,g,b,l)=>S(X.glow,x,y,w,h,0,r,g,b,l,0,false,0,20);
  for(const p of brutes.poses.values()) if(p.k==='ghost') {
    const x=p.x+p.z*SHX,y=p.y+p.z*SHY,k=p.scale,b=p.ship;
    const a=x+p.lampX*k,v=y+p.lampY*k;
    glow(a,v,73*k,64*k,1,.44,.11,.63*p.lamp);
    glow(a,v,13*k,13*k,1,.87,.54,p.lamp);
    const w=p.barge?105:167;
    for(let j=0;j<13;j++) {
      const u=(j*.371+T*.41)%1;
      S(X.smoke[j&3],x+(j/6-1)*w*k+u*38,y+17*k+u*24,131*k,39*k,.03*sin(T+j),.61,.71,.72,p.alpha*(.13+.52*(1-p.reveal)));
      if(p.dead) glow(x+sin(j*1.716)*w*k,y+u*44,6+6*u,7+6*u,.64,.93,1,(1-u)*p.alpha);
    }
    if(!b || p.dead || b.leave || p.reveal<.48) continue;
    for(const j of [0,1]) {
      const u=(j?b.bridge:b.hull)/b.mhp/(j?.42:.58),dx=x+(j?(p.barge?64:132):-22)*k,dy=y+(j?129:19)*k;
      S(X.px,dx,dy,61*k,5*k,0,.065,.046,.04,.95);
      if(u>0) S(X.px,dx+28*k*(u-1),dy,56*k*u,2.6*k,0,1,.61,.21,1,0,false,0,20);
      else S(X.smoke[j],dx,dy+23*k,65*k,84*k,T*.28,.185,.16,.133,.86);
    }
  }
  for(let i=bursts.length-1;i>=0;i--) {
    const b=bursts[i],d=s.t-b.start;
    if(d>.88 || d<0) {bursts.splice(i,1);continue;}
    for(let j=0;j<8;j++) {
      const x=b.x+b.z*SHX+cos(j*2.4)*(22+d*89),y=b.z*SHY+Math.max(1,b.y+sin(j)*22+(90+j*12)*d-336*d*d);
      S(X.px,x,y,26,2.1,j+d*6,.23,.45,.38,1-d);
      S(X.dot,x+13*cos(j+d*6),y+13*sin(j+d*6),8,8,0,.92,.51,.21,1-d);
    }
  }
}
// 稀疏尸群保留完整脚印。密集时每步只抽查一小段，足迹定量循环使用。
export function portTracks(s,S,X,brutes,T) {
  const marks=brutes.tracks ||= [], seen=brutes.prints ||= new Map();
  if(brutes.trackTick!==s.tick) {
    brutes.trackTick=s.tick;
    const add=(x,z,groove)=>{
      if(marks.length>=240) marks.shift();
      marks.push({x,z,t:T,groove});
    };
    for(const p of brutes.poses.values()) if(p.dragging) {
      const x=p.x+(p.anchorX+20)*p.scale;
      if(Math.abs((p.gouge??1e5)-x)>5) {add(x,p.z,true);p.gouge=x;}
    }
    for(let j=0;j<Math.min(180,s.n);j++) {
      const i=(j+s.tick*179)%s.n;
      if(s.kd[i]!==17 || s.st[i] || s.fl[i]>0 || s.y[i]>s.r[i]+4 || s.x[i]<10 || s.x[i]>s.viewR+140) continue;
      const id=s.id[i],last=seen.get(id);
      if(last && Math.abs(last.x-s.x[i])<12) continue;
      if(seen.size>500) seen.delete(seen.keys().next().value);
      const side=last?-last.side:1;
      seen.set(id,{x:s.x[i],side});add(s.x[i],s.z[i]+side*.012,false);
    }
  }
  for(let i=marks.length-1;i>=0;i--) {
    const m=marks[i],a=1-(T-m.t)/(m.groove?14:4.5);
    if(a<=0 || a>1) {marks.splice(i,1);continue;}
    const x=m.x+m.z*SHX,y=m.z*SHY;
    if(m.groove) {
      S(X.scorch[0],x,y,22,8,0,.46,.37,.29,a);
      S(X.soft,x,y+2,15,2,0,.64,.49,.32,.61*a);
    } else {
      S(X.shadow,x,y,11,4,0,.14,.27,.32,.83*a);
      S(X.soft,x-1,y+.8,5,1.1,0,.46,.69,.7,.42*a);
    }
  }
}
