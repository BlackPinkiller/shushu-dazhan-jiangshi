// 逻辑只负责给进度。把帧内穿过释放点的比例换成真实秒，弹壳交出去后不再读取装填速度。
import {world} from './rig-actions/stance.js'
import {createRig,fromSlot,seconds} from './rig.js'
import {clamp,mix as lerp,step} from './rig-actions/math.js'
const smooth=x=>step(0,1,x)
export const reloadPace=seconds=>seconds<1?clamp((1-seconds)*3):-clamp((seconds-3.5)/2.5)

function capture(P){
  const meshes=new Map(),joints={}
  for(const m of P.meshes){
    if(!m.slot.includes('spent_'))meshes.set(m.slot,m.data.slice())
  }
  for(const k in P.joints)joints[k]=P.joints[k].slice()
  return {meshes,joints,age:0,gun:P.gun}
}
// 只在打断那一帧保留网格。以同一条皮的顶点接姿势，不叠画第二只鼠。
// 换握法时掌指的纹理尺寸不同，按腕点带过去，不能在两张手形之间插值纹理坐标。
function settle(P,snap,u){
  if(P.lifted)rebind(P,snap)
  const h=P.joints.H,f=P.joints.F
  for(const m of P.meshes){
    if(P.turning?.moving&&m.slot.startsWith("foot"))continue
    m.clean=false
    const near=/^[pf]_/.test(m.name),far=m.name==='p_stock'||m.name==='f_stock'||m.slot==='farPalm'||m.slot==='farFingers'
    const a=snap.meshes.get(m.slot)??snap.meshes.get(m.slot.replace('looseupper','upper').replace('loosefore','fore').replace('looseF','armF')),d=m.data
    if(near){
      const from=far?snap.joints.F:snap.joints.H,to=far?f:h
      for(let k=0;k<d.length;k+=7){
        d[k]+=(from[0]-to[0])*(1-u)
        d[k+1]+=(from[1]-to[1])*(1-u)
      }
    }else if(a&&a.length===d.length){
      for(let k=0;k<d.length;k+=7){
        d[k]=lerp(a[k],d[k],u);d[k+1]=lerp(a[k+1],d[k+1],u)
        const x=lerp(a[k+4],d[k+4],u),y=lerp(a[k+5],d[k+5],u),l=Math.hypot(x,y)||1
        d[k+4]=x/l;d[k+5]=y/l
      }
    }else if(m.weapon||m.name===P.config.item||m.name==='slide'||m.name==='knob'){
      // 新添的随枪附件从枪身原点进入，避免提前停在终点。
      for(let k=0;k<d.length;k+=7){
        d[k]+=(snap.joints.O[0]-P.joints.O[0])*(1-u)
        d[k+1]+=(snap.joints.O[1]-P.joints.O[1])*(1-u)
      }
    }
  }
  for(const k in P.joints)if(!(P.turning?.moving&&k.startsWith("foot")))for(let i=0;i<2;i++)P.joints[k][i]=lerp(snap.joints[k]?.[i]??P.joints[k][i],P.joints[k][i],u)
  if(P.lifted){
    const d=P.meshes.find(m=>m.slot==='scruff').data
    P.grab[0]=d[P.grabVertex];P.grab[1]=d[P.grabVertex+1]
  }
}
// 旧姿势的躯干和尾巴网格分辨率不同，按纹理位置取同一处的起始坐标。
function rebind(P,snap){
  for(const m of P.meshes){
    if(snap.meshes.has(m.slot))continue
    const skin=m.slot==='scruff'
    if(!skin&&m.slot!=='hangingTail')continue
    const src=snap.meshes.get(skin?'body':'tail')
    if(!src)continue
    const n=skin?5:20,h=skin?10:1,stride=(n+1)*7,d=m.data.slice()
    if(src.length!==stride*(h+1))continue
    for(let k=0;k<d.length;k+=7){
      const x=n*d[k+2]/src[7*n+2],y=h*d[k+3]/src[h*stride+3]
      const i=Math.min(n-1,Math.floor(x)),j=Math.min(h-1,Math.floor(y)),a=j*stride+i*7
      for(const c of [0,1,4,5,6])d[k+c]=lerp(lerp(src[a+c],src[a+7+c],x-i),lerp(src[a+stride+c],src[a+stride+7+c],x-i),y-j)
    }
    snap.meshes.set(m.slot,d)
  }
}
// 换枪或换层时两个端点不能直接插值。从接姿后的实际枪管反算枪口和朝向。
function settledMuzzle(P,o){
  const g=P.config,b=g.hinge?P.barrel:P.receiver
  if(!b)return
  const d=b.data,u=(g.muzzle[0]-b.x)/b.dx,v=(g.muzzle[1]-b.y)/b.dy
  for(let i=0;i<2;i++)P.joints.muzzle[i]=d[i]+u*(d[i+7]-d[i])+v*(d[i+14]-d[i])
  world(P,o)
  const m=P.muzzle,x=d[7]-d[0],y=d[1]-d[8],l=Math.hypot(x,y)
  if(l>1e-6){m.dx=x/l;m.dy=y/l;m.angle=Math.atan2(y,x)}
}
function release(P,time,emit){
  const g=P.config,item=P.motion.held?.(P)
  if(!item)return false
  // 从最后一帧的实际仿射矩阵取出物件的中心、大小和角度。夹内的弹、弹链各节共享抛速。
  for(const m of P.meshes){
    if(m.slot.includes("spent_")||m.name!==g.item&&m.name!==g.rail&&m.name!==g.round&&m.name!==item)continue
    const d=m.data,x=(d[0]+d[21])*.5,y=(d[1]+d[22])*.5
    // 匣已收进包、弹已压入枪时，不能把被裁掉的部分再抛出来。
    if(m.clip&&(x-m.clip[0])*m.clip[2]+(y-m.clip[1])*m.clip[3]>0)continue
    const vx=(d[7]-d[0])*P.yaw,vy=d[8]-d[1]
    emit({k:'cs',reason:'打断',time,at:P.progress,part:m.name,gun:P.gun,dir:P.yaw,
      x,y:-y,vx:21*P.yaw,vy:-18,r:-Math.atan2(vy,vx)*P.yaw,vr:-4*P.yaw,
      s:Math.hypot(vx,vy)/m.dx,px:m.x+m.dx*.5,py:m.y+m.dy*.5})
  }
  return true
}
const discard=()=>{}
export function createRigPlayer(r){
  const rig=createRig(r)
  let last=null,time=0,snap=null,pace=0,turn=0,from=1,heading=1,missing=null
  let down=0,liftTime=0
  let gaitAct='',phaseBias=0
  const player={
    rig,
    get time(){return time},
    reset(clock=0){down=liftTime=0;time=clock;last=null;snap=null;missing=null;turn=0;from=heading=1;gaitAct='';phaseBias=0},
    slot(s,dt,emit=discard,extra={}){
      const o=fromSlot(s,r)
      o.dir=s.dir||1
      o.x=s.x??0;o.y=(extra.wallH??0)+(s.y??0);o.z=s.z;o.sc=s.sc
      // 位移步相和倒下进度由角色提供，卡壳和离位的标志从枪位读取。
      if(extra.down||s.jam>0||s.mv){
        o.act=extra.down?'fall':s.jam>0?'jam':'walk'
        o.t=extra.phase??(o.act==='fall'?1:0)
        o.duration=seconds[o.act]
        o.interrupt=true
      }
      return player.step({...o,...extra},dt,emit)
    },
    // 不传 t 的转身用目标朝向驱动。中途反悔只改变行进方向，保留原转身段和脚下支点。
    face(o,dir,dt,emit=discard){
      if(!last)from=heading=o.dir<0?-1:1
      const moving=o.act==='walk'||o.act==='run'
      const duration=moving?.25:seconds.turn
      if(gaitAct!==o.act){gaitAct=o.act;phaseBias=0}
      if(dir!==heading&&down>0&&!turn&&r.guns[o.gun]?.posture==='prone')
        return player.step({...o,act:'rise',t:1-clamp(down-dt/seconds.rise),dir:from},dt,emit)
      if(dir!==heading||turn){
        // 从任一步相在前四十毫秒内踩稳。原路折返沿用正在进行的转身，不再抓一遍姿势。
        if(!turn&&moving&&last?.act===o.act&&!snap)snap={...capture(rig),duration:.04}
        turn=clamp(turn+(dir===from?-1:1)*dt/duration)
        if(turn>0&&turn<1)return player.step({...o,dir:from,act:'turn',motion:moving?o.act:'',duration,t:turn},dt,emit)
        // 走跑的外部计时可能在转身中继续前进。把出口重新对齐踩稳的那一脚。
        if(moving&&last?.act==='turn'&&rig.gait)phaseBias=rig.phase-rig.gait.offset-(o.phase??o.t??0)
        heading=from=dir;turn=0
      }
      if(moving&&phaseBias)o={...o,phase:((o.phase??o.t??0)+phaseBias+2)%1}
      return player.step({...o,dir:heading},dt,emit)
    },
    step(o,dt,emit=discard){
      const now=time+Math.max(0,dt)
      // 站定和行进间独立积累趴下量，反向指令沿当前弧线原路收回。
      const lift=o.act==='pick'||o.act==='held'||o.act==='drop'
      if(lift){
        if(o.act==='pick'&&last?.act!=='pick'){
          liftTime=0
          if(last||o.fromPose)snap={...capture(o.fromPose||rig),duration:.094}
        }
        if(o.act==='held')liftTime=o.heldTime??o.time??(liftTime+dt)
        if(o.act==='drop'&&last)o={swing:last.swing,swingV:last.swingV,seed:last.seed,...o}
        o={...o,heldTime:o.heldTime??o.time??liftTime}
        down=o.act==='drop'&&r.guns[o.gun]?.posture==='prone'?1:0
      }else if(r.guns[o.gun]?.posture==='prone'){
        const moving=['walk','run','turn','raise','lower'].includes(o.act)||o.empty
        if(o.act==='rise'||o.act==='prone')down=o.act==='rise'?1-o.t:o.t
        else if(!last||last.gun!==o.gun)down=moving?0:1
        else if(moving?down>0:down<1){
          const to=moving?0:1
          down=clamp(down+(moving?-1:1)*dt/seconds.rise)
          if(down!==to){
            if(!snap&&(last.act==='walk'||last.act==='run'))snap={...capture(rig),duration:.095}
            o={...o,act:moving?'rise':'prone',t:moving?1-down:down}
          }else if(moving)snap={...capture(rig),duration:.09}
        }
      }else down=0
      const p=clamp(o.t||0)
      const restart=!last||last.gun!==o.gun||last.act!==o.act||p<last.t||o.restart
      const cut=last?.act==='reload'&&(o.interrupt||last.gun!==o.gun||last.act!==o.act&&last.t<.96||o.empty&&!rig.bare)
      if(cut){
        const released=release(rig,time,emit)
        snap=capture(rig)
        // 随手脱落的弹匣不能再次作为枪上的附件参与插值。逻辑确认补弹或换枪后才恢复。
        const socket=['bottom','top','side','pan','drum','belt'].includes(rig.config.reload)
        if(socket&&(released||(!rig.config.motion||rig.config.motion==='long'&&!rig.whole)&&!rig.meshes.some(m=>m.name===rig.config.item&&!m.slot.includes('spent_')))){
          missing=rig.gun
          snap.meshes.delete(rig.config.item)
        }
      }
      if(restart)pace=o.act==='reload'?o.pace??reloadPace((o.duration||3)/(o.rk||1)):0
      // 卡壳解除或回到岗位时，旧进度之前已经抛出的物件不再发一次。
      const resume=restart&&o.act==='reload'&&last&&last.act!=='reload'&&p>.08
      const prev=resume?p:restart?0:last.t
      if(last?.act==='reload'&&last.t<1&&last.t>=.96&&!cut&&restart){
        // 正常越过末帧才补发末段事件。清零绝不补发尚未发生的事件。
        const end=rig.frame({...last,t:1})
        end.emitAfter(last.t,e=>emit({...e,time:time+dt*(e.at-last.t)/(1-last.t)}))
      }
      if(resume&&!snap)snap=capture(rig)
      const state={...o,t:p,pace,missing:missing===o.gun&&o.act!=='reload'&&!(o.mag>0&&!snap)}
      const P=rig.frame(state)
      if(missing&&(P.gun!==missing||o.act==='reload'||o.mag>0&&!snap))missing=null
      if(missing)for(const m of P.meshes)if(m.name===P.config.item)m.alpha=0
      if(p>prev&&(!cut||o.act==='reload')&&!o.resume)P.emitAfter(prev,e=>emit({...e,time:time+(now-time)*(e.at-prev)/(p-prev)}))
      if(snap){
        snap.age=o.act==='pick'?p*seconds.pick:snap.age+dt
        const u=smooth(snap.age/(snap.duration||.148))
        if(u===1)snap=null
        else {settle(P,snap,u);settledMuzzle(P,o)}
      }
      last=state;time=now
      return P
    }
  }
  return player
}
