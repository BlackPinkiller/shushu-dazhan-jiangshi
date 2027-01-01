// 城防射界。角度是游戏里各类枪架的活动范围，向上为正。图鉴和实战共用同一套几何。
import { SLOTS } from './arms.js';
import { MUZ } from './muzzle.js';
import { RK, TYPES, clamp } from './base.js';

const deg = (lo, hi) => [lo * Math.PI / 180, hi * Math.PI / 180];
const mounts = {
  belt: deg(-28, 38), grenade: deg(-23, 40), aamg: deg(-18, 78),
  light: deg(-16, 78), aa: deg(-15, 80), rotary: deg(-17, 82),
  field: deg(0, 36), howitzer: deg(0, 46), recoilless: deg(0, 32),
  mortar: deg(45, 76), clip: deg(45, 70),
};
export function mountLimits(G) {
  if (G.cl === 'hmg') return G.line === 'gren' ? mounts.grenade : mounts.belt;
  if (G.cl === 'aa') {
    if (G.line === 'aamg') return mounts.aamg;
    if (G.id === 'cram' || G.id === 'pj11') return mounts.rotary;
    return G.kind === 'aa1' || G.id === 'zu23' || G.id === 'flak38' ? mounts.light : mounts.aa;
  }
  if (G.cl !== 'mort') return null;
  if (G.line === 'mortar') return mounts[G.kind];
  if (G.id === 'leig18' || G.id === 't92') return mounts.howitzer;
  return ['b10', 'spg9', 'm40rr', 'ontos'].includes(G.id) ? mounts.recoilless : mounts.field;
}

// 以转轴为原点，在目标所在的竖直平面里解炮管角度。炮管偏离转轴时也要按膛线检查墙沿。
export function directAngle(s, height, x, y, z) {
  const P = MUZ[s.g], k = RK * (s.sc || 1), px = s.x + P.p[0] * k, py = s.y + P.p[1] * k;
  const dx = x - px, dy = y - height - py, r = Math.hypot(dx, (z - s.z) * 170);
  if (dx <= 0 || r <= P.l * k) return null;
  const offset = (P.o || 0) * k, a = Math.atan2(dy, r) - Math.asin(offset / Math.hypot(r, dy));
  const limits = mountLimits(s.G);
  if (a < limits[0] || a > limits[1]) return null;
  if (x >= 0 && px < 0 && py * Math.cos(a) + offset < px * r / dx * Math.sin(a)) return null;
  return a;
}

// 后排必须越过前两排掩体和墙沿。和 shellY 一致，弹道高度为
// h + t*d - (h + t*D)*(d/D)^2，t 是出膛斜率，D 是炮口到落点的水平距离。
const cover = [[-104, 62], [-24, 60], [0, 0]];
function lobOrigin(s, height, a) {
  const P = MUZ[s.g], k = RK * (s.sc || 1), c = Math.cos(a), n = Math.sin(a);
  const x = P.tip ? P.tip[0] : P.p[0] + c * P.l - n * P.o;
  const y = P.tip ? P.tip[1] : P.p[1] + n * P.l + c * P.o;
  return { x: s.x + x * k, y: height + s.y + y * k, z: s.z };
}
function firstLanding(s, height, angle) {
  const q = lobOrigin(s, height, angle), t = Math.tan(angle);
  let first = 0;
  for (const [x, h] of cover) {
    const d = x - q.x, rise = q.y - height - h + t * d;
    if (d <= 0) continue;
    if (rise <= 0) return Infinity;
    first = Math.max(first, q.x + d * (t * d + Math.sqrt((t * d) ** 2 + 4 * rise * q.y)) / (2 * rise));
  }
  return first;
}

// 近距射击能收紧留给前排的安全距离，不能让炮弹穿过墙头。
export function lobMin(s, height, A) {
  const limit = firstLanding(s, height, mountLimits(s.G)[1]);
  const safe = s.G.line === 'mortar' ? A.W > 1 ? 150 : 100 : Math.max(120, limit / .75);
  return Math.max(limit, safe * (1 - (s.K?.fx?.min || 0)));
}

export function lobPath(s, height, x) {
  let [lo, hi] = mountLimits(s.G);
  if (firstLanding(s, height, hi) > x) return null;
  // 步兵炮走刚能越过掩体的低弧线，迫击炮走高弧线。
  if (s.G.line === 'mortar') {
    const q = lobOrigin(s, height, lo);
    lo = clamp(Math.atan2(4 * 330 - q.y, x - q.x), lo, hi);
  }
  if (firstLanding(s, height, lo) <= x) hi = lo;
  else for (let i = 0; i < 12; i++) {
    const a = (lo + hi) / 2;
    if (firstLanding(s, height, a) > x) lo = a;
    else hi = a;
  }
  const q = lobOrigin(s, height, hi);
  return { q, angle: hi, arc: (q.y + Math.tan(hi) * (x - q.x)) / 4 };
}

export function maxRange(sim, G, A, K) {
  // 先算弹药能到的极限。塔上射程只扩大远端，不把狙击近距离惩罚一起推远。
  if (G.line === 'snipe') return Math.min(sim.spawnX, sim.viewR * (1 + (K?.rng || 0)));
  if (G.kind === 'fire') {
    // 火流下落也能覆盖墙根，按高度扣除一部分水平射程。短管在高墙上仍有用。
    const rise = sim.wallH / (sim.wallH + A.rng);
    return A.rng * Math.sqrt(1 - rise * rise);
  }
  const lob = G.cl === 'mort' || ['stick', 'rg', 'lob', 'tube'].includes(G.kind);
  const far = (A.rng || G.rng || (G.cl === 'aa' || lob ? 1e4 : 1900)) * (1 + (K?.rng || 0));
  return lob || G.cl === 'aa' || G.cl === 'hmg' ? Math.min(far, sim.viewR) : far;
}

export function throwMin(sim, G, A, K, height = 0) {
  if (A.shot) return 0;
  const safe = 46 * (1 - (K?.fx?.min || 0));
  return G.kind === 'tube' ? Math.max(safe, (sim.wallH + height + 10) / Math.tan(.95) - 24) : safe;
}

// 精准受距离影响的枪可提前开火。节制射击只限制索敌，不会改变子弹的物理极限。
export const effectiveBands = G => G.cl === 'pistol' ? 1 : G.cl === 'smg' || G.cl === 'lmg' ? 2 : 3;
export function fireLimit(sim, G, A, K) {
  const max = maxRange(sim, G, A, K);
  const f = K?.fx;
  if (!f?.discipline && !(f?.thrifty && sim.res.ammo < sim.capR('ammo') * .1)) return max;
  const span = effectiveBands(G);
  return Math.min(max, sim.spawnX * span / 3 * (1 + (K?.rng || 0)));
}

// 图示取同一条道、平地普通丧尸的躯干中心。实际瞄准逐只代入高度和横向距离。
export function groundRange(sim, G, A = G.ammo[0], K) {
  const s = { g: G.id, G, x: G.x, y: SLOTS.find(q => q.row === G.L.row)?.y || 0, z: 0, K };
  let near = 0, far = maxRange(sim, G, A, K);
  if (G.cl === 'mort') near = lobMin(s, sim.wallH, A);
  else if (G.cl === 'aa' || G.cl === 'hmg') {
    let lo = 0, hi = far;
    while (hi - lo > .1) {
      const mid = (lo + hi) / 2;
      if (directAngle(s, sim.wallH, mid, TYPES[0].r * 2.1, 0) === null) lo = mid;
      else hi = mid;
    }
    near = hi;
  } else if (G.line === 'snipe') near = 10;
  else if (G.kind === 'stick' || G.kind === 'rg' || G.kind === 'lob' || G.kind === 'tube') near = throwMin(sim, G, A, K, K?.tower ? 108 : 0);
  return { near, far };
}

export function rangeBands(sim, G, A, K) {
  const { near } = groundRange(sim, G, A, K), far = fireLimit(sim, G, A || G.ammo[0], K), width = sim.spawnX / 3;
  return [0, 1, 2].map(i => ({
    start: clamp(near / width - i), end: clamp(far / width - i),
    power: G.bd ? clamp(G.bd.h[i] * G.bd.d[i]) : 1,
  }));
}
