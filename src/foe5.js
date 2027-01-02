// 砸墙和选靶只认正的 bt。负值留给冰层余量和抓墙冷却，随物理网格一起重排。
import { LANES, TYPES, clamp, rr } from './base.js';

const blast = new Set(['gren','aa','ig','mortar','barrage','mine','gas','air','bomb','shell','rocket','art']);
const bullet = new Set(['pistol','rifle','smg','lmg','hmg','snipe','aamg','at','shot','coil','gun']);
const buried = (s,i) => s.kd[i]===21 && !s.dn[i];
const point = (s,i) => ({x:s.x[i],y:s.y[i]-s.r0[i],z:s.z[i],id:s.id[i]});
function snowing(s) {
  const w=s.wxId;
  return w==='snow' || w==='blizzard' || w==='bliz' || w==='storm' && s.season===3;
}
const circuit = s => (s.main?.G || s.G)?.pw;
const outage = (s,z) => s.cutUntil>s.t && Math.abs(z-s.cutZ)<.145;
export const deepTime = (water,normal) => water<.2 ? 0 : normal*(1-clamp(Math.floor((.8-water)*10+.00001),0,6)/7);

function shatter(s,i) {
  if (s.bt[i]>=0) return;
  s.bt[i]=0; s.et[i]=s.t;
  s.emit('icechips',{...point(s,i),y:s.y[i]+11});
}
function emerge(s,i) {
  if (!buried(s,i)) return;
  s.dn[i]=1; s.im[i]=1/TYPES[6].m; s.sp[i]*=2.35;
  s.vx[i]=Math.min(s.vx[i],-s.sp[i]*.75);
  s.emit('burrowout',{...point(s,i),snow:s.damSnow()});
}
function pin(slot,d) {
  slot.pin=Math.max(slot.pin||0,d);
  slot.on=0;
}

// 保留 Dam 原来的 getter。跳闸只扣实际供电，玩家分的档位和存档一直不动。
export function damPower(D) {
  const rules=Object.create(null,Object.getOwnPropertyDescriptors(D));
  rules.pwK=function(k,z) {
    if (this.phase==='night') {
      if (k==='laser' && z!=null && outage(this,z)) return 0;
      if ((k==='laser'||k==='gun') && this.blackout>this.t) return 0;
      if ((k==='shop'||k==='laser') && this.drainUntil>this.t)
        return D.pwK.call(this,k)*Math.max(0,this.pw[k]-1)/Math.max(1,this.pw[k]);
    }
    return D.pwK.call(this,k);
  };
  rules.shock=function(i,s,dt) {
    if (outage(this,this.z[i])) return;
    const k=this.kd[i];
    if ((k===21 || k===22) && this.shockK()>0) {
      if (k===21) emerge(this,i);
      else {
        if (!(this.et[i]>this.t)) this.emit('absorb',point(this,i));
        this.et[i]=this.t+4;
      }
    }
    return D.shock.call(this,i,s,dt);
  };
  return rules;
}

export function damFire(F) {
  return {
    ...F, ...DamFoes,
    groundOK(slot,i) { return !buried(this,i) && F.groundOK.call(this,slot,i); },
    laserStep(slot,G,dt) {
      if (outage(this,slot.z)) { slot.on=0; slot.ray=slot.focus=null; return; }
      F.laserStep.call(this,slot,G,dt);
    },
    push(i,dx,dy,v,d) {
      if (!buried(this,i)) F.push.call(this,i,dx,dy,v,d);
    },
    sees(i,R) { return !buried(this,i) && F.sees.call(this,i,R); },
    inBody(i,y) { return !buried(this,i) && F.inBody.call(this,i,y); },
    fore(p,x,y,z,i,outside,drop,start=0,end=1) {
      // 雪垄不截弹，继续在同一条弹道上找后面的目标。
      let j=F.fore.call(this,p,x,y,z,i,outside,drop,start,end);
      while (j>=0 && buried(this,j)) {
        start=(this.x[j]+.01-p.x)/(x-p.x);
        if (start>=end) return -1;
        j=F.fore.call(this,p,x,y,z,i,outside,drop,start,end);
      }
      return j;
    },
    ignite(i,d,sp,by,who,g) {
      if (this.kd[i]===20) shatter(this,i);
      else if (buried(this,i)) emerge(this,i);
      return F.ignite.call(this,i,d,sp,by,who,g);
    },
    headshot(i,d,c,ix,iy) {
      if (buried(this,i) || this.kd[i]===20 && this.bt[i]<0) return false;
      return F.headshot.call(this,i,d,c,ix,iy);
    },
    sever(i,d,c) {
      if (buried(this,i) || this.kd[i]===20 && this.bt[i]<0 && this.hp[i]>0) return;
      F.sever.call(this,i,d,c);
    },
    hurt(i,d,c,ix,iy,hit,incoming,height) {
      if (!this.st[i]) {
        const k=this.kd[i], v=this.vr[i];
        const direct=!hit && (c==='aa'||c==='ig'||c==='tank'||c==='navy');
        const boom=!direct && (hit || blast.has(c));
        if (k===20) {
          this.et[i]=this.t;
          if (this.bt[i]<0) {
            const shell=-this.bt[i];
            if (c==='fire') shatter(this,i);
            else if (boom || direct || bullet.has(c)) {
              if (d*(boom ? 2 : 1)>=shell) shatter(this,i);
              else this.bt[i]+=d*(boom ? 2 : 1);
              d*=boom ? 1.5 : .3;
            }
          }
        } else if (buried(this,i)) {
          if (c==='mine' || c==='fire' || c==='shock') emerge(this,i);
          if (boom) {
            // 攀爬者原有的爆炸减免在 Fire.hurt 里，雪层的三成只算一遍。
            if (!this.raw) d/=(c==='gren' ? .5 : blast.has(c) ? .225 : .45);
            d*=.3;
          } else if (c!=='fire' && c!=='shock' && c!=='flood' && c!=='sun') return false;
        } else if (k===22 && (c==='laser' || c==='beam' || this.wp==='laser')) d*=.4;
        if (v===118 && c==='flood') {
          const b=this.bossOf(i)||this.mobOf(i);
          if (b && b.wave!==this.floodN) {
            b.wave=this.floodN; b.exposed=6; b.recoil=.62;
            this.emit('washgate',point(this,i));
          }
          return false;
        }
        if (v>=116 && v<=118 && !this.raw && !this.ap && !blast.has(c) && (bullet.has(c)||direct||c==='fire'||c==='laser')) d/=.3;
        if (v===116 && boom && !blast.has(c)) d*=1.5;
        if (v===118 && direct) {
          const b=this.bossOf(i)||this.mobOf(i);
          if (b && !this.gateOpen(b)) d*=.12;
        }
      }
      return F.hurt.call(this,i,d,c,ix,iy,hit,incoming,height);
    },
  };
}

const DamFoes={
  damSnow() { return this.wx.snow>.03 || snowing(this); },
  damVariant(i,k) {
    if (k===20) { this.bt[i]=-this.mhp[i]*.92; this.et[i]=this.t; }
    else if (k===21) {
      let n=0;
      for (let j=0;j<this.n;j++) if (this.kd[j]===21 && !this.st[j] && ++n>12) return false;
      // 地下用运动学位移。暂时没有可击飞的身体，近炸也必须走 hurt 的减伤结算。
      this.dn[i]=0; this.im[i]=0;
    } else if (k===22) this.et[i]=0;
    return true;
  },
  iceBreak(i) { shatter(this,i); },
  iceStep(i) {
    if (this.burn[i]>0) { shatter(this,i); this.et[i]=this.t; }
    else if (!this.bt[i] && this.t-this.et[i]>=6 && snowing(this)) this.bt[i]=-this.mhp[i]*.43;
  },
  damElite(i,dt) {
    if (this.st[i]) return;
    if (this.kd[i]===21) {
      if (!this.dn[i]) {
        const x=this.x[i];
        if (x<=110 || this.fslots.some(q=>q.type==='trench' && q.on>.5 && Math.abs(q.x-x)<22)) emerge(this,i);
      }
      return;
    }
    if (this.x[i]>32 || this.tp[i] || this.fl[i]>0 || this.tum[i]>0 || this.y[i]>this.wallH) return;
    this.batter(.009*dt);
    if ((this.bt[i]+=dt)>=0) {
      this.bt[i]=-2.8;
      this.drainUntil=this.t+4;
      this.emit('drain',point(this,i));
    }
  },
  damInitBoss(b,mhp) {
    b.mhp=mhp;
    if (b.k===16) { b.layers=0; b.size=1; }
    if (b.k===18) b.exposed=0;
  },
  gateOpen(b) { return b.ch || b.sta>0 || b.exposed>0; },
  damTick(i,b,dt) {
    if (b.k===16) {
      while (b.layers<9 && this.hp[i]<=b.mhp*(9-b.layers)/10) {
        b.layers++; b.size=1-.036*b.layers;
        const x=this.x[i],z=this.z[i];
        for (let a=0;a<[12,6,3][b.tr||0] && this.n<this.capN-20;a++) {
          const j=this.add(0,Math.max(14,x-rr(31,84)*b.size),clamp((z*LANES+rr(-3,3))|0,0,LANES-1));
          if (j<0) break;
          this.kdSet(j,20); this.ay[j]=this.y[j]=rr(40,143)*b.size;
          this.vx[j]=-rr(80,175); this.vy[j]=rr(18,97); this.fl[j]=.23;
        }
        this.emit('calve',{x,y:112*b.size,z,id:b.id});
      }
      if (this.x[i]<126 && !this.bossBusy(b)) this.batter([.026,.016,.011][b.tr||0]*dt);
    }
    if (b.exposed>0) b.exposed=Math.max(0,b.exposed-dt);
    if (b.recoil>0) {
      this.x[i]+=dt*166*b.recoil; this.vx[i]=0; b.recoil-=dt;
    }
    if (b.surge>0) b.surge-=dt;
  },
  damDamage(b,d,c) {
    if (b.k===16) return d*(c==='fire' ? 2.4 : blast.has(c) ? 1.5 : 1);
    if (b.k===18 && !this.gateOpen(b) && (bullet.has(c)||c==='laser'||c==='beam')) return d*.12;
    return d;
  },
  damAttack(i,b,dt) {
    if (b.k!==17 || (b.cd2=(b.cd2??2.1)-dt)>0) return;
    b.cd2=5.3*this.bossQ2(i);
    const z=this.cutZ=rr(.1,.9), d=[3.6,2.7,1.9][b.tr||0];
    this.cutUntil=this.t+d;
    for (const q of this.slots) if (circuit(q)==='laser' && outage(this,q.z)) pin(q,d);
    this.emit('whip',{...point(this,i),target:z});
  },
  damBig(i,b,p) {
    if (b.k===16) {
      b.surge=.56;
      this.bossSlam(p.z,4+b.ph,18,34,.16);
      this.emit('calve',{...p,y:42,id:b.id});
    } else if (b.k===17) {
      this.blackout=this.t+4.5;
      for (const q of [...this.slots,this.my]) {
        if (circuit(q)) pin(q,4.5);
        else if (q.r && q.row==='front') pin(q,2.8);
      }
      this.emit('arcsweep',{...p,id:b.id});
    } else {
      b.surge=1.2;
      this.batter(.19); this.frontHit(p.z,99,22,38,2.1,3.4);
      this.emit('slurry',{...p,id:b.id});
    }
  },
};
