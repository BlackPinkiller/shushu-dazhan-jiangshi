import {sin,cos,len,sqrt,PI,atan2,step,max,min,clamp,mix,link,abs} from './math.js'
function ik(C,A,D,leg){
  const x=D[0]-A[0],y=D[1]-A[1],ll=x*x+y*y,l=sqrt(ll)
  const z=(leg?342.25:272.25)-ll/4
  const m=l*(leg?.67:.66),h=sqrt((z+sqrt(z*z+180))*.5+(leg?0:12*step(28,36,l))),d=m-h
  const k=(leg?-1:1)*max(0,(m+h-sqrt(d*d+2.89))*.5)/sqrt(ll+12)
  return link(C,A[0]+x*.5-y*k,A[1]+y*.5+x*k)
}
const tailX=[-19,-30,-46,-65,-81,-92,-97,-95],tailY=[-21,-10,-6,-6,-11,-21,-32,-41]
function tailLift(x,u){
  let j=1
  while(j<6&&x<tailX[j])j++
  const y=mix(tailY[j-1],tailY[j],clamp((x-tailX[j-1])/(tailX[j]-tailX[j-1])))
  return (-21+16*u-y)*(1-.48*step(.81,1,u))
}

function bindRows(m,n,L,R,leg,far,hero){
  const a=new Float64Array(9*(n+1)),edge=leg?m.dy:m.dx
  for(let j=0;j<=n;j++){
    const p=9*j,row=leg?m.y+j*m.dy:m.x+j*m.dx
    // 脚踝以下的短毛只需埋进脚背。
    const l=a[p]=leg&&row>36?36+(row-36)*.6:row
    a[p+1]=clamp((l-L+R)/(2*R));a[p+2]=step(14,0,l)
    a[p+3]=step(-4,L-R-edge,l)*step(2*L+3,L+R+edge,l)
    const thick=leg&&!far?(1+.17*step(-1,10,l)*step(25,14,l))*(hero?1+.205*step(0,10,l)*step(29,18,l):1):1
    for(let i=0;i<5;i++)a[p+4+i]=(leg?-(m.x+i*m.dx):m.y+i*m.dy)*thick
  }
  return a
}

function reflect(m,x){
  const d=m.data
  for(let k=0;k<d.length;k+=7)d[k]=2*x-d[k]
  m.reverse=!m.reverse
}
function turnState(t,motion,T){
  const moving=motion==='run'||motion==='walk'
  T.t=t;T.moving=moving;T.sign=t<.5?1:-1
  T.headSign=t<.395?1:-1
  T.head=step(.045,.31,t)*step(.91,.515,t)
  T.gaze=1-2*step(.12,.61,t)
  T.portrait=t<.16||t>.659?'':t<.3||t>.485?'q_':'front_'
  T.trunk=t<.236||t>.789?'':t<.394||t>.626?'q_':'front_'
  T.body=step(.13,.445,t)*step(.91,.585,t)
  T.base=step(.29,.58,t)*step(.94,.65,t)
  T.face=1-T.body
  T.raise=step(.04,.404,t)*step(.963,.538,t)
  T.dip=.7*sin(t*PI)**2
  T.hip=(moving?7:1.9)*sin(PI*t)-4.5*sin(2*PI*t)
  T.hop=moving?5.5*sin(t*PI*3)-3.6*sin(t*PI):2*sin(t*PI*2)
  T.tail=cos(PI*step(.375,.98,t))
  return T
}


export {ik,reflect,turnState,tailX,tailY}

export function tailTrig(m){
  const a=new Float64Array(4*(m.nx+1))
  for(let i=0;i<=m.nx;i++){
    const x=m.x+m.dx*i,u=clamp((-19-x)/76)
    a[4*i]=cos(3*u);a[4*i+1]=sin(3*u)
    a[4*i+2]=tailLift(x,u);a[4*i+3]=.72+.28*step(-17,-31,x)
  }
  return a
}

export const riseY=tailX.map(x=>tailLift(x,clamp((-19-x)/76)))

// 弧线和前后骨段相切。每条截面只算一次位置与朝向，内弯压缩不越过圆心。
export function limb(rig,name,A,C,D,leg,far){
  const n=leg?13:12,frontLeg=leg&&far&&rig.turning?.trunk,m=rig.mesh(frontLeg?'leg':name,leg?4:n,leg?n:4,frontLeg?'otherLeg':name)
  const pair=leg||far?null:(m.sections??=rig.armPanels(m))
  const L=leg?18.5:16.5,R=leg?12:10
  const B=leg?rig.r.bind.hip:rig.r.bind.SN
  const follows=leg&&!far&&!rig.turning&&!rig.hero
  const rx=follows?rig.hx+rig.c*(B[0]+8)-rig.s*(B[1]+21)-A[0]:0,ry=follows?rig.hy+rig.s*(B[0]+8)+rig.c*(B[1]+21)-A[1]:0
  // 两端、关节和根部牵引都相同才复用。翻转和打断插值会使旧顶点失效。
  const key=m.last??=new Float64Array(8)
  if(m.clean&&(!pair||pair[0].clean&&pair[1].clean)&&key[0]===A[0]&&key[1]===A[1]&&key[2]===C[0]&&key[3]===C[1]&&key[4]===D[0]&&key[5]===D[1]&&key[6]===rx&&key[7]===ry)return
  key[0]=A[0];key[1]=A[1];key[2]=C[0];key[3]=C[1];key[4]=D[0];key[5]=D[1];key[6]=rx;key[7]=ry;m.clean=true
  const ax=(C[0]-A[0])/L,ay=(C[1]-A[1])/L,bx=(D[0]-C[0])/L,by=(D[1]-C[1])/L
  const start=atan2(ay,ax),arc=atan2(ax*by-ay*bx,ax*bx+ay*by),sign=arc>0?1:-1
  const radius=R*len(ax,ay)/Math.tan(max(.00001,abs(arc)*.5)),r=max(.01,radius)
  const ca=cos(start),sa=sin(start),cb=cos(start+arc),sb=sin(start+arc)
  const stride=leg?7:pair?49:91
  // 局部截面和过渡权重不随姿势变化，每张网只做一次。
  const rows=m.rows??=bindRows(m,n,L,R,leg,far,rig.hero)
  const squeeze=1.25+1.1*step(6,2,r)
  for(let j=0;j<=n;j++){
    const p=9*j,l=rows[p],u=rows[p+1]
    const a=start+arc*u,c=u===0?ca:u===1?cb:cos(a),s=u===0?sa:u===1?sb:sin(a)
    let x,y
    if(u===0||abs(arc)<.00002){x=A[0]+ax*l;y=A[1]+ay*l}
    else if(u===1){x=C[0]+bx*(l-L);y=C[1]+by*(l-L)}
    else{x=C[0]-ax*R+sign*r*(s-sa);y=C[1]-ay*R+sign*r*(ca-c)}
    if(follows){const w=rows[p+2];x+=rx*w;y+=ry*w}
    const w=rows[p+3],lightX=leg?s:c,lightY=leg?-c:s
    const d=pair?pair[j>6?1:0].data:m.data
    for(let i=0,k=pair&&j>6?(j-6)*7:j*(leg?35:7);i<5;i++,k+=stride){
      const z=rows[p+4+i]
      let width=z
      if(z*sign>0&&w>0){const v=z/r;width+=w*(z/sqrt(1+squeeze*v*v)-z)}
      d[k]=x-s*width;d[k+1]=y+c*width;d[k+4]=lightX;d[k+5]=lightY
    }
  }
  if(pair){
    const a=pair[0].data,b=pair[1].data
    pair[0].clean=pair[1].clean=true
    for(let i=0;i<245;i+=49){
      b[i]=a[i+42];b[i+1]=a[i+43];b[i+4]=a[i+46];b[i+5]=a[i+47]
    }
  }
}

export function bindTorso(m){
  const a=new Float64Array(4*(m.ny+1))
  for(let j=0;j<=m.ny;j++){
    const y=m.y+j*m.dy
    a[4*j]=y+21;a[4*j+1]=step(-68,-95,y)
    a[4*j+2]=step(-38,-68,y)*step(-98,-71,y)
    a[4*j+3]=step(-85,-50,y)
  }
  return a
}

// 尾节的静止相位不变，每帧只算一次步相的正弦和余弦。
export const tailBasisAt=tailX.flatMap(x=>{
  const a=3*clamp((-19-x)/76)
  return [cos(a),sin(a)]
})

// 保留转弯前那一步的脊柱投影。侧面和朝向画面时头的外接框不同，按同一条头顶轨迹接。
export function strideHead(p,seg,base,lean,hr,lift,walkY,pistol,short){
  const T=p.turning,R=p.r.layers,B=p.r.bind.hd
  const layer=k=>R[p.side+'_'+k]||R[p.who+'_'+k]||R[k]
  const side=layer('head'),portrait=T.portrait&&layer(T.portrait+'head')
  const sn=sin(hr)
  const height=(side.x-B[0]+(sn<0?side.w/p.r.q:0))*sn+(side.y-B[1])*cos(hr)
  let y=walkY
  for(let i=0;i<5;i++)y-=seg[i]*cos(base[i]*PI/180+lean+.0125*i)
  y+=short?-6+.8*cos(2*PI*p.phase):-7.5*cos(base[4]*PI/180+lean+.30)+(pistol?1:4.5)-(.6+.36*p.alert)*lift
  T.top=y+height+.85*T.dip
  T.offset=portrait?portrait.y:height
}
export function moveCrown(p,hr){
  const T=p.turning,B=p.r.bind.hd,R=p.r.layers
  let delta=T.offset
  if(!T.portrait){
    const m=R[p.who+'_head']||R.head,s=sin(hr)
    delta=(m.x-B[0]+(s<0?m.w/p.r.q:0))*s+(m.y-B[1])*cos(hr)
  }
  p.joints.hd[1]=T.top-delta
}
