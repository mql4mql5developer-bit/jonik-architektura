"""
Rysunek do animacji przy Obszarze działania: assets/szkice/mapa.svg.

Z mapy assets/obrazy/mapa-obszaru.png wyodrębnia obrysy pięciu powiatów
(po kolorze wypełnienia) i położenie miast (kolorowe kropki), a następnie
zapisuje je jako ołówkowe kreski: każdy powiat w osobnej grupie, która
w animacji spada z góry i układa się na swoim miejscu jak element puzzli.
Rysunek ma ten sam układ współrzędnych co mapa (904 x 652), więc ułożone
powiaty dokładnie pokrywają się ze zdjęciem, które pojawia się po nich.

Wymaga: pip install opencv-python-headless numpy
Uruchomienie z katalogu strony:  python3 narzedzia/rysuj-mape.py
Animację spadania obsługuje klasa spadanie w assets/klon.css.
"""
import cv2
import numpy as np

MAPA = 'assets/obrazy/mapa-obszaru.png'
WYJSCIE = 'assets/szkice/mapa.svg'

# Kolejność spadania: od zachodu, na końcu powiat z siedzibą biura
POWIATY = [
    ('zgorzelecki', (117, 176, 191), -9),
    ('lubański', (125, 190, 207), 7),
    ('lwówecki', (6, 127, 166), -6),
    ('legnicki', (82, 170, 197), 8),
    ('bolesławiecki', (194, 222, 231), -5),
]
# Miasta z mapy: nazwa, przybliżone położenie, czy siedziba powiatu (większe
# kółko). Położenie jest dociągane do kropki wykrytej na mapie, jeśli jest blisko.
MIASTA = [
    ('Osiecznica', 373, 200, False), ('Gromadka', 522, 179, False), ('Bolesławiec', 436, 245, True),
    ('Warta Bolesławiecka', 482, 268, False), ('Węgliniec', 288, 230, False), ('Zgorzelec', 192, 325, True),
    ('Zawidów', 217, 412, False), ('Bogatynia', 172, 495, False), ('Lubań', 316, 346, True),
    ('Olszyna', 355, 382, False), ('Leśna', 305, 412, False), ('Świeradów-Zdrój', 335, 491, False),
    ('Gryfów Śląski', 370, 410, False), ('Mirsk', 357, 450, False), ('Lwówek Śląski', 446, 352, True),
    ('Chojnów', 599, 238, False), ('Miłkowice', 657, 251, False), ('Legnica', 700, 286, True),
    ('Krotoszyce', 645, 323, False), ('Prochowice', 786, 239, False), ('Ruja', 808, 308, False),
]
TYLKO_GLOWNE = True
# Podpisy głównych miast: położenie napisu (środek, linia bazowa), jak na mapie
PODPISY = {
    'Zgorzelec': (178, 310), 'Lubań': (316, 334), 'Lwówek Śląski': (447, 380),
    'Bolesławiec': (455, 231), 'Legnica': (700, 275), 'Nowogrodziec': (366, 298),
}
ODSTEP = 0.55   # s między kolejnymi powiatami
SPADEK = 1.0    # s trwania spadku jednego powiatu


def maska_koloru(rgb, kolor, tolerancja=11):
    odl = np.sqrt(((rgb.astype(int) - np.array(kolor)) ** 2).sum(axis=2))
    m = (odl < tolerancja).astype(np.uint8) * 255
    # napisy i kropki miast zostawiają dziury, a krawędzie mają cień:
    # domknięcie i wypełnienie największego konturu
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    kontury, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    najwiekszy = max(kontury, key=cv2.contourArea)
    pelna = np.zeros_like(m)
    cv2.drawContours(pelna, [najwiekszy], -1, 255, -1)
    return pelna, najwiekszy


def main():
    obraz = cv2.imread(MAPA, cv2.IMREAD_UNCHANGED)
    rgb = cv2.cvtColor(obraz[:, :, :3], cv2.COLOR_BGR2RGB)
    wys, szer = rgb.shape[:2]

    # Miasta: czerwone kółka (siedziby powiatów) i fioletowe kropki
    r, g, b = [rgb[:, :, i].astype(int) for i in range(3)]
    kropki = (((r > 170) & (g < 110) & (b > 110)) | ((r > 200) & (g < 120) & (b < 120))).astype(np.uint8) * 255
    n, _, staty, srodki = cv2.connectedComponentsWithStats(kropki)
    wykryte = [(float(x), float(y)) for (x, y), (_, _, w, h, pole) in zip(srodki[1:], staty[1:]) if 12 <= pole <= 400]
    miasta = []
    for nazwa_m, x, y, siedziba in MIASTA:
        blisko = [p for p in wykryte if (p[0] - x) ** 2 + (p[1] - y) ** 2 < 14 ** 2]
        if blisko:
            x, y = min(blisko, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2)
        miasta.append((x, y, siedziba, nazwa_m))

    grupy = []
    for i, (nazwa, kolor, obrot) in enumerate(POWIATY):
        maska, kontur = maska_koloru(rgb, kolor)
        uproszczony = cv2.approxPolyDP(kontur, 1.2, True).reshape(-1, 2)
        obrys = 'M' + ' '.join(f'{x} {y}' for x, y in uproszczony) + 'Z'
        start = i * ODSTEP

        punkty = []
        podpisy = []
        for x, y, siedziba, nazwa_m in miasta:
            # Na rysunku tylko główne miasta (siedziby powiatów); pozostałe
            # zostają na liście, żeby łatwo je przywrócić (TYLKO_GLOWNE = False)
            if TYLKO_GLOWNE and not siedziba:
                continue
            if maska[int(round(y)), int(round(x))]:
                rr = 6 if siedziba else 3.5   # siedziby powiatów większe
                punkty.append(f'M{x - rr:.1f} {y:.1f} a{rr} {rr} 0 1 0 {2 * rr} 0 a{rr} {rr} 0 1 0 {-2 * rr} 0')
                if nazwa_m in PODPISY:
                    podpisy.append(nazwa_m)
                if rr == 6:
                    punkty.append(f'M{x - 1.6:.1f} {y:.1f} a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0')

        sciezki = [
            f'<path style="--d:{start:.2f}s" stroke-width="3" pathLength="1" d="{obrys}"/>',
        ]
        if punkty:
            sciezki.append(f'<path style="--d:{start + 0.3:.2f}s" stroke-width="1.8" pathLength="1" d="{" ".join(punkty)}"/>')
        if nazwa == 'bolesławiecki':
            # pinezka siedziby biura w Nowogrodźcu
            sciezki.append(
                f'<path style="--d:{start + 0.5:.2f}s" stroke-width="2.4" pathLength="1" '
                'd="M363 268 C352 250 346 241 346 232 A17 17 0 1 1 380 232 C380 241 374 250 363 268 Z '
                'M357 232 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0"/>'
            )
        if nazwa == 'bolesławiecki':
            podpisy.append('Nowogrodziec')
        for nazwa_m in podpisy:
            tx, ty = PODPISY[nazwa_m]
            sciezki.append(f'<text class="podpis-miasta" x="{tx}" y="{ty}">{nazwa_m}</text>')
        wnetrze = '\n    '.join(sciezki)
        grupy.append(
            f'  <!-- powiat {nazwa} -->\n'
            f'  <g class="spadanie" style="--d-ruch:{start:.2f}s; --czas-ruchu:{SPADEK}s; --obrot:{obrot}deg">\n'
            f'    {wnetrze}\n  </g>'
        )

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {szer} {wys}" class="kreski" fill="none" stroke="#2b2b2b" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
<style>
  .podpis-miasta {{ font-family: 'Jost', sans-serif; font-weight: 400; font-size: 21px; fill: #2b2b2b; stroke: none; text-anchor: middle; }}
</style>
<!-- Obszar działania: obrysy powiatów z punktami i podpisami głównych miast, które spadają
     z góry i układają się jak puzzle. Ten sam układ co mapa-obszaru.png.
     Rysunek generuje narzedzia/rysuj-mape.py. -->
{chr(10).join(grupy)}
</svg>
'''
    with open(WYJSCIE, 'w') as f:
        f.write(svg)
    koniec = (len(POWIATY) - 1) * ODSTEP + SPADEK
    print(f'{WYJSCIE}: {len(svg) // 1024} KB, miast {len(miasta)}, ostatni powiat ląduje po {koniec:.2f} s')


if __name__ == '__main__':
    main()
