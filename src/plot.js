// 后院的地直接点着种（12-26 她要的：“把菜园子种菜可以直接在土地上点击种植”）：点一块地挑种子，挑完种子还拿在手上，接着点别的地就接着种；点空处、右键、Esc 放下
import { PLOTS, EDGE, at } from './yard.js';
import { CROP, FOOD, PLOTMAX } from './camp.js';
import { food } from './campui.js';
import { Road } from './road.js';
import { fmt } from './sim.js';
import { snd } from './audio.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, HW = 47, HH = 28;
let G, S, UI, svg, poly, tag, inh, was = '', tipK = '', lit = [];
const left = p => { const n = CROP[p.c].t - p.t; return n <= 1 ? '明早成熟' : `还需 ${n} 夜成熟`; };
export const Plot = {
  hand: null, over: -1,
  init(game, ui) {
    G = game; S = game.sim; UI = ui; const o = document.querySelector('#over'); svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'plotsv'; poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); svg.append(poly); o.prepend(svg);
    tag = el('button', 'tag ft'); tag.hidden = true; tag.onclick = e => { e.stopPropagation(); this.dig(); }; o.append(tag); inh = el('div', 'inh'); inh.hidden = true; o.append(inh);
  },
  get on() { return S.gardenOn && S.phase !== 'lost' && G.cam.left < EDGE - 60; },
  // 屏幕上这一点是第几块地；没开垦的只认下一块
  hit(px, py) { if (!this.on) return -1; const [x, y] = G.toWorld(px, py), v = (y - 420) / .826, u = x - .391 * v + 146; return PLOTS.findIndex(([a, b], i) => i <= S.camp.plots.length && i < PLOTMAX && Math.abs(u - a) < HW && Math.abs(v - b) < HH); },
  dig() { if (S.buyPlot()) { const i = S.camp.plots.length - 1; if (this.hand) S.plant(i, this.hand); snd.buy(true); this.flash(i); } else { snd.no(); tag.animate?.([{ marginLeft: '-4px' }, { marginLeft: '4px' }, { marginLeft: 0 }], 160); } },
  flash(i) { lit.push([i, performance.now()]); },
  take(c) { this.hand = c; was = ''; },
  // 种下去：换种会从头长，一样的不动
  sow(i, c) { if (S.camp.plots[i].c === c) return; if (S.plant(i, c)) { snd.buy(); this.flash(i); } else snd.no(); },
  // 点下去：归菜地管的返回 true
  down(px, py) { const i = this.hit(px, py); if (i < 0) { if (this.hand) { this.take(null); return true; } return false; } if (i >= S.camp.plots.length) this.dig(); else if (this.hand) this.sow(i, this.hand); else UI.plot(i); return true; },
  spot(i) { const [u, v] = PLOTS[i]; return G.toScreen(...at(u + HW, v)); },
  // 挑种子的小窗
  fill(pop, i, done) {
    const C = S.camp, p = C.plots[i]; pop.innerHTML = `<div class="mh"><b>${FOOD[p.c]}</b><span>${left(p)}，收获 ${CROP[p.c].y} 份</span></div>`; const x = el('button', 'x', '×'); x.onclick = done; pop.append(x); const g = el('div', 'sdg');
    for (const c in CROP) { const own = C.seed.includes(c), q = CROP[c], b = el('button', 'sdb' + (p.c === c ? ' on' : own ? '' : ' no'), `${food(c, 46)}<b>${FOOD[c]}</b><i>${own ? `${q.t} 夜 · ${q.y} 份` : '无种子'}</i>`); b.title = own ? q.d : '小分队能带回种子'; b.onclick = e => { e.stopPropagation(); if (!own) { snd.no(); return; } this.sow(i, c); this.take(c); done(); }; g.append(b); } pop.append(g);
    const f = el('div', 'sdf'), a = el('button', 'more', `全部改种${FOOD[p.c]}`); a.onclick = () => { let n = 0; C.plots.forEach((q, j) => { if (q.c !== p.c && S.plant(j, p.c)) { this.flash(j); n++; } }); n ? snd.buy(true) : snd.no(); done(); }; f.append(a); pop.append(f);
  },
  frame(busy) {
    const on = this.on && !busy, n = S.camp.plots.length, q = G.mouse, ok = on && !G.aim && !G.trig && q && document.body.dataset.over === '1' && !UI.touch; if (!this.on && this.hand) this.take(null); const i = this.over = ok ? this.hit(q[0], q[1]) : -1;
    { const show = on && n < PLOTMAX; if (tag.hidden === show) tag.hidden = !show; if (show) { const c = S.plotCost(), can = S.money >= c, k = n + '|' + can; if (tag.k !== k) { tag.k = k; tag.className = 'tag ft' + (can ? ' can' : ' empty'); tag.innerHTML = `<b>开垦</b><em>${fmt(c)}</em>`; } const [a, b] = G.toScreen(...at(...PLOTS[n])); tag.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%)`; } }
    const now = performance.now(); lit = lit.filter(l => now - l[1] < 420); const L = [...lit.map(l => [l[0], 1 - (now - l[1]) / 420]), ...(i >= 0 ? [[i, 0]] : [])]; const sig = L.length ? 1 : 0; if (svg.style.display !== (sig ? '' : 'none')) svg.style.display = sig ? '' : 'none';
    if (sig) { const [k, f] = L[0], [u, v] = PLOTS[k]; poly.setAttribute('points', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => G.toScreen(...at(u + a * HW, v + b * HH)).map(z => z.toFixed(1)).join()).join(' ')); poly.style.fillOpacity = (.1 + .5 * f).toFixed(2); }
    { const show = !!this.hand && ok; if (inh.hidden === show) inh.hidden = !show; if (show) { if (was !== this.hand) { was = this.hand; inh.innerHTML = food(this.hand, 40); } inh.style.transform = `translate(${q[0] + 12}px,${q[1] + 8}px)`; } }
    const p = S.camp.plots[i], tk = i < 0 || UI.popOn ? '' : i >= n ? 'dig' : `${i}${p.c}${p.t}${this.hand}`; if (tk !== tipK) { tipK = tk; if (!tk) UI.tip(null); else { const [x, y] = G.toScreen(...at(PLOTS[i][0] - 20, PLOTS[i][1] + HH)); UI.tip({ left: x, top: y }, i >= n ? `<b>荒地</b><p>开垦需要 ${fmt(S.plotCost())} 零件</p>` : `<b>${FOOD[p.c]}</b><p>${left(p)}，收获 ${CROP[p.c].y} 份</p>${this.hand && this.hand !== p.c ? `<p class="up">点击改种${FOOD[this.hand]}</p>` : ''}`); } } return i >= 0;
  },
};
