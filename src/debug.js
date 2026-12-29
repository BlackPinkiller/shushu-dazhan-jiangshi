import { encode, decode } from './savecode.js';
// 调试面板：F2 或者右上角“调试”。第一次动手脚之前自动备份一份存档，随时能恢复
import { GUN, SKILLS, TYPES, EL, BOSS, WALLMAX, fmt, clamp } from './sim.js'; import { SUP } from './support.js'; import { ROWN } from './arms.js'; import { XPH } from './rats.js'; import { nameOf, RES } from './goods.js'; import { WX, SEASON, SLEN } from './weather.js'; import { BLD, SITE } from './site.js'; import { SUB } from './stage.js'; import { Sky } from './sky.js'; import { refresh } from './uikit.js';
let G, S, api, box = null, KEY, tab = 'main', acc = 0, fps = 60, last = 0, tbl = null, info = null, shot = {};
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const TAB = { main: '进度', spawn: '召唤', rats: '鼠鼠状态', save: '存档' };
const bak = () => { try { if (!localStorage.getItem(KEY + '-debug')) { api.save(); const s = localStorage.getItem(KEY); if (s) localStorage.setItem(KEY + '-debug', s); } } catch (e) { } };
const act = fn => () => { bak(); fn(); refresh(); api.save(); };
const btn = (t, fn, c = '') => { const b = el('button', c, t); b.onclick = fn; return b; };
const row = (name, ...L) => { const r = el('div', 'dr'); r.append(el('b', '', name), ...L); return r; };
const night = n => { S.wx.moon = 0; S.boss = null; S.bossQ.length = 0; S.bossK = 0; S.night = clamp(n | 0, 1, 999); S.setNight(); S.toDay(false); };
const made = k => { const L = BLD[k].L.length; if (S.at_[k] === undefined && !BLD[k].fix) { const p = S.buildPlaces(k); for (let i = 0; i < SITE.length; i++) if (p[i]) { S.at_[k] = i; S.lotXY[i] = p[i]; break; } if (S.at_[k] === undefined) return; } S.b[k] = L; };
const need = () => { if (S.phase !== 'night') S.startNight(); };
export const Debug = {
  get on() { return !!box; },
  init(game, a) { G = game; S = game.sim; api = a; KEY = a.key; addEventListener('keydown', e => { if (e.key === 'F2') { e.preventDefault(); if (G.started) this.toggle(); } }); },
  toggle() { if (box) { box.remove(); box = null; return; } box = el('div', 'dbg'); for (const t of ['keydown']) box.addEventListener(t, e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) e.stopPropagation(); }); document.body.append(box); this.draw(); },
  draw() {
    box.innerHTML = ''; tbl = info = null; const h = el('div', 'dh'); for (const k in TAB) h.append(btn(TAB[k], () => { tab = k; this.draw(); }, tab === k ? 'on' : '')); h.append(btn('×', () => this.toggle(), 'x')); box.append(h); const b = el('div', 'db'); box.append(b); this[tab](b); info = el('div', 'di'); box.append(info); this.info();
  },
  main(b) {
    const inp = el('input'); inp.type = 'number'; inp.min = 1; inp.value = S.night; const inv = el('select'); inv.innerHTML = [...Object.keys(GUN), ...Object.keys(SUP)].map(g => `<option value="${g}">${nameOf(g)}</option>`).join(''); const sub = el('select'); sub.innerHTML = SUB.map((q, i) => `<option value="${q.n0}" ${i === S.siN ? 'selected' : ''}>${q.big}　${q.n}</option>`).join('');
    b.append(row('材料', ...[100, 1000, 100000].map(v => btn('全部 +' + fmt(v), act(() => { for (const k in RES) S.res[k] += v; })))), row('阶段', sub, btn('跳转', act(() => night(+sub.value)))),
      row('研究', btn('完成当前项目', act(() => { if (S.cur) { (S.pts ||= {})[S.cur] = 1e12; S.labStep(.1); } })), btn('全部武器', act(() => { for (const g in GUN) S.done.add(g); }))), row('武器', inv, btn('获得 1 件', act(() => S.itNew(inv.value, 2))), btn('获得 5 件', act(() => { for (let i = 0; i < 5; i++) S.itNew(inv.value, 2); }))),
      row('鼠鼠', btn('+1 只', act(() => S.join(S.ratNew()))), btn('+10 只', act(() => { for (let i = 0; i < 10; i++) S.join(S.ratNew()); })), btn('等级 +1', act(() => { for (const r of S.rats) { r.lv = Math.min(10, (r.lv || 0) + 1); if (r.job) r.px[r.job] = Math.max(r.px[r.job] || 0, XPH[r.lv]); } for (const r of S.rats) S.regrade(r); })), btn('全部恢复', act(() => { for (const r of S.rats) { r.hurt = 0; r.en = 100; r.hp = 100; } S.sync(); }))),
      row('营地', btn('完成当前建造', act(() => { for (const u of [...S.ups]) u.left = .01; S.upStep(1); })), btn('全部建造', act(() => { for (const k in BLD) made(k); S.lotXY = {}; S.settleCamp(); S.sync(); })), btn('小队立即返回', act(() => { for (const q of S.sqs) if (q.st === 'out') S.home(q); }))),
      row('天气', ...Object.keys(WX).map(k => btn(WX[k].n, act(() => { S.wx.L[S.night] = k; S.wx.moon = k === 'blood' ? 0 : S.night; S.wxSet(); S.replan(); S.boltQ.length = 0; if (S.phase === 'night') S.wxNight(); Sky.set(S); })))), row('季节', ...SEASON.map((q, i) => btn(q.n, act(() => { let n = S.night; do n++; while ([2, 3, 0, 1][((n - 1) / SLEN | 0) % 4] !== i); night(n); Sky.set(S); }))), btn('积雪', act(() => { S.wx.snow = S.wx.snow > .3 ? 0 : .8; })), btn('落雷', act(() => { need(); S.strike(); }))),
      row('城墙', btn('+1 级', act(() => { if (S.wall < WALLMAX) S.wall++; S.sync(); })), btn('满级', act(() => { S.wall = WALLMAX; S.sync(); }))), 
      row('夜数', inp, btn('跳转', act(() => night(+inp.value || 1)))),
      row('时间', btn('天黑', act(() => { if (S.phase === 'day') S.startNight(); })), btn('尸潮', act(() => { need(); S.pt = Math.max(S.pt, S.plan.tH - 9.5); })), btn('天亮', act(() => { need(); for (let i = S.n - 1; i >= 0; i--) S.del(i); S.queue.length = 0; S.pt = Math.max(S.pt, S.plan.T + S.plan.late - .1); }))),
      row('倍速', ...[.25, .5, 1, 5, 10].map(v => { const q = btn('×' + v, () => { G.dbg = 1; G.speed = v; for (const o of q.parentNode.querySelectorAll('button')) o.classList.toggle('on', o === q); }, G.speed === v ? 'on' : ''); return q; })),
      row('开关', ...[['god', '无敌'], ['freeCd', '技能无冷却'], ['mute1', '停止开火'], ['frz', '丧尸不动']].map(([k, t]) => { const q = btn(t, () => { bak(); S[k] = S[k] ? 0 : 1; if (k === 'freeCd') for (const c in S.cd) S.cd[c] = 0; q.classList.toggle('on', !!S[k]); }, S[k] ? 'on' : ''); return q; })));
  },
  spawn(b) {
    const put = (ty, n) => act(() => { need(); for (let i = 0; i < n; i++) if (ty > 3) S.spawnElite(ty); else S.add(ty, S.spawnX + Math.random() * 260, (Math.random() * 10) | 0); });
    b.append(row('普通', btn('100', put(0, 100)), btn('500', put(0, 500)), btn('2000', put(0, 2000))), row('种类', ...[1, 2, 3].map(t => btn({ 1: '疾行 ×20', 2: '巨汉 ×5', 3: '胀气 ×10' }[t], put(t, { 1: 20, 2: 5, 3: 10 }[t])))), row('高级', ...Object.keys(EL).map(t => btn(EL[t].name, put(+t, 1)))),
      row('飞行', btn('尸鸦 ×8', act(() => { need(); S.flock({ c: 8, v: 0 }); })), btn('秃鹫', act(() => { need(); S.flock({ c: 0, v: 1 }); }))),
      row('Boss', ...BOSS.map((B, k) => btn(B.name, act(() => { need(); if (S.boss) { const o = S.boss; if (o.bird) S.birds.splice(S.birds.indexOf(o.bird), 1); else { const i = S.el.find(j => S.id[j] === o.id); S.boss = null; if (i !== undefined) S.del(i); } S.boss = null; } S.bossQ = [{ k, t: 0, n: S.night, hp: 1 }]; S.spawnBoss(S.bossQ[0]); })))),
      row('Boss 血量', btn('减到一半', act(() => this.bhp(.5))), btn('减到 1%', act(() => this.bhp(.01)))), row('清场', btn('清除全部丧尸', act(() => { const o = S.boss; S.boss = null; for (let i = S.n - 1; i >= 0; i--) S.del(i); S.birds.length = S.queue.length = S.hurl.length = 0; if (o) S.bossQ.shift(); S.gridN = 0; }))));
  },
  bhp(u) { const b = S.boss; if (!b) return; if (b.bird) b.bird.hp = Math.min(b.bird.hp, b.mhp * u); else { const i = S.el.find(j => S.id[j] === b.id); if (i !== undefined) S.hp[i] = Math.min(S.hp[i], b.mhp * u); } },
  rats(b) { tbl = el('table', 'dt'); b.append(tbl); this.table(); },
  // 谁在干什么：好几秒不开火的标出来
  table() {
    const st = s => { const q = shot[s.i] ||= { b: s.kills, t: 0 }; if (!s.r) return '空位'; if (S.phase === 'day') return '白天'; if (s.pin > 0) return '被压制'; if (s.rl > 0) return `装填 ${s.rl.toFixed(1)} 秒`; return s.on ? '开火' : S.t - (s.ls || 0) < 1.5 ? '开火' : s.tid >= 0 || s.tb || s.gc ? '瞄准' : '无目标'; };
    let h = '<tr><th>位置</th><th>鼠鼠</th><th>武器</th><th>弹药</th><th>状态</th><th>本夜</th><th>共</th></tr>', n = {}; for (const s of S.slots) { n[s.row] = (n[s.row] || 0) + 1; if (!s.g) continue; h += `<tr${s.r && S.phase === 'night' && !s.on && s.rl <= 0 ? ' class="w"' : ''}><td>${(ROWN[s.row] || '哨塔').slice(0, 2)}${n[s.row]}</td><td>${s.r ? s.r.n : '—'}</td><td>${s.G.name}</td><td>${s.G.mag ? `${s.mag | 0}/${s.G.mag}` : ''}</td><td>${st(s)}</td><td>${fmt(s.kills - (s.k0 || 0))}</td><td>${fmt(s.kills)}</td></tr>`; } tbl.innerHTML = h;
  },
  save(b) {
    const t = el('textarea'); t.placeholder = '把存档内容粘贴到这里，再点“导入”'; t.spellcheck = false; const has = localStorage.getItem(KEY + '-debug'), msg = el('p', '', has ? '已有调试前的备份' : '还没有备份。第一次使用调试功能时会自动备份');
    const put = s => { try { const d = JSON.parse(s); if (!d || !d.night) throw 0; api.load(s); } catch (e) { msg.textContent = '存档内容不正确'; } };
    b.append(row('存档', btn('导出', () => { api.save(); const code = encode(localStorage.getItem(KEY) || ''); t.value = code; t.select(); navigator.clipboard?.writeText(t.value).then(() => { msg.textContent = '已复制到剪贴板，共 ' + code.length + ' 字'; }, () => { }); }), btn('导入', () => { try { put(decode(t.value)); } catch { msg.textContent = '存档内容不正确'; } })), t, row('备份', btn('立即备份', () => { api.save(); localStorage.setItem(KEY + '-debug', localStorage.getItem(KEY)); msg.textContent = '已备份当前进度'; }), btn('恢复备份', () => { const s = localStorage.getItem(KEY + '-debug'); if (!s) { msg.textContent = '还没有备份'; return; } localStorage.removeItem(KEY + '-debug'); put(s); })), msg);
  },
  info() { if (!info) return; const P = S.plan, a = [`${fps.toFixed(0)} 帧`, `每帧 ${(G.ms || 0).toFixed(1)} 毫秒`, `丧尸 ${S.alive} / ${S.n}`, `贴图 ${fmt(G.sprites || 0)}`, `第 ${S.night} 夜 ${S.phase === 'night' ? `${S.pt.toFixed(0)} / ${P.T.toFixed(0)} 秒，尸潮 ${P.tH.toFixed(0)} 秒` : ''}`, `尸潮数量 ${fmt(P.H)}`, `城墙 ${S.wall} 级`]; info.textContent = a.join('　'); },
  frame(dt) { const t = performance.now(); if (last) fps += (1000 / Math.max(1, t - last) - fps) * .06; last = t; if (!box) return; if ((acc += dt) < .3) return; acc = 0; this.info(); if (tab === 'rats' && tbl) this.table(); },
};
