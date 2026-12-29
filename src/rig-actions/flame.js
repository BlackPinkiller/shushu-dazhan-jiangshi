import {family} from './throw.js'
import {PI,cos,sin,clamp,step,mix,link} from './math.js'

// n 段等长弦构成悬弧。预先反查弦长比，运行时一次牛顿校正，然后用同一旋转递推各段。
const n=16,N=1024,arcs=new Float64Array(N+1)
for(let i=0;i<N;i++){
  let a=0,b=PI
  for(let j=0;j<28;j++){
    const t=(a+b)/2
    if(sin(t)>i/N*n*sin(t/n))a=t
    else b=t
  }
  arcs[i]=(a+b)/2
}
function hose(s,p){
  const v=s.valve,J=p.joints,g=p.config
  const X=p.gx(g.inlet[0],g.inlet[1]),Y=p.gy(g.inlet[0],g.inlet[1])
  const x=v.x,y=v.y,dx=X-x,dy=Y-y,d=Math.sqrt(dx*dx+dy*dy)
  const l=g.hose/n,r=Math.min(.99999999,d/g.hose),i=Math.floor(N*r)
  let a=mix(arcs[i],arcs[i+1],r*N-i)
  if(r>.994)a=Math.sqrt(6*(1-r)/(1-1/(n*n)))
  a-=(sin(a)-r*n*sin(a/n))/(cos(a)-r*cos(a/n))
  const h=a/n,c=cos(2*h),b=sin(2*h),C=cos(a),S=sin(a),den=Math.max(.0001,d)
  let u=(C*dx-S*dy)/den,w=(C*dy+S*dx)/den
  const m=p.hose=p.mesh('dHose',n,1),A=m.data,k=7*(n+1)
  const W=g.fulcrum?3.96:3.15,seg=l*.5/cos(h)
  let zx=x,zy=y
  // 每个横截面都与角平分线垂直，纹理两侧共享一个中心点。
  for(let j=0;j<=n;j++){
    const z=j*7
    A[z+2]=A[k+z+2]=(40*j/n-m.x)*p.r.q
    A[z]=zx+W*w;A[z+1]=zy-W*u
    A[k+z]=zx-W*w;A[k+z+1]=zy+W*u
    A[z+4]=A[k+z+4]=u;A[z+5]=A[k+z+5]=w
    const U=u*c+w*b,V=w*c-u*b
    zx+=seg*(u+U);zy+=seg*(w+V)
    u=U;w=V
  }
  link(J.socket,x,y);link(J.handle,X,Y)
}
function solve(s,p,o){
  const g=p.config,J=p.joints,t=s.t,fire=s.act==='fire',reload=s.load,stand=!!g.fulcrum
  const walk=s.moving,idle=s.act==='idle',jam=s.jam,flinch=s.flinch
  const push=fire?step(0,.095,t)*step(.786,.7,t):0
  const work=reload?step(0,.168,t)*step(1,.824,t):jam
  const twist=reload?step(.158,.244,t)*step(.853,.743,t):jam*(.6+.4*sin(30*t))
  const sweep=sin(t*PI*2.8+.82*s.v)*push
  const buzz=push*(.012*sin(t*156)+.008*sin(t*79+1))
  p.work=work;p.rec=push*(.31+.12*sin(42*t))
  s.body(3.48*push-1.9*work,2.1*push+1.56*work,.066+.132*push-.043*work+.027*sweep,
    .124+.27*s.a+.097*push+.23*work+buzz,-3*work)
  const loose=idle?.45+.027*sin(s.beat):s.a
  let e=mix(loose,.18,work)+.097*sweep+.041*push+buzz+.18*flinch-.65*flinch*step(.37,1.16,loose)
  const bob=sin(2*PI*p.phase),short=1-.081*sweep*sweep
  let x=30+3*push+2.8*sweep-5*work,y=-57+3.4*push+7*work+11*flinch+(idle?4+.8*sin(s.beat):0)
  if(walk){
    e=mix(.18+.062*bob,p.e,p.alert)
    x=p.hx+34+1.75*bob;y=p.hy-30-6*p.alert+1.9*bob
  }
  // 支点比最低俯角下的管口高出 52 个画笔单位，给外沿留出离地间隙。
  const set=stand&&!walk&&!p.turning
  const height=52
  if(set){
    const [u,v]=g.fulcrum
    e=Math.min(e,g.angles[g.angles.length-1])
    x=42-g.q*(cos(e)*u*short-sin(e)*v)
    y=-height-g.q*(sin(e)*u*short+cos(e)*v)
    s.part('livensRest',42,-height,0,-5,0,1,height/45).back=true
  }
  s.mount(x,y,e,short)
  if(set)link(J.pivot,42,-height)
  if(p.gun==='type41'||p.gun==='grof')p.hand='feed'
  const move=reload&&!stand?step(.212,.492,t)*step(.75,.538,t):0
  const side=p.turning?.body||0
  // 转过正面时卧罐退到身后，随原转身的躯干投影变窄，阀和管头使用同一变换。
  const bx=stand?mix(-66,p.hx,side):mix(p.hx-(p.gun==='lpo'?16:17)+3*move,p.hx-9,side)
  const by=stand?-10:p.hy-31-5*move-3*work-7*side+(walk?1.4*bob:0)
  const ba=stand?0:p.lean-.045-.31*move+(walk?.04*bob:0)
  const scale=stand?.92:1.035
  const width=stand?scale*(1-.76*side):scale
  const tank=s.part(g.pack,bx,by,0,0,ba,width,scale)
  tank.back=true
  if(stand&&walk)tank.alpha=.94
  const [u,v]=g.tap
  let Vx=bx+width*u*cos(ba)-scale*v*sin(ba),Vy=by+width*u*sin(ba)+scale*v*cos(ba)
  // 卸压、退接头、换好罐后把接头压回，阀柄随手转。大型喷管在枪尾换接。
  const release=reload?step(.276,.378,t)*step(.688,.57,t):0
  const jointX=p.gx(g.inlet[0],g.inlet[1]),jointY=p.gy(g.inlet[0],g.inlet[1])
  if(!stand){Vx+=release*10;Vy-=release*2}
  const valve=s.valve=s.part('fuelValve',Vx,Vy,0,0,ba+twist*1.26,1)
  if(work){
    if(stand){
      const wheel=s.part('fuelValve',p.gx(-8,-10),p.gy(-8,-10),0,0,e+twist*1.8,1,1,'livensWheel')
      wheel.alpha=work
      const connector=s.part('fuelValve',jointX,jointY,0,0,e+.98*release,1,1,'livensCollar')
      connector.alpha=work
      s.reach(false,work,wheel.x,wheel.y,'handle',e+twist,wheel)
      s.reach(false,release,connector.x,connector.y,'mag',e+.56,connector)
    }else{
      J.SN[0]-=5*work;J.SN[1]+=6*work
      s.reach(false,work,Vx,Vy,'handle',2.37-.62*twist,valve)
      if(reload&&t>.34&&t<.58){
        const collar=s.part('fuelValve',bx+u,by+v,0,0,ba,.85,.85,'dCollar')
        collar.alpha=release
      }
    }
  }
  const M=J.muzzle
  p.spray=push
  if(push&&o.effects!==false){
    const k=(.76+.24*sin(97*t)+.21*sin(44*t))*push
    const nozzle=s.part('dJet',M[0],M[1],0,0,e+buzz,.12+1.2*k,.32+push)
    nozzle.effect=true;nozzle.alpha=push
  }
  if(fire){
    for(let i=0;i<2;i++){
      const age=(t-(i?.887:.794))/.11
      if(age<0||age>=1)continue
      const fall=step(.08,.28,age)
      const drop=s.part('dDrop',M[0]+2*age,M[1]+2+17*age*age,0,0,.07,.65+.32*fall,.57+.78*fall,i?'dropB':'dropA')
      drop.alpha=step(1,.86,age);drop.effect=true
    }
  }
}
export const flame={group:'flame',solve,hose}
export const createPose=r=>family(r,flame)
export function pose(r,o){return createPose(r).frame(o)}
export default pose
