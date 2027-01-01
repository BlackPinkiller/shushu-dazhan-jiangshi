// 试枪场的画面：左边挑武器，右边一张靶纸记成绩，底下挑靶子、弹种、远近。怎么打、怎么量在 butts.js
import { patch, $, $$, S, G, im, badge, page, pop, num, picOf, cur, fitTx, hintOff, row, go, wallOf } from './uikit.js';
import { GUN } from './arms.js'; import { SUP } from './support.js'; import { POWER, VOLLEY } from './power.js';
import { FOE, FOES, KINDS } from './foe.js'; import { FPIC } from './uihud.js';
import { KD, known } from './uiarms.js'; import { Butts, DIST } from './butts.js'; import { Road } from './road.js';

const of = id => GUN[id] || SUP[id];
// 打得了地面大个的靶子按伤害比，成群的按只数比
const big = foe => foe !== 'mix' && ['e', 'b'].includes(FOES[foe].c);
export const initButts = () => {
  const P = page('butts', `<div class="shade t"></div><div class="shade b"></div><h1 class="ttl">试枪场</h1><button class="mkx" aria-label="返回"><svg viewBox="0 0 24 24"><path d="M5 5 19 19M19 5 5 19"/></svg></button>
    <section class="bts"><nav class="bkt"></nav><div class="ls"></div></section>
    <section class="btr"><div class="bnow"></div><h4>成绩<button class="cl">清空</button></h4><div class="bhs"></div></section>
    <section class="btc"><button class="fo"></button><div class="bam"></div><div class="bds"></div><div class="bhd"></div><div class="go_"><button class="bsp"></button><button class="b2 al">测整类</button><button class="btn st"></button></div></section>
    <section class="btf"></section>`, 1);
  let B = null, kind = 0, t0 = 0, acc = 0;
  const ls = $('.ls', P.e), now = $('.bnow', P.e), hs = $('.bhs', P.e), ff = $('.btf', P.e), list = k => KD[k].L.filter(id => B.all || KNOWN.has(id)); let KNOWN = new Set();
  const foeN = k => k === 'mix' ? '尸潮' : FOES[k].n, foeP = k => im('z_' + (k === 'mix' ? 'walk' : FPIC[k]));
  const draw = () => {
    if (!B) return; const d = of(B.id), A = d.ammo || [];
    patch($('.bkt', P.e), KD.map((k, i) => list(i).length ? `<button data-c="${i}" class="${i === kind ? 'on' : ''}">${k.n}</button>` : '').join(''));
    patch(ls, list(kind).map(id => `<button data-k="${id}" class="${id === B.id ? 'on' : ''}"><span>${im(picOf(id))}</span><b>${of(id).name}</b>${badge(id)}</button>`).join('')); $$('b', ls).forEach(fitTx);
    patch($('.fo', P.e), `${foeP(B.foe)}<b>${foeN(B.foe)}</b>`);
    patch($('.bam', P.e), A.length > 1 ? A.map((a, i) => `<button data-a="${i}" class="${i === B.am ? 'on' : ''}" data-t="txt:${a.name}|${a.desc || ''}">${a.name}</button>`).join('') : '');
    patch($('.bds', P.e), DIST.map((n, i) => `<button data-d="${i}" class="${i === B.dist ? 'on' : ''}">${n}</button>`).join(''));
    patch($('.bhd', P.e), B.canHand ? ['自动', '手动'].map((n, i) => `<button data-h="${i}" class="${i === B.hand ? 'on' : ''}">${n}</button>`).join('') : '');
    $('.bsp', P.e).textContent = '×' + B.k; $('.bsp', P.e).classList.toggle('on', B.k > 1);
    const st = $('.st', P.e); st.textContent = B.run ? '停止' : B.sup ? '呼叫' : '开始'; st.classList.toggle('red', B.run); $('.al', P.e).textContent = B.q.length ? '剩 ' + B.q.length + ' 样' : '测整类';
    document.body.classList.toggle('shoot', !!B.hand); sheet();
  };
  const sheet = () => {
    if (!B) return; const r = B.run ? B.now : B.hist.find(q => ['id', 'am', 'foe', 'dist', 'hand'].every(k => q[k] === B[k])) || B.now, d = of(B.id), hv = big(B.foe), any = r.t > .2, T = B.foe === 'mix' && !B.dist && !B.hand ? B.sup ? VOLLEY[B.id]?.[0] : POWER[B.id]?.[B.am]?.[1] : 0;
    const wait = B.run && !B.on ? B.why || (B.hand && !G.trig ? '按住画面开火' : B.f > 300 ? '目标不在射程内' : '等待目标') : '';
    patch(now, `<span class="zb">${im(picOf(B.id))}</span><h3>${d.name}</h3><p class="v"><b>${any ? num(hv ? r.dm : r.km) : '—'}</b><span>${hv ? '每分钟伤害' : B.sup ? '一次杀伤' : '每分钟杀伤'}</span></p><i class="pb" style="--v:${Math.min(1, r.t / B.secs)}"></i>
      ${wait ? `<p class="wt">${wait}</p>` : ''}${row('目标', `${foeN(B.foe)}　${DIST[B.dist]}`)}${d.ammo ? row('弹药', d.ammo[B.am].name) : ''}${row('放倒', any ? num(r.k) + ' 只' : '—')}${B.sup || d.kind === 'fire' ? '' : row('一发放倒', any ? r.per.toFixed(r.per < 10 ? 2 : 0) + ' 只' : '—')}${hv ? '' : row('重型伤害', any ? num(r.dm) : '—')}${hv ? row('单只用时', r.ttk ? r.ttk.toFixed(1) + ' 秒' : '—') : ''}${T ? row('图鉴数值', '约 ' + num(T) + ' 只') : ''}`);
    const L = B.hist.filter(q => q.foe === B.foe && q.dist === B.dist).map(q => ({ ...q, v: hv ? q.dm : q.km })).sort((a, b) => b.v - a.v), top = L[0]?.v || 1;
    patch(hs, L.map(q => `<button data-k="${q.id}" data-a="${q.am}" class="${q.id === B.id && q.am === B.am ? 'on' : ''}"><span>${im(picOf(q.id))}</span><b>${of(q.id).name}${q.am ? `<small>${of(q.id).ammo[q.am].name}</small>` : ''}${q.hand ? '<small>手动</small>' : ''}</b><em>${num(q.v)}</em><i style="--v:${(q.v / top).toFixed(3)}"></i></button>`).join('') || '<p class="bno">还没有成绩</p>'); $$('b', hs).forEach(fitTx);
  };
  const pickFoe = () => { const mix = `<button data-f="mix" class="${B.foe === 'mix' ? 'on' : ''}">${foeP('mix')}<b>尸潮</b></button>`; ff.innerHTML = Object.entries(KINDS).map(([c, n]) => `<h4>${n}</h4><div>${c === 'n' ? mix : ''}${FOE.filter(f => f.c === c).map(f => `<button data-f="${f.k}" class="${B.foe === f.k ? 'on' : ''}">${foeP(f.k)}<b>${f.n}</b></button>`).join('')}</div>`).join(''); ff.classList.add('on'); };
  pop(ff, () => ff.classList.remove('on'), t => t.closest('.fo'));
  const use = (id, am = 0) => { B.q = []; B.batch = 0; B.mount(id, am); G.reseat(1); if (!B.sup) B.start(); draw(); };
  P.e.onclick = e => {
    const b = e.target.closest('button'); if (!b || !B) return; const q = b.dataset; hintOff();
    if (b.matches('.mkx')) return Shoot.close(); if (b.matches('.fo')) return ff.classList.contains('on') ? ff.classList.remove('on') : pickFoe();
    if (q.c) { kind = +q.c; draw(); ls.scrollTop = 0; } else if (b.closest('.ls')) use(q.k); else if (b.closest('.bhs')) { kind = KD.findIndex(k => k.L.includes(q.k)); use(q.k, +q.a); }
    else if (q.f) { ff.classList.remove('on'); B.stop(); B.foe = q.f; B.start(); draw(); } else if (q.a) use(B.id, +q.a); else if (q.d) { B.stop(); B.dist = +q.d; B.start(); draw(); }
    else if (q.h) { B.hand = +q.h; use(B.id, B.am); } else if (b.matches('.bsp')) { B.k = B.k > 1 ? 1 : 4; draw(); } else if (b.matches('.cl')) { B.hist = []; draw(); }
    else if (b.matches('.al')) { if (B.q.length || B.batch) { B.q = []; B.stop(); B.batch = 0; } else { B.k = 4; B.hand = 0; B.all_(list(kind).map(id => [id, 0])); G.reseat(1); } draw(); }
    else if (b.matches('.st')) { B.q = []; if (B.run) B.stop(); else B.start(); draw(); }
  };
  // 手动：按住就打。别的时候拖画面看远处
  const c = $('#c'), off = () => { if (G.firing) G.trig = 0; };
  c.addEventListener('pointerdown', e => { if (!G.firing || cur !== 'butts' || !e.isPrimary) return; if (ff.classList.contains('on')) return; if (B.hand && !e.button) { G.mouse = [e.clientX, e.clientY]; G.trig = 1; } else Road.grab(e); }); addEventListener('pointerup', off); addEventListener('pointercancel', off); addEventListener('blur', off);
  P.key = e => { if (e.key === 'Escape') { ff.classList.contains('on') ? ff.classList.remove('on') : Shoot.close(); return true; } };
  let last = '', was = 0; P.tick = dt => { if (!B || (acc += dt) < .2) return; acc = 0; const k = B.id + B.run + B.q.length; if (k !== last) { last = k; if (B.id !== was) { was = B.id; G.reseat(1); } draw(); } else sheet(); };
  Shoot.open = (id, all) => {
    const why = S.intro ? '开局结束后可用' : S.phase !== 'day' || S.dusk ? '白天才能进试枪场' : ''; if (why) return why; G.save(); G.firing = B = null; t0 = Date.now(); KNOWN = new Set(KD.flatMap(k => k.L).filter(known));
    B = G.firing = new Butts(S, all); kind = Math.max(0, KD.findIndex(k => k.L.includes(id))); G.reseat(1); go('butts'); use(id && of(id) ? id : 'c96'); last = ''; return '';
  };
  Shoot.close = () => { if (!B) return; B.stop(); B.close(); B = G.firing = null; G.trig = 0; ff.classList.remove('on'); document.body.classList.remove('shoot'); G.reseat(1); go(wallOf()); G.back_(t0); };
};
export const Shoot = { open: () => '', close() { } };
