/**
 * Random arms for the builder's Randomize button.
 *
 * The structure (shape, division, ordinary, charges) is drawn at random, then
 * the tinctures are chosen to obey the rule of tincture, so a random shield
 * always reads well. The builder still warns about the rule; random arms just
 * never trigger it.
 */
import { ARRANGEMENTS, DEFAULT_ARMS, DIVISIONS, ORDINARIES, SHAPES, canBearCharges, normalize, type Arms } from './model';
import { tinctureWarnings } from './rules';
import { COLOURS, FURS, METALS, type Tincture } from './tinctures';

/** Returns a number in [0, 1), like Math.random. Injected so tests can seed it. */
export type Rng = () => number;

const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;
const chance = (p: number, rng: Rng) => rng() < p;

/** Plain fields are commonest in real arms; furs are rarer than metals and colours. */
function plainFieldTincture(rng: Rng): Tincture {
  if (chance(0.1, rng)) return pick(FURS, rng);
  return chance(0.5, rng) ? pick(METALS, rng) : pick(COLOURS, rng);
}

/**
 * A tincture for whatever sits on top (`apply` puts it there), chosen from
 * those that raise no warning and don't repeat a tincture underneath.
 * Falls back to any warning-free tincture, then to anything at all.
 */
function contrasting(arms: Arms, under: Tincture[], apply: (a: Arms, t: Tincture) => void, rng: Rng): Tincture {
  const ok = (t: Tincture) => {
    const trial = structuredClone(arms);
    apply(trial, t);
    return tinctureWarnings(trial).length === 0;
  };
  // Metals and colours only on top: furs as charges and ordinaries are rare and hard to read.
  const candidates = [...METALS, ...COLOURS] as Tincture[];
  const best = candidates.filter((t) => ok(t) && !under.includes(t));
  if (best.length) return pick(best, rng);
  const fallback = candidates.filter(ok);
  return pick(fallback.length ? fallback : candidates, rng);
}

export function randomArms(chargeSlugs: readonly string[], rng: Rng = Math.random): Arms {
  const division = chance(0.45, rng) ? 'plain' : pick(DIVISIONS.filter((d) => d !== 'plain'), rng);

  // A divided field pairs a metal with a colour, either way round.
  let tinctures: [Tincture, Tincture];
  if (division === 'plain') {
    // The second tincture is unused on a plain field and isn't in the share URL;
    // keep the default so a reload gives back exactly these arms.
    tinctures = [plainFieldTincture(rng), DEFAULT_ARMS.field.tinctures[1]];
  } else {
    const pair: [Tincture, Tincture] = [pick(METALS, rng), pick(COLOURS, rng)];
    tinctures = chance(0.5, rng) ? pair : [pair[1], pair[0]];
  }

  let arms: Arms = {
    shape: pick(SHAPES, rng),
    field: { division, tinctures },
    ordinary: null,
    charge: null,
  };
  const fieldTinctures = division === 'plain' ? [tinctures[0]] : [...tinctures];

  if (chance(0.6, rng)) {
    const kind = pick(ORDINARIES, rng);
    arms.ordinary = { kind, tincture: 'or' };
    arms.ordinary.tincture = contrasting(arms, fieldTinctures, (a, t) => (a.ordinary!.tincture = t), rng);
  }

  // Always something on a plain undivided field, so the result is never just a colour.
  const wantCharge = chargeSlugs.length > 0 && (chance(0.7, rng) || (!arms.ordinary && division === 'plain'));
  if (wantCharge) {
    const onOrdinary = arms.ordinary && canBearCharges(arms.ordinary.kind) && chance(0.3, rng);
    arms.charge = {
      id: pick(chargeSlugs, rng),
      count: pick([1, 2, 3, 3], rng), // three is heraldry's favourite number
      tincture: 'or',
      placement: onOrdinary ? 'on-ordinary' : 'field',
      arrangement: pick(ARRANGEMENTS, rng),
    };
    // Snap count, placement and arrangement to what the layout can draw before
    // choosing a tincture, since placement decides what the charges lie on.
    arms = normalize(arms);
    const charge = arms.charge!;
    const ground = charge.placement === 'on-ordinary' && arms.ordinary ? [arms.ordinary.tincture] : fieldTinctures;
    charge.tincture = contrasting(arms, ground, (a, t) => (a.charge!.tincture = t), rng);
  }

  return normalize(arms);
}
