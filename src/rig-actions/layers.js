import {support} from './stance.js'
import {step} from './math.js'

// 先写完整的枪。只有脱离接口的匣、弹和链进入手中队列，压在掌心与手指之间。
export function drawGun(p,mounted,weight,reload,cycle){
  const J=p.joints,motion=p.motion,g=p.config
  const palm=p.freeParts
  palm.length=0
  if(p.bare)return
  if(!p.dangling)p.flat('p_stock',J.F[0],J.F[1],p.farA,.97,0,0,'p_stock',.78)
  p.paw('p_')
  const thumb=p.count-1
  if(mounted||g.pivot&&(g.posture==='prone'||p.lifted))support(p,g,weight)
  p.receiver=p.gunPart(motion.receiver(p));p.receiver.receiver=true
  motion.fixedParts(p,reload,cycle)
  motion.hardware(p,reload,cycle)
  let write=thumb+1
  for(let i=write;i<p.count;i++){
    const m=p.meshes[i]
    m.weapon=true
    if(m.loose)palm.push(m)
    else p.meshes[write++]=m
  }
  if(palm.length){
    // 手取走东西时，整个手掌也转到前面。重匣前下角仍由另一只手合托。
    p.meshes.copyWithin(thumb,thumb+1,write)
    write--
  }
  p.count=write
  if(!p.dangling){
    const fingers=p.flat('f_stock',J.F[0],J.F[1],p.farA,.97,0,0,'f_stock',.84)
    if(palm.length&&p.bracing){palm.push(fingers);p.count--}
  }
}

// 在原周期内先离腮再提栓。架枪不动支点，抬颏后撤给长行程机头留出位置。
export function clearance(p,g,t,cycle,reload){
  if(p.bare||!(g.fire==='bolt'||g.fire==='pump'||g.boltTimes))return
  const w=cycle?step(.005,.135,t)*step(.99,.844,t):
    reload&&g.boltTimes?step(0,.1,t)*step(1,.88,t):0
  if(!w)return
  const J=p.joints,h=J.hd
  if(p.supported){
    h[0]-=5*w;h[1]-=7*w
  }else{
    const push=7*w,drop=(g.fire==='pump'?6:13)*w
    p.oy+=drop;p.ox+=push
    J.SN[1]+=drop*.48;J.SN[0]+=push*.6
    J.SF[1]+=drop*.55;J.SF[0]+=push*.5
    J.pocket[0]+=push;J.pocket[1]+=drop
    h[0]-=5*w;h[1]-=6*w
  }
  return w
}
