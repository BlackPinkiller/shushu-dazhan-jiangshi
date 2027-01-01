export default {
  gm94:{title:'GM-94 榴弹发射器',q:1.3,range:[-.65,.45,9],lob:true,hat:3,grip:[0,5],support:[19,3],stock:[-24,0],
    muzzle:[33,-.64],sight:[9,-9],port:[4,-8.5],eject:[6,2],fire:'pump',reload:'tube',capacity:4,item:'gm94Round',hold:[-2,0],
    topFeed:true,caseItem:'gm94Case',caseVelocity:[53,113],pump:'gm94Pump',action:[2,-1.8,-6.8],shots:[.158,.201,.556,.899],labels:['取弹','上方送弹','压入','向前推']},
  xm25:{title:'XM25 榴弹发射器',q:1.3,range:[-.65,.45,9],lob:true,hat:3,grip:[0,5],support:[17,6],stock:[-23,0],
    muzzle:[34.6,-2.5],sight:[1,-13.4],port:[-12,3.44],eject:[-6,-3.21],fire:'semi',reload:'drum',motion:'long',rear:true,boltBody:true,
    capacity:5,item:'xm25_mag',button:[-6,2],hold:[0,5.7],travel:[0,11],action:[11,-4.83,6.5],
    times:[.081,.146,.226,.326,.4,.54,.6,.652,.792,.86,.919,.98],shots:[.193,.49,.611,.833],labels:['按后扣','提匣','插入托下','拉柄']},
  m79:{title:'M79',q:1.2,range:[-.65,.45,9],lob:true,grip:[-3,4.2],support:[16,2.6],stock:[-23,2],muzzle:[31,-3.4],sight:[17,-12],port:[8,-3.4],eject:[8,-3.4],
    hat:2,fire:'single',reload:'break',capacity:1,item:'grenade',hold:[-2,0],barrel:'barrel',hinge:[9,1,.65],action:[2,-5,3],shots:[.17,.44,.58,.755]},
  m32:{motion:'parts',title:'M32 六连发',q:1.36,range:[-.65,.45,9],lob:true,grip:[.2,5.2],support:[22,5],stock:[-19,0],muzzle:[37,-3.4],sight:[10,-16],port:[10.9,3.4],eject:[4,-1.6],
    hat:3,fire:'semi',reload:'revolver',capacity:6,item:'grenade',hold:[-2,0],cylinder:'m32Cylinder',action:[10.9,-1.6,0],shots:[.121,.191,.485,.927]}
}
