// 后院里的鼠鼠：不在墙上、没出远门的都在这儿。派去盖房的跑到工地抡锤子、上脚手架、运料；种地的锄地浇水；砍树的砍一阵扛回来；造枪的在工坊跟前敲；没活的吃饭、烤火、打牌、看书、打盹。
// 只管样子，不碰数值。加一样活动：FR 里写用哪几格，spots() 里写在哪儿；画在 tools/paint/camp.py 的 DAILY
import { hammerDown, nailX, nailY } from './rig-actions/camp-time.js'; import { RK } from './base.js';
import { BLD, ZK, FORD, baseOf } from './site.js'; import { at, toW, PLOTS, STOVEAT, PXU } from './lot.js'; import { NODE, route } from './path.js'; import { WIN } from './weather.js';
const R = Math.random, rr = (a, b) => a + (b - a) * R(), one = L => L[(R() * L.length) | 0], cyc = (n, s, k) => t => n + ((t * s) | 0) % k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FR = {
  serve: cyc('x.cooks',3,3), eat: cyc('x.dine', 5, 4), read: t => 'x.lrd' + (t % 6 < 3 ? 0 : t % 6 < 5.6 ? 1 : 2), teach: t => 'x.ltc' + [0, 1, 0, 2][(t * .8 | 0) % 4], listen: (t, s) => 'x.lls' + (s > .72 && t % 7 < 1.6 ? 2 : (t * .5 + s * 5 | 0) % 3 === 1 ? 1 : 0),
  chop: t => { const u = t % 1.5; return 'x.lch' + (u < .5 ? 0 : u < .62 ? 1 : u < 1.1 ? 2 : 3); }, clean: t => 'x.lcl' + [0, 1, 2, 1][(t * 2.6 | 0) % 4], hang: cyc('x.lhg', 1.3, 2), knock: t => { const u = t % .8; return 'x.lhm' + (u < .36 ? 0 : u < .44 ? 1 : 2); },
  till: t => { let u = t % 1.08, k = 0; for (const a of [.42, .1, .22]) { if (u <= a) break; u -= a; k++; } return 'x.farmh' + k; }, pour: cyc('x.farmp', 5, 2), stir: t => `x.cookt${((t * 1.2) % 1 * 4) | 0}`, bind: t => `x.nurb${(t * 3.2 | 0) % 3}`, chart: t => `x.docc${(t * 1.1 | 0) % 4}`, sick: (t, s) => `x.pat${(t * .4 + s) % 1 < .72 ? 0 : 1}`,
  card: (t, s) => 'x.lcd' + ((t + s * 6) % 5 < 1.1 ? 1 : 0), play: cyc('x.lgt', 2.4, 2), warm: (t, s) => 'x.lwm' + ((t * .4 + s * 3 | 0) % 2), nap: t => 'x.nap' + [0, 1, 2, 1, 0, 3][(t * 1.6 | 0) % 6], wash: cyc('x.wash', 10, 6), look: cyc('x.look', 1.4, 4), idle: cyc('x.idle', 2, 4),
};
// 去哪儿都走小路（path.js）；绕菜地那一圈是闲逛、追着跑的地方
const RING = NODE.slice(0, 14);
const workplace = {工坊:'shop',研究所:'lab',医务室:'med',训练场:'board',林地:'saw',探索队:'radio'};
const workWalk = {医务室:'x.nurw',菜地:'x.farmw',伙房:'x.cookw'};
const burden = {'x.lca':'lca','x.cookw':'cookw','x.docw':'docw','x.nurw':'nurw','x.farmw':'farmw','x.farms':'sow'};
// 旧格和动作各选一次；同一张睡格既可能是床上的长睡，也可能是路边打盹。
const daily = {
  eat:()=> 'dine', clean:(f,b)=>b==='ammo'?'clean':'sweep',
  nap:(f,b,night)=>b==='beds' || night && f.long ? 'sleep':'nap'
};
// farm.py 的锅口，单位和鼠的画笔相同。挑离自然握勺位置最近的锅。
const stove=at(...STOVEAT), pots=[[[2,61]],[[-6,66],[31,66]],[[-52,74],[52,72]],[[-32,80],[56,83]]];
const anchors={
  stir(o,L) {
    const list=pots[L.yard.stoveLv];
    if (!list) return;
    const dx=(stove[0]-o.x)/RK, dy=(o.y+o.up-stove[1])/RK;
    const [x,y]=list.length>1 && Math.abs(Math.abs(dx+list[1][0])-65)<Math.abs(Math.abs(dx+list[0][0])-65) ? list[1] : list[0];
    o.dir=dx+x<0?-1:1; o.externalPot=true; o.potX=Math.abs(dx+x); o.potY=dy-y;
  },
  bind(o,L) {
    // 护士站在担架左前方，包扎点取躺姿肩胯之间，床高只加在伤员一侧。
    const p=L.L.find(q=>q.role==='sick' && !q.hide && Math.abs(q.x-o.x-23)<1 && Math.abs(q.y-o.y-5)<1);
    o.wrapX=((p?.x??o.x+23)-o.x-12*RK)*o.dir/RK;
    o.wrapY=(o.y+o.up-(p?.y??o.y+5)-(p?.up??1))/RK-28;
  },
  dine(o,L,f,b) {
    if (b!=='table') return;
    // life.py 的桌面高 16.6，近排和远排分别够到最靠近自己的那块木板。
    const y=L.yard.pos(f.destination)[1], depth=o.y<y?2.6:17.4;
    o.bowlY=(o.y+o.up-y-(16.6+.826*depth)*1.2*ZK(f.destination))/RK;
  }
};
const hasRoom = (s,k) => s.bLv(k) && (!s.upOf(k) || s.upOf(k).mod) && s.spotOf(k);
// 工地上各站哪儿（舞台上的像素，离地基中心多少）：左边敲、右边敲、来回运料、上脚手架
const JOB = [[-104, 40, 1], [108, 44, -1], [18, 60, 1], [-52, 40, 1]], FRONT = [[-96, 52, 1], [34, 60, -1], [-34, 60, 1], [98, 52, -1], [0, 70, 1], [-140, 44, 1], [140, 46, -1]], TREE = [[438, 166, 1], [500, 164, -1], [1540, 560, 1], [1606, 556, -1], [392, 172, 1], [540, 172, -1]].map(p => [...toW(p[0], p[1]), p[2]]), WALLGATE = toW(1700, 316);
export class Life {
  constructor(sim, yard) { this.sim = sim; this.yard = yard; this.L = []; this.K = []; this.departing = []; this.time = 0; }
  // 一处盖好的房子：离它多少的地方在画面哪儿。a、b 是搭景时的平面坐标
  by(k, a, b, up = 0) { const p = this.yard.pos(k), z = 1.2 * ZK(k); return [p[0] + (a + .391 * b) * z, p[1] + .826 * b * z, up * z]; }
  front(k, i) { const p = this.yard.pos(k), f = FRONT[i % FRONT.length], z = BLD[k].S === 'M' ? .72 : 1; return [p[0] + f[0] * z / PXU, p[1] - f[1] * z / PXU, 0, f[2] < 0]; }
  // 先对应实际工位，再从该处挑动作。
  workplace(r,role) {
    const S=this.sim, type=workplace[role];
    if (!type) return role==='sick' ? S.quarters(r,S.sick()) : '';
    return role!=='探索队' && S.siteAt(r,role) || S.kin(type)[0] || '';
  }
  // 每隔一轮去取料、送饭或查收物资。工作时和休息时都用同一张小路网。
  delivery(f,r) {
    const S=this.sim, R=f.role==='工坊' && f.site ? S.runningAt(f.site) : [], job=R[(r?.id||0)%(R.length||1)];
    if (f.role==='工坊' && job) return job.k==='ammo' ? 'ammo' : 'depot';
    if (f.role==='伙房') return this.mood(r,false).meal && S.bLv('table') ? 'table' : (S.bLv('smoke') ? 'smoke' : 'table');
    if (f.role==='探索队') return 'depot';
    if (f.role==='林地') return 'depot';
    if (f.role==='菜地' && S.plots.some(p=>p.c && p.g>.75)) return 'stove';
    return '';
  }
  // 这只现在能去的地方：[x, y, 抬高, 朝左, 做什么, 多想去]。同一种盖了几份就几份都能去；rest 是歇一会儿，不去干活的地方
  spots(f, r, night, rest) {
    const S = this.sim, open = k => S.kin(k).filter(q => hasRoom(S,q) && (rest || !f.site || workplace[f.role]!==k || f.site===q)), h = k => open(k).length, o = [], a1 = (q, a, b, up, l, act, w = 1) => { const [x, y, u] = this.by(q, a, b, up); o.push([x, y, u, l, act, w, q]); }, f1 = (q, n, acts, w = 1) => { for (let i = 0; i < n; i++) { const [x, y, u, l] = this.front(q, i); o.push([x, y, u, l, acts[i % acts.length], w, q]); } }, add = (k, ...a) => open(k).forEach(q => a1(q, ...a)), fr = (k, ...a) => open(k).forEach(q => f1(q, ...a));
    if (!rest && f.trip) {
      if (f.trip==='stove') o.push([...at(STOVEAT[0]-42,STOVEAT[1]-50),0,0,'wash',1]);
      else f1(f.trip,4,f.trip==='table' ? ['serve'] : f.trip==='smoke' ? ['hang','look'] : f.trip==='ammo' ? ['clean','knock'] : ['look','read']);
      return o;
    }
    if (!rest) switch (f.role) {
      case '工坊': if (h('shop')) { for (const q of open('shop')) if (S.bLv(q) === 1) { a1(q, -62, 1, 11, 0, 'clean'); a1(q, -14, -13, 0, 0, 'clean'); a1(q, 38, -15, 0, 1, 'knock'); } else f1(q, 7, S.runningAt(q).some(j=>j.k==='fix') ? ['clean','knock','clean'] : ['knock','clean']); } break;
      case '探索队': if (h('radio')) fr('radio', 5, ['read','listen','look','clean']); break;
      case '研究所': if (h('lab')) fr('lab', 6, S.cur ? ['read','teach','read','listen'] : ['read','look']); break;
      case '训练场': if (h('board')) { add('board', 10, -3, 0, 0, 'teach', 9); for (const [a, b] of [[-28, 4], [-56, 6], [-84, 3], [-42, -18], [-70, -16]]) add('board', a, b, 10, 0, 'listen'); } break;
      case '医务室': if (h('med')) {
        const patients=S.sick();
        this.beds(f.site).forEach((q,i)=>{
          if (i<patients.filter(p=>S.quarters(p,patients)===f.site).length)
            o.push([q[0]-23,q[1]-5,0,0,r.lv>4?'chart':'bind',14,f.site]);
        });
        fr('med',6,['chart','read','look']);
      } break;
      case '伙房': for (const [u, v, l, act] of [[-34, -9, 0], [52, -12, 0], [-92, -16, 1], [-64, -34, 0], [22, -40, 1], [-22, -64, 0, 'wash'], [84, -46, 1, 'wash'], [-108, -58, 0, 'eat']]) o.push([...at(STOVEAT[0] + u, STOVEAT[1] + v), 0, l, act || 'stir', 1]); break;
      case '菜地': { const N = S.openN; for (let i = 0; i < N; i++) { const [u, v] = PLOTS[FORD[i]]; o.push([...at(u + rr(-28, 28), v - 33), 0, R() < .5, S.plots[FORD[i]].c && R()<.65 ? 'pour':'till', S.plots[FORD[i]].c ? 3:1]); } break; }
      case '林地': if (h('saw')) {
        add('saw', -55, -14, 0, 0, 'chop', 2);
        add('saw', 49, -16, 0, 1, 'chop', 2);
        add('saw', 3, -24, 0, 0, 'knock', 1);
        if (!f.shifts || f.shifts%3===0) fr('saw',5,['chop','knock']);
      }
      if (f.shifts && f.shifts%3===0) for (const [x,y,l] of TREE) o.push([x,y,0,l<0,'chop',3]);
      break;
    }
    if (o.length) return o;
    // 累不累、天黑没黑、下没下雨、冷不冷，决定更想去哪：烤火有棚子，下雨天冷都往那儿凑；困了回窝；露天的地方下雨没人待
    const Z = this.mood(r, night), warm = (night ? 2.6 : 1) * (1 + 2.4 * Z.wet + 1.2 * Z.cold), sleep = .5 + 5 * Z.sleepy, dry = 1 - .85 * Z.wet;
    if (h('fire') && !S.guests.length) for (const [a, b, up, l, act, w] of [[-50, 12, 8, 0, 'warm', 3], [-54, -3, 8, 0, 'play', 3], [48, 14, 8, 1, 'eat', 3], [44, -1, 8, 1, 'warm', 3], [-10, 35, 7, 0, 'read', 2], [12, 36, 7, 1, 'warm', 2]]) add('fire', a, b, up, l, act, w * warm);
    if (h('table')) for (const [a, b, up, l, act, w] of [[-40, -11, 9, 0, 'eat', 5], [-14, -11, 9, 1, 'eat', 5], [12, -11, 9, 0, 'read', 3], [38, -11, 9, 1, 'eat', 5], [-26, 26, 8, 0, 'eat', 4], [20, 26, 8, 1, 'eat', 4]]) add('table', a, b, up, l, act, night ? w * .3 : w * (Z.meal ? 5 : rest ? 1.6 : 1 - .6 * Z.sleepy));
    for (const q of open('beds').filter(q=>q===S.quarters(r))) if (S.bLv(q) === 1) for (const [a, b, l] of [[-74, -12, 0], [-22, -16, 1], [30, -14, 0], [80, -10, 1]]) a1(q, a, b, 3, l, 'nap', 1.6 * sleep * dry); else { f1(q, 5, ['nap', 'look', 'read', 'idle', 'wash'], 1.6 * dry); const p = this.yard.pos(q); for (let i = 0; i < 4; i++) o.push([p[0] - 26 + i * 17, p[1] - 34, 0, 0, 'in', 1.3 * sleep * (1 + Z.wet)]); }
    if (rest && o.length) return o;        // 干活中间歇一会儿：就这三处
    if (h('depot')) for (const [a, b, l, act] of [[-42, -18, 0, 'look'], [6, -20, 1, 'read'], [46, -17, 0, 'idle']]) add('depot', a, b, 0, l, act, dry); if (h('ammo')) for (const [a, b, l, act] of [[-24, -14, 0, 'clean'], [22, -15, 1, 'knock']]) add('ammo', a, b, 0, l, act, 1.4 * dry); if (h('radio')) for (const [a, b, l, act] of [[-14, -14, 0, 'listen'], [20, -15, 1, 'read']]) add('radio', a, b, 0, l, act, 1.4 * dry);
    for (const [x, y, l, act, w] of [[1136, 300, 0, 'look', 1], [520, 420, 1, 'idle', 1], [470, 210, 0, 'read', 1], [870, 330, 0, 'wash', 1], [1230, 372, 1, 'look', 1], [620, 700, 0, 'nap', .7], [1190, 610, 1, 'idle', 1]]) { const p = toW(x, y); o.push([p[0], p[1], 0, l, act, w * (night ? .4 : 1) * dry * (1 - .7 * Z.sleepy)]); }
    return o;
  }
  // 这会儿的样子：困（精力低、天黑了）、淋不淋得着、冷不冷
  mood(r, night) { const S = this.sim, en = r.en ?? 100, wet = clamp((S.wet || 0) * 1.6, 0, 1); const u = S.phase === 'day' && S.dayLen > 0 ? S.pt / S.dayLen : 0; return { meal: u > .38 && u < .56 || u > .84, sleepy: clamp((60 - en) / 55 + (night ? .45 : 0), 0, 1), wet, cold: S.season === WIN ? 1 : 0 }; }
  // 派了活的也不是一直干（12-27 她说“你上班干活不休息啊”）：干两三样就去烤火、睡一会儿、上饭棚吃饭，歇够了回去接着干；到饭点、累了、天黑了、露天下着雨歇得更勤。只是样子，产量照算
  tea(f, r, night) { if (f.role === '休息' || !(f.stint > 0) && f.stint !== undefined) return f.role !== '休息'; if (f.stint === undefined) { const Z = this.mood(r, night), out = f.role === '林地' || f.role === '菜地' || f.role === '训练场'; f.stint = Math.max(1, Math.round(rr(2, 4.6) * (1 - .5 * Z.sleepy) * (Z.meal ? .6 : 1) * (out ? 1 - .5 * Z.wet : 1))); } f.stint--; return false; }
  // 病床：帐篷里头和门前几张担架
  beds(site) { return this.sim.kin('med').filter(k=>(!site || site===k) && this.sim.spotOf(k)).flatMap(m => [[[-28, -26]], [[-66, -34], [62, -34]], [[-98, -44], [24, -44], [78, -44]], [[-126, -48], [-10, -48], [44, -48], [100, -48]]][this.sim.bLv(m) - 1].map(([a, b]) => { const q = this.by(m, a + 5, b); return [q[0], q[1] + 10]; })); }
  who() { const S = this.sim, W = []; for (const r of S.rats) { if (r.out || r.at === '据点' || this.yard.crossing.has(r.id) || this.yard.cooks.some(c=>c.id===r.id)) continue; const wall = S.slots.some(s => s.r === r || s.lds.includes(r)); if (r.hurt) { W.push([r, 'sick']); continue; } if (wall) continue; W.push([r, r.at]); } if (S.bLv('fire')) for (const r of S.guests) W.unshift([r,'访客']);
    return W.sort((a,b)=>+(a[1]==='休息')-+(b[1]==='休息')).slice(0,44); }
  // 访客围坐火边。名字和命中区域都跟着角色的实际位置移动。
  byFire(f, r, now) {
    const i = this.sim.guests.indexOf(r);
    const [a,b,dir] = [[-51,-11,0],[59,-12,1],[-12,-39,0],[41,-53,1],[-66,-53,0]][i];
    const [x,y] = this.by('fire',a,b);
    const act = r.core ? one(['eat','look','idle']) : one(['warm','eat','read','look','play']);
    f.sp = [x,y,i < 2 ? 6 : 0,dir,act];
    f.home = this.sim.spotOf('fire');
    f.index = i;
    if (now || Math.hypot(x-f.x,y-f.y) < 4) { f.x = x; f.y = y; f.q = []; this.sit(f); }
    else f.q = route(f.x, f.y, x, y);
  }
  // 营地里点到了谁（炊事班、小队里正走着的不算）
  ratAt(x, y) {
    let to = null, best = 1;
    for (const f of this.L) {
      if (f.role === '访客' || f.hide || !f.walk && f.act === 'in') continue;
      const d = ((x - f.x) / 20) ** 2 + ((y - f.y - (f.up || 0) - 17) / 24) ** 2;
      if (d < best) { best = d; to = f; }
    }
    return to;
  }
  visitorAt(x,y) {
    let target, best = 1;
    for (const f of this.L) {
      if (f.role !== '访客' || !this.sim.visitor(f.id)) continue;
      const d = ((x-f.x)/23)**2 + ((y-f.y-f.up-13)/21)**2;
      if (d < best) { best = d; target = f; }
    }
    return target;
  }
  // 找下一件事做。now：直接摆在那儿，不走过去
  next(f, r, now, changed=false) {
    const S = this.sim, night = S.phase !== 'day', rest = !now && !changed && this.tea(f, r, night); if (rest) f.stint = undefined; f.on = 0; f.up = 0; f.box = 0; f.wk = R() * 9; f.t = rr(8, 20);
    f.hide=0;
    f.destination=''; f.door=null;
    f.site=this.workplace(r,f.role);
    f.home=S.spotOf(f.site);
    f.uniform='';
    const dest=!changed && !now && !rest && !f.trip && f.shifts%3===2 && this.delivery(f,r);
    f.trip=dest && (dest==='stove' || hasRoom(S,dest)) ? dest : '';
    f.shifts=changed ? 0 : (f.shifts||0)+1;
    if (f.role === '访客') {
      this.byFire(f, r, now);
      return;
    }
    if (f.role === '工地') { const u = S.ups.find(u => u.cr.includes(f.id)); if (u) { this.toSite(f, u, now); return; } }
    if (f.role === 'sick') { const patients=S.sick(), i = patients.filter(p=>S.quarters(p,patients)===f.site).indexOf(r), b = this.beds(f.site)[i]; if (b) { f.sp = [b[0], b[1], 1, 0, 'sick', 1]; f.x = b[0]; f.y = b[1]; f.q = []; f.act = 'sick'; f.up = 1; f.t = 6; f.hide = 0; } else f.hide = 1; f.t = 4; return; } f.hide = 0;
    // 天黑了没活的去睡：进屋就看不见了
    if (night && (rest || f.role==='休息') && R() < .3 + .4 * this.mood(r, night).sleepy && S.bLv('beds')) { const B = S.kin('beds').filter(q=>S.spotOf(q)).map(q => this.yard.pos(q)).sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.y) - Math.hypot(b[0] - f.x, b[1] - f.y)), p = this.yard.pos(S.quarters(r)) || B[0] || toW(1040,325); f.sp = [p[0] + rr(-30, 30), p[1] - 34, 0, 0, 'in', 1]; f.t = rr(20, 50); if (now) { f.x = f.sp[0]; f.y = f.sp[1]; f.act = 'in'; f.q = []; } else f.q = route(f.x, f.y, f.sp[0], f.sp[1]); return; }
    const used = this.L.filter(q => q !== f && q.sp).map(q => q.sp), C = this.spots(f, r, night, rest).filter(s => !used.some(u => Math.hypot(u[0] - s[0], u[1] - s[1]) < 9)); if (!C.length) { const p = RING[(R() * 12) | 0]; C.push([p[0] + rr(-20, 20), p[1] + rr(-10, 10), 0, R() < .5, one(['look', 'idle']), 1]); }
    let T = 0; const W = C.map(s => { const w = s[5] / (1 + (f.x === undefined ? 0 : Math.hypot(f.x - s[0], f.y - s[1]) / 420)); T += w; return w; }); let q = R() * T, i = 0; while (i < C.length - 1 && (q -= W[i]) > 0) i++; const s = f.sp = C[i]; if (s[4] === 'nap' || s[4] === 'in' || s[4] === 'warm') f.t = rr(18, 40);
    f.uniform = !rest && (f.role==='医务室' && r.lv>4 ? 'x.docw' : workWalk[f.role]) || '';
    // 记住院子和门前位置，建筑搬迁、拆除时重算路线。
    f.destination=s[6];
    f.door=S.spotOf(f.destination);
    if (f.trip && !now) {
      f.q=route(f.x,f.y,s[0],s[1]);
      f.box=!f.uniform;
      return;
    }
    // 砍下来的扛回实际派驻的伐木场。
    if (!now && f.role==='林地' && f.act==='chop') {
      const d=this.yard.pos(f.site);
      if (d && Math.hypot(f.x-d[0],f.y-d[1])>100) {
        f.q=[['box'], ...route(f.x,f.y,d[0],d[1]-40),['drop'], ...route(d[0],d[1]-40,s[0],s[1])];
        return;
      }
    }
    if (now) { f.x = s[0]; f.y = s[1]; f.q = []; this.sit(f); } else f.q = route(f.x, f.y, s[0], s[1]);
  }
  sit(f) { f.since=this.time; f.long=f.t>=18; f.box=0; const s = f.sp; f.act = s[4]; f.up = s[2]; f.dir = s[3] ? -1 : 1; f.walk = 0; }
  // 去工地：头一只左边敲，第二只右边，第三只来回运料，第四只上脚手架；菜地就锄地；城墙和塔是往墙那边搬料
  toSite(f, u, now) {
    const S = this.sim, i = u.cr.indexOf(f.id); f.u = u; f.ix = i; f.act = 'idle'; f.t = 1e9; if (u.k === 'wall') { f.haul = 1; f.full = 0; const p = toW(1240, 330 + 10 * i); if (now) { [f.x, f.y] = p; } f.q = now ? [] : route(f.x, f.y, ...p); f.sp = [p[0], p[1], 0, 0, 'wall', 1]; return; }
    f.haul = i === 2 ? 2 : 0; let p, l = 0; if (u.k === 'land') {
      p = toW(u.pos.x + [-35,12,-43,32][i], u.pos.y + [8,29,-33,-15][i]);
      f.sp = [p[0],p[1],0,1,'till',1];
      f.haul = 0;
    } else if (u.k === 'farm') { const N = this.yard.workPlots(), [a, b] = PLOTS[N[i % N.length]]; p = at(a + (i > 1 ? 20 : -14), b); l = i & 1; f.sp = [p[0], p[1], 0, l, 'till', 1]; f.haul = 0; }
    else { const [x, y] = this.yard.pos(u.k), D = BLD[u.k], j = JOB[i], z = D.S === 'M' ? .72 : 1; p = [x + j[0] * z / PXU, y - j[1] * z / PXU]; f.sp = [p[0], p[1], 0, j[2] < 0, 'knock', 1]; } if (now) { f.x = p[0]; f.y = p[1]; f.q = []; } else f.q = route(f.x, f.y, ...p);
  }
  work(f, dt) {
    const u = f.u, S = this.sim; f.wk += dt; f.on = 0; f.up = 0;
    if (f.haul === 1) { f.full = !f.full; f.box = f.full; f.q = f.full ? [[...WALLGATE]] : route(f.x, f.y, toW(1240, 330)[0] + rr(-20, 20), toW(1240, 330)[1]); return; }
    if (f.haul === 2) { const [x, y] = this.yard.pos(u.k) || [f.x, f.y]; f.full = !f.full; f.box = f.full; if (!f.full) this.yard.dust(f.x, f.y, 3, 12, .6); f.q = f.full ? [[x + 14, y - 46]] : [[x + (x < -1600 ? 172 : -172), y - 56]]; return; }
    if (f.act!==f.sp[4]) { f.since=this.time; f.hit=0; }
    f.act = f.sp[4]; f.dir = f.sp[3] ? -1 : 1; if (f.act === 'knock') { const D = BLD[u.k], p = 1 - u.left / u.w; if (!u.compact && f.ix === 3 && D?.S === 'L' && p > .18) { f.on = u; f.up = 48; }
      const down=this.old ? f.wk%.8>.44 : hammerDown({act:'knock',seed:f.id,who:f.r.core,time:this.time-(f.since||0)});
      if (down && !f.hit && R()<.5) this.yard.dust(f.x+(this.old?16:nailX*RK)*f.dir,f.y+(this.old?14:-nailY*RK)+f.up,1,3,.35);
      f.hit=down;
    }
  }
  // 从原位置沿营地小路去城门。离开营地视图后也要走完，切回来不再重新生成。
  toGate(ids) {
    for (let i = this.L.length - 1; i >= 0; i--) {
      const f = this.L[i];
      if (!ids.includes(f.id)) continue;
      this.L.splice(i,1);
      if (f.hide || !f.walk && f.act === 'in') continue;
      const q = route(f.x,f.y,...WALLGATE);
      let length = 0, x = f.x, y = f.y;
      for (const [a,b] of q) { length += Math.hypot(a-x,b-y); x = a; y = b; }
      Object.assign(f,{q,walk:1,up:0,on:0,box:0,uniform:null,sp:null,u:null,pace:Math.max(115,length/8)});
      this.departing.push(f);
    }
  }
  step(dt, on) {
    this.time+=dt;
    for (let i = this.departing.length - 1; i >= 0; i--) {
      const f = this.departing[i];
      this.walk(f,dt);
      if (!f.q.length || !f.r.out && !this.yard.cooks.some(c=>c.id===f.id)) this.departing.splice(i,1);
    }
    if (!on) { this.off = 1; return; } const W = this.who(), M = new Map(W.map(q => [q[0].id, q])), first = this.off || !this.started, night = this.sim.phase !== 'day'; if (this.off) this.L.length = 0; this.off = 0; this.started = true; if (night !== this.nt) { this.nt = night; for (const f of this.L) if (!f.q.length && f.role !== '工地') f.t = Math.min(f.t, rr(.5, 9)); }
    const rescan = (this.scan=(this.scan||0)-dt)<=0;
    if(rescan) this.scan=.45;
    for (let i=this.L.length-1;i>=0;i--) if (!M.has(this.L[i].id)) this.L.splice(i,1);
    for (const [r,role] of W) {
      let f=this.L.find(q=>q.id===r.id);
      if (!f) {
        f={id:r.id,r,role,sd:R(),dir:1,q:[],wk:0,act:'idle',up:0};
        const on=this.yard.landed;
        if (!first) [f.x,f.y]=on?.id===r.id ? on.at : toW(1590,330);
        this.next(f,r,first || role==='访客');
        if (first) f.t*=R();
        this.L.push(f);
        continue;
      }
      const S=this.sim, guest=role==='访客', moved=guest ? f.home!==S.spotOf('fire') :
        f.home!==S.spotOf(f.site) || f.door!==S.spotOf(f.destination);
      const changed=guest ? f.index!==S.guests.indexOf(r) :
        role==='工地' ? !f.u || !S.ups.includes(f.u) || f.u.cr.indexOf(f.id)!==f.ix :
        f.site && !S.bLv(f.site) || rescan && f.site!==this.workplace(r,role);
      if (f.role===role && !moved && !changed) continue;
      const seated=guest && f.role===role && moved;
      Object.assign(f,{role,since:this.time,u:null,stint:undefined,trip:'',walk:0,q:[]});
      this.next(f,r,seated,true);
    }
    this.kids(dt); for (const f of this.L) { if (f.q.length) this.walk(f, dt); else if (f.role === '工地' && f.u) this.work(f, dt); else { f.wk += dt; if ((f.t -= dt) <= 0) this.next(f, M.get(f.id)[0], 0); } }
  }
  walk(f, dt) { const [x, y] = f.q[0]; if (x === 'box' || x === 'drop') { f.box = x === 'box' ? 1 : 0; f.q.shift(); if (!f.q.length) this.sit(f); return; } const a = x - f.x, b = y - f.y, d = Math.hypot(a, b), st = (f.pace || (f.box ? 58 : f.u ? 84 + (f.haul ? 0 : Math.min(120, d * .55)) : 66)) * dt;        // 去工地是跑过去的，离得远跑得快
    f.walk = 1; f.up = 0; f.on = 0; if (d <= st + .2) { f.x = x; f.y = y; f.q.shift(); if (!f.q.length) { f.walk = 0; if (f.role !== '工地' && f.sp) this.sit(f); } } else { f.x += a * st / d; f.y += b * st / d; if (Math.abs(a) > 2) f.dir = a < 0 ? -1 : 1; f.wk += st / 26; } }
  // 鼠崽：鼠窝二级以后有两三只，追着跑，跑一阵停下来喘口气。天黑了回屋
  kids(dt) {
    const S = this.sim, K = this.K; if (S.phase !== 'day' || S.bMax('beds') < 2) { K.length = 0; return; } if (!K.length) for (let i = 0; i < (S.bMax('beds') > 2 ? 3 : 2); i++) K.push({ c: [9, 3, 12][i], wk: R(), dir: 1, q: [], t: .2 + i * .34, x: RING[9][0] + i * 14, y: RING[9][1] }); const A = K[0];
    for (const k of K) { if (!k.q.length) { k.run = 0; k.wk += dt; if ((k.t -= dt) > 0) continue; if (k === A) { const n = RING[(R() * 12) | 0], P = route(A.x, A.y, n[0] + rr(-20, 20), n[1] + rr(-8, 8)); K.forEach((q, i) => { q.nx = P.map(([a, b]) => [a + rr(-9, 9), b + rr(-5, 5)]); q.t = i * .34; }); A.t = 0; } if (k.nx) { k.q = k.nx; k.nx = null; } else k.t = .1; continue; }
      const [x, y] = k.q[0], a = x - k.x, b = y - k.y, d = Math.hypot(a, b), st = 118 * dt; k.run = 1; if (d <= st + .2) { k.x = x; k.y = y; k.q.shift(); if (!k.q.length) k.t = k === A ? rr(1.4, 3.6) : .1; } else { k.x += a * st / d; k.y += b * st / d; if (Math.abs(a) > 2) k.dir = a < 0 ? -1 : 1; k.wk += st / 24; } }
  }
  // 要画的：{ n 哪一格, x, y, up 抬多高, fl 朝左, c 毛色, k 多大, on 在哪处脚手架上 }。点点和奶油用他们自己的图
  list() {
    const out=[];
    for (const k of this.K) {
      const n=k.run?'x.run'+(((k.wk%1)*8)|0):'x.idle'+((k.wk*3|0)%4);
      out.push({n,x:k.x,y:k.y,up:0,fl:k.dir<0,c:k.c,k:.66,actor:k,who:'x',dir:k.dir,seed:100000+k.c,time:this.time,act:k.run?'run':'idle'});
    }
    for (const f of this.departing.length ? this.L.concat(this.departing) : this.L) {
      if (f.hide || f.id===this.yard.inHand || !f.walk && f.act==='in') continue;
      const w=f.r.core || 'x', fl=f.dir<0, carry=f.box?'x.lca':f.uniform, b=baseOf(f.destination || f.sp?.[6]);
      let n=f.walk ? (carry || w+'.walk')+(((f.wk%1)*8)|0) : (FR[f.act] || FR.idle)(f.wk,f.sd);
      if (w!=='x' && !f.walk) n=n.replace(/^x\.(nap|wash|look|idle|dine)/,w+'.$1');
      if (w!=='x' && fl) n=n.replace(/^(\w+\.(?:walk|run|nap|idle))(\d)$/,'$1L$2');
      // 只在进田的最后一段撒种，路上仍扛锄头，不改派工和路线。
      const sow=carry==='x.farmw' && f.sp?.[4]==='till' && f.q.length===1 && Math.hypot(f.x-f.sp[0],f.y-f.sp[1])<65;
      const act=f.walk ? (sow?'sow':burden[carry] || 'walk') : daily[f.act]?.(f,b,this.sim.phase!=='day') || (FR[f.act]?f.act:'idle');
      const o={n,x:f.x,y:f.y,up:f.up||0,fl,c:n.startsWith('x.')?f.r.coat:-1,on:f.on||0,id:f.id,
        actor:f,who:w,dir:f.dir,act,seed:f.id,time:this.time-(f.since||0)};
      anchors[act]?.(o,this,f,b);
      out.push(o);
    }
    return out;
  }
}
