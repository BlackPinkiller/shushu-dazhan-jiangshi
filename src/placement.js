// 地块是吸附位置，能否放下按贴图实际轮廓判断。所有距离都用营地舞台坐标。
import { STEP, SHAPE } from './footprints.js';
import { SITE, toW, fixedAt, PXU, SNAP, WEST, WLANE, ground, CLEAR, landEdge } from './lot.js';

const W = (1600 - WEST) / STEP, H = 900 / STEP;
const terrain = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (fixedAt(...toW(WEST + (x + .5) * STEP, (y + .5) * STEP))) terrain[y * W + x] = 1;
}
const masks = new Map();
export function occupies(s, k, x, y) {
  const u = s.upOf(k), p = s.spotOf(k);
  const mask = footprint(k, u?.lv || s.bLv(k) || 1, !!u && !u.mod, u?.compact);
  const [a, b] = toW(p.x, p.y);
  const col = Math.floor((x - a) * PXU / STEP), row = Math.floor((b - y) * PXU / STEP);
  for (let i = 0; i < mask.length; i += 3) {
    if (row === mask[i] && col >= mask[i+1] && col < mask[i+2]) return true;
  }
  return false;
}
export function footprint(k, lv, work = false, compact = false) {
  const type = k.split('_')[0];
  const key = type + Math.min(lv, ({ shop: 3, saw: 1, radio: 1 })[type] || lv);
  const id = type + lv + (work ? compact ? 'compact' : 'work' : '');
  if (!masks.has(id)) {
    const layers = [SHAPE[key]];
    if (work) {
      if (!compact) layers.push(SHAPE[key + 'work']);
      if (lv > 1) layers.push(footprint(k, lv - 1));
    }
    masks.set(id, layers.flat());
  }
  return masks.get(id);
}

// 各级并不互相包含。合并同一行的轮廓，保留空隙和低级建筑伸出来的部分。
// 同图升级沿用已有轮廓，仓库各级附房已经包含在对应的 SHAPE 里。
export function reserved(k) {
  const type = k.split('_')[0], key = type + 'reserved';
  if (!masks.has(key)) {
    const runs = [];
    for (let lv = 1; SHAPE[type + lv]; lv++) {
      const a = SHAPE[type + lv];
      for (let j = 0; j < a.length; j += 3) runs.push(a.slice(j, j + 3));
    }
    runs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const union = [];
    for (const [y, l, r] of runs) {
      const n = union.length;
      if (n && union[n-3] === y && union[n-1] >= l) union[n-1] = Math.max(union[n-1], r);
      else union.push(y, l, r);
    }
    masks.set(key, union);
  }
  return masks.get(key);
}

// 每行做前缀和，一次查询整段是否为空。已摆的建筑四周额外留一格。
function field(s, parts) {
  const edge = (s.campWest-WEST)/STEP;
  const grid = terrain.slice(), rows = new Uint16Array((W + 1) * H);
  for (const { x, y, mask } of parts) {
    const u = Math.round((x - WEST) / STEP), v = Math.round(y / STEP);
    for (let i = 0; i < mask.length; i += 3) {
      const l = Math.max(0, u + mask[i+1] - 1), r = Math.min(W, u + mask[i+2] + 1);
      if (r <= l) continue;
      for (let j = v + mask[i] - 1; j <= v + mask[i] + 1; j++) {
        if (j >= 0 && j < H) grid.fill(1, j * W + l, j * W + r);
      }
    }
  }
  for (let j = 0; j < H; j++) {
    const a = j * (W + 1);
    for (let i = 0; i < W; i++) rows[a+i+1] = rows[a+i] + grid[j*W+i];
  }
  return (mask, x, y, count = false) => {
    const u = Math.round((x - WEST) / STEP), v = Math.round(y / STEP);
    let covered = 0;
    for (let i = 0; i < mask.length; i += 3) {
      const j = v + mask[i], l = u + mask[i+1], r = u + mask[i+2];
      if (l <= edge || r >= W || j < 1 || j >= H - 1) return count ? Infinity : false;
      const a = j * (W + 1);
      if (count) covered += rows[a+r] - rows[a+l];
      else if (rows[a+l] !== rows[a+r]) return false;
    }
    return count ? covered : true;
  };
}
const offsets = [];
for (let y = -150; y <= 150; y += STEP) for (let x = -190; x <= 190; x += STEP) {
  const d = x*x + y*y*1.6;
  if (d <= 190*190) offsets.push({ x, y, d });
}

// 密集的旧营地可能连相邻几块地都塞满了。只在局部找不到落点时搜索整个场景。
function vacant(check, b) {
  let best = null, cost = Infinity;
  for (let y = 200; y < 900; y += STEP) for (let x = WEST; x < 1600; x += STEP) {
    const d = (b.x - x) ** 2 + 1.6 * (b.y - y) ** 2;
    if (d < cost && usable(x,y) && check(b.mask, x, y)) {
      best = { x, y };
      cost = d;
    }
  }
  return best;
}
offsets.sort((a, b) => a.d - b.d);
function closest(check, mask, origin) {
  const x = Math.round(origin.x / STEP) * STEP, y = Math.round(origin.y / STEP) * STEP;
  for (const o of offsets) if (usable(x + o.x,y + o.y) && check(mask, x + o.x, y + o.y)) return { x: x + o.x, y: y + o.y };
  return null;
}

const cache = new WeakMap();
function current(s, skip, reserve = false) {
  return Object.entries(s.at_).filter(([k]) => k !== skip).map(([k, i]) => {
    const u = s.upOf(k), lv = u?.lv || s.bLv(k) || 1;
    let mask = reserve ? reserved(k) : footprint(k, lv, !!u && !u.mod, u?.compact);
    if (reserve && u && !u.compact) mask = mask.concat(footprint(k, lv, true));
    return { k, i, ...s.spotOf(k), mask };
  });
}
function cached(s, k) {
  const sig = JSON.stringify([s.landLevel, s.at_, s.lotXY, s.b, s.ups.map(u => [u.k, u.lv, u.compact, u.mod])]);
  let c = cache.get(s);
  if (c?.sig !== sig) {
    c = { sig, spots: new Map() };
    cache.set(s, c);
  }
  if (!c.spots.has(k)) c.spots.set(k, { check: field(s, current(s, k, true)) });
  return c.spots.get(k);
}

// 开拓牌始终在已开放边界内。优先靠近左边，避开任务、导航和建筑轮廓。
const signMask = Array.from({length:15},(_,i)=>[i-15,-6,6]).flat();
// 牌子不插在木板路上：牌面和路一个颜色，插上去就看不出来了。牌高七十来，y 是牌脚下
const onLane = (x,y) => WLANE.y.some(v => y > v-10 && y-72 < v+16) || Math.abs((WLANE.x0-x+WLANE.dx*20.5)%WLANE.dx-WLANE.dx/2)<46 && y > WLANE.y[0] && y-72 < WLANE.y[1];
export function clearingPoint(s) {
  const c=cached(s,'land');
  if (c.sign) return c.sign;
  let best=Infinity;
  for (const dx of [135,195,260,320]) for (const y of [680,610,790,545,350,315,460]) {        // 左边那排导航占到 86，让开
    const x=s.campWest+dx, hit=c.check(signMask,x,y,true)+(onLane(x,y) ? 4 : 0);
    if (hit<best) { c.sign={x,y}; best=hit; }
    if (!hit) return c.sign;
  }
  return c.sign;
}

// 锚点是门前地面。上沿给天气、任务和资源栏留空间。左右下角避开暂停和建造。
const usable = (x, y) => y >= (x < 395 && x > -110 || x < WEST + 395 ? 295 : 235)
  && !(y > 760 && (x > 1380 || x < WEST + 145 || x > -80 && x < 120));
const dist = (a, b) => (a.x - b.x) ** 2 + ((a.y - b.y) * 1.5) ** 2;

// 两座同样的房子隔这么远会不会挤着。按格数记着，量过一次就不再比
const clashes = new WeakMap();
function clash(mask) {
  let t = clashes.get(mask);
  if (!t) clashes.set(mask, t = new Map());
  return (a,b) => {
    const u = Math.round((b.x-a.x)/STEP), v = Math.round((b.y-a.y)/STEP), id = u*1000+v;
    let hit = t.get(id);
    if (hit === undefined) t.set(id, hit = blocksAnother(mask,a,b));
    return hit;
  };
}

// 空地怎么分成一座一座：先照老地块的位置，或者从一头挨着排。哪种排得下的多就用哪种，一样多就接着用上回那种，免得框跳来跳去
const ORDERS = [
  p => p.y*1.5 + (p.x < 0 ? 1600+p.x : p.x)*.35,
  p => p.x + p.y*.2,
  p => -p.x + p.y*.2,
  p => -p.y*1.5 + p.x*.35,
];
const LANES = [[305,-1270],[530,-1310],[765,-1225]].flatMap(([y,start]) => {
  const row = [];
  for (let x=start;x<-30;x+=310) row.push({x,y});
  return row;
});
const lastWay = new WeakMap();
function split(points, hits, order, lots) {
  const rings = [], clear = p => !rings.some(q => Math.abs(p.x-q.x) < 620 && hits(q,p));
  for (const o of lots) {
    let best, cost = 90 ** 2;
    for (const p of points) {
      if (Math.abs(p.x-o.x) > 90) continue;
      const d = dist(o,p);
      if (d < cost && clear(p)) { cost = d; best = p; }
    }
    if (best) rings.push(best);
  }
  for (const [,p] of points.map(p => [order(p),p]).sort((a,b) => a[0]-b[0])) if (clear(p)) rings.push(p);
  return rings;
}

// 同一次计算供空地指示、跟手位置和最终落点使用。地块编号不是选址限制。
// 所有等级均留足原图空间。临时脚手架可以省去，不应排除本来能盖的地。
// 一个框就是放得下的一座：框和框之间都隔得开，放下这一座不会让旁边的框作废。
export function planFor(s, k, size) {
  const c = cached(s, k);
  if (c.plan) return c.plan;
  const own = s.at_[k], taken = new Set(Object.values(s.at_));
  const free = SITE.map((_, i) => i).filter(i => !taken.has(i));
  free.sort((a,b) => (SITE[b].S === size) - (SITE[a].S === size));
  const mask = reserved(k), hits = clash(mask), choices = [], points = [];
  const slot = own ?? free[0];
  if (slot !== undefined) {
    const fine = s.landLevel > 2 ? STEP*2 : STEP;        // 地大了隔一格试一次，差不了一座，快一半
    for (let y = 235; y < 900; y += fine) for (let x = s.campWest; x < 1600; x += fine) {
      if (usable(x,y) && c.check(mask,x,y)) points.push({x,y});
    }
  }
  const ways = lastWay.get(s) || lastWay.set(s,{}).get(s), kind = mask.length + ',' + mask[0];
  const rough = points.filter(p => p.x % (STEP*2) === 0 && p.y % (STEP*2) === 0);
  let rings = [], way = 0;
  for (let i = 0; i < ORDERS.length; i++) {
    const r = split(i ? rough : points, hits, ORDERS[i], i ? [] : [...free.map(i => SITE[i]), ...LANES]);
    if (r.length > rings.length || r.length === rings.length && i === ways[kind]) { rings = r; way = i; }
    if (!i && r.length > 7 && !ways[kind]) break;        // 框已经够多了，照老地块的摆法最顺眼
  }
  ways[kind] = way;
  // 每个框记一个编号，先记就近的
  const ids = own === undefined ? free : [...free, own], named = new Set();
  const pairs = rings.flatMap(p => ids.map(i => [SITE[i] ? dist(SITE[i],p) : Infinity,i,p])).sort((a,b) => a[0]-b[0] || 0);
  for (const [,i,p] of pairs) if (!choices[i] && !named.has(p)) { choices[i] = p; named.add(p); }
  return c.plan = { slot, rings, choices, mask, check:c.check };
}

// 同类建筑下一座的可用推荐位。轮廓已按行排序，只对相交的行做比较。
export function blocksAnother(mask,a,b) {
  const dx=(b.x-a.x)/STEP,dy=(b.y-a.y)/STEP;
  for(let i=0,j=0;i<mask.length && j<mask.length;) {
    const y=mask[i]-mask[j]-dy;
    if(y < -1) { i+=3; continue; }
    if(y > 1) { j+=3; continue; }
    for(let q=j;q<mask.length && mask[q]+dy<=mask[i]+1;q+=3)
      if(mask[i+2]>=mask[q+1]+dx && mask[q+2]+dx>=mask[i+1]) return true;
    i+=3;
  }
  return false;
}

export const optionsFor = (s,k,size) => planFor(s,k,size).choices;

// 鼠标悬停与按下时走同一路径。只向身边的空地微调，不穿过房子吸附到远处。
export function aimAt(s, k, size, x, y) {
  const plan = planFor(s,k,size);
  if (plan.slot === undefined || fixedAt(x,y) || Object.keys(s.at_).some(b => k !== b && occupies(s,b,x,y))) return null;
  const [a,b] = ground(x,y);
  if (a<s.campWest) return null;
  // 靠近哪个框就落进哪个框，偏一点会多占旁边的地
  let ring, cost = 95 ** 2;
  for (const p of plan.rings) {
    const d = dist({x:a,y:b},p);
    if (d < cost) { cost = d; ring = p; }
  }
  if (ring) return {x:ring.x,y:ring.y};
  const px = Math.round(a / STEP) * STEP, py = Math.round(b / STEP) * STEP;
  for (const o of offsets) {
    if (o.d > 82 ** 2) break;
    const x = px + o.x, y = py + o.y;
    if (usable(x,y) && plan.check(plan.mask,x,y)) return {x,y};
  }
  return null;
}

// 确认时按预览的绝对位置重新校验，不能把旧编号映射到重算后的另一个推荐点。
export function resolveLot(s,k,size,value) {
  const plan = planFor(s,k,size);
  const id = Number.isInteger(value) ? value : plan.slot;
  const p = Number.isInteger(value) ? plan.choices[id] : value;
  if (!p || !Number.isInteger(id) || (!SITE[id] && s.at_[k] !== id) || Object.entries(s.at_).some(([b,i]) => b !== k && i === id)) return null;
  const {x,y} = p;
  if (!Number.isInteger(x) || !Number.isInteger(y) || x % STEP || y % STEP ||
    !usable(x,y) || !plan.check(plan.mask,x,y)) return null;
  return {id, p:{x,y}, compact:!s.bLv(k) && !plan.check(footprint(k,1,true),x,y)};
}

// 地面被分割得太碎时，只有确实能把一座旧房搬到空处、同时放下新房，才给出建议。
export function freeByMoving(s,k) {
  const plan = s.lotPlan(k);
  if (plan.slot === undefined || plan.rings.length) return null;
  if ('suggestion' in plan) return plan.suggestion;
  const parts = current(s,k,true);
  for (const b of parts.sort((a,b)=>a.mask.length-b.mask.length)) {
    if (!s.bLv(b.k) || s.upOf(b.k)) continue;
    const rest = parts.filter(q=>q!==b);
    const site = {x:b.x,y:b.y,mask:plan.mask};
    const p = vacant(field(s, rest),site);
    if (!p) continue;
    const q = vacant(field(s, [...rest,{...site,...p}]),b);
    if (q) return plan.suggestion = {k:b.k, move:q, place:p};
  }
  return plan.suggestion = null;
}

export function upgradeSpot(s, k) {
  const c = cached(s, k);
  if (c.upgrade) return c.upgrade;
  const p = s.spotOf(k), mask = footprint(k, s.bLv(k) + 1, true, true);
  if (c.check(mask, p.x, p.y)) return p;
  // 旧档没有预留区。原址没碰到邻居就不动，必须换位时优先避开其他建筑的预留区。
  const check = field(s, current(s, k));
  if (check(mask, p.x, p.y)) return p;
  c.upgrade = closest(c.check, reserved(k), p) || closest(c.check, mask, p) ||
    closest(check, mask, p) || vacant(c.check, { ...p, mask }) ||
    vacant(check, { ...p, mask }) || leastOverlap(check, mask, p);
  return c.upgrade;
}

export function needsCompactSite(s, k, p) {
  return !cached(s, k).check(footprint(k, s.bLv(k) + 1, true), p.x, p.y);
}

// 施工牌宽 236、高约 80。邻屋占了上方时往工地内部让，避免盖住另一座建筑。
const label = Array.from({ length: 16 }, (_, j) => [j - 16, -24, 24]).flat();
export function workLabel(s, k, lift) {
  const c = cached(s, k);
  if (!c.label) {
    const p = s.spotOf(k);
    const x = Math.max(WEST + 125, Math.min(1475, p.x)), y = Math.max(196, p.y - lift);
    c.label = { x, y };
    for (let dy = 0; dy <= lift + 25; dy += STEP) {
      if (c.check(label, x, y + dy)) { c.label.y += dy; break; }
    }
  }
  return c.label;
}

// 极度拥挤的旧档只求遮挡最少，不拆除建筑或取消升级。
function leastOverlap(check, mask, p) {
  let pos = p, cost = Infinity;
  for (let y = 20; y < 900; y += STEP * 2) for (let x = WEST + 20; x < 1600; x += STEP * 2) {
    if (!usable(x,y) || fixedAt(...toW(x, y))) continue;
    const score = check(mask, x, y, true) + Math.hypot(x - p.x, y - p.y) / 100;
    if (score < cost) { pos = { x, y }; cost = score; }
  }
  return pos;
}

// 旧版没有开拓等级，按已有建筑的最大轮廓补足地界，不挪走旧档的西侧房子。
export function existingLand(s) {
  let n=0;
  for (const {x,mask} of current(s,null,true)) {
    for (let i=1;i<mask.length;i+=3) {
      while (n<CLEAR.length && x+mask[i]*STEP <= landEdge(n)) n++;
    }
  }
  return n;
}

// 修复旧档的重复编号、缺坐标或实际穿模。先保留能用的原址，再就近修复冲突。
// 旧版附建的独立设施在宿主附近补地块，保留等级、工人、改造和施工进度。
export function settleCamp(s,legacy) {
  const used = new Set(), old = {...s.lotXY}, placed = [], pending = [];
  s.lotXY = {};
  for (const [k,host] of Object.entries(legacy || {})) {
    if (!SHAPE[k.split('_')[0]+'1'] || s.at_[k] != null || !(s.bLv(k) || s.upOf(k))) continue;
    const i = Object.values(s.at_);
    let slot = 0;
    while (i.includes(slot)) slot++;
    s.at_[k] = slot;
    old[slot] = old[s.at_[host]] || SITE[s.at_[host]] || SITE[0];
  }
  for (const [k,prev] of Object.entries(s.at_)) {
    let i = Number.isSafeInteger(prev) && prev >= 0 && (SITE[prev] || old[prev]) && !used.has(prev) ? prev : SITE.findIndex((_,j) => !used.has(j) && !Object.values(s.at_).includes(j));
    if (i < 0) {
      i=SITE.length;
      while (used.has(i) || Object.values(s.at_).includes(i)) i++;
    }
    used.add(i);
    s.at_[k] = i;
    const p = old[prev], u = s.upOf(k);
    const valid = Number.isFinite(p?.x) && Number.isFinite(p?.y);
    const src = valid ? p : SITE[i] || SITE[0];
    const x = Math.round(src.x / STEP) * STEP, y = Math.round(src.y / STEP) * STEP;
    const b = {k,i,x,y,mask:footprint(k,u?.lv || s.bLv(k) || 1,!!u && !u.mod,u?.compact)};
    if (valid && usable(x,y) && field(s, placed)(b.mask,x,y)) placed.push(b);
    else pending.push(b);
  }
  for (const b of pending) {
    const candidate = {...b,mask:reserved(b.k).concat(b.mask)};
    let p;
    for (;;) {
      const check=field(s,placed);
      p=vacant(check,candidate) || vacant(check,b);
      if (p) break;
      if (s.landLevel>=CLEAR.length) { p=leastOverlap(check,b.mask,b); break; }
      // 只对没有可用原址且整片地放不下的旧档补开最少的地。
      s.landLevel++;
    }
    placed.push({...b,...p});
  }
  for (const {i,x,y} of placed) s.lotXY[i] = {x,y};
}
