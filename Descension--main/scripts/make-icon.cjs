const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

// Minimal zero-dependency PNG encoder (RGBA)
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ -1) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(w, h, rgba) {
  const stride = w * 4 + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const setPx = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
  };
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const rad = size * 0.46;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d > rad) continue;
      // Outer gold rim
      if (d >= rad - Math.max(1.5, size * 0.06)) {
        setPx(x, y, 201, 162, 39, 255);
      } else if (d >= rad - Math.max(2.5, size * 0.095)) {
        setPx(x, y, 90, 13, 13, 255);
      } else {
        // Dark radial gradient
        const t = d / rad;
        const r = Math.round(42 * (1 - t) + 8 * t);
        const g = Math.round(10 * (1 - t) + 4 * t);
        const b = Math.round(14 * (1 - t) + 5 * t);
        setPx(x, y, r, g, b, 255);
      }
    }
  }

  // Draw gothic Descension cross + crimson flame core
  const nx = (x) => Math.round(x * size);
  const fillRect = (x0, y0, x1, y1, col) => {
    for (let y = Math.max(0, y0); y <= Math.min(size - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(size - 1, x1); x++) {
        setPx(x, y, col[0], col[1], col[2], 255);
      }
    }
  };
  const darkRed = [118, 18, 30];
  const gold = [218, 179, 68];
  const brightGold = [245, 218, 132];
  const crimson = [205, 36, 52];

  // Outer shadow cross
  fillRect(nx(0.43), nx(0.18), nx(0.57), nx(0.82), darkRed);
  fillRect(nx(0.24), nx(0.35), nx(0.76), nx(0.48), darkRed);
  // Inner gold cross
  fillRect(nx(0.455), nx(0.21), nx(0.545), nx(0.79), gold);
  fillRect(nx(0.27), nx(0.375), nx(0.73), nx(0.455), gold);
  // Flared tips
  fillRect(nx(0.42), nx(0.19), nx(0.58), nx(0.24), brightGold);
  fillRect(nx(0.42), nx(0.76), nx(0.58), nx(0.81), brightGold);
  fillRect(nx(0.25), nx(0.345), nx(0.30), nx(0.485), brightGold);
  fillRect(nx(0.70), nx(0.345), nx(0.75), nx(0.485), brightGold);
  // Crimson heart at intersection
  fillRect(nx(0.46), nx(0.38), nx(0.54), nx(0.45), crimson);

  return encodePng(size, size, buf);
}

function buildIco(sizes) {
  const pngs = sizes.map(s => ({ size: s, data: renderIcon(s) }));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(pngs.length, 4);

  let offset = 6 + pngs.length * 16;
  const entries = [];
  for (const p of pngs) {
    const e = Buffer.alloc(16);
    e[0] = p.size >= 256 ? 0 : p.size;
    e[1] = p.size >= 256 ? 0 : p.size;
    e[2] = 0;
    e[3] = 0;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(p.data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += p.data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map(p => p.data)]);
}

const outDir = path.resolve(__dirname, '..', 'build');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon.png'), renderIcon(256));
fs.writeFileSync(path.join(outDir, 'icon.ico'), buildIco([256, 64, 48, 32, 16]));
console.log('Generated build/icon.png and build/icon.ico');
