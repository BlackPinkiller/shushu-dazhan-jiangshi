// 菜单定义和执行入口共用，Node 也从这张表逐项执行。
import { MAPID, MAPS } from './realm.js';
import { hopTo, hopIn, STOP, KIT } from './hop.js';
import { Sim, GUN, SUP, SUB, BOSS, SKILLS, SK_MAX, FIELD, WALLMAX } from './sim.js';
import { SKW } from './support.js';
import { POSTS } from './outposts.js';
import { POINTS } from './industry.js';
import { DEVICES } from './defense.js';
import { FOE, FOES } from './foe.js'; import { BKEY } from './bossact.js';
import { WX, SEASON, YR, seasonOf } from './weather.js';
import { RES, QN, nameOf, twOk, heavy } from './goods.js';
import { BLD, KIN, CROP, ingN } from './site.js';
import { PLANS } from './retrofit.js';
import { CLEAR } from './lot.js';
import { LAB } from './lab.js';
import { GRADES, dishName } from './meals.js';
import { JOBS, SLV } from './jobs.js';
import { MOR_CAP } from './rats.js';
import { KNOW, PLACE } from './scout.js';
import { here } from './places.js';
import { WHO } from './trade.js';
import { FINDS } from './encounters.js';
import { TUT, FREE } from './goal.js';
import { chapter, chatter } from './dialogue.js';
import { KIND, bark, banter } from './barks.js';
import * as D from './debugSim.js';

const keys = Object.keys, pairs = Object.entries;
const choices = (label,opts,value) => ({label,opts,value:value ?? opts[0]?.[0]});
const num = (label,value,min,max,step = 1) => ({label,value,min,max,step});
const count = (n = 1,max = 100) => num('数量',n,1,max);
const delta = n => num('增减数量',n,-1000000,1000000);
const list = (label,obj,name = k => obj[k].n) => choices(label,keys(obj).map(k => [k,name(k)]));
const types = (c,more = []) => choices('种类',FOE.filter(f => f.c === c).map(f => [f.k,f.n]).concat(more));
const tier = (label,n,value = 1) => choices(label,Array.from({length:n},(_,i) => [i+1,'第 ' + (i+1) + ' 座']),value);
const building = k => BLD[k].n + (BLD[k].of ? ' ' + k.split('_')[1] : '');
const models = {...GUN,...SUP}, guns = list('型号',models,nameOf);
const places = list('地点',PLACE), supports = choices('支援装备',keys(SUP).filter(k => k !== 'gustav' || POSTS.railgun).map(k => [k,nameOf(k)]));        // 古斯塔夫得有钢厂那条隧道才叫得动
const career = keys(JOBS).filter(k => k !== '指挥官');
const skills = jobs => choices('技能',jobs.flatMap(k => JOBS[k].T.flatMap((row,t) =>
  row.map(([n],j) => [[k,t,j].join('/'),k + ' ' + SLV[t] + ' 级　' + n]))));
const special = skills(career), command = skills(['指挥官']);
const speeds = [.25,.5,1,2,5,10];
const fields = pairs(FIELD).flatMap(([k,q]) => q.lv.map((v,i) => [k+'/'+(i+1),q.name+' '+(i+1)+' 级']));
const mods = pairs(PLANS).filter(([k]) => !BLD[k].no).flatMap(([k,rows]) => rows.flatMap(p => p.options.map(o => [k+'/'+o.id,BLD[k].n+'　'+o.n])));
const chapters = ['篝火','卡车','机匣','架枪','地图','专精','电台','接应','墙根','补给','第一次守夜'];
const rail = ['船坞编号','机车试运转','发现列车炮','炮艇机降落'];
const all = keys(BLD).filter(k => !BLD[k].of && !BLD[k].no);
const multi = all.filter(k => KIN[k].length > 1 && !['fire','table'].includes(k));
const pick = (label,arr) => choices(label,arr.map((name,i) => [i,name]));
const who = (label,rs) => choices(label,rs.map(r => [r.id,r.n + (r.job && !r.me ? '　'+r.job : '') + ' '+r.lv+' 级']));
function plotLines(s,k) {
  // 只为选台词构造当时的情境，不倒退当前任务，不往存档里塞剧情标记。
  const home = s.rats.filter(r => !r.out && !r.hurt && !r.rt);
  const view = {rats:home,guests:s.guests,milestones:{},bLv:()=>0,sick:()=>s.sick(),sqs:[{st:'out'}],res:s.res};
  return chapter(view,k);
}
function lines(s,items) {
  D.check(items?.length,'没有能说话的鼠鼠');
  return {lines:items.map(q => ({...q,n:(s.ratOf(q.id) || s.visitor(q.id))?.n || ''}))};
}
function relay(i) {
  // 让原事件代码生成台词。副本中生成的奖励和标记不会进入本局。
  const q = new Sim();
  if (i === 0) { q.posts.siege = 1; q.plans.hoist = 1; }
  if (i === 1 || i === 2) { q.posts.railgun = 1; if (i === 2) q.relays.tug = q.plans.hoist = 1; }
  if (i === 3) { q.posts.air = 1; q.relays.finds = {ac47:{waiting:true}}; q.restoreDone('air'); }
  else q.checkRail();
  return q.ev.find(e => e.t === 'railStory').text;
}

export function menuFor(s,g = {},title) {
  const L = [];
  let tab = '常用';
  const add = (id,name,fields,run,button = '执行',on = false) => L.push({tab,id,name,fields,run,button,on});
  const hot = (id,name,run,on) => add(id,name,[],run,name,on);
  const toggle = (key,name) => hot(key,name,() => {
    s[key] = +!s[key];
    if (key === 'freeCd' && s[key]) D.cooldown(s);
  },!!s[key]);
  const choose = (id,name,opts,run,button) => add(id,name,[choices(name,opts)],run,button);
  const resource = list('材料',RES,k => k === 'food' ? '干粮（口粮）' : RES[k]);
  const bosses = choices('首领',BOSS.map((b,i) => [i,b.name]).filter(([i]) => FOES[BKEY[i]]));      // 只列这个据点会来的
  add('clock','时间（秒）',[choices('昼夜',[['day','白天'],['night','夜晚']],s.phase === 'night' ? 'night' : 'day'),num('秒',0,0,999,.1)],(p,n) => D.clock(s,p,n),'跳转');
  add('hop','跳图',[choices('据点',keys(MAPS).map(k=>[k,MAPS[k].n]),MAPID),pick('进度',STOP),choices('家当',KIT)],(to,stop,kit) => {
    const o = hopTo(s,to,kit);
    if (o) return {hop:o,name:MAPS[to].n,set:{stop,kit}};        // 换据点要重新开页，写存档归面板管（debug.js）
    hopIn(s,{stop,kit});
  },'跳过去');
  hot('butts','试枪场',() => ({butts:1}));
  if (g.files?.hopped) hot('hopBack','回到跳图前的进度',() => ({hopBack:1}));
  hot('night','天黑',() => D.night(s));
  hot('wave','尸潮',() => { D.night(s); return D.clock(s,'night',s.plan.tH); });
  hot('dawn','天亮',() => D.dawn(s));
  add('spawn','召唤',[types('n'),count(100,2000)],(k,n) => D.spawn(s,k,n),'召唤');
  add('elite','高级丧尸',[types('e',[['giant','巨尸']]),count(1,200)],(k,n) => D.spawn(s,k,n),'召唤');
  add('boss','Boss',[bosses],k => D.boss(s,k),'召唤');
  add('res','材料加减',[resource,delta(100)],(k,n) => D.adjust(s.res,k,n));
  choose('allRes','全部材料',[[100,'+100'],[1000,'+1000'],[100000,'+10万']],n => { for (const k in RES) D.adjust(s.res,k,n); });
  for (const v of speeds) hot('speed'+v,'×'+v,() => { g.dbg = 1; g.speed = v; },(g.speed || 1) === v);
  toggle('god','无敌'); toggle('mute1','守军停火'); toggle('mute0','塔顶停火'); toggle('frz','地面定身'); toggle('freeCd','技能无冷却');

  tab = '召唤';
  add('air','飞行和投掷',[types('a',[['throw','抛上墙头'],['drop','空投丧尸']]),count(1,40)],(k,n) => D.spawn(s,k,n),'召唤');
  add('pack','举盾小队',[count(3,20)],n => {
    D.night(s); D.check(s.n+n+2 <= s.cap,'战场已满'); s.packGo(n);
  },'召唤');
  add('captain','小头目',[bosses],k => D.mob(s,k,1),'召唤');
  choose('lesser','降级为高级丧尸',[0,2,3,4,5,6].map(k => [k,BOSS[k].name]),k => D.mob(s,k,2),'召唤');
  add('hp','Boss 血量',[num('百分比',50,1,100)],n => D.blood(s,n),'设为 %');
  hot('clear','清场',() => D.clear(s));
  hot('moon','血月',() => D.weather(s,'blood'),s.wxId === 'blood');

  tab = '天候';
  choose('season','季节',SEASON.map((q,i) => [i,q.n]).filter(([i]) => YR.includes(i)),i => {
    let n = s.night; while (seasonOf(n) !== i) n++;
    D.jump(s,n);
  },'跳转');
  add('weather','天气',[list('天气',WX)],k => D.weather(s,k));
  hot('snow','积雪',() => { s.wx.snow = s.wx.snow > .3 ? 0 : .8; s.trod.fill(0); s.trodV = 0; },s.wx.snow > .3);
  hot('bolt','落雷',() => { D.night(s); s.strike(); });
  hot('lamp','探照灯',() => { g.lamp = g.lamp === 'off' ? 'auto' : 'off'; },g.lamp !== 'off');

  tab = '城防';
  add('wall','城墙等级',[num('等级',s.wall,0,WALLMAX)],lv => D.wall(s,lv));
  add('damage','墙体破损',[num('破损百分比',100,0,100)],pct => D.damage(s,pct),'设为 %');
  hot('repair','修复城墙',() => D.damage(s,0));
  hot('lose','城墙失守',() => { D.night(s); s.lose(); });
  hot('bell','敲集结铃',() => D.muster(s,0));
  hot('militia','召来六名民兵',() => D.muster(s,6));
  hot('disband','民兵归队',() => s.musEnd());
  add('field','工事',[pick('位置',s.fslots.map(q=>'第 '+(q.i+1)+' 处')),choices('类型和等级',[...fields,['/0','拆掉']])],(i,v) => {
    const [k,lv] = v.split('/'); D.field(s,i,k,+lv);
  });
  add('device','城防器械',[list('器械',DEVICES,k=>DEVICES[k].name),delta(5)],(k,n) => {
    s.milestones.devices = 1; if (k === 'drum') D.research(s,'barrel');
    return D.adjust(s.deviceStock,k,n);
  });
  add('tower','塔顶武器',[choices('轻武器',keys(GUN).filter(twOk).map(k=>[k,nameOf(k)]))],k => {
    const it = s.itNew(k,2); s.equip(s.me,it.u);
  },'装备');
  hot('autoGun','塔顶自动开火',() => { s.myAuto = +!s.myAuto; },!!s.myAuto);

  tab = '营地';
  const built = keys(BLD).filter(k=>s.bLv(k) || s.upOf(k));
  const site = choices('建筑',keys(BLD).filter(k=>!BLD[k].of && !BLD[k].no || built.includes(k)).map(k=>[k,building(k)+'　'+s.bLv(k)+' 级']));
  add('build','建筑等级',[site,num('等级',1,1,5)],(k,n) => { D.check(n <= BLD[k].L.length,'最高 '+BLD[k].L.length+' 级'); D.build(s,k,n); });
  choose('more','再建一座',multi.map(k=>[k,BLD[k].n]),k => {
    const next = KIN[k].find(v=>!s.bLv(v) && !s.upOf(v));
    D.check(next,'已达上限'); D.build(s,next,1);
  },'建造');
  choose('raze','拆掉建筑',built.map(k=>[k,building(k)]),k => D.build(s,k,0),'拆掉');
  choose('land','开拓空地',CLEAR.map((q,i)=>[i+1,'开到第 '+(i+1)+' 段']),i => D.expand(s,i),'开拓');
  add('refit','改造和扩建',[choices('方案',mods),tier('第几座',6)],(m,i) => {
    const [base,id] = m.split('/'), k = KIN[base][i-1];
    D.check(k && (i === 1 || s.bLv(k)),'请先建造这一座'); D.refit(s,k,id);
  });
  hot('finish','完成当前建造',() => D.finish(s));
  hot('camp','各类建筑满级',() => D.completeCamp(s));
  add('crop','作物成熟',[list('作物',Object.fromEntries(Object.entries(CROP).filter(([,v]) => !v.buy))),pick('菜地',s.plots.map((p,i)=>'第 '+(i+1)+' 块'))],(c,i) => D.crop(s,i,c),'收获');
  add('hens','母鸡',[num('只数',2,0,12)],n => { if (!s.bLv('farm')) D.build(s,'farm',1); s.hens = n; });
  if (!BLD.saw.no) hot('truck','拆回卡车机枪',() => {
    if (s.truck) return '已拆回';
    if (!s.truckT) { if (!s.bLv('saw')) D.build(s,'saw',1); const why = s.truckWhy(); D.check(!why,why); s.truckGo(); }
    s.truckStep(s.truckT);
  });

  tab = '物资';
  add('ingredient','食材',[choices('原料',[...new Set([...keys(CROP),'meat','spice','egg'])].map(k=>[k,ingN(k)])),delta(20)],(k,n) => D.adjust(s.larder,k,n));
  add('dish','成菜',[list('菜名',CROP,dishName),delta(20)],(k,n) => D.adjust(s.dishes,k,n));
  add('food','干粮（口粮）',[delta(20)],n => D.adjust(s.res,'food',n));
  add('diet','分餐伙食',[choices('分组',[['wall','前线'],['camp','后勤']]),choices('档次',[[-1,'自动'],...GRADES.map((v,i)=>[i,v])])],(k,i) => { s.diet[k] = i; });
  hot('meal','立即分餐',() => { s.eat(); });
  add('reserve','干粮储备',[num('份数',20,0,100000)],n => { s.auto.dryReserve = Math.min(n,s.capR('food')); return '储备 '+s.auto.dryReserve+' 份'; });
  for (const k of ['ammo','shell']) add(k,RES[k],[delta(500)],n => D.adjust(s.res,k,n));

  tab = '鼠鼠';
  const home = s.rats.filter(r=>!r.out && !r.rt), member = who('鼠鼠',home), any = who('鼠鼠或指挥官',[...home,s.me]);
  add('join','鼠鼠入队',[choices('身份',[['','普通鼠鼠'],['医疗','医生'],['研究','科学家']]),count(1,50)],(job,n) => {
    for (let i = 0; i < n; i++) s.join(job ? s.arrival(job,{sci:+(job==='研究')}) : s.ratNew());
  });
  add('folk','逃难居民',[count(1,150)],n => { s.folk += n; s.emit('folk',{}); s.folkStep(0); });
  choose('guest','访客',[['路过','路过'],['获救','获救'],['幸存者','首领幸存者'],['医生','医生'],['科学家','科学家']],k => {
    if (!s.bLv('fire')) { D.build(s,'fire',1); if (k === '路过') return; }
    const special = k === '医生' || k === '科学家';
    const r = s.invite(k === '医生' ? {job:'医疗'} : k === '科学家' ? {sci:1} : {},special ? '获救' : k);
    D.check(r,'访客已满'); return r.n+' 来了';
  });
  add('level','指定等级',[any,num('等级',10,1,10)],(id,n) => D.grade(s,D.rat(s,id),n));
  hot('up','全员升一级',() => { for (const r of home) D.grade(s,r,Math.min(10,r.lv+1)); });
  add('job','专精',[member,choices('主职',[['','自动'],...career.map(k=>[k,k])])],(id,k) => { s.setSpecialty(D.rat(s,id),k); });
  add('points','可用技能点',[any,num('点数',1,0,4)],(id,n) => D.points(s,D.rat(s,id),n));
  add('skill','学会技能',[member,special],(id,k) => D.teach(s,D.rat(s,id),k),'学会');
  add('command','指挥官技能',[command],k => D.teach(s,s.me,k),'学会');
  add('wound','受伤和治疗',[member,choices('伤情',[[1,'轻伤'],[3,'重伤'],[0,'治好']])],(id,n) => D.wound(s,D.rat(s,id),n));
  hot('heal','全部恢复',() => { for (const r of home) D.wound(s,r,0); });
  add('energy','精力',[member,num('精力',100,0,100)],(id,n) => { D.rat(s,id).en = n; });
  add('morale','士气',[member,num('格数',12,0,MOR_CAP)],(id,n) => D.morale(s,D.rat(s,id),n));
  add('deed','铭牌经历',[any,choices('经历',[['last','独守城墙'],['hurt','重伤痊愈'],['boss','击毙首领'],['back','走散后归队']])],(id,k) => {
    s.engrave(D.rat(s,id),k,k === 'boss' ? {name:s.boss?.name || BOSS[0].name} : k === 'back' ? {place:PLACE[here('farm')].n} : {});
  });

  tab = '研发';
  const lab = keys(LAB).filter(k => !k.includes(':'));
  const ammo = keys(LAB).filter(k => k.includes(':'));
  choose('research','研究完成',lab.map(k=>[k,s.labName(k)]),k => D.research(s,k));
  hot('cur','完成当前项目',() => D.research(s,s.cur));
  hot('cur2','完成第二项目',() => D.research(s,s.cur2));
  add('blueprint','只给图纸',[guns],k => D.research(s,k));
  hot('allGuns','全部枪炮图纸',() => D.unlockAll(s,GUN));
  add('gun','制造入库',[guns,pick('品质',QN),count(1,50)],(k,q,n) => D.storeGun(s,k,n,q),'入库');
  choose('special','特殊弹药',ammo.map(k=>[k,s.labName(k)]),k => D.research(s,k),'解锁');
  choose('order','完成一件订单',s.jobs.map(j=>[j.id,building(s.siteOf(j))+'　'+(RES[j.g] || DEVICES[j.g]?.name || POSTS[j.g]?.name || nameOf(j.g))]),id => D.orderDone(s,s.jobs.find(j=>j.id===id)));

  tab = '支援';
  add('support','支援装备',[supports,choices('操作',[['give','获得并携带'],['break','损坏'],['fix','修好']])],(id,m) => D.support(s,id,m));
  add('supply','支援补给',[supports,delta(5)],(id,n) => D.adjust(s.loadFor(id),'stock',n));
  const near = Object.fromEntries(Object.entries(POSTS).filter(q => q[1].m === MAPID));        // 别的图的阵地不在这张图上
  if (keys(near).length) add('post','支援阵地',[list('阵地',near,k=>POSTS[k].name),pick('状态',['发现','修复'])],(k,n) => D.post(s,k,n));
  if (near.railgun) add('rail','列车炮调车',[pick('位置',POINTS)],i => {
    D.post(s,'railgun',true);
    if (i === 3) D.research(s,'siding');
    s.relays.point = i; s.relays.track = i || (s.plans.siding ? 3 : 1);
  });
  choose('carry','携带技能',keys(SKW).map(k=>[k,SKILLS[k].name]),k => {
    if (s.wall < SKW[k]) D.wall(s,SKW[k]);
    if (!s.deck.includes(k)) { if (s.deck.length >= SK_MAX) s.deck.pop(); s.deckIn(k); }
  },'携带');
  hot('cd','冷却清零',() => D.cooldown(s));

  tab = '探索';
  const team = pick('小队',['小队 1','小队 2']);
  add('send','派小队出发',[team,places],(i,k) => D.send(s,i,k));
  add('arrive','立即到达',[team],i => D.arrive(s,i));
  add('return','立即返回',[team],i => D.back(s,i));
  hot('allHome','全部返回',() => { for (const q of s.sqs) if (q.st === 'out') D.back(s,q.i); });
  add('report','战报',[team],i => {
    const q = s.sqs[i];
    D.check(q.res || q.G,'还没有战报'); return {report:i};
  },'查看');
  add('auto','自动探索',[team,pick('方式',['手动','自动'])],(i,v) => {
    const w = s.setAuto(i,v); D.check(!w,w);
  });
  add('know','探索度',[places,pick('探索度',KNOW)],(pl,i) => {
    D.discover(s,pl);
    if (i) s.kn[pl] = [0,1,4,6][i]; else delete s.kn[pl];
    if (i < 2) for (const q of s.sqs) if (q.pl === pl && q.auto) s.setAuto(q.i,false);
  });
  add('stock','剩余物资',[places,num('百分比',100,0,100)],(pl,n) => { D.discover(s,pl); s.stk[pl] = 1 - n / 100; },'设为 %');
  const clues = keys(models).filter(k=> (SUP[k] || heavy(k)) && k !== 'gustav' && !s.know(k));
  add('clue','线索',[places,choices('装备',clues.map(k=>[k,nameOf(k)]))],(pl,id) => {
    D.check(!s.know(id),'已拥有图纸'); D.discover(s,pl); s.clue = {pl,id,u:s.iuid};
  });
  hot('noClue','清除线索',() => { s.clue = null; });
  hot('market','贸易站补满货',() => { D.market(s); });
  hot('bulk','贸易站来一张大单',() => { D.market(s); s.mk.big = null; s.bigNew(); });
  add('bond','贸易站交情',[choices('据点',keys(WHO).map(k=>[k,WHO[k].n])),num('级',1,0,4)],(k,n) => { D.market(s); s.mk.rel[k] = D.bond(n); });
  add('core','钢芯弹',[num('几夜',9,0,99)],n => { s.core = n; });
  add('missing','鼠鼠失踪',[member,places,num('已失踪几夜',0,0,999)],(id,k,w) => D.missing(s,D.rat(s,id),k,w));
  hot('back','找回失踪鼠鼠',() => D.recover(s));
  hot('map','全图精通',() => { for (const pl in PLACE) { D.discover(s,pl); s.kn[pl] = Math.max(6,s.kn[pl] || 0); } });

  tab = '进度';
  add('jump','夜数',[num('第几夜',s.night,1,999)],n => D.jump(s,n),'跳转');
  choose('big','大阶段',SUB.filter(q=>q.j===0).map(q=>[q.n0,q.big]),n => D.jump(s,n),'跳转');
  add('sub','小阶段',[choices('阶段',SUB.map(q=>[q.n0,q.id+'　'+q.big+'　'+q.n]),s.sub.n0)],n => D.jump(s,n),'跳转');
  const goals = TUT.map((a,i)=>'引导 '+(i+1)+'　'+a[0].t).concat(FREE.map(q=>'自由目标　'+q.t));
  add('goals','目标单子',[pick('目标',goals)],n => D.goals(s,n),'跳转');
  hot('goal','勾完当前目标',() => { for (const q of s.goals) s.gdone[q.id] = 1; });
  if (MAPID === 'bay') hot('tutorial','新手引导从头来',() => D.restart(s));
  hot('intro','开局剧情重放',() => { D.check(title,'无法重放开局'); D.restart(s,title); });
  hot('adv','推进',() => { s.adv = +!s.adv; },!!s.adv);
  add('offline','离线结算',[num('分钟',60,2,480)],n => { s.offline(n*60); });
  hot('book','怪物图鉴全开',() => { for (const q of FOE) if (!s.foe[q.k]) s.foe[q.k] = [s.night,0]; s.foeNew = 0; });
  hot('unbook','怪物图鉴清空',() => { s.foe = {}; s.foeNew = 0; });
  hot('weapons','武器图鉴全开',() => D.unlockAll(s,models));
  hot('unweapons','清空武器击杀',() => { s.gunK = {}; });

  tab = '剧情';
  choose('chapter','引导剧情',chapters.map((n,i)=>[i+1,n]),k => lines(s,plotLines(s,k)),'播放');
  add('chat','鼠鼠对话',[member,pick('场景',['闲聊','两鼠对话','守墙喊话'])],(id,i) => {
    const r = D.rat(s,id), b = home.find(v=>v!==r && !v.hurt);
    return lines(s,i === 2 ? banter(s,{r,row:s.slotOf(r)?.row},b && {r:b}) : chatter({r,role:r.at},i === 1 && b ? {r:b} : null,[],s.cyc));
  },'播放');
  choose('bark','战斗喊话',keys(KIND).map(k=>[k,KIND[k].n]),k => {
    const L = s.slots.filter(q=>q.r && !q.r.hurt && !q.r.me && !q.du);
    D.check(L.length,'墙上没有鼠鼠');
    const g = L.find(q=>q.g && GUN[q.g]?.mag>1) || L[0], o = L.find(q=>q!==g);
    const b = bark(s,k,{i:['reload','jam','hot','steam','cool','dry','melee','toss'].includes(k) ? g.i : undefined,k:0,name:BOSS[0].name,n:g.r.n},{any:()=>g.r,near:()=>o?.r});
    return lines(s,[{id:b.r.id,text:b.t},...(b.u ? [{id:b.o.id,text:b.u}] : [])]);
  },'播放');
  add('railStory','机车剧情',[pick('剧情',rail)],i => ({text:relay(i)}),'播放');
  add('postStory','阵地见闻',[list('阵地',POSTS,k=>POSTS[k].name)],k => ({text:POSTS[k].story}),'播放');
  choose('findStory','途中见闻',keys(FINDS).filter(k=>FINDS[k][0]).map(k=>[k,nameOf(k)]),k => ({text:FINDS[k][0]}),'播放');
  return L;
}

export function execute(s,item,values) {
  const args = item.fields.map((p,i) => {
    const v = values[i];
    if (p.opts) {
      const opt = p.opts.find(o=>String(o[0])===String(v));
      D.check(opt,'请选择'+p.label);
      return opt[0];
    }
    const n = Number(v);
    D.check(v !== '' && Number.isFinite(n) && n >= p.min && n <= p.max && (p.step !== 1 || Number.isInteger(n)),
      p.label+'范围 '+p.min+'～'+p.max);
    return n;
  });
  D.check(!s.intro || ['intro','tutorial'].includes(item.id) || item.id.startsWith('speed'),'请等开局结束');
  if (item.tab === '剧情' || item.id.startsWith('speed') || item.id === 'report') return item.run(...args);
  s.reap();
  const result = item.run(...args);
  if (['spawn','elite','pack','captain','boss','lesser','clock','wave','intro'].includes(item.id)) D.recount(s);
  s.clueAt(); s.supSet(); s.sync(); s.mySync();
  return result;
}
