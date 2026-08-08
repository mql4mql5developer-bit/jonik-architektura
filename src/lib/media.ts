/*
  Zdjęcia leżą w src/media/, a w danych (galleries.json, frontmatter wpisów)
  są zapisane jako zwykłe ścieżki tekstowe. Panel administratora dopisuje tam
  nowe pozycje bez znajomości importów Astro.

  Ten glob zamienia ścieżkę tekstową na metadane obrazu, dzięki czemu Astro
  potrafi przeliczyć rozmiary, wygenerować srcset i formaty nowej generacji.
*/
const files = import.meta.glob<{ default: ImageMetadata }>(
  '/src/media/**/*.{jpg,jpeg,png,webp,avif}',
  { eager: true }
);

export function resolveImage(src: string | undefined | null): ImageMetadata | null {
  if (!src) return null;
  const key = src.startsWith('/') ? src : `/${src}`;
  return files[key]?.default ?? null;
}

export function resolveImages(list: { src: string; alt?: string }[] | undefined) {
  if (!list) return [];
  return list
    .map((item) => ({ image: resolveImage(item.src), alt: item.alt ?? '', src: item.src }))
    .filter((item): item is { image: ImageMetadata; alt: string; src: string } => !!item.image);
}
