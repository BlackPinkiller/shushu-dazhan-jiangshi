// 一趟探索按钟点怎么过：白天走、天黑扎营、一处一处地搜，每件事都真的过掉几小时。
// 走到哪件事，才叫 scout.js 的 stepper 判哪件（那边只管几率和收获，不知道钟点）；离线就把钟点一口气拨到底，走的是同一段。
// 日志（fieldtext.js）、地图（fieldmap.js）、什么时候到家都照 G.acts 这一串。改了跑 node tools/journey.mjs
import { clamp, rand } from './base.js';
const J = a => (rand() - .5) * 2 * a, rb = (a, b) => a + (b - a) * rand();
const DUSK = 21, REST = 8.6, DAY = 24 - REST;
// 出门的时候几点（6 点到第二天 6 点）
export const startClock = G => 6 + 24 * (G.t0 || 0);

/* G.acts 一条一件事：a 做什么（walk camp hide look find climb fight heal deal），t 第几小时开始，h 几小时，u 路上走到几成 [从, 到]，
   back 往回走，at 路上还是屋里，p 哪一处，i 对着第几条战报，x 顺带说的几条，lead 开头先说的几条，in 睡屋里，open 守着等天亮，bell 第几小时铃铛响
   战报 e.t 是那件事见分晓的钟点；e.g 当时到手、丢掉的 [[东西, 多少]]。G.sup 是口粮、弹药、背包各剩几成 */
export const depart = (G, R, o) => {
  Object.assign(G, { t0: o.t0, j: J(2.8), acts: [], sup: [], f: o.f, w: o.w, sc: { t: 0, n: 0, u: 0, j1: J(.7), j2: J(.6), out: G.v.left, back: o.back, stay: R.P.stay, bag: o.spots } });
  const [s] = zone(G); G.sc.sp = 1 / (s + DAY * (G.sc.out - 1) + 3); note(G, R, 0);
};
// 下一夜几点睡、几点起。出门太晚的当晚不睡，走到第二天天黑；最后一夜早点起，留出走回来的工夫
const zone = G => {
  const { sc, v } = G, m = sc.n + 1, c0 = startClock(G), c = c0 > 25 ? DUSK + 24 : DUSK;
  let s = c + 24 * (m - 1) - c0 + sc.j1, e = s + REST + sc.j2; if (m === 1) s = Math.max(s, 3);
  const fin = v.back ? v.left < 1.05 : sc.back < 1.05 && (v.ph === 'quit' || v.ph === 'spot' && v.s >= sc.stay - 1);
  if (fin) { const H = 24 * m + G.j; e = Math.min(e, H - 2.6); s = Math.min(s, e - 4.6); }
  s = Math.max(s, sc.t); return [s, Math.max(e, s + (fin ? 1.5 : 4))];
};
const put = (G, a, h, o = {}) => { const { sc, v } = G, q = { a, t: sc.t, h, u: [sc.u, sc.u], ...sc.at === 'in' && { at: 'in' }, ...(v.back || sc.home) && { back: 1 }, ...o }; G.acts.push(q); sc.t += h; return q; };
// 手上这件拖长一截。s 记着本来打算多久，日志照它写，写过的话不会因为后来拖长了就换一句
const grow = (q, h) => { q.s ??= q.h; q.h += h; };
// 走一段。to 是走到几成（到地方、到家才给），平常照每小时走多少算
const walk = (G, h, to) => {
  if (h < .02) return;
  const { sc } = G, last = G.acts[G.acts.length - 1], u = to ?? clamp(sc.u + (sc.home ? -1 : 1) * sc.sp * h, sc.home ? .02 : 0, sc.home ? 1 : .985);
  if (last?.a === 'walk' && !!last.back === !!sc.home && sc.hook === undefined && last.u[1] === sc.u && Math.abs((u - sc.u) / h - (last.u[1] - last.u[0]) / last.h) < 1e-6) { grow(last, h); last.u[1] = u; sc.t += h; sc.u = u; return last; }
  const q = put(G, 'walk', h, { u: [sc.u, u] }); if (sc.hook !== undefined) { q.i = sc.hook; G.log[q.i].t = q.t; delete sc.hook; } sc.u = u; return q;
};
const FIGHT = new Set(['road', 'rout', 'push', 'raid', 'screen']), EARLY = new Set(['contact', 'relief', 'path']);
// 东西到手、丢了多少，照回营入库那套数折好记在那件事上；背包还剩几成跟着记一笔
const note = (G, R, t) => { const v = G.v, P = R.P, m = R.bag(); G.sup.push([t, P.kit.food ? v.food / P.kit.food : 0, P.kit.ammo ? v.ammo / (P.kit.ammo * 3) : 0, v.cargo / (v.cargo + Math.max(0, m) || 1)].map(x => Math.round(x * 100) / 100)); };
const tally = G => { const o = {}; for (const i of G.items) if (typeof i === 'string') o[i] = (o[i] || 0) + 1; for (const k in o) o[k] = Math.max(1, Math.round(o[k] * (G.f[k] || 1))); return o; };
// 叫 stepper 判下一步，回来的是新出的几条战报
const judge = (G, R) => {
  const n = G.log.length, a = tally(G), med = G.v.med, mt = G.met.length; R.step();
  const b = tally(G), g = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (b[k] || 0) - (a[k] || 0); if (d) g.push([k, d]); } if (G.v.med < med) g.push(['med', G.v.med - med, 1]);
  const L = []; for (let i = n; i < G.log.length; i++) L.push(i);
  const e = L.map(i => G.log[i]).find(e => FIGHT.has(e.k) || e.k === 'search'); if (e && g.length) e.g = g;
  return { L, mt };
};
const main = (G, L) => L.find(i => !EARLY.has(G.log[i].k) && G.log[i].k !== 'radio' && G.log[i].k !== 'hungry' && G.log[i].k !== 'rest');
const stamp = (G, L, t, mt) => { for (const i of L) G.log[i].t ??= t; if (mt !== undefined) for (let i = mt; i < G.met.length; i++) G.met[i].t = t; };
// 一场仗：打、包扎。L 是这一步出的战报，头一条正经的是主
const battle = (G, R, L, h, o = {}) => {
  const i = main(G, L), e = G.log[i], q = put(G, 'fight', h, { i, ...o }), a = L.filter(j => j < i && EARLY.has(G.log[j].k)), b = L.filter(j => j > i && G.log[j].k === 'radio');
  if (a.length) { q.lead = a; stamp(G, a, q.t + h * .3); } e.t = q.t + h * .8; if (b.length) { q.x = b; stamp(G, b, q.t + h * .95); }
  note(G, R, e.t); if (e.hurt || e.band) put(G, 'heal', rb(.6, .9), { of: i, ...o, i: undefined });
  return e;
};
// 路上碰见什么。dark 是半夜在帐篷边上
const meet = (G, R, dark) => {
  const { L } = judge(G, R); if (!L.length) return;
  const turn = L.findIndex(i => G.log[i].k === 'turn'); if (turn >= 0) G.sc.hook = L.splice(turn, 1)[0];
  const i = main(G, L), e = G.log[i]; if (!L.length) return;
  if (FIGHT.has(e?.k)) return battle(G, R, L, rb(.9, 1.5), dark ? { camp: 1 } : {});
  const q = dark ? null : put(G, 'hide', rb(1, 1.6), { i: i ?? L[0] });
  if (q) stamp(G, L, q.t); else { const c = G.acts[G.acts.length - 1]; (c.x ||= []).push(...L); stamp(G, L, G.sc.t); }
};
const spotName = sc => { const L = sc.bag; return L.length ? L[sc.sn = (sc.sn ?? -1) + 1] ?? L[sc.sn % L.length] : ''; };
// 往回走之前：卫生员、路边发现的东西，然后动身
const quit = (G, R) => {
  const { sc, v } = G; judge(G, R); const L = G.log.map((e, i) => i).filter(i => G.log[i].t === undefined), tr = L.filter(i => G.log[i].k === 'trace');
  if (tr.length) { const q = put(G, 'find', 2, { i: tr[0], trace: 1, p: sc.p }); stamp(G, tr, q.t + .5); }
  const po = L.filter(i => G.log[i].k === 'post'); if (po.length) { const q = put(G, 'find', 1.6, { i: po[0], trace: 1 }); stamp(G, po, q.t + .4); }
  const w = G.log.findLastIndex(e => e.k === 'leave' || e.k === 'turn'); if (sc.hook === undefined && w >= 0) sc.hook = w;
  const x = L.filter(i => G.log[i].k === 'path'); home(G, v.left, x);
};
const home = (G, legs, x = []) => {
  const { sc } = G; sc.home = 1; sc.at = 'road'; sc.back = legs;
  const c0 = startClock(G), [s, e] = zone(G), tail = Math.max(2.6, (c0 > 25 ? c0 - 24 : c0) - 5.6 + G.j);
  const far = legs < 1.05 ? Math.max(1, s - sc.t) + Math.max(1.5, 24 * (sc.n + 1) + G.j - e) : Math.max(1, s - sc.t) + DAY * (legs - 1) + tail;
  sc.sp = sc.u / far; const h = Math.min(.5, Math.max(.05, s - sc.t)), q = walk(G, h); if (x.length && q) { q.x = x; stamp(G, x, q.t + .1); }
};
// 往后推一步，一步推出一两件事
const DO = {
  // 一步只做到下一件要判的事跟前：先走到天黑，天黑了再判这一夜
  leg(G, R) {
    const { sc } = G, [s, e] = zone(G); if (s - sc.t > .05) return walk(G, s - sc.t);
    const { L } = judge(G, R); sc.n++; sc.j1 = J(.7); sc.j2 = J(.6); note(G, R, sc.t);
    // 十回里有四回是半夜在帐篷边上碰见的，别的都在路上。有飞机、炮班接应的放白天
    const D = e - s, dark = D > 4.4 && !R.P.offer && !R.P.sk?.airCover && rand() < .4, h = dark ? D * rb(.42, .62) : D, c = put(G, 'camp', h, G.w?.guard && { ring: 1 }); if (dark) sc.dark = D - h;
    if (L.length) { c.x = L; L.forEach((i, j) => { G.log[i].t = G.log[i].k === 'rest' ? c.t + c.h * .97 : c.t + .1 + j * .2; }); }
  },
  meet(G, R) {
    const { sc, v } = G;
    if (sc.dark) { const left = sc.dark, n = G.acts.length, c = G.acts[n - 1]; delete sc.dark; meet(G, R, 1); if (v.ph === 'quit') return; if (G.acts.length === n) { grow(c, left); sc.t += left; } else { const h = left - (sc.t - c.t - c.h); if (h > .3) put(G, 'camp', h, { open: 1, ...c.ring && { ring: 1 } }); } return; }
    if (sc.near) { delete sc.near; return meet(G, R, 0); }
    const last = v.back && v.left < .05, near = !v.back && v.left < .05, room = last ? 24 * sc.n + G.j - sc.t : near ? rb(2.2, 3.6) : zone(G)[0] - sc.t; if (near) sc.need = sc.t + room;
    sc.near = 1; walk(G, Math.max(.3, room * rb(.25, .6)));
  },
  site(G, R) {
    const { sc, v } = G; if (sc.u < 1) return walk(G, Math.max(.6, (sc.need ?? sc.t) - sc.t), 1); sc.at = 'in';
    const { L, mt } = judge(G, R), d = L.find(i => G.log[i].k === 'deal');
    if (d === undefined) { const q = put(G, 'look', rb(.8, 1.3), { i: L[0] }); stamp(G, L, q.t, mt); return; }
    const [s] = zone(G), q = put(G, 'deal', v.ph === 'stay' ? Math.max(3.4, s - sc.t) : rb(2.6, 3.8), { i: d, lead: [L[0]], x: L.slice(2) }); G.log[L[0]].t = q.t; G.log[d].t = q.t + 1; stamp(G, L, q.t + Math.min(q.h * .7, 3), mt); note(G, R, q.t + 1);
  },
  stay(G, R) { const { sc } = G, [s, e] = zone(G); if (s - sc.t > .05) { grow(G.acts[G.acts.length - 1], s - sc.t); sc.t = s; return; } const { L, mt } = judge(G, R); sc.n++; const c = put(G, 'camp', e - s, { in: 1, x: L }); L.forEach((i, j) => { G.log[i].t = c.t + c.h * Math.min(.95, .05 + j * .3); }); stamp(G, L, c.t, mt); note(G, R, c.t); },
  spot(G, R) {
    const { sc, v } = G, rest = 3 - v.k, [s] = zone(G), h = clamp((s - sc.t - (v.s >= sc.stay - 1 ? 2.2 : 0)) / rest, 2.2, 5.2) * rb(.88, 1.12);
    const p = sc.p = spotName(sc), { L, mt } = judge(G, R), i = main(G, L), e = G.log[i];
    const extra = L.filter(j => j > i && (G.log[j].k === 'stray' || G.log[j].k === 'reunion'));
    if (e.k !== 'search') { battle(G, R, L.filter(j => G.log[j].k !== 'leave'), rb(1, 1.6), { p }); return; }
    const t0 = sc.t; if (e.fight) { battle(G, R, L.filter(j => !extra.includes(j) && G.log[j].k !== 'leave'), rb(.9, 1.4), { p, pre: 1 }); delete e.t; }
    const w = Math.max(1.6, h - (sc.t - t0)), q = put(G, e.sk === 'climb' ? 'climb' : 'find', w, { i, p, ...extra.length && { x: extra } });
    e.t = q.t + w * rb(.35, .5); extra.forEach((j, k) => { G.log[j].t = q.t + w * Math.min(.95, .78 + .1 * k); }); stamp(G, extra, q.t + w * .8, mt); note(G, R, e.t);
  },
  night(G, R) {
    const { sc } = G, [s] = zone(G), last = G.acts[G.acts.length - 1], gap = Math.min(1.8, s - sc.t); if (gap > .05 && !sc.idle && last.a !== 'fight') { sc.idle = 1; grow(last, gap); sc.t += gap; return; } delete sc.idle;
    const [, e] = zone(G), { L } = judge(G, R); sc.n++; sc.j1 = J(.7); sc.j2 = J(.6); sc.wake = e; sc.tent = +(!!G.w?.guard || rand() < .35); note(G, R, sc.t);
    const c = put(G, 'camp', (e - sc.t) * rb(.42, .62), { p: sc.p, ...!sc.tent && { in: 1 }, ...G.w?.guard && { ring: 1 }, ...L.length && { x: L } }); L.forEach((i, j) => { G.log[i].t = G.log[i].k === 'rest' ? c.t + c.h * .97 : c.t + .1 + j * .2; });
  },
  raid(G, R) {
    const { sc, v } = G, c = G.acts[G.acts.length - 1], { L } = judge(G, R), e = G.log[L[0]], o = { p: sc.p, ...!sc.tent && { in: 1 }, ...G.w?.guard && { ring: 1 } };
    if (!e || e.k === 'bell') { if (e) { c.bell = sc.t - c.t; c.i = L[0]; e.t = sc.t; } const left = Math.max(.5, sc.wake - sc.t); grow(c, left); sc.t += left; return; }
    battle(G, R, L, rb(.9, 1.3), { ...o, camp: 1 }); if (v.ph !== 'quit') put(G, 'camp', Math.max(.6, sc.wake - sc.t), { ...o, open: 1 });
  },
  quit,
  end(G, R) {
    const { sc } = G, H = sc.H ?? Math.max(sc.t + .8, 24 * sc.n + G.j), { L } = judge(G, R), q = walk(G, H - sc.t, 0); if (L.length) { (q.x ||= []).push(...L); stamp(G, L, q.t + q.h - (H - sc.t0 || 1) * .4); for (const i of L) { G.log[i].t = H - Math.min(2, (H - q.t) * .5); G.log[i].at = .22; } }
    sc.t = G.H = H; q.h = H - q.t; delete sc.bag; delete sc.sp;
  },
};
// 把钟点拨到 h：手上的事做完了才判下一件
export const drive = (G, R, h) => { let n = 0; while (!G.done && G.sc.t <= h) { DO[G.v.ph](G, R); if (++n > 4000) throw new Error('小队走不完 ' + G.v.ph); } return G; };
// 半路叫回来：手上这件停下，已经见了分晓的照算，后面的不再发生。back 还要过几夜
// 仗打完了，还没搜着就叫回来：搜到的东西、找着的鼠都还没发生，退回去。贸易站还没成交的也一样
const undo = (G, h) => {
  const un = G.un; delete G.un; const late = (k, n = 0) => G.log.findIndex((e, i) => i >= n && e.k === k && e.t > h), d = late('deal');
  if (d >= 0) { G.deal = 0; G.log[d].cut = 1; }
  const i = un ? late('search', un.log) : -1; if (i < 0) return; const had = G.sup.findLast(s => s[0] <= h)?.[3] ?? 0;
  G.items = un.items; G.who = un.who; G.spots = un.spots; G.v.cargo = un.cargo; if (G.big) G.big.length = un.big; G.met.length = un.met; G.log[i].cut = 1;
  for (const s of G.sup) if (s[0] > h) s[3] = had; for (let j = un.log; j < G.log.length; j++) if (['stray', 'reunion'].includes(G.log[j].k)) G.log[j].dup = 1;
};
export const callBack = (G, R, h, legs) => {
  drive(G, R, h); undo(G, h); const { sc } = G, k = actAt(G.acts, h), q = G.acts[k], late = G.log.map((e, i) => i).filter(i => (G.log[i].t ?? 1e9) > h), u = roadAt(G, h);
  G.acts.length = k + 1; q.s ??= q.h; q.h = Math.max(.02, h - q.t); if (q.a === 'walk') q.u = [q.u[0], u]; if (q.bell > q.h) delete q.bell; delete sc.hook;
  const own = new Set([q.i, ...q.x || [], ...q.lead || []]); for (const i of late) { G.log[i].t = h; if (!own.has(i) && G.log[i].k !== 'leave') (q.x ||= []).push(i); }
  for (const s of G.sup) s[0] = Math.min(s[0], h); for (const m of G.met) if (m.t > h) m.t = h;
  // 本来已经说了要走的那句不要了，改口说收到命令
  while (['leave', 'turn'].includes(G.log[G.log.length - 1]?.k)) G.log.pop();
  sc.t = q.t + q.h; sc.u = u; const n = G.log.length; delete R.P.offer; R.recall(legs); G.log[n].t = sc.t; sc.hook = n;
  if (!legs) { sc.H = sc.t + Math.max(.8, h); sc.home = 1; sc.at = 'road'; sc.sp = u / (sc.H - h); for (let i = n + 1; i < G.log.length; i++) G.log[i].t = h; } else home(G, legs);
  return drive(G, R, h);
};
export const actAt = (A, h) => { let i = A.length - 1; while (i > 0 && A[i].t > h) i--; return Math.max(0, i); };
export const roadAt = (G, h) => { const q = G.acts?.[actAt(G.acts, h)]; return q ? q.u[0] + (q.u[1] - q.u[0]) * clamp((h - q.t) / (q.h || 1)) : 0; };
export const nightsAt = (G, h) => { let n = 0, t = -9; for (const q of G.acts) if (q.a === 'camp' && q.t <= h && q.t - t > 12) { n++; t = q.t; } return n; };
// 改版以前就在外头的小队：结果当时全算好了，照夜数摊到钟点上，走完这一趟就没有了
export const adopt = (G, t0) => {
  const N = Math.max(1, G.nights), arr = G.log.find(e => e.k === 'arrive')?.night, turn = G.turn ?? Math.max(1, N - (G.outbound || 1)), out = arr ?? turn, acts = [];
  const add = (a, t, h, u, o) => acts.push({ a, t, h, u, ...o });
  // 没走到就折返的，只当走了六成；头尾都收在这一趟里
  const far = arr === undefined && G.turn !== undefined && !G.spots ? .6 : 1;
  for (let n = 0; n <= N; n++) {
    const a = n ? 24 * n - (n === N ? 9 : 4) : 0, b = n < N ? 24 * n + 15 : 24 * N, back = n >= turn && n > 0 ? 1 : 0, at = !back && arr !== undefined && n >= arr, L = G.log.map((e, i) => i).filter(i => Math.max(0, Math.min(N, G.log[i].night || 0)) === n);
    const U = t => far * clamp(back ? 1 - (t - 24 * turn) / (24 * Math.max(1, N - turn)) : t / (24 * Math.max(1, out)));
    if (n) add('camp', a, 5, [U(a), U(a)], { ...at && { in: 1, at: 'in', p: '' }, ...back && { back } }); const t = n ? a + 5 : 0, m = Math.max(1, L.length), h = (b - t) / m;
    if (!L.length) add('walk', t, b - t, [U(t), U(b)], back ? { back } : {}); L.forEach((i, j) => { const e = G.log[i], x = t + j * h, k = FIGHT.has(e.k) ? 'fight' : e.k === 'search' ? 'find' : e.k === 'deal' ? 'deal' : e.k === 'arrive' ? 'look' : 'walk'; e.t = x + (k === 'find' ? h * .4 : k === 'fight' ? h * .6 : 0); add(k, x, h, [U(x), k === 'walk' ? U(x + h) : U(x)], { i, ...back && { back }, ...at && { at: 'in', p: '' } }); });
  }
  acts[acts.length - 1].h = 24 * N - acts[acts.length - 1].t; for (const m of G.met || []) m.t = 24 * m.night;
  return Object.assign(G, { t0, j: 0, acts, sup: [], H: 24 * N, done: 1, sc: { t: 24 * N, n: N } });
};
