// 画面底层：一种带实例的贴图片 + 三张中间图（场景颜色、灯光、自己发光的），最后合到一起
import { COATS, COAT_DATA } from './coats.js';
const VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 uv; layout(location=3) in vec4 col; layout(location=4) in vec4 m;
uniform vec4 cam; out vec2 vuv; out vec4 vc; out float vf; out vec3 vq;
void main(){ vec2 p=q*a.zw; float c=cos(m.x), s=sin(m.x); p.x+=p.y*m.z; p=vec2(c*p.x-s*p.y, s*p.x+c*p.y)+a.xy; vq=vec3(p-a.xy,m.w); gl_Position=vec4((p-cam.xy)*cam.zw,0.,1.); vuv=mix(uv.xy,uv.zw,vec2(q.x+.5,.5-q.y)); vc=col; vf=m.y; }`;
const FS = `#version 300 es
precision highp float; in vec2 vuv; in vec4 vc; in float vf; in vec3 vq; uniform sampler2D t, tn; uniform vec3 fogc; uniform float mode, cut, wv; uniform vec3 K[${COATS.length * 5}]; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
void main(){ vec4 c=texture(t,vuv);
  if(mode>3.5){ if(mode<4.5) o=vec4(c.a*vc.a,0.,0.,0.); else { if(cut>0.&&texture(tn,vuv).a*512.>cut) discard; float a=(1.-(1.-c.r*vc.r)*(1.-c.g*vc.g))*vc.a; o=vec4(vec3(.012,.018,.045)*a,a); } o2=vec4(0.); return; }        // 4 投影：只记影子有多浓；5 预先烘好的光影层
  if(mode>2.5&&vq.z>-.5){ vec4 w=texture(tn,vec2(vuv.x,vuv.y*wv)); int i=int(vq.z+.5)*5; vec3 b=mix(K[i],K[i+3],clamp(w.a*2.-1.,0.,1.)); b=mix(b,K[i+4],clamp(1.-w.a*2.,0.,1.)); c.rgb+=1.6*(w.r*b+w.g*K[i+1]+w.b*K[i+2]); }
  vec3 k=c.rgb*vc.rgb; k=mix(k,fogc*c.a,vf); o=vec4(k,c.a)*vc.a;
  if(mode>1.5&&mode<2.5){ float l=dot(o.rgb,vec3(.34)); vec2 d=vq.z>5.?vec2(cos(vq.z-10.),sin(vq.z-10.))*.8:-vq.xy/(length(vq.xy)+18.); o2=vec4(d*l,0.,0.); }
  else if(mode>.5&&mode<1.5){ vec4 n=texture(tn,vuv); if(cut>0.&&n.a*512.>cut) discard; o2=vec4(n.rg,1.,1.)*o.a; }
  else if(mode<.5&&vq.z>25.){ vec2 N=vq.xy/(length(vq.xy)+13.)*1.05; o2=vec4(N*.5+.5,1.,1.)*o.a; }        // 扬尘：当成鼓起来的一团，灯、照明弹、爆炸从哪边照哪边亮
  else o2=vec4(.5,.5,mode<.5&&vq.z>19.?0.:1.,1.)*o.a; }        // 蓝格：1 要灯照，0 自己亮（火）`;
const QV = `#version 300 es
layout(location=0) in vec2 q; out vec2 uv; void main(){ uv=q+.5; gl_Position=vec4(q*2.,0.,1.); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 d; out vec4 o;
void main(){ vec4 s=texture(t,uv)*.227; s+=(texture(t,uv+d*1.385)+texture(t,uv-d*1.385))*.316; s+=(texture(t,uv+d*3.231)+texture(t,uv-d*3.231))*.0703; o=s; }`;
// 把影子图盖到场景上：亮的地方影子重（lt 是两盏探照灯照着的地方），暗处淡；墙头的影子出了墙沿就没了
const CAST = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec4 cam, lt[2]; uniform vec3 k; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
void main(){ vec2 w=(uv*2.-1.)/cam.zw+cam.xy; float a=smoothstep(.05,.5,texture(t,uv).r); if(k.z>0.) a*=1.-smoothstep(-4.,4.,w.x-(w.y-k.z)*.474); float q=0.; for(int i=0;i<2;i++) q=max(q,(1.-smoothstep(.7,1.5,length(w-lt[i].xy)/lt[i].z))*lt[i].w); a*=mix(k.y,k.x,q); o=vec4(vec3(.012,.018,.045)*a,a); o2=vec4(0.); }`;
const COMP = `#version 300 es
precision highp float; in vec2 uv0; uniform sampler2D sc, li, em, bl, s0, s1, nm, ld; uniform vec4 cam, sky; uniform vec3 aN, aD; uniform float sunX, skyK, time, danger, fade; uniform vec2 px; uniform vec4 wv[6]; uniform int wn; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 w=(uv0*2.-1.)/cam.zw+cam.xy, dw=vec2(0.); float rim=0.;
  // 冲击波（12-26 她说原来那圈“太难看了”）：往外跑的一层压紧的空气，自己没颜色，只把后面的东西往外顶弯一点。wv [x, y, 跑到多远, 顶弯多少]
  for(int i=0;i<wn;i++){ vec2 q=w-wv[i].xy; float d=length(q), s=(d-wv[i].z)/(wv[i].z*.13+4.); if(abs(s)<1.){ float p=1.-s*s; p*=p; dw-=q/(d+1.)*p*wv[i].w; rim+=p*(s*.9+.25)*wv[i].w*.022; } }
  w+=dw; vec2 uv=uv0+dw*cam.zw*.5;
  vec4 s=texture(sc,uv); vec3 L=texture(li,uv).rgb; vec4 nn=texture(nm,uv); vec2 N=(nn.xy-.5*nn.a)*2.; vec2 D=texture(ld,uv).xy/(dot(L,vec3(.34))+.03); L*=clamp(1.+dot(N,D)*1.9,.22,2.4); vec3 e=texture(em,uv).rgb; vec3 b=texture(bl,uv).rgb;
  float gx=w.x-clamp(w.y,0.,190.)*.47; float d=smoothstep(sunX-150.,sunX+70.,gx);
  vec2 su=vec2((w.x-sky.x)/sky.y,1.-(w.y-sky.z)/sky.w); vec3 sk=mix(texture(s0,su).rgb,texture(s1,su).rgb,clamp(skyK*(.75+.25*d),0.,1.));
  sk+=L*.05;
  float edge=exp(-pow((gx-sunX)/70.,2.))*step(-400.,sunX)*step(sunX,8000.);
  vec3 amb=mix(aN,aD,d)*clamp(1.+dot(N,vec2(-.35,.45)),.6,1.5)+vec3(1.,.62,.28)*edge*.9;
  float up=smoothstep(-60.,420.,w.y); amb*=mix(.86,1.12,up);
  float own=nn.a>.01?1.-nn.b/nn.a:0.; vec3 c=sk*(1.-s.a)+s.rgb*mix(amb+L,vec3(1.12),own);
  float fog=smoothstep(60.,310.,w.y)*(1.-smoothstep(310.,520.,w.y))*smoothstep(100.,900.,w.x); c=mix(c,mix(vec3(.075,.105,.16),vec3(.78,.55,.42),d*skyK),fog*.32);
  c*=1.+rim; c+=e+b*.75;
  c=c/(1.+max(max(c.r,c.g),c.b)*.18)*1.14;
  float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.08);
  vec2 v=uv0-.5; float vg=1.-dot(v,v)*.62; c*=vg; c=mix(c,c*vec3(1.18,.62,.52),danger*(.18+smoothstep(.2,.7,length(v))*.75));
  c+=(h(uv0*px+fract(time)*61.)-.5)*.022; o=vec4(c*fade,1.);
}`;
export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); if (!gl) throw new Error('这个浏览器不支持 WebGL2');
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
  const P = prog(VS, FS), B = prog(QV, BLUR), C = prog(QV.replace(/\buv\b/g, 'uv0'), COMP), H = prog(QV, CAST);
  const STR = 16, CAP = 40000, data = new Float32Array(CAP * STR), quad = gl.createBuffer(), inst = gl.createBuffer(), vao = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, STR * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
  const qv = gl.createVertexArray(); gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // 显卡放不下那么大的贴图就缩小了传；图集是几块画布，挨着往下拼
  const LIM = gl.getParameter(gl.MAX_TEXTURE_SIZE), fit = (c, k) => { const q = document.createElement('canvas'); q.width = Math.max(1, Math.floor(c.width * k)); q.height = Math.max(1, Math.floor(c.height * k)); q.getContext('2d').drawImage(c, 0, 0, q.width, q.height); return q; };
  const pages = (A, o) => { const k = Math.min(1, LIM / Math.max(A.w, A.h)), t = tex(null, { ...o, w: A.w * k, h: A.h * k, mip: false }); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); A.p.forEach((g, i) => { if (!g) return; const c = g.canvas, s = k < 1 ? fit(c, k) : c; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * c.height * k, gl.RGBA, gl.UNSIGNED_BYTE, s); c.width = c.height = s.width = 1; }); A.p.length = 0; if (o.mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } return t; };
  const tex = (src, o = {}) => { if (src && src.height && Math.max(src.width, src.height) > LIM) src = fit(src, LIM / Math.max(src.width, src.height)); const t = o.t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !o.raw); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const sub = (t, src, x, y, mip) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
  const fbo = (w, h, hdr) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (hdr && half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w, h }; };
  const two = (a, w, h, hdr) => { const b = fbo(w, h, hdr); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.deleteFramebuffer(b.f); a.t2 = b.t; return a; };
  let F = null;
  const size = (w, h) => { if (F && F.w === w && F.h === h) return; if (F) for (const k of ['sc', 'li', 'em', 'b1', 'b2', 'sh', 'sh2']) { gl.deleteTexture(F[k].t); F[k].t2 && gl.deleteTexture(F[k].t2); gl.deleteFramebuffer(F[k].f); } canvas.width = w; canvas.height = h; const q = (d) => [Math.max(1, Math.round(w / d)), Math.max(1, Math.round(h / d))]; F = { w, h, sc: two(fbo(w, h), w, h), li: two(fbo(...q(4), true), ...q(4), true), em: fbo(w, h, true), b1: fbo(...q(5), true), b2: fbo(...q(5), true), sh: fbo(...q(2)), sh2: fbo(...q(2)) }; };
  // 一批：同一张贴图的一串片子
  let n = 0;
  const R = { gl, tex, pages, sub, size, fbo, get F() { return F; }, n: 0 };
  R.spr = (r, x, y, w, h, rot = 0, cr = 1, cg = 1, cb = 1, a = 1, fog = 0, flip = false, skew = 0, dir = 0) => { if (n >= CAP) return; const o = n++ * STR; data[o] = x; data[o + 1] = y; data[o + 2] = w; data[o + 3] = h; data[o + 4] = flip ? r[2] : r[0]; data[o + 5] = r[1]; data[o + 6] = flip ? r[0] : r[2]; data[o + 7] = r[3]; data[o + 8] = cr; data[o + 9] = cg; data[o + 10] = cb; data[o + 11] = a; data[o + 12] = rot; data[o + 13] = fog; data[o + 14] = skew; data[o + 15] = dir; };
  const SHD = new Set(); R.shade = t => SHD.add(t);        // 这张是光影层，不是画
  const CO = new Map(); R.coat = (t, wt, k) => CO.set(t, [wt, k]);        // 这张图上的鼠要上毛色：wt 毛的明暗，k 两张图差几倍高
  let cur = ''; R.begin = (which, clear = true) => { const f = typeof which === 'string' ? F[which] : which; cur = which; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h); if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); if (which === 'sc' || which === f) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE); };
  R.flush = (t, cam, fogc, nt = null, cut = 0) => { if (!n) return; gl.useProgram(P.p); const co = cur === 'sc' && !nt ? CO.get(t) : null; if (co) { nt = co[0]; gl.uniform1f(P.u.wv, co[1]); gl.uniform3fv(P.u['K[0]'], COAT_DATA); } gl.uniform1f(P.u.mode, cur === 'sh' ? 4 : SHD.has(t) ? 5 : cur === 'li' ? 2 : co ? 3 : nt ? 1 : 0); gl.uniform1f(P.u.cut, cut); gl.uniform1i(P.u.tn, 1); if (nt) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, nt); } gl.uniform4f(P.u.cam, ...cam); gl.uniform3f(P.u.fogc, ...fogc); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u.t, 0); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * STR); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); R.n += n; n = 0; };
  // 投影：draw 里把轮廓都画进影子图（叠着的取最浓的，不会越叠越黑），化开一点，盖回场景上。k [照亮处多浓, 暗处多浓, 墙头高（0 是地上）]，lt 两盏灯各 [x, y, 半径, 夜里几成]
  R.cast = (cam, k, lt, draw) => {
    R.begin('sh'); gl.blendEquation(gl.MAX); draw(); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindVertexArray(qv); gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(B.u.t, 0);
    for (const [a, b, dx, dy] of [[F.sh, F.sh2, .6, 0], [F.sh2, F.sh, 0, .6]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(B.u.d, dx / b.w, dy / b.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    R.begin('sc', false); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.bindVertexArray(qv);        // 只压暗已经画上的东西，天上不落影子
    gl.useProgram(H.p); gl.bindTexture(gl.TEXTURE_2D, F.sh.t); gl.uniform1i(H.u.t, 0); gl.uniform4f(H.u.cam, ...cam); gl.uniform4fv(H.u['lt[0]'], lt); gl.uniform3f(H.u.k, ...k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  R.finish = (o) => {
    cur = ''; gl.disable(gl.BLEND); gl.bindVertexArray(qv); gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(B.u.t, 0);
    const pass = (src, dst, dx, dy) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(B.u.d, dx / dst.w, dy / dst.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    pass(F.em, F.b1, 1, 0); pass(F.b1, F.b2, 0, 1); pass(F.b2, F.b1, 2.2, 0); pass(F.b1, F.b2, 0, 2.2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, F.w, F.h); gl.useProgram(C.p); [['sc', F.sc.t], ['li', F.li.t], ['em', F.em.t], ['bl', F.b2.t], ['s0', o.s0], ['s1', o.s1], ['nm', F.sc.t2], ['ld', F.li.t2]].forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(C.u[k], i); });
    gl.uniform4f(C.u.cam, ...o.cam); gl.uniform4f(C.u.sky, ...o.sky); gl.uniform3f(C.u.aN, ...o.aN); gl.uniform3f(C.u.aD, ...o.aD); for (const k of ['sunX', 'skyK', 'time', 'danger', 'fade']) gl.uniform1f(C.u[k], o[k]); gl.uniform2f(C.u.px, F.w, F.h); gl.uniform1i(C.u.wn, o.wv.length >> 2); if (o.wv.length) gl.uniform4fv(C.u['wv[0]'], o.wv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return R;
}
