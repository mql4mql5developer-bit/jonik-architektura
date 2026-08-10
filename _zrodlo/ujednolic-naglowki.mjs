/*
  Podstrony miejskie powstały wcześniej niż klon i mają własny, uproszczony
  nagłówek linkujący na żywą stronę. Ten skrypt podmienia w nich nagłówek
  i stopkę na te z klonu, żeby cały serwis miał jedną nawigację.

  Uruchomienie z katalogu Wersja 3:  node _zrodlo/ujednolic-naglowki.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const KORZEN = path.resolve(process.argv[2] || '.');

const STRONY = [
  { plik: 'wybrane-miasta/index.html', g: '../' },
  { plik: 'wybrane-miasta/biuro-projektowe-boleslawiec/index.html', g: '../../' },
  { plik: 'wybrane-miasta/biuro-projektowe-zgorzelec/index.html', g: '../../' },
];

const naglowek = (g) => `    <header class="naglowek-klon">
      <div class="szerokosc naglowek-klon__pas">
        <a class="naglowek-klon__logo" href="${g}index.html" aria-label="Jonik Architektura, strona główna">
          <img src="${g}assets/obrazy/logo.png" alt="Jonik Architektura" width="400" height="290" />
        </a>

        <div class="naglowek-klon__prawa">
          <div class="pasek-ikon">
            <a href="tel:+48510211524">+48 510 211 524</a>
            <a href="mailto:jonik.architektura@gmail.com">jonik.architektura@gmail.com</a>
          </div>

          <nav class="menu-klon" aria-label="Menu główne">
            <ul>
              <li><a href="${g}index.html">Jonik Architektura</a></li>
              <li><a href="${g}index.html#adaptacje-projektow-powtarzalnych">Nasza Oferta</a></li>
              <li><a href="${g}index.html#obszar-dzialania">Obszar działania</a></li>
              <li><a href="${g}wybrane-miasta/index.html" aria-current="page">Wybrane miasta</a></li>
              <li><a href="${g}index.html#opinie">Opinie</a></li>
              <li><a href="${g}realizacje/index.html">Realizacje</a></li>
              <li><a href="${g}index.html#kontakt">Kontakt</a></li>
            </ul>
          </nav>
        </div>

        <button class="menu-przycisk" type="button" data-menu aria-expanded="false" aria-controls="menu-mobilne">
          Menu
        </button>
      </div>

      <div class="menu-mobilne" id="menu-mobilne" hidden>
        <nav class="szerokosc" aria-label="Menu mobilne">
          <ul>
            <li><a href="${g}index.html#adaptacje-projektow-powtarzalnych">Nasza Oferta</a></li>
            <li><a href="${g}index.html#obszar-dzialania">Obszar działania</a></li>
            <li><a href="${g}wybrane-miasta/index.html">Wybrane miasta</a></li>
            <li><a href="${g}index.html#opinie">Opinie</a></li>
            <li><a href="${g}realizacje/index.html">Realizacje</a></li>
            <li><a href="${g}index.html#kontakt">Kontakt</a></li>
          </ul>
        </nav>
      </div>
    </header>`;

const stopka = (g) => `    <footer class="stopka-klon">
      <div class="szerokosc">
        Copyright &copy; 2026r. Jonik Architektura |
        <a href="${g}polityka-prywatnosci/index.html">Polityka Prywatności</a>
      </div>
    </footer>`;

for (const { plik, g } of STRONY) {
  const sciezka = path.join(KORZEN, plik);
  let html = await fs.readFile(sciezka, 'utf8');

  // arkusz klonu obok istniejącego
  if (!html.includes('klon.css')) {
    html = html.replace(
      /(<link rel="stylesheet" href="[^"]*styl\.css" \/>)/,
      `$1\n    <link rel="stylesheet" href="${g}assets/klon.css" />`
    );
  }

  html = html.replace(/[ \t]*<header class="naglowek">[\s\S]*?<\/header>/, naglowek(g));
  html = html.replace(/[ \t]*<footer class="stopka">[\s\S]*?<\/footer>/, stopka(g));

  // odnośniki, które prowadziły na żywą stronę, mają zostać w klonie
  html = html
    .replace(/https:\/\/jonik-architektura\.pl\/realizacje\//g, `${g}realizacje/index.html`)
    .replace(/href="https:\/\/jonik-architektura\.pl\/#([a-z-]+)"/g, `href="${g}index.html#$1"`)
    .replace(/href="https:\/\/jonik-architektura\.pl\/"/g, `href="${g}index.html"`)
    .replace(/href="https:\/\/jonik-architektura\.pl\/polityka-prywatnosci\/"/g, `href="${g}polityka-prywatnosci/index.html"`);

  await fs.writeFile(sciezka, html);
  const maNaglowek = html.includes('naglowek-klon');
  const maStopke = html.includes('stopka-klon');
  console.log(`${plik.padEnd(52)} nagłówek: ${maNaglowek ? 'OK' : 'BŁĄD'}, stopka: ${maStopke ? 'OK' : 'BŁĄD'}`);
}
