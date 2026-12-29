// 开局那一仗（12-27 她说开局“不知道做什么”，要“做个小剧情, 开局守了一波丧尸, 点点或者奶油入场那种”）：标题页上那几只就是头一拨，不用等天亮；
// 塔顶先让玩家自己打，五秒多没动手就自动打，什么时候按下鼠标都又归玩家；开关自己切过的（set）照切的来，动手打过的（sh）打完也留在手动；点点从路上跑来，后头追着几只，半路绊一跤，顺着墙面爬上来，洗把脸就站到前排。清完天亮。
// 奶油在篝火边等待招募。这一仗里不存档，关掉重开就从头来。
// 不用画面的地方（tools/、开发用的 ?play）走 introSkip：直接从第 2 天早上开始，点点已经在墙上。
import { LANES, SHX, SHY, RK, rr, clamp } from './base.js';
const RUN = 84 * RK, TRIP = 1.15, Z0 = .34, Z1 = .1;        // RUN：跑一轮腿过多远；TRIP：绊一跤几秒；Z0 跑在路的哪一排，Z1 从墙的哪儿爬
export const Intro = {
  introGo() {
    this.startNight(); this.watchBook.opening = true; const P = this.plan;
    P.small.length = P.birds.length = P.el.length = 0; P.tH = 1e9; P.T = 62; P.H = 8;
    this.intro = { s: 0, t: 0, id: 0, sh: 0, k0: this.kills, r: null }; this.myAuto = 0;
  },
  introSkip() { const r = this.come(); r.at = '前排'; this.night = 2; this.best = 1; this.setNight(); this.replan(); this.dayLen = this.dayOf(); this.sync(); this.ev.length = 0; return this; },
  // 追着他跑的、最后那几只：从路尽头一起出来，比平时走得快
  introAdd(n, x, z, sp) { for (let k = 0; k < n; k++) { const q = clamp(z + rr(-.26, .3), .03, .95), i = this.add(0, x + k * 26 + rr(0, 18), (q * LANES) | 0); if (i >= 0) { this.sp[i] = sp * rr(.88, 1.12); this.drv[i] = 1; } } this.plan.H = Math.max(0, this.plan.H - n); },
  // 他在跑的时候，一盏灯追着他，一盏照后头追的。灯有分量、跟得慢，往前多指一点才正好罩住
  introLit() { const r = this.intro?.r; if (!r) return; const X = r.x + r.z * SHX, Y = r.y + r.z * SHY; for (const L of this.lights) { L.tx = Math.max(40, X + (L.k ? 230 : 0) - (r.act === 'run' ? r.v * .72 : 10)); L.ty = Y + 12; } },
  introStep(dt) {
    const I = this.intro; if (this.phase !== 'night') { this.intro = null; if (!I.set) this.myAuto = I.sh ? 0 : 1; return; } I.t += dt; if (this.my.on) { this.myAuto = I.id = 0; I.sh = 1; } else if (!I.set && (I.id += dt) > 5.5) this.myAuto = 1;
    if (I.s === 0 && I.t > 5 && (this.kills - I.k0 > 2 || I.t > 11)) { I.s = 1; const X = this.spawnX + 30; I.r = { x: X, z: Z0, y: 0, a: 0, v: 190, ph: 0, act: 'run', t: 0 }; this.introAdd(5, X + 80, Z0, 104); this.emit('chase', {}); }
    const r = I.r; if (!r) return; r.t += dt;
    if (r.act === 'run') { const b = r.x < 260 ? clamp((260 - r.x) / 240) : 0; r.v += ((r.up ? 224 : 190) - r.v) * Math.min(1, dt * 5); r.x -= r.v * dt; r.z = Z0 + (Z1 - Z0) * b * b * (3 - 2 * b); r.ph += r.v * dt / RUN; if (!r.up && r.x < 640) { r.act = 'trip'; r.t = 0; this.emit('trip', { x: r.x, z: r.z }); } if (r.x < 104) { r.act = 'leap'; r.t = 0; r.x0 = r.x; r.z = Z1; } }
    // 墙根有丧尸挤着：隔着一截起跳，从它们头顶上过去，扒住墙面
    else if (r.act === 'leap') { const u = clamp(r.t / .46); r.x = r.x0 + (3 - r.x0) * u; r.y = 58 * u + 20 * Math.sin(Math.PI * u); r.a = -Math.PI / 2 * u * u; if (u >= 1) { r.x = 3; r.y = 58; r.act = 'climb'; r.t = 0; } }
    else if (r.act === 'trip') { const u = clamp(r.t / .62); r.v = 190 * (1 - u) ** 1.4; r.x -= r.v * dt; r.a = 2 * Math.PI * (1 - (1 - u) ** 2); r.y = 13 * Math.sin(Math.PI * Math.min(1, u * 1.35)) * (u < .74 ? 1 : 0); if (r.t > TRIP) { r.act = 'run'; r.up = 1; r.a = r.y = r.v = 0; this.introAdd(3, this.spawnX + 20, .5, 92); } }
    else if (r.act === 'climb') { r.y += 118 * dt; r.ph += 118 * dt / RUN; if (r.y >= this.wallH) { const q = this.come(); q.at = '前排'; I.z = r.z; this.sync(); const s = this.slots.find(s => s.r === q); if (s) s.rl = 4.2; I.r = null; I.s = 2; this.bell = this.horde = true; } }
  },
};
