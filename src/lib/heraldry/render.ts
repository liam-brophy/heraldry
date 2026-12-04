/**
 * Arms → SVG markup. One renderer for the live builder, static pages and export.
 *
 * On the page, tinctures are CSS variables (style="fill: var(--azure)"), so the
 * site's tokens drive the colours. For export, `inline: true` writes hex values,
 * because a downloaded file can't see the page's stylesheet.
 */
import type { Arms } from './model';
import type { ChargeSymbol } from './charges';
import { divisionShapes, ordinaryShape, chargeSlots, SHAPE_GEOMETRY, LINE, W, H } from './geometry';
import { LINE_HEX, TINCTURE_INFO, type Tincture } from './tinctures';

export interface RenderOptions {
  /** Charge artwork by slug. Missing charges render as a labelled placeholder. */
  symbols?: Map<string, ChargeSymbol>;
  /** Prefix for ids, so several shields can share a page. */
  idPrefix?: string;
  /** Resolve tinctures to hex (for export). */
  inline?: boolean;
  /** Accessible name; normally the blazon. */
  title?: string;
  /** Longer description, e.g. attributions. */
  desc?: string;
  /** Raw XML placed inside <metadata>. */
  metadata?: string;
  /** Extra attributes on the root <svg>. */
  className?: string;
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function furPatterns(p: string, inline: boolean): string {
  const ar = inline ? TINCTURE_INFO.argent.hex : 'var(--argent)';
  const az = inline ? TINCTURE_INFO.azure.hex : 'var(--azure)';
  const sa = inline ? LINE_HEX : 'var(--heraldic-line)';
  const spot = (x: number, y: number) =>
    `<g transform="translate(${x} ${y})" style="fill:${sa}">` +
    '<path d="M0,-4 C-1,0 -2.6,4 -4.4,8 C-2.6,7.2 -1.2,7.4 0,9 C1.2,7.4 2.6,7.2 4.4,8 C2.6,4 1,0 0,-4 Z"/>' +
    '<circle cx="0" cy="-6" r="1.5"/><circle cx="-2.6" cy="-4" r="1.5"/><circle cx="2.6" cy="-4" r="1.5"/></g>';
  const bell = (x: number, y: number) =>
    `<path transform="translate(${x} ${y})" d="M0,14 V9 L4,6 V0 H16 V6 L20,9 V14 Z" style="fill:${az}"/>`;
  return (
    `<pattern id="${p}fur-ermine" width="28" height="32" patternUnits="userSpaceOnUse">` +
    `<rect width="28" height="32" style="fill:${ar}"/>${spot(7, 9)}${spot(21, 25)}</pattern>` +
    `<pattern id="${p}fur-vair" width="20" height="28" patternUnits="userSpaceOnUse">` +
    `<rect width="20" height="28" style="fill:${ar}"/>${bell(0, 0)}${bell(-10, 14)}${bell(10, 14)}</pattern>`
  );
}

export function renderArms(arms: Arms, opts: RenderOptions = {}): string {
  const p = opts.idPrefix ?? 'arms-';
  const inline = opts.inline ?? false;
  const geo = SHAPE_GEOMETRY[arms.shape];
  const fp = geo.fp;

  const paint = (t: Tincture): string => {
    if (t === 'ermine' || t === 'vair') return `url(#${p}fur-${t})`;
    return inline ? TINCTURE_INFO[t].hex : `var(--${t})`;
  };
  const line = inline ? LINE_HEX : 'var(--heraldic-line)';
  const fill = (t: Tincture) => `style="fill:${paint(t)}"`;

  const parts: string[] = [];

  // Field
  parts.push(`<rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" ${fill(arms.field.tinctures[0])}/>`);
  const div = divisionShapes(arms.field.division, fp);
  if (div) {
    parts.push(`<path d="${div.fill}" ${fill(arms.field.tinctures[1])}/>`);
    parts.push(`<path d="${div.line}" style="fill:none;stroke:${line};stroke-width:${LINE}"/>`);
  }

  // Ordinary
  if (arms.ordinary) {
    const shape = ordinaryShape(arms.ordinary.kind, fp);
    const tint = paint(arms.ordinary.tincture);
    if (shape.type === 'band') {
      const common = 'fill:none;stroke-linejoin:miter;stroke-miterlimit:10;stroke-linecap:butt';
      parts.push(`<path d="${shape.d}" style="${common};stroke:${line};stroke-width:${shape.width + LINE * 2}"/>`);
      parts.push(`<path d="${shape.d}" style="${common};stroke:${tint};stroke-width:${shape.width}"/>`);
    } else if (shape.type === 'area') {
      parts.push(`<path d="${shape.d}" style="fill:${tint};stroke:${line};stroke-width:${LINE}"/>`);
    } else {
      parts.push(`<path d="${geo.path}" style="fill:none;stroke:${line};stroke-width:${shape.width * 2 + LINE * 2}"/>`);
      parts.push(`<path d="${geo.path}" style="fill:none;stroke:${tint};stroke-width:${shape.width * 2}"/>`);
    }
  }

  // Charges
  const symbols = opts.symbols ?? new Map<string, ChargeSymbol>();
  const defs: string[] = [furPatterns(p, inline)];
  if (arms.charge) {
    const symbol = symbols.get(arms.charge.id);
    const symbolId = `${p}charge-${arms.charge.id}`;
    if (symbol) {
      defs.push(`<symbol id="${symbolId}" viewBox="${escapeXml(symbol.viewBox)}">${symbol.body}</symbol>`);
    }
    const colour = paint(arms.charge.tincture);
    for (const slot of chargeSlots(arms)) {
      const x = +(slot.x - slot.size / 2).toFixed(2);
      const y = +(slot.y - slot.size / 2).toFixed(2);
      const size = +slot.size.toFixed(2);
      if (symbol) {
        parts.push(
          `<use href="#${symbolId}" x="${x}" y="${y}" width="${size}" height="${size}" style="color:${colour};fill:${colour}"/>`,
        );
      } else {
        // Artwork not loaded (yet): a plain roundel so layout is still legible.
        parts.push(
          `<circle cx="${slot.x}" cy="${slot.y}" r="${size * 0.32}" style="fill:${colour};stroke:${line};stroke-width:${LINE}"/>`,
        );
      }
    }
  }

  const titleId = `${p}title`;
  const descId = `${p}desc`;
  const labelled = [opts.title ? titleId : '', opts.desc ? descId : ''].filter(Boolean).join(' ');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-6 -6 ${W + 12} ${H + 12}"` +
    ` role="img"${labelled ? ` aria-labelledby="${labelled}"` : ''}${opts.className ? ` class="${escapeXml(opts.className)}"` : ''}>` +
    (opts.title ? `<title id="${titleId}">${escapeXml(opts.title)}</title>` : '') +
    (opts.desc ? `<desc id="${descId}">${escapeXml(opts.desc)}</desc>` : '') +
    (opts.metadata ? `<metadata>${opts.metadata}</metadata>` : '') +
    `<defs><clipPath id="${p}clip"><path d="${geo.path}"/></clipPath>${defs.join('')}</defs>` +
    `<g clip-path="url(#${p}clip)">${parts.join('')}</g>` +
    `<path d="${geo.path}" style="fill:none;stroke:${line};stroke-width:${LINE * 2};stroke-linejoin:round"/>` +
    `</svg>`
  );
}
