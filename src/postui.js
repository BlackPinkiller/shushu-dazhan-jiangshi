// 营地整页里的三页：菜园、后勤岗位、天气。并进 campui.js 的 Base 里用；天气的小图标别处也用
import { fmt } from './sim.js';
import { FOOD, CROP, FIT, PLOTMAX, HARN, COMPMAX } from './farm.js'; import { GARDEN_N, STAGE } from './camp.js';
import { POST, POST_N, PLV, needP } from './post.js'; import { BUILD, GLASS, GROWN } from './build.js';
import { SEASON, WX, SLEN, WIN, RODX, seasonOf, sdayOf } from './weather.js';
import { Base, food } from './campui.js'; import { face } from './face.js'; import { snd } from './audio.js'; import { Road } from './road.js';
import { PPROP, PROPS } from './life.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, btn = (c, h, f) => { const b = el('button', c, h); b.onclick = f; return b; };
// 天气图标
const CL = c => `<path d="M7.4 16.6a4.7 4.7 0 0 1 .5-9.3A6.3 6.3 0 0 1 20 8.6a4.1 4.1 0 0 1-.5 8Z" fill="${c}"/>`, LN = (c, L, w = 1.9) => `<g stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none">${L.map(q => `<path d="${q}"/>`).join('')}</g>`;
const ICO = { sun: LN('#e8a23c', ['M13 1.6v3M13 21.4v3M1.6 13h3M21.4 13h3M4.9 4.9l2 2M19.1 19.1l2 2M4.9 21.1l2-2M19.1 6.9l2-2'], 2.3) + '<circle cx="13" cy="13" r="5.6" fill="#ffd27a"/>', rain: CL('#aeb6bd') + LN('#7fb0d6', ['M9 19.4l-1.4 4', 'M14 19.4l-1.4 4', 'M19 19.4l-1.4 4']), storm: CL('#7c858e') + LN('#7fb0d6', ['M7.6 18.8l-2.6 4.6', 'M12 18.8l-2.6 4.6', 'M16.4 18.8l-2.6 4.6', 'M20.8 18.8l-2.6 4.6']), bolt: CL('#8f98a1') + '<path d="M14.6 14.2 9.8 20h3.2l-1.6 5 5.6-6.6h-3.3l2-4.2Z" fill="#ffd75e"/>', snow: CL('#c3cad0') + '<g fill="#f2f6fa"><circle cx="8.4" cy="20" r="1.4"/><circle cx="13.2" cy="22.8" r="1.4"/><circle cx="18" cy="20" r="1.4"/></g>' };
export const wicon = (k, w = 26) => `<svg class="wi" viewBox="0 0 26 26" width="${w}" height="${w}">${ICO[k]}</svg>`, SCOL = ['#7fa04c', '#c9962f', '#b8672e', '#6f8ba3'];
const day = i => i === 0 ? '今天' : i === 1 ? '明天' : i === 2 ? '后天' : `${i} 天后`;
let plot = -1, S = null; export const setS = s => { S = s; };
const redo = () => Base.draw(), done = ok => { ok ? snd.buy(true) : snd.no(); if (ok) redo(); };
// 一样能造的：名字、说明、右边一个价钱
const bcard = id => { const B = BUILD[id], n = S.bN(id), m = S.bMax(id), w = S.bWhy(id), c = S.bCost(id), full = n >= m, d = el('div', 'blt' + (n ? ' ok' : ''), `<span><b>${B.n}${m > 1 ? `<small>${n} / ${m}</small>` : ''}</b><i>${B.d}</i></span>`); d.append(btn(full ? 'dn' : !w && S.money >= c ? 'can' : '', full ? '已建造' : w || `${fmt(c)} 零件`, () => { if (!full) done(S.build(id)); })); return d; };
export const Pages = {
  reset() { plot = -1; },
  // ---- 菜园 ----
  farm(b, sd) {
    const C = S.camp, s = S.season, n = C.plots.length; if (!S.gardenOn) { b.append(el('p', 'none', `第 ${GARDEN_N} 夜解锁`)); return; }
    b.append(this.crew('farm')); const h = el('h2', '', `菜地<small>${n} / ${PLOTMAX} 块，成熟后自动收获并重新种植</small>`); if (C.b.comp) h.append(btn('sw2' + (C.autoF ? ' on' : ''), C.autoF ? '自动施肥' : '手动施肥', () => { C.autoF = C.autoF ? 0 : 1; if (C.autoF) C.plots.forEach((_, i) => S.dung(i)); snd.buy(); redo(); })); b.append(h);
    const g = el('div', 'pg2'); C.plots.forEach((p, i) => { const T = S.cropT(p.c), k = T - p.t, f = S.fitOf(p.c, i), q = btn('plot' + (plot === i ? ' sel' : '') + (S.inGlass(i) ? ' gls' : ''), `${food(p.c, 44)}<b>${FOOD[p.c]}</b><i>${k <= 1 ? '明早成熟' : `还需 ${k} 夜`}</i><em>${f === 2 ? '<s class="hi">丰收</s>' : ''}${p.f ? '<s>已施肥</s>' : ''}${p.br ? '<s class="lo">受损</s>' : ''}</em><u style="width:${(p.t + .4) / T * 100}%"></u>`, () => { plot = plot === i ? -1 : i; redo(); }); if (p.w) q.title = `能种的季节自动换回${FOOD[p.w]}`; g.append(q); });
    const pc = S.plotCost(); if (pc < 1e90) g.append(btn('plot add' + (S.money >= pc ? ' can' : ''), `<b>＋ 开垦</b><i>${fmt(pc)} 零件</i>`, () => done(S.buyPlot()))); b.append(g);
    { const r = el('div', 'fbs'); r.append(btn('more', `全部改种${SEASON[s].n}季作物`, () => { let k = 0; C.plots.forEach((p, i) => { if (S.fitOf(p.c, i) < 2) { const c = S.pickCrop(i); if (S.fitOf(c, i) > S.fitOf(p.c, i) && S.plant(i, c)) k++; } }); done(k > 0); })); if (C.b.comp) r.append(el('span', '', `肥料 ${Math.floor(C.comp)} / ${COMPMAX} 份，每份让一块地收获 +30%`)); b.append(r); }
    if (plot >= 0 && C.plots[plot]) { const P = C.plots[plot], w = el('div', 'seed'); w.append(el('h4', '', `第 ${plot + 1} 块地${S.inGlass(plot) ? '（温室）' : ''}种什么`)); for (const c in CROP) { const own = C.seed.includes(c), f = S.fitOf(c, plot); w.append(btn('sd' + (P.c === c ? ' on' : own && f ? '' : ' no'), `${food(c, 36)}<span><b>${FOOD[c]}${own && f === 2 ? '<small class="hi">丰收</small>' : ''}</b><i>${!own ? '需要小分队带回种子' : f ? `${S.cropT(c)} 夜成熟，收获约 ${Math.round(S.yieldOf(c, plot, P.f))} 份` : `${SEASON[s].n}季不长`}</i><i>${CROP[c].d}</i></span>`, () => { if (S.plant(plot, c)) { snd.buy(); redo(); } else snd.no(); })); } if (C.b.comp && !P.f) w.append(btn('more' + (C.comp >= 1 ? '' : ' off'), '施肥', () => done(S.dung(plot)))); b.append(w); }
    // 种植表
    b.append(el('h2', '', '作物<small>同一种作物收获 5 次培育良种 1 级，最多 3 级，每级收获 +20%</small>')); const t = el('div', 'ctb'); t.append(el('div', 'hd', `<b></b>${SEASON.map((q, i) => `<i${i === s ? ' class="on"' : ''}>${q.n}</i>`).join('')}<b>良种</b>`));
    for (const c in CROP) { const own = C.seed.includes(c), v = S.seedLv(c), k = (C.har[c] || 0) % HARN; t.append(el('div', own ? '' : 'no', `<b>${food(c, 28)}${FOOD[c]}</b>${CROP[c].s.map((q, i) => `<i class="f${q}${i === s ? ' on' : ''}">${FIT[q]}</i>`).join('')}<b>${!own ? '无种子' : v ? `${v} 级` : `${k} / ${HARN}`}</b>`)); } b.append(t);
    // 右边
    sd.append(el('h2', '', `${SEASON[s].n}季<small>第 ${sdayOf(S.night)} / ${SLEN} 夜</small>`), el('p', 'n2', SEASON[s].fx.filter(q => q[0] === '菜园' || q[0] === '果树').map(q => q[1]).join('；') + `。之后是${SEASON[seasonOf(S.night + SLEN)].n}季。`));
    { const L = S.farmLog || {}, o = []; if (L.br) o.push(`暴风雨损坏 ${L.br} 块地，已重新种下`); if (L.sw) o.push(`换季，${L.sw} 块地改种当季作物`); if (L.up) o.push(`${L.up.map(c => FOOD[c]).join('、')}良种升级`); if (L.flour) o.push(`磨坊产出面粉 ${L.flour} 份`); if (L.ration) o.push(`熏房产出干粮 ${L.ration} 份`); if (o.length) sd.append(el('h2', 'mt', '今天早上'), el('p', 'n2', o.join('；') + '。')); }
    sd.append(el('h2', 'mt', '建造')); for (const id in BUILD) if (BUILD[id].g === 'farm') sd.append(bcard(id));
    if (C.tree.length) sd.append(el('p', 'n2', C.tree.map(t => { const a = S.treeSt(t); return `${FOOD[t.k]}树${a === 0 ? `还需 ${GROWN - (S.night - t.n)} 夜长成` : a === 2 ? '已结果，每天收 2 份' : '已长成，秋天结果'}`; }).join('；') + '。'));
    sd.append(el('h2', 'mt', '鸡舍'), el('p', 'n2', C.hens ? `${C.hens} 只鸡，每天产蛋约 ${Math.max(1, Math.round(C.hens * .7))} 个` : '小分队带回活鸡后开放')); sd.append(btn('sell', '查看菜园', () => { Base.close(); Road.to(-1290); }));
  },
  // ---- 后勤岗位 ----
  post(b, sd) {
    const h = el('h2', '', `岗位<small>后勤空闲 ${S.bench().filter(r => !r.core && !r.job?.startsWith('p_') && !['cook', 'farm', 'nurse', 'doc'].includes(r.job)).length} 只</small>`); h.append(btn('sw2' + (S.autoP ? ' on' : ''), S.autoP ? '自动安排' : '手动安排', () => { S.setAutoP(!S.autoP); snd.buy(); redo(); })); b.append(h, el('p', 'ht', S.autoP ? '每天早上把多余的后勤鼠鼠分配到岗位，换班和小分队的人手会优先留出。' : '点击头像返回后勤，点击 ＋ 分配。'));
    const g = el('div', 'pos'); for (const k in POST) {
      const P = POST[k], op = S.pOpen(k), lv = S.postLv(k), e = S.postE(k), L = op ? S.crew('p_' + k) : [], c = S.postCost(k), nd = needP(lv), w = el('div', 'po' + (op ? e ? ' ok' : '' : ' no'), `<div class="p1"><b>${P.n}</b><s>${op ? `${lv} 级` : `第 ${P.at} 夜解锁`}</s></div><p>${P.d}，影响${P.u}</p>`);
      if (op) { w.append(el('div', 'p2', e ? `${P.fx[e - 1]}${e < lv ? `<i class="lo">鼠鼠不足，按 ${e} 级计算</i>` : ''}` : '<i class="lo">未分配鼠鼠，未生效</i>')); const q = el('div', 'cl'); for (const r of L) { const f = btn('cf', `${face(r, 38)}<i>${r.n}</i>`, () => { S.autoP = 0; S.crewOff(r); snd.buy(); redo(); }); f.title = `${r.lv} 级。点击返回后勤`; q.append(f); } if (L.length < 3) { const f = btn('cf add', `<b>＋</b><i>${L.length < nd ? `需要 ${nd}` : '分配'}</i>`, () => { if (S.crewAdd('p_' + k)) { S.autoP = 0; snd.buy(true); redo(); } else { snd.no(); f.querySelector('i').textContent = '无空闲'; } }); q.append(f); } w.append(q); w.append(el('div', 'p3', lv < PLV ? `下一级：${P.fx[lv]}${needP(lv + 1) > nd ? `，需要 ${needP(lv + 1)} 只鼠鼠` : ''}` : '已满级')); if (lv < PLV) w.append(btn('up' + (S.money >= c ? ' can' : ''), `升级　${fmt(c)} 零件`, () => done(S.buyPost(k)))); }
      g.append(w);
    } b.append(g);
    // 右边
    const on = Object.keys(POST).filter(k => S.postE(k)); sd.append(el('h2', '', `生效中<small>${on.length} / 8</small>`)); for (const k of on) sd.append(el('div', 'tr', `<b>${POST[k].n}</b><small>${POST[k].fx[S.postE(k) - 1]}</small>`)); if (!on.length) sd.append(el('p', 'none', S.night < POST_N ? `第 ${POST_N} 夜解锁` : '没有岗位生效'));
    { const n = S.rats.length, k = S.camp.sz, nx = STAGE[k]; sd.append(el('h2', 'mt', '营地规模'), el('p', 'n2', `第 ${k} / 4 阶段，名单 ${n} 只鼠鼠。${nx ? `名单达到 ${nx} 只时扩建。` : ''}`)); }
    if (S.postE('class') >= 3) sd.append(el('h2', 'mt', '改学兵种'), el('p', 'n2', '后勤的鼠鼠可以改学其他兵种，每天 1 只，等级 −2，专精重选。在“鼠鼠”页面操作。'));
    sd.append(btn('sell', '查看后院', () => { Base.close(); Road.to(-1600); }));
  },
  // ---- 天气 ----
  wx(b, sd) {
    const s = S.season, F = S.foreN, C = S.camp; b.append(el('h2', '', `天气预报<small>${S.postE('radio') >= 3 ? '' : S.postE('radio') ? '无线电升到 3 级可查看 5 天' : '无线电分配鼠鼠后可查看 3 天'}</small>`)); const g = el('div', 'wxs');
    for (let i = 0; i <= F; i++) { const n = S.night + i, k = S.wxOf(n), q = seasonOf(n); g.append(el('div', 'wxc' + (i ? '' : ' on'), `<h4>${day(i)}<small>第 ${n} 夜</small></h4>${wicon(k, 46)}<b>${WX[k].n}</b><i style="color:${SCOL[q]}">${SEASON[q].n}季${sdayOf(n) === 1 ? '开始' : ''}</i>`)); } b.append(g);
    b.append(el('h2', '', '四季<small>每季 8 夜</small>')); const r = el('div', 'sns'); SEASON.forEach((q, i) => { r.append(el('div', 'sn' + (i === s ? ' on' : ''), `<h4 style="background:${SCOL[i]}">${q.n}${i === s ? `<small>第 ${sdayOf(S.night)} / ${SLEN} 夜</small>` : ''}</h4><p>${q.d}</p><dl>${q.fx.map(f => `<dt>${f[0]}</dt><dd>${f[1]}</dd>`).join('')}</dl>`)); }); b.append(r);
    b.append(el('h2', '', '应对装备<small>建造后一直有效</small>')); for (const id in BUILD) if (BUILD[id].g === 'wx') { const c = bcard(id); if (id === 'rod' && C.b.rod) { const w = el('div', 'asw'); RODX.forEach((q, i) => w.append(btn((C.rodX || 0) === i ? 'on' : '', q[1], () => { S.setRod(i); snd.buy(); redo(); }))); c.querySelector('span').append(w); } b.append(c); }
    // 右边
    const k = S.wxId; sd.append(el('div', 'wxb', `${wicon(k, 58)}<span><b>${WX[k].n}</b><i>${WX[k].d}</i></span>`)); const list = L => { const d = el('dl', 'wxl'); for (const [a, c] of L) d.append(el('dt', '', a), el('dd', '', c)); return d; }; sd.append(list(WX[k].fx), el('h2', 'mt', `${SEASON[s].n}季`), list(SEASON[s].fx));
    if (S.wx.snow > .02) sd.append(el('h2', 'mt', '积雪'), el('div', 'gb', `<b>厚度</b><span><i style="width:${Math.round(S.wx.snow * 100)}%"></i></span><em>${Math.round(S.wx.snow * 100)}%</em>`));
    if (s === WIN || S.coatN) sd.append(el('h2', 'mt', '冬衣'), el('p', 'n2', S.coatN > 900 ? '全员已配发' : S.coatN ? `${S.coatN} 件，优先发给守夜的鼠鼠` : '洗衣房 2 级开始缝制'));
  },
};
