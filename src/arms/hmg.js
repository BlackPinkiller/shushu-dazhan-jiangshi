// 俯视为正的画笔坐标，以 g 图的炮轴为原点。单独导出，避免被 rig-data 当作手持枪重画。
export default {}
function mount(style,x,y,port,hinge,handle){
  return {kind:'hmg',style,grip:[x,y+1.6],support:[x+1.2,y-2.7],port,hinge,handle}
}
import {step,mix,sin,PI} from '../rig-actions/math.js'

function fed(style,x,y,port,hinge,handle,strip=0){
  return {...mount(style,x,y,port,hinge||[...port,16],handle),strip,charge,pass,
    shots:strip?[.23,.435,.556,.68]:[.185,.432,.57,.706]}
}

const window6=(t,a,b,c,d)=>step(a,b,t)*step(d,c,t)

// 弹板沿左侧插槽平移，抓点到板头的距离不变。装填手在场时只由他递板。
function board(p,tool,grip,t,reach){
  const g=p.config,[x,y]=g.port,w=step(.217,.44,t),push=step(.46,.691,t)
  const u=x-19*(1-push),v=y+2.5*(1-push)
  const X=mix(p.hx+31,p.gx(u,v),w),Y=mix(p.hy-9,p.gy(u,v),w)-8*sin(PI*w)
  const b=tool(p,p.gun+'Strip',X,Y,mix(-.29,p.e,w),1)
  b.alpha=step(.131,.213,t)
  if(reach)grip(p,false,b,-12,1.5,'feed',b.a-.14,t===1?1:window6(t,.029,.196,.695,.785))
}
function pass(p,o,tool,grip){
  const load=o.rl>0||o.rlk!=null||o.swap,t=load?p.t:1
  const dip=window6(t,.02,.2,.24,.48)
  p.hx=-8+5*dip;p.hy=-14+3*dip;p.lean=.24+.39*dip;p.hr=.1+.44*dip
  p.nearX=-15;p.dxHead=-7
  const box=tool(p,'cBox1',29,-8)
  grip(p,true,box,3,-6,'stock',-.21)
  grip(p,false,box,-5,-7,'handle',.13)
  if(o.stripHand!==false)board(p,tool,grip,t,true)
}
// 独射时链尾留在架上弹箱，副射手在位时接到他手中那段链。
const feeds={
  sg43:[-13,18,11,.8],nsv:[-10,17,10,1],kord:[-12,17,11,1],m3m:[-13,17,10,1],mk47:[-10,16,4,1]
}
function chain(p,tool,solo,lift){
  const k=p.gun,[x,y]=p.config.port,[u,v,n,q]=feeds[k]
  const bx=solo?62+u:p.gx(u,v),by=solo?v-59.4:p.gy(u,v)
  const X=mix(bx-6,p.gx(x,y),lift),Y=mix(by-8,p.gy(x,y),lift)-8*sin(PI*lift)
  const angle=Math.atan2(X-bx,by-Y)
  let first
  for(let i=0;i<=n;i++){
    const t=i/n,w=sin(t*PI),a=mix(p.e,angle,step(0,.4,t))
    const b=tool(p,k==='mk47'?'mk47Link':'hmgLink',mix(X,bx,t)-(2.5+p.rec)*w,
      mix(Y,by,t)+1.3*w,a+.3*Math.cos(PI*t),q,0,0,k+'Feed'+i)
    if(p.act==='reload')b.alpha=step(.209,.303,p.t)
    if(!i)first=b
  }
  return first
}
function charge(p,o,tool,grip){
  const t=p.t,g=p.config,k=p.gun,load=p.act==='reload',jam=p.act==='jam'
  const solo=!(o.hasLoader??o.lds?.some(Boolean))
  if(g.strip){
    if(solo)board(p,tool,grip,load?t:1,load)
  }else{
    const [a,b,L]=g.hinge
    const open=load?window6(t,.097,.236,.611,.74):0
    const lift=load?step(.289,.54,t):1
    const belt=chain(p,tool,solo,lift)
    const lid=tool(p,k+'Lid',p.gx(a,b),p.gy(a,b),p.e+1.19*open,1,a,b)
    p.cover=1.19*open
    if(load&&solo){
      grip(p,false,belt,0,0,'feed',p.e-.13,window6(t,.215,.291,.561,.623))
      grip(p,false,lid,a-L,b,'lid',p.e-.39,window6(t,.013,.094,.223,.294)+window6(t,.551,.609,.74,.795))
    }
  }
  const [u,v]=g.handle,s=jam?.764+.236*t:load?t:0
  const pull=9*window6(s,.819,.879,.897,.936)+3*p.rec
  const lever=tool(p,k+'Handle',p.gx(u-pull,v),p.gy(u-pull,v),p.e,1,u,v)
  grip(p,false,lever,u,v,'handle',p.e-.18,window6(s,.764,.809,.936,.999))
  p.thumb=p.hand==='trigger'
}
export const heavy={
  hotch14:{...fed('air',-29.3,1.2,[1,-6.88],null,[-10,-1.6],24),support:[-25,-2.3]},
  t92hmg:fed('air',-31,-2.1,[2,-6.6],null,[-3,-.45],30),
  sg43:fed('air',-31,-3.1,[-3,-6],[4,-9,26],[-10,-2.37]),
  nsv:fed('air',-33,-2.54,[0,-6.7],[8,-9.65,27],[-7,-2]),
  kord:fed('air',-35,-2.4,[-1,-6.49],[7,-9.54,25],[-5,-2.3]),
  m3m:fed('air',-34,-2.58,[-2,-6.51],[6,-9.27,29],[-11,-2.35]),
  mk47:fed('grenade',-31,-2.6,[-2,-5.52],[6,-12.17,24],[-11,-.94]),
  vickers:mount('water',-30.6,-2.6,[-5,-7.6],[-2,-9,20],[-14,-2]),
  maxim10:mount('water',-31.4,-2.6,[-6,-7.6],[-3,-9.8,20],[-15,-1.5]),
  m2:mount('air',-33.3,-2,[-3,-6.4],[2,-8.8,24],[-16,-3]),
  dshk:mount('air',-34,-2,[1,-8],[3,-10,21],[-14,-3]),
  kpv:mount('air',-39,-2,[-2,-7],[6,-10.8,30],[-8,-5.7]),
  qjz89:mount('air',-31,-2,[-1,-6],[1,-9.8,20],[-12,-3]),
  m134:mount('rotor',-30,-2,[-3,1],[1,-10,17],[-11,-3]),
  gau19:mount('rotor',-31,-1,[-6,2],[-2,-12,18],[-13,-3]),
  m45:mount('quad',-31,-7,[-4,-16],[6,-17,27],[-17,-13]),
  mk19:mount('grenade',-33,-3,[-2,-5],[7,-13,27],[-12,-5]),
  ags17:mount('grenade',-31,-2.4,[-3,-5],[4,-12,22],[-11,-4]),
  qlz87:mount('grenade',-32,-2,[-3,-4],[2,-9,22],[-8,-5])
}
