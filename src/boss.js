// 阶段 boss：每十夜一个，五种轮着来，一轮比一轮结实。没打死，天亮就撤，下一夜带着剩下的血再来。打死给一大笔零件、研发点、一只等级高的鼠鼠，再三选一拿一样一直有效的战利品
import { LANES, SHX, SHY, GU, HEAD, ARM, LEG, LEGF, HALF, TYPES, rand, rr, clamp, pace } from './base.js';
import { LINES } from './arms.js';
// ty 是地上走的那几个在 TYPES 里的号；秃鹫王在天上，算鸟。hp 是头一回来的血，lv0 是那一夜走到哪一步
export const BOSS = [
  { k: 'butch', ty: 11, name: '屠夫', hp: 40000, tip: '会把丧尸扔上城墙，靠近后劈砍城墙。使用火炮和重机枪集中攻击' },
  { k: 'giant', ty: 10, name: '巨尸', hp: 130000, tip: '用手扒城墙，打断双腿后仍会爬行。使用重炮和反坦克武器' },
  { k: 'iron', ty: 12, name: '铁甲巨尸', hp: 170000, tip: '装甲完好时子弹几乎无效，先用火炮和反坦克武器击碎装甲' },
  { k: 'brood', ty: 13, name: '巢母', hp: 260000, tip: '停在远处不断产出丧尸，使用迫击炮、狙击手和支援火力' },
  { k: 'king', ty: 0, name: '秃鹫王', hp: 220000, tip: '空中单位，俯冲攻击炮手并空投丧尸，依靠防空炮击落' },
];
BOSS.forEach((B, i) => B.lv0 = pace(10 * (i + 1)));
export const bossAt = n => n % 10 ? null : { k: (n / 10 - 1) % BOSS.length, t: Math.floor((n / 10 - 1) / BOSS.length) };
export const bossName = q => BOSS[q.k].name + (q.t ? ` ${['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][q.t] || q.t + 1}` : '');
// 战利品：每样最多拿五次
export const LOOT = {
  part: ['拆解工具', '零件获取 +10%'], rp: ['技术图纸', '研发点获取 +10%'], wall: ['钢筋水泥', '城墙升级价格 −8%'], load: ['弹药传送带', '全体装填速度 +6%'], acc: ['校准靶', '全体精准度 +5%'],
  med: ['防弹插板', '鼠鼠受到的伤害 −20%'], xp: ['训练手册', '鼠鼠获得的经验 +15%'], phone: ['野战电话', '支援装备冷却时间 −5%'], horn: ['军号', '技能冷却时间 −6%'],
};
const LMAX = 5, HAND = 1.5, HOLD13 = 470;
export const Boss = {
  bossNight() { const n = this.night, q = bossAt(n); if (q && this.bossK !== n) { this.bossK = n; this.bossQ.push({ ...q, n, hp: 1 }); } this.boss = null; this.bossUp = false; },
  // 血跟着走到哪一步长，往后同一种再来更厚
  bossHP(q) { const B = BOSS[q.k]; return Math.round(B.hp * Math.pow(Math.max(1, this.lv / B.lv0), 3)); },
  bossStep(dt) {
    if (this.phase !== 'night') return; if (!this.bossUp && this.bossQ.length && this.pt >= this.plan.tH - 9) { this.bossUp = true; this.spawnBoss(this.bossQ[0]); }
    this.hurlStep(dt);
    const b = this.boss; if (!b) return; if (b.bird) { b.hp = Math.max(0, b.bird.hp); return; } const i = this.el.find(j => this.id[j] === b.id && !this.st[j]); if (i === undefined) return; b.hp = Math.max(0, this.hp[i]);
    if (b.k === 0) this.butchStep(i, dt); else if (b.k === 3) this.broodStep(i, dt); else if (b.k === 2 && !this.vr[i] && this.hp[i] < this.mhp[i] * .6) { this.vr[i] = 1; this.emit('gbreak', { x: this.x[i], y: this.y[i], z: this.z[i] }); }
  },
  spawnBoss(q) {
    const B = BOSS[q.k], mhp = this.bossHP(q), hp = Math.max(1, Math.round(mhp * q.hp)), b = this.boss = { ...q, name: bossName(q), mhp, hp, id: 0, bird: null };
    if (!B.ty) { b.bird = { x: this.spawnX + 160, y: this.wallH + 230, z: .5, vx: -200, vy: 0, st: 0, t: 0, cd: 3, a: 0, dir: -1, hit: 0, v: 2, king: 1, hp, sp: 170, load: 0, n: 0 }; this.birds.push(b.bird); this.foeSee('king'); }
    else { const l = 4 + ((rand() * 2) | 0), i = this.add(B.ty, this.spawnX + 80, l); if (i < 0) { this.bossUp = false; this.boss = null; return; } this.zo[i] = 0; this.z[i] = (l + .5) / LANES; this.hp[i] = hp; this.mhp[i] = mhp; this.et[i] = 5; this.vr[i] = q.hp < .6 ? 1 : 0; b.id = this.id[i]; }
    this.emit('boss', { k: q.k, name: b.name, back: q.hp < 1 });
  },
  // 半空中的丧尸：arc 是抛上去多高，0 就是从天上往下掉。x、y、vx、vy 每步算好，防空炮、防空机枪、塔顶那挺照着打
  hurlNew(o) { this.hurl.push({ hz: 1, st: 0, t: 0, hp: 90, hit: 0, arc: 0, x: o.x0, y: o.y0, vx: 0, vy: 0, ...o }); },
  hurlStep(dt) {
    for (let k = this.hurl.length - 1; k >= 0; k--) {
      const h = this.hurl[k]; if (h.st) { this.hurl.splice(k, 1); continue; } h.t += dt; if (h.hit > 0) h.hit -= dt * 5; const u = Math.min(1, h.t / h.T), y1 = this.wallH + 14, x = h.x0 + (h.x1 - h.x0) * u, y = h.arc ? h.y0 + (y1 - h.y0) * u + 4 * h.arc * u * (1 - u) : h.y0 + (y1 - h.y0) * u * u; h.vx = (x - h.x) / dt; h.vy = (y - h.y) / dt; h.x = x; h.y = y; if (u < 1) continue;
      this.hurl.splice(k, 1); const j = this.hurlOut(h); if (j < 0) continue; this.y[j] = this.ay[j] = this.wallH + 12; this.vx[j] = -50; this.vy[j] = 0; this.fl[j] = .2; this.tp[j] = 1; this.emit('thud', { x: h.x1, y: this.wallH, z: h.z, p: 160 });
    }
  },
  hurlOut(h) { const j = this.add(0, h.x, clamp((h.z * LANES) | 0, 0, LANES - 1)); if (j < 0) return j; this.vr[j] = h.v; this.z[j] = h.z; this.ax[j] = h.x; this.y[j] = this.ay[j] = h.y; return j; },
  // 在半空挨了打：炮弹炸着的整个碎掉，机枪打的断胳膊断腿，往下掉
  hurlHurt(h, d, c) {
    if (h.st) return; h.hp -= d; h.hit = 1; if (h.hp > 0) return; h.st = 8; const j = this.hurlOut(h); if (j < 0) return; this.vx[j] = h.vx * .35 + rr(-20, 60); this.vy[j] = h.vy * .3 + rr(40, 110); this.fl[j] = .9; this.tum[j] = GU + 2; if (c === 'aa') { this.shed(j, 0, 1, 260); this.mi[j] = 255; } else { const m = [HALF, HEAD | ARM, LEG | LEGF][(rand() * 3) | 0]; this.shed(j, m, 0, 200); this.mi[j] |= m; } this.kill(j, c); this.shot0 = (this.shot0 || 0) + 1; this.emit('hzdie', { x: h.x, y: h.y, z: h.z, c });
  },
  // 屠夫：半路上抓起一只往墙上扔；到了墙根抡刀劈
  butchStep(i, dt) {
    this.et[i] -= dt; const x = this.x[i]; if (this.es[i] === 1) { if (this.et[i] < HAND * .48 && !this.dn[i]) { this.dn[i] = 1; const z = this.z[i]; if (x > 130) { this.hurlNew({ T: 1 + x / 640, arc: 90 + x * .06, x0: x - 24, y0: 150 * this.gk(), z, x1: rr(-46, -20), v: (rand() * 8) | 0 }); this.emit('throw', {}); } else { const L = this.slots.filter(s => s.r && s.row === 'front').sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z)).slice(0, 3); for (const s of L) this.wound(s, rr(14, 28), rr(1.2, 2)); this.emit('gslam', { x: 4, y: this.wallH * .72, z }); } } if (this.et[i] <= 0) { this.es[i] = 0; this.et[i] = x > 130 ? rr(5.5, 7.5) : rr(2.6, 3.8); } }
    else if (this.et[i] <= 0) { if (x < 130 || x < 820 && this.over < 2 && !this.hurl.length) { this.es[i] = 1; this.dn[i] = 0; this.et[i] = HAND; } else this.et[i] = .5; }
  },
  // 巢母：站在远处一窝一窝地下，隔一阵下几只会爬墙的
  broodStep(i, dt) {
    this.et[i] -= dt; const x = this.x[i], z = this.z[i]; if (this.es[i] === 1) { if (this.et[i] < .7 && !this.dn[i]) { this.dn[i] = 1; const kin = ++this.eN % 4 === 0, n = kin ? 4 : 7 + Math.min(9, this.lv | 0); for (let q = 0; q < n && this.n < this.cap - 300; q++) { const j = this.add(kin ? 6 : rand() < .3 ? 1 : 0, x - rr(20, 70), clamp((z * LANES + rr(-2.4, 2.4)) | 0, 0, LANES - 1)); if (j < 0) break; this.y[j] = this.ay[j] = rr(30, 70); this.vx[j] = -rr(120, 330); this.vy[j] = rr(20, 190); this.fl[j] = .35; if (kin) { this.et[j] = 0; this.fl[j] = 0; } else this.tum[j] = GU + rr(0, .5); } this.emit('birth', { x: x - 44, y: 60 * this.gk(), z }); } if (this.et[i] <= 0) { this.es[i] = 0; this.et[i] = rr(2.6, 3.8); } }
    else if (this.et[i] <= 0) { if (x < 800) { this.es[i] = 1; this.dn[i] = 0; this.et[i] = 1.4; } else this.et[i] = .4; }
  },
  bossHold() { return HOLD13; },
  // 秃鹫王：0 飞过来 1 在墙头上空盘着、往下扔 2 俯冲 3 拉起来飞远再绕回来
  kingStep(b, dt) {
    let tx, ty, sp = b.sp, turn = 1.8; b.st0 = b.st; if (b.st === 5) { tx = b.x + 400; ty = b.y + 260; sp = 300; if (b.x > this.spawnX + 260 || b.y > this.wallH + 900) return false; }
    else if (b.st === 0) { tx = 60; ty = this.wallH + 200 + 14 * Math.sin(b.t * 1.4); if (b.x < 200) { b.st = 1; b.cd = 2; b.pt = 9; } }
    else if (b.st === 1) { b.a += dt * .8; tx = 40 + Math.cos(b.a) * 190; ty = this.wallH + 190 + Math.sin(b.a) * 46; b.cd -= dt; b.pt -= dt; if (b.cd <= 0) { b.cd = 3.2; if (this.over < 2) { this.hurlNew({ T: .95, x0: b.x, y0: b.y - 40, z: b.z, x1: clamp(b.x, -60, -20), v: (rand() * 8) | 0 }); this.emit('drop', { x: b.x, y: b.y, z: b.z }); } } if (b.pt <= 0) { const L = this.slots.filter(s => s.r && s.g && s.row !== 'tower'); if (L.length) { b.tgt = L[(rand() * L.length) | 0]; b.st = 2; b.pt = 4; this.emit('screech', {}); } else b.pt = 3; } }
    else if (b.st === 2) { const s = b.tgt; tx = s.x + 10; ty = this.wallH + s.y + 44; sp = 520; turn = 5; b.z += (s.z - b.z) * .06; b.pt -= dt; if (Math.hypot(b.x - tx, b.y - ty) < 26 || b.pt <= 0) { if (b.pt > 0) { for (const q of this.slots.filter(q => q.r && Math.abs(q.x - s.x) < 50).sort((p, q) => Math.abs(p.z - s.z) - Math.abs(q.z - s.z)).slice(0, 3)) this.wound(q, rr(22, 40), rr(2, 3)); this.emit('gslam', { x: tx, y: this.wallH + s.y, z: s.z, air: 1 }); } b.st = 3; } }
    else { tx = 760; ty = this.wallH + 260; sp = 250; if (b.x > 680) { b.st = 0; b.n++; } }
    const ax = tx - b.x, ay = ty - b.y, d = Math.hypot(ax, ay) || 1, q = Math.min(1, turn * dt); b.vx += (ax / d * sp - b.vx) * q; b.vy += (ay / d * sp - b.vy) * q; b.x += b.vx * dt; b.y += b.vy * dt; b.z += (.5 - b.z) * (b.st === 2 ? 0 : .01); if (Math.abs(b.vx) > 40) b.dir = b.vx < 0 ? -1 : 1; return true;
  },
  // 天亮了、墙丢了：没打死的记下还剩多少血
  bossGone(why) { const b = this.boss; this.boss = null; if (!b || !this.bossQ.length) return; const u = clamp(b.hp / b.mhp, .02, 1); this.bossQ[0].hp = u; this.emit('bossgone', { name: b.name, u, why }); },
  bossDown(x, y, z) {
    const b = this.boss; if (!b) return; this.boss = null; this.bossQ.shift(); this.bossN = (this.bossN || 0) + 1; const P = this.plan, B = BOSS[b.k];
    // 零件大约是这一夜尸潮的两倍，研发点三条各给一夜的
    const part = Math.round(P.H * 2.2 * this.scrapK * this.ratPart / 10) * 10, rp = Math.round(P.H * 1.1 * this.ratRP); this.money += part; this.earned += part; this.addRP(rp);
    const L = LINES.filter(l => l.row !== 'tower' || this.night >= 8), cls = rand() < .3 ? 'loader' : L[(rand() * L.length) | 0].id, r = this.cand(cls, rr(.8, 1), Math.min(24, 4 + Math.round(this.lv * 2))); r.cost = 0; r.day = this.night; this.rats.push(r); this.fillLd();
    const K = Object.keys(LOOT).filter(k => (this.loot[k] || 0) < LMAX), pick = []; while (pick.length < 3 && K.length) pick.push(K.splice((rand() * K.length) | 0, 1)[0]); if (pick.length) this.lootQ.push(pick);
    this.emit('bossdown', { name: b.name, part, rp, rat: r.id, x, y, z, k: b.k });
  },
  takeLoot(k) { const q = this.lootQ[0]; if (!q || !q.includes(k)) return false; this.lootQ.shift(); this.loot[k] = (this.loot[k] || 0) + 1; this.tune(); return true; },
};
