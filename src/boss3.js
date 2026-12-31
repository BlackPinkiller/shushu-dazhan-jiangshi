// 钢缆和火星与普通尸群共用一张纹理，留在同一批里。钩子的位置也决定爬缆者和子弹的交点。
import { SHX, SHY, clamp, rr } from './base.js';
import { cableY } from './foe3.js';
const {sin,cos,PI}=Math, arc=PI*2;
const effects=[];

// 砂眼、流痕、氧化皮都钉在铸件坐标里。只在装图时算一次，长短轴不随动作变化。
export function castSkin(b,key,src) {
  const {pw:w,ph:h}=b, unit=b.w/w, out=[0,1,2].map(()=>new Uint8ClampedArray(src.length));
  const hash=(x,y)=>{
    let v=Math.imul(x,1597334677)^Math.imul(y,3812015801);
    v=Math.imul(v^(v>>>16),2246822519);
    return ((v^(v>>>13))>>>0)/4294967296;
  };
  const sat=x=>Math.min(1,Math.max(0,x));
  const body=key==='body',foot=key.startsWith('foot'),leg=key.startsWith('th'),fist=key.startsWith('fa');
  const thick=body ? 25 : foot ? 8 : key==='head' ? 16 : 17;
  const dist=new Float32Array(w*h);
  // 从外缘和透光孔向里量厚度，背景里露出的细肢也先冷。
  for(let j=1;j<h-1;j++) for(let i=1;i<w-1;i++) {
    const p=j*w+i;
    if(src[p*4+3]>150) dist[p]=Math.min(dist[p-1]+1,dist[p-w]+1,dist[p-w-1]+1.414,dist[p-w+1]+1.414);
  }
  for(let j=h-2;j>0;j--) for(let i=w-2;i>0;i--) {
    const p=j*w+i,q=p*4;
    let d=dist[p]; if(!d) continue;
    d=dist[p]=Math.min(d,dist[p+1]+1,dist[p+w]+1,dist[p+w+1]+1.414,dist[p+w-1]+1.414);
    const x=(i-w*.5)*unit+b.p[0]+b.c[0], y=(h*.5-j)*unit+b.p[1]+b.c[1];
    const grain=hash(i,j),u=(x+.72*sin(y*1.31)+.33*sin(y*3)+grain*.56)/5.9,
      v=(y+.6*sin(x*.86)+.4*grain)/4.1, cx=Math.floor(u),cy=Math.floor(v);
    let a=9,next=9,scale=0;
    for(let m=cy-1;m<=cy+1;m++) for(let n=cx-1;n<=cx+1;n++) {
      const f=u-n-hash(n,m),g=v-m-hash(n,m+655),dd=f*f+g*g;
      if(dd<a) {next=a;a=dd;scale=hash(n+62,m);} else if(dd<next) next=dd;
    }
    const L=(src[q]+src[q+1]*2+src[q+2])/4, gap=next-a;
    const skin=scale>.73 && gap>.08 && a>.008, pit=grain<.019 || a<.006 && scale<.45;
    const flow=sin(x*1.84+1.46*sin(y*.13+x*.42)+.46*sin(y*.39)+grain*.7);
    const shell=sat((L-14)/25),edge=sat((d*unit-1.25)/thick);
    const core=body ? .26*sat(1-Math.abs(y-169)/40) : fist ? .2*sat(1-Math.abs(y-100)/22) : leg ? .1 : 0;
    const seam=body && (Math.abs(x+.55)<1.32 || y<146 && y>115 && Math.abs((y+Math.abs(x)*.25-119)%9)<1.6);
    const flake=skin || seam || pit;
    const hot=.07+.58*edge+core+.22*sat((L-19)/52)-.12*x/thick*.24+.105*(grain-.5)+.07*flow+
      (gap<.054 && scale>.39 ? .17 : 0)-(foot ? .16 : 0);
    // 三张温度切片。重叠区逐层遮住底下的暗红，冷却时先露出黑皮。
    for(let t=0;t<3;t++) {
      const f=hot-(2-t)*.318, dst=out[t], fire=sat(f*4.7)*shell;
      if(fire<.01) continue;
      const k=flake ? .095+.17*grain : .76+.26*sat((L-16)/60)+.06*flow;
      dst[q]=Math.min(255,37+443*f)*k;
      dst[q+1]=(7+238*sat((f-.29)*1.49))*k;
      dst[q+2]=(4+181*sat((f-.69)*2.8))*k;
      dst[q+3]=src[q+3]*fire*(flake ? .68 : .965);
    }
  }
  return out;
}
export function castLight(brutes,glow,lamp,part,T) {
  for(const p of brutes.poses.values()) if(p.heat>0) {
    const x=p.x+p.z*SHX, y=p.y+p.z*SHY, k=p.scale, h=p.heat*p.alpha;
    if(lamp) {
      lamp(x,y+14*k,177*k,[1,.24,.048],1.14*h,.56);
      lamp(x,y+107*k,162*k,[1,.32,.07],.56*h);
      continue;
    }
    glow(x+p.hx*k,y+(p.hy+54)*k,181*k,194*k,.19*h);
    if(p.dead || Math.abs(x-(p.sparkX??1e5))<10 || T-p.lastSpark<.08) continue;
    p.sparkX=x; p.lastSpark=T;
    for(let i=0;i<3;i++) part({k:'em',x:x+rr(-17,23)*k,y:y+rr(5,24)*k,z:p.z,vx:rr(-18,65),vy:rr(18,72),
      fy:y,g:285,r:0,vr:0,life:rr(.29,.63),s:rr(1.1,2.6)*h});
    part({k:'sm',x:x+12*k,y:y+5,z:p.z,vx:rr(12,38),vy:rr(31,55),life:.91,s:17*k,gr:24,f:p.id&3,a:.19*h});
  }
}

export function millEvent(e,s,snd,part,flash) {
  const k=e.t;
  if (k==='millspit') { snd.spit(); return true; }
  if (k==='pullgun' || k==='furnjet') {
    effects.push({...e,start:s.t});
    if (k==='pullgun') snd.ping(); else snd.thud(730);
    return true;
  }
  if (k!=='slagchip' && k!=='weld' && k!=='snapline') return false;
  const x=e.x+e.z*SHX,y=e.y+e.z*SHY;
  if (k==='weld') flash(x,y,36,[1,.32,.08],.78,.16,18,0,0,0,e.z);
  if (k==='snapline') snd.ping();
  const chip=k==='slagchip';
  for (let i=0;i<(chip ? 5 : 4);i++) part({
    k:chip ? 'ch' : 'em',z:e.z,x,y,vx:rr(chip ? -70 : 5,110),vy:rr(-45,127),g:520,
    r:rr(0,6),vr:rr(-15,15),life:rr(.17,.49),s:chip ? rr(3,6) : rr(1,2),fy:e.z*SHY
  });
  return true;
}

export function drawMill(s,S,X,brutes,T,welder) {
  const line=(x,y,u,v,w,r,g,b,l=1,lit=0)=>{
    S(X.px,(x+u)/2,(y+v)/2,Math.hypot(u-x,v-y)+.48,w,Math.atan2(v-y,u-x),r,g,b,l,0,false,0,lit);
  };
  const glow=(x,y,w,h,r,g,b,l)=>S(X.glow,x,y,w,h,0,r,g,b,l,0,false,0,20);
  const flame=(x,y,w,h,t,a,l)=>S(X.flame[(t*18|0)&7],x,y,w,h,a,1,.82,.67,l,0,false,0,20);
  function wire(q) {
    const ox=q.z*SHX,oy=q.z*SHY, t=q.time, fall=q.fall||0, al=clamp((.85-fall)*4,0,1);
    const ang=arc*2*Math.min(t/1.28,1)+PI, a=clamp((t-1.28)/.52,0,1);
    const dx=24*cos(ang), dy=22*sin(ang);
    const x=ox+q.x, y=oy+q.y, ex=x+dx*(1-a)-(q.x+6)*a, ey=y+dy*(1-a)+(q.top-q.y)*a+106*a*(1-a);
    let u=x,v=Math.max(oy+1,y-208*fall*fall);
    for (let j=1;j<=12;j++) {
      const f=j/12, xx=x+(ex-x)*f, yy=Math.max(oy+1,(a===1 ? oy+cableY(q,f) :
        y+(ey-y)*f-28*f*(1-f)*a)-520*fall*fall*(.4+f));
      line(u,v,xx,yy,2.8,.078,.066,.053,al);
      line(u,v+.4,xx,yy+.4,1.18,.68,.68,.6,al*(.8+.15*sin(8*j+T*6)),20);
      u=xx; v=yy;
    }
    const r=a===1 ? -.44+fall*5 : ang+PI*.5;
    const hook=X.hook, dx1=hook[4]*15,dy1=hook[5]*15-5;
    S(hook,u+dx1*cos(r)-dy1*sin(r),v+dx1*sin(r)+dy1*cos(r),hook[6]*15,hook[7]*15,r,1.18,1.13,1.02,al,0,false,0,20);
    glow(u,v,9,8,.8,.88,1,.4*al);
    if (q.cutting && q.chop>0) {
      const b=1.3+sin(q.chop*15);
      line(u-6,v+6,u-6+14*cos(b),v+6-14*sin(b),2.5,.88,.84,.73,al,20);
    }
  }
  if (s.cables) for (const q of s.cables.values()) wire(q);
  if (s.looseLines) for (const q of s.looseLines) wire(q);
  for (const i of s.el) {
    if (s.st[i]) continue;
    const ox=s.z[i]*SHX, oy=s.z[i]*SHY;
    if (s.kd[i]===15 && s.es[i]) {
      const tip=welder[s.fr[i]] || welder[32];
      const x=ox+2,y=oy+s.ay[i]-s.r0[i]+1.25*tip[1];
      const a=Math.max(2,s.ax[i]+1.25*tip[0]-2);
      glow(x,y,42,36,1,.18,.025,.95);
      line(x,y,x+a,y,3,.13,.48,1,.86,20);
      line(x,y,x+a,y,1.45,.91,1,1,1,20);
      glow(x+a,y,10,10,.62,.91,1,.96);
    }
    if (s.vr[i]!==110 && s.vr[i]!==111) continue;
    const p=brutes.poses.get(s.id[i]); if (!p) continue;
    const x=ox+p.x+p.hx*p.scale, y=oy+p.y+p.hy*p.scale, k=p.scale;
    if (p.k==='furn') {
      for (let j=0;j<6;j++) {
        const u=(T*.64+j/6)%1;
        S(X.smoke[j%4],x+(35+u*49-p.lean*100)*k,y+(99+u*69)*k,(27+61*u)*k,(35+72*u)*k,.7*u,.28,.24,.22,.8*(1-u));
      }
      glow(x-(18+22*p.lean)*k,y+22*k,(27+97*p.open)*k,78*k,1,.25,.017,.17+.76*p.open);
    } else if (p.pull>.002) {
      const a=x-(16+37*p.lean)*k,b=y+(37-16*p.lean)*k;
      glow(a,b,157*k,157*k,.16,.54,1,.58+p.pull*.42);
      for (let n=0;n<12;n++) {
        const t=T*2+n*arc/12;
        glow(a+28*k*cos(t),b+29*k*sin(t),16*k,16*k,.38,.8,1,.84*p.pull);
      }
    }
  }
  if (s.cinders) for (const c of s.cinders) {
    const u=Math.min(1,c.age/c.T), x=c.x0+(c.x-c.x0)*u+c.z*SHX, y=c.z*SHY+4+c.y0*(1-u)+255*u*(1-u);
    const l=Math.min(1,5-c.age);
    glow(x,y,u<1 ? 39 : 112,37,1,.26,.015,l);
    if (u<1) flame(x,y,23,32,T,-1.26,l);
    else for (let i=-2;i<=2;i++) {
      const v=(T*.8+i*.17+1)%1;
      flame(x+10*i,y+10,19,23,T+i,0,l*.74);
      S(X.smoke[i+2&3],x+16*i+17*v,y+20+62*v,75,70+38*v,v,.4,.35,.3,l*(1-v));
    }
  }
  for (let n=effects.length-1;n>=0;n--) {
    const e=effects[n], p=brutes.poses.get(e.id), jet=e.t==='furnjet', u=(s.t-e.start)/(jet ? 1.4 : .72);
    if (!p || u<0 || u>1) { effects.splice(n,1); continue; }
    const x=p.x+p.z*SHX-20*p.scale,y=p.y+p.z*SHY+(jet ? 79 : 140)*p.scale;
    if (jet) {
      const l=clamp((1-u)*5,0,1), z=clamp(.5+1.04*(u-.5),0,1);
      for (let j=0;j<=26;j++) {
        const a=j/26; if (a>u*7) break;
        const b=x+(z*SHX-25-x)*a, c=y+(s.wallH+z*SHY+23-y)*a+sin(a*12+T*14)*a*6;
        glow(b,c,97,48+36*a,1,.28,.05,l*.53);
        flame(b,c,24+31*a,44+31*a,T-j*.13,1.58,l*.94);
      }
    } else {
      const a=e.x+e.z*SHX,b=e.y+e.z*SHY,h=a+(x-a)*u*u,v=b+(y-b)*u+133*u*(1-u);
      glow(h,v,45,30,.12,.53,1,.81);
      const r=u*8;
      line(h,v,h+18*cos(r),v+18*sin(r),3,.39,.44,.46,1,20);
      line(h,v,h-10*cos(r),v-10*sin(r),5,.32,.21,.13);
      line(h,v,h+6*sin(r),v-6*cos(r),3,.26,.27,.24);
    }
  }
}
