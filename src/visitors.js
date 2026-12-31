import { nightLen, hourOf } from './stage.js';
import { MAPID, MAP } from './realm.js';
import { clamp, rand } from './base.js';
import { JOBS, XPH } from './jobs.js';

export const GRADES = ['普通', '优秀', '稀有', '卓越'];
export const rollGrade = (p = rand()) => p < .54 ? 0 : p < .84 ? 1 : p < .97 ? 2 : 3;
// 各品级的起始专精等级累计概率。上限只限入队，培养上限一致。
const START_LEVEL = [
  [.86,1],
  [.60,.92,1],
  [.40,.72,.92,1],
  [.22,.52,.77,.93,1]
];
export function recruitLevel(grade, p = rand()) {
  return 1 + START_LEVEL[grade].findIndex(end => p < end);
}
export const gradeText = r => r.core ? '老友' : GRADES[r.grade || 0];
export const gradeEffect = r => r.grade ? '初始属性 +' + r.grade + '，经验 +' + r.grade * 5 + '%' : '初始属性无加成';

const WANT = [[0, 1], [.05, 3], [.12, 5], [.22, 7], [.35, 9], [.5, 10], [1.05, 12], [1.9, 14], [2.9, 16], [6, 18], [12, 23], [17, 26]];
for (let h = 23; h < 125; h += 6) WANT.push([h, Math.round(26 + (h - 17) * .85)]);
// 别的据点从头来：带过去的加上当地的，一点点涨到把城墙站满
const THERE = [[0, 14], [2, 20], [6, 28], [12, 38], [20, 50], [30, 62], [40, 72]];
export function targetAt(h, W = MAPID === 'bay' ? WANT : THERE) {
  if (W === THERE) h -= MAP.h0;
  for (let i = 1; i < W.length; i++) {
    const [b, v] = W[i], [a, u] = W[i - 1];
    if (h < b) return u + (v - u) * clamp((h - a) / (b - a));
  }
  return W.at(-1)[1];
}
// 按阶段和人数差决定期望间隔，天亮只判定一次，落空后逐步提高下次的概率。
export function visitSeconds(h, n) {
  const gap = targetAt(h) - n;
  const base = 145 + 610 * (1 - Math.exp(-h / 1.45)) + 2150 * (1 - Math.exp(-Math.max(0, h - .5) / 2.2));
  const wait = base * (1 + .7 * Math.max(0, -gap) ** 1.25) / (1 + .48 * Math.max(0, gap));
  return clamp(wait, 88, 5400);
}
export const visitChance = (exposure,missed,lit=false) => Math.min(lit ? .97 : .9, exposure * (.83 + .17 * Math.min(1,exposure) + .32 * Math.min(3,missed)));
// 新手指引里盖一座房子，就来一只干这行的（12-31 她定的：建工坊来个工匠，建研究所来个研究员）。动工没多久就走到篝火旁，盖好正好上岗。
// 伐木不赶当天（头一个林地的班是奶油顶的），天亮那次来访先紧着他。
const CALL = [['shop','工匠'], ['farm','种植'], ['cook','烹饪'], ['lab','研究'], ['radio','侦察'], ['med','医疗'], ['board','步兵'], ['saw','伐木',1]];
export const Visitors = {
  // 现在该来谁：房子有了或者正在盖，营地和篝火旁还没有干这行的
  callOf(late) {
    if (this.tutN < 0) return null;
    const all = [...this.rats, ...this.guests], M = this.milestones;
    for (const c of CALL) {
      const [k, job, slow] = c;
      if (M['call_' + k] || slow && !late || !(k === 'cook' ? this.seatCap('伙房') && this.tutN > 3 : this.bLv(k) || this.upOf(k))) continue;
      if (!all.some(r => r.job === job)) return c;
      M['call_' + k] = 1;
    }
    return null;
  },
  callIn(c) {
    const r = this.invite({ job: c[1] });
    if (!r) return null;
    if (r.job === c[1]) this.milestones['call_' + c[0]] = 1;
    if (r.lv < 2 && r.job === c[1]) { r.px[c[1]] = XPH[2] * 1.15; this.regrade(r); }
    this.visitProgress = this.visitMiss = 0;
    return r;
  },
  ratWantOf() { return Math.round(targetAt(this.hourN)); },
  guestLimitOf() { return Math.min(4, 3 + this.modCount('awning')); },
  visitWaitOf() { return visitSeconds(this.hourN, this.rats.length) / (1 + .15 * this.modCount('stove')); },
  visitor(id) { return this.guests.find(r => r.id === id); },
  invite(o = {}, source = '路过', roll = rand) {
    const road = source === '路过';
    if (road && (!this.bMax('fire') || this.guests.length >= this.guestLimit)) return null;
    // 获救者可占用预留位置，但不能挤走已有的访客。
    if (this.guests.length >= 5) return null;
    const list = [...this.rats, ...this.guests], jobs = Object.keys(JOBS).filter(k => k !== '指挥官');
    const lack = jobs.filter(k => !list.some(r => r.job === k));
    // 指引没走完，后面的房子会叫来的那几行先留着，路过的只来守墙的
    const wait = this.tutN >= 0 ? CALL.filter(c => !this.milestones['call_' + c[0]]).map(c => c[1]) : [], free = L => { const q = L.filter(k => !wait.includes(k)); return q.length ? q : L; };
    const pool = free(lack.length && ((road && this.modCount('hiring')) || roll() < .64) ? lack : jobs);
    const oldFriend = road && !list.some(r => r.core === 'ny');
    const { job, ...initial } = o;
    const r = oldFriend ? this.coreNew('ny') : this.arrival(job || (o.sci ? '研究' : pool[Math.floor(roll() * pool.length)]), initial, source === '幸存者');
    r.source = oldFriend ? '老友' : source;
    r.stay = (oldFriend ? 8 : road ? 4 : 6) + Math.floor(roll()*4) + this.topFx('菜地', 'stay');
    if (r.source === '路过' && this.modCount('lodging')) r.stay += 2;
    this.guests.push(r);
    this.emit('visit', { id: r.id });
    return r;
  },
  comeStep(dt) {
    if (!this.bMax('fire') || this.guests.length >= this.guestLimit) return;
    this.visitProgress += dt / this.visitWait;
    const c = this.phase === 'day' && !this.intro && this.callOf();
    if (!c) this.callT = 0;
    else if ((this.callT = (this.callT || 0) + dt) >= 4) { this.callT = 0; this.callIn(c); }
  },
  visitorDay(roll = rand) {
    // 守同一夜也会过日子。道别后留一个完整的在线周期，离线不能跳过最后一次招募机会。
    const full = this.guests.length >= this.guestLimit;
    let occupied=0;
    for (const r of [...this.guests].sort((a,b)=>a.stay-b.stay)) {
      r.stay=Math.max(r.stay-1,occupied);
      if (this.quiet && r.stay===0) r.stay=1;
      if (r.stay===0) {
        this.guests.splice(this.guests.indexOf(r),1);
        this.emit('depart',{name:r.n});
      }
      occupied=r.stay+1;
    }
    const exposure = this.visitProgress;
    this.visitProgress = 0;
    if (full || !this.bMax('fire') || this.guests.length >= this.guestLimit || !(exposure>0)) return;
    const call = this.callOf(1);
    if (roll() < visitChance(exposure,this.visitMiss,this.modCount('stove')) && (call ? this.callIn(call) : this.invite())) this.visitMiss = 0;
    else this.visitMiss = Math.min(3,this.visitMiss + exposure);
  },
  // 从下次天亮开始按实际来访概率推算，只显示大致等待感受。
  arrivalOutlook() {
    const h=this.hourN, n=this.rats.length, lit=!!this.modCount('stove');
    const remaining=this.phase==='day' ? Math.max(0,this.dayLen-this.pt)+this.plan.T : this.phase==='night' ? Math.max(0,this.plan.T-this.pt) : 0;
    let miss=this.visitMiss, none=1;
    for (let i=0;i<6;i++) {
      const stage=this.adv ? hourOf(this.night+i) : h;
      const exposure=i===0 ? this.visitProgress+remaining/this.visitWait : nightLen(stage)*(lit?1.15:1)/visitSeconds(stage,n);
      none *= 1-visitChance(exposure,miss,lit);
      if (none <= .5) return i===0 ? '随时可能来' : i<3 ? '应该快了' : '还得等一阵';
      miss = Math.min(3,miss+exposure);
    }
    return '还要等很久';
  },
  hireWhy(id) {
    if (!this.visitor(id)) return '访客已离开';
    if (!this.bMax('fire')) return '需要篝火';
    if (this.rats.length >= this.beds) return '床位不足';
    return '';
  },
  recruit(id) {
    if (this.hireWhy(id)) return false;
    const [r] = this.guests.splice(this.guests.findIndex(v => v.id === id), 1);
    delete r.stay;
    delete r.saidBye;
    r.day = this.night;
    this.hiredN++;
    this.join(r);
    this.add1('food', 8);
    this.sync();
    return true;
  },
  farewell(id) {
    const r = this.visitor(id);
    if (!r || r.core) return false;
    this.guests.splice(this.guests.indexOf(r), 1);
    return true;
  },
};
