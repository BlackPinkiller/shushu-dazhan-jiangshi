// 拎着鼠鼠换岗位：真的提在鼠标上，放到哪个工位、哪座房子就去哪儿。从鼠鼠页拎起来的，原来的筛选、横向位置和战场镜头都保留
import { $, $$, G, K, S, R, VW, VH, st, pt, scr, el, hintOff, can1, jobGroup, postJob, refresh, cur } from './uikit.js'; import { snd } from './audio.js';
import { SEAT, ORD } from './rats.js';
import { sgnH } from './uihud.js';
import { wheelDelta } from './road.js';
import { Lift } from './lift.js';
import { SHX, SHY, clamp } from './base.js'; 
import { at, toW, plotAt, inR, PLOTS, KIT } from './lot.js';
import { workLabel } from './placement.js';

const HOUSE = { 工坊: 'shop', 研究所: 'lab', 林地: 'saw', 训练场: 'board', 医务室: 'med', 探索队: 'radio', 休息: 'fire' };
const RING = [...Array(8)].map((_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
const LOAD = [8, 17, 23, 4, 18, 22, 12, 16, 24, 1, 19, 21, 15, 20, 14];

// 墙上每个工位：站在哪儿，现在是谁
function seats(me) {
  const out = [], put = (key, s, dx, r) => out.push({ key, i: s.i, x: s.x + dx + s.z * SHX, y: S.wallH + s.y + s.z * SHY, r: r && !r.mil && r !== me ? r : null });
  for (const key of ['前排', '机枪位', '防空位', '后排']) for (const i of ORD[key].slice(0, S.seatCap(key))) { const s = S.slots[i]; if (!s.r || s.r === me || s.r.at === key) put(key, s, 0, s.r); }
  const hands = LOAD.map(i => S.slots[i]).filter(s => s.r && s.r !== me && (s.main?.G || s.G)?.ld && !s.du).slice(0, S.seatCap('装填手'));
  for (const s of hands) put('装填手', s, -44, s.lds[0]);
  return out;
}
// 营地每个岗位：在哪座房子，牌子挂在哪儿
function house(key) {
  const [k, site] = key.split('@');
  if (k === '菜地') { const N = G.yard.workPlots(), A = (N.length ? N : [0]).map(i => at(...PLOTS[i])), m = q => A.reduce((a, p) => a + p[q], 0) / A.length; return { x: m(0), y: m(1), tx: m(0), ty: m(1) + 30, on: (x, y) => A.length && G.yard.workPlots().includes(plotAt(x, y)) }; }
  if (k === '伙房') return { x: (KIT[0] + KIT[2]) / 2, y: KIT[1] + 20, tx: (KIT[0] + KIT[2]) / 2, ty: KIT[1] + 96, on: (x, y) => inR(KIT, x, y) };
  const b = site || S.kin(HOUSE[k])[0], p = b && S.spotOf(b);
  if (!p) return null;
  const [x, y] = toW(p.x, p.y), l = workLabel(S, b, 116), [tx, ty] = toW(l.x, l.y);
  const all = site ? [site] : S.kin(HOUSE[k]);
  return { x, y, tx, ty, on: (x, y) => all.some(b => S.spotOf(b) && S.occupies(b, x, y)) };
}

// from：从场景里拎起来的，写它原来站在哪儿 [x, y]，没放成就回那儿；从鼠鼠页拎的写 px，它在页面上画了多高
export function dragRat(i, start, done, { px = 0, from = null } = {}) {
  const r = R(i), id = start.pointerId, ac = new AbortController();
  const layer = el('div', 'post-scene', '<svg class="spots"></svg><div class="post-tags"></div><div class="post-ghost"><b><span></span><i></i></b></div>');
  const tags = $('.post-tags', layer), rings = $('.spots', layer), ghost = $('.post-ghost', layer), tape = $('b', ghost);
  const lift = G.lift = new Lift(r, start.clientX, start.clientY, { px, touch: start.pointerType === 'touch', foot: from && G.toScreen(...from) }), home = cur;
  let sign, delay, landing = false, wheel = 0, last = 0, L = [], aim = null, no, over = false, sig = '', frame = 0;
  const active = () => !ac.signal.aborted, camp = () => G.staffView === 'camp';
  const close = () => {
    if (!active()) return;
    clearTimeout(delay); cancelAnimationFrame(frame);
    ac.abort();
    if (st.hasPointerCapture(id)) st.releasePointerCapture(id);
    layer.remove();
    document.body.classList.remove('dragging', 'posting');
    G.staffView = ''; if (G.lift === lift) G.lift = null;
    done(landing);
  };
  const card = key => $(`.jc[data-k="${key}"]`, tags);
  // 要去哪：{ b 岗位牌, key, x, y 落脚的地方, si 哪个工位, o 换下谁 }
  const same = (a, b) => a === b || a && b && a.key === b.key && a.si === b.si && a.o === b.o;
  const setAim = to => {
    if (same(to, aim) && to?.no === no) { aim = to; return; }
    for (const e of $$('.jc.aim,.relieve', tags)) e.classList.remove('aim', 'relieve');
    no = to?.no; if (no) to = null;
    aim = to; sig = '';
    to?.b.classList.add('aim');
    const o = to && (to.o ?? (to.own ? '' : to.b.dataset.o)), out = o && R(o);
    if (to?.o) $(`[data-relieve="${to.o}"]`, to.b)?.classList.add('relieve');
    // 手里这块牌子一直写着松手会怎样：去哪儿、换下谁，都不是就是取消
    tape.firstChild.textContent = out ? out.n : r.n;
    tape.lastChild.textContent = out ? `→ ${to.own ? '换位' : '休息'}` : to ? `→ ${$('div>b', to.b).textContent}` : no || '取消';
    tape.className = out ? 'swap' : to ? 'fit' : '';
    tape.animate([{ scale: 1.1 }, { scale: 1 }], { duration: 130 });
  };
  // 牌子上点到谁的头像就换谁；脚挨着哪个工位圈就进哪个工位，圈里有人就是换人，同一排的对调；身子落在房子上进那座房子。
  // 别处都是空地：松手就取消，岗位不变（12-30 她定的）。好对准靠三样：圈比画的大一点；挨上了就吸住，要多挪开一截才算离开；两个挨着的不来回跳
  const pick = (x, y, hit) => {
    const b = hit?.closest('.jc'), key = b?.dataset.k;
    if (b) {
      if (b.disabled || b.classList.contains('cur') || hit.closest('[data-away]')) return null;
      const o = hit.closest('[data-relieve]')?.dataset.relieve, s = L.find(q => q.key === key && (o ? q.r?.id === +o : !q.r));
      return { b, key, o, si: o ? null : s?.i, x: s?.x, y: s?.y };
    }
    const best = camp() ? onHouse() : onSeat(), c = best && card(best.key); if (!c) return null;
    const own = c.classList.contains('cur');
    if (own && (camp() || best.i === seatOf(r) || !S.canReseat(r, best.i))) return null;
    if (!own && c.disabled || best.r && (!can1(best.r) || S.busyAt(best.r))) return { no: '忙碌中' };
    return { b: c, key: best.key, own, o: best.r ? '' + best.r.id : undefined, si: camp() ? null : best.i, x: best.x, y: best.y };
  };
  // 脚底下是地还是天：天上不画影子
  const ground = () => { const [x, y] = G.toWorld(lift.x, lift.y + lift.len); if (camp()) return y < toW(0, 70)[1]; const z = (y - S.wallH) / SHY, u = x - z * SHX; return Math.abs(z) < 1.4 && u > -310 && u < 12 || x > y / SHY * SHX && y < 175; };
  const was = q => aim && aim.key === q.key && (camp() || aim.si === q.i), seatOf = r => S.slots.find(s => s.r === r || s.lds.includes(r))?.i;
  // 圈和圈隔多远，就按多远来判：g 是前排相邻两个的间距
  const onSeat = () => {
    const [fx, fy] = lift.feet().map(v => v / K), g = Math.abs(S.slots[0].z0 - S.slots[1].z0) * SHY / (G.cam.u * K); let best = null, d = 1;
    for (const q of L) { const [a, c] = scr(q.x, q.y), e = Math.hypot((fx - a) / (g * 1.6), (fy - c) / (g * 1.15)) * (was(q) ? .68 : 1); if (e < d) { d = e; best = q; } }
    return best;
  };
  // 脚、身子有一处在房子上就算；四周再让出一圈
  const onHouse = () => {
    const [nx, ny] = lift.neck(), H = lift.len, at = (q, r) => q.on && [[0, 1], [0, .5], [0, .15]].some(([, h]) => (r ? RING : [[0, 0]]).some(([a, b]) => q.on(...G.toWorld(nx + a * r * K, ny + H * h + b * r * K))));
    const now = L.find(was); if (now && at(now, 30)) { const q = L.find(q => q !== now && at(q, 0)); return q && !at(now, 0) ? q : now; }
    return L.find(q => at(q, 0)) || L.find(q => at(q, 14));
  };
  const view = to => {
    clearTimeout(delay);
    sign?.remove();
    G.staffView = to ? 'camp' : 'wall';
    layer.insertAdjacentHTML('beforeend', sgnH(to ? 'wall' : 'camp'));
    sign = $('.sgn', layer);
    tags.innerHTML = jobGroup(i, to); tags.classList.toggle('wall', !to);
    tags.animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration: 420 });
    aim = null; no = 0; sig = ''; lift.snap = null; setAim(null);
  };
  // 牌子跟着房子走，挤在一起的往下让
  const lay = () => {
    if (!camp()) { L = seats(r); const x = Math.max(scr(170, S.wallH)[0], ...L.map(q => scr(q.x, q.y)[0] + 80)), n = tags.children.length; tags.style.setProperty('--x', clamp(x, VW * .42, VW - 330) + 'px'); tags.style.setProperty('--y', Math.max(150, VH * .46 - n * 37) + 'px'); return; }
    const A = []; L = [];
    for (const b of tags.children) {
      const key = b.dataset.k, h = house(key); if (h) L.push({ key, ...h, r: null });
      const [x, y] = h ? scr(h.tx, h.ty) : key === '据点' ? [150, VH * .56] : [VW - 260, VH * .72];
      A.push({ b, x: clamp(x, 116, VW - 116), y: clamp(y, 120, VH - 130) });
    }
    A.sort((a, b) => a.y - b.y);
    for (let i = 1; i < A.length; i++) for (let k = 0; k < i; k++) if (Math.abs(A[i].x - A[k].x) < 204 && Math.abs(A[i].y - A[k].y) < 60) A[i].y = A[k].y + 60;
    for (const q of A) { q.b.classList.toggle('lf', q.x > VW - 330); q.b.style.left = q.x.toFixed(1) + 'px'; q.b.style.top = q.y.toFixed(1) + 'px'; }
  };
  const tick = () => {
    frame = requestAnimationFrame(tick); lay();
    const X = lift.x / K, Y = lift.y / K, below = Y < 150; const inset = Math.max(40, tape.offsetWidth / 2 + 6); ghost.style.transform = `translate(${clamp(X, inset, VW - inset).toFixed(1)}px,${Y.toFixed(1)}px)`; ghost.classList.toggle('below', below); ghost.style.setProperty('--l', lift.len / K + 'px');
    lift.snap = !landing && aim?.x != null && !over ? G.toScreen(aim.x, aim.y + (aim.o ? 9 : 0)) : null;
    if (landing) { if (rings.innerHTML) rings.innerHTML = ''; return; }
    // 脚底下的影子：松手会落在哪儿
    let h = aim || !ground() ? '' : `<ellipse class="sh" cx="${(lift.x / K).toFixed(1)}" cy="${((lift.y + lift.len) / K + 10).toFixed(1)}" rx="21" ry="7"/>`;
    for (const q of L) { const on = aim && aim.key === q.key && (camp() || (aim.o ? q.r?.id === +aim.o : q.i === aim.si)); if (camp() ? !on : q.r && !on) continue; const [x, y] = scr(q.x, q.y); h += `<ellipse class="${on ? aim.o ? 'on out' : 'on' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${camp() ? 96 : 25}" ry="${camp() ? 34 : 9}"/>`; }
    if (h !== sig) rings.innerHTML = sig = h;
  };
  const move = e => {
    if (e.pointerId !== id || landing) return;
    const [x, y] = pt(e);
    lift.to(e.clientX, e.clientY);
    const hit = document.elementFromPoint(e.clientX, e.clientY); over = !!hit?.closest('.jc'); setAim(pick(x, y, hit));
    const edge = (camp() ? VW - x : x) < 90;
    if (edge === sign.classList.contains('near')) return;
    sign.classList.toggle('near', edge);
    clearTimeout(delay);
    if (edge) delay = setTimeout(() => view(!camp()), 320);
  };
  // 没放到能去的地方：从场景里拎的落回原处，从鼠鼠页拎的直接回去
  const goBack = async () => {
    if (landing) return;
    if (!from || camp() !== (home === 'camp')) return close();
    landing = true; tape.hidden = true;
    await lift.drop(...G.toScreen(...from));
    landing = false; close();
  };
  const up = async e => {
    if (e.pointerId !== id || landing) return;
    move(e);
    clearTimeout(delay);
    if (!aim || !can1(r)) return goBack();
    landing = true; tape.hidden = true;
    const to = aim, [x, y] = to.x != null ? G.toScreen(to.x, to.y) : [lift.x, lift.y + lift.len + 30];
    try {
      const fall = lift.drop(x, y); await new Promise(q => setTimeout(q, lift.fall * 1000)); if (!active()) return;
      const ok = to.own ? S.reseat(r, to.si, () => G.yard.landed = { id: r.id, at: G.toWorld(x, y) }) && (G.save?.(), snd.buy?.(), refresh(), true) : await postJob(i, to.b, null, active, null, { o: to.o ?? to.b.dataset.o, si: to.si, at: G.toWorld(x, y) });
      // 人已经放到位了，不用再等他从梯子跑上来那三秒
      const s = ok && S.slots.find(s => s.r === r); if (s && s.arr > .8) s.arr = .8;
      if (ok) { await fall; if (!from) await new Promise(q => setTimeout(q, 420)); }
    } finally { close(); }
  };
  const listen = (type, fn) => addEventListener(type, fn, { capture: true, passive: false, signal: ac.signal });
  listen('pointermove', move);
  listen('pointerup', up);
  listen('pointercancel', e => { if (e.pointerId === id) close(); });
  listen('blur', e => { if (e.target === window) close(); });
  listen('keydown', e => {
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); goBack(); }
  });
  listen('pointerdown', e => { if (e.button === 2) goBack(); });
  listen('wheel', e => {
    if (e.ctrlKey || e.metaKey || landing) return;
    e.preventDefault();
    const d = wheelDelta(e);
    if (e.timeStamp - last > 250 || d * wheel < 0) wheel = 0;
    last = e.timeStamp;
    wheel += d;
    if (Math.abs(wheel) >= 55 && (wheel > 0) === camp()) view(wheel < 0);
  });
  hintOff();
  st.setPointerCapture(id);
  st.append(layer);
  document.body.classList.add('dragging', 'posting');
  if (from) G.roadBack();
  view(cur === 'camp');
  tick(); move(start);
  return close;
}
