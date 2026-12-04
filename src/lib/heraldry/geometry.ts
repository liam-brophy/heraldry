/**
 * Shield geometry on a 200 × 240 canvas.
 *
 * Divisions and ordinaries are drawn oversize and clipped to the shield, so
 * one set of shapes serves every shield outline. Bands (bend, fess, cross…)
 * are stroked centre lines: stroking twice, black under tincture, gives the
 * engraved outline for free and keeps crossings clean.
 */
import type { Arms, Division, OrdinaryKind, ShieldShape } from './model';
import { isBetweenOrdinary } from './model';

export const W = 200;
export const H = 240;
export const BAND = 50;            // width of a bend, fess, pale…
export const CHIEF = 72;           // depth of a chief (3/10 of the height)
export const BORDURE = 22;
export const LINE = 1.5;           // outline weight

interface ShapeGeometry {
  path: string;
  /** Fess point: the visual centre of the field. */
  fp: number;
  /** Scale for charges on the field (narrow shapes need smaller charges). */
  fieldScale: number;
}

export const SHAPE_GEOMETRY: Record<ShieldShape, ShapeGeometry> = {
  heater: {
    path: 'M0,0 H200 V100 C200,172 154,214 100,240 C46,214 0,172 0,100 Z',
    fp: 105,
    fieldScale: 1,
  },
  french: {
    path: 'M0,0 H200 V196 Q200,220 176,220 H128 Q108,220 100,240 Q92,220 72,220 H24 Q0,220 0,196 Z',
    fp: 108,
    fieldScale: 1,
  },
  spanish: {
    path: 'M0,0 H200 V140 A100,100 0 0 1 0,140 Z',
    fp: 112,
    fieldScale: 1,
  },
  lozenge: {
    path: 'M100,0 L182,120 L100,240 L18,120 Z',
    fp: 120,
    fieldScale: 0.7,
  },
  roundel: {
    path: 'M100,20 A100,100 0 1 1 99.99,20 Z',
    fp: 120,
    fieldScale: 0.85,
  },
};

/** Region painted with the second tincture, and the partition line(s) on top. */
export function divisionShapes(division: Division, fp: number): { fill: string; line: string } | null {
  switch (division) {
    case 'plain':
      return null;
    case 'per-pale':
      return { fill: 'M100,-20 H320 V320 H100 Z', line: 'M100,-20 V320' };
    case 'per-fess':
      return { fill: `M-20,${fp} H220 V320 H-20 Z`, line: `M-20,${fp} H220` };
    case 'per-bend':
      return {
        fill: `M-300,${fp - 400} L500,${fp + 400} L-300,${fp + 400} Z`,
        line: `M-300,${fp - 400} L500,${fp + 400}`,
      };
    case 'per-bend-sinister':
      return {
        fill: `M500,${fp - 400} L-300,${fp + 400} L500,${fp + 400} Z`,
        line: `M500,${fp - 400} L-300,${fp + 400}`,
      };
    case 'per-chevron': {
      const apex = fp - 30;
      return {
        fill: `M-200,${apex + 300} L100,${apex} L400,${apex + 300} Z`,
        line: `M-200,${apex + 300} L100,${apex} L400,${apex + 300}`,
      };
    }
    case 'per-saltire':
      return {
        fill: `M100,${fp} L-300,${fp - 400} L-300,${fp + 400} Z M100,${fp} L500,${fp - 400} L500,${fp + 400} Z`,
        line: `M-300,${fp - 400} L500,${fp + 400} M500,${fp - 400} L-300,${fp + 400}`,
      };
    case 'quarterly':
      return {
        fill: `M100,-20 H320 V${fp} H100 Z M-20,${fp} H100 V320 H-20 Z`,
        line: `M100,-20 V320 M-20,${fp} H220`,
      };
  }
}

export type OrdinaryShape =
  | { type: 'band'; d: string; width: number }
  | { type: 'area'; d: string }
  | { type: 'bordure'; width: number };

export function ordinaryShape(kind: OrdinaryKind, fp: number): OrdinaryShape {
  switch (kind) {
    case 'chief':
      return { type: 'area', d: `M-20,-20 H220 V${CHIEF} H-20 Z` };
    case 'pale':
      return { type: 'band', d: 'M100,-20 V320', width: BAND };
    case 'fess':
      return { type: 'band', d: `M-20,${fp} H220`, width: BAND };
    case 'bend':
      return { type: 'band', d: `M-100,${fp - 200} L300,${fp + 200}`, width: BAND };
    case 'bend-sinister':
      return { type: 'band', d: `M300,${fp - 200} L-100,${fp + 200}`, width: BAND };
    case 'chevron':
      return { type: 'band', d: `M-80,${fp + 172} L100,${fp - 30} L280,${fp + 172}`, width: BAND };
    case 'cross':
      return { type: 'band', d: `M100,-20 V320 M-20,${fp} H220`, width: BAND };
    case 'saltire':
      return {
        type: 'band',
        d: `M-100,${fp - 200} L300,${fp + 200} M300,${fp - 200} L-100,${fp + 200}`,
        width: BAND,
      };
    case 'pile':
      return { type: 'area', d: `M46,-20 H154 L100,${Math.round(H * 0.8)} Z` };
    case 'bordure':
      return { type: 'bordure', width: BORDURE };
  }
}

export interface ChargeSlot {
  x: number;
  y: number;
  size: number;
}

type Offset = [dx: number, dy: number, size: number];

// Charges on the field with nothing in the way, as offsets from the fess point.
const FIELD_LAYOUTS: Record<string, Offset[]> = {
  '1': [[0, 0, 112]],
  '2-in-fess': [[-46, 0, 74], [46, 0, 74]],
  '2-in-pale': [[0, -52, 64], [0, 56, 64]],
  '2-in-bend': [[-40, -44, 64], [40, 44, 64]],
  '3-default': [[-44, -40, 60], [44, -40, 60], [0, 50, 60]],
  '3-in-pale': [[0, -64, 48], [0, 0, 48], [0, 64, 48]],
  '3-in-fess': [[-58, 0, 48], [0, 0, 48], [58, 0, 48]],
  '3-in-bend': [[-52, -56, 50], [0, 0, 50], [52, 56, 50]],
};

// Charges either side of an ordinary.
const BETWEEN_LAYOUTS: Partial<Record<OrdinaryKind, Record<number, Offset[]>>> = {
  bend: { 2: [[46, -54, 56], [-46, 54, 56]] },
  'bend-sinister': { 2: [[-46, -54, 56], [46, 54, 56]] },
  pale: { 2: [[-60, 0, 52], [60, 0, 52]] },
  pile: { 2: [[-66, 48, 42], [66, 48, 42]] },
  fess: {
    2: [[0, -62, 50], [0, 66, 50]],
    3: [[-44, -62, 46], [44, -62, 46], [0, 68, 50]],
  },
  chevron: {
    2: [[-58, -56, 46], [58, -56, 46]],
    3: [[-58, -56, 46], [58, -56, 46], [0, 72, 50]],
  },
  cross: {
    2: [[-56, -58, 44], [56, -58, 44]],
    4: [[-56, -58, 44], [56, -58, 44], [-54, 62, 44], [54, 62, 44]],
  },
  saltire: {
    2: [[-68, 0, 40], [68, 0, 40]],
    4: [[0, -72, 40], [-68, 0, 40], [68, 0, 40], [0, 74, 40]],
  },
};

// Charges on an ordinary, as offsets from the fess point (chief and pile use absolute y).
function onOrdinaryLayout(kind: OrdinaryKind, count: number, fp: number): ChargeSlot[] {
  const s = BAND * 0.78;
  const line = (dx: number, dy: number): ChargeSlot[] => {
    const start = -((count - 1) / 2);
    return Array.from({ length: count }, (_, i) => ({
      x: 100 + (start + i) * dx,
      y: fp + (start + i) * dy,
      size: s,
    }));
  };
  switch (kind) {
    case 'bend':
      return line(40, 40);
    case 'bend-sinister':
      return line(-40, 40);
    case 'pale':
      return line(0, 58);
    case 'fess':
      return line(56, 0);
    case 'chief':
      return line(58, 0).map((p) => ({ ...p, y: CHIEF / 2, size: Math.min(s * 1.05, CHIEF * 0.66) }));
    case 'cross':
    case 'saltire': {
      const d = kind === 'cross' ? [[0, 0], [-58, 0], [58, 0]] : [[0, 0], [-42, -42], [42, -42]];
      const pts = count === 2 ? (kind === 'cross' ? [[0, -58], [0, 58]] : [[-40, -40], [40, 40]]) : d.slice(0, count);
      return pts.map(([dx, dy]) => ({ x: 100 + dx!, y: fp + dy!, size: s }));
    }
    case 'chevron': {
      const apex = { x: 100, y: fp - 30 };
      const slope = 202 / 180;
      const arm = (side: number) => ({ x: apex.x + side * 54, y: apex.y + 54 * slope, size: s * 0.92 });
      if (count === 1) return [{ ...apex, size: s }];
      if (count === 2) return [arm(-1), arm(1)];
      return [arm(-1), { ...apex, size: s }, arm(1)];
    }
    case 'pile': {
      const ys = count === 1 ? [70] : count === 2 ? [46, 112] : [40, 96, 146];
      const sizes = count === 1 ? [48] : count === 2 ? [44, 32] : [42, 32, 22];
      return ys.map((y, i) => ({ x: 100, y, size: sizes[i]! }));
    }
    case 'bordure':
      return [];
  }
}

function fromOffsets(offsets: Offset[], cx: number, cy: number, scale: number): ChargeSlot[] {
  return offsets.map(([dx, dy, size]) => ({ x: cx + dx * scale, y: cy + dy * scale, size: size * scale }));
}

export function chargeSlots(arms: Arms): ChargeSlot[] {
  const { charge, ordinary } = arms;
  if (!charge) return [];
  const geo = SHAPE_GEOMETRY[arms.shape];
  const fp = geo.fp;

  if (ordinary && charge.placement === 'on-ordinary') {
    return onOrdinaryLayout(ordinary.kind, charge.count, fp);
  }

  if (ordinary && isBetweenOrdinary(ordinary.kind)) {
    const layout = BETWEEN_LAYOUTS[ordinary.kind]?.[charge.count];
    if (layout) return fromOffsets(layout, 100, fp, geo.fieldScale);
  }

  const key = charge.count === 1 ? '1' : `${charge.count}-${charge.arrangement}`;
  const layout = FIELD_LAYOUTS[key] ?? FIELD_LAYOUTS[`${charge.count}-default`] ?? FIELD_LAYOUTS['3-default']!;

  if (ordinary?.kind === 'chief') {
    // The field shrinks to the space below the chief.
    return fromOffsets(layout, 100, fp + 28, 0.74 * geo.fieldScale);
  }
  if (ordinary?.kind === 'bordure') {
    return fromOffsets(layout, 100, fp, 0.8 * geo.fieldScale);
  }
  return fromOffsets(layout, 100, fp, geo.fieldScale);
}
