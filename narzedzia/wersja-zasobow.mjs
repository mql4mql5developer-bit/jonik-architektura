/*
  Numer wersji w adresach stylów i skryptów (np. styl.css?v=1a2b3c4d).

  Przeglądarki i GitHub Pages trzymają pliki CSS i JS w pamięci podręcznej
  (Pages do 10 minut). Bez numeru wersji po zmianie wyglądu część osób
  widzi nowy HTML ze starymi stylami. Numer to skrót z zawartości plików,
  więc zmienia się tylko wtedy, gdy zmienią się same style lub skrypty.

  Skrypt:
    - zapisuje numer w assets/szablony/wersja.js (korzystają z niego
      szablony panelu i generatora),
    - dopisuje ?v=… do odnośników do assets/*.css i assets/*.js we wszystkich
      stronach HTML oraz do importów modułów panelu.

  Uruchamia go automatycznie publikacja na GitHub Pages (.github/workflows),
  ale warto go puścić także po zmianie stylów, żeby repozytorium i wersja
  na zwykłym hostingu miały aktualny numer:

    node narzedzia/wersja-zasobow.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const KORZEN = path.resolve(process.argv[2] || '.');
const POMIJANE = new Set(['.git', 'node_modules', '_zrodlo']);

async function* pliki(katalog) {
  for (const wpis of await fs.readdir(katalog, { withFileTypes: true })) {
    if (POMIJANE.has(wpis.name)) continue;
    const sciezka = path.join(katalog, wpis.name);
    if (wpis.isDirectory()) yield* pliki(sciezka);
    else yield sciezka;
  }
}

const bezWersji = (tekst) =>
  tekst.replace(/\?v=[0-9a-f]+/g, '').replace(/export const WERSJA = '[0-9a-f]*';/, '');

// Skrót z zawartości wszystkich stylów i skryptów (bez samych numerów wersji)
const zasoby = [];
for await (const p of pliki(path.join(KORZEN, 'assets'))) {
  if (/\.(css|js|svg)$/.test(p) && !p.endsWith(`szablony${path.sep}wersja.js`)) zasoby.push(p);
}
zasoby.sort();
const skrot = createHash('sha1');
for (const p of zasoby) {
  skrot.update(path.relative(KORZEN, p));
  skrot.update(bezWersji(await fs.readFile(p, 'utf8')));
}
const WERSJA = skrot.digest('hex').slice(0, 8);

await fs.writeFile(
  path.join(KORZEN, 'assets/szablony/wersja.js'),
  `/* Numer wersji stylów i skryptów, ustawiany przez narzedzia/wersja-zasobow.mjs */\nexport const WERSJA = '${WERSJA}';\n`
);

let zmienione = 0;
const podmien = async (p, przeksztalc) => {
  const stary = await fs.readFile(p, 'utf8');
  const nowy = przeksztalc(stary);
  if (nowy !== stary) {
    await fs.writeFile(p, nowy);
    zmienione += 1;
  }
};

for await (const p of pliki(KORZEN)) {
  if (p.endsWith('.html')) {
    await podmien(p, (t) =>
      t
        .replace(/((?:href|src)="(?:\.\.\/)*assets\/[a-z-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"/g, `$1?v=${WERSJA}"`)
        .replace(/(from '(?:\.\.\/)*assets\/admin\.js)(?:\?v=[0-9a-f]+)?'/g, `$1?v=${WERSJA}'`)
        .replace(/((?:src|data-szkic)="(?:\.\.\/)*assets\/szkice\/[a-z-]+\.svg)(?:\?v=[0-9a-f]+)?"/g, `$1?v=${WERSJA}"`)
    );
  }
}

// Importy modułów panelu i szablonów
for (const p of ['assets/admin.js', 'assets/szablony/realizacje.js']) {
  await podmien(path.join(KORZEN, p), (t) =>
    t.replace(/(from '\.\/[a-z/-]+\.js)(?:\?v=[0-9a-f]+)?'/g, `$1?v=${WERSJA}'`)
  );
}

console.log(`Wersja zasobów: ${WERSJA} (zmienionych plików: ${zmienione})`);
