// 哨塔顶上那一挺，玩家自己打（12-26 她要的：“在哨塔上方加一个武器, 给玩家自己用, 这部分先不用设计, 就简单加一挺”）。
// 站在那儿的就是指挥官（12-26：“塔顶机枪设置为鼠鼠指挥官吧,也就是玩家”），技能在 cmd.js。按住就打，不用换弹；重机枪线上研发好的都能架。准星指哪儿打哪儿：指着丧尸打丧尸，指着鸟打鸟，指着地打地。
// my 跟墙头的岗位长得一样（i 是 -1），枪口、弹道、穿透、画法都直接用岗位那一套；sc 画大一点，不然在塔顶上看不清
import { SHX, SHY, LANES, rand, rr, clamp } from './base.js';
import { GUN } from './arms.js';
import { K0 } from './rats.js';
const Z = 1.44, LO = -1.4, HI = .95;       // Z 塔顶后沿；LO、HI 枪口最低、最高能转到哪
export const MyGun = {
  myInit() { this.my = { i: -1, g: 'm2', G: GUN.m2, am: 0, type: 'hmg', row: 'tower', sc: 1.35, x: 8 - Z * SHX, y: 97, z: Z, dir: 1, aim: -.2, aimT: -.2, K: { ...K0 }, kills: 0, rec: 0, heat: 0, cd: 0, bn: 0, on: 0, tx: 0, ty: 0 }; },
  // 准星在 (tx, ty) 时枪口该朝哪；够不着（塔后面、城墙顶上）就是 null
  myAim(tx, ty) { const x = 36, y = this.wallH + this.my.y + Z * SHY + 26, a = Math.atan2(ty - y, tx - x), up = (ty - this.wallH) / SHY; return tx < x || a < LO || a > HI || up > 0 && tx < up * SHX + 10 ? null : a; },
  myStep(dt) {
    const s = this.my, G = s.G, a = this.phase === 'lost' ? null : this.myAim(s.tx, s.ty); s.rec *= .82; s.cd -= dt; if (s.heat > 0) s.heat = Math.max(0, s.heat - dt * .16);
    s.aimT = a ?? -.2; let mate = 0; if (!s.on && a !== null || this.phase === 'lost') mate = 0; if (!s.on && this.ck('mate') && this.phase === 'night') { if ((s.mt2 = (s.mt2 || 0) - dt) <= 0 || !(s.ti2 >= 0 && s.ti2 < this.n && !this.st[s.ti2])) { s.mt2 = .5; s.ti2 = this.myMate(); } if (s.ti2 >= 0) { const X = this.sx(s.ti2), Y = this.sy(s.ti2) + 12, b = this.myAim(X, Y); if (b !== null) { mate = 1; s.ax = X; s.ay = Y; s.aimT = b; } } } const d = s.aimT - s.aim; s.aim += clamp(d * .3, -dt * 7, dt * 7); if (!mate && (!s.on || a === null) || Math.abs(d) > .12) { if (s.cd < 0) s.cd = 0; s.fire = 0; return; } s.fire = 1; const tx = mate ? s.ax : s.tx, ty = mate ? s.ay : s.ty, rk = (mate ? .3 : 1) * (this.rain > 0 ? 2 : 1);
    while (s.cd <= 0) { s.cd += 60 / G.rpm / rk; s.bn++; s.rec = 1; s.heat = Math.min(1, s.heat + .0035); this.myShot(s, G, G.ammo[s.am], tx, ty); }
  },
  // 副射手挑谁：离墙近的、大个的
  myMate() { let b = -1, bs = 0; for (let k = 0; k < 40 && this.n; k++) { const i = (rand() * this.n) | 0; if (this.st[i] || this.myAim(this.sx(i), this.sy(i) + 12) === null) continue; const v = (this.type[i] > 1 ? 2 : 1) / (200 + this.x[i]); if (v > bs) { bs = v; b = i; } } return b; },
  myShot(s, G, A, tx, ty) {
    const P = this.muzzle(s), x0 = P.x + P.z * SHX, y0 = P.y + P.z * SHY, e = (2 + Math.hypot(tx - x0, ty - y0) * .006) * (1 - .1 * this.ck('stable')), X = tx + rr(-e, e), Y = ty + rr(-e, e), fx = (x1, y1, h = -1, hx = x1, hy = y1, th = 0) => this.emit('shot', { i: -1, g: G.id, x0, y0, x1, y1, h, hx, hy, p: A.dep, m: 0, th });
    for (const b of this.birds) if (b.st < 8 && Math.hypot(b.x + b.z * SHX - X, b.y + b.z * SHY - Y) < (b.king ? 60 : b.v ? 20 : 12)) { fx(X, Y, 4); this.birdHurt(b, A.dep / 13); return; }
    let j = -1, bd = 1; for (let i = 0; i < this.n; i++) { if (this.st[i]) continue; const big = this.type[i] > 8, w = this.r[i] * (big ? 1.2 : 1) + 5, dx = (this.sx(i) - X) / w; if (dx > 1 || dx < -1) continue; const lo = this.sy(i) - this.r[i] - 3, h = big ? this.tall(i) : 34 * this.r0[i] / 8, v = (Y - lo) / h; if (v < 0 || v > 1) continue; const q = Math.abs(dx) * .7 + Math.abs(v - .55) * .5; if (q < bd) { bd = q; j = i; } }
    if (j >= 0) { this.pierce(s, G, A, j, fx); return; }
    if (Y > SHY) { const k = 1600 / Math.hypot(X - x0, Y - y0); fx(x0 + (X - x0) * k, y0 + (Y - y0) * k); return; }       // 指着天、指着远处的村子，就飞出去了
    const z = clamp(Y / SHY, .01, .99), t = this.topAt(clamp((z * LANES) | 0, 0, LANES - 1), X - z * SHX); fx(X, Y, t > 16 ? 1 : 0);
  },
};
