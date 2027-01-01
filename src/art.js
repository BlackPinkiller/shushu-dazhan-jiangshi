// 所有图都在这里用代码画好：丧尸的各种姿势、火和烟、城墙、背景、武器、鼠
import { TAU, clamp, lerp, rnd, noise, mk, view } from './core.js';
import { SHX, SHY, wallHOf } from './sim.js';
import { castSkin } from './boss3.js';
const rr = (i, a, b) => a + (b - a) * rnd(i);
const mixc = (a, b, u) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(clamp(v + (B[i] - v) * u, 0, 255)).toString(16).padStart(2, '0')).join(''); };
export const shade = (c, k) => k < 0 ? mixc(c, '#0a0c14', -k) : mixc(c, '#fff4dc', k);

// ---------- 装图的大纸 ----------
// 分成几块 4096 高的画布画，传的时候再拼成一张：iPhone 的画布大了会变空白
const PAGE = 4096;
export class Atlas {
  constructor(w, h, scale = 1) { this.scale = scale; this.p = []; this.w = w; this.h = h; this.y = 2; this.rows = []; }
  page() {
    const g = mk(this.w * this.scale, PAGE * this.scale).getContext('2d');
    g.scale(this.scale, this.scale);
    return g;
  }
  // 一排一排放，每排记着还剩哪一截：先找够高、最不浪费的那排塞进去，没有才另起一排。一排不跨两块画布
  spot(w, h) {
    let b = null;
    for (const r of this.rows) if (r.h >= h && r.x + w + 2 <= this.w && (!b || r.h < b.h)) b = r;
    if (!b || b.h > h * 1.6 && this.y + h + 2 <= this.h) {
      const end = (Math.floor(this.y / PAGE) + 1) * PAGE;
      if (this.y + h + 1 >= end) { if (end - this.y > 12) this.rows.push({ x: 2, y: this.y, h: end - this.y - 2 }); this.y = end + 2; }
      if (this.y + h <= this.h) { this.rows.push(b = { x: 2, y: this.y, h }); this.y += h + 2; }
      if (!b) throw new Error('图集满了');
    }
    const at = [b.x, b.y]; b.x += w + 2; return at;
  }
  add(w, h, fn) { w = Math.ceil(w); h = Math.ceil(h); const [x, y] = this.spot(w, h); const k = y / PAGE | 0, g = (this.p[k] ||= this.page()), yp = y - k * PAGE; if (fn) { g.save(); g.beginPath(); g.rect(x, yp, w, h); g.clip(); g.translate(x, yp); fn(g, w, h); g.restore(); g.filter = 'none'; } const r = [x / this.w, y / this.h, (x + w) / this.w, (y + h) / this.h]; r.px = [x, y, w, h]; return r; }
}
// 一格里真有东西的只是中间一小块，四周的空白也要显卡一层层叠着算。装图的时候缩小了量一遍，记下贴身的那块：r.t = [图里的四个边, 中心偏多少, 宽高占几成]
const snug = im => { const q = 4, c = mk(Math.ceil(im.width / q), Math.ceil(im.height / q)), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'medium'; g.drawImage(im, 0, 0, im.width / q, im.height / q); const W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data; c.width = 1;
  return (r, x, y, w, h, y0 = 0, y1 = h) => { let a = w, b = h, e = 0, f = 0; for (let j = Math.max(0, y / q | 0), J = Math.min(H, Math.ceil((y + h) / q)); j < J; j++) for (let i = x / q | 0, I = Math.min(W, Math.ceil((x + w) / q)); i < I; i++) if (d[(j * W + i) * 4 + 3] > 1) { a = Math.min(a, i * q - x); e = Math.max(e, i * q + q - x); b = Math.min(b, j * q - y); f = Math.max(f, j * q + q - y); }
    a = Math.max(0, a - 4); b = Math.max(y0, b - 4, 0); e = Math.min(w, e + 4); f = Math.min(y1, f + 4, h); if (e <= a || f <= b) return r; const U = r[2] - r[0], V = r[3] - r[1]; r.t = [r[0] + U * a / w, r[1] + V * b / h, r[0] + U * e / w, r[1] + V * f / h, (a + e) / 2 / w - .5, .5 - (b + f) / 2 / h, (e - a) / w, (f - b) / h]; return r; }; };
// ---------- 丧尸：tools/paint/zomb.py 画好的 ----------
export const ZS = 60, ZK = 2.4;     // 一格 60 个世界单位见方，1 单位 2.4 像素
export const ANIM = { walk: [0, 8], run: [8, 8], climb: [16, 6], claw: [22, 4], tumble: [26, 4], dead: [30, 2], daze: [32, 4] };
export const PC = 26, PART = { head: 0, torso: 1, uarm: 2, farm: 3, thigh: 4, shin: 5, uarmF: 6, farmF: 7, thighF: 8, shinF: 9 };
export function bakeZombies(A, im, J) { // art/zomb.webp：前 9 排人是普通的 8 种和胀气的，每种 36 格；再往下是大块头；最底下是拆开的零件
  const Z = { n: [], brute: [], gas: [], pn: [], pg: null, pb: null }, fit = snug(im), cut = (x, y, w) => fit(A.add(w, w, g => g.drawImage(im, x, y, w, w, 0, 0, w, w)), x, y, w, w), { n, N, c, C, col, nf, y } = J, R0 = 9 * nf / col;
  for (let v = 0; v < 9; v++) { const row = v < 8 ? (Z.n[v] = []) : Z.gas; for (let k = 0; k < nf; k++) { const i = v * nf + k; row.push(cut(i % col * n, (i / col | 0) * n, n)); } }
  for (let k = 0; k < nf; k++) Z.brute.push(cut(k % 13 * N, R0 * n + (k / 13 | 0) * N, N));
  for (let v = 0; v < 10; v++) { const row = []; for (let k = 0; k < 10; k++) { const i = v * 10 + k; row.push(v < 9 ? cut(i % 20 * c, y + (i / 20 | 0) * c, c) : cut(k * C, y + 5 * c, C)); }
    // 身子分上下两截画，接的地方是圆的，绕着腰转，怎么弯都不露方茬
    const [cx, rx] = v < 8 ? [-.65, 3.6] : v === 8 ? [-2.4, 6.3] : [-.4, 6.7], i = v * 10 + 1, w = v < 9 ? c : C, X = v < 9 ? i % 20 * c : C, Y = v < 9 ? y + (i / 20 | 0) * c : y + 5 * c, u = w / 26, half = up => fit(A.add(w, w, g => { g.beginPath(); if (up) g.rect(0, 0, w, 13.25 * u); else g.rect(0, 13.25 * u, w, w); g.arc((13 + cx) * u, 13.25 * u, rx * u, 0, Math.PI * 2); g.clip(); g.drawImage(im, X, Y, w, w, 0, 0, w, w); }), X, Y, w, w, up ? 0 : (13 - rx) * u, up ? (13.5 + rx) * u : w); row.up = half(true); row.lo = half(false); if (v < 8) Z.pn[v] = row; else if (v === 8) Z.pg = row; else Z.pb = row; }
  // 倒地、炸飞、爬起来的格子：裁过空白的，记着自己的中间离脚底下多远
  const lay = (b, i) => b.f.map(([x, yy, w, h, ox, oy]) => { const r = A.add(w, h, g => g.drawImage(im, x, b.y + i * b.h + yy, w, h, 0, 0, w, h)), u = b === J.db ? 1 / 3.24 : 1 / 2; r.o = [-ox, oy, w * u, h * u]; return r; }); Z.dn = []; for (let v = 0; v < 9; v++) Z.dn.push(lay(J.dn, v)); Z.db = lay(J.db, 0);
  return Z;
}
// 高级丧尸：art/elite.webp 自己占一张图。五种人形的每种 36 格走跑爬抓、134 格倒地爬起、10 块零件加一块披挂；尸球一张；巨尸拆成十块（tools/paint/elite.py）
export function bakeElite(im, J) {
  const w = im.width, h = im.height, c = mk(w, h + 70), g = c.getContext('2d'), W = w, H = h + 70, fit = snug(im), R = (x, y, a, b) => [x / W, y / H, (x + a) / W, (y + b) / H], { n, c: pc, col, y } = J, u = pc / 26, O = { c, e: [], big: {} }; g.drawImage(im, 0, 0); let X = 2; const strip = fn => { g.save(); g.beginPath(); g.rect(X, h + 4, pc, pc); g.clip(); g.translate(X, h + 4); fn(); g.restore(); const r = R(X, h + 4, pc, pc); X += pc + 4; return r; };
  for (let e = 0; e < 5; e++) { const q = { f: [], d: [], p: [] }, at = i => [i % 40 * pc, y + (i / 40 | 0) * pc]; for (let k = 0; k < 36; k++) { const i = e * 36 + k; const x = i % col * n, yy = (i / col | 0) * n; q.f.push(fit(R(x, yy, n, n), x, yy, n, n)); } for (const [x, yy, a, b, ox, oy] of J.d.f) { const r = R(x, J.d.y + e * J.d.h + yy, a, b); r.o = [-ox, oy, a / 2, b / 2]; q.d.push(r); }
    for (let k = 0; k < 11; k++) q.p.push(fit(R(...at(e * 11 + k), pc, pc), ...at(e * 11 + k), pc, pc)); q.p.wear = q.p[10]; const [tx, ty] = at(e * 11 + 1), [cx, rx] = [[-.65, 4.4], [-.65, 3.4], [-.5, 3.2], [-1.4, 4.8], [-.6, 4.2]][e], half = up => fit(strip(() => { g.beginPath(); if (up) g.rect(0, 0, pc, 13.25 * u); else g.rect(0, 13.25 * u, pc, pc); g.arc((13 + cx) * u, 13.25 * u, rx * u, 0, Math.PI * 2); g.clip(); g.drawImage(im, tx, ty, pc, pc, 0, 0, pc, pc); }), tx, ty, pc, pc, up ? 0 : (13 - rx) * u, up ? (13.5 + rx) * u : pc); q.p.up = half(true); q.p.lo = half(false); O.e.push(q); }
  O.stump = strip(() => { g.translate(pc / 2, pc / 2); g.scale(1.9, 1.9); for (const [r, k, s] of [[14, '#1d0a08', 3], [10, '#38110d', 31], [6, '#4a1a14', 57], [2.8, '#857560', 77]]) { g.fillStyle = k; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = r * (1 + .3 * (rnd(i % 14 + s) - .5)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); } }); for (const q of O.e) q.p.stump = O.stump;
  for (const k in J.big) { const b = J.big[k], r = R(b.x, b.y, b.pw, b.ph); O.big[k] = { ...b, r }; } return O;
}
// 变种：art/foe2.webp（tools/paint/foe2.py）。数量多的三种（尸犬、消防、分裂者）跟普通丧尸装在一张图里，免得来回换图；其余的自己一张。钢盔戴在普通丧尸头上；mound 是掘地者拱起来的土
export function bakeFoe2(A, im, J) {
  const w = im.width, h = im.height, EX = 96, c = J.helm && mk(w, h + EX), g = c?.getContext('2d'), O = { c, k: [], mound: [] }; g?.drawImage(im, 0, 0); let X = 2;
  const cell = (q, n, own, m = n) => { if (!q) { const r = [0, 0, 0, 0]; r.t = [0, 0, 0, 0, 0, 0, 0, 0]; return r; } const [x, y, a, b, x0, y0] = q, r = own ? [x / w, y / (h + EX), (x + a) / w, (y + b) / (h + EX)] : A.add(a, b, k => k.drawImage(im, x, y, a, b, 0, 0, a, b)); r.t = [r[0], r[1], r[2], r[3], (x0 + a / 2) / n - .5, .5 - (y0 + b / 2) / m, a / n, b / m]; return r; };
  const half = (q, n, own, cx, rx, up) => { const u = n / 26, fn = k => { k.beginPath(); if (up) k.rect(0, 0, n, 13.25 * u); else k.rect(0, 13.25 * u, n, n); k.arc((13 + cx) * u, 13.25 * u, rx * u, 0, Math.PI * 2); k.clip(); k.drawImage(im, q[0], q[1], q[2], q[3], q[4], q[5], q[2], q[3]); }; if (!own) return A.add(n, n, fn); g.save(); g.beginPath(); g.rect(X, h + 4, n, n); g.clip(); g.translate(X, h + 4); fn(g); g.restore(); const r = [X / w, (h + 4) / (h + EX), (X + n) / w, (h + 4 + n) / (h + EX)]; X += n + 4; return r; };
  // 先把相近高度的动作排在同一行。两侧三档破损各有自己的画，不能把右侧翻过来凑数。
  if (J.net) {
    const frames=[];
    for (const q of Object.values(J.k)) {
      const o=O.k[q.i]={pose:q.pose};
      for(const n of ['f','p','right','chip','chipR','bare','bareR','chipParts','bareParts']) if(q[n]) {
        o[n]=[];
        q[n].forEach((v,i)=>frames.push({v,i,out:o[n],size:n==='p'||n.endsWith('Parts')?q.c:q.n}));
      }
      o.p.up=half(q.p[1],q.c,false,...q.cx,true); o.p.lo=half(q.p[1],q.c,false,...q.cx,false);
    }
    frames.sort((a,b)=>b.v[3]-a.v[3]);
    for(const f of frames) f.out[f.i]=cell(f.v,f.size,false);
    const barn=O.k[18];
    O.k[17].p.wear=O.k[17].p[10]; barn.p.wear=barn.p[10];
    // 肩壳和前臂单独换，倒地时和站着时一样保留破损。
    barn.parts=[barn.p,...[barn.chipParts,barn.bareParts].map(([arm,hand,wear])=>
      Object.assign([],barn.p,{2:arm,3:hand,10:wear,wear}))];
    return O;
  }
  for (const n in J.k) { const q = J.k[n], own = q.i > 4 && q.i < 14, p = q.p.map(v => cell(v, q.c, own)); if (q.p[10]) p.wear = p[10]; p.up = half(q.p[1], q.c, own, ...q.cx, true); p.lo = half(q.p[1], q.c, own, ...q.cx, false); const frames = a => a.map(v => cell(v, q.n, own)); O.k[q.i] = { f: frames(q.f), p, right: q.right && frames(q.right), chip: q.chip && frames(q.chip), pose: q.pose, lights:q.lights }; }
  if (J.k.under) {
    const q=J.k.under, under=O.k[21];
    for (const name of ['snow','mud']) under[name]=q[name].map(v=>cell(v,q.n,false,q.n/3));
    // 保留皮下的亮纹，夜间只重画这一层。两侧的电线和衣褶分别取样。
    const v=J.k.volt, strip=mk(72*34,46), pen=strip.getContext('2d',{willReadFrequently:true});
    for (const [i,[x,y,a,b,u,z]] of [...v.f,...v.right].entries())
      pen.drawImage(im,x,y,a,b,i*34+u/2.4-13,z/2.4-4,a/2.4,b/2.4);
    const px=pen.getImageData(0,0,strip.width,46), d=px.data;
    for (let i=0;i<d.length;i+=4) {
      d[i+3]*=clamp((d[i+2]-d[i]-15)/44,0,1)*clamp((d[i+2]-69)/98,0,1);
      d[i]=175; d[i+1]=223; d[i+2]=255;
    }
    pen.putImageData(px,0,0);
    O.k[22].veins=Array.from({length:72},(_,i)=>A.add(32,46,k=>k.drawImage(strip,i*34+1,0,32,46,0,0,32,46)));
    return O;
  }
  if (!J.helm) {
    // 只在装图时从锈红色裂缝提一次余烬。三套动作共用一条窄图，尸群仍按一批画。
    const q=J.k.slag,u=q.n/60,w=34,h=42,strip=mk(36*108,h);
    const pen=strip.getContext('2d',{willReadFrequently:true});
    for (const [i,[x,y,a,b,ox,oy]] of [...q.f,...q.chip,...q.right].entries()) {
      pen.drawImage(im,x,y,a,b,i*36+1+ox/u-13,oy/u-9,a/u,b/u);
    }
    const pixels=pen.getImageData(0,0,strip.width,h),d=pixels.data;
    for (let i=0;i<d.length;i+=4) {
      d[i+3]*=clamp((d[i]-1.35*d[i+1]-12)/55,0,1);
      d[i]=d[i+1]=d[i+2]=255;
    }
    pen.putImageData(pixels,0,0);
    O.k[14].ember=Array.from({length:108},(_,i)=>A.add(w,h,g=>g.drawImage(strip,i*36+1,0,w,h,0,0,w,h)));
    O.hook=cell(J.k.cable.hook,36,false).t;
    return O;
  }
  O.helm = cell(J.helm.r, J.helm.n, false); O.mound = J.mound.map(v => cell(v, J.mn[0], true, J.mn[1])); O.float = J.float.map(v => cell(v, J.fn[0], false, J.fn[1])); return O;
}
// boss：art/boss.webp、后来的五个 art/boss2.webp，各自一张图（tools/paint/boss.py、boss2.py）。屠夫、铁甲巨尸、巢母各十块骨头，秃鹫王六格
export function bakeBoss(im, J, swarm, net) {
  const cast=Object.keys(J).filter(k=>k.startsWith('cast.')), w=im.width;
  let h=im.height, x=1, row=0;
  const slots={};
  for (const k of cast.sort((a,b)=>J[b].ph-J[a].ph)) {
    const b=J[k];
    slots[k]=[0,1,2].map(()=>{
      if (x+b.pw+2>w) { x=1; h+=row+3; row=0; }
      const slot={x,y:h+2,pw:b.pw,ph:b.ph};
      x+=b.pw+3; row=Math.max(row,b.ph); return slot;
    });
  }
  if(cast.length) h+=row+3;
  if(net) h+=net[3]+4;
  const R = b => [b.x / w, b.y / h, (b.x + b.pw) / w, (b.y + b.ph) / h], O = { c: im, butch: {}, iron: {}, brood: {}, king: [] };
  for (const k in J) { const b = J[k], [a, p] = k.split('.'); if (a === 'king') O.king[+p[1]] = { r: R(b), ...b }; else (O[a] ||= {})[p] = { ...b, r: R(b) }; }
  if(net) {
    // 尸球比动作帧大得多，跟同样单独换纹理的首领拼在一起，主图集不空出一整行。
    O.c=mk(w,h);
    const g=O.c.getContext('2d'),[x,y,pw,ph]=net;
    g.drawImage(im,0,0);
    g.drawImage(swarm,x,y,pw,ph,2,im.height+2,pw,ph);
    O.net={ball:{w:pw,h:ph,r:R({x:2,y:im.height+2,pw,ph})}};
  }
  if (cast.length) {
    O.c=mk(w,h);
    const g=O.c.getContext('2d',{willReadFrequently:true});
    g.drawImage(im,0,0);
    for(const k of cast) {
      const b=J[k], key=k.slice(5), layers=castSkin(b,key,g.getImageData(b.x,b.y,b.pw,b.ph).data);
      O.cast[key].heat=slots[k].map((v,j)=>{
        g.putImageData(new ImageData(layers[j],b.pw,b.ph),v.x,v.y);
        return R(v);
      });
    }
  }
  return O;
}
// 滚木：两种，滚一圈 n 格（tools/scene/logs.py）
export function bakeLogs(A, im, J) { const f = []; for (let v = 0; v < im.height / J.h; v++) { f[v] = []; for (let k = 0; k < J.n; k++) f[v].push(A.add(J.w, J.h, g => g.drawImage(im, k * J.w, v * J.h, J.w, J.h, 0, 0, J.w, J.h))); } return { f, n: J.n, r: J.r, box: J.box }; }
// 爆炸的动图：tools/paint/blast.py 算好的。smoke 烟、fire 烟缝里的火、plume 掀起来的土，各两个样子；at(名, u) 给出走到 u 时的两格和各占几成
export function bakeBlast(im, J) { const B = {}, W = im.width, H = im.height; for (const k in J) if (J[k].per) { const { y, w, h, per } = J[k], n = k.startsWith('fire') ? J.nf : J.n; B[k] = Array.from({ length: n }, (_, i) => { const x = i % per * (w + 2), y0 = y + (i / per | 0) * (h + 2); return [(x + .5) / W, (y0 + .5) / H, (x + w - .5) / W, (y0 + h - .5) / H]; }); B[k].r = h / w; } B.at = (k, u, f) => { const q = Math.min(J.n - 1.001, Math.pow(Math.min(1, u), 1 / J.pw) * (J.n - 1)), i = q | 0; f[0] = B[k][i]; f[1] = B[k][i + 1]; f[2] = q - i; return f; }; return B; }
// ---------- 火、烟、光 ----------
export function bakeFx(A, fi, FJ) {
  const X = {}, rad = (s, stops, sq = 1) => A.add(s, s, (g, w) => { g.translate(w / 2, w / 2); g.scale(1, sq); const q = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); stops.forEach(([p, c]) => q.addColorStop(p, c)); g.fillStyle = q; g.fillRect(-w / 2, -w / 2 / sq, w, w / sq); });
  X.glow = rad(256, [[0, 'rgba(255,255,255,1)'], [.12, 'rgba(255,255,255,.62)'], [.35, 'rgba(255,255,255,.24)'], [.65, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,0)']]);
  X.soft = rad(128, [[0, 'rgba(255,255,255,1)'], [.5, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
  X.pool = rad(256, [[0, 'rgba(255,255,255,1)'], [.62, 'rgba(255,255,255,.86)'], [.82, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]);
  X.shadow = rad(64, [[0, 'rgba(5,7,14,.62)'], [.55, 'rgba(5,7,14,.36)'], [1, 'rgba(5,7,14,0)']]);
  X.wallsh = A.add(128, 8, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 16; i++) { const u = i / 16; q.addColorStop(u, `rgba(255,255,255,${(.62 * (1 - Math.pow(u, 1.6)) + .38 * Math.exp(-u * 7)) * (1 - Math.pow(u, 6))})`); } g.fillStyle = q; g.fillRect(0, 0, w, h); });        // 城墙落在地上的影子
  // 弹道：尾巴细、淡，越往弹头越宽越亮，边是化开的。画的时候上色叠三层：外面一圈光、本色、里头白的一段
  X.trail = A.add(256, 40, (g, w, h) => { for (const [b, a, f] of [[15, .22, 5], [9, .4, 2.5], [4.5, .9, 1]]) { g.filter = `blur(${f}px)`; const q = g.createLinearGradient(8, 0, w - 16, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.45, `rgba(255,255,255,${a * .3})`); q.addColorStop(.85, `rgba(255,255,255,${a * .8})`); q.addColorStop(1, `rgba(255,255,255,${a})`); g.fillStyle = q; g.beginPath(); g.moveTo(8, h / 2); g.quadraticCurveTo(w * .6, h / 2 - b * .35, w - 22, h / 2 - b * .8); g.arc(w - 20, h / 2, b * .8, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(w * .6, h / 2 + b * .35, 8, h / 2); g.fill(); } g.filter = 'none'; });
  X.dot = A.add(16, 16, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 6.5, 0, TAU); g.fill(); });
  X.px = A.add(8, 8, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); }); { const r = X.px; const ex = 3 / A.w; X.px = [r[0] + ex, r[1] + ex, r[2] - ex, r[3] - ex]; }
  X.tracer = A.add(256, 16, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.7, 'rgba(255,255,255,.7)'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w - 6, h / 2 - 5); g.lineTo(w, h / 2); g.lineTo(w - 6, h / 2 + 5); g.fill(); });
  X.haze = A.add(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(255,255,255,${Math.pow(1 - i / 8, 1.8)})`); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  X.beam = A.add(512, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + .5) / w, half = .03 + .47 * u, v = Math.abs((y + .5) / h - .5) / half, a = v >= 1 ? 0 : Math.pow(1 - v * v, 1.1) * (1 - .55 * u) * Math.min(1, u * 14) * Math.min(1, (1 - u) * 5); const o = (y * w + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = 255 * a; } const c = mk(w, h); c.getContext('2d').putImageData(im, 0, 0); g.drawImage(c, 0, 0); });
  // 火苗：tools/paint/flame.py 画好的，每种 20 格转一圈。a 立着的一团（两个样子）、b 贴地的一片、c 身上的一簇
  X.fl = {}; for (const k of ['a0', 'a1', 'b', 'c']) { const { y, w, h, per } = FJ[k]; X.fl[k] = Array.from({ length: FJ.n }, (_, i) => A.add(w, h, g => g.drawImage(fi, i % per * (w + 2), y + (i / per | 0) * (h + 2), w, h, 0, 0, w, h))); } X.flame = Array.from({ length: 8 }, (_, k) => X.fl.c[k * 2.5 | 0]);
  X.smoke = []; for (let k = 0; k < 4; k++) X.smoke.push(A.add(128, 128, (g, w) => { g.filter = 'blur(5px)'; for (let i = 0; i < 16; i++) { const a = rnd(i + k * 31) * TAU, d = Math.sqrt(rnd(i * 3 + k * 17)) * 32, r = rr(i + k * 7, 11, 24), v = 120 + 80 * rnd(i * 5 + k); g.fillStyle = `rgba(${v},${v},${v},.2)`; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d - 3, r, 0, TAU); g.fill(); } }));
  X.fireball = []; for (let k = 0; k < 6; k++) X.fireball.push(A.add(192, 192, (g, w) => { g.globalCompositeOperation = 'lighter'; const u = k / 5; g.filter = `blur(${3 + 3 * u}px)`; for (let i = 0; i < 30; i++) { const a = rnd(i * 3 + 7) * TAU, d = Math.sqrt(rnd(i * 5 + 1)) * (28 + 46 * u), r = lerp(26, 12, u) * rr(i, .6, 1.2), x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d - 8 * u, al = lerp(.42, .12, u), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,${lerp(236, 130, u) | 0},${lerp(170, 30, u) | 0},${al})`); q.addColorStop(.6, `rgba(255,${lerp(150, 70, u) | 0},20,${al * .6})`); q.addColorStop(1, 'rgba(150,20,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }));
  X.muzzle = []; for (let k = 0; k < 3; k++) X.muzzle.push(A.add(128, 80, (g, w, h) => { g.globalCompositeOperation = 'lighter'; g.filter = 'blur(1.5px)'; g.translate(14, h / 2); for (let i = 0; i < 7; i++) { const a = (i - 3) * .24 + rr(i + k * 11, -.1, .1), l = (100 - Math.abs(i - 3) * 24) * rr(i + k * 5, .7, 1.05), q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,246,210,.95)'); q.addColorStop(.4, 'rgba(255,190,80,.6)'); q.addColorStop(1, 'rgba(255,90,10,0)'); g.save(); g.rotate(a); g.fillStyle = q; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(l * .4, -8, l, 0); g.quadraticCurveTo(l * .4, 8, 0, 6); g.fill(); g.restore(); } }));
  X.splat = []; for (let k = 0; k < 3; k++) X.splat.push(A.add(64, 64, (g, w) => { for (let i = 0; i < 15; i++) { const a = rnd(i + k * 19) * TAU, d = Math.pow(rnd(i * 7 + k), .7) * 26; g.fillStyle = `rgba(${54 + 30 * rnd(i)},${26 + 8 * rnd(i + 3)},24,.85)`; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, (1 - d / 30) * 5 + .8, 0, TAU); g.fill(); } }));
  X.stump = A.add(32, 32, (g, w) => { g.translate(w / 2, w / 2); const blob = (r, c, s) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = r * (1 + .3 * (rnd(i % 14 + s) - .5)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }; blob(14, '#1d0a08', 3); blob(10, '#38110d', 31); g.translate(-1, 1.5); blob(6, '#4a1a14', 57); blob(2.8, '#857560', 77); });
  X.clod = A.add(24, 24, g => { g.fillStyle = '#4b4036'; g.beginPath(); g.moveTo(3, 13); g.lineTo(9, 3); g.lineTo(19, 6); g.lineTo(21, 15); g.lineTo(12, 21); g.fill(); g.fillStyle = '#6d5e4d'; g.beginPath(); g.moveTo(5, 12); g.lineTo(9, 5); g.lineTo(17, 8); g.lineTo(11, 13); g.fill(); });
  X.casing = A.add(20, 8, g => { const q = g.createLinearGradient(0, 0, 0, 8); q.addColorStop(0, '#f3d58a'); q.addColorStop(1, '#8a5f22'); g.fillStyle = q; g.fillRect(1, 1, 18, 6); });
  X.stick = A.add(52, 20, g => { const q = g.createLinearGradient(0, 0, 0, 20), w = g.createLinearGradient(0, 6, 0, 14); q.addColorStop(0, '#8d9488'); q.addColorStop(1, '#2f332d'); w.addColorStop(0, '#b98a55'); w.addColorStop(1, '#5d3d20'); g.fillStyle = w; g.fillRect(1, 7, 34, 6); g.fillStyle = q; g.beginPath(); g.roundRect(32, 2, 18, 16, 3); g.fill(); });
  X.feather = A.add(40, 14, g => { g.fillStyle = '#1b1c22'; g.beginPath(); g.moveTo(1, 7); g.quadraticCurveTo(14, -1, 38, 6); g.quadraticCurveTo(18, 16, 1, 7); g.fill(); g.strokeStyle = '#4a4c57'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(1, 7); g.lineTo(36, 6.5); g.stroke(); });
  X.shell = A.add(60, 24, g => { const q = g.createLinearGradient(0, 0, 0, 24); q.addColorStop(0, '#7d8458'); q.addColorStop(1, '#33382a'); g.fillStyle = q; g.beginPath(); g.moveTo(58, 12); g.quadraticCurveTo(46, 1, 26, 4); g.lineTo(14, 9); g.lineTo(14, 15); g.lineTo(26, 20); g.quadraticCurveTo(46, 23, 58, 12); g.fill(); g.fillStyle = '#262a20'; g.beginPath(); g.moveTo(16, 10); g.lineTo(2, 3); g.lineTo(2, 21); g.lineTo(16, 14); g.fill(); g.fillStyle = '#c2a24a'; g.fillRect(42, 5, 2, 14); });
  X.scorch = []; for (let k = 0; k < 3; k++) X.scorch.push(A.add(192, 96, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(1, .5); g.filter = 'blur(3px)'; for (let i = 0; i < 46; i++) { const a = rnd(i + k * 57) * TAU, d = Math.pow(rnd(i * 3 + k), .8) * 72, r = lerp(30, 9, d / 72) * rr(i + k, .7, 1.2); g.fillStyle = `rgba(${16 + 10 * rnd(i)},${13 + 8 * rnd(i)},11,${lerp(.42, .12, d / 72)})`; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, TAU); g.fill(); } g.filter = 'none'; g.lineCap = 'round'; for (let i = 0; i < 30; i++) { const a = rnd(i * 7 + k) * TAU, d = rr(i, 26, 60), l = rr(i + 5, 8, 30); g.strokeStyle = `rgba(14,11,10,${.25 + .3 * rnd(i)})`; g.lineWidth = rr(i, 1, 3.4); g.beginPath(); g.moveTo(Math.cos(a) * d, Math.sin(a) * d); g.lineTo(Math.cos(a) * (d + l), Math.sin(a) * (d + l)); g.stroke(); } }));
  // 城墙塌的缺口：顺着墙面斜着的一个豁口，里头黑，断了的木梁戳着，两边铁皮翻卷出来。左上角那个口沿在 (12, 152)，横着一格墙是右 68 上 144
  X.breach = A.add(150, 460, g => {
    const q = i => rnd(i * 7.7 + 3), P = (u, v) => [12 + u * 68, 152 - u * 144 + v], L = [], N = 13; for (let i = 0; i <= N; i++) { const t = i / N, v = 236 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** .62; L.push([t + (q(i) - .5) * .07, v * (.84 + .3 * q(i + 20))]); }
    const path = (k = 0) => { g.beginPath(); L.forEach(([u, v], i) => { const p = P(.5 + (u - .5) * (1 + k), v * (1 + k)); i ? g.lineTo(...p) : g.moveTo(...p); }); g.closePath(); };
    g.filter = 'blur(4px)'; g.fillStyle = 'rgba(12,9,8,.6)'; path(.16); g.fill(); g.filter = 'none'; const d = g.createLinearGradient(0, 0, 90, 40); d.addColorStop(0, '#17110d'); d.addColorStop(1, '#070506'); g.fillStyle = d; path(); g.fill();
    g.save(); path(); g.clip(); for (let i = 0; i < 9; i++) { const u = q(i + 40), v = 20 + 190 * q(i + 50), p = P(u - .3, v), r = P(u + .25, v + 50 * (q(i + 60) - .5)); g.strokeStyle = ['#3a2a1d', '#2b2320', '#473524'][i % 3]; g.lineWidth = 3 + 5 * q(i + 70); g.beginPath(); g.moveTo(...p); g.lineTo(...r); g.stroke(); } g.restore();
    for (let i = 0; i < N; i++) { const [u, v] = L[i], [u2, v2] = L[i + 1], a = P(u, v), b = P(u2, v2), s = u < .5 ? -1 : 1, w = 6 + 13 * q(i + 80), c = [(a[0] + b[0]) / 2 - s * w * (.7 + .6 * q(i + 90)), (a[1] + b[1]) / 2 - 5 - 9 * q(i + 95)]; g.fillStyle = ['#6d3a24', '#7a7467', '#58301f', '#8a5a34'][i & 3]; g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.lineTo(...b); g.closePath(); g.fill(); g.strokeStyle = 'rgba(236,206,164,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); g.strokeStyle = 'rgba(10,7,6,.7)'; g.beginPath(); g.moveTo(...c); g.lineTo(...b); g.stroke(); }
    for (let i = 0; i < 5; i++) { const u = .12 + .19 * i, p = P(u, 150 * Math.sin(Math.PI * (u + .02)) * q(i + 110)), l = 26 + 30 * q(i + 120), a = -1.2 + 1.9 * q(i + 130); g.strokeStyle = '#1c130c'; g.lineWidth = 8; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...p); g.lineTo(p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l); g.stroke(); g.strokeStyle = ['#7d5a38', '#5f452c'][i & 1]; g.lineWidth = 5; g.stroke(); }
  });
  X.pool2 = A.add(96, 48, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(1, .5); for (let i = 0; i < 16; i++) { const a = rnd(i * 5) * TAU, d = rnd(i * 3) * 24; g.fillStyle = 'rgba(38,12,11,.34)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, rr(i, 8, 20), 0, TAU); g.fill(); } });
  // 子弹打在身上（12-26 她定的：没打穿就地溅开一小团，比头小；打穿了从身后喷出去；颜色要暗，“太艳太亮了, 不是很融入游戏”）。burst 一小团，中间实、边上碎；spray 往右喷的一道，根在 (8, 24)，越远越散越淡
  const bld = q => `${46 + 32 * q | 0},${10 + 6 * q | 0},${10 + 4 * q | 0}`;
  X.burst = [0, 1, 2, 3].map(k => A.add(64, 64, g => { g.translate(32, 32); const q = i => rnd(i * 5.3 + k * 47); g.filter = 'blur(2.6px)'; for (let i = 0; i < 9; i++) { const a = q(i) * TAU, d = 9 * q(i + 20); g.fillStyle = `rgba(${bld(q(i + 30))},.5)`; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 4 + 7 * q(i + 40), 0, TAU); g.fill(); } g.filter = 'blur(.5px)'; for (let i = 0; i < 40; i++) { const a = q(i + 60) * TAU, u = q(i + 110) ** .8, d = 4 + 25 * u, r = (.7 + 2.5 * q(i + 160) ** 2) * (1.25 - .7 * u); g.fillStyle = `rgba(${bld(q(i + 210))},${.95 - .35 * u})`; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * (1 + 1.3 * u), r, a, 0, TAU); g.fill(); } g.filter = 'none'; }));
  X.spray = [0, 1, 2, 3].map(k => A.add(144, 48, g => { g.translate(8, 24); const q = i => rnd(i * 4.1 + k * 59), bend = (q(900) - .4) * 7; g.filter = 'blur(3px)'; for (let i = 0; i < 16; i++) { const u = (i + q(i)) / 16; g.fillStyle = `rgba(${bld(q(i + 20))},${.5 * (1 - u) ** 1.3})`; g.beginPath(); g.ellipse(112 * u, bend * u * u + (q(i + 40) - .5) * 26 * u, 9 + 6 * u, 2.4 + 7 * u, 0, 0, TAU); g.fill(); } g.filter = 'blur(.5px)';
    for (let i = 0; i < 110; i++) { const u = q(i + 100) ** 1.15, y = (q(i + 200) * 1.3 + q(i + 300) * .7 - 1) * (2 + 19 * u), r = (.7 + 2.3 * q(i + 400) ** 2.2) * (1.2 - .45 * u); g.fillStyle = `rgba(${bld(q(i + 500))},${.95 - .5 * u})`; g.beginPath(); g.ellipse(2 + 122 * u, bend * u * u + y, r * (1.5 + 2.6 * (1 - u) * q(i + 600)), r, y / (10 + 60 * u) * .7, 0, TAU); g.fill(); } g.filter = 'none'; }));
  // 子弹打在地上扬起来的一蓬土：底下窄、密，往上散开、变淡，边上甩出些土粒。脚下留 24 给化开的边
  X.dust = [0, 1, 2, 3].map(k => A.add(96, 124, (g, w, h) => { g.translate(w / 2, h - 24); const q = i => rnd(i * 6.1 + k * 37), lean = (q(500) - .5) * 14; for (const [n, b, al, r0, r1, sp] of [[30, 5, .3, 5, 13, 1.05], [50, 1.8, .5, 1.4, 4.6, 1.15], [34, .4, .95, .6, 1.9, 1.3]]) { g.filter = `blur(${b}px)`; for (let i = 0; i < n; i++) { const o = i + n * 9, u = n === 30 ? (i / n) ** 1.2 : q(o) ** (n === 34 ? 1 : 1.4), y = -2 - 86 * u * (n === 30 ? .82 : 1), x = lean * u + (q(o + 1) + q(o + 2) - 1) * (5 + 36 * u) * sp, v = 158 + 86 * q(o + 3) - (n === 34 ? 70 : 0); g.fillStyle = `rgba(${v},${v * .89},${v * .7},${al * (1 - .62 * u)})`; g.beginPath(); g.arc(x, y, r0 + (r1 - r0) * q(o + 4) * (.5 + .6 * u), 0, TAU); g.fill(); } } g.filter = 'none'; }));
  // 爆头头两三帧的一圈血丝：中间是空的，长短不齐往外冲。飞出去的血点碎骨在 main.js 的 burstHead 里一粒粒算
  X.pop = [0, 1, 2].map(k => A.add(150, 150, g => { g.translate(75, 75); const q = i => rnd(i * 3.7 + k * 41); let a = q(1) * TAU; for (let i = 0; i < 20; i++) { a += TAU / 20 * (q(i + 90) > .7 ? 2.4 : .15 + .7 * q(i + 110)); const r0 = 17 + 16 * q(i), l = r0 + 8 + 38 * q(i + 20) ** 1.8, b = 1 + 2.6 * q(i + 40) ** 1.5; g.save(); g.rotate(a); g.fillStyle = `rgba(${bld(q(i + 60))},${.6 + .4 * q(i + 70)})`; g.beginPath(); g.moveTo(r0, 0); g.quadraticCurveTo((r0 + l) / 2, -b, l, -b * .7); g.arc(l, 0, b * .7, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo((r0 + l) / 2, b, r0, 0); g.fill(); g.restore(); } }));
  // 高级丧尸挨爆头的闪光：四种，芒的根数、长短、夹角都不一样；画的时候再随便转、随便大小、压扁一点
  X.star = [0, 1, 2, 3].map(k => A.add(140, 140, g => { g.globalCompositeOperation = 'lighter'; g.translate(70, 70); const q = i => rnd(i * 7.3 + k * 29), n = [4, 5, 6, 4][k]; for (let i = 0; i < n + 4; i++) { const big = i < n, a = big ? (i + (q(i) - .5) * .5) / n * TAU : q(i + 50) * TAU, l = big ? 30 + 36 * q(i + 10) ** (i % 2 ? 2 : .5) : 12 + 14 * q(i + 20), b = big ? 2.3 + 1.2 * q(i + 30) : 1.5; g.save(); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(2, -b * 1.2, l, 0); g.quadraticCurveTo(2, b * 1.2, -3, 0); g.fill(); g.restore(); } const c = g.createRadialGradient(0, 0, 0, 0, 0, 16); c.addColorStop(0, 'rgba(255,255,255,.9)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(-16, -16, 32, 32); }));
  X.shard = [0, 1, 2].map(k => A.add(20, 16, (g, w, h) => { g.translate(w / 2, h / 2); const p = (r, c, q) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = r * (.55 + .6 * rnd(i + k * 11 + q)); g.lineTo(Math.cos(a) * d * 1.2, Math.sin(a) * d * .8); } g.fill(); }; p(8, '#3a0f0b', 0); g.translate(-.8, -1); p(6, '#8d7f66', 0); g.translate(-.6, -.8); p(3.4, '#b5a88a', 3); }));      // 碎头骨
  X.chip = A.add(40, 12, g => { g.fillStyle = '#7a5c3e'; g.beginPath(); g.moveTo(1, 6); g.lineTo(14, 1); g.lineTo(39, 5); g.lineTo(20, 11); g.fill(); g.fillStyle = '#b9925f'; g.beginPath(); g.moveTo(4, 6); g.lineTo(15, 3); g.lineTo(34, 5); g.lineTo(18, 7); g.fill(); });
  // 场上的东西
  // 压在脚上的土和草：桩子扎进土里、地雷埋下去半截。颜色照地面的土
  const soil = (g, x, y, rx, ry, k) => { for (let i = 0; i < 26; i++) { const a = rnd(i * 3 + k) * TAU, d = Math.sqrt(rnd(i * 7 + k)), v = .8 + .4 * rnd(i * 5 + k); g.fillStyle = `rgba(${88 * v},${79 * v},${64 * v},.5)`; g.beginPath(); g.ellipse(x + Math.cos(a) * d * rx * .8, y + Math.sin(a) * d * ry * .7, rx * rr(i + k, .18, .4), ry * rr(i * 2 + k, .3, .55), 0, 0, TAU); g.fill(); } }, tuft = (g, x, y, n, h, k) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const e = rnd(i * 9 + k), l = h * rr(i + k, .55, 1.1), b = (e - .5) * 13; g.strokeStyle = ['#4b4935', '#5d573f', '#393a2a', '#6a6248'][(e * 40 | 0) & 3]; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + (e - .5) * 20, y); g.quadraticCurveTo(x + (e - .5) * 20 + b * .3, y - l * .6, x + (e - .5) * 20 + b, y - l); g.stroke(); } };
  // 铁丝网：从正面看，一圈圈往远处卷。一段是八分之一条路深，前后接得上；0 是靠近这头、2 是最远那头，各有一个木叉架把整道固定住（中间不插，12-26 她说“在铁丝网里面乱放看着怪怪的”）；1、3 中间轮着用。k 一个单位几像素，锚点在 (WA, h - 14)
  const WK = 4.25, WA = 62, WX = SHX / 8 * WK, WY = SHY / 8 * WK; X.wire = [0, 1, 2, 3].map(v => A.add(190, 236, (g, w, h) => {
    g.translate(WA, h - 14); g.lineCap = 'round'; const R0 = 8.6 * WK, at = (t, x, y) => [x * WK + t * WX, -y * WK - t * WY];
    const coil = (t0, t1, k) => { for (let t = t1; t > t0; t -= .008) { const e = Math.sin(t * Math.PI), N = k ? -2 : 3, a = (t * N + k * .32) * TAU, r = R0 * (1 + .1 * e * Math.sin(t * 23 + v * 2 + k)), y = Math.sin(a), q = [Math.cos(a) * r + t * WX, -R0 * .96 - y * r * .96 - t * WY], b = a - .0095 * N * TAU, p = [Math.cos(b) * r + (t - .0095) * WX, -R0 * .96 - Math.sin(b) * r * .96 - (t - .0095) * WY], l = 122 + 66 * y + 16 * Math.cos(a + 2.4), c = rnd((t * 40 | 0) + v * 90 + k * 7) > .72; g.strokeStyle = 'rgba(20,18,18,.55)'; g.lineWidth = 4.4; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); g.strokeStyle = c ? `rgb(${l * 1.05},${l * .74},${l * .54})` : `rgb(${l},${l * 1.01},${l * 1.04})`; g.lineWidth = 2.7; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); if ((t * 1000 | 0) % 48 < 8) { g.strokeStyle = `rgb(${l * 1.25},${l * 1.25},${l * 1.25})`; g.lineWidth = 1.8; const d = 4.4; g.beginPath(); g.moveTo(q[0] - d, q[1] - d * .7); g.lineTo(q[0] + d, q[1] + d * .7); g.moveTo(q[0] + d * .5, q[1] - d); g.lineTo(q[0] - d * .5, q[1] + d); g.stroke(); } } };
    const stick = (x0, x1, y1, t) => { const p = at(t, x0, -1.5), q = at(t, x1, y1); for (const [c, lw, o] of [['#2a2119', 14, 0], ['#6a543e', 10.5, 0], ['#a08663', 3.4, -2.8]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0] + o, p[1]); g.lineTo(q[0] + o, q[1]); g.stroke(); } };
    const post = v === 0 || v === 2, pt = v === 0 ? .1 : v === 2 ? .9 : .5; coil(pt, 1, 0); coil(pt, 1, 1); if (post) { const u = v ? 1 : -1; stick(-10 * u, 8 * u, 26, pt); stick(10.5 * u, -7 * u, 25, pt); g.strokeStyle = '#6d6a64'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const [x, y] = at(pt, (i - 1) * .9, 12.6 + i * .8); g.beginPath(); g.moveTo(x - 7, y + 3); g.lineTo(x + 7, y - 3); g.stroke(); } }
    g.filter = 'blur(1.2px)'; for (const [t, x, rx] of post ? [[pt, -10, 15], [pt, 10.5, 14]] : []) { const [a, b] = at(t, x, -.6); soil(g, a, b, rx, 6, v * 37 + t * 90); } g.filter = 'none'; coil(0, pt, 0); coil(0, pt, 1);
    for (const [t, x, n] of [[.62, 11, 5], [.2, -11, 6], [.05, 7, 4]]) if (rnd(v * 7 + n) > .3) { const [a, b] = at(t, x, -1); tuft(g, a, b, n, 26, v * 13 + n); }
  })); X.wireO = [(95 - WA) / WK, (118 - 14) / WK, 190 / WK, 236 / WK];
  X.mineb = A.add(80, 40, (g, w, h) => { g.filter = 'blur(1px)'; soil(g, 40, 32, 34, 7, 5); soil(g, 13, 27, 12, 6, 50); soil(g, 67, 27, 12, 6, 90); g.filter = 'none'; tuft(g, 14, 33, 5, 13, 3); tuft(g, 68, 34, 4, 11, 77); });
  X.mine = A.add(80, 40, g => { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(40, 29, 34, 9, 0, 0, TAU); g.fill(); g.fillStyle = '#3e4432'; g.beginPath(); g.ellipse(40, 23, 28, 10, 0, 0, TAU); g.fill(); g.fillStyle = '#6c7355'; g.beginPath(); g.ellipse(40, 18, 28, 9.5, 0, 0, TAU); g.fill(); g.fillStyle = '#8d3a2c'; g.beginPath(); g.ellipse(40, 15, 9, 4.4, 0, 0, TAU); g.fill(); });
  // 天上飞的炮弹：榴弹炮的、火箭、枪榴弹；挂伞的照明弹；油桶（八格，滚一圈）
  X.round = A.add(64, 22, g => { const q = g.createLinearGradient(0, 0, 0, 22); q.addColorStop(0, '#a3a797'); q.addColorStop(.4, '#6d7264'); q.addColorStop(1, '#2c2f28'); g.fillStyle = q; g.beginPath(); g.moveTo(63, 11); g.quadraticCurveTo(48, 2, 30, 2); g.lineTo(6, 2); g.lineTo(2, 5); g.lineTo(2, 17); g.lineTo(6, 20); g.lineTo(30, 20); g.quadraticCurveTo(48, 20, 63, 11); g.fill(); g.fillStyle = '#b5713a'; g.fillRect(8, 2, 5, 18); g.fillStyle = '#c8b06a'; g.beginPath(); g.moveTo(63, 11); g.lineTo(54, 6); g.lineTo(54, 16); g.fill(); });
  X.rocket = A.add(132, 26, g => { const q = g.createLinearGradient(0, 6, 0, 20); q.addColorStop(0, '#9aa07c'); q.addColorStop(.45, '#5d6549'); q.addColorStop(1, '#262a1e'); g.fillStyle = '#3a4030'; for (const y of [1, 17]) { g.beginPath(); g.moveTo(4, y === 1 ? 1 : 25); g.lineTo(26, y === 1 ? 8 : 18); g.lineTo(4, y === 1 ? 9 : 17); g.fill(); } g.fillStyle = q; g.beginPath(); g.moveTo(131, 13); g.quadraticCurveTo(114, 5, 96, 5); g.lineTo(84, 7.5); g.lineTo(3, 7.5); g.lineTo(3, 18.5); g.lineTo(84, 18.5); g.lineTo(96, 21); g.quadraticCurveTo(114, 21, 131, 13); g.fill(); g.fillStyle = '#1c1f18'; g.fillRect(0, 9, 5, 8); });
  X.gren = A.add(30, 18, g => { const q = g.createLinearGradient(0, 0, 0, 18); q.addColorStop(0, '#f0d27a'); q.addColorStop(1, '#7a5520'); g.fillStyle = q; g.beginPath(); g.ellipse(17, 9, 12, 8, 0, -1.57, 1.57); g.fill(); g.fillStyle = '#5b6148'; g.fillRect(2, 2, 16, 14); });
  X.chute = A.add(96, 104, g => { const q = g.createLinearGradient(8, 0, 88, 0); q.addColorStop(0, '#8f8a7c'); q.addColorStop(.5, '#f2ecd8'); q.addColorStop(1, '#a29c8a'); g.strokeStyle = 'rgba(210,205,190,.7)'; g.lineWidth = 1.2; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(8 + i * 13.3, 38 + 5 * Math.sin(i / 6 * Math.PI)); g.lineTo(48, 96); g.stroke(); } g.fillStyle = q; g.beginPath(); g.moveTo(6, 38); g.bezierCurveTo(8, -8, 88, -8, 90, 38); for (let i = 5; i >= 0; i--) g.quadraticCurveTo(6 + (i + .5) * 14, 48, 6 + i * 14, 38); g.fill(); g.strokeStyle = 'rgba(70,62,50,.35)'; g.lineWidth = 1.6; for (const x of [20, 34, 48, 62, 76]) { g.beginPath(); g.moveTo(48, 3); g.quadraticCurveTo(x, 12, x, 40); g.stroke(); } g.fillStyle = '#4a4a44'; g.fillRect(44, 92, 8, 11); });
  X.drum = []; for (let k = 0; k < 8; k++) X.drum.push(A.add(104, 156, (g, w, h) => { const r = 46, x0 = 52, t = 14, b = 124, q = g.createLinearGradient(x0 - r, 0, x0 + r, 0); q.addColorStop(0, '#4b1a12'); q.addColorStop(.3, '#b8452c'); q.addColorStop(.5, '#d5674a'); q.addColorStop(.78, '#7c2a1b'); q.addColorStop(1, '#31100b'); g.fillStyle = q; g.beginPath(); g.ellipse(x0, t, r, 12, 0, Math.PI, 0); g.lineTo(x0 + r, b); g.ellipse(x0, b, r, 17, 0, 0, Math.PI); g.fill();
    g.save(); g.clip(); for (let i = 0; i < 26; i++) { const a = rnd(i * 5) * TAU + k / 8 * TAU, c = Math.cos(a); if (Math.sin(a) < 0) continue; const y = 8 + rnd(i * 7) * 126, l = rr(i, 6, 26) * Math.abs(Math.sin(a)); g.fillStyle = i % 5 ? `rgba(${70 + 40 * rnd(i)},${34 + 20 * rnd(i)},18,.5)` : 'rgba(240,220,170,.5)'; g.beginPath(); g.ellipse(x0 + c * r, y, l * .5 + 1, rr(i + 3, 3, 9), 0, 0, TAU); g.fill(); } const s = k / 8 * TAU, sc = Math.sin(s); if (sc > .05) { g.save(); g.translate(x0 + Math.cos(s) * r * .8, 74); g.scale(sc, 1); g.fillStyle = '#e8c25a'; g.beginPath(); g.moveTo(0, -20); g.lineTo(18, 13); g.lineTo(-18, 13); g.fill(); g.fillStyle = '#3a1a10'; g.fillRect(-2, -8, 4, 11); g.fillRect(-2, 6, 4, 4); g.restore(); } g.restore();
    for (const y of [46, 88]) { g.strokeStyle = 'rgba(30,8,4,.55)'; g.lineWidth = 5; g.beginPath(); g.ellipse(x0, y, r, 15, 0, 0, Math.PI); g.stroke(); g.strokeStyle = 'rgba(255,170,130,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x0, y - 3, r, 15, 0, .3, Math.PI - .3); g.stroke(); }
    g.fillStyle = '#7a2c1d'; g.beginPath(); g.ellipse(x0, b + 6, r, 17, 0, 0, TAU); g.fill(); g.strokeStyle = '#c86a4c'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#54190f'; g.beginPath(); g.ellipse(x0, b + 6, r - 9, 12, 0, 0, TAU); g.fill(); for (const [d, a, z] of [[26, 0, 6], [24, 2.7, 3.6]]) { const e = a + k / 8 * TAU; g.fillStyle = '#c9a36a'; g.beginPath(); g.ellipse(x0 + Math.cos(e) * d, b + 6 + Math.sin(e) * d * .37, z, z * .42, 0, 0, TAU); g.fill(); } }));
  return X;
}
// ---------- 天和远处 ----------
export function bakeSky(day) {
  const W = 2048, H = 900, c = mk(W, H), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, H);
  (day ? [[0, '#41608a'], [.36, '#8d93a6'], [.62, '#dba98a'], [.84, '#f4c58c'], [1, '#f7dcae']] : [[0, '#080d1b'], [.42, '#0f1a30'], [.74, '#1b2c46'], [.93, '#2b4058'], [1, '#34495c']]).forEach(([p, k]) => q.addColorStop(p, k)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  if (!day) { for (let i = 0; i < 260; i++) { const y = Math.pow(rnd(i * 3), 1.6) * H * .7; g.fillStyle = `rgba(214,226,255,${.12 + .6 * Math.pow(rnd(i * 7), 4)})`; g.fillRect(rnd(i * 11) * W, y, rnd(i) < .1 ? 2.4 : 1.5, rnd(i) < .1 ? 2.4 : 1.5); }
    const mx = W * .60, my = H * .22; const r = g.createRadialGradient(mx, my, 20, mx, my, 330); r.addColorStop(0, 'rgba(196,214,240,.42)'); r.addColorStop(.25, 'rgba(150,176,214,.15)'); r.addColorStop(1, 'rgba(120,150,200,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); g.fillStyle = '#dfe6ea'; g.beginPath(); g.arc(mx, my, 38, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,166,186,.5)'; for (const [a, b, s] of [[-12, -8, 9], [10, 6, 12], [-4, 16, 6], [16, -14, 5], [-20, 8, 5]]) { g.beginPath(); g.arc(mx + a, my + b, s, 0, TAU); g.fill(); }
  } else { const sx = W * .86, sy = H * .93, r = g.createRadialGradient(sx, sy, 10, sx, sy, 760); r.addColorStop(0, 'rgba(255,244,206,1)'); r.addColorStop(.07, 'rgba(255,226,160,.92)'); r.addColorStop(.3, 'rgba(255,184,110,.42)'); r.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
  // 云：一缕一缕的
  g.save(); g.filter = 'blur(9px)'; for (let i = 0; i < 46; i++) { const y = H * (.12 + .66 * rnd(i * 5 + 2)), x = rnd(i * 9 + 4) * W, w = rr(i, 120, 460), low = y / H; g.fillStyle = day ? `rgba(${low > .5 ? '255,196,150' : '196,176,190'},${.12 + .2 * rnd(i * 3)})` : `rgba(${low > .5 ? '64,88,114' : '34,50,78'},${.16 + .2 * rnd(i * 3)})`; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + (k - 1.5) * w * .3, y + rr(i * 4 + k, -8, 8), w * .34, rr(i + k, 6, 20), 0, 0, TAU); g.fill(); } } g.restore();
  // 远处的城：三层，越远越淡
  g.save(); g.filter = 'blur(2.2px)'; for (let L = 0; L < 3; L++) { const base = H, col = day ? ['#e0ae8b', '#cf9f85', '#b98f80'][L] : ['#283c52', '#213448', '#1a2b3e'][L], amp = [150, 124, 100][L]; let x = -20, i = L * 300; while (x < W) { i++; const w = rr(i, 26, 84), h = amp * (.25 + .75 * Math.pow(rnd(i * 3), 1.4)) * (.75 + .4 * noise(x / 260, L + 4)); g.fillStyle = col; const br = rnd(i * 11) < .34; g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - h * (br ? .8 : 1)); if (br) { g.lineTo(x + w * .25, base - h); g.lineTo(x + w * .4, base - h * .72); g.lineTo(x + w * .62, base - h * .9); g.lineTo(x + w, base - h * .55); } else { if (rnd(i * 5) < .3) { g.lineTo(x + w * .3, base - h); g.lineTo(x + w * .3, base - h - 14); g.lineTo(x + w * .42, base - h - 14); g.lineTo(x + w * .42, base - h); } g.lineTo(x + w, base - h); } g.lineTo(x + w, base); g.fill();
      if (L > 0 && rnd(i * 17) < .7) { g.fillStyle = day ? 'rgba(255,220,180,.16)' : 'rgba(6,12,22,.5)'; for (let a = 0; a < 5; a++) for (let b = 0; b < 7; b++) if (rnd(i * 31 + a * 7 + b) < .5) g.fillRect(x + 5 + a * (w - 8) / 5, base - h * .74 + b * 13, (w - 8) / 9, 5); } x += w + rr(i * 7, -4, 16); }
    g.filter = 'none'; const f = g.createLinearGradient(0, H - 150, 0, H); f.addColorStop(0, day ? 'rgba(246,206,160,0)' : 'rgba(52,73,92,0)'); f.addColorStop(1, day ? 'rgba(246,210,166,.5)' : 'rgba(52,73,92,.5)'); g.fillStyle = f; g.fillRect(0, H - 150, W, 150); g.filter = 'blur(2.2px)'; } g.restore();
  return c;
}
export const HOR = 340;

// ---------- 武器 ----------
export function bakeGuns(A) {
  const G = {}, K = 4; const met = (g, y0, y1, a = '#8b9398', b = '#2b3035') => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(.35, shade(b, .25)); q.addColorStop(1, b); return q; };
  G.lampst = A.add(14 * K, 20 * K, g => { g.scale(K, K); g.fillStyle = '#23272a'; g.fillRect(6, 4, 2.6, 16); g.fillStyle = '#6a5240'; g.fillRect(6, 4, .9, 16); g.fillRect(3, 17, 8, 3); });
  G.lamp = A.add(30 * K, 30 * K, g => { g.scale(K, K); g.translate(15, 15); const q = g.createLinearGradient(0, -9, 0, 9); q.addColorStop(0, '#8d8f86'); q.addColorStop(.35, '#5d625e'); q.addColorStop(1, '#23272a'); g.fillStyle = q; g.beginPath(); g.moveTo(9, -9); g.lineTo(9, 9); g.lineTo(-2, 7.6); g.quadraticCurveTo(-10, 5, -10, 0); g.quadraticCurveTo(-10, -5, -2, -7.6); g.fill(); g.fillStyle = '#6b3b24'; for (const [x, y, r] of [[-4, 3, 1.6], [2, -5, 1.2], [5, 5, 1.7], [-7, -1, 1]]) { g.globalAlpha = .6; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#1d2022'; g.fillRect(8.4, -9.8, 2, 19.6); g.fillStyle = '#ffeec2'; g.beginPath(); g.ellipse(10.8, 0, 1.6, 8.4, 0, 0, TAU); g.fill(); for (const y of [-4, 0, 4]) { g.fillStyle = '#1d2022'; g.fillRect(-9, y - .3, 8, .7); } g.strokeStyle = '#2b2f31'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 11.5, 1.1, 2.1); g.stroke(); });
  G.bellb = A.add(40 * K, 40 * K, g => { g.scale(K, K); g.translate(20, 2); const q = g.createLinearGradient(-14, 0, 14, 0); q.addColorStop(0, '#8a6326'); q.addColorStop(.35, '#ecc976'); q.addColorStop(1, '#5c3c14'); g.fillStyle = q; g.beginPath(); g.moveTo(-5, 3); g.quadraticCurveTo(-9, 18, -14, 27); g.lineTo(14, 27); g.quadraticCurveTo(9, 18, 5, 3); g.fill(); g.fillStyle = '#5c3c14'; g.fillRect(-14, 25, 28, 2.4); g.beginPath(); g.arc(0, 30, 3.2, 0, TAU); g.fill(); }); G.bellb.o = [20, 2, 40, 40];
  G.ladder = A.add(17 * K, 84 * K, g => { g.scale(K, K); for (const x of [1.5, 13]) { g.fillStyle = '#3d2f22'; g.fillRect(x, 0, 2.8, 84); g.fillStyle = '#8a6d4b'; g.fillRect(x + .3, 0, 1.3, 84); } for (let y = 5; y < 84; y += 9) { g.fillStyle = '#3d2f22'; g.fillRect(1.5, y, 14, 2.6); g.fillStyle = '#94764f'; g.fillRect(1.5, y, 14, 1.2); } });
  G.nest = A.add(110 * K, 44 * K, g => { g.scale(K, K); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(55, 38, 50, 5, 0, 0, TAU); g.fill(); for (const [x, y, rx, ry, c] of [[55, 30, 48, 11, '#8d7d9a'], [38, 25, 28, 9, '#a595b0'], [74, 26, 26, 9, '#9a8aa6'], [54, 21, 26, 7, '#b8a9c1']]) { const q = g.createLinearGradient(0, y - ry, 0, y + ry); q.addColorStop(0, shade(c, .2)); q.addColorStop(1, shade(c, -.42)); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(10 + rnd(i) * 90, 16 + rnd(i * 3) * 20, 1.2, 0, TAU); g.fill(); } }); G.nest.o = [55, 38, 110, 44];
  G.bowl = A.add(30 * K, 18 * K, g => { g.scale(K, K); g.fillStyle = '#f0e8d6'; g.beginPath(); g.ellipse(15, 7, 11, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#3f6d8c'; g.beginPath(); g.moveTo(2, 7); g.quadraticCurveTo(4, 17, 15, 17); g.quadraticCurveTo(26, 17, 28, 7); g.quadraticCurveTo(15, 13, 2, 7); g.fill(); }); G.bowl.o = [15, 16, 30, 18];
  G.lantern = A.add(26 * K, 40 * K, g => { g.scale(K, K); g.strokeStyle = '#2f2b28'; g.lineWidth = 1.6; g.beginPath(); g.arc(13, 9, 6.5, Math.PI, 0); g.stroke(); g.fillStyle = '#3a3531'; g.beginPath(); g.moveTo(6, 13); g.lineTo(9, 8.6); g.lineTo(17, 8.6); g.lineTo(20, 13); g.fill(); g.fillRect(4.6, 31.6, 16.8, 5); const q = g.createRadialGradient(13, 24, 1, 13, 23, 11); q.addColorStop(0, '#fff2c8'); q.addColorStop(.5, '#ffc873'); q.addColorStop(1, '#a8672a'); g.fillStyle = q; g.beginPath(); g.moveTo(8, 13); g.quadraticCurveTo(4.6, 23, 7.4, 32); g.lineTo(18.6, 32); g.quadraticCurveTo(21.4, 23, 18, 13); g.fill(); g.strokeStyle = '#2f2b28'; g.lineWidth = 1; g.beginPath(); g.ellipse(13, 22.4, 7.6, 2.2, 0, 0, Math.PI); g.stroke(); }); G.lantern.o = [13, 37, 26, 40];
  return G;
}
