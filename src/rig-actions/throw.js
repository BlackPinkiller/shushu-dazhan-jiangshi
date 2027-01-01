import {kneel} from '../arms/throw.js'
import {reserves} from './reserves.js'
// 三类动作共享的采样器。工作区只缓存网格和临时零件，绝不记录上一次动作或时钟。
import {createRig,seconds} from '../rig.js'
import {world} from './stance.js'
import {RK} from '../base.js'
import {cos,sin,PI,atan2,step,mix,clamp,link,key} from './math.js'
import {ik,limb,strideHead,moveCrown} from './bones.js'

const turn = (a,b,u)=>a+atan2(sin(b-a),cos(b-a))*u
const tau=2*PI
const spine=[-7,6,17,22,21],bindAngles=spine.map((a,i)=>a*PI/180+.0125*i)
const plain=[16.5,15.5,15.5,12.5,10]
const gaitAct=a=>a==='walk'||a==='run'||a==='raise'||a==='lower'
const handAct=g=>g.release!=null

// 从枪位读取时才按 cyc 分段。显式 act、t 供逐帧查看和重放。
export function slot(o,g,out={}){
  let act=o.act,t=o.t??o.progress
  const c=clamp(o.cyc??1)
  if(!act){
    if(o.jam>0)act='jam'
    else if(o.pin>0||o.duck)act='duck'
    else if(o.interrupt)act='interrupt'
    else if(o.rl>0){act='reload';t??=clamp(1-o.rl/g.rl)}
    else if(o.rest)act='idle'
    else if(g.group==='flame'){
      // 游戏把负的 ft 当作补给倒计时。收火的两滴落在停喷之后。
      const off=clamp(1+(o.ft??0)/g.rl)
      if(o.ft<0&&off<.14){act='fire';t??=.786+.214*off/.14}
      else if(o.ft<0){act='reload';t??=(off-.14)/.86}
      else if(o.on){act='fire';t??=o.ft!=null?.7*clamp(o.ft/g.spray):o.cyc!=null?.7*c:.37}
      else act='hold'
    }else if(handAct(g)){
      // 冷却重置发生在出手点。上一发跟随和下次取弹接在零点之后。
      const r=out.shotAt??g.release
      if(c<.44){act='fire';t??=mix(r,1,c/.44)}
      else if(!o.on||c<.7)act='hold'
      else {act='fire';t??=r*Math.min(.999999,(c-.7)/.3)}
    }else if(c<.07||o.rec>0&&c===1){act='fire';t??=c===1?.1:c/.07}
    else if(g.capacity===1&&c<(g.group==='tube'?.84:.64)){
      act='reload';t??=(c-.07)/(g.group==='tube'?.77:.57)
    }else act='hold'
  }
  out.act=act
  const cycleTime=act==='idle'||act==='hold'||gaitAct(act)
  const phase=cycleTime&&o.time!=null?o.time/(seconds[act]||1)%1:undefined
  out.t=clamp(t??(gaitAct(act)?o.phase:undefined)??phase??o.cyc??0)
  return out
}

// 以抓点为锚，插入、转动及遮挡都使用同一变换。近手与远手各有自己的掌指层。
class Stage {
  constructor(r,driver){
    this.p=createRig(r)
    this.driver=driver
    this.items=[];this.read={};this.base={};this.event={}
    this.N={};this.F={}
    this.p.touches=[this.N,this.F]
    this.p.stage=this
    this.p.release=null
    this.p.hose=null
    this.p.drop=null
    this.p.motion=driver
    this.p.spray=0
    this.p.transition=null
  }
  part(name,x,y,u=0,v=0,a=this.p.e,k=this.p.q,h=k,id=name){
    const b=this.items[this.n++]??=Object.create(null)
    b.name=name;b.x=x;b.y=y;b.u=u;b.v=v;b.a=a;b.k=k;b.h=h;b.id=id
    b.clip=null;b.alpha=1;b.mesh=null;b.back=false;b.effect=false;b.surface=false
    return b
  }
  local(name,x=0,y=0,u=x,v=y,a=0){
    const p=this.p
    return this.part(name,p.gx(x,y),p.gy(x,y),u,v,p.e+a,p.q*p.foreshorten,p.q)
  }
  // 接触点也供离线检查从实际提交的三角形反算。
  touch(far,b,u=b.u,v=b.v){
    const t=far?this.F:this.N
    t.b=b;t.u=u;t.v=v
  }
  hand(far,x,y,type,a,b=null){
    const p=this.p
    if(far){link(p.joints.F,x,y);p.farA=a;p.handF=type}
    else p.target(x,y,type,a)
    if(b)this.touch(far,b)
    else (far?this.F:this.N).b=null
  }
  reach(far,u,x,y,type,a,b=null){
    if(u<=0)return
    const p=this.p,h=far?p.joints.F:p.joints.H
    this.hand(far,mix(h[0],x,u),mix(h[1],y,u),u<.38?(far?p.handF:p.hand):type,
      turn(far?p.farA:p.ha,a,u),u===1?b:null)
  }
  grip(far,w=1){
    const p=this.p,g=p.config,v=far?g.support:g.grip
    this.reach(far,w,p.gx(v[0],v[1]),p.gy(v[0],v[1]),far?'stock':'trigger',p.e)
    if(w===1)this.touch(far,this.main,v[0],v[1])
  }
  // 肩和胯取自与原骨架相同的五节脊柱。行走及转向直接保留主干的解。
  body(dx,dy,lean,hr,bend=0){
    const p=this.p,J=p.joints,t=this.t
    if(!this.moving&&!p.turning){
      const idle=this.act==='idle',breath=idle?sin(this.beat):0
      const flinch=this.flinch
      p.hx=-8+dx-3*flinch;p.hy=-21+dy+.72*breath+7*flinch
      p.lean=lean+.012*breath+.23*flinch+.009*this.v
      p.breath=breath
      const seg=p.r.profiles?.[p.who]?.seg||plain,sp=p.sp,A=p.axis
      link(sp[0],p.hx,p.hy)
      for(let i=0;i<5;i++){
        const a=A[i]=bindAngles[i]+p.lean
        link(sp[i+1],sp[i][0]+sin(a)*seg[i],sp[i][1]-cos(a)*seg[i])
      }
      link(J.hip,sp[1][0]+4.62*cos(A[0]),sp[1][1]+4.62*sin(A[0])+2)
      link(J.hipF,sp[1][0]+2.1*cos(A[0]),sp[1][1]+2.1*sin(A[0])+2)
      link(J.SN,sp[3][0]+7.828*cos(A[2])+bend,sp[3][1]+7.828*sin(A[2])-4)
      link(J.SF,sp[4][0]+12*cos(A[3])-bend*.55,sp[4][1]+12*sin(A[3])+4)
      link(J.hd,sp[5][0]+6-10*flinch,sp[5][1]-1+7*flinch)
      p.hr=hr+.37*flinch+.021*breath+.027*this.v*(.5+.5*sin(8*t))
      p.tx=bend*.55
    }
    p.waistX=p.hx+10;p.waistY=p.hy-15
  }
  mount(x,y,e,shorten=1,show=true){
    const p=this.p,J=p.joints,g=p.config,T=p.turning
    if(T){
      x=mix(x,p.ox,T.raise);y=mix(y,p.oy,T.raise);e=turn(e,p.e,T.raise)
    }
    if(g.group==='flame'&&(!g.fulcrum||T||this.moving)){
      y=Math.min(y,-5-g.q*(g.muzzle[0]*shorten*sin(e)+g.muzzle[1]*cos(e)))
      if(T)y-=14*T.raise
    }
    p.e=e;p.ox=x;p.oy=y;p.gc=p.q*cos(e);p.gs=p.q*sin(e);p.foreshorten=shorten
    link(J.O,x,y)
    this.main=show?this.local(g.layer):null
    this.grip(false);this.grip(true)
    if(!show){this.F.b=this.N.b=null}
    this.points()
    return this.main
  }
  points(){
    const p=this.p,g=p.config,J=p.joints
    at(p,J.near,g.grip);at(p,J.far,g.support);at(p,J.muzzle,g.muzzle)
    at(p,J.sight,g.sight);at(p,J.butt,g.stock||g.grip);at(p,J.port,g.port)
    link(J.pocket,J.SN[0],J.SN[1])
  }
  // 输入进度和拍点间的单调变换。只在跨过释放点时需要反求外部进度。
  warp(t){return t+t*(1-t)*(this.rate+.046*this.v*sin(tau*t))}
  external(t){
    if(!this.variation)return t
    let x=t
    for(let i=0;i<8;i++)x+=t-this.warp(x)
    return x
  }
  frame(o){
    const p=this.p,r=p.r,gun=o.gun??o.g??o.weapon,g=r.guns[gun]
    if(!g||g.group!==this.driver.group)throw Error('动作类别不符 '+gun)
    const source=o.from||o.to
    const from=source===p||source?.joints&&!source.stage?snapshot(source):source
    this.n=0;this.main=this.N.b=this.F.b=null
    this.o=o
    const who=o.who||'x',seed=o.seed??o.id??0
    const serial=(o.loop??o.repeat??0),hash=seed*13.472+serial*71.793
    this.variation=!!(hash||o.pace)
    this.v=sin(hash);this.rate=.11*sin(hash*2.169)+.07*(o.pace??0)
    this.read.shotAt=!o.act&&g.release?this.external(g.release):null
    const {act,t}=slot(o,g,this.read)
    this.act=act;this.moving=gaitAct(act)
    // 停喷以游戏的倒计时为界，避免快慢偏移把第一滴移到停喷以前。
    const stopping=g.group==='flame'&&!o.act&&o.ft<0&&act==='fire'
    this.t=this.variation&&!this.moving&&act!=='turn'&&!stopping?this.warp(t):t
    this.beat=tau*this.t+sin(seed*4.73)*2.6
    this.flinch=act==='duck'?step(0,.15,this.t)*step(1,.63,this.t):act==='interrupt'?step(0,.21,this.t)*step(1,.36,this.t)*.59:0
    this.load=act==='reload'
    this.jam=act==='jam'?step(0,.18,this.t)*step(1,.8,this.t):0
    const a=g.angles,angle=o.angle??-(o.aim??(gun==='rg'?.62:0))
    this.a=act==='aim'?mix(a[0],a[a.length-1],step(0,1,this.t)):Math.max(a[0],Math.min(a[a.length-1],angle))
    const run=this.run=act==='run'||act==='raise'&&o.run||act==='lower'&&o.run||act==='turn'&&o.motion==='run'
    if(this.moving||act==='turn'){
      const b=this.base
      b.who=who;b.dir=o.dir;b.id=seed;b.gun=gun;b.act=act;b.t=t;b.angle=gun==='rg'&&act==='turn'?-.62:this.a;b.phase=o.phase
      b.alert=o.alert;b.mode=o.mode;b.motion=o.motion;b.hat=o.hat;b.run=run
      p.frame(b,true)
      p.hr=p.turning?(.16+.52*this.a)*(1-p.turning.head):.09+.07*sin(tau*p.phase)+.29*p.alert*this.a
      this.moving=!!p.gait
    }else{
      p.count=0;p.events.length=0;p.bones.length=p.baseBones
      p.who=who;p.gun=gun;p.config=g;p.q=g.q;p.yaw=o.dir<0?-1:1
      p.side=who==='x'?'':r.sides[who][p.yaw<0?1:0]
      p.pool=p.pools[p.side||'x']??=Object.create(null)
      p.hero=who==='dd'||who==='ny'
      p.hat=o.hat??(who==='y'?'officer':g.hat)
      p.gait=p.turning=null;p.phase=this.beat/tau;p.alert=0
      p.act=act;p.progress=t;p.bare=p.supported=false
    }
    link(p.joints.pivot,0,0);link(p.joints.socket,0,0);link(p.joints.handle,0,0)
    p.motion=this.driver;p.receiver=p.barrel=p.release=p.hose=p.drop=null
    p.spray=p.tx=p.ty=p.guard=p.partA=p.rec=0
    p.angle=this.a;p.t=this.t;p.work=this.jam*.73;p.softArm=true
    p.duration=o.duration??(this.load?g.rl/Math.max(.01,o.rlk??o.rk??1):act==='fire'&&g.spray?g.spray:seconds[act]??.48)
    this.driver.solve(this,p,o)
    const J=p.joints
    // 越过腰侧去够身后箱口时先送肩，再屈肘。出手半弧保持原肩点。
    if(o.post&&reserves[gun]&&J.H[0]<-20&&(this.load||g.release&&this.t>.79)){
      const reach=step(-20,-49,J.H[0])
      J.SN[0]-=19*reach;J.SN[1]+=13*reach
      p.tx-=9*reach;p.ty+=8*reach
    }
    // originOnly 在主干校正头顶前返回。用同一步相的头顶高度接正面皮。
    if(p.turning?.moving){
      const y=p.hy-.18*p.turning.hop,lift=y-(run?-26:-23)-p.alert*(run?3:4)
      const lean=(run?.28:.1)+.075*p.alert+.023*sin(2*tau*p.phase-.4)
      strideHead(p,r.profiles?.[who]?.seg||plain,spine,lean,.09+.07*sin(tau*p.phase)+.29*p.alert*this.a,lift,y,!g.stock,false)
      const T=p.turning,H=p.joints.hd
      H[0]=mix(H[0],T.sign*(T.hip+7*T.gaze),T.head);H[1]-=3*T.body
      moveCrown(p,p.hr)
    }
    if(from){
      const u=o.from?step(0,1,o.enter??t):step(1,0,o.leave??t)
      if(u<1)this.blend(from,u)
    }
    this.draw()
    if(p.yaw<0)p.flip()
    world(p,o)
    p.muzzle.active=!!this.main&&this.main.alpha>0
    if(g.release&&p.release&&t>=p.release.at){
      if(!from||o.from&&o.enter>=1)p.events.push(p.release)
    }
    return p
  }
  drawPart(b){
    const p=this.p,m=b.mesh=p.flat(b.name,b.x,b.y,b.a,b.k,b.u,b.v,b.id,1,b.h)
    if(b.clip)m.cut(...b.clip)
    m.alpha=b.alpha
    m.weapon=!b.back&&!b.effect
    if(b===this.main){p.receiver=m;m.receiver=true}
    else if(b.surface){p.barrel=m;m.receiver=true}
  }
  draw(){
    const p=this.p,J=p.joints,T=p.turning,V=T?.trunk,B=p.r.bind.hd
    p.c=cos(p.lean-.12);p.s=sin(p.lean-.12)
    p.nx=J.hd[0]-p.hx-p.c*(B[0]+8)+p.s*(B[1]+21)
    p.ny=J.hd[1]-p.hy-p.s*(B[0]+8)-p.c*(B[1]+21)
    const f=tau*p.phase,w=this.moving,run=this.run
    p.spineTail(f,w,run,T?.dip||0)
    for(let i=0;i<this.n;i++)if(this.items[i].back)this.drawPart(this.items[i])
    if(!V){this.leg(true);p.farArm()}
    if(p.who==='y')V?p.turnBody(V+'back'):p.body('back')
    if(V){p.turnBody(V+'body');this.leg(true)}
    else p.body('body')
    this.leg(false)
    if(V){p.turnBody(V+'strap');if(p.who==='y')p.turnBody(V+'coat');p.farArm()}
    else{
      if(p.who!=='y')p.body('strap')
      if(!p.hero)p.body('waist')
    }
    if(!p.hero)p.flat('pouch',p.waistX-2-(T?8*T.base:0),p.waistY+3+(w?1.25*cos(2*f-.64):0),.14+(w?.13*sin(f):0),1.1)
    if(p.who==='y'&&!V){p.body('coat');p.flat('shoulder',J.SN[0]-1.4,J.SN[1],p.lean)}
    p.arm(false)
    const upper=p.meshes[--p.count].sections
    p.head(f,w,run)
    p.meshes[p.count++]=upper[0]
    if(this.driver.hose)this.driver.hose(this,p)
    const h=p.handF
    p.flat('p_'+h,J.F[0],J.F[1],p.farA,.97,0,0,'dFarP'+h,.81)
    p.paw('p_')
    // 整个武器栈连续提交。两只手的掌心都在后面，指节都在前面。
    for(let i=0;i<this.n;i++)if(!this.items[i].back)this.drawPart(this.items[i])
    p.flat('f_'+h,J.F[0],J.F[1],p.farA,.97,0,0,'dFarF'+h,.86)
    const da=atan2(J.wrist[1]-J.el[1],J.wrist[0]-J.el[0])-p.ha
    p.flat('cuff',J.wrist[0],J.wrist[1],p.ha+.52*atan2(sin(da),cos(da)),1,-5.2,0)
    p.meshes[p.count++]=upper[1]
    p.paw('f_')
    p.meshes.length=p.count
    this.source=null
  }
  leg(far){
    const p=this.p
    p.leg(far,this.moving,this.run)
    if(!this.source)return
    // 支撑脚用世界落点接姿，屈膝仍走原来的 IK，避免插值整块网格产生反面。
    const J=p.joints,k=far?'footF':'foot',a=this.source.joints[k],f=J[k],u=this.u
    const foot=p.meshes[p.count-2],d=foot.data,dx=(a[0]*p.yaw-f[0])*(1-u),dy=(a[1]-f[1])*(1-u)
    for(let j=0;j<d.length;j+=7){d[j]+=dx;d[j+1]+=dy}
    f[0]+=dx;f[1]+=dy
    const A=far?J.hipF:J.hip,D=far?J.ankleF:J.ankle,C=far?J.knF:J.kn
    D[0]+=dx;D[1]+=dy;ik(C,A,D,true)
    p.count--;limb(p,far?'legF':'leg',A,C,D,true,far)
  }
  blend(src,u){
    const p=this.p,J=p.joints
    if(!src.joints){
      const rig=this.other??=new Stage(p.r,this.driver)
      src=rig.frame(src)
    }
    if(src.yaw!==p.yaw)throw Error('改变朝向请先用 turn')
    this.source=src;this.u=u
    for(const key of ['hx','hy','lean','hr','ha','farA','waistX','waistY','tx','ty','work','rec','breath'])
      p[key]=mix(src[key],p[key],u)
    const blend=(a,b)=>link(b,mix(a[0]*p.yaw,b[0],u),mix(a[1],b[1],u))
    for(const k of ['SN','SF','hip','hipF','hd','H','F'])blend(src.joints[k],J[k])
    for(let i=0;i<6;i++)blend(src.sp[i],p.sp[i])
    if(u<.5){p.hand=src.hand;p.handF=src.handF}
    const old=src.stage,keep=new Set()
    p.ox=mix(src.ox,p.ox,u);p.oy=mix(src.oy,p.oy,u);p.e=turn(src.e,p.e,u)
    p.foreshorten=mix(src.foreshorten,p.foreshorten,u)
    p.gc=p.q*cos(p.e);p.gs=p.q*sin(p.e)
    link(J.O,p.ox,p.oy);this.points()
    for(let i=0;i<this.n;i++){
      const b=this.items[i],v=old?.lookup(b.id)
      if(v){
        keep.add(v.id)
        const dx=(b.u-v.u)*v.k,dy=(b.v-v.v)*v.h
        b.x=mix(v.x+cos(v.a)*dx-sin(v.a)*dy,b.x,u)
        b.y=mix(v.y+sin(v.a)*dx+cos(v.a)*dy,b.y,u)
        b.a=turn(v.a,b.a,u);b.k=mix(v.k,b.k,u);b.h=mix(v.h,b.h,u);b.alpha=mix(v.alpha,b.alpha,u)
        if(b===this.main){b.x=p.ox;b.y=p.oy;b.a=p.e}
      }else b.alpha*=u
    }
    if(old)for(let i=0;i<old.n;i++){
      const v=old.items[i]
      if(!keep.has(v.id)){
        const b=this.part(v.name,v.x,v.y,v.u,v.v,v.a,v.k,v.h,v.id)
        b.back=v.back;b.alpha=v.alpha*(1-u);b.effect=v.effect;b.clip=v.clip
      }
    }
    for(const far of [true,false]){
      const h=far?this.F:this.N,t=far?old?.F:old?.N
      if(h.b&&t?.b?.id===h.b.id&&t.u===h.u&&t.v===h.v){
        const b=h.b,x=(h.u-b.u)*b.k,y=(h.v-b.v)*b.h
        link(far?J.F:J.H,b.x+x*cos(b.a)-y*sin(b.a),b.y+x*sin(b.a)+y*cos(b.a))
      }else h.b=null
    }
    p.events.length=0
  }
  lookup(id){
    for(let i=0;i<this.n;i++)if(this.items[i].id===id)return this.items[i]
  }
}
function at(p,j,a){link(j,p.gx(a[0],a[1]),p.gy(a[0],a[1]))}
// 只在换动作那一帧复制控制点。用同一工作区反复采样时也能保留进入段的原姿势。
export function snapshot(p){
  const out={joints:{},sp:p.sp.map(a=>a.slice())}
  for(const k of ['yaw','hx','hy','lean','hr','ha','farA','waistX','waistY','tx','ty','work','rec','breath',
    'hand','handF','ox','oy','e','foreshorten','gun','who'])out[k]=p[k]
  for(const k in p.joints)out.joints[k]=p.joints[k].slice()
  const d=p.stage
  const a=out.stage={items:[],n:0,lookup:Stage.prototype.lookup}
  if(d){
    a.items=d.items.slice(0,d.n).map(b=>({...b,mesh:null}))
    for(const k of ['N','F'])a[k]={...d[k],b:d[k].b?{id:d[k].b.id}:null}
  }else{
    for(const m of p.meshes)if(m.weapon&&m.nx===1&&m.ny===1){
      const v=m.data,x=(v[7]-v[0])*p.yaw,y=v[8]-v[1]
      a.items.push({name:m.name,id:m.slot,x:v[0]*p.yaw,y:v[1],u:m.x,v:m.y,a:atan2(y,x),
        k:Math.hypot(x,y)/m.dx,h:Math.hypot(v[14]-v[0],v[15]-v[1])/m.dy,alpha:m.alpha})
    }
  }
  a.n=a.items.length
  return out
}
export const transition={enter:.13,leave:.14}
export function family(r,driver){
  const stage=new Stage(r,driver)
  return {frame:o=>stage.frame(o)}
}


// 投掷的腕点沿肩部外弧走。过顶和出手在同一条弧线上，松爪时速度不归零。
const throwLean=[0,.08,.18,.14,.31,.08,.485,-.16,.55,-.025,.68,.365,.785,.306,.94,.07,1,.08]
const eggLean=[0,.08,.21,.12,.395,-.07,.46,.05,.567,.274,.74,.203,.93,.06,1,.08]
const weight=[0,0,.32,0,.48,-3.6,.57,-1,.69,7.4,.8,5,.98,0,1,0]
const shortWeight=[0,0,.28,0,.405,-2.2,.56,5,.76,3,.98,0,1,0]
const blankKick=[0,0,.096,1,.245,.58,.52,-.08,.73,0,1,0]
const windAngle=[0,-1.12,.16,-.96,.29,-.85,.404,-1.7,.50,-2.83,.56,-2.45,.625,-1.08,.71,.32,.85,.62,1,-1.12]
const eggAngle=[0,-1.12,.18,-1.08,.27,-.98,.41,-2.36,.45,-1.8,.52,-.54,.62,.31,1,-1.12]
function cast(s,p,t,egg){
  const a=s.a,lean=key(t,egg?eggLean:throwLean),w=key(t,egg?shortWeight:weight)
  const back=step(egg?.26:.32,egg?.405:.486,t)*step(egg?.53:.62,egg?.41:.5,t)
  const forward=step(egg?.42:.52,egg?.552:.676,t)*step(.965,.772,t)
  const swing=step(egg?.266:.317,egg?.4:.48,t)*step(.92,egg?.636:.736,t)
  const arc=step(egg?.401:.479,egg?.603:.745,t)
  const angle=mix(egg?-2.52:-2.96,egg?.57:.69,arc)+(.38*a+.043*s.v)*sin(PI*arc)
  const L=(egg?34:39)+1.32*s.v+2.4*sin(PI*arc)
  const arm=lean+.009*s.v
  const seg=p.r.profiles?.[p.who]?.seg||plain
  let x=-8+w,y=-21+forward*2.8-back*1.9
  for(let i=0;i<3;i++){const k=bindAngles[i]+arm;x+=seg[i]*sin(k);y-=seg[i]*cos(k)}
  x+=7.828*cos(bindAngles[2]+arm)-6*back+3*forward
  y+=7.828*sin(bindAngles[2]+arm)-4
  s.castX=x+L*cos(angle);s.castY=y+L*sin(angle)
  s.castA=angle;s.swing=swing;s.shift=w;s.back=back;s.forward=forward;s.lean=lean
}
function grenade(s,p,o){
  const g=p.config,egg=!!g.pin||p.gun==='mills',r=g.release,fire=s.act==='fire',t=fire?s.t:0
  const J=p.joints,walk=s.moving,move=walk||p.turning,aim=s.act==='aim'||s.act==='hold'
  const jam=s.jam,load=s.load,draw=load?s.t:fire?t:0
  // 上一投结束、持弹等待和下一投起手都在袋口，跨周期不再抬腕两次。
  const pick=load?step(0,.3,draw)*step(.98,.41,draw):
    fire?Math.max(step(egg?.087:.118,0,t),step(.79,.93,t)):s.act==='hold'?1:0
  const raise=load?step(.42,.76,draw)*step(1,.79,draw):step(0,.123,t)*step(.932,.78,t)
  const start=egg?.103:.119,grasp=egg?.16:.175,end=egg?.231:.29
  const pull=t>r?0:step(egg?.174:.222,end,t),wind=step(.27,.48,t)*step(.97,.8,t)
  const inspect=step(r,r+.09,t)*step(.92,.8,t)
  if(fire){
    cast(s,p,r,egg)
    const ev=p.release=s.event,k=o.scale??(RK*(o.sc||1))
    ev.k='release';ev.gun=p.gun;ev.part=p.gun;ev.dir=p.yaw;ev.at=s.external(r)
    ev.localX=p.yaw*s.castX;ev.localY=-s.castY;ev.x=(o.x??0)+k*ev.localX;ev.y=(o.y??0)+k*ev.localY;ev.z=o.z??0
    ev.dx=p.yaw*cos(s.a);ev.dy=-sin(s.a);ev.angle=atan2(ev.dy,ev.dx);ev.rotation=key(r,egg?eggAngle:windAngle)
  }
  cast(s,p,t,egg)
  s.body(s.shift,s.forward*2.8-s.back*1.9,s.lean+.06*jam+.05*raise*(1-s.swing),
    .105+.24*inspect+.32*jam+.21*pick-.14*s.back+.42*s.a*(aim?1:s.swing)-.06*wind,-6*s.back+3*s.forward)
  const bob=walk?sin(tau*p.phase):0,carry=walk?p.alert:0
  let x=p.hx+24+10*raise+6*carry+2*bob,y=p.hy-21-15*raise-10*carry-2*bob
  if(aim){x+=6;y+=s.a*11-9}
  // 松手之后探到箱口，下一投之前收回袋边。等待时不一直扭着肩。
  const box=o.post?(load?pick:fire?step(.795,.918,t)*step(1,.943,t):0):0
  x=mix(mix(x,p.waistX,pick),reserves[p.gun][0],box)
  y=mix(mix(y,p.waistY+2,pick),reserves[p.gun][1],box)
  x=mix(x,s.castX,s.swing);y=mix(y,s.castY,s.swing)
  if(jam){x+=13*jam;y-=jam*(13+2*sin(s.t*35))}
  if(g.plain&&!move){x+=15*(1-s.swing);y+=5*(1-s.swing)}
  const ang=(g.plain?.83*(1-s.swing):0)+key(t,egg?eggAngle:windAngle)+.11*bob-.24*jam*sin(s.t*34)+.55*pick
  const show=(!fire||p.progress<p.release.at||t>.926)&&(!load||s.t<.27||s.t>.38)
  const main=s.mount(x,y,ang,1,show)
  x=p.ox;y=p.oy
  const grip=show?(egg?'mag':'shell'):'rest'
  s.hand(false,x,y,grip,move?turn(-.4,p.e,p.turning?.raise||0):turn(-.26,s.castA,s.swing),main)
  const F0=p.hx+35+7*s.back+2*bob,F1=p.hy-32-12*s.back+6*inspect-bob
  s.hand(true,F0,F1-(g.plain?9:0),'rest',.16)
  if(main){
    if(pick>.62||load&&s.t>.38&&s.t<.5){
      const edge=load?mix(-27,22,step(.38,.5,s.t)):
        t>r?mix(-27,2,step(.926,.976,t)):mix(2,22,step(0,.045,t))
      main.clip=[x,y+edge,0,1]
    }
    const v=g.port,X=p.gx(v[0],v[1]),Y=p.gy(v[0],v[1]),twist=t>r?0:step(grasp,.21,t)
    // 拉环从下颌外侧向前下方抽出，让远腕始终露在脸颊下面。
    const h=X+(egg?15:14)*pull,k=Y+(egg?7:6)*pull
    const on=step(.055,start,t)*step(end+.071,end,t)
    const u=Math.max(on,jam)
    const d=egg?pull:twist
    if(g.spoon)s.local(g.spoon)
    if(!g.plain&&(t<end+.05||t>r)){
      const part=s.part(egg?(g.pin||'millsPin'):'stickCap',h,k,v[0],v[1],p.e+(egg?.43:1.42)*d)
      if(main.clip)part.clip=main.clip
      if(t>end&&t<r)part.alpha=step(end+.05,end,t)
      if(!egg&&pull>0&&t<=end){
        const dx=h-X,dy=k-Y
        s.part('stickCord',X,Y,0,0,atan2(dy,dx),Math.hypot(dx,dy)/12,1)
      }
      s.reach(true,u,h,k,egg?'ball':'handle',-.1+.72*d,part)
    }
    if(p.turning)s.reach(true,p.turning.raise,p.gx(5,0),p.gy(5,0),'stock',p.e)
  }
  if(g.spoon&&fire&&t>=r&&t<r+.141){
    const a=t-r,ev=p.release
    s.part(g.spoon,ev.localX*p.yaw+120*a,-ev.localY-14*Math.min(1,a*40)-300*a+700*a*a,9.8,-1.7,ev.rotation-24*a).effect=true
  }
  if(o.preview&&fire&&t>=r&&t<r+.141){
    const a=t-r,ev=p.release
    s.part(p.gun,ev.localX*p.yaw+402*a,-ev.localY-(egg?128:211)*a+547*a*a,0,0,ev.rotation+21*a).effect=true
  }
}
function rifle(s,p,o){
  const g=p.config,t=s.t,J=p.joints,fire=s.act==='fire',load=s.load,u=load?step(0,.196,t)*step(1,.809,t):0
  const kick=fire?clamp(o.rec??key(t,blankKick)):0
  const feed=load?step(.05,.238,t)*step(.595,.43,t):0
  const jam=s.jam,work=Math.max(jam,u),walk=s.moving
  p.rec=kick;p.work=work
  s.body(-6*kick-1.5*u,5.1*kick+1.8*work,.13-.142*kick+.1*feed,.15+.36*s.a+.32*work-.16*kick)
  const e=walk?p.e:mix(s.act==='idle'?.09:s.a,-.32-.38*feed,work)-.107*kick
  // 腋下夹住枪托。套榴弹时枪身朝镜头收，避免把近臂拉到枪管全长。
  let x=J.SN[0]+18*cos(e)+4*sin(e)-kick*3,y=J.SN[1]+9+18*sin(e)+13*step(-.08,-.65,e)
  x=mix(x,20-26*feed,work);y=mix(y,-47+13*feed,work)
  if(walk){x=p.ox;y=p.oy+12*step(-.08,-.65,e)*p.alert}
  s.mount(x,y,e,1-.39*feed)
  const open=load?step(.48,.563,t)*step(.867,.789,t):jam*(.51+.49*sin(23*t))
  const bolt=s.local('rgBolt',14-6*open,-4.2,14,-4.2)
  if(load){
    const lift=step(.186,.343,t),push=step(.351,.438,t)
    const X=mix(o.post?reserves.rg[0]:p.waistX,p.gx(60+11*(1-push),-2),lift)+9*sin(PI*lift)
    const Y=mix(o.post?reserves.rg[1]:p.waistY,p.gy(60+11*(1-push),-2),lift)-7*sin(PI*lift)
    const a=mix(-1.42,e,lift)
    if(t>=.148){
      const b=s.part('rgRound',X,Y,60,-2,a,p.q*mix(1,p.foreshorten,lift),p.q)
      b.alpha=step(.148,.185,t)
      s.reach(false,step(.024,.148,t),X,Y,'feed',a,b)
    }else s.reach(false,step(.024,.148,t),X,Y,'feed',a)
    s.reach(false,step(.445,.492,t),bolt.x,bolt.y,'handle',e,bolt)
    const draw=step(.56,.641,t),seat=step(.665,.748,t),press=step(.753,.792,t)
    const bx=mix(p.waistX,p.gx(10,-10+6*press),seat),by=mix(p.waistY,p.gy(10,-10+6*press),seat)
    let blank=null
    if(t>.621&&t<.797){
      blank=s.part('rgBlank',bx,by,0,0,mix(-1.23,e,seat),1.2)
      blank.alpha=step(.621,.641,t)*step(.797,.779,t)
    }
    s.reach(false,draw,bx,by,'shell',mix(-1.23,e,seat),blank)
    s.reach(false,step(.795,.835,t),bolt.x,bolt.y,'handle',e,bolt)
    s.grip(false,step(.864,.964,t))
  }else{
    if(!fire||t<.04&&o.effects!==false)s.local('rgRound')
    s.reach(false,jam,bolt.x,bolt.y,'handle',e,bolt)
  }
}
export const throwing={group:'throw',solve(s,p,o){if(p.gun==='t89gd')kneel(s,p);else if(p.gun==='rg')rifle(s,p,o);else grenade(s,p,o)}}
export const createPose=r=>family(r,throwing)
export function pose(r,o){return createPose(r).frame(o)}
export default pose
