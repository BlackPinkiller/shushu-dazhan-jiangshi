// 使用上插、平盘、下插和掀盖四套接口。时间均为进度，零件落点均为枪内坐标。
function top(b){
  const p=b.p
  p.reach(.019,.071,5,1,'button')
  p.reach(.072,.101,7,-4.5,'button')
  b.swap({times:[.103,.135,.147,.21,.319,.357,.559,.576,.651,.709],tilt:.37,arc:8,lift:4})
  b.pull([.709,.778,.785,.834,.851,.907,.972],'slide',false)
}
function lewis(b){
  const p=b.p
  p.reach(.025,.078,2.9,-1,'feed')
  p.reach(.078,.117,2.9,-10.7,'feed')
  // 侧投影中可见的是转盘近缘的一小段摆幅，平放后才拧紧。
  b.swap({times:[.091,.119,.147,.236,.372,.414,.579,.607,.672,.754],type:'feed',tilt:-.76,arc:11,roll:-.065,twist:.156})
  b.pull([.754,.811,.821,.874,.89,.932,.987],'slide',false)
}
function browning(b){
  const p=b.p
  p.reach(.026,.102,6,1,'button')
  b.swap({times:[.11,.154,.172,.25,.323,.348,.506,.528,.604,.637],tilt:.23,arc:3})
  b.local('barSling')
  p.reach(.639,.685,11.7,14.6,'slap')
  p.reach(.685,.717,11.7,11.8,'slap')
  b.pull([.72,.778,.787,.841,.851,.896,.963])
}

// 按 arms.G.belt 的等弧长取样，记录相对首节的坐标和倾角。落链时先贴回原曲线再换层。
const seated={
  m249:[[0,0,-.424],[.826,1.297,-.434],[1.613,2.618,-.361],[2.233,4.023,-.182],[2.647,5.503,-.11],[3,7,-.136]],
  qjy88:[[0,0,-.206],[.478,1.622,-.206],[.921,3.254,-.148],[1.214,4.919,-.045],[1.4,6.6,-.053]],
  pkm:[[0,0,-.192],[.386,1.378,-.2],[.758,2.76,-.173],[1.065,4.158,-.085],[1.256,5.576,-.033],[1.4,7,-.045]],
  m60:[[0,0,-.293],[.765,1.916,-.306],[1.497,3.844,-.251],[2.107,5.814,-.122],[2.466,7.845,-.074],
    [2.794,9.882,-.168],[3.35,11.865,-.307],[4.118,13.78,-.334],[4.978,15.655,-.417],[6.024,17.431,-.57],
    [7.378,18.98,-.84],[9.131,20.056,-1.094],[11.051,20.806,-1.199],[13.025,21.407,-1.226],[15,22,-1.156]]
}
// 盖停稳、卸箱、入袋、提箱、挂住、提链、搭链、扶盖、闭锁和拉柄各自计时。
// 悬链没有弹箱。右进弹的链头先越过机匣外沿，反向折回。
const belts={
  m249:{a:1.42,box:[12.2,10],end:[9.6,4.6],open:[.077,.096,.181],
    exchange:[.241,.263,.313,.358,.377,.447,.48],feed:[.51,.558,.61],close:[.654,.671,.732],pull:[.796,.843,.85,.896,.908,.946,.994]},
  m60:{a:1.25,open:[.091,.107,.232],feed:[.352,.477,.553],close:[.626,.642,.724],pull:[.735,.792,.806,.881,.897,.944,.992]},
  qjy88:{a:1.34,box:[9.6,10],end:[7.4,2.6],open:[.07,.086,.163],
    exchange:[.22,.233,.285,.332,.354,.412,.448],feed:[.478,.537,.588],close:[.633,.653,.706],pull:[.72,.778,.791,.859,.876,.921,.976]},
  pkm:{a:1.38,box:[11,11],end:[10.4,3.6],open:[.09,.109,.2],
    exchange:[.258,.28,.335,.384,.412,.467,.506],feed:[.536,.599,.653],close:[.703,.715,.761],pull:[.77,.822,.831,.895,.912,.95,.996]}
}
function belt(b){
  const p=b.p,g=b.g,t=b.t,id=b.id,r=belts[id]
  const [hinge,y,lever]=g.cover,[catchAt,release,opened]=r.open
  const [take,lift,lay]=r.feed,[grab,close,shut]=r.close
  const angle=r.a*b.s(release,opened)*(1-b.s(close,shut))
  const L=lever-4*(Math.max(0,Math.min(1,(p.e-.12)/.72)))
  const x0=p.gx(hinge,y)-L*p.q*Math.cos(p.e+angle),y0=p.gy(hinge,y)-L*p.q*Math.sin(p.e+angle)
  const lidHeld=t>=catchAt&&t<=opened||t>=grab&&t<=shut
  p.cover=angle
  p.move(.018,catchAt,x0,y0,'lid',p.e-.3)
  // 每个箱子整件自挂耳脱离，托箱到位后手才沿边移到第一节。
  const [px,py]=g.port
  if(r.box){
    const [touch,out,loose,stow,pick,align,seat]=r.exchange
    const old=t<(stow+pick)/2,bag=old?b.s(loose,stow):b.s(align,pick)
    const free=old?b.s(out,loose):1-b.s(align,seat)
    const [x,v]=r.box
    const X=p.gx(x-free*1.8,v+free*8.2),Y=p.gy(x-free*1.8,v+free*8.2)
    const box=b.put(id+'Box',X+(p.waistX-X)*bag+5*Math.sin(Math.PI*bag),Y+(p.waistY-Y)*bag,x,v,
      p.e+(.36-p.e)*bag+.15*Math.sin(Math.PI*bag),1,1,t>=touch&&t<=seat)
    box.loose=t>out&&t<seat
    if(bag>.7)box.cut=[box.x,box.y-20+91*(bag-.7),.12,-1]
    if(bag>.84)box.alpha=Math.max(0,(1-bag)/.16)
    // 卸箱时末端随挂耳下降，余下的旧链缩回箱口，不能在松手一刻整条消失。
    if(t>out&&t<loose){
      const [ex,ey]=r.end
      const tail=b.local(id+'Belt',ex-free*1.8,ey+free*8.2,ex,ey)
      tail.loose=true
      tail.h=1-.96*free
      tail.alpha=1-free**3
    }
    b.take(box,opened+.009,touch,'mag')
    if(t>seat)b.contact=null
  }else{
    p.reach(opened+.009,.28,px,py,'feed')
    p.move(.287,take,p.waistX,p.waistY,'feed',.43)
    p.eject(id+'Belt',px,py,.287,18,39,1,3.8,px,py)
  }
  const from=r.box?r.exchange[6]:take
  if(t<=(r.box?r.exchange[1]:.287)||t>=lay){
    b.local(id+'Belt')
  }else if(t>=from){
    const far=id==='pkm',u=b.s(take,lift),v=b.s(lift,lay)
    const [ex,ey]=r.end||[0,0]
    const initialX=r.box?p.gx(ex,ey):p.waistX,initialY=r.box?p.gy(ex,ey):p.waistY
    const highX=p.gx(px+(far?6:-2.2),py-5.2),highY=p.gy(px+(far?6:-2.2),py-5.2)
    const X=initialX+(highX-initialX)*u+(p.gx(px,py)-highX)*v
    const Y=initialY+(highY-initialY)*u+(p.gy(px,py)-highY)*v
    const n=r.box?Math.max(1,Math.round(1+(g.links-1)*u+3*u*(1-v))):Math.ceil(g.links*u)
    for(let i=0;i<n;i++){
      const f=i/(r.box?Math.max(1,n-1):g.links-1),sway=Math.sin(f*Math.PI)*(1-v)
      const x=r.box?X+(initialX-X)*f+(far?1:-1)*sway*2*p.q:X+p.q*(f*13+Math.sin(18*t-f*4)*sway*3)
      const y=r.box?Y+(initialY-Y)*f:Y+p.q*(f*22+3*Math.sin(f*Math.PI))
      const [dx,dy,da]=seated[id][Math.round(f*(g.links-1))]
      const a=(far?.4:-.36)*(1-f)-(r.box?.42*f:1.17*f*f*f)
      const link=b.put(id+'Link',x+v*(X+dx*p.gc-dy*p.gs-x),y+v*(Y+dx*p.gs+dy*p.gc-y),
        0,0,p.e+a+v*(da-a),1,1,true,id+'Link'+i)
      link.loose=true
      if(i===0){
        if(far)link.tone=.78+.22*v
        b.take(link,from,take,'feed',-.22)
      }
    }
  }
  if(t>=lay){
    p.target(p.gx(px,py),p.gy(px,py),'feed',-.22)
    b.contact=null
  }
  p.move(lay+.005,grab,x0,y0,'lid',p.e-.3)
  const lid=b.put(g.lid,x0,y0,hinge-L,y,p.e+angle,1,1,lidHeld)
  if(lidHeld)b.contact=lid
  if(id==='m249'){
    p.reach(shut,.766,1.4,-15,'slap',p.e+.22)
    p.reach(.766,.785,1.4,-8.7,'slap',p.e+.1)
  }
  b.pull(r.pull,'slide',false)
}

export const machineGuns={zb26:top,lewis,m249:belt,m60:belt,qjy88:belt,pkm:belt,bar:browning}
