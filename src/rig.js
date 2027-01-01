import {prepare,carryPitch,holdHead,holdArms,foot as looseFoot,scruff,hangingTail,swing} from './rig-actions/lift.js'
import {drawGun,clearance} from './rig-actions/layers.js'
import {strideHead,moveCrown,tailTrig,tailBasisAt,ik,limb,bindTorso,reflect,riseY,turnState,tailX,tailY} from './rig-actions/bones.js'
// 画笔坐标，向右、向下为正。顶点依次为位置、纹理像素、光照转角的余弦和正弦、遮光。
import {sin,cos,atan2,PI,abs,min,max,rad,clamp,mix,step,curves,key,len,link} from './rig-actions/math.js'
import {standard} from './rig-actions/standard.js'
import {long} from './rig-actions/long.js'
import {parts} from './rig-actions/parts.js'
import {posture,carry,world} from './rig-actions/stance.js'
import {clipMotion} from './arms/rifle.js'
import {feedMotion} from './arms/lmg.js'
const motions={standard,long,parts,clipMotion,feedMotion}
const point=()=>[0,0]
const base=[-7,6,17,22,21],lengths=[16.5,15.5,15.5,12.5,10]
// 步长、节奏和持枪高度都从编号确定，不依赖当前帧率或随机数。
export function gait(id=0,run=false,alert=0,out={}){
  const a=sin(id*139.17),b=sin(id*59.82),c=sin(id*17.61)
  out.period=(run?.56:.9)*(1-.17*alert)*(1+.077*a)
  out.span=(run?36+7*alert:25*(1-.24*alert))*(1+.083*b)
  out.offset=id?(id*.61803398875)%1:0
  out.tail=1+.14*c;out.pitch=.05*b;out.stance=run?.375-.048*alert:.57
  return out
}
const raiseCurve=[0,0,.092,-.038,.79,1.035,.91,1,1,1]
export function readiness(t){return key(t,raiseCurve)}
export const seconds={pick:.18,held:4,drop:.32,rise:.36,prone:.36,idle:3.5,aim:5,fire:1.1,bolt:1.25,reload:3,walk:.9,run:.56,turn:.35,fall:.32,jam:1.2,hold:4,raise:1/3,lower:1/3}
export function fromSlot(s,r){
  const loading=s.rl>0,g=r?.guns[s.g],duration=60/s.G.rpm
  // 单发枪由冷却进度给整次装填计时。多发枪在两次击发间可能只更新 cd。
  const single=s.G.mag===1&&s.cyc>0&&s.cyc<1
  const progress=s.cyc>0&&s.cyc<1?s.cyc:s.cd>0?clamp(1-s.cd/duration):1
  const cycle=(g?.fire==='bolt'||g?.fire==='pump'||g?.boltTimes)&&progress>0&&progress<1
  const auto=(g?.fire==='auto'||g?.fire==='semi')&&s.rec>0
  return {gun:s.g,angle:-s.aim,shot:s.G.ammo?.[s.am]?.shot,act:loading||single?'reload':cycle?'bolt':auto?'fire':'hold',
    t:loading?clamp(1-s.rl/s.G.rl):single?s.cyc:cycle?progress:auto?clamp(1-s.cd/duration):s.cyc,rec:s.rec,mag:s.mag,duration:loading?s.G.rl:duration}
}
// 只在离线图、网格检查时建分行视图。渲染器直接读连续数组。
class Mesh{
  constructor(name,l,q,nx,ny){
    this.name=name;this.fur=/(^|_)(arm|head|cuff|coat|shoulder)$/.test(name);this.nx=nx;this.ny=ny;this.alpha=1;this.clip=null
    this.x=l.x;this.y=l.y;this.dx=l.w/q/nx;this.dy=l.h/q/ny
    this.data=new Float32Array((nx+1)*(ny+1)*7)
    for(let j=0,k=0;j<=ny;j++)for(let i=0;i<=nx;i++,k+=7){
      this.data[k+2]=l.w*i/nx;this.data[k+3]=l.h*j/ny;this.data[k+6]=1
    }
    this.plane=new Float32Array(4)
    this.reverse=false;this.slot='';this.last=null;this.clean=false;this.views=null;this.rows=null;this.sections=null;this.receiver=false;this.weapon=false;this.loose=false
  }
  get v(){return this.views??=Array.from({length:this.data.length/7},(_,i)=>this.data.subarray(7*i,7*i+7))}
  cut(x,y,nx,ny){
    const p=this.plane;p[0]=x;p[1]=y;p[2]=nx;p[3]=ny;this.clip=p
  }
}
// 每只鼠持有一个可复用工作区。再次求姿势会覆盖上次的内容。
export function createRig(r){return new Rig(r)}
class Rig{
  constructor(r){
    // 所有可选动作使用同样的工作区布局，换枪时不再为实例增删属性。
    this.freeParts=[];this.lifted=this.dangling=false;this.pieces=null;this.motion=null;this.receiver=this.barrel=this.magazine=this.ammo=this.bracing=this.contact=null
    this.wear=null;this.missing=this.hero=this.softArm=false;this.whole=true;this.turning=this.turnCache=null
    this.lowX=this.lowY=this.lowLean=this.lowHead=this.placeX=this.placeY=this.placeA=0
    this.prone=this.deck=this.restX=this.restY=this.center=this.splay=this.bagScale=this.feedUp=this.feedBack=this.boxX=this.boxY=0
    this.turnAngle=this.pull=this.pace=this.progress=this.hat=0;this.side=''
    this.ref=point();this.muzzle={};this.r=r;this.meshes=[];this.pools=Object.create(null);this.pool=this.pools.x=Object.create(null);this.count=0
    this.sp=Array.from({length:6},point);this.tail=Array.from({length:8},point)
    this.grab=point();this.joints={grab:this.grab};this.suspension=null
    for(const n of ['SN','SF','hip','hipF','hd','H','F','near','far','O','wrist','wristF','foot','footF','ankle','ankleF','el','elF','kn','knF','muzzle','nose','support','socket'])this.joints[n]=point()
    const J=this.joints
    this.bones=[this.sp,this.tail,[J.hipF,J.knF,J.ankleF],[J.SF,J.elF,J.wristF],[J.wristF,J.F],[J.hip,J.kn,J.ankle],[J.SN,J.el,J.wrist],[J.wrist,J.H],[J.hd,J.nose],[J.O,J.muzzle]]
    this.axis=new Float64Array(5)
    // 不同枪的活动件使用同一组槽位，避免换枪、换动作引起对象形状变化。
    this.events=[];this.eventPool=[];this.probe=null
    this.config=null;this.walkStats=gait();this.gait=null;this.alert=0;this.phase=0;this.bare=false;this.stance=0;this.itemReady=false
    this.partA=0;this.pump=0;this.toolX=0;this.toolY=0;this.toolA=0;this.toolScale=1;this.toolK=0
    this.lock=0;this.oldTool=false;this.atWaist=0;this.handF='stock';this.farA=0;this.socket=[0,0]
    for(const n of ['eye','sight','butt','port','pivot','handle','pocket'])J[n]=point()
    this.boltX=0;this.boltA=0;this.cover=0;this.feedX=0;this.feedY=0;this.handle=0
    this.magX=0;this.magY=0;this.magA=0;this.port=0;this.rim=0;this.height=0
    this.pressed=0;this.loadA=0;this.loadX=0;this.loadY=0
    this.t=0;this.act='';this.who='';this.gun='';this.duration=0;this.yaw=1
    this.angle=0;this.work=0;this.rec=0;this.q=1;this.hx=0;this.hy=0;this.breath=0;this.lean=0
    this.hr=0;this.c=1;this.s=0;this.nx=0;this.ny=0;this.e=0;this.gc=0;this.gs=0
    this.ox=0;this.oy=0;this.hand='';this.ha=0;this.depth=0;this.waistX=0;this.waistY=0
    this.supportFeet=[[0,0],[0,0]];this.stand=[[J.pivot,this.supportFeet[0]],[J.pivot,this.supportFeet[1]]];this.baseBones=this.bones.length
    this.tx=0;this.ty=0;this.stride=0;this.supported=false;this.foreshorten=1;this.guard=0
  }
  mesh(name,nx=1,ny=1,id=name){
    let m=this.pool[id]
    if(!m){
      if(this.side){
        const key=this.side+'_'+name,common=this.who+'_'+name
        if(this.r.layers[key])name=key
        else if(this.r.layers[common])name=common
      }
      m=this.pool[id]=new Mesh(name,this.r.layers[name],this.r.q,nx,ny)
      m.slot=id
    }
    m.reverse=false;m.clip=null;m.alpha=1;m.weapon=m.loose=false;m.receiver=false
    this.meshes[this.count++]=m
    return m
  }
  flat(name,x,y,a=0,k=1,px=0,py=0,id=name,tone=1,ky=k){
    const m=this.mesh(name,1,1,id),d=m.data,c=cos(a),s=sin(a)
    const X=(m.x-px)*k,Y=(m.y-py)*ky,dx=m.dx*k,dy=m.dy*ky
    const u=x+c*X-s*Y,v=y+s*X+c*Y
    d[0]=u;d[1]=v;d[7]=u+dx*c;d[8]=v+dx*s
    d[14]=u-dy*s;d[15]=v+dy*c;d[21]=u+dx*c-dy*s;d[22]=v+dx*s+dy*c
    d[4]=d[11]=d[18]=d[25]=c;d[5]=d[12]=d[19]=d[26]=s
    d[6]=d[13]=d[20]=d[27]=tone
    return m
  }
  // 枪身局部坐标。装填时向内转一点，托枪手、弹口和枪栓共用该变换。
  gx(x,y){return this.ox+this.gc*x*this.foreshorten-this.gs*y}
  gy(x,y){return this.oy+this.gs*x*this.foreshorten+this.gc*y}
  gunPart(name,x=0,y=0,px=0,py=0,a=0,k=1,id=name){
    const m=this.flat(name,this.gx(x,y),this.gy(x,y),this.e+a,this.q*k*(a?1:this.foreshorten),px,py,id,1,this.q*k)
    m.weapon=true;return m
  }
  frame(o={},originOnly=false){
    const {who='x',angle=0,id=0}=o,r=this.r
    const gun=o.gun||Object.keys(r.guns)[0],g=this.config=r.guns[gun],J=this.joints,B=r.bind
    if(!g)throw Error('没有武器数据 '+gun)
    let act=o.act||'hold'
    if(g.autoOpen&&(act==='fire'||act==='bolt'))act='reload'
    const motion=this.motion=motions[g.loader||g.motion||'standard']
    this.whole=true;this.magazine=this.ammo=this.contact=this.bracing=null
    this.pull=this.turnAngle=0;this.missing=!!o.missing
    this.progress=o.t??0
    this.pace=act==='reload'?o.pace??0:0
    const t=timing(this.progress,this.pace),profile=r.profiles?.[who],seg=profile?.seg||lengths
    this.who=who;this.gun=gun;this.act=act;this.t=t;this.duration=Number(o.duration)||(act==='reload'&&g.rl)||(act==='turn'&&o.motion?.25:seconds[act])
    this.receiver=this.barrel=null;this.count=0;this.events.length=0;this.bones.length=this.baseBones
    motion.begin?.(this,o)
    const pistol=!g.stock,reload=act==='reload',cycle=act==='bolt'||act==='fire',turn=act==='turn'
    const transfer=act==='raise'||act==='lower',run=act==='run'||(transfer&&o.run)||(turn&&o.motion==='run'),walk=run||act==='walk'||transfer||(turn&&o.motion==='walk')
    const alert=this.alert=transfer?readiness(act==='raise'?t:1-t):o.alert??(o.mode==='relax'?0:1)
    const fall=act==='fall'?step(0,.91,t):0
    const low=g.posture==='prone'
    const bare=this.bare=!!o.empty||!!((walk||turn)&&g.heavy&&!low)
    this.hero=who==='dd'||who==='ny'
    this.softArm=bare||this.hero&&pistol
    this.hat=o.hat??(who==='y'?'officer':bare?0:g.hat)
    // 没写就是背带、腰带和小包。营地干活的转身时照样穿着自己的围裙、大褂，空的什么都不套。
    const wear=this.wear=who==='y'?null:o.wear??null
    const dir=o.dir<0?-1:1
    this.yaw=dir*(turn&&t>=.5?-1:1)
    this.side=who==='x'?'':r.sides[who][this.yaw<0?1:0]
    const pool=this.side||'x'
    this.pool=this.pools[pool]??=Object.create(null)
    this.turning=turn?turnState(t,o.motion,this.turnCache??={}):null
    const T=this.turning
    this.dangling=false;this.grab[0]=this.grab[1]=0
    const U=this.lifted=act==='held'||act==='pick'||act==='drop'?prepare(this,o):null
    const mounted=this.supported=!!(g.posture&&!walk&&!bare&&!turn&&!fall&&(!U||U.w<1))
    const weight=mounted?(act==='rise'?1-step(0,1,t):act==='prone'?step(0,1,t):U?1-U.w:1):0
    this.prone=low?weight:0
    const stats=this.gait=walk?gait(id,run,clamp(alert),this.walkStats):null
    const phase=this.phase=T?.moving?stats.stance*(.5+4/stats.span):walk?((o.phase??(transfer?.21+t/3/gait(id,run,.5).period:t))+stats.offset)%1:t
    const f=2*PI*phase,breath=act==='idle'?sin(f):0
    const work=reload&&!bare?key(t,curves.lowerGun)*(1-.135*max(0,this.pace)):act==='jam'?.83+.035*sin(f):0
    const kick=o.rec??(act==='fire'?key(t,curves.recoil):0)
    const a=g.lob?-.36-(o.shot&&!o.rest?max(-.4,min(.1,-angle-.36)):0):act==='aim'?mix(g.angles[0],g.angles.at(-1),.5-.5*cos(f)):clampAngle(angle,g.angles)
    const squeeze=T?T.dip:0
    this.angle=a;this.work=work;this.rec=kick;this.q=g.q
    const reach=reload?step(.2,.34,t)*step(.48,.34,t):0
    const bounce=walk?cos(2*f-.64):0,impact=walk?max(0,cos(2*f-.44))**5:0
    const lift=walk?(run?mix(3.25*bounce+1.7*impact,4.35*cos(2*f-1.7)+2.1*impact,alert):(2.05*bounce+1.3*impact)*(1-.39*alert)):0
    const steep=mounted?step(.06,.86,a):0
    const seat=-21
    const reachForward=work*step(.24,.88,a)
    let hx=(pistol?-6:-8)-kick*1.4+(walk?4:mounted?1+14*steep+6*reachForward:work*1.7+3*reachForward)
    let hy=walk?(run?-26:-23)+lift+alert*(run?3:4):(pistol?-22:seat)+reach*1.7+breath*.5+5*squeeze
    let lean=walk?(run?.28:.1)+.075*alert+.023*sin(2*f-.4):
      (pistol?.07+.1*a:.12+.16*a)-.04*kick+(mounted?-.04+.036*steep:.015+.033*step(.18,.88,a))*work-.064*reach+.012*breath+.12*squeeze
    if(bare&&!walk){hx=-2;hy=-22;lean=0}
    if(this.hero&&bare&&walk&&!run){hx=-2;hy=-23.5+2.08*abs(cos(f));lean=.1+.02*sin(2*f)}
    const walkY=hy,walkLean=lean
    if(T){
      hx=mix(hx,T.hip*T.sign,T.body)
      hy+=T.moving?.18*T.hop:T.hop
      lean=mix(lean,0,T.body)
    }
    if(fall){
      hy+=13*fall;hx-=12*fall;lean+=1.03*fall
    }
    if(mounted){
      posture[g.posture](this,g,a,weight)
      hx=mix(hx,this.lowX,weight);hy=mix(hy,this.lowY,weight);lean=mix(lean,this.lowLean,weight)
    }
    if(U){
      hx=mix(hx,-4,U.w);hy=mix(hy,-31+3*U.curl,U.w)+U.squat-U.stretch
      lean=mix(lean,-.217+.032*U.wave+.06*U.curl,U.w)+.009*U.squat
    }
    this.hx=hx;this.hy=hy;this.breath=breath;this.lean=lean
    const sp=this.sp,R=this.axis
    link(sp[0],hx,hy)
    for(let i=0;i<5;i++){
      const u=R[i]=base[i]*rad+lean+.0125*i
      link(sp[i+1],sp[i][0]+seg[i]*sin(u),sp[i][1]-seg[i]*cos(u))
    }
    link(J.SN,sp[3][0]+7.828*cos(R[2]),sp[3][1]+7.828*sin(R[2])-4)
    link(J.SF,sp[4][0]+12*cos(R[3]),sp[4][1]+12*sin(R[3])+4)
    link(J.hip,sp[1][0]+4.62*cos(R[0]),sp[1][1]+4.62*sin(R[0])+2)
    link(J.hipF,sp[1][0]+2.1*cos(R[0]),sp[1][1]+2.1*sin(R[0])+2)
    if(T){
      const u=T.body,side=bare?1:T.sign*(1-2*step(.51,.67,t))
      J.SN[0]=mix(J.SN[0],hx-13*side,u);J.SF[0]=mix(J.SF[0],hx+13*side,u)
      J.hip[0]=mix(J.hip[0],hx-8,T.base);J.hipF[0]=mix(J.hipF[0],hx+8,T.base)
    }
    let hr=walk?mix((run?.005:.07)+.083*sin(f+.51*id),run?.056:.21+.48*a,alert)+.022*sin(2*f-.9)*(1-alert):
      mix(((pistol?6:13)+a*(pistol?30:34))*rad,.28+.15*reach,work)-.05*kick+.023*breath+.24*squeeze
    const hd=link(J.hd,sp[5][0]+7.5*sin(R[4]+.25)+(pistol?0:1.5)-kick-8*work-3*squeeze,
      sp[5][1]-7.5*cos(R[4]+.25)+(pistol?1:4.5)-kick-2*work-(.6+.36*alert)*lift+3*squeeze)
    const dip=reload?key(t,curves.weightShift):0
    const loose=walk?.218+.058*sin(f-.35)+.045*bounce+(.035*(run?1:0)):0
    const ready=!walk?0:run?-.348+.061*sin(f-.4)-.069*bounce+(g.sight[1]<-10?.08:0):a+.024*sin(f-.37)
    const pitch=walk?mix(loose,ready,alert)+stats.pitch*(1-.65*alert):mix(a,(pistol?-.12:-.304)+.03*dip,work)
    this.e=mounted?mix(.14,this.placeA,weight):pitch-(pistol?.16:g.lob?.08:.032)*kick+.17*squeeze
    if(fall&&!mounted)this.e=mix(this.e,-.03,fall)
    if(T)this.e=mix(pitch,-PI/2,T.raise)
    if(U)this.e=carryPitch(this,U,this.e)
    const c=cos(this.e),s=sin(this.e)
    this.gc=c*g.q;this.gs=s*g.q
    this.foreshorten=mounted||g.hinge?1:1-.057*work
    const bx=J.SN[0]+1.1-1.3*kick,by=J.SN[1]+1.4+.5*kick
    link(J.pocket,bx,by)
    let x,y
    if(pistol){
      x=hx+16.5+26*lean+(26-3*kick)*cos(a)-g.grip[0]*this.gc+g.grip[1]*this.gs
      y=hy-47.5+9*lean+(26-3*kick)*sin(a)-g.grip[0]*this.gs-g.grip[1]*this.gc
    }else{
      x=bx-g.stock[0]*this.gc+g.stock[1]*this.gs
      y=by-g.stock[0]*this.gs-g.stock[1]*this.gc
    }
    if(walk){
      const off=pistol?13:0
      x=mix(hx+35+off+2.4*sin(f),run?hx+35+off+3*sin(f):x,alert)
      y=mix(hy-30+2.5*sin(f-.2)+1.2*bounce,run?hy-25+1.6*sin(f-.2)+1.6*bounce:y,alert)
    }else if(!mounted&&work){
      x=mix(x,hx+(pistol?41:38)+.6*sin(3*f),work)
      y=mix(y,hy-(pistol?21.5:24.5)+1.65*dip+.4*sin(3*f),work)
    }else if(mounted){
      x=mix(x,this.placeX,weight);y=mix(y,this.placeY,weight)
    }
    if(T){
      // 枪握把沿胸前的弧线收起，枪身绕握把转。枪到正中时，两爪仍按同一个枪轴解算。
      const holding=T.raise,high=hy-(pistol?32:25)
      x=mix(x,T.sign*(T.hip+19-36*step(.51,.71,t))+T.face*11-g.grip[0]*this.gc+g.grip[1]*this.gs,holding)
      y=mix(y,high-g.grip[0]*this.gs-g.grip[1]*this.gc,holding)
    }
    if(fall&&!mounted){x=mix(x,41,fall);y=mix(y,-22,fall);hr+=.42*fall}
    this.guard=this.partA=this.pump=this.toolK=this.atWaist=0;this.toolScale=1;this.oldTool=false
    this.ox=x;this.oy=y
    if(!g.posture&&!bare&&!walk&&!fall)carry(this,g,a,(U?1-U.w:1)*(1-work)*(1-(T?.raise||0))*(1-Math.min(1,abs(kick))))
    if(U&&!bare){
      const rx=g.grip[0]+(g.stock?4:0),ry=g.stock?.4:g.grip[1]
      this.ox=mix(this.ox,hx+30-3*U.curl-this.gc*rx+this.gs*ry,U.w)
      this.oy=mix(this.oy,hy-28-5*U.curl-this.gs*rx-this.gc*ry,U.w)
    }
    const opening=cycle||reload?clearance(this,g,t,cycle,reload)||0:0
    x=this.ox;y=this.oy;link(J.O,x,y)
    if(originOnly)return this
    const tip=g.muzzle,S=g.sight
    link(J.sight,this.gx(S[0],S[1]),this.gy(S[0],S[1]))
    link(J.port,this.gx(g.port[0],g.port[1]),this.gy(g.port[0],g.port[1]))
    if(g.stock)link(J.butt,this.gx(g.stock[0],g.stock[1]),this.gy(g.stock[0],g.stock[1]));else link(J.butt,x,y)
    if(mounted){
      const stockX=J.butt[0],stockY=J.butt[1]
      link(J.pocket,stockX,stockY)
      const w=weight*(1-.4*work)
      J.SN[0]=mix(J.SN[0],stockX-1.1,w);J.SN[1]=mix(J.SN[1],stockY-1.4,w)
      if(low){
        // 枪托埋进腋下。肘从胸口外侧绕到扳机，肩根不能落在脸上。
        J.SN[0]-=weight*(7+9*work)
        J.SN[1]-=weight*(4+1.5*work)
        J.SN[1]=mix(J.SN[1],min(-15,J.SN[1]),weight)
        hr=mix(hr,this.lowHead,weight)
        hd[0]=mix(hd[0],x-17-(g.reload==='top'?15:8)*work,weight)
        hd[1]=mix(hd[1],y-22-9*work-5*this.e,weight)
        J.SF[0]=mix(J.SF[0],x-5,weight);J.SF[1]=mix(J.SF[1],y-5,weight)
      }else{
      hr=mix(.195+.63*a,.18+.09*reach,work)
      const distance=J.sight[0]-J.butt[0],z=J.sight[1]-J.butt[1]
      const behind=distance*c+z*s-16.3
      const eyeX=J.sight[0]-behind*c+10.8*s,eyeY=J.sight[1]-behind*s-10.8*c
      const back=g.reload==='top'||g.reload==='pan'?15:9
      hd[0]=mix(eyeX-9.94*cos(hr)-4.97*sin(hr),sp[5][0]-back-6*steep,work)
      hd[1]=mix(eyeY-9.94*sin(hr)+4.97*cos(hr),sp[5][1]-9-2*steep,work)
      }
    }
    if(!mounted&&!walk&&!pistol&&!bare&&!turn&&!fall){
      // 高照门和低照门的贴腮量不同。只修正垂直于瞄准轴的分量。
      const dx=J.sight[0]-hd[0]-9.94*cos(hr)-4.97*sin(hr)
      const dy=J.sight[1]-hd[1]-9.94*sin(hr)+4.97*cos(hr)
      const h=c*dy-s*dx,d=(min(0,h-5)+max(0,h-15))*(1-work)*(1-opening)*(U?1-U.w:1)
      hd[0]-=s*d;hd[1]+=c*d
    }
    if(this.hero&&bare&&walk&&!run){hr=.122;hd[1]=sp[5][1]-6+.8*cos(2*f)}
    if(bare&&!walk){hr=.157;hd[0]=sp[5][0]+4.35;hd[1]=sp[5][1]-6.1-.5*breath}
    if(T){
      if(T.moving)strideHead(this,seg,base,walkLean,hr,lift,walkY,pistol,this.hero&&bare&&!run)
      hd[0]=mix(hd[0],T.sign*(T.hip+T.gaze*7),T.head)
      hd[1]-=3*T.body
      hr=mix(hr,0,T.head)
    }
    if(U)hr=holdHead(this,U,hr)
    this.hr=hr;this.c=cos(lean-.12);this.s=sin(lean-.12)
    this.nx=hd[0]-(hx+this.c*(B.hd[0]+8)-this.s*(B.hd[1]+21))
    this.ny=hd[1]-(hy+this.s*(B.hd[0]+8)+this.c*(B.hd[1]+21))
    link(J.muzzle,this.gx(tip[0],tip[1]),this.gy(tip[0],tip[1]))
    link(J.near,this.gx(g.grip[0],g.grip[1]),this.gy(g.grip[0],g.grip[1]))
    link(J.far,this.gx(g.support[0],g.support[1]),this.gy(g.support[0],g.support[1]))
    link(J.F,J.far[0],J.far[1]);link(J.H,J.near[0],J.near[1])
    this.hand='trigger';this.handF='stock';this.ha=this.farA=this.e;this.depth=0
    this.waistX=hx+10+4*max(0,this.pace);this.waistY=hy-15-4*max(0,this.pace)
    if(this.prone){
      this.waistX+=12*this.prone;this.waistY+=15*this.prone
    }
    if(bare){
      const arm=run?9:walk?5:0
      this.hand=this.handF='rest';this.ha=.32+.2*cos(f);this.farA=.25-.15*cos(f)
      link(J.H,J.SN[0]+14-arm*cos(f),J.SN[1]+12-3*cos(f))
      link(J.F,J.SF[0]+14+arm*cos(f),J.SF[1]+11+3*cos(f))
    }else{
      if(reload||cycle)motion.action(this,reload)
      if(g.hinge&&this.partA){
        const [u,v]=g.hinge,ac=this.e+this.partA,dx=tip[0]-u,dy=tip[1]-v
        link(J.muzzle,this.gx(u,v)+g.q*(dx*cos(ac)-dy*sin(ac)),this.gy(u,v)+g.q*(dx*sin(ac)+dy*cos(ac)))
      }
      if(this.hand==='trigger')this.depth=0
    }
    if(bare&&!run){
      const u=walk?cos(f):0
      link(J.H,walk?24-5*u:25,walk?-54-2*u:-59-.5*breath)
      link(J.F,walk?31+5*u:32,walk?-57+2*u:-62-.5*breath)
    }
    if(T&&bare){
      this.ha=mix(this.ha,.72,T.body);this.farA=mix(this.farA,2.42,T.body)
      link(J.H,mix(J.H[0],hx-5,T.body),mix(J.H[1],hy-29,T.body))
      link(J.F,mix(J.F[0],hx+6,T.body),mix(J.F[1],hy-29,T.body))
    }
    motion.pose?.(this,o)
    // 长行程装填先送肩胛和上胸，余下距离才由肘去够。腰带和支撑点不跟手走。
    this.tx=this.ty=0
    if(reload&&!bare){
      const dx=J.H[0]-5.2*cos(this.ha)-J.SN[0],dy=J.H[1]-5.2*sin(this.ha)-J.SN[1]
      const fx=J.F[0]-5.2*cos(this.farA)-J.SF[0],fy=J.F[1]-5.2*sin(this.farA)-J.SF[1]
      const l=len(dx,dy),l2=len(fx,fy)
      const r=clamp(work)*max(0,l-28)/max(1,l),u=clamp(work)*max(0,l2-31)/max(1,l2)
      this.tx=min(15,dx*r+max(0,fx*u-dx*r)*.79)
      this.ty=max(-6,min(8,dy*r+.27*fy*u))
      for(let i=2;i<6;i++){
        const w=i===2?.37:i===5?.32:i===4?.79:1
        sp[i][0]+=this.tx*w;sp[i][1]+=this.ty*w
      }
      J.SN[0]+=this.tx;J.SN[1]+=this.ty
      J.SF[0]+=this.tx;J.SF[1]+=this.ty
      hd[0]+=.18*this.tx;hd[1]+=.2*this.ty
    }
    if(fall)this.waistX+=12*fall
    if(!U||!U.w)motion.adjust?.(this,walk)
    if(U)holdArms(this,U)
    if(T?.moving)moveCrown(this,this.hr)
    if(U&&U.tail)hangingTail(this);else this.spineTail(f,walk,run,squeeze)
    if(mounted&&!low&&(!U||U.w===0))this.flat('bags',this.center,0,0,1.24,0,0,'bags',1,1.24*this.bagScale)
    motion.behind?.(this,o)
    const view=T?.trunk
    if(!view)this.leg(true,walk,run)
    if(!view)this.farArm()
    if(who==='y'){
      if(view)this.turnBody(view+'back')
      else this.body('back')
    }
    if(view)this.turnBody(view+'body')
    else this.body('body')
    if(view)this.leg(true,walk,run)
    this.leg(false,walk,run)
    if(view){
      if(wear!=='')this.turnBody(!wear||wear==='strap'?view+'strap':wear)
      if(who==='y')this.turnBody(view+'coat')
    }else{
      if(who!=='y'&&wear!=='')this.body(wear||'strap')
      if(!this.hero&&wear===null)this.body('waist')
    }
    if(!this.hero&&wear===null)this.flat('pouch',this.waistX-2-(T?8*T.base:0),this.waistY+3+(walk?1.25*bounce:0),.14+(walk?.13*sin(f):0),1.1)
    const inFront=this.prone>.65||T&&!bare&&T.raise>.19&&t<.59
    if(inFront)this.head(f,walk,run)
    if(view)this.farArm()
    drawGun(this,mounted,weight,reload,cycle)
    if(who==='y'&&!view)this.flat('shoulder',J.SN[0]-1.4,J.SN[1],this.lean)
    this.arm(false)
    const nearArm=this.meshes[--this.count]
    this.meshes[this.count++]=nearArm.sections[0]
    if(!inFront)this.head(f,walk,run)
    if(this.freeParts.length||bare)this.paw('p_')
    const da=atan2(J.wrist[1]-J.el[1],J.wrist[0]-J.el[0])-this.ha
    this.flat('cuff',J.wrist[0],J.wrist[1],this.ha+.52*atan2(sin(da),cos(da)),1,-5.2,0)
    this.meshes[this.count++]=nearArm.sections[1]
    for(let i=0;i<this.freeParts.length;i++)this.meshes[this.count++]=this.freeParts[i]
    this.paw('f_')
    if(who==='y'&&!view)this.body('coat')
    motion.front?.(this,o)
    this.meshes.length=this.count
    if(U)swing(this)
    if(this.yaw!==1)this.flip()
    world(this,o)
    return this
  }
  // 脊柱各节共享整体倾角，颈根另加头部位移。先在行上求权重，再横向铺毛。
  body(name){
    const skin=name==='body',pin=skin&&this.lifted,m=pin?this.mesh(name,16,18,'scruff'):this.mesh(name,skin?5:2,skin?10:6),d=m.data,hd=this.joints.hd
    // 站定拉栓时手臂在动，躯干经常保持原姿。只有所有变形和阴影参数相同才复用。
    const last=m.last??=new Float64Array(12)
    if(m.clean&&last[0]===this.hx&&last[1]===this.hy&&last[2]===this.c&&last[3]===this.s&&
        last[4]===this.nx&&last[5]===this.ny&&last[6]===this.tx&&last[7]===this.ty&&
        last[8]===this.breath&&last[9]===this.prone&&(!skin||last[10]===hd[0]&&last[11]===hd[1]))return
    last[0]=this.hx;last[1]=this.hy;last[2]=this.c;last[3]=this.s;last[4]=this.nx;last[5]=this.ny
    last[6]=this.tx;last[7]=this.ty;last[8]=this.breath;last[9]=this.prone;last[10]=hd[0];last[11]=hd[1]
    m.clean=true
    const rows=m.rows??=bindTorso(m)
    for(let j=0,k=0;j<=m.ny;j++){
      const z=4*j,y=rows[z],b=(.72-.43*this.prone)*rows[z+1]
      const drift=rows[z+2]*(1-.62*this.prone)
      const x0=this.hx-this.s*y+this.nx*b+this.tx*drift,y0=this.hy+this.c*y+this.ny*b+this.ty*drift
      const baseY=y0+this.prone*(.13*(this.hy-y0)+4.5*drift),slope=this.s*(1-.13*this.prone)
      const air=.019*this.breath*rows[z+3]
      for(let i=0;i<=m.nx;i++,k+=7){
        const x=m.x+i*m.dx
        const X=d[k]=x0+this.c*(x+8)+(x+5)*air,Y=d[k+1]=baseY+slope*(x+8)
        d[k+4]=this.c;d[k+5]=this.s
        if(skin){
          const u=(X-hd[0])/17,v=(Y-hd[1]-18)/8
          d[k+6]=v>3?1:1-.28*Math.exp(-u*u-v*v)
        }
      }
    }
    if(pin)scruff(this,m)
  }
  turnBody(name){
    // 围裙、大褂只有侧身一张。转过来的那一瞬把它挪到正中，系带收在身子以内。
    const own=name.startsWith('E_'),T=this.turning,m=this.mesh(name,5,10,own?T.trunk+name:name),d=m.data
    const cx=own?m.x+m.dx*2.5+(name==='E_labcoat'?0:7):0
    const back=name.endsWith('back'),coat=back||name.endsWith('coat')
    const bag=this.who==='ny'&&name==='front_strap'
    for(let j=0,k=0;j<=m.ny;j++){
      const y=m.y+j*m.dy+(own?21:0),u=step(-6,-68,y)
      const mid=mix(this.hx,this.joints.hd[0],u*.81)
      const sweep=coat?-T.tail*T.sign*(1-u)**2*18*sin(PI*T.t):0
      for(let i=0;i<=m.nx;i++,k+=7){
        const x=own?max(-26,m.x+i*m.dx-cx):m.x+i*m.dx
        const slide=bag?(17-10*u)*(1-T.sign*(1-2*step(.396,.622,T.t))):0
        d[k]=mid+x*(back?.58:1)-(T.trunk==='q_'?6*u:0)+sweep+slide
        d[k+1]=this.hy+y-(back?11*(1-u):0)-(coat?abs(sweep)*.24:0)
        d[k+4]=1;d[k+5]=0
      }
    }
  }
  head(f,walk,run){
    const J=this.joints,h=J.hd,B=this.r.bind.hd,a=this.hr,c=cos(a),s=sin(a)
    const x=h[0],y=h[1],flap=-.24*this.rec+.08*sin(2*f)+.12*this.work-(run?.46:walk?.16:0)
    const T=this.turning
    if(T?.portrait||this.lifted?.peek){
      const layer=T?.portrait||'q_',q=layer==='q_',side=T?T.headSign*T.sign:1,off=q?4:0
      const start=this.count
      const ear=(j,far)=>this.flat('ear',x+j*(q?14:15)-off*.22,y-(far?12:9),j===1?.83:-.08,far?.84:.96,B[0]-5.832,B[1]-9.288,'viewEar'+j)
      if(q)ear(1,true)
      this.flat(layer+'head',x,y)
      if(this.hat){
        // 没有正面图的帽子就用侧面那张，帽子中线对着头顶。
        const id=layer+'hat'+this.hat,own=!this.r.layers[id],l=own&&this.r.layers['hat'+this.hat]
        this.flat(own?'hat'+this.hat:id,x,y+(this.hat===2?-3:-1),0,1,own?l.x+l.w/this.r.q/2:0,own?B[1]:0,id)
      }
      ear(-1,false)
      if(!q)ear(1,false)
      if(side<0)for(let i=start;i<this.count;i++)reflect(this.meshes[i],x)
      link(J.eye,x+side*(q?-1:-10),y-4.5)
      link(J.nose,x+side*(q?17:0),y+4)
      return
    }
    const ex=x-5.832*c+9.288*s,ey=y-5.832*s-9.288*c
    const start=this.count
    this.flat('earF',x+5.832*c+15.768*s-(this.hat?0:2.4),y+5.832*s-15.768*c+(this.hat?0:2.9),a+flap,.99,B[0]+5.832,B[1]-15.768)
    this.flat('head',x,y,a,1,B[0],B[1])
    if(this.hat)this.flat('hat'+this.hat,x,y,a,1,B[0],B[1])
    this.flat('ear',ex,ey,a+flap+(this.hat?0:.11),this.hat?1:.92,B[0]-5.832,B[1]-9.288)
    const blink=this.act==='idle'?Math.exp(-(((this.t-.67)/.021)**2)):this.rec*.55
    const dx=J.H[0]-x,dy=J.H[1]-y,l=this.work/max(1,len(dx,dy)),look=T?1.48*step(.01,.11,T.t)*step(.28,.15,T.t):0
    link(J.eye,x+9.94*c+4.97*s+dx*l*.85-look,y+9.94*s-4.97*c+dy*l*1.1+blink)
    this.flat(blink>.87?'lid':'eye',x+9.94*c+4.97*s+dx*l*.85-look,y+9.94*s-4.97*c+dy*l*1.1+blink,a,1,B[0]+9.94,B[1]-4.97,undefined,1,blink>.87?1:1-blink)
    link(J.nose,x+31*c,y+31*s)
    if(T&&T.sign!==T.headSign){
      for(let i=start;i<this.count;i++)reflect(this.meshes[i],x)
      J.eye[0]=2*x-J.eye[0];J.nose[0]=2*x-J.nose[0]
    }
  }
  leg(far,walk,run){
    const J=this.joints,A=far?J.hipF:J.hip,D=far?J.ankleF:J.ankle,C=far?J.knF:J.kn
    let x=(far?12:-8)+(this.supported?step(.06,.86,this.angle)*6:0),y=far?-3.4:0,a=0
    if(this.turning){
      const T=this.turning,first=far===(T.sign>0),u=first?step(.1,.49,T.t):step(.52,.92,T.t)
      this.stride=0
      const bell=sin(PI*u)
      // 主角空手时收脚更紧。只有抬起的那只脚改变横向落点，首尾与原站姿相同。
      const close=this.hero&&this.bare&&!T.moving
      const near=close?1:8,back=close?11:12
      x=(first?mix(back,near,u):-mix(near,back,u))*T.sign
      y=(first?-3.4*(1-u):-3.4*u)-(T.moving?14:9)*bell
      if(T.moving){
        // 第一脚落稳后再抬另一脚，正在支撑的脚始终位于地面。
        y=-(first?3.4*step(.26,.05,T.t):3.4*step(.73,.95,T.t))-14*bell
      }
      a=.38*bell
      if(T.moving&&far){
        const {span,stance}=this.gait,phase=this.phase+.5
        const k=clamp((phase-stance)/(1-stance)),h=sin(PI*k)**2
        const w=first?step(.49,0,T.t):step(.52,1,T.t)
        x=mix(x,4+span*(step(0,1,k)-.5),w)
        y=mix(y,-3.4-(run?15+5*this.alert:10)*h,w)
        a=mix(a,(run?.6:.35)*h*(1-1.35*k),w)
      }
    }else if(walk){
      const t=(this.phase+(far?.5:0))%1,{stance,span}=this.gait
      const u=clamp((t-stance)/(1-stance)),air=sin(PI*u)
      // 支撑期脚相对地面的速度为零。世界位移由调用者按 stride 应用。
      this.stride=span/stance
      x=(far?4:-4)+span*(t<stance?.5-t/stance:step(0,1,u)-.5)
      y-=(run?15+5*this.alert:10)*air*air
      a=(run?.6:.35)*air*air*(1-1.35*u)
    }else{this.stride=0;if(this.hero&&this.bare)x=far?11:-1}
    if(this.prone){
      const u=far?step(0,.56,this.prone):step(.39,.97,this.prone)
      x=mix(x,far?-34:-44,u);y-=6*sin(PI*u)**2
    }
    if(this.lifted){const u=this.lifted;looseFoot(this,far,x,y,a);x=u.x;y=u.y;a=u.a}
    link(far?J.footF:J.foot,x,y)
    const T=this.turning
    const turnFoot=T?(far===(T.sign>0)?step(.1,.32,T.t)*step(.49,.32,T.t):step(.52,.73,T.t)*step(.92,.73,T.t)):0
    const foot=this.flat(far?'footF':'foot',x,y,a,1-.62*turnFoot,0,0,undefined,1,1)
    if(T){
      const first=far===(T.sign>0)
      if((first?T.t>.32:T.t>.73)!==(T.sign<0))reflect(foot,x)
    }
    link(D,x-.5*cos(a)+5.4*sin(a),y-.5*sin(a)-5.4*cos(a))
    ik(C,A,D,true)
    if(T){
      const u=T.base
      const k=(far?1:-1)*.125
      C[0]=mix(C[0],(A[0]+D[0])*.5+(D[1]-A[1])*k,u)
      C[1]=mix(C[1],(A[1]+D[1])*.5-(D[0]-A[0])*k,u)
    }
    limb(this,far?'legF':'leg',A,C,D,true,far)
  }
  farArm(){
    this.arm(true)
    if(this.bare||this.dangling){
      if(this.turning?.trunk){
        const skin=this.meshes[this.count-1].data
        for(let i=6;i<skin.length;i+=7)skin[i]=1.3
      }else{
        const skin=this.meshes[this.count-1].data
        for(let i=6;i<skin.length;i+=7)skin[i]=1
      }
      const J=this.joints
      this.flat('p_rest',J.F[0],J.F[1],this.farA,.92,0,0,'farPalm',.83)
      this.flat('f_rest',J.F[0],J.F[1],this.farA,.92,0,0,'farFingers',.83)
    }
  }
  arm(far){
    const J=this.joints,A=far?J.SF:J.SN,H=far?J.F:J.H,D=far?J.wristF:J.wrist,C=far?J.elF:J.el
    const a=far?this.farA:this.ha
    const dy=far?1.2:this.guard
    link(D,H[0]-5.2*cos(a)-dy*sin(a),H[1]-5.2*sin(a)+dy*cos(a))
    ik(C,A,D,false)
    // 伏地时肘尖沿地面展开。膝盖和掌心的接触点仍由各自的约束决定。
    if(this.prone&&C[1]>-8){
      const mx=(A[0]+D[0])*.5,my=(A[1]+D[1])*.5
      const k=mix(1,clamp((-8-my)/max(.001,C[1]-my)),this.prone)
      C[0]=mx+(C[0]-mx)*k;C[1]=my+(C[1]-my)*k
    }
    if(this.turning&&this.bare&&far){
      const u=this.turning.body
      C[0]=mix(C[0],A[0]+D[0]-C[0],u)
      C[1]=mix(C[1],A[1]+D[1]-C[1],u)
    }
    limb(this,this.softArm?(far?'looseF':'loose'):(far?'armF':'arm'),A,C,D,false,far)
  }
  // 近臂分两层提交。初次绑定分配两块连续的顶点区，之后直接写入，只复制肘部公共一列。
  armPanels(src){
    const panels=[]
    for(const id of ['upper','fore']){
      const m=this.mesh(this.softArm?'loose':'arm',6,4,this.softArm?'loose'+id:id)
      this.count--
      for(let i=0;i<=4;i++){
        const p=(13*i+6*panels.length)*7
        m.data.set(src.data.subarray(p,p+49),i*49)
      }
      panels.push(m)
    }
    return panels
  }
  paw(side){
    const H=this.joints.H,a=this.ha
    if(this.hand!=='guard'){this.flat(side+this.hand,H[0],H[1],a);return}
    // 虎口贴住漏夹，掌根沿拉机柄停住。横向的权重让拇指能独立压下。
    const m=this.mesh(side+this.hand,6,2),c=cos(a),s=sin(a)
    const d=m.data
    for(let j=0,k=0;j<=2;j++)for(let i=0;i<=6;i++,k+=7){
      const x=m.x+i*m.dx,y=m.y+j*m.dy+this.guard*step(-.4,-5.2,x)
      d[k]=H[0]+c*x-s*y;d[k+1]=H[1]+s*x+c*y
      d[k+4]=c;d[k+5]=s
    }
  }
  spineTail(f,walk,run,squeeze){
    const m=this.mesh('tail',20,1),d=m.data
    const amp=walk?(run?9:5)*this.gait.tail*(1-.32*this.alert):4
    const sway=walk?mix(run?6:1,run?22:18,this.alert):0
    // 用原尾巴中线的高度差把警戒时的下垂拉平，截面厚度保持不变。
    const straight=walk?clamp(this.alert):0
    const sn=sin(f),cs=cos(f),tailBasis=m.rows??=tailTrig(m)
    const end=7*(m.nx+1)
    for(let i=0;i<=m.nx;i++){
      const x=m.x+m.dx*i,u=clamp((-19-x)/76),z=4*i,v=tailBasis[z],b=tailBasis[z+1]
      const dx=this.hx+8+u*u*((run?7:3)*(sn*v+cs*b)+3*this.work+14*squeeze)
      const dy=(this.hy+21)*(1-u)+u*((sn*v-cs*b)*amp+this.work*4+this.rec*4-sway)+straight*tailBasis[z+2]
      const k=i*7
      d[k]=d[k+end]=x+dx;d[k+1]=m.y+dy;d[k+end+1]=m.y+m.dy+dy
      d[k+4]=d[k+end+4]=1;d[k+5]=d[k+end+5]=0;d[k+6]=d[k+end+6]=tailBasis[z+3]
    }
    for(let i=0;i<8;i++){
      const x=tailX[i],u=clamp((-19-x)/76),a=sn*tailBasisAt[2*i],b=cs*tailBasisAt[2*i+1]
      link(this.tail[i],x+this.hx+8+u*u*((run?7:3)*(a+b)+3*this.work+14*squeeze),tailY[i]+(this.hy+21)*(1-u)+u*((a-b)*amp+this.work*4+this.rec*4-sway)+straight*riseY[i])
    }
    const T=this.turning
    if(T){
      // 尾巴在臀部之后扫过纵深，留住尾尖的惯性和尾根厚度。
      const y=(T.tail<0?-1:1)*max(.014,abs(T.tail))*T.sign
      const X=x=>this.hx+(x-this.hx)*y
      const Y=x=>-18*(1-y*y)*step(-12,-95,x)
      for(let i=0;i<d.length;i+=7){d[i+1]+=Y(d[i]);d[i]=X(d[i])}
      for(const p of this.tail){p[1]+=Y(p[0]);p[0]=X(p[0])}
      m.reverse=y<0
    }
  }
  flip(){
    for(let i=0;i<this.count;i++){
      this.meshes[i].clean=false
      const d=this.meshes[i].data
      for(let k=0;k<d.length;k+=7)d[k]*=this.yaw
      const clip=this.meshes[i].clip
      if(clip){clip[0]*=-1;clip[2]*=-1}
    }
    for(const p of this.sp)p[0]*=this.yaw
    for(const p of this.tail)p[0]*=this.yaw
    for(const k in this.joints)this.joints[k][0]*=this.yaw
    if(this.config.pivot)for(const pt of this.supportFeet)pt[0]*=this.yaw
  }
  // 以下路径的每个落点都在枪、腰或物件的坐标中，停顿期间仍跟着该物件移动。
  target(x,y,type,a=this.e){
    link(this.joints.H,x,y);this.hand=type;this.ha=a
  }
  move(a,b,x,y,type,ang=this.e){
    if(this.t<a)return
    const u=step(a,b,this.t),H=this.joints.H
    this.target(mix(H[0],x,u),mix(H[1],y,u),u>.43?type:this.hand,mix(this.ha,ang,u))
  }
  reach(a,b,x,y,type,ang=this.e){
    this.move(a,b,this.gx(x,y),this.gy(x,y),type,ang)
  }
  returnGrip(a,b){
    const p=this.joints.near
    this.move(a,b,p[0],p[1],'trigger')
    if(this.t>b)this.depth=0
  }
  // 与 shots 的 cs 粒子一样，向上为正。这里给释放事件，不模拟触地、寿命或淡出。
  eject(part,x,y,at,vx,vy,k,spin,px=0,py=0){
    if(this.t<at)return
    const i=this.events.length,ev=this.eventPool[i]??={}
    if(ev.gun!==this.gun||ev.angle!==this.angle||ev.act!==this.act||ev.key!==at||ev.part!==part||ev.who!==this.who||ev.pace!==this.pace||ev.dir!==this.yaw){
      const p=this.probe??=new Rig(this.r)
      const progress=timing(at,this.pace,true)
      p.frame({act:this.act,gun:this.gun,t:progress,angle:this.angle,who:this.who,pace:this.pace},true)
      Object.assign(ev,{k:'cs',gun:this.gun,angle:this.angle,act:this.act,at:progress,key:at,who:this.who,dir:this.yaw,pace:this.pace,part,x:this.yaw*p.gx(x,y),y:-p.gy(x,y),vx:vx*this.yaw,vy:-vy,r:-p.e*this.yaw,vr:-spin*this.yaw,s:this.q*k,px,py})
    }
    this.events.push(ev)
  }
  // 在两次采样之间跨过释放点时调用一次。循环由外部切分。
  emitAfter(previous,emit){
    for(const event of this.events)if(event.at>previous)emit(event)
  }
}
const clampAngle=(x,A)=>max(A[0],min(A[A.length-1],x))

// 装填开始时选一次节奏。表中是原动作进度、快装和慢装的外部进度，反查同一条曲线用于抛出。
const beat=[
  0,0,0, .04,.013,.055, .14,.135,.13, .22,.222,.18, .31,.34,.33,
  .345,.378,.42, .405,.44,.50, .47,.53,.565, .51,.571,.585,
  .535,.579,.613, .66,.714,.692, .7,.73,.75, .78,.806,.795, .9,.914,.87, 1,1,1
]
export function timing(p,pace=0,inverse=false){
  if(!pace)return p
  const k=pace>0?1:2,w=abs(pace)
  let a=0,b=0
  for(let i=3;i<beat.length;i+=3){
    const x=beat[i],y=mix(x,beat[i+k],w),from=inverse?x:y,to=inverse?y:x
    if(p<=from)return mix(b,to,clamp((p-a)/(from-a)))
    a=from;b=to
  }
  return 1
}
