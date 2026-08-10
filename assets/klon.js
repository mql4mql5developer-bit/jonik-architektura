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
