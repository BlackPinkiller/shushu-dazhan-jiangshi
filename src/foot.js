// 墙根的大个子（巨尸、降级的 Boss、Boss）：前排架着的家伙压不到它，就换木柄手榴弹往下扔，它倒了再换回来。挂在 Sim 上用
// 12-29 她说“远处重武器没解决掉, 到了墙根前排很难解决掉, 经常会出现前排全军覆没”。量出来是墙一高，前排架着的重机枪、榴弹发射器压不到墙根，只能干看着。她又说“别改简单, 原来也能过的, 只是让你稍微平衡一下”，所以拿轻武器的照旧，血和只数都没动
import { heavy } from './goods.js';
const NEAR = 135, WIDE = .55;
export const Foot = {
  // 离这只鼠最近的、站在墙根的大个子
  footFoe(s) {
    let b = -1, d = WIDE;
    for (const i of this.el) {
      if (i >= this.n || this.st[i] || this.type[i] < 10 || this.x[i] < 20 || this.x[i] > NEAR || (this.bossOf(i) || this.mobOf(i))?.hide) continue;
      const q = Math.abs(this.z[i] - s.z); if (q < d) { d = q; b = i; }
    }
    return b;
  },
  footStep(s, dt) {
    if (s.main) {
      if (s.main.why !== 'foot') return;
      if (s.dry) { s.noFoot = this.t + 12; return this.mainBack(s); }
      s.main.t = this.footFoe(s) < 0 ? s.main.t + dt : 0; if (s.main.t > .8) this.mainBack(s);
      return;
    }
    if (s.row !== 'front' || s.du || s.mil || !heavy(s.g) || !s.r || s.r.mil || s.dry || s.noFoot > this.t || (s.lookT = (s.lookT || 0) - dt) > 0) return; s.lookT = .2;
    const i = this.footFoe(s); if (i >= 0 && this.aimY(s, i) === null) this.toSide(s, 'foot');
  },
};
