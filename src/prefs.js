// 设置：音量、画面、镜头。跟进度分开存，重新开始也不丢
const KEY = 'shuda-set', DEF = { snd: 1, all: 1, war: 1, env: 1, ui: 1, away: 0, lum: 1, shake: 1, pan: 1, fps: 0, uz: 1 };
const LIM = { lum: [.7, 1.3], pan: [.5, 2], uz: [.7, 1.5] }, FPS = [30, 60, 0], hear = new Set();
const fit = (k, v) => { if (v === null || v === '' || !Number.isFinite(+v)) return DEF[k]; v = +v; if (k === 'snd' || k === 'away') return v ? 1 : 0; if (k === 'fps') return FPS.includes(v) ? v : 0; const [a, b] = LIM[k] || [0, 1]; return Math.min(b, Math.max(a, v)); };
export const SET = { ...DEF };
try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in DEF) if (k in o) SET[k] = fit(k, o[k]); } catch { /* 存不了就只管这一次 */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch { /* 同上 */ } hear.forEach(f => f(SET)); };
export const setPref = (k, v) => { SET[k] = fit(k, v); keep(); };
export const resetPref = () => { Object.assign(SET, DEF); keep(); };
export const onPref = f => { hear.add(f); f(SET); };
