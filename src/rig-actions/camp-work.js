import {key,step,mix,clamp,cos,sin,atan2,PI,max,min} from './math.js'
import {nailX,nailY} from './camp-time.js'

// 落斧的握点、角度和大小沿用旧格咬住木桩的那一下。
const axe=[0,-1.48,.19,-2.17,.27,-2.12,.36,-.84,.432,.42,.47,.42,.64,.42,.71,.34,.76,.39,.84,.07,1,-1.48]
const axeX=[0,20,.19,12,.28,13,.36,29,.432,30,.64,30,.71,29,.76,31,.84,27,1,20]
const axeY=[0,-72,.19,-84,.27,-84,.36,-68,.432,-44,.47,-44,.64,-44,.71,-48,.76,-46,.84,-57,1,-72]
function chop(b,t){
  const hit=step(.25,.432,t)*step(.95,.71,t),tug=step(.61,.7,t)*step(.77,.7,t)
  const load=step(0,.19,t)*step(.34,.22,t),kick=step(.445,.48,t)*step(.55,.48,t)
  b.fx=-14
  b.body(-5-3*load+3*hit-3*tug,-22-2*load+3*hit+kick,.03+.29*hit-.12*load-.08*tug,.02+.34*hit-.14*load,0,2*kick)
  const a=key(t,axe)-.14*load*b.var
  const d=b.part('axe',key(t,axeX),key(t,axeY)-b.var*load*3,a,1.05)
  b.grip(d,false,3,-.18,.45*a,'handle')
  b.grip(d,true,14+5*load,-.65,.55*a)
  b.blink=max(b.blink,kick)
}
const swing=[0,-1.1,.25,-1.82,.38,-1.62,.47,-.55,.535,.12,.59,.035,.63,.12,.74,.12,1,-1.1]
function knock(b,t){
  const strike=step(.34,.535,t)*step(.99,.74,t)
  const next=b.random(7)<.34?step(.62,.84,t)*step(1,.89,t):0
  const shake=b.random(8)<.28?step(.64,.79,t)*step(1,.9,t):0
  const x=nailX+7*next
  b.body(-4,-17+2*strike,.21+.13*strike,.16+.23*strike,0,3*strike)
  const nail=b.part('nail',x,nailY-2+2*step(.51,.54,t)*step(.9,.73,t),0,1,1,'nail',0,1-.9*next)
  const a=key(t,swing)+shake*.43*sin(t*63)-.15*b.var*b.u*(1-strike)
  const d=b.part('hammer',x-17.7+mix(-5,.84,strike),mix(-52-5*b.s,nail.y-7.65,strike)-shake*4,a)
  b.grip(d,false,1,0,a*.44,'handle')
  b.grip(nail,true,0,4,.68,'clip')
}
const hoeA=[0,-.46,.24,-1.14,.32,-1.04,.46,.43,.53,.81,.63,.82,.82,1.06,.88,.92,1,-.46]
function till(b,t){
  const pull=step(.59,.83,t),down=step(.32,.53,t)*step(.96,.83,t),up=step(0,.24,t)*step(.45,.3,t)
  const a=key(t,hoeA)-b.var*.1*up
  // 刃口距柄端 (82,17)。向后拖的同时以地平面为约束反求手柄高度。
  const soil=step(.45,.53,t)*step(.9,.82,t)
  const y=mix(-59-7*up-6*down,4.2-82*sin(a)-17*cos(a),soil)
  b.fx=-13
  b.body(-5+5*down-8*pull*down,-22+2*down,.04+.24*down-.13*pull*down,.08+.34*down)
  const d=b.part('hoe',20+5*down-10*pull*down,y,a)
  b.grip(d,false,8,-.25,a*.54,'handle')
  b.grip(d,true,30,-.65,a*.51)
}
function pour(b,t){
  const w=step(.06,.33,t)*step(.96,.74,t),a=.08+w*(.63+.045*b.amp*sin(3*b.f))
  b.body(-4,-23+1.2*w,.09+.12*w,.13+.23*w)
  const d=b.part('wcan',36+4*w,-39-2*w+1.6*b.s,a)
  b.grip(d,false,-5,-22.7,-.3,'handle')
  b.grip(d,true,6,8.4,.34)
  const x=d.x+25.5*d.c+11.6*d.s,y=d.y+25.5*d.s-11.6*d.c
  if(w>.31)for(let i=0;i<6;i++){
    const u=(t*3.4+.3333*(i%3)+.18*(i>2))%1
    const k=step(.31,.6,w)*step(1,.79,u)
    b.part('water',x+u*(i<3?7:12),y+u*u*(-y-2),-.42+.32*u,.76,.9,'drop'+i,1,k)
  }
}
function sow(b,t){
  const q=step(.16,.49,t)*step(.89,.58,t),loft=step(.13,.35,t)*step(.59,.35,t)
  const d=b.part('sack',31,-45+b.bob,.04*sin(b.step))
  b.grip(d,true,7,-3,.27,'clip')
  b.h(28+27*q,-52+b.bob-9*loft+8*q,-.28+q*.83,q>.72?'slap':'clip')
  for(let i=0;i<5;i++){
    const u=clamp((t-.396-i*.023)/.43)
    if(u>0&&u<1)b.part('seed',49+i*1.7+(14+i*2)*u,-49+5*i/4+(49-5*i/4)*u*u-9*u*(1-u),i+u*6,1,1,'seed'+i,1,step(1,.91,u))
  }
}
function stir(b,t){
  const taste=b.random(6)<.32?step(.32,.54,t)*step(.84,.66,t):0
  const toss=b.random(6)>.67?step(.38,.51,t)*step(.68,.51,t):0
  b.body(-3,-22+2*b.s,.17+.065*b.c-.07*toss,.26+.12*taste-.12*toss,0,1.6*taste)
  const X=b.opt.potX??65,Y=b.opt.potY??-43
  if(b.opt.externalPot){
    // 炊事车比土灶高，几处工位还隔着过道。勺头沿锅口搅，远处双手握长柄，手臂不随距离拉长。
    const tx=X+8*b.c,ty=Y+2*b.s-8*toss
    const dx=tx-(clamp((X-13)/56)*46+6+3*b.c),dy=ty-(max(-86,Y-26)+3*b.s-5*toss)
    const angle=mix(atan2(dy,dx),-1.38,taste),c=cos(angle),s=sin(angle)
    const len=mix(max(31,Math.hypot(dx,dy)),32.5,taste)
    const hx=mix(tx,b.hx(23,10),taste)-len*c,hy=mix(ty,b.hy(23,10),taste)-len*s
    // 只延长直柄；勺头和手中握着的这一段保持原尺寸。
    const d=b.part('ladle',hx,hy,angle,1,1,'grip')
    d.end=16
    const shaft=b.part('ladle',hx,hy,angle,1,1,'shaft')
    shaft.cut=15.5;shaft.end=len-12;shaft.uvEnd=20.5
    b.part('ladle',hx+(len-32.5)*c,hy+(len-32.5)*s,angle,1,1,'tip').cut=20
    b.grip(d,false,0,-.2,angle*.38,'handle')
    b.grip(d,true,12,0,angle*.4)
  }else{
    const a=mix(1.11+.21*b.c,-1.38,taste)-.57*toss
    const x=mix(X-14+7*b.c,b.hx(23,10)-32.5*cos(a),taste)
    const y=mix(Y-27+4*b.s,b.hy(23,10)-32.5*sin(a),taste)-7*toss
    const pot=b.part('pot',X,Y-6*toss,-.17*toss,.82,.82,'pot',1)
    b.part('soup',X,Y-6*toss,-.17*toss,.82,.82,'soup',-1)
    const d=b.part('ladle',x,y,a)
    b.grip(d,false,1,-.2,a*.38,'handle')
    b.grip(pot,true,-34,9,.6)
  }
  if(toss>.03)b.part('bit',X+3-8*toss,Y-4-17*toss,b.f,.66,.52,'toss',0,toss)
  b.blink=max(b.blink,taste*.96)
}
function serve(b,t){
  const pour=step(.11,.46,t)*step(.77,.57,t),offer=step(.56,.81,t)*step(1,.89,t)
  const full=step(.4,.51,t)*step(1,.9,t)
  b.body(-4,-22,.12+.1*offer,.08+.25*pour-.07*offer)
  b.part('urn',-15,-52,.1,1,1,'urn',-2)
  const X=44+12*offer,Y=-44-5*offer
  const d=b.part('empty',X,Y,-.04,1.06)
  b.grip(d,true,-5,5,.15)
  b.part('bowl',X,Y,-.04,1.06,1.06,'food',0,full)
  const a=.19+1.05*pour-.22*offer
  const spoon=b.part('ladle',mix(34,X-27*cos(a),pour),mix(-65,Y-8-27*sin(a),pour),a,.83)
  b.grip(spoon,false,1,0,.17+a*.18,'handle')
  if(t<.5)b.part('bit',spoon.x+27*spoon.c,spoon.y+27*spoon.s-2,a,.82,.6,'rice',0,1-full)
}
// 负重动作只给肩上的物件加滞后，承重脚仍由 Rig.leg 计算。
function load(b){
  const wave=sin(b.step-.54),k=1+.12*b.var*b.u
  return .66*b.bob+wave*1.3*k
}
function cookw(b){
  const y=-58+load(b),a=.04*sin(b.step-.6)
  b.part('soup',42,y,a,.66)
  const d=b.part('pot',42,y,a,.66)
  b.grip(d,false,-30,13,.36)
  b.grip(d,true,30,13,.15)
}
function docw(b){
  const d=b.part('clip',32,-57+load(b),.24+.065*sin(b.step),1.06)
  b.grip(d,false,-6,6,.17,'mag');b.grip(d,true,6,7,-.17,'clip')
}
function nurw(b){
  const d=b.part('tray',43,-48+load(b),.029*sin(b.step-.57))
  b.grip(d,false,-13,-.2,.21);b.grip(d,true,10,-.2,.16)
}
function farmw(b){
  const a=PI+.49+.046*sin(b.step-.6)
  const d=b.part('hoeBack',46,-48+load(b),a)
  b.grip(d,false,19,-.48,.16,'handle');b.grip(d,true,5,-.17,.41)
}
function lca(b){
  const d=b.part('log',9,-65+load(b),.13+.044*sin(b.step-.63))
  b.grip(d,false,11,6.2,-.26);b.grip(d,true,31,6,-.22)
}
function chart(b,t){
  const look=step(.4,.56,t)*step(.81,.66,t)
  b.body(-4,-23,.11-.09*look,.37-.43*look,-1,1-look*2)
  const d=b.part('clip',43,-57+2*look,.18+.086*look,1.14)
  b.grip(d,true,6,7,.06,'clip')
  const u=t*4,line=Math.floor(u),v=u-line,back=step(.76,1,v)
  const dx=-4+8*(step(0,.76,v)-back),dy=-4+2.6*mix(line%4,(line+1)%4,back)+.52*sin(b.f*17)
  const a=-.52-.16*sin(5*b.f)
  const x=d.x+1.14*(d.c*dx-d.s*dy)-6*cos(a),y=d.y+1.14*(d.s*dx+d.c*dy)-6*sin(a)
  const pen=b.part('pen',x-7*look,y+4*look,a)
  b.grip(pen,false,0,0,-.17,'handle')
}
function bind(b,t){
  const a=b.f*2+.42,side=cos(a),rise=sin(a)
  const x=(b.opt.wrapX??47)+4*b.s,y=b.opt.wrapY??-36
  b.body(-4,-16+1.35*rise,.26+.045*side,.31+.07*rise,0,3)
  const far=side<0
  const X=x+side*10,Y=y+rise*11
  const dx=X-x,dy=Y-y
  // 卷芯走椭圆。布的一端压在伤处，另一端始终牵到卷芯。背面半圈从托手后面绕。
  b.wrapBehind=far
  const pad=b.part('strip',x-6,y,.06,1,2.6,'wrap',far?1:0)
  b.grip(pad,true,1.3,1,.42,'clip')
  b.part('strip',x,y,atan2(dy,dx),Math.hypot(dx,dy)/12,1,'ribbon',far?0:1)
  const roll=b.part('roll',X,Y,-a*1.5,1.18,1.18,'roll',far?0:1)
  b.grip(roll,false,-1,1.2,.42+.35*rise,'clip')
}
function sick(b,t){
  const roll=b.random(9)<.45?step(.22,.45,t)*step(.85,.61,t):0
  b.rollTail=true;b.tailK=.7
  b.fx=50;b.bx=57;b.fy=-8;b.by=-13;b.fo=-.42;b.bo=-.46
  b.body(24,-25-1.3*b.s,-1.79+.22*roll,-.78+.79*roll,3+5*roll,1.2-2*b.s+9*roll)
  b.p.breath*=1.8
  b.blink=max(b.blink,.68+.31*roll+.15*b.c)
  const d=b.part('slingPouch',-5,-47+2*b.s+10*roll,-.06+.29*roll)
  b.grip(d,false,7,-3,.28,'rest')
  b.far(-11+7*roll,-45+4*b.s+8*roll,-.54)
}
function teach(b,t){
  const tap=step(.14,.29,t)*step(.44,.32,t)+step(.54,.68,t)*step(.83,.71,t)
  const a=-.63+.29*b.s+.14*tap
  b.body(-3,-23,.04+.07*tap,-.14+.19*b.s)
  const d=b.part('pointer',34+7*tap,-60+3*b.s-5*tap,a)
  b.grip(d,false,1,0,a*.5,'handle')
  b.far(28+3*b.s,-45-10*tap,-.54)
}
function listen(b,t){
  const raise=step(.52,.7,t)*step(.97,.83,t)
  const doze=step(.06,.36,t)*step(.46,.39,t)
  b.sit(-.14+.58*doze-.17*raise,.05+.12*doze,1,7*doze)
  b.blink=max(b.blink,doze)
  b.h(21-17*raise,-26-68*raise,.52-2.14*raise,raise>.7?'slap':'rest')
  b.far(30,-28+2*b.s,.15)
}
function read(b,t){
  const u=step(.59,.92,t),fan=sin(u*PI)
  b.sit(.31+.05*b.s,.11,0,2+fan)
  const d=b.part('book',36,-43+1.5*b.s,-.16+.03*b.s,1.08)
  b.grip(d,true,10,5,-.12,'clip')
  if(u>0&&u<1){
    const page=b.part('page',d.x,d.y,(d.a-.42*fan)*cos(PI*u),max(.025,Math.abs(cos(PI*u)))*1.08,1.08+.52*fan,'page',1)
    page.flip=u>.5
    b.grip(page,false,9,5,-.25-.41*fan,'clip')
  }else{
    const reach=step(.41,.59,t)*step(.92,.62,t)
    b.grip(d,false,-9+18*reach,5-6*sin(PI*reach),-.25,'clip')
  }
}
export const work={chop,knock,till,pour,sow,stir,serve,cookw,docw,nurw,farmw,lca,chart,bind,sick,teach,listen,read}
