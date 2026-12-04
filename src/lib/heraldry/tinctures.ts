/**
 * The heraldic tinctures: two metals, five colours, two furs.
 * Hex values mirror src/styles/tokens.css; a unit test keeps them in step.
 */

export const METALS = ['or', 'argent'] as const;
export const COLOURS = ['gules', 'azure', 'vert', 'purpure', 'sable'] as const;
export const FURS = ['ermine', 'vair'] as const;

export type Metal = (typeof METALS)[number];
export type Colour = (typeof COLOURS)[number];
export type Fur = (typeof FURS)[number];
export type Tincture = Metal | Colour | Fur;

export const TINCTURES: readonly Tincture[] = [...METALS, ...COLOURS, ...FURS];

export type TinctureClass = 'metal' | 'colour' | 'fur';

export interface TinctureInfo {
  id: Tincture;
  /** As written in blazon (capitalised by modern convention). */
  blazon: string;
  /** Plain-English name for labels and screen readers. */
  plain: string;
  /** Two-letter code used in share URLs. */
  code: string;
  kind: TinctureClass;
  /** Hex used when exporting (CSS variables are resolved to these). */
  hex: string;
}

export const TINCTURE_INFO: Record<Tincture, TinctureInfo> = {
  or: { id: 'or', blazon: 'Or', plain: 'gold', code: 'or', kind: 'metal', hex: '#e2b13c' },
  argent: { id: 'argent', blazon: 'Argent', plain: 'silver (white)', code: 'ar', kind: 'metal', hex: '#fbfaf7' },
  gules: { id: 'gules', blazon: 'Gules', plain: 'red', code: 'gu', kind: 'colour', hex: '#d6402a' },
  azure: { id: 'azure', blazon: 'Azure', plain: 'blue', code: 'az', kind: 'colour', hex: '#2a5db0' },
  vert: { id: 'vert', blazon: 'Vert', plain: 'green', code: 'vt', kind: 'colour', hex: '#2f7a4a' },
  purpure: { id: 'purpure', blazon: 'Purpure', plain: 'purple', code: 'pu', kind: 'colour', hex: '#7b3f8c' },
  sable: { id: 'sable', blazon: 'Sable', plain: 'black', code: 'sa', kind: 'colour', hex: '#141414' },
  ermine: { id: 'ermine', blazon: 'Ermine', plain: 'ermine (white with black spots)', code: 'er', kind: 'fur', hex: '#fbfaf7' },
  vair: { id: 'vair', blazon: 'Vair', plain: 'vair (blue and white bells)', code: 'va', kind: 'fur', hex: '#2a5db0' },
};

/** Line colour for outlines, hatching and ermine spots. */
export const LINE_HEX = '#141414';

export function tinctureClass(t: Tincture): TinctureClass {
  return TINCTURE_INFO[t].kind;
}

export function isTincture(value: unknown): value is Tincture {
  return typeof value === 'string' && value in TINCTURE_INFO;
}

const BY_CODE = new Map(TINCTURES.map((t) => [TINCTURE_INFO[t].code, t]));

export function tinctureFromCode(code: string): Tincture | undefined {
  return BY_CODE.get(code);
}

/** The SVG paint for a tincture on the page: a CSS variable or a fur pattern. */
export function tincturePaint(t: Tincture, idPrefix = ''): string {
  if (t === 'ermine' || t === 'vair') return `url(#${idPrefix}fur-${t})`;
  return `var(--${t})`;
}
