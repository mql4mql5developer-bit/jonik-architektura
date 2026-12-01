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

const IKONY = {
  telefon:
    '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M222.37,158.46l-47.11-21.11-.13-.06a16,16,0,0,0-15.17,1.4,8.12,8.12,0,0,0-.75.56L134.87,160c-15.42-7.49-31.34-23.29-38.83-38.51l20.78-24.71c.2-.25.39-.5.57-.77a16,16,0,0,0,1.32-15.06l0-.12L97.54,33.64a16,16,0,0,0-16.62-9.52A56.26,56.26,0,0,0,32,80c0,79.4,64.6,144,144,144a56.26,56.26,0,0,0,55.88-48.92A16,16,0,0,0,222.37,158.46Z"/></svg>',
  email:
    '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM203.43,64,128,133.15,52.57,64ZM216,192H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z"/></svg>',
  facebook:
    '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm8,191.63V152h24a8,8,0,0,0,0-16H136V112a16,16,0,0,1,16-16h16a8,8,0,0,0,0-16H152a32,32,0,0,0-32,32v24H96a8,8,0,0,0,0,16h24v63.63a88,88,0,1,1,16,0Z"/></svg>',
  instagram:
    '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160ZM176,24H80A56.06,56.06,0,0,0,24,80v96a56.06,56.06,0,0,0,56,56h96a56.06,56.06,0,0,0,56-56V80A56.06,56.06,0,0,0,176,24Zm40,152a40,40,0,0,1-40,40H80a40,40,0,0,1-40-40V80A40,40,0,0,1,80,40h96a40,40,0,0,1,40,40ZM192,76a12,12,0,1,1-12-12A12,12,0,0,1,192,76Z"/></svg>',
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
              ${IKONY.telefon}
              +48 510 211 524
            </a>
            <a href="mailto:jonik.architektura@gmail.com">
              ${IKONY.email}
              jonik.architektura@gmail.com
            </a>
            <a href="https://www.facebook.com/biurojonik" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              ${IKONY.facebook}
            </a>
            <a href="https://www.instagram.com/jonik_architektura/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              ${IKONY.instagram}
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
