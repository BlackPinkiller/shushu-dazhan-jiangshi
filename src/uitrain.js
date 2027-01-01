// 装车：去别的据点（规矩在 rail.js）。上头停着一列车，点加号加挂；底下三样，谁去、带哪几门、带多少东西，挑中的当场上车。
// 从探索地图西边的车站进来。顺河那一程是驳船，进山是卡车，图换一套（art/ui 的 tr_、bo_、tk_）
import { patch, setTip, S, G, PG, $, $$, el, im, page, bgx, go, pop, toast, shakeE, hintOff, num, row, face, fly, picOf, PIC, GN, VW, hooks, cur, clamp, costs, R, rewardText, LO } from './uikit.js';
import { MAPS, MAPID } from './realm.js';
import { CARS, CARN, SEATN, GUNN, TONS, KG, LAR, LEGK, weigh, carName, legOf } from './rail.js';
import { nameOf, atOf, clsOf } from './goods.js';
import { cue } from './uisound.js';

const VEH = { port: 'bo', dam: 'tk' }, BACK = { port: 'boatb', dam: 'truckb' }, HOW = { mill: '火车', port: '驳船', dam: '车队' }, ICO = { coach: 'i_tags', flat: 'g_stokes', box: 'i_abox' };
// 自动装的时候先装什么：[一样, 最多带库存几成]
const FIRST = [['part', .9], ['steel', .9], ['med', .8], ['food', .75], ['build', .9], ['ammo', .6], ['shell', .7], ['book', 1], ['fuel', .8], ['meat', .8], ['spice', .8], ['seed', .8], ['wood', .5]];
export const initTrain = () => {
  const P = page('train', `<div class="bk_">${bgx('trainb')}</div><div class="shade t"></div><h1 class="ttl">装车</h1><nav class="tabs"></nav><button class="mkx" aria-label="返回"><svg viewBox="0 0 24 24"><path d="M5 5 19 19M19 5 5 19"/></svg></button>
    <div class="trn"><div class="cars"></div></div>
    <div class="ldb"><section class="t_rat"><h4>鼠鼠<small></small></h4><div class="ls"></div></section><section class="t_gun"><h4>重武器<small></small></h4><div class="ls"></div></section><section class="t_bag"><h4>物资<small></small></h4><div class="ls"></div></section>
    <aside class="tkt"><h3></h3><div class="t_in"></div><footer><button class="b2">自动装车</button><button class="btn">发车</button></footer></aside></div>`);
  let to = '', rats = new Set(), guns = new Set(), res = {}, sig = '', gone = 0, leaveT = 0, own = 0; const cars = $('.cars', P.e), tk = $('.tkt', P.e), adds = el('div', 'addc'); P.e.append(adds);
  const cargo = () => ({ rats: [...rats], guns: [...guns], res }), room = () => S.trainRoom(to), leg = () => legOf(MAPID, to), folk = () => S.rats.filter(r => !r.core).sort((a, b) => b.lv - a.lv || a.id - b.id), have = k => Math.floor(LAR.has(k) ? S.larder[k] || 0 : S.res[k] || 0);
  const veh = k => `${VEH[leg().id] || 'tr'}_${k}`, left = () => room().kg - weigh(res);
  // ---- 按住接着加 ----
  const hold = (b, f) => { let t = 0, w; const stop = () => { clearTimeout(t); t = 0; }; b.onpointerdown = e => { if (e.button) return; e.preventDefault(); w = 340; const step = () => { if (f() === false) return stop(); t = setTimeout(step, w); w = Math.max(45, w * .72); }; step(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; };
  const unit = k => { const n = have(k); return Math.max(1, n > 4000 ? 500 : n > 1200 ? 100 : n > 200 ? 20 : n > 40 ? 5 : 1); };
  const put = (k, d) => { own = 1; const n = res[k] || 0, top = Math.min(have(k), n + Math.floor((left() + 1e-6) / KG[k])), v = clamp(n + d, 0, top); if (v === n) { if (d > 0) { shakeE($(`[data-k="${k}"]`, P.e)); if (n < have(k)) toast('已满载'); } return false; } if (v) res[k] = v; else delete res[k]; cue('click'); draw(); return v > 0 && v < top; };
  const auto = () => { own = 0;      // own：自己动手挑过了，换目的地就不替她重挑
    const M = room(); rats = new Set(); guns = new Set(); res = {};
    // 鼠鼠：每个本行先挑最好的一只，剩下的座位按等级
    const L = folk().filter(r => !r.rt), seen = new Set(); for (const r of L) if (rats.size < M.seats && !seen.has(r.job)) { seen.add(r.job); rats.add(r.id); } for (const r of L) if (rats.size < M.seats) rats.add(r.id);
    S.railGuns(to).filter(q => clsOf(q.g) !== 'sup').sort((a, b) => atOf(b.g) - atOf(a.g) || b.hp - a.hp).slice(0, M.guns).forEach(q => guns.add(q.u));
    for (const share of [.6, 1]) for (const [k, f] of FIRST) { const n = res[k] || 0, want = Math.floor(have(k) * f * share) - n, fit = Math.floor(left() / KG[k] * (share < 1 ? .42 : 1)); const v = Math.min(want, fit); if (v > 0) res[k] = n + v; }
    draw();
  };
  const trim = () => {        // 换了目的地、少了一节，装不下的先下车
    const M = room(), live = new Set(S.rats.map(r => r.id)), okG = new Set(S.railGuns(to).map(q => q.u)); for (const i of rats) if (!live.has(i)) rats.delete(i); for (const u of guns) if (!okG.has(u)) guns.delete(u);
    while (rats.size > M.seats) rats.delete([...rats].pop()); while (guns.size > M.guns) guns.delete([...guns].pop()); for (const k of Object.keys(res)) { res[k] = Math.min(res[k], have(k)); if (!res[k]) delete res[k]; }
    for (const [k] of [...FIRST].reverse()) { const over = weigh(res) - M.kg; if (over <= 0) break; if (res[k]) { res[k] = Math.max(0, res[k] - Math.ceil(over / KG[k])); if (!res[k]) delete res[k]; } }
  };
  // 一节车厢几个位子：整列车合起来向上取整，再一节节分
  const part = (k, i, n) => { const k_ = LEGK[leg().id] || 1, j = S.train.slice(0, i).filter(q => q === k).length; return Math.ceil(n * (j + 1) * k_) - Math.ceil(n * j * k_); };
  const carH = (k, i, seat, gun, kg) => {
    const k_ = LEGK[leg().id] || 1; let in_ = '';
    if (k === 'coach') in_ = `<div class="st">${Array.from({ length: part(k, i, SEATN) }, (_, j) => { const r = seat.shift(); return r ? face(r) : '<i></i>'; }).join('')}</div>`;
    else if (k === 'flat') in_ = `<div class="gs">${Array.from({ length: part(k, i, GUNN) }, () => { const u = gun.shift(), q = u && S.itm(u); return q ? im(picOf(q.g)) : '<i></i>'; }).join('')}</div>`;
    else { const cap = TONS * k_, v = clamp(kg.v / cap, 0, 1); kg.v = Math.max(0, kg.v - cap); in_ = `<div class="bx"><u style="--k:${v}"></u></div>`; }
    return `<div class="car c-${k}" data-i="${i}">${im(veh(k), 'b')}${in_}<b>${carName(k, leg().id)}</b></div>`;
  };
  const drawCars = () => {
    const seat = [...rats], gun = [...guns], kg = { v: weigh(res) }, T = S.train;
    cars.innerHTML = `<div class="car c-loco">${im(veh('loco'), 'b')}</div>` + T.map((k, i) => carH(k, i, seat, gun, kg)).join('') + (T.length < CARN ? '<button class="plus" data-t="txt:加挂|最多 ' + CARN + ' 节"><svg viewBox="0 0 40 40"><path d="M20 6V34M6 20H34"/></svg></button>' : '');
    const n = T.length + 1, w = 268, k = Math.min(LO ? .66 : 1.1, (VW - (LO ? 60 : 150)) / (n * w + (T.length < CARN ? 110 : 20))); cars.style.setProperty('--k', k); cars.style.width = n * w + 110 + 'px';
    const b = $('.plus', cars); if (b) b.onclick = () => openAdd(b);
  };
  pop(adds, () => adds.classList.remove('on'), t => t.closest('.plus'));
  const openAdd = b => {
    hintOff(); const cap = { coach: `座位 +${part('coach', S.train.length, SEATN)}`, flat: `炮位 +${part('flat', S.train.length, GUNN)}`, box: `载重 +${num(TONS * (LEGK[leg().id] || 1))} 公斤` };
    adds.innerHTML = Object.keys(CARS).map(k => `<button data-k="${k}">${im(veh(k))}<b>${carName(k, leg().id)}</b><small>${cap[k]}</small><span>${costs(CARS[k].c)}</span></button>`).join('');
    const a = b.getBoundingClientRect(), z = P.e.getBoundingClientRect(), s = z.width / VW; adds.style.left = clamp((a.left + a.width / 2 - z.left) / s - 300, 96, VW - 636) + 'px'; adds.style.top = (a.bottom - z.top) / s + 14 + 'px'; adds.classList.add('on');
    $$('button', adds).forEach(q => q.onclick = () => { const k = q.dataset.k, w = S.carWhy(k); if (w) { shakeE(q); return toast(w); } S.carAdd(k); cue('buy'); adds.classList.remove('on'); if (own) draw(); else auto(); const c = $$('.car', cars).pop(); c.animate([{ transform: 'translateX(420px)' }, { transform: 'translateX(-10px)', offset: .82 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' }); G.save?.(); });
  };
  const board = (id, tag, inn, sel) => { const t = $(sel, cars), a = tag.getBoundingClientRect(); draw(); const b = [...$$(sel, cars)].pop(); if (!inn || !b) return; const z = P.e.getBoundingClientRect(), s = z.width / VW, q = r => ({ x: (r.left - z.left) / s, y: (r.top - z.top) / s, w: r.width / s, h: r.height / s }); fly(tag.querySelector('.fc,img')?.outerHTML || '', q(a), q(b.getBoundingClientRect()), 330); };
  const drawL = () => {
    const M = room(), W = $('.t_rat', P.e), Q = $('.t_gun', P.e), B = $('.t_bag', P.e);
    $('small', W).textContent = `${rats.size} / ${M.seats}`; $('small', Q).textContent = `${guns.size} / ${M.guns}`; $('small', B).textContent = `${num(Math.ceil(weigh(res)))} / ${num(M.kg)} 公斤`; [[W, rats.size, M.seats], [Q, guns.size, M.guns], [B, weigh(res), M.kg]].forEach(([e, a, b]) => e.classList.toggle('full', a >= b - 1e-6 && b > 0));
    const wl = $('.ls', W), key = folk().map(r => r.id + '.' + r.lv + '.' + r.at).join(); if (wl.k !== key) { wl.k = key; patch(wl, folk().map(r => `<button data-id="${r.id}" data-t="rat:${r.id}" data-s="t">${face(r.id)}<b>${r.n}</b><small>${r.job || '新来的'}　${r.lv} 级</small></button>`).join('')); $$('button', wl).forEach(b => b.onclick = () => { const i = +b.dataset.id, on = rats.has(i); if (!on && rats.size >= room().seats) { shakeE(b); return toast('座位不够，可以加挂' + carName('coach', leg().id)); } if (!on && R(i)?.rt) { shakeE(b); return toast('训练中'); } on ? rats.delete(i) : rats.add(i); own = 1; cue('click'); board(i, b, !on, '.st .fc'); }); }
    $$('button', wl).forEach(b => b.classList.toggle('on', rats.has(+b.dataset.id)));
    const L = S.railGuns(to).sort((a, b) => atOf(b.g) - atOf(a.g) || b.hp - a.hp), gl = $('.ls', Q), gk = L.map(q => q.u + '.' + (q.hp | 0)).join(); if (gl.k !== gk) { gl.k = gk; patch(gl, L.map(q => `<button data-u="${q.u}" data-t="gun:${q.g}" data-s="t">${im(picOf(q.g))}<b>${nameOf(q.g)}</b><small>耐久 ${Math.round(q.hp)}%${S.holder(q.u) ? '　使用中' : ''}</small></button>`).join('') || '<p class="none">没有可以搬走的重武器</p>'); $$('button', gl).forEach(b => b.onclick = () => { const u = +b.dataset.u, on = guns.has(u); if (!on && guns.size >= room().guns) { shakeE(b); return toast('炮位不够，可以加挂' + carName('flat', leg().id)); } on ? guns.delete(u) : guns.add(u); own = 1; cue('click'); board(u, b, !on, '.gs img'); }); }
    $$('button', gl).forEach(b => b.classList.toggle('on', guns.has(+b.dataset.u)));
    const bl = $('.ls', B), ks = Object.keys(KG).filter(k => have(k) > 0 || res[k]), bk = ks.join(); if (bl.k !== bk) { bl.k = bk; bl.innerHTML = ''; for (const k of ks) { const e = el('div', 'ware', `<span class="pc" data-t="txt:${GN[k]}|每 100 个：${+(KG[k] * 100).toFixed(1)} 公斤">${im(PIC[k])}</span><div><b>${GN[k]}</b><small>库存 <b class="hv_"></b></small></div><div class="st_"><button aria-label="减少">−</button><b class="n"></b><button aria-label="增加">+</button></div>`); e.dataset.k = k; const [a, b] = $$('.st_ button', e); hold(a, () => put(k, -unit(k))); hold(b, () => put(k, unit(k))); bl.append(e); } }
    $$('.ware', bl).forEach(e => { const k = e.dataset.k, n = res[k] || 0; $('.n', e).textContent = num(n); $('.hv_', e).textContent = num(have(k) - n); e.classList.toggle('in', n > 0); const [a, b] = $$('.st_ button', e); a.disabled = !n; b.disabled = n >= have(k); });
  };
  const drawT = () => {
    const M = room(), why = S.railWhy(to, cargo()), stay = S.rats.filter(r => !r.core && !rats.has(r.id)).length, dest = S.bases[to]; $('h3', tk).textContent = MAPS[to].n;
    $('.t_in', tk).innerHTML = `<div class="core_" data-t="txt:随行|指挥官、点点、奶油不占座位">${S.rats.filter(r => r.core).map(r => face(r.id)).join('')}</div>` + row('交通', HOW[leg().id]) + row('随行', `${rats.size} 只鼠鼠`) + row('留守', `${stay} 只鼠鼠`) + (dest ? row('当地', `${dest.rats.length} 只鼠鼠，城墙 ${dest.wall} 级`) : row('当地', '首次前往')) + (S.bases && Object.keys(S.bases).length ? row('留守补给', `${S.shipIn} 夜后到`) : '');
    const b = $('.btn', tk); b.disabled = false; b.classList.toggle('no', !!why); setTip(b, why && 'txt:' + why);
  };
  const tabs = () => { const L = S.railTo(), N = $('.tabs', P.e); N.innerHTML = L.map(k => `<button data-k="${k}" class="${k === to ? 'on' : ''}">${MAPS[k].n}</button>`).join(''); $$('button', N).forEach(b => b.onclick = () => { if (to === b.dataset.k) return; to = b.dataset.k; cue('click'); tabs(); if (own) draw(); else auto(); }); };
  let bk = 'trainb'; const back = () => { const n = BACK[leg().id] || 'trainb'; if (n === bk) return; const w = $('.bk_', P.e); w.insertAdjacentHTML('beforeend', bgx(bk = n)); const [a, ...b] = [...w.children].reverse(); a.animate({ opacity: [0, 1] }, 260).onfinish = () => b.forEach(e => e.remove()); };      // 换一程，底图跟着换
  const draw = () => { trim(); back(); drawCars(); drawL(); drawT(); };
  $('.b2', tk).onclick = () => { cue('click'); auto(); };
  $('.mkx', P.e).onclick = () => go('map');
  $('.btn', tk).onclick = () => {
    const w = S.railWhy(to, cargo()); if (w) { shakeE($('.btn', tk)); return toast(w); } if (gone) return; gone = 1; hintOff();
    cue('train'); P.e.classList.add('off'); leaveT = setTimeout(() => { const n = S.railGo(to, cargo()); if (!n || !G.move(n, MAPS[to].n)) { gone = 0; P.e.classList.remove('off'); toast('无法出发'); draw(); } }, 3400);
  };
  P.open = k => { to = k && S.railTo().includes(k) ? k : S.railTo().includes(to) ? to : S.railTo()[0]; go('train'); };
  P.in = () => { if (!to) to = S.railTo()[0]; gone = 0; P.e.classList.remove('off'); tabs(); if (!rats.size && !guns.size && !Object.keys(res).length) auto(); else draw(); };
  P.out = () => { adds.classList.remove('on'); clearTimeout(leaveT); gone = 0; };
  P.key = () => { if (adds.classList.contains('on')) { adds.classList.remove('on'); return true; } go('map'); return true; };
  const sg = () => [S.phase, S.rats.length, S.inv.length, S.train.length, Object.keys(KG).map(k => Math.floor(have(k))).join('.'), S.sqs.map(q => q.st).join()].join('|');
  hooks.push(() => { if (cur !== 'train' || gone) return; const s = sg(); if (s !== sig) { sig = s; draw(); } });
};
// 留守那边送来的账：几夜一趟，吃的和零件，悬停看是哪个据点送的
export const shipText = B => rewardText({ food: B.food, meat: B.meat, spice: B.spice, part: B.part });
