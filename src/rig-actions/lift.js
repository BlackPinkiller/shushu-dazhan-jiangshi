// 悬挂的主摆角完全由调用者给。这里只按角速度给松弛的关节和枪相对滞后。
import {mix,step,clamp,cos,sin,PI,link,abs} from './math.js'
function noise(seed,index){
  let v=Math.imul((seed|0)+0x9e3779b9,index*3733+733)
  v=Math.imul(v^(v>>>16),0x45d9f3b)
  return ((v^(v>>>16))>>>0)/4294967296
}
export function prepare(p,o){
  const t=p.t,pick=p.act==='pick',drop=p.act==='drop',u=p.suspension??={}
  const w=u.w=pick?step(.015,.89,t):drop?step(.77,.06,t):1
  const sec=u.sec=o.heldTime??o.time??(pick||drop?0:t*4)
  const seed=o.seed??o.id??0
  // 踢腿和回望用两条独立的时间轴。每个时间窗的起点、方向和力度都可复现。
  const i=Math.floor(sec/2.3),j=Math.floor(sec/3.1)
  const k=sec-2.3*i-.35-1.42*noise(seed,i*4+1),h=sec-3.1*j-.24-1.97*noise(seed,j*4+2)
  u.kick=step(0,.113,k)*step(.386,.15,k)*(1+.14*sin(31*k))
  u.side=noise(seed,i*4+3)<.5?1:-1
  u.look=step(0,.22,h)*step(.97,.54,h)*(noise(seed,j*4)<.5?-1:1)
  u.peek=w*u.look<-.68
  u.lag=Math.tanh(.16*(o.swingV||0))*p.yaw
  u.curl=abs(u.lag)
  u.angle=(o.swing||0)*p.yaw*(drop?step(.30,0,t):w)
  u.stretch=pick?sin(PI*step(.22,1,t))*3.8:0
  u.squat=drop?9.6*step(.19,.415,t)*step(.8,.415,t)-1.65*step(.54,.8,t)*step(1,.8,t):0
  u.tail=pick?step(.17,1,t):drop?step(.31,.015,t):1
  u.feet=pick?step(0,.71,t):drop?step(.32,0,t):1
  u.wave=sin(sec*3.7+seed*2.4)
  p.dangling=w>.21
  return u
}
// 脚掌接地前提起长枪的前端。枪身长度取画笔边界，含枪口前方的刺刀和收拢的架脚。
export function carryPitch(p,u,aim){
  let w=u.w
  if(p.act==='drop'&&!p.bare){
    const g=p.config,l=p.r.layers[g.layer]
    const end=Math.max(l.x+l.w/p.r.q,g.pivot?g.pivot[0]+Math.hypot(...g.stand):0)
    const reach=(end-g.grip[0])*g.q
    w*=1-step(.015,.32,p.t)*(.56*step(44,80,reach)+.32*step(80,117,reach))
  }
  return mix(aim,1.09-.43*u.lag-.05*u.wave,w)
}
export function holdHead(p,u,hr){
  const h=p.joints.hd
  h[0]=mix(h[0],p.hx+16+3*u.look+u.wave,u.w)
  h[1]=mix(h[1],p.hy-65-3*abs(u.look)+u.wave-u.stretch,u.w)
  return mix(hr,.265-.34*abs(u.look)+.026*u.wave-.075*u.lag,u.w)
}
export function holdArms(p,u){
  const J=p.joints,g=p.config,w=u.w
  const x=p.hx+25,y=p.hy-34-6*u.curl
  if(!p.bare){
    const gx=g.grip[0]+(g.stock?4:0)*w,gy=mix(g.grip[1],g.stock?.4:g.grip[1],w)
    link(J.H,p.gx(gx,gy),p.gy(gx,gy))
    if(p.dangling&&g.stock)p.hand='mag'
    p.ha=p.e
  }else{
    link(J.H,mix(J.H[0],x-5+u.wave,w),mix(J.H[1],y-2,w))
    p.ha=mix(p.ha,.61+.08*u.wave,w)
  }
  link(J.F,mix(J.F[0],x+3,w),mix(J.F[1],y-7+2*u.wave,w))
  p.farA=mix(p.farA,.51-.1*u.wave,w)
}
export function foot(p,far,x,y,a){
  const u=p.lifted,sign=far?1:-1
  const kick=u.kick*(u.side===sign?1:-.19)
  const X=p.hx+sign*7+10*u.lag+kick*15+1.8*u.wave*sign
  const Y=p.hy+19-6*u.curl-8*kick+u.stretch+sign*1.7
  u.x=mix(x,X,u.feet);u.y=mix(y,Y,u.feet)-(p.act==='pick'?8*sin(PI*u.feet):0)
  u.a=mix(a,1.02-.42*u.lag-.76*kick+.12*sign,u.feet)
}
// 从背侧体毛网格上提起后颈。抓点就取这张网的一点，不另估帽子、身高或朝向。
export function scruff(p,m){
  const u=p.lifted,d=m.data
  const a=Math.round(((p.hero?-3:0)-m.x)/m.dx),b=Math.round((-86-m.y)/m.dy)
  for(let j=0,k=0;j<=m.ny;j++)for(let i=0;i<=m.nx;i++,k+=7){
    const x=(i-a)*m.dx,y=(j-b)*m.dy
    const pull=u.w*Math.exp(-x*x/70)*step(27,-2,y)
    d[k]-=1.6*pull;d[k+1]-=(19+u.stretch)*pull
  }
  p.grabVertex=(b*(m.nx+1)+a)*7
  link(p.grab,d[p.grabVertex],d[p.grabVertex+1])
  m.clean=false
}

// 沿旧图尾巴的中线切成短截面，保留尖端的纹理和环纹。摆动只改变各段切向，不拉长尾巴。
const path=[[-17,-23],[-20,-20],[-26,-12.7],[-34,-8.5],[-46,-6.2],[-58,-6.1],[-69,-7.6],[-80,-11.9],[-89,-18.3],[-95,-26.2],[-97,-33.5],[-95.2,-41.9]]
const count=(path.length-1)*3
function bindTail(m,q){
  const table=[]
  for(let j=0;j<=count;j++){
    const i=Math.min(path.length-2,Math.floor(j/3)),t=j/3-i
    const A=path[Math.max(0,i-1)],B=path[i],C=path[i+1],D=path[Math.min(i+2,path.length-1)]
    const coord=k=>{
      const a=A[k],b=B[k],c=C[k],d=D[k]
      return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
    }
    table.push({x:coord(0),y:coord(1)})
  }
  let total=0
  for(let j=0;j<=count;j++){
    const z=table[j],a=table[Math.max(0,j-1)],b=table[Math.min(count,j+1)]
    z.len=Math.hypot(z.x-a.x,z.y-a.y)
    z.turn=Math.atan2(z.y-a.y,z.x-a.x)
    if(z.turn<0)z.turn+=2*PI
    z.s=total+=z.len
    z.axis=Math.atan2(b.y-a.y,b.x-a.x)
    if(z.axis<0)z.axis+=2*PI
    z.r=mix(7,2.5,j/count)
    for(let v=0;v<2;v++){
      const k=7*(j+v*(count+1)),r=(2*v-1)*z.r
      m.data[k+2]=clamp((z.x-r*sin(z.axis)-m.x)/(m.dx*count))*m.dx*count*q
      m.data[k+3]=clamp((z.y+r*cos(z.axis)-m.y)/m.dy)*m.dy*q
    }
  }
  for(const z of table)z.s/=total
  return table
}
export function hangingTail(p){
  const m=p.mesh('tail',count,1,'hangingTail'),d=m.data
  const u=p.lifted,table=m.rows??=bindTail(m,p.r.q)
  let x=p.hx-10,y=mix(-23,p.hy-2,u.tail),angle=0
  for(let j=0;j<=count;j++){
    const z=table[j],s=z.s
    const hang=PI*.5+.38*(1-step(0,.23,s))-.7*step(.77,1,s)
      -u.lag*(.28+.84*s)+.079*sin(3.1*u.sec-4*s)+.45*u.curl*sin(5*s)
    const w=u.tail*(p.act==='pick'?.86+.14*step(.32+.32*s,.99,p.t):1)
    const travel=mix(z.turn,hang,w)
    x+=z.len*cos(travel);y+=z.len*sin(travel)
    angle=mix(z.axis,hang,w)
    for(let v=0;v<2;v++){
      const k=7*(j+v*(count+1)),r=(2*v-1)*z.r
      d[k]=x-r*sin(angle);d[k+1]=y+r*cos(angle)
      d[k+4]=cos(angle-z.axis);d[k+5]=sin(angle-z.axis);d[k+6]=.75+.25*step(0,.15,s)
    }
    if(j%5===0||j===count)link(p.tail[j===count?7:j/5],x,y)
  }
}
export function swing(p){
  const a=p.lifted.angle
  if(!a)return
  const c=cos(a),s=sin(a)
  function rotate(pt){
    const x=pt[0],y=pt[1]
    pt[0]=x*c-y*s;pt[1]=x*s+y*c
  }
  for(const m of p.meshes){
    const d=m.data;m.clean=false
    for(let k=0;k<d.length;k+=7){
      const x=d[k],y=d[k+1],nx=d[k+4],ny=d[k+5]
      d[k]=x*c-y*s;d[k+1]=x*s+y*c
      d[k+4]=nx*c-ny*s;d[k+5]=nx*s+ny*c
    }
  }
  for(const k in p.joints)rotate(p.joints[k])
  for(const list of [p.tail,p.sp,p.supportFeet])for(const pt of list)rotate(pt)
  p.e+=a;p.ox=p.joints.O[0];p.oy=p.joints.O[1]
  p.gc=p.q*cos(p.e);p.gs=p.q*sin(p.e)
}
