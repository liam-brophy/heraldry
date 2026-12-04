import { describe, expect, it } from 'vitest';
import { article, blazon, blazonField, pluralizeTerm, type ChargeLookup } from './blazon';
import type { Arms } from './model';

const terms: Record<string, [string, string]> = {
  'lion-rampant': ['lion rampant', 'lions rampant'],
  mullet: ['mullet', 'mullets'],
  escallop: ['escallop', 'escallops'],
  'fleur-de-lis': ['fleur-de-lis', 'fleurs-de-lis'],
};
const lookup: ChargeLookup = (id) => (terms[id] ? { singular: terms[id][0], plural: terms[id][1] } : undefined);

function arms(partial: Partial<Arms>): Arms {
  return {
    shape: 'heater',
    field: { division: 'plain', tinctures: ['azure', 'or'] },
    ordinary: null,
    charge: null,
    ...partial,
  };
}

describe('blazonField', () => {
  it('names a plain field by its tincture', () => {
    expect(blazonField({ division: 'plain', tinctures: ['gules', 'or'] })).toBe('Gules');
  });

  it('names divisions with both tinctures, dexter/chief first', () => {
    expect(blazonField({ division: 'per-pale', tinctures: ['or', 'azure'] })).toBe('Per pale Or and Azure');
    expect(blazonField({ division: 'quarterly', tinctures: ['argent', 'sable'] })).toBe('Quarterly Argent and Sable');
    expect(blazonField({ division: 'per-bend-sinister', tinctures: ['vert', 'or'] })).toBe(
      'Per bend sinister Vert and Or',
    );
  });

  it('treats a division of one tincture as plain', () => {
    expect(blazonField({ division: 'per-fess', tinctures: ['or', 'or'] })).toBe('Or');
  });

  it('names furs', () => {
    expect(blazonField({ division: 'plain', tinctures: ['ermine', 'or'] })).toBe('Ermine');
  });
});

describe('blazon', () => {
  it('field alone', () => {
    expect(blazon(arms({}))).toBe('Azure');
  });

  it('field and ordinary', () => {
    expect(blazon(arms({ ordinary: { kind: 'bend', tincture: 'or' } }))).toBe('Azure, a bend Or');
    expect(blazon(arms({ ordinary: { kind: 'bend-sinister', tincture: 'argent' } }))).toBe(
      'Azure, a bend sinister Argent',
    );
  });

  it('the example from the brief', () => {
    expect(
      blazon(
        arms({
          ordinary: { kind: 'bend', tincture: 'or' },
          charge: { id: 'lion-rampant', count: 2, tincture: 'argent', placement: 'field', arrangement: 'default' },
        }),
        lookup,
      ),
    ).toBe('Azure, a bend Or between two lions rampant Argent');
  });

  it('names a shared tincture once', () => {
    expect(
      blazon(
        arms({
          field: { division: 'plain', tinctures: ['gules', 'or'] },
          ordinary: { kind: 'chevron', tincture: 'or' },
          charge: { id: 'mullet', count: 3, tincture: 'or', placement: 'field', arrangement: 'default' },
        }),
        lookup,
      ),
    ).toBe('Gules, a chevron between three mullets Or');
  });

  it('uses "an" before a vowel', () => {
    expect(
      blazon(
        arms({ charge: { id: 'escallop', count: 1, tincture: 'argent', placement: 'field', arrangement: 'default' } }),
        lookup,
      ),
    ).toBe('Azure, an escallop Argent');
  });

  it('blazons an arrangement other than the default', () => {
    expect(
      blazon(
        arms({ charge: { id: 'mullet', count: 3, tincture: 'or', placement: 'field', arrangement: 'in-bend' } }),
        lookup,
      ),
    ).toBe('Azure, three mullets in bend Or');
  });

  it('leaves the two-and-one default unsaid', () => {
    expect(
      blazon(
        arms({ charge: { id: 'fleur-de-lis', count: 3, tincture: 'or', placement: 'field', arrangement: 'default' } }),
        lookup,
      ),
    ).toBe('Azure, three fleurs-de-lis Or');
  });

  it('puts a chief after the charges', () => {
    expect(
      blazon(
        arms({
          ordinary: { kind: 'chief', tincture: 'or' },
          charge: { id: 'mullet', count: 3, tincture: 'argent', placement: 'field', arrangement: 'default' },
        }),
        lookup,
      ),
    ).toBe('Azure, three mullets Argent, a chief Or');
  });

  it('joins charges and a chief of the same tincture', () => {
    expect(
      blazon(
        arms({
          field: { division: 'plain', tinctures: ['gules', 'or'] },
          ordinary: { kind: 'chief', tincture: 'or' },
          charge: { id: 'mullet', count: 3, tincture: 'or', placement: 'field', arrangement: 'default' },
        }),
        lookup,
      ),
    ).toBe('Gules, three mullets and a chief Or');
  });

  it('puts a bordure after the charges', () => {
    expect(
      blazon(
        arms({
          ordinary: { kind: 'bordure', tincture: 'gules' },
          charge: { id: 'lion-rampant', count: 1, tincture: 'or', placement: 'field', arrangement: 'default' },
        }),
        lookup,
      ),
    ).toBe('Azure, a lion rampant Or, a bordure Gules');
  });

  it('places charges on an ordinary', () => {
    expect(
      blazon(
        arms({
          field: { division: 'plain', tinctures: ['argent', 'or'] },
          ordinary: { kind: 'bend', tincture: 'azure' },
          charge: { id: 'mullet', count: 3, tincture: 'or', placement: 'on-ordinary', arrangement: 'default' },
        }),
        lookup,
      ),
    ).toBe('Argent, on a bend Azure three mullets Or');
  });

  it('says "of the field" when charges on an ordinary match the field', () => {
    expect(
      blazon(
        arms({
          field: { division: 'plain', tinctures: ['or', 'or'] },
          ordinary: { kind: 'chief', tincture: 'azure' },
          charge: { id: 'mullet', count: 3, tincture: 'or', placement: 'on-ordinary', arrangement: 'default' },
        }),
        lookup,
      ),
    ).toBe('Or, on a chief Azure three mullets of the field');
  });

  it('works on a divided field', () => {
    expect(
      blazon(
        arms({
          field: { division: 'per-pale', tinctures: ['or', 'gules'] },
          ordinary: { kind: 'fess', tincture: 'sable' },
        }),
      ),
    ).toBe('Per pale Or and Gules, a fess Sable');
  });

  it('falls back to the slug for an unknown charge', () => {
    expect(
      blazon(arms({ charge: { id: 'bear-salient', count: 2, tincture: 'sable', placement: 'field', arrangement: 'in-pale' } })),
    ).toBe('Azure, two bears salient in pale Sable');
  });
});

describe('helpers', () => {
  it('article', () => {
    expect(article('eagle')).toBe('an');
    expect(article('mullet')).toBe('a');
  });

  it('pluralizeTerm', () => {
    expect(pluralizeTerm('lion rampant')).toBe('lions rampant');
    expect(pluralizeTerm('cross crosslet')).toBe('crosses crosslet');
    expect(pluralizeTerm('fleur-de-lis')).toBe('fleurs-de-lis');
    expect(pluralizeTerm('wolf passant')).toBe('wolves passant');
    expect(pluralizeTerm('fly')).toBe('flies');
  });
});
