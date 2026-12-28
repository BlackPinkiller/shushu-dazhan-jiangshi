// 场景会同时请求数十张大图。限制并发，只有失败的请求会重试。
const queue = [];
let available = 10;
async function read(url, kind, attempt) {
  if (available) --available;
  else await new Promise(resolve => queue.push(resolve));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const r = await fetch(url, { signal:controller.signal, cache:attempt ? 'reload' : 'default' });
    if (!r.ok) throw Object.assign(new Error(String(r.status)), { status:r.status });
    const data = await r[kind]();
    if (kind === 'blob' && (!data.size || data.type.startsWith('text/'))) throw new Error('图片内容异常');
    return data;
  } finally {
    clearTimeout(timer);
    if (queue.length) queue.shift()();
    else ++available;
  }
}

export async function resource(url, kind) {
  for (let i=0; ; ++i) {
    try { return await read(url, kind, i); }
    catch (cause) {
      const status = cause.status;
      if (i < 2 && (!status || status === 408 || status === 429 || status >= 500)) {
        await new Promise(resolve => setTimeout(resolve, i ? 1400 : 400));
        continue;
      }
      const why = status ? '请求失败（' + status + '）' : cause.name === 'AbortError' ? '连接超时' :
        cause instanceof SyntaxError ? '数据格式异常' : cause instanceof TypeError ? '网络请求中断' : cause.message;
      throw new Error(why + '　' + url, { cause });
    }
  }
}

// 预取可能早于场景装配失败。先接住异常，到对应步骤再交给加载页。
export function preload(promise) {
  promise.catch(() => {});
  return () => promise;
}
