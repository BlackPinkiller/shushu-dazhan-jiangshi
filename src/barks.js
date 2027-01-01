// 打仗时说的话：出了事谁喊、喊什么（bark），没事的时候嘀咕什么（banter）。什么时候冒泡、冒多久在 uitalk.js。
// 一句写成字符串；写成 [甲, 乙] 就是旁边那只接一句。只挑词，不改模拟的随机序列。
import { voices, pick, talkRoll } from './dialogue.js';
import { LOCAL } from './locals.js';
import { GUN } from './arms.js';
import { heavy } from './goods.js';
import { BOSS } from './boss.js';

// p 要紧程度：3 能打断闲话，2 稍等就说，1 有空才说。cd 同类隔多少秒，q 说的几率
export const KIND = {
  reload: { n:'换弹', p:1, cd:12, q:.85 }, jam: { n:'卡壳', p:2, cd:15, q:.85 }, hot: { n:'过热', p:2, cd:22, q:.85 }, steam: { n:'浇水', p:1, cd:45, q:.5 }, cool: { n:'凉下来', p:1, cd:40, q:.6 },
  dry: { n:'没弹药', p:2, cd:30, q:.9 }, melee: { n:'丧尸近身', p:2, cd:28, q:.8 }, hurt: { n:'有鼠受伤', p:3, cd:9, q:1 }, toss: { n:'扔手榴弹', p:1, cd:50, q:.3 }, acid: { n:'毒液', p:1, cd:40, q:.6 },
  pound: { n:'砸墙', p:1, cd:35, q:.7 }, breach: { n:'墙破了', p:3, cd:30, q:1 }, horde: { n:'尸潮', p:2, cd:60, q:1 }, warn: { n:'空中来袭', p:2, cd:45, q:1 }, few: { n:'快打完了', p:1, cd:600, q:1 },
  boss: { n:'Boss 出现', p:3, cd:20, q:1 }, back: { n:'Boss 带伤回来', p:3, cd:20, q:1 }, charge: { n:'Boss 蓄力', p:3, cd:18, q:1 }, broke: { n:'打断 Boss', p:3, cd:18, q:1 }, down: { n:'Boss 倒下', p:3, cd:10, q:1 },
  capt: { n:'小头目出现', p:2, cd:40, q:.9 }, captdown: { n:'小头目倒下', p:2, cd:40, q:.8 },
  pour: { n:'倒钢水', p:2, cd:40, q:.8 }, surface: { n:'水里冒头', p:2, cd:70, q:.7 }, flood: { n:'开闸', p:2, cd:40, q:1 },
  call: { n:'叫支援', p:1, cd:40, q:.55 }, plane: { n:'飞机来了', p:2, cd:40, q:.9 }, militia: { n:'民兵上墙', p:2, cd:30, q:1 }, strike: { n:'打雷', p:1, cd:60, q:.5 }
};
const T = {
  jam:['卡壳了！', ['怎么不响了？','拍它一巴掌！'], '偏偏这时候卡！', ['又卡了？','马上，马上就好！'], '快出来……出来了！'],
  hot:['枪管红了！', '烫烫烫！', '冒烟了，先用手枪！', ['枪管都红了！','歇着，我顶一会儿。']],
  hotRear:['太烫了，停一下！', ['都能烤土豆了。','你可别真烤。'], ['先别打，烫！','去拿水！']],
  steam:['浇水！往后让让！', '滋——凉快了吧。', ['小心蒸汽！','胡子都卷了。']],
  cool:['凉下来了，接着打！', '不烫了，我回来了。', ['还烫不烫？','能摸了。']],
  dry:['没弹了，先用手枪！', '弹药箱空了！', ['谁那儿还有弹？','我也见底了。']],
  melee:['爬上来了！', '离我的炮远点！', '下去！', ['后头！','看见了！']],
  toss:['接着！没说你。', '扔出去了！', '走你！'],
  acid:['离那滩水远点！', '嘶——溅着尾巴了！', ['什么味儿？','别闻！']],
  pound:['墙在晃！', '它在砸墙！', ['脚底下在抖。','扶着点沙袋。']],
  breach:['墙破了！', ['墙破了个口子！','堵住那儿！']],
  horde:['都站稳了！', '黑压压一片……', ['怎么这么多？','别数了，打！'], ['来了来了！','看见了！']],
  warn:['抬头，天上有东西！', ['你听见没？','听见了，在天上。']],
  few:['就剩这几只了。', '别让它们溜了。', ['快完了吧？','打完再说。']],
  boss:['这么大个儿？！', '都别慌，先打它！', ['那是什么……','大的。往大的打！']],
  back:['又是它！上回没打完。', ['它又来了！','身上还带着伤呢。']],
  charge:['它要来大的了！', '都趴下！', ['它在蓄劲！','打断它！']],
  broke:['打断了！', ['停下了！','接着打，别松劲！']],
  down:['打倒了！真打倒了！', ['倒了？','倒了！'], ['它不动了。','你去戳一下？']],
  captdown:['领头的倒了！', ['大的没了！','剩下的好办。']],
  call:['信号烟起来了。', ['叫支援了？','叫了，捂耳朵。'], '等着看吧。'],
  plane:['飞机来了！', ['听，发动机！','是咱们的！'], '再往前一点！'],
  militia:['民兵上来了！', ['来了这么多！','往边上挪挪，都有地方。']],
  strike:['劈得好近！', ['吓我一跳！','打雷也怕？'], '亮这一下，全看见了。']
};
// 换弹看手里是什么：桥夹、弹匣、弹盘、弹带、一发一发塞的，各说各的
const LOAD = {
  mag:['换弹！', '打空了，等我一下！', '下一匣放哪儿了……这儿！', ['换弹！','换，我看着。'], ['打空了！','别急，慢慢装。'], ['还有弹匣吗？','脚边那个是你的。']],
  clip:['换弹！', '桥夹呢？……嘴里叼着呢。', '压弹，等一下！', ['我装弹！','装，我盯着。']],
  garand:['八发又打完了！', '小心夹手……', ['又空了？','才八发，不经打。']],
  shell:['一发，一发，再一发……', '管子空了，等我塞满！', ['塞几发了？','够了，先打！']],
  smg:['这就打完了？', '换弹匣！挡一下！', ['我没弹匣了！','接着！']],
  pan:['换弹盘！', '这盘打光了！', ['弹盘！','接着，别掉墙底下。']],
  belt:['上弹带！', '别夹着胡子……', ['弹带打光了！','接上接上！']],
  self:['没人给我递弹带吗？', '自己装自己打，忙死我了。', '谁来帮我抬一下弹箱？'],
  crew:['换弹带！', '弹箱来了，让让！', ['接上没有？','马上，别催！']],
  glb:['榴弹，轻拿轻放……', '这一串可沉了。', ['装着呢？','马上，别催。']],
  drum:['转轮空了，一个一个塞。', '六个孔，别漏了。'],
  scope:['换弹，别出声。', '喘口气，再装。', '刚才瞄到哪儿了……'],
  tank:['换燃料罐！', '没火了，等我接上！', ['烧完了！','换罐，我挡着。']],
  flak:['炮弹接着往上递！', '别停，接着装！', ['炮弹！','来了，沉死了！']],
  tube:['都打出去了，装弹！', '管子空了，再来一轮！', ['装弹！后头别站人！','早躲开了。']]
};
const SHELL = ['w1897','i37','spas12','m1014','ks23'], CLIP = ['type38','gew98','m1903','leef','sks','gew98s','mosin','type11'], PAN = ['lewis','lewis2','dp27'], BOX = ['zb26','bren','bar','madsen','chauchat','max4m'];
export function loadOf(id, crew = 1) {
  const G = GUN[id]; if (!G) return 'mag'; if (G.kind === 'fire') return 'tank';
  if (id === 'm1') return 'garand'; if (id === 'm32') return 'drum'; if (SHELL.includes(id)) return 'shell'; if (CLIP.includes(id)) return 'clip'; if (PAN.includes(id)) return 'pan'; if (BOX.includes(id)) return 'mag';
  if (['mk19','mk47','ags17','qlz87'].includes(id)) return 'glb'; if (G.kind === 'snipe') return 'scope'; if (G.line === 'smg') return 'smg';
  if (G.kind === 'crew' || G.kind === 'cram') return 'flak'; if (['tube','gun','clip'].includes(G.kind)) return 'tube';
  if (G.kind === 'hmg' || G.kind === 'aa1') return crew ? 'crew' : 'self'; return G.kind === 'lmg' ? 'belt' : 'mag';
}

// 模拟里的事件对应哪一类。e.i 是出事的工位；没有工位的由墙上随便哪只喊
const EV = {
  jam:'jam', hot:'hot', steam:'steam', toss:'toss', acid:'acid', pound:'pound', breach:'breach', horde:'horde', warn:'warn', bosscharge:'charge', bossbreak:'broke', bossdown:'down', captain:'capt', captdown:'captdown',
  pour:'pour', surface:'surface', flood:e => e.s === 'go' ? 'flood' : '', flare:'call', plane:'plane', strike:'strike', reload:'reload', side:e => e.why === 'dry' || e.why === 'melee' ? e.why : '', sideoff:e => e.why === 'hot' ? 'cool' : '', boss:e => e.back ? 'back' : 'boss', muster:e => e.v ? 'militia' : ''
};
export const kindOf = e => { const k = EV[e.t]; return typeof k === 'function' ? k(e) : k || ''; };
// near(r) 是离他最近、画面里看得见的那只，any() 是随便一只
export function bark(S, k, e, { any, near }, said = []) {
  if (e.i < 0) return null;
  const s = e.i >= 0 ? S.slots[e.i] : null; let r = s ? s.r : any(), L = T[k] || LOCAL[k]; if (!r || r.me || s?.du) return null;
  if (k === 'reload') { const h = heavy(s.g), m = s.lds?.[0]; L = LOAD[loadOf(s.g, !h || !!m)]; if (h && m && !m.hurt && talkRoll() < .6) r = m; }
  else if (k === 'hot' && (s.row === 'mid' || s.row === 'back')) L = T.hotRear;
  else if (k === 'capt') L = [`${e.name}来了！`, '领头的来了，先打它！', ['那个我见过。','见过就好办。']];
  else if (k === 'boss' && !BOSS[e.k]?.ty) L = ['天上！好大一只！', ['那是鸟？','哪有这么大的鸟！']];
  else if (k === 'hurt') L = [[`${e.n}受伤了！`,'快扶下去！'], `${e.n}受伤了！`, `${e.n}先下去，这儿我盯着。`];
  if (!L) return null;        // 倒钢水、水里冒头、开闸只在那张图上有词
  const fresh = L.filter(q => !said.includes(text(q))), old = L.filter(q => !said.slice(-6).includes(text(q))), q = pick(fresh.length ? fresh : old.length ? old : L), o = typeof q === 'string' ? null : near(r);
  if (typeof q === 'string') return { r, t:q, k }; return { r, t:q[0], o, u:o ? q[1] : '', k };
}
const text = q => typeof q === 'string' ? q : q[0];

// 性格：守墙的时候各说各的。没写的用 dialogue.js 的
const OWN = {
  bold:['我守前面。','来多少算多少！','后头的，别睡着了。'], glut:['天亮我要吃两碗。','打完有夜宵吗？','我好像闻到土豆了。'], lazy:['怎么还有啊……','能坐着打吗？','天怎么还不亮。'],
  pal:['我就在你旁边！','大家都在吧？','累了就喊我。'], lone:['这边交给我。','别挤，我转不开身。'], neat:['弹匣放左手边。','弹壳别踢得到处都是。'], nose:['它们从哪儿冒出来的？','它们白天躲在哪儿？'],
  hard:['这班我多守一会儿。','你歇口气，我盯两边。'], study:['风往左偏，记住了。','远一点的，抬高半格。'], quick:['快，下一匣！','下一只在哪儿？'], tough:['别管我，看前面！','这点动静算什么。'],
  hasty:['快点，快点！','走那么慢，急死我了。'], owl:['夜还长着呢。','困？我才刚醒。'], calm:['稳住，慢慢来。','一只一只打。'], shy:['刚才……是不是又响了？','别都挤过来啊！','我没抖，是风。'],
  discipline:['过了那根木桩再打。','还远。再等两步。','别急着开火。'], spray:['再送条弹带上来！','我先压住这一片！'], thrifty:['数着点，还得守到天亮。','省着打，我来捡弹壳。'], finish:['趴着那只还在动。','别急，那只我来补。'],
  relief:['你换弹，我顶上。','我装好了，换你。'], relay:['远的给你，近的我来。','墙根交给我！'], litShot:['等灯扫过去。','照亮一点，我看得见！'], keen:['草尖动了。','看见了，在那边。']
};
const WET = ['雨水灌进脖子里了。','雨太大，看不清。', ['枪别淋着。','拿衣服盖着呢。']];
const SKY = { rain:WET, bolt:[...WET, '趁闪电亮，看一眼。'], storm:['这风，胡子都吹歪了。','风大，喊大声点！',...WET], snow:['手都冻僵了。','雪里走得慢，好打。', ['冷不冷？','打着打着就热了。']], blood:['今晚的月亮怎么是红的……','今晚它们不对劲。', ['别老盯着月亮看。','我没看……就看了一眼。']] };
const ROW = { front:['左边那几只交给我。','墙根底下还有。'], mid:['天上先看好。','上头有动静就喊我。'], back:['远的那堆归我们。','打远处那群！'] };
const TWO = [['你打左边，我打右边。','行。'], ['打几只了？','没空数。'], ['困了没？','被你一问就困了。'], ['天亮想吃什么？','热的就行。'], ['你踩我尾巴了。','哎，对不住。'], ['刚才打中了？','中了，还在爬。'], ['你那边怎么样？','还行，你呢？'], ['弹壳掉我领子里了。','烫不烫？']];
export function banter(S, a, b, said = []) {
  const r = a.r, tr = r.tr || [], fresh = L => L.filter(q => !said.includes(text(q))), own = fresh(tr.flatMap(t => OWN[t] || voices[t] || [])), sky = fresh(SKY[S.wxId] || []), row = fresh(ROW[a.row] || []);
  if (S.res && S.res.ammo < 120) row.push(...fresh(['子弹不多了，省着打。']));
  const pal = b && !tr.includes('lone') && !(b.r.tr || []).includes('lone'), here = fresh(LOCAL.night.filter(q => pal || typeof q === 'string'));
  if (here.length && talkRoll() < .35) return say(r, b, pick(here));
  const two = pal ? fresh(TWO) : [], u = talkRoll();
  const L = [own, two, sky, row, fresh(['左边！','守住！','我盯着呢。'])], q = pick((u < .45 ? [0, 1, 2, 3, 4] : u < .7 ? [1, 0, 3, 2, 4] : u < .85 ? [2, 1, 0, 3, 4] : [3, 0, 1, 2, 4]).map(i => L[i]).find(l => l.length) || []);
  return q ? say(r, b, q) : [];
}
const say = (r, b, q) => typeof q === 'string' ? [{ id:r.id, text:q }] : [{ id:r.id, text:q[0] }, ...(b ? [{ id:b.r.id, text:q[1] }] : [])];
