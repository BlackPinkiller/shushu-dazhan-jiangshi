// 这些段落只记述已经发生的战斗。换个讲法不会影响战斗、伤势或掉落。
import { riding } from './industry.js';
export function gunshipLog(g,P,team,ctx,action){
  const lead=team.find(m=>m.job==='lead')||team[0];
  const mate=team.find(m=>m.n!==lead.n&&m.tr?.includes('keen'))||team.find(m=>m.n!==lead.n);
  const rail=riding(P.pl,g.nights,1,P.sk?.rail&&[g.outbound||2,g.turn]);
  const a=lead.n,b=mate?.n,truck=!rail&&P.cart==='truck',where=P.placeName;
  const first=action.first&&!P.offer.again;
  const start=first?'从'+where+'回来的路上，':'返程途中，';
  const danger=rail?(ctx.amb?'车刚拐过弯，铁轨上就站着一群丧尸，只好刹住。':'一群丧尸从岔道追了上来。'):ctx.amb?'小队刚拐过弯，就和一群丧尸撞了个正着。':'一群丧尸从岔路追了上来。';
  let fight;
  if(rail)fight=!b?a+'趴在车板上朝后开火。几只丧尸绕过车尾，从另一头爬了上来。':
    action.empty?a+'拔出手枪，掩护'+b+'翻上平车。'+b+'刚站稳，又赶紧伸爪把'+a+'拉了上来。几只丧尸已经扑到了车边。':
    b+'趴在最后一节车上朝后开火，腾出一只爪子敲了敲车板，催'+a+'开快点。机车却停了下来。顺着'+a+'指的方向望过去，前面的铁轨也让尸群堵住了。';
  else if(!b)fight=truck?a+'把卡车横在路上，躲到车轮后面开火。几只丧尸绕过车尾，从另一头逼了过来。':
    a+'边打边往后退，退到一条排水沟边。一回头，沟对岸也有丧尸往这边跑。';
  else if(truck)fight=b+'在车厢里朝后开火，腾出一只爪子拍了拍车顶，催'+a+'加速。卡车却停了下来。顺着'+a+'指的方向望过去，前面的路也让尸群堵住了。';
  else if(action.empty)fight=a+'拔出手枪，掩护'+b+'翻进路边的排水沟。'+b+'刚站稳，又赶紧伸爪把'+a+'拉了下来。几只丧尸已经扑到了沟边。';
  else fight=a+'守着路口，'+b+'在旁边掩护。每次'+a+'低头换弹，'+b+'就往前顶几步。两只交替着往后撤，一直退到了路边的排水沟。';
  g.log.push({k:'contact',night:g.nights,parts:[start+danger+fight]});
  const cue=ctx.flare?'照明弹刚升起来，电台里就传来一声呼喊。':truck||rail?a+(rail?'刹住了机车，':'熄了火，')+'引擎的轰鸣声反倒越来越近。电台里突然冒出一个声音。':'枪声中，'+a+'听见电台里有人喊了一声。';
  const call=truck||rail?'「车上那几只，趴下！」':'「沟里的，先别露头！」';
  const fly=first?'一架旧运输机掠过树梢，压低左翼，绕着'+(rail?'机车':truck?'卡车':'路口')+'盘旋。':'上次遇见的那架 AC-47 又飞了回来。';
  const shots='机身侧面亮起一排火光，子弹顺着'+(rail?'铁轨':'公路')+'扫过去，打倒了 '+action.hits+' 只丧尸。';
  g.log.push({k:'relief',night:g.nights,id:'ac47',at:action.at,hits:action.hits,parts:[cue+call,fly+shots]});
  ctx.gunship=true;
  g.crew={a,b,first,...rail&&{rail:1}};
}

export function flightCall(g,ctx,team){
  const {a,b,first,rail}=g.crew;
  if(!first){
    if(g.find?.id==='ac47')g.log.push({k:'radio',night:g.nights,text:'机长又问起上回提过的机场。发动机一直在漏油，得尽快找地方降落。'});
    return;
  }
  const speaker=team.find(m=>m.n===b&&!m.lost)||team.find(m=>m.n===a&&!m.lost)||team.find(m=>!m.lost);
  const note=ctx.lost?speaker.n+'请机组帮忙找找走散的'+ctx.lost+'。飞机又沿'+(rail?'铁轨':'公路')+'搜了一圈。机长回了话。':
    '枪声停了，飞机却一直跟着小队。'+speaker.n+'接通电台想道声谢，机长先问了一句。';
  g.log.push({k:'radio',night:g.nights,parts:[note+'「你们那儿，能落飞机吗？」',
    '原来他们返航时，整条跑道都挤满了丧尸。机长已经在附近转了好几圈，油快不够了。']});
}

export function landing(g,waiting){
  const back=g.team?.filter(m=>!m.lost)||[];
  const a=back.find(m=>m.n===g.crew?.a)?.n||back[0]?.n||'领队';
  const b=back.find(m=>m.n===g.crew?.b&&m.n!==a)?.n;
  if(waiting)return [a+'问过营地，跑道还用不了。机长选了附近一片平坦的河滩迫降。临断线前，双方约好，等机场修好就用这个频率联络。'];
  const relay=a+'赶紧通知营地把跑道两侧的灯点起来。'+(b?b+'守着电台，直到那头传来一句「看见了」。':'过了一会儿，机长回话说看见灯了。');
  return [relay,'小队回营时，那架 AC-47 已经停在机库旁了。机长正和工匠一起拆那台一路漏油的发动机。'];
}
