const base={posture:'bags',q:1.18,range:[-.12,.86,8],grip:[-.3,5.4],hat:2,fire:'auto',heavy:true}
export default {
  mg42:{...base,title:'MG42',support:[12,3.4],stock:[-21,1.6],muzzle:[58,-2.6],sight:[13,-10],port:[8,-5.6],eject:[9,-1],pivot:[45,0],stand:[18.4,7],cover:[15,-7,13],
    reload:'belt',capacity:50,item:'link',lid:'cover',action:[10,-1,11],shots:[.206,.465,.708,.85]},
  bren:{...base,title:'布伦',support:[11,3.2],stock:[-22,2],muzzle:[55,-2.2],sight:[5,-8],port:[10.6,-5],eject:[13,2],pivot:[40,0],stand:[18.6,7],
    reload:'top',capacity:30,item:'banana',hold:[3.4,-11],travel:[3,-11],action:[14,-1,8],shots:[.18,.495,.59,.842]},
  dp27:{...base,title:'DP27',legacy:'u_lmg',support:[12,3],stock:[-22.8,3],muzzle:[57,-2.6],sight:[-2,-9],port:[10,-7.6],eject:[12,1],pivot:[42,-.4],stand:[17.6,7],
    reload:'pan',capacity:47,item:'pan',hold:[-8,-.8],travel:[1,-9],action:[12,-1.4,8],shots:[.19,.495,.59,.842]},
  zb26:{motion:'parts',...base,title:'ZB-26',legacy:'u_lmg',hat:1,support:[11.1,2.1],stock:[-22.4,2],muzzle:[53,-2.4],sight:[4,-6],port:[10.8,-5.2],eject:[13,2],pivot:[41,0],stand:[18.4,7],
    reload:'top',capacity:20,item:'zb26Mag',hold:[.4,-9.6],travel:[.4,-9],action:[17.8,-1,7],shots:[.186,.467,.59,.822]},
  lewis:{motion:'parts',...base,title:'刘易斯 Mk I',hat:1,support:[12.2,1.6],stock:[-22,1.6],muzzle:[57,-2.6],sight:[-1,-7],port:[10.3,-6.4],eject:[8,-1],pivot:[36,1.5],stand:[17,6.5],
    reload:'pan',capacity:47,item:'lewisPan',hold:[-7.4,-4.3],travel:[.3,-8.2],action:[8.7,-1.2,6.1],shots:[.204,.514,.702,.868]},
  m249:{motion:'parts',...base,title:'M249',hat:3,support:[15.4,1.6],stock:[-20.4,1],muzzle:[49.6,-2.6],sight:[6,-12.8],port:[6.6,-2.4],eject:[8,.8],pivot:[33,0.4],stand:[18.4,6.4],
    reload:'belt',capacity:200,item:'link',links:6,lid:'m249Lid',cover:[16,-6,14],action:[13,-2,9],shots:[.179,.417,.593,.785]},
  m60:{motion:'parts',...base,title:'M60',legacy:'u_lmg',support:[19,2.1],stock:[-22.8,.4],muzzle:[56,-2.8],sight:[11.6,-11.5],port:[7,-5],eject:[10,1],pivot:[47,-0.6],stand:[18.4,6.8],
    reload:'belt',capacity:100,item:'link',links:15,lid:'m60Lid',cover:[16,-6.8,16],action:[11,-4.4,10],shots:[.225,.437,.673,.878]},
  qjy88:{motion:'parts',...base,title:'88 式通用机枪',legacy:'u_lmg',hat:3,support:[18.5,1.6],stock:[-22,.8],muzzle:[57,-2.8],sight:[6,-12],port:[6,-4],eject:[8,1.4],pivot:[40,0.6],stand:[18,6.6],
    reload:'belt',capacity:200,item:'link',links:5,lid:'qjy88Lid',cover:[14.5,-6.2,14.6],action:[12.8,-2.1,8.2],shots:[.172,.382,.548,.852]},
  pkm:{motion:'parts',...base,title:'PKM',support:[13,2],stock:[-22.4,1.4],muzzle:[56,-3],sight:[5,-8.1],port:[9,-3.4],eject:[7,1],pivot:[36,2],stand:[17.4,6.6],
    reload:'belt',capacity:200,item:'link',links:6,lid:'pkmLid',cover:[15,-6.4,15],action:[12.4,-1,10.3],shots:[.195,.449,.601,.891]},
  bar:{motion:'parts',...base,title:'M1918A2 勃朗宁',legacy:'u_lmg',grip:[-5.4,3],support:[20.2,2.1],stock:[-23,2.8],muzzle:[57,-3],sight:[-1.4,-8.8],port:[11.2,1],eject:[11,-4],pivot:[47,-1],stand:[18.4,7],
    reload:'bottom',capacity:20,item:'barMag',hold:[.2,6.5],travel:[.6,12],button:[6,1],slap:[.5,10.6],boltRelease:[11,-4.4],action:[11,-4.4,7],shots:[.143,.424,.59,.823]}
}
