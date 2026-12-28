// 远征只在带回线索时推进。整修占用工坊队列，工料、离线进度和撤单均由同一个订单结算。
const search = (pl, title, log) => ({pl,title,log});
const work = (title, lv, part, build, seconds, log, extra={}) =>
  ({title,lv,cost:{part,...(build?{build}:{}),...extra},work:seconds,log});
const site = (name, id, steps) => ({name,id,steps});
export const POSTS = {
  field:site('哨站炮垒','gun75',[
    search('post','山坡上的电话','摇了半天，总算接通。山下加油站那头，听筒里只有风声。'),
    search('gas','找回瞄准镜','柜台下的镜盒裹着油布，镜盖上刻着哨站的编号。'),
    work('接通炮垒',2,130,0,420,'电话里传来了第一声报数。',{wood:55})]),
  heavy:site('采石场炮台','s1917',[
    search('quarry','山腹里的炮声','采石场的回音来自一座空炮台，吊车只剩下铁钩。'),
    search('rail','拆运卷扬机','在货场找到了同型的卷扬机，终于能把炮身吊起来了。'),
    work('吊装重炮',2,220,8,800,'炮口越过山脊，正对着城外的山谷。')]),
  hmort:site('靶场深坑','m240fr',[
    search('range','陷落的阵地','坑底还埋着一门重迫击炮，半截炮管灌满了水。'),
    search('post','取回靶场坐标','哨站旧地图的背面，标着城墙脚下每一段的距离。'),
    work('排水固基',2,270,12,960,'坑底干了。以后贴墙那一片，交给我们。')]),
  rocket:site('机动发射场','nbw41',[
    search('depot','六根铁管','库房后藏着一排发射架，轮子陷在泥里，车却不见了。'),
    search('gas','拖回牵引车','换上最后一条皮带，柴油机终于响了。'),
    work('架设发射轨',2,360,14,1200,'第一辆车开上山脊，一整排发射管朝向谷底。',{fuel:6})]),
  air:site('山谷机场','il2',[
    search('field','跑道尽头','机库门上写着“还能飞”。可翻遍整个机库，也没找到发动机。'),
    search('dock','搁浅的货船','掀开防水布，木箱上的收货人正是机场。'),
    search('field','点亮跑道','最后一盏航灯亮了。试车时，螺旋桨吹走了半个机库的灰。'),
    work('整备机库',3,480,22,1800,'塔台收到试飞回报，机群随时可以出动。',{fuel:12})]),
  siege:site('海岸炮堡','bertha',[
    search('dock','封死的炮门','船坞后面还有一层，旧炮堡里的升降机卡在了半空。'),
    search('range','寻回炮闩','靶场的陈列柜里放着失踪的炮闩，牌子上写着“大贝尔莎”。'),
    work('重启升降机',4,1000,52,3400,'钢索绷紧，第一枚巨弹缓缓升上炮位。')]),
  railgun:site('失踪的专列','gustav',[
    search('rail','没有终点的货单','最后一张货单写着“八十厘米”。站长用红笔圈了两遍，目的地却被撕掉了。'),
    search('school','旧线时刻表','夹在地图册里的班次只在夜里发车。两条铁轨并排，穿过采石场。'),
    search('quarry','隧道里的巨人','手电照不到车尾。奶白色的字还在，“古斯塔夫”。桥那头只剩两根桥墩。'),
    work('抢通双线桥',4,820,64,2400,'轨道车终于过了桥。可炮车上的弹架空空如也。',{wood:450}),
    search('depot','空弹架的编号','库管的交接簿记着一批没有出库的巨弹，临时寄存在船坞。'),
    search('dock','最后一台吊机','潮水退去，吊钩从船舱里提起一枚几乎和车厢一样长的炮弹。'),
    work('恢复装填车',4,1100,48,3600,'装填车咬住了齿轨。站台亮起一盏绿灯，等着最后一次调车。',{fuel:16}),
    search('rail','把信号灯交给站长','两台机车把巨炮推上弯轨。耳机里传来一句很轻的问话，“家在什么方向？”'),
    work('接通列车电台',4,480,18,1500,'“坐标收到。你们先捂好耳朵。” 列车上还留着一发炮弹。')])
};
// 每门炮或每架飞机出动一次的整包用量。炮弹和子弹从现货装箱。
export const LOADS = {
  gun75:[5,10], m101:[12,16], d30:[20,24], m777:[32,30],
  s1917:[15,20], gun203:[28,26], gun152:[32,32], s7:[54,42], pzh:[78,50],
  m240fr:[20,15], mort240:[36,24], s4:[80,40],
  nbw41:[24,18,2], katyusha:[35,30,4], m270:[95,54,7], bm21:[120,60,8], tos1:[155,80,10],
  il2:[36,8,6,180], ju87:[54,28,7], ac47:[70,0,10,800], a10:[90,0,12,400],
  bertha:[190,48,0,0,4], karl:[290,64,0,0,7], gustav:[450,80,0,0,10]
};
// 搜到线索后主动提前返营也能带回线索。遭击溃、走散和召回不推进。
export const postSuccess = g => g.spots>0 && (g.end==='ok' || g.end==='early');
export const MODES = ['手动','首领战','紧急防守'];
export const siteKey = q => q.id==='gustav' ? 'railgun' : q.line;
export const Outposts = {
  initOutposts(old) {
    this.posts = {...old?.posts};
    this.loads = {...old?.loads};
    this.linkUntil=0;
    this.called={};
    if (old && !old.posts) for (const it of this.inv) {
      const q=this.supportModel(it.g);
      if (!q) continue;
      const k=siteKey(q);
      this.posts[k]=POSTS[k].steps.length;
      if (!this.bLv('radio')) this.oldMap=true;
      this.loadFor(it.g).stock++;
      this.loadFor(it.g).mode=old.skA?.[q.line]?2:0;
    }
  },
  postStep(k) { return POSTS[k].steps[this.posts[k]||0]; },
  linked(id) { return !this.postStep(siteKey(this.supportModel(id))); },
  loadFor(id) { return this.loads[id] ||= {stock:0,target:0,keep:0,qty:1,mode:1}; },
  postVisit(pl,full=true) {
    const notes=[];
    for (const [k,p] of Object.entries(POSTS)) {
      const step=this.postStep(k);
      if (step?.pl===pl) {
        this.posts[k]=(this.posts[k]||0)+1;
        notes.push(step.log);
      } else if (full && !step && p.steps[0].pl===pl) {
        // 据点复访提供确定性的后续图纸来源。列车炮只从独立事件链获得。
        const q=this.supportModel(p.id).L.items.find(a=>a.id!=='gustav' && siteKey(a)===k && !this.know(a.id));
        if (q) {
          this.fragAdd(q.id,.35);
          notes.push(q.name+(this.know(q.id)?'图纸已集齐':'图纸残页'));
        } else if (k!=='railgun') {
          this.loadFor(p.id).stock++;
          notes.push(p.name+'补给 1 份');
        }
      }
    }
    return notes;
  },
  postWhy(k) {
    const step=this.postStep(k);
    if (!step?.work) return '尚未勘察';
    if (!this.bLv('radio') && !this.oldMap) return '需要电台';
    if (this.jobs.some(j=>j.k==='restore' && j.g===k)) return '整修中';
    if (this.bLv(this.workshop)<step.lv) return '需要工坊 '+step.lv+' 级';
    if (!this.seated('工坊').length) return '工坊缺人';
    return '';
  },
  restoreDone(k) {
    const p=POSTS[k];
    if (!this.postStep(k)?.work) return;
    this.posts[k]++;
    if (this.postStep(k)) return;
    this.unlock(p.id);
    this.itNew(p.id,1);
    this.loadFor(p.id).stock++;
    this.supGet(p.id);
  },
  kitRecipe(id) {
    const [part,shell,fuel,ammo,build]=LOADS[id],cost={part:Math.ceil(part*(this.modOn('supplyNet')?.8:1))};
    if (shell) cost.shell=shell;
    if (fuel) cost.fuel=fuel;
    if (ammo) cost.ammo=ammo;
    if (build) cost.build=build;
    return {cost,work:Math.round((24+part*1.6)*this.workFactor('ammo'))};
  },
  restockSupport() {
    for (const id of Object.keys(this.loads)) {
      const a=this.loads[id];
      if (a.stock>=a.target || !this.inv.some(it=>it.g===id) || this.jobs.some(j=>j.g===id && j.k==='kit')) continue;
      const {cost}=this.kitRecipe(id);
      // 不动守军的下一夜用量。允许自动补足装箱所需的基础弹药。
      const need=this.needAmmo();
      if (!this.can({part:cost.part,fuel:cost.fuel||0,build:cost.build||0})) continue;
      const missing=['ammo','shell'].find(g=>cost[g] && this.res[g]<cost[g]+Math.min(need[g]||0,this.capR(g)*.3));
      if (missing) {
        if (this.auto.ammo && !this.jobs.some(j=>j.k==='ammo' && j.g===missing) && !this.order('ammo',{g:missing})) return;
      } else if (!this.order('kit',{g:id,restock:1})) return;
    }
  }
};
