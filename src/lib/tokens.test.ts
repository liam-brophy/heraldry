/**
 * Guards the design tokens: export colours must match the CSS, and text
 * colour pairs must meet WCAG AA.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TINCTURE_INFO, METALS, COLOURS } from './heraldry/tinctures';

const css = readFileSync(fileURLToPath(new URL('../styles/tokens.css', import.meta.url)), 'utf8');

function token(name: string): string {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m) throw new Error(`token --${name} not found as a hex value`);
  return m[1]!.toLowerCase();
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('tokens', () => {
  it('tincture hex values match tokens.css', () => {
    for (const t of [...METALS, ...COLOURS]) {
      if (t === 'sable') continue; // sable is var(--ink)
      expect(TINCTURE_INFO[t].hex, t).toBe(token(t));
    }
    expect(TINCTURE_INFO.sable.hex).toBe(token('ink'));
  });

  it.each([
    ['ink', 'paper', 4.5],
    ['ink-soft', 'paper', 4.5],
    ['vermilion-text', 'paper', 4.5],
    ['rose-text', 'paper', 4.5],
    ['paper', 'forest', 4.5],
    ['ink', 'sage', 4.5],
    ['ink', 'paper-deep', 4.5],
  ])('%s on %s meets %s:1', (fg, bg, min) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(min);
  });

  it.each([
    ['vermilion', 'paper'],
    ['rose', 'paper'],
  ])('%s on %s is display-only (passes 3:1 for large text)', (fg, bg) => {
    const ratio = contrast(token(fg), token(bg));
    expect(ratio).toBeGreaterThanOrEqual(3);
    expect(ratio).toBeLessThan(4.5);
  });
});
