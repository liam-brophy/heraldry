#!/usr/bin/env node
/**
 * Draws the starter set of geometric charges in code.
 *
 * These are original to this project and dedicated to the public domain (CC0),
 * so the builder always has a working, unconditionally licensed set even if
 * the third-party fetch has not been run. Run: node scripts/starter-charges.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { upsertManifest } from './lib/manifest.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LINE = 'stroke="#141414" stroke-width="2.5" stroke-linejoin="round"';
const f = (n) => +n.toFixed(2);

function star(points, outer, inner, cx = 50, cy = 52) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / points) * i - Math.PI / 2;
    pts.push(`${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`);
  }
  return `M${pts.join(' L')} Z`;
}

const charges = [
  {
    slug: 'mullet',
    name: 'Mullet',
    blazonTerm: 'mullet',
    category: 'celestial',
    tags: ['star', 'spur', 'mill'],
    body: `<path d="${star(5, 46, 19)}" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'mullet-of-six-points',
    name: 'Mullet of six points',
    blazonTerm: 'mullet of six points',
    blazonPlural: 'mullets of six points',
    category: 'celestial',
    tags: ['star'],
    body: `<path d="${star(6, 46, 22, 50, 50)}" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'crescent',
    name: 'Crescent',
    blazonTerm: 'crescent',
    category: 'celestial',
    tags: ['moon', 'night', 'second son'],
    body: `<path d="M8,30 A42,42 0 0 0 92,30 A90,90 0 0 1 8,30 Z" transform="translate(0 12)" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'roundel',
    name: 'Roundel',
    blazonTerm: 'roundel',
    category: 'geometric',
    tags: ['coin', 'bezant', 'ball', 'circle'],
    body: `<circle cx="50" cy="50" r="40" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'annulet',
    name: 'Annulet',
    blazonTerm: 'annulet',
    category: 'geometric',
    tags: ['ring', 'circle', 'fifth son'],
    body: `<path d="M50,10 A40,40 0 1 1 49.99,10 Z M50,26 A24,24 0 1 0 50.01,26 Z" fill="currentColor" fill-rule="evenodd" ${LINE}/>`,
  },
  {
    slug: 'lozenge',
    name: 'Lozenge',
    blazonTerm: 'lozenge',
    category: 'geometric',
    tags: ['diamond'],
    body: `<path d="M50,4 L82,50 L50,96 L18,50 Z" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'mascle',
    name: 'Mascle',
    blazonTerm: 'mascle',
    category: 'geometric',
    tags: ['diamond', 'mesh', 'net'],
    body: `<path d="M50,4 L82,50 L50,96 L18,50 Z M50,26 L34,50 L50,74 L66,50 Z" fill="currentColor" fill-rule="evenodd" ${LINE}/>`,
  },
  {
    slug: 'billet',
    name: 'Billet',
    blazonTerm: 'billet',
    category: 'geometric',
    tags: ['letter', 'brick', 'block'],
    body: `<rect x="30" y="12" width="40" height="76" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'cross-crosslet',
    name: 'Cross crosslet',
    blazonTerm: 'cross crosslet',
    category: 'crosses',
    tags: ['cross', 'faith'],
    body: `<path d="M44,6 H56 V20 H64 V30 H56 V44 H70 V36 H80 V44 H94 V56 H80 V64 H70 V56 H56 V70 H64 V80 H56 V94 H44 V80 H36 V70 H44 V56 H30 V64 H20 V56 H6 V44 H20 V36 H30 V44 H44 V30 H36 V20 H44 Z" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'cross-pattee',
    name: 'Cross pattée',
    blazonTerm: 'cross pattée',
    blazonPlural: 'crosses pattée',
    category: 'crosses',
    tags: ['cross', 'templar', 'iron'],
    body: `<path d="M30,6 H70 Q56,30 56,44 Q70,44 94,30 V70 Q70,56 56,56 Q56,70 70,94 H30 Q44,70 44,56 Q30,56 6,70 V30 Q30,44 44,44 Q44,30 30,6 Z" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'heart',
    name: 'Heart',
    blazonTerm: 'heart',
    category: 'objects',
    tags: ['love', 'heart', 'douglas'],
    body: `<path d="M50,90 C30,72 8,56 8,34 C8,20 18,10 31,10 C40,10 47,15 50,23 C53,15 60,10 69,10 C82,10 92,20 92,34 C92,56 70,72 50,90 Z" fill="currentColor" ${LINE}/>`,
  },
  {
    slug: 'key',
    name: 'Key',
    blazonTerm: 'key',
    category: 'objects',
    tags: ['key', 'keys', 'lock', 'door', 'peter'],
    body: `<path d="M50,4 A16,16 0 1 1 49.99,4 Z M50,13 A7,7 0 1 0 50.01,13 Z M45,34 H55 V74 H66 V82 H55 V86 H63 V94 H45 Z" fill="currentColor" fill-rule="evenodd" ${LINE}/>`,
  },
];

const entries = [];
for (const c of charges) {
  const file = `charges/${c.category}/${c.slug}.svg`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${c.body}</svg>\n`;
  const path = join(root, 'public', file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, svg);
  entries.push({
    slug: c.slug,
    name: c.name,
    blazonTerm: c.blazonTerm,
    ...(c.blazonPlural ? { blazonPlural: c.blazonPlural } : {}),
    category: c.category,
    tags: c.tags,
    file,
    sourceUrl: 'https://github.com/liam-brophy/heraldry/blob/main/scripts/starter-charges.mjs',
    author: 'Heraldry zine project',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    attribution: `${c.name}: drawn for this project, CC0 1.0 (no attribution required)`,
    modified: false,
    shareAlike: false,
    unrestricted: true,
    styleFlag: 'geometric starter set: flat, no hatching',
    origin: 'starter',
  });
}

await upsertManifest(entries);
console.log(`Wrote ${entries.length} starter charges.`);
