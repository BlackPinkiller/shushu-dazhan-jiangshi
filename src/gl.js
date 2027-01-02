// 画面底层：一种带实例的贴图片 + 三张中间图（场景颜色、灯光、自己发光的），最后合到一起
import { gameRigDraw } from './rigdraw.js';
import { TW, TH, TX0, TSX } from './weather.js';
const VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 uv; layout(location=3) in vec4 col; layout(location=4) in vec4 m;
uniform vec4 cam; out vec2 vuv; out vec4 vc; out float vf; out vec3 vq; out vec2 vw; flat out float vs;
void main(){ vs=max(a.z,a.w); vec2 p=q*a.zw; float c=cos(m.x), s=sin(m.x); p.x+=p.y*m.z; p=vec2(c*p.x-s*p.y, s*p.x+c*p.y)+a.xy; vq=vec3(p-a.xy,m.w); vw=p; gl_Position=vec4((p-cam.xy)*cam.zw,0.,1.); vuv=mix(uv.xy,uv.zw,vec2(q.x+.5,.5-q.y)); vc=col; vf=m.y; }`;
const NOISE = `float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return .53*ns(p)+.27*ns(p*2.03+7.)+.14*ns(p*4.1+3.)+.06*ns(p*8.3); }`;
const FS = `#version 300 es
precision highp float; in vec2 vuv, vw; in vec4 vc; in float vf; in vec3 vq; flat in float vs; uniform sampler2D t, tn, tm, td, tz; uniform vec2 near; uniform vec4 sea, wea; uniform vec3 wm; uniform vec3 fogc; uniform float mode, cut; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
${NOISE}
// 四季和天气改场景的颜色（鼠鼠和丧尸不改）：草木换色、湿了压暗、盖雪。tm 是这张图的遮罩：红 朝上几成，绿 草木几成，蓝 是不是地面；td 是踩踏图。sea 春夏秋冬各几成；wea [雪多厚, 多湿, 夜里几成, 整数是第几帧、小数是雨多大]；wm [有没有遮罩, 是不是城外那片地, 雪打几折]
vec3 wear(vec3 a){ vec4 q=texture(tm,vuv); vec2 P=vw; float L=dot(a,vec3(.3,.59,.11)), d=L*2.;
  if(q.g>.02){ vec3 f=vec3(.50,.55,.30)*d*sea.x+vec3(.37,.44,.245)*d*.94*sea.y+a*sea.z+vec3(.56,.53,.50)*d*.9*sea.w; a=mix(a,f,q.g*.80); if(sea.x>.3) a=mix(a,vec3(.93,.80,.84)*(.35+L*1.6),step(.955,h2(floor(P*.62)))*step(.52,fb(P*.021+3.))*q.g*(1.-q.b)*sea.x); }
  if(sea.w>0.) a=mix(a,vec3(dot(a,vec3(.3,.59,.11)))*vec3(.96,1.,1.07),.30*sea.w);
  float w=q.r*wea.y; if(w>.01){ a*=1.-.24*w; float p=smoothstep(.47,.60,fb(P*vec2(.017,.05)))*q.b; a=mix(a,a*.62+vec3(.40,.45,.52)*mix(.34,.5,wea.z),w*p*.62); a+=w*step(.9935,h2(floor(P*.75)+floor(wea.w)*7.3))*fract(wea.w)*mix(.34,.5,wea.z); }
  if(wea.x>.01){ float s=wea.x*wm.z; if(wm.y>.5){ vec2 g=vec2((P.x-P.y*.47368+${TX0.toFixed(1)}*-1.)/${(TW * TSX).toFixed(1)},P.y/190.); float k=texture(td,g).r; s*=1.-smoothstep(.12,.75,k+(ns(P*vec2(.22,.42))-.5)*.5)*.86; }
    vec2 D=mat2(.8,.6,-.6,.8)*P; float n=smoothstep(1.-s*1.15,1.15-s*.75,q.r+(ns(D*vec2(.055,.10))-.5)*.20+(ns(D*.31+9.)-.5)*.08)*step(.05,q.r); vec4 lo=textureLod(t,vuv,4.); vec3 l=lo.rgb/max(lo.a,.05); float l5=dot(l,vec3(.3,.59,.11)); vec3 S=vec3(.90,.95,1.03)*mix(vec3(1.),l/max(l5,.03),.24)*clamp(l5*1.75+.24,0.,1.02)*clamp(.72+.28*L/max(l5,.03),.62,1.12); a=mix(a,S,n*.95); }
  return a; }
// 只画比那只鼠近、又不全在他左边的：四个格子各比一次再掺，边是柔的
float cov(){ vec2 p=vuv*vec2(textureSize(tz,0))-.5, f=fract(p); ivec2 b=ivec2(floor(p)), m=textureSize(tz,0)-1; float s=0.; for(int i=0;i<4;i++){ ivec2 d=ivec2(i&1,i>>1); vec2 v=texelFetch(tz,clamp(b+d,ivec2(0),m),0).rg; if(v.r<near.x&&v.g>near.y) s+=(d.x>0?f.x:1.-f.x)*(d.y>0?f.y:1.-f.y); } return s; }
void main(){ float cv=near.x>0.?cov():1.; if(cv<.02) discard; vec4 c=texture(t,vuv); if(wm.x>.5&&c.a>.004) c.rgb=wear(c.rgb/c.a)*c.a;
  if(mode>3.5){ if(mode<4.5) o=vec4(c.a*vc.a,0.,0.,0.); else { if(cut>0.&&texture(tn,vuv).a*512.>cut) discard; float a=(1.-(1.-c.r*vc.r)*(1.-c.g*vc.g))*vc.a; o=vec4(vec3(.012,.018,.045)*a,a)*cv; } o2=vec4(0.); return; }        // 4 投影：只记影子有多浓；5 预先烘好的光影层
  vec3 k=c.rgb*vc.rgb; k=mix(k,fogc*c.a,vf); o=vec4(k,c.a)*vc.a*cv;
  if(mode>1.5&&mode<2.5){ float l=dot(o.rgb,vec3(.34)); vec2 d=vq.z>5.?vec2(cos(vq.z-10.),sin(vq.z-10.))*.8:-vq.xy/(length(vq.xy)+18.); o2=vec4(d*l,0.,0.); }
  else if(mode>.5&&mode<1.5){ vec4 n=texture(tn,vuv); if(cut>0.&&n.a*512.>cut) discard; o2=vec4(n.rg,1.,1.)*o.a; }
  else if(mode<.5&&vq.z>25.){ vec2 N=vq.xy/(length(vq.xy)+13.)*1.05; o2=vec4(N*.5+.5,1.,1.)*o.a; }        // 扬尘：当成鼓起来的一团，灯、照明弹、爆炸从哪边照哪边亮
  else if(mode<.5&&vq.z>19.) o2=vec4(.5,.5,0.,1.)*o.a;
  else o2=vs<170.?vec4(vq.xy/(length(vq.xy)+vs*.22)*.5+.5,.8,1.)*o.a:vec4(.5,.5,1.,1.)*o.a; }        // 蓝格：1 要灯照；.8 没有法线图的小件（鼠、丧尸、杂物），当成鼓起来的，只有枪口、爆炸那一下的光认它；0 自己亮（火）`;
const QV = `#version 300 es
layout(location=0) in vec2 q; out vec2 uv; void main(){ uv=q+.5; gl_Position=vec4(q*2.,0.,1.); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 d; out vec4 o;
void main(){ vec4 s=texture(t,uv)*.227; s+=(texture(t,uv+d*1.385)+texture(t,uv-d*1.385))*.316; s+=(texture(t,uv+d*3.231)+texture(t,uv-d*3.231))*.0703; o=s; }`;
// 把影子图盖到场景上：亮的地方影子重（lt 是两盏探照灯照着的地方），暗处淡；墙头的影子出了墙沿就没了
const CAST = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec4 cam, lt[2]; uniform vec3 k; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
void main(){ vec2 w=(uv*2.-1.)/cam.zw+cam.xy; float a=smoothstep(.05,.5,texture(t,uv).r); if(k.z>0.) a*=1.-smoothstep(-4.,4.,w.x-(w.y-k.z)*.474); float q=0.; for(int i=0;i<2;i++) q=max(q,(1.-smoothstep(.7,1.5,length(w-lt[i].xy)/lt[i].z))*lt[i].w); a*=mix(k.y,k.x,q); o=vec4(vec3(.012,.018,.045)*a,a); o2=vec4(0.); }`;
// 枪口、爆炸那一下的光（12-30 她说“还是和之前一个范围不透明渐变圆没啥区别”，重做）：原来当成一块正对着镜头的平板来照，平板上照出来当然是个圆。
// 现在每个像素先认出自己在哪个面上：躺着的墙顶、竖着的墙面、外头的地，按场景的投影（kit.py 的 AX、BY，230 一个纵深）推出真的位置和朝向，再叠上法线图的细处；
// 站着的鼠、丧尸用自己的朝向。光在枪口真在的高度，贴着地扫过去，木板的棱、沙袋、身子朝着它的亮，背着的黑；挡在中间的身子（oc [x, 纵深, 粗, 头顶多高]）在后头拖出影子。
// 只画光够得着的那一块，没有火光的时候不花时间
const AX = 90 / 230, BY = 190 / 230, _f = Math.hypot(AX, 1, BY), _r = Math.hypot(1, AX), V3 = v => `vec3(${v.map(q => q.toFixed(5)).join()})`, TO = [AX / _f, -1 / _f, BY / _f], RT = [1 / _r, AX / _r, 0], UP = [TO[1] * RT[2] - TO[2] * RT[1], TO[2] * RT[0] - TO[0] * RT[2], TO[0] * RT[1] - TO[1] * RT[0]];
const LV = `#version 300 es
layout(location=0) in vec2 q; uniform vec4 box; void main(){ gl_Position=vec4(box.xy+q*2.*box.zw,0.,1.); }`;
const LITE = `#version 300 es
precision highp float; uniform sampler2D nm; uniform vec4 cam; uniform vec2 px; uniform float H, r; uniform vec3 p, k; uniform vec4 oc[10]; uniform int on; out vec4 o;
const float AX=${AX.toFixed(5)}, BY=${BY.toFixed(5)}; const vec3 RT=${V3(RT)}, UP=${V3(UP)}, TO=${V3(TO)};
float out1(vec2 u){ vec4 n=texture(nm,u); return 1.-n.a*(1.-smoothstep(.83,.95,n.b/max(n.a,.01))); }        // 这儿是不是身子外头
void main(){ vec2 uv=gl_FragCoord.xy/px; vec4 nn=texture(nm,uv); if(nn.a<.02) discard; float nb=nn.b/nn.a, g=1.; if(nb<.2) discard; vec2 w=(uv*2.-1.)/cam.zw+cam.xy, m=(nn.xy/nn.a-.5)*2.; vec3 P, N, D=m.x*RT+m.y*UP; bool fig=nb<.9;
  if(fig){ float y=(w.y-p.z)/BY; P=vec3(w.x-AX*y,y,p.z-6.); N=D+sqrt(max(.04,1.-dot(m,m)))*TO; }
  else { float y=(w.y-H)/BY, x=w.x-AX*y; if(x<-298.) discard; if(x<0.){ P=vec3(x,y,H); N=vec3(0.,0.,1.); g=smoothstep(H-4.,H+6.,p.z); }
    else { y=w.y/BY; x=w.x-AX*y; if(x<0.){ y=w.x/AX; P=vec3(0.,y,w.y-BY*y); N=vec3(1.,0.,0.); g=smoothstep(0.,10.,p.x); } else { P=vec3(x,y,0.); N=vec3(0.,0.,1.); if(p.x<0.) g=smoothstep(-14.,14.,p.z*x/(x-p.x)-H); } }
    N+=D*1.25; }
  vec3 V=p-P; float d=length(V), q=1.-d*d/(r*r); if(q<=0.||g<=0.) discard; float lam=max(0.,dot(normalize(N),V/d));
  if(!fig) for(int i=0;i<on;i++){ vec4 c=oc[i]; vec2 a=c.xy-P.xy; float t=clamp(dot(a,V.xy)/dot(V.xy,V.xy),0.,1.), e=length(a-V.xy*t); g*=1.-.92*smoothstep(c.z*1.35,c.z*.6,e)*smoothstep(c.w+6.,c.w-6.,P.z+V.z*t)*step(t,.96); }
  // 朝着火的那一圈边（她说的“边缘在射击瞬间被照亮”）：身子往火那边探一两个单位就没了的地方最亮，往里两三个单位化开；尾巴、炮管这样细的收一点；棱角朝火翘起来的也算
  vec2 s=vec2(p.x+AX*p.y,p.z+BY*p.y)-w; float sl=length(s); s/=max(sl,.01); float e=dot(m,s), rim;
  if(fig){ g*=smoothstep(.3,.95,nn.a); vec2 h=s*cam.zw*.5; float a=.5*out1(uv+h*.6)+.32*out1(uv+h*1.5)+.18*out1(uv+h*2.7); rim=a*smoothstep(-.35,.55,e)*(1.-.55*out1(uv-h*3.4))+.5*pow(max(e,0.),3.); } else rim=.5*smoothstep(.2,.85,e);
  float f=d*d/(r*r), near=q*q/(1.+f*9.)*g; o=vec4(k*(q*q/(1.+f*16.)*g*lam*(fig?.62:.5)+near*rim*.95),near*rim*max(k.r,k.b)*(fig?1.:.4)); }`;
const COMP = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 uv0; uniform sampler2D sc, li, em, bl, s0, s1, nm, ld; uniform vec4 cam, sky; uniform vec3 aN, aD; uniform float sunX, skyK, time, danger, fade; uniform vec2 px; uniform vec4 wv[6]; uniform int wn; uniform vec4 cl, bo, mn, tn; uniform vec2 rd; uniform float fl, nt, bu, lum; uniform sampler2D fx; uniform int fn; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
${NOISE}
// 天气：cl [阴云盖住几成, 雨多大, 雪多大, 风]，fl 闪电多亮，bo [闪电打在哪儿的横坐标, 落到多高, 多亮, 样子]，nt 夜里几成
float drops(vec2 p, float k, float sp, float len){ p.x+=p.y*cl.w; p*=vec2(k*1.78,k*len); p.y-=time*sp; vec2 i=floor(p); p.y+=h2(vec2(i.x,3.))*9.; i=floor(p); vec2 f=fract(p)-.5; float r=h2(i); return (1.-smoothstep(0.,.09,abs(f.x+(r-.5)*.7)))*(1.-smoothstep(.1,.5,abs(f.y)))*step(.62,r); }
float flake(vec2 p, float k, float sp){ p*=vec2(k*1.78,k); p.y-=time*sp; p.x+=sin(time*.7+floor(p.y)*1.7)*.35-time*(.22+cl.w); vec2 i=floor(p), f=fract(p)-.5; float r=h2(i); f+=vec2(h2(i+3.)-.5,h2(i+7.)-.5)*.6; return (1.-smoothstep(.02,.13*(.4+r*.8),length(f)))*step(.45,r); }
// 月亮上的暗斑和坑：几团叠起来，q 是离圆心几个半径
float spot(vec2 q, vec2 c, vec2 r, float a){ vec2 d=q-c; d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a))/r; return exp(-dot(d,d)*1.6); }
float maria(vec2 q){ q+=.035*vec2(sin(q.y*9.+1.)+.5*sin(q.y*21.),sin(q.x*8.+2.)+.5*sin(q.x*19.)); return spot(q,vec2(-.34,.36),vec2(.34,.24),.5)+.8*spot(q,vec2(-.52,-.06),vec2(.24,.40),.2)+.85*spot(q,vec2(.14,.40),vec2(.20,.17),0.)+.75*spot(q,vec2(.36,.16),vec2(.25,.17),-.6)+.55*spot(q,vec2(-.20,-.36),vec2(.24,.15),.3)+.5*spot(q,vec2(.62,.30),vec2(.10,.15),0.)+.4*spot(q,vec2(.50,-.14),vec2(.14,.20),.4); }
float vn2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 v=fract(sin(vec4(dot(i,vec2(12.7,78.2)),dot(i+vec2(1.,0.),vec2(12.7,78.2)),dot(i+vec2(0.,1.),vec2(12.7,78.2)),dot(i+1.,vec2(12.7,78.2))))*437.58); return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y); }
float fn2(vec2 p){ return vn2(p)*.5+vn2(p*2.1+7.3)*.27+vn2(p*4.3+1.9)*.15+vn2(p*8.7+4.1)*.08; }
float pits(vec2 q){ float o=0.; vec4 P[4]=vec4[4](vec4(.04,-.64,.10,1.),vec4(-.44,.02,.055,.8),vec4(.27,-.36,.05,.6),vec4(.58,-.44,.045,.5)); for(int i=0;i<4;i++){ vec2 d=(q-P[i].xy)/P[i].z; float r=length(d); o+=P[i].w*(exp(-r*r*1.4)*.7+exp(-r*.55)*.35*(.6+.4*sin(atan(d.y,d.x)*7.+float(i)))); } return o; }
float zg(float t, float a){ float i=floor(t); return mix(fract(sin(i*12.7+a*3.1)*437.58),fract(sin((i+1.)*12.7+a*3.1)*437.58),t-i)-.5; }        // 一截一截的折线
float bolt(vec2 w){ float t=(w.y-bo.y)/100., a=floor(abs(bo.w)); if(t<0.) return 0.; float m=smoothstep(0.,1.1,t), x=bo.x+(zg(t*1.7,a)*92.+zg(t*4.3,a+5.)*34.+zg(t*13.,a+9.)*11.)*m, x2=bo.x+(zg(t*1.7,a)*92.*m+(4.6-t)*(24.+20.*zg(1.5,a))+zg(t*3.9,a+2.)*46.+zg(t*12.,a+4.)*12.); float b=1.1/(abs(w.x-x)+.35), b2=step(1.7,t)*step(t,4.6)*.4/(abs(w.x-x2)+.4); return clamp(b+b2-.03,0.,2.2); }
void main(){
  vec2 w=(uv0*2.-1.)/cam.zw+cam.xy, dw=vec2(0.); float rim=0.;
  // 冲击波（12-26 她说原来那圈“太难看了”）：往外跑的一层压紧的空气，自己没颜色，只把后面的东西往外顶弯一点。wv [x, y, 跑到多远, 顶弯多少]
  for(int i=0;i<wn;i++){ vec2 q=w-wv[i].xy; float d=length(q), s=(d-wv[i].z)/(wv[i].z*.13+4.); if(abs(s)<1.){ float p=1.-s*s; p*=p; dw-=q/(d+1.)*p*wv[i].w; rim+=p*(s*.9+.25)*wv[i].w*.022; } }
  w+=dw; vec2 uv=uv0+dw*cam.zw*.5;
  vec4 s=texture(sc,uv); vec3 L=texture(li,uv).rgb; vec4 nn=texture(nm,uv); float nb=nn.a>.01?nn.b/nn.a:1.; vec2 N0=(nn.xy-.5*nn.a)*2., N=N0*clamp(nb*5.-4.,0.,1.); vec2 D=texture(ld,uv).xy/(dot(L,vec3(.34))+.03); L*=clamp(1.+dot(N,D)*1.9,.22,2.4);
  vec4 fxl=vec4(0.); if(fn>0){ fxl=texture(fx,uv); L+=fxl.rgb; }        // 枪口、爆炸那一下的光（LITE），第四格是勾亮的边，深色的毛也看得出来
  vec3 e=texture(em,uv).rgb; vec3 b=texture(bl,uv).rgb;
  float gx=w.x-clamp(w.y,0.,190.)*.47; float d=smoothstep(sunX-150.,sunX+70.,gx);
  vec2 su=vec2((w.x-sky.x)/sky.y,1.-(w.y-sky.z)/sky.w); vec3 sk=mix(texture(s0,su).rgb,texture(s1,su).rgb,clamp(skyK*(.75+.25*d),0.,1.));
  if(tn.w>0.) sk=mix(sk,tn.rgb*(.10+1.5*dot(sk,vec3(.42,.36,.22))),tn.w*mix(.45,1.5,smoothstep(.15,.95,su.y)));        // 这张图自己的天色：地平线上最浓
  if(bu>.01&&s.a<.995) sk=mix(sk,mix(vec3(.36,.55,.80),vec3(.80,.86,.88),smoothstep(.45,1.,su.y))*(.94+.12*fb(vec2(su.x*7.+time*.004,su.y*6.))),bu*clamp(skyK*(.75+.25*d),0.,1.));
  // 血月前几夜月亮一夜比一夜大、红；血月那夜从山后升起来，天和雾跟着发红
  if(rd.y>.01) sk=mix(sk,vec3(dot(sk,vec3(.42,.36,.22)))*mix(vec3(1.35,.46,.46),vec3(1.75,.56,.46),smoothstep(.35,1.,su.y)),rd.y*.84);
  if(mn.w>.01&&s.a<.995){ vec2 q=(w-mn.xy)/mn.z; float r=length(q), f=smoothstep(1.+2.4/mn.z,1.-2.4/mn.z,r); vec3 mc=mix(vec3(.80,.72,.58),vec3(.78,.225,.125),rd.x);
    float z=sqrt(max(0.,1.-r*r)), m=maria(q); vec3 disc=mc*(1.02-.46*clamp(m,0.,1.)+.22*pits(q)+.5*(fn2(q*4.2+3.)-.5))*(.50+.50*z)*mix(1.,.86+.34*dot(q,vec2(-.6,-.62)),rd.x);
    float cb=q.y+.05*vn2(vec2(q.x*2.6+time*.02,3.))+.03*vn2(vec2(q.x*7.,9.)), band=.55*(exp(-pow((cb+.52)/.085,2.))*smoothstep(.62,-.5,q.x)+.75*exp(-pow((cb+.30)/.045,2.))*smoothstep(-.7,.5,q.x)+.5*exp(-pow((cb-.66)/.06,2.))*smoothstep(-.4,.4,q.x));
    sk=mix(sk,mix(disc,sk*.8+mc*.10,band),f*mn.w); sk+=mc*(.20*exp(-max(r-1.,0.)*1.7)+.10*exp(-max(r-1.,0.)*.42))*(1.-f)*mn.w*(.45+.55*rd.x); }
  if(cl.x>.01&&s.a<.995){ vec2 q=vec2(su.x*7.+su.y*1.1+time*.012*(1.+cl.w*6.),su.y*5.-su.x*.8); q+=.7*vec2(fb(q*.6+5.),fb(q*.6+19.)); float c=fb(q); vec3 v=mix(mix(vec3(.40,.44,.50),vec3(.66,.69,.73),c),mix(vec3(.20,.23,.29),vec3(.40,.43,.49),c),clamp(cl.y*1.3-.35,0.,1.)); v=mix(v,vec3(.70,.74,.80)*(.82+.3*c),cl.z); sk=mix(sk,mix(v,min(sk,vec3(.07,.09,.14))*.5+v*vec3(.10,.125,.18),nt),cl.x*.94); }
  sk+=L*.05+fl*vec3(.42,.46,.58);
  float dx=(gx-sunX)/70., edge=exp(-dx*dx)*step(sunX,8000.);
  vec3 amb=mix(aN,aD,d)*clamp(1.+dot(N,vec2(-.35,.45)),.6,1.5)+vec3(1.,.62,.28)*edge*.9;
  float up=smoothstep(-60.,420.,w.y); amb*=mix(.86,1.12,up); amb+=fl*vec3(.62,.72,.95)*mix(.45,1.,nt)*clamp(1.+dot(N,vec2(-.2,.5)),.6,1.5);
  float own=clamp(1.-nb*1.25,0.,1.); vec3 c=sk*(1.-s.a)+s.rgb*mix(amb+L,vec3(1.12),own);
  float fog=smoothstep(60.,310.,w.y)*(1.-smoothstep(310.,520.,w.y))*smoothstep(100.,900.,w.x); c=mix(c,mix(mix(vec3(.075,.105,.16),vec3(.19,.062,.055),rd.y),mix(vec3(.78,.55,.42),vec3(.56,.60,.65),max(cl.x,bu)),d*skyK),fog*.32);
  if(cl.x>.01){ float g=(cl.y*.24+cl.z*.18)*smoothstep(-60.,330.,w.y)*(1.-smoothstep(330.,560.,w.y))*smoothstep(-40.,700.,w.x); c=mix(c,mix(vec3(.52,.56,.61),vec3(.055,.072,.11),nt)*(1.+cl.z*.25)+fl*.3,g*(1.-.35*nt)); }
  c*=1.+rim; c+=e+b*.75+fxl.a*(1.-own)*vec3(.30,.205,.10)*mix(1.,.5,d*skyK);
  if(bo.z>.01) c+=vec3(.78,.84,1.)*bolt(w)*bo.z*(bo.w<0.?1.-s.a:1.);
  if(cl.y>.02||cl.z>.02){ vec2 p=vec2(w.x,-w.y)/850.; float lk=dot(L,vec3(.34)); if(cl.y>.02) c+=(drops(p,34.,16.,.16)*.5+drops(p*1.02+.37,56.,21.,.15)*.36+drops(p*1.05+.71,90.,26.,.14)*.24)*(mix(vec3(.30,.33,.37),vec3(.10,.125,.17),nt)+L*.30+fl*.5)*(.35+.75*cl.y)*smoothstep(0.,.25,cl.y);
    if(cl.z>.02){ float q=flake(p,9.,1.5)*.9+flake(p*1.02+.3,16.,2.2)*.8+flake(p*1.05+.6,28.,3.)*.65+flake(p*1.1+.8,46.,4.)*.5; c=mix(c,mix(vec3(.95,.97,1.),vec3(.26,.30,.38)+L*.55,nt)+fl*.5,clamp(q,0.,1.)*.9*cl.z); } }
  c=c/(1.+max(max(c.r,c.g),c.b)*.18)*1.14;
  float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.08);
  vec2 v=uv0-.5; float vg=1.-dot(v,v)*.62; c*=vg; c=mix(c,c*vec3(1.18,.62,.52),danger*(.18+smoothstep(.2,.7,length(v))*.75));
  if(lum!=1.) c=pow(max(c,0.),vec3(1./lum)); c+=(h(uv0*px+fract(time)*61.)-.5)*.022; o=vec4(c*fade,1.);
}`;
export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); if (!gl) throw new Error('这个浏览器不支持 WebGL2');
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
  let data = new Float32Array(90000 * 16);
  const P = prog(VS, FS), B = prog(QV, BLUR), C = prog(QV.replace(/\buv\b/g, 'uv0'), COMP), H = prog(QV, CAST), Q = prog(LV, LITE);
  const STR = 16, CAP = 90000, quad = gl.createBuffer(), vao = gl.createVertexArray(), insts = [0, 1, 2].map(() => gl.createBuffer());
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const b of insts) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); } for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribDivisor(i + 1, 1); }
  const qv = gl.createVertexArray(); gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // 显卡放不下那么大的贴图就缩小了传；图集是几块画布，挨着往下拼
  const LIM = gl.getParameter(gl.MAX_TEXTURE_SIZE), fit = (c, k) => { if (c instanceof ImageData) { const p = document.createElement('canvas'); p.width = c.width; p.height = c.height; p.getContext('2d').putImageData(c, 0, 0); c = p; } const q = document.createElement('canvas'); q.width = Math.max(1, Math.floor(c.width * k)); q.height = Math.max(1, Math.floor(c.height * k)); q.getContext('2d').drawImage(c, 0, 0, q.width, q.height); return q; };
  const pages = (A, o) => { const scale = Math.min(A.scale, LIM / Math.max(A.w, A.h)), k = scale / A.scale, t = tex(null, { ...o, w: A.w * scale, h: A.h * scale, mip: false }); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); A.p.forEach((g, i) => { if (!g) return; const c = g.canvas, s = k < 1 ? fit(c, k) : c; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * c.height * k, gl.RGBA, gl.UNSIGNED_BYTE, s); c.width = c.height = s.width = 1; }); A.p.length = 0; if (o.mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } return t; };
  const tex = (src, o = {}) => {
    const k = src ? Math.min(o.scale || 1, LIM / Math.max(src.width, src.height)) : 1;
    const scaled = k < 1 ? fit(src, k) : null;
    const t = o.t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !o.raw); if (src) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scaled || src);
      if (scaled) scaled.width = 1;
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const sub = (t, src, x, y, mip) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
  const fbo = (w, h, hdr) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (hdr && half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w, h }; };
  const two = (a, w, h, hdr) => { const b = fbo(w, h, hdr); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.deleteFramebuffer(b.f); a.t2 = b.t; return a; };
  let F = null;
  const size = (w, h) => { if (F && F.w === w && F.h === h) return; if (F) for (const k of ['sc', 'li', 'em', 'fx', 'b1', 'b2', 'sh', 'sh2']) { gl.deleteTexture(F[k].t); F[k].t2 && gl.deleteTexture(F[k].t2); gl.deleteFramebuffer(F[k].f); } canvas.width = w; canvas.height = h; const q = (d) => [Math.max(1, Math.round(w / d)), Math.max(1, Math.round(h / d))]; F = { w, h, sc: two(fbo(w, h), w, h), li: two(fbo(...q(4), true), ...q(4), true), em: fbo(w, h, true), fx: fbo(w, h, true), b1: fbo(...q(5), true), b2: fbo(...q(5), true), sh: fbo(...q(2)), sh2: fbo(...q(2)) }; };
  // 一批：同一张贴图的一串片子。画的先记下来（ops），一帧攒齐了才一次搬给显卡、挨个画（run）：一批搬一次的话丧尸多的时候光搬就要好几毫秒
  let n = 0, n0 = 0, ib = 0; const ops = [], run = () => { R.rig.upload(); ib = (ib + 1) % 3; gl.bindBuffer(gl.ARRAY_BUFFER, insts[ib]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * STR); for (const f of ops) f(); ops.length = n = n0 = 0; };
  const R = { gl, tex, pages, sub, size, fbo, prog, op: f => ops.push(f), adopt(d) { data = d; }, get data() { return data; }, get at() { return n; }, set at(v) { n = v; }, get F() { return F; }, n: 0 };        // op：别处自己画的一笔，排进这一帧的次序里；adopt、at：片子写在哪、写到第几块（men.js 直接往里写）
  R.loadRig = (atlas, im, scale) => {
    const t = tex(im, { scale, raw: true });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, scale < 1 ? 1 : 2);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR){gl.deleteTexture(t);throw Error('骨骼贴图上传失败');}
    R.rig = gameRigDraw(gl, prog, ops, atlas, t); R.sit = () => gameRigDraw(gl, prog, shot, atlas, t, 1);
  };
  R.spr = (r, x, y, w, h, rot = 0, cr = 1, cg = 1, cb = 1, a = 1, fog = 0, flip = false, skew = 0, dir = 0) => { if (n >= CAP) return; const o = n++ * STR; data[o] = x; data[o + 1] = y; data[o + 2] = w; data[o + 3] = h; data[o + 4] = flip ? r[2] : r[0]; data[o + 5] = r[1]; data[o + 6] = flip ? r[0] : r[2]; data[o + 7] = r[3]; data[o + 8] = cr; data[o + 9] = cg; data[o + 10] = cb; data[o + 11] = a; data[o + 12] = rot; data[o + 13] = fog; data[o + 14] = skew; data[o + 15] = dir; };
  // 一串拼好的片子（horde.js 的 parts 算的）：整串挪到 x、y，转 ro（c、s 是它的余弦正弦），放大 k 倍，乘上颜色
  R.many = (q, m, x, y, c, s, k, cr, cg, cb, a, fog, ro = 0) => { if (n + m > CAP) return; let o = n * STR; n += m; for (let j = 0, e = m * 12; j < e; j += 12, o += STR) { const u = q[j + 4] * k, v = q[j + 5] * k; data[o] = x + c * u - s * v; data[o + 1] = y + s * u + c * v; data[o + 2] = q[j + 6] * k; data[o + 3] = q[j + 7] * k; data[o + 4] = q[j]; data[o + 5] = q[j + 1]; data[o + 6] = q[j + 2]; data[o + 7] = q[j + 3]; data[o + 8] = q[j + 9] * cr; data[o + 9] = q[j + 10] * cg; data[o + 10] = q[j + 11] * cb; data[o + 11] = a; data[o + 12] = q[j + 8] + ro; data[o + 13] = fog; data[o + 14] = 0; data[o + 15] = 0; } };
  const SHD = new Set(); R.shade = t => SHD.add(t);        // 这张是光影层，不是画
  const MK = new Map(); R.mask = (t, m, near = 0, k = 1) => MK.set(t, [m, near, k]);        // 这张图有换季、积雪的遮罩
  let td = null; R.wea = { sea: [0, 0, 1, 0], w: [0, 0, 0, 0] }; R.trod = d => { gl.bindTexture(gl.TEXTURE_2D, td || (td = gl.createTexture())); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TW, TH, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };        // 踩踏图
  const aim = (which, clear) => { const f = typeof which === 'string' ? F[which] : which; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h); if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); if (which === 'sc' || which === f) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE); };
  let now = ''; R.drop = () => { ops.length = n = n0 = 0; }; R.begin = (which, clear = true) => { now = which; ops.push(() => aim(which, clear)); }; R.add = on => ops.push(() => gl.blendFunc(gl.ONE, on ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA));        // add：叠亮还是盖上去
  // 墙头的远近图（walltop.js 的 deep）：红是离镜头多近，绿是这样东西最右到哪儿；flush 给了 near，就只画比它近、又不全在它左边的
  let tz = null; R.deep = (d, w, h) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tz || (tz = gl.createTexture())); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const draw = (cur, at, m, t, cam, fogc, nt, cut, near) => { gl.useProgram(P.p); gl.uniform2f(P.u.near, near ? near[0] : 0, near ? near[1] : 0); gl.uniform1i(P.u.tz, 4); if (near) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tz); } gl.uniform1f(P.u.mode, cur === 'sh' ? 4 : SHD.has(t) ? 5 : cur === 'li' ? 2 : nt ? 1 : 0); gl.uniform1f(P.u.cut, cut); gl.uniform1i(P.u.tn, 1); { const m = cur === 'sc' ? MK.get(t) : null; gl.uniform3f(P.u.wm, m ? 1 : 0, m && m[1] ? 1 : 0, m ? m[2] : 1); gl.uniform1i(P.u.tm, 2); gl.uniform1i(P.u.td, 3); if (m) { gl.uniform4f(P.u.sea, ...R.wea.sea); gl.uniform4f(P.u.wea, ...R.wea.w); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, m[0]); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, td); } } if (nt) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, nt); } gl.uniform4f(P.u.cam, ...cam); gl.uniform3f(P.u.fogc, ...fogc); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u.t, 0); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, insts[ib]); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, STR * 4, at * STR * 4 + i * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); };
  R.flush = (t, cam, fogc, nt = null, cut = 0, near = 0) => { if (t && t === R.rig) return t.flush(); const m = n - n0, at = n0, c = now; if (!m) return; n0 = n; R.n += m; ops.push(() => draw(c, at, m, t, cam, fogc, nt, cut, near)); };
  // 投影：draw 里把轮廓都画进影子图（叠着的取最浓的，不会越叠越黑），化开一点，盖回场景上。k [照亮处多浓, 暗处多浓, 墙头高（0 是地上）]，lt 两盏灯各 [x, y, 半径, 夜里几成]
  R.cast = (cam, k, lt, draw) => {
    R.begin('sh'); ops.push(() => gl.blendEquation(gl.MAX)); draw(); now = 'sc'; ops.push(() => {
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindVertexArray(qv); gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(B.u.t, 0);
    for (const [a, b, dx, dy] of [[F.sh, F.sh2, .6, 0], [F.sh2, F.sh, 0, .6]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(B.u.d, dx / b.w, dy / b.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    aim('sc', false); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.bindVertexArray(qv);        // 只压暗已经画上的东西，天上不落影子
    gl.useProgram(H.p); gl.bindTexture(gl.TEXTURE_2D, F.sh.t); gl.uniform1i(H.u.t, 0); gl.uniform4f(H.u.cam, ...cam); gl.uniform4fv(H.u['lt[0]'], lt); gl.uniform3f(H.u.k, ...k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }); };
  // 单独拍一只骨骼鼠：不进场景，直接给一张预乘透明度的像素（从下往上）。自己有一套批次，画面画到一半也能拍
  // 当场读回像素要等显卡把排着的都画完，打着仗能停半秒。soft：先拍下，给一个 take，显卡画好了才取得到（没好给 null，take(true) 硬等）
  let sit = null; const shot = []; R.snap = (w, h, cam, fill, soft) => {
    sit ||= R.sit(); sit.frame(cam, [0, 0, 0], 0, 0); fill(sit); sit.flush(); sit.upload();
    const f = fbo(w, h), px = new Uint8Array(w * h * 4); let hold, sync; aim(f, true); for (const q of shot) q(); shot.length = 0;
    if (soft) { hold = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, hold); gl.bufferData(gl.PIXEL_PACK_BUFFER, px.length, gl.STREAM_READ); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
    else gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f.f); gl.deleteTexture(f.t); if (!soft) return px;
    return force => {
      if (!force && gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return null;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, hold); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(hold); gl.deleteSync(sync); return px;
    };
  };
  R.finish = (o) => { ops.push(() => end(o)); run(); }; const end = o => {
    gl.disable(gl.BLEND); gl.bindVertexArray(qv); gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(B.u.t, 0);
    const pass = (src, dst, dx, dy) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(B.u.d, dx / dst.w, dy / dst.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    pass(F.em, F.b1, 1, 0); pass(F.b1, F.b2, 0, 1); pass(F.b2, F.b1, 2.2, 0); pass(F.b1, F.b2, 0, 2.2);
    if (o.lt.length) { gl.bindFramebuffer(gl.FRAMEBUFFER, F.fx.f); gl.viewport(0, 0, F.w, F.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(Q.p); gl.bindTexture(gl.TEXTURE_2D, F.sc.t2); gl.uniform1i(Q.u.nm, 0); gl.uniform4f(Q.u.cam, ...o.cam); gl.uniform2f(Q.u.px, F.w, F.h); gl.uniform1f(Q.u.H, o.H);
      for (const l of o.lt) { gl.uniform4f(Q.u.box, (l.x - o.cam[0]) * o.cam[2], (l.y - o.cam[1]) * o.cam[3], l.r * 1.075 * o.cam[2], l.r * 1.3 * o.cam[3]); gl.uniform3f(Q.u.p, ...l.p); gl.uniform1f(Q.u.r, l.r); gl.uniform3f(Q.u.k, ...l.k); const m = l.oc.length >> 2; gl.uniform1i(Q.u.on, m); if (m) gl.uniform4fv(Q.u['oc[0]'], l.oc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, F.w, F.h); gl.useProgram(C.p); [['sc', F.sc.t], ['li', F.li.t], ['em', F.em.t], ['bl', F.b2.t], ['s0', o.s0], ['s1', o.s1], ['nm', F.sc.t2], ['ld', F.li.t2], ['fx', F.fx.t]].forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(C.u[k], i); });
    gl.uniform4f(C.u.cam, ...o.cam); gl.uniform4f(C.u.sky, ...o.sky); gl.uniform3f(C.u.aN, ...o.aN); gl.uniform3f(C.u.aD, ...o.aD); gl.uniform4f(C.u.cl, ...o.cl); gl.uniform4f(C.u.bo, ...o.bo); gl.uniform4f(C.u.mn, ...o.mn); gl.uniform4f(C.u.tn, ...(o.tn || [0, 0, 0, 0])); gl.uniform2f(C.u.rd, ...o.rd); for (const k of ['sunX', 'skyK', 'time', 'danger', 'fade', 'fl', 'nt', 'bu', 'lum']) gl.uniform1f(C.u[k], o[k]); gl.uniform2f(C.u.px, F.w, F.h); gl.uniform1i(C.u.wn, o.wv.length >> 2); if (o.wv.length) gl.uniform4fv(C.u['wv[0]'], o.wv); gl.uniform1i(C.u.fn, o.lt.length); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return R;
}
