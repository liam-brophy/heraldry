/**
 * Build-time access to charge artwork (reads public/charges from disk).
 * Only import this from .astro frontmatter, never from client code.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '../data/charges.json';
import { parseChargeSvg, type ChargeEntry, type ChargeManifest, type ChargeSymbol } from './heraldry/charges';

export const chargeEntries: ChargeEntry[] = (manifest as ChargeManifest).charges;

const cache = new Map<string, ChargeSymbol>();

export function loadSymbol(slug: string): ChargeSymbol | undefined {
  if (cache.has(slug)) return cache.get(slug);
  const entry = chargeEntries.find((c) => c.slug === slug);
  if (!entry) return undefined;
  const svg = readFileSync(join(process.cwd(), 'public', entry.file), 'utf8');
  const symbol = parseChargeSvg(svg);
  cache.set(slug, symbol);
  return symbol;
}

export function symbolsFor(slugs: (string | undefined | null)[]): Map<string, ChargeSymbol> {
  const map = new Map<string, ChargeSymbol>();
  for (const slug of slugs) {
    if (!slug) continue;
    const s = loadSymbol(slug);
    if (s) map.set(slug, s);
  }
  return map;
}
