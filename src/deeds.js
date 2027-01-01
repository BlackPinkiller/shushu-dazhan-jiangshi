// 铭牌背面。按写入顺序淘汰，关卡夜数会倒退，故事的新旧只看实际过了几个昼夜。
import { heavy, atOf, nameOf } from './goods.js';
import { nightLen } from './stage.js';
import { XPH } from './rats.js';
import { safe } from './guard.js';

const weight = { boss:6, last:5, wild:5, save:4, back:4, find:3, make:3, rec:2, hurt:1 };
// 型号常以字母、数字开头或收尾，夹在汉字中间要空一格
export const spaced = (n, end) => (/^[A-Za-z0-9]/.test(n) ? ' ' : '') + n + (end && /[A-Za-z0-9]$/.test(n) ? ' ' : '');
export function deedText(d) {
  switch (d.k) {
    case 'boss': return '击毙' + d.name;
    case 'last': return '独守城墙到天亮';
    case 'save': return '从' + d.place + '救回' + d.name;
    case 'back': return '走散后从' + d.place + '归队';
    case 'wild': return '在' + d.place + '流浪 ' + d.count + ' 夜';
    case 'find': return '从' + d.place + '带回' + spaced(d.name);
    case 'make': return '造出杰作' + spaced(d.name);
    case 'rec': return '一夜击杀 ' + d.count;
    case 'hurt': return '重伤痊愈';
  }
}
export const freshDeed = (d, cycle) => cycle >= d.c && cycle - d.c <= 3;
const tally = r => r.tot ||= { trips:0, wounds:0, best:0 };

export const Deeds = {
  engrave(r, k, data = {}) {
    if (!r || r.mil || this.intro || this.openingDawn || this.watchBook?.opening) return;
    if (k === 'rec') {
      if (data.count < 100 || data.count * 5 < (r.tot?.best || 0) * 6) return;
      // 即使刻痕被更重的事挤掉，也保留个人纪录的门槛。
      tally(r).best = data.count;
    }
    const list = r.deeds ||= [], same = list.filter(d => d.k === k);
    if (same.length >= (k === 'rec' || k === 'hurt' ? 1 : 2)) list.splice(list.indexOf(same[0]), 1);
    list.push({ k, n:this.dawnNight ?? this.night, c:this.dawnNight == null ? this.cyc : this.cyc - 1, ...data });
    if (list.length > 5) {
      const light = list.reduce((a,b) => weight[a.k] <= weight[b.k] ? a : b);
      list.splice(list.indexOf(light), 1);
    }
  },
  woundMark(r) {
    if (r && !this.intro && !this.openingDawn && !this.watchBook?.opening && !r.mil) tally(r).wounds++;
  },
  tripMarks(team, place, who, hv) {
    if (this.intro || this.openingDawn) return;
    let lead, level = -1;
    for (const m of team) {
      const gone = this.lostL.find(q => q.r.id === m.id)?.r, r = this.ratOf(m.id) || gone;
      if (!r) continue;
      tally(r).trips++;
      const sc = m.sc ?? this.lvOf(r, '侦察');
      if (r !== gone && sc > level) { lead = r; level = sc; }
    }
    for (const [id,name,type,count] of who) {
      if (type === 'back') {
        const r = this.ratOf(id);
        this.woundMark(r);
        this.engrave(r, 'back', { place });
      } else if (type === 'wild') this.engrave(this.ratOf(id), 'wild', { place, count });
      else this.engrave(lead, 'save', { place, name, id });
    }
    const best = hv.filter(([,id]) => heavy(id)).sort((a,b) => atOf(b[1]) - atOf(a[1]))[0];
    if (best) this.engrave(lead, 'find', { place, name:nameOf(best[1]), bp:best[0] === 'bp' });
  },
  watchWall() {
    if (!this.watchBook || this.intro) return;
    const w = this.watchBook;
    // 开局墙上本来就只有一两只，那不算独守。入夜时至少三只才记
    if (w.n0 == null) w.n0 = new Set(this.slots.flatMap(s => s.row === 'tower' ? [] : [s.r, ...s.lds]).filter(r => r && !r.mil)).size;
    if (w.n0 < 3) return;
    let only;
    // 双炮只数一只，临时上墙的自家鼠和装填手也在墙上。
    for (const s of this.slots) {
      if (s.row === 'tower') continue;
      for (let i = 0; i < 2; i++) {
        const r = i ? s.lds[0] : s.r;
        if (!r || r.mil || r.hurt || r.out) continue;
        if (only && only !== r) return;
        only = r;
      }
    }
    if (only) w.solo[only.id] = true;
  },
  // 击杀按开火者累计，换岗、敲铃、探索回营都不改变这份账。
  markKill(r, boss) {
    if (!r || r.mil || this.intro || this.quiet) return;
    if (boss) safe('首领经历', () => this.engrave(r, 'boss', { name:boss.name }));
    if (!this.watchBook) return;
    const kills = this.watchBook.kills;
    kills[r.id] = (kills[r.id] || 0) + 1;
  },
  closeWatch(won) {
    const w = this.watchBook;
    this.watchBook = null;
    if (!w || w.opening || this.intro || this.quiet) return;
    if (won) for (const id in w.solo) this.engrave(this.ratOf(+id), 'last');
    // 纪录只刻当夜打得最多的那只，不然后期人人都有一条。指挥官不跟鼠鼠比
    const top = Object.keys(w.kills).filter(id => +id !== this.me.id).sort((a,b) => w.kills[b] - w.kills[a])[0];
    if (top) this.engrave(this.ratOf(+top), 'rec', { count:w.kills[top] });
    if (won) for (const id in w.kills) if (+id !== this.me.id) { const r = this.ratOf(+id); if (r) r.kills = (r.kills || 0) + w.kills[id]; }
    this.me.kills += w.kills[this.me.id] || 0;
  },
  storyToday() {
    if (this.intro || this.openingDawn || !this.bLv('fire')) return null;
    let best = null;
    for (const r of this.rats) {
      if (r.out || r.hurt || r.rt || r.mil) continue;
      for (const d of r.deeds || []) {
        if (!freshDeed(d, this.cyc)) continue;
        const old = best?.deed;
        if (!old || weight[d.k] > weight[old.k] || weight[d.k] === weight[old.k] && d.c >= old.c)
          best = { rat:r, deed:d, job:r.job };
      }
    }
    return best;
  },
  storyDay() {
    safe('讲故事', () => {
      const story = this.storyToday();
      if (!story?.job) return;
      let left = 4;
      const h = nightLen(this.hourN) / 7200;
      for (const r of this.rats) {
        if (r === story.rat || r.hurt || r.out || r.rt || Object.values(r.px).some(x => x >= XPH[3])) continue;
        this.gain(r, story.job, h);
        if (!--left) break;
      }
    });
  },
};
