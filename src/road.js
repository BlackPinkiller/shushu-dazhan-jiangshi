// 左右滚动：鼠标右键或中键拖、手指划、滚轮、A/D、方向键；右上角一条小地图，点哪儿看哪儿
import { clamp } from './core.js'; import { SET } from './prefs.js';
let G, S, bar, g, soft = 0, tgt = 0, h0 = 0, held = 0, drag = null, acc = 0;
const W = 296, H = 26, el = document.createElement.bind(document), BIN = 74, hist = new Float32Array(BIN);
const WHEEL = 1.2;
// 普通鼠标一格约 100 CSS 像素。触控板按累积距离算，单次大幅滚动不换场。
export const wheelDelta = e => (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
export const Road = {
  x: 0, y: 0,          // 镜头往右、往上挪了多少。往上只有手机上用得着
  max: 1, maxY: 0, home: 0,
  wallOffset(u, vw, left) { return clamp(.39 * vw + left, 0, Math.min(2 * 100 * WHEEL * u, left + 1000)); },
  init(game, wheelScene, switchScene) {
    G = game; S = game.sim; bar = document.querySelector('#road'); const c = bar.querySelector('canvas');
    g = c.getContext('2d');
    const sizeBar = () => {
      const r = bar.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      const w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (c.width === w && c.height === h) return;
      c.width = w; c.height = h;
      g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    };
    new ResizeObserver(sizeBar).observe(bar);
    addEventListener('resize', sizeBar);
    const go = e => { const r = bar.getBoundingClientRect(); tgt = clamp((e.clientX - r.left) / r.width * this.full() - G.cam.vw / 2, 0, this.max); };
    bar.addEventListener('pointerdown', e => { bar.setPointerCapture(e.pointerId); bar.d = 1; go(e); }); bar.addEventListener('pointermove', e => { if (bar.d) go(e); }); bar.addEventListener('lostpointercapture', () => { bar.d = 0; });
    let last = -Infinity, sum = 0, coast = 0;
    addEventListener('wheel', e => {
      const scene = wheelScene(), d = wheelDelta(e);
      if (!scene || !d || e.ctrlKey || e.metaKey || e.buttons || e.defaultPrevented) { sum = 0; return; }
      e.preventDefault();
      const time = e.timeStamp, dir = Math.sign(d);
      if (time - last > 280) { sum = 0; coast = 0; }
      last = time;
      if (dir === coast) return; // 吃掉换场后同一次滚动的惯性
      coast = 0;
      const camp = scene === 'camp';
      if (camp && G.campWheel?.(d * SET.pan)) { sum = 0; return; }
      if (!camp) tgt = clamp(tgt + d * SET.pan * G.cam.u * WHEEL, 0, this.max);
      if (camp ? d < 0 : d > 0 || tgt > this.home + 1) { sum = 0; return; }
      sum += Math.abs(d) >= 30 ? 100 : Math.abs(d);
      if (sum < 240) return;
      sum = 0; coast = dir;
      this.back(0);
      switchScene(camp);
    }, { passive: false });
    addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on && Math.hypot(dx, dy) < (drag.touch ? 9 : 5)) return; if (!drag.on) { drag.on = 1; document.body.classList.add('pan'); }
      // 按每段拖动当时的比例换算，窗口变化后不回算已经拖过的部分。
      drag.x = e.clientX; drag.y = e.clientY;
      if (drag.camp) {
        drag.p -= dx / Math.min(innerWidth / 1600, innerHeight / 900);
        return drag.camp.move(drag.p);
      }
      drag.p -= dx * G.cam.u; drag.q += dy * G.cam.u;
      tgt = this.x = clamp(drag.p, 0, this.max); this.y = clamp(drag.q, 0, this.maxY); });
    const end = () => { this.moved = !!(drag && drag.on); drag = null; document.body.classList.remove('pan'); }; addEventListener('pointerup', end, true); addEventListener('pointercancel', end); addEventListener('blur', () => { end(); held = 0; });
    const K = { a: -1, A: -1, ArrowLeft: -1, d: 1, D: 1, ArrowRight: 1 }; addEventListener('keydown', e => { if (K[e.key] && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(e.target.tagName)) held = K[e.key]; }); addEventListener('keyup', e => { if (K[e.key] === held) held = 0; });
  },
  full() { return G.cam.vw + this.max; },
  drop() { drag = null; document.body.classList.remove('pan'); }, still: () => !!drag && !drag.on,
  grab(e,camp) { this.moved=false; drag = { camp, x: e.clientX, y: e.clientY, p: camp ? camp.pan : this.x, q: this.y, on: 0, touch: e.pointerType === 'touch' }; },
  // 左边多出来一截（标题页让镜头多往左挪一点）：画面停在原处
  shift(d) { this.x += d; tgt += d; h0 += d; if (drag && !drag.camp) drag.p += d; },
  to(x) { tgt = clamp(x - G.cam.left0 - G.cam.vw / 2, 0, this.max); },
  back(t) { drag = null; held = 0; soft = t; tgt = h0 = this.home; },        // 标题页点了开始：慢一点挪回平时那儿
  step(dt, busy) {
    soft -= dt;
    if (held && busy && !drag) G.campHeld?.(held*dt*1150*SET.pan);
    if (held && !busy) tgt = clamp(tgt + held * dt * 1150 * SET.pan, 0, this.max);
    if (tgt === h0 && h0 !== this.home) {
      if (Math.abs(this.x - h0) < 1) this.x = this.home;
      tgt = this.home;
    }
    h0 = this.home;
    if (!drag && !held && Math.abs(tgt - h0) < 16) tgt = h0;
    // 从标题进入游戏或改变窗口大小时，当前镜头也可能落在新边界外。
    tgt = clamp(tgt, 0, this.max);
    this.x = clamp(this.x, 0, this.max);
    this.y = clamp(this.y, 0, this.maxY);
    this.x += (tgt - this.x) * Math.min(1, dt * (soft > 0 && !held && !drag && tgt === h0 ? 4.6 : 12));
    if (Math.abs(tgt - this.x) < .3) this.x = tgt;
  },
  // 小地图：城墙、丧尸有多密、boss 和高级丧尸在哪、现在看着哪一段
  draw(dt, n) {
    if ((acc += dt) < .1) return; acc = 0; const full = this.full(), L = G.cam.left0, k = W / full, X = x => (x - L) * k; g.clearRect(0, 0, W, H); g.fillStyle = '#17120fdd'; g.fillRect(0, 0, W, H); g.fillStyle = '#5d5140'; g.fillRect(0, H - 5, W, 1.5);
    hist.fill(0); for (let i = 0; i < n; i++) if (!S.st[i]) { const b = (X(S.x[i] + 45) / 4) | 0; if (b >= 0 && b < BIN) hist[b]++; } g.fillStyle = '#c9452f'; for (let b = 0; b < BIN; b++) if (hist[b]) { const h = Math.min(H - 8, 2 + 4.2 * Math.log(1 + hist[b])); g.fillRect(b * 4, H - 5 - h, 3.4, h); }
    g.fillStyle = '#f1e4c43a'; for (const q of [1, 2]) g.fillRect(X(S.spawnX * q / 3 + 45) - .75, 4, 1.5, H - 9);        // 近、中、远三段的分界
    const wx = X(0); g.fillStyle = '#a58a5e'; g.fillRect(X(-300), H - 5 - 5 - 9 * Math.min(1, S.wall / 12), wx - X(-300), 5 + 9 * Math.min(1, S.wall / 12)); g.fillStyle = '#ffb14a'; for (const i of S.el) if (i < n && !S.st[i] && S.type[i] < 9) g.fillRect(X(S.x[i] + 45) - 1.2, 3, 2.4, 4);
    const b = S.boss; if (b) { let x = null; if (b.bird) x = b.bird.x; else { const i = S.el.find(j => S.id[j] === b.id); if (i !== undefined) x = S.x[i]; } if (x !== null) { g.fillStyle = '#ff5a3c'; const q = Math.min(W - 5, X(x + 45)); g.beginPath(); g.moveTo(q, 12); g.lineTo(q - 5, 3); g.lineTo(q + 5, 3); g.fill(); } }
    g.strokeStyle = '#f1e4c4'; g.lineWidth = 1.5; g.strokeRect(this.x * k + .75, .75, G.cam.vw * k - 1.5, H - 1.5);
  },
};
