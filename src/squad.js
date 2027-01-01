// 小队战力：一只鼠拿着手里这把枪有多能打，一仗怎么打。scout.js 的一趟、编队界面、自动配枪都用这一份
// 枪的底子是 power.js 实测的每分钟杀伤：拆成一分钟几发、一发放倒几只，再按探索的样子算——目标是散的，要一个一个找；远了打不准；榴弹在屋里不敢往跟前扔
import { effectiveBands } from './range.js';
import { M } from './base.js';
import { flightPath } from './flight.js';
import { GUN } from './arms.js'; import { POWER } from './power.js'; import { clsOf, QJAM } from './goods.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
// 枪多重（公斤），真的数。投掷的是一身弹：手榴弹八颗、枪榴弹连枪
const KGS = { c96: 1.1, gew98: 4.1, leef: 4.1, m1: 4.3, g43: 4.3, m2c: 2.4, m14: 4.1, stg44: 4.6, qbz95: 3.3, m4a1: 2.9, fal: 4.3, akm: 3.1, hk416: 3.5, fg42: 4.3, an94: 3.9, mp18: 4.2, w1897: 3.6, m1928: 4.9, mp40: 4, ppsh: 3.6, mp5: 2.5, m1014: 3.8, p90: 2.6, aa12: 5.2, ks23: 3.9, lewis: 13, bren: 10.3, mg42: 11.6, pkm: 7.5, zb26: 9.6, dp27: 9.1, bar: 8.8, m249: 7.5, m60: 10.5, qjy88: 11.8, gew98s: 4.6, mosin: 4.3, ptrd: 17.3, ntw: 26, awm: 6.5, lahti: 49.5, svd: 4.3, m82: 14, stick: 4.8, mills: 6.1, rg: 5.2, m79: 2.7, rpg7: 7, m32: 5.3, pzf100: 6.8, carlg: 8.5, type41: 18, m2f: 32, lpo: 23, rpoa: 11, grof: 36, livens: 90, m202: 12,
  type38: 3.95, rsc17: 5.25, m1903: 3.9, sks: 3.85, svt40: 3.85, m16a1: 2.9, ak74: 3.1, famas: 3.6, aug: 3.6, vz58: 2.9, g3: 4.4, ak12: 3.5, qbz191: 3.25, scarh: 3.6, sten: 3.2, uzi: 3.5, i37: 3, pps43: 3, mac10: 2.8, spas12: 4.4, vector: 2.7, saiga12: 3.6, mp7: 1.9, chauchat: 9.1, madsen: 9.1, mg0815: 18, negev: 7.4, mg34: 12.1, rpd: 7.4, mag58: 11.8, mg3: 11.5, pkp: 8.2, type11: 10.2, molotov: 5.6, t89gd: 4.7, bazooka: 6, m67: 3.2, m20sb: 6.5, law: 5, smaw: 7.5, gm94: 4.8, xm25: 6.4, rpg29: 12.1, pf98: 10, wex: 17, roks3: 23, mro: 9.4, rpom: 8.8, boys: 16, m1c: 5.1, ptrs: 20.3, psg1: 8.1, m200: 14, qbu10: 13.3 };
// 一发多重（克），按口径
const RND = [['7.92×57', 26], ['7.62×63', 27], ['7.7×56', 25], ['7.62×51', 24], ['7.62×54', 23], ['7.92×33', 17], ['7.62×33', 13], ['7.62×39', 16], ['5.56', 12], ['5.8×', 13], ['5.45', 11], ['5.7×', 6], ['9×19', 12], ['11.43', 21], ['7.62×25', 11], ['7.63', 11], ['12 号', 45], ['23 毫米', 80], ['14.5', 200], ['12.7', 117], ['20×', 260], ['8.6', 47], ['40×46', 230], ['装药 170', 600], ['全重 765', 765], ['22 毫米', 420], ['40 毫米', 2200], ['149', 3000], ['84 毫米', 3000], ['6.5×', 21], ['8×50', 28], ['4.6×', 6.5], ['13.9×', 240], ['10.36', 66], ['50 毫米', 800], ['60 毫米', 1550], ['半升', 700], ['装药 180', 400], ['89 毫米', 4000], ['66 毫米', 2500], ['83 毫米', 5900], ['43 毫米', 260], ['25×40', 180], ['105 毫米', 6200], ['120 毫米', 7600], ['93 毫米', 11000], ['72.5 毫米', 4700], ['90 毫米', 8800]];
export const kgOf = id => KGS[id] ?? 5, rndOf = id => (RND.find(q => GUN[id].cal.startsWith(q[0])) || [0, 26])[1];
// 三段距离：远（45 米外）、中（15～45 米）、近。aim 换一个目标几秒，hit 打散开的有几成，hold 贴身了能顶几只，noi 多响
const CLS = {
  pistol: { aim: [2.4, 1.6, 1.3], hit: [.08, .32, .6], hold: 1.5, noi: 1 }, rifle: { aim: [1.3, 1, 1.5], hit: [.72, .92, .92], hold: 1.5, noi: 1.2 }, smg: { aim: [2.2, 1.3, .6], hit: [.05, .34, .94], hold: 2.6, noi: 1 },
  shot: { aim: [2.4, 1.3, .62], hit: [.02, .3, .98], hold: 2.9, noi: 1.3 }, lmg: { aim: [1, .85, 1.5], hit: [.55, .75, .75], hold: 1.2, noi: 1.7 }, snip: { aim: [1.7, 1.8, 2.6], hit: [.95, .95, .8], hold: 1, noi: 1.3 },
  gren: { aim: [2.6, 2.4, 6], hit: [.75, .9, .5], hold: 1, noi: 1.8 }, fire: { aim: [9, 3, .8], hit: [.01, .3, 1], hold: 2, noi: 1.2 },
};
const DEN = [.32, .4, .45];        // 散开的打法里，一发多杀还剩多少（几次方）：越近挤得越紧
// 打重型的：一发多大劲。子弹看动能和钻不钻得动，榴弹、火箭弹用实测的
const punch = (id, A, W) => A.W !== undefined && !A.dep || !A.dep ? (W[0] ? W[2] / (W[1] / W[0]) : 30) : A.dep * (A.shot ? A.shot * .55 : 1) / 40 * pierce(A);
// 穿不穿得过铁皮、头盔：普通丧尸里穿甲的那几成，非穿甲弹打上去只剩这么多
const pierce = A => !A.dep ? .85 : A.ap || A.dep >= 2500 ? 1 : A.shot ? .4 : A.dep >= 1600 ? .7 : A.dep >= 900 ? .5 : .3;
// 一只鼠拿这把枪。k 是墙上也用的那套加成（rats.js 的 kOf），it 是那一件（品质、耐久），f 学过的技能
export const armOf = (id, am = 0, k = {}, it = null, f = {}) => {
  const G = GUN[id] || GUN.c96, P = POWER[id] || POWER.c96, W0 = P[am] || P[0], A = G.ammo[am] || G.ammo[0], c = clsOf(id), C = CLS[c] || CLS.rifle, W = W0[0] ? W0 : [6, W0[1], W0[2]], acc = cl(k.acc || 0, -.4, .85);
  const q = it ? it.hp < 30 ? .12 : (QJAM[it.q] ?? .02) * (it.hp < 60 ? 1.6 : 1) : .02, spm = W[1] / W[0] * (1 + (k.rof || 0)) * (1 + .45 * cl(k.rl || 0, -.4, 2)) * (1 - q * 2.5 * (k.jam ?? 1)) * (G.rpm > 300 && c === 'rifle' ? 1.1 : 1), auto = G.rpm > 300 && c === 'rifle' ? .8 : 1, boom = c === 'gren';
  const kr = [], hr = [], firing = [], skill = k.sniper || 0;
  const wait = 3 - effectiveBands(G);
  // 室内与野外不计墙高。短射程武器按每一段实际覆盖的距离估算射击时间，停火也不耗弹。
  const reach = ((A.rng || G.rng || Infinity) / M) * (1 + (k.rng || 0));
  for (let b = 0; b < 3; b++) {
    const from = [45,15,0][b], to = [80,45,15][b];
    firing[b] = f.discipline && b < wait ? 0 : cl((reach - from) / (to - from), 0, 1);
    const a = acc + (b === 0 ? f.far || 0 : 0) + (b === 2 && f.relay ? .1 : 0) + (f.finish ? .04 : 0);
    let base = C.hit[b];
    if (b === 0 && f.spray && G.rpm >= 300) base += (1 - base) * Math.max(0, 1 - 2 / Math.max(3, G.bst || 1)) / 3;
    // 每段取能打到的部分的中点。用飞行时间估计走动造成的偏差，不给榴弹或火焰套直射修正。
    const d = (from + Math.max(from, Math.min(reach,to))) * .5 * M;
    const path = !boom && A.dep && !A.fire ? flightPath(G,A,d,k) : null;
    const moving = path ? path.time * (c === 'snip' ? .35 * (1-skill) : .2) * 2 * M : 0;
    const tracking = path ? 1 / (1 + (path.miss ** 2 + moving ** 2) / 100) : 1;
    const h = cl(base * tracking * (1 + .8 * a) * (c === 'snip' ? .945 + .045 * skill : 1), .005, .98);
    const many = Math.max(1, W[0] * (1 + (boom ? (f.big || 0) + (f.nth ? .15 : 0) + (f.molo ? .1 : 0) : 0)) + (k.pen || 0) * (f.through ? .86 : .4)) ** DEN[b];
    const weak = c === 'snip' ? (.94 + .24 * skill) * (1.35 + skill * .68 + (f.weakShot || 0)) : 1;
    kr[b] = firing[b] * many / (Math.max(.35, C.aim[b] * auto * (1 - .45 * a)) + 60 / (spm * Math.min(1, W[0]) * h));
    hr[b] = firing[b] * spm / 60 * h * punch(id, A, W) * (path?.energy ?? 1) * weak * (boom && b === 2 ? .3 : 1) * (1 + 2.5 * ((k.hs || 0) + (f.hsE || 0))) * (boom && f.bap ? 1.4 : 1);
  }
  return { kr, hr, firing, economize: f.thrifty ? wait : 0, relief: !!f.relief, lit: !!f.litShot, ap: pierce(A), kg: kgOf(id), am: c === 'pistol' ? 0 : W0[1] / (W0[0] || 6) / 60 * rndOf(id) / 1000 * .22 * (1 - .5 * (f.ammo || 0) - (f.thrifty ? .05 : 0)), noi: C.noi, hold: C.hold + (f.butt ? 1 : 0) + (f.calm ? .4 : 0) + (f.last ? .5 : 0) };
};
const SLOW = 3;        // 屋里街上一只一只找着打，比站在墙上慢几倍
// 打一仗。M 每只 {a 主武器, p 手枪, w 还剩几成力, hold}，E {z 几只, d 多远看见的, fl 一秒涌来几只, ar 几成穿甲, tg 一只顶普通的几只, big 几只重型, hp 重型的血, cap 背了多少公斤弹, lim 压到几成就撤（不写是没得撤）}。贴身的多过扛得住的，撑不过几秒就垮
export const battle = (M, E) => {
  const n = M.length, R = [0, 0, 0], Rg = [0, 0, 0], H = [0, 0, 0], Hg = [0, 0, 0], Rp = [0, 0, 0]; const use = [0,0,0], focused = [0,0,0]; let hold = 0; const T = E.big ? [...M].sort((x, y) => y.a.hr[1] / (y.a.kr[1] + .05) - x.a.hr[1] / (x.a.kr[1] + .05)).slice(0, Math.max(1, Math.round(n * .4))) : [];
  for (const m of M) { const w = m.w * (n > 1 && m.a.relief ? 1.05 : 1) * (E.light && m.a.lit ? 1.12 : 1), k = w * (1 - E.ar * (1 - m.a.ap)), g = T.includes(m); for (let b = 0; b < 3; b++) { if (b < m.a.economize && E.low) continue;
    const cost = m.a.am * (m.a.firing?.[b] ?? 1);
    use[b] += cost; if (g) focused[b] += cost;
    const v = m.a.kr[b] * k; R[b] += v; Rp[b] += m.p.kr[b] * m.w * (1 - .7 * E.ar); if (E.big) { H[b] += m.a.hr[b] * w; if (g) { Hg[b] += m.a.hr[b] * w; Rg[b] += v * (n > 1 ? 0 : .5); } else Rg[b] += v; } } hold += m.a.hold * m.w; }
  const u = SLOW * (E.tg || 1); for (const q of [R, Rg, Rp]) for (let b = 0; b < 3; b++) q[b] /= u; hold /= u;
  const V = 1.6, gap = V / E.fl; let z = E.z, d = E.d, c = 0, B = E.big * E.hp, bd = E.d + 6, w = 0, am = 0, pk = 0, t = 0, ov = 0, out = ''; const dry = () => am >= E.cap;
  for (; t < 240; t++) {
    const b = c > 0 || d < 15 ? 2 : d < 45 ? 1 : 0, bb = bd < 15 ? 2 : bd < 45 ? 1 : 0, big = B > 0 && bd < 70, off = dry(), k = Math.min(z, (off ? Rp : big ? Rg : R)[b]); z -= k; const x = Math.min(c, k); c -= x; if (z > .3) { d += (k - x) * gap - V; if (d < 1.5) { c = Math.min(z, c + (1.5 - d) / gap); d = 1.5; } } else { z = c = 0; }
    if (B > 0) { B -= off ? 1 : (z > .3 ? big ? Hg : [0, 0, 0] : H)[bb] || 0; bd -= 1.1; } const nb = B > 0 && bd <= 1.5 ? Math.ceil(B / (E.hp || 1)) : 0; am += off ? 0 : z <= .3 && E.big ? use[bb] : use[b] + (big ? focused[bb] - focused[b] : 0); const p = (c + nb * 5 / u) / hold; pk = Math.max(pk, p); w += c * .011 * u + nb * .07; if (z <= .3 && B <= 0) break; ov = p > 1 ? ov + Math.min(2, p - 1) : ov * .8; if (ov > 2.5) { out = 'rout'; break; } if (E.lim && p > E.lim) { out = 'push'; break; }
  }
  if (t >= 240) out = E.lim ? 'push' : ''; if (out) w += z * (E.tg || 1) * .018;        // 甩开剩下的也要挨几下
  const kb = Math.max(0, E.big - Math.max(0, Math.ceil(B / (E.hp || 1)))); return { out, left: z / (E.z || 1), w, am: Math.min(am, E.cap), pk, kill: Math.round(E.z - z) + kb, kb, dry: dry() };
};
// 顶得住那地方的几倍：1 是刚刚好。给编队时说缺什么用
export const margin = (M, E, big = 0, N = 9) => { let a = .05, b = 8; const ok = k => !battle(M, { ...E, cap: 1e9, lim: 0, ...(big ? { z: 0, big: E.big * k } : { z: E.z * k, fl: E.fl * k ** .5 }) }).out; for (let i = 0; i < N; i++) { const m = Math.sqrt(a * b); if (ok(m)) a = m; else b = m; } return a; };
