/**
 * The arms data model. One plain object describes a shield completely;
 * the SVG, the blazon and the share URL are all derived from it.
 */
import type { Tincture } from './tinctures';

export const SHAPES = ['heater', 'french', 'spanish', 'lozenge', 'roundel'] as const;
export type ShieldShape = (typeof SHAPES)[number];

export const DIVISIONS = [
  'plain',
  'per-pale',
  'per-fess',
  'per-bend',
  'per-bend-sinister',
  'per-chevron',
  'per-saltire',
  'quarterly',
] as const;
export type Division = (typeof DIVISIONS)[number];

export const ORDINARIES = [
  'chief',
  'pale',
  'fess',
  'bend',
  'bend-sinister',
  'chevron',
  'cross',
  'saltire',
  'bordure',
  'pile',
] as const;
export type OrdinaryKind = (typeof ORDINARIES)[number];

/** Where a charge group sits. */
export type Placement = 'field' | 'on-ordinary';

/** How several charges on the field are set out. '2-1' is the unblazoned default for three. */
export const ARRANGEMENTS = ['default', 'in-pale', 'in-fess', 'in-bend'] as const;
export type Arrangement = (typeof ARRANGEMENTS)[number];

export interface Field {
  division: Division;
  /** First tincture is dexter / chief; second is used only when divided. */
  tinctures: [Tincture, Tincture];
}

export interface Ordinary {
  kind: OrdinaryKind;
  tincture: Tincture;
}

export interface ChargeGroup {
  /** Slug from src/data/charges.json. */
  id: string;
  count: number;
  tincture: Tincture;
  placement: Placement;
  arrangement: Arrangement;
}

export interface Arms {
  shape: ShieldShape;
  field: Field;
  ordinary: Ordinary | null;
  charge: ChargeGroup | null;
}

export const DEFAULT_ARMS: Arms = {
  shape: 'heater',
  field: { division: 'plain', tinctures: ['azure', 'or'] },
  ordinary: { kind: 'bend', tincture: 'or' },
  charge: null,
};

export const SHAPE_LABELS: Record<ShieldShape, string> = {
  heater: 'Heater',
  french: 'French',
  spanish: 'Spanish (rounded)',
  lozenge: 'Lozenge',
  roundel: 'Roundel (kamon-style)',
};

export const DIVISION_LABELS: Record<Division, string> = {
  plain: 'Plain',
  'per-pale': 'Per pale',
  'per-fess': 'Per fess',
  'per-bend': 'Per bend',
  'per-bend-sinister': 'Per bend sinister',
  'per-chevron': 'Per chevron',
  'per-saltire': 'Per saltire',
  quarterly: 'Quarterly',
};

export const ORDINARY_LABELS: Record<OrdinaryKind, string> = {
  chief: 'Chief',
  pale: 'Pale',
  fess: 'Fess',
  bend: 'Bend',
  'bend-sinister': 'Bend sinister',
  chevron: 'Chevron',
  cross: 'Cross',
  saltire: 'Saltire',
  bordure: 'Bordure',
  pile: 'Pile',
};

export const ARRANGEMENT_LABELS: Record<Arrangement, string> = {
  default: 'Default',
  'in-pale': 'In pale (stacked)',
  'in-fess': 'In fess (side by side)',
  'in-bend': 'In bend (diagonal)',
};

/** Ordinaries that charges can sit "between" (the rest are blazoned after the charges). */
export function isBetweenOrdinary(kind: OrdinaryKind): boolean {
  return kind !== 'chief' && kind !== 'bordure';
}

/** Ordinaries that can carry charges on them. */
export function canBearCharges(kind: OrdinaryKind): boolean {
  return kind !== 'bordure';
}

/** Which charge counts make sense for the current layout. */
export function allowedCounts(arms: Arms): number[] {
  const { ordinary, charge } = arms;
  if (!ordinary || !charge) return [1, 2, 3];
  if (charge.placement === 'on-ordinary') return [1, 2, 3];
  if (!isBetweenOrdinary(ordinary.kind)) return [1, 2, 3];
  switch (ordinary.kind) {
    case 'bend':
    case 'bend-sinister':
    case 'pale':
    case 'pile':
      return [2];
    case 'cross':
    case 'saltire':
      return [2, 4];
    default:
      return [2, 3];
  }
}

/** Arrangements apply to 2 or 3 charges on the field with no ordinary in the way. */
export function allowedArrangements(arms: Arms): Arrangement[] {
  const { ordinary, charge } = arms;
  if (!charge || charge.count < 2) return ['default'];
  if (charge.placement === 'on-ordinary') return ['default'];
  if (ordinary && isBetweenOrdinary(ordinary.kind)) return ['default'];
  if (charge.count === 2) return ['in-fess', 'in-pale', 'in-bend'];
  return ['default', 'in-pale', 'in-fess', 'in-bend'];
}

/**
 * Bring arms into a consistent state after any edit: counts and
 * arrangements the layout can't draw are snapped to the nearest valid one.
 */
export function normalize(arms: Arms): Arms {
  const next: Arms = structuredClone(arms);
  const { ordinary, charge } = next;
  if (charge) {
    if (charge.placement === 'on-ordinary' && (!ordinary || !canBearCharges(ordinary.kind))) {
      charge.placement = 'field';
    }
    const counts = allowedCounts(next);
    if (!counts.includes(charge.count)) {
      charge.count = counts.reduce((best, c) =>
        Math.abs(c - charge.count) < Math.abs(best - charge.count) ? c : best,
      );
    }
    const arrangements = allowedArrangements(next);
    if (!arrangements.includes(charge.arrangement)) charge.arrangement = arrangements[0]!;
  }
  return next;
}
