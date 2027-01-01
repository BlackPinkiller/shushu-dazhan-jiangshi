// 舰炮和深弹共用舰上设备的画笔坐标。炮塔从尾舱送弹，深弹由架旁装填。
import {reach} from '../realm.js';
import {clamp,rr,SHY} from '../base.js';
export default {};
export const shipMounts=reach('port')?{
  b57:   {p:[62,78],l:181,hatch:[-23,120],tail:[-78,53],limit:[-.51,1.28]},
  oto76: {p:[72,78],l:212,hatch:[-24,137],tail:[-88,57],limit:[-.5,1.22]},
  mk38:  {p:[84,84],l:216,hatch:[-34,146],tail:[-102,62],limit:[-.52,.9],twin:1},
  creus: {p:[80,80],l:236,hatch:[-28,140],tail:[-92,60],limit:[-.5,1.1]},
  mk45:  {p:[86,83],l:263,hatch:[-33,143],tail:[-100,64],limit:[-.53,.61]},
  ak130: {p:[83,84],l:250,hatch:[-38,153],tail:[-110,67],limit:[-.55,.66],twin:1}
}:{};
export const launchers=reach('port')?{
  hedge:{kind:'station',p:[10,65],l:84,o:0,tail:[-52,71],limit:[.48,1.32]},
  rbu:{kind:'station',p:[11,79],l:96,o:0,tail:[-49,55],limit:[.48,1.56]}
}:{};
export function navyLines(g,D,a,H,B){
  const gun=(id,n,cal,rate,rpm,crew,note,ammo,opts={})=>g(id,id,5,n,'',cal,rate,'扬弹口供弹，装填手 '+crew+' 名',
    note+'。舱内免疫酸液、鸟抓和爪击，爆炸与首领砸墙只受三成伤害。','tank',D(rpm,1,0,1,0,1,{k:1.9,rng:2900,...opts}),ammo);
  return [{id:'navy',name:'舰炮',row:'tank',w:5,x:-51,desc:'直射舰炮。装填手从尾舱向扬弹口供弹。',guns:[
    gun('b57','博福斯 57 毫米 Mk 3','57 毫米 L/70','约 200 发/分',200,1,'3P 可编程引信弹，支持近炸、定时、触发和穿甲',[
      a('3P 近炸弹','近炸引信，对空优先',H(.45,950,{fragPen:.75,dep:9500,air:2,up:5})),
      a('3P 穿甲弹','穿过前排目标，攻击后方重甲',B(65000,35,{air:1.4}))],{dual:true}),
    gun('oto76','奥托 76 毫米舰炮','76 毫米','120 发/分',120,1,'炮弹约 6.3 公斤，优先拦截空中目标',[
      a('76 毫米炮弹','兼顾防空和对地射击',H(1.18,2130,{fragPen:.65,dep:20000,air:2.5,up:9}))],{dual:true}),
    gun('mk38','Mk 38 双联 127 毫米舰炮','双联 127 毫米 38 倍径','每管 15～22 发/分',34,2,'1940 年起装在驱逐舰上，对空、对地都能用',[
      a('Mk 49 高爆弹','弹重约 25 公斤，装药 3.3 公斤',H(3.3,5200,{dep:90000,fragPen:.5})),
      a('近炸引信弹','空中起爆，对空优先',H(3.2,4700,{up:30,air:2.2,dep:60000,fragPen:.5}))],{dual:true}),
    gun('creus','Mle 68 式 100 毫米舰炮','100 毫米 55 倍径','60～78 发/分',70,1,'法国的自动舰炮，炮弹约 13.5 公斤',[
      a('100 毫米高爆弹','兼顾防空和对地射击',H(1.2,3300,{fragPen:.6,dep:42000,air:1.8,up:9}))],{dual:true}),
    gun('mk45','Mk 45 127 毫米舰炮','127 毫米','16～20 发/分',20,2,'炮弹约 31 公斤，优先攻击首领、重甲与巨尸',[
      a('127 毫米炮弹','重创装甲目标',H(5.5,23100,{dep:200000,fragPen:.062,up:29}))]),
    gun('ak130','AK-130 双联 130 毫米舰炮','双联 130 毫米','每管约 20～35 发/分',65,2,'炮弹约 33 公斤，两根炮管交替射击',[
      a('130 毫米炮弹','双管交替覆盖密集目标',H(5.2,8100,{dep:163000,fragPen:.58}))])
  ]},{id:'depth',name:'深弹',row:'back',w:3.5,x:-231,desc:'优先攻击水下尸群，退潮时曲射地面。',guns:[
    g('hedge','hedge',3,'Mk 10“刺猬弹”','','178 毫米','24 发齐射','24 根发射杆，逐排装填','每发约 29.5 公斤，装药约 14～16 公斤。椭圆形落弹，触发引信，命中才炸。','clip',
      D(90,24,12,1,0,1,{k:1.1,rng:2800}),[a('刺猬弹','优先攻击水下尸群，对地杀伤较低',H(1.14,1310,{fragPen:.6,contact:true,depth:1}))]),
    g('rbu','rbu',4,'RBU-6000 火箭深弹','','213 毫米','逐发连射','12 管，竖起装填','火箭约 110 公斤，装药约 25 公斤。优先攻击水下尸群。','clip',
      D(140,12,10,1,0,1,{k:1.45,rocket:1,rng:3000}),[a('火箭深弹','连续发射，对地杀伤较低',H(.48,530,{depth:1}))])
  ]}];
}

// 收拢在抛物线的顶端，散布从落点反求。水下只取成群目标，不遍历水里的每一只。
export const DepthFire={
  depthStep(s,G,A,dt){
    const rack=G.id==='hedge';
    if(s.rl>0){
      s.rl=Math.max(0,s.rl-dt*this.rlK(s)*(s.lds[0]?1/s.K.ldk:1)); s.cyc=1-s.rl/G.rl;
      if(!rack)s.aimT=1.52;
      s.on=0;if(s.rl>0)return;
      s.mag=G.mag;
    }
    s.cd-=dt*this.rofK(s);if(s.cd>0)return;
    const far=Math.max(this.spawnX,this.viewR)+120;
    const group=this.deepAim(55,far);
    const target=group||this.cluster(40,this.viewR,2450,110);
    if(!target){s.cd=.13;s.on=0;return;}
    const x=group?group.x:this.x[target.i],z=group?group.z:this.z[target.i];
    const T=(rack?1.05:.58)+x/1800,lead=group?Math.max(group.at,x-(group.st>0?0:group.v)*T*(this.plans.buoy?.75:1)):x+clamp(this.vx[target.i],-55,0)*T;
    const X=clamp(lead,58,far),a=clamp(1.25-X/3400,.61,1.22);
    s.aimT=a;s.on=1;
    if(Math.abs(s.aim-a)>.075)return;
    if(!this.feed(s))return;
    const count=rack?24:1;
    if(this.amN(s.g)+1e-8<this.roundCost(s)*count){s.cd=.25;s.on=0;return;}
    const p=this.muzzle(s);
    for(let j=0;j<count;j++){
      if(!this.expend(s))break;
      const theta=j*Math.PI/12, x1=Math.max(36,X+(rack?82*Math.cos(theta):rr(-36,36)));
      const z1=clamp(z+(rack?.22*Math.sin(theta):rr(-.11,.11)),.03,.97);
      const arc=((x1-p.x)*Math.tan(a)+p.y)/4;
      this.shells.push({x0:p.x,y0:p.y,z0:p.z,x1,z1,t:0,T:T+(rack?j*.004:0),arc,fx:A,
        who:s.r,s:s.i,g:s.g,c:'depth',wet:!!group,k:G.k,rocket:G.rocket||0});
      s.mag--;s.bn++;
    }
    s.cd=60/G.rpm;s.rec=1;s.cyc=0;
    this.emit('launch',{i:s.i,g:G.id,x:p.x,y:p.y,z:p.z,a:s.aim});
    if(!s.mag){s.rl=G.rl;this.emit('reload',{i:s.i});}
  },
  depthImpact(q){
    const {x1:x,z1:z,fx:A}=q;
    if(q.wet){
      const n=this.deepBang(x,z,A.contact?103:145,A.contact?330:1300,q.s+1);
      const slot=this.slots[q.s];if(slot&&slot.r===q.who&&slot.g===q.g)slot.kills+=n;
      if(n||!A.contact)this.emit('depth',{x,z,n,g:q.g});
      return;
    }
    if(A.contact){
      let hit=false;
      for(let l=Math.max(0,(z*10|0)-1);l<=Math.min(9,(z*10|0)+1);l++){
        const i=this.upAt(l,x);
        if(i>=0&&!this.st[i]&&Math.abs(this.x[i]-x)<22&&Math.abs(this.z[i]-z)*SHY<24){hit=true;break;}
      }
      if(!hit)return;
    }
    this.land(A,x,Math.max(5,this.topAt(clamp(z*10|0,0,9),x)-6),z,'depth',this.slots[q.s]);
  }
};
