import { describe, expect, it } from 'vitest';
import { normalizeLicense, attributionLine } from './license.mjs';

describe('licence gate', () => {
  it.each([
    ['Public domain', 'PD'],
    ['PD-old-70', 'PD'],
    ['CC0', 'CC0'],
    ['https://creativecommons.org/publicdomain/zero/1.0/', 'CC0'],
    ['CC BY 4.0', 'CC BY'],
    ['CC BY-SA 3.0', 'CC BY-SA'],
    ['cc-by-sa-4.0', 'CC BY-SA'],
    ['https://creativecommons.org/licenses/by-sa/4.0', 'CC BY-SA'],
    ['https://creativecommons.org/licenses/by/4.0', 'CC BY'],
  ])('accepts %s as %s', (raw, id) => {
    const r = normalizeLicense(raw);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.license.id).toBe(id);
  });

  it.each([
    'CC BY-NC-SA 3.0',
    'https://creativecommons.org/licenses/by-nc-sa/3.0',
    'CC BY-ND 4.0',
    'CC BY-NC 2.0',
    'GPL-3.0',
    'GFDL',
    'Fair use',
    'All rights reserved',
    'Copyright Free',
    '',
    null,
    'Unknown',
  ])('refuses %s', (raw) => {
    expect(normalizeLicense(raw).ok).toBe(false);
  });

  it('marks ShareAlike and unrestricted correctly', () => {
    const sa = normalizeLicense('CC BY-SA 4.0');
    const pd = normalizeLicense('Public domain');
    expect(sa.ok && sa.license.shareAlike).toBe(true);
    expect(sa.ok && sa.license.unrestricted).toBe(false);
    expect(pd.ok && pd.license.unrestricted).toBe(true);
  });

  it('writes an attribution line', () => {
    const r = normalizeLicense('CC BY-SA 4.0');
    if (!r.ok) throw new Error();
    expect(attributionLine({ name: 'Lion', author: 'Jane Doe', license: r.license, via: 'Wikimedia Commons', modified: true })).toBe(
      'Lion by Jane Doe, CC BY-SA 4.0, via Wikimedia Commons (recoloured and cleaned)',
    );
  });
});
