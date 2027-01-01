import { ARS, KEYS, HOURS4, RARES, MAPOF } from './arsenal.js';
// 现在守的是哪个据点。换据点要坐火车、重新开页（rail.js），所以开机时认一次就够：index.html 从存档里取，网址带 ?map= 也行，测试用环境变量 MAPID。
// h0 是到那儿的时候算第几小时：强度、价钱、收入都接着前一个据点往上算。by 怎么去，pre 守完哪个才通。存档怎么分成几份也在 rail.js
export const MAPS = {
  bay: { id: 'bay', n: '河湾', h0: HOURS4.bay[0] },
  mill: { id: 'mill', n: '红烟囱钢厂', h0: HOURS4.mill[0], by: '火车', pre: 'bay' },
  port: { id: 'port', n: '盐角港', h0: HOURS4.port[0], by: '船', pre: 'mill' },
  dam: { id: 'dam', n: '白水坝', h0: HOURS4.dam[0], by: '车队', pre: 'port' },
};
const want = globalThis.MAPID || globalThis.process?.env?.MAPID;
export const MAPID = MAPS[want] ? want : 'bay', MAP = MAPS[MAPID];
// 这个据点用哪一份：of({ bay: …, mill: … })，没写的往前一个据点找，最后是河湾的
export const of = q => { for (let k = MAPID; k; k = MAPS[k].pre) if (q[k] !== undefined) return q[k]; };
// 地图专属：只有当地架得了，带不走，图纸也只在当地出（2027-01-01 她定的）。名单在 arsenal.js 的 own 那行，舰队、列车炮这类离不开当地的支援另列
const SUPOWN = { iowa: 'port' };
export const ONLY = { ...Object.fromEntries(ARS.own.flatMap((c, m) => c.split(' ').filter(Boolean).map(id => [id.replace('!', ''), KEYS[m]]))), ...SUPOWN };
// isHere：这张图上用得了；open：这张图上弄得到新的（研究、图纸、贸易）。前面几张图的照样能研究能造，后面的还见不着；稀有的只在它那张图上出
export const isHere = id => !ONLY[id] || ONLY[id] === MAPID, open = id => isHere(id) && reach(MAPOF[id] || 'bay') && (!RARES.has(id) || MAPOF[id] === MAPID);
// 武器按行程累加，回到旧据点时只认当地已经开放的型号。
export function reach(k) {
  for(let m=MAPID;m;m=MAPS[m].pre)if(m===k)return true;
  return false;
}
