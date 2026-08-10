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

  przycisk.addEventListener('click', () => {
    const otwarte = !panel.hidden;
    panel.hidden = otwarte;
    przycisk.setAttribute('aria-expanded', String(!otwarte));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      panel.hidden = true;
      przycisk.setAttribute('aria-expanded', 'false');
      przycisk.focus();
    }
  });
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
