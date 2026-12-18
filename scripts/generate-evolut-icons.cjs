const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const web = path.resolve(__dirname, "../apps/web");
const table = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type);
  let crc = 0xffffffff;
  for (const byte of Buffer.concat([name, data])) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
  const size = Buffer.alloc(4), end = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  end.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([size, name, data, end]);
}
function rounded(x, y, left, top, width, height, radius) {
  const dx = Math.max(left + radius - x, 0, x - (left + width - radius));
  const dy = Math.max(top + radius - y, 0, y - (top + height - radius));
  return dx * dx + dy * dy <= radius * radius;
}
function rotate(x, y, degrees) {
  const angle = degrees * Math.PI / 180, a = x - 50, b = y - 50;
  return [50 + a * Math.cos(angle) - b * Math.sin(angle), 50 + a * Math.sin(angle) + b * Math.cos(angle)];
}
function png(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const rgba = [0, 0, 0, 0];
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const px = (x + (sx + .5) / 4) * 100 / size, py = (y + (sy + .5) / 4) * 100 / size;
      if (!rounded(px, py, 0, 0, 100, 100, 24)) continue;
      const [a, b] = rotate(px, py, 12);
      let color = [16, 24, 16];
      if (rounded(a, b, 23, 23, 54, 54, 15)) {
        const [c, d] = rotate(a, b, -24);
        if (!rounded(c, d, 46, 30, 9, 40, 4.5)) color = [184, 242, 61];
      }
      for (let k = 0; k < 3; k++) rgba[k] += color[k];
      rgba[3] += 255;
    }
    const offset = y * (size * 4 + 1) + 1 + x * 4;
    for (let k = 0; k < 3; k++) raw[offset + k] = rgba[3] ? Math.round(rgba[k] * 255 / rgba[3]) : 0;
    raw[offset + 3] = Math.round(rgba[3] / 16);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
for (const [name, size] of [["favicon-96x96.png",96],["apple-touch-icon.png",180],["web-app-manifest-192x192.png",192],["web-app-manifest-512x512.png",512]]) {
  fs.writeFileSync(path.join(web, "public/favicon", name), png(size));
}
const image = png(32), header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header[6] = 32; header[7] = 32; header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
header.writeUInt32LE(image.length, 14); header.writeUInt32LE(22, 18);
fs.writeFileSync(path.join(web, "src/app/favicon.ico"), Buffer.concat([header, image]));
