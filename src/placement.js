// 地块是吸附位置，能否放下按贴图实际轮廓判断。所有距离都用营地舞台坐标。
import { STEP, SHAPE } from './footprints.js';
import { SITE, toW, fixedAt, PXU } from './lot.js';

const W = 1600 / STEP, H = 900 / STEP;
const terrain = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (fixedAt(...toW((x + .5) * STEP, (y + .5) * STEP))) terrain[y * W + x] = 1;
}
const masks = new Map();
export function occupies(s, k, x, y) {
  const u = s.upOf(k), p = s.spotOf(k);
  const mask = footprint(k, u?.lv || s.bLv(k) || 1, !!u);
  const [a, b] = toW(p.x, p.y);
  const col = Math.floor((x - a) * PXU / STEP), row = Math.floor((b - y) * PXU / STEP);
  for (let i = 0; i < mask.length; i += 3) {
    if (row === mask[i] && col >= mask[i+1] && col < mask[i+2]) return true;
  }
  return false;
}
export function footprint(k, lv, work = false) {
  const type = k.split('_')[0];
  const key = type + Math.min(lv, ({ shop: 3, saw: 1, radio: 1 })[type] || lv);
  const id = type + lv + (work ? 'work' : '');
  if (!masks.has(id)) {
    const layers = [SHAPE[key]];
    if (work) {
      layers.push(SHAPE[key + 'work']);
      if (lv > 1) layers.push(footprint(k, lv - 1));
    }
    masks.set(id, layers.flat());
  }
  return masks.get(id);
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
function current(s, skip) {
  return Object.entries(s.at_).filter(([k]) => k !== skip).map(([k, i]) => {
    const u = s.upOf(k), lv = u?.lv || s.bLv(k) || 1;
    return { k, i, ...s.spotOf(k), mask: footprint(k, lv, !!u) };
  });
}
function cached(s, k) {
  const sig = JSON.stringify([s.at_, s.lotXY, s.b, s.ups.map(u => [u.k, u.lv])]);
  let c = cache.get(s);
  if (c?.sig !== sig) {
    c = { sig, spots: new Map() };
    cache.set(s, c);
  }
  if (!c.spots.has(k)) c.spots.set(k, { check: field(current(s, k)), choices: [] });
  return c.spots.get(k);
}

export function optionsFor(s, k, large) {
  const c = cached(s, k);
  if (c.ready) return c.choices;
  const taken = Object.values(s.at_), lv = s.bLv(k);
  const mask = footprint(k, lv || 1, !lv);
  const find = size => SITE.forEach((site, i) => {
    if (site.S !== size || taken.includes(i) || (site.n && k.split('_')[0] === 'med')) return;
    c.choices[i] = closest(c.check, mask, site);
  });
  if (!large) find('M');
  if (!c.choices.some(Boolean)) find('L');
  c.ready = true;
  return c.choices;
}

export function upgradeSpot(s, k) {
  const c = cached(s, k);
  if (!('upgrade' in c)) c.upgrade = closest(c.check, footprint(k, s.bLv(k) + 1, true), s.spotOf(k));
  return c.upgrade;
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
    const check = field(best);
    let pos = b, cost = Infinity;
    for (let y = 20; y < 900; y += STEP * 2) for (let x = 20; x < 1600; x += STEP * 2) {
      if (fixedAt(...toW(x, y))) continue;
      const score = check(b.mask, x, y, true) + Math.hypot(x - b.x, y - b.y) / 100;
      if (score < cost) { pos = { ...b, x, y }; cost = score; }
    }
    best.push(pos);
  }
  for (const b of best) s.lotXY[b.i] = { x: b.x, y: b.y };
}
