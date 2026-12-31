import { $, $$, el, S, G, NM, face, pk, hintOff, toast, pickRat, refresh, gain, can1, lvOf, siteName } from './uikit.js';
import { SEAT } from './rats.js';

// 建筑、工坊和研究所共用。空位只加人，已有人时只替换打开菜单时点中的那只。site 是哪一座，不写就管这个岗位所有的
export function bindWorker(b, job, redraw, title = job, site = '') {
  const id = +(b.dataset.w || b.dataset.i || 0);
  const other = id ? S.ratOf(id) : null, held = b.parentNode.className === 'worker' ? b.parentNode : null;        // 刷新时留下来的，外面那层还在
  if (other && S.busyAt(other) === job) {
    held?.replaceWith(b);
    b.setAttribute('aria-disabled','true');
    b.setAttribute('aria-label',other.n + (other.out ? '正在拆车' : other.at === '工地' ? '正在施工' : '集结中'));
    b.classList.add('on-loan');
    $('.fc',b).classList.add('busy-face');
    b.onclick = e => e.stopPropagation();
    return;
  }
  const roster = () => site ? S.siteStaff(job, site) : S.staff(job), here = r => (r.at === job || S.busyAt(r) === job) && (!site || S.siteAt(r) === site);
  const valid = () => id ? can1(other) && !S.busyAt(other) && other.at === job && roster().includes(other) : roster().length < (site ? S.siteCap(site) : S.seatCap(job));
  const update = ok => {
    hintOff();
    if (!ok) toast('无法安排');
    else G.save?.();
    refresh();
    redraw();
  };
  const rest = () => update(valid() && S.post(other, '休息'));
  b.onclick = event => {
    event.stopPropagation();
    if (!valid()) return update(false);
    hintOff();
    const skip = S.rats.filter(r => here(r) || (b.dataset.sc && !r.sci)).map(r => r.id);
    pickRat(other ? '更换' + other.n : title, SEAT[job][1],
      i => update(valid() && S.post(S.ratOf(i), job, other, site)), skip,
      i => gain(i, job, other, site), false, other ? rest : null);
  };
  if (!other || !can1(other)) return void held?.replaceWith(b);
  const wrap = held || el('div', 'worker'), off = held ? held.lastElementChild : el('button', 'stand-down');
  off.setAttribute('aria-label', '让' + NM(id) + '休息');
  off.dataset.t = 'txt:撤岗休息';
  if (!held) { b.replaceWith(wrap); wrap.append(b, off); }
  off.onclick = rest;
}

// 更多工位仍在当前建筑内管理。
export function allWorkers(job, redraw, site = '') {
  const list = site ? S.siteStaff(job, site) : S.staff(job), key = SEAT[job][1], p = $('.pkr');
  p.className = 'pkr rts staff-all';
  p.onclick = null;
  p.innerHTML = `<header><b>${site ? siteName(site) : job}</b><small>${list.length} / ${site ? S.siteCap(site) : S.seatCap(job)}</small></header>
    <div class="g">${list.map(r => `<button data-w="${r.id}" data-t="rat:${r.id}">${face(r.id)}<b>${r.n}</b><small>${key} ${lvOf(r.id,key)} 级</small></button>`).join('')}</div>`;
  for (const b of $$('[data-w]', p)) bindWorker(b, job, () => { pk(0); redraw(); }, job, site);
  pk(1);
}
