// 城防器械。工坊一次造一件，齐放上限由投放架决定。图纸独立于枪械收藏和探索掉落。
import { clamp, LANES } from './base.js';
export const DEVICES = {
  log: {name:'滚木', unit:'根', icon:'i_wood', levels:['rack','link','heavyRack']},
  drum: {name:'燃烧桶', unit:'桶', icon:'i_drum', levels:['barrel','chute','dualChute']},
};
export const PLANS = {
  rack:       {name:'滚木架', desc:'最多齐放 2 根', work:180, at:.65},
  link:       {name:'联动释放装置', desc:'最多齐放 3 根', pre:'rack', work:480, at:2.4},
  heavyRack:  {name:'重型滚木架', desc:'最多齐放 4 根', pre:'link', work:960, at:5},
  barrel:     {name:'燃烧桶', desc:'工坊可制作燃烧桶', work:210, at:.8},
  chute:      {name:'投放装置', desc:'最多齐放 2 桶', pre:'barrel', work:540, at:2.6},
  dualChute:  {name:'联动投放装置', desc:'最多齐放 3 桶', pre:'chute', work:1080, at:5.5},
  hoop:       {name:'铁箍滚木', desc:'撞击伤害 +30%，撞上重型丧尸时减速减半。每根另需 2 零件', pre:'link', other:'lightLog', work:720, at:3.6},
  lightLog:   {name:'轻型滚木', desc:'每根 9 木料，工时 10 秒。对重型丧尸伤害 −35%', pre:'link', other:'hoop', work:720, at:3.6},
  gel:        {name:'凝固燃料', desc:'燃烧 21 秒，恶劣天气的时长损失减半。火场半径 −20%', pre:'chute', other:'pressure', work:780, at:4},
  pressure:   {name:'高压油桶', desc:'爆炸威力 +60%，火场半径 +20%。燃烧 9 秒', pre:'chute', other:'gel', work:780, at:4},
};
const kinds = Object.keys(DEVICES);
const pair = () => ({log:0, drum:0});
export const Defense = {
  initDefense() {
    this.deviceStock = pair();
    this.deviceTarget = pair();
    this.volley = {log:1, drum:1};
    this.plans = {};
  },
  devices() { return kinds.filter(k => this.deviceMax(k)); },
  deviceMax(k) {
    if (!DEVICES[k] || (!this.bLv('shop') && !this.milestones.devices)) return 0;
    let n = +(k === 'log');
    for (const id of DEVICES[k].levels) {
      if (!this.plans[id]) break;
      n++;
    }
    return n;
  },
  deviceRecipe(k) {
    if (k === 'drum') return {cost:{fuel:1,part:4}, work:25};
    if (this.plans.lightLog) return {cost:{wood:9}, work:10};
    return {cost:this.plans.hoop ? {wood:12,part:2} : {wood:12}, work:15};
  },
  deviceCount(k) { return Math.min(this.deviceMax(k), Math.max(1, this.volley[k] | 0)); },
  deviceCost(k) {
    const missing = this.deviceCount(k) - this.deviceStock[k], bill = {};
    if (missing > 0) {
      const {cost} = this.deviceRecipe(k);
      for (const r in cost) bill[r] = 2 * missing * cost[r];
    }
    return bill;
  },
  deviceWhy(k, auto) {
    const n = this.deviceCount(k);
    if (!n) return '未解锁';
    if (this.deviceStock[k] >= n) return '';
    if (auto) return '成品不足';
    return this.can(this.deviceCost(k)) ? '' : '应急材料不足';
  },
  payDevice(k) {
    const n = this.deviceCount(k);
    if (this.deviceStock[k] < n) this.pay(this.deviceCost(k));
    this.deviceStock[k] = Math.max(0, this.deviceStock[k] - n);
  },
  // 储备按件排在队尾，在制品也计入目标。保留一个空位给玩家下单。
  restockDevice() {
    if (this.jobs.some(j => j.k === 'device' && j.restock)) return;
    for (const k of kinds) {
      if (this.deviceStock[k] >= this.deviceTarget[k] || !this.deviceMax(k)) continue;
      const queued = this.jobs.reduce((n,j) => j.k === 'device' && j.g === k ? n+j.n : n, 0);
      if (queued + this.deviceStock[k] < this.deviceTarget[k] && !this.order('device',{g:k, restock:true})) break;
    }
  },
  stockLogs() { this.deviceStock.log += this.topFx('林地', 'log') || 0; },
  // 面向墙根，优先清理近处成群的活尸。落点不受玩家镜头影响。
  deviceLane() {
    const lanes = new Float32Array(LANES);
    for (let i=0; i<this.n; i++) {
      if (this.st[i] || this.x[i]<0 || this.x[i]>650 || this.onDeck(i)) continue;
      const j = clamp(this.z[i] * LANES | 0, 0, LANES-1);
      lanes[j] += 1 / (1 + this.x[i]/200);
    }
    let z=.5, best=0;
    for (let j=0; j<LANES; j++) {
      const score = lanes[j] + .8*((lanes[j-1] || 0)+(lanes[j+1] || 0));
      if (score > best) { best=score; z=(j+.5)/LANES; }
    }
    return z;
  },
};
// 齐放从瞄准线向两侧铺开，边缘整体回移，避免多根叠在同一条线上。
export function spreadLane(z, i, n, margin) {
  const step = Math.min(.27, (1 - 2*margin) / Math.max(1,n-1)), half = step*(n-1)/2;
  return clamp(z, margin+half, 1-margin-half) - half + i*step;
}
