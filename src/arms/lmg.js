import {standard} from '../rig-actions/standard.js'
import {step,mix,sin,cos,PI} from '../rig-actions/math.js'
const base={posture:'bags',q:1.18,range:[-.12,.86,8],grip:[-.3,5.4],hat:2,fire:'auto',heavy:true}
const belt={...base,motion:'standard',loader:'feedMotion',reload:'belt',item:'link',
  shots:[.19,.415,.57,.848],labels:['掀盖','提链','搭链','拉柄']}
export default {
  negev:{...belt,title:'内格夫',hat:3,support:[21,4.5],stock:[-21,.4],muzzle:[47.4,-2.73],sight:[2,-11],pivot:[34.4,1],stand:[17.7,6.5],
    port:[7,-4.76],eject:[9,.5],cover:[16.5,-6,15.6],lid:'negev_door',action:[14.74,-2.46,9.1],capacity:150,box:[12,10],end:[10,3.35],links:7},
  rpd:{...belt,title:'RPD',support:[20,2],stock:[-22.8,2],muzzle:[53.8,-2.24],sight:[2,-9],pivot:[46,.34],stand:[18.4,6.6],
    port:[9,-4.36],eject:[8,-2],cover:[16,-5.5,16],lid:'rpd_door',action:[14,-1.24,10],capacity:100,box:[11.17,9.75],end:[11,2.89],links:6},
  mag58:{...belt,title:'FN MAG',support:[19,2],stock:[-23,1.5],muzzle:[58.25,-2.94],sight:[2,-11],pivot:[39.75,1.35],stand:[17.4,6.6],
    port:[8,-5.46],eject:[9,1],cover:[17,-6.7,16],lid:'mag58_door',action:[13.43,-1.41,11],capacity:200,links:16},
  mg34:{...belt,title:'MG 34',support:[19,.8],stock:[-22,2],muzzle:[58.6,-2.43],sight:[4,-9.6],pivot:[43.87,-.35],stand:[18.4,6.8],
    port:[8.42,-4.66],eject:[8,1],cover:[15,-5.3,14],lid:'mg34_door',action:[8.4,-1.39,9.65],capacity:50,box:[11.8,4.76],end:[10.47,.16],side:true,links:5},
  mg3:{...belt,title:'MG3',hat:3,support:[18,1],stock:[-23,.7],muzzle:[59.35,-2.56],sight:[11,-11],pivot:[43.9,.38],stand:[18.4,6.6],
    port:[8,-5.63],eject:[9,1],cover:[16,-6.4,17.2],lid:'mg3_door',action:[13.6,-1,11],capacity:120,links:16},
  pkp:{...belt,title:'PKP“佩切涅格”',hat:3,support:[19,2],stock:[-23,1.4],muzzle:[56.64,-3.3],sight:[2,-10],pivot:[49.5,0],stand:[18.4,6.6],
    port:[11,-4.2],eject:[7,1],cover:[15,-6.04,15.4],lid:'pkp_door',action:[13.54,-1.27,10.3],capacity:200,box:[11.2,10.4],end:[10.16,3.27],right:true,links:6},
  type11:{...base,title:'大正十一年式轻机枪',hat:1,support:[18,2],stock:[-22.5,2.9],muzzle:[52.6,-2.45],sight:[2,-7],pivot:[39.8,1.64],stand:[17.5,6.6],
    port:[9.8,-9.5],eject:[7,-3],action:[4.1,-2.89,6.4],reload:'tube',capacity:6,rounds:5,item:'type11_clip',hold:[0,0],cover:[14.74,-10.36,10],lid:'type11_door',
    loader:'feedMotion',motion:'standard',shots:[.154,.247,.619,.83],labels:['掀压板','放首夹','叠第五夹','合压板']},
  chauchat:{...base,title:'绍沙 M1915',hat:1,support:[25.4,5],stock:[-22.2,2.7],muzzle:[56.4,-3.18],sight:[7,-7.6],pivot:[33.6,1.2],stand:[18.8,7],
    reload:'drum',motion:'long',capacity:20,item:'chauchat_mag',port:[15,1.8],hold:[0,7.2],travel:[.4,11.5],button:[6.5,1.5],action:[12,-3.52,10.2],boltBody:true,eject:[9,-3],
    times:[.093,.16,.27,.368,.42,.551,.605,.668,.747,.839,.909,.989],shots:[.226,.449,.62,.83],labels:['握弧底','取新匣','上推','拉柄']},
  madsen:{...base,title:'麦德森机枪',hat:1,support:[15,2],stock:[-22.5,2.8],muzzle:[56.1,-2.37],sight:[3,-8.6],pivot:[38,.5],stand:[18.4,6.6],
    reload:'top',motion:'long',capacity:30,item:'madsen_mag',port:[9.6,-6.9],hold:[1.8,-9.4],travel:[1,-10.8],button:[6.1,-7],action:[17.7,-2,8.8],boltBody:true,eject:[12,1.5],
    times:[.083,.145,.233,.348,.409,.547,.609,.672,.741,.83,.91,.989],shots:[.2,.51,.632,.822],labels:['拔顶匣','举匣','下插','拉柄']},
  mg0815:{...belt,title:'MG 08/15',hat:1,support:[21,2.4],stock:[-23,2],muzzle:[66.8,-2.05],sight:[1,-10.6],pivot:[44.5,2],stand:[18.4,6.5],
    port:[10,-5.4],eject:[7,1],cover:[17,-7.45,19],lid:'mg0815_door',action:[3.6,-2.74,7],capacity:100,box:[11.7,6.52],end:[11.2,1.45],links:6,side:true},
  mg42:{...base,title:'MG42',support:[12,3.4],stock:[-21,1.6],muzzle:[58,-2.6],sight:[13,-10],port:[8,-5.6],eject:[9,-1],pivot:[45,0],stand:[18.4,7],cover:[15,-7,13],
    reload:'belt',capacity:50,item:'link',lid:'cover',action:[10,-1,11],shots:[.206,.465,.708,.85]},
  bren:{...base,title:'布伦',support:[11,3.2],stock:[-22,2],muzzle:[55,-2.2],sight:[5,-8],port:[10.6,-5],eject:[13,2],pivot:[40,0],stand:[18.6,7],
    reload:'top',capacity:30,item:'banana',hold:[3.4,-11],travel:[3,-11],action:[14,-1,8],shots:[.18,.495,.59,.842]},
  dp27:{...base,title:'DP27',support:[12,3],stock:[-22.8,3],muzzle:[57,-2.6],sight:[-2,-9],port:[10,-7.6],eject:[12,1],pivot:[42,-.4],stand:[17.6,7],
    reload:'pan',capacity:47,item:'pan',hold:[-8,-.8],travel:[1,-9],action:[12,-1.4,8],shots:[.19,.495,.59,.842]},
  zb26:{motion:'parts',...base,title:'ZB-26',hat:1,support:[11.1,2.1],stock:[-22.4,2],muzzle:[53,-2.4],sight:[4,-6],port:[10.8,-5.2],eject:[13,2],pivot:[41,0],stand:[18.4,7],
    reload:'top',capacity:20,item:'zb26Mag',hold:[.4,-9.6],travel:[.4,-9],action:[17.8,-1,7],shots:[.186,.467,.59,.822]},
  lewis:{motion:'parts',...base,title:'刘易斯 Mk I',hat:1,support:[12.2,1.6],stock:[-22,1.6],muzzle:[57,-2.6],sight:[-1,-7],port:[10.3,-6.4],eject:[8,-1],pivot:[36,1.5],stand:[17,6.5],
    reload:'pan',capacity:47,item:'lewisPan',hold:[-7.4,-4.3],travel:[.3,-8.2],action:[8.7,-1.2,6.1],shots:[.204,.514,.702,.868]},
  m249:{motion:'parts',...base,title:'M249',hat:3,support:[15.4,1.6],stock:[-20.4,1],muzzle:[49.6,-2.6],sight:[6,-12.8],port:[6.6,-2.4],eject:[8,.8],pivot:[33,0.4],stand:[18.4,6.4],
    reload:'belt',capacity:200,item:'link',links:6,lid:'m249Lid',cover:[16,-6,14],action:[13,-2,9],shots:[.179,.417,.593,.785]},
  m60:{motion:'parts',...base,title:'M60',support:[19,2.1],stock:[-22.8,.4],muzzle:[56,-2.8],sight:[11.6,-11.5],port:[7,-5],eject:[10,1],pivot:[47,-0.6],stand:[18.4,6.8],
    reload:'belt',capacity:100,item:'link',links:15,lid:'m60Lid',cover:[16,-6.8,16],action:[11,-4.4,10],shots:[.225,.437,.673,.878]},
  qjy88:{motion:'parts',...base,title:'88 式通用机枪',hat:3,support:[18.5,1.6],stock:[-22,.8],muzzle:[57,-2.8],sight:[6,-12],port:[6,-4],eject:[8,1.4],pivot:[40,0.6],stand:[18,6.6],
    reload:'belt',capacity:200,item:'link',links:5,lid:'qjy88Lid',cover:[14.5,-6.2,14.6],action:[12.8,-2.1,8.2],shots:[.172,.382,.548,.852]},
  pkm:{motion:'parts',...base,title:'PKM',support:[13,2],stock:[-22.4,1.4],muzzle:[56,-3],sight:[5,-8.1],port:[9,-3.4],eject:[7,1],pivot:[36,2],stand:[17.4,6.6],
    reload:'belt',capacity:200,item:'link',links:6,lid:'pkmLid',cover:[15,-6.4,15],action:[12.4,-1,10.3],shots:[.195,.449,.601,.891]},
  bar:{motion:'parts',...base,title:'M1918A2 勃朗宁',grip:[-5.4,3],support:[20.2,2.1],stock:[-23,2.8],muzzle:[57,-3],sight:[-1.4,-8.8],port:[11.2,1],eject:[11,-4],pivot:[47,-1],stand:[18.4,7],
    reload:'bottom',capacity:20,item:'barMag',hold:[.2,6.5],travel:[.6,12],button:[6,1],slap:[.5,10.6],boltRelease:[11,-4.4],action:[11,-4.4,7],shots:[.143,.424,.59,.823]}
}

// 弹斗里每层是一整只桥夹。弹箱随手离枪，链尾留在箱口。
function hopper(p,g,t){
  const [cx,cy,r]=g.cover,[x,y]=g.port
  const a=p.cover=1.41*step(.071,.157,t)*step(.87,.788,t)
  const X=p.gx(cx,cy)-p.q*r*cos(p.e+a),Y=p.gy(cx,cy)-p.q*r*sin(p.e+a)
  p.depth=1
  p.move(.009,.068,X,Y,'lid')
  p.move(.157,.198,p.waistX,p.waistY,'clip',.4)
  const u=Math.max(0,Math.min(g.capacity,(t-.198)*g.capacity/.558))
  const i=Math.floor(u),z=u-i
  if(t>=.198&&i<g.capacity){
    const lift=step(.02,.44,z),seat=step(.47,.68,z),back=step(.714,1,z)
    const py=mix(y-2.2,-2.05-1.34*i,seat)
    const bx=mix(p.waistX,p.gx(x,py),lift),by=mix(p.waistY,p.gy(x,py),lift)
    p.target(mix(bx,p.waistX,back),mix(by,p.waistY,back),seat>.2?'press':'clip',mix(.4,p.e,lift*(1-back)))
    if(z>=.02&&z<.68)p.contact=[g.item,0,0]
  }
  p.ammo={n:i+(z>=.68?1:0)}
  p.move(.756,.788,X,Y,'lid')
  if(t>=.068&&t<=.157||t>=.788&&t<=.87)p.contact=[g.lid,cx-r,cy]
  const [ax,ay,d]=g.action
  p.pull=d*step(.907,.945,t)*step(.976,.95,t)
  p.reach(.871,.906,ax-p.pull,ay,'handle')
  p.returnGrip(.95,.999)
}
function feed(p,reload){
  const g=p.config,t=p.t
  if(!reload){standard.action(p,false);p.pull=p.rec*g.action[2];return}
  if(g.rounds){hopper(p,g,t);return}
  if(!g.box){standard.action(p,true);p.pull=g.action[0]-p.handle;return}
  p.depth=1
  const [cx,cy,r]=g.cover,[x,y]=g.box,[px,py]=g.port
  const a=p.cover=1.36*step(.083,.177,t)*step(.777,.695,t)
  const X=p.gx(cx,cy)-p.q*r*cos(p.e+a),Y=p.gy(cx,cy)-p.q*r*sin(p.e+a)
  p.move(.012,.08,X,Y,'lid')
  const bag=t<.365?step(.298,.35,t):step(.454,.379,t)
  const free=step(.236,.298,t)*step(.51,.454,t)
  const bx=mix(p.gx(x-(g.side?5:1)*free,y+(g.side?4:9)*free),p.waistX,bag)
  const by=mix(p.gy(x-(g.side?5:1)*free,y+(g.side?4:9)*free),p.waistY,bag)
  p.magazine={x:bx,y:by,a:mix(p.e,.43,bag),k:1+(g.side?.17:0)*free,bag}
  p.move(.182,.232,bx,by,'mag',p.magazine.a)
  if(t>=.232&&t<=.51)p.contact=[p.gun+'_box',x,y]
  const lift=step(.535,.587,t),seat=step(.59,.637,t)
  const ex=mix(g.end[0],px+(g.right?3:-2)*(1-seat),lift)
  const ey=mix(g.end[1],py-4*(1-seat),lift)
  p.reach(.511,.535,ex,ey,'feed')
  p.feedX=p.gx(ex,ey);p.feedY=p.gy(ex,ey)
  if(t>=.535&&t<.637)p.contact=[g.item,0,0]
  p.move(.64,.69,X,Y,'lid')
  if(t>=.08&&t<=.177||t>=.69&&t<=.777)p.contact=[g.lid,cx-r,cy]
  const [ax,ay,d]=g.action
  p.pull=d*step(.837,.91,t)*step(.962,.921,t)
  p.reach(.78,.836,ax-p.pull,ay,'handle')
  p.returnGrip(.921,.996)
}
function feedParts(p,reload){
  const g=p.config,t=p.t,q=p.q,id=p.gun,[cx,cy]=g.cover
  p.gunPart(id+'_bolt',-p.pull)
  p.gunPart(id+'_handle',-p.pull)
  if(g.rounds){
    if(!reload)p.gunPart(id+'_stack')
    else{
      if(p.ammo.n){
        const edge=-1.38-p.ammo.n*1.34
        p.gunPart(id+'_stack').cut(p.gx(9.8,edge),p.gy(9.8,edge),sin(p.e),-cos(p.e))
      }
      if(p.contact?.[0]===g.item)p.flat(g.item,...p.joints.H,p.ha,q).loose=true
    }
  }else if(!g.box&&reload){
    if(t<.27||t>=.637)p.gunPart(id+'_belt')
    else if(t>.364){
      const n=Math.ceil(g.links*step(.364,.471,t))
      let X=p.feedX,Y=p.feedY
      for(let i=0;i<n;i++){
        const f=i/(g.links-1),a=p.e-.15-1.15*f**3+.3*sin(27*t-4*f)*step(.62,.47,t)
        p.flat(g.item,X,Y,a,q,0,0,id+'Link'+i).loose=t<.573
        X-=q*1.82*sin(a);Y+=q*1.82*cos(a)
      }
    }
  }else{
    if(!reload||t<.236||t>=.637)p.gunPart(id+'_belt')
    if(g.box){
      const b=p.magazine,[x,y]=g.box
      if(!reload)p.gunPart(id+'_box')
      else{
        const box=p.flat(id+'_box',b.x,b.y,b.a,q*b.k,x,y)
        box.loose=t>.236&&t<.51
        box.alpha=1-step(.68,1,b.bag)
        if(t>=.535&&t<.637){
          const n=1+Math.round((g.links-1)*step(.535,.585,t))
          for(let i=0;i<n;i++){
            const f=i/Math.max(n-1,1),bow=sin(PI*f)*(g.right?1:-1)*1.33
            const X=mix(p.feedX,p.gx(...g.end),f)+q*bow,Y=mix(p.feedY,p.gy(...g.end),f)
            p.flat(g.item,X,Y,p.e-.2,q,0,0,id+'Link'+i).loose=true
          }
        }
      }
    }
  }
  p.flat(g.lid,p.gx(cx,cy),p.gy(cx,cy),p.e+(reload?p.cover:0),q,cx,cy)
}
export const feedMotion={...standard,action:feed,hardware:feedParts,
  held(p){
    if(p.magazine&&p.t>.236&&p.t<.51)return p.gun+'_box'
    if(p.config.rounds||p.config.box)return p.contact?.[0]===p.config.item?p.config.item:null
    return standard.held(p)
  }}
