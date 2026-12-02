// Lightweight ZIP (STORE method, no compression, offline)
const enc = new TextEncoder(), dec = new TextDecoder();
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const u16 = v => new Uint8Array([v & 255, (v >>> 8) & 255]);
const u32 = v => new Uint8Array([v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]);
function join(parts) {
  const n = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export async function createZip(entries) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const [name, value] of entries) {
    const nb = enc.encode(name);
    const data = value instanceof Uint8Array ? value : enc.encode(String(value));
    const crc = crc32(data);
    const local = join([
      u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
      u32(crc), u32(data.length), u32(data.length), u16(nb.length), u16(0), nb, data
    ]);
    locals.push(local);
    const central = join([
      u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
      u32(crc), u32(data.length), u32(data.length),
      u16(nb.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), nb
    ]);
    centrals.push(central);
    offset += local.length;
  }
  const cd = join(centrals);
  const end = join([
    u32(0x06054b50), u16(0), u16(0),
    u16(centrals.length), u16(centrals.length),
    u32(cd.length), u32(offset), u16(0)
  ]);
  return new Blob([join([...locals, cd, end])], { type: 'application/zip' });
}

export async function readZip(file) {
  const b = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw Error('Invalid ZIP file');
  const count = view.getUint16(eocd + 10, true);
  const start = view.getUint32(eocd + 16, true);
  const out = [];
  let p = start;
  for (let i = 0; i < count; i++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw Error('Invalid ZIP directory');
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 24, true);
    const nl = view.getUint16(p + 28, true);
    const el = view.getUint16(p + 30, true);
    const cl = view.getUint16(p + 32, true);
    const lo = view.getUint32(p + 42, true);
    const name = dec.decode(b.slice(p + 46, p + 46 + nl));
    p += 46 + nl + el + cl;
    if (name.endsWith('/')) continue;
    const lnl = view.getUint16(lo + 26, true);
    const lel = view.getUint16(lo + 28, true);
    const dataStart = lo + 30 + lnl + lel;
    const raw = b.slice(dataStart, dataStart + size);
    if (method !== 0) throw Error('Compressed ZIP not supported. Use CodeNest export.');
    out.push([name, raw]);
  }
  return out;
}

