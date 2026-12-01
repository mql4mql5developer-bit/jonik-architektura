"""
Zamienia zeskanowany rysunek architektoniczny (JPG/PNG) na SVG do animacji
"rysowania" na stronie: najpierw grube ściany, potem cienkie linie, na końcu
czerwone zmiany adaptacji. Napisy i liczby są pomijane (opcja --z-tekstem
dołącza je jako ostatnią warstwę). W każdej warstwie elementy idą od
największych do najmniejszych.

Jak to działa:
  1. Wycinek obrazu dzielony jest na maski: czerwień, grube elementy
     (ściany, fundamenty), cienkie linie i drobne elementy (tekst, liczby).
  2. Każda maska jest obrysowywana (kontury z otworami) i upraszczana.
  3. Kontury trafiają do kilkudziesięciu ścieżek <path>; każda ma klasę
     warstwy i opóźnienie --d. Animację prowadzi CSS w assets/klon.css.

Plik SVG wyświetlony bez animacji (np. bez JavaScriptu) pokazuje gotowy
rysunek, bo kolory wypełnień są zapisane w atrybutach.

Wymaga: pip install opencv-python-headless numpy

Uruchomienie z katalogu strony (przykład z rysunkiem dla Adaptacji):
  python3 narzedzia/szkic-z-rysunku.py \\
      assets/realizacje/adaptacje-projektow-powtarzalnych/adaptacje-projektow-powtarzalnych-02.jpg \\
      assets/szkice/rzut.svg --wycinek 290,320,1540,1225
"""
import argparse

import cv2
import numpy as np

KOLORY = {'sciany': '#1f1f1f', 'linie': '#3b3f42', 'czerwone': '#d0312d', 'tekst': '#4a4f52'}

# Etapy animacji: [początek, czas trwania całej warstwy] w sekundach
ETAPY = {'sciany': (0.0, 1.8), 'linie': (1.4, 2.4), 'czerwone': (3.4, 1.8), 'tekst': (4.8, 1.4)}


def maski(obraz, grubosc, prog):
    b, g, r = [obraz[:, :, i].astype(int) for i in range(3)]
    szary = cv2.cvtColor(obraz, cv2.COLOR_BGR2GRAY)

    czerwien = ((r > 130) & (r - g > 45) & (r - b > 45)).astype(np.uint8) * 255
    ciemne = ((szary < prog) & (czerwien == 0)).astype(np.uint8) * 255

    # Grube elementy: to, co przetrwa otwarcie morfologiczne elementem
    # większym niż grubość zwykłej linii i tekstu
    jadro = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grubosc, grubosc))
    grube = cv2.morphologyEx(ciemne, cv2.MORPH_OPEN, jadro)
    grube = cv2.bitwise_and(cv2.dilate(grube, np.ones((3, 3), np.uint8)), ciemne)
    cienkie = cv2.bitwise_and(ciemne, cv2.bitwise_not(grube))
    # Skan w JPG rwie cienkie linie na kawałki; domknięcie skleja przerwy
    domkniecie = np.ones((2, 2), np.uint8)
    cienkie = cv2.morphologyEx(cienkie, cv2.MORPH_CLOSE, domkniecie)
    czerwien = cv2.morphologyEx(czerwien, cv2.MORPH_CLOSE, domkniecie)
    return grube, cienkie, czerwien


def rozdziel_drobne(maska, prog):
    """Drobne składowe (litery, cyfry) osobno od linii."""
    n, etykiety, staty, _ = cv2.connectedComponentsWithStats(maska, connectivity=8)
    drobne = np.zeros_like(maska)
    duze = np.zeros_like(maska)
    for i in range(1, n):
        x, y, w, h, pole = staty[i]
        if pole < 6:
            continue  # pył ze skanu
        cel = drobne if max(w, h) < prog else duze
        cel[etykiety == i] = 255
    return duze, drobne


def same_linie(maska, dlugosc, prog_ksztaltu):
    """
    Zostawia z maski tylko linie: odcinki dłuższe niż `dlugosc` pod dowolnym
    kątem (otwarcie morfologiczne elementem w kształcie odcinka, co 15°),
    oraz większe kształty, które nie są odcinkami (łuki drzwi, meble,
    okręgi). Litery i cyfry, także te dotykające linii wymiarowych, wypadają,
    bo ich kreski są krótsze niż `dlugosc`.
    """
    liniowe = np.zeros_like(maska)
    for kat in range(0, 180, 15):
        jadro = np.zeros((dlugosc, dlugosc), np.uint8)
        srodek = dlugosc // 2
        dx = int(round(np.cos(np.radians(kat)) * srodek))
        dy = int(round(np.sin(np.radians(kat)) * srodek))
        cv2.line(jadro, (srodek - dx, srodek - dy), (srodek + dx, srodek + dy), 1, 1)
        liniowe = cv2.bitwise_or(liniowe, cv2.morphologyEx(maska, cv2.MORPH_OPEN, jadro))
    liniowe = cv2.bitwise_and(cv2.dilate(liniowe, np.ones((3, 3), np.uint8)), maska)

    reszta = cv2.bitwise_and(maska, cv2.bitwise_not(liniowe))
    duze, _ = rozdziel_drobne(reszta, prog_ksztaltu)
    return cv2.bitwise_or(liniowe, duze)


def tylko_w_obrysie(maska, wielokat, margines, tylko_proste=False):
    """Zostawia składowe, których środek leży w obrysie budynku (z marginesem).
    Usuwa znaczniki poziomów, linie wymiarowe i odnośniki do opisów wokół
    rysunku. Długie linie (np. teren) zostają, bo ich środek jest w obrysie."""
    n, etykiety, staty, srodki = cv2.connectedComponentsWithStats(maska, connectivity=8)
    wynik = np.zeros_like(maska)
    kontur = np.array(wielokat, np.float32).reshape(-1, 1, 2)
    for i in range(1, n):
        x, y = srodki[i]
        w, h = staty[i][2], staty[i][3]
        w_srodku = cv2.pointPolygonTest(kontur, (float(x), float(y)), True) >= -margines
        # tylko_proste: poza obrysem usuwane są wyłącznie krótkie kreski
        # poziome i pionowe, a np. ukośne krzyżyki zostają
        prosta = min(w, h) < 9 and max(w, h) < 140
        if not prosta and max(w, h) < 140:
            # znacznik „+” (pozioma i pionowa kreska): prawie wszystkie piksele
            # leżą na wierszu lub kolumnie, gdzie jest ich najwięcej; „×” nie
            bx, by = staty[i][0], staty[i][1]
            wycinek = etykiety[by:by + h, bx:bx + w] == i
            wiersz = int(np.argmax(wycinek.sum(axis=1)))
            kolumna = int(np.argmax(wycinek.sum(axis=0)))
            na_krzyzu = wycinek[max(0, wiersz - 3):wiersz + 4, :].sum() + wycinek[:, max(0, kolumna - 3):kolumna + 4].sum()
            prosta = na_krzyzu >= 0.9 * wycinek.sum()
        if w_srodku or (tylko_proste and not prosta):
            wynik[etykiety == i] = 255
    return wynik


def kontury(maska, eps):
    """Składowe jako listy konturów (zewnętrzny + otwory), od największych."""
    wynik = []
    cs, hier = cv2.findContours(maska, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    if hier is None:
        return wynik
    hier = hier[0]
    for i, c in enumerate(cs):
        if hier[i][3] != -1:
            continue  # otwór, dołączany do rodzica
        grupa = [c]
        j = hier[i][2]
        while j != -1:
            grupa.append(cs[j])
            j = hier[j][0]
        x, y, w, h = cv2.boundingRect(c)
        if w * h < 4:
            continue
        uproszczone = [cv2.approxPolyDP(k, eps, True) for k in grupa]
        uproszczone = [k for k in uproszczone if len(k) >= 2]
        if uproszczone:
            wynik.append((max(w, h) * 4 + w * h / 50, uproszczone))
    wynik.sort(key=lambda t: -t[0])
    return [k for _, k in wynik]


def sciezka(grupy):
    czesci = []
    for grupa in grupy:
        for k in grupa:
            pkt = k.reshape(-1, 2)
            czesci.append('M' + ' '.join(f'{x} {y}' for x, y in pkt) + 'Z')
    return ''.join(czesci)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('wejscie')
    a.add_argument('wyjscie')
    a.add_argument('--wycinek', required=True, help='x1,y1,x2,y2 w pikselach obrazu')
    a.add_argument('--prog', type=int, default=170, help='jasność (0-255), poniżej której piksel jest kreską')
    a.add_argument('--grubosc', type=int, default=7, help='grubość, od której element jest „ścianą”')
    a.add_argument('--tekst', type=int, default=30, help='maks. rozmiar znaku tekstu w pikselach')
    a.add_argument('--paczki', type=int, default=22, help='liczba ścieżek na warstwę')
    a.add_argument('--odcinek', type=int, default=25, help='min. długość kreski uznanej za linię (dłuższa niż kreski liter)')
    a.add_argument('--ksztalt', type=int, default=40, help='min. rozmiar kształtu innego niż odcinek (łuk, mebel)')
    a.add_argument('--pogrubienie', type=int, default=0, help='poszerzenie czarnych linii w pikselach skanu')
    a.add_argument('--kolor-linii', default='', help='kolor ścian i linii zamiast domyślnych, np. #111111')
    a.add_argument('--obrys', default='', help='wielokąt budynku "x,y;x,y;…" (w pikselach wycinka); czarne elementy poza nim są pomijane')
    a.add_argument('--margines', type=float, default=20, help='margines wokół obrysu w pikselach')
    a.add_argument('--z-tekstem', action='store_true', help='dołącz napisy i liczby jako ostatnią warstwę')
    a.add_argument('--eps', type=float, default=0.8, help='dokładność upraszczania konturów')
    arg = a.parse_args()

    x1, y1, x2, y2 = map(int, arg.wycinek.split(','))
    obraz = cv2.imread(arg.wejscie)[y1:y2, x1:x2]
    szer, wys = x2 - x1, y2 - y1

    grube, cienkie, czerwien = maski(obraz, arg.grubosc, arg.prog)

    if arg.z_tekstem:
        linie, tekst_c = rozdziel_drobne(cienkie, arg.tekst)
        czerwone, tekst_r = rozdziel_drobne(czerwien, arg.tekst)
    else:
        linie = same_linie(cienkie, arg.odcinek, arg.ksztalt)
        czerwone = same_linie(czerwien, arg.odcinek, arg.ksztalt)
        tekst_c = tekst_r = np.zeros_like(cienkie)

    if arg.obrys:
        wielokat = [tuple(map(float, p.split(','))) for p in arg.obrys.split(';')]
        grube = tylko_w_obrysie(grube, wielokat, arg.margines)
        linie = tylko_w_obrysie(linie, wielokat, arg.margines)
        czerwone = tylko_w_obrysie(czerwone, wielokat, arg.margines, tylko_proste=True)

    if arg.pogrubienie:
        # Cieńsze skany: czarne linie poszerzone (już po odsianiu napisów),
        # żeby były wyraźne po zmniejszeniu rysunku na stronie
        jadro = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * arg.pogrubienie + 1,) * 2)
        grube = cv2.dilate(grube, jadro)
        linie = cv2.bitwise_and(cv2.dilate(linie, jadro), cv2.bitwise_not(grube))
    tekst = cv2.bitwise_or(tekst_c, tekst_r)

    warstwy = {
        'sciany': kontury(grube, arg.eps),
        'linie': kontury(linie, arg.eps),
        'czerwone': kontury(czerwone, arg.eps),
    }
    # Napisy i liczby domyślnie pomijamy: na stronie rysunek pokazuje same linie
    if arg.z_tekstem:
        warstwy['tekst_c'] = kontury(tekst_c, arg.eps)
        warstwy['tekst_r'] = kontury(tekst_r, arg.eps)

    sciezki = []
    for nazwa, grupy in warstwy.items():
        etap = 'tekst' if nazwa.startswith('tekst') else nazwa
        kolor = KOLORY['czerwone'] if nazwa == 'tekst_r' else KOLORY[etap]
        if arg.kolor_linii and etap in ('sciany', 'linie'):
            kolor = arg.kolor_linii
        if not grupy:
            continue
        start, czas = ETAPY[etap]
        n = min(arg.paczki, len(grupy))
        # Paczki: pierwsze (największe elementy) mniejsze, żeby główny obrys
        # rysował się osobno i od razu
        granice = np.unique(np.round(np.linspace(0, 1, n + 1) ** 1.6 * len(grupy)).astype(int))
        for i in range(len(granice) - 1):
            kawalek = grupy[granice[i]:granice[i + 1]]
            if not kawalek:
                continue
            opoznienie = start + czas * i / max(1, len(granice) - 1)
            sciezki.append(
                f'<path class="k-{etap}" style="--d:{opoznienie:.2f}s" pathLength="1" '
                f'fill="{kolor}" stroke="{kolor}" d="{sciezka(kawalek)}"/>'
            )

    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {szer} {wys}" '
        f'fill-rule="evenodd" stroke-width="0" stroke-linejoin="round" aria-hidden="true" focusable="false">\n' + '\n'.join(sciezki) + '\n</svg>\n'
    )
    with open(arg.wyjscie, 'w') as f:
        f.write(svg)
    liczby = {k: len(v) for k, v in warstwy.items()}
    print(f'{arg.wyjscie}: {len(svg) // 1024} KB, ścieżek {len(sciezki)}, elementów {liczby}')


if __name__ == '__main__':
    main()
