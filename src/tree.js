// 科技树：整页摊开的一张表。三页：武器（十条线、八级，越往后越强；图纸武器单独排在最下面）、支援（五条装备线，买了就能用）、技能（带三个）。三页各有一个在研发，同时走。
// 格子只在头一次打开的时候搭，以后点哪个只改变了的那几处；右边那栏跟着换。打开的时候外头停着，战场也不画
import { GUN, LINES, SKILLS, fmt } from './sim.js';
import { TRK, trkOf } from './tech.js';
import { ROMAN, ROWN } from './arms.js'; import { TRAINTXT, TRAIN, AIMTXT, SUP, SK_MAX } from './support.js';
import { POWER, SHELL, VOLLEY } from './power.js';
import { snd } from './audio.js'; import { shNeed } from './squad.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
let S, G, I, box, main, side, sel = 'gew98', just = -1, tab = 'gun', pg = {}, cells = {}, bar = {};
// 图标的大图只在样式表里写一次。以前每个图标自己带一份网址，打包以后那是一兆的字，点一下要重新塞一百来遍
export const setIcons = async (j, u) => { I = j; const b = await (await fetch(u)).blob(), s = document.createElement('style'); s.textContent = `.art{background-image:url(${URL.createObjectURL(b)})}`; document.head.append(s); };
export const art = (id, w) => { const [x, y] = I.f[GUN[id] ? GUN[id].art : SKILLS[id] ? SKILLS[id].items ? S.sup[id] || SKILLS[id].items[0].id : SKILLS[id].art || id : id], h = w * I.h / I.w; return `<span class="art" style="width:${w}px;height:${h}px;background-size:${w * I.c}px ${h * I.r}px;background-position:${-x * w}px ${-y * h}px"></span>`; };
const r2 = v => v > 1000 ? Math.round(v / 100) * 100 : v > 100 ? Math.round(v / 10) * 10 : v;
export const kills = v => !v ? '' : v < .66 ? `每 ${Math.round(1 / v)} 发击杀 1 只` : v < 1.75 ? '单发击杀 1 只' : `单发击杀约 ${v < 10 ? Math.round(v) : Math.round(v / 5) * 5} 只`;
export const perMin = v => v ? `每分钟击杀约 ${r2(v)} 只` : '';
export const pw = (id, am) => POWER[id]?.[am] || [0, 0, 0];
export const who = s => s.r ? s.r.n : '';
// 升级：弹药、人员训练，支援装备还有校射。一样一行，写着下一级给什么。墙上的小窗和这一页共用
export const mods = (S, k, redraw) => { const K = S.sk(k), o = el('div', 'mds'), N = S.modMax(k); for (let j = 0; j < S.modWays(k); j++) { const l = S.mod(k, j), c = S.modCost(k, j), tx = l >= N ? '' : j === 0 ? K.up.txt[l] : j === 1 ? TRAINTXT[l] : AIMTXT(k), r = el('div', 'md', `<b>${[K.up.w, '人员训练', '校射'][j]}</b><span class="pp">${Array.from({ length: N }, (_, i) => `<u${i < l ? ' class="on"' : ''}></u>`).join('')}</span><i>${tx || '已满级'}</i>`);
  if (tx && S.hasSk(k)) { const b = el('button', 'm' + (S.money >= c ? ' can' : ''), fmt(c)); b.dataset.c = c; b.onclick = () => { if (S.buyMod(k, j)) { snd.buy(true); redraw(); } else snd.no(); }; r.append(b); } o.append(r); } return o; };
export const crewTxt = g => !g.ld ? '' : g.ld > 1 ? '2 名，缺 1 名装填速度 −25%，全缺 −50%' : '1 名，缺少时装填速度 −50%';
const TN = { gun: '武器', sup: '支援', sk: '技能' }, LK = Object.keys(SKILLS).filter(k => SKILLS[k].items), SOLO = Object.keys(SKILLS).filter(k => !SKILLS[k].items);
export const Tree = {
  on: false,
  init(game) {
    G = game; S = game.sim; box = el('div', 'tree'); box.id = 'tree'; box.hidden = true; main = el('div', 'tm'); side = el('div', 'ts'); box.append(main, side); document.body.append(box);
    const top = el('div', 'top', '<h1>科技树</h1><div class="tabs tt"></div><span class="mon">零件 <b></b></span><span class="halt">游戏已暂停</span><button class="x">返回</button>'); top.querySelector('.x').onclick = () => this.close(); bar.m = top.querySelector('.mon b'); bar.t = {}; bar.c = {}; const T = top.querySelector('.tabs'), cu = el('div', 'curs');
    for (const t of TRK) { const b = bar.t[t] = el('button', '', TN[t]); b.onclick = () => this.go(t); T.append(b); const c = bar.c[t] = el('button', 'cu', `<b>${TN[t]}</b><span></span><em></em><span class="pb"><i></i></span>`); c.onclick = () => { if (S.curs[t]) this.pick(S.curs[t]); else this.go(t); }; cu.append(c); } main.append(top, cu);
  },
  open(id) { if (id) sel = id; else if (S.curs[tab]) sel = S.curs[tab]; tab = trkOf(sel); just = -1; this.on = true; this.was = G.paused; G.paused = true; snd.hold(true); box.hidden = false; this.size(); this.draw(); },
  close() { if (!this.on) return; this.on = false; box.hidden = true; G.paused = this.was; snd.hold(G.paused); },
  size() { if (this.on) box.style.zoom = G.ph ? 1 : Math.min(1.25, innerWidth / 1500).toFixed(3); },
  go(t) { if (tab === t) return; const now = { gun: () => 'gew98', sup: () => Object.values(S.sup)[0] || 'gun75', sk: () => S.deck[0] || 'log' }; this.pick(S.curs[t] || now[t]()); main.scrollTop = 0; },
  pick(id) { sel = id; tab = trkOf(id); just = -1; this.draw(); },
  // 只把变了的改掉
  draw() {
    bar.m.textContent = fmt(Math.floor(S.money)); if (!pg[tab]) { pg[tab] = this[tab + 'Page'](); main.append(pg[tab]); }
    for (const t of TRK) { bar.t[t].classList.toggle('on', t === tab); if (pg[t]) pg[t].hidden = t !== tab; const c = bar.c[t], id = S.curs[t], u = id ? Math.min(100, (S.pts[id] || 0) / S.need(id) * 100) : 0, sig = id + '|' + (u | 0); if (c.sig !== sig) { c.sig = sig; const [, n, e, p] = c.children; n.textContent = id ? S.item(id).name : '已全部研发'; e.textContent = id ? Math.floor(u) + '%' : ''; p.firstChild.style.width = u + '%'; } }
    const eq = {}; for (const s of S.slots) if (s.g) eq[s.g] = (eq[s.g] || 0) + 1; for (const id in cells) if (trkOf(id) === tab) this.mark(id, eq); if (tab === 'gun') for (const [c, l, r] of bar.v || []) { const on = l.guns.some(q => q.rank >= r && S.has(q.id)); if (c.on !== on) c.classList.toggle('on', c.on = on); } else if (tab === 'sup') for (const [c, T, r] of bar.w || []) { const on = T.some(q => q.rank >= r && S.has(q.id)); if (c.on !== on) c.classList.toggle('on', c.on = on); } else this.deck();
    this.side();
  },
  mark(id, eq) {
    const c = cells[id], has = S.has(id), q = S.item(id), cur = S.isCur(id), own = SUP[id] ? S.sown[id] : has, use = SUP[id] ? S.sup[q.line] === id : S.deck.includes(id), p = has ? -1 : q.bp ? S.bpS[id] ? S.bpS[id] / shNeed(id) * 100 : -1 : cur || S.pts[id] ? Math.max(3, (S.pts[id] || 0) / q.rp * 100) : -1;
    const tg = cur ? ['', '研发中'] : GUN[id] ? eq[id] ? ['on', `已装备 ${eq[id]}`] : has ? q.bp && !S.own(id) ? ['buy', '可制造'] : ['own', '已拥有'] : q.bp && S.bpS[id] ? ['buy', `${S.bpS[id]} / ${shNeed(id)}`] : 0 : use ? ['on', SUP[id] ? '使用中' : '已携带'] : own ? ['own', '已拥有'] : has ? ['buy', fmt(q.cost)] : 0, sig = `${has ? 0 : S.open(id) ? 1 : 2}|${id === sel}|${tg}|${p | 0}`; if (c.sig === sig) return; c.sig = sig;
    c.className = 'k' + (has ? '' : S.open(id) ? ' next' : ' no') + (id === sel ? ' sel' : ''); c.tg.hidden = !tg; if (tg) { c.tg.className = 'tg ' + tg[0]; c.tg.textContent = tg[1]; } c.pb.hidden = p < 0; if (p >= 0) c.pb.firstChild.style.width = p + '%';
  },
  cell(q, sub) { const k = cells[q.id] = el('button', 'k', `<span class="p">${art(q.id, 124)}</span><b>${q.name}</b><small>${sub}</small><span class="tg"></span><span class="pb"><i></i></span>`); k.tg = k.querySelector('.tg'); k.pb = k.querySelector('.pb'); k.onclick = () => this.pick(q.id); return k; },
  // 一张表：头上一行是线，左边一列是第几级
  sheet(L, cls, keep) { const g = el('div', 'g ' + cls); g.append(el('div')); for (const l of L) g.append(el('div', 'h', `<b>${l.name}</b><i>${l.sub}</i>`)); const top = Math.max(...L.flatMap(l => l.T.filter(q => !q.bp).map(q => q.rank))); for (let r = 1; r <= top; r++) { g.append(el('div', 'rk', `<b>${ROMAN[r]}</b>`)); for (const l of L) { const T = l.T.filter(q => !q.bp), last = T[T.length - 1]?.rank, c = el('div', 'c' + (last === r ? ' end' : '')); if (!last || last < r || T[0].rank > r) c.style.visibility = 'hidden'; for (const q of T) if (q.rank === r) c.append(this.cell(q, `${q.year} · ${q.cal.split(' · ')[0]}`)); keep.push([c, l.o, r]); g.append(c); } }
    if (L.some(l => l.T.some(q => q.bp))) { g.append(el('div', 'rk bp', '<b>图纸</b>')); for (const l of L) { const c = el('div', 'c bp'); for (const q of l.T) if (q.bp) c.append(this.cell(q, `${q.year} · ${q.cal.split(' · ')[0]}`)); g.append(c); } } return g; },
  gunPage() { const o = el('div', 'pg', '<p class="ht">每条线按实战威力排列，越往下越强。击杀丧尸获得研发点，武器、支援、技能同时研发；用同兵种击杀，武器研发点翻倍。图纸武器不需要研发点，由小分队带回图纸碎片，拼齐后制造，数量有限。</p>'); o.append(this.sheet(LINES.map(l => ({ name: l.name, sub: ROWN[l.row], T: l.guns, o: l })), 'g10', bar.v = [])); return o; },
  supPage() { const o = el('div', 'pg', '<p class="ht">支援装备研发完成后购买，六条线各使用一件，全部可用，不占技能栏。攻城重炮需要小分队带回图纸。</p>'); o.append(this.sheet(LK.map(k => ({ name: SKILLS[k].name, sub: SKILLS[k].desc, T: SKILLS[k].items, o: SKILLS[k].items })), 'g6', bar.w = [])); return o; },
  skPage() { const o = el('div', 'pg', `<p class="ht">最多携带 ${SK_MAX} 个技能。</p>`), g = el('div', 'g one'); bar.d = el('div', 'deck'); for (const k of SOLO) g.append(this.cell({ id: k, ...SKILLS[k] }, SKILLS[k].desc)); o.append(el('h2', '', '携带技能'), bar.d, el('h2', '', '全部技能'), g); return o; },
  deck() { const sig = S.deck.join(); if (bar.d.sig === sig) return; bar.d.sig = sig; bar.d.innerHTML = ''; for (let i = 0; i < SK_MAX; i++) { const k = S.deck[i], b = el('button', 'dk' + (k ? '' : ' no'), k ? `<span class="p">${art(k, 124)}</span><b>${SKILLS[k].name}</b>` : '<b>空</b>'); if (k) b.onclick = () => this.pick(k); bar.d.append(b); } },
  // 右边：选中的那一格
  side() {
    side.innerHTML = ''; const g = GUN[sel], k = SUP[sel] || SKILLS[sel], q = g || k, has = S.has(sel), cur = S.isCur(sel), pts = Math.floor(S.pts[sel] || 0);
    if (g) { const [a, b, c] = pw(sel, S.pref[sel] || 0); side.innerHTML = `<div class="pic">${art(sel, 290)}</div><h3>${g.name}</h3><div class="y">${g.year} 年 · ${g.L.name} · ${ROWN[g.L.row]}</div><p class="n">${g.note}</p><dl><dt>${g.kind === 'fire' ? '燃料' : g.kind === 'stick' ? '规格' : '口径'}</dt><dd>${g.cal}</dd><dt>射速</dt><dd>${g.rate}</dd><dt>供弹</dt><dd>${g.feed}</dd>${g.ld ? `<dt>装填手</dt><dd>${crewTxt(g)}</dd>` : ''}${a ? `<dt>单发击杀</dt><dd class="big">${kills(a).replace('单发击杀', '').trim()}</dd>` : ''}${b ? `<dt>每分钟击杀</dt><dd>约 ${r2(b)} 只</dd>` : ''}${c ? `<dt>对高级丧尸</dt><dd>每分钟约 ${r2(c)} 伤害</dd>` : ''}</dl><h2>弹药</h2>`;
      g.ammo.forEach((A, i) => { const b = el('button', 'a' + ((S.pref[sel] || 0) === i ? ' on' : ''), `<b>${A.name}</b>${pw(sel, i)[1] ? `<em>${r2(pw(sel, i)[1])} 只/分</em>` : ''}<small>${A.desc}</small>`); b.onclick = () => { S.pref[sel] = i; for (const s of S.slots) if (s.g === sel) S.load_(s, i); snd.reload(g); this.draw(); }; side.append(b); }); }
    else { const key = k.line || sel, a = S.mod(key, 0), n = k.up.n ? k.up.n[a] : 0, T = k.up.T ? k.up.T[a] : 0; side.innerHTML = `<div class="pic">${art(sel, 290)}</div><h3>${k.name}</h3>${k.line ? `<div class="y">${k.year} 年 · ${k.L.name}</div>` : ''}<p class="n">${k.line ? k.note : k.desc}</p><dl>${k.cal ? `<dt>规格</dt><dd>${k.cal}</dd>` : ''}${k.rate ? `<dt>射速</dt><dd>${k.rate}</dd>` : ''}${k.W && !k.fly ? `<dt>单发装药</dt><dd>${k.sub ? '子弹药' : `${k.W} 公斤 TNT`}</dd>` : ''}${n ? `<dt>${k.fly ? '每次出动' : key === 'log' || key === 'drum' ? '每次数量' : '每次发射'}</dt><dd>${n} ${k.fly ? '架次' : key === 'log' ? '根' : key === 'drum' ? '桶' : '发'}</dd>` : ''}${T ? `<dt>持续时间</dt><dd>${T} 秒</dd>` : ''}${SHELL[sel] ? `<dt>单发击杀</dt><dd class="big">约 ${SHELL[sel] < 30 ? Math.round(SHELL[sel]) : Math.round(SHELL[sel] / 10) * 10} 只</dd>` : ''}${VOLLEY[sel] ? `<dt>每次击杀</dt><dd>约 ${r2(VOLLEY[sel][0])} 只（未升级）</dd>` : ''}${k.wait ? `<dt>到达时间</dt><dd>${+(k.wait * (1 - .1 * S.mod(key, 2))).toFixed(1)} 秒</dd>` : ''}<dt>冷却</dt><dd>${+(k.cd * TRAIN[S.mod(key, 1)]).toFixed(1)} 秒</dd></dl>`; }
    if (!has && q.bp) { const n = shNeed(sel), h = S.bpS[sel] || 0; side.append(el('div', 'bpn', `<b>图纸碎片 ${h} / ${n}</b><span class="pb"><i style="width:${h / n * 100}%"></i></span><p>${g ? `拼齐后可制造，每件 ${fmt(q.cost)} 零件，最多 ${q.bp} 件。` : `拼齐后可购买，价格 ${fmt(q.cost)} 零件。`}图纸碎片由小分队探索带回：${g && !['aa', 'aamg', 'ig', 'mortar'].includes(g.line) ? '陆军仓库' : '造船厂'}、军工研究所。</p>`)); return; }
    if (!has) { const op = S.open(sel), b = el('button', 'go' + (cur || !op ? ' off' : ''), cur ? `研发中　${fmt(pts)} / ${fmt(q.rp)}` : op ? `开始研发　${pts ? fmt(pts) + ' / ' : ''}${fmt(q.rp)} 研发点` : g ? `需要先研发 ${g.prev.name}` : k.prev && !S.has(k.prev.id) ? `需要先研发 ${k.prev.name}` : `需要先研发任意 ${ROMAN[k.rank]} 级武器`); b.onclick = () => { if (!cur && S.study(sel)) { snd.buy(); this.draw(); } else snd.no(); }; side.append(b); return; }
    if (!g) { const key = k.line || sel, btn = (t, c, f) => { const b = el('button', c, t); b.onclick = f; side.append(b); };
      if (k.line && !S.sown[sel]) { btn(`购买　${fmt(k.cost)} 零件`, 'go' + (S.money >= k.cost ? '' : ' off'), () => { if (S.buySup(sel)) { snd.buy(true); this.draw(); } else snd.no(); }); return; } if (k.line && S.sup[key] !== sel) { btn('使用', 'go', () => { if (S.useSup(sel)) { snd.buy(true); this.draw(); } }); return; }
      const on = S.deck.includes(key), full = !on && S.deck.length >= SK_MAX; if (!k.line) btn(on ? '取消携带' : full ? `最多携带 ${SK_MAX} 个` : '携带', 'go' + (on || full ? ' off' : ''), () => { if (S.deckTog(key)) { snd.buy(); this.draw(); } else snd.no(); }); side.append(el('h2', 'mt', '升级'), mods(S, key, () => this.draw())); return; }
    const rk = S.rack[sel] || 0; side.append(el('div', 'give', `<h2>装备给</h2><em>${rk ? `仓库 ×${rk}，可直接装备` : S.capped(sel) ? `已制造 ${S.own(sel)} 件，达到上限` : `${g.bp ? `制造（${S.own(sel)} / ${g.bp} 件）` : '购买'} ${fmt(g.cost)} 零件`}</em>`));
    const w = el('div', 'wall'), col = {}; for (const r of ['back', 'mid', 'front']) { col[r] = el('div', '', `<h4>${ROWN[r]}</h4>`); w.append(col[r]); } const n = {};
    S.slots.forEach((s, i) => { const c = col[s.row === 'tower' ? 'back' : s.row]; if (s.row === 'tower' && !n.tower) c.append(el('h4', '', '哨塔')); n[s.row] = (n[s.row] || 0) + 1; const op = S.opened(s), ok = op && s.r && S.fits(s, sel) && s.g !== sel && !S.capped(sel), p = ok ? S.price(s, sel) : 0, can = ok && S.money >= p; const b = el('button', 'q' + (ok ? can ? ' can' : ' poor' : '') + (s.g === sel ? ' me' : '') + (just === i ? ' just' : ''), `<i>${who(s) || n[s.row]}</i><span>${op ? s.g ? GUN[s.g].name : s.r ? '未装备' : '空位' : `第 ${s.night} 夜解锁`}</span>`); if (ok) b.title = `${p} 零件`;
      b.onclick = () => { if (ok) { if (S.give(s, sel)) { snd.buy(true); just = i; this.draw(); } else { snd.no(); } } else if (s.g) this.pick(s.g); else snd.no(); }; c.append(b); }); side.append(w);
    if (rk) { const b = el('button', 'sell', `出售 1 件，获得 ${fmt(Math.round(g.cost * .4))} 零件`); b.onclick = () => { if (S.sell(sel)) { snd.buy(); this.draw(); } }; side.append(b); }
  },
};
