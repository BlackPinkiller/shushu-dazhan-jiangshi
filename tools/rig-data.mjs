// 按文件名稳定合并。新类别和同名画笔放好后无需再维护总表。
import {GUN} from '../src/arms.js'
import fs from 'node:fs'
const root=new URL('../src/arms/',import.meta.url)
const guns={}
const templates={
  strip:['rail','round','stack'],block:['item','stack'],bottom:['item','hold','travel','button','slap','boltRelease'],
  side:['item','hold','travel'],top:['item','hold','travel'],pan:['item','hold','travel'],drum:['item','hold','travel'],
  belt:['item','cover','lid'],tube:['item'],revolver:['item','cylinder'],break:['item','barrel','hinge'],single:['item']
}
export function validate(id,d){
  const error=k=>{throw Error(id+' 武器数据缺失或无效 '+k)}
  if(!Object.hasOwn(templates,d.reload))error('reload')
  if(!['pump','bolt','auto','semi','single'].includes(d.fire))error('fire')
  const need=['title','q','grip','support','stock','sight','muzzle','port','eject','action','hat','capacity','range','shots',...templates[d.reload]]
  if(d.fire==='bolt')need.push('ball')
  if(d.fire==='pump')need.push('pump')
  for(const k of need)if(d[k]==null&&!(k==='stock'&&d[k]===null))error(k)
  for(const k of ['grip','support','stock','sight','muzzle','port','eject','pivot','deck','hold','travel','button','slap','boltRelease','action','range','cover','hinge','shots']){
    if(d[k]==null)continue
    const length=k==='shots'?4:['range','action','cover','hinge'].includes(k)?3:2
    if(!Array.isArray(d[k])||d[k].length!==length||!d[k].every(Number.isFinite))error(k)
  }
  if(!(d.q>0&&d.range[0]<d.range[1]&&Number.isInteger(d.range[2])&&d.range[2]>1))error('range 或 q')
  if(!Number.isInteger(d.capacity)||d.capacity<1)error('capacity')
  if(d.shots.some(t=>t<0||t>1))error('shots')
}
for(const file of fs.readdirSync(root).filter(n=>n.endsWith('.js')).sort()){
  const group=file.slice(0,-3)
  const {default:table}=await import(new URL(file,root))
  for(const [id,d] of Object.entries(table)){
    if(guns[id])throw Error('武器重名 '+id)
    validate(id,d)
    const [lo,hi,n]=d.range
    const angles=Array.from({length:n},(_,i)=>lo+(hi-lo)*i/(n-1))
    guns[id]={layer:id,group,legacy:'units',rl:GUN[id].rl||60/GUN[id].rpm,...d,angles}
  }
}
if(process.argv.includes('--json'))
  process.stdout.write(JSON.stringify(guns))
export default guns
