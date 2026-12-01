/*
  Panel administratora: galerie realizacji (zakładanie, usuwanie, nazwy,
  opisy, zdjęcia) oraz zdjęcia w nazwanych miejscach na stronie głównej
  i podstronach miejskich.

  Zasada działania: źródłem prawdy są pliki w katalogu dane/. Po każdej
  zmianie panel dodatkowo aktualizuje gotowy HTML, dzięki czemu strona
  pozostaje statyczna i widoczna dla wyszukiwarek, a serwer nie musi
  niczego generować. Strony w realizacje/ panel buduje w całości z szablonów
  (assets/szablony/realizacje.js, wspólnych z generatorem). W pozostałych
  plikach treść pisana ręcznie nie jest ruszana: panel wchodzi tylko między
  znaczniki i w atrybuty oznaczonych zdjęć.
*/
import {
  utworzPolaczenie,
  zapamietaj,
  odczytajZapamietane,
  zapomnij,
} from './admin-zapis.js?v=12f7b914';
import {
  stronaGalerii,
  stronaRealizacji,
  kartyStronyGlownej,
  wpisyMapyStrony,
  podmienBlok,
  podzielTytul,
  slugZNazwy,
} from './szablony/realizacje.js?v=12f7b914';
import {
  STRONY_Z_TEKSTAMI,
  podmienTekst,
  znajdzElement,
  zbudujNaglowek,
  aktualizujFaq,
  escTekst,
  escAtrybut,
} from './szablony/teksty.js?v=12f7b914';

/* Dłuższy bok zdjęcia po przeskalowaniu w przeglądarce. Telefony robią
   zdjęcia po kilkanaście megabajtów, a strona nie jest magazynem plików. */
const MAKS_BOK = 1800;
const JAKOSC = 0.82;

const PLIK_GALERIE = 'dane/galerie.json';
const PLIK_ZDJECIA_STRON = 'dane/zdjecia-stron.json';
const PLIK_TEKSTY_STARTOWE = 'dane/teksty-startowe.json';
const KATALOG_GALERII = 'assets/realizacje';
const KATALOG_OBRAZOW = 'assets/obrazy';

/* Które strony zawierają które nazwane miejsca. Panel podmienia atrybuty
   tylko w tych plikach, więc nie musi przeszukiwać całego serwisu. */
const MIEJSCA_NA_STRONACH = {
  'index.html': [
    'hero-1', 'hero-2', 'hero-3',
    'sekcja-adaptacje', 'sekcja-projekty', 'sekcja-nadzor', 'sekcja-swiadectwa',
    'sekcja-pozostala', 'sekcja-mapa', 'sekcja-opinie', 'sekcja-kontakt',
  ],
  'wybrane-miasta/index.html': [
    'miasta-baner', 'miasta-mapa', 'miasta-kafel-boleslawiec', 'miasta-kafel-zgorzelec',
    'miasta-kafel-luban', 'miasta-kafel-lwowek-slaski',
  ],
  'wybrane-miasta/biuro-projektowe-boleslawiec/index.html': ['boleslawiec-baner', 'boleslawiec-tresc'],
  'wybrane-miasta/biuro-projektowe-zgorzelec/index.html': ['zgorzelec-baner', 'zgorzelec-tresc'],
  'wybrane-miasta/biuro-projektowe-luban/index.html': ['luban-baner', 'luban-tresc'],
  'wybrane-miasta/biuro-projektowe-lwowek-slaski/index.html': ['lwowek-slaski-baner', 'lwowek-slaski-tresc'],
};

/* Opisy miejsc pokazywane w panelu, pogrupowane po stronach. */
const GRUPY_MIEJSC = [
  {
    nazwa: 'Strona główna',
    miejsca: [
      ['hero-1', 'Nagłówek, slajd 1'],
      ['hero-2', 'Nagłówek, slajd 2'],
      ['hero-3', 'Nagłówek, slajd 3'],
      ['sekcja-adaptacje', 'Sekcja: Adaptacje projektów'],
      ['sekcja-projekty', 'Sekcja: Projekty indywidualne'],
      ['sekcja-nadzor', 'Sekcja: Nadzór budowy'],
      ['sekcja-swiadectwa', 'Sekcja: Świadectwa energetyczne'],
      ['sekcja-pozostala', 'Sekcja: Pozostała oferta'],
      ['sekcja-mapa', 'Sekcja: Obszar działania (mapa)'],
      ['sekcja-opinie', 'Sekcja: Opinie klientów'],
      ['sekcja-kontakt', 'Sekcja: Kontakt'],
    ],
  },
  {
    nazwa: 'Wybrane miasta',
    miejsca: [
      ['miasta-baner', 'Baner u góry'],
      ['miasta-mapa', 'Mapa obszaru'],
      ['miasta-kafel-boleslawiec', 'Kafel: Bolesławiec'],
      ['miasta-kafel-zgorzelec', 'Kafel: Zgorzelec'],
      ['miasta-kafel-luban', 'Kafel: Lubań'],
      ['miasta-kafel-lwowek-slaski', 'Kafel: Lwówek Śląski'],
    ],
  },
  {
    nazwa: 'Podstrona: Bolesławiec',
    miejsca: [
      ['boleslawiec-baner', 'Baner u góry'],
      ['boleslawiec-tresc', 'Zdjęcie w treści'],
    ],
  },
  {
    nazwa: 'Podstrona: Zgorzelec',
    miejsca: [
      ['zgorzelec-baner', 'Baner u góry'],
      ['zgorzelec-tresc', 'Zdjęcie w treści'],
    ],
  },
  {
    nazwa: 'Podstrona: Lubań',
    miejsca: [
      ['luban-baner', 'Baner u góry'],
      ['luban-tresc', 'Zdjęcie w treści'],
    ],
  },
  {
    nazwa: 'Podstrona: Lwówek Śląski',
    miejsca: [
      ['lwowek-slaski-baner', 'Baner u góry'],
      ['lwowek-slaski-tresc', 'Zdjęcie w treści'],
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Pomocnicze                                                          */
/* ------------------------------------------------------------------ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };

function nazwaPliku(zrodlo) {
  const rdzen = zrodlo
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (z) => PL[z] ?? z)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return `${rdzen || 'zdjecie'}-${Date.now().toString(36)}.jpg`;
}

function bezpieczny(tekst) {
  const d = document.createElement('div');
  d.textContent = tekst ?? '';
  return d.innerHTML;
}

/** Skalowanie zdjęcia w przeglądarce przed wysłaniem. */
async function przygotujZdjecie(plik) {
  const mapa = await createImageBitmap(plik);
  const skala = Math.min(1, MAKS_BOK / Math.max(mapa.width, mapa.height));
  const szer = Math.round(mapa.width * skala);
  const wys = Math.round(mapa.height * skala);

  const plotno = document.createElement('canvas');
  plotno.width = szer;
  plotno.height = wys;
  const kontekst = plotno.getContext('2d');
  kontekst.imageSmoothingQuality = 'high';
  kontekst.drawImage(mapa, 0, 0, szer, wys);
  mapa.close();

  const blob = await new Promise((ok, blad) =>
    plotno.toBlob((b) => (b ? ok(b) : blad(new Error('Nie udało się przetworzyć zdjęcia.'))), 'image/jpeg', JAKOSC)
  );

  const bajty = new Uint8Array(await blob.arrayBuffer());
  let binarnie = '';
  for (const b of bajty) binarnie += String.fromCharCode(b);

  return { base64: btoa(binarnie), podglad: URL.createObjectURL(blob) };
}

/** Podmiana src i alt elementu oznaczonego data-slot. */
function podmienMiejsce(html, nazwa, sciezka, alt) {
  const wzorzecObraz = new RegExp(`(<img[^>]*data-slot="${nazwa}"[^>]*>)`, 'g');
  const wzorzecTlo = new RegExp(`(<div[^>]*data-slot="${nazwa}"[^>]*>)`, 'g');
  let zmienione = false;

  html = html.replace(wzorzecObraz, (znacznik) => {
    zmienione = true;
    return znacznik
      .replace(/src="[^"]*"/, `src="${sciezka}"`)
      .replace(/alt="[^"]*"/, `alt="${bezpieczny(alt)}"`);
  });

  if (!zmienione) {
    html = html.replace(wzorzecTlo, (znacznik) => {
      zmienione = true;
      return znacznik.replace(/url\('[^']*'\)/, `url('${sciezka}')`);
    });
  }

  if (!zmienione) throw new Error(`Nie znaleziono miejsca ${nazwa} w pliku.`);
  return html;
}

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

export function panel() {
  const widokLogowania = $('[data-widok="logowanie"]');
  const widokPanelu = $('[data-widok="panel"]');
  const formularzLogowania = $('[data-logowanie]');
  const bladLogowania = $('[data-blad-logowania]');
  const statusLogowania = $('[data-status-logowania]');
  const pasekInfo = $('[data-info]');
  const trescInfo = $('[data-info-tresc]');

  let polaczenie = null;

  /* Otwarcie pliku prosto z dysku (file://) blokuje wszystkie zapytania
     sieciowe, a przeglądarka mówi wtedy tylko "Failed to fetch". Lepiej
     uprzedzić od razu, niż pozwolić użytkownikowi walczyć z tokenem. */
  if (location.protocol === 'file:') {
    bladLogowania.textContent =
      'Panel został otwarty jako plik z dysku, dlatego nie może się z niczym połączyć. ' +
      'Otwórz go pod adresem strony, na przykład https://twoja-domena/admin/ ' +
      'albo lokalnie http://localhost:4400/admin/.';
    bladLogowania.hidden = false;
  }

  /* dane w pamięci */
  let galerie = null;
  let wersjaGalerii = null;
  let zdjeciaStron = null;
  let wersjaZdjecStron = null;

  /* zmiany oczekujące na zapis */
  const doWyslania = new Map(); // sciezka -> base64
  const doUsuniecia = new Set(); // sciezka
  const podgladyLokalne = new Map(); // sciezka -> blob URL

  function pokazInfo(tekst) {
    trescInfo.textContent = tekst;
    pasekInfo.hidden = false;
    pasekInfo.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function podglad(sciezka) {
    return podgladyLokalne.get(sciezka) ?? polaczenie.adresPodgladu(sciezka);
  }

  /* ----------------------------- tryby ----------------------------- */

  function przelaczTryb() {
    const tryb = $('[name="tryb"]:checked')?.value ?? 'github';
    $$('[data-pola="github"]').forEach((el) => (el.hidden = tryb !== 'github'));
    $$('[data-pola="serwer"]').forEach((el) => (el.hidden = tryb !== 'serwer'));
  }

  $$('[name="tryb"]').forEach((r) => r.addEventListener('change', przelaczTryb));
  przelaczTryb();

  /* --------------------------- logowanie --------------------------- */

  async function polacz(ustawienia, cicho = false) {
    const nowe = utworzPolaczenie(ustawienia);
    const opis = await nowe.sprawdzDostep();

    polaczenie = nowe;
    zapamietaj(ustawienia);

    widokLogowania.hidden = true;
    widokPanelu.hidden = false;
    $('[data-wyloguj]').hidden = false;
    $('[data-opis-polaczenia]').textContent = opis;
    $('[data-info-publikacja]').textContent = polaczenie.informacjaOPublikacji;

    await Promise.all([wczytajGalerie(), wczytajZdjeciaStron()]);
    wybierzZakladke('galerie');

    if (!cicho) pokazInfo(`Połączono (${polaczenie.nazwa}). Możesz zarządzać zdjęciami.`);
  }

  formularzLogowania.addEventListener('submit', async (e) => {
    e.preventDefault();
    bladLogowania.hidden = true;
    statusLogowania.textContent = 'Sprawdzanie dostępu…';

    const dane = new FormData(formularzLogowania);
    const tryb = dane.get('tryb');
    const ustawienia =
      tryb === 'serwer'
        ? {
            tryb: 'serwer',
            adresApi: String(dane.get('adresApi') || '../panel/api.php').trim(),
            haslo: String(dane.get('haslo') || ''),
          }
        : {
            tryb: 'github',
            wlasciciel: String(dane.get('wlasciciel') || '').trim(),
            repozytorium: String(dane.get('repozytorium') || '').trim(),
            galaz: String(dane.get('galaz') || 'main').trim() || 'main',
            token: String(dane.get('token') || '').trim(),
          };

    try {
      await polacz(ustawienia);
      statusLogowania.textContent = '';
    } catch (blad) {
      statusLogowania.textContent = '';
      bladLogowania.textContent = blad instanceof Error ? blad.message : 'Nie udało się połączyć.';
      bladLogowania.hidden = false;
    }
  });

  $('[data-wyloguj]').addEventListener('click', () => {
    zapomnij();
    location.reload();
  });

  /* --------------------------- zakładki ---------------------------- */

  function wybierzZakladke(nazwa) {
    $$('[data-zakladka]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.zakladka === nazwa)));
    $$('[data-sekcja]').forEach((s) => (s.hidden = s.dataset.sekcja !== nazwa));
  }

  $$('[data-zakladka]').forEach((b) => b.addEventListener('click', () => wybierzZakladke(b.dataset.zakladka)));

  /* --------------------------- galerie ----------------------------- */

  const wyborKategorii = $('[data-wybor-kategorii]');
  const edytorGalerii = $('[data-edytor-galerii]');
  const statusGalerii = $('[data-status-galerii]');

  const daneGalerii = $('[data-dane-galerii]');
  const poleNazwy = $('[data-galeria-nazwa]');
  const poleOpisu = $('[data-galeria-opis]');
  const podgladNaglowka = $('[data-podglad-naglowka]');
  const adresGalerii = $('[data-adres-galerii]');
  const przyciskNowej = $('[data-nowa-galeria]');
  const formularzNowej = $('[data-formularz-nowej]');
  const bladNowej = $('[data-blad-nowej]');
  const przyciskUsunGalerie = $('[data-usun-galerie]');

  /* Galerie usunięte w tej sesji (ich strony trzeba skasować przy zapisie)
     i założone w tej sesji (jeszcze nie ma ich na serwerze). */
  const usunieteGalerie = new Set();
  const noweGalerie = new Set();

  async function wczytajGalerie() {
    const { tresc, wersja } = await polaczenie.czytaj(PLIK_GALERIE);
    galerie = JSON.parse(tresc);
    wersjaGalerii = wersja;
    rysujListeGalerii();
  }

  function biezacaKategoria() {
    return galerie.kategorie.find((k) => k.slug === wyborKategorii.value);
  }

  /** Lista wyboru galerii, z zachowaniem bieżącego wyboru. */
  function rysujListeGalerii(wybierz = wyborKategorii.value) {
    wyborKategorii.innerHTML = galerie.kategorie
      .map((k) => `<option value="${k.slug}">${bezpieczny(k.tytul)} (${k.zdjecia.length})</option>`)
      .join('');
    if (galerie.kategorie.some((k) => k.slug === wybierz)) wyborKategorii.value = wybierz;
    rysujDaneGalerii();
    rysujGalerie();
  }

  function odswiezOpcje() {
    const k = biezacaKategoria();
    const opcja = wyborKategorii.selectedOptions[0];
    if (k && opcja) opcja.textContent = `${k.tytul} (${k.zdjecia.length})`;
  }

  function rysujPodgladNaglowka(k) {
    podgladNaglowka.innerHTML = k.tytul.trim()
      ? `Nagłówek na stronie galerii: <span class="podglad-naglowka"><b>${bezpieczny(k.akcent)}</b> ${bezpieczny(k.reszta)}</span>`
      : 'Nazwa nie może być pusta.';
  }

  /** Pola z nazwą i opisem wybranej galerii. */
  function rysujDaneGalerii() {
    const k = biezacaKategoria();
    daneGalerii.hidden = !k;
    przyciskUsunGalerie.disabled = !k;
    if (!k) return;
    poleNazwy.value = k.tytul;
    poleOpisu.value = k.opis ?? '';
    rysujPodgladNaglowka(k);
    adresGalerii.textContent = noweGalerie.has(k.slug)
      ? `Nowa galeria. Po zapisaniu powstanie strona realizacje/${k.slug}/ i kafel na stronie głównej.`
      : `Adres strony: realizacje/${k.slug}/ (nie zmienia się po zmianie nazwy, żeby nie psuć linków).`;
  }

  poleNazwy.addEventListener('input', () => {
    const k = biezacaKategoria();
    if (!k) return;
    k.tytul = poleNazwy.value;
    Object.assign(k, podzielTytul(k.tytul));
    rysujPodgladNaglowka(k);
    odswiezOpcje();
  });

  poleOpisu.addEventListener('input', () => {
    const k = biezacaKategoria();
    if (k) k.opis = poleOpisu.value;
  });

  /* ---- nowa galeria ---- */

  function pokazFormularzNowej(widoczny) {
    formularzNowej.hidden = !widoczny;
    przyciskNowej.setAttribute('aria-expanded', String(widoczny));
    bladNowej.hidden = true;
    if (widoczny) {
      formularzNowej.reset();
      formularzNowej.elements.nazwa.focus();
    }
  }

  przyciskNowej.addEventListener('click', () => pokazFormularzNowej(formularzNowej.hidden));
  $('[data-anuluj-nowa]').addEventListener('click', () => pokazFormularzNowej(false));

  formularzNowej.addEventListener('submit', (e) => {
    e.preventDefault();
    const nazwa = String(formularzNowej.elements.nazwa.value).trim().replace(/:+$/, '');
    const rdzen = slugZNazwy(nazwa);
    if (!nazwa || !rdzen) {
      bladNowej.textContent = 'Podaj nazwę galerii, z przynajmniej jedną literą lub cyfrą.';
      bladNowej.hidden = false;
      return;
    }

    // Adres musi być unikalny; przy powtórzeniu dokładamy numer
    let slug = rdzen;
    for (let n = 2; galerie.kategorie.some((k) => k.slug === slug); n++) slug = `${rdzen}-${n}`;

    galerie.kategorie.push({ slug, tytul: nazwa, ...podzielTytul(nazwa), opis: '', okladka: '', zdjecia: [] });
    // Galeria usunięta i założona ponownie w tej samej sesji: strona zostanie nadpisana
    usunieteGalerie.delete(slug);
    noweGalerie.add(slug);

    pokazFormularzNowej(false);
    rysujListeGalerii(slug);
    statusGalerii.textContent = 'Galeria dodana. Uzupełnij opis, dodaj zdjęcia i kliknij „Zapisz galerie”.';
    poleOpisu.focus();
  });

  /* ---- usuwanie galerii ---- */

  przyciskUsunGalerie.addEventListener('click', () => {
    const k = biezacaKategoria();
    if (!k) return;
    const ile = k.zdjecia.length;
    const pytanie =
      `Usunąć galerię „${k.tytul}”` +
      (ile ? ` razem z ${ile} ${ile === 1 ? 'zdjęciem' : 'zdjęciami'}` : '') +
      '?\n\nPo zapisaniu zniknie jej strona i kafle w Realizacjach oraz na stronie głównej.';
    if (!confirm(pytanie)) return;

    for (const z of k.zdjecia) {
      const sciezka = `${KATALOG_GALERII}/${k.slug}/${z.plik}`;
      if (doWyslania.has(sciezka)) doWyslania.delete(sciezka);
      else doUsuniecia.add(sciezka);
    }
    if (noweGalerie.has(k.slug)) noweGalerie.delete(k.slug);
    else usunieteGalerie.add(k.slug);

    galerie.kategorie = galerie.kategorie.filter((x) => x !== k);
    rysujListeGalerii(galerie.kategorie[0]?.slug);
    statusGalerii.textContent = 'Galeria usunięta. Kliknij „Zapisz galerie”, żeby opublikować zmianę.';
  });

  /* ---- zdjęcia w galerii ---- */

  function rysujGalerie() {
    const k = biezacaKategoria();
    if (!k) {
      edytorGalerii.innerHTML = '<p class="pusto">Nie ma żadnej galerii. Utwórz ją przyciskiem „+ Nowa galeria”.</p>';
      return;
    }

    if (!k.zdjecia.length) {
      edytorGalerii.innerHTML =
        '<p class="pusto">Ta galeria nie ma jeszcze zdjęć. Dodaj je przyciskiem poniżej.</p>';
      return;
    }

    edytorGalerii.innerHTML = `<ul class="lista-zdjec">${k.zdjecia
      .map((z, i) => {
        const sciezka = `${KATALOG_GALERII}/${k.slug}/${z.plik}`;
        const okladka = k.okladka === z.plik;
        return `
        <li class="pozycja">
          <img src="${podglad(sciezka)}" alt="" loading="lazy" />
          <div class="pozycja__pola">
            <label class="etykieta" for="alt-${i}">Opis zdjęcia</label>
            <input class="pole" id="alt-${i}" data-alt="${i}" value="${bezpieczny(z.alt)}"
              placeholder="Co widać na zdjęciu" />
            <p class="pozycja__plik">${bezpieczny(z.plik)}</p>
            <div class="pozycja__akcje">
              <button type="button" class="mini" data-gora="${i}" ${i === 0 ? 'disabled' : ''}>W górę</button>
              <button type="button" class="mini" data-dol="${i}" ${i === k.zdjecia.length - 1 ? 'disabled' : ''}>W dół</button>
              <button type="button" class="mini" data-okladka="${i}" ${okladka ? 'disabled' : ''}>
                ${okladka ? 'To okładka' : 'Ustaw jako okładkę'}
              </button>
              <button type="button" class="mini mini--groźna" data-usun="${i}">Usuń</button>
            </div>
          </div>
        </li>`;
      })
      .join('')}</ul>`;

    $$('[data-alt]', edytorGalerii).forEach((pole) =>
      pole.addEventListener('input', () => {
        k.zdjecia[Number(pole.dataset.alt)].alt = pole.value;
      })
    );

    const przenies = (z, na) => {
      const [el] = k.zdjecia.splice(z, 1);
      k.zdjecia.splice(na, 0, el);
      rysujGalerie();
    };

    $$('[data-gora]', edytorGalerii).forEach((b) =>
      b.addEventListener('click', () => przenies(Number(b.dataset.gora), Number(b.dataset.gora) - 1))
    );
    $$('[data-dol]', edytorGalerii).forEach((b) =>
      b.addEventListener('click', () => przenies(Number(b.dataset.dol), Number(b.dataset.dol) + 1))
    );
    $$('[data-okladka]', edytorGalerii).forEach((b) =>
      b.addEventListener('click', () => {
        k.okladka = k.zdjecia[Number(b.dataset.okladka)].plik;
        rysujGalerie();
      })
    );
    $$('[data-usun]', edytorGalerii).forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.usun);
        const z = k.zdjecia[i];
        if (!confirm(`Usunąć zdjęcie ${z.plik} z galerii?`)) return;
        const sciezka = `${KATALOG_GALERII}/${k.slug}/${z.plik}`;
        if (doWyslania.has(sciezka)) doWyslania.delete(sciezka);
        else doUsuniecia.add(sciezka);
        k.zdjecia.splice(i, 1);
        if (k.okladka === z.plik) k.okladka = k.zdjecia[0]?.plik ?? '';
        rysujGalerie();
        odswiezOpcje();
      })
    );
  }

  wyborKategorii.addEventListener('change', () => {
    rysujDaneGalerii();
    rysujGalerie();
  });

  $('[data-dodaj-zdjecia]').addEventListener('change', async (e) => {
    const pole = e.target;
    const pliki = Array.from(pole.files ?? []);
    const k = biezacaKategoria();
    if (!pliki.length || !k) return;

    statusGalerii.textContent = `Przygotowywanie ${pliki.length} zdjęć…`;
    for (const plik of pliki) {
      const { base64, podglad: url } = await przygotujZdjecie(plik);
      const nazwa = nazwaPliku(`${k.slug}-${plik.name}`);
      const sciezka = `${KATALOG_GALERII}/${k.slug}/${nazwa}`;
      doWyslania.set(sciezka, base64);
      podgladyLokalne.set(sciezka, url);
      // Opis zdjęcia domyślnie z nazwy galerii, żeby nie trafiło na stronę bez tekstu alternatywnego
      k.zdjecia.push({ plik: nazwa, alt: `${k.tytul.trim()}, zdjęcie ${k.zdjecia.length + 1}` });
    }
    if (!k.okladka) k.okladka = k.zdjecia[0].plik;

    rysujGalerie();
    odswiezOpcje();
    statusGalerii.textContent = 'Zdjęcia dodane. Kliknij „Zapisz galerie”, żeby je opublikować.';
    pole.value = '';
  });

  /** Sprawdzenie przed zapisem: każda galeria musi mieć nazwę i zdjęcia. */
  function bledyGalerii() {
    for (const k of galerie.kategorie) {
      if (!k.tytul.trim()) return 'Jedna z galerii nie ma nazwy. Uzupełnij ją przed zapisaniem.';
      if (!k.zdjecia.length) {
        return `Galeria „${k.tytul}” nie ma zdjęć. Dodaj co najmniej jedno albo usuń galerię.`;
      }
    }
    return '';
  }

  $('[data-zapisz-galerie]').addEventListener('click', async () => {
    const blad = bledyGalerii();
    if (blad) {
      statusGalerii.textContent = blad;
      return;
    }

    const przycisk = $('[data-zapisz-galerie]');
    przycisk.disabled = true;

    try {
      for (const k of galerie.kategorie) {
        k.tytul = k.tytul.trim();
        k.opis = (k.opis ?? '').trim();
        Object.assign(k, podzielTytul(k.tytul));
      }

      await wyslijOczekujace(statusGalerii);

      statusGalerii.textContent = 'Zapisywanie danych…';
      const wynik = await polaczenie.zapiszTekst(
        PLIK_GALERIE,
        JSON.stringify(galerie, null, 2) + '\n',
        'Aktualizuje galerie realizacji',
        wersjaGalerii
      );
      wersjaGalerii = wynik.wersja;

      await odswiezStronyGalerii();

      noweGalerie.clear();
      rysujListeGalerii();
      statusGalerii.textContent = '';
      pokazInfo(`Galerie zapisane. ${polaczenie.informacjaOPublikacji}`);
    } catch (blad) {
      statusGalerii.textContent = blad instanceof Error ? blad.message : 'Nie udało się zapisać.';
    } finally {
      przycisk.disabled = false;
    }
  });

  /**
    Zapis pliku tylko wtedy, gdy jego treść się zmieniła. Każdy zapis
    w trybie GitHub to osobny commit i przebudowa strony, więc niezmienione
    pliki pomijamy. Brak pliku (nowa galeria) oznacza zapis bez wersji.
  */
  async function zapiszJesliZmieniony(sciezka, tresc, komunikat) {
    let obecny = null;
    try {
      obecny = await polaczenie.czytaj(sciezka);
    } catch {
      obecny = null;
    }
    if (obecny && obecny.tresc === tresc) return false;
    await polaczenie.zapiszTekst(sciezka, tresc, komunikat, obecny?.wersja);
    return true;
  }

  async function podmienBlokWPliku(sciezka, znacznik, tresc, wciecie, komunikat) {
    const { tresc: stara, wersja } = await polaczenie.czytaj(sciezka);
    const nowa = podmienBlok(stara, znacznik, tresc, wciecie);
    if (nowa !== stara) await polaczenie.zapiszTekst(sciezka, nowa, komunikat, wersja);
  }

  /**
    Przebudowa stron z danych galerii, tymi samymi szablonami co generator:
    strona każdej galerii, strona zbiorcza Realizacje, kafle na stronie
    głównej i mapa strony. Strony usuniętych galerii są kasowane.
  */
  async function odswiezStronyGalerii() {
    const wszystkie = galerie.kategorie;

    for (const [i, k] of wszystkie.entries()) {
      statusGalerii.textContent = `Odświeżanie stron galerii (${i + 1} z ${wszystkie.length})…`;
      await zapiszJesliZmieniony(
        `realizacje/${k.slug}/index.html`,
        stronaGalerii(k, wszystkie),
        `Aktualizuje strone galerii ${k.slug}`
      );
    }

    statusGalerii.textContent = 'Odświeżanie strony Realizacje…';
    await zapiszJesliZmieniony('realizacje/index.html', stronaRealizacji(wszystkie), 'Aktualizuje strone Realizacje');

    statusGalerii.textContent = 'Odświeżanie strony głównej…';
    await podmienBlokWPliku('index.html', 'KARTY', kartyStronyGlownej(wszystkie), '            ', 'Aktualizuje kafle galerii na stronie glownej');

    statusGalerii.textContent = 'Odświeżanie mapy strony…';
    await podmienBlokWPliku('sitemap.xml', 'REALIZACJE', wpisyMapyStrony(wszystkie), '  ', 'Aktualizuje mape strony');

    for (const slug of [...usunieteGalerie]) {
      statusGalerii.textContent = 'Usuwanie stron usuniętych galerii…';
      await polaczenie.usun(`realizacje/${slug}/index.html`, `Usuwa strone galerii ${slug}`);
      usunieteGalerie.delete(slug);
    }
  }

  /* ------------------------ zdjęcia na stronach --------------------- */

  const listaMiejsc = $('[data-lista-miejsc]');
  const statusMiejsc = $('[data-status-miejsc]');

  async function wczytajZdjeciaStron() {
    const { tresc, wersja } = await polaczenie.czytaj(PLIK_ZDJECIA_STRON);
    zdjeciaStron = JSON.parse(tresc);
    wersjaZdjecStron = wersja;
    rysujMiejsca();
  }

  function rysujMiejsca() {
    listaMiejsc.innerHTML = GRUPY_MIEJSC.map(
      (grupa) => `
      <section class="grupa">
        <h3 class="grupa__tytul">${bezpieczny(grupa.nazwa)}</h3>
        <ul class="lista-zdjec">
          ${grupa.miejsca
            .map(([klucz, etykieta]) => {
              const m = zdjeciaStron.miejsca[klucz];
              if (!m) return '';
              const sciezka = `${KATALOG_OBRAZOW}/${m.plik}`;
              return `
            <li class="pozycja">
              <img src="${podglad(sciezka)}" alt="" loading="lazy" />
              <div class="pozycja__pola">
                <p class="pozycja__nazwa">${bezpieczny(etykieta)}</p>
                <label class="etykieta" for="alt-${klucz}">Opis zdjęcia</label>
                <input class="pole" id="alt-${klucz}" data-alt-miejsca="${klucz}" value="${bezpieczny(m.alt)}"
                  placeholder="Co widać na zdjęciu" />
                <p class="pozycja__plik">${bezpieczny(m.plik)}</p>
                <label class="mini mini--plik">
                  Podmień zdjęcie
                  <input type="file" accept="image/*" data-podmien="${klucz}" hidden />
                </label>
              </div>
            </li>`;
            })
            .join('')}
        </ul>
      </section>`
    ).join('');

    $$('[data-alt-miejsca]', listaMiejsc).forEach((pole) =>
      pole.addEventListener('input', () => {
        zdjeciaStron.miejsca[pole.dataset.altMiejsca].alt = pole.value;
      })
    );

    $$('[data-podmien]', listaMiejsc).forEach((pole) =>
      pole.addEventListener('change', async () => {
        const plik = pole.files?.[0];
        if (!plik) return;
        const klucz = pole.dataset.podmien;

        statusMiejsc.textContent = 'Przygotowywanie zdjęcia…';
        const { base64, podglad: url } = await przygotujZdjecie(plik);
        const nazwa = nazwaPliku(`${klucz}-${plik.name}`);
        const sciezka = `${KATALOG_OBRAZOW}/${nazwa}`;

        doWyslania.set(sciezka, base64);
        podgladyLokalne.set(sciezka, url);
        zdjeciaStron.miejsca[klucz].plik = nazwa;

        rysujMiejsca();
        statusMiejsc.textContent = 'Zdjęcie podmienione. Kliknij „Zapisz zdjęcia stron”, żeby je opublikować.';
        pole.value = '';
      })
    );
  }

  $('[data-zapisz-miejsca]').addEventListener('click', async () => {
    const przycisk = $('[data-zapisz-miejsca]');
    przycisk.disabled = true;

    try {
      await wyslijOczekujace(statusMiejsc);

      statusMiejsc.textContent = 'Zapisywanie danych…';
      const wynik = await polaczenie.zapiszTekst(
        PLIK_ZDJECIA_STRON,
        JSON.stringify(zdjeciaStron, null, 2) + '\n',
        'Aktualizuje zdjecia na stronach',
        wersjaZdjecStron
      );
      wersjaZdjecStron = wynik.wersja;

      statusMiejsc.textContent = 'Odświeżanie stron…';
      for (const [plik, klucze] of Object.entries(MIEJSCA_NA_STRONACH)) {
        const { tresc, wersja } = await polaczenie.czytaj(plik);
        let html = tresc;
        // Głębokość zagnieżdżenia decyduje o liczbie przedrostków ../
        const poziom = plik.split('/').length - 1;
        const wPrzod = '../'.repeat(poziom);

        for (const klucz of klucze) {
          const m = zdjeciaStron.miejsca[klucz];
          if (!m) continue;
          html = podmienMiejsce(html, klucz, `${wPrzod}${KATALOG_OBRAZOW}/${m.plik}`, m.alt);
        }
        await polaczenie.zapiszTekst(plik, html, `Aktualizuje zdjecia: ${plik}`, wersja);
      }

      statusMiejsc.textContent = '';
      pokazInfo(`Zdjęcia zapisane. ${polaczenie.informacjaOPublikacji}`);
    } catch (blad) {
      statusMiejsc.textContent = blad instanceof Error ? blad.message : 'Nie udało się zapisać.';
    } finally {
      przycisk.disabled = false;
    }
  });

  /* ------------------------ teksty na stronach --------------------- */

  const wyborStrony = $('[data-wybor-strony]');
  const listaTekstow = $('[data-lista-tekstow]');
  const statusTekstow = $('[data-status-tekstow]');

  /** Wczytana strona: { plik, html, wersja, pola } */
  let strona = null;

  wyborStrony.innerHTML = STRONY_Z_TEKSTAMI.map(
    ([plik, nazwa]) => `<option value="${plik}">${bezpieczny(nazwa)}</option>`
  ).join('');

  const zwin = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

  const niezapisane = () => Boolean(strona?.pola.some((p) => p.zmienione()));

  /* Adresy dozwolone w linkach: strony serwisu, www, telefon, e-mail */
  function bezpiecznyAdres(adres) {
    const a = String(adres ?? '').trim();
    return /^(https?:\/\/|mailto:|tel:|#|\.{1,2}\/|[a-z0-9][a-z0-9._/-]*(\.html|\/)?(#[\w-]*)?$)/i.test(a) &&
      !/^javascript:/i.test(a)
      ? a
      : '';
  }

  /**
    Treść akapitu jako czysty HTML: tylko pogrubienie, kursywa, linki
    i złamania wiersza. Wszystko inne, co mogło trafić do edytora
    (np. przy wklejaniu), zostaje zamienione na zwykły tekst.
  */
  function czystyHtml(wezel) {
    let wynik = '';
    for (const n of wezel.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) {
        wynik += escTekst(n.nodeValue.replace(/\s+/g, ' '));
      } else if (n.nodeType === Node.ELEMENT_NODE) {
        const znacznik = n.tagName;
        const srodek = czystyHtml(n);
        if (znacznik === 'BR') wynik += '<br />';
        else if (znacznik === 'B' || znacznik === 'STRONG') wynik += srodek.trim() ? `<strong>${srodek}</strong>` : srodek;
        else if (znacznik === 'I' || znacznik === 'EM') wynik += srodek.trim() ? `<em>${srodek}</em>` : srodek;
        else if (znacznik === 'A') {
          const adres = bezpiecznyAdres(n.getAttribute('href'));
          const nowaKarta = n.getAttribute('target') === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
          wynik += adres ? `<a href="${escAtrybut(adres)}"${nowaKarta}>${srodek}</a>` : srodek;
        } else if (znacznik === 'DIV' || znacznik === 'P') {
          // Enter w niektórych przeglądarkach tworzy nowy blok zamiast <br>
          wynik += (wynik ? '<br />' : '') + srodek;
        } else wynik += srodek;
      }
    }
    return wynik;
  }

  const przytnij = (html) =>
    html
      .replace(/^(\s|<br \/>)+|(\s|<br \/>)+$/g, '')
      .replace(/\s*<br \/>\s*/g, '<br />')
      .replace(/ {2,}/g, ' ');

  const ETYKIETY = {
    h1: 'Nagłówek strony',
    h2: 'Nagłówek sekcji',
    h3: 'Podtytuł',
    summary: 'Pytanie',
    li: 'Punkt listy',
    p: 'Akapit',
  };

  /** Pola edycji dla wszystkich oznaczonych tekstów strony. */
  function zbudujPola(html) {
    const dok = new DOMParser().parseFromString(html, 'text/html');
    const pola = [];
    let grupa = null;
    const grupy = [];

    for (const el of dok.querySelectorAll('main [data-tekst]')) {
      const klucz = el.dataset.tekst;
      const znacznik = el.tagName.toLowerCase();
      const pierwszy = [...el.childNodes].find((n) => n.nodeType !== Node.TEXT_NODE || n.nodeValue.trim());
      const nagl = ['h1', 'h2', 'h3'].includes(znacznik);

      let etykieta = ETYKIETY[znacznik] ?? 'Tekst';
      if (znacznik === 'p' && el.closest('details')) etykieta = 'Odpowiedź';

      let pole;
      if (nagl && pierwszy?.nodeName === 'B') {
        const akcent = zwin(pierwszy.textContent);
        const reszta = zwin(el.textContent.slice(el.textContent.indexOf(pierwszy.textContent) + pierwszy.textContent.length));
        pole = { rodzaj: 'naglowek', klucz, etykieta, akcent, reszta, oryginal: zbudujNaglowek(akcent, reszta) };
      } else if (nagl || znacznik === 'summary') {
        const tekst = zwin(el.textContent);
        pole = { rodzaj: 'linia', klucz, etykieta, tekst, oryginal: escTekst(tekst) };
      } else {
        const tresc = przytnij(czystyHtml(el));
        pole = { rodzaj: 'akapit', klucz, etykieta, tresc, oryginal: tresc };
      }
      pola.push(pole);

      // Nowa grupa przy każdym nagłówku, żeby teksty stały pod swoim tytułem
      if (nagl || !grupa) {
        grupa = { tytul: nagl ? zwin(el.textContent) : 'Początek strony', pola: [] };
        grupy.push(grupa);
      }
      grupa.pola.push(pole);
    }
    return { pola, grupy };
  }

  function rysujTeksty() {
    const { grupy } = strona;
    if (!grupy.length) {
      listaTekstow.innerHTML = '<p class="pusto">Na tej stronie nie ma oznaczonych tekstów.</p>';
      return;
    }

    listaTekstow.innerHTML = grupy
      .map(
        (g) => `
      <section class="grupa-tekstow">
        <h3 class="grupa__tytul">${bezpieczny(g.tytul)}</h3>
        ${g.pola
          .map((p) => {
            const id = `tekst-${p.klucz}`;
            if (p.rodzaj === 'naglowek') {
              return `<div class="pole-tekstu" data-pole="${p.klucz}">
                <span class="etykieta">${p.etykieta}: część wyróżniona i dalsza</span>
                <div class="naglowek-pola">
                  <input class="pole" id="${id}" data-akcent value="${escAtrybut(p.akcent)}" aria-label="${p.etykieta}, część wyróżniona na niebiesko" />
                  <input class="pole" data-reszta value="${escAtrybut(p.reszta)}" aria-label="${p.etykieta}, dalsza część" />
                </div>
              </div>`;
            }
            if (p.rodzaj === 'linia') {
              return `<div class="pole-tekstu" data-pole="${p.klucz}">
                <label class="etykieta" for="${id}">${p.etykieta}</label>
                <input class="pole" id="${id}" data-linia value="${escAtrybut(p.tekst)}" />
              </div>`;
            }
            return `<div class="pole-tekstu" data-pole="${p.klucz}">
              <div class="pole-tekstu__rodzaj">
                <span class="etykieta" id="${id}-etykieta">${p.etykieta}</span>
                <div class="narzedzia-edytora" role="toolbar" aria-label="Formatowanie">
                  <button type="button" class="mini" data-polecenie="bold" title="Pogrubienie (Ctrl+B)"><b>B</b></button>
                  <button type="button" class="mini" data-polecenie="link">Link</button>
                  <button type="button" class="mini" data-polecenie="unlink">Usuń link</button>
                </div>
              </div>
              <div class="pole edytor${p.etykieta === 'Punkt listy' ? ' edytor--krotki' : ''}" id="${id}" data-akapit
                contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="${id}-etykieta">${p.tresc}</div>
            </div>`;
          })
          .join('')}
      </section>`
      )
      .join('');

    // Powiązanie pól z danymi
    for (const p of strona.pola) {
      const kontener = $(`[data-pole="${p.klucz}"]`, listaTekstow);
      if (p.rodzaj === 'naglowek') {
        const a = $('[data-akcent]', kontener);
        const r = $('[data-reszta]', kontener);
        p.wynik = () => zbudujNaglowek(a.value, r.value);
        p.pusty = () => !zwin(a.value) && !zwin(r.value);
        p.fokus = () => a.focus();
      } else if (p.rodzaj === 'linia') {
        const w = $('[data-linia]', kontener);
        p.wynik = () => escTekst(zwin(w.value));
        p.pusty = () => !zwin(w.value);
        p.fokus = () => w.focus();
      } else {
        const ed = $('[data-akapit]', kontener);
        p.wynik = () => przytnij(czystyHtml(ed));
        p.pusty = () => !zwin(ed.textContent);
        p.fokus = () => ed.focus();
        p.edytor = ed;
      }
      p.zmienione = () => p.wynik() !== p.oryginal;
      p.kontener = kontener;
    }
  }

  function oznaczZmiany() {
    for (const p of strona?.pola ?? []) p.kontener.classList.toggle('pole-tekstu--zmienione', p.zmienione());
  }

  listaTekstow.addEventListener('input', () => {
    oznaczZmiany();
    statusTekstow.textContent = '';
  });

  // Enter w akapicie wstawia złamanie wiersza, a nie nowy blok
  listaTekstow.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-akapit]')) {
      e.preventDefault();
      document.execCommand('insertLineBreak');
    }
  });

  // Wklejanie zawsze jako zwykły tekst, bez stylów z Worda czy innych stron
  listaTekstow.addEventListener('paste', (e) => {
    if (!e.target.closest('[data-akapit]')) return;
    e.preventDefault();
    const tekst = e.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, tekst.replace(/\s*\n\s*/g, ' '));
  });

  listaTekstow.addEventListener('mousedown', (e) => {
    // Przycisk formatowania nie może zabierać zaznaczenia z edytora
    if (e.target.closest('[data-polecenie]')) e.preventDefault();
  });

  listaTekstow.addEventListener('click', (e) => {
    const przycisk = e.target.closest('[data-polecenie]');
    if (!przycisk) return;
    const edytor = $('[data-akapit]', przycisk.closest('.pole-tekstu'));
    const zaznaczenie = window.getSelection();
    if (!zaznaczenie.rangeCount || !edytor.contains(zaznaczenie.anchorNode)) {
      statusTekstow.textContent = 'Najpierw zaznacz fragment tekstu w akapicie.';
      edytor.focus();
      return;
    }
    const polecenie = przycisk.dataset.polecenie;
    if (polecenie === 'link') {
      if (zaznaczenie.isCollapsed) {
        statusTekstow.textContent = 'Zaznacz słowa, które mają być linkiem.';
        return;
      }
      const adres = bezpiecznyAdres(prompt('Adres linku, np. https://…, tel:+48…, mailto:… albo ../realizacje/index.html'));
      if (!adres) return;
      document.execCommand('createLink', false, adres);
    } else {
      document.execCommand(polecenie);
    }
    oznaczZmiany();
  });

  async function wczytajStrone(plik) {
    statusTekstow.textContent = 'Wczytywanie strony…';
    listaTekstow.innerHTML = '';
    const { tresc, wersja } = await polaczenie.czytaj(plik);
    strona = { plik, html: tresc, wersja, ...zbudujPola(tresc) };
    rysujTeksty();
    statusTekstow.textContent = '';
  }

  let poprzedniaStrona = wyborStrony.value;
  wyborStrony.addEventListener('change', async () => {
    if (niezapisane() && !confirm('Na tej stronie są niezapisane zmiany. Przejść dalej i je porzucić?')) {
      wyborStrony.value = poprzedniaStrona;
      return;
    }
    poprzedniaStrona = wyborStrony.value;
    try {
      await wczytajStrone(wyborStrony.value);
    } catch (blad) {
      statusTekstow.textContent = blad instanceof Error ? blad.message : 'Nie udało się wczytać strony.';
    }
  });

  // Strona z tekstami wczytuje się dopiero przy pierwszym otwarciu zakładki
  $('[data-zakladka="teksty"]').addEventListener('click', async () => {
    if (strona) return;
    try {
      await wczytajStrone(wyborStrony.value);
    } catch (blad) {
      statusTekstow.textContent = blad instanceof Error ? blad.message : 'Nie udało się wczytać strony.';
    }
  });

  $('[data-cofnij-teksty]').addEventListener('click', () => {
    if (!strona || !niezapisane()) return;
    if (!confirm('Przywrócić teksty sprzed zmian?')) return;
    strona = { ...strona, ...zbudujPola(strona.html) };
    rysujTeksty();
    statusTekstow.textContent = 'Przywrócono zapisane teksty.';
  });

  /* Tekst startowy: wszystkie teksty wybranej strony wracają do stanu
     zapisanego w dane/teksty-startowe.json (narzedzia/zapisz-teksty-startowe.mjs),
     niezależnie od liczby wcześniejszych edycji. Teksty dodane później,
     których nie ma w pliku, zostają bez zmian. */
  $('[data-przywroc-startowe]').addEventListener('click', async () => {
    if (!strona) return;
    const nazwa = wyborStrony.selectedOptions[0]?.textContent ?? strona.plik;
    if (!confirm(`Przywrócić wszystkie teksty na stronie „${nazwa}” do stanu startowego?\n\nWszystkie zmiany tekstów wprowadzone na tej stronie przepadną.`)) return;

    const przycisk = $('[data-przywroc-startowe]');
    przycisk.disabled = true;
    try {
      statusTekstow.textContent = 'Wczytywanie tekstu startowego…';
      const { tresc } = await polaczenie.czytaj(PLIK_TEKSTY_STARTOWE);
      const startowe = JSON.parse(tresc).strony?.[strona.plik];
      if (!startowe) throw new Error('Brak tekstu startowego dla tej strony.');

      // Zawsze od aktualnej wersji z serwera, nie z pamięci panelu
      const aktualna = await polaczenie.czytaj(strona.plik);
      let html = aktualna.tresc;
      for (const [klucz, wnetrze] of Object.entries(startowe)) {
        if (znajdzElement(html, klucz)) html = podmienTekst(html, klucz, wnetrze);
      }
      const dok = new DOMParser().parseFromString(html, 'text/html');
      const pytania = [...dok.querySelectorAll('main details')].map((d) => ({
        pytanie: zwin(d.querySelector('summary')?.textContent),
        odpowiedz: zwin(d.querySelector('p')?.textContent),
      }));
      if (pytania.length) html = aktualizujFaq(html, pytania);

      if (html === aktualna.tresc) {
        strona = { plik: strona.plik, html, wersja: aktualna.wersja, ...zbudujPola(html) };
        rysujTeksty();
        statusTekstow.textContent = 'Teksty na tej stronie są już w stanie startowym.';
        return;
      }

      statusTekstow.textContent = 'Zapisywanie…';
      const wynik = await polaczenie.zapiszTekst(strona.plik, html, `Przywraca tekst startowy: ${strona.plik}`, aktualna.wersja);
      strona = { plik: strona.plik, html, wersja: wynik.wersja, ...zbudujPola(html) };
      rysujTeksty();
      statusTekstow.textContent = '';
      pokazInfo(`Przywrócono tekst startowy. ${polaczenie.informacjaOPublikacji}`);
    } catch (blad) {
      statusTekstow.textContent = blad instanceof Error ? blad.message : 'Nie udało się przywrócić tekstu.';
    } finally {
      przycisk.disabled = false;
    }
  });

  $('[data-zapisz-teksty]').addEventListener('click', async () => {
    if (!strona) return;
    const zmienione = strona.pola.filter((p) => p.zmienione());
    if (!zmienione.length) {
      statusTekstow.textContent = 'Nie ma zmian do zapisania.';
      return;
    }
    const pusty = zmienione.find((p) => p.pusty());
    if (pusty) {
      statusTekstow.textContent = `Pole „${pusty.etykieta}” jest puste. Wpisz tekst albo cofnij zmiany.`;
      pusty.fokus();
      return;
    }

    const przycisk = $('[data-zapisz-teksty]');
    przycisk.disabled = true;
    try {
      let html = strona.html;
      for (const p of zmienione) html = podmienTekst(html, p.klucz, p.wynik());

      // Dane FAQ dla Google muszą powtarzać pytania i odpowiedzi ze strony
      const dok = new DOMParser().parseFromString(html, 'text/html');
      const pytania = [...dok.querySelectorAll('main details')].map((d) => ({
        pytanie: zwin(d.querySelector('summary')?.textContent),
        odpowiedz: zwin(d.querySelector('p')?.textContent),
      }));
      if (pytania.length) html = aktualizujFaq(html, pytania);

      statusTekstow.textContent = 'Zapisywanie…';
      const wynik = await polaczenie.zapiszTekst(strona.plik, html, `Aktualizuje teksty: ${strona.plik}`, strona.wersja);
      strona = { plik: strona.plik, html, wersja: wynik.wersja, ...zbudujPola(html) };
      rysujTeksty();
      statusTekstow.textContent = '';
      pokazInfo(
        `Zapisano ${zmienione.length} ${zmienione.length === 1 ? 'tekst' : zmienione.length < 5 ? 'teksty' : 'tekstów'}. ${polaczenie.informacjaOPublikacji}`
      );
    } catch (blad) {
      statusTekstow.textContent = blad instanceof Error ? blad.message : 'Nie udało się zapisać.';
    } finally {
      przycisk.disabled = false;
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (niezapisane()) e.preventDefault();
  });

  /* ---------------------- wysyłka plików graficznych ---------------- */

  async function wyslijOczekujace(status) {
    const doWyslaniaLista = [...doWyslania.entries()];
    for (const [i, [sciezka, base64]] of doWyslaniaLista.entries()) {
      status.textContent = `Wysyłanie zdjęć (${i + 1} z ${doWyslaniaLista.length})…`;
      await polaczenie.zapiszBase64(sciezka, base64, `Dodaje zdjecie ${sciezka}`);
      doWyslania.delete(sciezka);
    }

    for (const sciezka of [...doUsuniecia]) {
      status.textContent = 'Usuwanie zdjęć…';
      await polaczenie.usun(sciezka, `Usuwa zdjecie ${sciezka}`);
      doUsuniecia.delete(sciezka);
    }
  }

  /* --------------------------- start sesji -------------------------- */

  const zapamietane = odczytajZapamietane();
  if (zapamietane) {
    polacz(zapamietane, true).catch(() => {
      // Dane przestały działać: wracamy do logowania z uzupełnionymi polami.
      if (zapamietane.tryb === 'serwer') {
        $('[value="serwer"]').checked = true;
        formularzLogowania.elements.adresApi.value = zapamietane.adresApi ?? '';
      } else {
        formularzLogowania.elements.wlasciciel.value = zapamietane.wlasciciel ?? '';
        formularzLogowania.elements.repozytorium.value = zapamietane.repozytorium ?? '';
        formularzLogowania.elements.galaz.value = zapamietane.galaz ?? 'main';
      }
      przelaczTryb();
      bladLogowania.textContent = 'Zapisane dane przestały działać. Zaloguj się ponownie.';
      bladLogowania.hidden = false;
    });
  }
}
