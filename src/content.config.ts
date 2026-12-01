import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob, file } from 'astro/loaders';
import { LICENTIES } from './lib/licentie.mjs';

// Alleen gewone weblinks; geen javascript:- of data:-links uit geoogste data.
const webUrl = z.string().url().refine((u) => /^https?:\/\//i.test(u), 'alleen http(s)-links');

const item = z.object({
  titel: z.string().min(1),
  beschrijving: z.string().default(''),
  mediatype: z.enum(['foto', 'kaart', 'video', 'audio', 'artikel', 'collectie']),
  jaar: z.number().int().nullable().default(null),
  precisie: z.enum(['exact', 'circa', 'decennium', 'onbekend']).default('onbekend'),
  thema: z.array(z.string()).default([]),
  plaats: z.array(z.string()).default([]),
  bron: z.string().min(1),
  bron_url: webUrl,
  archief_url: webUrl.optional(),
  maker: z.string().min(1),
  licentie: z.enum(LICENTIES as [string, ...string[]]),
  licentie_tekst: z.string().optional(),
  licentie_url: webUrl.optional(),
  toestemming: z.object({ van: z.string().min(1), datum: z.string() }).optional(),
  route: z.enum(['hosten', 'embedden', 'linken']),
  embed: z.discriminatedUnion('type', [
    z.object({ type: z.literal('youtube'), id: z.string().regex(/^[A-Za-z0-9_-]{11}$/) }),
    z.object({ type: z.literal('spotify'), id: z.string().regex(/^[A-Za-z0-9]{22}$/) }),
  ]).optional(),
  kanaal: z.string().optional(),
  uploader_is_rechthebbende: z.boolean().optional(),
  bestand: z.string().optional(),
  thumbnail: z.string().optional(),
  poster: z.string().optional(),
  poster_bron: z.string().optional(),
  breedte: z.number().optional(),
  hoogte: z.number().optional(),
  coordinaten: z.tuple([z.number(), z.number()]).optional(),
  commons_categorieen: z.array(z.string()).optional(),
  gevoelig: z.boolean().default(false),
  gecontroleerd: z.enum(['handmatig', 'automatisch']).default('handmatig'),
  gecontroleerd_op: z.string().default('2026-12-01'),
  uitgelicht: z.boolean().default(false),
  // Extra velden uit de Beeldbank Dalfsen
  datering: z.string().optional(),
  buurtschap: z.string().optional(),
  adres: z.string().optional(),
  rubriek: z.string().optional(),
  categorie: z.string().optional(),
  collectie: z.string().optional(),
  fotonummer: z.string().optional(),
});

const commons = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/items' }),
  schema: item,
});

const handmatig = defineCollection({
  loader: file('src/data/handmatig.yaml'),
  schema: item,
});

const beeldbank = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/beeldbank' }),
  schema: item,
});

export const collections = { commons, handmatig, beeldbank };
