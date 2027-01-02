// 枪炮打出来什么样：弹道、枪口火、爆炸、火箭尾巴、照明弹、烧着的地。画面上的东西都在这儿，伤害在 fire.js
import { trajectory } from './flight.js';
import { clamp, lerp, sstep, TAU } from './core.js';
import { SHX, SHY, LANES, GUN, SUP } from './sim.js';
const rr = (a, b) => a + (b - a) * Math.random(), sxy = (x, y, z) => { dep.z = z; return [x + z * SHX, y + z * SHY]; };
// 正在冒的特效在路的第几排（0 近 1 远）：sxy 换算过谁的位置，接着冒出来的就跟谁一排，画的时候跟丧尸一起从远往近排，前头的丧尸挡得住它。空的就画在最前面
export const dep = { z: null };
const RED = [1, .60, .34], GRN = [.66, 1, .46], YEL = [1, .84, .5], EAST = new Set(['akm', 'pkm', 'kpv', 'svd', 'ptrd', 'zu23', 'qbz95', 'an94', 'dp27', 'qjy88', 'dshk', 'qjz89', 'ags17', 'qlz87', 's60', 'pj11', 'zis3', 'ppsh', 'mosin', 'maxim10', 'max4m', 'qjg02', 'zpu2', 'vz53', 'zpu4', 'sks', 'svt40', 'ak74', 'vz58', 'qbz191', 'rpd', 'pkp', 'ptrs', 'qbu10', 'sg43', 'nsv', 'kord', 'pps43', 'k61', 'ak630', 'mt12']), WEST = new Set(['m2', 'm14', 'm249', 'gau19', 'm134', 'm82', 'cram', 'bofors', 'gdf', 'mk19', 'fal', 'hk416', 'm60', 'm45', 'awm', 'p90', 'm40rr', 'ontos', 'm16a1', 'g3', 'famas', 'aug', 'scarh', 'negev', 'mag58', 'mg3', 'm3m', 'mk47', 'psg1', 'm200', 'vector', 'mp7', 'bof70', 'm51', 'vads', 'goalk', 'skysh']);
// 每种枪：弹道多粗、多长，枪口火多大、照多亮，弹道什么颜色，抛不抛壳
const STY = {}; export const style = id => STY[id] || (STY[id] = (() => { const G = GUN[id], k = G.k || 1, c = EAST.has(id) ? GRN : WEST.has(id) ? RED : YEL; if (G.line === 'aamg') return [2.2 + .9 * k, 160, .4 + .16 * k, (.42 + .12 * k), c, .5];
  switch (G.kind) { case 'rifle': return G.line === 'smg' ? G.ammo[0].shot ? [2.2, 70, .5, .7, YEL, 1] : [1.8, 90, .3, .4, c, .6] : G.rpm < 100 ? [2.6, 170, .42, .7, YEL, 1] : [2.1, 120, .36, .45, c, .6]; case 'lmg': return [2.2, 130, .4 * (G.rpm > 1100 ? 1.1 : 1), .45, c, .5]; case 'snipe': return [3 + k, 440, .55 + .25 * k, 1.1, c, 1];
    case 'tank': return [5.6,230,1.5,1.3,YEL,0];
    case 'hmg': return G.line === 'gren' ? [3.4, 30, .5, .5, YEL, .3] : [2.2 + .9 * k, 160, .4 + .14 * k, (.42 + .12 * k), c, .5]; case 'lob': return [1.6, 60, .5, .7, YEL, 0]; default: return [2.6 + 1.2 * k, 140, .5 + .26 * k, .72, c, .25]; } })());
export function makeShots({ part, flash, lights, decal, cam, sim, snd, chutes }) {
  const smoke = (x, y, n, s, o = {}) => { for (let i = 0; i < n; i++) part({ k: 'sm', x: x + rr(-s, s) * .4, y: y + rr(-s, s) * .3, vx: rr(-20, 20), vy: rr(10, 46), life: rr(.6, 1.2), s: rr(.6, 1.1) * s, gr: s * 1.2, a: .3, f: i & 3, ...o }); };
  // 烟团只随出膛点校正一次。火光还要在随后几帧跟着炮管复进。
  const puff=(p,tip,x,y,a,rear=false)=>{
    if(tip?.flash)(tip.pending??=[]).push({p,base:rear?tip.rear:tip,x,y,a});
    part(p);
  };
  const shake = v => { cam.sh = Math.max(cam.sh, v); };
  // 子弹打到东西：肉上往背后喷一股血、闪一下；铁上迸火星；地上窜起一股土；鸟身上掉毛。p 是能打穿多深，口径越大动静越大。每次角度、大小、样子都随机
  // 一帧里太密就只画那一下，再密就不画了，不然尸潮里全糊住；玩家自己打的那挺（my）发发都画全，不然不知道打没打中
  let bud = 0;
  // 打在土上窜多高看口径（12-26 她定的：“大口径扬尘一定更高, 小口径就稍微低一点, 不要太低, 还是要真实一点”）。口径平方乘弹壳长大致就是枪口动能，窜起来的高度大约跟动能的 0.4 次方走：
  // 5.56 到人腰，7.92 步枪弹一人高，12.7 将近两人高，20、23 毫米三人高
  // 枪口的火光照多远看药筒装多少药：口径平方乘弹壳长大致就是药量，光照得到的距离跟药量的立方根走。7.92 步枪弹照一只多鼠远，12.7 照到旁边两三只，40 毫米照亮半面墙
  // 口径有几种写法：“7.92×57”“12 号”“23 毫米”，没写弹壳长的按种类估
  const charge = G => { const [c, l] = G.cal.split('×').map(parseFloat); return c * c * (G.cal.includes('号') ? 21 : l > 6 ? l : G.kind === 'mortar' || G.kind === 'clip' ? c * .5 : G.kind === 'gun' ? c * 3 : 14) || 3575; };
  const FR = {}, flareR = g => FR[g] ??= clamp(88 * Math.cbrt(charge(GUN[g]) / 3575), 56, 620);
  const muz = (g, x, y, a, d, k, life, tip, z) => { const R = (flareR(g) * 1.15 + 26) * rr(.9, 1.1), dx = d * Math.cos(a), dy = d * Math.sin(a); flash(x + dx, y + dy, R, [1, .72, .38], k * 1.7, life, clamp(R * .2, 12, 90), tip, dx, dy, z); };
  // 射速快的枪（一分钟 850 发往上）：一发一盏光，还没暗下去下一发就来了，灭一下亮一下，看着反而没有光（2027-01-02 她说的）。
  // 改成一把枪一盏：开着火就一直亮，每来一发续上，只微微抖；打得越快、管子越多，一下子烧掉的药越多，照得越远。停火一眨眼就灭
  const QUICK = 850, TUBE = {}, tubesOf = G => TUBE[G.id] ??= /四[管联]/.test(G.n + G.rate) ? 4 : /双[管联]/.test(G.n + G.rate) ? 2 : 1, glows = new Map();
  const blaze = (who, G, x, y, a, li, tip, z) => {
    const gap = 60 / G.rpm * (G.rpm > 2500 ? 5 : 2), dx = 12 * Math.cos(a), dy = 12 * Math.sin(a), R = (flareR(G.id) * 1.15 + 26) * clamp(Math.cbrt(G.rpm / 700), 1, 1.55) * rr(.96, 1.04), k = (1.5 + li * .8) * 1.7 * rr(.93, 1.07); let l = glows.get(who);
    if (!l || l.g !== G.id || !lights.includes(l)) { l = flash(x + dx, y + dy, R, [1, .72, .38], k, .1, clamp(R * .2, 12, 90), tip, dx, dy, z); l.g = G.id; glows.set(who, l); }
    Object.assign(l, { x: x + dx, y: y + dy, r: R, k, t: 0, life: clamp(gap * 1.5, .085, .17), h: clamp(R * .2, 12, 90), tip, dx, dy, z });
  };
  const DK = {}, dustK = g => DK[g] ??= clamp((charge(GUN[g] || { cal: /\d/.test(g || '') && g.includes('×') ? g : '7.92×57' }) / 3575) ** .4, .78, 3);
  // th：穿出去没有。没穿的就地溅开一小团，比头小；穿了的，中弹的地方只冒一点，血从身后喷出去
  function impact(x, y, a, h, p, g, th, z, my) {
    if (h < 0 || bud > 26 && !my) return; dep.z = z ?? (h === 0 ? clamp(y / SHY, 0, 1) : null); bud++; const k = clamp((p / 1700) ** .38, .8, 2.3), full = bud < 12 || my, dk = sim.beam(x, y) ? .25 : sim.lumT > 0 ? .5 : 1, c = Math.cos(a), q = Math.sin(a), f = (Math.random() * 4) | 0;
    if (h === 0) { const m = dustK(g), t = Math.sqrt(m), v = rr(.84, 1.18);
      part({ k: 'du', x, y: y - 1, dk, life: rr(.38, .5) * t, s: 39 * m ** .62 * rr(.85, 1.15), h: 74 * m * v, q: rr(.75, 1.2), fl: Math.random() < .5 ? -1 : 1, r: rr(-.24, .16), f });
      if (full) { for (let i = 0; i < 2 + (m > 1.5) + (m > 2.4); i++) part({ k: 'sm', x: x + rr(-3, 3) * m, y: y + (3 + 9 * i) * m, vx: rr(-16, 24), vy: rr(12, 34) * t, life: rr(.5, .95) * t, s: rr(9, 14) * t, gr: 24 * t, a: .32, f: (f + i) & 3, dirt: 1, lt: 1.5 }); for (let i = 0; i < 2 + 2 * m; i++) part({ k: 'cl', x, y: y + 2, vx: rr(-50, 60) * t, vy: rr(80, 210) * t, g: 800, life: rr(.3, .55) * t, s: rr(1.4, 2.8) * t, r: 0, vr: rr(-12, 12), fy: y - 3 }); } return; }
    if (h === 2 || h === 3) { part({ k: 'hs', x, y, life: rr(.1, .17), s: rr(32, 50) * k, r: rr(0, TAU), vr: rr(-3, 3), q: rr(.6, 1), f: (Math.random() * 4) | 0, d: 1, sl: 0, a: 0 }); for (let i = 0; i < (full ? 7 : 2); i++) { const b = Math.PI - a + rr(-1, 1), v = rr(90, 330); part({ k: 'em', x, y, vx: Math.cos(b) * v, vy: Math.abs(Math.sin(b)) * v + rr(0, 60), g: 620, life: rr(.14, .36), s: rr(1.1, 2.2) }); } if (h === 2) return; }
    if (h === 4) { for (let i = 0; i < 3; i++) part({ k: 'fe', x: x + rr(-4, 4), y: y + rr(-4, 4), vx: rr(-50, 60), vy: rr(-20, 60), g: 60, life: rr(.5, 1.1), s: rr(4, 7), r: rr(0, 6), vr: rr(-7, 7) }); }
    // 血整个放大一半（2027-01-01 她定的）：那一团、喷出去的一道、飞的血点一起放大。鸟小，照旧
    const m = Math.sqrt(k), B = h === 4 ? 1 : 1.5; part({ k: 'hit', x, y, dk, a: rr(0, TAU), life: rr(.15, .22) * m, s: (th ? rr(6, 8.5) : rr(13, 17)) * m * B, q: rr(.75, 1), f });
    if (th) part({ k: 'jt', x: x + c * 4.5, y: y + q * 4.5, dk, a: a + rr(-.16, .16), life: rr(.2, .3) * m, s: rr(17, 24) * m * B * (k > 1.3 ? 1.2 : 1), q: rr(1.2, 1.7) * (Math.random() < .5 ? -1 : 1), f });
    if (full) for (let i = 0, n = th ? 3 + k : 2; i < n; i++) { const b = th ? a + rr(-.22, .26) : rr(0, TAU), v = (th ? rr(110, 290) * m : rr(40, 110)) * B; part({ k: 'bh', x: x + c * (th ? 6 : 1), y: y + q * (th ? 6 : 1), vx: Math.cos(b) * v, vy: Math.sin(b) * v + 40 * B, g: 520 * B, dg: 4, life: rr(.26, .5), s: rr(.9, 1.7) * m * B, c: Math.random() }); }
  }
  const late = [];        // 子弹飞到了才炸开，跟弹道对得上
  function shot(e, tip) {
    dep.z = null;
    const s = sim.slots[e.i] || sim.my, G = GUN[e.g], a = Math.atan2(e.y1 - e.y0, e.x1 - e.x0), [w, len, mz, li, c, cs] = style(e.g), big = G.L.id === 'aa' || G.cl === 'tank', miss = e.fly == null && trajectory(G,G.ammo[0],Math.hypot(e.x1-e.x0,e.y1-e.y0)),
      fly = Math.max(.001,e.fly ?? miss.time), arc = e.arc ?? (miss.drop / 4);
    if (miss && e.h < 0) e.y1 -= miss.drop;
    if (e.sh) for (let i = 0, m = e.q ? 22 : 9; i < m; i++) { const b = a + rr(-.09, .09) * (e.q ? 1.5 : 1), d = Math.hypot(e.x1 - e.x0, e.y1 - e.y0) * rr(.85, 1.15); part({ k: 'tr', tip, x: e.x0, y: e.y0, x1: e.x0 + Math.cos(b) * d, y1: e.y0 + Math.sin(b) * d, a: b, life: fly, arc, trace:e.trace, w: w * rr(.8, 1.3), len: len * rr(.7, 1.3), c, b: rr(.6, 1) }); }
    else { // 写实一点（12-26 她说：“现实里子弹看不到, 除非是曳光弹”“写实一点, 但是让子弹变得可见”）：普通弹只有一道很淡的灰影，不发光。真的曳光弹才有颜色：机枪弹链里隔几发一发，防空炮密一些，装了曳光弹的发发都是
      const auto = G.rpm > 200 && G.line !== 'rifle', n = s.tn = (s.tn || 0) + 1, hot = e.m || auto && n % (big ? 2 : 4) === 0;
      part({ k: 'tr', tip, x: e.x0, y: e.y0, x1: e.x1, y1: e.y1, a, life: fly, arc, trace:e.trace, w: (hot ? w * rr(.85, 1.1) : Math.min(3, w) * rr(.7, 1)), len: len * (hot ? rr(.6, 1) : rr(.9, 1.5)), c: hot ? c : null, b: rr(.75, 1.1) });
      const k = G.kind === 'snipe' ? .2 : big || G.k >= 1.3 ? .08 : 0; if (k && Math.random() < (auto ? .4 : 1)) part({ k: 'vp', x: e.x0, y: e.y0, x1: e.x1, y1: e.y1, a, life: rr(.28, .5) * (G.kind === 'snipe' ? 1.6 : 1), w: rr(2, 3.4) * (G.k || 1), b: k, vx: rr(-3, 5), vy: rr(2, 8) }); }
    if (e.q) { if (e.h >= 0) late.push([fly, e, a]); return; }
    const fire = tip?.flash || tip, quick = G.rpm >= QUICK, tubes = quick ? tubesOf(G) : 1, w0 = { k: 'mz', tip: fire, x: e.x0, y: e.y0, a, life: quick ? .06 : .045 };
    part({ ...w0, f: (Math.random() * 3) | 0, s: mz * rr(.8, 1.2) * (tubes > 1 ? 1.15 : 1), o: tubes > 1 ? rr(1, 4) : 0 }); if (tubes > 1) part({ ...w0, f: (Math.random() * 3) | 0, s: mz * rr(.7, 1.1), o: -rr(1, 4) });
    if (quick) blaze(s, G, e.x0, e.y0, a, li, fire, s.z); else muz(e.g, e.x0, e.y0, a, 12, 1.5 + li * .8, .06, fire, s.z);
    // 旧特效与模拟共用随机序列，接管抛壳时仍取完这一发的随机数。
    if (cs && Math.random() < cs) { const casing = { k: 'cs', x: e.x0 - (big ? 46 : 24) * Math.cos(a), y: e.y0 - 24 * Math.sin(a) + 1, vx: -s.dir * rr(10, 45), vy: rr(45, 95), life: .6, g: 420, r: 0, vr: rr(-14, 14), s: big ? 1.8 : G.k > 1.3 ? 1.5 : 1 }; if (tip?.case) {
      (tip.casings??=[]).push({p:casing,x:casing.x,y:casing.y}); casing.z=s.z; part(casing);
    } else if (!tip) part(casing); }
    if (big) shake(.35 + .3 * (G.k || 1)); if (G.kind === 'snipe') { smoke(e.x0, e.y0, 1, 9, { vx: 40 * Math.cos(a), vy: 40 * Math.sin(a) }); shake(.6 + .4 * (G.k || 1)); } else if (G.k >= 1.5 && Math.random() < .3) smoke(e.x0, e.y0, 1, 7, { vx: 34 * Math.cos(a), a: .2 });
    if (e.h >= 0) late.push([fly, e, a]); if (G.cl==='tank') snd.cannon(G.k,e.x0); else snd.gun(G, e.x0);
  }
  // 扔出去、打出去：手榴弹没有火，榴弹噗一声，火箭筒往后喷一大口
  function toss(e, tip) {
    const [x, y] = sxy(e.x, e.y, e.z), G = GUN[e.g], a = e.a || .4, light=tip?.flash||tip, z=tip?.z??e.z; if (G.kind === 'stick') { snd.toss(0); return; }
    // 步兵炮：炮口一大口火、一团烟贴着炮口往前滚；无后坐力炮后头也喷一大口
    if (G.kind === 'gun') { const c = Math.cos(a), q = Math.sin(a), k = G.k || 1; part({ k: 'mz', tip:light, x, y, a, life: .07, f: (Math.random() * 3) | 0, s: 1.1 * k }); muz(e.g, x, y, a, 26, 2.7 + .3 * k, .1,light,z); for (let i = 0, m = G.id === 'nap12' ? 11 : 6; i < m; i++) puff({ k: 'sm', x: x + c * (6 + i * 5), y: y + q * (6 + i * 5), vx: c * rr(40, 170), vy: q * 80 + rr(-6, 26), life: rr(.6, 1.2) * (G.id === 'nap12' ? 1.7 : 1), s: rr(8, 14) * k, gr: 26, a: G.id === 'nap12' ? .5 : .3, f: i & 3 },tip,x,y,a); if (G.rr) { const L = 62; if(light?.rear)flash(x-c*L,y-q*L,174,[1,.68,.34],2.3,.09,40,light.rear,0,0,z); part({ k: 'mz', tip:light?.rear, x: x - c * L, y: y - q * L, a: a + Math.PI, life: .1, f: 1, s: 1.5 * k }); for (let i = 0; i < 7; i++) puff({ k: 'sm', x: x - c * (L + 6 + i * 7), y: y - q * (L + i * 7), vx: -c * rr(80, 220), vy: -q * 60 + rr(-8, 30), life: rr(.6, 1.3), s: rr(9, 17), gr: 32, a: .34, f: i & 3 },tip,x-c*L,y-q*L,a+Math.PI,true); } snd.cannon(k, x); shake(1.3 + .9 * k); return; }
    if (G.kind === 'tube') { const c = Math.cos(a), q = Math.sin(a), L = 27; part({ k: 'mz', tip:light?.rear, x: x - c * L, y: y - q * L, a: a + Math.PI, life: .09, f: 1, s: 1.25 }); part({ k: 'mz', tip:light, x, y, a, life: .06, f: 0, s: .5 }); flash(x - c * 44, y - q * 44, 260, [1, .68, .34], 3, .12, 52,light?.rear,-17*c,-17*q,z);
      if(light)flash(x,y,106,[1,.72,.38],1.4,.06,20,light,0,0,z); for (let i = 0; i < 6; i++) puff({ k: 'sm', x: x - c * (L + 8 + i * 7), y: y - q * (L + i * 7), vx: -c * rr(60, 190), vy: -q * 60 + rr(-8, 26), life: rr(.6, 1.2), s: rr(8, 15), gr: 30, a: .34, f: i & 3 },tip,x-c*L,y-q*L,a+Math.PI,true); snd.rocket(x); shake(1.6); return; }
    part({ k: 'mz', tip:light, x, y, a: .4, life: .05, f: 1, s: .45 }); muz(e.g, x, y, a, 8, 1.4, .07, light,z); smoke(x, y, 1, 7, { vx: 26 }); snd.toss(1, x);
  }
  function launch(e,tip) { const [x, y] = sxy(e.x, e.y, e.z), k = GUN[e.g].k || 1; part({ k: 'mz', tip:tip?.flash, x, y, a: 1.05, life: .07, f: 1, s: .75 * k }); muz(e.g, x, y, 1.57, 10, 3.2, .12,tip?.flash,tip?.z??e.z); for (let i = 0; i < 5; i++) puff({ k: 'sm', x: x + rr(-3, 3), y: y + rr(0, 7), vx: rr(4, 26), vy: rr(16, 52), life: rr(.7, 1.3), s: rr(8, 14) * k, gr: 18, a: .32, f: i & 3 },tip,x,y,1.57); snd.launch(k, x); shake(1.1 + .5 * k); }
  // 爆炸看装药：机关炮的只冒一小团，榴弹有土有火，大炮翻起一柱土、烟半天不散
  function boom(e) {
    const [x, y] = sxy(e.x, e.y, e.z), W = e.W || 0, R = e.big>=7?e.R*2.25:e.R, low = sim.topAt(clamp((e.z * LANES) | 0, 0, LANES - 1), e.x) < 40;
    if (e.c === 'gas') { shake(1); snd.gas(x); const s = Math.max(R, 40); for (const [q, d] of [[1.7, 0], [1.1, .3]]) part({ k: 'bf', n: 'smoke' + (Math.random() * 2 | 0), x: x + rr(-d, d) * s, y: y + s * (.3 + d), vx: rr(-6, 8), vy: rr(4, 16), life: rr(.8, 1.2), s: s * q * rr(.9, 1.1), a: .8, c: BILE, r: rr(-.5, .5), fl: Math.random() < .5 }); flash(x, y + 24, 150, [.62, .72, .34], .4, .16); for (let i = 0; i < 4; i++) part({ k: 'sm', x: x + rr(-20, 20), y: y + rr(0, 24), vx: rr(-34, 34), vy: rr(22, 80), life: rr(.9, 2), s: rr(24, 44), gr: 30, a: .28, f: i & 3, gas: 1 }); return; }
    if (W < .02) { const s = Math.max(R, 13); ball(x, y + s * .3, s * rr(2.6, 3.4), rr(.4, .6), 1.1, .7); if (Math.random() < .4) flash(x, y + 6, s * 5, [1, .68, .32], .7, .1); if (Math.random() < .6) part({ k: 'cl', x, y: y + 4, vx: rr(-120, 120), vy: rr(90, 260), g: 900, life: .5, s: rr(1.4, 3), r: 0, vr: rr(-12, 12), fy: y - 8 }); snd.pop(x); shake(.35); return; }
    const k = R / 62, big = Math.max(e.big || 0, W < .15 ? 0 : Math.min(1.7, Math.cbrt(W))), S = W < .15 ? .55 : 1, sk = Math.sqrt(Math.min(k, 2.4)), hot = e.N === 0 && W >= 1; if (low && W > .04) decal(e.x, e.z, R * (big > 1.5 ? 2.6 : 2.1), big > 1 ? 160 : 60);
    cam.sh = Math.min(big > 2 ? 15 : 9, cam.sh + (W < .15 ? .9 : 1.8 + big * 1.6) * Math.min(1.5, k + .2)); snd.boom(W, x);
    flash(x, y + 24, R * 7 + 60, [1, .72, .42], S * 2.3 + big * .5, .13 + .08 * k); if (W > .03) part({ k: 'wv', x, y: y + R * .2, r: R * 2.5, life: .17 + R / 520, w: Math.min(13, 5 * Math.cbrt(W)) });
    if (e.c==='barrage' && big>=3.5) {
      // 重弹炸起的两翼土浪沿地表推开，中心留给主爆心。
      const rail=W>=700||big>=7, span=Math.min(R,210);
      if(rail){snd.thud(800);part({k:'wv',x,y:y+7,r:span*4,life:1.16,w:9})}
      for(const side of [-1,1])for(let j=0;j<(rail?3:1);j++){
        const d=side*(.36+.34*j);
        part({k:'bf',n:side<0?'plume0':'plume1',x:x+d*span,y:y-6,up:1,life:1.6+.26*j,
          s:span*(1.55-.28*j),vx:d*155,a:.82,r:-d*.73,fl:side<0});
        part({k:'sm',x:x+d*span,y:y+6,vx:d*520,vy:17,dg:2.5,life:2.2,s:span*.52,gr:35,sq:.36,a:.58,f:j,dirt:1});
      }
    }
    // 火球大小照装药（一公斤约三米半），云爆弹、温压弹的火大一圈、烧得久
    ball(x, y + R * .24, R * (hot ? 3.1 : 1.75) * rr(.92, 1.1), (.55 + .2 * sk + .12 * big) * (hot ? 2 : 1), hot ? 1.35 : 1.05, .9); if (big > 1) ball(x + rr(-.35, .35) * R, y + R * .55, R * 1.25, .7 + .12 * big, .9, .75);
    // 土柱：一公斤的掀六七米，一百五十五毫米的十几米。炸在尸堆上掀不起土，矮一截、发暗发红
    if (W > .04 && !hot) { const h = R * rr(3.3, 4.1) * (W < .15 ? .7 : 1) * (low ? 1 : .6); part({ k: 'bf', n: 'plume' + (Math.random() * 2 | 0), up: 1, x, y: y - 2, life: (1.05 + .5 * sk + .28 * big) * rr(.9, 1.15), s: h * .84 * rr(.85, 1.15), a: .96, r: rr(-.07, .07), fl: Math.random() < .5, c: low ? null : GUTS }); }
    // 冲击波扫过去，地上一圈灰贴着地往外滚。圆在地上，跟着纵深斜；转到后头的先画
    if (low && W >= .1) for (let i = 0, n = Math.round(9 + 4 * Math.min(k, 2) + 2 * big); i < n; i++) { const a = (i + rr(-.4, .4)) / n * TAU, Y = Math.sin(a) * 1.118, Xx = Math.cos(a) + Y * .474, v = rr(3.4, 5) * R; part({ k: 'sm', bk: Y > 0, x: x + Xx * R * .3, y: y + 3 + Y * R * .3, vx: Xx * v, vy: Y * v, dg: 4.3, life: rr(.7, 1.25) * (1 + .22 * big), s: R * rr(.26, .44), sq: .62, gr: R * .5, a: .56, f: i & 3, dirt: 1, lt: 1.3 }); }
    for (let i = 0, m = Math.round(6 + 8 * S + 9 * big); i < m; i++) { const a = rr(.35, 2.8), v = rr(200, 560) * Math.sqrt(Math.min(k, 2.2)), u = Math.random(); part({ k: 'cl', x, y: y + 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1100, life: rr(.5, 1.1) + .2 * big, s: (1.5 + 6.5 * u ** 3) * (1 + .15 * big), r: rr(0, 6), vr: rr(-12, 12), fy: y - 14 }); if (i < 9 * S) part({ k: 'em', x, y: y + 8, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v * .85, g: 520, life: rr(.35, .9), s: rr(1.4, 2.8) }); }
    for (let i = 0, m = 1 + Math.round(2 * big); i < m; i++) part({ k: 'sm', x: x + rr(-.4, .4) * R, y: y + rr(.2, .8) * R, vx: rr(-10, 26), vy: rr(16, 44) * sk, life: rr(1.6, 2.8) * (1 + .2 * big), s: rr(.5, .9) * R, gr: 30 * sk, a: .26, f: i & 3, d: .5, dirt: 1 });
  }
  const GUTS = [.62, .42, .38], BILE = [.86, .92, .42];        // 尸堆里翻起来的；胀气的肚子里那股浊气
  // 一团火带着烟：火先灭、烟后散
  const ball = (x, y, s, life, fire, a) => part({ k: 'bf', n: 'smoke' + (Math.random() * 2 | 0), x, y, vx: rr(-4, 9), vy: rr(5, 14), life, s, a, fire, r: rr(-.3, .3), fl: Math.random() < .5 });
  const burst = (x, y, R) => { dep.z = null; ball(x, y, R * rr(1.25, 1.6), rr(.7, 1.1), 1.1, .85); flash(x, y, R * 3, [1, .7, .36], .8, .16); snd.flak(x); };
  const pool = e => { const [x, y] = sxy(e.x, e.y, e.z); part({ k: 'fb', x, y: y + 16, life: .4, s: e.r * 1.7, a: rr(0, TAU) }); flash(x, y + 20, e.r * 4, [1, .55, .2], 1.6, .35); for (let i = 0; i < 14; i++) { const a = rr(.2, 2.95), v = rr(80, 260); part({ k: 'em', x, y: y + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, g: 420, life: rr(.4, .9), s: rr(2.4, 5) }); } snd.whoosh(); };
  const flares = e => { snd.toss(1); for (let i = 0; i < e.n; i++) chutes.push({ x: e.x + (i - (e.n - 1) / 2) * 330 + rr(-30, 30), z: .5, y0: 470 + rr(-30, 40), t: -.25 * i, T: e.T, p: rr(0, 6) }); };
  // 每一帧：火箭拖的烟
  const trail = (dt,rigs) => { bud = 0; for (let i = late.length - 1; i >= 0; i--) { const L = late[i]; if ((L[0] -= dt) > 0) continue; late[i] = late[late.length - 1]; late.pop(); const [, e, a] = L; impact(e.hx, e.hy, a, e.h, e.p, e.g, e.th & 1, e.hz, e.i < 0); if (e.h < 4 && Math.random() < .45) snd.hit(Math.min(e.h, 2), e.hx); if (e.h > 0 && Math.abs(e.x1 - e.hx) > 14) impact(e.x1, e.y1, a, 1, e.p * .7, e.g, e.th & 2, e.hz); } for (const s of sim.shells) { if (s.t < 0 || !s.rocket && !(s.big > 2)) continue; const u = s.t / s.T, [x, y] = sxy(lerp(s.x0, s.x1, u), sim.shellY(s, u), lerp(s.z0, s.z1, u)); if (Math.random() < dt * (s.rocket === 2 ? 46 : 60)) {const p={ k: 'sm', x: x + rr(-3, 3), y: y + rr(-3, 3), vx: rr(-8, 8), vy: rr(-4, 14), life: rr(.6, 1.3), s: s.rocket === 2 ? 10 : 6, gr: 18, a: .32, f: (Math.random() * 4) | 0 };rigs?.trail(s,p,x,y);part(p);} } };
  let lit=false,depthT=-1;
  function weaponEvent(e){
    if(e.t==='broadside'){
      const x=cam.left+cam.vw*.72;
      for(let j=-1;j<=1;j++){
        const u=x+96*j+rr(-22,22),q=rr(.75,1.25);
        flash(u,318,325*q,[1,.37,.075],1.9,.3+.12*q,25,null,0,0,1);
        part({k:'salvo',x:u,y:322+rr(-3,4),z:1,life:.26+.16*q,w:q});
      }
      snd.gunfar(SUP.iowa);return;
    }
    const [x,y]=sxy(e.x,e.y||0,e.z);
    if(e.t==='missile'){snd.rocket(x);flash(x,y,144,[1,.61,.24],1.8,.14);return;}
    if(e.t==='depth'){
      // 连片落水只响一次，各自保留向上冲起的水花。
      if(sim.t>=depthT||sim.t<depthT-1){snd.depth?.(x);depthT=sim.t+.14;}
      const k=e.g==='rbu'?1.3:.88;
      for(let i=0;i<20;i++){
        const v=rr(210,520)*k;
        part({k:'wd',x:x+rr(-8,8),y:y+2,vx:rr(-64,64),vy:v,g:760,life:v/385,s:rr(2,6)*k});
      }
      // 水柱：底下粗、越高越细，冲到顶就散成水雾落回来。每一发高矮、歪向哪边都不一样
      const h=k*rr(.75,1.3),lean=rr(-26,26);
      for(let i=0;i<8;i++){const u=i/7;part({k:'sm',wet:1,x:x+rr(-6,6)*(1-u),y:y+3+u*16*h,vx:lean*u+rr(-7,7),vy:(60+390*u)*h*rr(.88,1.08),dg:3.1,life:rr(.5,.72)+.22*u,s:(17-9*u)*k*rr(.85,1.2),sq:rr(1.5,2.3),gr:10+20*u,a:.52-.2*u,f:i&3});}
      for(let i=0;i<7;i++){const a=(i+rr(-.4,.4))/7*TAU;part({k:'sm',wet:1,x:x+Math.cos(a)*9*k,y:y+2+Math.sin(a)*5*k,vx:Math.cos(a)*rr(50,85)*k,vy:Math.sin(a)*rr(18,34)*k,dg:3.6,life:rr(.5,.85),s:rr(9,15)*k,sq:.42,gr:24,a:.4,f:i&3});}
      return;
    }
    if(e.t==='lase'){
      smoke(x,y,1,e.hot?8:4,{a:e.hot?.34:.19,vy:25});
      if(e.hot&&!e.air&&e.y<60&&Math.random()<.24)decal(e.x,e.z,23,23);
      if(e.hot)for(let i=0;i<3;i++)part({k:'em',x,y,vx:rr(-75,75),vy:rr(25,116),g:480,life:rr(.12,.36),s:rr(1,2.2)});
      return;
    }
    if(e.t==='ion'){
      const [u,v]=sxy(e.tx,e.ty,e.tz),[a,b]=sxy(e.end,e.ey,e.tz);
      part({k:'ion',x,y,u,v,x1:a,y1:b,life:.24});
      flash(x,y,158,[.76,.89,1],2.1,.13,24,null,0,0,e.z);
      for(let i=0;i<15;i++){
        const f=i/21;
        part({k:'sm',x:lerp(x,u,f),y:lerp(y,v,f)+rr(-3,3),z:lerp(e.z,e.tz,f),vx:rr(20,104),vy:rr(5,18),life:rr(.38,1.2),s:19-14*f,gr:19,a:.28,f:i&3});
      }
      for(const h of e.hits)impact(...sxy(...h),.06,1,4300,'rgun',1,h[2],true);
      shake(2.1);snd.railgun?.(x);
    }
  }
  function weaponLight(E,X,ps,nl,rigs){
    const ice=[.79,.9,1],white=[1,.98,.92];
    const segment=(x,y,u,v,w,k)=>E(X.trail,(x+u)/2,(y+v)/2,Math.hypot(u-x,v-y),w,Math.atan2(v-y,u-x),ice,k);
    let on=false;
    if(GUN.laws&&sim.phase==='night')for(const s of sim.slots){
      if(!s.on||!s.r||s.G?.line!=='laser'||!s.ray)continue;
      on=true;
      const q=s.ray,p=q.p,tip=rigs.nozzle(s),x=tip?.x??p.x+p.z*SHX,y=tip?.y??p.y+p.z*SHY,u=q.x+q.z*SHX,v=q.y+q.z*SHY;
      if(nl>.03)segment(x,y,u,v,1.18,.28*nl*q.k);
      if(['rain','snow','storm','fog','bolt'].includes(sim.wxId)||sim.fogT>0){
        for(const f of [.12,.45,.81])segment(lerp(x,u,f),lerp(y,v,f),lerp(x,u,f+.11),lerp(y,v,f+.11),1.4,.18*q.k);
      }
      E(X.soft,u,v,4.4,4.4,0,white,2.9*q.k);
      E(X.glow,u,v,23,23,0,q.hot?[1,.61,.31]:ice,.86*q.k);
    }
    if(lit!==on){lit=on;snd.laser?.(on);}
    for(const p of ps){
      if(p.k==='ion'){
        const t=1-p.t/p.life;
        segment(p.x,p.y,p.u,p.v,2.5,.73*t);segment(p.u,p.v,p.x1,p.y1,2.1,.47*t);
        E(X.soft,p.x,p.y,57,31,0,ice,2.8*t*t);
        E(X.glow,p.x,p.y,142,108,0,ice,1.28*t*t);
      }else if(p.k==='salvo'){
        const t=1-p.t/p.life;
        // 炮口在海平线后头，只看得见贴着水面横着闪的一片
        E(X.glow,p.x,p.y,370*p.w,64*p.w,0,[1,.34,.06],1.2*t);
        E(X.soft,p.x,p.y,104*p.w,11*p.w,0,[1,.72,.34],1.3*t*t);
      }
    }
  }
  return { shot, burst, impact, toss, launch, boom, pool, flares, trail, weaponEvent, weaponLight };
}
// 飞着的炮弹长什么样：[图, 长, 高]
export const shellArt = (X, s) => {
  if (s.lure) return [X.sup.lure, 24, 25]; if (s.g==='rbu') return [X.rocket,24,6]; if (s.sk === 'rs') return [X.rocket, 26, 6]; if (s.bomb) return [X.shell, 46, 15]; if (s.sk) { const K = SUP[s.sk]; return K.rocket ? [X.rocket, 30 + 10 * K.big, 6 + 2 * K.big] : K.drop ? [X.shell, 54, 22] : [X.round, 15 + 7 * s.big, 5.4 + 2.4 * s.big]; }
  const G = GUN[s.g]; if (!G) return [X.shell, 17, 6.8]; if (G.kind === 'stick') return [X.stick, 13, 5]; if (G.kind === 'tube') return [X.rocket, 24, 5.6]; if (G.kind === 'gun') return [X.round, 13 + 4 * (G.k || 1), 4 + 1.6 * (G.k || 1)]; if (G.line === 'gren') return [X.gren, 8, 4.8]; const k = s.k || 1; return [X.shell, 14.5 * k, 5.2 * k]; };
export const isStick = s => !s.sk && GUN[s.g]?.kind === 'stick';
// 自动放技能：k 该不该放
export const wants = (k, sim) => { const a = sim.alive, p = sim.pile; switch (k) { case 'log': return p > .5; case 'drum': return p > .3 && a > 120; case 'flare': return !(sim.lumT > 0) && a > 120; case 'glare': return p > .5; case 'hose': return p > .55; case 'dozer': return p > .5; case 'rally': return a > 300 || p > .55; case 'rapid': return a > 400; case 'lure': return a > 150; default: return a > 900; } };
