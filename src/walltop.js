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
// 拼：底图、零件图各四张（n：0 颜色、1 朝向、2 光影、3 积雪），一次拼一张。box 是墙头那张图在画面里的范围
export function compose(base, kit, J, box, w, n) {
  const L = layout(w), k = J.k, im = base[n], q = n ? 2 : 1, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); const sx = im.width / ((box[2] - box[0]) * k) * q;
  for (const [f, z, dx = 0] of L) {
    const [x, y, W, H, ox, oy] = J.f[f], X = Math.round(((90 * z + dx - box[0]) * k - ox) / 2) * 2, Y = Math.round(((box[3] - 190 * z) * k - oy) / 2) * 2, a = [x / q, y / q, W / q, H / q, X / q * sx, Y / q * sx, W / q * sx, H / q * sx];
    if (n === 2) { g.globalCompositeOperation = 'destination-out'; g.drawImage(kit[1], ...a); g.globalCompositeOperation = 'screen'; } g.drawImage(kit[n], ...a); g.globalCompositeOperation = 'source-over';        // 光影：零件自己那块换掉，落在旁边地上的加进去
  }
  return c;
}
