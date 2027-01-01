import { patch, $, $$, el, S, G, PG, im, costs, tim, go, toast, hintOff, pop, refresh, clamp, VW, VH } from './uikit.js';
import { POSTS, ONLINE, foundName } from './outposts.js';
import { SUP } from './support.js';
import { POINTS } from './industry.js';
import { snd } from './audio.js';
import { MAPID } from './realm.js';
import { here } from './places.js'; import { roadAt } from './journey.js';

// 在原纸图上沿既有路基行驶。车头、连杆、轨枕、机棚都用地图的笔色。
const engine=`<g fill="currentColor" stroke="currentColor" stroke-linejoin="round">
  <path d="M-32-9h61l5 4h-68zM-29-11v-19h18v19zm20-2v-11h30q7 5 2 11zM-3-25v-4h6v4zm16-1-2-9h10l-2 9z"/>
  <path d="M-32-31h24m16-5h16" fill="none" stroke-width="2.7"/>
  <path d="M-25-26h8v8h-8z" fill="#e3c894"/>
  ${[-23,-9,5,21].map(x=>`<circle cx="${x}" cy="-5" r="5"/><circle cx="${x}" cy="-5" r="2" fill="#e5d4af"/>`).join('')}
  <path d="M-11-6H9" fill="none" stroke="#e5d4af" stroke-width="1.6"/>
</g>`;
export const engineIcon='<svg viewBox="-55 -46 110 52">'+engine+'</svg>';
const rat=`<g fill="currentColor"><ellipse cy="-6" rx="4" ry="5"/><circle cx="3" cy="-11" r="3.1"/><circle cy="-14" r="1.7"/><path d="M-2-3q-6 4-9-1" fill="none" stroke="currentColor" stroke-width="1.5"/></g>`;
const way='M38 779 Q188 748 332 771 T645 778 Q706 765 790 759 Q941 756 1015 723 T1210 689 Q1310 692 1392 716 T1560 739';
const toDepot='M875 756 Q942 742 942 658V428Q943 388 976 383', toDock='M904 751Q962 751 1014 795';
// 搭铁路走哪儿：营地南边的弯道上车，沿干线、支线坐到头，剩下的路走过去。地名后面依次是：在干线上坐到哪儿、拐哪条支线、下车以后怎么走
const FOOT=[[244,560],[208,612],[212,690],[236,762]];
const LINE={bridge:[386,'',[[390,784]]],rail:[784,'',[[800,754]]],dock:[902,toDock,[[1039,802]]],depot:[872,toDepot,[[1010,333]]],field:[1214,'',[[1216,668],[1229,635]]],
  lab:[872,toDepot,[[1010,338],[1141,294],[1278,231]]]};
const dots=d=>{
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);
  const len=p.getTotalLength(),n=Math.ceil(len/9);
  return Array.from({length:n+1},(_,i)=>{const q=p.getPointAtLength(len*i/n);return [q.x,q.y]});
};
const rides={};
// 三段：走到铁轨、坐车、下车走
export const railRoute=k=>{
  if(MAPID!=='bay'||!LINE[k])return null;
  const [to,spur,walk]=LINE[k];
  return rides[k]||=(ride=>[FOOT,ride,[ride[ride.length-1],...walk]])
    ([FOOT[FOOT.length-1],...dots(way).filter(([x])=>x>240&&x<to),...(spur?dots(spur):[])]);
};
function rails(){
  const kg=S.freightKg('rail');
  if(MAPID!=='bay'||!S.plans.haul)return '';
  const branch=toDepot+toDock;
  const tracks=d=>`<path d="${d}" fill="none" stroke-width="2" stroke="currentColor"/><path d="${d}" fill="none" stroke-width="9" stroke="currentColor" stroke-dasharray="1.6 6"/>`;
  const loco=(d,t,w=1)=>`<g><animateMotion dur="${t}s" repeatCount="indefinite" rotate="auto" path="${d}"/>
    <g transform="scale(.68)">${engine}
      ${Array.from({length:w},(_,i)=>`<g transform="translate(${-63-i*55} 0)" fill="currentColor"><path d="M-25-17h51v11h-51zM-24-5h55v2h-55zM-21-23h13v5h-13zm15-3h12v8H-6zm15 4h13v4H9z"/><circle cx="-18" cy="-4" r="4"/><circle cx="17" cy="-4" r="4"/></g>`).join('')}
      ${[0,1,2].map(i=>`<circle cx="16" cy="-37" fill="#5d5039"><animate attributeName="r" values="1;10" dur="2.1s" begin="-${i*.7}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0" dur="2.1s" begin="-${i*.7}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;-55 -27" dur="2.1s" begin="-${i*.7}s" repeatCount="indefinite"/></circle>`).join('')}
    </g></g>`;
  return `<svg viewBox="0 0 1600 900" class="freight-line"><g opacity=".56">${tracks(way)}${tracks(branch)}</g>
    ${kg?loco(way,32,kg===110?3:2):''}${kg===110?loco(toDepot,23):''}</svg>`;
}
const groundwork=(k,done,j)=>{
  const yard=k==='air'||k==='night'?`<path d="M-71 12h142l-9 10H-77z" fill="currentColor" opacity=".52"/><path d="M-65 17H62" stroke="#eeddb9" stroke-dasharray="8 6"/><path d="M-66 10v-25q18-18 37 0v25m-30 0V-9h24v19"/>${done?Array.from({length:9},(_,i)=>`<circle cx="${-67+16*i}" cy="22" r="2" fill="#ffdf80"/>`).join(''):''}`:
    k==='heavy'||k==='siege'||k==='dock'?'<path d="M-48 12v-59h8v59m-12-48 11-10 50-9 3 6-53 10zm4 4 11 10-10 12 10 11M5-47v15q-6 4 0 6t4-4"/>':
    k==='field'?'<path d="M-46 9v-35m-8 5h16m-13-2q-22 7-32-9"/><path d="M-36 12l5-13h10l5 13M-33-1l8-7 7 7"/>':
    k==='rocket'?'<path d="M-54 5v-24l21-9 20 10v23m-43-23h44m-32 21v-14h24V3"/>':'<ellipse cx="0" cy="7" rx="38" ry="10"/>';
  return `<svg viewBox="-75 -50 150 87" class="works"><g stroke="currentColor" stroke-width="1.8" fill="none">${yard}
    <path d="M-53 12Q-34 19 38 13M-33 19h30M18 17h26" stroke-width="1.2"/>
    ${j?'<path d="M-36 12V-36H33V11L-36-36M-36 12 33-36M-39-14H37"/>' : ''}
    </g>${done||j?'<g transform="translate(40 18)">'+rat+'</g>':''}</svg>`;
};
function railAsset(){
  const known=S.relays.identified,done=S.posts.railgun===ONLINE;
  return `<svg class="spur" viewBox="-100 -40 200 80"><g stroke="currentColor" fill="none"><path d="M-97 22H98m-191 4H92"/><path d="M-94 24H97" stroke-width="10" stroke-dasharray="1.5 6"/></g>
    ${known?'':`<path d="M-86 17v-26l27-5 32 5 9-11 35 1 9 11 57 2v24Z" fill="#635942"/><path d="M-66-12v29M-39-10v27M-7-18v35M16-17v36M51-6v23" stroke="#998569" stroke-width="2"/>`}
    ${done?'':Array.from({length:38},(_,i)=>`<path d="M${i*4.9-92} 22l${i%7-4} -${5+(i*13)%17}" stroke="#645d37" stroke-width="2"/>`).join('')}
    <g transform="translate(79 29) scale(.68)">${rat}</g></svg>${known?im('g_gustav','yard-gun'):''}`;
}

// 掩护发生在小队返程那段路上。纸图上的俯视轮廓跟着航向转，机翼和弹道朝向同一目标。
function overflight(id,x,y,firing){
  const orbit=id==='ac47';
  const path=orbit?'M0 -79 A79 79 0 1 1 0 79 A79 79 0 1 1 0 -79':'M-210 -110 Q-72 -46 0 0 T250 116';
  const shape=orbit?
    'M31 0 Q30 -4 21 -4 L10 -5 10 -10 15 -11 15 -15 10 -16 5 -34 Q3 -40 -2 -39 L-5 -16 -8 -13 -5 -10 -5 -5 -21 -2 -25 -12 -29 -13 -28 -2 -32 0 -28 2 -29 13 -25 12 -21 2 -5 5 -5 10 -8 13 -5 16 -2 39 Q3 40 5 34 L10 16 15 15 15 11 10 10 10 5 21 4 Q30 4 31 0Z':
    'M34 0 L25 -4 7 -4 4 -32 -4 -33 -6 -4 -10 -4 -9 -10 -22 -10 -24 -5 -26 -16 -31 -16 -30 16 -26 16 -24 5 -22 10 -9 10 -10 4 -6 4 -4 33 4 32 7 4 25 4Z';
  return `<svg class="air-trace ${orbit?'orbit':'pass'}" style="left:${x}px;top:${y}px" viewBox="-120 -120 240 240">
    <path d="${path}" fill="none" stroke="#614727" stroke-width="1.8" stroke-dasharray="7 6" opacity=".56"/>
    <g class="map-wing" style="offset-path:path('${path}')">
      <g transform="scale(.77)" stroke-linejoin="round">
        <path d="${shape}" fill="#57462d" transform="translate(-6 8)" opacity=".35"/>
        <path d="${shape}" fill="#4b4e3f" stroke="#30271d" stroke-width="1.6"/>
        <path d="M-21 0H27M1 -33V33" stroke="#e5d7a3" opacity=".63"/>
        <path d="M0 -29V-23M0 23V29" stroke="#a14d30" stroke-width="8"/>
        ${orbit?'<path d="M16 -22v18M16 4v18" stroke="#3a2e23" stroke-width="1.6"/>':''}
      </g>
      ${firing?'<path class="strafing" d="'+(orbit?'M2 7L-6 77M-5 6L4 79M0 6V80':'M23 -1L113 -5M25 1L104 3')+'"/>':''}
    </g>
    ${firing?'<path class="strike" d="M-12 -8L10 10M-10 12L8 -9M-4 -11L3 14" stroke="#85311f" stroke-width="3.5"/>':''}
  </svg>`;
}
function drawTrails(layer,xy,route,along,loc){
  const live=[], active=new Set(), sites={}, r=S.relays;
  for(const q of S.sqs){
    const log=q.st==='out'?S.sqLog(q):q.res?.log;
    const T=q.st==='out'?q.G:q.res?.trip,byRail=q.st==='out'?q.departure?.rail:T?.rail;
    for(const e of log||[]){
      if(e.k!=='relief'&&e.k!=='trace')continue;
      const {id}=e, pl=q.res?.pl||q.pl;
      active.add(id);
      if(id==='ac47'||id==='a10'){
        const [x,y]=along(pl,T?.acts?roadAt(T,e.t):e.at??.78,byRail);
        live.push(overflight(id,x+(q.st==='out'?92:0),y,!!e.hits));
      }else if(q.res?.find?.kind==='unit'){
        const track=route(pl,byRail&&(id==='gun203'||id==='karl')).reverse(),path='M'+track.map(([x,y])=>Math.round(x)+' '+Math.round(y+23)).join('L');
        live.push(`<div class="map-convoy" style="offset-path:path('${path}')">${im('g_'+id)}</div>`);
      }else{
        const [x,y]=xy(pl);
        live.push(`<div class="field-wreck" style="left:${x-82}px;top:${y+(y>680?-49:48)}px">${im('g_'+id)}</div>`);
      }
    }
  }
  for(const [id,rec] of Object.entries(r.finds||{})){
    if(active.has(id)||!SUP[id])continue;
    const k=SUP[id].line;
    if(rec.waiting){
      const [x,y]=xy(here('farm'));
      live.push(`<div class="field-wreck parked" style="left:${x-108}px;top:${y-21}px">${im('g_ac47')}</div>`);
    }else if(r.cover?.[id]){
      const [x,y]=xy('camp');
      live.push(overflight(id,x+115,y+(id==='ac47'?-152:5),false));
    }
    // 当地留下的炮位，或已运回据点的原型。相同地点只保留最近一次变动。
    if(!['unit','notes'].includes(rec.kind))continue;
    const home=rec.kind==='unit';
    if(home&&(!S.inv.some(i=>i.g===id)||S.posts[k]&&S.sup[k]===id))continue;
    if(!home&&(SUP[id].fly||rec.m&&rec.m!==MAPID))continue;
    const key=home?(S.posts[k]?k:'camp'):rec.pl;
    if(!sites[key]||sites[key].cyc<=rec.cyc)sites[key]={id,home,cyc:rec.cyc};
  }
  for(const [k,{id,home}] of Object.entries(sites)){
    if(!xy.has(k))continue;        // 别的据点那边捡的，这张图上没有那地方
    const yard=home&&k!=='camp',[x,y]=yard?loc(k):xy(k);
    const dx=yard?0:k==='camp'?-88:-82,dy=yard?31:y>680?-49:48;
    live.push(`<div class="field-wreck ${home?'parked':''}" style="left:${x+dx}px;top:${y+dy}px">${im('g_'+id)}</div>`);
  }
  const html=live.join('');
  if(layer.traces!==html){patch(layer, html);layer.traces=html}
}
export function mapSignals(P,xy,reset,route,along){
  const mp=$('.mp',P.e),marks=el('div','map-works'),note=el('div','station-note');
  const trails=el('div','field-trails');
  mp.append(marks,trails);P.e.append(note);
  let key='',current='',pinned='',reveal;
  const close=()=>{key='';note.classList.remove('on');reveal?.cancel();reveal=null};
  // 镜头推到列车炮那一段，点一下就结束，不然点开的卡片会跟地图错开
  P.e.addEventListener('pointerdown',()=>{reveal?.cancel();reveal=null},true);
  // 跟车带来的炮和飞机都停在营地周围
  const YARD={field:[112,452],heavy:[68,545],hmort:[98,640],rocket:[86,730],air:[128,365],siege:[72,280],railgun:[108,845],rail:[226,868],guided:[176,290],dock:[196,598],night:[222,432]};
  // 这张图上自己的那几处，画在当地；别处修好带来的停在营地边上。军舰不跟着搬
  const local=k=>POSTS[k].m===MAPID&&xy.has(POSTS[k].pl);
  const shown=k=>!!S.posts[k]&&(local(k)||S.posts[k]===ONLINE&&!!YARD[k]);
  const fresh={};
  const loc=k=>{
    if(!local(k))return xy.at(YARD[k]);
    const p=POSTS[k],[x,y]=xy(p.pl);
    // 列车炮停在隧道和营地之间那条路上，调到哪儿就画在哪一截
    const at=k==='railgun'?[0,.12,.72,.34][S.railPosition()]:0;
    if(at)return along(p.pl,at);
    return [x+p.offset[0],y+p.offset[1]];
  };
  const title=k=>k==='railgun'&&!S.relays.identified||k==='siege'&&!S.relays.dockFound?foundName(k):POSTS[k].name;
  // 新发现的先不画，等地图页说可以了，当着她的面画上去，拿红笔圈一下
  const news=g=>Object.keys(POSTS).filter(k=>shown(k)&&!g[k]);
  const reveal_=d=>{const g=S.mapSeen.g,L=news(g);L.forEach((k,i)=>{g[k]=1;fresh[k]=[performance.now()+d+i*350+7000,d+i*350]});return L.length};
  const state=()=>[Object.keys(S.mapSeen?.g||{}),Object.keys(fresh).filter(k=>fresh[k][0]>performance.now()),Object.keys(S.plans),S.relays.dockFound,S.relays.identified,S.railPosition(),S.freightKg('rail'),S.sqs.some(q=>q.res),S.inv.length,S.sup.rocket,S.sup.air,S.planes.length,!!S.relays.airborne,S.phase,Object.keys(S.called).join(),S.jobs[0]?.id,...Object.keys(POSTS).map(k=>S.posts[k]+'-'+(S.postOrder(k)?.id||0))].join();
  const pins=()=>{
    drawTrails(trails,xy,route,along,loc);
    if(pinned===state())return;
    pinned=state();
    patch(marks, rails()+Object.entries(POSTS).map(([k,p])=>{
      if(!shown(k)||!S.mapSeen?.g[k])return '';
      const nw=fresh[k]?.[0]>performance.now();
      const done=S.posts[k]===ONLINE,j=S.postOrder(k),[x,y]=loc(k),rail=k==='railgun';
      const id=k==='siege'&&!S.relays.dockFound&&!done?'':S.sup[k]||p.id;
      const flying=k==='air'&&S.phase==='night'&&(S.planes.length||S.relays.airborne);
      const relic=k==='rocket'&&id!=='katyusha'&&!S.ownN('katyusha')&&!S.brokeN('katyusha')?im('g_katyusha','overgrown'):'';
      const body=rail?railAsset():groundwork(k,done,j)+relic+(id?im('g_'+id,flying?'yard-gun flying':'yard-gun'):'<i class="ship-crates"></i>');
      return `<button class="yard-site ${nw?'nw':''} ${rail?'railcar':''} ${done?'ready':j?'working':'ruin'} ${k}" style="left:${x}px;top:${y}px${nw?';--dl:'+fresh[k][1]+'ms':''}" data-yard="${k}" aria-label="${title(k)}" data-t="txt:${title(k)}|${done?(rail?POINTS[S.railPosition()]:SUP[id].name):j?p.title:rail&&!S.relays.identified?'车轮比鼠鼠还高':p.story.replaceAll('\n',' ')}">${nw?'<svg class="hey" viewBox="-50 -36 100 72"><path pathLength="100" d="M31-22C6-37-38-29-43-3-47 21-12 33 14 29 41 25 50 4 38-13 30-26 8-31-9-27"/></svg>':''}${body}</button>`;
    }).join(''));
    for(const b of $$('[data-yard]',marks))b.onclick=()=>show(b.dataset.yard);
    if(S.posts.railgun===ONLINE && S.phase==='night' && S.called.siege && S.sup.siege==='gustav'){
      const arm=$('.railcar .yard-gun',marks);
      if(arm && S.shells.some(a=>a.sk==='gustav'))arm.animate([{translate:'0'}, {translate:'-10px 2px',offset:.14}, {translate:'0'}],{duration:960});
    }
    if(S.relays.identified&&!S.relays.uncovered&&S.posts.railgun===1&&!key&&!S.sqs.some(q=>q.res)){
      S.relays.uncovered=1;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const [x,y]=loc('railgun'),pan=d=>`translate(${clamp((800-x)*2.8/16+d,-88,88)}%, ${clamp((450-y)*2.8/9,-88,88)}%) scale(2.8)`;
        reveal=mp.animate([{transform:'none'},{transform:pan(-4),offset:.32},{transform:pan(4),offset:.75},{transform:'none'}],{duration:3700,easing:'ease-in-out'});
      }
    }
  };
  const status=()=>[pinned,S.shopPw,S.bLv('shop'),S.relays.point,S.relays.patrol,S.phase,S.relays.dockFound,...Object.keys(POSTS).map(k=>S.sup[k]&&S.sup[k]+S.know(S.sup[k]))].join();
  function update(){
    pins();
    if(!key)return;
    if(status()!==current)return show(key);
    const j=S.postOrder(key),p=POSTS[key];
    if(j){
      $('.progress i',note).style.width=(100-100*j.left/j.w)+'%';
      $('em',note).textContent=!S.running().includes(j)?'工坊排队中':!S.pwAt(S.siteOf(j))?'工坊缺人':tim(S.jobT(j));
    }
    const b=$('.yard-price',note);
    if(b)b.innerHTML=costs(p.cost);
  }
  function position(){
    if(!key)return;
    const [x,y,low]=P.inView(loc(key));
    note.style.left=clamp(x>VW*.52?x-495:x+102,76,VW-510)+'px';
    note.style.top=clamp(y-note.offsetHeight*.5,90,low-25-note.offsetHeight)+'px';
  }
  function show(k){
    if(!shown(k))return;
    S.mapSeen.g[k]=1;
    if(!key)reset();
    reveal?.cancel(); hintOff();key=k;
    const p=POSTS[k],j=S.postOrder(k),done=S.posts[k]===ONLINE,rail=k==='railgun',r=S.relays;
    const id=S.sup[k]||p.id,why=S.postWhy(k);
    const focus=(rail&&!r.identified||k==='siege')&&!S.plans.hoist?'hoist':null;
    // 阵地上这门炮研究过了就不再摆研究按钮
    const todo=done&&(rail?!S.plans.foundry&&'foundry':!S.know(id)&&id);
    // 起重机先研究好、机车后到的，隔天才认得出是列车炮
    const wait=rail&&!done&&!focus&&!r.identified;
    const action=j?'工坊':!done&&focus?'研究':done?'补给':p.title;
    const talk=rail&&!r.identified?(r.tug?'两辆机车也拉不动。研究员想试试起重机。':'隧道里的铁墙，底下有一排排车轮。'):rail&&!done?'车厢里还剩一发炮弹。':k==='siege'&&!r.dockFound?'铁筒太重，得有起重机才能拆开看。':done?(rail?'弹药车还剩 '+S.loadFor('gustav').stock+' 发':SUP[id].name):p.story;
    const track=S.railPosition(), options=S.plans.siding?4:3;
    const pointing=rail&&done?`<div class="switchyard">${POINTS.slice(0,options).map((n,i)=>`<button data-at="${i}" class="${(r.point||0)===i?'on':''}">${n}</button>`).join('')}</div>
      <div class="reach"><i class="${track===2?'blind':''}"></i><i></i><i class="${track===1?'blind':''}"></i></div>${S.phase==='night'?'<small>调车将在天亮后执行</small>':''}`:'';
    patch(note, `<h3>${title(k)}</h3><p>${talk}</p>
      ${pointing}
      ${k==='air'&&done&&S.plans.aviation?'<button class="patrol">'+(r.patrol?'✓':'□')+' 升空待命　每夜 2 汽油</button>':''}
      ${j?'<div class="progress"><i></i></div><em></em>':wait?'<small>天亮后再试一次</small>':!done&&!focus?'<div class="yard-price"></div><small>'+(why||tim(p.work/(1+S.shopFx(S.shopFor('restore',k),'fix'))/S.pwAt(S.shopFor('restore',k))))+'</small>':''}
      <footer>${todo?'<button class="b2" data-study>研究</button>':''}${wait?'':`<button class="b2 act-yard">${action}</button>`}</footer>`);
    note.classList.add('on');


    const study=g=>{close();go('lab');PG.lab.focusGun(g)};
    for(const b of $$('[data-at]',note))b.onclick=()=>{r.point=+b.dataset.at;G.save?.();update()};
    const patrol=$('.patrol',note);if(patrol)patrol.onclick=()=>{r.patrol=!r.patrol;G.save?.();update()};
    const research=$('[data-study]',note);if(research)research.onclick=()=>study(todo);
    const act=$('.act-yard',note);if(act)act.onclick=()=>{
      if(focus&&!done&&!j)return study(focus);
      if(done||j){close();go('shop');if(done)PG.shop.bps(id);return}
      const err=S.order('restore',{g:k});
      if(err)return toast(err);
     G.save?.();refresh();pins();show(k);
    };
    current=status();update();position();
  }
  pop(note,close,e=>e.closest('.yard-site'));
  P.key=()=>{if(key||reveal?.playState==='running'){close();return true}};
  return {pins,show,close,update,position,news,reveal:reveal_,forget:()=>{for(const k in fresh)delete fresh[k]}};
}
