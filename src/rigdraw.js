// 批量提交顺序和离线三角形相同。三层纹理数组共用一个像素坐标。
import {COAT_DATA} from './coats.js'
const vertex=`#version 300 es
layout(location=0) in vec2 position;
layout(location=1) in vec2 uv;
layout(location=2) in vec2 rotation;
layout(location=3) in vec4 material;
layout(location=4) in vec4 receiver;
layout(location=5) in vec4 barrel;
out vec2 barrelUV;
flat out vec2 barrelBox;
out vec2 gunUV;
flat out vec2 gunBox;
uniform vec2 viewport;
out vec2 tex;
out vec2 axis;
out vec3 weights;
flat out int coat;
void main(){
  gl_Position=vec4(position/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  tex=uv-.5;
  barrelUV=barrel.xy;
  barrelBox=barrel.zw;
  gunUV=receiver.xy;
  gunBox=receiver.zw;
  axis=rotation;
  weights=material.xyz;
  coat=int(material.w+.5)*5;
}`
const light=`float light(vec3 n){
  float d=dot(n,vec3(.50,-.62,.6));
  return .758*pow(max(0.,(d+.22)/1.22),1.25)+.265-.046*n.y
    +.49*pow(max(0.,dot(n.xy,vec2(-.85,-.4))),3.)*pow(max(0.,1.-n.z),1.2);
}
`
const fragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform sampler2DArray atlas;
uniform vec3 K[${COAT_DATA.length/3}];
uniform vec3 tint;
uniform bool legacy;
in vec2 tex;
in vec2 barrelUV;
flat in vec2 barrelBox;
in vec2 gunUV;
flat in vec2 gunBox;
in vec2 axis;
in vec3 weights;
flat in int coat;
out vec4 color;
${light}
// 先给四个采样点上毛色，再在预乘空间插值，避免透明边缘透黑。
void tap(ivec2 p,float f,inout vec4 rgba,inout vec3 normal){
  vec4 c=texelFetch(atlas,ivec3(p,0),0);
  vec4 w=texelFetch(atlas,ivec3(p,1),0);
  float t=w.a*2.-1.;
  vec3 base=mix(K[coat],K[coat+(t>0.?3:4)],abs(t));
  vec3 fur=1.6*(w.r*base+w.g*K[coat+1]+w.b*K[coat+2]);
  rgba+=vec4(c.rgb*c.a+fur*(legacy?1.:c.a),c.a)*f;
  vec2 xy=texelFetch(atlas,ivec3(p,2),0).rg*2.-1.;
  normal+=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))))*f;
}
bool covered(vec2 uv,vec2 box){
  if(box.x<=0.)return false;
  ivec2 origin=ivec2(box)/2048, size=ivec2(box)-origin*2048;
  ivec2 at=ivec2(floor(uv-.5));
  if(any(lessThan(at,ivec2(0))) || any(greaterThanEqual(at,size-1)))return false;
  ivec3 q=ivec3(origin+at,0);
  return texelFetch(atlas,q,0).a+texelFetch(atlas,q+ivec3(1,0,0),0).a
       +texelFetch(atlas,q+ivec3(0,1,0),0).a+texelFetch(atlas,q+ivec3(1,1,0),0).a>0.;
}
void main(){
  vec2 du=dFdx(tex),dv=dFdy(tex);
  if(weights.z>0.)discard;
  ivec2 p=ivec2(floor(tex));
  vec2 u=fract(tex);
  vec4 rgba=vec4(0.);
  vec3 n=vec3(0.);
  tap(p,(1.-u.x)*(1.-u.y),rgba,n);
  tap(p+ivec2(1,0),u.x*(1.-u.y),rgba,n);
  tap(p+ivec2(0,1),(1.-u.x)*u.y,rgba,n);
  tap(p+ivec2(1,1),u.x*u.y,rgba,n);
  if(rgba.a*weights.y<.001)discard;
  // 只在真实枪身上做毛发覆盖测试，其他位置包括胡须保留原来的软边。
  if(rgba.a<1. && (covered(gunUV,gunBox)||covered(barrelUV,barrelBox))){
    // 在等覆盖线上按屏幕像素算过渡宽度，放大后仍保持一像素。
    vec2 lo=vec2(texelFetch(atlas,ivec3(p,0),0).a,texelFetch(atlas,ivec3(p+ivec2(1,0),0),0).a);
    vec2 hi=vec2(texelFetch(atlas,ivec3(p+ivec2(0,1),0),0).a,texelFetch(atlas,ivec3(p+ivec2(1,1),0),0).a);
    vec2 grad=vec2(mix(lo.y-lo.x,hi.y-hi.x,u.y),mix(hi.x-lo.x,hi.y-lo.y,u.x));
    float band=clamp(length(vec2(dot(grad,du),dot(grad,dv))),.001,.36);
    float edge=clamp(1.+(rgba.a-.42)/band,0.,1.);
    if(edge<=0.)discard;
    rgba*=edge/rgba.a;
  }
  vec3 moved=vec3(mat2(axis.x,axis.y,-axis.y,axis.x)*n.xy,n.z);
  float gain=clamp(light(moved)/light(n),.36,2.6);
  color=vec4(rgba.rgb*tint*weights.x*gain,rgba.a)*weights.y;
}`

// 按行装图，外沿复制一圈，缩放时不取到相邻图层的颜色。
export function packAtlas(layers,images,legacy=false){
  const width=legacy?2048:1024,entries=Object.create(null)
  let x=0,y=0,row=0
  for(const name of Object.keys(layers).sort((a,b)=>layers[b].h-layers[a].h)){
    const {w,h}=layers[name]
    if(x+w+2>width){y+=row;x=0;row=0}
    entries[name]={x:x+1,y:y+1,w,h}
    row=Math.max(row,h+2);x+=w+2
  }
  const height=y+row,plane=width*height*4,data=new Uint8Array(3*plane)
  for(const name in entries){
    const box=entries[name],{w,h}=box,n=w*h*4
    const c=legacy?images[name][0]:images[name],W=legacy?images[name][1]:c
    for(let v=-1;v<=h;v++)for(let u=-1;u<=w;u++){
      const i=4*(Math.max(0,Math.min(h-1,v))*w+Math.max(0,Math.min(w-1,u)))
      const j=4*((box.y+v)*width+box.x+u),k=legacy?i:i+n
      data[j]=c[i];data[j+1]=c[i+1];data[j+2]=c[i+2];data[j+3]=c[legacy?i+3:i+n*2]
      data[plane+j]=W[k];data[plane+j+1]=W[k+1];data[plane+j+2]=W[k+2];data[plane+j+3]=W[legacy?i+3:i+n*2+1]
      data[plane*2+j]=legacy?128:c[i+n*2+2];data[plane*2+j+1]=legacy?128:c[i+n*3]
    }
  }
  return {width,height,data,entries}
}

// 批次缓冲区可以在 Node 中独立检查。每只鼠允许独立偏移、缩放、透明度和毛色。
// 把同一只鼠的世界顶点投回枪身纹理。矩阵从绘制用的四角反解，兼容侧转和镜像。
export function receiverMatrix(m,d=new Float64Array(6)){
  const a=m.data,x=a[7]-a[0],y=a[8]-a[1],u=a[14]-a[0],v=a[15]-a[1],det=x*v-y*u
  d[0]=a[9]*v/det;d[1]=-a[9]*u/det;d[2]=-a[0]*d[0]-a[1]*d[1]
  d[3]=-a[17]*y/det;d[4]=a[17]*x/det;d[5]=-a[0]*d[3]-a[1]*d[4]
  return d
}
export class RigBatch{
  constructor(entries,capacity=100,stride=18){
    this.stride=stride
    this.entries=entries;this.matrix=new Float64Array(6);this.hinge=new Float64Array(6)
    this.vertices=new Float32Array(1024*capacity*stride)
    this.indices=new Uint32Array(1024*capacity*6)
    this.begin()
  }
  begin(){this.n=0;this.count=0;this.calls=0}
  spr(P,x,y,scale=1,coat=0,alpha=1,style){
    const stride=this.stride
    const body=P.receiver,box=body&&this.entries[body.name]
    const inv=body&&receiverMatrix(body,this.matrix)
    const extra=P.barrel,part=extra&&this.entries[extra.name],B=extra&&receiverMatrix(extra,this.hinge)
    let seenBody=false,seenBarrel=false
    for(let j=0;j<P.meshes.length;j++){
      const m=P.meshes[j],a=this.entries[m.name],d=m.data,v=this.vertices,b=this.indices
      const n=d.length/7,offset=this.n,clip=m.clip
      if(m===body)seenBody=true
      if(m===extra)seenBarrel=true
      const cover=m.fur&&seenBody
      if((offset+n)*stride>v.length||this.count+m.nx*m.ny*6>b.length){
        this.vertices=new Float32Array(v.length*2);this.vertices.set(v)
        this.indices=new Uint32Array(b.length*2);this.indices.set(b)
        j--;continue
      }
      for(let i=0,k=offset*stride;i<d.length;i+=7,k+=stride){
        const X=d[i],Y=d[i+1]
        v[k]=x+scale*X;v[k+1]=y+scale*Y
        v[k+2]=a.x+d[i+2];v[k+3]=a.y+d[i+3]
        v[k+4]=d[i+4];v[k+5]=d[i+5];v[k+6]=d[i+6];v[k+7]=m.alpha*alpha
        v[k+8]=clip?(X-clip[0])*clip[2]+(Y-clip[1])*clip[3]:-1
        v[k+9]=coat
        if(style){
          v[k+1]=y-scale*Y
          v[k+18]=style.light;v[k+19]=style.red+(m.weapon?style.hot:0)
          v[k+20]=style.fog;v[k+21]=y;v[k+22]=+style.shadow
        }
        if(cover){
          v[k+10]=inv[0]*X+inv[1]*Y+inv[2];v[k+11]=inv[3]*X+inv[4]*Y+inv[5]
          v[k+12]=box.x*2048+box.w;v[k+13]=box.y*2048+box.h
        }else v[k+12]=0
        if(m.fur&&seenBarrel){
          v[k+14]=B[0]*X+B[1]*Y+B[2];v[k+15]=B[3]*X+B[4]*Y+B[5]
          v[k+16]=part.x*2048+part.w;v[k+17]=part.y*2048+part.h
        }else v[k+16]=0
      }
      let k=this.count
      for(let row=0;row<m.ny;row++)for(let col=0;col<m.nx;col++){
        const p=offset+row*(m.nx+1)+col,q=p+m.nx+1
        b[k++]=p;b[k++]=p+1;b[k++]=q;b[k++]=q+1;b[k++]=q;b[k++]=p+1
      }
      this.count=k;this.n+=n
    }
  }
}

export function createRigDraw(gl,layers,images,{capacity=100,legacy=false}={}){
  if(!gl)throw Error('需要 WebGL2 才能绘制骨骼样品')
  const atlas=packAtlas(layers,images,legacy),R=new RigBatch(atlas.entries,capacity)
  const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE)
  if(atlas.width>limit||atlas.height>limit)throw Error('图集尺寸超出当前设备的纹理上限')
  const program=gl.createProgram()
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc=n=>gl.getUniformLocation(program,n),size=loc('viewport'),tint=loc('tint')
  gl.uniform1i(loc('atlas'),0);gl.uniform1i(loc('legacy'),legacy?1:0)
  gl.uniform3fv(loc('K[0]'),COAT_DATA)
  const T=gl.createTexture(),target=gl.TEXTURE_2D_ARRAY
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,T)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
  gl.texImage3D(target,0,gl.RGBA8,atlas.width,atlas.height,3,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas.data)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,R.vertices.byteLength,gl.DYNAMIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,R.indices.byteLength,gl.DYNAMIC_DRAW)
  for(let i=0;i<6;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i>=3?4:2,gl.FLOAT,false,72,i>=4?40+16*(i-4):8*i)
  }
  gl.bindVertexArray(null)
  R.flush=(night=false)=>{
    if(!R.count)return
    gl.useProgram(program);gl.bindVertexArray(vao)
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,T)
    gl.uniform2f(size,gl.drawingBufferWidth,gl.drawingBufferHeight)
    gl.uniform3f(tint,night?1.13:1,night?.83:1,night?.63:1)
    gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,R.vertices,0,R.n*18)
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,R.indices,0,R.count)
    gl.drawElements(gl.TRIANGLES,R.count,gl.UNSIGNED_INT,0)
    gl.bindVertexArray(null);R.calls++;R.count=R.n=0
  }
  R.dispose=()=>{gl.deleteVertexArray(vao);gl.deleteBuffer(vbo);gl.deleteBuffer(ibo);gl.deleteProgram(program);gl.deleteTexture(T)}
  return R
}

// 游戏和样品共用网格、枪身反投影。颜色写入场景，第二张图和旧鼠一样用平法线。
const gameVS=`#version 300 es
layout(location=0) in vec2 position;
layout(location=1) in vec2 uv;
layout(location=2) in vec2 rotation;
layout(location=3) in vec4 material;
layout(location=4) in vec4 receiver;
layout(location=5) in vec4 barrel;
layout(location=6) in vec4 style;
layout(location=7) in float shade;
uniform vec4 cam;
uniform vec2 slope;
uniform int pass;
out vec2 tex, axis, gunUV, barrelUV;
flat out vec2 gunBox, barrelBox;
out vec3 weights;
flat out int coat;
flat out vec4 tint;
void main(){
  vec2 p=position;
  if(pass==1){
    if(shade<=0.)p=vec2(-1e6);
    else p+=slope*(p.y-style.w);
  }
  gl_Position=vec4((p-cam.xy)*cam.zw,0.,1.);
  tex=uv;axis=rotation;weights=material.xyz;
  if(pass==1)weights.y*=shade;
  coat=int(material.w+.5)*5;
  gunUV=receiver.xy;gunBox=receiver.zw;barrelUV=barrel.xy;barrelBox=barrel.zw;
  tint=vec4(style.x*(vec3(1.)+style.y*vec3(.28,-.06,-.16)),style.z);
}`
const gameFS=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D atlas;
uniform vec2 pixel;
uniform int pass;
uniform vec3 fogc, K[${COAT_DATA.length/3}];
in vec2 tex, axis, gunUV, barrelUV;
flat in vec2 gunBox, barrelBox;
in vec3 weights;
flat in int coat;
flat in vec4 tint;
layout(location=0) out vec4 color;
layout(location=1) out vec4 normal;
${light}
bool covered(vec2 uv,vec2 box){
  if(box.x<=0.)return false;
  vec2 origin=floor(box/2048.), size=box-origin*2048.;
  if(any(lessThan(uv,vec2(.5)))||any(greaterThan(uv,size-.5)))return false;
  return textureLod(atlas,(origin+uv)*pixel+vec2(0.,.5),0.).r>0.;
}
void main(){
  vec2 p=tex*pixel;
  vec3 m=texture(atlas,p+vec2(0.,.5)).rgb;
  float a=m.r, band=clamp(length(vec2(dFdx(a),dFdy(a))),.001,.36);
  vec2 dx=dFdx(p),dy=dFdy(p);
  if(weights.z>0.||a*weights.y<.001)discard;
  float edge=a;
  if(a<1.&&(covered(gunUV,gunBox)||covered(barrelUV,barrelBox)))
    edge=clamp(1.+(a-.42)/band,0.,1.);
  float alpha=edge*weights.y;
  if(pass!=0){
    color=pass==1?vec4(alpha,0.,0.,0.):vec4(0.,0.,0.,alpha);
    normal=vec4(0.);return;
  }
  vec3 rgb=textureGrad(atlas,p,dx,dy).rgb;
  vec3 w=textureGrad(atlas,p+vec2(.5,0.),dx,dy).rgb;
  float t=clamp(m.g*2./a-1.,-1.,1.);
  vec3 base=mix(K[coat],K[coat+(t>0.?3:4)],abs(t));
  rgb+=1.6*(w.r*base+w.g*K[coat+1]+w.b*K[coat+2]);
  vec2 xy=clamp(vec2(m.b,textureGrad(atlas,p+vec2(.5),dx,dy).r)*2./a-1.,-1.,1.);
  vec3 n=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
  vec3 moved=vec3(mat2(axis.x,axis.y,-axis.y,axis.x)*xy,n.z);
  float gain=clamp(light(moved)/light(n),.36,2.6);
  color=vec4(mix(rgb*(gain*weights.x)*tint.rgb/a,fogc,tint.a),1.)*alpha;
  normal=vec4(moved.xy*.5+.5,.8,1.)*alpha;        // .8：只有枪口、爆炸那一下的光认这个朝向（gl.js）
}`

// 随场景队列提交。整帧只传一次，斜影和挡灯重放同一区间。
export function gameRigDraw(gl,prog,ops,atlas,texture){
  const {p,u}=prog(gameVS,gameFS), R=new RigBatch(atlas.boxes,24,23)
  const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
  for(let i=0;i<8;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,i===7?1:i>=3?4:2,gl.FLOAT,false,R.stride*4,i>=4?40+16*(i-4):8*i)
  }
  gl.bindVertexArray(null)
  gl.useProgram(p);gl.uniform3fv(u['K[0]'],COAT_DATA)
  gl.uniform2f(u.pixel,.5/atlas.w,.5/atlas.h);gl.uniform1i(u.atlas,0)
  let start=0
  R.frame=(cam,fog,kx,ky)=>{
    R.begin();start=0
    R.cam=cam;R.fog=fog;R.kx=kx;R.ky=ky
  }
  R.upload=()=>{
    if(!R.count)return
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bufferData(gl.ARRAY_BUFFER,R.vertices,gl.STREAM_DRAW,0,R.n*R.stride)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,R.indices,gl.STREAM_DRAW,0,R.count)
    gl.useProgram(p);gl.uniform4fv(u.cam,R.cam);gl.uniform3fv(u.fogc,R.fog)
    gl.uniform2f(u.slope,R.kx,R.ky-1)
  }
  R.range=(pass,span)=>ops.push(()=>{
    const count=span.end-span.start
    if(!count)return
    gl.useProgram(p);gl.bindVertexArray(vao);gl.uniform1i(u.pass,pass)
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,span.start*4);R.calls++
  })
  R.flush=()=>{
    if(start!==R.count)R.range(0,{start,end:R.count})
    start=R.count
  }
  return R
}
