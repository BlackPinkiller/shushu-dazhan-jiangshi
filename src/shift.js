// 轮班和熬夜（12-26 她要的：“加入鼠鼠轮班制度…如果鼠鼠不够轮班的话,没有轮班的鼠鼠就会有熬夜带来的负面buff”）。挂在 Sim 上用
// 每只有精力 0～100：守一夜掉 25，歇一夜补 50，所以守两夜歇一夜正好转得开，人手要一倍半。点点和奶油白天睡得足，一直是满的
import { rr, clamp } from './base.js';
import { KP } from './rats.js'; import { seasonOf, WIN } from './weather.js';
export const SHIFT_N = 6, SWAP = 50, REST = 70;       // 第几夜起有轮班；精力到这儿该换下来；补到这儿才顶上去
const DUTY = 25, OFF = 50, OUT = 10;
// 疲惫、熬夜各扣多少：rl 装填 rof 攻速 acc 命中 nerve 勇气。睡饱的装填快一点
export const EN = [{ n: '', c: '' }, { n: '疲惫', c: 't1', rl: .08, rof: 0, acc: .11, nerve: 1, d: '装填速度 −8%，精准度 −6%' }, { n: '熬夜', c: 't2', rl: .18, rof: .08, acc: .26, nerve: 3, d: '装填速度 −18%，攻速 −8%，精准度 −14%，勇气 −3，守夜时会打瞌睡' }], FRESH = .04;
export const Shift = {
  get shiftOn() { return this.night >= SHIFT_N; },
  enOf(r) { return r.core ? 100 : r.en ?? 100; }, tired(r) { const e = this.enOf(r); return e < 20 ? 2 : e < 45 ? 1 : 0; },
  // 加到这个岗位的加成上
  enTune(s) { const k = s.K, t = this.tired(s.r), q = EN[t]; if (t) { k.rl -= q.rl; k.rof -= q.rof; k.acc = Math.max(-.6, k.acc - q.acc); k.nerve -= q.nerve; } else if (this.shiftOn && this.enOf(s.r) >= 90) k.rl += FRESH; },
  enLd(r) { return EN[this.tired(r)].rl || 0; },
  // 天亮：守了一夜的掉精力，歇着的补。丢了城重来的不扣
  enDay(won) {
    if (this.night <= SHIFT_N) return; const cold = won && seasonOf(this.night - 1) === WIN ? 5 - (this.camp.b.heat ? 2 : 0) : 0, warm = this.postV('camp'); let coat = this.coatN; const on = new Set(); for (const s of this.slots) { on.add(s.r); on.add(s.lds[0]); on.add(s.lds[1]); } const d = this.high ? DUTY - 5 : DUTY;
    for (const r of this.rats) if (!r.core) r.en = clamp(this.enOf(r) + (r.out ? -OUT : on.has(r) ? won ? -d - (cold ? coat-- > 0 ? cold - 3 : cold : 0) : 15 : OFF + (this.hasDsp('phy') ? 10 : 0)) + (r.out ? 0 : warm), 0, 100);
  },
  // 换班：射手、装填手各排一队，最累的在前，换两只射手换一只装填手。先找同兵种的（装填手换装填手），没有的话，累坏了的别的兵种也来顶。
  // 装填手缺得多，闲着的一有空位就上岗了，后勤里常常一名都没有，所以装填的活别的兵种也能搬（12-26 她报的“装填手不会轮班”）；顶着的记 fil，歇好的装填手一来就换回去
  shiftDay() {
    this.shL = []; if (!this.shiftOn || !this.autoSh) return; const B = this.bench().filter(r => !r.core && !KP[r.job] && this.enOf(r) >= REST), P = [], ld = q => q.cls === 'loader';
    const add = (s, j, r) => { const fil = j >= 0 && r.fil; if (fil || this.enOf(r) <= SWAP) P.push([s, j, r, fil ? -1 : this.enOf(r), r.id * 7919 % 97]); };
    for (const s of this.slots) { if (s.r && !s.r.core && !s.who) add(s, -1, s.r); for (let j = 0; j < 2; j++) if (s.lds[j]) add(s, j, s.lds[j]); } P.sort((a, b) => a[3] - b[3] || a[4] - b[4]); { let g = 0, l = 0; for (const p of P) p[5] = p[3] < 0 ? -1 : p[1] < 0 ? g++ : 2 * l++ + 1.5; P.sort((a, b) => a[5] - b[5]); }
    for (let k = 0; k < P.length && B.length; k++) {
      const [s, j, r] = P[k], want = new Set(P.slice(k + 1).filter(p => p[1] < 0).map(p => p[0].type)); let b = -1, bs = -1e9;
      B.forEach((q, i) => { const same = j >= 0 ? ld(q) : q.cls === s.type; if (!same && (ld(q) || !this.tired(r))) return; const v = (same ? 200 : want.has(q.cls) ? -50 : 0) + (j >= 0 && !same ? -q.lv : q.lv) + this.enOf(q) * .1; if (v > bs) { bs = v; b = i; } }); if (b < 0) continue;
      const q = B.splice(b, 1)[0]; if (j < 0) { s.r = q; q.sub = 0; } else s.lds[j] = q; q.home = s.i; q.stay = 0; q.fil = j >= 0 && !ld(q) ? 1 : 0; r.home = -1; r.fil = 0; this.shL.push([s.i, j]);
    }
  },
  setShift(on) { this.autoSh = on ? 1 : 0; if (on && this.phase === 'day') { this.shiftDay(); this.tune(); for (const [i, j] of this.shL) this.emit(j < 0 ? 'man' : 'manld', { i, j }); this.shL = []; } },
  // 在岗几只、后勤里能顶班的几只、一共该备几只、累着的几只；ld 是装填手在岗几名、后勤里有几名
  shiftSum() { let on = 0, t1 = 0, t2 = 0, ld = 0; for (const s of this.slots) for (const r of [s.r, s.lds[0], s.lds[1]]) if (r && !r.core) { on++; if (r !== s.r) ld++; const t = this.tired(r); if (t === 1) t1++; else if (t) t2++; } const B = this.bench().filter(r => !r.core && !KP[r.job]); return { on, t1, t2, ld, ldOff: B.filter(r => r.cls === 'loader').length, off: B.length, need: Math.ceil(on / 2) }; },
  // 哪个兵种最缺替班的，招募的时候多来一点；够了就不管
  shiftLack() { if (!this.shiftOn) return null; const n = {}; for (const s of this.slots) if (s.r && !s.r.core && s.type) { n[s.type] = (n[s.type] || 0) + 1; for (const r of s.lds) if (r) n.loader = (n.loader || 0) + 1; } for (const r of this.bench()) if (!KP[r.job] && n[r.cls]) n[r.cls] -= 2; let b = null; for (const k in n) if (n[k] > 0 && (!b || n[k] > n[b])) b = k; return b; },
  // 熬夜的守着守着就睡着了，几秒醒。尸潮刚来、尸墙高了、旁边有精神好的，醒得快
  dozeStep(dt) {
    if (this.phase !== 'night' || !this.shiftOn) { for (const s of this.slots) s.dz = 0; return; } const up = this.pile > .55 || this.rally > 0;
    for (const s of this.slots) { if (s.dz > 0) { s.dz = up || !s.r ? 0 : s.dz - dt; continue; } if (!s.r || s.r.core || up || this.enOf(s.r) >= 20) continue; s.dzT = (s.dzT ?? rr(6, 34)) - dt; if (s.dzT > 0) continue; s.dzT = rr(24, 48); let mate = 0; for (const d of [-1, 1]) { const q = this.slots[s.i + d]; if (q && q.row === s.row && q.r && !(q.dz > 0) && !this.tired(q.r)) mate = 1; } s.dz = rr(3.4, 6) * (mate ? .5 : 1); s.on = 0; this.emit('doze', { i: s.i }); }
  },
};
