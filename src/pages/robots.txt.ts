import type { APIRoute } from 'astro';
import { url } from '../lib/url';

/*
  Uwaga: roboty czytają robots.txt wyłącznie z korzenia domeny. Przy publikacji
  pod adresem uzytkownik.github.io/nazwa-repo ten plik leży w podkatalogu, więc
  wyszukiwarki go nie zobaczą. Panel administratora jest dlatego zabezpieczony
  niezależnie: ma znacznik noindex i jest wyłączony z mapy strony. Ten plik
  zaczyna działać po podpięciu własnej domeny.
*/
export const GET: APIRoute = ({ site }) => {
  const origin = site ?? new URL('http://localhost:4321');
  const sitemap = new URL(url('/sitemap-index.xml'), origin).toString();

  const body = `User-agent: *
Allow: /
Disallow: ${url('/admin/')}

Sitemap: ${sitemap}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
