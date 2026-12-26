// 怪物图鉴的页面：左边一格一只，右边看详细。没遇见过的只有个黑影。数据在 foe.js
import { FIRST, fmt } from './sim.js'; import { FOE, FOES, KINDS, firstOf } from './foe.js';
import { snd } from './audio.js'; 
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
let S, G, J, box, main, side, sel = 'walk';
// 立绘：w 是画多宽
export const pic = (k, w, off) => { const q = J.f[k], h = w * J.h / J.w; return `<span class="fo${off ? ' off' : ''}" style="width:${w}px;height:${h}px;background-size:${w * J.c}px ${h * J.r}px;background-position:${-q[0] * w}px ${-q[1] * h}px"></span>`; };
export const Book = {
  on: false,
  init(game, src) {
    G = game; S = game.sim; this.src = src; box = el('div', 'tree book'); box.id = 'book'; box.hidden = true; main = el('div', 'tm'); side = el('div', 'ts'); box.append(main, side); document.body.append(box);
  },
  // 头一回打开才读图
  async load() { if (J) return; const j = await (await fetch(this.src('art/book.json'))).json(), b = await (await fetch(this.src('art/book.webp'))).blob(), s = document.createElement('style'); s.textContent = `.fo{background-image:url(${URL.createObjectURL(b)})}`; document.head.append(s); J = j; },
  async open(k) { if (this.on) return; this.on = true; await this.load(); if (k && FOES[k]) sel = k; S.foeNew = 0; this.was = G.paused; G.paused = true; snd.hold(true); box.hidden = false; this.size(); this.draw(); main.scrollTop = 0; },
  close() { if (!this.on || box.hidden) return; this.on = false; box.hidden = true; G.paused = this.was; snd.hold(G.paused); },
  size() { if (this.on) box.style.zoom = G.ph ? 1 : Math.min(1.25, innerWidth / 1500).toFixed(3); },
  draw() {
    const y = main.scrollTop, n = FOE.filter(q => S.foe[q.k]).length; main.innerHTML = ''; side.innerHTML = '';
    const top = el('div', 'top', `<h1>怪物图鉴</h1><p>已发现 ${n} / ${FOE.length}</p><span class="halt">游戏已暂停</span>`), x = el('button', 'x', '返回'); x.onclick = () => this.close(); top.append(x); main.append(top);
    for (const c in KINDS) { const L = FOE.filter(q => q.c === c), g = el('div', 'bks'); main.append(el('h2', '', KINDS[c]), g);
      for (const q of L) { const m = S.foe[q.k], b = el('button', 'bk' + (sel === q.k ? ' sel' : '') + (m ? '' : ' no'), `${pic(q.k, G.ph ? 84 : 124, !m)}<b>${m ? q.n : '未发现'}</b><i>${m ? `击杀 ${fmt(m[1])}` : `第 ${firstOf(q, FIRST)} 夜出现`}</i>`); b.onclick = () => { sel = q.k; snd.buy(); this.draw(); }; g.append(b); } }
    main.scrollTop = y; const q = FOES[sel], m = S.foe[sel], P = el('div', 'pic bp1', pic(sel, G.ph ? 118 : 236, !m)); side.append(P);
    if (!m) { side.append(el('h3', '', '未发现'), el('div', 'y', KINDS[q.c]), el('p', 'n', `第 ${firstOf(q, FIRST)} 夜出现，遇到后解锁资料。`)); return; }
    side.append(el('h3', '', q.n), el('div', 'y', `${KINDS[q.c]} · 第 ${m[0]} 夜首次出现`), el('p', 'n', q.d));
    const rp = S.foeRP(q), dl = el('dl', '', `<dt>击杀</dt><dd class="big">${fmt(m[1])}</dd><dt>生命值</dt><dd>${fmt(S.foeHP(q))}</dd><dt>移动速度</dt><dd>${S.foeSp(q)}</dd>${q.res ? `<dt>抗性</dt><dd>${q.res}</dd>` : ''}<dt>击杀奖励</dt><dd>${q.c === 'b' ? '大量零件、研发点，三选一奖励' : `研发点 ${rp}、零件`}</dd>`); side.append(dl);
    side.append(el('h2', '', '特点'), el('ul', 'bkl', q.act.map(t => `<li>${t}</li>`).join('')), el('h2', '', '弱点'), el('div', 'bkw', q.weak.map(t => `<span>${t}</span>`).join('')), el('h2', '', '应对方法'), el('p', 'n', q.tip.replace(/。?$/, '。')));
  },
};
