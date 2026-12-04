import { describe, expect, it } from 'vitest';
import { tinctureWarnings } from './rules';
import type { Arms } from './model';

const base: Arms = {
  shape: 'heater',
  field: { division: 'plain', tinctures: ['azure', 'or'] },
  ordinary: null,
  charge: null,
};

describe('rule of tincture', () => {
  it('accepts metal on colour', () => {
    expect(tinctureWarnings({ ...base, ordinary: { kind: 'bend', tincture: 'or' } })).toEqual([]);
  });

  it('warns on colour on colour', () => {
    const [w] = tinctureWarnings({ ...base, ordinary: { kind: 'fess', tincture: 'gules' } });
    expect(w?.kind).toBe('colour-on-colour');
  });

  it('warns on metal on metal', () => {
    const [w] = tinctureWarnings({
      ...base,
      field: { division: 'plain', tinctures: ['argent', 'or'] },
      ordinary: { kind: 'cross', tincture: 'or' },
    });
    expect(w?.kind).toBe('metal-on-metal');
  });

  it('warns when a charge matches what it lies on', () => {
    const [w] = tinctureWarnings({
      ...base,
      ordinary: { kind: 'bend', tincture: 'or' },
      charge: { id: 'mullet', count: 3, tincture: 'or', placement: 'on-ordinary', arrangement: 'default' },
    });
    expect(w?.kind).toBe('same-tincture');
  });

  it('checks charges on an ordinary against the ordinary, not the field', () => {
    expect(
      tinctureWarnings({
        ...base,
        ordinary: { kind: 'bend', tincture: 'or' },
        charge: { id: 'mullet', count: 3, tincture: 'azure', placement: 'on-ordinary', arrangement: 'default' },
      }),
    ).toEqual([]);
  });

  it('lets anything sit on a field party of metal and colour', () => {
    expect(
      tinctureWarnings({
        ...base,
        field: { division: 'per-pale', tinctures: ['or', 'gules'] },
        ordinary: { kind: 'fess', tincture: 'azure' },
      }),
    ).toEqual([]);
  });

  it('exempts furs', () => {
    expect(
      tinctureWarnings({
        ...base,
        field: { division: 'plain', tinctures: ['ermine', 'or'] },
        ordinary: { kind: 'chief', tincture: 'argent' },
      }),
    ).toEqual([]);
  });
});
