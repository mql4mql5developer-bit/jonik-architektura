/*
  Jednorazowy generator podstron Realizacji. Wypluwa zwykły HTML, który
  potem żyje własnym życiem w repozytorium. Piszę go, żeby nie przepisywać
  ręcznie sześciu prawie identycznych plików i nie pomylić się w ścieżkach.

  Uruchomienie z katalogu Wersja 3:  node _zrodlo/generuj-realizacje.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const KORZEN = path.resolve(process.argv[2] || '.');

const GALERIE = [
  {
    slug: 'nadzor-budowy-konstrukcje-murowane',
    tytul: 'Nadzór budowy, konstrukcje murowane',
    akcent: 'Nadzór budowy,',
    reszta: 'konstrukcje murowane:',
    opis: 'Domy jednorodzinne w technologii tradycyjnej murowanej, prowadzone od ław fundamentowych po odbiór końcowy.',
    alt: (i) => `Nadzór budowy domu murowanego, etap ${i} realizacji`,
  },
  {
    slug: 'nadzor-budowy-konstrukcje-szkieletowe',
    tytul: 'Nadzór budowy, konstrukcje szkieletowe',
    akcent: 'Nadzór budowy,',
    reszta: 'konstrukcje szkieletowe:',
    opis: 'Drewniane konstrukcje szkieletowe: montaż ścian, więźby i poszycia pod nadzorem kierownika budowy.',
    alt: (i) => `Budowa domu w konstrukcji szkieletowej drewnianej, etap ${i}`,
  },
  {
    slug: 'projekty-indywidualne',
    tytul: 'Projekty indywidualne',
    akcent: 'Projekty',
    reszta: 'indywidualne:',
    opis: 'Rysunki elewacji, rzutów i przekrojów z dokumentacji projektów przygotowanych na miarę.',
    alt: (i) => `Rysunek z projektu indywidualnego budynku, plansza ${i}`,
  },
  {
    slug: 'adaptacje-projektow-powtarzalnych',
    tytul: 'Adaptacje projektów powtarzalnych',
    akcent: 'Adaptacje',
    reszta: 'projektów powtarzalnych:',
    opis: 'Przekroje i rzuty z dokumentacji adaptacyjnej projektów gotowych.',
    alt: (i) => `Rysunek z adaptacji projektu gotowego, plansza ${i}`,
  },
  {
    slug: 'aranzacje-wnetrz-wizualizacje',
    tytul: 'Aranżacje wnętrz, wizualizacje',
    akcent: 'Aranżacje wnętrz,',
    reszta: 'wizualizacje:',
    opis: 'Wizualizacje wnętrz przygotowane razem z projektem domu.',
    alt: (i) => `Wizualizacja wnętrza domu jednorodzinnego, ujęcie ${i}`,
  },
];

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

const stopka = (g) => `    <footer class="stopka-klon">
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
    const katalogZdjec = path.join(KORZEN, 'assets', 'realizacje', g.slug);
    const pliki = (await fs.readdir(katalogZdjec)).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).sort();

    const kafle = pliki
      .map(
        (plik, i) => `            <li>
              <button type="button" class="kafel" data-podglad="${i}" aria-label="Powiększ zdjęcie ${i + 1} z ${pliki.length}">
                <img src="../../assets/realizacje/${g.slug}/${plik}" alt="${g.alt(i + 1)}" loading="${i < 6 ? 'eager' : 'lazy'}" />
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

          <ul class="siatka-zdjec">
${kafle}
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
    console.log(`realizacje/${g.slug}/index.html  (${pliki.length} zdjęć)`);
  }

  // ---------- strona zbiorcza Realizacje ----------
  const karty = [];
  for (const g of GALERIE) {
    const pliki = (await fs.readdir(path.join(KORZEN, 'assets', 'realizacje', g.slug)))
      .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
      .sort();
    karty.push(`            <article class="galeria odslon">
              <img src="../assets/realizacje/${g.slug}/${pliki[0]}" alt="${g.alt(1)}" loading="lazy" />
              <h3>${g.tytul}</h3>
              <p class="galeria__opis">${g.opis}</p>
              <a class="galeria__link" href="${g.slug}/index.html">Zobacz galerię</a>
            </article>`);
  }

  const suma = (
    await Promise.all(
      GALERIE.map(async (g) =>
        (await fs.readdir(path.join(KORZEN, 'assets', 'realizacje', g.slug))).filter((f) =>
          /\.(jpg|jpeg|png|webp)$/i.test(f)
        ).length
      )
    )
  ).reduce((a, b) => a + b, 0);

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

          <div class="galerie">
${karty.join('\n')}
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
