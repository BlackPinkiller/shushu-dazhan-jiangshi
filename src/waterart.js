// 盐角港的潮水、白水坝的洪水：一层现算的水面。规矩在 tide.js、dam.js，这里只管画（画在地面之后、城墙和丧尸之前）。
// 岸线、白沫、波纹都跟着时间走；水底下走的那一伙拱出一片乱纹，后头拖两道水痕。只写颜色和朝向，照明跟别的地面一样最后一起算
import { MAPID } from './realm.js';
import { SHX, SHY, clamp } from './base.js';
const TIDE = MAPID === 'port', FLOOD = MAPID === 'dam', GN = 14;
const VS = `#version 300 es
layout(location=0) in vec2 q; out vec2 uv; void main(){ uv=q+.5; gl_Position=vec4(q*2.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; uniform vec4 cam, sky; uniform float T, lv, rn; uniform vec4 g[${GN}], fw; uniform int gn; uniform sampler2D gt; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// 朝向随机的噪声，一层比一层转个角度：值噪声拉长了会露出一格一格的。朝向查 gt 那张表（一格存自己和右边那格的）：现算三角函数的话，这一笔就占掉大半帧的显卡
float ns(vec2 p){ vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.); ivec2 b=ivec2(i); vec4 A=texelFetch(gt,b&255,0)*2.-1., B=texelFetch(gt,(b+ivec2(0,1))&255,0)*2.-1.; return .5+.72*mix(mix(dot(A.xy,f),dot(A.zw,f-vec2(1,0)),u.x),mix(dot(B.xy,f-vec2(0,1)),dot(B.zw,f-vec2(1,1)),u.x),u.y); }
const mat2 M1=mat2(.80,.60,-.60,.80), M2=mat2(.28,.96,-.96,.28);
float fb(vec2 p){ return .55*ns(p)+.29*ns(M1*p*2.07+7.)+.16*ns(M2*p*4.3+3.); }
// 水面高低：横着长、竖着窄的两层小浪，迎面错着走
float wav(vec2 P){ vec2 q=vec2(P.x*.024,P.y*.066); q+=.55*vec2(ns(q*.6+T*.05)-.5,ns(q*.6-T*.06+9.)-.5); return .56*ns(q+vec2(-T*.20,T*.09))+.28*ns(M1*q*2.1+vec2(T*.26,-T*.14)+11.)+.16*ns(M2*q*4.6+vec2(T*.4,T*.2)+5.); }
void main(){ vec2 w=(uv*2.-1.)/cam.zw+cam.xy; float z=w.y/${SHY.toFixed(1)}, X=w.x-z*${SHX.toFixed(1)}; if(X<2.) discard; vec2 P=vec2(X,w.y); float a=0., foam=0., dk=0., rough=0.; vec3 c;
  float n, nx, ny, e=1.6;        // 没有水的地方先丢掉，再算浪；白沫、水痕没有的地方也不算
  if(fw.w<.5){ if(w.y>262.) discard;
    // 岸线：上头是海，下头是滩这边漫进来的；墙根地势高，水到不了
    float hi=smoothstep(430.,130.,X)*.62, lap=.016*sin(T*.52+X*.0043)+.010*sin(T*.83-X*.0071+2.), wob=(fb(vec2(X*.0075,4.))-.5)*.20+(fb(vec2(X*.031,9.))-.5)*.055;
    float zu=mix(1.13,.71,lv)+wob+lap+hi, zd=mix(-.95,.25,lv)+(fb(vec2(X*.0068,21.))-.5)*.20+(fb(vec2(X*.029,30.))-.5)*.05-lap-hi, d=max(z-zu,zd-z);
    // 刚退下去的地方还是湿的
    float wet=smoothstep(-.10,-.005,d)*(1.-step(0.,d)); if(d<-.10) discard;
    n=wav(P); nx=wav(P+vec2(e,0.))-n; ny=wav(P+vec2(0.,e))-n;
    float k=smoothstep(0.,.20,d); a=smoothstep(0.,.012,d)*mix(.50,.93,k)*(1.-smoothstep(222.,262.,w.y));
    // 往岸上走的浪：一道一道白线，走到跟前散开
    float ph=d*15.+T*.34+fb(vec2(X*.012,T*.05))*2.2, cr=smoothstep(.90,1.,1.-abs(fract(ph)-.5)*2.)*smoothstep(.34,.02,d), lip=smoothstep(.044,.006,d)*step(0.,d);
    if(cr>0.) foam=cr*smoothstep(.44,.66,fb(vec2(X*.055,d*60.)+T*.12))*.62; if(lip>0.) foam+=lip*smoothstep(.34,.60,fb(vec2(X*.075+T*.05,d*34.-T*.2)))*.9;
    for(int i=0;i<gn;i++){ vec2 q=vec2((X-g[i].x)/(46.+g[i].w*1.6),(z-g[i].y)/.085); float r=dot(q,q); if(r<9.){ float b=exp(-r*1.25)*g[i].z; rough+=b; dk+=b*.55; foam+=b*smoothstep(.54,.72,ns(vec2(X*.21+T*1.9,w.y*.33-T*1.1)))*.55; }
      float t=X-g[i].x; if(t>-8.&&t<230.){ float l=abs(abs(z-g[i].y)-(.035+t*.00052)); if(l<.016) foam+=smoothstep(.016,.002,l)*(1.-t/230.)*smoothstep(.36,.6,fb(vec2(X*.09,w.y*.2)+T*.3))*.7*g[i].z; } }
    // 浅处是滩上泥沙的黄绿，深处发青
    c=mix(vec3(.285,.292,.225),vec3(.128,.180,.180),k); if(wet>0.){ o=vec4(vec3(.05,.055,.05)*wet*.42,wet*.42); o2=vec4(.5+nx*.6,.62+ny*.6,1.,1.)*wet*.42; return; }
  } else {
    // 洪水：前头是一道参差的浪头，后头越走越浅。fw [前沿, 水尾, 多大, 1]
    float jag=(fb(vec2(z*3.4,T*1.3))-.5)*92.+(fb(vec2(z*11.,T*2.6))-.5)*34., s=fw.x+jag-X, bk=z+(fb(vec2(X*.021,T*.4))-.5)*.16; if(s<0.||bk>1.13) discard; float tail=smoothstep(fw.y-60.,fw.y+260.,X+(fb(P*.012)-.5)*180.); a=smoothstep(0.,7.,s)*tail*.95*smoothstep(1.13,1.0,bk); if(a<.01) discard;
    vec2 Q=vec2(X*.018-T*5.4,z*7.); n=.62*fb(Q)+.38*fb(Q*vec2(2.7,2.1)+3.); nx=(.62*fb(Q+vec2(.05,0.))+.38*fb((Q+vec2(.05,0.))*vec2(2.7,2.1)+3.)-n)*2.; ny=(.62*fb(Q+vec2(0.,.07))+.38*fb((Q+vec2(0.,.07))*vec2(2.7,2.1)+3.)-n)*2.;
    c=mix(vec3(.30,.275,.225),vec3(.205,.225,.215),smoothstep(60.,420.,s)); foam=smoothstep(150.,8.,s)*smoothstep(.26,.58,n+.18*smoothstep(60.,0.,s))+smoothstep(.57,.72,n)*.62; dk=smoothstep(10.,46.,s)*smoothstep(140.,60.,s)*.26; rough=.4;
  }
  float s1=rough>.002?n+rough*(ns(vec2(X*.17+T*2.2,w.y*.26-T*1.4))-.5)*.9:n, gl=smoothstep(.52,.74,s1), lo=smoothstep(.50,.30,s1);
  c*=(1.-dk)*(1.-.22*lo); c=mix(c,sky.rgb,gl*.34*sky.a); if(rn>.02){ vec2 q=vec2(X*.085,w.y*.17), i=floor(q); float ht=fract(h2(i)+T*1.5), r=length(fract(q)-.5); c+=smoothstep(.06,.0,abs(r-ht*.46))*(1.-ht)*.16*rn*step(.45,h2(i+floor(h2(i)+T*1.5)*3.1)); }
  foam=clamp(foam,0.,1.); c=mix(c,vec3(.70,.74,.72),foam*.82); a=max(a,foam*.8*step(.001,a));
  o=vec4(c*a,a); vec2 N=clamp(vec2(nx*5.5,ny*5.5+.16),-.85,.85); o2=vec4(N*.5+.5,1.,1.)*a; }`;
let P = null, vao = null, gt = null; const G = new Float32Array(GN * 4);
export const WaterArt = {
  on: TIDE || FLOOD, tide: TIDE,
  init(R) { const { gl } = R; P = R.prog(VS, FS); vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const N = 256, d = new Uint8Array(N * N * 4), q = new Float32Array(N * N).map(() => Math.random() * 6.2832); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, a = q[y * N + x], b = q[y * N + (x + 1) % N]; d[o] = 127.5 + 127.5 * Math.cos(a); d[o + 1] = 127.5 + 127.5 * Math.sin(a); d[o + 2] = 127.5 + 127.5 * Math.cos(b); d[o + 3] = 127.5 + 127.5 * Math.sin(b); }
    gt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, gt); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); },
  // nl 夜里几成，rain 雨多大
  draw(R, sim, C, T, nl, rain) {
    if (!P) return; const c = sim.fwv, fl = FLOOD && c && (c.st === 2 || c.st === 3); if (FLOOD && !fl) return; let n = 0;
    if (TIDE) for (const g of sim.deep) { if (n >= GN) break; G.set([g.x, g.z, clamp(g.q.length / 10, .35, 1) * clamp((sim.spawnX + 40 - g.x) / 90, 0, 1), g.q.length], n++ * 4); }
    const X = fl ? c.st === 3 ? sim.spawnX + 60 + c.t * 900 : c.x : 0, W = fl ? [X, c.st === 3 ? -200 + c.t * 420 : X - 1500, c.k, 1] : [0, 0, 0, 0], d = 1 - nl, sky = [.44 + .16 * d, .50 + .16 * d, .56 + .14 * d, .55 + .45 * d], gs = G.slice(0, GN * 4), lv = TIDE ? sim.tideV : 0;
    R.op(() => { const { gl } = R; gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gt); gl.uniform1i(P.u.gt, 0); gl.bindVertexArray(vao); gl.uniform4f(P.u.cam, ...C); gl.uniform4f(P.u.sky, ...sky); gl.uniform1f(P.u.T, T % 4096); gl.uniform1f(P.u.lv, lv); gl.uniform1f(P.u.rn, rain); gl.uniform4fv(P.u['g[0]'], gs); gl.uniform1i(P.u.gn, n); gl.uniform4f(P.u.fw, ...W); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
  },
};
