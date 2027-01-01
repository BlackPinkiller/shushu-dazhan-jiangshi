// 武器沿局部 x 轴放置。release 是整段投掷的出手进度，和枪位冷却的零点相接。
const hand = {
  q:1.25, range:[-.88,.38,6],  hat:1,
  fire:'single', reload:'single', capacity:1, grip:[0,0], stock:null,
  sight:[0,0], muzzle:[0,0], action:[0,0,0], eject:[0,0]
}
import {mix,step,sin,cos,PI} from '../rig-actions/math.js'
import {RK} from '../base.js'

// 飞行仍用脱手的那一层，拔掉的拉环和弹开的握片不再跟着弹体转。
export function flight(s,x,y){
  const dir=s.x1<s.x0?-1:1,a=s.g==='m67'?.54:1.08
  return {part:s.g,x,y,dir,px:0,py:0,r:dir*(a-21*s.t),s:RK*hand.q,life:s.T+1,t:s.t}
}

// 底板最下沿钉在脚边，改变仰角只转筒身。
export function kneel(s,p){
  const t=s.t,g=p.config,load=s.load,carry=s.moving||p.turning
  const lift=load?step(.217,.493,t):0,push=load?step(.511,.678,t):0
  s.body(-8,11,.146+.029*lift,.39-.35*lift)
  if(carry){s.mount(p.hx+19,p.hy-17,-.68);return}
  const e=mix(s.a,-1.29,load?step(0,.2,t)*step(1,.789,t):0)
  p.joints.hip[0]+=5
  s.mount(35,-p.q*(-2*sin(e)+8*cos(e)),e)
  if(!load)return
  const x=mix(p.waistX,p.gx(49-11*push,0),lift)+9*sin(PI*lift)
  const y=mix(p.waistY,p.gy(49-11*push,0),lift)-21*sin(PI*lift)
  // 松手后腕先内收，避免恰好半圈时最短转向随前一帧改变。
  const a=mix(-.85,p.e+PI,lift)-.32*step(.665,.739,t)
  let b
  if(t>.156&&t<.69){
    b=s.part(g.item,x,y,0,0,a)
    b.alpha=step(.156,.21,t)
    if(push)b.clip=[p.gx(39,0),p.gy(39,0),-cos(e),-sin(e)]
  }
  s.reach(false,step(.015,.191,t),x,y,'shell',a,b)
  s.grip(false,step(.69,.94,t))
}
export default {
  t89gd:{...hand,title:'八九式掷弹筒',q:1.26,range:[-1.34,-.78,6],grip:[13,3],support:[25,0],muzzle:[39,0],sight:[22,-3.5],
    port:[39,0],action:[12,3,0],item:'t89gdRound',shots:[.23,.442,.558,.651],labels:['取弹','举弹','对筒口','松手']},
  molotov:{...hand,title:'燃烧瓶',item:'molotov',support:[8,1],port:[9,1],release:.625,plain:true,
    shots:[.14,.346,.53,.718],labels:['取瓶','握瓶','后引','翻滚']},
  m67:{...hand,title:'M67 手榴弹',hat:2,item:'m67',support:[9.3,2],port:[10.3,4.6],release:.52,pin:'m67Pin',spoon:'m67Spoon',
    shots:[.14,.224,.41,.571],labels:['扣环','拔销','后引','松片']},
  stick:{...hand,title:'M1915 木柄手榴弹',item:'stick',support:[-9,0],port:[-9,0],release:.625,
    shots:[.16,.23,.49,.625],labels:['拧盖','拉弦','后引','出手']},
  mills:{...hand,title:'米尔斯手榴弹',item:'mills',support:[11.4,4.2],port:[11.4,4.2],release:.52,
    shots:[.14,.23,.41,.52],labels:['扣环','拔销','抬肘','出手']},
  rg:{title:'M7 枪榴弹发射器',q:1.1,range:[-.9,.12,4],hat:2,
    fire:'single',reload:'single',capacity:1,item:'rgRound',hold:[60,-2],grip:[-3.8,3.4],support:[14,2.4],
    stock:[-20,4],muzzle:[80.6,-2],sight:[5,-7],port:[52,-2],eject:[10,-4.2],action:[14,-4.2,6],
    shots:[.18,.41,.62,.79],labels:['提弹','套入','取空包弹','压弹']}
}
