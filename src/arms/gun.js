export default {}
// 对应 arms3.py 炮尾的后缘、手柄、瞄具。无坐力炮按炮尾的喷口定避让方向。
function breech(q,x,y,h,v,s,t,weight,vent=false){
  return {kind:'gun',port:[x*q,y*q],handle:[h*q,v*q],sight:[s*q,t*q],weight,vent}
}
export const artillery={
  k27:field(1.3,-32,-2,-27,7,-17,-16,.94,7),
  b10:field(1.21,-49,-3,-40,3,-24,-13,.92,0),
  qf25:field(1.23,-36,-3,-30,7,-17,-16,1.06,8,true),
  sig33:field(1.24,-38,-4,-32,8,-20,-21,1.32,11,true),
  spg9:field(1.2,-55,-3,-46,3,-23,-15,.95,0),
  mt12:field(1.24,-41,-3,-35,7,-22,-17,1.13,8),
  m1916:breech(1.3,-24,-2,-22,6,-13,-9.6,.7),
  leig18:breech(1.3,-31,-1,-26,-1,-13,-17,.95),
  t92:breech(1.3,-28,-1.5,-26,8,-10,-16,.9),
  zis3:breech(1.2,-35,-2,-32,8.6,-14,-18,1),
  m40rr:breech(1.12,-61,-4,-54,1,-22,-13,1.08,true),
  nap12:breech(1.25,-49,0,-46,0,-30,-12,1.13),
  ontos:breech(1.15,-49,3,-43,7,-14,-24,1.02,true)
}

import {step} from '../rig-actions/math.js'
function field(q,x,y,h,v,s,t,k,r,separate=false){
  return {...breech(q,x,y,h,v,s,t,k,!r),q,r,separate,parts:block,cycle}
}
function block(p,o,tool){
  const {q,r,port:[x,y]}=p.config,t=p.act==='jam'?1:p.progress
  const open=step(.165,.235,t)*step(.884,.8,t)
  if(r){
    const u=x+4*q,v=y+open*r*1.35*q
    tool(p,p.gun+'Block',p.gx(u,v),p.gy(u,v),p.e,q*r/7)
  }else{
    const u=x+10*q,v=y+5*q
    tool(p,p.gun+'Bell',p.gx(u,v),p.gy(u,v),p.e-open*1.22,q,10,5)
  }
}

function cycle(p,o,breech){
  if(!p.config.separate||p.act==='jam'){breech(p,o);return}
  const t=p.t,charge=t>.54
  // 两次推弹共用一次开闩，第一次收手后再取药筒。
  p.t=charge?.29+(t-.54)*.71/.46:t*.78/.54
  breech(p,o)
  for(let i=0;i<p.ntools;i++){
    const b=p.tools[i]
    if(b.name==='cRound')b.slot=b.name=p.gun+(charge?'Charge':'Shell')
    if(b.name==='cLatch')b.alpha=0
  }
  p.t=t
}
