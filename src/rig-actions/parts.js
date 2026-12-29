import {sin,cos,PI,step as ease,mix,feed,box} from './math.js'
import {standard} from './standard.js'
import {machineGuns} from './machine.js'
import {launchers} from './cylinder.js'
// 部件坐标、掌心、手指共用一个变换。先求接触点，让原骨架解腕、肘、肩，再按深度画件。
class Pieces{
  constructor(p){this.p=p;this.list=[];this.pool=[]}
  begin(){
    const p=this.p
    this.g=p.config;this.t=p.t;this.id=p.gun;this.list.length=0
    this.contact=null;this.open=false
  }
  s(a,b){return ease(a,b,this.t)}
  put(name,x,y,u=0,v=0,a=this.p.e,k=this.p.foreshorten,h=1,front=false,id=name){
    const i=this.list.length,part=this.pool[i]??={}
    part.name=name;part.x=x;part.y=y;part.u=u;part.v=v;part.a=a
    part.k=k;part.h=h;part.front=front;part.id=id;part.mesh=part.cut=part.tone=part.alpha=null;part.surface=part.loose=false
    this.list.push(part)
    return part
  }
  local(name,x=0,y=0,u=0,v=0,angle=0,front=false,id=name){
    const p=this.p
    return this.put(name,p.gx(x,y),p.gy(x,y),u,v,p.e+angle,p.foreshorten,1,front,id)
  }
  draw(front){
    const p=this.p
    for(const b of this.list)if(b.front===front){
      const m=p.flat(b.name,b.x,b.y,b.a,p.q*b.k,b.u,b.v,b.id,b.tone??1,p.q*b.h)
      m.weapon=true;m.loose=b.loose
      if(b.cut)m.cut(...b.cut)
      if(b.alpha!=null)m.alpha=b.alpha
      if(b.surface){m.receiver=true;p.barrel=m}
      b.mesh=m
    }
  }
  take(b,start,end,type,a=b.a){
    this.p.move(start,end,b.x,b.y,type,a)
    if(this.t>=end)this.contact=b
  }
  // 沿着各自的匣井轴抽出。先在腰包内交接，再从袋口翻腕，最后沿导轨压紧。
  swap({times,tilt=.5,arc=6,roll=0,lift=0,type='mag',scale=0,twist=0}){
    const p=this.p,g=this.g,t=this.t
    const [start,touch,release,out,stow,pick,align,push,seat,letGo]=times
    const [dx,dy]=g.travel,[hx,hy]=g.hold,[u,v]=g.port,x=u+hx,y=v+hy
    const old=t<(stow+pick)/2,bag=old?this.s(out,stow):this.s(align,pick)
    const free=old?this.s(release,out):1-this.s(push,seat)
    const angle=roll*free+twist*this.s(push,seat)*this.s(letGo,seat)
    const k=mix(p.foreshorten,1,bag)*(1+scale*free),h=1+scale*free
    const a=mix(p.e+angle,tilt,bag)+.17*sin(PI*bag)
    box(p,u+dx*free,v+dy*free,hx,hy,p.q*k,p.q*h,p.e+angle,bag,arc,-lift)
    const held=t>=touch&&t<=letGo
    const b=this.put(g.item,p.boxX,p.boxY,x,y,a,k,h,held)
    b.loose=t>release&&t<seat
    if(bag>.79)b.cut=[b.x,b.y+mix(-26,8,ease(.79,1,bag)),.18,-1]
    if(bag>.84)b.alpha=ease(.986,.84,bag)
    this.take(b,start,touch,type)
    if(!held)this.contact=null
  }
  // 拉柄弹回时手已松开。贴住导槽的手指只跟随后拉段，随后落回握把。
  pull([reach,grip,draw,stop,letGo,snap,back],name=this.id+'Bolt',original=true){
    const p=this.p,[x,y,d]=this.g.action
    const u=this.s(draw,stop),v=this.s(letGo,snap),held=this.t>=grip&&this.t<=letGo
    const b=this.local(name,x-d*u*(1-v),y,original?x:0,original?y:0,0,held)
    if(!original)b.alpha=this.s(reach,grip)*this.s(snap,letGo)
    p.reach(reach,grip,x-d*u,y,'handle')
    if(held)this.contact=b
    else if(this.t>grip)this.contact=null
    p.returnGrip(letGo,back)
  }
  // 逐发节拍映射到公共 tube / revolver 的取弹、举弹、推进和收手四段。
  round(stops,port,angle=0){
    const p=this.p,g=this.g,t=this.t
    let i=0
    while(i<stops.length-2&&t>=stops[i+1])i++
    const u=Math.max(0,Math.min(1,(t-stops[i])/(stops[i+1]-stops[i])))
    feed(p,u)
    const lift=p.feedUp,push=p.lock,ret=p.feedBack
    const [x,y]=port
    const large=g.reload==='revolver'||this.id==='ks23'
    const gap=(large?8.2:6.4)*(1-push)
    const a=p.e+angle
    const sx=p.reserve?.[0]??p.waistX,sy=p.reserve?.[1]??p.waistY
    const X=mix(sx,p.gx(x,y)-p.q*gap*cos(a)+p.q*(1-push)*sin(a)*-1.8,lift)
    const Y=mix(sy,p.gy(x,y)-p.q*gap*sin(a)+p.q*(1-push)*cos(a)*1.8,lift)
    p.toolX=X;p.toolY=Y;p.toolA=mix(-.69,a,lift);p.lock=push
    p.target(mix(X,sx,ret),mix(Y,sy,ret),push>.52&&ret<.6?'press':'shell',mix(p.toolA,-.64,ret))
    if(p.toolK&&u>.04&&u<.74){
      const b=this.put(g.item,X,Y,...g.hold,p.toolA,1,1,true)
      const c=cos(p.toolA),s=sin(p.toolA),h=p.q*((large?8.7:6.6)*(1-push)-5.4*push)
      b.loose=true
      if(push>0)b.cut=[X+h*c,Y+h*s,c,s]
      if(lift<.15)b.alpha=ease(.04,.13,u)
      if(push<.88)this.contact=b
    }
    return i+(push>.88?1:0)
  }
}

function straight(b){
  const p=b.p,g=b.g
  p.reach(.036,.113,...g.button,'button')
  b.swap({times:[.128,.177,.19,.283,.368,.397,.55,.572,.648,.688],tilt:.31,arc:3})
  p.reach(.688,.72,13.6,20,'slap')
  p.reach(.72,.747,13.6,17,'slap')
  b.pull([.751,.807,.816,.858,.874,.912,.984])
}

function thompson(b){
  const p=b.p
  p.reach(.028,.086,4.4,1,'button')
  b.swap({times:[.09,.151,.17,.248,.362,.413,.574,.594,.688,.732],tilt:.09,arc:10,scale:.14})
  b.pull([.732,.798,.811,.866,.88,.93,.989])
}

function hk(b){
  const p=b.p,t=b.t,[x,y,d]=b.g.action
  const pull=b.s(.137,.181),hook=b.s(.18,.205),strike=b.s(.815,.842)
  const travel=pull*(1-b.s(.841,.885)),up=hook*(1-strike)
  const X=x-d*travel,Y=y-2.05*up
  const active=t>=.136&&t<=.215||t>=.83&&t<=.851
  const knob=b.local('mp5Bolt',X,Y,x,y,-.36*up,active)
  p.reach(.04,.095,7,2,'handle')
  p.reach(.096,.136,x-d*pull,y-2.05*hook,'handle')
  p.reach(.215,.263,6,.8,'button')
  b.swap({times:[.269,.312,.323,.388,.449,.47,.605,.617,.688,.725],tilt:.36,arc:4,roll:-.06})
  if(t>=.136&&t<=.215)b.contact=knob
  // 掌心先抬过挂槽，向下打掉拉柄，手在槽后停住，让复进簧把柄送回前端。
  p.reach(.725,.801,x-d-2,y-11,'slap',p.e+.23)
  p.reach(.808,.839,x-d,y-1.9,'slap',p.e+.06)
  p.reach(.839,.862,x-d+.5,y+1.7,'slap',p.e+.32)
  p.returnGrip(.863,.938)
}

function drum(b){
  const p=b.p,heavy=b.id==='ppsh'
  p.reach(.026,heavy?.105:.082,heavy?5.6:5,1.4,'button')
  if(heavy){
    b.swap({times:[.108,.177,.193,.278,.382,.425,.599,.628,.716,.762],type:'feed',tilt:.21,arc:5,lift:-2.5})
    b.pull([.762,.813,.825,.877,.896,.941,.991])
  }else{
    b.swap({times:[.09,.147,.174,.256,.35,.395,.555,.596,.677,.708],type:'feed',tilt:.44,arc:7,lift:-3.4,roll:-.09})
    p.reach(.708,.737,12.4,20.6,'slap')
    p.reach(.737,.761,12.4,18.4,'slap')
    b.pull([.763,.812,.818,.871,.888,.929,.98])
  }
}

function horizontal(b){
  const p=b.p,t=b.t,g=b.g
  const [x,y]=g.port,[dx,dy]=g.hold
  // 前端作为转轴。先翘后端再后退，送回时让前唇先进入导槽。
  const old=t<.39,bag=old?b.s(.258,.363):b.s(.54,.415)
  const lift=old?b.s(.149,.205):b.s(.711,.64)
  const slide=old?b.s(.204,.258):b.s(.631,.552)
  const a=p.e+.235*lift,k=mix(p.foreshorten,1,bag)
  const X=p.gx(x-10.8*slide,y-.6*slide)+p.q*(dx*k*cos(a)-dy*sin(a))
  const Y=p.gy(x-10.8*slide,y-.6*slide)+p.q*(dx*k*sin(a)+dy*cos(a))
  const mag=b.put(g.item,mix(X,p.waistX,bag)+5*sin(PI*bag),mix(Y,p.waistY,bag),x+dx,y+dy,mix(a,-.8,bag),k,1,t>=.139&&t<.742)
  mag.loose=t>.149&&t<.711
  if(bag>.74)mag.cut=[mag.x,mag.y+mix(-30,7,ease(.74,1,bag)),.12,-1]
  if(bag>.9)mag.alpha=ease(.99,.9,bag)
  p.reach(.064,.119,-13.6,-5.4,'button',p.e-.58)
  b.take(mag,.12,.146,'feed')
  if(t>=.647&&t<.742)p.hand='press'
  if(t>=.742)b.contact=null
  b.pull([.742,.8,.81,.85,.866,.913,.975],'p90Bolt',false)
}

const benelli=[.109,.211,.307,.4,.488,.571,.65,.725,.795]
const ks=[.108,.297,.474,.644,.807]
function tube(b){
  const p=b.p,t=b.t,g=b.g,pump=g.fire==='pump',stops=pump?ks:benelli
  p.move(.015,stops[0],p.waistX,p.waistY,'shell',-.69)
  if(t>=stops[0])b.round(stops,g.port)
  if(pump){
    p.pump=g.action[2]*b.s(.826,.9)*b.s(.984,.925)
    p.returnGrip(.807,.861)
    forest(b)
  }else b.pull([.796,.853,.862,.9,.912,.946,.991])
}
function forest(b){
  const p=b.p,g=b.g,[x,y]=g.support
  p.joints.F[0]=p.gx(x-p.pump,y);p.joints.F[1]=p.gy(x-p.pump,y)
  b.local(g.pump,-p.pump);b.local('ks23Bolt',-p.pump)
}
const moves={mp40:straight,m1928:thompson,mp5:hk,ppsh:drum,p90:horizontal,aa12:drum,m1014:tube,ks23:tube,...machineGuns,...launchers}
function adjust(p,walk){
    if(!walk&&!p.bare){
      const c=cos(p.e),s=sin(p.e),J=p.joints
      const w=1-Math.max(0,Math.min(1,p.work))
      const up=ease(.12,-.54,p.e)
      const retreat=(p.supported?4.2:2+4.2*up)*w
      const hr=p.hr,hr2=hr-w*(p.supported?.07:.19*up)
      const dx=J.sight[0]-J.hd[0]-9.94*cos(hr)-4.97*sin(hr)
      const dy=J.sight[1]-J.hd[1]-9.94*sin(hr)+4.97*cos(hr)
      const h=p.supported?0:Math.max(0,10.8-(dy*c-dx*s))*w
      const X=-c*retreat+s*h+9.94*(cos(hr)-cos(hr2))+4.97*(sin(hr)-sin(hr2))
      const Y=-s*retreat-c*h+9.94*(sin(hr)-sin(hr2))-4.97*(cos(hr)-cos(hr2))
      J.hd[0]+=X;J.hd[1]+=Y;p.nx+=X;p.ny+=Y;p.hr=hr2
    }
}
function action(p,reload){
    const b=p.pieces,motion=moves[p.gun]
    const g=p.config,t=p.t
    if(reload){
      if(t<=0)return
      b.open=true;p.depth=1
      motion(b)
      if(t>=1){b.open=false;b.list.length=0}
    }else if(g.fire==='pump'){
      p.pump=g.action[2]*b.s(.13,.45)*b.s(.88,.59)
      p.eject('ks23Case',...g.eject,.412,114,-78,1,12)
      if(p.pump){b.open=true;forest(b)}
    }else if(g.reload!=='revolver'){
      if(b.id==='m1014')p.eject('shotShell',...g.eject,.054,140,-82,.92,14)
      else standard.action(p,false)
      if(p.rec&&b.id!=='p90'&&p.r.layers[b.id+'Bolt']){
        b.open=true
        b.local(b.id+'Bolt',-p.rec*g.action[2])
        if(g.reload!=='tube')b.local(g.item)
        if(b.id==='bar')b.local('barSling')
      }
    }
}
export const parts={
  held(p){
    const k=p.pieces.contact?.name
    return k&&(k===p.config.item||/Box$|Link$/.test(k))?k:null
  },
  begin(p){(p.pieces??=new Pieces(p)).begin()},
  adjust,action,
  fixedParts(p){p.pieces.draw(false)},hardware(p){p.pieces.draw(true)},
  receiver:p=>p.gun+(p.pieces.open||p.missing?'Frame':'Closed')
}
