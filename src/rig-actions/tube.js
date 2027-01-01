import {tailLoad} from '../arms/tube.js'
import {reserves} from './reserves.js'
import {family} from './throw.js'
import {PI,cos,sin,mix,step,clamp,key} from './math.js'

const pulse=[0,0,.073,1,.166,.47,.31,-.136,.48,0,1,0]
// 弹头从肩后划弧过来，尾杆先对正管口，最后一程只沿轴向移动。
function front(s,p){
  const t=s.t,g=p.config,pzf=p.gun==='pzf100'
  const lift=step(pzf?.32:.25,pzf?.566:.551,t),push=step(pzf?.594:.567,pzf?.725:.742,t)
  const turn=pzf?step(.721,.78,t):0
  const x=g.hold[0]+(1-push)*(pzf?11:15)
  const X=mix(s.stock?.[0]??p.hx-13,p.gx(x,-6),lift)+6*sin(PI*lift)
  const Y=mix(s.stock?.[1]??p.hy-37,p.gy(x,-6),lift)-20*sin(PI*lift)
  const angle=mix(-1.66,p.e,lift),touch=pzf?.29:.232
  let b=null
  if(t>touch-.043){
    b=s.part(g.item,X,Y,g.hold[0],-6,angle,p.q*mix(1,p.foreshorten,lift),p.q)
    b.alpha=step(touch-.043,touch,t)
  }
  if(pzf)s.reach(false,step(.02,.103,t),p.gx(11,-6),p.gy(11,-6),'handle',p.e)
  s.reach(false,step(pzf?.11:.043,touch,t),X,Y,'mag',angle+.93*turn,b)
  s.grip(false,step(pzf?.794:.751,.946,t))
}
// 尾盖绕上沿开合。锁扣和握点在活动盖的坐标里，后装弹进入尾口后按同一平面裁切。
function breech(s,p){
  const t=s.t,g=p.config,load=s.load,j=s.jam
  const hinge=load?step(.107,.203,t)*step(.9,.789,t):j*(.36+.16*sin(25*t))
  const flap=s.local('carlgCap',-26,-11,-26,-11,1.48*hinge)
  const c=cos(flap.a),v=sin(flap.a)
  const X=flap.x+p.q*(-9*p.foreshorten*c-6*v),Y=flap.y+p.q*(-9*p.foreshorten*v+6*c)
  if(!load){
    s.reach(false,j,X,Y,'lid',p.e,flap)
    if(j===1)s.touch(false,flap,-35,-5)
    return
  }
  const travel=step(.374,.536,t),lock=step(.548,.718,t)
  const x=mix(s.stock?.[0]??p.hx-16,p.gx(-26-35*(1-lock),-6),travel)
  const y=mix(s.stock?.[1]??p.hy-34,p.gy(-26-35*(1-lock),-6),travel)-10*sin(PI*travel)
  const a=mix(-1.67,p.e,travel)
  const take=step(.213,.335,t)
  let b=null
  if(t>.295&&t<.739){
    b=s.part(g.item,x,y,4,0,a,p.q*mix(.87,p.foreshorten,travel),p.q)
    b.alpha=step(.295,.335,t)*step(.74,.7,t)
    if(travel===1)b.clip=[p.gx(-26,-6),p.gy(-26,-6),cos(p.e),sin(p.e)]
  }
  s.reach(false,step(.026,.106,t),X,Y,'lid',p.e+.52*hinge)
  if(t>=.106&&t<=.213)s.touch(false,flap,-35,-5)
  s.reach(false,take,x,y,'mag',a,b)
  s.reach(false,step(.719,.788,t),X,Y,'lid',p.e+.52*hinge)
  if(t>=.788&&t<=.9)s.touch(false,flap,-35,-5)
  s.grip(false,step(.9,.991,t))
}
function clip(s,p){
  const t=s.t,old=t<.408,pick=old?step(.254,.38,t):step(.61,.453,t)
  const pull=old?step(.11,.238,t):step(.787,.627,t)
  const x=mix(p.gx(-25-24*pull,-6.6),s.stock?.[0]??p.hx-15,pick)
  const y=mix(p.gy(-25-24*pull,-6.6),s.stock?.[1]??p.hy-32,pick)-8*sin(PI*pick)
  const a=mix(p.e,-1.29,pick)
  const b=s.part('m202Clip',x,y,2,0,a,p.q*mix(p.foreshorten,1,pick),p.q)
  b.alpha=step(1,.84,pick)
  if(pick===0)b.clip=[p.gx(-20,-6.6),p.gy(-20,-6.6),cos(p.e),sin(p.e)]
  s.reach(false,step(.026,.104,t),x,y,'mag',a,b)
  s.reach(false,step(.791,.842,t),p.gx(-25,-5),p.gy(-25,-5),'slap',p.e)
  s.grip(false,step(.857,.971,t))
}
function disposable(s,p){
  const t=s.t,w=step(.076,.261,t),raise=step(.51,.846,t)
  const old=t<.265
  const x=old?mix(p.ox,27,w):mix(s.stock?.[0]??p.hx-14,p.ox,raise)+14*sin(PI*raise)
  const y=old?mix(p.oy,-51,w):mix(s.stock?.[1]??p.hy-38,p.oy,raise)-10*sin(PI*raise)
  const a=old?mix(p.e,.26,w):mix(-1.68,p.e,raise)
  const newTube=t>=.47
  if(!old&&t<.463){
    const f=(t-.265)/.198
    const spent=s.part(p.gun,27+35*f,-51+37*f*f,0,0,.26-.55*f,p.q,p.q,'spent_'+p.gun)
    spent.alpha=step(1,.83,f);spent.effect=true
  }
  s.mount(x,y,a,1,old||newTube)
  if(old)return
  const u=step(.265,.47,t)
  s.hand(false,mix(25,p.joints.near[0],u),mix(-46,p.joints.near[1],u),newTube?'trigger':'rest',mix(.32,a,u))
  if(newTube){
    s.main.alpha=step(.47,.524,t)
    s.grip(false)
  }
  const v=step(.265,.495,t)
  s.hand(true,mix(49,32,v),mix(-41,-54,v),'rest',.2)
  s.grip(true,step(.552,.78,t))
}
function solve(s,p,o){
  const g=p.config,t=s.t,fire=s.act==='fire',load=s.load,J=p.joints
  s.stock=o.post?reserves[p.gun]:null
  const frontLoad=p.gun==='rpg7'||p.gun==='pzf100'
  const single=g.disposable||p.gun==='rpoa',rear=!frontLoad&&!single
  const j=s.jam,relax=s.act==='idle',walk=s.moving
  const kick=fire?o.rec!=null?clamp(o.rec):key(t,pulse):0
  const handBack=load?step(.035,.267,t)*step(.714,.4,t):0
  const work=load?step(0,rear?.156:.216,t)*step(1,.838,t):j
  const bounce=sin(2*PI*p.phase)
  p.work=work;p.rec=clamp(kick)
  s.body(2.45*kick-1.9*handBack,1.45*kick+1.5*work,.092+.091*s.a+.081*kick-.086*handBack,
    .135+.65*s.a+.2*work+.13*j*sin(24*t)-.07*kick,-2.3*handBack)
  const base=relax?.235+.024*sin(s.beat):s.a
  const target=frontLoad?-.99+.11*step(.39,.692,t):single?-.48:.19
  let e=mix(base,target,work)+.026*kick+.21*s.flinch
  const drop=relax?1:s.flinch
  const sh=J.SN,back=rear?31:frontLoad?15:26
  const reach=rear?.79:frontLoad?.83:1
  let x=mix(sh[0]+17*cos(e)+2*drop,back,work)
  let y=mix(sh[1]-3+17*sin(e)+16*drop,-48+(frontLoad?4:0)+2*handBack,work)
  if(walk){
    const ready=p.alert
    e=mix(.208+.043*bounce,p.e,ready)
    x=mix(p.hx+35+2.3*bounce,sh[0]+17*cos(e),ready)
    y=mix(p.hy-31+2.1*bounce,sh[1]-3+17*sin(e),ready)
  }
  s.mount(x,y,e,mix(1,reach,work),!(load&&single))
  if(!p.turning){
    const u=(1-work)*(1-drop)*(walk?p.alert:1)
    const h=J.hd,c=cos(e),v=sin(e),S=J.sight
    const eyeX=9.94*cos(p.hr)+4.97*sin(p.hr),eyeY=9.94*sin(p.hr)-4.97*cos(p.hr)
    const offset=p.gun==='pzf100'?15:p.gun==='rpg7'?4:7
    h[0]=mix(h[0],S[0]-offset*c+5*v-eyeX,u)
    h[1]=mix(h[1],S[1]-offset*v-5*c-eyeY,u)
    h[0]-=3*handBack
  }
  if(load&&single)disposable(s,p)
  else if(load&&g.tail)tailLoad(s,p)
  else if(frontLoad){
    if(load)front(s,p)
    else if((!fire||t<.045&&o.effects!==false)&&!o.missing)s.local(g.item)
  }else if(p.gun==='carlg')breech(s,p)
  else if(p.gun==='m202'){
    if(load)clip(s,p)
    else{
      const b=s.local(g.item,-25,-6.6,2,0)
      b.clip=[p.gx(-20,-6.6),p.gy(-20,-6.6),cos(p.e),sin(p.e)]
    }
  }
  if(j&&p.gun!=='carlg'){
    const u=rear?-24:single?5:12,v=rear?-6.6:single?-2:-6
    s.reach(false,j,p.gx(u,v),p.gy(u,v),'button',e+.36*sin(34*t))
    if(j===1)s.touch(false,s.main,u,v)
  }
  if(fire&&kick>.01){
    const [a,b]=g.rear,w=clamp(kick)
    if(o.effects!==false){
      const gas=s.part('dExhaust',p.gx(a,b),p.gy(a,b),0,0,e,.5+.83*w,.38+.74*w)
      gas.effect=true;gas.alpha=w*.96
    }
    // 风压先到后耳，再掀动肩毛。只改本帧的局部角度及毛皮顶点。
    p.rec=w*1.42
    p.tx=-2.8*w
  }
}
export const tube={group:'tube',solve}
export const createPose=r=>family(r,tube)
export function pose(r,o){return createPose(r).frame(o)}
export default pose
