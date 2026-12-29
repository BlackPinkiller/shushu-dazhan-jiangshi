import {GUN} from '../arms.js'

const base={posture:'prone',q:1.12,range:[-.08,.6,5],hat:3,grip:[0,5],fire:'semi'}
const scoped={...base,grip:[-3.4,3.2],fire:'single',reload:'tube',item:'round',hold:[-1.8,0],ball:8}
// 共用模板的 tube、side 和 drum 会在同一帧占用握栓的手。
// boltTimes 供长枪实例依序执行抬栓、后拉、装填、复进和压柄。
const guns={
  gew98s:{...scoped,title:'Gew 98 狙击步枪',hat:1,support:[14,2.3],stock:[-19.7,2.7],muzzle:[58,-1.6],sight:[6,-8.2],
    port:[8.6,-3.7],eject:[7,-4],action:[4.6,-4,9.6],knob:[3.2,.8],boltTimes:[.055,.097,.158,.817,.893,.947,.994],
    feeds:[.216,.329,.437,.544,.653,.773],shots:[.126,.278,.596,.906],labels:['开栓','镜下送弹','第四发','压柄']},
  mosin:{...scoped,title:'莫辛-纳甘 91/30',legacy:'u_fire',hat:2,support:[14,2.5],stock:[-20.6,2.8],muzzle:[62,-1.6],sight:[6.4,-9.6],
    port:[6.2,-3.8],eject:[7,-4],action:[4.4,-4,10.9],knob:[2,3.4],boltBody:true,boltTimes:[.049,.105,.172,.801,.891,.938,.996],
    feeds:[.224,.33,.431,.529,.634,.756],shots:[.152,.381,.712,.845],labels:['后拉','托第二发','末发压入','送栓']},
  ptrd:{...base,title:'PTRD-41',hat:2,support:[21,1.9],stock:[-24.9,1.1],muzzle:[113,-2.6],sight:[4,-8.5],
    heavy:true,pivot:[45,0],stand:[13,7],fire:'single',reload:'single',item:'ptrd_round',hold:[-3,0],gap:15,
    port:[17.8,-3.8],eject:[12,-4],action:[8,-3.8,16.4],knob:[5.2,3.4],ball:8,boltBody:true,autoOpen:true,
    boltTimes:[0,.056,.148,.691,.849,.927,.998],shots:[.319,.485,.788,.895],labels:['取大弹','入膛口','向前推栓','压下栓柄']},
  ntw:{...base,title:'NTW-20',support:[28,2.6],stock:[-26.3,-.6],muzzle:[93,-3],sight:[4,-14],
    heavy:true,pivot:[40,-.5],stand:[14,8],fire:'single',reload:'side',port:[21.5,2.5],hold:[-1.3,1.4],travel:[-8.5,3.3],button:[15.8,1],
    action:[9,-4.4,15.6],knob:[5.8,3.8],eject:[14,-4.5],ball:8,boltBody:true,boltWrist:1.55,boltTimes:[.051,.095,.177,.768,.884,.938,.996],
    times:[.232,.277,.349,.445,.489,.605,.652,.711],shots:[.147,.334,.631,.826],labels:['长拉栓','横抽重匣','顶住侧槽','推栓']},
  awm:{...base,title:'AWM',legacy:'u_fire',support:[18.8,2.6],stock:[-23.2,.6],muzzle:[69,-2.8],sight:[4,-11],
    pivot:[34,1],stand:[14,7],fire:'single',reload:'drum',port:[13,1.8],hold:[-1.25,5.1],travel:[-.4,8.4],button:[8.6,2.4],action:[2,-4,14.2],
    knob:[-.9,3.6],ball:8,eject:[12,-4],boltTimes:[.047,.094,.19,.735,.874,.929,.993],
    times:[.244,.289,.348,.427,.464,.581,.612,.67],shots:[.18,.334,.638,.83],labels:['拉到底','下取短匣','推入','长行程复进']},
  svd:{...base,title:'SVD',hat:2,grip:[-2.3,5],support:[17.6,1.6],stock:[-20.7,1.2],muzzle:[61,-2.2],sight:[4,-10.4],
    pivot:[30,1],stand:[12.6,6.6],reload:'drum',port:[15,.8],hold:[-4.35,5.55],travel:[3.9,8.4],button:[7.4,1.9],rock:-.46,
    action:[10.4,-3.8,10.4],eject:[8,-3.6],times:[.085,.157,.22,.341,.39,.528,.586,.653,.743,.832,.9,.984],
    shots:[.192,.57,.626,.815],labels:['摆出','挂前沿','后扳锁住','右拉柄']},
  m82:{...base,title:'巴雷特 M82A1',support:[21,2.4],stock:[-21.8,-.4],muzzle:[75,-2.6],sight:[5,-11],
    heavy:true,pivot:[36,1.4],stand:[13,7.4],reload:'drum',port:[14.2,1.8],hold:[-.5,5.2],travel:[.5,12.1],button:[8.2,1.8],
    action:[14.6,-3.6,16.3],eject:[12,-3.5],brace:[18.4,8.1],times:[.084,.158,.243,.345,.409,.555,.585,.656,.749,.888,.94,.998],
    shots:[.225,.529,.636,.887],labels:['双手卸匣','托起重匣','推实','拉到底']},
  lahti:{...base,title:'拉蒂 L-39',legacy:'u_fire',hat:2,grip:[0,6],support:[19,2.8],stock:[-27.1,-1],muzzle:[90,-3],sight:[.6,-11.7],
    heavy:true,pivot:[38,0],stand:[12,4],runner:'ski',reload:'top',port:[14,-8.3],hold:[.4,-6.8],travel:[1.2,-13.6],button:[8.6,-8],
    action:[-6,0,8],crank:[-8,4],eject:[12,2],times:[.069,.128,.22,.35,.411,.559,.603,.68,.753,.92,.944,.997],
    shots:[.212,.552,.647,.856],labels:['垂直拔匣','举匣对口','下压','转摇把']}
}
for(const [id,g] of Object.entries(guns)){
  g.capacity=GUN[id].mag
  g.motion='long'
  g.rl=GUN[id].rl||60/GUN[id].rpm
  if(g.times)g.item=id+'_mag'
}
export default guns
