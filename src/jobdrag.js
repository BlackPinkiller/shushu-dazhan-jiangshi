// 拎着鼠鼠换岗位：真的提在鼠标上，放到哪个工位、哪座房子就去哪儿。从鼠鼠页拎起来的，原来的筛选、横向位置和战场镜头都保留
import { $, $$, G, K, S, R, VW, VH, st, pt, scr, el, hintOff, can1, jobGroup, postJob, cur } from './uikit.js';
import { SEAT, ORD } from './rats.js';
import { sgnH } from './uihud.js';
import { wheelDelta } from './road.js';
import { Lift } from './lift.js';
import { SHX, SHY, clamp } from './base.js';
import { at, toW, PLOTS, KIT } from './lot.js';
import { workLabel } from './placement.js';

const HOUSE = { 工坊: 'shop', 研究所: 'lab', 林地: 'saw', 训练场: 'board', 医务室: 'med', 探索队: 'radio', 休息: 'fire' };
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
  if (k === '菜地') { const N = G.yard.workPlots(), A = (N.length ? N : [0]).map(i => at(...PLOTS[i])), m = q => A.reduce((a, p) => a + p[q], 0) / A.length; return { x: m(0), y: m(1), tx: m(0), ty: m(1) + 30 }; }
  if (k === '伙房') return { x: (KIT[0] + KIT[2]) / 2, y: KIT[1] + 20, tx: (KIT[0] + KIT[2]) / 2, ty: KIT[1] + 96 };
  const b = site || S.kin(HOUSE[k])[0], p = b && S.spotOf(b);
  if (!p) return null;
  const [x, y] = toW(p.x, p.y), l = workLabel(S, b, 116), [tx, ty] = toW(l.x, l.y);
  return { x, y, tx, ty };
}

// from：从场景里拎起来的，写它原来站在哪儿 [x, y]，没放成就回那儿；从鼠鼠页拎的写 px，它在页面上画了多高
export function dragRat(i, start, done, { px = 0, from = null } = {}) {
  const r = R(i), id = start.pointerId, ac = new AbortController();
  const layer = el('div', 'post-scene', '<svg class="spots"></svg><div class="post-tags"></div><div class="post-ghost"><b></b></div>');
  const tags = $('.post-tags', layer), rings = $('.spots', layer), ghost = $('.post-ghost', layer), tape = $('b', ghost);
  const lift = G.lift = new Lift(r, start.clientX, start.clientY, px), home = cur;
  let sign, delay, landing = false, wheel = 0, last = 0, L = [], aim = null, sig = '', frame = 0;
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
    if (same(to, aim)) { aim = to; return; }
    for (const e of $$('.jc.aim,.relieve', tags)) e.classList.remove('aim', 'relieve');
    aim = to; sig = '';
    to?.b.classList.add('aim');
    const o = to && (to.o ?? to.b.dataset.o), out = o && R(o);
    if (to?.o) $(`[data-relieve="${to.o}"]`, to.b)?.classList.add('relieve');
    tape.textContent = out ? out.n + ' → 休息' : r.n;
    tape.classList.toggle('swap', !!out);
  };
  // 牌子上点到谁的头像就换谁；放到工位上就进那个工位；放到房子跟前进那座房子
  const pick = (x, y, hit) => {
    const b = hit?.closest('.jc'), key = b?.dataset.k;
    if (b) {
      if (b.disabled || b.classList.contains('cur') || hit.closest('[data-away]')) return null;
      const o = hit.closest('[data-relieve]')?.dataset.relieve, s = L.find(q => q.key === key && (o ? q.r?.id === +o : !q.r));
      return { b, key, o, si: o ? null : s?.i, x: s?.x, y: s?.y };
    }
    const foot = y + lift.len * .8 / K; let best = null, d = 1;
    for (const q of L) { const [a, c] = scr(q.x, q.y), e = camp() ? Math.hypot((x - a) / 150, (foot - c + 40) / 105) : Math.hypot((x - a) / 62, (foot - c) / 40); if (e < d) { d = e; best = q; } }
    if (!best) return null;
    const c = card(best.key);
    if (!c || c.disabled || c.classList.contains('cur') || best.r && (!can1(best.r) || S.busyAt(best.r))) return null;
    return { b: c, key: best.key, o: best.r ? '' + best.r.id : undefined, si: camp() ? null : best.i, x: best.x, y: best.y };
  };
  const view = to => {
    clearTimeout(delay);
    sign?.remove();
    G.staffView = to ? 'camp' : 'wall';
    layer.insertAdjacentHTML('beforeend', sgnH(to ? 'wall' : 'camp'));
    sign = $('.sgn', layer);
    tags.innerHTML = jobGroup(i, to); tags.classList.toggle('wall', !to);
    tags.animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration: 420 });
    aim = null; sig = ''; setAim(null); tape.textContent = r.n;
  };
  // 牌子跟着房子走，挤在一起的往下让
  const lay = () => {
    if (!camp()) { const [x] = scr(170, S.wallH), n = tags.children.length; tags.style.setProperty('--x', clamp(x, VW * .42, VW - 330) + 'px'); tags.style.setProperty('--y', Math.max(150, VH * .46 - n * 37) + 'px'); L = seats(r); return; }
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
    if (landing) { if (rings.innerHTML) rings.innerHTML = ''; return; }
    let h = '';
    for (const q of L) { const on = aim && aim.key === q.key && (camp() || (aim.o ? q.r?.id === +aim.o : q.i === aim.si)); if (camp() ? !on : q.r && !on) continue; const [x, y] = scr(q.x, q.y); h += `<ellipse class="${on ? aim.o ? 'on out' : 'on' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${camp() ? 96 : 25}" ry="${camp() ? 34 : 9}"/>`; }
    if (h !== sig) rings.innerHTML = sig = h;
  };
  const move = e => {
    if (e.pointerId !== id || landing) return;
    const [x, y] = pt(e);
    lift.to(e.clientX, e.clientY);
    setAim(pick(x, y, document.elementFromPoint(e.clientX, e.clientY)));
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
      const fall = lift.drop(x, y); await new Promise(q => setTimeout(q, 200)); if (!active()) return;
      const ok = await postJob(i, to.b, null, active, null, { o: to.o ?? to.b.dataset.o, si: to.si, at: G.toWorld(x, y) });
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
