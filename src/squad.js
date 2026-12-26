// 探索小分队：编制、配枪、去哪、过几夜回来、路上的事、带回什么。图纸碎片也在这儿管。挂在 Sim 上用；进出城门的样子在 scene.js，界面在 campui.js
// 加地点：PLACE 里插一行；加事件：EVENT 里插一行。存档记的是 id
import { LINES, GUN } from './arms.js';
import { SUP } from './support.js';
import { CROP } from './camp.js';
import { rand, rr, clamp } from './base.js'; import { KP, ROOM } from './rats.js'; import { AUT } from './weather.js';
export const SQUAD_N = 8, FULL_N = 25;        // 第几夜起有小分队、第几夜满编
// 步兵班九只：班长带两个火力组（组长、机枪手、榴弹手、步枪手），照美军步兵班；班长和组长拿冲锋枪（12-26 她要的，二战德军班长配 MP 40、英军配汤姆逊和司登）。没满编的时候先出一个火力组四只
export const ROLE = [['班长', 's'], ['组长', 's'], ['机枪手', 'a'], ['榴弹手', 'g'], ['步枪手', 'r'], ['组长', 's'], ['机枪手', 'a'], ['榴弹手', 'g'], ['步枪手', 'r']], TEAM4 = [1, 2, 3, 4], FILL = [...TEAM4, 0, 5, 6, 7, 8];       // 人不满 9 只的时候按这个先后补位置
export const RL = { s: 'smg', r: 'rifle', a: 'lmg', g: 'gren' }, RN = { s: '冲锋枪', r: '步枪', a: '轻机枪', g: '榴弹' }, HAND = new Set(['stick', 'mills', 'rg', 'pzf100', 'm79', 'rpg7', 'm32', 'carlg']), SHOTG = new Set(['w1897', 'm1014', 'aa12', 'ks23']);        // 架着打的自动榴弹发射器背不走；突击兵那条线里的霰弹枪不算冲锋枪
// d 多危险（一到五颗星），t 去几夜，n 第几夜起能去。part、rp：等于最近一夜收入的几倍；food 带回多少份食材；bp 几片图纸；luck 遇上幸存者的机会
export const PLACE = {
  farm: { n: '河边农庄', d: 1, t: 2, at: 1, get: '食材、种子、活鸡', part: .12, food: 8, of: ['rice', 'wheat', 'pumpkin', 'pea', 'potato', 'berry', 'corn', 'tomato', 'cabbage'], seed: 1, hen: 1, luck: .12 },
  town: { n: '对岸村子', d: 2, t: 2, at: 1, get: '零件、罐头、幸存者', part: .4, food: 4, of: ['can', 'can', 'rice', 'egg'], luck: .45, fall: 1 },
  clinic: { n: '镇卫生院', d: 2, t: 3, at: 1, get: '药品、医生', part: .25, food: 3, of: ['can', 'shroom', 'egg'], med: 3, luck: .45, pro: 'doc' },
  rail: { n: '铁路货场', d: 3, t: 3, at: 14, get: '大量零件、成箱罐头', part: 1.1, food: 7, of: ['can', 'can', 'wheat', 'rice'], luck: .12 },
  radio: { n: '电台山', d: 3, t: 4, at: 18, get: '研发点，发现新地点', part: .15, rp: 1.6, food: 4, of: ['shroom', 'shroom', 'can'], find: 1, luck: .15 },
  depot: { n: '陆军仓库', d: 4, t: 4, at: 26, get: '枪械图纸、研发点', part: .5, rp: .7, food: 3, of: ['can'], bp: 2, kind: 'gun', luck: .15, pro: 'vet' },
  yard: { n: '造船厂', d: 4, t: 5, at: 34, get: '火炮图纸、大量零件', part: 1.5, rp: .2, food: 3, of: ['can'], bp: 2, kind: 'art', luck: .1 },
  lab: { n: '军工研究所', d: 5, t: 6, at: 46, get: '最稀有的图纸、研发点', part: .6, rp: 2, food: 2, of: ['can', 'shroom'], bp: 4, kind: 'top', luck: .1, pro: 'vet' },
};
export const PRO = { farm: ['农夫', '照看菜园时收获额外 +10%'], cook: ['厨师', '在炊事班时做饭效率额外 +8%'], doc: ['医生', '可派往医务室，做手术和查房'], vet: ['老兵', '入队时 8 级以上'] };
// 路上的事。c：三个选项，n 按钮，d 会怎样，risk 受伤的机会，g 得到什么（part/rp 是最近一夜收入的几倍），k 收获乘几倍，late 晚几夜，t 结果。bold 班长勇气高的时候多半挑第几个
export const EVENT = {
  barn: { n: '粮仓里有动静', x: '门虚掩着，里面有东西在蹭墙。', c: [{ n: '进去查看', d: '大米 +6，可能有鼠受伤', risk: .3, g: { food: { rice: 6 } }, t: '清掉三只丧尸，扛出六袋大米。' }, { n: '从窗口打一发榴弹', d: '没有危险，粮食只剩一半', g: { food: { rice: 3 } }, t: '屋顶掀了一块，捡回三袋能吃的。' }, { n: '绕开', d: '搜附近的院子，少量零件', g: { part: .08 }, t: '搜了两户院子，找到一些零件。' }] },
  bridge: { n: '桥头有只鼠在招手', x: '拖着一条伤腿，后面路上有几十只丧尸。', c: [{ n: '接上它', d: '幸存者 +1，返回时会被追击', chase: 1, g: { sv: 1 }, t: '架着它一起走。身后一直跟着几只。' }, { n: '呼叫炮击', d: '幸存者 +1，野战炮今晚前两分钟无法使用', gun: 1, g: { sv: 1 }, t: '炮弹落在桥头，路清干净了，它跟上了队伍。' }, { n: '留下口粮', d: '食材 −1，下次成功率提高', eat: 1, luck: 1, t: '它躲进了磨坊，在地图上标了一条近路。' }] },
  truck: { n: '货车还能发动', x: '车斗里有东西，发动机一响附近都听得见。', c: [{ n: '修好开回来', d: '收获翻倍，晚一夜返回', late: 1, k: 2, t: '修了大半夜，车能走了。' }, { n: '拆零件带走', d: '零件', g: { part: .3 }, t: '轮子也卸了两个。' }, { n: '不碰它', d: '继续赶路', t: '按时到了下一站。' }] },
  cellar: { n: '地窖的门从里面锁着', x: '敲了三下，里面也敲了三下。', c: [{ n: '等它们开门', d: '可能遇到幸存者', p: .65, g: { sv: 1 }, t: '门开了一条缝，先递出来一盏油灯。', f: '等到天黑也没开。' }, { n: '撬开', d: '罐头 +4，可能有鼠受伤', risk: .3, g: { food: { can: 4 } }, t: '里面没人，水管在响。架子上还剩四个罐头。' }, { n: '留张字条', d: '标明城墙的位置，继续赶路', luck: 1, t: '字条塞进了门缝。' }] },
  fog: { n: '起雾了', x: '二十米外什么都看不见，路两边都有脚步声。', c: [{ n: '原地等雾散', d: '晚一夜返回，没有危险', late: 1, t: '背靠背坐了一夜，天亮雾就散了。' }, { n: '贴着河走', d: '继续赶路，可能有鼠受伤', risk: .22, g: { food: { shroom: 3 } }, t: '摸着河堤走出来，顺手采了一兜蘑菇。' }, { n: '丢下一半东西跑', d: '收获 −30%', k: .7, t: '跑得很快，东西少了一截。' }] },
  coop: { n: '鸡棚塌了一半', x: '里面还有鸡在叫，外面守着五六只丧尸。', c: [{ n: '打进去', d: '活鸡 +2，可能有鼠受伤', risk: .28, g: { hens: 2 }, t: '一只夹在腋下，一只装进背包，叫了一路。' }, { n: '引开丧尸', d: '活鸡 +1', g: { hens: 1 }, t: '敲着饭盒把丧尸带远了，回头抱走一只。' }, { n: '只捡鸡蛋', d: '鸡蛋 +4', g: { food: { egg: 4 } }, t: '后墙有个洞，伸手摸出来四个。' }] },
  tank: { n: '路边有辆坦克', x: '履带断了，舱盖开着。', c: [{ n: '拆炮弹和工具', d: '零件，晚一夜返回', late: 1, g: { part: .55 }, t: '拆了整整一天，能用的都装上了。' }, { n: '找随车手册', d: '研发点', g: { rp: .25 }, t: '座位底下压着两本，纸都脆了。' }, { n: '用它的机枪开路', d: '下一段路更安全', luck: 1, t: '还剩半条弹链，打完了才走。' }] },
  post: { n: '邮局', x: '分拣台上堆着没寄出去的包裹。', c: [{ n: '一个个拆', d: '随机食材和零件', g: { part: .12, any: 5 }, t: '拆出来腊肉、扳手和一盒蜡笔。' }, { n: '只找军邮', d: '有机会得到图纸碎片', p: .4, g: { bp: 1 }, t: '一个牛皮纸筒里卷着半张图纸。', f: '都是家信，放回去了。' }, { n: '不停留', d: '继续赶路', t: '天黑前多走了五里。' }] },
  boat: { n: '岸边有条小船', x: '能装下整支小队，桨少一支。', c: [{ n: '顺流走', d: '提前一夜返回', late: -1, t: '用枪托划，省了一整天的路。' }, { n: '过河搜对岸', d: '收获 +50%，可能有鼠受伤', risk: .3, k: 1.5, t: '对岸没人去过，东西都还在。' }, { n: '拆了当柴', d: '零件', g: { part: .06 }, t: '钉子也起下来带走了。' }] },
  horde: { n: '前面路上全是丧尸', x: '几百只，走得很慢，朝城墙的方向。', c: [{ n: '趴着等它们过去', d: '晚一夜返回，没有危险', late: 1, t: '趴了大半夜，一声没出。' }, { n: '从中间穿过去', d: '零件和研发点，很可能有鼠受伤', risk: .55, g: { part: .3, rp: .15 }, t: '打空了一半弹药，冲过去了。' }, { n: '记下数量和路线', d: '研发点', g: { rp: .12 }, t: '数到四百多，画了张图。' }] },
  stove: { n: '烟囱在冒烟', x: '一栋小屋，窗户钉了木板。', c: [{ n: '敲门', d: '可能遇到幸存者', p: .55, g: { sv: 1 }, t: '开门的手里还拿着锅铲。', f: '屋里没人，灶上的水烧干了。' }, { n: '用口粮换东西', d: '食材 −1，得到药品', eat: 1, g: { food: { med: 2 } }, t: '从门缝里换出来两包药。' }, { n: '不打扰', d: '继续赶路', t: '在门口放了一捆柴。' }] },
  orchard: { n: '果园没人收', x: '草莓烂了一半，另一半正好。', c: [{ n: '采满背包', d: '草莓 +4', g: { food: { berry: 4 } }, t: '吃的比装的多。' }, { n: '挖几株带走', d: '获得草莓种子', g: { seed: 'berry' }, t: '连土一起挖，用雨衣包着。' }, { n: '在这儿过夜', d: '小分队全体恢复体力，晚一夜返回', late: 1, k: 1.2, t: '第二天走得很快。' }] },
};
const EVK = Object.keys(EVENT), AT = { farm: ['barn', 'coop', 'orchard', 'bridge', 'fog', 'stove'], town: ['bridge', 'truck', 'cellar', 'post', 'horde', 'stove'], clinic: ['cellar', 'fog', 'stove', 'post', 'bridge'], rail: ['truck', 'tank', 'horde', 'fog', 'boat'], radio: ['fog', 'horde', 'stove', 'orchard', 'tank'] };
const ART = new Set(['aa', 'aamg', 'ig', 'mortar', 'siege']);
// 拼一张图纸要几片：看它是第几级
export const shNeed = id => { const r = (GUN[id] || SUP[id]).rank; return r <= 3 ? 3 : r <= 5 ? 4 : r <= 7 ? 5 : 6; };
export const BPS = [...LINES.flatMap(l => l.guns).filter(g => g.bp).map(g => g.id), ...Object.keys(SUP).filter(k => SUP[k].bp)];
const GP = [0, 1.6, 2.4, 2.9, 3.6, 4.1, 4.6, 4.8, 5];
export const Squad = {
  get squadOn() { return this.night >= SQUAD_N; }, get sqSize() { return this.night >= FULL_N ? 9 : 4; }, get sqMax() { return 1 + (this.ck('team2') ? 1 : 0); },
  sqInit() { this.sqs = []; this.sqK = 0; this.bpS = {}; this.found = []; this.sqAuto = null; this.sqGun = {}; this.sqLuck = 0; this.sqLog = []; this.nPart = 0; this.nRP = 0; },
  spot0(k) { const P = PLACE[k]; return this.night >= P.at || this.found.includes(k); },
  // 对岸村子沦陷以后更危险，能找到的也更多
  fell(k) { return PLACE[k].fall && (this.prog || 0) > 3.3 ? 1 : 0; }, stars(k) { return PLACE[k].d + this.fell(k); },
  // ---- 配枪：只用步枪、轻机枪、单兵榴弹。研发好的随便拿，图纸造的要仓库里有 ----
  sqGuns(r) { return LINES.find(l => l.id === RL[r]).guns.filter(g => this.has(g.id) && (r !== 'g' || HAND.has(g.id)) && (r !== 's' || !SHOTG.has(g.id)) && (!g.bp || this.rack[g.id] > 0)); },
  sqGunOf(r) { const L = this.sqGuns(r); return L.find(g => g.id === this.sqGun[r]) || L.reduce((a, g) => !a || g.rank >= a.rank && !g.bp ? g : a, null) || GUN[{ s: 'mp18', r: 'gew98', a: 'lewis', g: 'stick' }[r]]; },
  // 默认派谁：后勤里会这样枪的、等级高的先上
  // 空闲几只就派几只，4 到 9 只都能出门（她 12-26 说第二支“无论后勤鼠有多少,依旧显示后勤鼠不够”：原来差一只满 9 就只肯派 4 只）
  sqWant(free = this.sqFree().length) { return Math.max(4, Math.min(this.sqSize, free)); },
  // 后勤的都在哪：[能出发的, 外出的, 派了活的, 受伤的]
  sqWhere() { let a = 0, o = 0, k = 0, h = 0; for (const r of this.rats) { if (r.core || this.postOf(r)) continue; if (r.out) o++; else if (r.hurt) h++; else if (KP[r.job]) k++; else a++; } return [a, o, k, h]; },
  sqPickMem(skip = []) { const roles = FILL.slice(0, this.sqWant(this.sqFree().length - skip.length)).sort((a, b) => a - b), L = this.sqFree().filter(r => !skip.includes(r)), out = []; for (const i of roles) { const c = RL[ROLE[i][1]]; let b = -1, bs = -1; L.forEach((r, j) => { const v = (r.cls === c ? 30 : r.cls === 'loader' ? -20 : 0) + r.lv - 15 * this.tired(r) + (i === 0 || i === 1 || i === 5 ? .4 * r.st[2] : 0); if (v > bs || b < 0) { bs = v; b = j; } }); if (b < 0) return null; out.push([i, L.splice(b, 1)[0].id]); } return out; },
  sqFree() { return this.bench().filter(r => !r.core && !KP[r.job]); },
  sqPow(mem) { let g = 0, l = 0; for (const [i, id] of mem) { const k = ROLE[i][1], r = this.ratOf(id); if (!r) continue; g += GP[this.sqGunOf(k).rank]; l += .035 * r.lv + (r.cls === RL[k] ? .25 : 0) + .02 * (r.st[1] + r.st[2] - 11); } const n = mem.length || 1; return g / n + l / n + (-.15 + .08 * (n - 4)) + ((this.camp.food.ration || 0) >= 2 ? .5 : (this.camp.food.wheat || 0) >= 2 ? .25 : 0); },
  sqP(k, mem) { return clamp(1 / (1 + Math.exp(-.9 * (this.sqPow(mem) + .35 * this.sqLuck - this.stars(k) + 1))) + .03 * this.ck('guide') + (this.postE('radio') > 3 ? .04 : 0), .05, .97); },
  sqGo(k, mem) {
    if (!this.squadOn || this.phase !== 'day' || !this.spot0(k) || this.sqs.length >= this.sqMax || this.sqs.some(s => s.pl === k)) return false; mem = mem || this.sqPickMem(); if (!mem || mem.length < 4 || mem.some(([, id]) => { const r = this.ratOf(id); return !r || r.out || r.hurt || this.postOf(r); })) return false;
    const P = PLACE[k], p = this.sqP(k, mem), t = P.t, ev = [], pool = (AT[k] || EVK).slice(); for (let i = 0; i < (t > 3 ? 2 : 1); i++) ev.push([this.night + Math.min(t - 1, 1 + i * 2), pool.splice((rand() * pool.length) | 0, 1)[0]]); { const F = this.camp.food; if ((F.ration || 0) >= 2) F.ration -= 2; else if ((F.wheat || 0) >= 2) F.wheat -= 2; } this.sqLuck = 0;
    const s = { id: ++this.sqK, pl: k, mem, p, go: this.night, back: this.night + t, ev, bag: { part: 0, rp: 0, food: {}, hens: 0, seed: [], sv: 0, bp: 0 }, k: 1, hurt: 0, chase: 0, log: [], era: this.sqGunOf('r').rank < 2 ? 1 : this.sqGunOf('r').rank < 4 ? 2 : 3, guns: Object.keys(RL).map(r => this.sqGunOf(r).id) };
    for (const [, id] of mem) this.ratOf(id).out = s.id; this.sqs.push(s); this.tune(); this.emit('sqgo', { s }); return true;
  },
  // ---- 路上的事 ----
  sqBold(s) { const r = this.ratOf(s.mem[0][1]); return r ? r.st[2] + .1 * r.lv : 5; },
  sqAsk() { return this.sqs.find(s => s.ask) || null; },
  sqPick(s, c) {
    if (!s.ask) return false; const E = EVENT[s.ask.k], q = E.c[c], B = s.bag, ok = q.p === undefined || rand() < q.p; if (q.eat) { const f = ['can', 'potato', 'rice', 'carrot'].find(f => this.camp.food[f] > 0); if (f) this.camp.food[f]--; } let txt = ok ? q.t : q.f;
    if (ok) { const g = q.g || {}; B.part += Math.round((g.part || 0) * this.baseP()); B.rp += Math.round((g.rp || 0) * this.baseR()); for (const f in g.food || {}) B.food[f] = (B.food[f] || 0) + g.food[f]; for (let i = 0; i < (g.any || 0); i++) { const f = ['can', 'can', 'rice', 'wheat', 'egg', 'shroom'][(rand() * 6) | 0]; B.food[f] = (B.food[f] || 0) + 1; } B.hens += g.hens || 0; if (g.seed) B.seed.push(g.seed); B.sv += g.sv || 0; B.bp += g.bp || 0; }
    if (q.k) s.k *= q.k; if (q.late) s.back = Math.max(this.night + (this.phase === 'day' && s.back > this.night ? 1 : 0), s.back + q.late); if (q.chase) s.chase = 1; if (q.luck) s.p = Math.min(.97, s.p + .1); if (q.gun && this.sup.field) this.cd.field = Math.max(this.cd.field || 0, 120 + this.dayLen - this.pt);
    if (q.risk && rand() < q.risk * (1.25 - .5 * s.p)) { s.hurt++; txt += '一只鼠鼠受了伤。'; } s.log.push([E.n, q.n, txt]); s.ask = null; this.emit('sqdone', { s, txt, n: E.n }); return true;
  },
  sqStep(dt) {
    if (!this.sqs.length && !this.sqAuto) return; if (this.phase !== 'day') return; const a = this.sqAsk(); if (a) { if ((a.ask.t -= dt / Math.max(1, this.spd || 1)) <= 0) this.sqPick(a, a.ask.b); }
    else if (this.pt > 6) for (const s of this.sqs) { const e = s.ev[0]; if (e && e[0] <= this.night && s.back > this.night) { s.ev.shift(); const E = EVENT[e[1]], b = this.sqBold(s); let q = b > 7 ? 0 : b > 5 ? (rand() * 2) | 0 : 1 + ((rand() * 2) | 0); s.ask = { k: e[1], t: 8, b: q }; this.emit('sqev', { s, k: e[1] }); break; } }
    for (const s of this.sqs) if (s.back <= this.night && !s.in && this.pt > this.dayLen - 13) { s.in = 1; if (s.chase || rand() < .35 && !s.quiet) this.sqChase(s); this.emit('sqin', { s }); } for (const s of [...this.sqs]) if (s.in && this.pt > this.dayLen - 4.5) this.sqHome(s);
    if (this.sqAuto && this.squadOn && this.pt > 9 && this.pt < this.dayLen - 9 && this.sqs.length < this.sqMax) for (const k of this.sqAuto) if (this.sqs.length < this.sqMax && !this.sqs.some(s => s.pl === k)) this.sqGo(k);
  },
  // 后面跟着几只：从路尽头跑进来，值班的接应
  sqChase(s) { s.quiet = 1; const n = 4 + ((rand() * 5) | 0); for (let i = 0; i < n; i++) { const z = rr(.2, .85), i2 = this.add(rand() < .3 ? 1 : 0, Math.min(this.spawnX, 1180) + rr(0, 160), (z * 10) | 0); if (i2 >= 0) { this.sp[i2] *= 1.25; this.hp[i2] *= .8; } } },
  baseP() { return Math.max(260, this.nPart || 0); }, baseR() { return Math.max(60, this.nRP || 0); },
  // 回来了：算这一趟成没成，东西入库，伤的去歇着，捡回来的入队
  sqHome(s) {
    const P = PLACE[s.pl], B = s.bag, ok = rand() < s.p, big = .5 + s.mem.length * .056, k = big * s.k * (ok ? 1 : .5) * (1 + .4 * this.fell(s.pl)), g = { part: Math.round((P.part || 0) * this.baseP() * k * rr(.85, 1.15)) + B.part, rp: Math.round((P.rp || 0) * this.baseR() * k * rr(.85, 1.15)) + B.rp, food: { ...B.food }, hens: B.hens, seed: [...B.seed], bp: {}, sv: [], hurt: [], ok, pl: s.pl, log: s.log, n: this.night - s.go };
    for (let i = 0, n = Math.round((P.food || 0) * k * (this.season === AUT ? 1.2 : 1) * (1 + this.postV('depot'))); i < n; i++) { const f = P.of[(rand() * P.of.length) | 0]; g.food[f] = (g.food[f] || 0) + 1; } if (P.med) g.food.med = (g.food.med || 0) + Math.max(1, Math.round(P.med * k)); if (P.hen) g.hens += ok ? 1 + (rand() < .5) : rand() < .3 ? 1 : 0;
    if (P.seed && (ok || rand() < .4)) { const L = Object.keys(CROP).filter(c => !this.camp.seed.includes(c) && !g.seed.includes(c)); if (L.length) g.seed.push(L[(rand() * L.length) | 0]); } const nb = (P.bp ? P.bp * s.k * big * (ok ? 1 : .5) : ok && rand() < .12 ? 1 : 0) + B.bp; g.bp = this.shardIn(P.kind || 'gun', Math.floor(nb) + (rand() < nb % 1 ? 1 : 0));
    if (P.find && ok) { const L = Object.keys(PLACE).filter(q => !this.spot0(q)); if (L.length) { this.found.push(L[0]); g.found = L[0]; } }
    const nd = P.pro === 'doc' && !this.rats.some(r => r.pro === 'doc') ? 1 : 0; let sv = B.sv + (rand() < (P.luck + nd * .15 * (this.camp.dk || 0)) * (ok ? 1 : .4) ? 1 : 0); if (nd) this.camp.dk = (this.camp.dk || 0) + 1; while (sv-- > 0) { const r = this.svNew(P); if (r) g.sv.push(r.id); }
    const n = s.hurt + (ok ? 0 : 1 + ((rand() * 2.4) | 0)), M = s.mem.map(q => this.ratOf(q[1])).filter(Boolean); for (const r of M) { delete r.out; r.trips = (r.trips || 0) + 1; r.hp = Math.min(this.hpOf(r), 80); this.gain(r, (26 + 9 * this.lv) * 1.15 * Math.max(1, g.n)); } for (const r of [...M].sort(() => rand() - .5).slice(0, n)) { this.injure(r, .4, 1 + ((rand() * 2) | 0), 40); r.home = -1; g.hurt.push(r.id); }
    this.sqs.splice(this.sqs.indexOf(s), 1); this.gainAll(g); this.fillLd(); this.sqLog.unshift(g); this.sqLog.length = Math.min(6, this.sqLog.length); this.emit('sqhome', { s, g });
  },
  // 幸存者：直接入队。农夫、医生、老兵只有这样来
  svNew(P) { if (this.rats.length >= ROOM) return null; let pro = rand() < (P.pro === 'doc' && !this.rats.some(r => r.pro === 'doc') ? .8 : .5) ? P.pro || (P.seed ? 'farm' : null) : null; if (!pro && rand() < .18) pro = ['farm', 'cook', 'doc', 'vet'][(rand() * 4) | 0]; const cls = this.ldLack() > 0 && rand() < .5 ? 'loader' : LINES[(rand() * LINES.length) | 0].id, r = this.cand(cls, .35 + .6 * rand(), pro === 'vet' ? 8 + ((rand() * 6) | 0) : pro === 'doc' ? 6 + ((rand() * 5) | 0) : 1 + ((rand() * 4) | 0)); delete r.cost; r.pro = pro || undefined; r.sv = 1; r.day = this.night; this.rats.push(r); if (pro === 'doc') this.docNew(r); return r; },
  hurtN(n) { return Math.max(1, Math.ceil(n) - (this.ck('medic') ? 1 : 0)); },
  gainAll(g) { if (g.part) { this.money += g.part; this.earned += g.part; } if (g.rp) this.addRP(g.rp); for (const f in g.food || {}) this.camp.food[f] = (this.camp.food[f] || 0) + g.food[f]; if (g.hens) this.camp.hens = Math.min(12, this.camp.hens + g.hens); for (const c of g.seed || []) if (!this.camp.seed.includes(c)) this.camp.seed.push(c); },
  // ---- 图纸 ----
  // 找到 n 片：先补正在拼的那张，再开新的。kind：gun 枪械，art 火炮，top 最稀有的，null 都行
  shardIn(kind, n) { const got = {}; for (let i = 0; i < n; i++) { const L = BPS.filter(id => { const q = GUN[id] || SUP[id], a = ART.has(q.line); return !this.has(id) && (kind === 'gun' ? !a : kind === 'art' ? a : true) && (kind === 'top' ? q.rank >= 5 : q.rank <= Math.max(4, this.rankTop + 2)); }), A = L.length ? L : BPS.filter(id => !this.has(id)); if (!A.length) { this.addRP(Math.round(this.baseR() * .3)); continue; } const on = A.filter(id => this.bpS[id] > 0), T = on.length && rand() < .72 ? on : A, id = T[(rand() * T.length) | 0]; got[id] = (got[id] || 0) + 1; this.bpS[id] = (this.bpS[id] || 0) + 1; if (this.bpS[id] >= shNeed(id)) { this.done.add(id); this.emit('bpdone', { id }); } } return got; },
  // 图纸造的一共有几件：架着的加仓库里的
  own(id) { return this.slots.reduce((a, s) => a + (s.g === id ? 1 : 0), 0) + (this.rack[id] || 0); },
  // ---- 过一天 ----
  sqDay(won) { if (won) { const p = this.earned - (this.e0 ?? this.earned), r = (this.rpA || 0) - (this.r0A ?? (this.rpA || 0)); if (p > 0) this.nPart = this.nPart ? Math.round(this.nPart * .4 + p * .6) : Math.round(p); if (r > 0) this.nRP = this.nRP ? Math.round(this.nRP * .4 + r * .6) : Math.round(r); } },
  sqNight() { this.e0 = this.earned; this.r0A = this.rpA || 0; for (const s of [...this.sqs]) { if (s.ask) this.sqPick(s, s.ask.b); if (s.back <= this.night) this.sqHome(s); } },
};
