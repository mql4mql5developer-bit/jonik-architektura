"""
Rysunek do animacji przy Świadectwach charakterystyki energetycznej:
assets/szkice/swiadectwo.svg.

Ołówkowy obrys domu, w nim paski klas od G (na dole) do A (na górze),
po bokach rosnące kolumny monet, a nad domem po półkolu przechodzi słońce,
potem księżyc z gwiazdami. Słońce i księżyc wschodzą z prawej, zachodzą
po lewej, wyłaniają się spod linii gruntu i przez cały czas stoją pionowo.

Uruchomienie z katalogu strony:  python3 narzedzia/rysuj-swiadectwo.py
Ruch po łuku obsługują klasy ruch-luk i ruch-pion w assets/klon.css.
"""
import math
import re

ZIEMIA = 252
SCIANA_L, SCIANA_P = 146, 254
P = []


def kreska(d, w, s, opis=None):
    if opis:
        P.append(f'  <!-- {opis} -->')
    P.append(f'  <path style="--d:{d:.2f}s" stroke-width="{w}" pathLength="1" d="{s}"/>')


# Dom: prosty obrys z dachem dwuspadowym i okapem, jak na zdjęciu
kreska(0.0, 1.6, f'M8 {ZIEMIA} H392', 'linia gruntu')
kreska(0.0, 2.6, f'M{SCIANA_L} {ZIEMIA} V160 M{SCIANA_P} 160 V{ZIEMIA} M{SCIANA_L} {ZIEMIA} H{SCIANA_P}', 'ściany domu')
kreska(0.5, 2.6, 'M132 168 L200 104 L268 168', 'dach z okapem')
kreska(0.8, 1.6, 'M140 170 L200 113 L260 170', 'grubość dachu')

# Litery pisane ołówkiem, komórka 6 x 7
LITERY = {
    'A': 'M0 7 L3 0 L6 7 M1.2 4.4 H4.8',
    'B': 'M0 0 V7 H3.8 Q6 7 6 5.2 Q6 3.5 3.8 3.5 H0 M0 0 H3.4 Q5.4 0 5.4 1.75 Q5.4 3.5 3.4 3.5',
    'C': 'M6 1.2 Q5 0 3.5 0 Q0 0 0 3.5 Q0 7 3.5 7 Q5 7 6 5.8',
    'D': 'M0 0 V7 H2.4 Q6 7 6 3.5 Q6 0 2.4 0 Z',
    'E': 'M5.6 0 H0 V7 H5.6 M0 3.5 H4.4',
    'F': 'M5.6 0 H0 V7 M0 3.5 H4.4',
    'G': 'M6 1.2 Q5 0 3.5 0 Q0 0 0 3.5 Q0 7 3.5 7 Q6 7 6 4.2 H3.4',
}


def przesun(sciezka, dx, dy):
    def jedno(m):
        cmd, reszta = m.group(1), m.group(2)
        if cmd == 'Z':
            return 'Z '
        liczby = [float(v) for v in reszta.split()]
        if cmd in 'MLQ':
            liczby = [v + (dx if k % 2 == 0 else dy) for k, v in enumerate(liczby)]
        elif cmd == 'H':
            liczby = [v + dx for v in liczby]
        elif cmd == 'V':
            liczby = [v + dy for v in liczby]
        return cmd + ' '.join(f'{v:g}' for v in liczby) + ' '
    return re.sub(r'([MLQHVZ])([^MLQHVZ]*)', jedno, sciezka).strip()


# Paski klas: G najdłuższy na dole, A najkrótszy na górze; razem ze strzałką
# mieszczą się między ścianami domu
LEWA = SCIANA_L + 7
for i, lit in enumerate('GFEDCBA'):
    gora = 238 - i * 11.5
    dl = 82 - i * 7
    d = 1.0 + i * 0.45
    kreska(d, 1.5, f'M{LEWA} {gora} H{LEWA + dl} L{LEWA + dl + 6} {gora + 4.5} L{LEWA + dl} {gora + 9} H{LEWA} Z', f'pasek klasy {lit}')
    kreska(d + 0.25, 1.1, przesun(LITERY[lit], LEWA + dl - 9, gora + 1), f'litera {lit}')
assert LEWA + 82 + 6 < SCIANA_P - 3, 'najdłuższy pasek musi mieścić się w domu'

# Kolumny monet w różnych miejscach i na różnej głębokości (podstawa niżej =
# bliżej patrzącego), jak na zdjęciu; jedna stoi przed narożnikiem domu.
# Każda moneta ma białe wypełnienie, więc kolumna zasłania to, co jest za
# nią. Dalsze kolumny są w rysunku wcześniej, bliższe później.
KOLUMNY = [(48, 262, 13), (350, 266, 11), (100, 280, 6), (302, 286, 8), (138, 293, 5)]
for x, podstawa, ile in sorted(KOLUMNY, key=lambda k: k[1]):
    for k in range(ile):
        y = podstawa - k * 6
        d = 1.6 + k * 0.22
        P.append(f'  <path style="--d:{d:.2f}s" fill="#fff" stroke="none" pathLength="1" '
                 f'd="M{x - 14} {y} a14 3.5 0 0 0 28 0 V{y - 6} a14 3.5 0 0 0 -28 0 Z"/>')
        kreska(d, 1.2, f'M{x - 14} {y} a14 3.5 0 0 0 28 0 M{x - 14} {y} v-6 M{x + 14} {y} v-6')
    ygora = podstawa - ile * 6
    kreska(1.6 + ile * 0.22, 1.2, f'M{x - 14} {ygora} a14 3.5 0 1 0 28 0 a14 3.5 0 1 0 -28 0', f'wierzch kolumny monet ({x}, {podstawa})')

# Gwiazdy pojawiają się razem z księżycem
for k, (x, y, r) in enumerate([(70, 70, 5), (120, 40, 4), (250, 46, 5), (318, 82, 4), (176, 64, 3.5), (36, 128, 3.5), (366, 136, 3.5)]):
    a = r * 0.28
    kreska(3.6 + k * 0.18, 1.2, f'M{x} {y - r} L{x + a} {y - a} L{x + r} {y} L{x + a} {y + a} L{x} {y + r} L{x - a} {y + a} L{x - r} {y} L{x - a} {y - a} Z', 'gwiazda' if k == 0 else None)

# Słońce i księżyc rysowane wokół (0, 0); ich grupy przesuwa i prostuje CSS
promienie = ' '.join(
    f'M{19 * math.cos(a * math.pi / 4):.1f} {19 * math.sin(a * math.pi / 4):.1f} '
    f'L{26 * math.cos(a * math.pi / 4):.1f} {26 * math.sin(a * math.pi / 4):.1f}'
    for a in range(8)
)
SLONCE = 'M-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0'
KSIEZYC = 'M4 -12 A12 12 0 1 0 4 12 A15 15 0 0 1 4 -12 Z'
R = 176


def cialo(nazwa, start, sciezki):
    """Grupa ruchu po łuku (środek łuku w (200, ziemia)) z ciałem w odległości R
    po prawej i wewnętrzną grupą, która obraca się w przeciwną stronę, żeby
    ciało stało cały czas pionowo."""
    wnetrze = '\n'.join(f'          {s}' for s in sciezki)
    return f'''    <g class="ruch-luk" style="--d-ruch:{start}s; --czas-ruchu:3s; --od:12deg; --do:-192deg">
      <!-- {nazwa} -->
      <g transform="translate({R} 0)">
        <g class="ruch-pion">
{wnetrze}
        </g>
      </g>
    </g>'''


svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" class="kreski" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
<!-- Świadectwo charakterystyki energetycznej, jak na zdjęciu sekcji: obrys
     domu, w nim paski klas od G (na dole) do A (na górze), po bokach rosnące
     kolumny monet, nad domem po półkolu słońce, potem księżyc z gwiazdami.
     Wschodzą z prawej spod linii gruntu, zachodzą po lewej, stoją pionowo.
     Rysunek generuje narzedzia/rysuj-swiadectwo.py. -->
<defs>
  <clipPath id="swiadectwo-nad-ziemia"><rect x="0" y="0" width="400" height="{ZIEMIA}"/></clipPath>
</defs>
<g clip-path="url(#swiadectwo-nad-ziemia)" stroke="#2b2b2b">
  <g transform="translate(200 {ZIEMIA})">
{cialo('słońce z promieniami', 0.2, [f'<path style="--d:0s" stroke-width="2" pathLength="1" d="{SLONCE}"/>', f'<path style="--d:0s" stroke-width="1.6" pathLength="1" d="{promienie}"/>'])}
{cialo('księżyc (sierp)', 3.3, [f'<path style="--d:3.1s" stroke-width="2" pathLength="1" d="{KSIEZYC}"/>'])}
  </g>
</g>
<g stroke="#2b2b2b">
{chr(10).join(P)}
</g>
</svg>
'''

with open('assets/szkice/swiadectwo.svg', 'w') as f:
    f.write(svg)
print(f'assets/szkice/swiadectwo.svg: {len(svg)} bajtów')
