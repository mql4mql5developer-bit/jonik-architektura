/* Generuje obraz podglądu (Open Graph) pokazywany przy udostępnianiu linku
   na Facebooku, w Messengerze i w WhatsAppie. Zdjęcie jest prawdziwe, z
   realizacji, przyciemnione po lewej, żeby napis był czytelny. */
import sharp from 'sharp';

const W = 1200;
const H = 630;

const photo = await sharp(
  'src/media/realizacje/nadzor-budowy-konstrukcje-szkieletowe/nadzor-budowy-konstrukcje-szkieletowe-03.jpg'
)
  .resize(W, H, { fit: 'cover', position: 'attention' })
  .toBuffer();

const overlay = Buffer.from(`
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="scrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%"   stop-color="#14181a" stop-opacity="0.94"/>
      <stop offset="52%"  stop-color="#14181a" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#14181a" stop-opacity="0.12"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#scrim)"/>
  <rect x="72" y="196" width="52" height="4" fill="#2890a8"/>
  <text x="72" y="164" font-family="Segoe UI, Arial, sans-serif" font-size="27"
        letter-spacing="5" fill="#9fb6bd">JONIK ARCHITEKTURA</text>
  <text x="72" y="286" font-family="Segoe UI, Arial, sans-serif" font-size="62"
        font-weight="600" fill="#f4f4f1">Od działki</text>
  <text x="72" y="358" font-family="Segoe UI, Arial, sans-serif" font-size="62"
        font-weight="600" fill="#f4f4f1">do gotowego domu.</text>
  <text x="72" y="432" font-family="Segoe UI, Arial, sans-serif" font-size="29" fill="#cdd6d8">
    Projekty, adaptacje i nadzór budowy
  </text>
  <text x="72" y="476" font-family="Segoe UI, Arial, sans-serif" font-size="29" fill="#cdd6d8">
    Bolesławiec, Zgorzelec, Lubań
  </text>
  <text x="72" y="556" font-family="Segoe UI, Arial, sans-serif" font-size="27" fill="#9fb6bd">
    +48 510 211 524
  </text>
</svg>`);

await sharp(photo)
  .composite([{ input: overlay }])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile('public/og-jonik-architektura.jpg');

const meta = await sharp('public/og-jonik-architektura.jpg').metadata();
console.log(`og: ${meta.width}x${meta.height}, ${Math.round((meta.size ?? 0) / 1024)} kB`);
