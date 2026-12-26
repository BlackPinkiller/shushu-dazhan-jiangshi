// 丧尸多的时候一步各花多少时间：node tools/crowd.mjs [同屏上限] [第几夜] [先跑多少秒]
import { performance as pf } from 'node:perf_hooks';
const [CAP = 8000, NIGHT = 60, SEC = 40] = process.argv.slice(2).map(Number); globalThis.TUNE = {};
const { Sim, SLOTS } = await import('../src/sim.js');
const G = ['m4a1', 'mk19', 'm249', 'gau19', 'm4a1', 'm249', 'm4a1', 'm32', 'gau19', 'rpoa', 'm4a1', 'm249', 'mk19', 'gau19', 'gdf', 'cram', 'cram', 'gdf', 'cram', 'bofors', 'm120', 'm252', 'm252', 'm120', 'm120', 'ntw', 'm82'];
const s = new Sim(); s.night = NIGHT; s.wall = 12; s.capFix = CAP; s.god = 1; s.wallH = 112 + 27 * 12; s.spawnX = 2460; s.viewR = 2320; for (const L of s.lights) L.r = 130;
G.forEach((g, i) => { const q = s.slots[i]; if (!q) return; q.g = q.G = q.type = null; s.done.add(g); s.arm(q, g, 0); if (!q.r) { const r = s.ratNew(q.type, .5); s.rats.push(r); q.r = r; } for (let j = 0; j < q.G.ld; j++) { const r = s.ratNew('loader', .5); s.rats.push(r); q.lds[j] = r; } }); s.tune();
s.startNight(); s.pt = s.plan.tH - 1; const D = {}; let on = 0; const wrap = k => { const f = s[k]; s[k] = function (...a) { if (!on) return f.apply(this, a); const t = pf.now(), r = f.apply(this, a); D[k] = (D[k] || 0) + pf.now() - t; return r; }; };
for (const k of ['wxStep', 'phaseStep', 'spawnStep', 'lightStep', 'eliteStep', 'bossStep', 'weaponStep', 'myStep', 'supStep', 'ratStep', 'birdStep', 'fieldStep', 'physics', 'statStep']) wrap(k); { const f = s.B.run; s.B.run = (...a) => { if (!on) return f(...a); const t = pf.now(), r = f(...a); D['其中碰撞'] = (D['其中碰撞'] || 0) + pf.now() - t; return r; }; }
const run = n => { const t = pf.now(); let w = 0; for (let i = 0; i < n; i++) { const a = pf.now(); s.step(); s.ev.length = 0; w = Math.max(w, pf.now() - a); } return [(pf.now() - t) / n, w]; };
let el = 0; const pl = []; while (el < SEC && s.phase === 'night') { run(60); el++; if (el % 4 === 0) pl.push(`${s.n}/${(s.pile * 100).toFixed(0)}%`); } on = 1; const [a, w] = run(120);
console.log(`同屏 ${s.n}（活 ${s.alive}） 第 ${s.night} 夜 尸潮 ${s.plan.H} 只 ${s.plan.dur.toFixed(0)} 秒，一步 ${a.toFixed(2)} ms 最慢 ${w.toFixed(1)}，接触 ${s.pairs}，打死 ${s.kills}，还没来 ${(s.queue[0]?.n || 0)}`); console.log('每四秒 同屏/尸墙：' + pl.join(' ')); console.log(Object.entries(D).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 120).toFixed(2)}`).join('  '));
