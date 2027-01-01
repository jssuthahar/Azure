/** A small ZIP writer: files are stored as they are, with no compression and no library. */
const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** `files` by path. Scripts (.sh) can be run after unzipping on macOS and Linux. */
export function zip(files: Record<string, string>, when = new Date()): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), local: Uint8Array[] = [], central: Uint8Array[] = []; let at = 0;
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1), date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  /** [value, number of bytes], lowest byte first. */
  const bytes = (...v: [number, 2 | 4][]) => { const b = new Uint8Array(v.reduce((s, x) => s + x[1], 0)), d = new DataView(b.buffer); let i = 0; for (const [x, n] of v) { if (n === 2) d.setUint16(i, x, true); else d.setUint32(i, x, true); i += n; } return b; };
  const list = Object.entries(files);
  for (const [name, text] of list) {
    const n = enc.encode(name), body = enc.encode(text), sum = crc(body), mode = name.endsWith('.sh') ? 0o100755 : 0o100644;
    const same: [number, 2 | 4][] = [[20, 2], [0x0800, 2], [0, 2], [time, 2], [date, 2], [sum, 4], [body.length, 4], [body.length, 4], [n.length, 2], [0, 2]];
    const head = bytes([0x04034b50, 4], ...same);
    local.push(head, n, body);
    central.push(bytes([0x02014b50, 4], [0x0314, 2], ...same, [0, 2], [0, 2], [0, 2], [(mode << 16) >>> 0, 4], [at, 4]), n);
    at += head.length + n.length + body.length;
  }
  const size = central.reduce((s, x) => s + x.length, 0), parts = [...local, ...central, bytes([0x06054b50, 4], [0, 2], [0, 2], [list.length, 2], [list.length, 2], [size, 4], [at, 4], [0, 2])];
  const out = new Uint8Array(at + size + 22); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out;
}
