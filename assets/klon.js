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
/* Animowane rysunki na zdjęciach sekcji                               */
/* ------------------------------------------------------------------ */
(() => {
  const nakladki = [...document.querySelectorAll('.szkic-nakladka')];
  if (!nakladki.length) return;

  // Przy ograniczeniu ruchu nakładki nie ma, od razu widać zdjęcie
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    nakladki.forEach((n) => n.remove());
    return;
  }

  /* Rysunek (do kilkuset KB) doczytuje się przy zbliżaniu do sekcji i trafia
     do strony jako SVG, żeby dało się animować jego kreski. Gdy się nie uda,
     nakładka znika i zostaje samo zdjęcie. */
  async function wczytaj(n) {
    try {
      const odpowiedz = await fetch(n.dataset.szkic);
      if (!odpowiedz.ok) throw new Error();
      const svg = new DOMParser().parseFromString(await odpowiedz.text(), 'image/svg+xml').documentElement;
      if (svg.nodeName.toLowerCase() !== 'svg') throw new Error();
      n.replaceChildren(document.importNode(svg, true));
      return true;
    } catch {
      n.remove();
      return false;
    }
  }

  /* ---------------------------------------------------------------- */
  /* Przejście do zdjęcia: kafelki 3D odwracane falą                    */
  /* ---------------------------------------------------------------- */

  /* Gotowy rysunek jest zapisywany jako obraz: klon SVG dostaje w stylach
     stan, w jakim kreski i ruchome części skończyły animację. Ten obraz
     (przednia ściana) i zdjęcie (tylna ściana) są tłem ścian sześcianów.
     Od razu z prawej na lewo przetacza się fala: tam, gdzie dociera,
     rysunek dzieli się na sześciany z obrysem krawędzi, które odsuwają się
     od siebie i obracają wokół pionowej osi (widać ich boczne ściany), a na
     ich przeciwnej stronie jest zdjęcie. Przed falą rysunek jest jeszcze
     w całości. Na końcu obrys znika, szczeliny się zamykają i sześciany
     scalają się w jedno zdjęcie. */
  const KATALOG_SKRYPTU = document.currentScript?.src || location.href;
  const WLASCIWOSCI = [
    'transform', 'transform-origin', 'transform-box', 'opacity', 'visibility',
    'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'fill-opacity', 'stroke-width',
  ];
  const KOSTEK = 150; // przybliżona liczba sześcianów na jednym zdjęciu
  const FALA = 1100; // ms: przejście fali od prawej do lewej krawędzi
  const SKOS = 180; // ms: opóźnienie fali od góry do dołu (lekko ukośne czoło)
  const OBROT = 750; // ms: odwrócenie jednego kafelka
  const POSTOJ = 250; // ms: odwrócone kafelki ze szczelinami
  const SCALANIE = 550; // ms: szczeliny się zamykają
  const SZCZELINA = 0.86; // skala sześcianu po poszatkowaniu

  // Napisy na rysunku (podpisy miast) w obrazie nie widzą czcionek strony,
  // więc czcionka Jost jest dołączana do rysunku
  let czcionkaJost;
  function osadzonaCzcionka() {
    czcionkaJost ??= Promise.all(
      ['jost-latin-400-normal.woff2', 'jost-latin-ext-400-normal.woff2'].map(async (plik) => {
        const r = await fetch(new URL('fonts/' + plik, KATALOG_SKRYPTU));
        if (!r.ok) return '';
        const dane = await new Promise((ok) => {
          const czytnik = new FileReader();
          czytnik.onload = () => ok(czytnik.result);
          r.blob().then((b) => czytnik.readAsDataURL(b));
        });
        return `@font-face{font-family:'Jost';font-weight:400;src:url(${dane}) format('woff2');}`;
      })
    )
      .then((reguly) => reguly.join(''))
      .catch(() => '');
    return czcionkaJost;
  }

  async function obrazRysunku(n) {
    const svg = n.querySelector('svg');
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    const kopia = svg.cloneNode(true);
    const zywe = [svg, ...svg.querySelectorAll('*')];
    const kopie = [kopia, ...kopia.querySelectorAll('*')];
    zywe.forEach((el, i) => {
      if (!(el instanceof SVGGraphicsElement) && el !== svg) return;
      const cs = getComputedStyle(el);
      const styl = WLASCIWOSCI.map((w) => `${w}:${cs.getPropertyValue(w)}`).join(';');
      kopie[i].setAttribute('style', styl + ';animation:none');
    });
    kopia.setAttribute('width', r.width);
    kopia.setAttribute('height', r.height);
    if (kopia.querySelector('text')) {
      const styl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      styl.textContent = await osadzonaCzcionka();
      kopia.prepend(styl);
    }
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(kopia)], { type: 'image/svg+xml' })
    );
    const obraz = new Image();
    obraz.src = url;
    await obraz.decode();
    const n0 = n.getBoundingClientRect();
    return { url, obraz, x: r.left - n0.left, y: r.top - n0.top, w: r.width, h: r.height };
  }

  // Położenie zdjęcia (object-fit: cover albo contain) względem nakładki
  function ulozenieZdjecia(n, img) {
    const r = img.getBoundingClientRect();
    const n0 = n.getBoundingClientRect();
    const skala = (getComputedStyle(img).objectFit === 'contain' ? Math.min : Math.max)(
      r.width / img.naturalWidth,
      r.height / img.naturalHeight
    );
    const w = img.naturalWidth * skala;
    const h = img.naturalHeight * skala;
    return {
      x: r.left - n0.left + (r.width - w) / 2,
      y: r.top - n0.top + (r.height - h) / 2,
      w,
      h,
    };
  }

  async function przygotujRozpad(n) {
    const img = n.parentElement.querySelector('img');
    if (!img || !img.complete || !img.naturalWidth || !Element.prototype.animate) return null;
    const rysunek = await obrazRysunku(n);
    if (!rysunek) return null;
    const zdjecie = ulozenieZdjecia(n, img);
    const W = n.offsetWidth;
    const H = n.offsetHeight;
    const bok = Math.max(14, Math.sqrt((W * H) / KOSTEK));
    const kolumny = Math.ceil(W / bok);
    const wiersze = Math.ceil(H / bok);
    const tloStrony = getComputedStyle(document.body).backgroundColor;

    const warstwa = document.createElement('div');
    warstwa.className = 'rozpad-kostki';
    warstwa.setAttribute('aria-hidden', 'true');
    Object.assign(warstwa.style, {
      left: n.offsetLeft + 'px',
      top: n.offsetTop + 'px',
      width: W + 'px',
      height: H + 'px',
    });
    const tlo = document.createElement('div');
    tlo.className = 'rozpad-kostki__tlo';
    // Wspólna scena 3D: sześciany zasłaniają się nawzajem zgodnie z głębią
    const scena = document.createElement('div');
    scena.className = 'rozpad-kostki__scena';
    warstwa.append(tlo, scena);

    const przod = `url("${rysunek.url}")`;
    const tyl = `url("${img.currentSrc || img.src}")`;
    const d = bok; // głębokość sześcianu
    const sciana = (klasa, styl) => {
      const e = document.createElement('div');
      e.className = 'rozpad-kostki__sciana ' + klasa;
      Object.assign(e.style, styl);
      return e;
    };
    const kostki = [];
    for (let w = 0; w < wiersze; w++) {
      for (let k = 0; k < kolumny; k++) {
        const x = k * bok;
        const y = w * bok;
        // Sześciany zachodzą na siebie o ułamek piksela, żeby po scaleniu nie było szczelin
        const kw = Math.min(bok, W - x) + 0.6;
        const kh = Math.min(bok, H - y) + 0.6;
        const kostka = document.createElement('div');
        kostka.className = 'rozpad-kostki__kostka';
        Object.assign(kostka.style, {
          left: x + 'px',
          top: y + 'px',
          width: kw + 'px',
          height: kh + 'px',
        });
        kostka.append(
          sciana('rozpad-kostki__sciana--przod', {
            inset: '0',
            transform: `translateZ(${d / 2}px)`,
            background: `${przod} ${rysunek.x - x}px ${rysunek.y - y}px / ${rysunek.w}px ${rysunek.h}px no-repeat, #fff`,
          }),
          // Tył jest obrócony o 180°, a sześcian na końcu też, więc zdjęcie wraca nieodbite
          sciana('rozpad-kostki__sciana--tyl', {
            inset: '0',
            transform: `rotateY(180deg) translateZ(${d / 2}px)`,
            background: `${tyl} ${zdjecie.x - x}px ${zdjecie.y - y}px / ${zdjecie.w}px ${zdjecie.h}px no-repeat, ${tloStrony}`,
          }),
          ...[90, -90].map((kat) =>
            sciana('rozpad-kostki__sciana--bok', {
              left: (kw - d) / 2 + 'px',
              top: '0',
              width: d + 'px',
              height: kh + 'px',
              transform: `rotateY(${kat}deg) translateZ(${kw / 2}px)`,
            })
          ),
          ...[90, -90].map((kat) =>
            sciana('rozpad-kostki__sciana--pozioma', {
              left: '0',
              top: (kh - d) / 2 + 'px',
              width: kw + 'px',
              height: d + 'px',
              transform: `rotateX(${kat}deg) translateZ(${kh / 2}px)`,
            })
          )
        );
        scena.append(kostka);
        kostki.push({ kostka, k: (k + 0.5) / kolumny, w: (w + 0.5) / wiersze });
      }
    }
    return { warstwa, tlo, kostki, rysunek, d };
  }

  function rozpad(n, p) {
    const { warstwa, tlo, kostki, d } = p;
    n.after(warstwa);
    n.classList.add('rozpad');
    const calosc = FALA + SKOS + OBROT + POSTOJ + SCALANIE;
    const ulamek = (ms) => ms / calosc;
    // Sześcian jest cofnięty o pół głębokości, więc jego przednia (a na końcu
    // tylna) ściana leży dokładnie w płaszczyźnie zdjęcia, a obraca się
    // wokół własnego środka
    const uklad = (z, kat, skala) =>
      `translateZ(${z - d / 2}px) rotateY(${kat}deg) scale3d(${skala},${skala},${skala})`;
    const animacje = kostki.map(({ kostka, k, w }) => {
      // Fala idzie z prawej na lewo: prawa kolumna obraca się pierwsza.
      // Dopiero gdy fala dotrze do sześcianu, pojawia się jego obrys,
      // a sam sześcian odrywa się od sąsiadów, obracając się.
      const start = (1 - k) * FALA + w * SKOS;
      kostka._obrys = setTimeout(() => kostka.classList.add('z-obrysem'), start);
      const unies = d * (0.5 + Math.random() * 0.3);
      return kostka.animate(
        [
          { offset: 0, transform: uklad(0, 0, 1) },
          { offset: ulamek(start), transform: uklad(0, 0, 1), easing: 'cubic-bezier(.45,0,.55,1)' },
          // Prawa ściana obraca się ku widzowi, sześcian przetacza się w lewo
          { offset: ulamek(start + OBROT / 2), transform: uklad(unies, -90, SZCZELINA), easing: 'cubic-bezier(.45,0,.55,1)' },
          { offset: ulamek(start + OBROT), transform: uklad(0, -180, SZCZELINA) },
          { offset: ulamek(calosc - SCALANIE), transform: uklad(0, -180, SZCZELINA), easing: 'cubic-bezier(.4,0,.2,1)' },
          { offset: 1, transform: uklad(0, -180, 1) },
        ],
        { duration: calosc, fill: 'both' }
      );
    });
    // Obrys znika przed scaleniem
    setTimeout(() => {
      for (const { kostka } of kostki) {
        clearTimeout(kostka._obrys);
        kostka.classList.remove('z-obrysem');
      }
    }, calosc - SCALANIE);
    // Tło szczelin (ciemniejsze, żeby było widać głębię) jest pod sześcianami
    // od początku, ale widać je dopiero tam, gdzie fala je rozsunęła.
    // Przy scalaniu znika pod domkniętymi sześcianami.
    tlo.animate(
      [
        { backgroundColor: '#d3d9db', opacity: 1 },
        { backgroundColor: '#d3d9db', opacity: 1, offset: ulamek(calosc - SCALANIE) },
        { backgroundColor: '#d3d9db', opacity: 0 },
      ],
      { duration: calosc, fill: 'forwards' }
    );
    return Promise.all(animacje.map((a) => a.finished));
  }

  function sprzatnij(n) {
    clearTimeout(n._przygotowanie);
    clearTimeout(n._przejscie);
    n._proba = (n._proba || 0) + 1;
    if (n._rozpad) {
      n._rozpad.warstwa.remove();
      URL.revokeObjectURL(n._rozpad.rysunek.url);
      n._rozpad = null;
    }
    n.classList.remove('rysuj', 'rozpad', 'odslon', 'odkryta');
  }

  /* Rysunek kończy się po (--koniec - 1 s) / --tempo, czyli szybciej niż
     dawniej. Gotowy rysunek stoi potem przez połowę czasu, jaki dawniej
     mijał od końca rysowania do startu obrotów (do dawnego --koniec plus
     szatkowanie 0,45 s), i rusza fala sześcianów. Sześciany są
     przygotowywane w tym czasie. */
  function zaplanujPrzejscie(n) {
    const cs = getComputedStyle(n);
    const koniec = parseFloat(cs.getPropertyValue('--koniec')) || 7;
    const tempo = parseFloat(cs.getPropertyValue('--tempo')) || 1;
    const rysowanie = (Math.max(0, koniec - 1) / tempo) * 1000;
    const proba = n._proba;
    let przygotowane = null;
    n._przygotowanie = setTimeout(() => {
      przygotowane = przygotujRozpad(n).catch(() => null);
    }, rysowanie + 100);
    n._przejscie = setTimeout(async () => {
      const p = await przygotowane;
      if (proba !== n._proba) {
        if (p) URL.revokeObjectURL(p.rysunek.url);
        return;
      }
      if (!p) {
        n.classList.add('odslon');
        return;
      }
      n._rozpad = p;
      await rozpad(n, p).catch(() => {});
      if (proba !== n._proba) return;
      n.classList.add('odkryta');
      p.warstwa.remove();
      URL.revokeObjectURL(p.rysunek.url);
      n._rozpad = null;
    }, rysowanie + Math.max(400, (koniec * 1000 + 450 - rysowanie) / 2));
  }

  // Ponowne dodanie klasy po wymuszonym przeliczeniu układu startuje animację od zera
  function start(n) {
    sprzatnij(n);
    void n.offsetWidth;
    n.classList.add('rysuj');
    zaplanujPrzejscie(n);
  }

  function zatrzymaj(n) {
    sprzatnij(n);
  }

  const naglowek = document.querySelector('.naglowek-klon');
  const gotowe = new Set();

  /* Animacja rusza dopiero wtedy, gdy całe pole jest widoczne (pod
     przyklejonym nagłówkiem, w granicach ekranu), a zeruje się, gdy pole
     całkiem zniknie z ekranu. Pole wyższe niż widoczny obszar startuje,
     gdy go wypełnia. Dzięki temu kawałek pola widoczny od razu po wejściu
     na stronę (np. na telefonie) nie uruchamia animacji. */
  function sprawdz() {
    const gora = naglowek ? Math.max(0, naglowek.getBoundingClientRect().bottom) : 0;
    const dol = window.innerHeight;
    for (const n of gotowe) {
      const r = n.getBoundingClientRect();
      const cala =
        (r.top >= gora - 2 && r.bottom <= dol + 2) ||
        (r.height > dol - gora && r.top <= gora + 2 && r.bottom >= dol - 2);
      const poza = r.bottom <= gora || r.top >= dol;
      if (cala && n.dataset.stan !== 'gra') {
        n.dataset.stan = 'gra';
        start(n);
      } else if (poza && n.dataset.stan === 'gra') {
        n.dataset.stan = '';
        zatrzymaj(n);
      }
    }
  }

  let zaplanowane = false;
  const planuj = () => {
    if (zaplanowane) return;
    zaplanowane = true;
    requestAnimationFrame(() => {
      zaplanowane = false;
      sprawdz();
    });
  };
  window.addEventListener('scroll', planuj, { passive: true });
  window.addEventListener('resize', planuj);

  const ladowanie = new IntersectionObserver(
    (wpisy) => {
      for (const wpis of wpisy) {
        if (!wpis.isIntersecting) continue;
        ladowanie.unobserve(wpis.target);
        wczytaj(wpis.target).then((ok) => {
          if (ok) {
            gotowe.add(wpis.target);
            sprawdz();
          }
        });
      }
    },
    { rootMargin: '600px 0px' }
  );
  nakladki.forEach((n) => ladowanie.observe(n));

  /* Wybór sekcji w menu: animacja od nowa. Pole jest zerowane od razu,
     a rusza, gdy po przewinięciu znajdzie się w całości na ekranie (albo
     natychmiast, jeśli już tam jest). */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="#"]');
    if (!link || link.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;
    const n = document.getElementById(decodeURIComponent(link.hash.slice(1)))?.querySelector('.szkic-nakladka');
    if (!n || !gotowe.has(n)) return;
    n.dataset.stan = '';
    zatrzymaj(n);
    planuj();
  });
})();
