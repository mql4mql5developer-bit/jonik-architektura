/*
  Dwie drobne rzeczy: menu na telefonie i delikatne odsłanianie sekcji.
  Strona działa w pełni bez tego pliku, skrypt tylko dokłada wygodę.
*/
document.documentElement.classList.add('js');

/* Menu mobilne */
(() => {
  const przycisk = document.querySelector('[data-menu]');
  const panel = document.getElementById('menu-mobilne');
  if (!przycisk || !panel) return;

  const ustaw = (otwarte) => {
    panel.hidden = !otwarte;
    przycisk.setAttribute('aria-expanded', String(otwarte));
    przycisk.setAttribute('aria-label', otwarte ? 'Zamknij menu' : 'Otwórz menu');
  };

  przycisk.addEventListener('click', () => ustaw(panel.hidden));

  // Rozwijana Nasza Oferta
  panel.querySelectorAll('[data-rozwin]').forEach((rozwin) => {
    const lista = document.getElementById(rozwin.getAttribute('aria-controls'));
    if (!lista) return;
    rozwin.addEventListener('click', () => {
      const otwarta = rozwin.getAttribute('aria-expanded') === 'true';
      rozwin.setAttribute('aria-expanded', String(!otwarta));
      lista.hidden = otwarta;
    });
  });

  // Po wyborze pozycji menu chowa się, żeby nie zasłaniać sekcji
  panel.addEventListener('click', (e) => {
    if (e.target.closest('a')) ustaw(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      ustaw(false);
      przycisk.focus();
    }
  });

  // Po poszerzeniu okna do wersji desktopowej panel nie może zostać otwarty
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) ustaw(false);
  });
})();

/* Przyklejony nagłówek: wysokość do panelu menu, cień i zwinięcie po przewinięciu */
(() => {
  const naglowek = document.querySelector('.naglowek-klon');
  const pas = naglowek?.querySelector('.naglowek-klon__pas');
  if (!naglowek || !pas) return;

  const zmierz = () => {
    document.documentElement.style.setProperty('--wys-naglowka', `${Math.ceil(pas.getBoundingClientRect().height)}px`);
  };
  zmierz();
  if ('ResizeObserver' in window) new ResizeObserver(zmierz).observe(pas);
  else window.addEventListener('resize', zmierz);

  // Zwinięcie dopiero po 70px: wtedy margines, który zastępuje ubytek
  // wysokości nagłówka (najwyżej ok. 60px), jest już schowany pod nim
  // i nad treścią nie pokazuje się pusty pas.
  const stan = () => {
    const y = window.scrollY;
    naglowek.classList.toggle('przewiniety', y > 4);
    naglowek.classList.toggle('zwiniety', y > 70);
  };
  stan();
  window.addEventListener('scroll', stan, { passive: true });
})();

/* Odsłanianie sekcji. IntersectionObserver zamiast nasłuchu na zdarzeniu
   scroll, żeby nie wykonywać pracy przy każdej klatce przewijania. */
(() => {
  const elementy = Array.from(document.querySelectorAll('.odslon'));
  if (!elementy.length) return;

  const bezRuchu = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (bezRuchu || !('IntersectionObserver' in window)) {
    elementy.forEach((el) => el.classList.add('widoczny'));
    return;
  }

  const obserwator = new IntersectionObserver(
    (wpisy) => {
      for (const wpis of wpisy) {
        if (!wpis.isIntersecting) continue;
        wpis.target.classList.add('widoczny');
        obserwator.unobserve(wpis.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.1 }
  );

  elementy.forEach((el) => obserwator.observe(el));
})();

/* Informacja o ciasteczkach, ta sama treść co na oryginale.
   Pasek pokazuje się przy pierwszej wizycie. Po kliknięciu ZGODA albo
   krzyżyka znika i nie wraca, a wybór zapamiętuje przeglądarka. */
(() => {
  const KLUCZ = 'jonik-ciasteczka';
  try {
    if (localStorage.getItem(KLUCZ)) return;
  } catch (e) {
    /* Bez dostępu do pamięci przeglądarki pasek pokaże się przy każdej wizycie */
  }

  // Ścieżka do polityki liczona od adresu tego pliku, więc działa z każdej podstrony
  const skrypt = document.currentScript;
  const polityka = skrypt
    ? new URL('../polityka-prywatnosci/', skrypt.src).href
    : '/polityka-prywatnosci/';

  const pasek = document.createElement('div');
  pasek.className = 'ciasteczka';
  pasek.setAttribute('role', 'region');
  pasek.setAttribute('aria-label', 'Informacja o plikach cookie');
  pasek.innerHTML = `
    <div class="ciasteczka__tresc">
      <p class="ciasteczka__tekst">Ta strona korzysta z ciasteczek aby świadczyć usługi na najwyższym poziomie. Dalsze korzystanie ze strony oznacza, że zgadzasz się na ich użycie.</p>
      <div class="ciasteczka__przyciski">
        <button type="button" class="ciasteczka__przycisk" data-zgoda>Zgoda</button>
        <a class="ciasteczka__przycisk" href="${polityka}">Polityka prywatności</a>
      </div>
    </div>
    <button type="button" class="ciasteczka__zamknij" data-zamknij aria-label="Zamknij informację o ciasteczkach">&times;</button>`;

  const zamknij = () => {
    try {
      localStorage.setItem(KLUCZ, String(Date.now()));
    } catch (e) {
      /* nic: pasek i tak znika do końca tej wizyty */
    }
    pasek.remove();
  };

  pasek.querySelector('[data-zgoda]').addEventListener('click', zamknij);
  pasek.querySelector('[data-zamknij]').addEventListener('click', zamknij);
  document.body.appendChild(pasek);
})();
