/*
  Generator podstron Realizacji.

  Zrodlem prawdy jest dane/galerie.json, ktorym zarzadza panel administratora.
  Ten skrypt sluzy do odtworzenia calych stron od zera, na przyklad po dodaniu
  nowej kategorii. Przy codziennej pracy panel podmienia sam blok zdjec
  miedzy znacznikami ZDJECIA:START i ZDJECIA:KONIEC, wiec uruchamianie
  generatora nie jest potrzebne.

  Uruchomienie z katalogu Wersja 3:  node narzedzia/generuj-realizacje.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const KORZEN = path.resolve(process.argv[2] || '.');

const dane = JSON.parse(
  await fs.readFile(path.join(KORZEN, 'dane', 'galerie.json'), 'utf8')
);
const GALERIE = dane.kategorie;

/* Nagłówek i stopka są wspólne dla wszystkich stron klonu.
   `g` to przedrostek prowadzący do korzenia serwisu. */
const naglowek = (g, tytulStrony) => `    <header class="naglowek-klon">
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
              <li><a href="${g}realizacje/index.html"${tytulStrony === 'realizacje' ? ' aria-current="page"' : ''}>Realizacje</a></li>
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

const stopka = (g) => `    <!-- Mapa z siedziba biura, tak jak na stronie zrodlowej: nad stopka -->
    <div class="stopka-mapa">
      <iframe
        src="https://maps.google.com/maps?q=%20ul.%20Ko%C5%9Bciuszki%201%2F1a%2C%20Nowogrodziec%2C%20Poland&amp;t=m&amp;z=10&amp;output=embed&amp;iwloc=near"
        title="Mapa: ul. Kościuszki 1/1a, Nowogrodziec, siedziba biura Jonik Architektura"
        loading="lazy"
      ></iframe>
    </div>

    <footer class="stopka-klon">
      <div class="szerokosc">
        Copyright &copy; 2026r. Jonik Architektura |
        <a href="${g}polityka-prywatnosci/index.html">Polityka Prywatności</a>
      </div>
    </footer>`;

const glowa = (g, tytul, opis, kanoniczny) => `<!doctype html>
<html lang="pl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${tytul}</title>
    <meta name="description" content="${opis}" />
    <link rel="canonical" href="${kanoniczny}" />
    <link rel="stylesheet" href="${g}assets/styl.css" />
    <link rel="stylesheet" href="${g}assets/klon.css" />
  </head>

  <body>
    <a class="pomin" href="#tresc">Przejdź do treści</a>`;

async function zbuduj() {
  // ---------- strony poszczególnych galerii ----------
  for (const g of GALERIE) {
    const kafle = g.zdjecia
      .map(
        (z, i) => `            <li>
              <button type="button" class="kafel" data-podglad="${i}" aria-label="Powiększ zdjęcie ${i + 1} z ${g.zdjecia.length}">
                <img src="../../assets/realizacje/${g.slug}/${z.plik}" alt="${z.alt}" loading="${i < 6 ? 'eager' : 'lazy'}" />
              </button>
            </li>`
      )
      .join('\n');

    const pozostale = GALERIE.filter((x) => x.slug !== g.slug)
      .map(
        (x) => `            <li><a href="../${x.slug}/index.html">${x.tytul}</a></li>`
      )
      .join('\n');

    const html = `${glowa('../../', `${g.tytul} | Jonik Architektura`, g.opis, `https://jonik-architektura.pl/realizacje/${g.slug}/`)}

${naglowek('../../', 'realizacje')}

    <main id="tresc">
      <section class="blok">
        <div class="szerokosc">
          <p class="okruchy okruchy--ciemne">
            <a href="../../index.html">Strona główna</a><span>/</span>
            <a href="../index.html">Realizacje</a><span>/</span>${g.tytul}
          </p>
          <h1 class="tytul"><b>${g.akcent}</b> ${g.reszta}</h1>
          <p class="wstep">${g.opis}</p>

          <ul class="siatka-zdjec" data-galeria="${g.slug}">
            <!-- ZDJECIA:START -->
${kafle}
            <!-- ZDJECIA:KONIEC -->
          </ul>
        </div>
      </section>

      <section class="blok" style="padding-top: 0">
        <div class="szerokosc">
          <h2 class="tytul"><b>Pozostałe</b> galerie:</h2>
          <ul class="lista-galerii">
${pozostale}
          </ul>
        </div>
      </section>
    </main>

${stopka('../../')}

    <script src="../../assets/skrypt.js" defer></script>
    <script src="../../assets/galeria.js" defer></script>
  </body>
</html>
`;

    const katalog = path.join(KORZEN, 'realizacje', g.slug);
    await fs.mkdir(katalog, { recursive: true });
    await fs.writeFile(path.join(katalog, 'index.html'), html);
    console.log(`realizacje/${g.slug}/index.html  (${g.zdjecia.length} zdjęć)`);
  }

  // ---------- strona zbiorcza Realizacje ----------
  const karty = GALERIE.map((g) => {
    const okladka = g.zdjecia.find((z) => z.plik === g.okladka) ?? g.zdjecia[0];
    return `            <article class="galeria odslon" data-kategoria="${g.slug}">
              <img src="../assets/realizacje/${g.slug}/${okladka.plik}" alt="${okladka.alt}" loading="lazy" />
              <h3>${g.tytul}</h3>
              <p class="galeria__opis">${g.opis}</p>
              <a class="galeria__link" href="${g.slug}/index.html">Zobacz galerię</a>
            </article>`;
  });

  const suma = GALERIE.reduce((s, g) => s + g.zdjecia.length, 0);

  const htmlIndeks = `${glowa('../', 'Realizacje | Jonik Architektura', `Galerie z budów prowadzonych przez Jonik Architektura oraz rysunki z dokumentacji projektowej. ${suma} zdjęć w pięciu kategoriach.`, 'https://jonik-architektura.pl/realizacje/')}

${naglowek('../', 'realizacje')}

    <main id="tresc">
      <section class="blok">
        <div class="szerokosc">
          <p class="okruchy okruchy--ciemne">
            <a href="../index.html">Strona główna</a><span>/</span>Realizacje
          </p>
          <h1 class="tytul"><b>Nasze</b> realizacje:</h1>
          <p class="wstep">
            ${suma} zdjęć z placów budowy i plansz z dokumentacji, pogrupowanych według rodzaju
            zlecenia.
          </p>

          <div class="galerie" data-karty-galerii>
            <!-- KARTY:START -->
${karty.join('\n')}
            <!-- KARTY:KONIEC -->
          </div>
        </div>
      </section>
    </main>

${stopka('../')}

    <script src="../assets/skrypt.js" defer></script>
  </body>
</html>
`;

  await fs.mkdir(path.join(KORZEN, 'realizacje'), { recursive: true });
  await fs.writeFile(path.join(KORZEN, 'realizacje', 'index.html'), htmlIndeks);
  console.log(`realizacje/index.html  (${suma} zdjęć razem)`);
}

await zbuduj();
