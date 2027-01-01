// 光学头和导轨的枢轴与出射点。光束连续跟踪，电磁炮先储能再放电。
import {reach} from '../realm.js';
import {clamp,SHY} from '../base.js';
export default {};
export const railMount=reach('dam')?{
  blitz:{p:[66,78],l:250,hatch:[-34,124],tail:[-92,50],limit:[-.52,.5]},
  gmr10:{p:[69,80],l:286,hatch:[-35,128],tail:[-96,51],limit:[-.52,.5]},
  rgun:{p:[71,82],l:323,hatch:[-36,130],tail:[-99,52],limit:[-.52,.5]}
}:{};
export const optics=reach('dam')?{
  laws:{kind:'station',p:[25,99],l:70,o:0,limit:[-.58,1.49]},
  silent:{kind:'station',p:[24,96],l:62,o:0,limit:[-.58,1.49]},
  dragon:{kind:'station',p:[25,104],l:80,o:0,limit:[-.6,1.49]},
  helios:{kind:'station',p:[25,106],l:84,o:0,limit:[-.6,1.49]},
  beam:{kind:'station',p:[24,111],l:94,o:0,limit:[-.63,1.49]}
}:{};
export function electricLines(g,D,a,B){
  const optical=(id,n,year,power,note,flux)=>g(id,id,5,n,year,power,'持续照射','电力供能，不消耗弹药',
    note+'。优先对空，雨、雪、雾会削弱光束。','aa1',D(60,1,0,1,0,1,{pw:'laser',flux,rng:3100}),
    [a('激光','持续加热目标，烧穿冰壳',B(0,0))]);
  // mj 炮口动能几兆焦，thru 一发最多穿几只
  const rail=(id,n,year,mj,note,rpm,thru)=>g(id,id,5,n,year,mj+' 兆焦','约 '+Math.round(60/rpm)+' 秒一发','电力充能，装填手 1 名',
    note+'。供电越少，充能越慢。舱内免疫酸液、鸟抓、爪击，爆炸和砸墙只受三成伤害。','tank',
    D(rpm,1,0,1,0,1,{pw:'gun',rng:3200,k:1.4+mj/32,mj,thru}),[a('动能弹','沿弹道贯穿目标，重创首领',B(mj*1e6,thru))]);
  return [{id:'laser',name:'激光炮',row:'mid',w:5.4,x:-134,desc:'消耗电力，雨雪与雾会削弱光束。',guns:[
    optical('laws','LaWS 激光炮',2014,'30 千瓦','2014 年装在庞塞号上',36200),
    optical('silent','“沉默猎手”激光炮',2016,'30 千瓦','能在 1 公里外烧穿 5 毫米钢板',44500),
    optical('dragon','“龙火”激光炮',2024,'50 千瓦','2024 年试射，一次照射只花十英镑的电',60500),
    optical('helios','HELIOS 激光炮',2022,'60 千瓦','2022 年装上驱逐舰，还能兼当强光干扰',76000),
    optical('beam','“铁束”激光炮',2025,'100 千瓦','2025 年底交付。加热和转移目标更快',107500)
  ]},{id:'coil',name:'电磁炮',row:'tank',w:6.2,x:-51,desc:'电力不足时充能变慢。',guns:[
    rail('blitz','“闪击者”电磁炮',2010,3,'弹丸约 1.5 公斤，充能快，穿得没有大的深',13,26),
    rail('gmr10','通用原子 10 兆焦电磁炮',2018,10,'多任务中程型，弹丸速度约六倍音速',11.5,70),
    rail('rgun','美国海军 32 兆焦电磁炮样炮','',32,'弹丸速度约六七倍音速，贯穿整条弹道',10,1e9)
  ]}];
}
export const laserWeather=s=>({rain:.72,bolt:.63,storm:.43,snow:.69,fog:.52}[s.wxId]||1)*(s.fogT>0?.59:1);
// 用编号认准同一目标。尸群压紧数组时，不能把积热转给下一只。
export const PowerFire={
  laserStep(s,G,dt){
    const k=this.pwK('laser');
    s.on=0;s.ray=null;s.rec=0;
    if(!k){s.focus=null;return;}
    let power=dt*k*G.flux*laserWeather(this), mark, ray;
    const hi=clamp((G.flux-36200)/71300);        // 功率越大，转得越快、烧得越透：30 千瓦是 0，100 千瓦是 1
    const before=this.kills, air=this.birdAA(s,2700);
    if(air){
      mark=air;ray={x:air.x,y:air.y,z:air.z,air:1};
      this.birdHurt(air,power*2.8*(1+s.K.air),'laser');
    }else{
      let t=s.focus;
      for(let n=0;power>.01&&n<18+6*hi;n++){
        let i=t?.i;
        if(i==null||i>=this.n||this.id[i]!==t.id||this.st[i]||!this.groundOK(s,i)){
          // 每次只从一小批里找离上次光斑最近的下一只。
          i=-1;let best=Infinity;
          const n0=this.n,start=(s.scan||0)%Math.max(1,n0),m=Math.min(n0,Math.round(36+10*hi));
          for(let j=0;j<m;j++){
            const l=(start+j)%n0;
            if(this.st[l]||this.x[l]>this.viewR||!this.groundOK(s,l)||!this.sees(l,2550))continue;
            const d=t?Math.abs(this.x[l]-t.x)+190*Math.abs(this.z[l]-t.z):this.x[l];
            if(d<best){i=l;best=d;}
          }
          s.scan=start+m;if(i<0)break;
          t={i,id:this.id[i],age:0,x:this.x[i],z:this.z[i]};
        }
        const y=this.aimY(s,i)??this.mid(i), energy=Math.min(power,Math.max(1,this.hp[i]));
        t.x=this.x[i];t.z=this.z[i];t.age+=energy/G.flux;
        ray={x:t.x,y,z:t.z};mark=t;
        if(t.age>.07||this.kd[i]===20)this.ignite(i,58+52*hi,0,s.i+1);
        this.ap=1;this.hurt(i,energy,'laser',0,0);this.ap=0;
        power-=energy;
        if(!this.st[i])break;
        power-=8-5*hi;
      }
    }
    if(!ray){s.focus=null;return;}
    s.focus=air?null:mark;s.on=1;s.kills+=this.kills-before;
    s.aim=s.aimT=this.mountAngle(s,ray.x,ray.y,ray.z)??s.aim;
    s.ray={...ray,p:this.muzzle(s),k,hot:!!air||mark.age>.07||this.kills>before};
    if(s.it)this.wearGun(s.it,s.K.fx,dt/60);
    if(!s.flashAt||this.t>=s.flashAt||s.flashAt>this.t+.066){
      s.flashAt=this.t+.065;this.emit('lase',{...ray,hot:s.ray.hot});
    }
  },

  // 没有首领挡在前面时，从尸群前端入射，让弹芯能在同一纵列里多穿几只。
  railTarget(s,see){
    const armoured=this.armorTarget(s,see);
    if(armoured>=0&&this.type[armoured]>9)return armoured;
    let best=armoured,d=best>=0?this.x[best]-155:Infinity;
    const step=Math.max(1,Math.ceil(this.n/128));
    for(let j=(s.bn||0)%step;j<this.n;j+=step){
      if(this.st[j]||this.x[j]>=d||this.y[j]>70||this.x[j]>this.viewR||!this.groundOK(s,j)||!this.sees(j,see))continue;
      const rank=this.x[j]+Math.abs(this.z[j]-.5)*158;
      if(rank<d){best=j;d=rank;}
    }
    return best;
  },
  // 用区间表示同一束碎片的快慢两端，按固定步长扫过。受伤幸存的按编号去重。
  shardStep(dt){
    const a=this.shards;
    for(let n=a.length-1;n>=0;n--){
      const f=a[n],t=f.t+=dt;
      if(this.phase!=='night'||f.night!==this.night||t>f.life||f.x+36*t>f.end){a.splice(n,1);continue;}
      if(t<f.next)continue;
      f.next=t+.1;
      const lo=f.x+36*t,hi=Math.min(f.end,f.last+910*t),r=Math.min(f.width,25+205*t);
      const before=this.kills;
      this.wp='rgun';this.shooter=f.who;
      for(let j=0;j<this.n;j++){
        if(this.st[j]||this.x[j]<lo||this.x[j]>hi||Math.abs(this.z[j]-f.z)*SHY>r||this.y[j]>88||this.onDeck(j)||f.seen.has(this.id[j]))continue;
        if(!this.hurt(j,520*(1-.29*t),'coil',310,76))f.seen.add(this.id[j]);
        else if((this.id[j]&3)===0&&this.type[j]<4){this.mi[j]=255;this.life[j]=.04;}
      }
      this.shooter=null;this.wp='';
      if(f.s.r===f.who&&f.s.G?.mj)f.s.kills+=this.kills-before;
    }
  },
  coilShot(s,i){
    const hits=[],{mj,thru}=s.G,E=(mj/32)**.55;let count=0,first=Infinity,last=-Infinity;
    const p=this.muzzle(s),X=this.x[i],Y=this.aimY(s,i)??this.mid(i),Z=this.z[i];
    const end=Math.max(this.spawnX,this.viewR), slope=(Y-p.y)/Math.max(1,X-p.x);
    const before=this.kills;
    this.ap=this.apA=1;const L=[];
    for(let j=0;j<this.n;j++){
      if(this.st[j]||this.x[j]<p.x||this.x[j]>end||this.onDeck(j))continue;
      const x=this.x[j],u=clamp((x-p.x)/(X-p.x)),z=p.z+(Z-p.z)*u,y=Math.max(13,p.y+slope*(x-p.x));
      const dy=Math.max(0,Math.abs(this.mid(j)-y)-this.bodyH(j)*.55),dz=Math.abs(this.z[j]-z)*SHY;
      const core=j===i||dy<8&&dz<this.r[j]+12;
      if(core)L.push([x,j]);
    }
    if(L.length>thru){L.sort((a,b)=>a[0]-b[0]);L.length=thru;}        // 小的动能不够，穿到这儿就停了
    for(const [x,j] of L){
      first=Math.min(first,x);last=Math.max(last,x);
      count++;if(hits.length<11)hits.push([x,this.mid(j),this.z[j]]);
      this.hurt(j,420000*E,'coil',720,120);
      if(this.st[j]&&this.type[j]<5){
        if(hits.length<11)this.shed(j,0,1,360);
        this.mi[j]=255;this.life[j]=.01;
      }
    }
    this.ap=this.apA=0;s.kills+=this.kills-before;
    const mass=Math.min(1,count/22)*E;
    if(count)(this.shards??=[]).push({t:0,next:.075,night:this.night,life:.38+2.1*mass,width:26+109*mass,
      who:s.r,s,x:first,last,end,z:Z,seen:new Set()});
    this.emit('ion',{hits,i:s.i,x:p.x,y:p.y,z:p.z,tx:X,ty:Y,tz:Z,end,ey:Math.max(13,p.y+slope*(end-p.x))});
  }
};
