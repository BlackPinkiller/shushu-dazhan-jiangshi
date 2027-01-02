// 墙头的工位：空墙头一张图，炮坑、炮台板、射击口的麻袋是一件件的零件（art/scene/walltop，tools/scene/wall3.py 的 parts 渲的）。
// 城墙几级开了哪几个位置，就把那几个位置的零件摆上去，拼成一张贴图，每帧不多花。加位置、挪位置只改 arms.js 的 SLOTS 和 rats.js 的 ORD、CAPW
import { SLOTS } from './arms.js'; import { ORD, CAPW } from './rats.js';
export const top = w => Math.min(12, Math.max(0, w | 0));
export const openAt = w => new Set(Object.keys(CAPW).flatMap(k => ORD[k].slice(0, CAPW[k][top(w)])));        // 这一级开了的位置
// 座子跟墙升级，按炮位纵深投影，空座也画。
const bases=Array.from({length:13},(_,w)=>ORD.炮塔位?.slice(0,CAPW.炮塔位[w])||[]);
export const openBases=w=>bases[top(w)];
const far = (a, b) => b.z - a.z, row = r => SLOTS.map((q, i) => ({ ...q, i })).filter(q => q.row === r && !q.mil).sort(far), FR = row('front'), MID = row('mid'), BACK = row('back'), HALF = .185;
// 点点的床和碗：墙头近处那间小房子的左墙根，四张图都一样（2027-01-02 她定的）。房子在它右前方，再往右挪就该被房子挡住了
export const NEST = [-196, -1.66], BOWL = [-234, -1.78];
// 从远到近：[零件, z, 比渲的时候往右挪多少]
export function layout(w) {
  const on = openAt(w), L = [], put = (n, k, i, z) => L.push([n + i % k, z]), mid = MID.filter(q => on.has(q.i));
  for (const q of BACK) if (on.has(q.i)) put('pit', 2, q.i, q.z);
  if (mid.length) put('step', 1, 0, .07);
  for (const q of mid) put('deck', 3, q.i, q.z);
  mid.forEach((q, n) => { const p = mid[n + 1]; if (p) put('amm', 2, n, (q.z + p.z) / 2); });
  // 钢厂前排有两列交错站位。护栏仍沿原来的等间距网格拼，内外列共用射击口。
  const front=ORD.炮塔位?Array.from({length:14},(_,n)=>{const z=.84-.16*n;return {z,i:FR.find(q=>on.has(q.i)&&Math.abs(q.z-z)<.09)?.i};}):FR;
  front.forEach((q, n) => { if(openBases(w).some(i=>Math.abs(q.z-SLOTS[i].z)<.185))return; const a = on.has(q.i), up = front[n - 1]; if (a || up && on.has(up.i)) put('col', 3, n, q.z + .08); put(a ? 'gap' : 'rail', 3, n * 2 + (n >> 1), q.z); }); const e = front[front.length - 1]; if (on.has(e.i)) put('col', 3, 1, e.z - .08);
  L.push(['nest0', NEST[1], NEST[0] + 166], ['bowl0', BOWL[1], BOWL[0] + 150]);
  return L;
}
// 鼠鼠走路要知道的：炮台从哪儿到哪儿（得踩上去）、有没有炮坑（得绕）
export const Top = { lo: -9, hi: 9, pits: 1, set(w) { const on = openAt(w), m = MID.filter(q => on.has(q.i)).map(q => q.z); this.lo = m.length ? Math.min(...m) - HALF : 9; this.hi = m.length ? Math.max(...m) + HALF : -9; this.pits = BACK.filter(q => on.has(q.i)).length; } };
// 谁挡着谁：墙头每个点离镜头多近（NEAR 单位一格，255 是地面）、那样东西最右到哪儿（整个在鼠左边的挡不着他），底图一张、零件各一张，跟着工位拼起来。
// 鼠画完以后，把比他近的那些地方照墙头图再盖一遍（scene.cover），箱子、油桶、塔柱、小房子、炮台都是这一套
const Q = 8, NEAR = 5, px = im => { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); const a = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(a.length / 2); for (let i = 0; i < o.length; i += 2) { o[i] = a[i * 2]; o[i + 1] = a[i * 2 + 1]; } return { a: o, w: c.width, h: c.height }; };
export const Deep = {
  a: null, set(base, kit, J, box, w) {
    const b = px(base), p = px(kit), k = J.k / 2; this.w = b.w; this.h = b.h; this.a = b.a; this.k = k; this.box = box;
    for (const [f, z, dx = 0] of layout(w)) { const [x, y, W, H, ox, oy] = J.f[f], X = Math.round(((90 * z + dx - box[0]) * J.k - ox) / 2), Y = Math.round(((box[3] - 190 * z) * J.k - oy) / 2), d = Math.round(230 * z / NEAR); for (let i = 0; i < H >> 1; i++) for (let j = 0; j < W >> 1; j++) { const s = (((y >> 1) + i) * p.w + (x >> 1) + j) * 2, r = Y + i, c = X + j, t = (r * b.w + c) * 2; if (p.a[s] < 255 && r >= 0 && r < b.h && c >= 0 && c < b.w) { b.a[t] = Math.max(0, Math.min(254, p.a[s] + d)); b.a[t + 1] = p.a[s + 1] + Math.round(dx / 4); } } }
    const W = this.W = Math.ceil(b.w / Q), H = Math.ceil(b.h / Q), g = this.g = new Uint8Array(W * H).fill(255), e = this.e = new Uint8Array(W * H); for (let i = 0; i < b.h; i++) for (let j = 0; j < b.w; j++) { const c = (i / Q | 0) * W + (j / Q | 0), t = (i * b.w + j) * 2, v = b.a[t]; if (v === 255) continue; if (v < g[c]) g[c] = v; if (b.a[t + 1] > e[c]) e[c] = b.a[t + 1]; }
  },
  // 站在 z、脚底画在 (x, y)（y 已经减掉墙高）的一只，身子那一块里有没有比他近的。有就给出要盖的范围和远近：[左, 下, 右, 上, 多近, 得比哪儿靠右]
  hit(x, y, z, h, r, up) {
    if (!this.a) return null; const n = (230 * z + 700 - (h > 3 ? 9 : 5)) / NEAR, e = (x - 90 * z + 563) / 4, B = this.box, q = this.k / Q, c0 = Math.max(0, Math.floor((x - r - B[0]) * q)), c1 = Math.min(this.W - 1, Math.floor((x + r - B[0]) * q)), r0 = Math.max(0, Math.floor((B[3] - y - up) * q)), r1 = Math.min(this.g.length / this.W - 1, Math.floor((B[3] - y + 7) * q)); let a = 1e9, b = -1, c = 1e9, d = -1;
    for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) if (this.g[i * this.W + j] < n && this.e[i * this.W + j] > e) { if (j < a) a = j; if (j > b) b = j; if (i < c) c = i; if (i > d) d = i; } return b < 0 ? null : [B[0] + a / q, B[3] - (d + 1) / q, B[0] + (b + 1) / q, B[3] - c / q, n / 255, e / 255];
  },
};
// 小房子的轮廓照 wall_hut 从墙头图上抠出来，拼的时候盖在床上头（床挨着它左墙根）
export function hutCut(im, hut, J, n) { const q = n ? 2 : 1, [x, y, w, h] = J.hut, c = document.createElement('canvas'), g = c.getContext('2d'), s = im.width / (J.W / q); c.width = Math.round(w / q * s); c.height = Math.round(h / q * s); g.drawImage(hut, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.drawImage(im, x / q * s, y / q * s, w / q * s, h / q * s, 0, 0, c.width, c.height); return c; }
// 拼：底图、零件图各四张（n：0 颜色、1 朝向、2 光影、3 积雪），一次拼一张。box 是墙头那张图在画面里的范围
export function compose(base, kit, J, box, w, n, hut) {
  const L = layout(w), k = J.k, im = base[n], q = n ? 2 : 1, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); const sx = im.width / ((box[2] - box[0]) * k) * q;
  for (const [f, z, dx = 0] of L) {
    const [x, y, W, H, ox, oy] = J.f[f], X = Math.round(((90 * z + dx - box[0]) * k - ox) / 2) * 2, Y = Math.round(((box[3] - 190 * z) * k - oy) / 2) * 2, a = [x / q, y / q, W / q, H / q, X / q * sx, Y / q * sx, W / q * sx, H / q * sx];
    if (n === 2) { g.globalCompositeOperation = 'destination-out'; g.drawImage(kit[1], ...a); g.globalCompositeOperation = 'screen'; } g.drawImage(kit[n], ...a); g.globalCompositeOperation = 'source-over';        // 光影：零件自己那块换掉，落在旁边地上的加进去
  }
  if (hut) g.drawImage(hut, J.hut[0] / q * sx, J.hut[1] / q * sx);        // 床挨着房子，房子在前
  return c;
}
