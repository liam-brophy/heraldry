import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** One file per section/spread of the printed zine. */
const zine = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/zine' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    /** The spread(s) this section occupies in print, e.g. "04–05". */
    spread: z.string(),
    summary: z.string().optional(),
    images: z
      .array(
        z.object({
          src: z.string(),
          alt: z.string(),
          caption: z.string().optional(),
          credit: z.string(),
        }),
      )
      .default([]),
    credits: z.array(z.string()).default([]),
    /** True until the final text lands; shows a visible TODO banner. */
    placeholder: z.boolean().default(false),
  }),
});

/** Blazon terms for inline definitions. The filename is the term's id. */
const glossary = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/glossary' }),
  schema: z.object({
    term: z.string(),
    /** Pronunciation or etymology, set small. */
    note: z.string().optional(),
    /** An arms token (see url-state.ts) drawn as a tiny illustration. */
    illustration: z.string().optional(),
  }),
});

export const collections = { zine, glossary };
