import { describe, expect, it } from 'vitest';
import { exportCredits, exportSvg, filenameFor } from './export';
import type { Arms } from './model';
import type { ChargeEntry } from './charges';

const base: Omit<ChargeEntry, 'slug' | 'name' | 'blazonTerm' | 'license' | 'licenseUrl' | 'attribution' | 'shareAlike' | 'unrestricted'> = {
  category: 'beasts',
  tags: [],
  file: 'charges/x.svg',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:X.svg',
  author: 'A. Artist',
  modified: true,
};

const lionBySa: ChargeEntry = {
  ...base,
  slug: 'lion-rampant',
  name: 'Lion rampant',
  blazonTerm: 'lion rampant',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  attribution: 'Lion rampant by A. Artist, CC BY-SA 4.0, via Wikimedia Commons (modified)',
  shareAlike: true,
  unrestricted: false,
};

const mulletCc0: ChargeEntry = {
  ...base,
  slug: 'mullet',
  name: 'Mullet',
  blazonTerm: 'mullet',
  license: 'CC0 1.0',
  licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  attribution: 'Mullet: drawn for this project, CC0 1.0',
  shareAlike: false,
  unrestricted: true,
};

const arms = (id: string): Arms => ({
  shape: 'heater',
  field: { division: 'plain', tinctures: ['azure', 'or'] },
  ordinary: { kind: 'bend', tincture: 'or' },
  charge: { id, count: 2, tincture: 'argent', placement: 'field', arrangement: 'default' },
});

describe('export', () => {
  it('flags ShareAlike when a BY-SA asset is used', () => {
    const c = exportCredits(arms('lion-rampant'), [lionBySa, mulletCc0]);
    expect(c.shareAlike).toBe(true);
    expect(c.assets).toHaveLength(1);
    expect(c.lines.join(' ')).toMatch(/CC BY-SA 4\.0/);
  });

  it('needs no conditions for CC0 starter charges', () => {
    const c = exportCredits(arms('mullet'), [lionBySa, mulletCc0]);
    expect(c.shareAlike).toBe(false);
    expect(c.assets).toHaveLength(0);
  });

  it('writes a self-contained SVG with blazon and credits in the metadata', () => {
    const symbols = new Map([['lion-rampant', { viewBox: '0 0 100 100', body: '<path fill="currentColor" d="M0 0h10v10z"/>' }]]);
    const credits = exportCredits(arms('lion-rampant'), [lionBySa]);
    const svg = exportSvg(arms('lion-rampant'), 'Azure, a bend Or between two lions rampant Argent', symbols, credits, 'https://example.com/make');
    expect(svg).not.toMatch(/var\(--/);
    expect(svg).not.toMatch(/currentColor/);
    expect(svg).toContain('<metadata>');
    expect(svg).toContain('<dc:title>Azure, a bend Or between two lions rampant Argent</dc:title>');
    expect(svg).toContain('A. Artist');
    expect(svg).toContain('creativecommons.org/licenses/by-sa/4.0/');
    expect(svg).toMatch(/^<\?xml/);
  });

  it('makes tidy filenames', () => {
    expect(filenameFor('Azure, a bend Or')).toBe('azure-a-bend-or');
  });
});
