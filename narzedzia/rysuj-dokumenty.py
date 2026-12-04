"""
Rysunek do animacji przy Pozostałej ofercie: assets/szkice/dokumenty.svg.

Stos kartek z dokumentami. Ołówek pisze w nagłówku górnej kartki słowo
(Wniosek, Podanie, Pozwolenie, Ekspertyza, Badanie) i je podkreśla, po
czym kartka odlatuje, a ołówek przechodzi do nagłówka następnej. Ostatnia
kartka zostaje. Litery są rysowane jedną kreską, jak pismo odręczne.

Uruchomienie z katalogu strony:  python3 narzedzia/rysuj-dokumenty.py
Animację kresek prowadzi assets/klon.css (--d, --t), odlot kartek klasa
odlot, ruch ołówka styl zapisany w samym rysunku (klasa olowek-dokumenty).
"""
import re

SZER, WYS = 400, 490
WYJSCIE = 'assets/szkice/dokumenty.svg'
SLOWA = ['Wniosek', 'Podanie', 'Pozwolenie', 'Ekspertyza', 'Badanie']

# Litery jedną kreską: linia bazowa y = 0, małe litery do -6, wielkie do -10.
# (ścieżka, szerokość)
LITERY = {
    'W': ('M0 -10 L2.5 0 L5 -7 L7.5 0 L10 -10', 10),
    'P': ('M0 0 V-10 H3.8 Q6.4 -10 6.4 -7.3 Q6.4 -4.6 3.8 -4.6 H0', 6.6),
    'E': ('M5.6 -10 H0 V0 H5.6 M0 -5 H4.6', 5.8),
    'B': ('M0 0 V-10 H3.6 Q6 -10 6 -7.6 Q6 -5.2 3.6 -5.2 H0 M3.6 -5.2 Q6.6 -5.2 6.6 -2.6 Q6.6 0 3.8 0 H0', 6.8),
    'n': ('M0 -6 V0 M0 -3.5 Q0 -6 2.5 -6 Q5 -6 5 -3.5 V0', 5),
    'i': ('M0 -6 V0 M0 -8.8 V-8.5', 0.5),
    'o': ('M2.75 -6 Q0 -6 0 -3 Q0 0 2.75 0 Q5.5 0 5.5 -3 Q5.5 -6 2.75 -6 Z', 5.5),
    's': ('M4.6 -5.2 Q3.8 -6 2.4 -6 Q0.4 -6 0.4 -4.4 Q0.4 -3 2.5 -2.8 Q4.8 -2.6 4.8 -1.3 Q4.8 0 2.6 0 Q1 0 0 -0.9', 4.8),
    'e': ('M0.2 -3 H5.2 Q5.2 -6 2.7 -6 Q0 -6 0 -3 Q0 0 2.8 0 Q4.4 0 5.2 -1', 5.2),
    'k': ('M0 -10 V0 M4.6 -6 L0 -2.2 M1.6 -3.4 L5 0', 5),
    'd': ('M5 -10 V0 M5 -3 Q5 -6 2.6 -6 Q0 -6 0 -3 Q0 0 2.6 0 Q5 0 5 -3', 5),
    'a': ('M5 -6 V0 M5 -3 Q5 -6 2.6 -6 Q0 -6 0 -3 Q0 0 2.6 0 Q5 0 5 -3', 5),
    'z': ('M0.3 -6 H5 L0 0 H5', 5),
    'w': ('M0 -6 L1.8 0 L3.6 -4.5 L5.4 0 L7.2 -6', 7.2),
    'l': ('M0 -10 V0', 0.5),
    'p': ('M0 -6 V3.4 M0 -3 Q0 -6 2.6 -6 Q5 -6 5 -3 Q5 0 2.6 0 Q0 0 0 -3', 5),
    'r': ('M0 -6 V0 M0 -3.5 Q0.5 -6 3.6 -6', 3.6),
    't': ('M1.4 -9 V-1 Q1.4 0 3 0 M0 -6 H3.4', 3.4),
    'y': ('M0 -6 L2.6 0 M5.2 -6 L1.6 3.2 Q1.1 4.2 0 4', 5.2),
}
ODSTEP_LITER = 1.6
SKALA = 2.7          # wysokość wielkiej litery 27 px

LITERA_CZAS = 0.11   # s na literę
KARTKI = len(SLOWA)
PRZESUNIECIE = 4     # przesunięcie kolejnych kartek w stosie


def przesun(sciezka, dx, dy, skala):
    def jedno(m):
        cmd, reszta = m.group(1), m.group(2)
        if cmd == 'Z':
            return 'Z '
        liczby = [float(v) for v in reszta.split()]
        if cmd in 'MLQ':
            liczby = [v * skala + (dx if k % 2 == 0 else dy) for k, v in enumerate(liczby)]
        elif cmd == 'H':
            liczby = [v * skala + dx for v in liczby]
        elif cmd == 'V':
            liczby = [v * skala + dy for v in liczby]
        return cmd + ' '.join(f'{v:.1f}' for v in liczby) + ' '
    return re.sub(r'([MLQHVZ])([^MLQHVZ]*)', jedno, sciezka).strip()


def punkty_sciezki(sciezka):
    """Pierwszy i ostatni punkt ścieżki (dla ruchu ołówka)."""
    liczby = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', sciezka)]
    return (liczby[0], liczby[1]), (liczby[-2], liczby[-1])


kartki = []        # treść grup kartek (od spodu stosu do góry)
ruch = []          # (czas, x, y) ołówka
czas = 0.9         # pisanie zaczyna się po pojawieniu stosu

# Kartka i (0 = górna) leży o i * PRZESUNIECIE niżej i w prawo; górną piszemy pierwszą
for i, slowo in enumerate(SLOWA):
    ox = oy = i * PRZESUNIECIE
    x0, y0, x1, y1 = 46 + ox, 34 + oy, 344 + ox, 444 + oy
    elementy = [
        f'<path style="--d:0s; --t:0.3s" fill="#fff" stroke="none" pathLength="1" d="M{x0} {y0} H{x1} V{y1} H{x0} Z"/>',
        f'<path style="--d:0s; --t:0.5s" stroke-width="1.6" pathLength="1" d="M{x0} {y0} H{x1} V{y1} H{x0} Z"/>',
    ]
    # treść dokumentu: szare linie tekstu
    linie = []
    for k, dl in enumerate([0.92, 0.86, 0.95, 0.7, 0.9, 0.82, 0.93, 0.6, 0.88, 0.9, 0.75, 0.5]):
        y = y0 + 128 + k * 22
        linie.append(f'M{x0 + 30} {y} H{x0 + 30 + (x1 - x0 - 60) * dl:.0f}')
    linie.append(f'M{x1 - 120} {y1 - 34} H{x1 - 30}')   # miejsce na podpis
    elementy.append(f'<path style="--d:0.3s; --t:0.5s" stroke="#b9c0c3" stroke-width="1.4" pathLength="1" d="{" ".join(linie)}"/>')

    # nagłówek: słowo pisane literami, potem podkreślenie
    x, y = x0 + 30, y0 + 66
    poczatek = czas
    for znak in slowo:
        sciezka, szer = LITERY[znak]
        s = przesun(sciezka, x, y, SKALA)
        elementy.append(f'<path style="--d:{czas:.2f}s; --t:{LITERA_CZAS}s" stroke-width="2" pathLength="1" d="{s}"/>')
        a, b = punkty_sciezki(s)
        ruch += [(czas, *a), (czas + LITERA_CZAS, *b)]
        czas += LITERA_CZAS + 0.02
        x += (szer + ODSTEP_LITER) * SKALA
    koniec_x = x - ODSTEP_LITER * SKALA
    elementy.append(f'<path style="--d:{czas:.2f}s; --t:0.18s" stroke-width="1.6" pathLength="1" d="M{x0 + 28} {y + 14} H{koniec_x + 4:.1f}"/>')
    ruch += [(czas, x0 + 28, y + 14), (czas + 0.18, koniec_x + 4, y + 14)]
    czas += 0.18

    ostatnia = i == KARTKI - 1
    if not ostatnia:
        # kartka odlatuje, ołówek przechodzi do nagłówka następnej
        odlot = czas + 0.1
        klasa = f' class="odlot" style="--d-ruch:{odlot:.2f}s; --czas-ruchu:0.8s"'
        czas = odlot + 0.3
    else:
        klasa = ''
    kartki.append(
        f'  <!-- kartka {i + 1}: {slowo}{"" if ostatnia else ", po napisaniu odlatuje"} -->\n'
        f'  <g{klasa}>\n    ' + '\n    '.join(elementy) + '\n  </g>'
    )
    if poczatek == 0.9:
        ruch.insert(0, (0.6, x0 + 30, y0 + 40))

KONIEC = czas
ruch.append((KONIEC + 0.5, 360, 470))
klatki = '\n'.join(
    f'    {100 * t / (KONIEC + 0.5):.2f}% {{ transform: translate({x:.1f}px, {y:.1f}px); }}' for t, x, y in sorted(ruch)
)
x0r, y0r = sorted(ruch)[0][1:]

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SZER} {WYS}" class="kreski" fill="none" stroke="#2b2b2b" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="--e: linear">
<!-- Pozostała oferta: stos kartek; ołówek pisze w nagłówku górnej kartki
     słowo i je podkreśla, kartka odlatuje i zaczyna się kolejna:
     {", ".join(SLOWA)}. Rysunek generuje narzedzia/rysuj-dokumenty.py. -->
<style>
  .olowek-dokumenty {{ transform-box: view-box; transform-origin: 0 0; transform: translate({x0r:.1f}px, {y0r:.1f}px); opacity: 0; }}
  .szkic-nakladka.rysuj .olowek-dokumenty {{ opacity: 1; animation: olowek-dokumenty calc({KONIEC + 0.5:.2f}s / var(--tempo, 1)) linear forwards; }}
  @keyframes olowek-dokumenty {{
{klatki}
  }}
</style>
{chr(10).join(reversed(kartki))}
<!-- ołówek: grot w punkcie (0, 0), korpus ku górze w prawo -->
<g class="olowek-dokumenty">
  <g class="bez-rysowania" transform="rotate(-50)" stroke-width="1.3">
    <path fill="#fff" d="M0 0 L16 -5 H70 Q78 -5 78 0 Q78 5 70 5 H16 Z"/>
    <path d="M16 -5 V5 M62 -5 V5 M66 -5 V5 M16 -1.7 H62 M16 1.7 H62"/>
    <path fill="#2b2b2b" d="M0 0 L5 -1.6 V1.6 Z"/>
  </g>
</g>
</svg>
'''
with open(WYJSCIE, 'w') as f:
    f.write(svg)
print(f'{WYJSCIE}: {len(svg) // 1024} KB, pisanie kończy się po {KONIEC:.1f} s')
