/*
  Przenosi treść polityki prywatności z pobranej strony źródłowej do szablonu
  klonu. Treść przepisujemy wiernie, bo to dokument prawny: zmieniamy tylko
  opakowanie, nie słowa.

  Uruchomienie z katalogu Wersja 3:  node _zrodlo/generuj-polityke.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const KORZEN = path.resolve(process.argv[2] || '.');
const zrodlo = await fs.readFile(path.join(KORZEN, '_zrodlo', 'html', 'polityka.html'), 'utf8');

let s = zrodlo.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
const main = s.match(/<main[\s\S]*?<\/main>/);
let tekst = (main ? main[0] : s).replace(/<[^>]+>/g, '\n');
tekst = tekst
  .replace(/&nbsp;/g, ' ')
  .replace(/&#8211;/g, '-')
  .replace(/&#8222;|&#8221;/g, '"')
  .replace(/&amp;/g, '&')
  .replace(/&#\d+;/g, '')
  .replace(/&[a-z]+;/g, '');

const linie = [];
let poprzednia = '';
for (const l of tekst.split('\n').map((x) => x.trim())) {
  if (l && l !== poprzednia) {
    linie.push(l);
    poprzednia = l;
  }
}

// Odcinamy nagłówek strony ("POLITYKA" / "PRYWATNOŚCI:") i stopkę
const start = linie.findIndex((l) => /^Polityka prywatności opisuje/.test(l));
const koniec = linie.findIndex((l) => /^Copyright/.test(l));
const tresc = linie.slice(start === -1 ? 0 : start, koniec === -1 ? linie.length : koniec);

const uciekaj = (t) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* Wiersze zaczynające się od cyfry z kropką to punkty listy, rzymskie
   liczby to nagłówki rozdziałów, reszta to zwykłe akapity. */
const blokiHtml = [];
let otwartaLista = false;

for (const l of tresc) {
  const rozdzial = /^([IVX]+)\.?\s*(.*)$/.exec(l);
  const punkt = /^\d+(\.\d+)*\.\s/.test(l);

  if (rozdzial && (rozdzial[2].length > 2 || rozdzial[1].length <= 4) && !punkt && l.length < 90) {
    if (otwartaLista) {
      blokiHtml.push('          </ul>');
      otwartaLista = false;
    }
    const tytul = rozdzial[2] || l;
    blokiHtml.push(`          <h2 class="polityka__rozdzial">${uciekaj(rozdzial[1])}. ${uciekaj(tytul)}</h2>`);
    continue;
  }

  if (punkt) {
    if (!otwartaLista) {
      blokiHtml.push('          <ul class="polityka__lista">');
      otwartaLista = true;
    }
    blokiHtml.push(`            <li>${uciekaj(l)}</li>`);
    continue;
  }

  if (otwartaLista) {
    blokiHtml.push('          </ul>');
    otwartaLista = false;
  }
  blokiHtml.push(`          <p>${uciekaj(l)}</p>`);
}
if (otwartaLista) blokiHtml.push('          </ul>');

const g = '../';
const html = `<!doctype html>
<html lang="pl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Polityka prywatności | Jonik Architektura</title>
    <meta name="description" content="Zasady przetwarzania danych osobowych i plików cookie w serwisie Jonik Architektura." />
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="https://jonik-architektura.pl/polityka-prywatnosci/" />
    <link rel="stylesheet" href="${g}assets/styl.css" />
    <link rel="stylesheet" href="${g}assets/klon.css" />
  </head>

  <body>
    <a class="pomin" href="#tresc">Przejdź do treści</a>

    <header class="naglowek-klon">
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
              <li><a href="${g}wybrane-miasta/index.html">Wybrane miasta</a></li>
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
    </header>

    <main id="tresc">
      <section class="blok">
        <div class="szerokosc">
          <h1 class="tytul"><b>Polityka</b> prywatności:</h1>
        </div>
      </section>

      <section class="blok" style="padding-top: 0">
        <div class="szerokosc polityka">
${blokiHtml.join('\n')}
        </div>
      </section>
    </main>

    <footer class="stopka-klon">
      <div class="szerokosc">
        Copyright &copy; 2026r. Jonik Architektura |
        <a href="${g}polityka-prywatnosci/index.html">Polityka Prywatności</a>
      </div>
    </footer>

    <script src="${g}assets/skrypt.js" defer></script>
  </body>
</html>
`;

await fs.mkdir(path.join(KORZEN, 'polityka-prywatnosci'), { recursive: true });
await fs.writeFile(path.join(KORZEN, 'polityka-prywatnosci', 'index.html'), html);
console.log(`polityka-prywatnosci/index.html  (${tresc.length} wierszy treści)`);
