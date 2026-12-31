// 城防重武器。[典型交战发数，所需库存份数]。弹匣只决定换弹节奏。
// 按型号定价，早拿到的枪不会随玩家进度涨价。1130 的模拟弹已经合并三发。
import { reach } from './realm.js';
export const BATTERY = {
  ...(!reach('mill') ? {} : { panther:[13,588], t54:[10,640], kv2:[4,705], m1a2:[16,820] }),
  ...(reach('port') ? {b57:[310,880],oto76:[190,960],mk45:[31,1080],ak130:[96,1350],hedge:[96,710],rbu:[74,850]} : {}),
  ...(reach('dam') ? {laws:[60,0],beam:[60,0],rgun:[16,1200]} : {}),
  vickers:[300,43], maxim10:[360,84], dshk:[250,117], m2:[265,226],
  kpv:[210,423], qjz89:[260,616], m134:[1300,1240], gau19:[950,2170],
  mk19:[85,830], ags17:[105,1360], qlz87:[110,2070],
  lewis2:[470,16], qjg02:[235,20], t93:[270,24], zpu2:[520,32],
  vz53:[860,45], max4m:[1050,53], m45:[850,108], zpu4:[980,123],
  pdr2:[48,30], bofors:[72,48], flak36:[22,115], zu23:[440,152],
  flak38:[455,233], s60:[85,290], cram:[1200,510], pj11:[1170,570], gdf:[510,541],
  m1916:[23,16], t92:[12,31], leig18:[15,78], zis3:[25,218],
  m40rr:[11,112], nap12:[7,98], ontos:[24,318],
  stokes:[10,15], grw34:[17,54], pm38:[10,165], m252:[20,192],
  m2_107:[11,306], m120:[12,421], vasilek:[65,463], amos:[25,538]
};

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
