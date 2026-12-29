// F2 或菜单里的调试。面板在游戏舞台外，按浏览器可用空间排版。
import { menuFor, execute } from './debugMenu.js';
import { saves } from './debugSave.js';
import { Title } from './title.js';
import { Sky } from './sky.js';
import { ROWN } from './arms.js';
import { fmt, clamp } from './sim.js';
import { SEASON, WX } from './weather.js';
import { refresh, go, cur, PG, wallOf, menu, menuOn, bdOff, hintOff } from './uikit.js';
import { Hud } from './uihud.js';

let G, S, files, key, box, pane, bar, info, status, search, table;
let tab = '常用', pos, drag, code = '', query = '', message = '', warn = false;
let fps = 60, last = 0, acc = 0, signature, confirm = '';
const values = {}, scroll = {};
const el = (tag,cls,text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
function button(name,fn,cls) {
  const b = el('button',cls,name); b.type = 'button'; b.onclick = fn; return b;
}
function tell(text,error = false) {
  message = text; warn = error;
  if (status) { status.textContent = text; status.classList.toggle('dbg-error',error); }
}
function attempt(fn) {
  try { fn(); } catch (e) { tell(e.name === 'QuotaExceededError' ? '存储空间不足' : e.message || '操作失败',true); }
}
function remember() {
  try { localStorage.setItem(key,JSON.stringify(pos)); } catch { tell('无法保存面板位置',true); }
}
function place() {
  if (!box) return;
  const w = box.offsetWidth, h = box.offsetHeight, dx = Math.max(0,innerWidth-w), dy = Math.max(0,innerHeight-h);
  let x = pos.x*dx, y = pos.y*dy;
  if (!drag && y < innerHeight*.52 && y+h > innerHeight*.48 && x < innerWidth*.52 && x+w > innerWidth*.48) {
    if (w <= innerWidth*.48) x = pos.x < .5 ? innerWidth*.48-w : innerWidth*.52;
    else y = pos.y < .5 ? Math.max(0,innerHeight*.48-h) : Math.min(dy,innerHeight*.52);
  }
  box.style.left = Math.round(x)+'px'; box.style.top = Math.round(y)+'px';
}
function handle(e) {
  if (e.button !== 0) return;
  const r = box.getBoundingClientRect(), grip = e.currentTarget;
  drag = [e.clientX-r.left,e.clientY-r.top]; grip.setPointerCapture(e.pointerId);
  grip.onpointermove = a => {
    if (!drag) return;
    pos.x = clamp((a.clientX-drag[0])/Math.max(1,innerWidth-box.offsetWidth));
    pos.y = clamp((a.clientY-drag[1])/Math.max(1,innerHeight-box.offsetHeight));
    place();
  };
  grip.onlostpointercapture = () => { drag = null; place(); remember(); };
}
function draw() {
  box.textContent = ''; box.classList.toggle('dbg-mini',!!pos.mini);
  const h = el('div','dh'), grip = el('strong','dbg-grip','调试');
  grip.title = '拖动面板'; grip.onpointerdown = handle;
  h.append(grip);
  search = el('input','dbg-search'); search.type = 'search'; search.value = query; search.placeholder = '搜索功能、物品或角色';
  search.oninput = () => { query = search.value; confirm = ''; render(true); };
  if (!pos.mini) h.append(search);
  h.append(button(pos.mini ? '展开' : '收起',() => { pos.mini = !pos.mini; remember(); draw(); }),
    button('关闭',() => Debug.toggle()));
  box.append(h);
  table = null;
  if (!pos.mini) {
    bar = el('nav','dbg-tabs'); pane = el('div','db'); status = el('div','dbg-msg'); status.setAttribute('role','status');
    info = el('div','di'); box.append(bar,pane,status,info); tell(message,warn); render(); stats();
  }
  place();
}
function syncPage(reset = false) {
  bdOff(); hintOff();
  if (menuOn()) menu(0);
  if (reset || cur === 'night' || cur === 'day') go(wallOf());
  if (reset) {
    G.aim = null; G.trig = G.tap = G.ate = 0;
    G.scene.sq.length = G.yard.life.departing.length = G.yard.cooks.length = 0;
    G.yard.off = 0;
    G.called = false;
    if (window.__sd?.sim === S) window.__sd.rags.reset(S);
    for (const m of G.all) {
      const s = S.slots[m.i];
      m.old = m.dy = m.joy = 0;
      if (s.g && m.rat(s)) {
        [m.x,m.z] = m.post(s); m.h = s.y; m.seat(s); m.day(S,G.mates);
      } else { m.act = 'gone'; m.q = [{do:'gone',t:1e9}]; }
    }
  }
  Sky.set(S); refresh();
}
function speech(result) {
  bdOff(); if (menuOn()) menu(0);
  const text = result.text || result.lines.map(q=>q.text).join('\n');
  if (!['camp','day','night'].includes(cur)) go(wallOf());
  Hud.chapter(null); Hud.relay(text);
  return result.lines ? result.lines.map(q=>q.n+'　'+q.text).join('\n') : text;
}
function apply(item,inputs) {
  attempt(() => {
    const restart = item.id === 'intro' || item.id === 'tutorial';
    if (restart && confirm !== item.id) {
      confirm = item.id; tell('将从新档开始，再按一次确认',true); return;
    }
    confirm = '';
    const read = item.tab === '剧情' || item.id === 'report' || item.id.startsWith('speed');
    if (!read) files.backup();
    const result = execute(S,item,inputs.map(e=>e.value));
    if (item.id === 'clear' && window.__sd?.sim === S) window.__sd.rags.reset(S);
    let msg = typeof result === 'string' ? result : item.name+'　已执行';
    if (item.tab === '剧情') msg = speech(result);
    else if (item.id === 'report') {
      bdOff(); menu(0); go('map');
      const t = PG.map.e.querySelector('.sqt>button[data-i="'+result.report+'"]');
      if (!t) throw Error('小队未开放');
      t.click();
    } else if (!read) {
      if (restart) { G.auto = {}; G.inY = null; }
      syncPage(restart || item.id === 'offline');
      if (restart && G.paused) Hud.pause();
      files.commit();
    }
    tell(msg); render(); stats();
  });
}
function control(a,f,i,term) {
  const key = a.id+'/'+i, e = el(f.opts ? 'select' : 'input');
  e.title = f.label; e.setAttribute('aria-label',f.label);
  let value = values[key] ?? f.value;
  if (f.opts) {
    const matches = term && f.opts.filter(([,t])=>t.toLowerCase().includes(term));
    const opts = matches?.length ? matches : f.opts;
    for (const [k,name] of opts) {
      const opt = el('option','',name); opt.value = k; e.append(opt);
    }
    if (!opts.length) { e.append(el('option','','暂无')); e.disabled = true; }
    if (!opts.some(o=>String(o[0])===String(value))) value = opts[0]?.[0];
  } else {
    e.type = 'number'; e.min = f.min; e.max = f.max; e.step = f.step;
    if (a.id === 'wall' || a.id === 'jump') value = f.value;
  }
  if (value != null) e.value = value;
  e.onchange = () => { values[key] = e.value; confirm = ''; };
  return e;
}
function row(a,term) {
  const r = el('div','dr'), inputs = a.fields.map((f,i)=>control(a,f,i,term));
  const b = button(a.button,()=>apply(a,inputs),a.on ? 'on' : '');
  b.dataset.action = a.id; b.disabled = inputs.some(o=>o.disabled);
  if (inputs.length) {
    r.append(el('b','',a.name),...inputs,b);
    if (a.id === 'clock') inputs[1].placeholder = '秒';
    if (a.id === 'build') {
      const update = () => {
        const k = inputs[0].value; inputs[1].value = S.bLv(k) || 1;
      };
      inputs[0].addEventListener('change',update); update();
    }
    pane.append(r);
  } else {
    let group = pane.lastElementChild;
    if (!group?.classList.contains('dbg-strip') || a.id === 'god') {
      group = el('div','dbg-strip'); pane.append(group);
    }
    group.append(b);
  }
}
function saveRows(term) {
  const t = el('textarea'); t.value = code; t.placeholder = '在这里粘贴存档'; t.spellcheck = false;
  t.oninput = () => { code = t.value; };
  const strip = el('div','dbg-strip');
  const act = (name,fn) => {
    if (!term || name.includes(term) || '存档'.includes(term)) strip.append(button(name,()=>attempt(fn)));
  };
  act('导出',() => {
    t.value = code = files.export(); t.select(); tell('已导出 '+code.length+' 字');
    globalThis.navigator?.clipboard?.writeText(code).then(()=>tell('已复制存档'),()=>tell('请手动复制存档'));
  });
  act('导入',() => { files.import(t.value); if (!G.dead) { syncPage(true); tell('已导入'); render(); } });
  act('立即备份',() => { files.backup(true); tell('已备份当前进度'); render(); });
  act('恢复备份',() => { files.restore(); if (!G.dead) { syncPage(true); tell('已恢复'); render(); } });
  if (!strip.children.length) return;
  pane.append(strip,t);
  attempt(() => pane.append(el('p','',files.has() ? '已有调试备份' : '首次改动前自动备份')));
}
function showTable() {
  if (!table) return;
  table.textContent = '';
  const line = (tag,cells,cls) => {
    const tr = el('tr',cls); for (const q of cells) tr.append(el(tag,'',q));
    table.append(tr);
  };
  line('th',['位置','鼠鼠','武器','弹药','状态','本夜','累计']);
  const row = {};
  for (const s of S.slots) {
    row[s.row] = (row[s.row] || 0) + 1;
    if (!s.G) continue;
    const state = !s.r ? '空位' : S.phase === 'day' ? '白天' : s.pin > 0 ? '受压制' :
      s.rl > 0 ? '装填 '+s.rl.toFixed(1) : s.on || S.t-(s.ls || 0)<1.5 ? '开火' : s.tid>=0 || s.tb || s.gc ? '瞄准' : '无目标';
    line('td',[(ROWN[s.row] || '哨塔').slice(0,2)+row[s.row],s.r?.n || '空',s.G.name,
      s.G.mag ? (s.mag|0)+'/'+s.G.mag : '',state,fmt(s.kills-(s.k0||0)),fmt(s.kills)],state === '无目标' ? 'w' : '');
  }
}
function version() {
  return [S.ruid,S.rats.length,S.guests.length,S.jobs.length,S.ups.length,S.night,S.wall,S.done.size,S.sqs.map(q=>q.st).join()].join('/');
}
function render(top = false) {
  const term = query.trim().toLowerCase(), list = menuFor(S,G,Title), tabs = [...new Set(list.map(a=>a.tab)),'守军','存档'];
  const y = top ? 0 : pane.scrollTop;
  signature = version(); pane.textContent = bar.textContent = ''; table = null;
  for (const t of tabs) bar.append(button(t,() => {
    if (!query) scroll[tab] = pane.scrollTop;
    tab = t; query = search.value = confirm = ''; tell(''); render(true); pane.scrollTop = scroll[t] || 0;
  },!term && tab === t ? 'on' : ''));
  let prev;
  for (const a of list) {
    const group = a.id.startsWith('speed') ? '倍速' : '';
    const hit = (a.name+a.tab+a.button+group).toLowerCase().includes(term);
    if (term ? !hit && !a.fields.some(f=>f.opts?.some(o=>o[1].toLowerCase().includes(term))) : tab !== a.tab) continue;
    if (term && prev !== a.tab) { pane.append(el('h4','dbg-title',a.tab)); prev = a.tab; }
    row(a,hit ? '' : term);
  }
  if (term ? '守军鼠鼠状态'.includes(term) : tab === '守军') { table = el('table','dt'); pane.append(table); showTable(); }
  if (term || tab === '存档') saveRows(term);
  if (!pane.children.length) pane.append(el('p','','没有匹配的功能'));
  pane.scrollTop = y;
}
function stats() {
  if (!box || pos.mini) return;
  const p = S.plan;
  info.textContent = ['第 '+S.night+' 夜',SEASON[S.season].n+'季'+WX[S.wxId].n,
    ({night:'夜晚',day:'白天',lost:'失守',dawn:'天亮'})[S.phase]+' '+Math.floor(S.pt)+' / '+Math.floor(S.phase === 'day' ? S.dayLen : p.T)+' 秒',
    '尸潮 '+Math.round(p.tH)+' 秒 '+fmt(p.H)+' 只','在场 '+S.alive+' / '+S.n,'墙 '+S.wall+' 级',
    '×'+G.speed,Math.round(fps)+' 帧',(G.ms || 0).toFixed(1)+' 毫秒','贴图 '+fmt(G.sprites || 0)].join('　');
}
export const Debug = {
  get on() { return !!box; },
  init(game,a) {
    G = game; S = game.sim; key = a.key+'-debug-panel';
    const temporary = new URLSearchParams(location.search).has('new');
    // 读写本地存储也可能抛错。面板仍可打开，改档前报告错误。
    files = saves(G,a,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},temporary);
    pos = {x:.98,y:.45,mini:false};
    try {
      const p = JSON.parse(localStorage.getItem(key));
      if (Number.isFinite(p?.x) && Number.isFinite(p.y)) pos = {x:clamp(p.x),y:clamp(p.y),mini:!!p.mini};
    } catch {}
    addEventListener('resize',place);
    addEventListener('keydown',e => {
      if (e.key === 'F2' && G.started) { e.preventDefault(); if (!e.repeat) this.toggle(); }
    },true);
  },
  toggle() {
    if (box) { box.remove(); box = table = drag = null; confirm = ''; return; }
    box = el('section','dbg');
    for (const k of ['keydown','keyup','wheel','pointerdown','click','contextmenu']) box.addEventListener(k,e=>e.stopPropagation());
    document.body.append(box); draw();
  },
  frame(dt) {
    const t = performance.now(); if (last) fps += (1000/Math.max(1,t-last)-fps)*.06; last = t;
    if (S.freeCd) clearSkills();
    if (!box || pos.mini || (acc += dt) < .35) return;
    acc = 0; stats(); showTable();
    if (version() !== signature && !box.contains(document.activeElement) && !box.matches(':active')) render();
  },
};
function clearSkills() {
  for (const k in S.cd) S.cd[k] = 0;
  for (const r of [S.me,...S.rats]) r.ac = 0;
}
