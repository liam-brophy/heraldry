import { describe, expect, it } from 'vitest';
import { randomArms, type Rng } from './random';
import { normalize } from './model';
import { tinctureWarnings } from './rules';
import { decodeArms, encodeArms } from './url-state';

/** mulberry32: a tiny seeded PRNG, so failures are reproducible. */
function seeded(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slugs = ['mullet', 'lion-rampant', 'cross-crosslet'];
const known = new Set(slugs);
const runs = Array.from({ length: 2000 }, (_, i) => randomArms(slugs, seeded(i + 1)));

describe('randomArms', () => {
  it('never breaks the rule of tincture', () => {
    for (const arms of runs) expect(tinctureWarnings(arms), encodeArms(arms)).toEqual([]);
  });

  it('is already normalised, so the builder can use it as is', () => {
    for (const arms of runs) expect(normalize(arms)).toEqual(arms);
  });

  it('survives a trip through the share URL', () => {
    for (const arms of runs) expect(decodeArms(encodeArms(arms), known).arms).toEqual(arms);
  });

  it('only uses the charges it is given', () => {
    for (const arms of runs) if (arms.charge) expect(slugs).toContain(arms.charge.id);
    expect(randomArms([], seeded(7)).charge).toBeNull();
  });

  it('never draws a bare, undivided field with nothing on it', () => {
    for (const arms of runs) {
      expect(arms.field.division !== 'plain' || arms.ordinary !== null || arms.charge !== null).toBe(true);
    }
  });

  it('varies: every part of the arms changes across runs', () => {
    const distinct = (f: (a: (typeof runs)[number]) => unknown) => new Set(runs.map((a) => JSON.stringify(f(a)))).size;
    expect(distinct((a) => a.shape)).toBeGreaterThan(3);
    expect(distinct((a) => a.field.division)).toBeGreaterThan(5);
    expect(distinct((a) => a.ordinary?.kind)).toBeGreaterThan(5);
    expect(distinct((a) => a.charge?.placement)).toBe(3); // none, field, on-ordinary
  });

  it('is deterministic for a given seed', () => {
    expect(randomArms(slugs, seeded(42))).toEqual(randomArms(slugs, seeded(42)));
  });
});
