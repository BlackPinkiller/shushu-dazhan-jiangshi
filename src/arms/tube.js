const base={range:[-.05,.75,5],fire:'single',reload:'single',capacity:1,hat:2,
  grip:[-.7,2.1],stock:[-14,-2],eject:[-30,-6],action:[0,0,0]}
import {step,mix,sin,cos,PI} from '../rig-actions/math.js'
const spent={...base,disposable:true,shots:[.16,.346,.521,.741],labels:['离肩','抛空筒','提新筒','上肩']}
function tail(id,title,q,x,y,support,sight,r,hat=2){
  return {...base,title,q,hat,grip:[-.6,4],support,muzzle:[x,y],sight,port:[r,y],rear:[r,y],eject:[r,y],
    item:id+'Round',hold:[4,0],tail:true,shots:[.24,.456,.568,.704],labels:['取弹','举弹','对尾口','推入']}
}
// 以尾口作裁切面，手随弹底，完全入筒后才回握。
export function tailLoad(s,p){
  const t=s.t,g=p.config,[u,v]=g.port,lift=step(.247,.531,t),seat=step(.545,.734,t)
  const d=(g.length||32)*(1-seat)-4
  const x=mix(s.stock?.[0]??p.hx-13,p.gx(u-d,v),lift)
  const y=mix(s.stock?.[1]??p.hy-22,p.gy(u-d,v),lift)-11*sin(PI*lift)
  const a=mix(-1.35,p.e,lift)
  let b
  if(t>.164&&t<.742){
    b=s.part(g.item,x,y,...g.hold,a,p.q*mix(.88,p.foreshorten,lift),p.q)
    b.alpha=step(.164,.228,t)
    if(lift===1)b.clip=[p.gx(u,v),p.gy(u,v),cos(p.e),sin(p.e)]
  }
  s.reach(false,step(.044,.212,t),x,y,'mag',a,b)
  s.grip(false,step(.741,.981,t))
}
export default {
  rpg29:{...tail('rpg29','RPG-29“吸血鬼”',1.01,94,-6,[14,4],[2,-15],-41,3),stock:null,length:43},
  pf98:{...tail('pf98','98 式 120 毫米火箭筒',1.04,71.5,-6,[19,5],[2,-18],-41,3),length:41},
  mro:{...spent,title:'MRO-A',hat:3,q:1.12,grip:[-.5,4],support:[15,-2],muzzle:[34,-5.6],sight:[2,-12],port:[-32,-5.6],rear:[-32,-5.6],item:'mro'},
  rpom:{...spent,title:'RPO-M“什米尔-M”',hat:3,q:1.1,grip:[-.5,5],support:[19,4],muzzle:[39.6,-5.63],sight:[2,-13.82],port:[-37.6,-5.63],rear:[-37.6,-5.63],item:'rpom'},
  bazooka:{...tail('bazooka','M1A1“巴祖卡”',1.1,59.3,-6,[17,-3.3],[1,-12],-41),length:30},
  m20sb:{...tail('m20sb','M20“超级巴祖卡”',1.1,61.4,-6,[20,4],[0,-13.4],-41),length:36},
  law:{...spent,title:'M72 LAW',q:1.11,grip:[0,-8.5],support:[18,-2],muzzle:[36,-6],sight:[2,-13.1],port:[-35,-6],rear:[-35,-6],item:'law'},
  smaw:{...tail('smaw','Mk 153 火箭筒',1.06,53,-6,[21,5],[2,-14],-41,3),length:37},
  rpg7:{...base,title:'RPG-7 火箭筒',q:1.12,support:[12.6,1],muzzle:[60,-6],sight:[-4,-12],
    port:[24,-6],item:'rpg7Head',hold:[33,-6],rear:[-42,-6],shots:[.24,.43,.61,.8],labels:['取弹','举起','对口','压入']},
  pzf100:{...base,title:'铁拳 100',q:1.14,grip:[1,-6],support:[16,-6],muzzle:[57,-6],sight:[13,-12],
    port:[30,-6],item:'pzfHead',hold:[37,-6],rear:[-31,-6],shots:[.18,.36,.57,.76],labels:['扶管','取弹头','对接口','旋紧']},
  rpoa:{...base,title:'RPO-A 什米尔',q:1.1,hat:3,grip:[-.5,5],support:[21.8,4],muzzle:[41,-5],sight:[5,-13],
    port:[-38,-5],item:'rpoa',rear:[-38,-5],shots:[.14,.29,.48,.72],labels:['脱肩','抛筒','摸新筒','提起']},
  carlg:{...base,title:'卡尔古斯塔夫 M4',q:1.1,hat:3,support:[19,3.6],muzzle:[46,-6],sight:[2,-14.4],
    port:[-26,-6],item:'carlgRound',hold:[4,0],rear:[-39,-6],shots:[.19,.37,.58,.83],labels:['开尾盖','抽弹','推进','扣盖']},
  m202:{...base,title:'M202 闪光',q:1.02,capacity:4,fire:'semi',grip:[-.5,7],support:[15,7],muzzle:[32,-6.6],sight:[4,-19],
    port:[-27,-6.6],item:'m202Clip',hold:[2,0],rear:[-27,-6.6],shots:[.18,.42,.63,.81],labels:['抽空匣','取四联匣','对轨','推到底']}
}
