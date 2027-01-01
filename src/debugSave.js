// 备份保留原始精度。导出才转短码。读档先在另一局试读，成功后才交给主页面。
import { Sim, WALLMAX, GUN, SUP, FIELD } from './sim.js';
import { RES } from './goods.js';
import { BLD } from './site.js';
import { PLACE } from './scout.js';
import { decode, encode } from './savecode.js';
import { check, replaceSim } from './debugSim.js';
import { MAPID, MAPS } from './realm.js';

function trial(str) {
  const d = JSON.parse(str);
  const ok = x => check(x,'存档内容不正确');
  ok(d && Number.isSafeInteger(d.night) && d.night > 0 && Number.isInteger(d.wall) && d.wall >= 0 && d.wall <= WALLMAX);
  ok(d.res && d.me && d.b && Array.isArray(d.rats) && Array.isArray(d.done) && Array.isArray(d.inv));
  // 别的据点存的备份：那边的材料、武器这边不一定认得，只看大样，真读要等换过去再开页
  if ((d.map || 'bay') !== MAPID) { ok(MAPS[d.map || 'bay']); return null; }
  for (const k in RES) ok(Number.isFinite(d.res[k]));
  for (const o of [d.res,d.larder,d.dishes,d.deviceStock,d.deviceTarget]) {
    for (const k in o) ok(Number.isFinite(o[k]) && o[k] >= 0);
  }
  for (const k in d.b) ok(BLD[k] && Number.isInteger(d.b[k]) && d.b[k] >= 0 && d.b[k] <= BLD[k].L.length);
  for (const [k,n] of d.f || []) if (k) ok(FIELD[k] && n > 0 && n <= FIELD[k].lv.length);
  for (const it of d.inv) ok((GUN[it.g] || SUP[it.g]) && Number.isFinite(it.hp) && it.hp >= 0);
  const t = new Sim();
  t.load(d);
  for (const q of t.sqs) if (q.st === 'out') ok(PLACE[q.pl] && q.G?.log && q.ids.every(id=>t.ratOf(id)?.out));
  ok(Number.isFinite(t.plan.H));
  return t;
}
export function saves(g,api,storage,temporary = false) {
  const key = api.key + (temporary ? '-debug-new' : '-debug');
  const hopKey = api.key + '-hop';
  let checked;
  function snapshot() {
    check(!g.sim.intro,'开局结束后可保存');
    return JSON.stringify({...g.sim.save(),lamp:g.lamp,skA:g.auto,inY:g.inY});
  }
  function current() {
    const str = storage.getItem(key);
    if (str && str !== checked) { trial(str); checked = str; }
    return str;
  }
  function backup(force = false) {
    if (!force && current()) return;
    const str = snapshot();
    trial(str);
    storage.setItem(key,str);
    check(storage.getItem(key) === str,'备份写入失败');
    checked = str;
  }
  function apply(str) {
    check(str,'还没有备份');
    const t = trial(str), d = JSON.parse(str);
    check(t || !temporary,'这份存档是别的据点的');
    // 重新开始计时，避免把调试期间的时间再算一次离线收益。
    d.at = Date.now();
    if (temporary) {
      replaceSim(g.sim,t);
      g.auto = d.skA || {}; g.lamp = d.lamp || 'auto'; g.inY = d.inY || null;
    } else api.load(JSON.stringify(d));
  }
  return {
    has:()=>!!current(), backup,
    // 跳图前的那份单独存，跳几次都回得到头一回跳之前
    get hopped() { return !temporary && !!storage.getItem(hopKey); },
    hop(o,name) {
      check(!temporary,'临时开的局不能跳图');
      if (!storage.getItem(hopKey)) { const str = snapshot(); trial(str); storage.setItem(hopKey,str); }
      check(api.move(o,name),'存储空间不足');
    },
    hopBack() {
      const str = storage.getItem(hopKey);
      check(str,'没有跳过图');
      const d = JSON.parse(str); d.at = Date.now();
      check(api.move(d,MAPS[d.map || 'bay'].n),'存储空间不足');
      storage.removeItem(hopKey);
    },
    export:()=>encode(snapshot()),
    import(code) { const str = decode(code); check(JSON.parse(str).v >= 28,'这份存档是研发线重排以前的，不能用'); backup(); apply(str); },
    restore() { apply(current()); },
    commit() {
      if (!g.sim.intro && !temporary) check(api.save(),'无法保存当前进度');
    }
  };
}
