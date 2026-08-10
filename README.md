# Wybrane miasta: podstrony miejskie Jonik Architektura

Zestaw podstron dokładanych do istniejącej strony **jonik-architektura.pl**. Nie zastępuje jej ani nie zmienia. Dokłada tylko to, czego na niej nie ma: strony poświęcone konkretnym miastom, dzięki którym firma może pojawiać się w wynikach wyszukiwania na frazy typu *biuro projektowe Bolesławiec* czy *architekt Zgorzelec*.

To realizacja **Etapu 3** z pliku `plan-lokalne-seo-biuro-projektowe.md`.

---

## 1. Co tu jest

```
index.html                            Wybrane miasta: strona zbiorcza z mapą obszaru
biuro-projektowe-boleslawiec/         podstrona miejska
biuro-projektowe-zgorzelec/           podstrona miejska
assets/styl.css                       jeden arkusz stylów
assets/skrypt.js                      menu mobilne i odsłanianie sekcji
assets/fonts/                         Jost i Poppins hostowane lokalnie
assets/obrazy/                        mapa obszaru, znak firmowy, zdjęcia z realizacji
sitemap.xml
_zrodlo/                              pobrana strona źródłowa, materiał do audytu
```

Zwykły HTML i CSS. Bez frameworka, bez kroku budowania, bez zależności. Pliki można wgrać na dowolny serwer albo wkleić do WordPressa.

## 2. Podgląd lokalny

Z katalogu nadrzędnego (`Biuro Architektoniczne`):

```bash
npm run wersja3
```

Strona ruszy pod `http://localhost:4400`. Serwer to jeden plik `serwer.mjs`, korzysta wyłącznie z Node.

## 3. Skąd wzięty jest wygląd

Wygląd nie został wymyślony. Odczytałem rzeczywiste style ze strony jonik-architektura.pl i przeniosłem je:

| Element | Wartość ze strony źródłowej |
|---|---|
| Akcent | `#278DA6`, ten sam petrol co w logo |
| Nagłówki sekcji | Jost 25px, waga 300, WERSALIKI, dwukropek na końcu |
| Sygnatura nagłówka | pierwsze słowo w petrolu wagi 500, reszta czarna |
| Treść | Poppins 300, 16px/24px, justowana, kolor `#54595F` |
| Menu | Jost 16px, kolor `#212121` |
| Tło | białe |

Sygnatura nagłówka to znak rozpoznawczy tej marki, dlatego na tych stronach **nie ma żadnych dodatkowych etykietek** nad tytułami sekcji. Nagłówek sam pełni tę rolę, tak jak na stronie źródłowej.

### Jeden wyjątek: dwa odcienie akcentu

Firmowy petrol `#278DA6` daje na bieli kontrast 3.86:1. Wystarcza to dla dużego tekstu (próg 3:1), czyli dla nagłówków, ale nie dla małego tekstu (próg 4.5:1).

Dlatego nagłówki i elementy dekoracyjne zachowują oryginalny kolor firmowy, a odnośniki, podpisy, przyciski i pasek kontaktu używają ciemniejszego `#1d6d81` (5.9:1). Bez tego rozdzielenia strony nie spełniałyby WCAG AA. Wizualnie różnica jest ledwie zauważalna, marka pozostaje rozpoznawalna.

## 4. Podpięcie do istniejącej strony

W menu strony głównej trzeba dodać jedną pozycję, **zaraz po „Obszar działania"**:

> Wybrane miasta → `/wybrane-miasta/`

W WordPressie: *Wygląd → Menu*, dodać własny odnośnik w tym miejscu. Menu na tych podstronach jest już przygotowane i zawiera tę pozycję, a odnośniki wracają na stronę główną.

### Gdzie umieścić pliki

Docelowo pod adresem `jonik-architektura.pl/wybrane-miasta/`. Wtedy podstrony korzystają z autorytetu domeny głównej, co jest sensem całego zabiegu. Wystarczy wgrać zawartość tego katalogu do folderu `wybrane-miasta` na serwerze WordPressa, obok katalogu `wp-content`. WordPress nie przechwytuje żądań do istniejących plików, więc podstrony zadziałają obok niego.

Jeśli mają najpierw stanąć na GitHub Pages jako wersja robocza, trzeba podmienić adresy w znacznikach `<link rel="canonical">` oraz w `sitemap.xml`. Do czasu przeniesienia na domenę docelową warto na nich zostawić `noindex`, żeby nie konkurowały z docelowymi adresami.

## 5. Co jeszcze warto uzupełnić

- **Objętość treści.** Każda podstrona miejska ma około 700 słów. Plan SEO zakłada 800 do 1200. Najlepiej dobić do tego progu opisem **dwóch lub trzech realizacji z danej okolicy wraz ze zdjęciami**, bo to najmocniejszy element takiej strony, a jednocześnie coś, czego konkurencja nie skopiuje.
- **Adres i NIP.** W danych strukturalnych podana jest tylko miejscowość (Nowogrodziec), odczytana z mapy obszaru na stronie źródłowej. Warto dopisać pełny adres, dokładnie taki jak w CEIDG i w wizytówce Google.
- **Kolejne miasta.** Dodawać po jednym, co dwa lub trzy tygodnie, dopiero gdy są z nich realizacje. Wystarczy skopiować katalog istniejącej podstrony i napisać treść od nowa. Skopiowana z podmienioną nazwą miasta zostanie przez Google zignorowana, o czym plan SEO wyraźnie ostrzega.
- **Zdjęcia geolokalizowane.** Zdjęcia robione telefonem na budowie, z włączoną lokalizacją, są naturalnym sygnałem lokalnym. Warto je podmieniać na podstronach miast na te z danej okolicy.

## 6. Sprawdzone

- brak przewijania w poziomie na 375, 1180 i 1440 pikselach
- menu w jednej linii na desktopie, przycisk i panel na telefonie, obsługa klawisza Escape
- kontrast tekstu zgodny z WCAG AA na wszystkich trzech stronach, zero błędów
- każda strona: jeden nagłówek H1, canonical, dane strukturalne, komplet opisów alternatywnych zdjęć
- dane strukturalne: `ProfessionalService` na stronie zbiorczej, `Service` i `FAQPage` na miejskich
- animacje wyłączają się przy systemowej preferencji ograniczonego ruchu
