// 拖动时暂时露出实景。仍留在鼠鼠页，原来的筛选、横向位置和战场镜头都保留。
import { $, G, K, R, st, pt, rc, el, face, hintOff, can1, jobGroup, jobTarget, postJob } from './uikit.js';
import { SEAT } from './rats.js';
import { sgnH } from './uihud.js';
import { wheelDelta } from './road.js';

export function dragRat(i, start, done) {
  const r = R(i), id = start.pointerId, ac = new AbortController();
  const layer = el('div', 'post-scene', '<div class="post-grid"></div><div class="post-ghost">' + face(i) + '<b></b></div>');
  const grid = $('.post-grid', layer), ghost = $('.post-ghost', layer), tag = $('b', ghost);
  let sign, target, slot, delay, landing = false, wheel = 0, last = 0;
  const active = () => !ac.signal.aborted;
  const close = () => {
    if (!active()) return;
    clearTimeout(delay);
    ac.abort();
    if (st.hasPointerCapture(id)) st.releasePointerCapture(id);
    layer.remove();
    document.body.classList.remove('dragging', 'posting');
    G.staffView = '';
    done(landing);
  };
  const aim = (b, to = null) => {
    slot?.classList.remove('relieve');
    slot = to;
    if (slot?.dataset.relieve) slot.classList.add('relieve');
    target?.classList.remove('aim');
    target = b;
    b?.classList.add('aim');
    const out = slot?.dataset.relieve && R(slot.dataset.relieve);
    tag.textContent = out ? out.n + ' → 休息' : r.n;
    tag.classList.toggle('swap', !!out);
  };
  const view = camp => {
    clearTimeout(delay);
    sign?.remove();
    G.staffView = camp ? 'camp' : 'wall';
    layer.insertAdjacentHTML('beforeend', sgnH(camp ? 'wall' : 'camp'));
    sign = $('.sgn', layer);
    grid.innerHTML = jobGroup(i, camp);
    grid.animate([{ opacity: 0, transform: `translateX(${camp ? '-' : ''}36px)` }, { opacity: 1, transform: 'none' }], { duration: 180 });
    aim(null);
  };
  const move = e => {
    if (e.pointerId !== id || landing) return;
    const [x, y] = pt(e);
    ghost.style.transform = `translate(${x}px, ${y}px)`;
    ghost.classList.toggle('below', y < 154);
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const b = hit?.closest('.jc:not(.cur):enabled');
    const to = jobTarget(b, hit);
    if (to !== slot) aim(to && grid.contains(b) ? b : null, to);
    const camp = G.staffView === 'camp';
    const edge = (camp ? innerWidth - e.clientX : e.clientX) < 90 * K;
    if (edge === sign.classList.contains('near')) return;
    sign.classList.toggle('near', edge);
    clearTimeout(delay);
    if (edge) delay = setTimeout(() => view(!camp), 320);
  };
  const up = async e => {
    if (e.pointerId !== id || landing) return;
    move(e);
    clearTimeout(delay);
    if (!target || !can1(r)) return close();
    landing = true;
    const from = rc($('.fc', ghost));
    ghost.hidden = true;
    try { await postJob(i, target, from, active, slot); } finally { close(); }
  };
  const listen = (type, fn) => addEventListener(type, fn, { capture: true, passive: false, signal: ac.signal });
  listen('pointermove', move);
  listen('pointerup', up);
  listen('pointercancel', e => { if (e.pointerId === id) close(); });
  listen('blur', e => { if (e.target === window) close(); });
  listen('keydown', e => {
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  listen('pointerdown', e => { if (e.button === 2) close(); });
  listen('wheel', e => {
    if (e.ctrlKey || e.metaKey || landing) return;
    e.preventDefault();
    const d = wheelDelta(e);
    if (e.timeStamp - last > 250 || d * wheel < 0) wheel = 0;
    last = e.timeStamp;
    wheel += d;
    if (Math.abs(wheel) >= 55 && (wheel > 0) === (G.staffView === 'camp')) view(wheel < 0);
  });
  hintOff();
  st.setPointerCapture(id);
  st.append(layer);
  document.body.classList.add('dragging', 'posting');
  view(SEAT[r.at]?.[0] !== '墙上');
  move(start);
  return close;
}
