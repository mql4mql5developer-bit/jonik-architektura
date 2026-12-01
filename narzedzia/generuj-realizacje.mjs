/*
  Generator stron Realizacji.

  Źródłem prawdy jest dane/galerie.json, którym zarządza panel administratora.
  Panel przy każdym zapisie sam przebudowuje te same strony, więc przy
  codziennej pracy ten skrypt nie jest potrzebny. Przydaje się po ręcznej
  zmianie pliku galerie.json albo szablonów.

  Szablony stron są w assets/szablony/realizacje.js, wspólne z panelem.

  Skrypt zapisuje:
    realizacje/<slug>/index.html   strona każdej galerii
    realizacje/index.html          strona zbiorcza
    index.html                     kafle galerii (między KARTY:START i KARTY:KONIEC)
    sitemap.xml                    adresy galerii (między REALIZACJE:START i REALIZACJE:KONIEC)

  Uruchomienie z katalogu strony:  node narzedzia/generuj-realizacje.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  stronaGalerii,
  stronaRealizacji,
  kartyStronyGlownej,
  wpisyMapyStrony,
  podmienBlok,
} from '../assets/szablony/realizacje.js';

const KORZEN = path.resolve(process.argv[2] || '.');

const dane = JSON.parse(await fs.readFile(path.join(KORZEN, 'dane', 'galerie.json'), 'utf8'));
const GALERIE = dane.kategorie;

for (const k of GALERIE) {
  if (!k.zdjecia.length) {
    console.log(`POMINIĘTO realizacje/${k.slug}/: galeria nie ma zdjęć`);
    continue;
  }
  const katalog = path.join(KORZEN, 'realizacje', k.slug);
  await fs.mkdir(katalog, { recursive: true });
  await fs.writeFile(path.join(katalog, 'index.html'), stronaGalerii(k, GALERIE));
  console.log(`realizacje/${k.slug}/index.html  (${k.zdjecia.length} zdjęć)`);
}

await fs.mkdir(path.join(KORZEN, 'realizacje'), { recursive: true });
await fs.writeFile(path.join(KORZEN, 'realizacje', 'index.html'), stronaRealizacji(GALERIE));
console.log('realizacje/index.html');

// Kafle na stronie głównej i mapa strony: tylko blok między znacznikami
for (const [plik, znacznik, tresc, wciecie] of [
  ['index.html', 'KARTY', kartyStronyGlownej(GALERIE), '            '],
  ['sitemap.xml', 'REALIZACJE', wpisyMapyStrony(GALERIE), '  '],
]) {
  const sciezka = path.join(KORZEN, plik);
  try {
    const stary = await fs.readFile(sciezka, 'utf8');
    await fs.writeFile(sciezka, podmienBlok(stary, znacznik, tresc, wciecie));
    console.log(`${plik}  (blok ${znacznik})`);
  } catch (blad) {
    console.log(`POMINIĘTO ${plik}: ${blad.message}`);
  }
}
