// 对话只由当前前台画面消费，不改模拟的随机序列，不把离线事件排到上线后播放。
import { freshDeed, spaced } from './deeds.js';
const voices = {
  discipline:['过了那根木桩再打。','还远。再等两步。'],
  spray:['再送条弹带上来！','我先压住这一片！'],
  thrifty:['数着点，还得守到天亮。','省着打，我来捡弹壳。'],
  finish:['趴着那只还在动。','别急，那只我来补。'],
  relief:['你换弹，我顶上。','我装好了，换你。'],
  relay:['远的给你，近的我来。','墙根交给我！'],
  litShot:['等灯扫过去。','照亮一点，我看得见！'],
  shy:['刚才……是不是又响了？','别都挤过来啊！'],
  bold:['我先去。','我在这儿呢，怕什么。'],
  keen:['草尖动了。','看见了，在那边。'],
  owl:['一到晚上就精神了。','天亮喊我，我还想看会儿星星。'],
  quick:['好了！下一件呢？','我来，快些。'],
  tough:['这点风算什么。','还站得稳。'],
  glut:['锅底那层焦的留给我。','谁在烤土豆？'],
  lazy:['我就坐一小会儿。','要是能躺着干就好了。'],
  hard:['趁手热，再干一趟。','还有谁要搭把手？'],
  pal:['一起走啊。','往这儿挪挪，还有地方。'],
  lone:['这儿清静。','我自己来就行。'],
  neat:['谁把钳子放锤子那格了？','这几颗螺丝得分开放。'],
  hasty:['怎么还没好？','等不及了！'],
  calm:['慢点，别忙中出错。','稳住，慢慢来。'],
  nose:['这边以前住过谁呢？','那条路一直走，通到哪儿？'],
  study:['上次记在哪一页了……','让我再看一遍。']
};
const watch = {
  bold:'我守前面。', glut:'天亮我要吃两碗。', lazy:'怎么还有啊……', pal:'我就在你旁边！',
  lone:'这边交给我。', neat:'弹匣放左手边。', nose:'它们从哪儿冒出来的？',
  hard:'这班我多守一会儿。', study:'风往左偏，记住了。', quick:'快，下一匣！',
  tough:'别管我，看前面！', hasty:'快点，快点！', owl:'夜还长着呢。'
};
const pairs = [
  ['glut','闻见没？','你从半里地外就闻见了。'],
  ['pal','晚上还坐老地方？','给我留个靠火的。'],
  ['lazy','你看我像不像个树桩？','像。斧子呢？'],
  ['hard','这趟我帮你扛。','行，咱俩抬。'],
  ['neat','借你的扳手呢？','……我先摸摸兜。'],
  ['nose','你猜墙那头原来是什么？','我只记得有家面包店。'],
  ['','昨晚是你打的呼噜？','我哪知道，我睡着了。'],
  ['','你尾巴沾了根草。','留着吧，挺好看的。'],
  ['','又长高了。','那是我踮脚了。']
];
const work = {
  菜地:['这棵得多浇点水。','叶子底下还藏了一颗。'],
  伙房:['锅开了。','火小点，别糊底。'],
  工地:['扶稳，我再钉一颗。','这块板有点翘。'],
  研究所:['这张图好像拿反了。','还差一笔。'],
  工坊:['这颗螺丝滑牙了。','再试一下。'],
  医务室:['绷带搁这儿了。','轻点，刚睡着。'],
  林地:['这根木头够直。','倒喽！']
};
// 闲聊单独抽签，不推进战斗、探索用的随机序列。
let talkSeed = Date.now() >>> 0;
export function talkRoll() {
  talkSeed = (Math.imul(talkSeed, 1664525) + 1013904223) >>> 0;
  return talkSeed / 4294967296;
}
const pick = a => a[Math.floor(talkRoll()*a.length)];
function reminisce(a, b, cycle, roll) {
  const choices = [];
  for (const [listener, hero] of [[a,b],[b,a]]) {
    for (const d of hero.deeds || []) {
      if (!freshDeed(d, cycle) || d.said === cycle || d.k === 'save' && listener.id !== d.id) continue;
      choices.push({ listener, hero, d });
    }
  }
  if (!choices.length || roll() >= .5) return;
  const { listener, hero, d } = pick(choices);
  const lines = {
    boss:[d.name + '真是你打倒的？','大伙先打瘸的，我补了最后一枪。'],
    last:[cycle - d.c === 1 ? '昨晚墙上就剩你一个？' : '那晚墙上就剩你一个？','我没敢回头数。'],
    save:['那天敲门，我还以为是它们。','我敲了三下。它们不会数数。'],
    back:['这几天你上哪儿去了？','走岔了。先让我喝口水。'],
    find:[spaced(d.name, 1).trimStart() + '是你背回来的？',d.bp ? '就一张纸，我揣怀里了。' : '背了一路，肩膀都磨秃了。'],
    make:['这把' + spaced(d.name, 1) + '谁做的？','翻过来看，底下有我名字。'],
    rec:['你那晚打了多少？','没数。枪管烫得没法摸。'],
    hurt:['能下地了？','能。就是医务室的床太舒服。']
  }[d.k];
  // 同一夜重新读档也不重讲。
  d.said = cycle;
  return [line(listener,lines[0]), line(hero,lines[1])];
}
const line = (r,text) => ({id:r.id,text});
const has = (r,key) => r.tr?.includes(key);
export function chatter(a, b, battle, recent = [], cycle, roll = talkRoll) {
  const r = a.r;
  if (!battle && b && !has(r,'lone') && !has(b.r,'lone')) {
    const story = reminisce(r, b.r, cycle, roll);
    if (story) return story;
    const list = pairs.filter(([tag,t]) => !recent.includes(t) && (!tag || has(r,tag)));
    const pair = list.find(([tag]) => tag) || pick(list);
    if (pair) return [line(r,pair[1]),line(b.r,pair[2])];
  }
  const traits = (r.tr || []).filter(t => voices[t]);
  const lines = battle ? traits.flatMap(t => watch[t] || voices[t])
    : traits.filter(t=>!['discipline','spray','thrifty','finish','relief','relay','litShot','owl','keen'].includes(t)).flatMap(t=>voices[t]);
  if (!battle && work[a.role] && !a.walk) lines.push(...work[a.role]);
  const choices = lines.filter(t=>!recent.includes(t));
  const t = pick(choices.length ? choices : (battle ? ['左边！','守住！','我盯着呢。'] : ['嗯……','歇口气。','风向变了。']).filter(t=>!recent.includes(t)));
  return t ? [line(r,t)] : [];
}

// 对应引导的实际阶段。可以提前完成后面的目标，也可能一直没招募奶油。
export function chapter(s, stage) {
  const home = s.rats.filter(r => !r.out && !r.hurt && !r.rt);
  if (!home.length) return [];
  const dd = home.find(r=>r.core==='dd'), ny = [...home,...s.guests].find(r=>r.core==='ny');
  const role = k => home.find(r=>r.at===k);
  const say = (r,t,u,v) => {
    r ||= dd || home[0];
    u = u && u!==r ? u : home.find(q=>q!==r);
    return u && v ? [line(r,t),line(u,v)] : [line(r,t)];
  };
  switch (stage) {
    case 1: return dd && ny ? say(dd,'奶油？你怎么找来的？',ny,'隔着半座山就闻到你烤糊的土豆了。') : say(dd,'火生起来了。路上的人能看见。');
    case 2: return s.truck || s.truckT ? [] : say(role('林地'),'路边那辆卡车，车斗里有挺枪！',dd,'带上扳手，咱们去看看。');
    case 3: return s.milestones.hmg ? [] : say(role('工坊'),'机匣锈死了。',dd,'别扔。上回那把，泡了两天油就好了。');
    case 4: return s.milestones.manned ? [] : say(role('工坊'),'听，咔嗒！这回顺了。',dd,'来，搭把手，抬上墙。');
    case 5: return s.bLv('radio') ? [] : say(role('研究所'),'车里那张地图，背面还有一串数。',dd,'像电台的频率。');
    case 6: return s.tripN ? [] : say(role('研究所'),'听见了！有人在报村名。',dd,'回他一声。我们这就出发。');
    case 7: return s.sick().length ? say(role('医务室'),'轻点，把伤员先抬进去。') : s.sqs.some(q=>q.st==='out') ? say(dd,'等他们回来，这堆东西往哪儿搁？',ny,'得腾出块干燥的地方。') : [];
    case 8: return say(role('机枪位'),'贴着墙的我够不着！',role('前排'),'你看远处，墙根交给我。');
    case 9: return s.res.ammo<200 ? say(role('工坊'),'弹带快空了，再赶一批。') : say(dd,'谁教教新来的？',role('前排'),'我来。先学怎么换弹。');
    case 10: return say(role('前排'),'还记得第一次守夜吗？',ny,'记得。天亮了，手还在抖。');
    default: return [];
  }
}
