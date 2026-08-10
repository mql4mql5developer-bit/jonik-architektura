/*
  Jednorazowy skrypt: tworzy pliki danych na podstawie tego, co już leży
  w repozytorium. Po jego uruchomieniu zawartością zarządza panel
  administratora, a ten plik nie jest już potrzebny.
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const KORZEN = path.resolve(process.argv[2] || '.');

const KATEGORIE = [
  {
    slug: 'nadzor-budowy-konstrukcje-murowane',
    tytul: 'Nadzór budowy, konstrukcje murowane',
    akcent: 'Nadzór budowy,',
    reszta: 'konstrukcje murowane:',
    opis: 'Domy jednorodzinne w technologii tradycyjnej murowanej, prowadzone od ław fundamentowych po odbiór końcowy.',
    okladkaNr: 2,
    alt: (i) => `Nadzór budowy domu murowanego, etap ${i} realizacji`,
  },
  {
    slug: 'nadzor-budowy-konstrukcje-szkieletowe',
    tytul: 'Nadzór budowy, konstrukcje szkieletowe',
    akcent: 'Nadzór budowy,',
    reszta: 'konstrukcje szkieletowe:',
    opis: 'Drewniane konstrukcje szkieletowe: montaż ścian, więźby i poszycia pod nadzorem kierownika budowy.',
    okladkaNr: 6,
    alt: (i) => `Budowa domu w konstrukcji szkieletowej drewnianej, etap ${i}`,
  },
  {
    slug: 'projekty-indywidualne',
    tytul: 'Projekty indywidualne',
    akcent: 'Projekty',
    reszta: 'indywidualne:',
    opis: 'Rysunki elewacji, rzutów i przekrojów z dokumentacji projektów przygotowanych na miarę.',
    okladkaNr: 1,
    alt: (i) => `Rysunek z projektu indywidualnego budynku, plansza ${i}`,
  },
  {
    slug: 'adaptacje-projektow-powtarzalnych',
    tytul: 'Adaptacje projektów powtarzalnych',
    akcent: 'Adaptacje',
    reszta: 'projektów powtarzalnych:',
    opis: 'Przekroje i rzuty z dokumentacji adaptacyjnej projektów gotowych.',
    okladkaNr: 1,
    alt: (i) => `Rysunek z adaptacji projektu gotowego, plansza ${i}`,
  },
  {
    slug: 'aranzacje-wnetrz-wizualizacje',
    tytul: 'Aranżacje wnętrz, wizualizacje',
    akcent: 'Aranżacje wnętrz,',
    reszta: 'wizualizacje:',
    opis: 'Wizualizacje wnętrz przygotowane razem z projektem domu.',
    okladkaNr: 1,
    alt: (i) => `Wizualizacja wnętrza domu jednorodzinnego, ujęcie ${i}`,
  },
];

const kategorie = [];
for (const k of KATEGORIE) {
  const pliki = (await fs.readdir(path.join(KORZEN, 'assets', 'realizacje', k.slug)))
    .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
    .sort();

  kategorie.push({
    slug: k.slug,
    tytul: k.tytul,
    akcent: k.akcent,
    reszta: k.reszta,
    opis: k.opis,
    okladka: pliki[Math.min(k.okladkaNr, pliki.length) - 1] ?? pliki[0],
    zdjecia: pliki.map((plik, i) => ({ plik, alt: k.alt(i + 1) })),
  });
}

await fs.mkdir(path.join(KORZEN, 'dane'), { recursive: true });
await fs.writeFile(
  path.join(KORZEN, 'dane', 'galerie.json'),
  JSON.stringify({ kategorie }, null, 2) + '\n'
);

/* Nazwane miejsca na zdjęcia poza galeriami. Klucz jest stały i występuje
   w HTML jako data-slot, więc podmiana pliku nie wymaga ruszania kodu. */
const zdjeciaStron = {
  opis: 'Zdjęcia w nazwanych miejscach na stronie głównej i podstronach miejskich. Klucz odpowiada atrybutowi data-slot w kodzie HTML.',
  miejsca: {
    'hero-1': { plik: 'hero-1.jpg', alt: '' },
    'hero-2': { plik: 'hero-2.jpg', alt: '' },
    'hero-3': { plik: 'hero-3.webp', alt: '' },
    'sekcja-adaptacje': {
      plik: 'sekcja-adaptacje.jpg',
      alt: 'Projektant przy desce kreślarskiej opracowujący dokumentację budowlaną',
    },
    'sekcja-projekty': {
      plik: 'sekcja-projekty.webp',
      alt: 'Wizualizacja domu jednorodzinnego zaprojektowanego indywidualnie',
    },
    'sekcja-nadzor': {
      plik: 'sekcja-nadzor.jpg',
      alt: 'Kierownik budowy na placu budowy domu jednorodzinnego',
    },
    'sekcja-swiadectwa': {
      plik: 'sekcja-swiadectwa.webp',
      alt: 'Świadectwo charakterystyki energetycznej budynku',
    },
    'sekcja-pozostala': {
      plik: 'tlo-narada.jpg',
      alt: 'Narada inżyniera i architekta nad dokumentacją projektową',
    },
    'sekcja-mapa': {
      plik: 'mapa-obszaru.png',
      alt: 'Mapa obszaru działania: powiaty bolesławiecki, zgorzelecki, lubański, lwówecki i legnicki, z siedzibą w Nowogrodźcu',
    },
    'sekcja-opinie': {
      plik: 'sekcja-opinie.jpg',
      alt: 'Dom jednorodzinny w konstrukcji szkieletowej w trakcie budowy',
    },
    'sekcja-kontakt': {
      plik: 'sekcja-kontakt.jpg',
      alt: 'Uścisk dłoni po podpisaniu umowy na wykonanie projektu',
    },
    'miasta-baner': { plik: 'tlo-narada.jpg', alt: '' },
    'miasta-mapa': {
      plik: 'mapa-obszaru.png',
      alt: 'Mapa obszaru działania biura: powiaty bolesławiecki, zgorzelecki, lubański, lwówecki i legnicki, z siedzibą w Nowogrodźcu',
    },
    'miasta-kafel-boleslawiec': {
      plik: 'boleslawiec-wiezba.jpg',
      alt: 'Więźba dachowa nad murowanymi ścianami domu jednorodzinnego',
    },
    'miasta-kafel-zgorzelec': {
      plik: 'zgorzelec-szkielet.jpg',
      alt: 'Dom w konstrukcji szkieletowej na etapie poszycia i więźby dachowej',
    },
    'boleslawiec-baner': { plik: 'boleslawiec-wiezba.jpg', alt: '' },
    'boleslawiec-tresc': {
      plik: 'wnetrze.jpg',
      alt: 'Wizualizacja wnętrza domu jednorodzinnego przygotowana razem z projektem',
    },
    'zgorzelec-baner': { plik: 'zgorzelec-szkielet.jpg', alt: '' },
    'zgorzelec-tresc': {
      plik: 'elewacja.jpg',
      alt: 'Rysunek elewacji budynku z dokumentacji projektu indywidualnego',
    },
  },
};

await fs.writeFile(
  path.join(KORZEN, 'dane', 'zdjecia-stron.json'),
  JSON.stringify(zdjeciaStron, null, 2) + '\n'
);

console.log(`dane/galerie.json         ${kategorie.length} kategorii, ${kategorie.reduce((s, k) => s + k.zdjecia.length, 0)} zdjęć`);
console.log(`dane/zdjecia-stron.json   ${Object.keys(zdjeciaStron.miejsca).length} miejsc`);
