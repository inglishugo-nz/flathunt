/**
 * Generates PWA icons as real PNGs with zero dependencies.
 *
 * How: we rasterise "FWH" in a hand-defined 5x7 pixel font onto an RGB
 * buffer (deep indigo #16132A background, warm amber #FFB347 text), then
 * encode a valid PNG by hand: signature + IHDR + IDAT (node:zlib deflate
 * of filter-0 scanlines) + IEND with CRC32. No canvas, no sharp.
 *
 * Run: node scripts/make-icons.mjs
 * Outputs: public/icon-192.png, public/icon-512.png, public/icon-maskable-512.png
 */

import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

const BG = [0x16, 0x13, 0x2a]; // --deep-indigo
const FG = [0xff, 0xb3, 0x47]; // --warm-amber

// 5x7 pixel font, just the three glyphs we need.
const FONT = {
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
};

// ---------- PNG plumbing ----------

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgb) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  // compression 0, filter 0, interlace 0 already zeroed
  // Raw scanlines: each row prefixed with filter byte 0.
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 3 + 1);
    raw[rowStart] = 0;
    rgb.copy(raw, rowStart + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- drawing ----------

function drawIcon(size, { maskablePadding = false } = {}) {
  const rgb = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    rgb[i * 3] = BG[0];
    rgb[i * 3 + 1] = BG[1];
    rgb[i * 3 + 2] = BG[2];
  }

  const text = "FWH";
  const glyphW = 5;
  const glyphH = 7;
  const gap = 1; // columns between glyphs
  const unitsW = text.length * glyphW + (text.length - 1) * gap; // 17
  // Maskable icons must keep content inside the central 80% safe zone;
  // we go tighter (50%) so the mark survives circular masks comfortably.
  const usable = size * (maskablePadding ? 0.5 : 0.72);
  const scale = Math.max(1, Math.floor(usable / unitsW));
  const w = unitsW * scale;
  const h = glyphH * scale;
  const x0 = Math.floor((size - w) / 2);
  const y0 = Math.floor((size - h) / 2);

  for (let g = 0; g < text.length; g++) {
    const glyph = FONT[text[g]];
    const gx = x0 + g * (glyphW + gap) * scale;
    for (let r = 0; r < glyphH; r++) {
      for (let c = 0; c < glyphW; c++) {
        if (glyph[r][c] !== "1") continue;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const px = gx + c * scale + dx;
            const py = y0 + r * scale + dy;
            const i = (py * size + px) * 3;
            rgb[i] = FG[0];
            rgb[i + 1] = FG[1];
            rgb[i + 2] = FG[2];
          }
        }
      }
    }
  }

  // Thin amber keyline on the non-maskable icons, for taste.
  if (!maskablePadding) {
    const t = Math.max(2, Math.round(size / 48));
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (x < t || y < t || x >= size - t || y >= size - t) {
          const i = (y * size + x) * 3;
          rgb[i] = FG[0];
          rgb[i + 1] = FG[1];
          rgb[i + 2] = FG[2];
        }
      }
    }
  }

  return encodePng(size, rgb);
}

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, "icon-192.png"), drawIcon(192));
writeFileSync(join(OUT_DIR, "icon-512.png"), drawIcon(512));
writeFileSync(join(OUT_DIR, "icon-maskable-512.png"), drawIcon(512, { maskablePadding: true }));
console.log("Wrote icon-192.png, icon-512.png, icon-maskable-512.png to public/");
