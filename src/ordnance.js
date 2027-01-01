// 城防重武器。[典型交战发数, 一夜要备多少弹]。弹匣只决定换弹节奏。备弹跟到手的钟点走，跟造价一个斜率，早拿到的不随玩家进度涨价。1130 的模拟弹已经合并三发。
import { AT, LINEOF } from './arsenal.js'; import { GUN, LINES } from './arms.js';
// 一夜打多少发：单发的火炮差不多是每分钟射速，连发的按射速折；多发一夹、多管轮着打的另写
const SHOTS = { m134: 1300, gau19: 950, mk19: 85, ags17: 105, qlz87: 110, mk47: 95, pj11: 1170, ontos: 24, nap12: 7, vasilek: 65, amos: 25, hedge: 96, rbu: 74, b57: 310, oto76: 190, ak130: 96, mk38: 60, creus: 120, m1a2: 16, kv2: 4 };
const PER = { hmg: 15, aa: 4.2, aamg: 2.3, ig: 3.7, mortar: 3.7, tank: 5.7, navy: 6.1, depth: 4.8, coil: 5.9, laser: 0 };
export const BATTERY = Object.fromEntries(LINES.flatMap(l => l.guns).filter(g => ['hmg', 'aa', 'aamg', 'ig', 'mortar', 'tank', 'navy', 'depth', 'coil', 'laser'].includes(g.line) || LINEOF[g.id] === 'hmg').map(g => {
  const r = g.rpm, n = SHOTS[g.id] || (r > 900 ? r * .42 : r > 60 ? r * (.63 - r * .0002) : r * 1.1 + 1), at = AT[g.id] || 0;
  return [g.id, [Math.max(4, Math.round(n)), Math.round((PER[g.line] ?? 15) * (1.9 + at))]];
}));
export function processCost(sim,id) {
  const p=sim.plans;
  return (sim.know(id)?1:1.28) * (p.standard ? .76 : 1) * (p.series ? .67 : 1)
    * (p.automated ? .77 : 1) * (p.pods ? .56 : 1);
}

// 夜间自动用弹和离线驻守共用。留弹的炮手花在零散目标上的弹药更少。
export function fireBias(f) {
  return (f.discipline ? .76 : 1)*(f.thrifty ? .83 : 1)*(f.calmAim ? .92 : 1)
    *(f.spray?1.16:1)*(f.hasty?1.08:1)*(f.flat||f.slow?1.06:1);
}

// 按当前目标作短暂判断。临近盲区、墙头吃紧、拦截飞行物和精英时不惜弹。
export function holdFire(sim,s,x,z,i,near=0) {
  const g=s.G, f=s.K.fx||{};
  if (s.act || sim.pile>.38 || sim.over>0 || x<near+85 || x<205 ||
      (i>=0 && (sim.type[i]>=2 || sim.kd[i]))) return false;
  if (g.cl!=='mort' && i>=0 && sim.aimY(s,i,x-85)===null)return false;
  const belt=g.line==='hmg'||g.line==='aamg', flak=g.cl==='aa';
  if (flak && sim.warnT>0 && (f.warn||f.hz||f.air) && !f.flat && !sim.horde) return true;
  const ammo=g.cl==='hmg'?sim.res.ammo:sim.res.shell;
  const low=ammo<BATTERY[g.id][1]*processCost(sim,g.id)*(f.thrifty?1.25:.42);
  if (f.relief && sim.slots.some(o=>o!==s&&o.r&&o.row===s.row&&o.rl>0)) return false;
  // 有压制技能的机枪会主动接敌，扫射型射手不等聚堆。
  if (belt && (f.slow||f.spray||!low&&!f.discipline&&!f.burst)) return false;
  const bias=fireBias(f), want=(belt?1:flak?2:4)+(low?3:0)+(f.burst?1:0);
  const limit=Math.max(1,Math.ceil(want/bias)-(sim.horde?1:0)-(f.creep||f.airb?1:0));
  if (limit<=1 || f.spray&&!low) return false;
  let count=0;
  for(let j=0;j<sim.n;j++){
    if(sim.st[j]||Math.abs(sim.x[j]-x)>66||Math.abs(sim.z[j]-z)>.38||sim.onDeck(j))continue;
    if(sim.type[j]>=2||sim.kd[j]||++count>=limit)return false;
  }
  // 新手短暂瞄准后也会补射，老练射手或惜弹者愿意多等一轮。
  if(f.discipline || low && f.thrifty)return true;
  if(sim.t < s.readyUntil)return false;
  s.readyUntil=sim.t+(low?1.25:1.05);
  return Math.random() < (low ? .96 : f.hasty ? .35 : f.calmAim ? .93 : .8);
}
