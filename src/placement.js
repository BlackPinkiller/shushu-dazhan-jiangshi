// 地块是吸附位置，能否放下按贴图实际轮廓判断。所有距离都用营地舞台坐标。
import { STEP, SHAPE } from './footprints.js';
import { SITE, toW, fixedAt, PXU, SNAP } from './lot.js';

const W = 1600 / STEP, H = 900 / STEP;
const terrain = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (fixedAt(...toW((x + .5) * STEP, (y + .5) * STEP))) terrain[y * W + x] = 1;
}
const masks = new Map();
export function occupies(s, k, x, y) {
  const u = s.upOf(k), p = s.spotOf(k);
  const mask = footprint(k, u?.lv || s.bLv(k) || 1, !!u, u?.compact);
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
function field(parts) {
  const grid = terrain.slice(), rows = new Uint16Array((W + 1) * H);
  for (const { x, y, mask } of parts) {
    const u = Math.round(x / STEP), v = Math.round(y / STEP);
    for (let i = 0; i < mask.length; i += 3) {
      const l = Math.max(0, u + mask[i+1] - 1), r = Math.min(W, u + mask[i+2] + 1);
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
    const u = Math.round(x / STEP), v = Math.round(y / STEP);
    let covered = 0;
    for (let i = 0; i < mask.length; i += 3) {
      const j = v + mask[i], l = u + mask[i+1], r = u + mask[i+2];
      if (l < 1 || r >= W || j < 1 || j >= H - 1) return count ? Infinity : false;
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
function vacant(check, b, pack) {
  let best = null, cost = Infinity;
  for (let j = STEP; j < 900; j += STEP) for (let i = STEP; i < 1600; i += STEP) {
    const y = pack & 2 ? 900 - j : j, x = pack & 4 ? 1600 - i : i;
    const d = pack ? 0 : (b.x - x) ** 2 + 1.6 * (b.y - y) ** 2;
    if (d < cost && check(b.mask, x, y)) {
      best = { x, y };
      if (pack) return best;
      cost = d;
    }
  }
  return best;
}
offsets.sort((a, b) => a.d - b.d);
function closest(check, mask, origin) {
  const x = Math.round(origin.x / STEP) * STEP, y = Math.round(origin.y / STEP) * STEP;
  for (const o of offsets) if (check(mask, x + o.x, y + o.y)) return { x: x + o.x, y: y + o.y };
  return null;
}

const cache = new WeakMap();
function current(s, skip, reserve = false) {
  return Object.entries(s.at_).filter(([k]) => k !== skip).map(([k, i]) => {
    const u = s.upOf(k), lv = u?.lv || s.bLv(k) || 1;
    let mask = reserve ? reserved(k) : footprint(k, lv, !!u, u?.compact);
    if (reserve && u && !u.compact) mask = mask.concat(footprint(k, lv, true));
    return { k, i, ...s.spotOf(k), mask };
  });
}
function cached(s, k) {
  const sig = JSON.stringify([s.at_, s.lotXY, s.b, s.ups.map(u => [u.k, u.lv, u.compact])]);
  let c = cache.get(s);
  if (c?.sig !== sig) {
    c = { sig, spots: new Map() };
    cache.set(s, c);
  }
  if (!c.spots.has(k)) c.spots.set(k, { check: field(current(s, k, true)), choices: [] });
  return c.spots.get(k);
}

// 地块号用于存档和接路。大小只决定先推荐哪里，最终是否放得下只看轮廓。
export function optionsFor(s, k, size) {
  const c = cached(s, k);
  if (c.ready) return c.choices;
  const taken = Object.values(s.at_), lv = s.bLv(k);
  const mask = lv ? reserved(k) : reserved(k).concat(footprint(k, 1, true));
  const free = SITE.map((_, i) => i).filter(i => !taken.includes(i));
  free.sort((a, b) => (SITE[b].S === size) - (SITE[a].S === size));
  // 一次找全能容纳当前轮廓的位置。d 是到最近推荐点的距离平方，初始取舞台对角线。
  const points = [];
  for (let y = STEP; y < 900; y += STEP) for (let x = STEP; x < 1600; x += STEP) {
    if (!c.check(mask, x, y)) continue;
    // 尽量避开目标、资源条和建造按钮，拥挤时仍可用这些角落。
    const covered = Math.max(0, (x < 350 ? 195 : 120) - y, Math.min(x - 1430, y - 790));
    points.push({ x, y, penalty: (covered * 2) ** 2, d: 1600 ** 2 + (900 * 1.5) ** 2 });
  }
  const dist = (a, b) => (a.x - b.x) ** 2 + ((a.y - b.y) * 1.5) ** 2;
  const mark = (i, q) => {
    c.choices[i] = { x: q.x, y: q.y };
    for (const p of points) p.d = Math.min(p.d, dist(p, q));
  };
  const spare = [];
  for (const i of free) {
    let best, cost = SNAP ** 2;
    const gap = SITE[i].S === size ? 156 : 188;
    for (const p of points) {
      if (p.d < gap ** 2) continue;
      const d = dist(SITE[i], p) + p.penalty;
      if (d < cost) { best = p; cost = d; }
    }
    if (best) mark(i, best);
    else spare.push(i);
  }
  // 原地块已挪远时，把吸附范围外的空隙交给最近的空编号。
  while (spare.length && points.length) {
    let best, score = SNAP ** 2;
    for (const p of points) {
      if (p.d - p.penalty > score) { best = p; score = p.d - p.penalty; }
    }
    if (!best) break;
    const i = spare.reduce((a, b) => dist(SITE[b], best) < dist(SITE[a], best) ? b : a);
    spare.splice(spare.indexOf(i), 1);
    mark(i, best);
  }
  c.ready = true;
  return c.choices;
}

export function upgradeSpot(s, k) {
  const c = cached(s, k);
  if (c.upgrade) return c.upgrade;
  const p = s.spotOf(k), mask = footprint(k, s.bLv(k) + 1, true, true);
  if (c.check(mask, p.x, p.y)) return p;
  // 旧档没有预留区。原址没碰到邻居就不动，必须换位时优先避开其他建筑的预留区。
  const check = field(current(s, k));
  if (check(mask, p.x, p.y)) return p;
  c.upgrade = closest(c.check, reserved(k), p) || closest(c.check, mask, p) ||
    closest(check, mask, p) || vacant(c.check, { ...p, mask }, 0) ||
    vacant(check, { ...p, mask }, 0) || leastOverlap(check, mask, p);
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
    const x = Math.max(125, Math.min(1475, p.x)), y = Math.max(x < 400 ? 262 : 196, p.y - lift);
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
  for (let y = 20; y < 900; y += STEP * 2) for (let x = 20; x < 1600; x += STEP * 2) {
    if (fixedAt(...toW(x, y))) continue;
    const score = check(mask, x, y, true) + Math.hypot(x - p.x, y - p.y) / 100;
    if (score < cost) { pos = { x, y }; cost = score; }
  }
  return pos;
}

// 老存档只记了地块号。优先保留原址，修正互相遮挡的位置，不删除建筑或施工进度。
export function settleCamp(s) {
  if (Object.values(s.at_).every(i => Number.isFinite(s.lotXY[i]?.x) && Number.isFinite(s.lotXY[i]?.y))) return;
  const buildings = current(s);
  const arrange = (order, pack) => {
    const placed = [];
    for (const b of order) {
      const check = field(placed);
      const p = (!pack && closest(check, b.mask, b)) || vacant(check, b, pack);
      if (p) placed.push({ ...b, x: p.x, y: p.y });
    }
    return placed;
  };
  let best = arrange(buildings, false);
  if (best.length < buildings.length) {
    const area = b => b.mask.reduce((n, v, i, a) => i % 3 === 2 ? n + v - a[i-1] : n, 0);
    const largeFirst = buildings.slice().sort((a, b) => area(b) - area(a));
    const tallFirst = buildings.slice().sort((a, b) => b.mask.length - a.mask.length);
    for (const pack of [0, 3, 7, 1, 5, 11, 15, 9, 13]) {
      const alt = arrange(pack & 8 ? tallFirst : largeFirst, pack);
      if (alt.length > best.length) best = alt;
      if (best.length === buildings.length) break;
    }
  }
  // 原版允许十九座大轮廓建筑同时挤在同一屏。实在放不下的旧建筑只求遮挡最少，不拆除。
  for (const b of buildings) if (!best.some(q => q.i === b.i)) {
    best.push({ ...b, ...leastOverlap(field(best), b.mask, b) });
  }
  for (const b of best) s.lotXY[b.i] = { x: b.x, y: b.y };
}
