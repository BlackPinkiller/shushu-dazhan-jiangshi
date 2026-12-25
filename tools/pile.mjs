// 只看尸墙：N 只一起压上来，没人开枪，多久堆到墙头、一步要几毫秒。node tools/pile.mjs [只数] [墙等级]
import { Sim, wallHOf } from '../src/sim.js';
const N = +process.argv[2] || 600, lv = +process.argv[3] || 0;
const s = new Sim(); s.wall = lv; s.wallH = wallHOf(lv); s.slots.forEach(q => { q.g = q.G = q.type = null; }); s.spawnX = s.viewR = 900 + lv * 60;
s.startNight(); s.plan.small = []; s.plan.T = 1e9; s.plan.tH = 0; s.plan.H = N; s.plan.dur = 12; s.plan.brute = .01; s.plan.run = .15; s.plan.gas = 0; s.phaseStep(0);
let worst = 0;
for (let k = 0; k <= 60 * 60; k++) {
  const t0 = performance.now(); s.step(); const d = performance.now() - t0; if (k > 120) worst = Math.max(worst, d); s.acc = (s.acc || 0) + d;
  if (k % 180 === 0) { let mx = 0; const prof = []; for (let x = 8; x < 700; x += 60) prof.push(Math.round(s.avTop(x))); console.log((k / 60).toFixed(0) + 's', 'n', s.n, '高', Math.round(s.pile * 100) + '%', 'over', s.over, '对', s.pairs, 'ms', (s.acc / 180).toFixed(2), prof.join(' ')); s.acc = 0; }
  if (s.phase === 'lost') { console.log('丢了', (k / 60).toFixed(1)); break; } s.ev.length = 0;
}
console.log('最慢一步', worst.toFixed(1));
