// 每把枪、每种弹药在人堆里打，量一发放倒几只、一分钟放倒几只，写进 src/power.js（研发线上显示的就是这个数）。改了 arms.js 的数据就重跑：node tools/power.mjs
import { fork } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { fileURLToPath } from 'node:url';
const { Sim, GUN, SUP, LANES } = await import('../src/sim.js');
const fresh = () => { const s = new Sim(); s.night = 2; s.wall = 4; s.wallH = 220; s.viewR = 1290; s.spawnX = 1430; s.startNight(); s.plan.small = []; s.plan.birds = []; s.plan.T = s.plan.tH = 1e9; s.light.off = true; return s; };
function gun(id, am) {
  const s = fresh(); for (const q of s.slots) { q.g = q.G = q.type = null; } const G = GUN[id], q = s.slots.find(q => q.row === G.L.row && !q.who); s.arm(q, id, am); for (const k of s.slots) { k.r = null; k.lds = [null, null]; } q.r = s.ratNew(G.line, .5, { st: [5, 5, 5], tr: [] }); for (let j = 0; j < G.ld; j++) q.lds[j] = s.ratNew('loader', .5, { st: [5, 5, 5], tr: [] }); s.tune(); const A = G.ammo[am]; if (A.lum) return [0, 0];      // 普通的一只鼠，1 级
  const fill = () => { while (s.alive < 1100 && s.n < 3600) { const i = s.add(0, 60 + Math.random() * 1000, (Math.random() * LANES) | 0); if (i < 0) break; s.alive++; } }; let sh = 0, k0 = 0; const SEC = 45;
  for (let k = 0; k < 60 * SEC; k++) { if (k % 15 === 0) fill(); const b = q.bn; s.step(); if (q.bn > b) sh += q.bn - b; s.ev.length = 0; s.over = 0; if (k === 300) { k0 = s.kills; sh = 0; } for (let i = 0; i < s.n; i++) if (s.x[i] < 60 && !s.st[i] && s.y[i] > 90) s.x[i] = 900; }
  const n = s.kills - k0; return [G.kind === 'fire' ? 0 : +(n / Math.max(1, sh)).toFixed(2), Math.round(n / ((SEC - 5) / 60))];
}
function shell(K) { let t = 0; for (let r = 0; r < 4; r++) { const s = fresh(); for (const q of s.slots) q.g = q.G = q.type = null; for (let i = 0; i < 1600; i++) s.add(0, 60 + Math.random() * 900, (Math.random() * LANES) | 0); for (let k = 0; k < 150; k++) { s.step(); s.ev.length = 0; } const k0 = s.kills; if (K.sub) { s.scatter(K, 420, .5, 'barrage'); for (let k = 0; k < 40; k++) { s.step(); s.ev.length = 0; } } else s.bang(420, 10, .5, K.W, K.N, 'barrage'); t += s.kills - k0; } return Math.round(t / 4); }
if (process.send) process.on('message', j => { process.send(j.sk ? [j, shell(SUP[j.sk])] : [j, gun(j.id, j.am)]); });
else {
  const J = [...Object.values(GUN).flatMap(g => g.ammo.map((_, am) => ({ id: g.id, am }))), ...Object.keys(SUP).filter(k => SUP[k].W && !SUP[k].fly).map(sk => ({ sk }))].reverse(), P = {}, S = {}; let live = 0;
  const go = c => { const j = J.pop(); if (j) c.send(j); else { c.kill(); if (!--live) { const o = Object.fromEntries(Object.keys(GUN).map(k => [k, P[k]])); writeFileSync(new URL('../src/power.js', import.meta.url), '// node tools/power.mjs 量出来的，别手改：每种弹药 [一发放倒几只, 一分钟放倒几只]；支援装备是一发几只\nexport const POWER = ' + JSON.stringify(o) + ';\nexport const SHELL = ' + JSON.stringify(S) + ';\n'); for (const k in o) console.log(k.padEnd(9), JSON.stringify(o[k])); console.log(S); } } };
  for (let i = 0; i < Math.min(16, cpus().length - 4); i++) { live++; const c = fork(fileURLToPath(import.meta.url)); c.on('message', ([j, r]) => { if (j.sk) S[j.sk] = r; else (P[j.id] ||= [])[j.am] = r; go(c); }); go(c); }
}
