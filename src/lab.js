import { PLANS as DEFENSE } from './defense.js';
import { BRANCHES,INDUSTRY } from './industry.js';
import { SUP } from './support.js';
import { siteKey } from './outposts.js';
import { MAPID, MAP, open, isHere } from './realm.js'; import { MAPOF } from './arsenal.js'; import { POSTS } from './outposts.js'; import { PLACE } from './scout.js';
const PLANS={...DEFENSE,...INDUSTRY};
// 研究所：武器一把把画，枪有了才研究它的特殊弹药。研究出来的是图纸，东西还得工坊造。挂在 Sim 上用
import { moraleOf } from './rats.js'; import { GUN } from './arms.js'; import { rand, clamp } from './base.js'; import { RL, atOf, lineOf, clsOf, jobOf, nameOf, heavy } from './goods.js';
// 一份研究要多少活：那时候的研究所大约正好在 AT 那个钟点画完。SPD 是第几小时研究所大概多快（1 = 一只没练过的）。几条线到手的钟点常常挤在一起，一件多少活取前后五件的平均，不然挨着别人的那把几乎白送
export const LAB = {}, ST = MAPID === 'bay' ? [[0, 1.1], [2, 1.4], [4, 1.9], [9, 3.4], [18, 5], [31, 7]] : [[0, 1.6], [2, 2.4], [5, 3.4], [10, 5], [16, 7.5], [23, 10]].map(([h, v]) => [MAP.h0 + h, v]), SPD = h => {        // 每到一个新据点研究所从头盖，头几样给得快
   let i = 0; while (i < ST.length - 2 && h > ST[i + 1][0]) i++; const [a, x] = ST[i], [b, y] = ST[i + 1]; return x + (y - x) * Math.max(0, Math.min(1, (h - a) / (b - a))); };        // 前面几张图落下的照刚到时的速度算
{ const L = RL.filter(l => !l.out).flatMap(l => l.G).sort((a, b) => atOf(a) - atOf(b)); let t = .3; const D = L.map(id => { const d = Math.max(.12, Math.min(2.6, atOf(id) - t)); t = Math.max(t, atOf(id)); return d; }), n4 = L.findIndex(id => atOf(id) > 4); L.forEach((id, i) => { const W = i < n4 ? [D[i]] : D.slice(Math.max(n4, i - 2), i + 3); LAB[id] = Math.round(W.reduce((a, b) => a + b, 0) / W.length * 3600 * SPD(atOf(id)) * .5); }); for (const l of RL) for (const id of l.G) { const h = atOf(id), b = Math.min(1.5, .09 + h * .028) * 3600 * SPD(h); GUN[id].ammo.forEach((q, k) => { if (k) LAB[id + ':' + k] = Math.round(b * (.5 + .14 * k)); }); } for (const id in GUN) if (GUN[id].bp && isHere(id)) GUN[id].ammo.forEach((q, k) => { if (k) LAB[id + ':' + k] = Math.round((.09 + atOf(id) * .028) * 1800 * SPD(atOf(id))); }); }
for (const [id, p] of Object.entries(PLANS)) LAB[id] = p.work;
for(const id of Object.keys(BRANCHES)){
  if(!SUP[id]||!open(id))continue;
  const h=atOf(id);
  LAB[id]=Math.round((.15+h*.012)*3600*SPD(h));
}
const labHour = id => PLANS[id]?.at ?? atOf(id);
export const HIGH = 18;        // 第几小时往后的算高级项目，要科学家
const split = key => { const [id, k] = key.split(':'); return [id, +k || 0]; };
export const Lab = {
  labInit() { this.cur = null; this.pts = {}; this.cur2 = null; this.labQ = []; },
  labName(key) { if (PLANS[key]) return PLANS[key].name; const [id, k] = split(key); return nameOf(id) + (k ? ' ' + GUN[id].ammo[k].name : ''); }, labOf: split,
  labDone(key) { if (PLANS[key]) return !!this.plans[key]; const [id, k] = split(key); return k ? this.amHas(id, k) : this.know(id); },
  // 能不能研究，不能就说缺什么。到了新据点，当地的头一样不用先补完上一张图剩下的
  labWhy(key) {
    const parents=BRANCHES[key];
    if(parents){
      if(this.know(key))return '已解锁';
      if(!this.bLv('shop'))return '需要工坊';
      if(this.ownN(key)||this.brokeN(key)||this.relays.finds?.[key]?.prototype)return '';
      if(parents.length)return parents.some(id=>this.know(id))?'':'先研究 '+parents.map(id=>SUP[id].btn.replace('<br>','')).join(' 或 ');
      if(key==='bertha'&&!this.plans.hoist)return '需要重型起吊';
      const site=siteKey(SUP[key]),at=POSTS[site];
      if(at?.m===MAPID&&!this.posts[site])return '探索'+PLACE[at.pl].n;
      return '';
    }
    const p = PLANS[key];
    if (p) {
      if (this.plans[key]) return '已解锁';
      if (key==='haul' && MAPID==='bay' && !this.relays.rail)return '尚未发现货运站';
      if (key==='siding' && !this.relays.identified)return '尚未发现列车炮';
      if (key==='propellant' && !this.know('nbw41') && !this.ownN('katyusha'))return '需要火箭炮技术';
      if (key==='aviation' && !this.know('il2') && !this.sup.air)return '需要航空技术';
      if (p.other && this.plans[p.other]) return '已选' + PLANS[p.other].name;
      if (!this.bLv('shop')) return '需要工坊';
      if (p.pre && !this.plans[p.pre]) return '先研究' + PLANS[p.pre].name;
      return '';
    }
    const [id, k] = split(key), i = lineOf(id), l = RL[i]; if (this.labDone(key)) return '已解锁'; if (k) return this.know(id) || this.ownN(id) ? '' : '先解锁武器'; if (GUN[id].bp || l?.out) return '需要图纸'; const prev = l.G[l.G.indexOf(id) - 1]; return prev && MAPOF[prev] === MAPOF[id] && !this.know(prev) ? '先解锁 ' + nameOf(prev) : ''; },
  labOn() { return this.bLv('lab') > 0; }, bookOf(key) { const [id, k] = split(key), h = labHour(id); return h < 8 ? 0 : Math.round((1 + h / 14) * (k ? .5 : 1) * (1 - this.topFx('研究所', 'book'))); },
  // 一只研究员加多少，一样一样列出来
  labParts(r) { const a = [], l = this.lvOf(r, '研究'), g = this.lvOf(r, '工匠'), key = this.cur; a.push(['研究 ' + l + ' 级', l * 22]); if (g) a.push(['工匠 ' + g + ' 级', g * 5]); if (key) { const [id] = split(key), j = jobOf(id), v = this.lvOf(r, j); if (v) a.push([j + ' ' + v + ' 级', v * 6]); } if (r.sci) a.push(['科学家', 150 * (this.topFx('研究所', 'chief') ? 2 : 1)]); const m = moraleOf(r).speed; if (m) a.push(['士气', Math.round(m * 100)]); if (this.tired(r)) a.push(['疲劳', -25]); return a; },
  labOne(r) { return Math.max(.2, 1 + this.labParts(r).reduce((a, q) => a + q[1], 0) / 100); },
  get labSpd() { const L = this.crewAt('研究所'); let v = 0; for (const [r, , k] of L) v += this.labOne(r) * k; return v * this.mealK * (1 + (this.phase === 'night' ? this.topFx('研究所', 'night') : 0)) * (1 + this.topFx('研究所', 'team')) * (L.some(q => q[0].sci) ? 1.3 : 1) * (1 + .1 * Math.max(0, this.bMax('lab') - 1)); },
  // 这一项的倍率：超前太多慢、没科学家的高级项目慢、资料不够慢
  labBoost(key) {
    if (!this.kin('lab').some(k => this.mods[k])) return 1;
    const at = this.crewAt('研究所'), team = at.map(q => q[0]), local = at.map(q => q[1]);
    let base = 0, total = 0;
    team.forEach((r,i) => {
      const site = local[i], a = this.labOne(r) * at[i][2];
      let p = a * (1 + (split(key)[1] ? .25 * this.modOn('chem', site) : .15 * this.modOn('draft', site)));
      if (this.modOn('desk', site) && local.filter(k => k === site).length >= 3) p *= 1.2;
      if (this.modOn('archive', site) && team.some((q,j) => q.sci && local[j] === site)) p *= 1.25;
      if (this.phase === 'night') p *= 1 + .30 * this.modOn('nightlab',site);
      else p *= 1 + .20 * this.modOn('skylight',site);
      base += a; total += p;
    });
    return base ? total / base : 1;
  },
  labK(key) { const [id] = split(key), h = labHour(id), lead = Math.max(0, h - this.hourN * 1.06 - .35) / (.7 + .14 * this.hourN); // 已经缴获的原型能直接测绘。超前的支援研究有额外工时，但不会卡住研究队列数百小时。
    const support=SUP[id]||INDUSTRY[id], model=SUP[id]&&(this.ownN(id)||this.brokeN(id));
    const gap=model?0:support?Math.min(1.5,lead):lead;
    let v=1/(1+(this.topFx('研究所','ahead')?.35:1)*gap);
    if(h>=HIGH && !this.seated('研究所').some(r=>r.sci))v*=support?.6:.4;
    if(model)v*=2;
    if(id==='m240fr' && this.relays.survey)v*=1.6;
    if (this.matchOn(id)) v *= 1.25;
    v *= this.labBoost(key); if (this.lackB?.[key]) v *= .5; if (this.topFx('研究所', 'insp') && this.labPoints(key) < LAB[key] * .3) v *= 2; return v; },
  // 对口：研究所里有这个技能的，副专精正好用这种武器
  matchOn(id) { const j = jobOf(id); return !!j && this.seated('研究所').some(r => this.has(r, 'match') && r.job2 === j); },
  labPoints(key) { return this.pts[key] ?? this.relays.pending?.[key] ?? 0; },
  // 课题未开工时单独保存测绘成果，不提前消耗或免除开工资料。最后一步必须由研究员完成。
  fieldStudy(id,pct) {
    if(!SUP[id]||!LAB[id]||this.know(id))return 0;
    const before=this.labPoints(id), gain=Math.min(pct,Math.floor(100*(LAB[id]-1-before)/LAB[id]));
    if(gain<=0)return 0;
    const points=Math.ceil(LAB[id]*gain/100)+before;
    if(id in this.pts)this.pts[id]=points;
    else (this.relays.pending||={})[id]=points;
    return gain;
  },
  labT(key) { const v = this.labSpd * this.labK(key) * (this.cur2 && this.topFx('研究所', 'dual') && (key === this.cur || key === this.cur2) ? .6 : 1); return v > 0 ? (LAB[key] - this.labPoints(key)) / v : Infinity; },
  labBegin(key) {
    if (this.pts[key] !== undefined) return;
    this.pts[key] = this.labPoints(key);
    delete this.relays.pending?.[key];
    const b = this.bookOf(key);
    if (this.res.book >= b) this.res.book -= b;
    else (this.lackB ||= {})[key] = 1;
  },
  study(key) {
    if (!this.labOn() || this.labWhy(key) || this.cur === key) return false;
    this.labBegin(key);
    if (this.cur2 === key) this.cur2 = null;
    if (this.cur && !this.topFx('研究所', 'keep') && this.pts[this.cur] > 0) this.pts[this.cur] *= .85;
    this.cur = key;
    return true;
  },
  // 自己接着挑：手里正用的枪先研究弹药，再照到手时间往后排
  labNext(second = false) { let b = null, bs = 1e9; const use = {}; for (const s of this.slots) if (s.r && s.g) use[s.g] = (use[s.g] || 0) + 1; for (const key in LAB) { if (PLANS[key]?.other || key === (second ? this.cur : this.cur2) || this.labWhy(key)) continue; const [id, k] = split(key), h = labHour(id); let v = k ? Math.max(h, this.hourN) + .3 + k * .5 + (use[id] ? 0 : 5) : h; if (!k && MAPOF[id] && MAPOF[id] !== MAPID) v = this.hourN + 1 + h / 100; /* 本地的先来，别处剩下的有空再补 */ if (v < bs) { bs = v; b = key; } }
    if (b) this.labBegin(b);
    if (second) this.cur2 = b;
    else this.cur = b;
    return b;
  },
  labStep(dt) {
    if (!this.labOn()) return;
    const two = this.topFx('研究所', 'dual');
    if (this.cur2 && (!two || this.cur2 === this.cur || this.labDone(this.cur2))) this.cur2 = null;
    if (this.cur && this.labDone(this.cur)) this.cur = null;
    if (!this.cur && this.cur2) { this.cur = this.cur2; this.cur2 = null; }
    if (!this.cur && !this.labNext()) return;
    const sp = this.labSpd;
    if (!(sp > 0)) return;
    if (two && !this.cur2) this.labNext(true);
    const rate = this.cur2 ? .6 : 1;
    for (const slot of ['cur', 'cur2']) {
      const key = this[slot];
      if (!key) continue;
      const luck = rand() < this.topFx('研究所', 'luck') ? 2 : 1;
      this.pts[key] = (this.pts[key] || 0) + sp * this.labK(key) * rate * dt * luck;
      if (this.pts[key] >= LAB[key]) { this.labFin(key); this[slot] = null; }
    }
    if (!this.cur) {
      this.cur = this.cur2;
      this.cur2 = null;
      if (!this.cur) this.labNext();
    }
  },
  labFin(key) {
    if (PLANS[key]) {
      if (this.labWhy(key)) return;
      this.plans[key] = 1;
      if(INDUSTRY[key])this.checkRail();
      for (const k of [key, PLANS[key].other]) if (k) {
        delete this.pts[k];
        if (this.lackB) delete this.lackB[k];
      }
      this.emit('done', {id:key});
      return;
    }
    const [id, k] = split(key); delete this.pts[key]; if (this.lackB) delete this.lackB[key]; if (k) { (this.amk[id] ||= []).push(k); this.emit('done', { id, k }); } else this.unlock(id); },
  // 小队带回来的资料、样品直接顶一截进度
  labGift(v) { if (!this.cur) this.labNext(); if (!this.cur) return 0; const c = this.cur, n = LAB[c], a = Math.min(n * .5, v * SPD(this.hourN) * 60 * (1 + this.topFx('研究所', 'samp'))); this.pts[c] = Math.min(n - 1, (this.pts[c] || 0) + a); return a / n; },
};
