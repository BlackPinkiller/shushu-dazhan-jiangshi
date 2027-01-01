// 固定模拟步更新。绘制只读同一份四边形，影子、遮光、正片没有各自的时钟。
// 关节坐标向左为前，向上为正。图块 c 是相对转轴的中心，j 是下一个转轴。
import { DT, RK, SHX, SHY, WD } from './base.js';

import { damPose, damOmen } from './boss5.js';
import { portPose, portOmen } from './boss4.js';
const names = ['butch','giant','iron','brood','king','tower','digm','hurl','wail','lord','furn','magn','cast','haul','whale','ghost'];
names[16]='glac'; names[17]='pylon'; names[18]='deep';
const { sin, cos, atan2, acos, hypot, PI, abs, min, max } = Math;
const sat = x => max(0,min(1,x)), mix = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const ramp = (a,b,x) => ease(sat((x-a)/(b-a)));
const bump = (a,b,c,x) => ramp(a,b,x)*ramp(c,b,x);
const tau = 2*PI;
const EMPTY = {};
const heavyRounds = new Set(['at','aa','ig','mortar','barrage','air','bomb','shell','rocket','art']);
const rockets = new Set(['bazooka','m20sb','law','smaw','carlg','rpg7','rpg29','pf98','pzf100','m202','rpoa','mro','rpom']);
const largeBore = new Set(['flak36','s60','m51','m40rr','ontos','nap12','mt12','sig33','pm38','rt120','m120','cardom','m2_107','amos','pzf100','rpg29','pf98']);
const recoilCurve = t => bump(0,.083,.32,t)-.15*bump(.25,.38,.53,t);
// 触地时间，回弹结束时间，步幅系数，髋高，平时背倾角
const style = {
  glac:[1.07,1.46,.76,49,0], pylon:[1.22,1.59,1.15,106,.065], deep:[1.29,1.65,.94,101,.029],
  furn:[1.06,1.44,.71,56,.03], magn:[1.14,1.53,1.08,91,.05], cast:[1.23,1.61,1.14,105,.018],
  haul:[1.11,1.54,.74,56,.04], whale:[.64,1.65,1,39,0], ghost:[1.38,1.8,1,0,0],
  butch:[.96,1.30,1,81,-.09], giant:[1.28,1.66,1.08,84,.10],
  iron:[1.12,1.51,.96,85,.035], brood:[.88,1.32,.84,76,.09],
  king:[1.05,1.28,1,0,0], tower:[1.32,1.70,1,0,0],
  digm:[.90,1.27,.94,70,.47], hurl:[1.01,1.43,1.1,78,.35],
  wail:[1.33,1.72,.82,81,.13], lord:[1.20,1.61,1.14,86,-.12]
};

// 只在读图时合并一次。离线 r 是像素矩形，游戏中是 UV，动作不需要知道二者的区别。
export function partsOf(boss, boss2, big, extra, rect, mill={}) {
  const all = { giant:{...big} };
  for (let n=0;n<names.length;n++) {
    const k=names[n]; if (!k) continue;
    if (k!=='giant') all[k]= k==='king' ? {} : {...(n<4 ? boss[k] : n<10 ? boss2[k] : mill[k])};
    for (const key in all[k]) all[k][key].page = n===1 ? 0 : n<4 ? 1 : n<10 ? 2 : 4;
  }
  for (const key in extra.parts) {
    const [k,p]=key.split('.'), b=extra.parts[key];
    all[k][p]={...b,page:3,r:rect(b)};
  }
  for (const k in all) for (const p in all[k]) {
    const b=all[k][p];
    b.key=p; b.ground=extra.ground[k+'.'+p]||b.ground;
  }
  return all;
}

function depth(b,a,sx=1,sy=1) {
  const f=b.ground, x=sin(a)*sx, y=cos(a)*sy;
  const t=((sx===sy ? a : atan2(x,y))*32/PI+128)%64, i=t|0;
  return .1*mix(f[i],f[(i+1)&63],t-i)*(sx===sy ? sx : hypot(x,y));
}

const foot = (x,side) => ({ x, start:x, target:x, side, u:1, h:0, a:0, roll:0,
  lift:0, stride:0, swing:false, fix:0, loaded:true, kneeX:0, kneeY:0, pin:x, duration:0 });
const quad = () => ({b:null,x:0,y:0,w:0,h:0,a:0,light:1,alpha:1,tag:'',floor:0});
const legNames = [['th0','shin0','foot0'],['th1','shin1','foot1']];
const feathers = ['feather0','feather1','feather2','feather3','feather4','feather5','feather6'];
const tiers = ['s0','s1','s2','s3'];

class Pose {
  constructor(id,k,B,x,scale,seed) {
    this.id=id; this.k=k; this.B=B; this.style=style[k]; this.seed=seed;
    this.mill=k==='furn'||k==='magn'||k==='cast';
    this.dam=k==='glac'||k==='pylon'||k==='deep';
    this.port=k==='haul'||k==='whale'||k==='ghost';
    if (this.mill) this.open=this.pull=this.peel=this.heat=0;
    this.x=x; this.y=0; this.z=0; this.scale=scale; this.t=0; this.age=0;
    this.clock=-1; this.index=-1; this.flip=false; this.alpha=1; this.count=0;
    this.quads=Array.from({length:40},quad);
    this.pos=Object.create(null); this.vel=Object.create(null);
    this.feet=[foot(x-scale*17,0),foot(x+scale*17,1)];
    this.next=1; this.last=0; this.travel=0; this.speed=0; this.stop=0;
    this.reach=0; this.stepAge=5; this.roar=0; this.stagger=0; this.fall=0;
    this.after=10; this.left=10; this.before=10; this.action=''; this.lastAction='';
    this.heavy=0; this.shock=0; this.sinceHit=1; this.pulseAge=1; this.echoAge=1; this.echo=0; this.shake=0; this.zone=''; this.toss=false;
    this.drag=0; this.blink=0; this.flap=0; this.dive=0; this.shed=0;
    this.drops=Object.create(null); this.impact=false; this.ground=0; this.tilt=0;
    this.small=k==='butch'||k==='wail'; this.crawl=0; this.buried=0; this.bare=false; this.turn=1; this.dead=false;
  }
  // 半隐式弹簧，关节用绝对角度，故头、前臂和悬挂物能滞后于躯干。
  spring(key,to,w=21,d=.82) {
    const p=this.pos,v=this.vel;
    if (p[key]===undefined) { v[key]=0; return p[key]=to; }
    const a=p[key]; let u=v[key]+((to-a)*w-2*d*v[key])*w*DT;
    if (abs(u)>7.4 && key!=='hipY' && key!=='hipX' && key!=='kick' && key!=='soar' && key!=='belly') u=Math.sign(u)*7.4;
    v[key]=u;
    return p[key]=a+u*DT;
  }
  // 最后一段沿加速曲线消掉与接触姿势之间的误差。把解写回弹簧，
  // 在抡到一半失去目标时仍保留当下位置和速度，不再读取已取消的招式。
  motor(key,to,end,w=21,d=.82) {
    if (!this.drive) return this.spring(key,to,w,d);
    const p=this.pos,v=this.vel, a=p[key]===undefined ? to : p[key];
    const next=mix(a,end,this.drive);
    v[key]=this.drive===1 ? 0 : (next-a)/DT;
    return p[key]=next;
  }
  put(b,x,y,a,sx=1,sy=sx,tag=b.key,light=1,alpha=1) {
    const q=this.quads[this.count++], c=cos(a), s=sin(a);
    const u=b.c[0]*sx, v=b.c[1]*sy;
    q.detached=false; q.b=b; q.tag=tag; q.x=x+c*u-s*v; q.y=y+s*u+c*v; q.a=a;
    q.w=b.w*sx; q.h=b.h*sy; q.light=light; q.alpha=alpha;
    q.floor=this.dead||this.crawl||this.k==='tower'||b===this.B.lamp||b===this.B.hook ? q.y-depth(b,a,sx,sy) : 0;
    const plate=this.k==='magn' && this.B['plate'+tag];
    if (plate) {
      const n=(tag[0]==='u' ? 2 : tag[0]==='f' ? 1 : 0), dir=tag.endsWith('1') ? -1 : 1;
      const f=this.peel, r=this.pull, t=f*(1-r), shake=r*(1-r)*sin(this.t*39+n)*13;
      const rot=mix(a,dir*(1.2+n*.8),t)+.09*shake;
      const p=this.put(plate,x,y,rot,sx,sy);
      p.x=mix(p.x,dir*(42+n*26),t)+shake;
      p.y=mix(p.y,depth(plate,rot,sx,sy),t)+f*(30*r*(1-r)+shake)+45*f*(1-f);
      p.detached=t>.5;
    }
    return q;
  }
  // 同帧的直击、爆炸和破片只取最强的一次。幅度是躯干偏转角，独立于出招弹簧。
  hit(d,c,dir,zone,weapon) {
    if (this.dead || !(d>0)) return;
    if (this.k==='king' && !this.shed) this.shed=1;
    if (heavyRounds.has(c) || rockets.has(weapon)) {
      const strength=Math.sqrt(sat(d/.05));
      const angle=max(6+10.8*strength,largeBore.has(weapon)||c==='barrage' ? 12.6 : 0);
      if (angle>abs(this.heavy)) this.heavy=dir*angle;
    } else {
      this.zone=zone;
      this.shake=dir*min(.052,.018+.16*Math.sqrt(d));
      this.blink=1;
    }
  }
  recoil() {
    if (this.heavy) {
      const a=this.heavy*PI/180;
      if (this.sinceHit>=.5-DT*.5) {
        this.shock=a; this.pulseAge=0; this.echo=0;
        if (abs(this.heavy)>=12 && this.k!=='king') {
          this.chips=1; this.chipDir=Math.sign(a);
          this.chipX=this.hx||0; this.chipY=this.k==='tower' ? 184 : (this.hy||80)+68;
        }
      } else if (this.pulseAge>.14 && this.echoAge>.18) {
        this.echo=a*(.08+.27*ramp(.06,.5,this.sinceHit)); this.echoAge=0;
      }
      this.sinceHit=0; this.heavy=0;
    }
    if (this.blink) {
      const n='tap'+this.zone;
      this.vel[n]=(this.vel[n]||0)*.24+this.shake*55; this.blink=0;
    }
    this.sinceHit+=DT; this.pulseAge+=DT; this.echoAge+=DT;
    const t=this.pulseAge, a=this.shock;
    this.recoilA=-a*recoilCurve(t)-this.echo*recoilCurve(this.echoAge);
    this.kick=-this.recoilA*44;
    this.buckle=abs(a)*47*bump(.025,.127,.37,t);
    this.whip=-a*1.44*recoilCurve(t-.038);
    this.tapHead=this.spring('taphead',0,32,.42);
    this.tapArm=this.spring('taparm',0,32,.42);
    this.tapLeg=this.spring('tapleg',0,32,.42);
    this.tapBody=this.spring('tapbody',0,32,.42);
  }
  debris() {
    const h=this.chips*DT;
    for (let i=0;i<3;i++) {
      // 同一侧飞出，轻片高抛，重片先落。只用已有碎肢、甲板和轮毂。
      const x=this.chipX+this.chipDir*((i===0 ? 257 : i===1 ? 184 : 346)*h*(1-.26*h)-4);
      const y=this.chipY+(i===0 ? 21+186*h : i===1 ? 8-38*h : -14+83*h)-575*h*h;
      const size=i===1 ? .42 : i ? .22 : .31;
      const metal=this.k==='iron'||this.k==='tower';
      const b=metal ? (i===1 ? this.armor.disc : this.armor.plate) : i ? this.base.foot0 : this.base.foot1;
      if (y>4) this.put(b,x,y,i+h*(i===1 ? 5 : i ? -11 : -7),size,size,'chip'+i,1,ramp(4,30,y));
    }
    this.chips=h>.83 ? 0 : this.chips+1;
  }
  contact(x,fall=false,y=0) {
    if (this.emit) this.emit('bstep',{x,y,z:this.z,fall,id:this.id});
  }
  beginStep(f,stride,goal,duration,lift) {
    f.start=f.x; f.target=goal; f.stride=stride; f.u=0;
    f.duration=duration; f.lift=lift; f.swing=true; f.loaded=false;
    this.next=1-f.side; this.travel=0;
  }
  walk(dx,blocked) {
    const k=this.k, feet=this.feet, sc=this.scale, vel=abs(dx)/sc/DT;
    const run=vel>1.1 && !blocked;
    this.speed+=.16*((run ? vel : 0)-this.speed);
    this.stop=run ? 0 : this.stop+DT; this.stepAge+=DT;
    const v=min(1,this.speed/78), stride=(29+22*v)*this.style[2]*(this.small ? 1 : 1.5);
    this.travel+=abs(dx)/sc;
    let f=feet[0].swing ? feet[0] : feet[1].swing ? feet[1] : null;
    const sign=dx>0 ? 1 : -1;
    if (!f) {
      const a=feet[0], b=feet[1], rear=sign*(a.x-b.x)<0 ? a : b;
      const stag=this.stagger;
      if (stag && this.trip<2 && stag>.08+this.trip*.31) {
        const s=feet[this.trip ? 0 : 1]; this.trip++;
        this.beginStep(s,0,this.x+sc*(s.side ? 32 : -9),.26,12); f=s;
      } else if (run && (this.travel>stride*.14 || abs(rear.x-this.x)>sc*stride*.64)) {
        f=rear;
        const drag=k==='giant' && f.side;
        const span=stride*(drag ? .86 : 1);
        this.beginStep(f,span,this.x+sign*sc*span*1.39,0,drag ? 5 : (this.small ? 12 : k==='iron' ? 13 : 19)+v*6);
      } else if (!stag && this.stop>.07 && !this.dead && !this.crawl) {
        // 一次只收一只脚，保留前后错开的站姿。遇到堵路，迈出去的脚先落地。
        const front=a.x<b.x ? a : b, back=front===a ? b : a;
        const gap=k==='lord' ? 23 : k==='brood' ? 25 : 18;
        const da=abs(front.x-this.x+gap*sc), db=abs(back.x-this.x-gap*sc);
        if (max(da,db)>6*sc) {
          f=da>db ? front : back;
          this.beginStep(f,0,this.x+(f===front ? -gap : gap)*sc,.28,7);
        }
      }
    }
    if (f) {
      let du=f.duration ? DT/f.duration : abs(dx)/sc/(f.stride*(k==='wail' ? .62 : .86));
      if (!f.duration && !run) {
        if (!f.fix) {
          const other=feet[1-f.side], side=other.x>this.x ? -1 : 1;
          f.target=mix(this.x+side*19*sc,f.target,ramp(.52,.95,f.u)); f.fix=1;
        }
        du=max(du,DT*2.65);
      }
      if (!f.duration && run && f.u<.78) {
        const end=this.x+sign*sc*f.stride*(.54+(1-f.u)*(k==='wail' ? .62 : .86));
        f.target+=sat(.16+du)*(end-f.target); f.fix=0;
      }
      const t=f.u=min(1,f.u+du), u=ramp(.12,.98,t);
      f.x=mix(f.start,f.target,u);
      f.h=f.lift*bump(.11,.53,1,t);
      f.a=.24*bump(0,.26,.65,t)-.177*ramp(.54,.89,t);
      if (t===1) {
        f.swing=false; f.loaded=true; f.fix=0; f.roll=0; f.pin=f.x;
        this.stepAge=0; this.last=f.side;
        if (!this.crawl && !this.dead && !this.hidden) this.contact(f.x+sc*10);
      }
    }
    for (let i=0;i<2;i++) {
      const a=feet[i];
      if (!a.swing) { a.roll+=DT; a.a*=1-ramp(0,.135,a.roll); }
    }
    this.walking=this.spring('walking',run||f ? 1 : 0,13);
    this.phase=(feet[0].x-feet[1].x)/sc/max(26,stride)*this.walking;
    this.lift=f ? f.h/14 : 0;
  }
  timing(o,es,et,x,bird) {
    const k=this.k,ch=o.ch;
    let rem=10, action='', lead=.43, span=.85;
    this.roar=o.roar>0 ? (!this.roar||o.roar>this.prevRoar+.1 ? DT : this.roar+DT) : 0;
    this.prevRoar=o.roar;
    if (o.sta>0 && !this.stagger) this.trip=0;
    this.stagger=o.sta>0 ? this.stagger+DT : 0;
    const busy=this.roar||this.stagger||this.dead;
    if (!busy) {
      if (ch) { rem=ch.T-ch.t; action='big'; span=ch.T; this.far=ch.far; }
      else if (bird) {
        if (bird.st===2 && bird.tgt) {
          const s=bird.tgt;
          rem=max(0,(hypot(bird.x-s.x-10,bird.y-this.wallH-s.y-44)-26)/max(160,hypot(bird.vx,bird.vy)));
          action='dive'; lead=.24;
        } else if (bird.st===1 && bird.cd<.75) { rem=bird.cd; action='drop'; }
      } else if (o.claw<=.5 && x<125) {
        rem=o.claw; span=.5; lead=.286; action='claw';
      } else if (es===1) {
        const butch=k==='butch', brood=k==='brood';
        rem=et-(butch ? .72 : brood ? .7 : .95);
        span=butch ? .78 : brood ? .7 : .95; lead=.353; action='hand';
        this.far=butch && x>130;
      } else if (o.rush && x<180) {
        rem=max(0,(x-110)/max(35,this.speed*this.scale)); action='ram'; lead=.23;
      } else if ((k==='tower'&&x<420 || k==='hurl'&&x<900 || k==='wail'&&x<700 || k==='lord' || k==='digm'&&o.hide) && o.cd2<1.35) {
        span=k==='hurl' ? 1.35 : .95; rem=o.cd2; action='cast';
      }
    }
    this.after+=DT;
    const released=this.action && this.left>=0 && this.left<.12 &&
      (action!==this.action || rem>this.left+.2 || rem<0);
    const hit=o.hitT>0 && o.hitT>(this.prevHit||0)+.1;
    this.prevHit=o.hitT;
    if (!busy && (released || hit)) {
      this.after=0; this.lastAction=this.action || 'claw'; this.big=this.lastAction==='big';
    }
    if (busy) this.after=10;
    this.before=this.left; this.left=rem; this.action=rem<0 ? '' : action;
    this.strike=this.after===0;
    const hold=this.after<DT*2.9, swing=action && rem>=0 && rem<lead;
    const t=sat(1-max(DT,rem)/lead), p=sat(t-DT/lead);
    const accel=x=>x*x*(2-x);
    this.drive=hold ? 1 : swing ? sat((accel(t)-accel(p))/max(.0001,1-accel(p))) : 0;
    this.follow=ramp(.016,.044,this.after)*ramp(.72,.13,this.after);
    this.overrun=bump(.04,.135,.32,this.after);
    this.up=action && rem>0 ? ramp(0,span-lead,span-rem) : 0;
    this.wind=action && rem>0 ? bump(0,min(.14,span*.18),min(.4,span*.58),span-rem) : 0;
    this.power=ch ? sat(ch.t/ch.T) : 0;
    this.roarOpen=this.roar ? ramp(.29,.69,this.roar)*ramp(0,.5,o.roar) : 0;
    this.inhale=this.roar ? bump(0,.23,.52,this.roar) : 0;
    this.reel=bump(0,.12,.57,this.stagger);
    this.pant=ramp(.19,.65,this.stagger)*ramp(0,.93,o.sta||0);
    this.shiver=sin(this.t*41)*.039*this.power**3+this.roarOpen*.024*sin(this.t*34);
    this.shakeHead=this.stagger ? .19*sin(o.sta*20)*bump(.05,.41,1.12,o.sta) : 0;
  }

  // IK 钉住的是世界坐标。蹬地绕脚尖，落地绕后跟，支撑期间不重新选脚。
  leg(i) {
    const f=this.feet[i], names=legNames[i], B=this.B, th=B[names[0]], sh=B[names[1]], shoe=B[names[2]];
    const a=f.a, c=cos(a), s=sin(a), tip=a>0 ? (this.small ? -25 : -14) : 11;
    const x=(f.x-this.x)/this.scale+tip*(1-c)+s*shoe.j[1];
    const y=f.h+depth(shoe,a)-s*shoe.c[0]-c*shoe.c[1];
    const u=this.hx+th.p[0], v=this.hy+th.p[1]-(this.mill || this.dam || this.port ? B.body.p[1] : 88);
    const dx=x-u, dy=v-y, l=hypot(...th.j), m=hypot(...sh.j);
    const dist=max(abs(l-m)+.01,hypot(dx,dy)), d=min(l+m-.12,dist);
    const dir=atan2(dx,dy);
    const t=dir-acos((l*l+d*d-m*m)/(2*l*d))-atan2(th.j[0],-th.j[1]);
    const h=dir+acos((m*m+d*d-l*l)/(2*m*d))-atan2(sh.j[0],-sh.j[1]);
    const back=this.k==='iron' ? this.fold : 0, folded=max(this.crawl,this.fold), forward=back ? this.crawl : folded;
    const ta=mix(mix(t,i ? .91 : 1.85,forward),i ? -2.24 : -1.38,back);
    const sa=mix(mix(h,i ? 1.04 : 1.28,forward),i ? -1.56 : -1.30,back), fa=mix(mix(a,.73,forward),-.73,back);
    const scale=mix(dist/d,1,folded);
    f.kneeX=u+scale*(cos(ta)*th.j[0]-sin(ta)*th.j[1]);
    f.kneeY=v+scale*(sin(ta)*th.j[0]+cos(ta)*th.j[1]);
    const ax=f.kneeX+scale*(cos(sa)*sh.j[0]-sin(sa)*sh.j[1]);
    const ay=f.kneeY+scale*(sin(sa)*sh.j[0]+cos(sa)*sh.j[1]);
    const shin=this.put(sh,f.kneeX,f.kneeY,sa+(i ? 0 : this.tapLeg),scale);
    this.put(shoe,folded ? ax : x,folded ? ay : y,fa);
    const thigh=this.put(th,u,v,ta,scale);
    if (!this.small && !folded) {
      // 膝上垂下的尸块有时比脚还低。蹲下时向重叠区收，脚掌不挪动。
      const sy=this.dam ? scale : 1;
      const tuck=max(0,depth(sh,shin.a,scale,sy)-shin.y,depth(th,ta,scale,sy)-thigh.y);
      shin.y+=tuck; thigh.y+=tuck;
    }
  }
  // 道具脱手的起点是上一帧的实际握点。落地后沿实际轮廓支撑，不跟着手回去。
  loose(key,b,x,y,a,t,duration,landingX,angle,lift=0,size=1) {
    if (t<=0) return this.put(b,x,y,a,size);
    const p=this.drops[key] || (this.drops[key]={x,y,a});
    const u=sat(t/duration), v=ramp(0,1,u);
    const ang=mix(p.a,angle,v), q=this.put(b,mix(p.x,landingX,1-(1-u)**2),p.y,ang,size);
    const base=q.y-q.floor;
    q.y=max(base,mix(q.y,base,u*u)+lift*4*u*(1-u))+5*bump(duration,duration+.06,duration+.18,t);
    q.floor=q.y-base;
    return q;
  }
  arm(i) {
    const B=this.B,k=this.k, a=i ? B.ua1 : B.ua0, b=i ? B.fa1 : B.fa0;
    const c=cos(this.lean), s=sin(this.lean), px=a.p[0]-B.body.p[0], py=(a.p[1]-B.body.p[1])*this.chest;
    const x=this.hx+c*px-s*py, y=this.hy+s*px+c*py;
    const left=k==='butch', dig=k==='digm', wail=k==='wail', lord=k==='lord', hurl=k==='hurl';
    const heavy=k==='iron', rear=i ? -1 : 1, walk=this.phase*rear;
    const swing=walk*(heavy ? .17 : left&&!i ? .07 : this.small ? .28 : .41)+.033*sin(this.t*2.9+i);
    const jolt=this.small ? 0 : .19*recoilCurve(this.stepAge-.042);
    const u=this.up, r=this.roarOpen, strike=this.follow, t=this.fall;
    let A=(hurl ? (i ? .32 : .46) : wail ? .45 : left ? (i ? .34 : .68) : lord ? -.05 : .28)+swing;
    let F=(hurl ? (i ? .19 : .78) : wail ? .39 : left ? (i ? .4 : -1.19) : lord ? .07 : .22)+swing*.68;
    if (dig) {
      // 斗齿撑地，靠肩膀越过支点。小臂角度由肘高和斗齿轮廓反解。
      A=(i ? .74 : 1.07)-walk*.31; F=i ? .15 : .98;
    }
    if (this.mill || this.dam) { A=swing*.55+(i ? -.22 : .13); F=swing*.68+(i ? -.48 : .32); }
    A+=jolt+this.lean*.27+.12*this.pant+.3*this.inhale+.23*this.wind+.18*this.reel;
    F+=1.32*jolt+this.lean*.14+.21*this.pant+.15*this.wind-.46*this.reel;
    const toss=hurl || (left && this.far);
    const raise=sat(u+r*.82), raisedA=k==='cast' ? (i ? -2.17 : -2.94) : (i ? -1.51 : -1.30);
    const raisedF=k==='cast' ? (i ? -2.58 : -3.18) : (i ? -2.08 : -1.91);
    const low=this.crawl, crawl=sin(this.t*3)*rear;
    A=mix(A,raisedA+.12*rear+this.shiver,raise);
    F=mix(F,raisedF+.09*rear+this.shiver,raise);
    if (k==='deep' && this.action==='big') {
      A=mix(A,i ? -.67 : .48,raise); F=mix(F,i ? -.36 : .56,raise);
    }
    if (!i && (k==='furn' || k==='magn') && this.action==='big') {
      A=mix(A,k==='furn' ? .48 : .9,raise); F=mix(F,.17,raise);
    }
    A=mix(A,-.22+crawl*.33,low); F=mix(F,-.32+crawl*.42,low);
    let endA=toss ? -.96 : wail ? -1.52 : i ? -.74 : -.54;
    let endF=toss ? -1.15 : wail ? -1.9 : i ? -.94 : -.52;
    if (k==='cast') { endA=-1.44; endF=-1.17; }
    if (this.action==='claw'||this.after<.65&&this.lastAction==='claw') {
      endA=-.51; endF=-.48;
      A=mix(A,raisedA,low*raise); F=mix(F,raisedF,low*raise);
    }
    if (this.far && (k==='giant'||heavy) && (this.action||this.lastAction)==='big') {
      endA=.66; endF=.65;
    }
    if (dig) { endA=.93; endF=i ? .21 : .95; }
    if (left&&!i) { endA=toss ? -.76 : -.3; endF=toss ? -.83 : -.06; }
    A=mix(A,endA+.14*this.overrun,strike); F=mix(F,endF+.18*this.overrun,strike);
    if (this.dead) {
      const cover=wail ? ramp(0,.28,t)*ramp(1.25,.87,t) : 0;
      A=mix(A,i ? .25 : .05,cover); F=mix(F,i ? -2.10 : -1.52,cover);
      if (hurl) { A=mix(A,-1.7,bump(0,.32,.68,t)); F=mix(F,-2.22,bump(0,.32,.68,t)); }
      if (lord && !i) { A=mix(A,.24,ramp(0,.27,t)); F=mix(F,.12,ramp(0,.27,t)); }
      const v=this.collapse;
      A=mix(A,heavy ? (i ? -.62 : -.33) : (i ? -.46 : -.30),v);
      F=mix(F,heavy ? (i ? -1.06 : -.58) : (i ? -1.03 : -.48),v);
    }
    let aa=this.motor(i ? 'farShoulder' : 'shoulder',A,endA,19,.81)+(i ? 0 : this.tapArm);
    let upper=1, grip=0;
    let fa=this.motor(i ? 'farElbow' : 'elbow',F,endF,18,.73);
    if (dig) {
      // 斗齿跟对侧脚共用落点时钟。原图两枚斗齿的最低像素横距分别为 -15.20 和 -5.36。
      const f=this.feet[1-i], turn=i ? .15 : .65;
      const dx=(f.x-this.x)/this.scale-(i ? 68 : 52)+(i ? 5.36 : 15.20)-x;
      const dy=f.h+depth(b,turn)-sin(turn)*b.c[0]-cos(turn)*b.c[1]-y;
      grip=sat(this.spring(i ? 'grip1' : 'grip0',
        this.stagger || this.after<.28 ? 0 : (1-raise)*(1-strike)*(1-ramp(0,.22,t)),13))*(1-this.drive);
      aa=mix(aa,atan2(dx,-dy)-atan2(a.j[0],-a.j[1]),grip);
      upper=mix(1,hypot(dx,dy)/hypot(...a.j),grip);
      fa=mix(fa,turn,grip);
    }
    const ex=x+upper*(cos(aa)*a.j[0]-sin(aa)*a.j[1]), ey=y+upper*(sin(aa)*a.j[0]+cos(aa)*a.j[1]);
    let size=1;
    if (dig || hurl || low>0 || this.dead || i && !this.small) {
      const ground=depth(b,fa)-sin(fa)*b.c[0]-cos(fa)*b.c[1];
      if (dig && this.drive && ground>5 && ey>0) size=mix(1,min(1.65,ey/ground),this.drive);
      if (ground>0 && ey>0) size=min(size,max(.48,ey/ground));
    }
    if (hurl && !low && ey>0) {
      const reach=depth(b,fa)-sin(fa)*b.c[0]-cos(fa)*b.c[1];
      if (reach>20) size=mix(size,min(1.32,max(.6,(ey-5-4*this.lift)/reach)),(1-raise)*(1-strike)*(1-this.drive)*ramp(.22,0,t));
    }
    const wx=ex+(cos(fa)*b.j[0]-sin(fa)*b.j[1])*size, wy=ey+(sin(fa)*b.j[0]+cos(fa)*b.j[1])*size;
    if (i) { this.handX=wx; this.handY=wy; }
    this.put(a,x,y,aa,upper);
    if (!i && left) {
      const x0=wx-9*cos(fa)+sin(fa),y0=wy-9*sin(fa)-cos(fa);
      const w=this.motor('wrist',mix(-1.36+.055*this.phase+.13*recoilCurve(this.stepAge-.035), .34, max(u,r))*(1-strike)+(1.53+.14*this.overrun)*strike,1.53,16,.61);
      const blade=this.loose('blade',B.blade,x0,y0,w,t-.035,.54,-139,1.31);
      if (t>.035) blade.detached=true;
      // 扛刀时让上臂、肩和头遮住刀面。举离肩头后才从头顶转到前面。
      if (blade.a<-.48) {
        for (let j=this.count-1;j>0;j--) this.quads[j]=this.quads[j-1];
        this.quads[0]=blade;
        const a=blade.a, c=cos(a), s=sin(a), offset=B.blade.c;
        const grip=this.put(B.grip,blade.x-c*offset[0]+s*offset[1],blade.y-s*offset[0]-c*offset[1],a);
        grip.detached=blade.detached;
      }
      this.put(B.arm,ex,ey,fa,size);
    } else if (!i && lord) {
      const x0=wx-6*cos(fa)+sin(fa), y0=wy-6*sin(fa)-cos(fa);
      const w=this.motor('pole',.27+.045*this.phase+.12*this.pant-.25*u+.60*strike-.24*ramp(0,.32,t),.73,16,.69);
      const height=depth(B.staff,w)-sin(w)*B.staff.c[0]-cos(w)*B.staff.c[1];
      const sy=min(1.10+.44*ramp(0,.22,t),max(.55,y0/height));
      const flag=this.loose('flag',B.flag,x0,y0,w,t-.57,.65,-199,1.68,18);
      if (t>.57) {
        const q=this.loose('shaft',B.staff,x0,y0,w,t-.57,.45,-78,-1.38,0,sy);
        flag.detached=q.detached=true;
      } else this.put(B.staff,x0,y0,w,1,sy);
      this.put(B.arm,ex,ey,fa,size);
    } else if (i && (left || wail)) {
      const dx=left ? -9 : -8, dy=left ? -8 : -10;
      const ax=wx+cos(fa)*dx-sin(fa)*dy, ay=wy+sin(fa)*dx+cos(fa)*dy;
      const swing=this.spring('pendulum',-.26*fa+.25*walk+this.recoilA*2,10,.27);
      this.put(B.rear,ex,ey,fa,size);
      const q=this.put(left ? B.hook : B.lamp,ax,ay,swing);
      if (q.floor<0 && !this.dead) q.y-=q.floor;
    } else this.put(b,ex,ey,fa,size);
    if (hurl&&!i) {
      const p=(this.handX+wx)/2, h=(this.handY+wy)/2;
      const a=this.spring('car',.08+this.phase*.1+this.shiver,13,.51);
      this.carX=p+2.8*sin(a); this.carY=h+16-2.8*cos(a);
      if (this.dead) {
        const q=this.loose('car',B.car,p,h+14,a,t-.32,.65,-59,-.15,22,.84);
        q.y=max(q.y,mix(h+14,79,ramp(.32,.72,t))-16*this.collapse); q.detached=true;
        q.alpha=max(this.carry||0,ramp(0,.13,t));
      } else {
        const throwing=this.action==='cast'||this.action==='big';
        this.carry=this.strike ? 0 : throwing ? ramp(0,.13,this.up) : max(0,(this.carry||0)-DT*5);
        if (this.carry) this.put(B.car,p,h+16,a,.8,.8,'car',1,this.carry);
      }
    }
  }
  torso() {
    const B=this.B,k=this.k,b=this.lean, t=this.fall, u=this.collapse;
    const c=cos(b),s=sin(b),x=this.hx,y=this.hy;
    const sw=this.spring('dangling',this.phase*.13-.34*b+.14*this.reel+this.recoilA*2,11,.32);
    if (k==='wail') {
      this.put(B.chest,x,y,b,1,this.chest);
      const h=min(1,max(.45,(y+5)/97));
      const gown=this.put(B.gown,x+c*2-s*12,y+s*2+c*12,b*.27+sw*.27+u*1.17,1-.46*u,h+.38*u);
      if (!this.dead) gown.y=max(gown.y,depth(gown.b,gown.a,1,h));
    } else {
      const squeeze=k==='brood' ? 1-.27*bump(.03,.24,.43,t)+.21*bump(.24,.46,.60,t)-.31*u : 1;
      const split=k==='brood' ? ramp(.46,.58,t) : k==='iron' && !this.bare ? ramp(.08,.29,t) : 0;
      if (split>0) this.put(this.base.body,x,y,b,squeeze,this.chest,'core',1,split);
      if (split<1) this.put(B.body,x,y,b,squeeze,this.chest,'body',1,1-split);
      if (k==='furn') {
        // 炉门绕右铰链打开，透视压缩只施加在门上。
        const open=this.spring('hinge',this.dead ? .25 : this.open, this.stagger ? 29 : 14,.61);
        const dx=8*open, dy=1.8*open;
        this.put(B.door,x+dx*c-dy*s,y+dx*s+dy*c,b+.13*open,max(.055,1-open),this.chest);
      }
      if (k==='iron') {
        const plate=this.loose('plate',this.armor.plate,x-29*c-79*s,y-29*s+79*c,b+sw*.23,t-.06,.70,-73,1.28,7);
        const disc=this.loose('disc',this.armor.disc,x-13*c-24*s,y-13*s+24*c,b+sw*.4,t-.16,.63,37,-1.17,14);
        if (this.bare) { plate.alpha=disc.alpha=this.dead ? ramp(0,.18,t) : 0; }
        if (t>.06) plate.detached=true;
        if (t>.16) disc.detached=true;
      }
      if ((k==='iron'&&!this.bare)||k==='hurl') {
        const dy=k==='iron' ? 24 : 39;
        this.put(B.chain,x-10*c-dy*s,y-10*s+dy*c,b+sw*.46);
      }
      if (k==='brood') {
        const j=this.spring('belly',sin(this.t*3.2)*1.8+this.lift*7-11*recoilCurve(this.stepAge-.06)+this.follow*9,13,.39);
        const h=1+.034*sin(this.t*4.4)+.04*this.up;
        for (let i=0;i<2;i++) {
          const p=i ? 1 : -1;
          const q=this.put(i ? B.sac1 : B.sac0,x-33*c-15*s+p*61*u,y-33*s+15*c+j-10*u,b+p*.72*u,squeeze*h,h-.47*u);
          // 破开的两半各自落地，不能把整个尸身垫在空中。
          if (u>0) { q.y-=q.floor*u; q.floor*=1-u; q.detached=true; }
        }
        this.put(B.egg,x-6*c-71*s+sin(this.t*4.6)*3,y-6*s+71*c+j,b+sw,1+.14*sin(this.t*3.3));
      }
    }
    const dx=B.head.p[0]-B.body.p[0], dy=(B.head.p[1]-B.body.p[1])*this.chest;
    const a=this.motor('head',b*.34-.10+.052*sin(this.t*1.7)-.49*this.roarOpen+.21*this.inhale+
      .36*this.pant-.29*this.reel+this.shakeHead-.14*this.up+.32*this.follow+this.shiver+u*b*.49,
      k==='wail' ? -.74 : .19,16,.68)+this.tapHead+this.whip;
    this.put(B.head,x+c*dx-s*dy,y+s*dx+c*dy,a);
  }
  humanoid(o) {
    const k=this.k,t=this.t,f=this.fall,end=this.style[0],w=this.walking;
    const heavy=k==='iron', small=this.small;
    const twitch=k==='wail' ? .075*Math.pow(max(0,sin(t*3.7)),6)*sin(t*23) : 0;
    const breath=sin(t*(this.pant ? 6.1 : k==='iron' ? 1.72 : 2.33));
    const step=bump(0,.077,.31,this.stepAge);
    const sway=sin(t*1.18)*.4+sin(t*.52)*.6;
    const a=this.stagger ? sin(PI*sat(this.stagger/.88)) : 0;
    const kneel=ramp(.12,end*.78,f), fall=ramp(end*(k==='lord' ? .5 : k==='brood' ? .53 : .34),end,f);
    this.collapse=fall;
    this.fold=ramp(end*.37,end,f);
    const sink=(small ? 6 : 15)*step+this.pant*10+this.inhale*8+this.follow*7;
    const side=this.phase*(k==='butch' ? 6 : small ? 3 : heavy ? 5 : k==='giant' ? 8 : 6);
    let lean=this.style[4]+(heavy ? .016 : .036)*sway+.018*breath+side*.018+twitch-.26*this.up+
      .15*this.wind+.24*this.inhale-.23*this.roarOpen-.42*this.reel+this.pant*(.36+.052*breath)+
      (small ? .048 : .091)*step+this.follow*.35+this.shiver+(o.rush ? .27 : 0);
    if (k==='hurl') lean-=.19*this.up;
    if (this.crawl) lean=mix(lean,1.04+.065*sin(t*3)-.25*this.up,this.crawl);
    let x=(1-w)*sway*5+side+14*a+this.up*5-8*this.follow+(k==='wail' ? 5*sin(t*3)*w : 0);
    let h=this.style[3]+breath*(heavy ? .6 : 1.5)+this.lift*(small ? 2.8 : 5.6)-sink;
    if (k==='giant') h-=max(0,this.phase)*5;
    if (this.dead) {
      const sign=heavy ? -1 : 1;
      const drop=k==='giant' ? 31*bump(.13,.54,1.2,f) : k==='wail'||k==='butch' ? 36*kneel : 13*kneel;
      h-=drop; x+=sign*(k==='giant' ? 14*bump(.1,.6,1.2,f) : 0);
      lean=mix(lean,heavy ? -.46 : k==='lord' ? .24 : .34,kneel);
      if (k==='hurl') lean-=.33*bump(.03,.33,.64,f);
      const final=heavy ? -2.06 : k==='brood' ? 1.14 : k==='digm' ? .95 : small ? 1.35 : 1.29;
      lean=mix(lean,final,fall); x=mix(x,-sign*38,fall); h=mix(h,small ? 32 : 42,fall);
    }
    const stop=k==='wail' && (this.after<.65 ? this.lastAction : this.action)!=='claw';
    this.hx=this.motor('hipX',mix(x,0,this.crawl),-9,25)+this.kick;
    this.hy=this.motor('hipY',mix(h,38,this.crawl),this.crawl ? 36 : this.style[3]-8,27)-this.buckle;
    this.lean=this.motor('spine',lean,stop ? -.32 : this.crawl ? 1.12 : k==='digm' ? .62 :
      this.far && (k==='giant'||heavy) ? .85 : .32,25,.79)+this.recoilA+this.tapBody;
    this.chest=this.spring('chest',1+.016*breath+.058*this.roarOpen-(small ? .04 : .084)*step-.04*this.inhale+twitch*.6,18,.53);
    if (this.dam) damPose(this,o,depth);
    else { this.arm(1); this.leg(1); this.leg(0); this.torso(); this.arm(0); }
    if (this.crawl || this.dead) this.land();
    if (k==='digm') {
      this.buried=this.spring('buried',this.hidden ? 1 : .68*fall,16,.92);
      if (this.buried>.001) {
        const v=this.buried;
        for (let n=0;n<this.count;n++) {
          const q=this.quads[n]; const d=depth(q.b,q.a,q.w/q.b.w,q.h/q.b.h);
          const sunk=max(0,v*98-q.y+d);
          q.y=max(d,q.y-v*98);
          q.alpha*=1-ramp(.53,.93,sunk/max(10,q.h));
          q.alpha*=1-ramp(.72,.98,v);
        }
        this.put(this.B.mound,-42,10,0,1.35,1+v*.28+.05*sin(t*17),'mound',1,sat(v*3));
      }
    }
    this.toss=k==='butch'&&this.far&&this.up>.04&&!this.dead&&this.after>.5;
  }
  land() {
    let floor=1e6;
    for (let i=0;i<this.count;i++) {
      const q=this.quads[i]; if (!q.detached && q.alpha>.02) floor=min(floor,q.floor);
    }
    const y=-floor+this.bounce;
    // 先以最低的肢体接地，随后胸腹、肩和髋各自吃住重量。压缩沿躯干短轴，
    // 横向摊开的幅度在撞地时最大，回弹后留一部分。掉落的武器有自己的支点。
    const soft=this.k==='giant'||this.k==='hurl';
    const u=this.dead ? ramp(.62,1,this.collapse) : 0;
    const press=soft ? u*(.18+.10*bump(-.11,0,.19,this.fall-this.style[0])) : 0;
    for (let i=0;i<this.count;i++) {
      const q=this.quads[i]; if (q.detached) continue;
      q.y+=y;
      if (!u) continue;
      if (press) {
        const c=cos(q.a), horizontal=c*c;
        q.x+=(q.x+79)*press*.46;
        q.w*=1+press*(1.59*horizontal-1);
        q.h*=1+press*(.59-1.59*horizontal);
      }
      const floor=depth(q.b,q.a,q.w/q.b.w,q.h/q.b.h);
      const loose=q.b===this.B.chain||q.b===this.B.egg||q.b===this.B.hook;
      const offset=loose ? max(0,q.y-floor-this.bounce)*(1-press) : 0;
      q.y=mix(q.y,floor+this.bounce+offset,u*(this.k==='butch' ? .24 : 1));
    }
  }

  tower() {
    let x=0,y=0,prev=0;
    const u=this.up, t=this.t;
    for (let i=0;i<4;i++) {
      const b=this.B[tiers[i]],w=i/3;
      const slam=.09+.53*w;
      const sway=sin(t*1.34-i*.53)*(.017+.038*w)+sin(t*2.5-i*.7)*.014;
      const wish=sway+.033*this.phase+(i===0 ? this.tapLeg : i===1 ? this.tapBody : i===2 ? this.tapArm : this.tapHead)+
        this.shiver*(.45+w)+(.04+.15*w)*this.wind-(.06+.35*w)*u+slam*this.follow+.28*this.pant-.18*this.reel-.12*this.roarOpen;
      const drop=ramp(.035+i*.285,.40+i*.295,this.fall);
      const baseAngle=this.motor(tiers[i],mix(wish+prev*.29,i===3 ? 1.36 : i%2 ? .32 : -.16,drop),slam,24-i*3.4,.64);
      const a=baseAngle+this.recoilA*(.18+.82*w);
      const sy=1-(i===3 ? .23 : .56)*drop-this.buckle*.003;
      const q=this.put(b,x,y,a,1,sy);
      // 每截沿前一截的顶点下落。先落定的各自按轮廓支撑，余下几截还保持连接。
      q.x=mix(q.x,i===3 ? -79 : i===2 ? 53 : i ? -28 : 7,drop);
      q.y-=q.floor*(i ? drop : 1);
      const h=(b.j[1]-b.c[1])*sy;
      x=q.x-cos(a)*b.c[0]-sin(a)*h;
      y=q.y-sin(a)*b.c[0]+cos(a)*h;
      prev=baseAngle;
    }
    if (this.dead) {
      let floor=1e5;
      for (let n=0;n<4;n++) {
        const q=this.quads[n];
        floor=min(floor,q.y-depth(q.b,q.a,q.w/q.b.w,q.h/q.b.h));
      }
      for (let n=0;n<4;n++) this.quads[n].y+=this.bounce-floor;
    }
  }
  wing(i,x,y,pitch,flap,fold,brake) {
    const B=this.B, near=!i, size=near ? 1 : .89, l=near ? 1 : .62;
    const broken=i ? ramp(0,.38,this.fall) : ramp(.28,.93,this.fall)*.42;
    const spread=i ? .43 : 0;
    pitch+=this.recoilA*(near ? 1.56 : -.73);
    const a=this.spring(i ? 'upper1' : 'upper0',mix(-.94+flap*.97+brake*.91+spread,-1.22,fold)-broken*1.05,28,.76)+pitch;
    const v=this.spring(i ? 'fore1' : 'fore0',mix(-1.50+flap*1.4+brake*1.17+spread,-2.2,fold)-broken*1.25,23,.74)+pitch;
    const ex=x+(cos(a)*B.upper.j[0]-sin(a)*B.upper.j[1])*size;
    const ey=y+(sin(a)*B.upper.j[0]+cos(a)*B.upper.j[1])*size;
    const tx=(cos(v)*B.fore.j[0]-sin(v)*B.fore.j[1])*size;
    const ty=(sin(v)*B.fore.j[0]+cos(v)*B.fore.j[1])*size;
    const fan=mix(-1.18+flap*1.26+brake*.91+spread,-1.10,fold)-broken*.83;
    for (let j=6;j>=0;j--) {
      const u=j/6, name=feathers[j], tag=near ? name : 'back'+name;
      const f=this.spring(tag,fan+(u-.4)*(.13+.66*fold)+this.tapArm,24-j*1.57,.63);
      const sc=size*(1-.49*fold-.23*broken);
      this.put(B[name],ex+tx*(1-u),ey+ty*(1-u),pitch+f,sc,sc,tag,l);
    }
    this.put(B.fore,ex,ey,v,size,size,near ? 'fore' : 'farFore',l);
    this.put(B.upper,x,y,a,size,size,near ? 'upper' : 'farUpper',l);
  }
  king(b) {
    const B=this.B, d=b.st===2, dying=this.dead;
    this.flap=(this.flap+DT*(d ? 1.51 : 1.10))%1;
    const u=this.flap, glide=b.st===1 && !this.roar && !this.stagger;
    const beats=this.spring('beats',glide && this.t%5.4>1.81 ? .035 : 1,13);
    const recovery=abs(this.shock)*3.1*bump(.14,.33,.64,this.pulseAge);
    const flap=(u<.345 ? 1-2*ease(u/.345) : 2*ease((u-.345)/.655)-1)*beats*(1-ramp(0,.62,this.fall))-recovery;
    const dive=this.spring('dive',d ? 1 : 0,20);
    const brake=this.motor('brake',d ? ramp(.31,.02,this.left) : this.follow,1,23);
    const fold=sat(dive-brake+this.up*.33+this.pant*.55);
    // 蓄力时模拟在定点附近来回修正速度。朝墙蓄力，真正飞离才转身。
    if (!dying && (this.action==='big'||d||b.vx<-95)) this.right=false;
    else if (!dying && b.vx>110) this.right=true;
    const turn=this.spring('turn',this.right ? -1 : 1,13,1);
    this.flip=turn<0; this.turn=max(.09,abs(turn));
    // 朝向翻转只发生在投影时，局部后坐方向要先转回世界来向。
    if (this.flip) {
      this.recoilA=-this.recoilA; this.kick=-this.kick; this.whip=-this.whip;
    }
    const death=ramp(0,this.style[0],this.fall);
    const spin=death*(PI*1.81);
    const pitch=this.spring('pitch',max(-.57,min(.57,-b.vy/490))*Math.sign(turn)*(1-death)+
      .24*dive-.30*brake-.23*this.roarOpen+.14*this.inhale+.32*this.pant-.4*this.reel+this.shiver,19)
      +this.recoilA+this.tapBody+spin;
    const c=cos(pitch),s=sin(pitch);
    const y=this.spring('soar',-6.5*flap*(1-fold)-6*this.inhale+6*this.roarOpen,18,.61)
      -abs(this.shock)*141*bump(0,.19,.57,this.pulseAge), x=this.kick;
    this.wing(1,x-17*c-7*s,y-17*s+7*c,pitch,flap,fold,brake);
    const claws=this.motor('claws',.72-1.49*dive-.35*this.up-.58*this.roarOpen+.15*flap,-.87,16);
    this.put(B.claws,x-8*c+10*s,y-8*s-10*c,pitch+claws);
    this.put(B.breast,x,y,pitch);
    this.wing(0,x-9*c-10*s,y-9*s+10*c,pitch,flap,fold,brake);
    this.put(B.belt,x+2*c-5*s,y+2*s+5*c,pitch+this.spring('chain',.16*flap+.22*dive,11,.38));
    const neck=this.spring('neck',.11+.23*dive-.45*this.roarOpen+.2*this.inhale+.23*this.reel-.15*flap,17,.63);
    this.put(B.neck,x-21*c-9*s,y-21*s+9*c,pitch+neck+this.tapHead+this.whip,1+dive*.29,1);
    if (this.shed) {
      const h=this.shed*DT;
      for (let n=0;n<3;n++) this.put(B[feathers[n]],34+24*n+25*sin(h*5+n),31-74*h*h+16*n,
        h*(2+n)+n,.31,.31,'loose'+n,1,ramp(1.12,.64,h));
      this.shed=h>=1.12 ? 0 : this.shed+1;
    }
    if (dying) {
      const floor=b.x<0&&b.x>-WD ? this.wallH : 0;
      let low=1e6;
      for (let i=0;i<this.count;i++) if (!this.quads[i].tag.startsWith('loose')) low=min(low,this.quads[i].floor);
      const dy=(floor-b.y)/this.scale-low;
      if (dy>0 && !this.impact) { this.impact=true; this.hitAge=this.fall; this.contact(b.x,true,floor); }
      if (this.impact) {
        const h=this.fall-this.hitAge;
        const shift=dy+5*bump(0,.048,.108,h)-2*bump(.076,.124,.18,h);
        for (let i=0;i<this.count;i++) this.quads[i].y+=shift;
      }
    }
  }
  update(o,x,y,z,es,et,ct,life,bird) {
    const dx=x-this.x;
    if (this.mill && ct<0) {
      this.heat=o.heat||0;
      this.open=o.sta>0 ? 1 : o.ch ? ramp(0,.85,o.ch.t/o.ch.T) : o.vent>0 ? .95 : o.spitT>0 ? .32 : 0;
      this.peel=o.bare ? ramp(0,.61,o.drop||0) : 0;
      this.pull=sat(this.spring('pull',o.ch && o.bare ? .95*ramp(.12,1,o.ch.t/o.ch.T) : 0,16,.67));
    }
    if (!this.dead) { this.x=x; this.y=y; this.z=z; }
    if (bird) { this.x=x; this.y=y; this.z=z; }
    if (ct>=0) {
      if (!this.dead && bird) {
        const f=x<0&&x>-WD ? this.wallH : 0;
        const fall=(bird.vy+Math.sqrt(bird.vy**2+1520*max(0,y-f-46*this.scale)))/760;
        this.style=[max(.27,fall),max(.45,fall+.22)];
      }
      this.dead=true; this.fall=ct;
      if(this.heat>0) this.heat=Math.max(0,this.heat-DT*.7);
      // 落稳前保持原来的不透明遮挡。最后一段只改变整张合成图的透明度。
      if (!bird) {
        this.rest=this.k==='iron' ? this.armor[this.bare ? 'bareRest' : 'rest'] : this.B.rest;
        this.flatAt=max(1.26,this.style[0]+.29);
        this.alpha=sat((life-ct)/max(.001,life-this.flatAt));
      }
      if (this.frozen) return;
      if (!bird && !this.impact && ct>=this.style[0]) {
        this.impact=true;
        this.contact(this.x+(this.k==='iron' ? 62 : this.k==='tower' ? 0 : -62)*this.scale,true,this.y);
      }
      this.frozen=!bird && ct>=(this.rest ? this.flatAt : this.style[1]);
    }
    this.bounce=7*bump(0,.075,.18,ct-this.style[0])-2.7*bump(.12,.20,.29,ct-this.style[0]);
    this.t+=DT;
    this.count=0; this.hidden=!!o.hide;
    this.timing(o,es,et,bird ? x : this.simX,bird); this.recoil();
    if (bird) { this.king(bird); return; }
    if (abs(dx)>90*this.scale) for (const f of this.feet) { f.x+=dx; f.start+=dx; f.pin+=dx; f.target+=dx; }
    if (!this.dead) this.crawl=es>=4 ? ramp(0,.9,et) : 0;
    else if (this.crawl) {
      if (this.crawlStart===undefined) this.crawlStart=this.crawl;
      this.crawl=this.crawlStart*ramp(this.style[0],.1,ct);
    }
    if (this.k==='tower') {
      this.travel+=abs(dx)/this.scale; this.phase=sin(this.travel/18+this.seed);
      this.tower();
    } else {
      this.walk(abs(dx)>90*this.scale ? 0 : dx,this.dead||this.hidden||this.stagger||this.crawl);
      this.humanoid(o);
    }
    if (this.chips) this.debris();
    if (this.rest && ct>=this.flatAt-.29) {
      // 在回弹中收拢各关节的残余速度，使任何起始姿势都连续接到同一张落稳图。
      const u=ramp(this.flatAt-.29,this.flatAt-DT,ct);
      for (let i=0;i<this.count;i++) {
        const q=this.quads[i], v=this.rest.pose[q.tag];
        if (!v) { q.alpha*=1-u; continue; }
        q.x=mix(q.x,v[0],u); q.y=mix(q.y,v[1]+(q.detached ? 0 : this.bounce),u);
        q.w=mix(q.w,v[2],u); q.h=mix(q.h,v[3],u);
        q.a=mix(q.a,v[4],u); q.alpha=mix(q.alpha,v[5],u);
      }
    }
  }
}

// 地面按永久 id，鸟在模拟里没有 id，用鸟对象本身作键。重排后下标会变化。
// 死亡后 el 不再包含它，直到 ct 到 life 才释放这份姿势。
export class Brutes {
  constructor(parts,emit) {
    this.parts=parts; this.emit=emit; this.poses=new Map(); this.throws=new WeakMap(); this.clock=-1; this.serial=0;
  }
  hit(id,damage,c,dir=1,zone='body',weapon) {
    const p=this.poses.get(id); if (p) p.hit(damage,c,dir<0 ? -1 : 1,zone,weapon);
  }
  // 头这会儿画在哪（世界坐标），断腿趴下、倒在地上都跟着。没有头的取最高的那一块
  headAt(id) {
    const p=this.poses.get(id);
    if (!p || !p.count) return null;
    const rest=p.frozen && p.rest?.pose.head;
    if (rest) return [p.x+rest[0]*p.scale,p.y+rest[1]*p.scale];
    let best=null, y=-Infinity;
    for (let n=0;n<p.count;n++) {
      const q=p.quads[n];
      if (q.detached || q.alpha<.3) continue;
      if (q.tag==='head') { best=q; y=q.y; break; }
      const top=q.y+.3*(abs(sin(q.a))*q.w+abs(cos(q.a))*q.h);
      if (top>y) { best=q; y=top; }
    }
    return best && [p.x+best.x*p.scale*(p.flip ? -1 : 1)*p.turn,p.y+y*p.scale];
  }
  ground(sim,i) {
    const id=sim.id[i],ty=sim.type[i],v=sim.vr[i],x=sim.ax[i];
    const name=v>=105 ? names[v-100] : ty===11 ? 'butch' : ty===12 ? 'iron' : ty===13 ? 'brood' : 'giant';
    const sc=sim.gk()*sim.scOf(i)*(ty===11 ? .84 : 1);
    let p=this.poses.get(id);
    if (!p || p.k!==name) {
      p=new Pose(id,name,this.parts[name],x,sc,id);
      p.t=(id%113)*.37; p.emit=this.emit; p.base=this.parts.giant; p.armor=this.parts.iron;
      this.poses.set(id,p);
    }
    if (p.clock===this.clock) return;
    p.clock=this.clock; p.index=i; p.scale=sc; p.simX=sim.x[i];
    if (name==='iron') {
      p.bare=!!v;
      p.B=p.bare ? this.parts.giant : this.parts.iron;
    }
    const o=sim.st[i] ? EMPTY : sim.bossOf(i)||sim.mobOf(i)||EMPTY;
    if ((p.mill || p.dam || p.port) && !sim.st[i]) p.flip=sim.phase==='lost';
    if (name==='glac') {
      if (!p.dead && o.size) { p.iceSize=.5+.5*o.size; p.melt=o.layers>5 ? 2 : o.layers>2 ? 1 : 0; }
      p.scale*=p.iceSize || 1;
    }
    if (p.port) return portPose(p,o,sim,i);
    p.update(o,x,max(0,sim.ay[i]-sim.r0[i]),sim.z[i],sim.es[i],sim.et[i],sim.st[i] ? sim.ct[i] : -1,sim.life[i]);
    // 从手里的车过渡到已有弹道。释放时和落点都由战斗模拟决定。
    if (name==='hurl' && p.strike && sim.rocks) for (const r of sim.rocks) {
      if (r.t>DT*1.5 || abs(r.x0+30-p.simX)>8 || abs(r.z0-p.z)>.04 || this.throws.has(r)) continue;
      this.throws.set(r,{x:p.x+p.carX*sc-r.x0,y:p.y+p.carY*sc-r.y0,a:p.pos.car,sc});
    }
  }
  rocks(list,S,scale) {
    const b=this.parts.hurl.car;
    for (const r of list) {
      if (r.t<0) continue;
      const u=r.t/r.T, o=this.throws.get(r), blend=ramp(.48,0,r.t);
      const k=.8*(o ? mix(scale,o.sc,blend) : scale);
      const x=mix(r.x0+r.z0*SHX,r.x1+r.z1*SHX,u)+(o ? o.x*blend : 0);
      const y=mix(r.y0+r.z0*SHY,r.y1+r.z1*SHY,u)+480*u*(1-u)+(o ? o.y*blend : 0);
      S(b.r,x,y,b.w*k,b.h*k,r.t*3.1+(o ? o.a*blend : 0),1,1,1,1,.1*(1-u));
    }
  }
  step(sim) {
    if (sim.tick===this.clock) return;
    if (sim.tick<this.clock) this.poses.clear();
    this.clock=sim.tick;
    for (let j=0;j<sim.el.length;j++) {
      const i=sim.el[j]; if (i<sim.n && sim.type[i]>9) this.ground(sim,i);
    }
    for (let j=0;j<sim.birds.length;j++) {
      const b=sim.birds[j]; if (!b.king) continue;
      let p=this.poses.get(b);
      if (!p) {
        p=new Pose(b,'king',this.parts.king,b.x,RK*4.3*(b.sc||1),++this.serial);
        p.t=b.t; p.flap=b.t%1; p.emit=this.emit; this.poses.set(b,p);
      }
      p.wallH=sim.wallH; p.clock=this.clock;
      p.update(sim.boss?.bird===b ? sim.boss : EMPTY,b.x,b.y,b.z,0,0,b.st===8 ? p.fall+DT : -1,0,b);
    }
    for (const p of this.poses.values()) if (p.clock!==this.clock) {
      if (p.k!=='king') {
        let i=p.index;
        if (i>=sim.n || sim.id[i]!==p.id) i=sim.id.indexOf(p.id);
        if (i>=0 && i<sim.n && sim.type[i]>9) { this.ground(sim,i); continue; }
      }
      this.poses.delete(p.id);
    }
  }
  draw(id,S,L,flush,ox=SHX,oy=SHY,lit=true) {
    const p=this.poses.get(id); if (!p) return;
    const sc=p.scale, X=p.x+ox*p.z,Y=p.y+oy*p.z,fog=p.k==='king' ? .02 : .04+.16*p.z;
    if (p.frozen && p.rest) {
      const r=p.rest;
      S(r.r,X+r.c[0]*sc,Y+r.c[1]*sc,r.w*sc,r.h*sc,0,L,L,L,p.alpha,fog,false,0,0,'rest');
      if (flush) flush(r.page);
      return p;
    }
    const sign=p.flip ? -1 : 1;
    let page=-1;
    for (let i=0;i<p.count;i++) {
      const q=p.quads[i],b=q.b,l=L*q.light;
      if (q.alpha<=0) continue;
      if (page!==b.page) { if (page>=0 && flush) flush(page); page=b.page; }
      let w=q.w*sc, h=q.h*sc, a=q.a*sign, skew=0;
      // 转向时沿世界横轴压缩整只鸟，不能直接压缩每根倾斜的骨骼。
      if (p.turn!==1) {
        const c=cos(a),s=sin(a),len=hypot(c*p.turn,s);
        a=atan2(s,c*p.turn); skew=(1-p.turn*p.turn)*s*c/p.turn;
        w*=len; h*=p.turn/len;
      }
      const x=X+q.x*sc*sign*p.turn,y=Y+q.y*sc,alpha=q.alpha*(p.mill || p.dam || p.port ? p.alpha : 1);
      S(b.r,x,y,w,h,a,l,l,l,alpha,fog,p.flip,skew,0,q.tag);
      // 只画朝相机的发光面。合模边先黑，拳头、脚掌先于胸口冷透。
      if (lit && q.tag==='mast' && p.current>0) S(b.r,x,y,w,h,a,1.4,2.6,3.3,alpha*p.current,fog,p.flip,skew,20,'current');
      if (lit && b.heat && p.heat>0) {
        const temp=p.heat-(q.tag==='body' ? 0 : q.tag.startsWith('foot') ? .49 : q.tag.startsWith('fa') ? .31 : .14)*(1-p.heat);
        for(let j=0;j<3;j++) {
          const f=sat(3*temp-j);
          if(f>0) S(b.heat[j],x,y,w,h,a,1.08,1.03,1,alpha*f,fog,p.flip,skew,20,'heat');
        }
      }
    }
    if (page>=0 && flush) flush(page);
    return p;
  }
}

// 远景预兆不占用战场 id，沿用原有的参数和图集。
export function bones(S,B,x,y,k,q) {
  const f=sin(q.F)*q.sw,c=cos(q.F)*q.sw;
  const part=(b,X,Y,a)=>{
    const u=cos(a)*k,v=sin(a)*k;
    S(b.r,X+u*b.c[0]-v*b.c[1],Y+v*b.c[0]+u*b.c[1],b.w*k,b.h*k,a,q.L,q.L,q.L,q.al,q.fog);
    return [X+u*b.j[0]-v*b.j[1],Y+v*b.j[0]+u*b.j[1]];
  };
  if (B.anchor || B.sac || B.barge) return portOmen(B,part,x,y,k,f,c);
  if (B.fissure || B.mast || B.gate) return damOmen(B,part,x,y,k,f,c);
  if (B.shin0) {
    const limb=(n,X,Y,a)=>{
      const v=part(B[n],X,Y,a);
      if (B['plate'+n]) part(B['plate'+n],X,Y,a);
      return v;
    };
    const at=(n,a)=>limb(n,x+B[n].p[0]*k,y+B[n].p[1]*k,a);
    const arm=(i,s)=>limb('fa'+i,...at('ua'+i,s*c*.23),s*c*.27);
    arm(1,-1);
    for (let i=1;i>=0;i--) {
      const a=(i ? -1 : 1)*f*.39;
      part(B['foot'+i],...limb('shin'+i,...at('th'+i,a),a+.22*abs(c)),0);
    }
    at('body',0); if (B.door) at('door',0); at('head',0); arm(0,1);
    return;
  }
  const chain=(b,h,a,r)=>part(h,...part(b,x+k*b.p[0],y+k*b.p[1],a),r);
  chain(B.ua1,B.fa1,-.12*c,-.15*c);
  chain(B.th1,B.sh1,-.45-.4*f,-.45-.4*f+.48*max(0,-c));
  chain(B.th0,B.sh0,.45+.4*f,.45+.4*f+.48*max(0,c));
  for (const b of [B.body,B.head]) part(b,x+k*b.p[0],y+k*b.p[1],.04*sin(2*q.F));
  chain(B.ua0,B.fa0,.12*c,.15*c);
}
