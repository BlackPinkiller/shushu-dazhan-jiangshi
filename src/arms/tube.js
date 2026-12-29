const base={range:[-.05,.75,5],fire:'single',reload:'single',capacity:1,hat:2,
  grip:[-.7,2.1],stock:[-14,-2],eject:[-30,-6],action:[0,0,0]}
export default {
  rpg7:{...base,title:'RPG-7 火箭筒',q:1.12,support:[12.6,1],muzzle:[60,-6],sight:[-4,-12],
    port:[24,-6],item:'rpg7Head',hold:[33,-6],rear:[-42,-6],shots:[.24,.43,.61,.8],labels:['取弹','举起','对口','压入']},
  pzf100:{...base,title:'铁拳 100',legacy:'u_gren',q:1.14,grip:[1,-6],support:[16,-6],muzzle:[57,-6],sight:[13,-12],
    port:[30,-6],item:'pzfHead',hold:[37,-6],rear:[-31,-6],shots:[.18,.36,.57,.76],labels:['扶管','取弹头','对接口','旋紧']},
  rpoa:{...base,title:'RPO-A 什米尔',q:1.1,hat:3,grip:[-.5,5],support:[21.8,4],muzzle:[41,-5],sight:[5,-13],
    port:[-38,-5],item:'rpoa',rear:[-38,-5],shots:[.14,.29,.48,.72],labels:['脱肩','抛筒','摸新筒','提起']},
  carlg:{...base,title:'卡尔古斯塔夫 M4',legacy:'u_gren',q:1.1,hat:3,support:[19,3.6],muzzle:[46,-6],sight:[2,-14.4],
    port:[-26,-6],item:'carlgRound',hold:[4,0],rear:[-39,-6],shots:[.19,.37,.58,.83],labels:['开尾盖','抽弹','推进','扣盖']},
  m202:{...base,title:'M202 闪光',legacy:'u_fire',q:1.02,capacity:4,fire:'semi',grip:[-.5,7],support:[15,7],muzzle:[32,-6.6],sight:[4,-19],
    port:[-27,-6.6],item:'m202Clip',hold:[2,0],rear:[-27,-6.6],shots:[.18,.42,.63,.81],labels:['抽空匣','取四联匣','对轨','推到底']}
}
