// 四张图各放哪些武器，一张图比一张图强（2027-01-01 她定的，稿子 设计/四张图研发线.html）。
// 先后按真实数据打出来的战力排（tools/power.mjs），差不多的才按直觉定谁先谁后；偶尔一样偏弱、路子不同也可以，过几样接得上更强的就行。数据只用真实范围里的，别为了排得好看去调（同一天她说的）。只有这一份：先后、钟点、哪张图出、是不是稀有，都从这儿取。
// 一条线一行，四格是河湾、红烟囱钢厂、盐角港、白水坝，同一格大致从弱到强。开头带 ! 的是稀有，研究页只有一个问号和获取地点。
// 插新的：放进格子里该在的位置，数据写在 arms.js（支援写 support.js），再量一遍 tools/power.mjs（✗ 是比前面的弱，只作提醒）。
export const HOURS4 = { bay: [0, 31], mill: [31, 54], port: [54, 77], dam: [77, 100] };        // 每张图第几小时到第几小时，真玩的钟头
export const ARS = {
  rifle: ['c96 type38 gew98 m1903 leef rsc17 m1 g43 m14 m2c sks svt40 stg44 !type11', 'm16a1 fal akm chauchat m4a1 ak74 qbz95 aug g3 famas !an94 !fg42', 'hk416 ak12 vz58 scarh qbz191 madsen zb26 bren lewis mg0815 m249 negev !bar', 'm60 qjy88 mg34 rpd dp27 mag58 mg3 pkm mg42 pkp'],
  smg: ['mp18 sten w1897 mp40 uzi', 'mp5 i37 m1928 pps43', 'mac10 vector m1014 spas12 !ks23', 'ppsh saiga12 mp7 p90 !aa12'],
  snip: ['gew98s mosin boys !lahti', 'm1c ptrd ptrs', 'svd psg1 awm', 'ntw m200 qbu10 m82'],
  gren: ['stick mills rg m79 molotov t89gd', 'rpg7 gm94 bazooka m67', 'm32 xm25 pzf100 law', 'm20sb smaw pf98 rpg29 !carlg'],
  fire: ['wex roks3 grof !livens', 'type41 m2f lpo', 'rpoa m202', 'mro rpom'],
  hmg: ['vickers hotch14 t92hmg maxim10', 'sg43 mk19 dshk m2 kpv !m45', 'qjz89 nsv kord ags17 m134', 'm3m qlz87 gau19 mk47'],
  aa: ['lewis2 pdr2 t93 qjg02 k61 max4m oerl bofors', 'flak36 zpu2 vz53 s60 flak43 zpu4', 'm51 zu23 flak38 bof70 gdf', 'vads cram skysh ak630 goalk !pj11'],
  art: ['m2_60 m1916 t92 b10 k27 qf25 leig18 !nap12', 'spg9 grw34 stokes m40rr b14 zis3', 'mt12 rt120 vasilek pm38 sig33 !ontos', 'm252 m2_107 m120 cardom !amos'],
  // 地图专属：坦克炮塔、舰炮和深弹、激光和电磁炮，只有当地架得了，带不走
  own: ['', 'panther tiger t3485 t54 kv2 cent t72 leo2 !m1a2', 'hedge rbu mk38 creus b57 oto76 mk45 ak130', 'laws silent blitz dragon helios gmr10 beam rgun'],
  sup: ['gun75 s1917 m240fr qf45 nbw41 po2 il2', 'm101 mort240 gun152 gun203 bertha k5 gustav ju87 bp44 p47 katyusha', 'd30 s7 ac47 s4 karl iowa f4 ah1 bm21', 'm777 pzh himars ac130 bm30 m270 a10 tos1 ah64'],
};
// 一条线在一张图里从第几小时排到第几小时、越往后隔得越开几成。河湾写钟点，别的图写进图以后第几小时
const LAY = {
  bay: { rifle: [.5, 29, 1.7], smg: [3.2, 25, 1.35], snip: [4.3, 21, 1.2], gren: [1.45, 26.5, 1.45], fire: [6.2, 23, 1.1], hmg: [.48, 12, 1.5], aa: [4.6, 28, 1.25], art: [2.9, 26, 1.3], sup: [4.2, 24, 1.25] },
  mill: { rifle: [.5, 21, 1.1], smg: [1.4, 17, 1.1], snip: [2.4, 18, 1.1], gren: [.9, 19, 1.1], fire: [3.2, 17, 1], hmg: [1.2, 17, 1.1], aa: [1.8, 20, 1.1], art: [1, 19.5, 1.1], own: [.3, 20.5, 1.1], sup: [1.5, 21.5, 1.05] },
  port: { rifle: [.4, 21.5, 1.1], smg: [1.6, 16, 1.1], snip: [2.8, 18, 1.1], gren: [1.2, 18, 1.1], fire: [4, 15, 1], hmg: [1, 19, 1.1], aa: [2.2, 20, 1.1], art: [.8, 20, 1.1], own: [.3, 20.5, 1.1], sup: [1.8, 21, 1.05] },
  dam: { rifle: [.4, 21, 1.1], smg: [1.4, 18, 1.1], snip: [2.2, 19, 1.1], gren: [1, 18, 1.1], fire: [5, 16, 1], hmg: [.8, 20, 1.1], aa: [1.8, 20, 1.1], art: [1.2, 19, 1.1], own: [.3, 20, 1.1], sup: [1.6, 21, 1.05] },
};
const RAREAT = { type11: 13, livens: 15, nap12: 18, lahti: 22, m45: 45, fg42: 41, an94: 47, m1a2: 51, bar: 66, ks23: 63, ontos: 71, carlg: 90, aa12: 87, pj11: 95, amos: 96 };
// 稀有的只在一个地方翻得到：哪张图在 ARS 里，哪个地点在这儿。没到手之前哪儿都不写是什么，只写这个地点（2027-01-01 她：“给他默认问号, 不显示是什么东西, 只说一个获取地点, 这样有一些惊喜感”）
export const RAREPL = { type11: 'school', livens: 'quarry', nap12: 'depot', lahti: 'rail', m45: 'mine', fg42: 'tunnel', an94: 'office', m1a2: 'armor', bar: 'customs', ks23: 'light', ontos: 'coast', carlg: 'ski', aa12: 'pass', pj11: 'radar', amos: 'silo' };
export const AT = {}, MAPOF = {}, LINEOF = {}, RARES = new Set();
export const KEYS = Object.keys(HOURS4);
for (const k in ARS) ARS[k].forEach((c, m) => {
  const L = c.split(' ').filter(Boolean), N = L.filter(q => q[0] !== '!' && q !== 'c96'), map = KEYS[m], [a, b, p] = LAY[map][k] || [], h0 = HOURS4[map][0];
  for (const q of L) { const id = q.replace('!', ''); MAPOF[id] = map; LINEOF[id] = k; if (q !== id) { RARES.add(id); AT[id] = RAREAT[id]; } }
  N.forEach((id, i) => { AT[id] = +(h0 + a + (b - a) * Math.pow(N.length > 1 ? i / (N.length - 1) : 0, p)).toFixed(2); });
});
AT.c96 = 0;
export const ORDER = Object.keys(MAPOF);
