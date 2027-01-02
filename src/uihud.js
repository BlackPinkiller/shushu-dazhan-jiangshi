import { siteGauge, siteGo, siteTips, siteUp } from './uisite.js';
import { MODES } from './outposts.js';
import { DEVICES, spreadLane } from './defense.js';
// 平视的几页：白天、夜里，底下就是实景。塔顶小窗、点墙上的鼠鼠弹出来的小窗、支援和技能、过热小环、绝活图标、头顶记号、路上的工事、喊话
import { patch, setTip, seatsOn, roleOf, siteName, $, $$, el, S, G, K, VW, VH, AS, im, R, NM, face, page, PG, go, cur, menu, menuOn, pop, toast, hintOff, hintAt, hudTick, rc, pt, scr, clamp, num, tim, row, pmTx, wxPic, DOCK, dockOn, costs, lackOf, lackTx, PIC, have, ME, picOf, heavyAt, pickSide, swap, crewBox, put, bdAt, bdOff, bdLive, TIPS, shakeE, bodyOf, moraleOverview, st, back, wallOf, homeOf, can1, GN, SW } from './uikit.js';
import { Talk } from './uitalk.js'; import { dragRat } from './jobdrag.js';
import { XPH, SEAT, ORD } from './rats.js'; import { SLV } from './jobs.js';
import { WK, wallHOf, M as MU } from './base.js'; import { BLD } from './site.js'; import { GUN } from './arms.js'; import { SKILLS, SKW } from './support.js'; import { BELL } from './bell.js'; import { gateOf, BKEY as BK } from './bossact.js'; import { GRACE } from './hold.js'; import { nameOf, heavy, heatOf } from './goods.js'; import { WX, SEASON } from './weather.js'; import { FOES, TYK } from './foe.js'; import { KDK } from './foe2.js'; import { FIELD, areaRound } from './fire.js'; import { SHX, SHY, fmt } from './base.js'; import { snd } from './audio.js'; import { cue, own } from './uisound.js'; import { Road } from './road.js'; import { amSvg, amShort } from './uiam.js'; import { bossAt } from './boss.js';
export const FPIC = new Proxy({}, { get: (o, k) => /^pack/.test(k) ? 'pack' : k });
/* ---------- 天色表：太阳、月亮从左走到右，旁边是明天的天气 ---------- */
const SKX = t => 22 + 398 * t, H1 = i => Math.abs(Math.sin(i * 78.233 + 4.1) * 43758.5453) % 1;
const skyBar = day => { const id = day ? 'd' : 'n', C = day ? [[0, '#e0a070'], [.1, '#e6c39b'], [.24, '#a9cade'], [.5, '#76abd4'], [.72, '#a8bfca'], [.88, '#e0a566'], [1, '#c9583a']] : [[0, '#c8663a'], [.06, '#8a4a50'], [.15, '#35305c'], [.32, '#121c40'], [.68, '#0f1a3c'], [.84, '#2b3868'], [.93, '#8a6372'], [1, '#eaa866']]; return `<div class="skyb"><div class="sky_" data-s="b"><svg viewBox="0 0 442 50"><defs><linearGradient id="sg${id}">${C.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="sv${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${day ? '#2d6aa8' : '#050a1c'}" stop-opacity="${day ? .35 : .6}"/><stop offset=".75" stop-color="${day ? '#fff2d6' : '#7a86b8'}" stop-opacity="${day ? .3 : .16}"/></linearGradient><radialGradient id="sl${id}"><stop offset="0" stop-color="${day ? '#fff0bd' : '#eef0ff'}" stop-opacity=".75"/><stop offset=".35" stop-color="${day ? '#ffd98a' : '#c9d4ff'}" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="442" height="50" fill="url(#sg${id})"/><rect width="442" height="50" fill="url(#sv${id})"/>${day ? '' : '<rect class="rb" width="442" height="50" fill="#7a1512"/>'}${day ? [[92, 15, 1], [196, 11, .8], [300, 17, 1.1], [372, 12, .7]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity=".66" style="filter:blur(.7px)"><ellipse rx="19" ry="3.600"/><ellipse cx="-4" cy="-3" rx="8" ry="4.500"/><ellipse cx="6" cy="-2" rx="6" ry="3.400"/></g>`).join('') : Array.from({ length: 52 }, (_, i) => { const x = 40 + H1(i) * 350, e = Math.min(1, Math.min(x - 34, 396 - x) / 80); return `<circle cx="${x.toFixed(1)}" cy="${(3 + H1(i + 60) * 32).toFixed(1)}" r="${(.4 + H1(i + 9) ** 3 * .9).toFixed(2)}" fill="#fff" opacity="${(e * (.35 + .6 * H1(i + 30))).toFixed(2)}"/>`; }).join('')}<g class="orb"><circle r="${day ? 26 : 21}" fill="url(#sl${id})"/>${day ? '<circle r="8.500" fill="#ffd777"/><circle cx="-2" cy="-2" r="5" fill="#fff1c4" opacity=".8"/>' : '<path d="M3.500-8.800a9.400 9.400 0 1 0 5.300 12.400A7.800 7.800 0 0 1 3.500-8.800z" fill="#fbf4d8"/><g class="fm"><circle r="10" fill="#d9482c"/><ellipse cx="-3" cy="-3" rx="3.600" ry="2.600" fill="#9c2a1c" opacity=".8"/><ellipse cx="3.500" cy="1.500" rx="2.800" ry="3.600" fill="#9c2a1c" opacity=".7"/></g>'}</g><path d="M0 43c30-5 52-1 84-4s44-6 78-2 60 3 92-1 62-1 90 1 60-2 98 1v12H0z" fill="${day ? '#7f8d74' : '#1a2446'}" opacity=".85"/><path d="M0 47c24-3 40-1 60-2l1-5 3-3 3 3v4c26 1 40 2 66 0l1-4h9v4c30 0 52 2 84 1l2-9 2-5 2 5 1 9c30 1 44-1 74 0l1-6 5-3 5 3v6c40-1 70 0 120-1v6H0z" fill="${day ? '#3f4a35' : '#080d1c'}"/></svg></div><div class="wx_" data-s="b"></div>${im('skyf', 'fr')}<span class="els"></span><span class="wl">明天<b></b></span></div>`; }, orbAt = (e, t, day) => e.setAttribute('transform', `translate(${SKX(t).toFixed(1)} ${((day ? 27 : 28) - 15 * Math.sin(Math.PI * t)).toFixed(1)})`), wxNext = P => { const n = S.night + 1, k = S.wxOf(n); $$('.wx_', P.e).forEach((e, i) => { if (e.dataset.k === k && e.dataset.t === 'wx:' + n) return; e.dataset.t = 'wx:' + n; e.dataset.k = k; e.innerHTML = wxPic(k); $$('.wl b', P.e)[i].textContent = WX[k].n; }); };
const txt = (e, v) => { if (e.textContent !== v) e.textContent = v; }, sty = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.style.setProperty(k, v); } }, cls = (e, c, v) => { v = !!v; if (e['c_' + c] !== v) { e['c_' + c] = v; e.classList.toggle(c, v); } };
export const Hud = {};
let handoff;
function endHandoff() {
  if (!handoff) return;
  handoff.old.inert = false;
  st.classList.remove(handoff.name);
  handoff = null;
}
function changeSky(day) {
  endHandoff();
  const wall = cur === (day ? 'night' : 'day');
  if (wall) go(day ? 'day' : 'night', 1);
  else if (cur !== 'camp') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const old = wall ? (day ? N : D).e : $(day ? '.an_' : '.ad_', C.e);
  old.inert = true;
  const name = day ? 'morning' : 'evening';
  st.classList.add(name);
  handoff = { name, day, old, page: cur, until: performance.now() + (day ? 780 : 480) };
}
Hud.toDay = () => changeSky(true);
Hud.toNight = () => changeSky(false);
let over, sayE, sayT = 0, twr, rat, N, D, C = null, C_ = 0, ratI = null, hov = -9, elN = [], skSig = '', dkSig = '', slow = 0, touch = 0, holdT = 0, tapT = 0, aimT = 0;
/* ---------- 塔顶：夜里、白天点塔都是这一张 ---------- */
export const tower = () => {
  const r = S.me, g = S.gid(r);
  patch(twr, `<div class="me2"><div class="mb2">${bodyOf(ME, .6, 116, 206)}</div></div><div class="ar2"><h3>指挥官<small>${r.lv} 级</small><button class="lnk dt">详情</button></h3><div class="tw2" data-t="gun:${g}" data-s="r">${im(picOf(g))}<div><small>武器</small><b>${nameOf(g)}</b></div><button class="b2 m">更换</button></div></div>`); twr.classList.add('on'); placeTower();
  $('.m', twr).onclick = () => { twr.classList.remove('on'); swap(ME, () => { go(wallOf()); tower(); }); }; $('.dt', twr).onclick = () => { twr.classList.remove('on'); go('rats'); PG.rats.show(ME); };
};
/* ---------- 城墙：白天墙面上那块牌子点开 ---------- */
const wallc = () => {
  const l = S.wall, n = S.nextOf('wall'), u = S.upOf('wall'), w = n ? S.upWhy('wall') : '', ROWS = ['前排', '机枪位', '后排', '防空位', ...(ORD.炮塔位 ? ['炮塔位'] : [])], H = v => (wallHOf(v) / MU).toFixed(1), line = (a, b, c) => row(a, `${b}${c !== undefined && c !== b ? ` <span class="to_">› ${c}</span>` : ''}`);
  bdAt(() => { const [x, y] = wallAt(); return [x + 330, y - 150]; });
  if (u) return crewBox(put, { title: '城墙', sub: `升级到 ${u.lv} 级`, u, done: bdOff });
  const cap = v => { const o = S.wall; S.wall = v; const r = ROWS.map(k => S.seatCap(k)); S.wall = o; return r; }, A = cap(l), B = n ? cap(l + 1) : A;
  const b = put(440, `<h3>城墙<small>${l ? l + ' 级' : '未升级'}</small></h3>${line('墙高', H(l) + ' 米', n ? H(l + 1) + ' 米' : undefined)}${ROWS.map((k, i) => A[i] || B[i] ? line(k, A[i], n ? B[i] : undefined) : '').join('')}${n ? Object.keys(SKW).filter(k => SKW[k] === l + 1).map(k => row('解锁技能', SKILLS[k].name)).join('') : ''}${n ? `<footer><div class="cost">${costs(n.c)}</div><button class="btn" ${w ? 'disabled' : ''}>${w || '升级'}</button></footer>` : ''}`);
  const q = $('.btn', b); if (q) q.onclick = () => crewBox(put, { title: '城墙', sub: `升级到 ${n.lv} 级`, co: n.c, sec: n.t, lv: n.lv, go: L => { const w = S.build('wall', 0, L); if (!w) snd.build(); toast(w || '城墙开始升级'); bdOff(); } });
  bdLive(() => [S.wall, !!S.upOf('wall'), n ? S.upWhy('wall') + JSON.stringify(lackOf(n.c)) : ''].join('|'), wallc);
};
/* ---------- 点墙上的一只：武器、弹药、温度、装填手 ---------- */
const placeTower = () => {
  const [x, y] = meAt();
  twr.style.left = clamp(Math.min(VW / 2 - 260, x - 80), 14, VW - twr.offsetWidth - 14) + 'px';
  twr.style.top = clamp(y - 60, 70, VH - twr.offsetHeight - 14) + 'px';
};
const popShut = e => { if (rat.classList.contains('on') && !e?.target?.closest?.('button')) cue('shut'); rat.classList.remove('on'); ratI = null; };
const popK = r => S.gid(r) + '|' + (r.am || 0) + '|' + S.ammoOf(S.gid(r)).map(a => +!!a.ok);        // 换了枪、弹种研究好了，开着的小窗跟着变
export const popr = i => {
  const r = R(i), s = r && S.slots.find(q => q.r === r && !q.du); if (!r || !s) return popShut(); const g = S.gid(r), H = heatOf(g), ld = (s.main?.G || s.G)?.ld || 0; ratI = i; hintOff(); rat.k_ = popK(r);
  patch(rat, `<header>${face(i)}<b>${r.n}</b><button class="lnk" data-go="1">详情</button></header><div class="gun" data-t="${r.gun ? 'it:' + r.gun : 'gun:' + g}" data-s="r">${im(picOf(g))}</div><div class="am">${S.ammoOf(g).map(a => `<button data-k="${a.k}" class="${a.k === (r.am || 0) ? 'on' : ''} ${a.ok ? '' : 'lk'}" data-t="txt:${a.q.name}|${a.q.desc || a.q.d || ''}${areaRound(GUN[g], a.q) ? '|不攻击已上墙的丧尸' : ''}${pmTx(g, a.k)}${a.ok ? '' : '|未解锁：需要研究'}" data-s="b">${a.ok ? '' : im('c_lock')}${amShort(a.q.name, g)}</button>`).join('')}</div>${H ? `<div class="hb" data-t="txt:温度|${s.row === 'front' ? '过热时使用随身武器' : '过热时停火冷却，遭丧尸近袭时拔枪自卫'}|连续射击：${H[0]} 秒|冷却：${H[1]} 秒" data-s="r"><span>温度</span><i></i><b></b></div>` : ''}${heavy(g) ? `<div class="two"><button class="sdw" data-t="gun:${S.sid(r)}" data-s="b">${im(picOf(S.sid(r)))}<small>随身武器</small></button>${ld ? s.ldr ? `<span data-t="rat:${s.ldr.id}" data-s="b">${face(s.ldr.id)}<small>装填手</small></span>` : `<span data-t="txt:无装填手|装填 −50%" data-s="b"><i class="e">!</i><small>装填手</small></span>` : ''}</div>` : ''}<footer><button class="b2">更换武器</button></footer>`);
  if (!rat.classList.contains('on')) cue('click'); rat.classList.add('on'); heatBar();
};
const placeRat = s => {
  const [x, y] = headAt(s), w = rat.offsetWidth, h = rat.offsetHeight; rat.style.left = clamp(x + 70 + w > VW - 10 ? x - 70 - w : x + 70, 10, VW - 10 - w) + 'px'; rat.style.top = clamp(y - 60, 150, VH - 20 - h) + 'px';
};
const heatBar = () => { const s = ratI !== null && S.slots.find(q => q.r && q.r.id === ratI && !q.du), b = $('.hb', rat); if (!s) return ratI !== null && popShut(); placeRat(s); if (rat.k_ !== popK(s.r)) return popr(ratI); if (!b) return; const o = !!s.cooling || s.main?.why === 'hot'; sty(b, '--p', Math.round(s.hot * 100) + '%'); cls(b, 'o', o); txt($('b', b), o ? '过热' : Math.round(s.hot * 100) + '%'); const d = $('.sdw', rat); if (d) { cls(d, 'use', !!s.main); txt($('small', d), s.main?.why === 'melee' ? '近身自卫' : s.main ? '使用中' : '随身武器');
    const side = s.main ? s.g : S.sid(s.r);
    if (d.dataset.t !== 'gun:' + side) { d.dataset.t = 'gun:' + side; $('img', d).outerHTML = im(picOf(side)); } } };
/* ---------- 场景里的位置 ---------- */
const matOf = s => G.mates[s.i], headAt = (s, up = 52) => { const m = matOf(s), a = m && m.act !== 'gone'; return a ? scr(m.x + m.z * SHX, S.wallH + m.h + (m.dy || 0) + m.z * SHY + up) : scr(s.x + s.z * SHX, S.wallH + s.y + s.z * SHY + up); }, meAt = (up = 52) => scr(S.my.x + S.my.z * SHX, S.wallH + S.my.y + S.my.z * SHY + up);
let bellQ = 0; const bellAt = () => scr(-214 + 1.0 * SHX, S.wallH + 1.0 * SHY + 34), BSVG = '<svg viewBox="0 0 48 48"><defs><linearGradient id="blg"><stop offset="0" stop-color="#8a6326"/><stop offset=".36" stop-color="#f3d488"/><stop offset="1" stop-color="#5c3c14"/></linearGradient></defs><path d="M20 9h8v5h-8z" fill="#5c3c14"/><path d="M18 12c-3 11-3 15-8 23h28c-5-8-5-12-8-23z" fill="url(#blg)" stroke="#3d280f" stroke-width="1.600"/><path d="M9 34h30v3.400H9z" fill="#7a5520" stroke="#3d280f" stroke-width="1.400"/><circle cx="24" cy="40" r="3.400" fill="#5c3c14"/></svg>';
const wallAt = () => scr(4 + .42 * SHX, S.wallH * .5 + .42 * SHY);
// 装填手的身子在哪。干活的时候跟着当帧躯干（跨步、交接已经算在里头）；白天自己走开、打盹、洗脸，姿势不归炮管，按脚下算
const handOf = id => G.hands.find(m => m.actorId === id && m.act !== 'gone' && !(m.dy < 0) && S.slots[m.i].lds[m.j]?.id === id);
const handAt = m => { const q = G.rigs?.bodyAt(m); return q ? [q.cx, q.cy] : [m.x + m.z * SHX + 4, S.wallH + m.h + m.z * SHY + 17]; };
// 鼠标底下是哪只：先塔顶，再墙上
const near = (px, py, rad = 19) => { const u = G.cam.u, at = (x, y, kx) => { const [a, b] = G.toScreen(x, y); return Math.hypot((px - a) * kx, py - b) * u; }; if (at(S.my.x + S.my.z * SHX - 4, S.wallH + S.my.y + S.my.z * SHY + 18, .7) < rad * 1.5) return ME; let b = -9, d = rad; for (const s of S.slots) { if (!s.r || !s.g || s.r.mil) continue; const m = matOf(s); if (!m || m.act === 'gone') continue; const q=G.rigs?.bodyAt(m), e = at(q?.cx ?? m.x + m.z * SHX + 4, q?.cy ?? S.wallH + m.h + (m.dy || 0) + m.z * SHY + 17, s.row === 'mid' ? .6 : .8); if (e < d) { d = e; b = s.r.id; } }
  for (const m of G.hands) { if (!m.actorId || handOf(m.actorId) !== m) continue; const e = at(...handAt(m), .8); if (e < d) { d = e; b = m.actorId; } }
  return b;
};
const canFire = (x, y) => G.started && !G.paused && (!S.myAuto || S.intro) && S.phase === 'night' && S.myCan(...G.toWorld(x, y)), hud = () => (cur === 'night' || cur === 'day') && !menuOn();
// 场景上浮着的小东西：一样一个池子，按名字留着，谁不在了就收
const POOL = {}; const hang = (k, c, html, x, y, f) => { let e = POOL[k]; if (!e) { e = POOL[k] = el(c.startsWith('skm') ? 'button' : 'div', c, html); if (f) f(e); over.append(e); } e.live = 2; const t = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (e.tr !== t) e.style.transform = e.tr = t; return e; }, sweep = () => { for (const k in POOL) if (--POOL[k].live <= 0) { POOL[k].remove(); delete POOL[k]; } };
const SKULL = '<svg viewBox="0 0 20 20"><path d="M10 1.500c-4.700 0-7.800 3.100-7.800 7.200 0 2.600 1.300 4.300 2.900 5.300v2.700c0 .9.600 1.500 1.400 1.500h7c.8 0 1.400-.6 1.400-1.500V14c1.600-1 2.900-2.700 2.900-5.300 0-4.100-3.100-7.200-7.800-7.200z" fill="#f4ecd8"/><circle cx="6.700" cy="9.300" r="2" fill="#2a1a14"/><circle cx="13.300" cy="9.300" r="2" fill="#2a1a14"/><path d="M10 11.200l-1.200 2.200h2.400zM8 15.500v2.300M10 15.500v2.300M12 15.500v2.300" stroke="#2a1a14" stroke-width=".9" fill="#2a1a14"/></svg>';
const puffE = (x, y, c, h, ms) => { const [a, b] = scr(x, y), t = el('span', c, h); t.style.left = a + 'px'; t.style.top = b + 'px'; over.append(t); setTimeout(() => t.remove(), ms); return t; };
// 大个子头上的小骷髅跟着头走，人倒下去它也跟着落
const RIDE = [], ride = () => { for (let i = RIDE.length - 1; i >= 0; i--) { const { t, at } = RIDE[i], p = t.isConnected ? at() : null; if (!p) { RIDE.splice(i, 1); continue; } const [a, b] = scr(...p); t.style.left = a + 'px'; t.style.top = b + 'px'; } };
Object.assign(Hud, { zz: (x, y) => puffE(x, y, 'zz', '<i>z</i><i>Z</i><i>z</i>', 3200), plus: (x, y) => puffE(x, y, 'zz hl', '<i>+</i><i>+</i><i>+</i>', 3200), jam: (x, y) => puffE(x, y, 'jam_', im('i_vise'), 1500), up: (x, y, t) => puffE(x, y, 'fl_', t, 1500), crit(x, y, at) { const n = performance.now(); if (n - (this.ct || 0) < 160) return; this.ct = n; const t = puffE(x, y, 'crit', SKULL, 900); if (at) RIDE.push({ t, at }); },
  say(a, b, t = 3, c = '') { if (G.firing) return; sayE.className = c; sayE.innerHTML = `<b>${a}</b>${b ? `<p>${b}</p>` : ''}`; void sayE.offsetWidth; sayE.classList.add('on'); sayT = t; } });
/* ---------- 支援、技能 ---------- */
export const aim = k => { G.aim = k; document.body.classList.toggle('aiming', !!k); for (const b of $$('.sp', N.e)) b.classList.toggle('sel', b.dataset.k === k); if (k && !touch) hintOff(); };
const fire = (k, b) => { if (G.aim===k) return aim(null); if (S.cd[k] > 0) return shakeE(b); if (S.phase !== 'night') { toast('夜晚才能使用'); return shakeE(b); } const w = S.wk.nofly && S.sk(k).fly ? '暴风雨，飞机无法支援' : S.skWhy(k); if (w) { toast(DEVICES[k] && S.hasSk(k) ? lackTx(S.deviceCost(k)) || w : w); return shakeE(b); } if (k === 'log') { aim(null); return S.use(k); } if (SKILLS[k].items || SKILLS[k].aim) return aim(k); S.use(k, 0, 0); };
const emergency = k => Object.entries(S.deviceCost(k)).map(([r,n]) => GN[r]+' '+n).join('　');
const skTip = k => {
  if (DEVICES[k]) {
    const q=S.sk(k), d=DEVICES[k], price=emergency(k);
    return `txt:${d.name}|${q.desc}|库存：${S.deviceStock[k]} ${d.unit}|本次投放：${q.n} ${d.unit}|冷却：${q.cd} 秒${price?'|应急补做：'+price:''}|自动只用成品|${tch() ? '长按' : '右键'}：${G.auto[k]?'关闭':'开启'}自动投放`;
  }
  const q = S.sk(k), it = SKILLS[k].items;
  if (it) {
    const a=S.loadFor(q.id), n=S.sortie(q.id);
    return `txt:${q.name}|${q.desc}|补给 ${a.stock} 份　本次消耗 ${n} 份|抵达 ${q.wait.toFixed(1)} 秒　${q.once?'每夜 1 次':'冷却 '+Math.round(q.cd)+' 秒'}|${MODES[a.mode]}　保留 ${a.keep} 份${S.skWhy(k)?'|'+S.skWhy(k):''}`;
  }
  return `txt:${q.name}|${q.desc}|冷却：${Math.round(q.cd)} 秒|${tch() ? '长按' : '右键'}：${G.auto[k] ? '关闭' : '开启'}自动使用`; };
const SKIC = { flare: 'i_flare', rally: 'i_book', lure: 'i_boom', hose: 'i_can', glare: 'i_flare', rapid: 'i_shell', dozer: 'i_pick' };
const setSk = () => { const D=S.devices(), big = S.sups().filter(k => S.sk(k).once), L = S.sups().filter(k => !S.sk(k).once), P = S.deck.filter(k => S.hasSk(k)), sig = [...D.map(k=>k+S.deviceMax(k)+'/'+S.deviceCount(k)), ...[...L,...big].map(k=>[S.sup[k],S.loadFor(S.sup[k]).mode,S.sortie(S.sup[k]),S.supportUnits(S.sup[k]).length].join('/')), ...P, ...Object.keys(G.auto).filter(k => G.auto[k])].join(); if (sig === skSig) return; skSig = sig; const btn = (k, c, pic, key) => `<button class="sp ${c} ${(S.sup[k]?S.loadFor(S.sup[k]).mode:G.auto[k]) ? 'au' : ''}" data-k="${k}"><i class="cv"></i>${im(pic)}<span class="n"></span><kbd>${key}</kbd></button>`;
  const bar = $('.sups', N.e);
  bar.classList.toggle('dense', D.length + L.length + P.length + big.length > 8);
  const kit = D.map(k => {
    const d=DEVICES[k], n=S.deviceCount(k), max=S.deviceMax(k);
    return `<div class="thrower">${btn(k,'tool',d.icon,k==='log'?'Z':'X')}<output></output>${max>1?`<button class="volley" data-v="${k}" aria-label="${d.name}投放数量" data-t="txt:投放数量|最多 ${max} ${d.unit}">×${n}</button>`:''}<small></small></div>`;
  }).join('');
  const heavyBtn=(k,key,c='')=>{
    const id=S.sup[k], max=S.supportUnits(id).length;
    return `<div class="thrower">${btn(k,c,'g_'+id,key)}<output></output>${max>1?`<button class="volley" data-v="${k}" aria-label="出动数量" data-t="txt:出动数量|每件消耗一份补给">×${S.sortie(id)}</button>`:''}</div>`;
  };
  patch(bar, kit + (D.length && L.length ? '<span class="gap"></span>' : '') + L.map((k, i) => heavyBtn(k,i+1)).join('') + (P.length ? '<span class="gap"></span>' : '') + P.map((k, i) => btn(k, 'sk', SZK(k), 'QWE'[i])).join('') + (big.length ? '<span class="gap"></span>' + heavyBtn(big[0],'R','big') : '')); };
const updateKit = (k,b) => {
  const t=b.parentElement, stock=S.deviceStock[k], need=stock<S.deviceCount(k);
  txt($('output',t),num(stock)); cls(t,'low',need); cls(b,'sel',G.aim===k);
  txt($('small',t),G.aim===k && need?'应急补做　'+emergency(k):'');
};
export const SZK = k => AS['i_k_' + k] ? 'i_k_' + k : DEVICES[k]?.icon || SKIC[k] || 'i_boom';
/* ---------- 路上的工事 ---------- */
const FLP = { wire: 'i_rope', mine: 'i_boom', trench: 'i_fuel' }, field = s => { const T = s.type, W = T && FIELD[T]; bdAt(() => { const [x, y] = scr(s.x + .5 * SHX, 60); return [x, y - 20, 1]; }); const costT = k => { const c = S.fldC(s, k); return c ? costs(c) : ''; };
  if (T) { const c = S.fldC(s), b = put(420, `<h3>${W.name}<small>${s.lv} 级</small></h3><p>${W.line(S.fst(s))}</p>${c ? `<p class="dim">下一级：${W.line(S.fst(s, 1))}</p>` : ''}<footer>${c ? `<div class="cost">${costs(c)}</div><button class="btn" ${lackOf(c) ? 'disabled' : ''}>升级</button>` : '<p class="dim">已满级</p>'}</footer>`), q = $('.btn', b); if (q) q.onclick = () => { if (S.buyField(s, T)) { snd.buy?.(); field(s); } }; return; }
  const b = put(520, `<h3>工事<small>道路 ${s.i + 1} 号位</small></h3><div class="fl3">${Object.entries(FIELD).map(([k, W]) => { const w = S.fldWhy(k); return `<button data-k="${k}" class="${w ? 'lk' : ''}" data-t="txt:${W.name}|${W.desc}">${im(FLP[k])}<b>${W.name}</b>${w ? `${im('c_lock', 'lk_')}` : `<span class="cost">${costT(k)}</span>`}</button>`; }).join('')}</div>`); $$('.fl3 button', b).forEach(q => q.onclick = () => { const c = S.fldC(s, q.dataset.k); if (q.classList.contains('lk')) return shakeE(q); if (lackOf(c)) { toast(lackTx(c)); return shakeE(q); } if (S.buyField(s, q.dataset.k)) { snd.buy?.(); bdOff(); } }); };
/* ---------- 每帧 ---------- */
const TGT = { camp: 'i_camp', rats: 'i_tags', shop: 'i_vise', lab: 'i_roll', map: 'i_comp', truck: 'g_vickers' };
const ST6 = ['wood', 'food', 'part', 'ammo', 'shell', 'med', 'build', 'fuel', 'seed', 'book']; let more = 0;
// 五扇门上的进度、提醒
export const dockInfo = () => { const SH = S.kin('shop'), J_ = S.running().filter(j => S.pwAt(S.siteOf(j)) > 0).sort((a, b) => S.jobT(a) - S.jobT(b)), j = J_[0] || S.jobs[0], idle_ = SH.some(q => !S.jobsAt(q).length && S.siteStaff('工坊', q).length), k = S.cur, u = S.ups[0], q = S.sqs.filter(q => q.st), L = S.rats, nl = L.filter(r => S.canLearn(r)).length + (S.canLearn(S.me) ? 1 : 0), idle = L.filter(r => r.at === '休息' && !r.hurt && !r.out && !r.bk).length; return { rats: [0, nl, `txt:鼠鼠|可学习技能：${nl}|空闲：${idle}|受伤：${L.filter(r => r.hurt).length}`], shop: SH.length > 1 ? [j ? (1 - j.left / j.w) * 100 : 0, idle_ ? '!' : 0, 'txt:工坊' + SH.map(q => { const a = S.jobsAt(q)[0]; return `|${siteName(q)}：${!S.siteStaff('工坊', q).length ? '缺少人员' : !a ? '空闲' : `${PG.shop.jn(a)}　${Math.floor((1 - a.left / a.w) * 100)}%`}`; }).join('')] : j ? [(1 - j.left / j.w) * 100, 0, `txt:工坊|${PG.shop.jn(j)}：${Math.floor((1 - j.left / j.w) * 100)}%|剩余：${tim(S.jobT(j))}`] : [0, S.bLv('shop') && !S.jobs.length ? '!' : 0, 'txt:工坊|制造队列为空'], lab: k ? [PG.lab.pct(k), 0, `txt:研究|${S.labName(k)}：${Math.floor(PG.lab.pct(k))}%|剩余：${tim(S.labT(k))}`] : [0, S.bLv('lab') ? '!' : 0, 'txt:研究|没有进行中的研究'], map: [0, S.sqs.some(q => q.res) ? '!' : 0, 'txt:探索' + S.sqs.slice(0, S.sqMax).map((q, i) => `|小队 ${i + 1}：${q.res ? '已返回' : q.st !== 'out' ? q.auto ? q.wait || '休整中' : '待命' : S.sqBack(q) ? '返程中' : '外出中'}`).join('')], camp: u ? [(1 - u.left / u.w) * 100, 0, `txt:营地|${PG.camp.nm(u.k)}：${Math.floor((1 - u.left / u.w) * 100)}%|剩余：${tim(S.upT(u))}`] : [0, 0, 'txt:营地'] }; };
// 一样目标到哪一步了：[写什么, 几成, 现在能不能去做]。材料够不够、正在盖都写在卡上（12-27 她说“收集到木材之后一开始不知道要干啥”）
const trainee = () => {
  const team = [...S.rats,S.me].filter(r => !r.rt);
  const xp = r => r.px[r.job] || 0;
  return team.find(r => S.canLearn(r)) || team.filter(r => !r.out && !r.hurt).sort((a,b) => xp(b) - xp(a))[0];
};
// 要安排岗位、正好有个干这行的在篝火旁等着：先招他
const caller = g => !g.ok && g.sk && S.tutN >= 0 && S.guests.find(r => r.job && r.job === SEAT[g.sk]?.[1] && !S.hireWhy(r.id));
// 专精那组：哪一只的本行有空岗位，他却没在那儿；歇着的先挑
const fitRat = () => { let o = null; for (const r of S.rats) { if (!r.job || SEAT[r.at]?.[1] === r.job || !can1(r) || heavyAt(r) || r.lock) continue; const k = seatsOn().map(roleOf).find(k => SEAT[k][1] === r.job && k !== '训练场' && (S.staff(k).length < S.seatCap(k) || S.staff(k).some(q => q.job !== r.job && can1(q)))); if (k && (!o || r.at === '休息')) o = { r, k }; if (o?.r.at === '休息') break; } return o; };
const specRat = () => S.rats.filter(r => r.job && !r.out && !r.rt).sort((a, b) => b.lv - a.lv)[0];
const gst = g => { if (g.ok) return ['已完成', 100, 0]; const k = g.bk; if (caller(g)) return [`可招募${SEAT[g.sk][1]}`, 100, 1];
  if (g.fit) return [`<b class="n">${Math.floor(g.n)} / ${g.need}</b>`, g.n / g.need * 100, +!!fitRat()];
  if (g.spec) return [specRat() ? '可选定' : '等待归队', 100, +!!specRat()]; if (k) { const u = S.upOf(k), n = S.nextOf(k), w = k === 'wall' || S.bLv(k); if (u) return [u.cr.length ? `${u.expand ? '扩建中' : u.mod ? '改造中' : w ? '升级中' : '建造中'}　${tim(S.upT(u))}` : '缺少鼠鼠', (1 - u.left / u.w) * 100, +!u.cr.length, u]; if (n && n.lk) return ['需要' + n.lk, 0, 0]; const q = n && lackOf(n.c); if (!q && !S.rats.some(r => can1(r) && !r.lock && r.at !== '工地')) return ['没有空闲的鼠鼠', 100, 0]; return q && S.capLack(n.c) ? ['仓库容量不足', S.res[q[0]] / q[1] * 100, 0] : q ? [`${GN[q[0]]} <b class="n">${num(have(q[0]))} / ${num(q[1])}</b>`, S.res[q[0]] / q[1] * 100, 0] : [w ? '可升级' : k === 'farm' ? '可开垦' : '可建造', 100, 1]; }
  if (g.learn) {
    const r = trainee(), level = SLV[0];
    if (r && S.canLearn(r)) return [r.n + ' 可学习',100,1];
    return [r ? `${r.n} 升到 ${level} 级` : '等待归队', r ? 100 * clamp((r.px[r.job] || 0) / XPH[level],0,1) : 0, 0];
  }
  if (g.home) {
    const q = S.sqs.find(v => v.st === 'out');
    if (q) {
      return [S.sqBack(q) ? '返程中' : '探索中', 0, 0];
    }
  }
  if (g.study) {
    if (!S.labSpd) return ['缺少研究员',0,1];
    const busy = [S.cur,S.cur2].includes(g.study);
    return [busy ? `研究中　${tim(S.labT(g.study))}` : '优先研究',PG.lab.pct(g.study),+!busy];
  }
  if (g.supply) {
    const j = S.jobs.find(j=>j.k === 'ammo' && j.g === 'ammo');
    if (!S.shopPw) return ['缺少制造人员',0,1];
    if (j) return [S.running().includes(j) ? `制造中　${tim(S.jobT(j))}` : '排队中',100*(1-j.left/j.w),0];
    const n = S.batch('ammo').part;
    return S.res.part >= n ? ['可制造',100,1] : [`零件 ${have('part')} / ${n}`,100*S.res.part/n,0];
  }
  if (g.target === 'visitors') return !S.bLv('fire') ? ['需要篝火', 0, 1] : S.guests.length ? ['可招募', 100, 1] : ['等待访客', 0, 0];
  if (g.target === 'farm') return ['生长中', 100 * Math.max(0, ...S.plots.map(p => p.g)), 0];
  if (g.target === 'refit') {
    const u = S.ups.find(o => o.mod);
    return u ? [u.cr.length ? (u.expand ? '扩建中　' : '改造中　') + tim(S.upT(u)) : '缺少鼠鼠', (1-u.left/u.w)*100, +!u.cr.length, u] : [S.bLv('radio') ? '电台' : '营地', 0, 1];
  }
  if (g.go === 'truck') return S.truckT > 0 ? [`拆卸中　${tim(S.truckT)}`, (1 - S.truckT / WK.T) * 100, 0] : S.truckWhy() ? [S.truckWhy(), 0, 0] : ['可派出', 100, 1]; const p = Math.min(100, g.n / g.need * 100), t = `<b class="n">${num(Math.floor(g.n))} / ${g.need}</b>`; if (g.sk) return !S.seatCap(g.sk) ? ['未开放', 0, 0] : g.sk === '机枪位' && !S.inv.some(q => q.hp > 0 && GUN[q.g]?.cl === 'hmg') ? ['缺少重机枪', 0, 0] : S.rats.some(can1) ? ['可安排', p, 1] : ['没有空闲的鼠鼠', p, 0];
  if (g.eq) return S.freeIt(q => GUN[q.g]?.cl === g.eq).length && eqRat() ? ['可装备', p, 1] : [t, p, 0];
  if (g.cl && S.bLv('shop')) { const j = S.jobs.find(j => GUN[j.g]?.cl === g.cl), own = j || S.inv.some(q => GUN[q.g]?.cl === g.cl) || [...S.done].some(id => GUN[id]?.cl === g.cl); if (!own) return [S.seatCap('研究所') && S.seated('研究所').length ? '研究中' : '需要研究', 0, 0]; if (j) return S.pwAt(S.siteOf(j)) > 0 ? [`${j.k === 'fix' ? '维修中' : '制造中'}　${tim(S.jobT(j))}`, (1 - j.left / j.w) * 100, 0] : ['缺少制造人员', 0, +S.rats.some(can1)]; const it = S.inv.find(q => q.hp <= 0 && GUN[q.g]?.cl === g.cl), c = it ? { part: S.fixCost(it) } : S.costOf([...S.done].filter(id => GUN[id]?.cl === g.cl)[0]), q = lackOf(c); return q ? [`${GN[q[0]]} <b class="n">${num(have(q[0]))} / ${num(q[1])}</b>`, S.res[q[0]] / q[1] * 100, 0] : [it ? '可维修' : '可制造', 100, 1]; } if (g.go === 'map' && S.sqMax && !S.sqs.some(q => q.st === 'out')) return S.rats.filter(can1).length > 1 ? ['可派出', p, 1] : ['缺少空闲的鼠鼠', p, 0]; return [t, p, g.go === 'shop' && S.bLv('shop') && !S.jobs.length ? 1 : 0]; };
const gic = g => AS[g.target === 'visitors' ? 's_fire' : g.target === 'refit' ? 's_radio' : g.bk === 'wall' ? 'i_wallg' : g.bk === 'farm' ? 'i_seeds' : g.bk ? BLD[g.bk].im[0] : g.sk === '林地' ? 's_saw' : g.sk === '伙房' ? 'f_d_carrot' : TGT[g.go] || 'i_wood'];
const dayUp = P => { const L = S.goals, m = (S.tutN >= 0 && L.find(g => !g.ok && gst(g)[2])) || L.find(g => !g.ok) || L[0], w = $('.want', P.e); txt($('.goal .n', P.e), `第 ${S.night} 夜`); txt($('.goal em', P.e), S.sub.n);
  const wl = L.filter(g => g !== m).map(g => `<button data-g="${g.i}" class="${g.ok ? 'ok' : ''}"><i></i>${g.t}<small>${g.ok ? '' : gst(g)[0]}</small></button>`).join(''); if (P.wl_ !== wl) patch($('.wl_', P.e), P.wl_ = wl); P.goalWork = null; if (m) { const [t, p, go_, work] = gst(m); P.goalWork = work; P.workMeter = w; setTip(w, m.fit ? 'txt:专精|岗位与专精一致，效率随等级提高|' + Object.keys(SEAT).filter(k => S.seatCap(k) && SEAT[k][1] && k !== '工地').map(k => k + '：' + SEAT[k][1]).join('|') : m.spec ? 'txt:专精|主职最高 10 级，副职最高 6 级|主职 3、6、9、10 级各学一项技能|默认跟随经验最高的职业' : ''); w.hidden = false; w.dataset.g = m.i; sty(w, '--p', p.toFixed(3) + '%'); const u = gic(m), i = $('img', w); if (i.src !== u) i.src = u; txt($('span>b', w), m.t); const q = $('small', w); if (q.h_ !== t) patch(q, q.h_ = t); cls(w, 'ok', m.ok); cls(w, 'rdy', go_); } else w.hidden = true;
  const R6 = ST6.filter((k, i) => i < 3 || more && (S.res[k] >= 1 || i < 6)), sg = R6.map(k => k + have(k)).join() + more; if (sg !== P.st_) { P.st_ = sg; patch($('.stock', P.e), R6.map(k => `<span data-t="res:${k}" data-s="b">${im(PIC[k])}<b class="n">${num(have(k))}</b></span>`).join('') + `<button class="mo" data-t="txt:${more ? '收起' : '全部材料'}">${more ? '‹' : '›'}</button>`); }
  const T = dockInfo(); $$('.dk', P.e).forEach(b => { const k = b.dataset.p, [p, n, t] = T[k]; cls(b, 'off_', !dockOn(k)); sty(b, '--p', p.toFixed(1) + '%'); $('.pr', b).style.visibility = p > .1 ? '' : 'hidden'; txt($('u', b), n ? String(n) : ''); $('u', b).style.display = n ? '' : 'none'; b.dataset.t = t; }); $('.ad_ .sky_', P.e).dataset.t = `txt:${SEASON[S.season].n}季　${WX[S.wxId].n}|${WX[S.wxId].d}`; };
// 路边的牌子：今晚来过的高级丧尸排在天色表上
// 挨得太近的并成一个，悬停里列全
const elSet = () => { const L = S.plan.elAll ||= S.plan.el.slice(), { T } = S.plan, seen = new Set(), all = L.map(e => ({ ...e, id: e.tr ? BK[e.bk] : e.pk ? 'pack' : e.kd ? KDK[e.kd] : TYK[e.ty] })).filter(e => { const k = e.id + (e.t / 9 | 0); return !seen.has(k) && seen.add(k); }); elN = []; for (const e of all.sort((a, b) => a.t - b.t)) { const x = 19 + SKX(Math.min(.97, e.t / T)), q = elN[elN.length - 1]; if (q && x - q.x < 46) q.L.push(e); else elN.push({ x, L: [e] }); } for (const P of [N, C]) if (P) patch($('.an_ .els', P.e), elN.map(({ x, L }, i) => `<button class="el" data-i="${i}" style="left:${x.toFixed(1)}px">${im('z_' + (FPIC[(L.find(e => e.tr) || L[0]).id] || 'armor'))}${L.length > 1 ? `<u class="n">${L.length}</u>` : ''}</button>`).join('')); };
const nightUp = () => { setSk(); $$('.sp', N.e).forEach(b => { b.dataset.t = skTip(b.dataset.k); }); txt($('.mor>.n', N.e), `第 ${S.night} 夜`); const w = $('.mor>div', N.e), h = moraleOverview(); if (w._html !== h) patch(w, w._html = h); };
const elUp = P => { cls($('.an_ .sky_', P.e), 'blood', S.wxId === 'blood'); $('.an_ .sky_', P.e).dataset.t = `txt:${SEASON[S.season].n}季　${WX[S.wxId].n}|${WX[S.wxId].d}|清除所有丧尸后天亮`; $$('.an_ .el', P.e).forEach((b, i) => { const { L } = elN[i], e = L[0], d = e.t - S.pt, F = FOES[e.id], known = e.id === 'pack' || S.foe[e.id]; cls(b, 'gone', L[L.length - 1].t < S.pt); cls(b, 'soon', L.some(e => e.t > S.pt && e.t - S.pt < 12)); b.dataset.s = 'b'; if (L.length > 1) { b.dataset.t = 'txt:高级丧尸|' + L.slice(0, 9).map(e => `${e.id === 'pack' ? '精英小队' : S.foe[e.id] ? FOES[e.id].n : '未知丧尸'}：${e.t < S.pt ? '已出现' : Math.ceil(e.t - S.pt) + ' 秒后'}`).join('|') + (L.length > 9 ? `|还有 ${L.length - 9} 批` : ''); return; } b.dataset.t = `txt:${e.id === 'pack' ? '精英小队' : known ? F.n : '未知丧尸'}|${e.id === 'pack' ? '几种高级丧尸结伴进攻' : known ? F.act[0] : '击杀后记入图鉴'}|${d < 0 ? '已出现' : `到达：${Math.ceil(d)} 秒后`}`; b.dataset.s = 'b'; }); };
// 天色条、剩余、几秒入夜、路牌：城墙、营地两边一样（12-27 她说“进了营地就看不到距离多久天黑了”）
const skyUp = (P, night) => { if (night) { const Q = S.plan; orbAt($('.an_ .orb', P.e), S.phase === 'dawn' ? 1 : Math.min(.97, S.pt / Q.T), 0); txt($('.an_ .c .n', P.e), num(Math.max(0, S.foesLeft))); } else { const left = Math.max(0, S.dayLen - S.pt); orbAt($('.ad_ .orb', P.e), clamp(S.pt / S.dayLen, 0, 1), 1); txt($('.ad_ .lf', P.e), left > 90 ? `${Math.ceil(left / 60)} 分钟后入夜` : `${Math.ceil(left)} 秒后入夜`); const o = S.omen, mo = S.moonIn(3), m = mo >= 0 && (o < 0 || o > mo); cls($('.om', P.e), 'on', m || o >= 0 && o < 4); const b = S.intelB, e = $('.om', P.e), t = m ? `txt:血月|${WX.blood.d}|${WX.blood.fx.map(q => q.join('：')).join('|')}` : b ? `txt:${b.name}|${bossDay(b.d)}|${b.tip}|弱点：${FOES[b.k]?.weak.join('、') || ''}` : 'txt:远处有动静|强大的丧尸正在接近'; txt(e, m ? `血月 ${bossDay(mo)}` : b ? `${b.name} ${bossDay(b.d)}` : '远处有动静'); if (e.dataset.t !== t) e.dataset.t = t; } }, bossDay = d => d ? `${d} 夜后来袭` : '今晚来袭';
const sgUp = (P, night) => { const b = $('.sgn', P.e); let t = ''; if (P !== C) { const u = S.ups.find(u => u.k !== 'wall'); if (u) t = `${PG.camp.nm(u.k)}　${tim(S.upT(u))}`; } else cls(b, 'red', night && (S.pile > .72 || S.dent > .35 || S.phase === 'lost')); txt($('small', b), t); };
// 鼠标往那条边靠过来，小牌就探出来一点、整条边亮起来
const sgNear = P => { const b = $('.sgn', P.e), x = G.mouse && G.mouse[0]; cls(b, 'near', x != null && document.body.dataset.touch !== '1' && (P !== C ? x : innerWidth - x) < innerWidth * .075); };
const tch = () => document.body.dataset.touch === '1', TOG = [['塔顶武器', '手动：瞄准后按住射击', () => S.myAuto, () => { S.myAuto = S.myAuto ? 0 : 1; if (S.intro) S.intro.set = 1; }, '自动', '手动'], ['探照灯', '自动照向高级丧尸', () => G.lamp !== 'off', () => { G.lamp = G.lamp === 'off' ? 'auto' : 'off'; }, '自动', '关闭'], ['鼠鼠技能', '手动：点击头顶图标释放', () => S.auto.act, () => { S.auto.act = S.auto.act ? 0 : 1; }, '自动', '手动'], ['守夜方式', '推进：守住后进入下一夜|驻守：重复当前夜晚，零件 −20%', () => S.adv, () => { S.adv = S.adv ? 0 : 1; }, '推进', '驻守']];
const togH = L => L.map(i => `<button data-g="${i}" data-t="txt:${TOG[i][0]}|${TOG[i][1]}" data-s="r"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><span>${TOG[i][0]}<b></b></span></button>`).join(''), togUp = P => $$('.tog button', P.e).forEach(b => { const t = TOG[b.dataset.g], on = !!t[2](); cls(b, 'off', !on); txt($('b', b), on ? t[4] : t[5]); b.hidden = +b.dataset.g === 2 && !S.rats.some(r => S.act(r)) && !S.act(S.me) || +b.dataset.g === 1 && !S.truck; });
Hud.relay = (text,wall) => Talk.relay(text,wall);
Hud.chapter = stage => Talk.chapter(stage);
Hud.frame = dt => {
  hudTick(dt);
  const panel = cur==='camp' ? C : cur==='day' ? D : null;
  if (panel && (panel.siteCount !== S.ups.length || panel.goalWork && !S.ups.includes(panel.goalWork))) {
    panel.siteCount = S.ups.length;
    slow = 0;
  }
  if (panel?.goalWork && S.ups.includes(panel.goalWork)) {
    const u = panel.goalWork;
    sty(panel.workMeter,'--p',((1-u.left/u.w)*100).toFixed(3)+'%');
  }
  Talk.frame(dt,sayT>0); cls(document.body, 'intro', !!S.intro); guide(dt); if (!hud() || G.paused) cross(null);
  if (handoff && (cur !== handoff.page || (S.phase === 'day') !== handoff.day || performance.now() >= handoff.until)) endHandoff();
  if (cur === 'camp' && C) { if (sayT > 0 && (sayT -= dt) <= 0) sayE.classList.remove('on'); if (over.style.display !== 'none') over.style.display = 'none'; hov = -9; const nt = S.phase !== 'day'; cls(C.e, 'nt', nt); if ((slow -= dt) <= 0) { slow = .25; dayUp(C); wxNext(C); sgUp(C, nt); if (nt) elUp(C); } sgNear(C); return skyUp(C, nt); }
  if (sayT > 0 && (sayT -= dt) <= 0) sayE.classList.remove('on'); const night = S.phase !== 'day'; if (!hud()) { if (over.style.display !== 'none') over.style.display = 'none'; hov = -9; return; } if (over.style.display) over.style.display = ''; const want = night ? 'night' : 'day'; if (cur !== want) return go(want, 1); const P = night ? N : D; if ((slow -= dt) <= 0) { slow = .25; togUp(P); siteUp(); wxNext(P); sgUp(P, night); if (night) { nightUp(); elUp(N); } else dayUp(D); } skyUp(P, night); sgNear(P);
  if (night) { cls($('.cue', N.e), 'on', S.intro && !S.intro.sh && !S.intro.s && S.intro.t > .8); $$('.sp', N.e).forEach(b => { const k = b.dataset.k, c = S.cd[k] || 0, T = S.sup[k] ? S.cdOf(S.sup[k]) : S.sk(k).cd; if (DEVICES[k]) updateKit(k,b); else if(S.sup[k]) txt($('output',b.parentElement),num(S.loadFor(S.sup[k]).stock)); cls(b, 'cd', c > 0); sty(b, '--c', c > 0 ? c > 900 ? 0 : Math.round(100 - c / T * 100) : 100); txt($('.n', b), c > 0 && c < 900 ? String(Math.ceil(c)) : ''); cls(b, 'no', !(c > 0) && !!S.skWhy(k)); });
    const b = S.boss, e = $('.boss', N.e); cls(e, 'on', !!b); if (b) { const u = clamp(b.hp / b.mhp, 0, 1), id = BK[b.k]; if (e.dataset.k !== id) { e.dataset.k = id; $$('.hp u', e).forEach((q, j) => sty(q, 'left', gateOf(b.k)[j] * 100 + '%')); $('img', e).src = AS['z_' + FPIC[id]]; txt($('b', e), b.name); txt($('small', e), S.foe[id] ? '弱点：' + FOES[id].weak[0] : ''); } sty($('.hp i', e), 'width', (u * 100).toFixed(1) + '%'); const c = b.ch, bk = $('.brk', e); cls(bk, 'on', !!c || b.sta > 0); cls(bk, 'ok', b.sta > 0); if (c) { txt($('b', bk), `蓄力：${c.n}`); sty($('i', bk), 'width', (clamp(1 - c.got / c.need, 0, 1) * 100).toFixed(1) + '%'); sty(bk, '--t', (c.t / c.T).toFixed(2)); } else if (b.sta > 0) { txt($('b', bk), '已打断　受到伤害 +50%'); sty($('i', bk), 'width', '0%'); } } }
  else sty($('.sun', D.e), '--p', (Math.max(0, S.dayLen - S.pt) / S.dayLen * 100).toFixed(1));
  // 头顶：过热小环、绝活图标、疲劳记号
  for (const s of S.slots) { const r = s.r; if (!r || !s.g) continue; const m = matOf(s); if (!m || m.act === 'gone') continue; const o = s.cooling || s.main?.why === 'hot'; if (night && (o || s.hot > .45 && !s.main)) { const hg = s.main?.g ?? s.g, [x, y] = headAt(s, 62), e = hang('h' + s.i, 'ht w', `<i></i>${im(picOf(hg))}`, x, y); if (e.g_ !== hg) { e.g_ = hg; $('img', e).src = AS[picOf(hg)]; } sty(e, '--p', Math.round(s.hot * 100) + '%'); cls(e, 'o', o); }
    if (S.tired(r) && !o) { const [x, y] = headAt(s, 60); hang('t' + r.id, 'hic2', im('c_zz'), x, y); } if (!night && S.canLearn(r)) { const [x, y] = headAt(s, 60); hang('u' + r.id, 'hic2', im('c_learn'), x, y); }
    if (night && !S.auto.act) [r, s.ldr, ...s.lds.slice(1)].forEach((q, j) => { if (q) acts(q, () => headAt(s, 58), -56 * j); }); }
  if (night && S.dent > .01) { const [x, y] = wallAt(), e = hang('dent', 'dent', `${im('i_brick')}<i></i><b>缺口</b>`, x, y), v = Math.round((1 - S.dent) * 100); sty(e, '--p', v + '%'); cls(e, 'lo', v < 35); cls(e, 'br', v < 1); e.dataset.t = `txt:城墙耐久|${v}%|疾行者、巨汉、重甲丧尸等在墙根砸墙，降到 0 时城墙出现缺口，丧尸从缺口爬上来|天亮后修复`; }
  // 墙上还剩几只：丧尸上来了、有受伤撤下的才显示；一只都没有了，倒数几秒
  if (S.phase === 'night' && !S.intro && (S.gone > 0 || S.over > 0 || S.standN < S.stand0)) { const [x, y] = wallAt(), n = S.standN, e = hang('std', 'dent std', `${im('i_tags')}<b></b>`, x, y + 34); txt($('b', e), S.gone > 0 ? `无人防守 ${Math.max(0, Math.ceil(GRACE - S.gone))}` : `守军 ${n}`); cls(e, 'lo', n <= S.stand0 * .4); cls(e, 'br', S.gone > 0); e.dataset.t = `txt:守军|城墙上：${n}|墙头丧尸：${Math.round(S.over)}|守军全部受伤撤离时城墙失守`; }
  // 工坊、医务室里的绝活没人站在墙上，排在集结铃右边
  if (night && !S.auto.act && !S.intro) S.homeActs().forEach((r, k) => acts(r, bellAt, 62 + k * 56));
  // 集结铃立在墙头左上角那块空木板上，跟城墙一样是场景里的，镜头移开就一起出画面（12-27 她定的位置）：召集中绕一圈倒数，冷却中压暗
  if (S.phase === 'night' && !S.intro) { const [x, y] = bellAt(), w = S.musWhy(), on = S.musT > 0, e = hang('bell', 'skm bel', BSVG + '<i></i><b class="n"></b>', x, y, e => { e.dataset.s = 'r'; e.onclick = () => { hintOff(); if (!S.muster()) { shakeE($('svg', e)); const t = S.musWhy(); if (t) toast(t); } }; }); cls(e, 'cd', !on && !!w); cls(e, 'on', on || !w && (S.over > 0 || S.dent > .4 || S.gone > 0 || S.standN < S.stand0 * .7)); sty(e, '--p', on ? Math.round(S.musT / BELL.T * 100) + '%' : '0%'); txt($('b', e), on ? '' : S.musC > 0 ? String(Math.ceil(S.musC)) : ''); if ((bellQ -= dt) <= 0 || !e.dataset.t) { bellQ = .5; e.dataset.t = `txt:集结铃|召集后勤鼠鼠和小营地民兵上墙防守 ${BELL.T} 秒|可召集：鼠鼠 ${Math.min(12 - S.milN, S.musR.length)}　民兵 ${S.milN}|集结期间后勤停工${S.tiredOn ? `，精力 −${BELL.en}` : ''}|${on ? `剩余：${Math.ceil(S.musT)} 秒` : S.musC > 0 ? `冷却中：${Math.ceil(S.musC)} 秒` : '快捷键：B'}`; } }
  if (night) { if (!S.auto.act) acts(S.me, () => meAt(58), 0); }
  else { const [x, y] = wallAt(), n = S.nextOf('wall'), u = S.upOf('wall'), e = hang('wall', 'skm fld', `${im('i_brick')}<b class="n"></b>`, x, y, e => { e.onclick = () => { hintOff(); wallc(); }; }); txt($('b', e), S.wall ? String(S.wall) : '+'); cls(e, 'up_', !!n && !u && !S.upWhy('wall')); e.dataset.t = `txt:城墙|等级：${S.wall}|${u ? u.cr.length ? `升级中，剩余 ${tim(S.upT(u))}` : '缺少鼠鼠，已停工' : n ? S.upWhy('wall') || '可升级' : '已满级'}`; }
  if (S.truckOn && !S.truck) { const [x, y] = scr(WK.x + 26 + WK.z * SHX, WK.z * SHY + 70), w = S.truckT > 0, e = hang('truck', 'skm fld', im('g_hotch14'), x, y, e => { e.onclick = () => { hintOff(); goal({ go: 'truck' }); }; }); const why = w ? '' : S.truckWhy(); cls(e, 'up_', !w && !why); e.style.opacity = why ? '.68' : ''; e.dataset.t = `txt:抛锚的卡车|${w ? `拆卸中，剩余 ${tim(S.truckT)}` : why || '派鼠鼠拆下车顶的哈奇开斯重机枪'}`; }
  if (!night) for (const s of S.fslots) if (S.fldOpen(s)) { const [x, y] = scr(s.x + .5 * SHX, 42), e = hang('f' + s.i, 'skm fld', `${im(FLP[s.type] || 'i_pick')}<b class="n"></b>`, x, y, e => { e.dataset.t = 'txt:' + (s.type ? FIELD[s.type].name : '工事|布置铁丝网、地雷、燃烧壕'); e.onclick = () => { hintOff(); field(s); }; }), k = s.type + s.lv; if (e.k_ !== k) { e.k_ = k; $('img', e).src = AS[FLP[s.type] || 'i_pick']; txt($('b', e), s.type ? String(s.lv) : '+'); e.dataset.t = s.type ? `txt:${FIELD[s.type].name}|等级：${s.lv}` : 'txt:工事|布置铁丝网、地雷、燃烧壕'; } }
  if (night && G.aim === 'drum' && G.mouse) {
    const z=G.toWorld(...G.mouse)[1]/SHY, n=S.deviceCount('drum');
    for (let j=0;j<n;j++) {
      const lane=spreadLane(z,j,n,.09);
      const [x,y]=scr(18+SHX*lane,SHY*lane);
      const end=scr(202+SHX*lane,SHY*lane)[0];
      const e=hang('lane'+j,'device-guide','',x,y);
      sty(e,'width',Math.round(end-x)+'px');
    }
  }
  ride(); sweep();
  if (twr.classList.contains('on')) placeTower();
  if (ratI !== null) heatBar();
  // 移上去：谁，或者准星
  const q = G.mouse, on = q && !G.aim && !G.trig && !touch && document.body.dataset.over === '1' && ratI === null ? near(...q) : -9; if (on !== hov) { hov = on; if (on > -9) hintAt(() => {
      const s = on === ME ? null : S.slots.find(q=>q.r?.id===on);
      const q=!s && on!==ME && handOf(on);
      if (on!==hov || on!==ME && !s && !q) return;
      const [x,y] = on===ME ? meAt(20) : q?scr(...handAt(q)):headAt(s,20);
      return {r:{x:x-34,y:y-30,w:68,h:60},h:TIPS.rat(on),side:'r'};
    });
    else hintOff(); } const sel = ratI ?? (hov > -9 ? hov : twr.classList.contains('on') ? ME : null); if (sel !== null) { const s = S.slots.find(q => q.r && q.r.id === sel); const h = !s && sel !== ME && handOf(sel); if (sel === ME || s || h) { const [x, y] = sel === ME ? meAt(64) : h ? (([a, b]) => scr(a, b + 47))(handAt(h)) : headAt(s, 64); hang('mk', 'mk3', '', x, y); } }
  G.canvas.style.cursor = hov > -9 ? 'pointer' : G.aim || q && canFire(...q) ? cross(q) ? 'none' : 'crosshair' : cross(null) || '';
};
const acts = (r, at, dx) => { const a = S.actOf(r); if (!a) return; const [x, y] = at(), k = 'a' + r.id, e = hang(k, 'skm on', `${im(a.ic || 'i_boom')}<b class="n"></b>`, x + dx, y, e => { e.dataset.t = `sk:${r.job},${a.n},3`; e.onclick = () => { hintOff(); if (!S.useAct(r)) shakeE(e); }; }); cls(e, 'cd', a.left > 0); txt($('b', e), a.left > 0 ? String(Math.ceil(a.left)) : ''); };
/* ---------- 鼠标、手指点在场景上 ---------- */
const tap = id => { if (id === ME) { hintOff(); return tower(); } if(handOf(id)){hintOff();go('rats');PG.rats.show(id);return;} popr(id); }, useAt = (x, y) => { const [a, b] = G.toWorld(x, y); if(G.aim==='siege' && S.sup.siege==='gustav' && !S.railCanHit(a,b))return toast('超出列车炮射界'); if (S.use(G.aim, a, b)) aim(null); else snd.no?.(); };
// 按住一只鼠拖动就拎起来，没动就松手才算点
let gr = null;
export const pressedRat = () => gr?.i;
const grabRat = (i, e, from) => { hintOff(); popShut(); twr.classList.remove('on'); dragRat(i, e, () => {}, { from }); };
export const holdRat = (i, e, from, click) => { gr = { i, from, click, id: e.pointerId, x: e.clientX, y: e.clientY }; };
addEventListener('pointermove', e => { if (!gr || e.pointerId !== gr.id || Math.hypot(e.clientX - gr.x, e.clientY - gr.y) < 8) return; const q = gr; gr = null; if (q.i !== ME && can1(R(q.i))) grabRat(q.i, e, q.from()); });
addEventListener('pointerup', e => { if (!gr || e.pointerId !== gr.id) return; const q = gr; gr = null; q.click(); });
for (const k of ['pointercancel', 'blur']) addEventListener(k, () => gr = null);
const mateAt = i => { const s = S.slots.find(s => s.r?.id === i), m = s ? matOf(s) : G.hands.find(m=>m.actorId===i); return m ? [m.x + m.z * SHX, S.wallH + m.h + m.z * SHY] : null; };
let finger = -1; const bindScene = () => { const c = G.canvas; addEventListener('pointermove', e => { document.body.dataset.over = e.target === c ? '1' : '0'; if (e.isPrimary) G.mouse = [e.clientX, e.clientY]; }); addEventListener('contextmenu', e => { if (!e.target.closest?.('input,textarea,.dbg')) e.preventDefault(); });
  // iPhone 不认网页里写的“不许缩放”，双指一捏整页就放大了，得在这儿拦
  for (const k of ['gesturestart', 'gesturechange']) document.addEventListener(k, e => e.preventDefault(), { passive: false }); const stop = () => { G.trig = 0; clearTimeout(holdT); }; addEventListener('pointerup', e => { if (e.isPrimary) stop(); }); addEventListener('pointercancel', stop); addEventListener('blur', stop);
  c.addEventListener('pointerdown', e => { if (!e.isPrimary || !hud()) return; touch = e.pointerType === 'touch'; const X = e.clientX, Y = e.clientY; if (e.button) { if (G.aim) return aim(null); return Road.grab(e); } if (performance.now() - (G.shutT || 0) < 60) return; finger = e.pointerId; if (G.aim) { if (touch) { G.mouse = [X, Y]; aimT = 1; return; } return useAt(X, Y); }
    if (touch) { Road.grab(e); tapT = performance.now(); clearTimeout(holdT); const on = near(X, Y, 26), up = on > -9 && on !== ME && can1(R(on)); holdT = setTimeout(() => { if (up && tapT && Road.still()) { Road.drop(); tapT = 0; return grabRat(on, e, mateAt(on)); } if (tapT && Road.still() && canFire(X, Y)) { Road.drop(); tapT = 0; G.mouse = [X, Y]; G.trig = 1; } }, 250); return; } const i = near(X, Y); if (i > -9) return holdRat(i, e, () => mateAt(i), () => tap(i)); if (canFire(X, Y)) { G.mouse = [X, Y]; G.trig = 1; G.tap = 4; } else Road.grab(e); });
  for (const k of ['pointercancel', 'blur']) addEventListener(k, e => { if (k === 'blur' || e.pointerId === finger) aimT = tapT = 0; });
  c.addEventListener('pointerup', e => { if (e.pointerType !== 'touch' || e.pointerId !== finger) return; if (aimT) { aimT = 0; if (G.aim) useAt(e.clientX, e.clientY); return; } if (tapT && !Road.moved) { const i = near(e.clientX, e.clientY, 26); if (i > -9) tap(i); } tapT = 0; }); };
const goalH = () => `<div class="goal"><span><b class="n" style="display:inline"></b><em></em></span><button class="want" data-s="b">${im('i_wood')}<span><b></b><small></small><i class="tape"></i></span></button><div class="wl_"></div><div class="stock"></div></div>`, arcD = () => `<div class="arc ad_">${skyBar(1)}<div class="c"><small class="lf"></small></div><div class="om" data-t="txt:远处有动静|强大的丧尸正在接近" data-s="b">远处有动静</div></div>`, arcN = () => `<div class="arc an_">${skyBar(0)}<div class="c"><span class="n"></span><small>剩余</small></div></div>`, MNB = '<div class="tr"><button class="mn"><i></i></button></div>';
// 进出营地：城墙画面的左边缘、营地画面的右边缘，从上到下整条都能点，露在外头的只有中间一块小牌（12-27 她说“希望的是鼠标往左边边缘滑动随便一点就进营地, 营地切出来也同理”）
export const sgnH = to => `<button class="sgn ${to === 'camp' ? 'l' : 'r'}" data-p="${to}" data-s="b"><i class="tb">${im(to === 'camp' ? 'i_camp' : 'i_wallg')}<b>${to === 'camp' ? '营地' : '城墙'}</b></i><small></small></button>`;
const pauseButton = '<div class="spd"><button data-t="txt:暂停|空格键">Ⅱ</button></div>';
Hud.top = () => pauseButton + goalH() + arcD() + arcN() + MNB + sgnH('wall'); Hud.camp = P => { C = P; P.e.addEventListener('click', onTop(P)); elSet(); slow = 0; };
const onTop = P => e => { const b = e.target.closest('button'); if (!b) return; if (b.closest('.spd')) Hud.pause(); else if (b.classList.contains('mn')) menu(1); else if (b.classList.contains('mo')) { more = !more; dayUp(P); } else if (b.dataset.g !== undefined && b.closest('.goal')) goal(S.goals[b.dataset.g]); else if (b.classList.contains('sgn')) go(b.dataset.p === 'wall' ? wallOf() : 'camp'); };
// 自己开火时的准星（12-27 她说“换弹的时候完全意识不到, 还以为卡住了”）：换弹、装填时子弹图标盖住准星，外圈走进度；没弹药了变红。回 true 就是盖住了，鼠标自己的十字不用画
let xhE; const cross = q => { const s = S.my, G_ = s.G, one = 60 / G_.rpm, on = q && !G.aim && hov === -9 && (G.trig || touch || document.body.dataset.over === '1'), long = G_.mag < 2 && one >= 1, w = !on ? 0 : s.jam > 0 ? s.jam / 2.2 : s.rl > 0 && G_.rl >= 1 ? s.rl / G_.rl : long && s.cd > .05 && !s.dry ? s.cd * S.rlK2(s) / one : 0, dry = on && !(s.rl > 0) && !S.hasRound(s), k = w > 0 ? s.jam > 0 ? 'jm' : 'rl' : dry ? 'dry' : '';
  if (!k) { if (xhE && xhE.k_) { xhE.k_ = ''; xhE.className = 'xh'; } return false; } if (!xhE) document.body.append(xhE = el('div', 'xh', '<i></i><img alt="">')); if (xhE.k_ !== k + s.g) { xhE.k_ = k + s.g; xhE.className = 'xh on ' + k; $('img', xhE).src = AS[k === 'jm' ? 'i_vise' : ['rifle', 'lmg', 'snipe'].includes(G_.kind) ? 'i_ammo' : 'i_shell']; }
  xhE.style.transform = `translate(${(touch ? clamp(q[0], 24, innerWidth - 24) : q[0]).toFixed(1)}px,${(touch ? clamp(q[1] - 56, 24, innerHeight - 24) : q[1]).toFixed(1)}px) scale(${touch ? 1.6 : 1})`; sty(xhE, '--p', (k === 'rl' || k === 'jm' ? (1 - clamp(w, 0, 1)) * 100 : 100).toFixed(1) + '%'); return true; };
export const initHud = () => {
  over = el('div', 'over'); $('#pages').append(over);
  N = page('night', `<div class="shade t"></div><div class="shade b"></div>${arcN()}<div class="boss">${im('z_iron')}<b></b><small></small><div class="hp"><i></i><u></u><u></u></div><div class="brk"><b></b><p><i></i></p></div></div>${MNB}${sgnH('camp')}<div class="cue"><svg viewBox="0 0 40 56"><rect x="2" y="2" width="36" height="52" rx="18" fill="#1b1f20cc" stroke="#f0eadb" stroke-width="3"/><path d="M19 3.500A16.500 16.500 0 0 0 3.500 20v4H19z" fill="#f5b84e"/><path d="M20 3v21M3 24h34" stroke="#f0eadb" stroke-width="2.500"/></svg><b>按住${matchMedia('(hover:none)').matches ? '丧尸' : '左键'}射击</b></div><div class="mor"><b class="n"></b><div></div></div><div class="tog">${togH([0, 1, 2, 3])}</div>${pauseButton}<div class="sups"></div>`, 1);
  D = page('day', `<div class="shade t"></div><div class="shade b"></div>${goalH()}${arcD()}${MNB}${sgnH('camp')}<div class="tog">${togH([3])}</div>${pauseButton}<nav class="dock">${DOCK.filter(d => d[0] !== 'camp').map(d => `<button class="dk" data-p="${d[0]}">${im(d[2])}<span>${d[1]}</span><i class="tape pr"></i><u></u></button>`).join('')}</nav><button class="sun" data-t="txt:开始守夜|提前进入夜晚"><div><b>守夜</b></div><span class="dial"><i></i></span></button>`, 1);
  siteTips(TIPS); siteGauge(N); siteGauge(D);
  sayE = el('div'); sayE.id = 'say'; st.append(sayE);
  new ResizeObserver(() => st.style.setProperty('--say-h', sayE.offsetHeight + 'px')).observe(sayE);
  twr = el('div', 'twr'); rat = el('div', 'rat'); $('.nchip').before(twr, rat); pop(twr, () => twr.classList.remove('on')); pop(rat, popShut);
  for (const P of [N, D]) { P.out = sky => { aim(null); hov = -9; if (sky) return; twr.classList.remove('on'); popShut(); bdOff(); }; P.e.addEventListener('click', onTop(P)); P.e.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.classList.contains('sgn')) return; if (b.closest('.tog')) { TOG[b.dataset.g][3](); togUp(P);  } else if (b.dataset.v) {
      const k=b.dataset.v;
      if (S.sup[k]) { const id=S.sup[k]; S.loadFor(id).qty=S.sortie(id)%Math.max(1,S.supportUnits(id).length)+1; }
      else S.volley[k] = S.deviceCount(k) % S.deviceMax(k) + 1;
      hintOff(); nightUp();
    } else if (b.classList.contains('sp')) fire(b.dataset.k, b); else if (b.classList.contains('sun')) { if (S.truckT>0) toast('拆车小队还没回来'); else if (S.ring()) own(); } else if (b.dataset.p) go(b.dataset.p); }); }
  N.in = () => { slow = 0; elSet(); }; D.in = () => { slow = 0; }; const autoSp = e => { e.preventDefault(); const b = e.target.closest('.sp'); if (!b || e.type === 'contextmenu' && tch()) return; const k = b.dataset.k; const on=S.sup[k]?S.toggleSupport(k):(G.auto[k] = !G.auto[k]); skSig = ''; setSk(); slow = 0; hintOff(); toast(`${S.sk(k).name || SKILLS[k].name} 自动使用已${on ? '开启' : '关闭'}`); }; for (const t of ['contextmenu', 'held']) $('.sups', N.e).addEventListener(t, autoSp);
  rat.onclick = e => { const i = ratI, r = R(i), b = e.target.closest('.am button'); if (!r) return; if (b && b.classList.contains('lk')) { shakeE(b); toast(`${b.textContent} 需要研究`); } else if (b) { S.setAm(r, +b.dataset.k); $$('.am button', rat).forEach(x => x.classList.toggle('on', x === b)); } else if (e.target.closest('.sdw')) pickSide(i, () => popr(i)); else if (e.target.dataset.go) { go('rats'); PG.rats.show(i); } else if (e.target.closest('footer button')) swap(i, () => { go(wallOf()); setTimeout(() => popr(i), 30); }); };
  bindScene();
};
const goal = g => { if (!g) return; if (caller(g)) g = { go: 'camp', target: 'visitors' }; if (g.go === 'truck') { const w = S.truckT > 0; toast(w ? `鼠鼠正在拆机枪，剩余 ${tim(S.truckT)}` : S.truckWhy() || (S.truckGo() ? `${S.truckL.length} 只鼠鼠已出发` : '没有空闲的鼠鼠')); } else if (g.bk === 'wall') { if (cur === 'camp') { go(wallOf()); setTimeout(wallc, 420); } else wallc(); } else if (g.go) { go(g.go); if (g.learn) { const r = trainee(); if (r) PG.rats.show(r.id); } if (g.fit || g.spec) { const r = g.fit ? fitRat()?.r : specRat(); if (r) PG.rats.show(r.id); } if (g.go === 'camp') PG.camp.want(g.target || g.bk || (g.sk === '伙房' ? 'cook' : 'saw')); if (g.study && S.labSpd) PG.lab.focusGun(g.study); if (g.go === 'shop' && !g.sk && S.shopPw) PG.shop.open(g.supply ? 1 : g.cl === 'hmg' ? 2 : 0); } else go('camp'); };
/* ---------- 新手单子没走完：小三角指着下一下该点的东西。还差材料、正在盖就不指 ---------- */
const bdOn_ = () => $('.bd').classList.contains('on'); let gdE; const guide = () => {
  let t = null; if (!S.intro && S.tutN >= 0 && S.phase === 'day' && !$('.menu').classList.contains('on') && !document.body.classList.contains('dragging')) for (const g of S.goals) if (!g.ok && gst(g)[2] && (t = gdAt(g))) break; if (!t) { if (gdE) cls(gdE, 'on', 0); return; } if (!gdE) st.append(gdE = el('div', 'gda'));
  const off = () => cls(gdE, 'on', 0);
  let x, y;
  if (Array.isArray(t)) {
    [x, y] = t;
    if (x < 0 || x > VW || y < 0 || y > VH) return off();
  } else {
    const r = rc(t), scroll = '.bps,.its,.wks,.sci,.pkr,.bd,.guests,.tre,.cardBody';
    let l = Math.max(0, r.x), right = Math.min(VW, r.x + r.w), bottom = Math.min(VH, r.y + r.h);
    y = Math.max(0, r.y);
    for (let p = t.closest(scroll); p; p = p.parentElement?.closest(scroll)) {
      const clip = rc(p);
      l = Math.max(l, clip.x); right = Math.min(right, clip.x + clip.w);
      y = Math.max(y, clip.y); bottom = Math.min(bottom, clip.y + clip.h);
    }
    if (right <= l || y >= bottom) return off();
    x = (l + right) / 2;
  }
  cls(gdE, 'on', 1);
  const m = `translate(${clamp(x, 16, VW - 16).toFixed(1)}px,${Math.max(30, y - 6).toFixed(1)}px)`;
  if (gdE.m_ !== m) gdE.style.transform = gdE.m_ = m;
};
// 新手单子里那把步枪给谁：前排的、探索队的、歇着的，后勤的排最后，别去动守重武器的
const EQO = ['前排', '探索队', '休息'], eqRat = () => S.rats.filter(r => can1(r) && !heavyAt(r)).sort((a, b) => (EQO.indexOf(a.at) + 4) % 4 - (EQO.indexOf(b.at) + 4) % 4)[0];
// 进了那一页以后指哪儿：工坊先添加再点图纸、缺人就指空位；鼠鼠页先挑一只再点岗位；研究页指空着的研究员；探索页指最近的地点、编队、出发
const inPg = g => { const P = PG[g.go].e, q = s => $(s, P); if (g.go === 'map') return q('.end.on .btn') || (q('.tray.on') ? q('.tray.on .bt .btn:not([disabled])') || q('.tray.on .bt .b2') : q('.pnote.on .btn') || q('.pin[data-k="village"]')); if (g.go === 'lab') return g.study && S.labSpd ? q('.ncard.on [data-a="top"]') || q(`.nd[data-g="${g.study}"]`) : q('.rc.emp');
  if (g.learn) return q('.skr .pt.up');
  if (g.fit || g.spec) { const r = g.fit ? fitRat()?.r : specRat(), m = r && q(`.row .ms[data-i="${r.id}"]`), b = m?.getBoundingClientRect(); return !r ? null : m?.classList.contains('on') && q('.row.pick') ? g.fit ? q('.acts button:nth-child(2)') : q('.spec-action') : !q('.row.pick') && b && b.left > 0 && b.right < innerWidth ? m : q(`.hs button[data-i="${r.id}"]`); }
  if (g.sk === '工坊' || ((g.supply || g.cl) && !S.shopPw)) return q('.wk.emp');
  if (g.supply) return q('.sheet.on .amc[data-am="ammo"]') || q('.qt.add');
  if (g.eq) { const r = eqRat(), m = r && q(`.row .ms[data-i="${r.id}"]`), b = m?.getBoundingClientRect(); return !r ? null : m?.classList.contains('on') && q('.row.pick') ? q('.acts button:nth-child(1)') : !q('.row.pick') && b && b.left > 0 && b.right < innerWidth ? m : q(`.hs button[data-i="${r.id}"]`); } if (g.go === 'rats') return g.sk ? q('.row.pick') ? q('.acts button:nth-child(2)') : P.querySelectorAll('.row .ms')[1] : null; if (g.go !== 'shop' || !g.cl) return null; if (S.jobs.some(j => GUN[j.g]?.cl === g.cl)) return S.shopPw > 0 ? null : q('.wk.emp'); if (!q('.sheet.on')) return q('.v1').style.display !== 'none' ? null : q('.qt.add'); return [...P.querySelectorAll('.bp.fix_,.bp[data-g]')].find(b => !b.classList.contains('lk_') && GUN[b.dataset.g || S.itm(+b.dataset.u)?.g]?.cl === g.cl); };
const gdAt = g => {
  if (caller(g)) g = { go: 'camp', target: 'visitors' };
  const hd = cur === 'day', cp = cur === 'camp', B = $('.bd'), k = g.bk || (g.sk === '林地' ? 'saw' : ''), kt = g.sk === '伙房', sg = () => hd ? $('.sgn .tb', D.e) : cp ? null : $('.rail [data-p="camp"]');
  const pk_ = $('.pkr'); if (pk_.classList.contains('on')) return pk_.classList.contains('specialty') ? g.spec && $('.spec-list .current', pk_) : pk_.classList.contains('jobs') ? g.fit ? fitRat() && $(`.jc[data-k^="${fitRat().k}"]:not(.cur)`, pk_) : g.sk && $(`.jc[data-k^="${g.sk}"]:not(.cur)`, pk_) : g.sk || g.cl ? $('.pkr.rts .g button') : null; if (B.classList.contains('on')) {
    if (g.target === 'visitors') return $('.guests [data-hire]:not([disabled]), .callers', B);
    // 改造要走四步：打开蓝图、挑一样部件、安装、派鼠
    if (g.target === 'refit') {
      const link = $('.mod-link', B), fit = $('.apply', B);
      if (link || fit) return link || (fit.disabled ? $('.proposal:not([disabled])', B) : fit);
      return $('.ndr', B) ? $('.cd_ button', B) : $('.btn:not([disabled])', B);
    }
    const h = $('h3', B)?.textContent || '', n = kt ? '伙房' : k === 'wall' ? '城墙' : k ? BLD[k].n : ''; return !n || !h.startsWith(n) ? null : g.sk ? $('.hd_ .q:not([data-all])', B) : $('.ndr', B) ? $('.cd_ button', B) : $('.btn:not([disabled])', B); } if (twr.classList.contains('on') || rat.classList.contains('on')) return null;
  if (g.eq && SW && cur === 'shop') { const P = PG.shop.e, b = [...P.querySelectorAll('.v1 .peg:not(.no):not(.brk):not(.cur)')].find(b => GUN[b.dataset.g]?.cl === g.eq && S.freeIt(b.dataset.g).length); return b || $('.v1 .lines button', P); }
  if (g.target) return !cp ? sg() : g.target === 'visitors' ? $('.visitorPin:not([hidden])', C.e) : g.target === 'refit' && S.bLv('radio') ? C.at('radio') : null;
  if (kt) return cp ? C.at('cook') : sg(); if (k === 'wall' || g.go === 'truck') return hd ? POOL[k || 'truck'] || null : cp ? $('.sgn .tb', C.e) : null;
  if (k && k !== 'wall' && S.upOf(k)) return cp ? $(`.tm[data-k="${k}"]`, C.e) : sg(); if (k) return !cp ? sg() : $('.shelf', C.e).classList.contains('on') ? $(`.it[data-k="${k}"]`, C.e) : S.bLv(k) || BLD[k].fix ? C.at(k) : $('.tg', C.e); if (cur === g.go) return inPg(g); return cur === g.go ? null : hd ? $(`.dk[data-p="${g.go}"]`, D.e) : $(`.rail [data-p="${g.go}"]`); };
Hud.pause = () => { G.paused = !G.paused; snd.hold(G.paused); $$('.spd button').forEach(b => { txt(b, G.paused ? '▶' : 'Ⅱ'); b.dataset.t = 'txt:' + (G.paused ? '继续' : '暂停') + (tch() ? '' : '|空格键'); }); document.body.classList.toggle('paused', G.paused); if (!pz) { pz = el('button', 'pz', '<b>已暂停</b><small></small>'); st.append(pz); pz.onclick = () => Hud.pause(); } txt($('small', pz), tch() ? '点击继续' : '按空格键或点击继续'); pz.classList.toggle('on', G.paused); }; let pz;
Hud.key = e => { if (e.key.toLowerCase() === 't' && !e.repeat && siteGo()) return; const k = e.key.toLowerCase(); if (cur === 'night') { if (k === 'g') return $('.tog button', N.e)?.click(); if (k === 'b') return POOL.bell?.click(); const n = '123456789'.indexOf(k), q = 'qwe'.indexOf(k), L = $$('.sp:not(.sk):not(.big):not(.tool)', N.e), P = $$('.sp.sk', N.e), b = k==='z' || k==='x' ? $('.sp[data-k="'+(k==='z'?'log':'drum')+'"]',N.e) : n >= 0 && k ? L[n] : q >= 0 ? P[q] : k === 'r' ? $('.sp.big', N.e) : null; if (b) return b.click(); } if (k === ' ') { e.preventDefault(); if (!e.repeat) Hud.pause(); } };
Hud.newNight = () => { skSig = ''; elSet(); slow = 0; };
