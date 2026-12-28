import { $, $$, el, S, G, PG, im, costs, tim, go, toast, hintOff, pop, refresh, clamp } from './uikit.js';
import { POSTS, ONLINE } from './outposts.js';
import { SUP } from './support.js';
import { POINTS } from './industry.js';
import { snd } from './audio.js';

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
function rails(){
  const kg=S.freightKg('rail');
  if(!S.plans.haul)return '';
  const branch='M875 756 Q942 742 942 658V428Q943 388 976 383 M904 751Q962 751 1014 795';
  const tracks=d=>`<path d="${d}" fill="none" stroke-width="2" stroke="currentColor"/><path d="${d}" fill="none" stroke-width="9" stroke="currentColor" stroke-dasharray="1.6 6"/>`;
  const loco=(d,t,w=1)=>`<g><animateMotion dur="${t}s" repeatCount="indefinite" rotate="auto" path="${d}"/>
    <g transform="scale(.68)">${engine}
      ${Array.from({length:w},(_,i)=>`<g transform="translate(${-63-i*55} 0)" fill="currentColor"><path d="M-25-17h51v11h-51zM-24-5h55v2h-55zM-21-23h13v5h-13zm15-3h12v8H-6zm15 4h13v4H9z"/><circle cx="-18" cy="-4" r="4"/><circle cx="17" cy="-4" r="4"/></g>`).join('')}
      ${[0,1,2].map(i=>`<circle cx="16" cy="-37" fill="#5d5039"><animate attributeName="r" values="1;10" dur="2.1s" begin="-${i*.7}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0" dur="2.1s" begin="-${i*.7}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;-55 -27" dur="2.1s" begin="-${i*.7}s" repeatCount="indefinite"/></circle>`).join('')}
    </g></g>`;
  return `<svg viewBox="0 0 1600 900" class="freight-line"><g opacity=".56">${tracks(way)}${tracks(branch)}</g>
    ${kg?loco(way,32,kg===110?3:2):''}${kg===110?loco('M875 756Q942 742 942 658V428Q943 388 976 383',23):''}</svg>`;
}
const groundwork=(k,done,j)=>{
  const yard=k==='air'?`<path d="M-71 12h142l-9 10H-77z" fill="currentColor" opacity=".52"/><path d="M-65 17H62" stroke="#eeddb9" stroke-dasharray="8 6"/><path d="M-66 10v-25q18-18 37 0v25m-30 0V-9h24v19"/>${done?Array.from({length:9},(_,i)=>`<circle cx="${-67+16*i}" cy="22" r="2" fill="#ffdf80"/>`).join(''):''}`:
    k==='heavy'||k==='siege'?'<path d="M-48 12v-59h8v59m-12-48 11-10 50-9 3 6-53 10zm4 4 11 10-10 12 10 11M5-47v15q-6 4 0 6t4-4"/>':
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

export function mapSignals(P,xy,reset){
  const mp=$('.mp',P.e),marks=el('div','map-works'),note=el('div','station-note');
  mp.append(marks);P.e.append(note);
  let key='',current='',pinned='',reveal;
  const close=()=>{key='';note.classList.remove('on');reveal?.cancel();reveal=null};
  const loc=k=>{
    const p=POSTS[k],[x,y]=xy(p.pl);
    if(k==='railgun')return [[908,722],[677,737],[1396,718],[921,716]][S.railPosition()];
    return [x+p.offset[0],y+p.offset[1]];
  };
  const title=k=>k==='railgun'&&!S.relays.identified?'一列旧货车':k==='siege'&&!S.relays.dockFound?'船坞里的铁筒':POSTS[k].name;
  const state=()=>[Object.keys(S.plans),S.relays.dockFound,S.relays.identified,S.railPosition(),S.freightKg('rail'),S.sqs.some(q=>q.res),S.inv.length,S.sup.rocket,S.sup.air,S.planes.length,!!S.relays.airborne,S.phase,Object.keys(S.called).join(),S.jobs[0]?.id,...Object.keys(POSTS).map(k=>S.posts[k]+'-'+(S.postOrder(k)?.id||0))].join();
  const pins=()=>{
    if(pinned===state())return;
    pinned=state();
    marks.innerHTML=rails()+Object.entries(POSTS).map(([k,p])=>{
      if(!S.posts[k])return '';
      const done=S.posts[k]===ONLINE,j=S.postOrder(k),[x,y]=loc(k),rail=k==='railgun';
      const id=k==='siege'&&!S.relays.dockFound&&!done?'':S.sup[k]||p.id;
      const flying=k==='air'&&S.phase==='night'&&(S.planes.length||S.relays.airborne);
      const relic=k==='rocket'&&id!=='katyusha'&&!S.ownN('katyusha')&&!S.brokeN('katyusha')?im('g_katyusha','overgrown'):'';
      const body=rail?railAsset():groundwork(k,done,j)+relic+(id?im('g_'+id,flying?'yard-gun flying':'yard-gun'):'<i class="ship-crates"></i>');
      return `<button class="yard-site ${rail?'railcar':''} ${done?'ready':j?'working':'ruin'} ${k}" style="left:${x}px;top:${y}px" data-yard="${k}" aria-label="${title(k)}" data-t="txt:${title(k)}|${done?(rail?POINTS[S.railPosition()]:SUP[id].name):j?p.title:rail&&!S.relays.identified?'车轮比鼠鼠还高':p.story.replaceAll('\n',' ')}">${body}</button>`;
    }).join('');
    for(const b of $$('[data-yard]',marks))b.onclick=()=>show(b.dataset.yard);
    if(S.posts.railgun===ONLINE && S.phase==='night' && S.called.siege && S.sup.siege==='gustav'){
      const arm=$('.railcar .yard-gun',marks);
      if(arm && S.shells.some(a=>a.sk==='gustav'))arm.animate([{translate:'0'}, {translate:'-10px 2px',offset:.14}, {translate:'0'}],{duration:960});
    }
    if(S.relays.identified&&!S.relays.uncovered&&S.posts.railgun===1&&!key&&!S.sqs.some(q=>q.res)){
      S.relays.uncovered=1;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        reveal=mp.animate([{transform:'none'},{transform:'translate(-20%, -54%) scale(2.8)',offset:.32},{transform:'translate(-12%, -54%) scale(2.8)',offset:.75},{transform:'none'}],{duration:3700,easing:'ease-in-out'});
      }
    }
  };
  const status=()=>[pinned,S.shopPw,S.bLv('shop'),S.relays.point,S.relays.patrol,S.phase,S.relays.dockFound].join();
  function update(){
    pins();
    if(!key)return;
    if(status()!==current)return show(key);
    const j=S.postOrder(key),p=POSTS[key];
    if(j){
      $('.progress i',note).style.width=(100-100*j.left/j.w)+'%';
      $('em',note).textContent=j!==S.jobs[0]?'工坊排队中':!S.shopPw?'工坊缺人':tim(j.left/S.shopPw);
    }
    const b=$('.yard-price',note);
    if(b)b.innerHTML=costs(p.cost);
  }
  function show(k){
    if(!S.posts[k])return;
    if(!key)reset();
    reveal?.cancel(); hintOff();key=k;
    const p=POSTS[k],j=S.postOrder(k),done=S.posts[k]===ONLINE,rail=k==='railgun',r=S.relays;
    const id=S.sup[k]||p.id,why=S.postWhy(k);
    const focus=rail&&!S.plans.haul?'haul':(rail&&!r.identified||k==='siege'&&!S.plans.hoist)?'hoist':null;
    const action=j?'工坊':!done&&focus?'研究':done?'补给':p.title;
    const talk=rail&&!r.identified?(r.tug?'两辆机车也拉不动。研究员想试试起重机。':'站台边的铁墙，底下有一排排车轮。'):rail&&!done?'车厢里还剩一发炮弹。牵引时，货运少一辆机车。':k==='siege'&&!r.dockFound?'铁筒太重，得有起重机才能拆开看。':done?(rail?'弹药车还剩 '+S.loadFor('gustav').stock+' 发':SUP[id].name):p.story;
    const track=S.railPosition(), options=S.plans.siding?4:3;
    const pointing=rail&&done?`<div class="switchyard">${POINTS.slice(0,options).map((n,i)=>`<button data-at="${i}" class="${(r.point||0)===i?'on':''}">${n}</button>`).join('')}</div>
      <div class="reach"><i class="${track===2?'blind':''}"></i><i></i><i class="${track===1?'blind':''}"></i></div>${S.phase==='night'?'<small>调车将在天亮后执行</small>':''}`:'';
    note.innerHTML=`<h3>${title(k)}</h3><p>${talk}</p>
      ${rail&&S.plans.haul?'<small>铁路运力　'+S.freightKg('rail')+' 千克</small>':''}
      ${pointing}
      ${k==='air'&&done&&S.plans.aviation?'<button class="patrol">'+(r.patrol?'✓':'□')+' 升空待命　每夜 2 汽油</button>':''}
      ${j?'<div class="progress"><i></i></div><em></em>':!done&&!focus?'<div class="yard-price"></div><small>'+(why||tim(p.work/(1+S.topFx('工坊','fix'))/S.shopPw))+'</small>':''}
      <footer>${done?'<button class="b2" data-study>研究</button>':''}<button class="b2 act-yard">${action}</button></footer>`;
    const [x,y]=loc(k);
    note.style.left=clamp(x>825?x-495:x+102,76,1090)+'px';note.classList.add('on');
    note.style.top=clamp(y-note.offsetHeight*.5,90,875-note.offsetHeight)+'px';
    const study=g=>{close();go('lab');PG.lab.focusGun(g)};
    for(const b of $$('[data-at]',note))b.onclick=()=>{r.point=+b.dataset.at;snd.click?.();G.save?.();update()};
    const patrol=$('.patrol',note);if(patrol)patrol.onclick=()=>{r.patrol=!r.patrol;G.save?.();update()};
    const research=$('[data-study]',note);if(research)research.onclick=()=>study(rail?'foundry':p.id);
    $('.act-yard',note).onclick=()=>{
      if(focus&&!done&&!j)return study(focus);
      if(done||j){close();go('shop');if(done)PG.shop.bps(id);return}
      const err=S.order('restore',{g:k});
      if(err)return toast(err);
      snd.click?.();G.save?.();refresh();pins();show(k);
    };
    current=status();update();
  }
  pop(note,close,e=>e.closest('.yard-site'));
  P.key=()=>{if(key||reveal?.playState==='running'){close();return true}};
  return {pins,show,close,update};
}
