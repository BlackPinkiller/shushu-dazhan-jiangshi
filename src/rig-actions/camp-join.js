import {createRig} from '../rig.js'
import {step,clamp,mix,atan2,sin,cos,PI} from './math.js'
import {limb,ik} from './bones.js'

// 只在动作交接时使用。两个端点是不再被下一次 frame 覆写的完整姿势。
// 先搬骨点再解四肢。直接把伸直的手臂与屈起的手臂逐顶点混合会在肘部折面。
function joint(q,a,b,u){q[0]=mix(a[0],b[0],u);q[1]=mix(a[1],b[1],u)}
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
const angle=(a,b,t)=>a+delta(a,b)*t
const limbNames={otherLeg:'legF',looseupper:'upper',loosefore:'fore',looseF:'armF'},fixed={trunk:null}
const limbSlot=s=>limbNames[s]||s
function copy(m,pool){
  // 换动作只在起点冻结一次。之后每帧在各自的工作区内改写，不能覆写起点。
  let q=pool?.get(m)
  if(!q){
    q=new m.constructor(m.name,{x:m.x,y:m.y,w:m.dx*m.nx,h:m.dy*m.ny},1,m.nx,m.ny)
    pool?.set(m,q)
  }
  q.slot=m.slot;q.alpha=m.alpha;q.reverse=m.reverse;q.weapon=m.weapon;q.receiver=m.receiver
  if(m.clip){q.plane.set(m.clip);q.clip=q.plane}else q.clip=null
  q.data.set(m.data)
  return q
}
// 两套播放器都会在下一帧原地改写网格。仅在换动作这一帧，留下屏幕上实际看到的那一姿。
export function freezeCamp(p){
  const meshes=p.meshes.map(m=>copy(m)),find=m=>m&&meshes[p.meshes.indexOf(m)]
  const joints={}
  for(const k in p.joints)joints[k]=p.joints[k].slice()
  return {r:p.r,who:p.who,hero:p.hero,side:p.side,yaw:p.yaw,camp:p.camp,softArm:p.softArm,config:p.config,
    hat:p.hat,wear:p.wear,hx:p.hx,hy:p.hy,lean:p.lean,hr:p.hr,ha:p.ha,farA:p.farA,hand:p.hand,handF:p.handF,partsAt:p.partsAt,
    meshes,joints,sp:p.sp.map(v=>v.slice()),tail:p.tail.map(v=>v.slice()),receiver:find(p.receiver),barrel:find(p.barrel),
    held:p.held?.map(find),contacts:p.contacts?.map(c=>({...c}))}
}
function shift(m,x,y){
  m.clean=false // 转身工作区下一次仍要从局部坐标算，不能复用已平移的躯干。
  for(let i=0;i<m.data.length;i+=7){m.data[i]+=x;m.data[i+1]+=y}
  if(m.clip){m.clip[0]+=x;m.clip[1]+=y}
}
// 在各自转角的局部空间内插值，再一起转回去。大角度起身时保留横截面的厚度。
function rotateMix(m,a,b,u,yaw){
  const d=m.data,A=a.data,B=b.data
  const a0=atan2(A[5],A[4]),a1=atan2(B[5],B[4]),da=delta(a0,a1)
  const ca=cos(da*u),sa=sin(da*u),cb=cos(da*(u-1)),sb=sin(da*(u-1))
  const ax=(A[0]+A[A.length-7])/2,ay=(A[1]+A[A.length-6])/2
  const bx=(B[0]+B[B.length-7])/2,by=(B[1]+B[B.length-6])/2
  for(let i=0;i<d.length;i+=7){
    const X=(A[i]-ax)*yaw,Y=A[i+1]-ay,U=(B[i]-bx)*yaw,V=B[i+1]-by
    d[i]=mix(ax,bx,u)+yaw*mix(X*ca-Y*sa,U*cb-V*sb,u)
    d[i+1]=mix(ay,by,u)+mix(X*sa+Y*ca,U*sb+V*cb,u)
    const a=angle(atan2(A[i+5],A[i+4]),atan2(B[i+5],B[i+4]),u)
    d[i+4]=cos(a);d[i+5]=sin(a);d[i+6]=mix(A[i+6],B[i+6],u)
  }
}
function anchor(m,p){
  if(m.weapon)return p.camp?'H':'O'
  if(/^(camp|far|C_far_|dFar)/.test(m.slot)||!p.camp&&m.slot.endsWith('_stock'))return 'F'
  if(/^[pf]_|cuff/.test(m.slot))return 'H'
  if(/hat|ear|Ear|eye|lid|head|cheek/.test(m.slot))return 'hd'
  if(p.contacts)for(const c of p.contacts)if(c.slot===m.slot)return c.h||'hip'
  return 'hip'
}
// 侧身和正面的帽子、背带、大褂图层不同名，换的只是画法，人还戴着、穿着。
const cloth=/^(?:q_|front_)?(?:strap|waist|pouch|coat|back|shoulder|E_(?:apron|bib|pinny|labcoat|sling))$/
function keeps(m,a,b){
  if(/hat/.test(m.slot))return !!b.hat
  return cloth.test(m.slot)&&(a.wear??'strap')===(b.wear??'strap')
}
function palm(m){return /^(?:[pf]_|farPalm|farFingers|campPalm|campDigits|C_far_|dFar)/.test(m.slot)}
function align(m,x,y,r,s,angle,dir){
  const d=m.data,c=cos(angle),v=sin(angle)
  for(let i=0;i<d.length;i+=7){
    const X=(d[i]-x)*dir,Y=d[i+1]-y,n=d[i+4],t=d[i+5]
    d[i]=r+dir*(c*X-v*Y);d[i+1]=s+v*X+c*Y
    d[i+4]=c*n-v*t;d[i+5]=v*n+c*t
  }
}
// 只有吃饭的脸多了几行腮部顶点。连接时取四角，沿用同一张脸。
const corners=[0,6,28,34]
function normal(m,w){
  if(m.slot!=='E_cheek')return m
  let q=w.cheeks.get(m)
  if(!q){
    q=copy(m);q.slot='head';q.nx=q.ny=1;q.dx*=m.nx;q.dy*=m.ny
    q.data=new Float32Array(28);w.cheeks.set(m,q)
  }
  q.alpha=m.alpha;q.reverse=m.reverse
  for(let i=0;i<4;i++)for(let j=0;j<7;j++)q.data[i*7+j]=m.data[corners[i]*7+j]
  return q
}
// 点点在两次换脚之间略停，步点、正面皮毛和朝向切换仍由主体负责。
export function turnProgress(who,t){return who==='dd'?t+.042*sin(4*PI*t):t}
// 装填手换到炮身另一侧时，转身的落脚处在两姿中间，不在新岗位的原点。
function shiftPose(p,x,y){
  for(const m of p.meshes)shift(m,x,y)
  for(const v of p.sp){v[0]+=x;v[1]+=y}
  for(const v of p.tail){v[0]+=x;v[1]+=y}
  for(const k in p.joints){const v=p.joints[k];v[0]+=x;v[1]+=y}
  p.hx+=x*p.yaw;p.hy+=y
  return p
}
// 帽子和衣服跟着人转，两头不一样的在转到正面时换。下一个动作不戴的，墙上那顶已经摆出来了。
function turning(a,b,t,w){
  const o=w.options??={gun:'gew98',act:'turn',empty:true},first=t<.5
  o.who=a.who;o.dir=a.yaw;o.t=t
  o.hat=b.hat&&(first&&a.hat||b.hat);o.wear=(first?a:b).wear
  return (w.turn??=createRig(a.r)).frame(o)
}
export function joinCamp(a,b,t,w={}){
  if(t<=0)return a
  if(t>=1)return b
  if(a.yaw!==b.yaw){
    if(a.partsAt||b.partsAt){
      const turn=turning(a,b,turnProgress(a.who,t),w),l=a.joints.hip,r=b.joints.hip
      shiftPose(turn,mix(l[0],r[0],.5)-turn.joints.hip[0],mix(l[1],r[1],.5)-turn.joints.hip[1])
      return t<.5?joinCamp(a,turn,t*2,w):joinCamp(turn,b,t*2-1,w)
    }
    // 变向留给原转身，两端各留一小段收手、接手。
    const v=turnProgress(a.who,clamp((t-.29)/.42))
    const turn=turning(a,b,v,w)
    return t<.36?joinCamp(a,turn,t/.36,w):t>.64?joinCamp(turn,b,(t-.64)/.36,w):turn
  }
  const u=step(0,1,t),base=t<.5?a:b,other=t<.5?b:a,dir=base.yaw
  // 收物、移手、拿物分开。仍可见的两手道具保持原来的握距。
  const hand=a.partsAt||b.partsAt?u:step(.13,.87,t)
  const p=w.pose??=createRig(base.r),J=p.joints
  p.count=p.meshes.length=0;p.bones.length=p.baseBones
  p.receiver=p.barrel=p.emplacement=p.console=p.contacts=p.held=null;p.camp=false
  p.muzzle=w.tip??={};p.hand=p.handF=undefined
  w.cheeks??=new WeakMap();w.copies??=new WeakMap()
  p.pool=p.pools[base.side]??=Object.create(null)
  p.who=base.who;p.side=base.side;p.hero=base.hero;p.bare=true;p.yaw=dir;p.softArm=base.softArm
  p.config=base.config;p.act='join';p.progress=t;p.hat=base.hat;p.wear=base.wear
  p.partsAt=base.partsAt
  p.lean=angle(a.lean,b.lean,u);p.hr=angle(a.hr,b.hr,u)
  p.c=cos(p.lean-.12);p.s=sin(p.lean-.12)
  p.hx=mix(a.hx,b.hx,u);p.hy=mix(a.hy,b.hy,u)
  p.ha=angle(a.ha,b.ha,hand);p.farA=angle(a.farA,b.farA,hand)
  for(const k in J){
    joint(J[k],a.joints[k],b.joints[k],k==='H'||k==='F'||k==='O'?hand:u);J[k][0]*=dir
  }
  for(let i=0;i<6;i++)joint(p.sp[i],a.sp[i],b.sp[i],u)
  for(let i=0;i<8;i++)joint(p.tail[i],a.tail[i],b.tail[i],u)
  p.bones[0]=p.sp;p.bones[1]=p.tail
  const generated=w.limbs??=new Map()
  for(let i=0;i<2;i++){
    const far=i===0
    const k=far?'F':'',A=J['hip'+k],D=J['ankle'+k],C=J['kn'+k]
    // 脚位不同才抬脚。后脚先迈，另一只随后着地。
    const name='foot'+k,f=J[name],L=a.joints[name],R=b.joints[name]
    if(Math.abs(L[0]-R[0])>.01){
      const w=far?step(0,.78,t):step(.22,1,t)
      const x=dir*mix(L[0],R[0],w),y=mix(L[1],R[1],w)-7*sin(PI*w)
      D[0]+=x-f[0];D[1]+=y-f[1];f[0]=x;f[1]=y
    }
    ik(C,A,D,true)
    // 两端胯点已随皮移动，过渡中无需再次牵引根部。
    p.turning=fixed
    limb(p,'leg'+k,A,C,D,true,far)
    p.turning=null
    generated.set('leg'+k,p.meshes[p.count-1])
    p.arm(far)
    const m=p.meshes[p.count-1]
    if(far)generated.set('armF',m)
    else {generated.set('upper',m.sections[0]);generated.set('fore',m.sections[1])}
  }
  p.count=0;p.meshes.length=0
  for(const k in J)J[k][0]*=dir
  const matches=w.matches??=new Map()
  matches.clear()
  for(const raw of other.meshes){const m=normal(raw,w);matches.set(m.slot,m)}
  const fade=1-step(0,.13,Math.min(t,1-t))
  for(const raw of base.meshes){
    const src=normal(raw,w)
    const skin=generated.get(limbSlot(src.slot))
    if(skin){
      if(dir<0){skin.clean=false;for(let i=0;i<skin.data.length;i+=7)skin.data[i]*=-1}
      p.meshes[p.count++]=skin
      continue
    }
    const m=copy(src,w.copies),target=matches.get(src.slot),k=anchor(src,base)
    if(palm(src)){
      const key=k==='F'?'farA':'ha'
      const A=base.joints[k],B=J[k]
      align(m,A[0],A[1],B[0],B[1],delta(base[key],p[key]),dir)
    }else if(base.held?.includes(src)||m.weapon){
      m.alpha*=fade
    }else if(target&&target.name===src.name&&target.data.length===src.data.length&&src.reverse===target.reverse){
      rotateMix(m,base===a?src:target,base===a?target:src,u,dir)
    }else if(m.slot==='tail'){
      const s=1-.985*sin(PI*t)**2
      for(let i=0;i<m.data.length;i+=7){
        m.data[i]=p.hx*dir+s*(m.data[i]-base.hx*dir)
        m.data[i+1]+=p.hy-base.hy
      }
    }else{
      shift(m,J[k][0]-base.joints[k][0],J[k][1]-base.joints[k][1])
      // 转到正面时被叫停，前胸和侧身是不同图层，躯干不能随手里物件一同消失。
      if(!/^(?:p_|f_|far|camp|foot)|body|eye|lid|tail|head|ear|Ear/.test(m.slot)&&!keeps(m,base,other))m.alpha*=fade
    }
    if(src.slot==='foot'||src.slot==='footF'){
      // 脚掌转动绕的是脚底，不是裁图中心。反求贴图原点也能接住半途换向的那一步。
      const d=m.data,u=-m.x/m.dx,v=-m.y/m.dy,f=J[src.slot]
      shift(m,f[0]-d[0]-u*(d[7]-d[0])-v*(d[14]-d[0]),f[1]-d[1]-u*(d[8]-d[1])-v*(d[15]-d[1]))
    }
    if(src===base.receiver)p.receiver=m
    if(src===base.barrel)p.barrel=m
    p.meshes[p.count++]=m
  }
  if(fade>0&&base.camp){
    p.camp=true;p.hand=base.hand;p.handF=base.handF;p.contacts=base.contacts
    const held=p.held=w.held??=[];held.length=0
    for(const m of p.meshes)for(const part of base.held)if(part.slot===m.slot){held.push(m);break}
  }
  // 旧装填姿势可能把活动件放在近手层。交接时把所有枪件提到机匣所在的层。
  const gun=w.gun??=[]
  gun.length=0
  let at=-1,n=0
  for(const m of p.meshes){
    if(m.weapon){if(at<0)at=n;gun.push(m)}
    else p.meshes[n++]=m
  }
  if(at>=0){
    p.meshes.copyWithin(at+gun.length,at,n)
    for(let i=0;i<gun.length;i++)p.meshes[at+i]=gun[i]
  }
  p.muzzle.active=false
  return p
}
