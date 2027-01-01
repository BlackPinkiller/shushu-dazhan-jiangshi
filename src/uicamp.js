import { Road } from './road.js';
import { bindWorker, allWorkers } from './uistaff.js';
import { buildingName, modLink, improvements, visitorCard, visitors, visitorKey, arrivals } from './uifacilities.js';
// 营地页：镜头挪到后院，直接在实景上点房子、点地；上面的目标、天色条、路牌跟城墙那边是同一套（uihud.js 的 Hud.top）；架子上拖一样下来摆到空地上，选谁去盖；工地随时点开换工人
import { patch, bdLive, moraleOverview, $, $$, el, S, G, K, SZ, im, ME, face, page, PG, cur, pop, toast, hintAt, hintOff, pt, scr, clamp, num, tim, eatTx, LO, row, costs, resBar, menuOn, lackOf, lackTx, PIC, rewardText, have, crewBox, put, bdAt, bdOff, bdOn, lvOf, can1, R, go, refresh, hooks, shakeE, VW, VH, SW } from './uikit.js';
import { GRADE, GRADES, dietGrade, TASTE, DISH, STAPLES, DRY_YIELD, dishName, dishPoints } from './meals.js';
import { workLabel, freeByMoving, blocksAnother } from './placement.js';
import { BLD, ZK, KIN, CROP, FORD, OPEN, baseOf, mixOf, ingN } from './site.js'; import { STAKE } from './yard.js'; import { SEAT, moraleNeed } from './rats.js'; import { at, plotAt, toW, PLOTS, CAMV, PXU, KIT, COOP, inR, CLEAR, spotRadius } from './lot.js'; import { Hud, holdRat } from './uihud.js'; import { dragRat } from './jobdrag.js'; import { snd } from './audio.js'; import { cue } from './uisound.js'; import { Marks } from './marks.js'; import { SUB } from './stage.js';
export const initCamp = () => {
  const P = page('camp', `<div class="shade t"></div><svg class="ovl"></svg><div class="tms"></div><button class="visitorPin" hidden></button>${Hud.top()}<button class="stake" hidden aria-label="开拓空地" data-t="txt:开拓空地"></button><div class="rs"></div><button class="lnk cancelLot" hidden>取消</button><button class="tg">${im('i_hammer')}<b>建造</b></button><div class="shelf" inert><button class="lnk cl">收起</button><button class="shift prev" aria-label="上一组建筑"></button><div class="its"></div><button class="shift next" aria-label="下一组建筑"></button></div>`, 1), shelfE = $('.shelf', P.e), ovl = $('.ovl', P.e), tms = $('.tms', P.e);
  const JOBOF = { shop: '工坊', lab: '研究所', med: '医务室', board: '训练场', saw: '林地' }, imOf = (k, l) => BLD[k].im[Math.max(0, l - 1)], nmOf = k => k === 'land' ? '开拓空地' : k === 'wall' ? '城墙' : BLD[k].n;
  P.nm = nmOf; let up = false, drag = null, pv = null, hot = null, hk = '', ht, sig = '', open_ = null, skip = 0, slow = 0;
  /* ---------- 画面坐标 ---------- */
  const W = e => G.toWorld(e.clientX, e.clientY), box = (x0, y0, x1, y1) => { const a = scr(x0, y1), b = scr(x1, y0); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; };
  const rectOf = k => { const f = G.yard.pic(G.farm, imOf(k, S.upOf(k)?.lv || S.bLv(k)).slice(2), ZK(k)), p = G.yard.pos(k); if (!f || !p) return null; const [ox, oy, w, h] = f.o; const up = BLD[k].roof ? G.yard.pic(G.farm, 'ftop', ZK(k)).o[1] : 0; return [p[0] - ox + w * .12, p[1] + oy - h * .9, p[0] - ox + w * .88, Math.max(p[1] + oy, p[1] + up)]; };

  const hit = (x, y) => {
    const f = G.yard.life.visitorAt(x,y);
    if (f) return { t: 'guest', i: f.id };
    if (inR(KIT, x, y) && S.bLv('beds')) return { t: 'k' };
    if (inR(COOP, x, y) && S.bLv('farm')) return { t: 'h' };
    const g = G.yard.sign();
    if (g && Math.abs(x - g[0]) < 34 && y > g[1] - 12 && y < g[1] + 56) return { t: 'b', k: 'farm', sign: 1 };
    const i = plotAt(x, y);
    if (i >= 0 && G.yard.isO(i)) return { t: 'p', i };
    if (i >= 0 && S.upOf('farm') && G.yard.workPlots().includes(i)) return { t: 'b', k: 'farm' };
    // 先按真实轮廓点选，透明空隙再用原来的矩形辅助命中。
    const L = Object.keys(S.at_).filter(k => S.bLv(k) || S.upOf(k)).sort((a, b) => G.yard.pos(a)[1] - G.yard.pos(b)[1]);
    let front = null;
    for (const k of L) {
      if (S.occupies(k, x, y)) return { t: 'b', k };
      if (inR(rectOf(k), x, y)) front ??= k;
    }
    return front ? { t: 'b', k: front } : null;
  };
  /* ---------- 小窗 ---------- */
  const near = (r, w) => bdAt(() => {
    const q = box(...r);
    return [q.x + q.w / 2 > VW / 2 ? q.x - w / 2 - 26 : q.x + q.w + w / 2 + 26, q.y - 40];
  });
  const beside = (point, dx, dy) => bdAt(() => {
    const [x, y] = point();
    return [x + (x < VW / 2 ? dx : -dx), y - dy];
  });
  const landBoard = () => {
    // 保留原来在西侧开拓标牌旁的位置，随视口和镜头一起移动。
    const point = toW(P.pan + 485, 240);
    bdAt(() => scr(...point));
  };
  const lvs = (k, lv) => k === 'farm' ? `<div class="lv fm">${OPEN.slice(1).map((n, i) => `<div class="${i > lv ? 'f' : ''} ${i === lv - 1 ? 'c' : ''}" data-t="txt:${i + 1} 级|地块：${n}"><span style="--n:${Math.min(4, Math.ceil(n / 2))}">${'<i></i>'.repeat(n)}</span></div>`).join('')}</div>` : `<div class="lv">${BLD[k].im.map((m, i) => `<div class="${i > lv ? 'f' : ''} ${i === lv - 1 ? 'c' : ''}" data-t="txt:${i + 1} 级　${BLD[k].L[i]}|${BLD[k].d[i]}">${im(m)}</div>`).join('')}</div>`;
  const hand_ = (job, site) => {
    const L = site ? S.siteStaff(job, site) : S.staff(job), cap = site ? S.siteCap(site) : S.seatCap(job), key = SEAT[job][1];
    if (!cap) return '';
    return `<div class="hd_ staff-row">
      <span>${job}<b class="n">${L.length} / ${cap}</b><button class="lnk" data-all="1" hidden>全部</button></span>
      ${L.slice(0, 5).map(({ id }) => `<button data-w="${id}" data-t="rat:${id}">${face(id)}<small>${key} ${lvOf(id, key)} 级</small></button>`).join('')}
      ${L.length < cap ? `<button class="q" data-t="txt:空位|${SEAT[job][4]}">+</button>` : ''}
    </div>`;
  };
  let staffRefresh;
  const hands = (bd, job, re, site) => {
    const row = $('.staff-row', bd);
    if (!row) return;
    const crew = () => site ? S.siteStaff(job, site) : S.staff(job), roster = () => crew().map(r => r.id + r.at + S.busyAt(r)).join();
    const shown = roster();
    staffRefresh = () => { if (row.isConnected && bdOn() && shown !== roster()) re(); };
    const all = $('[data-all]', row);
    const L = $$('[data-w]', row);
    all.onclick = () => allWorkers(job, re, site);
    // 留出加号的位置。满员或名字较长时，余下的工位从同一座建筑打开。
    while (L.length && row.scrollWidth > row.clientWidth + 1) L.pop().remove();
    all.hidden = L.length >= crew().length;
    for (const b of $$('[data-w],.q', row)) bindWorker(b, job, re, job, site);
  };
  // 换行只在逗号那儿断，“2 件”“弹药”不拆开
  const parts = d => d.split('，').map(q => `<span style="white-space:nowrap">${q}</span>`).join('，<wbr>');
  const lockT = n => n && n.lk ? '需要' + n.lk : '';
  // 盖好的一处：现在什么样，下一级要什么，谁在这儿干活
  const storyRow = () => {
    const s = S.storyToday();
    if (!s?.job) return '';
    return `<p class="r" data-t="txt:营地里 3 级以下的鼠鼠每夜获得${s.job}经验"><span>讲故事</span><b>${s.rat.n}　${s.job}</b></p>`;
  };
  const info = k => {
    const b = BLD[k], lv = S.bLv(k), u = S.upOf(k), N = b.L.length, n = S.nextOf(k), bs = baseOf(k), job = JOBOF[bs] || (k === 'farm' ? '菜地' : ''), w = n ? S.upWhy(k) : '', one = JOBOF[bs] && S.kin(bs).length > 1 ? k : '', re = () => info(k), r = k === 'farm' ? null : rectOf(k); open_ = re; if (u) return site(k); if (r) near(r, 448); else beside(() => scr(...(G.yard.sign() || at(...PLOTS[1]))), 330, 180);
    const effects = b.fix || !lv ? [] : S.neighbors(k,S.spotOf(k)).map(([others,fx])=>row(others.map(buildingName).join('、'),fx));
    if (bs === 'fire' && lv) {
      const story = storyRow();
      if (story) effects.push(story);
    }
    const bonus = effects.length ? '<div class="siteBonus">'+effects.join('')+'</div>' : '';
    const bd = put(448, `<h3>${buildingName(k)}<small>${N > 1 ? `<span class="n">${lv}</span> 级` : ''}</small>${modLink(k)}${k === 'farm' && lv ? mode('plant') : ''}</h3>${N > 1 ? lvs(k, lv) : ''}${lv ? row('当前', parts(b.d[lv - 1])) : ''}${n ? `${row('下一级', parts(n.d))}<div class="cost">${costs(n.c)}<em>${tim(n.t)}</em></div>` : ''}${bs === 'beds' ? row('入住', `${S.rats.length} / ${S.beds}`) : ''}${bs === 'med' ? row('伤员', `${S.sick().length} / ${S.medN}`) : ''}${lv && S.nthTx(k) ? `<p class="r" data-t="txt:效率|等级最高的一座：100%|第 ${S.nthOf(k) + 1} 座：${S.nthTx(k)}"><span>效率</span><b>${S.nthTx(k)}</b></p>` : ''}${job && lv ? hand_(job, one) : ''}${bonus}<footer class="siteActions">${bs === 'fire' ? `<button class="b2 callers">访客列表</button>` : ''}${n ? `<button class="btn" ${w ? 'disabled' : ''}>${lockT(n) || w || (lv ? '升级' : '开垦')}</button>` : ''}${bs === 'shop' || bs === 'lab' || bs === 'radio' ? `<button class="b2 go_">${bs === 'shop' ? '制造' : bs === 'radio' ? '探索' : '研究'}</button>` : ''}${b.fix || !lv ? '' : '<button class="b2 mv_">移动</button>'}${!b.fix && lv ? '<button class="rz_" data-t="txt:拆除|返还 50% 材料">拆除</button>' : ''}</footer>`);
    const m = $('.mod-link', bd); if (m) m.onclick = () => improvements(k, re);
    if (bs === 'fire') bd.dataset.story = storyRow();
    const guests = $('.callers', bd); if (guests) guests.onclick = () => visit(k);
    const a = $('.btn', bd); if (a) a.onclick = () => crewBox(put, { title: b.n, sub: lv ? `升级到 ${n.lv} 级` : '开垦', co: n.c, sec: n.t, lv: n.lv, go: L => start(k, 0, L) }); const g = $('.go_', bd); if (g) g.onclick = () => { bdOff(); if (bs === 'shop') PG.shop.pick(k); go(bs === 'radio' ? 'map' : bs); }; const z = $('.rz_', bd); if (z) z.onclick = () => { const w = S.razeWhy(k); if (w) { toast(w); return shakeE(z); } if (!z.dataset.y) { z.dataset.y = 1; z.textContent = '确认拆除'; return; } const p = G.yard.pos(k), g = S.raze(k); if (!g) return; bdOff(); G.yard.dust(p[0], p[1], 22, 80, 1.3); snd.thud?.(300); toast(['已拆除', rewardText(g)].filter(Boolean).join('　')); refresh(); G.save?.(); }; const v = $('.mv_', bd); if (v) v.onclick = () => {
      bdOff(); place(k,lv,1);
    }; if (job) hands(bd, job, re, one); if (k === 'farm') plantMode(bd, re);
    bdLive(() => [S.bLv(k), !!S.upOf(k), n ? S.upWhy(k) + JSON.stringify(lackOf(n.c)) : ''].join('|'), re);
  };
  const start = (k, i, L) => { const w = S.build(k, i, L); if (w) { toast(w); return false; } snd.build?.(); pv = null; bdOff(); refresh(); return true; };
  // 正在盖的：换工人、加人、撤人
  const site = k => { const u = S.upOf(k); if (!u) return; open_ = () => site(k); if (k === 'land') landBoard(); else if (k === 'wall') bdAt(() => [VW - 500, 180]); else if (k === 'farm') { const p = PLOTS[G.yard.workPlots()[0]]; beside(() => scr(...at(...p)), 340, 160); } else near(rectOf(k), 470); crewBox(put, { title: nmOf(k), sub: k === 'land' ? '开拓中' : u.mod ? S.modName(u.mod) : u.lv > 1 ? `升级到 ${u.lv} 级` : '建造中', u, done: bdOff }); };
  P.site = site; P.info = info; P.at = k => { if (k === 'cook') { const q = box(...KIT); return [q.x + q.w / 2, q.y + q.h * .62]; } const r = k === 'farm' ? null : rectOf(k); if (r) return scr((r[0] + r[2]) / 2, r[3]); const g = G.yard.sign(); return g ? scr(g[0], g[1] + 52) : scr(...at(...PLOTS[1])); };
  // 从目标点过来：没盖的拉出建造架，盖了的、正在盖的打开它那扇小窗
  const visit = k => {
    open_ = () => visit(k);
    visitors(() => info(k));
  };
  P.want = k => {
    P.focus(k === 'visitors' ? 'fire' : k === 'refit' ? 'radio' : k);
    if (k === 'visitors') return S.bLv('fire') ? visit('fire') : P.want('fire');
    if (k === 'refit') {
      const job = S.ups.find(u=>u.mod) || S.upOf('radio');
      if (job) { P.focus(job.k); return site(job.k); }
      return S.bLv('radio') ? improvements('radio', () => info('radio')) : P.want('radio');
    }
    if (k === 'cook') { /* 镜头停稳了再开，不然卡片落不到伙房边上 */ const w = (q, n) => { const x = box(...KIT).x; if (Math.abs(x - q) < 1 || n > 60) kitchen(); else setTimeout(() => cur === 'camp' && w(x, n + 1), 60); }; return w(1e9, 0); } if (S.upOf(k)) return site(k); if (S.bLv(k) || BLD[k].fix) return info(k); P.shelf(true); const b = $(`.its [data-k="${k}"]`, P.e); if (b) { list.scrollLeft = clamp(list.scrollLeft, b.offsetLeft + b.offsetWidth - list.clientWidth, b.offsetLeft); arrows(); b.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], { duration: 700, delay: 250, iterations: 2 }); } };
  const mode = key => {
    const auto = !!S.auto[key], farm = key === 'plant', name = farm ? '种植' : '做菜';
    const tips = farm ? '自动按季节、库存和伙食需求选种|手动在收获后续种指定作物' : '自动按士气需求做菜，料多时多做好菜|手动可指定 ' + S.menuSize + ' 道菜，缺料时等待';
    return `<button class="food-mode${auto ? '' : ' off'}" data-mode="${+!auto}" aria-pressed="${auto}" data-t="txt:${name}方式|${tips}" data-s="l">
      <span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><b>${auto ? '自动' : '手动'}${name}</b></button>`;
  };
  const plantMode = (bd, re) => {
    const b = $('.food-mode', bd);
    if (b) b.onclick = () => { S.setPlantAuto(+b.dataset.mode); hintOff(); re(); };
  };
  const cols = n => n < 6 ? n : Math.ceil(n / 2);
  const crops = i => { const p = S.plots[i], left = c => { const q = Math.max(1, Math.ceil((c === p.c ? 1 - p.g : 1) * CROP[c].t / Math.max(.05, S.growSpd(c)))); return q; }; open_ = () => crops(i); const q = PLOTS[i]; const n = S.nextOf('farm');
    const columns = cols(S.seeds.length), w = Math.max(466, 68 + 120 * columns);
    bdAt(() => {
      const a = scr(...at(q[0] - 50, q[1])), b = scr(...at(q[0] + 50, q[1]));
      return [b[0] + w > VW - 20 ? a[0] - w / 2 : b[0] + w / 2, a[1] - 190];
    });
    const bd = put(w, `<h3>${p.c ? CROP[p.c].n : '空地'}<small>${p.c ? `约 <span class="n">${left(p.c)}</span> 夜后成熟` : ''}</small>${mode('plant')}</h3>
      <div class="sd plots-pick" data-plot="${i}" data-crop="${p.c}" style="--n:${columns}">${S.seeds.map(c => { const f = S.fitOf(c); return `<button data-c="${c}" class="${p.c === c ? 'on' : ''} ${f ? '' : 'lk'}" data-t="txt:${CROP[c].n}|成熟：约 ${left(c)} 夜|产量：+${Math.round(S.yieldOf(c))}|库存：${Math.floor(S.larder[c] || 0)} / ${num(S.larCap)}|菜肴：${CROP[c].dish}|${CROP[c].d}${f > 1 ? '|当季：产量 +40%' : f ? '' : '|本季无法种植'}">${im('f_' + c)}<b>${CROP[c].n}</b><small>${f ? `<span class="n">${left(c)}</span> 夜${f > 1 ? '<em>当季</em>' : ''}` : '非当季'}</small></button>`; }).join('')}</div>
      <div class="plant-actions">${p.c ? `<div class="growth"><span>生长</span><i class="tape" style="--p:${p.g * 100}%"></i><b class="n">${Math.floor(p.g * 100)}%</b></div>` : ''}
      <button class="lnk up_">${S.upOf('farm') ? '查看工地' : n ? '菜地升级' : '菜地改造'}</button>
      <button class="b2 all_" ${p.c ? '' : 'hidden'}>${p.c ? '全部种' + CROP[p.c].n : '全部种植'}</button></div>${hand_('菜地')}`);
    const x = $('.up_', bd); if (x) x.onclick = () => info('farm'); $$('.sd button', bd).forEach(b => b.onclick = () => { const c = b.dataset.c; if (b.classList.contains('lk')) return shakeE(b); S.setPlantAuto(false); if (S.plant(i, c)) { snd.plant(); G.yard.dust(...at(...q), 6, 30, .6); } crops(i); hintOff(); }); plantMode(bd, () => crops(i)); $('.all_', bd).onclick = () => { if (!p.c) return toast('选择作物'); S.setPlantAuto(false); let m = 0; for (let j = 0; j < 14; j++) if (S.plant(j, p.c)) { m++; G.yard.dust(...at(...PLOTS[j]), 3, 30, .6); } if (m) snd.plant(); crops(i); toast(m ? `${m} 块地已改种${CROP[p.c].n}` : '已全部种植'); }; hands(bd, '菜地', () => crops(i));
    bdLive(() => [S.season, !!S.upOf('farm'), !!S.nextOf('farm'), ...S.seeds.map(c => S.fitOf(c) + ':' + left(c) + ':' + Math.round(S.yieldOf(c)) + ':' + Math.floor(S.larder[c] || 0))].join('|'), () => crops(i)); };
  const next = () => S.phase === 'night' ? '明晚' : '今晚';
  const qty = n => n < .05 && n > 0 ? '<0.1' : n >= 100 ? num(Math.round(n)) : String(+n.toFixed(1));
  const cooked = (plan = S.cookPlan()) => {
    if (!S.cookN) return '<span class="no">缺少烹饪人员</span>';
    if (!S.auto.cook && !S.dishW) return '请点选菜品';
    if (!plan.M.length && S.amountOf('food') >= S.capR('food') + S.eatN()) return '<span class="no">食物仓已满</span>';
    return plan.M.map(c => `${dishName(c)} ×${qty(plan.made[c])}`).join('、') || '<span class="no">食材不足</span>';
  };
  const feed = () => row('每日消耗', eatTx() + ' 份') + row('成菜 / 干粮', qty(S.dishSum) + ' / ' + qty(S.res.food));
  // 饭单用铅笔圈选，前线、后勤分开留菜。
  const pen = '<svg viewBox="0 0 58 36" aria-hidden="true"><path d="M44 5C25 0 3 8 3 20C3 31 25 35 42 30C60 25 60 6 34 4C21 3 11 8 8 12"/></svg>';
  const dietLabel = { wall: '前线', camp: '后勤' };
  const dietRow = group => {
    const label = dietLabel[group];
    return `<div class="diet-row" data-group="${group}">
      <b>${label}<small><span class="n"></span> 只</small></b>
      ${['自动', ...GRADES].map((name, i) => `<button data-grade="${i - 1}" data-t="txt:${label}伙食|${i ? '优先供应' + name + '|基础士气：' + TASTE[i - 1] + ' 格|缺货时用其他食物补足' : '自动分餐|家常搭配好菜，先保证全员士气达标'}">${pen}${name}</button>`).join('')}
      <span class="dinner"></span></div>`;
  };
  const showDiet = (row, diners) => {
    const group = row.dataset.group, grade = dietGrade(S.diet[group]);
    const label = dietLabel[group];
    for (const b of $$('[data-grade]', row)) b.setAttribute('aria-pressed', grade === +b.dataset.grade);
    const L = diners.filter(d => d.group === group), short = L.filter(d => d.left > 1e-7).length;
    $('b .n', row).textContent = L.length;
    const low = L.filter(d => d.mor < moraleNeed(d.r));
    const forecast = low.slice(0, 5).map(d => d.r.n + '：差 ' + (moraleNeed(d.r) - d.mor) + ' 格');
    if (low.length > 5) forecast.push('另有 ' + (low.length - 5) + ' 只未达标');
    const served = {};
    for (const d of L) for (const [c, v] of Object.entries(d.items)) served[c] = (served[c] || 0) + v;
    const dishes = Object.keys(served);
    const foods = dishes.map(c => dishName(c) + ' ×' + qty(served[c]));
    const rule = grade < 0 ? '家常搭配好菜，先保证全员士气达标' : '优先分配' + GRADES[grade] + '，缺货时用其他食物补足';
    const dinner = $('.dinner', row);
    dinner.classList.toggle('short', !!(short || low.length));
    dinner.dataset.t = `txt:${next()}${label}伙食|${rule}|${foods.join('|') || '暂无供餐'}|${forecast.join('|') || (L.length ? '士气全部达标' : '无人用餐')}`;
    dinner.textContent = short ? short + ' 只吃不饱' : low.length ? low.length + ' 只士气不足' : dishes.map(dishName).join('、') || '—';
  };
  const reserveRow = () => {
    const target = S.dryReserve;
    const tip = '干粮储备|正餐备齐后补足储备|缺粮时仍会分给鼠鼠';
    return `<div class="dry-reserve">
      <label for="dry-target" data-t="txt:${tip}">干粮储备</label>
      <button data-dry="-1" aria-label="减少一份储备" ${target ? '' : 'disabled'}>−</button>
      <input id="dry-target" type="number" inputmode="numeric" min="0" max="${S.capR('food')}" step="1" value="${target}">
      <button data-dry="1" aria-label="增加一份储备" ${target >= S.capR('food') ? 'disabled' : ''}>+</button>份
      <span data-t="txt:${tip}">预计餐后 <b class="n"></b> 份</span>
    </div>`;
  };
  // 分餐设置只影响做菜和供餐预览，保留按钮本身、焦点和圈选动画。
  const showMeal = (bd, targets) => {
    const plan = S.cookPlan(), { diners, dry } = S.serve(plan);
    const selected = S.auto.cook ? plan.M : targets;
    for (const b of $$('.ds button', bd)) {
      const on = selected.includes(b.dataset.c);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    $('.bill-head>b', bd).textContent = next() + (plan.M.length > 1 ? '' : '菜单');
    const menu = $('.menu-plan', bd);
    patch(menu, cooked(plan));
    menu.dataset.t = `txt:${next()}做菜|${menu.textContent.split('、').join('|')}`;
    for (const row of $$('.diet-row', bd)) showDiet(row, diners);
    const reserve = $('.dry-reserve>span', bd);
    if (reserve) {
      reserve.classList.toggle('short', S.dryReserve - dry > 1e-7);
      $('.n', reserve).textContent = qty(dry);
    }
  };
  const kitchenKey = () => JSON.stringify([S.larder, S.dishes, S.res.food, S.auto.cook, S.dryReserve, S.capR('food'), S.season, S.cookN, S.eatN(), S.phase, S.campMorale(), S.menuSize, S.rats.map(r => [r.at, r.lv, r.mor, r.out, r.hurt])]);
  let shownMeal = ''; const felt = new WeakSet();
  const kitchen = () => {
    open_ = kitchen; shownMeal = kitchenKey();
    bdAt(() => { const q = box(...KIT); return [q.x + q.w / 2, q.y + q.h + 12]; });
    const has = c => S.larder[c] || 0;
    const seeds = S.seeds, stock = c => c === 'dry' ? S.res.food : S.dishes[c] || 0;
    const shelves = GRADES.map(() => []);
    for (const c of Object.keys(CROP)) {
      if (seeds.includes(c) || has(c) || stock(c) || c === S.dishW || c === S.dishW2) shelves[GRADE[c]].push(c);
    }
    const compact = shelves[1].length < 3 && shelves[2].length < 4 && !shelves[3].length;
    const targets = [S.dishW, S.dishW2].slice(0, S.menuSize).filter(Boolean);
    const card = c => {
      const dry = c === 'dry', ingredients = dry ? STAPLES : Object.keys(mixOf(c)), g = GRADE[c], can = S.dishCan(c);
      const tip = [dishName(c), '库存：' + qty(stock(c)) + ' 份', '可做：' + qty(can) + ' 份',
        ...(dry ? ['优先用库存多的主粮，可混用', '每份主粮可做 ' + +(DRY_YIELD * S.cookK).toFixed(3) + ' 份干粮'] : []),
        ...ingredients.map(i => {
          const line = `${ingN(i)}：${qty(has(i))} / ${num(S.larCap)}`;
          return can < 1e-7 && has(i) < 1e-7 ? `<span class=no>${line}</span>` : line;
        }),
        '每份士气：' + dishPoints(c) + ' 格'];
      if (dry) tip.push('探索队优先携带干粮');
      else tip.push(GRADES[g] + '基础：' + TASTE[g] + ' 格', CROP[c].d);
      return `<button data-c="${c}" class="${can < 1e-7 ? 'sh' : ''}" data-t="txt:${tip.join('|')}">
        ${im(DISH[c] || 'f_' + c)}<b${stock(c) >= 100 ? ' class="bulk"' : ''}>${dishName(c)}${stock(c) ? `<span class="n">×${qty(stock(c))}</span>` : ''}</b></button>`;
    };
    const cards = shelves.map((row, g) => {
      if (!row.length) return '';
      const count = row.reduce((n, c) => n + stock(c), 0);
      return `<div class="dish-row">
        <div class="dish-grade" data-t="txt:${GRADES[g]}|基础士气：${TASTE[g]} 格|成菜库存：${qty(count)} 份">${GRADES[g]}<small><span class="n">${qty(count)}</span> 份</small></div>
        <div class="ds" role="group" aria-label="${GRADES[g]}">${row.map(card).join('')}</div>
        ${g === 1 ? `<div class="ds dry-shelf">${card('dry')}</div>` : ''}</div>`;
    }).join('');
    const supplies = ['meat', 'spice', 'fish', 'cheese'].filter((c, i) => i < 2 || has(c) > 1e-7).map((c, i) => {
      const few = i < 2 && has(c) < S.eatN() * .3, dish = Object.keys(CROP).filter(k => mixOf(k)[c]).map(dishName).join('、');
      const tip = `${ingN(c)}|库存：${qty(has(c))} / ${num(S.larCap)}|${few ? '<span class=no>库存不足</span>|' : ''}用于${dish}|${[i < 2 ? '探索小镇、农场、超市可获得' : '', S.mk.on ? '铁桥贸易站有售' : ''].filter(Boolean).join('|')}`;
      return `<span class="n${few ? ' few' : ''}" data-t="txt:${tip}">${im(PIC[c])}${qty(has(c))}</span>`;
    }).join('');
    const bd = put(compact ? 614 : 736, `<div class="kitchen${compact ? ' compact' : ''}"><h3>伙房<small>食物
      <span class="n">${qty(S.amountOf('food'))} / ${num(S.capR('food'))}</span>　每天吃 <span class="n">${eatTx()}</span> 份</small>
      <span class="supplies">${supplies}</span>${mode('cook')}</h3>
      <div class="dish-shelves">${cards}</div>
      <div class="meal-slip">${im('c_pin', 'pn')}
        <div class="bill-head"><b>${next()}</b><span class="menu-plan n"></span>${moraleOverview()}</div>
        ${dietRow('wall')}${dietRow('camp')}
        ${S.auto.cook ? reserveRow() : ''}
      </div>${hand_('伙房')}</div>`);
    showMeal(bd, targets);
    // 触屏按住时不一定匹配 :active，先等这次点按结束再刷新整张卡。
    const panel = $('.kitchen', bd);
    const touch = e => panel.classList.toggle('touching', e.targetTouches.length > 0);
    if (!felt.has(panel)) { felt.add(panel); for (const type of ['touchstart', 'touchend', 'touchcancel']) panel.addEventListener(type, touch, { passive: true }); }
    const update = () => { hintOff(); kitchen(); };
    for (const b of $$('[data-mode]', bd)) b.onclick = () => { S.auto.cook = +b.dataset.mode; update(); };
    const input = $('#dry-target', bd);
    if (input) {
      const set = n => { S.auto.dryReserve = clamp(Math.trunc(n), 0, S.capR('food')); };
      input.onfocus = () => input.select();
      input.onchange = () => {
        if (Number.isFinite(input.valueAsNumber)) set(input.valueAsNumber);
        input.value = S.dryReserve;
      };
      input.onkeydown = e => {
        if (e.key !== 'Enter' && e.key !== 'Escape') return;
        e.preventDefault();
        if (e.key === 'Escape') input.value = S.dryReserve;
        input.blur();
        update();
      };
      for (const b of $$('[data-dry]', bd)) b.onclick = () => { set(S.dryReserve + +b.dataset.dry); update(); };
    }
    for (const b of $$('[data-grade]', bd)) {
      const group = b.parentNode.dataset.group, grade = +b.dataset.grade;
      b.onclick = () => {
        if (S.diet[group] === grade) return;
        S.diet[group] = grade;
        hintOff(); showMeal(bd, targets);
        $('path', b).animate([{ strokeDashoffset: 160 }, { strokeDashoffset: 0 }], { duration: 240, easing: 'ease-out' });
      };
    }
    for (const b of $$('.ds button', bd)) b.onclick = () => {
      const c = b.dataset.c, list = S.auto.cook ? [] : targets;
      if (list.includes(c)) list.splice(list.indexOf(c), 1);
      else { if (list.length >= S.menuSize) list.shift(); list.push(c); }
      [S.dishW = '', S.dishW2 = ''] = list; S.auto.cook = 0; update();
    };
    hands(bd, '伙房', kitchen);
  };
  /* ---------- 架子 ---------- */
  const list = $('.its', shelfE), prevArrow = $('.prev', shelfE), nextArrow = $('.next', shelfE);
  let press;
  const arrows = () => {
    prevArrow.disabled = list.scrollLeft < 1;
    nextArrow.disabled = list.scrollWidth - list.clientWidth - list.scrollLeft < 1;
  };
  const stride = () => list.firstElementChild.offsetWidth + parseFloat(getComputedStyle(list).columnGap);
  const scroll = dir => {
    hintOff();
    const step = stride(), count = Math.floor((list.clientWidth + 24) / step);
    list.scrollBy({ left: dir * count * step, behavior: 'smooth' });
  };
  prevArrow.onclick = () => scroll(-1); nextArrow.onclick = () => scroll(1);
  list.onscroll = () => { hintOff(); arrows(); };
  new ResizeObserver(arrows).observe(list);
  shelfE.onwheel = e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    list.scrollLeft += e.deltaMode || Math.abs(d) >= 60 ? Math.sign(d) * stride() : d;
  };
  // 横向划货架，往场景里拖则拿起建筑。等方向明确后再检查材料，避免浏览时弹提示。
  list.onpointerdown = e => {
    const b = e.target.closest('.it');
    if (!b || !e.isPrimary || e.button || drag) return;
    e.preventDefault(); list.setPointerCapture(e.pointerId);
    press = { e, b, x: list.scrollLeft, slide: false };
  };
  const take = e => {
    if (!press || press.e.pointerId !== e.pointerId) return;
    const { b, e: start } = press, dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
    if (e.type === 'pointermove' && !press.slide && Math.hypot(dx, dy) < 14) return;
    if (press.slide || (Math.abs(dx) >= 14 && Math.abs(dx) > Math.abs(dy) && list.scrollWidth > list.clientWidth)) {
      press.slide = true;
      list.scrollLeft = press.x - dx / K;
      if (e.type === 'pointerup') press = null;
      return;
    }
    press = null;
    list.releasePointerCapture(e.pointerId);
    if (!up) return;
    const k = b.dataset.k, n = S.nextOf(k);
    if (b.classList.contains('lk_')) return shakeE(b);
    if (BLD[k].fix) {
      shelf(false);
      P.focus(k);
      return requestAnimationFrame(() => requestAnimationFrame(() => { if (cur === 'camp' && !up && !drag) info(k); }));
    }
    const w = lackTx(n.c);
    if (w) { toast(w); return shakeE(b); }
    if (S.ups.length >= 3) return toast('最多同时建造 3 处');
    if (!S.lotPlan(k).rings.length) return noRoom(k);
    place(k, 1, 0, e);
  };
  list.onpointermove = list.onpointerup = take;
  list.onlostpointercapture = () => { press = null; };
  const shelf = v => { if (!v !== !up) cue(v ? 'page' : 'shut', 'shop'); press = null; up = P.shelfOpen = v; shelfE.inert = !v; shelfE.classList.toggle('on', v); $('.tg', P.e).classList.toggle('off', v); if (v) { bdOff(); items(); } }; P.shelf = shelf; pop(shelfE, () => shelf(false)); $('.tg', P.e).onclick = () => shelf(true); $('.cl', P.e).onclick = () => shelf(false);
  P.up = (i, h) => { const [a, b] = scr(...at(...PLOTS[i])), t = el('span', 'fl_', h); t.style.left = a + 'px'; t.style.top = b - 14 + 'px'; P.e.append(t); setTimeout(() => t.remove(), 1500); };
  const res = () => { const L = ['wood', 'part', 'build', 'food'].filter(k => k === 'wood' || k === 'food' || S.res[k] >= 1 || S.bLv('farm')); patch($('.rs', P.e), resBar(L)); };
  const items = () => { const A = Object.keys(BLD).filter(k => !S.bLv(k) && !S.upOf(k) && S.canMore(k)), L = A.filter(k => !S.nextOf(k).lk), X = A.filter(k => !BLD[k].of && S.nextOf(k).lk).slice(0, Math.max(1, 6 - L.length)); patch($('.its', P.e), [...L, ...X].map(k => { const n = S.nextOf(k), lk = n.lk; const K = KIN[baseOf(k)]; return `<button class="it ${lk ? 'lk_' : lackOf(n.c) ? 'lack' : ''}" data-k="${k}" data-t="txt:${BLD[k].n}|${BLD[k].d[0]}${BLD[k].of && S.nthTx(k, S.kin(baseOf(k)).length) ? `|第 ${S.kin(baseOf(k)).length + 1} 座效率：${S.nthTx(k, S.kin(baseOf(k)).length)}` : ''}${lk ? `|${lockT(n)}` : ''}">${im(BLD[k].im[0] || 'i_seeds', 'h')}<span class="nm">${BLD[k].n}${BLD[k].of ? `<i>已有 <b class="n">${K.filter(q => S.bLv(q) || S.upOf(q)).length}</b></i>` : ''}</span>${lk ? im('c_lock', 'lk') : `<span class="co">${Object.entries(n.c).map(([q, v]) => `<span class="${S.res[q] < v ? 'no' : ''}">${im(PIC[q])}<b class="n">${v}</b></span>`).join('')}<small>${tim(n.t)}</small></span>`}</button>`; }).join('') || '<p>没有可建造的建筑</p>');
    arrows();
  };
  /* ---------- 摆放：拖过去松手，或者点一下再点空地 ---------- */
  // 选址时保持镜头高度不变。鼠标点一下只拿起图纸，只有场景上的下一次按下才可确认。
  const previewAt = p => scr(...toW(p.x,p.y));
  const zoom = () => (scr(1000, 0)[0] - scr(0, 0)[0]) / 1000 / PXU;
  const setG = (g,k,lv,x,y) => {
    const [w,h,ox,oy] = SZ[imOf(k,lv)], z = ZK(k)*zoom();
    g.style.width = w*z+'px';
    g.style.left = x-ox*z+'px';
    g.style.top = y-oy*z+'px';
  };
  const stake = $('.stake',P.e);
  const minPan = () => S.campWest;
  let target = P.pan = 0, previousWest = S.campWest;
  const pan = (to, direct=false) => {
    target = clamp(to,minPan(),0);
    if (direct) P.pan = target;
    hov(null);
    if (drag && !direct) { drag.pointer=null; drag.note.hidden=drag.g.hidden=true; drag.p=null; }
  };
  P.wheel = d => {
    if (bdOn() || up || d > 0 && target === 0 && !drag) return false;
    pan(target + d*1.2/K);
    return true;
  };
  P.panBy = d => { if (!bdOn() && !up) pan(target+d); };
  stake.onclick = () => {
    const stage = S.landLevel, next = CLEAR[stage];
    if (drag || up || bdOn() || !next || S.upOf('land')) return;
    if (S.ups.length >= 3) return toast('最多同时建造 3 处');
    landBoard();
    crewBox(put, {title:'开拓空地',sub:'',co:next.c,lv:stage+1,sec:next.w,btn:'开始开拓',go:ids=>{
      if (!S.clearLand(stage,ids)) return toast('无法开拓');
      bdOff(); snd.build?.(); refresh(); G.save?.();
    }});
  };
  const noRoom = k => {
    if (S.clearingCost && Object.keys(S.at_).length < 19) {
      shelf(false);
      pan(minPan());
      if (S.upOf('land')) return toast('西侧正在开拓');
      G.yard.wink = G.yard.t + 1.3;
      return toast('西侧可开拓空地');
    }
    const hint = freeByMoving(S,k);
    toast(hint ? '挪开'+buildingName(hint.k)+'可放下'+BLD[k].n : '没有放得下的空地');
  };
  // 地块坐标以原营地左缘为零。宽屏往左多看的部分受镜头西界限制（main.view）。
  const westInset = () => Math.min((VW - 1600) / 2, (CAMV.left + 2246) * PXU);
  const screenX = p => p.x - target + westInset();
  const centerPan = p => p.x + westInset() - VW / 2;
  P.focus = k => {
    const p = k === 'land' ? S.clearingPoint : S.spotOf(k);
    const to = !p ? 0 : screenX(p) < 180 || screenX(p) > VW - 180 ? centerPan(p) : target;
    pan(to,true);
  };
  const ask = (d) => {
    const {k,p,g} = d, n = S.nextOf(k);
    pv = {k,p,g};
    g.className = 'gh pv';
    beside(() => previewAt(p), 440, 230);
    open_ = null;
    crewBox(put,{title:BLD[k].n,sub:'建造',co:n.c,sec:n.t,lv:1,go:L=>{
      if (pv?.g !== g) return;
      if (start(k,p,L)) { g.remove(); G.yard.dust(...G.yard.pos(k),12,60); }
    }});
  };
  const cancelLot = $('.cancelLot',P.e);
  cancelLot.onclick = () => drop(true);
  const drop = (quit = false) => {
    const d = drag;
    if (!d) return;
    drag = null;
    P.placing = false;
    cancelLot.hidden = true;
    P.dn = null;
    d.off();
    d.note.remove();
    document.body.classList.remove('dragging');
    skip = performance.now();
    if (quit || !d.p || d.mv) d.g.remove();
    if (quit || !d.p) {
      if (!d.mv && cur === 'camp') shelf(true);
    } else if (d.mv) {
      if (!S.move(d.k,d.p)) return toast('此处无法放置');
      snd.drop();
      G.yard.dust(...G.yard.pos(d.k),16,60);
      refresh();
      G.save?.();
    } else ask(d);
  };
  const point = d => {
    const e = d.pointer;
    if (!e) return;
    d.lastPan = P.pan;
    d.lastView = G.cam.u; d.lastBottom = G.cam.bottom; d.lastLeft = G.cam.left;
    d.lastPlan = S.lotPlan(d.k);
    const p = d.p = S.aimLot(d.k,...W(e));
    const [x,y] = p ? previewAt(p) : pt(e);
    d.g.hidden = false;
    const effects = p ? S.neighbors(d.k,p) : [];
    d.note.hidden = !effects.length;
    if (effects.length) {
      const text = effects.map(([others,fx]) => others.map(buildingName).join('、') + '　' + fx).join('\n');
      if (text !== d.note.textContent) d.note.textContent = text;
      d.note.style.left = clamp(x,188,VW-188)+'px';
      d.note.style.top = clamp(y + 58, 8, VH - 8 - d.note.offsetHeight)+'px';
    }
    d.g.classList.toggle('invalid',!p);
    setG(d.g,d.k,d.lv,x,y);
  };
  const place = (k,lv,mv,first) => {
    const {rings} = S.lotPlan(k);
    if (!rings.length) return noRoom(k);
    shelf(false);
    hintOff();
    const g = el('img','gh');
    g.src = im(imOf(k,lv)).match(/src="([^"]*)"/)[1];
    g.hidden = true;
    const note = el('div','lotNote');
    note.hidden = true;
    P.e.append(g,note);
    const d = drag = {k,lv,mv,g,note,p:null,pointer:null,pressed:null};
    P.placing = true;
    cancelLot.hidden = false;
    document.body.classList.add('dragging');
    const move = e => {
      if (!e.isPrimary || e.target.closest?.('.cancelLot')) return;
      d.pointer = e;
      point(d);
    };
    const down = e => {
      if (!e.isPrimary) return;
      if (e.button === 2) return drop(true);
      if (e.button || e.target !== G.canvas) return;
      d.pressed = e.pointerId;
      move(e);
    };
    const upAt = e => {
      if (e.pointerId !== d.pressed) return;
      d.pressed = null;
      if (e.target.closest?.('.cancelLot')) return;
      move(e);
      if (!d.p) return;
      target = P.pan;
      drop();
    };
    const cancel = e => { if (e.target === window || e.type === 'pointercancel') drop(true); };
    const handlers = { pointerdown:down, pointermove:move, pointerup:upAt, pointercancel:cancel, blur:cancel };
    for (const [event,fn] of Object.entries(handlers)) addEventListener(event,fn,true);
    d.off = () => { for (const [event,fn] of Object.entries(handlers)) removeEventListener(event,fn,true); };
    if (first?.type === 'pointermove') {
      d.pressed = first.pointerId;
      move(first);
    } else if (!rings.some(p => screenX(p) >= 110 && screenX(p) <= VW - 110)) {
      pan(centerPan(rings[0]));
    }
  };
  /* ---------- 鼠标 ---------- */
  const tapAt = q => { clearTimeout(ht); if (!q) return; hintOff(); if (q.t === 'guest') {
    const f = G.yard.life.L.find(f => f.id === q.i);
    if (!f || !S.visitor(q.i)) return;
    beside(() => scr(f.x, f.y), 300, 190);

    visitorCard(q.i, () => visit('fire'));
  } else if (q.t === 'b') { S.upOf(q.k) ? site(q.k) : info(q.k); } else if (q.t === 'p') crops(q.i); else if (q.t === 'k') kitchen(); };
  G.canvas.addEventListener('pointerdown', e => {
    if (cur !== 'camp' || drag || !e.isPrimary || bdOn() || menuOn() || performance.now()-skip<80) return;
    const q = hit(...W(e)), f = !e.button && !up && G.yard.life.ratAt(...W(e)), me = f && can1(R(f.id));
    if (up) shelf(false);
    P.dn = e.button ? null : q;
    // 按在鼠鼠身上：鼠标拖动、手指按住就拎起来；没动就松手，照旧算点后面的房子
    clearTimeout(P.ht);
    if (me && e.pointerType !== 'touch') { Road.moved = false; return holdRat(f.id, e, () => { P.dn = null; return [f.x, f.y]; }, () => {}); }
    if (me) P.ht = setTimeout(() => { if (!Road.still()) return; Road.drop(); P.dn = null; dragRat(f.id, e, () => {}, { from: [f.x, f.y] }); }, 280);
    Road.grab(e, {pan:P.pan, move:x=>pan(x,true)});
  });
  G.canvas.addEventListener('click', () => {
    const q=P.dn;
    P.dn=null;
    if (cur==='camp' && !drag && !Road.moved && performance.now()-skip>=80 && q) tapAt(q);
  });
  G.canvas.addEventListener('pointermove', e => { if (cur !== 'camp') return; hot = drag ? null : hit(...W(e)); G.canvas.style.cursor = hot ? 'pointer' : ''; hov(hot); }); G.canvas.addEventListener('pointerleave', () => { hot = null; hov(null); });
  const hov = q => { const k = q ? q.t + (q.k || '') + (q.i ?? '') : ''; if (k === hk) return; hk = k; clearTimeout(ht); hintOff(); if (!q || bdOn()) return; ht = setTimeout(() => hintAt(() => { if (cur !== 'camp' || drag || bdOn()) return; let r, h; if (q.t === 'guest') {
      const v = S.visitor(q.i), f = G.yard.life.L.find(f => f.id === q.i);
      if (!v || !f) return;
      const [x,y] = scr(f.x,f.y+f.up);
      r = { x:x-18, y:y-42, w:36, h:44 };
      h = `<h5>${v.n}<small>访客</small></h5>${v.job ? row(v.job,v.lv+' 级') : ''}`;
    } else if (q.t === 'b') { const b = BLD[q.k], u = S.upOf(q.k), lv = S.bLv(q.k); r = q.k === 'farm' ? (g => g ? box(g[0] - 30, g[1] - 10, g[0] + 30, g[1] + 50) : box(...at(...PLOTS[1]), ...at(...PLOTS[0])))(G.yard.sign()) : box(...rectOf(q.k)); h = `<h5>${b.n}<small>${b.L.length > 1 && lv ? lv + ' 级' : ''}</small></h5>${u ? row(u.mod ? S.modName(u.mod) : u.lv > 1 ? '升级中' : '建造中', tim(S.upT(u))) + '<p>点击更换工人</p>' : lv ? `<p>${b.d[lv - 1]}</p>` : row('地块', OPEN[1])}`; } else if (q.t === 'p') { const [u, v] = PLOTS[q.i], p = S.plots[q.i], a = scr(...at(u, v + 30)); r = { x: a[0] - 60, y: a[1], w: 120, h: 80 }; h = p.c ? `<h5>${CROP[p.c].n}</h5>${row('生长', Math.floor(p.g * 100) + '%')}` : '<h5>空地</h5><p>可种植</p>'; } else if (q.t === 'k') { r = box(...KIT); h = `<h5>伙房</h5>${S.seeds.length ? row(next(), cooked()) : ''}${S.seeds.length ? feed() : ''}${row('烹饪', S.seated('伙房').length + ' 只')}`; } else if (q.t === 'h') { r = box(...COOP); h = `<h5>鸡舍</h5>${row('母鸡', `${S.hens} / 12`)}${S.hens ? row('每日鸡蛋', '+' + S.eggN) + row('鸡蛋', `${Math.floor(S.larder.egg || 0)} / ${num(S.larCap)}`) : '<p>来源：探索橡树农场</p>'}`; } return {r,h}; }), q.t === 'p' ? 260 : 160); };
  /* ---------- 每帧：工地牌子、空地圈、格子亮边 ---------- */
  const poly = (i, c) => `<polygon class="${c}" points="${[[-48, -30], [48, -30], [48, 30], [-48, 30]].map(([a, b]) => scr(...at(PLOTS[i][0] + a, PLOTS[i][1] + b)).map(v => v.toFixed(1)).join()).join(' ')}"/>`; let osig = '', lots = false;
  const badge = $('.visitorPin', P.e);
  badge.onclick = () => visit('fire');
  let lastVisitors = '';
  P.sized = () => { arrows(); if (drag) drag.lastPan = null; };
  P.tick = dt => {
    if (S.campWest !== previousWest) {
      if (target <= previousWest + 145 && !drag && !up && !bdOn()) pan(S.campWest);
      previousWest = S.campWest;
    }
    if (drag?.pointer && drag.pressed != null) {
      const x = drag.pointer.clientX/innerWidth;
      if (x < .045 || x > .955) target = clamp(target + (x < .5 ? -1 : 1)*dt*680,minPan(),0);
    }
    P.pan += (target-P.pan)*Math.min(1,dt*12);
    if (Math.abs(target-P.pan)<.5) P.pan = target;
    stake.hidden = !S.clearingCost || !!S.upOf('land') || up || !!drag || !!pv;
    if (!stake.hidden) {
      const p=S.clearingPoint, [wx,wy]=toW(p.x,p.y), [x,y]=scr(wx,wy), [x1,y1]=scr(wx+STAKE[0],wy+STAKE[1]);
      stake.style.left=x+'px'; stake.style.top=y+'px'; stake.style.width=x1-x+'px'; stake.style.height=y-y1+'px';
    }
    if (drag?.pointer && (P.pan !== target || drag.lastPan !== P.pan || drag.lastView !== G.cam.u || drag.lastBottom !== G.cam.bottom || drag.lastLeft !== G.cam.left || drag.lastPlan !== S.lotPlan(drag.k))) point(drag);
    const keyGuests = JSON.stringify(S.spotOf('fire')) + ':' + visitorKey();
    if (keyGuests !== lastVisitors) {
      lastVisitors = keyGuests;
      if (G.paused) G.yard.life.step(0, true);
    }
    const showGuests = !drag && !up && !pv && S.bLv('fire') && S.guests.length;
    badge.hidden = !showGuests;
    if (showGuests) {
      const [x,y] = P.at('fire');
      badge.hidden = x < 0 || x > VW;

      badge.style.top = clamp(y, x < 410 ? LO ? 200 : 258 : LO ? 130 : 185, VH - 10) + 'px';
      if (badge.dataset.list !== visitorKey()) {
        badge.dataset.list = visitorKey();
        patch(badge, '<b>' + S.guests.length + ' 名访客</b>');
      }
      const inset = Math.max(65, badge.offsetWidth / 2 + 6);
      badge.style.left = clamp(x, inset, VW - inset) + 'px';
    }
    if (pv && !bdOn()) { const p = pv; pv = null; p.g.remove(); if (cur === 'camp') shelf(true); } G.yard.hot = hot && hot.t === 'b' && !drag ? hot.k : !stake.hidden && stake.matches(':hover,:focus-visible') ? 'land' : '';
    if ((slow -= dt) <= 0) {
      slow = .4;
      if (bdOn()) {
        const fire = $('.bd .callers')?.closest('.bd');
        if (fire && fire.dataset.story !== storyRow()) info('fire');
        const callers = $('.bd .guests');
        if (callers && callers.dataset.list !== visitorKey()) visit('fire');
        const profile=$('.bd .calling');
        if (profile && profile.dataset.list !== visitorKey()) visit('fire');
        if (callers) arrivals();
        const plot = $('.bd .plots-pick');
        if (plot) {
          const p = S.plots[+plot.dataset.plot];
          if (p.c !== plot.dataset.crop) open_();
          else if (p.c) {
            $('.bd .growth i').style.setProperty('--p', p.g * 100 + '%');
            $('.bd .growth b').textContent = Math.floor(p.g * 100) + '%';
          }
        } else if (open_ === kitchen && $('.bd .kitchen:not(:active, .touching)') && !$('#dry-target:focus') && kitchenKey() !== shownMeal) kitchen();
      }
      const s = ['wood', 'part', 'build', 'food'].map(have).join() + S.tripN + Object.keys(S.b).map(k => S.b[k]).join() + S.ups.map(u => u.k).join(); if (s !== sig) { sig = s; res(); if (up && !drag) items(); } }
    const A = S.ups, key = A.map(u => u.k + u.lv + ':' + (u.mod || '') + ':' + u.cr).join(); if (tms.dataset.k !== key) { tms.dataset.k = key; patch(tms, A.map(u => `<button class="tm" data-k="${u.k}"><span class="cr">${u.cr.length ? u.cr.map(i => face(i)).join('') : '<i class="e">+</i>'}</span><p><b>${u.mod ? S.modName(u.mod) : nmOf(u.k)}${!u.mod && u.k !== 'land' && u.lv > 1 ? ` ${u.lv} 级` : ''}</b><span class="n"></span></p><span class="tp">${im('c_tapec')}<i class="tape"></i></span></button>`).join('')); $$('.tm', tms).forEach(b => b.onclick = () => { hintOff(); site(b.dataset.k); }); }
    const labels = [];
    let wn = 0; A.forEach((u, i) => { const e = tms.children[i]; let x, y; if (u.k === 'land') { [x,y]=scr(...toW(u.pos.x,u.pos.y-65)); } else if (u.k === 'wall') { x = VW - 160; y = 196 + 96 * wn++; } else if (u.k === 'farm') { const N = G.yard.workPlots(); [x, y] = scr(...at(PLOTS[N[0]][0], PLOTS[N[0]][1] + 40)); } else { const p = workLabel(S, u.k, (BLD[u.k].S === 'L' ? u.lv > 1 ? 150 : 102 : 70) * PXU); [x, y] = scr(...toW(p.x, p.y)); } e.hidden = x < 0 || x > VW;
      if (e.hidden) return;
      x = clamp(x, 125, VW - 125); const minY = LO ? x < 360 ? 270 : x < VW - 330 ? 180 : 195 : x < 440 ? 325 : x < VW - 390 ? 261 : 202;
      y = Math.max(y, minY);
      for (const other of labels.slice().sort((a,b)=>a.y-b.y)) {
        if (Math.abs(x-other.x)<246 && Math.abs(y-other.y)<115) y = other.y+115;
      }
      if (y > VH-17) {
        y = VH-17;
        for (const other of labels.slice().sort((a,b)=>b.y-a.y))
          if (Math.abs(x-other.x)<246 && Math.abs(y-other.y)<115) y = other.y-115;
      }
      labels.push({x,y});        // 别压着上头的目标、天色条、材料
      const t = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; if (e.t_ !== t) e.style.transform = e.t_ = t; const p = ((1 - u.left / u.w) * 100).toFixed(3); if (e.p_ !== p) { e.p_ = p; $('.tape', e).style.setProperty('--p', p + '%'); } { const s = $('p span', e), t = u.cr.length ? tim(S.upT(u)) : '缺少鼠鼠'; if (s.textContent !== t) { s.textContent = t; e.classList.toggle('lk', !u.cr.length); } } });
    let o = '';
    if (drag) {
      const { rings,mask } = S.lotPlan(drag.k), wide = Math.max(80, SZ[imOf(drag.k,drag.lv)][0]*ZK(drag.k)*.47); Marks.clear(); lots = true;
      for (const p of rings) {
        const [x,y] = previewAt(p);
        if (x < 48 || x > VW-48 || drag.p && Math.hypot(p.x-drag.p.x,2*(p.y-drag.p.y)) < 60) continue;
        Marks.put('l'+p.x+','+p.y, drag.p && blocksAnother(mask,drag.p,p) ? 'lotNo' : 'lot', ...toW(p.x,p.y), Math.min(wide,spotRadius(rings,p,999)*.94)/PXU);
      }
      if (drag.p) Marks.put('on', 'lotOn', ...toW(drag.p.x,drag.p.y), wide/PXU);
    } else if (lots) { lots = false; Marks.off(); }
    if (drag) ; else if (hot && hot.t === 'p') o = poly(hot.i, ''); else if (hot && hot.k === 'farm' && !S.upOf('farm')) o = G.yard.nextP().map(i => poly(i, 'nx')).join(''); if (o !== osig) { osig = o; ovl.innerHTML = o; }
    if (pv) { const p = previewAt(pv.p); if (p) setG(pv.g, pv.k, 1, ...p); }
  };
  P.in = () => { previousWest=S.campWest; pan(P.pan,true); sig = ''; slow = 0; res(); items(); }; P.out = () => { clearTimeout(ht); if (drag) drop(true); Road.drop(); if (pv) { pv.g.remove(); pv = null; } bdOff(); shelf(false); if (lots) { lots = false; Marks.off(); } hot = null; hk = ''; G.canvas.style.cursor = ''; if (G.yard) G.yard.hot = ''; ovl.innerHTML = osig = ''; };
  P.key = () => { if (drag) { drop(true); return true; } if (bdOn()) { bdOff(); return true; } if (up) { shelf(false); return true; } }; hooks.push(() => { if (cur === 'camp') { sig = ''; slow = 0; staffRefresh?.(); } });
  Hud.camp(P);
};
