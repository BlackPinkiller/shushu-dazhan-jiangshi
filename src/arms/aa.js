export default {}
// 坐标已经乘画笔缩放。轮心用炮座画笔的 ring，脚点用 combat.SEAT。
// 远轮在侧视中只露出握柄。没有画出手轮的 ZU-23 用 SEAT 的手轮中心。
// 后框木把的上下两条横撑，角度升高时由下缘逐渐滚到上缘。
function direct(x,y,spread,port,top,bottom){
  return {kind:'aa1',grip:[x,y+spread],support:[x+2,y-spread],stock:[x,y],port,top,bottom}
}
function seat(hx,hy,x,y,r,far,foot,back,port){
  return {kind:'seat',hx,hy,wheel:[x,y,r],second:[...far,5],foot,back,port}
}
export const aa={
  oerl:{...direct(-40.3,-1.3,3.6,[0,-22.1],[-56,-10],[-56,8]),stock:[-58,-1],q:1.3,bolt:[-9,-1],parts:feed,provide},
  k61:{...seat(6,-42,38,-50.4,8.96,[42,-59],[36,-12],[44,-15],[-2.8,-26.6]),q:1.4,bolt:[-18,-2],parts:feed,provide},
  flak43:{...seat(6,-36,38.8,-46.2,8.96,[44,-53],[34,-11],[43,-14],[-7,-12.6]),q:1.4,bolt:[-25,-2],parts:feed,provide},
  m51:{...seat(6,-44,39.46,-50.54,8.51,[44,-60],[35,-12],[44,-16],[-30.59,5.32]),q:1.33,parts:feed,weight:1.24},
  bof70:{...seat(6,-40,37.6,-50.4,8.96,[42,-59],[34,-12],[43,-15],[-4.2,-33.6]),q:1.4,bolt:[-23,-3],parts:feed,provide},
  vads:{...seat(7,-36,42.12,-45.54,8.83,[46,-54],[37,-11],[45,-14],[-27.6,-11]),q:1.38,door:[-10,-9],parts:feed},
  skysh:{kind:'console',port:[-3,-12],q:1.42,door:[8,-9],parts:feed},
  ak630:{kind:'console',port:[-8,-12],q:1.48,door:[4,-9],parts:feed},
  goalk:{kind:'console',port:[-17,-15],q:1.41,door:[-2,-11],parts:feed},
  pdr2:direct(-55.4,-2.6,4.5,[-7.8,-10.4],[-44.2,-10.4],[-44.2,5.2]),
  lewis2:direct(-37.4,-1.3,3.4,[-8,-16],[-26,-6.5],[-26,3.9]),
  max4m:direct(-42.9,-5.2,6.4,[-4,-1.3],[-31.2,-15.6],[-31.2,5.2]),
  qjg02:direct(-48.1,-1.8,3.5,[-2.6,-6.5],[-36.4,-7.8],[-36.4,3.38]),
  bofors:seat(8,-41,37.4,-52.2,9.28,[39,-61],[35,-14],[43,-17],[-1.45,-33.35]),
  gdf:seat(3,-36,35.2,-50.4,8.4,[36,-57],[32,-10],[40,-13],[-33,-5]),
  zu23:seat(7,-34,33,-50,6,[42,-55],[37,-9],[45,-11],[-24,1]),
  flak38:seat(9,-32,43.6,-48.1,8.58,[47,-54],[38,-7],[46,-9],[-18,-13]),
  flak36:seat(5,-40,39.5,-45.9,9.45,[42,-55],[30,-13],[38,-16],[-64.8,0]),
  s60:seat(5,-43,39.5,-48.6,9.45,[40,-59],[30,-15],[38,-18],[-1.35,-33.75]),
  zpu4:seat(8,-39,42.8,-49,9.24,[47,-54],[37,-13],[45,-15],[-18,-6]),
  vz53:seat(7,-36,39.4,-50.4,8.96,[44,-54],[37,-9],[45,-11],[-12,-1]),
  zpu2:seat(8,-35,40.8,-47.6,8.68,[45,-51],[37,-9],[45,-11],[-12,-2]),
  t93:seat(6,-34,42.2,-50.4,8.68,[47,-54],[37,-9],[45,-11],[0,-6.44]),
  cram:{kind:'console',port:[-32,9]},
  pj11:{kind:'seat',hx:49,hy:-43,wheel:[60,-55,7],second:[65,-62,5],foot:[70,-16],back:[79,-19],port:[-36,10],remote:true}
}

import {step,mix} from '../rig-actions/math.js'
// 炮管在场景层，活动件沿炮耳解算，停火时也保留最后一个分度。
function feed(p,o,tool,grip){
  const {q,bolt,door,port}=p.config,id=p.gun
  const t=p.act==='reload'?p.t:1,load=step(.07,.28,t)*step(.95,.79,t)
  const put=(key,x,y,a=0)=>tool(p,id+key,p.gx(x*q,y*q),p.gy(x*q,y*q),p.e+a,q)
  if(door){
    const [x,y]=door,u=step(.32,.76,t)
    const b=id==='goalk'?put('Drive',x-11,y,Math.PI*2*u):
      id==='skysh'?put('Rack',x-10,y+1-9*(1-u)):
      put('Link',x-12+5*u,y+1-5*(1-u),.4*(1-u))
    b.alpha=load
    put('Door',x,y,1.29*load)
    return
  }
  if(id==='m51'){
    const i=o.loop??0,fill=10*step(.14,.88,t),turn=(i%2?p.rec:0)-Math.ceil(i/2)+fill
    put('Far',-34,-10,(Math.floor(i/2)-(i%2?0:p.rec)-fill)*Math.PI/5)
    put('Near',-23,4,turn*Math.PI/5)
    return
  }
  put('Bolt',bolt[0]-6*p.rec-5*step(.77,.86,t)*step(.98,.88,t),bolt[1])
  const drum=id==='oerl',side=id==='flak43'
  const lift=step(.08,.25,t)*step(.85,.66,t)
  const part=put('Feed',port[0]/q-(side?10*lift:0),port[1]/q-(drum?19:side?8:13)*lift,side?-.13:0)
  if(drum&&!o.hasLoader&&p.act==='reload'){
    const down=step(.23,.44,t)*step(.69,.5,t)
    part.x=mix(part.x,p.hx+39,down);part.y=mix(part.y,p.hy-16,down)
    grip(p,true,part,-9,0,'mag',p.e-.6,step(.01,.09,t)*step(.98,.86,t))
    p.hr+=.37*down
  }else part.alpha=1-step(.16,.25,t)*step(.86,.8,t)
}

// 远侧装填手面朝炮尾，手里的夹和枪上的夹在同一插槽交接。
function provide(p,o,tool,grip,hands){
  if(!o.spot||o.spot[0]<0||!o.loading)return false
  const t=p.t,drum=p.gun==='oerl',side=p.gun==='flak43',q=p.config.q
  const [px,py]=p.joints.port
  const lift=step(.24,.66,t),seat=step(.66,.85,t),hold=step(.1,.25,t)*step(.94,.81,t)
  const height=(drum?19:side?8:13)*(1-seat)*q
  const x=mix(34,-px+(side?10*q*(1-seat)*Math.cos(p.e):0)-height*Math.sin(p.e),lift)
  const y=mix(-30,py-height*Math.cos(p.e)-(side?10*q*(1-seat)*Math.sin(p.e):0),lift)-8*Math.sin(lift*Math.PI)
  p.lean+=.42*(1-lift);p.hr+=.41-.69*lift
  hands(p,26,-48)
  const b=tool(p,p.gun+(drum?'Feed':'Hand'),x,y,-p.e+(side?.13:0),q)
  b.alpha=hold
  grip(p,false,b,-6,drum?0:-7,drum?'mag':'press',-.58,hold)
  grip(p,true,b,5,drum?2:-7,'stock',-.37,hold)
  return true
}
