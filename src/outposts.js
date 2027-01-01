import { SHX,SHY,clamp } from './base.js';
import { FREIGHT } from './industry.js';
import { MAPID, reach } from './realm.js';
// 首次在当地发现的实物。后续型号走研究和缴获，不需要刷发现次数。
// m 是哪张图上的
const site=(pl,name,story,offset,id,title,lv,cost,work,m='bay')=>({m,pl,name,story,offset,id,title,lv,cost,work});
export const POSTS={
  field:site('post','哨站炮位','顺着电话线摸到哨站后山。草里有门小炮，旁边还剩一箱炮弹。',[-92,-43],'gun75','修复野战炮',2,{wood:55,part:130},420),
  heavy:site('quarry','采石场炮位','吊车钩子底下露着一截炮管。把泥清掉，轮子还在。',[-105,-10],'s1917','吊起重炮',2,{part:220,build:8},800),
  hmort:site('range','靶场炮坑','坑底有门大炮，炮口直冲天上。测绘图还压在桌板底下。',[104,14],'m240fr','排干炮坑',2,{part:270,build:12},960),
  rocket:site('depot','军械库车棚','几辆车锈得只剩架子。能拆出六根发射管，最里面那辆卡车倒还完整。',[98,-43],'nbw41','拆装六管炮',2,{part:360,build:14,fuel:6},1200),
  air:site('field','机场机库','机库顶塌了一半。一架伊尔2躲在角落里，连螺旋桨都没碰坏。',[116,-42],'il2','修复伊尔2',3,{part:480,build:22,fuel:12},1800),
  dock:site('dock','船坞炮位','吊车底下压着两门榴弹炮，炮口都朝着海。轮子陷在泥里，炮闩擦一擦还能开。',[110,-38],'qf45','吊出榴弹炮',2,{wood:70,part:190},620),
  night:site('rail','货运站草坪','站台后头那块草坪推平过。棚子里有架双翼机，蒙布补了又补，座舱里还垫着条毛毯。',[111,-32],'po2','修补波-2',2,{wood:90,part:280,build:10,fuel:4},1050)
};
if(reach('mill')){
  POSTS.siege=site('power','热电厂吊机','煤场里堆着几个大铁筒，箱子上的编号还看得清。',[104,-38],'bertha','组装大贝尔莎',4,{part:1000,build:52},3400,'mill');
  POSTS.railgun=site('tunnel','古斯塔夫','「隧道里这堵铁墙怎么还没到头？」\n「等会儿，底下有轮子。」',[101,-30],'gustav','牵引列车炮',4,{},9800,'mill');
}
export const ONLINE=2;        // 铁路、舰队、制导火箭那几处写在 support.js
// 刚发现的时候还认不出是什么的，先照看见的叫
export const foundName = k => ({railgun:'隧道里的旧货车',siege:'煤场里的铁筒'})[k] || POSTS[k].name;
// 每门炮或每架飞机出动一次的整包用量。炮弹和子弹从现货装箱。
export const LOADS = {
  gun75:[5,10], qf45:[8,13], m101:[12,16], d30:[20,24], m777:[32,30],
  s1917:[15,20], gun203:[28,26], gun152:[32,32], s7:[54,42], pzh:[78,50],
  m240fr:[20,15], mort240:[36,24], s4:[80,40],
  nbw41:[24,18,2], katyusha:[55,30,4], m270:[144,54,7], bm21:[150,52,8], bm30:[260,70,9], tos1:[355,80,10],
  po2:[22,12,4], il2:[36,8,6,180], p47:[48,20,7,260], ju87:[54,28,7], ac47:[70,0,10,1200], f4:[74,8,16], ah1:[80,18,10,700], ah64:[104,32,11,220], ac130:[122,40,14,600], a10:[130,26,12,400],
  bertha:[525,48,0,0,4], karl:[825,64,0,0,7], gustav:[1020,80,0,0,10]
};
// 到家时补认（改版前就在外头的队伍）：搜成了、自己动身往回走的都算，返程才被打散的也算。在当地被打散、召回的不算
const wentBack = L => { const i=L.findIndex(e=>e.k==='leave' && e.why!=='rout'); return i>=0 && i<L.findIndex(e=>e.k==='rout'); };
export const postSuccess = g => g.spots>0 && (g.end==='ok' || g.end==='early' || (g.end==='break' || g.end==='lost') && wentBack(g.log||[]));
export const MODES = ['手动','首领战','紧急防守','常规支援'];
export const siteKey = q => ({gustav:'railgun',qf45:'dock',po2:'night'})[q.id] || q.line;
export const Outposts = {
  // v25 以前的装备和在制工程保留。已探索地点补记一次发现，绝不重发装备。
  initOutposts(old) {
    this.posts={...old?.posts}; this.loads=Object.fromEntries(Object.entries(old?.loads||{}).map(([id,a])=>[id,{stock:0,target:0,keep:0,qty:1,mode:1,...a}])); this.relays={...old?.relays};
    this.linkUntil=0; this.called={};
    if(!old || old.v>=26)return;
    for(const [k,p] of Object.entries(POSTS)){
      const n=this.posts[k]||0, last=old.v===25?2:k==='railgun'?9:k==='air'?4:3;
      if(n||this.kn[p.pl])this.posts[k]=n>=last?ONLINE:1;
    }
    if(old.v===23 && old.posts?.railgun>=3){
      this.relays.rail=this.relays.quarry=this.relays.identified=1;
      this.plans.haul=1;
    }
    for(const pl in this.kn)if(this.kn[pl]>0)this.relays[pl]=true;
    for(const it of this.inv){
      const q=this.supportModel(it.g);
      if (!q)continue;
      const key=siteKey(q);
      if(!old.posts || key==='railgun')this.posts[key]=ONLINE;
      if(!old.posts){
        if(!this.bLv('radio'))this.oldMap=true;
        this.loadFor(it.g).stock++;
        this.loadFor(it.g).mode=old.skA?.[q.line]?2:0;
      }
    }
    for(const j of this.jobs)if(j.k==='restore')this.posts[j.g]=1;
    if(this.posts.railgun===ONLINE || this.postOrder('railgun')){
      this.plans.haul=this.plans.foundry=1;
      this.relays.identified=true;
    }
  },
  linked(id) {
    const q=this.supportModel(id);
    if(!q)return false;
    if(this.posts[siteKey(q)]===ONLINE||this.posts[q.line]===ONLINE)return true;
    return id!=='gustav' && (this.know(id)||this.inv.some(it=>it.g===id));
  },
  loadFor(id) { return this.loads[id] ||= {stock:0,target:0,keep:0,qty:1,mode:1}; },
  postVisit(pl) {
    if(this.relays[pl])return [];
    this.relays[pl]=true;
    const notes=[];
    for(const [k,p] of Object.entries(POSTS))if(p.m===MAPID && pl===p.pl && !this.posts[k]){
      this.posts[k]=1;
      notes.push(...p.story.split('\n'));
    }
    if(MAPID==='bay' && pl==='range' && !this.know('m240fr'))this.relays.survey=true;
    this.checkRail();
    return notes;
  },
  // 旧勘察仍算数。研究、机车试运转和科学家入驻可以按不同次序发生。
  checkRail(){
    const r=this.relays;
    if(this.posts.siege && this.plans.hoist && !r.dockFound){
      r.dockFound=1;this.emit('railStory',{text:'箱子上的编号对上了。那几个铁筒能拼成一门大贝尔莎。'});
    }
    if(!this.posts.railgun||r.identified)return;
    if(!r.tug){
      r.tug=1;this.emit('railStory',{text:'两辆机车一起拉，车轮直打滑，隧道里那列车纹丝不动。'});
      return;
    }
    if(this.plans.hoist||this.know('bertha')||this.know('karl')||this.seated('研究所').some(m=>m.sci)){
      r.identified=1;this.emit('railStory',{text:'找到驾驶室了？\n没有。找到炮闩了。'});
    }
  },
  railPosition(){
    const r=this.relays;
    return this.posts.railgun!==ONLINE?0:(this.phase==='night' && r.track || r.point || (this.plans.siding?3:1));
  },
  railCanHit(x,y){
    const d=x-clamp(y/SHY,.08,.92)*SHX, at=this.railPosition();
    return at===3 || at===1 && d<=1200 || at===2 && d>=600;
  },
  dispatchRail(){
    const r=this.relays;
    r.track=r.point || (this.plans.siding?3:this.bossQ?.length||this.loads.gustav?.mode===1?1:2);
    r.airborne=false;
    if(r.patrol && this.plans.aviation && this.sup.air && this.loadFor(this.sup.air).stock>=this.sortie(this.sup.air) &&
        !this.wk.nofly && this.res.fuel>=2 && this.bLv('radio')){
      this.pay({fuel:2});r.airborne=this.sup.air;r.patrolNight=this.cyc;
    }
  },
  freightKg(pl) {
    if(MAPID!=='bay' || !this.plans.haul || !FREIGHT.includes(pl))return 0;
    return this.plans.fleet?110:60;
  },
  expeditionSkills(ids,pl){
    const sk=this.sqSk(ids),kg=this.freightKg(pl);
    if(kg){sk.rail=kg; sk.cut=(sk.cut||0)+1}
    return sk;
  },
  postOrder(k) { return this.jobs.find(j=>j.k==='restore' && j.g===k); },
  postWhy(k) {
    const p=POSTS[k];
    if(!p || !this.posts[k])return '尚未发现';
    if(this.posts[k]===ONLINE)return '已修复';
    if(this.postOrder(k))return '施工中';
    if(k==='siege'&&!this.plans.hoist)return '需要重型起吊';
    if(k==='railgun'&&!this.relays.identified)return '尚未辨认';
    if(!this.bLv('radio')&&!this.oldMap)return '需要电台';
    if(this.bMax('shop')<p.lv)return '需要工坊 '+p.lv+' 级';
    if(!this.seated('工坊').length)return '工坊缺人';
    return '';
  },
  restoreDone(k) {
    if(this.posts[k]!==1)return;
    const q=POSTS[k];
    this.posts[k]=ONLINE;
    this.unlock(q.id);
    this.itNew(q.id,1);
    this.loadFor(q.id).stock++;
    this.supGet(q.id);
    this.useSup(q.id);
    const crew=this.relays.finds?.ac47;
    if(k==='air' && crew?.waiting){
      delete crew.waiting;
      crew.kind='unit';
      this.itNew('ac47',1,{hp:0});
      this.salvageSupport('ac47');
      this.emit('railStory',{text:'那架掩护小队的 AC-47 降落了。发动机得大修。'});
    }
  },
  // 战利品是独立实物。第一次缴获可用它自带的一份补给，图纸只交给研究和工坊。
  salvageSupport(id){
    if(!this.supportModel(id)||id==='gustav')return;
    if(!this.relays['case_'+id]){
      this.relays['case_'+id]=1;
      this.loadFor(id).stock++;
    }
    this.supGet(id);
  },
  // 超前取决于营地掌握的工艺，不读取挂了多少小时。
  serviceFactor(id){
    const q=this.supportModel(id), p=this.plans;
    if(!q)return 1;
    return (this.know(id)?1:1.45)*(p.hoist?.68:1)*(q.fly && p.aviation?.5:1);
  },
  kitWhy(id){return id==='gustav'&&!this.plans.foundry?'需要巨炮铸造':''},
  kitRecipe(id, at) {
    const [part,shell,fuel,ammo,build]=LOADS[id], p=this.plans, q=this.supportModel(id);
    const advanced=q.rank>=5, early=!this.know(id);
    const specialized=q.rocket?p.propellant:q.fly?p.aviation:q.line==='siege'?p.foundry:p.hoist;
    const mature=advanced && (q.rocket||q.fly);
    const siege=q.line==='siege';
    const scale=(early?1.65:1)*(p.standard||advanced?1:1.6)*(p.series||advanced?1:1.65)
      *(specialized?1:siege?1.8:q.rank===1?1.4:2.35)*(p.automated?1:advanced?1.65:1.2)
      *(mature&&!p.pods?3:1)*(siege?(p.presses?.82:id==='bertha'?1:id==='karl'?2:3):1);
    const cost={part:Math.ceil(part*scale*(this.modOn('supplyNet')?.8:1))};
    if(shell)cost.shell=Math.ceil(shell*Math.sqrt(scale));
    if(fuel)cost.fuel=Math.ceil(fuel*Math.sqrt(scale));
    if(ammo)cost.ammo=Math.ceil(ammo*Math.sqrt(scale));
    if(build)cost.build=build;
    const work=Math.round((24+part*1.6)*scale*this.workFactor('ammo', at || this.shopFor('ammo')));
    return {cost,work};
  },
  restockSupport() {
    for (const id of Object.keys(this.loads)) {
      const a=this.loads[id];
      if (this.kitWhy(id) || a.stock>=a.target || !this.inv.some(it=>it.g===id) || this.jobs.some(j=>j.g===id && j.k==='kit')) continue;
      const {cost}=this.kitRecipe(id);
      // 不动守军的下一夜用量。允许自动补足装箱所需的基础弹药。
      const need=this.supplyNeed();
      if (!this.can({part:cost.part,fuel:cost.fuel||0,build:cost.build||0})) continue;
      const missing=['ammo','shell'].find(g=>cost[g] && this.res[g]<cost[g]+Math.min(need[g]||0,this.capR(g)*.3));
      if (missing) {
        if (this.auto.ammo && !this.jobs.some(j=>j.k==='ammo' && j.g===missing) && !this.order('ammo',{g:missing})) return;
      } else if (!this.order('kit',{g:id,restock:1})) return;
    }
  }
};
