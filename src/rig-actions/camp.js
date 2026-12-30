// 营地独立采样器。与 Rig 共用蒙皮、手掌、步态、尾巴、头、朝向和提交格式。
// 单次取样 campPose(r, o) 不借用调用者的缓冲。批量时每只鼠保留一个 createCampRig(r)。
import {roll, campProgress, accent} from './camp-time.js'
import {createRig, gait} from '../rig.js'
import {clamp, step, mix, link, sin, cos, PI, atan2, max, min} from './math.js'
import {ik, limb, reflect} from './bones.js'
import {world} from './stance.js'
import {work} from './camp-work.js'
import {leisure} from './camp-rest.js'
import {joinCamp,turnProgress} from './camp-join.js'

const TAU=PI*2
export const walking=new Set(['sow','cookw','docw','nurw','farmw','lca'])
const wall=new Set(['idle','look','wash','eat','nap','sleep','cheer','duck','stand','dig'])
const outfit={
  cookw:['cook','apron'],stir:['cook','apron'],serve:['cook','apron'],
  till:['straw','bib'],pour:['straw','bib'],sow:['straw','bib'],farmw:['straw','bib'],
  chart:['doc','labcoat'],docw:['doc','labcoat'],nurw:['nurse','pinny'],bind:['nurse','pinny'],sick:['band','sling']
}
export const campActions=Object.freeze([...Object.keys(work),...Object.keys(leisure)])
function attach(to,p,b){
  const x=b[0]+8,y=b[1]+21
  return link(to,p.hx+p.c*x-p.s*y,p.hy+p.s*x+p.c*y)
}
class Camp {
  constructor(r){
    this.p=createRig(r)
    this.turn=createRig(r)
    this.parts=[]
    this.contacts=[]
    this.p.contacts=this.contacts
    this.p.camp=true
    this.p.config=r.guns.gew98
    this.p.bare=this.p.softArm=true
    this.p.walkStats=gait()
    this.p.gait=this.p.walkStats
    this.p.campFeet=[0,0]
    this.p.campWalk=false
    this.p.episode=''
    this.p.held=[]
    this.p.motion=null
  }
  random(channel,offset=0){return roll(this.seed,this.n+offset,channel)}
  frame(o={}){
    const act=o.act||'idle',p=this.p,who=o.who||'x',dir=o.dir<0?-1:1
    const raw=clamp(o.t??0)
    if(act==='turn'){
      const t=turnProgress(who,raw)
      return this.turn.frame({...o,act,who,dir,t,empty:true,gun:'gew98'})
    }
    const fn=work[act]||leisure[act]
    if(typeof fn!=='function'||!campActions.includes(act))throw RangeError('未知营地动作 '+act)
    const seed=o.seed??o.id??0
    this.seed=(seed|0)^Math.imul((seed%1*2147483647)|0,8191)
    this.n=o.cycle??o.loop??0
    this.dd=who==='dd';this.ny=who==='ny'
    const walk=this.walk=walking.has(act)
    const env=sin(PI*raw)**2
    this.var=(this.random(1)-.5)*2
    this.amp=1+.115*this.var
    this.opt=o
    this.b=(o.time??0)
    // 只扭曲动作拍子，不扭曲承重脚的位移。首尾速度相同。
    const t=this.t=campProgress(raw,accent(this.random(2),who))
    this.u=env
    this.f=t*TAU
    this.s=sin(this.f);this.c=cos(this.f)
    this.lift=0;this.toe=0;this.fx=-8;this.bx=12;this.fy=0;this.by=-3.4;this.fo=0;this.bo=0
    this.cheek=0;this.rollTail=false;this.tailK=1
    this.count=0;this.grips=0;this.wrapBehind=false
    p.episode='';p.held.length=0;p.count=0;p.who=who;p.hero=this.dd||this.ny;p.act=act
    p.yaw=dir;p.t=t;p.progress=raw;p.side=who==='x'?'':p.r.sides[who][dir<0?1:0]
    p.pool=p.pools[p.side||'x']??=Object.create(null)
    p.phase=raw;p.stride=0;p.prone=0;p.rec=0;p.work=0;p.hand=p.handF='rest'
    p.receiver=p.barrel=null;p.guard=0;p.e=0;p.campWalk=walk
    const dress=outfit[act]
    p.hat=o.hat??(who==='y'?'officer':dress?'E_'+dress[0]:act==='stand'||act==='duck'?1:0)
    this.wear=who==='y'?'coat':dress?'E_'+dress[1]:p.hero||wall.has(act)?'strap':''
    p.wear=who==='y'?null:this.wear
    const bias=this.random(4,-this.n)*TAU
    this.wave=this.f+bias+.075*this.b
    p.breath=sin(this.wave)+.16*this.s
    const blink=(.25+.52*this.random(5))
    this.blink=step(.047,.009,Math.abs(t-blink))
    this.bob=0
    if(walk){
      const stats=gait(o.id??(this.seed&65535),false,0,p.walkStats)
      p.phase=((o.phase??raw)+stats.offset+1)%1
      const f=TAU*p.phase
      this.step=f
      this.bob=p.hero?2.08*Math.abs(cos(f))-.5:2.05*cos(2*f-.64)+1.3*max(0,cos(2*f-.44))**5
      this.body(-2,-23+this.bob,.1+.023*sin(2*f-.4),.07+.065*sin(f+bias)+.045*this.var*env)
    }
    fn(this,t)
    this.contacts.length=this.grips
    this.draw()
    world(p,o)
    if(o.from&&o.enter!=null&&o.enter<1)return joinCamp(o.from,p,o.enter,this.join??={})
    if(o.leave!=null&&o.leave>0){
      const end=o.to||this.turn.frame({empty:true,gun:'gew98',who,dir,act:'hold',t:0})
      return joinCamp(p,end,o.leave,this.join??={})
    }
    return p
  }
  body(x,y,lean,hr,dx=0,dy=0){
    const p=this.p,B=p.r.bind,J=p.joints
    p.hx=x;p.hy=y;p.lean=lean;p.hr=hr+.027*this.var*this.u
    p.c=cos(lean-.12);p.s=sin(lean-.12)
    for(let i=0;i<6;i++)attach(p.sp[i],p,B.sp[i])
    attach(J.hip,p,B.hip);attach(J.hipF,p,B.hipF)
    attach(J.SN,p,B.SN);attach(J.SF,p,B.SF)
    const hd=attach(J.hd,p,B.hd)
    p.nx=dx+(this.dd?-1:this.ny?1:0)
    p.ny=dy+(this.dd?1.8:this.ny?-3.6:0)-.65*p.breath
    hd[0]+=p.nx;hd[1]+=p.ny
    this.x=hd[0];this.y=hd[1]
    this.ac=cos(p.hr);this.as=sin(p.hr)
    this.h(J.SN[0]+18,J.SN[1]+12,.35)
    this.far(J.SF[0]+14,J.SF[1]+9,.3)
  }
  sit(hr=.12,lean=.05,dx=0,dy=0){
    this.fx=9;this.bx=19
    this.body(-6,-12+.45*this.s,lean,hr,dx,dy)
  }
  hx(x,y){return this.x+this.ac*x-this.as*y}
  hy(x,y){return this.y+this.as*x+this.ac*y}
  h(x,y,a=0,hand='rest'){this.p.target(x,y,hand,a)}
  far(x,y,a=0,hand='rest'){
    link(this.p.joints.F,x,y);this.p.farA=a;this.p.handF=hand
  }
  // 道具变换和接触记录共用局部坐标，检查端从提交后的四角独立反算。
  part(name,x,y,a=0,k=1,ky=k,id=name,z=0,alpha=1){
    const d=this.parts[this.count]??={}
    this.count++
    d.name=name;d.id='E_'+name+'_'+id;d.x=x;d.y=y;d.a=a;d.k=k;d.ky=ky;d.z=z;d.alpha=alpha
    d.c=cos(a);d.s=sin(a);d.weapon=false;d.flip=false;d.end=d.cut=d.uvEnd=0
    return d
  }
  grip(d,far,x,y,a=d.a,type='stock'){
    const X=d.x+(d.flip?-1:1)*(d.c*x*d.k-d.s*y*d.ky),Y=d.y+d.s*x*d.k+d.c*y*d.ky
    if(far)this.far(X,Y,a,type)
    else this.h(X,Y,a,type)
    const c=this.contacts[this.grips]??={}
    this.grips++;c.slot=d.id;c.h=far?'F':'H';c.x=x;c.y=y
  }
  emit(z){
    const p=this.p
    for(let i=0;i<this.count;i++){
      const d=this.parts[i]
      if(d.z!==z)continue
      const m=p.flat(d.weapon?d.name:'E_'+d.name,d.x,d.y,d.a,d.k,0,0,d.id,1,d.ky)
      m.alpha=d.alpha
      if(d.end||d.cut){
        // 柄与勺头共用一张图，截口留半个单位的搭接。握点仍按画笔坐标反算。
        const a=m.data,x=d.cut||m.x,u=d.end||m.x+m.dx,left=x-m.x,right=u-m.x-m.dx
        const origin=p.r.layers[m.name].x
        for(let j=0;j<=14;j+=14){
          a[j]+=left*d.c;a[j+1]+=left*d.s;a[j+7]+=right*d.c;a[j+8]+=right*d.s
          if(d.cut)a[j+2]=(x-origin)*p.r.q
          if(d.end)a[j+9]=((d.uvEnd||u)-origin)*p.r.q
        }
        m.x=x;m.dx=u-x
      }
      if(d.flip)reflect(m,d.x)
      if(d.weapon){
        m.weapon=true
        if(d.name==='gew98'){p.receiver=m;m.receiver=true}
      }
      p.held.push(m)
    }
  }
  leg(far){
    const p=this.p
    if(this.walk){p.leg(far,true,false);return}
    const J=p.joints,x=far?this.bx:this.fx,y=(far?this.by:this.fy)-this.lift,a=(far?this.bo:this.fo)+this.toe
    const A=far?J.hipF:J.hip,D=far?J.ankleF:J.ankle,C=far?J.knF:J.kn
    link(far?J.footF:J.foot,x,y)
    p.flat(far?'footF':'foot',x,y,a)
    p.campFeet[far?1:0]=a
    link(D,x-.5*cos(a)+5.4*sin(a),y-.5*sin(a)-5.4*cos(a))
    ik(C,A,D,true)
    limb(p,far?'legF':'leg',A,C,D,true,far)
  }
  draw(){
    const p=this.p,J=p.joints,y=p.who==='y',f=this.walk?this.step:this.wave
    p.spineTail(f,this.walk,false,0)
    // 仰卧时尾根随腰向右，侧卧、伏地时收在身后。
    const tail=p.meshes[0]
    if(this.rollTail||this.tailK!==1){
      const k=this.tailK*(this.rollTail?-1:1),d=tail.data
      for(let i=0;i<d.length;i+=7)d[i]=p.hx+k*(d[i]-p.hx)
      for(const a of p.tail)a[0]=p.hx+k*(a[0]-p.hx)
      tail.reverse=k<0
    }
    this.emit(-2)
    this.leg(true)
    p.arm(true)
    if(y)p.body('back')
    p.body('body')
    this.leg(false)
    if(this.wear&&!y)p.body(this.wear)
    if(y){p.body('chain');p.flat('shoulder',J.SN[0]-1.4,J.SN[1],p.lean)}
    p.arm(false)
    const arm=p.meshes[--p.count].sections
    const raised=['look','cheer','listen','duck','wash'].includes(p.act)
    if(!raised)p.meshes[p.count++]=arm[0]
    if(y)p.body('coat')
    this.emit(-1)
    p.rec=clamp(this.blink)/.55
    const start=p.count
    // 主体 idle 自带定时眨眼。营地眼皮改由当前动作控制。
    const act=p.act;p.act='camp';p.head(f,this.walk,false);p.act=act;p.rec=0
    if(raised)p.meshes[p.count++]=arm[0]
    if(this.cheek){
      // 原脸贴图的下半部细分，鼻根和眼睛保留原位置。
      const src=p.meshes[start+1],m=p.mesh('head',6,4,'E_cheek'),d=m.data,A=src.data
      p.count--;p.meshes[start+1]=m
      for(let j=0,i=0;j<=4;j++)for(let k=0;k<=6;k++,i+=7){
        const x=k/6,y=j/4,w=this.cheek*max(0,1-Math.abs(k-3)*.39)*max(0,j-2)*1.75
        d[i]=A[0]+x*(A[7]-A[0])+y*(A[14]-A[0])-w*this.as
        d[i+1]=A[1]+x*(A[8]-A[1])+y*(A[15]-A[1])+w*this.ac
        d[i+4]=this.ac;d[i+5]=this.as
      }
    }
    const fa=p.farA,a=p.ha
    p.flat('p_'+p.handF,J.F[0],J.F[1],fa,.97,0,0,'campPalmF'+p.handF,.84)
    p.paw('p_')
    const da=atan2(J.wrist[1]-J.el[1],J.wrist[0]-J.el[0])-a
    p.flat('cuff',J.wrist[0],J.wrist[1],a+.52*atan2(sin(da),cos(da)),1,-5.2,0)
    p.meshes[p.count++]=arm[1]
    if(this.wrapBehind){this.emit(0);p.paw('f_')}
    else this.emit(0)
    this.emit(1)
    p.flat('f_'+p.handF,J.F[0],J.F[1],fa,.97,0,0,'campDigitsF'+p.handF,.87)
    if(!this.wrapBehind)p.paw('f_')
    this.emit(2)
    p.meshes.length=p.count
    if(p.yaw<0)p.flip()
  }
}
export function createCampRig(r){return new Camp(r)}
export function campPose(r,o){return new Camp(r).frame(o)}
export {joinCamp}
export default campPose
