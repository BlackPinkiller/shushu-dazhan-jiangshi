// 白水坝。前兆、实体和投影共用关节。断线的末端由塔架的实际姿势决定。
import { SHX, SHY, clamp, rr } from './base.js';
const {sin,cos,abs,max,min}=Math;
const LUMPS=[['l0','lump0',-30,96,-108,-2.1,16,1.12,.02],['l1','lump1',34,78,86,1.7,22,1.16,.06],['l2','lump0',12,34,38,.5,7,1.26,.1],['l3','lump2',-46,42,-62,-.8,12,1.3,0],['l4','lump1',-6,128,-14,2.6,20,.95,.14],['l5','lump2',48,120,128,2.2,26,1,.04]];
const ease=u=>(u=clamp(u,0,1),u*u*(3-2*u));

export function damOmen(B,part,x,y,k,f,c) {
  const at=(n,a=0)=>part(B[n],x+B[n].p[0]*k,y+B[n].p[1]*k,a);
  const arm=(i,a)=>part(B['fa'+i],...at('ua'+i,a),a*.68);
  if (B.mast) at('mast',.06*f);
  if (B.bell) at('bell',-.04*c);
  if (B.ua1) arm(1,-.19*c);
  for (let i=1;i>=0;i--) {
    const a=(i ? -1 : 1)*f*(B.fissure ? .19 : .35);
    part(B['foot'+i],...part(B['shin'+i],...at('th'+i,a),a+.21*abs(c)),0);
  }
  at('body'); at('head');
  if (B.ua0) arm(0,.19*c);
  if (B.gate) { at('links',.05*f); at('gate',.04*c); }
}

export function damPose(p,o,depth) {
  const {B,fall:t,collapse:u,up,follow,stagger}=p;
  const x=p.hx,y=p.hy,a=p.lean;
  if (B.fissure) {
    // 掉三回冰：外圈的冰角一批批没了，里头的尸体露出来
    const body=B['body'+(p.melt||'')], shed=p.dead ? ease((t-.2)/.4) : 0;
    // 冰墙靠底下的短腿推行，蓄力时整个重心退到后沿。撞击帧由 motor 锁定。
    const push=p.motor('glacier',24*up-17*follow,-19,21,.82);
    const lean=p.motor('shelf',.16*a-.073*up+.03*follow,.086,23)+1.22*u;
    p.hx=x+push; p.hy=max(34,y-7*up);
    // 后坐时下沿先碰地，雪檐和裂缝必须随整块冰一起抬起。
    if (!p.dead) p.hy=max(p.hy,depth(body,lean)-sin(lean)*body.c[0]-cos(lean)*body.c[1]);
    p.leg(1); p.leg(0);
    p.put(body,p.hx,p.hy,lean,1-.3*u,1-.19*u,'body',1,1-shed);
    const gap=stagger ? 1 : u;
    if (gap) p.put(B.fissure,p.hx,p.hy,lean,1-.3*u,1-.19*u,'fissure',1,gap*(1-shed));
    const h=B.head.p[1]-B.body.p[1], dx=B.head.p[0];
    p.loose('crest',B.head,p.hx+dx*cos(lean)-h*sin(lean),p.hy+dx*sin(lean)+h*cos(lean),
      lean+.013*sin(p.t*3),t-.25,.79,-79,2.96,11);
    // 倒下的时候碎成几大块，尸体散在冰块中间
    if (p.dead && t>.08) for (const [n,b,dx,h,to,ang,lift,size,wait] of LUMPS)
      p.loose(n,B[b],p.hx+dx,p.hy+h,.2*ang,t-.08-wait,.62+.1*size,to,ang,lift,size);
    return;
  }
  if (B.mast) {
    const shake=stagger ? .055*sin(47*p.t)*max(0,1-stagger*.6) : 0;
    const tilt=p.motor('towerAngle',a*.54+.36*up+.053*p.phase+shake,.72,12,.6);
    const mast=p.loose('mast',B.mast,x,y,tilt,t-.21,1.03,-77,-1.12,18);
    p.current=o.ch ? (.31+.66*up)*(.85+.15*sin(p.t*57)) : stagger ? .86*max(0,1-stagger)*abs(sin(p.t*27)) : 0;
    p.mast=mast;
  } else {
    const pool=ease((t-.46)/.92);
    if (pool) {
      const q=p.put(B.pool,0,101*pool,0,.55+.55*pool,pool,'pool',1,pool);
      q.detached=true;
    }
    p.loose('bell',B.bell,x,y,a+.025*sin(p.t*2),t-.17,1.08,-42,-1.2,21);
  }
  p.arm(1); p.leg(1); p.leg(0); p.torso(); p.arm(0);
  if (B.gate) {
    const opening=p.openGate=clamp(p.spring('shield',o.exposed>0 || stagger ? 1 : o.ch ? ease(o.ch.t/.64) : 0,18,.84),0,1);
    const plant=p.motor('plant',o.surge>0 ? 1 : 0,1,25);
    const chain=p.loose('links',B.links,x,y,a+.08*sin(3*p.t)+p.phase*.09,t-.31,.83,2,1.39,26);
    const gate=p.loose('gate',B.gate,x-53*opening-41*plant,y-47*opening-42*plant,
      a*.22+.8*opening-.08*plant,t-.12,1.15,-54,1.52,13);
    if (!p.dead) gate.y=max(gate.y,depth(gate.b,gate.a));
    if (p.dead) {
      const down=ease((t-.32)/.95);
      chain.alpha*=1-ease((t-.72)/.43);
      for (let i=0;i<p.count;i++) {
        const q=p.quads[i];
        if (q===gate || q===chain || q.detached || q.b===B.bell) continue;
        q.alpha*=1-down; q.y*=1-.7*down;
      }
    }
  }
}

const effects=[];
export function damEvent(e,s,snd,part,flash) {
  const k=e.t;
  if (k!=='icechips' && k!=='calve' && k!=='burrowout' && k!=='drain' && k!=='absorb' &&
      k!=='whip' && k!=='arcsweep' && k!=='backarc' && k!=='slurry' && k!=='washgate') return false;
  const x=e.x+e.z*SHX,y=e.y+e.z*SHY;
  if (k==='icechips'||k==='calve'||k==='burrowout') {
    if (k==='calve') snd.thud(630);
    const large=k==='calve', earth=k==='burrowout'&&!e.snow;
    // 碎冰跟地面同一排。低密度时多带几片，尸潮里仍受全局粒子池限制。
    for (let i=0;i<(large ? 21 : 5);i++) part({k:'frost',z:e.z,x:x+(large ? rr(-58,58) : 0),y,
      vx:rr(-110,90),vy:rr(38,large ? 220 : 120),g:520,life:rr(.28,.66),s:rr(2,large ? 11 : 5),
      r:rr(0,6),vr:rr(-15,15),fy:e.z*SHY,earth});
  } else if (k==='washgate') snd.ping();
  else {
    if (k==='slurry') snd.thud(790);
    else { snd.ping(); flash(x,y+24,63,[.34,.68,1],.8,.18,18,0,0,0,e.z); }
    effects.push({...e,start:s.t,seed:rr(0,920)});
  }
  return true;
}

export function drawDamFoes(s,S,X,brutes,T,snd) {
  const glow=(x,y,w,l)=>S(X.glow,x,y,w,w,0,.24,.59,1,l,0,false,0,20);
  function line(x,y,u,v,w,r,g,b,al,light=0) {
    S(X.px,(x+u)*.5,(y+v)*.5,Math.hypot(x-u,y-v)+.44,w,Math.atan2(v-y,u-x),r,g,b,al,0,false,0,light);
  }
  function arc(x,y,u,v,seed,d,al) {
    const n=clamp(Math.ceil(Math.hypot(u-x,v-y)/14),4,34);
    let a=x,b=y;
    for (let i=1;i<=n;i++) {
      const f=i/n,j=seed+i*4.87+(T*29|0)*6.15,k=i===n ? 0 : 8*d;
      const m=x+(u-x)*f+k*sin(j*4.7),h=y+(v-y)*f+k*cos(j*2.36);
      line(a,b,m,h,d*6,.12,.38,.91,.28*al,20);
      line(a,b,m,h,d*2.3,.38,.74,1,.78*al,20);
      line(a,b,m,h,d*.93,.91,1,1,al,20);
      if (i%5===2) line(m,h,m+sin(j)*19*d,h+cos(j)*24*d,.77*d,.56,.83,1,.81*al,20);
      a=m; b=h;
    }
  }
  for (const p of brutes.poses.values()) {
    if (!p.dam) continue;
    const x=p.x+p.z*SHX,y=p.y+p.z*SHY,k=p.scale,d=p.flip ? -1 : 1;
    if (p.k==='deep' && p.dead && p.fall<1.3) {
      const n=Math.floor(p.fall*8);
      if (n!==p.rattle) { p.rattle=n; if (n>2) snd?.ping(); }
    }
    if (!p.mast || p.dead && p.fall>1.05) continue;
    const q=p.mast,c=cos(q.a),b=sin(q.a),current=p.current;
    if (current>.13 && (T*6|0)!==p.buzz) { p.buzz=T*6|0; snd?.ping(); }
    // 绕塔架关节旋转，断线按重力向下垂，转身只镜像横向位移。
    for (let j=0;j<3;j++) {
      const dx=[-23,101,26][j],dy=[138,72,182][j];
      const a=x+d*k*(q.x+c*(dx-q.b.c[0])-b*(dy-q.b.c[1]));
      const h=y+k*(q.y+b*(dx-q.b.c[0])+c*(dy-q.b.c[1]));
      let u=a,v=h;
      if (current>.1) glow(a,h,46*k,current*.68);
      for (let i=1;i<=9;i++) {
        const f=i/9,m=a+d*k*f*(14*sin(T*3+j*2-f)+current*11*sin(26*T+f)+8*p.phase),
          z=max(y+2,h-k*f*(72+j*19));
        line(u,v,m,z,2.2*k,.085,.077,.067,p.alpha);
        line(u+.51,v,m+.51,z,.75*k,.54,.46,.36,p.alpha);
        u=m; v=z;
      }
      glow(u,v,13+24*current,.46+.54*current);
      if (current || sin(T*31+j*73)>.45) arc(u,v,u+k*12*sin(T*54+j),v-k*13*cos(T*37+j),j,.61+current,.9);
      if (current && j===1) arc(u,v,x+d*p.hx*k,y+(p.hy+49)*k,p.id,1.13,current);
      if (j===0) { p.tipX=u; p.tipY=v; }
    }
  }
  for (let j=effects.length-1;j>=0;j--) {
    const e=effects[j],a=s.t-e.start,p=brutes.poses.get(e.id),sludge=e.t==='slurry';
    const sweep=e.t==='arcsweep',u=a/(sludge ? 1.25 : sweep ? .96 : .42);
    if (u>=1 || u<0) { effects.splice(j,1); continue; }
    const z=sweep ? u : e.target ?? e.z, x=e.x+e.z*SHX,y=e.y+e.z*SHY;
    const al=clamp(5*(1-u),0,1);
    if (sludge) {
      for (let i=0;i<23;i++) {
        const f=i/22,v=clamp(u*2.6-f*.65,0,1),h=s.wallH+SHY*f;
        const l=x+(SHX*f-45-x)*v,w=e.z*SHY+(h-e.z*SHY)*v+109*sin(v*Math.PI)+13*sin(T*17+i);
        S(X.smoke[i%4],l,w,66,54,v,.35,.26,.17,.87*al);
        S(X.smoke[(i+1)%4],l-6,w+14,45,19,v,.69,.59,.39,.69*al);
      }
    } else if (e.t==='absorb'||e.t==='drain') {
      arc(x,y+2,x+11*sin(u*12),y+32,e.seed,.9,al);
    } else {
      const back=e.t==='backarc',m=back ? x : SHX*z-12,h=back ? y+84 : SHY*z+(sweep ? s.wallH+24 : 16);
      arc(p?.tipX ?? x,p?.tipY ?? y+160,m,h,e.seed,sweep ? 2.25 : 1.28,al);
      glow(m,h,78,al);
    }
  }
}
