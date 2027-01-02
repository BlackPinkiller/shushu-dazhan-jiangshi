// 鼠鼠页：排一排站着，挑一只看名牌、属性、技能；从武器库拖来的枪松在谁身上谁装备
import { safe } from './guard.js';
import { deedText } from './deeds.js';
import { dragRat } from './jobdrag.js';
import { patch, can1, forWho, menuOn, namePlate } from './uikit.js';
import { mealText, shortMeal } from './meals.js'; import { moraleNeed, fullLevel } from './rats.js';
import { moraleTip, moraleGrid, pk, $, $$, el, S, G, K, VW, VH, LO, SZ, AS, im, R, NM, ME, face, bodyOf, tallOf, byGun, attOf, vitOf, area, where, page, PG, go, cur, pop, toast, hintOff, rc, fly, clamp, picOf, gidOf, sidOf, lvOf, NEED, whyNot, pickSide, pickJob, swap, refresh, hooks, fitTx } from './uikit.js';
import { SEAT, XPH, TEMP, talentName, talentTier } from './rats.js'; import { JOBS, SKD, SLV, STN } from './jobs.js'; import { nameOf, heavy } from './goods.js'; import { snd } from './audio.js'; import { cue } from './uisound.js';
// 等级下面那行状态的颜色：干活、休息、养伤、在外
const stOf = r => r.hurt ? 'h' : r.out ? 'o' : !r.me && r.at === '休息' ? 'z' : '';
export const initRats = () => {
  const P = page('rats', `<div class="skyr">${im('sky', 'bg')}</div><div class="row"><div class="in"></div></div><div class="shade t"></div><h1 class="ttl">鼠鼠</h1><nav class="tabs"></nav><div class="hs"></div><nav class="ord"><span>排序</span><button class="on">专精</button><button>等级</button></nav><aside class="tag">${im('bigtag')}<i class="chain"></i><div class="in2"></div></aside><div class="skr"></div><div class="tre"></div><div class="acts"><button></button><button></button><button class="sd"></button></div>`);
  const box = $('.row', P.e), inn = $('.in', P.e), GAP = 224; const NO = -99; let x = 0, sel = NO, W = 0, f = '全部', ord = 0, L = [], M = {}, D = null; const SPO = '指挥官 步兵 重机枪 装填 爆破 喷火 狙击 防空 火炮 侦察 工匠 伐木 研究 医疗 烹饪 种植'.split(' '), ALL = () => [S.me, ...S.rats].map(r => r.id);
  // 这一排鼠跟着窗口的高放大：z 是放大几倍，下面的 x、W 都是没放大的数
  let z = 1; const mid = () => (VW - (LO ? tre.classList.contains('on') ? 614 : 370 : tre.classList.contains('on') ? 966 : 290)) / 2 / z - 95, seat = i => mid() - parseFloat(M[i]?.style.left || 0), centre = k => VW / 2 / z - 100 - GAP * k - 128;
  const win = () => $$('.hs button', P.e).forEach((b, k) => { const q = (128 + GAP * k + x) * z; b.classList.toggle('v', q > -60 * z && q < VW - 100); b.classList.toggle('on', L[k] === sel); });
  const mv = (d, set) => { x = set ? d : x + d; const lo = sel !== NO ? Math.min(0, mid() - 128 - GAP * (L.length - 1)) : Math.min(0, VW / z - W); x = clamp(x, lo, sel !== NO ? mid() - 120 : 0); inn.style.transform = `scale(${z}) translateX(${x}px)`; win(); }, ease = () => { inn.style.transition = 'transform .3s'; setTimeout(() => inn.style.transition = '', 320); };
  const signs = i => { const r = R(i); return [S.canLearn(r) ? 'c_learn' : '', r.hurt ? 'c_hurt' : S.tired(r) ? 'c_zz' : ''].filter(Boolean); };
  const grp = i => area(R(i)), jl = i => R(i).lv || 0, sp = i => (q => q < 0 ? 99 : q)(SPO.indexOf(R(i).job)), lay = () => { L = ALL().filter(i => f === '全部' || grp(i) === f).sort((a, b) => (b === ME) - (a === ME) || (D ? lvOf(b, D.key) - lvOf(a, D.key) || jl(b) - jl(a) : ord ? jl(b) - jl(a) : sp(a) - sp(b) || jl(b) - jl(a))); const was = M; M = {};
    L.forEach((i, k) => { const r = R(i), g = S.gid(r), by = byGun(r), z = by ? SZ[picOf(g)] : 0, w = by ? Math.min(150, z[0] * 118 / z[1]) : 0, s = signs(i), ok = D && lvOf(i, D.key) >= NEED(D.g)[1] && !whyNot(i, D.g), h = `${bodyOf(i, .8, by ? 78 : 95, 300, 'b')}${by ? im(picOf(g), 'by', `width:${w}px;left:${112}px`) : ''}${s.length && !D ? `<span class="hic" style="top:${300 - tallOf(r) * .8 - 40}px">${s.map(q => im(q)).join('')}</span>` : ''}<span class="nm"><b>${namePlate(r)}</b><small class="${D && !ok ? 'w' : ''}">${D && whyNot(i, D.g) ? whyNot(i, D.g) : D && i !== ME && NEED(D.g)[1] ? `${D.key} <span class="n">${lvOf(i, D.key)}</span> 级` : r.job ? `${r.job} <span class="n">${r.lv}</span> 级` : '新手'}</small>${D ? '' : `<span class="at ${stOf(r)}">${where(r)}</span>`}</span>`, m = was[i] || inn.appendChild(el('button', 'ms')); patch(m, h); m.className = 'ms'; m.style.left = 128 + GAP * k + 'px'; m.style.zIndex = 200 - k; m.dataset.i = i; if (i === sel) { m.classList.add('on'); delete m.dataset.t; } else m.dataset.t = 'rat:' + i; m.dataset.s = 'r'; m.onclick = () => { if (!moved && !D) show(i); }; M[i] = m; }); for (const i in was) if (!M[i]) was[i].remove(); { const O = $$('.ms', inn); if (L.some((i, k) => O[k] !== M[i])) for (const i of L) inn.append(M[i]); } W = 128 + GAP * L.length + 60;
    const n = L.length, row = n > 26 ? Math.ceil(n / 2) : n, s = Math.round(clamp((VW - 410) / Math.max(1, row) - 4, 27, 44)); $('.hs', P.e).style.setProperty('--s', s + 'px'); $('.hs', P.e).style.setProperty('--n', Math.max(1, row - 1)); patch($('.hs', P.e), L.map(i => `<button data-i="${i}" data-t="rat:${i}" data-s="b"><span class="f">${face(i)}</span>${signs(i).slice(0, 1).map(q => im(q, 'c')).join('')}</button>`).join('')); $$('.hs button', P.e).forEach((b, k) => b.onclick = () => { if (sel !== NO) { if (L[k] !== sel) show(L[k]); } else { ease(); mv(centre(k), 1); } }); patch($('.tabs', P.e), ['全部', '墙上', '小队', '后勤', '休息', '养伤'].map(t => `<button data-g="${t}" class="${t === f ? 'on' : ''}">${t}<span class="n">${t === '全部' ? ALL().length : ALL().filter(i => grp(i) === t).length}</span></button>`).join('')); $$('.tabs button', P.e).forEach(b => b.onclick = () => { f = b.dataset.g; if (sel !== NO) show(sel); lay(); mv(0, 1); }); mv(0); };
  for (let i = -1; i < 18; i++) { const fe = el('img', 'fence'); fe.src = AS.gate; fe.draggable = false; fe.style.left = i * 1576 + 'px'; inn.append(fe); }
  const bars = (n, v, m) => `<div data-t="txt:${n}|${v} / ${m} 级" data-s="l"><span>${n}</span>${Array.from({ length: m }, (_, q) => `<i class="${q < v ? 'f' : ''}"></i>`).join('')}<em class="n">${v} 级</em></div>`;
  // 只动这一只头顶和名单上的记号，不整排重画
  const sg = i => { const s = signs(i), h = M[i] && $('.hic', M[i]), b = $(`.hs button[data-i="${i}"]`, P.e), c = b && $('.c', b), out = e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => e.remove(); if (h) { if (s.length) patch(h, s.map(q => im(q)).join('')); else out(h); } if (c) { if (s.length) c.src = AS[s[0]]; else out(c); } };
  const okLv = r => r.job ? SLV.filter(l => r.lv >= l).length : 0, slots = i => { const r = R(i), a = okLv(r); if (!r.job) return void (patch($('.skr', P.e), '')); patch($('.skr', P.e), SLV.map((l, k) => { const s = r.sk[k]; return s ? `<div><button class="pt ${k ? 'b' : 'o'}" data-t="sk:${r.job},${s},${k}" data-s="l">${im(SKD[r.job + '.' + s].ic)}</button><small>${s}</small></div>` : !r.rt && k < a && k === r.sk.length ? `<div><button class="pt x up" data-t="txt:可学习${STN[k]}${k < 3 ? '技能' : ''}" data-s="l">${im('c_ups')}</button><small>${STN[k]}</small></div>` : `<div><button class="pt x lk" data-t="txt:${STN[k]}${k < 3 ? '技能' : ''}|${r.job} ${l} 级解锁" data-s="l">${im('c_lock')}</button><small>${l} 级</small></div>`; }).join('')); $$('.skr .pt', P.e).forEach(b => b.onclick = () => { hintOff(); tre.classList.contains('on') ? shutT() : tree(i, 1); }); };
  /* 技能板：四排四列，每排挑一样，挑过的拿线缝起来，就是这只鼠自己的路 */
  let tShut = 0; const tre = $('.tre', P.e), shutT = () => { if (!tre.classList.contains('on')) return; tShut = performance.now(); tre.classList.remove('on'); if (sel !== NO && M[sel]) { ease(); mv(seat(sel), 1); } }; pop(tre, shutT, t => t.closest('.skr'));
  const tree = (i, op) => { const r = R(i); if (!r) return shutT(); const a = okLv(r), T = JOBS[r.job].T, n = r.sk.length, AUTO = S.auto.learn; tre.innerHTML = `<header><b>${r.job}</b><small>${r.lv} 级</small>${n && !r.out && !r.hurt && !r.rt ? `<button class="lnk rel" data-t="txt:重学技能|清空最近学习的技能，训练 2 夜后可重新选择" data-s="b">重学技能</button>` : ''}<button class="aut ${AUTO ? 'on' : ''}" data-t="txt:自动学习|按性格为每只鼠鼠选择技能" data-s="b">自动学习 <i>${AUTO ? '开' : '关'}</i></button></header><svg class="thr"></svg>${T.map((R, k) => { const now = !r.rt && k === n && k < a, lk = k >= a; return `<div class="tier ${now ? 'now' : ''} ${lk ? 'lk' : ''}"><span class="lv_"><b class="n">${SLV[k]}</b><small>级</small>${lk ? im('c_lock') : ''}</span>${R.map(([m, p, d]) => { const on = r.sk[k] === m; return `<button class="${on ? 'on' : ''}" data-n="${m}" data-k="${k}" ${now ? '' : `data-t="sk:${r.job},${m},${k}"`}><span class="pt ${on || now ? k ? 'b' : 'o' : 'x'}">${im(p)}</span><b>${m}</b>${now ? `<small>${d}</small>` : ''}</button>`; }).join('')}</div>`; }).join('')}`; tre.classList.add('on'); $('.aut', tre).onclick = () => { const c = P.toggleLearning(); toast(c ? `已自动学习 ${c} 个技能` : `自动学习已${S.auto.learn ? '开启' : '关闭'}`); }; const rl = $('.rel', tre); if (rl) rl.onclick = () => { hintOff(); if (!S.relearn(r, n - 1)) return toast('无法重学'); toast(`${r.n} 训练 2 夜后可重新选择`); sel = NO; refresh(); show(i); }; if (op) { ease(); mv(seat(i), 1); }
    const pts = r.sk.map((m, k) => { const b = $(`[data-n="${m}"]`, tre); let x = b.offsetWidth / 2, y = 0, e = b; while (e !== tre) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y, y + b.offsetHeight]; }), D = pts.slice(1).map((p, k) => { const q = pts[k], y0 = q[2] + 3, y1 = p[1] - 5, m = (y0 + y1) / 2; return `M${q[0]} ${y0}C${q[0]} ${m} ${p[0]} ${m} ${p[0]} ${y1}`; }).join(''); const D1 = D.lastIndexOf('M'), D0 = D.slice(0, Math.max(0, D1)), DN = D.slice(Math.max(0, D1)); $('.thr', tre).innerHTML = (D0 && `<path d="${D0}"/><path class="t2" d="${D0}"/>`) + (DN && `<path class="nw" d="${DN}"/><path class="t2 nw" d="${DN}"/>`);
    $$('.tier.now button', tre).forEach(b => b.onclick = () => learn(i, b)); };
  // 点中一样：图标飞去右下角的格子，这一排的说明同时收起来，下一排能学的再展开
  let lrn = 0; const learn = async (i, b) => { const r = R(i), k = +b.dataset.k; if (lrn || r.sk.length > k || !S.canLearn(r)) return; lrn = 1; hintOff(); const B0 = $$('button', b.parentNode), was = B0.map(e => { const s = $('small', e); return [$('.pt', e).outerHTML, s ? s.innerHTML : '', s ? s.offsetHeight : 0]; }), j = B0.indexOf(b), a = rc($('.pt', b)), to = rc($$('.skr .pt', P.e)[k]), o = { duration: 340, easing: 'cubic-bezier(.35,.05,.2,1)', fill: 'both' };
    S.learn(r, b.dataset.n); snd.buy?.(); tree(i); const T0 = $$('.tier', tre)[k], T1 = $('.tier.now', tre);
    $$('button', T0).forEach((e, q) => { const [pt, tx, h] = was[q], p = $('.pt', e), s = el('small', '', tx); s.style.overflow = 'hidden'; e.append(s); s.animate([{ height: h + 'px', marginTop: '2px', opacity: 1 }, { opacity: 0, offset: .55 }, { height: 0, marginTop: 0, opacity: 0 }], o).onfinish = () => s.remove(); if (q !== j) { const g = el('span', 'gpt', pt); g.style.left = p.offsetLeft + 'px'; g.style.top = p.offsetTop + 'px'; e.append(g); g.animate([{ opacity: 1 }, { opacity: 0 }], o).onfinish = () => g.remove(); } });
    const gl = el('i', 'glow'); T0.append(gl); gl.animate([{ opacity: 1 }, { opacity: 0 }], o).onfinish = () => gl.remove(); $$('.thr .nw', tre).forEach(e => e.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], { duration: 520 }));
    if (T1) { $$('small', T1).forEach(s => { const h = s.offsetHeight; s.style.overflow = 'hidden'; s.animate([{ height: 0, marginTop: 0, opacity: 0 }, { height: h + 'px', marginTop: '2px', opacity: 1 }], { ...o, fill: 'none' }).onfinish = () => s.style.overflow = ''; }); }
    await fly(was[j][0], a, to, 460); if (sel !== i || cur !== 'rats') { lrn = 0; sg(i); return toast(`${NM(i)} 学会 ${r.sk[k]}`); } slots(i); const Z = $$('.skr>div', P.e), e = Z[k]; $('.pt', e).animate([{ transform: 'scale(1.28)', filter: 'brightness(1.7)' }, { transform: 'none', filter: 'none' }], { duration: 380, easing: 'ease-out' }); $('small', e).animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], 260); if (Z[k + 1] && S.canLearn(r)) Z[k + 1].animate([{ opacity: .2 }, { opacity: 1 }], 320); sg(i); toast(`${NM(i)} 学会 ${r.sk[k]}`); lrn = 0; };
  // 专精选择只改主职。展示每一条路线的完整等级，不受副职 6 级上限影响。
  const specialty = i => {
    const r = R(i), panel = $('.pkr');
    if (lrn || !r) return;
    hintOff(); shutT();
    if (r.out || r.rt) return toast(r.out ? '外出归来后可换专精' : '重学结束后可换专精');
    const art = { 步兵: 'g_gew98', 重机枪: 'g_vickers', 装填: 'i_abox', 爆破: 'g_m79', 喷火: 'g_grof', 狙击: 'g_gew98s', 防空: 'g_bofors', 火炮: 'g_stokes', 侦察: 'i_comp', 工匠: 'i_vise', 伐木: 'i_wood', 研究: 'i_roll', 医疗: 'i_med', 烹饪: 'f_d_carrot', 种植: 'f_carrot' };
    const jobs = Object.keys(art).sort((a, b) => (r.px[b] || 0) - (r.px[a] || 0));
    const options = jobs.map(j => {
      const lv = fullLevel(r, j), main = r.job === j, sub = r.job2 === j;
      const skills = main ? r.sk : r.learned?.[j];
      const tip = [j, JOBS[j].d, '升为主职：' + lv + ' 级', '士气需求：' + moraleNeed({ lv }) + ' 格'];
      if (skills?.length) tip.push('已学：' + skills.join('、'));
      if (!lv) tip.push('在对应岗位或训练场积累经验');
      const status = main ? '主职' : sub ? '副职 ' + r.lv2 + ' 级' : lv ? '已训练' : '未训练';
      return `<button class="${main ? 'current' : sub ? 'sub' : lv ? '' : 'untrained'}" data-spec="${j}" aria-pressed="${r.main === j}" data-t="txt:${tip.join('|')}">
        ${im(art[j])}<span><b>${j}</b><small>${status}</small></span>${lv || main ? `<span class="spec-level"><b class="n">${lv} 级</b><small>需 ${moraleNeed({ lv })} 格士气</small></span>` : ''}
      </button>`;
    });
    panel.className = 'pkr specialty';
    panel.innerHTML = `<header>${face(i)}<b>${r.n}的专精</b><small>${r.main ? '已指定' + r.main : '跟随经验最高的职业'}</small>
      <button class="food-mode${r.main ? ' off' : ''}" data-spec="" aria-pressed="${!r.main}" data-t="txt:自动专精|跟随经验最高的职业|点下方职业可固定专精"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><b>自动专精</b></button></header>
      <div class="spec-list">${options.join('')}</div>
      <footer>副职上限 6 级。切换保留经验和已学技能。<button class="lnk">收起</button></footer>`;
    pk(1);
    panel.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      hintOff();
      if (!b.hasAttribute('data-spec')) return pk(0);
      const job = b.dataset.spec || (!r.main && r.job) || '';
      if (!job && !r.main) return toast('先选择主职');
      if (!S.setSpecialty(r, job)) { pk(0); return toast('暂时无法更换专精'); }
      pk(0); sel = NO; refresh(); show(i);
    };
  };
  // 一条链子挂两块牌：前面这块在看，后面那块露出一条边，刻着它是什么。点那条边或者牌子空白处，两块换前后
  // （12-29 她先后嫌右下角的箭头、挂孔四周的箭头不好看，所以不用箭头）
  const tag = $('.tag', P.e), face_ = $('img', tag), body_ = $('.in2', tag), flip = el('button', 'turnTag', `${im('bigtag')}<b></b>`);
  tag.prepend(flip);
  let back = false, turning = null;
  const stopTurn = () => {
    const T = turning; turning = null;
    if (T) { T.L.forEach(a => a.cancel()); T.old.remove(); flip.style.visibility = ''; }
    if (sel === NO) back = false;
  };
  tag.onclick = e => {
    if (sel === NO || turning || e.target.closest('.chain')) return;
    if (!flip.contains(e.target) && e.target.closest('button,[data-t]')) return;
    if (!back && !flip.contains(e.target) && e.target.closest('.att,.zj,.vit')) return;
    hintOff(); cue('page', 'rats');
    // 先往两边荡开，再换前后落回去。只在平面里转，双击版里 3D 翻转字会闪没
    const old = el('div', 'oldTag'), T = turning = { old, L: [] };
    old.append(face_.cloneNode(), body_.cloneNode(true)); tag.append(old); flip.style.visibility = 'hidden';
    back = !back; fillTag(sel);
    const swing = (o, n, duration, easing) => {
      const at = d => ({ rotate: d + 'deg', translate: Math.min(0, d * 3) + 'px 0' }), go = (e, [from, to]) => { const a = e.animate([at(from), at(to)], { duration, easing, fill: 'both' }); T.L.push(a); return a; };
      go(face_, n); go(body_, n); return go(old, o);
    };
    swing([0, 15], [-6.5, -17], 170, 'cubic-bezier(.3,0,.6,1)').onfinish = () => safe('铭牌换面', () => {
      if (turning !== T) return;
      old.style.zIndex = -2;
      swing([15, -6.5], [-17, 0], 250, 'cubic-bezier(.3,.1,.3,1.25)').onfinish = () => { if (turning === T) stopTurn(); };
    }, stopTurn);
  };
  const notches = r => {
    const n = r.nights || 0;
    if (!n) return '还没守过夜';
    // 同一只鼠每一道的偏移固定，增加夜数时旧刻痕也不变。
    let path = '';
    for (let i = 0; i < Math.min(n, 50); i++) {
      const j = i % 5, x = Math.floor(i / 5) * 21 + 3 + j * 4;
      const d = Math.sin(r.id * 17 + i * 43);
      path += j === 4 ? `M${x-1} 5l-16 ${12+d}` : `M${x} ${3+d}l${d*1.8} ${16-d*2}`;
    }
    return `<svg viewBox="0 0 210 22" aria-hidden="true"><path d="${path}"/></svg>` + (n > 50 ? `共 ${n} 夜` : '');
  };
  const historyTag = r => {
    const joined = !r.me && r.day ? `第 ${r.day} 夜入队` : '';
    const stats = [['击杀',r.kills],['探索',r.tot?.trips],['负伤',r.tot?.wounds]];
    const list = [...(r.deeds || [])].sort((a,b) => a.n - b.n);
    const body = $('.in2', tag);
    body.innerHTML = `<h3>${namePlate(r)}</h3><div class="joined">${joined}</div><div class="notches">${notches(r)}</div>
      <div class="att">${stats.map(([key,v]) => `<div><b class="n">${v || 0}</b><span>${key}</span></div>`).join('')}</div>
      <div class="deedList">${list.map(d => `<div><span>第 ${d.n} 夜</span><b>${deedText(d)}</b></div>`).join('')}</div>`;
    $$('.deedList b', body).forEach((b,i) => {
      if (b.scrollWidth <= b.clientWidth) return;
      b.parentNode.dataset.t = 'txt:' + b.textContent;
      b.parentNode.dataset.s = 'l';
      // 放不下先省地名，型号要看得全
      if (list[i].k === 'find') b.textContent = b.textContent.replace('从' + list[i].place, '');
    });
  };
  const show = i => {
    sel = sel === i ? NO : i;
    stopTurn();
    for (const k in M) { M[k].classList.toggle('on', +k === sel); if (+k === sel) delete M[k].dataset.t; else M[k].dataset.t = 'rat:' + k; }
    box.classList.toggle('pick', sel !== NO); const on = sel !== NO;
    for (const q of ['.tag', '.tre', '.skr']) $(q, P.e).classList.remove('on');
    $('.acts', P.e).classList.toggle('on', on); hintOff(); if (!on) return win();
    const r = R(i);
    if (!M[i]) { f = '全部'; lay(); M[i].classList.add('on'); }
    ease(); mv(seat(i), 1);
    void $('.tag', P.e).offsetWidth; $('.tag', P.e).classList.add('on'); $('.skr', P.e).classList.add('on'); slots(i);
    actsUp(i); fillTag(i);
  };
  // 选中这只的三个钮：武器、岗位、随身武器
  let actSig = ''; const actKey = r => [r.gun, r.side, r.at, S.itm(r.gun)?.hp > 0].join(), actsUp = i => {
    const r = R(i), g = S.gid(r), sg_ = S.sid(r); actSig = actKey(r);
    const [a, b] = $$('.acts button', P.e), J = SEAT[r.at]; patch(a, `${im(picOf(g))}<span>更换武器<small>${nameOf(g)}</small></span>`); a.dataset.t = r.gun ? 'it:' + r.gun : 'gun:' + g; b.classList.toggle('off_', i === ME); patch(b, i === ME ? '' : `${J ? im(J[2]) : ''}<span>更换岗位<small>${where(r)}</small></span>`); const sd = $('.acts .sd', P.e); sd.classList.toggle('off_', !heavy(g)); patch(sd, `${im(picOf(sg_))}<span>随身武器<small>${nameOf(sg_)}</small></span>`); $$('.acts small', P.e).forEach(fitTx); sd.dataset.t = 'gun:' + sg_;
  };
  let tagSig = '', skillSig = '', check = 0;
  const skillKey = r => [r.job, r.lv, r.job2, r.lv2, r.sk.length, r.rt].join('|');
  P.toggleLearning = () => {
    hintOff();
    const n = S.setAutoLearn(!S.auto.learn);
    if (cur === 'rats') {
      if (n) L.forEach(sg);
      if (sel !== NO) {
        slots(sel);
        skillSig = skillKey(R(sel));
        if (tre.classList.contains('on')) tree(sel);
      }
    }
    G.save?.();
    return n;
  };
  const tagKey = r => back ? JSON.stringify([r.day,r.kills,r.nights,r.tot,r.deeds]) :
    [r.mor, r.at, r.hurt, Math.ceil(r.hp), Math.round(r.en), mealText(r), r.meal?.points, S.phase, r.gun, r.side, (Math.max(0, ...Object.values(r.px || {})) * 50 | 0) + '/' + ((r.px?.[r.job] || 0) * 50 | 0)].join('|');
  const fillTag = i => {
    const r = R(i), mind = r.me ? '' : moraleTip(r), need = moraleNeed(r);
    tagSig = tagKey(r); skillSig = skillKey(r);
    $('b', flip).textContent = back ? '属性' : '经历';
    if (back) return historyTag(r);
    const rank = r.me ? '' : `<button class="b2 spec-action" data-t="txt:选择专精|当前${r.main ? '固定' + r.main : '按经验自动选择'}|只有主职业才能满级" data-s="l">选专精</button>`;
    const morale = r.me ? '' : `<div class="mind" data-t="txt:${mind}" data-s="l"><span>士气</span>${moraleGrid(r.mor, need)}<b class="n">${r.mor}/${need}</b></div>`;
    const last = shortMeal(r), hungry = r.meal?.full > 0 && r.meal.full < .999;
    const meal = r.me ? '' : `<div class="meal-stat" data-t="txt:${mind}" data-s="l"><span>上餐</span><b>${last}</b>${hungry ? '<em>未饱</em>' : ''}</div>`;
    const h = r.px?.[r.job] || 0, xp = r.job && r.lv < 10 ? clamp((h - XPH[r.lv]) / (XPH[r.lv + 1] - XPH[r.lv]), 0, 1) * 100 : r.lv ? 100 : clamp(Math.max(0, ...Object.values(r.px || {})) / XPH[1], 0, 1) * 100, bad = r.hurt ? ['c_hurt', `${r.sev ? '重伤' : '受伤'}|恢复：${S.restN(r)} 夜${SEAT[r.bk]?.[0] === '墙上' && !r.sub ? '|恢复后返回' + r.bk : ''}`] : S.tired(r) ? ['c_zz', '疲劳|射速、工作速度 −15%|白天恢复'] : null; patch($('.in2', P.e), `<h3>${namePlate(r)}</h3>${rank}<p>${where(r)}${forWho(r) ? ` <span data-t="txt:顶替${forWho(r)}|恢复后换回" data-s="l">顶替${forWho(r)}</span>` : ''}${bad ? `<img src="${AS[bad[0]]}" data-t="txt:${bad[1]}" data-s="l">` : ''}${(r.tr || []).map(t => TEMP[t] ? `<u data-talent="${talentTier(t)}" data-t="txt:${TEMP[t][0]}|${talentName(t)}|${TEMP[t][1]}" data-s="l">${TEMP[t][0]}</u>` : '').join('')}</p><div class="zj">${r.job ? bars(r.job, r.lv, 10) : '<div><span>新手</span></div>'}${r.job2 ? bars(r.job2, r.lv2, 6) : ''}</div><div class="xp" data-t="txt:经验|守夜、工作获得|每级提升属性${r.me ? '' : '|主职从 3 级起每级多需 1 格士气'}" data-s="l"><span>经验</span><i style="--p:${xp.toFixed(0)}%"></i></div><div class="att">${attOf(r).map(([n, v, p, d]) => `<div data-t="txt:${n}|${d}|每级：+${p}" data-s="b"><b class="n">${v}</b><span>${n}</span></div>`).join('')}</div><div class="vit">${vitOf(r).map(([n, v, c, d, e]) => `<div class="${c} ${v < 30 ? 'low' : ''}" data-t="txt:${n}|${d}|${e}" data-s="l"><span>${n}</span><i style="--p:${v}%"></i><b class="n">${v}%</b></div>`).join('')}${morale}</div>${meal}`);
    const button = $('.spec-action', P.e);
    if (button) button.onclick = () => specialty(i);
  };
  P.tick = dt => {
    if (sel === NO || lrn || (check -= dt) > 0) return;
    check = .4;
    const r = R(sel);
    if (!r) return;
    if (actSig !== actKey(r)) actsUp(sel);
    if (skillSig !== skillKey(r)) {
      lay(); slots(sel);
      if (tre.classList.contains('on')) r.job ? tree(sel) : shutT();
    } else if (tagSig === tagKey(r)) return;
    fillTag(sel);
  };
  // 顶部头像可往任意方向拖。触屏横划队列仍然翻页，向上拖鼠鼠则换岗。
  let dn = null, moved = 0, cancelDrag;
  P.e.addEventListener('pointerdown', e => {
    if (!e.isPrimary || D || cancelDrag || menuOn()) return;
    const row = box.contains(e.target), src = e.target.closest('.ms,.hs button');
    if (!row && !src) return;
    moved = 0;
    const r = src && R(src.dataset.i);
    dn = { id: e.pointerId, el: src && ($('.b,img', src) || src), x: e.clientX, y: e.clientY, left: x, row,
      rat: e.button === 0 && can1(r) && !r.me ? r : null };
  });
  addEventListener('pointermove', e => {
    if (!dn || e.pointerId !== dn.id) return;
    const dx = (e.clientX - dn.x) / K / z, dy = (e.clientY - dn.y) / K / z;
    if (!moved && Math.hypot(dx, dy) < 10) return;
    if (dn.rat && !(dn.row && e.pointerType === 'touch' && Math.abs(dx) > Math.abs(dy))) {
      const i = dn.rat.id, px = dn.row && dn.el ? dn.el.getBoundingClientRect().height : 90 * K;
      dn = null; moved = 1;
      cancelDrag = dragRat(i, e, landing => {
        cancelDrag = null;
        if (landing && cur === 'rats' && sel !== NO) {
          const s = sel;
          show(s);
          if (M[s]) show(s);
        }
      }, { px });
    } else if (dn.row) {
      dn.rat = null; moved = 1; hintOff(); mv(dn.left + dx, 1);
    }
  });
  const release = e => { if (dn?.id === e.pointerId) dn = null; };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('blur', () => dn = null);
  box.onwheel = e => { hintOff(); mv(-(e.deltaY || e.deltaX) / z); e.preventDefault(); };
  P.fit = () => { z = LO ? clamp(VH / 680, .7, 1) : clamp(VH / 900, 1, 1.6); inn.style.setProperty('--z', z); }; P.fit(); P.sized = () => { dn = null; inn.style.transition = ''; lay(); if (sel !== NO && M[sel]) mv(seat(sel), 1); };
  box.onclick = e => { if (tShut && performance.now() - tShut < 500) { tShut = 0; return; } if (!moved && sel !== NO && !e.target.closest('.ms')) show(sel); };
  $$('.ord button', P.e).forEach((b, i) => b.onclick = () => { ord = i; $$('.ord button', P.e).forEach((q, k) => q.classList.toggle('on', k === i)); lay(); mv(0, 1); });
  $$('.acts button', P.e).forEach((b, k) => b.onclick = () => { const i = sel; if (!R(i)) return; if (k === 2) pickSide(i, () => { sel = NO; show(i); }); else if (k === 0) swap(i, () => { go('rats'); show(i); flash(i); }); else pickJob(i, () => { sel = NO; lay(); show(i); }); });
  /* 从武器库拖过来的枪 */
  const flash = i => { const m = M[i]; if (!m) return; const e = el('span', 'eqp', '<b>已装备</b>'); m.append(e); setTimeout(() => e.remove(), 900); $$('.b,.by', m).forEach(q => q.animate([{ filter: 'brightness(3) saturate(.4)', transform: 'scaleY(.95)' }, { filter: 'brightness(1.5)', transform: 'scaleY(1.03)', offset: .4 }, { filter: 'none', transform: 'none' }], { duration: 520, easing: 'ease-out' })); };
  let roll; P.drop = d => { D = d; sel = NO; f = d ? '全部' : f; box.classList.remove('pick'); P.e.classList.toggle('dropm', !!d); $('.ttl', P.e).textContent = d ? nameOf(d.g) : '鼠鼠'; cancelAnimationFrame(roll); if (d) { x = 0; const go_ = () => { if (!D) return; const v = D.x < 150 ? 1 - D.x / 150 : D.x > VW - 150 ? -(D.x - VW + 150) / 150 : 0; if (v) { mv(clamp(v, -1, 1) * 17 / z); } roll = requestAnimationFrame(go_); }; roll = requestAnimationFrame(go_); } };
  P.aim = i => { for (const k in M) M[k].classList.toggle('aim', +k === i); $$('.hs button', P.e).forEach(b => b.classList.toggle('aim', +b.dataset.i === i)); };
  P.worn = async (i, g, d) => { lay(); const k = L.indexOf(+i), q = (128 + GAP * k + x) * z; if (q < 0 || q > VW - 200 * z) { ease(); mv(centre(k), 1); await new Promise(r => setTimeout(r, 320)); } const m = rc(M[i]); await fly(im(picOf(g)), { x: d.x - 150, y: d.y - 60, w: 300, h: 120 }, { x: m.x + m.w / 2 - 70, y: m.y + 120 * z, w: 140, h: 56 }, 200); flash(i); await new Promise(r => setTimeout(r, 720)); };
  P.in = () => lay();
  P.out = () => { dn = null; cancelDrag?.(); if (sel !== NO) show(sel); };
  P.show = i => { if (sel !== i) show(i); }; P.flash = flash;
  hooks.push(() => { if (cur === 'rats') { const s = sel; lay(); if (s !== NO && !R(s)) show(s); } });
};
