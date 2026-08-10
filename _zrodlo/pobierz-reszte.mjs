/* Dobiera zdjęcia sekcji, których brakowało do klonu strony głównej. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT = process.argv[2] || '../assets/obrazy';
await fs.mkdir(OUT, { recursive: true });

const PLIKI = {
  'sekcja-nadzor.jpg': '/wp-content/uploads/2024/05/Obraz1.jpg',
  'sekcja-projekty.webp': '/wp-content/uploads/2024/04/123.webp',
  'sekcja-swiadectwa.webp': '/wp-content/uploads/2024/05/0c51c7332b99522a565a24aaae5a376a.webp',
  'sekcja-dziewczynka.jpg':
    '/wp-content/uploads/2024/04/a-little-girl-plays-and-dances-near-the-construction-site-of-her-future-house.jpg',
};

for (const [nazwa, sciezka] of Object.entries(PLIKI)) {
  const url = 'https://jonik-architektura.pl' + sciezka;
  const res = await fetch(url);
  if (!res.ok) {
    console.warn('POMINIETO', res.status, nazwa);
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = path.join(OUT, nazwa);
  const obraz = sharp(buf).resize({ width: 1400, withoutEnlargement: true });
  if (nazwa.endsWith('.webp')) await obraz.webp({ quality: 82 }).toFile(dest);
  else await obraz.jpeg({ quality: 82, mozjpeg: true }).toFile(dest);
  const m = await sharp(dest).metadata();
  console.log(`${nazwa.padEnd(28)} ${m.width}x${m.height}`);
}
