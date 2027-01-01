import { cue } from './uisound.js';
import { POSTS, MODES } from './outposts.js';
import { DEVICES } from './defense.js';
// 工坊页：工作台（正在造的那件、排队、制造人员、品质）、图纸抽屉（武器、弹药）、武器库（一件件挂墙上，能拖给鼠鼠）。盖了好几座就一座一张工作台（12-29 她要的），标题下面的牌子、滚轮左右滑着换，武器库是共用的
import { bindWorker } from './uistaff.js';
import { patch, VW, VH, LO, $, $$, el, S, AS, SZ, im, warm, R, NM, ME, face, page, PG, go, cur, pop, toast, hintOff, badge, rc, clamp, tim, num, have, costs, lackOf, lackTx, resBar, PIC, GN, pickRat, unit, lvOf, equip, users, canTw, TWNO, whyNot, NEED, sideJob, bestIt, dragGun, DG, SW, endSwap, back, hooks, fly, shakeE, st, QC, SPN, picOf, bgx, refresh, fitTx, siteName, K } from './uikit.js'; import { isHere } from './realm.js';
import { GUN } from './arms.js'; import { SUP } from './support.js'; import { nameOf, clsOf, atOf, jobOf, heavy, CL, QN, workOf, shellGun, lockTx } from './goods.js'; import { snd } from './audio.js'; import { QMAX, DUTIES } from './shop.js'; import { BLD } from './site.js';
const CAT = [['步枪', ['rifle']], ['冲锋枪、霰弹枪', ['smg', 'shot']], ['轻机枪', ['lmg']], ['狙击枪', ['snip']], ['投掷、喷火', ['gren', 'fire']], ['重机枪', ['hmg']], ['防空', ['aa']], ['火炮', ['mort']], ['支援', ['sup']]], ALL = () => [...Object.keys(GUN), ...Object.keys(SUP)].filter(g => g !== 'c96' && (isHere(g) || S.ownN(g)));
export const initShop = () => {
  let AT = 'shop'; const at = () => S.bLv(AT) ? AT : AT = S.kin('shop')[0] || 'shop', pw = () => S.pwAt(at());
  const J = () => S.jobsAt(at()), T_ = j => j.k === 'device' ? '城防' : j.k === 'gun' ? CL[clsOf(j.g)].n : j.k === 'fix' ? '维修' : '弹药', jn = j => j.k==='restore' ? POSTS[j.g].title : j.k==='kit' ? SUP[j.g].btn.replace('<br>','')+'补给' : j.k === 'device' ? DEVICES[j.g].name : j.k === 'ammo' ? GN[j.g] : nameOf(j.g), pc = j => (1 - j.left / j.w) * 100, cnt = j => j.k === 'ammo' ? '×' + num(j.q * j.n) : j.k === 'fix' ? '维修' : j.n > 1 ? '×' + j.n : '', ip = j => j.k==='restore' ? picOf(POSTS[j.g].id) : j.k==='kit' ? 'i_abox' : j.k === 'device' ? DEVICES[j.g].icon : j.k === 'ammo' ? PIC[j.g] : picOf(j.g), bp = j => j.k !== 'kit' && j.k !== 'ammo' && SZ['big_' + j.g] ? 'big_' + j.g : ip(j), lf = j => S.jobT(j);
  const P = page('shop', `<div class="v0">${bgx('bench')}${im('bn_vise', 'vi')}${im('bn_can', 'ca')}${im('bn_gear', 'ge')}<div class="wb">${im('bn_file', 'fi')}${im('bn_brush', 'br')}${im('bn_tube', 'tu')}<div class="on-cloth"></div><div class="who"></div><div class="q4"></div></div></div><div class="v1"><div class="rkb"></div><div class="pgs"></div><nav class="lines"></nav><div class="pgd"></div><div class="note"></div></div><div class="shade t"></div><h1 class="ttl">工坊</h1><nav class="sw"><button data-s="0">工作台</button><button data-s="1">武器库</button></nav><nav class="shops" aria-label="工坊"></nav><div class="dtp"></div><div class="rs"></div><div class="swb"></div><div class="sheet"><div class="hd"><b>图纸</b><nav class="lines bp-tabs" aria-label="图纸分类"></nav><span class="bp-total">队列 <span class="n"></span></span><button class="lnk">收起</button></div><div class="bps"></div><button class="sa l"><svg viewBox="0 0 34 34"><path d="M21 6 10 17l11 11"/></svg></button><button class="sa r"><svg viewBox="0 0 34 34"><path d="M13 6l11 11-11 11"/></svg></button></div>`);
  const sheet = $('.sheet', P.e), note = $('.note', P.e), res = () => { const k = ['part', 'wood', 'fuel', 'build', 'ammo', 'shell'].map(k => k + have(k)).join() + '/' + S.deviceStock.log + '/' + S.deviceStock.drum; if (res.k !== k) { res.k = k; patch($('.rs', P.e), resBar(['part', 'wood', ...(S.hasSk('drum') ? ['fuel'] : []), ...(S.res.build >= 1 ? ['build'] : []), 'ammo', 'shell'])); if (sheet.classList.contains('on')) bpUpdate(); } }, shut = e => { if (sheet.classList.contains('on') && !e?.target?.closest?.('button')) cue('shut'); sheet.classList.remove('on'); }; pop(sheet, shut, t => t.closest('.qt.add')); pop(note, () => note.classList.remove('on'), t => t.closest('.peg'));
  const bx = $('.bps', P.e), sa = () => { const m = bx.scrollWidth - bx.clientWidth; $('.sa.l', P.e).classList.toggle('on', bx.scrollLeft > 8); $('.sa.r', P.e).classList.toggle('on', bx.scrollLeft < m - 8); }; bx.onscroll = sa; bx.onwheel = e => { e.preventDefault(); bx.scrollLeft += (e.deltaY || e.deltaX) * 1.4; }; $$('.sa', P.e).forEach((b, i) => b.onclick = () => bx.scrollBy({ left: i ? 820 : -820, behavior: 'smooth' }));
  const drop = async (html, from) => { snd.buy(); const jobs = J(), id = jobs[jobs.length - 1].id; res(); hintOff(); que(); bpUpdate(); if (J()[0].id === id) return cloth(); const q = $(`.qt[data-j="${id}"]`, P.e); if (!q) return; const t = rc($('img', q)); q.style.opacity = 0; await fly(html, from, t, 420); q.style.opacity = ''; };
  // 弹药、炮弹各一张卡排在最前面，再是坏了的枪、能造的枪。有了炮才有炮弹那张
  const amT = k => { const v = S.supplyNeed()[k], n = v > 0 ? S.res[k] / v : 0; return `txt:${GN[k]}|数量：${num(S.batch(k, at()).n)}|库存：${num(have(k))}${v > 0 ? `|可用：${n < 1 ? '不足 1 夜' : n > 99 ? '99 夜以上' : `约 ${Math.floor(n)} 夜`}` : ''}`; }, amL = k => !!lackOf({ part: S.batch(k, at()).part });
  const amC = () => ['ammo', 'shell'].filter(k => k === 'ammo' || S.res.shell >= 1 || S.inv.some(q => shellGun(q.g))).map(k => { const B = S.batch(k, at()); return `<button class="bp amc ${amL(k) ? 'lack' : ''}" data-am="${k}" data-t="${amT(k)}">${im(PIC[k], 'l')}<b>${GN[k]}</b><small>库存 <span class="n">${num(have(k))}</span></small><i>×${num(B.n)}</i><div class="c">${costs({ part: B.part }).replace(/ data-t="[^"]*"/g, '')}<em>${tim(B.work / pw())}</em></div></button>`; }).join('');
  const amUp = () => $$('.amc', bx).forEach(e => { const k = e.dataset.am; e.dataset.t = amT(k); e.classList.toggle('lack', amL(k)); $('small .n', e).textContent = num(have(k)); });
  const defenseCards = () => S.devices().map(k => {
    const d = DEVICES[k], r = S.deviceRecipe(k);
    return `<div class="bp device-card">
      <button class="make-device" data-device="${k}" data-t="txt:${d.name}|每次制作 1 ${d.unit}|最多齐放 ${S.deviceMax(k)} ${d.unit}">
        ${im(d.icon,'l')}<b>${d.name}</b><small>库存 <span class="n"></span></small>
        <div class="c">${costs(r.cost).replace(/ data-t="[^"]*"/g,'')}<em>${tim(r.work / pw())}</em></div>
      </button>
      <div class="stock-goal"><label for="reserve-${k}" data-t="txt:自动储备|低于目标时在队尾补做">储备</label>
        <button data-step="-1" aria-label="减少${d.name}储备">−</button>
        <input id="reserve-${k}" type="number" inputmode="numeric" aria-label="${d.name}储备" min="0" max="99" value="${S.deviceTarget[k]}">
        <button data-step="1" aria-label="增加${d.name}储备">+</button>
      </div></div>`;
  }).join('');
  const bindDevices = () => {
    for (const e of $$('.device-card', bx)) {
      const b = $('.make-device',e), k = b.dataset.device, input = $('input',e);
      const set = v => { input.value = S.deviceTarget[k] = clamp(Math.floor(+v || 0),0,99); };
      input.onfocus = () => input.select();
      input.onchange = () => set(input.value);
      input.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') input.blur(); };
      for (const btn of $$('[data-step]',e)) btn.onclick = () => { set(S.deviceTarget[k] + Number(btn.dataset.step)); };
      b.onclick = () => {
        const from = rc($('.l',b)), n = J().length, w = S.order('device',{g:k, site:at()});
        if (w) { shakeE(e); return toast(w === '材料不足' ? lackTx(S.deviceRecipe(k).cost) : w); }
        if (J().length > n) return drop(im(DEVICES[k].icon),from);
        res(); que(); bpUpdate(); snd.buy(); if (J()[0]?.g === k) cloth();
      };
    }
  };
  const packCards=ids=>ids.map(id=>{
    const a=S.loadFor(id), q=SUP[id], r=S.kitRecipe(id, at());
    const setting=(key,title,tip)=>`<div class="stock-goal"><label data-t="txt:${title}|${tip}">${title}</label>
      <button data-by="-1" aria-label="减少${title}">−</button>
      <input aria-label="${title}" data-setting="${key}" type="number" min="0" max="99" value="${a[key]}">
      <button data-by="1" aria-label="增加${title}">+</button></div>`;
    return `<div class="bp pack-card" data-pack="${id}">
      <button class="pack-make" data-t="txt:${q.name}|${S.kitWhy(id)||(!S.know(id)?'原型补给，手工配制':'每次装箱 1 份')}|${tim(r.work/pw())}">
        ${im(picOf(id),'l')}<b>${q.btn.replace('<br>','')}补给</b>
        <div class="c">${S.kitWhy(id)||costs(r.cost).replace(/ data-t="[^"]*"/g,'')}</div></button>
      <div class="pack-mode">库存 <b class="n"></b><button data-t="txt:自动呼叫|首领战每阶段最多呼叫一次|紧急防守也会在防线吃紧时呼叫|常规支援也会清理聚集的尸群">${MODES[a.mode]}　›</button></div>
      ${setting('target','自动补至','工坊空闲时补到目标库存')}${setting('keep','手动留用','自动呼叫不会动用这几份')}</div>`;
  }).join('');
  const bindPacks=()=>{
    for (const e of $$('.pack-card',bx)) {
      const id=e.dataset.pack, a=S.loadFor(id), b=$('.pack-make',e), mode=$('.pack-mode button',e);
      mode.onclick=()=>{ a.mode=(a.mode+1)%MODES.length;mode.textContent=MODES[a.mode]+'　›'; };
      for(const input of $$('input',e)) {
        const key=input.dataset.setting, set=v=>{input.value=a[key]=clamp(Math.floor(+v||0),0,99);};
        input.onfocus=()=>input.select();
        input.onchange=()=>set(input.value);
        input.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter')input.blur();};
        for(const step of $$('[data-by]',input.parentElement)) step.onclick=()=>set(a[key]+Number(step.dataset.by));
      }
      b.onclick=()=>{
        const n=J().length, why=S.order('kit',{g:id, site:at()});
        if(why){shakeE(e);return toast(why==='材料不足'?lackTx(S.kitRecipe(id, at()).cost):why);}
        if(J().length>n) return drop(im('i_abox'),rc($('.l',b)));
        res();que();bpUpdate();snd.buy();if(J()[0].g===id)cloth();
      };
    }
  };
  const tabs = [['全部'], ['弹药'], ['维修'], ['城防'], ...CAT];
  // 鼠标刚移到添加按钮时就能确定抽屉可能展示的图，不必等到重建卡片。
  P.prepareSheet = () => {
    const group = tabs[tab]?.[1];
    const known = ALL().filter(g => S.know(g) && (!group || group.includes(clsOf(g))));
    known.sort((a, b) => atOf(b) - atOf(a)).slice(0, 8).forEach(g => warm('b_' + g));
  };
  const labels = $('.bp-tabs', sheet);
  labels.innerHTML = tabs.map(([n], i) => `<button data-i="${i}">${n}</button>`).join('');
  let tab = 0;
  for (const b of $$('button', labels)) b.onclick = () => {
    if (tab === +b.dataset.i) return;
    tab = +b.dataset.i; bps();
  };
  const bpUpdate = () => {
    amUp();
    for (const e of $$('.pack-card',bx)) {
      const id=e.dataset.pack;
      $('.pack-mode b',e).textContent=S.loadFor(id).stock;
      $('.pack-make',e).classList.toggle('lack',!!S.kitWhy(id)||!!lackOf(S.kitRecipe(id, at()).cost));
    }
    for (const e of $$('.make-device',bx)) {
      const k=e.dataset.device;
      $('small .n', e).textContent = num(S.deviceStock[k]);
      e.classList.toggle('lack', !!lackOf(S.deviceRecipe(k).cost));
    }
    $('.bp-total .n', sheet).textContent = `${J().length} / ${QMAX}`;
    for (const e of $$('.bp[data-g]', bx)) {
      const g = e.dataset.g;
      e.classList.toggle('lack', !!lackOf(S.costOf(g, at())));
      $('small', e).textContent = `${CL[clsOf(g)].n}　已拥有 ${S.ownN(g)}`;
    }
    for (const e of $$('.bp[data-u]', bx)) {
      const it = S.itm(+e.dataset.u);
      if (it) e.classList.toggle('lack', !!lackOf({ part: S.fixCost(it, at()) }));
    }
  };
  const mend = q => (GUN[q.g] && q.hp < 40 || SUP[q.g] && q.hp < 100) && !q.fx;
  const bps = to => {
    hintOff(); const was = bps.tab, left = sheet.classList.contains('on') && !to ? bx.scrollLeft : 0;
    if (to) tab = DEVICES[to] ? 3 : tabs.findIndex(([, C]) => C?.includes(clsOf(to)));
    const packs=Object.keys(SUP).filter(id=>S.linked(id) && S.ownN(id)).sort((a,b)=>Number(S.sup[SUP[b].line]===b)-Number(S.sup[SUP[a].line]===a));
    const all = ALL().filter(g => g!=='gustav' && isHere(g) && S.know(g)), fix = S.inv.filter(mend).sort((a, b) => a.hp - b.hp || atOf(b.g) - atOf(a.g));
    const show = tabs.map(([, C], i) => i < 2 || (i === 2 ? fix.length : i === 3 ? S.devices().length : C.includes('sup') && packs.length || all.some(g => C.includes(clsOf(g)))));
    if (!show[tab]) tab = 0;
    for (const b of labels.children) {
      const i = +b.dataset.i;
      b.hidden = !show[i];
      b.classList.toggle('on', i === tab);
      b.setAttribute('aria-pressed', i === tab);
    }
    const L = all.filter(g => !tab || tabs[tab][1]?.includes(clsOf(g))).sort((a, b) => !!S.makeWhy(a, at()) - !!S.makeWhy(b, at()) || atOf(b) - atOf(a));
    // 抽屉能横滚，手机只主动解码第一屏，后续卡片沿用已读好的地址。
    L.slice(0, 8).forEach(g => warm('b_' + g));
    const FX_ = (!tab || tab === 2 ? fix : []).map(q => { const c = { part: S.fixCost(q, at()) }; return `<button class="bp fix_ ${lackOf(c) ? 'lack' : ''}" data-u="${q.u}" data-t="it:${q.u}">${im(picOf(q.g), 'l')}<b>${nameOf(q.g)}</b><small>${CL[clsOf(q.g)].n}　耐久 <span class="n">${Math.round(q.hp)}%</span></small><i>维修</i><div class="c">${costs(c).replace(/ data-t="[^"]*"/g, '')}<em>${tim(S.fixWork(q, at()) / pw())}</em></div></button>`; }).join('');        // 坏了的枪排在最前面，点一下就修
    patch(bx, (tab < 2 ? amC() : '') + (!tab || tab === 3 ? defenseCards() : '') + (tab===tabs.length-1 || tab===1 || !tab ? packCards(packs) : '') + FX_ + L.map(g => { const c = S.costOf(g, at()), w = S.makeWhy(g, at()); return `<button class="bp ${w ? 'lk_' : lackOf(c) ? 'lack' : ''}" data-g="${g}" data-t="gun:${g},0">${im('b_' + g, 'l')}<b>${nameOf(g)}</b>${badge(g)}<small>${CL[clsOf(g)].n}　已拥有 ${S.ownN(g)}</small><div class="c">${w ? `<span class="no">${w}</span>` : costs(c).replace(/ data-t="[^"]*"/g, '')}<em>${tim(workOf(g) / pw())}</em></div></button>`; }).join(''));
    bindDevices(); bindPacks();
    bx.scrollLeft = was === tab ? left : 0; bps.tab = tab;
    bpUpdate();
    requestAnimationFrame(sa);
    if (to) { const e = $(`[data-pack="${to}"],[data-g="${to}"]`, bx); if (e) bx.scrollLeft = e.offsetLeft - (e.offsetParent===bx?0:bx.offsetLeft) - 60; }
    $$('button.bp', bx).forEach(e => e.onclick = () => { if (e.dataset.am) { const k = e.dataset.am, from = rc($('.l', e)), n0 = J().length, w = S.order('ammo', { g: k, site: at() }); if (w) { shakeE(e); return toast(w === '材料不足' ? lackTx({ part: S.batch(k, at()).part }) : w); } if (J().length > n0) return drop(im(PIC[k]), from); res(); que(); bpUpdate(); if (J()[0].g === k) cloth(); snd.buy(); return toast(`${GN[k]} 已加入队列`); } if (e.dataset.u) { const it = S.itm(+e.dataset.u), from = rc($('.l', e)), w = S.order('fix', { u: it.u, site: at() }); if (w) { shakeE(e); return toast(w === '材料不足' ? lackTx({ part: S.fixCost(it, at()) }) : w); } drop(im(picOf(it.g)), from); return bps(); } const g = e.dataset.g, from = rc($('.l', e)), w = S.order('gun', { g, site: at() }); if (w) { shakeE(e); return toast(w === '材料不足' ? lackTx(S.costOf(g, at())) : w); } drop(im('b_' + g), from); }); };
  const odn = v => v > .45 ? '很可能' : v > .18 ? '有可能' : '少见';
  const crew = () => S.siteStaff('工坊', at()), staffKey = () => at() + crew().map(r => r.id + r.at + S.busyAt(r)).join();
  const cloth = () => { const j = J()[0], W = crew().map(r => r.id), cap = S.siteCap(at()), o = S.oddsAt(j || { site: at() }), L = $('.on-cloth', P.e), cw = L.offsetWidth || 908, ch = L.offsetHeight || 496, cz = Math.min(cw / 908, ch / 496); cloth.id = j ? j.id : 0; cloth.staff = staffKey(); let fix = 0, am = 0; if (j) { const b = bp(j), big = SZ[b], zz = Math.min((cw - 118) / big[0], (ch - 211) / big[1], (big[0] < 200 ? 230 / big[1] : big[0] < 400 ? 560 / big[0] : 1) * cz), z = `width:${Math.round(big[0] * zz)}px;height:${Math.round(big[1] * zz)}px`; fix = j.k === 'fix'; am = ['kit','restore','ammo','device'].includes(j.k); patch(L, `<h2>${jn(j)}<small>${am ? cnt(j) : T_(j)}</small></h2><div class="gunw ${fix ? 'fix' : ''}"><div style="--p:${pc(j)}%" ${am ? '' : `data-t="gun:${j.g},0" data-s="r"`}>${im(b, 'g0', z)}${im(b, 'g1', z)}<i class="sp1"></i></div></div><div class="pbar"><b class="n"></b><div>剩余 <b class="n lf" style="font-size:20px"></b></div><button class="b2 quit" data-t="txt:取消制造|返还剩余材料">取消制造</button></div>`); $('.quit', L).onclick = () => { hintOff(); flip(() => S.jobDrop(j.id), 1); res(); }; } else patch(L, '<div class="nil">制造队列为空</div>');
    patch($('.who', P.e), `<h4>制造人员<b class="n">${W.length} / ${cap}</b></h4><div class="wks ${cap > 4 ? 'sm' : ''}">${W.map(i => `<button class="wk" data-i="${i}" data-t="rat:${i}" data-s="l">${face(i)}<span><b>${NM(i)}</b><small>工匠 <span class="n">${lvOf(i, '工匠')}</span> 级</small></span><u class="n">+${Math.max(0, Math.round((unit(i, '工坊') - 1) * 100))}%</u></button>`).join('')}${Array.from({ length: Math.min(cap, W.length + 1) - W.length }, () => `<button class="wk emp" data-t="txt:空位|增加制造速度" data-s="l"><i>+</i></button>`).join('')}</div>${fix ? `<h4 class="mt" data-t="txt:维修|修好后存入武器库" data-s="l">耐久<b class="n dv"></b></h4><div class="odds dq"><i style="--q:#7fa06a"></i><em></em></div>` : j?.k==='restore' ? `<h4 class="mt">${POSTS[j.g].name}</h4>` : j?.k==='kit' ? `<h4 class="mt">库存<b class="n">${S.loadFor(j.g).stock}</b></h4>` : j?.k === 'device' ? `<h4 class="mt">库存<b class="n">${num(S.deviceStock[j.g])}</b></h4>` : am ? `<h4 class="mt">每批<b class="n">${num(j.q)}</b></h4>` : `<h4 class="mt" data-t="txt:预计品质|由等级最高的工匠决定|高品质：精准、耐久提高" data-s="l">预计品质</h4><div class="odds">${o.map((v, i) => v > .004 ? `<i style="flex:${v};--q:${QC[i]}" data-t="txt:${QN[i]}|${odn(v)}" data-s="b"></i>` : '').join('')}</div><div class="oddt">${o.map((v, i) => v > .05 ? `<span><i style="background:${QC[i]}"></i>${QN[i]}</span>` : '').join('')}</div>`}`);
    for (const b of $$('.wk', P.e)) bindWorker(b, '工坊', cloth, '制造人员', at());
    tick();
  };
  // 排队：点一张就挪到最前头开工。先是队里的卡片一张跟一张往右让开（右边的先走），台上那件缩回一张卡片落进空出来的位置，点中的那件再上台。全程 0.8 秒：她 12-26 说原来像瞬移，放到 1.2 秒又说有点慢
  let FX = [], last = null, busy = 0; const EA = 'cubic-bezier(.35,.05,.2,1)', flip = (f, off = 0) => { FX.forEach(q => q()); FX = []; const a = {}, card = j => $(`.qt[data-j="${j.id}"]`, P.e), v0 = $('.v0', P.e), j0 = J()[0], c0 = $('.on-cloth', P.e), w0 = $('.gunw', c0); if (!w0 || !j0) { f(); cloth(); que(); return; } const g0 = rc(w0.firstElementChild), old = w0.cloneNode(true), t0 = c0.cloneNode(true), p0 = pc(j0);
    $$('.qt', P.e).forEach(e => a[e.dataset.j || 'add'] = [rc(e), $('img', e) && rc($('img', e)), e]); f(); cloth(); que(); busy = performance.now() + 850; const j1 = J()[0], SL = 'cubic-bezier(.45,.02,.25,1)', qs = $$('.qt', P.e), nq = qs.length, swap2 = J().includes(j0) && j1 !== j0, to0 = swap2 && card(j0) ? rc($('img', card(j0))) : null;
    qs.forEach((e, i) => { const n = rc(e), p = a[e.dataset.j || 'add']; if (p) { const q = p[0], dx = q.x + q.w / 2 - n.x - n.w / 2, dy = q.y + q.h / 2 - n.y - n.h / 2; if (Math.abs(dx) + Math.abs(dy) > 1) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx * .5}px,${dy * .5 - 12}px)`, offset: .5 }, { transform: 'none' }], { duration: 530, delay: (dx < 0 ? nq - 1 - i : i) * 45, easing: SL, fill: 'backwards' }); } else if (swap2 && +e.dataset.j === j0.id) e.animate([{ opacity: 0, transform: 'translateY(-150px)' }, { opacity: 1, offset: .55 }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 220, easing: SL, fill: 'backwards' }); else e.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: EA }); });
    for (const k in a) if (k !== 'add' && (j1 && +k === j1.id || !J().some(j => j.id === +k))) { const [q, , e] = a[k], g = e.cloneNode(true), me = j1 && +k === j1.id; if (me) $('img', g).remove(); g.style.cssText += `;position:absolute;left:${q.x + q.w / 2 - 95}px;top:${q.y + q.h / 2 - 62}px;z-index:${me ? 7 : 20};pointer-events:none`; st.append(g); const end = () => g.remove(); FX.push(end); g.animate([{ opacity: 1 }, { opacity: 0, translate: me ? '0 0' : '0 34px' }], { duration: me ? 190 : 260, fill: 'forwards' }).onfinish = end; }
    if (j1 === j0) return;
    // 台上那件自己走到该去的地方，点中的那件从卡片上移过来，字跟着换
    const go1 = (w, big, small, p, up, done) => { const g = el('div', w.className + ' gfly'); g.append(w.firstElementChild); g.style.cssText = `left:${big.x}px;top:${big.y}px;width:${big.w}px;height:${big.h}px`; st.append(g); const s = Math.min(small.w / big.w, small.h / big.h) || .1, far = `translate(${small.x + small.w / 2 - big.x - big.w / 2}px,${small.y + small.h / 2 - big.y - big.h / 2}px) scale(${s})`, near = { transform: 'none', opacity: 1 }, cut = `inset(0 ${100 - p}% 0 0)`, K1 = up === 3 ? [near, { transform: 'translateY(46px) scale(.94)', opacity: 0 }] : up === 1 ? [{ transform: far, opacity: 1 }, near] : [near, { opacity: 1, offset: .7 }, { transform: far, opacity: up === 2 ? 0 : 1 }], C1 = up === 3 ? [{ clipPath: cut }, { clipPath: cut }] : up === 1 ? [{ clipPath: 'inset(0 0% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', offset: .5 }, { clipPath: cut }] : [{ clipPath: cut }, { clipPath: 'inset(0 0% 0 0)', offset: .5 }, { clipPath: 'inset(0 0% 0 0)' }], op = { duration: up === 1 ? 560 : up === 3 ? 300 : up ? 480 : 640, delay: up === 1 ? 90 : swap2 ? 150 : 0, easing: SL, fill: 'both' }; let d = 0; const end = () => { if (d++) return; g.remove(); done && done(); }; FX.push(end); $('.g1', g).animate(C1, op); $('.sp1', g).style.display = 'none'; g.animate(K1, op).onfinish = end; setTimeout(end, op.delay + op.duration + 200); };
    if (swap2 && card(j0)) { const q = $('img', card(j0)); q.style.opacity = 0; go1(old, g0, to0, p0, 0, () => q.style.opacity = ''); } else if (off) go1(old, g0, g0, p0, 3); else go1(old, g0, rc($('.sw button[data-s="1"]', P.e)), 100, 2);
    const e1 = j1 && $('.gunw', P.e); if (e1) { const n1 = rc(e1.firstElementChild), s1 = (a[j1.id] || [])[1] || { x: n1.x + n1.w / 2 - 40, y: VH - 100, w: 80, h: 40 }; e1.style.opacity = 0; go1(e1.cloneNode(true), n1, s1, pc(j1), 1, () => e1.style.opacity = ''); }
    $('.gunw', t0).remove(); t0.style.pointerEvents = 'none'; c0.parentElement.append(t0); FX.push(() => t0.remove()); t0.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 210, fill: 'forwards' }).onfinish = () => t0.remove(); [...$$('.on-cloth:first-of-type h2,.on-cloth:first-of-type .pbar', v0), ...$$('.who .mt,.who .odds,.who .oddt', P.e)].filter(e => !t0.contains(e)).forEach(e => e.animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration: swap2 ? 760 : 600 })); };
  // 不在台上、但是跟着一起在做的，卡片底下有一条进度
  const qk = () => at() + J().map(j => j.id + ':' + j.n).join() + '/' + S.runningAt(at()).map(j => j.id).join();
  const que = () => { que.k = qk(); const on = S.runningAt(at()); patch($('.q4', P.e), J().slice(1).map(j => `<div class="qt ${on.includes(j) ? 'run' : ''}" data-j="${j.id}" style="--r:${[-1.6, 1.1, -.7, 1.8, -1][j.id % 5]}deg;--p:${pc(j)}%"><button class="up" data-t="txt:${on.includes(j) ? `同时制造|${jn(j)}|剩余：${tim(S.jobT(j))}` : `优先制造|${jn(j)}|用时：${tim(j.left / pw())}`}"><i class="pp"></i>${im(ip(j))}<span><b>${jn(j)}</b><small class="n">${cnt(j)}</small></span><i class="ar"></i></button><button class="rx" data-t="txt:取消制造|返还材料">×</button></div>`).join('') + (J().length < QMAX ? `<button class="qt add" style="--r:0deg"><b>+</b>添加制造</button>` : '')); $$('.qt span b', P.e).forEach(fitTx); $$('.qt .up', P.e).forEach(b => b.onclick = () => { hintOff(); flip(() => S.jobFirst(+b.parentNode.dataset.j)); }); $$('.qt .rx', P.e).forEach(b => b.onclick = () => { hintOff(); flip(() => S.jobDrop(+b.parentNode.dataset.j)); res(); }); const a = $('.qt.add', P.e); if (a) a.onclick = () => { if (sheet.classList.contains('on')) return shut(); if (!S.bLv('shop')) return toast('需要先建造工坊'); bps(); sheet.classList.add('on'); }; };
  let planKey;
  const tick = () => {
    const next = Object.keys(S.plans).join(',')+'_'+S.done.size+'_'+S.inv.length+'_'+S.inv.filter(mend).map(q=>q.u);
    if (planKey !== next && !$('input:focus', bx)) {        // 正在填储备数就等填完
      planKey = next;
      if (sheet.classList.contains('on')) bps();
    }
    res(); shops(); const j = J()[0], k = qk(); if (busy < performance.now()) for (const q of S.runningAt(at()).slice(1)) $(`.qt[data-j="${q.id}"]`, P.e)?.style.setProperty('--p', pc(q) + '%'); if ((j ? j.id : 0) !== cloth.id && busy < performance.now()) { flipDone(); return; } if (k !== que.k && busy < performance.now()) { que(); if (sheet.classList.contains('on')) bpUpdate(); } if (!j) return; const w = $('.on-cloth .gunw>div', P.e); if (!w) return; const p = pc(j); w.style.setProperty('--p', p + '%'); $('.on-cloth .pbar .n', P.e).textContent = Math.floor(p) + '%'; { const e = $('.on-cloth .lf', P.e), no = !(pw() > 0); e.textContent = no ? '缺少制造人员' : tim(lf(j)); e.previousSibling.textContent = no ? '' : '剩余 '; } const dv = $('.dv', P.e); if (dv) { const it = S.itm(j.u), h = it ? it.hp : 0, v = Math.round(h + (100 - h) * p / 100); dv.textContent = v; $('.dq i', P.e).style.flex = v; $('.dq em', P.e).style.flex = 100 - v; } };
  // 好几座工坊：一座一块小铁牌，写着在造什么、造到哪了；点了整张工作台左右滑过去
  // 分工：一座一行，三样自动活各一个钮，亮着的归它。三样全灭的那座专心制造
  const DT = { fix: ['维修', 'i_retrofit', '耐久低于 50 的武器'], ammo: ['弹药', 'i_ammo', '弹药、炮弹不足时补充'], stock: ['储备', 'i_abox', '巨木、燃烧桶、支援补给低于目标时补充'] }, dtp = $('.dtp', P.e); pop(dtp, () => dtp.classList.remove('on'), t => t.closest('.dty'));
  const role = q => !S.divided ? '' : DUTIES.some(d => S.takes(q, d)) ? '后勤' : '制造', duty = () => {
    const L = S.kin('shop'); dtp.innerHTML = `<div class="dg"><header>自动任务</header>${DUTIES.map(d => `<b data-t="txt:自动${DT[d][0]}|${DT[d][2]}">${DT[d][0]}</b>`).join('')}${L.map(q => `<div class="nm">${im(BLD[q].im[S.bLv(q) - 1])}<span><b>${siteName(q)}</b><small></small></span></div>${DUTIES.map(d => `<button class="pt" data-q="${q}" data-d="${d}" aria-label="${siteName(q)}自动${DT[d][0]}">${im(DT[d][1])}</button>`).join('')}`).join('')}</div>`;
    const paint = () => { $$('.nm', dtp).forEach((e, i) => { const n = S.siteStaff('工坊', L[i]).length, s = $('small', e), r = role(L[i]); patch(s, n ? `${r ? r + '　' : ''}<span class="n">${n} / ${S.siteCap(L[i])}</span>` : '<i>缺少人员</i>'); }); $$('.pt', dtp).forEach(b => { const on = S.takes(b.dataset.q, b.dataset.d); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.dataset.t = `txt:${siteName(b.dataset.q)}|自动${DT[b.dataset.d][0]}：${on ? '开启' : '关闭'}|指定的工坊缺少人员时，由其他工坊承接`; }); };
    paint(); $$('.pt', dtp).forEach(b => b.onclick = () => { hintOff(); const { q, d } = b.dataset; S.dutySet(q, d, !S.takes(q, d)); paint(); shops(); b.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 240); if (qk() !== que.k) que(); });
  };
  const nav = $('.shops', P.e), shops = () => {
    const L = S.kin('shop'), k = L.length > 1 ? L.map(q => q + S.bLv(q)).join() : ''; nav.hidden = !k || $('.v1', P.e).style.display !== 'none';
    if (nav.k !== k) { nav.k = k; patch(nav, k && L.map(q => `<button data-k="${q}">${im(BLD[q].im[S.bLv(q) - 1])}<span><b>${siteName(q)}<em></em></b><i></i><small></small></span></button>`).join('') + `<button class="dty" data-t="txt:工坊分工|选择各工坊承接的自动任务">${im('i_retrofit')}<b>分工</b></button>`); $$('[data-k]', nav).forEach(b => b.onclick = () => turn(b.dataset.k)); if (k) $('.dty', nav).onclick = () => { hintOff(); if (dtp.classList.contains('on')) return dtp.classList.remove('on'); duty(); dtp.classList.add('on'); }; else dtp.classList.remove('on'); }
    if (!nav.hidden) for (const b of $$('[data-k]', nav)) {
      const q = b.dataset.k, Q = S.jobsAt(q), j = Q[0], w = S.pwAt(q) > 0, W = S.siteStaff('工坊', q).length, tx = !W ? '缺少人员' : !j ? '空闲' : '';
      b.classList.toggle('on', q === at()); b.setAttribute('aria-pressed', q === at()); b.style.setProperty('--p', (j ? pc(j) : 0) + '%'); $('i', b).hidden = !!tx; const s = $('small', b), g = $('em', b), gx = role(q); if (s.textContent !== tx) s.textContent = tx; if (g.textContent !== gx) g.textContent = gx;
      b.dataset.t = `txt:${siteName(q)}|${BLD[q].L[S.bLv(q) - 1]}：${S.bLv(q)} 级|制造人员：${W} / ${S.siteCap(q)}|自动任务：${DUTIES.filter(d => S.takes(q, d)).map(d => DT[d][0]).join('、') || '无'}|${j ? `${jn(j)}：${Math.floor(pc(j))}%${w ? `，剩余 ${tim(S.jobT(j))}` : ''}|队列：${Q.length} / ${QMAX}` : '制造队列为空'}`;
    }
  };
  const turn = k => {
    const L = S.kin('shop'), d = Math.sign(L.indexOf(k) - L.indexOf(at())); if (!d) return; hintOff(); shut(); FX.forEach(q => q()); FX = []; const v = $('.v0', P.e), old = v.cloneNode(true); $$('.v0.gone', P.e).forEach(e => e.remove());
    AT = k; cloth(); que(); shops(); old.classList.add('gone'); v.after(old);
    const o = { duration: 520, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'both' }, w = d * 100, end = () => old.remove(); busy = performance.now() + 540; FX.push(end);
    old.animate([{ transform: 'none' }, { transform: `translateX(${-w}%)` }], o).onfinish = end; setTimeout(end, 800); v.animate([{ transform: `translateX(${w}%)` }, { transform: 'none' }], { ...o, fill: 'backwards' });
  };
  $('.v0', P.e).onwheel = e => { if (Date.now() - wt < 420 || e.target.closest('.wks')) return; const L = S.kin('shop'), q = L[L.indexOf(at()) + Math.sign(e.deltaY || e.deltaX)]; if (!q) return; wt = Date.now(); turn(q); };
  // 造好一件，下一件上台：模拟里已经换过去了，画面补一段动画
  // 还是同一样东西（弹药一批接一批）就不演；换了东西，旧的叠在上面化掉，不能先空一下
  const flipDone = () => {
    const L = $('.on-cloth', P.e), look = () => $('.gunw img', L)?.getAttribute('src') + ($('h2', L)?.firstChild?.data || ''), a = look(), old = L.cloneNode(true);
    cloth(); que(); if (sheet.classList.contains('on')) bpUpdate(); if (a === look()) return;
    const end = () => old.remove(); FX.push(end); old.style.pointerEvents = 'none'; L.parentElement.append(old); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }).onfinish = end; setTimeout(end, 500);
    $$('.gunw,h2,.pbar', L).forEach(e => e.animate([{ opacity: 0 }, { opacity: 1 }], 320));
  };
  // 武器库：一类一屏，多了分几屏；点下面的类、滚滚轮都是左右滑过去
  // 一屏挂几行几列看窗口多大，墙上的横木跟着行数一道道钉
  // 矮屏上整面墙缩小一点（rs），少挂几件，好歹有两排
  let cols = 4, rows = 3, PER = 12, rs = 1, RW = VW, RH = VH; const rack = () => { const previous = box && PGS()[pgN];
    rs = LO ? Math.min(1, VH / 690) : 1; RW = VW / rs; RH = VH / rs; $('.v1', P.e).style.setProperty('--rs', rs);
    cols = Math.max(LO ? 3 : 4, Math.floor((RW - 122) / 366)); rows = Math.max(LO ? 2 : 3, Math.floor((RH - 264) / 212)); PER = cols * rows;
    if (previous) {
      const g = note.classList.contains('on') ? note.g : previous.G[0];
      const i = PGS().findIndex(q => q.c === previous.c && (!g || q.G.includes(g)));
      if (i >= 0) pgN = i;
    }
    const h = (RH - 264) / rows, q = $('.rkb', P.e), s = [cols, rows, h].join(); if (q.s === s) return; q.s = s; q.style.setProperty('--h', h + 'px'); q.innerHTML = '<i></i>' + '<i class="m"></i>'.repeat(rows - 1) + '<i class="b"></i>'; };
  const spotOf = (i, n, big) => { const p = (RH - 264) / rows, at = y => 240 + (y - 240) * p * rows / 636; if (!big) { const w = (RW - 122) / cols; return [112 + (i % cols) * w + (w - 366) / 2, 128 + (i / cols | 0) * p]; } const w = (RW - 148) / 3; return [122 + (i % 3) * w + (w - 484) / 2, at(n <= 3 ? 425 : i < 3 ? 285 : 587) - 135]; };
  let tm, pgN = 0, box = null, wt = 0; const PGS = () => CAT.flatMap(([n, C], c) => { const L = ALL().filter(g => C.includes(clsOf(g))), own = L.filter(g => S.inv.some(q => q.g === g)).sort((a, b) => atOf(b) - atOf(a)), know = L.filter(g => !own.includes(g) && S.know(g)).sort((a, b) => atOf(b) - atOf(a)), next = L.filter(g => !own.includes(g) && !S.know(g)).sort((a, b) => atOf(a) - atOf(b)).slice(0, Math.max(1, 3 - know.length)), G = [...own, ...know, ...next]; if (!c) G.unshift('c96'); const o = []; for (let i = 0; i < Math.max(1, G.length); i += PER) o.push({ c, n, G: G.slice(i, i + PER), i: i / PER }); return o; });
  const pegs = (dir = 0, soft = 0) => { const L = PGS(); pgN = clamp(pgN, 0, L.length - 1); const { c, G } = L[pgN], n = G.length, big = n <= (LO ? 3 : 6), si = SW ? SW.i : null, sr = si !== null && R(si), W = $('.pgs', P.e), old = box, more = L.filter(q => q.c === c).length; if (!soft) note.classList.remove('on');
    const tabs = CAT.map((q, i) => `<button data-i="${i}" class="${i === c ? 'on' : ''}">${q[0]}</button>`).join('') + `<!--${L[pgN].i}/${more}-->`;
    const html = G.map((g, i) => { const c96 = g === 'c96', Q = S.inv.filter(q => q.g === g), ok = c96 || Q.length > 0, live = Q.filter(q => q.hp > 0), top = Math.max(0, ...Q.map(q => q.q)), [lx, ly] = spotOf(i, n, big), mine = sr && S.gid(sr) === g, [k, need] = NEED(g), sup = clsOf(g) === 'sup', low = sr && ok && (sr.me && !canTw(g) || S.lvOf(sr, k) < need), sp = S.freeIt(g).length; return `<button class="peg ${ok ? live.length || c96 ? '' : 'brk' : 'no'} ${mine ? 'cur' : ''} ${live.length && !sup && !sr ? 'drg' : ''}" data-g="${g}" data-t="gun:${g}" data-s="r" style="left:${lx.toFixed(1)}px;top:${ly.toFixed(1)}px">${im(ok ? picOf(g) : 'b_' + g)}<span class="t">${ok ? `<i class="qd" style="background:${QC[c96 ? 1 : top]}"></i>` : im('c_lock', 'lk')}<b>${nameOf(g)}</b>${badge(g)}${ok ? mine ? '<i>已装备</i>' : low ? `<em>${sr.me && !canTw(g) ? TWNO : `需要 ${need} 级`}</em>` : c96 ? '<small>初始武器</small>' : !live.length ? '<em>损坏</em>' : sup ? `<small>已拥有 <span class="n">${live.length}</span></small>` : `<small>备用 <span class="n">${sp} / ${live.length}</span></small>` : `<em>${S.know(g) ? '可制造' : S.cur === g ? '研究中' : lockTx(g)}</em>`}</span></button>`; }).join('') || '<p class="nil">还没有这类武器</p>';
    // 别处有动静跟着刷新：内容没变就不动，变了也不关开着的详情（12-30，原来造好一件就把它关了）
    const same = soft && old && old.html === tabs + html; if (!same) { patch($('.v1 .lines', P.e), tabs); $$('.v1 .lines button', P.e).forEach(b => b.onclick = () => slide(PGS().findIndex(q => q.c === +b.dataset.i))); const at = L[pgN].i; patch($('.v1 .pgd', P.e), more > 1 ? `<button data-d="-1" class="${at ? '' : 'off'}">‹</button><span class="n">${at + 1} / ${more}</span><button data-d="1" class="${at < more - 1 ? '' : 'off'}">›</button>` : ''); $$('.v1 .pgd button', P.e).forEach(b => b.onclick = () => { const to = pgN + +b.dataset.d; if (PGS()[to]?.c === c) slide(to); }); const cls = 'pegs' + (big ? ' big' : ''), stay = soft && old && old.className === cls && old.at === c + '/' + at; if (!stay) { box = el('div', cls); W.append(box); } box.html = tabs + html; box.at = c + '/' + at; patch(box, html); bindPegs(box); if (stay) dir = 0; }
    if (soft && note.classList.contains('on')) { const b = $(`.peg[data-g="${note.g}"]`, box), Q = S.inv.filter(q => q.g === note.g); if (b && Q.length) card(b, note.g, Q, 1); else note.classList.remove('on'); }
    if (same) return;
    if (old && dir) { $$('.pegs', W).forEach(e => { if (e !== old && e !== box) e.remove(); }); const o = { duration: 520, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'both' }, s = Math.sign(dir); old.style.pointerEvents = 'none'; old.animate([{ transform: 'none' }, { transform: `translateX(calc(${-s} * (100% + 40px)))` }], o).onfinish = () => old.remove(); setTimeout(() => old.remove(), 700); box.animate([{ transform: `translateX(calc(${s} * (100% + 40px)))` }, { transform: 'none' }], { ...o, fill: 'backwards' }); } else if (old && old !== box) old.remove(); }, slide = q => { if (q === pgN || q < 0) return; const d = q - pgN; pgN = q; hintOff(); pegs(d); };
  $('.v1', P.e).onwheel = e => { if (Date.now() - wt < 420 || e.target.closest('.note')) return; wt = Date.now(); slide(clamp(pgN + Math.sign(e.deltaY || e.deltaX), 0, PGS().length - 1)); };
  const bindPegs = W => $$('.peg', W).forEach(b => { const g = b.dataset.g; if (b.classList.contains('drg')) b.onpointerdown = e => { if (SW || e.button) return; const x = e.clientX, y = e.clientY, mv = q => { if (Math.hypot(q.clientX - x, q.clientY - y) < 9) return; end(); note.classList.remove('on'); dragGun(g, $('img', b), q); }, end = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
    b.onclick = () => { if (DG) return; hintOff(); const Q = S.inv.filter(q => q.g === g); if (g !== 'c96' && !Q.length) { note.classList.remove('on'); if (S.know(g)) { sw(0); bps(g); return sheet.classList.add('on'); } return toast(['hmg', 'aa', 'mort', 'sup'].includes(clsOf(g)) || GUN[g].bp ? '需要图纸，可从探索获得' : '需要先研究'); }
      if (SW) { if (clsOf(g) === 'sup') return toast('支援武器不能装备'); const { i, from } = SW, r = R(i); if (S.gid(r) === g) return; if (g === 'c96') { const w = r.out ? '小队在外' : '', sd = heavy(S.gid(r)) ? 1 : 0; if (w) { shakeE(b); return toast(w); } S.unequip(r, sd); toast(`${r.n} ${sd ? '随身武器：' : '已装备 '}${nameOf(g)}`); refresh(); endSwap(); return from(); } const w = whyNot(i, g); if (w) { shakeE(b); return toast(w); } if (S.freeIt(g).length || !users(g).length) { if (!equip(i, g)) return; endSwap(); return from(); } }
      if (g === 'c96') return; card(b, g, Q); }; });
  // 点开一件：每把各自的品质、耐久、谁拿着
  const placeCard = b => {
    const x = b.offsetLeft * rs, y = b.offsetTop * rs, w = b.offsetWidth * rs;
    const h = note.offsetHeight; note.style.left = clamp(x > VW / 2 ? x - 400 : x + w - 10, 100, VW - 430) + 'px'; note.style.top = clamp(y - 10, LO ? 20 : 90, VH - (LO ? 16 : 100) - h) + 'px';
  };
  const card = (b, g, Q, soft) => { const sup = clsOf(g) === 'sup', H = `<h3>${nameOf(g)}<small>${CL[clsOf(g)].n}</small></h3><div class="its">${Q.slice().sort((a, b) => b.q - a.q || b.hp - a.hp).map(q => { const h = S.holder(q.u), lo = q.hp < 50, c = S.fixCost(q); return `<div class="it_ ${q.hp <= 0 ? 'brk' : ''}" data-u="${q.u}"><span class="ql" style="color:${['#6d675a', '#6d675a', '#4d6b34', '#2f6385', '#9a5f10'][q.q]}" data-t="it:${q.u}" data-s="r">${QN[q.q]}</span><div class="dur" data-t="txt:耐久|${Math.ceil(q.hp)} / 100|低于 50：故障率提高"><i class="${lo ? 'lo' : ''}" style="--p:${q.hp}%"></i></div>${h ? `<button class="hd_" data-x="${h.id}" data-t="rat:${h.id}">${face(h.id)}</button>` : ''}${q.fx ? '<small>维修中</small>' : SW ? h && h.id !== SW.i ? '<button class="b2" data-c="1">交换</button>' : '' : `${!h && !sup && q.hp > 0 ? '<button class="b2" data-w="1">装备</button>' : ''}${q.hp < 96 ? `<button class="b2" data-f="1" data-t="txt:维修|零件：${c}|用时：${tim(S.fixWork(q) / S.pwAt(S.shopFor('fix')))}">维修</button>` : ''}${!h && g!=='gustav' ? `<button class="b2 dl" data-d="1" data-t="txt:拆解|零件：+${S.scrapN(g)}">拆解</button>` : ''}`}</div>`; }).join('')}</div>${sup ? `<footer><button class="b2" data-s="1" ${!S.linked(g) || !S.supportUnits(g).length || S.sup[SUP[g].line]===g ? 'disabled' : ''}>${!S.linked(g)?'尚未就绪':S.sup[SUP[g].line]===g?'使用中':'使用'}</button></footer>` : ''}`; if (soft && note.h === H) return placeCard(b); note.h = H; note.g = g; patch(note, H); note.classList.add('on'); placeCard(b);
    $$('button', note).forEach(q => q.onclick = () => { hintOff(); const u = +(q.closest('.it_') || { dataset: {} }).dataset.u; if (q.dataset.s) { if (!S.useSup(g)) return toast('支援装备不可用'); toast(`支援已更换：${nameOf(g)}`); return card($(`.peg[data-g="${g}"]`, box) || b, g, Q); } if (q.dataset.x && !SW) { go('rats'); return PG.rats.show(+q.dataset.x); } if (q.dataset.x || q.dataset.c) { const { i, from } = SW; if (!equip(i, g, -9, u)) return; endSwap(); return from(); } if (q.dataset.f) { const w = S.order('fix', { u }); if (w) { shakeE(q); return toast(w === '材料不足' ? lackTx({ part: S.fixCost(S.itm(u)) }) : w); } toast(`${nameOf(g)} 已加入${S.kin('shop').length > 1 ? siteName(S.jobs.find(j => j.u === u)?.site || 'shop') + '的' : ''}维修队列`); res(); return card(b, g, S.inv.filter(q => q.g === g)); } if (q.dataset.d) { if (!q.sure) { q.sure = 1; q.textContent = '确定'; return; } const n = S.scrapIt(u); toast(n ? `零件 +${n}` : '无法拆解'); note.classList.remove('on'); res(); return pegs(); } note.classList.remove('on'); pickRat(nameOf(g), jobOf(g), i => { equip(i, g, -9, u); pegs(); }, canTw(g) ? users(g) : [...users(g), ME], i => lvOf(i, jobOf(g)) >= NEED(g)[1] ? '' : `<span class="w">需要 ${NEED(g)[1]} 级</span>`, 1); }); };
  const sw = v => { $('.v0', P.e).style.display = v ? 'none' : ''; $('.v1', P.e).style.display = v ? '' : 'none'; $$('.sw button', P.e).forEach((b, i) => b.classList.toggle('on', i === v)); note.classList.remove('on'); dtp.classList.remove('on'); shut(); shops(); if (v) pegs(); else if (cur === 'shop') { cloth(); que(); } }; $$('.sw button', P.e).forEach((b, i) => b.onclick = () => { if (!i && SW) endSwap(); sw(i); }); $('.sheet .lnk', P.e).onclick = shut;
  P.fit = rack; rack(); P.sized = () => {
    FX.forEach(q => q()); FX = []; busy = 0;
    sa();
    if ($('.v1', P.e).style.display !== 'none') pegs(0, 1);
    else { cloth(); que(); }
  };
  P.in = () => { res(); cloth(); que(); shops(); clearInterval(tm); tm = setInterval(tick, 250); if ($('.v1', P.e).style.display !== 'none') pegs(); }; P.out = () => { clearInterval(tm); FX.forEach(q => q()); FX = []; shut(); dtp.classList.remove('on'); note.classList.remove('on'); if (SW) endSwap(); };
  P.sw = sw; P.jn = jn; P.open = (filter = 0) => { sw(0); tab = filter; bps(); sheet.classList.add('on'); }; P.pick = k => { if (S.bLv(k)) AT = k; }; P.at = at;
  // 从别的页点“制造”过来：分了工就去管制造的那座；没分的，眼前这座造得了就在这座，造不了换一座造得了的
  P.bps = g => { const k = g && S.divided ? S.shopFor(DEVICES[g] ? 'device' : 'gun', g) : g && !DEVICES[g] && (S.makeWhy(g, at()) || !(pw() > 0)) ? S.shopFor('gun', g) : at(); if (k !== at()) { AT = k; cloth(); que(); } sw(0); bps(g); sheet.classList.add('on'); };
  P.swap = i => { const b = $('.swb', P.e); b.classList.toggle('on', i !== null); $('.sw', P.e).style.visibility = i === null ? '' : 'hidden'; if (i === null) return cur === 'shop' && pegs(); const r = R(i), g = S.gid(r), c = clsOf(g); pgN = Math.max(0, PGS().findIndex(q => q.G.includes(g))); sw(1); b.innerHTML = `${face(i)}<div><b>${r.n}</b><small>${r.job ? `${r.job} ${r.lv} 级` : '新手'}${r.job2 ? `　${r.job2} ${r.lv2} 级` : ''}</small></div>${im(picOf(g), 'gn')}<button class="b2">取消</button>`; $('button', b).onclick = back; };
  sw(0); hooks.push(() => {
    if (cur !== 'shop') return;
    if ($('.v1', P.e).style.display !== 'none') pegs(0, 1);
    else if (cloth.staff !== staffKey()) cloth();
  });
};
