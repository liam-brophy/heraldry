/** The canting helper: find punning charges in a name. */

export interface CantingEntry {
  match: string[];
  charge?: string;
  idea?: string;
  pun: string;
}

export interface CantingHit {
  entry: CantingEntry;
  /** The fragment of the name that matched. */
  found: string;
}

export function cantingSuggestions(name: string, entries: CantingEntry[]): CantingHit[] {
  const n = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');
  if (n.trim().length < 2) return [];
  const hits: CantingHit[] = [];
  for (const entry of entries) {
    // Longest match first, so "starr" beats "star".
    const found = [...entry.match]
      .sort((a, b) => b.length - a.length)
      .find((m) => n.includes(m.normalize('NFKD').replace(/[̀-ͯ]/g, '')));
    if (found) hits.push({ entry, found });
  }
  return hits;
}
