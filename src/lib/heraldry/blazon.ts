/**
 * Arms → blazon. A pure function of the model; no DOM, no I/O.
 *
 * Conventions followed (after Fox-Davies and Boutell):
 *  - Order: field, then the principal ordinary, then charges.
 *  - Tinctures are capitalised; a tincture is named once at the end of a run
 *    of things that share it ("a bend between two lions rampant Or").
 *  - Charges sit "between" most ordinaries; a chief or bordure comes after
 *    the charges instead ("Azure, three mullets Argent, a chief Or").
 *  - Charges on an ordinary: "on a bend Or three mullets Azure"; when they
 *    match a plain field they are "of the field".
 *  - Three charges set two-and-one is the default and goes unsaid.
 */
import type { Arms, ChargeGroup, Field, Ordinary } from './model';
import { isBetweenOrdinary } from './model';
import { TINCTURE_INFO, type Tincture } from './tinctures';

export interface ChargeTerm {
  /** e.g. "lion rampant" */
  singular: string;
  /** e.g. "lions rampant" */
  plural: string;
}

export type ChargeLookup = (id: string) => ChargeTerm | undefined;

const NUMBERS = ['no', 'a', 'two', 'three', 'four', 'five', 'six'];

const ORDINARY_TERMS: Record<Ordinary['kind'], string> = {
  chief: 'chief',
  pale: 'pale',
  fess: 'fess',
  bend: 'bend',
  'bend-sinister': 'bend sinister',
  chevron: 'chevron',
  cross: 'cross',
  saltire: 'saltire',
  bordure: 'bordure',
  pile: 'pile',
};

const DIVISION_TERMS: Record<Exclude<Field['division'], 'plain'>, string> = {
  'per-pale': 'Per pale',
  'per-fess': 'Per fess',
  'per-bend': 'Per bend',
  'per-bend-sinister': 'Per bend sinister',
  'per-chevron': 'Per chevron',
  'per-saltire': 'Per saltire',
  quarterly: 'Quarterly',
};

export function tinctureTerm(t: Tincture): string {
  return TINCTURE_INFO[t].blazon;
}

/** "a" or "an" for a following word (heraldic terms are well behaved: no silent h). */
export function article(word: string): string {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

/** Default plural for a charge term: pluralise the head noun only ("cross crosslet" → "crosses crosslet"). */
export function pluralizeTerm(term: string): string {
  const [head, ...rest] = term.split(' ');
  if (!head) return term;
  // Hyphenated compounds pluralise their first element: fleur-de-lis → fleurs-de-lis.
  const [first, ...hyphenRest] = head.split('-');
  const plural = pluralizeWord(first!);
  const newHead = [plural, ...hyphenRest].join('-');
  return [newHead, ...rest].join(' ');
}

function pluralizeWord(word: string): string {
  const irregular: Record<string, string> = {
    wolf: 'wolves',
    leaf: 'leaves',
    goose: 'geese',
    mouse: 'mice',
    fish: 'fish',
    sheep: 'sheep',
    fleur: 'fleurs',
  };
  if (irregular[word]) return irregular[word];
  if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

export function blazonField(field: Field): string {
  const [first, second] = field.tinctures;
  if (field.division === 'plain' || first === second) return tinctureTerm(first);
  return `${DIVISION_TERMS[field.division]} ${tinctureTerm(first)} and ${tinctureTerm(second)}`;
}

function ordinaryPhrase(ordinary: Ordinary): string {
  const term = ORDINARY_TERMS[ordinary.kind];
  return `${article(term)} ${term}`;
}

function chargePhrase(charge: ChargeGroup, lookup: ChargeLookup): string {
  const term = lookup(charge.id) ?? { singular: charge.id.replace(/-/g, ' '), plural: pluralizeTerm(charge.id.replace(/-/g, ' ')) };
  const noun = charge.count === 1 ? term.singular : term.plural;
  const number = charge.count === 1 ? article(noun) : (NUMBERS[charge.count] ?? String(charge.count));
  let phrase = `${number} ${noun}`;
  if (charge.count > 1 && charge.arrangement !== 'default' && charge.placement === 'field') {
    phrase += ` ${charge.arrangement.replace('-', ' ')}`;
  }
  return phrase;
}

function plainFieldTincture(field: Field): Tincture | null {
  const [first, second] = field.tinctures;
  return field.division === 'plain' || first === second ? first : null;
}

/** Generate the blazon for a coat of arms. */
export function blazon(arms: Arms, lookup: ChargeLookup = () => undefined): string {
  const field = blazonField(arms.field);
  const { ordinary, charge } = arms;
  const fieldTincture = plainFieldTincture(arms.field);

  if (!ordinary && !charge) return field;

  if (ordinary && !charge) {
    return `${field}, ${ordinaryPhrase(ordinary)} ${tinctureTerm(ordinary.tincture)}`;
  }

  if (!ordinary && charge) {
    return `${field}, ${chargePhrase(charge, lookup)} ${tinctureTerm(charge.tincture)}`;
  }

  // Both an ordinary and charges from here on.
  const o = ordinary!;
  const c = charge!;
  const oT = tinctureTerm(o.tincture);
  const cT = tinctureTerm(c.tincture);
  const charges = chargePhrase(c, lookup);

  if (c.placement === 'on-ordinary') {
    const onTincture = fieldTincture === c.tincture ? 'of the field' : cT;
    return `${field}, on ${ordinaryPhrase(o)} ${oT} ${charges} ${onTincture}`;
  }

  if (isBetweenOrdinary(o.kind)) {
    if (o.tincture === c.tincture) {
      return `${field}, ${ordinaryPhrase(o)} between ${charges} ${cT}`;
    }
    return `${field}, ${ordinaryPhrase(o)} ${oT} between ${charges} ${cT}`;
  }

  // Chief or bordure: charges first, then the ordinary.
  if (o.tincture === c.tincture) {
    return `${field}, ${charges} and ${ordinaryPhrase(o)} ${oT}`;
  }
  return `${field}, ${charges} ${cT}, ${ordinaryPhrase(o)} ${oT}`;
}
