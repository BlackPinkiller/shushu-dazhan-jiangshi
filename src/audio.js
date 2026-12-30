// 放声音：波形在 sfx.js 一段段算好（每样几个样子，随机挑），这里管多响、偏左偏右、回响。钟、号、界面这些小声音直接用振荡器
import * as F from './sfx.js'; import { SET, onPref } from './prefs.js';
// 三条线：战斗、环境、界面，各有各的音量，再一起过主音量。out、wet 是眼下这一声走的那条
let ac = null, top, out, wet = [], line = {}, VL = 0, VW = 1600, noiseB, loops = {}, muted = false, held = false, away = false, peek = 0, salvo = 0, salvoT = -1; const R = Math.random, rr = (a, b) => a + (b - a) * R();
export const snd = {
  get on() { return !!ac; }, 
  start() { if (ac) { ac.resume().catch(() => {}); return; }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try { ac = new Context(); } catch { return; }
    const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .005; c.release.value = .18; top = ac.createGain(); top.gain.value = loud(); top.connect(c);
    const soft = ac.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); } soft.curve = cv; c.connect(soft); soft.connect(ac.destination);        // 顶上软着压，不破音
    const far = ac.createConvolver(); far.normalize = false; far.connect(top);
    for (const k of ['war', 'env', 'ui']) { const o = ac.createGain(), s = ac.createGain(); o.gain.value = s.gain.value = SET[k] ** 2; o.connect(top); s.connect(far); line[k] = { o, s, wet: [.1, .2, .36, .62].map(v => { const g = ac.createGain(); g.gain.value = v; g.connect(s); return g; }) }; } out = line.war.o; wet = line.war.wet;        // 野外的回响，大家共用一个
    noiseB = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .5 + b * 4; }
    const moan = loops.moan = ac.createGain(); moan.gain.value = 0; moan.connect(out);
    // 费时间的排着队，另一个线程一样样算好送回来；开不了线程就在这边一次一小口
    const sr = ac.sampleRate, J = [], Y = [], buf = (d, r = sr) => { const B = ac.createBuffer(1, d.length, r); B.getChannelData(0).set(d); return B; }, lay = (k, r = sr) => d => { (bank[k] ||= []).push(buf(d, r)); };
    // 循环放的：一段首尾接得上的，两条错开、快慢差一点，听不出在重复
    const loop = (k, job, r, two) => { const g = k === 'moan' ? moan : loops[k] = ac.createGain(); if (g !== moan) { g.gain.value = 0; g.connect(line[/rain|pour|gale/.test(k) ? 'env' : 'war'].o); } J.push([job, d => { const B = buf(d, r); for (const [v, p] of two) { const s = ac.createBufferSource(); s.buffer = B; s.loop = true; s.playbackRate.value = v; s.connect(p ? side(p, g) : g); s.start(0, R() * B.duration); } }]); };
    for (const k of [0, 1]) J.push([['yard', sr, k], d => { Y.push(d); if (k) { const B = ac.createBuffer(2, Y[0].length, sr); Y.forEach((d, i) => B.getChannelData(i).set(d)); far.buffer = B; } }]);
    loop('moan', ['herd'], 24000, [[.94, -.4], [1.06, .4]]); loop('rain', ['downpour', 0], 24000, [[.94, -.6], [1.05, .6]]); loop('pour', ['downpour', 1], 24000, [[.95, -.5], [1.06, .5]]); loop('gale', ['gust'], 24000, [[.96, -.5], [1.05, .5]]); loop('fire', ['blaze', sr, 0], sr, [[.94, 0], [1.05, 0]]); loop('jet', ['blaze', sr, 1], sr, [[.94, 0], [1.05, 0]]);
    for (let v = 0; v < 2; v++) { for (const W of BLAST) J.push([['blast', sr, W], lay('b' + W)]); J.push([['flesh', sr], lay('fl')], [['flesh', sr, 1], lay('hd')], [['dirt', sr], lay('dt')]); } for (let i = 0; i < 8; i++) J.push([['groan', 24000], lay('gr', 24000)]);
    let cur = null, w = null; const here = () => { cur ||= J.shift(); if (!cur) return 0; const [[k, ...a], f] = cur; cur = null; f(F.JOB[k](...a)); return 1; }, slow = () => { if (here()) setTimeout(slow, 24); }, go = () => { cur = J.shift(); if (cur) w.postMessage(cur[0]); else { w.terminate(); w = null; } };
    this.warm = () => { w?.terminate(); w = null; while (here()); };
    try { w = new Worker(URL.createObjectURL(new Blob([`const M = import(${JSON.stringify(F.HERE)}); M.catch(() => postMessage(0)); onmessage = async e => { const [k, ...a] = e.data, d = (await M).JOB[k](...a); postMessage(d, [d.buffer]); };`], { type: 'text/javascript' }))); w.onmessage = e => { if (!w) return; if (!e.data) { w.terminate(); w = null; return slow(); } const f = cur[1]; cur = null; f(e.data); go(); }; w.onerror = () => { w?.terminate(); w = null; slow(); }; go(); } catch { w = null; slow(); }
    const r = loops.rum = ac.createGain(); r.gain.value = 0; const rb = ac.createBiquadFilter(); rb.type = 'lowpass'; rb.frequency.value = 85; src(true).connect(rb); rb.connect(r); r.connect(out); },
  view(l, w) { VL = l; VW = w; },        // 镜头看着哪一段，声音照这个分左右；画面外的远、小
  mute(v) { muted = v; tune(); },
  hold(v) { held = v; tune(); },        // 暂停、切到后台
  // 调音量的时候放一声听听；暂停着也放一小会儿
  taste(k) { if (!ac) return; clearTimeout(peek); peek = setTimeout(() => { peek = 0; tune(); }, 1500); tune(); if (k === 'env') this.bird(); else if (k === 'ui') this.done(); else this.boom(.17); },
  level(k, v) { if (ac) loops[k].gain.setTargetAtTime(v, ac.currentTime, .25); },
  // 打得快的枪听不出一发一发，是连着撕开的一条：照这支枪自己的声音、自己的射速排好一圈循环放
  rip(k, v, hz, G) { if (!ac) return; const S = rips[k] ||= {}, id = v ? G.id : ''; if (v && !S[id]) { const g = ac.createGain(), s = ac.createBufferSource(), d = F.burst(ac.sampleRate, prop(G), hz), B = ac.createBuffer(1, d.length, ac.sampleRate); B.getChannelData(0).set(d); g.gain.value = 0; s.buffer = B; s.loop = true; s.connect(g); g.connect(out); g.connect(wet[1]); s.start(); S[id] = g; } for (const q in S) S[q].gain.setTargetAtTime(q === id ? v * VOL.rip : 0, ac.currentTime, q === id ? .012 : .03); },
  gun(G, x) { if (!ac || G.rpm > 1100) return; if (G.line === 'gren') return this.toss(1, x); const k = prop(G), sn = G.kind === 'snipe', one = G.rpm < 100, bolt = /^(gew98|ntw|leef|mosin|awm)/.test(G.id); if (!ok(one ? .035 : .045, G.L.id)) return; put(bake('g' + G.id, 4, r => F.shot(r, k, !bolt)), VOL.gun * k ** .5 * (sn ? 1.7 : one ? 1.3 : 1), { x, wet: sn || k > 2 ? 2 : one ? 1 : 0, rate: rr(.96, 1.04) });
    if (bolt && ok(.3, 'bolt')) put(bake('bolt', 3, r => F.clack(r, [[.03, 1900, .5], [.13, 1500, .9], [.38, 1650, .8], [.47, 2100, .5]])), .035, { x, at: .45 }); else if (k < 2 && R() < .35 && ok(.14, 'br')) put(bake('br', 4, F.brass), .014, { x, at: rr(.35, .7), rate: rr(.8, 1.2) }); },
  // 换弹匣、上弹链；加兰德打空了漏夹弹出来，叮一声
  reload(G) { if (!ac || !G || G.L.id === 'aa' && G.rpm < 200 || G.kind === 'fire') return; if (G.id === 'm1' && ok(.25, 'pg')) tone('sine', 2780, 2760, ac.currentTime, .4, .035, .001); if (ok(.5, 'rl')) put(bake('rl', 4, r => F.clack(r, [[.04, 1500, .5], [rr(.34, .46), 1250, .9], [rr(.62, .7), 1900, .6], [.76, 1600, .8]])), .042, { at: .1 }); },
  // 爆炸照装药：小的脆、短，大的沉、长，后面拖着土块落地
  boom(W = 1, x) { if (!ok(W < .1 ? .05 : .035, 'b')) return; const q = Math.log(W); let c = BLAST[0]; for (const b of BLAST) if (Math.abs(Math.log(b) - q) < Math.abs(Math.log(c) - q)) c = b; put(bake('b' + c, 2, r => F.blast(r, c)), Math.min(1, VOL.boom * W ** .2), { x, wet: W > 2 ? 3 : 2, rate: Math.min(1.25, Math.max(.8, (c / W) ** .22)) * rr(.93, 1.07) }); },
  pop(x) { if (ok(.055, 'pp')) put(bake('b' + BLAST[0], 2, r => F.blast(r, BLAST[0])), VOL.boom * .16, { x, wet: 1, rate: rr(.95, 1.25) }); },
  flak(x) { if (ok(.07, 'fl')) put(bake('b' + BLAST[1], 2, r => F.blast(r, BLAST[1])), VOL.boom * .26, { x, wet: 2, rate: rr(.9, 1.1), lp: 2600 }); },
  rocket(x) { if (!ac) return; put(bake('rk', 2, r => F.jet(r)), .17, { x, wet: 2, rate: rr(.93, 1.07) }); },
  // 步兵炮：近处开炮，又脆又沉的一声
  cannon(k = 1, x) { if (!ok(.05, 'cn')) return; put(bake('cn' + Math.round(k * 4), 3, r => F.shot(r, 3.2 + 1.6 * k, true)), .15 + .05 * k, { x, wet: 2, rate: rr(.94, 1.05) }); put(bake('b0.17', 2, r => F.blast(r, .17)), .1 * k, { x, wet: 2, rate: rr(.9, 1.05) }); },
  // 斯图卡的啸叫：越扎越高，拉起来又低下去
  siren(i = 0) { if (!ac) return; const t = ac.currentTime + rr(0, .05), g = ac.createGain(), b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.15 / (1 + i * .4), t + .5); g.gain.setValueAtTime(.15 / (1 + i * .4), t + 1.35); g.gain.exponentialRampToValueAtTime(.001, t + 2.6); b.connect(g); g.connect(out); g.connect(wet[2]); for (const f of [330, 336, 662]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .7, t); o.frequency.exponentialRampToValueAtTime(f * 1.75, t + 1.3); o.frequency.exponentialRampToValueAtTime(f * .8, t + 2.5); const k = ac.createGain(); k.gain.value = f > 600 ? .12 : .3; o.connect(k); k.connect(b); o.start(t); o.stop(t + 2.7); } },
  // 城门开了、哨子响、步话机里有人说话
  gate() { if (!ac) return; const t = ac.currentTime; nb(t, .5, 300, .16, 'lowpass', .05, 160); tone('sawtooth', 92, 74, t + .1, .7, .03, .1); }, whistle() { if (!ac) return; const t = ac.currentTime; for (const [a, d] of [[0, .16], [.22, .42]]) { tone('sine', 2350, 2450, t + a, d, .035, .02); tone('sine', 2310, 2400, t + a, d, .025, .02); } },
  radioIn() { if (!ac) return; const t = ac.currentTime; nb(t, .5, 2200, .05, 'bandpass', .02); tone('square', 1180, 1180, t + .06, .07, .018); tone('square', 1480, 1480, t + .18, .1, .018); },
  whoosh() { if (!ok(.2, 'wh')) return; const t = ac.currentTime; nb(t, .7, 420, .3, 'lowpass', .09, 160); nb(t, .4, 1200, .08, 'bandpass', .06, 500); },
  done() { if (!ac) return; const t = ac.currentTime; [523, 659, 784].forEach((f, i) => tone('triangle', f, f, t + i * .09, .3, .09)); },
  toss(m, x) { if (!ac) return; if (!m) nb(ac.currentTime, .16, 900, .05, 'bandpass', .06); else if (ok(.05, 'to')) put(bake('lob', 4, r => F.tube(r, rr(180, 230), .8)), .055, { x, wet: 1, rate: rr(.95, 1.06) }); },
  hiss() { if (!ok(1, 'hi')) return; nb(ac.currentTime, 1.6, 3600, .06, 'highpass', .08); },
  caw(n = 1) { if (!ok(.35, 'cw')) return; let a = 0; for (let i = 0; i < n + (R() * 2 | 0); i++) { put(bake('cw', 5, r => F.caw(r), 24000), rr(.02, .034), { at: a, wet: 2, rate: rr(.92, 1.08) }); a += rr(.24, .4); } },
  // 几门炮常常同一瞬间打第一发：错开一点、后面的轻一点，不然叠成很大的一声
  launch(k = 1, x) { if (!ac) return; const t = ac.currentTime; salvo = t - salvoT < .3 ? salvo + 1 : 0; salvoT = t; if (salvo < 5) put(bake('tb' + k, 4, r => F.tube(r, 118 / k)), .135 * .8 ** salvo, { x, at: salvo * rr(.05, .1), wet: 1, rate: rr(.9, 1.1) }); },
  // 大炮打过来：远处先闷闷一响，再是空气被撕开的一阵；航弹带哨音；喀秋莎一发接一发地尖叫着冲出去
gunfar(K) { if (ac && !K.rocket && !K.drop && ok(.05, 'gf')) put(bake('b8', 2, r => F.blast(r, 8)), .22, { wet: 3, lp: 230, rate: rr(.95, 1.05) }); },
  inc(K) { if (!ac) return; if (K.rocket) { put(bake('ks', 3, r => F.incoming(r, 1.25, 1500, 1.6)), .07, { wet: 2, rate: rr(.9, 1.1) }); put(bake('rk', 2, r => F.jet(r)), .10, { at: .2, wet: 3, rate: rr(.8, .95) }); return; }
    const f = Math.round(1500 / Math.sqrt(K.big)); put(bake('in' + f + (K.drop ? 'd' : ''), 2, r => F.incoming(r, K.drop ? 1.7 : .85, f, K.drop ? 1 : 0)), .13 + .03 * K.big, { wet: 1, rate: rr(.94, 1.06) }); },
  // 打中了什么：1 肉、2 3 铁、0 土
  hit(h = 1, x, at = 0) { if (h === 1 ? ok(.05, 'h') : ok(.09, 'h' + h)) h === 1 ? put(bake('fl', 5, F.flesh), rr(.032, .055), { x, at, rate: rr(.85, 1.15) }) : h ? put(R() < .15 ? bake('rc', 3, r => F.clang(r, 1)) : bake('cl', 4, r => F.clang(r, 0)), .05, { x, at, wet: 1, rate: rr(.85, 1.2) }) : put(bake('dt', 4, F.dirt), .055, { x, at, rate: rr(.85, 1.2) }); },
  gas(x) { if (!ok(.08, 'g')) return; put(bake('b' + BLAST[1], 2, r => F.blast(r, BLAST[1])), .22, { x, wet: 1, lp: 1500, rate: rr(.8, .95) }); if (ok(.9, 'gs')) nb(ac.currentTime + .05, 1.3, 2600, .035, 'bandpass', .1, 900); },
  // 支援：飞机从左到右掠过去、盘旋的低鸣、军号、水、推土机、收音机
  plane(id, orbit) { if (!ac) return; const t = ac.currentTime, jet = id === 'a10', T = orbit ? 14 : 3.4, g = ac.createGain(), b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = jet ? 2600 : 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(jet ? .2 : .13, t + (orbit ? 2 : 1.3)); g.gain.setValueAtTime(jet ? .2 : .13, t + T - 1.6); g.gain.linearRampToValueAtTime(0, t + T); b.connect(g); g.connect(out);
    for (const f of jet ? [310, 623] : [88, 91.5, 176]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.12, t); if (!orbit) { o.frequency.setValueAtTime(f * 1.12, t + 1.2); o.frequency.linearRampToValueAtTime(f * .84, t + 2); } const k = ac.createGain(); k.gain.value = jet ? .12 : .3; o.connect(k); k.connect(b); o.start(t); o.stop(t + T); } if (jet) nb(t, T, 1800, .16, 'lowpass', 1.2, 700); },
  horn() { if (!ac) return; const t = ac.currentTime; for (const [a, f, d] of [[0, 392, .16], [.18, 392, .1], [.3, 523, .16], [.48, 659, .5]]) { tone('sawtooth', f, f, t + a, d, .05); tone('triangle', f, f, t + a, d, .07); } },
  water(T) { if (!ac) return; const t = ac.currentTime; nb(t, T, 1900, .16, 'bandpass', .3, 1500); nb(t, T, 480, .16, 'lowpass', .3, 420); },
  engine() { if (!ac) return; const t = ac.currentTime; tone('sawtooth', 46, 62, t, 7.5, .12); tone('square', 31, 40, t, 7.5, .06); nb(t, 7, 260, .12, 'lowpass', .5, 200); },
  radio(T) { if (!ac) return; const t = ac.currentTime; for (let a = 0; a < T; a += 1.1) { tone('square', 740, 1080, t + a, .5, .012); tone('square', 1080, 740, t + a + .5, .5, .012); } },
  far(bird = 0) { if (ac) put(bake('far' + bird, 3, r => F.howl(r, 1), 12000), bird ? .02 : .034, { wet: 3, rate: bird ? 1.5 : rr(.5, .62), lp: 520 }); },        // 远处的吼声：放慢、闷、拖着回音
  howl(big = 0) { if (ok(.2, 'hw')) put(bake('hw' + (big ? 1 : 0), 3, r => F.howl(r, big), 24000), big ? .04 : .036, { wet: 2, rate: rr(.93, 1.08) }); },
  raise() { if (ok(.4, 'ra')) put(bake('ra', 2, r => F.voice(r, 1.6, [84, 96, 80, 58], [[[420, 620, 380], 100, 1], [[900, 1150, 820], 150, .6], [[2200, 2300], 260, .2]], { br: .35, ro: .75, at: .12, rl: .5, jit: .07, drive: 2 }), 24000), .038, { wet: 2 }); },
  spit() { if (!ok(.1, 'sp')) return; const t = ac.currentTime; nb(t, .26, 900, .14, 'bandpass', .01, 380); tone('sine', 190, 90, t, .2, .07); },
  fizz() { if (!ok(.12, 'fz')) return; const t = ac.currentTime; nb(t, .9, 5200, .06, 'highpass', .01, 3000); nb(t, .12, 700, .12, 'lowpass', .002); },
  head(x) { if (ok(.05, 'hd')) put(bake('hd', 4, r => F.flesh(r, 1)), .13, { x, rate: rr(.88, 1.14) }); },
  ping(x) { if (ok(.09, 'pg')) put(bake('cl', 4, r => F.clang(r, 0)), .09, { x, wet: 1, rate: rr(.85, 1.2) }); },
  thud(p = 300, x) { if (ok(.06, 't')) put(bake('tp', 3, F.thump), .36 * Math.min(1, p / 500), { x, wet: 1, rate: rr(.9, 1.1) }); },
  glare() { if (!ac) return; const t = ac.currentTime; nb(t, .09, 900, .45, 'lowpass', .002); tone('square', 70, 58, t, .12, .22); const o = ac.createOscillator(), o2 = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.setValueAtTime(60, t); o.frequency.linearRampToValueAtTime(100, t + .5); o2.frequency.setValueAtTime(121, t); o2.frequency.linearRampToValueAtTime(201, t + .5); b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(400, t); b.frequency.linearRampToValueAtTime(1500, t + .7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .3); g.gain.setValueAtTime(.13, t + 4.6); g.gain.linearRampToValueAtTime(0, t + 5.5); o.connect(b); o2.connect(b); b.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + 5.6); o2.stop(t + 5.6); },
  // 打雷：k 多近。近的先是噼啪一声撕开，远的只剩后头滚过去的闷响
  thunder(k = .6) { if (!ac) return; const v = Math.min(1.2, k); if (k > 1) { put(bake('zap', 2, r => F.clack(r, [[.001, 5200, 1], [.02, 3900, .9], [.045, 4600, .8], [.09, 2900, .9]])), .5, { wet: 3 }); put(bake('b3', 2, r => F.blast(r, 3)), .34, { wet: 3, rate: rr(.9, 1.05) }); } put(bake('thd', 3, r => rumble(r)), .5 * v, { wet: 2, rate: rr(.85, 1.1), lp: k > 1 ? 0 : 420 + 500 * k }); },
  bell() { if (!ac) return; for (let i = 0; i < 6; i++) { const t = ac.currentTime + i * .62; for (const [m, a, d] of [[1, .17, 1.7], [2.01, .10, 1.1], [2.76, .08, .8], [5.4, .04, .35]]) tone('sine', 392 * m, 390 * m, t, d, a, .002); nb(t, .03, 3200, .10, 'highpass', .001); } },
  heart() { if (!ac) return; const t = ac.currentTime; tone('sine', 62, 40, t, .16, .55); tone('sine', 54, 36, t + .2, .2, .42); },
  growl(k = 1) { if (ok(.4, 'gw')) put(bake('gr', 8, r => F.groan(r), 24000), .3 * k, { wet: 2, lp: 900, rate: rr(.4, .5) }); },        // Boss 蓄力：压得很低的一声
  groan(k = 1) { if (ok(.5, 'gr')) put(bake('gr', 8, r => F.groan(r), 24000), rr(.026, .05) * k, { x: VL + VW * rr(.35, 1.15), wet: 1, rate: rr(.86, 1.16) }); },
  buy(big) { if (!ac) return; const t = ac.currentTime; nb(t, .04, 2400, .16, 'bandpass', .001); tone('triangle', big ? 330 : 440, big ? 330 : 440, t + .02, .12, .12); tone('triangle', big ? 495 : 660, big ? 495 : 660, t + .09, .2, .12); if (big) { nb(t, .3, 240, .5, 'lowpass', .003); } },
  no() { if (!ac) return; tone('square', 130, 110, ac.currentTime, .09, .05); },
  dawn() { if (!ac) return; const t = ac.currentTime; [[196, 0], [246.9, .5], [293.7, 1], [392, 1.6], [493.9, 2.3]].forEach(([f, d]) => { for (const x of [.997, 1.003]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * x; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.055, t + d + 1.3); g.gain.linearRampToValueAtTime(0, t + 7.5); o.connect(g); g.connect(out); o.start(t + d); o.stop(t + 7.6); } }); },
  bird() { if (!ac) return; let t = ac.currentTime; const f = rr(2100, 3400); for (let i = 0, n = 2 + R() * 4 | 0; i < n; i++) { tone('sine', f * rr(.92, 1.1), f * rr(1, 1.35), t, .08, .025, .01); t += rr(.09, .17); } },
  lost() { if (!ac) return; const t = ac.currentTime; [[174.6, 0], [155.6, .5], [130.8, 1.1]].forEach(([f, d]) => { tone('triangle', f, f * .99, t + d, 1.8, .16, .05); tone('triangle', f * 1.19, f * 1.18, t + d, 1.6, .08, .05); }); },
};
// 这几样不算战斗：天上地下的归环境，买东西、到点了这些归界面
for (const [k, L] of [['env', ['bird', 'thunder', 'gate', 'whistle']], ['ui', ['buy', 'no', 'done', 'radioIn', 'dawn', 'lost']]]) for (const n of L) { const f = snd[n]; snd[n] = function (...a) { if (!ac) return; const o = out, w = wet; out = line[k].o; wet = line[k].wet; try { return f.apply(this, a); } finally { out = o; wet = w; } }; }
// 耳朵听的响是按倍数算的，滑杆拉到一半就取平方
function loud() { return muted || !SET.snd || (held || away) && !peek ? 0 : .8 * SET.all ** 2; }
function tune() { if (!ac) return; const t = ac.currentTime; top.gain.setTargetAtTime(loud(), t, .05); for (const k in line) for (const g of [line[k].o, line[k].s]) g.gain.setTargetAtTime(SET[k] ** 2, t, .03); }
onPref(tune); if (globalThis.document) for (const [e, v] of [['blur', true], ['focus', false]]) addEventListener(e, () => { away = v && !!SET.away; tune(); });
const VOL = { gun: .092, boom: .46, rip: .42 }, BLAST = [.012, .05, .17, 1, 3, 8, 30], bank = {}, rips = {}, busy = [];
// 火药多少的立方根：口径平方乘壳长，7.92×57 算 1
const prop = G => { const m = /([\d.]+)×(\d+)/.exec(G.cal || ''); return m ? Math.cbrt(m[1] * m[1] * m[2] / 3575) : /^12 号/.test(G.cal) ? 1.35 : /^23 毫米/.test(G.cal) ? 1.7 : { hmg: 1.3, crew: 2.6, aa1: 4, gun: 5 }[G.kind] || 1; };
// 同一样声音存 n 个样子，用到了才算，随机挑
function bake(k, n, f, sr = ac.sampleRate) { const b = bank[k] ||= []; if (b.length >= n) return b[R() * b.length | 0]; const d = f(sr), B = ac.createBuffer(1, d.length, sr); B.getChannelData(0).set(d); b.push(B); return B; }
function side(p, to) { if (!ac.createStereoPanner) return to; const n = ac.createStereoPanner(); n.pan.value = p; n.connect(to); return n; }
function put(B, v, { x, wet: w = 0, rate = 1, lp = 0, at = 0 } = {}) {
  if (!ac) return; const t = ac.currentTime; let p = 0; if (x !== undefined) { const u = (x - VL) / VW * 2 - 1; p = Math.max(-.75, Math.min(.75, u * .6)); v /= 1 + .8 * Math.max(0, Math.abs(u) - 1); } for (let i = busy.length - 1; i >= 0; i--) if (busy[i] < t) { busy[i] = busy[busy.length - 1]; busy.pop(); } if (v < .003 || busy.length > 80 && v < .2) return; busy.push(t + at + B.duration / rate);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B; s.playbackRate.value = rate; g.gain.value = v; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); f.connect(g); } else s.connect(g); g.connect(p ? side(p, out) : out); g.connect(wet[w]); s.start(t + at);
}
// 雷滚过去：低频噪声，一下接一下，越来越远
function rumble(sr) { const T = 4.6, n = sr * T | 0, d = new Float32Array(n), H = []; for (let i = 0; i < 9; i++) H.push([.05 + i * i * .035 + R() * .3, .12 + R() * .3, (.9 - i * .08) * (.5 + R() * .6)]); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = R() * 2 - 1; a += (w - a) * .028; b += (a - b) * .05; let e = 0; for (const [s, l, g] of H) if (t > s) e += g * Math.exp(-(t - s) / (l * 3)) * Math.min(1, (t - s) / .02); d[i] = (b * 6 + a * 1.1) * e * Math.min(1, (T - t) / .8); } let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) d[i] *= .8 / m; return d; }
const last = {}; function ok(gap, k) { if (!ac) return false; const t = ac.currentTime; if (t - (last[k] || -1) < gap) return false; last[k] = t; return true; }
function src(loop) { const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = loop; s.playbackRate.value = rr(.8, 1.2); s.start(0, R() * 2); return s; }
function nb(t, d, f, v, type, at = .002, f2) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, R() * 2, d + .05); }
function tone(type, f0, f1, t, d, v, at = .004) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }