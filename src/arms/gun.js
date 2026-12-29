export default {}
// 对应 arms3.py 炮尾的后缘、手柄、瞄具。无坐力炮按炮尾的喷口定避让方向。
function breech(q,x,y,h,v,s,t,weight,vent=false){
  return {kind:'gun',port:[x*q,y*q],handle:[h*q,v*q],sight:[s*q,t*q],weight,vent}
}
export const artillery={
  m1916:breech(1.3,-24,-2,-22,6,-13,-9.6,.7),
  leig18:breech(1.3,-31,-1,-26,-1,-13,-17,.95),
  t92:breech(1.3,-28,-1.5,-26,8,-10,-16,.9),
  zis3:breech(1.2,-35,-2,-32,8.6,-14,-18,1),
  m40rr:breech(1.12,-61,-4,-54,1,-22,-13,1.08,true),
  nap12:breech(1.25,-49,0,-46,0,-30,-12,1.13),
  ontos:breech(1.15,-49,3,-43,7,-14,-24,1.02,true)
}
