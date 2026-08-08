/*
  Strona bywa serwowana z podkatalogu (GitHub Pages: /nazwa-repo/), więc każdy
  wewnętrzny odnośnik musi przejść przez tę funkcję. Ścieżki zewnętrzne,
  kotwice, tel: i mailto: przechodzą bez zmian.
*/
const BASE = import.meta.env.BASE_URL;

export function url(href: string): string {
  if (/^([a-z]+:|\/\/|#)/i.test(href)) return href;
  const clean = href.startsWith('/') ? href.slice(1) : href;
  const base = BASE.endsWith('/') ? BASE : `${BASE}/`;
  return `${base}${clean}`;
}

/** Bezwzględny adres, potrzebny w kanonicalach, OG i danych strukturalnych. */
export function absolute(href: string, site: URL | undefined): string {
  const path = url(href);
  return site ? new URL(path, site).toString() : path;
}

/** Czy dany element nawigacji odpowiada bieżącej stronie. */
export function isActive(href: string, pathname: string): boolean {
  const target = url(href);
  if (target === url('/')) return pathname === target;
  return pathname.startsWith(target);
}

export const formatDate = (value: Date | string): string =>
  new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(typeof value === 'string' ? new Date(value) : value);

export const formatDateShort = (value: Date | string): string =>
  new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(typeof value === 'string' ? new Date(value) : value);
