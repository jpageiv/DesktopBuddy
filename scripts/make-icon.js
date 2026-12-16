// Draws the little robot-head tray icon and saves it as assets/tray-icon.png.
// You only need this if you want to change the icon:  node scripts/make-icon.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const S = 32;
const px = Buffer.alloc(S * S * 4); // RGBA, starts fully transparent
const set = (x, y, [r, g, b]) => { const i = (y * S + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255; };
const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, c); };
const roundRect = (x0, y0, w, h, r, c) => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const dx = Math.max(x0 + r - x - 0.5, 0, x + 0.5 - (x0 + w - r));
    const dy = Math.max(y0 + r - y - 0.5, 0, y + 0.5 - (y0 + h - r));
    if (dx * dx + dy * dy <= r * r) set(x, y, c);
  }
};

const outline = [122, 60, 18], orange = [232, 131, 58], face = [35, 38, 46], eye = [143, 245, 255], bulb = [255, 213, 74];
rect(15, 3, 2, 6, outline);            // antenna stem
roundRect(13, 0, 6, 5, 2.5, outline);  // antenna bulb outline
roundRect(14, 1, 4, 3, 1.5, bulb);
roundRect(2, 8, 28, 22, 7, outline);   // head
roundRect(4, 10, 24, 18, 6, orange);
roundRect(7, 13, 18, 12, 4, face);     // face screen
roundRect(10, 15, 4, 7, 2, eye);       // eyes
roundRect(18, 15, 4, 7, 2, eye);

// --- minimal PNG encoder ---
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const raw = Buffer.alloc(S * (S * 4 + 1));
for (let y = 0; y < S; y++) { raw[y * (S * 4 + 1)] = 0; px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4); }
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
]);
const out = path.join(__dirname, '..', 'assets', 'tray-icon.png');
fs.writeFileSync(out, png);
console.log('Wrote', out);
