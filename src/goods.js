// 材料、武器分哪一类、要几级、造一件多少零件。只有数据，库存和换枪在 stock.js
import { MAPID, reach, of, ONLY, open, isHere } from './realm.js'; import { AT, MAPOF, RARES } from './arsenal.js';
import { GUN, LINES } from './arms.js'; import { SUP } from './support.js';
export const RES = { wood: '木料', food: '食物', part: '零件', ammo: '弹药', shell: '炮弹', med: '药品', seed: '种子', fuel: '汽油', book: '资料', build: '建材', ...(MAPID === 'bay' ? {} : { steel: '钢材' }) };
export const RKEY = Object.keys(RES), CAP0 = { wood: 300, food: 200, part: 240, ammo: 20000, shell: 1500, med: 20, seed: 30, fuel: 20, book: 10, build: 40, steel: 60 };
// 类：谁拿、在哪个岗位
const C = (n, job, seat, hv = 0) => ({ n, job, seat, hv });
export const CL = {
  pistol: C('手枪', '步兵', '前排'), rifle: C('步枪', '步兵', '前排'), smg: C('冲锋枪', '步兵', '前排'), shot: C('霰弹枪', '步兵', '前排'), lmg: C('轻机枪', '步兵', '前排'), snip: C('狙击枪', '狙击', '前排'), gren: C('投掷', '爆破', '前排'), fire: C('喷火器', '喷火', '前排'),
  hmg: C('重机枪', '重机枪', '机枪位', 1), aa: C('防空', '防空', '防空位', 1), mort: C('火炮', '火炮', '后排', 1), sup: C('支援', '', '', 1),
};
if (GUN.panther) CL.tank = C(GUN.b57?'炮塔':'坦克炮塔', '火炮', '炮塔位', 1);
const SHOT = new Set(['w1897', 'i37', 'spas12', 'm1014', 'saiga12', 'aa12', 'ks23']), BYL = { rifle: 'rifle', smg: 'smg', lmg: 'lmg', hmg: 'hmg', gren: 'gren', fire: 'fire', snipe: 'snip', aa: 'aa', aamg: 'aa', tank: 'tank', navy:'tank', coil:'tank', depth:'mort', laser:'aa', ig: 'mort', mortar: 'mort', pistol: 'pistol' };
for (const id in GUN) { const g = GUN[id]; g.cl = SHOT.has(id) ? 'shot' : g.L.row === 'front' && g.kind === 'hmg' ? 'hmg' : BYL[g.line]; }
// 三段射程（12-27 她定的）：路从墙根到尽头分三等份。h 每段里打得准多少，d 威力剩多少，段和段的交界处平滑过去。没列的（火炮、投掷、喷火、高炮）看各自的射程，不按段打折
const BD = {
  pistol: { n: '近程', h: [1, .45, .2], d: [1, .6, .35] }, shot: { n: '近程', h: [1, .7, .4], d: [1.1, .55, .3] }, smg: { n: '中近程', h: [1, .85, .32], d: [1.1, .85, .42] },
  rifle: { n: '远程', h: [1, 1, 1], d: [1, 1, 1] }, lmg: { n: '远程', h: [1, 1, .85], d: [1, 1, 1] }, hmg: { n: '远程', h: [1, 1, .95], d: [1, 1, 1] }, snip: { n: '超远程', h: [.85, 1, 1], d: [1, 1, 1] },
};
for (const id in GUN) GUN[id].bd = BD[GUN[id].cl] || null;
// u：离墙多远，整条路算 3
export const fallK = (T, u) => { const i = u < 0 ? 0 : u > 2.999 ? 2 : u | 0, d = u - i; return i < 2 && d > .84 ? T[i] + (T[i + 1] - T[i]) * (d - .84) / .32 : i && d < .16 ? T[i - 1] + (T[i] - T[i - 1]) * (d + .16) / .32 : T[i]; };
export const clsOf = id => GUN[id]?.cl || (SUP[id] ? 'sup' : 'pistol'), heavy = id => !!CL[clsOf(id)].hv, nameOf = id => (GUN[id] || SUP[id] || GUN.c96).name, jobOf = id => CL[clsOf(id)].job, shellGun = id => ['aa', 'mort', 'tank', 'sup'].includes(clsOf(id));
// 第几小时前后到手，照 arsenal.js
export const atOf = id => AT[id] ?? 0;
// 重武器要几级才用得顺，不到就掉精准和装填：到手得越晚要得越高。轻武器是基本装备，谁都能用，没有等级这回事（12-27 她定的）
const LV = { hotch14: 1, vickers: 2, m2_60: 1, pdr2: 2, lewis2: 2, m1916: 2, maxim10: 2 };
export const needLv = id => !heavy(id) ? 0 : LV[id] ?? Math.min(10, Math.floor(1.3 + 1.2 * Math.log(1 + atOf(id) / .9) + Math.max(0, atOf(id) - 45) / 26));
// 造一件：零件、木料、多少活。一只没练过的工匠一秒干一份活
export const costOf = id => { const h = atOf(id), P = heavy(id) ? 34 * (1 + h) ** .78 : 8 * (1 + h) ** .8, p = Math.max(6, Math.round(P * (clsOf(id) === 'sup' ? 1.3 : 1))); return { part: p, ...((clsOf(id)==='tank' || ['laser','depth'].includes(GUN[id]?.line)) ? { steel: Math.round(p / 8) } : {}), wood: h < 5 ? Math.round(p * .35) : 0, build: heavy(id) && h > 14 ? Math.round(p / 22) : 0 }; };
export const workOf = id => costOf(id).part * 9 * (1 + atOf(id) / 60);
// 连着打几秒过热、停火几秒凉下来、怎么散热
const HT = { tank: [86, 19, '气冷'], hmg: [35, 12, '气冷'], aa: [50, 14, '气冷'], mort: [120, 22, '气冷'] };
const HEATS = { vickers: [90, 14, '水冷'], maxim10: [90, 14, '水冷'], mk19: [40, 12, '气冷'], ags17: [44, 12, '气冷'], qlz87: [46, 12, '气冷'], m134: [50, 16, '六管轮换'], gau19: [46, 15, '三管轮换'], pdr2: [70, 14, '水冷'], bofors: [45, 14, '气冷'], flak36: [60, 18, '气冷'], cram: [40, 14, '六管轮换'], pj11: [40, 14, '多管轮换'], t92: [130, 22, '气冷'], pm38: [110, 24, '气冷'], vasilek: [70, 18, '气冷'] };
Object.assign(HEATS, { hotch14: [42, 12, '气冷'], t92hmg: [48, 12, '气冷'], m3m: [44, 13, '气冷'], mk47: [44, 12, '气冷'], max4m: [110, 15, '水冷'], vads: [46, 15, '六管轮换'], ak630: [52, 15, '水冷'], goalk: [48, 15, '七管轮换'], m51: [55, 16, '气冷'], rt120: [110, 22, '气冷'], cardom: [110, 22, '气冷'], sig33: [150, 24, '气冷'] });
if(reach('dam'))Object.assign(HEATS,{laws:[90,12,'液冷'],silent:[92,12,'液冷'],dragon:[88,13,'液冷'],helios:[88,13,'液冷'],beam:[85,15,'液冷'],blitz:[95,14,'液冷'],gmr10:[100,15,'液冷'],rgun:[105,16,'液冷']});
export const heatOf = id => heavy(id) && clsOf(id) !== 'sup' ? HEATS[id] || HT[clsOf(id)] : null;
// 品质：准头、卡壳、掉耐久
export const QN = ['粗糙', '普通', '精良', '优秀', '杰作'], QACC = [-.08, 0, .05, .1, .16], QJAM = [.05, .025, .012, .006, .002], QWEAR = [1.5, 1, .8, .65, .5];
// 塔顶只拿轻武器（12-27 她：“把塔顶指挥官的重武器去掉吧”）。喷火器够不着地面，也不行
export const twOk = id => !heavy(id) && GUN[id]?.kind !== 'fire';
// 研究的八条线。步枪跟冲锋枪、霰弹枪 12-27 分开了：一条守墙、野外，一条进屋搜（她：“守城近射程武器没有多少用处…冲锋枪和霰弹枪会给外出小队更大的增益”），先走哪条自己挑。图纸只能从外面带回来的三条写 out：在哪儿找得到
// 只列这张图上弄得到新的：本图的加前面几张图的。后面的图还没去过，不列
const sorted = L => L.sort((a, b) => atOf(a) - atOf(b)), LN = { rifle: 0, lmg: 0, smg: 1, shot: 1, snip: 2, gren: 3, fire: 4, hmg: 5, aa: 6, mort: 7 };
const by = f => sorted(Object.values(GUN).filter(g => f(g) && open(g.id)).map(g => g.id));
export const RL = [
  { n: '步枪、轻机枪', key: '步兵', fit: '守城、野外', G: by(g => ['rifle', 'lmg'].includes(g.cl) && !g.bp) }, { n: '冲锋枪、霰弹枪', key: '步兵', fit: '探索小队、室内', G: by(g => ['smg', 'shot'].includes(g.cl) && !g.bp) }, { n: '狙击枪', key: '狙击', G: by(g => g.cl === 'snip' && !g.bp) }, { n: '投掷', key: '爆破', G: by(g => g.cl === 'gren' && !g.bp) }, { n: '喷火器', key: '喷火', G: by(g => g.cl === 'fire' && !g.bp) },
  { n: '重机枪', key: '重机枪', G: by(g => g.cl === 'hmg' && !g.bp), out: ['depot', 'rail'] }, { n: '防空', key: '防空', G: by(g => g.cl === 'aa' && g.line!=='laser' && !g.bp), out: ['dock', 'depot'] }, { n: '火炮', key: '火炮', G: by(g => g.cl === 'mort' && g.line!=='depth' && !g.bp), out: ['quarry', 'range'] }];
// 各据点专属的几条线，只在当地研究、当地出图纸
if(MAPID==='mill')RL.push({n:'坦克炮塔',key:'火炮',G:by(g=>g.line==='tank'&&!g.bp),out:['yard','rolling']});
if(MAPID==='port')RL.push(
  {n:'舰炮',key:'火炮',G:by(g=>g.line==='navy'),out:['navy','frigate','coast']},
  {n:'深弹',key:'火炮',G:by(g=>g.line==='depth'),out:['navy','frigate']});
if(MAPID==='dam')RL.push(
  {n:'激光炮',key:'防空',G:by(g=>g.line==='laser'),out:['laser','radar']},
  {n:'电磁炮',key:'火炮',G:by(g=>g.line==='coil'),out:['laser','grid','pass']});
// 从后面的图带回来的不在上面的列表里，归到同类那条线
export const lineOf = id => { const i = RL.findIndex(l => l.G.includes(id)); return i < 0 && GUN[id] && !GUN[id].bp && !ONLY[id] ? LN[GUN[id].cl] ?? -1 : i; };
// 研究不出来、只能靠图纸的：重武器几条线、稀有的那几把、支援。没拿到的界面写“需要图纸”，别写“未解锁”（12-27 她说误导）
export const needBp = id => id in SUP || !!ONLY[id] || !!GUN[id]?.bp || !!RL[lineOf(id)]?.out, lockTx = id => needBp(id) ? '需要图纸' : '未解锁';
// 稀有的不在几条线上，一样只在一个地方翻得到（scout.js 的 RAREPL）。没到手之前哪儿都只写问号和获取地点（2027-01-01 她：“这样有一些惊喜感”，“更像是收藏品+某些可能强”）
export const RARE = sorted(Object.values(GUN).filter(g => g.bp && isHere(g.id) && reach(MAPOF[g.id])).map(g => g.id)), SUPS = Object.values(SUP).map(q => q.id).sort((a, b) => atOf(a) - atOf(b));
