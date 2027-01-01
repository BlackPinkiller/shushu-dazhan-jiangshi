import { rand, clamp } from './base.js';
import { SUP } from './support.js';
import { ONLINE } from './outposts.js';
import { here } from './places.js'; import { MAPID, open } from './realm.js';
import { gunshipLog, landing } from './fieldlog.js';

// 只描述路上会看见的东西。阵地、撤退时的空援和回营后兑现的战利品分开记录。
// 第三项是能救回来的人会什么，第四项写 1 的平常箱子里也翻得到
export const FINDS = {
  m101: ['炮班在桥头拦车。牵引车坏了，炮还好好的。','炮架维修册','火炮'],
  d30: ['撤退的炮班把三条炮腿都收了起来，最后一条卡死了。','驻锄装配图','火炮'],
  m777: ['观察哨里没人，测距仪还在往一台旧电脑里传数。','火控记录','研究'],
  gun203: ['雨水冲开了土坡。底下不是石头，是一排铆钉和半条履带。','履带底架拓图'],
  gun152: ['一座桥被炸断了。对岸的炮车还挂着钢缆。','炮闩样件'],
  s7: ['泥潭里冒了个气泡。车长从炮车顶上探出头来，让我们别再往前走。','传动箱剖面图','工匠'],
  pzh: ['炮车一发动就熄火。车尾的检修灯有规律地闪着。','故障记录仪','工匠'],
  mort240: ['有人从炮坑里往外递纸条。下面还躲着一整个迫击炮班。','射表','火炮'],
  s4: ['一辆迫击炮车靠在墙边。顺着地上的油印，在地窖里找到了驾驶员。','液压泵样件','工匠'],
  katyusha: ['司机趴在方向盘上睡着了。车钥匙没拔，发射架上还挂着一排火箭弹。','发射架接线图','装填'],
  bm21: ['路旁的车队只剩轮胎印。沿着岔路找过去，一辆车被树枝挡住了。','定向管样件'],
  m270: ['集装箱上画着装卸顺序。揭开帆布，旁边就停着发射车。','装填机构图'],
  tos1: ['车队在陡坡上散了。最重的那辆倒在坡底，拖钩上还挂着断绳。','发射箱残件'],
  ju87: ['降落伞挂在树上。找到飞行员时，他正用石子在地上画迫降的位置。','俯冲制动板','侦察'],
  ac47: ['','炮艇机改装手册'],
  a10: ['头顶传来两声短促的呼叫。飞行员正在找地面的引导员。','空地联络记录'],
  karl: ['两辆平车分停在断轨两侧。中间那台大家伙竟然能自己开下路基。','铁路吊架图','工匠'],
  qf45: ['炮口塞着一团干草，掏出来是个鸟窝，里头还有三个蛋。','复进机样件','火炮',1],
  il2: ['麦田里停着一架攻击机。螺旋桨弯了，座舱盖上用粉笔写着“还能飞”。','发动机检修单','侦察',1],
  p47: ['飞机用肚子贴着公路滑了好长一段。机翼底下的炸弹一颗没掉。','增压器样件','',1],
  bp44: ['隧道口停着一节装甲车厢。敲了三下，里面也回了三下。','车钩和装甲板拓图','装填',1],
  f4: ['公路上铺着一具减速伞。顺着胎印走，飞机停在了加油站的棚子底下。','火控线路图','',1],
  ah1: ['直升机落在晒谷场上。有人用床单绑住了旋翼，免得被风吹转。','旋翼头装配图','侦察',1],
  ac130: ['一路都是炮弹壳，越走越密。机舱后门敞着，飞机整个趴在山坡上。','侧舷炮架图','装填',1],
  bm30: ['十二根发射管全空着。驾驶室没熄火，暖风还在吹。','装填车吊臂图','装填',1],
  ah64: ['树梢被齐齐削掉了一排。直升机歪在尽头，头盔还挂在操纵杆上。','头盔瞄准具','研究',1]
};
const flights=['ac47','a10'];
const preference={air:['field','dock'],heavy:['quarry','range','dock'],field:['range','depot'],hmort:['range','lab'],rocket:['rail','depot'],siege:['rail','dock']};
export function fieldTeam(s,ids){
  // 每门手艺只取最熟练的一位，火力来自这趟真正打下来的阵地。
  const t={};
  for(const id of ids){
    const r=s.ratOf(id);
    if(!r)continue;
    const k=({工匠:'repair',研究:'study',侦察:'scout'})[r.job];
    if(!k)continue;
    const n=clamp(.32+.09*s.lvOf(r,r.job));
    if(n>(t[k]||0)){t[k]=n;t[k+'Name']=r.n}
  }
  return t;
}
// 每趟至多一次。危险地区的路线相通，只有相对偏好，没有必刷地点。
// 出发时封存所有抽签。模拟编队不抽奖励，读档、召回也不能重抽。
export function fieldOffer(s,P,risk,roll=rand){
  if(risk<1.3)return;
  const sk=P.sk, odds=(.105+.067*(risk-1.3))*(1+.12*(sk.scout||0));
  if(roll()>=odds)return;
  const choices=[];
  let total=0;
  for(const id in FINDS){
    if(!open(id))continue;
    const d=s.findLead(id),q=SUP[id],rec=s.relays.finds?.[id];
    const siding=id==='karl'&&P.pl===here('rail')&&sk.rail;
    if(d>2 || (!siding && (risk<1.9 && q.rank>3 || risk<2.1 && q.rank>4)))continue;
    if(rec?.waiting||id===sk.airCover||s.sqs.some(squad=>squad.G?.find?.id===id))continue;
    const match=(preference[q.line]||[]).some(k => here(k) === P.pl);
    const rarity=(rec?.salvaged||s.know(id)) ? .14 : rec?.visits ? .48 : 1;
    const weight=rarity*(match?1.65:1)*Math.exp(-Math.max(0,d-.22)*2.55-Math.max(0,-d-.35)*.59);
    choices.push([id,total+=weight]);
  }
  // 即使只有一个超前型号可选，也不能把极小权重归一成必得。
  const x=roll()*Math.max(1,total), id=choices.find(([,end])=>x<end)?.[0];
  if(!id)return;
  return {id,again:!!s.relays.finds?.[id],extract:roll(),plan:roll(),luck:roll(),guest:roll(),pages:roll(),
    radio:s.bLv('radio')>=2||s.modOn('beacon')||s.modOn('dualNet'),
    crane:!!s.plans.hoist, rail:!!sk.rail, truck:P.cart==='truck'};
}

// 只在真的交火时开火。空地联络打重型，炮艇机拉开尸群，满载火箭车只能打一轮。
export function rescue(g,P,wh,ctx,E,B){
  if(wh!=='road'||!ctx.back||g.covered)return;
  const id=P.offer?.id, first=id==='ac47'||id==='a10'&&E.big||id==='katyusha'&&B.out&&g.spots;
  const call=first?id:B.out&&P.sk?.airCover;
  if(!call)return;
  const heavy=call==='a10'&&E.big>0?1:0, z=Math.floor(E.z*(call==='ac47'?.7:call==='katyusha'?.84:.42));
  if(!heavy&&!z)return;
  const target={...E,z:E.z-z,big:E.big-heavy,fl:E.fl*.7,d:Math.max(36,E.d)};
  return {target,call,first:!!first,hits:z+heavy,empty:E.cap<.1};
}
export function witness(g,P,action,U,ctx){
  const {call,first,hits}=action;
  g.covered=call;
  if(!first)g.spentCover=call;
  if(first)g.find=P.offer;
  const at=(g.nights-(g.turn??g.nights)-.5)/Math.max(1,g.outbound||1);
  if(call==='ac47')return gunshipLog(g,P,U,ctx,{...action,at:clamp(1-at,.13,.96)});
  const text=!first?'电台接通了上回那支飞行队。':!P.offer.again?FINDS[call][0]:
    call==='katyusha'?'另一辆火箭车赶来接应。':'电台里传来熟悉的声音。「又见面了，往边上让让！」';
  const effect=call==='a10'?'攻击机压低机头，从车队前头掠过。':'司机扳下开关，火箭弹一齐飞过了车顶。';

  g.log.push({k:'relief',id:call,night:g.nights,at:clamp(1-at,.13,.96),text:text+effect+'打掉了 '+hits+' 只。',hits});
}
export function departSite(g,P,q){
  if(!P.offer||['katyusha','a10','ac47'].includes(P.offer.id))return;
  fieldStop(g,P);
  if(!g.find||g.find.again)return;
  const patient=q.find(m=>!m.lost&&m.hurt>0);
  if(patient&&['mort240','s4'].includes(g.find.id)){
    patient.hurt--;
    g.log.push({k:'path',night:g.turn,text:patient.n+'一瘸一拐地跟在后头。炮班的卫生员拿来了夹板，替'+patient.n+'固定好伤腿。'});
  }
}
export function fieldStop(g,P){
  const f=P.offer;
  if(!f||g.find||!g.spots||!['ok','early'].includes(g.end)||f.id==='ac47')return;
  // 火箭车、飞机要走完才知道有没有在哪次战斗里用上，没用上的到家前碰见。别的是在那儿发现的，写在“往回走”前面
  let i=g.log.length;
  if(g.v?.ph!=='end'&&g.log[i-1]?.k==='leave')i--;
  g.find=f;
  const text=!f.again?FINDS[f.id][0]:f.id==='a10'?'收音机里又听见了攻击机的呼号。':
    '看编号就认出来了，和上次遇到的'+SUP[f.id].btn.replace('<br>',' ')+'是同一批。';
  g.log.splice(i,0,{k:'trace',id:f.id,night:g.turn,text});
}
const retrievers=(id,f,team,held,air)=>{
  const eng=team.repair||0, study=team.study||0, truck=+f.truck, win=+held, lift=+f.crane;
  // 各条路线解决的难题各不相同。概率仅影响额外收获，常规战利品和正常研究不受影响。
  switch(id){
    case 'm101':return [.14+.42*truck+.24*win,truck?'炮班搭上了顺风车，把炮也拖回来了。':'炮班修好了牵引车，跟我们一起过了桥。'];
    case 'd30':return [.1+.41*eng+.19*win,'炮腿收好了，炮班跟着小队一起撤了出来。'];
    case 'm777':return [.03+.16*study+.16*eng,'顺着坐标找到了火炮，瞄具已经坏了。'];
    case 'gun203':return [.03+.32*lift+.18*truck+.2*(+f.rail),f.rail?'炮身和履带底架各占一节平车，跟货列一起回来了。':'吊出底架后，炮身和履带分开运了回来。'];
    case 'gun152':return [.08+.22*eng+.2*truck+.21*win,'架好绞盘，把整门炮拉过了浅滩。'];
    case 's7':return [.08+.53*eng+.13*truck,'垫上枕木，车长一脚油门开出了泥潭。'];
    case 'pzh':return [.05+.36*eng+.2*study,'查到了故障码，换了线束，车总算能开了。'];
    case 'mort240':return [.09+.39*win+.16*truck,'守住坑口，炮班把炮拆成了几大件运回来。'];
    case 's4':return [.07+.4*eng+.15*win,'堵住漏油的地方，驾驶员把车开回了营地。'];
    case 'katyusha':return [.36+.24*win+.15*eng,'司机跟着小队把车开了回来。'];
    case 'bm21':return [.11+.3*(team.scout||0)+.23*eng,'清掉倒树，慢慢把车开上了公路。'];
    case 'm270':return [.06+.3*truck+.21*eng,'把空箱卸下，拖回了发射车。'];
    case 'tos1':return [.04+.25*lift+.26*eng+.1*truck,'接上两根钢缆，总算把车拉上了坡。'];
    case 'ju87':return [.06+.23*truck+.15*lift+.2*air,'拆下机翼，带回了迫降的飞机。'];
    case 'ac47':return [1,''];
    case 'a10':return [.05+.16*air+.16*(+f.radio),'一架受损的僚机留了下来。'];
    case 'qf45':return [.14+.36*truck+.24*win,truck?'把炮挂在卡车后头拖了回来。鸟窝也带上了。':'几个人推着炮走了一路，鸟窝端在最前头。'];
    case 'il2':return [.08+.2*truck+.16*eng+.2*air,'敲直了螺旋桨，飞机贴着麦田开了回来。'];
    case 'p47':return [.06+.22*truck+.15*lift+.2*air,'先卸炸弹，再拆机翼，一车一车运了回来。'];
    case 'bp44':return [.03+.34*(+f.rail)+.18*lift+.1*eng,f.rail?'接上车钩，整列车跟着货列开了回来。':'借来一台机车，慢慢把车厢拖出了隧道。'];
    case 'f4':return [.05+.18*air+.16*eng+.1*truck,'加满了油，飞机就在公路上起飞了。'];
    case 'ah1':return [.07+.3*eng+.14*(team.scout||0),'解开床单试了试车，旋翼转起来了。'];
    case 'ac130':return [.03+.16*lift+.16*air+.14*eng,'拆成了六大件，分几趟运下了山坡。'];
    case 'bm30':return [.05+.28*truck+.2*eng,'换掉瘪了的轮胎，跟着车队开了回来。'];
    case 'ah64':return [.04+.2*eng+.18*study+.12*air,'接好了断掉的线束，直升机自己飞了回来。'];
    case 'karl':return [.025+.36*(+f.rail)+.16*lift+.1*eng,f.rail?'换好枕木，两辆平车把臼炮夹在中间运了回来。':'修通了路基旁的便道。走走停停，总算开回来了。'];
  }
};
export function settleFind(s,S,hv,who,got){
  const g=S.G,f=g.find,sk=S.departure||{};
  if(g.spentCover)delete s.relays.cover?.[g.spentCover];
  if(!f||!FINDS[f.id]||g.end==='recall')return;
  const id=f.id, name=SUP[id].btn.replace('<br>',' '), route=s.relays, air=s.posts.air===ONLINE;
  const notes=[], safe=['ok','early'].includes(g.end), flying=flights.includes(id);
  if(!safe&&!flying)return;
  const history=route.finds||={}, r=history[id]||={visits:0};
  r.visits++; r.pl=S.pl;r.m=MAPID;r.cyc=s.cyc;
  const held=g.log.some(e=>e.k==='search'&&e.fight&&e.kill>0&&!e.dry);
  const [odds,story]=retrievers(id,f,sk,held,+air);
  const ahead=Math.max(0,s.findLead(id)-.45);
  const access=!r.salvaged&&!s.know(id)&&!s.inv.some(it=>it.g===id)&&s.canFind(id,true,f.luck);
  const extract=access&&safe&&f.extract<odds*Math.exp(-1.75*ahead);
  const plan=access&&safe&&!extract&&f.plan<(.022+.035*(sk.study||0)+(id==='m777'?.064:0))*Math.exp(-2*ahead);
  if(plan||extract){
    s.claimFind(id);
    r.salvaged=1;
    if(plan){
      s.unlock(id);
      if(s.cur===id)s.cur=null;
      if(s.cur2===id)s.cur2=null;
      delete s.pts[id];delete s.lackB?.[id];
      hv.push(['bp',id,0]); notes.push('找齐了'+name+'的全套图纸。');
    }else if(id==='ac47'&&!air){
      r.waiting=true;notes.push(...landing(g,true));
    }else{
      const ready=id==='katyusha'||['s7','s4','pzh','bm21','d30'].includes(id)&&f.extract<.32*(sk.repair||0);
      const it=s.itNew(id,1,{hp:ready?36:0});
      if(id==='katyusha'&&g.covered===id)route['case_'+id]=1;
      s.salvageSupport(id);
      hv.push([ready?'whole':'broke',id,it.u]);
      if(id==='ac47')notes.push(...landing(g,false));
      else notes.push(story+(ready&&id!=='katyusha'&&sk.repairName?sk.repairName+'当场修好了。':''));
    }
  }
  if(id==='ac47'&&!extract&&g.crew){
    notes.push('营地报了两遍方位。机长回话说油不够了，得先在河滩迫降。「留着这个频率，等我们把飞机修好。」');
  }
  if(flying&&!r.promised&&(f.radio||id==='a10')&&!(id==='ac47'&&extract)){
    (route.cover||={})[id]=1;
    r.promised=1;
    notes.push(id==='ac47'?'机长答应，等飞机修好，再来接应小队一次。':'机组答应再掩护一次返程。');
  }
  // 补给车与发射车可以分开带回。只收一次配套补给，不给没见过实物的型号白发弹药。
  if(!extract&&safe&&f.truck&&['m270','bm21','tos1'].includes(id)&&!r.pods&&s.inv.some(it=>it.g===id)){
    r.pods=true;
    s.loadFor(id).stock++;
    notes.push('把车队里封好的发射箱吊上卡车，够'+name+'用一次。');
  }
  const job=FINDS[id][2];
  if(job&&safe&&!r.rescued&&f.guest<.16+.31*(sk.scout||0)+.24*(+held)+(id==='ju87'?.3:0)){
    const v=s.invite({job},'获救');
    if(v){r.rescued=1;who.push([v.id,v.n,'']);notes.push(v.n+'跟到了篝火旁，擅长'+job+'。')}
  }
  const data={id,pl:S.pl,notes,kind:plan?'bp':extract?(r.waiting?'waiting':'unit'):'notes'};
  if(!plan&&!s.know(id)){
    const key=id==='m777'||id==='m270'||id==='pzh'||id==='ju87';
    const points=key?25+Math.floor(f.pages*9):10+Math.floor(f.pages*11);
    const cap=ahead>0?20:45;
    const n=Math.min(cap-(r.credit||0),points+Math.round((sk.study||0)*12));
    if(n>0){
      const earned=s.fieldStudy(id,n);
      if(earned){
        r.credit=(r.credit||0)+earned;data.credit=earned;
        if(key&&earned>=25)r.prototype=1;
        notes.push((sk.studyName&&safe?sk.studyName+'整理了':'带回了')+FINDS[id][1]+'，'+name+'研发推进 '+earned+'%。');
      }
    }
  }
  if(!notes.length){
    const n=s.add1('part',Math.min(8+Math.floor(f.pages*18),Math.floor(s.capR('part')-s.amountOf('part'))));
    if(n){got.part=(got.part||0)+n;notes.push('拆下'+name+'的备用件，带回 '+n+' 个零件。')}
    else notes.push(name+'的型号已经核对过了。');
    data.kind='spares';
  }
  if(!r.kind||!['unit','waiting'].includes(r.kind))r.kind=data.kind;
  return data;
}
