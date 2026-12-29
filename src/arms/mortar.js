export default {}
export const MO=[0,1,0,1,2,3,4,5,6,7,8,9,10,11,10,12,13]
function tube(weight){return {kind:'mort',weight,angle:-1.05}}
export const mortar={
  stokes:tube(.73),grw34:tube(.87),pm38:tube(1.18),m252:tube(.9),m120:tube(1.24),m2_107:tube(1.12),
  // AMOS 炮塔左侧的装填舱，矢车菊的四发导槽。两者的 b 图都整体下沉。
  amos:{kind:'amos',weight:1.18,angle:-.98,port:[12,-42]},
  vasilek:{kind:'vasilek',angle:-.62,port:[45.46,-57.7]}
}
