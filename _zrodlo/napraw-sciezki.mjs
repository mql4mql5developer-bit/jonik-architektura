/*
  Naprawa ścieżek po przeniesieniu podstron miejskich o jeden poziom głębiej.

  Przy przenoszeniu podmieniłem nagłówek i stopkę, ale odnośniki do arkuszy,
  czcionek i zdjęć w reszcie plików zostały na starym poziomie. Efekt: strony
  ładowały się bez stylów.

  Dopasowanie idzie po cudzysłowie otwierającym wartość atrybutu, żeby nie
  ruszyć ścieżek już poprawnych: samo szukanie "../assets/" trafiłoby też
  w środek poprawnego "../../assets/" i zepsuło je.
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const KORZEN = path.resolve(process.argv[2] || '.');

const NAPRAWY = [
  // strona zbiorcza: była w korzeniu, teraz jest o poziom niżej
  { plik: 'wybrane-miasta/index.html', ze: 'assets/', na: '../assets/' },
  // podstrony miast: były na pierwszym poziomie, teraz na drugim
  { plik: 'wybrane-miasta/biuro-projektowe-boleslawiec/index.html', ze: '../assets/', na: '../../assets/' },
  { plik: 'wybrane-miasta/biuro-projektowe-zgorzelec/index.html', ze: '../assets/', na: '../../assets/' },
];

for (const { plik, ze, na } of NAPRAWY) {
  const sciezka = path.join(KORZEN, plik);
  let html = await fs.readFile(sciezka, 'utf8');

  let zmian = 0;
  for (const atrybut of ['href', 'src']) {
    const wzorzec = new RegExp(`${atrybut}="${ze.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
    html = html.replace(wzorzec, () => {
      zmian += 1;
      return `${atrybut}="${na}`;
    });
  }
  // tła w atrybutach style
  const wzorzecStyl = new RegExp(`url\\('${ze.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
  html = html.replace(wzorzecStyl, () => {
    zmian += 1;
    return `url('${na}`;
  });

  await fs.writeFile(sciezka, html);
  console.log(`${plik.padEnd(52)} poprawiono ${zmian} ścieżek`);
}
