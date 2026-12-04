/**
 * Turn a downloaded charge SVG into one the builder can tint:
 *  1. SVGO: strip editor junk, keep the viewBox, prefix ids per slug.
 *  2. Recolour: light fills (the "body" of the charge) become currentColor;
 *     dark fills and strokes (outlines, hatching) become ink.
 *  3. Square the viewBox around the drawing so every charge sits in the same box.
 * Returns flags for anything a human should look at.
 */
import { optimize } from 'svgo';

const INK = '#141414';

function parseColor(value) {
  const v = value.trim().toLowerCase();
  const named = { black: '#000000', white: '#ffffff', none: null, transparent: null };
  if (v in named) return named[v];
  if (/^#[0-9a-f]{3}$/.test(v)) return `#${[...v.slice(1)].map((c) => c + c).join('')}`;
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  const rgb = /^rgb\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)\s*\)$/.exec(v);
  if (rgb) return `#${rgb.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
  return undefined; // url(#…), currentColor, var(), etc.
}

function lightness(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return { l: (Math.max(r, g, b) + Math.min(r, g, b)) / 2, chroma: Math.max(r, g, b) - Math.min(r, g, b) };
}

/** Map one colour to its role. */
function role(value) {
  const hex = parseColor(value);
  if (hex === null) return 'none';
  if (hex === undefined) return 'other';
  const { l, chroma } = lightness(hex);
  if (l >= 0.6) return chroma > 0.25 ? 'colour' : 'body';
  if (l <= 0.25) return 'line';
  return chroma > 0.25 ? 'colour' : 'grey';
}

export function recolor(svg) {
  const counts = { body: 0, line: 0, colour: 0, grey: 0, other: 0, none: 0 };
  const swap = (prop, value) => {
    const r = role(value);
    counts[r]++;
    if (r === 'body' || r === 'colour') return prop === 'fill' ? 'currentColor' : INK;
    if (r === 'line' || r === 'grey') return INK;
    return value;
  };
  let out = svg.replace(/\b(fill|stroke)="([^"]+)"/g, (_, p, v) => `${p}="${swap(p, v)}"`);
  out = out.replace(/\b(fill|stroke)\s*:\s*([^;"]+)/g, (_, p, v) => `${p}:${swap(p, v)}`);
  return { svg: out, counts };
}

export function squareViewBox(svg) {
  const m = /viewBox="([-\d.e]+)[ ,]+([-\d.e]+)[ ,]+([-\d.e]+)[ ,]+([-\d.e]+)"/.exec(svg);
  if (!m) return { svg, aspect: null };
  const [x, y, w, h] = m.slice(1).map(Number);
  const s = Math.max(w, h);
  const vb = [x - (s - w) / 2, y - (s - h) / 2, s, s].map((n) => +n.toFixed(3)).join(' ');
  return { svg: svg.replace(m[0], `viewBox="${vb}"`), aspect: w / h };
}

export function normalizeSvg(raw, slug) {
  const flags = [];
  const optimized = optimize(raw, {
    multipass: true,
    floatPrecision: 2,
    plugins: [
      {
        name: 'preset-default',
        params: { overrides: { convertColors: { currentColor: false }, inlineStyles: { onlyMatchedOnce: false } } },
      },
      'removeDimensions',
      'removeTitle',
      'removeDesc',
      'removeMetadata',
      { name: 'removeAttrs', params: { attrs: ['class', 'data-.*', 'xml:space'] } },
      { name: 'prefixIds', params: { prefix: `c-${slug}`, delim: '-' } },
    ],
  }).data;

  if (!/viewBox=/.test(optimized)) flags.push('no viewBox');
  const { svg: recoloured, counts } = recolor(optimized);
  if (counts.body === 0) flags.push('no light fill found: nothing will take the tincture');
  if (counts.colour > 0) flags.push(`${counts.colour} coloured fill(s) flattened to the tincture`);
  if (counts.other > 0) flags.push(`${counts.other} fill(s) with gradients or patterns left as they were`);
  if (/<image\b/.test(recoloured)) flags.push('contains a raster image');
  if (/<text\b/.test(recoloured)) flags.push('contains text');

  const { svg, aspect } = squareViewBox(recoloured);
  if (aspect && (aspect > 2 || aspect < 0.5)) flags.push(`very ${aspect > 1 ? 'wide' : 'tall'} drawing (${aspect.toFixed(2)}:1)`);
  if (svg.length > 120_000) flags.push(`large file (${Math.round(svg.length / 1024)} KB)`);

  return { svg: `${svg.trim()}\n`, flags, counts };
}
