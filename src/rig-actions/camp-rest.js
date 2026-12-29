import {sin,cos,PI,clamp,step,key,mix,max,min} from './math.js'

// 每段休息只在选中的一遍插入一件小事。用相邻两遍的随机值挑局部低点，避免连续触发。
const extras={
  idle:['ear','stretch','sniff'],look:['sneeze','shake','ear'],wash:['shake','sneeze','ear'],
  nap:['stretch','shake','ear'],sleep:['twitch','curl','shake'],cheer:['shake','stretch','sneeze'],
  duck:['shake','ear','sneeze'],stand:['stretch','sniff','ear'],dig:['sniff','shake','sneeze']
}
function moment(b,t){
  const r=b.random(28)
  if(r>.36||r>=b.random(28,-1)||r>=b.random(28,1))return
  const k=extras[b.p.act][Math.floor(b.random(29)*3)]
  const u=clamp((t-.045-b.random(30)*.43)/(.24+.24*b.random(31)))
  if(!u||u===1)return
  b.p.episode=k
  const p=b.p,J=p.joints,v=sin(u*PI)**2,w=sin(u*PI*6)*v,H=J.H,F=J.F
  if(k==='ear'){
    b.h(mix(H[0],b.hx(-6,-7)+3*w,v),mix(H[1],b.hy(-6,-7)+2*w,v),mix(p.ha,-1.52,v))
    p.hr+=.08*w
  }else if(k==='stretch'){
    b.h(mix(H[0],J.SN[0]+29,v),mix(H[1],J.SN[1]-20,v),mix(p.ha,-.7,v))
    b.far(mix(F[0],J.SF[0]+32,v),mix(F[1],J.SF[1]-17,v),mix(p.farA,-.42,v))
    p.hr-=v*.3;J.hd[1]-=4*v
  }else if(k==='sniff'){
    p.hr+=.21*v+.05*w;J.hd[0]+=5*v;J.hd[1]+=6*v+1.5*w
  }else if(k==='sneeze'){
    const jerk=step(.43,.56,u)*step(.9,.62,u)
    p.hr+=.53*jerk-.23*v;J.hd[1]+=5*jerk-2*v
    b.blink=max(b.blink,jerk)
  }else if(k==='twitch'){
    H[1]+=3*w;F[1]-=2*w;p.ha+=.43*w
  }else if(k==='curl'){
    J.hd[0]+=b.rollTail?6*v:-4*v;J.hd[1]+=2*v;p.hr+=.26*v
  }else{
    p.hr+=.16*w;J.hd[0]+=3.4*w;p.breath+=.75*w
  }
}
function sprawl(b,w){
  // 后腿先离地再往后蹬，尾根跟着髋走。掌垫落地，下巴停在两掌之间。
  const kick=sin(PI*w)
  b.fx=mix(9,-53,w);b.bx=mix(19,-42,w)
  b.fy=-7*kick;b.by=-3.4-8*kick;b.fo=-.18*w;b.bo=-.16*w
  b.tailK=1-.34*w
  b.body(-6-27*w,-12-12*w+.48*b.s,.05+1.23*w,.14+.06*w,-4*w,2*w)
  b.p.prone=w*.65
  b.h(mix(22,44,w),mix(-31,-6,w),.35-.32*w)
  b.far(mix(31,54,w),mix(-34,-8,w),.13)
  b.blink=max(b.blink,.71*w)
}
function idle(b,t){
  if(b.opt.seated){
    b.sit(.12+.06*b.s,.08)
    b.h(23,-29+b.c,.45);b.far(32,-32+b.s,.23)
  }else if(b.dd){
    const flat=b.random(12)<.74?step(.07,.39,t)*step(.99,.77,t):0
    const plop=step(.03,.18,t)*step(.29,.18,t)
    sprawl(b,flat)
    b.p.breath+=plop
    b.p.joints.hd[1]+=plop*3
  }else if(b.ny){
    const up=b.random(12)<.72?step(.08,.25,t)*step(.93,.65,t):0
    const sniff=sin(6*b.f)*b.u
    b.body(-5+3*up,-17-10*up,.22-.26*up,.18-.45*up+.1*sniff,2+2*sniff,-3*up+sniff)
    b.h(24+7*up,-46-22*up+3*sniff,-.4)
    b.far(29+6*up,-51-13*up-3*sniff,.24)
  }else{
    b.body(-3+1.6*b.s,-22+.7*b.c,.04+.022*b.s,.12+.085*b.s,1.2*b.s,-.6*b.c)
    b.h(23+2*b.s,-55+b.c,.56);b.far(32,-58+1.7*b.s,.31)
  }
  moment(b,t)
}
function look(b,t){
  const q=step(.05,.37,t)*step(.94,.68,t),sniff=b.ny?sin(b.f*5)*q:0
  b.body(-2,-22-4*q,.12-.14*q,.16-.43*q+.05*sniff,2*b.s+sniff,-2*q)
  b.h(b.hx(10,-10),b.hy(10,-10),-.3,'slap')
  b.far(29+6*q,-54-7*q+2*b.s,-.3)
  moment(b,t)
}
function wash(b,t){
  const dd=b.dd,ny=b.ny
  // 舔湿掌心，沿胡须擦过眼睑，再抹到耳后。两掌错开半拍。
  const clean=step(.07,.22,t)*step(.88,.75,t)
  const rub=sin(b.f*(dd?6:ny?5:4)),scratch=sin(b.f*(dd?13:9))
  const ear=step(dd?.41:.53,dd?.61:.69,t)*step(.91,.78,t)
  const sniff=ny&&b.random(14)<.56?step(.31,.4,t)*step(.53,.46,t):0
  b.sit(.42+.1*rub*clean+.15*ear-.46*sniff,dd?.085:ny?.15:.105,-2*ear,2+clean*2-4*sniff)
  b.blink=max(b.blink,clean*(1-sniff))
  const x=mix(22-9*clean+3*rub*clean,-6+2.5*scratch,ear)
  const y=mix(10-10*clean+6*clean*rub,-8+3*scratch,ear)
  b.h(b.hx(x,y),b.hy(x,y),-1.33-.18*ear)
  const fx=25-8*clean+3*scratch*clean,fy=12-8*clean-4*clean*rub
  b.far(b.hx(fx,fy),b.hy(fx,fy)+7*sniff,-1.05)
  moment(b,t)
}
const nod=[0,.08,.22,.36,.29,.18,.53,.64,.59,.5,.79,1,.837,-.27,.89,-.09,1,.08]
function nap(b,t){
  const d=key(t,nod),start=step(.78,.834,t)*step(.96,.859,t)
  if(b.dd){
    const flat=b.random(13)<.77?step(.22,.78,t)*step(.96,.83,t):0
    sprawl(b,flat)
    b.p.hr+=.44*d*(1-flat)
    b.p.joints.hd[1]+=6*d*(1-flat)
    b.h(22+21*flat,-31+25*flat-14*start,.4-start)
  }else if(b.ny){
    const sniff=sin(5*b.f)*start
    b.sit(.12+.65*d-.23*start,.11+.22*d,3*d+sniff,9*d-6*start)
    b.h(23+9*start,-41+12*d-18*start,-.3-.6*start)
    b.far(31,-37+8*d-22*start-.8*sniff,.23-start)
  }else{
    b.sit(.19+.58*d,.06+.18*d,0,9*d)
    b.h(18+5*start,-35+8*d-17*start,.5-start);b.far(26,-31+6*d-14*start,.3-start)
  }
  b.blink=max(b.blink,step(.07,.42,d))
  moment(b,t)
}
function sleep(b,t){
  if(b.ny){
    b.fx=28;b.bx=39;b.fy=-38-b.s;b.by=-32-b.s;b.fo=-2.54;b.bo=-2.36
    b.rollTail=true;b.tailK=.76
    b.body(25,-24-1.25*b.s,-1.87,-1.06+.04*b.s,4,2)
    b.h(-9,-48-1.3*b.s,.51,'ball');b.far(-18,-52-1.45*b.s,.34,'ball')
  }else{
    b.fx=5;b.bx=17;b.tailK=.66
    b.body(-24,-17-.8*b.s,.91,1.08+.04*b.s,-14,14+b.s)
    b.h(28,-11-.83*b.s,.26,'ball');b.far(35,-14-b.s,.2,'ball')
  }
  b.p.breath*=1.5;b.blink=1
  moment(b,t)
}
function cheer(b,t){
  const air=clamp((t-.197)/.514),jump=4*air*(1-air),lift=step(.1,.32,t)*step(.94,.67,t)
  const bend=step(.01,.13,t)*step(.235,.142,t)+step(.64,.754,t)*step(.98,.76,t)
  b.lift=jump*19*b.amp;b.toe=.22*jump
  b.body(-3,-22+6*bend-b.lift-2*jump,.07-.11*lift,.11-.47*lift)
  b.h(19-17*lift,-49-58*lift-b.lift+4*bend,-1.7*lift,'slap')
  b.far(29+16*lift,-53-53*lift-b.lift+3*bend,-1.1*lift,'slap')
  moment(b,t)
}
function duck(b,t){
  const down=.52+.48*step(.02,.24,t)*step(.98,.79,t)
  b.body(-3-6*down,-22+9*down,.08+.21*down,.08+.5*down,-5*down,8*down)
  b.h(b.hx(-6,-7),b.hy(-6,-7),-1.73,'slap')
  b.far(b.hx(9,-13),b.hy(9,-13),-1.12,'slap')
  b.blink=max(b.blink,down)
  moment(b,t)
}
function stand(b,t){
  const shift=b.s*b.amp
  b.body(-4+3*shift,-23+.8*b.c,.09+.036*shift,.08-.13*shift)
  b.h(14+3*shift,-38+.9*b.c,1.14);b.far(27+2*shift,-43-1.3*b.c,.73)
  moment(b,t)
}
function dig(b,t){
  const f=b.f*(b.ny?3:2),pull=cos(f),fling=max(0,sin(f))
  const drag=b.ny?step(.25,.61,t)*step(1,.78,t):.28*b.u
  b.body(-19-4*drag,-22+1.3*sin(2*f),.91+.054*pull,.66+.07*pull,-4,6)
  b.p.prone=.76
  const x=43-9*drag,y=-4-3*fling
  b.part('blanket',x,y,-.08+.08*pull,1+.13*pull,1+.46*drag,'nest',-1)
  b.h(x+11*pull,-9-10*fling-3*drag,.65+.47*fling,'slap')
  b.far(x+5-10*pull,-11-8*max(0,-sin(f)),.85,'slap')
  moment(b,t)
}

function meal(b,t){
  const bowl=b.p.act==='dine',dd=b.dd,ny=b.ny
  const end=(ny?.45:dd?.62:.57)+.035*b.var
  const chew=step(.13,.24,t)*step(end,end-.045,t)
  const beat=sin((ny?12:dd?5:7)*b.f)*chew
  const lick=step(end,end+.064,t)*step(end+.18,end+.105,t)
  const after=step(end+.14,end+.31,t)
  // 每遍开头沿用上一遍最后的倾向，不把已经趴下的点点切回坐姿。
  const rest=(b.random(15,-1)<.82?step(.13,0,t):0)+(b.random(15)<.82?after:0)
  const reach=ny?rest:0,flat=dd?rest:0
  const set=bowl?step(.036,.116,t)*step(.226,.13,t)+step(end-.01,end+.09,t)*step(end+.2,end+.106,t):0
  const angle=(dd?.49:ny?.27:.34)+.049*beat-.66*reach+.22*set
  b.fx=9-62*flat;b.bx=19-61*flat
  b.fy=-7*sin(PI*flat);b.by=-3.4-8*sin(PI*flat)
  b.fo=-.18*flat;b.bo=-.16*flat;b.tailK=1-.34*flat;b.p.prone=.65*flat
  b.body(-6-27*flat,-12-12*(flat+reach)+.45*b.s,.05+.07*chew-.09*reach+1.23*flat+.4*set,
    mix(angle,.18,flat),(dd?-2:1)-2*flat,2+1.05*beat+2*chew-5*reach+3*set)
  b.cheek=chew*(.56+.44*beat)
  const x=b.hx(dd?20:23,11),y=b.hy(dd?20:23,11)
  const lift=step(.105,.231,t)*step(end+.1,end-.032,t)
  const k=bowl?1.06:1-.68*step(.18,end,t)
  const X=mix(bowl?51+22*flat:34,x,lift),Y=mix(bowl?(b.opt.bowlY??0)-8.4*k:-39,y+(bowl?7:1)+2.7*beat,lift)
  const food=step(.05,.12,t)*step(end,end-.092,t)
  const d=b.part(bowl?'empty':'bit',X,Y,-.22*lift,k,k,'meal',0,bowl?1:food)
  if(bowl)b.part('bowl',X,Y,d.a,k,k,'full',0,food)
  const w=bowl?7.4:3.2,h=bowl?2:1.9
  const a=step(.01,.105,t)*step(end+.052,end-.016,t),f=step(.025,.104,t)*step(end+.174,end+.1,t)
  if(a===1)b.grip(d,false,-w,h,-.54,'stock')
  else b.h(mix(mix(26+29*reach+17*flat,x-3,lick),X-(d.c*w+d.s*h)*k,a),
    mix(mix(-35-26*reach+29*flat,y+1.7*sin(15*b.f),lick),Y+(d.c*h-d.s*w)*k,a),mix(-.46+.67*rest,-.54,a),'stock')
  if(f===1)b.grip(d,true,w,h,-.61,'stock')
  else b.far(mix(32+17*reach+19*flat,X+(d.c*w-d.s*h)*k,f),
    mix(-37-18*reach+29*flat,Y+(d.c*h+d.s*w)*k,f),mix(-.1,-.61,f),'stock')
  b.blink=max(b.blink,.58*chew+.2*beat,lick*.88,.68*flat)
}
function card(b,t){
  const play=step(.24,.54,t)*step(.95,.7,t)
  b.sit(.24-.26*play)
  const d=b.part('fan',30,-39-2*b.s,.13-.22*play)
  b.grip(d,false,0,-4,-.6,'clip')
  const c=b.part('card',36+20*play,-42+6*play-7*b.s,.51+play*.83)
  b.grip(c,true,0,-2,-.23+.64*play,'clip')
}
function play(b){
  b.sit(.09+.13*b.s,.1)
  const d=b.part('guitar',18,-33+b.s,-.37+.054*b.c,.94)
  b.grip(d,true,35+3*b.c,1.7,-.38)
  b.grip(d,false,2+2.5*b.s,4.1*sin(2*b.f),.84,'slap')
}
function warm(b,t){
  const out=step(.36,.57,t)*step(.92,.78,t),rub=sin(b.f*4)*(1-out)
  b.sit(.12+.07*b.s,.12+.12*out)
  b.h(34+10*out+2*rub,-36+3*rub-4*out,-.2,'slap')
  b.far(38+11*out-2*rub,-34-2*rub+2*out,-.1,'slap')
}
function hang(b,t){
  const up=step(.05,.34,t)*step(.96,.78,t),pin=step(.47,.61,t)*step(.84,.74,t)
  b.body(-3,-21-5*up,.11-.08*up,.15-.54*up)
  const d=b.part('sheet',37+4*up,-57-29*up,.18*b.s*(1-up)+.06*b.s,.73+.31*up,1)
  b.grip(d,false,-10+5*pin,1,-1.04,'clip')
  b.grip(d,true,11,1,-.79,'clip')
}
function clean(b){
  b.sit(.31+.07*b.s,.14)
  const a=-.21+.028*b.s,x=18,y=-30+b.s,q=1.12,c=cos(a)*q,s=sin(a)*q
  const gun=(name,u,v,da=0)=>{
    const d=b.part(name,x+c*u-s*v,y+s*u+c*v,a+da,q)
    d.weapon=true
    return d
  }
  const d=gun('gew98',0,0)
  gun('chamber',7,-4);gun('slide',6,-4);gun('knob',4,-4,.64)
  b.grip(d,true,7,2.2,-.1)
  const r=21-9*b.c
  const cloth=b.part('rag',x+c*r+2*s,y+s*r-2*c,a,1,1,'rag',1)
  b.grip(cloth,false,0,-1,.14,'slap')
}
function sweep(b){
  const a=.98+.28*b.c
  b.body(-5+3*b.s,-20+.84*b.s,.21-.11*b.c,.32+.095*b.s)
  const d=b.part('broom',20+7*b.s,-78*sin(a)-6*cos(a),a)
  b.grip(d,false,6,0,.12,'handle');b.grip(d,true,25,0,.48)
}
export const leisure={dine:meal,eat:meal,idle,look,wash,nap,sleep,cheer,duck,stand,dig,card,play,warm,hang,clean,sweep}
