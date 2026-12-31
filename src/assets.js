// 下图。网慢、断断续续也要下得完：有字节在来就一直等，断了从断的地方接着下，不从头来。
// 下完的按内容存一份在浏览器里（art/files.json 记着每张多大、是哪一版），刷新、游戏更新以后，没变的图不用再下
const HOLD = 'shuda-art';
export const net = { seats: 10, stall: 15000, waits: [400, 1200, 3000, 6000], idle: 15000, got: 0, all: 0, live: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms)), LD = () => globalThis.LD;

// ---- 清单和本机的存货。开发服务器写着 no-store，图随时在改，就不认清单 ----
let list, store, line = Promise.resolve();
const files = () => list ??= (async () => {
  try {
    const r = await take('art/files.json', { cache: 'no-cache' });
    return /no-store/.test(r.cc) || !globalThis.crypto?.subtle ? null : JSON.parse(await r.data.text());
  } catch (e) { if (e.status && !again(e.status)) return null; throw e; }
})().catch(e => { list = null; throw e; });
const shelf = () => store ??= globalThis.caches ? caches.open(HOLD).catch(() => null) : Promise.resolve(null);
const put = (key, blob) => line = line.then(async () => { const c = await shelf(); if (c) await c.put(key, new Response(blob)); }).catch(() => { });        // 一份一份排着存，存不下就算了
const sha = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].slice(0, 6).map(v => v.toString(16).padStart(2, '0')).join('');
// 给 <img> 用的地址：带上版本，改过的图不会拿到旧的
export const urlOf = async u => new URL(await keyOf(u), document.baseURI).href;
const keyOf = async u => { const w = (await files())?.[u]; return w ? u + '?v=' + w[1] : u; };
// 清单里没有的旧图丢掉。进了游戏、闲下来再做
export async function sweep() {
  try {
    const L = await files(), c = L && await shelf(); if (!c) return;
    const keep = new Set(Object.entries(L).map(([u, w]) => new URL(u + '?v=' + w[1], document.baseURI).href));
    for (const q of await c.keys()) if (!keep.has(q.url)) await c.delete(q);
  } catch { /* 清不了不影响玩 */ }
}

// ---- 一趟请求：限着同时几份，多久没来字节就算断 ----
const queue = []; let free = net.seats;
const seat = () => free > 0 ? void --free : new Promise(r => queue.push(r)), leave = () => { if (queue.length) queue.shift()(); else ++free; };
async function take(url, opt = {}, bits = [], n = 0, sized = 0) {
  await seat(); const ctl = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => ctl.abort(), net.stall); };
  try {
    alive(); const r = await fetch(url, { ...opt, signal: ctl.signal, headers: n ? { Range: `bytes=${n}-` } : {} });
    if (r.status === 416) bits.length = 0;
    if (!r.ok) throw Object.assign(new Error(String(r.status)), { status: r.status });
    if (n && !(r.status === 206 && r.headers.get('content-range')?.startsWith(`bytes ${n}-`))) { net.got -= sized ? n : 0; bits.length = n = 0; if (r.status === 206) throw new Error('接不上'); }
    const type = r.headers.get('content-type') || '';
    if (/\.(webp|woff2)/.test(url) && type.startsWith('text/')) throw new Error('图片内容异常');
    if (r.body) for (const q = r.body.getReader(); ;) { const { done, value } = await q.read(); if (done) break; alive(); bits.push(value); if (sized) net.got += value.length; show(); }
    else bits.push(new Uint8Array(await r.arrayBuffer()));
    return { data: new Blob(bits, { type: type.split(';')[0] }), cc: r.headers.get('cache-control') || '' };
  } finally { clearTimeout(timer); leave(); }
}

// ---- 断了怎么办：先自己试几回，还不行就停在加载页上，点重试、网回来、或者过一会儿都接着下 ----
let gate, wake;
const shut = () => gate ??= new Promise(r => { stash(); wake = () => { gate = null; wake = null; clearTimeout(t); LD()?.net?.('', null); r(); }; const t = setTimeout(() => wake?.(), net.idle); LD()?.net?.('网络中断，恢复后自动继续', () => wake?.()); });
globalThis.addEventListener?.('online', () => wake?.());
let at = 0;
const show = () => { const t = performance.now(); if (t - at < 250) return; at = t; LD()?.net?.(net.live && net.all ? `${(net.got / 1e6).toFixed(1)} / ${(net.all / 1e6).toFixed(1)} MB` : ''); };
const again = s => !s || s === 408 || s === 416 || s === 429 || s >= 500;
const why = e => e.status ? `请求失败（${e.status}）` : e.name === 'AbortError' ? '连接超时' : e instanceof SyntaxError ? '数据格式异常' : e instanceof TypeError ? '网络请求中断' : e.message;

const flying = new Map();        // 正在下的：[已经到手的字节]。切到后台、关页面的时候把半截也存下
const stash = () => shelf().then(c => { if (c) for (const [key, bits] of flying) if (bits.length) c.put(key, new Response(new Blob(bits))).catch(() => { }); });        // 关页面就一眨眼，不排队
globalThis.addEventListener?.('pagehide', stash); globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) stash(); });

async function pull(u, fresh=false) {
  let want; for (let k = 0; want === undefined; k++) try { want = (await files())?.[u] || null; } catch { await (k < net.waits.length ? sleep(net.waits[k]) : shut()); }
  const key = want ? u + '?v=' + want[1] : u, size = want?.[0] || 0, part = size && /\.(webp|woff2)$/.test(u), bits = [], c = want && await shelf();
  const old = !fresh && c && await c.match(key).then(r => r?.blob()).catch(() => null);
  if (old?.size === size && size) return old;
  if (old && part && old.size < size) bits.push(old);
  const len = () => bits.reduce((a, b) => a + (b.size ?? b.length), 0); net.all += size; net.got += len(); net.live++; if (part) flying.set(key, bits);
  try {
    for (let miss = 0, bad = 0; ;) {
      const had = len();
      try {
        const { data } = await take(key, { cache: had || fresh ? 'no-store' : bad ? 'reload' : 'default' }, bits, had, size);
        if (!data.size) throw new Error('文件不完整');
        if (!want) return data;
        if (data.size === size && await sha(data) === want[1]) { put(key, data); return data; }
        if (data.size < size && part) throw new Error('文件不完整');
        net.got -= len(); bits.length = 0; if (++bad > 1) return data;        // 清单跟服务器对不上（正好在更新），照用，不存
      } catch (e) {
        if (!again(e.status)) throw new Error(why(e) + '　' + u, { cause: e });
        if (!part) { if (size) net.got -= len(); bits.length = 0; }
        miss = len() > had ? 0 : miss + 1;
        await (miss <= net.waits.length && globalThis.navigator?.onLine !== false ? sleep(net.waits[Math.max(0, miss - 1)]) : shut());
      }
    }
  } finally { flying.delete(key); if (!--net.live) { net.got = net.all = at = 0; LD()?.net?.(''); } }
}

const early = new Map();
// 后面肯定要用的先排上队，用到的时候已经在下了
export const ahead = L => { for (const u of L) if (!early.has(u)) { const p = pull(u); p.catch(() => { }); early.set(u, p); } };
export async function resource(u, kind, fresh=false) {
  const p = early.get(u); early.delete(u); const b = await (p || pull(u,fresh)); if (kind === 'blob') return b;
  try { return JSON.parse(await b.text()); } catch (e) { throw new Error(why(e) + '　' + u, { cause: e }); }
}

// 预取可能早于场景装配失败。先接住异常，到对应步骤再交给加载页。
export function preload(promise) {
  promise.catch(() => {});
  return () => promise;
}
// 界面上直接用地址的图：没下来的隔一会儿再要，不留空白
globalThis.document?.addEventListener('error', e => {
  const q = e.target; if (!(q instanceof HTMLImageElement) || !/^https?:.*\/art\//.test(q.src) || (q.tries = (q.tries || 0) + 1) > 5) return;
  const s = q.src; setTimeout(() => { if (q.isConnected && q.src === s) { q.src = ''; q.src = s; } }, 800 * 2 ** q.tries);
}, true);
