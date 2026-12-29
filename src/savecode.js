function mapFields(v, fn) {
  for (const k of Object.keys(v)) v[k] = fn(v[k]);
  return v;
}
// 普通数组加零作标记。每种字段顺序只记一次，缺字段不占列内位置。
function pack(v) {
  if (!v || typeof v !== 'object') return v;
  if (!Array.isArray(v)) return mapFields(v, pack);
  if (v.length < 3 || !v.every(x => x && typeof x === 'object' && !Array.isArray(x)))
    return [0, ...v.map(pack)];
  const fields = new Map(), cols = [], shapes = [], seen = new Map();
  const rows = v.map(row => {
    const order = Object.keys(row).map(k => {
      if (!fields.has(k)) fields.set(k, cols.push([]) - 1);
      const i = fields.get(k);
      cols[i].push(pack(row[k]));
      return i;
    });
    const key = order.join();
    if (!seen.has(key)) seen.set(key, shapes.push(order) - 1);
    return seen.get(key);
  });
  return [[...fields.keys()], shapes, rows, cols];
}
function unpack(v) {
  if (!v || typeof v !== 'object') return v;
  if (!Array.isArray(v)) return mapFields(v, unpack);
  if (v[0] === 0) return v.slice(1).map(unpack);
  const [keys, shapes, rows, cols] = v, pos = keys.map(() => 0);
  return rows.map(r => {
    const row = Object.create(null);
    for (const i of shapes[r]) row[keys[i]] = unpack(cols[i][pos[i]++]);
    return row;
  });
}
// 用最高位和尾数近似二进制对数，反查概率，避免各平台浮点函数的舍入差异。
function log(n) {
  const e = 31 - Math.clz32(n);
  return (e << 6) + ((n << 6) >>> e) - 64;
}
const prob = new Uint16Array(1537);
for (let i = 0, p = 1; i < prob.length; i++) {
  while (p < 4095 && log(p) - log(4096 - p) < i - 768) p++;
  prob[i] = p;
}
// 编解码共用预测和更新，保证每一位用到的历史完全相同。
function mix(data, src) {
  const counts = new Uint16Array(1 << 21), last = new Int32Array(65536);
  const ctx = new Int32Array(4), x = new Int32Array(5), w = new Int32Array(5 * 16);
  const out = [];
  let lo = 0, hi = 0xffffffff, code = 0, pos = 0, history = 0, match = 0, run = 0;
  if (src) for (let i = 0; i < 4; i++) code = (code * 256 + src[pos++]) >>> 0;
  for (let i = 0; i < data.length; i++) {
    const key = Math.imul(history & 0xffffff, 0x9e3779b1) >>> 16;
    if (!run && last[key]) { match = last[key]; run = 1; }
    last[key] = i;
    let prefix = 1;
    for (let b = 7; b >= 0; b--) {
      // 当前位前缀分别配上前零、一、二、四个字节。
      ctx[0] = prefix;
      ctx[1] = 256 + ((history & 255) << 8) + prefix;
      ctx[2] = 131072 + (Math.imul(history & 65535, 2654435761) >>> 13 ^ prefix);
      ctx[3] = 1048576 + (Math.imul(history, 2654435761) >>> 12 ^ prefix);
      const base = (b + (run ? 8 : 0)) * 5;
      let sum = 0;
      for (let j = 0; j < 4; j++) {
        const c = counts[ctx[j]];
        x[j] = log(1 + 4 * (c >>> 8)) - log(1 + 4 * (c & 255));
        sum += w[base + j] * x[j];
      }
      x[4] = run ? ((data[match] >> b & 1) ? 1 : -1) * (192 + log(Math.min(run, 255))) : 0;
      sum += w[base + 4] * x[4];
      const p = prob[Math.max(0, Math.min(1536, 768 + (sum >> 12)))];
      // 区间两端高字节一致时即可输出，乘积不超过安全整数范围。
      const mid = lo + Math.floor((hi - lo) * p / 4096);
      const bit = src ? +(code <= mid) : data[i] >> b & 1;
      if (bit) hi = mid; else lo = mid + 1;
      while ((lo ^ hi) >>> 24 === 0) {
        if (src) {
          if (pos >= src.length) throw Error('存档不完整');
          code = (code * 256 + src[pos++]) >>> 0;
        } else out.push(lo >>> 24);
        lo = lo << 8 >>> 0;
        hi = (hi << 8 | 255) >>> 0;
      }
      // 按预测误差调整权重，计数饱和时减半以适应新内容。
      const err = bit * 4096 - p;
      for (let j = 0; j < 5; j++) w[base + j] += (x[j] * err + 2048) >> 12;
      for (let j = 0; j < 4; j++) {
        const k = ctx[j], c = counts[k] + (bit ? 256 : 1);
        counts[k] = c >= 0xff00 || (c & 255) === 255 ? (c >>> 1) & 0x7f7f : c;
      }
      if (run && (data[match] >> b & 1) !== bit) run = 0;
      prefix = prefix * 2 + bit;
    }
    if (run) { match++; run++; }
    data[i] = prefix & 255;
    history = history << 8 | data[i];
  }
  if (src && (pos !== src.length || code !== lo)) throw Error('存档尾部错误');
  out.push(lo >>> 24, lo >>> 16 & 255, lo >>> 8 & 255, lo & 255);
  return out;
}
// 校验覆盖长度和压缩数据，分配解码缓冲区前即可拒绝损坏的存档。
function crc(bytes) {
  let c = -1;
  for (const b of bytes) {
    c ^= b;
    for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}
function base64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function restore(value) {
  return JSON.stringify(value).replace(/"(?:[^"\\]|\\.)*"/g, t => /^"#-?\d+"$/.test(t) ? t.slice(2, -1) : t.replace(/^"##/, '"#'));
}
export function encode(json) {
  try {
    // 超出安全范围的整数先保留原文，双写字符串开头的井号以免冲突。
    const safe = json.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, t =>
      t[0] === '"' ? t.replace(/^"(?:#|\\u0023)/, '"##') : /^-?\d{16,}$/.test(t) ? '"#' + t + '"' : t);
    const value = JSON.parse(safe, (_, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10000) / 10000 : v);
    const expected = restore(value);
    const data = new TextEncoder().encode(JSON.stringify(pack(value)));
    const body = mix(data), bytes = new Uint8Array(body.length + 8), view = new DataView(bytes.buffer);
    bytes.set(body, 8);
    view.setUint32(4, data.length);
    view.setUint32(0, crc(bytes.subarray(4)));
    const code = 'SHU1.' + base64(bytes);
    if (decode(code) === expected) return code;
  } catch {}
  return json;
}
export function decode(input) {
  const raw = input.trim().replace(/^[\u200b-\u200f\u2060\s]+/, '');
  if (/^[{\[]/.test(raw)) { JSON.parse(raw); return raw; }
  const s = raw.replace(/[\s\u200b-\u200f\u2060\ufeff]/g, '');
  if (s.length > 8000000 || !/^SHU1\.[\w-]+$/.test(s)) throw Error('存档格式错误');
  const body = s.slice(5);
  const bytes = Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const view = new DataView(bytes.buffer), n = view.getUint32(4);
  if (!n || n > 4000000 || base64(bytes) !== body || crc(bytes.subarray(4)) !== view.getUint32(0)) throw Error('存档校验失败');
  const data = new Uint8Array(n); mix(data, bytes.subarray(8));
  return restore(unpack(JSON.parse(new TextDecoder().decode(data))));
}
