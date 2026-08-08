/* Jednorazowy generator src/data/galleries.json z pobranych zdjęć.
   Po pierwszym uruchomieniu plikiem zarządza już panel administratora. */
import fs from 'node:fs/promises';
import path from 'node:path';

const manifest = JSON.parse(await fs.readFile('../_scrape/manifest.json', 'utf8'));

const META = {
  'nadzor-budowy-konstrukcje-murowane': {
    title: 'Nadzór budowy: konstrukcje murowane',
    summary:
      'Domy jednorodzinne w technologii tradycyjnej murowanej, prowadzone od ław fundamentowych po odbiór.',
    alt: (i) => `Nadzór budowy domu murowanego, etap ${i} realizacji`,
    cover: 13,
  },
  'nadzor-budowy-konstrukcje-szkieletowe': {
    title: 'Nadzór budowy: konstrukcje szkieletowe',
    summary:
      'Drewniane konstrukcje szkieletowe: montaż ścian, więźby i poszycia pod nadzorem kierownika budowy.',
    alt: (i) => `Budowa domu w konstrukcji szkieletowej drewnianej, etap ${i}`,
    cover: 3,
  },
  'projekty-indywidualne': {
    title: 'Projekty indywidualne',
    summary: 'Rysunki elewacji, rzutów i przekrojów z dokumentacji projektów szytych na miarę.',
    alt: (i) => `Rysunek z projektu indywidualnego budynku, plansza ${i}`,
    cover: 1,
  },
  'adaptacje-projektow-powtarzalnych': {
    title: 'Adaptacje projektów powtarzalnych',
    summary: 'Przekroje i rzuty z dokumentacji adaptacyjnej projektów gotowych.',
    alt: (i) => `Rysunek z adaptacji projektu gotowego, plansza ${i}`,
    cover: 1,
  },
  'aranzacje-wnetrz-wizualizacje': {
    title: 'Aranżacje wnętrz: wizualizacje',
    summary: 'Wizualizacje wnętrz przygotowane razem z projektem domu.',
    alt: (i) => `Wizualizacja wnętrza domu jednorodzinnego, ujęcie ${i}`,
    cover: 1,
  },
};

const categories = Object.entries(META).map(([slug, meta]) => {
  const images = (manifest[slug] || []).map((img, idx) => ({
    src: img.src,
    alt: meta.alt(idx + 1),
  }));
  const coverIdx = Math.min(meta.cover, images.length) - 1;
  return {
    slug,
    title: meta.title,
    summary: meta.summary,
    cover: images[coverIdx]?.src ?? images[0]?.src ?? '',
    images,
  };
});

await fs.mkdir('src/data', { recursive: true });
await fs.writeFile(
  path.join('src/data', 'galleries.json'),
  JSON.stringify({ categories }, null, 2) + '\n'
);
console.log(
  categories.map((c) => `${c.slug}: ${c.images.length} zdjęć, okładka ${c.cover}`).join('\n')
);
