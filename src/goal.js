// 左上角那张单子。做到了自己打勾，没有惩罚，做完给点材料。挂在 Sim 上用
import { MAPID, of } from './realm.js';
import { GUN } from './arms.js'; import { clsOf, atOf, heavy, nameOf } from './goods.js'; import { BLD } from './site.js'; import { PLACE } from './scout.js'; import { bossName } from './boss.js'; import { WK } from './base.js'; import { SEAT } from './rats.js';
const G = (t, now, need, go = '', gv = null) => ({ t, now, need, go, gv }), bl = (k, l = 1) => ({ ...G(l > 1 ? `${BLD[k].n}升到 ${l} 级` : `建造${BLD[k].n}`, s => s.bLv(k), l, 'camp'), bk: k }), rats = n => G('拥有鼠鼠', s => s.rats.length, n, 'rats'), wall = l => ({ ...G(l > 1 ? `城墙升到 ${l} 级` : '升级城墙', s => s.wall, l, 'camp'), bk: 'wall' }), gun = (n, t, f, go = 'shop') => G(t, s => s.inv.filter(q => q.hp > 0 && f(q.g)).length, n, go), seat = (k, n = 1) => ({ ...G(`${k}安排鼠鼠`, s => s.seated(k).length, n, k === '林地' || k === '伙房' ? 'camp' : k === '研究所' ? 'lab' : 'rats'), sk: k }), trip = n => G('完成探索', s => s.sqs[0].won + s.sqs[1].won, n, 'map'), cl = c => id => clsOf(id) === c, at = h => id => atOf(id) >= h && !heavy(id), lv = (l, n) => G(`${l} 级鼠鼠`, s => s.rats.filter(r => r.lv >= l).length, n, 'rats'), hv = (n, t, h) => gun(n, t, id => heavy(id) && atOf(id) >= h, 'map');
// 前期以实际完成的动作推进。岗位、制作和装备的记录不会因调岗或损坏被抹掉。
const action = (name, test, target) => ({ ...G(name, test, 1, 'camp'), target });
const rifle = s => s.inv.some(q => clsOf(q.g) === 'rifle');
const staffed = (k) => ({ ...seat(k), now: s => +(s.milestones[k] || s.seated(k).length > 0) });
// 任务编号保留旧存档的含义。可以先做后面的事，不为等庄稼、研究或返程而停工。
const step = (id, g) => ({ ...g, id:'t' + id });
export const TUT = [
  [step('0.0',bl('beds')), step('0.1',bl('fire'))],
  [step('1.0',action('招募篝火访客', s => s.hiredN, 'visitors')), step('1.1',bl('saw')), step('1.2',staffed('林地'))],
  [step('2.0',G('拆回卡车上的机枪', s => +!!s.truck, 1, 'truck')), step('2.1',bl('shop')), step('2.2',wall(1))],
  [step('3.2',{ ...staffed('工坊'), go:'shop', t:'安排工匠', now:s => +(s.milestones.工坊 || s.milestones.hmg || s.seated('工坊').length > 0) }),
    step('3.0',{ ...gun(1,'修好重机枪',cl('hmg')), cl:'hmg', now:s => +!!s.milestones.hmg }),
    step('4.0',bl('farm'))],
  [step('3.1',{ ...staffed('机枪位'), t:'架起重机枪', now:s => +!!s.milestones.manned }),
    step('4.1',staffed('伙房')), step('5.0',bl('lab'))],
  [step('5.1',staffed('研究所')), step('5.2',bl('radio')), step('4.2',action('收获第一茬菜', s => s.cropN, 'farm'))],
  // 专精：岗位对上他的本行，再给一只定下主职
  [step('10.0',{ ...G('安排对口岗位', s => s.rats.filter(r => r.job && SEAT[r.at]?.[1] === r.job).length, 3, 'rats'), fit:1 }),
    step('10.1',{ ...G('选定一只鼠鼠的专精', s => +!!s.milestones.spec, 1, 'rats'), spec:1 })],
  [step('7.2',action('改造一座建筑', s => +!!s.milestones.refit, 'refit')),
    step('6.0',G('派出探索小队', s => s.tripN || 0, 1, 'map')), step('7.0',bl('med'))],
  [step('6.1',bl('depot')), step('8.0',{ ...G('取得步枪图纸', s => +(rifle(s) || [...s.done].some(id => clsOf(id) === 'rifle')),1,'lab'), study:'type38' }),
    step('7.1',{ ...G('接应返程小队', s => s.sqs[0].n + s.sqs[1].n,1,'map'), home:true })],
  [step('8.1',{ ...gun(1,'备好步枪',cl('rifle')), cl:'rifle' }), step('6.2',wall(2)),
    step('8.2',{ ...G('装备步枪', s => +!!s.milestones.rifle,1,'rats'), eq:'rifle' })],
  [step('9.3',{ ...G('补充一批弹药', s => +(s.milestones.ammo || s.res.ammo >= 400),1,'shop'), supply:true }), step('9.0',bl('board'))],
  [step('9.2',{ ...G('学会首个技能', s => +[s.me,...s.rats].some(r => r.sk.length || Object.values(r.learned || {}).some(sk => sk.length)),1,'rats'), learn:1 }), step('9.1',wall(3))]
];
// 后面的一串：没做完的头三样摆在单子上，做完一样补一样，先做哪样都行，一样卡住不耽误别的
// 后三张图各一串，编号带据点的头一个字，跟河湾的不混
const FK = MAPID === 'bay' ? 'f' : MAPID[0] + '_', staffN = (k, t) => G(t, s => s.seated(k).length, 1, 'rats'), known = n => G(`探明 ${n} 个地点`, s => Object.values(s.kn).filter(Boolean).length, n, 'map'), own1 = (id, t) => gun(1, t, q => q === id, 'map'), plan = (k, t) => G(t, s => +!!s.plans[k], 1, 'lab');
export const FREE = of({ bay: [
  rats(10), gun(1, '获得迫击炮', cl('mort'), 'map'), G('研究 1 种特殊弹药', s => Object.keys(s.amk).length, 1, 'lab'), bl('beds', 2), trip(4), bl('shop', 2), gun(4, '拥有轻武器', id => !heavy(id)), bl('farm', 2), gun(1, '获得防空武器', cl('aa'), 'map'), wall(4), lv(3, 3), G('获得支援武器', s => Object.keys(s.sup).length, 1, 'map'),
  bl('depot', 2), gun(3, '拥有半自动步枪', id => ['rsc17','m1','g43','m14','sks','m2c','svt40','stg44'].includes(id)), gun(2, '拥有火炮', cl('mort'), 'map'), wall(5), bl('smoke'), rats(18), trip(10), lv(5, 3), bl('beds', 3), gun(3, '拥有自动武器', id => !heavy(id) && GUN[id]?.rpm > 300), gun(1, '获得马克沁重机枪', id => id === 'maxim10', 'map'), wall(6), G('拥有支援武器', s => Object.keys(s.sup).length, 3, 'map'), wall(7),
  bl('shop', 3), G('造出优秀武器', s => s.inv.filter(q => q.q > 2).length, 2, 'shop'), lv(6, 4), G('找到科学家', s => s.rats.filter(r => r.sci).length, 1, 'map'), bl('lab', 2), gun(3, '拥有防空武器', cl('aa'), 'map'), wall(8), gun(3, '拥有冲锋枪', cl('smg')), lv(6, 6), gun(1, '获得 61-K 高射炮', id => id === 'k61', 'map'), wall(9), trip(25),
  bl('depot', 4), bl('beds', 4), rats(40), bl('shop', 4), gun(1, '获得伊尔-2 攻击机', id => id === 'il2', 'map'), wall(10), lv(7, 3), G('拥有支援武器', s => Object.keys(s.sup).length, 5, 'map'), gun(1, '获得 leIG 18 步兵炮', id => id === 'leig18', 'map'), wall(11), rats(54), trip(50), gun(1, '获得 StG 44', id => id === 'stg44'), bl('shop', 5), gun(1, '获得博福斯 40 毫米高射炮', id => id === 'bofors', 'map'), wall(12)],
  mill: [bl('beds'), bl('shop'), staffN('炉前', '安排鼠鼠到炉前'), G('倒一次钢水', s => +!!s.milestones.pour, 1), bl('radio'), wall(5), known(2), bl('lab'), bl('farm'), rats(14), gun(1, '获得坦克炮塔', cl('tank'), 'map'), known(4), bl('shop', 2), wall(6), plan('ladle2', '研究大号钢包'),
    bl('beds', 2), rats(20), own1('tiger', '获得虎式炮塔'), bl('lab', 2), own1('t54', '获得 T-54 炮塔'), wall(7), known(7), plan('blast2', '研究热风炉'), bl('shop', 3), rats(28), own1('k5', '获得 K5(E) 列车炮'), wall(8), plan('granul', '研究水淬渣'), own1('t72', '获得 T-72 炮塔'), known(10), wall(9), bl('shop', 4), own1('bertha', '获得“大贝尔莎”'), rats(38), own1('leo2', '获得豹2A6 炮塔'), wall(10), known(12), own1('bp44', '获得 BP 44 装甲列车'), wall(11), bl('shop', 5), wall(12)],
  port: [bl('beds'), bl('shop'), staffN('码头', '安排鼠鼠到码头'), staffN('拆船', '安排鼠鼠拆船'), bl('radio'), wall(5), known(2), bl('lab'), rats(16), G('架上舰炮', s => s.slots.filter(q => q.row === 'tank' && q.r && q.g).length, 1, 'rats'), known(4), plan('canning', '研究罐头生产线'), bl('shop', 2), wall(6), own1('hedge', '获得刺猬弹'), own1('rbu', '获得 RBU-6000'), plan('buoy', '研究雾灯浮标'),
    bl('beds', 2), rats(24), own1('creus', '获得 Mle 68 舰炮'), wall(7), bl('lab', 2), known(7), own1('oto76', '获得奥托 76 毫米舰炮'), bl('shop', 3), wall(8), rats(32), own1('iowa', '呼叫“衣阿华”号'), own1('mk45', '获得 Mk 45 舰炮'), known(10), wall(9), bl('shop', 4), own1('ak130', '获得 AK-130 舰炮'), rats(42), wall(10), known(12), wall(11), bl('shop', 5), wall(12)],
  dam: [bl('beds'), bl('shop'), staffN('机房', '安排鼠鼠到机房'), G('开一次闸', s => +!!s.milestones.flood, 1), bl('radio'), wall(5), known(2), bl('lab'), plan('shock', '研究电网'), rats(18), own1('laws', '获得 LaWS 激光炮'), known(4), plan('turbine', '研究水轮机大修'), bl('shop', 2), wall(6), bl('farm', 3),
    bl('beds', 2), rats(26), own1('blitz', '获得“闪击者”电磁炮'), wall(7), plan('gate', '研究快速闸门'), bl('lab', 2), known(7), own1('himars', '获得“海马斯”'), bl('shop', 3), wall(8), rats(36), plan('shock2', '研究高压电网'), own1('helios', '获得 HELIOS 激光炮'), known(10), wall(9), bl('shop', 4), own1('beam', '获得“铁束”激光炮'), rats(46), wall(10), G('找到 32 兆焦电磁炮图纸', s => +s.know('rgun'), 1, 'map'), known(12), wall(11), bl('shop', 5), wall(12)] });
// 有了什么就开了什么：头一回够的时候说一声
const OPN = { 探索: s => s.sqMax > 0, 后排炮位: s => s.seatCap('后排') > 0, 防空炮位: s => s.seatCap('防空位') > 0, 第二支小队: s => s.sqMax > 1, 手推车: s => s.cartOn('hand'), 骡子: s => s.cartOn('mule'), 卡车: s => s.cartOn('truck'), 林场前哨: s => s.seatCap('前哨') > 0, 铁桥贸易站: s => s.mk.on > 0, 炮塔位: s => MAPID !== 'bay' && s.seatCap('炮塔位') > 0 };
export const Goal = {
  // 新手单子走到第几组，走完了是 -1
  get tutN() { if (MAPID !== 'bay') return -1; const D = this.gdone ||= {}; return TUT.findIndex(L => L.some(g => !D[g.id])); },
  get goals() {
    const D = this.gdone ||= {}, T = this.tutN, o = [], put = (g, id) => { const n = D[id] ? g.need : Math.min(g.need, Math.floor((g.now(this) || 0) * 2) / 2); o.push({ ...g, id, i: o.length, n, ok: n >= g.need }); };
    if (T >= 0) TUT[T].forEach(g => put(g, g.id)); else for (let i = 0; i < FREE.length && o.length < 3; i++) if (!D[FK + i]) put(FREE[i], FK + i); return o;
  },
  goalStep() {
    const stage = this.tutN;
    if (stage >= 0) {
      for (const k of ['林地','工坊','伙房','研究所']) if (this.seated(k).length) this.milestones[k] = 1;
      if (this.slots.some(q => q.r && q.r.at === '机枪位' && q.G?.cl === 'hmg')) this.milestones.manned = 1;
      if (Object.values(this.mods).some(v => v.some(Boolean))) this.milestones.refit = 1;
      if (this.inv.some(q => q.hp > 0 && clsOf(q.g) === 'hmg')) this.milestones.hmg = 1;
      if (this.rats.some(r => clsOf(this.gid(r)) === 'rifle')) this.milestones.rifle = 1;
    }
    for (const g of this.goals) if (g.ok && !this.gdone[g.id]) { this.gdone[g.id] = 1; const h = this.hourN; this.add1('part', Math.round(3 + 5 * h ** .8)); this.add1('wood', Math.round(6 + 5 * h ** .7)); this.emit('goal', { n: g.t }); }
    const next = this.tutN;
    if (stage !== next && next >= 0 && !TUT[next].every(g => g.now(this) >= g.need)) {
      this.emit('chapter', { stage:next });
    }
    this.opened();
  },
  opened(q) { const O = this.opd ||= {}; for (const n in OPN) if (!O[n] && OPN[n](this)) { O[n] = 1; if (!q) this.emit('open', { n }); } },
  // 旧存档：已经有的直接算做完，不补奖励；玩了很久的不再走新手单子
  // 单子里后来加进来的：那一组早走过了，就算做完，不把人拉回去
  goalOld() {
    const D = this.gdone ||= {};
    if (this.guideV >= 4) return;
    // 12-31 加的专精那组：已经走过去的不拉回来
    if (this.guideV === 3) { this.guideV = 4; if (['t7.2','t6.0','t7.0'].some(k => D[k]) || TUT.slice(7).some(L => L.some(g => D[g.id]))) D['t10.0'] = D['t10.1'] = 1; return; }
    if (this.guideV === 2) {
      this.guideV = 4;
      D['t10.0'] = D['t10.1'] = 1;
      if (D['t9.0'] || D['t9.1'] || D['t9.2']) D['t9.3'] = 1;
      if (D['t3.0']) D['t3.2'] = 1;
      return;
    }
    const passed = this.night > 30 || Object.keys(D).some(k => /^f/.test(k)) || D['t6.2'];
    for (const k of Object.keys(D)) if (/^t/.test(k)) delete D[k];
    this.guideV = 4;
    TUT.forEach((L, k) => L.forEach(g => {
      if (passed || g.now(this) >= g.need || this.oldMap && (g.bk === 'radio' || k < 4 && g.bk !== 'fire'))
        D[g.id] = 1;
    }));
    FREE.forEach((g,i) => { if (g.now(this) >= g.need) D[FK + i] = 1; });
    this.opened(1);
  },
  // 拆下机枪和图纸，招募由篝火处理。
  get truckOn() { return this.bLv('saw') > 0; },
  truckCrew() {
    return this.rats.filter(r => !r.hurt && !r.out && !r.rt && r.at !== '工地' && !r.lock)
      .sort((a,b) => (a.at !== '休息') - (b.at !== '休息')).slice(0, 2);
  },
  truckWhy() {
    if (!this.truckOn || this.truck || this.truckT) return '无法出发';
    if (this.phase !== 'day' || this.dusk) return '天亮后出发';
    if (this.dayLen - this.pt < Math.min(WK.T + 5, this.dayLen - 2)) return '入夜前赶不回来';
    return this.truckCrew().length ? '' : '没有空闲的鼠鼠';
  },
  truckGo() {
    if (this.truckWhy()) return false;
    const L = this.truckCrew();
    this.truckT = WK.T;
    this.truckL = L.map(r => r.id); for (const r of L) { r.bk1 = r.at; r.at = '休息'; r.out = 1; } this.sync(); this.emit('truck', {}); return true; },
  truckStep(dt) { if (!(this.truckT > 0)) return;
    // 极短白天也要在黄昏前回防。保留卡车事件的往返步态和拆卸进度。
    const pace = this.phase === 'day' && !this.quiet ? Math.max(1,this.truckT / Math.max(dt,this.dayLen - this.pt - 4.5)) : 1;
    if ((this.truckT -= dt * pace) > 1e-8) return; this.truckT = 0; this.truck = 1; for (const id of this.truckL) { const r = this.ratOf(id); if (r) { r.out = 0; r.at = r.bk1 || '休息'; r.bk1 = ''; } } this.done.add('vickers'); delete this.frag.vickers; const it = this.itNew('vickers', 1, { hp: 0 }); this.add1('part', 24); this.add1('ammo', 260); if (this.bMax('fire') && this.guests.length < this.guestLimit && !this.hiredN && !this.guests.length) this.invite(); this.sync(); this.emit('truckHome', { u: it.u }); },
};
