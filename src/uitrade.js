// 铁桥贸易站的买卖页：顶上是驳船和三个摊，底下左边卖、中间买、右边大单和特别货。
// 盖在探索地图上，从地点卡片或编队盘打开。货单写在 pack.bk 里，出发时跟小队一起走（trade.js 的 tradeLoad）
import { patch, S, $, $$, el, im, row, rc, PIC, GN, TIPS, num, toast, shakeE, hintOff, clamp, fly, picOf } from './uikit.js';
import { SELL, BUY, WHO, LARDER, itKey } from './trade.js';
import { ingN } from './site.js'; import { nameOf } from './goods.js';
import { cue, own } from './uisound.js';

const icon = k => k === 'core' ? 'i_core' : LARDER.has(k) ? 'f_' + k : PIC[k];
const label = k => k === 'core' ? '钢芯弹' : k === 'food' ? '干粮' : LARDER.has(k) ? ingN(k) : GN[k];
const unit = k => k === 'core' ? '夜' : '';
const USE = { food: '口粮', potato: '做菜', wheat: '做菜', wood: '建造', steel: '城墙和炮塔', med: '治疗', fuel: '出车', meat: '做菜', spice: '做菜', fish: '做熏鱼炖土豆', cheese: '做奶酪焗玉米', core: '步枪和机枪多穿一只', shell: '炮弹' };
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
export const tradeName = label, tradeIcon = icon;

TIPS.stall = w => {
  const lv = S.relLv(w), next = [200, 700, 1800, 4000][lv], names = L => L.map(label).join('、');
  const sells = Object.keys(BUY).filter(k => BUY[k].w === w), wants = Object.keys(SELL).filter(k => SELL[k][3] === w);
  return `<h5>${WHO[w].full}</h5>${row('交情', lv + ' 级')}${lv ? row('收购价', `+${lv * 4}%`) + row('售价', `−${lv * 4}%`) : ''}`
    + (next ? row('下一级', `${num(S.mk.rel[w])} / ${num(next)}`) : '')
    + `${wants.length ? `<p>收购：${wants.length > 9 ? '食材、干粮、罐头肉、调料' : names(wants)}</p>` : ''}${sells.length ? `<p>出售：${names(sells)}</p>` : ''}`;
};
TIPS.ware = k => {
  const B = BUY[k];
  return `<h5>${label(k)}</h5>${row('库存', num(S.tHave(k)) + (k === 'core' ? ' 夜' : ` / ${num(S.tCap(k))}`))}${row('重量', `${+(B.n * B.kg).toFixed(1)} 公斤`)}<p>${USE[k]}</p>`
    + (k === 'core' ? '<p>每夜自动使用</p>' : '');
};

/** api：pack() 现在的编队（没有就是 null）、free() 还能装几公斤货、why() 为什么不能出发、go() 出发、team() 回编队、changed() 货单变了 */
export const tradeBoard = (P, api) => {
  const box = el('div', 'mkt', `<div class="mkb"><div class="stalls">${im('market', '', '')}${Object.keys(WHO).map(w => `<button data-w="${w}" data-t="stall:${w}" data-s="b"><b>${WHO[w].n}</b><i></i></button>`).join('')}
    <h2>铁桥贸易站</h2><button class="mkx" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M5 5 19 19M19 5 5 19"/></svg></button></div>
    <div class="mkh"><div class="opt"><button data-m="0">货单</button><button data-m="1">长期买卖</button></div><p></p><span class="own" data-t="res:part">持有 ${im('i_part')}<b class="n"></b></span><span class="cash" data-t="txt:摊主零件|每夜补充|买入后增加，卖出后减少">摊主 ${im('i_part')}<b class="n"></b></span></div>
    <div class="mkc"><section class="sell"><h4>卖出<small></small></h4><div class="ls"></div></section><section class="buy"><h4>买入<small></small></h4><div class="ls"></div></section><section class="side"></section></div>
    <footer></footer></div>`);
  $('.stalls>img', box).removeAttribute('style'); P.e.append(box);
  const foot = $('footer', box), side = $('.side', box); let mode = 0, load = 0, clock, big = -1;
  const pack = () => api.pack(), bk = () => pack()?.bk;
  const close = () => { box.classList.remove('on'); clearInterval(clock); hintOff(); };
  box.addEventListener('pointerdown', e => { if (e.target === box) close(); });
  $('.mkx', box).onclick = close;

  // ---- 按住加减号接着加减 ----
  const holdable = (b, f) => {
    let t = 0, wait; const stop = () => { clearTimeout(t); t = 0; };
    b.onpointerdown = e => { if (e.button) return; e.preventDefault(); stop(); wait = 340; const step = () => { if (b.disabled || !b.isConnected || !box.classList.contains('on') || f() === false) return stop(); t = setTimeout(step, wait); wait = Math.max(45, wait * .72); }; step(); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
  };
  const stepper = (minus, plus) => {
    const s = el('div', 'st_', '<button aria-label="减少">−</button><b class="n"></b><button aria-label="增加">+</button>'), [a, b] = $$('button', s);
    holdable(a, minus); holdable(b, plus); return s;
  };
  // ---- 这一趟 ----
  const add = (part, k, d) => {
    const c = bk(); if (!c) return false; const now = c[part][k] || 0, n = now + d, why = d > 0 ? cantAdd(part, k) : ''; if (n < 0) return false;
    if (why) { shakeE($(`[data-${part}="${k}"]`, box)); toast(why); return false; }
    if (n) c[part][k] = n; else delete c[part][k]; cue('click'); draw(); api.changed(); return true;
  };
  const cantAdd = (part, k) => {
    const c = bk(), s = S.bkSum(c), i = c[part][k] || 0;
    if (part === 'sell') { const [n, w] = SELL[k]; return S.tFree(k, c.use) < (i + 1) * n ? '库存不足' : s.out + n * w > load + .01 ? '超重' : s.left - S.lotPx(k, i) < 0 ? '摊主零件不足' : ''; }
    const B = BUY[k]; return (S.mk.st[k] || 0) <= i ? '没有现货' : s.back + B.n * B.kg > load + .01 ? '超重' : S.tRoom(k) < (i + 1) * B.n ? '仓库已满' : S.res.part - (c.use?.part || 0) + s.net < S.buyPx(k) ? '零件不足' : '';
  };
  // ---- 长期 ----
  const rule = (part, k, d) => {
    const R = S.mk.rule[part], lot = part === 'sell' ? SELL[k][0] : BUY[k].n, now = part === 'sell' ? S.keepOf(k) : S.goalOf(k), top = part === 'sell' ? S.tCap(k) : k === 'core' ? 30 : S.tCap(k);
    if (now < 0) return false; const n = clamp(now + d * lot, part === 'sell' ? 0 : lot, Math.ceil(top / lot) * lot); if (n === now) return false; R[k] = n; cue('click'); draw(); return true;
  };
  const flip = (part, k) => { const R = S.mk.rule[part], on = (part === 'sell' ? S.keepOf(k) : S.goalOf(k)) >= 0; if (on) R[k] = -1; else { delete R[k]; if ((part === 'sell' ? S.keepOf(k) : S.goalOf(k)) < 0) R[k] = BUY[k].n * (k === 'core' ? 2 : 1); } cue('click'); draw(); };

  // ---- 一行一样货。打开时排一次，之后只改数 ----
  const rows = {};
  const build = () => {
    const c = bk() || { sell: {}, buy: {} }, M = S.mk, rank = k => (c.sell[k] ? 2 : 0) + (M.hot === k ? 1 : 0) + S.tHave(k) / S.tCap(k);
    const L = { sell: Object.keys(SELL).filter(k => mode || S.tHave(k) >= SELL[k][0] || c.sell[k]).sort((a, b) => mode ? 0 : rank(b) - rank(a)), buy: Object.keys(BUY).filter(k => mode || M.st[k] > 0 || c.buy[k]) };
    for (const part of ['sell', 'buy']) {
      const ls = $(`.${part} .ls`, box); ls.replaceChildren(); rows[part] = L[part].map(k => {
        const w = part === 'sell' ? SELL[k][3] : BUY[k].w, e = el('div', 'ware', `<span class="pc" data-t="${part === 'buy' ? 'ware:' + k : `txt:${label(k)}|收购：${WHO[w].full}|每份：${SELL[k][0]}，${+(SELL[k][0] * SELL[k][1]).toFixed(1)} 公斤`}">${im(icon(k))}</span><div><b>${label(k)}<u></u></b><small></small></div>`);
        e.dataset[part] = k; e.dataset.w = w;
        if (mode) { const sw = el('button', 'swt', `<span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span>`); sw.setAttribute('aria-label', label(k)); sw.onclick = () => flip(part, k); e.append(sw); }
        e.append(mode ? stepper(() => rule(part, k, -1), () => rule(part, k, 1)) : stepper(() => add(part, k, -1), () => add(part, k, 1))); ls.append(e); return e;
      });
      if (!L[part].length) ls.append(el('p', 'none', part === 'sell' ? '没有可以卖的物资' : '没有现货'));
    }
    drawSide();
  };
  const tx = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  const draw = () => {
    const M = S.mk, c = bk() ? S.bkTrim(bk()) : { sell: {}, buy: {} }, s = S.bkSum(c); load = pack() ? Math.max(0, api.free()) : 0;
    $$('.opt button', box).forEach(b => b.classList.toggle('on', +b.dataset.m === mode)); box.classList.toggle('long', !!mode);
    tx($('.own b', box), num(S.tHave('part'))); tx($('.cash b', box), num(Math.floor(M.cash)));
    tx($('.mkh p', box), mode ? `来回 ${S.tradeN} 夜` : '');
    tx($('.sell h4 small', box), mode ? '超出保留数量的部分' : ''); tx($('.buy h4 small', box), mode ? '补到设定数量' : `${Math.max(1, M.nx - S.cyc)} 夜后换货`);
    for (const e of rows.sell || []) {
      const k = e.dataset.sell, i = c.sell[k] || 0, [n] = SELL[k], u = $('u', e), px = S.lotPx(k, i), dn = (M.dn[k] ?? 1) * .93 ** i, [m, p] = $$('.st_ button', e);
      const tag = M.hot === k ? '急缺' : M.cold === k ? '滞销' : dn < .87 ? '跌价' : ''; tx(u, tag); u.className = tag === '急缺' ? 'up' : 'dn';
      if (mode) { const v = S.keepOf(k); e.classList.toggle('off', v < 0); tx($('small', e), `库存 ${num(S.tHave(k))} / ${num(S.tCap(k))}`); tx($('.st_ b', e), v < 0 ? '—' : num(v)); m.disabled = v <= 0; p.disabled = v < 0; }
      else { patch($('small', e), `${im('i_part')}<b class="n">${px < 9.95 ? +px.toFixed(1) : Math.round(px)}</b>${num(n)} 份　库存 ${num(Math.max(0, S.tFree(k, c.use) - i * n))}`); tx($('.st_ b', e), num(i * n)); m.disabled = !i; p.disabled = !bk() || !!cantAdd('sell', k); e.classList.toggle('in', i > 0); }
    }
    for (const e of rows.buy || []) {
      const k = e.dataset.buy, i = c.buy[k] || 0, B = BUY[k], [m, p] = $$('.st_ button', e);
      if (mode) { const v = S.goalOf(k); e.classList.toggle('off', v < 0); tx($('small', e), `库存 ${num(S.tHave(k))}${unit(k) && ' ' + unit(k)}`); tx($('.st_ b', e), v < 0 ? '—' : num(v)); m.disabled = v <= B.n; p.disabled = v < 0; }
      else { patch($('small', e), `${im('i_part')}<b class="n">${S.buyPx(k)}</b>${k === 'core' ? '一箱 3 夜' : `${B.n} 份`}　现货 ${((M.st[k] || 0) - i) * (k === 'core' ? 1 : B.n)}`); tx($('.st_ b', e), k === 'core' ? `${i} 箱` : num(i * B.n)); m.disabled = !i; p.disabled = !bk() || !!cantAdd('buy', k); e.classList.toggle('in', i > 0); }
    }
    $$('.stalls button[data-w]', box).forEach(b => { const v = S.relLv(b.dataset.w); if ($('i', b).childElementCount !== 4 || b.dataset.v !== String(v)) { b.dataset.v = v; $('i', b).innerHTML = [1, 2, 3, 4].map(i => `<u class="${i <= v ? 'f' : ''}"></u>`).join(''); } });
    const it = $('.offer', side); if (it) it.classList.toggle('in', !!c.it);
    drawFoot(s);
  };
  // ---- 底下那条：装了多少、进出多少零件 ----
  const drawFoot = s => {
    const key = `${mode}${!!pack()}`; if (foot.dataset.k !== key) {
      foot.dataset.k = key;
      foot.innerHTML = mode ? `<div class="auto"></div><div class="bt"><button class="b2" data-a="reset">恢复默认</button></div>` :
        `<div class="wt"><label>载重<b class="n"></b></label><i class="tape"></i></div><div><label>卖出</label><strong>${im('i_part')}<b class="n g"></b></strong></div><div><label>买入</label><strong>${im('i_part')}<b class="n s"></b></strong></div><div><label>合计</label><strong>${im('i_part')}<b class="n t"></b></strong></div><div class="bt"><button class="b2" data-a="auto">自动配货</button><button class="b2" data-a="clear">清空</button><button class="b2" data-a="team">编队</button><button class="btn" data-a="go">出发</button></div>`;
      $$('[data-a]', foot).forEach(b => b.onclick = () => act[b.dataset.a](b));
    }
    if (mode) { api.auto($('.auto', foot)); return; }
    const on = !!pack(); $$('.bt button', foot).forEach(b => b.disabled = !on); tx($('.wt b', foot), on ? `${num(Math.ceil(s.kg - .01))} / ${num(Math.floor(load))} 公斤` : '小队在外'); $('.wt .tape', foot).style.setProperty('--p', (on ? Math.min(100, s.kg / (load || 1) * 100) : 0) + '%'); $('.wt', foot).classList.toggle('ov', on && s.kg > load + .01);
    tx($('.g', foot), num(s.gain)); tx($('.s', foot), num(s.spend)); const t = $('.t', foot); tx(t, signed(s.net)); t.classList.toggle('neg', s.net < 0);
    const why = on ? api.why() : '小队在外', b = $('[data-a=go]', foot); b.disabled = !!why; tx(b, why || '出发');
  };
  const act = {
    auto: () => { pack().bk = S.tradeAuto(load, bk()?.use); cue('click'); build(); draw(); api.changed(); }, clear: () => { pack().bk = { sell: {}, buy: {}, it: 0, use: bk()?.use }; cue('click'); draw(); api.changed(); },
    team: () => { close(); api.team(); }, go: () => { close(); api.go(); }, reset: () => { S.mk.rule = { sell: {}, buy: {} }; cue('click'); draw(); },
  };
  // ---- 右边：大单、特别货、在路上的回礼 ----
  const prize = r => r.gun ? `<span data-t="gun:${r.gun}" class="gp_">${im(picOf(r.gun))}<b>${nameOf(r.gun)}</b></span>` : Object.entries(r).map(([k, n]) => `<span>${im(icon(k))}<b class="n">${num(n)}${unit(k) && ' ' + unit(k)}</b></span>`).join('');
  const drawSide = () => {
    const M = S.mk, b = M.big; side.replaceChildren();
    if (b) {
      const have = S.tHave(b.k), rest = b.n - b.got, lot = Math.max(1, SELL[b.k][0] >> 1); if (big < 0 || big > Math.min(have, rest)) big = Math.min(have, rest);
      const e = el('div', 'card order', `<h4>大单<small>${WHO[b.w].full}</small></h4><div class="ot">${im(icon(b.k))}<div><b>${label(b.k)}</b><p><span class="n">${num(b.got)}</span> / <span class="n">${num(b.n)}</span></p></div><em>${b.c - S.cyc > 0 ? `剩 ${b.c - S.cyc} 夜` : '今夜截止'}</em></div><i class="tape" style="--p:${b.got / b.n * 100}%"></i><p class="y">${b.y}</p><div class="gift"><small>回礼</small>${prize(b.r)}</div><div class="gv"></div>`);
      const s = stepper(() => setBig(big - lot), () => setBig(big + lot)), go = el('button', 'btn', '装船'), show = () => { tx($('.st_ b', e), num(big)); const [x, y] = $$('.st_ button', e); x.disabled = big <= 0; y.disabled = big >= Math.min(have, rest); go.disabled = big <= 0; }, setBig = n => { const v = clamp(n, 0, Math.min(have, rest)); if (v === big) return false; big = v; cue('click'); show(); return true; };
      $('.gv', e).append(s, go); go.onclick = () => { const k = b.k, n = S.bigGive(big); if (!n) return; own(); big = -1; const a = rc($('.ot img', e)), to = rc($('.stalls', box)); fly(im(icon(k)), a, { x: to.x + to.w * .5, y: to.y + to.h * .72, w: 30, h: 26 }, 420); build(); draw(); api.changed(); }; side.append(e); show();
    }
    for (const d of M.due) side.append(el('div', 'card due', `<h4>${WHO[d.w].n}回礼<small>${d.c - S.cyc > 1 ? `${d.c - S.cyc} 夜后到` : '明天到'}</small></h4><div class="gift">${prize(d.r)}</div>`));
    if (M.it) {
      const q = M.it, e = el('button', 'card offer', `<h4>特别货<small>${q.t === 'bp' ? '图纸' : '完好'}</small></h4><div class="gi">${im(picOf(q.id))}</div><b>${nameOf(q.id)}</b><span class="px">${im('i_part')}<b class="n">${num(q.p)}</b></span><i class="tick"><svg viewBox="0 0 24 24"><path d="M4 13l5 6L20 5"/></svg></i>`);
      e.dataset.t = 'gun:' + q.id; e.dataset.s = 'l'; e.onclick = () => { const c = bk(); if (!c) return toast('小队在外'); if (!c.it) { const s = S.bkSum({ ...c, it: itKey(M.it) }); if (S.res.part + s.net < 0) { shakeE(e); return toast('零件不足'); } if (s.back > load + .01) { shakeE(e); return toast('超重'); } } c.it = c.it ? 0 : itKey(M.it); cue('click'); draw(); api.changed(); }; side.append(e);
    }
    box.classList.toggle('noside', !side.childElementCount);
  };
  $$('.opt button', box).forEach(b => b.onclick = () => { if (mode === +b.dataset.m) return; mode = +b.dataset.m; cue('click'); build(); draw(); });
  $$('.stalls button[data-w]', box).forEach(b => { b.onpointerenter = () => box.dataset.w = b.dataset.w; b.onpointerleave = () => delete box.dataset.w; });
  let sig = ''; const sign = () => { const M = S.mk; return [S.cyc, !!pack(), M.nx, M.big?.k, M.due.length, itKey(M.it)].join(); };
  const open = m => {
    if (m !== undefined) mode = m; else if (!pack()) mode = 1; big = -1; hintOff(); draw(); build(); draw(); sig = sign(); box.classList.add('on');
    clearInterval(clock); clock = setInterval(() => { if (sign() !== sig) { sig = sign(); build(); } draw(); }, 1000);
  };
  return { open, close, on: () => box.classList.contains('on'), draw: () => { if (box.classList.contains('on')) draw(); } };
};
