// 放声音：波形在 sfx.js 一段段算好（每样几个样子，随机挑），这里管多响、偏左偏右、回响
import * as F from './sfx.js'; import { SET, onPref } from './prefs.js';
import { MAPID, MAPS } from './realm.js';
// 三条线：战斗、环境、界面，各有各的音量，再一起过主音量。out、wet 是眼下这一声走的那条
let ac = null, top, world, bed, front, out, wet = [], line = {}, VL = 0, VW = 1600, noiseB, loops = {}, muted = false, held = false, away = false, pausedAt = 0, pausedTime = 0, salvo = 0, salvoT = -1; const R = Math.random, rr = (a, b) => a + (b - a) * R();
// 样本名、出口峰值、样子数、采样率和合成参数
export const clips = {};
const waiting = new Map(), previous = {}, tapped = {}, active = new Set();
const timed = new Set(['radio', 'water', 'plane']), important = new Set(['dusk', 'lost', 'dawn', 'bell']);
const key = (k, a) => [k, ...a].join(':');
function add(k, db, n = 1, sr = 24000, ...args) {
  clips[key(k, args)] = { db, n, sr, job: [k, sr, ...args] };
}
// 出口峰值照听起来多响来定（12-30 她：“音量要保持平衡, 不能游戏里声音一个小一个大”）：点按一类 -43 上下，翻页、购买 -38，提示 -30，钟和入夜 -25，战斗里大炮、航弹最响（LUFS，400 毫秒里最响的一段）
add('click', -20, 5); add('buy', -18, 4); add('no', -17, 4);
for (const on of [true, false]) add('lever', -21, 4, 24000, on);
for (const [k, db] of [['rats', -22], ['shop', -17], ['lab', -23.5], ['map', -22], ['camp', -25], ['book', -22]]) add('page', db, 3, 24000, k);
add('shut', -18, 4); add('lift', -25, 4); add('drop', -18, 4); add('plant', -21, 4);
add('build', -19, 3); add('done', -19, 3);
for (const [k, db] of [['built', -11.5], ['goal', -18], ['join', -18]]) add('done', db, 3, 24000, k);
const short = new Set(Object.keys(clips));
for (const moon of [false, true]) add('dusk', -14, 1, 24000, moon);
add('dawn', -18, 2, 24000); add('lost', -15, 1, 24000); add('done', -14, 1, 24000, 'win');
add('bird', -39, 5); add('gate', -14, 2); add('whistle', -30, 2);
for (const [k, db] of [['horde', -13], ['muster', -14.5], ['empty', -15.5], ['ring', -14.5], ['boss', -12.5]]) add('bell', db, 1, 24000, k);
add('horn', -18, 2); add('heart', -15, 3, 16000); add('radio', -21.5, 1, 16000);
add('engine', -20, 1, 16000); add('water', -21);
const HANG = new Set(['ac47', 'ac130', 'ah1', 'ah64']), JETS = new Set(['a10', 'f4']);        // 在天上转圈、悬停的，和喷气的
for (const id of ['il2', 'ju87', 'po2', 'p47', 'f4', 'a10', 'ac47', 'ac130', 'ah1', 'ah64']) add('plane', JETS.has(id) ? -19 : -17, 1, JETS.has(id) ? 24000 : 16000, id, HANG.has(id));
add('siren', -17.5, 2, 24000); add('glare', -17, 1, 24000);
add('whoosh', -17, 3);
// 换据点会重新开页。只备本地的战斗声，往返用离河湾较远的那端的车船。
if (MAPID === 'mill') {
  add('crane', -17, 1, 12000); add('melt', -15, 2, 12000); add('cold', -19, 1, 12000);
} else if (MAPID === 'port') {
  add('surface', -28, 3, 16000); add('depth', -15, 3, 16000);
} else if (MAPID === 'dam') {
  add('floodgate', -19, 1, 16000); add('flood', -16, 1, 16000);
  add('zap', -19, 5, 24000, 'wire');        // 单独的键，近雷已经占了 zap
  add('railgun', -8, 2);
}
// 车船的最高一层排汽哨止于 3.3 千赫，给随机长短的鸟叫留出空间。
if (MAPID === 'bay' || MAPID === 'mill') add('depart', -19, 1, 10000, 'mill');
if (MAPID !== 'dam') add('depart', -16.5, 1, 10000, 'port');
add('depart', -19, 1, 10000, 'dam');
let laserOn = false, distance = -1, shore, nextArc = 0;
export const snd = {
  uiT: -Infinity,
  get on() { return !!ac; },
  start() { if (ac) { ac.resume().catch(() => {}); return; }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try { ac = new Context(); } catch { return; }
    const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .005; c.release.value = .18; top = ac.createGain(); top.gain.value = loud(); top.connect(c);
    const soft = ac.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); } soft.curve = cv; c.connect(soft); soft.connect(ac.destination);        // 顶上软着压，不破音
    // 世界和界面分开收回响，共用同一份脉冲。暂停时连战场的余音一起压住
    world = ac.createGain(); world.gain.value = held ? 0 : 1;
    // 战场和天气另过一道：打得再凶也只比平时响一点，出大事的时候再让开几分贝（bed）。钟和军号走 front，不跟着压
    const q = ac.createDynamicsCompressor(), trim = ac.createGain(); bed = ac.createGain(); front = ac.createGain(); front.gain.value = world.gain.value;
    q.threshold.value = -34; q.ratio.value = 4; q.attack.value = .01; q.release.value = .3; trim.gain.value = TRIM;        // 压缩器自己会补一截音量，trim 把它扣回来，小声音原来多响还多响
    world.connect(q); q.connect(trim); trim.connect(bed); bed.connect(top); front.connect(top);
    const echo = to => { const g = ac.createConvolver(); g.normalize = false; g.connect(to); return g; };
    const far = echo(world), uiFar = echo(top);
    for (const k of ['war', 'env', 'ui']) {
      const o = ac.createGain(), s = ac.createGain(), preview = ac.createGain(), f = ac.createGain();
      o.gain.value = s.gain.value = preview.gain.value = f.gain.value = SET[k] ** 2; f.connect(front);
      o.connect(k === 'ui' ? top : world); s.connect(k === 'ui' ? uiFar : far); preview.connect(top);
      line[k] = { o, s, f, preview, wet: [.1, .2, .36, .62].map(v => {
        const g = ac.createGain(); g.gain.value = v; g.connect(s); return g;
      }) };
    }
    out = line.war.o; wet = line.war.wet;
    ac.onstatechange = () => {
      if (asleep()) for (const [k, q] of waiting) if (q.short) waiting.delete(k);
    };
    noiseB = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .5 + b * 4; }
    const moan = loops.moan = ac.createGain(); moan.gain.value = 0; moan.connect(out);
    // 费时间的排着队，另一个线程一样样算好送回来；开不了线程就在这边一次一小口
    const sr = ac.sampleRate, J = [], Y = [], buf = (d, r = sr, w = 1) => { const n = d.length / w, B = ac.createBuffer(w, n, r); for (let c = 0; c < w; c++) B.getChannelData(c).set(d.subarray(c * n, c * n + n)); return B; }, lay = (k, r = sr, w = 1) => d => { (bank[k] ||= []).push(buf(d, r, w)); };        // w 是 2 的，前半左、后半右
    // 先给每个短声备一个，再补齐其余样子。开机没算完就点到了，第一份到时只放还来得及的声音
    const prepare = small => {
      for (let i = 0; i < 5; i++) for (const [k, { job, sr, n }] of Object.entries(clips)) {
        if (short.has(k) !== small || i >= n) continue;
        J.push([k === 'dawn' ? [...job, i] : job, lay(k, sr, F.wide(job[0], job[2]) ? 2 : 1), k]);
      }
    };
    prepare(true);
    // 循环放的：一段首尾接得上的，两条错开、快慢差一点，听不出在重复
    const loop = (k, job, r, two, to = line[/rain|pour|gale/.test(k) ? 'env' : 'war'].o) => {
      const g = k === 'moan' ? moan : loops[k] = ac.createGain();
      if (g !== moan) { g.gain.value = 0; g.connect(to); }
      J.push([job, d => {
        const B = buf(d, r);
        for (const [v, p] of two) {
          const s = ac.createBufferSource(); s.buffer = B; s.loop = true; s.playbackRate.value = v;
          s.connect(p ? side(p, g) : g); s.start(0, R() * B.duration);
        }
      }]);
    };
    for (const k of [0, 1]) J.push([['yard', sr, k], d => { Y.push(d); if (k) { const B = ac.createBuffer(2, Y[0].length, sr); Y.forEach((d, i) => B.getChannelData(i).set(d)); far.buffer = uiFar.buffer = B; } }]);
    loop('moan', ['herd'], 24000, [[.94, -.4], [1.06, .4]]); loop('rain', ['downpour', 0], 24000, [[.94, -.6], [1.05, .6]]); loop('pour', ['downpour', 1], 24000, [[.95, -.5], [1.06, .5]]); loop('gale', ['gust'], 24000, [[.96, -.5], [1.05, .5]]); loop('fire', ['blaze', sr, 0], sr, [[.94, 0], [1.05, 0]]); loop('jet', ['blaze', sr, 1], sr, [[.94, 0], [1.05, 0]]);
    for (let v = 0; v < 2; v++) { for (const W of BLAST) J.push([['blast', sr, W], lay('b' + W), 'b' + W]); J.push([['flesh', sr], lay('fl')], [['flesh', sr, 1], lay('hd')], [['dirt', sr], lay('dt')]); } for (let i = 0; i < 8; i++) J.push([['groan', 24000], lay('gr', 24000)]);
    prepare(false);
    if (MAPID === 'port') {
      shore = ac.createBiquadFilter(); shore.type = 'lowpass'; shore.frequency.value = 850; shore.connect(line.env.o);
    }
    if (MAPID === 'mill' || MAPID === 'port') loop('landscape', ['landscape', 12000, MAPID], 12000, [[.948, -.56], [1.037, .56]], shore || line.env.o);
    if (MAPID === 'dam') loop('laser', ['laser', 12000], 12000, [[1, 0]]);
    prepareBank(J);
    const r = loops.rum = ac.createGain(); r.gain.value = 0; const rb = ac.createBiquadFilter(); rb.type = 'lowpass'; rb.frequency.value = 85; src(true).connect(rb); rb.connect(r); r.connect(out); },
  view(l, w, k) {
    VL = l; VW = w;
    if (!loops.landscape) return;
    this.landscape(k ?? .5);
  },
  // 和画面用同一条缓动的潮线。水退到远处也听得见一点，炉子熄灭则完全静下来。
  landscape(k) {
    if (!loops.landscape) return;
    const v = Math.round(Math.min(1, Math.max(0, k)) * 100);
    if (distance === v) return;
    distance = v;
    if (shore) shore.frequency.setTargetAtTime(690 + 24 * v, ac.currentTime, .69);
    const g = MAPID === 'port' ? .004 + .000096 * v : .000132 * v;
    loops.landscape.gain.setTargetAtTime(g, ac.currentTime, .69);
  },
  mute(v) { muted = v; tune(); },
  wake() { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); },
  hold(v) {
    if (held === !!v) return;
    held = !!v;
    if (held) pausedAt = performance.now();
    else pausedTime += performance.now() - pausedAt;
    if (!ac) return;
    for (const g of [world, front]) g.gain.setTargetAtTime(held ? 0 : 1, ac.currentTime, .012);
    for (const a of active) if (a.T && !a.cutting) {
      if (held) pauseVoice(a);
      else startVoice(a);
    }
  },
  // 试听只把选中的一个样本送到独立出口。总音量滑杆本身不再乘一次战斗音量
  taste(k) {
    if (!ac || asleep()) return;
    if (k === 'env') play('bird', [], { preview: k, gain: 2.2 });
    else if (k === 'ui') play('buy', [], { preview: k });
    else ready('b0.17', 'taste', true, undefined, () => {
      if (asleep()) return;
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = bank['b0.17'][0]; g.gain.value = VOL.boom * .17 ** .2;
      s.connect(g); g.connect(k === 'war' ? line.war.preview : top); s.start();
    });
  },
  level(k, v) { if (ac) loops[k].gain.setTargetAtTime(v, ac.currentTime, .25); },
  // 打得快的枪听不出一发一发，是连着撕开的一条：照这支枪自己的声音、自己的射速排好一圈循环放
  rip(k, v, hz, G) {
    if (!ac) return;
    const S = rips[k] ||= {}, id = v ? G.id : '';
    if (v && !S[id]) {
      const d = F.burst(ac.sampleRate, prop(G), hz), buffer = ac.createBuffer(1, d.length, ac.sampleRate);
      buffer.getChannelData(0).set(d); S[id] = { buffer };
    }
    for (const [q, a] of Object.entries(S)) {
      if (q === id) {
        if (a.timer) { clearTimeout(a.timer); a.timer = null; }
        if (!a.s) {
          const g = a.g = ac.createGain(), s = a.s = ac.createBufferSource();
          g.gain.value = 0; s.buffer = a.buffer; s.loop = true; s.connect(g);
          g.connect(out); g.connect(wet[1]); s.start();
        }
        a.g.gain.setTargetAtTime(v * VOL.rip, ac.currentTime, .012);
      } else if (a.s && !a.timer) {
        a.g.gain.setTargetAtTime(0, ac.currentTime, .03);
        a.timer = setTimeout(() => {
          a.s.stop(); a.s.disconnect(); a.g.disconnect();
          a.s = a.g = a.timer = null;
        }, 2000);
      }
    }
  },
  gun(G, x) { if (!ac || G.rpm > 1100) return; if (G.line === 'gren') return this.toss(1, x); const k = prop(G), sn = G.kind === 'snipe', one = G.rpm < 100, bolt = /^(type38|gew98|m1903|leef|mosin|boys|ntw|awm|m200)/.test(G.id); if (!ok(one ? .035 : .045, G.L.id)) return; put(bake('g' + G.id, 4, r => F.shot(r, k, !bolt)), VOL.gun * k ** .5 * (sn ? 1.7 : one ? 1.3 : 1), { x, wet: sn || k > 2 ? 2 : one ? 1 : 0, rate: rr(.96, 1.04) });
    if (bolt && ok(.3, 'bolt')) put(bake('bolt', 3, r => F.clack(r, [[.03, 1900, .5], [.13, 1500, .9], [.38, 1650, .8], [.47, 2100, .5]])), .035, { x, at: .45 }); else if (k < 2 && R() < .35 && ok(.14, 'br')) put(bake('br', 4, F.brass), .014, { x, at: rr(.35, .7), rate: rr(.8, 1.2) }); },
  // 换弹匣、上弹链
  reload(G, hand) { if (!ac || !G) return; if (G.L.id === 'aa' && G.rpm < 200 || G.kind === 'fire') { if (hand) this.drop(); return; } if (ok(.5, 'rl')) put(bake('rl', 4, r => F.clack(r, [[.04, 1500, .5], [rr(.34, .46), 1250, .9], [rr(.62, .7), 1900, .6], [.76, 1600, .8]])), .042, { at: .1 }); },
  // 爆炸照装药：小的脆、短，大的沉、长，后面拖着土块落地
  boom(W = 1, x) { if (!ok(W < .1 ? .05 : .035, 'b')) return; const q = Math.log(W); let c = BLAST[0]; for (const b of BLAST) if (Math.abs(Math.log(b) - q) < Math.abs(Math.log(c) - q)) c = b; put(bake('b' + c, 2, r => F.blast(r, c)), Math.min(1, VOL.boom * W ** .2), { x, wet: W > 2 ? 3 : 2, rate: Math.min(1.25, Math.max(.8, (c / W) ** .22)) * rr(.93, 1.07) }); },
  pop(x) { if (ok(.055, 'pp')) put(bake('b' + BLAST[0], 2, r => F.blast(r, BLAST[0])), VOL.boom * .16, { x, wet: 1, rate: rr(.95, 1.25) }); },
  flak(x) { if (ok(.07, 'fl')) put(bake('b' + BLAST[1], 2, r => F.blast(r, BLAST[1])), VOL.boom * .4, { x, wet: 2, rate: rr(.9, 1.1), lp: 2600 }); },
  rocket(x) { if (!ac) return; put(bake('rk', 2, r => F.jet(r)), .17, { x, wet: 2, rate: rr(.93, 1.07) }); },
  // 步兵炮：近处开炮，又脆又沉的一声
  cannon(k = 1, x) { if (!ok(.05, 'cn')) return; put(bake('cn' + Math.round(k * 4), 3, r => F.shot(r, 3.2 + 1.6 * k, true)), .15 + .05 * k, { x, wet: 2, rate: rr(.94, 1.05) }); put(bake('b0.17', 2, r => F.blast(r, .17)), .1 * k, { x, wet: 2, rate: rr(.9, 1.05) }); },
  siren(i = 0, from = 0) { play('siren', [], { gain: 1 / (1 + i * .4), from }); },        // from：从第几秒放起
  gate() { play('gate'); },
  crane() { play('crane', [], { wet: 1, rate: rr(.98, 1.02) }); },
  melt() { play('melt', [], { wet: 1, rate: rr(.97, 1.03) }); },
  cold() { play('cold', [], { wet: 1 }); },
  depart(kind) { play('depart', [kind]); },
  surface(x) { if (ok(.42, 'surface')) play('surface', [], { x, wet: 0, rate: rr(.92, 1.07) }); },
  floodgate() { play('floodgate', [], { wet: 2 }); },
  flood() { play('flood', [], { wet: 1 }); },
  zap(x) {
    // 首个音频块的时钟也可能是 0。整群同时碰网只取第一下。
    if (!ac || ac.currentTime < nextArc || asleep()) return;
    nextArc = ac.currentTime + .135;
    play('zap', ['wire'], { x, wet: 0, rate: rr(.9, 1.09) });
  },
  laser(on) {
    if (!loops.laser || laserOn === !!on) return;
    laserOn = !!on;
    loops.laser.gain.setTargetAtTime(on ? .024 : 0, ac.currentTime, on ? .069 : .093);
  },
  railgun(x) { if (ok(.09, 'railgun')) play('railgun', [], { x, wet: 2, rate: rr(.96, 1.04) }); },
  depth(x) { if (ok(.18, 'depth')) play('depth', [], { x, wet: 1, rate: rr(.92, 1.06) }); },
  whistle() { play('whistle'); },
  whoosh() { if (ok(.2, 'wh')) play('whoosh'); },
  done(kind) { play('done', kind ? [kind] : []); },
  toss(m, x) { if (!ac) return; if (!m) nb(ac.currentTime, .16, 900, .05, 'bandpass', .06); else if (ok(.05, 'to')) put(bake('lob', 4, r => F.tube(r, rr(180, 230), .8)), .1, { x, wet: 1, rate: rr(.95, 1.06) }); },
  caw(n = 1) { if (!ok(.35, 'cw')) return; let a = 0; for (let i = 0; i < n + (R() * 2 | 0); i++) { put(bake('cw', 5, r => F.caw(r), 24000), rr(.008, .015), { at: a, wet: 3, rate: rr(.92, 1.08) }); a += rr(.24, .4); } },
  // 几门炮常常同一瞬间打第一发：错开一点、后面的轻一点，不然叠成很大的一声
  launch(k = 1, x) { if (!ac) return; const t = ac.currentTime; salvo = t - salvoT < .3 ? salvo + 1 : 0; salvoT = t; if (salvo < 5) put(bake('tb' + k, 4, r => F.tube(r, 118 / k)), .135 * .8 ** salvo, { x, at: salvo * rr(.05, .1), wet: 1, rate: rr(.9, 1.1) }); },
  // 大炮打过来：远处先闷闷一响，再是空气被撕开的一阵；航弹带哨音；喀秋莎一发接一发地尖叫着冲出去
gunfar(K) { if (ac && !K.rocket && !K.drop && ok(.05, 'gf')) put(bake('b8', 2, r => F.blast(r, 8)), .22, { wet: 3, lp: 230, rate: rr(.95, 1.05) }); },
  inc(K) { if (!ac) return; if (K.rocket) { put(bake('ks', 3, r => F.incoming(r, 1.25, 1500, 1.6)), .07, { wet: 2, rate: rr(.9, 1.1) }); put(bake('rk', 2, r => F.jet(r)), .10, { at: .2, wet: 3, rate: rr(.8, .95) }); return; }
    const f = Math.round(1500 / Math.sqrt(K.big)); put(bake('in' + f + (K.drop ? 'd' : ''), 2, r => F.incoming(r, K.drop ? 1.7 : .85, f, K.drop ? 1 : 0)), .13 + .03 * K.big, { wet: 1, rate: rr(.94, 1.06) }); },
  // 打中了什么：1 肉、2 3 铁、0 土。人堆里一秒能中七十下，全响就成了一片嗒嗒声：越密放得越稀、越轻，间隔也不匀
  hit(h = 1, x) {
    if (!ac || asleep()) return; const t = ac.currentTime; hitN = hitN * Math.exp((hitT - t) / .6) + 1; hitT = t;
    const k = Math.min(1, hitN / 14), v = 1 - .2 * k; if (!ok((h === 1 ? .05 : .09) * (1 + k * rr(.1, 1.5)), 'h' + h)) return;
    if (h === 1) put(bake('fl', 5, F.flesh), rr(.032, .055) * v, { x, rate: rr(.85, 1.15) });
    else if (h) put(R() < .15 ? bake('rc', 3, r => F.clang(r, 1)) : bake('cl', 4, r => F.clang(r, 0)), .05 * v, { x, wet: 1, rate: rr(.85, 1.2) });
    else put(bake('dt', 4, F.dirt), .055 * v, { x, rate: rr(.85, 1.2) });
  },
  gas(x) { if (!ok(.08, 'g')) return; put(bake('b' + BLAST[1], 2, r => F.blast(r, BLAST[1])), .22, { x, wet: 1, lp: 1500, rate: rr(.8, .95) }); if (ok(.9, 'gs')) nb(ac.currentTime + .05, 1.3, 2600, .035, 'bandpass', .1, 900); },
  // 支援：飞机从左到右掠过去、盘旋的低鸣、军号、水、推土机、收音机
  plane(id, orbit = HANG.has(id), T = orbit ? 14 : 3.4) {
    play('plane', [id, HANG.has(id)], { pan: true, gain: orbit ? 1.15 : 1.28, T, loop: 0 });
  },
  cut(name) {
    if (name === undefined || name === 'laser') this.laser(false);
    if (!ac || name !== undefined && !timed.has(name)) return;
    for (const [k, q] of waiting) if (timed.has(q.name) && (!name || q.name === name)) waiting.delete(k);
    for (const a of active) if (a.T && !a.cutting && (!name || a.name === name)) cutVoice(a);
  },
  // 天亮的余音比过场长一点（过场 6.5 秒），一亮就点入夜的话让它自己淡掉（12-30 她：“瞬间点入夜会穿帮”）
  hush(name) { if (ac) for (const a of active) if (a.name === name && !a.cutting) cutVoice(a, .7); },
  horn() { play('horn', [], { wet: 0 }); },
  water(T) { play('water', [], { T, loop: F.waterLoop }); },
  engine() { play('engine'); },
  radio(T) { play('radio', [], { T, loop: 0 }); },
  far(bird = 0) { if (ac) put(bake('far' + bird, 3, r => F.howl(r, 1), 12000), bird ? .02 : .034, { wet: 3, rate: bird ? 1.5 : rr(.5, .62), lp: 520 }); },        // 远处的吼声：放慢、闷、拖着回音
  howl(big = 0) { if (ok(.2, 'hw')) put(bake('hw' + (big ? 1 : 0), 3, r => F.howl(r, big), 24000), big ? .04 : .036, { wet: 2, rate: rr(.93, 1.08) }); },
  raise() { if (ok(.4, 'ra')) put(bake('ra', 2, r => F.voice(r, 1.6, [84, 96, 80, 58], [[[420, 620, 380], 100, 1], [[900, 1150, 820], 150, .6], [[2200, 2300], 260, .2]], { br: .35, ro: .75, at: .12, rl: .5, jit: .07, drive: 2 }), 24000), .038, { wet: 2 }); },
  spit() { if (!ok(.1, 'sp')) return; const t = ac.currentTime; nb(t, .26, 900, .14, 'bandpass', .01, 380); tone('sine', 190, 90, t, .2, .07); },
  fizz() { if (!ok(.12, 'fz')) return; const t = ac.currentTime; nb(t, .9, 5200, .06, 'highpass', .01, 3000); nb(t, .12, 700, .12, 'lowpass', .002); },
  head(x) { if (ok(.05, 'hd')) put(bake('hd', 4, r => F.flesh(r, 1)), .13, { x, rate: rr(.88, 1.14) }); },
  ping(x) { if (ok(.09, 'pg')) put(bake('cl', 4, r => F.clang(r, 0)), .09, { x, wet: 1, rate: rr(.85, 1.2) }); },
  thud(p = 300, x) { if (ok(.06, 't')) put(bake('tp', 3, F.thump), .27 * Math.min(1, p / 500), { x, wet: 1, rate: rr(.9, 1.1) }); },
  glare() { play('glare'); },
  // 打雷：k 多近。近的先是噼啪一声撕开，远的只剩后头滚过去的闷响
  thunder(k = .6) { if (!ac) return; const v = Math.min(1.2, k); if (k > 1) { put(bake('zap', 2, r => F.clack(r, [[.001, 5200, 1], [.02, 3900, .9], [.045, 4600, .8], [.09, 2900, .9]])), .5, { wet: 3 }); put(bake('b3', 2, r => F.blast(r, 3)), .34, { wet: 3, rate: rr(.9, 1.05) }); } put(bake('thd', 3, r => rumble(r)), .5 * v, { wet: 2, rate: rr(.85, 1.1), lp: k > 1 ? 0 : 420 + 500 * k }); },
  bell(kind = 'horde') { play('bell', [kind], { rate: rr(.987, 1.013) }); },
  heart() { play('heart'); },
  harbor(k,stage=0) {
    if (!ok(.22,'harbor'+stage)) return;
    const t=ac.currentTime;
    if (k===15) {
      for (const f of [82,123,163]) tone('triangle',f,f*(stage===2?.67:.975),t,stage===2?1.9:1.3,.052,.16);
    } else if (k===13) {
      for(let i=0;i<4;i++) tone('triangle',475+i*84,160+i*65,t+i*.14,.22,.05,.009);
      put(bake('cl',4,r=>F.clang(r,0)),.18,{wet:2,rate:stage===2?.44:.69});
    } else {
      tone('sine',143,stage===2?36:69,t,1.46,.16,.12);
      tone('triangle',214,stage===2?53:153,t+.11,1.35,.064,.14);
    }
  },
  magnet() {
    if (!ok(.28,'coil')) return;
    const t=ac.currentTime;
    tone('sine',96,122,t,.52,.071,.065);
    tone('triangle',196,244,t,.5,.027,.09);
  },
  growl(k = 1) { if (ok(.4, 'gw')) put(bake('gr', 8, r => F.groan(r), 24000), .115 * k, { wet: 2, lp: 900, rate: rr(.4, .5) }); },        // Boss 蓄力：压得很低的一声
  groan(k = 1) { if (ok(.5, 'gr')) put(bake('gr', 8, r => F.groan(r), 24000), rr(.026, .05) * k, { x: VL + VW * rr(.35, 1.15), wet: 1, rate: rr(.86, 1.16) }); },
  buy() { play('buy'); },
  no() { play('no'); },
  click() { play('click'); },
  lever(on) { play('lever', [!!on]); },
  page(k) { play('page', [k]); },
  shut() { play('shut'); },
  build() { play('build'); },
  plant() { play('plant'); },
  lift() { play('lift'); },
  drop() { play('drop'); },
  dusk(moon) { play('dusk', [!!moon]); },
  dawn() { play('dawn'); },
  bird() { if (ac) play('bird', [], { gain: rr(.55, 1.1), wet: 3 }); },        // 远处的：轻，多带点旷野的回音，白天安静，一响就突兀（12-30 她：“小点声吧”）
  lost() { play('lost'); },
};
// 这几样不算战斗。把记时回调也随线路传下去，没放出声（包括连点被挡住）不算
let sounded;
for (const [k, L] of [['env', ['bird', 'thunder', 'gate', 'whistle']], ['ui', ['buy', 'no', 'done', 'dawn', 'lost', 'click', 'lever', 'page', 'shut', 'build', 'plant', 'lift', 'drop', 'dusk', 'depart']]]) {
  for (const n of L) {
    const f = snd[n];
    snd[n] = function (...a) {
      if (!ac) return;
      const o = out, w = wet, prev = sounded;
      out = line[k].o; wet = line[k].wet;
      sounded = k === 'ui' ? () => { if (loud() && SET.ui) snd.uiT = performance.now(); } : null;
      try { return f.apply(this, a); } finally { out = o; wet = w; sounded = prev; }
    };
  }
}
// 有人点到的样本排在前面。线程失败时把在途的那一份也交回队列
function prepareBank(jobs) {
  let worker, current, timer, url;
  function take() {
    if (waiting.size) {
      const i = jobs.findIndex(job => waiting.has(job[2]));
      if (i >= 0) return jobs.splice(i, 1)[0];
    }
    return jobs.shift();
  }
  function save([, store, k], d) {
    store(d);
    const q = waiting.get(k);
    if (!q) return;
    waiting.delete(k);
    if (q.T) {
      const elapsed = (worldTime() - q.when) / 1000;
      if (q.T - elapsed >= .3) q.start(elapsed);
    } else if (performance.now() <= q.until) q.start(0);
  }
  function close() {
    worker?.terminate(); worker = null;
    if (url) { URL.revokeObjectURL(url); url = null; }
  }
  // 每次只算约六毫秒。把迭代器留在任务上，下一口可先算刚点到的声音
  function slow() {
    const end = performance.now() + 6;
    for (let i = 0; i < 24 && jobs.length; i++) {
      const job = take();
      job.steps ||= F.steps(...job[0]);
      const part = job.steps.next();
      if (part.done) save(job, part.value);
      else jobs.unshift(job);
      if (performance.now() >= end) break;
    }
    if (jobs.length) timer = setTimeout(slow, waiting.size ? 0 : 8);
  }
  function fallback() {
    close();
    if (current) { jobs.unshift(current); current = null; }
    timer = setTimeout(slow, 0);
  }
  function send() {
    current = take();
    if (current) worker.postMessage(current[0]);
    else close();
  }
  // 离线测试需要同步取齐整批。正常开机只走线程或分段路径
  snd.warm = () => {
    clearTimeout(timer); close();
    if (current) { jobs.unshift(current); current = null; }
    while (jobs.length) {
      const job = take(), [name, ...args] = job[0];
      save(job, job.steps ? F.whole(job.steps) : F.JOB[name](...args));
    }
  };
  if (typeof Worker !== 'function') return fallback();
  try {
    // 手机也先试线程。构造和线程内的模块加载都可能被本地文件环境拒绝
    const code = `const M = import(${JSON.stringify(F.HERE)}).catch(() => null);
      onmessage = async e => {
        try {
          const [k, ...a] = e.data, d = (await M).JOB[k](...a);
          postMessage(d, [d.buffer]);
        } catch { postMessage(0); }
      };`;
    url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = e => {
      if (!worker) return;
      if (!e.data) return fallback();
      save(current, e.data); send();
    };
    worker.onerror = () => { if (worker) fallback(); };
    send();
  } catch { fallback(); }
}
// 等待时量真实时间，收音机、水和飞机还要扣除暂停。实际播放后用音频时钟
function worldTime() { return (held ? pausedAt : performance.now()) - pausedTime; }
function asleep() { return ac.state && ac.state !== 'running'; }
function ready(k, name, small, T, start) {
  if (bank[k]) return start(0);
  const grace = important.has(name) ? 1500 : small ? 150 : 600;
  waiting.set(k, { name, short: small, start, T, when: worldTime(), until: performance.now() + grace });
}
// 只走当前线路，干声不接回响。按出口校准，补偿主音量 .8 和压缩器的小信号增益
function play(name, args = [], { wet: w, rate = 1, gain = 1, at = 0, T, loop, pan, preview, from = 0, x } = {}) {
  if (!ac || timed.has(name) && !(Number.isFinite(T) && T > 0)) return;
  const k = key(name, args), clip = clips[k], small = short.has(k);
  // 首次点按后上下文可能仍在恢复。大事件照常排队，短促的反馈不能攒到恢复时一起放
  const transient = !T && !important.has(name);
  if (!clip || transient && asleep()) return;
  const dry = preview ? line[preview].preview : name === 'bell' || name === 'horn' ? line.war.f : out, send = wet[w], mark = sounded;
  ready(k, name, small || !!preview, T, elapsed => {
    if (transient && asleep()) return;
    const t = ac.currentTime, b = bank[k];
    if (small) {
      if (t - (tapped[k] ?? -1) < .03) return;
      tapped[k] = t; rate = rr(.96, 1.04);
    }
    let i = R() * b.length | 0;
    if (b.length > 1 && i === previous[k]) i = (i + 1 + (R() * (b.length - 1) | 0)) % b.length;
    const buffer = b[i], duration = T || buffer.duration / rate;
    const limit = preview ? Infinity : name === 'depart' ? 1 : name === 'bird' || name === 'siren' ? 3 : duration > 1 ? 2 : Infinity;
    let count = 0;
    for (const a of active) {
      if (a.end <= t) active.delete(a);
      else if (a.name === name) count++;
    }
    if (count >= limit) return;
    previous[k] = i;
    if (x !== undefined) return put(buffer, 10 ** (clip.db / 20) * gain / .89, { x, wet: w, rate, at });
    const a = { name, buffer, dry, send, rate, loop, pan, at, T, duration, elapsed: elapsed + from, from,
      v: 10 ** (clip.db / 20) * gain / .89, end: Infinity };
    if (T || limit < Infinity) active.add(a);
    if (!T || !held) startVoice(a);
    if (!preview && (important.has(name) || /goal|win|join/.test(args[0]))) {
      bed.gain.cancelScheduledValues(t); bed.gain.setTargetAtTime(.5, t, .06); bed.gain.setTargetAtTime(1, t + Math.min(2.2, duration * .5), .5);
    }
    mark?.();
    if (preview === 'ui' && loud() && SET.ui) snd.uiT = performance.now();
  });
}
// 一次播放只用一个源。续放换新源，按原来的进度接回循环、声像和尾部的音量包络
function startVoice(a) {
  const { buffer, elapsed, duration, loop, v } = a, t = ac.currentTime + a.at;
  const s = a.s = ac.createBufferSource(), g = a.g = ac.createGain();
  a.start = t; a.end = t + duration - elapsed;
  s.buffer = buffer; s.playbackRate.value = a.rate;
  g.gain.value = v; s.connect(g);
  if (a.from) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .06); }
  if (a.pan && ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.setValueAtTime(-.91 + 1.82 * elapsed / duration, t);
    p.pan.linearRampToValueAtTime(.91, a.end);
    p.connect(a.dry); g.connect(p);
  } else g.connect(a.dry);
  if (a.send) g.connect(a.send);
  let offset = elapsed;
  if (loop !== undefined && (duration > buffer.duration || a.name !== 'plane')) {
    s.loop = true; s.loopStart = loop;
    if (elapsed >= buffer.duration) offset = loop + (elapsed - loop) % (buffer.duration - loop);
  }
  if (active.has(a)) s.onended = () => { if (a.s === s) active.delete(a); };
  s.start(t, offset);
  if (a.T) {
    const fade = Math.min(.087, duration), left = duration - elapsed;
    g.gain.setValueAtTime(v * Math.min(1, left / fade), Math.max(t, a.end - fade));
    g.gain.linearRampToValueAtTime(0, a.end); s.stop(a.end);
  }
}
function pauseVoice(a) {
  const t = ac.currentTime;
  if (a.end <= t) { active.delete(a); return; }
  a.elapsed += t - a.start;
  a.s.onended = null; a.s.stop(t); a.s.disconnect(); a.g.disconnect();
  a.s = a.g = null; a.end = Infinity;
}
function cutVoice(a, T = .1) {
  const t = ac.currentTime;
  if (!a.s || a.end <= t) { active.delete(a); return; }
  a.cutting = true;
  if (a.end - t <= .087) return;
  a.end = Math.min(a.end, t + T);
  a.g.gain.cancelScheduledValues(t);
  a.g.gain.setValueAtTime(a.v, t);
  a.g.gain.linearRampToValueAtTime(0, a.end); a.s.stop(a.end);
}
// 静音和离窗只看总出口，试听也绕不过去
function loud() { return muted || !SET.snd || away && SET.away ? 0 : .8 * SET.all ** 2; }
function tune() {
  if (!ac) return;
  const t = ac.currentTime, volume = loud();
  top.gain.setTargetAtTime(volume, t, volume ? .05 : .006);
  for (const k in line) for (const g of [line[k].o, line[k].s, line[k].f, line[k].preview])
    g.gain.setTargetAtTime(SET[k] ** 2, t, .03);
}
onPref(tune);
// 装车页的点按声没有目的地。只认发车时整列车的位移，挂车、装不下和返回都不响。
// 车开出画面用 3.2 秒，随后重开页面，趁最后一段把轮声收掉。
if (globalThis.document) addEventListener('transitionrun', e => {
  if (!ac || e.propertyName !== 'transform' || !e.target.matches?.('#p-train.off .cars')) return;
  const to = e.target.closest('#p-train').querySelector('.tabs .on')?.dataset.k;
  if (!MAPS[to]) return;
  snd.depart(MAPS[to].h0 > MAPS[MAPID].h0 ? to : MAPID);
  setTimeout(() => snd.hush('depart'), 2500);
});
if (globalThis.document) for (const [e, v] of [['blur', true], ['focus', false]])
  addEventListener(e, () => { away = v; tune(); });
const TRIM = .5, VOL = { gun: .092, boom: .46, rip: .42 }, BLAST = [.012, .05, .17, 1, 3, 8, 30], bank = {}, rips = {}, busy = [];
// 火药多少的立方根：口径平方乘壳长，7.92×57 算 1
const prop = G => { const m = /([\d.]+)×(\d+)/.exec(G.cal || ''); return m ? Math.cbrt(m[1] * m[1] * m[2] / 3575) : /^12 号/.test(G.cal) ? 1.35 : /^23 毫米/.test(G.cal) ? 1.7 : { hmg: 1.3, crew: 2.6, aa1: 4, gun: 5 }[G.kind] || 1; };
// 同一样声音存 n 个样子，用到了才算，随机挑
function bake(k, n, f, sr = ac.sampleRate) { const b = bank[k] ||= []; if (b.length >= n) return b[R() * b.length | 0]; const d = f(sr), B = ac.createBuffer(1, d.length, sr); B.getChannelData(0).set(d); b.push(B); return B; }
function side(p, to) { if (!ac.createStereoPanner) return to; const n = ac.createStereoPanner(); n.pan.value = p; n.connect(to); return n; }
function put(B, v, { x, wet: w = 0, rate = 1, lp = 0, at = 0 } = {}) {
  if (!ac || asleep()) return; const t = ac.currentTime; let p = 0; if (x !== undefined) { const u = (x - VL) / VW * 2 - 1; p = Math.max(-.75, Math.min(.75, u * .6)); v /= 1 + .8 * Math.max(0, Math.abs(u) - 1); } for (let i = busy.length - 1; i >= 0; i--) if (busy[i] < t) { busy[i] = busy[busy.length - 1]; busy.pop(); } if (v < .003 || busy.length > 80 && v < .2) return; busy.push(t + at + B.duration / rate);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B; s.playbackRate.value = rate; g.gain.value = v; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); f.connect(g); } else s.connect(g); g.connect(p ? side(p, out) : out); g.connect(wet[w]); s.start(t + at);
}
// 雷滚过去：低频噪声，一下接一下，越来越远
function rumble(sr) { const T = 4.6, n = sr * T | 0, d = new Float32Array(n), H = []; for (let i = 0; i < 9; i++) H.push([.05 + i * i * .035 + R() * .3, .12 + R() * .3, (.9 - i * .08) * (.5 + R() * .6)]); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = R() * 2 - 1; a += (w - a) * .028; b += (a - b) * .05; let e = 0; for (const [s, l, g] of H) if (t > s) e += g * Math.exp(-(t - s) / (l * 3)) * Math.min(1, (t - s) / .02); d[i] = (b * 6 + a * 1.1) * e * Math.min(1, (T - t) / .8); } let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) d[i] *= .8 / m; return d; }
let hitN = 0, hitT = 0; const last = {}; function ok(gap, k) { if (!ac || asleep()) return false; const t = ac.currentTime; if (t - (last[k] || -1) < gap) return false; last[k] = t; return true; }
function src(loop) { const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = loop; s.playbackRate.value = rr(.8, 1.2); s.start(0, R() * 2); return s; }
function nb(t, d, f, v, type, at = .002, f2) { if (asleep()) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, R() * 2, d + .05); }
function tone(type, f0, f1, t, d, v, at = .004) { if (asleep()) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
