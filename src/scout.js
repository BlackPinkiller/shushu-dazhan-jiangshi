// 探索：小队自己挑地方、挑人、装东西；一夜一夜走，一处一处搜，会失败。出发时整趟就算好，按夜一条条亮出来
// 上半截是数据和一趟怎么走（不碰游戏状态，tools 里也能单独跑），下半截挂在 Sim 上
import { LOCAL, here } from './places.js';
import { postSuccess } from './outposts.js';
import { riding } from './industry.js';
import { AUTO_HAUL } from './patrol.js';
import { flightCall } from './fieldlog.js';
import { safe } from './guard.js';
import { seek, seekers, strayed } from './stray.js';
import { FINDS, departSite, fieldTeam, fieldOffer, fieldStop, rescue, witness, settleFind } from './encounters.js';
import { BATTERY } from './ordnance.js';
import { rand, rr, clamp } from './base.js'; import { GUN as GG } from './arms.js'; import { SUP } from './support.js'; import { TIER, HOURS } from './stage.js'; import { atOf, clsOf, heavy, shellGun, nameOf, costOf, QWEAR, jobOf, RARE } from './goods.js'; import { armOf, battle, margin } from './squad.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), pickW = o => { let t = 0; for (const k in o) t += o[k]; let r = rand() * t; for (const k in o) if ((r -= o[k]) <= 0) return k; return Object.keys(o)[0]; };
// d 单程几夜，risk 险度（只管遇上的机会、东西值多少、地图上几个骷髅；打起来多难看 FOE），by 探索过哪个地点以后露出来（地图上挨着的前一个；12-27 她问“已经去过它前面的了, 怎么没解锁”，原来是按钟点露的），w 翻出来各样东西的份量，hv 翻到装备的机会，of 是哪类装备，lock 有锁
// 这是河湾的，后三张图的在 places.js
const BAYP = {
  village: { n: '河湾小镇', d: 1, risk: .40, by: '',
    w: { wood: 5, food: 1.2, meat: 1, spice: .8, part: 2, seed: 1, build: 1 }, hv: .3, of: 'light', who: .10 },
  farm: { n: '橡树农场', d: 1, risk: .45, by: '',
    w: { food: 4, meat: 1.2, spice: .8, seed: 3, wood: 1 }, hv: .1, of: 'light', who: .05 },
  gas: { n: '公路加油站', d: 1, risk: .55, by: 'village',
    w: { part: 5, fuel: 4, food: .4, meat: .6, build: 1.2 }, hv: .3, of: 'light', who: .04 },
  post: { n: '废弃哨站', d: 2, risk: .6, by: 'gas', w: { ammo: 5, shell: 3, part: 2, meat: .7 }, hv: 1.7, of: 'any', lock: 1, who: .02 },
  market: { n: '大型超市', d: 2, risk: .80, by: 'village',
    w: { food: 3.6, meat: 3.2, spice: 2.2, med: 1, part: 1 }, hv: .1, of: 'light', who: .06 },
  police: { n: '警察局', d: 2, risk: .95, by: 'market', w: { ammo: 6, med: 1, part: 2, spice: .6 }, hv: 1.1, of: 'light', lock: 1, who: .03 },
  clinic: { n: '医院', d: 2, risk: .90, by: 'market',
    w: { med: 7, food: .5, spice: .5 }, hv: .1, of: 'light', who: .10 },
  store: { n: '五金店', d: 2, risk: .75, by: 'police', w: { part: 5, wood: 4, build: 4 }, hv: .2, of: 'light', who: .03 },
  school: { n: '图书馆', d: 3, risk: .95, by: 'market',
    w: { book: 6, food: .4, spice: .6, wood: 2 }, hv: .3, of: 'light', who: .12 },
  rail: { n: '货运站', d: 3, risk: 1.35, by: 'school', w: { part: 9, ammo: 2, build: 4, meat: 1.6, spice: .9 }, hv: 1.0, of: 'hmg', lock: 1, who: .03 },
  quarry: { n: '采石场', d: 3, risk: 1.30, by: 'post', w: { shell: 6, part: 3 }, hv: 1.0, of: 'art', who: .02 },
  depot: { n: '军械库', d: 4, risk: 1.95, by: 'clinic', w: { ammo: 5, shell: 3, med: 1, part: 2, meat: 1.2 }, hv: 2.2, of: 'hmg', lock: 1, who: .04 },
  dock: { n: '造船厂', d: 4, risk: 2.15, by: 'rail', w: { part: 7, build: 6, shell: 1, meat: .8, spice: 1 }, hv: 2.2, of: 'aa', lock: 1, who: .02 },
  range: { n: '炮兵靶场', d: 4, risk: 2.25, by: 'quarry', w: { shell: 7, book: 2 }, hv: 2.2, of: 'art', lock: 1, who: .03 },
  field: { n: '机场', d: 5, risk: 2.75, by: 'dock', w: { fuel: 4, part: 4, ammo: 2, meat: 1, spice: .8 }, hv: 2.6, of: 'sup', lock: 1, who: .03 },
  lab: { n: '实验室', d: 5, risk: 3.10, by: 'depot', w: { book: 6, part: 2 }, hv: 2.8, of: 'any', lock: 1, who: .08 },
  // 不搜东西，去做买卖（trade.js）。探索过货运站才听说
  bridge: { n: '铁桥贸易站', d: 1, risk: .7, by: 'rail', w: {}, hv: 0, of: 'light', who: 0, trade: 1 },
};
export const PLACE = LOCAL ? Object.fromEntries(Object.entries(LOCAL).filter(([k]) => k !== 'start')) : BAYP;
// 能搜的那十六处
export const SITES = Object.keys(PLACE).filter(k => !PLACE[k].trade);
// 那儿是什么敌人、什么地形。都是实打实的数，不跟着第几夜涨：枪和手艺到了就打得过（12-27 她：“枪械本身的战力居然没有算在里面”，原来按钟点给枪打折）
// 改这张表、改枪的算法以后，拿八支标准小队（1～90 小时该有的人和枪）重新量一遍：node tools/squad.mjs
// so、si 野外和屋里大概多远看得见（米），z 屋里一处有几只（路上七成），fl 一秒涌来几只，ar 几成戴头盔、穿铁皮（要能穿甲的枪），tg 一只顶普通的几只（远处的更结实），big 平均几只重型，hp 重型的血
const FOE = {
  village: [70, 14, 6.3, .39, 0, 0, 0, 1], farm: [110, 22, 8.4, .47, 0, 0, 0, 1], gas: [120, 14, 8.6, .47, 0, 0, 0, 1], post: [130, 10, 15, .65, .15, .1, 1150, 1], market: [60, 20, 24, .96, 0, .15, 1170, 1], police: [50, 9, 35, 1.04, .3, .15, 1400, 1], clinic: [60, 8, 38, 1.12, 0, .15, 1400, 1], store: [70, 18, 27, .94, 0, .15, 1370, 1], school: [70, 12, 41, 1.27, 0, .15, 1400, 1],
  rail: [110, 35, 40, 1.23, .1, .8, 4000, 1.5], quarry: [140, 45, 46, 1.32, 0, 1, 4600, 1.5], depot: [100, 20, 30, .97, .5, 1, 6300, 2], dock: [110, 40, 36, 1.1, .1, 1.5, 6600, 2], range: [180, 30, 41, 1.16, .35, 1.4, 6800, 2], field: [200, 60, 39, 1.18, .3, 2, 8500, 2.5], lab: [90, 10, 22.5, .78, .45, 1.8, 9000, 2.2], bridge: [100, 20, 16, .66, .1, .15, 1300, 1],
};
for (const k in PLACE) { const q = PLACE[k].foe || FOE[k]; ['so', 'si', 'z', 'fl', 'ar', 'big', 'hp', 'tg'].forEach((n, i) => { PLACE[k][n] = q[i]; }); }
export const RN = { meat: '罐头肉', spice: '调料',
  wood: '木料', steel: '钢材', food: '口粮', part: '零件', ammo: '弹药', shell: '炮弹', med: '药品', seed: '种子', fuel: '汽油', book: '资料', build: '建材' };
// 带什么：kg 多重
export const KIT = { food: { n: '口粮', kg: 1 }, ammo: { n: '弹药箱', kg: 3 }, med: { n: '急救包', kg: 1.5 }, tent: { n: '帐篷', kg: 6 }, pick: { n: '撬棍', kg: 3 }, rope: { n: '绳子', kg: 3 }, flare: { n: '照明弹', kg: 2 }, boom: { n: '炸药', kg: 5 } };
export const CARRY = 22, CART = { none: { n: '背包', kg: 0, slow: 0, noi: 0 }, hand: { n: '手推车', kg: 60, slow: .15, noi: .25 }, mule: { n: '骡子', kg: 110, slow: 0, noi: .2 }, truck: { n: '卡车', kg: 420, slow: -.4, noi: .9 } };
export const BOND = ['默契 0 级', '默契 1 级', '默契 2 级', '默契 3 级', '默契 4 级'], KNOW = ['未探索', '已探索', '熟悉', '精通'];
// 压到几成就从屋里退出来
const LIM = { safe: .6, plan: .95, push: 1.4 };
export const SPIRIT = { safe: { n: '谨慎', hurt: 1, ammo: .35 }, plan: { n: '标准', hurt: 2, ammo: .15 }, push: { n: '激进', hurt: 9, ammo: -1 } };
export const load = (Q, P, foodKg = P.foodKg ?? KIT.food.kg) => { let k = 0; for (const m of Q) k += m.a.kg; for (const i in P.kit) k += (i === 'food' ? foodKg : KIT[i].kg) * P.kit[i]; return k; }, room = (Q, P) => Q.reduce((a, m) => a + CARRY + (m.kg || 0), 0) + CART[P.cart || 'none'].kg + (P.sk?.rail || 0);
// 惊不惊动：侦察、熟不熟这地方、默契、绳子帮忙，鼠多、车响、枪响添乱
export const quietOf = (Q, P) => { const sk = P.sk || {}, n = Q.length || 1; return cl(.42 + (sk.quiet || 0) + .045 * Q.reduce((a, m) => Math.max(a, m.sc || 0), 0) + .05 * (P.know || 0) + .03 * (P.bond || 0) - .035 * (Math.max(3, n) - 4) - CART[P.cart || 'none'].noi * .28 - .06 * (Q.reduce((a, m) => a + m.a.noi, 0) / n - 1.1) + (P.kit?.rope ? .05 : 0), .06, .9); };
// 一只现在使得上几成劲：受伤、饿着、默契、出门前那顿
const vigor = (m, P, hun = 0) => (m.w ?? 1) * (m.hurt ? .45 : 1) * (1 + .07 * (P.bond || 0)) * (1 - .16 * hun) * (1 + (P.sk?.send || 0));
// 敌情：wh 是 road、in、raid。mul 今天多凶，nz 里头已经多吵；不给随机数就是平常那样
const foeAt = (L, wh, mul = 1, nz = 0, r = () => .5) => { const k = wh === 'in' ? .6 + .6 * r() + .3 * nz : wh === 'raid' ? .55 + .5 * r() : .4 + .6 * r(), b = L.big * (wh === 'in' ? 1 : .6); return { z: L.z * k * mul, d: (wh === 'in' ? L.si : wh === 'raid' ? L.so * .4 : L.so) * (.65 + .7 * r()), fl: L.fl * (wh === 'in' ? 1 : .85) * mul ** .5, ar: L.ar, tg: L.tg, big: b, hp: L.hp }; };
// 编队界面那几条、自动配枪用的：在这个地方顶得住几倍的丧尸。[野外, 屋里, 重型]，没有重型的是 null
export const fitOf = (Q, P) => { const L = PLACE[P.pl], M = Q.map(m => ({ a: m.a, p: m.p, w: vigor(m, P) })), o = foeAt(L, 'road', 1), n = foeAt(L, 'in', 1, .5); return M.length ? [margin(M, { ...o, big: 0 }), margin(M, { ...n, big: 0 }), L.big > .3 ? margin(M, { ...n, d: L.si + 25, big: Math.max(1, L.big) }, 1) : null] : [0, 0, null]; };
// 单程走几夜：推车回来重一点慢一点，卡车快；摸得有地图的抄近道
export const legs = (L, cart, know, back, cut = 0) => { const s = CART[cart || 'none'].slow; return Math.max(1, Math.round(L.d * (1 + (s < 0 ? s : back ? s : 0)) - (know >= 3 && L.d > 2 ? 1 : 0) - (L.d > 1 ? Math.min(cut, L.d > 2 ? 2 : 1) : 0))); };
// Q：小队 [{n, gun, lv（那样武器的专精）, sc（侦察专精）, job}]；P：{pl, stay 待几夜, kit, cart, spirit, bond, know, era 这时候外头有多凶（1 是跟得上）}
export function trip(Q, P, track = false, recall = null) {
  const L = PLACE[P.pl], S = SPIRIT[P.spirit || 'plan'], C = CART[P.cart || 'none'], q = Q.map(m => ({ ...m, hurt: 0, k: 0 })), n = q.length, g = { items: [], got: {}, hv: [], hurt: 0, kill: 0, nights: 0, rs: 0, spots: 0, log: [], end: 'ok', who: 0 }; if (P.auto) g.auto = 1; if (track) g.met = []; let food = P.kit.food || 0, ammo = (P.kit.ammo || 0) * KIT.ammo.kg, med = P.kit.med || 0, cargo = 0, hunger = 0, boom = P.kit.boom || 0, flare = P.kit.flare || 0;
  const am0 = Math.max(.1, ammo), bond = P.bond || 0, know = P.know || 0, up = () => q.filter(m => !m.lost), sc = () => up().reduce((a, m) => Math.max(a, m.sc || 0), 0);
  const sk = P.sk || {}, quiet = () => quietOf(up(), P), bag = () => room(q, P) - q.reduce((a, m) => a + m.a.kg, 0) - food * (P.foodKg ?? KIT.food.kg) - ammo - med * KIT.med.kg - ['tent', 'pick', 'rope', 'flare', 'boom'].reduce((a, k) => a + KIT[k].kg * (P.kit[k] || 0), 0) - cargo - (P.cargo || 0), say = (k, o) => g.log.push({ k, night: g.nights, ...o });
  // 打一仗：wh 在哪儿，x 今天这一处多凶，nz 已经多吵。没提前看见就是撞上的，离得很近才开枪
  const fight = (wh, nz, ctx) => { const U = up(), E = foeAt(L, wh, P.era * Math.exp((rand() + rand() - 1) * .35), nz, rand); E.big = Math.floor(E.big + rand()); E.cap = ammo; if (wh === 'in') E.lim = LIM[P.spirit || 'plan']; if (rand() < cl(.26 - .03 * sc() - .03 * know + .1 * Math.max(0, 3 - U.length), .04, .45) * (1 - (sk.warning || 0))) { E.d *= .35; ctx.amb = 1; } let kx = Math.exp((rand() + rand() - 1) * .3);
    const M = U.map(m => ({ a: m.a, p: m.p, w: vigor(m, P, hunger) })), hard = () => battle(M, { ...E, lim: .9 }).out; if (flare && wh !== 'in' && hard()) { flare--; kx *= 1.35; ctx.flare = 1; } if (boom && wh === 'in' && hard()) { boom--; kx *= 1.5; ctx.boom = 1; } for (const m of M) m.w *= kx;
    const run = target => battle(M, { ...target, light: !!ctx.flare, low: ammo < (P.kit.ammo || 0) * KIT.ammo.kg * .1 });
    let B=run(E);
    // 打不进去才尝试绕行或架障。每趟一次，只结算最终的战斗。
    if(B.out&&!g.detour&&wh==='in'&&(sk.study||sk.repair)){
      g.detour=true;
      const read=sk.study&&(!sk.repair||sk.study>=sk.repair);
      if(rand()<.09+.17*(read?sk.study:sk.repair)){
        const alt=run(read?{...E,z:E.z*.72,d:E.d+16}:{...E,fl:E.fl*.64,d:E.d+9});
        if(!alt.out){
          B=alt;
          say('path',{text:read?sk.studyName+'看懂了疏散图，带大家从另一头绕进去。':sk.repairName+'把两扇铁门拴在一起，留了道窄缝。'});
        }
      }
    }
    const aid=rescue(g,P,wh,ctx,E,B);
    if(aid){
      const alt=run(aid.target);
      if(!alt.out||B.out&&alt.w<=B.w){B=alt;witness(g,{...P,placeName:L.n},aid,U,ctx)}
    }
    ammo = Math.max(0, ammo - B.am); g.kill += B.kill; ctx.kill = B.kill; if (B.dry && am0 > .1) ctx.dry = 1; if (B.kb) ctx.big = B.kb; const V = U.map(m => (m.a.kr[1] + m.a.kr[2]) * (m.hurt ? .45 : 1)), W = V.reduce((a, b) => a + b, 0) || 1; U.forEach((m, i) => { m.k += B.kill * V[i] / W; }); { let r = rand() * W, i = 0; while ((r -= V[i]) > 0 && i < U.length - 1) i++; ctx.by = U[i].n; ctx.bg = U[i].g; } if (B.kb) { const b = [...U].sort((x, y) => y.a.hr[1] - x.a.hr[1])[0]; ctx.hb = b.n; ctx.hg = b.g; }
    if (!B.out) { const t = pickW({ part: 5, ammo: 3, wood: 1, food: 1 }), kg = 3 + rand() * 2; if (bag() >= kg) { cargo += kg; g.items.push(t); ctx.pick = t; } }
    let h = 0; const md = U.some(m => m.job === 'med'), wn = B.w / U.length; for (const m of U) if (rand() < (1 - Math.exp(-(wn * (1 - (m.tough || 0)) + .008))) * (1 - (sk.squad || 0))) { if (med && (m.hurt || rand() < (md ? .75 : .45))) { med--; ctx.band = m.n; } else { m.hurt++; h++; ctx.hurt = m.n; } } g.hurt += h; ctx.o = B.out; ctx.left = B.left; return B; };
  const flee = B => { const r = .6 - .4 * B.left; // 突围：丢东西；再糟有鼠走散
    const drop = cl(.65 - .08 * bond - r * .3, .1, .8) * (1 - (sk.rear || 0)); g.items = g.items.filter(() => rand() > drop); if (L.trade) g.keep = (g.keep ?? 1) * (1 - drop); const lost = !g.lost && up().length > 1 && !sk.nolost && r < .42 && rand() < .5 - .07 * bond; if (lost) { const u = up().filter(m => m.job !== 'lead' && !m.core); const m = u[(rand() * u.length) | 0]; if (m) { m.lost = 1; g.lost = m.n; } } g.end = lost ? 'lost' : 'break'; return { drop, lost: g.lost }; };
  // 只有真出发才留快照，编队时的几百次胜率估算不留。每一夜结束后，下一夜开始前记一次。
  const night = k => {
    if (track && g.turn === undefined) {
      (g.progress ||= []).push({ food, ammo, med, cargo, hunger, flare, kill: g.kill, spots: g.spots, who: g.who,
        items: g.items.slice(), big: g.big?.slice(), members: q.map(m => [m.hurt, m.k]) });
    }
    g.nights++; const u = up().length; const eat = u * (1 - (sk.eat || 0)); if (food >= eat) food -= eat; else { food = 0; hunger++; say('hungry', { h: hunger }); } if (P.kit.tent && k === 'camp') for (const m of up()) if (m.hurt && rand() < .4) { m.hurt = 0; say('rest', { who: m.n }); } };
  const walk = (back, left = legs(L, P.cart, know, back, sk.cut)) => {
    while(left>.05){
      left--;night('road');
      if(rand()<(.17+.16*L.risk*(1+(back?.25:0)))*(1-(sk.road||0))*(P.kit.rope?.85:1)){
        const c={back};
        if(rand()<quiet()+.08){say('sneak',c);continue}
        const escort=back&&!g.escorted&&!g.find?.again&&g.find?.id;
        if(escort==='ju87'){
          g.escorted=true;
          say('path',{text:'飞行员拉住了'+up()[0].n+(riding(P.pl,g.nights,1,sk.rail&&[g.outbound,g.turn])?'。「前面那段铁轨上全是丧尸，我从天上看得清楚。先别开车，等我说走再走。」':'。「公路上全是丧尸，我从天上看得清楚。沿灌渠走。」')+'果然一路都没碰上。'});
          continue;
        }
        const B=fight('road',0,c);
        if(B.out&&(escort==='m101'||escort==='d30')){
          g.escorted=true;
          say('screen',c);
        }else if(B.out){
          Object.assign(c,flee(B));say('rout',c);if(!back)return false;
        }else say('road',c);
        if(c.gunship)flightCall(g,c,q);
      }
      if(!back&&(hunger||up().filter(m=>m.hurt).length>=S.hurt)){
        say('turn',{why:hunger?'food':'hurt'});return false;
      }
    }
    return true;
  };
  const stop = back => { const u = up(), h = u.filter(m => m.hurt).length; if (h >= S.hurt || h >= u.length * .75) return 'hurt'; if (ammo / am0 < S.ammo && P.kit.ammo) return 'ammo'; if (food < u.length * legs(L, P.cart, know, 1, sk.cut) && (P.spirit || 'plan') !== 'push') return 'food'; if (bag() < 2) return 'full'; return ''; };
  if (recall) {
    const { state, log, now } = recall;
    ({ food, ammo, med, cargo, hunger, flare } = state);
    Object.assign(g, { nights: now, end: 'recall', log, kill: state.kill, spots: state.spots, who: state.who,
      items: state.items.slice(), big: state.big?.slice() });
    q.forEach((m, i) => { [m.hurt, m.k] = state.members[i]; });
    if (L.trade) { g.deal = +log.some(e => e.k === 'deal'); g.keep = log.reduce((a, e) => e.k === 'rout' ? a * (1 - e.drop) : a, 1); }
    say('recall', {});
  } else if (L.trade) {
    // 贸易站：到了就成交，在桥底下过一夜（坐火车的当天往回走）
    if (walk(0)) { say('arrive', {}); g.deal = 1; say('deal', P.deal || {}); seek(g, P); seek(g, P); for (let s = 1; s < P.stay; s++) { night('camp'); say('camp', {}); seek(g, P); } } else if (g.end === 'ok') g.end = 'early';
  } else if (walk(0)) { say('arrive', {}); let noise = 0, bad = 0; out: for (let s = 0; s < P.stay; s++) { for (let k = 0; k < 3; k++) {
    const c = { spot: g.spots, d: 0 }; noise += .1 + .02 * n + C.noi * .12; if (rand() > quiet() - noise * .22) { const B = fight('in', noise, c); if (B.out === 'rout') { Object.assign(c, flee(B)); say('rout', c); break out; } c.fight = 1; if (B.out) { say('push', c); const w = ++bad > 1 && P.spirit !== 'push' ? 'hard' : stop(); if (w) { g.end = 'early'; g.why = w; say('leave', { why: w }); break out; } continue; } noise += .18; } else c.quiet = 1;
    g.spots++; const eng = up().some(m => m.job === 'eng'), lk = L.lock ? (P.kit.pick || eng ? 1 : .35) : 1, want = .7 + .4 * up().length + .05 * sc() + (eng ? .5 : 0) + (sk.climb ? .5 : 0) + rand() * .8 - .4, times = Math.floor(want + rand()), loot = []; for (let i = 0; i < times; i++) { const t = pickW(L.w), kg = 3 + rand() * 4; if (bag() < kg) break; cargo += kg; loot.push(t); g.items.push(t); } if (!P.auto && rand() < BIG * lk * (P.bm ?? 1)) { const t = pickW(L.w), kg = 24 + rand() * 14; while (bag() < kg && g.items.some(i => typeof i === 'string')) { g.items.splice(g.items.findIndex(i => typeof i === 'string'), 1); cargo -= 5; } const v = Math.min(kg, bag()); if (v > 6) { cargo += v; c.hoard = t; (g.big ||= []).push([t, v / 31 * (.85 + rand() * .3)]); } } const hp = .06 * L.hv * lk * (1 + .35 * k * .5) * (P.m || 1); if (!P.auto && rand() < hp) { const t = pickW({ broke: 62, whole: 20, bp: 18 }), up1 = P.jump && L.risk > 1.5 && rand() < P.jump, it = { t, of: L.of === 'any' ? ['hmg', 'aa', 'art', 'sup'][(rand() * 4) | 0] : L.of, up: up1 ? 1 : 0 }, kg = t === 'bp' ? .5 : it.of === 'light' ? 5 : 28; if (bag() >= kg) { cargo += kg; g.items.push(it); c.hv = it; } else { c.miss = it; } } if (!P.auto && rand() < L.who * .33) { g.who++; c.who = 1; } c.loot = loot; if (c.quiet && !loot.length && !c.hv && !c.hoard) c.none = 1; say('search', c); seek(g, P); const w = stop(); if (w) { if (w === 'full') { g.why = w; say('leave', { why: w }); break out; } g.end = 'early'; g.why = w; say('leave', { why: w }); break out; } }
    if (s < P.stay - 1) { night('camp'); if (!sk.guard && rand() < .16 * L.risk) { const c = {}; const B = fight('raid', 0, c); if (B.out) { Object.assign(c, flee(B)); say('rout', c); break out; } say('raid', c); } } } }
  else g.end = g.end === 'ok' ? 'early' : g.end;
  if (track || recall) {
    g.turn = g.nights;
    g.outbound = legs(L, P.cart, know, 0, sk.cut);
    g.era = P.era;
  }
  if(track&&!recall)departSite(g,P,q);
  // 掉头回家总得说一声。提前撤的、半路折返的前面写过了
  if (!recall && !['leave', 'turn'].includes(g.log.findLast(e => e.k !== 'path' && e.k !== 'trace')?.k)) say('leave', { why: g.end === 'break' || g.end === 'lost' ? 'rout' : L.trade ? 'deal' : 'done' });
  if (recall && !recall.now) night('road'); // 出发当天掉头，下一次天亮到家
  else walk(1, recall?.steps);
  if(track && !recall)fieldStop(g,P);
  for (const i of g.items) if (typeof i === 'string') g.got[i] = (g.got[i] || 0) + 1; else g.hv.push(i); if (hunger > 2 && g.end === 'ok') g.end = 'early'; if (L.trade) { /* 做成了就是成了 */ } else if (g.end === 'ok' && g.spots < P.stay * 1.5 && g.why !== 'full') g.end = 'early'; else if (g.end === 'early' && g.spots >= P.stay * 1.5) g.end = 'ok'; g.left = { food, ammo: Math.round(ammo / KIT.ammo.kg * 10) / 10, med }; g.bad = q.filter(m => m.hurt).map(m => [m.n, m.hurt]); g.team = q.map(({ a, p, tr, ...m }) => m); return g;
}
// 自动装包：口粮按来回加待的夜数；弹药照这队的枪在那儿打一仗费多少公斤、大概打几仗，多带四成；装不下就少待一夜
const fights = (Q, P, st) => { const L = PLACE[P.pl], q = quietOf(Q, P); return [(legs(L, P.cart, 0, 0,P.sk?.cut) + legs(L, P.cart, 0, 1,P.sk?.cut)) * (.17 + .18 * L.risk) * (.92 - q), L.trade ? 0 : st * 3 * (1.12 - q) + (st - 1) * .16 * L.risk]; };
export const useOf = (Q, P, st = P.stay) => { const L = PLACE[P.pl], M = Q.map(m => ({ a: m.a, p: m.p, w: vigor(m, P) })), [r, n] = fights(Q, P, st), u = wh => battle(M, { ...foeAt(L, wh, 1.1, .4), big: Math.round(L.big), cap: 1e9 }).am; return r * u('road') + n * u('in'); };
export const autoPack = (Q, pl, stay, cart = 'none', have = {}, o = {}) => { const L = PLACE[pl], n = Q.length; for (let st = stay; ; st--) { const P = { ...o, pl, stay: st, cart, kit: {} }, k = P.kit = { food: Math.ceil(n * (legs(L, cart, 0, 0,o.sk?.cut) + legs(L, cart, 0, 1,o.sk?.cut) + st - 1 + .4)), med: 1 + (n >> 2) }; k.ammo = Math.max(1, Math.min(Math.ceil(useOf(Q, P) * 1.4 / KIT.ammo.kg), Math.floor((room(Q, P) - load(Q, P)) * .5 / KIT.ammo.kg))); if (L.lock && (o.know ?? 1) && !Q.some(m => m.job === 'eng')) k.pick = 1; if (have.flare && L.d > 3) k.flare = 1; if (have.boom && L.risk > 1.5) k.boom = 1; if (st <= 1 || room(Q, P) - load(Q, P) > n * 3) return { pl, stay: st, cart, kit: k }; } };

// 越远的地方剩得越多：一包按远近加
export const farK = L => 1 + .25 * (L.d - 1);
// 东西值多少：越难弄的越值，找着装备另算
const WORTH = { steel: 2.2, meat: 1.6, spice: 2,
  wood: 1, food: 1, seed: 1.2, part: 1.5, fuel: 1.5, ammo: 1.3, shell: 2, med: 1.8, build: 1.6, book: 2.4 };
const worth = (g, L) => Object.entries(g.got).reduce((a, [k, n]) => a + n * WORTH[k], 0) * farK(L) + g.hv.length * (8 + 9 * L.risk);
export const guess = (Q, P, N = 160) => { let rk = 0; const o = { rich: 0, ok: 0, early: 0, break: 0, lost: 0, hurt: 0, nights: 0, got: {} }; for (let i = 0; i < N; i++) { const g = trip(Q, P); o[g.end]++; if (g.end === 'ok' || g.end === 'early') { rk++; o.rich += worth(g, PLACE[P.pl]); } o.hurt += g.bad.length; o.nights += g.nights; for (const k in g.got) o.got[k] = (o.got[k] || 0) + g.got[k]; } for (const k of ['ok', 'early', 'break', 'lost', 'hurt', 'nights']) o[k] /= N; for (const k in o.got) o.got[k] /= N; o.rich = o.rich / (rk || 1) * (1 + (P.sk?.loot || 0)); return o; };
export const SURE = ['凶多吉少', '很危险', '有风险', '比较稳', '把握很大'], RICH = ['微薄', '一般', '丰厚', '非常丰厚'];
export const sureOf = o => { const v = o.ok + o.early * .5; return v > .86 ? 4 : v > .7 ? 3 : v > .5 ? 2 : v > .28 ? 1 : 0; }, // 收获看整趟带回来多少，不除以人数（12-27 她：“拉多食物, 携带重量也多, 还是微薄”）；cap 是这时候一队最多几只，队伍越大门槛跟着抬
richOf = (o, cap) => { const v = o.rich / Math.sqrt(Math.max(4, cap) / 4); return v > 26 ? 3 : v > 14 ? 2 : v > 7 ? 1 : 0; };
// 一包东西是多少材料：越往后越多。普通的只是零碎（12-27 她一趟带回 255 份口粮：“如果只是普通战利品, 那应该对战利品也分级…如果特别容易拿到一下拿到大笔物资就会稀释掉营地和其他东西的作用”）：营地自己能出的压得低，只有外面才有的（药、种子、汽油、资料、建材）高一点
// BQ 是撞见的大批物资，一次搬回一大笔，跟翻到武器一样少见。改了跑 node tools/haul.mjs 存档
const QT = { steel: 1.1, meat: 2.2, spice: 1.6, wood: 5, food: 2.6, part: 3.6, ammo: 22, shell: 4, med: 1, seed: 2, fuel: 2.2, book: 1.5, build: 5 };
const BQ = { steel: 16, meat: 60, spice: 40, wood: 110, food: 105, part: 62, ammo: 420, shell: 48, med: 11, seed: 30, fuel: 26, book: 12, build: 62 };
const qtK = h => 1 + .075 * h;
const BIG = .011, bigK = n => cl(.15 + .11 * n, .15, 2);        // 搜一处撞见的几率；离上回几趟了：刚拿过的很难再有，太久没有慢慢变大
export const bigOf = (G, L, h, loot = 0) => (G.big || []).map(([q, u]) => [q, Math.round(BQ[q] * u * qtK(h) * farK(L) * (1 + loot))]);
export const haulOf = (G, L, h, loot = 0, st = 1, part = 1) => {
  const o = {};
  for (const q in G.got) {
    if (G.got[q] > 0) o[q] = Math.max(1, Math.round(G.got[q] * QT[q] * qtK(h) * farK(L) * (1 + loot) * (.25 + .75 * st) * part * (part < 1 && (q === 'meat' || q === 'spice') ? .5 : 1)));
  }
  return o;
};
const FULL = 20;        // 搜空了多少夜才又有东西
export const CARTS = { none: {}, hand: { c: { wood: 40, part: 10 } }, mule: { eat: 3 }, truck: { fuel: 5 } }, KITC = { food: { food: 1 }, ammo: { ammo: 24 }, med: { med: 1 }, tent: { wood: 12 }, pick: { part: 3 }, rope: { wood: 4 }, flare: { part: 4 }, boom: { part: 5, fuel: 1 } }, KEEP = ['tent', 'pick', 'rope'];
// 定节奏的那串重武器各排在第几小时（河湾十二级，往后每个据点接着排）；TT[i+1] 是第 i 级该拿齐的钟点
const TT = TIER.map(t => t[0]).concat([HOURS]), VAL = { broke: .4, whole: .7, bp: 1 }, JP = .04, TID = TIER.map(t => t[1]);
// 只调整超前装备进入候选的机会，不改变原有搜获率。越靠后的型号恢复越晚。
const FREE_LEAD = .45, MAX_LEAD = 2;
export function clueHint(s) {
  const id = TID[s.tierCur()];
  return id && s.findLead(id) <= FREE_LEAD ? id : null;
}
export function luckFactor(pool,lead) {
  if (lead<=FREE_LEAD) return 1;
  if (lead>MAX_LEAD) return 0;
  // 领先一阶从 40% 开始、两阶从 80% 开始。前段压低，临近满池时平滑接回原权重。
  const start=.4*lead;
  const t=clamp((pool-start)/(1-start))**2;
  return t*t*(3-2*t);
}
const eraOf = id => {
  const h=atOf(id);
  let i=0;
  while(i<TID.length-1 && h>=TT[i+1])i++;
  return i+clamp((h-TT[i])/(TT[i+1]-TT[i]));
};
const HV = Object.values(GG).filter(g => heavy(g.id)).map(g => g.id).concat(Object.keys(SUP)).filter(id => id !== 'gustav' && !TID.includes(id));        // 十二级以外的重武器、支援：补着给。维克斯的枪和图纸都在卡车上
const OFK = { tank: id => clsOf(id) === 'tank', hmg: id => clsOf(id) === 'hmg', aa: id => clsOf(id) === 'aa', art: id => clsOf(id) === 'mort', sup: id => !!SUP[id] };
export const Scout = {
  scoutInit() { this.sqs = [0, 1].map(i => ({ i, ids: [], st: 'home', pl: '', bond: 0, won: 0, n: 0, spirit: 'plan', cart: 'none', kit: null, stay: 2 })); this.kn = {}; this.stk = {}; this.exp = 0; this.luckSpentAt = -3; this.fieldCases = {}; this.clue = null; this.lostL = []; this.tripN = 0; this.lastG = null; this.cyc = 0; this.known1 = {}; this.newP = LOCAL ? [...LOCAL.start] : ['village', 'farm']; this.noSci = 0; },
  // 卡车拆回来就能派小队；有电台、有二十只鼠，能派第二支；鼠越多一队带得越多
  get sqMax() { return !this.bLv('radio') && !this.oldMap ? 0 : this.sqs[1]?.n > 0 || this.sqs[1]?.st !== 'home' || this.bLv('radio') && this.rats.length >= 20 ? 2 : 1; }, sqCap() { const n = this.rats.length; return n < 18 ? 4 : n < 28 ? 6 : 9; }, get placeN() { return this.newP.length + Object.keys(this.kn).length; }, cartOn(k) { return k === 'none' || (k === 'hand' ? this.bMax('shop') > 1 : k === 'mule' ? this.bLv('farm') > 2 : this.bMax('depot') > 3); },
  placeOn(k) { const b = PLACE[k].by; if (PLACE[k].trade) return this.sqMax > 0 && this.mk.on > 0; return this.sqMax > 0 && (!b || this.kn[b] > 0 || this.newP.includes(k)); }, nameP(k) { return this.kn[k] > 0 || PLACE[k]?.trade ? PLACE[k].n : '未知地点'; }, knowLv(k) { return Math.min(3, this.kn[k] >> 1 || (this.kn[k] ? 1 : 0)); }, stockOf(k) { return clamp(1 - (this.stk[k] || 0)); },
  // 队伍里一只是什么样：手里那把（架着重武器的算随身那把）、装的哪种弹，准头、换弹、爆头、伤不伤得着跟墙上同一套（rats.js 的 kOf）。a 是拿着它多能打，p 是弹打光了掏手枪
  member(r, u = heavy(this.gid(r)) ? r.side : r.gun) {
    const it = this.itm(u), id = it?.g || 'c96', c = clsOf(id), am = r.am && r.amg === id && this.amHas(id, r.am) ? r.am : 0, k = this.kOf(r, id, u);
    return { id: r.id, n: r.n, tr:r.tr, gun: c, g: id, am, lv: Math.max(1, this.lvOf(r, jobOf(id))), sc: this.lvOf(r, '侦察'), a: armOf(id, am, k, it, k.fx), p: armOf('c96', 0, this.kOf(r, 'c96', 0), null, k.fx), w: (this.tired(r) ? .85 : 1) * (.7 + .3 * r.hp / 100), tough: clamp(k.tough, 0, .7), kg: k.fx.kg || 0, core: r.core, job: r.job === '侦察' ? 'lead' : r.job === '医疗' ? 'med' : r.job === '工匠' || r.job === '爆破' ? 'eng' : '' };
  },
  // 这队去那儿缺什么，只给说法。顶得住几倍（fitOf）小于 1 算不够；弹药是带的够不够预计要打的
  weakOf(o) { const Q = this.teamOf(o.ids); if (!Q.length) return []; const P = this.tripP(o), L = PLACE[o.pl], [a, b, c] = fitOf(Q, P), use = useOf(Q, P) / KIT.ammo.kg, w = []; if (a < 1) w.push('野外火力不足'); if (b < 1 && !L.trade) w.push('室内火力不足'); if (!L.trade && c !== null && c < 1 && this.knowLv(o.pl) > 1) w.push('缺少反重型武器'); if (use > .3 && (o.kit.ammo || 0) < use) w.push('弹药不足'); if ((o.kit.food || 0) < Q.length * (legs(L, o.cart, 0, 0,P.sk.cut) + legs(L, o.cart, 0, 1,P.sk.cut) + o.stay - 1)) w.push('口粮不足'); if (quietOf(Q, P) < .36) w.push('动静太大'); if (L.lock && this.knowLv(o.pl) && !o.kit.pick && !Q.some(m => m.job === 'eng')) w.push('打不开上锁库房'); return w; },
  // 这把枪在这只手里、去那个地方有多合用：挑枪时排先后
  gunFit(r, u, pl) { const m = this.member(r, u), L = PLACE[pl], e = 1 - L.ar * (1 - m.a.ap); return ((m.a.kr[0] * (L.so > 85 ? .3 : .15) + m.a.kr[1] * .4 + m.a.kr[2] * (L.si < 16 ? .6 : .4)) * e + m.a.hr[1] * .004 * L.big) * (1 - m.a.kg / 80); },
  teamOf(ids) { return ids.map(id => this.ratOf(id)).filter(r => r && !r.hurt && !r.out).map(r => this.member(r)); },
  sqSk(ids) { const S = {}, L = [...ids.map(id => this.ratOf(id)), ...this.rats.filter(r => this.has(r, 'chief'))].filter(Boolean); for (const r of L) for (const k of ['road', 'climb', 'quiet', 'loot', 'eat', 'rear', 'map', 'save_', 'cut', 'guard', 'vault', 'nolost', 'squad']) { const v = this.has(r, k); if (v) S[k] = Math.max(S[k] || 0, v); } S.squad = this.topFx('医务室', 'squad');
    S.send = this.topFx('伙房', 'send');
    if (this.modOn('silence')) S.quiet = (S.quiet || 0) + .08;
    if (this.modOn('dispatch')) S.squad = 1 - (1 - S.squad) * .85;
    if (this.modOn('listen')) { S.road = 1 - (1 - (S.road || 0)) * .7; S.warning = .5; }
    if (this.modOn('freight')) S.loot = (S.loot || 0) + .15;
    if (this.modOn('beacon')) S.rear = 1 - (1 - (S.rear || 0)) * .6;
    if (this.modOn('survey')) S.map = Math.min(1, (S.map || 0) + .5);
    if (this.modOn('dried')) S.eat = 1 - (1 - (S.eat || 0)) * .85;
    if (this.seated('前哨').length) S.cut = (S.cut || 0) + 1;
    if (L.some(r => ids.includes(r.id) && this.has(r, 'scov'))) { S.squad = 1 - (1 - S.squad) * .85; S.rear = 1 - (1 - (S.rear || 0)) * .75; }
    // 预订的是整趟联络权，不能从第二支队的界面猜到第一支队将来会遇险。
    const air=Object.keys(this.relays.cover||{}).find(id=>!this.sqs.some(q=>q.st==='out'&&q.departure?.airCover===id));
    if(air)S.airCover=air;
    return Object.assign(S,fieldTeam(this,ids)); },
  get foodKg() { return KIT.food.kg * (this.bLv('smoke') ? .7 : 1) * (1 - this.topFx('伙房', 'dry')); },
  tripP(o) { return { foodKg: o.st === 'out' ? o.foodKg ?? KIT.food.kg : this.foodKg, pl: o.pl, stay: o.stay, kit: o.kit, cart: o.cart, spirit: o.spirit, bond: Math.min(4, this.sqs[o.i || 0].bond / 5 | 0), know: this.knowLv(o.pl), cargo: !o.bk ? 0 : o.st === 'out' ? o.bk.kg || 0 : this.bkSum(o.bk).kg, era: 1, sk: o.st === 'out' && o.departure ? o.departure : this.expeditionSkills(o.ids,o.pl) }; },
  packFor(ids, pl, cart = 'none', stay) { const Q = this.teamOf(ids), L = PLACE[pl]; if (L.trade) stay = this.freightKg(pl) ? 1 : 2; if (!Q.length) return { pl, stay: 1, kit: { food: 0 }, cart }; const P = autoPack(Q, pl, stay ?? (L.d === 1 ? 1 : L.d < 4 ? 2 : 3), cart, { flare: this.res.part > 40, boom: this.res.fuel > (CARTS[cart].fuel || 0) && this.res.part > 60 }, { sk: this.expeditionSkills(ids,pl), know: this.knowLv(pl), foodKg: this.foodKg }), K = P.kit; for (const k in K) for (const q in KITC[k]) { const u = this.kitCost({ [k]: 1 })[q] || 1, m = Math.floor(this.amountOf(q) * (q === 'ammo' ? .7 : 1) / u); if (K[k] > m) K[k] = Math.max(0, m); if (!K[k]) delete K[k]; } if (L.trade) P.stay = stay; return P; },
  tripCost(o) {
    const cost = this.kitCost(o.kit), fuel = CARTS[o.cart || 'none'].fuel;
    if (fuel) cost.fuel = (cost.fuel || 0) + fuel;
    return cost;
  },
  kitCost(kit) { const c = {}; for (const k in kit) for (const q in KITC[k]) c[q] = (c[q] || 0) + KITC[k][q] * kit[k] * (q === 'ammo' ? 1 + this.hourN * .02 : 1); for (const q in c) c[q] = Math.ceil(c[q]); return c; },
  // 自动编队：歇着的、探索队的里头挑老手，带一个侦察；点了“自动配置”才把库里合适的轻武器分下去：照要去的地方，一只一只挑能让全队打得最快的（缺什么补什么，背太重的往后排），弹种也挑好
  sqAuto(n = this.sqCap(), gear = this.auto.gear, pl = here('market')) {
    const L = this.rats.filter(r => !r.hurt && !r.out && !r.rt && !r.lock && (r.at === '探索队' || r.at === '休息') && r.hp > 45 && r.en > 20), v = r => Math.max(this.lvOf(r, '步兵'), this.lvOf(r, '爆破'), this.lvOf(r, '狙击')) + (r.at === '探索队' ? 1.5 : 0) + r.hp / 100, sc = [...L].sort((a, b) => this.lvOf(b, '侦察') - this.lvOf(a, '侦察'))[0], Q = [...new Set([sc, ...L.sort((a, b) => v(b) - v(a))].filter(Boolean))].slice(0, n);
    if (gear && Q.length) { const L = PLACE[pl], pool = this.freeIt(q => !heavy(q.g) && clsOf(q.g) !== 'fire' && clsOf(q.g) !== 'pistol').concat(Q.map(r => this.itm(r.gun)).filter(it => it && !heavy(it.g))); for (const r of Q) if (!heavy(this.gid(r))) r.gun = 0;
      // 每把都拿去那个地方试打一遍：还没轮到的先算拿手枪，屋里、路上各顶得住几倍，照各要打几仗加权；太重的往后排
      const M = Q.map(r => this.member(r)), W = pl => { const [r, n] = fights(M, { pl, cart: 'none', kit: {} }, L.d < 4 ? 2 : 3); return r / (r + n + .01); }, wr = W(pl), val = i => { const T = M.map((m, k) => ({ a: k > i && !m.set ? m.p : m.a, p: m.p, w: m.w })), o = foeAt(L, 'road', 1), n = foeAt(L, 'in', 1, .5), c = v => Math.min(v, 6) ** .7; return (wr * c(margin(T, { ...o, big: 0 }, 0, 7)) + (1 - wr) * c(margin(T, { ...n, big: 0 }, 0, 7)) + (L.big > .3 ? .5 * c(margin(T, { ...n, d: L.si + 25, big: Math.max(1, L.big) }, 1, 7)) : 0)) * (1 - M[i].a.kg / 90); };
      Q.forEach((r, i) => { if (heavy(this.gid(r))) M[i].set = 1; }); Q.forEach((r, i) => { if (M[i].set) return; let b = null; const seen = new Set(), a0 = M[i].a; for (const it of [...pool].sort((x, y) => y.q - x.q || y.hp - x.hp)) { if (seen.has(it.g)) continue; seen.add(it.g); const k = this.kOf(r, it.g, it.u); for (let j = 0; j < GG[it.g].ammo.length; j++) if (this.amHas(it.g, j)) { M[i].a = armOf(it.g, j, k, it, k.fx); const v = val(i); if (!b || v > b[0]) b = [v, it, j, M[i].a]; } } M[i].a = b ? b[3] : a0; if (!b) return; const it = b[1]; r.gun = it.u; r.am = b[2]; r.amg = it.g; pool.splice(pool.indexOf(it), 1); }); this.sync(); }
    return Q.map(r => r.id);
  },
  leaveWhy(o) { const Q = this.teamOf(o.ids); if (this.phase === 'lost') return '无法出发'; if (!Number.isInteger(o.i) || o.i < 0 || o.i >= this.sqMax) return this.sqMax ? '小队未解锁' : '需要电台'; if (this.sqs[o.i].st !== 'home') return '小队在外'; if (!Q.length) return '至少 1 只鼠鼠'; if (Q.length > this.sqCap()) return `最多 ${this.sqCap()} 只`; if (!this.placeOn(o.pl)) return '未发现'; const td = this.tideShut(PLACE[o.pl].low); if (td) return td; if (!this.cartOn(o.cart || 'none')) return '未解锁'; const cost = this.tripCost(o); if (cost.fuel > this.res.fuel) return '汽油不足'; const bk = PLACE[o.pl].trade && (this.bkWhy(o.bk || { sell: {}, buy: {} })); if (bk) return bk; if (load(Q, o, this.foodKg) + this.tripP(o).cargo > room(Q, this.tripP(o))) return '超重'; return this.can(cost) ? '' : this.lackOf(cost) === 'food' ? '口粮不足' : '物资不足'; },
  // 出发：整趟当场算好，存着，每过一夜亮一夜
  leave(o) {
    const w = this.leaveWhy(o); if (w) return w; const S = this.sqs[o.i], Q = this.teamOf(o.ids), P = this.tripP(o), L = PLACE[o.pl], cur = this.tierCur(), T = this.tierT(), gt = this.gtN;
    const { food = 0, ...cost } = this.tripCost(o);
    this.pay(cost);
    // 召回会重新推演返程，装包时的清单与重量留在队伍上。
    S.provisions = this.packFood(food);
    S.foodKg = P.foodKg; S.departure = { ...P.sk }; delete S.bk; if (L.trade) { this.tradeLoad(S, o.bk); const b = S.bk; P.cargo = b.kg; P.deal = { s: b.sold, b: b.bought, g: b.gain, p: b.spend, ...b.it && { it: [b.it.t, b.it.id], ip: b.it.p }, r: ['mill', 'port', 'dam'].map(w => this.relLv(w)) }; }
    if (o.auto) P.auto = 1; else P.offer = fieldOffer(this,P,L.risk);
    P.era = cl(Math.exp((rand() + rand() + rand() - 1.5) * .6), .6, 1.75); P.m = cl(Math.exp(2.2 * (Math.min(this.exp, this.tierX()) - gt + .1)), .1, 7) * (P.sk.vault ? 1.25 : 1); P.jump = JP; P.bm = bigK(this.bigN ?? 6); P.cyc = this.cyc; P.seek = seekers(this, o.pl); const G = trip(Q, P, true); if (L.of !== 'light' && !o.auto) this.exp += Math.min(.38, .4 * Math.max(0, this.tierX() + .5 - this.exp));
    Object.assign(S, { st: 'out', res: o.auto ? S.res : null, halt: '', ids: Q.map(m => m.id), pl: o.pl, cart: o.cart, spirit: o.spirit, stay: o.stay, kit: o.kit, c0: this.cyc, t0: this.cycK, G, seen: 0, items: Q.map(m => this.ratOf(m.id).gun) }); for (const m of Q) { const r = this.ratOf(m.id); if (heavy(this.gid(r))) { r.gun = r.side; r.side = 0; } r.at = '探索队'; r.bk = ''; r.out = 1; } this.tripN++; this.sync(); this.emit('leave', { i: o.i, pl: o.pl, auto: o.auto }); return '';
  },
  sqNow(S) { return Math.min(S.G?.nights || 0, this.cyc - S.c0); }, sqLog(S) { return S.G ? S.G.log.filter(l => l.night <= this.sqNow(S)) : []; },
  // 旧存档没有逐夜快照，按已显示的战报恢复收获和伤势。耗弹没有逐夜记录，按已走夜数折算。
  oldProgress(S, log, now, P) {
    const G = S.G, kit = S.kit, members = G.team.map(() => [0, 0]), items = [];
    let kill = 0, spots = 0, who = 0, big = 0, med = kit.med || 0, flare = kit.flare || 0;
    for (const e of log) {
      if (e.pick) items.push(e.pick);
      if (e.k === 'search') {
        spots++; items.push(...(e.loot || []));
        if (e.hv) items.push(e.hv);
        if (typeof e.big === 'string' || e.hoard) big++;
        if (e.who === 1) who++;
      }
      if (e.flare) flare--;
      if (e.band) med--;
      kill += e.kill || 0;
      G.team.forEach((m, i) => {
        if (m.n === e.hurt) members[i][0]++;
        if (e.k === 'rest' && m.n === e.who) members[i][0] = 0;
        members[i][1] += (e.kill || 0) / members.length;
      });
    }
    const food = Math.max(0, (kit.food || 0) - now * members.length * (1 - (P.sk.eat || 0)));
    const ammo = ((kit.ammo || 0) * (1 - now / G.nights) + G.left.ammo * now / G.nights) * KIT.ammo.kg;
    return { food, ammo, med, flare, hunger: log.filter(e => e.k === 'hungry').length, members, kill, spots, who,
      items, big: G.big?.slice(0, big), cargo: items.reduce((w, it) => w + (typeof it === 'string' || it.of === 'light' ? 5 : it.t === 'bp' ? .5 : 28), big * 31) };
  },
  // 这一昼夜过了几成：白天占前一半，夜里占后一半，到点还没打完就越走越慢。天亮、失守那几秒 pt 从头数，得接着夜里打到的地方走完，不然地图上的小队会退回半程
  get cycK() {
    if (this.phase === 'day') return .5 * cl(this.pt / this.dayLen, 0, 1);
    const over = this.phase !== 'night', x = !over ? this.pt / this.plan.T : this.nightAt == null ? 9 : (this.t - this.pt - this.nightAt) / this.plan.T;
    const k = .5 + .5 * (x < .85 ? x : 1 - .15 * Math.exp((.85 - x) / .15));
    return over ? k + (1 - k) * cl(this.pt / 6.5, 0, 1) : k;
  },
  // 小队离营地有几成路（1 是目的地）。从出发那一刻起步；半路召回的从掉头那儿往回走
  sqAt(S) {
    const { now, outbound, turn, returning } = this.sqRoute(S), G = S.G, t0 = S.t0 || 0, c = now + this.cycK, out = v => cl((v - t0) / Math.max(.02, outbound - t0), 0, 1);
    if (!returning) return out(c);
    const [from, u] = G.back || [turn, out(turn)];
    return u * cl((G.nights - c) / Math.max(.02, G.nights - from), 0, 1);
  },
  // 读档、离线回来都从早上开始，当天出发、当天掉头的跟着从早上算
  sqMorning() {
    for (const S of this.sqs) if (S.st === 'out' && S.G) {
      const now = this.sqNow(S);
      if (!now) S.t0 = 0;
      if (S.G.back) S.G.back[0] = Math.min(S.G.back[0], now);
    }
  },
  sqRoute(S) {
    const G = S.G, now = this.sqNow(S);
    const oldLeg = back => legs(PLACE[S.pl], S.cart, this.knowLv(S.pl), back, this.sqSk(S.ids).cut);
    const outbound = G.outbound ?? G.log.find(e => e.k === 'arrive')?.night ?? oldLeg(0);
    const turn = G.turn ?? Math.max(1, G.nights - oldLeg(1));
    const steps = Math.max(1, Math.ceil(Math.min(1, now / outbound) * (G.nights - turn)));
    return { now, outbound, turn, steps, returning: now >= turn, left: G.nights - now };
  },
  recall(i) {
    const S = this.sqs[i];
    if (S?.st !== 'out' || !S.G) return false;
    const { now, returning, steps } = this.sqRoute(S);
    if (returning) return false;
    const back = [now + this.cycK, this.sqAt(S)];
    const P = this.tripP(S), log = this.sqLog(S), Q = S.ids.map(id => this.member(this.ratOf(id)));
    P.era = S.G.era ?? 1; P.auto = S.G.auto; S.auto = 0;        // 玩家叫回来的，就不自己再走了
    const state = S.G.progress?.[now] || this.oldProgress(S, log, now, P);
    const met = S.G.met?.filter(m => m.night <= now);
    S.G = trip(Q, P, false, { now, steps, log, state });
    if (met) S.G.met = met;
    S.G.back = back;
    this.emit('recall', { i });
    return true;
  },
  tierCur() { const i = TID.findIndex((id, k) => k && !this.know(id)); return i < 0 ? TID.length : i; }, tierT() { const h = this.hourN; let i = 0; while (i < TID.length - 1 && h >= TT[i + 1]) i++; return i; },
  // 按钟点该走到第几级（带小数）。小队翻到的机会跟着它收放：落后了慢慢加大，超前了就少，可是得真的往险地跑才算（exp 是一趟一趟跑出来的，一趟最多追三分之一级，光在近处转、光靠研究不涨）
  get gtN() { return TID.slice(1).reduce((a, id) => a + Math.min(1, this.know(id) ? 1 : this.frag[id] || 0), 0); },
  tierX() { const T = this.tierT(); return T + clamp((this.hourN - TT[T]) / (TT[T + 1] - TT[T])); },
  // 全营共用一次明显超前的机会。随守夜进度恢复，驻守、重载或多队同时回营不能攒出连跳。
  luckPool() { return clamp((this.tierX()-this.luckSpentAt)/2.4); },
  clueAt() {
    const c = this.clue;
    if (!c) return '';
    // 线索出现前已有的同款装备不算新收获。
    if (!this.know(c.id) && !this.inv.some(it => it.g === c.id && it.u > c.u)) return c.pl;
    this.clue = null;
    return '';
  },
  tierId() { const i = this.tierCur(); return TID[i] || ''; },
  findLead(id) { return eraOf(id)-this.tierX(); },
  canFind(id,special=false,roll=0) {
    if (!id || id==='gustav')return false;
    if (id==='stokes')return true;
    const lead=this.findLead(id);
    return lead<=(special?MAX_LEAD:1.45) && roll<luckFactor(this.luckPool(),lead);
  },
  claimFind(id) {
    if(id && id!=='stokes' && this.findLead(id)>FREE_LEAD)this.luckSpentAt=this.tierX();
    return id;
  },
  hvPick(it) {
    const T=this.tierT(),h=this.hourN,i=this.tierCur(),next=TID[i];
    // 返营时一件战利品只掷一次。特例、主线和候选表共用结果，避免型号越多越容易连跳。
    const pool=this.luckPool(), roll=pool>0 && pool<1 ? rand() : 0;
    if(it.up && this.canFind(TID[i+1],true,roll))return this.claimFind(TID[i+1]);
    const eligible=this.canFind(next,false,roll)&&(next==='stokes'||this.findLead(next)<=FREE_LEAD||
      rand()<.38*Math.exp(-2*(this.findLead(next)-FREE_LEAD)));
    if(!it.x && eligible && (i<=T+1 || rand()>=.7))return this.claimFind(next);
    // 一箱普通装备只判一次是否混有后续支援，避免武器表越长越容易凑齐全套。
    // 原重武器进度线上的喀秋莎和 A-10 仍按上面的判定获得。
    const bonus=rand()<(it.of==='sup'?.12:.05);
    const F=HV.filter(id=>(!FINDS[id]||bonus)&&!this.know(id)&&this.canFind(id,false,roll)).map(id=>[
      Math.exp(-Math.max(0,atOf(id)-h*1.04-1)/(1+.08*h))*(OFK[it.of]?.(id)?2:1),id
    ]);
    const W=F.reduce((a,q)=>a+q[0],0);
    if(it.x && (!W || rand()>W))return '';
    if(W>0 && F.length) {
      const first=!Object.keys(this.sup).length && F.filter(q=>SUP[q[1]]).sort((a,b)=>b[0]-a[0])[0];
      if(first && rand()<first[0])return this.claimFind(first[1]);
      let r=rand()*W;
      for(const [weight,id] of F)if((r-=weight)<=0)return this.claimFind(id);
    }
    if(eligible)return this.claimFind(next);
    const light=this.rarePick(); if(light)return light;        // 只剩重复的可拿，先看有没有稀有的轻武器
    const known=[...HV,...TID].filter(id=>this.know(id)&&this.findLead(id)<=FREE_LEAD).sort((a,b)=>atOf(b)-atOf(a));
    return known[Math.floor(rand()*Math.min(4,known.length))] || 'stokes';
  },
  // 每型号首次带回实物附少量配套弹药。只把仓库实际收到的数量写入战报。
  fieldSupply(id,got) {
    if(!BATTERY[id] || this.fieldCases[id])return;
    this.fieldCases[id]=1;
    const k=shellGun(id)?'shell':'ammo';
    const n=this.add1(k,Math.ceil(BATTERY[id][1]*1.5));
    if(n>0)got[k]=(got[k]||0)+n;
  },
  ltPick() { const c = this.hourN * 1.12 + .6, A = Object.values(GG).filter(g => !heavy(g.id) && g.id !== 'c96' && !g.bp), N = A.filter(g => atOf(g.id) <= c).sort((a, b) => atOf(b.id) - atOf(a.id)).slice(0, 4), L = [...N.map(g => [1, g]), ...A.filter(g => atOf(g.id) > c).map(g => [.5 * Math.exp((c - atOf(g.id)) / (.4 + .1 * this.hourN)), g])]; let r = rand() * L.reduce((a, q) => a + q[0], 0); for (const q of L) if ((r -= q[0]) <= 0) return q[1].id; return 'gew98'; },
  // 稀有的轻武器（RARE 里不用架的那八把）：不占重武器的份，多翻出来的那件落了空、重武器只剩重复的，或者翻到一把普通轻武器的时候才轮到。没到钟点几率低（早太多的碰不上，免得跳级），到了正常，拖得越久越高，拿齐图纸为止
  rarePick() { const L = RARE.filter(id => !heavy(id) && !this.know(id)).map(id => [clamp(.2 * Math.exp((this.hourN - atOf(id)) / 7) - .02, 0, .5), id]), W = L.reduce((a, q) => a + q[0], 0), u = rand(); if (u > Math.min(W, .7)) return ''; let r = u / Math.min(W, .7) * W; for (const q of L) if ((r -= q[0]) <= 0) return q[1]; return ''; },
  // 回来了：材料进库、武器进库、谁伤了、谁走散了、带没带人回来
  home(S) {
    if (S.st !== 'out' || !S.G) return;
    const G = S.G, L = PLACE[S.pl], sk = S.departure || this.sqSk(S.ids);
    const returned = G.end === 'break' || G.end === 'lost' ? {} : this.unpackFood(S.provisions, G.left.food);
    delete S.provisions; delete S.foodKg;
    // 普通和大批收获共用同一份食材仓容，只报实际放下的数量。
    const deposit = (q, n) => {
      if (q !== 'meat' && q !== 'spice') return this.add1(q, n);
      const before = this.larder[q] || 0;
      this.larIn(q, n);
      return this.larder[q] - before;
    };
    const got = haulOf(G, L, this.hourN, sk.loot || 0, this.stockOf(S.pl), G.auto ? AUTO_HAUL : 1); for (const q in got) {
      got[q] = deposit(q, got[q]);
      if (!got[q]) delete got[q];
    }
    const big = G.end === 'lost' ? [] : bigOf(G, L, this.hourN, sk.loot || 0)
      .map(([q, n]) => [q, deposit(q, n)]).filter(([, n]) => n > 0);
    const trade = L.trade ? this.tradeHome(S, G) : null; if (!G.auto && !L.trade) this.bigN = big.length ? 0 : (this.bigN ?? 6) + 1; for (const q of KEEP) if (S.kit[q]) for (const c in KITC[q]) this.add1(c, KITC[q][c] * S.kit[q]); if (G.end !== 'break' && G.end !== 'lost') { this.add1('ammo', G.left.ammo * 24); this.add1('med', G.left.med); }
    const hv = []; for (const it of [...G.hv, ...G.hv.filter(q => q.of !== 'light' && rand() < .4).map(q => ({ ...q, x: 1, up: 0, t: rand() < .5 ? 'whole' : 'bp' }))]) { const light = it.of === 'light', id = light ? this.rarePick() || this.ltPick() : this.hvPick(it) || (it.x ? this.rarePick() : ''), t = it.t; if (!id) continue; if (t === 'bp') { if (!this.know(id)) this.unlock(id); else { this.add1('book', 2); } } else { const u = this.itNew(id, light ? (rand() < .25 ? 2 : 1) : 1, { hp: t === 'whole' ? 30 + rand() * 40 | 0 : 0 }); if (SUP[id]) this.salvageSupport(id); else this.fieldSupply(id,got); if (!light || GG[id]?.bp) this.fragAdd(id, VAL[t]); hv.push([t, id, u.u]); continue; } hv.push([t, id, 0]); }
    // 头一回搜成哨站必有一门迫击炮；去线索地点搜成的，把差的那截补上
    const ok1 = G.end === 'ok' && !G.auto; if (S.pl === 'post' && ok1 && !this.known1.post) { this.known1.post = 1; if (!this.know('stokes')) { this.unlock('stokes'); const u = this.itNew('stokes', 1, { hp: 55 }); this.fieldSupply('stokes',got); hv.push(['whole', 'stokes', u.u]); } }
    // 回营时再查，避免同一趟随机找到后重复发放。
    if (this.clueAt() === S.pl && ok1) {
      const { id } = this.clue;
      this.fragAdd(id, .7);
      const u = this.itNew(id, 1, { hp: 0 });
      if (SUP[id]) this.salvageSupport(id); else this.fieldSupply(id, got);
      hv.push(['broke', id, u.u, 1]);
      this.clue = null;
    }
    const who = []; if (G.spots && !G.auto && this.guests.length < 5) for (let i = 0; i < Math.min(2, G.who + (sk.save_ && rand() < .25 ? 1 : 0)); i++) { const sci = !this.guests.some(q => q.sci) && (!this.rats.some(r => r.sci) && G.spots > 1 && rand() < (this.hourN / 25) ** 4 + (['school', 'lab'].includes(S.pl) ? .04 + .01 * this.hourN : .004) || S.pl === 'lab' && rand() < .3 || this.hourN >= 28 && ['school', 'lab'].includes(S.pl) && rand() < .25), doc = !sci && this.bLv('med') > 0 && S.pl === 'clinic' && rand() < .4, r = this.invite(sci ? { sci: 1 } : doc ? { job: '医疗' } : {}, '获救'); if (r) { if (sci) r.sci = 1; this.regrade(r); who.push([r.id, r.n, sci ? 'sci' : doc ? 'doc' : '']); } } if (this.hourN >= 28 && !G.auto && !this.guests.some(q => q.sci) && !this.rats.some(r => r.sci) && G.spots > 2 && ++this.noSci > 2) { const r = this.invite({ sci: 1 }, '获救'); if (r) { this.regrade(r); who.push([r.id, r.n, 'sci']); } }
    // 橡树农场搜成了能带回母鸡：头一回两只，以后碰运气，鸡舍最多十二只
    let hens = S.pl === here('farm') && ok1 && this.hens < 12 ? !this.hens ? 2 : rand() < .5 ? 1 + (rand() < .35) : 0 : 0; hens = Math.min(hens, 12 - this.hens); this.hens += hens;
    let lost = null; for (const m of G.team) { const r = this.ratOf(m.id); if (!r) continue; r.out = 0; if (m.lost && !lost && this.rats.length > 6) { lost = r; continue; } if (m.hurt) { this.injure(r, ''); r.bk = '探索队'; r.sev = m.hurt > 1 ? 1 : r.sev; } r.kills += Math.round(m.k ?? G.kill / G.team.length); if (m.k) this.gunK[m.g] = (this.gunK[m.g] || 0) + Math.round(m.k); { const it = this.itm(r.gun); if (it && it.g === m.g) it.hp = Math.max(1, it.hp - (.6 * G.nights + .02 * (m.k || 0)) * QWEAR[it.q] * Math.max(.3, 1 - this.has(r, 'rust'))); } { const x = .035 * G.nights * (G.end === 'ok' ? 1.3 : 1); if (m.gun !== 'pistol') this.gain(r, jobOf(m.g), x); if (m.job === 'lead' || m.gun === 'pistol') this.gain(r, '侦察', x); } r.en = Math.max(0, r.en - 4 * G.nights); }
    if (lost) { lost.gun = lost.side = 0; this.rats.splice(this.rats.indexOf(lost), 1); } this.strayHome(S, who); if (lost) this.lostL.push(strayed(lost, S.pl, this.cyc));
    const ok = L.trade ? !!trade?.ok : G.end === 'ok' || G.spots > 0, sd = this.seeds; if (ok) { this.kn[S.pl] = (this.kn[S.pl] || 0) + 1 + (rand() < (sk.map || 0) ? 1 : 0); if (!L.trade) this.stk[S.pl] = Math.min(.95, (this.stk[S.pl] || 0) + .07 * G.spots); } { const L = this.seeds.filter(c => !sd.includes(c)); if (L.length) this.emit('seeds', { L }); } if (G.end !== 'recall' || G.spots) S.bond = Math.max(0, S.bond + (G.end === 'lost' ? -2 : 1)); S.n++; if (G.end === 'ok') S.won++;
    const hint = clueHint(this);
    // 刚回来的地方不出：拿了东西感叹号又原地冒出来，看着就像没消
    if (hint && this.exp - this.gtN > .48 && !this.clue) { const H = Object.keys(PLACE).filter(p => p !== S.pl && this.placeOn(p) && PLACE[p].of !== 'light'); if (H.length) { this.clue = { pl: H[(rand() * H.length) | 0], id: hint, u: this.iuid }; } }
    if (G.got.book && this.cur) this.labGift(G.got.book * .5);
    const find=settleFind(this,S,hv,who,got);
    safe('探索经历', () => this.tripMarks(G.team, L.n, who, hv));
    const all = !trade ? got : (o => { for (const k in trade.got) o[k] = (o[k] || 0) + trade.got[k]; if (trade.part > 0) o.part = (o.part || 0) + trade.part; return o; })({ ...got }), R = { find, ...trade && { trade }, reports: postSuccess(G) ? this.postVisit(S.pl) : [], c0: S.c0, seen: S.seen || 0, end: G.end, pl: S.pl, returned, got, big, hv, who, hens, lost: lost?.n || '', rail: sk.rail ? [G.outbound, G.turn] : 0, bad: G.bad, kill: G.kill, nights: G.nights, log: G.log, team: G.team.map(m => [m.id, m.n]), why: G.why || '', clue: this.clueAt() }, bad = G.end === 'break' || G.end === 'lost'; S.st = 'home'; S.back = this.cyc; S.G = null; if (G.auto) this.autoHome(S, { ...R, got: all }); if (!G.auto || bad) S.res = R; R.met = who.filter(q => q[2] === 'back' || q[2] === 'wild').map(q => q[1]); if (bad) this.autoStop(S, lost ? `${lost.n}失踪` : '小队被击退'); for (const r of this.rats) if (r.at === '探索队' && !r.out && !r.hurt && !r.gun) this.stow(r, '探索队'); this.sync(); this.emit('home', { i: S.i, end: G.end, auto: G.auto && !bad, met: R.met, got: G.auto ? all : null });
  },
  recoverRat(r) {
    // 旧档里走散的队员还记着原来的装备，这些枪可能已经被别人领走或拆解。
    for (const key of ['gun', 'side']) if (!this.itm(r[key]) || this.holder(r[key])) r[key] = 0;
    r.out = 0;
    this.rats.push(r);
  },
  // 每过一夜：地点慢慢又有东西，到点的小队回来
  scoutDay() { this.cyc++; this.checkRail(); this.tradeDay(); this.railDay(); this.pourDay(); this.portDay(); this.damDay(); for (const k in this.stk) this.stk[k] = Math.max(0, this.stk[k] - 1 / FULL); for (const q of this.lostL.filter(q => q.r.core && this.cyc > q.c)) { this.lostL.splice(this.lostL.indexOf(q), 1); this.recoverRat(q.r); } for (const S of this.sqs) if (S.st === 'out' && this.cyc - S.c0 >= S.G.nights) this.home(S); for (const k in PLACE) if (this.placeOn(k) && !this.newP.includes(k)) { this.newP.push(k); this.emit('place', { k }); } this.autoScout(); },
};
