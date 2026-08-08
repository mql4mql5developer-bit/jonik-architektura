# Jonik Architektura

Strona biura projektowego, zbudowana jako serwis statyczny (Astro + Tailwind), publikowana na GitHub Pages. Administrator dodaje wpisy i zdjęcia przez panel pod adresem `/admin/`, bez znajomości kodu.

---

## 1. Uruchomienie na własnym komputerze

Potrzebny jest Node.js w wersji 20 lub nowszej.

```bash
npm install
```

```bash
npm run dev
```

Strona ruszy pod `http://localhost:4321`. Podgląd produkcyjny: `npm run build` i `npm run preview`.

---

## 2. Publikacja na GitHub Pages

1. Załóż nowe repozytorium na GitHubie (może być publiczne albo prywatne, Pages działa w obu przypadkach na koncie Pro).
2. Wgraj do niego **zawartość tego katalogu** (to jest korzeń repozytorium: `package.json` ma leżeć bezpośrednio w repo, nie w podkatalogu).

   ```bash
   git init
   git add .
   git commit -m "Nowa strona Jonik Architektura"
   git branch -M main
   git remote add origin https://github.com/UZYTKOWNIK/NAZWA-REPO.git
   git push -u origin main
   ```

3. W repozytorium wejdź w **Settings → Pages** i w polu *Source* wybierz **GitHub Actions**.
4. Zakładka **Actions** pokaże budowanie. Po 1 do 3 minut strona będzie pod adresem
   `https://UZYTKOWNIK.github.io/NAZWA-REPO/`.

Adres i ścieżki wyliczają się same ze zmiennej `GITHUB_REPOSITORY`, więc nic nie trzeba podmieniać w kodzie po zmianie nazwy repozytorium.

### Podpięcie własnej domeny

1. Settings → Pages → *Custom domain*: wpisz `jonik-architektura.pl` i zapisz.
2. U operatora domeny ustaw rekordy `A` na adresy GitHub Pages oraz `CNAME` dla `www`.
3. Settings → **Secrets and variables → Actions → Variables** → *New repository variable*:
   nazwa `CUSTOM_DOMAIN`, wartość `jonik-architektura.pl`.

Bez punktu 3. adresy kanoniczne i mapa strony nadal wskazywałyby na `github.io`, co osłabiłoby efekt SEO.

---

## 3. Panel administratora

Adres: `https://…/admin/` (link jest też w stopce strony). Panel nie jest indeksowany przez wyszukiwarki.

### Pierwsze logowanie

Strona nie ma serwera, więc panel zapisuje zmiany bezpośrednio w repozytorium przez API GitHuba. Potrzebny jest do tego token:

1. Wejdź na `github.com/settings/tokens?type=beta` → **Generate new token**.
2. Nazwa dowolna, ważność na przykład rok.
3. *Repository access*: **Only select repositories** → wskaż repozytorium ze stroną.
4. *Permissions → Repository permissions*: **Contents → Read and write**.
5. Skopiuj token (GitHub pokaże go tylko raz) i wklej w panelu razem z nazwą użytkownika i nazwą repozytorium.

Token zostaje zapisany w przeglądarce na tym urządzeniu i nie jest wysyłany nigdzie poza serwery GitHuba. Na cudzym komputerze użyj przycisku **Wyloguj**, który go usuwa.

### Co można zrobić w panelu

**Wpisy** – dodawanie, edycja i usuwanie aktualności. Wpis to tytuł, data, zajawka, zdjęcie główne, treść i dowolna liczba zdjęć w galerii. Zaznaczenie *szkicu* trzyma wpis poza stroną. Zdjęcia są automatycznie zmniejszane w przeglądarce do 1800 pikseli, więc można wrzucać pliki prosto z telefonu.

**Galerie** – zarządzanie zdjęciami realizacji: dodawanie, usuwanie, kolejność, opis każdego zdjęcia i wybór okładki kategorii.

Każdy zapis to commit w repozytorium. Strona przebudowuje się automatycznie i zmiany są widoczne po 1 do 3 minut.

> Opisy zdjęć warto wypełniać. To one trafiają do wyszukiwarki grafik i do czytników ekranu.

---

## 4. Co trzeba jeszcze uzupełnić

Te rzeczy wymagają danych, których nie ma na starej stronie:

- **Adres i NIP** – `src/consts.ts`, pole `SITE.address`. Dopóki `street` jest puste, strona świadomie nie publikuje adresu pocztowego (ani w stopce, ani w danych strukturalnych) i podaje sam obszar działania. Dane muszą być identyczne jak w CEIDG i w Profilu Firmy w Google.
- **Formularz kontaktowy** – `SITE.formAccessKey` w `src/consts.ts`. Załóż darmowe konto na [web3forms.com](https://web3forms.com), wklej klucz i formularz zacznie wysyłać wiadomości na maila. Do tego czasu strona kontaktu pokazuje telefon i adres e-mail zamiast martwego formularza.
- **Link do wystawiania opinii** – `SITE.googleReviews`. Teraz jest to zwykłe wyszukiwanie w Google. Warto podmienić na właściwy link z Profilu Firmy.
- **Zdanie o bezpłatnym dojeździe w promieniu 80 km** – pojawia się w stopce, na stronie kontaktu i w sekcji obszaru działania. Pochodzi z planu SEO, nie ze starej strony. Jeśli nie odpowiada rzeczywistości, zmień je w `src/consts.ts` i w `src/components/AreaSection.astro`.
- **Polityka prywatności** – `src/pages/polityka-prywatnosci.astro` to szkielet oparty na tym, jak strona faktycznie działa. Przed publikacją powinien go przejrzeć ktoś odpowiedzialny za RODO.

---

## 5. Struktura projektu

```
src/
  consts.ts              dane firmy (NAP), usługi, miasta - jedno źródło prawdy
  content/blog/          wpisy w formacie Markdown (zapisuje je panel)
  data/galleries.json    galerie realizacji (zapisuje je panel)
  media/                 zdjęcia; Astro sam robi z nich webp i wersje na różne ekrany
  components/            części strony
  pages/                 adresy podstron
  scripts/admin.ts       logika panelu administratora
  styles/global.css      kolory, typografia, komponenty wspólne
.github/workflows/       automatyczne budowanie i publikacja
```

### Dodanie kolejnej podstrony miejskiej

Plan SEO zakłada dokładanie miast po jednym, dopiero gdy są z nich realizacje. Trzeba wtedy:

1. dopisać miasto do `CITIES` w `src/consts.ts`,
2. utworzyć `src/pages/biuro-projektowe-NAZWA.astro` na wzór istniejących.

Treść musi być napisana od nowa. Skopiowana z podmienioną nazwą miasta zostanie przez Google zignorowana.

---

## 6. Uwagi techniczne

- Zdjęcia trzymamy w `src/media/`, a nie w `public/`, żeby Astro mogło je przeliczyć na `webp` i przygotować warianty rozdzielczości. Ścieżki w danych są tekstem, a `src/lib/media.ts` zamienia je na obrazy przy budowaniu.
- Strona nie używa ciasteczek śledzących ani zewnętrznych narzędzi analitycznych. Mapa pochodzi z OpenStreetMap, żeby nie wymuszać zgód na ciasteczka marketingowe.
- Tryb jasny i ciemny działają automatycznie według ustawień systemu, z ręcznym przełącznikiem w nagłówku.
- Animacje wyłączają się, gdy system zgłasza preferencję ograniczonego ruchu.
