import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const RAW = process.argv[2];
const OUT = process.argv[3];

const GROUPS = {
  'j_2024_05_08_nadzor-budowy-konstrukcje-murowane_.html': 'nadzor-budowy-konstrukcje-murowane',
  'j_2024_05_08_nadzor-budowy-konstrukcje-szkieletowe_.html': 'nadzor-budowy-konstrukcje-szkieletowe',
  'j_2024_05_08_projekty-indywidualne_.html': 'projekty-indywidualne',
  'j_2024_05_08_adaptacje-projektow-powtarzalnych_.html': 'adaptacje-projektow-powtarzalnych',
  'j_2024_05_08_aranzacje-wnetrz-wizualizacje_.html': 'aranzacje-wnetrz-wizualizacje',
};

const images = JSON.parse(await fs.readFile(path.join(RAW, 'images.json'), 'utf8'));

// Same photo is published by WordPress under several names:
//   FOO.jpg / FOO-scaled.jpg / FOO-1.jpg / FOO-1-scaled.jpg
// Collapse them to one key and keep the largest variant (-scaled).
function baseKey(url) {
  return path
    .basename(url)
    .replace(/\.(jpg|jpeg|png|webp)$/i, '')
    .replace(/-scaled$/i, '')
    .replace(/-\d$/, '')
    .toLowerCase();
}

const manifest = {};

for (const [file, slug] of Object.entries(GROUPS)) {
  const urls = (images[file] || []).filter((u) => !/LOGO/i.test(u));
  const best = new Map();
  for (const u of urls) {
    const k = baseKey(u);
    const cur = best.get(k);
    if (!cur || (/-scaled\./i.test(u) && !/-scaled\./i.test(cur))) best.set(k, u);
  }
  const list = [...best.values()].sort();
  const dir = path.join(OUT, 'realizacje', slug);
  await fs.mkdir(dir, { recursive: true });

  const entries = [];
  let n = 0;
  for (const url of list) {
    n += 1;
    const name = `${slug}-${String(n).padStart(2, '0')}.jpg`;
    const dest = path.join(dir, name);
    const res = await fetch(url);
    if (!res.ok) {
      console.warn('SKIP', res.status, url);
      n -= 1;
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const img = sharp(buf).rotate();
    const meta = await img.metadata();
    await img
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(dest);
    const out = await sharp(dest).metadata();
    entries.push({ src: `/src/media/realizacje/${slug}/${name}`, w: out.width, h: out.height });
    console.log(name, `${meta.width}x${meta.height}`, '->', `${out.width}x${out.height}`);
  }
  manifest[slug] = entries;
}

// Logo
await fs.mkdir(path.join(OUT, 'brand'), { recursive: true });
const logoRes = await fetch(
  'https://jonik-architektura.pl/wp-content/uploads/2024/03/Jonik-Architektura-LOGO-9-kopia.png'
);
const logoBuf = Buffer.from(await logoRes.arrayBuffer());
await sharp(logoBuf).png({ quality: 90 }).toFile(path.join(OUT, 'brand', 'jonik-architektura-logo.png'));
const lm = await sharp(path.join(OUT, 'brand', 'jonik-architektura-logo.png')).metadata();
console.log('logo', `${lm.width}x${lm.height}`);

await fs.writeFile(path.join(RAW, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(
  '\nTotals:',
  Object.entries(manifest)
    .map(([k, v]) => `${k}=${v.length}`)
    .join('  ')
);
