// 走散的鼠鼠：12 夜里到那儿开始搜，搜上几处准能找到；过了就在外头自己流浪，去那一带搜还有机会碰上，在外头越久越能干（碰上的机会不跟着涨）。
// 流浪以后界面上一个字都不提（12-31 她：“没有UI提示, 只有后期去了失踪地点才行, 像是一个惊喜”）；没过期的也只写“失踪”，不写剩几夜
// lostL 里一只一条：r 本人、pl 走散的地方、t 哪一夜得到的消息、c 到哪一夜算流浪、need 要搜几处、got 搜到第几处了、miss 流浪以后扑空几趟
import { rand } from './base.js';
import { XPH } from './jobs.js';
import { talentTier, moreTalent } from './rats.js';
export const NEAR = 12;
// 流浪几夜涨一品
const STEPS = [30, 70, 130];
export const grownBy = w => STEPS.filter(n => w >= n).length;
// 搜一处碰上的机会，一趟下来一成半左右；扑空一趟加一点。不跟流浪几夜走：越久越强已经是好处了，再越久越容易碰上，就成了放着不找最划算（12-31 她指出来的）
export const odds = (miss = 0) => Math.min(.12, .045 + .008 * miss);
export const strayed = (r, pl, cyc) => ({ r, pl, t: cyc, c: cyc + NEAR, need: 1 + (rand() * 4 | 0), got: 0, miss: 0 });
// 出发时带上：那儿还有谁没找着。别的小队已经碰上的不再找
export const seekers = (s, pl) => s.lostL.filter(q => q.pl === pl && !s.sqs.some(S => S.st === 'out' && S.G?.met?.some(m => m.f && m.id === q.r.id)))
  .map(q => ({ id: q.r.id, n: q.r.n, t: q.t, c: q.c, need: q.need, got: q.got, miss: q.miss }));
// 每搜完一处叫一次（贸易站是挨个摊子问）。结果记在 g.met，按夜数截得断，半路召回也对得上
export function seek(g, P) {
  if (!P.seek?.length) return;
  const at = g.sc && g.t0 !== undefined ? Math.floor(P.cyc + g.t0 + g.sc.t / 24) : P.cyc + g.nights, left = P.seek.filter(q => !q.done);
  for (const q of left) q.near ??= at <= q.c;       // 到那儿开始搜的时候没过期，这一趟就都算没过期
  const near = left.filter(q => q.near), first = near[0];
  if (first) {
    first.got++;
    if (first.got < first.need) {
      g.met.push({ night: g.nights, id: first.id });
      const close = first.need - first.got === 1;
      if (close || !first.seen) g.log.push({ k: 'stray', night: g.nights, n: first.n, close: +close });
      first.seen = 1;
    } else {
      for (const q of near) { q.done = 1; g.met.push({ night: g.nights, id: q.id, f: 1 }); }
      g.log.push({ k: 'reunion', night: g.nights, L: near.map(q => q.n) });
    }
  }
  // 流浪的：手动去才碰得上，一趟最多一只
  if (P.auto || g.met.some(m => m.w)) return;
  const wild = left.filter(q => !q.near);
  for (const q of wild) if (!q.tried) { q.tried = 1; g.met.push({ night: g.nights, id: q.id, m: 1 }); }
  const hit = wild.find(q => rand() < odds(q.miss));
  if (hit) { hit.done = 1; g.met.push({ night: g.nights, id: hit.id, f: 1, w: at - hit.t }); g.log.push({ k: 'reunion', night: g.nights, L: [hit.n], w: at - hit.t }); }
}
export const Stray = {
  // 两队同去一处找：另一队搜过几处都算数，它找着了这一队就不找了。已经归队的也不找了
  strayShare(S) {
    for (const q of S.G.p?.seek || []) {
      if (q.done) continue;
      if (!this.lostL.some(o => o.r.id === q.id)) { q.done = 1; continue; }
      for (const o of this.sqs) {
        if (o === S || o.st !== 'out' || !o.G?.met) continue;
        const L = o.G.met.filter(m => m.id === q.id), n = L.filter(m => !m.m).length, was = q.by?.[0] === o.c0 ? q.by[1] : 0;
        if (L.some(m => m.f)) q.done = 1;
        else if (n > was) { q.got = Math.min(q.need - 1, q.got + n - was); q.by = [o.c0, n]; }
      }
    }
  },
  // 地图上那个地点挂谁的头像：没过期，也没被外面的小队找到
  strayAt(k) {
    if (!this.lostL.length) return [];
    const met = new Set(this.sqs.flatMap(S => S.st === 'out' ? (this.sqGo(S), S.G?.met || []).filter(m => m.f && m.t <= S.hi).map(m => m.id) : []));
    return this.lostL.filter(q => q.pl === k && this.cyc <= q.c && !met.has(q.r.id)).map(q => q.r);
  },
  // 小队到家：找着的归队，没找着的记下搜到哪一步。who 是战报上要列的
  strayHome(S, who) {
    const G = S.G;
    // 改版以前就在路上的小队照老规矩：搜过那儿就算找到
    if (!G.met) G.met = G.spots ? this.lostL.filter(q => q.pl === S.pl && this.cyc <= q.c).map(q => ({ night: 0, id: q.r.id, f: 1 })) : [];
    for (const q of this.lostL.filter(q => q.pl === S.pl)) {
      const L = G.met.filter(m => m.id === q.r.id), hit = L.find(m => m.f);
      if (hit) who.push([q.r.id, q.r.n, this.strayBack(q, hit.w || 0) ? 'wild' : 'back', hit.w || 0]);
      else { q.got = Math.min(q.need - 1, q.got + L.filter(m => !m.m).length); if (L.some(m => m.m)) q.miss++; }
    }
  },
  // 归队。w：在外头流浪了几夜，0 是没过期就找着的，带着伤
  strayBack(q, w) {
    const r = q.r;
    this.lostL.splice(this.lostL.indexOf(q), 1);
    this.recoverRat(r); this.renameSk(r);
    if (!w) { this.regrade(r); r.hurt = 2; r.heal = 0; return false; }
    const grade = Math.min(3, (r.grade || 0) + grownBy(w));
    // 脾气留着，另一样天赋换成在外头练出来的
    if (grade > (r.grade || 0) && !r.core) { r.grade = grade; const tier = grade === 3 ? 2 : 1; if (r.tr.length > 1 && talentTier(r.tr[1]) < tier) r.tr[1] = moreTalent(tier, r.tr[0]); }
    // 本行照练，侦察跟着长；不超过营地里最高的那只
    const top = Math.max(1, ...this.rats.filter(o => o !== r).map(o => o.lv || 0)), cap = top > 9 ? XPH[10] * 1.05 : XPH[top + 1] * .98, h = w * .16;
    const grow = (job, x) => { r.px[job] = Math.max(r.px[job] || 0, Math.min(cap, (r.px[job] || 0) + x)); };
    grow(r.job || '侦察', h); if (r.job && r.job !== '侦察') grow('侦察', Math.min(h * .4, (r.px[r.job] || 0) * .8));
    this.regrade(r);
    Object.assign(r, { at: '休息', bk: '', hurt: 0, sev: 0, heal: 0, hp: 100, en: 100 });
    if (this.auto.learn) this.autoPick(r, false);
    return true;
  },
};
