/*
  Podmienia nagłówek we wszystkich gotowych stronach na wspólny szablon
  z assets/szablony/naglowek.js. Uruchamiać po każdej zmianie menu:

    node narzedzia/ujednolic-naglowek.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';
import { naglowek } from '../assets/szablony/naglowek.js';

const KORZEN = path.resolve(process.argv[2] || '.');

async function* strony(katalog, wzgledna = '') {
  for (const wpis of await fs.readdir(path.join(KORZEN, katalog), { withFileTypes: true })) {
    if (wpis.isDirectory()) {
      if (['admin', 'node_modules', '_zrodlo', 'narzedzia', 'panel', 'dane', 'assets'].includes(wpis.name) || wpis.name.startsWith('.')) continue;
      yield* strony(path.join(katalog, wpis.name));
    } else if (wpis.name === 'index.html') {
      yield path.join(katalog, wpis.name);
    }
  }
}

for await (const plik of strony('.')) {
  const glebokosc = plik.split(path.sep).length - 1;
  const g = '../'.repeat(glebokosc);
  const aktywna =
    glebokosc === 0 ? 'glowna'
    : plik.startsWith('realizacje') ? 'realizacje'
    : plik.startsWith('wybrane-miasta') ? 'miasta'
    : null;

  const sciezka = path.join(KORZEN, plik);
  const html = await fs.readFile(sciezka, 'utf8');
  const wzor = /[ \t]*<header class="naglowek-klon">[\s\S]*?<\/header>/;
  if (!wzor.test(html)) {
    console.log(`${plik.padEnd(60)} POMINIĘTO: brak nagłówka`);
    continue;
  }
  await fs.writeFile(sciezka, html.replace(wzor, () => naglowek(g, aktywna, plik.split(path.sep).join('/'))));
  console.log(`${plik.padEnd(60)} OK (${aktywna ?? 'brak podświetlenia'})`);
}
