import {hands,finish,tool,grip} from './emplaced-rig.js'
import {step,mix,clamp} from './math.js'

// 使用同一副骨架，舱沿遮住腰以下。射击后先缩身，等炮弹推进去再开盖。
export function command(p,o){
  const [x,h]=p.config.hatch, t=p.progress
  const dip=step(0,.026,t)*(1-step(.62,.84,t)), y=-h+48+dip*64
  p.lid=step(.02,.10,t)*(1-step(.61,.69,t))
  p.hx=x-10;p.hy=y;p.lean=.09+.1*dip;p.hr=-.12-p.e*.34
  p.nearX=x-18;p.farX=x+5;p.nearY=y+23;p.farY=y+20
  hands(p,x+17,y-23)
  finish(p,o)
  for(const m of p.meshes)m.cut(0,-h+4,0,1)
  return p
}

// 观测手留在控制台前，炮架在身后独立转动。
export function operatePanel(p,o){
  const d=p.gun==='rbu'?-107:p.gun==='hedge'?-100:-92
  p.hx=d;p.hy=-22;p.lean=.11+.018*p.breath;p.hr=-.08+p.e*.15
  p.nearX=d-9;p.farX=d+10;p.farY=-4
  hands(p,d+29,-46-2*p.breath)
  return finish(p,o)
}

// KV-2 先递弹丸再递药筒。横向位移来自脚步，壳体进入尾舱后逐段遮住。
export function passRound(p,o,approach){
  const rack=p.config.kind==='station', clip=p.gun==='b57'||p.gun==='oto76'
  const [x,h]=p.config.tail, X=(rack?x-6:x)+p.offsetX, Y=-(rack?52:h)+p.offsetY
  const pair=p.gun==='kv2'||p.gun==='mk45'||p.gun==='ak130'
  const cycle=p.config.kind==='station'&&o.cyc<1?o.cyc*4%1:o.cyc??1
  const t=clamp((cycle-(o.j?.33:.035))/(pair?.32:.6))
  const take=step(0,.14,t)*(1-step(.76,.91,t)), go=step(.16,.54,t)*(1-step(.78,1,t))
  const lift=step(.1,.45,t), push=step(.53,.79,t)
  const clear=pair&&!o.j?step(.31,.47,o.cyc)*(1-step(.68,.86,o.cyc)):0
  if(clear>0)approach(p,-55,11,clear)
  else approach(p,X-62,p.offsetY*(o.j?.39:.85),go)
  p.lean+=.08*go+.28*take*(1-lift);p.hr-=.14*lift*take
  hands(p,22+p.shiftX,-44+p.shiftY)
  if(take>0){
    const k=clip?1.25:rack?1.12:o.j?1.05:pair?1.62:1.36
    const b=tool(p,clip?'cClip':rack?'cBomb':'cRound',mix(23,X-15*k,lift)+push*27*k,mix(-31,Y,lift),-.28*(1-lift),k)
    b.alpha=take;b.cut=[X+4,Y,1,0]
    grip(p,false,b,-10,4,'mag',.1,take);grip(p,true,b,6,4,'stock',-.18,take)
  }
  return finish(p,o)
}
