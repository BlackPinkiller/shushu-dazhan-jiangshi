import { Brutes, partsOf, bones } from './brute.js';
import { MAPID, MAPS, of, reach } from './realm.js';
import { drawMill, millEvent, castLight } from './boss3.js';
import { portEvent, drawPort, portTracks } from './boss4.js';
import { drawDamFoes, damEvent } from './boss5.js';
let ZB3;
import { resource, preload, ahead, urlOf, sweep } from './assets.js';
import { CROP } from './site.js'; import { clamp, lerp, sstep, TAU, rnd } from './core.js';
import { closeUp } from './lift.js'; import { Road } from './road.js'; import { Debug } from './debug.js'; import { hopIn } from './hop.js'; import { initButts } from './uibutts.js';
import { WK } from './base.js'; import { Sim, FIRST, LANES, SHX, SHY, DT, wallHOf, MAX, RK, WD, GUN, SKILLS, WIREW, fmt } from './sim.js';
import { loadActors, NECK, flyPart, traceLine, queueRat, queueGear, drawTop, gearQ } from './riggame.js';
import { makeGL } from './gl.js';
import * as Art from './art.js';
import { Mate, Hand, ME_ } from './crew.js';
import { flight } from './arms/throw.js';
import { Twin } from './twin.js'; import { makeShots, shellArt, isStick, wants, dep } from './shots.js';
import { BOSS, bossAt } from './boss.js'; import { Bodies, NP } from './body.js'; import { Rags } from './rag.js'; import { Horde, scSz } from './horde.js'; import { Men } from './men.js'; import { Pace } from './pace.js';
import { initTrain, shipText } from './uitrain.js';
import { PourArt } from './pourart.js';
import { WaterArt } from './waterart.js';
import { Title } from './title.js'; import { Scene } from './scene.js'; import { Top, layout, compose, hutCut, Deep, top as topLv } from './walltop.js'; import { Floor } from './wallpath.js'; import { Sky } from './sky.js'; import { WX } from './weather.js'; import { Yard } from './yard.js'; import { EDGE, CAMV, PXU } from './lot.js';
import { GROUND } from './map.js';
const sceneFile = name => (GROUND.own && !GROUND.own.includes(name) ? 'art/scene/' : GROUND.dir) + name;
import { snd } from './audio.js'; import { initUiSound } from './uisound.js'; import { SET } from './prefs.js'; import { safe, note } from './guard.js';
import { BP } from './support.js';
import { drawPlanes } from './planes.js'; import { foundName } from './outposts.js';
import { openBases } from './walltop.js';
import { queueBase } from './riggame.js';
import { loadType } from './type.js';
import { tankPictures, AS, loadKit, initKit, fit, prepLooks, go, cur, menu, menuOn, toast, refresh, PG as PAGE, DOCK, back, DG, POP, tim, rewardText, dockOn, wallOf, homeOf, bdOn, wide } from './uikit.js';
import { Hud, initHud, aim, pressedRat } from './uihud.js'; import { Talk } from './uitalk.js'; import { initRats } from './uirats.js'; import { initShop } from './uishop.js'; import { initLab } from './uilab.js'; import { initMap } from './uimap.js'; import { initCamp } from './uicamp.js'; import { initMenu } from './uimenu.js';
import { nameOf, QN, heavy } from './goods.js'; import { Marks } from './marks.js'; import { SUB } from './stage.js'; import { WHO } from './trade.js'; import { tradeName } from './uitrade.js'; import { FOES } from './foe.js'; import { seasonOf } from './weather.js';
const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), rr = (a, b) => a + (b - a) * Math.random();
const touch = matchMedia('(pointer:coarse)').matches; const canvas = $('#c'), sim = new Sim(), KEY = 'shuda-3';      // 大改以后另起一份存档，以前的留在浏览器里不读：shuda-2 是 2027-01-01 研发线重排以前的
let brutes, brutePages, rigs;
let yard, farm; let R, Z, X, G, FX, atlas, tZ, tX, tS0, tS1, gearArt, tE, tB, tB2, tF, ZE, ZB, ZB2, KZ, bodies, rags, horde, men = null, scene, ST = {}, LG = null, ready = false;
const cam = { x: 0, y: 0, vw: 1240, vh: 700, sh: 0, kx: 0, ky: 0, zx: 0, p: 0, bottom: -110, left: -350 };
export const game = { sim, cam, speed: 1, paused: false, started: false, T: 0, aim: null, over: null, mouse: null, mt: -99, mates: [], hands: [], all: [], auto: {}, lamp: 'auto', trig: 0, tap: 0, lk: 1, lum: 0, fade: 0, inY: null, get canvas() { return canvas; } };
// ---------- 粒子 ----------
const PG = { a10: { id: 'a10', cal: '30×173' }, il2: { id: 'il2', cal: '23×152' }, gun: { id: 'gun', cal: '7.62×51' }, p47: { id: 'p47', cal: '12.7×99' }, ac130: { id: 'ac130', cal: '25×137' }, ah64: { id: 'ah64', cal: '30×113' } };        // 飞机上的炮，只给声音用
const TINY = new Set(['hit', 'jt', 'du', 'pop', 'bh', 'hs', 'em']);        // 发光层里的小东西，前头挡住了就不画
const PMAX = 2600, ps = [], W1 = [1, 1, 1], RED = [.76, .2, .165], PALE = [.6, .4, .37], BLG = [.27, .045, .036];        // BLG：暗处的血补多少亮，刚好看得见
 const part = (o) => { if (ps.length < PMAX) { o.t ??= 0; o.z ??= dep.z; ps.push(o); } }; const lights = [];
// h 是光离面多高：枪口贴着面扫（shots.js 自己给），爆炸的火团升起来，平地也照得亮
const flash = (x, y, r, c, k, life, h, tip, dx, dy, z = dep.z) => { const l = { x, y, r: h ? r : r * 1.15, c, k: h ? k : k * 1.5, life, t: 0, h: h || clamp(r * .32, 16, 170), tip, dx, dy, z }; lights.push(l); return l; };        // z 在哪一排，空着是半空里的
const decals = []; const decal = (r, x, z, w, a, life) => { if (z < -.02 || z > 1.05 || x < 14) return; if (decals.length > 170) decals.shift(); decals.push({ r, x, z, w, a, life, t: 0, fl: Math.random() < .5 }); };
const chutes = [], flares = []; let chG = 0, brT0 = 0, bellT = 9, danger = 0, autoT = 0, farK = 0, farHold = 0, heartT = 0, groanT = 0, birdT = 0, cawT = 0, ashT = 0;
const sxy = (x, y, z) => { dep.z = z; return [x + z * SHX, y + z * SHY]; };

async function boot() {
  const tm = game.tm = [], mark = n => tm.push([n, Math.round(performance.now())]); mark('开始'); const SN = ['land', 'land_n', 'land_c', 'land_h', 'land_w', 'land_v', 'land_p', 'land_e', 'fore', 'wall_top_e', 'wall_face', 'wall_face_n', 'trench', 'land_ns', 'land_ps', 'wall_face_s', 'west', 'west_n', 'west_e', 'west_s', 'west_m', 'yard', 'yard_n', 'yard_e', 'yard_s', 'yard_g', 'yard_g_n', 'yard_g_s', 'land_m', 'land_v_m', 'land_h_m', 'land_p_m', 'fore_m', 'wall_face_m', 'yard_m', 'yard_g_m'];
  if (GROUND.own?.includes('wall_face_e.webp')) SN.push('wall_face_e');
  if (GROUND.reservoir) SN.push(...GROUND.reservoir);
  const sheet={mill:3,port:4,dam:5}[MAPID], local=sheet ? json('art/foe'+sheet+'.json') : null, pics={};
  const kitMeta=async path=>{
    const J=await json(path);
    for (const [name,[w,h,data]] of Object.entries((await local).book)) {
      J.S['z_'+name]=[w,h]; pics['art/ui/z_'+name+'.webp']='data:image/webp;base64,'+data;
    }
    return J;
  };
  const type = preload(loadType(blobOf)), kit = preload(loadKit(async (u,panel) => pics[u] || (PK || panel || u.startsWith('art/ui/k_') ? URL.createObjectURL(await blobOf(u)) : urlOf(u)), local ? kitMeta : json, !touch)); await LD.step(.2, '读取图像');
  addEventListener('pointerup', () => snd.on ? snd.wake() : snd.start(), true); if (!touch) snd.start();        // 手机上等头一回点屏幕再创建音频上下文
 
  R = makeGL(canvas);
  // 手机也并行下载压缩图片，等实际用到时才解码。单文件版已经有全部图片。
  const read = (u, raw) => {
    if (touch) {
      const compressed = PK ? () => null : preload(blobOf(u));
      return async () => one(img(u, raw, await compressed()));
    }
    return preload(one(img(u, raw)));
  };
  const names = ['boss', 'zomb', 'elite', 'support', 'gear', 'flame', 'blast', 'foe2', 'boss2', 'brute'];
  if (local) names.push('foe'+sheet,'boss'+sheet);
  let got=0;
  // 图和清单各一份，另有场景清单、木料和骨骼两份。触屏延迟解码也只记一次。
  const total=names.length*2+SN.length+4, one=async p=>{const r=await p;LD.set(.2+.28*++got/total);return r;};
  const metadata = Promise.all([...names.map(n => one(n==='foe'+sheet ? local : json('art/' + n + '.json'))), one(json(sceneFile('scene.json')))]);
  const [boss, zomb, elite, sup, equipment, flame, blast, foe, boss2, cuts, foe3, boss3] =
    names.map(n => read('art/' + n + '.webp'));
  const rigImage=read('art/rig.webp',true), rigData=preload(one(json('art/rig.json')));
  const logs = read(sceneFile('logs.webp'));
  const sc = SN.map(n => read(sceneFile(n + '.webp'), /_n$/.test(n)));
  if (!PK) ahead([sceneFile('yard_g.json'), sceneFile('walltop.json'), ...TOPS.map(q => sceneFile('wall_top' + q + '.webp')), ...TOPS.map(q => sceneFile('walltop' + q + '.webp')), ...['wall_hut', 'wall_top_d', 'walltop_d'].map(n => sceneFile(n + '.webp')), ...['farm.webp', 'farm.json', 'farm_m.webp', ...['med', 'life', 'site'].flatMap(n => [n + '.webp', n + '_e.webp', n + '_m.webp', n + '.json'])].map(n => 'art/' + n)]);
  const [bj, zj, ej, pj, gearJ, fj, xj, kj, b2j, cutJ, ...more] = await metadata;
  const sj=more.pop(), [k3j,b3j]=more;
  const zi = await zomb(); mark('读图'); await LD.step(.3, '准备丧尸');
  atlas = new Art.Atlas(4096, 8192, touch ? .5 : 1);
  Z = Art.bakeZombies(atlas, zi, zj); release(zi);
  const li = await logs(); LG = Art.bakeLogs(atlas, li, sj.logs); release(li); mark('丧尸');
  const fire = await flame(); X = Art.bakeFx(atlas, fire, fj); release(fire);
  const xi = await blast(); X.bl = Art.bakeBlast(xi, xj); tX = upload(xi);
  const pi = await sup(); X.sup = {}; X.hub = Object.fromEntries(Object.entries(pj.hub || {}).map(([k, [u, v]]) => { const [, , w, h, W, H] = pj[k]; return [k, [(u / w - .5) * W, (.5 - v / h) * H]]; }));        // 直升机的桨轴在图上哪儿，换算成离图中心多远
  // 地面上的榴弹炮、火箭炮不在场景里露面，不占总图；高的先放，一排里少空着
  for (const k of Object.keys(pj).filter(k => !['hub', 'qf45', 'bm30'].includes(k)).sort((p, q) => pj[q][3] - pj[p][3])) { const [a, b, w, h, W, H] = pj[k], r = atlas.add(w, h, g => g.drawImage(pi, a, b, w, h, 0, 0, w, h)); r.w = W; r.h = H; X.sup[k] = r; }
  release(pi); G = Art.bakeGuns(atlas); Marks.warm(R);
  const ki = await foe(); KZ = Art.bakeFoe2(atlas, ki, kj); release(ki); mark('特效');
  if (local) {
    const im=await foe3();
    const add=Art.bakeFoe2(atlas,im,k3j);
    X.hook=add.hook; Object.assign(KZ.k,add.k); Object.assign(kj.k,k3j.k);

    ZB3=Art.bakeBoss(await boss3(),b3j,k3j.net ? im : null,k3j.net);
    release(im);
  }
  tZ = R.pages(atlas, { mip: true }); tF = upload(KZ.c);
  const ei = await elite(); ZE = Art.bakeElite(ei, ej); release(ei); tE = upload(ZE.c);
  ZB = Art.bakeBoss(await boss(), bj); tB = upload(ZB.c);
  ZB2 = Art.bakeBoss(await boss2(), b2j); tB2 = upload(ZB2.c);
  const cut = await cuts(), cw = cut.width, ch = cut.height;
  const parts = partsOf(ZB, ZB2, ZE.big, cutJ, b => [b.x/cw,b.y/ch,(b.x+b.pw)/cw,(b.y+b.ph)/ch], ZB3);
  brutePages = [tE,tB,tB2,upload(cut)];
  if (local) brutePages.push(upload(ZB3.c));
  brutes = new Brutes(parts, (t,e) => sim.emit(t,e));
  sim.bruteHit = (id,d,c,dir,zone) => brutes.hit(id,d,c,dir,zone,sim.wp);
  mark('高级'); await LD.step(.5, '准备场景');
  for (let i = 0; i < SN.length; i++) { ST[SN[i]] = upload(await sc[i](), /_n$/.test(SN[i])); if (/_n?s$|_ps$/.test(SN[i])) R.shade(ST[SN[i]]); if (i % 2) await LD.step(.55 + .1 * i / SN.length); } for (const n of SN) if (/_m$/.test(n)) { const a = n.slice(0, -2); R.mask(ST[a], ST[n], a === 'land', a === 'wall_face' ? .8 : 1); } mark('场景'); scene = game.scene = new Scene(R, GROUND, sj, ST); bodies = new Bodies(zj, ej, kj); rags = new Rags(bodies, sim.X); horde = new Horde(R, Z, ZE, KZ, X, bodies, rags, sim); men = await Men.make(R, Z, KZ, X, bodies, rags, sim).catch(e => (console.warn('丧尸画法退回脚本', e), null)); tS0 = skyTexture(false); tS1 = skyTexture(true); await LD.step(.67, '准备鼠鼠');
  rigs=game.rigs=await loadActors(R,touch ? .5 : 1,part,
    fresh=>!fresh?rigData():PK?json('art/rig.json'):resource('art/rig.json','json',true),
    async fresh=>!fresh?rigImage():img('art/rig.webp',true,PK?null:await resource('art/rig.webp','blob',true)),release);
  game.still=(...a)=>rigs.still(R,...a);        // 界面上的立绘
  mark('骨骼');
  gearArt={t:upload(await equipment()),f:{}}; cutS(gearJ,gearArt.t);
  for(const [area,atlas] of [['mill','tank'],['port','navy'],['dam','beam']])if(reach(area)){
    const [im,J]=await Promise.all([img('art/'+atlas+'.webp'),json('art/'+atlas+'.json')]);
    tankPictures(im,J); cutS(J,upload(im));
  }
  await LD.step(.72);
  if (WaterArt.on) WaterArt.init(R);
  if (PourArt.on) PourArt.init(upload(await img('art/mill/pour.webp')), await json('art/mill/pour.json'));
  let farmCount=0; { const [fi, fj] = await Promise.all([img('art/farm.webp'), json('art/farm.json')]); farm = { t: upload(fi), f: {}, stake: upload(await img('art/ui/i_clear.webp')) }; R.mask(farm.t, upload(await img('art/farm_m.webp'))); for (const n of ['med', 'life', 'site']) { LD.set(.74 + .02 * ++farmCount); const [mi, me, mj] = await Promise.all([img(`art/${n}.webp`), img(`art/${n}_e.webp`), json(`art/${n}.json`)]), D = farm[n] = { a: solidOf(mi), t: upload(mi), e: upload(me), f: {} }; R.mask(D.t, upload(await img(`art/${n}_m.webp`))); for (const k in mj.f) { const [x, y, w, h, ox, oy] = mj.f[k], q = [x / mj.w, y / mj.h, (x + w) / mj.w, (y + h) / mj.h]; q.o = [ox / mj.q, oy / mj.q, w / mj.q, h / mj.q]; q.t = D.t; D.f[k] = q; } } for (const k in fj.f) { const [x, y, w, h, ox, oy] = fj.f[k], q = [x / fj.w, y / fj.h, (x + w) / fj.w, (y + h) / fj.h], u = RK / fj.q; q.o = [ox * u, oy * u, w * u, h * u]; farm.f[k] = q; } } FX = makeShots({ part, flash, lights, cam, sim, snd, chutes, decal: (x, z, w, life) => decal(X.scorch[(Math.random() * 3) | 0], x, z, w, .9, life) }); mark('鼠'); await LD.step(.8, '准备营地');
  let sv = null; try { sv = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } if (sv && !Q.has('new')) { sim.load(sv); game.saved = sv; if (sv.lamp === 'off') game.lamp = 'off'; if (sv.skA) game.auto = sv.skA; game.inY = sv.inY || null; if (sv.hop) hopIn(sim, sv.hop); await LD.step(.81, '结算离线收益'); res0 = { ...sim.res, food: sim.amountOf('food') }; off = gone(sv.at); offAt = Date.now(); }
  await campArt(sim.townLv); await LD.step(.84); await topArt(sim.wall); Sky.set(sim); await LD.step(.89); yard = game.yard = new Yard(sim); yard.gj = await json(sceneFile('yard_g.json')); yard.fed = m => { const [x, y] = sxy(m.x, sim.wallH + m.h + 56, m.z); Hud.plus(x, y); }; game.farm = farm; game.scene = scene;
  for (let i = 0; i < sim.slots.length; i++) { const m = new Mate(i); const p = m.post(sim.slots[i]); m.x = p[0]; m.z = p[1]; m.h = sim.slots[i].y; m.seat(sim.slots[i]); if (!sim.slots[i].r) { m.act = 'gone'; m.q.push({ do: 'gone', t: 1e9 }); } game.mates.push(m); }
  for (const s of sim.slots) for (const j of [0, 1]) { const m = new Hand(s.i, j), p = m.post(s); m.x = p[0]; m.z = p[1]; m.h = s.y; m.seat(s); if (!s.lds[j]) { m.act = 'gone'; m.q.push({ do: 'gone', t: 1e9 }); } game.hands.push(m); } game.all = [...game.mates, ...game.hands];
  cam.p = clamp((sim.wallH - 112) / (27 * 12)); resize(); addEventListener('resize', resize); await LD.step(.92, '准备界面'); await kit(); await type(); initKit(game); initHud(); initRats(); await LD.step(.95); initShop(); initLab(); initMap(); initTrain(); initCamp(); initButts(); initMenu({ save, reset, debug: () => Debug.toggle() }); initUiSound(); while (!prepLooks(30)) await LD.step(.98); mark('头像'); go('day'); { const a = $('#again'), b = $('#go'); b.textContent = game.saved ? '继续游戏' : '开始游戏'; if (!game.saved && old2()) b.insertAdjacentHTML('beforebegin', '<small>武器研发线已重排，需从新的一局开始。旧存档已保留。</small>'); a.hidden = !game.saved; b.onclick = start; a.onclick = () => { if (a.dataset.s) return reset(); a.dataset.s = 1; a.textContent = '确认删除存档并重新开始'; }; } Road.init(game, wheelScene, fromCamp => { if (!game.firing) go(fromCamp ? wallOf() : 'camp'); }); Debug.init(game, { key: KEY, save, move: game.move, load: s => { localStorage.setItem(KEY, s); game.dead = 1; location.reload(); } }); ready = true; mark('好了'); if (!PK) setTimeout(sweep, 20000); await LD.step(1); setTimeout(() => $('#load').remove(), 700); document.body.classList.add('ready'); game.fade = 0;
  view(0); Title.init(game); if (Q.has('play') || arrived()) { start(); Title.end(); } requestAnimationFrame(loop);
}
const PK = globalThis.PK, LD = globalThis.LD;        // PK 是打包以后拆图的（index.html）
const json = async u => PK ? PK.json(u) : resource(u, 'json'), blobOf = async u => PK ? PK.blob(u) : resource(u, 'blob');
async function img(u, raw, downloaded) {
  const b = downloaded ?? await blobOf(u);
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(b, { premultiplyAlpha: raw ? 'none' : 'premultiply', colorSpaceConversion: 'none' }); }
    catch { /* 部分浏览器能用 img 读取 WebP，但不能直接从 Blob 创建位图 */ }
  }
  const im = new Image(), url = URL.createObjectURL(b);
  try {
    im.src = url;
    await im.decode();
    return im;
  } catch { throw new Error('无法读取图片 ' + u); }
  finally { URL.revokeObjectURL(url); }
}
// 贴图坐标是归一化的，手机把大图宽高减半；上传完立即归还解码和画布内存。
function release(im) {
  if (im instanceof HTMLCanvasElement) im.width = 1;
  else if (im instanceof HTMLImageElement) im.removeAttribute('src');
  else im.close?.();
}
function upload(im, raw = false) {
  const scale = touch && im.width * im.height > 512 * 512 ? .5 : 1;
  try { return R.tex(im, { mip: true, raw, scale }); }
  finally { release(im); }
}
function skyTexture(day) {
  const c = Art.bakeSky(day);
  // 手机直接传像素，绕过部分驱动在 2D 画布和 WebGL 间复制时出现的黑图。
  const t = R.tex(touch ? c.getContext('2d').getImageData(0, 0, c.width, c.height) : c);
  release(c);
  return t;
}
const tick = () => new Promise(r => setTimeout(r, 0));
// 营地长到第几步就装第几步的图；换的时候新的装好了再丢旧的
// 墙头：城墙升了一级就把新开的工位拼上去，旧的那张慢慢化过去
const TOPS = ['', '_n', '_s', '_m'], beat = () => new Promise(r => requestAnimationFrame(r)); let topN = '', topW = -1;
const topArt = async (w, soft) => {
  w = topLv(w); if (topW === w) return; topW = w; const key = layout(w).join(); if (topN === key) return Top.set(w); topN = key; let L = [], N = [];
  try {
    const [J, hut, D, E, B, K] = await Promise.all([json(sceneFile('walltop.json')), ...['wall_hut', 'wall_top_d', 'walltop_d'].map(n => img(sceneFile(n + '.webp'), true)), ...['wall_top', 'walltop'].map(n => Promise.all(TOPS.map(q => img(sceneFile(n + q + '.webp'), q === '_n'))))]); L = [hut, D, E, ...B, ...K]; const box = scene.J.box.wall_top; J.W = Math.round((box[2] - box[0]) * J.k);
    for (let i = 0; i < 4 && topN === key; i++) { if (soft) await beat(); const c = compose(B, K, J, box, w, i, hutCut(B[i], hut, J, i)); if (soft) await beat(); N.push(upload(touch ? c.getContext('2d').getImageData(0, 0, c.width, c.height) : c, i === 1)); }        // 玩着的时候一帧只做一样，不顿
    if (soft) await beat(); if (topN === key) { Top.set(w); Deep.set(D, E, J, box, w); R.deep(Deep.a, Deep.w, Deep.h); Floor.set(J.foot, w, sim.slots); }
  } catch (e) { if (!soft) throw e; if (topN === key) { topN = ''; setTimeout(() => topW = -1, 4000); } }        // 断网没下下来：过几秒再来
  L.forEach(release); if (topN !== key) return N.forEach(q => R.gl.deleteTexture(q)); const old = {}, del = () => { for (const k in old) old[k] && R.gl.deleteTexture(old[k]); };
  TOPS.forEach((q, i) => { const k = 'wall_top' + q; old[k] = ST[k]; ST[k] = N[i]; }); R.shade(ST.wall_top_s); R.mask(ST.wall_top, ST.wall_top_m, false, .62); Top.set(w);
  if (soft && old.wall_top) { scene.wasTop?.del(); scene.wasTop = { t: old, k: 0, del }; } else del();
};
let campN = -1; const campArt = async (k, soft) => { k = GROUND.camps?.[k] ?? k; if (campN === k) return; campN = k; const L = ['', '_n', '_e', '_s', '_m'], I = await Promise.all(L.map(q => img(sceneFile(`camp${k}${q}.webp`), q === '_n'))); if (campN !== k) return I.forEach(release); const old = {}, del = () => { for (const q of L) if (old[q]) R.gl.deleteTexture(old[q]); }; L.forEach((q, i) => { old[q] = ST['camp' + q]; ST['camp' + q] = upload(I[i], q === '_n'); }); if (soft && old['']) { scene.was?.del(); scene.was = { t: old, k: 0, del }; } else del(); R.shade(ST.camp_s); R.mask(ST.camp, ST.camp_m); };
const solidOf = im => { const w = im.width >> 3, h = im.height >> 3, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const q = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = q[i * 4 + 3]; c.width = 1; return { w, h, d }; };
const cutS = (J, T) => { for (const k in J.f) { const [x, y, w, h, ox, oy] = J.f[k], q = [x / J.w, y / J.h, (x + w) / J.w, (y + h) / J.h], u = RK / J.q; q.o = [ox * u, oy * u, w * u, h * u]; q.t = T; gearArt.f[k] = q; } };
function resize() { const d = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2), w = innerWidth, h = innerHeight, k = Math.min(1, 2560 / (w * d)); R.size(Math.max(2, Math.round(w * d * k)), Math.max(2, Math.round(h * d * k))); }
function save() { if (game.firing || !game.started || game.dead || hid || sim.intro || Q.has('new')) return false; try { localStorage.setItem(KEY, JSON.stringify({ ...sim.save(), lamp: game.lamp, skA: game.auto, inY: game.inY })); return true; } catch (e) { if (!game.nosave) { game.nosave = 1; Hud.say('无法保存进度', '当前浏览器不支持本地存档，关闭后进度会丢失', 4, 'red'); } } }
game.save = save;
function old2() { try { return !Q.has('new') && !!localStorage.getItem('shuda-2'); } catch { return false; } }
// 坐车换据点：那边的存档写进去，重新开页，直接进游戏（index.html 照存档里的 map 选图）
game.move = (o, name) => {
  if (Q.has('new')) return false;
  try { localStorage.setItem(KEY, JSON.stringify({ ...o, lamp: game.lamp, skA: game.auto, inY: {} })); sessionStorage.setItem('shuda-go', name); } catch { return false; }
  game.dead = true; if (Q.has('map')) { const u = new URL(location.href); u.searchParams.delete('map'); location.href = u; } else location.reload(); return true;
};
function arrived() { try { const v = sessionStorage.getItem('shuda-go'); sessionStorage.removeItem('shuda-go'); return !!v && game.saved; } catch { return false; } }
function reset() {
  try { if (!Q.has('new')) localStorage.removeItem(KEY); }
  catch { return toast('无法删除存档'); }
  game.dead = true; // 阻止重新加载触发的 pagehide 把刚删除的存档写回去
  location.reload();
}
// 关页和切后台共用离线结算。短暂切走保留战场，满 90 秒后按驻守算。
let off = null, offAt = 0;        // 打开游戏那一次在加载的时候就算好（八小时要算三百毫秒），点了开始再说
const gone = at => sim.offline((Date.now() - at) / 1000, game.paused);
// 整局换了（离线结算、调试读档、进出试枪场）：战场上留着的尸体、火花清掉，人直接站到位；夜里（试枪场一直是夜里）拿好家伙守着，白天才各忙各的
const reseat = game.reseat = () => {
  scene.sq.length = yard.life.departing.length = 0; snd.cut();
  acc = game.ate = yard.off = game.trig = game.tap = 0; game.called = false;
  yard.cooks.length = 0; rags.reset(sim); sim.freed.length = 0; tidy(3);
  for (const m of game.all) {
    const s = sim.slots[m.i];
    m.old = m.dy = m.joy = 0;
    if (on(m)) { [m.x, m.z] = m.post(s); m.h = s.y; m.seat(s); sim.phase === 'day' && !sim.dusk ? m.day(sim, game.mates) : m.stand(s); }
    else { m.act = 'gone'; m.q = [{ do: 'gone', t: 1e9 }]; }
  }
};
// 在试枪场里的工夫，营地照常有收成
game.back_ = at => { if (Date.now() - at > 9e4) away(at, gone(at), '试枪 '); else { dayMark(); refresh(); } };
function away(at, o = gone(at), what = '离开 ') {
  if (!o) return;
  scene.sq.length = yard.life.departing.length = 0;
  if (o.leftBattle) { reseat(); if (cur === 'night') go('day', 1); }
  dayMark(); refresh(); campArt(sim.townLv); const L = [rewardText(o.got), o.trips > 0 ? `小队完成探索 ${o.trips} 次` : '', ...(o.halts || []).map(([i, w]) => `小队 ${i + 1} 自动探索已停止：${w}`), o.aid > 0 ? '缺粮时领到了接济干粮' : '', o.visits > 0 ? `访客增加 ${o.visits} 位` : '', o.rats > 0 ? `新来 ${o.rats} 只鼠鼠` : '', o.done.length ? `研究完成：${o.done.map(k => sim.labName(k)).join('、')}` : '', o.made.length ? `制造完成：${o.made.map(nameOf).join('、')}` : ''].filter(Boolean); Hud.say(what + tim(o.t), L.join('<br>'), 7, 'sun_'); save(); }
// 贸易站的大单：来了、交齐了、过期了、回礼到了
const bulkSay = e => {
  const who = WHO[e.w].n;
  if (e.s === 'new') toast(`大单：${who}收购${tradeName(e.k)} ${e.n.toLocaleString()}`);
  else if (e.s === 'done') { snd.done('goal'); toast(`大单完成，${who}的回礼两夜后到`); }
  else if (e.s === 'off') toast(`${who}的大单已过期`);
  else { const gun = e.got.find(q => q[0] === 'gun'); snd.done(); toast(`收到${who}回礼　${gun ? nameOf(gun[1]) : rewardText(e.got)}`); }
};
let res0 = null; const dayMark = () => { const now = { ...sim.res, food: sim.amountOf('food') }; if (res0) { game.inY = {}; for (const k in now) game.inY[k] = Math.max(0, now[k] - res0[k]); } res0 = now; };        // 一天多了多少，悬停在材料上看得到
canvas.addEventListener('webglcontextlost', () => { save(); note('显卡连接中断，画面无法显示', '重新载入后恢复', 1); });
let hid = 0;
function suspend() {
  if (!game.started || game.dead || hid) return;
  save(); hid = Date.now(); snd.hold(true);
}
function resume() {
  if (!hid || document.hidden || game.dead) return;
  const at = hid; hid = 0; last = performance.now();
  if (game.firing) return snd.hold(game.paused);        // 试枪场里没有离线这回事，出去的时候一起算
  const report = gone(at);
  if (report) away(at, report);
  else if (!game.paused) { refresh(); save(); }
  snd.hold(game.paused);
}
document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());
addEventListener('pagehide', suspend);
addEventListener('pageshow', resume);
// 竖着拿的时候那层提示上的按钮：能锁横屏的浏览器才有
if (document.fullscreenEnabled && screen.orientation?.lock) { const b = $('#turn .btn'); b.hidden = false; b.onclick = () => wide().catch(() => { }); }
const on = m => { const s = sim.slots[m.i]; return s.g && m.rat(s); }, onW = m => sim.slots[m.i].g || m.act !== 'gone';      // 这只在岗
function start() { if (game.started) return; game.started = true; sim.twin = new Twin(sim.B); sim.setCap(pacer.n); if (touch) { sim.capM = 4200; sim.setCap(); if (innerWidth < 1100 && document.fullscreenEnabled) wide().catch(() => { }); } snd.start(); const fresh = !game.saved && !Q.has('play'); if (fresh) Title.hand(); else { if (!game.saved) sim.introSkip(); Title.go(); } if (!off) res0 = { ...sim.res, food: sim.amountOf('food') }; if (game.saved) { const b = gone(offAt); if (off && b) { off.t += b.t; off.rats += b.rats; off.aid += b.aid; off.done.push(...b.done); off.made = [...new Set([...off.made, ...b.made])]; for (const k in b.got) off.got[k] = (off.got[k] || 0) + b.got[k]; } setTimeout(() => away(0, off || b), Title.on ? 420 : 60); } document.body.classList.add('play'); $('#title').classList.add('off'); fit(); for (const m of game.all) if (on(m)) m.day(sim, game.mates); setInterval(() => { if (!document.hidden) save(); }, 5000);
}

// ---------- 事件 → 声音和特效 ----------
function onEvents() { const ld = yard.landedNow();
  for (const e of sim.ev) { dep.z = null; Talk.heard(e);
    if (e.t === 'shot') FX.shot(e, rigs.source(sim.slots[e.i] || sim.my,e.g)); else if (e.t === 'imp') { FX.impact(e.x, e.y, e.a ?? -.5, e.h, e.p, e.g, e.th || 0, e.z, e.my); if (e.h >= 0 && e.h < 4 && Math.random() < .45) snd.hit(Math.min(e.h, 2), e.x); }
    else if (e.t === 'toss') FX.toss(e, rigs.source(sim.slots[e.i] || sim.my,e.g,sim.shells));
    else if (e.t === 'pool') FX.pool(e);
    else if (e.t === 'flares') FX.flares(e);
    else if (e.t === 'reload') snd.reload(e.i < 0 ? sim.my.G : GUN[sim.slots[e.i].g]);
    else if (e.t === 'done') { snd.done(); toast(e.k ? `${nameOf(e.id)} 研究完成：${GUN[e.id].ammo[e.k].name}` : `研究完成：${sim.labName(e.id)}`); refresh(); save(); }
    else if (e.t === 'flak') FX.burst(e.x, e.y, e.R);
    else if (e.t === 'birds') { snd.caw(3);  }
    else if (e.t === 'caw') { if (game.T > cawT) { cawT = game.T + rr(9, 20); snd.caw(1); } }
    else if (e.t === 'peck') { const [x, y] = sxy(e.x, e.y, e.z); plume(x, y, 1, 30); }
    else if (e.t === 'bdie') { const [x, y] = sxy(e.x, e.y, e.z); plume(x, y, e.v ? 12 : 5, 90); part({ k: 'sp', x, y, vx: rr(-20, 40), vy: rr(0, 40), g: 240, life: .35, s: e.v ? 34 : 18, f: (Math.random() * 3) | 0 }); if (game.T > cawT - 8) { cawT = game.T + rr(12, 18); snd.caw(1); } }
    else if (e.t === 'splat') { const [x, y] = sxy(e.x, e.y, e.z); plume(x, y + 6, e.v ? 6 : 2, 50); if (!e.y) decal(X.pool2, e.x, e.z, e.v ? 46 : 24, .7, 20); if (e.v) snd.thud(260); }
    else if (e.t === 'gib') gore(e);
    else if (e.t === 'drop') snd.groan();
    else if (e.t === 'howl') { snd.howl(); const [x, y] = sxy(e.x - 8, e.y + 8, e.z); for (let i = 0; i < 3; i++) part({ k: 'wv', x, y, life: .5 + i * .16, r: 110 + i * 55, w: 2.4 }); cam.sh = Math.max(cam.sh, 1.6); }
    else if (e.t === 'raise') { snd.raise(); const [x, y] = sxy(e.x, e.y, e.z); for (let i = 0; i < 9; i++) part({ k: 'sm', x: x + rr(-90, 90), y: y + rr(-20, 14), vx: rr(-14, 14), vy: rr(8, 34), life: rr(.8, 1.6), s: rr(12, 22), gr: 22, a: .3, f: i & 3, dirt: 1 }); }
    else if (e.t === 'wake') { const [x, y] = sxy(e.x, e.y, e.z); for (let i = 0; i < 2; i++) part({ k: 'sm', x: x + rr(-8, 8), y, vx: rr(-16, 16), vy: rr(10, 30), life: rr(.5, .9), s: rr(8, 14), gr: 20, a: .34, f: i, dirt: 1 }); }
    else if (e.t === 'spit') { snd.spit(); }
    else if (e.t === 'acid') { const [x, y] = sxy(e.x, e.y, e.z); snd.fizz(); for (let i = 0; i < 12; i++) { const a = rr(0, 3.1), v = rr(20, 130); part({ k: 'gr', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, life: rr(.3, .8), s: rr(1.6, 3.8) }); } for (let i = 0; i < 4; i++) part({ k: 'sm', x, y, vx: rr(-14, 14), vy: rr(14, 40), life: rr(.8, 1.6), s: rr(9, 16), gr: 20, a: .36, f: i, gas: 1 }); }
    else if (e.t === 'mount') snd.groan();
    else if (e.t === 'ball') { const [x, y] = sxy(e.x, e.y, e.z); snd.thud(620); cam.sh = Math.max(cam.sh, 5); for (let i = 0; i < 10; i++) part({ k: 'sm', x: x + rr(-30, 30), y: y + rr(-24, 20), vx: rr(-60, 60), vy: rr(6, 50), life: rr(.5, 1.1), s: rr(16, 30), gr: 34, a: .34, f: i & 3, dirt: 1 }); for (let i = 0; i < (e.live ? 5 : 16); i++) gore({ x: e.x + rr(-22, 22), y: e.y + rr(-18, 22), z: e.z, i: 1e9, id: i, v: (Math.random() * 8) | 0, ty: 0, f: 26 + (i & 3), ro: rr(0, 6), had: 0, m: 0, all: 1, p: 240, vx: rr(-60, 60), vy: rr(0, 80), r0: 8, burn: 0 }); }
    else if (e.t === 'captain') { snd.howl(1); cam.sh = Math.max(cam.sh, 4); Hud.say(e.name, '小头目来袭', 3, 'red'); }
    else if (e.t === 'captdown') { Hud.say(`击杀${e.name}`, rewardText(e.got), 3.2, 'sun_'); refresh(); } else if (e.t === 'mobpay') { const s = rewardText(e.got); if (s) Hud.up(...sxy(e.x, e.y, e.z), s); }
    else if (e.t === 'giant') { snd.howl(1); cam.sh = Math.max(cam.sh, 5); }
    else if (e.t === 'gslam') { const [x, y] = sxy(e.x, e.y, e.z); snd.thud(700); cam.sh = Math.max(cam.sh, 9); for (let i = 0; i < 16; i++) part({ k: 'sm', x: x + rr(-60, 30), y: y + rr(-6, 14), vx: rr(-60, 60), vy: rr(10, 60), life: rr(.5, 1.2), s: rr(16, 30), gr: 34, a: .4, f: i & 3, dirt: 1 }); for (let i = 0; i < 8; i++) part({ k: 'ch', x: x + rr(-40, 20), y, vx: rr(-120, 120), vy: rr(80, 280), g: 720, life: rr(.5, 1), s: rr(4, 9), r: rr(0, 6), vr: rr(-16, 16), fy: y - 14 }); }
    else if (e.t === 'boss') { snd.howl(1); snd.bell('boss'); cam.sh = Math.max(cam.sh, 6); Hud.say(e.name, e.back ? '再次出现' : 'Boss 来袭', 4, 'red'); }
    else if (e.t === 'breach') { brT0 = sim.t; const [x, y] = sxy(8, sim.wallH * .7, e.z); snd.boom(3); snd.thud(700); cam.sh = Math.max(cam.sh, 11); for (let i = 0; i < 26; i++) part({ k: 'ch', x: x + rr(-14, 20), y: y + rr(-60, 50), vx: rr(20, 260), vy: rr(-20, 260), g: 720, life: rr(.7, 1.6), s: rr(4, 12), r: rr(0, 6), vr: rr(-16, 16), fy: e.z * SHY + rr(-8, 14) }); for (let i = 0; i < 16; i++) part({ k: 'sm', x: x + rr(-20, 30), y: y + rr(-70, 50), vx: rr(0, 110), vy: rr(-10, 40), life: rr(.8, 1.9), s: rr(18, 38), gr: 36, a: .45, f: i & 3, dirt: 1 }); Hud.say('城墙出现缺口', '丧尸正从缺口爬上城墙', 4, 'red'); }
    else if (e.t === 'empty') { snd.bell('empty'); Hud.say('城墙无人防守', sim.musWhy() ? '' : '敲响集结铃，召集鼠鼠和民兵', 4, 'red'); }
    else if (e.t === 'bossroar') { if (sim.boss?.k>=13 && sim.boss.k<=15) snd.harbor(sim.boss.k); const k = sim.gk(), [x, y] = sxy(e.x - 20, e.y + (e.i === undefined ? 0 : 140 * k), e.z), [gx, gy] = sxy(e.x, 0, e.z); snd.howl(1); snd.growl(1.4); snd.boom(1); cam.sh = Math.max(cam.sh, e.first ? 6 : 10); for (let i = 0; i < 5; i++) part({ k: 'wv', x, y, life: .5 + i * .2, r: 150 + i * 95, w: 3.4 - i * .4 }); if (e.i !== undefined) for (let i = 0; i < 26; i++) { const s = i & 1 ? 1 : -1; part({ k: 'sm', x: gx + s * rr(10, 60), y: gy + rr(-4, 12), vx: s * rr(60, 220), vy: rr(6, 40), life: rr(.7, 1.6), s: rr(16, 32), gr: 42, a: .36, f: i & 3, dirt: 1 }); } }
    else if (e.t === 'bosscharge') { if (sim.boss?.k>=13 && sim.boss.k<=15) snd.harbor(sim.boss.k,1); snd.growl(1.2); if (sim.boss?.k===11) snd.magnet(); chG = 0; }
    else if (e.t === 'bosshit') { snd.howl(1); cam.sh = Math.max(cam.sh, 11); }
    else if (e.t === 'bossbreak') { const k = sim.gk(), [x, y] = sxy(e.x - 10, e.y + (e.i === undefined ? 0 : 110 * k), e.z); snd.thud(700); if (sim.boss?.k===10) snd.ping(); snd.howl(); cam.sh = Math.max(cam.sh, 7); flash(x, y, 190, [1, .86, .6], 2.2, .16); part({ k: 'wv', x, y, life: .35, r: 170, w: 5 }); for (let i = 0; i < 14; i++) part({ k: 'ch', x: x + rr(-24, 24), y: y + rr(-20, 30), vx: rr(-190, 190), vy: rr(40, 260), g: 720, life: rr(.5, 1), s: rr(4, 9), r: rr(0, 6), vr: rr(-16, 16), fy: y - 110 * k }); plume(x, y, 16, 130); }
    else if (e.t === 'bstep') { const [x, y] = sxy(e.x, (e.y||0)+2, e.z), u = clamp(1.15 - Math.abs(e.x - (cam.left + cam.vw * .45)) / 1300, .15, 1); snd.thud((e.fall ? 800 : 320) * u); cam.sh = Math.max(cam.sh, (e.fall ? 11 : 2.8) * u); for (let i = 0; i < (e.fall ? 25 : 7); i++) part({ k: 'sm', x: x + rr(-30, 24), y: y + rr(-3, 6), vx: rr(-46, 46), vy: rr(6, 30), life: rr(.5, 1), s: rr(11, 22), gr: 26, a: .34, f: i & 3, dirt: 1 }); }
    else if (e.t === 'bossdown') { if(e.k>=13 && e.k<=15) snd.harbor(e.k,2); const r = e.rat && sim.visitor(e.rat); Hud.say(`击败${e.name}`, [rewardText(e.got), r && `${r.n} 在篝火旁等候`].filter(Boolean).join('<br>'), 6, 'sun_'); snd.done('win'); save(); }
    else if (e.t === 'moonwin') { Hud.say('守住血月', rewardText(e.got), 6, 'sun_'); snd.done('win'); }
    else if (e.t === 'bossgone') Hud.say(`${e.name}撤退`, `剩余生命 ${Math.ceil(e.u * 100)}%，恢复后再次来袭`, 5, 'red');
    else if (e.t === 'gflee') { const [x, y] = sxy(e.x, e.y, e.z); for (let i = 0; i < 26; i++) part({ k: 'sm', x: x + rr(-70, 60), y: y + rr(0, 150), vx: rr(-20, 60), vy: rr(10, 60), life: rr(.9, 2), s: rr(20, 40), gr: 34, a: .5, f: i & 3, d: .5 }); }
    else if (MAPID==='port' && portEvent(e,sim,snd,part,flash)) continue;
    else if (ZB3 && MAPID!=='port' && (MAPID==='dam' ? damEvent : millEvent)(e,sim,snd,part,flash)) continue;
    else if (e.t === 'gbreak') { const [x, y] = sxy(e.x, e.y, e.z), k = sim.gk(); snd.thud(700); snd.ping(); cam.sh = Math.max(cam.sh, 7); e.mob || Hud.say('装甲已击碎', '', 2.6, 'sun_'); for (let i = 0; i < 44; i++) part({ k: 'ch', x: x + rr(-50, 40), y: y + rr(20, 170) * k, vx: rr(-220, 220), vy: rr(20, 320), g: 720, life: rr(.8, 1.6), s: rr(6, 20), r: rr(0, 6), vr: rr(-16, 16), fy: y - rr(0, 14) }); for (let i = 0; i < 26; i++) part({ k: 'em', x: x + rr(-40, 30), y: y + rr(40, 150) * k, vx: rr(-200, 200), vy: rr(0, 240), g: 500, life: rr(.2, .5), s: rr(1.4, 3) }); }
    else if (e.t === 'pop') { const [x, y] = sxy(e.x, e.y, e.z); snd.gas(x); for (let i = 0; i < 22; i++) { const a = rr(0, 6.28), v = rr(40, 240); part({ k: 'bl', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 40, g: 700, life: rr(.4, .9), s: rr(1.6, 4) }); } for (let i = 0; i < 9; i++) part({ k: 'sm', x: x + rr(-20, 20), y: y + rr(-16, 16), vx: rr(-40, 40), vy: rr(-34, 20), life: rr(1.1, 2.4), s: rr(18, 34), gr: 30, a: .34, f: i & 3, gas: 1 }); }
    else if (e.t === 'birth') { const [x, y] = sxy(e.x, e.y, e.z); snd.spit(); for (let i = 0; i < 12; i++) { const a = rr(1.6, 3.6), v = rr(60, 240); part({ k: 'bl', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 60, g: 700, life: rr(.4, .9), s: rr(1.6, 4) }); } for (let i = 0; i < 4; i++) part({ k: 'sm', x: x + rr(-14, 10), y: y + rr(-20, 14), vx: rr(-50, -6), vy: rr(-6, 26), life: rr(.5, 1), s: rr(14, 24), gr: 26, a: .32, f: i, gore: 1 }); }
    else if (e.t === 'screech') { snd.caw(3); snd.howl(1); }
    else if (e.t === 'gfall' || e.t === 'gdie') { const [x, y] = sxy(e.x, e.y, e.z), n = e.t === 'gdie' ? 46 : 14, k = sim.gk(); if (e.t === 'gfall') { snd.thud(700); snd.boom(2); cam.sh = Math.max(cam.sh, 9); } for (let i = 0; i < (e.t === 'gfall' ? 18 : 0); i++) part({ k: 'sm', x: x + rr(-90, 60), y: y + rr(-20, 20), vx: rr(-70, 70), vy: rr(6, 50), life: rr(.8, 1.7), s: rr(24, 44), gr: 40, a: .4, f: i & 3, dirt: 1 }); for (let i = 0; i < n; i++) gore({ x: e.x + rr(-50, 40), y: e.y + rr(0, e.t === 'gdie' ? 150 * k : 60 * k), z: clamp(e.z + rr(-.06, .06), .02, .98), i: 1e9, id: i, v: (Math.random() * 8) | 0, ty: 0, f: 26 + (i & 3), ro: rr(0, 6), had: 0, m: 0, all: 1, p: 200, vx: rr(-60, 60), vy: rr(0, 60), r0: 8, burn: 0 }); }
    else if (e.t === 'head') burstHead(e);
    else if (e.t === 'strafe') { const [x0, y0] = sxy(e.x0, e.y0, e.z0), [x, y] = sxy(e.x, e.y, e.z); part({ k: 'tr', x: x0, y: y0, x1: x, y1: y, life: .07, s: e.mg ? 1.6 : 3 }); if (e.mg) FX.impact(x, y, 0, 0, 2600, '12.7×99'); }
    else if (e.t === 'leave') { const squad = sim.sqs[e.i]; scene.march(squad, sim, true, yard.assemble(squad.ids,game.all)); if (!e.auto) snd.gate(); refresh(); save(); } else if (e.t === 'recall') { save(); } else if (e.t === 'home') { scene.march(sim.sqs[e.i], sim, false); if (e.auto) toast(`小队 ${e.i + 1} 返回　${e.met?.length ? e.met.join('、') + ' 归队　' : ''}${rewardText(e.got) || (e.met?.length ? '' : '没有获得物资')}`); else { snd.whistle(); Hud.say(`小队 ${e.i + 1} 返回`, '', 3, 'sun_'); } refresh(); save(); } else if (e.t === 'sqstop') { toast(`小队 ${e.i + 1} 自动探索已停止：${e.why}`); refresh(); }
    else if (e.t === 'made') { snd.done(); const q = sim.itm(e.u); toast(`制造完成：${nameOf(e.id)}${q && q.q ? `　<span class="q${q.q}">${QN[q.q]}</span>` : ''}${q && GUN[q.g] ? '　已存入武器库' : ''}`); refresh(); } else if (e.t === 'madeA') refresh(); else if (e.t === 'fixed') { toast(`维修完成：${nameOf(e.id)}`); refresh(); }
    else if (e.t === 'cleared') { snd.done('built'); toast('已开拓空地'); refresh(); save(); }
    else if (e.t === 'refitted') { snd.done('built'); toast(`${PAGE.camp.nm(e.k)}${e.expand ? '扩建了' : '装好了'}${sim.modName(e.mod)}`); refresh(); save(); }
    else if (e.t === 'built') { const p = yard.pos(e.k); if (p) yard.dust(p[0], p[1], 22, 80, 1.3); snd.done('built'); toast(`${PAGE.camp.nm(e.k)}${e.lv > 1 ? ` 升到 ${e.lv} 级` : ' 建造完成'}`); refresh(); save(); } else if (e.t === 'site') refresh();
    else if (e.t === 'folk') scene.refIn(Math.random() * 16 | 0, 1);
    else if (e.t === 'town') { campArt(e.lv, 1); toast(`小营地升到 ${e.lv} 级`); }
    else if (e.t === 'depart') { toast(e.name+'离开了营地'); refresh(); }
    else if (e.t === 'visit') { const r = sim.visitor(e.id); if (r && (r.source === '老友' || r.source === '路过')) Hud.say(r.n, (r.source === '路过' && r.job ? r.job + '　' : '') + '来到了篝火旁', 3.4, 'sun_'); refresh(); }
    else if (e.t === 'hired') { const r = sim.ratOf(e.id); if (r) { if (e.road) scene.refIn(r.coat, 0, r.core); snd.done('join'); Hud.say(r.n, '加入营地', 3.4, 'sun_'); } refresh(); } else if (e.t === 'lvup') { const r = sim.ratOf(e.id), m = r && [...game.all].find(m => m.act !== 'gone' && m.rat(sim.slots[m.i]) === r); if (r) { if (m) { const [x, y] = sxy(m.x, sim.wallH + m.h, m.z); Hud.up(x, y + 56, `${e.lv} 级`); } } }
    else if (e.t === 'chapter') Hud.chapter(e.stage);
    else if (e.t === 'goal') { snd.done('goal'); toast(`目标完成：${e.n}`); refresh(); } else if (e.t === 'sub') { const b = SUB[e.i]; if (e.i) Hud.say(b.n, '', 5, 'sun_'); refresh(); } else if (e.t === 'open') { snd.done('goal'); toast(`解锁：${e.n}`); refresh(); } else if (e.t === 'seeds') { toast(`获得种子：${e.L.map(c => CROP[c].n).join('、')}`); refresh(); } else if (e.t === 'truckHome') { snd.done('goal'); toast('已获得：哈奇开斯重机枪（损坏）、制造图纸'); refresh(); } else if (e.t === 'truck') { yard.gatherTruck(game.all); refresh(); } else if (e.t === 'sknew') { toast(e.on ? `技能已装备：${SKILLS[e.k].name}` : `技能已解锁：${SKILLS[e.k].name}，可在菜单中更换`); refresh(); } else if (e.t === 'sup') { toast(`支援装备可用：${nameOf(e.id)}`); refresh(); } else if (e.t === 'supbreak') toast(`${nameOf(e.id)} 损坏，需要维修`);
    else if (e.t === 'eat') { if (e.hungry) toast('有鼠鼠没吃饱，士气下降'); else if (e.raw) toast(sim.cookN ? '熟食不足，部分鼠鼠直接食用食材' : '熟食不足，伙房缺少烹饪人员'); else if (e.low) toast(`${e.low} 只鼠鼠士气不足，可去伙房调整伙食`); } else if (e.t === 'crop') { if (cur === 'camp') PAGE.camp.up(e.i, `<img src="${AS['f_' + e.c]}">+${e.n}`); } else if (e.t === 'gear' || e.t === 'order') refresh();
    else if (e.t === 'jam') { const m = game.mates[e.i], q = sim.my, [x, y] = m ? sxy(m.x, sim.wallH + m.h, m.z) : sxy(q.x, sim.wallH + q.y, q.z); Hud.jam(x, y + (m ? 58 : 80)); snd.ping(); } else if (e.t === 'hot') { const s = sim.slots[e.i], [x, y] = sxy(s.x + 26, sim.wallH + s.y + 26, s.z); snd.fizz(); for (let i = 0; i < 9; i++) part({ k: 'sm', x: x + rr(-14, 16), y: y + rr(-4, 6), vx: rr(-8, 8), vy: rr(26, 64), life: rr(.7, 1.5), s: rr(6, 12), gr: 20, a: .4, f: i & 3 }); } else if (e.t === 'steam') { const s = sim.slots[e.i], [x, y] = sxy(s.x + 26, sim.wallH + s.y + 26, s.z); snd.fizz(); const spray=(s.main||s.cooling) && (s.main||s).K?.lf?.water && s.lds.some(Boolean)?()=>{}:part; for (let i = 0; i < 12; i++) spray({ k: 'wa', x: x - 24 + rr(-3, 3), y: y + 8 + rr(-3, 3), vx: rr(60, 190), vy: rr(-10, 70), g: 420, life: rr(.2, .4), s: rr(1.6, 3.4) }); for (let i = 0; i < 8; i++) spray({ k: 'sm', x: x + rr(-12, 16), y: y + rr(-4, 8), vx: rr(-10, 10), vy: rr(24, 60), life: rr(.6, 1.2), s: rr(8, 15), gr: 26, a: .45, f: i & 3 }); }
    else if (e.t === 'act') { const r = sim.ratOf(e.id); snd.whistle(); if (r) { const s = sim.slotOf(r); const [x, y] = s ? sxy(s.x, sim.wallH + s.y, s.z) : sxy(sim.my.x, sim.wallH + sim.my.y, sim.my.z); Hud.up(x, y + 74, e.n); } } else if (e.t === 'side' || e.t === 'sideoff') { game.mates[e.i].t0 = 0; } else if (e.t === 'fog') { const [x, y] = sxy(e.x, 20, e.z); for (let i = 0; i < 14; i++) part({ z: e.z, k: 'sm', x: x + rr(-80, 80), y: y + rr(-10, 60), vx: rr(-26, 12), vy: rr(2, 18), life: rr(3, 6), s: rr(40, 70), gr: 26, a: .34, f: i & 3 }); } else if (e.t === 'ring') { snd.hush('dawn'); snd.hush('lost'); snd.bell('ring'); }
    else if (e.t === 'plane') snd.plane(e.id, e.orbit, e.orbit && e.T ? e.T + 1 : undefined); else if (e.t === 'lureoff') { if (!sim.lures.length) snd.cut('radio'); } else if (e.t === 'siren') snd.siren(e.i, e.at); else if (e.t === 'throw') snd.toss(1);
    else if (e.t === 'rally') { snd.horn(); const x = 1.1 * SHX - 60, y = sim.wallH + 1.1 * SHY + 60; for (let i = 0; i < 3; i++) part({ k: 'wv', x, y, life: .6 + i * .2, r: 160 + 90 * i, w: 2 }); }
    else if (e.t === 'rapid') snd.reload(GUN.stokes); else if (e.t === 'hose') snd.water(sim.hoseT); else if (e.t === 'dozer') snd.engine(); else if (e.t === 'lure') { snd.thud(140); snd.radio(sim.lures[sim.lures.length - 1]?.T || 10); } else if (e.t === 'meal') { const m = game.mates[e.i], [x, y] = sxy(m.x, sim.wallH + m.h + 34, m.z); for (let i = 0; i < 5; i++) part({ k: 'cl', x: x + rr(-8, 8), y, vx: rr(-24, 24), vy: rr(20, 60), g: 200, life: .5, s: 2, r: 0, vr: 3 }); }
    else if (e.t === 'ping') { const [x, y] = sxy(e.x, e.y + 8, e.z); for (let i = 0; i < 3; i++) part({ k: 'em', x: x - 6, y: y + rr(-4, 10), vx: rr(-150, 30), vy: rr(10, 150), g: 500, life: rr(.12, .3), s: rr(1.2, 2.2) }); snd.ping(); }
    else if (e.t === 'die') { if (e.c !== 'sun' && e.y < 26 && Math.random() < .3) decal(X.pool2, e.x + rr(-8, 14), e.z, rr(26, 44) * (e.ty === 2 ? 1.7 : 1), .7, rr(16, 30)); if (e.c !== 'sun' && Math.random() < .5) { const [x, y] = sxy(e.x, e.y, e.z); part({ k: 'sp', x, y: y + 6, vx: rr(-30, 60), vy: rr(20, 90), g: 240, life: .35, s: rr(14, 26) * (e.ty === 2 ? 2 : 1), f: (Math.random() * 3) | 0 }); } if (e.c === 'sun') { const [x, y] = sxy(e.x, e.y, e.z); if (Math.random() < .6) part({ k: 'ash', x: x + rr(-8, 8), y: y + rr(0, 26), vx: rr(-70, -10), vy: rr(10, 60), life: rr(.8, 2), s: rr(1.4, 3.4), g: -14 }); } }
    else if (e.t === 'boom') FX.boom(e); else if (e.t === 'flash') Sky.flash(e);
    else if (e.t === 'strike') { const x = e.x + (e.rod ? ROD : e.z) * SHX, g = (e.rod ? ROD : e.z) * SHY + (e.rod ? 0 : e.y), y = g + (e.rod ? 176 : 0); Sky.strike(x, y); flash(x, y + 10, 460, [.72, .82, 1], 3.2, .35, 0, null, 0, 0, e.rod ? ROD : e.z); decal(X.scorch[0], e.x, e.z, 120, .8, 30); part({ k: 'wv', x, y: g, life: .5, r: 210, w: 5 }); for (let i = 0; i < 16; i++) { const a = rr(.2, 2.94), v = rr(120, 420); part({ k: 'cl', x, y: g + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, life: rr(.6, 1.4), s: rr(2, 6), r: 0, vr: rr(-9, 9), fy: e.z * SHY + 2 }); } for (let i = 0; i < 9; i++) part({ k: 'sm', x: x + rr(-46, 46), y: g + rr(0, 26), vx: rr(-16, 16), vy: rr(16, 52), life: rr(1, 2.4), s: rr(14, 30), gr: 20, a: .42, f: i & 3 }); cam.sh = Math.max(cam.sh, 5); }
    
    else if(e.t==='ion'||e.t==='lase'||e.t==='depth'||e.t==='broadside'||e.t==='missile')FX.weaponEvent(e);
    else if (e.t === 'launch') FX.launch(e,rigs.source(sim.slots[e.i] || sim.my,e.g,sim.shells));
    else if (e.t === 'railStory') Hud.relay(e.text);
    else if (e.t === 'post') { snd.done(); toast(`小队发现：${foundName(e.k)}`); refresh(); save(); }
    // ---- 各据点自己的 ----
    else if (e.t === 'crane') snd.crane?.();
    else if (e.t === 'pour') { snd.melt?.(); cam.sh = Math.max(cam.sh, 3); }
    else if (e.t === 'cold') { snd.cold?.(); toast('木料不足，高炉已停'); refresh(); }
    else if (e.t === 'surface') { const [x, y] = sxy(e.x, 0, e.z); snd.surface?.(x); splash(x, y, Math.min(16, 5 + e.n / 6), 1); }
    else if (e.t === 'fish') { const s = rewardText(e.got); if (s) toast('码头　' + s); }
    else if (e.t === 'flood') { if (e.s === 'horn') { snd.floodgate?.(); toast('开闸放水'); } else if (e.s === 'go') { snd.flood?.(); cam.sh = Math.max(cam.sh, 7); } }
    else if (e.t === 'drywarn') toast('水位过低，供电不足');
    else if (e.t === 'zap') { const [x, y] = sxy(e.x, e.y, e.z); snd.zap?.(x); flash(x, y, 80, [.5, .75, 1], .6, .1, 0, null, 0, 0, e.z); for (let i = 0; i < 3; i++) part({ k: 'em', x, y, vx: rr(-70, 70), vy: rr(20, 120), g: 420, life: rr(.12, .3), s: rr(1, 1.8), c: [.5, .75, 1] }); }
    else if (e.t === 'ship') { snd.done('goal'); Hud.relay(`${Object.keys(e.from).map(k => MAPS[k].n).join('、')}送来一车：${shipText(e)}`); }
    else if (e.t === 'bulk') { bulkSay(e); refresh(); if (e.s !== 'new') save(); }
    else if (e.t === 'railShot') { snd.thud(360); Hud.relay('捂耳朵！',true); }
    else if (e.t === 'flare') { const [x, y] = sxy(e.x, 0, e.z), z = lerp(.86, 1.2, clamp((e.K.wait - 2) / 5)) * rr(.9, 1.12); flares.push({ x, y, z0: e.z, m: e.mark, t: 0, z, wd: rr(1.5, 8), gu: rr(4, 9), tw: rr(6, 15), h: [rr(0, 6), rr(0, 6), rr(0, 6)], f: [rr(.35, .8), rr(1.2, 2.2), rr(.016, .026)], vy: rr(56, 72) * z }); }
    else if(e.t==='railIn'){ snd.whistle(); snd.engine(); }
    else if(e.t==='railShotFx'){
      const [x,y]=sxy(e.x,e.y,e.z), k=e.mm===20?.38:e.mm===75?1:1.3;
      part({k:'mz',x,y,z:e.z,s:k,a:e.d<0?Math.PI:0,life:.09,f:0});
      flash(x,y,105*k,[1,.63,.21],1.8,.12,0,null,0,0,e.z);
      snd.cannon(k,e.x);
    }
    else if (e.t === 'gunfar') { snd.gunfar(e.K); if(e.K.id==='k5')flash(-95,sim.wallH+240,380,[1,.54,.19],2.7,.25); } else if (e.t === 'inc') snd.inc(e.K);
    else if (e.t === 'muster') { refresh(); bellT = 0; snd.bell('muster'); Hud.say('集结', [e.n ? `鼠鼠 ${e.n}` : '', e.v ? `民兵 ${e.v}` : ''].filter(Boolean).join('　'), 2.4); } else if (e.t === 'musoff') { refresh(); toast('集结结束'); } else if (e.t === 'bell') { bellT = 0; snd.bell('horde'); Hud.say('尸潮来袭', '', 3.2, 'red'); }
    else if (e.t === 'horde') { cam.sh = Math.max(cam.sh, 3); }
    else if (e.t === 'night') { const B = sim.sub.boss, k = sim.bossQ[0]; const moon = sim.wxId === 'blood'; Hud.say(`第 ${e.n} 夜`, `${sim.adv ? '' : '驻守　'}${WX[sim.wxId].n}`, moon ? 4 : 2.8, moon ? 'red' : undefined); snd.hush('dawn'); snd.hush('lost'); snd.dusk(moon); if (moon) { snd.howl(1); snd.far(0); } Hud.newNight(); Hud.toNight(); for (const m of game.all) if (on(m) && m.act !== 'gone' && m.q.length && m.q[m.q.length - 1].do !== 'post') m.back(sim);        /* 调试直接入夜的，白天的事还没放下 */ }
    else if (e.t === 'foe') { const f = FOES[e.k]; if (f && f.c !== 'b') toast(`发现新丧尸：${f.n}`); }
    else if (e.t === 'dawn') { snd.cut('radio'); snd.cut('water'); snd.dawn(); Hud.say('防守成功', `第 ${sim.night} 夜`, 4.4, 'sun_'); for (const m of game.all) if (on(m)) { m.idle = 9; m.joy = rr(3, 4.6); m.t = Math.random() * 9; } }
    else if (e.t === 'day') { game.ate = yard.off = 0; yard.cooks.length = 0; dayMark(); Hud.toDay(); refresh(); if (e.won) { for (const m of game.all) if (on(m)) m.day(sim, game.mates); } else { let k = 0; for (const m of game.all) if (on(m)) m.climbUp(sim.slots[m.i], .6 + k++ * .3, 84, 'idle'); } save(); }
    else if (e.t === 'lost') { snd.cut(); snd.lost(); for (const m of game.all) if (on(m)) m.flee(sim.slots[m.i]); Hud.say('城墙失守', `${e.down ? `受伤撤离 ${e.down} 只，` : ''}剩余 ${fmt(e.left)} 只丧尸，改为驻守上一夜<br>材料、武器保留`, 5.6, 'red'); cam.sh = 7; }
    else if (e.t === 'wall') { cam.sh = Math.max(cam.sh, 2.4); snd.thud(420); for (let i = 0; i < 16; i++) part({ k: 'sm', x: rr(-150, 90), y: sim.wallH + rr(-10, 170), vx: rr(-30, 30), vy: rr(5, 30), life: rr(.6, 1.2), s: rr(16, 30), gr: 24, a: .25, f: i & 3 }); }
    else if (e.t === 'build') { const [x, y] = sxy(e.x, e.y + 8, e.z); for (let i = 0; i < 7; i++) part({ k: 'sm', x: x + rr(-30, 30), y, vx: rr(-30, 30), vy: rr(8, 40), life: rr(.4, .9), s: rr(10, 20), gr: 22, a: .28, f: i & 3 }); }
    else if (e.t === 'doze') { const s = sim.slots[e.i]; Hud.zz(s.x + s.z * SHX + 6, sim.wallH + s.y + s.z * SHY + 34); }
    else if (e.t === 'man' && sim.intro?.z !== undefined) game.mates[e.i].vault(sim.slots[e.i], sim.intro.z);
    else if (e.t === 'chase') { snd.howl(); snd.groan(); } else if (e.t === 'trip') { snd.thud(160); const [x, y] = sxy(e.x, 2, e.z); for (let i = 0; i < 6; i++) part({ k: 'sm', x: x - i * 9 + rr(-5, 5), y, vx: rr(-60, -10), vy: rr(8, 30), life: rr(.4, .9), s: rr(8, 15), gr: 20, a: .34, f: i & 3, dirt: 1 }); }
    else if (e.t === 'man' && ld && sim.slots[e.i].r?.id === ld.id) game.mates[e.i].land(sim.slots[e.i], ld);
    else if (e.t === 'manld' && ld && sim.slots[e.i].lds[e.j]?.id === ld.id) game.hands[e.i * 2 + e.j].land(sim.slots[e.i], ld);
    else if ((e.t === 'unman' || e.t === 'unmanld') && ld && (e.t === 'unman' ? game.mates[e.i] : game.hands[e.i * 2 + e.j]).actorId === ld.id) (e.t === 'unman' ? game.mates[e.i] : game.hands[e.i * 2 + e.j]).vanish();
    else if (e.t === 'man') { const r = sim.slots[e.i].r; game.mates[e.i].takePost(sim, game.all, Math.max(.1 + (e.d || 0), r ? yard.life.toWall(r) : 0), e.sw ? 260 : 150); } else if (e.t === 'shift') game.mates[e.i].shift(game.hands[e.f * 2], sim.slots[e.i], e.w);
    else if (e.t === 'bash') { const m = game.mates[e.i], [x, y] = sxy(e.x, e.y + 8, e.z); if (m.act === 'post') m.x += 9; snd.thud(e.a ? 420 : 300); for (let i = 0; i < 7; i++) part({ k: 'bl', x, y, vx: rr(40, 190), vy: rr(-10, 130), g: 620, life: rr(.25, .5), s: rr(1.2, 2.8) }); for (let i = 0; i < 2; i++) part({ k: 'sm', x: x + rr(-5, 5), y: y + rr(-5, 5), vx: rr(20, 60), vy: rr(4, 24), life: rr(.3, .6), s: rr(7, 12), gr: 16, a: .26, f: i, dirt: 1 }); }
    else if (e.t === 'crater') { snd.boom(2); cam.sh = Math.max(cam.sh, 8); for (let i = 0; i < 4; i++) decal(X.scorch[i % 3], e.x + rr(-34, 34), clamp(e.z + rr(-.16, .16), .05, .98), rr(150, 230), .7, 70); }
    else if (e.t === 'serve') yard.serve(game.mates, 1); else if (e.t === 'warn') { snd.caw(1); toast(`飞行丧尸接近：${e.n} 秒`); } else if (e.t === 'lead') { const [x, y] = sxy(sim.my.x, sim.wallH + sim.my.y, sim.my.z); Hud.up(x, y + 80, '以身作则'); snd.horn(); }
    else if (e.t === 'unman') game.mates[e.i].leave(sim.slots[e.i], (e.d || 0) * 1.45);
    else if (e.t === 'hurt') { if (!e.tk) game.mates[e.i].flee(sim.slots[e.i]); const r = sim.ratOf(e.id); if (r) toast(`${r.n}${r.sev ? '重伤' : '受伤'}，${e.tk ? '装填手接替射击' : '撤离城墙'}`); }
    else if (e.t === 'manld') { const r = sim.slots[e.i].lds[e.j]; game.hands[e.i * 2 + e.j].takePost(sim, game.all, Math.max(.1, r ? yard.life.toWall(r) : 0), 150); }
    else if (e.t === 'unmanld') game.hands[e.i * 2 + e.j].leave(sim.slots[e.i]);
    else if (e.t === 'hurtld') { game.hands[e.i * 2 + e.j].flee(sim.slots[e.i]); const r = sim.ratOf(e.id); if (r) toast(`装填手 ${r.n}${r.sev ? '重伤' : '受伤'}，撤离城墙`); }
    else if (e.t === 'aid') { }
    else if (e.t === 'aided') { const s = sim.slots[e.i]; if (e.n) toast(`${e.n}重伤，当场救回`); Hud.plus(s.x + s.z * SHX + (e.j < 0 ? 0 : -18), sim.wallH + s.y + s.z * SHY + 34); }
    else if (e.t === 'pound') { const [x, y] = sxy(e.x, e.y, e.z); for (let i = e.p === 1 ? 1 : 0; i < 3; i++) part({ k: 'ch', x, y: y + rr(-6, 8), vx: rr(20, 130), vy: rr(10, 110), g: 620, life: rr(.4, .8), s: rr(2, 5), r: rr(0, 6), vr: rr(-14, 14), fy: y - 40 }); if (Math.random() < (e.p === 1 ? .2 : .4)) snd.thud(e.p === 1 ? 60 : 90); }
    else if (e.t === 'thud') { snd.thud(e.p); cam.sh = Math.max(cam.sh, e.log ? Math.min(4.2, 1 + e.p / 160) : 2.6); if (e.log) for (let i = 0; i < 7; i++) { const [x, y] = sxy(e.x, e.y + 6, e.z + rr(-.17, .17)); part({ k: 'ch', x, y, vx: rr(-60, 170), vy: rr(60, 260), g: 720, life: rr(.5, 1), s: rr(3, 8), r: rr(0, 6), vr: rr(-16, 16), fy: y - 14 }); } for (let i = 0; i < 9; i++) { const z = e.log ? e.z + rr(-.2, .2) : Math.random(), [x, y] = sxy(e.x + rr(-16, 16), e.y, z); part({ k: 'sm', x, y, vx: rr(-60, 60), vy: rr(10, 60), life: rr(.4, .9), s: rr(12, 22), gr: 34, a: .3, f: i & 3 }); } }
    else if (e.t === 'logoff') { snd.thud(260); const [x, y] = sxy(e.x, e.y - 16, e.z); for (let i = 0; i < 5; i++) part({ k: 'sm', x: x + rr(-14, 14), y: y + rr(-20, 20), vx: rr(0, 40), vy: rr(0, 26), life: rr(.4, .8), s: rr(9, 16), gr: 20, a: .26, f: i & 3 }); }
    else if (e.t === 'sear') { const [x, y] = sxy(e.x, e.y, e.z); part({ k: 'sm', x, y: y + 16, vx: rr(-8, 8), vy: rr(30, 60), life: rr(.6, 1.1), s: rr(7, 13), gr: 24, a: .5, f: (Math.random() * 4) | 0 }); }
    else if (e.t === 'glare') { snd.glare(); cam.sh = Math.max(cam.sh, 1.4); }
  } sim.ev.length = 0;
}
// 血：断的地方溅一把，碎块飞着的时候一路滴
let wet = 0; const drip = g => { if (wet++ > 60) return; const [x, y] = sxy(g.x, g.y, g.z); part({ k: 'bl', x, y, vx: g.vx * .3 + rr(-20, 20), vy: g.vy * .3 + rr(-10, 20), g: 760, life: rr(.3, .6), s: rr(.9, 1.8) }); };
function gore(e) {
  const sc = scSz(e.ty, e.r0, e.kd), [x, y] = sxy(e.x, e.y, e.z), n = wet > 70 ? 0 : e.all ? 7 : 4, k = e.ty === 2 ? 1.7 : 1; const g = e.i < sim.n && sim.id[e.i] === e.id ? sim.rg[e.i] - 1 : -1, y0 = e.y - e.r0, J = g >= 0 ? Float32Array.from({ length: NP * 2 }, (_, q) => (rags.p[g * NP * 2 + q] - (q & 1 ? y0 : e.x)) / sc) : null; bodies.gib({ ...e, y: y0, ro: J ? 0 : e.ro, J }, sc);
  wet += n; for (let i = 0; i < n; i++) { const a = rr(.1, 3), v = rr(50, 260) * (e.all ? 1.15 : .8); part({ k: 'bl', x: x + rr(-5, 5) * k, y: y + rr(2, 22) * k, vx: Math.cos(a) * v + e.vx * .3, vy: Math.sin(a) * v, g: 820, life: rr(.35, .8), s: rr(1, 2.3) * k }); }
  if (n) part({ k: 'sm', x, y: y + 12 * k, vx: rr(-14, 20), vy: rr(4, 26), life: rr(.35, .6), s: (e.all ? 24 : 13) * k, gr: 40, a: e.all ? .4 : .28, f: (Math.random() * 4) | 0, gore: 1 }); if (e.all || Math.random() < .5) part({ k: 'sp', x, y: y + 10 * k, vx: rr(-30, 50), vy: rr(10, 70), g: 240, life: .32, s: rr(18, 30) * k * (e.all ? 1.3 : .8), f: (Math.random() * 3) | 0 }); if (e.y < 30 && Math.random() < (e.all ? .7 : .3)) decal(X.pool2, e.x + rr(-6, 10), e.z, rr(30, 50) * k, .75, rr(18, 30));
}
// 爆头：小丧尸脑袋炸开，中间马上空掉，血点碎骨头往四周飞（12-26 她看了糊成一团的那版说“重心在中间了, 不像炸开”）；高级的头上一下芒刺闪光（样子、角度、大小每次不同，她怕“所有特效长一个样”）、有时带一道亮痕，再飘个小骷髅
function burstHead(e) {
  const sc = scSz(e.ty, e.r0, e.kd), g = e.i < sim.n && sim.id[e.i] === e.id ? sim.rg[e.i] - 1 : -1; let hx, hy; const top = e.ty > 9 && brutes?.headAt(e.id); if (top) [hx, hy] = top; else if (e.ty > 9) { hx = e.x; hy = e.y + sim.tall(e.i) * .8; } else if (g >= 0) { hx = rags.p[g * NP * 2]; hy = rags.p[g * NP * 2 + 1]; } else { const J = bodies.joints(e.f, e.ty, e.kd) || bodies.pose[0], C = Math.cos(e.ro), Q = Math.sin(e.ro), pv = e.f < 1000 ? 18 : 3, a = J[0] * sc, b = (J[1] - pv) * sc; hx = e.x + C * a - Q * b; hy = e.y - e.r0 + pv * sc + Q * a + C * b; }
  const [x, y] = sxy(hx, hy, e.z), k = e.ty > 9 ? 2.4 : e.ty === 2 ? 1.6 : 1, gone = !e.d || e.dead, d = e.vx >= 0 ? 1 : -1;
  if (e.d) { Hud.crit(x, y + 16 * k, top && (() => { const h = brutes.headAt(e.id); return h && [h[0] + e.z * SHX, h[1] + e.z * SHY + 16 * k]; })); part({ k: 'hs', x, y, life: rr(.24, .34), s: rr(52, 84) * (.6 + .4 * k), r: rr(0, TAU), vr: rr(-2.4, 2.4), q: rr(.66, 1), f: (Math.random() * 4) | 0, d, sl: Math.random() < .6 ? rr(.7, 1.3) : 0, a: rr(-.4, .4) }); for (let i = 0; i < 6; i++) { const a = rr(-.7, .9), v = rr(120, 330); part({ k: 'em', x, y, vx: Math.cos(a) * v * d, vy: Math.sin(a) * v, g: 520, life: rr(.22, .5), s: rr(1.2, 2.2) }); } lights.push({ x, y, r: 70 * k, c: [1, .5, .3], k: .7, t: 0, life: .16 }); }
  // 往四周飞的一粒：一股一股的，从脑袋外沿起步，冲得快、慢得也快；快的飞得远、个头小。bias 是往子弹那头偏多少
  const jets = Array.from({ length: 6 }, () => rr(0, TAU)), fly = (n, v0, v1, s0, s1, bias) => { for (let i = 0; i < n; i++) { const a = Math.random() < .72 ? jets[i % 6] + rr(-.24, .24) : rr(0, TAU), q = Math.random(), v = (v0 + (v1 - v0) * q * q) * (.6 + .4 * k), c = Math.cos(a), b = Math.sin(a); part({ k: 'bh', x: x + c * 5 * k, y: y + b * 5 * k, vx: c * v + bias * d, vy: b * v + 40, g: 420, dg: 6, life: rr(.36, .8), s: (s1 + (s0 - s1) * q) * rr(.75, 1.2) * k, c: Math.random() }); } };
  if (!gone) { fly(9, 90, 330, 1, 2.4, 170); snd.hit(1, x); return; }
  part({ k: 'pop', x, y, life: .13, s: 62 * k * rr(.75, 1.25), r: rr(0, TAU), q: rr(.72, 1), f: (Math.random() * 3) | 0 }); if (wet > 150) return; wet += 9;
  fly(26, 190, 700, .9, 2.5, 80); fly(7, 150, 380, 2.2, 3.5, 60);
  for (let i = 0; i < 4; i++) { const a = rr(0, TAU); part({ k: 'sm', x: x + Math.cos(a) * 8 * k, y: y + Math.sin(a) * 8 * k, vx: Math.cos(a) * 130 + 50 * d, vy: Math.sin(a) * 130, life: rr(.24, .44), s: rr(8, 13) * k, gr: 70, a: .42, f: i & 3, gore: 1, hd: 1, dg: 5 }); }
  for (let i = 0; i < 8; i++) { const a = rr(-.5, Math.PI + .5), v = rr(130, 420), c = Math.cos(a), b = Math.sin(a); part({ k: 'bn', x: x + c * 5 * k, y: y + b * 5 * k, vx: c * v + 60 * d, vy: b * v, g: 760, dg: 1.4, life: rr(1.2, 3), s: rr(3, 6) * k, r: rr(0, 6), vr: rr(-22, 22), f: i % 3, fy: e.z * SHY + Math.max(1, hy - 34 * sc) }); } if (e.y < 30 && Math.random() < .5) decal(X.pool2, e.x + rr(2, 22) * d, e.z, rr(22, 38) * k, .7, rr(16, 26)); snd.head(x);
}
// 溅起来的水：先往上冲一股，再落一圈水点
const splash = (x, y, n, k = 1) => { for (let i = 0; i < n; i++) { const a = rr(.5, 2.64), v = rr(50, 190) * k; part({ k: 'wd', x: x + rr(-16, 16) * k, y: y + rr(0, 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, life: rr(.35, .8), s: rr(2, 4.4) * k }); } for (let i = 0; i < 3; i++) part({ k: 'sm', x: x + rr(-14, 14) * k, y: y + rr(4, 18), vx: rr(-12, 12), vy: rr(14, 46), life: rr(.4, .8), s: rr(12, 22) * k, gr: 34, a: .26, f: i, wet: 1 }); };
const plume = (x, y, n, v) => { for (let i = 0; i < n; i++) part({ k: 'fe', x: x + rr(-6, 6), y: y + rr(-6, 6), vx: rr(-v, v), vy: rr(-.2, 1) * v, g: 46, life: rr(.7, 1.5), s: rr(4, 8), r: rr(0, 6), vr: rr(-7, 7) }); };
function bridgeFx() { // 桥炸了
  const c = .72; for (const [x, y, d] of [[743, 226, 0], [749, 241, .12], [738, 211, .2]]) { part({ k: 'fb', x, y: y + 14, life: .6, s: 120 * c, a: rr(0, TAU) }); flash(x, y + 14, 420, [1, .62, .28], 2.6, .6, 0, null, 0, 0, y / SHY); for (let i = 0; i < 8; i++) part({ k: 'sm', x: x + rr(-20, 20), y: y + rr(0, 20), vx: rr(-22, 22), vy: rr(20, 66), life: rr(1.6, 3.4), s: rr(18, 34), gr: 22, a: .5, f: i & 3, d: .5 }); for (let i = 0; i < 12; i++) { const a = rr(.4, 2.7), v = rr(120, 330); part({ k: 'cl', x, y: y + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, life: rr(.8, 1.6), s: rr(3, 9), r: 0, vr: rr(-9, 9), fy: 212 }); } } snd.boom(20); cam.sh = Math.max(cam.sh, 6);
}
// ---------- 每帧 ----------
let last = 0, acc = 0, bloodK = -1;        // 血月的红：提前守夜一下子跳到傍晚，地也慢慢红上来
// 限了帧数就隔着画；屏幕刷新差几毫秒不算早
let due = 0;
function loop(t) { requestAnimationFrame(loop); if (SET.fps) { if (t < due - 3) return; due = Math.max(due + 1000 / SET.fps, t); } const gap = (t - last) / 1000 || 0, dt = Math.min(.1, gap); last = t; if (game.hold || hid) return; frame(dt); steady(gap); }
// 先保帧数：同屏放多少只看这台电脑流畅到多少（pace.js）。停着、试枪场、调试快进的时候不量
const pacer = new Pace(MAX); function steady(gap) { if (!game.started || Title.on || game.paused || game.firing || document.hidden || (Q.has('dev') || game.dbg) && game.speed !== 1) { pacer.calm(); return; } const n = pacer.frame(gap, game.last || 0, sim, SET.fps); if (n) sim.setCap(n); }
let stepK = 4e-4, drawMs = 4;        // 每多一只，算一步多花几毫秒；画一帧大概几毫秒
export function advance(dt) {
  Floor.begin();
  const d = dt * (game.firing ? game.firing.k : Q.has('dev') || game.dbg ? game.speed : 1) * (sim.rain > 0 ? .5 : 1);
  rigs.begin(!game.started ? dt : game.paused ? 0 : d, cam);
  if (!game.started) { Title.step(dt); for (const m of game.all) if (onW(m)) m.update(dt, sim); Sky.step(dt, sim, R, 0); } else if (!game.paused) { acc += d; let n = 0; const t0 = performance.now(), gapMs = 1000 / Math.min(60, SET.fps || 60), room = clamp(gapMs - 1.7 - drawMs, 5, gapMs * .72);        // 限 30 帧的时候一帧要多算几步，给的工夫也按帧长放宽，不然人一多就慢成半速

    // 三倍速、几万只的时候一帧要算好几步：算不完就让游戏慢一点，不拖住画面（不然越欠越多，越来越卡）
    if (Title.on) { Title.step(dt); acc = 0; farK *= Math.exp(-dt * 5); } while (acc >= DT) { const a = performance.now(), last = acc < DT * 2 || n >= 13 || !game.full && a - t0 + stepK * (sim.n + 2500) > room; sim.step(last); game.firing?.step(); rigs.tick(sim); brutes.step(sim); rags.sync(sim, scOf); rags.step(sim); acc -= DT; n++; if (sim.ev.length > 40) onEvents(); if (last) { acc %= DT; break; } stepK += ((performance.now() - a) / (sim.n + 2500) - stepK) * .1; } safe('效果', onEvents, () => { sim.ev.length = 0; }); autoSkill(); safe('鼠鼠', () => { for (const m of game.all) if (onW(m)) { if (game.lift && m.actorId === game.lift.id) { const s = sim.slots[m.i]; if (m.j === undefined && m.rat(s)) m.hold(sim, s, .5); } else m.update(d, sim); } }); if (sim.phase === 'day' && !game.called && sim.dayLen - sim.pt < 4.2) { game.called = true; for (const m of game.all) if (on(m)) m.back(sim); } if (sim.phase !== 'day') game.called = false; if (sim.phase === 'day' && sim.seated('伙房').length && !game.ate && sim.pt > .8 && sim.dayLen - sim.pt > 12) { game.ate = 1; yard.serve(game.mates); } if (yard.cooks.length && (yard.nt ? sim.phase !== 'night' : sim.phase !== 'day' || sim.dayLen - sim.pt < 3.5) && !yard.off) { yard.off = 1; yard.clear(); } scene.sqGo(d, sim); yard.step(d, game.mates, scene.yard, game.all, scene.sq); yard.smoke(d, part, cam.left < EDGE); Sky.step(d, sim, R, 1); safe('特效', () => fx(d), tidy); } }
// 临时的火花、烟、光、信号弹：画它们一直出错就全清掉
function tidy(k) { if (k < 3) return; ps.length = lights.length = decals.length = flares.length = chutes.length = 0; dep.z = null; }
game.campWheel = d => PAGE.camp.wheel(d);
game.campHeld = d => { if (wheelScene()==='camp') PAGE.camp.panBy(d); };
function wheelScene() {
  if (!game.started || !PAGE[cur]?.hud || game.aim || menuOn() || bdOn() || PAGE.camp.shelfOpen ||
      (document.body.classList.contains('dragging') && !(cur === 'camp' && PAGE.camp.placing)) || POP.some(([e]) => e.classList.contains('on'))) return '';
  return cur;
}
// 后颈对着鼠标，身子往下吊，跟着甩；落地压一下再站直
const liftHeight={dd:104.76,ny:133.76,x:105.76}; // 从头像拖入时的起始比例，抓点仍跟后颈骨。
function held(L,dt,C,fogc){
  const r = L.r, up1=NECK*RK, H = up1 / cam.u; if (L.px) L.k = L.px * cam.u / ((liftHeight[r.core]||liftHeight.x)*(RK/.88)); L.px = 0; L.len = H * L.k; L.step(dt); if (L.over) return;
  const k = L.k, up = up1 * k, [x, y] = toWorld(L.x, L.y), c = Math.cos(L.a), sn = Math.sin(L.a); L.len = up / cam.u; L.wx = x + sn * up * .5; L.wy = y - c * up * .5;
  // 拎在手里的不开火
  if (L.st === 'held') { const s = sim.slots.find(s => s.r === r); if (s) s.pin = Math.max(s.pin, .2); }
  const s = sim.slots.find(s => sim.standR(s) === r || s.lds.includes(r)), from = s ? s.r === r ? game.mates[s.i] : game.hands[s.i * 2 + s.lds.indexOf(r)] : yard.life.L.find(f => f.id === r.id); rigs.draw(R.rig, rigs.held(L, sim, from, x, y, toWorld(L.fx ?? 0, L.fy ?? 0), dt)); return R.flush(R.rig, C, fogc);
}
function frame(dt) { if (!ready) return; game.T += dt; const t0 = performance.now(); safe('战斗', () => advance(dt), () => { acc = 0; sim.ev.length = 0; }); safe('页面', () => PAGE[cur]?.tick?.(dt)); const t1 = performance.now(), full = !game.staffView && PAGE[cur] && !PAGE[cur].hud && performance.now() - game.pageT > 260; if (!full) safe('画面', () => { view(dt); render(dt); if (cur === 'day' || cur === 'night') Road.draw(dt, Title.on ? 0 : sim.n); }, k => { R.drop(); tidy(k); }); safe('界面', () => { Hud.frame(dt); Debug.frame(dt); }); game.last = performance.now() - t0; drawMs += (performance.now() - t1 - drawMs) * .05; game.ms = lerp(game.ms || 5, game.last, .05); }
// 技能开着自动的：隔一会儿放一样，别一窝蜂全砸下去
function autoSkill() {
  if (sim.phase !== 'night' || sim.t < autoT) return;
  if (sim.t >= (sim.dispatchCheck||0)) {
    sim.dispatchCheck=sim.t+.25;
    if (sim.autoSupport(game.aim)) return;
  }
  if (!sim.horde) return;
  for (const k of [...sim.devices(), ...sim.deck]) {
    if (game.aim === k || !game.auto[k] || !sim.ready(k, true) || !wants(k, sim)) continue;
    if (SKILLS[k].device) sim.use(k, undefined, undefined, true);
    else if (k === 'glare') { let l = 0, h = 0; for (let j = 0; j < LANES; j++) { const t = sim.topAt(j, 14); if (t > h) { h = t; l = j; } } const z = (l + .5) / LANES; sim.use(k, 34 + z * SHX, h * .8 + z * SHY); } else { const c = SKILLS[k].aim ? sim.spot(k) : { x: 0, z: 0 }; if (!c) continue; sim.use(k, k === 'lure' ? Math.max(260, c.x) + 45 : c.x + c.z * SHX, k === 'lure' ? .5 * SHY : c.z * SHY); }
    autoT = sim.t + 2.6; return;
  }
}
function fx(dt) {
  wet = 0; bodies.step(dt, sim, drip);
  for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.t += dt; if (p.k === 'tr') { if (!(p.t < p.life) && !p.seen) p.t = p.life * .8; p.seen = 1; } if (!(p.t < p.life)) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; } if (p.part) { flyPart(p,dt); continue; } if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy -= p.g * dt; if (p.q) { const q = p.q; p.vx += (q.wd + q.gu * Math.sin(q.t * q.f[0] + q.h[1] + p.y * .004) + q.tw * Math.sin(p.y * q.f[2] - q.t * .9 + q.h[2])) * dt; if (q.end && q.t > q.end + .1) { p.a *= Math.exp(-dt * 1.3); p.s += 26 * dt; p.t = p.a < .02 ? p.life : Math.min(p.life, p.t + dt * .6); } } if (p.k === 'sm' || p.k === 'jet' || p.dg) { const q = Math.exp(-dt * (p.dg || (p.k === 'jet' ? 1.6 : 1.9))); p.vx *= q; p.vy *= q; } if (p.vr) p.r += p.vr * dt; if (p.fy !== undefined && p.y < p.fy) { p.y = p.fy; p.vx = p.vy = p.g = p.vr = 0; } } if (p.gr) p.s += p.gr * dt; }
  for (let i = lights.length - 1; i >= 0; i--) { const l = lights[i]; l.t += dt; if (l.t >= l.life) { lights[i] = lights[lights.length - 1]; lights.pop(); } }
  dep.z = null;
  // 喷火
  for (const s of sim.slots) if (s.G?.kind === 'fire' && s.on) { const M = sim.muzzle(s), [x, y] = sxy(M.x, M.y, M.z), v = (s.range || 220) * 2.1, jets=rigs.jets(s); for (let k = 0, m = 3 + (s.range / 170 | 0); k < m; k++) { const a = s.aim + rr(-.06, .06), q = Math.random() * dt * v; const vv = v * rr(.72, 1.06); const p={ k: 'jet', x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: Math.cos(a) * vv, vy: Math.sin(a) * vv, life: rr(.4, .68), s: 7, gr: rr(44, 84) * (s.wide || 1), f: (Math.random() * 8) | 0, g: v * (s.sag || 0) * 2.6 - 40, a: rr(0, TAU) };
    if(jets){p.start=q;p.spread=a-s.aim;p.speed=vv;jets.push(p);}
    part(p); } if (Math.random() < .35) { const d = (s.range || 220) * rr(.55, .95); part({ k: 'sm', x: x + Math.cos(s.aim) * d, y: y + Math.sin(s.aim) * d + 8, vx: rr(-10, 24), vy: rr(30, 80), life: rr(.7, 1.3), s: rr(12, 24), gr: 34, a: .3, f: (Math.random() * 4) | 0, d: .5 }); } }
  // 信号弹的红烟：慢慢往上冒，越高越散，让风推弯。每一发的风向大小、粗细、一阵浓一阵淡、扭的样子都随机，风还会变；这一轮打完（mark.hold）就停，剩下的三秒左右散完
  // （12-26 她说过烟太低、“现实里应该会飘很大的”，又说第二版“有点固定”“出烟速度确实有点太快了”“支援到了之后一小会儿就消失就好了”，一打到就散也不行）
  for (let i = flares.length - 1; i >= 0; i--) { const q = flares[i], roll = (z, vx, vy, life, gr) => part({ z: q.z0 ?? null, k: 'bf', n: 'smoke' + (Math.random() * 2 | 0), x: q.x + 5 * Math.sin(q.t * 1.7 + q.h[2]) + rr(-5, 5), y: q.y + z * .16, vx, vy, dg: .13, q, life, s: z, gr, a: .86, red: 1, r: rr(-3.1, 3.1), vr: rr(-.2, .2), fl: Math.random() < .5 });
    if (!q.t) for (let n = 0; n < 4; n++) { const a = rr(.05, 3.09); roll(rr(50, 90) * q.z, Math.cos(a) * rr(12, 40), Math.sin(a) * rr(4, 26), rr(3.4, 5), 9); }
    q.t += dt; if (!q.end && (q.m.hit || sim.phase === 'day' || sim.phase === 'lost')) q.end = q.t + (q.m.hit ? q.m.hold : 0); const e = q.end ? Math.max(0, q.t - q.end) : 0, g = 1 + .34 * Math.sin(q.t * q.f[1] + q.h[0]) + .24 * Math.sin(q.t * q.f[1] * 2.3 + q.h[1]);
    if (e < .15) { q.w = (q.w || 0) + dt * (flares.length > 2 ? 4 : 5.5) * (.7 + .3 * g); for (; q.w > 1; q.w--) { roll(rr(58, 92) * q.z * (.62 + .38 * g), rr(-7, 7), q.vy * rr(.88, 1.1) * (.86 + .14 * g), rr(9, 14), rr(13, 22) * q.z); if (q.w < 2) part({ z: q.z0 ?? null, k: 'sm', x: q.x + rr(-6, 6), y: q.y + rr(4, 16), vx: rr(-8, 14), vy: rr(40, 70), dg: .5, q, life: rr(2.2, 3.4), s: rr(12, 20) * q.z, gr: rr(14, 24), a: .3 + .2 * g, f: (Math.random() * 4) | 0, red: 1 }); } }
    q.k = Math.min(1, q.t * 5) * (1 - sstep(.1, 1.3, e)); if (e > 4) flares.splice(i, 1); }
  // 水龙：墙头上一根水柱往下冲，冲到地上溅开
  if (sim.hoseT > 0) { const z = sim.hoseZ, [x0, y0] = sxy(2, sim.wallH - 4, z), gy = z * SHY; for (let i = 0; i < 16; i++) { const u = Math.random(); part({ k: 'wa', x: x0 + 46 * u * u + rr(-4, 6), y: lerp(y0, gy + 14, u), vx: 40 + 90 * u, vy: -520, g: 200, life: .15, s: rr(3, 6.5) }); } for (let i = 0; i < 18; i++) { const d = Math.random(); part({ k: 'wa', x: x0 + 16 + d * 150, y: gy + rr(4, 26 - 14 * d) + sim.topAt(clamp((z * LANES) | 0, 0, LANES - 1), 16 + d * 150) * .8, vx: rr(160, 460), vy: rr(10, 190), g: 620, life: rr(.2, .55), s: rr(2.4, 5.4) }); } part({ k: 'sm', x: x0 + rr(10, 190), y: gy + rr(4, 40), vx: rr(20, 90), vy: rr(10, 46), life: rr(.5, 1), s: rr(14, 26), gr: 34, a: .22, f: (Math.random() * 4) | 0 }); }
  const train=sim.phase==='night' && sim.armored;
  if(train && train.x+51>2 && Math.random()<dt*24){
    const [x,y]=sxy(train.x+51,83,train.z);
    part({k:'sm',x,y,vx:rr(-14,5),vy:rr(37,69),life:rr(.8,1.6),s:rr(9,15),gr:14,a:.57,f:1,d:.5});
  }
  for (const d of sim.doz) if (!(d.wait > 0)) { const [x, y] = sxy(d.x, 0, d.z); if (Math.random() < .5) part({ k: 'sm', x: x + rr(-60, 60), y: y + rr(0, 8), vx: rr(-30, 30), vy: rr(6, 24), life: rr(.5, 1.1), s: rr(12, 22), gr: 24, a: .3, f: (Math.random() * 4) | 0, dirt: 1 }); if (d.x > -8 && Math.random() < .4) part({ k: 'sm', x: x - 6, y: y + 82, vx: rr(-10, 4), vy: rr(30, 60), life: rr(.6, 1.2), s: 7, gr: 18, a: .4, f: 1, d: .5 }); }
  { const b = sim.boss, c = b?.ch; if (c && (chG -= dt) <= 0) { const u = c.t / c.T, i = b.bird ? -1 : sim.el.find(j => sim.id[j] === b.id && j < sim.n); chG = .3 - .16 * u; if (b.k===11) snd.magnet(); cam.sh = Math.max(cam.sh, 1 + 2.4 * u); if (b.bird) { const [x, y] = sxy(b.bird.x, b.bird.y, b.bird.z); part({ k: 'wv', x, y, life: .3, r: 70 + 60 * u, w: 1.6 + 2 * u }); } else if (i !== undefined) { const [x, y] = sxy(sim.x[i], 0, sim.z[i]); for (let q = 0; q < 4; q++) { const s = q & 1 ? 1 : -1; part({ k: 'sm', x: x + s * rr(30, 90), y: y + rr(-3, 8), vx: -s * rr(20, 70), vy: rr(20, 80), life: rr(.4, .9), s: rr(9, 18), gr: 18, a: .3, f: q, dirt: 1 }); } part({ k: 'ch', x: x + rr(-60, 60), y: y + 4, vx: rr(-30, 30), vy: rr(90, 210) * (.5 + u), g: 620, life: rr(.4, .8), s: rr(3, 6), r: rr(0, 6), vr: rr(-10, 10), fy: y - 4 }); } } }
  for (const L of sim.lures) { L.w = (L.w || 0) - dt; if (L.w <= 0) { L.w = 1.1; const [x, y] = sxy(L.x, 10, L.z); part({ k: 'wv', x, y, life: .9, r: 120, w: 1.2 }); } }
  for (const p of sim.planes) if (p.on && p.K.rps > 30) p.rip = 1; { let v = 0, hz = 30, G = PG.a10; for (const p of sim.planes) if (p.on) { v = p.pass ? .24 : .13; hz = p.pass || p.hov ? p.K.rps : p.id === 'ac130' ? 30 : 100; G = PG[p.id] || PG.gun; } snd.rip('ripP', v, hz, G); }
  FX.trail(dt,rigs); { let k = chutes.length ? 0 : sim.lumT > 0 ? 1 : 0; for (const c of chutes) k = Math.max(k, burnK(c)); game.lum += (k - game.lum) * Math.min(1, dt * 1.6); } for (let i = chutes.length - 1; i >= 0; i--) { const c = chutes[i]; c.t += dt; if (sim.phase === 'day') c.T = Math.min(c.T, c.t + 3.2); const k = burnK(c); if (c.t > c.T + GONE) chutes.splice(i, 1); else if (c.t > 0 && c.t < c.T + 2.4 && Math.random() < dt * (5 + 9 * (1 - k))) { const [x, y] = chuteAt(c); part({ k: 'sm', x, y: y - 6, vx: rr(-8, 8), vy: rr(4, 18), life: rr(1, 2), s: 5, gr: 9, a: .2, f: 1 }); } }
  for (const P of sim.pools) if (Math.random() < dt * 9) { const a = rr(0, TAU), q = Math.sqrt(Math.random()) * P.r, z = clamp(P.z + Math.sin(a) * q / 170, 0, 1), [x, y] = sxy(P.x + Math.cos(a) * q, sim.topAt(clamp((z * LANES) | 0, 0, LANES - 1), P.x), z); part({ k: 'sm', x, y: y + 58, vx: rr(-4, 20), vy: rr(40, 86), life: rr(1, 2), s: rr(12, 20), gr: 30, a: .2 * Math.min(1, (P.T - P.t) / 2), f: (Math.random() * 4) | 0, d: .5 }); if (Math.random() < .7) part({ k: 'em', x, y: y + rr(4, 40), vx: rr(-14, 30), vy: rr(60, 150), g: -20, life: rr(.5, 1.2), s: rr(1.4, 2.6) }); }
  bellT += dt; for (let i = decals.length - 1; i >= 0; i--) if ((decals[i].t += dt) > decals[i].life) decals.splice(i, 1); omenStep(dt); scene.step(dt, sim, cam, { bridge: bridgeFx }); if (topLv(sim.wall) !== topW) topArt(sim.wall, 1);
  for (const L of sim.logs) if (L.wait <= 0) { if (L.fire && Math.random() < dt * 9) { const [x, y] = sxy(L.x, L.y, L.z + rr(-.17, .17)); part({ k: 'sm', x, y: y + 12, vx: rr(-20, 10), vy: rr(30, 70), life: rr(.6, 1.1), s: rr(9, 16), gr: 26, a: .3, f: (Math.random() * 4) | 0, d: .5, lt: .5 }); } if (!L.rest && L.vx > 150 && Math.random() < .35) { const [x, y] = sxy(L.x - 8, Math.max(0, L.y - L.r), L.z + rr(-.17, .17)); part({ k: 'sm', x, y, vx: rr(-30, 30), vy: rr(6, 30), life: rr(.4, .8), s: rr(8, 15), gr: 26, a: .24, f: (Math.random() * 4) | 0 }); } }
  const pl = sim.phase === 'night' || sim.phase === 'lost' ? sim.pile : 0; danger += ((sim.phase === 'lost' ? .7 : clamp((pl - .7) / .3)) - danger) * Math.min(1, dt * 3);
  snd.view(cam.left, cam.vw, MAPID === 'port' ? sim.tideV : sim.kiln); const near = clamp(sim.alive / 900); snd.level('moan', (sim.phase === 'night' || sim.phase === 'lost' ? .05 + .39 * Math.sqrt(near) + .1 * farK : 0)); { let j = 0, f = 0; for (const s of sim.slots) if (s.G?.kind === 'fire' && s.on && s.r) j++; for (const P of sim.pools) f += P.r / 78 * Math.min(1, P.t * 4, Math.max(0, P.T - P.t) / 1.6); f = Math.min(1.6, Math.sqrt(f)); snd.level('jet', j ? .08 + .02 * Math.min(3, j) : 0); snd.level('fire', .06 * f); }      // 火多大就多响，压在枪声下面
  snd.level('rum', Math.min(1, farK * .45 + near * .7) * (sim.phase === 'night' ? 1 : 0));
  { let a = 0, b = 0, fa = 20, fb = 30, ga, gb; for (const s of [...sim.slots, sim.my]) if ((s === sim.my ? s.fire : s.on) && s.rl <= 0 && s.rec > .25 && s.G?.rpm > 1100) { if (s.type === 'aa') { b++; fb = s.G.rpm / 60; gb = s.G; } else { a++; fa = s.G.rpm / 60; ga = s.G; } } snd.rip('rip', a ? .10 + .05 * Math.min(3, a) : 0, fa, ga); snd.rip('ripA', b ? .16 + .05 * Math.min(3, b) : 0, fb, gb); }
  if (pl > .72 && sim.phase === 'night') { heartT -= dt; if (heartT <= 0) { snd.heart(); heartT = lerp(1.15, .55, clamp((pl - .72) / .28)); } }
  groanT -= dt; if (groanT <= 0 && sim.alive > 3 && sim.phase === 'night') { snd.groan(); groanT = rr(.5, 2.6); } if (groanT <= 0 && sim.phase === 'day') { if (sim.alive) snd.groan(.45); groanT = rr(3, 7); }
  // 鸟叫隔十几二十秒一声，偶尔有一只接茬；下雨下雪不叫（12-30 她：“太多太频繁了”）
  birdT -= dt; if (birdT <= 0) { birdT = Math.random() < .25 ? rr(1.4, 3) : rr(14, 34); if (sim.phase === 'day' && sim.dayLen - sim.pt > 5 && /sun|blood/.test(sim.wxId)) snd.bird(); }
  // 地平线上黑压压那片
  const Pn = sim.plan, want = sim.phase === 'night' ? clamp((sim.pt - (Pn.tH - 12)) / 13) : 0; const lf = sim.queue.reduce((a, q) => a + (q.small ? 0 : q.n), 0); farHold = sim.phase === 'night' && sim.pt > Pn.tH ? clamp(lf / Pn.H * 1.4) : 1; farK += ((sim.phase === 'night' ? Math.min(want, farHold) : 0) - farK) * Math.min(1, dt * (sim.phase === 'night' ? 1.6 : .9));
  if (sim.alive > 250 && sim.phase === 'night') cam.sh = Math.max(cam.sh, Math.min(1.1, sim.alive / 2200));
}
const ROAD = 1.5;
function view(dt) {
  const W = innerWidth, H = innerHeight, p = clamp((sim.wallH - 112) / (27 * 12)), ez = p; cam.p += (ez - cam.p) * Math.min(1, dt * 2.4); const ph = game.ph, vw0 = lerp(1370, 2040, cam.p), need = (wallHOf(0) + 27 * 12 * cam.p + SHY + 150) , dock = ph === 2 ? 290 : ph ? 100 : 92;
  // 手机上不求一屏看全：竖屏按宽度，横屏最多缩到 1.7，高出来的上下拖着看。电脑上窗口再宽，塔顶也得看得见；最多拉到丧尸冒头的地方
  const fit = (need + 40) / (1 - dock / H) * W / H; let vw = ph === 2 ? clamp(fit, W * 1.55, 1000) : ph ? Math.min(Math.max(fit, 900), W * 1.7) : Math.min(Math.max(vw0, sim.spawnX + lerp(460, 550, cam.p) - 40), Math.max(vw0, fit, vw0 * .5625 * W / H)); const push = danger * .055 * (sim.phase === 'night' ? 1 : .4); vw *= 1 - push; const vh = vw * H / W, u = vw / W; cam.u = u;
  cam.vw = vw; cam.vh = vh; const left = -lerp(330, 420, cam.p) - (ph === 2 ? 60 : 130), low = ph === 2 ? -Math.min(152 * u + 12, 270) : -Math.min(136 * u + 10, 146); Road.maxY = ph ? Math.max(0, need + 40 - (vh * (1 - (ph === 2 ? 130 : 40) / H) + low)) : 0; const bottom = low + Road.y; cam.sh *= Math.exp(-dt * 5.5); cam.kx = rr(-1, 1) * cam.sh * SET.shake * u; cam.ky = rr(-1, 1) * cam.sh * SET.shake * u;
  cam.x = left + vw / 2 + push * 0 + cam.kx; cam.y = bottom + vh / 2 + cam.ky; cam.bottom = bottom;
  // 路长是一屏的一倍半：丧尸从路尽头来，镜头往右挪着看。城外的底图画到 2500 为止
  // 城墙的默认构图就是道路和小地图的左边界。只有标题巡镜需要额外的左侧空间。
  const pad = !game.started ? vw * .1 : ph === 2 ? 0 : Road.wallOffset(u, vw, left);
  if (pad !== game.pad0) { Road.shift(pad - (game.pad0 || 0)); game.pad0 = pad; }
  cam.left0 = left - pad;
  Road.home = game.started ? 0 : pad;
  scene.yard = false;
  sim.spawnX = Math.min(2460, (vw0 - lerp(330, 420, cam.p) - 90) * ROAD);
  sim.viewR = sim.spawnX - 140;
  Road.max = Math.max(0, sim.spawnX - 40 - cam.left0 - vw);
  if (dt) Road.step(dt, cur !== 'day' && cur !== 'night');
  if (!game.started && Title.on) Road.x = Title.cam(Road.home, Road.max, vw);
  cam.left = cam.left0 + (game.staffView && cur !== 'day' && cur !== 'night' ? Road.home : Road.x);
  cam.x += cam.left - left; cam.right = sim.spawnX + 60;
  // 营地页的抽屉不挪动镜头，以免松手后落点跟着滑走。
  { const T = (game.staffView || (PAGE[cur]?.hud ? cur : homeOf())) === 'camp' ? 1 : 0; game.cz = (game.cz || 0) + (T - (game.cz || 0)) * Math.min(1, dt * 7.5); if (Math.abs(T - game.cz) < .002) game.cz = T; if (game.cz > 0) { const a = 1600 / 900, q = W / H, vw1 = q > a ? CAMV.vw * q / a : CAMV.vw, vh1 = vw1 / q, l1 = Math.max(-2246, CAMV.left - (vw1 - CAMV.vw) / 2) + (PAGE.camp?.pan || 0) / PXU, b1 = Math.max(-156, CAMV.bottom - (vh1 - CAMV.vw / a) / 2), e = sstep(0, 1, game.cz); cam.vw = lerp(cam.vw, vw1, e); cam.vh = cam.vw * H / W; cam.u = cam.vw / W; cam.left = lerp(cam.left, l1, e) + cam.kx * 0; cam.bottom = lerp(cam.bottom, b1, e); cam.x = cam.left + cam.vw / 2; cam.y = cam.bottom + cam.vh / 2; } }
  closeUp(cam, sim, game.lift, game.staffView === 'wall', dt);
  scene.yard = cam.left < EDGE + 20;
  // 塔顶那挺跟着准星转，按住就打
  { const s = sim.my, q = game.mouse; s.on = (game.trig || game.tap > 0) && !game.aim && (cur === 'night' || cur === 'day' || cur === 'butts') && !menuOn() ? 1 : 0; if (game.tap > 0) game.tap--; if (q) [s.tx, s.ty] = toWorld(q[0], q[1]); }
  for (const L of sim.lights) { L.off = game.started && game.lamp === 'off'; L.lk = (L.lk ?? 1) + ((L.off && L.hot <= 0 ? 0 : 1) - (L.lk ?? 1)) * Math.min(1, dt * 9); L.r = lerp(100, 136, cam.p); }
}
export const toWorld = (px, py) => [cam.left + px * cam.u, cam.bottom + (innerHeight - py) * cam.u], toScreen = (x, y) => [(x - cam.left) / cam.u, innerHeight - (y - cam.bottom) / cam.u];
game.toWorld = toWorld; game.toScreen = toScreen; game.roadBack = () => { if (Road.x !== Road.home) Road.back(.4); };
const N3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const ROD = .97, AWN = [[-96, 1.0], [-226, 1.0]], HEAT = [[-112, .78], [-216, .3], [-112, -.02]];        // 墙头的雨棚、火炉摆在哪 [横坐标, 纵深]
const LAN = of({ bay: [-.405, -.085, .97], mill: [-.365, .435, 1.02] }), LAMPS = of({ bay: [[70, 262, 1], [104, 341, .88]], mill: [[100, 300, .88], [104, 341, .88]], port: [[70, 262, 1], [104, 341, .88]] }), NB = 96;     // LAMPS：两盏探照灯在瞭望塔朝外那面的前后两个角 [横坐标, 离墙头多高, 大小]
// 离灯光多远：1 完全照不到，0 正照着
const dim = (px, py) => { const [A, B] = sim.lights, a = Math.sqrt((px - A.x) ** 2 + (py - A.y) ** 2) / A.r, b = Math.sqrt((px - B.x) ** 2 + (py - B.y) ** 2) / B.r; return Math.min(clamp((a - .7) / .7) * A.lk + 1 - A.lk, clamp((b - .7) / .7) * B.lk + 1 - B.lk); };
const { bin, binP } = sim.X, RQ = Math.PI / 2;
const scOf = i => scSz(sim.type[i], sim.r0[i], sim.kd[i]);
// 照明弹烧到几成：到点前三秒开始发黄、跳，过点一秒多才灭，只剩一点红；伞在黑里再飘几秒慢慢隐掉（12-26 她说直接消失“怪怪的”）
const burnK = c => c.t <= 0 ? 0 : Math.min(1, c.t * 3) * (1 - sstep(c.T - 3.2, c.T + 1.6, c.t)), GONE = 6, flick = (c, k, T) => 1 - (.06 + .34 * (1 - k)) * (.5 + .3 * Math.sin(T * 31 + c.p) + .2 * Math.sin(T * 53 + c.p * 3));
const chuteAt = c => { const [x, y] = sxy(c.x + 16 * Math.sin(c.t * .5 + c.p) + c.t * 3.4, Math.max(180, c.y0 + 40 * Math.min(1, c.t * 2) - c.t * 6.2), c.z); return [x, y]; };
// 影子：光一律从左上来（跟场景里烘好的一个方向），高一个单位的东西影子往右 1.15、往里 .46（比烘的长一点，不然都藏在身子后头）。q 是画那张片子的参数，gx、gy 是它踩着的地方。丧尸那些图的 r.t 是贴身裁多大（一串数），鼠的 f.t 是在哪张图上，别认混（认混了朝右的鼠就没影子）
const KX = 1.15, KY = .46, den = new Float32Array(48 * 20), denP = new Float32Array(48 * 20);
// 与推土机一样裁在墙角，炮口、车身和投影共用同一段纹理。
function drawTrain(S,p,light,shadow,C,fogc) {
  const z=BP.z, base=z*SHY;
  // 车辆始终使用独立图集，公共图页不再额外保留五节车厢。
  if(shadow)for(const [n,x] of BP.cars){
    const [ox,,w]=gearArt.f[n].o, right=p.x+x-ox+w, width=Math.min(w,right-2);
    if(width<1)continue;
    const cx=right-width/2+z*SHX,l=light(cx,base);
    S(X.soft,cx,base,width,18-8*l,0,1,1,1,1-.4*l);
  }
  R.flush(tZ,C,fogc);
  function draw(n,x,y,flip=false) {
    const f=gearArt.f[n], [ox,oy,w,h]=f.o;
    const left=p.x+x-(flip?w-ox:ox), cut=clamp((2-left)/w), width=w*(1-cut);
    if(width<1)return;
    const d=(f[2]-f[0])*cut, r=cut?[f[0]+(flip?0:d),f[1],f[2]-(flip?d:0),f[3]]:f;
    const X0=left+w-width/2+z*SHX,Y=base+y+oy-h/2;
    if(shadow){
      const l=light(X0,base);
      if(l>.05)shade(S,[r,X0,Y,width,h,0,1,1,1,1,0,flip],X0,base,.95*l);
    }else S(r,X0,Y,width,h,0,light,light,light,1,.08,flip);
  }
  for(const [n,x] of BP.cars)draw(n,x,0);
  for(const g of p.guns)draw('bp'+g.mm,g.dx-3*g.dir*g.rec,g.y,g.dir<0);
  R.flush(gearArt.f.bpEngine.t,C,fogc);
}
function shade(S, q, gx, gy, al = 1) {
  let [r, X, Y, w, h, a = 0] = q; const sk = q[12] || 0, c = Math.cos(a), s = Math.sin(a), t = r.t; if (Array.isArray(t) && !q[11]) { const u = t[4] * w + sk * t[5] * h, v = t[5] * h; X += c * u - s * v; Y += s * u + c * v; w *= t[6]; h *= t[7]; r = t; } const vx = h * (sk * c - s), vy = h * (sk * s + c), ux = w * (c + KX * s), uy = w * KY * s, wx = vx + KX * vy, wy = KY * vy, l = Math.hypot(ux, uy), hh = (ux * wy - uy * wx) / l; if (Math.abs(hh) < .4) return;
  S(r, gx + X - gx + KX * (Y - gy), gy + KY * (Y - gy), l, hh, Math.atan2(uy, ux), 1, 1, 1, al, 0, !!q[11], (ux * wx + uy * wy) / l / hh);
}
// 点点、奶油没单独画的姿势用通用的那套，上他们的毛色
// Boss 要来的那三夜：远处一声吼，山后头有个影子走过去（飞的那只是一片黑影从地上掠过）。越近越大、越勤
const omen = { t: 14, on: 0, L: 9, B: null }; function omenStep(dt) {
  if (omen.on > 0) { omen.on -= dt; return; } if (sim.phase !== 'night') { omen.t = 10 + Math.random() * 6; return; } const d = sim.omen; if (d < 1 || (omen.t -= dt) > 0) return; const b = bossAt(sim.night + d); if (!b) return; const v = BOSS[b.k].k; omen.t = 22 + d * 14 + rr(0, 14); omen.L = 10; omen.on = 10; omen.king = v === 'king'; omen.B = null; omen.k = (.66 - .06 * d) * (v === 'butch' || v === 'wail' ? 1.12 : 1); omen.x = rr(820, 1080);
  if (ZB3?.[v]?.body) { omen.B=ZB3[v]; omen.t1=brutePages[4]; } else if (!omen.king) { const own = ZB2[v]?.body; omen.B = own ? ZB2[v] : v === 'giant' || v === 'tower' ? ZE.big : ZB[v]; omen.t1 = own ? tB2 : omen.B === ZE.big ? tE : tB; } snd.far(omen.king ? 1 : 0); cam.sh = Math.max(cam.sh, 1.2 + (3 - d) * .8);
}
function render(dt) {
  const S = R.spr, T = game.T, ph = game.started ? sim.phase : 'night', C = [cam.x, cam.y, 2 / cam.vw, 2 / cam.vh], H = sim.wallH; R.n = 0;
  // 天色
  const NIGHT = N3([.245, .295, .405], [.40, .44, .50], game.lum), DAY = Sky.day([1.08, 1.03, .95]), DAWN = Sky.dawn([1.02, .84, .68]); let aN = Sky.night(NIGHT, sim.wx.snow), aD = DAWN, sunX = 9999, skyK = 0; const left = sim.dayLen - sim.pt;
  // 天亮：营地离城墙太远，自己扫一遍（12-27 她说“到营地就直接全亮了, 给他个优雅的过渡方式”），镜头滑过去的时候两边接着
  if (ph === 'dawn') { sunX = lerp(sim.sunX, sim.pt < 1.1 ? -700 : -820 - (sim.pt - 1.1) * 345, sstep(0, 1, game.cz || 0)); skyK = sstep(0, 5.5, sim.pt); } else if (ph === 'day') { const d = sstep(0, 5.5, left) * Title.k; sunX = -99999; skyK = d; aD = N3(aN, N3(DAWN, DAY, sstep(0, 6, sim.pt)), d); }
  const dayl = ph === 'day' ? sstep(1, 6, left) * Title.k : ph === 'dawn' ? sstep(3, 6, sim.pt) : 0, nl = 1 - dayl, right = cam.right, clr = 1 - .75 * Sky.cover * dayl, blood = bloodK = clamp(Sky.sky * nl, bloodK < 0 ? 0 : bloodK - 1.2 * dt, bloodK < 0 ? 1 : bloodK + .36 * dt), fogc = N3([.36, .45, .56], [.50, .24, .21], blood); R.rig.frame(C, fogc, KX, KY); Sky.put(R, sim, nl); RED[0] = lerp(.72, .98, nl); RED[1] = RED[0] * .29; RED[2] = RED[0] * .25; PALE[0] = lerp(.68, 1.2, nl); PALE[1] = PALE[0] * .54; PALE[2] = PALE[0] * .5;
  if (!game.started) { farK = Title.far; farHold = 1; scene.step(dt, sim, cam, {}); } if (!scene.parts[0].s) scene.step(0, sim, cam, {});
  // 丧尸先按远近排好
  const n = sim.n, { x, y, z, r0, r, vx, st: dead, ct, life, burn, rot, ph: pha, hit, vr, type, id, lane, fl, tum, dz, mi, rg, ax, ay, avx, hs, an, ant, kd } = sim, { rank: ordz, bk } = sim, nz = sim.B.rank(n, cam.left - 95, cam.left + cam.vw + 95, NB);
  binP.set(bin); bin.fill(0); const flames = []; let behind = 0, fk = 0;
  // 一团火：跟丧尸一起按远近画，自己发光。x、y 是底下，w、h 多大，sk 往哪边歪
  const fire = (set, k, x, y, w, h, a = 1, fl = false, sk = 0, fog = 0, lum = 1) => S(X.fl[set][((k % 20) + 20) % 20 | 0], x + sk * h * .5, y + h * .5, w, h, 0, lum * .94, lum * .9, lum * .92, a * .8, fog, fl, sk, 20);
  // 身上着火：大的一团垫在身子后头，人是黑影子；身上再冒一两条小的。挤在一起的只挑几只冒大火，不然一片全是火，什么也看不见
  const crowd = (x, y, h) => { const m = binP[clamp(y / 50 | 0, 0, 19) * 48 + clamp((x + 40) / 60 | 0, 0, 47)], keep = m < 3 ? 1 : 1.9 / m; return clamp((keep - ((h * .61803 + T * .05) % 1)) / (keep * .25)); };
  const back = i => { if (burn[i] <= 0 || hs[i] > 30 || type[i] > 8) return; const X0 = ax[i] + z[i] * SHX, Y0 = ay[i] - r0[i] + z[i] * SHY, h = id[i], w = crowd(X0, Y0 + 18, h); if (w <= 0) return; const s = scOf(i) * (.84 + .3 * (h % 7) / 7) * (.4 + .6 * w), sk = clamp(-avx[i] / 600, -.2, .2); if (dead[i]) fire('b', T * 10 + h * 5.1, X0, Y0 - 3, 36 * s, 16 * s, w, h & 1); else fire('c', T * 11 + h * 7.3, X0 - 1, Y0 + 3, 20 * s, 45 * s, w, h & 1, sk); };        // 身子约 9 宽，火苗占格子六成：跟身子一样宽，从头顶上冒出来一截
  const lick = () => { for (; fk < flames.length; fk += 6) { const h = flames[fk + 3], sx = flames[fk], sy = flames[fk + 1], w = crowd(sx, sy, h); if (w <= 0 || binP[clamp(sy / 50 | 0, 0, 19) * 48 + clamp((sx + 40) / 60 | 0, 0, 47)] > 4) continue; const s = flames[fk + 2] * (.45 + .55 * w), sk = clamp(flames[fk + 4], -.2, .2); const dn = flames[fk + 5]; fire('c', T * 12 + h * 3.7, sx + (h * 13 % 7 - 3) * (dn ? 2 : 1) * s, sy - (dn ? 4 : 8) * s, 8 * s, 14 * s, w, h & 1, sk); if (h % 3 === 0) fire('c', T * 11 + h * 9.1, sx + (h * 29 % 7 - 3) * (dn ? 2 : 1) * s, sy + (dn ? -3 : 3) * s, 7 * s, 11 * s, w, h & 2, sk); } };
  const texOf = i => kd[i]===19 ? brutePages[4] : kd[i] >= 14 ? tZ : kd[i] > 4 ? tF : vr[i] >= 110 ? brutePages[4] : type[i] > 9 && vr[i] > 99 ? tB2 : type[i] > 10 && !(type[i] === 12 && vr[i]) ? tB : tE;        // 后来的五个 Boss 是哪一个；这只在哪张图上
  const one = i => { const hot = burn[i] > 0; if (hot) back(i);
    if (type[i] > 3 || kd[i] > 4 && kd[i] < 14) { R.flush(tZ, C, fogc); if (type[i] > 8) big1(i); else horde.man(i); R.flush(texOf(i), C, fogc); if (!dead[i] && !(kd[i]===21 && !sim.dn[i]) && sim.hp[i] < sim.mhp[i] * .995 && !(sim.boss && sim.boss.id === id[i])) bars.push(i); if (hot) lick(); return; } horde.man(i); if (hot) lick();
  }, bars = [];
  const tossed = []; let BS = null;        // BS：不是空的就在算影子
  // 尸球和巨尸
  const lit1 = i => { const q = dim(x[i] + z[i] * SHX, y[i] + z[i] * SHY + 14); return (1 + nl * (.12 + .3 * q)) * 1.02 + Math.max(0, hit[i]) * .12; };
  const flushBrute = page => R.flush(brutePages[page], C, fogc);
  const big1 = i => {
    const draw = BS || S, L = lit1(i);
    if (type[i] === 9) {
      if (dead[i]) return;
      const b = kd[i]===19 ? ZB3.net.ball : ZE.big.ball, k = r0[i] * 2.7 / b.w;
      draw(b.r, ax[i] + z[i]*SHX, ay[i] + z[i]*SHY + 5, b.w*k, b.h*k, -rot[i], L,L,L,1,.04+.16*z[i]);
      return;
    }
    const p = brutes.draw(id[i], draw, L, flushBrute, SHX, SHY, !BS);
    if (!BS && p?.toss) tossed.push(Z.n[id[i]&7][Art.ANIM.tumble[0]+((p.t*5|0)&3)], p.x+z[i]*SHX+(p.handX-16)*p.scale, p.y+z[i]*SHY+(p.handY+6)*p.scale, p.up);
  };
  horde.frame(T, nl, dim, cam.left, cam.left + cam.vw, flames, bin); horde.al = Title.al; horde.run = Title.out > 0; if (men) men.frame(sim, horde, H);
  // 贴着原点摆一张画好的图：k 亮度，h 烧红
  const inHand = game.lift?.id ?? -1, ghost = game.lift?.st === 'held'; yard.inHand = inHand; yard.ghost = ghost;        // 拎着的时候原地留个淡淡的影子，落下去就收
  const mask=[],gearAt=(q,k,h=0)=>S(q[0],q[1],q[2],q[3],q[4],q[5],k*(1+h*.28),k*(1-h*.06),k*(1-h*.16),1,0,q[11]);
  // ===== 场景 =====
  R.begin('sc'); if (cam.bottom < -128) { S(X.px, cam.left + cam.vw / 2, -210, cam.vw + 200, 150, 0, .2, .185, .14); R.flush(tZ, C, fogc); } scene.sw = [lerp(.62, .28, nl) * clr * (1 - .4 * Sky.cover * nl), lerp(.62, .42, nl)]; scene.land(C, fogc, { omen: omen.on > 0 && omen.B ? (h, dx) => { const u = 1 - omen.on / omen.L, k = omen.k, X0 = omen.x + dx - 90 * u * omen.L / 10; bones(S, omen.B, X0, h[1] + h[3] / 2 - 104, k, { L: .22, al: sstep(0, .2, u) * sstep(1, .78, u) * .8, fog: .5, F: X0 / (33 * k), sw: 1 }); R.flush(omen.t1, C, fogc); } : null, Z, X, tZ, time: T, farK, right, nl, blood, cx: cam.left + cam.vw / 2 }); R.flush(tZ, C, fogc); const water = () => WaterArt.draw(R, sim, C, T, nl, Sky.v[1]); scene.front(C, fogc, nl, blood, WaterArt.tide ? [water, () => 9 * sstep(.12, .5, sim.tideV)] : GROUND.reservoir ? [() => { water(); scene.surge(C, fogc, sim, yard); }, x => sim.fwv.st === 2 ? 6 * clamp((sim.fwv.x - x - 60) / 60) : sim.fwv.st === 3 ? 6 * clamp(1 - sim.fwv.t) : 0] : null); const refs = scene.refs(sim);
  scene.town(C, fogc, sw => yard.ground(ST, C, fogc, R, sw));
  const mesh=R.rig;
  rigs.pressed=pressedRat() ?? (PAGE.camp?.dn?.t==='guest' ? PAGE.camp.dn.i : null);
  // 梯子靠在墙背后，只露个头，画在墙头图上（wall3.py 的 landing）。梯子上的鼠还在墙后，用同一只播放器接到墙头。
  {
    const climb = (m,s,k,fl,held) => {
      const x=m.x+m.z*SHX, y=H+m.h+m.z*SHY+m.dy;
      const q=rigs.wall(sim,m,s,k,fl,held,x,y);
      if(q)rigs.draw(mesh,q);
    };
    for (const m of game.all) if (m.dy<0 && m.act!=='gone') {
      const [k,fl,held]=m.action(sim), s=sim.slots[m.i];
      climb(m,s,k,fl,held);
    }
    for (const c of yard.folk) if (c.dy<0 && !(c.wait>0)) {
      climb(c,c,c.act,false,false);
    }
    R.flush(mesh,C,fogc);
  }
  scene.lit = []; scene.hearths = scene.yard ? yard.hearths : []; scene.posts = scene.yard ? yard.posts : null;
  const campSpan={start:mesh.count};
  if (scene.yard) {
    let cur=null;
    const to=t=>{ if (t===cur) return; if (cur) R.flush(cur,C,fogc); cur=t; };
    // 投影先排队，等院子按远近画完再取整段索引，和墙头共用这帧的上传。
    if (dayl>0) R.cast(C,[0,.58*dayl*clr,0],[0,0,1,0,0,0,1,0],()=>mesh.range(1,campSpan));
    scene.lit=yard.draw({S2:S,to,rigs,mesh,farm,T,hot:yard.hot,marks:L=>Marks.camp(R,L,to,dt,T),
      cast:(x,y)=>{ to(tZ); S(X.soft,x+9,y+2.4,34,8,.22,0,0,0,.5); }});
    to(null);
  }
  campSpan.end=mesh.count;
  for (let q = 0; q < nz; q++) { const i = ordz[q]; if (x[i] < -WD && y[i] < H + 6) { one(i); behind++; } } R.flush(tZ, C, fogc); scene.wall(C, fogc, H); if (sim.brZ >= 0 && sim.dent >= 1) { const k = .5 * clamp(H / 247, .62, 1.15), z0 = sim.brZ - .19 * clamp(H / 247, .62, 1.15), e = clamp((sim.t - brT0) * 5); const kk = lerp(.9, .5, nl); S(X.breach, 2 + z0 * SHX + (75 - 12) * k, H + z0 * SHY - (230 - 152) * k, 150 * k, 460 * k, 0, kk, kk, kk, e); R.flush(tZ, C, fogc); }
  Marks.wall(R, C, fogc, dt, T);
  // 墙头：从远到近
  const top = [], gs = (r, x, y, z, s = 1, rot = 0, k = 1) => { const [ox, oy, w, h] = r.o; const cx = (w / 2 - ox) * s, cy = (oy - h / 2) * s, c = Math.cos(rot), q = Math.sin(rot); S(r, x + z * SHX + c * cx - q * cy, y + z * SHY + q * cx + c * cy, w * s, h * s, rot, k, k, k); };
  const add = (z, fn, t) => top.push([z, fn, t]), tc = new Map([[tZ, []], [gearArt.t, []]]), tcs = (t, q, gx, gy, a) => { let l = tc.get(t); if (!l) tc.set(t, l = []); l.push([q, gx, gy, a]); }, foot = (x, y, w, h, a = 1, sl = false) => tcs(tZ, sl ? [X.soft, x, y - .4, w * .56, h * .8] : [X.pool, x + 1, y - .6, w * .92, h * 1.25], 0, 0, sl ? -.5 * a : -a);        // tc：墙头要投影的；foot 脚底下贴地那一小片，已经有斜影子的（sl）只在脚跟压一点点暗
  const kings = [], bird = b => { if (b.king) { kings.push(b); return; } const nm = b.v ? 'vult' : 'crow', dn = b.st === 8, f = gearArt.f[nm + (dn ? 0 : b.st === 3 ? 3 + ((b.t * 16) | 0) % 3 : ((b.v ? (b.t * 1.1 % 1 < .55 ? b.t * 1.1 % 1 / .55 * 6 : 2) : b.t * 24) | 0) % 6)], t = dn ? b.a * b.t : clamp(b.vy / 420, -.5, .5) * b.dir + (b.st === 3 ? .45 : 0); gearAt(gearQ(f, b.x + b.z * SHX, b.y + b.z * SHY, t, b.dir < 0), (b.v ? 1.35 : 1.7) + Math.max(0, b.hit)); };
  const lam = sim.lights.map((L, k) => { const [ax, ay, sc] = LAMPS[k], X = ax, Y = H + ay, a = Math.atan2(L.y - Y, L.x - X), hot = clamp(L.hot / .5) * clamp(((L.hot0 || 5.5) - L.hot) * 5); return { X, Y, sc, a, d: Math.hypot(L.x - X, L.y - Y), hot, lk: nl * L.lk * (ph === 'lost' ? .15 : 1) * (sim.dark > 0 ? sim.dark > 4.6 ? .5 + .5 * Math.sin(T * 60) : .03 : 1), x: L.x, y: L.y, r: L.r }; });
  for (const q of [lam[1], lam[0]]) { S(G.lampst, q.X, q.Y - 9 * q.sc, 14 * q.sc, 20 * q.sc); S(G.lamp, q.X, q.Y, 30 * q.sc, 30 * q.sc, q.a); } gs(G.bellb, 14, H + 244, 0, .62, bellT < 4 ? Math.sin(bellT * 10) * .5 * Math.exp(-bellT * .6) : 0);
  for (const zz of LAN) add(zz, () => { if (reach('mill')) S(G.lampst, -8 + zz * SHX, H + 15 + zz * SHY, 13, 31); gs(G.lantern, -8, H + 25, zz, .46); });        // 河湾的搁在麻袋垛和铁桩上；新据点工位挪过，各立一根杆子
  if (PourArt.on) PourArt.wall(add, sim, S, nl);
  // 雨棚、火炉、避雷针（营地里造的，build.js）
  const LF = farm.life.f, prop = (n, x, z, s = 1) => { const r = LF[n], [ox, oy, w, h] = r.o; add(z, () => { S(r, x + z * SHX + (w / 2 - ox) * s, H + z * SHY + (oy - h / 2) * s, w * s, h * s); mask.push([r, x + z * SHX + (w / 2 - ox) * s, H + z * SHY + (oy - h / 2) * s, w * s, h * s, 0, 0, 0, 0, 1, 0, false]); }, r.t); };
  // 脚底为原点，装备和骨骼按同一排号入队。
  const wallLayer={mesh,rigs,top,gearArt,mask,gearAt,tcs,shadows:tc.get(gearArt.t)};
  if(GUN.panther)for(const i of openBases(sim.wall))queueBase(wallLayer,sim.slots[i],H);
  // 玩家那挺
  { const s = sim.my, px = s.x + s.z * SHX, py = H + s.y + s.z * SHY; foot(px + 28, py + .6, 34, 8, .75);
    const key=ME_.action(sim,rigs.dt??dt)[0], k=s.sc;
    const q=rigs.wall(sim,ME_,s,key,false,true,px,py,k);
    queueGear(wallLayer,s,q,px,py,true,true,true);
    foot(px,py+.6,50,10,.8);
    queueRat(wallLayer,q,s.z-.001);
  }
  // 岗位上的家伙和鼠。鼠不在的时候枪搁着、头盔放地上
  // 枪烫了、没弹了：架着的那挺留在原地，鼠往前站一步，拿随身的打
  for (const s0 of sim.slots) if (s0.main && heavy(s0.main.g)) { const s = { ...s0, g: s0.main.g, G: GUN[s0.main.g], aim: -.12, rec: 0, heat: Math.max(s0.heat, s0.hot) }, px = s.x + s.z * SHX, py = H + s.y + s.z * SHY; foot(px + 18, py + .6, 40, 9, .9); queueGear(wallLayer,s,null,px,py,true,true,false,true); }
  for (const m of game.mates) {
    const s=sim.slots[m.i]; if (!onW(m)) continue;
    const [k,fl,held,worn]=m.action(sim), px=s.x+s.z*SHX, py=H+s.y+s.z*SHY;
    const K=s.G?.kind, crew=K==='crew'||K==='cram', o=s.main && heavy(s.main.g) ? 1 : 0;
    const mx=m.x+m.z*SHX-5*o, my=H+m.h+m.z*SHY-5*o, mine=m.actorId===inHand, up=m.act!=='gone' && m.dy>=0 && (!mine || ghost);
    const q=up ? rigs.wall(sim,m,s,k,fl,held,mx,my) : null; if (q) q.fog=mine?.82:0;
    const carrying=q && !q.P.bare || m.actorId===inHand && !heavy(s.g);
    if (s.g && K !== 'rifle' && K !== 'snipe' && K !== 'lmg') foot(px + (s.row === 'mid' ? 26 : s.type === 'gren' && K !== 'hmg' || s.type === 'fire' ? -16 : 18), py + .6, crew ? 78 : s.row === 'mid' ? 60 : 40, crew ? 11 : 9, .9, s.y < 90);
    queueGear(wallLayer,s,q,px,py,held || carrying,worn || carrying || !m.rat(s));
    if (!up) continue;
    foot((rigs.bodyAt(m)?.cx??mx)+1,my+.6,44,9,1,m.h<90);
    queueRat(wallLayer,q,m.z-.03*o);
  }
  for (const m of game.hands) {
    const mine=m.actorId===inHand; if (m.act==='gone' || m.dy<0 || mine && !ghost) continue;
    const [k,fl]=m.action(sim), s=sim.slots[m.i], mx=m.x+m.z*SHX, my=H+m.h+m.z*SHY;
    const q=rigs.wall(sim,m,s,k,fl,false,mx,my); if (q) q.fog=mine?.82:0;
    foot((rigs.bodyAt(m)?.cx??mx)+1,my+.6,44,9,1,m.h<90);
    queueRat(wallLayer,q,m.z);
    const water=q?.P.pour;
    if(water?.flow) add(m.z-.001,()=>{
      const [u,v]=water.lip,[a,b]=water.target,k=q.scale*RK;
      // 水从桶沿落到随炮身转的水套上。水汽相位只读画面时钟。
      for(let i=0;i<12;i++){
        const t=(i/12+T*4)%1;
        S(X.dot,q.x+k*lerp(u,a,t),my-k*lerp(v,b,t*t),1.7,3,0,.62,.76,.9,.72*water.flow);
        const w=(T*1.5+i/12)%1;
        S(X.soft,q.x+k*a+Math.sin(i*7+T)*6*w,my-k*b+19*w,9+12*w,8+15*w,0,.86,.9,1,.35*water.steam*(1-w));
      }
    });
  }
  for (const c of yard.folk) {
    if (c.dy<0 || c.wait>0) continue;
    const k=c.act, fl=c.dir<0, mx=c.x+c.z*SHX, my=H+c.h+c.z*SHY;
    const q=rigs.wall(sim,c,c,k,fl,false,mx,my);
    foot(mx+1,my+.6,46,9,1,true);
    queueRat(wallLayer,q,c.z-.003);
  }
  for (const p of ps) if (p.part) add(p.z-.004,()=>rigs.debris(mesh,p),mesh);
  let over = 0; for (let q = 0; q < nz; q++) { const i = ordz[q]; if (!sim.tp[i]) continue;
    add(z[i] - .01, () => { one(i); const n = over < 16 && y[i] < H + 30 && Deep.hit(x[i] + z[i] * SHX, y[i] - H + z[i] * SHY, z[i], 0, 30, 60); if (n) { over++; R.flush(tZ, C, fogc); scene.cover(C, fogc, H, n); } });
    if (y[i] < H + 30) foot(x[i] + z[i] * SHX + 2, H + z[i] * SHY, 30, 8, .7); }
  for (const b of sim.birds) if (b.st === 3 && !b.king) add(b.z - .02, () => bird(b), gearArt.t);
  R.flush(tZ, C, fogc); const shA = [lerp(.68, .74, nl) * clr, lerp(.68, .52, nl) * clr], shL = lam.flatMap(q => [q.x, q.y, q.r, clamp(q.lk)]), lk0 = lam.map(q => sstep(.2, .6, q.lk)), litB = Math.max(sstep(.25, .6, 1 - nl) * (1 - sstep(.3, .8, Sky.cover)), sstep(.25, .6, game.lum)), litAt = (px, py) => { let v = litB; for (let k = 0; k < 2; k++) { const q = lam[k]; if (lk0[k] > v) v = Math.max(v, lk0[k] * (1 - sstep(.95, 1.25, Math.sqrt((px - q.x) ** 2 + (py - q.y) ** 2) / q.r))); } return v; };        // 有没有一边来的光（白天、照明弹、探照灯）：有就投斜影子，没有就脚下一团软的，两样不一起出现（12-26 她说的）
  // run 在整帧排完后才执行，投影先占位，本体按 top 的顺序填同一段索引。
  const wallSpan={start:mesh.count};
  R.cast(C, [lerp(.74, .54, nl), lerp(.74, .54, nl), H], [0, 0, 1, 0, 0, 0, 1, 0], () => {
    for (const [t,l] of tc) {
      for (const [q,gx,gy,a] of l) if (a<0) S(...q,0,1,1,1,-a); else shade(S,q,gx,gy,a);
      R.flush(t,C,fogc);
    }
    mesh.range(1,wallSpan);
  });
  drawTop(top,R,tZ,C,fogc,(q,flush)=>{ const n=Deep.hit(q.x,q.ground-H,q.z,q.ground-H-q.z*SHY,46*q.scale,62*q.scale); if (n) { flush(); scene.cover(C,fogc,H,n); } });
  wallSpan.end=mesh.count;
  // 场上：地上的痕迹、影子、丧尸、滚木
  for (const c of sim.craters) { const [x, y] = sxy(c.x, 0, c.z), e = Math.min(1, c.t * 6, (c.T - c.t) / 1.5); for (const [k, q, a] of [[0, 2.9, .95], [1, 2.1, .95], [2, 1.4, .9]]) S(X.scorch[k], x, y, c.r * q, c.r * q * .62, 0, 1, 1, 1, a * e); }
  for (const P of sim.pools) { const [x, y] = sxy(P.x, 0, P.z), e = Math.min(1, P.t * 1.5, (P.T - P.t) / 1.2); S(X.scorch[P.x * 3 % 3 | 0], x, y, P.r * 2.9, P.r * 1.9, 0, 1, 1, 1, .9 * e); }
  for (const d of decals) S(d.r, d.x + d.z * SHX, d.z * SHY, d.w, d.w * .5, 0, 1, 1, 1, d.a * Math.min(1, d.t * 6) * clamp((d.life - d.t) / (d.life * .4)), 0, d.fl);
  if (MAPID==='port') portTracks(sim,S,X,brutes,T);
  const gs2 = (r, xx, zz, s) => S(r, xx + zz * SHX, zz * SHY + r.px[3] * s / 2 - 3, r.px[2] * s, r.px[3] * s), fd = [], field = zc => { while (fd.length && fd[fd.length - 1][0] > zc) fd.pop()[1](); };
  // 铁丝网一道八段，从路这头拉到那头；按远近跟丧尸穿插着画，才像真的卡在里头
  const wires = []; for (const s of sim.fslots) if (s.type === 'wire') { const m = sim.fst(s).k; for (let j = 0; j < m; j++) for (let q = 0; q < 8; q++) wires.push([s.x + (j - (m - 1) / 2) * WIREW + 2 * Math.sin(q * .8 + j * 2.1 + s.i), q / 8 - .03, q === 0 ? 0 : q === 7 ? 2 : (q + j + s.i) & 1 ? 1 : 3]); }
  for (const [x, z, v] of wires) fd.push([z + .06, () => S(X.wire[v], x + z * SHX + X.wireO[0], z * SHY + X.wireO[1], X.wireO[2], X.wireO[3])]);
  for (const s of sim.fslots) if (s.type === 'mine' && s.armed) for (let z = .01; z < 1; z += .25) fd.push([z, () => { gs2(X.mine, s.x + (z * 40 % 14) - 7, z, .3); gs2(X.mineb, s.x + (z * 40 % 14) - 7, z - .008, .3); }]); fd.sort((a, b) => a[0] - b[0]);
  { let hit = 0; for (const s of sim.fslots) if (s.type === 'trench') { if (!hit++) R.flush(tZ, C, fogc); const [bx, by, bw, bh] = scene.box('trench'), k = 1 + .3 * nl; S([0, 0, 1, 1], s.x + bx, by, bw, bh, 0, k, k, k); } if (hit) R.flush(ST.trench, C, fogc); }
  const roadSpan={start:mesh.count};
  R.flush(tZ, C, fogc); denP.set(den); den.fill(0); R.cast(C, [...shA, 0], shL, () => { if (omen.on > 0 && omen.king) { const u = 1 - omen.on / omen.L, q = ZB.king[1 + ((T * 1.6 | 0) & 1)], k = 5.2; S(q.r, lerp(cam.right + 260, cam.left - 300, u), 96 + 40 * Math.sin(u * 3), q.w * k, q.h * k * .42, .04, 1, 1, 1, .85); R.flush(tB, C, fogc); }
    // 城墙自己的影子落在墙脚前面：贴着墙根最浓，墙越高拖得越长
    { const l = Math.min(170, .66 * H), y0 = -170, y1 = 214; S(X.wallsh, l / 2 + (y0 + y1) / 2 * SHX / SHY, (y0 + y1) / 2, l, y1 - y0, 0, 1, 1, 1, lerp(.8, .4, nl), 0, false, SHX / SHY); }
    for (const i of sim.el) if (type[i] === 9 && !dead[i]) { const w = 92; const px = x[i] + z[i] * SHX, py = z[i] * SHY, l = litAt(px, py); S(X.soft, px, py - 1, w * (1 - .3 * l), w * (.3 - .14 * l), 0, 1, 1, 1, 1 - .5 * l); }
    const el = [];
    for (let q = 0; q < nz; q++) { const i = ordz[q], ty = type[i]; if (x[i] < -20 || ty > 8 || y[i] - r[i] > 90) continue; const sX = ax[i] + z[i] * SHX; if (sX < horde.l || sX > horde.r) continue; const g = rg[i] - 1, fade = dead[i] ? 1 - ct[i] / life[i] : 1, ox = z[i] * SHX, oy = z[i] * SHY, s = r0[i] / 8;
      // 摔着的、飞着的：离地越高影子越淡、越往右
      if (g >= 0) { if (sim.topAt(lane[i], x[i]) > 24) continue; const o = g * NP * 2, p = rags.p, up = Math.max(0, (p[o + 1] + p[o + 7] + p[o + 19]) / 3 - 9), q = 1 + up / 90; S(X.soft, (p[o] + p[o + 6] + p[o + 18]) / 3 + ox + KX * up, oy + KY * up - .5, 44 * s * q, 10 * s * q, 0, 1, 1, 1, .85 * fade / q / q); continue; }
      if (y[i] - r[i] > 6) continue;
      if (kd[i]===21 && !sim.dn[i] && !dead[i]) { S(X.pool,ax[i]+ox,oy,45,6,0,1,1,1,fade*.82); continue; }
      const f=sim.fr[i], X0=ax[i]+ox, dn=f>=1000, o=dn ? (ty===2 ? Z.db : Z.dn[0])[f-1000].o : null;
      // 密到斜影本来就是零时，省掉逐只查灯和算身高。
      const b=clamp((X0+40)/60|0,0,47)+48*clamp(oy/50|0,0,19);
      const l=dn || (mi[i]&57) || denP[b]>=22 ? 0 : litAt(X0,oy);
      const a=l && clamp((22-denP[b])/8)*fade*l*Title.al, c=dn || a>=.05 ? scOf(i) : 0;
      if (!dn) den[b]++;
      if (fade - a > .05) S(X.pool, X0 + (o ? o[0] * c : 1), oy - .4, o ? Math.max(28 * s, o[2] * c) : 25 * s, 9 * s, 0, 1, 1, 1, fade - a); if (a < .05) continue; S(X.soft, X0, oy, 15 * s, 5 * s, 0, 1, 1, 1, .42 * a); if ((ty > 3 || kd[i] > 4) && kd[i] < 14) { el.push(i, a); continue; } const F = kd[i] > 1 && (kd[i] !== 20 || sim.bt[i] < 0) ? KZ.k[kd[i]].f[f] : (ty === 2 ? Z.brute : ty === 3 ? Z.gas : Z.n[vr[i]])[f]; if (F) shade(S, [F, X0, ay[i] - r0[i] + oy + 18 * c, Art.ZS * c, Art.ZS * c, sim.dro[i]], X0, oy, a); }
    // 铁丝网、地雷、推土机、诱饵
    for (const q of sim.fslots) for (let w = .76; w >= 0; w -= .25) if (q.type === 'mine' && q.armed) S(X.pool, q.x + (w * 40 % 14) - 4 + w * SHX, w * SHY + 1, 24, 9, 0, 1, 1, 1, 1);
    for (let i = 0; i < 4; i++) { const u = i / 3, a = 132 + 36 * u, b = 176 + 62 * u; S(X.pool, a, b, 34, 40, 0, 1, 1, 1, .95, 0, false, .5); S(X.pool, a + 14, b + 3, 38, 44, 0, 1, 1, 1, .5, 0, false, .5); }        // 墙根那辆车贴着地的影子
    for (const [x, z] of wires) { const a = x + (z + .0625) * SHX, b = (z + .0625) * SHY; S(X.pool, a + 2, b - 1, 20, 34, 0, 1, 1, 1, .62, 0, false, SHX / SHY); S(X.pool, a + 13, b + 5, 20, 34, 0, 1, 1, 1, .4, 0, false, SHX / SHY); }
    if(sim.phase==='night' && sim.armored?.t>=0)drawTrain(S,sim.armored,litAt,true,C,fogc);
    for (const d of sim.doz) if (!(d.wait > 0) && d.x > 60) { const r = X.sup.dozer, y0 = d.z * SHY; const l = litAt(d.x + d.z * SHX, y0); S(X.soft, d.x + d.z * SHX, y0, r.w * (1.1 - .25 * l), 18 - 9 * l, 0, 1, 1, 1, 1 - .4 * l); if (l > .05) shade(S, [r, d.x + d.z * SHX, y0 + r.h / 2 - 3, r.w, r.h], 0, y0, .95 * l); }
    if (X.sup.wreck) { const r = X.sup.wreck, px = WK.x + WK.z * SHX, py = WK.z * SHY, l = litAt(px, py); S(X.soft, px - 4, py + 1, r.w * 1.08, 20 - 8 * l, 0, 1, 1, 1, 1 - .4 * l); if (l > .05) shade(S, [r, px, py + r.h / 2 - 2, r.w, r.h], 0, py, .95 * l); }
    for (const L of sim.lures) { const r = X.sup.lure, y0 = L.z * SHY; const l = litAt(L.x + L.z * SHX, y0); S(X.soft, L.x + L.z * SHX, y0, 34 - 14 * l, 8 - 3 * l, 0, 1, 1, 1, .9 - .5 * l); if (l > .05) shade(S, [r, L.x + L.z * SHX, y0 + r.h / 2, r.w * 1.2, r.h * 1.2], 0, y0, .95 * l); }
    for (const r of refs) {
      const c=r.c, l=litAt(r.x,r.y);
      r.pose=rigs.road(r);
      if (r.pose) r.pose.shadow=l>.05 ? l : false;
      if(l<.95)S(X.soft,r.x+c,r.y,48*c,14*c,0,1,1,1,r.a*(1-l));
      if(l>.05)S(X.soft,r.x+c,r.y,26*c,7*c,0,1,1,1,.7*r.a*l);
    }
    R.flush(tZ,C,fogc);
    mesh.range(1,roadSpan);
    for (const kz of [0, 1]) { for (let j = 0; j < el.length; j += 2) { const i = el[j]; if (kd[i] > 4 !== !!kz) continue; const c = scOf(i), F = (kz ? KZ.k[kd[i]] : ZE.e[type[i] - 4]).f[sim.fr[i]], X0 = ax[i] + z[i] * SHX, oy = z[i] * SHY; if (F) shade(S, [F, X0, ay[i] - r0[i] + oy + 18 * c, Art.ZS * c, Art.ZS * c, sim.dro[i]], X0, oy, el[j + 1]); } R.flush(kz ? tF : tE, C, fogc); }
    // 巨尸、尸球、Boss：跟画的时候一样摆一遍骨头，投到地上
    for (const i of sim.el) if (type[i] === 9 && x[i] > -20) {
      const oy = z[i]*SHY, l = litAt(x[i]+z[i]*SHX, oy);
      if (l<.05) continue;
      BS = (...q) => shade(S,q,0,oy,l); big1(i); BS = null; R.flush(tE,C,fogc);
    }
    const bone = new Array(13);
    let groundY, light;
    const shadow = (r,x,y,w,h,a,red,green,blue,alpha,fog,flip,skew) => {
      bone[0]=r; bone[1]=x; bone[2]=y; bone[3]=w; bone[4]=h; bone[5]=a;
      bone[11]=flip; bone[12]=skew;
      shade(S,bone,0,groundY,light*alpha);
    };
    for (const p of brutes.poses.values()) {
      groundY=p.z*SHY; light=litAt(p.x+p.z*SHX,groundY);
      if (light>=.05) brutes.draw(p.id,shadow,1,flushBrute);
    }
  });
  if (X.sup.wreck) { const r = X.sup[sim.truck || sim.truckT > 0 && sim.truckT < 5 ? 'wreck' : 'wreckg'], k = .82 + .2 * nl; S(r, WK.x + WK.z * SHX, WK.z * SHY + r.h / 2 - 2, r.w, r.h, 0, k, k, k, 1, .05, true); R.flush(tZ, C, fogc); }        // 路边那辆抛锚的卡车
  {
    let cur;
    const to = t => { if (cur && t!==cur) R.flush(cur,C,fogc); cur=t; };
    for (const r of refs) {
      if (r.pose) { to(mesh); rigs.draw(mesh,r.pose); }
    }
    to(null); roadSpan.end=mesh.count;
  }
  const logs = sim.logs.filter(L => L.wait <= 0).sort((a, b) => b.z - a.z); let li = 0; const logs1 = zc => { while (li < logs.length && logs[li].z - .1 > zc) { const L = logs[li++]; drawLog(S, L); if (L.fire) for (let k = 0; k < 5; k++) { const [x, y] = sxy(L.x, L.y, L.z + (k / 4 - .5) * L.hl * 1.8), s = L.rest ? 1 - L.rest / 9 : 1; fire(k & 1 ? 'c' : 'a0', T * 12 + k * 7, x, y - 4, 22 * s, 35 * s, 1, k & 1, clamp(-L.vx / 700, -.5, .5)); } } };
  // 碎块跟丧尸一起按远近画
  // 地上的火：一排一排，低的一片打底，中间窜几条高的。站着的丧尸挡在前头，看得见人影
  const fires = () => { const o = [];
    const h = sim.boss?.hearth;
    if (h && h.fuel>=1 && !sim.boss.hide && h.spent<sim.boss.mhp*.07) {
      const scale = .5 + h.fuel/10;
      o.push({z:h.z, f:()=>{
        const [x,y] = sxy(h.x,0,h.z);
        for (let i=-1;i<=1;i++) fire('a0',T*11+i*3+6,x+i*23,y-2,36*scale,(i?42:58)*scale,1,i>0,.05*i,.06*h.z,1);
      }});
    }
    for (const P of sim.pools) { const e = Math.min(1, P.t * 3, (P.T - P.t) / 1.8), rows = 7; if (e <= 0) continue; const sd = P.x * 7 | 0;
      for (let r = 0; r < rows; r++) { const dz = ((r + .5) / rows * 2 - 1), z = P.z + dz * P.r / 170 * .94; if (z < 0 || z > 1) continue; const half = P.r * Math.sqrt(1 - dz * dz * .9), l = clamp((z * LANES) | 0, 0, LANES - 1); o.push({ z, f: () => { const n = Math.max(1, Math.round(half * 2 / 46)), put = (x, set, k, w, h, fl, dy = 0, lum = 1) => { if (x > 4) { const [X0, Y0] = sxy(x, Math.max(0, sim.topAt(l, x) - 32), z); const fade=P.damp ? sim.wetFire(P,x,z) : 1; fire(set, k, X0, Y0 - 2 + dy, w, h*fade, fade, fl, .07 * Math.sin(T * 1.3 + x), .06 * z, lum); } };
        for (let k = 0; k < n; k++) { const q = rnd(sd + r * 31 + k * 7), g = rnd(sd + r * 17 + k * 23 + 5), c = (k + .5) * 2 / n - 1, m = (.55 + .6 * g) * (1 - .45 * c * c); if (g < .3) continue; put(P.x + c * half + (q - .5) * 26, 'b', T * 10 + q * 20 + k * 6, 72 * (.6 + .5 * q) * e, 25 * m * e * (.94 + .1 * Math.sin(T * 6 + k + r)), k + r & 1, (g - .5) * 15, .82 + .2 * q); }
        for (let k = 0; k < 2; k++) { const q = rnd(sd + r * 13 + k * 57), u = rnd(sd + r * 5 + k * 91 + 3); if (q < .5) continue; put(P.x + (u * 2 - 1) * half * .78, k ? 'a0' : 'a1', T * 11 + u * 20, 32 * (.5 + .6 * q) * e, 54 * (.4 + .8 * q) * e * (.92 + .12 * Math.sin(T * 4.3 + u * 9)), q > .6, (u - .5) * 12, .88 + .16 * u); } } }); } }
    for (const s of sim.fslots) if (s.type === 'trench' && s.on > .05) for (let k = 0; k < 13; k++) { const z = (k + .5) / 13, q = rnd(k * 9 + 2); o.push({ z, f: () => { const [x, y] = sxy(s.x + (q - .5) * 12, 0, z); fire('b', T * 10 + q * 20, x, y - 2, 62 * s.on, 21 * s.on, 1, k & 1); if (q > .3) fire(k & 1 ? 'a0' : 'a1', T * 11 + q * 33, x + (q - .5) * 9, y - 1, 26 * s.on, (26 + 22 * q) * s.on, 1, q > .6); } }); }
    return o; };
  // 推土机、诱饵也按远近插进去。推土机还在门洞里的那截不画
  const things = [...(sim.phase==='night' && sim.armored?.t>=0?[{z:BP.z,f:()=>drawTrain(S,sim.armored,.95+.25*nl,false,C,fogc)}]:[]),...sim.doz.filter(d => !(d.wait > 0)).map(d => ({ z: d.z, f: () => { const r = X.sup.dozer, k = nl * .25 + .95, x0 = d.x - r.w / 2, c = clamp((2 - x0) / r.w), w = r.w * (1 - c); if (w < 2) return; const q = r[2] - r[0], y0 = d.z * SHY + r.h / 2 - 3 + .6 * Math.sin(T * 40); S([r[0] + q * c, r[1], r[2], r[3]], x0 + r.w * c + w / 2 + d.z * SHX, y0, w, r.h, 0, k, k, k, 1, .04 + .1 * d.z); } })), ...fires(), ...sim.lures.map(L => ({ z: L.z, f: () => { const r = X.sup.lure, q = 1.15 + .12 * Math.sin(L.t * 9); S(r, L.x + L.z * SHX, L.z * SHY + r.h / 2, r.w * 1.2, r.h * 1.2, Math.sin(L.t * 21) * .025, q, q, q, 1, .04); } }))].sort((a, b) => b.z - a.z); let ti = 0; const things1 = zc => { while (ti < things.length && things[ti].z > zc) things[ti++].f(); };
  // 跑来的点点（intro.js）：路上跑、绊一跤滚一圈、贴着墙面往上爬。转的时候绕身子中间转，不绕脚底
  { const r = sim.intro?.r;
    if (r) {
      const up = r.act === 'climb', dn = r.act === 'trip' && r.t > .62;
      const a = up ? -Math.PI / 2 : r.a, h = up ? 0 : r.act === 'leap' ? 15 * (1 + r.a / Math.PI * 2) : 15;
      const x=r.x+r.z*SHX+Math.sin(a)*h, y=r.y+r.z*SHY+h-Math.cos(a)*h;
      things.push({z:r.z,f:()=>{
        R.flush(tZ,C,fogc);
        const q=rigs.intro(mesh,r,x,y,a,dn);
        if (q) R.flush(mesh,C,fogc);
      }});
      things.sort((a,b)=>b.z-a.z);
    }
  }
  if (PourArt.on && ph !== 'lost') { PourArt.spit(sim, dt, part); PourArt.hills(things, sim, S, R, tZ, C, fogc, nl); things.sort((a, b) => b.z - a.z); }
  const gibs = [...bodies.gibs].sort((a, b) => b.z - a.z); let gi = 0; const gibs1 = zc => { while (gi < gibs.length && gibs[gi].z > zc) horde.gib(gibs[gi++]); };
  const puff = (p, u) => { const v = p.dirt ? lerp(.36, .54, u) * (p.lt || 1) : p.d ? lerp(.34, .62, u) * (p.lt || 1) : .8, g = p.gas; S(X.smoke[p.f], p.x, p.y, p.s, p.s * (p.sq || 1), p.sq ? 0 : p.t * .3 + p.f, p.wet ? v * .88 : p.hd ? .3 : p.gore ? .15 : p.red ? lerp(.7, .5, u) : g ? v * .8 : v, p.wet ? v * .97 : p.gore ? .045 : p.red ? lerp(.17, .13, u) : v * (g ? 1 : p.dirt ? .84 : .96), p.wet ? v * 1.02 : p.gore ? .035 : p.red ? lerp(.14, .12, u) : g ? v * .45 : v * (p.dirt ? .68 : .92), p.a * (1 - u) * Math.min(1, p.t * 14), 0, false, 0, p.dirt || p.red ? 30 : 0); }, BF = [];
  // 一粒粒的：血点、土块、扬尘、弹道
  const dot = p => { const u = p.t / p.life; if (p.k === 'frost') {
    const a=clamp((1-u)*4);
    if (p.earth) S(X.clod,p.x,p.y,p.s,p.s,p.r,1,1,1,a);
    else {
      S(X.px,p.x,p.y,p.s,p.s*.57,p.r,.46,.69,.83,.82*a);
      S(X.px,p.x-.26,p.y+.44,p.s*.84,.78,p.r,.89,.97,1,a,0,false,0,20);
    }
  } else if (p.k === 'bl') { const l = Math.min(3, 1 + Math.hypot(p.vx, p.vy) / 160); S(X.dot, p.x, p.y, p.s * l, p.s, Math.atan2(p.vy, p.vx), .13, .024, .018, clamp((1 - u) * 3) * .9); } else if (p.k === 'wd') { const l = Math.min(3.2, 1 + Math.hypot(p.vx, p.vy) / 120), v = .5 + .22 * nl; S(X.dot, p.x, p.y, p.s * l, p.s, Math.atan2(p.vy, p.vx), v * .84, v * .96, v, clamp((1 - u) * 3) * .72); } else if (p.k === 'vp') { const L = Math.hypot(p.x1 - p.x, p.y1 - p.y), v = .62 + .3 * nl; S(X.trail, (p.x + p.x1) / 2 + p.vx * p.t, (p.y + p.y1) / 2, L, p.w * (2.4 + 5 * u), p.a, v, v, v * 1.03, p.b * (1 - u) ** 1.4); } else if (p.k === 'hit') { const w = p.s * (.45 + .6 * Math.sqrt(u)); S(X.burst[p.f], p.x, p.y, w, w * p.q, p.a, 1, 1, 1, clamp((1 - u) * 2.2)); } else if (p.k === 'jt') { const w = p.s * (.35 + .75 * Math.sqrt(u)), o = w * .44; S(X.spray[p.f], p.x + Math.cos(p.a) * o, p.y + Math.sin(p.a) * o, w, w * .333 * p.q, p.a, 1, 1, 1, clamp((1 - u) * 2)); } else if (p.k === 'du') { const e = 1 - (1 - u) ** 2.4, w = p.s * (.6 + .55 * e) * p.q, h = p.h * (.3 + .8 * e), v = 1.42, q = Math.max(1 - nl, p.dk < .3 ? 1 : .8 * game.lum) * (1 - u); if (q > .05) S(X.shadow, p.x + h * .42, p.y + h * .07, h * 1.25, w * .42, .16, 1, 1, 1, .8 * q); S(X.dust[p.f], p.x - Math.sin(p.r) * h * .31, p.y + Math.cos(p.r) * h * .31, w, h, p.r, v, v, v, clamp((1 - u) * 1.8), 0, p.fl < 0, 0, 30); } else if (p.k === 'pop') { const w = p.s * (.42 + .75 * Math.sqrt(u)); S(X.pop[p.f], p.x, p.y, w, w * p.q, p.r, 1, 1, 1, clamp((1 - u) * 1.6)); } else if (p.k === 'bh') { const v = Math.hypot(p.vx, p.vy), l = Math.min(4.2 - Math.max(0, p.s - 1.6) * 1.1, 1.15 + v / 105), z = p.s * (1 - .45 * u); S(X.dot, p.x, p.y, z * l, z / Math.sqrt(l) * 1.25, Math.atan2(p.vy, p.vx), .14 + .10 * p.c, .026 + .02 * p.c, .026, clamp((1 - u) * 2.6)); } else if (p.k === 'gr') S(X.dot, p.x, p.y, p.s * 1.4, p.s, Math.atan2(p.vy, p.vx), .55, .74, .16, clamp((1 - u) * 3)); else if (p.k === 'tr') { const dx = p.x1 - p.x, dy = p.y1 - p.y, L = Math.hypot(dx, dy); if (p.s) S(X.tracer, (p.x + p.x1) / 2, (p.y + p.y1) / 2, L, p.s, Math.atan2(dy, dx), 1, .82, .46, .75); else { const h1 = Math.min(L * (p.trace?.stop ?? 1), L * (u * 1.1 + .22)), l = Math.min(h1, p.len), v = .8 + .5 * nl; if (p.tip?.x!=null) traceLine(p,h1/L,l,(x,y,d,a)=>S(X.trail,x,y,d,p.w*1.7,a,v,v,v,.3*p.b)); else S(X.trail, p.x + Math.cos(p.a) * (h1 - l / 2), p.y + Math.sin(p.a) * (h1 - l / 2), l, p.w * 1.7, p.a, v, v, v, .3 * p.b); } } else if (p.k === 'wa') { const l = Math.min(4, 1 + Math.hypot(p.vx, p.vy) / 130); S(X.dot, p.x, p.y, p.s * l, p.s, Math.atan2(p.vy, p.vx), .62, .76, .9, .5 * clamp((1 - u) * 3)); } else if (p.k === 'bn') { const q = sim.phase === 'night' ? .75 : 1; S(X.shard[p.f], p.x, p.y, p.s * 1.25, p.s, p.r, q, q, q, clamp((1 - u) * 4)); } else if (p.k === 'cl') S(X.clod, p.x, p.y, p.s, p.s, p.r, 1, 1, 1, clamp((1 - u) * 4)); else if (p.k === 'ch') S(X.chip, p.x, p.y, p.s * 1.7, p.s * .5, p.r, 1, 1, 1, clamp((1 - u) * 4)); else if (p.k === 'sp') S(X.splat[p.f], p.x, p.y, p.s * (1 + u), p.s * (1 + u), p.f, 1, 1, 1, (1 - u) * .85); else if (p.k === 'fe') S(X.feather, p.x, p.y, p.s, p.s * .36, p.r, 1, 1, 1, clamp((1 - u) * 3)); else if (p.k === 'cs') S(X.casing, p.x, p.y, 2.8 * (p.s || 1), 1.2 * (p.s || 1), p.r); else if (p.k === 'ash') S(X.dot, p.x, p.y, p.s, p.s, 0, .16, .14, .14, (1 - u) * .8); };
  // 前头的尸堆挡掉多少：s 是这团多大，1 全露着
  const giants = sim.el.filter(i => i < n && type[i] > 8 && !dead[i]), vis = (X0, Y0, zq, s, hd = 8) => { if (zq == null || !behindN) return 1; let m = -1e9; for (let l = 0, e = Math.min(LANES, zq * LANES - .6); l < e; l++) { const w = (l + .5) / LANES, t = sim.topAt(l, X0 - w * SHX); if (t > 12 && w * SHY + t + hd > m) m = w * SHY + t + hd; } for (const i of giants) if (z[i] < zq - .04) { const X = sim.sx(i), w = (type[i] === 9 ? 40 : 58 * sim.scOf(i)) * sim.gk(), h = z[i] * SHY + y[i] + (type[i] === 9 ? 40 : sim.tall(i) * .92); if (Math.abs(X0 - X) < w && h > m) m = h; } return m < 0 ? 1 : clamp((Y0 + s * .5 - m) / s); }, behindN = n;
  // 爆炸的火：地上炸的，火本身画在它那一排，站在前头的挡得住；发光层里只补一层淡的。空中炸的整团都在发光层
  const flameOf = p => { const u = p.t / p.life; if (p.k === 'fb') { const L = X.bl[p.a > 3 ? 'fire1' : 'fire0'], q = u * (L.length - 1.01), i = q | 0, s = p.s * 1.7; return [L[i], L[i + 1], q - i, p.x, p.y + u * 14, s, p.a * .12 - .36, 1.15 * Math.min(1, (1 - u) * 3), p.a % 1 > .5]; } if (!p.fire) return null; const L = X.bl[p.n.replace('smoke', 'fire')], [, , f] = X.bl.at(p.n, u, BF), i = X.bl[p.n].indexOf(BF[0]); return i < L.length ? [L[i], L[i + 1], f, p.x, p.y, p.s, p.r, p.fire, p.fl] : null; };
  // 一排特效：离得远的灰先画，再是烟团和土柱（另一张图，两格之间渐变），土块、血点最后压在上头
  const dots = L => { let big = 0; for (const p of L) { if (p.k === 'bf' || p.k === 'fb') big++; else if (p.bk) puff(p, p.t / p.life); }
    if (big) { R.flush(tZ, C, fogc); for (const p of L) if (p.k === 'bf') { const u = p.t / p.life, [a, b, q] = X.bl.at(p.n, u, BF), h = p.s * X.bl[p.n].r, y0 = p.up ? p.y + h * .465 : p.y, [cr, cg, cb] = p.red ? N3(RED, PALE, sstep(.15, .9, u)) : p.c || W1, al = p.a * Math.min(1, (1 - u) * 5, p.red ? p.t * 4 : 1) * (p.red ? 1 - .5 * u : 1); S(a, p.x, y0, p.s, h, p.r, cr, cg, cb, al * (1 - q), 0, p.fl, 0, 30); S(b, p.x, y0, p.s, h, p.r, cr, cg, cb, al * q, 0, p.fl, 0, 30); }
      for (const p of L) if (p.k === 'bf' || p.k === 'fb') { const f = flameOf(p); if (!f) continue; p.v = p.z == null ? 1 : .42 * vis(f[3], f[4], p.z, f[5] * .7) ** 2; if (p.z != null) for (const [g, k] of [[f[0], 1 - f[2]], [f[1], f[2]]]) if (g && k * f[7] > .02) S(g, f[3], f[4], f[5], f[5], f[6], 1.7, 1.45, 1.2, Math.min(1, f[7] * k * 1.15), 0, f[8], 0, 20); }
      R.flush(tX, C, fogc); }
    for (const p of L) if (p.k === 'sm') { if (!p.bk) puff(p, p.t / p.life); } else if (p.k !== 'bf' && p.k !== 'fb') dot(p); };
  const p0 = [], pb = []; for (const p of ps) if (p.part) continue; else if (p.z == null) p0.push(p); else { const b = clamp(((1.46 - p.z) * 66) | 0, 0, NB - 1); (pb[b] ||= []).push(p); }
  // 从远到近一排一排画：路上的东西、丧尸、这一排的特效
  for (let b = 0, q = 0; b < NB; b++) { const e = bk[b], zc = 1.46 - (b + 1) / 66; field(zc); logs1(zc); gibs1(zc); things1(zc); if (men && !horde.run) while (q < e) { q = men.run(q, e, behind, one); if (q < e) one(ordz[q++]); } else for (; q < e; q++) { const i = ordz[q]; if (!sim.tp[i] && !(behind && x[i] < -WD && y[i] < H + 6)) one(i); } if (pb[b]) dots(pb[b]); } field(-1); logs1(-9); gibs1(-9); things1(-9);
  // 挨过打的高级丧尸，头上一条血
  for (const i of bars) { const ty = type[i], u = sim.hp[i] / sim.mhp[i], w = ty > 9 ? 100 * sim.scOf(i) ** 1.5 : ty === 9 ? 44 : 22, h = ty > 8 ? 4 : 2.6, X0 = ax[i] + z[i] * SHX, Y0 = ay[i] + z[i] * SHY + (ty > 9 ? sim.tall(i) + 26 : ty === 9 ? 48 : 40 * scOf(i) / 1.2); S(X.px, X0, Y0, w + 1.6, h + 1.6, 0, .05, .04, .035, .85); S(X.px, X0 - w * (1 - u) / 2, Y0, w * u, h, 0, 1.15, .24, .15, 1); }
  if (sim.hoseT > 0) { const z = sim.hoseZ, [x0, y0] = sxy(0, H - 2, z), x1 = x0 + 46, y1 = z * SHY + 14, a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); for (const [w, k] of [[16, .32], [8, .6]]) S(X.soft, (x0 + x1) / 2, (y0 + y1) / 2, l * 1.3, w * (1 + .15 * Math.sin(T * 60)), a, .74, .86, .98, k); S(X.soft, x1 + 14, y1 + 6, 110, 46, 0, .8, .88, .96, .5); const r = X.sup.hose; S(r, x0 - 12, y0 + 16, r.w, r.h, -.5, 1.1, 1.1, 1.1); }
  // 天上飞的支援
  drawPlanes(sim, S, X, X.hub, T);
  // 屠夫手里抓着的、扔在半空的、秃鹫王空投的
for (let k = 0; k < tossed.length; k += 4) S(tossed[k], tossed[k + 1], tossed[k + 2], Art.ZS * 1.1, Art.ZS * 1.1, 1.2 + tossed[k + 3], 1.1, 1.05, 1.05);
  if (MAPID==='dam') drawDamFoes(sim,S,X,brutes,T,snd);
  else if (MAPID==='port') drawPort(sim,S,X,brutes,T);
  else if (ZB3) drawMill(sim,S,X,brutes,T,KZ.k[15].lights);
  for (const h of sim.hurl) {
    const x=h.x+h.z*SHX,y=h.y+h.z*SHY;
    if (h.line && !h.st) {
      // 缆上的点是两手之间。末段翻过墙沿，才把重心提到缆上。
      const q=h.line, u=h.t/h.T, f=Art.ANIM.climb[0]+(h.t*11|0)%Art.ANIM.climb[1];
      const j=bodies.pose[f], grip=1-sstep(.83,1,u);
      const a=.55-Math.atan2(q.top-q.y-4*q.sag*(1-2*u),q.x+6);
      const dx=(j[10]+j[14])*.5*grip, dy=((j[11]+j[15])*.5-18)*grip;
      S(Z.n[h.v][f],x-dx*Math.cos(a)+dy*Math.sin(a),y-dx*Math.sin(a)-dy*Math.cos(a),Art.ZS,Art.ZS,a);
    } else S(Z.n[h.v][Art.ANIM.tumble[0]+((h.t*9|0)&3)],x,y,Art.ZS*1.1,Art.ZS*1.1,h.t*7,1.1,1.05,1.05);
  }
  // 喷过来的酸液
  for (const A of sim.acid) for (let k = 0; k < 5; k++) { const u = clamp((A.t - k * .025) / A.T), X0 = lerp(A.x0 + A.z0 * SHX, A.x1 + A.z1 * SHX, u), Y0 = lerp(A.y0 + A.z0 * SHY, A.y1 + A.z1 * SHY, u) + 4 * 70 * u * (1 - u), s = 9 - k * 1.3; S(X.dot, X0, Y0, s, s, 0, .62, .8, .16, .95 - k * .12); }
  const fly = []; if (sim.rocks?.length) { R.flush(tZ, C, fogc); brutes.rocks(sim.rocks,S,sim.gk()); R.flush(tB2, C, fogc); }
  for (const s of sim.shells) if (s.t >= 0) { const u = s.t / s.T, bx = lerp(s.x0, s.x1, u), by = sim.shellY(s, u), bz = lerp(s.z0, s.z1, u), u2 = u + .02, a = Math.atan2(sim.shellY(s, u2) - by + (s.z1 - s.z0) * .02 * SHY, (s.x1 - s.x0) * .02 + (s.z1 - s.z0) * .02 * SHX), [g, w, h] = shellArt(X, s);
    let sx=bx+bz*SHX, sy=by+bz*SHY;
    const start=rigs.shell(s,sx,sy);
    if (start) [sx,sy]=start;
    if (isStick(s) && (s.g==='molotov'||s.g==='m67')) {
      R.flush(tZ,C,fogc);
      rigs.debris(mesh,flight(s,sx,sy));
      R.flush(mesh,C,fogc);
      continue;
    }
    if (isStick(s)) { const r = -s.t * 13; if (s.fx.W > .5) for (const d of [-3, 3]) S(g, sx - Math.sin(r) * d, sy + Math.cos(r) * d, w, h, r); S(g, sx, sy, w, h, r); } else { S(g, sx, sy, w, h, a, 1.2, 1.2, 1.2); if (s.rocket) fly.push(sx, sy, a, s.rocket === 2 ? 1 : .55); } }
  for (const c of chutes) if (c.t > .4) { const [x, y] = chuteAt(c), k = Math.min(1, (c.t - .4) * 2.4), v = .82; S(X.chute, x, y + 14 * k, 27 * k, 29 * k, .09 * Math.sin(c.t * 1.1 + c.p), v, v, v * .94, 1 - sstep(c.T + 1.6, c.T + GONE, c.t)); }
  // 天上飞的。秃鹫爪子底下吊着一只
  for (const b of sim.birds) if (b.v && b.st < 8 && b.load >= 0) S(Z.n[b.load][Art.ANIM.tumble[0] + ((b.t * 3 | 0) & 3)], b.x + b.z * SHX - 2 * b.dir, b.y + b.z * SHY - 27, Art.ZS * 1.05, Art.ZS * 1.05, .3 * Math.sin(b.t * 2.4), .95, .95, 1);
  for (const b of sim.birds) if (b.gas) { const q = KZ.float[(b.t * .8 | 0) & 1], t = q.t, dn = b.st === 8, a = dn ? b.a * b.t * .4 : .1 * Math.sin(b.t * .9 + b.a), k = 1.12 * (1 + .03 * Math.sin(b.t * 2.1)), w = t[6] * 44 * k, h = t[7] * 56 * k, L = 1.05 + Math.max(0, b.hit) * .5; S(t, b.x + b.z * SHX, b.y + b.z * SHY, w, h, a, L, L, L); }
  R.flush(tZ, C, fogc); for (const b of sim.birds) if (!b.gas && (b.st !== 3 || b.king)) bird(b); R.flush(gearArt.t, C, fogc);
  for (const b of kings) brutes.draw(b, S, 1.3+nl*.35+Math.max(0,b.hit)*.4, flushBrute);
  R.flush(tZ, C, fogc); S([0, 0, 1, 1], ...scene.box('fore')); R.flush(ST.fore, C, fogc); if (cam.bottom < -128) { const [x, y, w, h] = scene.box('fore'); S([1, 0, 0, 1], x - 260, y - 74, w, h, 0, .62, .62, .62); S([0, 0, 1, 1], x + 190, y - 150, w, h, 0, .34, .34, .34); R.flush(ST.fore, C, fogc); }
  if (PourArt.on) { PourArt.stream(S, X, sim, T); R.flush(tZ, C, fogc); }
  dots(p0);
  // ===== 拎在手里的那只 =====
  if (game.lift) held(game.lift, dt, C, fogc);
  // ===== 自己发光的 =====
  R.begin('em'); const E = (r, xx, yy, w, h, a, c, k, fl2) => S(r, xx, yy, w, h, a, c[0] * k, c[1] * k, c[2] * k, 1, 0, fl2);
  { const hh = [X.haze[0] + .001, X.haze[1] + .0006, X.haze[2] - .001, X.haze[3]], hc = N3(N3([.018, .045, .042], [.055, .017, .014], Sky.sky), [.085, .052, .024], dayl).map(v => v * (1 - .9 * Math.max(Sky.cover, dayl * (1 - Sky.sea[2])))); scene.vis = (x, y, s) => vis(x, y, 1.1, s, 26); scene.glowFar(C, fogc, nl, X, tZ, T); E(hh, cam.left + cam.vw / 2, 238, cam.vw + 160, 130, 0, hc, 1); E([hh[0], hh[3], hh[2], hh[1]], cam.left + cam.vw / 2, 303 + 58, cam.vw + 160, 116, 0, hc, 1); R.flush(tZ, C, fogc); scene.glow(C, fogc, H, nl, X, tZ, T); R.add(0); for (const i of giants) if (!BS) { BS = (r, a, b, w, h, t) => S(r, a, b, w, h, t, 0, 0, 0, 1); big1(i); BS = null; R.flush(texOf(i), C, fogc); } for (const t of new Set(mask.map(q => q[0].t))) { for (const q of mask) if (q[0].t === t) S(...q); R.flush(t, C, fogc); } mesh.range(2,wallSpan); R.add(1); }
  const wrm = [1, .66, .32]; for (const zz of LAN) { const lx = -8 + zz * SHX, ly = H + 32 + zz * SHY; E(X.glow, lx, ly, 46, 46, 0, wrm, .5 * nl); E(X.soft, lx, ly, 5, 7.5, 0, [1, .85, .55], .95 * nl); }
  for (const q of lam) { q.lw = q.r * (2.1 + 1.5 * q.hot); q.bk = q.lk * (1 + .8 * q.hot); const c = Math.cos(q.a), v = Math.sin(q.a), g = 110 * q.sc + 90 * q.hot; E(X.beam, q.X + c * (q.d / 2 + 14), q.Y + v * (q.d / 2 + 14), q.d + 60, q.lw, q.a, [1, .93, .74], .13 * q.bk); E(X.glow, q.X + c * 14, q.Y + v * 14, g, g, 0, [1, .93, .76], .8 * q.bk); if (q.hot > 0) E(X.pool, q.x, q.y, q.lw * 1.3, q.lw * 1.05, 0, [1, .95, .82], .07 * q.hot * q.lk); }
  // 爆破者身上的红灯，越近闪得越急；吐雾者一路往外冒白气
  for (let i = 0; i < n; i++) { const k = kd[i]; if (k !== 6 && k !== 9 || dead[i] || x[i] < -10) continue; const X0 = ax[i] + z[i] * SHX, Y0 = ay[i] + z[i] * SHY; if (k === 6) { const P = clamp(x[i] / 700, .16, 1.1); if ((T + id[i] * .37) % P < P * .4) { const v = vis(X0, Y0 + 9, z[i], 10); E(X.glow, X0 - 5, Y0 + 9, 34, 34, 0, [1, .12, .06], .9 * v); E(X.soft, X0 - 5, Y0 + 9, 3.4, 3.4, 0, [1, .5, .4], 1.6 * v); } } else if (Math.random() < dt * 5) part({ z: z[i], k: 'sm', x: X0 - 12, y: Y0 + 14, vx: rr(-22, -6), vy: rr(2, 14), life: rr(1, 1.9), s: rr(9, 15), gr: 14, a: .22, f: i & 3 }); }
  // 火边上的一圈亮：火苗本身跟丧尸一起画了，这儿只补一层很淡的光晕
  for (let b = 0; b < bin.length; b++) if (bin[b] > 0) E(X.glow, b % 48 * 60 - 10, (b / 48 | 0) * 50 + 40, 150, 130, 0, [1, .4, .1], Math.min(.06, .015 + bin[b] * .007)); for (const P of sim.pools) { const [x, y] = sxy(P.x, 26, P.z); E(X.glow, x, y, P.r * 3.4, P.r * 2.2, 0, [1, .42, .12], .13 * vis(x, y, P.z, 70) * Math.min(1, P.t * 4, (P.T - P.t) / 1.6)); }
  for (let i = 0; i < fly.length; i += 4) { const c = Math.cos(fly[i + 2]), q = Math.sin(fly[i + 2]), k = fly[i + 3], l = (52 + 14 * Math.random()) * k; E(X.tracer, fly[i] - c * (22 * k + l * .42), fly[i + 1] - q * (22 * k + l * .42), l, 11 * k, fly[i + 2], [1, .74, .38], 1.2); E(X.glow, fly[i] - c * 24 * k, fly[i + 1] - q * 24 * k, 74 * k, 74 * k, 0, [1, .56, .22], .8); }
  if (PourArt.on) PourArt.em(E, X, sim, T);
  if (MAPID==='mill') castLight(brutes,(x,y,w,h,k)=>E(X.glow,x,y,w,h,0,[1,.27,.028],k),null,part,T);
  for (const c of chutes) if (c.t > 0) { const [x, y] = chuteAt(c), b = burnK(c), k = b * flick(c, b, T), g = 170 * (.45 + .55 * k), cl = N3([1, .46, .16], [1, .93, .74], Math.sqrt(b)), e = 1 - sstep(c.T + 1, c.T + 3.4, c.t); if (k > .004) { E(X.glow, x, y, g, g, 0, cl, .95 * k); E(X.soft, x, y, 5 + 6 * k, 5 + 6 * k, 0, N3([1, .6, .3], [1, 1, .95], b), 1.6 * Math.sqrt(k)); } if (e > 0 && b < .5) E(X.soft, x, y, 4, 4, 0, [1, .3, .1], .9 * e * (1 - b)); }
  for (const p of ps) { if (p.z != null && TINY.has(p.k) && vis(p.x, p.y, p.z, 10) < .5) continue; const u = p.t / p.life; if (p.k === 'tr') { if (!p.w) continue; const d = Math.hypot(p.x1 - p.x, p.y1 - p.y), f = Math.min(u,p.trace?.stop ?? 1), len = Math.min(d*f, p.len);
    if (!len) continue;
    if (p.tip?.x!=null) {
      const b=p.b ?? 1, c=p.c;
      traceLine(p,f,len,(x,y,d,a)=>E(X.trail,x,y,d,p.w*(c?2.4:1.7),a,c || [.8,.82,.84],(c?.42:.13)*b));
      if (c) traceLine(p,f,len*.34,(x,y,d,a)=>E(X.trail,x,y,d,p.w*1.2,a,[c[0],c[1]*.5+.45,c[2]*.5+.4],.55*b));
      continue;
    }
    const X1 = lerp(p.x,p.x1,f), Y1 = lerp(p.y,p.y1,f) + (p.arc || 0)*4*f*(1-f);
    const angle = Math.atan2(p.y1-p.y + (p.arc || 0)*4*(1-2*f+len/d), p.x1-p.x);
    const cx = Math.cos(angle), cy = Math.sin(angle), b = p.b ?? 1, c = p.c, m = len * .34; if (!c) E(X.trail, X1 - cx * len / 2, Y1 - cy * len / 2, len, p.w * 1.7, angle, [.8, .82, .84], .13 * b); else { E(X.trail, X1 - cx * len / 2, Y1 - cy * len / 2, len, p.w * 2.4, angle, c, .42 * b); E(X.trail, X1 - cx * m / 2, Y1 - cy * m / 2, m, p.w * 1.2, angle, [c[0], c[1] * .5 + .45, c[2] * .5 + .4], .55 * b); } } else if (p.k === 'hit') { const w = p.s * (.45 + .6 * Math.sqrt(u)); if (nl > .02) E(X.burst[p.f], p.x, p.y, w, w * p.q, p.a, BLG, (1 - u) * nl * p.dk); } else if (p.k === 'jt') { const w = p.s * (.35 + .75 * Math.sqrt(u)), o = w * .44; if (nl > .02) E(X.spray[p.f], p.x + Math.cos(p.a) * o, p.y + Math.sin(p.a) * o, w, w * .333 * p.q, p.a, BLG, (1 - u) * nl * p.dk); } else if (p.k === 'du') { const e = 1 - (1 - u) ** 2.4, w = p.s * (.6 + .55 * e) * p.q, h = p.h * (.3 + .8 * e); if (nl > .02) E(X.dust[p.f], p.x - Math.sin(p.r) * h * .31, p.y + Math.cos(p.r) * h * .31, w, h, p.r, [.2, .18, .15], (1 - u) * nl * p.dk, p.fl < 0); } else if (p.k === 'pop') { const w = p.s * (.42 + .75 * Math.sqrt(u)), q = (1 - u) * nl; E(X.pop[p.f], p.x, p.y, w, w * p.q, p.r, [.3, .06, .05], q); } else if (p.k === 'bh') { const v = Math.hypot(p.vx, p.vy), l = Math.min(4.2 - Math.max(0, p.s - 1.6) * 1.1, 1.15 + v / 105), z = p.s * (1 - .45 * u); E(X.dot, p.x, p.y, z * l, z / Math.sqrt(l) * 1.25, Math.atan2(p.vy, p.vx), BLG, clamp(1.15 - u * 1.5) * nl * .3); } else if (p.k === 'hs') { const a = clamp(1 - u * 1.25) ** 1.3, w = p.s * (.8 + .5 * Math.sqrt(u)), l = p.s * (.8 + .8 * Math.sqrt(u)); E(X.star[p.f], p.x, p.y, w, w * p.q, p.r, [1, .86, .62], 1.3 * a); if (p.sl) { const e = p.a + (p.d > 0 ? 0 : Math.PI), m = l * p.sl; E(X.tracer, p.x + Math.cos(e) * m * .16, p.y + Math.sin(e) * m * .16, m, 4.2 * (1 - u * .6), e, [1, .5, .26], .62 * a); } } else if (p.k === 'mz') { const w = 44 * p.s, a = p.tip?.a ?? p.a; const o = p.o || 0; E(X.muzzle[p.f], (p.tip?.x ?? p.x) + Math.cos(a) * w * .4 - Math.sin(a) * o, (p.tip?.y ?? p.y) + Math.sin(a) * w * .4 + Math.cos(a) * o, w, w * .62, a, [1, .9, .7], 1.1 * (1 - u * .5)); } else if (p.k === 'em') E(X.dot, p.x, p.y, p.s, p.s, 0, p.c || [1, .6 - .3 * u, .2], 1 - u); else if (p.k === 'jet') { const c = u < .12 ? [.8, .85, 1] : N3([1, .82, .5], [1, .5, .16], sstep(.12, .8, u)); if (u > .05 && u < .5) E(X.fireball[clamp((u * 5) | 0, 0, 5)], p.x, p.y, p.s * lerp(2.8, 1.5, u * 2), p.s * lerp(1.05, 1.3, u * 2), Math.atan2(p.vy, p.vx), c, .5 * (1 - u * 1.9) * Math.min(1, (u - .05) * 7), p.f & 1); if (u > .25 && p.a > 2.6) E(X.flame[(p.f + p.t * 14 | 0) & 7], p.x, p.y + p.s * .3, p.s * .7, p.s * 1.1, (p.a - Math.PI) * .16, [1, .9, .8], .62 * Math.min(1, (u - .25) * 5) * (1 - u), p.f & 1); } }
  for (const s of sim.slots) if (s.G?.kind === 'fire' && s.on) { const tip=rigs.nozzle(s),aim=tip?.angle??s.aim,M=tip||sim.muzzle(s),[mx,my]=tip?[tip.x,tip.y]:sxy(M.x,M.y,M.z), l = clamp((s.range || 200) * .5, 80, 270), n = 16; for (let k = 0; k < n; k++) { const q = (k + (T * 11) % 1) / n, a = aim + Math.sin(T * 19 + k * 1.9 + s.i) * .05 * q, h = 5 + 9 * q + 26 * q * q; E(X.soft, mx + Math.cos(a) * l * q, my + Math.sin(a) * l * q - (s.sag || 0) * l * .7 * q * q + 3 * Math.sin(T * 27 + k * 2.3) * q, l * .13 + h * 1.1, h * 1.3, a - (s.sag || 0) * q, N3([1, .86, .5], [1, .42, .1], Math.sqrt(q)), .66 * (1 - q * q) * Math.min(1, .5 + q * 6)); } }
  for (const s of sim.slots) if (s.G?.kind === 'hmg' && s.g !== 'vickers' && s.heat > .45) { const tip=rigs.nozzle(s), M=tip||sim.muzzle(s), [mx,my]=tip?[tip.x,tip.y]:sxy(M.x,M.y,M.z); E(X.soft, mx - Math.cos(tip?.angle??s.aim) * 10, my - Math.sin(tip?.angle??s.aim) * 10, 25, 5, tip?.angle??s.aim, [1, .3, .1], 1.3 * (s.heat - .45)); }
  if(reach('port'))FX.weaponLight(E,X,ps,nl,rigs);
  // 远方的火光先到，落弹时拖出炽热的长尾。直接使用模拟炮弹的弧线。
  for (const s of sim.shells) if (s.c==='barrage' && !s.rocket && s.t>0 && s.big>=1) {
    const u=s.t/s.T,v=Math.max(0,u-(s.big>=4?.23:.115));
    const x=lerp(s.x0,s.x1,u)+s.z1*SHX,y=sim.shellY(s,u)+s.z1*SHY;
    const dx=(s.x1-s.x0)*(u-v),dy=y-sim.shellY(s,v)-s.z1*SHY;
    const a=Math.atan2(dy,dx), len=Math.hypot(dx,dy);
    E(X.trail,x-dx/2,y-dy/2,len,6*s.big,a,[1,.37,.09],.9);
    E(X.trail,x-dx/4,y-dy/4,len/2,2*s.big,a,[1,.87,.52],1.6);
    E(X.glow,x,y,27*s.big,27*s.big,0,[1,.48,.16],1.28);
  }
  for (const q of flares) E(X.glow, q.x, q.y + 6, 60, 60, 0, [1, .2, .14], (.5 + .4 * nl + .15 * Math.sin(T * 40 + q.x)) * (q.k || 0) * vis(q.x, q.y + 6, q.z0, 40));
  if (ph === 'dawn') { const k = sstep(.2, 2.6, sim.pt); E(X.glow, cam.left + cam.vw * .9, Art.HOR + 8, 1500 * k, 900 * k, 0, [1, .6, .3], .5 * k * (1 - .4 * sstep(4, 6.5, sim.pt))); }
  R.flush(tZ, C, fogc);
  for (const p of ps) if (p.k === 'fb' || p.k === 'bf' && p.fire) { const f = flameOf(p), v = p.v ?? 1; if (!f || v < .02) continue; for (const [g, k] of [[f[0], 1 - f[2]], [f[1], f[2]]]) if (g) E(g, f[3], f[4], f[5], f[5], f[6], [1, .92, .8], f[7] * k * v, f[8]); }
  R.flush(tX, C, fogc);
  // ===== 灯 =====
  R.begin('li'); const A = (xx, yy, r1, c, k, sq = 1, q = X.glow) => E(q, xx, yy, r1 * 2, r1 * 2 * sq, 0, c, k);
  A(28, H + 440, 104, wrm, 1.25 * nl); A(-40, H + 130, 330, [1, .74, .46], .5 * nl); for (const zz of LAN) A(-24 + zz * SHX, H + 30 + zz * SHY, 170, wrm, 1.0 * nl); A(-140, H - 40, 240, wrm, .5 * nl); A(20, H + 200, 150, wrm, .6 * nl); for (const q of sim.slots) if (q.row === 'tower' && q.r) { A(q.x + 118, H + 330, 120, wrm, .5 * nl); break; } A(-190, H + 60, 260, wrm, .8 * nl); A(-250, H + 150, 230, wrm, .7 * nl); scene.lights(A, nl, T, X.soft);
  for (const q of lam) { const lk = q.lk, bk = q.bk; S(X.beam, q.X + Math.cos(q.a) * (q.d / 2 + 14), q.Y + Math.sin(q.a) * (q.d / 2 + 14), q.d + 60, q.lw, q.a, .34 * bk, .32 * bk, .26 * bk, 1, 0, false, 0, 10 + q.a + Math.PI); const lr = q.r * (1.12 + .7 * q.hot), bst = 1.45 + .55 * q.hot; S(X.pool, q.x, q.y, lr * 2.3, lr * 1.9, q.a * .3, bst * lk, .94 * bst * lk, .78 * bst * lk, 1, 0, false, 0, 10 + q.a + Math.PI); A(q.x, q.y, lr * 2.4, [1, .9, .7], .3 * lk); }
  for (let b = 0; b < bin.length; b++) if (bin[b] > 0) { const bx = b % 48, by = (b / 48) | 0, k = Math.min(.16, .07 + bin[b] * .01) * (.86 + .14 * Math.sin(T * 9 + b)); A(bx * 60 - 10, by * 50 + 44, 130, [1, .42, .13], k); }
  for (const L of logs) if (L.fire) { const [a, b] = sxy(L.x, L.y, L.z); A(a, b + 12, 150, [1, .46, .14], L.rest ? 1 - L.rest / 8 : 1.1); }
  for (const s of sim.fslots) if (s.type === 'trench' && s.on > .05) for (const zz of [.1, .5, .9]) A(s.x + zz * SHX, zz * SHY + 22, 130, [1, .46, .14], 1.1 * s.on);
  // 枪口、爆炸那一下，照在真的面上（gl.js 的 LITE）
  const lt = litUp(H);
  for (const P of sim.pools) { const [x, y] = sxy(P.x, 14, P.z); A(x, y + 30, P.r * 2.5, [1, .42, .13], .62 * Math.min(1, P.t * 4, (P.T - P.t) / 1.6) * (.92 + .08 * Math.sin(T * 9 + P.x)), .75); } for (let i = 0; i < fly.length; i += 4) A(fly[i], fly[i + 1], 190 * fly[i + 3], [1, .6, .28], .9);
  if (PourArt.on) PourArt.li(A, sim, T);
  if (MAPID==='mill') castLight(brutes,null,A);
  for (const c of chutes) if (c.t > 0) { const b = burnK(c); if (b > .004) { const [x, y] = chuteAt(c); A(x, y - 250, 760, N3([1, .6, .3], [1, .93, .76], Math.sqrt(b)), .82 * b * flick(c, b, T), .5); } }
  for (const s of sim.slots) if (s.G?.kind === 'fire' && s.on) { const tip=rigs.nozzle(s),aim=tip?.angle??s.aim,M=tip||sim.muzzle(s),[mx,my]=tip?[tip.x,tip.y]:sxy(M.x,M.y,M.z); for (const f of [.15, .5, .85]) A(mx + Math.cos(aim) * s.range * f, my + Math.sin(aim) * s.range * f, 90 + 90 * f, [1, .5, .18], .5); }
  if (game.lift?.wx != null && !game.lift.over) A(game.lift.wx, game.lift.wy, 82, [1, .88, .7], .85 * nl);        // 夜里拎在半空的也看得清是谁
  for (const q of flares) A(q.x, q.y + 10, 200, [1, .16, .1], (.6 + .5 * nl) * (q.k || 0));
  R.flush(tZ, C, fogc);
  game.fade += (((ph === 'lost' && sim.pt > 5.2) ? 0 : 1) - game.fade) * Math.min(1, dt * (ph === 'lost' ? 5 : 2.4));
  const hz = Art.HOR, skA = 2048 / 900, skH = Math.max(640, cam.bottom + cam.vh - hz + 50, (cam.vw + 120) / skA), skW = skH * skA; const wv = ps.filter(p => p.k === 'wv').map(p => { const u = p.t / p.life; return [p.x, p.y, p.r * (.05 + .95 * Math.pow(u, .6)), p.w * (1 - u) ** 1.3]; }).sort((a, b) => b[3] - a[3]).slice(0, 6).flat(); R.finish({ wv, lt, H, ...Sky.out(nl), ...Sky.moon(game.started ? ph === 'night' ? clamp(sim.pt / sim.plan.T) : ph === 'day' ? 0 : 1 : 0, nl, cam.left - cam.kx * .7, cam.vw, hz, cam.bottom + cam.vh, game.started ? 0 : 1), cam: C, tn: GROUND.sky ? GROUND.sky.night.map((v, i) => lerp(v, GROUND.sky.day[i], dayl) * (i > 2 ? 1 - .5 * Sky.cover : 1)) : null, sky: [cam.left - 60 - cam.kx - (skW - cam.vw - 120) * .62, skW, hz - 14, skH], s0: tS0, s1: tS1, aN, aD, sunX, skyK, time: T % 100, danger: danger * (.8 + .2 * Math.sin(T * 6)), lum: SET.lum, fade: game.started ? game.fade : Math.max(game.fade * .999, .01) }); game.sprites = R.n;
}
// 枪口、爆炸的光换成真的位置 [x, 纵深, 高]，再挑几只离得近的身子挡光：墙上是鼠和重武器，地上是丧尸（只在亮的那一刻挑一次）。最多 28 处，多了的看不出来
const LT = [];
function litUp(H) {
  for (const l of lights) { l.u = l.k * (1 - (l.t / l.life) ** 2); if (l.tip?.x != null) {
    const d=Math.hypot(l.dx,l.dy),a=l.tip.a;
    l.x=l.tip.x+(a==null?l.dx:d*Math.cos(a)); l.y=l.tip.y+(a==null?l.dy:d*Math.sin(a));
  } } LT.length = 0; if (!lights.length) return LT;
  // 几发重炮同时落在一处，光不能一盏盏往上加，不然城墙照成一片白。一发的亮度不变，叠出来的只留一点
  const G_ = lights.filter(l => l.r > 420 && !l.tip); if (G_.length > 1) { const U = G_.map(l => { let t = 0; for (const o of G_) if (Math.abs(o.x - l.x) < l.r * .7) t += o.u; return t > 6.5 ? (6.5 + (t - 6.5) * .12) / t : 1; }); G_.forEach((l, i) => { l.u *= U[i]; }); }
  const Q = lights.length > 28 ? [...lights].sort((a, b) => b.u * b.r - a.u * a.r).slice(0, 28) : lights, B = []; let crowd = 0;
  for (const m of game.all) { const s = sim.slots[m.i]; if (m.act !== 'gone' && m.dy >= 0) { const q=rigs.bodyAt(m); B.push(q?q.cx-m.z*SHX:m.x, m.z * 230, 9, q?q.cy-m.z*SHY+27:H+m.h+44); } if (m.j === undefined && s?.G && heavy(s.g)) B.push(s.x + 22, s.z * 230, 11, H + s.y + 24); }
  for (const l of Q) {
    if (l.x + l.r * 1.1 < cam.left || l.x - l.r * 1.1 > cam.right) continue; const z = l.z ?? .5, Y = z * 230, X = l.x - z * SHX, Z = l.y - z * SHY, up = X < 6 && Z > H - 20, near = [];
    if (up) for (let i = 0; i < B.length; i += 4) { const d = (B[i] - X) ** 2 + (B[i + 1] - Y) ** 2; if (d > 90 && d < l.r * l.r) near.push([d, i]); }
    if (up) { near.sort((a, b) => a[0] - b[0]); l.oc = near.slice(0, 10).flatMap(q => B.slice(q[1], q[1] + 4)); }
    else if (!l.oc) { l.oc = []; if (l.z != null && l.r > 130 && crowd++ < 3) { const { n, x, z: zz, y, r, st: dead } = sim; const R2 = l.r * l.r * .3; for (let i = 0; i < n; i++) { const a = x[i] - X, b = zz[i] * 230 - Y, d = a * a + b * b; if (!(d > 700 && d < R2) || dead[i] || near.length > 9 && d >= near[9][0]) continue; if (near.length > 9) near.pop(); let j = near.length; while (j > 0 && d < near[j - 1][0]) j--; near.splice(j, 0, [d, i]); } l.oc = near.slice(0, 10).flatMap(([, i]) => [x[i], zz[i] * 230, 9 * r[i] / 11, y[i] + 40]); } }
    LT.push({ x: l.x, y: l.y, r: l.r, p: [X, Y, Z], k: l.c.map(v => v * l.u), oc: l.oc });
  }
  return LT;
}
function drawLog(S, L) { if (L.drum) { const f = (((L.rot / TAU) % 1 + 1) % 1 * 8) | 0, x = L.x + L.z * SHX, y = L.y + L.z * SHY, tp = sim.topIn(L, L.x) * .7, k = sim.phase === 'night' ? 1.15 : 1.05; S(X.shadow, x + 4, tp + L.z * SHY - 2, 44, 36, Math.atan2(SHY, SHX) - RQ, 1, 1, 1, .9 * clamp(1 - (L.y - L.r - tp) / 160)); S(X.drum[f], x, y, L.r * 2.26, L.r * 2.26 * 1.5, L.yaw + Math.atan2(SHY, SHX) - RQ, k, k, k, 1, .05); return; }
  const f = (((L.rot / TAU) % 1 + 1) % 1 * LG.n) | 0, k = L.r / LG.r, b = LG.box;
  const w = (b[2]-b[0])*k, h = (b[3]-b[1])*k;
  // 贴图中心、阴影和碰撞轴共用原木的中点，不能从固定的近端按半径放大。
  const x = L.x + L.z*SHX, y = L.y + L.z*SHY, tp = sim.topIn(L,L.x)*.7;
  const len = Math.hypot(b[2]+b[0], b[3]+b[1])*k;
  const a = L.rest ? clamp((7-L.rest)*1.5) : 1, q = dim(x,y);
  const c = L.fire ? .7 : (sim.phase === 'night' ? .86 + .6*q : 1.05);
  S(X.shadow,x+5,tp+L.z*SHY-3,L.r*3.1,len*1.12,Math.atan2(SHY,SHX)+L.yaw-RQ,1,1,1,.9*a*clamp(1-(L.y-L.r-tp)/160));
  S(LG.f[L.v][f],x,y,w,h,L.yaw,c,c*.96,c*.92,a,.05);
}
addEventListener('pointermove', e => { if (e.pointerType === 'touch' && !game.aim && !game.trig) return; game.mouse = [e.clientX, e.clientY]; document.body.dataset.over = e.target === canvas ? 1 : 0; });
addEventListener('keydown', e => { if (!game.started || /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return; if (e.key === 'Escape') { if (DG) return DG.quit(); if (menuOn()) return menu(0); if (PAGE[cur].key?.(e)) return; const o = POP.find(q => q[0].classList.contains('on')); if (o) return o[1](e); if (game.aim) return aim(null); return cur === 'day' || cur === 'night' ? menu(1) : cur === 'camp' ? go(wallOf()) : back(); } if (DG || menuOn() || e.ctrlKey || e.metaKey) return; const i = '12345'.indexOf(e.key); if (cur !== 'night' && i >= 0) { if (dockOn(DOCK[i][0])) go(DOCK[i][0]); return; } if (cur === 'night' || cur === 'day' || cur === 'camp') Hud.key(e); });
window.__sd = { get men() { return men; }, omen, lights, get yard() { return yard; }, get R() { return R; }, get scene() { return scene; }, get bodies() { return bodies; }, get rags() { return rags; }, get horde() { return horde; }, game, sim, snd, PAGE, go_: go, adv(sec, spd = 1) { game.hold = game.full = true; const s0 = game.speed; game.speed = spd; for (let t = 0; t < sec; t += 1 / 60) { game.T += 1 / 60; advance(1 / 60); if (((t * 60) | 0) % 6 === 0) view(1 / 10); } game.speed = s0; game.full = false; if (sim.phase !== 'lost') game.fade = 1; view(1 / 60); render(1 / 60); Hud.frame(1 / 60); return { phase: sim.phase, pt: +sim.pt.toFixed(1), n: sim.n, alive: sim.alive, pile: +sim.pile.toFixed(2), part: Math.round(sim.res.part), night: sim.night }; }, go() { game.hold = false; }, one(dt) { game.hold = true; frame(dt); }, ms() { return [game.ms, game.sprites, sim.n]; }, bench(k = 60) { game.hold = true; let a = 0, b = 0; for (let i = 0; i < k; i++) { const t0 = performance.now(); advance(1 / 60); const t1 = performance.now(); view(1 / 60); render(1 / 60); R.gl.finish(); b += performance.now() - t1; a += t1 - t0; } return { sim: a / k, draw: b / k, n: sim.n, spr: game.sprites }; } };
if (Q.has('mute')) snd.mute(true);
boot().catch(e => { LD.err('加载失败：' + e.message); console.error(e); });
