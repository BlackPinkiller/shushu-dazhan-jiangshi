// 调试操作共用的状态变换。这里不依赖画面，和游戏共用同一份 Sim。
import { Sim, GUN, SUP, BOSS, FIELD, LANES, clamp, wallHOf, partNight } from './sim.js';
import { FOES } from './foe.js';
import { KD, KDN } from './foe2.js';
import { tough } from './elite.js';
import { gateOf } from './bossact.js';
import { SKW } from './support.js';
import { SEAT, XPH, moraleNeed, moraleScore } from './rats.js';
import { JOBS, SLV } from './jobs.js';
import { CLB } from './hold.js';
import { BLD, baseOf, FORD, OPEN } from './site.js';
import { PLANS as MODS } from './retrofit.js';
import { CLEAR } from './lot.js';
import { resolveLot } from './placement.js';
import { PLANS } from './defense.js';
import { INDUSTRY } from './industry.js';
import { POSTS, ONLINE } from './outposts.js';
import { PLACE } from './scout.js';
import { strayed } from './stray.js';
import { REL } from './trade.js';
import { TUT, FREE } from './goal.js';

export function check(ok, msg) { if (!ok) throw Error(msg); }

// 页面、画面和碰撞线程都持有原实例或内存。换档时保留这些引用，清掉上一局临时字段。
export function replaceSim(s, next) {
  s.reap(); s.leaveBattle();
  const keep = new Set(['B','X','cols','own','twin','bruteHit','capM','capD','spawnX','viewR','uid','freed']);
  s.trod.fill(0);
  const occupied = s.slots.map(q => [q.r, q.lds[0]]);
  for (const k of Object.keys(s)) {
    if (keep.has(k) || ArrayBuffer.isView(s[k]) && ArrayBuffer.isView(next[k])) continue;
    delete s[k];
  }
  for (const k of Object.keys(next)) if (!(k in s)) s[k] = next[k];
  s.setCap(); s.mySync(); s.ev.length = 0;
  s.slots.forEach((q,i) => {
    if (q.r || occupied[i][0]) s.emit(q.r ? 'man' : 'unman', {i});
    if (q.lds[0] || occupied[i][1]) s.emit(q.lds[0] ? 'manld' : 'unmanld', {i,j:0});
  });
  s.emit('day', {won:true,n:s.night});
}
export function restart(s, title) {
  replaceSim(s, title ? new Sim() : new Sim().introSkip());
  if (title) {
    title.init({sim:s,cam:{p:0}});
    title.hand();
  }
}
export function jump(s, n) {
  // 过场已经判定胜负，leaveBattle 只结算这一次。普通跳夜不走失守结算。
  const was = s.phase;
  s.leaveBattle();
  s.bossQ.length = s.bossK = s.lose2 = 0;
  s.night = n; s.setNight(); s.wx.moon = 0; s.wxDay(); s.prepareDay(); s.setCap();
  s.cyc0 = s.playT; s.usedN = {ammo:0,shell:0};
  if (was === 'night') s.emit('day', {won:true,n});
}
export function night(s) {
  if (s.phase === 'night') return;
  if (s.phase !== 'day') s.leaveBattle();
  s.startNight();
}
function upcoming(s) {
  for (const k of ['small','el','birds']) s.plan[k] = s.plan[k].filter(v => v.t > s.pt);
  s.boltQ = s.boltQ.filter(t => t > s.pt);
  s.partK = partNight(s.hourN) * (s.adv ? 1 : .8) / s.plan.all;
}
export function weather(s, k) {
  s.wx.L[s.night] = k;
  s.wx.moon = k === 'blood' ? 0 : s.night;
  s.wxSet(); s.boltQ.length = 0;
  if (s.phase === 'night') {
    if (!!s.plan.moon !== (k === 'blood')) s.replan();
    s.wxNight(); upcoming(s);
  } else s.replan();
}
export function clock(s, phase, sec) {
  if (phase === 'day') {
    if (s.phase !== 'day') jump(s, s.night);
    s.pt = Math.min(sec,s.dayLen - .01);
  } else {
    night(s);
    if (sec < s.pt) {
      clear(s, false); s.replan(); s.wxNight(); s.bell = s.horde = false;
      s.bossUp = false;
    }
    s.pt = Math.min(sec,s.plan.T + s.plan.late + s.lag - .01);
    s.nightAt = s.t - s.pt;
    upcoming(s);
    s.phaseStep(0); s.bossStep(0);
  }
  s.enF = Math.min(1,s.pt / (phase === 'day' ? s.dayLen : s.plan.T));
  return '第 ' + s.night + ' 夜　' + (phase === 'day' ? '白天 ' : '夜晚 ') + s.pt.toFixed(1) + ' 秒';
}
export function recount(s) {
  s.alive = 0;
  for (let i = 0; i < s.n; i++) if (!s.st[i]) s.alive++;
  const n = s.B.scan(s.n,0);
  s.el.length = 0;
  for (let i = 0; i < n; i++) s.el.push(s.odd[i]);
}
export function clear(s, end = true) {
  s.boss = null;
  for (let i = s.n - 1; i >= 0; i--) s.del(i);
  for (const k of ['el','mobs','birds','hurl','rocks','queue','acid','tops','gasQ']) if (s[k]) s[k].length = 0;
  s.burnOwners?.clear(); s.cs.fill(0); s.top.fill(0); s.hotC[0] = 0;
  s.alive = s.nigh = s.gridN = s.over = s.pile = s.gone = s.fogT = s.clr = 0;
  for (const o of s.slots) { o.eye = 0; o.ti = o.tid = -1; o.tb = null; }
  if (end) {
    s.bossQ.length = 0; s.bossUp = true;
    s.plan.small.length = s.plan.el.length = s.plan.birds.length = 0;
    if (s.phase === 'night') s.horde = s.bell = true;
  }
}
export function dawn(s) {
  if (s.phase === 'lost' || s.phase === 'dawn') return s.leaveBattle();
  night(s); clear(s); s.pt = s.plan.T + s.plan.late + s.lag; s.phaseStep(0);
}
function bossIndex(s) {
  for (let i = 0; i < s.n; i++) if (s.id[i] === s.boss.id && !s.st[i]) return i;
  return -1;
}
export function boss(s, k) {
  night(s);
  const b = s.boss;
  check(!BOSS[k].ty || s.n < s.cap || b && !b.bird, '战场已满');
  if (b?.bird) {
    const i = s.birds.indexOf(b.bird);
    if (i >= 0) s.birds.splice(i,1);
  } else if (b) {
    const i = bossIndex(s);
    if (i >= 0) { s.del(i); s.gridN = 0; }
  }
  s.bossQ = [{k,t:0,n:s.night,hp:1}]; s.bossK = s.night;
  s.bossUp = true; s.spawnBoss(s.bossQ[0]);
}
export function blood(s, pct) {
  const b = s.boss;
  check(b, '首领尚未出现');
  const i = bossIndex(s);
  check(b.bird || i >= 0, '首领已离场');
  const hp = Math.max(1, Math.round(b.mhp * pct / 100));
  if (b.bird) b.bird.hp = hp;
  else s.hp[i] = hp;
  b.hp = hp; b.ph = gateOf(b.k).findIndex(v => hp > b.mhp * v);
  b.ch = b.hearth = null; b.roar = b.sta = b.rush = b.ram = 0;
  if (b.k === 2) s.vr[i] = +!!b.ph;
  if (b.k === 9) b.bare = +!!b.ph;
}
export function spawn(s, key, n) {
  night(s);
  if (['crow','vult','float'].includes(key)) {
    const was = s.wk.nofly;
    try { s.wk.nofly = 0; s.flock({c:0,v:0,g:0,[{crow:'c',vult:'v',float:'g'}[key]]:n}); }
    finally { s.wk.nofly = was; }
    return;
  }
  if (key === 'throw' || key === 'drop') {
    const fly = key === 'throw';
    for (let j = 0; j < n; j++) s.hurlNew({T:fly ? 1.8 : .85, arc:fly ? 150 : 0,
      x0:fly ? 510 : -15, y0:s.wallH + (fly ? 15 : 185), z:(j + .5) / n, x1:-32, v:j % 8});
    return;
  }
  check(s.n + n <= s.cap,'超出同屏上限');
  const kd = KDN[key], f = FOES[key], ty = kd ? KD[kd].base : f.ty;
  for (let j = 0; j < n; j++) {
    const i = f.c === 'n' ? s.add(ty,s.spawnX + Math.random() * 260,Math.floor(Math.random() * LANES)) : s.spawnElite(ty);
    if (kd) {
      s.kdSet(i,kd);
      if (KD[kd].el && ty < 4) s.hp[i] = s.mhp[i] = s.mhp[i] * Math.max(.5,1 / tough(s.lv));
    }
  }
}
export function mob(s, bk, tr) {
  night(s); check(s.n + 8 <= s.cap,'战场已满');
  s.mobGo({bk,tr});
}
export function cooldown(s) {
  for (const k in s.cd) s.cd[k] = 0;
  for (const r of [s.me,...s.rats]) r.ac = 0;
  s.musC = s.linkUntil = s.nextDispatch = s.dispatchCheck = 0; s.called = {};
  if (s.boss) delete s.boss.supportPhase;
}

// 降级后处理被撤掉的岗位，也处理临时借去施工的鼠鼠。
function staff(s) {
  for (const k in SEAT) {
    if (k === '工地' || k === '探索队') continue;
    for (const r of s.staff(k).slice(s.seatCap(k))) {
      if (r.at === '工地') r.bk0 = '';
      else if (r.out) r.bk1 = '';
      else s.free(r);
    }
  }
}
export function wall(s, lv) {
  if (s.upOf('wall')) s.upDrop('wall');
  const prev = s.wall;
  s.wall = lv; s.wallH = wallHOf(lv);
  s.deck = s.deck.filter(k => SKW[k] <= lv);
  s.skNew(prev,lv);
  for (const q of s.fslots) if (q.type && (!s.fldOpen(q) || s.fldWhy(q.type))) field(s,q.i,'',0);
  staff(s); s.emit('wall',{lv});
}
export function field(s,i,k,lv) {
  const q = s.fslots[i];
  if (k && s.wall < Math.max(q.w,FIELD[k].unlock)) wall(s,Math.max(q.w,FIELD[k].unlock));
  Object.assign(q,{type:k || null,lv:k ? Math.min(lv,FIELD[k].lv.length) : 0,cd:0,armed:1,on:0});
}
export function damage(s,pct) {
  if (pct) { night(s); s.god = 0; }
  s.dent = pct / 100;
  if (pct === 100) s.breachStep(0);
  else {
    for (let i = 0; i < s.n; i++) if (s.tp[i] === CLB) s.tp[i] = 0;
    s.brZ = -1; s.brT = s.gone = 0;
  }
}
export function muster(s,n) {
  night(s); s.musEnd(); s.musC = 0;
  if (n) s.folk = Math.max(s.folk,n * 8);
  if (!s.musR.length && !s.milN) s.folk = 8;
  s.folkStep(0); s.muster();
}

// 施工、改造、开拓共用完工逻辑。没有工人也能完成，不推进其他工地。
export function finish(s, k) {
  const list = s.ups.filter(u => !k || u.k === k);
  check(list.length,'没有施工中的项目');
  for (const u of list) u.left = 0;
  s.upStep(0);
  if (list.some(u=>u.k==='wall')) s.wallH = wallHOf(s.wall);
}
export function expand(s, n) {
  if (s.upOf('land')) finish(s,'land');
  if (s.landLevel < n) { s.landLevel = n; s.emit('cleared',{lv:n}); }
  return '已开拓 ' + s.landLevel + ' 段';
}
export function build(s,k,lv) {
  const d = BLD[k], base = baseOf(k);
  if (!lv && s.upOf(k)) {
    s.upDrop(k);
    if (!s.bLv(k)) return;
  } else if (s.upOf(k)) finish(s,k);
  if (!lv) {
    if (k === 'farm') { delete s.b.farm; delete s.mods.farm; }
    else {
      const why = s.razeWhy(k);
      check(!why,why); s.raze(k);
    }
  } else {
    check(s.bLv(k) || s.canMore(k),'请先建造前一座');
    if (!d.fix && s.at_[k] === undefined) {
      const i = s.buildPlaces(k).findIndex(Boolean);
      const lot = i >= 0 && resolveLot(s,k,d.S,i);
      check(lot,'没有空位，请开拓或拆除建筑');
      s.at_[k] = lot.id; s.lotXY[lot.id] = lot.p;
    }
    s.b[k] = Math.min(lv,d.L.length);
    if (base === 'shop') s.milestones.devices = 1;
    if (k === 'fire' && !s.welcomed) { s.welcomed = 1; s.invite(); }
    if (s.mods[k]) MODS[base]?.forEach((p,i) => { if (p.lv > lv) s.mods[k][i] = null; });
    s.emit('built',{k,lv:s.b[k]});
  }
  if (k === 'farm') s.plots.forEach((p,i) => { if (!s.plotOn(i)) s.plots[i] = {c:'',g:0}; });
  staff(s);
}
export function completeCamp(s) {
  if (s.ups.length) finish(s);
  expand(s,CLEAR.length);
  const skipped = [];
  for (const k in BLD) if (s.bLv(k) || !BLD[k].of && !BLD[k].no) {
    if (!s.bLv(k) && !BLD[k].fix && !s.buildPlaces(k).some(Boolean)) skipped.push(BLD[k].n);
    else build(s,k,BLD[k].L.length);
  }
  return skipped.length ? '没有空位　' + skipped.join('、') : '各类建筑已满级';
}
export function refit(s,k,id) {
  const base = baseOf(k), p = MODS[base]?.find(p => p.options.some(o => o.id === id));
  check(p,'请选择对应的建筑');
  if (s.upOf(k)) finish(s,k);
  if (s.bLv(k) < p.lv) build(s,k,p.lv);
  if (s.modOn(id,k)) return '已安装';
  if (base === 'shop' && p.expand) for (const j of s.jobsAt(k)) {
    const m = s.workFactor(j.k === 'kit' ? 'ammo' : j.k,k);
    j.w /= m; j.left /= m;
  }
  s.finishMod({k,mod:id}); s.milestones.refit = 1;
}
export function crop(s,i,c) {
  if (!s.plotOn(i)) build(s,'farm',OPEN.findIndex(n => n > FORD.indexOf(i)));
  const p = s.plots[i];
  if (p.c !== c) p.sd = 0;
  p.c = c; p.g = 1;
  s.reap1(i);
}
export function adjust(o,k,n) {
  o[k] = clamp((o[k] || 0) + n,0,1e9);
  return '已拥有 ' + +o[k].toFixed(2);
}

export function rat(s,id) {
  const r = s.ratOf(+id);
  check(r,'请选择鼠鼠'); check(!r.out && !r.rt,'外出或重学中');
  return r;
}
export function grade(s,r,lv) {
  const job = r.job || '步兵';
  if (!r.me) r.main = job;
  r.px[job] = XPH[lv]; s.regrade(r);
  r.sk.length = Math.min(r.sk.length,s.slots4(r)); s.renameSk(r);
  if (!r.me) r.mor = r.meal ? moraleScore(r,r.meal) : moraleNeed(r);
  if (s.auto.learn) s.autoPick(r,false);
}
export function points(s,r,n) {
  if (s.auto.learn) s.setAutoLearn(false,false);
  const have = Math.min(4 - n,r.sk.length), total = have + n;
  const lv = total === s.slots4(r) && r.lv ? r.lv : total ? SLV[total - 1] : 1;
  grade(s,r,lv); r.sk.length = have; s.renameSk(r);
}
export function teach(s,r,key) {
  const [job,t,i] = key.split('/');
  check(!!r.me === (job === '指挥官'),'请选择对应的鼠鼠或指挥官');
  if (!r.me && r.job !== job) s.setSpecialty(r,job);
  if (r.lv < SLV[t]) grade(s,r,SLV[t]);
  const T = JOBS[job].T, prev = r.sk.slice();
  r.sk.length = Math.min(r.sk.length,+t);
  const end = Math.max(+t + 1,prev.length);
  for (let j = r.sk.length; j < end; j++) {
    const n = j === +t ? T[j][i][0] : prev[j] || T[j][0][0];
    check(s.learn(r,n,false),'暂时无法学会');
  }
}
export function wound(s,r,n) {
  if (!n) {
    if (r.hurt) s.well(r);
    r.hp = r.en = 100; r.hurt0 = 0;
    return;
  }
  if (r.at === '工地') {
    const u = s.ups.find(v => v.cr.includes(r.id));
    if (u) s.crew(u,u.cr.filter(id => id !== r.id));
  }
  if (!r.hurt) {
    const saved = s.saved;
    s.saved = s.night; s.injure(r); s.saved = saved;
    s.standIn(r);
  }
  r.hurt = r.hurt0 = n; r.heal = 0; r.sev = +(n > 2);
}
export function morale(s,r,n) {
  // 满餐按两种食物的份额折算，重读和切换职业仍能从上餐还原。
  const a = n / 12, items = {};
  if (a) items.pumpkin = a;
  if (a < 1) items.raw_carrot = 1 - a;
  r.meal = s.mealOf(items,1,{},1);
  r.mor = moraleScore(r,r.meal);
}

function forget(s,key) {
  delete s.pts[key]; delete s.lackB?.[key]; delete s.relays.pending?.[key];
  if (s.cur === key) s.cur = null;
  if (s.cur2 === key) s.cur2 = null;
}
export function research(s,key) {
  check(key,'没有在研项目');
  const p = PLANS[key] || INDUSTRY[key];
  if (p) {
    if (p.pre && !s.plans[p.pre]) research(s,p.pre);
    if (p.other) { delete s.plans[p.other]; forget(s,p.other); }
    if (!s.plans[key]) {
      s.plans[key] = 1; s.checkRail(); s.emit('done',{id:key});
    }
  } else if (GUN[key] || SUP[key]) {
    s.unlock(key); delete s.frag[key];
  } else if (!s.labDone(key)) s.labFin(key);
  forget(s,key);
}
export function unlockAll(s,models) {
  const end = s.ev.length;
  for (const k in models) research(s,k);
  // 不让主循环为每张图纸分别存档、播放音效。
  s.ev.splice(end);
}
export function orderDone(s,j) {
  check(j && s.jobs.includes(j),'没有订单');
  s.jobDone(j);
  if (--j.n > 0) { j.m++; j.left = j.w * (1 - Math.min(.4,j.m * s.shopFx(s.siteOf(j),'line'))); }
  else s.jobs.splice(s.jobs.indexOf(j),1);
}
export function storeGun(s,g,n,q) {
  for (let i = 0; i < n; i++) {
    s.itNew(g,q,q === 4 ? {sp:'barrel',by:s.me.n} : {});
    s.made[g] = (s.made[g] || 0) + 1; s.madeN++;
  }
  if (SUP[g]) s.supGet(g);
  return '已拥有 ' + s.ownN(g) + ' 件';
}
export function discover(s,pl) {
  if (!s.bLv('radio') && !s.oldMap) build(s,'radio',1);
  if (!s.newP.includes(pl)) s.newP.push(pl);
}
export function market(s) {
  if (!s.mk.on) { discover(s,'bridge'); s.tradeOpen(); }
  s.restock(); s.mk.cash = s.mkCap; s.mk.dn = {};
}
export const bond = n => REL[n] || 0;
export function post(s,k,online) {
  const p = POSTS[k];
  discover(s,p.pl);
  s.kn[p.pl] = s.kn[p.pl] || 1;
  s.postVisit(p.pl);
  if (s.posts[k] === ONLINE) return '已修复';
  s.posts[k] = 1;
  if (!online) return;
  if (k === 'railgun') {
    s.relays.identified = s.relays.tug = 1;
    research(s,'hoist'); research(s,'foundry');
  }
  const j = s.postOrder(k);
  if (j) orderDone(s,j);
  else s.restoreDone(k);
}
export function support(s,id,mode) {
  if (mode === 'give') {
    if (!s.bLv('radio')) build(s,'radio',1);
    if (id === 'gustav' && s.linked(id) && s.inv.some(it=>it.g===id)) return support(s,id,'fix');
    if (id === 'gustav' && !s.linked(id)) post(s,'railgun',true);
    else { s.itNew(id,2); s.loadFor(id).stock++; }
    s.useSup(id);
  } else {
    const list = s.inv.filter(q => q.g === id);
    check(list.length,'尚未拥有');
    for (const it of list) {
      const j = s.jobs.find(v => v.k === 'fix' && v.u === it.u);
      if (j && mode === 'fix') orderDone(s,j);
      else {
        if (j) s.jobDrop(j.id);
        it.hp = mode === 'fix' ? 100 : 0; it.fx = 0;
      }
    }
    if (mode === 'fix') s.useSup(id);
  }
  return '完好 ' + s.ownN(id) + '　损坏 ' + s.brokeN(id);
}

export function out(s,i) {
  const q = s.sqs[i];
  check(q?.st === 'out' && q.G,'小队未出发');
  return q;
}
export function send(s,i,pl) {
  const q = s.sqs[i];
  check(q.st === 'home' && !q.res,'请先结算小队战报');
  check(!i || s.rats.length >= 20 || s.sqMax > 1,'第二队未解锁');
  const r = s.rats.find(r => !r.out && !r.hurt && !r.rt && !r.sub && r.at !== '工地' && !s.musL.some(m => m.r === r));
  check(r,'没有可出发的鼠鼠');
  check(s.phase !== 'lost','失守中');
  discover(s,pl);
  const o = {i,pl,ids:[r.id],cart:'none',stay:2,spirit:'plan',kit:{food:Math.min(6,Math.floor(s.amountOf('food')))}};
  const why = s.leave(o); check(!why,why);
}
// 把小队拨到出门第 h 小时
export const skip = (s,q,h) => { q.adv = (q.adv || 0) + Math.max(0, h - s.sqH(q)) / 24; s.sqH(q); };
export function back(s,i) {
  const q = out(s,i); s.sqGo(q, 1e5); skip(s,q,q.G.H); s.home(q);
}
export function arrive(s,i) {
  const q = out(s,i), here = () => q.G.acts.find(a => a.at === 'in');
  let h = s.sqH(q); while (!here() && !q.G.done) s.sqGo(q, h += 4);
  check(here(),'行程已中断'); skip(s,q,here().t);
  return '已赶路 ' + s.sqNow(q) + ' 夜';
}
export function missing(s,r,pl,w = 0) {
  check(!r.sub && !r.bk && !r.hurt && r.at !== '工地' && !s.musL.some(q => q.r === r),'请先让鼠鼠休息');
  discover(s,pl);
  for (const q of s.sqs) if (q.ids.includes(r.id)) {
    s.autoStop(q,'队员失踪'); q.ids = q.ids.filter(id => id !== r.id);
  }
  s.free(r); r.gun = r.side = r.am = 0;
  s.rats.splice(s.rats.indexOf(r),1);
  const q = strayed(r,pl,s.cyc); q.t -= w; q.c -= w; s.lostL.push(q);
}
export function recover(s) {
  check(s.lostL.length,'没有失踪的鼠鼠');
  for (const q of [...s.lostL]) {
    const w = s.cyc > q.c ? s.cyc - q.t : 0;
    s.strayBack(q,w);
    s.engrave(q.r,w ? 'wild' : 'back',{place:PLACE[q.pl].n,count:w});
  }
}
export function goals(s,n) {
  s.guideV = 4; s.gdone = {};
  TUT.slice(0,n).forEach(group => group.forEach(g => { s.gdone[g.id] = 1; }));
  for (let i = 0; i < n - TUT.length && i < FREE.length; i++) s.gdone['f' + i] = 1;
  if (n && n < TUT.length) s.emit('chapter',{stage:n});
}
