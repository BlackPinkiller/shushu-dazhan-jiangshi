import { cue, own } from './uisound.js';
import { mapSignals, railRoute } from './uirelays.js'; import { MAPID, MAPS } from './realm.js'; import { LOCAL } from './places.js';
import { POSTS } from './outposts.js';
import { tradeBoard, tradeName, tradeIcon } from './uitrade.js'; import { SELL, WHO } from './trade.js';
import { riding } from './industry.js';
// 探索页：战术地图、选地点、编队装补给、路上走到哪了、战报。一趟按夜走，出门以后夜夜都有新的一段
import { patch, VW, VH, LO, $, $$, el, S, SZ, AS, im, R, NM, ME, face, bodyOf, tallOf, page, PG, go, cur, pop, toast, hintOff, rc, pt, clamp, num, rewardEntries, rewardQty, have, PIC, GN, TIPS, row, pickRat, lvOf, picOf, hooks, fly, shakeE, st, CN, bestIt, refresh, can1, bgx } from './uikit.js';
import { dishName } from './meals.js';
import { PLACE, SITES, KIT, SPIRIT, CART, CARTS, KITC, KNOW, SURE, RICH, sureOf, richOf, guess, load, room, legs } from './scout.js'; import { nameOf, clsOf, jobOf, heavy } from './goods.js'; import { kgOf } from './squad.js'; import { snd } from './audio.js';
const GL = { bridge: 'M17 37h30l-4 7H21zM23 37V27h18v10M20 27l4-6h16l4 6M29 37v-5h6v5M14 48c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 8 0', dock: 'M32 24V45M32 24a3.500 3.500 0 1 0-.1 0M25 29h14M20 36c1 6 6 9 12 9s11-3 12-9M20 36l-2 4M44 36l2 4', range: 'M32 21a11.500 11.500 0 1 0 .1 0M32 27a5.500 5.500 0 1 0 .1 0M32 16v6M32 43v6M15 32.500h6M43 32.500h6', field: 'M32 19c2 0 2.500 2 2.500 4v5l10 7v3l-10-3v6l3.500 3v2l-6-1.500-6 1.500v-2l3.500-3v-6l-10 3v-3l10-7v-5c0-2 .5-4 2.500-4z', lab: 'M28 20h8M29.500 20v9L21 42.500c-1 2 0 3 2 3h18c2 0 3-1 2-3L34.500 29v-9M25.500 37h13', village: 'M19 42V32l7-6 7 6v10zM33 33l5-4 6 5v8h-11M24 42v-6h4v6', farm: 'M20 42V29l12-8 12 8v13zM26 42V32h12v10M26 32l12 10M38 32 26 42', gas: 'M23 43V22h12v21zM26 26h6v5h-6zM35 31h3v7a2.4 2.4 0 0 0 4.6 0V28l-4-4M21 43h16', market: 'M18 23h4.500l4 13.500h13l3.500-9.500H24.500M28.500 41.500a1.700 1.700 0 1 0 .1 0M38 41.500a1.700 1.700 0 1 0 .1 0', post: 'M27 43l2.500-14h5L37 43M28 37h8M25 29h14l-1.500-7h-11zM32 22v-5l6 2-6 2', police: 'M32 20l11 4v8c0 6-5 10-11 12-6-2-11-6-11-12v-8zM32 26l1.800 3.800 4 .5-3 2.800.8 4-3.600-2-3.600 2 .8-4-3-2.800 4-.5z', store: 'M22 43l12-13M29 25l9 9 4-4-6-3-3-6zM42 43 31 31M22 22l6 6M20 25l5-5', clinic: 'M28.500 21h7v7.500H43v7h-7.500V43h-7v-7.500H21v-7h7.500z', school: 'M32 26c-4-3-8-3.500-12-2.500V40c4-1 8-.5 12 2.500 4-3 8-3.500 12-2.500V23.500c-4-1-8-.5-12 2.500zM32 26v16.500M23.500 29c2 0 4 .3 5.500 1M23.500 34c2 0 4 .3 5.500 1M40.500 29c-2 0-4 .3-5.500 1', rail: 'M26 44l3.500-24M38 44l-3.500-24M23.500 39h17M25 32h14M27 25.500h10', quarry: 'M22 43 39 26M27 21c6-1 14 5 16 16-4-6-10-11-16-16zM36 23l6 6', depot: 'M20 28h24v14H20zM20 33h24M28 28v-5h8v5M30 33v4h4v-4' };
const SPOT = { village: ['面包店', '粮仓', '东边的几栋房子', '教堂地下室', '磨坊', '旅馆', '马厩', '集市的棚子'], farm: ['谷仓', '地窖', '农机棚', '主屋', '猪圈', '果园的工具房'], gas: ['油泵房', '修车沟', '便利店', '停着的油罐车', '洗车棚', '员工宿舍'], market: ['罐头货架', '冷库', '收银台', '二楼库房', '卸货口', '员工休息室', '地下车库', '药妆柜台'], post: ['值班室', '弹药库', '炮位', '铁丝网后面的掩体', '瞭望塔', '厨房'], police: ['一楼枪柜', '拘留室', '二楼办公室', '后院车棚', '档案室', '岗亭'], store: ['建材堆场', '五金柜台', '仓库', '卸货口', '木料棚', '二楼办公室'], clinic: ['药房', '手术室', '病房', '地下室', '化验室', '急诊大厅'], school: ['阅览室', '地下书库', '复印室', '档案室', '咖啡角', '机房'], rail: ['第一节闷罐车', '调度室', '吊车底下', '三号站台', '扳道房', '机车库'], quarry: ['炸药库', '破碎机房', '工棚', '坑底', '地磅房', '办公楼'], depot: ['一号库房', '车库', '地下弹药库', '哨塔', '二号库房', '兵营', '修理间', '食堂'], dock: ['干船坞', '龙门吊下面', '焊接车间', '油漆库', '拖轮上', '钢板堆场', '工长办公室'], range: ['观察塔', '炮位', '弹药洞库', '器材库', '伪装网底下', '计算室'], field: ['机库', '塔台', '油库', '候机楼', '货运仓库', '跑道边的拖车'], lab: ['门厅', '样品冷库', '地下三层', '发电机房', '档案室', '隔离区'] };
const LOOT = { meat: ['几罐罐头肉'], spice: ['几包调料'],
  wood: ['一捆木板', '几根房梁', '两扇门板'], food: ['几罐罐头', '半袋面粉', '几个苹果', '一块熏火腿'],
  part: ['几个轴承', '两块钢板', '一卷铜线', '一把手摇钻'], ammo: ['两盒步枪弹', '一条机枪弹带', '半铁盒散弹'],
  shell: ['两发炮弹', '半桶发射药'], med: ['一盒止痛药', '两卷绷带', '一瓶酒精'], seed: ['一包番茄种子', '半袋麦种'],
  steel: ['几段槽钢', '两块厚钢板'], fuel: ['半桶汽油', '两壶柴油'], book: ['几本工程手册', '一卷图纸', '两册工具书'], build: ['一袋水泥', '半摞砖'] };
// 大批物资：少见的一大笔
const HOARD = { meat: ['库房里码着一整墙罐头肉'], spice: ['货架上堆满了没拆封的调料'],
  wood: ['院子里垛着一整垛方料，雨布还盖得好好的'], food: ['地下室码着一整墙罐头，封条都没撕', '后头的冷库关得严严实实，成排的火腿一点没坏'],
  part: ['库房里整架整架的零件，还裹着油纸'], ammo: ['铁门后头是间弹药室，木箱码到了房顶'],
  shell: ['地窖里排着几十发炮弹，箱子都没拆'], med: ['药房的铁柜撬开了，满满一柜子药'], seed: ['阁楼上挂着几十袋留种的粮食，干透了'],
  steel: ['料架上整整齐齐码着型钢，锈都没起'], fuel: ['地下油罐里还有小半罐，拿手泵抽了出来'], book: ['档案室锁得好好的，一屋子图纸和手册'], build: ['后院的料棚没人动过，水泥和钢筋堆得老高'] };
const HV = { hmg: ['重机枪', '', '挺'], art: ['火炮', '', '门'], aa: ['防空武器', '', '门'], sup: ['重型火炮', '', '门'], light: ['步枪', '', '支'] }, BRK = ['枪管打弯了', '少了闩体', '架子断了一条腿', '锈住了'];
/* ---- 战报：一趟的话按出发那天定好种子，看几遍都一样；同样的话不说第二遍，同一处不搜第二回 ---- */
function findCards(G){
  const id=G.find?.id, credit=G.find?.credit, items=G.hv.slice();
  let index=items.findIndex(([,g])=>g===id);
  if(credit&&index<0)index=items.push(['sample',id])-1;
  return items.map(([t,g],i)=>{
    const sample=t==='sample', has=credit&&i===index;
    const label={broke:'损坏',whole:'完好',bp:'图纸',sample:''}[t];
    const pic=!sample&&AS[picOf(g)]?picOf(g):'i_roll';
    const style=t==='broke'?'brk':t==='bp'||sample?'plan':'';
    return `<div class="hv rr ${style}${has?' field-study':''}" data-t="gun:${g}">${im(pic)}<span>${nameOf(g)}</span><small>${label}${has?(label?'　':'')+'研发 +'+credit+'%':''}</small></div>`;
  }).join('');
}
// ride：坐火车去的给 [去程几夜, 第几夜往回走]，路上的话换一套（12-31 她：“路线预测显示的没走铁路啊”）
// 三家摊主说的话：交情到几级听得到几段
const GOSSIP = {
  mill: [['钢厂来的几只耳朵都不太好，说话得用喊的。', '钢厂的摊主手上全是烫的疤，数零件倒是一个不差。', '钢厂的说他们那儿的地长不出东西，一年到头吃罐头。'],
    ['钢厂的说，高炉一停就再也点不着了，所以一夜也没停过。', '钢厂的说，夜里往沟里倒一包钢水，能亮到天明。'],
    ['钢厂的摊主给倒了杯热水，说他们墙上缺鼠，问有没有谁想去看看。', '钢厂的说，厂房里那些身上结了一层炉渣，子弹打上去直冒火星。'],
    ['钢厂的摊主把秤砣往回拨了拨，说老主顾不用算那么细。'], ['钢厂的摊主画了张从铁路走过去的图，说到了报他的名字。']],
  port: [['海港的摊子上一股鱼腥味，闻久了倒挺香。', '海港的摊主走路一摇一晃，说在船上待惯了，站平地反而晕。', '海港的问我们这边是不是真有整片的树。'],
    ['海港的说，涨潮的晚上最难熬，那些东西是从水里走上来的。', '海港的说，外海有条船漂了好几个月，夜里还亮着灯。'],
    ['海港的摊主非要让尝一口刚熏好的，烫得直吸气。', '海港的说，他们把军舰上的炮拆下来装在墙头，就是缺木头修码头。'],
    ['海港的摊主烤了几条鱼，叫上我们一块吃的晚饭。'], ['海港的摊主说，那边给我们留了几张吊床。']],
  dam: [['大坝来的裹得严严实实，说这边暖和得像夏天。', '大坝的摊主切了一小块奶酪，谁来都让闻一闻。', '大坝的说他们那儿不缺电，缺药。'],
    ['大坝的说，坝顶的雪一冬天没化过，半夜能听见底下的冰在响。', '大坝的说，有的丧尸冻在冰里，看着不动，天一暖就醒。'],
    ['大坝的摊主掏出一本笔记，问我们看不看得懂这张电路图。', '大坝的说，他们正试着用电做一样武器，还差几本书。'],
    ['大坝的摊主借了我们两条羊毛毯子，说夜里甲板上凉。'], ['大坝的摊主说，哪天过去，坝顶的灯会一直给我们开着。']],
};
export function journalLines(log, team, pl, key, ride = 0) {
  let seed = 1 + (key * 7919) % 2147483000, bag_ = [];
  const said = {};
  const rn = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, pk_ = a => a[(rn() * a.length) | 0], uq = (k, a) => { let L = said[k]; if (!L || !L.length) L = said[k] = [...a.keys()].map(i => [rn(), i]).sort((x, y) => x[0] - y[0]).map(q => q[1]); return a[L.pop()]; }, spotN = pl => { if (!bag_.length) bag_ = [...(PLACE[pl].spot || SPOT[pl])].map(v => [rn(), v]).sort((x, y) => x[0] - y[0]).map(q => q[1]); return bag_.pop(); };
  const story = (e, G, pl) => { const u = G.team.filter(m => !m.lost).map(m => m.n), A = u.includes(e.by) ? e.by : pk_(u), B = pk_(u.filter(n => n !== A)) || A, k = e.kill, out = [], add = (t, c = '') => out.push([t, c]), P0 = PLACE[pl].n;
    // 旧存档的 big 可能是巨汉击杀数，也可能被大批物资名覆盖。新记录用 hoard 单独记物资。
    const hoard = e.hoard ?? (typeof e.big === 'string' ? e.big : null), giants = typeof e.big === 'number' ? e.big : 0;
    // 路上碰到的才有 back，营地里、屋里的没有
    const tr = riding(pl, e.night, e.back, ride) && (e.back !== undefined || e.k === 'arrive'), rq = (k, road, rail) => tr ? uq(k + 't', rail) : uq(k, road);
    const inn = e.k === 'search' || e.k === 'push' || e.k === 'rout' && e.spot !== undefined; if (e.flare&&!e.gunship) add(`${B}打了一发照明弹，照得${tr ? '铁轨上' : '路上'}一片白。`); if (e.boom) add(`${B}往门里塞了一包炸药，等烟散了才进去。`); const pc = e.pick ? uq('l' + e.pick, LOOT[e.pick]) : ''; switch (e.k) {
      case 'trace': case 'relief': case 'radio': case 'path': case 'contact':
        for(const line of e.parts||[e.text])add(line,e.k==='contact'||e.k==='radio'?'':'gd');
        break;
      case 'screen': add(tr?'眼看退路就要被堵死了，炮班在道口放了烟。'+A+'让机车慢慢倒出来，东西也都带出来了。':'眼看退路就要被堵死了，炮班在路口放了烟。'+A+'摸着路边的护栏领大家撤出来，东西也都带出来了。','gd');break;
      case 'recall': add('收到召回命令，带上东西往回走。', 'gd'); break;
      case 'deal': {
        const list = L => L.map(([k, n]) => tradeName(k) + (k === 'core' ? ' ' + n / 3 + ' 箱' : ' ' + n)).join('、');
        if (e.s?.length) add(`${uq('ds', ['卖了', '过了秤，卖了', '一样样过了秤：'])}${list(e.s)}，收了 ${e.g} 个零件。`, 'gd');
        if (e.b?.length) add(`${uq('db', ['买了', '换回', '挑了半天，买了'])}${list(e.b)}，花了 ${e.p - (e.it ? e.ip || 0 : 0)} 个零件。`, 'gd');
        if (e.it) add(e.it[0] === 'bp' ? `油布底下压着一卷${nameOf(e.it[1])}的图纸，${A}磨了半天价，拿下了。` : `甲板角上停着一${/^(maxim10|vickers|m2|dshk|mg42|m60|pkm)$/.test(e.it[1]) ? '挺' : '门'}${nameOf(e.it[1])}，${A}和${B}绕着看了三圈，买了。`, 'au');
        const w = pk_(Object.keys(GOSSIP)), r = (e.r || [])[Object.keys(WHO).indexOf(w)] || 0;
        add(pk_(GOSSIP[w].slice(0, r + 1).flat())); break;
      }
      case 'camp': add(uq('ca', ['夜里睡在甲板上，水声挺大，谁也没睡踏实。', '船底下有东西一直在蹭，摊主说是木头，让接着睡。', `几家的鼠凑在一块打牌，${A}输了两颗子弹。`, '半夜桥上过去一节没亮灯的车，整条船跟着晃。', '守夜的是大坝那边的，让我们放心睡。', `${A}和海港的鼠聊到后半夜，听了一肚子船上的事。`, '几家的锅并在一起煮，一家出一样，煮出来什么味都有。'])); break;
      case 'arrive': if (PLACE[pl].trade) { add(uq('arb', ride ? ['机车停在桥头，把货一箱一箱吊下去，正好落在甲板上。', '火车在桥上熄了火，底下驳船上有鼠举着灯接。', `到了铁桥，${A}顺着桥墩的梯子先下去，招呼底下的来接货。`] : ['铁桥底下亮着一串灯，跳板已经放下来了。', '隔着河就看见驳船上的灯，船头有鼠喊话，问从哪儿来的。', '到了铁桥，在跳板边上排队，称完重才让上船。', `铁桥到了。${A}冲船上晃了三下手电，那边放下跳板。`])); break; } add(ride && pl === 'lab' ? uq('arl', [`在军械库下了车，剩下的路走过去。看见${P0}了，${A}先摸过去绕了一圈，回来比了个手势。`, `从军械库一路走过来，到${P0}天还没黑。大家趴在沟里看了一刻钟才动。`, `火车只通到军械库，下来又走了好一段。${P0}外头停着几辆烧空的车。`]) :
        ride ? uq('art', [`离${P0}还有一段，机车就熄了火。${A}先摸过去绕了一圈，回来比了个手势。`, `到${P0}，天还没黑。大家趴在路基底下看了一刻钟才动。`, `${P0}到了，岔线上停着几节烧空的车皮。`]) : uq('ar', [`看见${P0}了。${A}先摸过去绕了一圈，回来比了个手势。`, `到${P0}，天还没黑。大家趴在沟里看了一刻钟才动。`, `${P0}到了，外头停着几辆烧空的车。`])); break;
      case 'sneak': add(rq('sn', [`路上有一群，${A}打手势让大家趴下，等它们过去。`, '绕开了一群丧尸，多走了一公里。', '听见前面有动静，贴着树篱过去的，没开枪。', '桥底下蹲着几只，从上头轻轻走过去的。', `${A}闻着味儿不对，换了条路。`],
        [`铁轨边上有一群，${A}让机车熄了火，大家趴在车板上，等它们过去。`, '前头铁轨上有一群，倒回去等了半个钟头，散了才走。', '听见前面有动静，熄了火滑过去的，没开枪。', '桥底下蹲着几只，从上头慢慢开过去的。', `${A}闻着味儿不对，喊停了车，先往前探了一段。`])); break;
      case 'road':
        if(e.gunship){add(k>0?A+'带头冲过缺口，又打倒了 '+k+' 只。':'趁尸群散开，小队冲出了包围。');break}
        add(k > 0 ? rq('rd', [`半路撞上一群，打了一阵，放倒 ${k} 只。`, `${A}踩响了一个铁桶，惊动了路边的，打死 ${k} 只才脱身。`, `拐弯碰了个正着，放倒 ${k} 只，没恋战。`, `后头一直有东西跟着，掉头打了一仗，放倒 ${k} 只。`],
          [`铁轨上堵着一群，停车打了一阵，放倒 ${k} 只才开过去。`, `机车的动静惊动了路基边上的，打死 ${k} 只才脱身。`, `刚过弯道就碰上一群，${A}趴在车顶上打，放倒 ${k} 只，没恋战。`, `后头一直有东西追着车跑，在最后一节车上打了一仗，放倒 ${k} 只。`]) :
          rq('rd0', [`半路撞上一群，${A}招呼大家钻进路边的沟，绕了过去。`, '后头有丧尸追着，拐了几道弯才甩掉。'],
            [`铁轨上堵着一群，${A}喊了声倒车，退出去好远，等它们散了才过去。`, '后头有丧尸追着车跑，开快了才甩掉。']));
        if (e.pick) add(rq('pr', [`路边翻倒的车里还有${pc}，捎上了。`, `在沟里捡到${pc}。`, `${A}顺手从一辆车上卸下${pc}。`],
          [`翻在路基底下的车皮里还有${pc}，捎上了。`, `在扳道房里捡到${pc}。`, `${A}顺手从一节敞车上卸下${pc}。`]));
        break;
      case 'search': { const sp = spotN(pl), L = [...new Set([...(e.loot || []).map(q => uq('l' + q, LOOT[q])), pc])].filter(Boolean).slice(0, 4), h = e.hv || e.miss || hoard;
        const f = L.length ? `翻出${L.join('、')}。` : h ? '' : '翻了半天，什么也没有。';
        const start = e.quiet ? uq('sq', [`${sp}里没动静，`, `摸进${sp}，没惊动谁，`, `${A}打头进了${sp}，`, `${sp}里乱糟糟的，`, `${sp}里黑漆漆的，打着手电找，`]) :
          k > 0 ? uq('sf', [`${sp}里有东西，打了一阵，放倒 ${k} 只，`, `${sp}里堵着一屋子，放倒 ${k} 只，`, `刚进${sp}就响了枪，放倒 ${k} 只，`, `清${sp}花了半个钟头，放倒 ${k} 只，`]) :
          uq('sf0', [`趁丧尸被引开，搜了搜${sp}，`, `${sp}那边有动静，${A}赶紧翻了一圈，`]);
        add(start.replace(/，$/, f ? '，' : '。') + f);
        if (hoard) add(`${uq('bg' + hoard, HOARD[hoard] || ['找到一大批物资'])}，来回搬了好几趟。`, 'au');
        if (e.hv || e.miss) { const h = e.hv || e.miss, H = HV[h.of] || HV.light; add(h.t === 'bp' ? `柜子里压着一卷图纸，${B}展开看，是${H[0]}的。` : h.t === 'whole' ? `最里头盖着一块油布，底下是一${H[2]}${H[0]}，好的。` : `角落里躺着一${H[2]}${H[0]}，${pk_(BRK).replace('枪管', H[2] === '门' ? '炮管' : '枪管')}。`, 'au'); if (e.miss) add('太沉，装不下，做了个记号。', 'bad'); else if (h.t !== 'bp') add(h.of === 'light' ? `${A}背上了。` : `${A}和${B}一前一后抬了出来。`); } if (e.who === 1) add(uq('wh', [`楼上躲着一只鼠，饿得站不稳，跟着一起走了。`, '柜子后面缩着一只鼠，听见说话声才敢出来，跟着一起走了。']), 'gd'); break; }
      case 'push': {
        const sp = spotN(pl);
        add(k > 0 ? uq('pu', [`${sp}里太多了，放倒 ${k} 只还在往外涌，退了出来。`, `${sp}没进得去，堵在门口打了 ${k} 只，换个地方。`, `${sp}的楼梯让它们占着，打掉 ${k} 只，不值当，撤。`]) :
          uq('pu0', [`去${sp}的路被丧尸堵死了，只好往回退。`, `刚靠近${sp}，丧尸就围了上来。${A}喊了声撤。`, `${sp}那边试了两回都没能挤过去，换个地方。`]), 'bad');
        if (pc) add(`退出来的时候顺走了${pc}。`);
        break;
      }
      case 'raid':
        add(k > 0 ? uq('ra', [`半夜营地被摸了，${A}先开的枪，守到天亮，打死 ${k} 只。`, `后半夜来了一拨，围着火堆打，放倒 ${k} 只。`]) :
          uq('ra0', ['半夜有丧尸摸到营地边上，只好连夜换了地方。', '火堆引来了丧尸，赶紧踩灭了火，摸黑躲到天亮。']), 'bad');
        if (pc) add(`天亮在外头捡到${pc}。`);
        break;
      // 找走散的：先是他留下的东西，再近些能听见动静，最后见着人
      case 'stray': { const N = e.n, tr = PLACE[pl].trade;
        add(e.close ? tr ? uq('sc1', [`有人指了指货棚那头，说早上还看见${N}在那儿晾衣服。`, `修鞋的收过${N}一颗弹壳当工钱，说人还没走远。`]) :
          uq('sc0', [`隔壁有人敲了两下水管，停一停，又敲两下。${A}也敲了两下回去。`, `${A}喊了声${N}，远处有人应，就是听不清在哪头。`, `头顶有脚步声，很轻。追上去，窗户开着，窗台上留着半个爪印。`, `火堆的灰还是温的，旁边的水壶上刻着${N}的名字。`]) :
          tr ? uq('sf1', [`${A}挨个摊子打听${N}，卖灯油的说前两天见过。`, `${B}把${N}的样子比划了一遍，看门的点了点头，说往摊子后头找。`]) :
          uq('sf2', [`地上有张干粮的包装纸，折得四四方方。${B}说${N}吃完就爱这么折。`, `门把手上系着一截绑腿，是${N}的，打的结朝着里屋。`, `墙角一排空弹壳，跟${N}那把枪的口径对得上。`, `门口的泥里有串脚印，左脚拖着走。${A}量了量，是${N}的个头。`])); break; }
      case 'reunion': { const N = e.L.join('、'), n = e.L.length, tr = PLACE[pl].trade, sp = tr ? '货棚底下' : (v => /[上下里头层边]$/.test(v) ? v : v + '里')(spotN(pl));
        if (e.w) {
          add(tr ? uq('rw1', [`路口卖罐头的摊子后面坐着${N}，生意做得还挺大。看见${A}，把摊子托给隔壁，背上包就走。`]) :
            uq('rw0', [`有间小屋收拾得干干净净，炉子上还坐着水。门后伸出一根枪管顶住${A}，看清了脸才放下。是${N}。`,
              `一路上的丧尸都倒了，全是一枪。走到头，${N}坐在高处擦枪，说老远就听见咱们了，先清了条道。`,
              `墙上有粉笔画的箭头，照着走，一只丧尸都没碰上。走到最后一个箭头，${N}在${sp}煮罐头。`,
              `${A}刚要推门，身后有人说那扇别开，里头十几只。回头一看，是${N}。`]), 'gd');
          add(uq('rw2', [`算算日子，走散有 ${e.w} 夜了。${B}围着看了半天，说结实了不少。`, `${N}说在这一带转了 ${e.w} 夜，哪条路能走，哪儿不能去，全记着。`, `${B}数了数，${e.w} 夜。${N}把攒的罐头分了一圈，才背上包。`]), 'gd');
        } else if (n > 1) add(uq('rn', [`${N}一块儿挤在${sp}，都瘦了一圈，见了${A}先问有没有吃的。`]), 'gd');
        else add(tr ? uq('rt', [`${N}在${sp}搭了个窝，帮人看货换吃的。看见${A}，扔下活就跑过来了。`]) :
          uq('rf', [`${N}从${sp}钻出来，一身灰，先问有没有吃的。`, `${N}躲在高处不敢下来，腿瘸了，看见${A}才出声。`, `顺着声音找过去，${N}让倒下来的架子卡住了。几只一起抬，把架子掀开了。`, `有扇门从里头顶着。${A}报了名字，里面挪了半天桌子，${N}探出头来。`]), 'gd'); break; }
      case 'rest': add(`${typeof e.who === 'string' ? e.who : A}在帐篷里躺了一夜，能走了。`); break;
      case 'hungry': add(e.h > 1 ? uq('hu', [ride ? '又是空着肚子的一夜，都没力气说话。' : '又是空着肚子走的一夜，都没力气说话。', '挖了几把野菜煮汤。', ride ? '还是没吃的，谁也不想动。' : '还是没吃的，走一会儿歇一会儿。']) : ride ? '口粮没了，只好勒紧裤带。' : '口粮没了，勒紧裤带接着走。', 'bad'); break; case 'turn': add(e.why === 'food' ? '口粮见底，没到地方就掉头了。' : '伤了好几只，没到地方就掉头了。', 'bad'); break;
      case 'leave': { const W = { hurt: '伤员走不快，不搜了，往回走。', ammo: '弹匣快空了，往回走。', food: '口粮只够回去的，走。', full: '背包都满了，回家。', hard: '里头太多，打不进去，往回走。',
        done: ['能搜的都搜过了，收拾东西往回走。', `${A}把背包挨个掂了掂，招呼大家回家。`, '没什么可翻的了，趁外头安静，往回走。'],
        rout: ['不敢再待，往回撤。', '数了数剩下的弹匣，不往前走了，回家。'],
        deal: ['货都装好了，往回走。', '跟摊主们打过招呼，动身回家。'] }[e.why] || '往回走。'; add(typeof W === 'string' ? W : uq('lv', W)); break; }
      case 'rout': {
        const part = e.drop > .45 ? '一半东西' : '些东西', escape = tr ? k > 0 ?
          uq('rot', [`铁轨让它们堵死了，放倒 ${k} 只，扔了${part}才开过去。`, `前后都是丧尸，打掉 ${k} 只才把车倒出来，背包丢了${e.drop > .45 ? '一半' : '两个'}。`, `车让它们围住了，放倒 ${k} 只才开出来，路上颠掉了${part}。`, `退路给堵了，打光两个弹匣，放倒 ${k} 只才冲出来，东西没全带上。`]) :
          uq('rot0', ['眼看车就要被围住，趁前头还有条缝，赶紧开了出去。', '前面堵死了，跳下路基跑了一段才甩掉它们。']) : k > 0 ? uq('ro', [`被围住了，放倒 ${k} 只，扔了${e.drop > .45 ? '一半东西' : '些东西'}才冲出来。`, `前后都是丧尸，打掉 ${k} 只撕开一道口子，背包丢了${e.drop > .45 ? '一半' : '两个'}。`, `被追了几百米，放倒 ${k} 只，跑的时候${e.drop > .45 ? '东西掉了一半' : '掉了些东西'}。`, `退路给堵了，打光两个弹匣，放倒 ${k} 只才冲出来，东西没全带上。`]) :
          uq('ro0', ['眼看就要被围住，趁街口还有条缝，赶紧挤了出去。', '退路被堵了，翻过两道矮墙才甩掉它们。']);
        add(escape + (e.lost ? `跑散了，${e.lost}没跟上。` : ''), 'bad');
        break;
      }
    }
    // 打仗的零碎：照明弹、炸药、重型是谁放倒的、谁打得最多、弹打光了
    if (!giants && hoard && e.hb && e.hg) add(`${e.hb}用${nameOf(e.hg)}打倒了巨汉。`);
    else if (giants) add(uq(inn ? 'bg' : 'bo', [`${inn ? '里头有' : '冲出来'}${giants > 1 ? CN[Math.min(10, giants)].replace('二', '两') + '只' : '一只'}巨汉，${e.hb || A}端着${nameOf(e.hg)}打倒的。`, `${inn ? '巨汉撞塌了半堵墙' : tr ? '巨汉撞歪了一节车皮' : '巨汉撞翻了一辆车'}，${e.hb || A}的${nameOf(e.hg)}没停，打到它不动为止。`, `${e.hb || A}盯着巨汉的脑袋打，${nameOf(e.hg)}换了好几回弹。`])); else if (e.by && e.bg && k > 14 && rn() < .4) add(uq('by', [`多半是${e.by}那把${nameOf(e.bg)}打的。`, `${e.by}守在前头，${nameOf(e.bg)}枪管都烫手了。`, `${e.by}换弹的时候，别的几只在旁边顶着。`])); if (e.dry) add(uq('dr', ['弹打光了，都掏出了手枪。', '最后一箱弹也空了，靠手枪顶着。']), 'bad');
    if (e.hurt) add(uq('hr', [`${e.hurt}胳膊上被抓了一道，缠上绷带接着走。`, `${e.hurt}腿上挨了一口，得搀着。`, `${e.hurt}崴了脚，落在后面。`, `${e.hurt}让铁皮划了一道长口子。`]), 'bad'); else if (e.band) add(uq('bd', [`${e.band}蹭破了点皮，当场包好了。`, `${e.band}手上划了一道，上了药，没耽误。`, `给${e.band}换了一回药。`])); return out; };
  for (let i = 0; i < 5; i++) rn();
  const G = { team: team.map(n => ({ n })) }, ln = []; let last = -1; log.forEach(e => { const n = Math.max(1, e.night || 1); if (last < 0 && n > 1) { ln.push(['第一夜', 'd']); ln.push([pk_(ride ? ['天刚黑就到了铁轨边上，机车已经烧好了水。', '坐在平车上，一路没说话，光听车轮响。', '月亮挺亮，机车没开灯，慢慢往前开。'] : ['天刚黑出的门，从桥上过的河，没碰上什么。', '沿着公路边的沟走，一路没说话。', '月亮挺亮，走得比平常快。']), '']); } if (n !== last) { ln.push([`第${n > 10 ? '十' + (CN[n - 10] || '') : CN[n]}夜`, 'd']); last = n; } story(e, G, pl).forEach(([t, c], j) => ln.push([t, c, j ? '' : e.gunship&&e.k==='road'?'escape':e.k])); });
  return ln;
}

export const initMap = () => {
  const pick_ = (k, L) => LOCAL ? { ...(k === 'at' ? { camp: [230, 560] } : {}), ...Object.fromEntries(Object.entries(PLACE).map(([q, p]) => [q, p[k]])) } : L;
  const AT = pick_('at', { camp: [230, 560], bridge: [380, 793], village: [425, 470], farm: [400, 690], gas: [372, 352], market: [640, 520], post: [520, 262], police: [610, 640], store: [560, 755], clinic: [655, 395], school: [822, 600], rail: [800, 762], quarry: [655, 130], depot: [1015, 330], dock: [1045, 812], range: [935, 112], field: [1240, 640], lab: [1290, 225] });
  const O = [[230, 560], [322, 548], [425, 478]], M = [...O, [530, 505], [640, 528]], SC = [...M, [740, 575], [822, 606]], CL = [...M, [655, 460], [655, 395]], GS = [...O, [380, 410], [372, 352]], PO_ = [...GS, [430, 300], [520, 268]], PL_ = [...M, [618, 600], [610, 640]];
  const WAY = pick_('way', { bridge: [[230, 560], [193, 616], [197, 697], [221, 770], [330, 792], [380, 793]], village: O, farm: [...O, [395, 600], [400, 690]], gas: GS, market: M, post: PO_, police: PL_, store: [...PL_, [585, 700], [560, 755]], clinic: CL, school: SC, rail: [...SC, [815, 690], [800, 762]], quarry: [...PO_, [590, 200], [655, 140]], depot: [...CL, [760, 350], [880, 345], [1015, 335]], dock: [...SC, [860, 700], [950, 775], [1045, 812]], range: [...PO_, [590, 200], [700, 165], [820, 125], [935, 112]], field: [...SC, [950, 598], [1100, 612], [1240, 640]], lab: [...CL, [760, 350], [880, 345], [1015, 330], [1150, 290], [1290, 225]] });
  const JN = { lead: '队长', scout: '侦察', eng: '工兵', med: '医疗', '': '' }, KI = { food: 'i_food', ammo: 'i_abox', med: 'i_med', tent: 'i_tentr', pick: 'i_pick', rope: 'i_rope', flare: 'i_flare', boom: 'i_boom' }, KITD = { food: '每只每夜消耗 1 份', ammo: '每场战斗消耗', med: '当场处理轻伤', tent: '宿营时恢复伤员', pick: '打开上锁库房', rope: '翻墙，减少遭遇', flare: '夜战火力 +35%', boom: '室内战火力 +50%' }, SPD = { safe: '1 只受伤或弹药低于 35% 时返回', plan: '2 只受伤或弹药低于 15% 时返回', push: '搜索完毕才返回' };
  // 搭铁路的走铁轨，别的走公路。q.departure 是出发那天的安排，路上通了、断了铁路都不改道
  const byRail = q => !!q.departure?.rail && !!railRoute(q.pl), route = (k, rail) => rail && railRoute(k)?.flat() || WAY[k].map(XY);
  const XY = ([x, y]) => [20 + x * .975, 12 + y * .9733], DGR = ['', '很低', '较低', '中等', '较高', '很高'], GD_ = ['gd', 'bad', 'd', ''];
  const P = page('map', `${bgx('mapt')}<div class="mpw"><div class="mp">${im(MAPID === 'bay' ? 'mapp' : 'mapp_' + MAPID, 'mapp')}<div class="fogs"></div><svg class="grat" viewBox="0 0 1600 900"></svg><svg class="rg" viewBox="0 0 1600 900"></svg><div class="pins"></div><div class="sqds"></div></div></div><div class="shade t" style="height:120px"></div><h1 class="ttl">探索</h1><nav class="sqt"></nav><div class="pnote"></div><div class="rmz"><div><svg viewBox="0 0 48 48"><path d="M24 40V12M12 23 24 10l12 13"/></svg><b></b></div></div><div class="tray"><div class="gunp"></div><div class="sq"></div><div class="kit"></div><div class="go"></div></div><div class="jr"><h3></h3><div class="tx"></div><footer><button class="b2 recall" hidden>提前召回</button><button class="lnk skip">收起</button></footer></div><div class="end"></div>`), note = $('.pnote', P.e), tray = $('.tray', P.e), rg = $('.rg', P.e), jr = $('.jr', P.e), endb = $('.end', P.e); pop(note, () => rst(), t => t.closest('.pin,.mkt')); pop(tray, () => { const k = pl; tray.classList.remove('on'); pack = null; k ? open(k) : rst(); }, t => t.closest('.pin,.pnote,.mkt')); pop(jr, () => rst(), t => t.closest('.end,.sqt,.sqd,.mkt'));
  // 地图纸摊满桌面：长宽各自拉一点，最多差两成，再多就露出桌子；上头的标记不跟着变形
  let MX = 1, MY = 1, X0 = 0, Y0 = 0; P.onTable = ([x, y]) => [X0 + x * MX, Y0 + y * MY]; P.fit = () => { const a = VW / 1600, b = VH / 900; MX = Math.min(a, b * 1.2); MY = Math.min(b, a * 1.2); X0 = (VW - 1600 * MX) / 2; Y0 = (VH - 900 * MY) / 2; const e = $('.mpw', P.e).style; e.transform = `translate(${X0}px,${Y0}px) scale(${MX},${MY})`; const m = Math.max(Math.min(MX, MY), LO ? .78 : 0); e.setProperty('--ix', m / MX); e.setProperty('--iy', m / MY);        /* 手机上地图缩得小，标记和地名不跟着缩到看不清 */ }; P.fit();
  let pl = '', ids = [], pack = null, eT, si = 0, lift_ = 0, tm, sig = '';
  const Q = () => S.teamOf(ids), q_ = () => S.sqs[si], unitC = k => S.kitCost({ [k]: 1 }), stk = k => Math.min(99, ...Object.entries(unitC(k)).map(([q, v]) => Math.floor(S.amountOf(q) / v))), ord = () => ({ i: si, ids, pl, ...pack }), prm = () => S.tripP(ord());
  const bias = (k, n = 3) => { const w = PLACE[k].w, L = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, n), t = Object.values(w).reduce((a, b) => a + b, 0); return L.map(([q, v]) => [q, v / t]); }, // 出什么东西也是越探越清楚（12-27 她定的）：没去过不详，去过一回知道主要出什么，熟悉了知道三样，精通了全知道，还知道各有多少
  seen = k => { const n = S.knowLv(k); return n ? bias(k, [0, 1, 3, 9][n]) : []; }, seenT = k => { const L = seen(k), f = S.knowLv(k) > 2; return L.length ? L.map(([q, v]) => GN[q] + (f ? v > .4 ? '（大量）' : v > .2 ? '（较多）' : '（少量）' : '')).join('、') : '不详'; }, danger = k => clamp(Math.round(PLACE[k].risk / .48), 1, 5);
  const known = k => S.kn[k] > 0 || !!PLACE[k].trade, mark = (k, ok) => { const hot = ok && danger(k) > 2, F = hot ? 'M32 5.500 59 32 32 58.500 5 31.500z' : ok ? 'M11 12.500 53 11 52.500 52.500 11.500 53z' : 'M32 9 55 32 32 55 9 32z'; return `<svg class="mk ${ok ? hot ? 'h' : '' : 'u'}" viewBox="-14 -14 92 92"><path class="w" d="${F}"/><path class="fr" d="${F}"/>${ok ? `<path class="gl" d="${GL[PLACE[k].gl || k] || GL.depot}"/><path class="tk" d="M32-7v7M32 64v7M-7 32h7M64 32h7"/><path class="bk" d="M-9 3V-9H3M61-9H73V3M73 61V73H61M3 73H-9V61"/><path class="cr" pathLength="100" d="M50-3C28-13-7 3-9 31-11 61 20 77 44 72 71 66 80 38 68 14 58-6 32-12 12-2-4 6-12 24-11 40"/>` : '<text x="32" y="41" text-anchor="middle">?</text>'}</svg>`; };
  // 图廓：一圈黑白相间的刻度，字母横着、数字竖着，淡淡的方格网
  { const X = [], c = 160; let h = ''; for (let x = c; x < 1600; x += c) h += `M${x} 0V900`; for (let y = 150; y < 900; y += 150) h += `M0 ${y}H1600`; let q = `<path d="${h}" class="g1"/>`; for (let i = 0; i < 20; i++) q += `<rect x="${i * 80}" y="878" width="80" height="6" fill="${i % 2 ? '#e9dcb8' : '#2b2018'}"/>`; for (let i = 0; i < 12; i++) q += `<rect x="1570" y="${i * 75}" width="6" height="75" fill="${i % 2 ? '#2b2018' : '#e9dcb8'}"/>`; for (let i = 0; i < 10; i++) q += `<text x="${i * c + 80}" y="871" text-anchor="middle">${'ABCDEFGHJK'[i]}</text>`; for (let i = 0; i < 6; i++) q += `<text x="1559" y="${i * 150 + 81}" text-anchor="middle">${i + 1}</text>`; q += '<g transform="translate(1486 176)" class="cmp"><circle r="34"/><path d="M0-46 8 0 0 12-8 0z" class="f"/><path d="M0 46 8 0 0 12-8 0z"/><path d="M-40 0h10M40 0H30"/><text y="-52" text-anchor="middle">N</text></g><g transform="translate(1250 850)" class="scl"><path d="M0 0H200M0-7V7M50-4V4M100-7V7M200-7V7"/><path d="M0 0H50M100 0H200" class="b"/><text x="0" y="-12" text-anchor="middle">0</text><text x="100" y="-12" text-anchor="middle">1</text><text x="200" y="-12" text-anchor="middle">2 km</text></g>'; $('.grat', P.e).innerHTML = `<defs><clipPath id="pp"><rect x="20" y="12" width="1560" height="876"/></clipPath><filter id="pen" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter></defs><g clip-path="url(#pp)">${q}</g>`; }        // 都画在纸上，别画到桌子上
  // 地图是一点点画出来的（12-27 她：“一开始应该是未知, 由玩家自己慢慢探索开地图”）：没探过的是白纸，去过的地方和走过的路才有图，去得越多露得越大。能去还没去过的只有一个问号，再远的什么都没有
  const FW = 1560, FH = 876; let fogK = ''; const fr = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); }, fog = () => {
    const key = SITES.map(k => S.knowLv(k)).join('') + (S.placeOn('bridge') ? 'b' : ''), box = $('.fogs', P.e); if (key === fogK) return; const pap = new Image(); pap.onload = () => {
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = FW / 2; c.height = FH / 2; g.scale(.5, .5); g.fillStyle = '#e9d8b2'; g.fillRect(0, 0, FW, FH); g.globalAlpha = .4; g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 9; i++) { g.save(); g.translate(260 + (i % 3) * 520, 146 + (i / 3 | 0) * 292); if (i & 1) g.scale(-1, 1); if (i & 2) g.scale(1, -1); g.drawImage(pap, 24, 24, 572, 512, -261, -147, 522, 294); g.restore(); }
      g.globalAlpha = 1; const v = g.createRadialGradient(FW * .5, FH * .45, 260, FW * .5, FH * .5, 980); v.addColorStop(0, '#fff'); v.addColorStop(.55, '#d9c8a6'); v.addColorStop(1, '#94815f'); g.fillStyle = v; g.fillRect(0, 0, FW, FH); g.globalCompositeOperation = 'destination-out';
      let n = 1; const blob = (x, y, r) => { x += (fr(n) - .5) * r * .3; y += (fr(n + .3) - .5) * r * .3; r *= .82 + .36 * fr(n + .6); n++; const q = g.createRadialGradient(x, y, r * .5, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(.55, '#000b'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }, at = p => { const [x, y] = XY(p); return [x - 20, y - 12]; }, spot = (p, r) => { const [x, y] = at(p); for (let i = 0; i < 7; i++) { const a = i * .9 + fr(n), d = i ? r * .42 : 0; blob(x + Math.cos(a) * d, y + Math.sin(a) * d * .85, r * (i ? .62 : .85)); } };
      spot(AT.camp, 150); for (const k in PLACE) { const l = PLACE[k].trade ? +S.placeOn(k) : S.knowLv(k); if (!l) continue; spot(AT[k], [0, 135, 175, 215][l]); const W = WAY[k].map(at); for (let i = 1; i < W.length; i++) { const [a, b] = [W[i - 1], W[i]], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 30); for (let j = 0; j < m; j++) blob(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m, 46 + 12 * l); } }
      if (SITES.every(k => S.knowLv(k))) { g.fillStyle = '#000'; g.fillRect(0, 0, FW, FH); }        // 十六处都去过，整张图就齐了
      const old = fogE; box.prepend(c); fogE = c; if (old) { old.style.opacity = 0; setTimeout(() => box.contains(old) && box.removeChild(old), 1700); } fogK = key; };
    pap.src = AS.pap; };
  const STA = { bay: [96, 783], mill: [120, 622], port: [190, 716], dam: [206, 676] }[MAPID], STN = { bay: '车站', mill: '车站', port: '码头', dam: '车场' };
  let fogE = null; const pins = () => { fog(); let h = Object.keys(AT).map(k => { const [x, y] = XY(AT[k]); if (k === 'camp') return `<div class="pin" style="left:${x}px;top:${y}px;pointer-events:none"><svg class="mk c" viewBox="-14 -14 92 92"><path class="w" d="M4 14 60 13V49H4.500z"/><path class="fr" d="M4 74V14L60 13V49H5"/><path class="gl" d="M19 42 32 21 45 42zM32 21v21M27 42l5-9 5 9"/></svg><b>营地</b></div>`; if (!S.placeOn(k)) return ''; const ok = known(k), lost = S.strayAt(k); return `<button class="pin ${k === pl ? 'on' : ''}" data-k="${k}" data-t="place:${k}" data-s="r" style="left:${x}px;top:${y}px">${mark(k, ok)}${ok ? `<b>${PLACE[k].n}</b>` : ''}${S.clueAt() === k ? `<i class="cl_" data-t="txt:线索|这里可能有重要装备，需手动探索">!</i>` : ''}${PLACE[k].trade && S.mk.big ? `<i class="cl_" data-t="txt:大单|${WHO[S.mk.big.w].full}|${tradeName(S.mk.big.k)}：${S.mk.big.n - S.mk.big.got}">!</i>` : ''}${lost.length ? `<span class="lo_"><span>${lost.slice(0, 3).map(r => face(r)).join('')}</span><em>失踪</em></span>` : ''}</button>`; }).join(''); if (S.railTo().length) { const [x, y] = XY(STA), L = S.railTo(), nw = L.filter(k => !S.bases[k] && k !== 'bay'); h += `<button class="pin sta" data-t="txt:${STN[MAPID]}|${L.map(k => MAPS[k].n).join('|')}" data-s="r" style="left:${x}px;top:${y}px"><svg class="mk" viewBox="-14 -14 92 92"><path class="w" d="M4 13 48 13 62 32 48 51 4 51z"/><path class="fr" d="M4 13 48 13 62 32 48 51 4 51zM14 51V74"/><path class="gl" d="M13 41V26l7-6h9v21zM29 41V31h15v10zM18 41a3.500 3.500 0 1 0 .1 0M37 41a3.500 3.500 0 1 0 .1 0M20 24h5v5h-5z"/></svg><b>${STN[MAPID]}</b>${nw.length ? '<i class="cl_">!</i>' : ''}</button>`; } patch($('.pins', P.e), h); $$('button.pin', P.e).forEach(b => b.onclick = () => b.dataset.k ? open(b.dataset.k) : (cue('click'), PG.train.open())); };
  const back = (L, d) => { let i = L.length - 1; for (; i > 0; i--) { const [x, y] = L[i], [a, b] = L[i - 1], s = Math.hypot(a - x, b - y); if (s >= d && s) return [x + (a - x) * d / s, y + (b - y) * d / s]; d -= s; } return L[0]; };        // 从终点往回数多远是哪儿
  const base = XY(AT.camp), rings = () => { let h = ''; const n = Q().length; if (pack && n) { const p = prm(), L = PLACE[pl], [tx, ty] = XY(AT[pl]), far = ((pack.kit.food || 0) / n - pack.stay + 1) / (legs(L, p.cart, p.know, 0, p.sk?.cut) + legs(L, p.cart, p.know, 1, p.sk?.cut)), r = clamp((Math.hypot(tx - base[0], ty - base[1]) + 26) * far, 18, 1300);        /* 口粮刚好够来回，圈就刚好过那个地点：推车慢、熟路近、坐火车快都算在里头 */ h += `<circle cx="${base[0]}" cy="${base[1]}" r="${r}" fill="#a5331f0f" stroke="#a5331f" stroke-width="3" stroke-dasharray="14 7"/>${(([x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" style="fill:#a5331f;font-size:20px">补给范围</text>`)([-.5, -.75, -1, -.25, .25, .5, -1.25].map(a => [base[0] + r * Math.cos(a), base[1] + r * Math.sin(a)]).find(([x, y]) => !Object.keys(AT).some(k => { const [a, b] = XY(AT[k]); return (k === 'camp' || S.placeOn(k)) && Math.abs(x - a) < 96 && y - b > -34 && y - b < 66; }) && x > 180 && x < 1420 && Y0 + (y - lift_) * MY > 100 && Y0 + (y - lift_) * MY < VH - tray.offsetHeight - 44 && y > 0 && y < 900) || [base[0] + 60, base[1] - 60])}`; } const line = (Q, ride) => `<path d="M${Q.map(q => q.map(v => v.toFixed(0)).join(' ')).join('L')}" fill="none" stroke="#a5331f" stroke-width="${ride ? 3 : 3.4}"${ride ? '' : ' stroke-dasharray="13 8"'} stroke-linecap="round" opacity=".9"/>`, stop = ([x, y]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6" fill="#f0e4c4" stroke="#a5331f" stroke-width="3"/>`;
    const L = [pl && !note.classList.contains('hid') ? [pl, !!S.freightKg(pl)] : 0, ...S.sqs.filter(q => q.st === 'out').map(q => [q.pl, byRail(q)])].filter(Boolean); for (const [k, rail] of L.filter((a, i) => L.findIndex(b => b[0] === a[0] && b[1] === a[1]) === i)) h += (rail ? railRoute(k).map((Q, i) => line(Q, i === 1)).join('') + railRoute(k).slice(1).map(Q => stop(Q[0])).join('') : line(WAY[k].map(XY))) + `${(L => { const e = L[L.length - 1], p = back(L, 40), a = back(L, 48), d = Math.hypot(p[0] - a[0], p[1] - a[1]), u = [(p[0] - a[0]) / d, (p[1] - a[1]) / d], z = (f, s) => `${(p[0] - u[0] * f - u[1] * s).toFixed(1)} ${(p[1] - u[1] * f + u[0] * s).toFixed(1)}`; return `<path d="M${z(0, 0)}L${z(22, 11)}L${z(15, 0)}L${z(22, -11)}z" fill="#a5331f"/>`; })(route(k, rail))}`; patch(rg, h); };
  // 贸易站：不搜东西，说的是摊主手里有多少零件、几夜换货、谁急着要什么
  const stallRows = () => { const M = S.mk; return row('摊主零件', num(Math.floor(M.cash))) + row('换货', Math.max(1, M.nx - S.cyc) + ' 夜后') + (M.hot ? row('急缺', tradeName(M.hot)) : '') + (M.cold ? row('滞销', tradeName(M.cold)) : '') + (M.big ? row('大单', `${WHO[M.big.w].n}　${tradeName(M.big.k)} ${num(M.big.n - M.big.got)}`) : ''); };
  const stkN = k => { const v = S.stockOf(k); return v > .8 ? '充足' : v > .5 ? '较多' : v > .2 ? '较少' : '稀少'; }; // 眺望：危险在哪儿。路上按要走几夜算，室内按里头多凶算
  const W3 = (v, a, b, L) => L[v < a ? 0 : v < b ? 1 : 2], view = k => { if (!S.rats.some(r => !r.hurt && S.has(r, 'view'))) return ''; const q = PLACE[k], g = q.risk; return row('路上遭遇', W3(q.d * (.17 + .16 * g), .45, 1, ['很少', '偶尔', '频繁'])) + row('夜间袭击', W3(g, .8, 1.6, ['很少', '偶尔', '频繁'])); };
  // 地形和敌人：枪怎么配看这个。丧尸只用一句概括，不一类一类列；没去过是“不详”，去得越多越清楚：多不多，有没有护甲、巨汉，各有多少（12-27 她定的）
  const land = k => { const q = PLACE[k], n = S.knowLv(k), kn = n && Math.min(3, n + (S.rats.some(r => !r.hurt && S.has(r, 'view')) ? 1 : 0)), A = q.ar > .05, B = q.big > .6; return row('地形', !n ? '不详' : `${q.so > 125 ? '开阔' : q.so > 85 ? '较开阔' : '街道'}，室内${q.si > 34 ? '宽敞' : q.si > 15 ? '普通' : '狭窄'}`) + row('丧尸', !kn ? '不详' : W3(q.risk, .7, 1.4, ['少量', '较多', '密集']) + (kn < 2 || !A && !B ? '' : kn < 3 ? `，有${A && B ? '护甲和巨汉' : A ? '护甲' : '巨汉'}` : (A ? q.ar > .25 ? '，护甲较多' : '，护甲少' : '') + (B ? q.big > 1.3 ? '，巨汉较多' : '，巨汉少' : ''))); };
  TIPS.weak = () => { const L = pack ? S.weakOf(ord()) : []; return `<h5>评估</h5>${L.length ? L.map(v => `<p>${v}</p>`).join('') : '<p>配置合适</p>'}`; };        // 只说缺什么，不给战力的数（12-27 她：“别显示战力, 很影响沉浸感”）
  TIPS.place = k => PLACE[k].trade ? `<h5>${PLACE[k].n}</h5>${stallRows()}${row('危险度', DGR[danger(k)])}${S.freightKg(k) ? row('铁路接运', '+' + S.freightKg(k) + ' 千克') : ''}` : `<h5>${S.nameP(k)}</h5>${row('物资', seenT(k))}${row('危险度', S.kn[k] > 0 || view(k) ? DGR[danger(k)] : '不详')}${land(k)}${S.freightKg(k)?row('铁路接运','+'+S.freightKg(k)+' 千克'):''}${view(k)}${row('探索度', KNOW[S.knowLv(k)])}${S.knowLv(k) ? row('剩余物资', stkN(k)) : ''}`;
  // 左上：两支小队各自在哪
  const nq = q => { const k = q.pl || q.res?.pl; return S.kn[k] > 0 || PLACE[k].trade || (q.G ? S.sqLog(q) : q.res?.log || []).some(e => e.k === 'arrive') ? PLACE[k].n : '未知地点'; };        // 小队走到了，才知道那是哪儿
  const status = q => {
    if (q.res) return '已返回';
    if (q.st !== 'out') return q.auto ? S.autoWait(q) || '明早出发' : q.halt ? `自动已停止：${q.halt}` : '待命';
    const { now, returning, left } = S.sqRoute(q);
    return returning ? `返程中　还需 ${left} 夜` : `${nq(q)}　第 ${now + 1} 夜`;
  };
  // 手动、自动：跟城墙左下角那几个开关一个样。悬停说清楚带什么回来、已经跑了几趟
  const autoH = () => {
    const q = q_(), bar = S.autoBar(q), run = q.run, L = run ? rewardEntries(run.got).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${GN[k]}：${rewardQty(Math.round(n), '+')}`) : [];
    const tip = ['探索方式', ...(PLACE[q.pl]?.trade ? ['按长期买卖的设定往返铁桥贸易站'] : ['按上一趟的地点、队员和补给自动出发', '自动探索只带回普通物资，收获 −50%，罐头肉和调料 −75%']), ...(bar ? [bar] : [`目的地：${S.nameP(q.pl)}`]), ...(run ? [`已完成 ${run.n} 次`, ...L] : [])];
    return `<span class="sqa"><button class="${q.auto ? '' : 'off'} ${bar && !q.auto ? 'bar' : ''}" data-t="txt:${tip.join('|')}"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><span>探索方式<b>${q.auto ? '自动' : '手动'}</b></span></button></span>`;
  };
  const tabs = () => { const n = S.sqMax; patch($('.sqt', P.e), n ? S.sqs.slice(0, n).map((q, i) => `<button data-i="${i}" class="${i === si ? 'on' : ''}">${n > 1 ? `小队 ${i + 1}` : '小队'}<small>${status(q)}</small>${q.res ? '<u>!</u>' : ''}</button>`).join('') + autoH() : ''); const a = $('.sqa button', P.e); if (a) a.onclick = () => { const q = q_(), w = S.setAuto(si, !q.auto); if (w) { shakeE(a); return toast(w); } upd(); }; $$('.sqt>button', P.e).forEach(b => b.onclick = () => { si = +b.dataset.i; tabs(); const q = q_(); pack = null; tray.classList.remove('on'); note.classList.remove('on'); if (q.res) report(); else if (q.st === 'out') watch(); else { rst(); toast('选择探索地点'); } }); };
  for (const v of ['click', 'pointerdown']) tray.addEventListener(v, e => { if (!pack) e.stopPropagation(); }, true);        // 正在收起的编队面板不接点击
  const placeNote = () => {
    const [x, y] = P.onTable(XY(AT[pl]));
    note.style.left = clamp(x + (x > VW - 600 ? -360 : 48), 100, VW - 350) + 'px';
    note.style.top = clamp(y - 150, LO ? 14 : 90, VH - (LO ? 12 : 28) - note.offsetHeight) + 'px';
  };
  const openTrade = k => {
    const q = q_(), out = S.sqs.find(q => q.st === 'out' && q.pl === k), away = q.st === 'out' || !!q.res;
    note.innerHTML = `<div class="cardBody"><h3>${PLACE[k].n}</h3><div class="stl">${Object.entries(WHO).map(([w, v]) => `<div data-t="stall:${w}">${im({ mill: 'i_core', port: 'f_fish', dam: 'f_cheese' }[w])}${v.n}</div>`).join('')}</div>${stallRows()}${row('危险度', DGR[danger(k)])}<footer><button class="btn">货单</button><button class="b2">${out ? '查看小队' : q.res ? '查看战报' : '编队'}</button></footer></div>`;
    hintOff(); placeNote(); note.classList.add('on'); $('.btn', note).onclick = () => { if (away) return board.open(); prep(); if (pack) board.open(0); }; const b = $('.b2', note); b.disabled = away && !out && !q.res; b.onclick = () => { if (out) { si = out.i; tabs(); watch(); } else if (q.res) report(); else prep(); }; rings();
  };
  const open = k => { if (!S.placeOn(k)) return P.spot(k); if (S.sqMax < 1) return toast('探索尚未开放'); $('.mp', P.e).style.transform = ''; pl = k; pack = null; [tray, jr, endb, gp].forEach(e => e.classList.remove('on')); if (q_().st === 'out' || q_().res) { const j = S.sqs.slice(0, S.sqMax).findIndex(q => q.st === 'home' && !q.res); if (j >= 0) { si = j; tabs(); } } const L = PLACE[k], rk = danger(k), out = S.sqs.find(q => q.st === 'out' && q.pl === k), w = q_().res ? '查看战报' : q_().st === 'out' ? '小队在外' : ''; $$('.pin', P.e).forEach(p => p.classList.toggle('on', p.dataset.k === k)); if (L.trade) return openTrade(k); note.innerHTML = `<div class="cardBody"><h3>${S.nameP(k)}</h3>${seen(k).length ? `<div class="bias">${seen(k).map(([q, v]) => { const f = S.knowLv(k) > 2; return `<div data-t="txt:${GN[q]}${f ? '|' + (v > .4 ? '大量' : v > .2 ? '较多' : '少量') : ''}">${im(PIC[q], '', `height:${f ? 24 + v * 60 : 44}px`)}${GN[q]}</div>`; }).join('')}</div>` : row('物资', '不详')}${S.kn[k] > 0 || view(k) ? `<div class="rk" data-t="txt:危险度|${DGR[rk]}">${[1, 2, 3, 4, 5].map(i => im('i_skull', i > rk ? 'f' : '')).join('')}</div>` : row('危险度', '不详')}${land(k)}${view(k)}${row('探索度', KNOW[S.knowLv(k)])}${S.stk[k] && S.kn[k] > 0 ? row('剩余物资', stkN(k)) : ''}${L.lock && S.kn[k] > 0 ? `<p class="lkd">${im('c_lock')}上锁库房<small>需要撬棍或工匠</small></p>` : ''}<footer><button class="btn" ${q_().st === 'out' && !out ? 'disabled' : ''}>${out ? '查看小队' : w || '编队'}</button></footer></div>`; hintOff(); placeNote(); note.classList.add('on'); $('.btn', note).onclick = () => { if (out) { si = out.i; tabs(); watch(); } else if (q_().res) report(); else prep(); }; rings(); };
  const prep = () => { const q = q_(), ot = S.sqs[1 - si]; note.classList.remove('on'); ids = q.ids.filter(i => { const r = R(i); return r && !r.hurt && !r.out && !r.rt; }).slice(0, S.sqCap()); if (!ids.length) ids = S.sqAuto().filter(i => !(ot.st === 'out' && ot.ids.includes(i))); if (!ids.length) ids = S.rats.filter(r => can1(r) && !S.onWall(r) && !(ot.st === 'out' && ot.ids.includes(r.id))).sort((a, b) => lvOf(b.id, '步兵') - lvOf(a.id, '步兵')).slice(0, 2).map(r => r.id);        // 都有活干，先从后勤里挑两只
    if (!ids.length) return toast('没有可以出发的鼠鼠'); pack = { cart: q.cart || 'none', spirit: q.spirit || 'plan' }; if (!S.cartOn(pack.cart)) pack.cart = 'none'; setupPlan(); autoPack(); tray.classList.add('on'); positionTray(); };
  const positionTray = () => {
    const y = Math.max(P.onTable([0, 557])[1], P.onTable(XY(AT[pl]))[1]);
    lift_ = clamp(y - VH + tray.offsetHeight + 74, 0, 340 * MY) / MY;
    $('.mp', P.e).style.transform = `translateY(${-lift_}px)`;
    rings();
  };
  // 编队时只做一次推荐。之后只有玩家点「自动配置」才改写整份行装。
  const autoPack = () => {
    const {stay,kit:items} = S.packFor(ids, pl, pack.cart);
    pack.stay = stay;
    pack.kit = items; pack.own = 0;
    $$('.kt', kit).forEach(updateItem);
    teamChanged();
  };
  const teamChanged = () => { tr(); updatePlan(); rings(); };
  // 货单：没自己改过的，队员、补给一变就重新配一份
  const trading = () => !!PLACE[pl]?.trade, freeKg = () => S.freeKg({ ...ord(), bk: null });
  const gp = $('.gunp', tray);
  // 有备用的枪才换得上；换下来的放回武器库
  const gunPick = (i, at) => { const r = R(i), pwG = g => S.gunFit(r, bestIt(r, g)?.u || 0, pl), now = heavy(S.gid(r)) ? S.sid(r) : S.gid(r), L = [...new Set(S.freeIt(q => !heavy(q.g) && clsOf(q.g) !== 'fire').map(q => q.g))].sort((a, b) => pwG(b) - pwG(a)).slice(0, 7), A = [now, ...L.filter(g => g !== now), ...(now === 'c96' ? [] : ['c96'])]; gp.innerHTML = `<header>${face(i)}<b>${r.n}</b></header>` + A.map(g => { const on = g === now, j = jobOf(g); return `<button data-g="${g}" data-t="gun:${g}" data-s="r" class="${on ? 'on' : ''}">${im(picOf(g))}<span><b>${nameOf(g)}</b><small>${j} ${lvOf(i, j)} 级　${kgOf(g)} 公斤　${on ? '已装备' : g === 'c96' ? '初始武器' : '备用 ' + S.freeIt(g).length}</small></span></button>`; }).join(''); gp.style.left = clamp(at - 60, 96, VW - 900) + 'px'; gp.classList.add('on'); $$('button', gp).forEach(b => b.onclick = e => { e.stopPropagation(); const g = b.dataset.g; if (g !== now) { const side = heavy(S.gid(r)) ? 1 : 0; if (g === 'c96') S.unequip(r, side); else S.equip(r, bestIt(r, g)?.u, side); } gp.classList.remove('on'); teamChanged(); }); };
  pop(gp, () => gp.classList.remove('on'), t => t.closest('.g'));
  const foodList = food => rewardEntries(food).map(([c, v]) => dishName(c) + ' ' + rewardQty(v));
  const kitTip = k => {
    if (k === 'food') {
      const list = foodList(S.foodPack(pack.kit.food || 0));
      return [KIT.food.n, KITD.food, '每份重量：' + +S.foodKg.toFixed(3) + ' 公斤', '先吃干粮，再从低档菜吃起', ...list].join('|');
    }
    return [KIT[k].n, KITD[k], '重量：' + KIT[k].kg + ' 公斤', ...Object.entries(unitC(k)).map(([q, v]) => `消耗：${GN[q]} ${v}`)].join('|');
  };
  const kit = $('.kit', tray);
  kit.innerHTML = Object.keys(KI).map(k => `<div class="kt" data-k="${k}">
    ${im(KI[k])}<b>${KIT[k].n}</b>
    <div class="c"><button data-d="-1" aria-label="减少${KIT[k].n}">−</button><span class="n"></span><button data-d="1" aria-label="增加${KIT[k].n}">+</button></div>
  </div>`).join('');
  const updateItem = el => {
    const k = el.dataset.k, n = pack.kit[k] || 0;
    el.classList.toggle('z', !n);
    $('img', el).dataset.t = 'txt:' + kitTip(k);
    $('.n', el).textContent = n;
    $('button[data-d="-1"]', el).disabled = !n;
  };
  kit.onclick = e => {
    const item = e.target.closest('.kt'), d = e.target.tagName === 'IMG' ? 1 : +e.target.dataset.d;
    if (!pack || !item || !d) return;
    const k = item.dataset.k, n = pack.kit[k] || 0, top = stk(k);
    if (d > 0 && n >= top) { shakeE(item); return toast(`${KIT[k].n}：材料不足`); }
    const step = k === 'food' ? Q().length : 1;
    pack.kit[k] = d > 0 ? Math.min(n + step, top) : Math.max(0, n - step);
    updateItem(item);
    updatePlan();
    if (k === 'food') rings();
  };
  const tr = () => { const T = Q(), n = T.length, boss = T.filter(m => m.job === 'lead').sort((a, b) => b.sc - a.sc)[0], cap = S.sqCap(), W = Math.min(122, ((LO ? Math.max(360, VW - 570) : 520)) / (n - 1 + (n < cap ? 1 : 0) || 1));
    $('.sq', tray).classList.toggle('den', n > 6); patch($('.sq', tray), T.map((m, k) => `<div class="mb" data-i="${m.id}" style="left:${k * W}px;width:${W}px;z-index:${20 - k};--h:${Math.round(tallOf(R(m.id)) * .5)}px">${bodyOf(m.id, .5, W / 2, 0, 'm', 1)}<div class="hd4">${JN[m.job] ? `<em>${m.job === 'lead' && m !== boss ? '侦察' : JN[m.job]}</em>` : ''}<button class="rm" data-i="${m.id}" data-t="txt:移出小队">×</button></div><button class="g" data-i="${m.id}" data-t="rat:${m.id}"><b>${m.n}</b><u>${nameOf(m.g)}</u></button></div>`).join('') + (n < cap ? `<button class="mb add" style="left:${n * W + 8}px;width:${Math.min(92, W * .8)}px" data-t="txt:添加队员">+</button>` : ''));
    const key = () => T.some(m => m.sc) ? T.some(m => m.job === 'med') ? T.some(m => m.job === 'eng') ? '步兵' : '工匠' : '医疗' : '侦察';
    $$('.rm', tray).forEach(b => b.onclick = () => out(+b.dataset.i)); $$('.mb[data-i]', tray).forEach(b => b.onpointerdown = e => lift(e, b)); $$('.g', tray).forEach((b, k) => b.onclick = () => gunPick(+b.dataset.i, 100 + k * W)); const ad = $('.add', tray); if (ad) ad.onclick = () => pickRat('添加队员', key(), i => { ids.push(i); teamChanged(); }, [...ids, ME]);
  };
  // 移出小队：点叉，或者把鼠提起来，松在编队面板上头那片
  const zone = $('.rmz', P.e), out = i => { if (ids.length < 2) return toast('至少需要 1 只'); hintOff(); ids = ids.filter(q => q !== i); teamChanged(); return 1; };
  const outsideTeam = y => y < VH - tray.offsetHeight - 4;
  const lift = (e, b) => { if (e.button || e.target.closest('.rm')) return; const id = +b.dataset.i, x0 = e.clientX, y0 = e.clientY, less = ids.length < 2; let g = null, r, over = 0; const mv = q => { if (!g) { if (Math.hypot(q.clientX - x0, q.clientY - y0) < 9) return; hintOff(); gp.classList.remove('on'); r = rc($('.m', b)); g = el('div', 'held', `<img src="${$('.m', b).src}" style="height:${r.h}px">`); st.append(g); b.classList.add('up'); document.body.classList.add('dragging'); zone.className = 'rmz on' + (less ? ' no' : ''); } const [x, y] = pt(q); g.style.transform = `translate(${x}px,${y}px)`; over = outsideTeam(y); zone.classList.toggle('lit', over); $('b', zone).textContent = less ? '至少需要 1 只' : over ? '松开移出小队' : '移出小队'; };
    const up = async q => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!g) return; document.body.classList.remove('dragging'); zone.className = 'rmz'; const eat = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 40); const [x, y] = pt(q), h = g.innerHTML; g.remove(); const a = { x: x - r.w / 2, y: y - 20, w: r.w, h: r.h }; if (outsideTeam(y) && !less && q.type === 'pointerup') { fly(h, a, { x: x - r.w / 2, y: y - 150, w: r.w * .5, h: r.h * .5 }, 240); out(id); toast(`${NM(id)} 移出小队`); } else { await fly(h, a, rc($('.m', b)), 200); b.classList.remove('up'); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
  const cartH = () => !S.cartOn('hand') ? '' : `<div class="opt ct">${Object.keys(CARTS).filter(k => S.cartOn(k)).map(k => `<button data-c="${k}" class="${pack.cart === k ? 'on' : ''}" data-t="txt:${CART[k].n}|负重：+${CART[k].kg} 公斤${CARTS[k].fuel ? `|汽油：${CARTS[k].fuel}` : ''}">${CART[k].n}</button>`).join('')}</div>`;
  const panel = $('.go', tray);
  // 每次打开编队时创建一次，连点补给时保留按钮、图标和上次的预测。
  const setupPlan = () => {
    panel.innerHTML = `<div class="r"><span>负重</span><span><b class="n weight"></b> / <span class="n limit"></span> 公斤</span></div>
      <div class="beam"><i class="tape"></i></div>${cartH()}
      ${trading() ? `<button class="bks"><span>卖出<b class="n g"></b></span><span>买入<b class="n s"></b></span><em>货单</em></button>` : `<div class="r"><span>停留</span><span class="step"><button data-s="-1">−</button><b><span class="n"></span> 夜</b><button data-s="1">+</button></span></div>
      <div class="opt">${Object.entries(SPIRIT).map(([k, v]) => `<button data-o="${k}" data-t="txt:${v.n}|${SPD[k]}">${v.n}</button>`).join('')}</div>`}
      <div class="r big_ risk" data-s="l"><span>评估</span><b></b></div>
      <div class="r big_ haul" data-s="l"><span>收获</span><span class="rh">${(trading() ? ['part'] : seen(pl).slice(0, 3).map(b => b[0])).map(k => im(PIC[k])).join('')}<b></b></span></div>
      <div class="r sm"><span>预计 <b class="n nights"></b> 夜</span><span class="room">可携带 <b class="n"></b> 公斤</span></div>
      <div class="bt"><button class="btn"></button><button class="b2">自动配置</button></div>`;
    $$('.step button', panel).forEach(b => b.onclick = () => {
      const stay = clamp(pack.stay + +b.dataset.s, 1, 5);
      if (stay === pack.stay) return;
      pack.stay = stay; updatePlan(); rings();
    });
    $$('[data-o]', panel).forEach(b => b.onclick = () => {
      if (pack.spirit === b.dataset.o) return;
      pack.spirit = b.dataset.o; updatePlan();
    });
    $$('[data-c]', panel).forEach(b => b.onclick = () => {
      if (pack.cart === b.dataset.c) return;
      pack.cart = b.dataset.c; updatePlan(); rings();
    });
    $('.btn', panel).onclick = leave;
    const bks = $('.bks', panel); if (bks) bks.onclick = () => board.open(0);
    $('.b2', panel).onclick = () => {
      const team = S.sqAuto(S.sqCap(), 1, pl).filter(i => !(S.sqs[1 - si].st === 'out' && S.sqs[1 - si].ids.includes(i)));
      if (team.length) ids = team;
      autoPack();
    };
  };
  const setValue = (selector, value, color) => {
    const node = $(selector, panel);
    if (!node) return;
    if (node.textContent !== String(value)) node.textContent = value;
    if (color) node.style.color = color;
  };
  const kg = n => +n.toFixed(3);
  const updatePlan = () => {
    const trade = trading(); if (trade && (!pack.own || !pack.bk)) pack.bk = S.tradeAuto(Math.max(0, freeKg())); else if (trade) S.bkTrim(pack.bk); const bill = trade && S.bkSum(pack.bk);
    const team = Q(), weight = load(team, pack, S.foodKg) + (bill ? bill.kg : 0), limit = room(team, prm());
    const over = weight > limit, why = S.leaveWhy(ord()), beam = $('.beam', panel);
    const freight=S.freightKg(pl);
    beam.dataset.t=freight?'txt:铁路接运|载重 +'+freight+' 千克|'+(trade?'少走一夜':'往返各少走一夜'):'txt:载重';
    beam.dataset.rail=freight;
    const immediate = !tray.classList.contains('on') || beam.classList.contains('ov') !== over;
    setValue('.weight', kg(weight));
    setValue('.limit', kg(limit));
    setValue('.step .n', pack.stay);
    setValue('.room b', kg(Math.max(0, limit - weight)));
    beam.classList.toggle('ov', over);
    $('.tape', beam).style.setProperty('--p', Math.min(100, weight / (limit || 1) * 100) + '%');
    $$('[data-o]', panel).forEach(b => b.classList.toggle('on', pack.spirit === b.dataset.o));
    $$('[data-c]', panel).forEach(b => b.classList.toggle('on', pack.cart === b.dataset.c));
    $('.btn', panel).disabled = !!why;
    setValue('.btn', why && why !== '超重' ? why : '出发');

    const risk = $('.risk', panel), haul = $('.haul', panel);
    panel.classList.toggle('overload', over);
    setValue('.haul > span:first-child', over ? '需减重' : trade ? '合计' : '收获');
    if (trade) { setValue('.bks .g', num(bill.gain)); setValue('.bks .s', num(bill.spend)); }
    if (over) {
      delete risk.dataset.t; delete haul.dataset.t;
      setValue('.risk b', '超重', '#ff9d7d');
      setValue('.rh b', kg(weight - limit) + ' 公斤', '#ff9d7d');
    } else {
      risk.dataset.t = 'weak:1';
      if (trade) { delete haul.dataset.t; setValue('.rh b', (bill.net > 0 ? '+' : bill.net < 0 ? '−' : '') + num(Math.abs(bill.net)), bill.net < 0 ? '#ff9d7d' : '#c8dc8e'); } else haul.dataset.t = 'txt:预计收获|按地点、停留时间和可携带重量估计';
    }

    // 首次打开和跨过载重上限时立即更新。连续调配时合并模拟，结果算好后同帧替换三项。
    clearTimeout(eT);
    const current = pack;
    const predict = () => {
      if (pack !== current || !team.length) return;
      const g = guess(team, prm(), 200);
      setValue('.nights', Math.round(g.nights));
      if (over) return;
      if (trade) { const u = sureOf(g); setValue('.risk b', SURE[u], ['#ff9d7d', '#ff9d7d', '#f0c46a', '#e6dc9a', '#c8dc8e'][u]); return; }
      g.rich *= .25 + .75 * S.stockOf(pl);
      const u = sureOf(g), h = richOf(g, S.sqCap());
      setValue('.risk b', SURE[u], ['#ff9d7d', '#ff9d7d', '#f0c46a', '#e6dc9a', '#c8dc8e'][u]);
      setValue('.rh b', RICH[h], ['#cfc8b4', '#e6dc9a', '#f5c56a', '#ffb347'][h]);
    };
    if (immediate) predict(); else eT = setTimeout(predict, 60);
  };
  const leave = () => { if (trading()) S.bkTrim(pack.bk); const o = { i: si, ids: [...ids], pl, stay: pack.stay, spirit: pack.spirit, cart: pack.cart, ...trading() && { bk: pack.bk }, kit: Object.fromEntries(Object.entries(pack.kit).filter(q => q[1] > 0)) }, w = S.leave(o); if (w) return toast(w); own(); toast(`小队出发，目的地：${S.nameP(pl)}`); tray.classList.remove('on'); pack = null; pl = ''; $('.mp', P.e).style.transform = ''; tabs(); refresh(); watch(); };
  const kind = { deal: '交易', camp: '过夜', escape:'突围', contact:'遭遇', screen:'接应', trace:'发现', relief:'掩护', radio:'联络', path:'应变', recall: '召回', arrive: '抵达', sneak: '潜行', road: '遭遇', search: '搜寻', push: '强攻', raid: '夜袭', rest: '休整', hungry: '断粮', turn: '折返', leave: '返程', rout: '撤退', stray: '踪迹', reunion: '重逢', store: '入库', home: '回营', find: '发现' };
  // 看到第几行记在这一趟身上（own.seen，跟着存档走）：看过的直接摆好，没看过的一条条往外写。
  // live 是正在往外写的那一回，中途又来新内容就接在后头，不打断
  let shown = 0, jk = '', read = [], live = null;
  const halt = () => { clearTimeout(P.tm); live = null; };
  const jour = (ln, k, h, own, slow, tag) => {
    const box = $('.tx', jr);
    // 同一趟接着往下写。只有前面的内容变了才重排，正在往回看的留在原处
    const stay = jk === k && box.scrollHeight - box.clientHeight - box.scrollTop >= 24 ? box.scrollTop : -1;
    if (jk !== k || read.some((t, i) => ln[i]?.[0] !== t)) { jk = k; box.replaceChildren(); shown = 0; halt(); }
    $('h3', jr).innerHTML = h;
    jr.classList.add('on');
    if (live && slow && live.tag === tag) { live.ln = ln; return live.p; }
    halt();
    const put = () => {
      const [t, c, event] = ln[shown++];
      if (c === 'd') {
        const night = el('section');
        night.append(el('h4', '', t));
        box.append(night);
      } else {
        const night = box.lastElementChild?.tagName === 'SECTION' ? box.lastElementChild : box;
        if (event || night.lastElementChild?.tagName !== 'ARTICLE') {
          const entry = el('article', '', `<b>${kind[event] || '途中'}</b>`);
          night.append(entry);
        }
        night.lastElementChild.append(el('p', c, t));
      }
    };
    // 追加日志时只跟随正在看末尾的玩家。页首若只剩几行残句，就从下一条完整记录读起。
    const append = end => {
      const follow = box.scrollHeight - box.clientHeight - box.scrollTop < 24;
      while (shown < end) put();
      read = ln.slice(0, shown).map(q => q[0]);
      if (!ln.idle && !(own.seen >= shown)) own.seen = shown;
      if (!follow) return;
      box.style.paddingBottom = '';
      const top = box.scrollHeight - box.clientHeight;
      if (top > 0) {
        const first = $$('h4,article', box).find(e => e.offsetTop >= top);
        if (first && first.offsetTop - top < 80) box.style.paddingBottom = (9 + first.offsetTop - top) + 'px';
      }
      box.scrollTop = box.scrollHeight;
    };
    const old = Math.min(own.seen || 0, ln.length);
    if (!slow || ln.idle || old >= ln.length) { append(ln.length); if (stay >= 0) box.scrollTop = stay; return null; }
    if (shown < old) append(old);
    const me = live = { ln, tag };
    return me.p = new Promise(ok => {
      const nx = () => {
        if (live !== me) return;
        if (!jr.classList.contains('on')) return halt();
        ln = me.ln;
        if (shown >= ln.length) { live = null; return ok(); }
        const c = ln[shown][1];
        append(shown + 1); P.tm = setTimeout(nx, c === 'd' ? 260 : 520);
      };
      nx();
    });
  };
  // 还在外面：走到第几夜说到第几夜
  const recall = $('.recall', jr);
  recall.onclick = () => {
    if (!S.recall(si)) return;
    tabs(); watch();
    toast(`小队已掉头，还需 ${S.sqRoute(q_()).left} 夜回营`);
  };
  const watch = () => { const q = q_(); if (q.st !== 'out') return; note.classList.remove('on'); tray.classList.remove('on'); endb.classList.remove('on'); pack = null; const { now: n, returning, left, outbound, turn } = S.sqRoute(q), ln = journalLines(S.sqLog(q), q.G.team.map(m => m.n), q.pl, q.c0 + si * 977 + 3, byRail(q) && [outbound, turn]); if (!ln.length) { ln.push(['小队正在路上。', '']); ln.idle = 1; }
    recall.hidden = returning;
    const info = returning ? `返程中，还需 ${left} 夜` : `已出发 ${n || '不到 1'} 夜`;
    const k = `${si}:${q.c0}`, h = `${nq(q)}<small>${info}</small>`, still_ = () => { hop = null; jr.classList.remove('run'); };
    $('.skip', jr).textContent = '收起'; $('.skip', jr).onclick = rst; still_();
    const p = jour(ln, k, h, q, 1, 'watch');
    if (p) { jr.classList.add('run'); hop = () => { jour(live?.ln || ln, k, h, q); $('.tx', jr).scrollTop = 1e6; still_(); }; p.then(still_); }
    rings(); toks(); };
  const endOf = G => G.trade && G.end === 'ok' ? '交易完成' : END[G.end];
  const END = { recall: '已召回', lost: '队员失踪', break: '撤退', early: '提前返回', ok: '探索完成' };
  // 日志一条条往外写的时候，点日志窗口里哪儿都跳过（12-30 她：“是点击日志窗口”）
  let hop = null;
  jr.addEventListener('click', e => { if (hop && jr.classList.contains('run') && !e.target.closest('button')) { cue('click'); hop(); } });
  // 做买卖的那趟：卖了什么写一行，买回来的和零件跟别的收获一样摆出来
  const tradeSlip = T => `<p class="sold">${T.ok ? T.sold.length ? '卖出　' + T.sold.map(([k, n]) => `${tradeName(k)} ${num(n)}`).join('　') : '' : '未成交，货物已带回'}${T.keep < .995 ? `<em>路上丢失 ${Math.round((1 - T.keep) * 10) || 1} 成货物</em>` : ''}</p>`;
  const tradeGot = T => (T.part ? `<div data-t="res:part" class="${T.part < 0 ? 'neg' : ''}">${im('i_part')}零件<b class="n"> ${T.part < 0 ? '−' : '+'}${num(Math.abs(T.part))}</b></div>` : '') + Object.entries(T.got).filter(([, n]) => n > 1e-8).map(([k, n]) => `<div data-t="ware:${k}">${im(tradeIcon(k))}${tradeName(k)}<b class="n"> ${k === 'core' ? `${n} 夜` : rewardQty(n)}</b></div>`).join('') + (T.it ? `<div class="hv rr ${T.it[0] === 'bp' ? 'plan' : ''}" data-t="gun:${T.it[1]}">${im(picOf(T.it[1]))}<span>${nameOf(T.it[1])}</span><small>${T.it[0] === 'bp' ? '图纸' : '完好'}</small></div>` : '');
  const report = () => { const G = q_().res; if (!G) return; recall.hidden = true; note.classList.remove('on'); tray.classList.remove('on'); const ln = journalLines(G.log, G.team.map(t => t[1]), G.pl, (G.c0 || 0) + si * 977 + 3, G.rail); const returned = foodList(G.returned);
    for(const line of G.reports||[])ln.push([line,'gd','find']);
    for(const line of G.find?.notes||[])ln.push([line,'gd',G.find.id==='ac47'&&!line.includes('研发')?'radio':'trace']);
    const signal=G.reports?.length && Object.keys(POSTS).find(k=>POSTS[k].pl===G.pl);
    if (returned.length) ln.push(['剩余口粮 ' + returned.join('、'), 'gd', 'store']);
    if (G.hens) ln.push([`谷仓后头还有${G.hens > 1 ? '两只' : '一只'}母鸡，装进背包带走，叫了一路。`, 'gd', 'find']); ln.push([{ ok: '都回来了。', recall: '小队已按命令回营。', early: G.trade ? '没走到铁桥就回来了，货都带了回来。' : '没搜完就回来了。', break: '跑回来了，丢了些东西。', lost: `回来了，少了${G.lost || '一只'}。` }[G.end], G.end === 'lost' || G.end === 'break' ? 'bad' : 'gd', 'home']);
    const L = rewardEntries(G.got).sort((a, b) => b[1] - a[1]), big = rewardEntries(G.big);
    const bad = G.bad.map(b => b[0]).filter(n => n !== G.lost);
    const supportHits=G.log.reduce((n,e)=>n+(e.k==='relief'?e.hits||0:0),0);
    const card = () => {
      endb.innerHTML = `<h3>${endOf(G)}<small>${G.nights} 夜${G.kill > 0 ? `　${supportHits?'小队':''}击杀 ${G.kill}` : ''}${supportHits?'　支援击杀 '+supportHits:''}${bad.length ? `　受伤 ${bad.join('、')}` : ''}${G.clue ? `　线索：${S.nameP(G.clue)}` : ''}</small></h3>${G.trade ? tradeSlip(G.trade) : ''}<div class="ld">${G.trade ? tradeGot(G.trade) : ''}${L.map(([k, n]) => `<div data-t="res:${k}">${im(PIC[k])}${GN[k]}<b class="n"> ${rewardQty(n)}</b></div>`).join('')}${big.map(([k, n]) => `<div class="hv rr" data-t="res:${k}">${im(PIC[k])}<span>${GN[k]}<b class="n"> ${rewardQty(n)}</b></span><small>大批</small></div>`).join('')}${findCards(G)}${G.hens ? `<div class="hv" data-t="txt:母鸡|每日鸡蛋 +1">${im('f_egg')}母鸡<b class="n"> ×${G.hens}</b></div>` : ''}${G.who.map(([id, n, t]) => `<div class="hv ${t === 'sci' || t === 'doc' || t === 'wild' ? 'rr' : ''}" data-t="rat:${id}">${face(id)}${n}<small>${{ sci: '科学家', doc: '医生', back: '归队', wild: '归队' }[t] || (S.visitor(id) ? '访客' : '归队')}</small>${S.visitor(id) ? '<small class="ask">篝火处可招募</small>' : ''}</div>`).join('')}${G.trade || G.find?.credit || L.length || big.length || G.hv.length || G.who.length || G.hens ? '' : '<div style="font-size:19px;align-self:center">没有获得物资</div>'}</div><div style="display:flex;gap:26px;align-items:center"><button class="btn">确定</button>${q_().st === 'home' ? '<button class="b2">再次出发</button>' : ''}</div>`;
      endb.classList.add('on'); const [a, b] = $$('button', endb), done = () => { q_().res = null; tabs(); }; a.onclick = () => { done(); rst(); }; if (b) b.onclick = () => { done(); endb.classList.remove('on'); jr.classList.remove('on'); pl = G.pl; prep(); };
      if (signal) {
        const take=el('button','b2 find-line','地图');
        a.after(take);
        take.onclick=()=>{done();signals.show(signal)};
      }
    };
    const k = `${si}:${G.c0 ?? ''}`, skip = $('.skip', jr); if (live?.tag === 'report' && jk === k && jr.classList.contains('on')) return;
    endb.classList.remove('on'); skip.textContent = '跳过'; let d = 0; const end = () => { if (d++) return; hop = null; jr.classList.remove('run'); skip.textContent = '收起'; skip.onclick = rst; card(); }; jr.classList.add('run');
    const h = `${nq(q_())}<small>${G.nights} 夜</small>`; hop = skip.onclick = () => { jour(ln, k, h, G); $('.tx', jr).scrollTop = 1e6; end(); };
    const p = jour(ln, k, h, G, 1, 'report'); if (p) p.then(end); else end(); };
  const along = (Pt, u) => { const D = [0]; for (let i = 1; i < Pt.length; i++) D.push(D[i - 1] + Math.hypot(Pt[i][0] - Pt[i - 1][0], Pt[i][1] - Pt[i - 1][1])); const d = clamp(u, 0, 1) * D[D.length - 1]; let i = D.findIndex(v => v >= d); if (i < 1) i = 1; const t = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return [Pt[i - 1][0] + (Pt[i][0] - Pt[i - 1][0]) * t, Pt[i - 1][1] + (Pt[i][1] - Pt[i - 1][1]) * t]; };
  // 地图上的小队：按夜数走到哪一段，几张脸挤在一起
  const toks = () => {
    const B = $('.sqds', P.e), L = S.sqs.filter(q => q.st === 'out');
    const h = L.map(q => `<button class="sqd" data-i="${q.i}" data-t="txt:小队${S.sqMax > 1 ? ' ' + (q.i + 1) : ''}|目的地：${nq(q)}|成员：${q.ids.length}">${q.ids.slice(0, 5).map(i => face(i)).join('')}</button>`).join('');
    if (B.was !== h) { patch(B, B.was = h); $$('.sqd', B).forEach(b => b.onclick = () => { si = +b.dataset.i; tabs(); watch(); }); }
    $$('.sqd', B).forEach((b, j) => { const q = L[j], [x, y] = along(route(q.pl, byRail(q)), clamp(S.sqAt(q), .04, 1)); b.style.left = x + 'px'; b.style.top = y - 16 + 'px'; });
  };
  const signals=mapSignals(P,Object.assign(k=>XY(AT[k]),{at:XY,has:k=>!!AT[k]}),()=>rst(),route,(k,u,rail)=>along(route(k,rail),u));
  P.sized = () => {
    if (pl && note.classList.contains('on')) placeNote();
    if (pack && pl) {
      const mp = $('.mp', P.e);
      mp.style.transition = 'none';
      positionTray();
      void mp.offsetHeight;
      mp.style.transition = '';
    }
    signals.position();
  };
  // 买卖页。底下“长期买卖”那档的自动开关就是左上角小队的手动、自动
  const board = tradeBoard(P, {
    pack: () => pack && trading() ? pack : null, free: freeKg, why: () => S.leaveWhy(ord()), go: () => leave(), team: () => { if (!pack) prep(); },
    changed: () => { if (!pack) return; pack.own = 1; updatePlan(); },
    auto: box => {
      const q = S.sqs.slice(0, S.sqMax).find(q => q.pl === 'bridge') , bar = q ? S.autoBar(q) : '需要先手动交易一次', key = [q?.i, q?.auto, bar, q && S.autoWait(q), q?.st].join();
      if (box.dataset.k === key) return; box.dataset.k = key; patch(box, `<button class="${q?.auto ? '' : 'off'} ${bar ? 'bar' : ''}"><span class="sw_">${im('sw1', 'a')}${im('sw0', 'z')}</span><span>${S.sqMax > 1 && q ? `小队 ${q.i + 1}　` : "小队"}自动往返<b>${bar || (q.auto ? q.st === 'out' ? '进行中' : S.autoWait(q) || '明早出发' : '已关闭')}</b></span></button>`);
      $('button', box).onclick = e => { if (bar) { shakeE(e.currentTarget); return toast(bar); } const w = S.setAuto(q.i, !q.auto); if (w) { shakeE(e.currentTarget); return toast(w); } cue('click'); board.draw(); upd(); };
    },
  });
  P.trade = m => board.open(m);
  const rst = () => { signals.close(); board.close(); halt(); hop = null; jr.classList.remove('run'); pl = ''; pack = null; [note, tray, jr, endb, gp].forEach(e => e.classList.remove('on')); $('.mp', P.e).style.transform = ''; $$('.pin', P.e).forEach(p => p.classList.remove('on')); rings(); toks(); };
  const sg = () => [S.freightKg(pl),Object.values(S.posts).join(),Object.keys(S.plans).join(),S.relays.identified,S.inv.length,S.sup.rocket,S.sup.air,S.jobs.filter(j=>j.k==='restore').map(j=>j.id).join(),S.cyc, S.sqs.map(q => q.st + !!q.res + q.auto + q.halt + (q.auto && q.st === 'home' ? S.autoWait(q) : '')).join(), S.placeN, S.mk.on, S.mk.big?.k, S.mk.big?.got, S.clueAt(), S.lostL.length ? Object.keys(PLACE).map(k => S.strayAt(k).map(r => r.id)).join() : ''].join('|'), upd = () => { sig = sg(); tabs(); pins(); signals.pins(); toks(); rings(); }, tick = () => { signals.update(); if(pack&&pl&&Number($('.beam',panel).dataset.rail)!==S.freightKg(pl))updatePlan(); if (sg() !== sig) { upd(); if (jr.classList.contains('on') && q_().st === 'out' && !q_().res) watch(); else if (jr.classList.contains('on') && q_().res && !endb.classList.contains('on')) report(); } else toks(); };
  P.in = () => { si = clamp(si, 0, Math.max(0, S.sqMax - 1)); const r = S.sqs.findIndex(q => q.res); if (r >= 0) si = r; $('.sqds', P.e).was = null; upd(); clearInterval(tm); tm = setInterval(tick, 1000); if (r >= 0) report(); }; P.out = () => { clearInterval(tm); rst(); }; P.spot = k => { const p = $(`.pin[data-k="${k}"]`, P.e); toast('未发现，先探索附近地点'); if (p) p.animate([{ scale: 1 }, { scale: 1.5 }, { scale: 1 }], { duration: 520, iterations: 3 }); }; P.open = open; P.prep = prep;
};
