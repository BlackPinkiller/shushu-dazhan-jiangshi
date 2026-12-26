// 医务室（12-26 她要的：“可以专门设置一个医务室,后面可以升级为野战医院之类的”“可以有医生鼠和护士鼠,医生鼠…是外出分队从外面带回来的高级幸存者”）。挂在 Sim 上用，界面在 campui.js，后院的房子和护士在 yard.js
// 受伤的按伤势排床位：r.hurt 要歇几夜，r.heal 已经歇了几夜，r.sev 重伤。每天早上 r.heal 加上恢复速度，歇够了归队
import { rand, clamp } from './base.js'; import { SPR } from './weather.js';
export const MED_N = 7, CARE = 3;       // 第几夜起有医务室；一名护士照看几张床
// 四级：几张床，护士、医生各几名，有床位恢复快几成，每天多几台手术
export const WARD = [
  { n: '医务室', bed: 4, nurse: 2, doc: 1, v: .25, op: 0, cost: 0, d: '一顶帐篷' },
  { n: '救护站', bed: 8, nurse: 4, doc: 1, v: .5, op: 0, cost: 6000, d: '大帐篷，搭了候诊的雨棚' },
  { n: '野战医院', bed: 14, nurse: 6, doc: 2, v: .75, op: 1, cost: 110000, d: '病房、手术帐篷、发电机和救护车' },
  { n: '流动外科医院', bed: 20, nurse: 8, doc: 3, v: 1, op: 2, cost: 1000000, d: '铁皮手术室、大病房和无线电' },
];
// 医生的专长
export const DSP = { sur: ['外科医生', '每天手术 +1 台'], phy: ['内科医生', '后勤的鼠鼠每夜多恢复 10 精力，全体每天早上多恢复生命值'], cbt: ['战地医生', '受重伤的概率 −50%'] }, DSK = Object.keys(DSP);
export const nurV = r => .3 + .012 * r.lv, docV = r => .1 + .005 * r.lv;
const AID = { hp: 55, go: 6.5, wrap: 2.6, cd: 24 };       // 夜里：生命值低到多少去包扎，路上几秒，包几秒，回来歇几秒
export const Med = {
  get medOn() { return this.night >= MED_N; }, get ward() { return WARD[(this.camp.ml || 1) - 1]; },
  // 伤员，按排床位的先后：她点了优先的、重的、还差得多的
  sick() { return this.rats.filter(r => r.hurt > 0 && !r.out).sort((a, b) => (b.pri || 0) - (a.pri || 0) || (b.sev || 0) - (a.sev || 0) || b.hurt - (b.heal || 0) - a.hurt + (a.heal || 0) || a.id - b.id); },
  nurses() { return this.crew('nurse').sort((a, b) => nurV(b) - nurV(a)); }, docs() { return this.crew('doc'); }, hasDsp(k) { return this.docs().some(r => r.dsp === k); },
  bedOf(r, L = this.sick()) { const i = L.indexOf(r); return this.medOn && i >= 0 && i < this.ward.bed ? i : -1; }, careOf(i) { return i < 0 ? null : this.nurses()[Math.floor(i / CARE)] || null; },
  // 恢复速度：没床位一夜顶一夜；有床位、有护士、有医生查房各加一截
  healV(r, L) { const i = this.bedOf(r, L); if (i < 0) return 1; const n = this.careOf(i); return 1 + this.ward.v + (n ? nurV(n) : 0) + this.docs().reduce((a, d) => a + docV(d), 0) + (this.season === SPR ? .1 : 0); },
  restN(r, L) { return Math.max(1, Math.ceil((r.hurt - (r.heal || 0)) / this.healV(r, L) - 1e-6)); }, hurtT(r, L) { return `${r.sev ? '重伤' : this.medOn ? '轻伤' : '受伤'}，休息 ${this.restN(r, L)} 夜`; },
  opsN() { const D = this.docs(); return D.length ? D.reduce((a, d) => a + 1 + (d.dsp === 'sur' ? 1 : 0), 0) + this.ward.op : 0; },
  // 受伤：ph 重伤的机会，n 轻伤歇几夜，hp 剩多少生命值
  injure(r, ph, n, hp) { r.sev = this.medOn && rand() < ph * (this.hasDsp('cbt') ? .5 : 1) ? 1 : 0; r.hurt = this.hurtN(r.sev ? 4 + (rand() < .5) : n); r.heal = !r.sev && this.postE('wash') ? .5 : 0; r.pri = 0; r.hp = hp; },
  well(r) { r.hurt = 0; delete r.heal; delete r.sev; delete r.pri; },
  // 早上：先手术，重伤转轻伤；剩下的药给轻伤的
  medDay() {
    const C = this.camp, F = C.food, L = this.sick().slice(0, this.medOn ? this.ward.bed : 99), M = { op: [], drug: 0, lack: 0 }; let n = this.opsN();
    for (const r of L) if (r.sev && n > 0) { if (!(F.med > 0)) { M.lack++; continue; } F.med--; n--; r.sev = 0; r.hurt = this.hurtN(2); r.heal = 0; M.op.push(r.id); }
    const keep = L.filter(r => r.sev).length, h = L.find(r => !M.op.includes(r.id)); if (h && F.med > (h.sev ? 0 : keep)) { F.med--; h.heal = (h.heal || 0) + 1; M.drug = 1; } C.md = M;
  },
  // 过一夜：谁歇够了
  healDay() { const L = this.sick(), V = L.map(r => this.healV(r, L)), out = []; L.forEach((r, i) => { r.heal = (r.heal || 0) + V[i]; if (r.heal >= r.hurt - 1e-6) { this.well(r); out.push(r); } }); if (this.camp.md) this.camp.md.back = out.map(r => r.id); return out; },
  get mornK() { return this.medOn ? Math.min(.35, .04 * this.crew('nurse').length) + (this.hasDsp('phy') ? .1 : 0) : 0; },
  wardCost() { return (this.camp.ml || 1) >= WARD.length ? 1e99 : WARD[this.camp.ml || 1].cost; }, buyWard() { const c = this.wardCost(); if (!this.medOn || this.money < c) return false; this.money -= c; this.camp.ml = (this.camp.ml || 1) + 1; this.tune(); return true; },
  // 医生只有小分队带得回来。带回来的等级高，有专长，医务室有空位就直接上班
  docNew(r) { r.dsp = DSK[(rand() * 3) | 0]; this.camp.dk = 0; if (this.docs().length < this.crewCap('doc')) r.job = 'doc'; },
  // ---- 夜里：护士背着急救箱上墙包扎。到了才回血，路上那只要是下去了就白跑 ----
  aidStep(dt) {
    const A = this.aids || (this.aids = []); if (this.phase !== 'night' || !this.medOn) { A.length = 0; return; }
    for (const a of A) { a.t -= dt; if (!a.done && a.t <= AID.go + AID.cd) { a.done = 1; const s = this.slots[a.i], r = a.j < 0 ? s.r : s.lds[a.j]; if (r && r.id === a.rat) { r.hp = Math.min(100, this.hpOf(r) + a.v); this.emit('aided', { i: a.i, j: a.j, v: a.v }); } } }
    for (let i = A.length - 1; i >= 0; i--) if (A[i].t <= 0) A.splice(i, 1); if ((this.aidT = (this.aidT || 0) - dt) > 0) return; this.aidT = .5; const N = this.crew('nurse'); if (A.length >= N.length) return; const f = N.find(r => !A.some(a => a.id === r.id)); if (!f) return;
    let b = null, bh = AID.hp; for (const s of this.slots) if (s.row !== 'tower') for (let j = -1; j < 2; j++) { const r = j < 0 ? s.r : s.lds[j]; if (!r || A.some(a => a.rat === r.id && !a.done)) continue; const h = this.hpOf(r); if (h < bh) { bh = h; b = [s, j, r]; } } if (!b) return;
    A.push({ id: f.id, i: b[0].i, j: b[1], rat: b[2].id, t: AID.go * 2 + AID.wrap + AID.cd, v: Math.round(26 + .8 * f.lv), done: 0 }); this.emit('aid', { i: b[0].i, j: b[1], coat: f.coat, T: AID.go, W: AID.wrap });
  },
  // 以前的档：医生补上专长、派去上班；夜数多的直接给到救护站
  medOld() { if (this.night >= 24) this.camp.ml = 2; for (const r of this.rats) if (r.pro === 'doc') { r.lv = Math.max(r.lv, 6); if (!r.dsp) r.dsp = DSK[r.id % 3]; if (!r.out && !r.hurt && !this.postOf(r) && this.docs().length < this.crewCap('doc')) r.job = 'doc'; } },
};
