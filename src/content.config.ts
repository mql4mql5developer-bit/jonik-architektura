import { defineCollection } from 'astro:content';
import { z } from 'zod';
import { glob } from 'astro/loaders';

/*
  Wpisy pisze i publikuje panel administratora (/admin/). Zapisuje pliki
  Markdown dokładnie w tym formacie, więc każda zmiana schematu poniżej
  wymaga też zmiany w src/pages/admin/index.astro.
*/
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    excerpt: z.string(),
    /* Ścieżki zdjęć wskazują pliki w src/media. */
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    gallery: z
      .array(
        z.object({
          src: z.string(),
          alt: z.string().default(''),
        })
      )
      .default([]),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
