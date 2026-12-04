/**
 * Guards the design tokens: export colours must match the CSS, and text
 * colour pairs must meet WCAG AA.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TINCTURE_INFO, METALS, COLOURS } from './heraldry/tinctures';
import { contrast, hexTokens } from './contrast';

const css = readFileSync(fileURLToPath(new URL('../styles/tokens.css', import.meta.url)), 'utf8');

const tokens = hexTokens(css);

function token(name: string): string {
  const hex = tokens[name];
  if (!hex) throw new Error(`token --${name} not found as a hex value`);
  return hex;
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
