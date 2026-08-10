/* Pobiera tła sekcji i logo ze strony źródłowej.
   Zdjęcia realizacji mamy już pobrane wcześniej, tu chodzi o materiał,
   który buduje wygląd strony: tła nagłówków sekcji i mapę obszaru. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT = process.argv[2] || './obrazy';
await fs.mkdir(OUT, { recursive: true });

const PLIKI = {
  'mapa-obszaru.png': '/wp-content/uploads/2024/04/fb-mapa-poziom-kopia.png',
  'logo.png': '/wp-content/uploads/2024/03/Jonik-Architektura-LOGO-9-kopia.png',
  'tlo-dom-szkieletowy.jpg': '/wp-content/uploads/2024/04/wooden-house-under-construction.jpg',
  'tlo-projektant.jpg':
    '/wp-content/uploads/2024/03/engineer-man-working-in-the-office-drawing-the-construction-project-.jpg',
  'tlo-narada.jpg':
    '/wp-content/uploads/2024/03/construction-concept-of-engineer-or-architect-meeting-for-project-working-with-partner-and.jpg',
  'tlo-konstrukcja-drewniana.jpg':
    '/wp-content/uploads/2024/04/residential-home-construction-frame-wooden-house-outdoor.jpg',
  'tlo-dziewczynka.jpg':
    '/wp-content/uploads/2024/04/a-little-girl-plays-and-dances-near-the-construction-site-of-her-future-house.jpg',
  'tlo-usciski-dloni.jpg': '/wp-content/uploads/2024/03/business-handshake-.jpg',
};

for (const [nazwa, sciezka] of Object.entries(PLIKI)) {
  const url = 'https://jonik-architektura.pl' + sciezka;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn('POMINIETO', res.status, nazwa);
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const dest = path.join(OUT, nazwa);

    if (nazwa.endsWith('.png')) {
      await sharp(buf).png().toFile(dest);
    } else {
      await sharp(buf)
        .resize({ width: 1800, withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true })
        .toFile(dest);
    }
    const m = await sharp(dest).metadata();
    console.log(`${nazwa.padEnd(32)} ${m.width}x${m.height}`);
  } catch (e) {
    console.warn('BLAD', nazwa, e.message);
  }
}
