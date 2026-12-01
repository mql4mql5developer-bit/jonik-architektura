/*
  Edycja tekstów na stronach: odnajdywanie i podmiana elementów oznaczonych
  atrybutem data-tekst="t…" (oznacza je narzedzia/oznacz-teksty.mjs).

  Panel podmienia wyłącznie wnętrze wskazanego elementu, bezpośrednio
  w tekście pliku, bez przepuszczania całej strony przez parser. Dzięki
  temu reszta pliku zostaje bajt w bajt taka sama, a niezmienione akapity
  zachowują swoje formatowanie.

  Moduł nie używa DOM-u, więc działa i w przeglądarce, i w Node (testy).
*/

/* Strony z edytowalną treścią, w kolejności z panelu. Z tej listy
   korzysta też narzedzia/oznacz-teksty.mjs. */
export const STRONY_Z_TEKSTAMI = [
  ['index.html', 'Strona główna'],
  ['wybrane-miasta/index.html', 'Wybrane miasta'],
  ['wybrane-miasta/biuro-projektowe-boleslawiec/index.html', 'Podstrona: Bolesławiec'],
  ['wybrane-miasta/biuro-projektowe-zgorzelec/index.html', 'Podstrona: Zgorzelec'],
  ['wybrane-miasta/biuro-projektowe-luban/index.html', 'Podstrona: Lubań'],
  ['wybrane-miasta/biuro-projektowe-lwowek-slaski/index.html', 'Podstrona: Lwówek Śląski'],
];

export function escTekst(tekst) {
  return String(tekst ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escAtrybut(tekst) {
  return escTekst(tekst).replace(/"/g, '&quot;');
}

/**
  Położenie wnętrza elementu z data-tekst="klucz" w tekście pliku.
  Zwraca { znacznik, od, do } albo null. Uwzględnia zagnieżdżenie
  elementów tego samego rodzaju (np. lista w punkcie listy).
*/
export function znajdzElement(html, klucz) {
  const otwarcie = new RegExp(`<([a-zA-Z][a-zA-Z0-9]*)\\b[^>]*\\bdata-tekst="${klucz}"[^>]*>`);
  const m = otwarcie.exec(html);
  if (!m) return null;
  const znacznik = m[1].toLowerCase();
  const od = m.index + m[0].length;

  const wzor = new RegExp(`<(/?)${znacznik}\\b[^>]*>`, 'gi');
  wzor.lastIndex = od;
  let glebokosc = 1;
  let n;
  while ((n = wzor.exec(html))) {
    glebokosc += n[1] ? -1 : 1;
    if (glebokosc === 0) return { znacznik, od, do: n.index };
  }
  return null;
}

/** Podmiana wnętrza elementu z data-tekst="klucz". */
export function podmienTekst(html, klucz, wnetrze) {
  const el = znajdzElement(html, klucz);
  if (!el) throw new Error(`Nie znaleziono tekstu ${klucz} w pliku. Odśwież panel.`);
  return html.slice(0, el.od) + wnetrze + html.slice(el.do);
}

/** Nagłówek sekcji: wyróżniony początek w <b>, reszta zwykłym tekstem. */
export function zbudujNaglowek(akcent, reszta) {
  const a = String(akcent ?? '').trim();
  const r = String(reszta ?? '').trim();
  if (!a) return escTekst(r);
  return r ? `<b>${escTekst(a)}</b> ${escTekst(r)}` : `<b>${escTekst(a)}</b>`;
}

/**
  Aktualizacja danych FAQ dla Google (JSON-LD typu FAQPage) według pytań
  i odpowiedzi widocznych na stronie. `pytania` to lista
  { pytanie, odpowiedz } w kolejności ze strony. Pytania w danych muszą
  odpowiadać tym na stronie, inaczej Google może uznać je za niezgodne.
  Gdy strona nie ma FAQ albo liczba pytań się nie zgadza, plik zostaje bez zmian.
*/
export function aktualizujFaq(html, pytania) {
  const wzor = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g;
  return html.replace(wzor, (calosc, start, tresc, koniec) => {
    let dane;
    try {
      dane = JSON.parse(tresc);
    } catch {
      return calosc;
    }
    if (dane?.['@type'] !== 'FAQPage' || !Array.isArray(dane.mainEntity)) return calosc;
    if (dane.mainEntity.length !== pytania.length) return calosc;

    let zmiana = false;
    dane.mainEntity.forEach((q, i) => {
      const { pytanie, odpowiedz } = pytania[i];
      if (q.name !== pytanie || q.acceptedAnswer?.text !== odpowiedz) {
        q.name = pytanie;
        q.acceptedAnswer = { ...(q.acceptedAnswer ?? { '@type': 'Answer' }), text: odpowiedz };
        zmiana = true;
      }
    });
    if (!zmiana) return calosc;

    // To samo wcięcie co w plikach źródłowych: blok JSON o 6 spacji, </script> o 4
    // „<” zapisujemy jako \u003c: tekst „</script>” w odpowiedzi nie może
    // zamknąć bloku danych przed czasem i zepsuć strony
    const json = JSON.stringify(dane, null, 2)
      .replace(/</g, '\\u003c')
      .split('\n')
      .map((w) => `      ${w}`)
      .join('\n');
    return `${start}\n${json}\n    ${koniec}`;
  });
}
