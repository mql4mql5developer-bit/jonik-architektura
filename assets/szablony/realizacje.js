/*
  Szablony stron Realizacji: strona każdej galerii, strona zbiorcza,
  kafle galerii na stronie głównej i wpisy w mapie strony.

  Jedno źródło dla generatora (narzedzia/generuj-realizacje.mjs, Node)
  i panelu administratora (assets/admin.js, przeglądarka). Dzięki temu
  galeria dodana w panelu wygląda dokładnie tak samo jak te zbudowane
  generatorem. Moduł nie używa niczego spoza czystego JavaScriptu.

  Dane wejściowe to tablica kategorii z dane/galerie.json:
    { slug, tytul, akcent, reszta, opis, okladka, zdjecia: [{ plik, alt }] }
*/
import { naglowek } from './naglowek.js?v=b6064c7e';
import { WERSJA } from './wersja.js?v=b6064c7e';

export const ADRES_SERWISU = 'https://jonik-architektura.pl';

/** Znaki specjalne HTML w tekstach wpisywanych w panelu. */
export function esc(tekst) {
  return String(tekst ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };

/** Adres galerii z nazwy: „Aranżacje wnętrz, wizualizacje” → aranzacje-wnetrz-wizualizacje */
export function slugZNazwy(nazwa) {
  return String(nazwa ?? '')
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (z) => PL[z] ?? z)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/*
  Nagłówek strony galerii ma pierwszy człon w kolorze akcentu:
  „Nadzór budowy, konstrukcje murowane” → <b>Nadzór budowy,</b> konstrukcje murowane:
  Gdy w nazwie jest przecinek, wyróżniony jest fragment do niego,
  w przeciwnym razie pierwsze słowo. Tak są zbudowane wszystkie istniejące
  galerie, więc nowe trzymają ten sam wzór.
*/
export function podzielTytul(tytul) {
  const t = String(tytul ?? '').trim().replace(/:+$/, '');
  const przecinek = t.indexOf(',');
  let akcent;
  let reszta;
  if (przecinek > 0 && przecinek < t.length - 1) {
    akcent = t.slice(0, przecinek + 1);
    reszta = t.slice(przecinek + 1).trim();
  } else {
    const spacja = t.indexOf(' ');
    akcent = spacja > 0 ? t.slice(0, spacja) : t;
    reszta = spacja > 0 ? t.slice(spacja + 1).trim() : '';
  }
  return { akcent, reszta: reszta ? `${reszta}:` : '' };
}

export function okladka(k) {
  return k.zdjecia.find((z) => z.plik === k.okladka) ?? k.zdjecia[0];
}

/* --------------------------------------------------------------- */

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
    <link rel="stylesheet" href="${g}assets/styl.css?v=${WERSJA}" />
    <link rel="stylesheet" href="${g}assets/klon.css?v=${WERSJA}" />
  </head>

  <body>
    <a class="pomin" href="#tresc">Przejdź do treści</a>`;

/** Kafle zdjęć galerii, blok między ZDJECIA:START i ZDJECIA:KONIEC. */
export function kafleZdjec(k) {
  return k.zdjecia
    .map(
      (z, i) => `            <li>
              <button type="button" class="kafel" data-podglad="${i}" aria-label="Powiększ zdjęcie ${i + 1} z ${k.zdjecia.length}">
                <img src="../../assets/realizacje/${k.slug}/${z.plik}" alt="${esc(z.alt)}" loading="${i < 6 ? 'eager' : 'lazy'}" />
              </button>
            </li>`
    )
    .join('\n');
}

/** Cała strona jednej galerii: realizacje/<slug>/index.html */
export function stronaGalerii(k, wszystkie) {
  const pozostale = wszystkie
    .filter((x) => x.slug !== k.slug)
    .map((x) => `            <li><a href="../${x.slug}/index.html">${esc(x.tytul)}</a></li>`)
    .join('\n');

  return `${glowa('../../', `${esc(k.tytul)} | Jonik Architektura`, esc(k.opis || k.tytul), `${ADRES_SERWISU}/realizacje/${k.slug}/`)}

${naglowek('../../', 'realizacje')}

    <main id="tresc">
      <section class="blok">
        <div class="szerokosc">
          <p class="okruchy okruchy--ciemne">
            <a href="../../index.html">Strona główna</a><span>/</span>
            <a href="../index.html">Realizacje</a><span>/</span>${esc(k.tytul)}
          </p>
          <h1 class="tytul"><b>${esc(k.akcent)}</b> ${esc(k.reszta)}</h1>
          <p class="wstep">${esc(k.opis)}</p>

          <ul class="siatka-zdjec" data-galeria="${k.slug}">
            <!-- ZDJECIA:START -->
${kafleZdjec(k)}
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

    <script src="../../assets/skrypt.js?v=${WERSJA}" defer></script>
    <script src="../../assets/galeria.js?v=${WERSJA}" defer></script>
  </body>
</html>
`;
}

/** Karty galerii na stronie Realizacje, blok między KARTY:START i KARTY:KONIEC. */
export function kartyRealizacji(wszystkie) {
  return wszystkie
    .filter((k) => k.zdjecia.length)
    .map((k) => {
      const o = okladka(k);
      return `            <article class="galeria odslon" data-kategoria="${k.slug}">
              <img src="../assets/realizacje/${k.slug}/${o.plik}" alt="${esc(o.alt)}" loading="lazy" />
              <h3>${esc(k.tytul)}</h3>
              <p class="galeria__opis">${esc(k.opis)}</p>
              <a class="galeria__link" href="${k.slug}/index.html">Zobacz galerię</a>
            </article>`;
    })
    .join('\n');
}

/** Cała strona zbiorcza: realizacje/index.html */
export function stronaRealizacji(wszystkie) {
  const suma = wszystkie.reduce((s, k) => s + k.zdjecia.length, 0);
  const opis = `Galerie z budów prowadzonych przez Jonik Architektura oraz rysunki z dokumentacji projektowej. ${suma} zdjęć w ${liczbaKategorii(wszystkie.length)}.`;

  return `${glowa('../', 'Realizacje | Jonik Architektura', opis, `${ADRES_SERWISU}/realizacje/`)}

${naglowek('../', 'realizacje')}

    <main id="tresc">
      <section class="blok">
        <div class="szerokosc">
          <h1 class="tytul"><b>Nasze</b> realizacje:</h1>

          <div class="galerie" data-karty-galerii>
            <!-- KARTY:START -->
${kartyRealizacji(wszystkie)}
            <!-- KARTY:KONIEC -->
          </div>
        </div>
      </section>
    </main>

${stopka('../')}

    <script src="../assets/skrypt.js?v=${WERSJA}" defer></script>
  </body>
</html>
`;
}

/** „w pięciu kategoriach”, „w jednej kategorii” itd. */
function liczbaKategorii(n) {
  const slowa = ['', 'jednej', 'dwóch', 'trzech', 'czterech', 'pięciu', 'sześciu', 'siedmiu', 'ośmiu', 'dziewięciu', 'dziesięciu'];
  const liczba = slowa[n] ?? String(n);
  return `${liczba} ${n === 1 ? 'kategorii' : 'kategoriach'}`;
}

/** Kafle galerii na stronie głównej, blok między KARTY:START i KARTY:KONIEC w index.html. */
export function kartyStronyGlownej(wszystkie) {
  return wszystkie
    .filter((k) => k.zdjecia.length)
    .map((k) => {
      const o = okladka(k);
      return `            <article class="galeria odslon" data-kategoria="${k.slug}">
              <img src="assets/realizacje/${k.slug}/${o.plik}" alt="${esc(o.alt)}" loading="lazy" />
              <h3>${esc(k.tytul)}</h3>
              <a class="galeria__link" href="realizacje/${k.slug}/index.html">Zobacz galerię</a>
            </article>`;
    })
    .join('\n');
}

/** Wpisy galerii w sitemap.xml, blok między REALIZACJE:START i REALIZACJE:KONIEC. */
export function wpisyMapyStrony(wszystkie) {
  const wpis = (adres, priorytet) => `  <url>
    <loc>${ADRES_SERWISU}/${adres}</loc>
    <changefreq>monthly</changefreq>
    <priority>${priorytet}</priority>
  </url>`;
  return [wpis('realizacje/', '0.7'), ...wszystkie.map((k) => wpis(`realizacje/${k.slug}/`, '0.6'))].join('\n');
}

/**
  Podmiana fragmentu tekstu między znacznikami <!-- NAZWA:START --> i <!-- NAZWA:KONIEC -->.
  Treść poza znacznikami zostaje nietknięta. `wciecie` to wcięcie wiersza
  ze znacznikiem końcowym.
*/
export function podmienBlok(tekst, znacznik, nowaTresc, wciecie = '            ') {
  const start = `<!-- ${znacznik}:START -->`;
  const koniec = `<!-- ${znacznik}:KONIEC -->`;
  const a = tekst.indexOf(start);
  const b = tekst.indexOf(koniec);
  if (a === -1 || b === -1) throw new Error(`Nie znaleziono znaczników ${znacznik} w pliku.`);
  return tekst.slice(0, a + start.length) + '\n' + nowaTresc + '\n' + wciecie + tekst.slice(b);
}
