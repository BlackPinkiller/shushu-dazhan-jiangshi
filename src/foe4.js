// 盐角港的敌人。退潮时尸群沿滩走，涨潮时水尸先下水。船的位置按航程算，岸上的尸堆推不走它。
import { GU, LANES, SHX, SHY, rand, rr, clamp } from './base.js';
const guns=new Set(['pistol','rifle','smg','lmg','hmg','snipe','aamg','at']);
const shell=new Set(['aa','ig','mortar','navy','tank','barrage','air','depth','ship','naval','support']);
const area=new Set([...shell,'gren','gas','mine']);
const lane=z=>clamp(z*LANES|0,0,LANES-1);
const at=(s,i)=>({x:s.x[i],y:s.y[i],z:s.z[i],id:s.id[i]});
const boss=(s,i)=>s.bossOf(i)||s.mobOf(i);
export const sacs=[[-47,115],[1,120],[57,101]];
function afloat(s,j) { return s.vr[j]===115 && !s.st[j]; }
function waterway(s,fn) {
  for (const i of s.el) if(i<s.n && afloat(s,i)) {
    const b=boss(s,i);
    if(b && !b.leave) fn(i,b);
  }
}
// 守住了墙却让船卸完了货，下一夜重守同一潮位。丢城仍按原规则退一夜。
export function portCycle(end) {
  return function(won) {
    if(won && this.shipReturn && this.dawnNight===this.shipReturn) this.night=this.shipReturn;
    this.shipReturn=0;
    return end.call(this,won);
  };
}
export function portTide(T) {
  // 复制属性描述符，保留潮水表的 getter。
  const tide=Object.defineProperties({},Object.getOwnPropertyDescriptors(T));
  tide.tideLane=function(ty,kd,Q) {
    if (kd===17 && this.tide>.7 && rand()<.68) { this.deepIn(ty,kd,Q); return -1; }
    return T.tideLane.call(this,ty,kd,Q);
  };
  tide.deepAim=function(x0,x1) {
    let best=T.deepAim.call(this,x0,x1);
    waterway(this,(i,b)=>{
      const x=this.x[i];
      if (x>=x0 && x<=x1 && b.hull>0 && (!best || x<best.x))
        best={x,z:this.z[i],v:b.dock?0:b.speed,at:b.hold,ship:b.id};
    });
    return best;
  };
  tide.deepBang=function(x,z,r,d,by) {
    let n=T.deepBang.call(this,x,z,r,d,by);
    waterway(this,(i,b)=>{
      if(b.hull<=0 || Math.hypot(x-this.x[i],(z-this.z[i])*190)>r) return;
      if(by) this.by[i]=by;
      this.hurt(i,d,'depth',0,0,'core',0,1); n++;
    });
    return n;
  };
  return tide;
}

// 塔顶可点鲸背三个凸起和偏在船尾的驾驶台，途中仍按实际弹道拦截。
export function portGun(M) {
  return {...M,
    portSpot(s,tx,ty) {
      for(const i of this.el) {
        const v=this.vr[i];
        if(this.st[i] || v!==114 && v!==115 || this.x[i]<s.near || this.x[i]>s.far) continue;
        const b=boss(this,i); if(!b) continue;
        const k=this.gk()*this.scOf(i), z=this.z[i], x=(tx-z*SHX-this.ax[i])/k, y=(ty-z*SHY-this.ay[i]+this.r0[i])/k;
        const spot=v===114 ? sacs.findIndex(([u,w],j)=>b.sacs[j]>0 && Math.hypot(x-u,y-w)<21) :
          y>60 && y<138 && Math.abs(x-(b.tr?64:132))<45 ? 1 : y>=0 && y<=60 && Math.abs(x)<(b.tr?109:165) ? 0 : -1;
        if(spot>=0 && tx-z*SHX>=s.near && tx-z*SHX<=s.far) return {i,id:b.id,x:tx-z*SHX,y:ty-z*SHY,z,spot,free:1};
      }
    },
    mySpot(x,y) { return this.portSpot(this.my,x,y) ? [x,y,1] : M.mySpot.call(this,x,y); },
    myShot(s,G,A,x,y,hand,sky) {
      const q=hand && this.portSpot(s,x,y);
      if(!q) return M.myShot.call(this,s,G,A,x,y,hand,sky);
      const p=this.muzzle(s);
      this.band(s,G,q.x);
      this.launchRound(s,G,A,{...q,p,scatter:!!A.shot,explosive:!!(A.W || A.N),min:s.near,far:s.far},(x1,y1,h,hx,hy,th,hz,fly,arc,trace)=>
        this.emit('shot',{i:-1,g:G.id,x0:p.x+p.z*SHX,y0:p.y+p.z*SHY,x1,y1,h,hx,hy,p:A.dep,sh:A.shot?1:0,m:A.mark?1:0,th,hz,fly,arc,trace}));
    }
  };
}

export function portFire(F) {
  return {...F,...Port,
    ignite(i,d,sp,by,who,g) {
      if(this.netStopped) return;
      if(this.vr[i]===115 || this.kd[i]===17) {
        if(this.kd[i]===17) this.dampen(i);
        return;
      }
      return F.ignite.call(this,i,d,sp,by,who,g);
    },
    defendSlot(s,i) {
      const guard=F.defendSlot.call(this,s,i);
      if(!guard && s.row==='front' && this.kd[i]===18 && this.dn[i]<2) s.pin=Math.max(s.pin||0,.92);
      return guard;
    },
    headshot(i,d,c,x,y) {
      if(this.netStopped) return false;
      if(this.kd[i]===18 && this.dn[i]<2 || this.vr[i]===115) return false;
      return F.headshot.call(this,i,d,c,x,y);
    },
    pierce(s,G,A,i,fx,p) {
      if(this.kd[i]===19) {
        // 第一发就撞网时，弹道和穿透特效也在这里收住。
        return F.pierce.call(this,s,G,{...A,pen:-(s.K.pen||0)},i,fx,p);
      }
      this.inPierce=true;
      this.netStopped=false;
      F.pierce.call(this,s,G,A,i,fx,p);
      this.inPierce=false;
      this.netStopped=false;
    },
    hurt(i,d,c,ix,iy,blast,incoming,height) {
      const k=this.kd[i],v=this.vr[i];
      if(this.netStopped && guns.has(c)) return false;
      if(!this.st[i]) {
        if(k===17 && c==='fire') { this.dampen(i); return false; }
        if(k===18) {
          const prev=this.dn[i];
          if(prev<2 && (blast || area.has(c))) this.dn[i]++;
          else if(prev<2 && guns.has(c)) { d*=.2; this.emit('ping',at(this,i)); }
          else if(prev===2) d*=1.42;
          // 绕过重甲原有的二次减伤，仍交给枪炮结算击杀和肢体伤害。
          const raw=this.raw;
          this.raw=1;
          const dead=F.hurt.call(this,i,d,c,ix,iy,blast,incoming,height);
          this.raw=raw;
          if(!dead) this.dn[i]=Math.max(this.dn[i],this.hp[i]<this.mhp[i]*.38 ? 2 : this.hp[i]<this.mhp[i]*.72 ? 1 : 0);
          if(this.dn[i]>prev) this.emit('shellchip',at(this,i));
          return dead;
        }
        if(v===115) return this.shipHit(i,d,c,height);
        if(v===114) {
          const b=boss(this,i);
          if(b && d>0 && c!=='fire') {
            const j=this.portAim?.id===b.id ? this.portAim.spot :
              height==null || height>this.tall(i)*.61 || blast ? b.sacs.findIndex(x=>x>0) : -1;
            if(j>=0 && b.sacs[j]>0 && (b.sacs[j]-=d)<=0) this.whaleGas(i,b,j);
          }
        }
      }
      const dead=F.hurt.call(this,i,d,c,ix,iy,blast,incoming,height);
      if(k===19 && this.inPierce) this.netStopped=true;
      return dead;
    }
  };
}

const Port={
  portContact(i,q) {
    const k=this.gk()*this.scOf(i), x=(q.x-this.x[i])/k, y=(q.y-this.y[i]+this.r[i])/k;
    if(this.vr[i]===114) {
      const [u,v]=sacs[q.spot];
      return Math.hypot(x-u,y-v)<23;
    }
    return this.vr[i]===115 && (q.spot ? y>58 && y<142 && Math.abs(x-(this.mobOf(i)?64:132))<48 : y>-4 && y<=63 && Math.abs(x)<171);
  },
  // 只把走过处的一小撮火压低，火池的半径、时限和火沟都不改。
  dampen(i) {
    const x=this.x[i],z=this.z[i];
    for(const p of this.pools) {
      if(Math.abs(p.x-x)>p.r || (p.x-x)**2+((p.z-z)*170)**2>p.r*p.r) continue;
      const a=p.damp ||= [];
      if(a.some(q=>this.t-q.t<.38 && (q.x-x)**2+((q.z-z)*170)**2<16*16)) continue;
      if(a.length>=5) a.shift();
      a.push({x,z,t:this.t});
    }
  },
  wetFire(p,x,z) {
    let f=1;
    if(p.damp) for(const a of p.damp) if(this.t-a.t<1.6 && (a.x-x)**2+((a.z-z)*170)**2<23*23)
      f=Math.min(f,.53+.47*(this.t-a.t)/1.6);
    return f;
  },
  netFull(i) {
    let n=0;
    for(let j=0;j<this.n;j++) if(i!==j && this.kd[j]===19 && !this.st[j] && ++n===4) return true;
    return false;
  },
  netOpen(i,wall) {
    if(this.st[i]) return;
    this.st[i]=1; this.mi[i]=255; this.life[i]=.01; this.ct[i]=0;
    if(wall) this.batter(.045);
    this.emit('netopen',{...at(this,i),wall});
    for(let n=0;n<12;n++) {
      const j=this.add(0,wall ? 12+(n%3)*13 : Math.max(14,this.x[i]+rr(-33,33)),lane(this.z[i]+rr(-.1,.1)));
      if(j<0) break;
      this.y[j]=this.ay[j]=wall ? 10+Math.floor(n/3)*19 : this.y[i]+rr(1,24);
      this.vx[j]=wall ? -85 : rr(-166,178); this.vy[j]=wall ? 86+n*9 : rr(60,220);
      if(!wall) { this.tum[j]=GU+rr(.2,1); this.fl[j]=.31; }
    }
  },
  portInit(b,mhp,i) {
    b.mhp=mhp; b.elapsed=0;
    if(b.k===13) b.hold=b.tr?105:123;
    if(b.k===14) {
      b.sacs=[.04,.04,.04].map(v=>mhp*v);
      b.hold=Math.max(172,this.gk()*this.scOf(i)*174);
    }
    if(b.k!==15) return;
    b.hold=b.tr ? 298 : 392; b.shipX=this.x[i]; b.speed=b.tr ? 53 : 40;
    b.hull=this.hp[i]*.58; b.bridge=this.hp[i]-b.hull; b.waves=0; b.ramp=0;
    this.z[i]=.89; this.zo[i]=0; this.lane[i]=8;
    this.emit('foghorn',at(this,i));
  },
  portDamage(b,d) { return d; },
  portTick(i,b,dt) {
    b.elapsed+=dt;
    if(b.k===13) {
      if(b.loose>0 && (b.loose-=dt)<=0) {
        const x=b.dropX,z=this.z[i];
        this.portShock(x,z,101,true); this.emit('anchordrop',{x,z,y:6});
      }
      if(b.hook>0) b.hook-=dt;
    }
    if(b.k===14 && b.tr) {
      const phase=this.hp[i]/b.mhp;
      while(b.ph<2 && phase<=(2-b.ph)/3) { b.ph++; this.whaleSplit(i,b); }
    }
    if(b.k!==15) return;
    // 水道沿深水一侧，潮水收窄滩面时也不把船挤上路。装卸期间船固定在泊位。
    if(b.leave) {
      b.leave+=dt; b.shipX+=dt*86; b.ramp=Math.max(0,b.ramp-dt*.8);
      if(b.leave>5) {
        if(b.tr) this.mobs.splice(this.mobs.indexOf(b),1);
        else { this.shipReturn=this.night; this.bossGone('ship'); }
        this.st[i]=1; this.life[i]=.01; this.ct[i]=0;
        return true;
      }
    } else if(!b.dock) {
      b.shipX=Math.max(b.hold,Math.min(b.shipX,this.x[i])-dt*b.speed*(this.plans.buoy?.75:1));
      if(b.shipX===b.hold) { b.dock=true; b.next=1; this.emit('foghorn',at(this,i)); }
    } else if(b.waves>0) b.ramp=Math.min(1,b.ramp+dt*.85);
    if(!b.leave && (b.reveal || b.shipX<Math.max(b.hold+72,this.viewR+(b.tr?77:126)*this.gk()*this.scOf(i))))
      b.reveal=(b.reveal||0)+dt;
    else if(!b.leave) b.reveal=0;
    this.x[i]=this.ax[i]=this.px[i]=b.shipX; this.z[i]=.89; this.lane[i]=8;
    this.y[i]=this.ay[i]=this.r0[i]; this.vx[i]=this.vy[i]=0;
    if(b.cargo>0) {
      if(b.ramp>=1) {
        b.load+=dt*(b.tr?12:48);
        while(b.load>=1 && b.cargo>0) {
          const k=this.gk()*this.scOf(i);
          const j=this.add(0,Math.max(29,b.shipX-k*(b.tr?164:226)+rr(-16,15)),lane(rr(.55,.86)));
          if(j<0) break;
          this.vx[j]=-110; this.y[j]=this.ay[j]=rr(12,25); b.cargo--; b.load--;
        }
      }
      if(b.cargo<=0 && b.waves===4) b.leave=.001;
    }
    return !!b.leave;
  },
  portAttack(i,b,dt) {
    if(b.k===15) {
      if(!b.dock || b.leave || b.cargo>0 || b.waves>=4 || (b.next-=dt)>0) return;
      if(b.tr) this.portBig(i,b); else this.bossCharge(i,b);
      return;
    }
    if(!b.tr || this.x[i]>b.hold+70) return;
    if(b.ch) {
      if((b.ch.t+=dt)>=b.ch.T) { b.ch=null; this.portBig(i,b); b.cd2=9; }
    } else if((b.cd2-=dt)<=0) b.ch={t:0,T:3};
  },
  portBig(i,b) {
    const z=this.z[i];
    if(b.k===15) {
      if(!b.dock || b.waves>=4 || b.cargo>0) return;
      b.waves++; b.cargo=b.tr ? (b.tr===1?32:18) : Math.round(clamp(this.plan.H*.012,110,460));
      b.load=0; b.next=b.tr?5:7;
      this.emit('unload',{...at(this,i),wave:b.waves}); return;
    }
    if(b.k===14) { this.bossSlam(z,b.tr?2:4,12,22,b.tr?.038:.105); return; }
    b.hook=.85; this.batter([.185,.082,.047][b.tr||0]);
    const s=this.slots.filter(s=>s.r && s.row==='front').sort((a,b)=>Math.abs(a.z-z)-Math.abs(b.z-z))[0];
    if(s) s.pin=Math.max(s.pin||0,b.tr?1.22:2.8);
    this.emit('anchordrop',{x:1,y:this.wallH,z});
  },
  loseAnchor(i,b) { b.loose=.58; b.dropX=this.x[i]+49*this.gk(); },
  portShock(x,z,r,smash=false) {
    const n=this.n;
    for(let j=0;j<n;j++) {
      if(this.st[j] || this.type[j]>8 || this.tp[j] || Math.abs(this.x[j]-x)>r) continue;
      const d=this.x[j]-x;
      if(d*d+((this.z[j]-z)*190)**2>r*r) continue;
      this.vx[j]=d>0?155:-155; this.vy[j]=rr(91,232); this.fl[j]=.42; this.tum[j]=GU+rr(.45,1.1);
      if(smash) this.kill(j,'log');
    }
  },
  whaleGas(i,b,j) {
    const k=this.gk()*this.scOf(i),x=this.x[i]+sacs[j][0]*k,z=this.z[i];
    this.portShock(x,z,131);
    this.emit('whalegas',{x,y:sacs[j][1]*k,z});
  },
  whaleSplit(i,b,dead=false) {
    const x=this.x[i],z=this.z[i],k=this.gk()*this.scOf(i);
    if(dead) this.portShock(x,z,184*k,true);
    const n=dead ? b.tr ? 20 : 48 : b.tr ? 12 : 40;
    for(let a=0;a<n;a++) {
      const j=this.add(0,Math.max(16,x+rr(-71,72)*k),lane(z+rr(-.28,.28)));
      if(j<0) break;
      this.y[j]=this.ay[j]=rr(56,91)*k; this.vx[j]=rr(-250,258); this.vy[j]=rr(42,dead?362:165);
      this.fl[j]=.45; this.tum[j]=GU+rr(.2,1.2);
      if(dead && a%2) { this.st[j]=1; this.hp[j]=0; this.life[j]=rr(3,6); }
    }
    this.emit(dead?'whaleburst':'whalesplit',{x,y:76*k,z});
  },
  shipHit(i,d,c,height) {
    const b=boss(this,i);
    if(!b || b.leave || !b.dock && !shell.has(c) || !(d>0)) return false;
    const spot=this.portAim?.id===b.id ? this.portAim.spot : null;
    // 高处的弹着点归驾驶台，深弹只炸水线。没有瞄点的支援火力优先打尚存的部分。
    const high=spot!=null ? spot===1 : c!=='depth' && (height==null ? b.hull<=0 : height>=this.tall(i)*.44);
    const zone=high?'bridge':'hull';
    if(!b[zone]) return false;
    const damage=b.tr ? d*this.mobTake(i,c) : this.bossTake(b,this.hp[i],d,c);
    b[zone]=Math.max(0,b[zone]-Math.min(damage,1e6)); this.hit[i]=1;
    b.hp=this.hp[i]=b.hull+b.bridge;
    if(!b[zone]) this.emit('shipbreak',{...at(this,i),high});
    if(b.hp>0) return false;
    this.kill(i,c); return true;
  }
};
