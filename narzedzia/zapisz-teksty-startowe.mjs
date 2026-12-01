/*
  Zapisuje obecne teksty stron jako „tekst startowy” do pliku
  dane/teksty-startowe.json. Przycisk „Przywróć tekst startowy” w panelu
  administratora przywraca z niego wszystkie teksty wybranej strony, także
  po wielu edycjach.

  Plik zawiera wnętrze każdego elementu z atrybutem data-tekst dokładnie
  tak, jak jest w kodzie strony (z formatowaniem), więc przywrócenie
  odtwarza stronę bajt w bajt.

  Uruchamiać tylko wtedy, gdy obecne teksty mają się stać nowym stanem
  startowym:  node narzedzia/zapisz-teksty-startowe.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';
import { STRONY_Z_TEKSTAMI, znajdzElement } from '../assets/szablony/teksty.js';

const KORZEN = path.resolve(process.argv[2] || '.');
const wynik = { zapisano: new Date().toISOString().slice(0, 10), strony: {} };

for (const [plik] of STRONY_Z_TEKSTAMI) {
  const html = await fs.readFile(path.join(KORZEN, plik), 'utf8');
  const teksty = {};
  for (const [, klucz] of html.matchAll(/data-tekst="(t\d+)"/g)) {
    const el = znajdzElement(html, klucz);
    if (el) teksty[klucz] = html.slice(el.od, el.do);
  }
  wynik.strony[plik] = teksty;
  console.log(`${plik.padEnd(58)} tekstów: ${Object.keys(teksty).length}`);
}

await fs.writeFile(path.join(KORZEN, 'dane', 'teksty-startowe.json'), JSON.stringify(wynik, null, 2) + '\n');
console.log('Zapisano dane/teksty-startowe.json');
