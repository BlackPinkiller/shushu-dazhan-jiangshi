import {COAT_DATA} from './coats.js'
export const light=`float light(vec3 n){
  float d=dot(n,vec3(.50,-.62,.6));
  return .758*pow(max(0.,(d+.22)/1.22),1.25)+.265-.046*n.y
    +.49*pow(max(0.,dot(n.xy,vec2(-.85,-.4))),3.)*pow(max(0.,1.-n.z),1.2);
}
`
// 把同一只鼠的世界顶点投回枪身纹理。矩阵从绘制用的四角反解，兼容侧转和镜像。
export function receiverMatrix(m,d=new Float64Array(6)){
  const a=m.data,x=a[7]-a[0],y=a[8]-a[1],u=a[14]-a[0],v=a[15]-a[1],det=x*v-y*u
  d[0]=a[9]*v/det;d[1]=-a[9]*u/det;d[2]=-a[0]*d[0]-a[1]*d[1]
  d[3]=-a[17]*y/det;d[4]=a[17]*x/det;d[5]=-a[0]*d[3]-a[1]*d[4]
  return d
}
// 游戏批次。普通顶点只带位置、UV、法线、明暗和两个 16 位编号。
// 第一号取整只鼠的灯光和材质，第二号低四位标记枪、遮挡和裁剪，高位指向局部补充数据。
// 裁剪线和枪身反投影仍在 JS 双精度下求，写入时才舍入，避免边沿闪出一行像素。
export class GameBatch{
  constructor(entries,capacity=40){
    this.entries=entries;this.stride=8
    this.matrix=new Float64Array(6);this.hinge=new Float64Array(6)
    this.vertices=new Float32Array(1024*capacity*8)
    this.tags=new Uint32Array(this.vertices.buffer)
    this.indices=new Uint16Array(1024*capacity*6)
    this.table=new Float32Array(256*32*4)
    this.grid=[];this.begin()
  }
  begin(){this.grid.length=this.tiles||0;this.n=this.count=this.calls=this.used=this.tiles=0;this.same=true}
  get rows(){return (this.used+255)>>8}
  get bytes(){return this.n*32+this.count*this.indices.BYTES_PER_ELEMENT+this.rows*4096}
  grow(n){
    const size=Math.max(n,this.vertices.length/4)
    if(n*8>this.vertices.length){
      const v=new Float32Array(size*8);v.set(this.vertices);this.vertices=v;this.tags=new Uint32Array(v.buffer)
    }
    // WebGL2 把 0xffff 当作图元重启。超过这个数才换宽索引。
    const b=this.indices
    if(n*6>b.length||n>=65536&&b.BYTES_PER_ELEMENT===2){
      this.indices=n>=65536?new Uint32Array(size*6):new Uint16Array(size*6)
      this.indices.set(b)
    }
  }
  // 受伤、点亮和枪管升温不改变顶点。复用上一帧几何时也重写这两个像素。
  style(base,y,coat,alpha,s){
    const t=this.table
    t[base]=s.light;t[base+1]=s.red;t[base+2]=s.fog;t[base+3]=y
    t[base+4]=coat;t[base+5]=+s.shadow;t[base+6]=s.red+s.hot;t[base+7]=alpha
  }
  spr(P,x,y,k=1,coat=0,alpha=1,s){
    const body=P.receiver,extra=P.barrel,A=body&&receiverMatrix(body,this.matrix),B=extra&&receiverMatrix(extra,this.hinge)
    const box=body&&this.entries[body.name],part=extra&&this.entries[extra.name]
    const id=this.used,base=id*4
    if(id>=65536)throw Error('骨骼材质表溢出')
    if(base+16384>this.table.length){
      const more=new Float32Array(this.table.length*2);more.set(this.table);this.table=more
    }
    const t=this.table
    this.style(base,y,coat,alpha,s)
    if(box){t[base+8]=box.x*2048+box.w;t[base+9]=box.y*2048+box.h}
    if(part){t[base+10]=part.x*2048+part.w;t[base+11]=part.y*2048+part.h}
    let m0=false,m1=false,u=body||extra?3:2
    for(let j=0;j<P.meshes.length;j++){
      const m=P.meshes[j],a=this.entries[m.name],d=m.data,n=d.length/7,off=this.n,end=off+n
      if(end*8>this.vertices.length||end*6>this.indices.length||end>=65536&&this.indices.BYTES_PER_ELEMENT===2)this.grow(end)
      const v=this.vertices,tag=this.tags,X=a.x,Y=a.y,hot=id+(m.weapon?65536:0)
      if(m===body)m0=true
      if(m===extra)m1=true
      const c=m.fur&&m0,b=m.fur&&m1,clip=m.clip,blend=clip||m.alpha!==1
      if(!c&&!b&&!blend){
        for(let i=0,h=off*8;i<d.length;i+=7,h+=8){
          v[h]=x+k*d[i];v[h+1]=y-k*d[i+1];v[h+2]=X+d[i+2];v[h+3]=Y+d[i+3]
          v[h+4]=d[i+4];v[h+5]=d[i+5];v[h+6]=d[i+6];tag[h+7]=hot
        }
      }else{
        const flags=hot+(c?131072:0)+(b?262144:0)+(blend?524288:0)
        if(u+n*(blend&& (c||b)?2:1)>4096)throw Error('骨骼遮挡表溢出')
        for(let i=0,h=off*8;i<d.length;i+=7,h+=8){
          const U=d[i],V=d[i+1]
          v[h]=x+k*U;v[h+1]=y-k*V;v[h+2]=X+d[i+2];v[h+3]=Y+d[i+3]
          v[h+4]=d[i+4];v[h+5]=d[i+5];v[h+6]=d[i+6];tag[h+7]=flags+(u<<20)
          let l=base+4*u
          if(c){t[l]=A[0]*U+A[1]*V+A[2];t[l+1]=A[3]*U+A[4]*V+A[5]}
          if(b){t[l+2]=B[0]*U+B[1]*V+B[2];t[l+3]=B[3]*U+B[4]*V+B[5]}
          if(c||b){l+=4;u++}
          if(blend){t[l]=m.alpha*alpha;t[l+1]=clip?(U-clip[0])*clip[2]+(V-clip[1])*clip[3]:-1;u++}
        }
      }
      // 网格次序没变就不用再拼三角形。前缀变化后，后续索引全部重新写。
      const tile=this.tiles++,key=m.nx*65536+m.ny
      if(this.same&&this.grid[tile]===key)this.count+=m.nx*m.ny*6
      else{
        this.same=false;this.grid[tile]=key
        let h=this.count
        const indices=this.indices,w=m.nx+1
        for(let row=0;row<m.ny;row++)for(let col=0;col<m.nx;col++){
          const p=off+row*w+col,q=p+w
          indices[h++]=p;indices[h++]=p+1;indices[h++]=q;indices[h++]=q+1;indices[h++]=q;indices[h++]=p+1
        }
        this.count=h
      }
      this.n=end
    }
    this.used=id+u
  }
}

const gameVS=`#version 300 es
layout(location=0) in vec2 position;
layout(location=1) in vec2 uv;
layout(location=2) in vec2 rotation;
layout(location=3) in float tone;
layout(location=4) in uvec2 refs;
uniform highp sampler2D actors;
vec4 item(int n){return texelFetch(actors,ivec2(n&255,n>>8),0);}
uniform vec4 cam;
uniform vec2 slope;
uniform int pass;
out vec2 tex, axis, gunUV, barrelUV;
flat out vec2 gunBox, barrelBox;
out vec3 weights;
flat out int coat;
flat out vec4 tint;
void main(){
  int id=int(refs.x), f=int(refs.y), j=id+(f>>4);
  vec4 style=item(id), mat=item(id+1);
  float shade=mat.y;
  if((f&1)!=0)style.y=mat.z;
  vec2 p=position;
  if(pass==1){
    if(shade<=0.)p=vec2(-1e6);
    else p+=slope*(p.y-style.w);
  }
  gl_Position=vec4((p-cam.xy)*cam.zw,0.,1.);
  tex=uv;axis=rotation;
  gunUV=vec2(0.);barrelUV=vec2(0.);gunBox=vec2(0.);barrelBox=vec2(0.);
  if((f&6)!=0){
    vec4 boxes=item(id+2), localUV=item(j++);
    if((f&2)!=0){gunBox=boxes.xy;gunUV=localUV.xy;}
    if((f&4)!=0){barrelBox=boxes.zw;barrelUV=localUV.zw;}
  }
  weights=vec3(tone,(f&8)!=0?item(j).xy:vec2(mat.w,-1.));
  if(pass==1)weights.y*=shade;
  coat=int(mat.x+.5)*5;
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
export function gameRigDraw(gl,prog,ops,atlas,texture,capacity){
  const {p,u}=prog(gameVS,gameFS), R=new GameBatch(atlas.boxes,capacity)
  const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
  for(let i=0;i<5;i++){
    gl.enableVertexAttribArray(i)
    if(i===4)gl.vertexAttribIPointer(i,2,gl.UNSIGNED_SHORT,32,28)
    else gl.vertexAttribPointer(i,i===3?1:2,gl.FLOAT,false,32,8*i)
  }
  const table=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,table)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  let height=0
  gl.bindVertexArray(null)
  gl.useProgram(p);gl.uniform3fv(u['K[0]'],COAT_DATA)
  gl.uniform2f(u.pixel,.5/atlas.w,.5/atlas.h);gl.uniform1i(u.atlas,9);gl.uniform1i(u.actors,10)
  const draws=[]
  let start=0,used=0,last=-1
  R.frame=(cam,fog,kx,ky)=>{
    R.begin();start=used=0;last=-1
    R.cam=cam;R.fog=fog;R.kx=kx;R.ky=ky
  }
  R.upload=()=>{
    if(!R.count)return
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bufferData(gl.ARRAY_BUFFER,R.vertices,gl.STREAM_DRAW,0,R.n*R.stride)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,R.indices,gl.STREAM_DRAW,0,R.count)
    gl.useProgram(p);gl.uniform4fv(u.cam,R.cam);gl.uniform3fv(u.fogc,R.fog)
    gl.uniform2f(u.slope,R.kx,R.ky-1)
    // 场景和合成占用 0 到 8。炮身夹在两段鼠中间时，不用来回切换两张骨骼纹理。
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,table)
    if(height<R.rows){
      height=R.table.length/1024
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,256,height,0,gl.RGBA,gl.FLOAT,null)
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,R.rows,gl.RGBA,gl.FLOAT,R.table,0)
    gl.activeTexture(gl.TEXTURE0)
  }
  // 阴影入队时本体尚未画完，执行时再取终点。普通批次把区间直接存在复用的绘制命令上。
  function command(){
    function draw(){
      const span=draw.span,count=span.end-span.start
      if(!count)return
      gl.useProgram(p);gl.bindVertexArray(vao)
      if(last!==draw.pass)gl.uniform1i(u.pass,last=draw.pass)
      const bytes=R.indices.BYTES_PER_ELEMENT
      gl.drawElements(gl.TRIANGLES,count,bytes===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,span.start*bytes);R.calls++
    }
    return draw
  }
  R.range=(pass,span)=>{
    const i=used++,draw=draws[i]??=command()
    draw.pass=pass;draw.span=span||draw
    if(!span){draw.start=start;draw.end=R.count}
    ops.push(draw)
  }
  R.flush=()=>{
    if(start!==R.count)R.range(0)
    start=R.count
  }
  return R
}
