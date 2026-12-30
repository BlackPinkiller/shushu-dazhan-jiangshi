import { VW, VH, siteName, namePlate, $, $$, S, SZ, G, put, crewBox, bdAt, bdOff, bodyOf, im, face, costs, toast, refresh, hintOff, tim } from './uikit.js';
import { TEMP, talentName, talentTier } from './rats.js';
import { baseOf, BLD } from './site.js';
import { PLANS } from './retrofit.js';
import { gradeEffect } from './visitors.js';
import { snd } from './audio.js'; import { own } from './uisound.js';

export { siteName as buildingName };
export function modLink(k) {
  if (!S.bLv(k)) return '';
  const plans = PLANS[baseOf(k)];
  const open = plans.filter(p => !p.expand && p.lv <= S.bLv(k)).length;
  const fitted = plans.filter((p,i) => !p.expand && S.mods[k]?.[i]).length;
  return `<button class="mod-link">${im('i_retrofit')}改造 <b class="n">${fitted}/${open}</b></button>`;
}
function changed() { hintOff(); refresh(); G.save?.(); }

const icons = {
  sickroom:'i_med', restroom:'c_zz', lodging:'i_tentr', hiring:'i_tags',
  reload:'i_abox', service:'i_retrofit', lumber:'i_wood', joinery:'i_hammer',
  skylight:'i_roll', nightlab:'i_book', silence:'s_radio', dispatch:'i_flare',
  fastLink:'s_radio', spotNet:'i_comp', supplyNet:'i_abox', dualNet:'i_flare',
  awning:'s_beds', stove:'i_flare', listen:'s_radio', freight:'i_barrow', beacon:'i_comp', survey:'i_roll',
  quiet:'s_beds', bunk:'s_beds2', watch:'i_tags', lamp:'i_flare',
  saws:'s_saw', cart:'i_barrow', shed:'s_table', mill:'i_wood',
  bench:'i_vise', press:'i_part', tools:'s_bench', belt:'s_shop3', rifling:'g_gew98', crane:'g_vickers',
  chem:'i_shell', draft:'i_roll', archive:'i_book', desk:'s_lab2',
  water:'i_drum', soil:'i_seeds', cover:'i_tentr', compost:'f_carrot',
  rack:'i_wood', cold:'i_food', stack:'i_abox', pack:'i_fuel',
  ward:'s_med0', aid:'i_med', surgery:'s_med2', cot:'s_med1',
  drill:'g_gew98', class:'i_book', salt:'i_food', dried:'f_d_carrot',
  powder:'i_shell', case:'i_ammo', tea:'s_table', boxed:'i_can'
};
const headers = { shop: ['工作台', '车间', '专线'], radio: ['通讯', '导航', '', '火力', '调度'], beds: ['铺位', '值夜'], saw: ['工具', '工棚'], farm: ['耕作', '季节'], med: ['门诊', '住院'], lab: ['设备', '协作'], depot: ['储藏', '货架'] };
const sockets = { shop: ['i_vise','s_bench','g_gew98'], radio: ['s_radio','i_comp','','i_flare','i_abox'], beds: ['s_beds','i_tags'], saw: ['i_hammer','s_saw'], farm: ['i_seeds','f_carrot'], med: ['i_med','s_med0'], lab: ['i_vise','i_book'], depot: ['i_barrow','i_abox'] };
// 建筑下沿的尺寸线标注扩建，右侧引线只连改造件。两处都使用原槽位编号。
function extension(i, mod, current) {
  return `<button class="extension" data-node="${i}" aria-pressed="${current}" aria-label="${mod ? '扩建，'+mod.n : '扩建'}">
    <svg aria-hidden="true" viewBox="0 0 280 60" preserveAspectRatio="none">
      <path d="M5 3V51 M275 3V51 M6 37H274" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M4 37l15-4-2 4 2 4zM276 37l-15-4 2 4-2 4z" fill="currentColor"/>
    </svg>
    <span>${im(mod ? icons[mod.id] : 'i_hammer')}<b>${mod?.n || '扩建'}</b></span>
  </button>`;
}
export function improvements(k, back, index) {
  let selected = '';
  const kind = baseOf(k), plans = PLANS[kind], lv = S.bLv(k);
  const installed = i => plans[i].options.find(o => S.modOn(o.id,k));
  const first = plans.findIndex((p,i) => p.lv <= lv && !installed(i));
  const active = index ?? Math.max(0, first), slot = plans[active], chosen = installed(active);
  const item = BLD[k].im[lv - 1] || 's_farm';
  const wing = plans.findIndex(p => p.expand);
  const parts = plans.map((_,i)=>i).filter(i => !plans[i].expand);
  const nodes = parts.map(i => {
    const p = plans[i];
    const mod = installed(i), locked = p.lv > lv;
    const icon = locked ? 'c_lock' : mod ? icons[mod.id] : sockets[kind]?.[i] || 'i_hammer';
    const title = mod?.n || headers[kind]?.[i] || '改造位';
    return `<button class="socket ${active === i ? 'current' : ''} ${locked ? 'sealed' : ''}" data-node="${i}" aria-pressed="${active === i}">
      <span>${im(icon)}</span><b>${title}</b>${locked ? '<small>' + p.lv + ' 级</small>' : ''}
    </button>`;
  }).join('');
  const locked = slot.lv > lv, fitted = !!chosen, price = S.modPrice(slot.options[0].id);
  const choices = slot.options.filter(o => !fitted || o === chosen);
  const papers = choices.map(o => `<button class="proposal ${o === chosen ? 'stamped' : ''} ${o.id === selected ? 'picked' : ''}" data-fit="${o.id}" aria-pressed="${o.id === selected}" ${locked || fitted ? 'disabled' : ''}>
    ${im(icons[o.id])}<span><b>${o.n}</b><em>${o.d}</em></span></button>`).join('');
  // 以贴图实际显示宽度给引线落点和建筑下方的尺寸线定位。
  const [w,h] = SZ[item], height = wing >= 0 ? 146 : 174;
  const width = Math.min(286,Math.round(w * height / h));
  // 菜地牌的木桩在正中，电台的大半幅宽是屋外草地。
  const edge = Math.round(181 + width * (kind==='farm' ? 0 : kind==='radio' ? .17 : .28));
  const lines = parts.map((i,j) => {
    const y = 105 + (j - (parts.length - 1) / 2) * (parts.length>3?46:62);
    return `<path d="M${edge} 105 H358 L395 ${y} H452" class="${active === i ? 'active' : ''}"/>`;
  }).join('');
  bdAt(() => [VW / 2, VH / 2 - 286]);
  const bd = put(762,`<h3>${siteName(k)}<small>${lv} 级</small><button class="lnk return">返回</button></h3>
    <div class="refit">
      <div class="drawing" style="--art-w:${width}px;--art-h:${height}px">
        <svg viewBox="0 0 690 210">${lines}<circle cx="${edge}" cy="105" r="5" fill="${active===wing ? '#e2ecea' : '#ffce78'}"/></svg>
        ${im(item,'structure')}
        ${wing>=0 ? extension(wing,installed(wing),active===wing) : ''}
        <div class="sockets ${parts.length>3?'four':''}">${nodes}</div>
      </div>
      <div class="plans ${choices.length===1 ? 'single' : ''}">${papers}</div>
      <div class="contract">${locked ? '<span>' + slot.lv + ' 级开放</span>' : fitted ?
        (slot.expand ? '<span>已扩建</span>' : '<span>已安装</span>') :
        `<div class="cost">${costs(price)}<em>${tim(S.modTime(slot.options[0].id))}</em></div><button class="btn apply" disabled>${slot.expand?'派工':'安装'}</button>`}</div>
    </div>`);
  $('.return', bd).onclick = back;
  for (const b of $$('[data-node]', bd)) b.onclick = () => improvements(k,back,+b.dataset.node);
  const apply = $('.apply', bd);
  if (!apply) return;
  for (const b of $$('[data-fit]',bd)) b.onclick = () => {
    selected = b.dataset.fit;
    for (const el of $$('[data-fit]',bd)) {
      el.classList.toggle('picked', el === b);
      el.setAttribute('aria-pressed', String(el === b));
    }
    apply.disabled = false;
  };
  apply.onclick = () => {
    if (!selected) return;
    const w = S.modWhy(selected,k);
    if (w) return toast(w);
    bdAt(() => [VW / 2, VH / 2 - 240]);
    crewBox(put, {
      title: siteName(k), sub: S.modName(selected), btn: slot.expand ? '开始扩建' : '开始改造',
      co: price, sec:S.modTime(selected), lv,
      go: ids => {
        if (!S.install(selected,k,ids)) return toast(S.modWhy(selected,k) || '请重新选择工人');
        bdOff(); snd.build?.(); refresh(); G.save?.();
      }
    });
  };
}

// 行程放在单独的纸签上，天赋颜色和铭牌只表示鼠鼠本身的特征。
function departure(r) {
  if (r.stay!==1) return '';
  return `<span class="departure">
    <svg aria-hidden="true" viewBox="0 0 96 26">
      <circle cx="45" cy="15" r="8.4" fill="#bf4c24"/>
      <path fill="#b39564" d="M0 20L9 17 14 18 21 14 28 16 36 13 47 17 62 12 68 15 77 12 96 20V24H0Z"/>
      <path fill="#705939" d="M0 16L9 18 14 15 24 17 32 21 42 21 50 19 56 20 64 16 76 18 88 14 96 17V25H0Z"/>
      <path fill="#493b28" d="M0 20l8 1 4-1-3-1 4-4-2 1 4-7 3 7-1-1 3 5-3-1 3 3 21 3H0ZM54 25l13-3 9-2 5-4-2 1 3-7 3 7-1-1 3 4 9-2v7Z"/>
      <path stroke="#453226" stroke-width="1.4" stroke-linecap="round" fill="none" d="M60 5q3 0 5 3 1-4 5-5m1 6 3 2q1-3 3-3"/>
    </svg>
    <span>明早离开</span>
  </span>`;
}

export function visitorCard(id, back) {
  const r = S.visitor(id);
  if (!r) return back();
  const w = S.hireWhy(id);
  const job = r.job ? (r.sci ? '科学家' : r.job) + ' ' + r.lv + ' 级' : '新手';
  const traits = r.tr.filter(t => TEMP[t]).map(t => `<div><b data-talent="${talentTier(t)}">${TEMP[t][0]}</b><small>${talentName(t)}</small><p>${TEMP[t][1]}</p></div>`).join('');
  const bd = put(466, `<h3>${namePlate(r)}<button class="lnk return">访客列表</button></h3>
    <div class="calling" data-list="${visitorKey()}"><div class="portrait">${bodyOf(id,.325,102,124,'')}</div>
    <div><b>${job}</b><p>${gradeEffect(r)}</p>${departure(r)}</div></div>
    <div class="guestTr">${traits}</div><footer><button class="btn take" ${w?'disabled':''}>${w || '招募'}</button>
    ${r.core ? '' : '<button class="lnk decline">送别</button>'}</footer>`);
  $('.return',bd).onclick = back;
  $('.take',bd).onclick = () => {
    if (!S.recruit(id)) return toast(S.hireWhy(id));
    own();
    changed(); bdOff();
  };
  const leave = $('.decline',bd);
  if (leave) leave.onclick = () => {
    if (!leave.dataset.y) {leave.dataset.y=1;leave.textContent='确认送别';return;}
    if (S.farewell(id)) {changed(); bdOff();}
  };
}

export const visitorKey = () => [S.beds, S.rats.length, S.guestLimit, ...S.guests.map(r => r.id + (r.stay===1 ? '!' : ''))].join();
export function visitors(back) {
  bdAt(() => [VW / 2, VH / 2 - 290]);
  const list = S.guests.map(r => {
    const tags = r.tr.map(t => TEMP[t] ? `<span data-talent="${talentTier(t)}" data-t="txt:${TEMP[t][0]}|${talentName(t)}|${TEMP[t][1]}">${TEMP[t][0]}</span>` : '').join('');
    const job = r.job ? (r.sci ? '科学家' : r.job) + ' ' + r.lv + ' 级' : '新手';
    const w = S.hireWhy(r.id);
    return `<section><button data-profile="${r.id}" data-t="rat:${r.id}">${face(r.id)}</button>
      <div class="guestBio"><b>${namePlate(r)}</b>${job}<p>${tags}</p></div>
      ${departure(r)}
      <button class="btn" data-hire="${r.id}" ${w ? 'disabled' : ''}>${w || '招募'}</button>
      ${r.core ? '' : `<button class="sendoff" data-release="${r.id}">送别</button>`}</section>`;
  }).join('');
  const bd = put(622, `<h3>访客列表<small>床位 ${S.rats.length} / ${S.beds}</small><button class="lnk return">返回</button></h3>
    <div class="guests" data-list="${visitorKey()}">${list || '<p>还没有访客</p>'}</div>
    ${S.guests.length < S.guestLimit ? '<p class="r">下一位访客<b class="arrival"></b></p>' : ''}`);
  arrivals();
  for (const b of $$('[data-profile]',bd)) b.onclick = () => visitorCard(+b.dataset.profile, () => visitors(back));
  $('.return', bd).onclick = back;
  for (const b of $$('[data-hire]', bd)) b.onclick = () => {
    if (!S.recruit(+b.dataset.hire)) return toast(S.hireWhy(+b.dataset.hire));
    own();
    changed(); visitors(back);
  };
  for (const b of $$('[data-release]', bd)) b.onclick = () => {
    if (!b.dataset.y) { b.dataset.y = 1; b.textContent = '确认'; return; }
    if (S.farewell(+b.dataset.release)) { changed(); visitors(back); }
  };
}
export function arrivals() {
  const t = $('.bd .arrival');
  if (t) {
    const label=S.arrivalOutlook();
    if(t.textContent!==label)t.textContent=label;
  }
}
