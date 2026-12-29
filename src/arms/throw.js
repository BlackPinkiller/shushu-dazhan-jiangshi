// 武器沿局部 x 轴放置。release 是整段投掷的出手进度，和枪位冷却的零点相接。
const hand = {
  q:1.25, range:[-.88,.38,6], legacyAngles:[0,0,0,0,0,0], hat:1,
  fire:'single', reload:'single', capacity:1, grip:[0,0], stock:null,
  sight:[0,0], muzzle:[0,0], action:[0,0,0], eject:[0,0]
}
export default {
  stick:{...hand,title:'M1915 木柄手榴弹',item:'stick',support:[-9,0],port:[-9,0],release:.625,
    shots:[.16,.23,.49,.625],labels:['拧盖','拉弦','后引','出手']},
  mills:{...hand,title:'米尔斯手榴弹',legacy:'u_gren',item:'mills',support:[11.4,4.2],port:[11.4,4.2],release:.52,
    shots:[.14,.23,.41,.52],labels:['扣环','拔销','抬肘','出手']},
  rg:{title:'M7 枪榴弹发射器',q:1.1,range:[-.9,.12,4],legacyAngles:[-.62,-.66,-.38,-.38],hat:2,
    fire:'single',reload:'single',capacity:1,item:'rgRound',hold:[60,-2],grip:[-3.8,3.4],support:[14,2.4],
    stock:[-20,4],muzzle:[80.6,-2],sight:[5,-7],port:[52,-2],eject:[10,-4.2],action:[14,-4.2,6],
    shots:[.18,.41,.62,.79],labels:['提弹','套入','取空包弹','压弹']}
}
