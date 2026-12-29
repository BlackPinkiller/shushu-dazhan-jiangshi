// 长行程枪栓、摇柄、双桥夹和前挂后锁弹匣。
import {step as ramp,mix as blend,sin,cos,PI,box} from './math.js'
import {standard} from './standard.js'
const cycleTimes=[.116,.245,.433,.542,.709,.836,.974]
function adjust(p,walk){
  if(walk||p.bare||p.prone)return
  const g=p.config,J=p.joints
      const scope=g.group==='sniper',up=ramp(.32,-.54,p.e)
      const back=(scope?6:4.4)*ramp(.66,-.16,p.e)*(1-p.work)
      const eyeX=J.hd[0]+9.94*cos(p.hr)+4.97*sin(p.hr)
      const eyeY=J.hd[1]+9.94*sin(p.hr)-4.97*cos(p.hr)
      const height=(J.sight[1]-eyeY)*cos(p.e)-(J.sight[0]-eyeX)*sin(p.e)
      const lift=p.supported?0:Math.min(Math.max(0,17.4-height),
        (2.5+5.6*up)*ramp(.42,-.12,p.e)*(1-p.work))
      const dx=-back*cos(p.e)+lift*sin(p.e),dy=-back*sin(p.e)-lift*cos(p.e)
      J.hd[0]+=dx;J.hd[1]+=dy;p.nx+=dx;p.ny+=dy
}
function action(rig,reload){
  const g=rig.config,t=rig.t
  if(!reload&&!g.boltTimes){
    standard.action(rig,false)
    rig.pull=g.crank?0:rig.rec*g.action[2]
    rig.whole=!rig.pull
    return
  }
  rig.depth=1
  if(g.boltTimes){
    const [touch,lift,open,grasp,shut,down,end]=reload?g.boltTimes:cycleTimes
    const auto=g.autoOpen&&reload
    rig.pull=g.action[2]*ramp(lift,open,t)*ramp(shut,grasp,t)
    rig.turnAngle=1.46*ramp(touch,lift,t)*ramp(down,shut,t)
    rig.whole=t<touch||t>=down||t===0
    const [x,y]=lever(rig,g.knob)
    rig.joints.socket[0]=x;rig.joints.socket[1]=y
    rig.eject('case',...g.eject,open-.014,124,-74,g.autoOpen?1.7:1,16)

    if(!auto)rig.move(.012,touch,x,y,'ball',rig.e-.15)
    if(reload){
      if(g.clips)chargers(rig,open,grasp)
      else if(g.feeds)cartridges(rig,open,grasp)
      else if(g.autoOpen)largeRound(rig,grasp)
      else exchange(rig,open,grasp)
    }
    rig.returnGrip(down,end)
    // 大俯角后拉到肩窝时翻腕，给折回的肘部留出距离。
    if(g.boltWrist){
      const near=Math.hypot(x-rig.joints.H[0],y-rig.joints.H[1])
      rig.ha-=g.boltWrist*ramp(.14,.6,rig.e)*ramp(.5,1,rig.pull/g.action[2])*ramp(17,0,near)
    }
    if(t>=touch&&t<down&&rig.hand==='ball'&&(!reload||t>=grasp||(!auto&&t<=open)))
      rig.contact=[rig.gun+'_handle',...g.knob]
  }else{
    exchange(rig,.008)
  }
}
// 钢杆、球心、手腕和摇柄都绕原画同一轴心转。
function lever(rig,[x,y]){
  const [u,v]=rig.config.action,a=rig.e+rig.turnAngle
  const dx=(x-u)*rig.q*rig.foreshorten,dy=(y-v)*rig.q
  return [rig.gx(u-rig.pull,v)+cos(a)*dx-sin(a)*dy,
          rig.gy(u-rig.pull,v)+sin(a)*dx+cos(a)*dy]
}
function exchange(rig,start,boltAt){
  const g=rig.config,t=rig.t
  const [latch,unlock,out,stow,take,align,hook,lock,handle,rear,home,end]=g.times
  const [x,y]=g.port,[dx,dy]=g.travel,[hx,hy]=g.hold
  const drop=!!g.boltRelease,side=g.reload==='side',top=g.reload==='top'
  const old=t<(stow+take)/2
  const bag=old?ramp(out,stow,t):ramp(align,take,t)
  const swing=blend(unlock,out,.43)
  const free=old?ramp(g.rock?swing:unlock,out,t):ramp(hook,align,t)
  const rock=old?ramp(unlock,swing,t):ramp(lock,hook,t)
  const slide=g.rock?free:old?free:ramp(lock,align,t)
  // 后扳式以弹匣前唇作轴。前唇贴到槽口后只转动，不再平移。
  const lean=(g.rock||0)*rock-(g.cant||0)*free
  const angle=blend(rig.e+lean,top?-.36:side?.12:g.rear?.28:.48,bag)
  const sx=rig.q*blend(rig.foreshorten,1,bag)*(1+(side?.21*free:0))*(1-(g.cant||0)*free)
  const sy=rig.q*(1+(side?.21*free:0))
  const ca=cos(angle),sa=sin(angle),ux=hx*sx*ca-hy*sy*sa,uy=hx*sx*sa+hy*sy*ca
  box(rig,x+dx*slide,y+dy*slide,hx,hy,sx,sy,angle,bag,g.rear?-2:top?10:4,top?-3:g.rear?3:5)
  const X=rig.boxX,Y=rig.boxY
  rig.reach(start,latch,...g.button,'button',rig.e-.12)
  if(drop){
    rig.eject(g.item,x+hx,y+hy,unlock,28,14,1,4.5,x+hx,y+hy)
    rig.move(unlock+.009,stow,rig.waistX,rig.waistY,'mag',.48)
  }
  const heldFrom=drop?stow:unlock
  if(drop){
    if(t>=stow)rig.target(X,Y,'mag',angle)
  }else rig.move(latch+.009,heldFrom,X,Y,'mag',angle)
  if(t>=heldFrom&&t<=lock)rig.contact=[g.item,x+hx,y+hy]
  if(!g.boltTimes)rig.whole=t<(drop?unlock:latch+.009)||t>=home
  if((!drop||t>=stow)&&t>=latch+.009&&t<=lock+.01){
    rig.magazine={x:X-ux,y:Y-uy,angle,sx,sy,bag}
  }
  if(g.brace){
    // 远手在重匣前下角托底。交替取匣时先回护木，再托起新匣。
    const f=old?ramp(start,unlock,t)*ramp(stow,out,t):ramp(take,align,t)*ramp(handle,lock,t)
    const a=(g.brace[0]-x)*sx,b=(g.brace[1]-y)*sy,F=rig.joints.F
    F[0]=blend(F[0],X-ux+a*ca-b*sa,f);F[1]=blend(F[1],Y-uy+a*sa+b*ca,f)
    rig.farA=blend(rig.e,angle,f)
    if(f===1)rig.bracing=g.brace
  }
  if(boltAt){
    rig.move(lock+.01,boltAt,...rig.joints.socket,'ball',rig.e-.15)
    return
  }
  const [u,v,stroke]=g.action
  if(drop){
    const [a,b]=g.slap
    rig.reach(lock+.005,.726,x+a,y+b+4,'slap')
    rig.reach(.728,.758,x+a,y+b,'slap')
    rig.reach(.773,.798,x+a,y+b+2,'slap')
    rig.reach(.8,handle,...g.boltRelease,'button')
    rig.pull=stroke*ramp(home,rear,t)
  }else if(g.crank){
    rig.turnAngle=2*PI*ramp(handle,rear,t)
    rig.move(lock+.01,handle,...lever(rig,g.crank),'handle',rig.e+.24*sin(rig.turnAngle))
  }else{
    // 越过机匣摸左柄，右柄直接从匣后抬手。到后止点后让簧送回。
    const pause=rear+(home-rear)*.16
    rig.pull=stroke*ramp(handle,rear,t)*ramp(home,pause,t)
    let a=lock+.01
    if(g.left||g.rear){
      const via=blend(a,handle,.46)
      rig.reach(a,via,u-4,v-3.4,'rest',rig.e-.6)
      a=via
    }
    rig.reach(a,handle,u-rig.pull,v,'handle',rig.e+(g.left?-.48:-.09))
  }
  if(!drop&&t>=handle&&t<=rear)rig.contact=[rig.gun+'_handle',...(g.crank||[u,v])]
  rig.returnGrip(home,end)
}

function chargers(rig,open,grasp){
  const g=rig.config,t=rig.t,[x,y]=g.port
  const second=t>=.479
  const [take,align,seat,push,finish,release]=second?
    [.536,.598,.623,.635,.721,.76]:[.24,.312,.342,.353,.431,.467]
  rig.move(open,take,rig.waistX,rig.waistY,'clip',.39)
  const up=ramp(take,align,t),into=ramp(align,seat,t)
  const a=blend(.39,rig.e-.21,up)+.21*into+.43*sin(PI*up)
  const n=g.capacity,h=g.stack
  const u=Math.max(0,Math.min(n,n*(t-push)/(finish-push)))
  const pressed=Math.floor(u)+ramp(0,.76,u%1)
  const rise=h*(1-pressed/n)
  const X=blend(rig.waistX,rig.gx(x+4*(1-into),y-rise-2*(1-into)),up)
  const Y=blend(rig.waistY,rig.gy(x+4*(1-into),y-rise-2*(1-into)),up)
  if(t>=take){
    rig.target(X,Y,t>=push?'press':'clip',a)
    rig.reach(finish,release,x-2.9,y-7,'clip',rig.e-.28)
    if(!second)rig.move(release,.536,rig.waistX,rig.waistY,'clip',.39)
  }
  if(t>=.479&&t<.536){
    rig.target(rig.gx(x-2.9,y-7),rig.gy(x-2.9,y-7),'clip',rig.e-.28)
    rig.move(.467,.536,rig.waistX,rig.waistY,'clip',.39)
  }
  if(t>=take&&t<release){
    rig.ammo={X,Y,a,rise,up,into,pressed}
    if(t<=seat)rig.contact=[g.round,0,-h/(2*n)]
  }
  rig.eject(g.rail,x-2.9,y,.467,98,-83,1,14)
  rig.eject('leef_rail',x-2.9,y,.76,122,-67,1,18)
  rig.move(.76,grasp,...rig.joints.socket,'ball',rig.e-.15)
}
function cartridges(rig,open,grasp){
  const g=rig.config,t=rig.t,A=g.feeds,[x,y]=g.port
  rig.move(open,A[0],rig.waistX,rig.waistY,'shell',-.63)
  if(t<A[0])return
  let i=0
  while(i<A.length-2&&t>=A[i+1])i++
  const u=(t-A[i])/(A[i+1]-A[i])
  const up=ramp(.04,.46,u),seat=ramp(.48,.72,u),back=ramp(.747,1,u)
  // 从镜座侧面平送，压弹时弹底贴掌，弹身按机匣上沿裁切。
  const a=blend(-.63,rig.e,up),hx=x+g.hold[0]-1.5*(1-seat),hy=y-2.2+seat*3.2
  const X=blend(rig.waistX,rig.gx(hx,hy),up),Y=blend(rig.waistY,rig.gy(hx,hy),up)
  rig.target(X,Y,seat>.1?'press':'shell',a)
  if(u>.04&&u<.721){
    rig.ammo={X,Y,a,up,seat}
    if(seat<.5)rig.contact=[g.item,...g.hold]
  }
  if(i===A.length-2)rig.move(A[i]+.747*(A[i+1]-A[i]),grasp,...rig.joints.socket,'ball',rig.e-.15)
  else rig.target(blend(X,rig.waistX,back),blend(Y,rig.waistY,back),
    seat>.1&&back<.3?'press':'shell',blend(a,-.63,back))
}
function largeRound(rig,grasp){
  const t=rig.t,g=rig.config,[x,y]=g.port
  const up=ramp(.272,.475,t),feed=ramp(.494,.619,t)
  const X=blend(rig.waistX,rig.gx(x-13+feed*13,y),up)
  const Y=blend(rig.waistY,rig.gy(x-13+feed*13,y),up)-4*sin(PI*up)
  const a=blend(-.89,rig.e,up)
  rig.move(.065,.253,X,Y,'shell',a)
  if(t>=.262&&t<.622){
    rig.ammo={X,Y,a,up,feed}
    if(feed<.62)rig.contact=[g.item,...g.hold]
  }
  rig.move(.626,grasp,...rig.joints.socket,'ball',rig.e-.15)
}
function fixedParts(rig,reload,cycle){

  if(rig.whole&&!rig.missing)return
  const g=rig.config

  if(g.boltBody)rig.gunPart(rig.gun+'_bolt',-rig.pull,0)
  else if(g.knob&&rig.pull>0){
    // 没有单画栓体的旧图，只在后拉时露出从机匣里退出的钢杆。
    const [x,y]=g.action
    const m=rig.gunPart('sniper_shaft',x-rig.pull,y)
    m.cut(rig.gx(x,y),rig.gy(x,y),cos(rig.e),sin(rig.e))
  }
  if(g.times&&!rig.missing&&!rig.magazine&&!(g.boltRelease&&reload&&rig.t<g.times[3]))rig.gunPart(g.item)
  if(rig.hand!=='ball'&&rig.hand!=='handle')drawHandle(rig)
}
function drawHandle(rig){
  const [x,y]=rig.config.action,k=rig.gun+'_handle'
  const m=rig.flat(k,rig.gx(x-rig.pull,y),rig.gy(x-rig.pull,y),
    rig.e+rig.turnAngle,rig.q*rig.foreshorten,x,y,k,1,rig.q)
  m.weapon=true
}
function hardware(rig,reload,cycle){

  if(rig.whole)return
  const g=rig.config,[x,y]=g.port,m=rig.magazine,q=rig.q
  if(rig.hand==='ball'||rig.hand==='handle')drawHandle(rig)
  if(m){
    const box=rig.flat(g.item,m.x,m.y,m.angle,m.sx,x,y,g.item,1,m.sy)
    if(g.brace){
      // 远手的拇指在匣后，四指扣在匣前。近手的四指仍压在最外层。
      const i=rig.meshes.indexOf(rig.pool.f_stock)
      rig.meshes.copyWithin(i,i+1,rig.count)
      rig.meshes[rig.count-1]=rig.pool.f_stock
    }
    if(m.bag>.76)box.cut(rig.waistX,rig.waistY+blend(22,-11,ramp(.76,1,m.bag)),0,1)
  }
  if(!rig.ammo)return
  const {X,Y,a,up,into,rise,feed,seat}=rig.ammo,c=cos(a),s=sin(a)
  const edge=(part,limit)=>{
    if(up<.3)part.cut(rig.waistX,rig.waistY+blend(-10,22,up/.3),0,1)
    if(limit)part.cut(rig.gx(x,y),rig.gy(x,y),-sin(rig.e),cos(rig.e))
  }
  if(g.clips){
    const rail=rig.flat(g.rail,blend(X-q*(2.9*c+g.stack*s),rig.gx(x-2.9,y),into),
      blend(Y+q*(g.stack*c-2.9*s),rig.gy(x-2.9,y),into),a,q)
    edge(rail,false)
    for(let i=0;i<g.capacity;i++){
      const h=(i+.5)*g.stack/g.capacity
      if(h>rise+.94)break
      edge(rig.flat(g.round,X-s*h*q,Y+c*h*q,a,q,0,0,'leefRound'+i),into>.98)
    }
  }else{
    const round=rig.flat(g.item,X,Y,a,q,...g.hold)
    edge(round,seat>0)
    if(feed>0)round.cut(rig.gx(x,y),rig.gy(x,y),c,s)
  }
}
function held(p){
  const g=p.config
  if(p.magazine&&p.contact?.[0]===g.item)return g.item
  if(p.ammo)return g.rail||g.item
  return null
}
export const long={held,action,adjust,fixedParts,hardware,receiver:p=>p.config.layer+(p.whole&&!p.missing?'_closed':'')}
