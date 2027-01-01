// 枪内坐标原点在机匣，横向沿枪管，纵向朝下。
import {GUN} from '../arms.js'
import {standard} from '../rig-actions/standard.js'
import {long} from '../rig-actions/long.js'
import {step,mix,sin,cos} from '../rig-actions/math.js'
const base={q:1.18,range:[-.56,.88,10]}
// 每把枪的装填分段均为归一化进度。依次为摸到卡榫、解锁、拔净、收回、
// 拿新匣、到插口、挂住、锁定、摸柄、拉到底、复进、回握。
const box={...base,q:1.2,grip:[.2,5.4],hat:2,fire:'auto',reload:'drum'}
const charger={hat:1,fire:'bolt',reload:'strip',capacity:5,stack:10,rail:'rail5',round:'round',ball:3.5,
  loader:'clipMotion',motion:'standard',shots:[.18,.502,.598,.79],labels:['拉开枪栓','桥夹入槽','压弹','推栓顶夹']}
const extra={
  qbz191:{...box,title:'191 式自动步枪',q:1.24,hat:3,reload:'bottom',support:[20,1.6],stock:[-21,1],muzzle:[42.85,-2.64],sight:[5,-11.17],
    port:[11,3],hold:[2.4,7.7],travel:[2.3,11.2],button:[5,-.2],boltRelease:[3,-1.3],slap:[4.8,12.2],action:[12.7,-4.2,8],eject:[9,-3.4],
    times:[.09,.15,.217,.306,.353,.49,.566,.63,.834,.87,.919,.98],shots:[.146,.43,.588,.754],labels:['按扣','提匣','入井','拍实']},
  scarh:{...box,title:'SCAR-H',hat:3,reload:'bottom',support:[21,1.5],stock:[-21.65,.3],muzzle:[46.7,-2.8],sight:[2,-10],
    port:[11.75,3.7],hold:[.65,6.1],travel:[.93,11.7],button:[7,.09],boltRelease:[4.2,-2.94],slap:[1.1,10.2],action:[13.8,-3.66,9],eject:[10,-4.75],
    times:[.1,.159,.24,.32,.38,.523,.579,.648,.84,.874,.918,.989],shots:[.14,.46,.58,.836],labels:['按扣','托起重匣','推入','解脱空挂']},
  ak74:{...box,title:'AK-74',support:[20,1.6],stock:[-21.2,1.7],muzzle:[46.2,-1.75],sight:[14,-8],port:[13.3,1],
    hold:[-1.5,8.2],travel:[4.9,10.8],rock:-.53,button:[6.7,1.54],action:[11.85,-4.25,10.2],eject:[8,-3.8],boltBody:true,
    times:[.076,.143,.235,.33,.38,.51,.55,.65,.725,.82,.9,.98],shots:[.19,.52,.6,.81],labels:['前摆','挂前沿','后扣','拉栓']},
  vz58:{...box,title:'vz. 58',support:[19,1.6],stock:[-20.3,1.8],muzzle:[39.7,-1.65],sight:[13.6,-7],port:[12.7,1],
    hold:[-.34,8.6],travel:[6,11],rock:-.57,button:[6.2,1.6],action:[9.6,-6.2,8.6],eject:[9,-5.5],boltBody:true,
    times:[.082,.147,.23,.323,.387,.519,.566,.646,.755,.84,.911,.99],shots:[.19,.54,.62,.836],labels:['扳出','挂前沿','后扣','上拉柄']},
  g3:{...box,title:'G3A3',support:[21,1.2],stock:[-22.2,1],muzzle:[50.2,-2.2],sight:[1,-8],port:[11.5,1.8],
    hold:[.6,6.2],travel:[1,10.4],button:[7.3,2.2],action:[25,-6.12,11.6],left:true,eject:[9,-4.33],boltBody:true,
    times:[.065,.13,.215,.32,.38,.504,.56,.631,.75,.86,.93,.998],shots:[.2,.46,.595,.852],labels:['按榫','送匣','推实','左前拉柄']},
  famas:{...box,title:'FAMAS F1',q:1.26,support:[12,1.9],stock:[-22,.4],muzzle:[33.6,-2.6],sight:[3,-12.5],port:[-12.1,2.8],
    hold:[.65,7.4],travel:[.9,10.5],rear:true,button:[-8,3.3],action:[3.3,-7.9,6.2],eject:[-11,-3.1],boltBody:true,
    times:[.081,.148,.238,.34,.391,.55,.591,.67,.75,.824,.89,.984],shots:[.14,.227,.617,.81],labels:['按后扣','抽直匣','上推','提把内拉柄']},
  aug:{...box,title:'AUG A1',q:1.26,support:[13,5],stock:[-22.35,.6],muzzle:[33.2,-2.38],sight:[4,-12],port:[-12.35,3],
    hold:[2.2,7.8],travel:[3.9,10.7],rear:true,left:true,button:[-15.8,3.6],action:[9.45,-3.64,7.6],eject:[-10.6,-3],boltBody:true,
    times:[.092,.153,.25,.35,.405,.553,.599,.658,.766,.845,.9,.99],shots:[.105,.22,.612,.83],labels:['按后扣','斜抽','推入','左前拉柄']},
  ak12:{...box,title:'AK-12',hat:3,support:[20,1.7],stock:[-21.7,.6],muzzle:[46.2,-1.97],sight:[1,-9],port:[13.53,.8],
    hold:[-1.8,8.5],travel:[4.7,10.55],rock:-.49,button:[6.7,1.6],action:[11.93,-4,10.4],eject:[9,-3.7],boltBody:true,
    times:[.068,.13,.22,.314,.37,.5,.55,.63,.702,.796,.866,.957],shots:[.176,.499,.595,.781],labels:['扳出','挂前沿','后扣','拉柄']},
  type38:{...base,title:'三八式步枪',grip:[-3.6,2.3],support:[16,1.8],stock:[-21,2.7],muzzle:[62.5,-1.65],sight:[15,-6],
    action:[2.1,-4,9.5],knob:[2.1,-.5],port:[7.7,-5.4],eject:[8,-4.5],...charger},
  m1903:{...base,title:'春田 M1903',grip:[-3.6,2.5],support:[14.8,1.9],stock:[-20.5,2.8],muzzle:[50.6,-1.8],sight:[14,-7],
    action:[3.1,-4.1,10.1],knob:[.7,.95],port:[7,-5.3],eject:[7,-4.2],...charger,ball:5.59},
  rsc17:{...base,title:'RSC M1917 半自动步枪',hat:1,grip:[-4,2.6],support:[19,2],stock:[-20.7,3],muzzle:[65.4,-2.3],sight:[22,-5.3],
    port:[10,3],eject:[9,-4],action:[11.9,-3.6,9],fire:'semi',reload:'block',capacity:5,item:'rsc17_clip',stack:6.7,
    loader:'clipMotion',motion:'standard',cover:[14.55,2.8,8.4],lid:'rsc17_door',shots:[.22,.45,.55,.75],labels:['开仓盖','下方送夹','向上推入','扣盖']},
  sks:{...base,title:'SKS 半自动步枪',hat:2,grip:[-3.7,3.4],support:[17.4,2.3],stock:[-20.5,3],muzzle:[47.6,-1.8],sight:[13,-6.8],
    port:[7.9,-5.4],eject:[8,-4.2],action:[10.9,-4.1,8.5],fire:'semi',reload:'strip',capacity:10,stack:14.6,roundScale:.75,
    rail:'sks_rail',round:'round',loader:'clipMotion',motion:'standard',shots:[.38,.51,.607,.75],labels:['取长桥夹','入槽','压十发','复进']},
  svt40:{...box,title:'SVT-40',fire:'semi',q:1.18,grip:[-4,3],support:[18,2],stock:[-21,2.8],muzzle:[59,-2.1],sight:[14,-6.7],
    port:[14.65,1.65],hold:[-3.4,4.2],travel:[3.2,8.6],rock:-.34,button:[6.1,2.8],action:[11.7,-4,9.3],boltBody:true,eject:[9,-4],
    times:[.08,.14,.238,.335,.399,.521,.572,.643,.733,.824,.897,.98],shots:[.21,.53,.612,.818],labels:['解锁','前唇入槽','后扣','拉柄']},
  m16a1:{...box,title:'M16A1',reload:'bottom',support:[20,1],stock:[-21.9,1],muzzle:[48,-2.8],sight:[3,-10.3],port:[10.7,3],
    hold:[2,7],travel:[2,12],button:[4.7,.2],boltRelease:[3.7,-2],slap:[4.1,12.3],action:[9,-3.7,7.5],eject:[9,-3.7],
    times:[.1,.154,.214,.313,.36,.532,.58,.655,.838,.858,.91,.99],shots:[.135,.48,.6,.752],labels:['按扣','对准匣井','直推','拍底']},
  leef:{...base,title:'李-恩菲尔德 No.4',hat:2,grip:[-5,3.6],support:[14,2.6],stock:[-20,2.8],
    muzzle:[54,-1.7],sight:[5,-6.8],port:[8,-5.5],eject:[6,-5],action:[-1.2,-4.4,9.6],knob:[-2.6,1.2],ball:8,
    reload:'strip',fire:'bolt',capacity:5,clips:2,stack:10,rail:'rail5',round:'round',boltBody:true,
    boltTimes:[.056,.104,.175,.809,.884,.928,.992],shots:[.141,.342,.654,.86],labels:['抽栓','首夹入槽','次夹压弹','推栓上膛']},
  g43:{...box,title:'G43',q:1.18,grip:[-3.4,3.8],support:[16,2.8],stock:[-20,2.6],muzzle:[52,-2.2],sight:[7,-7.4],
    fire:'semi',port:[10.4,1.7],hold:[-1.55,4.8],travel:[-.4,8],button:[6.5,2.5],action:[7,-4.9,7.8],eject:[9,-4.6],left:true,
    times:[.083,.151,.208,.318,.374,.513,.55,.605,.71,.807,.861,.962],shots:[.185,.446,.583,.792],labels:['拔短匣','取匣','直推','左拉柄']},
  m14:{...box,title:'M14',q:1.18,grip:[-3.4,3.8],support:[20,3],stock:[-20.4,2.8],muzzle:[60,-2],sight:[5,-7.8],
    fire:'semi',port:[13.6,2],hold:[-2.4,6.4],travel:[4.4,9],rock:-.49,button:[6.1,3],action:[16.1,-2.4,9.8],eject:[11,-4.3],
    times:[.066,.138,.247,.352,.402,.548,.592,.676,.753,.835,.904,.987],shots:[.17,.59,.644,.835],labels:['扳出','挂前沿','向后扳','右拉柄']},
  m2c:{...box,title:'M2 卡宾枪',q:1.18,grip:[-3.2,3.6],support:[18,2],stock:[-19.2,2.3],muzzle:[41,-1.9],sight:[5.8,-5.6],
    port:[9.5,1.7],hold:[1.6,6.8],travel:[.9,8.4],button:[5.8,2],action:[12.2,-1.8,6.7],eject:[8,-3.7],
    times:[.053,.106,.166,.273,.313,.437,.477,.533,.635,.718,.762,.894],shots:[.139,.39,.51,.713],labels:['快拔','提新匣','推入','短拉柄']},
  stg44:{...box,title:'StG 44',support:[20,2.6],stock:[-20.5,1.6],muzzle:[42.4,-1.4],sight:[8.4,-8],
    port:[10.5,.8],hold:[1.7,8.6],travel:[2,13],button:[6.9,.8],action:[8,-5,10.6],eject:[9,-5],left:true,
    times:[.08,.144,.234,.352,.415,.568,.616,.684,.781,.868,.914,.989],shots:[.224,.489,.64,.86],labels:['下拔长匣','转腕','送弯匣','左拉柄']},
  qbz95:{...box,title:'95 式自动步枪',hat:3,q:1.26,support:[18.6,2.6],stock:[-21.6,.4],muzzle:[45.6,-2.4],sight:[7,-11],
    port:[-11.9,3],hold:[3.6,7.7],travel:[4,9.6],button:[-15.6,3],action:[6.8,-5.4,9.4],eject:[-8,-4],rear:true,
    times:[.096,.17,.25,.332,.398,.509,.572,.662,.755,.826,.886,.975],shots:[.101,.242,.616,.79],labels:['回肘按扣','抽后匣','腋下送匣','提把下拉柄']},
  fal:{...box,title:'FN FAL',support:[20,2.6],stock:[-20.8,1.2],muzzle:[57,-2],sight:[10.6,-8.9],
    port:[15.4,.6],hold:[-2.9,7.2],travel:[4.6,9.5],rock:-.4,button:[7.6,1.4],action:[11.9,-4.4,11.5],eject:[9,-4.3],left:true,
    times:[.071,.132,.219,.334,.395,.517,.562,.632,.747,.842,.9,.991],shots:[.179,.557,.607,.84],labels:['解锁','扣前唇','扳直','左前拉柄']},
  akm:{...box,title:'AKM',support:[19,2.6],stock:[-20.2,2],muzzle:[43.4,-1.4],sight:[15,-7.3],
    port:[13,1],hold:[-.8,7.8],travel:[5.6,10.7],rock:-.61,button:[6.7,1.4],action:[11.4,-4,10.7],eject:[8,-3.4],
    times:[.074,.14,.228,.324,.376,.505,.555,.654,.722,.803,.873,.976],shots:[.079,.186,.552,.615],labels:['拇指顶榫','前摆卸匣','挂前沿','后扳入锁']},
  hk416:{...box,title:'HK416',hat:3,q:1.26,support:[20,2.6],stock:[-20.7,1],muzzle:[47,-2.6],sight:[7,-9.4],
    reload:'bottom',port:[10,1.4],hold:[2.2,7.5],travel:[1.6,12],button:[5.6,.3],action:[8.5,-3.4,6.8],eject:[9,-3.4],boltRelease:[4,-2.1],slap:[5,14.1],
    times:[.112,.169,.22,.324,.361,.531,.59,.659,.84,.872,.918,.994],shots:[.148,.45,.637,.764],labels:['按释放钮','提匣','推到底','拍匣底']},
  fg42:{...box,title:'FG 42',grip:[-2.6,5],support:[20.6,2.6],stock:[-22.3,-1],muzzle:[54,-2.4],sight:[5.2,-6.9],
    reload:'side',port:[11.7,.7],hold:[-1,1.25],travel:[-6.2,2.8],button:[8.6,.2],action:[16.1,-4,9.3],eject:[14,-4],
    times:[.065,.128,.213,.323,.367,.539,.584,.656,.753,.849,.895,.978],shots:[.203,.476,.614,.841],labels:['左侧抽出','翻腕','横推入槽','右拉柄']},
  an94:{...box,title:'AN-94',hat:3,support:[19,3],stock:[-21.6,1.1],muzzle:[52.2,-3],sight:[6,-7.5],
    port:[12.6,1],hold:[-.5,7.5],travel:[6.2,11.3],rock:-.37,cant:.13,button:[6.3,1.2],action:[9.6,-4.4,8.5],eject:[8,-3.6],
    times:[.069,.139,.205,.317,.386,.522,.593,.646,.736,.819,.864,.968],shots:[.184,.511,.621,.816],labels:['斜拔','右偏对口','扳后沿','拉柄']}
}
for(const [id,g] of Object.entries(extra)){
  g.motion??='long'
  g.rl=GUN[id].rl||60/GUN[id].rpm
  if(g.times){g.item=id+'_mag';g.capacity=GUN[id].mag}
}
export default {
  ...extra,
  gew98:{...base,title:'Gewehr 98',grip:[-3.4,3.2],support:[13,2.6],stock:[-19,2],muzzle:[58,-1.6],sight:[8,-5.8],port:[7,-5.4],eject:[3,-5],
    hat:1,fire:'bolt',reload:'strip',capacity:5,stack:10,rail:'rail5',round:'round',action:[4.6,-4,9.4],ball:8,shots:[.118,.207,.515,.6]},
  m1:{...base,title:'M1 加兰德',grip:[-3.4,3.8],support:[14.4,3],stock:[-19,2],muzzle:[52,-2],sight:[7,-6],port:[9,-5.4],eject:[9,-5],
    hat:2,fire:'semi',reload:'block',capacity:8,stack:6.4,item:'block',action:[8,-4.1,7],shots:[.32,.48,.593,.685]},
  m4a1:{...base,title:'M4A1',q:1.26,grip:[.2,5.4],support:[15.4,1.4],stock:[-19,2],muzzle:[43.4,-2.4],sight:[7,-11],port:[12,8],eject:[8,-3],
    hat:3,fire:'auto',reload:'bottom',capacity:30,item:'mag',action:[8,-3,4],button:[4.7,.4],boltRelease:[4,-2],hold:[.7,3.1],travel:[0,11],slap:[2.7,6.2],shots:[.144,.483,.63,.753]},
}

// 漏夹从下方进时，盖绕前销下翻，手退出后才回扣。桥夹留在上沿，逐发压入。
function under(p,g,t){
  const [x,y]=g.port,[u,v,r]=g.cover
  const a=-1.46*step(.11,.23,t)*step(.798,.681,t)
  const X=p.gx(u,v)-p.q*r*cos(p.e+a),Y=p.gy(u,v)-p.q*r*sin(p.e+a)
  p.cover=a
  p.reach(.009,.062,u-r,v,'button')
  p.move(.064,.105,X,Y,'lid')
  p.move(.239,.341,p.waistX,p.waistY,'clip',.37)
  const up=step(.345,.487,t),push=step(.501,.602,t)
  const h=(g.stack+1.1)*(1-push)
  const bx=mix(p.waistX,p.gx(x-1.5*(1-up),y+h),up),by=mix(p.waistY,p.gy(x,y+h),up)
  p.move(.341,.345,bx,by,'clip',mix(.37,p.e,up))
  if(t>=.345&&t<.603){
    p.ammo={x:bx,y:by,a:p.ha}
    p.contact=[g.item,0,0]
  }
  p.move(.605,.675,X,Y,'lid')
  if(t>=.105&&t<=.236||t>=.675&&t<=.798)p.contact=[g.lid,u-r,v]
  p.pull=g.action[2]*step(0,.06,t)*step(.928,.868,t)
  p.reach(.804,.862,g.action[0]-p.pull,g.action[1],'handle')
  p.returnGrip(.933,.994)
  p.eject(p.gun+'_empty',x,y+2,.226,23,52,1,5)
}
function charge(p,reload){
  const g=p.config,t=p.t,[ax,ay,d]=g.action
  p.depth=1
  if(g.knob){
    p.pull=d*(reload?step(.135,.21,t)*step(.824,.738,t):step(.264,.414,t)*step(.695,.54,t))
    p.turnAngle=1.46*(reload?step(.072,.13,t)*step(.89,.83,t):step(.14,.25,t)*step(.818,.704,t))
  }else if(!reload){
    standard.action(p,false);p.pull=d*p.rec;return
  }
  if(g.cover){under(p,g,t);return}
  // 共用瞄准与压弹曲线，栓柄球心按各自的弯度和直柄投影计算。
  standard.action(p,reload)
  if(g.knob){
    const [x,y]=g.knob,a=p.e+p.turnAngle
    const X=p.gx(ax-p.pull,ay)+p.q*((x-ax)*cos(a)-(y-ay)*sin(a))
    const Y=p.gy(ax-p.pull,ay)+p.q*((x-ax)*sin(a)+(y-ay)*cos(a))
    if(!reload||t<.347||t>=.676){
      const u=!reload?step(.043,.132,t)*step(.965,.854,t):t<.347?step(.018,.066,t)*step(.347,.223,t):step(.676,.729,t)*step(.992,.909,t)
      p.joints.H[0]+=u*(X-p.joints.socket[0]);p.joints.H[1]+=u*(Y-p.joints.socket[1])
      if(u===1)p.contact=[p.gun+'_handle',x,y]
    }
  }else p.pull=d*step(0,.044,t)*step(.776,.714,t)
}
function clipParts(p,reload){
  const g=p.config,t=p.t,q=p.q,[x,y]=g.port,[u,v]=g.action
  p.gunPart(p.gun+'_bolt',-p.pull)
  p.flat(p.gun+'_handle',p.gx(u-p.pull,v),p.gy(u-p.pull,v),p.e+p.turnAngle,q,u,v)
  if(g.cover){
    const [cx,cy]=g.cover
    p.flat(g.lid,p.gx(cx,cy),p.gy(cx,cy),p.e+(reload?p.cover:0),q,cx,cy)
    if(p.ammo){
      const a=p.ammo,m=p.flat(g.item,a.x,a.y,a.a,q)
      m.loose=true
      if(t>.48)m.cut(p.gx(x,y),p.gy(x,y),sin(p.e),-cos(p.e))
    }
    return
  }
  const start=g.knob?.347:.291
  if(!reload||t<start)return
  const c=cos(p.loadA),s=sin(p.loadA),X=p.loadX,Y=p.loadY
  function show(m){
    m.loose=t<.514
    if(t<start+.042)m.cut(p.waistX+13-37*step(start,start+.042,t),p.waistY,-1,0)
    return m
  }
  if(g.reload==='block'){
    if(t<.65){
      const m=show(p.flat(g.item,X,Y,p.loadA,.89,0,-1))
      if(t>.49)m.cut(p.gx(x,y),p.gy(x,y),-sin(p.e),cos(p.e))
    }
    return
  }
  const seat=step(.472,.514,t),h=g.stack,k=q*(g.roundScale||1)
  if(t<.764)show(p.flat(g.rail,mix(X-q*(2.9*c+h*s),p.gx(x-2.9,y),seat),
    mix(Y+q*(h*c-2.9*s),p.gy(x-2.9,y),seat),p.loadA,q))
  for(let i=0;i<g.capacity;i++){
    const l=(i+.5)*h/g.capacity
    if(l>h*(1-p.pressed)+.72)break
    const m=show(p.flat(g.round,X-s*l*q,Y+c*l*q,p.loadA,k,0,0,p.gun+'Round'+i))
    if(t>=.51)m.cut(p.gx(x,y),p.gy(x,y),-sin(p.e),cos(p.e))
  }
}
export const clipMotion={...standard,adjust:long.adjust,action:charge,hardware:clipParts,
  held:p=>p.config.cover?p.ammo&&p.config.item:standard.held(p)}
