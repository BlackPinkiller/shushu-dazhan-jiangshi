// 墙头炮塔。炮耳、炮口、舱口和递弹口都用原画笔坐标，舱口高度向上为正。
import { reach } from '../realm.js';
import { shipMounts, launchers } from './navy.js';
import { railMount, optics } from './power.js';
import { MUZ } from '../muzzle.js';
export default {};
export const turrets = !reach('mill') ? {} : {
  panther: { p:[81,80], l:243, hatch:[-36,127], tail:[-91,58], limit:[-.39,.35] },
  t54:     { p:[84,71], l:272, hatch:[-24,117], tail:[-90,51], limit:[-.36,.32] },
  kv2:     { p:[79,92], l:169, hatch:[-37,171], tail:[-93,71], limit:[-.41,.36] },
  m1a2:    { p:[102,76], l:284, hatch:[-24,126], tail:[-116,60], limit:[-.44,.36] },
  ...shipMounts,...railMount,
};
for (const t of Object.values(turrets)) { t.kind='tank'; t.o=0; }
export const consoles={...launchers,...optics};
Object.assign(MUZ, turrets, consoles);
export const shelter = '舱内免疫酸液、鸟抓和爪击，爆炸与首领砸墙只受三成伤害。';
export function tankNear(G,wallH,scale){
  const p=turrets[G.id]||consoles[G.id];
  return Math.max(24,G.x+p.p[0]*scale+(wallH+(G.line==='laser'?21:0)-14+p.p[1]*scale)/-Math.tan(p.limit[0]));
}

// 从钢厂起开放炮塔位。在组装 Sim 前注册，只接管炮塔岗位，其他工位沿用原来的选择和换岗。
export function tankCrew(stock,rats,heavy,order) {
  if(!order)return;
  const post='炮塔位', {seatFits,stow,equip}=stock, {wound,seatCap,canReseat,reseat}=rats;
  Object.assign(stock,{
    seatFits(k,id){return k===post?!!turrets[id]:seatFits.call(this,k,id);},
    stow(r,k){
      if(k!==post)return stow.call(this,r,k);
      this.dropHeavy(r,k);
      if(!turrets[this.gid(r)]){
        const it=this.bestFor(r,k);
        if(it){r.side=r.gun;r.gun=it.u;}
      }
      r.am=this.bestAm(r);
    },
    equip(r,u,side=0){
      const it=this.itm(u);
      if(!turrets[it?.g])return equip.call(this,r,u,side);
      const owner=this.holder(u), cap=this.seatCap(post);
      if(!cap || side || r.me || r.out || r.hurt || it.hp<=0 || owner===r || owner?.out || r.at==='工地')return false;
      const old=this.gid(r), inPost=r.at===post;
      if(!inPost && this.staff(post).length>=cap){
        const q=owner||this.seated(post).find(q=>!this.busyAt(q));
        if(!q || this.busyAt(q))return false;
        r.si=q.si; this.free(q);
      }else if(owner){
        if(turrets[old]){owner.gun=r.gun;owner.am=this.bestAm(owner);}
        else {owner.gun=owner.side;owner.side=0;owner.am=0;}
      }
      if(!heavy(old))r.side=r.gun;
      r.at=post;r.bk='';r.gun=r.fav=u;r.am=this.bestAm(r);
      this.sync();this.emit('gear',{id:r.id,g:it.g});return true;
    }
  });
  Object.assign(rats,{
    seatCap(k){
      const n=seatCap.call(this,k);
      return k==='装填手'?n+2*seatCap.call(this,post):n;
    },
    canReseat(r,i){
      if(r.at!==post)return canReseat.call(this,r,i);
      return order.slice(0,this.seatCap(post)).includes(i)&&!r.out&&!r.hurt&&!this.busyAt(r);
    },
    reseat(r,i,before,j){
      const a=this.slots[r.si],b=this.slots[i];
      if(r.at==='装填手' && b && (turrets[a?.g] && a.G.ld===2 || turrets[b.g] && b.G.ld===2)){
        if(!a?.lds.includes(r)||!this.canReseat(r,i)||!b.r||!b.G?.ld)return false;
        const target=turrets[b.g]&&b.G.ld===2?(j??(b.lds[1]?0:1)):0, q=b.lds[target];
        if(q===r||a===b&&!q)return false;
        if(q&&this.busyAt(q))return false;
        before?.();
        if(q){q.si=r.si;q.ldj=a.lds.indexOf(r);}
        r.si=i;r.ldj=target;this.sync();return true;
      }
      return reseat.call(this,r,i,before);
    },
    wound(s,d,pin,c=''){
      if(!turrets[s.g])return wound.call(this,s,d,pin,c);
      // 旧版近战和啄击没有来源标签。近战压制为 0 或 .35 秒，鸟还会预先写入 .35 秒。
      if(['acid','bird','claw','melee'].includes(c)||!c&&(pin===0||pin===.35)){
        if(s.pin===.35)s.pin=0;
        return;
      }
      return wound.call(this,s,d*.3,pin*.3,c);
    }
  });
}
export function tankLine(g,D,a,H,B) {
  const gun=(id,era,name,year,cal,rate,feed,note,rpm,ammo)=>g(id,id,era,name,year,cal,rate,feed,
    note+'。'+shelter,'tank',D(rpm,1,0,1,0,.98,{k:2.8,rng:2900}),ammo);
  return {id:'tank', name:'坦克炮塔',row:'tank',w:4.6,x:-51,desc:'优先直射首领、重甲和巨尸，墙根有盲区。'+shelter,guns:[
    gun('panther',3,'豹式炮塔',1943,'75 毫米 KwK 42 L/70','约 8 发/分','定装弹，装填手 1 名','长身管坦克炮，穿甲弹初速约 925 米/秒',8,[
      a('Sprgr. 42 高爆弹','弹重 5.74 公斤，装药 0.65 公斤',H(.65,3200,{dep:30000})),
      a('Pzgr. 39/42 穿甲弹','弹重 6.8 公斤，初速约 925 米/秒',B(89000,42,{v:925}))]),
    gun('t54',4,'T-54 炮塔',1947,'100 毫米 D-10T','平均 4 发/分，最快 5～6 发/分','定装弹，装填手 1 名','低矮的铸造炮塔，擅长对付重甲',5.8,[
      a('100 毫米高爆弹','弹重 15.6 公斤，装药约 1.46 公斤',H(1.46,8100,{dep:68000,fragPen:.62})),
      a('100 毫米穿甲弹','穿透重甲，贯穿后方目标',B(126000,54))]),
    gun('kv2',2,'KV-2 炮塔',1940,'152 毫米 M-10T','约 2 发/分','分装弹，装填手 2 名','全车备弹 36 发，弹丸和药筒分开装填',2,[
      a('152 毫米高爆弹','弹重 40 公斤，装药约 6 公斤',H(6,19500,{dep:98000,fragPen:.11})),
      a('152 毫米混凝土破坏弹','重弹贯入后起爆，重创装甲目标',H(5,14700,{dep:172000,ap:1,fragPen:.18}))]),
    gun('m1a2',5,'M1A2 炮塔',1992,'120 毫米 M256','约 8～10 发/分','定装弹，装填手 1 名','霰弹近距离扫射，多用途弹直击重甲',10,[
      a('M830A1 多用途弹','命中后爆炸，重创重甲和巨尸',H(2,16200,{fragPen:.17,dep:190000})),
      a('M1028 霰弹','约 1100 颗钨珠，扇形扫射',B(3300,6,{shot:1100,cone:1,rng:1690,spread:1.05}))])
  ]};
}
