// 阶段 Boss：每一大段收尾一个，难的几段中间也有（stage.js 里写着）。没打死，天亮就撤，隔一夜满血再来，打死了才往下一夜走。打死给零件、建材、资料，加一只老手
import { deepTime } from './foe5.js';
import { cableY } from './foe3.js';
export { bossReheat } from './foe3.js';
import { subOf, SUB, BAYSUB, HOURS } from './stage.js'; import { of } from './realm.js'; import { LANES, SHX, SHY, GU, HEAD, ARM, LEG, LEGF, HALF, TYPES, rand, rr, clamp } from './base.js';
// ty 是地上走的那几个在 TYPES 里的号；秃鹫王在天上，算鸟。hp 是血（千），照那个钟点该有的家当量的：跟得上的一夜打得死，差一大截的打不死
export const BOSS = [
  { k: 'butch', ty: 11, name: '屠夫', hp: 20, tip: '会把丧尸扔上城墙，靠近后劈砍城墙。使用火炮和重机枪集中攻击' },
  { k: 'giant', ty: 10, name: '巨尸', hp: 46, tip: '用手扒城墙，打断双腿后仍会爬行。使用重炮和反坦克武器' },
  { k: 'iron', ty: 12, name: '铁甲巨尸', hp: 75, tip: '装甲完好时子弹几乎无效，先用火炮和反坦克武器击碎装甲' },
  { k: 'brood', ty: 13, name: '巢母', hp: 165, hold: 470, tip: '先在远处产出丧尸，生命值降低后逼近城墙。使用迫击炮、狙击手和支援火力' },
  { k: 'king', ty: 0, name: '秃鹫王', hp: 54, tip: '空中单位，俯冲攻击炮手并空投丧尸，依靠防空炮击落' },
  { k: 'tower', ty: 13, name: '尸塔', hp: 420, hold: 400, tip: '一层层丧尸搭成的塔，从高处把丧尸抛上城墙。先用重炮打断底座' },
  { k: 'digm', ty: 13, name: '掘地母体', hp: 600, hold: 200, tip: '钻入地下时伤害大幅降低，冒头的几秒内集中所有火力' },
  { k: 'hurl', ty: 10, name: '投石巨尸', hp: 1300, hold: 880, tip: '站在最远处投掷汽车，优先砸中排和后排。使用射程最远的火炮和支援' },
  { k: 'wail', ty: 11, name: '哭丧者', hp: 680, hold: 420, tip: '哭声会熄灭探照灯，震伤城墙上的鼠鼠，并唤醒周围的尸体。备好照明弹' },
  { k: 'lord', ty: 12, name: '尸王', hp: 1250, hold: 520, tip: '指挥尸潮分批进攻：先是盾队，再是尸潮，最后全体狂暴。先用火炮和反坦克武器击碎装甲' },
  // 红烟囱钢厂
  { k: 'furn', ty: 13, name: '炉膛', hp: 1500, hp1: 750, hold: 430, tip: '肚子里烧着火。炉门关着时伤害大幅降低，开炉喷火的几秒内集中所有火力' },
  { k: 'magn', ty: 12, name: '磁铁', hp: 1900, hold: 470, tip: '胸口的电磁吸盘会把打掉的铁甲吸回身上。吸的时候打断它' },
  { k: 'cast', ty: 10, name: '铁人', hp: 4200, tip: '刚从铸造坑爬出来，浑身通红，凉下来以后极难击穿。趁热打' },
  { k: 'haul', ty: 10, name: '拖锚的', hp: 1800, hp1: 210, hold: 123, tip: '退潮时拖锚上岸。趁它抡锚时集中开火，让铁锚砸回尸群。' },
  { k: 'whale', ty: 10, name: '鲸', hp: 3000, hp1: 2100, hold: 213, tip: '涨潮时被尸群扛上岸。打破气包冲倒丧尸，当心鲸腹裂开。' },
  { k: 'ghost', ty: 10, name: '鬼船', hp: 4800, hold: 390, tip: '靠岸前用火炮、深弹和支援攻击。打掉水线和驾驶台，阻止尸群上岸。' },
];
BOSS[16] = { k: 'glac', ty: 10, name: '冰川', hp: 4600, hp1: 720, hold: 101, tip: '冰层崩落时会掉下冰壳尸。用火和爆炸融冰，打断冲撞后瞄准裂缝' };
BOSS[17] = { k: 'pylon', ty: 10, name: '铁塔', hp: 9600, hold: 360, tip: '断线会切断局部供电。塔身发亮时集中火力，打断电弧' };
BOSS[18] = { k: 'deep', ty: 10, name: '库底的', hp: 13000, hold: 107, tip: '水位越低，现身越早。开闸冲掉闸门盾，集中攻击潜水钟' };
// 守过最后一夜以后轮着来的
const RING = of({ port: [13, 7, 14, 5, 15, 9, 13, 6, 14, 8, 15, 3], dam: [16, 7, 17, 5, 18, 9, 16, 6, 17, 8, 18, 3], bay: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], mill: [10, 7, 11, 5, 12, 9, 10, 6, 11, 8, 12, 3] });
const NB = n => { const s = subOf(n); return s.boss && n === s.n1 ? BOSS.findIndex(b => b.name === s.boss) : -1; };
export const bossAt = n => { if (n > SUB.at(-1).n1) return n % 12 ? null : { k: RING[(n / 12) % RING.length], t: 1 }; const k = NB(n); return k < 0 ? null : { k, t: 0 }; };
const BH = BOSS.map(b => ([...SUB, ...BAYSUB].find(s => s.boss === b.name) || {}).t1 || HOURS);
export const bossName = q => BOSS[q.k].name;
// 头一回打死给多少，跟着钟点涨；回来当小头目、硬怪的给几成在 mobs.js 的 CUT
export const bossPay = h => ({ part: Math.round(26 + 34 * h ** .85), wood: Math.round(40 + 22 * h ** .8), build: Math.round(h > 9 ? 6 + h * .9 : 0), book: 1 + (h / 14 | 0) });
const HAND = 1.5, HOLD13 = 470, QU = [1, .8, .65];
export const Boss = {
  bossNight() { const n = this.night, q = bossAt(n); if (q && this.bossK !== n) { this.bossK = n; this.bossQ.push({ ...q, n, hp: 1 }); } this.boss = null; this.bossUp = false; },
  // 一百小时以后轮着再来的，血跟着钟点涨
  // hp1：到了新据点头一个 Boss，墙上才架起几门炮，头一回来的时候按这个算
  bossHP(q) { const B = BOSS[q.k]; return Math.round((q.t ? B.hp * (this.hourN / BH[q.k]) ** 1.5 : B.hp1 || B.hp) * 1000); },
  // 再过几夜来 Boss（三夜以内才有动静）；0 是今晚，-1 没有
  get omen() { for (let d = 0; d < 4; d++) if (bossAt(this.night + d)) return d; return -1; },
  // 情报：两夜以内要来的 Boss 是谁、怕什么
  get intelB() { if (this.tk1 !== this.night || this.tkR !== this.rats.length + (this.pt | 0)) { this.tk1 = this.night; this.tkR = this.rats.length + (this.pt | 0); this.tkB = null; if (this.rats.some(r => !r.hurt && this.has(r, 'intel'))) for (let d = 0; d < 3 && !this.tkB; d++) { const q = bossAt(this.night + d); if (q) { const B = BOSS[q.k]; this.tkB = { d, name: B.name, tip: B.tip, k: B.k }; } } } return this.tkB; },
  bossStep(dt) {
    if (this.phase !== 'night') return; if (!this.bossUp && this.bossQ.length && this.pt >= (this.bossQ[0].k === 18 ? deepTime(this.water, this.plan.tH - 9) : this.plan.tH - 9)) { this.bossUp = true; this.spawnBoss(this.bossQ[0]); }
    this.hurlStep(dt);
    const b = this.boss; if (!b) return; if (b.bird) { b.hp = Math.max(0, b.bird.hp); if (b.hp > 0) this.bossCore(-1, b, dt); return; } const i = this.el.find(j => this.id[j] === b.id && !this.st[j]); if (i === undefined) return;
    this.fl[i] = this.tum[i] = 0;
    if (b.ram) this.bossRam(i, b);
    if (b.k >= 10 && this.mapTick(i, b, dt) && b.k === 15) return;
    if (b.hearth && this.bossHeat(i,b,dt)) return;
    b.hp = Math.max(0,this.hp[i]);
    if (b.k === 9 && b.ph > 0 && !b.bare) { b.bare = 1; this.emit('gbreak', { x: this.x[i], y: this.y[i], z: this.z[i] }); }
    if (b.k === 2 && !this.vr[i] && b.ph > 0) { this.vr[i] = 1; this.emit('gbreak', { x: this.x[i], y: this.y[i], z: this.z[i] }); } if (this.bossCore(i, b, dt)) return;
    if (b.id2) this.boss2Step(i, b, dt); else if (b.k === 0) this.butchStep(i, dt); else if (b.k === 3) this.broodStep(i, dt);
  },
  spawnBoss(q) {
    const B = BOSS[q.k], mhp = this.bossHP(q), hp = Math.max(1, Math.round(mhp * q.hp)), b = this.boss = { ...q, name: bossName(q), mhp, hp, id: 0, bird: null, hold: B.hold || 0, id2: q.k > 4 ? B.k : '', ph: 0, bigT: 3, roar: 0, sta: 0, ch: null, rush: 0 };
    if (!B.ty) { b.bird = { x: this.spawnX + 160, y: this.wallH + 230, z: .5, vx: -200, vy: 0, st: 0, t: 0, cd: 3, a: 0, dir: -1, hit: 0, v: 2, king: 1, hp, sp: 170, load: 0, n: 0 }; this.birds.push(b.bird); this.foeSee('king'); }
    else { const l = 4 + ((rand() * 2) | 0), i = this.add(B.ty, this.spawnX + 80, l); if (i < 0) { this.bossUp = false; this.boss = null; return; } this.zo[i] = 0; this.z[i] = (l + .5) / LANES; this.hp[i] = hp; this.mhp[i] = mhp; this.et[i] = 5; this.vr[i] = q.k > 4 ? 100 + q.k : q.hp < .6 ? 1 : 0;        // 12 号（铁甲巨尸）的 1 是甲碎了；100 往上是后来的五个，照这个认样子
      b.id = this.id[i]; if (q.k >= 10) this.mapInit(b, mhp, i); this.foeSee(B.k); }
    this.emit('boss', { k: q.k, name: b.name, back: q.hp < 1 });
  },
  // 半空中的丧尸：arc 是抛上去多高，0 就是从天上往下掉。x、y、vx、vy 每步算好，防空炮、防空机枪、塔顶那挺照着打
  hurlNew(o) { this.hurl.push({ hz: 1, st: 0, t: 0, hp: 90, hit: 0, arc: 0, x: o.x0, y: o.y0, vx: 0, vy: 0, ...o }); },
  // 落到墙头上：已经站着好几只了，后来的直接摔碎，砸着旁边的
  hurlStep(dt) {
    for (let k = this.hurl.length - 1; k >= 0; k--) {
      const h = this.hurl[k]; if (h.st) { this.hurl.splice(k, 1); continue; } h.t += dt; if (h.hit > 0) h.hit -= dt * 5; const u = Math.min(1, h.t / h.T), y1 = this.wallH + 14, x = h.line ? h.line.x * (1 - u) - 6 * u : h.x0 + (h.x1 - h.x0) * u, y = h.line ? cableY(h.line, u) : h.arc ? h.y0 + (y1 - h.y0) * u + 4 * h.arc * u * (1 - u) : h.y0 + (y1 - h.y0) * u * u; h.vx = (x - h.x) / dt; h.vy = (y - h.y) / dt; h.x = x; h.y = y; if (u < 1) continue;
      this.hurl.splice(k, 1); const j = this.hurlOut(h); if (j < 0) continue; if (h.line) this.hp[j] = h.hp; this.y[j] = this.ay[j] = this.wallH + 12; this.vx[j] = -50; this.vy[j] = 0; this.fl[j] = .2; this.tp[j] = 1; let up = 0; for (let q = 0; q < this.n; q++) if (this.tp[q] && !this.st[q]) up++; if (up > 3 + (this.boss?.ph || 0)) { const s = this.slots.filter(s => s.r && s.row === 'front').sort((a, b) => Math.abs(a.z - h.z) - Math.abs(b.z - h.z))[0]; if (s && Math.abs(s.z - h.z) < .22) this.wound(s, rr(9, 16), rr(.8, 1.4)); this.shed(j, 0, 1, 200); this.mi[j] = 255; this.kill(j, 'log'); } this.emit('thud', { x: h.x1, y: this.wallH, z: h.z, p: 160 });
    }
  },
  hurlOut(h) { const j = this.add(0, h.x, clamp((h.z * LANES) | 0, 0, LANES - 1)); if (j < 0) return j; this.vr[j] = h.v; this.z[j] = h.z; this.ax[j] = h.x; this.y[j] = this.ay[j] = h.y; return j; },
  // 在半空挨了打：炮弹炸着的整个碎掉，机枪打的断胳膊断腿，往下掉
  hurlHurt(h, d, c) {
    if (h.st) return; h.hp -= d; h.hit = 1; if (h.hp > 0) return; h.st = 8; const j = this.hurlOut(h); if (j < 0) return; this.vx[j] = h.vx * .35 + rr(-20, 60); this.vy[j] = h.vy * .3 + rr(40, 110); this.fl[j] = .9; this.tum[j] = GU + 2; if (c === 'aa') { this.shed(j, 0, 1, 260); this.mi[j] = 255; } else { const m = [HALF, HEAD | ARM, LEG | LEGF][(rand() * 3) | 0]; this.shed(j, m, 0, 200); this.mi[j] |= m; } this.kill(j, c); this.shot0 = (this.shot0 || 0) + 1; this.emit('hzdie', { x: h.x, y: h.y, z: h.z, c });
  },
  // 屠夫：半路上抓起一只往墙上扔；到了墙根抡刀劈
  butchStep(i, dt) {
    this.et[i] -= dt; const x = this.x[i]; if (this.es[i] === 1) { if (this.et[i] < HAND * .48 && !this.dn[i]) { this.dn[i] = 1; const z = this.z[i]; if (x > 130) { this.hurlNew({ T: 1 + x / 640, arc: 90 + x * .06, x0: x - 24, y0: 150 * this.gk(), z, x1: rr(-46, -20), v: (rand() * 8) | 0 }); this.emit('throw', {}); } else { this.frontHit(z, 2, 10, 20, 1.2, 2); this.batter(.08); this.emit('gslam', { x: 4, y: this.wallH * .72, z }); } } if (this.et[i] <= 0) { this.es[i] = 0; this.et[i] = (x > 130 ? rr(5.5, 7.5) : rr(2.6, 3.8)) * this.bossQ2(i); } }
    else if (this.et[i] <= 0) { if (x < 130 || x < 820 && this.over < 6 && !this.hurl.length) { this.es[i] = 1; this.dn[i] = 0; this.et[i] = HAND; } else this.et[i] = .5; }
  },
  // 巢母：站在远处一窝一窝地下，隔一阵下几只会爬墙的
  broodStep(i, dt) {
    this.et[i] -= dt; const x = this.x[i], z = this.z[i]; if (this.es[i] === 1) { if (this.et[i] < .7 && !this.dn[i]) { this.dn[i] = 1; const kin = ++this.eN % 4 === 0; this.broodOut(i, kin, Math.round(((kin ? 4 : 7 + Math.min(9, this.lv | 0)) + 3 * (this.bossOf(i)?.ph || 0)) * this.scOf(i) ** 3)); } if (this.et[i] <= 0) { this.es[i] = 0; this.et[i] = rr(2.6, 3.8) * this.bossQ2(i); } }
    else if (this.et[i] <= 0) { if (x < 800) { this.es[i] = 1; this.dn[i] = 0; this.et[i] = 1.4; } else this.et[i] = .4; }
  },
  broodOut(i, kin, n) {
    const x = this.x[i], z = this.z[i]; for (let q = 0; q < n && this.n < this.cap - 300; q++) { const j = this.add(kin ? 6 : rand() < .3 ? 1 : 0, x - rr(20, 70), clamp((z * LANES + rr(-2.4, 2.4)) | 0, 0, LANES - 1)); if (j < 0) break; this.y[j] = this.ay[j] = rr(30, 70); this.vx[j] = -rr(120, 330); this.vy[j] = rr(20, 190); this.fl[j] = .35; if (kin) { this.et[j] = 0; this.fl[j] = 0; } else this.tum[j] = GU + rr(0, .5); } this.emit('birth', { x: x - 44, y: 60 * this.gk(), z });
  },
  bossHold() { return this.boss?.hold || HOLD13; },
  // 秃鹫王：0 飞过来 1 在墙头上空盘着、往下扔 2 俯冲 3 拉起来飞远再绕回来
  kingStep(b, dt) {
    const o = this.boss?.bird === b ? this.boss : null, ph = o?.ph || 0; let tx, ty, sp = b.sp, turn = 1.8; b.st0 = b.st; if (o && b.st !== 5 && (this.bossBusy(o) || b.st === 2 && o.ch)) { tx = o.ch ? 330 : b.x + (o.sta > 0 ? 60 : -4); ty = this.wallH + (o.sta > 0 ? 130 : o.ch ? 165 : 235); sp = o.ch ? 230 : 60; turn = 3;        /* 蓄力的时候退到墙外前方：塔顶的枪够得着，才打得断 */ b.wd = o.ch ? 1 : 0; if (o.sta > 0) { b.st = 3; b.wd = 0; } }
    else if (b.wd && b.st === 1) { b.wd = 0; b.pt = 0; b.st = 2; b.pt = 4; b.more = ph; tx = b.x; ty = b.y; }
    else if (b.st === 5) { tx = b.x + 400; ty = b.y + 260; sp = 300; if (b.x > this.spawnX + 260 || b.y > this.wallH + 900) return false; }
    else if (b.st === 0) { tx = 60; ty = this.wallH + 200 + 14 * Math.sin(b.t * 1.4); if (b.x < 200) { b.st = 1; b.cd = 2; b.pt = 9; } }
    else if (b.st === 1) { b.a += dt * .8; tx = 40 + Math.cos(b.a) * 190; ty = this.wallH + 190 + Math.sin(b.a) * 46; b.cd -= dt; b.pt -= dt; if (b.cd <= 0) { b.cd = 3.2 * QU[ph]; if (this.over < 6) for (let q = 0; q <= ph; q++) { this.hurlNew({ T: .95, x0: b.x, y0: b.y - 40, z: clamp(b.z + q * rr(-.3, .3), .05, .95), x1: clamp(b.x, -60, -20), v: (rand() * 8) | 0 }); this.emit('drop', { x: b.x, y: b.y, z: b.z }); } } if (b.pt <= 0) { const L = this.slots.filter(s => s.r && s.g && s.row !== 'tower'); if (L.length) { b.tgt = L[(rand() * L.length) | 0]; if (o) this.bossCharge(-1, o); else { b.st = 2; b.pt = 4; } this.emit('screech', {}); } else b.pt = 3; } }
    else if (b.st === 2) { const s = b.tgt; tx = s.x + 10; ty = this.wallH + s.y + 44; sp = 520; turn = 5; b.z += (s.z - b.z) * .06; b.pt -= dt; if (Math.hypot(b.x - tx, b.y - ty) < 26 || b.pt <= 0) { if (b.pt > 0) { for (const q of this.slots.filter(q => q.r && Math.abs(q.x - s.x) < 50).sort((p, q) => Math.abs(p.z - s.z) - Math.abs(q.z - s.z)).slice(0, 3)) this.wound(q, rr(15, 28), rr(1.4, 2.2)); this.emit('gslam', { x: tx, y: this.wallH + s.y, z: s.z, air: 1 }); } b.st = 3; const L = b.more > 0 ? this.slots.filter(s => s.r && s.g && s.row !== 'tower') : []; if (L.length) { b.more--; b.tgt = L[(rand() * L.length) | 0]; b.st = 4; } } }
    else if (b.st === 4) { tx = 330; ty = this.wallH + 210; sp = 380; turn = 3.4; if (b.x > 230) { b.st = 2; b.pt = 4; } }
    else { tx = 760; ty = this.wallH + 260; sp = 250; if (b.x > 680) { b.st = 0; b.n++; } }
    const ax = tx - b.x, ay = ty - b.y, d = Math.hypot(ax, ay) || 1, q = Math.min(1, turn * dt); b.vx += (ax / d * sp - b.vx) * q; b.vy += (ay / d * sp - b.vy) * q; b.x += b.vx * dt; b.y += b.vy * dt; b.z += (.5 - b.z) * (b.st === 2 ? 0 : .01); if (Math.abs(b.vx) > 40) b.dir = b.vx < 0 ? -1 : 1; return true;
  },
  // 天亮了、墙丢了：没打死的走了
  bossGone(why) { const b = this.boss; this.boss = null; if (!b || !this.bossQ.length) return; const u = clamp(b.hp / b.mhp, .02, 1); this.emit('bossgone', { name: b.name, u, why }); },
  bossDown(x, y, z) {
    const b = this.boss; if (!b) return; this.boss = null; this.bossQ.shift(); this.bossN = (this.bossN || 0) + 1; if (!b.bird && b.k!==14 && b.k!==15) this.bossFall(x, z);
    const w = bossPay(this.hourN); for (const k in w) this.add1(k, w[k]); this.labGift(2); const r = this.invite({}, '幸存者');
    this.emit('bossdown', { name: b.name, got: w, rat: r?.id || 0, x, y, z, k: b.k });
  },
};
