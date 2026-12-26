// 鼠鼠整页：招募、谁在哪个位置、后勤干什么；右边是选中那只的属性、技能、专精。打开的时候外头停着
import { LINE, fmt } from './sim.js'; import { ROWN } from './arms.js';
import { clsName, JOBS, SPECS, TRAITS, STN, PICKLV, SPECLV, LVMAX, ROOM, HSCAP, statOf, xpNeed } from './rats.js';
import { PLACE, PRO } from './squad.js'; import { face } from './face.js'; import { snd } from './audio.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, pct = v => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}%`;
let S, G, box, main, side, sel = 0, sure = 0, edit = 0;
export const cls = r => clsName(r.cls);
export const post = (S, s) => { if (s.row === 'tower') return '哨塔'; let n = 0; for (const q of S.slots) { if (q.row === s.row && q.i <= s.i) n++; } return `${ROWN[s.row]} ${n} 号位`; };
export const stats = r => STN.map((n, j) => `<u>${n}<b>${statOf(r, j)}</b></u>`).join('');
export const traitTip = r => r.tr.map(k => TRAITS[k]).filter(Boolean).map(t => `${t.n}：${t.d}`).join('<br>');
const outAt = r => { const q = S.sqs.find(q => q.id === r.out); return q ? PLACE[q.pl].n : ''; };
const at = r => S.postOf(r)?.s || null, ldAt = r => { const o = S.postOf(r); return o && o.k >= 0 ? o : null; }, gunAt = s => `${s.G ? s.G.name : '未装备'}${s.r ? ` · ${s.r.n}` : ''}`, flag = r => r.op ? '可学习技能' : S.specOpen(r) ? '可选择专精' : '';
export const Roster = {
  on: false,
  init(game) { G = game; S = game.sim; box = el('div', 'tree rost'); box.id = 'roster'; box.hidden = true; main = el('div', 'tm'); side = el('div', 'ts'); box.append(main, side); document.body.append(box); },
  open(id) { if (id) sel = id; else { const r = S.rats.find(r => r.op || S.specOpen(r)); if (r) sel = r.id; } if (!S.ratOf(sel) && !S.cands.some(r => r.id === sel)) sel = S.rats[0].id; sure = edit = 0; this.on = true; this.was = G.paused; G.paused = true; snd.hold(true); box.hidden = false; this.size(); this.draw(); },
  close() { if (!this.on) return; this.on = false; box.hidden = true; G.paused = this.was; snd.hold(G.paused); },
  size() { if (this.on) box.style.zoom = G.ph ? 1 : Math.min(1.25, innerWidth / 1500).toFixed(3); },
  draw() { const y = main.scrollTop; this.list(); this.side(); main.scrollTop = y; },
  pick(id) { sel = id; sure = edit = 0; this.draw(); },
  card(r, sub, tag = '') { const f = flag(r), b = el('button', 'rc' + (r.id === sel ? ' sel' : '') + (r.hurt ? ' hurt' : ''), `${face(r, 62)}<span><b>${r.n}</b><i>${cls(r)} · ${r.lv} 级</i><em>${sub}</em></span>${f ? `<span class="tg">${f}</span>` : tag}`); b.onclick = () => this.pick(r.id); return b; },
  list() {
    main.innerHTML = `<div class="top"><h1>鼠鼠</h1><p>共 ${S.rats.length} 只，上限 ${ROOM} 只。守住一夜获得经验，在岗的经验更多。</p><span class="mon">零件 <b>${fmt(Math.floor(S.money))}</b></span><span class="halt">游戏已暂停</span><button class="x">返回</button></div>`; main.querySelector('.x').onclick = () => this.close();
    const sec = (t, n) => { main.append(el('h2', '', t + (n ? `<small>${n}</small>` : ''))); const g = el('div', 'rs2'); main.append(g); return g; };
    { const g = sec('招募', '每天早上更新'); for (const r of S.cands) { const c = el('div', 'rh'); c.append(this.card(r, `<span class="st3">${stats(r)}</span>`)); const b = el('button', 'hire' + (S.money >= r.cost ? ' can' : ''), `招募　${fmt(r.cost)}`); b.onclick = () => { if (S.hireRat(r)) { snd.buy(true); this.pick(r.id); } else snd.no(); }; c.append(b); g.append(c); } if (!S.cands.length) g.append(el('p', 'none', '今天没有新的鼠鼠')); }
    for (const row of ['front', 'mid', 'back', 'tower']) { const L = S.slots.filter(s => s.row === row && s.r); if (!L.length) continue; const g = sec(ROWN[row] || '哨塔', `${L.length} / ${S.slots.filter(s => s.row === row && S.opened(s)).length}`); for (const s of L) g.append(this.card(s.r, s.G ? s.G.name : '未装备武器')); }
    { let nd = 0; const L = []; for (const s of S.slots) if (s.r) { nd += S.ldNeed(s); for (let j = 0; j < S.ldNeed(s); j++) if (s.lds[j]) L.push([s.lds[j], s]); } if (nd) { const g = sec('装填手', `${L.length} / ${nd}`); for (const [r, s] of L) g.append(this.card(r, gunAt(s))); if (!L.length) g.append(el('p', 'none', '没有在岗的装填手，架设武器的装填速度 −50%')); } }
    { const L = S.rats.filter(r => !at(r)), g = sec('后勤', L.length ? `${L.length} 只` : ''); for (const r of L) g.append(this.card(r, r.hurt ? `受伤，休息 ${r.hurt} 夜` : r.out ? `外出探索 · ${outAt(r)}` : JOBS[r.job][0])); if (!L.length) g.append(el('p', 'none', '没有空闲的鼠鼠')); }
  },
  side() {
    side.innerHTML = ''; const r = S.ratOf(sel) || S.cands.find(q => q.id === sel); if (!r) return; const cand = !!r.cost, ld = cand ? null : ldAt(r), s = cand || ld ? null : at(r), sp = S.spec(r), add = (t, c, h, f) => { const e = el(t, c, h); if (f) e.onclick = f; side.append(e); return e; };
    const hd = add('div', 'rtop', `${face(r, 104)}<div><h3>${r.n}${!r.core && !cand ? '<button class="ren">改名</button>' : ''}</h3><div class="y">${cls(r)}${sp ? ` · ${sp.n}` : ''}</div><div class="lv"><b>${r.lv} 级</b><span class="pb"><i style="width:${r.lv >= LVMAX ? 100 : r.xp / xpNeed(r.lv) * 100}%"></i></span></div><div class="y">${cand ? '等待招募' : r.hurt ? `受伤，休息 ${r.hurt} 夜` : r.out ? `外出探索 · ${outAt(r)}` : ld ? `装填手 · ${gunAt(ld.s)}` : s ? `${post(S, s)}${s.G ? ` · ${s.G.name}` : ''}` : `后勤 · ${JOBS[r.job][0]}`}</div></div>`);
    const rn = hd.querySelector('.ren'); if (rn) rn.onclick = () => { const h = hd.querySelector('h3'), i = el('input'); i.value = r.n; i.maxLength = 6; h.innerHTML = ''; h.append(i); i.focus(); i.select(); const ok = () => { const v = i.value.trim().replace(/[<>&"]/g, ''); if (v) r.n = v; this.draw(); }; i.onblur = ok; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); if (e.key === 'Escape') { i.value = r.n; i.blur(); } }; };
    const p = s && s.K ? S.precOf(s) : S.prec0(r), h = s && s.G ? S.hsOf(s) : 0; if (!cand) { const h = Math.ceil(S.hpOf(r)); add('div', 'gb hp', `<b>生命值</b><span><i style="width:${h}%"></i></span><em>${h}</em>`); } add('dl', 'rst', `<dt>装填</dt><dd><b>${statOf(r, 0)}</b>装填速度 ${pct(s && s.K ? s.K.rl : .022 * (statOf(r, 0) - 5))}</dd>${r.cls === 'loader' ? '' : `<dt>命中</dt><dd><b>${statOf(r, 1)}</b>精准度 ${Math.round(p * 100)}%${h ? `，爆头率 ${(h * 100).toFixed(1)}%（上限 ${HSCAP(s.G.line) * 100}%）` : ''}</dd>`}<dt>勇气</dt><dd><b>${statOf(r, 2)}</b>抵抗尖啸</dd>${cand ? '' : r.cls === 'loader' ? `<dt>助攻</dt><dd><b>${fmt(r.ast || 0)}</b></dd>` : `<dt>击杀</dt><dd><b>${fmt(r.kills)}</b>${r.hd ? `爆头 ${fmt(r.hd)}` : ''}</dd>`}`);
    if (r.op && !cand) { add('h2', 'new', '学习一个技能'); for (const k of r.op) { const t = TRAITS[k]; add('button', 'pk', `<b>${t.n}</b><small>${t.d}</small>`, () => { if (S.learn(r, k)) { snd.done(); this.draw(); } }); } }
    if (!cand && S.specOpen(r)) { add('h2', 'new', '选择专精'); for (const q of SPECS[r.cls]) add('button', 'pk', `<b>${q.n}</b><small>${q.d}</small>`, () => { if (S.setSpec(r, q.id)) { snd.done(); this.draw(); } }); }
    add('h2', '', '技能'); for (const t of S.traits(r)) add('div', 'tr', `<b>${t.n}</b><small>${t.d}</small>`); if (sp) add('div', 'tr sp', `<b>${sp.n}<i>专精</i></b><small>${sp.d}${s && s.G && s.G.line !== r.cls ? '（使用对应兵种的武器时生效）' : ''}</small>`);
    { const nx = PICKLV.find(l => r.lv < l), L = []; if (nx) L.push(`${nx} 级学习新技能`); if (r.lv < SPECLV) L.push(`${SPECLV} 级解锁专精`); if (L.length) add('p', 'nx', L.join('，')); }
    if (cand) { add('button', 'go' + (S.money >= r.cost ? '' : ' off'), `招募　${fmt(r.cost)} 零件`, () => { if (S.hireRat(r)) { snd.buy(true); this.draw(); } else snd.no(); }); return; }
    if (r.pro) add('div', 'tr sp', `<b>${PRO[r.pro][0]}</b><small>${PRO[r.pro][1]}</small>`);
    if (r.out) return; if (!s && !ld && !r.hurt && !r.core) { add('h2', '', '后勤工作'); const J = add('div', 'jobs'); for (const k in JOBS) { const b = el('button', r.job === k ? 'on' : '', `<b>${JOBS[k][0]}</b><small>${JOBS[k][1]} ${k === 'wall' ? '−' : '+'}${(1.5 + .1 * r.lv).toFixed(1)}%</small>`); b.onclick = () => { r.job = k; S.tune(); snd.buy(); this.draw(); }; J.append(b); } }
    if (r.core || r.hurt) return; const back = f => { if (s || ld) add('button', 'sell', '返回后勤', () => { if (f()) { snd.buy(); this.draw(); } }); add('button', 'sell' + (sure ? ' red' : ''), sure ? `确定让${r.n}离队？离队后无法恢复` : '离队', () => { if (!sure) { sure = 1; this.side(); return; } sure = 0; S.fire1(r); sel = S.rats[0].id; this.draw(); }); };
    // 装填手：挑哪门炮
    if (r.cls === 'loader') { add('h2', '', ld ? '更换位置' : '安排上岗'); const w = add('div', 'ldw'); for (const q of S.slots) for (let j = 0; j < (q.r ? S.ldNeed(q) : 0); j++) { const me = ld && ld.s === q && ld.k === j, o = q.lds[j], b = el('button', 'q' + (me ? ' me' : ' can'), `<i>${ROWN[q.row]}</i><span>${gunAt(q)}</span><em>${me ? '' : o ? o.n : '空缺'}</em>`); b.onclick = () => { if (!me && S.manLd(q, j, r)) { snd.buy(); this.draw(); } }; w.append(b); } back(() => ld && S.leaveLd(ld.s, ld.k)); return; }
    add('h2', '', s ? '更换位置' : '安排上岗'); const w = add('div', 'wall'), col = {}, n = {}; for (const q of ['back', 'mid', 'front']) { col[q] = el('div', '', `<h4>${ROWN[q]}</h4>`); w.append(col[q]); }
    let tw = 0; S.slots.forEach(q => { const c = col[q.row === 'tower' ? 'back' : q.row]; if (q.row === 'tower' && !tw++) c.append(el('h4', '', '哨塔')); n[q.row] = (n[q.row] || 0) + 1; const op = S.opened(q), me = q === s, can = op && !q.who && !me, b = el('button', 'q' + (me ? ' me' : can ? ' can' : ''), `<i>${n[q.row]}</i><span>${!op ? `第 ${q.night} 夜解锁` : q.r ? q.r.n + (q.G ? ` · ${LINE[q.G.line].name}` : '') : q.G ? `空岗 · ${LINE[q.G.line].name}` : '空位'}</span>`); b.onclick = () => { if (can && S.man(q, r)) { snd.buy(); this.draw(); } else if (!me) snd.no(); }; c.append(b); });
    back(() => s ? S.leave(s) : ld && S.leaveLd(ld.s, ld.k));
  },
};
