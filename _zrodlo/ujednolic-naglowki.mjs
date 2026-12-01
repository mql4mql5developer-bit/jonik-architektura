/*
  Podstrony miejskie powstały wcześniej niż klon i mają własny, uproszczony
  nagłówek linkujący na żywą stronę. Ten skrypt podmienia w nich nagłówek
  i stopkę na te z klonu, żeby cały serwis miał jedną nawigację.

  Uruchomienie z katalogu Wersja 3:  node _zrodlo/ujednolic-naglowki.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';
import { naglowek } from '../assets/szablony/naglowek.js';

const KORZEN = path.resolve(process.argv[2] || '.');

const STRONY = [
  { plik: 'wybrane-miasta/index.html', g: '../' },
  { plik: 'wybrane-miasta/biuro-projektowe-boleslawiec/index.html', g: '../../' },
  { plik: 'wybrane-miasta/biuro-projektowe-zgorzelec/index.html', g: '../../' },
];

const naglowekMiasta = (g) => naglowek(g, 'miasta');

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

  html = html.replace(/[ \t]*<header class="naglowek">[\s\S]*?<\/header>/, naglowekMiasta(g));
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
