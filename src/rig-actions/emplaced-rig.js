// 炮组只设置骨点和接触约束。皮、袖口、头盔、脚、尾巴和转身沿用持枪骨架。
import {createRig} from '../rig.js'
import {MUZ} from '../muzzle.js'
import {RK} from '../base.js'
import {GUN} from '../arms.js'
import {heavy} from '../arms/hmg.js'
import {aa} from '../arms/aa.js'
import {mortar} from '../arms/mortar.js'
import {artillery} from '../arms/gun.js'
import {ik,limb,turnState} from './bones.js'
import {world} from './stance.js'
import {sin,cos,PI,atan2,abs,clamp,step,mix,link,min,max} from './math.js'

import {turrets,consoles} from '../arms/tank.js'
export const mounts={...heavy,...aa,...mortar,...artillery,...turrets,...consoles}
export const cycle=t=>t-Math.floor(t)
export const pulse=(t,a,b,c,d)=>step(a,b,t)*step(d,c,t)
export const reloadTime=(o,g)=>clamp(o.rlk??(o.rl>0?1-o.rl/GUN[g].rl:o.t??0))
export const transitions={enter:.16,leave:.18}
const axis=[-7,6,17,22,21].map((d,i)=>d*PI/180+i*.0125)

const farFirst=[true,false],nearFirst=[false,true],pins=['SN','SF','hip','hipF']
const sockets=['handle','sight','butt','pocket','pivot','socket','support','near','far']
export function begin(r,o,gun,act,t,p=createRig(r)){
  const g=mounts[gun],m=MUZ[gun]
  if(!g)throw Error('没有炮位 '+gun)
  const who=o.who||'x',dir=o.dir<0?-1:1,id=o.seed??o.id??0,n=o.loop??0
  p.gun=gun;p.config=g;p.who=who;p.act=act;p.progress=clamp(t)
  p.hat=who==='y'?'officer':o.hat??GUN[gun].hat
  p.hero=who==='dd'||who==='ny';p.bare=p.softArm=true
  p.count=0;p.events.length=0;p.bones.length=p.baseBones
  p.turning=p.receiver=p.barrel=null;p.supported=false
  p.work=p.prone=p.tx=p.ty=p.guard=p.stride=p.cover=p.pressed=0
  p.hand=p.handF='rest';p.ha=.24;p.farA=.12
  p.yaw=p.stationDir=dir;p.rec=clamp(o.rec??0);p.q=p.foreshorten=1
  p.e=g.angle??-(o.aim??0);p.angle=p.e
  p.gc=cos(p.e);p.gs=sin(p.e)
  const d=m.p?-(g.kind==='hmg'?1.7:2.4)*p.rec/RK:0
  const x=o.mount?.[0]??0,y=o.mount?.[1]??0
  p.ox=x+(m.p?m.p[0]+d*p.gc:0)
  p.oy=y+(m.p?-m.p[1]+d*p.gs:1.4*p.rec/RK)
  const J=p.joints
  link(J.O,p.ox,p.oy)
  if(m.p)link(J.muzzle,p.gx(m.l,-m.o),p.gy(m.l,-m.o))
  else link(J.muzzle,p.ox+m.tip[0],p.oy-m.tip[1])
  if(g.twin){if(!(n&1))J.muzzle[0]-=9;J.muzzle[1]+=n&1?10:-10}
  if(g.port){
    const [u,v]=g.port
    link(J.port,m.p?p.gx(u,v):p.ox+u,m.p?p.gy(u,v):p.oy+v)
  }else link(J.port,J.muzzle[0],J.muzzle[1])
  for(let i=0;i<sockets.length;i++)link(J[sockets[i]],0,0)
  // 周期边界归零，下一遍重新抽取停顿和探头幅度。摇轮和枪身永远不走这条曲线。
  const t0=p.progress,w=sin(PI*t0)**2
  p.variation=sin(id*73.379+n*19.723+1.28)*w
  p.t=t0+.014*p.variation+.006*w*sin(4*PI*t0+id*11+n*5)
  p.phase=2*PI*((o.time??t0)*.56+id*.618034)+p.variation*.4
  p.breath=sin(p.phase)
  p.variationB=w*cos(id*137.32+n*13.88)
  p.hx=-6;p.hy=-22;p.lean=.075;p.hr=.14;p.dxHead=p.dyHead=0
  p.shiftX=p.shiftY=0
  p.nearX=-8;p.farX=12;p.nearY=0;p.farY=-3.4;p.footA=p.footFA=0
  p.touchH=p.touchF=p.item=p.thumb=p.pour=null
  p.duck=p.release=p.seated=0;p.shoulder=false
  p.tools??=[];p.ntools=0
  p.partsAt=0;p.pressure=0;p.hideFar=false
  p.hot=clamp(Number(o.hot??o.heat??0))
  return p
}
// 接触描述指向实际网格的局部点，供反算校验。无活动件时用炮轴或底座坐标。
export function tool(p,name,x,y,a=0,k=1,u=0,v=0,slot=name){
  const i=p.ntools++,b=p.tools[i]??={}
  b.name=name;b.slot=slot;b.x=x;b.y=y;b.a=a;b.k=k;b.u=u;b.v=v
  b.alpha=1;b.cut=null;b.mesh=null;b.previous=null
  return b
}
export function point(p,far,x,y,type,a,contact=null){
  if(far){link(p.joints.F,x,y);p.handF=type;p.farA=a;p.touchF=contact}
  else {link(p.joints.H,x,y);p.hand=type;p.ha=a;p.touchH=contact}
}
export function grip(p,far,b,u,v,type='mag',a=0,w=1){
  if(w<=0)return
  const c=cos(b.a)*b.k,s=sin(b.a)*b.k,H=far?p.joints.F:p.joints.H
  const x=b.x+c*(u-b.u)-s*(v-b.v),y=b.y+s*(u-b.u)+c*(v-b.v)
  point(p,far,mix(H[0],x,w),mix(H[1],y,w),w>.32?type:far?p.handF:p.hand,
    mix(far?p.farA:p.ha,a,w),w===1?{b,u,v}:null)
}
export function mountGrip(p,far,q,type,a=p.e){
  point(p,far,p.gx(...q),p.gy(...q),type,a,{gun:q})
}
export function hands(p,x,y){
  point(p,false,x,y,'rest',.31)
  point(p,true,x+8,y-5,'rest',.06)
}
export function coverEars(p,w){
  p.duck=w
  if(w<=0)return
  p.hx-=6*w;p.hy+=8*w;p.lean+=.56*w;p.hr+=.54*w
  p.dyHead+=6*w;p.dxHead-=7*w
}
export function turn(p,t,reverse=false){
  const T=p.turning=turnState(clamp(t),'',p.turnCache??={})
  p.yaw=p.stationDir*T.sign*(reverse?-1:1)
  p.hx=mix(p.hx,T.hip*T.sign,T.body);p.hy+=T.hop
  p.lean=mix(p.lean,0,T.body);p.hr=mix(p.hr,0,T.head)
  return T.body
}
// 走到炮口时两脚轮流抬，脚掌落地后只让髋继续前移。
export function advance(p,d,u){
  const a=step(0,.5,u),b=step(.5,1,u)
  p.farX+=d*a;p.nearX+=d*b
  p.farY-=8*sin(PI*a);p.nearY-=8*sin(PI*b)
  p.footFA=.24*sin(PI*a);p.footA=.28*sin(PI*b)
  p.hx+=d*(a+b)*.5
}
function leg(p,far){
  if(p.turning)return p.leg(far,false,false)
  const J=p.joints,x=far?p.farX:p.nearX,y=far?p.farY:p.nearY,a=far?p.footFA:p.footA
  const A=far?J.hipF:J.hip,C=far?J.knF:J.kn,D=far?J.ankleF:J.ankle
  link(far?J.footF:J.foot,x,y)
  p.flat(far?'footF':'foot',x,y,a)
  link(D,x-.5*cos(a)+5.4*sin(a),y-.5*sin(a)-5.4*cos(a))
  ik(C,A,D,true)
  if(p.seated){
    const w=p.seated
    // limb 的圆弧蒙皮假设两骨等长。向前送膝时仍在两端的垂直平分线上。
    C[0]=mix(C[0],(A[0]+D[0])*.5+.38*(D[1]-A[1]),w)
    C[1]=mix(C[1],(A[1]+D[1])*.5-.38*(D[0]-A[0]),w)
  }
  limb(p,far?'legF':'leg',A,C,D,true,far)
}
function blend(p,q,u){
  const f=q.yaw*p.yaw
  p.hx=mix(p.hx,q.hx*f,u);p.hy=mix(p.hy,q.hy,u)
  p.lean=mix(p.lean,q.lean*f,u);p.hr=mix(p.hr,q.hr*f,u)
  for(const far of farFirst){
    const hand=far?'F':'H',h=p.joints[hand],to=q.joints[hand],foot=q.joints[far?'footF':'foot']
    const x=far?'farX':'nearX',y=far?'farY':'nearY',a=far?'farA':'ha'
    const lift=abs(p[x]-foot[0]*p.yaw)>1?6:0
    p[x]=mix(p[x],foot[0]*p.yaw,u);p[y]=mix(p[y],foot[1],u)-lift*sin(PI*u)
    p[a]=mix(p[a],q[a],u)
    link(h,mix(h[0],to[0]*p.yaw,u),mix(h[1],to[1],u))
  }
  p.seated=mix(p.seated,q.seated??0,u)
  p.footA=mix(p.footA,q.footA??0,u);p.footFA=mix(p.footFA,q.footFA??0,u)
  if(u>.5){
    p.hand=q.hand;p.handF=q.handF
    p.thumb=q.thumb;p.pressure=q.pressure??0
  }
  p.touchH=p.touchF=null
  // 已经握住的同一个道具不断开。换物件时先松旧物，再接新物，不叠两套武器。
  if(q.ntools!=null&&q.gun===p.gun&&q.yaw===p.yaw&&p.ntools===q.ntools&&
    q.tools.slice(0,q.ntools).every((v,i)=>v.slot===p.tools[i].slot&&!v.previous)){
    for(let i=0;i<p.ntools;i++){
      const b=p.tools[i],v=q.tools[i]
      b.x=mix(b.x,v.x,u);b.y=mix(b.y,v.y,u);b.k=mix(b.k,v.k,u)
      b.a+=atan2(sin(v.a-b.a),cos(v.a-b.a))*u
      b.alpha=mix(b.alpha,v.alpha,u)
      if(u>.5)b.cut=v.cut
    }
  }else if(u>.5){
    p.ntools=0
    for(const m of q.meshes){
      if(!m.weapon&&m.name!==q.config?.item&&m.name!==q.config?.round)continue
      const b=tool(p,m.name,0,0,0,1,0,0,'C_previous_'+p.ntools)
      b.previous=m;b.alpha=step(.5,.96,u)*m.alpha
    }
  }else for(let i=0;i<p.ntools;i++)p.tools[i].alpha*=step(.5,.04,u)
}
function solve(p,o){
  const J=p.joints,R=p.axis,sp=p.sp,B=p.r.bind,T=p.turning
  const q=o.from??o.to,u=q?step(0,1,o.from?1-(o.enter??0):o.leave??0):0
  if(u)blend(p,q,u)
  const hx=p.hx,hy=p.hy,lean=p.lean,seg=(p.r.profiles[p.who]||p.r.profiles.x).seg
  link(sp[0],hx,hy)
  for(let i=0;i<5;i++){
    const a=R[i]=axis[i]+lean
    link(sp[i+1],sp[i][0]+seg[i]*sin(a),sp[i][1]-seg[i]*cos(a))
  }
  link(J.SN,sp[3][0]+7.828*cos(R[2]),sp[3][1]+7.828*sin(R[2])-4)
  link(J.SF,sp[4][0]+12*cos(R[3]),sp[4][1]+12*sin(R[3])+4)
  link(J.hip,sp[1][0]+4.62*cos(R[0]),sp[1][1]+4.62*sin(R[0])+2)
  link(J.hipF,sp[1][0]+2.1*cos(R[0]),sp[1][1]+2.1*sin(R[0])+2)
  const h=link(J.hd,sp[5][0]+4.35+p.dxHead,sp[5][1]-6.1+p.dyHead)
  if(T){
    J.SN[0]=mix(J.SN[0],hx-13,T.body);J.SF[0]=mix(J.SF[0],hx+13,T.body)
    J.hip[0]=mix(J.hip[0],hx-8,T.base);J.hipF[0]=mix(J.hipF[0],hx+8,T.base)
    h[0]=mix(h[0],T.sign*(T.hip+T.gaze*7),T.head);h[1]-=3*T.body
  }
  if(p.duck){
    const w=p.duck*(1-u),c=cos(p.hr),s=sin(p.hr)
    for(const far of nearFirst){
      const x=far?5.832:-5.832,y=far?-15.768:-9.288,H=far?J.F:J.H
      point(p,far,mix(H[0],h[0]+x*c-y*s,w),mix(H[1],h[1]+x*s+y*c,w),
        w>.45?'slap':far?p.handF:p.hand,mix(far?p.farA:p.ha,-1.28,w),w===1?{ear:far?'earF':'ear',x,y}:null)
    }
    p.hideFar=w>.5
  }
  // 够远处时从肩胛带起上胸。根部和躯干一起走，避免袖子漂离肩头。
  const dx=J.H[0]-5.2*cos(p.ha)-J.SN[0],dy=J.H[1]-5.2*sin(p.ha)-J.SN[1]
  const d=Math.sqrt(dx*dx+dy*dy),v=max(0,d-30)/max(d,1)
  p.tx=max(-8,min(13,dx*v));p.ty=max(-9,min(10,dy*v))
  if(p.shoulder){
    const w=1-u
    p.tx=mix(p.tx,J.butt[0]-J.SN[0],w)
    p.ty=mix(p.ty,J.butt[1]-J.SN[1],w)
  }
  J.SN[0]+=p.tx;J.SN[1]+=p.ty;J.SF[0]+=.76*p.tx;J.SF[1]+=.76*p.ty
  for(let i=2;i<5;i++){
    const w=i===2?.37:i===3?1:.79
    sp[i][0]+=w*p.tx;sp[i][1]+=w*p.ty
  }
  if(u){
    link(h,mix(h[0],q.joints.hd[0]*p.yaw,u),mix(h[1],q.joints.hd[1],u))
    // 根节点已经混合过一次，只过渡肩胯相对于腰的位置。
    for(const k of pins)link(J[k],mix(J[k][0],hx+(q.joints[k][0]-q.hx*q.yaw)*p.yaw,u),mix(J[k][1],hy+q.joints[k][1]-q.hy,u))
  }
  if(p.shoulder)p.ty=max(-11,min(9,p.ty))
  link(J.pocket,...J.SN)
  p.c=cos(lean-.12);p.s=sin(lean-.12)
  p.nx=h[0]-(hx+p.c*(B.hd[0]+8)-p.s*(B.hd[1]+21))
  p.ny=h[1]-(hy+p.s*(B.hd[0]+8)+p.c*(B.hd[1]+21))
}
// 在同一对掌指之间连续提交所有活动件，外部炮图可插在 partsAt。
function farPalm(p,prefix){
  const F=p.joints.F
  p.flat(prefix+p.handF,F[0],F[1],p.farA,.97,0,0,'C_far_'+prefix+p.handF,.82)
}
export function finish(p,o){
  const J=p.joints,T=p.turning,view=T?.trunk,who=p.who,f=p.phase
  p.side=who==='x'?'':p.r.sides[who][p.yaw<0?1:0]
  p.pool=p.pools[p.side||'x']??=Object.create(null)
  p.hr+=.031*p.variationB+.014*p.breath
  solve(p,o)
  p.spineTail(f,false,false,T?.dip||0)
  if(p.shiftY){
    const m=p.meshes[0],d=m.data
    for(let i=0;i<=m.nx;i++){
      const y=p.shiftY*clamp((-19-m.x-i*m.dx)/76)
      d[7*i+1]+=y;d[7*(i+m.nx+1)+1]+=y
    }
  }
  if(!view){leg(p,true);p.arm(true)}
  if(who==='y')view?p.turnBody(view+'back'):p.body('back')
  if(view)p.turnBody(view+'body')
  else p.body('body')
  if(view)leg(p,true)
  leg(p,false)
  if(view){
    p.turnBody(view+'strap')
    if(who==='y')p.turnBody(view+'coat')
    p.arm(true)
  }else{
    if(who!=='y')p.body('strap')
    if(!p.hero)p.body('waist')
  }
  if(!p.hero)p.flat('pouch',p.hx+8-(T?8*T.base:0),p.hy-12,.14,1.1)
  if(who==='y'&&!view)p.flat('shoulder',J.SN[0]-1.4,J.SN[1],p.lean)
  p.arm(false)
  const panels=p.meshes[--p.count].sections
  if(p.hideFar)p.meshes[p.count++]=panels[0]
  if(p.hideFar){farPalm(p,'p_');farPalm(p,'f_')}
  p.head(f,false,false)
  if(!p.hideFar)p.meshes[p.count++]=panels[0]
  if(!p.hideFar)farPalm(p,'p_')
  p.paw('p_')
  p.partsAt=p.count
  for(let i=0;i<p.ntools;i++){
    const b=p.tools[i]
    if(b.previous){
      // 只读上一姿势的网格，留在与枪身相邻的提交段。flip 已经作用过一次。
      const m=b.mesh=Object.create(b.previous)
      m.weapon=true;m.alpha=b.alpha;m.reverse=b.previous.reverse!==((o.from??o.to).yaw!==p.yaw)
      p.meshes[p.count++]=m
      continue
    }
    const m=b.mesh=p.flat(b.name,b.x,b.y,b.a,b.k,b.u,b.v,b.slot)
    m.weapon=true;m.alpha=b.alpha
    if(b.cut)m.cut(...b.cut)
  }
  if(!p.hideFar)farPalm(p,'f_')
  const da=atan2(J.wrist[1]-J.el[1],J.wrist[0]-J.el[0])-p.ha
  p.flat('cuff',...J.wrist,p.ha+.52*atan2(sin(da),cos(da)),1,-5.2,0)
  p.meshes[p.count++]=panels[1]
  p.paw('f_')
  if(p.thumb){
    const r=3.4-p.pressure*1.6
    p.flat('cThumb',J.H[0]+r*sin(p.ha),J.H[1]-r*cos(p.ha),p.ha+.44*p.pressure)
  }
  if(who==='y'&&!view)p.body('coat')
  p.meshes.length=p.count
  if(p.yaw<0){
    // 旧网格已经在屏幕侧，不让 flip 再镜像一次或改写调用方的数据。
    for(let i=0;i<p.ntools;i++)if(p.tools[i].previous){
      const m=p.tools[i].mesh
      m.data=m.data.slice()
      for(let j=0;j<m.data.length;j+=7)m.data[j]*=-1
      if(m.clip){m.clip=m.clip.slice();m.clip[0]*=-1;m.clip[2]*=-1}
    }
    p.flip()
  }
  // 取弹时转过去的是人。炮口始终跟随炮身。
  if(p.stationDir!==p.yaw)J.muzzle[0]*=-1
  world(p,o)
  if(p.stationDir!==p.yaw){
    p.muzzle.dx*=-1;p.muzzle.angle=atan2(p.muzzle.dy,p.muzzle.dx)
  }
  p.muzzle.active=!p.loader
  // 底座在操作员背面。把 gear 的 g 图插到 partsAt 后，机件和枪身连续提交。
  return p
}
