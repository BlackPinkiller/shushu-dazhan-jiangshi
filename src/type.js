// 游戏自己带的字体。整份的从哪来、怎么裁见 tools/fonts.py；界面里谁用哪款在 ui.css 开头那几个变量
const L = { SDCut: 'cut', SDDin: 'din', SDSay: 'say', SDPen: 'pen', SDDraft: 'draft' };
// 进游戏以前装好，不会先闪一下系统的字。没下来就用系统字体，照样能玩
export const loadType = blobOf => globalThis.FontFace ? Promise.all(Object.entries(L).map(async ([k, n]) => {
  try { const f = new FontFace(k, await (await blobOf(`art/font/${n}.woff2`)).arrayBuffer(), { weight: n === 'din' ? '400 700' : '100 900' }); document.fonts.add(await f.load()); } catch (e) { console.warn('字体', n, e.message); }
})) : Promise.resolve();
