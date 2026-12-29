// hose 是软管中心线长。tap、inlet 分别在背罐和喷枪的原画笔坐标中。
import {GUN} from '../arms.js'
const base={range:[-.1,1.16,7],q:1.14,fire:'auto',reload:'single',capacity:1,hat:2,stock:[-16,1],
  sight:[8,-5],port:[-14,0],eject:[0,0],action:[0,0,0],item:'fuelValve',tap:[-10.6,15],
  inlet:[-14,0],hose:76,shots:[.19,.39,.68,.88],labels:['关阀','换罐','接管','开阀']}
const table={
  m2f:{grip:[-.4,5.5],support:[22,5],muzzle:[46.4,0]},
  lpo:{q:1.12,grip:[-.4,6],support:[20,1],muzzle:[56,-1.4],inlet:[-21,4],tap:[-12,19],hose:79},
  grof:{hat:1,grip:[1,0],support:[21,0],muzzle:[51,0],inlet:[-13,0],tap:[2,8],hose:77},
  type41:{legacy:'u_fire',grip:[-1,0],support:[18,0],muzzle:[49.4,0]},
  livens:{legacy:'u_fire',q:1.1,hat:1,grip:[-6,3],support:[12,3],muzzle:[56,0],inlet:[-24,12],tap:[20,-30],hose:87,fulcrum:[9,2],
    labels:['关阀','退接头','压接头','开阀']}
}
for(const [key,d] of Object.entries(table)){
  const g=GUN[key]
  table[key]={...base,...d,title:g.name,rl:g.off,spray:g.on,pack:key+'Tank'}
}
export default table
