/*
  Oznacza teksty, które można edytować w panelu administratora.

  Każdy nagłówek, akapit, punkt listy i pytanie z sekcji pytań w treści
  strony (<main>) dostaje stały atrybut data-tekst="t1", "t2"…, po którym
  panel odnajduje go w pliku i podmienia jego treść. Pomijane są miejsca,
  których nie edytuje się jako tekstu: hero z nazwą firmy, opinie z Google,
  formularz kontaktowy, kafle galerii (zarządza nimi panel galerii),
  przyciski i dane kontaktowe.

  Skrypt jest powtarzalny: elementów, które mają już znacznik, nie rusza,
  a nowe dostają kolejne wolne numery. Uruchamiać po dopisaniu nowej treści
  w kodzie HTML albo po dodaniu nowej strony do listy STRONY:

    node narzedzia/oznacz-teksty.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';
import { STRONY_Z_TEKSTAMI } from '../assets/szablony/teksty.js';

const KORZEN = path.resolve(process.argv[2] || '.');

/* Strony z edytowalną treścią: lista wspólna z panelem */
export const STRONY = STRONY_Z_TEKSTAMI.map(([plik]) => plik);

const EDYTOWALNE = new Set(['h1', 'h2', 'h3', 'p', 'li', 'summary']);
const PUSTE = new Set(['img', 'br', 'input', 'hr', 'source', 'meta', 'link', 'wbr', 'area', 'col', 'embed', 'track']);

/* Klasy kontenerów, w których nic nie oznaczamy */
const POMIJANE_KLASY = [
  'hero',
  'opinie-karuzela',
  'opinia',
  'opinie-podsumowanie',
  'okruchy',
  'przyciski',
  'kontakt-dane',
  'galerie',
  'formularz',
  'pasek-ikon',
];
const POMIJANE_ZNACZNIKI = new Set(['form', 'nav', 'button', 'script', 'style', 'template']);

function klasy(atrybuty) {
  const m = atrybuty.match(/\bclass="([^"]*)"/);
  return m ? m[1].split(/\s+/) : [];
}

function pominiety(stos) {
  return stos.some(
    (el) => POMIJANE_ZNACZNIKI.has(el.znacznik) || klasy(el.atrybuty).some((k) => POMIJANE_KLASY.includes(k))
  );
}

export function oznacz(html) {
  const poczatek = html.indexOf('<main');
  const koniec = html.indexOf('</main>');
  if (poczatek === -1 || koniec === -1) throw new Error('Brak elementu <main>.');

  // Kolejny wolny numer: po najwyższym już nadanym
  let numer = Math.max(0, ...[...html.matchAll(/data-tekst="t(\d+)"/g)].map((m) => Number(m[1])));

  const wzor = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  wzor.lastIndex = poczatek;
  const stos = [];
  const wstawki = []; // [pozycja, tekst]
  let m;

  while ((m = wzor.exec(html)) && m.index < koniec) {
    if (m[0].startsWith('<!--')) continue;
    const [calosc, zamykajacy, nazwa, atrybuty] = m;
    const znacznik = nazwa.toLowerCase();

    if (zamykajacy) {
      // Zdejmujemy ze stosu do pasującego otwarcia
      const i = stos.map((e) => e.znacznik).lastIndexOf(znacznik);
      if (i !== -1) stos.length = i;
      continue;
    }

    const samozamykajacy = PUSTE.has(znacznik) || atrybuty.trim().endsWith('/');

    if (EDYTOWALNE.has(znacznik) && !/\bdata-tekst=/.test(atrybuty) && !pominiety([...stos, { znacznik, atrybuty }])) {
      // Akapit, który jest tylko opakowaniem przycisku, nie jest tekstem
      const dalej = html.slice(m.index + calosc.length, m.index + calosc.length + 200).trimStart();
      const samPrzycisk = znacznik === 'p' && /^<a\b[^>]*class="[^"]*\bprzycisk\b/.test(dalej);
      const status = /\bdata-(status|blad)\b/.test(atrybuty);
      if (!samPrzycisk && !status) {
        numer += 1;
        wstawki.push([m.index + 1 + nazwa.length, ` data-tekst="t${numer}"`]);
      }
    }

    if (!samozamykajacy) stos.push({ znacznik, atrybuty });
  }

  let wynik = html;
  for (const [pozycja, tekst] of wstawki.reverse()) {
    wynik = wynik.slice(0, pozycja) + tekst + wynik.slice(pozycja);
  }
  return { html: wynik, dodane: wstawki.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const plik of STRONY) {
    const sciezka = path.join(KORZEN, plik);
    const { html, dodane } = oznacz(await fs.readFile(sciezka, 'utf8'));
    if (dodane) await fs.writeFile(sciezka, html);
    console.log(`${plik.padEnd(58)} nowych znaczników: ${dodane}`);
  }
}
