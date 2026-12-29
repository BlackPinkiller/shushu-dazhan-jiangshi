// 一遍的秒数。负重时这里只管手里的活，脚另按路程走。琴一遍拨两拍。
export const campSeconds = {
  chop:1.5, knock:.8, till:1.6, pour:2.8, sow:1.9, stir:2.6, serve:2.2,
  cookw:.9, docw:.9, nurw:.9, farmw:.9, lca:1, chart:5.4, bind:3.6, sick:6.8,
  teach:6, listen:12, read:10, dine:13, eat:5.2, idle:4.5, look:4, wash:5.5,
  nap:9, sleep:10, cheer:1.1, duck:2, stand:4.8, dig:1.65, card:5, play:1,
  warm:5, hang:3.8, clean:2.2, sweep:1.8
};
const pace={dd:1.09,ny:.91}, start={knock:.14,chop:.17,dine:.12,eat:.16,wash:.17,cheer:.13,serve:.09};
// 计数器散列，每个通道单独取样。跳到第 n 遍无需计算前 n-1 遍。
export function roll(seed,n,k){
  let x=seed^Math.imul(n,0x9e3779b9)^Math.imul(k,0x45d9f3b)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
const noise=n=>roll(n,0,0);
// 挪相邻两遍的分界，首尾共用同一个时刻。即使离屏几分钟也可以直接定位。
export function campBeat(o) {
  const {act,seed,who,time}=o, beat=act==='play', speed=beat ? 1 : pace[who] || 1;
  const jitter=beat ? .018 : .075, key=Math.imul(seed,65537);
  // 墙头每站只停四分之三秒，递碗须在炊事员迈步前完成。
  const period=o.give ? .8 : campSeconds[act]*speed;
  const z=time/period+noise(key)*jitter+noise(seed+713)*(start[act] || .91);
  let n=Math.floor(z), a=z-n;
  let lo=noise(key+n)*jitter;
  if (a<lo) { n--; a++; lo=noise(key+n)*jitter; }
  o.cycle=n; o.t=(a-lo)/(1+noise(key+n+1)*jitter-lo);
  return o;
}
// 旧锤头中心 (17.7,5.6) 经末格旋转缩放后落在这里，灰和钉子共用坐标。
export const nailX=55.6, nailY=-21.55;
// 动作里的蓄力和回弹会挪动落锤时刻，扬灰和骨架用同一条曲线。
export function accent(value,who) {
  return .105*(value-.5)+(who==='dd'?-.036:who==='ny'?.023:0);
}
export function hammerDown(o) {
  campBeat(o);
  return campProgress(o.t,accent(roll(o.seed,o.cycle,2),o.who))>=.535;
}
export function campProgress(t,bias) {
  return t+Math.sin(Math.PI*t)**2*(bias+.023*Math.sin(2*Math.PI*t));
}
