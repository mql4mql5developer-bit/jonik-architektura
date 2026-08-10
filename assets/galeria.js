/*
  Powiększanie zdjęć w galeriach realizacji.

  Wykorzystuje natywny element <dialog>, który sam pilnuje fokusu i zamyka
  się klawiszem Escape. Blokadę przewijania zdejmujemy jednak ręcznie w
  każdym miejscu zamykającym podgląd, bo zdarzenie "close" nie odpala się
  we wszystkich przeglądarkach, a wtedy strona zostaje nieprzewijalna.
*/
(() => {
  const kafle = Array.from(document.querySelectorAll('[data-podglad]'));
  if (!kafle.length) return;

  const zdjecia = kafle.map((k) => {
    const img = k.querySelector('img');
    return { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '' };
  });

  const okno = document.createElement('dialog');
  okno.className = 'podglad';
  okno.setAttribute('aria-label', 'Podgląd zdjęcia');
  okno.innerHTML = `
    <div class="podglad__ramka">
      <div class="podglad__pasek">
        <span data-licznik></span>
        <button type="button" data-zamknij>Zamknij</button>
      </div>
      <div class="podglad__scena">
        <button type="button" class="podglad__poprzednie" data-poprzednie aria-label="Poprzednie zdjęcie">&#8249;</button>
        <img alt="" data-obraz />
        <button type="button" class="podglad__nastepne" data-nastepne aria-label="Następne zdjęcie">&#8250;</button>
      </div>
    </div>`;
  document.body.appendChild(okno);

  const obraz = okno.querySelector('[data-obraz]');
  const licznik = okno.querySelector('[data-licznik]');
  let biezacy = 0;

  function pokaz(nr) {
    biezacy = (nr + zdjecia.length) % zdjecia.length;
    obraz.src = zdjecia[biezacy].src;
    obraz.alt = zdjecia[biezacy].alt;
    licznik.textContent = `${biezacy + 1} / ${zdjecia.length}`;
  }

  function zablokuj() {
    document.body.style.overflow = 'hidden';
  }

  function odblokuj() {
    document.body.style.overflow = '';
  }

  function zamknij() {
    okno.close();
    odblokuj();
  }

  kafle.forEach((kafel, i) => {
    kafel.addEventListener('click', () => {
      pokaz(i);
      okno.showModal();
      zablokuj();
    });
  });

  okno.querySelector('[data-zamknij]').addEventListener('click', zamknij);
  okno.querySelector('[data-poprzednie]').addEventListener('click', () => pokaz(biezacy - 1));
  okno.querySelector('[data-nastepne]').addEventListener('click', () => pokaz(biezacy + 1));

  // Kliknięcie w tło zamyka, kliknięcie w zdjęcie nie.
  okno.addEventListener('click', (e) => {
    if (e.target === okno) zamknij();
  });

  okno.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') pokaz(biezacy + 1);
    if (e.key === 'ArrowLeft') pokaz(biezacy - 1);
    if (e.key === 'Escape') odblokuj();
  });

  okno.addEventListener('close', odblokuj);
})();
