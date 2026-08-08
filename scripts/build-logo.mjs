/* Przycina znak graficzny z pełnego logo i przygotowuje wariant na ciemne tło.
   Kształt logo pozostaje nietknięty - zmienia się wyłącznie kolor czarnej
   części, żeby znak był widoczny w trybie ciemnym. */
import sharp from 'sharp';
import fs from 'node:fs/promises';

const SRC = 'src/media/brand/jonik-architektura-logo.png';
const OUT = 'src/media/brand';

await fs.mkdir(OUT, { recursive: true });

// Sam znak (litera A z liniami), bez napisu pod spodem.
const mark = await sharp(SRC)
  .extract({ left: 86, top: 0, width: 228, height: 169 })
  .png()
  .toBuffer();

await sharp(mark).toFile(`${OUT}/jonik-mark.png`);

// Wariant na ciemne tło: prawie czarne piksele stają się prawie białe,
// petrolowy akcent zostaje bez zmian.
const { data, info } = await sharp(mark).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  if (data[i + 3] < 8) continue;
  const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 30 && max < 150) {
    data[i] = 236;
    data[i + 1] = 238;
    data[i + 2] = 236;
  }
}
await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
  .png()
  .toFile(`${OUT}/jonik-mark-dark.png`);

const m = await sharp(`${OUT}/jonik-mark.png`).metadata();
console.log(`znak: ${m.width}x${m.height}`);
