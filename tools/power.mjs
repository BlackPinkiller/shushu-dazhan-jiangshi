// 量实战威力，写进 src/power.js（科技树上显示的数），再看科技树的先后排反了没有。node tools/power.mjs [只量哪条线，或者 sup]；改了 arms.js、support.js 的数据，插了新枪，就重跑
// 先后的办法跟战争雷霆一样：不看年代，看打起来怎么样。一把枪单独守 60 秒：尸潮从路那头跑过来，夹着重甲和巨汉。数普通丧尸打死几只、对高级丧尸打掉多少血，都折成一分钟
import { fork } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { fileURLToPath } from 'node:url';
const { Sim, GUN, SUP, LANES } = await import('../src/sim.js'); const { LINES, ROMAN } = await import('../src/arms.js'); const { SKILLS } = await import('../src/support.js');
const SEC = 60, WARM = 12, rnd = Math.random;
function field() { const s = new Sim(); s.night = 22; s.wall = 5; s.wallH = 247; s.viewR = 1960; s.spawnX = 2100; s.startNight(); s.mfx = {}; s.camp.mor = 50; s.fed = s.snack = 1; s.plan.small = []; s.plan.birds = []; s.plan.el = []; s.plan.T = s.plan.tH = 1e9; s.bossQ = []; s.light.off = true; s.god = true; for (const q of s.slots) { q.g = q.G = q.type = null; q.r = null; q.lds = [null, null]; } return s; }
function feed(s, big, k) { // 一直补：平时一千六百只，新来的从远处来；每 4 秒一只大的
  let al = 0; for (let i = 0; i < s.n; i++) if (!s.st[i]) al++; while (al < 1600 && s.n < 5200) { const i = s.add(rnd() < .15 ? 1 : 0, k ? 1150 + rnd() * 500 : 60 + rnd() * 1500, (rnd() * LANES) | 0); if (i < 0) break; s.sp[i] *= 1.9; al++; }
  if (big.t-- <= 0) { big.t = 16; let c = 0; for (let i = 0; i < s.n; i++) if (!s.st[i] && (s.type[i] === 2 || s.type[i] === 4)) c++; if (c < 14) { const i = s.add(big.k++ & 1 ? 4 : 2, 900 + rnd() * 300, (rnd() * LANES) | 0); if (i >= 0) big.m.set(s.id[i], [s.mhp[i], s.hp[i]]); } }
}
const mark = (s, big) => { const live = new Set(); for (let i = 0; i < s.n; i++) if (s.type[i] === 2 || s.type[i] === 4) { const q = big.m.get(s.id[i]); if (q) { live.add(s.id[i]); q[1] = s.st[i] ? 0 : Math.max(0, s.hp[i]); } } }, dmg = big => { let t = 0; for (const [m, h] of big.m.values()) t += m - h; return t; };
const keep = s => { s.over = 0; s.ev.length = 0; for (let i = 0; i < s.n; i++) if (s.x[i] < 40 && !s.st[i] && s.y[i] > s.wallH * .75) { s.x[i] = s.ax[i] = 1200 + rnd() * 300; s.y[i] = s.ay[i] = 12; } };
function gun(id, am) {
  const G = GUN[id], A = G.ammo[am]; if (A.lum) return [0, 0]; const s = field(), q = s.slots.find(q => q.row === G.L.row && !q.who); s.arm(q, id, am); q.r = s.ratNew(G.line, .5, { st: [5, 5, 5], tr: [] }); for (let j = 0; j < G.ld; j++) q.lds[j] = s.ratNew('loader', .5, { st: [5, 5, 5], tr: [] }); s.tune(); q.night = 0;
  const big = { t: 0, k: 0, m: new Map() }; let k0 = 0, d0 = 0, sh = 0; for (let k = 0; k < 60 * (SEC + WARM); k++) { if (k % 15 === 0) feed(s, big, k); const b = q.bn; s.step(); if (q.bn > b) sh += q.bn - b; if (k % 3 === 0) mark(s, big); keep(s); if (k === WARM * 60) { k0 = s.kills; d0 = dmg(big); sh = 0; } } return [s.kills - k0, dmg(big) - d0, sh];
}
function sup(id) { const K = SUP[id], s = field(), big = { t: 0, k: 0, m: new Map() }; s.done.add(id); s.sup[K.line] = id; s.sown[id] = 1; for (let k = 0; k < 60 * 22; k++) { if (k % 15 === 0) feed(s, big, k); s.step(); keep(s); if (k % 3 === 0) mark(s, big); }
  const k0 = s.kills, d0 = dmg(big); s.use(K.line, 420, .5); for (let k = 0; k < 60 * 26; k++) { if (k % 15 === 0) feed(s, big, 1); s.step(); if (k % 3 === 0) mark(s, big); keep(s); } return [s.kills - k0, dmg(big) - d0, 0]; }
// 一发炮弹落进挤满的人堆里炸死几只
function shell(K) { const s = field(); for (let i = 0; i < 1600; i++) s.add(0, 60 + rnd() * 900, (rnd() * LANES) | 0); for (let k = 0; k < 150; k++) { s.step(); s.ev.length = 0; } const k0 = s.kills; if (K.sub) { s.scatter(K, 420, .5, 'barrage'); for (let k = 0; k < 40; k++) { s.step(); s.ev.length = 0; } } else s.bang(420, 10, .5, K.W, K.N, 'barrage'); return [s.kills - k0, 0, 0]; }
if (process.send) process.on('message', j => process.send([j, j.shell ? shell(SUP[j.shell]) : j.sup ? sup(j.sup) : gun(j.id, j.am)]));
else {
  const only = process.argv[2], J = [], R = {}, N = 3; for (const l of LINES) if (!only || only === l.id) for (const g of l.guns) g.ammo.forEach((_, am) => { for (let r = 0; r < N; r++) J.push({ id: g.id, am }); }); if (!only || only === 'sup') for (const id in SUP) for (let r = 0; r < N; r++) { J.push({ sup: id }); if (SUP[id].W && !SUP[id].fly) J.push({ shell: id }); }
  const W = Math.max(2, Math.min(7, cpus().length - 6)); let live = W; const go = c => { const j = J.pop(); if (j) c.send(j); else { c.kill(); if (!--live) show(); } }; for (let i = 0; i < W; i++) { const c = fork(fileURLToPath(import.meta.url)); c.on('message', ([j, r]) => { const k = j.shell ? '一发 ' + j.shell : j.sup || j.id + '.' + j.am, q = R[k] ||= [0, 0, 0]; for (let i = 0; i < 3; i++) q[i] += r[i] / N; go(c); }); go(c); }
  // 分数：普通丧尸占七成、高级丧尸占三成；狙击手本来就是打大的，倒过来。弹药随便换，所以取最好的那种
  const score = ([k, d], w) => Math.pow(k + 5, 1 - w) * Math.pow(d / 40 + 5, w);
  const show = async () => {
    const line = (name, T) => { console.log('\n' + name); let last = -1, bad = 0; T.forEach(([g, v, tx]) => { const o = !g.bp && v < last * .9; if (o) bad = 1; if (!g.bp) last = Math.max(last, v); console.log(`${o ? '✗' : ' '} ${v.toFixed(0).padStart(5)}  ${ROMAN[g.rank]}${g.bp ? ' 图纸' : ''}  ${g.name}（${g.year}）  ${tx}`); }); if (bad) console.log('  ✗ 排在后面的反而不如前面的，去改先后表'); };
    for (const l of LINES) if (!only || only === l.id) line(l.name, l.guns.map(g => [g, Math.max(...g.ammo.map((A, i) => A.lum ? 0 : score(R[g.id + '.' + i], l.id === 'snipe' ? .7 : .3))), g.ammo.map((A, i) => A.lum ? '' : `${A.name} ${R[g.id + '.' + i][0].toFixed(0)}/${R[g.id + '.' + i][1].toFixed(0)}`).join('；')]));
    if (!only || only === 'sup') for (const L of new Set(Object.values(SUP).map(q => q.line))) line(SKILLS[L].name + '（按冷却折成一分钟）', Object.values(SUP).filter(q => q.line === L).map(q => { const m = 60 / q.cd, [k, d] = R[q.id]; return [q, score([k * m, d * m], .3), `一次 ${k.toFixed(0)}/${d.toFixed(0)}`]; }));
    const old = await import('../src/power.js'), P = {}, S = { ...old.SHELL }, V = { ...old.VOLLEY }; for (const id in GUN) P[id] = GUN[id].ammo.map((A, i) => { const q = R[id + '.' + i]; return q ? [GUN[id].kind === 'fire' || !q[2] ? 0 : +(q[0] / q[2]).toFixed(2), Math.round(q[0]), Math.round(q[1])] : old.POWER[id]?.[i] || [0, 0, 0]; }); for (const id in SUP) { if (R[id]) V[id] = [Math.round(R[id][0]), Math.round(R[id][1])]; if (R['一发 ' + id]) S[id] = Math.round(R['一发 ' + id][0]); }
    writeFileSync(new URL('../src/power.js', import.meta.url), '// node tools/power.mjs 量出来的，别手改。每种弹药：[一发放倒几只, 一分钟放倒几只, 一分钟对高级丧尸打掉多少血]\nexport const POWER = ' + JSON.stringify(P) + ';\n// 支援装备：一发炮弹放倒几只；放一次一共放倒几只、对高级丧尸打掉多少血\nexport const SHELL = ' + JSON.stringify(S) + ';\nexport const VOLLEY = ' + JSON.stringify(V) + ';\n');
  };
}
