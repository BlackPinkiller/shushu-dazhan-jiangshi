// 大型支援从地图据点呼叫，库存和出动配置按型号保存。
// W 装药折成 TNT 几公斤，N 有杀伤的破片几块，n 三档弹药各打几发，gap 两发隔几秒，wait 从叫到第一发落地（飞机是飞到头顶）几秒：小的来得快、大的让人等（12-26 她说都一样“反而没有那种感觉, 比如大招要更久一点, 小支援就来的快一点”），sx 横着散多开，big 炸起来多大（画面），cd 冷却（真的装填时间大约十分之一）
// 加新型号：在那条线里插一行，图在 tools/paint/support.py 里画，重跑 tools/paint/icons.py。存档记的是 id
import { GU, rand, rr, clamp, LANES, SHX, SHY } from './base.js';
import { MAPID, reach } from './realm.js';
import { Outposts, LOADS, POSTS } from './outposts.js';
import { Defense, DEVICES } from './defense.js';
export const SK_MAX = 3;       // 技能一回带三个；支援装备不占位置，有一件能用的就能叫
// 单个的技能：第几小段会、用一次花什么材料
// 守夜技能跟着城墙开：第几级开哪样，再高两级强一档
export const SKW = { rally: 2, flare: 3, lure: 5, glare: 6, hose: 7, rapid: 8, dozer: 9 }, SKC = { flare: { part: 4 }, lure: { part: 3 }, dozer: { fuel: 4 } };
const S = (id, rank, year, name, btn, cal, rate, note, o) => ({ id, rank, year, name, full: name, btn, cal, rate, note, ...o });
const LINES5 = {
  field: { name: '野战炮', desc: '快速齐射，擅长打断蓄力', up: ['弹药', '炮弹'], items: [
    S('gun75', 1, 1897, 'M1897 式 75 毫米野战炮', '75 毫米<br>野战炮', '75 毫米（弹重 5.3 公斤）', '15 发/分', '首次采用液压气动式反后坐装置，射速快', { W: .78, N: 900, n: [4, 6, 9], gap: .22, wait: 2, sx: 88, big: 1, cd: 42 }),
    S('qf45', 1, 1908, 'QF 4.5 英寸榴弹炮', '4.5 英寸<br>榴弹炮', '114 毫米（弹重 15.9 公斤）', '4 发/分', '英军师属轻型榴弹炮，弹道弯，能砸墙后头', { W: 2.1, N: 2250, n: [4, 5, 7], gap: .42, wait: 2.5, sx: 90, big: 1.25, cd: 47 }),
    S('m101', 3, 1941, 'M101 式 105 毫米榴弹炮', '105 毫米<br>榴弹炮', '105 毫米（弹重 15 公斤）', '最大 10 发/分', '师属榴弹炮，可靠耐用', { W: 2.18, N: 2600, n: [4, 6, 8], gap: .3, wait: 2.6, sx: 84, big: 1.25, cd: 46 }),
    S('d30', 6, 1963, 'D-30 式 122 毫米榴弹炮', '122 毫米<br>榴弹炮', '122 毫米（弹重 21.8 公斤）', '7～8 发/分', '三脚炮架，可 360 度射击', { W: 3.67, N: 3600, n: [4, 6, 8], gap: .36, wait: 2.9, sx: 80, big: 1.4, cd: 48 }),
    S('m777', 7, 2005, 'M777 式 155 毫米榴弹炮', '155 毫米<br>榴弹炮', '155 毫米（弹重 43.2 公斤）', '最大 5 发/分', '钛合金轻型榴弹炮，数字化瞄准，精度高', { W: 6.86, N: 5600, n: [4, 6, 8], gap: .5, wait: 2.4, sx: 42, big: 1.7, cd: 50 })] },
  heavy: { name: '重炮', desc: '近炸重创精英和首领', up: ['弹药', '炮弹'], items: [
    S('s1917', 1, 1917, '施耐德 1917 式 155 毫米榴弹炮', '155 毫米<br>重榴弹炮', '155 毫米（弹重 43.6 公斤）', '3 发/分', '一战重型榴弹炮，射速慢', { W: 6.6, N: 4200, n: [2, 3, 4], gap: 1.2, wait: 5.2, sx: 110, big: 1.7, cd: 64 }),
    S('gun203', 3, 1931, 'B-4 式 203 毫米榴弹炮', '203 毫米<br>榴弹炮', '203 毫米（弹重 100 公斤）', '1 发/2 分', '履带式炮架，单发威力极大', { W: 15.8, N: 9500, n: [2, 3, 4], gap: 1.8, wait: 6.8, sx: 60, big: 2.4, cd: 76 }),
    S('gun152', 4, 1937, 'ML-20 式 152 毫米加榴炮', '152 毫米<br>加榴炮', '152 毫米（弹重 43.6 公斤）', '3～4 发/分', '兼有加农炮和榴弹炮的弹道', { W: 5.86, N: 5200, n: [4, 6, 8], gap: .8, wait: 4.6, sx: 90, big: 1.7, cd: 66 }),
    S('s7', 6, 1975, '2S7“芍药”203 毫米自行火炮', '“芍药”<br>203 毫米', '203 毫米（弹重 110 公斤）', '1.5～2 发/分', '自行重炮，单发装药 17.8 公斤高能炸药', { W: 26, N: 11500, n: [2, 3, 4], gap: 1.5, wait: 6, sx: 50, big: 2.7, cd: 84 }),
    S('pzh', 8, 1998, 'PzH 2000 式 155 毫米自行榴弹炮', 'PzH 2000<br>155 毫米', '155 毫米（弹重 43.5 公斤）', '10 秒 3 发，10 发/分', '自动装填，多发炮弹同时弹着', { W: 12.5, N: 7000, n: [6, 9, 12], gap: .32, wait: 3.6, sx: 46, big: 2, cd: 78 })] },
  hmort: { name: '重型迫击炮', desc: '垂直落下，摧毁大面积尸墙', up: ['弹药', '炮弹'], items: [
    S('m240fr', 1, 1916, '1916 式 240 毫米重型迫击炮', '240 毫米<br>堑壕炮', '240 毫米（弹重 81 公斤）', '', '一战堑壕迫击炮，单发装药约 42 公斤', { W: 42, N: 5200, n: [1, 2, 3], gap: 2.6, wait: 8, sx: 40, big: 3.3, drop: 1, cd: 78 }),
    S('mort240', 4, 1950, 'M-240 式 240 毫米迫击炮', '240 毫米<br>迫击炮', '240 毫米（弹重 130 公斤）', '1 发/分', '尾装式重型迫击炮', { W: 34, N: 9000, n: [1, 2, 3], gap: 2.2, wait: 7.4, sx: 0, big: 3.2, drop: 1, cd: 80 }),
    S('s4', 8, 1972, '2S4“郁金香”240 毫米自行迫击炮', '“郁金香”<br>240 毫米', '240 毫米（弹重 134 公斤）', '1 发/分', '发射激光制导炮弹，自动命中巨尸或最密集处', { W: 34, N: 9000, n: [2, 3, 4], gap: 1.5, wait: 6.4, sx: 0, big: 3.2, drop: 1, guided: 1, cd: 90 })] },
  rocket: { name: '火箭炮', desc: '覆盖密集尸群，对重甲较弱', up: ['弹药', '火箭弹'], items: [
    S('nbw41', 2, 1941, '41 型 150 毫米火箭炮', '150 毫米<br>火箭炮', '150 毫米（弹重 34 公斤）', '6 发/10 秒', '六管牵引式火箭炮，发射时声音尖锐', { W: 2.6, N: 1700, n: [6, 9, 12], gap: .55, wait: 3.6, sx: 150, big: 1.3, rocket: 1, cd: 70 }),
    S('katyusha', 3, 1941, 'BM-13“喀秋莎”火箭炮', '喀秋莎', '132 毫米（弹重 42.5 公斤）', '16 发/10 秒', '车载多管火箭炮', { W: 4.9, N: 3200, n: [16, 24, 32], gap: .5, wait: 4.4, sx: 250, big: 1.5, rocket: 1, cd: 95 }),
    S('bm21', 6, 1963, 'BM-21“冰雹”火箭炮', '“冰雹”<br>火箭炮', '122 毫米（弹重 66 公斤）', '40 发/20 秒', '四十管火箭炮，火力密集', { W: 6.4, N: 3900, n: [40, 50, 60], gap: .18, wait: 4, sx: 270, big: 1.5, rocket: 1, cd: 105 }),
    S('m270', 7, 1983, 'M270 式火箭炮', 'M270<br>火箭炮', '227 毫米（弹重 306 公斤）', '12 发/1 分以内', '每发抛撒 644 枚子弹药，覆盖整个战场', { W: .2, N: 1400, sub: 22, spread: 260, n: [12, 18, 24], gap: .4, wait: 5.6, sx: 330, big: .6, rocket: 1, cd: 110 }),
    S('bm30', 8, 1987, 'BM-30“龙卷风”火箭炮', '“龙卷风”<br>火箭炮', '300 毫米（弹重 800 公斤）', '12 发/38 秒', '十二管重型火箭炮，弹体自旋修正，落点集中', { W: 92, N: 13500, n: [8, 10, 12], gap: .9, wait: 5.4, sx: 210, big: 3, rocket: 1, cd: 108 }),
    S('tos1', 8, 1988, 'TOS-1“布拉提诺”温压火箭炮', 'TOS-1<br>温压火箭', '220 毫米（弹重 173 公斤）', '30 发/15 秒', '三十管温压火箭炮，冲击波覆盖整片区域', { W: 45, N: 0, inc: .3, n: [30, 36, 42], gap: .42, wait: 5, sx: 240, big: 2.3, rocket: 1, cd: 100 })] },
  air: { name: '对地攻击机', desc: '沿战场飞行并扫射地面目标', up: ['出动', '架次'], items: [
    S('po2', 1, 1928, '波-2 夜间轰炸机', '波-2<br>夜间轰炸', '50 公斤航弹 ×4', '', '木架蒙布的双翼机，快到跟前就关掉发动机滑过来', { wait: 6, fly: 'pass', v: 400, bomb: { W: 15, N: 2600, n: 4, gap: 110, big: 2 }, n: [1, 2, 3], cd: 86 }),
    S('il2', 2, 1941, '伊尔-2 攻击机', '伊尔-2<br>攻击机', '23 毫米机炮 ×2，火箭弹 ×8，50 公斤航弹 ×4', '600 发/分 ×2', '装甲强击机，低空扫射，发射火箭弹，再投弹', { wait: 5, fly: 'pass', v: 620, rps: 20, W: .016, N: 60, rk: { W: .36, N: 500, n: 8 }, bomb: { W: 15, N: 2600, n: 4, gap: 110, big: 2 }, n: [1, 2, 3], cd: 90 }),
    S('ju87', 4, 1937, '容克 Ju 87“斯图卡”俯冲轰炸机', '斯图卡<br>俯冲轰炸', '250 公斤航弹 ×1，50 公斤航弹 ×4', '', '俯冲时发出尖啸，投弹精度高', { wait: 5.4, fly: 'dive', v: 520, bomb: { W: 78, N: 9000, big: 3.2 }, sb: { W: 15, N: 2600, big: 2 }, n: [1, 2, 3], cd: 84 }),
    S('p47', 4, 1943, 'P-47“雷电”战斗轰炸机', 'P-47<br>“雷电”', '12.7 毫米机枪 ×8，500 磅航弹 ×2', '800 发/分 ×8', '八挺机枪一起扫，再扔两枚 500 磅航弹', { wait: 5, fly: 'pass', v: 700, rps: 62, W: .002, N: 18, bomb: { W: 98, N: 11000, n: 2 }, n: [1, 2, 3], cd: 88 }),
    S('ac47', 6, 1965, 'AC-47“幽灵”炮艇机', 'AC-47<br>“幽灵”', '7.62 毫米速射机枪 ×3', '6000 发/分 ×3', '盘旋飞行，持续压制目标区域', { wait: 7.5, fly: 'orbit', rps: 170, T: [12, 16, 20], cd: 90 }),
    S('f4', 6, 1965, 'F-4“鬼怪”战斗轰炸机', 'F-4<br>“鬼怪”', 'BLU-1 凝固汽油弹 ×4', '', '低空掠过，四枚凝固汽油弹沿路烧成一条火带', { wait: 5.6, fly: 'pass', v: 860, bomb: { W: 1.6, N: 0, n: 4, gap: 120, inc: .85, fire: [92, 11], big: 2.6 }, n: [1, 2, 3], cd: 96 }),
    S('ah1', 6, 1967, 'AH-1“眼镜蛇”武装直升机', 'AH-1<br>“眼镜蛇”', '70 毫米火箭弹，7.62 毫米六管机枪', '4000 发/分', '第一种专门设计的武装直升机，悬停着打', { wait: 6.4, fly: 'hover', rps: 66, hit: 92, rk: { W: 1.35, N: 900, big: 1 }, every: .42, T: [10, 13, 16], cd: 104 }),
    S('ah64', 7, 1984, 'AH-64“阿帕奇”武装直升机', 'AH-64<br>“阿帕奇”', '30 毫米机炮，70 毫米火箭弹', '625 发/分', '夜里看得清，机炮跟着射手的头盔转', { wait: 6, fly: 'hover', rps: 10.4, W: .03, N: 210, rk: { W: 1.35, N: 1100, big: 1.1 }, every: .42, T: [12, 15, 18], cd: 102 }),
    S('ac130', 8, 1972, 'AC-130“幽灵”炮艇机', 'AC-130<br>炮艇机', '105 毫米榴弹炮，40 毫米、25 毫米机炮', '10 发/分，100 发/分，1800 发/分', '盘旋飞行，三种炮轮流开火', { wait: 7.2, fly: 'orbit', rps: 30, hit: 330, guns: [{ every: .6, W: .13, N: 420, big: .5 }, { every: 2.4, W: 2.18, N: 2600, big: 1.3 }], T: [13, 17, 21], cd: 112 }),
    S('a10', 8, 1976, 'A-10“雷电Ⅱ”攻击机', 'A-10<br>攻击机', '30 毫米机炮，Mk 82 航弹 ×4', '3900 发/分', '30 毫米机炮扫射，投掷四枚 500 磅航弹', { wait: 6.2, fly: 'pass', v: 760, rps: 65, W: .055, N: 120, bomb: { W: 92, N: 14000, n: 4, gap: 190 }, n: [1, 2, 3], cd: 98 })] },
  siege: { name: '攻城炮', desc: '大范围冲击，正中可打断首领', up: ['弹药', '炮弹'], items: [
    S('bertha', 5, 1914, '“大贝尔莎”420 毫米榴弹炮', '大贝尔莎<br>420 毫米', '420 毫米（弹重 810 公斤）', '8 发/小时', '一战最大口径的机动榴弹炮', { W: 144, N: 16000, n: [1, 1, 2], gap: 3.2, wait: 10, sx: 40, big: 3.6, drop: 1, cd: 120, bp: 1 }),
    S('karl', 7, 1941, '“卡尔”600 毫米自行臼炮', '卡尔臼炮<br>600 毫米', '600 毫米（弹重 约 2 吨）', '每 10 分钟 1 发', '全重 124 吨的自行臼炮', { W: 340, N: 24000, n: [1, 1, 2], gap: 4, wait: 12, sx: 30, big: 4.2, drop: 1, cd: 140, bp: 1 }),
    S('gustav', 8, 1941, '“古斯塔夫”800 毫米列车炮', '古斯塔夫<br>800 毫米', '800 毫米（弹重 4.8 吨）', '约 30 分钟 1 发', '史上口径最大的火炮，每夜只能发射一次', { W: 760, N: 40000, n: [1, 1, 1], gap: 4, wait: 15, sx: 0, big: 5, drop: 1, cd: 200, once: 1, bp: 1 })] },
};
if (reach('mill')) {
  // 铁路沿用据点的装箱、整备和修复流程。列车共用一条侧线。
  LINES5.rail = { name:'铁路', desc:'沿铁轨作战', up:['弹药','炮弹'], items:[
    S('k5',8,1936,'K5(E)“利奥波德”283 毫米列车炮','K5(E)<br>列车炮','283 毫米（弹重约 250 公斤）','','全重 218 吨，炮管长约 21.5 米。每发装药约 30 公斤。选定落点，约 9 秒后首发命中。',{W:30,N:14400,n:[2,3,4],gap:3,wait:9,sx:61,big:4.2,cd:120}),
    S('bp44',8,1944,'BP 44 装甲列车','BP 44<br>装甲列车','75 毫米、105 毫米、四联 20 毫米','','选定火力集中区。列车沿远轨出击，碾压沿线丧尸，停车射击后倒回。全程约 20 秒。',{n:[1,1,1],gap:0,wait:1.8,cd:160,train:1})
  ]};
  Object.assign(LOADS,{k5:[650,68,0,0,6],bp44:[760,54,8,340,6]});
  POSTS.rail={m:'mill',pl:'yard',name:'钢厂侧线',story:'编组场里停着一门列车炮。车轮下的枕木已经腐烂，得重铺这段侧线。',offset:[76,-48],id:'k5',title:'修复列车炮',lv:4,cost:{part:1600,build:65},work:5400};
}
if(reach('port')){
  LINES5.sea={name:'舰队',desc:'海上炮击，需要海港',up:['火力','炮弹'],items:[
    S('iowa',8,'','“衣阿华”号战列舰','衣阿华号<br>战列舰','406 毫米 Mk 7','三座三联装，九发齐射','HC Mark 13 高爆弹重 862 公斤，装药约 70 公斤。约 11 秒后分三批落弹。需要海港。',
      {W:70,N:28500,n:[9,9,9],gap:.88,wait:11,cd:150,big:7.2,crater:30,fixed:1})
  ]};
  LOADS.iowa=[1240,120,0,0,9];
  POSTS.sea={m:'port',pl:'navy',name:'海军基地',story:'海军基地的电台还能收到舰队回音。',offset:[-80,-38],id:'iowa',title:'恢复舰队联络',lv:3,cost:{part:1800,build:68},work:6500};
}
if(reach('dam')){
  LINES5.guided={name:'制导火箭',desc:'六枚火箭，选择战斗部',up:['火力','火箭弹'],items:[
    S('himars',8,'','M142“海马斯”','M142<br>海马斯','GMLRS','一箱六枚','M31 单一战斗部重 90 公斤，分头攻击首领、精英和重甲。M30A1 以约十八万颗预制钨破片覆盖目标区。',
      {W:18,N:8200,n:[6,6,6],gap:.16,wait:4,cd:90,big:2.5,rocket:1,fixed:1})
  ]};
  LOADS.himars=[1140,97,5,0,8];
  POSTS.guided={m:'dam',pl:'silo',name:'导弹发射场',story:'坡上的发射车旁放着两种战斗部的弹箱。',offset:[-80,-45],id:'himars',title:'整备发射车',lv:4,cost:{part:2250,build:84},work:7400};
}
// 车身中心到炮耳的距离。左右两组火炮各有自己的射界、射击时钟和后坐。
export const BP = { z:.93, half:390, cars:[['bpRear',-320],['bpWest',-166],['bpEngine',0],['bpEast',166],['bpFront',320]],
  guns:[[-329,51,75],[-209,52,105],[-121,52,20],[121,52,20],[209,52,105],[329,51,75]] };
const railGun = {
  75:{rpm:10, len:50, W:.65,N:1260}, 105:{rpm:6,len:36,W:1.46,N:2350},
  20:{rpm:800,len:24,W:.009,N:24}
};
const am = (w, n, txt, o) => ({ w, n, txt, ...o }), P = (name, rank, rp, cd, desc, o) => ({ name, full: name, rank, rp, cd, desc, ...o });
export const SKILLS = {
  ...Object.fromEntries(Object.entries(LINES5).map(([k, L]) => [k, { ...L, line: k, aim: 1, rank: L.items[0].rank }])),
  log: P('滚木', 1, 0, 32, '撞飞沿途的丧尸', { device:1, n:1 }),
  drum: P('燃烧桶', 1, 0, 45, '落地爆炸，留下火场', { aim:1, device:1, n:1 }),
  flare: P('照明弹', 1, 0, 70, '照亮整个战场，期间无需探照灯', { n: 3, T: 34, up: am('弹药', [3, 4, 5, 6], ['照明弹 +1，持续时间 +10 秒', '照明弹 +1，持续时间 +16 秒', '照明弹 +1，持续时间 +20 秒'], { T: [34, 44, 60, 80] }) }),
  rally: P('鼓舞士气', 1, 0, 80, '全体伤害 +30%，且不受尖啸影响', { T: 20, art: 'horn', btn: '鼓舞<br>士气', up: am('广播', 0, ['持续时间 +5 秒', '持续时间 +5 秒', '持续时间 +6 秒'], { T: [20, 25, 30, 36] }) }),
  lure: P('诱饵', 1, 0, 60, '投掷发声装置，吸引附近的丧尸聚集', { aim: 1, T: 14, art: 'lure', up: am('电池', 0, ['持续时间 +4 秒', '持续时间 +4 秒', '持续时间 +5 秒'], { T: [14, 18, 22, 27] }) }),
  hose: P('高压水龙', 3, 0, 55, '冲击城墙底部，冲垮尸墙', { T: 6, art: 'hose', btn: '高压<br>水龙', up: am('水泵', 0, ['持续时间 +2 秒', '持续时间 +2 秒', '持续时间 +3 秒'], { T: [6, 8, 10, 13] }) }),
  glare: P('强光照射', 3, 0, 45, '眩晕照射范围内的丧尸，并驱散尸鸦', { btn: '强光', aim: 1, T: 5.5, up: am('电池', 0, ['持续时间 +2 秒', '持续时间 +2.5 秒', '持续时间 +3 秒'], { T: [5.5, 7.5, 10, 13] }) }),
  rapid: P('急速射', 3, 0, 90, '中排和后排装填速度翻倍', { T: 10, art: 'shells', up: am('弹药', 0, ['持续时间 +3 秒', '持续时间 +3 秒', '持续时间 +4 秒'], { T: [10, 13, 16, 20] }) }),
  dozer: P('装甲推土机', 4, 0, 100, '从城门驶出，推平城墙下的尸堆', { n: 1, art: 'dozer', btn: '装甲<br>推土机', up: am('车辆', [1, 2, 3, 4], ['推土机 +1', '推土机 +1', '推土机 +1']) }),
};
export const SUP = {}; for (const k in SKILLS) { const K = SKILLS[k]; K.id = k; if (!K.items) continue; K.items.forEach((q, i) => { q.line = k; q.i = i; q.L = K; q.prev = q.bp ? null : K.items[i - 1] || null; q.next = q.bp ? null : K.items[i + 1] || null; q.desc = k === 'rail'||q.fixed ? q.note : K.desc; const A = q.T || q.n; for (let j = 1; j <= 3; j++) A.push(A[2] + (q.fixed||q.once ? 0 : q.bp ? j >> 1 : Math.max(j, Math.round((A[2] - A[0]) * .4 * j)))); const df = A.slice(1).map((v, j) => v - A[j]);      // 五级弹药：后三级接着往上加
  q.up = q.T ? { w: '油料', T: A, txt: df.map(v => `留空时间 +${v} 秒`) } : { w: K.up[0], n: A, txt: df.map(v => v ? `${K.up[1]} +${v}` : '到达时间 −8%') }; SUP[q.id] = q; }); }
// 以前的技能是一样一个钮，现在归到线里
export const OLDSK = { gun75: 'field', gun152: 'heavy', gun203: 'heavy', mort240: 'hmort', katyusha: 'rocket' };
export const TRAIN = [1, .9, .7, .64, .58, .5], TRAINTXT = ['冷却时间 −10%', '冷却时间再 −20%', '冷却时间再 −6%', '冷却时间再 −6%', '冷却时间再 −8%'];
export const AIMTXT = k => k === 'air' ? '到达时间 −10%，扫射更集中' : '散布 −10%，到达时间 −10%';

const LK = Object.keys(LINES5), GR = 230; export const SUPL = LK;        // GR：炮艇机压住多大一片，十米出头（真的有四五十米，场上没那么宽）
export const Support = {
  ...Defense, ...Outposts,
  // 那儿还有没有没发现的炮位
  postAt(pl) { return Object.keys(POSTS).find(k => POSTS[k].m === MAPID && POSTS[k].pl === pl && !this.posts[k]) || ''; },
  supportModel(id) { return SUP[id]; },
  supportCrew() { return this.rats.filter(r=>!r.rt && this.onWall(r)); },
  supportUnits(id) {
    return this.inv.filter(i=>i.g===id && i.hp>0 && !i.fx).sort((a,b)=>b.q-a.q || b.hp-a.hp).slice(0,id==='gustav'||id==='bp44'||SUP[id]?.fixed?1:6);
  },
  sortie(id) { return Math.min(this.loadFor(id).qty,this.supportUnits(id).length); },
  toggleSupport(k) {
    const a=this.loadFor(this.sup[k]);
    if (a.mode) { a.previous=a.mode; a.mode=0; } else a.mode=a.previous||1;
    return a.mode;
  },
  hasSk(k) { return DEVICES[k] ? !!this.deviceMax(k) : SKILLS[k].items ? !!this.supIt(k) : this.wall >= SKW[k]; },
  // 升级：0 弹药看有几件、1 训练看火炮手练到几级、2 校射看品质
  mod(k, w) { if (DEVICES[k]) return Math.max(0,this.deviceMax(k)-1); if (!SKILLS[k].items) return Math.min(3, Math.max(0, (this.wall - SKW[k]) / 2 | 0)); const id = this.sup[k]; if (!id) return 0; return w === 0 ? clamp(this.sortie(id) - 1, 0, 5) : w === 1 ? this.trainN() : Math.min(5, this.supIt(k)?.q ?? 1); },
  trainN() { return Math.min(5, this.supportCrew().reduce((a, r) => Math.max(a, this.lvOf(r, '火炮')), 0) / 2 | 0); },
  // 铁路用单独的出击周期，其他阵地保留原来的整备时间。
  cdOf(id) { return +(SUP[id].cd * TRAIN[this.trainN()] * (SUP[id].line==='rail'||SUP[id].fixed?1:1.7) * (this.dual4 ? .8 : 1)).toFixed(1); },
  supIt(k) {
    const id = this.sup[k];
    return id && this.linked(id) ? this.supportUnits(id)[0] : null;
  },
  // 手上有哪几条线能叫：每条线挑最好的那件；坏了、没了就空着
  supSet() { for (const k of LK) { const L = SKILLS[k].items.filter(q => this.linked(q.id) && this.inv.some(i => i.g === q.id && i.hp > 0 && !i.fx)); if (!L.length) { delete this.sup[k]; continue; } const w = this.supW?.[k]; this.sup[k] = L.find(q => q.id === w)?.id || L.findLast(q=>this.loads[q.id]?.stock>0)?.id || L[L.length - 1].id; } },
  supGet(id) { this.supSet(); if(this.linked(id)) this.emit('sup', { id }); }, useSup(id) { const q = SUP[id]; if(!q || !this.linked(id) || !this.supportUnits(id).length) return false; (this.supW ||= {})[q.line] = id; this.supSet(); return this.sup[q.line] === id; },
  sk(k) {
    const K = SKILLS[k];
    if (K.device) return {...K, key:k, n:this.deviceCount(k)};
    const q = K.items ? SUP[this.sup[k]] || K.items[0] : null, o = { ...K, ...q, key: k }, a = this.mod(k, 0), u = o.up, rq = 1 - (this.meK?.supq || 0) - (this.bLv('radio') ? .1 : 0); o.cd = K.items ? this.cdOf(q.id) : +(o.cd * TRAIN[this.mod(k, 1)]).toFixed(1); if (u.n) o.n = u.n[a]; if (u.T) o.T = u.T[a]; o.tight = 1 - .1 * this.mod(k, 2); if (K.items) {
      const crew=this.supportCrew(), skill=key=>crew.some(r=>this.has(r,key));
      const pair=skill('fo') && crew.some(r=>r.job==='侦察');
      o.tight *= (this.modOn('spotNet')?.75:1)*(skill('walk') && !o.fly?.88:1)*(pair?.85:1);
      if(k==='heavy' && this.boss?.observedUntil>this.t && this.bLv('radio'))o.tight*=.55;
      o.sx = (o.sx || 0) * o.tight;
      o.wait *= (1 - .05 * this.mod(k, 2)) * rq * (skill('view')?.9:1) * (this.modOn('fastLink')?.8:1) * (this.freeSup?.3:1);
      if(q.fly && this.relays.patrolNight===this.cyc && this.relays.airborne===q.id)o.wait=Math.max(q.fly==='dive'?1.9:1,o.wait*.32);
      if (q.bp && !q.once) o.n=a+1;
      if(q.fixed){o.n=q.n[0];o.wait=q.wait*(this.freeSup?.3:1);}
      if(q.id==='himars'){
        o.warhead=this.loadFor('himars').warhead||'M31';
        o.btn='海马斯<br>'+o.warhead;
        o.desc=o.warhead==='M31'?'分头锁定首领、精英和重甲':'空爆破片覆盖目标区';
      }
    }
    return o;
  },
  // 城墙升一级解锁的技能：有空位就装上
  skNew(a, b) { for (const k in SKW) if (SKW[k] > a && SKW[k] <= b) { this.deckIn(k); this.emit('sknew', { k, on: this.deck.includes(k) }); } },
  deckIn(k) { if (SKW[k] && !this.deck.includes(k) && this.deck.length < SK_MAX) this.deck.push(k); },
  deckTog(k) { if (!SKW[k]) return false; const i = this.deck.indexOf(k); if (i >= 0) { this.deck.splice(i, 1); return true; } if (this.deck.length >= SK_MAX || SKILLS[k].items || !this.hasSk(k)) return false; this.deck.push(k); return true; },
  // 叫不了是缺什么
  skWhy(k, auto = false) {
    if(k==='sea'&&MAPID!=='port')return '需要海港';
    if (DEVICES[k]) return this.deviceWhy(k, auto);
    if (SKILLS[k].items) {
      if (!this.supIt(k)) return '支援装备不可用';
      const id=this.sup[k], a=this.loadFor(id);
      if (!this.bLv('radio') && !this.oldMap) return '需要电台';
      if (this.linkUntil>this.t && !this.modOn('dualNet')) return '电台占线';
      if (this.wk.nofly && k==='air') return '天气不宜飞行';
      if (a.stock<this.sortie(id)+(auto?a.keep:0)) return '支援补给不足';
      if (auto && (!a.mode || a.mode!==3 && this.called[k])) return '保留支援';
      return '';
    }
    return SKC[k] && !this.can(SKC[k]) ? '材料不足' : '';
  },
  ready(k, auto = false) {
    if (this.phase !== 'night' || this.cd[k] > 0) return false;
    if (!DEVICES[k] && !SKILLS[k].items && (!this.deck.includes(k) || !this.hasSk(k))) return false;
    return !(this.wk.nofly && this.sk(k).fly) && !this.skWhy(k, auto);
  },
  skPay(k) { if (DEVICES[k]) return this.payDevice(k); if (SKILLS[k].items) {
      const id=this.sup[k], a=this.loadFor(id), units=this.supportUnits(id).slice(0,a.qty);
      a.stock-=units.length;
      this.freeSup=0;
      if(k==='air')this.relays.airborne=false;
      if (id==='gustav' && !this.milestones.railShot) { this.milestones.railShot=1; this.emit('railShot',{}); }
      this.called[k]=1;
      this.linkUntil=this.t+6;
      const wear=(k==='siege'?10:k==='air'?6:4)*(1-this.topFx('工坊','rust'));
      for (const it of units) {
        it.hp=Math.max(0,it.hp-wear*[1.5,1,.8,.65,.5][it.q]);
        if (!it.hp) this.emit('supbreak',{id});
      }
      if (units.some(it=>!it.hp)) this.supSet();
    } else if (SKC[k]) this.pay(SKC[k]); },
  sups() { return LK.filter(k => this.sup[k] && this.supIt(k)); },
  // 自动释放往哪打：最挤的那团，按到达时间让出它这会儿走多远。已经堆在墙根的走不动，就不用让
  spot(k) { const c = this.cluster(90,1e9,560,k==='hmort'?0:46); if (!c || !SKILLS[k].items) return c; let v = 0, m = 0; for (let i = 0; i < this.n; i++) if (!this.st[i] && Math.abs(this.x[i] - c.x) < 90) { v -= this.vx[i]; m++; } return { ...c, x: Math.max(Math.min(c.x, k==='hmort'?35:160), c.x - Math.max(0, v / Math.max(1, m)) * this.sk(k).wait * .85) }; },
  // 首领战和紧急防守每夜每线最多一次。常规支援按冷却和留用库存循环。
  autoSupport(aim) {
    if (this.phase!=='night' || aim || this.t<(this.nextDispatch||0)) return false;
    const b=this.boss, danger=this.pile>.58 || this.dent>.38 || this.over>.1 || this.alive>=420 && this.nigh>=60;
    const i=b?.in && !b.bird && !(b.roar>0) ? this.el.find(j=>this.id[j]===b.id && !this.st[j]) : undefined;
    if (i===undefined && !danger && this.alive<85) return false;
    const priority=i!==undefined && !danger ? ['siege','heavy','field','hmort','rocket','air'] : ['hmort','field','rocket','air','heavy','siege'];
    if (this.sup.rail) priority.unshift('rail');
    if(this.sup.sea)priority.unshift('sea');
    if(this.sup.guided)priority.unshift('guided');
    for (const k of priority) {
      const id=this.sup[k];
      if (!id || !this.ready(k,true)) continue;
      const a=this.loadFor(id), K=this.sk(k), focus=i!==undefined && (['heavy','siege','field','rail','sea','guided'].includes(k)||['ju87','p47','a10','ah64'].includes(id));
      if (!danger && !b?.in && a.mode!==3)continue;
      if (a.mode===1 && (!b?.in || b.supportPhase!==undefined && b.supportPhase===b.ph)) continue;
      if (b?.roar>0 && !danger) continue;
      if (!b?.in && (this.bossQ.length || this.omen>=0) && a.stock-a.keep<=this.sortie(id)) continue;
      if (!focus && !danger && (this.alive<80 || k==='siege')) continue;
      if (k==='heavy' && focus && b.rush>0 && this.x[i]>120) continue;
      if (focus && !danger && b.hp<=b.mhp*.035) continue;
      if (k==='siege' && !focus && this.alive<180) continue;
      if (k==='field' && focus && !danger && !b.ch && !(b.sta>0) && b.bigT<4) continue;
      const aimX=focus ? Math.max(b.hold || 90,this.x[i]+Math.min(0,this.vx[i])*K.wait*.8) : 0;
      if (focus && (k==='siege' || k==='heavy' && !(b.observedUntil>this.t) && !(b.ch && b.ch.T-b.ch.t>K.wait)) && this.x[i]>(b.hold || 90)+190) continue;
      const c=focus ? {x:aimX,z:this.z[i]} : this.spot(k);
      if (!c || (!focus && this.alive<18)) continue;
      if (this.use(k,c.x+c.z*SHX,c.z*SHY,true)) {
        this.nextDispatch=this.t+(this.modOn('dualNet')?2:Math.max(6,K.wait+2));
        return true;
      }
    }
    return false;
  },
  use(k, sx, sy, auto = false) {
    if (!this.ready(k, auto)) return false;
    const K=this.sk(k);
    if(K.train && this.armored)return false;
    if(K.id==='gustav' && !this.railCanHit(sx,sy))return false;
    this.skPay(k); if (SKILLS[k].items && this.boss?.in) this.boss.supportPhase=this.boss.ph; this.cd[k] = K.once ? Infinity : this.freeCd ? .5 : K.cd;
    if (K.device) {
      const z = auto || !Number.isFinite(sy) ? this.deviceLane() : clamp(sy / SHY, 0, 1);
      return k === 'log' ? this.rollLog(K.n,z) : this.rollDrum(K.n,z);
    }
    switch (k) {
      case 'glare': return this.glare(sx, sy, K.T);
      case 'flare': this.lumT = K.T; this.emit('flares', { x: 520, z: .5, T: K.T, n: K.n }); return true;
      case 'rally': this.rally = K.T; this.emit('rally', { T: K.T }); return true; case 'rapid': this.rapid = K.T; this.emit('rapid', { T: K.T }); return true; case 'hose': this.hoseT = K.T; this.hose0 = K.T; this.emit('hose', {}); return true;
      case 'dozer': for (let i = 0; i < K.n; i++) this.doz.push({ x: -70 - i * 40, z: [[.5], [.3, .72], [.2, .5, .8], [.14, .38, .62, .86]][K.n - 1][i], t: 0, v: 0, wait: i * .5, back: 0 }); this.emit('dozer', {}); return true;
    }
    let z = K.items ? clamp(sy / SHY,.08,.92) : clamp(sy / SHY, .1, .9) * .6 + .2, safe = k==='hmort'?35:K.items && !K.fly ? 160 : 60, x = Math.max(safe, sx - z * SHX);        // 大口径不往自己城墙脚下打，墙根归前排
    if (k === 'lure') { this.shells.push({ x0: -30, y0: this.wallH + 40, z0: z, x1: x, z1: z, t: 0, T: 1 + x / 1400, fx: { lure: K.T }, c: 'lure', s: -1, arc: 110, k: 1, lure: 1 }); this.emit('throw', {}); return true; }
    // 先打信号弹。第一发真的打到了（炮弹、航弹落地，炮艇机开火）才算到，由打到的那一下来记 hit；到了以后烟再冒 hold 秒才散（12-26 她说“支援到达后一小段时间烟雾才消失”）：等这一轮最后一发打完，只打一下的落地就散（她：“打一下的其实落地就能散了”）；火箭炮、炮艇机打得久，最多留 5 秒。left 只是保底
    const mark = { left: K.wait + 8, hit: 0, hold: K.T ? 4 : Math.min(5, (K.n - 1) * (K.fly ? 420 / K.v : K.gap)) }; this.marks.push(mark); this.emit('flare', { x, z, k, K, mark });
    if(K.id==='iowa')return this.navalSalvo(K,x,z,mark);
    if(K.id==='himars')return this.guidedSalvo(K,x,z,mark);
    if (K.train) {
      this.armored = {x:-BP.half-8,z:BP.z,t:-K.wait,tx:x,tz:z,mark,scan:0,night:this.night,cyc:this.cyc,
        guns:BP.guns.map(([dx,y,mm],i)=>({dx,y,mm,dir:Math.sign(dx),cd:i*.13,rec:0,burst:0}))};
      this.emit('railIn',{}); return true;
    }
    if (K.fly === 'pass') { for (let i = 0; i < K.n; i++) this.planes.push({ id: K.id, K, x: Math.max(-900,x-(K.bomb?300:420)-(K.wait-(K.bomb?.95:.5))*K.v) - i * 420, z: clamp(z + (i ? rr(-.2, .2) : 0), .15, .85), y: this.wallH + 250 + i * 26, tx: x, a: 0, t: 0, pass: 1, i, mark, wait: Math.max(0, K.wait - (x + (K.bomb ? 600 : 480)) / K.v - (K.bomb ? .95 : .5)) }); return true; }
    if (K.fly === 'dive') { for (let i = 0; i < K.n; i++) { const xi = Math.max(80, x + (i ? rr(-70, 70) : 0) * K.tight); this.planes.push({ id: K.id, K, x: Math.max(-900,xi-190-(K.wait-1.62)*K.v), z: clamp(z + (i ? rr(-.2, .2) : 0), .15, .85), y: this.wallH + 520, tx: xi, t: 0, dive: 1, st: 0, a: 0, i, mark, wait: Math.max(0, K.wait + i * 1.5 - (xi - 190 + 900) / K.v - 1.62) }); } return true; }
    if (K.fly === 'orbit') { const T0 = Math.min(3, K.wait); this.planes.push({ id: K.id, K, x: -700, z: .5, y: this.wallH + 330, tx: x, tz: z, t: 0, T0, T: K.T, a: 0, i: 0, mark, wait: K.wait - T0 }); return true; }
    if (K.fly === 'hover') { const T0 = Math.min(3, K.wait); this.planes.push({ id: K.id, K, x: -700, z: clamp(z + .12, .3, .8), y: this.wallH + 235, tx: x, tz: z, t: 0, T0, T: K.T, a: 0, i: 0, mark, wait: K.wait - T0, dir: 1, hov: 1 }); return true; }
    // 大炮：过一会儿才落。制导的临落下才锁目标：自己找巨尸，没有就找最挤的地方（supStep 里）
    for (let i = 0; i < K.n; i++) {
      const x1 = Math.max(safe - 10, x + rr(-K.sx, K.sx)), z1 = K.drop ? z : clamp(z+rr(-.44,.44)*K.tight,.04,.96), T = K.drop ? 1 : K.rocket ? 1.35 : .7; this.shells.push({ ...(K.drop ? { x0: x1 - 60, y0: 1700, arc: 0 } : K.rocket ? { x0: -900 + rr(-60, 60), y0: this.wallH + 420, arc: 210, rocket: 2 } : { x0: x1 - 760, y0: 1100, arc: 10 }), T, z0: z1, x1, z1, t: T - K.wait - i * K.gap - rr(0, .12), mark, call: i < (K.rocket ? 12 : 4) ? 1 : 0, lock: K.guided ? 1 : 0, fx: { ...K, up: 0 }, c: 'barrage', s: -1, big: K.big, k: 1 + K.big * .7, sk: K.id }); }
    return true;
  },
  // 子弹药：一发炸开撒一片
  scatter(K, x, z, c) { for (let i = 0; i < K.sub; i++) this.subs.push({ w: this.wp, t: rr(0, .5), x: Math.max(20, x + rr(-1, 1) * (K.spread || 150)), z: clamp(z + rr(-.45, .45), .03, .97), K, c }); },
  setWarhead(type){
    if(!SUP.himars||!['M31','M30A1'].includes(type))return false;
    this.loadFor('himars').warhead=type;return true;
  },
  navalSalvo(K,x,z,mark){
    // 每座炮塔的三发保持横向间距。整批沿纵深推进，发射闪光留在海面。
    this.emit('broadside',{x,z});
    for(let n=0;n<9;n++){
      const row=n/3|0,col=n%3-1,T=1.08;
      this.shells.push({x0:x+620,y0:1460,z0:1.24,x1:Math.max(65,x+col*112),z1:clamp(z,.27,.73)+(row-1)*.225,
        t:T-K.wait-row*K.gap,T,arc:35,mark,fx:{...K,up:0},c:'barrage',s:-1,big:K.big,k:4.3,sk:K.id});
    }
    return true;
  },
  guidedSalvo(K,x,z,mark){
    const area=K.warhead==='M30A1', targets=[];
    // 发射时锁定编号。中途重排、死亡都不会把导引转给同下标的新目标。
    if(!area)for(const i of this.el){
      if(i>=this.n||this.st[i]||this.onDeck(i)||this.type[i]<4&&!this.kd[i])continue;
      const score=(this.boss?.id===this.id[i]?5:this.type[i]>9?4:this.type[i]===4?3:2)*5000-Math.abs(this.x[i]-x);
      let at=0;while(at<targets.length&&targets[at].score>score)at++;
      if(at<6){targets.splice(at,0,{i,score});if(targets.length>6)targets.pop();}
    }
    for(let n=0;n<6;n++){
      const i=targets[n]?.i,tx=i==null?Math.max(45,x+(n%3-1)*158):this.x[i];
      const tz=i==null?clamp(z+(n<3?-.16:.16),.03,.97):this.z[i];
      const fx=area?{...K,W:2.3,N:180000,up:65,fragPen:.12}:{...K,up:0,at:1};
      this.shells.push({x0:-370-n*16,y0:this.wallH+9,z0:-.35,x1:tx,z1:tz,
        t:-K.gap*n,T:K.wait,arc:Math.max(560,this.wallH+210),mark,fx,rocket:2,target:i==null?0:this.id[i],
        c:'barrage',s:-1,big:K.big,k:2,sk:K.id});
    }
    return true;
  },
  trainStep(p,dt) {
    if (this.night!==p.night || this.cyc!==p.cyc || this.phase!=='night' || (p.t+=dt)>=20) { this.armored=null; return; }
    if (p.t<0) return;
    const u=clamp(Math.min(p.t,20-p.t)/7.5), stop=clamp(p.tx,this.viewR*.38,this.viewR*.61);
    p.x=-BP.half-8+(stop+BP.half+8)*(.5-.5*Math.cos(Math.PI*u));
    if (p.x+BP.half>0) p.mark.hit=1;
    if (!p.back && p.t>=12.5) { p.back=1; this.emit('railIn',{back:1}); }
    // 只在轨道附近检查碰撞。每十分之一秒沿车长扫一次，车轮在两次检查间走不到一节车厢。
    if ((p.scan-=dt)<=0) {
      p.scan=.1;
      for (let i=0;i<this.n;i++) {
        if (this.st[i] || this.z[i]<.825 || Math.abs(this.z[i]-p.z)>.105 || this.x[i]<2 ||
            Math.abs(this.x[i]-p.x)>BP.half || this.y[i]-this.r[i]>25 || this.onDeck(i)) continue;
        const dir=p.back?-1:1;
        if (this.type[i]<4 && this.type[i]!==2 && (this.id[i]&1)) {
          this.shed(i,0,1,240); this.mi[i]=255; this.kill(i,'log');
        } else this.hurt(i,1250,'log',dir*420,240);
      }
    }
    for (const g of p.guns) {
      g.rec=Math.max(0,g.rec-dt*6);
      const x=p.x+g.dx;
      if (x<60 || (g.cd-=dt)>0) continue;
      // 火炮各自找目标。扫射只抽样查找，整列车共用原有的弹道与爆炸结算。
      let best=-1, score=Infinity;
      for (let k=0;k<42 && this.n;k++) {
        const i=rand()*this.n|0;
        if(this.st[i] || this.x[i]<60 || this.onDeck(i))continue;
        const d=Math.abs(this.x[i]-x), facing=(this.x[i]-x)*Math.sign(g.dx);
        const v=d+.42*Math.abs(this.x[i]-p.tx)+130*Math.abs(this.z[i]-p.tz)+(facing<0?350:0)-(this.type[i]>1?110:0);
        if(d>50 && v<score){score=v;best=i;}
      }
      if(best<0){g.cd=.14;continue;}
      const A=railGun[g.mm], fast=g.mm===20, dx=this.x[best]-x;
      g.dir=Math.sign(dx); g.rec=1;
      const x0=x+g.dir*A.len, x1=Math.max(45,this.x[best]+rr(-9,9)), z1=this.z[best];
      if(x0<2){g.cd=.15;continue;}
      g.cd+=60/A.rpm;
      if(fast && ++g.burst===40){g.burst=0;g.cd+=1.8;}
      this.shells.push({x0,y0:g.y,z0:p.z,x1,z1,t:0,T:.055+Math.abs(dx)/3900,arc:fast?1:g.mm===105?38:8,
        fx:A,c:'barrage',s:-1,big:fast?.2:1,k:fast?.3:1,sk:'bp44'});
      this.emit('railShotFx',{x:x0,y:g.y,z:p.z,d:g.dir,mm:g.mm});
    }
  },
  supStep(dt) {
    if (this.armored) { this.wp='bp44'; this.trainStep(this.armored,dt); this.wp=''; }
    for (let k = this.marks.length - 1; k >= 0; k--) { const m = this.marks[k]; if ((m.left -= dt) <= 0) m.hit = 1; if (m.hit) this.marks.splice(k, 1); }
    // 叫来的炮弹：远处的炮先响，快到了才有啸叫（call 1→2→0）；制导的这时候才认准目标
    for (const S of this.shells) {
      if(S.sk==='himars'){
        if(!S.lit&&S.t>=0){S.lit=1;this.emit('missile',{x:S.x0,y:S.y0,z:S.z0});}
        if(S.target&&S.t>S.T-.22){
          const j=this.el.find(j=>this.id[j]===S.target&&!this.st[j]);
          if(j!==undefined){S.x1=this.x[j];S.z1=this.z[j];}
        }
      }
      if (S.lock && S.t > -.05) { S.lock = 0; const g = this.el.find(j => this.type[j] > 9 && !this.st[j]), c = g !== undefined ? { x: this.x[g], z: this.z[g] } : this.cluster(110); if (c) { S.x1 = Math.max(50, c.x); S.x0 = S.x1 - 60; S.z0 = S.z1 = c.z; } }
      if (S.call === 1 && S.t > -1.6) { S.call = 2; this.emit('gunfar', { K: S.fx }); } if (S.call === 2 && S.t > (S.fx.rocket ? -.2 : S.fx.drop ? -.6 : -.1)) { S.call = 0; this.emit('inc', { K: S.fx }); } }
    if (this.rally > 0) this.rally -= dt; if (this.rapid > 0) this.rapid -= dt; const top = (x, z) => this.topAt(clamp((z * LANES) | 0, 0, LANES - 1), x);
    for (let k = this.subs.length - 1; k >= 0; k--) { const s = this.subs[k]; if ((s.t -= dt) > 0) continue; this.subs[k] = this.subs[this.subs.length - 1]; this.subs.pop(); this.wp = s.w; this.bang(s.x, Math.max(5, top(s.x, s.z) - 6), s.z, s.K.W, s.K.N, s.c, s.K, .3); this.wp = ''; }
    for (let k = this.lures.length - 1; k >= 0; k--) { const L = this.lures[k]; L.t += dt; if (L.t > L.T || this.phase !== 'night') { this.emit('lureoff', { x: L.x, z: L.z }); this.lures.splice(k, 1); } }
    for (let k = this.planes.length - 1; k >= 0; k--) { this.wp = this.planes[k].id; this.fly(this.planes[k], dt) || this.planes.splice(k, 1); this.wp = ''; }
    if (this.hoseT > 0) this.hoseStep(dt); for (let k = this.doz.length - 1; k >= 0; k--) this.dozStep(this.doz[k], dt) || this.doz.splice(k, 1);
  },
  fly(p, dt) {
    // 啸叫从远处就开始，四秒后掠过头顶，正好是俯冲到底那一下：提前 2.7 秒叫起来，来不及的从半截放
    if (p.dive && !p.cry) { const r = 2.7 - Math.max(0, p.wait || 0) - (p.tx - 190 - p.x) / p.K.v; if (r >= 0) { p.cry = 1; this.emit('siren', { i: p.i, at: r }); } }
    if (p.wait > 0) { p.wait -= dt; return true; } if (p.wait !== undefined) { p.wait = undefined; if (!p.i) this.emit('plane', { id: p.id, orbit: p.T ? 1 : 0, T: p.T + (p.T0 || 0) }); }
    const K = p.K, top = (x, z) => this.topAt(clamp((z * LANES) | 0, 0, LANES - 1), x); p.t += dt; const far = this.viewR + 500;
    if (p.dive) { // 斯图卡：高空飞到跟前，一头扎下来，啸叫着扔下一大四小，再拉起来
      if (p.st === 0) { p.x += K.v * dt; if (p.x >= p.tx - 190) { p.st = 1; p.t = 0; p.x0 = p.x; p.y0 = p.y; } return true; }
      const T = 1.3, y1 = this.wallH + 150; if (p.st === 1) { const u = Math.min(1, p.t / T), e = u * u * (1.5 - .5 * u); p.a = -1.15 * Math.min(1, u * 3.2); p.x = p.x0 + 130 * e; p.y = p.y0 + (y1 - p.y0) * e; if (u >= 1) { p.st = 2; p.t = 0; const B = [[K.bomb, 0], ...[-54, -20, 24, 60].map(d => [K.sb, d])]; B.forEach(([b, d], i) => { const x1 = Math.max(56, p.tx + (d + rr(-9, 9)) * K.tight); this.shells.push({ x0: p.x + 6, y0: p.y - 10, z0: p.z, x1, z1: clamp(p.z + (i ? (i & 1 ? .09 : -.09) + rr(-.03, .03) : 0), .05, .95), t: -i * .05, T: .32, arc: 0, fx: b, wp: K.id, mark: p.mark, c: 'air', s: -1, big: b.big, k: 1, bomb: 1 }); }); } return true; }
      const u = Math.min(1, p.t / .9); p.a = -1.15 + 1.75 * u * (2 - u) - .35 * Math.max(0, p.t - 1); p.a = Math.max(p.a, .12); const s = K.v * (1.5 - .4 * u); p.x += Math.cos(p.a) * s * dt; p.y += Math.sin(p.a) * s * dt; return p.x < far && p.y < this.wallH + 900;
    }
    if (p.hov) return this.hover(p, dt);
    if (p.pass) { // 从左飞到右，机炮在前面犁一条线，到了指的地方扔火箭弹、航弹
      p.x += K.v * dt; const ix = p.x + 330, on = K.rps > 0 && ix > 60 && ix < this.viewR - 20 && this.phase === 'night'; p.on = on; if (on) { p.a += K.rps * dt; while (p.a >= 1) { p.a--; const x = ix + rr(-30, 30) * K.tight, z = clamp(p.z + rr(-.09, .09) * K.tight, .03, .97), y = Math.max(5, top(x, z) - 6); if (rand() < .5) this.emit('strafe', { x0: p.x + 40, y0: p.y, z0: p.z, x, y, z }); this.bang(x, y, z, K.W, K.N, 'air', null, 0); } }
      // 火箭弹先打出去，再飞近一点投弹；两样都带的各放各的
      for (const B of [K.rk, K.bomb]) {
        if (!B) continue;
        const bomb = B === K.bomb, k = bomb ? 'dn' : 'rn';
        if (p[k] || p.x <= Math.max(80, p.tx) - (bomb ? 300 : 420)) continue;
        p[k] = 1;
        for (let i = 0; i < B.n; i++) {
          const x1 = Math.max(60, p.tx + (i - (B.n - 1) / 2) * (bomb ? B.gap || 260 : 46) + rr(-24, 24) * K.tight);
          this.shells.push({ x0: p.x + 10, y0: p.y - 14, z0: p.z, x1, z1: clamp(p.z + rr(-.16, .16), .05, .95), t: -i * (bomb ? Math.min(.3, (B.gap || 260) / K.v) : .07), T: bomb ? .95 : .5, arc: bomb ? -30 : 0, fx: B, wp: K.id, mark: p.mark, c: 'air', s: -1, big: bomb ? B.big || 3.4 : 0, k: 1, ...(bomb ? { bomb: 1 } : { rocket: 1, sk: 'rs' }) });
        }
      }
      return p.x < far;
    }
    // 盘旋：进场、转圈、离场，三挺一起压一片
    const T0 = p.T0, u = p.t - T0; if (u < 0) { p.x = -700 + (p.tx - 280 + 700) * (p.t / T0); return true; } if (u > p.T) { p.x += 420 * dt; p.y += 60 * dt; p.on = 0; return p.x < far; }
    const a = u * .55 - Math.PI; p.x = p.tx + Math.cos(a) * 280; p.dir = -Math.sin(a) >= 0 ? 1 : -1; p.y = this.wallH + 330 + Math.sin(a) * 34; p.dep = Math.sin(a); p.on = this.phase === 'night'; if (!p.on) return true; p.mark.hit = 1;
    if (((p.t * 60) | 0) % 40 === 0) { const c = this.cluster(80); if (c) { p.gx = c.x; p.gz = c.z; } } p.ax = (p.ax ?? p.tx) + ((p.gx ?? p.tx) - (p.ax ?? p.tx)) * .03; p.az = (p.az ?? p.tz) + ((p.gz ?? p.tz) - (p.az ?? p.tz)) * .03;
    for (const [j, G] of (K.guns || []).entries()) { const c = (p.gc ||= K.guns.map(g => g.every * .5)); if ((c[j] -= dt) > 0) continue; c[j] += G.every; this.airGun(p, G, Math.max(50, p.ax + rr(-70, 70) * K.tight), clamp(p.az + rr(-.2, .2) * K.tight, .04, .96), .26); }
    return this.mgSweep(p, dt);
  },
  // 飞机上的炮：一发从机身打到地上
  airGun(p, G, x, z, T) { this.shells.push({ x0: p.x + 24 * (p.dir ?? 1), y0: p.y - 10, z0: p.z, x1: x, z1: z, t: 0, T, arc: 0, fx: G, wp: p.K.id, mark: p.mark, c: 'air', s: -1, big: G.big || 0, k: .8, rocket: p.hov ? 1 : 0, ...(p.hov ? { sk: 'rs' } : {}) }); },
  // 武装直升机：飞到离目标一截的地方停住，机头冲着尸群，火箭弹两发两发地打，机炮一直扫；时间到了掉头往回飞
  hover(p, dt) {
    const K = p.K, hx = clamp(p.tx - 430, 40, 900), u = p.t - p.T0; p.y = this.wallH + 235 + Math.sin(p.t * 1.1) * 9;
    if (u < 0) { const q = clamp(p.t / p.T0); p.x = -700 + (hx + 700) * q * (2 - q); p.a = -.16 * (1 - q); return true; }
    if (u > p.T) { p.on = 0; p.dir = -1; p.v = Math.min(520, (p.v || 0) + 330 * dt); p.x -= p.v * dt; p.y += Math.min(60, p.v * .2); return p.x > -800; }
    p.a = -.05 + .03 * Math.sin(p.t * .9); p.x += (hx - p.x) * Math.min(1, dt * 2); p.on = this.phase === 'night'; if (!p.on) return true; p.mark.hit = 1;
    if (((p.t * 60) | 0) % 30 === 0) { const c = this.cluster(80); if (c) { p.gx = Math.max(p.x + 170, c.x); p.gz = c.z; } }
    p.ax = (p.ax ?? p.tx) + ((p.gx ?? p.tx) - (p.ax ?? p.tx)) * .04; p.az = (p.az ?? p.tz) + ((p.gz ?? p.tz) - (p.az ?? p.tz)) * .04;
    if ((p.rc = (p.rc ?? .3) - dt) <= 0) { p.rc += K.every * 2; for (const d of [-1, 1]) this.airGun(p, K.rk, Math.max(50, p.ax + rr(-85, 85) * K.tight), clamp(p.az + .05 * d + rr(-.17, .17) * K.tight, .04, .96), .34); }
    if (K.hit) return this.mgSweep(p, dt);
    for (p.sh = (p.sh || 0) + K.rps * dt; p.sh >= 1; p.sh--) { const x = Math.max(40, p.ax + rr(-46, 46) * K.tight), z = clamp(p.az + rr(-.12, .12) * K.tight, .03, .97), y = Math.max(5, this.topAt(clamp((z * LANES) | 0, 0, LANES - 1), x) - 6); this.emit('strafe', { x0: p.x + 46, y0: p.y - 20, z0: p.z, x, y, z }); this.bang(x, y, z, K.W, K.N, 'air', null, 0); }
    return true;
  },
  // 机枪压住一片。几挺合计每秒 rps 发，目标少时不能把整片压制区的火力全算在一只身上。
  mgSweep(p, dt) {
    const K = p.K, top = (x, z) => this.topAt(clamp((z * LANES) | 0, 0, LANES - 1), x), hit = (K.hit || 100) / 100;
    p.rounds=(p.rounds||0)+dt*K.rps;
    const burst=Math.floor(p.rounds);p.rounds-=burst;
    let h=0,last=-1;
    for (let k=0;k<56 && h<burst && this.n;k++) {
      const i=(rand()*this.n)|0;
      if(this.st[i]||i===last)continue;
      const dx = this.x[i] - p.ax, dz = (this.z[i] - p.az) * 170; if (dx * dx + dz * dz > GR * GR || this.topAt(this.lane[i], this.x[i]) - this.y[i] > this.r[i] * 3) continue; last=i;h++;
      this.hurt(i,(this.bossOf(i)?5:this.type[i]>=4?35:100)*hit*rr(.35,1.65),'air',0,-30);
    }
    if (((p.t * 60) | 0) % 2 === 0) { const q = rr(0, 6.28), d = Math.sqrt(rand()) * GR, x = p.ax + Math.cos(q) * d, z = clamp(p.az + Math.sin(q) * d / 170, .02, .98); this.emit('strafe', { x0: p.x, y0: p.y - 6, z0: .5, x, y: top(x, z), z, mg: 1 }); } return true;
  },
  // 水龙：一条水柱沿墙根来回扫，冲着的站不住，尸堆往外塌
  hoseStep(dt) { this.hoseT -= dt; const t = this.hose0 - this.hoseT, z = this.hoseZ = .5 + .46 * Math.sin(t * 1.9), R = 230; for (let i = 0; i < this.n; i++) { const x = this.x[i]; if (x > R || x < -4 || this.tp[i] || Math.abs(this.z[i] - z) > .15) continue; const k = Math.min(1, this.im[i] * 1.4) * (1 - x / R * .6); this.vx[i] += 3400 * k * dt; this.vy[i] += 700 * k * dt; if (this.fl[i] < .12) this.fl[i] = .12; if (!this.st[i] && this.tum[i] < .4 && rand() < .1) this.tum[i] = GU + rr(.2, .7); this.burn[i] = Math.min(this.burn[i], .01); } },
  // 推土机：开出去把尸堆往外推，再倒回来
  dozStep(d, dt) {
    if (d.wait > 0) { d.wait -= dt; return true; } d.t += dt; if (!d.back) { d.v += (150 - d.v) * dt * 2.4; if (d.x > 470) d.back = 1; } else { d.v += (-210 - d.v) * dt * 2.4; if (d.x < -90) return false; } d.x += d.v * dt;
    for (let i = 0; i < this.n; i++) { const dx = this.x[i] - d.x; if (dx > 62 || dx < -54 || Math.abs(this.z[i] - d.z) > .17 || this.y[i] > 118 || this.tp[i] || this.x[i] < 0) continue; const k = this.im[i] < .1 ? .06 : 1; if (dx > 20 && !d.back) { this.vx[i] = Math.max(this.vx[i], (d.v * 1.25 + 40) * k); if (this.y[i] < 60) this.vy[i] += rr(0, 26) * k; if (this.fl[i] < .1) this.fl[i] = .1; if (this.st[i]) this.ct[i] += dt * 2; else if (this.y[i] < 34 && dx < 44 && rand() < dt * 5) { this.tum[i] = GU + .5; this.hurt(i, 900, 'log', 0, 0); } } else if (this.y[i] < 40 && rand() < dt * 9) { if (this.st[i]) this.ct[i] += 1; else this.hurt(i, 900, 'log', 0, 0); } }
    return true;
  },
};
