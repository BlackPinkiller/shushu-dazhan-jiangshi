import {RK} from '../base.js';
// 旧场景 r 图左边是备弹，右边是卸下的枪。箱口位置用画笔坐标，装填和场景共用。
export const reserves={
  m67:[-49,-19],molotov:[-49,-18],t89gd:[-50,-17],gm94:[-50,-17],xm25:[-50,-17],
  bazooka:[-54,-24],m20sb:[-54,-24],law:[-57,-33],smaw:[-54,-27],rpg29:[-54,-27],pf98:[-54,-27],mro:[-57,-33],rpom:[-57,-33],
  stick:[-49,-20],mills:[-49,-19],rg:[-50,-17],m79:[-50,-17],m32:[-50,-17],
  rpg7:[-54,-24],pzf100:[-59,-43],carlg:[-54,-27],rpoa:[-57,-33],m202:[-53,-21]
};
const pieces=new WeakMap();
export function reserveFrame(f){
  let a=pieces.get(f);
  if(a)return a;
  const [x,y,w,h]=f.o,W=Math.min(w,x-31*RK);
  a=[f[0],f[1],f[0]+(f[2]-f[0])*W/w,f[3]];
  a.t=f.t;a.o=[x,y,W,h];pieces.set(f,a);
  return a;
}
