import { MAPID, MAPS, ONLY, isHere } from './realm.js';
import { gradeText, gradeEffect } from './visitors.js';

// 名字和刻纹是一体的。老友是独立身份，不叠加随机品级。
export function namePlate(r) {
  if (r.me) return r.n;
  const n = r.core ? 0 : Math.min(3, r.grade || 0);
  return `<span class="ratName" data-rank="${n}" data-t="txt:${gradeText(r)}|${gradeEffect(r)}" aria-label="${r.n}，${gradeText(r)}">${r.n}${r.core ? '<i class="oldFriend" aria-hidden="true"><u></u></i>' : n ? `<i aria-hidden="true">${'<u></u>'.repeat(n)}</i>` : ''}</span>`;
}
// 界面底子（照 设计/界面.html 那套拟物的样子）：取图、鼠鼠上毛色、悬停信息、弹窗、飞过去的动画、左边那条、换页、挑鼠鼠、挑岗位、换枪。各页在 uihud uirats uishop uilab uimap uicamp uimenu
import { GUN } from './arms.js'; import { SUP } from './support.js'; import { COATS } from './coats.js'; import { mealText, shortMeal } from './meals.js'; import { SEAT, moraleOf, moraleNeed, moraleGap, MOR_CAP } from './rats.js'; import { JOBS, SKD, SLV, STN, WAR } from './jobs.js'; import { fmt } from './base.js';
import { RARES } from './arsenal.js'; import { rareSpot } from './scout.js'; import { RES, CL, clsOf, jobOf, needLv, heavy, heatOf, nameOf, QN, twOk } from './goods.js'; import { WX, SEASON, seasonOf } from './weather.js'; import { snd } from './audio.js'; import { cue, own } from './uisound.js'; import { safe } from './guard.js';
import { SET, onPref } from './prefs.js'; import { rangeBands } from './range.js'; import { BLD, baseOf } from './site.js';
// 同一种盖了好几座的时候，名字后面带上第几座
export const siteName = k => { const b = baseOf(k); return BLD[k].n + (S.kin(b).length > 1 ? ' ' + (k.split('_')[1] || 1) : ''); };
// 一行放不下就把字缩小一点，最多缩到七成
// 一行放不下先缩到八成，还不够就写成两行
// ---- 重画一块：一样的节点留着，只改真变了的 ----
// 会自己刷新的地方一律用它，别写 innerHTML：鼠标底下的东西被换成新的，悬停的样子、说明小窗先没了再出来，看着就是闪（2027-01-01 她说的）。
// 效果跟换成新的一样：身上挂的点击、记号都清掉，写完照旧重新绑
let idle; const core = n => n.className === 'worker' ? n.firstElementChild : n;        // worker 是 uistaff.js 后包上去的那层
const nameOf_ = n => { const d = n.dataset || {}, i = d.i ?? d.j ?? d.g ?? d.k ?? d.w ?? d.p ?? d.r ?? d.u ?? d.id; return i === undefined ? n.nodeName + '.' + (n.getAttribute?.('class') || '').split(' ')[0] : n.nodeName + '=' + i; };
export const patch = (box, html) => {
  for (const n of box.querySelectorAll('*')) { n.onclick = n.onpointerdown = n.onkeydown = n.onchange = n.onfocus = null; for (const k of Object.keys(n)) delete n[k]; }
  idle ||= document.implementation.createHTMLDocument(''); const t = idle.importNode(box, false); t.innerHTML = html; blend(box, t);
};
const blend = (a, b) => {
  const N = [...b.childNodes], names = N.map(nameOf_), left = new Set(a.childNodes), by = new Map();
  for (const q of left) { const k = nameOf_(core(q)); by.has(k) ? by.get(k).push(q) : by.set(k, [q]); }
  const hit = names.map(k => { const q = by.get(k)?.shift(); if (q) left.delete(q); return q; });
  // 没有编号、换了样式名的，同一种标签也认
  names.forEach((k, i) => { if (hit[i] || k.includes('=')) return; for (const q of left) if (q.nodeName === N[i].nodeName && !nameOf_(core(q)).includes('=')) { hit[i] = q; left.delete(q); break; } });
  for (const q of left) q.remove();
  let at = a.firstChild;
  N.forEach((n, i) => { const q = hit[i]; if (!q) return a.insertBefore(n, at); if (q === at) at = at.nextSibling; else a.insertBefore(q, at); same(core(q), n); });
};
const same = (q, n) => {
  if (q.nodeType !== 1) { if (q.data !== n.data) q.data = n.data; return; }
  if (q.isEqualNode(n)) return;
  for (const { name, value } of [...n.attributes]) if (q.getAttribute(name) !== value) q.setAttribute(name, value);
  for (const { name } of [...q.attributes]) if (!n.hasAttribute(name)) q.removeAttribute(name);
  if (q.nodeName === 'INPUT' && q !== document.activeElement) { q.value = n.value; q.checked = n.checked; }
  blend(q, n);
};
export const fitTx = e => { const Y = e.style; Y.fontSize = Y.whiteSpace = Y.lineHeight = ''; const w = e.clientWidth, n = e.scrollWidth; if (!w || n <= w + 1) return; const k = w / n, z = parseFloat(getComputedStyle(e).fontSize); Y.fontSize = (k < .8 ? z * .92 : k * z - .2).toFixed(1) + 'px'; if (k < .8) { Y.whiteSpace = 'normal'; Y.lineHeight = 1.15; } };
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
export const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CN = '零一二三四五六七八九十';
export let S = null, G = null, K = 1, VW = 1600, VH = 900, st = null, LO = false;
// ---- 图：名字 → 地址。打包以后图是塞在页里的，先换成 blob 地址，免得一遍遍往页面里写几十 KB 的长串 ----
export const SZ = {}, FR = {};        // FR：小画拼在 fsheet 里各在哪儿
 const URLS = {}, PX = {}, SKIN = new Map(), HEADS = new Map();
// 图鉴和工坊共用战场零件，整车只在入场时拼一次。
export function tankPictures(im,J) {
  for (const [id,L] of Object.entries(J.ui)) {
    for (const pre of ['b_','g_','big_']) {
      const key=pre+id, pieces=(pre==='b_' ? [[key,0,0,0]] : L).map(([n,x,y,flip])=>{
        const [u,v,w,h,a,b]=J.f[n];
        return {x:x-(flip?w-a:a),y:y-b,u,v,w,h,flip};
      });
      const l=Math.min(...pieces.map(p=>p.x)), r=Math.max(...pieces.map(p=>p.x+p.w));
      const t=Math.min(...pieces.map(p=>p.y)), b=Math.max(...pieces.map(p=>p.y+p.h));
      const k=Math.min(1,(pre==='g_'?336:1024)/(r-l)), c=el('canvas');
      c.width=Math.ceil((r-l)*k); c.height=Math.ceil((b-t)*k);
      const g=c.getContext('2d'); g.scale(k,k); g.imageSmoothingQuality='high';
      for(const p of pieces){
        g.save(); g.translate(p.x-l+(p.flip?p.w:0),p.y-t);
        if(p.flip)g.scale(-1,1);
        g.drawImage(im,p.u,p.v,p.w,p.h,0,0,p.w,p.h); g.restore();
      }
      SZ[key]=[c.width,c.height]; URLS[key]=c.toDataURL();
      if(pre!=='big_')readUI(key,URLS[key]);
    }
  }
}
export const AS = new Proxy({}, { get: (_, n) => URLS[n] || '' }), im = (n, c = '', s = '') => `<img class="${c}" src="${imageURL(n)}" alt="" draggable="false" decoding="sync" style="${s}">`;
// 升级用与原金属加号同色的上箭头，空位和装备添加仍用加号。
URLS.c_learn = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
  <defs>
    <linearGradient id="gold" x2=".5" y2="1">
      <stop stop-color="#fff0a7"/><stop offset=".47" stop-color="#edb74c"/><stop offset="1" stop-color="#bc7923"/>
    </linearGradient>
    <path id="arrow" d="M24 2 45 23H32V42H16V23H3Z" stroke-linejoin="round"/>
  </defs>
  <use href="#arrow" y="3" fill="#6e4115" stroke="#482b14" stroke-width="2"/>
  <use href="#arrow" fill="url(#gold)" stroke="#754617" stroke-width="1.6"/>
  <path d="M6 22 24 4 42 22M17 24V40" fill="none" stroke="#ffdd87" stroke-width="2"/>
  <path d="M21 8 11 18M33 22H43L39 18M18 41H31V26" fill="none" stroke="#9e611d" stroke-width="1.6"/>
  <path d="M24 11h2v2h-2zM27 33h2v4h-2zM25 36h2v2h-2zM19 18h2v1h-2zM20 29h1v2h-1zM32 17h2v2h-2z" fill="#75400d" opacity=".55"/>
</svg>`);
const loadI = u => new Promise((r, no) => { const q = new Image(); q.onload = () => r(q); q.onerror = () => no(new Error('无法读取界面图片')); q.src = u; });
// 重画会销毁原节点。保留同地址的读取结果，让新节点可直接同步绘制。
// 浏览器仍能回收像素，隔一阵再用时重新申请解码，不在点击处理里等它。
let desktop = true;
const sources = new Map(), decoded = new WeakMap();
function decodeAgain(img) {
  if (!img?.decode) return;
  const now = performance.now();
  if (now - (decoded.get(img) ?? -Infinity) < 15000) return;
  decoded.set(img, now);
  img.decode().catch(() => decoded.delete(img));
}
function readUI(n, u, decode) {
  let img = sources.get(n);
  if (!img || img.complete && !img.naturalWidth) {
    img = new Image();
    if (!decode) img.fetchPriority = 'low';
    img.src = u;
    sources.set(n, img);
  }
  if (decode) decodeAgain(img);
  return u;
}
function imageURL(n) {
  // 静态页在开机时就搭好了，不能因生成隐藏页的标签而解码所有大背景。
  if (/^((bench|rack|draftb|mapt)(_v)?|sky|bigtag)$/.test(n) || !desktop && /^[bg]_/.test(n)) return AS[n];
  return warm(n);
}
export function warm(n) {
  const u = AS[n];
  if (!u) return '';
  // 工作台只会展示队首。保留最近几件，避免长局把所有大图留下。
  if (n.startsWith('big_')) {
    recent.delete(n);
    recent.add(n);
    if (recent.size > 12) {
      const oldest = recent.values().next().value;
      recent.delete(oldest);
      sources.delete(oldest);
    }
  }
  return readUI(n, u, true);
}
const recent = new Set();
// 开机只等原来的控件。其余图片尽早并行读取，蓝图和枪只解码将要看的部分。
const panelArt = new Set(['board','bez','bezr','bluep','sheetp','pap','bpc','drawer','kraft','tape','tapes','tino','tins','tiny','ting','shelfw','pto','ptb','ptx','sw0','sw1','tabl']);
const forPanel = n => panelArt.has(n) || /^[sci]_/.test(n);
export async function loadKit(url, json, preload = true) {
  desktop = preload;
  const J = await json('art/ui.json'); Object.assign(SZ, J.S); Object.assign(FR, J.F); const pose = Object.keys(J.S).filter(n => n.startsWith('k_') && n !== 'k_dd' && n !== 'k_ny'), L = [...Object.keys(J.S), ...pose.flatMap(n => [n + '_w', n + '_t'])];
  await Promise.all(L.map(async n => {
    const path = `art/ui/${n}.webp`;
    const panel = forPanel(n);
    try {
      URLS[n] = await url(path,panel);
      if (panel) {
        const img = await loadI(URLS[n]);
        await img.decode?.();
        sources.set(n, img);
        decoded.set(img, performance.now());
      } else if (!/^(big|k)_/.test(n)) readUI(n, URLS[n], /^[fz]_/.test(n));
    } catch (error) {
      if (!panel) throw error;
      // 个别非必需图标失败时，保留原地址供浏览器再次请求。
      if (!URLS[n]) URLS[n] = await url(path,false);
      console.warn('界面素材未预载', path, error);
    }
  }));
  const px = async n => { const q = await loadI(URLS[n]), c = el('canvas'); c.width = q.width; c.height = q.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(q, 0, 0); const pixels = x.getImageData(0, 0, c.width, c.height); c.width = 1; return pixels; };
  await Promise.all(pose.map(async n => { const [a, w, t] = await Promise.all([px(n), px(n + '_w'), px(n + '_t')]); PX[n.slice(2)] = { a, w: w.data, t: t.data }; }));
  // 两名老友不走换色流程。即使触屏端跳过预加载，也要先备好裁切头像的原图。
  const friends = ['k_dd', 'k_ny'];
  await Promise.all(friends.map(async n => {
    const img = await loadI(URLS[n]);
    sources.set(n, img);
  }));
  warm('c_learn');
}
// 底图加上这只的毛色（跟 gl.js 里的算法一样），每样姿势每种毛色只算一次
const paint = (t, coat) => { const { a, w, t: T } = PX[t], A = new ImageData(new Uint8ClampedArray(a.data), a.width, a.height), o = A.data, Q = COATS[coat % COATS.length]; for (let p = 0; p < o.length; p += 4) { const al = o[p + 3] / 255; if (!al) continue; const u = T[p] / 255, hi = Math.max(0, 2 * u - 1), lo = Math.max(0, 1 - 2 * u); for (let k = 0; k < 3; k++) { const q = Q[0][k] + (Q[3][k] - Q[0][k]) * hi + (Q[4][k] - Q[0][k]) * lo; o[p + k] = Math.min((o[p + k] / 255 * al + 1.6 * (w[p] * q + w[p + 1] * Q[1][k] + w[p + 2] * Q[2][k]) / 255) * 1.16, al) / al * 255; } } return A; };
// 要读回像素的画布放在内存里画，不然每读一回都要等显卡
const board = (w, h = w) => { const c = el('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return [c, g]; };
// 现算出来的图直接包成位图：压成 webp 一张要十几到五十毫秒，一页几十张就卡住了。up：像素是从下往上排的
const bitmap = (w, h, px, up) => {
  const b = new Uint8Array(122 + px.length), v = new DataView(b.buffer), put = (at, ...a) => a.forEach((n, i) => v.setInt32(at + i * 4, n, true));
  b[0] = 66; b[1] = 77; put(2, b.length); put(10, 122, 108, w, up ? h : -h); v.setUint16(26, 1, true); v.setUint16(28, 32, true);
  put(30, 3, px.length, 2835, 2835, 0, 0, 255, 65280, 16711680, -16777216, 0x73524742); b.set(px, 122);
  return URL.createObjectURL(new Blob([b], { type: 'image/bmp' }));
};
const flat = (g, n) => bitmap(n, n, g.getImageData(0, 0, n, n).data);
// 最近用过的留着。挤掉的晚一会儿再收，刚放上页面的那张可能还没读完
const keep = (m, k, q, n) => {
  m.delete(k); m.set(k, q);
  if (m.size > n) { const [old, v] = m.entries().next().value; m.delete(old); sources.delete(old); sources.delete('head:' + old); for (const u of [v, v.u, v.head]) if (u?.startsWith?.('blob:')) setTimeout(() => URL.revokeObjectURL(u), 2e4); }
  return q;
};
const room = n => Math.max(n, S.rats.length + 24);        // 留几张跟着鼠鼠数走，不然鼠一多就边做边扔
const skin = (t, coat) => { const k = 'body:' + t + coat; let u = SKIN.get(k); if (!u) { const A = paint(t, coat); u = bitmap(A.width, A.height, A.data); } return readUI(k, keep(SKIN, k, u, room(72)), desktop); };
const headOf = (t, coat) => {
  const k = 'head:' + t + coat; let u = HEADS.get(k);
  if (!u) {
    const [, , , , hx, hy, hs] = SZ['k_' + t], [, g] = board(104); let q = sources.get('k_' + t);
    if (PX[t]) { const A = paint(t, coat), [c, x] = board(A.width, A.height); x.putImageData(A, 0, 0); q = c; } else if (!q?.complete || !q.naturalWidth) return AS['k_' + t];
    g.drawImage(q, hx, hy, hs, hs, 0, 0, 104, 104); u = flat(g, 104);
  }
  return readUI(k, keep(HEADS, k, u, 240), true);
};
// ---- 底板是窗口里不被刘海、圆角、底部横条挡住的那一块，按窗口整个缩放：大窗口最窄 1600、最矮 900 单位，宽出来、高出来的都算进 VW、VH ----
// 手机上照这个缩，字只剩六七像素，所以小窗口反过来：先保证一单位有 LOOK 像素（正文十一像素），底板就只有一千来乘五百来单位，页面换成矮屏的排法（small.css）。设置里的界面缩放乘在这上面
// 每一页照 VW、VH（样式里是 --W、--H）自己排，不写死坐标；要按大小重算的页自己带一个 fit()。铺满屏幕的底往四边多铺 --iw --in --ie --is（让出来的宽度）
const LOOK = .69, MIN = [1000, 500], LEAST = [900, 450];
let rim, IX = 0, IY = 0, zoomMax = 1.5; export const zoomTop = () => zoomMax;
// 全屏。手机上顺便锁成横屏（锁不了的浏览器照旧）
export const wide = async () => { await document.documentElement.requestFullscreen(); if (matchMedia('(pointer:coarse)').matches) try { await screen.orientation.lock('landscape'); } catch { /* 不让锁 */ } };
// 四边让多少问浏览器（#rim 的内边距是 env(safe-area-inset-*)）。苹果手机横过来，不管刘海在哪边左右都报一样宽，两边都空一条：看手机往哪边转的，只让刘海那边，另一边留 EDGE 像素躲开屏幕圆角。安卓哪边有孔报哪边，照用
const EDGE = 14, turned = () => { const a = window.orientation ?? screen.orientation?.angle; return a === 90 ? 1 : a === -90 || a === 270 ? -1 : 0; };
const insets = () => { if (!rim) { rim = el('div'); rim.id = 'rim'; document.body.append(rim); new ResizeObserver(() => { if (G) resized(); }).observe(rim); } const s = getComputedStyle(rim); const q = ['Left', 'Top', 'Right', 'Bottom'].map(k => parseFloat(s['padding' + k]) || 0), d = turned(); if (d && q[0] > EDGE && Math.abs(q[0] - q[2]) < 1) q[d > 0 ? 2 : 0] = EDGE; return q; };
export const fit = () => {
  const [l, t, r, b] = insets(), w = Math.max(1, innerWidth - l - r), h = Math.max(1, innerHeight - t - b), auto = Math.max(Math.min(w / 1600, h / 900), Math.min(LOOK, w / MIN[0], h / MIN[1])), top = Math.max(auto, Math.min(w / LEAST[0], h / LEAST[1]));
  zoomMax = clamp(Math.floor(top / auto * 20) / 20, 1, 1.5); K = auto * Math.min(SET.uz, zoomMax); VW = w / K; VH = h / K; IX = l; IY = t;
  const Y = st.style; Y.setProperty('--W', VW + 'px'); Y.setProperty('--H', VH + 'px'); [['--iw', l], ['--in', t], ['--ie', r], ['--is', b]].forEach(([k, v]) => Y.setProperty(k, v / K + 'px')); Y.left = l + 'px'; Y.top = t + 'px'; Y.transform = `scale(${K})`; const B = document.body.style; B.setProperty('--k', K); B.setProperty('--sr', r + 'px'); B.setProperty('--sn', t + 'px');
  LO = VH < 820; st.classList.toggle('lo', LO); st.classList.toggle('na', VW < 1500);
  for (const k in PG) PG[k].fit?.();
};
const resized = () => {
  fit();
  if (!G) return;
  hintOff();
  for (const e of $$('.flyer', st)) e.getAnimations().forEach(a => a.finish());
  PG[cur]?.sized?.();
  DG?.position?.();
  // 场景镜头要到下一帧 view() 才更新，留给 hudTick 在投影完成后定位。
  bdView = null;
};
export const pt = e => { const r = st.getBoundingClientRect(); return [(e.clientX - r.left) / K, (e.clientY - r.top) / K]; }, rc = e => { const a = e.getBoundingClientRect(), r = st.getBoundingClientRect(); return { x: (a.left - r.left) / K, y: (a.top - r.top) / K, w: a.width / K, h: a.height / K }; };
// 场景里的一点落在舞台的哪儿
export const toSt = (a, b) => [(a - IX) / K, (b - IY) / K], scr = (x, y) => toSt(...G.toScreen(x, y));
export const bgx = n => `<div class="bgx">${im(n, 'w')}</div>`;        // 铺满屏幕的底：桌面、墙，上头不带东西，按窗口的高缩放
// ---- 材料 ----
export const PIC = { meat: 'f_meat', spice: 'f_spice', fish: 'f_fish', cheese: 'f_cheese', core: 'i_core',
  wood: 'i_wood', food: 'i_food', part: 'i_part', ammo: 'i_ammo', shell: 'i_shell', med: 'i_med', seed: 'i_seeds',
  fuel: 'i_fuel', book: 'i_book', build: 'i_brick', steel: 'i_steel' }, GN = { ...RES, meat: '罐头肉', spice: '调料', fish: '熏鱼', cheese: '奶酪', core: '钢芯弹' };
export const have = k => Math.floor(S.amountOf(k) + 1e-6), num = v => v >= 1e5 ? fmt(v) : Math.round(v).toLocaleString();
// 仓库快满时可能只收得下零头。过滤空项和浮点误差，保留实际入库量。
export const rewardEntries = items => (Array.isArray(items) ? items : Object.entries(items || {})).filter(([, n]) => n > 1e-8);
export const rewardQty = (n, sign = '×') => n < .005 ? '不足 0.01' : sign + (n >= 1e5 ? fmt(n) : Number(n.toFixed(2)).toLocaleString());
export const rewardText = items => rewardEntries(items).filter(([k]) => GN[k]).map(([k, n]) => k === 'core' ? `${GN[k]} ${n} 夜` : `${GN[k]} ${rewardQty(n, '+')}`).join('　');
const WHENCE = { meat: '来源：探索、交易', spice: '来源：探索、交易', fish: '来源：交易', cheese: '来源：交易', core: '来源：交易',
  wood: '来源：伐木、探索', food: '来源：伙房、探索', part: '来源：击杀丧尸、探索', ammo: '来源：工坊、探索', shell: '来源：工坊、探索',
  med: '来源：探索', seed: '来源：探索', book: '来源：探索', fuel: '来源：探索', build: '来源：探索', steel: `来源：${{ mill: '铲渣', port: '拆船', dam: '拆旧闸门' }[MAPID] || '后勤'}、探索、交易` };
const WHITHER = { meat: '用途：做菜', spice: '用途：做菜', fish: '用途：做菜', cheese: '用途：做菜', core: '用途：步枪和机枪多穿一只，每夜自动使用',
  wood: '用途：建造、制造', food: '用途：伙食、探索补给', part: '用途：制造、维修、升级建筑', ammo: '用途：所有枪械（手枪除外）、探索补给', shell: '用途：防空炮、火炮、支援',
  med: '用途：治疗、探索补给', seed: '用途：播种，产量 +15%', book: '用途：研究高级项目', fuel: '用途：卡车、燃烧桶、飞机支援', build: '用途：升级建筑、重武器', steel: '用途：升级城墙、制造炮塔和特种武器' };
// 弹药：墙上这些武器打一夜用多少、够打几夜。食物：在家的鼠鼠一天做多少、吃多少，现有成菜和干粮够吃几天
export const eatTx = () => { const v = S.eatN(); return v % 1 > .05 && v < 100 ? v.toFixed(1) : num(v); };
const useN = k => { if (k === 'food') {
  const v = S.eatN(), n = S.amountOf(k) / v;
  return row('成菜', +S.dishSum.toFixed(1)) + row('干粮', +S.res.food.toFixed(1)) + row('食材', +S.larSum.toFixed(1)) +
    (v > 0 ? row('预计制作', '+' + +S.cookPlan().n.toFixed(1)) + row('每日消耗', '−' + eatTx()) + row('现有熟食', n < 1 ? '不足 1 天' : `约 ${Math.floor(n + 1e-6)} 天`) : '');
} if (k !== 'ammo' && k !== 'shell') return ''; const v = S.supplyNeed()[k], n = v > 0 ? S.res[k] / v : 0; return v > 0 ? row('每夜消耗', '约 ' + num(Math.max(1, v))) + row('可用', n < 1 ? '不足 1 夜' : n > 99 ? '99 夜以上' : `约 ${Math.floor(n)} 夜`) + (k === 'ammo' && S.core ? row('钢芯弹', `可用 ${S.core} 夜`) : '') : ''; };
export const lackOf = co => Object.entries(co).find(([k, v]) => S.amountOf(k) < v), costs = co => Object.entries(co).map(([k, v]) => `<span class="${S.amountOf(k) < v ? 'no' : ''}" data-t="res:${k}">${im(PIC[k])}<b class="n">${num(v)}</b></span>`).join(''), resBar = L => `<div class="res">${L.map(k => `<span data-t="res:${k}" data-s="b">${im(PIC[k])}<b class="n" data-r="${k}">${num(have(k))}</b></span>`).join('')}</div>`;
export const lackTx = co => { const q = lackOf(co); return q && S.capLack(co) ? '仓库容量不足，需要升级仓库' : q ? `${GN[q[0]]}不足，还差 ${num(Math.ceil(q[1] - S.amountOf(q[0])))}` : ''; };
export const tim = s => !isFinite(s) ? '—' : s >= 3600 ? `${Math.floor(s / 3600)} 小时${s % 3600 >= 60 ? ' ' + Math.floor(s % 3600 / 60) + ' 分' : ''}` : s >= 60 ? `${Math.floor(s / 60)} 分${s < 600 && Math.floor(s % 60) ? ' ' + Math.floor(s % 60) + ' 秒' : ''}` : Math.max(1, Math.ceil(s)) + ' 秒';
// ---- 鼠鼠：各页都用名册上的 id（-1 是塔顶那只） ----
export const ME = -1, R = i => S.ratOf(+i) || S.visitor(+i), NM = i => R(i)?.n || '', gidOf = i => S.gid(R(i)), sidOf = i => S.sid(R(i)), lvOf = (i, k) => S.lvOf(R(i), k), area = r => r.me ? '墙上' : r.hurt ? '养伤' : r.out ? '小队' : r.at === '休息' ? '休息' : SEAT[r.at][0], where = r => r.me ? '塔顶' : r.hurt ? '养伤' : r.out ? '外出' : r.rt ? '重学技能' : r.at === '休息' && r.bk ? '换班休息' : r.at === '工坊' && S.kin('shop').length > 1 ? siteName(S.siteAt(r)) : r.at;
export const forWho = r => r.sub && S.ratOf(r.sub)?.n || '';        // 在替哪只受伤的站岗
export const heavyAt = r => heavy(S.gid(r)), can1 = r => r && !r.hurt && !r.out && !r.rt, NEED = id => [CL[clsOf(id)].job, needLv(id)], sideJob = r => heavy(S.gid(r));
const AP = { 工坊: 'tool', 工地: 'ham', 林地: 'wood', 研究所: 'read', 训练场: 'teach', 菜地: 'farm', 伙房: 'cook' };
export const poseOf = r => { if (r.core) return r.core; if (r.hurt) return 'nap'; if (AP[r.at]) return AP[r.at]; if (r.at === '医务室') return r.lv > 4 ? 'doc' : 'nurse'; return 'idle'; };        // 手里有枪的不走这儿，见 still
export const picOf = g => 'g_' + (g && g !== 'c96' ? g : 'c96'), slotOf = (i, g) => sideJob(R(i)) && !heavy(g) ? 1 : 0;
const portrait = r => { const t = poseOf(r); return t === 'dd' || t === 'ny' ? warm('k_' + t) : skin(t, r.coat); };
// 手里拿着轻武器的（干活、养伤、空手歇着的不算）：直接拍骨骼那只，枪、头盔、毛色跟墙上的一模一样，不另存图
const held = r => { if (!r || r.hurt || !r.me && (AP[r.at] || r.at === '医务室' || r.at === '休息' && !r.gun)) return ''; const g = S.gid(r); return heavy(g) ? '' : g; };
const STILL = new Map(), shots = new Map(), none = new Set(), UNIT = 2.6;        // 一画笔单位在界面上是 2.6
const stillOf = (r, gun) => { const who = r.me ? 'y' : r.core || 'x', coat = r.core ? 0 : Math.max(0, r.coat || 0); return { who, coat, key: `still:${who}${coat}:${gun}` }; };
// soft：后台备着用的，没拍好给 0，不等
function still(r, soft) {
  const gun = held(r); if (!gun || !G.still) return null;
  const { who, coat, key } = stillOf(r, gun); if (none.has(key)) return null;
  let q = STILL.get(key);
  if (!q) {
    let p = shots.get(key);
    if (!p) {
      const d = clamp(UNIT * 1.1 * K * (devicePixelRatio || 1), 2, 3.4); p = G.still({ who, coat, gun }, d, soft); if (!p) { none.add(key); return null; }
      p.d = d; if (soft) { shots.set(key, p); return 0; }
    }
    const px = p.px.call ? p.px(!soft) : p.px; if (!px) return 0; shots.delete(key);
    const { w, h, d } = p; let top = -1, sx = 0, sn = 0;        // 顺便找最高那点（耳朵、帽子），头像从那儿往下裁
    for (let y = 0; y < h; y++) for (let x = 0, i = (h - 1 - y) * w * 4; x < w; x++, i += 4) {
      const A = px[i + 3]; if (!A) continue;
      if (A < 255) { const m = 255 / A; px[i] = Math.min(255, px[i] * m); px[i + 1] = Math.min(255, px[i + 1] * m); px[i + 2] = Math.min(255, px[i + 2] * m); }
      if (A > 90) { if (top < 0) top = y; if (y < top + 13 * d) { sx += x; sn++; } }
    }
    const n = Math.round(62 * d), hx = Math.round(sx / sn - 24 * d), hy = Math.round(top - 4 * d), cut = new ImageData(n, n), [c, x_] = board(n), [, g] = board(104);
    for (let y = Math.max(0, -hy); y < n && hy + y < h; y++) { const x0 = Math.max(0, -hx), x1 = Math.min(n, w - hx), at = (h - 1 - hy - y) * w + hx; cut.data.set(px.subarray((at + x0) * 4, (at + x1) * 4), (y * n + x0) * 4); }
    x_.putImageData(cut, 0, 0); g.drawImage(c, 0, 0, 104, 104);
    q = { u: bitmap(w, h, px, 1), head: flat(g, 104), w: w / d * UNIT, h: h / d * UNIT, ox: p.ox / d * UNIT, oy: p.oy / d * UNIT };
  }
  keep(STILL, key, q, room(72)); readUI(key, q.u, desktop); readUI('head:' + key, q.head, true); return q;
}
// i：编号，或者就是那只鼠（失踪的不在名册里，按编号找不到）
export const headUrl = i => { const r = i?.coat === undefined ? R(i) : i; return !r ? '' : r.me ? warm('hy') : still(r)?.head || headOf(poseOf(r), r.coat); };
export const face = (i, c = '', attrs = '') => { const r = i?.coat === undefined ? R(i) : i; if (!r) return ''; return `<span class="fc ${c}" ${attrs}><img src="${headUrl(r)}" decoding="sync" alt="" draggable="false"></span>`; };
// 头像、立绘不等打开页面才做：加载画面里先做完，之后谁换了枪、换了岗，后台补那一只（tend）。做好的每回都往后挪，挤掉的只会是没人用的。
// ms：这一回最多做多久；都备好了返回 true
export function prepLooks(ms, soft) {
  const t0 = performance.now();
  for (const r of [S.me, ...S.rats, ...S.guests, ...S.lostL.map(q => q.r)]) {
    if (!r) continue; const gun = held(r), k = gun && G.still ? stillOf(r, gun).key : '';
    if (k && !none.has(k)) {
      const q = STILL.get(k), wait = shots.has(k); if (q) { STILL.delete(k); STILL.set(k, q); continue; }
      if (still(r, soft) === 0 && wait) continue;
    } else {
      if (r.me) continue; const t = poseOf(r), b = 'body:' + t + r.coat, u = SKIN.get(b), bald = !HEADS.has('head:' + t + r.coat);
      if (bald) headOf(t, r.coat);
      if (u) { SKIN.delete(b); SKIN.set(b, u); } else if (!r.core && !(soft && bald)) skin(t, r.coat);
      if (!bald && (u || r.core)) continue;
    }
    if (performance.now() - t0 >= ms) return false;
  }
  return true;
}
// 整只：k 多大，脚踩在 (x, y)；bottom 从下往上量
export const bodyOf = (i, k, x, y, c = '', bottom) => { const r = R(i), p = still(r); let u, z = k, q; if (p) { u = p.u; q = [p.w, p.h, p.ox, p.oy]; } else { q = SZ['k_' + poseOf(r)]; u = portrait(r); z = k / .8; } const [w, h, ox, oy] = q; return `<img class="${c}" src="${u}" alt="" draggable="false" decoding="sync" style="width:${w * z}px;left:${x - ox * z}px;${bottom ? `bottom:${y - (h - oy) * z}px` : `top:${y - oy * z}px`}">`; }, tallOf = r => still(r)?.h ?? SZ['k_' + poseOf(r)][3] / .8;
// 旁边单画一件家伙的：拿重武器的，还有在干活、枪没在手上的点点和奶油
export const byGun = r => heavy(S.gid(r)) || r.core && r.gun && !held(r);
// 体力只管挨打和守夜，后勤用不上，不在墙上就不列（生命值上限都是 100，不随体力涨）
export const attOf = r => { const [a, b, c] = S.att(r), w = WAR.has(r.job) || !r.job, L = w ? [['精准', a, 4, '命中率、爆头率'], ['换弹', b, 4, '换弹、换目标的速度']] : [[({ 侦察: '眼力', 工匠: '手艺', 研究: '学识', 医疗: '医术', 烹饪: '厨艺', 种植: '农艺', 伐木: '力气' })[r.job] || '手艺', a, 4, r.job === '工匠' ? '出高品质武器的概率' : '工作效果'], ['速度', b, 4, '工作速度']]; if (w || S.onWall(r)) L.push(['体力', c, 3, S.tiredOn && !r.me ? '受到的伤害减少、守夜精力消耗减少' : '受到的伤害减少']); return L; };
// 状态：会用掉、会回满的，用百分比的条；跟上面的属性（只有数字，升级才涨）分开放
// 三角标在需求格下方，缺口画红斜线，富余部分填绿。
export const moraleGrid = (value, target) => {
  const got = Math.round(value), need = Math.round(target);
  const cells = Array.from({ length: MOR_CAP }, (_, i) => {
    const c = i < got ? i < need ? 'met' : 'extra' : i < need ? 'missing' : '';
    return `<u class="${c}${i + 1 === need ? ' mark' : ''}"></u>`;
  });
  return `<em class="mor-grid" role="img" aria-label="已有${got}格，需要${need}格">${cells.join('')}</em>`;
};
export const moraleOverview = () => {
  const m = S.moraleStats;
  const low = m.low ? S.rats.filter(r => !r.out && moraleGap(r) < 0)
    .sort((a, b) => moraleGap(a) - moraleGap(b)).slice(0, 4)
    .map(r => '|' + r.n + '：差 ' + -moraleGap(r) + ' 格').join('') : '';
  const tip = m.count ? `在营鼠鼠 ${m.count} 只|平均士气：${+m.value.toFixed(1)} 格|平均需求：${+m.need.toFixed(1)} 格|未达标：${m.low} 只|刚好达标：${m.count - m.low - m.high} 只|超出需求：${m.high} 只${low}|小三角标出平均需求，效果按每只鼠单独计算` : '暂无在营鼠鼠';
  return `<span class="mor-summary" data-t="txt:${tip}" data-s="b">平均士气${moraleGrid(m.value, m.need)}${m.low ? `<strong>${m.low} 只不足</strong>` : ''}</span>`;
};
export const moraleTip = r => {
  const m = moraleOf(r), meal = r.meal, need = moraleNeed(r);
  const pct = v => (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
  const lines = [`士气${m.name}`, `已有：${r.mor} 格`, `${r.lv ? '主职 ' + r.lv + ' 级' : '新手'}需求：${need} 格`];
  if (meal) {
    lines.push('上餐：' + mealText(r), '伙食：+' + meal.points + ' 格');
    for (const [k, v] of Object.entries(meal.camp)) lines.push(k + '：' + (v > 0 ? '+' : '') + v + ' 格');
    if (meal.full < .999) lines.push('未吃饱，上限：' + Math.floor(need * meal.full) + ' 格');
    if (meal.full >= .999 && meal.points + Object.values(meal.camp).reduce((a, n) => a + n, 0) > MOR_CAP) lines.push('士气上限：' + MOR_CAP + ' 格');
    if (meal.lost) lines.push('失守：−' + meal.lost + ' 格');
    if (meal.injuries) lines.push('伤员：−' + meal.injuries + ' 格');
  } else lines.push('首次用餐前按达标计算');
  lines.push('射速、换弹、工作：' + pct(m.speed), '白天精力恢复：' + pct(m.recovery - 1), '小三角标出需求，红斜线表示不足，绿格表示富余');
  return lines.join('|');
};
export const vitOf = r => [['生命值', Math.ceil(S.hpOf(r)), 'hp', '受到攻击时减少，归零后受伤', '每天恢复'], ...(S.tiredOn && !r.me ? [['精力', Math.round(r.en), 'en', r.out ? '外出探索中' : `白天预计恢复 +${Math.round(S.dayRecovery(r))} 点`, '缺餐、库存不足或低士气会减慢恢复|低于 30%：疲劳']] : [])];
export const QC = ['#8f8878', '#d9cfae', '#7fa06a', '#5d9cc0', '#e2a03c'];
// ---- 悬停信息：谁身上写了 data-t，移上去就出一块铁牌 ----
export const row = (a, b) => `<p class="r"><span>${a}</span><b>${b}</b></p>`;
export const pmTx = (g, k) => { const v = S.perMin(g, k); return v >= 1 ? `|每分钟杀伤：约 ${num(Math.round(v))} 只` : ''; };
export const pmRow = (g, k) => { const v = S.perMin(g, k); return v >= 1 ? row('每分钟杀伤', `约 ${num(Math.round(v))} 只`) : ''; };
import { tankNear } from './arms/tank.js';
import { RK as tankScale } from './base.js';
export function bandH(id, am = 0, K) {
  const G = GUN[id], A = G?.ammo[am];
  if (A?.lum) return row('用途', '照明');
  const bands = G ? rangeBands(S, G, A, K) : Array(3).fill({ start: 0, end: 1, power: 1 });
  if(G?.cl==='tank'||G?.line==='laser'||G?.line==='depth'){
    const near=G.line==='depth'?58:tankNear(G,S.wallH,tankScale);
    bands.forEach((b,i)=>b.start=clamp(near*3/S.spawnX-i,0,1));
  }
  const bars = bands.map(({ start, end, power }, i) => {
    const tag = '近中远'[i], off = end <= start;
    const text = off ? '不可达' : start > 0 || end < 1 ? '部分可达' : '可达';
    return `<u aria-label="${tag}程${text}" style="--from:${start * 100}%;--to:${(1 - end) * 100}%;--power:${.25 + .75 * power}"></u>`;
  });
  return `<div class="r rg_"><span>${G && heavy(id) ? '对地射程' : '射程'}</span>${bars.join('')}</div>`;
}
const gunHead = (g, owner) => { const r = owner && S.gid(owner) === g ? owner : null, d = GUN[g] || SUP[g]; return `<h5>${d.name}<small>${d.year || ''}</small></h5>${d.cal ? row('口径', d.cal) : ''}${d.rate ? row('射速', d.rate) : ''}${d.feed ? row('供弹', d.feed) : ''}${GUN[g] ? bandH(g, r ? S.bestAm(r) : 0, r ? S.kOf(r, g) : null) : ''}${SUP[g]?row('支援',SUP[g].desc):pmRow(g)}`; };
export const TIPS = {
  txt: a => { const [t, ...L] = a.split('|'); return (t ? `<h5>${t}</h5>` : '') + L.map(l => l.includes('：') && l.length < 26 ? row(...l.split('：')) : `<p>${l}</p>`).join(''); },
  res: k => {
    if (k === 'core') return `<h5>${GN[k]}</h5>${row('库存', `${S.core} 夜`)}<p>${WHENCE[k]}</p><p>${WHITHER[k]}</p>`;
    const ingredient = ['meat', 'spice', 'fish', 'cheese'].includes(k);
    const stock = ingredient ? +(S.larder[k] || 0).toFixed(2) : num(have(k));
    return `<h5>${GN[k]}</h5>${row('库存', stock + ' / ' + num(ingredient ? S.larCap : S.capR(k)))}`
      + (k === 'wood' && S.woodSpd ? row('每分钟', '+' + (S.woodSpd * 60).toFixed(1)) : '')
      + (G.inY?.[k] >= 1 ? row('昨日收入', '+' + num(G.inY[k])) : '')
      + useN(k) + `<p>${WHENCE[k]}</p><p>${WHITHER[k]}</p>`;
  },
  gun: (g, x) => { if (hid(g)) return rareTip(g); const A = GUN[g], n = S.ownN(g), H = heatOf(g), [k, l] = NEED(g); return gunHead(g) + (ONLY[g] ? row('地图专属', MAPS[ONLY[g]].n) : '') + (S.gunK[g] ? row('已击杀', num(S.gunK[g])) : '') + (k && l ? row('等级要求', `${k} ${l} 级`) : '') + (g !== 'c96' && x !== '0' && n ? row('已拥有', n) + (clsOf(g) === 'sup' ? '' : row('已装备', S.inv.filter(q => q.g === g && S.holder(q.u)).length)) : '') + (H ? row('过热', `连续射击 ${H[0]} 秒`) + row('冷却', `${H[1]} 秒（${H[2]}）`) : '') + (A?.note || SUP[g]?.note ? `<p>${A?.note || SUP[g].note}</p>` : ''); },
  it: u => { const q = S.itm(+u); if (!q) return ''; const h = S.holder(q.u); return gunHead(q.g, h) + row('品质', `<u class="q${q.q}">${QN[q.q]}</u>`) + row('耐久', q.hp > 0 ? `${Math.ceil(q.hp)} / 100` : '损坏') + (q.by ? row('制造', q.by) : '') + (q.sp ? row('特点', SPN[q.sp]) : '') + (q.sc && q.sp !== 'scope' ? row(q.sp ? '' : '特点', SPN.scope) : '') + (h ? row('使用者', h.n) : ''); },
  rat: i => { const r = R(i); if (!r) return ''; const g = S.gid(r); return `<h5>${r.n}<small>${S.visitor(r.id) ? '访客' : where(r)}</small></h5>${r.me ? '' : row(gradeText(r), gradeEffect(r))}${forWho(r) ? row('顶替', forWho(r) + '，恢复后换回') : ''}${r.hurt && SEAT[r.bk]?.[0] === '墙上' && !r.sub ? row('恢复后', '返回' + r.bk) : ''}${r.job ? row(r.job, r.lv + ' 级') : row('等级', '新手')}${r.job2 ? row(r.job2, r.lv2 + ' 级') : ''}${row('武器', nameOf(g))}${heavy(g) ? row('随身武器', nameOf(S.sid(r))) : ''}<h6>属性</h6>${attOf(r).map(a => row(a[0], a[1])).join('')}<h6>状态</h6>${vitOf(r).map(a => `<p class="r vt ${a[2]} ${a[1] < 30 ? 'low' : ''}"><span>${a[0]}</span><i style="--p:${a[1]}%"></i><b>${a[1]}%</b></p>`).join('')}${r.me ? '' : row('士气', moraleGrid(r.mor, moraleNeed(r))) + row('上餐', shortMeal(r))}${S.tired(r) ? '<p class="w">疲劳：射速、工作速度 −15%</p>' : ''}${r.hurt ? `<p class="w">${r.sev ? '重伤' : '受伤'}：${S.restN(r)} 夜后恢复</p>` : ''}${S.canLearn(r) ? '<p class="u">可学习技能</p>' : ''}`; },
  sk: n => { const [j, t, k] = n.split(','), q = SKD[j + '.' + t]; return `<h5>${t}<small>${STN[k] || ''}</small></h5><p>${q ? q.d : ''}</p>${q?.k.cd ? row('冷却', q.k.cd + ' 秒') : ''}`; },
  job: q => { const [k, site] = q.split('@'), J = SEAT[k]; return `<h5>${site ? siteName(site) : k}</h5><p>${J[4]}</p>${J[1] ? row('适合', J[1]) : ''}${k === '休息' ? '' : row('岗位', site ? `${S.siteStaff(k, site).length} / ${S.siteCap(site)}` : `${S.staff(k).length} / ${S.seatCap(k)}`)}`; },
  wx: n => { const w = S.wxOf(+n), W = WX[w]; return `<h5 class="wxTitle">${+n === S.night ? '今天' : '明天'}　${W.n}<small>${SEASON[seasonOf(+n)].n}季</small></h5>${W.fx.map(q => row(...q)).join('')}`; } };
export const SPN = { barrel: '精选枪管，精准 +6%', scope: '瞄准镜，精准 +8%', rust: '发蓝处理，耐久下降 −30%', light: '减重，换弹速度 +10%' };
let hint, hT, hO, hE = null, hold = null;
// 只跟踪正在看的那一张卡。内容不变时保留节点，避免反复排版和重启动画。
let activeHint, hintHTML, hintW, hintH, hintClock;
function drawHint() {
  const data = activeHint();
  if (!data?.h) return hintOff();
  const {r,h,side} = data;
  if (hintHTML !== h) {
    patch(hint, hintHTML = h);
    hintW = hint.offsetWidth;
    hintH = hint.offsetHeight;
    // 提示不接收鼠标事件，极长的内容整张缩小，不能靠滚动显示。
    const z = Math.min(1, (VH - 20) / hintH);
    hint.style.scale = z < 1 ? z : '';
    hintW *= z;
    hintH *= z;
  }
  const w = hintW, q = hintH, L = 10, W = VW - 10, T = 10, B = VH - 10; let x = r.x + r.w / 2 - w / 2, y = r.y - q - 10; if (side === 'r') { x = r.x + r.w + 12; y = r.y + r.h / 2 - q / 2; if (x + w > W) x = r.x - w - 12; } else if (side === 'l') { x = r.x - w - 12; y = r.y + r.h / 2 - q / 2; if (x < L) x = r.x + r.w + 12; } else if (y < T || side === 'b') { y = r.y + r.h + 10; if (y + q > B) y = r.y - q - 10; } hint.style.left = clamp(x, L, W - w) + 'px'; hint.style.top = clamp(y, T, B - q) + 'px'; hint.classList.add('on');
}
export function hintAt(read) {
  activeHint = read;
  hintClock = .12;
  drawHint();
}
export function hudTick(dt) {
  if (activeHint && (hintClock -= dt) <= 0) {
    hintClock = .12;
    drawHint();
  }
  if (bdOn()) {
    $('.upb',bd)?.update?.();
    const {left, bottom, u} = G.cam;
    if (!bdView || left !== bdView.left || bottom !== bdView.bottom || u !== bdView.u) positionBoard();
  }
}
export const hintOff = () => { activeHint = null; hintHTML = null; clearTimeout(hT); clearTimeout(hO); hE = null; hint.classList.remove('on'); };
// 说明写在 data-t 上：“哪一种:内容”。没有说明的东西不留空的 data-t，用 setTip 写就不会错；鼠标停着的时候东西没了、换了，当作没有说明
export const setTip = (e, t) => { if (!t) delete e.dataset.t; else if (e.dataset.t !== t) e.dataset.t = t; };
// 地图专属武器的小徽章：钢厂的红烟囱、盐角港的锚、白水坝的水坝。悬停显示据点名
const BADGE = {
  mill: '<path d="M4 20V12.500l5 2.800v-2.800l4 2.300L14 5h3.500l1.500 15z"/><path class="l" d="M15.500 2.600q2.600-1.600 5 .3"/>',
  port: '<path class="l" d="M12 7.600V20M8 11h8M4.600 13.500Q5.500 20 12 20t7.400-6.500"/><path d="M2.800 15.600l1.300-4.200 3.300 2.900zM21.200 15.600l-1.300-4.200-3.300 2.900z"/><circle class="l" cx="12" cy="5.300" r="2.200"/>',
  dam: '<path d="M2.500 5h19v2.600H20L17.800 16H6.200L4 7.600H2.500z"/><path class="c" d="M9 8.600l.7 6.400M12 8.600V15M15 8.600l-.7 6.400"/><path class="l" d="M3.500 19.600q2.100-1.800 4.200 0t4.300 0 4.300 0 4.200 0"/>',
};
// 稀有的没到手之前只有一个问号，写在哪儿翻得到（2027-01-01 她：“给他默认问号, 不显示是什么东西, 只说一个获取地点”）
export const hid = id => RARES.has(id) && !S.seen1(id), hidName = '？？？', hidPic = '<svg class="qm" viewBox="0 0 60 60"><path d="M19 22q1-13 12-13q12 1 11 13q-1 7-8 10q-4 2-4 8"/><path d="M30 50v.1"/></svg>';
export const rareWhere = id => { const q = rareSpot(id); return (q.here ? '' : MAPS[q.m].n + '　') + q.n; };
const rareTip = id => { const q = rareSpot(id); return `<h5>${hidName}<small>稀有武器</small></h5>` + row('获取地点', rareWhere(id)) + (q.here && !(S.kn[q.pl] > 0) ? '<p class="dim">未发现</p>' : ''); };
export const badge = id => { const m = ONLY[id]; return m ? `<i class="own_ ${m}" data-t="txt:${MAPS[m].n}|地图专属"><svg viewBox="0 0 24 24">${BADGE[m]}</svg></i>` : ''; };
export const tipOf = e => { const t = e.dataset.t || '', i = t.indexOf(':'), f = TIPS[t.slice(0, Math.max(i, 0))]; if (!f) return ''; const a = t.slice(i + 1); return f(...(t.startsWith('gun:') ? a.split(',') : [a])); };
// 提示框挨着哪一块：外壳没有大小的（小队头像只有里面两小块能点）按里头看得见的合起来量，都看不见就不出提示，免得跑到左上角
const spot = e => { const a = rc(e); if (a.w > 0 && a.h > 0) return a; const L = [...e.querySelectorAll('*')].map(rc).filter(q => q.w > 0 && q.h > 0); if (!L.length) return null; const x = Math.min(...L.map(q => q.x)), y = Math.min(...L.map(q => q.y)); return { x, y, w: Math.max(...L.map(q => q.x + q.w)) - x, h: Math.max(...L.map(q => q.y + q.h)) - y }; };
const tipFor = t => { const r = t?.isConnected && spot(t); return r && { r, h: tipOf(t), side: t.dataset.s }; };
const over = e => { const t = e.target.closest && e.target.closest('[data-t]'); clearTimeout(hO); if (t === hE) return; if (document.body.classList.contains('dragging')) return hintOff(); if (!t) { if (hE) hO = setTimeout(hintOff, 90); return; } clearTimeout(hT); activeHint = null; hE = t; hT = setTimeout(() => hintAt(() => t === hE && tipFor(t)), hint.classList.contains('on') ? 30 : 130); };
// ---- 弹出来的都一样：点外面就收 ----
export const POP = [], pop = (e, close, keep) => POP.push([e, close, keep]);
let toastT; export const toast = t => { if (G?.firing) return; const e = $('.toast'); e.innerHTML = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); };
// ---- 飞过去的小动画 ----
export const fly = (html, a, b, ms = 380, z = 60) => new Promise(ok => { const g = el('div', 'flyer', html); g.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;z-index:${z}`; st.append(g); const n = g.animate([{ transform: 'none' }, { transform: `translate(${b.x + b.w / 2 - a.x - a.w / 2}px,${b.y + b.h / 2 - a.y - a.h / 2}px) scale(${Math.min(b.w / a.w, b.h / a.h)})` }], { duration: ms, easing: 'cubic-bezier(.35,.05,.2,1)', fill: 'forwards' }); let d = 0; const end = () => { if (!d) { d = 1; g.remove(); ok(); } }; n.onfinish = end; setTimeout(end, ms + 160); });
export const shakeE = b => { b.getAnimations().forEach(q => q.cancel()); b.animate([0, -5, 4, -3, 0].map(x => ({ translate: `${x}px 0` })), 240); snd.no?.(); };
// ---- 页和左边那条 ----
export const PG = {}, page = (id, h, hud) => { const e = el('section', 'pg' + (hud ? ' hud' : ''), h); e.id = 'p-' + id; $('#pages').append(e); return PG[id] = { e, hud }; }, hooks = [];
export let cur = '';
export const DOCK = [['rats', '鼠鼠', 'i_tags'], ['shop', '工坊', 'i_vise'], ['lab', '研究', 'i_roll'], ['map', '探索', 'i_comp'], ['camp', '营地', 'i_camp']];
// 哪几页开了：跟着小阶段一样一样来
export const dockOn = k => k === 'camp' || k === 'rats' && S.rats.length > 0 || k === 'shop' && (S.bLv('shop') || S.inv.length || S.upOf('shop')) || k === 'lab' && (S.bLv('lab') || S.upOf('lab')) || k === 'map' && S.sqMax > 0;
// 城墙和营地是同一层的两个画面，昼夜都能来回；从哪边点进别的页，返回就回哪边
let base = ''; export const wallOf = () => S.phase === 'day' ? 'day' : 'night', homeOf = () => base === 'camp' ? 'camp' : wallOf(); let veil, pkr, rail;
function syncDock() {
  for (const e of $$('.rail button[data-p],.dock button[data-p]',st)) e.classList.toggle('off_',!dockOn(e.dataset.p));
}
hooks.push(syncDock);
// sky：天亮、天黑自己换过去的，不是玩家点的，开着的菜单、图鉴、小窗都留着
export const go = (id, sky) => { if (!sky || !menuOn()) hintOff(); if (cur === id) return; preparePage(id); const a = PG[cur], b = PG[id]; if (a) { if (!b.hud || id === 'camp' || cur === 'camp') cue('page', b.hud ? 'camp' : id); else if (!a.hud) cue('shut'); } if (a && !(a.hud && b.hud)) veil.animate([{ opacity: .5 }, { opacity: 0 }], { duration: 190, easing: 'ease-out' }); if (a) { a.e.classList.remove('on'); a.out && safe('页面', () => a.out(sky)); } cur = id; if (id==='shop' && GUN.panther)tankRack(b.e); if (b.hud) base = id === 'camp' ? id : ''; G.pageT = performance.now(); b.e.classList.add('on'); document.body.dataset.pg = id; b.in && safe('页面', () => b.in()); const sub = DOCK.some(d => d[0] === id); rail.classList.toggle('on', sub); rail.classList.toggle('cp', id === 'camp'); $$('button[data-p]', rail).forEach(e => { e.classList.toggle('on', e.dataset.p === id); }); syncDock(); if (!sky) menu(0); };
const mask = () => { const on = pkr.classList.contains('on') || $('.menu').classList.contains('on'); $('.mask').classList.toggle('on', on); document.body.classList.toggle('dim_', on); };
export const pk = on => { if (!on !== !pkr.classList.contains('on')) cue(on ? 'click' : 'shut'); if (on) pkr.scrollTo(0, 0); pkr.classList.toggle('on', !!on); mask(); }, menu = on => { if (!on !== !menuOn()) cue(on ? 'click' : 'shut'); $('.menu').classList.toggle('on', !!on); if (on) PG.menu_?.(); if (!on) pkr.classList.remove('on'); mask(); }, menuOn = () => pkr.classList.contains('on') || $('.menu').classList.contains('on');
export const wxPic = k => { const dk = k === 'storm' || k === 'bolt', cl = (y, a, b) => `<g transform="translate(0 ${y})"><path d="M13 29a8 8 0 0 1 1-16 11.500 11.500 0 0 1 21.500-2.500A9.500 9.500 0 0 1 41 29z" fill="url(#wc${k})"/><path d="M13 29a8 8 0 0 1-6-4c6 2 28 2 41-1a9.500 9.500 0 0 1-7 5z" fill="${b}" opacity=".55"/><path d="M16 14.500a9.500 9.500 0 0 1 17-3" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity="${a}"/></g>`, drop = (n, v) => `<g class="wd ${v}">${Array.from({ length: n }, (_, i) => `<path d="M${13 + i * 27 / (n - 1)} ${33 + i % 2 * 4}l-2.600 6.500"/>`).join('')}</g>`; return `<svg viewBox="0 0 54 54"><defs><linearGradient id="wb${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${{ sun: '#4f8fc4', snow: '#7d93a8', blood: '#170a12' }[k] || (dk ? '#20293a' : '#39485c')}"/><stop offset="1" stop-color="${{ sun: '#bfe0f0', snow: '#cfdbe4', blood: '#5a1c1c' }[k] || (dk ? '#4a5670' : '#7f909f')}"/></linearGradient><linearGradient id="wc${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dk ? '#8d99a8' : '#f2f4f5'}"/><stop offset="1" stop-color="${dk ? '#4a5563' : '#9dabb8'}"/></linearGradient></defs><rect width="54" height="54" fill="url(#wb${k})"/>${k === 'sun' ? '<g stroke="#ffd978" stroke-width="2.600" stroke-linecap="round">' + Array.from({ length: 8 }, (_, i) => `<path d="M27 8v4.500" transform="rotate(${i * 45} 27 27)"/>`).join('') + '</g><circle cx="27" cy="27" r="10" fill="#ffc94f"/><circle cx="24" cy="24" r="5" fill="#ffe9a8" opacity=".7"/>' : k === 'blood' ? '<circle cx="27" cy="25" r="17" fill="#e0492c" opacity=".22"/><circle cx="27" cy="25" r="12.500" fill="#d9482c"/><g fill="#9c2a1c" opacity=".75"><ellipse cx="23" cy="21" rx="4.400" ry="3.200"/><ellipse cx="31" cy="27" rx="3.600" ry="4.600"/><circle cx="24" cy="31" r="2.300"/></g><path d="M16 21a12.500 12.500 0 0 1 9-8.300" fill="none" stroke="#ffb08c" stroke-width="1.500" stroke-linecap="round" opacity=".8"/><path d="M0 47c9-4 16-2 25-3s18-4 29-1v11H0z" fill="#0d060a"/>' : cl(2, dk ? .25 : .75, dk ? '#1d2430' : '#6d7d8c') + (k === 'snow' ? `<g class="wd s">${[13, 21, 29, 37].map((x, i) => `<circle cx="${x}" cy="${36 + i % 2 * 5}" r="1.900"/>`).join('')}</g>` : k === 'bolt' ? '<path d="M29 29 21 40h5.500L23 50l10.500-13H28l4-8z" fill="#ffd34d" stroke="#7a4d08" stroke-width=".7"/>' : drop(k === 'storm' ? 6 : 4, k))}</svg>`; };
// ---- 岗位、挑鼠鼠 ----
export const unit = (i, k) => S.unit(R(i), k);
export function gain(i, k, other, site) {
  const worth = r => k === '研究所' ? S.labOne(r) : S.unit(r, k);
  const base = (site ? S.crewIn(k, site) : S.seated(k)).filter(q => q.id !== +i).reduce((a, q) => a + worth(q), 0);
  const delta = worth(R(i)) - (other ? worth(other) : 0);
  const n = base ? Math.round(delta / base * 100) : 100;
  return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%';
}
const effectClass = value => value.startsWith('−') ? 'loss' : value === '0%' ? 'flat' : '';
const HID = new Set(['休息', '工地']); 
// 工坊每座各干各的，盖了好几座就一座一张岗位卡，写成“工坊@shop_2”
export const seatsOn = () => Object.keys(SEAT).filter(k => !HID.has(k) && S.seatCap(k) > 0).flatMap(k => k === '工坊' && S.kin('shop').length > 1 ? S.kin('shop').map(q => k + '@' + q) : [k]), roleOf = k => k.split('@')[0], keyOf = (r, k = S.busyAt(r) || r.at) => k === '工坊' && S.kin('shop').length > 1 ? k + '@' + S.siteAt(r) : k;
// 按着鼠标的时候先记着，松开、点完再刷：正按着就把按钮换掉，这一下点击会丢（12-30）
let press = 0, late = 0; const freed = () => { press = 0; if (late) setTimeout(() => { if (late && !press) refresh(); }); };
export const refresh = () => { if (press) { late = 1; return; } late = 0; hooks.forEach(f => f()); };
// 点选和拖放共用同一张岗位卡。人多时也要让落点或被替换的鼠鼠留在可见的格子里。
export const jobGroup = (i, camp, best = '') => {
  const jobs = seatsOn().filter(k => (SEAT[roleOf(k)][0] !== '墙上') === camp);
  if (camp) jobs.push('休息');
  return jobs.map(k => jobCard(i, k, best)).join('');
};
const jobCard = (i, key, best = '', landed = -1) => {
  const [k, site] = key.split('@'), [, sp, pic, ef] = SEAT[k], cap = site ? S.siteCap(site) : S.seatCap(k), L = site ? S.siteStaff(k, site) : S.staff(k), mine = !site || S.siteAt(R(i)) === site, busy = mine && S.busyAt(R(i)) === k, here = busy || mine && R(i).at === k;
  const full = !here && L.length >= cap, low = full && L.filter(r => can1(r) && !S.busyAt(r)).sort((a, b) => S.lvOf(a, sp) - S.lvOf(b, sp))[0];
  const lv = sp ? lvOf(i, sp) : 0, n = Math.min(8, k === '休息' ? L.length + 1 : cap), focus = here ? +i : low?.id;
  const ids = L.map(r => r.id).filter(id => id !== focus).slice(0, full && !low ? n : n - 1);
  if (focus != null) ids.splice(landed >= 0 ? landed : Math.min(L.findIndex(r => r.id === focus), ids.length), 0, focus);
  const slots = ids.map(id => {
    const r = R(id), target = !here && k !== '休息';
    if (S.busyAt(r) === k) return face(id, 'busy-face', 'data-away data-t="rat:' + id + '"');
    const attrs = !target ? '' : can1(r) ? `data-relieve="${id}" data-t="txt:替换${r.n}"` : 'data-away data-t="txt:外出中"';
    return face(id, id === +i ? 'me' : id === low?.id ? 'out' : '', attrs);
  }).join('') +
    Array.from({ length: n - ids.length }, (_, q) => `<i class="${!q && !here ? 'nx' : ''}"></i>`).join('');
  const effect = !here && k !== '休息' ? gain(i, k, low, site) : '';
  const status = busy || full && !low ? '忙碌中' : here ? '当前岗位' : k === '休息' ? SEAT[k][4] : `${ef} <b class="n ${effectClass(effect)}">${effect}</b>`;
  return `<button class="jc ${here ? 'cur' : ''}" data-k="${key}" data-o="${low?.id ?? ''}" data-t="job:${key}" ${full && !low ? 'disabled' : ''}>
    ${im(site ? BLD[site].im[S.bLv(site) - 1] : pic, 'p')}<div><b>${site ? siteName(site) : k}</b><small>${sp ? `${sp} ${lv || 0} 级` : ''}</small></div>
    <span class="ef ${here ? 'lo' : ''}">${status}</span><div class="sl">${slots}</div>
    <span class="count n">${L.length}${k === '休息' ? '' : '/' + cap}</span>
    ${key === best ? '<em>推荐</em>' : ''}${low ? im('c_swap', 'sw') : ''}</button>`;
};
export const jobTarget = (b, hit) => {
  if (!b || hit?.closest('[data-away]')) return null;
  return hit?.closest('[data-relieve]') || $('.sl i.nx, .sl .out', b) || b;
};
// put：拎着放下来的，不飞头像。o 换下谁，si 站哪个工位，at 落在场景里哪儿
export const postJob = async (i, b, from, active, to, put) => {
  const r = R(i), key = b.dataset.k, [k, site] = key.split('@'), o = put ? put.o : to.dataset.relieve || b.dataset.o;
  const slot = put ? -1 : [...to.parentElement.children].indexOf(to);
  if (!put) await fly(face(i), from, rc(to), 300, 65);
  if (!active() || !b.isConnected) return;
  const prev = keyOf(r), g0 = S.gid(r), L = site ? S.siteStaff(k, site) : S.staff(k);
  // 动画期间人数可能变化，不能临时挤掉另一只鼠鼠。
  const other = o ? L.find(q => q.id === +o && !S.busyAt(q) && can1(q)) : null;
  const si0 = r.si, j0=r.ldj;
  if(k==='装填手' && put?.j!=null && S.slots[put.si]?.row==='tank' && S.slots[put.si].G?.ld===2)r.ldj=put.j;
  if (put?.si != null) r.si = put.si; if (put) { G.yard.landed = { id: r.id, at: put.at, t: S.t }; }
  if ((o ? !other : L.length >= (site ? S.siteCap(site) : S.seatCap(k))) || !S.post(r, k, other, site)) {
    r.si = si0; if(r.ldj!==j0)r.ldj=j0; G.yard.landed = null;
    toast(r.out ? '外出中，返回后才能安排' : '无法安排');
    return;
  }
  if (put?.hb && !site) { r.ws = put.hb; S.sync(); }        // 同样的房子有两座，放哪座就在哪座
  if (put) { const f = G.yard.life.L.find(f => f.id === r.id); if (f) { [f.x, f.y] = put.at; f.q = []; } }
  const g1 = S.gid(r);
  const grid = b.closest('.jobs,.post-tags');
  for (const q of new Set([prev, ...(other ? ['休息'] : [])])) {
    const old = $(`.jc[data-k="${q}"]`, grid);
    if (old) old.outerHTML = jobCard(i, q);
  }
  const landed = el('div', '', jobCard(i, key, '', slot)).firstElementChild;
  b.replaceChildren(...landed.childNodes);
  b.classList.add('cur', 'ok');
  $('.sl .me', b)?.animate([{ transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 280 });
  refresh(); G.save?.(); if (!put) snd.drop();
  toast(`${r.n} → ${site ? siteName(site) : k}${g1 !== g0 && g1 !== 'c96' ? '　已装备 ' + nameOf(g1) : ['机枪位', '防空位', '后排', '炮塔位'].includes(k) && !heavy(g1) ? '　<span class="w">没有空闲的武器</span>' : ''}${forWho(r) ? `　顶替${forWho(r)}，恢复后换回` : ''}`);
  await new Promise(resolve => setTimeout(resolve, put ? 160 : 400));
  return true;
};
export const pickJob = (i, cb) => {
  const r = R(i), KS = seatsOn(), skill = k => lvOf(i, SEAT[roleOf(k)]?.[1]);
  const best = KS.filter(k => SEAT[roleOf(k)][1] && roleOf(k) !== r.at && skill(k) > skill(r.at)).sort((a, b) => skill(b) - skill(a))[0];
  const group = (camp, title, pic) => `<h4>${im(pic)}${title}</h4><div class="jb">${jobGroup(i, camp, best)}</div>`;
  pkr.className = 'pkr jobs';
  pkr.innerHTML = `<header>${face(i, 'me')}<div><b>${r.n}</b><small>${r.job ? `${r.job} ${r.lv} 级` : '新手'}${r.job2 ? `　${r.job2} ${r.lv2} 级` : ''}</small></div></header>
    ${group(false, '城墙防务', 'i_wallg')}${group(true, '营地后勤', 'i_camp')}`;
  for (const f of $$('[data-relieve]', pkr)) {
    const b = f.closest('.jc'), effect = $('.ef b', b);
    if (!effect) continue;
    const original = effect.textContent;
    const show = value => { effect.textContent = value; effect.className = 'n ' + effectClass(value); };
    f.onpointerenter = () => show(gain(i, roleOf(b.dataset.k), R(f.dataset.relieve), b.dataset.k.split('@')[1]));
    f.onpointerleave = () => show(original);
  }
  pk(1);
  pkr.onclick = async e => {
    const b = e.target.closest('.jc');
    if (!b || b.disabled || b.classList.contains('cur')) return;
    const to = jobTarget(b, e.target);
    if (!to) return;
    pkr.onclick = null; own();
    const active = () => pkr.classList.contains('on') && pkr.contains(b);
    await postJob(i, b, rc($('header .me', pkr)), active, to);
    if (active()) { own(60); pk(0); cb(); }
  };
};
// 就地挑一只：按对这个活有多大用排，写明能涨多少
export const pickRat = (title, key, cb, no = [], fn, me, off) => {
  const wr = r => SEAT[r.at]?.[0] === '墙上';
  const L = [...(me && WAR.has(key) ? [S.me] : []), ...S.rats].filter(r => can1(r) && !no.includes(r.id))
    .sort((a, b) => S.lvOf(b, key) - S.lvOf(a, key) || (b.at === '休息') - (a.at === '休息') || wr(a) - wr(b));
  if (!L.length && !off) return toast('没有空闲的鼠鼠');
  // 歇着的排在最前面单独一组，在岗的随后（12-30 她要的：“休息的鼠单独列出来”）
  const free = L.filter(r => r.at === '休息' && !r.me), busy = L.filter(r => !free.includes(r));
  const nk = Math.max(6, busy.filter(r => lvOf(r.id, key)).length);
  const entry = (r, k, own) => {
    const i = r.id, lv = lvOf(i, key), value = fn ? fn(i) : '', change = effectClass(value);
    const more = own && k === nk ? `</div><button class="lnk rest">其他鼠鼠　${busy.length - nk}</button><div class="g more">` : '';
    return more + `<button data-i="${i}" data-t="rat:${i}">${face(i)}<b>${r.n}</b>
      <small>${lv ? `${key} <span class="n">${lv}</span> 级` : '未训练'}</small>
      ${fn ? `<u class="n ${change}">${value}</u>` : ''}<em>${where(r)}</em>
      ${r === L[0] && lv && !change ? '<q>推荐</q>' : ''}</button>`;
  };
  pkr.className = 'pkr rts';
  pkr.innerHTML = `<header><b>${title}</b><small>${key}</small>${off ? '<button class="lnk off-job">撤岗休息</button>' : ''}</header>${free.length ? `<h6>休息<span class="n">${free.length}</span></h6><div class="g">${free.map(r => entry(r)).join('')}</div>${busy.length ? `<h6>在岗<span class="n">${busy.length}</span></h6>` : ''}` : ''}<div class="g">${busy.map((r, k) => entry(r, k, 1)).join('')}</div>`;
  pk(1);
  pkr.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('rest')) return pkr.classList.toggle('all');
    pk(0);
    if (b.classList.contains('off-job')) return off();
    cb(+b.dataset.i);
  };
};
// 炮塔逐座挑选，列表显示同型号各件的品质、耐久和当前炮长。
function tankRack(page){
  const rack=$('.v1',page), lines=$('.lines',rack);
  if(!lines || $('.turret-list',rack))return;
  const nav=el('nav','lines turret-list','<button>炮塔</button>');
  lines.style.left='218px';rack.append(nav);
  nav.addEventListener('click',e=>{
    e.stopPropagation();
    pkr.onclick=null;
    const ids=Object.keys(GUN).filter(id=>GUN[id].cl==='tank'&&(isHere(id)||S.ownN(id)));
    const cards=ids.flatMap(id=>{
      const L=S.inv.filter(q=>q.g===id).sort((a,b)=>b.q-a.q||b.hp-a.hp);
      return L.length?L:[{g:id}];
    });
    pkr.className='pkr gns';
    pkr.innerHTML='<header><b>炮塔位装备</b><small>'+(SW?'为'+R(SW.i).n+'选择炮塔':'拖到鼠鼠身上装备')+'</small></header>'+
      '<div class="g" style="grid-template-columns:repeat(3,1fr)">'+cards.map((q,i)=>{
        const h=q.u&&S.holder(q.u), info=!q.u?S.know(q.g)?'前往制造':'需要图纸':q.fx?'维修中':!q.hp?'已损坏':
          QN[q.q]+'　耐久 '+Math.ceil(q.hp)+'　'+(h?h.n:'空闲');
        return '<button data-i="'+i+'" data-t="'+(q.u?'it:'+q.u:'gun:'+q.g)+'">'+im(picOf(q.g))+
          '<b>'+nameOf(q.g)+'</b><small>'+info+'</small></button>';
      }).join('')+'</div>';
    pk(1);
    for(const b of $$('button',pkr)){
      const q=cards[+b.dataset.i];
      b.onclick=()=>{
        if(DG)return;
        if(!q.u&&!S.know(q.g))return toast('需要图纸，可从探索获得');
        if(q.fx||q.hp<=0)return toast(q.fx?'维修中':'需要维修');
        if(!SW||!q.u){pk(0);if(SW)endSwap();return PG.shop.bps(q.g);}
        if(S.holder(q.u)===R(SW.i)||equip(SW.i,q.g,undefined,q.u)){pk(0);back();}
      };
      if(SW||!q.u||q.hp<=0||q.fx)continue;
      b.onpointerdown=e=>{
        if(e.button)return;
        const end=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);};
        const move=m=>{
          if(Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<9)return;
          end();dragGun(q.g,$('img',b),m,q.u);pk(0);
        };
        addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end);
      };
    }
  },true);
}
export const pickGun = (title, L, now, cb) => { pkr.className = 'pkr gns'; pkr.innerHTML = `<header><b>${title}</b></header><div class="g">${L.map(g => `<button data-g="${g}" data-t="gun:${g}" class="${g === now ? 'on' : ''}">${im(picOf(g))}<b>${nameOf(g)}</b><small>${g === now ? '已装备' : g === 'c96' ? '默认' : '备用 ' + S.freeIt(g).length}</small></button>`).join('')}</div>`; pk(1); pkr.onclick = e => { const b = e.target.closest('button'); if (!b) return; pk(0); if (b.dataset.g !== now) cb(b.dataset.g); }; };
export const pickSide = (i, cb) => { const r = R(i), now = S.sid(r), L = [...new Set(S.freeIt(q => ['rifle', 'smg', 'shot'].includes(clsOf(q.g))).map(q => q.g))]; if (now !== 'c96' && !L.includes(now)) L.unshift(now); pickGun('随身武器', ['c96', ...L], now, g => { if (g === 'c96') S.unequip(r, 1); else if (!S.equip(r, bestIt(r, g)?.u, 1)) return toast('无法装备'); toast(`${r.n} 随身武器：${nameOf(g)}`); refresh(); cb(); }); };
// ---- 换枪 ----
export const bestIt = (r, g) => S.freeIt(g).sort((a, b) => S.worthIt(r, b) - S.worthIt(r, a))[0], users = g => S.inv.filter(q => q.g === g).map(q => S.holder(q.u)).filter(Boolean).map(r => r.id), canTw = twOk, TWNO = '无法在塔顶使用';
// 没有备用的，就跟拿着它的里头等级最低的那只对换
export const loan = (i, g) => { if (S.freeIt(g).length) return -9; const L = users(g).filter(q => q !== +i && !R(q).out).sort((a, b) => (a === ME) - (b === ME) || lvOf(a, jobOf(g)) - lvOf(b, jobOf(g))); return L.length ? L[0] : -9; };
export const whyNot = (i, g) => { const r = R(i); if (r.out) return '小队在外'; if (r.hurt) return '正在养伤'; if (r.me) return canTw(g) ? '' : TWNO; if (heavy(g)) { const k = CL[clsOf(g)].seat; if (!S.seatCap(k)) return `${k}未开放，需要升级城墙`; } return ''; };
export const equip = (i, g, o = loan(i, g), u) => { const r = R(i), w = whyNot(i, g); if (w) { toast(w); snd.no?.(); return false; } const s = slotOf(i, g), it = u ? S.itm(u) : o !== -9 ? S.inv.find(q => q.g === g && S.holder(q.u)?.id === o) : bestIt(r, g); const up = S.rats.filter(q => q !== r && S.onWall(q)); if (!it || !S.equip(r, it.u, s)) { toast('无法装备'); return false; } const dn = up.find(q => q.at === '休息'), [k, l] = NEED(g), d = l - S.lvOf(r, k); own(); snd.reload(GUN[g], 1); toast(`${r.n} ${s ? '随身武器：' : '已装备 '}${nameOf(g)}${d > 0 ? `　<span class="w">${k}低 ${d} 级，精准、装填下降</span>` : ''}${dn ? `　换下 ${dn.n}` : ''}`); refresh(); return true; };
export let SW = null; export const endSwap = () => { SW = null; PG.shop.swap(null); }, swap = (i, from) => { SW = { i: +i, from }; PG.shop.swap(+i); go('shop'); }, back = () => { if (SW) { const q = SW; endSwap(); return q.from(); } go(homeOf()); };
// 武器库里拖一支枪：一拖就到鼠鼠页，松在谁身上谁装备，完了自己回武器库
export let DG = null; export const dragGun = (g, img, e0, unit) => { const a = rc(img), gh = el('div', 'dgun', `${im(picOf(g))}<div class="chip"></div>`), [key, need] = NEED(g); DG = { g, key, home: a, t: null, x: 0, y: 0 }; st.append(gh); document.body.classList.add('dragging'); hintOff(); PG.rats.drop(DG); go('rats');
  const chip = $('.chip', gh), find = e => { const q = document.elementFromPoint(e.clientX, e.clientY), m = q && q.closest('#p-rats .ms,#p-rats .hs button'); return m ? +m.dataset.i : null; };
  let pointer = e0; const pid = e0.pointerId, mine = e => !(e.pointerId >= 0) || e.pointerId === pid;
  const move = e => { if (!mine(e)) return; pointer = e; const [x, y] = pt(e); DG.x = x; DG.y = y; gh.style.transform = `translate(${x}px,${y}px)`; chip.classList.toggle('left', x > VW / 2); chip.classList.toggle('above', y > VH / 2); const t = find(e); if (t === DG.t && chip.dataset.t === String(t)) return; DG.t = t; chip.dataset.t = t; PG.rats.aim(t); if (t === null) { chip.className = 'chip'; chip.innerHTML = ''; return; } const w = whyNot(t, g); if (w) { chip.classList.add('on', 'low'); chip.innerHTML = `${im('c_lock', 'ic')}<div><b>${NM(t)}</b><small class="w">${w}</small></div>`; return; } const sl = slotOf(t, g), h = sl ? sidOf(t) : gidOf(t), o = unit ? S.holder(unit)?.id ?? -9 : loan(t, g), low = lvOf(t, key) < need; chip.classList.add('on'); chip.classList.toggle('low', low); chip.innerHTML = (unit ? R(t).gun===unit : h===g) ? '<b>已装备</b>' : `${im(h !== 'c96' ? 'c_swap' : 'c_ups', 'ic')}<div>${im(picOf(h), 'now')}${sl ? '<small>随身武器</small>' : ''}<b>${nameOf(h)}</b>${need ? `<small class="${low ? 'w' : ''}">${key} ${lvOf(t, key)} 级${low ? `　需要 ${need} 级` : ''}</small>` : ''}${o !== -9 ? `<small>与${NM(o)}交换</small>` : ''}</div>`; };
  DG.position = () => move(pointer);
  const off = () => { DG.position = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', stop); removeEventListener('blur', no); document.body.classList.remove('dragging'); PG.rats.aim(null); }, home_ = () => { DG = null; PG.rats.drop(null); go('shop'); PG.shop.sw(1); };
  const no = async () => { off(); gh.remove(); const d = DG; home_(); const gun = $(`.peg[data-g="${g}"] img`, PG.shop.e); if (gun) d.home = rc(gun); await fly(im(picOf(g)), { x: d.x - d.home.w / 2, y: d.y - d.home.h / 2, w: d.home.w, h: d.home.h }, d.home, 260); }, stop = e => { if (mine(e)) no(); }, up = async e => { if (!mine(e)) return; move(e); const t = DG.t; e.stopPropagation(); if (t === null || (unit ? R(t).gun===unit : gidOf(t) === g || sidOf(t) === g) || whyNot(t, g)) return no(); off(); gh.remove(); if (!equip(t, g, undefined, unit)) return home_(); await PG.rats.worn(t, g, DG); home_(); }; DG.quit = no;
  addEventListener('pointermove', move); addEventListener('pointerup', up, true); addEventListener('pointercancel', stop); addEventListener('blur', no); move(e0); };
// 公用的小窗：bdAt 说清挨着哪儿，put 往里填
let bd = null, boardAnchor, bdView;
export const bdAt = anchor => { boardAnchor = anchor; };
export const bdOff = () => { if (!bd || !bdOn()) return; cue('shut'); bd.classList.remove('on'); };
export const bdOn = () => bd.classList.contains('on');
function positionBoard() {
  const [x, y, up] = boardAnchor(), w = bd.offsetWidth, h = bd.offsetHeight;
  bd.style.left = clamp(x - w / 2, 14, VW - 14 - w) + 'px';
  bd.style.top = clamp(up ? y - h : y, 14, VH - 14 - h) + 'px';
  const {left, bottom, u} = G.cam;
  bdView = {left, bottom, u};
}
let liveB = null; export const bdLive = (key, re) => { liveB = { key, v:key(), re }; };
setInterval(() => { if (!liveB || !bd || !bdOn() || press || document.hidden) return; const q = liveB, v = q.key(); if (v !== q.v) { q.v = v; q.re(); } }, 400).unref?.();
export function put(w, h) {
  liveB = null;
  bd.style.width = w + 'px';
  if (bdOn()) patch(bd, h); else bd.innerHTML = h;
  if (!bdOn()) { bd.scrollTop = 0; cue('click'); }
  bd.classList.add('on');
  positionBoard();
  return bd;
}
/* ---------- 派几只去盖、中途换工人：几个空位，点头像上、点位子下，时间当场变 ----------
   bd 画在哪块小窗里，put(w,h) 摆位置；o：{ title, sub, co 要的材料, sec 一只没练过的盖多久, u 已经开工的那处（改人）, go(ids) 点开始, cls } */
const hand1 = r => 1 + .06 * Math.max(S.lvOf(r, '工匠'), S.lvOf(r, '伐木')), EASY = ['休息', '林地', '训练场', '菜地', '伙房', '前排', '工坊'];
export const crewBox = (put, o) => {
  const u = o.u, mine = r => u && u.cr.includes(r.id), all = S.rats.filter(r => S.canBuild(r) && (mine(r) || r.at !== '工地')), ez = r => (EASY.indexOf(r.at) + 9) % 9, C = [...all].sort((a, b) => mine(b) - mine(a) || (b.at === '休息') - (a.at === '休息') || hand1(b) - hand1(a)).slice(0, 12), one = u ? null : [...all].sort((a, b) => ez(a) - ez(b) || hand1(b) - hand1(a))[0]; let P = u ? [...u.cr] : one ? [one.id] : []; if (one && !C.includes(one)) C[C.length - 1] = one;
  const spd = () => S.upSpd({ cr: P, lv: u ? u.lv : o.lv || 1 }, 1), paint = () => { const v = spd(), left = (u ? u.left : o.sec) / v, same = u && P.length === u.cr.length && P.every(i => u.cr.includes(i)), bd = put(470, `<h3>${o.title}<small>${o.sub}</small></h3>${u ? `<div class="upb" style="--p:${(1 - u.left / u.w) * 100}%"><i class="tape"></i><b class="n">${Math.floor((1 - u.left / u.w) * 100)}%</b></div>` : ''}<div class="cw">${[0, 1, 2, 3].map(q => P[q] === undefined ? `<i class="e ${P.length ? '' : 'wnt'}" data-t="txt:空位|建造速度 +${[100, 30, 20, 15][q]}%">+</i>` : `<button data-o="${q}" data-t="rat:${P[q]}">${face(P[q])}<small>${NM(P[q])}</small></button>`).join('')}<div class="tme"><small>${u ? '剩余' : '用时'}</small><b class="n">${v > 0 ? tim(left) : '—'}</b></div></div>${C.length ? `<div class="cd_">${C.map(r => { const v = Math.max(S.lvOf(r, '工匠'), S.lvOf(r, '伐木')); return `<button data-i="${r.id}" class="${P.includes(r.id) ? 'in' : ''}" data-t="rat:${r.id}">${face(r.id)}${v ? `<u data-t="txt:工匠、伐木：${v} 级">${im('i_hammer')}${v}</u>` : ''}<small>${mine(r) ? '工地' : where(r)}</small></button>`; }).join('')}</div>` : '<p class="dim">没有空闲的鼠鼠</p>'}${P.length ? '' : '<p class="ndr">需要至少 1 只鼠鼠</p>'}<footer>${u ? `<button class="b2 quit" data-t="txt:取消${u.k === 'land' ? '开拓' : u.expand ? '扩建' : u.mod ? '改造' : '建造'}|返还部分材料">取消${u.k === 'land' ? '开拓' : u.expand ? '扩建' : u.mod ? '改造' : '建造'}</button>` : o.co ? `<div class="cost">${costs(o.co)}</div>` : ''}<button class="btn" ${same || !P.length || !u && o.co && lackOf(o.co) ? 'disabled' : ''}>${u ? '确定' : o.btn || '开始建造'}</button></footer>`);
    $$('.cd_ button', bd).forEach(e => e.onclick = async () => { const i = +e.dataset.i, q = P.indexOf(i); hintOff(); if (q >= 0) { P.splice(q, 1); return paint(); } if (P.length > 3) return toast('最多 4 只'); const to = $('.cw .e', bd), a = rc($('.fc', e)); P.push(i); if (to) await fly(face(i), a, rc(to), 200); if (bd.classList.contains('on')) paint(); }); $$('.cw button', bd).forEach(e => e.onclick = () => { hintOff(); P.splice(+e.dataset.o, 1); paint(); });
    if (u) {
      const bar = $('.upb',bd), pct = $('b',bar), time = $('.tme b',bd);
      bar.update = () => {
        if (S.upOf(u.k)!==u) return o.done?.();
        const value = (1-u.left/u.w)*100;
        if (bar.progress!==value) {
          bar.progress=value;
          bar.style.setProperty('--p',value.toFixed(3)+'%');
        }
        const percent = Math.floor(value)+'%', v = spd(), left = v>0 ? tim(u.left/v) : '—';
        if (pct.textContent!==percent) pct.textContent=percent;
        if (time.textContent!==left) time.textContent=left;
      };
    }
    $('.btn', bd).onclick = () => { if (P.some(id=>!S.canBuild(S.ratOf(id)))) return toast('请重新选择工人'); if (u) { S.crew(u, P); G.save?.(); refresh(); o.done?.(); } else o.go([...P]); }; const x = $('.quit', bd); if (x) x.onclick = () => { if (S.upOf(u.k)!==u) return o.done?.(); S.upDrop(u.k); G.save?.(); snd.no?.(); toast(u.k === 'land' ? '已取消开拓' : u.expand ? '已取消扩建' : u.mod ? '已取消改造' : '已取消建造'); refresh(); o.done?.(); }; }; paint(); };
/* ---------- 开头搭好这一层 ---------- */
// 利用移入和按下的时间恢复可能被回收的背景，不延后开窗。
const pageArt = {
  rats: ['sky','gate','bigtag'], shop: ['bench','bn_cloth','bn_tube','cloth','paper','drawer'],
  lab: ['draftb','bluep','bpc'], map: ['mapt',MAPID === 'bay' ? 'mapp' : 'mapp_' + MAPID,'pap','paper','fsheet'], camp: ['post','shelfw','board']
};
// 正在造的、排下一个的。soft：读过的就不管了
function prepareJobs(soft) {
  for (const site of S.kin('shop')) for (const j of S.jobsAt(site).slice(0, 2)) { const n = 'big_' + j.g; if (SZ[n] && !(soft && sources.has(n))) warm(n); }
}
const tend = () => { if (document.hidden) return; prepLooks(3, true); prepareJobs(true); };
function preparePage(id) {
  pageArt[id]?.forEach(warm);
  if (id === 'shop') {
    prepareJobs();
    if (PG.shop && $('.v1', PG.shop.e).style.display !== 'none') warm('rack');
  }
  PG[id]?.prepare?.();
}
function prepareControl(e) {
  const b = e.target.closest?.('button,[data-t]');
  if (!b || e.relatedTarget instanceof Node && b.contains(e.relatedTarget)) return;
  if (b.dataset.p) preparePage(b.dataset.p);
  if (b.matches('.mn,.menu button')) ['board','paper','cloth','kraft'].forEach(warm);
  if (b.matches('.mn')) for (const n in SZ) if (/^[zf]_/.test(n)) warm(n);
  if (b.matches('.sw [data-s="1"]')) warm('rack');
  if (b.matches('.qt.add')) PG.shop?.prepareSheet?.();
  if (b.matches('.bp[data-g]')) warm('big_' + b.dataset.g);
  if (b.dataset.t?.startsWith('gun:')) warm(picOf(b.dataset.t.slice(4).split(',')[0]));
}
export const initKit = game => {
  G = game; S = game.sim; st = $('#st'); fit(); addEventListener('resize', resized); addEventListener('orientationchange', resized); screen.orientation?.addEventListener?.('change', resized); { let z = SET.uz; onPref(() => { if (z !== SET.uz) { z = SET.uz; resized(); } }); } st.innerHTML = '<div id="pages"></div>'; hint = el('div', 'hint'); veil = el('div', 'veil'); pkr = el('div', 'pkr'); rail = el('nav', 'rail');
  rail.innerHTML = `<button class="back" data-t="txt:返回" data-s="r"><svg viewBox="0 0 34 34"><path d="M21 6 10 17l11 11" fill="none" stroke="#f0eadb" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` + DOCK.map(d => `<button data-p="${d[0]}" data-t="txt:${d[1]}" data-s="r">${im(d[2])}</button>`).join('');
  addEventListener('pointerdown', e => { press = e.target.closest?.('.pg:not(.hud)') ? 1 : 0; }, true); ['pointerup', 'pointercancel', 'blur'].forEach(k => addEventListener(k, freed, true));
  setInterval(tend, 250);
  addEventListener('pointerover', prepareControl, true);
  addEventListener('pointerdown', prepareControl, true);
  addEventListener('focusin', prepareControl, true);
  prepareJobs();
  // 每次空闲只做一只，避免把整队换色挤进开机或首次点击。
  const queue = S.rats.slice(0, desktop ? 18 : 6);
  const next = () => {
    if (!queue.length) return;
    const r = queue.shift();
    if (!r.me) { portrait(r, true); portrait(r, false); }
    if (queue.length) idle(next);
  };
  const idle = f => window.requestIdleCallback ? window.requestIdleCallback(f) : setTimeout(f, 50);
  idle(next);
  st.append(rail, el('button', 'nchip'), el('div', 'mask'), el('aside', 'menu'), el('div', 'toast'), veil, hint, pkr);
  bd = el('div', 'bd'); $('.nchip').before(bd); pop(bd, bdOff);
  ['post', 'pole', 'rack', 'bn_cloth', 'cloth', 'paper', 'board', 'tino', 'tins', 'tiny', 'ting', 'drawer', 'shelfw', 'bez', 'bezr', 'tapes', 'bluep', 'tape', 'pap', 'kraft', 'sheetp', 'bpc', 'pto', 'ptb', 'ptx', 'tabl'].forEach(k => { if (SZ[k]) document.body.style.setProperty('--' + k, `url(${AS[k]})`); });
  // 浏览器窗口自己有一圈几像素的边：点在那上头，按下算在网页最外一格，松开却报在网页外面，按钮收不到这一下（12-27 她说“鼠标移动到最最边缘会点不到切换”）。这里替它补上
  { let dn = null; addEventListener('pointerdown', e => { dn = e.target.closest?.('button'); }, true); addEventListener('click', e => { const x = e.clientX, y = e.clientY; if (!e.isTrusted || !dn || x >= 0 && y >= 0 && x < innerWidth && y < innerHeight) return; const b = document.elementFromPoint(clamp(x, 0, innerWidth - 1), clamp(y, 0, innerHeight - 1))?.closest('button'); if (b && b === dn) { e.stopPropagation(); b.click(); } }, true); }
  addEventListener('pointerover', e => { if (!hold) over(e); }); addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hold[0], e.clientY - hold[1]) > 7) { hold = null; over(e); } }); addEventListener('pointerdown', e => { hintOff(); hold = [e.clientX, e.clientY]; }, true); addEventListener('pointerup', () => hold = null, true);
  // 触屏没有悬停：按住半秒出说明，松手停一会儿，这一下不算点击
  { const B = document.body, T = v => { B.dataset.touch = v ? '1' : '0'; }; T(matchMedia('(hover:none)').matches); let lp, on = 0; const stop = () => { clearTimeout(lp); lp = 0; };
    addEventListener('pointerdown', e => { T(e.pointerType === 'touch'); stop(); on = 0; const X = e.clientX, Y = e.clientY, find = () => document.elementFromPoint(X, Y)?.closest('[data-t]'); if (e.pointerType === 'touch' && e.isPrimary && find()) lp = setTimeout(() => { let t = find(); if (B.classList.contains('dragging') || !t) return; on = 1; t.dispatchEvent(new Event('held', { bubbles: true })); hintAt(() => { if (!t.isConnected) t = find(); hE = t; return tipFor(t); }); }, 480); }, true);
    addEventListener('pointermove', e => { if (lp && !on && hold && Math.hypot(e.clientX - hold[0], e.clientY - hold[1]) > 7) stop(); }, true); addEventListener('pointercancel', stop, true);
    addEventListener('pointerup', () => { stop(); if (!on) return; on = 0; const eat = c => { own(); c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60); clearTimeout(hO); hO = setTimeout(hintOff, 2600); }, true); }
  addEventListener('pointerdown', e => { if (!e.target.closest || e.target.closest('.pkr,.mask,.rail,.menu')) return; POP.filter(([q, , k]) => q.classList.contains('on') && !q.contains(e.target) && !(k && k(e.target))).forEach(p => { p[1](e); G.shutT = performance.now(); if (!e.target.closest('button')) cue('shut'); }); }, true);
  rail.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) go(b.dataset.p); else back(); }; $('.mask').onclick = () => menu(0); $('.nchip').onclick = () => { if (SW) endSwap(); go(homeOf()); };
};
