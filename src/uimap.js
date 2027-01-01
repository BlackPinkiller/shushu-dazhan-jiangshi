import { cue, own } from './uisound.js';
import { mapSignals, railRoute } from './uirelays.js'; import { MAPID, MAPS } from './realm.js'; import { LOCAL } from './places.js';
import { POSTS, foundName } from './outposts.js';
import { tradeBoard, tradeName, tradeIcon } from './uitrade.js'; import { SELL, WHO } from './trade.js';
import { fieldMap, loadInk, inkPic } from './fieldmap.js'; import { tell, clockOf, SKN } from './fieldtext.js'; import { HV } from './fieldlines.js'; import { adopt } from './journey.js';
// 探索页：战术地图、选地点、编队装补给、路上走到哪了、战报。走一趟的每件事按钟点来，日志在 fieldtext.js，地图上的走动在 fieldmap.js
import { patch, VW, VH, LO, $, $$, el, S, SZ, AS, im, R, NM, ME, face, bodyOf, tallOf, page, PG, go, cur, pop, toast, hintOff, rc, pt, clamp, num, rewardEntries, rewardQty, have, PIC, GN, TIPS, row, pickRat, lvOf, picOf, hooks, fly, shakeE, st, CN, bestIt, refresh, can1, bgx } from './uikit.js';
import { dishName } from './meals.js';
import { PLACE, SITES, KIT, SPIRIT, CART, CARTS, KITC, KNOW, SURE, RICH, sureOf, richOf, guess, load, room, legs } from './scout.js'; import { nameOf, clsOf, jobOf, heavy } from './goods.js'; import { kgOf } from './squad.js'; import { snd } from './audio.js';
const GL = { bridge: 'M17 37h30l-4 7H21zM23 37V27h18v10M20 27l4-6h16l4 6M29 37v-5h6v5M14 48c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 8 0', dock: 'M32 24V45M32 24a3.500 3.500 0 1 0-.1 0M25 29h14M20 36c1 6 6 9 12 9s11-3 12-9M20 36l-2 4M44 36l2 4', range: 'M32 21a11.500 11.500 0 1 0 .1 0M32 27a5.500 5.500 0 1 0 .1 0M32 16v6M32 43v6M15 32.500h6M43 32.500h6', field: 'M32 19c2 0 2.500 2 2.500 4v5l10 7v3l-10-3v6l3.500 3v2l-6-1.500-6 1.500v-2l3.500-3v-6l-10 3v-3l10-7v-5c0-2 .5-4 2.500-4z', lab: 'M28 20h8M29.500 20v9L21 42.500c-1 2 0 3 2 3h18c2 0 3-1 2-3L34.500 29v-9M25.500 37h13', village: 'M19 42V32l7-6 7 6v10zM33 33l5-4 6 5v8h-11M24 42v-6h4v6', farm: 'M20 42V29l12-8 12 8v13zM26 42V32h12v10M26 32l12 10M38 32 26 42', gas: 'M23 43V22h12v21zM26 26h6v5h-6zM35 31h3v7a2.4 2.4 0 0 0 4.6 0V28l-4-4M21 43h16', market: 'M18 23h4.500l4 13.500h13l3.500-9.500H24.500M28.500 41.500a1.700 1.700 0 1 0 .1 0M38 41.500a1.700 1.700 0 1 0 .1 0', post: 'M27 43l2.500-14h5L37 43M28 37h8M25 29h14l-1.500-7h-11zM32 22v-5l6 2-6 2', police: 'M32 20l11 4v8c0 6-5 10-11 12-6-2-11-6-11-12v-8zM32 26l1.800 3.800 4 .5-3 2.800.8 4-3.600-2-3.600 2 .8-4-3-2.800 4-.5z', store: 'M22 43l12-13M29 25l9 9 4-4-6-3-3-6zM42 43 31 31M22 22l6 6M20 25l5-5', clinic: 'M28.500 21h7v7.500H43v7h-7.500V43h-7v-7.500H21v-7h7.500z', school: 'M32 26c-4-3-8-3.500-12-2.500V40c4-1 8-.5 12 2.500 4-3 8-3.500 12-2.500V23.500c-4-1-8-.5-12 2.500zM32 26v16.500M23.500 29c2 0 4 .3 5.500 1M23.500 34c2 0 4 .3 5.500 1M40.500 29c-2 0-4 .3-5.500 1', rail: 'M26 44l3.500-24M38 44l-3.500-24M23.500 39h17M25 32h14M27 25.500h10', quarry: 'M22 43 39 26M27 21c6-1 14 5 16 16-4-6-10-11-16-16zM36 23l6 6', depot: 'M20 28h24v14H20zM20 33h24M28 28v-5h8v5M30 33v4h4v-4' };
function findCards(G){
  const id=G.find?.id, credit=G.find?.credit, items=G.hv.slice();
  let index=items.findIndex(([,g])=>g===id);
  if(credit&&index<0)index=items.push(['sample',id])-1;
  return items.map(([t,g],i)=>{
    const sample=t==='sample', has=credit&&i===index;
    const label={broke:'损坏',whole:'完好',bp:'图纸',sample:''}[t];
    const pic=!sample&&AS[picOf(g)]?picOf(g):'i_roll';
    const style=t==='broke'?'brk':t==='bp'||sample?'plan':'';
    return `<div class="hv rr ${style}${has?' field-study':''}" data-t="gun:${g}">${im(pic)}<span>${nameOf(g)}</span><small>${label}${has?(label?'　':'')+'研发 +'+credit+'%':''}</small></div>`;
  }).join('');
}
export const initMap = () => {
  const pick_ = (k, L) => LOCAL ? { ...(k === 'at' ? { camp: [230, 560] } : {}), ...Object.fromEntries(Object.entries(PLACE).map(([q, p]) => [q, p[k]])) } : L;
  const AT = pick_('at', { camp: [230, 560], bridge: [380, 793], village: [425, 470], farm: [400, 690], gas: [372, 352], market: [640, 520], post: [520, 262], police: [610, 640], store: [560, 755], clinic: [655, 395], school: [822, 600], rail: [800, 762], quarry: [655, 130], depot: [1015, 330], dock: [1045, 812], range: [935, 112], field: [1240, 640], lab: [1290, 225] });
  const O = [[230, 560], [322, 548], [425, 478]], M = [...O, [530, 505], [640, 528]], SC = [...M, [740, 575], [822, 606]], CL = [...M, [655, 460], [655, 395]], GS = [...O, [380, 410], [372, 352]], PO_ = [...GS, [430, 300], [520, 268]], PL_ = [...M, [618, 600], [610, 640]];
  const WAY = pick_('way', { bridge: [[230, 560], [193, 616], [197, 697], [221, 770], [330, 792], [380, 793]], village: O, farm: [...O, [395, 600], [400, 690]], gas: GS, market: M, post: PO_, police: PL_, store: [...PL_, [585, 700], [560, 755]], clinic: CL, school: SC, rail: [...SC, [815, 690], [800, 762]], quarry: [...PO_, [590, 200], [655, 140]], depot: [...CL, [760, 350], [880, 345], [1015, 335]], dock: [...SC, [860, 700], [950, 775], [1045, 812]], range: [...PO_, [590, 200], [700, 165], [820, 125], [935, 112]], field: [...SC, [950, 598], [1100, 612], [1240, 640]], lab: [...CL, [760, 350], [880, 345], [1015, 330], [1150, 290], [1290, 225]] });
  const JN = { lead: '队长', scout: '侦察', eng: '工兵', med: '医疗', '': '' }, KI = { food: 'i_food', ammo: 'i_abox', med: 'i_med', tent: 'i_tentr', pick: 'i_pick', rope: 'i_rope', flare: 'i_flare', boom: 'i_boom' }, KITD = { food: '每只每夜消耗 1 份', ammo: '每场战斗消耗', med: '当场处理轻伤', tent: '宿营时恢复伤员', pick: '打开上锁库房', rope: '翻墙，减少遭遇', flare: '夜战火力 +35%', boom: '室内战火力 +50%' }, SPD = { safe: '1 只受伤或弹药低于 35% 时返回', plan: '2 只受伤或弹药低于 15% 时返回', push: '搜索完毕才返回' };
  // 搭铁路的走铁轨，别的走公路。q.departure 是出发那天的安排，路上通了、断了铁路都不改道
  const byRail = q => !!q.departure?.rail && !!railRoute(q.pl), route = (k, rail) => rail && railRoute(k)?.flat() || WAY[k].map(XY);
  const XY = ([x, y]) => [20 + x * .975, 12 + y * .9733], DGR = ['', '很低', '较低', '中等', '较高', '很高'], GD_ = ['gd', 'bad', 'd', ''];
  const P = page('map', `${bgx('mapt')}<div class="mpw"><div class="mp">${im(MAPID === 'bay' ? 'mapp' : 'mapp_' + MAPID, 'mapp')}<div class="fogs"></div><svg class="grat" viewBox="0 0 1600 900"></svg><svg class="rg" viewBox="0 0 1600 900"></svg><div class="pins"></div><div class="sqds"></div></div></div><div class="shade t" style="height:120px"></div><h1 class="ttl">探索</h1><nav class="sqt"></nav><div class="pnote"></div><div class="rmz"><div><svg viewBox="0 0 48 48"><path d="M24 40V12M12 23 24 10l12 13"/></svg><b></b></div></div><div class="tray"><div class="gunp"></div><div class="sq"></div><div class="kit"></div><div class="go"></div></div><div class="jr"><h3></h3><div class="sup">${['口粮', '弹药', '背包'].map(n => `<span>${n}<em>${'<u><i></i></u>'.repeat(5)}</em></span>`).join('')}</div><div class="tx"></div><footer><button class="b2 recall" hidden>提前召回</button><button class="lnk skip">收起</button></footer></div><div class="end"></div>`), note = $('.pnote', P.e), tray = $('.tray', P.e), rg = $('.rg', P.e), jr = $('.jr', P.e), endb = $('.end', P.e); pop(note, () => rst(), t => t.closest('.pin,.mkt')); pop(tray, () => { const k = pl; tray.classList.remove('on'); drop(); k ? open(k) : rst(); }, t => t.closest('.pin,.pnote,.mkt,.sqt') || !LO && (t.closest('.yard-site,.station-note') || $('.station-note.on', P.e))); pop(jr, () => rst(), t => t.closest('.end,.sqt,.sqd,.mkt'));
  // 地图纸摊满桌面：长宽各自拉一点，最多差两成，再多就露出桌子；上头的标记不跟着变形
  let MX = 1, MY = 1, X0 = 0, Y0 = 0; P.onTable = ([x, y]) => [X0 + x * MX, Y0 + y * MY]; P.inView = p => { const [x, y] = P.onTable(p); return [x, y - (pack ? lift_ * MY : 0), pack ? VH - tray.offsetHeight : VH]; }; P.fit = () => { const a = VW / 1600, b = VH / 900; MX = Math.min(a, b * 1.2); MY = Math.min(b, a * 1.2); X0 = (VW - 1600 * MX) / 2; Y0 = (VH - 900 * MY) / 2; const e = $('.mpw', P.e).style; e.transform = `translate(${X0}px,${Y0}px) scale(${MX},${MY})`; const m = Math.max(Math.min(MX, MY), LO ? .78 : 0); e.setProperty('--ix', m / MX); e.setProperty('--iy', m / MY);        /* 手机上地图缩得小，标记和地名不跟着缩到看不清 */ }; P.fit();
  // 收起抽屉时记下这支小队选好的队员和补给，换个地点再编队接着用，出发了才忘
  const draft = [], drop = () => { if (pack) draft[si] = { ids: [...ids], cart: pack.cart, spirit: pack.spirit, mine: pack.mine }; pack = null; };
  let hop = null, pl = '', ids = [], pack = null, eT, si = 0, lift_ = 0, tm, sig = '';
  const Q = () => S.teamOf(ids), q_ = () => S.sqs[si], unitC = k => S.kitCost({ [k]: 1 }), stk = k => Math.min(99, ...Object.entries(unitC(k)).map(([q, v]) => Math.floor(S.amountOf(q) / v))), ord = () => ({ i: si, ids, pl, ...pack }), prm = () => S.tripP(ord());
  const bias = (k, n = 3) => { const w = PLACE[k].w, L = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, n), t = Object.values(w).reduce((a, b) => a + b, 0); return L.map(([q, v]) => [q, v / t]); }, // 出什么东西也是越探越清楚（12-27 她定的）：没去过不详，去过一回知道主要出什么，熟悉了知道三样，精通了全知道，还知道各有多少
  seen = k => { const n = S.knowLv(k); return n ? bias(k, [0, 1, 3, 9][n]) : []; }, seenT = k => { const L = seen(k), f = S.knowLv(k) > 2; return L.length ? L.map(([q, v]) => GN[q] + (f ? v > .4 ? '（大量）' : v > .2 ? '（较多）' : '（少量）' : '')).join('、') : '不详'; }, danger = k => clamp(Math.round(PLACE[k].risk / .48), 1, 5);
  const mark = (k, ok) => { const hot = ok && danger(k) > 2, F = hot ? 'M32 5.500 59 32 32 58.500 5 31.500z' : ok ? 'M11 12.500 53 11 52.500 52.500 11.500 53z' : 'M32 9 55 32 32 55 9 32z'; return `<svg class="mk ${ok ? hot ? 'h' : '' : 'u'}" viewBox="-14 -14 92 92"><path class="w" d="${F}"/><path class="fr" d="${F}"/>${ok ? `<path class="gl" d="${GL[PLACE[k].gl || k] || GL.depot}"/><path class="tk" d="M32-7v7M32 64v7M-7 32h7M64 32h7"/><path class="bk" d="M-9 3V-9H3M61-9H73V3M73 61V73H61M3 73H-9V61"/><path class="cr" pathLength="100" d="M50-3C28-13-7 3-9 31-11 61 20 77 44 72 71 66 80 38 68 14 58-6 32-12 12-2-4 6-12 24-11 40"/>` : '<text x="32" y="41" text-anchor="middle">?</text>'}</svg>`; };
  // 图廓：一圈黑白相间的刻度，字母横着、数字竖着，淡淡的方格网
  { const X = [], c = 160; let h = ''; for (let x = c; x < 1600; x += c) h += `M${x} 0V900`; for (let y = 150; y < 900; y += 150) h += `M0 ${y}H1600`; let q = `<path d="${h}" class="g1"/>`; for (let i = 0; i < 20; i++) q += `<rect x="${i * 80}" y="878" width="80" height="6" fill="${i % 2 ? '#e9dcb8' : '#2b2018'}"/>`; for (let i = 0; i < 12; i++) q += `<rect x="1570" y="${i * 75}" width="6" height="75" fill="${i % 2 ? '#2b2018' : '#e9dcb8'}"/>`; for (let i = 0; i < 10; i++) q += `<text x="${i * c + 80}" y="871" text-anchor="middle">${'ABCDEFGHJK'[i]}</text>`; for (let i = 0; i < 6; i++) q += `<text x="1559" y="${i * 150 + 81}" text-anchor="middle">${i + 1}</text>`; q += '<g transform="translate(1486 176)" class="cmp"><circle r="34"/><path d="M0-46 8 0 0 12-8 0z" class="f"/><path d="M0 46 8 0 0 12-8 0z"/><path d="M-40 0h10M40 0H30"/><text y="-52" text-anchor="middle">N</text></g><g transform="translate(1250 850)" class="scl"><path d="M0 0H200M0-7V7M50-4V4M100-7V7M200-7V7"/><path d="M0 0H50M100 0H200" class="b"/><text x="0" y="-12" text-anchor="middle">0</text><text x="100" y="-12" text-anchor="middle">1</text><text x="200" y="-12" text-anchor="middle">2 km</text></g>'; $('.grat', P.e).innerHTML = `<defs><clipPath id="pp"><rect x="20" y="12" width="1560" height="876"/></clipPath><filter id="pen" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter></defs><g clip-path="url(#pp)">${q}</g>`; }        // 都画在纸上，别画到桌子上
  // 地图是一点点画出来的（12-27 她：“一开始应该是未知, 由玩家自己慢慢探索开地图”）：没探过的是白纸，去过的地方和走过的路才有图，去得越多露得越大。能去还没去过的只有一个问号，再远的什么都没有
  // 看过的记在 S.mapSeen 里：f 各处露到什么样 [几级, 走路几成, 坐车几成]，q 图钉（1 问号，2 有名字），g 炮位。小队走到哪迷雾就开到哪；没开着地图时发生的先留着，打开地图再当面化开（2027-01-01 她要的）
  const FW = 1560, FH = 876, KEY = Object.keys(AT), fr = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const fogOf = k => S.fogAt(k), named = k => S.been(k), pinOf = k => S.pinAt(k);
  const SEEN = () => S.mapSeen ||= S.mapNow();
  // 一处地方要擦开哪几团 [x, y, 半径, 第几成路, 哪条路]，路以外的那片是 2。走路、坐车各开各的。哪一团歪多少是定死的，重画不变样
  const blobs = (k, [l, u = 0, rail = 0]) => {
    const o = []; let n = 1 + 600 * KEY.indexOf(k); const at = p => { const [x, y] = XY(p); return [x - 20, y - 12]; };
    const blob = (x, y, r, s, w) => { o.push([x + (fr(n) - .5) * r * .3, y + (fr(n + .3) - .5) * r * .3, r * (.82 + .36 * fr(n + .6)), s, w]); n++; };
    const lane = (W, r, u, w) => { if (!(u > 0)) return; const D = [0]; for (let i = 1; i < W.length; i++) D.push(D[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1])); const len = D[D.length - 1]; for (let i = 1; i < W.length; i++) { const [a, b] = [W[i - 1], W[i]], m = Math.ceil((D[i] - D[i - 1]) / 30); for (let j = 0; j < m; j++) { const s = (D[i - 1] + (D[i] - D[i - 1]) * j / m) / len; if (s > u) return; blob(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m, r, s, w); } } };
    if (k !== 'camp') { lane(WAY[k].map(at), l ? 46 + 12 * l : 52, u, 1); n = 301 + 600 * KEY.indexOf(k); if (rail && railRoute(k)) lane(railRoute(k).flat().filter((_, i) => i % 3 === 0).map(([x, y]) => [x - 20, y - 12]), 48, rail, 2); }
    n = 501 + 600 * KEY.indexOf(k); const r = k === 'camp' ? 150 : [0, 135, 175, 215][l], [x, y] = at(AT[k]);
    if (r) for (let i = 0; i < 7; i++) { const a = i * .9 + fr(n), d = i ? r * .42 : 0; blob(x + Math.cos(a) * d, y + Math.sin(a) * d * .85, r * (i ? .62 : .85), 2); }
    return o;
  };
  const wipe = (g, [x, y, r], a) => { const q = g.createRadialGradient(x, y, r * .5, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(.55, '#000b'); q.addColorStop(1, '#0000'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const all = () => SITES.every(k => S.knowLv(k)), sheet = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = FW / 2; c.height = FH / 2; g.scale(.5, .5); return g; };
  let fogB = null, fogG = null, melt = [], fogT = 0;
  const fog = () => {
    if (fogG) return; const pap = new Image(); fogG = sheet(); $('.fogs', P.e).append(fogG.canvas); const paint = ok => {
      const g = sheet(), D = SEEN().f; g.fillStyle = '#e9d8b2'; g.fillRect(0, 0, FW, FH); g.globalAlpha = .4; g.globalCompositeOperation = 'multiply'; if (ok) for (let i = 0; i < 9; i++) { g.save(); g.translate(260 + (i % 3) * 520, 146 + (i / 3 | 0) * 292); if (i & 1) g.scale(-1, 1); if (i & 2) g.scale(1, -1); g.drawImage(pap, 24, 24, 572, 512, -261, -147, 522, 294); g.restore(); }
      g.globalAlpha = 1; const v = g.createRadialGradient(FW * .5, FH * .45, 260, FW * .5, FH * .5, 980); v.addColorStop(0, '#fff'); v.addColorStop(.55, '#d9c8a6'); v.addColorStop(1, '#94815f'); g.fillStyle = v; g.fillRect(0, 0, FW, FH); g.globalCompositeOperation = 'destination-out';
      if (D.all) { g.fillStyle = '#000'; g.fillRect(0, 0, FW, FH); } else { for (const b of blobs('camp', [0])) wipe(g, b, 1); for (const k in D) if (AT[k]) for (const b of blobs(k, D[k])) wipe(g, b, 1); }
      fogB = g; lay(0); };
    pap.onload = () => paint(1); pap.onerror = () => paint(0);        // 图没下下来就用素纸
    pap.src = AS.pap; };
  const lay = now => { const g = fogG; g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(fogB.canvas, 0, 0, FW, FH); g.globalCompositeOperation = 'destination-out'; for (const m of melt) { const u = clamp((now - m.t) / m.d); if (u > 0) m.b ? wipe(g, m.b, u * u * (3 - 2 * u)) : (g.globalAlpha = u, g.fillStyle = '#000', g.fillRect(0, 0, FW, FH)); } };
  const thaw = now => { fogT = 0; lay(now); melt = melt.filter(m => { if (now < m.t + m.d) return 1; if (m.b) wipe(fogB, m.b, 1); else { fogB.globalAlpha = 1; fogB.fillStyle = '#000'; fogB.fillRect(0, 0, FW, FH); } }); if (melt.length) fogT = requestAnimationFrame(thaw); };
  // 把新露出来的化开。slow 是刚打开地图，一段路慢慢往前露；返回要多少毫秒
  const fogSync = slow => {
    const D = SEEN().f, now = performance.now(); let end = 0, n = 0; if (D.all) return 0;
    for (const k of KEY) { if (k === 'camp') continue; const T = fogOf(k), o = D[k]; if (!T || o && T[0] === o[0] && T[1] <= o[1] && T[2] <= (o[2] || 0)) continue; const same = o && o[0] === T[0], span = slow && !(o?.[0]) ? 700 : 250, t0 = now + n++ * 260; let i = 0; for (const b of blobs(k, T)) { const s0 = same ? o[b[4]] || 0 : 0; if (same && (b[3] > 1 || b[3] <= s0)) continue; const t = b[3] > 1 ? t0 + (o?.[0] ? 0 : span * .8) + i++ * 60 : t0 + (b[3] - s0) / (1 - s0 || 1) * span, d = b[3] > 1 ? 800 : 600; melt.push({ b, t, d }); end = Math.max(end, t + d - now); } D[k] = T; }
    if (all()) { D.all = 1; melt.push({ t: now + end * .6, d: 1400 }); end = end * .6 + 1400; }
    if (melt.length && !fogT) fogT = requestAnimationFrame(thaw); return end; };
  const fresh = {}, pinNew = d => { const D = SEEN().q, L = []; for (const k of KEY) if (k !== 'camp' && pinOf(k) > (D[k] || 0)) { fresh[k] = [performance.now() + d + 1200, d, D[k]]; D[k] = pinOf(k); L.push(k); } return L.length; };
  // 有没有还没给她看过的
  const due = () => { const { f, q, g } = SEEN(); return KEY.some(k => { if (k === 'camp') return 0; const T = fogOf(k), o = f[k]; return pinOf(k) > (q[k] || 0) || !f.all && T && (!o || T[0] !== o[0] || T[1] > o[1] || T[2] > (o[2] || 0)); }) || signals.news(g).length > 0; };
  // 翻页停稳了才开始露，露完了才出战报；开着地图的时候随发生随露
  // 还没露完就切走的不算看过，下回打开从头露（hold 记着露之前的样子）
  let ready = 0, revT = 0, settle = 0, hold = null; const look = slow => { if (!ready || !fogB || !due()) return 0; const was = JSON.stringify(S.mapSeen), a = fogSync(slow), g = slow ? Math.max(500, a - 700) : 300, b = pinNew(slow ? Math.max(500, a - 900) : 500), c = signals.reveal(g); if (b) pins(); if (c) signals.pins(); const len = Math.max(a, b ? 1200 : 0, c ? g + 1150 + 350 * c : 0), now = performance.now(); if (!hold || now > hold.till) hold = { was, till: 0 }; hold.till = Math.max(hold.till, now + len); settle = hold.till + 200; return len; };
  // 出战报都走这儿：还在露就等它露完
  const show = () => { if (q_().res && !pl && !pack && !$('.end.on,.station-note.on', P.e)) report(); }, reportR = () => { const w = settle - performance.now(); if (!ready) return; if (w > 0) { clearTimeout(revT); revT = setTimeout(show, w); } else report(); };
  const unlook = () => { if (!hold || performance.now() > hold.till) return hold = null; S.mapSeen = JSON.parse(hold.was); hold = null; melt = []; cancelAnimationFrame(fogT); fogT = 0; if (fogB) lay(0); for (const k in fresh) delete fresh[k]; signals.forget(); };
  const STA = { bay: [96, 783], mill: [120, 622], port: [190, 716], dam: [206, 676] }[MAPID], STN = { bay: '车站', mill: '车站', port: '码头', dam: '车场' };
  const pins = () => { fog(); const Dq = SEEN().q, tn = performance.now(); let h = Object.keys(AT).map(k => { const [x, y] = XY(AT[k]); if (k === 'camp') return `<div class="pin" style="left:${x}px;top:${y}px;pointer-events:none"><svg class="mk c" viewBox="-14 -14 92 92"><path class="w" d="M4 14 60 13V49H4.500z"/><path class="fr" d="M4 74V14L60 13V49H5"/><path class="gl" d="M19 42 32 21 45 42zM32 21v21M27 42l5-9 5 9"/></svg><b>营地</b></div>`; if (!S.placeOn(k) || !Dq[k]) return ''; const ok = Dq[k] > 1, lost = S.strayAt(k), nw = fresh[k]?.[0] > tn; return `<button class="pin ${k === pl ? 'on' : ''} ${nw ? 'nw' : ''}" data-k="${k}" data-t="place:${k}" data-s="r" style="left:${x}px;top:${y}px${nw ? `;--dl:${fresh[k][1]}ms` : ''}">${nw && fresh[k][2] ? `<i class="was">${mark(k, 0)}</i>` : ''}${mark(k, ok)}${ok ? `<b>${PLACE[k].n}</b>` : ''}${S.clueAt() === k ? `<i class="cl_" data-t="txt:线索|这里可能有重要装备，需手动探索">!</i>` : ''}${PLACE[k].trade && S.mk.big ? `<i class="cl_" data-t="txt:大单|${WHO[S.mk.big.w].full}|${tradeName(S.mk.big.k)}：${S.mk.big.n - S.mk.big.got}">!</i>` : ''}${lost.length ? `<span class="lo_">${lost.slice(0, 3).map(r => `<span>${face(r)}<em>失踪</em></span>`).join('')}</span>` : ''}</button>`; }).join(''); if (S.railTo().length) { const [x, y] = XY(STA), L = S.railTo(), nw = L.filter(k => !S.bases[k] && k !== 'bay'); h += `<button class="pin sta" data-t="txt:${STN[MAPID]}|${L.map(k => MAPS[k].n).join('|')}" data-s="r" style="left:${x}px;top:${y}px"><svg class="mk" viewBox="-14 -14 92 92"><path class="w" d="M4 13 48 13 62 32 48 51 4 51z"/><path class="fr" d="M4 13 48 13 62 32 48 51 4 51zM14 51V74"/><path class="gl" d="M13 41V26l7-6h9v21zM29 41V31h15v10zM18 41a3.500 3.500 0 1 0 .1 0M37 41a3.500 3.500 0 1 0 .1 0M20 24h5v5h-5z"/></svg><b>${STN[MAPID]}</b>${nw.length ? '<i class="cl_">!</i>' : ''}</button>`; } patch($('.pins', P.e), h); $$('button.pin', P.e).forEach(b => b.onclick = () => b.dataset.k ? open(b.dataset.k) : (cue('click'), PG.train.open())); };
  const back = (L, d) => { let i = L.length - 1; for (; i > 0; i--) { const [x, y] = L[i], [a, b] = L[i - 1], s = Math.hypot(a - x, b - y); if (s >= d && s) return [x + (a - x) * d / s, y + (b - y) * d / s]; d -= s; } return L[0]; };        // 从终点往回数多远是哪儿
  const base = XY(AT.camp), rings = () => { let h = ''; const n = Q().length; if (pack && n) { const p = prm(), L = PLACE[pl], [tx, ty] = XY(AT[pl]), far = ((pack.kit.food || 0) / n - pack.stay + 1) / (legs(L, p.cart, p.know, 0, p.sk?.cut) + legs(L, p.cart, p.know, 1, p.sk?.cut)), r = clamp((Math.hypot(tx - base[0], ty - base[1]) + 26) * far, 18, 1300);        /* 口粮刚好够来回，圈就刚好过那个地点：推车慢、熟路近、坐火车快都算在里头 */ h += `<circle cx="${base[0]}" cy="${base[1]}" r="${r}" fill="#a5331f0f" stroke="#a5331f" stroke-width="3" stroke-dasharray="14 7"/>${(([x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" style="fill:#a5331f;font-size:20px">补给范围</text>`)([-.5, -.75, -1, -.25, .25, .5, -1.25].map(a => [base[0] + r * Math.cos(a), base[1] + r * Math.sin(a)]).find(([x, y]) => !Object.keys(AT).some(k => { const [a, b] = XY(AT[k]); return (k === 'camp' || S.placeOn(k)) && Math.abs(x - a) < 96 && y - b > -34 && y - b < 66; }) && x > 180 && x < 1420 && Y0 + (y - lift_) * MY > 100 && Y0 + (y - lift_) * MY < VH - tray.offsetHeight - 44 && y > 0 && y < 900) || [base[0] + 60, base[1] - 60])}`; } const line = (Q, ride) => `<path d="M${Q.map(q => q.map(v => v.toFixed(0)).join(' ')).join('L')}" fill="none" stroke="#a5331f" stroke-width="${ride ? 3 : 3.4}"${ride ? '' : ' stroke-dasharray="13 8"'} stroke-linecap="round" opacity=".9"/>`, stop = ([x, y]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6" fill="#f0e4c4" stroke="#a5331f" stroke-width="3"/>`;
    if (pl) { const k = pl, rail = !!S.freightKg(pl); h += (rail ? railRoute(k).map((Q, i) => line(Q, i === 1)).join('') + railRoute(k).slice(1).map(Q => stop(Q[0])).join('') : line(WAY[k].map(XY))) + `${(L => { const e = L[L.length - 1], p = back(L, 40), a = back(L, 48), d = Math.hypot(p[0] - a[0], p[1] - a[1]), u = [(p[0] - a[0]) / d, (p[1] - a[1]) / d], z = (f, s) => `${(p[0] - u[0] * f - u[1] * s).toFixed(1)} ${(p[1] - u[1] * f + u[0] * s).toFixed(1)}`; return `<path d="M${z(0, 0)}L${z(22, 11)}L${z(15, 0)}L${z(22, -11)}z" fill="#a5331f"/>`; })(route(k, rail))}`; } patch(rg, h); };
  // 贸易站：不搜东西，说的是摊主手里有多少零件、几夜换货、谁急着要什么
  const stallRows = () => { const M = S.mk; return row('摊主零件', num(Math.floor(M.cash))) + row('换货', Math.max(1, M.nx - S.cyc) + ' 夜后') + (M.hot ? row('急缺', tradeName(M.hot)) : '') + (M.cold ? row('滞销', tradeName(M.cold)) : '') + (M.big ? row('大单', `${WHO[M.big.w].n}　${tradeName(M.big.k)} ${num(M.big.n - M.big.got)}`) : ''); };
  const stkN = k => { const v = S.stockOf(k); return v > .8 ? '充足' : v > .5 ? '较多' : v > .2 ? '较少' : '稀少'; }; // 眺望：危险在哪儿。路上按要走几夜算，室内按里头多凶算
  const W3 = (v, a, b, L) => L[v < a ? 0 : v < b ? 1 : 2], view = k => { if (!S.rats.some(r => !r.hurt && S.has(r, 'view'))) return ''; const q = PLACE[k], g = q.risk; return row('路上遭遇', W3(q.d * (.17 + .16 * g), .45, 1, ['很少', '偶尔', '频繁'])) + row('夜间袭击', W3(g, .8, 1.6, ['很少', '偶尔', '频繁'])); };
  // 地形和敌人：枪怎么配看这个。丧尸只用一句概括，不一类一类列；没去过是“不详”，去得越多越清楚：多不多，有没有护甲、巨汉，各有多少（12-27 她定的）
  const land = k => { const q = PLACE[k], n = S.knowLv(k), kn = n && Math.min(3, n + (S.rats.some(r => !r.hurt && S.has(r, 'view')) ? 1 : 0)), A = q.ar > .05, B = q.big > .6; return row('地形', !n ? '不详' : `${q.so > 125 ? '开阔' : q.so > 85 ? '较开阔' : '街道'}，室内${q.si > 34 ? '宽敞' : q.si > 15 ? '普通' : '狭窄'}`) + row('丧尸', !kn ? '不详' : W3(q.risk, .7, 1.4, ['少量', '较多', '密集']) + (kn < 2 || !A && !B ? '' : kn < 3 ? `，有${A && B ? '护甲和巨汉' : A ? '护甲' : '巨汉'}` : (A ? q.ar > .25 ? '，护甲较多' : '，护甲少' : '') + (B ? q.big > 1.3 ? '，巨汉较多' : '，巨汉少' : ''))); };
  TIPS.weak = () => { const L = pack ? S.weakOf(ord()) : []; return `<h5>评估</h5>${L.length ? L.map(v => `<p>${v}</p>`).join('') : '<p>配置合适</p>'}`; };        // 只说缺什么，不给战力的数（12-27 她：“别显示战力, 很影响沉浸感”）
  TIPS.place = k => PLACE[k].trade ? `<h5>${PLACE[k].n}</h5>${stallRows()}${row('危险度', DGR[danger(k)])}${S.freightKg(k) ? row('铁路接运', '+' + S.freightKg(k) + ' 千克') : ''}` : `<h5>${S.nameP(k)}</h5>${row('物资', seenT(k))}${row('危险度', S.kn[k] > 0 || view(k) ? DGR[danger(k)] : '不详')}${land(k)}${S.freightKg(k)?row('铁路接运','+'+S.freightKg(k)+' 千克'):''}${view(k)}${row('探索度', KNOW[S.knowLv(k)])}${S.knowLv(k) ? row('剩余物资', stkN(k)) : ''}`;
  // 左上：两支小队各自在哪
  const nq = q => { const k = q.pl || q.res?.pl; return S.been(k) || (q.G ? S.sqLog(q) : q.res?.log || []).some(e => e.k === 'arrive') ? PLACE[k].n : '未知地点'; };        // 小队走到了，才知道那是哪儿
  const status = q => {
    if (q.st !== 'out' && q.res) return '已返回';
    if (q.st !== 'out') return q.auto ? S.autoWait(q) || '休整中' : q.halt ? `自动已停止：${q.halt}` : '待命';
    return S.sqBack(q) ? '返程中' : `${nq(q)}　${clockOf(q.G, S.sqGo(q)).d}`;
  };
  // 手动、自动：跟城墙左下角那几个开关一个样。悬停说清楚带什么回来、已经跑了几趟
  const autoH = () => {
    const q = q_(), bar = S.autoBar(q), run = q.run, L = run ? rewardEntries(run.got).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${GN[k]}：${rewardQty(Math.round(n), '+')}`) : [];
    const tip = ['探索方式', ...(PLACE[q.pl]?.trade ? ['按长期买卖的设定往返铁桥贸易站'] : ['按上一趟的地点、队员和补给自动出发', '自动探索只带回普通物资，收获 −50%，罐头肉和调料 −75%']), ...(bar ? [bar] : [`目的地：${S.nameP(q.pl)}`]), ...(run ? [`已完成 ${run.n} 次`, ...L] : [])];
    return `<span class="sqa"><button class="${q.auto ? '' : 'off'} ${bar && !q.auto ? 'bar' : ''}" data-t="txt:${tip.join('|')}"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><span>探索方式<b>${q.auto ? '自动' : '手动'}</b></span></button></span>`;
  };
  const tabs = () => { const n = S.sqMax; patch($('.sqt', P.e), n ? S.sqs.slice(0, n).map((q, i) => `<button data-i="${i}" class="${i === si ? 'on' : ''}">${n > 1 ? `小队 ${i + 1}` : '小队'}<small>${status(q)}</small>${q.res ? '<u>!</u>' : ''}</button>`).join('') + autoH() : ''); const a = $('.sqa button', P.e); if (a) a.onclick = () => { const q = q_(), w = S.setAuto(si, !q.auto); if (w) { shakeE(a); return toast(w); } upd(); }; $$('.sqt>button', P.e).forEach(b => b.onclick = () => { const j = +b.dataset.i, q = S.sqs[j], rdy = pack && pl && q.st === 'home' && !q.res; if (rdy && j === si) return; drop(); si = j; tabs(); if (rdy) return prep(); tray.classList.remove('on'); note.classList.remove('on'); $('.mp', P.e).style.transform = ''; if (q.res) { rst(); reportR(); } else if (q.st === 'out') watch(); else { rst(); toast('选择探索地点'); } }); };
  for (const v of ['click', 'pointerdown']) tray.addEventListener(v, e => { if (!pack) e.stopPropagation(); }, true);        // 正在收起的编队面板不接点击
  const placeNote = () => {
    const [x, y] = P.onTable(XY(AT[pl]));
    note.style.left = clamp(x + (x > VW - 600 ? -360 : 48), 100, VW - 350) + 'px';
    note.style.top = clamp(y - 150, LO ? 14 : 90, VH - (LO ? 12 : 28) - note.offsetHeight) + 'px';
  };
  const openTrade = k => {
    const q = q_(), out = S.sqs.find(q => q.st === 'out' && q.pl === k), away = q.st === 'out' || !!q.res;
    note.innerHTML = `<div class="cardBody"><h3>${PLACE[k].n}</h3><div class="stl">${Object.entries(WHO).map(([w, v]) => `<div data-t="stall:${w}">${im({ mill: 'i_core', port: 'f_fish', dam: 'f_cheese' }[w])}${v.n}</div>`).join('')}</div>${stallRows()}${row('危险度', DGR[danger(k)])}<footer><button class="btn">货单</button><button class="b2">${out ? '查看小队' : q.res ? '查看战报' : '编队'}</button></footer></div>`;
    hintOff(); placeNote(); note.classList.add('on'); $('.btn', note).onclick = () => { if (away) return board.open(); prep(); if (pack) board.open(0); }; const b = $('.b2', note); b.disabled = away && !out && !q.res; b.onclick = () => { if (out) { si = out.i; tabs(); watch(); } else if (q.res) report(); else prep(); }; rings();
  };
  const open = k => { if (!S.placeOn(k)) return P.spot(k); if (S.sqMax < 1) return toast('探索尚未开放'); if (pack) return aim(k); $('.mp', P.e).style.transform = ''; pl = k; pack = null; [tray, jr, endb, gp].forEach(e => e.classList.remove('on')); if (q_().st === 'out' || q_().res) { const j = S.sqs.slice(0, S.sqMax).findIndex(q => q.st === 'home' && !q.res); if (j >= 0) { si = j; tabs(); } } const L = PLACE[k], rk = danger(k), out = S.sqs.find(q => q.st === 'out' && q.pl === k), w = q_().res ? '查看战报' : q_().st === 'out' ? '小队在外' : ''; $$('.pin', P.e).forEach(p => p.classList.toggle('on', p.dataset.k === k)); if (L.trade) return openTrade(k); note.innerHTML = `<div class="cardBody"><h3>${S.nameP(k)}</h3>${seen(k).length ? `<div class="bias">${seen(k).map(([q, v]) => { const f = S.knowLv(k) > 2; return `<div data-t="txt:${GN[q]}${f ? '|' + (v > .4 ? '大量' : v > .2 ? '较多' : '少量') : ''}">${im(PIC[q], '', `height:${f ? 24 + v * 60 : 44}px`)}${GN[q]}</div>`; }).join('')}</div>` : row('物资', '不详')}${S.kn[k] > 0 || view(k) ? `<div class="rk" data-t="txt:危险度|${DGR[rk]}">${[1, 2, 3, 4, 5].map(i => im('i_skull', i > rk ? 'f' : '')).join('')}</div>` : row('危险度', '不详')}${land(k)}${view(k)}${row('探索度', KNOW[S.knowLv(k)])}${S.stk[k] && S.kn[k] > 0 ? row('剩余物资', stkN(k)) : ''}${L.lock && S.kn[k] > 0 ? `<p class="lkd">${im('c_lock')}上锁库房<small>需要撬棍或工匠</small></p>` : ''}<footer><button class="btn" ${q_().st === 'out' && !out ? 'disabled' : ''}>${out ? '查看小队' : w || '编队'}</button></footer></div>`; hintOff(); placeNote(); note.classList.add('on'); $('.btn', note).onclick = () => { if (out) { si = out.i; tabs(); watch(); } else if (q_().res) report(); else prep(); }; rings(); };
  // 准备的时候点别的地点，只换目的地：队员、推车、打法和自己改过的补给都留着，口粮和路线重算（2027-01-01 她：不应该收起抽屉）
  const aim = k => { if (k === pl) return; const was = trading(); if (was && pack.own) pack.bill = pack.bk; delete pack.bk; board.close(); gp.classList.remove('on'); pl = k; $$('.pin', P.e).forEach(p => p.classList.toggle('on', p.dataset.k === k)); if (was !== trading()) setupPlan(); else { $$('.rh img', panel).forEach(e => e.remove()); $('.rh', panel).insertAdjacentHTML('afterbegin', haulPics()); } autoPack(1); positionTray(); };
  const prep = () => { const q = q_(), ot = S.sqs[1 - si], D = draft[si] || q; note.classList.remove('on'); ids = D.ids.filter(i => { const r = R(i); return r && !r.hurt && !r.out && !r.rt; }).slice(0, S.sqCap()); if (!ids.length) ids = S.sqAuto().filter(i => !(ot.st === 'out' && ot.ids.includes(i))); if (!ids.length) ids = S.rats.filter(r => can1(r) && !S.onWall(r) && !(ot.st === 'out' && ot.ids.includes(r.id))).sort((a, b) => lvOf(b.id, '步兵') - lvOf(a.id, '步兵')).slice(0, 2).map(r => r.id);        // 都有活干，先从后勤里挑两只
    if (!ids.length) { if (pack) rst(); return toast('没有可以出发的鼠鼠'); } pack = { cart: D.cart || 'none', spirit: D.spirit || 'plan', mine: { ...D.mine } }; if (!S.cartOn(pack.cart)) pack.cart = 'none'; setupPlan(); autoPack(1); tray.classList.add('on'); positionTray(); };
  const positionTray = () => {
    const y = Math.max(P.onTable([0, 557])[1], P.onTable(XY(AT[pl]))[1]);
    lift_ = clamp(y - VH + tray.offsetHeight + 74, 0, 340 * MY) / MY;
    $('.mp', P.e).style.transform = `translateY(${-lift_}px)`;
    rings();
  };
  // 抽屉盖住下半张图，准备的时候滚轮把地图上下挪
  P.e.addEventListener('wheel', e => { if (!pack || e.target.closest('.tray,.mkt')) return; lift_ = clamp(lift_ + e.deltaY * .9 / MY, 0, (tray.offsetHeight + 20) / MY); $('.mp', P.e).style.transform = `translateY(${-lift_}px)`; signals.position(); });
  // 编队时推荐一次，换目的地再算一次，自己改过的停留和补给留着（口粮跟着路程走，总是重算）。点「自动配置」才整份改写。
  const autoPack = keep => {
    const mine = keep ? pack.mine : pack.mine = {}, {stay,kit:items} = S.packFor(ids, pl, pack.cart, mine.stay);
    for (const k in mine) if (k !== 'stay') items[k] = Math.min(mine[k], stk(k));
    pack.stay = stay;
    pack.kit = items; pack.own = +!!(keep && trading() && pack.bill); if (pack.own) pack.bk = pack.bill;
    $$('.kt', kit).forEach(updateItem);
    teamChanged(keep);
  };
  const teamChanged = now => { tr(); updatePlan(now); rings(); };
  // 货单：没自己改过的，队员、补给一变就重新配一份
  const trading = () => !!PLACE[pl]?.trade, freeKg = () => S.freeKg({ ...ord(), bk: null });
  const gp = $('.gunp', tray);
  // 有备用的枪才换得上；换下来的放回武器库
  const gunPick = (i, at) => { const r = R(i), pwG = g => S.gunFit(r, bestIt(r, g)?.u || 0, pl), now = heavy(S.gid(r)) ? S.sid(r) : S.gid(r), L = [...new Set(S.freeIt(q => !heavy(q.g) && clsOf(q.g) !== 'fire').map(q => q.g))].sort((a, b) => pwG(b) - pwG(a)).slice(0, 7), A = [now, ...L.filter(g => g !== now), ...(now === 'c96' ? [] : ['c96'])]; gp.innerHTML = `<header>${face(i)}<b>${r.n}</b></header>` + A.map(g => { const on = g === now, j = jobOf(g); return `<button data-g="${g}" data-t="gun:${g}" data-s="r" class="${on ? 'on' : ''}">${im(picOf(g))}<span><b>${nameOf(g)}</b><small>${j} ${lvOf(i, j)} 级　${kgOf(g)} 公斤　${on ? '已装备' : g === 'c96' ? '初始武器' : '备用 ' + S.freeIt(g).length}</small></span></button>`; }).join(''); gp.style.left = clamp(at - 60, 96, VW - 900) + 'px'; gp.classList.add('on'); $$('button', gp).forEach(b => b.onclick = e => { e.stopPropagation(); const g = b.dataset.g; if (g !== now) { const side = heavy(S.gid(r)) ? 1 : 0; if (g === 'c96') S.unequip(r, side); else S.equip(r, bestIt(r, g)?.u, side); } gp.classList.remove('on'); teamChanged(); }); };
  pop(gp, () => gp.classList.remove('on'), t => t.closest('.g'));
  const foodList = food => rewardEntries(food).map(([c, v]) => dishName(c) + ' ' + rewardQty(v));
  const kitTip = k => {
    if (k === 'food') {
      const list = foodList(S.foodPack(pack.kit.food || 0));
      return [KIT.food.n, KITD.food, '每份重量：' + +S.foodKg.toFixed(3) + ' 公斤', '先吃干粮，再从低档菜吃起', ...list].join('|');
    }
    return [KIT[k].n, KITD[k], '重量：' + KIT[k].kg + ' 公斤', ...Object.entries(unitC(k)).map(([q, v]) => `消耗：${GN[q]} ${v}`)].join('|');
  };
  const kit = $('.kit', tray);
  kit.innerHTML = Object.keys(KI).map(k => `<div class="kt" data-k="${k}">
    ${im(KI[k])}<b>${KIT[k].n}</b>
    <div class="c"><button data-d="-1" aria-label="减少${KIT[k].n}">−</button><span class="n"></span><button data-d="1" aria-label="增加${KIT[k].n}">+</button></div>
  </div>`).join('');
  const updateItem = el => {
    const k = el.dataset.k, n = pack.kit[k] || 0;
    el.classList.toggle('z', !n);
    $('img', el).dataset.t = 'txt:' + kitTip(k);
    $('.n', el).textContent = n;
    $('button[data-d="-1"]', el).disabled = !n;
  };
  kit.onclick = e => {
    const item = e.target.closest('.kt'), d = e.target.tagName === 'IMG' ? 1 : +e.target.dataset.d;
    if (!pack || !item || !d) return;
    const k = item.dataset.k, n = pack.kit[k] || 0, top = stk(k);
    if (d > 0 && n >= top) { shakeE(item); return toast(`${KIT[k].n}：材料不足`); }
    const step = k === 'food' ? Q().length : 1;
    pack.kit[k] = d > 0 ? Math.min(n + step, top) : Math.max(0, n - step);
    if (k !== 'food') pack.mine[k] = pack.kit[k];
    updateItem(item);
    updatePlan();
    if (k === 'food') rings();
  };
  const tr = () => { const T = Q(), n = T.length, boss = T.filter(m => m.job === 'lead').sort((a, b) => b.sc - a.sc)[0], cap = S.sqCap(), W = Math.min(122, ((LO ? Math.max(360, VW - 570) : 520)) / (n - 1 + (n < cap ? 1 : 0) || 1));
    $('.sq', tray).classList.toggle('den', n > 6); patch($('.sq', tray), T.map((m, k) => `<div class="mb" data-i="${m.id}" style="left:${k * W}px;width:${W}px;z-index:${20 - k};--h:${Math.round(tallOf(R(m.id)) * .5)}px">${bodyOf(m.id, .5, W / 2, 0, 'm', 1)}<div class="hd4">${JN[m.job] ? `<em>${m.job === 'lead' && m !== boss ? '侦察' : JN[m.job]}</em>` : ''}<button class="rm" data-i="${m.id}" data-t="txt:移出小队">×</button></div><button class="g" data-i="${m.id}" data-t="rat:${m.id}"><b>${m.n}</b><u>${nameOf(m.g)}</u></button></div>`).join('') + (n < cap ? `<button class="mb add" style="left:${n * W + 8}px;width:${Math.min(92, W * .8)}px" data-t="txt:添加队员">+</button>` : ''));
    const key = () => T.some(m => m.sc) ? T.some(m => m.job === 'med') ? T.some(m => m.job === 'eng') ? '步兵' : '工匠' : '医疗' : '侦察';
    $$('.rm', tray).forEach(b => b.onclick = () => out(+b.dataset.i)); $$('.mb[data-i]', tray).forEach(b => b.onpointerdown = e => lift(e, b)); $$('.g', tray).forEach((b, k) => b.onclick = () => gunPick(+b.dataset.i, 100 + k * W)); const ad = $('.add', tray); if (ad) ad.onclick = () => pickRat('添加队员', key(), i => { ids.push(i); teamChanged(); }, [...ids, ME]);
  };
  // 移出小队：点叉，或者把鼠提起来，松在编队面板上头那片
  const zone = $('.rmz', P.e), out = i => { if (ids.length < 2) return toast('至少需要 1 只'); hintOff(); ids = ids.filter(q => q !== i); teamChanged(); return 1; };
  const outsideTeam = y => y < VH - tray.offsetHeight - 4;
  const lift = (e, b) => { if (e.button || e.target.closest('.rm')) return; const id = +b.dataset.i, x0 = e.clientX, y0 = e.clientY, less = ids.length < 2; let g = null, r, over = 0; const mv = q => { if (!g) { if (Math.hypot(q.clientX - x0, q.clientY - y0) < 9) return; hintOff(); gp.classList.remove('on'); r = rc($('.m', b)); g = el('div', 'held', `<img src="${$('.m', b).src}" style="height:${r.h}px">`); st.append(g); b.classList.add('up'); document.body.classList.add('dragging'); zone.className = 'rmz on' + (less ? ' no' : ''); } const [x, y] = pt(q); g.style.transform = `translate(${x}px,${y}px)`; over = outsideTeam(y); zone.classList.toggle('lit', over); $('b', zone).textContent = less ? '至少需要 1 只' : over ? '松开移出小队' : '移出小队'; };
    const up = async q => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!g) return; document.body.classList.remove('dragging'); zone.className = 'rmz'; const eat = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 40); const [x, y] = pt(q), h = g.innerHTML; g.remove(); const a = { x: x - r.w / 2, y: y - 20, w: r.w, h: r.h }; if (outsideTeam(y) && !less && q.type === 'pointerup') { fly(h, a, { x: x - r.w / 2, y: y - 150, w: r.w * .5, h: r.h * .5 }, 240); out(id); toast(`${NM(id)} 移出小队`); } else { await fly(h, a, rc($('.m', b)), 200); b.classList.remove('up'); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
  const cartH = () => !S.cartOn('hand') ? '' : `<div class="opt ct">${Object.keys(CARTS).filter(k => S.cartOn(k)).map(k => `<button data-c="${k}" class="${pack.cart === k ? 'on' : ''}" data-t="txt:${CART[k].n}|负重：+${CART[k].kg} 公斤${CARTS[k].fuel ? `|汽油：${CARTS[k].fuel}` : ''}">${CART[k].n}</button>`).join('')}</div>`;
  const panel = $('.go', tray), haulPics = () => (trading() ? ['part'] : seen(pl).slice(0, 3).map(b => b[0])).map(k => im(PIC[k])).join('');
  // 每次打开编队时创建一次，连点补给时保留按钮、图标和上次的预测。
  const setupPlan = () => {
    panel.innerHTML = `<div class="r"><span>负重</span><span><b class="n weight"></b> / <span class="n limit"></span> 公斤</span></div>
      <div class="beam"><i class="tape"></i></div>${cartH()}
      ${trading() ? `<button class="bks"><span>卖出<b class="n g"></b></span><span>买入<b class="n s"></b></span><em>货单</em></button>` : `<div class="r"><span>停留</span><span class="step"><button data-s="-1">−</button><b><span class="n"></span> 夜</b><button data-s="1">+</button></span></div>
      <div class="opt">${Object.entries(SPIRIT).map(([k, v]) => `<button data-o="${k}" data-t="txt:${v.n}|${SPD[k]}">${v.n}</button>`).join('')}</div>`}
      <div class="r big_ risk" data-s="l"><span>评估</span><b></b></div>
      <div class="r big_ haul" data-s="l"><span>收获</span><span class="rh">${haulPics()}<b></b></span></div>
      <div class="r sm"><span>预计 <b class="n nights"></b> 夜</span><span class="room">可携带 <b class="n"></b> 公斤</span></div>
      <div class="bt"><button class="btn"></button><button class="b2">自动配置</button></div>`;
    $$('.step button', panel).forEach(b => b.onclick = () => {
      const stay = clamp(pack.stay + +b.dataset.s, 1, 5);
      if (stay === pack.stay) return;
      pack.stay = pack.mine.stay = stay; updatePlan(); rings();
    });
    $$('[data-o]', panel).forEach(b => b.onclick = () => {
      if (pack.spirit === b.dataset.o) return;
      pack.spirit = b.dataset.o; updatePlan();
    });
    $$('[data-c]', panel).forEach(b => b.onclick = () => {
      if (pack.cart === b.dataset.c) return;
      pack.cart = b.dataset.c; updatePlan(); rings();
    });
    $('.btn', panel).onclick = leave;
    const bks = $('.bks', panel); if (bks) bks.onclick = () => board.open(0);
    $('.b2', panel).onclick = () => {
      const team = S.sqAuto(S.sqCap(), 1, pl).filter(i => !(S.sqs[1 - si].st === 'out' && S.sqs[1 - si].ids.includes(i)));
      if (team.length) ids = team;
      autoPack();
    };
  };
  const setValue = (selector, value, color) => {
    const node = $(selector, panel);
    if (!node) return;
    if (node.textContent !== String(value)) node.textContent = value;
    if (color) node.style.color = color;
  };
  const kg = n => +n.toFixed(3);
  const updatePlan = now => {
    const trade = trading(), use = trade && S.tripCost(ord()); if (trade && (!pack.own || !pack.bk)) pack.bk = S.tradeAuto(Math.max(0, freeKg()), use); else if (trade) { pack.bk.use = use; S.bkTrim(pack.bk); } const bill = trade && S.bkSum(pack.bk);
    const team = Q(), weight = load(team, pack, S.foodKg) + (bill ? bill.kg : 0), limit = room(team, prm());
    const over = weight > limit, why = S.leaveWhy(ord()), beam = $('.beam', panel);
    const freight=S.freightKg(pl);
    beam.dataset.t=freight?'txt:铁路接运|载重 +'+freight+' 千克|'+(trade?'少走一夜':'往返各少走一夜'):'txt:载重';
    beam.dataset.rail=freight;
    const immediate = now || !tray.classList.contains('on') || beam.classList.contains('ov') !== over;
    setValue('.weight', kg(weight));
    setValue('.limit', kg(limit));
    setValue('.step .n', pack.stay);
    setValue('.room b', kg(Math.max(0, limit - weight)));
    beam.classList.toggle('ov', over);
    $('.tape', beam).style.setProperty('--p', Math.min(100, weight / (limit || 1) * 100) + '%');
    $$('[data-o]', panel).forEach(b => b.classList.toggle('on', pack.spirit === b.dataset.o));
    $$('[data-c]', panel).forEach(b => b.classList.toggle('on', pack.cart === b.dataset.c));
    $('.btn', panel).disabled = !!why;
    setValue('.btn', why && why !== '超重' ? why : '出发');

    const risk = $('.risk', panel), haul = $('.haul', panel);
    panel.classList.toggle('overload', over);
    setValue('.haul > span:first-child', over ? '需减重' : trade ? '合计' : '收获');
    if (trade) { setValue('.bks .g', num(bill.gain)); setValue('.bks .s', num(bill.spend)); }
    if (over) {
      delete risk.dataset.t; delete haul.dataset.t;
      setValue('.risk b', '超重', '#ff9d7d');
      setValue('.rh b', kg(weight - limit) + ' 公斤', '#ff9d7d');
    } else {
      risk.dataset.t = 'weak:1';
      if (trade) { delete haul.dataset.t; setValue('.rh b', (bill.net > 0 ? '+' : bill.net < 0 ? '−' : '') + num(Math.abs(bill.net)), bill.net < 0 ? '#ff9d7d' : '#c8dc8e'); } else haul.dataset.t = 'txt:预计收获|按地点、停留时间和可携带重量估计';
    }

    // 首次打开和跨过载重上限时立即更新。连续调配时合并模拟，结果算好后同帧替换三项。
    clearTimeout(eT);
    const current = pack;
    const predict = () => {
      if (pack !== current || !team.length) return;
      const g = guess(team, prm(), 200);
      setValue('.nights', Math.round(g.nights));
      if (over) return;
      if (trade) { const u = sureOf(g); setValue('.risk b', SURE[u], ['#ff9d7d', '#ff9d7d', '#f0c46a', '#e6dc9a', '#c8dc8e'][u]); return; }
      g.rich *= .25 + .75 * S.stockOf(pl);
      const u = sureOf(g), h = richOf(g, S.sqCap());
      setValue('.risk b', SURE[u], ['#ff9d7d', '#ff9d7d', '#f0c46a', '#e6dc9a', '#c8dc8e'][u]);
      setValue('.rh b', RICH[h], ['#cfc8b4', '#e6dc9a', '#f5c56a', '#ffb347'][h]);
    };
    if (immediate) predict(); else eT = setTimeout(predict, 60);
  };
  const leave = () => { if (trading()) { pack.bk.use = S.tripCost(ord()); S.bkTrim(pack.bk); } const o = { i: si, ids: [...ids], pl, stay: pack.stay, spirit: pack.spirit, cart: pack.cart, ...trading() && { bk: pack.bk }, kit: Object.fromEntries(Object.entries(pack.kit).filter(q => q[1] > 0)) }, w = S.leave(o); if (w) return toast(w); own(); toast(`小队出发，目的地：${S.nameP(pl)}`); tray.classList.remove('on'); pack = draft[si] = null; pl = ''; $('.mp', P.e).style.transform = ''; tabs(); refresh(); watch(); };
  /* ---- 日志：一根线从出发连到回家。换了行动点上是图标，正在等的那截是虚线，收获、伤亡、技能在那件事底下一行 ----
     看到第几条记在这一趟身上（own.seen，跟着存档走）：看过的直接摆好，没看过的一条条往外写 */
  const box = $('.tx', jr), gap = h => 12 + Math.min(32, h * 4.5), tales = new WeakMap(), log = { k: '', n: 0, goal: 0, M: [], G: null, own: null, end: null };
  const tale = q => { const G = q.G, sig = [G.acts.length, G.log.length, G.acts[G.acts.length - 1].h].join(); let b = tales.get(G); if (b?.sig !== sig) tales.set(G, b = { sig, M: tell(G, q.pl, keyOf(q.i, q.c0, G.t0)) }); return b.M; };
  const keyOf = (i, c0, t0) => (c0 || 0) * 24 + i * 977 + Math.round((t0 || 0) * 9973) + 3;
  const chips = (o, G) => { const by = n => G.team.find(m => m.n === n)?.id, f = n => { const r = R(by(n)) || S.rats.find(r => r.n === n) || S.lostL.find(q => q.r.n === n)?.r; return r ? face(r) : ''; }; return (o.sk ? `<span class="sk">${f(o.w)}${im(SKN[o.sk][1])}<b>${SKN[o.sk][0]}</b></span>` : '') + (o.g || []).map(([k, n]) => `<span class="${n < 0 ? 'r' : o.rare ? 'y' : 'g'}" data-t="res:${k}">${im(PIC[k])}${n < 0 ? '−' : '+'}${num(Math.abs(n))}</span>`).join('') + (o.gun ? `<span class="y">${o.gun[1] === 'bp' ? im('i_roll') : ''}${(HV[o.gun[0]] || HV.light)[0]}　${{ bp: '图纸', whole: '完好', broke: '损坏' }[o.gun[1]]}</span>` : '') + (o.it ? `<span class="y" data-t="gun:${o.it[1]}">${im(o.it[0] === 'bp' ? 'i_roll' : picOf(o.it[1]))}${nameOf(o.it[1])}</span>` : '') + (o.kill ? `<span class="r">${im('i_skull')}击倒 ${o.kill}</span>` : '') + (o.hurt ? `<span class="r">${f(o.hurt)}${o.hurt}受伤</span>` : '') + (o.lost ? `<span class="r">${f(o.lost)}${o.lost}走散</span>` : '') + (o.post ? `<button class="y" data-post="${o.post}">${/^(railgun|siege)$/.test(o.post) ? im('i_comp') : im('g_' + POSTS[o.post].id)}发现：${foundName(o.post)}</button>` : '') + (o.clue ? `<span class="cl">${inkPic(o.clue)}${o.of ? f(o.of) + '发现线索' : ''}</span>` : '') + (o.back ? o.back.map(n => `<span class="g">${f(n)}${n}归队</span>`).join('') : ''); };
  const put = nw => {
    const { M, G } = log, i = log.n++, m = M[i], p = M[i - 1], c = clockOf(G, m.t), old = box.lastElementChild, cls = nw ? ' new' : ''; if (old) { old.classList.remove('cur', 'new'); old.classList.toggle('set', !!nw); old.style.setProperty('--g', gap(m.t - p.t) + 'px'); }
    if (m.p !== p?.p) { box.append(el('h4', cls + (nw ? ' up' : ''), `${m.p}<i></i>${inkPic('s_' + m.art)}`)); }
    if (!p || clockOf(G, p.t).d !== c.d) box.append(el('div', 'dy' + cls, `<b>${c.d}</b>`));
    const icon = m.a !== 'home' && (!p || p.n !== m.n && (p.a !== m.a || p.p !== m.p)), got = m.o ? chips(m.o, G) : '', e = el('article', `cur${cls} ${m.c || ''}`, `<time>${c.c}</time><i class="nod${icon ? ' k ' + m.a : ''}"></i>${m.x}${got ? `<div class="got">${got}</div>` : ''}`); e.style.setProperty('--g', '40px'); box.append(e);
  };
  const heads = h => { const t = clockOf(log.G, h), s = $('h3 small', jr), x = t.d + ' ' + t.c; if (s && s.textContent !== x) s.textContent = x; };
  const supply = h => { const v = log.G.sup?.findLast(s => s[0] <= h + 1e-6), k = v ? v.join() : ''; if (log.sk === k) return; log.sk = k; $('.sup', jr).classList.toggle('no', !v); if (v) $$('.sup em', jr).forEach((e, i) => [...e.children].forEach((u, j) => u.firstChild.style.setProperty('--c', 100 - 100 * clamp(v[i + 1] * 5 - j, 0, 1) + '%'))); };
  // 只跟着正在看末尾的往下滚
  const add = (n, nw) => { const follow = box.scrollHeight - box.clientHeight - box.scrollTop < 30; while (log.n < n) put(nw); if (!(log.own.seen >= log.n)) log.own.seen = log.n; const m = log.M[log.n - 1]; if (m) supply(m.t); if (follow || !nw) box.scrollTop = 1e6; };
  const halt = () => { clearTimeout(P.tm); P.tm = 0; hop = null; jr.classList.remove('run'); };
  // 摆到第 goal 条。slow：没看过的一条条写，写完叫 end
  const read = (k, G, own, M, goal, title, slow, end) => {
    if (log.k !== k || log.G !== G) { halt(); box.replaceChildren(); Object.assign(log, { k, n: 0, sk: null }); }
    Object.assign(log, { G, own, M, goal, end }); const h = `${title}<small></small>`; if (log.title !== h) { log.title = h; $('h3', jr).innerHTML = h; } jr.classList.add('on');
    const old = slow ? Math.min(own.seen || 0, goal) : goal; if (log.n < old) add(old); if (log.n) heads(M[log.n - 1].t);
    const done = () => { halt(); log.end?.(); }; if (log.n >= goal) return done(); if (P.tm) return;
    jr.classList.add('run'); hop = () => { add(log.goal); box.scrollTop = 1e6; done(); };
    const nx = () => { P.tm = 0; if (!jr.classList.contains('on')) return halt(); add(log.n + 1, 1); heads(log.M[log.n - 1].t); if (log.n >= log.goal) return done(); P.tm = setTimeout(nx, 620); }; P.tm = setTimeout(nx, 160);
  };
  // 还在外面：走到哪儿说到哪儿
  const recall = $('.recall', jr);
  recall.onclick = () => { if (!S.recall(si)) return; tabs(); watch(); toast('小队已掉头'); };
  const past = (M, h) => { let n = 0; while (n < M.length && M[n].t <= h) n++; return n; };
  const watch = () => { const q = q_(); if (q.st !== 'out') return; note.classList.remove('on'); tray.classList.remove('on'); endb.classList.remove('on'); pack = null; const h = S.sqGo(q), M = tale(q);
    recall.hidden = S.sqBack(q) || !q.G.p; $('.skip', jr).textContent = '收起'; $('.skip', jr).onclick = rst; read(`${si}:${q.c0}:${q.t0}`, q.G, q, M, Math.max(1, past(M, h)), nq(q), 1); rings(); field.wake(); };
  const endOf = G => G.trade && G.end === 'ok' ? '交易完成' : END[G.end];
  const END = { recall: '已召回', lost: '队员失踪', break: '撤退', early: '提前返回', ok: '探索完成' };
  // 日志一条条往外写的时候，点日志窗口里哪儿都跳过（12-30 她：“是点击日志窗口”）
  jr.addEventListener('click', e => { const g = e.target.closest('[data-post]'); if (g) { cue('click'); return signals.show(g.dataset.post); } if (hop && jr.classList.contains('run') && !e.target.closest('button')) { cue('click'); hop(); } });
  // 做买卖的那趟：卖了什么写一行，买回来的和零件跟别的收获一样摆出来
  const tradeSlip = T => `<p class="sold">${T.ok ? T.sold.length ? '卖出　' + T.sold.map(([k, n]) => `${tradeName(k)} ${num(n)}`).join('　') : '' : '未成交，货物已带回'}${T.keep < .995 ? `<em>路上丢失 ${Math.round((1 - T.keep) * 10) || 1} 成货物</em>` : ''}</p>`;
  const tradeGot = T => (T.part ? `<div data-t="res:part" class="${T.part < 0 ? 'neg' : ''}">${im('i_part')}零件<b class="n"> ${T.part < 0 ? '−' : '+'}${num(Math.abs(T.part))}</b></div>` : '') + Object.entries(T.got).filter(([, n]) => n > 1e-8).map(([k, n]) => `<div data-t="ware:${k}">${im(tradeIcon(k))}${tradeName(k)}<b class="n"> ${k === 'core' ? `${n} 夜` : rewardQty(n)}</b></div>`).join('') + (T.it ? `<div class="hv rr ${T.it[0] === 'bp' ? 'plan' : ''}" data-t="gun:${T.it[1]}">${im(picOf(T.it[1]))}<span>${nameOf(T.it[1])}</span><small>${T.it[0] === 'bp' ? '图纸' : '完好'}</small></div>` : '');
  const report = () => { const G = q_().res; if (!G) return; recall.hidden = true; note.classList.remove('on'); tray.classList.remove('on'); const T = tripOf(G), M = [...tell(T, G.pl, keyOf(si, G.c0, T.t0))], at = M[M.length - 1] || { p: '回家路上', art: 'home' }, returned = foodList(G.returned), say = (x, c) => M.push({ t: T.H, x, c, p: at.p, art: at.art, a: 'home', n: 1e6 });
    say({ ok: '都回来了。', recall: '小队按命令回营了。', early: G.trade ? '没走到铁桥就回来了，货都带了回来。' : '没搜完就回来了。', break: '跑回来了，丢了些东西。', lost: `回来了，少了${G.lost || '一只'}。` }[G.end], G.end === 'lost' || G.end === 'break' ? 'bad' : 'gd');
    for (const x of [...G.reports || [], ...G.find?.notes || []]) say(x, 'gd');
    const signal=G.log.find(e=>e.k==='post'&&!e.dup)?.post || G.reports?.length && Object.keys(POSTS).find(k=>POSTS[k].pl===G.pl);
    if (G.hens) say(`谷仓后头还有${G.hens > 1 ? '两只' : '一只'}母鸡，装进背包带走，叫了一路。`, 'gd');
    if (returned.length) say('剩下的口粮：' + returned.join('、') + '。', '');
    const L = rewardEntries(G.got).sort((a, b) => b[1] - a[1]), big = rewardEntries(G.big);
    const bad = G.bad.map(b => b[0]).filter(n => n !== G.lost);
    const supportHits=G.log.reduce((n,e)=>n+(e.k==='relief'?e.hits||0:0),0);
    const card = () => {
      endb.innerHTML = `<h3>${endOf(G)}<small>${G.nights} 夜${G.kill > 0 ? `　${supportHits?'小队':''}击杀 ${G.kill}` : ''}${supportHits?'　支援击杀 '+supportHits:''}${bad.length ? `　受伤 ${bad.join('、')}` : ''}${G.clue ? `　线索：${S.nameP(G.clue)}` : ''}</small></h3>${G.trade ? tradeSlip(G.trade) : ''}<div class="ld">${G.trade ? tradeGot(G.trade) : ''}${L.map(([k, n]) => `<div data-t="res:${k}">${im(PIC[k])}${GN[k]}<b class="n"> ${rewardQty(n)}</b></div>`).join('')}${big.map(([k, n]) => `<div class="hv rr" data-t="res:${k}">${im(PIC[k])}<span>${GN[k]}<b class="n"> ${rewardQty(n)}</b></span><small>大批</small></div>`).join('')}${findCards(G)}${G.hens ? `<div class="hv" data-t="txt:母鸡|每日鸡蛋 +1">${im('f_egg')}母鸡<b class="n"> ×${G.hens}</b></div>` : ''}${G.who.map(([id, n, t]) => `<div class="hv ${t === 'sci' || t === 'doc' || t === 'wild' ? 'rr' : ''}" data-t="rat:${id}">${face(id)}${n}<small>${{ sci: '科学家', doc: '医生', back: '归队', wild: '归队' }[t] || (S.visitor(id) ? '访客' : '归队')}</small>${S.visitor(id) ? '<small class="ask">篝火处可招募</small>' : ''}</div>`).join('')}${G.trade || G.find?.credit || L.length || big.length || G.hv.length || G.who.length || G.hens ? '' : '<div style="font-size:19px;align-self:center">没有获得物资</div>'}</div><div style="display:flex;gap:26px;align-items:center"><button class="btn">确定</button>${q_().st === 'home' ? '<button class="b2">再次出发</button>' : ''}</div>`;
      endb.classList.add('on'); const [a, b] = $$('button', endb), done = () => { const q = q_(); q.res = q.resQ?.shift() || null; tabs(); }; a.onclick = () => { done(); rst(); }; if (b) b.onclick = () => { done(); endb.classList.remove('on'); jr.classList.remove('on'); pl = G.pl; prep(); };
      if (signal) {
        const take=el('button','b2 find-line','地图');
        a.after(take);
        take.onclick=()=>{done();signals.show(signal)};
      }
    };
    const skip = $('.skip', jr); endb.classList.remove('on'); skip.textContent = '跳过'; skip.onclick = () => hop ? hop() : rst();
    read(`${si}:${G.c0}:${T.t0}`, T, G, M, M.length, nq(q_()), 1, () => { log.end = null; skip.textContent = '收起'; skip.onclick = rst; card(); }); };
  // 改版以前回来还没看的那份战报，照夜数摊开
  const trips = new WeakMap(), tripOf = G => { let T = trips.get(G); if (!T) { const rail = Array.isArray(G.rail) ? G.rail : 0; trips.set(G, T = G.trip ? { ...G.trip, log: G.log } : adopt({ nights: G.nights, log: G.log, turn: rail ? rail[1] : undefined, outbound: rail ? rail[0] : 1, rail: +!!rail, team: (G.team || []).map(t => Array.isArray(t) ? { id: t[0], n: t[1] } : t) }, 0)); } return T; };
  const along = (Pt, u) => { const D = [0]; for (let i = 1; i < Pt.length; i++) D.push(D[i - 1] + Math.hypot(Pt[i][0] - Pt[i - 1][0], Pt[i][1] - Pt[i - 1][1])); const d = clamp(u, 0, 1) * D[D.length - 1]; let i = D.findIndex(v => v >= d); if (i < 1) i = 1; const t = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return [Pt[i - 1][0] + (Pt[i][0] - Pt[i - 1][0]) * t, Pt[i - 1][1] + (Pt[i][1] - Pt[i - 1][1]) * t]; };
  // 地图上的小队：画布画，这儿只管点得着、悬停，看日志时把纸往左挪，别让日志盖住他们
  const mp = $('.mp', P.e); let sx = 0, sT = 0, pk_ = 0;
  const hits = () => { const B = $('.sqds', P.e), L = S.sqs.filter(q => q.st === 'out'), h = L.map(q => `<button class="sqd" data-i="${q.i}" data-t="txt:小队${S.sqMax > 1 ? ' ' + (q.i + 1) : ''}|目的地：${nq(q)}|成员：${q.ids.length}"><i></i><i></i></button>`).join(''); if (B.was !== h) { patch(B, B.was = h); $$('.sqd', B).forEach(b => { b.onclick = () => { si = +b.dataset.i; tabs(); watch(); }; }); } field.wake(); }, toks = hits;
  const moved = (q, c, h, dt) => {
    const now = performance.now(), M = tale(q); let n = c.ct ?? past(M, h), nw = n; while (nw < M.length && M[nw].t <= h) nw++; c.ct = nw;
    for (let i = n; i < nw; i++) { const { o, who } = M[i]; if (h - M[i].t > 1.5) continue; if (o?.sk) c.tell({ sk: SKN[o.sk][0], pic: SKN[o.sk][1], w: o.w }); if (o?.clue && o.of) c.tell({ clue: o.clue, w: who }); o?.back?.forEach((n, j) => c.tell({ back: 1, w: n, late: .6 + j * .5 })); (o?.g || []).filter(g => g[1] > 0).forEach(([k], j) => c.tell({ pic: PIC[k], w: who, late: j * .3 })); }
    const mine = q.i === si && jr.classList.contains('on') && log.G === q.G;
    if (mine && (nw > log.goal || now - sT > 250)) { sT = now; log.M = M; const g_ = Math.max(1, nw); if (g_ > log.goal) { log.goal = g_; if (!P.tm) add(g_, 1); } if (!P.tm) { heads(h); supply(h); const e = box.lastElementChild; if (e && log.n) { const f = box.scrollHeight - box.clientHeight - box.scrollTop < 30; e.style.setProperty('--g', Math.max(40, gap(h - M[log.n - 1].t)) + 'px'); if (f) box.scrollTop = 1e6; } } recall.hidden = S.sqBack(q) || !q.G.p; }
    if (q.i === si) { const [MX, , m] = scale(), want = mine && !pack ? Math.min(0, VW - jr.offsetWidth - (LO ? 90 : 250) - X0 - c.mid[0] * m) / MX : 0; sx += (want - sx) * (1 - Math.exp(-dt * 4)); if (Math.abs(sx - want) < .3) sx = want; mp.style.translate = sx ? sx.toFixed(1) + 'px 0' : ''; }
    if (now - (c.hitT || 0) > 200) { c.hitT = now; look(); const b = $(`.sqd[data-i="${q.i}"]`, P.e); if (b) { const [MX, MY, m] = scale(), box_ = (e, x, y, w, h) => { e.style.cssText = `left:${(x * m / MX).toFixed(1)}px;top:${(y * m / MY).toFixed(1)}px;width:${(w * m / MX).toFixed(1)}px;height:${(h * m / MY).toFixed(1)}px`; }; box_(b.children[0], c.B.x - 22, c.B.y - 18, c.B.w + 34, 36); box_(b.children[1], c.mid[0] - 62, c.mid[1] - 34, c.road ? 124 : 0, 66); } }
  };
  const scale = () => [MX, MY, Math.max(Math.min(MX, MY), LO ? .78 : 0)], ACT = { camp: '过夜', hide: '绕开一群', look: '看看动静', fight: '交火', heal: '包扎', deal: '做买卖' };
  const field = fieldMap({ box: mp, scale, moved, route: q => route(q.pl, byRail(q)), spot: k => XY(AT[k]), dim: () => !pack && !note.classList.contains('on'), nameKey: () => pk_ + '|' + MX + '|' + MY,
    names: () => $$('.pin', P.e).flatMap(p => { const x = parseFloat(p.style.left), y = parseFloat(p.style.top), b = $('b', p), a = p.offsetWidth / 2, c = p.offsetHeight / 2; return [[x, y, -32, -32, 64, 64, 1], ...b ? [[x, y, b.offsetLeft - a, b.offsetTop - c, b.offsetWidth, b.offsetHeight, 3]] : [], ...$$('.lo_', p).map(b => [x, y, b.offsetLeft - a, b.offsetTop - c, b.offsetWidth, b.offsetHeight, 2])]; }),
    name: (q, e) => e.trace ? '看看情况' : e.a === 'walk' ? e.back ? '返程中' : S.kn[q.pl] > 0 || PLACE[q.pl].trade ? '去' + PLACE[q.pl].n : '探路' : e.a === 'camp' && e.open ? '等天亮' : e.a === 'find' || e.a === 'climb' ? e.p ? '搜' + e.p : '搜寻' : ACT[e.a] });
  const signals=mapSignals(P,Object.assign(k=>XY(AT[k]),{at:XY,has:k=>!!AT[k]}),()=>{if(!pack||LO)rst()},route,(k,u,rail)=>along(route(k,rail),u));
  P.sized = () => {
    if (pl && note.classList.contains('on')) placeNote();
    if (pack && pl) {
      const mp = $('.mp', P.e);
      mp.style.transition = 'none';
      positionTray();
      void mp.offsetHeight;
      mp.style.transition = '';
    }
    signals.position();
  };
  // 买卖页。底下“长期买卖”那档的自动开关就是左上角小队的手动、自动
  const board = tradeBoard(P, {
    pack: () => pack && trading() ? pack : null, free: freeKg, why: () => S.leaveWhy(ord()), go: () => leave(), team: () => { if (!pack) prep(); },
    changed: () => { if (!pack) return; pack.own = 1; updatePlan(); },
    auto: box => {
      const q = S.sqs.slice(0, S.sqMax).find(q => q.pl === 'bridge') , bar = q ? S.autoBar(q) : '需要先手动交易一次', key = [q?.i, q?.auto, bar, q && S.autoWait(q), q?.st].join();
      if (box.dataset.k === key) return; box.dataset.k = key; patch(box, `<button class="${q?.auto ? '' : 'off'} ${bar ? 'bar' : ''}"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><span>${S.sqMax > 1 && q ? `小队 ${q.i + 1}　` : "小队"}自动往返<b>${bar || (q.auto ? q.st === 'out' ? '进行中' : S.autoWait(q) || '休整中' : '已关闭')}</b></span></button>`);
      $('button', box).onclick = e => { if (bar) { shakeE(e.currentTarget); return toast(bar); } const w = S.setAuto(q.i, !q.auto); if (w) { shakeE(e.currentTarget); return toast(w); } cue('click'); board.draw(); upd(); };
    },
  });
  P.trade = m => board.open(m);
  const rst = () => { signals.close(); board.close(); halt(); pl = ''; drop(); [note, tray, jr, endb, gp].forEach(e => e.classList.remove('on')); $('.mp', P.e).style.transform = ''; $$('.pin', P.e).forEach(p => p.classList.remove('on')); rings(); toks(); };
  const sg = () => [S.freightKg(pl),Object.values(S.posts).join(),Object.keys(S.plans).join(),S.relays.identified,S.inv.length,S.sup.rocket,S.sup.air,S.jobs.filter(j=>j.k==='restore').map(j=>j.id).join(),S.cyc, S.sqs.map(q => q.st + !!q.res + q.auto + q.halt + (q.auto && q.st === 'home' ? S.autoWait(q) : q.st === 'out' ? status(q) : '')).join(), S.placeN, Object.keys(AT).map(k => S.strayAt(k).length).join(''), S.mk.on, S.mk.big?.k, S.mk.big?.got, S.clueAt(), S.lostL.length ? Object.keys(PLACE).map(k => S.strayAt(k).map(r => r.id)).join() : ''].join('|'), upd = () => { sig = sg(); tabs(); pins(); signals.pins(); pk_++; toks(); rings(); }, tick = () => { look(); signals.update(); if(pack&&pl&&Number($('.beam',panel).dataset.rail)!==S.freightKg(pl))trading()?autoPack(1):updatePlan(); if (sg() !== sig) { upd(); if (jr.classList.contains('on') && q_().st === 'out' && !q_().res) watch(); else if (jr.classList.contains('on') && q_().res && !endb.classList.contains('on')) reportR(); else if (jr.classList.contains('on') && q_().st !== 'out' && !q_().res) rst(); } };
  P.in = () => { si = clamp(si, 0, Math.max(0, S.sqMax - 1)); const r = S.sqs.findIndex(q => q.res); if (r >= 0) si = r; $('.sqds', P.e).was = null; SEEN(); ready = 0; upd(); clearInterval(tm); tm = setInterval(tick, 1000); field.start(); clearTimeout(revT); settle = 0; if (!due()) { ready = 1; if (r >= 0) report(); return; } const go_ = () => { if (!fogB) return revT = setTimeout(go_, 120); ready = 1; revT = setTimeout(show, look(1) + 200); }; revT = setTimeout(go_, 550); }; P.prepare = loadInk; P.out = () => { clearInterval(tm); clearTimeout(revT); ready = 0; unlook(); rst(); field.stop(); sx = 0; mp.style.translate = ''; }; P.spot = k => { const p = $(`.pin[data-k="${k}"]`, P.e); toast('未发现，先探索附近地点'); if (p) p.animate([{ scale: 1 }, { scale: 1.5 }, { scale: 1 }], { duration: 520, iterations: 3 }); }; P.open = open; P.prep = prep;
};
