import { $, el, S, G, R, st, face, cur, bdOn, menuOn, scr, clamp, VW, VH, LO, PG } from './uikit.js';
import { SHX, SHY } from './base.js';
import { chapter, chatter, talkRoll } from './dialogue.js';
import { KIND, kindOf, bark, banter } from './barks.js';

let box, stumble, current, pending, gap = 6, turn = 0, still = 9, downs = 0;
const recent = [], said = [], next = {};          // said、next：打仗时说过的、每一类最早几时能再喊
const available = r => r && !r.hurt && !r.out && !r.rt;
const safe = ([x,y]) => x>145 && x<VW-145 && y>(LO ? x<300 ? 215 : 130 : x<415 ? 300 : 208) && y<VH-(LO ? 105 : 145);
// 跨场景按地图方向，同场景按镜头投影。只有气泡能完整放下时才跟随头顶。
// 头顶放不下、说话的在另一边：剧情照样从画面边上递过来，闲聊和道别不递（12-30 她要的），道别等看得见那只了再说
function locate(r) {
  const returning = G.scene.sq.find(m=>!m.out && m.id===r.id);
  if (returning) {
    if (cur==='camp' || !returning.a) return {right:true};
    const p = scr(returning.x,returning.y+42);
    return {point:safe(p) ? p : null, right:p[0]>VW/2};
  }
  const walking = G.yard.life.departing.find(f=>f.id===r.id);
  const wall = G.all.find(m=>m.actorId===r.id && m.act!=='gone') || !walking && G.yard.cooks.find(c=>c.id===r.id);
  const onWall = wall || S.slots.some(s=>s.r===r || s.lds.includes(r));
  if (cur==='camp' && onWall) return {right:true};
  if (cur!=='camp' && !onWall) return {right:false};
  let p, visible;
  if (onWall) {
    if (!wall) return {right:false};
    p = scr(wall.x + wall.z*SHX, S.wallH + wall.h + wall.dy + wall.z*SHY + 55);
    visible = wall.dy>=0 && !(wall.wait>0);
  } else {
    const f = walking || G.yard.life.L.find(q=>q.r===r);
    if (!f) return {right:false};
    p = scr(f.x,f.y+(f.up || 0)+42);
    visible = !f.hide && (f.walk || !['in','nap','sick'].includes(f.act));
  }
  return {point:visible && safe(p) ? p : null, right:p[0]>VW/2};
}
function ambient() {
  const battle = cur==='night';
  if (cur!=='camp' && (!battle || !S.alive)) return;
  const people = battle ? S.slots : G.yard.life.L;
  const speakers = people.filter(f=>available(f.r) && !f.r.mil && f.r!==S.me && !f.walk && locate(f.r).point);
  if (!speakers.length) return;
  const a = speakers[turn++ % speakers.length];
  const b = speakers.find(q=>q!==a && (battle ? Math.hypot(q.x-a.x,(q.z-a.z)*170) : Math.hypot(q.x-a.x,q.y-a.y))<145);
  const lines = battle ? banter(S,a,b,said) : chatter(a,b,recent,S.cyc);
  if (!lines.length) return;
  keep(battle ? said : recent,lines,battle ? 30 : 8);
  return {lines,ambient:true,battle};
}
function keep(L,lines,n) {
  L.push(...lines.map(l=>l.text));
  if (L.length>n) L.splice(0,L.length-n);
}
// 墙上出了事，当事那只喊一声，旁边的有时接一句。正赶上别的话没说完，等一会儿；过了一秒半就算了，不攒着补喊。
// 等的时候换了人、换了枪也算了，不能让接班的替他喊
let late = null;
const whose = e => { const s = e.i>=0 && S.slots[e.i]; return s ? s.r?.id+'/'+s.g : ''; };
const guard = () => S.slots.filter(s=>available(s.r) && !s.r.mil && s.r!==S.me && !s.du && locate(s.r).point);        // 民兵是临时的，没有头像
const crowd = {
  any:() => { const L = guard(); return L.length ? L[Math.floor(talkRoll()*L.length)].r : null; },
  near:r => { const s = S.slots.find(q=>q.r===r || q.lds.includes(r)), L = guard().filter(q=>q.r!==r); return !s ? L[0]?.r : L.sort((a,b)=>Math.hypot(a.x-s.x,(a.z-s.z)*170)-Math.hypot(b.x-s.x,(b.z-s.z)*170))[0]?.r; }
};
function shout(k,e,again) {
  const K = KIND[k], t = S.t;
  if (!K || cur!=='night' || !G.started || G.paused || S.intro || !S.alive) return;
  if (next[k]>t+K.cd+9) next[k] = 0;                 // 换了一局，表从头走
  if (next[k]>t) return;
  if (current && (!current.ambient || K.p<3 || (current.p || 0)>=3) || !current && still<(again ? .5 : [0,2.8,1,0][K.p])) { if (!late || K.p>=KIND[late.k].p) late = {k,e,t,w:whose(e)}; return; }
  if (talkRoll()>K.q) { next[k] = t+K.cd*.3; return; }
  const b = bark(S,k,e,crowd,said);
  if (!b || b.r.mil || !available(b.r) || !locate(b.r).point) return;
  next[k] = t+K.cd;
  const lines = [{id:b.r.id,text:b.t}];
  if (b.o && b.u) lines.push({id:b.o.id,text:b.u});
  keep(said,lines,30);
  current = {lines,battle:true,ambient:true,p:K.p};
}
function hide() {
  if (box) box.hidden = true;
}
export const Talk = {
  heard(e) { const k = e.i<0 ? '' : kindOf(e); if (k) shout(k,e); },
  relay(text,wall=false) {
    const crew=S.rats.filter(available);
    const pick=wall?crew.find(r=>S.onWall(r) && locate(r).point):crew.find(r=>r.at==='研究所')||crew.find(r=>r.at==='工坊');
    const r=pick||!wall&&crew[0];
    if(!r)return;
    const lines=text.split('\n').map((v,i)=>({id:(i&&crew.find(q=>q!==r)||r).id,text:v}));
    current={lines,battle:wall,ambient:wall};        // 墙上喊的一嗓子，不在城墙这边就不用听见
  },
  chapter(stage) {
    pending = stage;
    current = null;
    hide();
  },
  frame(dt,busy) {
    if (G.firing) return;
    if (cur!=='night') { late = null; downs = S.downs?.length || 0; }
    // 顶上正报着尸潮、Boss：闲话让一让，要紧的照喊
    if (busy && current?.p>1) busy = false;
    // 这时点点还没加入营地，气泡直接跟着他摔倒的动作。
    const runner = S.intro?.r;
    if (runner?.act === 'trip' && G.started && !G.paused && cur === 'night' && !menuOn()) {
      hide();
      if (!stumble) {
        stumble = el('div','ratTalk','<p>哎呀</p>');
        st.append(stumble);
      }
      const [x,y] = scr(runner.x + runner.z*SHX, runner.y + runner.z*SHY + 48);
      stumble.style.left = clamp(x, 48, VW-48)+'px';
      stumble.style.top = clamp(y, 70, VH-8)+'px';
      stumble.hidden = x < 0 || x > VW;
      return;
    }
    if (stumble) { stumble.remove(); stumble = null; }
    if (!G.started || S.intro || !['camp','day','night'].includes(cur) || bdOn() || menuOn() ||
        PG.camp?.shelfOpen || document.body.matches('.dragging,.dim_') || G.staffView || busy) {
      hide();
      if (current?.ambient) current = null;
      return;
    }
    if (G.paused) return hide();
    still = current ? 0 : still+dt;
    if (cur==='night') {
      const n = S.downs?.length || 0, r = n>downs && S.ratOf(S.downs[n-1]);
      downs = n;
      if (r?.hurt) shout('hurt',{n:r.n});
      if (late && !current) { const q = late; late = null; if (S.t-q.t<1.5 && whose(q.e)===q.w) { shout(q.k,q.e,1); if (late) { late.t = q.t; late.w = q.w; } } }
      if (S.pt>20 && S.foesLeft<=8 && S.phase==='night') shout('few',{});
    }
    if (pending != null) {
      // 先等角色和镜头回到画面。跨过的章节不重放，台词按此刻真实状态选。
      const lines = pending === S.tutN ? chapter(S,pending) : [];
      current = lines.length ? {lines} : null;
      pending = null;
    }
    if (!current) {
      const leaving=S.guests.find(r=>r.stay===1 && !r.saidBye && locate(r).point);
      if (leaving) {
        const text = leaving.core ? '明早得上路啦。下回见，点点。' : leaving.tr.includes('glut') ? '明早就走了。能再来碗汤吗？' : '谢啦，借我烤了几晚火。明早我就走。';
        current={lines:[{id:leaving.id,text}],farewell:true};
      }
    }
    if (!current) {
      if ((gap -= dt)>0) return;
      current = ambient();
      gap = current ? (cur==='night' ? 13 : 19) + talkRoll()*9 : 3;
      if (!current) return;
    }
    const line = current.lines[0], r = R(line.id);
    const {point:p,right} = available(r) ? locate(r) : {};
    if (!available(r) || !p && (current.ambient || current.farewell) || current.farewell && !S.visitor(line.id) || current.battle && !S.alive) {
      current = null;
      hide();
      return;
    }
    if (!box) { box = el('div','ratTalk'); st.append(box); }
    if (current.left == null) {
      if (current.farewell) r.saidBye=true;
      current.left = current.battle ? 1.7 + .085*line.text.length : 3.3 + .04*line.text.length;
      box.innerHTML = '<span>'+face(r.id)+'<b></b></span><p></p>';
      $('b',box).textContent = r.n;
      $('p',box).textContent = line.text;
      box.getAnimations().forEach(a=>a.cancel());
      box.animate([{opacity:0},{opacity:1}],{duration:185});
    }
    box.hidden = false;
    box.classList.toggle('relay',!p);
    box.classList.toggle('right',!p && right);
    box.style.left = p ? clamp(p[0],178,VW-178)+'px' : '';
    box.style.top = p ? p[1]+'px' : '';
    if ((current.left -= dt)<=0) {
      hide();
      current.lines.shift();
      current.left = null;
      if (!current.lines.length) { current = null; gap = Math.max(gap,cur==='night' ? 7 : 10); }
    }
  }
};
