// 小队日志：把一趟的行动（journey.js 的 acts）写成一条条带钟点的话。句子在 fieldlines.js。
// 一趟的话按出发那刻定好种子，看几遍都一样；后头添了新的事，前头说过的不变
import { PLACE, bigN } from './scout.js'; import { nameOf, clsOf } from './goods.js'; import { MAPID } from './realm.js'; import { CN } from './uikit.js'; import { POSTS } from './outposts.js';
import { LINES as T, LOOT, HOARD, HV, BRK } from './fieldlines.js'; import { kindOf, outside, roadArt } from './fieldart.js';
import { tradeName } from './uitrade.js'; import { WHO } from './trade.js'; import { startClock } from './journey.js'; import { clamp } from './base.js'; import { aboard } from './industry.js';
export const SKN = { road: ['识途', 'i_comp'], guard: ['警戒圈', 'i_flare'], climb: ['攀绳', 'i_rope'], rear: ['断后', 'g_mp18'], cut: ['近道', 'c_swap'], scov: ['远程掩护', 'i_tags'], quiet: ['潜行', 'i_tentr'], nolost: ['全身而退', 'i_brick'] };
const pad = n => String(n).padStart(2, '0');
// 第几天、几点。十分钟一档
export const clockOf = (G, h) => { const c0 = startClock(G), m = Math.floor((c0 + h) * 6 + 1e-6) * 10, d = Math.floor(m / 1440) - Math.floor(c0 / 24) + 1; return { d: `第${d < 11 ? CN[d] : d < 20 ? '十' + CN[d - 10] : CN[Math.floor(d / 10)] + '十' + (d % 10 ? CN[d % 10] : '')}天`, c: `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}` }; };
export const hourAt = (G, h) => (startClock(G) + h) % 24;
/* ---- 贸易站：三家摊主说的话，交情到几级听得到几段 ---- */
const GOSSIP = {
  mill: [['钢厂来的几只耳朵都不太好，说话得用喊的。', '钢厂的摊主手上全是烫的疤，数零件倒是一个不差。', '钢厂的说他们那儿的地长不出东西，一年到头吃罐头。'],
    ['钢厂的说，高炉一停就再也点不着了，所以一夜也没停过。', '钢厂的说，夜里往沟里倒一包钢水，能亮到天明。'],
    ['钢厂的摊主给倒了杯热水，说他们墙上缺鼠，问有没有谁想去看看。', '钢厂的说，厂房里那些身上结了一层炉渣，子弹打上去直冒火星。'],
    ['钢厂的摊主把秤砣往回拨了拨，说老主顾不用算那么细。'], ['钢厂的摊主画了张从铁路走过去的图，说到了报他的名字。']],
  port: [['海港的摊子上一股鱼腥味，闻久了倒挺香。', '海港的摊主走路一摇一晃，说在船上待惯了，站平地反而晕。', '海港的问我们这边是不是真有整片的树。'],
    ['海港的说，涨潮的晚上最难熬，那些东西是从水里走上来的。', '海港的说，外海有条船漂了好几个月，夜里还亮着灯。'],
    ['海港的摊主非要让尝一口刚熏好的，烫得直吸气。', '海港的说，他们把军舰上的炮拆下来装在墙头，就是缺木头修码头。'],
    ['海港的摊主烤了几条鱼，叫上我们一块吃的晚饭。'], ['海港的摊主说，那边给我们留了几张吊床。']],
  dam: [['大坝来的裹得严严实实，说这边暖和得像夏天。', '大坝的摊主切了一小块奶酪，谁来都让闻一闻。', '大坝的说他们那儿不缺电，缺药。'],
    ['大坝的说，坝顶的雪一冬天没化过，半夜能听见底下的冰在响。', '大坝的说，有的丧尸冻在冰里，看着不动，天一暖就醒。'],
    ['大坝的摊主掏出一本笔记，问我们看不看得懂这张电路图。', '大坝的说，他们正试着用电做一样武器，还差几本书。'],
    ['大坝的摊主借了我们两条羊毛毯子，说夜里甲板上凉。'], ['大坝的摊主说，哪天过去，坝顶的灯会一直给我们开着。']],
};
const BOAT = ['夜里睡在甲板上，水声挺大，谁也没睡踏实。', '船底下有东西一直在蹭，摊主说是木头，让接着睡。', '几家的鼠凑在一块打牌，{A}输了两颗子弹。', '半夜桥上过去一节没亮灯的车，整条船跟着晃。', '守夜的是大坝那边的，让我们放心睡。', '{A}和海港的鼠聊到后半夜，听了一肚子船上的事。', '几家的锅并在一起煮，一家出一样，煮出来什么味都有。'];
const PIER = ['铁桥底下亮着一串灯，跳板已经放下来了。', '隔着河就看见驳船上的灯，船头有鼠喊话，问从哪儿来的。', '到了铁桥，在跳板边上排队，称完重才让上船。', '铁桥到了。{A}冲船上晃了三下手电，那边放下跳板。'], PIERR = ['机车停在桥头，把货一箱一箱吊下去，正好落在甲板上。', '火车在桥上熄了火，底下驳船上有鼠举着灯接。', '到了铁桥，{A}顺着桥墩的梯子先下去，招呼底下的来接货。'];
const LAB = ['在军械库下了车，剩下的路走过去。看见{P}了，{A}先摸过去绕了一圈。', '从军械库一路走过来。大家趴在沟里看了一刻钟才动。', '火车只通到军械库，下来又走了好一段。{P}外头停着几辆烧空的车。'], STATION = ['G|离{P}还有一段，机车就熄了火。{A}先摸过去绕了一圈，回来比了个手势。', '离{P}还有一段，机车就熄了火，剩下的路贴着路基走过去的。', '到了{P}，大家趴在路基底下看了一刻钟才动。', '{P}到了，岔线上停着几节烧空的车皮。'];
/* ---- 找走散的：先是留下的东西，再近些能听见动静，最后见着本人 ---- */
const STRAY = { near: ['隔壁有谁敲了两下水管，停一停，又敲两下。{A}也敲了两下回去。', '{A}喊了声{X}，远处有谁应，就是听不清在哪头。', '头顶有脚步声，很轻。追上去，窗户开着，窗台上留着半个爪印。', '火堆的灰还是温的，旁边的水壶上刻着{X}的名字。'], nearT: ['有鼠指了指货棚那头，说早上还看见{X}在那儿晾衣服。', '修鞋的收过{X}一颗弹壳当工钱，说还没走远。'],
  far: ['地上有张干粮的包装纸，折得四四方方。{B}说{X}吃完就爱这么折。', '门把手上系着一截绑腿，是{X}的，打的结朝着里屋。', '墙角一排空弹壳，跟{X}那把枪的口径对得上。', '门口的泥里有串脚印，左脚拖着走。{A}量了量，是{X}的个头。'], farT: ['{A}挨个摊子打听{X}，卖灯油的说前两天见过。', '{B}把{X}的样子比划了一遍，看门的点了点头，说往摊子后头找。'],
  wild: ['有间小屋收拾得干干净净，炉子上还坐着水。门后伸出一根枪管顶住{A}，看清了脸才放下。是{X}。', '一路上的丧尸都倒了，全是一枪。走到头，{X}坐在高处擦枪，说老远就听见咱们了，先清了条道。', '墙上有粉笔画的箭头，照着走，一只丧尸都没碰上。走到最后一个箭头，{X}在{V}煮罐头。', '{A}刚要推门，身后有谁说那扇别开，里头十几只。回头一看，是{X}。'], wildT: ['路口卖罐头的摊子后面坐着{X}，生意做得还挺大。看见{A}，把摊子托给隔壁，背上包就走。'],
  wild2: ['算算日子，走散有 {w} 夜了。{B}围着看了半天，说结实了不少。', '{X}说在这一带转了 {w} 夜，哪条路能走，哪儿不能去，全记着。', '{B}数了数，{w} 夜。{X}把攒的罐头分了一圈，才背上包。'],
  many: ['{X}一块儿挤在{V}，都瘦了一圈，见了{A}先问有没有吃的。'], found: ['{X}从{V}钻出来，一身灰，先问有没有吃的。', '{X}躲在高处不敢下来，腿瘸了，看见{A}才出声。', '顺着声音找过去，{X}让倒下来的架子卡住了。几只一起抬，把架子掀开了。', '有扇门从里头顶着。{A}报了名字，里面挪了半天桌子，{X}探出头来。'], foundT: ['{X}在{V}搭了个窝，帮着看货换吃的。看见{A}，扔下活就跑过来了。'] };
// 上面那几句各配哪张小画（tools/paint/fieldlost.py），次序对得上
const CLUE = { near: ['pipe', 'call', 'window', 'kettle'], nearT: ['line', 'shoe'], far: ['wrap', 'band', 'shells', 'prints'], farT: ['lamp', 'stall'], wild: ['', '', 'arrow', ''] };
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 2147483629; return h + 1; }, gen = n => () => { n = n * 16807 % 2147483647; return n / 2147483647; }, warm = r => { for (let i = 0; i < 4; i++) r(); return r; };        // 相邻的两趟种子挨得近，头几个数也挨得近，先空转几下
const GIANT = { in: ['里头有{n}巨汉，{K}端着{g}打倒的。', '巨汉撞塌了半堵墙，{K}的{g}没停，打到它不动为止。'], out: ['冲出来{n}巨汉，{K}端着{g}打倒的。', '巨汉撞翻了一辆车，{K}的{g}没停，打到它不动为止。'] };
// 这句眼下能不能说：竖线前面标的情形都得对得上，没标的句子里点了谁也得真有谁
// st：n 还剩几只，D 白天，h 几点，bag 背包几成，know 去过，tent 帐篷，hurt 有伤员，lame 全伤了，gone 走散过，food 还有口粮，fire 外头生着火，hall 分得出屋子和走廊，win 有窗户，spots 前头翻过几处，big 翻到的是大件，many 打倒一大片
export const PAIR = /\{B\}|大家|几只|挨个|挤|轮着|一只一只|谁也|谁都|换着|分成|一前一后|来回好几趟/;
export const fits = (x, st) => {
  const j = x.indexOf('|'), body = j < 0 ? x : x.slice(j + 1);
  if (st.n < 2 && (PAIR.test(body) || /\{H\}/.test(body) && /\{[AMSW]\}/.test(body)) || /\{H\}/.test(body) && !st.hurt) return false;
  const no = { G: st.n < 2, A: st.gone, D: !st.D, N: st.D, M: st.h < 5 || st.h > 10, L: st.h > 5.5 && st.h < 23, K: !st.know, H: !st.hurt, F: st.bag < .6, E: st.bag > .12, T: !st.tent, O: st.tent, R: !st.food, B: !st.fire, V: !st.hall, C: !st.win, P: !st.spots, S: st.big, X: !st.many, U: st.lame };
  return j < 0 || !x.slice(0, j).split(',').some(c => no[c]);
};
// 里头分得出屋子、走廊的地方
const HALL = new Set('room stair mill boiler fix gate ammo med ward cold cook file cellar oil elec tower ctrl hall till rack desk'.split(' ')), DARK = new Set(['cellar', 'cold', 'stair']), BULK = new Set(['wood', 'steel', 'build', 'fuel', 'shell']);
/* 一条：t 第几小时，x 话，c 颜色，p 在哪儿，art 那地方的小画，a 正在做什么，n 哪件事，
   o 底下那行：sk 起作用的技能、w 谁的，g 到手丢掉的 [[东西, 多少]]，kill，hurt，lost，gun [类别, 好坏]，it 具体哪样 */
export function tell(G, pl, key) {        // tell.slip：一句合适的都没有时报一声，检查用
  const L = PLACE[pl], team = G.team, said = {}, out = [], log = G.log, W = G.w || {}, kit = G.p?.kit || G.kit || {}, base = 1 + (key * 7919) % 2147483000, lost = new Set(), hurt = new Set(), big = [...(G.big || G.bn || [])], known = (G.p?.know ?? G.know ?? 0) > 0;
  // 这会儿在不在车上：按走到几成算，实验室那头最后一截靠走
  const railAt = t => { rail = !!G.rail && aboard(pl, q.u[0] + (q.u[1] - q.u[0]) * clamp((t - q.t) / (q.h || 1), 0, 1)); };
  let rail = !!G.rail, R, q, qi, nth = 0, last = '', cutSaid = !G.cut, food = true, fire = true, tented = false;
  const pick = L => L[(R() * L.length) | 0];
  // 话池：洗好的次序跟着这一趟走，说过的不再说，都说完了才从头来。同一个名字底下坐火车、步行用的是两份话，长短不一样，各洗各的
  const line = (k, L_, v = {}) => {
    const up = team.filter(m => !lost.has(m.n)), hr = up.filter(m => hurt.has(m.n)), h = hourAt(G, v.t ?? q.t);
    const s = said[k + L_.length] ||= { o: (r => L_.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]))(warm(gen(base % 1e6 + hash(k)))), u: new Set() };
    const st = { n: up.length, h, D: h >= 5.5 && h < 19.5, bag: G.sup?.findLast(s => s[0] <= q.t)?.[3] ?? 0, know: known, tent: kit.tent, hurt: v.H || hr.length, lame: hr.length === up.length, gone: lost.size, food, fire, hall: HALL.has(kindOf(q.p)), win: HALL.has(kindOf(q.p)) && !DARK.has(kindOf(q.p)) && !/地下/.test(q.p || ''), spots: G.acts.slice(0, qi).filter(a => a.a === 'find' || a.a === 'climb').length, big: v.big, many: v.many }; let who;
    const ok = x => { if (!fits(x, st) || x.includes('{W}') && (!v.W || lost.has(v.W))) return ''; const j = x.indexOf('|'), body = j < 0 ? x : x.slice(j + 1); who = null;
      if (j >= 0) for (const c of x.slice(0, j).split(',')) if (/^[a-z]/.test(c)) { const L = up.filter(m => (m.tr?.includes(c) || m.job === c) && !hurt.has(m.n)); if (!L.length) return ''; who = pick(L).n; } return body; };
    let x = ''; for (let turn = 0; !x && turn < 3; turn++) { for (const i of s.o) if (!s.u.has(i) && (x = ok(L_[i]))) { s.u.add(nth = i); break; } if (!x) { if (turn) { x = L_[nth = s.o[0]].replace(/^[^|]*\|/, ''); tell.slip?.(k, st); } else s.u.clear(); } }
    const H = v.H || (hr.length ? pick(hr).n : ''), spare = (...no) => { const L = up.map(m => m.n).filter(n => !no.includes(n)); const fit = L.filter(n => !hurt.has(n)); return L.length ? pick(fit.length ? fit : L) : ''; };
    const A = who || (v.A && !lost.has(v.A) ? v.A : spare(H, v.W, v.S, last) || spare(H, v.W) || up[0].n), B = spare(A, H, v.W) || spare(A) || A;
    last = A; const med = up.find(m => m.job === 'med' && m.n !== H)?.n || (A !== H ? A : B);
    return x.replace(/\{(\w+)\}/g, (_, c) => ({ A, B, H, M: med, P: L.n, ...v })[c] ?? '');
  };
  const place = () => L.trade && q.at === 'in' ? [L.n, outside(pl, L.gl)] : q.a === 'look' || q.at === 'in' && q.p !== '' && (q.a === 'camp' || q.camp) && !q.in ? [L.n + '外面', outside(pl, L.gl)] : q.at === 'in' ? q.p ? [q.p, kindOf(q.p) || outside(pl, L.gl)] : [L.n, outside(pl, L.gl)] : q.back ? ['回家路上', 'home'] : ['去的路上', roadArt(rail)];
  const say = (t, x, o, c) => { if (x) out.push({ t, x, o, c, p: place()[0], art: place()[1], a: q.a, n: qi, who: last, ...q.back && { back: 1 } }); };
  const sk = (k, e) => ({ sk: k, w: W[k] || e?.w }), gains = (e, med) => (e.g || []).filter(g => !!g[2] === !!med).map(g => [g[0], g[1]]);
  // 顺带的几条：援助、电台、发现了什么、口粮断了、养好了伤
  const extra = e => {
    if (e.dup) return;
    // 那儿的炮位：一句句说看见了什么，最后一句底下挂着是什么
    if (e.k === 'post') { const S_ = POSTS[e.post].story.split('\n'); S_.forEach((x, j) => say(e.t + j * .25, x, j === S_.length - 1 ? { post: e.post } : null, 'au')); return; }
    if (e.parts || e.text) (e.parts || [e.text]).forEach((x, j) => say(e.t + j * .12, x, e.sk && sk(e.sk), 'gd'));
    else if (e.k === 'rest') { hurt.delete(e.who); say(e.t, tented ? `${e.who}在帐篷里躺了一夜，能走了。` : `${e.who}睡了一夜，能走了。`, null, 'gd'); }
    else if (e.k === 'hungry') { food = false; say(e.t, e.h > 1 ? line('hu', ['又是空着肚子的一夜。', '挖了几把野菜煮汤。', '还是没吃的，走一会儿歇一会儿。', '{A}把水壶灌满了喝，喝饱了也算饱。']) : '口粮没了，勒紧裤带。', null, 'bad'); }
    else if (e.k === 'camp') say(e.t, line('boat', BOAT));
    else if (e.k === 'stray') { const k = (e.close ? 'near' : 'far') + (L.trade ? 'T' : ''), x = line('st' + e.close, STRAY[k], { X: e.n, t: e.t }); say(e.t, x, { clue: 'c_' + CLUE[k][nth], of: e.n }); }
    else if (e.k === 'reunion') { const X = e.L.join('、'), sp = q.p || L.n, V = L.trade ? '货棚底下' : /[上下里头层边]$/.test(sp) ? sp : sp + '里', k = e.w ? 'wild' : e.L.length > 1 ? 'many' : 'found'; const x = line('re' + k, STRAY[k + (L.trade && STRAY[k + 'T'] ? 'T' : '')], { X, V, t: e.t }), cl = !L.trade && CLUE[k]?.[nth]; say(e.t, x, { ...cl && { clue: 'c_' + cl }, back: e.L }, 'gd'); if (e.w) say(e.t + .15, line('re2', STRAY.wild2, { X, w: e.w }), null, 'gd'); }
    else if (e.k === 'dodge' && !on('road')) sneak(e);
    else if (e.k === 'dodge') say(e.t, line('dodge', T[rail ? 'dodgeRail' : 'dodge'], { W: W.road }), sk('road', e));
    else if (e.k === 'sneak') sneak(e);
  };
  const sneak = e => say(e.t, e.sk && on('quiet') ? line('sneakQ', T.sneakQ, { W: W.quiet }) : rail ? line('snt', ['铁轨边上有一群，{A}让机车熄了火，大家趴在车板上，等它们过去。', '前头铁轨上有一群，倒回去等了半个钟头，散了才走。', '听见前面有动静，熄了火滑过去的，没开枪。', '桥底下蹲着几只，从上头慢慢开过去的。', '{A}闻着味儿不对，喊停了车，先往前探了一段。']) : line('sn', ['路上有一群，{A}打手势让大家趴下，等它们过去。', '绕开了一群丧尸，多走了一公里。', '听见前面有动静，贴着树篱过去的，没开枪。', '桥底下蹲着几只，从上头轻轻走过去的。', '{A}闻着味儿不对，换了条路。', 'G|{A}忽然举起爪子，都趴进了沟里。']), e.sk && sk('quiet', e));
  const on = k => W[k] && !lost.has(W[k]);        // 会这手的还在队里
  const alone = () => team.length - lost.size < 2;
  const HOME = { leave: e => ({ hurt: alone() ? '伤得走不快，不搜了，往回走。' : '伤员走不快，不搜了，往回走。', ammo: '弹匣快空了，往回走。', food: '口粮只够回去的，走。', full: '背包都满了，回家。', hard: '里头太多，打不进去，往回走。' })[e.why] || line('lv' + e.why, e.why === 'rout' ? ['不敢再待，往回撤。', '数了数剩下的弹匣，不往前走了，回家。'] : e.why === 'deal' ? ['货都装好了，往回走。', '跟摊主们打过招呼，动身回家。'] : ['能搜的都搜过了，收拾东西往回走。', 'G|{A}把背包掂了掂，招呼回家。', '没什么可翻的了，趁外头安静，往回走。']), turn: e => e.why === 'food' ? '口粮见底，没到地方就掉头了。' : alone() ? '伤得不轻，没到地方就掉头了。' : '伤了好几只，没到地方就掉头了。', recall: () => '收到召回命令，带上东西往回走。' };
  const ACT = {
    walk() {
      const e = log[q.i], up = qi && G.acts[qi - 1].a === 'camp', end = q.t + q.h; let t = q.t;
      if (e) HOME[e.k] ? say(t, HOME[e.k](e), null, e.k === 'turn' ? 'bad' : 'gd') : extra(e);
      else if (!qi) say(t, rail ? line('sr', T.startRail) : line('start', T.start));
      else if (up) say(t, line(q.back ? 'bup' : rail ? 'upr' : 'up', q.back ? T.backUp : rail ? T.upRail : T.up));
      else t -= 2.4 + R();
      if (!cutSaid && on('cut') && !q.back && (q.s ?? q.h) > .5) { cutSaid = 1; t = q.t + Math.min(1.6, (q.s ?? q.h) * .4); say(t, line('cut', T.cut, { W: W.cut }), W.cut && sk('cut')); }
      // 走着走着说一句：两句之间隔几小时
      const own = MAPID === 'bay' ? [] : T['road' + MAPID[0].toUpperCase() + MAPID.slice(1)], pool = () => q.back ? rail ? T.backRail : [...T.back, ...own.slice(3)] : rail ? T.roadRail : [...own.slice(0, 3), ...T.road], fin = q.u[1] < 1e-6 && q.back;
      for (let n = 0; n < 6; n++) { t += 3 + 3.4 * R(); if (t > end - (fin ? 1.6 : .7)) break; railAt(t); say(t, line(q.back ? 'back' : 'road', pool(), { t })); }
      (q.x || []).forEach(i => extra(log[i]));
      if (fin && q.h > 1) { const h = hourAt(G, end), D = h >= 5.5 && h < 19; say(end - .4, [...hurt].some(n => !lost.has(n)) && R() < .6 ? line('hh', T.homeH) : line(D ? 'hd' : 'hn', D ? T.homeD : T.homeN)); }
    },
    camp() {
      const X = (q.x || []).map(i => log[i]), bell = log[q.i];
      if (L.trade && q.at === 'in') { X.forEach(extra); return; }
      if (q.open) { fire = !q.in; tented = false; say(q.t, line('open', T.open)); }
      else { const k = q.at === 'in' ? q.in ? 'inn' : kit.tent ? 'yardT' : 'yardO' : rail && R() < .7 ? 'campRail' : kit.tent ? 'campT' : 'campO'; const x = line(k, rail ? T[k].filter(x => !/卡车|公交|路边|路口|公路/.test(x)) : T[k]); fire = !q.in && (k !== 'campRail' || /堆火/.test(x)); tented = /T$/.test(k); say(q.t, x + (q.ring && on('guard') && R() < .8 ? line('bells', T.bells, { W: W.guard }) : '')); if (q.h > 2.6) { const t = q.t + 1.4 + R() * Math.min(4, q.h - 2.4); say(t, line('sleep', T.sleep, { t })); } }
      X.forEach(extra); if (bell) say(bell.t, line('bell', T.bell, { W: W.guard }), sk('guard', bell));
    },
    hide() { const e = log[q.i]; if (e.k === 'dodge' || e.k === 'sneak') extra(e); else extra(e); (q.x || []).forEach(i => extra(log[i])); if (q.h > .8) say(q.t + q.h * .62, line('hide2', T.hide2)); },
    look() { if (L.trade) return say(q.t, line('pier', rail ? PIERR : PIER)); say(q.t, G.rail ? pl === 'lab' ? line('lab', LAB) : line('sta', STATION) : line('look', T.look)); },
    find() {
      const e = log[q.i]; if (q.trace) { extra(e); return; } if (!e) return;
      if (e.k !== 'search') { const [, ...x] = [0, ...log[q.i].parts || []]; if (x.length) extra(e); return; }
      const climb = q.a === 'climb', kd = kindOf(q.p), own = T[kd] || [], Wc = climb ? W.climb : undefined;
      if (climb && on('climb')) say(q.t, line('climb', T.climb, { W: Wc }), sk('climb', e)); else if (e.sk === 'quiet' && on('quiet')) say(q.t, line('quietQ', T.quietQ, { W: W.quiet }), sk('quiet', e)); else if (own.length && R() < .72) say(q.t, line('k' + kd, own)); else say(q.t, line('any', T.any));
      if (e.cut) return;
      const L_ = [...new Set([...(e.loot || []), ...e.pick ? [e.pick] : []])].slice(0, 3).map(k => line('l' + k, LOOT[k])), bulk = [...(e.loot || []), e.pick].some(k => BULK.has(k)), g = gains(e).filter(g => g[1] > 0), rare = e.hv || e.miss, gun = e.hv || e.miss;
      if (L_.length) say(e.t, climb && !alone() && on('climb') && R() < .6 ? line('lootW', T.lootW, { W: Wc, L: L_.join('、') }) : line('loot', T.loot, { L: L_.join('、'), big: bulk }), { g }); else if (!e.hoard && !rare && !e.who) say(e.t, line('none', T.none));
      let t = e.t; if (e.hoard) { const b = big.shift(), n = b ? bigN(b[0], b[1], L, G.bk?.[0] || 0, G.bk?.[1] || 0) : 0; t += .3; say(t, line('h' + e.hoard, HOARD[e.hoard] || ['找到一大批物资']) + '，' + line('carry', T.carry, { big: BULK.has(e.hoard) }), { g: [...n ? [[e.hoard, n]] : [], ...gains(e).filter(g => g[1] < 0)], rare: 1 }, 'au'); }
      if (gun) { const H = HV[gun.of] || HV.light, bp = gun.t === 'bp', brk = pick(BRK).replace('枪管', H[2] === '门' ? '炮管' : '枪管'); t += .35; say(t, bp ? line('gbp', ['柜子里压着一卷图纸，{A}展开看，是{X}的。', '墙上钉着一张图，{A}揭下来卷好，是{X}的。'], { X: H[0] }) : gun.t === 'whole' ? line('gw', [`最里头盖着一块油布，底下是一${H[2]}{X}，好的。`, `箱子里垫着干草，躺着一${H[2]}{X}，油还没干。`], { X: H[0] }) : line('gb', [`角落里躺着一${H[2]}{X}，${brk}。`, `{A}踢着个硬东西，扒开一看，是一${H[2]}{X}，${brk}。`], { X: H[0] }), e.miss ? null : { gun: [gun.of, gun.t] }, 'au'); t += .2; if (e.miss) say(t, '太沉，装不下，做了个记号。', null, 'bad'); else if (!bp) say(t, line(gun.of === 'light' ? 'gc1' : 'gc2', gun.of === 'light' ? ['{A}背上了。', '{A}说归自己了，谁也没争。'] : !alone() ? ['{A}和{B}一前一后抬了出来。', '拿绳子拖出来的，拖了一地的印。'] : ['拿绳子拖出来的，拖了一地的印。'])); }
      if (e.who === 1) say(Math.max(t + .3, e.t + .2), line('who', ['最里头躲着一只鼠，饿得站不稳，跟着一起走了。', '角落里缩着一只鼠，听见说话声才敢出来，跟着一起走了。', '有扇门从里头插着，{A}说了半天好话才开，是只鼠，跟着一起走了。']), null, 'gd');
      const X = (q.x || []).map(i => log[i]); X.forEach(extra); if (!X.length && !rare && !e.hoard && q.h > 2.8) { const t2 = q.t + q.h * (.74 + .12 * R()); if (t2 > e.t + .6) say(t2, line('after', T.after, { t: t2 })); }
    },
    climb() { ACT.find(); },
    fight() {
      const e = log[q.i], at = q.camp ? q.in ? 'Nest' : 'Camp' : q.at === 'in' ? 'In' : rail ? 'Rail' : 'Road', end = q.t + q.h * .8, k = e.kill || 0, lead = (q.lead || []).map(i => log[i]), inn = at === 'In' || at === 'Nest', H = e.hurt;
      if (!lead.some(e => e.k === 'contact')) say(q.t, line((e.amb && !q.in ? 'amb' : 'met') + at, T[(e.amb && !q.in ? 'amb' : 'met') + at])); lead.forEach(extra);
      if (e.flare && !e.gunship) say(q.t + q.h * .16, line('fl', [`{A}打了一发照明弹，照得${rail ? '铁轨上' : '路上'}一片白。`, 'G|照明弹升起来，影子拖得老长。{A}说这下看清了。'])); if (e.boom) say(q.t + q.h * .16, line('bo', ['{A}往门里塞了一包炸药，等烟散了才进去。', 'G|{A}喊了声捂耳朵，半面墙没了。'])); if (e.gunship) { say(end, k ? '{A}带头冲过缺口。'.replace('{A}', e.by || team[0].n) : '趁尸群散开，冲出了包围。', { kill: k, hurt: H, g: gains(e) }); (q.x || []).forEach(i => extra(log[i])); if (H) hurt.add(H); return; }
      const big_ = typeof e.big === 'number' ? e.big : 0; if (big_) say(q.t + q.h * .5, line('gi' + inn, GIANT[inn ? 'in' : 'out'], { n: big_ > 1 ? (CN[Math.min(10, big_)] || '').replace('二', '两') + '只' : '一只', K: e.hb || team[0].n, g: nameOf(e.hg) })); else if (k > 2) say(q.t + q.h * .42, line(inn ? 'midIn' : 'mid', inn ? T.midIn : T.mid));
      if (e.sk === 'scov' && on('scov')) say(q.t + q.h * .6, line('scov', T.scov, { W: W.scov, S: e.safe }), sk('scov', e));
      if (e.dry) say(q.t + q.h * .68, line('dry', ['弹打光了，掏出了手枪。', '最后一箱弹也空了，靠手枪顶着。']), null, 'bad');
      const o = { kill: k, hurt: H, lost: e.lost || '', g: gains(e).filter(g => !(q.pre && g[1] > 0)) }; if (H) hurt.add(H);
      if (e.k === 'rout') { const D = e.drop > .45 ? '一半东西' : '一些东西'; say(end, line(k ? 'rout' : 'rout0', T[(k ? 'rout' : 'rout0') + (rail && !inn ? 'Rail' : '')], { D }), { ...o, lost: '' }, 'bad'); if (on(e.sk) && e.sk !== 'scov') say(end + .08, line(e.sk, T[e.sk], { W: W[e.sk] }), sk(e.sk, e)); if (e.lost) { lost.add(e.lost); say(end + .14, line('lost', T.lost, { X: e.lost }), { lost: e.lost }, 'bad'); } }
      else if (e.k === 'screen') say(end, rail ? '眼看退路就要被堵死了，炮班在道口放了烟。机车慢慢倒出来，东西也都带出来了。' : '眼看退路就要被堵死了，炮班在路口放了烟。' + (alone() ? '' : '大家') + '摸着路边的护栏撤出来，东西也都带出来了。', o, 'gd');
      else if (e.k === 'push') say(end, line('push', T.push), o, 'bad');
      else if (!k) say(end, line('slip' + at, T['slip' + (at === 'Road' ? '' : at)]), o); else say(end, H && R() < .7 ? line('wonHurt', T.wonHurt, { H }) : q.camp ? line('wonCamp', T.wonCamp) : line('won', T.won, { many: k > 7 }), o);
      (q.x || []).forEach(i => extra(log[i]));
    },
    heal() { const e = log[q.of], H = e.hurt || e.band, up = team.filter(m => !lost.has(m.n)); say(q.t, up.length < 2 ? line('heal1', T.heal1) : e.hurt ? line('healH', T.healH, { H }) : line('healB', T.healB, { H }), { g: gains(e, 1) }); if (up.length > 1 && e.hurt && e.band && e.band !== e.hurt) say(q.t + q.h * .5, line('healB', T.healB, { H: e.band })); },
    deal() {
      const e = log[q.i], list = L => L.map(([k, n]) => tradeName(k) + (k === 'core' ? ' ' + n / 3 + ' 箱' : ' ' + n)).join('、'); say(q.t, line('pier', rail ? PIERR : PIER)); let t = e.t; if (e.cut) return;
      if (e.s?.length) { say(t, line('ds', ['卖了', '过了秤，卖了', '一样样过了秤：']) + list(e.s) + '。', { g: [['part', e.g]] }, 'gd'); t += .5; }
      if (e.b?.length) { say(t, line('db', ['买了', '换回', '挑了半天，买了']) + list(e.b) + '。', { g: [['part', -(e.p - (e.it ? e.ip || 0 : 0))]] }, 'gd'); t += .5; }
      if (e.it) { say(t, e.it[0] === 'bp' ? line('dbp', ['油布底下压着一卷{X}的图纸，{A}磨了半天价，拿下了。'], { X: nameOf(e.it[1]) }) : `甲板角上停着一${['hmg', 'lmg'].includes(clsOf(e.it[1])) ? '挺' : '门'}${nameOf(e.it[1])}，绕着看了三圈，买了。`, { it: e.it, g: e.ip ? [['part', -e.ip]] : [] }, 'au'); t += .4; }
      const w = pick(Object.keys(GOSSIP)), r = (e.r || [])[Object.keys(WHO).indexOf(w)] || 0, X = (q.x || []).map(i => log[i]); say(Math.min(t + .3, q.t + q.h * .95), pick(GOSSIP[w].slice(0, r + 1).flat())); X.forEach(extra);
    },
  };
  const ate = A => [A.i, ...(A.x || [])].some(i => [log[i]?.g || []].flat().some(g => (g[0] === 'food' || g[0] === 'meat') && g[1] > 0));
  for (qi = 0; qi < G.acts.length; qi++) { const A = G.acts[qi], end = A.t + A.h; q = A.s && A.a !== 'walk' ? { ...A, h: A.s } : A; railAt(A.t); R = gen(base % 1e7 + qi * 104729 + 11); for (let i = 0; i < 4; i++) R(); const n = out.length; ACT[q.a](); if (ate(A)) food = true;
    // 半路叫回来的，手上这件到那一刻为止：已经见了分晓的提到那一刻，闲话不说了
    const L_ = out.splice(n).filter(m => m.t <= end || m.o || m.c).sort((a, b) => a.t - b.t); for (const m of L_) { m.t = Math.max(A.t, Math.min(m.t, end)); out.push(m); } }
  return out;
}
