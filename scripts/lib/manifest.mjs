/**
 * Reading and writing src/data/charges.json.
 * Entries are keyed by slug. Hand edits to curation fields (name, blazonTerm,
 * category, tags, styleFlag, hidden) survive a re-fetch; licence fields are
 * always rewritten from the source so they can't drift.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MANIFEST_PATH = join(ROOT, 'src', 'data', 'charges.json');

const CURATED = ['name', 'blazonTerm', 'blazonPlural', 'category', 'tags', 'styleFlag', 'hidden'];

export async function readManifest() {
  try {
    return JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    return { generated: new Date(0).toISOString(), charges: [] };
  }
}

/** Every entry must carry these, or it does not go in. */
export const REQUIRED = [
  'slug',
  'name',
  'blazonTerm',
  'category',
  'file',
  'sourceUrl',
  'author',
  'license',
  'licenseUrl',
  'attribution',
];

export function validateEntry(e) {
  const missing = REQUIRED.filter((k) => !e[k] || (typeof e[k] === 'string' && !e[k].trim()));
  if (missing.length) throw new Error(`Manifest entry ${e.slug ?? '?'} is missing: ${missing.join(', ')}`);
  if (!/^[a-z0-9-]+$/.test(e.slug)) throw new Error(`Bad slug: ${e.slug}`);
}

export async function upsertManifest(newEntries) {
  const manifest = await readManifest();
  const bySlug = new Map(manifest.charges.map((e) => [e.slug, e]));
  for (const entry of newEntries) {
    validateEntry(entry);
    const old = bySlug.get(entry.slug);
    const merged = { ...entry };
    if (old) {
      for (const key of CURATED) if (key in old) merged[key] = old[key];
    }
    bySlug.set(entry.slug, merged);
  }
  const charges = [...bySlug.values()].sort(
    (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  );
  await mkdir(dirname(MANIFEST_PATH), { recursive: true });
  await writeFile(
    MANIFEST_PATH,
    `${JSON.stringify({ generated: new Date().toISOString(), charges }, null, 2)}\n`,
  );
  return charges;
}
