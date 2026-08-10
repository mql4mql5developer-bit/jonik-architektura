/*
  Jednorazowy skrypt: dopisuje atrybut data-slot do zdjęć, którymi ma
  zarządzać panel administratora. Panel podmienia potem wyłącznie atrybuty
  src i alt takiego elementu, więc otaczająca go treść pozostaje nietknięta.

  Uruchomienie z katalogu Wersja 3:  node narzedzia/oznacz-zdjecia.mjs
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const KORZEN = path.resolve(process.argv[2] || '.');

/* plik -> lista [fragment do rozpoznania, nazwa miejsca] */
const OZNACZENIA = {
  'index.html': [
    ["<div class=\"hero__slajd aktywny\" style=\"background-image: url('assets/obrazy/hero-1.jpg')\">", 'hero-1', 'tlo'],
    ["<div class=\"hero__slajd\" style=\"background-image: url('assets/obrazy/hero-2.jpg')\">", 'hero-2', 'tlo'],
    ["<div class=\"hero__slajd\" style=\"background-image: url('assets/obrazy/hero-3.webp')\">", 'hero-3', 'tlo'],
    ['src="assets/obrazy/sekcja-adaptacje.jpg"', 'sekcja-adaptacje', 'obraz'],
    ['src="assets/obrazy/sekcja-projekty.webp"', 'sekcja-projekty', 'obraz'],
    ['src="assets/obrazy/sekcja-nadzor.jpg"', 'sekcja-nadzor', 'obraz'],
    ['src="assets/obrazy/sekcja-swiadectwa.webp"', 'sekcja-swiadectwa', 'obraz'],
    ['src="assets/obrazy/tlo-narada.jpg"', 'sekcja-pozostala', 'obraz'],
    ['src="assets/obrazy/mapa-obszaru.png"', 'sekcja-mapa', 'obraz'],
    ['src="assets/obrazy/sekcja-opinie.jpg"', 'sekcja-opinie', 'obraz'],
    ['src="assets/obrazy/sekcja-kontakt.jpg"', 'sekcja-kontakt', 'obraz'],
  ],
  'wybrane-miasta/index.html': [
    ["url('../assets/obrazy/tlo-narada.jpg')", 'miasta-baner', 'tlo'],
    ['src="../assets/obrazy/mapa-obszaru.png"', 'miasta-mapa', 'obraz'],
    ['src="../assets/obrazy/boleslawiec-wiezba.jpg"', 'miasta-kafel-boleslawiec', 'obraz'],
    ['src="../assets/obrazy/zgorzelec-szkielet.jpg"', 'miasta-kafel-zgorzelec', 'obraz'],
  ],
  'wybrane-miasta/biuro-projektowe-boleslawiec/index.html': [
    ["url('../../assets/obrazy/boleslawiec-wiezba.jpg')", 'boleslawiec-baner', 'tlo'],
    ['src="../../assets/obrazy/wnetrze.jpg"', 'boleslawiec-tresc', 'obraz'],
  ],
  'wybrane-miasta/biuro-projektowe-zgorzelec/index.html': [
    ["url('../../assets/obrazy/zgorzelec-szkielet.jpg')", 'zgorzelec-baner', 'tlo'],
    ['src="../../assets/obrazy/elewacja.jpg"', 'zgorzelec-tresc', 'obraz'],
  ],
};

for (const [plik, oznaczenia] of Object.entries(OZNACZENIA)) {
  const sciezka = path.join(KORZEN, plik);
  let html = await fs.readFile(sciezka, 'utf8');
  let dodane = 0;
  const brakujace = [];

  for (const [fragment, nazwa, typ] of oznaczenia) {
    if (html.includes(`data-slot="${nazwa}"`)) continue;

    if (!html.includes(fragment)) {
      brakujace.push(nazwa);
      continue;
    }

    if (typ === 'tlo') {
      // sekcja albo slajd z tłem: dopisujemy atrybut przed style
      html = html.replace(fragment, fragment.replace(' style="', ` data-slot="${nazwa}" style="`));
    } else {
      // zwykły obrazek: dopisujemy atrybut przed src
      html = html.replace(fragment, `data-slot="${nazwa}" ${fragment}`);
    }
    dodane += 1;
  }

  await fs.writeFile(sciezka, html);
  console.log(
    `${plik.padEnd(52)} oznaczono ${dodane}` +
      (brakujace.length ? `, NIE ZNALEZIONO: ${brakujace.join(', ')}` : '')
  );
}
