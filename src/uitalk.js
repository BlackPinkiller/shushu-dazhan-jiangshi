import { $, el, S, G, R, st, face, cur, bdOn, menuOn, scr, clamp, OX, OY, PG } from './uikit.js';
import { chapter, chatter } from './dialogue.js';

let box, current, pending, gap = 6, turn = 0;
const recent = [];
const available = r => r && !r.hurt && !r.out && !r.rt;
const safe = ([x,y]) => x>145-OX && x<1455+OX && y>(x<415 ? 300 : 208)-OY && y<755+OY;
function locate(r,headAt) {
  if (cur==='camp') {
    const f = G.yard.life.L.find(q=>q.r===r);
    if (!f || f.hide || !f.walk && ['in','nap','sick'].includes(f.act)) return;
    return scr(f.x,f.y+(f.up || 0)+42);
  }
  const s = S.slots.find(q=>q.r===r && G.mates[q.i]?.rat(q)===r);
  const m = s && G.mates[s.i];
  if (m && !m.old && m.dy>=0 && m.act==='post') return headAt(s,55);
}
function ambient(headAt) {
  const battle = cur==='night';
  if (cur!=='camp' && (!battle || !S.alive)) return;
  const people = battle ? S.slots : G.yard.life.L;
  const speakers = people.filter(f=>available(f.r) && f.r!==S.me && !f.walk && safe(locate(f.r,headAt) || []));
  if (!speakers.length) return;
  const a = speakers[turn++ % speakers.length];
  const b = !battle && speakers.find(q=>q!==a && Math.hypot(q.x-a.x,q.y-a.y)<145);
  const lines = chatter(a,b,battle,recent);
  if (!lines.length) return;
  recent.push(...lines.map(l=>l.text));
  if (recent.length>8) recent.splice(0,recent.length-8);
  return {lines,view:cur,battle};
}
function hide() {
  if (box) box.hidden = true;
}
export const Talk = {
  chapter(stage) {
    pending = stage;
    current = null;
    hide();
  },
  frame(dt,headAt,busy) {
    if (!G.started || S.intro || !['camp','day','night'].includes(cur) || bdOn() || menuOn() ||
        PG.camp?.shelfOpen || document.body.matches('.dragging,.dim_') || G.staffView || busy) {
      hide();
      if (current?.view) current = null;
      return;
    }
    if (G.paused) return hide();
    if (pending != null) {
      // 先等角色和镜头回到画面。跨过的章节不重放，台词按此刻真实状态选。
      const lines = pending === S.tutN ? chapter(S,pending) : [];
      current = lines.length ? {lines} : null;
      pending = null;
    }
    if (!current) {
      const leaving=S.guests.find(r=>r.stay===1 && !r.saidBye);
      if (leaving) {
        const text = leaving.core ? '明早得上路啦。下回见，点点。' : leaving.tr.includes('glut') ? '明早就走了。能再来碗汤吗？' : '谢啦，借我烤了几晚火。明早我就走。';
        current={lines:[{id:leaving.id,text}],farewell:true};
      }
    }
    if (!current) {
      if ((gap -= dt)>0) return;
      current = ambient(headAt);
      gap = current ? (cur==='night' ? 14 : 19) + Math.random()*9 : 3;
      if (!current) return;
    }
    const line = current.lines[0], r = R(line.id);
    const p = available(r) && locate(r,headAt);
    const close = p && safe(p);
    if (!available(r) || current.farewell && !S.visitor(line.id) || current.view && (cur!==current.view || !close || current.battle && !S.alive)) {
      current = null;
      hide();
      return;
    }
    if (!box) { box = el('div','ratTalk'); st.append(box); }
    if (current.left == null) {
      if (current.farewell) r.saidBye=true;
      current.left = current.battle ? 2.6 : 3.3 + .04*line.text.length;
      box.innerHTML = '<span>'+face(r.id)+'<b></b></span><p></p>';
      $('b',box).textContent = r.n;
      $('p',box).textContent = line.text;
      box.getAnimations().forEach(a=>a.cancel());
      box.animate([{opacity:0},{opacity:1}],{duration:185});
    }
    box.hidden = false;
    box.classList.toggle('relay',!close);
    box.style.left = (close ? clamp(p[0],178-OX,1422+OX) : 800)+'px';
    box.style.top = (close ? p[1] : 722+OY)+'px';
    if ((current.left -= dt)<=0) {
      hide();
      current.lines.shift();
      current.left = null;
      if (!current.lines.length) { current = null; gap = Math.max(gap,10); }
    }
  }
};
