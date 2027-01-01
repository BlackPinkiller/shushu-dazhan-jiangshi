// 一张地图的家底：背景里谁在第几夜没了。p = 过了几夜（第 1 夜天黑是 0，第 2 夜天黑是 1，夜里跟着往前走）。以后加别的地图照这个写一份。
const turn = x => { const t = Math.max(0, Math.min(1, (x - 40) / 290)); return 140 * (1 - t * t * (3 - 2 * t)); };       // 河在城墙那头往后拐（跟 tools/scene/land.py 一样）
import { of } from './realm.js';
export const VILLAGE = {
  dir: 'art/scene/', river: 7,
  // 什么时候倒：v0～v9 对岸的房子（左到右），clock 钟楼，bridge 桥，farm 河这边的农场，t0～t6 河这边的树
  fall: { v9: -.9, v8: -.75, v7: -.6, v6: -.45, v5: -.3, v4: .12, v3: .5, v2: 1.55, bridge: 3.3, v1: 4.4, v0: 5.4, clock: 5.95, farm: 6.45, t6: -.6, t5: -.3, t4: .3, t3: 1.7, t2: 3.9, t1: 6.6, t0: 7.6 },
  boom: { bridge: 1 },
  // 对岸的丧尸挤到哪儿了（画面横坐标）
  front: [[0, 1230], [.5, 1040], [1.45, 960], [1.9, 800], [3.3, 770], [3.5, 680], [4.3, 660], [4.8, 480], [5.3, 460], [5.8, 290], [6.6, 270]],
  // 河：什么时候开始漂，什么时候填满
  bodies: [2.1, 6.7], near: x => 262 + 9 * Math.sin(x / 330) + 5 * Math.sin(x / 97) + turn(x), far: x => 342 + 12 * Math.sin(x / 270 + 1) + 4 * Math.sin(x / 80) + turn(x),
  // 逃过来的人走的路，到哪一夜为止
  flee: { until: 3.25, path: [[822, 279], [757, 266], [733, 197], [668, 106], [52, 99]] },
  // 白天说一句（几：过了几步，见 base.js 的 pace）
  news: { 5: '大桥已被炸毁', 6: '对岸村庄沦陷，仅剩钟楼', 7: '对岸全部沦陷', 8: '河道已被尸体填满' },
};
// 钢厂只列自己出的文件。炮坑、工位、滚木和火沟仍用河湾的图。
export const MILL = {
  dir: 'art/mill/', river: 7, camps: [0, 1, 1, 2, 2],
  own: ['scene.json', 'yard_g.json', 'walltop.json', 'pour.json', ...[
    'land', 'land_n', 'land_m', 'land_ns', 'land_w', 'land_v', 'land_v_m', 'land_c', 'land_h', 'land_h_m',
    'land_p', 'land_p_m', 'land_ps', 'land_e', 'fore', 'fore_m', 'pour',
    'walltop', 'walltop_n', 'walltop_m', 'walltop_s', 'wall_hut', 'wall_top_d', 'walltop_d',
    ...['wall_face', 'wall_top', 'yard', 'yard_g', 'west', 'camp0', 'camp1', 'camp2'].flatMap(n =>
      (n === 'yard_g' ? ['', '_n', '_m', '_s'] : ['', '_n', '_m', '_s', '_e']).map(s => n + s)),
  ].map(n => n + '.webp')],
  // v0、v1 是一号炉和二号炉。最后一夜结束，仍能看见一号炉的火。
  fall: { v9: .18, v8: .61, v7: 1.08, v6: 1.56, v5: 2.04, v4: 2.55, v3: 3.05, v2: 3.72,
    bridge: 4.32, t6: 3.9, t5: 4.7, t4: 5.12, t3: 5.55, farm: 5.95, t2: 6.42, t1: 6.96, t0: 7.5, v1: 8.26, v0: 9.32 },
  boom: { bridge: 1 },
  front: [[0, 2380], [.6, 2090], [1.5, 1700], [2.5, 1270], [3.1, 1080], [3.9, 852], [4.32, 792],
    [4.7, 730], [6, 696], [7.5, 660], [8.45, 536], [9, 468]],
  bodies: [2.55, 7.45], near: VILLAGE.near, far: VILLAGE.far,
  flee: { until: 4.25, path: [[897, 285], [811, 274], [757, 266], [733, 199], [708, 184], [618, 181], [89, 181], [52, 99]] },
  news: { 4: '焦炉区失守', 6: '铁路桥已被炸毁', 7: '信号楼失守', 9: '冷却渠已被尸群填满', 10: '二号高炉熄火' },
  // [投影横坐标，高度，所属建筑，烟柱大小]。高度超过 550 的四根烟囱随 city 层移动，系数 .98。
  smoke: [[446, 526, 'v0', 1.2], [430, 276, 'v0', .64], [682, 501, 'v1', 1], [669, 282, 'v1', .55],
    [238, 588, 'v0', 1.12], [472, 635, 'v1', 1.24], [746, 559, 'v2', .94], [1082, 614, 'v3', 1.05],
    [1589, 443, 'v6', .86], [1621, 443, 'v6', .7]],
  // 每组前三个数是 RGB，最后一个是混入天色的比例。
  sky: { day: [.86, .49, .33, .24], night: [.48, .14, .065, .42] },
};
// 白水坝的坝身始终保留。闸门和泄洪水面随水库状态切换，温室灯跟着已开垦的地块。
const reservoir = ['gate0', 'spill', 'flood', 'flood_m', 'floodf', 'yard_g_e'];
export const DAM = {
  dir: 'art/dam/', river: 7, camps: [0, 1, 1, 2, 2], reservoir,
  own: ['scene.json', 'yard_g.json', 'walltop.json', ...[
    'land', 'land_n', 'land_m', 'land_ns', 'land_w', 'land_v', 'land_v_m', 'land_c', 'land_h', 'land_h_m',
    'land_p', 'land_p_m', 'land_ps', 'land_e', 'fore', 'fore_m', ...reservoir,
    'walltop', 'walltop_n', 'walltop_m', 'walltop_s', 'wall_hut', 'wall_top_d', 'walltop_d',
    ...['wall_face', 'wall_top', 'yard', 'west', 'camp0', 'camp1', 'camp2'].flatMap(n =>
      ['', '_n', '_m', '_s', '_e'].map(s => n + s)),
    'yard_g', 'yard_g_n', 'yard_g_m', 'yard_g_s',
  ].map(n => n + '.webp')],
  fall: { v9: .15, v8: .64, v7: 1.12, v6: 1.65, v5: 2.14, v4: 2.72, v3: 3.48, bridge: 4.32,
    v2: 4.86, v1: 5.54, v0: 6.16, t6: 3.82, t5: 4.58, farm: 5.32, t4: 5.96, t3: 6.47, t2: 7.08, t1: 7.92, t0: 8.68 },
  boom: { bridge: 1 },
  front: [[0, 2390], [.8, 2060], [1.7, 1840], [2.45, 1420], [3.42, 1030], [4.32, 796],
    [4.82, 667], [5.47, 501], [6.17, 283], [7, 176], [9, 104]],
  bodies: [2.6, 7.52], near: VILLAGE.near, far: VILLAGE.far,
  flee: { until: 4.25, path: [[936, 284], [819, 275], [760, 270], [733, 198], [690, 139],
    [663, 111], [533, 106], [376, 107], [260, 113], [152, 109], [52, 99]] },
  news: { 4: '缆车站失守', 5: '输电塔倒塌', 6: '公路桥已被炸毁', 7: '发电厂房失守', 9: '急流已被尸群堵住' },
  smoke: [[446, 375, 'v1', .55], [1456, 280, 'farm', .38]],
  sky: { day: [.34, .61, .85, .48], night: [.06, .24, .32, .35] },
};
export const PORT = {
  dir: 'art/port/', river: 7, camps: [0, 1, 1, 2, 2],
  own: [...MILL.own.filter(n => !n.startsWith('pour.')), 'tide.webp', 'tide_m.webp'],
  fall: { v9: .2, v7: .72, v6: 1.24, v5: 1.77, v4: 2.36, v3: 3.04, v2: 3.8, bridge: 4.32,
    t6: 3.95, t5: 4.56, t4: 5.08, t3: 5.47, farm: 5.91, t2: 6.23, t1: 6.8, t0: 7.31, v1: 7.68, v0: 8.12, v8: 8.66 },
  boom: { bridge: 1 },
  front: [[0, 2380], [.75, 1860], [1.8, 1440], [2.4, 1210], [3.1, 973], [3.9, 858], [4.32, 790],
    [4.8, 733], [6, 692], [7.4, 648], [7.8, 514], [8.3, 318], [9, 265]],
  bodies: [2.55, 7.45], near: VILLAGE.near, far: VILLAGE.far,
  flee: { until: 4.25, path: [[894, 282], [795, 276], [757, 266], [733, 199], [700, 144], [647, 106], [350, 106], [52, 99]] },
  news: { 3: '鱼市和冷库失守', 5: '堆场失守', 6: '栈桥已被炸毁', 7: '码头办公室失守', 10: '灯塔熄灭' },
  smoke: [[820.5, 368.3, 'v3', .72]],
  // 灯室中心随 v8 一起横移，横坐标加上 scene.by.v8.l * scene.off。
  beacon: [2025, 449.3, 'v8'],
  // 独立潮头图的满潮偏移。游戏用 WaterArt 画会动的浪，不再叠这一份。
  tide: { dy: -115 },
  sky: { day: [.38, .56, .61, .35], night: [.095, .21, .25, .42] },
};
export const GROUND = of({ bay: VILLAGE, mill: MILL, dam: DAM, port: PORT });
