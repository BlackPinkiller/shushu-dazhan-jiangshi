import {createRig} from '../rig.js'
import {GUN} from '../arms.js'
import {MUZ} from '../muzzle.js'
import {SHX,SHY,RK} from '../base.js'
import {sin,cos,PI,step,clamp,mix,min,max} from './math.js'
import {begin,finish,tool,grip,hands,point,pulse,cycle,reloadTime} from './emplaced-rig.js'
import {pickupTurn} from './emplaced.js'
export {transitions} from './emplaced-rig.js'

// 传入 Hand 与炮位在画面上的真实相对位置，不把 SPOT 的 z 当作水平距离。
export function loaderMount(s,h,dir=1){
  const dz=s.z-h.z,k=RK*(s.sc||1)
  return [dir*(s.x-h.x+SHX*dz)/k,((h.h??0)-(s.y??0)-SHY*dz)/k]
}
export function handPhase(o,act,gun){
  if(o.t!=null)return clamp(o.t)
  const j=o.j??0,time=o.time??0,bias=o.offset??cycle((o.seed??0)*.618034)
  const loading=o.rl>0||o.rlk!=null
  if(act==='pour')return o.pour??0
  if(act==='stand')return cycle(.45*time+bias)
  if(act==='ldshell')return cycle((o.cyc??0)+.5*j)
  if(act==='ldbelt')return loading?reloadTime(o,gun):o.on&&!o.rest?cycle(5*time+bias):0
  if(loading)return o.rlk!=null||o.time==null?reloadTime(o,gun):cycle(.8*time+bias)
  return o.on?cycle(.42*time+bias+.5*j):.2
}
function boxName(p){return 'cBox'+(p.hat==='officer'?GUN[p.gun].hat:p.hat)}
function belt(p,o){
  const J=p.joints,t=p.t,swap=o.rl>0||o.rlk!=null||o.swap
  const u=swap?pulse(t,.015,.296,.406,.62):0
  const bounce=swap||o.rest?0:2.6*step(0,1,.5-.5*cos(t*2*PI))
  const present=swap?pulse(t,.43,.64,.68,.87):0
  p.hx=-9+2*present;p.hy=-13+3*u-3*present+.36*p.breath
  p.lean=.1+.63*u+.09*present;p.hr=.13+.54*u-.06*present
  p.nearX=-15
  const x=38+3*present,y=-8.6-29*present
  const box=tool(p,boxName(p),x,y,-.14*present,1.02)
  p.dxHead=-8-5*u
  const take=swap?pulse(t,.04,.3,.79,.947):0
  const end=o.beltEnd
  const X=end?p.gx(...end):J.port[0],Y=end?p.gy(...end):J.port[1]
  const track=swap?1-pulse(t,.01,.22,.64,.91):1
  const fed=swap?step(.63,.91,t):1
  const dx=X-x,dy=Y-(y-7)
  const n=min(22,max(10,Math.round(Math.hypot(baseX(p)-38,p.offsetY-47)/2.42)))
  const palm=Math.floor(.43*n),guide=Math.floor(.76*n)
  const grab=swap?pulse(t,.015,.29,.72,.95):0
  // 两手对应固定链节，链头总在进弹口，换箱先收回旧链再从箱口拉出新链。
  for(let i=0;i<=(end?n-1:n);i++){
    const v=i/n*(swap&&t>.3?fed:track),f=sin(PI*v)
    const b=tool(p,'cLink',x+dx*v-(9+.23*dx)*f+.4*bounce*f,y-7+dy*v+(4-bounce)*f,
      -.29+.57*v+p.e*v*v,1,0,0,'C_link'+i)
    b.alpha=track
    if(i===palm||i===guide)grip(p,i===guide,b,0,0,'feed',-.35-.22*v)
  }
  grip(p,false,box,-5,-9,'handle',.3,take)
  grip(p,true,box,5,-7,'stock',-.16,grab)
  if(swap&&t>.64){
    const a=pulse(t,.64,.81,.915,.984)
    const end=p.tools[p.ntools-1]
    grip(p,true,end,0,0,'feed',-.34,a)
  }
}
// 跨步只按静止炮座定，不能随 aim、rec 改变落脚点。
function baseX(p){
  const g=p.config,m=MUZ[p.gun]
  return (m.p?m.p[0]:0)+(g.port?.[0]??-25)+p.offsetX
}
// Hand 的两排相差几十个画笔单位的纵深。按投影路径分成短步，不拉长胳膊代替走近。
function approachStation(p,dx,dy,u){
  const steps=max(1,Math.ceil(Math.hypot(dx,dy)/32)),q=u*steps
  const done=min(steps-1,Math.floor(q)),phase=q-done
  const a=(done+step(0,.5,phase))/steps,b=(done+step(.5,1,phase))/steps
  p.shiftX=dx*(a+b)*.5;p.shiftY=dy*(a+b)*.5
  p.hx+=p.shiftX;p.hy+=p.shiftY
  p.nearX+=dx*b;p.farX+=dx*a
  const far=sin(PI*step(0,.5,phase)),near=sin(PI*step(.5,1,phase))
  p.farY+=a*dy-8*far;p.nearY+=b*dy-8*near
  p.footFA=.24*far;p.footA=.28*near
}
function shell(p){
  const g=p.config,J=p.joints,t=p.t
  const mortar=g.kind==='mort'||g.kind==='amos',k=g.weight??1
  const bend=pulse(t,.145,.251,.293,.389),up=step(.29,.455,t)
  const approach=step(.682,.806,t),push=step(.806,.898,t),give=pulse(t,.25,.29,.884,.946)
  const back=step(.915,1,t)
  const [px,py]=J.port
  // 普通迫击炮由射手接弹。后装炮直接沿膛线推入。
  const a=mortar?-1.12:p.e
  const X=g.kind==='mort'?p.ox-25:px,Y=g.kind==='mort'?p.oy-58:py
  const station=baseX(p),d=station>55?station-49:station<17?station-25:0
  p.hx=-4-6*bend+4*approach*(1-back);p.hy=-22+(7+4*(k-.8))*bend-4*approach*(1-back)
  p.lean=.09+.64*bend+.06*approach*(1-back)
  p.dxHead=-7-7*bend;p.hr=.1+.61*bend-.14*approach*(1-back)
  const travel=pulse(t,.46,.78,.907,1)
  approachStation(p,d,p.offsetY,travel)
  hands(p,25+19*bend+p.shiftX,-50+28*bend+p.shiftY)
  const face=pickupTurn(p,step(.035,.16,t),step(.348,.464,t),t>.29)
  const gap=mortar?0:(16-30*push)*k
  const x0=mix(mix(48,30,up)+p.shiftX,p.hx,face)
  const y0=mix(-28,-56,up)+p.shiftY
  const b=tool(p,mortar?'cBomb':'cRound',mix(x0,X-gap*cos(a),approach),
    mix(y0,Y-gap*sin(a),approach)-8*sin(PI*approach),
    mix(-1.37,a,step(.53,.8,t)),k)
  b.alpha=pulse(t,.225,.271,.885,.913)
  if(approach===1&&!mortar)b.cut=[X,Y,cos(a),sin(a)]
  grip(p,false,b,-6-(mortar?0:8*push),-1,'mag',-.23+.56*bend,give)
  grip(p,true,b,5,2,'stock',-.53+.94*bend,give*(mortar?1:step(.862,.81,t)))
}
// 四发夹的装填有时不到半秒。装填手先站到按夹的位置，手里预备好下一夹。
function readyClip(p,j){
  const [X,Y]=p.joints.port,t=p.t
  // 两人错开半拍。脚踩在炮座两边，不跟着炮管俯仰。
  const ground=p.offsetY-MUZ[p.gun].p[1]+p.config.port[1]
  approachStation(p,baseX(p)-38-14*j,ground+60+14*(j?1:-1),1)
  const lift=pulse(t,.03,.38,.83,1),push=step(.43,.79,t)
  const x=X-15*(1-lift),y=Y-10-12*lift+19*push*lift
  hands(p,X-15,Y-10)
  const b=tool(p,'cClip',x,y,p.e+PI/2,1.04)
  b.alpha=pulse(t,0,.14,.79,.89)
  b.cut=[X,Y,-sin(p.e),cos(p.e)]
  grip(p,false,b,-6-4*push,1,'press',-.48,step(1,.86,t))
  grip(p,true,b,4,3,'stock',-.52,step(.85,.74,t))
}
function supply(p,act){
  const J=p.joints,t=p.t,g=p.config,clip=act==='ldclip',mag=act==='ldmag'
  const [X,Y]=J.port,side=!(clip||mag),old=side&&t<.486
  const onGun=old?step(.459,.292,t):step(.618,.78,t)
  const lift=old?step(.443,.32,t):step(.45,.626,t)
  const bend=pulse(t,.272,.423,.498,.64)
  const approach=pulse(t,.556,.73,.87,1)
  const remove=old?step(.284,.359,t):1-step(.725,.844,t)
  const held=old?pulse(t,.08,.231,.441,.486):pulse(t,.405,.457,.837,.95)
  const angle=side?p.e:p.e-PI/2
  const c=cos(angle),s=sin(angle)
  const depth=side?-10-9*remove:-6+20*remove
  const x=X+c*depth,y=Y+s*depth
  // 先拆旧箱再换满箱。弹夹用掌根从上向下压，弹匣扶住侧壁落到底再拍实。
  const arm=old?step(.459,.21,t):approach
  const d=baseX(p)-min(60,max(30,baseX(p)-p.offsetX))
  p.lean=.11+.6*bend+.065*arm;p.hy=-21+8*bend-8*arm
  p.hx=-8-9*bend+5*arm;p.hr=.16+.55*bend-.3*arm+.38*p.e*arm
  p.dxHead=-8-6*bend-6*arm
  const meet=side?max(pulse(t,.02,.187,.312,.422),approach):approach
  approachStation(p,d,p.offsetY,meet)
  hands(p,25+14*bend+p.hx+6,-49+26*bend+p.shiftY)
  const bx=mix(40,35,lift)+p.hx+6
  const by=mix(-19,-58,lift)-9*sin(PI*lift)+p.shiftY
  const b=tool(p,side?boxName(p):clip?'cClip':'cMag',mix(bx,x,onGun),
    mix(by,y,onGun)-sin(PI*onGun)*(clip?23:mag?16:5),
    mix(.08,side?p.e:clip?p.e+PI/2:p.e,onGun),clip?1.04:1)
  b.alpha=old?step(.48,.45,t):pulse(t,.425,.47,.843,.894)
  if(clip&&onGun===1)b.cut=[X,Y,-c,-s]
  const press=step(.707,.8,t)
  const slap=mag?pulse(t,.8,.835,.847,.895):0
  grip(p,false,b,side?-6:clip?-6-4*press:-3,side?-5:clip?1:-1-11*press,
    side?'handle':clip?'press':slap>.45?'slap':'mag',mix(.49,-.56,lift)+.71*press,held)
  grip(p,true,b,side?6:clip?4:3,side?0:3,'stock',mix(.36,-.76,lift),held*(side?1:step(.844,.787,t)))

}
function wait(p){
  const t=p.t,f=PI*2*t,look=pulse(t,.2,.38,.5,.68),rub=pulse(t,.545,.658,.901,1)
  const weight=sin(f),w=3*weight+1.1*p.variation,stroke=sin(f*7+.42*p.variation)*rub
  p.hx=-5+w;p.hy=-22+1.75*weight-.53*p.breath
  p.lean=.04+.115*look+.037*weight;p.hr=.15-.22*look+.13*rub
  p.dxHead=6*look;p.dyHead=-5*look+.55*p.breath
  p.footA=-.14*pulse(t,.06,.15,.18,.26)
  p.footFA=-.13*pulse(t,.39,.47,.5,.58)
  point(p,false,21+w+3*stroke,-46+2*weight-9*rub-2*stroke,'rest',.42-.6*rub)
  point(p,true,29+w-6*rub-3*stroke,-50-8*rub+2*stroke,'rest',-.15+.5*rub)
}
// 远侧从上方送进弹口，近侧跨一步递到炮手身旁。不能拿进弹口的高度当作脚底。
function serve(p,o,act){
  const [dx,lift,stride]=o.spot,t=p.t,g=p.config,back=dx>0
  const clip=act==='ldclip',mag=act==='ldmag',round=act==='ldshell'
  const bomb=g.kind==='mort'||g.kind==='amos',quick=o.quick
  const bend=quick?0:pulse(t,.03,.21,.27,.49),reach=pulse(t,.39,.71,.84,1)
  const take=quick?1:pulse(t,.12,.25,.84,.98),push=step(.69,.84,t)
  p.hx=-7-5*bend+3*reach;p.hy=-22+9*bend-3*reach
  p.lean=.08+.56*bend+.08*reach;p.hr=.14+.48*bend+.18*reach
  p.dxHead=-6*bend
  approachStation(p,stride,0,reach)
  hands(p,25+9*bend+p.shiftX,-49+26*bend)
  const [px,py]=p.joints.port
  const X=back?-px:min(53+stride,p.offsetX-43),Y=back?min(-25,py-17):lift>0?-30:bomb?-65:-57
  const liftUp=quick?1:step(.25,.47,t)
  const x=mix(35+p.shiftX,X,reach),y=mix(mix(-19,-54,liftUp),Y-(back?12-12*push:0),reach)-10*sin(PI*reach)
  const name=round?bomb?'cBomb':'cRound':clip?'cClip':mag?'cMag':boxName(p)
  const a=round?bomb?-1.18:back?-p.e:p.e:clip?PI/2-p.e:back?-p.e:0
  const b=tool(p,name,x,y,mix(round?-1.28:0,a,reach),round?g.weight||1:1)
  b.alpha=quick?1-pulse(t,.81,.9,.93,1):pulse(t,.16,.25,.83,.92)
  grip(p,false,b,-6,-3,clip?'press':round||mag?'mag':'handle',.4*bend-.46*reach,take)
  grip(p,true,b,6,2,'stock',-.33+.5*bend,take)
}
function water(p,spot){
  const J=p.joints,t=p.t,up=pulse(t,.164,.428,.778,.945),tilt=pulse(t,.403,.57,.715,.822)
  const bend=pulse(t,.01,.139,.182,.35)+pulse(t,.8,.94,.95,1)
  p.hx=-4-6*bend;p.hy=-21+8*bend-9*up;p.hr=.18+.55*bend-.34*up;p.lean=.14+.68*bend
  p.dxHead=-6-6*bend
  const X=(spot?.[0]>0?-1:1)*p.gx(13,-5),Y=p.gy(13,-5),d=max(0,(MUZ[p.gun].p?.[0]??0)+p.offsetX-47)
  approachStation(p,spot?spot[2]:d,spot?0:p.offsetY,up)
  hands(p,24+21*bend+p.shiftX,-47+28*bend+p.shiftY)
  const angle=1.78*tilt
  const bx=spot?min(52+spot[2],max(20,X-12)):X-12,by=spot?max(-76,min(-34,Y-21)):Y-21
  const b=tool(p,'cPail',mix(40,bx,up),mix(-11,by,up)-3*sin(PI*up),angle)
  const take=pulse(t,.035,.124,.942,.997)
  grip(p,false,b,-5,8,'stock',-.3,take)
  grip(p,true,b,0,-19,'handle',-.75,take)
  const x=b.x+10*cos(angle)+9*sin(angle),y=b.y+10*sin(angle)-9*cos(angle)
  p.pour={lip:[x*p.yaw,y],target:[X*p.yaw,Y],flow:step(.66,.96,tilt),steam:p.hot*step(.4,.95,tilt)}
}
import {passRound} from './tank.js'
export function loader(r,o={},out){
  if(out&&(out===o.from||out===o.to))out=undefined
  if(o.from&&!(o.enter>0))return o.from
  if(o.to&&o.leave>=1)return o.to
  const gun=o.gun??o.g,hold=GUN[gun].hold,act=o.act??(o.pour!=null?'pour':o.rest&&hold!=='belt'?'stand':'ld'+hold)
  if(act==='turn')return (out??createRig(r)).frame({...o,gun:'c96',hat:o.who==='y'?'officer':o.hat??GUN[gun].hat,empty:true,act:'turn'})
  const p=begin(r,o,gun,act,handPhase(o,act,gun),out)
  p.loader=true;p.offsetX=o.mount?.[0]??0;p.offsetY=o.mount?.[1]??0
  if(p.config.kind==='tank'||p.config.kind==='station')return passRound(p,o,approachStation)
  // 近侧弹箱放在地上，踏步去递弹时留在取弹点，不随髋部平移。
  if(o.spot?.[1]<0)tool(p,boxName(p),36,-8,0,1,0,0,'C_reserve')
  if(p.config.provide?.(p,o,tool,grip,hands))return finish(p,o)
  if(p.config.strip&&act==='ldbelt')p.config.pass(p,o,tool,grip)
  else if(o.spot&&act!=='stand'&&act!=='pour')serve(p,o,act)
  else switch(act){
    case 'ldbelt':belt(p,o);break
    case 'ldshell':shell(p);break
    case 'ldbox':case 'ldmag':case 'ldclip':if(o.quick)readyClip(p,o.j||0);else supply(p,act);break
    case 'stand':wait(p);break
    case 'pour':water(p,o.spot);break
    default:throw Error('没有装填动作 '+act)
  }
  return finish(p,o)
}
export function createLoader(r){
  const out=createRig(r)
  return {frame:o=>loader(r,o,out)}
}
export default loader
