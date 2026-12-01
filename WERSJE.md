# Wersje strony

Każda wersja to nazwany punkt w historii repozytorium (tag git). Można do niej wrócić w dowolnej chwili.

| Wersja | Co zawiera |
|---|---|
| **v1.0** | **Wersja bazowa, sprzed animacji.** Klon strony z płynnym logo i zwijanym nagłówkiem, menu wersalikami z rozwijaną Naszą Ofertą i listą miast, ikonami kontaktu jak w oryginale, kreską pod nagłówkami, informacją o ciasteczkach, panelem administratora (galerie, zdjęcia, teksty na stronach). |
| v1.1 | Pierwszy, prosty rysunek rzutu animowany obok tekstu przy Adaptacjach projektów. |
| v1.2 | Animowane rysunki z dokumentacji obok tekstu: rzut przy Adaptacjach i przekrój przy Projektach indywidualnych, same linie bez napisów. |
| v1.3 | Animacje przeniesione na duże zdjęcia sekcji (rysunek, potem zdjęcie), kask z koparką przy Nadzorze budowy, bez ścieżek „Strona główna / …” na stronach galerii. |
| v1.4 | Wyraźniejszy przekrój bez kresek wymiarowych wokół domu, kask z ukosa, 2 s gotowego rysunku przed pojawieniem się zdjęcia. |
| v1.5 | Animacja przy Świadectwach charakterystyki energetycznej (dom, klasy G–A, monety, słońce i księżyc). |
| v1.6 | Wersjonowanie: ta lista i publikowanie wybranej wersji z GitHuba. |

## Jak opublikować starszą wersję

1. Wejdź w repozytorium na GitHubie → zakładka **Actions** → po lewej **Publikacja na GitHub Pages**.
2. Kliknij **Run workflow**, w polu **Wersja do opublikowania** wpisz np. `v1.0` i potwierdź **Run workflow**.
3. Po 1–3 minutach pod adresem strony będzie wybrana wersja.

Żeby wrócić do najnowszej wersji, uruchom to samo z pustym polem wersji.

**Uwaga:** to przywrócenie jest tymczasowe. Każda nowa zmiana w repozytorium (także zapis w panelu administratora) ponownie publikuje najnowszą wersję. Jeśli starsza wersja ma zostać na stałe, trzeba cofnąć zmiany w samym repozytorium; najprościej poprosić o to programistę („przywróć na stałe wersję v1.0”).

## Jak dodać nową wersję

Po większej zmianie (programista):

```bash
git tag -a v1.7 -m "Krótki opis zmian"
git push origin v1.7
```

i dopisz wiersz do tabeli powyżej.
