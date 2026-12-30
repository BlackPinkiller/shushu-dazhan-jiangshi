// 界面的开合、点按从这一处出声。买东西、做完了、不行这些由各自的地方自己放
import { snd } from './audio.js';
// 一下点击常常又关又开又翻页：等它处理完，只放最要紧的那一声；已经响过别的界面声就不添了
const RANK = { click: 1, shut: 2, lever: 3, page: 4 };
let next = null, at = 0, mine = -1;
// 这一下自己有专门的声（敲钟、出发、换枪、招募），或者这一下不算数：点按声就不放。ms 是往后多久都不放
export const own = (ms = 0) => { mine = performance.now() + ms; };
const play = () => { const [k, a] = next; next = null; if (mine >= at || snd.uiT >= at) return; snd[k]?.(a); };
export const cue = (k, a) => { if (!next) { at = performance.now(); setTimeout(play); } if (!next || RANK[k] > RANK[next[0]]) next = [k, a]; };
// 在按钮自己处理之前先记下：拨杆原来是开是关、这一下从什么时候算起
export const initUiSound = () => addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b || b.closest('.dbg')) return;
  if (b.querySelector('.sw_')) cue('lever', !!b.closest('.off')); else cue('click');
}, true);
