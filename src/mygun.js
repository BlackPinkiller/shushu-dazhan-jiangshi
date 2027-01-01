// 哨塔顶上那一挺，玩家自己打（12-26 她要的：“在哨塔上方加一个武器, 给玩家自己用, 这部分先不用设计, 就简单加一挺”）。
// 站在那儿的就是指挥官（12-26：“塔顶机枪设置为鼠鼠指挥官吧,也就是玩家”），技能在 jobs.js。按住就打；myAuto 开着就是指挥官自己找目标打（12-26：“指挥官机枪自动打和玩家控制也需要设一个开关”），散布大一些。只拿轻武器（12-27 她：“把塔顶指挥官的重武器去掉吧”，规矩在 goods.js 的 twOk）。
// my 跟墙头的岗位长得一样（i 是 -1），枪口、弹道、穿透、画法都直接用岗位那一套；sc 画大一点，不然在塔顶上看不清
import { SHX, SHY, LANES, rand, rr, clamp } from './base.js';
import { groundRange, fireLimit } from './range.js';
import { GUN } from './arms.js';
import { K0 } from './rats.js';
const Z = 1.44, HI = .95;       // Z 塔顶后沿；HI 枪口最高能转到哪
export const MyGun = {
  myInit() { this.my = { i: -1, g: 'c96', G: GUN.c96, am: 0, type: 'pistol', mag: 10, rl: 0, row: 'tower', sc: 1.35, x: 1 - Z * SHX, y: 108, z: Z, dir: 1, aim: -.2, aimT: -.2, K: { ...K0 }, kills: 0, rec: 0, heat: 0, cd: 0, bn: 0, on: 0, tx: 0, ty: 0 }; },
  // 塔顶拿的就是指挥官手里那件
  mySync() { const s = this.my, r = this.me, g = this.gid(r); if (s.g !== g) { s.g = g; s.G = GUN[g]; s.type = GUN[g].line; s.mag = GUN[g].mag || 1; s.rl = 0; s.jam = 0; s.bn = 0; s.fire = 0; } s.am = GUN[g].ammo[r.am] && r.amg === g ? r.am : 0; s.it = this.itm(r.gun); s.K = this.kOf(r, g); s.K.acc = Math.max(0, s.K.acc); },
  // 准星在 (tx, ty) 时枪口该朝哪；够不着（塔后面、城墙顶上）就是 null
  myAim(tx, ty) { const x = 36, y = this.wallH + this.my.y + Z * SHY + 26, a = Math.atan2(ty - y, tx - x), up = (ty - this.wallH) / SHY; return tx < -4 || a > HI || up > 0 && tx < up * SHX + 10 ? null : Math.max(-1.52, tx < x + 6 ? -1.52 : a); },        // 能探出身子往墙根打
  // 手动的时候能不能从这儿开始打：城墙上、塔后面留给点鼠鼠和拖画面，别处都行。墙根、贴着墙往上爬的都算，紧贴墙面才是界
  myCan(tx, ty) { const up = (ty - this.wallH) / SHY; return tx >= 3 && !(up > 0 && tx < up * SHX + 3); },
  // 手动的时候子弹往哪儿落（12-26 她说“应该让他的射击范围自动框在有效范围里, 就算瞄准到外面也不影响”）：准星在天上、村子、墙上，都收到路上最近的地方。
  // 天上有能打的，准星靠近它才往天上抬；尸堆多高、大个的多高，就能指多高
  mySpot(tx, ty) {
    for (const b of this.air()) { const X = b.x + b.z * SHX, Y = b.y + b.z * SHY; if (b.st < 8 && Math.hypot(X - tx, Y - ty) < 130 && this.myAim(X, Y) !== null && this.myAim(tx, ty) !== null) return [tx, ty, 1]; }
    let X = Math.min(tx, this.spawnX + 20), hi = SHY * .98;
    for (let l = 0; l < LANES; l++) { const z = (l + .5) / LANES, t = this.topAt(l, X - z * SHX); if (t > 4) hi = Math.max(hi, z * SHY + t + 14); } for (const i of this.el) if (i < this.n && !this.st[i] && this.type[i] > 8 && Math.abs(this.sx(i) - X) < this.r[i] * 1.2 + 8) hi = Math.max(hi, this.z[i] * SHY + this.y[i] - this.r[i] + this.bodyH(i));
    const Y = clamp(ty, 3, hi), up = (Y - this.wallH) / SHY; return [Math.max(X, 4, up > 0 ? up * SHX + 12 : 0), Y, 0];
  },
  myStep(dt) { if (this.mute0) return;
    const s = this.my; if (this.gid(this.me) !== s.g || (s.kT = (s.kT || 0) - dt) < 0) { s.kT = 1; this.mySync(); } const G = s.G, rain = this.rain > 0; s.rec *= .82; s.cd -= dt; if (s.jam > 0) s.jam -= dt; else if (s.rl > 0) s.rl -= dt * this.rlK2(s); if (s.heat > 0) s.heat = Math.max(0, s.heat - dt * .16);
    let x = s.tx, y = s.ty, go = s.on;
    const A0 = G.ammo[s.am], bounds = groundRange(this, G, A0, s.K);
    s.near = bounds.near; s.far = Math.min(bounds.far, fireLimit(this, G, A0, s.K)); if (this.myAuto) { const p = this.myFind(dt); go = 0; if (p) { [x, y] = p; go = 1; } else x = -1e4; }
    let sky = 0, a = null; const hand = !this.myAuto; if (this.phase !== 'lost') { if (hand) { [x, y, sky] = this.mySpot(x, y);
      const z = clamp(y / SHY, .04, .96);
      if (!sky || !A0.dep) x = clamp(x - z * SHX, s.near, s.far) + z * SHX;
      a = Math.max(-1.52, Math.atan2(y - this.wallH - s.y - Z * SHY - 26, Math.max(1, x - 36))); } else a = this.myAim(x, y); }
    if (this.meK?.sect && a !== null) this.sectZ = clamp(!hand && s.fb ? s.fb.z : !hand && s.fi >= 0 ? this.z[s.fi] : y / SHY, .04, .96);        // 重点防守跟着准星走
    // 点一下也要打出一发：枪口还没转到，记着，转到了再打
    if (hand) { if (s.on && !s.was) s.q = .4; s.was = s.on; if (s.q > 0) { s.q -= dt; go = 1; } } else s.q = 0;
    s.aimT = a ?? -.2; const d = s.aimT - s.aim; s.aim += hand ? clamp(d * .45, -dt * 14, dt * 14) : clamp(d * .3, -dt * 7, dt * 7); if (!go || a === null || Math.abs(d) > (hand ? .25 : .12)) { if (s.cd < 0) s.cd = 0; s.fire = 0; return; }
    if (s.rl > 0 || s.jam > 0) { s.fire = 0; if (s.cd < 0) s.cd = 0; return; } s.fire = 1; const rof = G.mag < 2 && G.rpm < 60 ? 60 / G.rpm / this.rlK2(s) : 60 / G.rpm * (G.id === 'c96' && hand ? .45 : 1); let g = 0; while (s.cd <= 0 && g++ < 6) { if (s.mag <= 0) { s.dry = !this.feed(s); if (s.dry) { s.cd = 1; s.fire = 0; return; } s.mag = G.mag || 1; if (G.mag > 1) { s.rl = G.rl; s.fire = 0; this.emit('reload', { i: -1 }); return; } if (s.jam > 0) { s.fire = 0; return; } } if(!this.expend(s)){s.cd=.3;s.fire=0;return} s.mag--; s.cd += rof / (rain ? 2 : 1); s.bn++; s.rec = 1; s.q = 0; s.heat = Math.min(1, s.heat + .0035); const A = G.ammo[s.am]; this.wp = s.g; if (A.W && !A.dep || G.kind === 'lob' && !A.shot || A.fire) this.myLob(s, G, A, x, y); else { this.byMe = 1; if (A.shot && !sky) {
        const z = clamp(y / SHY, .04, .96), X = clamp(x - z * SHX, s.near, s.far), Q = this.muzzle(s);
        this.band(s, G, X);
        const i = hand ? -1 : s.fi;
        this.launchRound(s,G,A,{i,id:this.id[i],x:X,y:y-z*SHY,z,scatter:true,min:s.near,far:s.far},
          (x1,y1,h,hx,hy,th,hz,fly,arc,trace) => this.emit('shot',{i:-1,g:G.id,x0:Q.x+Q.z*SHX,y0:Q.y+Q.z*SHY,x1,y1,h,sh:1,fly,arc,trace}));
      } else this.myShot(s, G, A, x, y, hand, sky); this.byMe = 0; } this.wp = ''; }
  },
  rlK2(s) { return Math.max(.3, 1 + s.K.rl + (this.vol > 0 ? .5 : 0)); },
  // 榴弹、炮弹：从枪口飞过去，路上有挡着的就在它身上炸
  myLob(s, G, A, tx, ty) { const P = this.muzzle(s), z = clamp(ty / SHY, .04, .96), X = clamp(tx - z * SHX, s.near, s.far), D = Math.hypot(X - P.x, P.y), e = 10 * (1 - (this.meK?.spr || 0)); this.emit('toss', { i: -1, g: G.id, x: P.x, y: P.y, z: Math.min(1, P.z), a: s.aim }); this.shells.push({ x0: P.x, y0: P.y, z0: Math.min(.98, P.z), x1: clamp(X + rr(-e, e), s.near, s.far), z1: clamp(z + rr(-.03, .03), .02, .98), t: 0, T: .12 + D / 1700, fx: A, gd: 1, c: G.line, g: G.id, s: -1, my: 1, arc: 26, k: G.k || 1, rocket: G.rocket ? 1 : 0 }); },
  // 自动的时候打哪：先天上的，再是离墙近的、大个的。盯住一个打，死了、够不着了、过一会儿再换
  myFind(dt) {
    const s = this.my, inRange = i => this.x[i] >= s.near && this.x[i] <= s.far && this.groundOK(null, i), bad = b => !s.G.ammo[s.am].dep || b.x > s.far || b.st >= 8 || b.st === 5 || b.hz && b.t < b.T * .4, at = b => [b.x + b.z * SHX, b.y + b.z * SHY], low = i => [this.sx(i), this.sy(i) + (this.type[i] > 8 ? 0 : 12)]; if (this.phase === 'lost') return null;
    if ((s.ft2 = (s.ft2 || 0) - dt) <= 0 || (s.fb ? bad(s.fb) || !(s.fb.hz ? this.hurl : this.birds).includes(s.fb) : !(s.fi >= 0 && s.fi < this.n && !this.st[s.fi] && inRange(s.fi)))) {
      s.ft2 = rr(.8, 1.6); s.fb = null; s.fi = -1; let bd = 900; for (const b of this.air()) { if (bad(b)) continue; const [X, Y] = at(b), d = Math.hypot(X, Y - this.wallH) * (b.hz ? .3 : 1); if (d < bd && this.myAim(X, Y) !== null) { bd = d; s.fb = b; } }
      if (!s.fb) { let bs = 0; const see = i => { if (this.st[i] || !inRange(i) || this.myAim(...low(i)) === null) return; const v = (this.type[i] > 3 ? 3 : this.type[i] > 1 ? 2 : 1) / (200 + this.x[i]); if (v > bs) { bs = v; s.fi = i; } }; for (let k = 0; k < 40 && this.n; k++) see((rand() * this.n) | 0); for (const i of this.el) see(i); }
    }
    return s.fb ? at(s.fb) : s.fi >= 0 ? low(s.fi) : null;
  },
  // 一发子弹从枪口飞到落点，路上碰到谁打谁（12-26 她说“似乎没有自己的真实弹道, 我只能准星在目标身上才能打到, 瞄准目标后方是打不到的, 即便在同一行”）。
  // 准星正压着的先打；没压着，就找这条弹道快落地那一段挨得最近的：指在它身后、身前一点、高低差一排都算打中。自动的不给这份宽让，不然前几夜它一挺就打空了
  // 位置用画出来的（ax、ay），不用物理里的，不然看着压住了其实没压住
  myShot(s, G, A, tx, ty, hand, sky) {
    const P = this.muzzle(s), x0 = P.x + P.z * SHX, y0 = P.y + P.z * SHY, e = (this.myAuto ? 2.5 : 1) / Math.max(.3, this.band(s, G, tx - clamp(ty / SHY, 0, 1) * SHX)) * (2 + Math.hypot(tx - x0, ty - y0) * .006) * (1 - .25 * Math.min(1, s.K.acc)) * (G.id === 'c96' ? 1.5 : 1), X = tx + rr(-e, e), Y = ty + rr(-e, e), fx = (x1, y1, h = -1, hx = x1, hy = y1, th = 0, hz, fly, arc, trace) => this.emit('shot', { i: -1, g: G.id, x0, y0, x1, y1, h, hx, hy, p: A.dep, m: A.mark ? 1 : 0, th, hz, fly, arc, trace });
    const L = Math.hypot(X - x0, Y - y0) || 1, ux = (X - x0) / L, uy = (Y - y0) / L; let B = null, bb = 1;
    for (const b of this.air()) { if (b.st >= 8) continue; const dx = b.x + b.z * SHX - x0, dy = b.y + b.z * SHY - y0, k = dx * ux + dy * uy, big = b.king ? 60 : b.v || b.hz ? 20 : 12, q = (sky ? Math.abs(dx * uy - dy * ux) / (big + 9) : Math.hypot(dx - ux * L, dy - uy * L) / big) + (k < 0 ? 9 : 0); if (q < bb) { bb = q; B = b; } }
    if (B) return this.airRound(s,G,A,B,fx);
    // 落点在第几排：从近往远找，头一个盖得住这一点的
    let z = clamp(Y / SHY, .01, .99); for (let l = 0; l < LANES; l++) { const q = (l + .5) / LANES; if (q < z && q * SHY + this.topAt(l, X - q * SHX) >= Y) { z = q; break; } }
    const gx = X - z * SHX, gh = Math.max(0, Y - z * SHY), run = Math.max(60, gx - P.x), sl = Math.max(.1, (P.y - gh) / run), back = clamp(60 / sl, 60, 170), zc = Math.max(.02, z - .05);
    let j = -1, bd = hand && !sky ? 3 : 1; for (let i = 0; i < this.n; i++) {
      if (this.st[i] || this.x[i] > s.far || this.x[i] < s.near) continue; const big = this.type[i] > 8, w = this.r[i] * (big ? 1.2 : 1) + 5, ax = this.ax[i], zi = this.z[i], dx = (ax + zi * SHX - X) / w, H = big ? this.bodyH(i) : 34 * this.r0[i] / 8;
      if (dx <= 1 && dx >= -1) { const v = (Y - zi * SHY - this.ay[i] + this.r[i] + 3) / H; if (v >= 0 && v <= 1) { const q = Math.abs(dx) * .7 + Math.abs(v - .55) * .5; if (q < bd) { bd = q; j = i; } continue; } }
      if (!hand || sky || bd <= 1) continue; const d = gx - ax; if (d > back + w || d < -34 - w) continue; const dz = Math.abs(zi - zc - Math.min(.05, (P.z - z) * Math.max(0, d) / run)); if (dz > .16) continue;
      const hh = this.ay[i] - this.r[i] - gh - sl * Math.max(0, d); if (hh > 20 || hh < -H - Math.max(30, sl * 60)) continue; const q = 1.01 + Math.abs(d) / 170 + dz * 6; if (q < bd) { bd = q; j = i; }
    }
    if (j >= 0) {
      const aim = hand ? { free:1, vx:0, vy:0, y:this.type[j] > 9 ? clamp(Y-this.z[j]*SHY, this.y[j], this.y[j]-this.r[j]+this.tall(j)*.95) : clamp(Y-this.z[j]*SHY, this.mid(j)-this.r[j], this.mid(j)+this.r[j]) } : {};
      this.round(s,G,A,j,fx,{ ...aim, explosive:!!(A.W || A.N) }); return;
    }        // 弹道上挡在它前头的先挨，再一只只穿过去，跟鼠鼠们的枪一样
    if (sky || !hand && Y > SHY) { const k = 1600 / L; fx(x0 + (X - x0) * k, y0 + (Y - y0) * k); return; }       // 往天上打的没碰着，就飞出去了
    const Y1 = Math.min(Y, z * SHY + this.topAt(clamp((z * LANES) | 0, 0, LANES - 1), gx)); fx(X, Y1, Y1 - z * SHY > 16 ? 1 : 0, X, Y1, 0, z);
  },
};
