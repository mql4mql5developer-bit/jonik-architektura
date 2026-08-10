/* Pobiera stronę źródłową razem z arkuszami stylów i czcionkami,
   żeby dało się odtworzyć jej język wizualny bez zgadywania. */
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://jonik-architektura.pl';
const OUT = process.argv[2] || '.';

const STRONY = {
  'strona-glowna': '/',
  'realizacje': '/realizacje/',
  'polityka': '/polityka-prywatnosci/',
};

await fs.mkdir(path.join(OUT, 'html'), { recursive: true });
await fs.mkdir(path.join(OUT, 'css'), { recursive: true });

const arkusze = new Set();

for (const [nazwa, sciezka] of Object.entries(STRONY)) {
  const res = await fetch(BASE + sciezka);
  if (!res.ok) {
    console.warn('POMINIETO', res.status, sciezka);
    continue;
  }
  const html = await res.text();
  await fs.writeFile(path.join(OUT, 'html', `${nazwa}.html`), html);
  console.log(`${nazwa}.html  ${Math.round(html.length / 1024)} kB`);

  for (const m of html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi)) {
    const href = m[0].match(/href=["']([^"']+)["']/);
    if (href) arkusze.add(new URL(href[1], BASE).toString());
  }
  // Elementor wstrzykuje też style inline
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    if (m[1].trim().length > 200) {
      await fs.appendFile(path.join(OUT, 'css', `_inline-${nazwa}.css`), m[1] + '\n\n');
    }
  }
}

console.log(`\nArkuszy stylów: ${arkusze.size}`);

for (const url of arkusze) {
  try {
    const res = await fetch(url);
    if (!res.ok) continue;
    const css = await res.text();
    const nazwa = path.basename(new URL(url).pathname).replace(/[^a-zA-Z0-9.\-_]/g, '_');
    await fs.writeFile(path.join(OUT, 'css', nazwa), css);
    console.log(`  ${nazwa}  ${Math.round(css.length / 1024)} kB`);
  } catch (e) {
    console.warn('  blad:', url);
  }
}
