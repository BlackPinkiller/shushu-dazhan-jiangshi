const {sin,cos,sqrt,atan2,PI,abs,min,max}=Math,rad=PI/180
const clamp=x=>max(0,min(1,x)),mix=(x,y,u)=>x+(y-x)*u
function step(a,b,t){const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
// 每两项为进度和位置。关键点表只建一次，停顿用同值的相邻两点表示。
const curves={
  lowerGun:[0,0,.035,-.03,.16,1.028,.21,1,.825,1,.956,-.027,1,0],
  recoil:[0,0,.035,1,.105,.33,.18,-.09,.25,0],
  weightShift:[0,0,.18,0,.24,1,.32,0,.66,0,.7,.72,.75,-.26,.81,0,.9,.7,1,0],
  loadLift:[0,0,.072,0,.119,1.06,.135,1,.834,1,.884,-.045,.902,0],
  boltLift:[0,0,.14,0,.245,1.05,.27,1,.728,1,.82,-.04,.85,0],
  loadPull:[0,0,.14,0,.201,1.018,.217,1,.738,1,.812,-.025,.835,0],
  boltPull:[0,0,.276,0,.414,1.02,.444,1,.54,1,.687,-.026,.718,0],
  lidAngle:[0,0,.103,0,.212,1.39,.24,1.32,.635,1.32,.706,-.027,.73,0],
  chargingHandle:[0,10,.779,10,.839,-1.3,.86,-1,.9,10.4,.915,10],
  seatMag:[0,0,.584,0,.64,1.045,.669,1]
}
function key(t,v){
  for(let i=2;i<v.length;i+=2)if(t<=v[i])return mix(v[i-1],v[i+1],step(v[i-2],v[i],t))
  return v[v.length-1]
}
const len=(x,y)=>sqrt(x*x+y*y)
const link=(p,x,y)=>{p[0]=x;p[1]=y;return p}
export {sin,cos,sqrt,atan2,PI,abs,min,max,rad,clamp,mix,step,curves,key,len,link}
// 递弹共用同一段举手、压入和抽手节拍。每种枪只决定各发的起止进度。
export function feed(p,u){
  p.feedUp=step(.08,.515,u);p.lock=step(.55,.716,u);p.feedBack=step(.77,1,u)
  p.toolK=u>.04&&u<.74?1:0
}
// 以匣口为基准求手指接触点，再沿袋口的弧线带走。
export function box(p,x,y,hx,hy,sx,sy,a,bag,bowX,bowY){
  const c=cos(a),s=sin(a),curve=sin(PI*bag)*(1-.83*max(0,p.pace))
  p.boxX=mix(p.gx(x,y)+hx*sx*c-hy*sy*s,p.waistX,bag)+curve*bowX
  p.boxY=mix(p.gy(x,y)+hx*sx*s+hy*sy*c,p.waistY,bag)+curve*bowY
}
