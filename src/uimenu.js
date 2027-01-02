import { MODES } from './outposts.js';
// 右上角的菜单：图鉴、携带技能、天气季节、自动规则、仓库、统计、设置。都开在正中那块木板上，点外面就收
import { DISH, GRADES, GRADE, dishName, dishPoints } from './meals.js'; import { patch, $, $$, el, S, G, im, R, GN, PIC, have, num, row, tim, wxPic, pk, PG, toast, hintOff, shakeE, zoomTop, wide } from './uikit.js';
import { FOE, KINDS, FOES } from './foe.js'; import { SKILLS, SUP, SK_MAX } from './support.js'; import { WX, SEASON, SLEN, AUT, sdayOf } from './weather.js'; import { rankOf } from './mobs.js'; import { BKEY } from './bossact.js'; import { nameOf } from './goods.js'; import { ingN } from './site.js'; import { GUN } from './arms.js'; import { FPIC, SZK } from './uihud.js'; import { snd } from './audio.js'; import { cue } from './uisound.js'; import { SET, setPref, resetPref, onPref } from './prefs.js'; import { gunBook, gunsN } from './uiarms.js';
export const initMenu = act => {
  // 图鉴、仓库、统计、天气开着的时候，里头的数跟着游戏走：一秒照原样再写一遍，没变就不动
  let live = null, redo = 0, mine = ''; setInterval(() => {
    if (live && !mine.split(' ').every(k => pkr.classList.contains(k))) live = null;        // 弹窗已经换成别处开的页面了，别再往里刷
    if (!live || document.hidden || !pkr.classList.contains('on') || pkr.matches(':active')) return; const at = $$('*', pkr).filter(e => e.scrollTop > 0).map(e => [e, e.scrollTop]);
    redo = 1; try { live(); } finally { redo = 0; } for (const [e, y] of at) if (e.isConnected && e.scrollTop !== y) e.scrollTop = y;
  }, 1000).unref?.();
  const M = $('.menu'), pkr = $('.pkr'), open = (c, h) => { if (redo) { if (pkr.h_ !== h) { patch(pkr, h); pkr.h_ = h; } return pkr; } live = null; mine = c; pkr.h_ = h; if (/^mbk/.test(c) && !pkr.classList.contains('on')) cue('page', 'book'); pkr.className = 'pkr ' + c; pkr.onclick = null; pkr.innerHTML = h; pk(1); return pkr; }, hd = (t, s = '') => `<header><b>${t}</b><small>${s}</small></header>`;
  /* ---------- 怪物图鉴 ---------- */
  let sel = 'walk', kind = 'n';
  const RANK = ['Boss', '小头目', '高级丧尸'];
  const book = () => { const L = FOE.filter(f => f.c === kind), seen = FOE.filter(f => S.foe[f.k]).length; S.foeNew = 0; if (!L.some(f => f.k === sel)) sel = (L.find(f => S.foe[f.k]) || L[0]).k; const f = FOES[sel], Q = S.foe[sel], e = open('mbk', `${hd('怪物图鉴', `${seen} / ${FOE.length}`)}<nav class="kd">${Object.entries(KINDS).map(([k, n]) => `<button data-c="${k}" class="${k === kind ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="fb"><div class="fg">${L.map(q => `<button data-k="${q.k}" class="${q.k === sel ? 'on' : ''} ${S.foe[q.k] ? '' : 'un'}"><span class="zp">${im('z_' + (FPIC[q.k] || 'walk'))}</span><b>${S.foe[q.k] ? q.n : '未知'}</b></button>`).join('')}</div><div class="fd ${Q ? '' : 'un'}"><span class="zb">${im('z_' + (FPIC[sel] || 'walk'))}</span>${Q ? `<h3>${f.n}</h3><p class="k">${f.d}</p><h4>特点</h4>${f.act.map(a => `<p>${a}</p>`).join('')}${f.res ? `<h4>抗性</h4><p>${f.res}</p>` : ''}<h4>弱点</h4><p class="u">${f.weak.join('、')}</p>${f.tip ? `<p class="dim">${f.tip}</p>` : ''}<footer>${f.c === 'b' ? row('当前级别', RANK[rankOf(BKEY.indexOf(f.k), S.hourN)]) : ''}${row('首次出现', `第 ${Q[0]} 夜`)}${row('已击杀', num(Q[1]))}</footer>` : '<h3>未知</h3><p class="dim">遭遇后解锁</p>'}</div></div>`); $$('.kd button', e).forEach(b => b.onclick = () => { kind = b.dataset.c; book(); }); $$('.fg button', e).forEach(b => b.onclick = () => { sel = b.dataset.k; book(); }); };
  /* ---------- 携带技能 ---------- */
  const skd = () => { const L = Object.keys(SKILLS).filter(k => !SKILLS[k].items && !SKILLS[k].device), e = open('mdk', `${hd('携带技能', `${S.deck.length} / ${SK_MAX}`)}<div class="g">${L.map(k => { const q = S.hasSk(k) ? S.sk(k) : SKILLS[k], on = S.deck.includes(k), h = S.hasSk(k); return `<button data-k="${k}" class="${on ? 'on' : ''} ${h ? '' : 'lk_'}" data-t="txt:${SKILLS[k].name}|${SKILLS[k].desc || ''}|冷却：${Math.round(q.cd)} 秒${h ? '' : '|未解锁'}"><span class="sp_">${im(SZK(k))}</span><b>${SKILLS[k].name}</b><small>${h ? on ? '已装备' : '未装备' : '未解锁'}</small></button>`; }).join('')}</div>${S.sups().length ? `<h4>支援装备</h4><div class="g s">${S.sups().map(k => `<button data-s_="${k}" class="on" data-t="gun:${S.sup[k]}"><span class="sp_">${im('g_' + S.sup[k])}</span><b>${SUP[S.sup[k]].name}</b><small>${MODES[S.loadFor(S.sup[k]).mode]}</small></button>`).join('')}</div>` : ''}`); $$('button[data-k]', e).forEach(b => b.onclick = () => { const k = b.dataset.k; if (b.classList.contains('lk_')) return shakeE(b); if (!S.deckTog(k)) { shakeE(b); return toast(`最多携带 ${SK_MAX} 个技能`); } hintOff(); skd(); }); $$('button[data-s_]', e).forEach(b => b.onclick = () => { const k = b.dataset.s_; S.toggleSupport(k); hintOff(); skd(); }); };
  /* ---------- 天气季节 ---------- */
  const moonDay = d => d < 0 ? '已过去' : d ? `${d} 夜后` : '今晚';
  const wx = () => { const d = sdayOf(S.night), now = S.season, tm = S.wxOf(S.night + 1); open('mwx', `${hd('天气季节', `${SEASON[now].n}季　第 ${d} / ${SLEN} 天`)}<div class="w2">${[[S.night, '今天'], [S.night + 1, '明天']].map(([n, t]) => { const k = n === S.night ? S.wxId : tm, W = WX[k]; return `<div><span class="wp">${wxPic(k)}</span><div><h3>${t}　${W.n}</h3>${W.fx.map(q => row(...q)).join('')}</div></div>`; }).join('')}</div><div class="w4">${SEASON.map((q, i) => `<div class="${i === now ? 'on' : ''}"><h3>${q.n}季</h3><p class="dim">${q.d}</p>${q.fx.map(a => row(...a)).join('')}${i === AUT && i === now && S.night > SLEN ? row('血月', moonDay(S.moonIn(SLEN))) : ''}</div>`).join('')}</div>`); };
  /* ---------- 自动规则 ---------- */
  const RULE = [['rot', '自动补位', '受伤的鼠鼠由空闲的顶替，恢复后返回原岗位'], ['gear', '自动装备', '城墙、小队的鼠鼠自动换上武器库里更好的武器'], ['fix', '自动维修', '耐久低于 50 的武器送往工坊维修'], ['ammo', '自动补充弹药', '弹药、炮弹不足时自动制造'], ['plant', '自动种植', '收获后按季节、库存和伙食需求选种'], ['cook', '自动做菜', '根据分餐标准和食材选择菜品'], ['learn', '自动学习', '按性格为鼠鼠选择技能'], ['act', '自动释放技能', '关闭后，夜间点击头顶图标释放']];
  const rule = () => { const e = open('mru', `${hd('自动规则', `${RULE.filter(q => S.auto[q[0]]).length} / ${RULE.length}`)}<div class="rl">${RULE.map(([k, n, d]) => `<button data-k="${k}" class="${S.auto[k] ? '' : 'off'}"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><span><b>${n}</b><small>${d}</small></span><em>${S.auto[k] ? '开启' : '关闭'}</em></button>`).join('')}</div>`); $$('.rl button', e).forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'plant') S.setPlantAuto(!S.auto.plant); else if (k === 'learn') PG.rats.toggleLearning(); else S.auto[k] = S.auto[k] ? 0 : 1; b.classList.toggle('off', !S.auto[k]); $('em', b).textContent = S.auto[k] ? '开启' : '关闭'; $('header small', e).textContent = `${RULE.filter(q => S.auto[q[0]]).length} / ${RULE.length}`; }); };
  /* ---------- 仓库 ---------- */
  const store = () => {
    const food = Object.entries({ dry: S.res.food, ...S.dishes }).filter(([, v]) => v > 1e-7).sort(([a], [b]) => GRADE[a] - GRADE[b]);
    const amount = v => v < .005 ? '不足 0.01' : +v.toFixed(2);
    const ready = food.map(([c, v]) => `<div data-t="txt:${dishName(c)}|每份士气：${dishPoints(c)} 格|库存：${amount(v)} 份">${im(DISH[c] || 'f_' + c)}<span>${dishName(c)}</span><small>${GRADE[c] ? GRADES[GRADE[c]] : ''}</small><i></i><b class="n">${amount(v)}</b></div>`).join('');
    const raw = Object.entries(S.larder).filter(([, v]) => v > 1e-7).map(([c, v]) => `<div data-t="txt:${ingN(c)}|库存：${amount(v)} / ${num(S.larCap)}|用途：做菜">${im('f_' + c)}<span>${ingN(c)}</span><i></i><b class="n">${amount(v)}</b></div>`).join('');
    const stock = (name, list, total, cls) => `<section><h4>${name}<small><b class="n">${amount(total)}</b> 份</small></h4><div class="stores ${cls}">${list}</div></section>`;
    const K = Object.keys(GN).filter(k => k in S.res);
    open('mst', `${hd('仓库', S.bLv('depot') ? `${S.bLv('depot')} 级` : '')}<div class="sg">${K.map(k => {
      const v = have(k), c = S.capR(k);
      return `<div data-t="res:${k}">
        ${im(PIC[k])}<b>${GN[k]}</b><i class="tape" style="--p:${Math.min(100, v / c * 100).toFixed(1)}%"></i>
        <span class="n">${num(v)} / ${num(c)}</span></div>`; }).join('')}</div>
      <div class="larder">${ready ? stock('成菜和干粮', ready, S.amountOf('food'), 'cooked-stock') : ''}${raw ? stock('食材', raw, S.larSum, 'raw-stock') : ''}</div>`); };
  /* ---------- 统计 ---------- */
  const stat = () => { const top = [...S.rats].sort((a, b) => (b.kills || 0) - (a.kills || 0))[0], made = Object.values(S.made).reduce((a, b) => a + (+b || 0), 0), trip = S.tripN || 0; open('mta', `${hd('统计')}<div class="ta">${[['当前阶段', `${S.sub.big}　${S.sub.n}`], ['夜晚', `第 ${S.night} 夜`], ['最高纪录', `第 ${Math.max(S.best, 0)} 夜`], ['防守失败', S.losses + ' 次'], ['游戏时间', tim(S.playT)], ['击杀丧尸', num(S.kills)], ['鼠鼠', S.rats.length + ' 只'], ['小营地', `${S.townLv} 级，人口 ${num(S.people)}`], ['击杀最多', top && top.kills ? `${top.n}　${num(top.kills)}` : '—'], ['制造武器', made + ' 件'], ['探索', trip + ' 次'], ['收获作物', (S.cropN || 0) + ' 次'], ['怪物图鉴', `${FOE.filter(f => S.foe[f.k]).length} / ${FOE.length}`], ['武器图鉴', gunsN()]].map(q => row(...q)).join('')}</div>`); };
  /* ---------- 设置 ---------- */
  // 滑杆：[存的名字, 叫什么, 最小, 最大]，显示的都是百分之几；拨杆一行一个；帧数是三选一
  const SND = [['all', '主音量'], ['war', '战斗'], ['env', '环境'], ['ui', '界面']], PIC_ = [['lum', '亮度', 70, 130], ['shake', '画面震动'], ['pan', '镜头滚动速度', 50, 200], ['uz', '界面缩放', 70, 150]], FPS = [[30, '30'], [60, '60'], [0, '不限']];
  let sure = 0;
  const bar = ([k, n, a = 0, b = 100]) => `<label class="sld" data-k="${k}"><b>${n}</b><span><i class="tape"></i><input type="range" min="${a}" max="${b}" step="${b > 100 ? 5 : 1}" aria-label="${n}"></span><em class="n"></em></label>`;
  const lever = (k, n, t) => `<button class="lv_" data-k="${k}"${t ? ` data-t="txt:${n}|${t}"` : ''}><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><b>${n}</b><em></em></button>`;
  const set = () => {
    const e = open('mse', `${hd('设置')}<div class="sets"><section>${lever('snd', '声音')}<div class="vols">${SND.map(bar).join('')}</div>${lever('away', '切换窗口时静音', '点到别的窗口时静音，切回来恢复')}</section><section>${document.fullscreenEnabled ? lever('full', '全屏') : ''}${PIC_.map(bar).join('')}<div class="sld fps"><b>帧数上限</b><span>${FPS.map(([v, n]) => `<button data-fps="${v}">${n}</button>`).join('')}</span></div></section></div><footer><button class="btn" data-do="save">保存进度</button><button class="b2" data-do="def">恢复默认设置</button><button class="b2" data-do="dbg">调试</button><button class="b2" data-do="new">重新开始</button></footer>`);
    $$('.sld[data-k]', e).forEach(q => {
      const k = q.dataset.k, r = $('input', q), vol = SND.some(v => v[0] === k);
      r.oninput = () => { if (k === 'uz') return tell(q, +r.value); if (vol && !SET.snd) setPref('snd', 1); setPref(k, r.value / 100); if (k === 'lum') document.body.classList.add('lumi'); };        // 调亮度时背后不压暗
      r.onchange = () => { if (k === 'uz') setPref(k, r.value / 100); else if (vol) snd.taste(k);        /* 界面缩放松手才变，不然滑杆会从手底下跑开 */ else if (k === 'shake') G.cam.sh = 7; };
      r.onpointerup = r.onpointercancel = r.onblur = () => { document.body.classList.remove('lumi'); setTimeout(() => r.blur()); };        // 松了手键盘还给镜头
    });
    e.onclick = async ev => {
      const b = ev.target.closest('button'); if (!b) return; const { k, fps, do: d } = b.dataset;
      if (d !== 'new' && sure) { sure = 0; show(); }
      if (fps) setPref('fps', fps);
      else if (k === 'full') { try { document.fullscreenElement ? await document.exitFullscreen() : await wide(); } catch { toast('当前浏览器无法全屏'); } }
      else if (k) setPref(k, SET[k] ? 0 : 1);
      else if (d === 'save') toast(act.save() ? '进度已保存' : '当前无法保存进度');
      else if (d === 'def') { resetPref(); toast('已恢复默认设置'); }
      else if (d === 'dbg') { pk(0); act.debug(); }
      else if (sure) act.reset();
      else { sure = 1; show(); }
    };
    show();
  };
  const tell = (q, v) => { const r = $('input', q); q.style.setProperty('--v', (v - r.min) / (r.max - r.min)); $('em', q).textContent = v + '%'; };
  // 开着的时候只改数，不重画，拖着的滑杆才不会断
  const show = () => {
    if (!pkr.classList.contains('mse')) return;
    $$('.sld[data-k]', pkr).forEach(q => { const r = $('input', q), uz = q.dataset.k === 'uz', v = Math.round((uz ? Math.min(SET.uz, zoomTop()) : SET[q.dataset.k]) * 100); if (uz) r.max = Math.round(zoomTop() * 100); if (+r.value !== v) r.value = v; tell(q, v); });
    $$('.lv_', pkr).forEach(q => { const k = q.dataset.k, on = k === 'full' ? !!document.fullscreenElement : !!SET[k]; q.classList.toggle('off', !on); q.setAttribute('aria-pressed', on); $('em', q).textContent = on ? '开启' : '关闭'; });
    $$('[data-fps]', pkr).forEach(q => q.classList.toggle('on', +q.dataset.fps === SET.fps));
    $('.vols', pkr).classList.toggle('off_', !SET.snd);
    const n = $('[data-do="new"]', pkr); n.classList.toggle('w', !!sure); n.textContent = sure ? '确认删除存档并重新开始' : '重新开始';
  };
  onPref(show); document.addEventListener('fullscreenchange', show); addEventListener('resize', show);
  const LIVE = new Set(['武器图鉴', '怪物图鉴', '天气季节', '仓库', '统计']), IT = [['武器图鉴', gunsN, () => gunBook(open, hd)], ['怪物图鉴', () => `${FOE.filter(f => S.foe[f.k]).length} / ${FOE.length}`, book], ['携带技能', () => `${S.deck.length} / ${SK_MAX}`, skd], ['天气季节', () => `明天 ${WX[S.wxOf(S.night + 1)].n}`, wx], ['自动规则', () => `${RULE.filter(q => S.auto[q[0]]).length} / ${RULE.length}`, rule], ['仓库', () => '', store], ['统计', () => '', stat], ['设置', () => '', set]];
  M.innerHTML = IT.map((m, i) => `<button style="--s:${(i + 6) % 7}"><b>${m[0]}</b><small></small></button>`).join(''); $$('button', M).forEach((b, i) => b.onclick = () => { sure = 0; M.classList.remove('on'); IT[i][2](); if (LIVE.has(IT[i][0])) live = IT[i][2]; }); PG.menu_ = () => $$('small', M).forEach((e, i) => { e.textContent = IT[i][1](); }); PG.deck_ = skd; PG.book_ = k => { sel = k; kind = FOES[k].c; book(); };
};
