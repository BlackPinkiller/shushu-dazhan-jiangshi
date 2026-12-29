// 俯视为正的画笔坐标，以 g 图的炮轴为原点。单独导出，避免被 rig-data 当作手持枪重画。
export default {}
function mount(style,x,y,port,hinge,handle){
  return {kind:'hmg',style,grip:[x,y+1.6],support:[x+1.2,y-2.7],port,hinge,handle}
}
export const heavy={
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
