// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import svelte from '@astrojs/svelte';

// TODO(liam): set the final domain. With a custom domain on GitHub Pages,
// SITE is the domain and BASE stays '/'. Without one, BASE is '/heraldry/'.
const site = process.env.SITE ?? 'https://heraldry.example.com';
const base = process.env.BASE ?? '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [mdx(), svelte()],
  markdown: {
    smartypants: true,
  },
});
