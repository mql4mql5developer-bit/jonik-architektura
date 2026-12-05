# Wersje strony

Każda wersja to nazwany, trwały punkt w historii repozytorium. Nazwy i odpowiadające im zapisy są w pliku `wersje.txt`. Do każdej wersji można wrócić w dowolnej chwili.

| Wersja | Co zawiera |
|---|---|
| **v1.0** | **Wersja bazowa, sprzed animacji.** Klon strony z płynnym logo i zwijanym nagłówkiem, menu wersalikami z rozwijaną Naszą Ofertą i listą miast, ikonami kontaktu jak w oryginale, kreską pod nagłówkami, informacją o ciasteczkach, panelem administratora (galerie, zdjęcia, teksty na stronach). |
| v1.1 | Pierwszy, prosty rysunek rzutu animowany obok tekstu przy Adaptacjach projektów. |
| v1.2 | Animowane rysunki z dokumentacji obok tekstu: rzut przy Adaptacjach i przekrój przy Projektach indywidualnych, same linie bez napisów. |
| v1.3 | Animacje przeniesione na duże zdjęcia sekcji (rysunek, potem zdjęcie), kask z koparką przy Nadzorze budowy, bez ścieżek „Strona główna / …” na stronach galerii. |
| v1.4 | Wyraźniejszy przekrój bez kresek wymiarowych wokół domu, kask z ukosa, 2 s gotowego rysunku przed pojawieniem się zdjęcia. |
| v1.5 | Animacja przy Świadectwach charakterystyki energetycznej (dom, klasy G–A, monety, słońce i księżyc). |
| v1.6 | Poprawiona animacja świadectwa: słońce i księżyc wschodzą z prawej i zachodzą po lewej, stoją pionowo, z księżycem pojawiają się gwiazdy, paski klas mieszczą się w domu. |
| v1.7 | Animacja przy Obszarze działania: ołówkowe obrysy powiatów z głównymi miastami spadają i układają się jak puzzle, potem mapa. Wszystkie animacje startują dopiero, gdy pole jest w całości widoczne (także po wyborze z menu). |
| v1.8 | Animacja przy Pozostałej ofercie: ołówek pisze w nagłówkach kolejnych kartek (Wniosek, Podanie, Pozwolenie, Ekspertyza, Badanie), a zapisane kartki odlatują. Kolumny monet przy świadectwie w różnych miejscach, zasłaniające to, co za nimi. We wszystkich animacjach 1 s gotowego rysunku przed zdjęciem. |
| v1.9 | Zdjęcie (i animacja) przy Pozostałej ofercie tej samej wysokości co pozostałe zdjęcia sekcji, proporcjonalnie węższe, mieści się na jednym ekranie. |
| v1.10 | Animacja mapy przy Obszarze działania: spadające powiaty mają podpisane główne miasta (Zgorzelec, Lubań, Lwówek Śląski, Legnica, Bolesławiec, Nowogrodziec). |
| v1.11 | Wyższy pasek menu u samej góry strony (większe logo, płynnie rosnące), po przewinięciu wymiary bez zmian; pełne menu mieści się w jednym wierszu na każdej szerokości. |
| v1.12 | W panelu przycisk „Przywróć tekst startowy” w zakładce Teksty na stronach: przywraca wszystkie teksty wybranej strony do stanu z tej wersji, także po wielu edycjach. |
| v1.13 | Wszystkie animacje rysunków na zdjęciach sekcji o 40% szybsze (krótsze), łącznie z chwilą do pojawienia się zdjęcia; tempo ustawia jedna liczba `--tempo` w `assets/klon.css`. |
| v1.14 | Przejście z rysunku do zdjęcia znowu w dawnym tempie (1 s gotowego rysunku), jako efekt: rysunek rozpada się na setki małych kostek 3D, które po sekundzie w powietrzu składają się w zdjęcie. Samo rysowanie zostaje o 40% szybsze. |
| v1.15 | Koniec animacji i wejście zdjęcia (rozpad na kostki) w tym samym momencie co przed przyspieszeniem; samo rysowanie nadal o 40% szybsze, więc gotowy rysunek stoi dłużej. |
| v1.16 | Nowe przejście do zdjęcia: gotowy rysunek zostaje poszatkowany na kafelki 3D, z prawej na lewo przetacza się fala odwracająca je na stronę ze zdjęciem, potem kafelki scalają się w zdjęcie. |
| v1.17 | Kafelki przejścia to obracające się sześciany z widocznym obrysem krawędzi i szarymi ścianami bocznymi; fala z prawej na lewo obraca je na przeciwną stronę, na której jest zdjęcie, potem scalają się w zdjęcie. |
| v1.18 | Czekanie od końca rysowania do startu obracania sześcianów skrócone o połowę; bez osobnego ekranu szatkowania: fala z prawej na lewo od razu zamienia rysunek na sześciany i je obraca. |
| v1.19 | Zdjęcie scala się w locie, tuż za przechodzącą falą: każdy sześcian zaraz po obrocie traci obrys i dosuwa się do sąsiadów, bez czekania na obrót wszystkich. |
| v1.20 | Fala sześcianów o połowę wolniejsza (całe przejście ok. 4,8 s), około 60 większych sześcianów zamiast 150. |
| *najnowsza* | To, co jest teraz w gałęzi main (puste pole wersji przy publikacji). |

## Jak opublikować starszą wersję

1. Wejdź w repozytorium na GitHubie → zakładka **Actions** → po lewej **Publikacja na GitHub Pages**.
2. Kliknij **Run workflow**, w polu **Wersja do opublikowania** wpisz np. `v1.0` i potwierdź **Run workflow**.
3. Po 1–3 minutach pod adresem strony będzie wybrana wersja.

Żeby wrócić do najnowszej wersji, uruchom to samo z pustym polem wersji.

**Uwaga:** to przywrócenie jest tymczasowe. Każda nowa zmiana w repozytorium (także zapis w panelu administratora) ponownie publikuje najnowszą wersję. Jeśli starsza wersja ma zostać na stałe, trzeba cofnąć zmiany w samym repozytorium; najprościej poprosić o to programistę („przywróć na stałe wersję v1.0”).

## Jak dodać nową wersję

Po większej zmianie dopisz wiersz do pliku `wersje.txt`: nazwę (np. `v1.6`), pełny skrót zapisu z historii (`git rev-parse HEAD`) i krótki opis, oraz wiersz do tabeli powyżej. Najprościej poprosić o to programistę („zapisz obecny stan jako nową wersję”).
