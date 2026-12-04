/**
 * Arms ⇄ a short, readable URL token.
 *
 *   1_heater_az_bend.or_lion-rampant.ar.2.f.d
 *   │ │      │  │       └ charge: slug . tincture . count . placement(f|o) . arrangement(d|p|x|b)
 *   │ │      │  └ ordinary: kind . tincture   ("-" for none)
 *   │ │      └ field: tincture, or division . tincture . tincture
 *   │ └ shape
 *   └ format version (bump it if the format ever changes; keep old decoders)
 *
 * `_` and `.` survive URLSearchParams unescaped, so the token stays readable.
 * `~` is also accepted as a separator (older links and hand-written tokens).
 * Decoding never throws: anything unreadable falls back to the default.
 */
import {
  DEFAULT_ARMS,
  DIVISIONS,
  ORDINARIES,
  SHAPES,
  normalize,
  type Arrangement,
  type Arms,
  type ChargeGroup,
  type Division,
  type OrdinaryKind,
  type ShieldShape,
} from './model';
import { TINCTURE_INFO, tinctureFromCode, type Tincture } from './tinctures';

export const URL_PARAM = 'arms';
const VERSION = '1';

const ARRANGEMENT_CODES: Record<Arrangement, string> = {
  default: 'd',
  'in-pale': 'p',
  'in-fess': 'x',
  'in-bend': 'b',
};
const ARRANGEMENT_FROM_CODE = Object.fromEntries(
  Object.entries(ARRANGEMENT_CODES).map(([k, v]) => [v, k]),
) as Record<string, Arrangement>;

const code = (t: Tincture) => TINCTURE_INFO[t].code;

export function encodeArms(arms: Arms): string {
  const { shape, field, ordinary, charge } = arms;
  const fieldPart =
    field.division === 'plain'
      ? code(field.tinctures[0])
      : `${field.division}.${code(field.tinctures[0])}.${code(field.tinctures[1])}`;
  const ordinaryPart = ordinary ? `${ordinary.kind}.${code(ordinary.tincture)}` : '-';
  const parts = [VERSION, shape, fieldPart, ordinaryPart];
  if (charge) {
    parts.push(
      [
        charge.id,
        code(charge.tincture),
        charge.count,
        charge.placement === 'on-ordinary' ? 'o' : 'f',
        ARRANGEMENT_CODES[charge.arrangement],
      ].join('.'),
    );
  }
  return parts.join('_');
}

export interface DecodeResult {
  arms: Arms;
  /** True when the token was missing or partly unreadable. */
  fellBack: boolean;
}

export function decodeArms(token: string | null | undefined, knownCharges?: Set<string>): DecodeResult {
  if (!token) return { arms: structuredClone(DEFAULT_ARMS), fellBack: true };
  const [version, shapeRaw, fieldRaw, ordinaryRaw, chargeRaw] = token.split(/[_~]/);
  if (version !== VERSION) return { arms: structuredClone(DEFAULT_ARMS), fellBack: true };

  let fellBack = false;
  const arms: Arms = structuredClone(DEFAULT_ARMS);

  if (SHAPES.includes(shapeRaw as ShieldShape)) arms.shape = shapeRaw as ShieldShape;
  else fellBack = true;

  // Field
  const fieldBits = (fieldRaw ?? '').split('.');
  if (fieldBits.length === 1) {
    const t = tinctureFromCode(fieldBits[0]!);
    if (t) arms.field = { division: 'plain', tinctures: [t, arms.field.tinctures[1]] };
    else fellBack = true;
  } else {
    const [div, a, b] = fieldBits;
    const t1 = tinctureFromCode(a ?? '');
    const t2 = tinctureFromCode(b ?? '');
    if (DIVISIONS.includes(div as Division) && t1 && t2) {
      arms.field = { division: div as Division, tinctures: [t1, t2] };
    } else fellBack = true;
  }

  // Ordinary
  if (ordinaryRaw === '-' || ordinaryRaw === undefined) {
    arms.ordinary = null;
  } else {
    const [kind, t] = ordinaryRaw.split('.');
    const tincture = tinctureFromCode(t ?? '');
    if (ORDINARIES.includes(kind as OrdinaryKind) && tincture) {
      arms.ordinary = { kind: kind as OrdinaryKind, tincture };
    } else {
      arms.ordinary = null;
      fellBack = true;
    }
  }

  // Charge
  arms.charge = null;
  if (chargeRaw) {
    const [id, t, countRaw, placementRaw, arrRaw] = chargeRaw.split('.');
    const tincture = tinctureFromCode(t ?? '');
    const count = Number(countRaw);
    const validId = !!id && /^[a-z0-9-]+$/.test(id) && (!knownCharges || knownCharges.has(id));
    if (validId && tincture && Number.isInteger(count) && count >= 1 && count <= 4) {
      const charge: ChargeGroup = {
        id,
        tincture,
        count,
        placement: placementRaw === 'o' ? 'on-ordinary' : 'field',
        arrangement: ARRANGEMENT_FROM_CODE[arrRaw ?? 'd'] ?? 'default',
      };
      arms.charge = charge;
    } else fellBack = true;
  }

  return { arms: normalize(arms), fellBack };
}
