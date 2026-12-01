"""
Rysunek do animacji przy Pozostałej ofercie: assets/szkice/wies.svg.

Na kartce papieru ołówek rysuje rzut wsi widziany z góry: rzekę wpadającą
do jeziora, jezioro z falkami, drogę z mostem, drogę boczną, domy wzdłuż
dróg (prostokąt z kalenicą dachu), drzewa i pola z kreskowaniem. Kreski
powstają po kolei, a narysowany ołówek przesuwa się tam, gdzie właśnie
rysuje.

Uruchomienie z katalogu strony:  python3 narzedzia/rysuj-wies.py
Animację kresek prowadzi assets/klon.css (--d opóźnienie, --t czas kreski),
ruch ołówka: styl zapisany w samym rysunku (klasa olowek-wies).
"""
import math

SZER, WYS = 400, 490
WYJSCIE = 'assets/szkice/wies.svg'

kreski = []        # (start, czas, grubość, ścieżka, opis)
ruch = []          # (czas, x, y) położenia ołówka
zegar = [0.4]      # bieżący czas rysowania


def rysuj(sciezka, punkty, czas, grubosc=1.4, opis=None, przerwa=0.08):
    """Kreska rysowana od punktów[0] do punktów[-1]; ołówek przechodzi przez punkty."""
    t0 = zegar[0]
    kreski.append((t0, czas, grubosc, sciezka, opis))
    for i, (x, y) in enumerate(punkty):
        ruch.append((t0 + czas * i / max(1, len(punkty) - 1), x, y))
    zegar[0] = t0 + czas + przerwa


def splajn(punkty, gestosc=12):
    """Gładka linia przez punkty (Catmull-Rom), zwraca listę próbek."""
    wynik = []
    p = [punkty[0]] + punkty + [punkty[-1]]
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(gestosc):
            t = k / gestosc
            t2, t3 = t * t, t * t * t
            wynik.append(tuple(
                0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                       + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    wynik.append(punkty[-1])
    return wynik


def przesuniecie(probki, odl):
    """Linia równoległa w odległości odl (dodatnia: po lewej od kierunku)."""
    wynik = []
    for i, (x, y) in enumerate(probki):
        a = probki[max(0, i - 1)]
        b = probki[min(len(probki) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        wynik.append((x - dy / d * odl, y + dx / d * odl))
    return wynik


def linia(probki):
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in probki)


def kawalki(probki, wyklucz):
    """Dzieli linię na odcinki, pomijając próbki, dla których wyklucz(x, y)."""
    odcinki, biezacy = [], []
    for p in probki:
        if wyklucz(*p):
            if len(biezacy) > 1:
                odcinki.append(biezacy)
            biezacy = []
        else:
            biezacy.append(p)
    if len(biezacy) > 1:
        odcinki.append(biezacy)
    return odcinki


def odleglosc_od(probki):
    return lambda x, y: min(math.hypot(x - a, y - b) for a, b in probki)


# --- kartka papieru: obrys i cień grubości kartki
rysuj('M16 14 H384 V474 H16 Z', [(16, 14), (384, 14), (384, 474), (16, 474), (16, 14)], 0.9, 1.6, 'kartka papieru')
rysuj('M388 20 V478 H22', [(388, 20), (388, 478), (22, 478)], 0.4, 1.0, 'cień kartki')

# --- droga główna (od dołu z lewej do góry z prawej) i rzeka
droga = splajn([(30, 470), (95, 400), (160, 340), (205, 290), (250, 220), (300, 150), (360, 60), (380, 24)])
rzeka = splajn([(18, 150), (70, 168), (125, 215), (175, 272), (225, 322), (262, 360)])
do_drogi = odleglosc_od(droga)
for strona in (5, -5):
    for odc in kawalki(przesuniecie(rzeka, strona), lambda x, y: do_drogi(x, y) < 14):
        rysuj(linia(odc), [odc[0], odc[len(odc) // 2], odc[-1]], 0.5, 1.5, 'brzeg rzeki' if strona > 0 else None)

# --- jezioro: nieregularny brzeg i falki
SX, SY = 316, 398
brzeg = []
for k in range(73):
    t = 2 * math.pi * k / 72
    r = 1 + 0.09 * math.sin(3 * t + 0.6) + 0.05 * math.cos(5 * t)
    brzeg.append((SX + 64 * r * math.cos(t), SY + 44 * r * math.sin(t)))
rysuj(linia(brzeg) + 'Z', brzeg[::12] + [brzeg[0]], 0.9, 1.6, 'brzeg jeziora')
for dx, dy, w in [(-22, -10, 16), (8, 6, 20), (-6, 20, 14), (24, -16, 12)]:
    x, y = SX + dx, SY + dy
    rysuj(f'M{x - w / 2:.1f} {y:.1f} q{w / 4:.1f} -3 {w / 2:.1f} 0 t{w / 2:.1f} 0', [(x - w / 2, y), (x + w / 2, y)], 0.12, 1.0, 'falki na jeziorze' if dx == -22 else None, 0.04)

# --- droga główna: dwie krawędzie i most nad rzeką
for strona in (6.5, -6.5):
    kraw = przesuniecie(droga, strona)
    rysuj(linia(kraw), [kraw[0], kraw[len(kraw) // 3], kraw[2 * len(kraw) // 3], kraw[-1]], 0.75, 1.6, 'droga główna' if strona > 0 else None)
krzyz = min(droga, key=lambda p: min(math.hypot(p[0] - a, p[1] - b) for a, b in rzeka))
i = droga.index(krzyz)
mx = przesuniecie(droga[i - 2:i + 3], 10)
my = przesuniecie(droga[i - 2:i + 3], -10)
rysuj(linia(mx) + ' ' + linia(my), [mx[0], my[-1]], 0.25, 1.8, 'most: balustrady')

# --- droga boczna nad jezioro
boczna = splajn([droga[int(len(droga) * 0.22)], (140, 420), (205, 440), (252, 430)])
for strona in (4.5, -4.5):
    kraw = przesuniecie(boczna, strona)
    rysuj(linia(kraw), [kraw[0], kraw[-1]], 0.35, 1.3, 'droga boczna' if strona > 0 else None)

# --- domy wzdłuż dróg: rzut dachu dwuspadowego (prostokąt i kalenica)
def dom(x, y, kat, dl=19, sz=12, opis=None):
    c, s = math.cos(kat), math.sin(kat)
    rog = [(-dl / 2, -sz / 2), (dl / 2, -sz / 2), (dl / 2, sz / 2), (-dl / 2, sz / 2)]
    pkt = [(x + a * c - b * s, y + a * s + b * c) for a, b in rog]
    obrys = 'M' + ' L'.join(f'{px:.1f} {py:.1f}' for px, py in pkt) + 'Z'
    k1 = (x - dl / 2 * c, y - dl / 2 * s)
    k2 = (x + dl / 2 * c, y + dl / 2 * s)
    kalenica = f'M{k1[0]:.1f} {k1[1]:.1f} L{k2[0]:.1f} {k2[1]:.1f}'
    rysuj(obrys + ' ' + kalenica, pkt + [pkt[0], k2], 0.22, 1.4, opis, 0.05)


do_rzeki = odleglosc_od(rzeka)
pierwszy = True
for idx, strona in [(4, 1), (8, -1), (13, 1), (18, -1), (24, 1), (31, -1), (37, 1), (43, -1), (50, 1), (56, -1), (62, 1), (68, -1), (74, 1)]:
    if idx + 1 >= len(droga):
        continue
    (x, y), (x2, y2) = droga[idx], droga[idx + 1]
    kat = math.atan2(y2 - y, x2 - x)
    ox, oy = -math.sin(kat) * 24 * strona, math.cos(kat) * 24 * strona
    hx, hy = x + ox, y + oy
    if do_rzeki(hx, hy) < 22 or math.hypot(hx - SX, (hy - SY) * 1.4) < 80 or not (28 < hx < 372 and 26 < hy < 462):
        continue
    dom(hx, hy, kat, opis='domy wzdłuż drogi' if pierwszy else None)
    pierwszy = False
for t, strona in [(0.35, -1), (0.6, 1), (0.8, -1)]:
    j = int(t * (len(boczna) - 1))
    (x, y), (x2, y2) = boczna[j], boczna[j + 1]
    kat = math.atan2(y2 - y, x2 - x)
    dom(x - math.sin(kat) * 18 * strona, y + math.cos(kat) * 18 * strona, kat, 16, 10)

# --- drzewa: koła z kreską w środku, przy jeziorze i przy rzece
pierwsze = True
for x, y in [(250, 336), (272, 324), (366, 344), (382, 368), (350, 452), (296, 460), (60, 205), (84, 232), (44, 236),
                (118, 262), (330, 250), (352, 272), (60, 330), (40, 360)]:
    r = 6.5 if (x + y) % 3 else 5
    rysuj(f'M{x - r} {y} a{r} {r} 0 1 0 {2 * r} 0 a{r} {r} 0 1 0 {-2 * r} 0 M{x - 2} {y + 1} l3 -2',
          [(x - r, y), (x + r, y), (x - r, y)], 0.12, 1.2, 'drzewa' if pierwsze else None, 0.03)
    pierwsze = False

# --- pola z kreskowaniem (u góry, nad rzeką)
pola = [[(40, 40), (120, 34), (128, 100), (46, 112)], [(130, 34), (215, 30), (205, 88), (136, 98)]]
for n, pole in enumerate(pola):
    rysuj('M' + ' L'.join(f'{x} {y}' for x, y in pole) + 'Z', pole + [pole[0]], 0.35, 1.3, 'pola' if n == 0 else None)
    (a, b, c, d) = pole
    kresk = []
    for k in range(1, 7):
        t = k / 7
        p = (a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t)
        q = (b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t)
        kresk.append(f'M{p[0] + 3:.1f} {p[1]:.1f} L{q[0] - 3:.1f} {q[1]:.1f}')
    rysuj(' '.join(kresk), [a, c], 0.45, 0.9, 'kreskowanie pola' if n == 0 else None)

# Całe rysowanie skalowane do zadanego czasu (kreski i ruch ołówka razem)
CZAS_RYSOWANIA = 7.0
skala = CZAS_RYSOWANIA / zegar[0]
kreski = [(t0 * skala, czas * skala, g, sc, o) for t0, czas, g, sc, o in kreski]
ruch = [(t * skala, x, y) for t, x, y in ruch]
KONIEC = zegar[0] * skala

# --- ruch ołówka: klatki kluczowe; na końcu odsuwa się w róg kartki
ruch.sort()
ruch.append((KONIEC + 0.6, 360, 450))
klatki = []
for t, x, y in ruch:
    procent = 100 * t / (KONIEC + 0.6)
    klatki.append(f'    {procent:.2f}% {{ transform: translate({x:.1f}px, {y:.1f}px); }}')
x0, y0 = ruch[0][1], ruch[0][2]

sciezki = []
for t0, czas, grubosc, sciezka, opis in kreski:
    if opis:
        sciezki.append(f'  <!-- {opis} -->')
    sciezki.append(f'  <path style="--d:{t0:.2f}s; --t:{czas:.2f}s" stroke-width="{grubosc}" pathLength="1" d="{sciezka}"/>')

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SZER} {WYS}" class="kreski" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="--e: linear">
<!-- Pozostała oferta: na kartce papieru ołówek rysuje rzut wsi z góry,
     rzeka, jezioro, droga z mostem, domy, drzewa i pola. Kreski powstają
     po kolei, ołówek przesuwa się tam, gdzie rysuje.
     Rysunek generuje narzedzia/rysuj-wies.py. -->
<style>
  .olowek-wies {{ transform-box: view-box; transform-origin: 0 0; transform: translate({x0:.1f}px, {y0:.1f}px); opacity: 0; }}
  .szkic-nakladka.rysuj .olowek-wies {{ opacity: 1; animation: olowek-wies {KONIEC + 0.6:.2f}s linear forwards; }}
  @keyframes olowek-wies {{
{chr(10).join(klatki)}
  }}
</style>
<defs>
  <clipPath id="wies-kartka"><rect x="17" y="15" width="366" height="458"/></clipPath>
</defs>
<g stroke="#2b2b2b">
{chr(10).join(sciezki[:4])}
</g>
<!-- rysunek wsi przycięty do wnętrza kartki -->
<g stroke="#2b2b2b" clip-path="url(#wies-kartka)">
{chr(10).join(sciezki[4:])}
</g>
<!-- ołówek: grot w punkcie (0, 0), korpus ku górze w prawo -->
<g class="olowek-wies">
  <g class="bez-rysowania" transform="rotate(-50)" stroke="#2b2b2b" stroke-width="1.3">
    <path fill="#fff" d="M0 0 L16 -5 H70 Q78 -5 78 0 Q78 5 70 5 H16 Z"/>
    <path d="M16 -5 V5 M62 -5 V5 M66 -5 V5 M16 -1.7 H62 M16 1.7 H62"/>
    <path fill="#2b2b2b" d="M0 0 L5 -1.6 V1.6 Z"/>
  </g>
</g>
</svg>
'''
with open(WYJSCIE, 'w') as f:
    f.write(svg)
print(f'{WYJSCIE}: {len(svg) // 1024} KB, kresek {len(kreski)}, rysowanie trwa {KONIEC:.1f} s')
