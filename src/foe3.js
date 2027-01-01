// 钢厂敌人的战斗规则。只在钢厂拼进 Sim，河湾沿用原来的武器和尸群路径。
import { GU, CELL, X0, NX, NY, NC, LANES, SHX, SHY, clamp, rand, rr } from './base.js';

const small = c => c === 'rifle' || c === 'pistol' || c === 'smg';
const rounds = new Set(['lmg','hmg','snipe','aamg','at']);
export const largeRound = G => G.line === 'at' || G.line === 'aamg' || G.line === 'aa' ||
  G.line === 'hmg' || G.cl === 'hmg' || G.id === 'ptrd' || G.id === 'm82' || G.id === 'ntw';
export const cableY = (q, u) => q.y + u * (q.top - q.y) - 4 * u * (1 - u) * q.sag;
export function bossReheat(b, k) {
  if (b?.k === 12 && k > 0) b.heat = Math.min(1, (b.heat ?? 1) + clamp(k, 0, 1));
}
const liveShell = (s,i) => s.kd[i] === 14 && s.hp[i] > s.mhp[i] * .48;
const shell = (s,i) => s.hp[i] <= s.mhp[i] * .48 ? 0 : s.hp[i] <= s.mhp[i] * .76 ? 1 : 2;
const point = (s,i) => ({ x:s.x[i], y:s.y[i]+13, z:s.z[i] });

// 爆炸、飞行中的子弹和爬缆者用同一条抛物线。只有挂牢的缆才受力。
function nearLine(q,x,y,z,r) {
  const u = clamp((q.x-x)/(q.x+6),0,1);
  return Math.hypot(x-q.x+(q.x+6)*u, y-cableY(q,u), (z-q.z)*170) < r;
}
export function millFire(F) {
  return {
    ...F, ...Mill,
    ignite(i, d, sp, by, who, g) {
      if (liveShell(this,i)) return;
      if (this.vr[i] === 112) bossReheat(this.bossOf(i) || this.mobOf(i), .17);
      return F.ignite.call(this,i,d,sp,by,who,g);
    },
    sees(i,R=560) {
      if (this.cinders?.length && this.y[i]<90) for (const a of this.cinders) {
        if (a.age>=a.T && this.x[i]>a.x-36 && Math.abs(this.z[i]-a.z)<.16) { R*=.43; break; }
      }
      return F.sees.call(this,i,R);
    },
    clad(i) {
      if (this.vr[i] === 111) return (this.bossOf(i) || this.mobOf(i))?.armor > 0;
      return F.clad.call(this,i);
    },
    headshot(i,d,c,ix,iy) {
      // 普通弹不能先掀掉渣壳下的头，再按弹开结算出一个仍在走的无头尸。
      if (!this.ap && small(c) && liveShell(this,i)) return false;
      return F.headshot.call(this,i,d,c,ix,iy);
    },
    hurt(i,d,c,ix,iy,blast,incoming,height) {
      const k=this.kd[i], v=this.vr[i];
      if (k!==14 && v<110 || this.st[i]) return F.hurt.call(this,i,d,c,ix,iy,blast,incoming,height);
      const before=this.hp[i], layer=k===14 && shell(this,i);
      if (layer && c==='fire') return false;
      const b=v>=110 && (this.bossOf(i) || this.mobOf(i));
      // 炉门和铸件的普通弹抗性由温度、开合决定。火炮的直击和破片仍按公共规则结算。
      if (b && b.k!==11 && !this.ap && !this.raw && (small(c) || rounds.has(c))) d/=.3;
      const dead=F.hurt.call(this,i,d,c,ix,iy,blast,incoming,height);
      if (layer && shell(this,i)<layer) this.emit('slagchip',point(this,i));
      if (b?.armor>0 && (b.armor-=Math.max(0,before-this.hp[i]))<=0) {
        b.armor=0; b.bare=1; b.drop=0;
        this.emit('gbreak',{...point(this,i),mob:b.tr});
      }
      return dead;
    },
    bang(x,y,z,W,N,c,fx,big,by) {
      if (this.cables?.size && W>0) for (const q of this.cables.values()) {
        const r=22*Math.cbrt(W);
        if (q.live && nearLine(q,x,y,z,r*3.3)) this.cableHit(q, 32*r);
      }
      if (W>=1) for (const i of this.el) if (this.vr[i]===112 && !this.st[i]) {
        const d=Math.hypot(this.x[i]-x,(this.z[i]-z)*170,this.near(i,y)-y);
        const reach=83*Math.cbrt(W);
        if (d<reach) bossReheat(this.bossOf(i)||this.mobOf(i), Math.min(1,.18*Math.cbrt(W))*(1-d/reach));
      }
      return F.bang.call(this,x,y,z,W,N,c,fx,big,by);
    },
    // 按下扳机时先看准星下有没有气瓶或钢缆，空地上的钢缆也能单点。
    myShotTarget(s,G,tx,ty) {
      for (const i of this.el) {
        if (this.kd[i]!==15 || this.st[i] || this.x[i]<s.near || this.x[i]>s.far) continue;
        const x=this.ax[i]+this.z[i]*SHX+7, y=this.ay[i]-this.r0[i]+this.z[i]*SHY+29;
        if (Math.abs(tx-x)<7 && Math.abs(ty-y)<11) return {i,id:this.id[i],x:this.x[i]+7,y:this.y[i]+18,z:this.z[i],tank:1};
      }
      if (this.cables?.size && largeRound(G)) for (const q of this.cables.values()) {
        const x=tx-q.z*SHX, y=ty-q.z*SHY;
        if (q.live && x>=s.near && x<=s.far && nearLine(q,x,y,q.z,9)) return {i:-1,x,y:cableY(q,(q.x-x)/(q.x+6)),z:q.z,hook:q.id};
      }
    },
  };
}

export function millGun(M) {
  return { ...M,
    mySpot(x,y) {
      // 挂在墙头的缆可能高于地面准星上限，先保留玩家点中的位置。
      const s=this.my;
      if (this.myShotTarget(s,s.G,x,y)) return [x,y,1];
      return M.mySpot.call(this,x,y);
    },
    myShot(s,G,A,tx,ty,hand,sky) {
      const aim=hand && this.myShotTarget(s,G,tx,ty);
      if (!aim) return M.myShot.call(this,s,G,A,tx,ty,hand,sky);
      const p=this.muzzle(s);
      this.launchRound(s,G,A,{...aim,p,free:1},(x1,y1,h,hx,hy,th,hz,fly,arc,trace)=>
        this.emit('shot',{i:-1,g:G.id,x0:p.x+p.z*SHX,y0:p.y+p.z*SHY,x1,y1,h,hx,hy,p:A.dep,m:A.mark?1:0,th,hz,fly,arc,trace}));
    }
  };
}

const Mill = {
  bossReheat,
  cutFlight(r,start,front) {
    if (!largeRound(r.G)) return;
    const end=front<0 ? r.u : Math.min(r.u,(this.x[front]-r.p.x)/(r.x-r.p.x));
    if (end<=start) return;
    for (const q of this.cables.values()) {
      if (!q.live) continue;
      // 把这一小段弹道投到缆所在的斜面，校验交点的横距和纵深。
      const k=(q.top-q.y)/(q.x+6), p=r.p;
      const d0=p.y-q.top+(p.x+6)*k, d1=r.y-q.top+(r.x+6)*k;
      let t=clamp(d0/(d0-d1||1),start,end);
      const u=clamp((q.x-p.x-(r.x-p.x)*t)/(q.x+6),0,1);
      t=clamp((d0+4*u*(1-u)*q.sag+r.drop*t*(1-t))/(d0-d1||1),start,end);
      const x=p.x+(r.x-p.x)*t, y=p.y+(r.y-p.y)*t+r.drop*t*(1-t);
      if (nearLine(q,x,y,p.z+(r.z-p.z)*t,7)) {
        this.cableHit(q,Math.max(135,(r.A.dep||0)/13));
        r.cut=true; return;
      }
    }
  },
  slagHurt(i,d,c) {
    if (!liveShell(this,i)) return d;
    if (c==='fire') return 0;
    if (this.ap || !small(c)) return d;
    this.emit('ping',point(this,i));
    return d*.35;
  },
  hitsTank(i,q) {
    // 背瓶偏在身子后面。用抵达时的实际弹道高度，前方挡住这枪的尸体也能保护气瓶。
    const dx=q.x-q.p.x, t=(this.x[i]+8-q.p.x)/(dx||1);
    if (t<0 || t>1 || Math.abs(q.p.z+(q.z-q.p.z)*t-this.z[i])>.053) return false;
    const y=q.p.y+(q.y-q.p.y)*t+q.drop*t*(1-t);
    return Math.abs(y-(this.y[i]-this.r[i]+29))<10;
  },
  tankHit(i) {
    if (this.st[i] || this.kd[i]!==15 || this.dn[i]) return false;
    this.dn[i]=1;
    const {x,y,z}=point(this,i);
    this.kill(i,'gas');
    this.bang(x+5,y,z,.36,230,'gas');
    return true;
  },
  millElite(i,dt) {
    const id=this.id[i], weld=this.kd[i]===15;
    if (this.st[i] || this.tp[i] || this.fl[i]>0 || this.tum[i]>0) {
      if (!weld) this.dropCable(id);
      this.es[i]=0; return;
    }
    if (weld) {
      this.es[i]=+(this.x[i]<39 && this.x[i]>0 && this.y[i]<this.wallH);
      if (this.es[i]) {
        this.batter(.018*dt);
        if ((this.et[i]-=dt)<=0) {
          this.et[i]=.13;
          this.emit('weld',{x:2,y:this.y[i]-this.r[i]+37,z:this.z[i]});
        }
      } else this.et[i]=0;
      return;
    }
    const lines=this.cables ||= new Map();
    let q=lines.get(id);
    if (!q) {
      this.es[i]=0;
      if (this.x[i]>208+id%49) return;
      if (this.x[i]<150) { if (this.x[i]<44) this.batter(.012*dt); return; }
      if (lines.size>=5 || this.et[i]>0 && (this.et[i]-=dt)>0) { this.es[i]=2; return; }
      q={id,z:this.z[i],time:0,top:this.wallH+4,hp:540,live:false,next:.15,sag:11};
      lines.set(id,q);
    }
    if (this.x[i]<140 || this.x[i]>295) { this.dropCable(id); return; }
    this.es[i]=1;
    q.x=this.x[i]-13.5; q.y=this.y[i]-this.r[i]+29; q.z=this.z[i]; q.time+=dt;
    q.sag=10+1.25*Math.sin(16*q.time);
    if (!q.live && q.time>=1.8) {
      q.live=true; this.emit('ping',{x:-5,y:this.wallH-6,z:q.z});
    }
    if (!q.live) return;
    let hand=null, dz=.114;
    q.cutting=false;
    for (const s of this.slots) {
      if (s.row!=='front' || !s.r || !s.g || s.arr>0 || s.pin>0 || s.cutting && s.cutting!==id) continue;
      const d=Math.abs(s.z-q.z);
      if (d<dz) { hand=s; dz=d; }
    }
    if (hand) {
      hand.cutting=id; hand.on=0;
      // pin 只延续到本次武器结算，放手、换岗和断缆都不会留下额外的停火时间。
      hand.pin=dt;
      if (this.cableHit(q,270*dt)) return;
      q.cutting=true;
      if ((q.chop=(q.chop||0)-dt)<=0) { q.chop=.4; this.emit('ping',{x:-5,y:q.top-9,z:q.z}); }
    }
  },
  cableHit(q,d) {
    if (!q?.live || !(d>0)) return false;
    q.hp-=d;
    if (q.hp>.0001) return false;
    this.dropCable(q.id); return true;
  },
  dropCable(id) {
    const q=this.cables?.get(id);
    if (!q) return;
    this.cables.delete(id);
    const a=this.el.find(i=>this.id[i]===id);
    if (a!==undefined) { this.es[a]=0; this.et[a]=4; }
    for (const s of this.slots) if (s.cutting===id) s.cutting=0;
    for (let k=this.hurl.length-1;k>=0;k--) {
      const h=this.hurl[k]; if (h.line!==q || h.st) continue;
      this.hurl.splice(k,1);
      const i=this.hurlOut(h); if (i<0) continue;
      this.hp[i]=h.hp; this.fl[i]=.45; this.vy[i]=-80; this.vx[i]=65; this.tum[i]=GU+1;
    }
    if (q.live) { q.live=false; q.fall=0; (this.looseLines ||= []).push(q); this.emit('snapline',{x:-5,y:q.top,z:q.z}); }
  },
  // 先从现有尸群取走一只，再由 scan 重建精英下标。死亡和重排后只认永久编号。
  climbCable(q) {
    let best=-1, near=92;
    const n=this.n;
    const lane=clamp(Math.floor(q.z*LANES),0,LANES-1);
    const first=clamp(Math.floor((q.x-98-X0)/CELL),0,NX-1), last=clamp(first+12,0,NX-1);
    const rows=clamp(Math.floor((q.y+68)/CELL)+1,1,NY);
    // 和爆炸共用上一步的网格。成千上万只同屏时只查缆旁几格。
    const scan=i=>{
      if (i>=n || this.type[i] || this.kd[i] || this.st[i] || this.tp[i] || this.mi[i] || this.fl[i]>0 || this.tum[i]>0 ||
          Math.abs(this.x[i]-q.x)>near || Math.abs(this.z[i]-q.z)>.12) return;
      const d=Math.abs(this.x[i]-q.x)+Math.abs(this.z[i]-q.z)*170+Math.abs(this.y[i]-q.y)*.32;
      if (d<near) { near=d; best=i; }
    };
    if (this.gridN>0) {
      for (let l=Math.max(0,lane-2);l<=Math.min(LANES-1,lane+2);l++) for (let r=0;r<rows;r++) {
        const start=l*NC+r*NX;
        for (let k=this.cs[start+first+1],end=this.cs[start+last+2];k<end;k++) scan(this.ord[k]);
      }
    } else for (let i=0;i<n;i++) scan(i);
    if (best<0) return false;
    this.hurlNew({line:q,T:2.65,x0:q.x,y0:q.y,z:q.z,x1:-6,v:this.vr[best],hp:this.hp[best]});
    this.del(best); return true;
  },
  millStep(dt) {
    if (this.phase!=='night') {
      if (this.cables?.size) { this.cables.clear(); for (const s of this.slots) s.cutting=0; }
      this.looseLines=null; this.cinders=null;
      return;
    }
    if (this.cables?.size) for (const s of this.slots) s.cutting=0;
    if (this.cables?.size) for (const q of this.cables.values()) {
      if (q.live && (q.next-=dt)<=0) q.next=this.climbCable(q) ? 2.2 : .42;
    }
    if (this.looseLines?.length) this.looseLines=this.looseLines.filter(q=>(q.fall+=dt)<.85);
    if (this.cinders?.length) for (let j=this.cinders.length-1;j>=0;j--) {
      const a=this.cinders[j]; a.age+=dt;
      if (a.age>=5) this.cinders.splice(j,1);
    }
    for (const s of this.slots) if (s.main?.why==='magnet' && (s.main.t-=dt)<=0) {
      const m=s.main; this.mainBack(s);
      s.cd=Math.max(.25,m.cd); s.rl=m.rl; s.jam=m.jam; s.dry=m.dry;
    }
  },
  millInit(b,mhp) {
    b.mhp=mhp;
    if (b.k===11) this.magnetPlate(b);
    if (b.k===12) b.heat=1;
  },
  millTick(i,b,dt) {
    if (b.k===12) {
      b.heat=Math.max(0,b.heat-dt/26);
      if (this.burn[i]>0) bossReheat(b,dt*.18);
    }
    if (b.bare) b.drop=(b.drop||0)+dt;
    if (b.vent>0) b.vent-=dt;
    if (b.spitT>0) b.spitT-=dt;
  },
  magnetPlate(b,reclaim=false) {
    if (reclaim) b.pulls=(b.pulls||0)+1;
    b.bare=0; b.drop=0;
    b.armor=b.mhp*(reclaim ? .082*Math.pow(.78,b.pulls-1) : .095);
  },
  millDamage(b,d,c) {
    if (b.k===10) return d*(b.ch || b.sta>0 || b.vent>0 ? 2 : .3);
    if (b.k===12) {
      if (c==='fire') bossReheat(b,Math.min(.045,d/4000));
      if (b.heat<.06 && (small(c)||c==='lmg'||c==='hmg')) {
        const i=this.el.find(j=>this.id[j]===b.id);
        if (i!==undefined) this.emit('ping',{...point(this,i),y:this.y[i]+this.tall(i)*.53});
      }
      return d*(.25+1.1*b.heat);
    }
    return d;
  },
  stealGun(b) {
    // 只换墙头当前拿的枪。鼠身上的物品编号、弹药选择和武器库从未改写，读档仍是原枪。
    const L=this.slots.filter(s=>s.r && s.g && s.row!=='tower' && !s.main && !s.du && s.g!=='c96' && s.K);
    if (!L.length) return;
    const s=L[rand()*L.length|0];
    this.toSide(s,'magnet');
    if (s.g!=='c96') { this.arm(s,'c96',0,1); s.it=null; s.K=this.sideStats(s); }
    s.main.t=[5,3.5,2.25][b.tr||0]; s.cd=.16;
    this.emit('pullgun',{id:b.id,x:s.x,y:this.wallH+s.y+23,z:s.z,g:s.main.g});
  },
  millAttack(i,b,dt) {
    const x=this.x[i],z=this.z[i];
    if (b.k===12 || x>760 || (b.cd2=(b.cd2??2)-dt)>0) return;
    b.cd2=(b.k===10 ? 6.6 : 9.5)*this.bossQ2(i);
    if (b.k===11) this.stealGun(b);
    else {
      b.spitT=.8;
      (this.cinders ||= []).push({x0:x-20,y0:this.gk()*this.scOf(i)*80,x:rr(55,190),z,age:0,T:1.05});
      this.emit('millspit',{x,y:this.y[i]+65,z});
    }
  },
  millBig(i,b,{x,z}) {
    if (b.k===10) {
      b.vent=1.45; this.batter(.13);
      this.frontHit(z,99,15,27,1.6,2.7);
      this.emit('furnjet',{x,y:80*this.gk(),z,id:b.id});
    } else if (b.k===11) {
      if (b.bare) this.magnetPlate(b,true);
    } else this.bossSlam(z,5+b.ph,24,43,.17);
  },
};
