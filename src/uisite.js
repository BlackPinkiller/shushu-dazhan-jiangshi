// 据点自己的仪表：钢厂的钢包和积渣、海港的潮水表、大坝的水位和配电。挂在城墙那两页（白天、夜里）的右上角，路线图底下。河湾没有
import { S, G, $, $$, el, im, row, toast, shakeE, hintOff, clamp, hooks, cur, num } from './uikit.js';
import { MAPID } from './realm.js';
import { tideAt, tideK, tideName } from './tide.js';
import { PWR } from './dam.js';
import { cue } from './uisound.js';

const boxes = [], sw = (t, f) => `<button class="gsw" data-f="${f}" data-t="txt:${t}"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><b></b></button>`, bar = (n, c = '') => `<div class="gbar ${c}" data-b="${n}"><i></i></div>`;
const setW = (e, v) => { const k = clamp(v, 0, 1).toFixed(3); if (e.k !== k) { e.k = k; e.style.setProperty('--g', k); } }, tx = (e, t) => { if (e.tx !== t) { e.tx = t; e.textContent = t; } }, cl = (e, c, on) => { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); };
// 一样据点一份：h 画什么，up 每回刷新，go 按钮干什么
const KIT_ = {
  mill: {
    h: () => `<button class="gbtn" data-t="txt:倒钢水|钢包至少 35%|倒完会在墙根积渣">${im('i_ladle')}<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36" pathLength="100"/></svg><kbd>T</kbd></button><div class="gin"><label data-t="txt:钢水|每天天亮给炉子添木料，木料不够就停炉"><span>钢水</span><b></b></label>${bar('ladle', 'b_hot')}<label data-t="txt:积渣|积渣越高，丧尸越容易爬墙|白天派鼠鼠到炉前铲渣，得到钢材"><span>积渣</span><b></b></label>${bar('slag', 'b_cool')}</div>${sw('自动：墙根丧尸多时倒钢水', 'autoPour')}`,
    up: e => { const [a, b] = $$('label b', e), day = S.phase === 'day'; tx(a, !S.kiln ? '已停炉' : day ? `每天 ${num(S.fuelNeed)} 木料` : S.cr.st > 1 && S.cr.st < 4 ? '倾倒中' : Math.floor(S.ladle * 100) + '%'); tx(b, Math.round(S.slag * 100) + '%'); setW($('[data-b=ladle]', e), S.ladle); setW($('[data-b=slag]', e), S.slag); const g = $('.gbtn', e); setW(g, S.ladle); cl(g, 'full', S.ladle >= 1); cl(g, 'no', S.ladle < .35 || day || S.cr.st); cl(e, 'cold', !S.kiln); cl($$('label', e)[1], 'warn', S.slag > .65); },
    go: () => S.pourGo() || (S.phase === 'day' ? '入夜后使用' : !S.kiln ? '炉子已停' : S.cr.st ? '' : '钢水不够'), auto: 'autoPour',
  },
  port: {
    h: () => `<div class="tides"><svg viewBox="0 0 270 74" preserveAspectRatio="none"><path class="w"/><path class="l"/><path class="g" d="M0 26H270M0 51H270"/></svg><div>${[0, 1, 2, 3].map(() => '<span><b></b><small></small></span>').join('')}</div></div>`,
    up: e => {
      const k = S.night + '|' + S.phase; if (e.k !== k) { e.k = k; const y = v => 64 - v * 54, P = Array.from({ length: 55 }, (_, i) => { const n = S.night - .5 + i / 54 * 4, a = Math.floor(n), f = n - a, u = f * f * (3 - 2 * f); return [i * 5, y(tideAt(Math.max(1, a)) * (1 - u) + tideAt(a + 1) * u)]; }), d = 'M' + P.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'); $('.l', e).setAttribute('d', d); $('.w', e).setAttribute('d', d + 'L270 74L0 74Z'); $$('.tides span', e).forEach((q, i) => { const v = tideAt(S.night + i); tx($('b', q), tideName(v)); tx($('small', q), i ? i === 1 ? '明天' : `${i} 天后` : S.phase === 'day' ? '今晚' : '现在'); q.dataset.t = `txt:${tideName(v)}|${['丧尸从整片海滩铺开，数量 +14%，移动速度 −8%|可以搜索搁浅的船', '没有影响', '路变窄，部分丧尸从水下接近，只有深弹能打到|去不了搁浅的船'][tideK(v)]}`; cl(q, 'hi', tideK(v) === 2); cl(q, 'lo', tideK(v) === 0); }); }
    },
  },
  dam: {
    h: () => `<button class="gbtn b_wet" data-t="txt:开闸|洪水冲走路上的丧尸，水位 −28%|水位低于 24% 不能开闸">${im('i_gate')}<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36" pathLength="100"/></svg><kbd>T</kbd></button><div class="gin"><label data-t="wlev:0"><span>水位</span><b></b></label>${bar('water', 'b_wet')}<label data-t="wlev:0"><span>用电</span><b></b></label>${bar('power', 'b_elec')}</div>${sw('自动：城墙告急时开闸', 'autoFlood')}<div class="pws">${Object.entries(PWR).map(([k, [n, p]]) => `<button data-w="${k}" data-t="pwr:${k}">${im(p)}<i></i><i></i></button>`).join('')}</div>`,
    up: e => { const [a, b] = $$('label b', e), g = S.pwGen, u = S.pwUse; tx(a, Math.round(S.water * 100) + '%'); tx(b, `${Math.round(u)} / ${Math.round(g)}`); setW($('[data-b=water]', e), S.water); setW($('[data-b=power]', e), u / Math.max(1, g)); cl($$('label', e)[1], 'warn', u > g + .5); cl($$('label', e)[0], 'warn', S.water < .25); const w = S.floodWhy(), q = $('.gbtn', e); setW(q, S.flCd > 0 ? 1 - S.flCd / 45 : 1); cl(q, 'no', !!w); cl(q, 'full', !w); $$('.pws button', e).forEach(q => { const k = q.dataset.w, v = S.pw[k]; cl(q, 'a', v > 0); cl(q, 'b', v > 1); cl(q, 'dim', !S.pwHas(k)); }); },
    go: () => S.floodGo() || S.floodWhy(), auto: 'autoFlood',
  },
}[MAPID];
export const siteTips = T => { if (MAPID !== 'dam') return; T.wlev = () => `<h5>水电</h5>${row('每天来水', '+' + (S.waterIn * 100).toFixed(1) + '%')}${row('每天用水', '−' + (S.waterOut * 100).toFixed(1) + '%')}${row('发电', Math.round(S.pwGen))}${row('用电', Math.round(S.pwUse))}`; T.pwr = k => { const n = S.pwNeed(k); return `<h5>${PWR[k][0]}</h5>${row('供电', ['关闭', '一半', '全开'][S.pw[k]])}${S.pwHas(k) ? row('用电', Math.round(n)) + row('实际效率', Math.round(S.pwK(k) * 100) + '%') : row('状态', k === 'wire' ? '需要研究电网' : k === 'shop' ? '没有工坊' : '没有装备')}`; }; };
export const siteGauge = P => {
  if (!KIT_) return; const e = el('div', 'gauge g-' + MAPID, KIT_.h()); P.e.append(e); boxes.push([P, e]);
  const b = $('.gbtn', e); if (b) b.onclick = () => siteGo(b);
  $$('.gsw', e).forEach(q => q.onclick = () => { S[q.dataset.f] = S[q.dataset.f] ? 0 : 1; cue('click'); up(); });
  $$('.pws button', e).forEach(q => q.onclick = () => { const k = q.dataset.w; S.pwSet(k, (S.pw[k] + 1) % 3); cue('click'); up(); });
};
// 快捷键 T 也走这儿（R 留给列车炮）
export const siteGo = b => { if (!KIT_?.go) return false; const w = KIT_.go(); if (w === true) { hintOff(); cue('click'); up(); return true; } if (w) { toast(w); if (b) shakeE(b); } return true; };
const up = () => { if (!KIT_) return; for (const [P, e] of boxes) if (P.e.classList.contains('on')) { KIT_.up(e); $$('.gsw', e).forEach(q => { const on = !!S[q.dataset.f]; cl(q, 'off', !on); tx($('b', q), on ? '自动' : '手动'); }); } };
export const siteUp = up; hooks.push(up);
