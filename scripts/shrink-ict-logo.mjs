// One-off: shrink the backgroundless ICT logo SVG by downscaling its embedded
// base64 PNGs (source: user-provided ICT_logo-BG-less.svg, ~339 KB, two images:
// a mask copy + the full-res visible logo).
// Output: assets/img/ict-logo.svg
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SRC = 'C:/Users/MSI/Downloads/ICT_logo-BG-less.svg';
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../assets/img/ict-logo.svg');

const svg = readFileSync(SRC, 'utf8');
const re = /base64,([A-Za-z0-9+/=]+)/g;
const runs = [...svg.matchAll(re)];
if (!runs.length) throw new Error('no embedded base64 PNGs found');

let out = svg;
for (const m of runs) {
  const png = Buffer.from(m[1], 'base64');
  const resized = await sharp(png)
    .resize({ width: 400 })
    .png({ palette: true, compressionLevel: 9, effort: 10 })
    .toBuffer();
  out = out.replace(m[1], resized.toString('base64'));
}
writeFileSync(OUT, out);
console.log(`wrote ${OUT}: ${out.length} bytes (from ${svg.length}, ${runs.length} images)`);
