import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// PŘÍKLAD datového modelu — odvoď z analýzy (typy stránek + pole z 2–3 vzorových
// detailů) a NECH SCHVÁLIT uživatelem před migrací. Slug souboru = URL!
// Vzor níže: web s entitami (produkty/nemovitosti/reference), týmem a blogem.

const entity = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/entity' }),
  schema: ({ image }) =>
    z.object({
      nazev: z.string(),
      stav: z.enum(['TODO-stav-1', 'TODO-stav-2']), // hodnoty štítků ze starého webu
      kategorie: z.enum(['TODO-a', 'TODO-b']).optional(),
      cena: z.number().optional(),
      parametry: z.record(z.string(), z.string()).optional(), // nebo konkrétní pole
      galerie: z.array(image()).default([]),
      video: z.string().url().optional(),
      top: z.boolean().default(false),
      datum: z.date(), // z lastmod sitemapy
      seoTitle: z.string().optional(),
      seoDescription: z.string().optional(),
    }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      titulek: z.string(),
      datum: z.date(),
      kategorie: z.string().optional(),
      obrazek: image().optional(),
      seoDescription: z.string().optional(),
    }),
});

export const collections = { entity, blog };
