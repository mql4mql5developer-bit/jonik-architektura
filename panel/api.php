<?php
/*
  Zaplecze panelu administratora dla zwykłego hostingu z PHP
  (na przykład tego, na którym stoi WordPress).

  Panel w przeglądarce wysyła tu polecenia i tym samym zapisuje pliki
  strony. Dzięki temu ten sam panel działa zarówno na GitHub Pages
  (przez API GitHuba), jak i na docelowym hostingu z własną domeną.

  Instalacja:
    1. Wgraj katalog panel obok pozostałych plików strony.
    2. Skopiuj haslo-wzor.php na haslo.php i ustaw w nim własne hasło.
    3. Zaloguj się w panelu, wybierając tryb "Zwykły serwer".

  Bezpieczeństwo:
    - hasło trzymane jako skrót (hash), nie jako zwykły tekst,
    - zapis ograniczony do katalogu strony i do bezpiecznych rozszerzeń,
    - ścieżki normalizowane, więc nie da się wyjść poza katalog strony.
*/

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function odpowiedz(array $dane, int $kod = 200): void
{
    http_response_code($kod);
    echo json_encode($dane, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function blad(string $tresc, int $kod = 400): void
{
    odpowiedz(['blad' => $tresc], $kod);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    blad('Ten adres przyjmuje tylko zapytania POST.', 405);
}

$plikHasla = __DIR__ . '/haslo.php';
if (!is_file($plikHasla)) {
    blad('Brak pliku panel/haslo.php. Skopiuj haslo-wzor.php i ustaw hasło.', 500);
}
$SKROT_HASLA = require $plikHasla;

$wejscie = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($wejscie)) {
    blad('Nieczytelne dane wejściowe.');
}

$haslo = (string) ($wejscie['haslo'] ?? '');
if ($SKROT_HASLA === '' || !password_verify($haslo, $SKROT_HASLA)) {
    // Drobne opóźnienie utrudnia zgadywanie hasła metodą prób i błędów.
    usleep(400000);
    blad('Błędne hasło.', 401);
}

/* Katalog strony: panel leży w podkatalogu, więc cofamy się o jeden poziom. */
$KORZEN = realpath(__DIR__ . '/..');
if ($KORZEN === false) {
    blad('Nie udało się ustalić katalogu strony.', 500);
}

const DOZWOLONE_ROZSZERZENIA = ['html', 'json', 'jpg', 'jpeg', 'png', 'webp', 'css', 'js', 'xml', 'txt'];

/** Zamienia ścieżkę z panelu na bezpieczną ścieżkę na dysku. */
function sciezkaWewnatrz(string $KORZEN, string $wzgledna): string
{
    $wzgledna = str_replace('\\', '/', $wzgledna);

    if ($wzgledna === '' || str_contains($wzgledna, "\0")) {
        blad('Pusta lub niepoprawna ścieżka.');
    }
    if (str_starts_with($wzgledna, '/') || preg_match('#^[A-Za-z]:#', $wzgledna)) {
        blad('Dozwolone są tylko ścieżki względne.');
    }

    // Składamy ścieżkę segment po segmencie, odrzucając wyjścia w górę.
    $segmenty = [];
    foreach (explode('/', $wzgledna) as $czesc) {
        if ($czesc === '' || $czesc === '.') {
            continue;
        }
        if ($czesc === '..') {
            blad('Ścieżka nie może wychodzić poza katalog strony.');
        }
        $segmenty[] = $czesc;
    }

    $rozszerzenie = strtolower(pathinfo(end($segmenty) ?: '', PATHINFO_EXTENSION));
    if (!in_array($rozszerzenie, DOZWOLONE_ROZSZERZENIA, true)) {
        blad('Niedozwolony rodzaj pliku: ' . $rozszerzenie);
    }

    return $KORZEN . '/' . implode('/', $segmenty);
}

/** Znacznik wersji pliku: pozwala wykryć zmianę dokonaną w międzyczasie. */
function wersjaPliku(string $sciezka): string
{
    return is_file($sciezka) ? md5_file($sciezka) : '';
}

$polecenie = (string) ($wejscie['polecenie'] ?? '');

switch ($polecenie) {
    case 'sprawdz':
        odpowiedz([
            'zapisOk' => is_writable($KORZEN),
            'katalog' => basename($KORZEN),
            'wersjaPhp' => PHP_VERSION,
        ]);
        // no break

    case 'czytaj':
        $sciezka = sciezkaWewnatrz($KORZEN, (string) ($wejscie['sciezka'] ?? ''));
        if (!is_file($sciezka)) {
            blad('Nie znaleziono pliku: ' . ($wejscie['sciezka'] ?? ''), 404);
        }
        odpowiedz([
            'trescBase64' => base64_encode((string) file_get_contents($sciezka)),
            'wersja' => wersjaPliku($sciezka),
        ]);
        // no break

    case 'zapisz':
        $sciezka = sciezkaWewnatrz($KORZEN, (string) ($wejscie['sciezka'] ?? ''));
        $tresc = base64_decode((string) ($wejscie['trescBase64'] ?? ''), true);
        if ($tresc === false) {
            blad('Nieczytelna zawartość pliku.');
        }

        // Zapis tylko wtedy, gdy plik nie zmienił się od czasu odczytu.
        $oczekiwana = (string) ($wejscie['wersja'] ?? '');
        if ($oczekiwana !== '' && is_file($sciezka) && wersjaPliku($sciezka) !== $oczekiwana) {
            blad('Plik zmienił się w międzyczasie. Odśwież panel i spróbuj ponownie.', 409);
        }

        $katalog = dirname($sciezka);
        if (!is_dir($katalog) && !mkdir($katalog, 0755, true) && !is_dir($katalog)) {
            blad('Nie udało się utworzyć katalogu.', 500);
        }

        // Zapis przez plik tymczasowy: przerwane połączenie nie zostawia
        // uszkodzonego pliku strony.
        $tymczasowy = $sciezka . '.tmp';
        if (file_put_contents($tymczasowy, $tresc) === false || !rename($tymczasowy, $sciezka)) {
            @unlink($tymczasowy);
            blad('Nie udało się zapisać pliku. Sprawdź uprawnienia.', 500);
        }

        odpowiedz(['wersja' => wersjaPliku($sciezka)]);
        // no break

    case 'usun':
        $sciezka = sciezkaWewnatrz($KORZEN, (string) ($wejscie['sciezka'] ?? ''));
        if (is_file($sciezka) && !unlink($sciezka)) {
            blad('Nie udało się usunąć pliku.', 500);
        }
        // Po usunięciu ostatniego pliku (np. całej galerii) sprzątamy pusty
        // katalog, żeby nie został po nim adres bez strony. rmdir() i tak
        // odmówi usunięcia katalogu, w którym coś jest; korzenia nie ruszamy.
        $katalog = dirname($sciezka);
        if ($katalog !== $KORZEN && str_starts_with($katalog, $KORZEN . '/')) {
            @rmdir($katalog);
        }
        odpowiedz(['ok' => true]);
        // no break

    default:
        blad('Nieznane polecenie.');
}
