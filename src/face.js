// 鼠鼠的头像：拿墙上那只的图，照毛色现上一遍（算法跟 gl.js 一样），每种毛色只算一次
import { COATS } from './coats.js';
let gl = null, cv, P, src = {}, made = {};
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`, FS = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t,w; uniform vec3 K[5]; uniform float fur; out vec4 o; void main(){ vec4 c=texture(t,v); if(fur>.5){ vec4 q=texture(w,v); vec3 b=mix(K[0],K[3],clamp(q.a*2.-1.,0.,1.)); b=mix(b,K[4],clamp(1.-q.a*2.,0.,1.)); c.rgb+=1.6*(q.r*b+q.g*K[1]+q.b*K[2]); } o=vec4(min(c.rgb*1.16,c.a),c.a); }`;
// 每种图取哪一块当头像：[左, 上, 边长]
const CROP = { x: [54, 0, 78], dd: [54, 0, 78], ny: [60, 22, 80] };
export async function setFaces(im, wt, J) { for (const k of ['x', 'dd', 'ny']) { const [x, y, w, h] = J.f[k + '.idle0']; src[k] = { w, h, c: await createImageBitmap(im, x, y, w, h), f: k === 'x' ? await createImageBitmap(wt, x, y, w, h, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : null }; } }
function make(k, coat) {
  const s = src[k]; if (!s) return ''; if (!gl) { cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); P = gl.createProgram(); for (const [t, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, c); gl.compileShader(h); gl.attachShader(P, h); } gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
  cv.width = s.w; cv.height = s.h; gl.viewport(0, 0, s.w, s.h); const tx = (u, im) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); return t; };
  const a = tx(0, s.c), b = s.f ? tx(1, s.f) : null; gl.uniform1i(gl.getUniformLocation(P, 't'), 0); gl.uniform1i(gl.getUniformLocation(P, 'w'), 1); gl.uniform1f(gl.getUniformLocation(P, 'fur'), s.f ? 1 : 0); if (s.f) gl.uniform3fv(gl.getUniformLocation(P, 'K[0]'), new Float32Array(COATS[coat % COATS.length].flat())); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.deleteTexture(a); if (b) gl.deleteTexture(b); const c = document.createElement('canvas'), o = c.getContext('2d'); c.width = s.w; c.height = s.h; o.drawImage(cv, 0, 0); return c;
}
// 一种毛色一条样式，页面里只写类名
let st = null; const rule = (id, c) => { st ||= document.head.appendChild(document.createElement('style')); c.toBlob(b => st.append(`.fc-${id}{background-image:url(${URL.createObjectURL(b)})}`)); return 'fc-' + id; };
// r 哪只，px 多大（方的）
export const face = (r, px) => { const k = r.core || 'x', id = k + (k === 'x' ? r.coat : ''), s = src[k]; if (!s) return ''; const u = made[id] ||= rule(id, make(k, r.coat)), [x, y, a] = CROP[k], z = px / a; return `<span class="fc ${u}" style="width:${px}px;height:${px}px;background-size:${s.w * z}px ${s.h * z}px;background-position:${-x * z}px ${-y * z}px"></span>`; };
