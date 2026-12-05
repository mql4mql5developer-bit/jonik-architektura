# Jonik Architektura: klon strony z podstronami miejskimi

Własna kopia serwisu **jonik-architektura.pl**. Jedyna różnica wobec oryginału to pozycja **Wybrane miasta** w menu, prowadząca do podstron poświęconych konkretnym miastom. Te podstrony realizują **Etap 3** z pliku `plan-lokalne-seo-biuro-projektowe.md`.

Zwykły HTML i CSS. Bez frameworka, bez kroku budowania, bez zależności. Pliki działają na dowolnym serwerze.

---

## 1. Co tu jest

```
index.html                       klon strony głównej
realizacje/                      strona zbiorcza i 5 galerii
polityka-prywatnosci/
wybrane-miasta/                  strona zbiorcza miast
  biuro-projektowe-boleslawiec/
  biuro-projektowe-zgorzelec/
  biuro-projektowe-luban/
  biuro-projektowe-lwowek-slaski/
admin/                           panel administratora
panel/                           zaplecze panelu dla hostingu z PHP
dane/                            zdjęcia opisane w plikach JSON
assets/                          style, skrypty, czcionki, zdjęcia
narzedzia/                       skrypty pomocnicze uruchamiane ręcznie
_zrodlo/                         pobrana strona źródłowa (materiał do audytu)
```

## 2. Podgląd lokalny

Z katalogu nadrzędnego (`Biuro Architektoniczne`):

```bash
npm run wersja3
```

Strona ruszy pod `http://localhost:4400`. Serwer to jeden plik `serwer.mjs`, korzysta wyłącznie z Node.

> Panel administratora w trybie „Zwykły serwer" nie zadziała w tym podglądzie, bo serwer testowy nie uruchamia PHP. Tryb GitHub działa normalnie.

---

## 3. Panel administratora

Adres: **`/admin/`**. Nie jest indeksowany przez wyszukiwarki.

Panel pozwala zarządzać zdjęciami:

- **Galerie realizacji** – zakładanie nowych galerii i usuwanie całych galerii, zmiana nazwy i opisu galerii, a w każdej galerii dodawanie i usuwanie zdjęć, kolejność, opisy zdjęć i wybór okładki. Każda galeria ma własną stronę w Realizacjach oraz kafel w Realizacjach i na stronie głównej; panel tworzy je i aktualizuje sam. Adres strony galerii powstaje z nazwy przy zakładaniu i nie zmienia się przy późniejszej zmianie nazwy, żeby nie psuć linków.
- **Zdjęcia na stronach** – slajdy w nagłówku strony głównej, zdjęcia przy każdej sekcji, mapa obszaru, bannery i zdjęcia na podstronach miejskich.
- **Teksty na stronach** – nagłówki, akapity, punkty list oraz pytania i odpowiedzi na stronie głównej, stronie Wybrane miasta i czterech podstronach miejskich. W akapitach można pogrubić fragment i wstawić link. Zapis zmienia tylko poprawione teksty. Na podstronach miejskich panel aktualizuje przy okazji dane FAQ dla Google, żeby powtarzały pytania i odpowiedzi ze strony. Przycisk **Przywróć tekst startowy** przywraca wszystkie teksty wybranej strony do stanu zapisanego w `dane/teksty-startowe.json`, także po wielu edycjach; nowy stan startowy zapisuje `node narzedzia/zapisz-teksty-startowe.mjs`.

Zdjęcia są zmniejszane w przeglądarce do 1800 pikseli, więc można wrzucać pliki prosto z telefonu.

### Dwa tryby połączenia

Panel działa niezależnie od tego, gdzie stoi strona. Przy logowaniu wybiera się tryb:

| Tryb | Kiedy | Logowanie |
|---|---|---|
| **GitHub Pages** | strona pod adresem `github.io` | token GitHuba |
| **Zwykły serwer** | hosting z PHP, także obok WordPressa | hasło panelu |

W obu przypadkach panel robi to samo: zapisuje pliki JSON w katalogu `dane/` i podmienia odpowiednie fragmenty gotowego HTML. Strona pozostaje statyczna i widoczna dla wyszukiwarek, a serwer nie musi niczego generować.

### Tryb GitHub: jak zdobyć token

1. `github.com/settings/tokens?type=beta` → **Generate new token**
2. *Repository access*: **Only select repositories** → repozytorium ze stroną
3. *Permissions → Repository permissions*: **Contents → Read and write**
4. Skopiuj token i wklej w panelu razem z nazwą użytkownika i repozytorium

Token zostaje w przeglądarce na tym urządzeniu. Na cudzym komputerze użyj przycisku **Wyloguj**.

### Tryb serwer: jak uruchomić na hostingu

1. Wgraj wszystkie pliki na serwer (razem z katalogiem `panel/`).
2. Wygeneruj skrót hasła:

   ```bash
   php -r "echo password_hash('TWOJE-HASLO', PASSWORD_DEFAULT), PHP_EOL;"
   ```

   Jeśli nie masz dostępu do wiersza poleceń, ten sam skrót wygenerujesz w narzędziu hostingu albo w dowolnym generatorze `password_hash` w PHP.

3. Skopiuj `panel/haslo-wzor.php` na `panel/haslo.php` i wklej skrót jako zwracaną wartość:

   ```php
   return '$2y$10$....';
   ```

4. Zaloguj się w panelu, wybierając **Zwykły serwer**. Adres `../panel/api.php` zwykle jest poprawny.

**Bezpieczeństwo:** w pliku trzymany jest skrót, nie samo hasło. Katalog `panel/` ma `.htaccess` blokujący pobranie pliku z hasłem. `haslo.php` jest w `.gitignore`, więc nigdy nie trafi do repozytorium. Zapis jest ograniczony do katalogu strony i do bezpiecznych rozszerzeń plików.

> Jeśli hosting nie używa Apache (na przykład nginx), regułę blokującą dostęp do `panel/haslo.php` trzeba dopisać w konfiguracji serwera, bo `.htaccess` nie zadziała.

### Jak panel zmienia strony

W plikach są oznaczenia, których **nie wolno usuwać**:

- `<!-- KARTY:START -->` i `<!-- KARTY:KONIEC -->` w `index.html` – kafle galerii na stronie głównej
- `<!-- REALIZACJE:START -->` i `<!-- REALIZACJE:KONIEC -->` w `sitemap.xml` – adresy galerii w mapie strony
- `data-slot="nazwa"` – panel podmienia w tych elementach adres zdjęcia i opis
- `data-tekst="t…"` – teksty edytowane w zakładce „Teksty na stronach”. Nowy akapit dopisany ręcznie w HTML pojawi się w panelu po uruchomieniu `node narzedzia/oznacz-teksty.mjs`, który nada mu kolejny numer

W tych plikach panel zmienia wyłącznie to, co jest między znacznikami albo w oznaczonych elementach. Cała reszta, w tym treść pisana ręcznie, pozostaje nietknięta.

Wyjątek stanowią strony w katalogu `realizacje/`: panel buduje je w całości z szablonu `assets/szablony/realizacje.js` przy każdym zapisie galerii. **Ręczne zmiany w tych plikach zostaną nadpisane** – zmiany wyglądu tych stron wprowadza się w szablonie.

> Mapa Google nad stopką nie jest zdjęciem i **nie da się jej zmienić z panelu**. To zwykła ramka `iframe` wpisana w każdą stronę (klasa `stopka-mapa`). Żeby zmienić adres pinezki albo przybliżenie, trzeba poprawić parametry `q=` i `z=` w kodzie HTML. Ten sam blok jest w szablonie `assets/szablony/realizacje.js`, więc przy zmianie trzeba poprawić oba miejsca.

---

## 4. Publikacja

Kolejne wersje strony i sposób powrotu do starszej opisuje [WERSJE.md](WERSJE.md).

### GitHub Pages

Workflow `.github/workflows/deploy.yml` pakuje repozytorium i wysyła je na Pages. Nie ma kroku budowania. W ustawieniach repozytorium: **Settings → Pages → Source: GitHub Actions**.

### Hosting docelowy z domeną .pl

Wgraj zawartość katalogu na serwer. Jeśli strona ma stać obok WordPressa pod adresem `jonik-architektura.pl/wybrane-miasta/`, wystarczy wgrać sam katalog `wybrane-miasta` – WordPress nie przechwytuje żądań do istniejących plików.

Po przeniesieniu na docelową domenę sprawdź adresy w znacznikach `<link rel="canonical">` oraz w `sitemap.xml`.

---

## 5. Skąd wzięty jest wygląd

Wygląd nie został wymyślony. Odczytałem rzeczywiste style ze strony źródłowej i przeniosłem je:

| Element | Wartość ze strony źródłowej |
|---|---|
| Akcent | `#278DA6`, ten sam petrol co w logo |
| Nagłówki sekcji | Jost 25px, waga 300, WERSALIKI, dwukropek |
| Sygnatura nagłówka | pierwsze słowo w petrolu wagi 500, reszta czarna |
| Treść | Poppins 300, 16px/24px, justowana, `#54595F` |
| Menu | Jost 16px, `#212121`, pasek 156px |
| Nagłówek strony | pokaz slajdów 89vh, czarna nakładka 20% |
| Zdjęcie sekcji | przesunięte o 48px na petrolowym prostokącie `rgba(39,141,166,0.38)` |

### Dwa odcienie akcentu

Firmowy petrol `#278DA6` daje na bieli kontrast 3.86:1. Wystarcza to dla dużego tekstu (próg 3:1), ale nie dla małego (próg 4.5:1). Dlatego nagłówki i elementy dekoracyjne zachowują oryginalny kolor firmowy, a odnośniki, podpisy, przyciski i pasek kontaktu używają ciemniejszego `#1d6d81` (5.9:1).

---

## 6. Co jeszcze warto uzupełnić

- **Formularz kontaktowy** – wklej klucz z [web3forms.com](https://web3forms.com) w `assets/klon.js` (stała `KLUCZ_WEB3FORMS`). Dopóki jest pusty, formularz kieruje na telefon i e-mail zamiast udawać, że wysłał.
- **Objętość podstron miejskich** – mają około 700 słów, plan SEO zakłada 800 do 1200. Najlepiej dobić opisem dwóch lub trzech realizacji z danej okolicy wraz ze zdjęciami.
- **Dane firmy są kompletne** – NIP, REGON, nazwa rejestrowa i pełny adres siedzą w `schema.org` na 6 stronach, wszędzie identycznie. Obowiązujące brzmienie i trzy pułapki (dwa adresy w CEIDG, nieaktualny numer stacjonarny, dane tylko w kodzie a nie na stronie) opisuje `STAN-PROJEKTU.md`, punkt 1. Przy zmianach trzymaj się tamtej tabeli, bo od zgodności NAP zależy pozycja w Mapach Google.
- **Opinie** – są skopiowane jako statyczna treść. Nie odświeżają się same, więc nowe opinie z Google trzeba dopisać ręcznie w `index.html`.
- **Kolejne miasta** – dodawać po jednym, dopiero gdy są z nich realizacje. Treść pisana od nowa; skopiowana z podmienioną nazwą miasta zostanie przez Google zignorowana.

---

## 7. Narzędzia

Skrypty w `narzedzia/` uruchamia się ręcznie, tylko przy większych zmianach:

```bash
node narzedzia/generuj-realizacje.mjs .
```

Odtwarza wszystkie strony Realizacji na podstawie `dane/galerie.json`, a także kafle galerii na stronie głównej i adresy galerii w `sitemap.xml`. Korzysta z tych samych szablonów co panel (`assets/szablony/realizacje.js`), więc daje identyczny wynik. Przy codziennej pracy nie jest potrzebny: panel przebudowuje te strony sam. Przydaje się po ręcznej zmianie `dane/galerie.json` albo szablonu.

```bash
node narzedzia/ujednolic-naglowek.mjs .
```

Nagłówek z menu jest jeden dla całego serwisu i powstaje z szablonu `assets/szablony/naglowek.js`. Żeby zmienić pozycje menu albo listę usług w „Naszej Ofercie”, popraw szablon i uruchom ten skrypt: podmieni nagłówek na wszystkich stronach naraz. Generator Realizacji korzysta z tego samego szablonu.

```bash
node narzedzia/wersja-zasobow.mjs .
```

Dopisuje numer wersji do adresów stylów i skryptów (`styl.css?v=…`), żeby po zmianie wyglądu przeglądarki nie brały starych plików z pamięci podręcznej. Publikacja na GitHub Pages robi to sama przed każdym wdrożeniem; ręcznie warto go uruchomić po zmianie plików w `assets/`, zwłaszcza przed wgraniem strony na zwykły hosting.

```bash
python3 narzedzia/szkic-z-rysunku.py <obraz.jpg> assets/szkice/<nazwa>.svg --wycinek x1,y1,x2,y2
```

Zamienia zeskanowany rysunek z dokumentacji na animowany SVG z samymi liniami (napisy i liczby są pomijane): najpierw grube ściany, potem cienkie linie, na końcu czerwone zmiany adaptacji, w każdej warstwie od największych elementów. Tak powstały rysunki przy Adaptacjach (`rzut.svg`, wycinek `290,320,1540,1225`, `--prog 175 --odcinek 28`) i przy Projektach indywidualnych (`przekroj.svg`, wycinek `90,300,1990,1145`, `--prog 200 --grubosc 5 --odcinek 32 --ksztalt 45 --pogrubienie 1 --kolor-linii '#111111' --obrys '312,400;942,50;1552,400;1552,812;312,812'`; obrys domu pomija znaczniki poziomów i linie wymiarowe wokół rysunku), oba z galerii Adaptacji. Wymaga `pip install opencv-python-headless numpy`. Na stronie rysunek rysuje się na zdjęciu sekcji: w `.blok__foto` pod obrazkiem stoi `<div class="szkic-nakladka" data-szkic="assets/szkice/…svg" style="--koniec: 6.8s">`, gdzie `--koniec` to chwila, w której nakładka znika i pojawia się zdjęcie: koniec ostatniej kreski plus 1 sekunda na obejrzenie gotowego rysunku. Czasy rysowania z rysunków są na stronie dzielone przez `--tempo` z `assets/klon.css` (obecnie 1.4, czyli rysowanie o 40% szybsze); przejście do zdjęcia zaczyna się w dawnym momencie, po `--koniec` od startu, więc gotowy rysunek stoi odpowiednio dłużej. Przejście: gotowy rysunek zostaje poszatkowany na około 150 sześcianów z obrysem krawędzi, przez które z prawej na lewo przetacza się fala obracająca je wokół pionowej osi; na ich przeciwnej ścianie jest zdjęcie, a na końcu obrys znika, szczeliny się zamykają i sześciany scalają się w zdjęcie (`assets/klon.js`, stałe `KOSTEK`, `SZATKOWANIE`, `FALA`, `OBROT`, `SCALANIE`); gdy się nie uda, nakładka po prostu płynnie znika. Animacja startuje przy wjeździe zdjęcia na ekran i przy wyborze sekcji w menu (`assets/klon.js`). Rysunek kasku przy Nadzorze budowy (`assets/szkice/kask.svg`) jest narysowany ręcznie, z samych kresek (klasa `kreski`).
