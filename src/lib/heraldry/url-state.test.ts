import { describe, expect, it } from 'vitest';
import { decodeArms, encodeArms } from './url-state';
import { DEFAULT_ARMS, type Arms } from './model';

describe('url state', () => {
  const samples: Arms[] = [
    DEFAULT_ARMS,
    {
      shape: 'lozenge',
      field: { division: 'quarterly', tinctures: ['or', 'gules'] },
      ordinary: null,
      charge: null,
    },
    {
      shape: 'heater',
      field: { division: 'plain', tinctures: ['azure', 'or'] },
      ordinary: { kind: 'bend', tincture: 'or' },
      charge: { id: 'lion-rampant', count: 2, tincture: 'argent', placement: 'field', arrangement: 'default' },
    },
    {
      shape: 'roundel',
      field: { division: 'per-chevron', tinctures: ['ermine', 'vair'] },
      ordinary: { kind: 'chief', tincture: 'sable' },
      charge: { id: 'mullet', count: 3, tincture: 'or', placement: 'on-ordinary', arrangement: 'default' },
    },
    {
      shape: 'spanish',
      field: { division: 'plain', tinctures: ['vert', 'or'] },
      ordinary: null,
      charge: { id: 'mullet', count: 3, tincture: 'argent', placement: 'field', arrangement: 'in-bend' },
    },
  ];

  it.each(samples.map((s) => [encodeArms(s), s]))('round-trips %s', (token, sample) => {
    const { arms, fellBack } = decodeArms(token);
    expect(fellBack).toBe(false);
    // Plain fields only keep their first tincture in the URL.
    const expected = structuredClone(sample);
    if (expected.field.division === 'plain') expected.field.tinctures[1] = arms.field.tinctures[1];
    expect(arms).toEqual(expected);
  });

  it('produces a short, readable token', () => {
    expect(encodeArms(samples[2]!)).toBe('1_heater_az_bend.or_lion-rampant.ar.2.f.d');
  });

  it('accepts ~ as a separator too', () => {
    expect(decodeArms('1~heater~az~bend.or').fellBack).toBe(false);
  });

  it('falls back to the default for nonsense, without throwing', () => {
    for (const junk of [null, '', '2~heater', 'hello', '1~triangle~zz~bend.zz', '1~heater~az~bend.or~<script>.ar.2']) {
      const { arms, fellBack } = decodeArms(junk);
      expect(fellBack).toBe(true);
      expect(arms.shape).toBeDefined();
    }
  });

  it('rejects charges not in the manifest when given one', () => {
    const { arms, fellBack } = decodeArms('1~heater~az~-~unicorn.ar.1.f.d', new Set(['mullet']));
    expect(arms.charge).toBeNull();
    expect(fellBack).toBe(true);
  });

  it('snaps impossible counts to valid ones', () => {
    // A bend allows exactly two charges "between".
    const { arms } = decodeArms('1~heater~az~bend.or~mullet.ar.3.f.d');
    expect(arms.charge?.count).toBe(2);
  });
});
