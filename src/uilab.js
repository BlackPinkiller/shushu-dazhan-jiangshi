import { INDUSTRY, BRANCHES, LOCALS } from './industry.js';
import { SUP } from './support.js'; import { open } from './realm.js';
import { POSTS } from './outposts.js';
import { engineIcon } from './uirelays.js';
import { DEVICES, PLANS } from './defense.js';
// 研究页：绘图桌上一张张蓝图，一条线一张长卷，八件一页，左右滑着看；枪画完了才研究它自己的特殊弹药。图纸要去哪儿找，也画在蓝图上
import { bindWorker } from './uistaff.js';
import { patch, VW, VH, LO, K, $, $$, el, S, SZ, im, warm, face, page, PG, go, cur, pop, toast, hintOff, badge, hid, hidPic, rareWhere, rc, clamp, tim, pmTx, num, row, tipOf, lvOf, hooks, fly, shakeE, bgx } from './uikit.js';
import { GUN } from './arms.js'; import { nameOf, atOf, clsOf, RL, RARE, lineOf, CL, lockTx } from './goods.js'; import { LAB, HIGH } from './lab.js'; import { PLACE, rareSpot } from './scout.js'; import { here } from './places.js'; import { amSvg, amShort } from './uiam.js'; import { snd } from './audio.js';
const PER = 8;
export const initLab = () => {
  // 稀有的不在线上，单开一栏：没到手的只有问号和获取地点，到手了露出样子，能研究它自己的特殊弹药
  const rare = RL.length, defense = rare+1, support=defense+1, LN = [...RL, { n:'稀有', rare:1, out:[], G:RARE }, { n:'城防', G:Object.keys(PLANS) },{ n:"支援",G:[] }], P = page('lab', `${bgx('draftb')}<div class="bpws"></div><div class="shade t" style="height:96px"></div><h1 class="ttl">研究</h1><div class="sci"></div><nav class="lines${LN.length>13?' many':''}"></nav><div class="pgd"></div><div class="ncard"></div>`), W = $('.bpws', P.e), card = $('.ncard', P.e); pop(card, () => card.classList.remove('on'), t => t.closest('.nd,.ab,.device-plan'));
  // 一页一页：line 哪条线，G 这一页的八件，off 从第几件起
  const PAGES = LN.flatMap((l, q) => Array.from({ length: Math.ceil(l.G.length / PER) }, (_, i) => ({ q, i, off: i * PER, G: l.G.slice(i * PER, i * PER + PER) }))), first = q => PAGES.findIndex(p => p.q === q), atL = q => { const i = LN[q].G.findIndex(g => !S.know(g)); return i < 0 ? LN[q].G.length : i; }, pageAt = q => { if (q >= defense) return first(q); const a = Math.min(atL(q), LN[q].G.length - 1); return first(q) + (a / PER | 0); }, knock = q => { let m = -1; LN[q].G.forEach((g, i) => { if (S.know(g)) m = i; }); return m; };
  const pct = k => Math.min(100, Math.floor(S.labPoints(k) / LAB[k] * 100)), keyL = k => INDUSTRY[k]||SUP[k] ? support : PLANS[k] ? defense : k ? GUN[S.labOf(k)[0]].bp ? rare : lineOf(S.labOf(k)[0]) : -1, akn = k => { const [g, i] = S.labOf(k); return i ? `${nameOf(g)} ${amShort(GUN[g].ammo[i].name)}` : nameOf(g); };
  // 一张蓝图画完两种器械。改型从第二项分出，末级投放架与改型互不影响。
  PAGES.splice(first(defense), Infinity, {q:defense, i:0, off:0, G:Object.keys(PLANS)});
  let now = 0, box = null, sig = '', tm;
  // 首次进入可能直接跳到正在研究的那页，翻页只需提前解码目标页。
  const prepare = w => PAGES[w]?.G.forEach(g => warm('b_' + g));
  P.prepare = () => {
    const q = keyL(S.cur);
    prepare(!P.seen && q >= 0 ? PAGES.findIndex(p => p.q === q && p.G.includes(q >= defense ? S.cur : S.labOf(S.cur)[0])) : now);
  };
  const anticipate = e => {
    const b = e.target.closest('button');
    if (b?.matches('.lines [data-i]')) prepare(pageAt(+b.dataset.i));
    if (b?.matches('.pgd [data-d]')) prepare(now + +b.dataset.d);
  };
  P.e.addEventListener('pointerover', anticipate);
  P.e.addEventListener('pointerdown', anticipate);
  // 每只鼠各自的加成：研究专精打底，别的专精对上了再加
  const DESK = () => S.seated('研究所'), plus = v => (v < 0 ? '−' : '+') + Math.abs(Math.round(v)) + '%', sci = () => { const D = S.staff('研究所'), n = D.filter(r => !r.sci), sc = D.filter(r => r.sci), cap = S.seatCap('研究所'), free = S.rats.filter(r => r.sci && r.at !== '研究所' && S.busyAt(r) !== '研究所' && !r.out && !r.hurt), one = r => `<button class="rc ${r.sci ? 'big' : ''}" data-i="${r.id}" data-t="rat:${r.id}" data-s="l">${im('c_pin', 'pn')}${face(r.id)}<div class="hd3"><b>${r.n}</b><small>${r.sci ? '科学家' : '研究员'}</small></div><strong class="n">${plus((S.labOne(r) - 1) * 100)}</strong><ul>${S.labParts(r).filter(a => a[1]).map(([n, v]) => `<li>${n}<span class="n">${plus(v)}</span></li>`).join('')}</ul></button>`;
    patch($('.sci', P.e), `<h4 data-t="txt:研究速度|每名研究员：100% + 加成${sc.some(r=>r.at==='研究所') ? '|科学家在场：+30%' : ''}${S.phase === 'night' && S.topFx('研究所', 'night') ? '|夜读：+15%' : ''}${S.cur && S.matchOn(S.labOf(S.cur)[0]) ? '|对口：+25%' : ''}${S.mealK > 1 ? `|${S.phase === 'night' ? '夜宵' : '庆功宴'}：+${Math.round(S.mealK * 100 - 100)}%` : ''}" data-s="l">研究速度<b class="n">${Math.round(S.labSpd * 100)}%</b></h4>${sc.map(one).join('')}${n.map(one).join('')}${D.length < cap ? `<button class="rc emp" data-t="txt:研究员空位|适合：研究、工匠专精" data-s="l"><i>+</i><b>研究员</b></button>` : ''}${!sc.length ? `<button class="rc big ${free.length ? 'emp2' : ''}" data-sc="1" data-t="txt:科学家|探索时有概率救回|研究速度：+150%|可研究高级项目" data-s="l">${im('c_pin', 'pn')}<span class="fc lk">${im('c_lock')}</span><div class="hd3"><b>科学家</b><small>${free.length ? '可安排' : '暂无'}</small></div><strong class="n">+150%</strong></button>` : ''}`);
    for (const b of $$('button.rc', P.e)) {
      if (b.dataset.sc && !free.length) b.onclick = () => toast('探索时有概率救回科学家');
      else if (!cap) b.onclick = () => toast('需要先建造研究所');
      else if (b.dataset.sc && D.length >= cap) b.onclick = () => toast('研究所已满');
      else bindWorker(b, '研究所', () => draw(box, now), b.dataset.sc ? '科学家' : '研究员');
    }
  };
  /* 蓝图上的白线画：线是手画的，有点抖；鼠鼠是火柴棍小人 */
  const J = k => Math.sin(k * 127.1 + 311.7) * 43758.5453 % 1, wob = (P_, s = 1, j = 1.5) => { const o = []; for (let i = 1; i < P_.length; i++) { const [a, b] = [P_[i - 1], P_[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 34)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const e = k && k < n ? j : 0; o.push([a[0] + (b[0] - a[0]) * k / n + J(s + o.length) * e, a[1] + (b[1] - a[1]) * k / n + J(s * 3 + o.length + 9) * e]); } } let d = `M${o[0][0].toFixed(1)} ${o[0][1].toFixed(1)}`; for (let i = 1; i < o.length - 1; i++) d += `Q${o[i].map(v => v.toFixed(1))} ${((o[i][0] + o[i + 1][0]) / 2).toFixed(1)} ${((o[i][1] + o[i + 1][1]) / 2).toFixed(1)}`; return d + `L${o[o.length - 1].map(v => v.toFixed(1))}`; };
  const ln = (p, s, a = '') => `<path d="${wob(p, s)}" ${a}/>`, dash = 'stroke-dasharray="11 9"', arrow = (x, y, a, r = 13) => `<path d="M${x - r * Math.cos(a - .5)} ${y - r * Math.sin(a - .5)}L${x} ${y}L${x - r * Math.cos(a + .5)} ${y - r * Math.sin(a + .5)}"/>`, txt = (x, y, t, s = 21, a = 'start', c = '') => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" class="${c}">${t}</text>`;
  const rat_ = (x, y, s, o = '', f = 1, leg = 0) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><path d="M-3 -58q-13 -2 -14 -13q0 -11 9 -11q8 0 9 9M4 -74q2 -13 12 -12q9 2 6 13q-2 6 -7 8"/><path d="M-3 -58q-3 -15 11 -17q17 -1 27 13q3 5 -3 7q-17 5 -29 3q-5 -1 -6 -6z"/><circle cx="16" cy="-64" r="1.9" fill="#eef6fa"/><circle cx="35" cy="-58" r="2.6" fill="#eef6fa"/><path d="M24 -56l13 5M25 -54l9 8" stroke-width="1.1"/><path d="M2 -52q-15 14 -11 33q8 8 20 1q4 -20 -1 -33"/><path d="M-9 -24q-17 9 -28 -1q-9 -11 1 -17q8 -4 10 4"/>${leg ? '<path d="M-4 -17q-6 9 -12 14l-5 -3M7 -17q4 9 12 15l7 -3"/>' : '<path d="M-3 -16v14h8M8 -17v15h8"/>'}${o}</g>`;
  const HOLD = { gun: '<path d="M8 -42q8 8 17 7M2 -38q8 11 14 8"/><path d="M-4 -27L40 -44M8 -32l-3 9M-4 -27l-7 8 4 4 9 -9" stroke-width="3"/>', pack: '<path d="M8 -42q8 8 15 12"/><path d="M-10 -48q-17 -2 -17 13q0 14 15 12M-24 -46h12"/>', map: '<path d="M8 -42l14 9M4 -36l16 9"/><path d="M20 -44l22 4 -3 22 -22 -4z"/><path d="M24 -36l12 2M23 -30l8 1" stroke-width="1.2"/>', pen: '<path d="M7 -43q14 2 24 -10M4 -36q12 6 26 -6"/><path d="M24 -36L50 -72l7 5L31 -31l-9 4z"/><path d="M46 -66l7 5"/>', zz: '<path d="M8 -42q9 7 6 16"/>' };
  // 图纸在哪儿：每个地方画一个小图
  const DR = {
    // 后三张图上出图纸的地方
    armor: '<path d="M-52 -8q-6 -12 6 -14h86q12 2 6 14q-5 7 -12 7h-74q-8 0 -12 -7z"/><path d="M-38 -22l6 -12h62l8 12M-18 -34l5 -14h30l7 14M22 -43h44"/><path d="M-34 -8h.1M-14 -8h.1M6 -8h.1M26 -8h.1" stroke-width="9"/>',
    tunnel: '<path d="M-60 0q6 -54 34 -62q30 -14 56 0q26 12 30 62"/><path d="M-26 0v-22q0 -24 26 -24t26 24v22M-34 0v-23q0 -32 34 -32t34 32v23"/><path d="M-8 -14L-16 0M8 -14L16 0M-12 -6h24M-9 -12h18" stroke-width="1.6"/>',
    pass: '<path d="M-62 0L-34 -50l16 -10l14 -18l20 16l14 6L62 0"/><path d="M-28 0v-18q0 -24 28 -24t28 24v18M-10 0l6 -30M10 0l-6 -30"/><path d="M0 -4v-5M0 -14v-4M0 -22v-3" stroke-width="2"/>',
    power: '<path d="M-52 0q12 -36 4 -60h36q-8 24 4 60zM-48 -60q18 7 36 0"/><path d="M6 0v-28h46V0M14 -28v-46h10v46M34 -28v-40h10v40"/><path d="M19 -80q8 -6 2 -12M39 -74q8 -6 2 -12M-34 -68q-8 -8 4 -12q10 -6 2 -12" stroke-width="1.8"/>',
    mine: '<path d="M-62 0l22 -44l20 -8l20 -18l22 14l16 20L62 0"/><path d="M-22 0v-32h40V0M-28 -32h52M-22 -24l8 -8M18 -24l-8 -8"/><path d="M-12 -16h20l-4 11h-12z"/><path d="M-8 -2h.1M4 -2h.1" stroke-width="5"/>',
    yard: '<path d="M-60 0L20 -40M-46 0L30 -38M10 0L-6 -24M24 0L6 -30"/><path d="M-46 -7l10 7M-32 -14l10 7M-18 -21l10 7M-4 -28l10 7" stroke-width="1.5"/><path d="M44 0v-62M36 0h16M44 -62l-24 -9M44 -56a5 5 0 1 0 .1 0M44 -42a5 5 0 1 0 .1 0"/>',
    rolling: '<path d="M-44 0v-74h88V0M-34 -74v-8h68v8"/><circle cx="0" cy="-54" r="13"/><circle cx="0" cy="-22" r="13"/><path d="M-66 -38h132M-66 -34h60M10 -40h56"/><path d="M0 -54h.1M0 -22h.1" stroke-width="5"/><path d="M52 -48q6 -6 0 -12M62 -48q6 -6 0 -12" stroke-width="1.6"/>',
    navy: '<path d="M0 -66V-4M-20 -52h40M-40 -28q4 26 40 26t40 -26"/><path d="M-47 -20l6 -14l12 9M47 -20l-6 -14l-12 9"/><circle cx="0" cy="-74" r="8"/>',
    boxes: '<path d="M-58 0v-24h56V0zM2 0v-24h56V0zM-30 -24v-24h56v24z"/><path d="M-48 -19v14M-38 -19v14M-28 -19v14M-18 -19v14M12 -19v14M22 -19v14M32 -19v14M42 -19v14M-20 -43v14M-10 -43v14M0 -43v14M10 -43v14" stroke-width="1.5"/><path d="M-2 -48v-22M-22 -48L-2 -70L18 -48"/>',
    breakers: '<path d="M-62 -34h54l-6 10l8 8l-7 8l5 8h-36q-14 -8 -18 -34zM-48 -34v-14h20v14"/><path d="M34 0v-72L-10 -58M34 -72l20 22M26 0h16M-2 -61v16"/><path d="M-6 -45h8q2 9 -4 9"/><path d="M6 -8l8 -4M8 0l12 -3" stroke-width="1.6"/>',
    coast: '<path d="M-46 0v-24q4 -22 34 -24h16q28 4 32 24V0z"/><path d="M-30 -20h46v-10h-46zM8 -25L62 -44M10 -20L64 -38"/><path d="M-62 0h124M-40 -34l-10 -10M-6 -48v-12" stroke-width="2"/>',
    frigate: '<path d="M-56 -30L40 -6M-56 -30q0 18 14 28M-34 -25l6 -20l26 7l-4 20M-16 -42l5 -20l8 2l-5 20M-9 -61l4 -17"/><path d="M8 -15l4 -11l14 4l-3 11M26 -18l20 2"/><path d="M-64 0q9 -8 18 0t18 0t18 0t18 0t18 0t18 0t18 0" stroke-width="2.4"/>',
    customs: '<path d="M-52 0v-36h104V0zM-58 -36h116M-16 -36v-30h32v30M-20 -66L0 -84L20 -66z"/><circle cx="0" cy="-51" r="9"/><path d="M0 -51v-5M0 -51h4M-40 0v-28M-26 0v-28M26 0v-28M40 0v-28M-8 0v-20h16V0" stroke-width="2"/>',
    silo: '<path d="M-12 -4v-50q2 -18 12 -28q10 10 12 28v50M-12 -18l-9 12v6M12 -18l9 12v6M-12 -46h24"/><path d="M-62 0h124M-34 0l-22 -18h-6M34 0l22 -18h6"/><path d="M0 -58h.1" stroke-width="6"/>',
    spill: '<path d="M-60 -64h120M-60 -56h120M-52 -56V0M52 -56V0"/><path d="M-38 -14v-16q0 -12 12 -12t12 12v16M14 -14v-16q0 -12 12 -12t12 12v16"/><path d="M-34 -20q2 14 -6 20M-26 -20v20M-18 -20q-2 14 6 20M18 -20q-2 14 -6 20M26 -20v20M34 -20q2 14 6 20" stroke-width="1.8"/>',
    laser: '<path d="M-46 0h40l-6 -16h-28zM-26 -16v-12"/><path d="M-44 -24l34 -16l6 13l-34 16z"/><path d="M-6 -36L60 -68" stroke-width="3.4"/><path d="M60 -68l9 -4M58 -76l1 -10M50 -72l-5 -8M66 -62l7 5" stroke-width="2"/>',
    radar: '<path d="M-18 0l12 -34M18 0L6 -34M-12 -16h24M-24 0h48"/><path d="M-34 -74q-10 34 26 44q20 4 32 -6zM-5 -55L16 -72"/><path d="M26 -72q8 -8 6 -16M36 -66q14 -12 10 -26" stroke-width="2"/>',
    grid: '<path d="M-34 0L-20 -80L-6 0M-31 -18h22M-28 -34h16M-31 -18L-12 -34M-9 -18L-28 -34M-44 -60h48M-40 -48h40"/><path d="M14 0v-32h40V0zM22 -32v-12M34 -32v-12M46 -32v-12M4 -60q10 18 18 16"/><path d="M36 -26l-7 11h9l-6 11" stroke-width="2.2"/>',
    lodge: '<path d="M-50 0v-28h60V0M-58 -26L-20 -54L18 -26M-12 0v-17h14V0M-38 -20h12v10h-12zM-4 -43v-14h9v20"/><path d="M42 0v-14M24 -14h36L42 -38zM29 -32h26L42 -56zM33 -50h18L42 -72z"/>',
    post: '<path d="M-24 0l9 -46M24 0l-9 -46M-20 -20h40M-19 -3l33 -40M19 -3l-33 -40M-30 -46h60v-7h-60zM-22 -53v-19M22 -53v-19M-32 -72l32 -17l32 17z"/>', depot: '<path d="M-46 0q0 -46 46 -46q46 0 46 46z"/><path d="M-15 0v-25h30v25M0 -25v25M-34 -30q34 -16 68 0"/><path d="M-62 0v-34M-62 -34l-8 -5v-9h16v9z"/>', rail: '<path d="M-54 -8h108v-40h-108zM-54 -48q54 -14 108 0"/><path d="M-14 -8v-36h28v36M-14 -44l28 36"/><circle cx="-34" cy="-2" r="7"/><circle cx="34" cy="-2" r="7"/><path d="M-70 6h140"/>', dock: '<path d="M-30 0v-70h60M-30 -70l-20 14M18 -70v26M12 -44h12v14h-12zM-42 0h26"/><path d="M-4 0q34 12 66 0l8 -18h-66z"/><path d="M-60 10q10 -7 20 0t20 0t20 0t20 0t20 0t20 0" stroke-width="1.4"/>', quarry: '<path d="M-60 0l18 -22h14l12 -24h18l14 22h12l16 24z"/><path d="M34 -40l18 -22M42 -68q14 0 18 14" stroke-width="2.6"/><path d="M-20 -14h12M8 -12h14" stroke-width="1.3"/>', range: '<circle cx="34" cy="-34" r="24"/><circle cx="34" cy="-34" r="14"/><circle cx="34" cy="-34" r="4"/><path d="M22 -12l-8 14M46 -12l8 14"/><circle cx="-38" cy="-8" r="9"/><path d="M-52 -4l-14 6M-46 -16L-6 -34" stroke-width="3.4"/>' };
  const outOf = g => (({ m2_60: ['post', 'quarry'] })[g] || LN[lineOf(g)].out).map(here).filter((k, i, a) => a.indexOf(k) === i), kn = k => S.kn[k] > 0, UNK = '<rect x="-40" y="-66" width="80" height="66" rx="6" stroke-dasharray="9 8"/><path d="M-10 -44q1 -12 12 -11q12 1 10 12q-2 7 -11 10v7M1 -17v1" stroke-width="3"/>', PEN = (x, y, s) => rat_(x, y, s, HOLD.pen);
  const X4 = c => 142 + c * 282, pos = i => i < 4 ? [X4(i), 96] : [X4(7 - i), 548];
  const drawDefense = e => {
    const dr = $('.draft',e);
    // 与武器蓝图共用白色线稿，按投放架的容量画出木料或油桶。
    const sketch = id => {
      const log = DEVICES.log.levels.includes(id) || ['hoop','lightLog'].includes(id);
      const branch = PLANS[id].other;
      const count = branch ? 1 : DEVICES[log?'log':'drum'].levels.indexOf(id)+(log?2:1);
      let lines='';
      for(let j=0;j<count;j++) {
        const x=(j-(count-1)/2)*24;
        lines+=log ? `<g transform="translate(${x} 0)"><path d="M-10 0l18 -23c6 -6 19 4 15 11L9 10"/><circle cy="6" r="11"/><circle cy="6" r="6"/><path d="M-2 7q0 -5 4 -2M4 -8l8 -10M13 -5l6 -8"/></g>`
          : `<g transform="translate(${x} 0)"><ellipse cy="-16" rx="11" ry="4"/><path d="M-11 -16v28q11 8 22 0v-28M-11 -8q11 7 22 0M-11 4q11 7 22 0M-4 -17h4"/></g>`;
      }
      if (!branch) lines+='<path d="M-55 19h110v5h-110zM-48 24v6M48 24v6M-54 19v-9M54 19v-9"/>';
      if (id==='hoop') lines+='<path stroke-width="4" d="M-2 -10q15 -1 16 12M6 -20q13 0 16 10"/>';
      if (id==='lightLog') lines+='<path d="M-37 -8h22M-34 1h15M-28 9h9"/>';
      if (id==='gel') lines+='<path d="M25 -18c0 9 -9 14 -9 22a10 10 0 0 0 20 0c0 -7 -9 -13 -11 -22zM21 3q0 5 4 6"/>';
      if (id==='pressure') lines+='<path d="M18 -11l9 -13 1 15 14 -7 -9 13 12 3 -15 5 7 10 -18 -7M-18 -11l-10 -12 1 15 -15 -6 10 11 -9 4 14 4 -10 12 18 -9"/>';
      return lines;
    };
    const node = (id,x,y) => {
      const p=PLANS[id], ok=S.labDone(id), lock=S.labWhy(id), on=[S.cur,S.cur2].includes(id);
      const status = ok ? '已解锁' : on ? '研究中 ' + pct(id) + '%' : lock ? '未解锁' : pct(id) ? pct(id)+'%' : tim(S.labT(id));
      return `<button class="device-plan ${ok?'done':on?'working':lock?'locked':''}" style="left:${x}px;top:${y}px" data-plan="${id}" data-t="txt:${p.name}|${p.desc}"><svg viewBox="-64 -33 128 68">${sketch(id)}</svg><b>${p.name}</b><span>${status}</span></button>`;
    };
    let art='', buttons='';
    for (const [i,k] of ['log','drum'].entries()) {
      const d=DEVICES[k], y=158+340*i, branch=i?['gel','pressure']:['hoop','lightLog'];
      const choices=branch.filter(key=>!S.plans[PLANS[key].other]);
      const qty=S.deviceMax(k);
      art+=txt(82,y-100,d.name,32,'middle')+txt(82,y+92,qty?'齐放 '+qty+' '+d.unit:'待研究',22,'middle');
      buttons+=`<button class="device-sample" style="top:${y}px" data-kind="${k}" data-t="txt:${d.name}|${qty?'库存 '+S.deviceStock[k]+' '+d.unit:!S.bLv('shop')?'需要工坊':'需要研究燃烧桶'}">${im(d.icon)}</button>`;
      let prev=164;
      d.levels.forEach((key,j)=>{
        const x=292+222*j, end=x-82;
        art+=ln([[prev,y],[end,y]],j+7,S.labDone(key)?'':dash)+arrow(end,y,0,10);
        buttons+=node(key,x,y);
        prev=x+82;
      });
      choices.forEach((id,j)=>{
        const dy=y+(choices.length===1?0:(j?78:-78)), end=918, by=y+(j?126:-126);
        art+=ln([[514,y+(j?70:-70)],[514,by],[860,by],[860,dy],[end,dy]],i+5,S.labDone(id)?'':dash)+arrow(end,dy,0,10);
        buttons+=node(id,1005,dy);
      });
    }
    patch(dr, `<svg viewBox="0 0 1130 700">${art}${ln([[0,325],[1130,325]],24,'opacity=".3" '+dash)}${rat_(207,670,1,HOLD.pen)}${rat_(294,670,.86,HOLD.pack,-1)}</svg>`+buttons);
    for(const b of $$('[data-kind]',dr)) b.onclick=()=>{
      if(!S.bLv('shop')) return toast('需要工坊');
      if(!S.hasSk(b.dataset.kind)) return $('[data-plan="barrel"]',dr).click();
      go('shop'); PG.shop.bps(b.dataset.kind);
    };
    for(const b of $$('[data-plan]',dr)) b.onclick=()=>{
      hintOff();
      const id=b.dataset.plan,p=PLANS[id],ok=S.labDone(id),why=S.labWhy(id),on=[S.cur,S.cur2].includes(id);
      const kind = DEVICES.log.levels.includes(id) || ['hoop','lightLog'].includes(id) ? 'log':'drum';
      const label=ok?(S.bLv('shop')?'制造':''):!why&&!on?'优先研究':'';
      const detail=why?row('状态',why):row(on?'剩余':'用时',tim(S.labT(id)));
      const warn = p.other&&!ok ? '<p class="w">完成后放弃'+PLANS[p.other].name+'</p>' : '';
      put_(b,detail+warn+(label?'<footer><button class="b2">'+label+'</button></footer>':''),()=>{
        if(ok){ go('shop'); PG.shop.bps(kind); return; }
        if (!S.labOn()) return toast('需要研究所');
        if (S.study(id)) { snd.buy?.(); upd(); }
      });
    };
  };
  // 沿用绘图桌，坐标和连线都是原蓝图的 1130 × 700 纸面单位。每样写第几列、第几行，只摆这张图上弄得到的，摆几列就匀开几列
  const grid=[
    ['炮兵',{gun75:[0,0],qf45:[1,0],m101:[2,0],d30:[3,0],m777:[4,0],s1917:[0,1.5],gun152:[2,1],pzh:[3,1],gun203:[2,2],s7:[3,2],m240fr:[0,3],mort240:[2,3],s4:[3,3]}],
    ['火箭炮',{nbw41:[0,.5],katyusha:[1,.5],bm21:[2,.5],m270:[3,0],bm30:[3,1],tos1:[4,.5]}],
    ['航空',{po2:[0,1],il2:[1,1],p47:[2,0],ju87:[2,2],f4:[3,0],ah1:[3,1],ac47:[3,2],a10:[4,0],ah64:[4,1],ac130:[4,2]}],
    ['重型支援',{bertha:[0,0],karl:[1,0],k5:[0,1],bp44:[1,1],iowa:[2,0],himars:[2,1]}],
    ['军需与铁路',{standard:[0,1],series:[1,1],aviation:[2,0],propellant:[2,1],hoist:[2,2],automated:[3,2],pods:[4,1],foundry:[4,2],haul:[0,3],fleet:[1,3],presses:[3,3],siding:[4,3]}]
  ];
  const lay=q=>{
    const L=Object.entries(q).filter(([k])=>INDUSTRY[k]||SUP[k]&&open(k)),uniq=i=>[...new Set(L.map(([,p])=>p[i]))].sort((a,b)=>a-b);
    // 写成半行的夹在上下两行中间。同一列里上下都有东西、夹不下的，就让它自己占一行
    let Y=uniq(1).filter(y=>y%1===0||!L.some(([,p])=>p[1]%1===0));
    const row=y=>{const k=Y.indexOf(y),a=Y.findLastIndex(v=>v<y),b=Y.findIndex(v=>v>y);return k>=0?k:a<0?b:b<0?a:(a+b)/2};
    if(L.some(([,p],i)=>L.some(([,q],j)=>j<i&&p[0]===q[0]&&Math.abs(row(p[1])-row(q[1]))<1)))Y=uniq(1);
    const X=uniq(0),dx=Math.min(262,880/Math.max(1,X.length-1)),dy=Math.min(232,498/Math.max(1,Y.length-1));
    return L.map(([k,[x,y]])=>[k,565+(X.indexOf(x)-(X.length-1)/2)*dx,350+(row(y)-(Y.length-1)/2)*dy]);
  };
  const leaves=grid.map(([n,q])=>[n,lay(q)]).filter(([,L])=>L.length);
  if (LOCALS) leaves.unshift([LOCALS.title,Object.entries(LOCALS.at).map(([k,[x,y]])=>[k,x,y])]);
  for(const [i,[,nodes]] of leaves.entries())
    PAGES.push({q:support,i,off:0,G:nodes.map(n=>n[0])});
  const studyTime=id=>{
    const t=S.labT(id);
    return Number.isFinite(t)?tim(t):'缺研究员';
  };
  const drawSupport=(e,index)=>{
    const dr=$('.draft',e),[,nodes]=leaves[index],loc=Object.fromEntries(nodes.map(([k,x,y])=>[k,[x,y]]));
    let art='',buttons='';
    // 前一样有好几个的，只从最近的那一列接过来，线不从别的格子上穿过去
    const from=Object.fromEntries(nodes.map(([id,x])=>{
      const L=(INDUSTRY[id]?.pre?[INDUSTRY[id].pre]:BRANCHES[id]||[]).filter(k=>loc[k]&&loc[k][0]<=x), near=Math.max(...L.map(k=>loc[k][0]));
      return [id,L.filter(k=>loc[k][0]===near)];
    }));
    const dash_=k=>k?'':dash, seen=new Set();
    for(const [id,x,y] of nodes){
      if(seen.has(id))continue;
      const up=from[id].filter(k=>loc[k][0]===x), left=from[id].filter(k=>loc[k][0]<x);
      // 同一列的上下直着接
      for(const k of up){const b=loc[k][1],u=b>y,s=u?b-62:b+68,t=u?y+68:y-70;art+=ln([[x,s],[x,t]],x+y+b,dash_(S.labDone(k)))+arrow(x,t,u?-Math.PI/2:Math.PI/2,9)}
      if(!left.length)continue;
      // 前头一样的几样合着画：中间一根竖杆，左边的接进来，右边的接出去，都是直角，不一对一对地拉
      const key=[...left].sort().join(), kids=nodes.filter(n=>n[1]===x&&from[n[0]].filter(k=>loc[k][0]<x).sort().join()===key);
      kids.forEach(n=>seen.add(n[0]));
      const a=loc[left[0]][0]+84, e=x-88, m=(a+e)/2, L=left.map(k=>[loc[k][1],S.labDone(k)]), C=kids.map(n=>n[2]), any=L.some(q=>q[1]), all=[...L.map(q=>q[0]),...C], lo=Math.min(...all), hi=Math.max(...all);
      if(lo===hi)art+=ln([[a,y],[e,y]],x+y,dash_(any));
      else{
        const into=Y=>L.find(q=>q[0]===Y), out=Y=>C.includes(Y), end=Y=>into(Y)&&out(Y)?[[m,Y]]:[[into(Y)?a:e,Y],[m,Y]];
        art+=ln([...end(lo),...end(hi).reverse()],x+lo,dash_(any));
        for(const Y of new Set(all)){
          const i=into(Y), o=out(Y), edge=Y===lo||Y===hi;
          if(i&&o)art+=ln([[a,Y],[e,Y]],x+Y,dash_(i[1]));
          else if(!edge)art+=i?ln([[a,Y],[m,Y]],x+Y,dash_(i[1])):ln([[m,Y],[e,Y]],x+Y,dash_(any));
        }
      }
      for(const Y of C)art+=arrow(e,Y,0,9);
    }
    for(const [id,x,y] of nodes){
      const p=INDUSTRY[id], q=SUP[id], done=S.labDone(id), why=S.labWhy(id), on=[S.cur,S.cur2].includes(id);
      const name=p?.name||q.btn.replace('<br>',' '), pic=p?.pic||'g_'+id;
      const status=done?'已掌握':on?'研究中 '+pct(id)+'%':S.relays.pending?.[id]?'测绘 '+pct(id)+'%':why?'未解锁':pct(id)?'已暂停 '+pct(id)+'%':q&&(S.ownN(id)||S.brokeN(id))?'可测绘':'可研究';
      buttons+='<button class="device-plan arsenal '+(done?'done':on?'working':why?'locked':'')+'" style="left:'+x+'px;top:'+y+'px" data-plan="'+id+'" data-t="txt:'+(p?.name||q.name)+'|'+(p?.desc||q.note)+'">'+
        (pic==='rail'?engineIcon:im(pic))+'<b>'+name+'</b><span>'+status+'</span>'+badge(id)+'</button>';
    }
    patch(dr, '<svg viewBox="0 0 1130 700">'+art+'</svg>'+buttons+
      '<div class="drawing-tabs">'+leaves.map(([label],i)=>'<button data-sheet="'+i+'" class="'+(index===i?'chosen':'')+'">'+label+'</button>').join('')+'</div>');
    for(const tab of $$('[data-sheet]',dr))tab.onclick=()=>show(first(support)+Number(tab.dataset.sheet));
    for(const b of $$('[data-plan]',dr))b.onclick=()=>{
      hintOff();
      const id=b.dataset.plan,ok=S.labDone(id),why=S.labWhy(id),active=[S.cur,S.cur2].includes(id);
      const label=ok?(SUP[id]?'制造':['haul','fleet','siding'].includes(id)?'地图':''):!why&&!active?'优先研究':'';
      const field=Object.entries(POSTS).find(([k,p])=>p.id===id && S.posts[k]===1);
      const repair=field&&!ok?row(field[1].name,S.postOrder(field[0])?'修复中':'修复可得图纸'):'';
      const info=why?row('状态',why):row(active?'剩余':'预计用时','<span data-study-time="'+id+'">'+studyTime(id)+'</span>')+(S.bookOf(id) && !(id in S.pts)?row('资料',S.bookOf(id)+' / '+Math.floor(S.res.book)):'');
      const survey=S.relays.pending?.[id]?row('测绘进度',pct(id)+'%'):'';
      const site=id==='s1917' ? '<p>狙击手命中首领弱点后，电台引导重炮集中落弹。</p>' : '';
      put_(b,info+survey+repair+site+(label?'<footer><button class="b2">'+label+'</button></footer>':''),()=>{
        if(ok && SUP[id]){go('shop');PG.shop.bps(id);return}
        if(ok){go('map');return}
        if(!S.labOn())return toast('需要研究所');
        if(S.study(id)){snd.buy?.();upd()}
      });
    };
  };
  const draw = (e, w) => {
    prepare(w);
    if(PAGES[w].q===support){sig=sigOf();return drawSupport(e,PAGES[w].i)}
    if (PAGES[w].q === defense) { sig = sigOf(); return drawDefense(e); }
     const { q, G, off, i: pi } = PAGES[w], l = LN[q], ak = actOf(q), mine = keyL(ak) === q, all = atL(q), at = l.rare ? -1 : clamp(all - off, -1, G.length), own = g => !S.know(g) && S.ownN(g), L = G.map((g, i) => pos(i)), key = at >= 0 && at < G.length ? G[at] : null, c = key ? L[at] : null, inPg = mine && G.includes(S.labOf(ak)[0]), am = mine && S.labOf(ak)[1]; sig = sigOf(); let d = '';
    if (!l.rare) for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], y0 = a[1] + 64, y1 = b[1] + 64, right = a[0] > 565, xe = right ? 1138 : 12, A = Math.abs(a[1] - b[1]) < 9 ? [[a[0] + (b[0] > a[0] ? 14 : -14), y0], [b[0] + (b[0] > a[0] ? -14 : 14), y1]] : [[a[0] + (right ? 14 : -14), y0], [xe, y0], [xe, y1], [b[0] + (right ? 14 : -14), y1]]; d += ln(A, i * 7 + q, S.know(G[i]) && S.know(G[i - 1]) || i <= at ? 'stroke-width="2.6"' : 'stroke-dasharray="3 10" opacity=".6"'); }
    // 接着上一页、下一页
    if (pi && !l.rare) d += ln([[4, L[0][1] + 64], [L[0][0] - 14, L[0][1] + 64]], 3, 'stroke-width="2.6"'); if (off + G.length < l.G.length && !l.rare) { const z = L[L.length - 1]; d += ln([[z[0] - 14, z[1] + 64], [24, z[1] + 64]], 4, 'stroke-dasharray="3 10" opacity=".6"') + arrow(20, z[1] + 64, Math.PI); }
    L.forEach((p, i) => { const y = p[1] + 64, ok = S.know(G[i]); d += ok ? `<circle cx="${p[0]}" cy="${y}" r="8" fill="#eef6fa"/><path d="M${p[0] - 4} ${y}l3 3.4 5.4 -6.6" stroke="#23547a" stroke-width="2.4"/>` : `<circle cx="${p[0]}" cy="${y}" r="6.5" ${i === at || own(G[i]) ? 'stroke="#ffc65c" stroke-width="3"' : 'opacity=".7"'}/>`; const f = l.rare && !ok && S.frag[G[i]]; if (f) d += `<g class="am_">${txt(p[0] + 18, y + 6, `残页 ${Math.floor(f * 100)}%`, 18)}</g>`; });
    const say = (x, y, a, b, cc) => `<g class="am_">${txt(x, y, a, 23)}</g>` + (b ? txt(x, y + 26, b, 19) : '') + (cc ? txt(x, y + (b ? 52 : 28), cc, 19, 'start', 'lft') : ''), left = k => `剩余 ${tim(S.labT(k))}`, frag = key && S.frag[key] || 0;
    if (c) { const w_ = 252, y = c[1] - 76, x0 = c[0] - w_ / 2, x1 = c[0] + w_ / 2; d += `<g class="am_">${ln([[x0, y], [x1, y]], 5)}<path d="M${x0} ${y - 9}v20M${x1} ${y - 9}v20"/>${arrow(x0, y, Math.PI, 9)}${arrow(x1, y, 0, 9)}</g>`;
      if (l.out) { const by = 452, O = outOf(key), tx = O.length > 2 ? [446, 628, 810] : O.length > 1 ? [470, 730] : [600], wd = O.length > 2 ? 176 : 184, up = [c[0], c[1] + (c[1] > 300 ? -104 : 154)]; if (frag) d += `<g class="am_">${txt(c[0], y - 12, `残页 ${Math.floor(frag * 100)}%`, 21, 'middle')}</g>`; if (inPg) d += PEN(64, 690, 1.2) + say(160, 626, '研究中', akn(ak), left(ak)); d += rat_(70, by, 1.15, HOLD.map, 1, 1) + rat_(158, by + 3, 1.05, HOLD.pack, 1, 1) + rat_(240, by, 1.1, HOLD.gun, 1, 1) + txt(60, by + 34, '探索小队', 20) + `<g opacity=".85">${ln([[300, by - 34], [(tx[0] + 218) / 2, by - 58], [tx[0] - 82, by - 30]], 11, dash)}${arrow(tx[0] - 80, by - 28, .5)}</g>`; O.forEach((k, i) => { d += `<g class="src" data-k="${k}"><rect x="${tx[i] - wd / 2}" y="${by - 96}" width="${wd}" height="142" fill="#0000" stroke="none"/><g transform="translate(${tx[i]} ${by - 6}) scale(${O.length > 2 ? .92 : 1.12})">${kn(k) ? DR[k] : UNK}</g>${txt(tx[i], by + 34, kn(k) ? PLACE[k].n : '未发现', 21, 'middle')}</g>`; }); const xl = tx[O.length - 1] + 76; d += O.slice(1).map((k, i) => txt((tx[i] + tx[i + 1]) / 2, by - 20, '或', 19, 'middle')).join('') + `<g opacity=".9">${ln([[xl, by - 60], [935, by - 96], [965, by - 122]], 23, dash)}</g><g transform="translate(985 ${by - 128}) rotate(-14)"><path d="M-40 -11h80q9 11 0 22h-80q-9 -11 0 -22zM-40 -11q9 11 0 22M-12 -11v22M14 -11v22"/></g>${txt(1046, by - 108, '图纸', 20)}${c[1] < 300 ? `<g opacity=".9">${ln([[985, by - 148], [Math.min(985, up[0] + 90), up[1] + 46], up], 31, dash)}${arrow(...up, up[0] < 900 ? -2.3 : -1.5)}</g>` : `<g opacity=".9">${ln([[1010, by - 108], [Math.max(1010, up[0] + 60), up[1] - 60], up], 31, dash)}${arrow(...up, 1.9)}</g>`}`; }
      else { const on = mine, mx = clamp(c[0] - 210, 74, 760), my = 440, p = pct(key); if (p || busy(key)) d += `<g class="am_">${txt(c[0], y - 12, p + '%', 25, 'middle', 'n pc')}</g>`; d += rat_(mx, my, 1.32, on ? HOLD.pen : HOLD.zz) + (on && !am ? `<g opacity=".8" stroke-width="1.5">${c[1] < 300 ? ln([[mx + 74, my - 88], [c[0] - 60, 318], [c[0] - 14, c[1] + 156]], 3, dash) + arrow(c[0] - 14, c[1] + 156, -1.2) : ln([[mx + 60, my - 20], [c[0] - 60, my + 10], [c[0] - 6, c[1] - 116]], 3, dash) + arrow(c[0] - 4, c[1] - 116, 1.2)}</g>` : on ? '' : txt(mx + 34, my - 96, 'z z Z', 20)) + (on ? say(mx + 104, my - 66, '研究中', am ? akn(ak) : '', left(ak)) : say(mx + 104, my - 52, '待研究', '', left(key))); } }
    else if (l.rare) {
      const by = 440, rest = l.G.some(g => (S.know(g) || S.ownN(g)) && GUN[g].ammo.some((_, k) => k && !S.amHas(g, k)));
      d += rat_(70, by, 1.1, HOLD.map, 1, 1) + rat_(154, by + 3, 1, HOLD.pack, 1, 1) + rat_(232, by, 1.05, HOLD.gun, 1, 1) + txt(60, by + 34, '探索小队', 20) + `<g opacity=".85">${ln([[290, by - 34], [336, by - 58], [392, by - 34]], 11, dash)}${arrow(394, by - 32, .5)}</g>`
        + `<g transform="translate(466 ${by - 4})"><path d="M-50 0v-38h100v38zM-50 -38l-9 -15M50 -38l9 -15M-50 -19h100M-32 -38v38M32 -38v38"/><path d="M-40 -46L-4 -62l44 -17M-4 -62l5 12M-24 -53l3 11M14 -69l5 14 8 -3 -5 -14" stroke-width="2.600"/></g>${txt(466, by + 34, '稀有武器', 20, 'middle')}<g opacity=".85">${ln([[548, by - 40], [594, by - 58], [636, by - 38]], 23, dash)}${arrow(638, by - 36, .5)}</g><g transform="translate(700 ${by - 30}) rotate(-10)"><path d="M-40 -11h80q9 11 0 22h-80q-9 -11 0 -22zM-40 -11q9 11 0 22M-12 -11v22M14 -11v22"/></g>${txt(700, by + 34, '图纸', 20, 'middle')}`
        + (mine ? PEN(846, by, 1.16) + say(936, by - 60, '研究中', akn(ak), left(ak)) : rest ? rat_(846, by, 1.16, HOLD.zz) + say(936, by - 48, '可研究弹药') : ''); }
    else { const rest = G.some(g => (S.know(g) || S.ownN(g)) && GUN[g].ammo.some((_, k) => k && !S.amHas(g, k))); d += inPg ? PEN(420, 440, 1.32) + say(524, 374, '研究中', akn(ak), left(ak)) : at < 0 ? '' : rat_(420, 440, 1.32, rest ? HOLD.zz : HOLD.pack) + say(524, 386, rest ? '可研究弹药' : '已全部解锁'); }
    const dr = $('.draft', e); patch(dr, `<svg viewBox="0 0 1130 700">${d}</svg>` + G.map((id, i) => { const z = SZ['b_' + id], w = i === at ? 236 : 200, mine_ = l.rare && own(id), k = Math.min(w / z[0], 104 / z[1]), ok = S.know(id), cu = i === at, p = pct(id), half = cu && !l.out && (p > 0 || busy(id)); if (hid(id)) return `<button class="nd no qn" data-i="${i}" data-g="${id}" data-t="gun:${id},0" style="left:${L[i][0]}px;top:${L[i][1]}px">${hidPic}<b>${rareWhere(id)}</b></button>`; return `<button class="nd ${ok ? 'ok' : mine_ ? 'nb' : cu ? l.out ? 'nb' : 'go_' : 'no'}" data-i="${i}" data-g="${id}" data-t="gun:${id},0" style="left:${L[i][0]}px;top:${L[i][1]}px;--p:${half ? p : 100}%">${half ? `<span class="hf">${im('b_' + id, 'g_', `width:${z[0] * k}px`)}${im('b_' + id, '', `width:${z[0] * k}px`)}</span>` : im('b_' + id, '', `width:${z[0] * k}px`)}<b>${nameOf(id)}</b>${badge(id)}</button>`; }).join('') + G.map((id, i) => `<div class="abs" style="left:${L[i][0]}px;top:${L[i][1] + 103}px">${hid(id) ? '' : GUN[id].ammo.map((A, k) => { if (!k) return ''; const key = id + ':' + k, v = pct(key), sh = !S.know(id) && !S.ownN(id), ok = S.amHas(id, k), on = busy(key); return `<button class="ab ${sh ? 'no' : ok ? 'ok' : on ? 'cur' : 'go2'}" data-k="${key}" data-t="txt:${A.name}|${A.desc}${pmTx(id, k)}|${sh ? '前置' : '武器'}：${nameOf(id)}" data-s="b" style="--p:${v}%"><i>${amSvg(id, k, ok ? '' : 'g_')}${ok || sh ? '' : amSvg(id, k, 'g1_')}<u>${sh ? im('c_lock') : ok ? '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#eef6fa"/><path d="M4.500 8.200l2.500 2.600 4.500-5.600" fill="none" stroke="#23547a" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</u></i><b>${amShort(A.name)}${!ok && !sh && (v || on) ? `<em class="n">${v}%</em>` : ''}</b></button>`; }).join('')}</div>`).join(''));
    $$('.src', dr).forEach(s => { const ok = kn(s.dataset.k); s.dataset.t = ok ? `txt:${PLACE[s.dataset.k].n}|可能找到${l.n}图纸` : `txt:未知地点|可能找到${l.n}图纸|探索后显示`; s.onclick = () => { if (!S.sqMax) return toast('探索尚未开放'); go('map'); PG.map.open(s.dataset.k); }; });
    const need = key => { const b = S.bookOf(key), g = S.labOf(key)[0]; return row('用时', tim(S.labT(key))) + (b && !(S.pts[key] > 0) ? row('资料', `${b} / ${num(S.res.book)}`) : '') + (atOf(g) >= HIGH ? DESK().some(r => r.sci) ? '' : '<p class="w">高级项目：没有科学家，速度 −75%</p>' : '') + (atOf(g) > S.hourN * 1.06 + .35 ? '<p class="w">超前项目：研究速度降低</p>' : ''); }, top = key => { if (!S.labOn()) return toast('需要先建造研究所'); const w = S.labWhy(key); if (w) return toast(w); S.study(key); snd.buy?.(); upd(); toast(`优先研究 ${akn(key)}`); };
    $$('.ab', dr).forEach(b => b.onclick = () => { const key = b.dataset.k, g = key.split(':')[0], v = pct(key), sh = !S.know(g) && !S.ownN(g), ok = S.amHas(g, +key.split(':')[1]), on = busy(key); quiet || hintOff(); put_(b, `${row('状态', sh ? lockTx(g) : ok ? '已解锁' : on ? `研究中 ${v}%` : `待研究${v ? ` ${v}%` : ''}`)}${sh || ok ? '' : need(key)}${ok || sh || on ? '' : '<footer><button class="b2" data-a="top">优先研究</button></footer>'}`, () => top(key)); });
    $$('.nd', dr).forEach(b => b.onclick = () => { const i = +b.dataset.i, id = G[i], ok = S.know(id), on = busy(id), cu = i === at; quiet || hintOff(); if (hid(id)) { const q = rareSpot(id); return put_(b, q.here && kn(q.pl) ? `<footer><button class="b2" data-k="${q.pl}">${q.n}</button></footer>` : '', k => { go('map'); PG.map.open(k.dataset.k); }); } const st_ = ok ? '已解锁' : l.rare && own(id) ? '已拥有，需要图纸' : l.out ? '需要图纸' : !cu ? '未解锁' : on ? `研究中 ${pct(id)}%` : `待研究 ${pct(id)}%`, pre = l.G[off + i - 1]; put_(b, `${row('状态', st_)}${!ok && !cu && pre && !l.out ? row('前置', nameOf(pre)) : ''}${cu && !ok && !l.out ? need(id) : ''}${l.out && !ok && S.frag[id] ? row('残页', Math.floor(S.frag[id] * 100) + '%') : ''}<footer>${ok ? '<button class="b2" data-a="mk">制造</button>' : cu && l.out ? outOf(id).filter(kn).map(k => `<button class="b2" data-k="${k}">${PLACE[k].n}</button>`).join('') : cu && !on ? '<button class="b2" data-a="top">优先研究</button>' : ''}</footer>`, k => { if (k.dataset.k) { go('map'); PG.map.open(k.dataset.k); } else if (k.dataset.a === 'mk') { go('shop'); PG.shop.bps(id); } else top(id); }); }); };
  // 同时研究的有两样：哪样在这一栏就画哪样
  let anchor, quiet = 0; const busy = k => !!k && (k === S.cur || k === S.cur2), actOf = q => keyL(S.cur) !== q && S.cur2 && keyL(S.cur2) === q ? S.cur2 : S.cur;
  const positionCard = () => {
    if (!card.classList.contains('on')) return;
    const b = $(anchor, box);
    if (!b) return card.classList.remove('on');
    // 四周挨个试，挑别的武器挡得最少的地方，盖过六成就算挡死。两排都满的时候夹在两件中间，各露一半。原来一律放右边，正好把下一件整个盖住
    const r = rc(b), w = card.offsetWidth, q = card.offsetHeight, sc = $('.sci', P.e).offsetLeft, cx = r.x + r.w / 2, dn = r.y + r.h, x0 = LO ? 96 : 60;
    const L = [...$$('.nd,.device-plan', box).map(e => [e, e === b ? .8 : 1]), ...$$('.ab', box).map(e => [e, e !== b && e.dataset.k?.startsWith(b.dataset.g + ':') ? .9 : .4]), ...$$('.src', box).map(e => [e, .2])].map(([e, k]) => [rc(e), k]).filter(([e]) => e.w > 0);
    const X = [cx - w / 2, r.x + r.w - 6, r.x - w - 10, cx + 2, cx - w - 2], Y = [r.y - 20, dn + 46, dn + 4, r.y - q - 8, dn - q + 30];
    const at = X.flatMap((x, i) => Y.map((y, j) => {
      x = clamp(x, x0, Math.max(x0, sc - w - 6)); y = clamp(y, LO ? 12 : 60, VH - (LO ? 12 : 70) - q);
      return [x, y, (i + j) * .01 + L.reduce((v, [e, k]) => { const a = Math.min(x + w, e.x + e.w) - Math.max(x, e.x), c = Math.min(y + q, e.y + e.h) - Math.max(y, e.y), f = a > 0 && c > 0 ? a * c / (e.w * e.h) : 0; return v + k * (f + (f > .6 ? 1 : 0)); }, 0)];
    })).sort((m, n) => m[2] - n[2])[0];
    card.style.left = at[0] + 'px'; card.style.top = at[1] + 'px';
  };
  const put_ = (b, h, f) => {
    const attr = b.dataset.plan ? 'plan' : b.dataset.g ? 'g' : 'k';
    anchor = `[data-${attr}="${b.dataset[attr]}"]`;
    const H = im('c_pin', 'pn') + '<div class="cardBody">' + tipOf(b) + h + '</div>'; if (quiet && card.h_ === H) return;
    if (quiet) patch(card, H); else card.innerHTML = H; card.h_ = H;
    card.classList.add('on');
    positionCard();
    $$('button', card).forEach(k => k.onclick = () => { card.classList.remove('on'); f(k); });
  };
  const marks = () => { const { q, i } = PAGES[now], act = keyL(S.cur), act2 = S.cur2 ? keyL(S.cur2) : act, n = PAGES.filter(p => p.q === q).length; patch($('.lines', P.e), LN.map((l, k) => { if (k>=defense) return `<button data-i="${k}" class="${k===q?'on':''} ${k===act||k===act2?'act':''}">${l.n}</button>`; const a = atL(k), g = !l.rare && l.G[a]; return `<button data-i="${k}" class="${k === q ? 'on' : ''} ${k === act || k === act2 ? 'act' : ''}" data-t="txt:${l.n}${l.fit ? '|适合：' + l.fit : ''}|${l.G.filter(g => S.know(g)).length} / ${l.G.length} 已解锁${g ? `|${nameOf(g)}：${l.out ? '需要图纸' : pct(g) + '%'}` : ''}">${l.n}${l.out && g ? im('c_lock') : ''}</button>`; }).join('')); $$('.lines button', P.e).forEach(b => b.onclick = () => show(pageAt(+b.dataset.i))); patch($('.pgd', P.e), n > 1 ? `<button data-d="-1" class="${i ? '' : 'off'}">‹</button><span class="n">${i + 1} / ${n}</span><button data-d="1" class="${i < n - 1 ? '' : 'off'}">›</button>` : ''); $$('.pgd button', P.e).forEach(b => b.onclick = () => { if (!b.classList.contains('off')) show(now + +b.dataset.d); }); };
  // 图纸比屏幕宽的时候，先滑到正在研究的那一件
  const look = () => { const b = $('.nd.go_', box); if (!b) return; const z = parseFloat(W.style.getPropertyValue('--z')); box.scrollLeft = b.offsetLeft * z - (VW - 330) / 2 + 40; box.scrollTop = b.offsetTop * z - VH / 2 + 60; };
  const show = w => { const d = w - now, old = box; if (old && !d) { marks(); return draw(box, w); } card.classList.remove('on'); now = w; marks(); box = el('div', 'bpw', '<div class="draft"></div>'); W.append(box); draw(box, w); if (LO) look(); if (old) { $$('.bpw', W).forEach(e => { if (e !== old && e !== box) e.remove(); }); const o = { duration: 520, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'both' }, s = Math.sign(d) * 100; old.style.pointerEvents = 'none'; old.animate([{ transform: 'none' }, { transform: `translateX(${-s}%)` }], o).onfinish = () => old.remove(); setTimeout(() => old.remove(), 700); box.animate([{ transform: `translateX(${s}%)` }, { transform: 'none' }], { ...o, fill: 'backwards' }); } };
  let wt = 0; P.e.onwheel = e => { if (e.target.closest('.sci,.ncard') || Date.now() - wt < 420) return; wt = Date.now(); show(clamp(now + Math.sign(e.deltaY || e.deltaX), 0, PAGES.length - 1)); };
  // 进度走着：百分数和剩余时间当场改，换了项目、画完一件才整张重画
  const sigOf = () => [S.cur,S.cur2,Object.keys(S.plans).length,S.bLv('shop'), S.done.size, Object.values(S.amk).flat().length, DESK().map(r => r.id + ':' + r.lv).join(), S.bLv('lab'),JSON.stringify(S.relays.pending)].join('|'), upd = () => { sci(); marks(); draw(box, now); }, tick = () => { if (sigOf() !== sig) return upd(); if (PAGES[now].q >= defense) {
      const clock=$('[data-study-time]',card);
      if(clock && card.classList.contains('on')){
        const id=clock.dataset.studyTime;
        if(S.labDone(id))card.classList.remove('on');
        else clock.textContent=studyTime(id);
      }
      for (const id of [S.cur,S.cur2]) if (PLANS[id]||SUP[id]||INDUSTRY[id]) {
        const n = $(`[data-plan="${id}"] span`,box);
        if (n) n.textContent = '研究中 ' + pct(id) + '%';
      }
      return;
    }
    const t = $('.lft', box), a = actOf(PAGES[now].q); if (t && a && keyL(a) === PAGES[now].q) t.textContent = `剩余 ${tim(S.labT(a))}`; if (card.classList.contains('on') && !card.matches(':active')) { const b = $(anchor, box); quiet = 1; try { b?.onclick?.(); } finally { quiet = 0; } }
    for (const k of [S.cur, S.cur2]) if (k) { const p = pct(k); $$('.nd,.ab', box).forEach(b => { if ((b.dataset.k || PAGES[now].G[b.dataset.i]) === k) { b.style.setProperty('--p', p + '%'); const n = $('em.n', b) || !b.dataset.k && $('.pc', box); if (n) n.textContent = p + '%'; } }); } };
  P.focusGun = id => {
    const at = PAGES.findIndex(p => p.G.includes(id));
    if (at >= 0) show(at);
  };
  // 图纸上的东西照 1130×700 画，按空出来的地方整张放大，摆正中
  // 手机上整张缩进去字就看不清了：最小缩到图上的字有十像素，放不下的在图纸里滑着看（small.css）
  P.fit = () => { const w = VW - (LO ? 330 : 470), h = VH - (LO ? 118 : 200), z = Math.max(Math.min(w / 1130, h / 700), LO ? Math.min(.95, 9.4 / 17 / K) : 0); W.style.setProperty('--z', z); W.style.setProperty('--x', 100 + Math.max(0, w - 1130 * z) / 2 + 'px'); W.style.setProperty('--y', (LO ? 54 : 104) + Math.max(0, h - 700 * z) / 2 + 'px'); }; P.fit(); P.sized = () => {
    if (box) box.getAnimations().forEach(a => a.finish());
    positionCard();
  };
  P.show = show; P.pct = k => S.labPoints(k) / LAB[k] * 100; P.in = () => { if (!box || S.cur && keyL(S.cur) >= 0 && !P.seen) { P.seen = 1; const q = keyL(S.cur); if (box) box.remove(); box = null; show(q===support ? PAGES.findIndex(p=>p.G.includes(S.cur)) : q===defense ? first(q) : q >= 0 ? first(q) + (LN[q].G.indexOf(S.labOf(S.cur)[0]) / PER | 0) : 0); sci(); } else upd(); clearInterval(tm); tm = setInterval(tick, 500); }; P.out = () => { clearInterval(tm); card.classList.remove('on'); }; hooks.push(() => { if (cur === 'lab') upd(); });
};
