/*
  Wspólny nagłówek wszystkich stron serwisu.

  Jedno źródło dla strony głównej, podstron Realizacji, podstron miejskich
  i polityki prywatności. Leży w assets/, bo korzysta z niego także panel
  administratora w przeglądarce. Używają go generatory, panel oraz skrypt
  narzedzia/ujednolic-naglowek.mjs, który podmienia nagłówek w gotowych
  plikach HTML. Zmiany w menu wprowadza się tutaj, a potem uruchamia:

    node narzedzia/ujednolic-naglowek.mjs

  Parametry:
    g        przedrostek do korzenia serwisu, np. '' albo '../../'
    aktywna  'glowna' | 'miasta' | 'realizacje' | null, podświetlona pozycja
    plik     ścieżka bieżącej strony względem korzenia, np.
             'wybrane-miasta/biuro-projektowe-luban/index.html'; podświetla
             konkretne miasto na rozwijanej liście (opcjonalnie)
*/

const OFERTA = [
  ['adaptacje-projektow-powtarzalnych', 'Adaptacje projektów powtarzalnych'],
  ['projekty-indywidualne', 'Projekty indywidualne'],
  ['nadzory-inwestorskie', 'Nadzór budowy, kierownik budowy'],
  ['swiadectwa-charakterystyki-energetycznej', 'Świadectwa Charakterystyki Energetycznej'],
  ['pozostala-oferta', 'Inwentaryzacje'],
  ['pozostala-oferta', 'Kosztorysowanie'],
  ['pozostala-oferta', 'Przeglądy techniczne'],
  ['pozostala-oferta', 'Projekty rozbiórki'],
  ['pozostala-oferta', 'Zmiany sposobu użytkowania'],
];

/* Podstrony miejskie: [katalog w wybrane-miasta/, nazwa w menu] */
const MIASTA = [
  ['biuro-projektowe-boleslawiec', 'Bolesławiec'],
  ['biuro-projektowe-zgorzelec', 'Zgorzelec'],
  ['biuro-projektowe-luban', 'Lubań'],
  ['biuro-projektowe-lwowek-slaski', 'Lwówek Śląski'],
];

/* Ikony z oryginału (Font Awesome Free, licencja CC BY 4.0) */
const IKONY = {
  telefon:
    '<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M497.39 361.8l-112-48a24 24 0 0 0-28 6.9l-49.6 60.6A370.66 370.66 0 0 1 130.6 204.11l60.6-49.6a23.94 23.94 0 0 0 6.9-28l-48-112A24.16 24.16 0 0 0 122.6.61l-104 24A24 24 0 0 0 0 48c0 256.5 207.9 464 464 464a24 24 0 0 0 23.4-18.6l24-104a24.29 24.29 0 0 0-14.01-27.6z"/></svg>',
  email:
    '<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M502.3 190.8c3.9-3.1 9.7-.2 9.7 4.7V400c0 26.5-21.5 48-48 48H48c-26.5 0-48-21.5-48-48V195.6c0-5 5.7-7.8 9.7-4.7 22.4 17.4 52.1 39.5 154.1 113.6 21.1 15.4 56.7 47.8 92.2 47.6 35.7.3 72-32.8 92.3-47.6 102-74.1 131.6-96.3 154-113.7zM256 320c23.2.4 56.6-29.2 73.4-41.4 132.7-96.3 142.8-104.7 173.4-128.7 5.8-4.5 9.2-11.5 9.2-18.9v-19c0-26.5-21.5-48-48-48H48C21.5 64 0 85.5 0 112v19c0 7.4 3.4 14.3 9.2 18.9 30.6 23.9 40.7 32.4 173.4 128.7 16.8 12.2 50.2 41.8 73.4 41.4z"/></svg>',
  facebook:
    '<svg viewBox="0 0 512 512" aria-hidden="true"><path d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z"/></svg>',
  instagram:
    '<svg viewBox="0 0 448 512" aria-hidden="true"><path d="M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z"/></svg>',
};

export function naglowek(g, aktywna = null, plik = '') {
  // Na stronie głównej kotwice zostają krótkie (#sekcja), żeby nie przeładowywać strony
  const glowna = aktywna === 'glowna';
  const sekcja = (id) => (glowna ? `#${id}` : `${g}index.html#${id}`);
  const biezaca = (nazwa) => (aktywna === nazwa ? ' aria-current="page"' : '');

  const ofertaDesktop = OFERTA.map(
    ([id, nazwa]) => `                  <li><a href="${sekcja(id)}">${nazwa}</a></li>`
  ).join('\n');
  const ofertaMobilna = OFERTA.map(
    ([id, nazwa]) => `                <li><a href="${sekcja(id)}">${nazwa}</a></li>`
  ).join('\n');

  // Wybrane miasta: najpierw strona zbiorcza, potem poszczególne miasta
  const pozycjeMiast = [
    ['wybrane-miasta/index.html', 'Wszystkie miasta'],
    ...MIASTA.map(([katalog, nazwa]) => [`wybrane-miasta/${katalog}/index.html`, nazwa]),
  ];
  const miasto = (adres) => (plik === adres ? ' aria-current="page"' : '');
  const miastaDesktop = pozycjeMiast
    .map(([adres, nazwa]) => `                  <li><a href="${g}${adres}"${miasto(adres)}>${nazwa}</a></li>`)
    .join('\n');
  const miastaMobilne = pozycjeMiast
    .map(([adres, nazwa]) => `                <li><a href="${g}${adres}"${miasto(adres)}>${nazwa}</a></li>`)
    .join('\n');

  return `    <header class="naglowek-klon">
      <div class="szerokosc naglowek-klon__pas">
        <a class="naglowek-klon__logo" href="${g}index.html" aria-label="Jonik Architektura, strona główna">
          <img src="${g}assets/obrazy/logo.png" alt="Jonik Architektura" width="800" height="582" />
        </a>

        <div class="naglowek-klon__prawa">
          <div class="pasek-ikon">
            <a href="tel:+48510211524">
              <span class="pasek-ikon__znak">${IKONY.telefon}</span>
              +48 510 211 524
            </a>
            <a href="mailto:jonik.architektura@gmail.com">
              <span class="pasek-ikon__znak">${IKONY.email}</span>
              jonik.architektura@gmail.com
            </a>
            <a href="https://www.facebook.com/biurojonik" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <span class="pasek-ikon__znak">${IKONY.facebook}</span>
            </a>
            <a href="https://www.instagram.com/jonik_architektura/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <span class="pasek-ikon__znak">${IKONY.instagram}</span>
            </a>
          </div>

          <nav class="menu-klon" aria-label="Menu główne">
            <ul>
              <li><a href="${g}index.html"${biezaca('glowna')}>Jonik Architektura</a></li>
              <li>
                <a href="${sekcja('adaptacje-projektow-powtarzalnych')}" class="rozwijacz">Nasza Oferta</a>
                <ul class="podmenu">
${ofertaDesktop}
                </ul>
              </li>
              <li><a href="${sekcja('obszar-dzialania')}">Obszar działania</a></li>
              <!-- Jedyna pozycja, której nie ma w oryginale -->
              <li>
                <a href="${g}wybrane-miasta/index.html" class="rozwijacz"${biezaca('miasta')}>Wybrane miasta</a>
                <ul class="podmenu">
${miastaDesktop}
                </ul>
              </li>
              <li><a href="${sekcja('opinie')}">Opinie</a></li>
              <li><a href="${g}realizacje/index.html"${biezaca('realizacje')}>Realizacje</a></li>
              <li><a href="${sekcja('kontakt')}">Kontakt</a></li>
            </ul>
          </nav>
        </div>

        <button class="menu-przycisk" type="button" data-menu aria-expanded="false" aria-controls="menu-mobilne" aria-label="Otwórz menu">
          <span class="menu-przycisk__kreski" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>
      </div>

      <div class="menu-mobilne" id="menu-mobilne" hidden>
        <nav aria-label="Menu mobilne">
          <ul>
            <li><a href="${g}index.html"${biezaca('glowna')}>Jonik Architektura</a></li>
            <li>
              <button type="button" class="menu-mobilne__rozwin" data-rozwin aria-expanded="false" aria-controls="menu-mobilne-oferta">Nasza Oferta<svg viewBox="0 0 320 512" aria-hidden="true"><path d="M31.3 192h257.3c17.8 0 26.7 21.5 14.1 34.1L174.1 354.8c-7.8 7.8-20.5 7.8-28.3 0L17.2 226.1C4.6 213.5 13.5 192 31.3 192z"/></svg></button>
              <ul class="menu-mobilne__podmenu" id="menu-mobilne-oferta" hidden>
${ofertaMobilna}
              </ul>
            </li>
            <li><a href="${sekcja('obszar-dzialania')}">Obszar działania</a></li>
            <li>
              <button type="button" class="menu-mobilne__rozwin" data-rozwin aria-expanded="false" aria-controls="menu-mobilne-miasta"${biezaca('miasta')}>Wybrane miasta<svg viewBox="0 0 320 512" aria-hidden="true"><path d="M31.3 192h257.3c17.8 0 26.7 21.5 14.1 34.1L174.1 354.8c-7.8 7.8-20.5 7.8-28.3 0L17.2 226.1C4.6 213.5 13.5 192 31.3 192z"/></svg></button>
              <ul class="menu-mobilne__podmenu" id="menu-mobilne-miasta" hidden>
${miastaMobilne}
              </ul>
            </li>
            <li><a href="${sekcja('opinie')}">Opinie</a></li>
            <li><a href="${g}realizacje/index.html"${biezaca('realizacje')}>Realizacje</a></li>
            <li><a href="${sekcja('kontakt')}">Kontakt</a></li>
          </ul>
        </nav>
      </div>
    </header>`;
}
