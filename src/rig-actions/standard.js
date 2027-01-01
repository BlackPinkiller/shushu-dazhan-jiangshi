import {sin,cos,atan2,sqrt,PI,abs,min,max,rad,clamp,mix,step,curves,key,len,link,box,feed} from './math.js'
const beltIDs=Array.from({length:48},(_,i)=>'belt'+i)
const boxSeat=[0,0,.606,0,.682,1.045,.709,1]
function action(rig,reload){
  const t=rig.t,g=rig.config,e=rig.e,q=rig.q,[ax,ay,stroke]=g.action,[px,py]=g.port
  rig.depth=1
  if(g.fire==='pump'){
    rig.pump=stroke*(reload?step(.827,.895,t)*step(.98,.913,t):step(.16,.44,t)*step(.82,.55,t))
    link(rig.joints.F,rig.gx(g.support[0]-rig.pump,g.support[1]),rig.gy(g.support[0]-rig.pump,g.support[1]))
    if(!reload)rig.eject(g.caseItem||'shotShell',...g.eject,.403,...(g.caseVelocity||[134,-88]),.88,15)
  }
  if(!reload&&g.fire!=='bolt'){
    if(g.fire==='auto'||g.fire==='semi')rig.eject('case',g.eject[0],g.eject[1],.049,153,-83,.77,17)
    return
  }
  if(g.fire==='bolt'){
    const lift=reload?key(t,curves.loadLift):
      key(t,curves.boltLift)
    const pull=reload?key(t,curves.loadPull):
      key(t,curves.boltPull)
    rig.boltX=ax-stroke*pull;rig.boltA=e+.64+PI*.5*lift
    const x=rig.gx(rig.boltX,ay)-g.ball*q*sin(rig.boltA),y=rig.gy(rig.boltX,ay)+g.ball*q*cos(rig.boltA)
    link(rig.joints.socket,x,y)
    rig.move(reload?.018:.043,reload?.066:.132,x,y,'ball',e-.16)
    rig.eject('case',g.eject[0],g.eject[1],reload?.182:.38,154,-72,.82,19)
    if(!reload){rig.returnGrip(.854,.965);return}
  }
  if(g.reload==='belt'){
    const [cx,cy,lever]=g.cover
    rig.cover=key(t,curves.lidAngle)
    const lidAngle=e+rig.cover
    const grab=q*(lever-4*step(.12,.84,e))
    const x=rig.gx(cx,cy)-grab*cos(lidAngle),y=rig.gy(cx,cy)-grab*sin(lidAngle)
    rig.move(.03,.098,x,y,'lid',-.36)
    rig.move(.24,.284,rig.gx(px-4,py+7.6),rig.gy(px-4,py+7.6),'feed',-.28)
    rig.move(.284,.364,rig.waistX,rig.waistY,'feed',.48)
    const lift=step(.377,.502,t),seat=step(.51,.573,t)
    rig.feedX=mix(rig.waistX,rig.gx(px-2,py-5.4),lift)+mix(0,rig.gx(px,py)-rig.gx(px-2,py-5.4),seat)
    rig.feedY=mix(rig.waistY,rig.gy(px-2,py-5.4),lift)+mix(0,rig.gy(px,py)-rig.gy(px-2,py-5.4),seat)
    rig.move(.364,.377,rig.feedX,rig.feedY,'feed',mix(.48,-.21,lift))
    rig.move(.579,.625,x,y,'lid',-.36)
    rig.handle=ax+(key(t,curves.chargingHandle)-10)*stroke/11
    rig.reach(.727,.774,rig.handle,ay,'handle')
    rig.returnGrip(.92,.988)
    return
  }
  if(g.reload==='bottom')return bottom(rig,g)
  if(['top','side','pan','drum'].includes(g.reload))return replaceBox(rig,g)
  if(g.reload==='tube'||g.reload==='revolver')return insertRounds(rig,g)
  if(g.reload==='break'||g.reload==='single')return breech(rig,g)
  const pistol=!g.stock,block=g.reload==='block',bolt=g.fire==='bolt',start=bolt?.347:.291
  if(block)rig.eject('empty',g.eject[0],g.eject[1],.038,150,-120,.55,17,0,2.5)
  rig.move(bolt?.223:.121,start,rig.waistX,rig.waistY,'clip',.35)
  const u=step(start+.014,.465,t),v=step(.472,.514,t)
  const x=px,h=g.stack
  const mouth=py
  rig.port=x;rig.rim=mouth;rig.height=h
  const total=g.capacity,press=clamp((t-.535)/.131)*total
  rig.pressed=block?step(.53,.635,t):(Math.floor(press)+step(0,.74,press%1))/total
  const lift=h*(1-rig.pressed)
  // 提夹先让底端朝腰侧收，越过枪身后再立直，避免在侧视图中像是插了两次。
  rig.loadA=mix(.35,e-.15,u)+.15*v+(pistol?.72:.48)*sin(PI*u)*(1-.85*max(0,rig.pace))
  const top=mouth-lift
  rig.loadX=mix(mix(rig.waistX,rig.gx(x+6,mouth-h-2),u),rig.gx(x,top),v)
  rig.loadY=mix(mix(rig.waistY,rig.gy(x+6,mouth-h-2),u),rig.gy(x,top),v)
  rig.move(start,start+.014,rig.loadX,rig.loadY,'clip',rig.loadA)
  rig.move(.51,.532,rig.loadX+.36,rig.loadY,block?'guard':'press',e+.08)
  if(block&&t>=.51&&t<.699){
    rig.guard=lift*q*step(.51,.533,t)*step(.699,.65,t)
    // 整个按压阶段使用同一组掌根网格，避免切握法时压到前一个缓冲。
    if(rig.guard>0)rig.hand='guard'
  }
  if(bolt){
    const knob=rig.joints.socket
    rig.move(.676,.729,knob[0],knob[1],'ball',e-.16)
    rig.returnGrip(.909,.992)
  }else{
    rig.reach(block?.658:.675,block?.701:.727,x-5,mouth-4,'handle',e-.27)
    rig.returnGrip(.793,.935)
  }
  if(!block)rig.eject(g.rail,x-2.9,mouth,pistol?.733:.764,133,-78,1,15)
}
function uncover(rig,m,start){
  const u=step(start,start+.042,rig.t)
  if(u<1)m.cut(rig.waistX+13-37*u,rig.waistY,-1,0)
}
function bottom(rig,g){
  const [x,y]=g.port,[u0,v0]=g.hold,[dx,dy]=g.travel,[sx,sy]=g.slap,t=rig.t,q=rig.q
  rig.reach(.073,.14,g.button[0],g.button[1],'button')
  rig.eject(g.item,x,y,.155,25,14,1,4.4,x,y)
  rig.move(.196,.315,rig.waistX,rig.waistY,'mag',.4)
  const u=step(.33,.485,t),v=step(.505,.562,t),w=key(t,curves.seatMag)
  rig.magX=mix(mix(rig.waistX,rig.gx(x-dy*(1-.75*max(0,rig.pace)),y+dy),u),rig.gx(x+dx,y+dy),v)+w*(rig.gx(x,y)-rig.gx(x+dx,y+dy))
  rig.magY=mix(mix(rig.waistY,rig.gy(x-dy*(1-.75*max(0,rig.pace)),y+dy),u),rig.gy(x+dx,y+dy),v)+w*(rig.gy(x,y)-rig.gy(x+dx,y+dy))
  rig.magA=mix(.4,.62,u)+v*(rig.e-.62)
  const grip=u0*mix(1,rig.foreshorten,v)
  const X=rig.magX+q*(grip*cos(rig.magA)-v0*sin(rig.magA)),Y=rig.magY+q*(grip*sin(rig.magA)+v0*cos(rig.magA))
  rig.move(.315,.335,X,Y,'mag',rig.magA)
  rig.reach(.666,.724,x+sx,y+dy,'slap')
  rig.reach(.73,.752,x+sx,y+sy,'slap')
  rig.reach(.776,.81,x,y+sy+1.8,'slap')
  rig.reach(.81,.854,g.boltRelease[0],g.boltRelease[1],'button')
  rig.returnGrip(.89,.978)
}
function replaceBox(rig,g){
  const t=rig.t,[x,y]=g.port,[hx,hy]=g.hold,[dx,dy]=g.travel
  const side=g.reload==='side',pan=g.reload==='pan',old=t<.385
  // 先沿接口抽出，再送回袋内。交换点在袋内，两个方向共用同一条接触轨迹。
  const free=old?step(.138,.219,t):1-key(t,boxSeat)
  const bag=old?step(.225,.355,t):step(.589,.42,t)
  const bx=x+dx*free,by=y+dy*free
  const slope=pan?-.91:side?.18:.51
  rig.magA=mix(rig.e,slope,bag)+.21*sin(PI*bag)*(1-max(0,rig.pace))
  rig.toolScale=side?1+.22*free:1
  rig.toolK=1
  const scale=rig.q*rig.toolScale
  box(rig,bx,by,hx,hy,scale*rig.foreshorten,scale,rig.e,bag,pan?13:7,0)
  const X=rig.boxX,Y=rig.boxY
  const along=hx*mix(rig.foreshorten,1,bag)
  rig.magX=X-scale*(along*cos(rig.magA)-hy*sin(rig.magA))
  rig.magY=Y-scale*(along*sin(rig.magA)+hy*cos(rig.magA))
  rig.atWaist=bag;rig.oldTool=old
  rig.move(.042,.125,X,Y,pan?'feed':'mag',rig.magA)
  rig.reach(.717,.779,g.action[0],g.action[1],'handle')
  rig.handle=g.action[0]-g.action[2]*step(.78,.845,t)*step(.925,.86,t)
  rig.reach(.779,.782,rig.handle,g.action[1],'handle')
  rig.returnGrip(.931,.99)
}
function insertRounds(rig,g){
  const t=rig.t,cylinder=g.reload==='revolver',N=g.capacity
  const index=min(N-1,Math.floor(clamp((t-.137)/.661)*N))
  const u=clamp((t-.137)/.661*N-index)
  const f=cylinder?2*PI*index/N:0,[x,y]=g.port
  const X=x+(cylinder?2.8*cos(f):0),Y=y+(cylinder?2.8*sin(f):0)
  rig.partA=cylinder?step(.03,.14,t)*step(.91,.81,t):0
  feed(rig,u)
  const up=rig.feedUp,push=rig.lock,back=rig.feedBack
  const lift=Y+(g.topFeed?-6:3)*(1-push)
  const ax=rig.gx(X-5+push*6,lift),ay=rig.gy(X-5+push*6,lift)
  rig.toolX=mix(rig.waistX,ax,up);rig.toolY=mix(rig.waistY,ay,up)
  rig.toolA=mix(-.69,rig.e,up)
  rig.toolK=u>.04&&u<.74?1:0
  rig.atWaist=1-up;rig.lock=push
  rig.move(.015,.132,mix(rig.toolX,rig.waistX,back),mix(rig.toolY,rig.waistY,back),push>.52?'press':'shell',mix(rig.toolA,-.64,back))
  rig.returnGrip(.799,.881)
}
function breech(rig,g){
  const t=rig.t,[x,y]=g.port,hinged=g.reload==='break'
  const [hx,hy,angle]=g.hinge||[x,y,0]
  rig.partA=angle*step(.07,.195,t)*step(.842,.71,t)
  const c=cos(rig.partA),s=sin(rig.partA)
  const X=hx+c*(x-hx)-s*(y-hy),Y=hy+s*(x-hx)+c*(y-hy)
  if(hinged){
    const fx=g.support[0]-hx,fy=g.support[1]-hy
    link(rig.joints.F,rig.gx(hx+c*fx-s*fy,hy+s*fx+c*fy),rig.gy(hx+c*fx-s*fy,hy+s*fx+c*fy))
    rig.farA=rig.e+rig.partA
    const mx=g.muzzle[0]-hx,my=g.muzzle[1]-hy
    link(rig.joints.muzzle,rig.gx(hx+c*mx-s*my,hy+s*mx+c*my),rig.gy(hx+c*mx-s*my,hy+s*mx+c*my))
  }
  const raise=step(.339,.516,t),push=step(.548,.662,t)
  rig.lock=push;rig.toolK=t>.307&&t<.69?1:0;rig.toolA=mix(-.91,rig.e+rig.partA,raise)
  const gap=((g.gap||11.2)-1)*(1-push)
  rig.toolX=mix(rig.reserve?.[0]??rig.waistX,rig.gx(X,Y)-gap*cos(rig.toolA),raise)
  rig.toolY=mix(rig.reserve?.[1]??rig.waistY,rig.gy(X,Y)-gap*sin(rig.toolA),raise)
  if(g.fire!=='bolt')rig.reach(.014,.066,g.action[0],g.action[1],'button')
  rig.move(g.fire==='bolt'?.22:.194,.316,rig.toolX,rig.toolY,'shell',rig.toolA)
  if(g.fire==='bolt'){
    rig.move(.681,.729,rig.joints.socket[0],rig.joints.socket[1],'ball',rig.e-.16)
    rig.returnGrip(.909,.992)
  }else{
    rig.reach(.689,.756,X,Y,'slap')
    rig.returnGrip(.83,.94)
  }
  if(hinged)rig.eject('case',hx+cos(angle)*(x-hx)-sin(angle)*(y-hy),hy+sin(angle)*(x-hx)+cos(angle)*(y-hy),.199,124,-84,1.5,14)
  else if(g.fire!=='bolt')rig.eject('case',g.eject[0],g.eject[1],.201,124,-84,1.18,14)
}
function fixedParts(rig,reload,cycle){
  const g=rig.config,t=rig.t,[x,y,stroke]=g.action
  if(g.fire==='pump'){
    rig.gunPart(g.pump,-rig.pump,0)
    rig.gunPart('slide',x-rig.pump,y)
  }else if(g.reload==='break'){
    const [u,v]=g.hinge
    rig.barrel=rig.gunPart(g.barrel,u,v,u,v,rig.partA);rig.barrel.receiver=true
  }else if(g.reload==='bottom'){
    rig.gunPart('catch',g.button[0],g.button[1])
    rig.gunPart('slide',x-stroke*(reload?step(.888,.856,t):rig.rec),y)
  }else if(g.reload==='single'&&g.fire!=='bolt'){
    rig.gunPart('slide',x-stroke*(reload?step(.065,.18,t)*step(.826,.735,t):rig.rec),y)
  }else if(g.reload==='revolver'){
    rig.gunPart(g.cylinder,x,y+5*rig.partA,x,y,reload?PI*2*clamp((t-.137)/.661):0)
  }
}
function hardware(rig,reload,cycle){
  const g=rig.config,t=rig.t,q=rig.q,e=rig.e,[ax,ay,stroke]=g.action
  const [px,py]=g.port
  if(g.fire==='bolt'){
    const a=reload||cycle?rig.boltA:e+.64,b=reload||cycle?rig.boltX:ax
    rig.gunPart('chamber',px,ay)
    rig.gunPart('slide',b+2,ay)
    rig.gunPart('knob',b,ay,0,0,a-e)
  }
  if(g.reload==='bottom'){
    if(!reload||t<.155)rig.gunPart(g.item)
    else if(t>=.312){const m=rig.flat(g.item,rig.magX,rig.magY,rig.magA,q*mix(1,rig.foreshorten,step(.505,.562,t)),px,py,g.item,1,q);m.loose=t<.666;uncover(rig,m,.312)}
    return
  }
  if(g.reload==='belt'){
    if(!reload||t>.35)belt(rig,reload)
    const [x,y]=g.cover
    rig.gunPart(g.lid,x,y,x,y,reload?rig.cover:0)
    rig.gunPart('slide',reload?rig.handle:ax-rig.rec*stroke,ay)
    return
  }
  if(g.reload==='top'||g.reload==='side'||g.reload==='pan'||g.reload==='drum'){
    if(!reload)rig.gunPart(g.item)
    else{
      const s=q*rig.toolScale
      const part=rig.flat(g.item,rig.magX,rig.magY,rig.magA,s*mix(rig.foreshorten,1,rig.atWaist),px,py,g.item,1,s)
      part.loose=t>.138&&t<.677
      if(t>.322&&t<.457){
        const take=rig.oldTool?step(.38,.322,t):step(.397,.457,t)
        const angle=rig.magA+(g.reload==='pan'?0:-PI/2)
        const dx=cos(angle),dy=sin(angle),edge=take*(g.reload==='pan'?39:27)-5
        part.cut(rig.joints.H[0]+dx*edge,rig.joints.H[1]+dy*edge,dx,dy)
      }
    }
    rig.gunPart('slide',reload?rig.handle:ax-rig.rec*stroke,ay)
    return
  }
  if(g.reload==='tube'||g.reload==='revolver'||g.reload==='break'||g.reload==='single'){
    if(rig.toolK){
      const part=rig.flat(g.item,rig.toolX,rig.toolY,rig.toolA,q,g.hold?.[0]||0,g.hold?.[1]||0,'payload_'+g.item)
      part.loose=true
      if(rig.lock>0){
        const c=cos(rig.toolA),s=sin(rig.toolA),h=(1-rig.lock)*8-8*rig.lock
        part.cut(rig.toolX+h*c,rig.toolY+h*s,c,s)
      }
    }
    return
  }
  const block=g.reload==='block'
  if(g.fire!=='bolt'){
    const open=reload?step(0,.044,t)*step(block?.751:.791,block?.704:.745,t):rig.rec
    rig.gunPart('slide',ax-stroke*open,ay)
    if(block)rig.gunPart('catch',ax+3.5-stroke*open,ay-1.05,0,0,0,1.38)
  }
  const start=g.fire==='bolt'?.347:.291
  if(!reload||t<start)return
  const c=cos(rig.loadA),s=sin(rig.loadA),x=rig.loadX,y=rig.loadY
  const port=rig.port,h=rig.height,lip=rig.rim
  if(block){
    if(t<.65){
      const m=rig.flat(g.item,x,y,rig.loadA,.82,0,-1)
      m.loose=t<.52
      if(t>.49)m.cut(rig.gx(port,lip),rig.gy(port,lip),-sin(e),cos(e))
      else uncover(rig,m,start)
    }
    return
  }
  // 桥夹坐在弹口，弹列每下移一格就被机匣截掉一发，空夹仍留在原处。
  const n=g.capacity,unit=g.roundScale||1
  const u=step(.472,.514,t),seatX=rig.gx(port-2.9,lip),seatY=rig.gy(port-2.9,lip)
  if(t<(g.fire==='bolt'?.764:.733)){
    const rail=rig.flat(g.rail,mix(x+q*(-2.9*c-h*s),seatX,u),mix(y+q*(-2.9*s+h*c),seatY,u),rig.loadA,q)
    rail.loose=t<.514
    uncover(rig,rail,start)
  }
  for(let i=0;i<n;i++){
    const l=(i+.5)*h/n
    if(l>h*(1-rig.pressed)+.8)break
    const m=rig.flat(g.round,x-s*l*q,y+c*l*q,rig.loadA,q*unit,0,0,g.round+'#'+i)
    m.loose=t<.514
    if(t>=.51)m.cut(rig.gx(port,lip),rig.gy(port,lip),-sin(e),cos(e))
    else uncover(rig,m,start)
  }
}
function belt(rig,reload){
  const t=rig.t,e=rig.e,q=rig.q
  let x=reload?rig.feedX:rig.gx(rig.config.port[0],rig.config.port[1]),y=reload?rig.feedY:rig.gy(rig.config.port[0],rig.config.port[1])
  // 等长节链自上而下传播摆动，进料端先到位，悬垂端迟几拍。
  const count=min(beltIDs.length,rig.config.links||16),out=reload?count*step(.364,.471,t):count
  for(let i=0;i<out;i++){
    const a=(reload?step(.61+i*.013,.53+i*.013,t)*sin(29*t-.33*i)*(.23+i*.022):0)
    const settle=reload?step(.487+i*.012,.566+i*.012,t):1
    // 前三节压向供弹口，后几节保持自然下垂，摆动逐段衰减。
    const tilt=a+settle*(.11+.08*sin(i*.64)-.94*step(3,0,i)-1.15*step(8,16,i)-.43*e)
    const m=rig.flat(rig.config.item,x,y,tilt,q,0,0,beltIDs[i])
    m.loose=reload&&t<.573
    if(out-i<1)m.cut(x-3.6*q+7.2*q*(out-i),y,1,0)
    x-=1.82*q*sin(tilt);y+=1.82*q*cos(tilt)
  }
}
// 只在打断的一帧查询。已经推入弹膛的物件留在枪里。
function held(P){
  const g=P.config,t=P.t
  const carrying=({
    bottom:t>=.312&&t<.666,
    top:t>.138&&t<.686,pan:t>.138&&t<.686,side:t>.138&&t<.686,drum:t>.138&&t<.686,
    block:t>=.291&&t<.635,strip:t>=(g.fire==='bolt'?.347:.291)&&t<(g.fire==='bolt'?.764:.733),
    tube:P.toolK&&P.lock<.9,revolver:P.toolK&&P.lock<.9,
    single:P.toolK&&P.lock<.9,break:P.toolK&&P.lock<.9,belt:t>.364&&t<.573
  })[g.reload]
  return carrying?g.item||g.rail:null
}
export const standard={held,action,fixedParts,hardware,receiver:p=>p.config.layer}
