/* Prosty serwer plików statycznych do podglądu lokalnego.
   Własny, żeby nie ciągnąć zależności ani nie wywoływać npx, który na
   Windowsie potrafi się wyłożyć na spacji w ścieżce "C:\Program Files". */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const KATALOG = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.argv[2] || 4400);

const TYPY = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const serwer = createServer(async (req, res) => {
  try {
    let sciezka = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    // Blokada wyjścia poza katalog serwowany
    if (normalize(sciezka).includes('..')) {
      res.writeHead(403).end('403');
      return;
    }

    let plik = join(KATALOG, sciezka);

    try {
      const info = await stat(plik);
      if (info.isDirectory()) plik = join(plik, 'index.html');
    } catch {
      // brak pliku: spróbuj dopiąć index.html (adresy bez rozszerzenia)
      plik = join(KATALOG, sciezka, 'index.html');
    }

    const dane = await readFile(plik);
    res.writeHead(200, {
      'Content-Type': TYPY[extname(plik).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(dane);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>404</h1><p>Nie ma takiego pliku.</p>');
  }
});

serwer.listen(PORT, () => {
  console.log(`Podglad: http://localhost:${PORT}`);
});
