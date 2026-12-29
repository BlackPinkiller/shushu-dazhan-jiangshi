// 枪内坐标原点在机匣，横向沿枪管，纵向朝下。
import {GUN} from '../arms.js'
const base={q:1.18,range:[-.56,.88,10]}
// 每把枪的装填分段均为归一化进度。依次为摸到卡榫、解锁、拔净、收回、
// 拿新匣、到插口、挂住、锁定、摸柄、拉到底、复进、回握。
const box={...base,legacy:'u_rifle',q:1.2,grip:[.2,5.4],hat:2,fire:'auto',reload:'drum'}
const extra={
  leef:{...base,legacy:'u_rifle',title:'李-恩菲尔德 No.4',hat:2,grip:[-5,3.6],support:[14,2.6],stock:[-20,2.8],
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
  stg44:{...box,title:'StG 44',legacy:'units',support:[20,2.6],stock:[-20.5,1.6],muzzle:[42.4,-1.4],sight:[8.4,-8],
    port:[10.5,.8],hold:[1.7,8.6],travel:[2,13],button:[6.9,.8],action:[8,-5,10.6],eject:[9,-5],left:true,
    times:[.08,.144,.234,.352,.415,.568,.616,.684,.781,.868,.914,.989],shots:[.224,.489,.64,.86],labels:['下拔长匣','转腕','送弯匣','左拉柄']},
  qbz95:{...box,title:'95 式自动步枪',hat:3,q:1.26,support:[18.6,2.6],stock:[-21.6,.4],muzzle:[45.6,-2.4],sight:[7,-11],
    port:[-11.9,3],hold:[3.6,7.7],travel:[4,9.6],button:[-15.6,3],action:[6.8,-5.4,9.4],eject:[-8,-4],rear:true,
    times:[.096,.17,.25,.332,.398,.509,.572,.662,.755,.826,.886,.975],shots:[.101,.242,.616,.79],labels:['回肘按扣','抽后匣','腋下送匣','提把下拉柄']},
  fal:{...box,title:'FN FAL',support:[20,2.6],stock:[-20.8,1.2],muzzle:[57,-2],sight:[10.6,-8.9],
    port:[15.4,.6],hold:[-2.9,7.2],travel:[4.6,9.5],rock:-.4,button:[7.6,1.4],action:[11.9,-4.4,11.5],eject:[9,-4.3],left:true,
    times:[.071,.132,.219,.334,.395,.517,.562,.632,.747,.842,.9,.991],shots:[.179,.557,.607,.84],labels:['解锁','扣前唇','扳直','左前拉柄']},
  akm:{...box,title:'AKM',legacy:'units',support:[19,2.6],stock:[-20.2,2],muzzle:[43.4,-1.4],sight:[15,-7.3],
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
  g.motion='long'
  g.rl=GUN[id].rl||60/GUN[id].rpm
  if(g.times){g.item=id+'_mag';g.capacity=GUN[id].mag}
}
export default {
  gew98:{...base,title:'Gewehr 98',grip:[-3.4,3.2],support:[13,2.6],stock:[-19,2],muzzle:[58,-1.6],sight:[8,-5.8],port:[7,-5.4],eject:[3,-5],
    hat:1,fire:'bolt',reload:'strip',capacity:5,stack:10,rail:'rail5',round:'round',action:[4.6,-4,9.4],ball:8,shots:[.118,.207,.515,.6]},
  m1:{...base,title:'M1 加兰德',grip:[-3.4,3.8],support:[14.4,3],stock:[-19,2],muzzle:[52,-2],sight:[7,-6],port:[9,-5.4],eject:[9,-5],
    hat:2,fire:'semi',reload:'block',capacity:8,stack:6.4,item:'block',action:[8,-4.1,7],shots:[.32,.48,.593,.685]},
  m4a1:{...base,title:'M4A1',q:1.26,grip:[.2,5.4],support:[15.4,1.4],stock:[-19,2],muzzle:[43.4,-2.4],sight:[7,-11],port:[12,8],eject:[8,-3],
    hat:3,fire:'auto',reload:'bottom',capacity:30,item:'mag',action:[8,-3,4],button:[4.7,.4],boltRelease:[4,-2],hold:[.7,3.1],travel:[0,11],slap:[2.7,6.2],shots:[.144,.483,.63,.753]},
  ...extra
}
