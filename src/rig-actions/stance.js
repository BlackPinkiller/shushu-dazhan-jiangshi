// 姿势模块先解支点和躯干，再由骨架求手。世界坐标向上为正，绘图坐标相反。
import {RK} from '../base.js'
import {MUZ} from '../muzzle.js'
import {sin,cos,atan2,sqrt,min,max,abs,mix,step,link,clamp} from './math.js'

export function reference(out,gun,a){
  const A=MUZ[gun]
  if(!A)return false
  if(A.tip){out[0]=A.tip[0];out[1]=-A.tip[1];return true}
  let i=1
  while(i<A.length-1&&A[i][0]<-a)i++
  const l=A[i-1],r=A[i],w=clamp((-a-l[0])/(r[0]-l[0]))
  out[0]=mix(l[1],r[1],w);out[1]=-mix(l[2],r[2],w)
  return true
}
// 手持枪校正枪身和上胸的相对位置。抛射姿势绕脚底转，独立于枪机及弹种。
export function carry(p,g,a,w){
  if(!w||!reference(p.ref,p.gun,a))return
  const J=p.joints,m=g.muzzle
  const dx=(p.ref[0]-p.gx(m[0],m[1]))*w,dy=(p.ref[1]-p.gy(m[0],m[1]))*w
  p.ox+=dx;p.oy+=dy
  if(!g.stock)return
  J.SN[0]+=dx;J.SN[1]+=dy;J.pocket[0]+=dx;J.pocket[1]+=dy
  J.SF[0]+=dx*.66;J.SF[1]+=dy*.66
  J.hd[0]+=dx*.43;J.hd[1]+=dy*.6
}
function prone(p,g,a,w){
  // 瞄准表有低于脚底的射线。以枪口下沿和地面相切为最后一个真实俯角。
  const q=g.q,m=g.muzzle,b=g.pivot||g.support
  const height=g.stand?g.stand[0]*q+(g.runner?1.7:.8):6.2
  const x=(m[0]-b[0])*q,y=(m[1]-b[1])*q
  const limit=Math.asin(min(1,(height-3.6)/Math.hypot(x,y)))-atan2(y,x)
  const tilt=g.times&&g.reload==='drum'?min(limit,.38):g.pivot?.09:0
  // 逼近地面时逐渐收小俯角增量，避免滑杆最后几格完全重复。
  const start=.56*limit,z=max(0,(a-start)/(g.angles.at(-1)-start))
  const aim=a<=start?a:start+(limit-start)*z/(z+(1-z)*(limit-start)/(g.angles.at(-1)-start))
  const e=min(mix(aim,tilt,clamp(p.work)),limit),c=cos(e)*q,s=sin(e)*q
  reference(p.ref,p.gun,0)
  const ox=p.ref[0]-m[0]*q
  p.deck=g.runner?-1.7:g.pivot?-.8:0
  p.restX=ox+b[0]*q
  p.restY=-height
  p.placeX=p.restX-c*b[0]+s*b[1]
  p.placeY=-height-s*b[0]-c*b[1]
  const rise=-p.placeY-height
  p.placeA=e
  p.lowX=-50+rise*.31+3*p.work
  p.lowY=-19-rise*.36-1.2*p.work-3.1*z*(1-clamp(p.work))
  p.lowLean=1.26-rise*.012-.075*p.work
  p.lowHead=.106+.245*e+.14*p.work
}
function bags(p,g,a){
  const q=g.q,b=g.pivot,m=g.muzzle
  // 架脚和沙袋作为整体落位。取最接近平射的原生格校正沙袋压实量。
  reference(p.ref,p.gun,.02)
  const L=Math.hypot(...g.stand)*q
  // 两脚留在袋顶。斜撑时两脚的投影收窄，不能把腿拉长来凑高度。
  const seat=-p.ref[1]+q*(sin(.02)*(m[0]-b[0])+cos(.02)*(m[1]-b[1]))-g.stand[0]*q
  p.bagScale=max(.91,min(1.1,seat/34.8))
  const u=step(.02,.91,a)
  const start=-Math.acos(min(1,1+(seat-34.8*p.bagScale)/(g.stand[0]*q)))
  // 枪口下沿不能扎进袋顶。长前管的枪在最后几度少折一点，由腰腿补足高度。
  const clearance=q*((m[0]-b[0])*sin(a)+(m[1]-b[1])*cos(a))+3.6
  const tilt=min(mix(start,1.13,u),Math.acos(clamp(clearance/(g.stand[0]*q)))),full=g.stand[1]*q
  const h=g.stand[0]*q*cos(tilt)
  // 低机匣初始即向后折。以两腿长度平方的均值为约束求架顶水平偏移。
  function spread(a){return full/(1+9*sin(a)**2)}
  function offset(a){
    const w=spread(a),y=g.stand[0]*q*cos(a)
    return Math.sign(a)*sqrt(max(0,L*L-y*y-w*w))
  }
  const center=p.ref[0]-(m[0]-b[0])*q+offset(start)
  p.splay=spread(tilt)
  p.restX=center-offset(tilt)
  p.center=center
  p.deck=-34.8*p.bagScale
  p.restY=p.deck-h
  p.placeX=p.restX-(cos(a)*b[0]-sin(a)*b[1])*q
  p.placeY=p.restY-(sin(a)*b[0]+cos(a)*b[1])*q
  p.placeA=a
  const buttY=p.placeY+(sin(a)*g.stock[0]+cos(a)*g.stock[1])*q
  p.lowY=max(-36,min(-16,buttY+46))-3*p.work
  p.lowX=-9-4*u+4*p.work
  p.lowLean=.22-.19*u-.102*p.work
}
// 下面两个钩子也供其它非站姿复用。过渡量只影响解算，图层没有交叉淡入。
export const posture={prone,bags}
export function support(p,g,w){
  const b=g.pivot,J=p.joints
  if(!b)return
  const P=link(J.pivot,p.gx(b[0],b[1]),p.gy(b[0],b[1]))
  const low=g.posture==='prone',h=g.stand[0]*g.q,d=g.stand[1]*g.q
  if(!low)p.flat('bags',p.center,0,0,1.24,0,0,'bags',1,1.24*p.bagScale)
  // 提枪时支脚收向枪管，落地时逐渐张开。转身也带着收拢的架子。
  const angle=low?(p.e-Math.PI/2+.16)*(1-w):0
  const width=d*(.08+.92*w),height=low&&w<1?sqrt(h*h+d*d-width*width):h
  for(let i=0;i<2;i++){
    const sign=i?1:-1
    const dx=low?sign*width*cos(angle)-height*sin(angle):p.center-P[0]+sign*p.splay
    const dy=low?sign*width*sin(angle)+height*cos(angle):p.deck-P[1]
    const foot=link(p.supportFeet[i],P[0]+dx,P[1]+dy)
    p.flat('strut',P[0],P[1],-atan2(dx,dy),1,0,0,i?'legB':'legA',i?1:.78,Math.hypot(dx,dy)/22)
    if(!g.runner)p.flat('shoe',foot[0],foot[1],angle,1,0,0,i?'shoeB':'shoeA')
    else if(i)p.flat(g.runner,P[0]-height*sin(angle),P[1]+height*cos(angle),p.e*(1-w),g.q,38,14)
    p.bones.push(p.stand[i])
  }
}
export function world(p,o){
  const m=p.muzzle,j=p.joints.muzzle,k=o.scale??RK*(o.sc||1)
  m.localX=j[0];m.localY=-j[1]
  m.x=(o.x??0)+k*m.localX;m.y=(o.y??0)+k*m.localY;m.z=o.z??0
  m.dx=p.yaw*cos(p.e+(p.config.hinge?p.partA:0));m.dy=-sin(p.e+(p.config.hinge?p.partA:0));m.angle=atan2(m.dy,m.dx)
  m.active=!p.bare
}
