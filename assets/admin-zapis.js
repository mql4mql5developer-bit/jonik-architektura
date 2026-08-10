/*
  Warstwa zapisu panelu administratora.

  Panel musi działać niezależnie od tego, gdzie stoi strona, dlatego ma dwa
  wymienne tryby o tym samym zestawie poleceń:

    GitHub  - zapisuje przez API GitHuba (gdy strona stoi na GitHub Pages).
              Administrator podaje token dostępu.
    Serwer  - zapisuje przez plik panel/api.php (gdy strona stoi na zwykłym
              hostingu z PHP, na przykład razem z WordPressem).
              Administrator podaje hasło.

  Reszta panelu nie wie, który tryb jest włączony. Woła te same metody:
  czytaj, zapiszTekst, zapiszObraz, usun, adresPodgladu.
*/

const KLUCZ_SESJI = 'jonik-panel-polaczenie';

/* ------------------------------------------------------------------ */
/* Tryb: GitHub                                                        */
/* ------------------------------------------------------------------ */

class ZapisGitHub {
  constructor(ustawienia) {
    this.wlasciciel = ustawienia.wlasciciel;
    this.repozytorium = ustawienia.repozytorium;
    this.galaz = ustawienia.galaz || 'main';
    this.token = ustawienia.token;
    this.nazwa = 'GitHub';
  }

  get baza() {
    return `/repos/${this.wlasciciel}/${this.repozytorium}`;
  }

  async wolaj(sciezka, opcje = {}) {
    let odpowiedz;
    try {
      odpowiedz = await fetch(`https://api.github.com${sciezka}`, {
        ...opcje,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${this.token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(opcje.body ? { 'Content-Type': 'application/json' } : {}),
          ...opcje.headers,
        },
      });
    } catch {
      // fetch rzuca sucho "Failed to fetch", nie mówiąc dlaczego.
      // Podpowiadamy realne przyczyny, zamiast przepisywać ten komunikat.
      throw new Error(bladPolaczenia('api.github.com'));
    }

    if (odpowiedz.status === 401) throw new Error('Token został odrzucony. Sprawdź, czy nie wygasł.');
    if (odpowiedz.status === 403) throw new Error('Brak uprawnień. Token musi mieć Contents: Read and write.');
    if (odpowiedz.status === 404) throw new Error('Nie znaleziono repozytorium lub pliku.');
    if (odpowiedz.status === 409) throw new Error('Plik zmienił się w międzyczasie. Odśwież panel i spróbuj ponownie.');
    if (!odpowiedz.ok) {
      const szczegol = await odpowiedz.json().catch(() => ({}));
      throw new Error(szczegol.message || `Błąd GitHuba (${odpowiedz.status}).`);
    }
    return odpowiedz;
  }

  async sprawdzDostep() {
    const repo = await (await this.wolaj(this.baza)).json();
    if (!repo.permissions?.push) {
      throw new Error('Ten token pozwala tylko czytać. Potrzebne jest uprawnienie do zapisu.');
    }
    return `${this.wlasciciel}/${this.repozytorium} (${this.galaz})`;
  }

  async czytaj(sciezka) {
    const dane = await (
      await this.wolaj(`${this.baza}/contents/${sciezka}?ref=${encodeURIComponent(this.galaz)}`)
    ).json();
    return { tresc: zDekodujBase64(dane.content), wersja: dane.sha };
  }

  async zapiszTekst(sciezka, tresc, komunikat, wersja) {
    return this.zapiszBase64(sciezka, doBase64(tresc), komunikat, wersja);
  }

  async zapiszBase64(sciezka, base64, komunikat, wersja) {
    const wynik = await (
      await this.wolaj(`${this.baza}/contents/${sciezka}`, {
        method: 'PUT',
        body: JSON.stringify({
          message: komunikat,
          content: base64,
          branch: this.galaz,
          ...(wersja ? { sha: wersja } : {}),
        }),
      })
    ).json();
    return { wersja: wynik.content.sha };
  }

  async usun(sciezka, komunikat) {
    let wersja;
    try {
      wersja = (await this.czytaj(sciezka)).wersja;
    } catch {
      return; // pliku i tak nie ma
    }
    await this.wolaj(`${this.baza}/contents/${sciezka}`, {
      method: 'DELETE',
      body: JSON.stringify({ message: komunikat, sha: wersja, branch: this.galaz }),
    });
  }

  adresPodgladu(sciezka) {
    return `https://raw.githubusercontent.com/${this.wlasciciel}/${this.repozytorium}/${this.galaz}/${sciezka}`;
  }

  get informacjaOPublikacji() {
    return 'Zmiany zapisują się jako commit. Strona przebuduje się w ciągu 1 do 3 minut.';
  }
}

/* ------------------------------------------------------------------ */
/* Tryb: serwer PHP                                                    */
/* ------------------------------------------------------------------ */

class ZapisSerwer {
  constructor(ustawienia) {
    this.adresApi = ustawienia.adresApi || '../panel/api.php';
    this.haslo = ustawienia.haslo;
    this.nazwa = 'Serwer';
  }

  async wolaj(polecenie, dane = {}) {
    let odpowiedz;
    try {
      odpowiedz = await fetch(this.adresApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ polecenie, haslo: this.haslo, ...dane }),
      });
    } catch {
      throw new Error(bladPolaczenia(this.adresApi));
    }

    if (odpowiedz.status === 401) throw new Error('Błędne hasło.');
    if (odpowiedz.status === 404) throw new Error(`Nie znaleziono pliku api.php pod adresem ${this.adresApi}.`);
    if (odpowiedz.status === 405) {
      throw new Error(
        'Serwer odrzucił zapytanie (405). Ten hosting nie uruchamia PHP. ' +
          'Tryb "Zwykły serwer" działa dopiero po przeniesieniu strony na hosting z PHP. ' +
          'Na GitHub Pages wybierz tryb "GitHub Pages".'
      );
    }

    let wynik;
    try {
      wynik = await odpowiedz.json();
    } catch {
      throw new Error(
        'Serwer odpowiedział czymś, co nie jest odpowiedzią panelu. ' +
          'Najczęstsza przyczyna: hosting nie uruchamia PHP i odesłał treść pliku api.php zamiast go wykonać.'
      );
    }

    if (!odpowiedz.ok || wynik.blad) throw new Error(wynik.blad || `Błąd serwera (${odpowiedz.status}).`);
    return wynik;
  }

  async sprawdzDostep() {
    const wynik = await this.wolaj('sprawdz');
    if (!wynik.zapisOk) {
      throw new Error('Hasło poprawne, ale serwer nie może zapisywać plików. Sprawdź uprawnienia katalogu.');
    }
    return `serwer: ${wynik.katalog}`;
  }

  async czytaj(sciezka) {
    const wynik = await this.wolaj('czytaj', { sciezka });
    return { tresc: zDekodujBase64(wynik.trescBase64), wersja: wynik.wersja };
  }

  async zapiszTekst(sciezka, tresc, komunikat, wersja) {
    return this.zapiszBase64(sciezka, doBase64(tresc), komunikat, wersja);
  }

  async zapiszBase64(sciezka, base64, _komunikat, wersja) {
    const wynik = await this.wolaj('zapisz', { sciezka, trescBase64: base64, wersja });
    return { wersja: wynik.wersja };
  }

  async usun(sciezka) {
    await this.wolaj('usun', { sciezka });
  }

  adresPodgladu(sciezka) {
    // Panel leży w /admin/, więc do korzenia serwisu cofamy się o jeden poziom.
    return `../${sciezka}`;
  }

  get informacjaOPublikacji() {
    return 'Zmiany zapisują się od razu na serwerze. Odśwież stronę, żeby je zobaczyć.';
  }
}

/* ------------------------------------------------------------------ */
/* Pomocnicze                                                          */
/* ------------------------------------------------------------------ */

/*
  Przeglądarka zgłasza każdy nieudany fetch tak samo: "Failed to fetch",
  bez podania powodu (blokada rozszerzenia, brak sieci, otwarcie pliku
  z dysku zamiast z serwera). Zamiast przepisywać ten komunikat, panel
  wypisuje listę rzeczy, które warto sprawdzić.
*/
function bladPolaczenia(cel) {
  const zDysku = location.protocol === 'file:';
  const powody = [
    zDysku
      ? 'Panel został otwarty jako plik z dysku. Musi działać przez serwer, czyli spod adresu http lub https.'
      : null,
    `Połączenie z ${cel} zostało zablokowane. Sprawdź rozszerzenia przeglądarki blokujące reklamy i skrypty, a także zaporę lub sieć firmową.`,
    'Sprawdź, czy masz połączenie z internetem.',
  ].filter(Boolean);

  return `Nie udało się połączyć. ${powody.join(' ')}`;
}

/** btoa() przyjmuje tylko bajty, więc UTF-8 kodujemy ręcznie. */
export function doBase64(tekst) {
  const bajty = new TextEncoder().encode(tekst);
  let binarnie = '';
  for (const b of bajty) binarnie += String.fromCharCode(b);
  return btoa(binarnie);
}

export function zDekodujBase64(base64) {
  const binarnie = atob(String(base64).replace(/\s/g, ''));
  const bajty = Uint8Array.from(binarnie, (z) => z.charCodeAt(0));
  return new TextDecoder().decode(bajty);
}

export function utworzPolaczenie(ustawienia) {
  return ustawienia.tryb === 'serwer' ? new ZapisSerwer(ustawienia) : new ZapisGitHub(ustawienia);
}

export function zapamietaj(ustawienia) {
  try {
    localStorage.setItem(KLUCZ_SESJI, JSON.stringify(ustawienia));
  } catch {
    /* tryb prywatny: sesja potrwa do zamknięcia karty */
  }
}

export function odczytajZapamietane() {
  try {
    const surowe = localStorage.getItem(KLUCZ_SESJI);
    return surowe ? JSON.parse(surowe) : null;
  } catch {
    return null;
  }
}

export function zapomnij() {
  try {
    localStorage.removeItem(KLUCZ_SESJI);
  } catch {
    /* nic do posprzątania */
  }
}
