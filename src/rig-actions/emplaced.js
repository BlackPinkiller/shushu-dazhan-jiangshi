import {createRig} from '../rig.js'
import {sin,cos,PI,step,mix,clamp,link,min,max} from './math.js'
import {begin,finish,turn,advance,tool,hands,mountGrip,grip,point,coverEars,pulse,mounts,reloadTime,cycle} from './emplaced-rig.js'
import {MO} from '../arms/mortar.js'
import {GUN} from '../arms.js'
export {mounts,transitions} from './emplaced-rig.js'
export {MO}
const tau=2*PI
const recoil={
  // 后冲、俯仰、余振、频率。水套的低频摆动，转管电机的细振，榴弹的二次回弹。
  water:[1.45,.021,.54,1],air:[2.75,.052,.81,2],quad:[2.2,.037,.8,4],
  rotor:[1.02,.018,1.24,6],grenade:[4.2,.088,1.15,1]
}
function spades(p,o){
  const g=p.config,J=p.joints,t=p.t,load=p.act==='reload'||p.act==='jam',idle=p.act==='rest'
  const fire=!idle&&!load&&(o.on??p.act==='fire'),c=o.cyc??p.progress
  const [kick,pitch,amp,hz]=recoil[g.style]
  const z=fire?sin(tau*c*hz+p.variation*.43)*amp:0
  const rebound=g.style==='grenade'&&fire?1.7*pulse(c,.07,.24,.25,.47):0
  const drive=fire?clamp(o.burst??max(p.hot,((o.loop??0)+c)/9)):0
  const rec=p.rec*(1+.09*p.variation)
  const work=load?pulse(t,0,.13,.92,1):0
  p.hx=-10+5*drive+5*work-kick*rec+z*.65+rebound+6*step(.32,.86,p.e)
  p.hy=-21.5-9*max(0,p.e-.14)+6*max(0,.14-p.e)+z*.39+p.breath*.45+work
  p.lean=.15+.22*p.e+.078*drive-pitch*rec+.014*z+.108*work-(idle?.1:0)
  p.hr=.16+.5*p.e-.094*rec+.04*z+work*.27+(idle?.12:0)
  p.dxHead=-3-rec*1.65-work*10-8*step(.2,.85,p.e);p.dyHead=-rec*1.45+z+.7*p.breath-5*work-6*step(.2,.86,p.e)
  p.nearX=-16
  mountGrip(p,false,g.grip,'trigger',p.e+.1)
  mountGrip(p,true,g.support,'handle',p.e-.17)
  link(J.near,...J.H);link(J.far,...J.F)
  p.pressure=fire?.74+.26*cos(tau*c):idle?0:.18
  p.thumb=true
  if(g.charge)return g.charge(p,o,tool,grip)
  if(!load)return
  const solo=p.act!=='jam'&&!(o.hasLoader??o.lds?.some(Boolean))
  if(solo){
    const [x,y,L]=g.hinge
    const opening=p.cover=1.23*pulse(t,.105,.235,.625,.738)
    const lid=tool(p,'cLid',p.gx(x,y),p.gy(x,y),p.e+opening,L/20)
    lid.alpha=pulse(t,.03,.096,.74,.79)
    const grab=pulse(t,.01,.09,.24,.34)+pulse(t,.55,.615,.74,.79)
    const feed=pulse(t,.24,.34,.55,.615)
    const rise=step(.344,.52,t)
    const X=mix(p.hx+22,J.port[0],rise)+6*sin(PI*rise)
    const Y=mix(p.hy-7,J.port[1],rise)-11*sin(PI*rise)
    if(t>.29&&t<.67){
      const opacity=pulse(t,.29,.34,.56,.67)
      for(let i=0;i<11;i++){
        const u=i/10
        const b=tool(p,'cLink',X-6*u+3*sin(PI*u),Y+24*u,p.e-.23*u,.98,0,0,'C_link'+i)
        b.alpha=opacity
        if(!i)grip(p,false,b,0,0,'feed',-.25,feed)
      }
    }
    // 掀、放、合之间在两个物件的实时端点之间移动。
    if(grab>0){
      point(p,false,X,Y,'feed',-.25)
      grip(p,false,lid,-20,0,'lid',p.e-.32,grab)

    }
    if(t<.09||t>.74&&t<.79){
      const w=t<.09?step(.01,.09,t):step(.79,.74,t)
      const a=lid.a
      point(p,false,mix(J.near[0],lid.x-L*cos(a),w),mix(J.near[1],lid.y-L*sin(a),w),w>.42?'lid':'trigger',p.e+.1-.42*w)
    }
  }
  const pull=p.act==='jam'?.765+.235*t:t
  const w=pulse(pull,.765,.815,.92,.997)
  const [x,y]=g.handle
  const travel=10*pulse(pull,.82,.876,.89,.927)
  const b=tool(p,'cKnob',p.gx(x-travel,y),p.gy(x-travel,y),p.e)
  b.alpha=pulse(pull,.744,.788,.94,.991)
  link(J.handle,b.x,b.y)
  grip(p,false,b,0,0,'handle',p.e-.16,w)
  p.thumb=p.hand==='trigger'
}
function shoulder(p,o){
  const g=p.config,J=p.joints,a=p.e,k=p.rec
  mountGrip(p,false,g.grip,'trigger',a+.19)
  mountGrip(p,true,g.support,'handle',a-.17)
  // 抵住后框，接触处沿着握把移动。两只爪始终锁在把上，不随肩一起滚动。
  const pad=a<0?g.top:g.bottom,w=step(.01,.48,Math.abs(a))
  const u0=mix(g.stock[0],pad[0],w),v0=mix(g.stock[1],pad[1],step(.01,.26,Math.abs(a)))
  const x=p.gx(u0,v0),y=p.gy(u0,v0)
  link(J.butt,x,y);p.shoulder=true
  // 随瞄角蹲转，先收内脚再跨外脚。两脚都有独立的离地段。
  const low=clamp((y+61)/44),high=clamp((-y-60)/38)
  p.lean=.095+.54*low-.18*high
  p.hy=-21+12*low-14*high
  p.hx=x-17-40*sin(p.lean-.12)-6*low
  p.hr=.12+.61*a+.09*low-.067*k
  p.dxHead=-11-k-13*low-8*w;p.dyHead=-3+.46*p.breath-k+3*low
  const u=step(.16,.85,Math.abs(a))
  p.nearX=66+g.stock[0]-27;p.farX=p.nearX+25
  const hx=p.hx
  advance(p,a<0?8:15,u)
  p.hx=hx
  p.thumb=true;p.pressure=o.on||p.act==='fire'?.93:0
}
function wheels(p,o){
  const g=p.config,a=o.aim??0,k=p.rec
  const phase=a*5*tau/3
  p.seated=1;p.hx=g.hx;p.hy=g.hy+7;p.lean=-.105-.061*k+.021*sin(phase)+.009*p.breath
  // PJ11 的 b 图没有独立座椅，坐在原有台阶的左缘，背部稍向后让出炮管。
  if(g.remote)p.lean-=.26
  p.hr=-.1-.29*a-.085*k;p.dxHead=-4-2.1*k;p.dyHead=.8*sin(phase)-1.7*k+.43*p.breath
  p.nearX=g.foot[0];p.nearY=g.foot[1];p.farX=g.back[0];p.farY=g.back[1]
  p.footFA=-.11;p.footA=-.19+.19*clamp(k+(o.on?.42:0))
  for(const far of [true,false]){
    const [x,y,r]=far?g.second:g.wheel
    const f=far?phase+2.6:phase
    if(!far||p.gun==='zu23'||g.remote)tool(p,'cRim',x,y,f,r/8,0,0,far?'C_backRim':'C_frontRim')
    const b=tool(p,'cCrank',x,y,f,r/8,0,0,far?'C_elevation':'C_traverse')
    grip(p,far,b,8,0,'ball',(far?.24:.48)+.16*sin(f))
  }
  tool(p,'cPedal',p.nearX,p.nearY,p.footA)
}
function consoleBox(p,o){
  const t=cycle(o.time==null?p.t:o.time*(o.on?1.6:.5)+(o.seed??0)*.618)
  const left=pulse(t,.12,.3,.4,.51),right=pulse(t,.53,.68,.83,.98)
  p.hx=-27;p.hy=-17+.66*p.breath;p.lean=.26+.05*left+.014*right
  p.hr=.34-.19*left+.09*right;p.nearX=-34;p.farX=-11
  point(p,false,1+4*left,-37+4.8*left,'button',.56,left===1?{base:[5,-32.2]}:null)
  point(p,true,12+7*right,-35-7*right,'button',.28,right===1?{base:[19,-42]}:null)
}
export function pickupTurn(p,out,back,carrying){
  // 调用原骨架的 turnState、转身皮和换脚解算，不对左右两张侧脸插值。
  const a=back>0?back:out
  if(a<=0||back>=1)return 0
  if(out===1&&!back){p.yaw=-p.stationDir;return 0}
  const w=turn(p,a,back>0)
  if(!carrying){
    const J=p.joints
    point(p,false,mix(J.H[0],p.hx-5,w),mix(J.H[1],-51,w),'rest',.58)
    point(p,true,mix(J.F[0],p.hx+6,w),mix(J.F[1],-52,w),'rest',.25)
  }
  return w
}
function drop(p){
  const g=p.config,J=p.joints,t=(p.act==='jam'?1:p.t)*MO.length,k=g.weight
  const dip=pulse(t,5.26,6.95,7.27,8.65),reach=pulse(t,9.3,12,14.84,16.3)
  const stepIn=pulse(t,9.12,11.91,14.85,16.75)
  const box=pulse(t,5.45,6.8,7.33,8.5)
  p.lean=.055+(.55+.14*k)*dip+.055*reach-.065*step(4,5,t)
  p.hx=-5-6*dip+4*reach;p.hy=-22+(5+6*(k-.7))*dip-(4+7*(k-.7))*reach
  p.hr=.06+.6*dip-.19*reach-.16*pulse(t,3.8,4.72,4.84,5.25)
  p.dxHead=-3-11*reach;p.dyHead=.42*p.breath+4*dip
  const stride=J.muzzle[0]-50
  if(g.kind==='amos'){
    // 双管塔的炮口高过鼠耳。脚踩上炮塔装填舱的两级台面，再以炮口为轴松手。
    const walk=step(9.2,12.3,t)*step(16.86,14.9,t)
    const first=step(0,.5,walk),last=step(.5,1,walk)
    advance(p,32,first)
    const y1=step(0,.5,first),y2=step(.5,1,first)
    p.farY-=22*y1;p.nearY-=22*y2
    const a=step(0,.5,last),b=step(.5,1,last)
    p.farX+=(stride-32)*a;p.nearX+=(stride-32)*b
    p.farY-=19*a+8*sin(PI*a);p.nearY-=19*b+8*sin(PI*b)
    p.hx+=(stride-32)*(a+b)*.5
    p.shiftY=-11*(y1+y2)-9.5*(a+b)
    p.hy+=p.shiftY
  }else advance(p,stride,stepIn)
  hands(p,26+17*box+(g.kind==='amos'?p.hx+5+6*dip-4*reach:0),-51+28*box+p.shiftY)
  p.hx-=7*max(step(4.67,3.59,t),step(15.36,16.94,t))
  const orient=pickupTurn(p,step(4.4,5.55,t),step(8.32,9.48,t),t>7)
  const lift=step(9.5,12.3,t),seat=step(12.3,13.37,t),fall=step(14.54,15.63,t)
  const release=step(14.52,15.35,t),raise=step(7.22,8.38,t)
  if(t>=6.72&&t<16.21){
    const a=mix(-1.38,-1.05,step(8.1,11.5,t)),f=sin(PI*lift)
    const q=18*k+6-10*seat-36*k*fall
    const x=mix(mix(48,31,raise),p.hx,orient),y=mix(-28,-61,raise)
    const X=mix(x,J.muzzle[0]+q*cos(a),lift)+4*f
    const Y=mix(y,J.muzzle[1]+q*sin(a),lift)-6*f
    const b=tool(p,'cBomb',X,Y,a,k)
    b.alpha=step(6.72,7,t)
    if(lift===1)b.cut=[...J.muzzle,-cos(a),-sin(a)]
    const w=step(6.72,7,t)*(1-release)
    grip(p,false,b,-6,-2.2,'shell',-.57,w)
    grip(p,true,b,5,2.8,'stock',-.74,w)
    if(release>0){
      J.H[0]+=(J.muzzle[0]-8-J.H[0])*release*reach
      J.H[1]+=(J.muzzle[1]-3-J.H[1])*release*reach
      J.F[0]+=(J.muzzle[0]-3-J.F[0])*release*reach
      J.F[1]+=(J.muzzle[1]-9-J.F[1])*release*reach
    }
  }
  const duck=max(step(4.67,3.59,t),step(15.36,16.94,t))
  coverEars(p,duck)
  p.lean+=.042*sin(PI*t)*duck;p.hr+=.057*sin(PI*t)*duck
  p.release=14.54/17
}
function breech(p,o){
  const g=p.config,J=p.joints,auto=g.kind!=='gun',rack=g.kind==='vasilek'
  const load=p.act==='reload'||o.rl>0||o.rlk!=null
  const rep=p.gun==='ontos'?6:p.gun==='amos'?2:1
  const t=load&&rep>1?min(.999999,cycle(p.t*rep)||Number(p.t===1)):p.t
  const fire=p.act==='jam'||!load&&(auto||rep>1)&&p.act!=='cycle'
  const a=p.e,c=cos(a),s=sin(a),k=g.weight??1
  const fireDip=p.act==='jam'?0:fire?max(p.rec,1-step(.025,.18,t)):pulse(t,-.15,-.02,.087,.212)
  const dip=fire?0:pulse(t,.15,.337,.388,.56),press=fire?0:pulse(t,.46,.64,.827,.936)
  const back=g.vent?1:0
  if(p.gun==='ontos'){
    const j=min(5,Math.floor(p.t*6)),x=(j<3?6:0)-49,y=[-20,-2,15,-15,3,20][j]
    link(J.port,p.gx(x*1.15,y*1.15),p.gy(x*1.15,y*1.15))
  }
  const [X,Y]=J.port
  p.hx=-9-8*dip-(9+10*back)*fireDip+(rack?3:g.kind==='amos'?-17:0)+press*(X-36)*.41
  p.hy=-20+8*dip-2*press+.38*p.breath
  p.lean=.18+.54*dip+.04*press+.16*fireDip*back
  p.hr=.18+.55*dip-.17*press+.28*a
  p.nearX=-18;p.farX=8
  p.dxHead=-9-dip*11-p.rec*2-fireDip*6
  if(g.sight){
    link(J.sight,p.gx(...g.sight),p.gy(...g.sight))
    const aligned=(1-dip)*(1-press)*(1-fireDip)
    p.dyHead=aligned*max(-8,min(11,J.sight[1]+87-(J.sight[0]-24)*Math.tan(a)))
  }
  const H=g.handle
  if(H)mountGrip(p,false,H,'handle',a)
  else point(p,false,X-6,Y+6,'handle',.33,{base:[X-6,Y+6]})
  point(p,true,X+3*c-4*s,Y+3*s+4*c,'stock',a,{base:[X+3*c-4*s,Y+3*s+4*c]})
  if(!fire){
    const down=pulse(t,.16,.32,.77,.88)
    const up=step(.39,.595,t),slide=step(.61,.762,t),open=pulse(t,.165,.235,.8,.884)
    const gap=rack?0:17*k*(1-slide)-16*k*slide
    const dz=rack?-14*(1-slide)+13*slide:0
    const b=tool(p,rack?'cRack':auto?'cBomb':'cRound',
      mix(31,X-gap*c-dz*s,up)+6*sin(PI*up),mix(-24,Y-gap*s+dz*c,up)-10*sin(PI*up),
      mix(rack?-.16:-1.37,a,step(.405,.58,t)),rack?1.12:k)
    b.alpha=pulse(t,.3,.343,.76,.773)
    if(up===1)b.cut=rack?[X,Y,-s,c]:[X,Y,c,s]
    const w=down*step(.811,.753,t)
    if(down>0){
      const push=step(.61,.75,t)
      grip(p,false,b,rack?-7:-6-9*push,rack?-6-5*push:1.7,'mag',mix(.55,a+.12,up),w)
      const far=w*(1-step(.628,.692,t))
      grip(p,true,b,rack?4:6,rack?-8:2,'stock',mix(.36,a-.21,up),far)
    }
    if(!auto){
      const latch=tool(p,'cLatch',X+4*c-9*open*s,Y+4*s+9*open*c,a-.85*open)
      latch.alpha=pulse(t,.117,.17,.889,.951)
      grip(p,false,latch,-4,5,'handle',a+.22,pulse(t,.115,.16,.23,.32)+pulse(t,.758,.805,.89,.97))
    }
  }
  coverEars(p,fireDip)
}
import {command,operatePanel} from './tank.js'
export function emplaced(r,o={},out){
  if(out&&(out===o.from||out===o.to))out=undefined
  if(o.from&&!(o.enter>0))return o.from
  if(o.to&&o.leave>=1)return o.to
  const gun=o.gun??o.g,g=mounts[gun],load=o.rl>0||o.rlk!=null
  const act=o.act??(o.rest?'rest':load?'reload':o.on?'fire':'hold')
  if(act==='turn')return (out??createRig(r)).frame({...o,gun:'c96',hat:o.who==='y'?'officer':o.hat??GUN[gun].hat,empty:true,act:'turn'})
  const t=o.t??(act==='reload'?reloadTime(o,gun):o.cyc??(act==='fire'?0:1))
  const p=begin(r,o,gun,act,t,out)
  p.loader=false;p.console=g.kind==='console'?'aaboxb':null
  if(g.kind==='tank')return command(p,o)
  if(g.kind==='station')return operatePanel(p,o)
  if(act==='rest'&&g.kind!=='hmg'){
    hands(p,21,-48);p.hr=.21;p.lean+=p.breath*.02
  }else switch(g.kind){
    case 'hmg': spades(p,o);break
    case 'aa1': shoulder(p,o);break
    case 'seat': wheels(p,o);break
    case 'console': consoleBox(p,o);break
    case 'mort': drop(p);break
    case 'amos': if(act==='mort')drop(p);else breech(p,o);break
    default: if(g.cycle)g.cycle(p,o,breech);else breech(p,o)
  }
  g.parts?.(p,o,tool,grip)
  // 卡住时停下供弹、探身排障，握轮和扳机在两端仍回到原点。
  if(act==='jam'&&g.kind!=='hmg'){
    const w=pulse(t,0,.24,.78,1),[x,y]=p.joints.H
    p.lean+=.13*w;p.hr+=.23*w
    if(w)point(p,false,mix(x,x-6+5*sin(25*t),w),y-8*w,'handle',p.ha-.34*w)
  }
  return finish(p,o)
}
export function createEmplaced(r){
  const out=createRig(r)
  return {frame:o=>emplaced(r,o,out)}
}
export default emplaced
