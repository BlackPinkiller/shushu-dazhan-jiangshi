import { namePlate, $, $$, S, G, PG, put, crewBox, bdAt, bdOff, bodyOf, im, face, costs, toast, refresh, hintOff, tim } from './uikit.js';
import { TEMP, talentName, talentTier } from './rats.js';
import { baseOf, BLD, ANNEX } from './site.js';
import { PLANS } from './retrofit.js';
import { gradeEffect } from './visitors.js';
import { snd } from './audio.js';

export function buildingName(k) {
  const base = baseOf(k);
  return BLD[k].n + (S.kin(base).length > 1 ? ' ' + (k.split('_')[1] || 1) : '');
}
export function modLink(k) {
  if (!S.bLv(k)) return '';
  const open = PLANS[baseOf(k)].filter(p => p.lv <= S.bLv(k)).length;
  return `<button class="mod-link">${im('i_retrofit')}改造 <b class="n">${(S.mods[k] || []).filter(Boolean).length}/${open}</b></button>`;
}
function changed() { hintOff(); snd.buy?.(); refresh(); G.save?.(); }

const icons = {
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
const headers = { shop: ['工作台', '车间', '专线'], radio: ['通讯', '导航'], beds: ['铺位', '值夜'], saw: ['工具', '工棚'], farm: ['耕作', '季节'], med: ['门诊', '住院'], lab: ['设备', '协作'], depot: ['储藏', '货架'] };
const sockets = { shop: ['i_vise','i_hammer','g_gew98'], radio: ['s_radio','i_comp'], beds: ['s_beds','i_tags'], saw: ['i_hammer','s_saw'], farm: ['i_seeds','f_carrot'], med: ['i_med','s_med0'], lab: ['i_vise','i_book'], depot: ['i_barrow','i_abox'] };
export function improvements(k, back, index) {
  let selected = '';
  const kind = baseOf(k), plans = [...PLANS[kind]], lv = S.bLv(k);
  const child = S.annexOf(k), lock = S.annexPlan[k];
  if (ANNEX[kind] && !S.attached[k]) {
    const keys = child ? [child] : lock ? [lock] : ANNEX[kind];
    plans.push({lv:1, annex:true, options:keys.map(id=>({
      id,n:BLD[id].n, d:BLD[id].d[Math.max(0,S.bLv(id)-1)], icon:BLD[id].im[Math.max(0,S.bLv(id)-1)],
      why:child ? '' : S.bLv(id) ? '已建造' : S.upOf(id) ? '正在建造' : S.preOf(id) ? '需要'+S.preOf(id) : ''
    }))});
  }
  const installed = i => plans[i].options.find(o => plans[i].annex ? child === o.id : S.modOn(o.id,k));
  const first = plans.findIndex((p,i) => p.lv <= lv && !installed(i));
  const active = index ?? Math.max(0, first), slot = plans[active], chosen = installed(active);
  const item = BLD[k].im[lv - 1] || 's_farm';
  const n = plans.length;
  const nodes = plans.map((p,i) => {
    const mod = installed(i), locked = p.lv > lv;
    const icon = p.annex ? mod?.icon || 'i_hammer' : locked ? 'c_lock' : mod ? icons[mod.id] : sockets[kind]?.[i] || 'i_hammer';
    const title = p.annex ? '扩建' : mod?.n || headers[kind]?.[i] || '改造位';
    return `<button class="socket ${active === i ? 'current' : ''} ${locked ? 'sealed' : ''}" data-node="${i}">
      <span>${im(icon)}</span><b>${title}</b>${locked ? '<small>' + p.lv + ' 级</small>' : ''}
    </button>`;
  }).join('');
  const locked = slot.lv > lv, fitted = !!chosen, price = slot.annex ? null : S.modPrice(slot.options[0].id);
  const choices = slot.options.filter(o => !fitted || o === chosen);
  const papers = choices.map(o => `<button class="proposal ${o === chosen ? 'stamped' : ''} ${o.id === selected ? 'picked' : ''}" data-fit="${o.id}" aria-pressed="${o.id === selected}" ${locked || fitted || o.why ? 'disabled' : ''}>
    ${im(o.icon || icons[o.id])}<span><b>${o.n}</b><em>${o.why || o.d}</em></span></button>`).join('');
  const spacing = n>3 ? 50 : 66;
  const lines = plans.map((p,i) => {
    const y = 105 + (i - (n - 1) / 2) * spacing;
    const edge = kind === 'radio' ? 230 : 289;
    return `<path d="M${edge} 105 H358 L395 ${y} H452" class="${active === i ? 'active' : ''}"/>`;
  }).join('');
  bdAt(800, 164);
  const bd = put(762,`<h3>${buildingName(k)}<small>${lv} 级</small><button class="lnk return">返回</button></h3>
    <div class="refit">
      <div class="drawing">
        <svg viewBox="0 0 690 210">${lines}<circle cx="${kind === 'radio' ? 230 : 289}" cy="105" r="5"/></svg>
        ${im(item,'structure')}<div class="sockets ${n>3?'four':''}">${nodes}</div>
      </div>
      <div class="plans ${choices.length===1 ? 'single' : ''}">${papers}</div>
      <div class="contract">${locked ? '<span>' + slot.lv + ' 级开放</span>' : fitted ?
        slot.annex ? '<button class="b2 inspect">'+(S.upOf(child)?'查看工地':'查看附房')+'</button>' : '<span>已安装</span>' :
        `<div class="cost">${price ? costs(price) + '<em>' + tim(S.modTime(slot.options[0].id)) + '</em>' : ''}</div><button class="btn apply" disabled>${slot.annex?'扩建':'安装'}</button>`}</div>
    </div>`);
  $('.return', bd).onclick = back;
  for (const b of $$('[data-node]', bd)) b.onclick = () => improvements(k,back,+b.dataset.node);
  const inspect = $('.inspect',bd);
  if (inspect) inspect.onclick = () => PG.camp.info(child);
  const apply = $('.apply', bd);
  if (!apply) return;
  for (const b of $$('[data-fit]',bd)) b.onclick = () => {
    selected = b.dataset.fit;
    for (const el of $$('[data-fit]',bd)) {
      el.classList.toggle('picked', el === b);
      el.setAttribute('aria-pressed', String(el === b));
    }
    if (slot.annex) {
      if (!S.annexHosts(selected).includes(k)) return improvements(k,back,active);
      const n=S.nextOf(selected);
      $('.cost',bd).innerHTML=costs(n.c)+'<em>'+tim(n.t)+'</em>';
    }
    apply.disabled = false;
  };
  apply.onclick = () => {
    if (!selected) return;
    if (slot.annex) return PG.camp.annex(selected,k);
    const w = S.modWhy(selected,k);
    if (w) return toast(w);
    bdAt(800,210);
    crewBox(put, {
      title: buildingName(k), sub: S.modName(selected), btn: '开始改造',
      co: price, sec:S.modTime(selected), lv,
      go: ids => {
        if (!S.install(selected,k,ids)) return toast(S.modWhy(selected,k) || '请重新选择工人');
        bdOff(); snd.build?.(); refresh(); G.save?.();
      }
    });
  };
}

export function visitorCard(id, back) {
  const r = S.visitor(id);
  if (!r) return back();
  const w = S.hireWhy(id);
  const job = r.job ? (r.sci ? '科学家' : r.job) + ' ' + r.lv + ' 级' : '新手';
  const traits = r.tr.filter(t => TEMP[t]).map(t => `<div><b data-talent="${talentTier(t)}">${TEMP[t][0]}</b><small>${talentName(t)}</small><p>${TEMP[t][1]}</p></div>`).join('');
  const bd = put(466, `<h3>${namePlate(r)}<button class="lnk return">访客列表</button></h3>
    <div class="calling" data-list="${visitorKey()}"><div class="portrait">${bodyOf(id,.325,102,124,'')}</div>
    <div><b>${job}</b>${r.stay===1?'<strong>明早离开</strong>':''}<p>${gradeEffect(r)}</p></div></div>
    <div class="guestTr">${traits}</div><footer><button class="btn take" ${w?'disabled':''}>${w || '招募'}</button>
    ${r.core ? '' : '<button class="lnk decline">送别</button>'}</footer>`);
  $('.return',bd).onclick = back;
  $('.take',bd).onclick = () => {
    if (!S.recruit(id)) return toast(S.hireWhy(id));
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
  bdAt(800, 160);
  const list = S.guests.map(r => {
    const tags = r.tr.map(t => TEMP[t] ? `<span data-talent="${talentTier(t)}" data-t="txt:${TEMP[t][0]}|${talentName(t)}|${TEMP[t][1]}">${TEMP[t][0]}</span>` : '').join('');
    const job = r.job ? (r.sci ? '科学家' : r.job) + ' ' + r.lv + ' 级' : '新手';
    const w = S.hireWhy(r.id);
    return `<section class="${r.stay===1?'leaving':''}"><button data-profile="${r.id}" data-t="rat:${r.id}">${face(r.id)}</button>
      <div><b>${namePlate(r)}</b>${job}
      <p>${r.stay===1?'<strong>明早离开</strong>':''}${tags}</p></div>
      <button class="btn" data-hire="${r.id}" ${w ? 'disabled' : ''}>${w || '招募'}</button>
      ${r.core ? '' : `<button class="sendoff" data-release="${r.id}">送别</button>`}</section>`;
  }).join('');
  const bd = put(560, `<h3>访客列表<small>床位 ${S.rats.length} / ${S.beds}</small><button class="lnk return">返回</button></h3>
    <div class="guests" data-list="${visitorKey()}">${list || '<p>还没有访客</p>'}</div>
    ${S.guests.length < S.guestLimit ? '<p class="r">下一位访客<b class="arrival"></b></p>' : ''}`);
  arrivals();
  for (const b of $$('[data-profile]',bd)) b.onclick = () => visitorCard(+b.dataset.profile, () => visitors(back));
  $('.return', bd).onclick = back;
  for (const b of $$('[data-hire]', bd)) b.onclick = () => {
    if (!S.recruit(+b.dataset.hire)) return toast(S.hireWhy(+b.dataset.hire));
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
    const [a,b]=S.arrivalRange(), label='约 '+a+' 至 '+b+' 夜';
    if(t.textContent!==label)t.textContent=label;
  }
}
