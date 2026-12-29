import {sin,cos,PI,step} from './math.js'
// 先把持枪的后框沿锁轴转出画面深度，再逐孔装填。轮侧、轮面和弹底各用自己的视角。
const stops=[.242,.349,.452,.553,.654,.756,.858]
const empty=[.153,.161,.17,.18,.191,.202]
function six(b){
  const p=b.p,g=b.g,t=b.t
  const opening=b.s(.062,.145),closing=b.s(.888,.95),open=opening*(1-closing)
  const [cx,cy]=g.action,angle=open*.91
  const hingeX=3.8,hingeY=-5.2
  const rear=b.put('m32Rear',p.gx(hingeX,hingeY),p.gy(hingeX,hingeY),hingeX,hingeY,p.e+angle,p.foreshorten*(1-.43*open),1)
  rear.surface=true
  const drum=b.local(g.cylinder,cx,cy,cx,cy)
  const tip=b.s(.14,.166)*b.s(.233,.203)
  const x=4.2,y=cy+1.2*open+tip*1.6
  const width=.12+.79*open
  const face=b.put('m32Face',p.gx(x,y),p.gy(x,y),0,0,p.e,width*p.foreshorten,1)
  face.alpha=open
  drum.k*=1-.14*open
  drum.x+=p.q*1.04*open*cos(p.e)
  drum.y+=p.q*1.04*open*sin(p.e)
  // 握点位于后框右侧，始终跟着它走，后托绕铰点收短，前手保持在小握把。
  const lockX=rear.x-p.q*(4*rear.k*cos(rear.a)+2.9*sin(rear.a))
  const lockY=rear.y+p.q*(2.9*cos(rear.a)-4*rear.k*sin(rear.a))
  p.move(.014,.052,lockX,lockY,'button',rear.a)
  p.move(.156,.24,p.reserve?.[0]??p.waistX,p.reserve?.[1]??p.waistY,'shell',-.69)
  let loaded=0
  for(let i=0;i<6;i++){
    const a=i*PI/3,dx=width*5.05*cos(a),dy=5.05*sin(a)
    const X=x+dx,Y=y+dy
    // 六个独立的释放事件。逐次反算退壳当刻的弹底，不复用当前帧的倾角。
    const at=empty[i],h=cy+1.2+1.6*step(.14,.166,at)+dy
    p.eject('m32Case'+i,x+.91*5.05*cos(a),h,at,-43-i*6,29+i*6,.84,7+i*.85)
    if(t>=stops[i]&&t<stops[i+1])loaded=b.round(stops,[X,Y],.04)
    if(t>=stops[i+1])loaded=i+1
    if(t<at||i<loaded){
      const base=b.local('m32Base',X,Y,0,0,0,false,'m32Base'+i)
      base.k=face.k;base.alpha=open
      if(t<at)base.tone=.67
    }
  }
  p.partA=open
  if(t>=.858)p.move(.858,.887,lockX,lockY,'lid',rear.a)
  p.reach(.951,.969,0,-2.3,'press')
  p.returnGrip(.971,.999)
}
export const launchers={m32:six}
