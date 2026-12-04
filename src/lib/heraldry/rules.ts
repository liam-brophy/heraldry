/**
 * The rule of tincture: metal on colour, colour on metal.
 * We warn, never block. Plenty of real arms break the rule on purpose
 * (the arms of Jerusalem are Or on Argent), and some ignore it by accident.
 */
import type { Arms } from './model';
import { TINCTURE_INFO, tinctureClass, type Tincture } from './tinctures';

export const RULE_EXPLANATION =
  'The rule of tincture: put a metal (Or, Argent) on a colour, or a colour on a metal, never like on like, so arms read from a distance.';

export interface TinctureWarning {
  /** What sits on what, in words. */
  message: string;
  kind: 'metal-on-metal' | 'colour-on-colour' | 'same-tincture';
}

function check(top: Tincture, grounds: Tincture[], what: string, onWhat: string, plural = false): TinctureWarning | null {
  const unique = [...new Set(grounds)];
  if (unique.length === 1 && unique[0] === top) {
    return {
      kind: 'same-tincture',
      message: `The ${what} ${plural ? 'are' : 'is'} ${TINCTURE_INFO[top].blazon} on ${TINCTURE_INFO[top].blazon}, so ${plural ? 'they' : 'it'} won't be visible.`,
    };
  }
  const topClass = tinctureClass(top);
  if (topClass === 'fur') return null;
  // On a party field of metal and colour, anything goes.
  if (!unique.every((g) => tinctureClass(g) === topClass)) return null;
  const names = unique.map((g) => TINCTURE_INFO[g].blazon).join(' and ');
  return {
    kind: topClass === 'metal' ? 'metal-on-metal' : 'colour-on-colour',
    message: `${topClass === 'metal' ? 'Metal on metal' : 'Colour on colour'}: the ${what} (${TINCTURE_INFO[top].blazon}) ${plural ? 'lie' : 'lies'} on ${onWhat} (${names}).`,
  };
}

export function tinctureWarnings(arms: Arms): TinctureWarning[] {
  const warnings: TinctureWarning[] = [];
  const { field, ordinary, charge } = arms;
  const fieldTinctures: Tincture[] =
    field.division === 'plain' ? [field.tinctures[0]] : [...field.tinctures];

  if (ordinary) {
    const w = check(ordinary.tincture, fieldTinctures, ordinary.kind.replace('-', ' '), 'the field');
    if (w) warnings.push(w);
  }

  if (charge) {
    const ground =
      charge.placement === 'on-ordinary' && ordinary ? [ordinary.tincture] : fieldTinctures;
    const onWhat = charge.placement === 'on-ordinary' && ordinary ? `the ${ordinary.kind.replace('-', ' ')}` : 'the field';
    const w = check(charge.tincture, ground, charge.count === 1 ? 'charge' : 'charges', onWhat, charge.count > 1);
    if (w) warnings.push(w);
  }

  return warnings;
}
