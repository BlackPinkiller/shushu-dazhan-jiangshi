// 大家都用的几个量。世界坐标：x 往右，城墙外皮在 x = 0，丧尸从右边来；y 往上，地面 0；z 纵深 0（近）～1（远），分 LANES 条，每条自己碰撞。一米是 22。
// 精力影响个人效率。岗位只在受伤时自动补位。
export const REST = 1;
export const LANES = 10, SHX = 90, SHY = 190, DT = 1 / 60, MAX = 41000, M = 22;
export const WK = { x: 300, z: 1.05, T: 26 };        // 抛锚在路边那辆卡车停在哪、拆机枪来回几秒
export const CELL = 18, X0 = -620, NX = 190, NY = 46, NC = NX * NY, COLW = 16, NCOL = 190, GRAV = 1500, GU = .9;        // GU：从地上爬起来要几秒
export const WD = 300;       // 墙头多宽
export const RK = .33;       // 画鼠的单位到世界单位。鼠跟丧尸一样高
export const rand = Math.random, rr = (a, b) => a + (b - a) * rand(), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const wallHOf = l => 112 + 27 * l;
export const fmt = v => v >= 1e8 ? (v / 1e8).toFixed(2) + '亿' : v >= 1e4 ? (v / 1e4).toFixed(v >= 1e5 ? 0 : 1) + '万' : v >= 10 ? String(Math.round(v)) : v.toFixed(v < 9.95 && v % 1 ? 1 : 0);
// 丧尸是血肉做的：血不随夜数涨，只涨数量
export const TYPES = [
  { k: '普通', r: 8, hp: 100, sp: 78, m: 1, pay: 1 },
  { k: '跑得快的', r: 7.4, hp: 90, sp: 150, m: .9, pay: 1.4 },
  { k: '大块头', r: 17, hp: 650, sp: 52, m: 6, pay: 12 },
  { k: '胀气的', r: 11, hp: 120, sp: 60, m: 1.6, pay: 2 },
  // 高级的（elite.js）。rp 打死给几份研发点
  { k: '重甲', r: 10, hp: 460, sp: 66, m: 2.4, pay: 8, rp: 4 }, { k: '尖啸者', r: 8.6, hp: 240, sp: 104, m: 1.6, pay: 14, rp: 8 }, { k: '攀爬者', r: 8, hp: 200, sp: 170, m: 1, pay: 10, rp: 5 }, { k: '喷酸者', r: 9.6, hp: 280, sp: 98, m: 1.8, pay: 12, rp: 6 },
  { k: '唤尸者', r: 10, hp: 480, sp: 94, m: 2.4, pay: 18, rp: 10 }, { k: '尸球', r: 30, hp: 2600, sp: 104, m: 60, pay: 40, rp: 15 }, { k: '巨尸', r: 26, hp: 15000, sp: 30, m: 400, pay: 300, rp: 120 },
  // boss（boss.js）。零件和研发点打死的时候另外给
  { k: '屠夫', r: 24, hp: 1, sp: 40, m: 400, pay: 0, rp: 1 }, { k: '铁甲巨尸', r: 26, hp: 1, sp: 26, m: 400, pay: 0, rp: 1 }, { k: '巢母', r: 28, hp: 1, sp: 34, m: 400, pay: 0, rp: 1 },
];
// 断了哪几样，一位一样：头、近的胳膊、远的胳膊、近的腿、远的腿、拦腰断
export const HEAD = 1, ARM = 2, ARMF = 4, LEG = 8, LEGF = 16, HALF = 32;
// 所有跟着进度变的（天多黑、背景沦陷到哪、丧尸多结实）都看“走到哪了”：第 1 夜是 1，4 小时 3.1，17 小时 5，50 小时 7.6，100 小时 10。夜数对应第几小时在 stage.js
import { hourOf, SUB } from './stage.js'; import { MAP } from './realm.js';
export const paceH = h => 1 + 9 * Math.pow(Math.max(0, h) / 100, .45), pace = n => n <= 1 ? paceH(MAP.h0) : paceH(hourOf(n)), LASTN = SUB.at(-1).n1;
// 在这个据点里走到哪了：头一夜是 1，最后一夜是 10（背景沦陷到哪看它）
export const stepOf = n => { const a = SUB[0].t0, b = SUB.at(-1).t1; return n <= 1 ? 1 : 1 + 9 * Math.pow(Math.max(0, hourOf(n) - a) / (b - a), .45); };
export const nightAt = p => { let a = 1, b = LASTN * 3; while (a < b) { const m = (a + b) >> 1; if (pace(m) >= p - 1e-9) b = m; else a = m + 1; } return a; };
