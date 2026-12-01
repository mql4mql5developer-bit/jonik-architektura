/*
  Elementy strony głównej klonu: pokaz slajdów w nagłówku i obsługa
  formularza kontaktowego. Strona działa bez tego pliku, tyle że hero
  pokazuje wtedy pierwsze zdjęcie, a formularz kieruje na telefon.
*/

/* ------------------------------------------------------------------ */
/* Pokaz slajdów w hero                                                */
/* ------------------------------------------------------------------ */
(() => {
  const slajdy = Array.from(document.querySelectorAll('.hero__slajd'));
  if (slajdy.length < 2) return;

  // Przy systemowej preferencji ograniczonego ruchu zostaje jedno zdjęcie.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const CZAS = 3000; // wartość z oryginału
  let biezacy = 0;

  setInterval(() => {
    slajdy[biezacy].classList.remove('aktywny');
    biezacy = (biezacy + 1) % slajdy.length;
    const nastepny = slajdy[biezacy];
    // Restart animacji najazdu przy każdym pokazaniu slajdu
    nastepny.style.animation = 'none';
    void nastepny.offsetWidth;
    nastepny.style.animation = '';
    nastepny.classList.add('aktywny');
  }, CZAS);
})();

/* ------------------------------------------------------------------ */
/* Formularz kontaktowy                                                */
/* ------------------------------------------------------------------ */
(() => {
  const form = document.querySelector('[data-formularz]');
  if (!form) return;

  /* Oryginał używa formularza Elementora, który wymaga WordPressa.
     Klon jest stroną statyczną, więc wysyłka idzie przez usługę web3forms.
     Wklej tu klucz dostępu z web3forms.com, żeby formularz zaczął wysyłać
     wiadomości na skrzynkę. Dopóki jest pusty, formularz kieruje na telefon
     i e-mail zamiast udawać, że wysłał. */
  const KLUCZ_WEB3FORMS = '';

  const status = form.querySelector('[data-status]');
  const przycisk = form.querySelector('[data-wyslij]');

  const komunikaty = {
    imie: 'Podaj imię, żebyśmy wiedzieli, jak się zwracać.',
    email: 'Podaj poprawny adres e-mail, na który mamy odpisać.',
    wiadomosc: 'Napiszcie w dwóch zdaniach, czego dotyczy sprawa.',
    zgoda: 'Bez tej zgody nie możemy odpisać.',
  };

  function pokazBlad(nazwa, widoczny) {
    const node = form.querySelector(`[data-blad="${nazwa}"]`);
    const pole = form.elements.namedItem(nazwa);
    if (node) {
      node.hidden = !widoczny;
      node.textContent = widoczny ? komunikaty[nazwa] : '';
    }
    if (pole instanceof HTMLElement) pole.setAttribute('aria-invalid', String(widoczny));
  }

  form.addEventListener('submit', async (zdarzenie) => {
    zdarzenie.preventDefault();

    let poprawny = true;
    for (const nazwa of Object.keys(komunikaty)) {
      const pole = form.elements.namedItem(nazwa);
      if (!(pole instanceof HTMLInputElement) && !(pole instanceof HTMLTextAreaElement)) continue;
      const ok = pole.type === 'checkbox' ? pole.checked : pole.checkValidity();
      pokazBlad(nazwa, !ok);
      if (!ok) poprawny = false;
    }

    if (!poprawny) {
      status.textContent = 'Popraw zaznaczone pola.';
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    if (!KLUCZ_WEB3FORMS) {
      status.innerHTML =
        'Wysyłka nie jest jeszcze podpięta. Zadzwoń pod <a href="tel:+48510211524">510 211 524</a> ' +
        'albo napisz na <a href="mailto:jonik.architektura@gmail.com">jonik.architektura@gmail.com</a>.';
      return;
    }

    przycisk.disabled = true;
    status.textContent = 'Wysyłanie…';

    try {
      const dane = new FormData(form);
      dane.append('access_key', KLUCZ_WEB3FORMS);
      dane.append('subject', 'Zapytanie ze strony Jonik Architektura');

      const odpowiedz = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: dane,
      });
      if (!odpowiedz.ok) throw new Error(String(odpowiedz.status));

      form.reset();
      status.textContent = 'Dziękujemy. Odezwiemy się w ciągu jednego dnia roboczego.';
    } catch {
      status.innerHTML =
        'Nie udało się wysłać. Zadzwoń pod <a href="tel:+48510211524">510 211 524</a>.';
      przycisk.disabled = false;
    }
  });
})();

/* ------------------------------------------------------------------ */
/* Karuzela opinii                                                     */
/* ------------------------------------------------------------------ */
(() => {
  const karuzela = document.querySelector('[data-karuzela]');
  if (!karuzela) return;

  const tor = karuzela.querySelector('[data-tor]');
  const opinie = Array.from(tor.children);
  const kropki = karuzela.querySelector('[data-kropki]');
  if (opinie.length < 2) return;

  const ODSTEP = 5000; // co ile zmienia się opinia, jak w oryginale
  let biezaca = 0;
  let zegar = null;

  const bezRuchu = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Kropki nawigacyjne budujemy z kodu, żeby ich liczba zawsze zgadzała się
  // z liczbą opinii, także po dopisaniu kolejnej w HTML.
  opinie.forEach((_, i) => {
    const kropka = document.createElement('button');
    kropka.type = 'button';
    kropka.className = 'opinie-kropka';
    kropka.setAttribute('aria-label', `Opinia ${i + 1} z ${opinie.length}`);
    kropka.addEventListener('click', () => {
      pokaz(i);
      zrestartuj();
    });
    kropki.appendChild(kropka);
  });

  function pokaz(nr) {
    biezaca = (nr + opinie.length) % opinie.length;
    tor.style.transform = `translateX(-${biezaca * 100}%)`;

    opinie.forEach((op, i) => {
      // Opinie poza kadrem nie mają być czytane przez czytniki ekranu
      // ani łapać fokusu klawiaturą.
      op.setAttribute('aria-hidden', String(i !== biezaca));
    });

    Array.from(kropki.children).forEach((k, i) => {
      k.setAttribute('aria-current', String(i === biezaca));
    });
  }

  function zrestartuj() {
    clearInterval(zegar);
    if (bezRuchu.matches) return;
    zegar = setInterval(() => pokaz(biezaca + 1), ODSTEP);
  }

  karuzela.querySelector('[data-wstecz]').addEventListener('click', () => {
    pokaz(biezaca - 1);
    zrestartuj();
  });
  karuzela.querySelector('[data-dalej]').addEventListener('click', () => {
    pokaz(biezaca + 1);
    zrestartuj();
  });

  // Zatrzymanie, gdy użytkownik czyta: najechanie myszą albo fokus klawiatury
  karuzela.addEventListener('mouseenter', () => clearInterval(zegar));
  karuzela.addEventListener('mouseleave', zrestartuj);
  karuzela.addEventListener('focusin', () => clearInterval(zegar));
  karuzela.addEventListener('focusout', zrestartuj);

  bezRuchu.addEventListener('change', zrestartuj);

  pokaz(0);
  zrestartuj();
})();

/* ------------------------------------------------------------------ */
/* Rysunki z dokumentacji: doczytanie i rysowanie w polu widzenia      */
/* ------------------------------------------------------------------ */
(() => {
  const szkice = [...document.querySelectorAll('.szkic-planu')];
  if (!szkice.length) return;

  /* Rysunek (kilkaset KB) doczytuje się dopiero przy zbliżaniu do sekcji
     i trafia do strony jako SVG, żeby dało się animować jego elementy.
     Do tego czasu, a także przy błędzie, widać zwykły obrazek. */
  async function wczytaj(el) {
    const adres = el.dataset.szkic;
    if (!adres) return true;
    try {
      const odpowiedz = await fetch(adres);
      if (!odpowiedz.ok) return false;
      const dok = new DOMParser().parseFromString(await odpowiedz.text(), 'image/svg+xml');
      const svg = dok.documentElement;
      if (svg.nodeName.toLowerCase() !== 'svg') return false;
      el.replaceChildren(document.importNode(svg, true));
      return true;
    } catch {
      return false;
    }
  }

  if (!('IntersectionObserver' in window)) {
    szkice.forEach(async (el) => {
      if (await wczytaj(el)) el.classList.add('rysuj');
    });
    return;
  }

  const rysowanie = new IntersectionObserver(
    (wpisy) => {
      for (const wpis of wpisy) {
        if (!wpis.isIntersecting) continue;
        wpis.target.classList.add('rysuj');
        rysowanie.unobserve(wpis.target);
      }
    },
    { threshold: 0.5 }
  );

  const ladowanie = new IntersectionObserver(
    (wpisy) => {
      for (const wpis of wpisy) {
        if (!wpis.isIntersecting) continue;
        ladowanie.unobserve(wpis.target);
        wczytaj(wpis.target).then((ok) => {
          if (ok) rysowanie.observe(wpis.target);
        });
      }
    },
    { rootMargin: '600px 0px' }
  );

  szkice.forEach((el) => ladowanie.observe(el));
})();
