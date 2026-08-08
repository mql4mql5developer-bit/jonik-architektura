/*
  Jedno źródło prawdy dla bloku NAP (nazwa / adres / telefon).
  Plan lokalnego SEO wymaga, żeby ten zestaw danych był identyczny wszędzie:
  tutaj, w Profilu Firmy w Google i w każdym katalogu firm.

  TODO(właściciel): uzupełnić adres i NIP dokładnie tak, jak w CEIDG.
  Dopóki `address.street` jest puste, strona nie publikuje adresu pocztowego
  ani w stopce, ani w danych strukturalnych - podaje sam obszar działania.
*/
export const SITE = {
  name: 'Jonik Architektura',
  legalName: 'Jonik Architektura Andrzej Jonik',
  tagline: 'Projektowanie, adaptacje, nadzór budowy',
  description:
    'Biuro projektowe z Dolnego Śląska. Adaptacje projektów gotowych, projekty indywidualne, kierownik budowy i świadectwa energetyczne. Powiaty bolesławiecki, lubański, zgorzelecki, lwówecki i legnicki.',
  phone: '+48 510 211 524',
  phoneHref: '+48510211524',
  email: 'jonik.architektura@gmail.com',
  openingHours: 'Pon-Pt 08:00-16:00',
  address: {
    street: '',
    city: '',
    postalCode: '',
    country: 'PL',
  },
  geo: {
    // Punkt orientacyjny dla mapy obszaru działania (Bolesławiec).
    lat: 51.2645,
    lng: 15.5695,
  },
  social: {
    facebook: 'https://www.facebook.com/biurojonik',
    instagram: 'https://www.instagram.com/jonik_architektura/',
  },
  googleReviews: 'https://www.google.com/search?q=Jonik+Architektura+opinie',
  /* Endpoint formularza. Załóż darmowe konto na https://web3forms.com,
     wklej klucz dostępu poniżej i formularz zacznie wysyłać maile.
     Dopóki jest puste, formularz kieruje na telefon i adres e-mail. */
  formAccessKey: '',
} as const;

export const NAV = [
  { label: 'Usługi', href: '/uslugi/' },
  { label: 'Realizacje', href: '/realizacje/' },
  { label: 'Obszar działania', href: '/obszar-dzialania/' },
  { label: 'Aktualności', href: '/aktualnosci/' },
  { label: 'Kontakt', href: '/kontakt/' },
] as const;

export type Service = {
  slug: string;
  title: string;
  short: string;
  icon: string;
  lead?: string;
  body?: string[];
  featured: boolean;
};

/* Kolejność i nazwy usług zachowane ze starej strony - klienci szukają
   dokładnie tych haseł. Treść rozszerzona, nie przepisana od nowa. */
export const SERVICES: Service[] = [
  {
    slug: 'adaptacje-projektow-powtarzalnych',
    title: 'Adaptacje projektów powtarzalnych',
    short:
      'Dostosowanie gotowego projektu do działki, warunków gruntowych i zapisów planu miejscowego lub warunków zabudowy.',
    icon: 'blueprint',
    lead: 'Adaptacja to niezbędny etap w drodze do pozwolenia na budowę lub zgłoszenia zamiaru budowy domu.',
    body: [
      'Adaptacja polega na dostosowaniu gotowego projektu budynku mieszkalnego do uwarunkowań lokalizacyjnych, warunków gruntowych oraz wytycznych Miejscowego Planu Zagospodarowania Przestrzennego lub decyzji o warunkach zabudowy.',
      'Specjalizujemy się w kompleksowej adaptacji projektów gotowych. Zapewniamy wsparcie od pierwszych kroków aż do uzyskania pozwolenia na budowę: dobór projektu do działki, projekt zagospodarowania terenu, przystosowanie konstrukcji i instalacji, komplet uzgodnień oraz złożenie wniosku.',
      'Pracujemy zarówno na budynkach tradycyjnych murowanych, jak i na drewnianych konstrukcjach szkieletowych.',
    ],
    featured: true,
  },
  {
    slug: 'projekty-indywidualne',
    title: 'Projekty indywidualne',
    short:
      'Dom zaprojektowany od zera pod konkretną działkę, ukształtowanie terenu i wytyczne konserwatorskie.',
    icon: 'compass',
    lead: 'Kiedy żaden gotowy projekt nie odpowiada na specyfikę działki albo na sposób, w jaki chcecie mieszkać.',
    body: [
      'Projekt indywidualny uwzględnia szczegółowe potrzeby mieszkańców, często trudną specyfikę działki, ukształtowanie terenu czy wymagające wytyczne konserwatorskie.',
      'Zaczynamy od rozmowy o tym, jak chcecie mieszkać, i od analizy działki. Potem powstaje koncepcja, którą dopracowujemy wspólnie, a na końcu pełna dokumentacja budowlana wraz z uzgodnieniami.',
      'Projektujemy również budynki usługowe i obiekty gospodarcze.',
    ],
    featured: true,
  },
  {
    slug: 'nadzor-budowy-kierownik-budowy',
    title: 'Nadzór budowy, kierownik budowy',
    short:
      'Kierowanie budową i nadzór inwestorski przy nowych inwestycjach, przebudowach i remontach.',
    icon: 'hardhat',
    lead: 'Prowadzimy budowę od wpisu do dziennika po odbiór, przy konstrukcjach murowanych i szkieletowych.',
    body: [
      'Zapewniamy kompleksowe kierowanie budową oraz nadzór inwestorski. Kierownik budowy monitoruje postępy prac, odbiera etapy i dba o przestrzeganie norm oraz przepisów.',
      'Specjalizujemy się w nadzorowaniu inwestycji tradycyjnych murowanych, jak i drewnianych konstrukcji szkieletowych. Wspieramy zarówno nowe inwestycje, jak i modernizacje czy remonty.',
    ],
    featured: true,
  },
  {
    slug: 'swiadectwa-charakterystyki-energetycznej',
    title: 'Świadectwa charakterystyki energetycznej',
    short:
      'Certyfikaty dla mieszkań, domów i lokali użytkowych, także dla nieruchomości nietypowych.',
    icon: 'certificate',
    lead: 'Każdy budynek przeznaczony do sprzedaży, wynajmu lub oddania do użytkowania musi mieć ważne świadectwo.',
    body: [
      'Przygotowujemy certyfikaty energetyczne dla mieszkań, domów oraz lokali użytkowych. Realizujemy również świadectwa dla nieruchomości nietypowych.',
      'Świadectwo wykonuje specjalista wpisany pod numerem 22255 do wykazu osób uprawnionych, prowadzonego przez Ministerstwo Rozwoju i Technologii.',
    ],
    featured: true,
  },
  {
    slug: 'inwentaryzacje',
    title: 'Inwentaryzacje',
    short:
      'Dokumentacja techniczna aktualnego stanu obiektu, konieczna przy przebudowie i generalnym remoncie.',
    icon: 'ruler',
    featured: false,
  },
  {
    slug: 'kosztorysowanie',
    title: 'Kosztorysowanie',
    short:
      'Szczegółowy kosztorys robót budowlanych, niezbędny przy rozmowie z bankiem i z wykonawcami.',
    icon: 'calculator',
    featured: false,
  },
  {
    slug: 'przeglady-techniczne',
    title: 'Przeglądy techniczne',
    short:
      'Okresowe kontrole stanu technicznego obiektów wymagane przepisami, z propozycją rozwiązań naprawczych.',
    icon: 'clipboard',
    featured: false,
  },
  {
    slug: 'projekty-rozbiorki',
    title: 'Projekty rozbiórki',
    short: 'Dokumentacja rozbiórki budynków i obiektów gospodarczych wraz ze zgłoszeniem.',
    icon: 'excavator',
    featured: false,
  },
  {
    slug: 'zmiany-sposobu-uzytkowania',
    title: 'Zmiany sposobu użytkowania',
    short: 'Formalności i dokumentacja przy zmianie funkcji budynku lub jego części.',
    icon: 'swap',
    featured: false,
  },
];

export type City = {
  slug: string;
  name: string;
  locative: string;
  county: string;
  title: string;
  metaDescription: string;
};

/* Podstrony miejskie z planu lokalnego SEO. Zaczynamy od dwóch - kolejne
   dodajemy dopiero wtedy, gdy są z nich realizacje i zdjęcia. */
export const CITIES: City[] = [
  {
    slug: 'biuro-projektowe-zgorzelec',
    name: 'Zgorzelec',
    locative: 'Zgorzelcu',
    county: 'zgorzelecki',
    title: 'Biuro projektowe Zgorzelec: projekty domów, adaptacje, kierownik budowy',
    metaDescription:
      'Adaptacje projektów, projekty indywidualne i kierownik budowy w Zgorzelcu i powiecie zgorzeleckim. Dojazd na działkę, sprawy w Starostwie Powiatowym w Zgorzelcu.',
  },
  {
    slug: 'biuro-projektowe-boleslawiec',
    name: 'Bolesławiec',
    locative: 'Bolesławcu',
    county: 'bolesławiecki',
    title: 'Biuro projektowe Bolesławiec: projekty domów, adaptacje, kierownik budowy',
    metaDescription:
      'Adaptacje projektów gotowych, projekty indywidualne i nadzór budowy w Bolesławcu i powiecie bolesławieckim. Dojazd na działkę i formalności w miejscowych urzędach.',
  },
];

export const AREA_COUNTIES = [
  'bolesławiecki',
  'lubański',
  'zgorzelecki',
  'lwówecki',
  'legnicki',
] as const;
