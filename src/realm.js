// 现在守的是哪个据点。换据点要坐火车、重新开页（rail.js），所以开机时认一次就够：index.html 从存档里取，网址带 ?map= 也行，测试用环境变量 MAPID。
// h0 是到那儿的时候算第几小时：强度、价钱、收入都接着前一个据点往上算。存档怎么分成几份也在 rail.js
export const MAPS = {
  bay: { id: 'bay', n: '河湾', h0: 0 },
  mill: { id: 'mill', n: '红烟囱钢厂', h0: 100 },
};
const want = globalThis.MAPID || globalThis.process?.env?.MAPID;
export const MAPID = MAPS[want] ? want : 'bay', MAP = MAPS[MAPID];
// 这个据点用哪一份：of({ bay: …, mill: … })，没写的用河湾的
export const of = q => q[MAPID] ?? q.bay;
