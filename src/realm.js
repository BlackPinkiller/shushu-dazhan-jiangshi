// 现在守的是哪个据点。换据点要坐火车、重新开页（rail.js），所以开机时认一次就够：index.html 从存档里取，网址带 ?map= 也行，测试用环境变量 MAPID。
// h0 是到那儿的时候算第几小时：强度、价钱、收入都接着前一个据点往上算。by 怎么去，pre 守完哪个才通。存档怎么分成几份也在 rail.js
export const MAPS = {
  bay: { id: 'bay', n: '河湾', h0: 0 },
  mill: { id: 'mill', n: '红烟囱钢厂', h0: 100, by: '火车', pre: 'bay' },
  port: { id: 'port', n: '盐角港', h0: 140, by: '船', pre: 'mill' },
  dam: { id: 'dam', n: '白水坝', h0: 180, by: '车队', pre: 'port' },
};
const want = globalThis.MAPID || globalThis.process?.env?.MAPID;
export const MAPID = MAPS[want] ? want : 'bay', MAP = MAPS[MAPID];
// 这个据点用哪一份：of({ bay: …, mill: … })，没写的往前一个据点找，最后是河湾的
export const of = q => { for (let k = MAPID; k; k = MAPS[k].pre) if (q[k] !== undefined) return q[k]; };
// 地图专属：只有当地架得了，带不走，图纸也只在当地出（2027-01-01 她定的）。新的炮塔、舰炮、激光都要写进来，tools/rail.mjs 会查漏
const OWN = { mill: ['panther', 't54', 'kv2', 'm1a2'], port: ['b57', 'oto76', 'mk45', 'ak130', 'hedge', 'rbu', 'iowa'], dam: ['laws', 'beam', 'rgun'] };
export const ONLY = Object.fromEntries(Object.entries(OWN).flatMap(([m, L]) => L.map(id => [id, m]))), isHere = id => !ONLY[id] || ONLY[id] === MAPID;
// 武器按行程累加，回到旧据点时只认当地已经开放的型号。
export function reach(k) {
  for(let m=MAPID;m;m=MAPS[m].pre)if(m===k)return true;
  return false;
}
