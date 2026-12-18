import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'assets', 'img');
fs.mkdirSync(out, { recursive: true });

const src = name => path.join(root, name);
const dest = name => path.join(out, name);

function isUpToDate(source, target) {
  if (!fs.existsSync(target)) return false;
  return fs.statSync(target).mtimeMs >= fs.statSync(source).mtimeMs;
}

async function main() {
  // DevSprint logo: 2172x724 -> 400x133
  await build('logo-400.webp', 'new_logo.png', (s, t) => s.resize({ width: 400 }).webp({ quality: 82 }).toFile(t));
  await build('logo-400.png', 'new_logo.png', (s, t) =>
    s.resize({ width: 400 }).png({ palette: true, compressionLevel: 9 }).toFile(t));
  await build('mu-logo-96.webp', 'MU_LOGO.png', (s, t) => s.resize({ height: 96 }).webp({ quality: 82 }).toFile(t));
  await build('ict-logo-96.webp', 'ICT-logo.jpeg', (s, t) => s.resize({ height: 96 }).webp({ quality: 82 }).toFile(t));

  // Favicons from the 1536x1024 source, square crop, transparent backgrounds kept
  await build('favicon-32.png', 'new_favicon.png', (s, t) =>
    s.resize({ width: 32, height: 32, fit: 'cover' }).png({ palette: true, compressionLevel: 9 }).toFile(t));
  await build('apple-touch-icon-180.png', 'new_favicon.png', (s, t) =>
    s.resize({ width: 180, height: 180, fit: 'cover' }).flatten({ background: '#FFFFFF' }).png({ compressionLevel: 9 }).toFile(t));
  await build('icon-512.png', 'new_favicon.png', (s, t) =>
    s.resize({ width: 512, height: 512, fit: 'cover' }).png({ compressionLevel: 9 }).toFile(t));

  // Social card copied unchanged
  const ogSource = src('og-image.jpg');
  const ogTarget = dest('og-image.jpg');
  if (!isUpToDate(ogSource, ogTarget)) {
    fs.copyFileSync(ogSource, ogTarget);
    console.log('write og-image.jpg');
  } else {
    console.log('skip  og-image.jpg (up to date)');
  }
}

async function build(name, sourceName, fn) {
  const source = src(sourceName);
  const target = dest(name);
  if (isUpToDate(source, target)) {
    console.log(`skip  ${name} (up to date)`);
    return;
  }
  await fn(sharp(source), target);
  console.log(`write ${name}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
