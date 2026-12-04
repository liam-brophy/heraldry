import { describe, expect, it } from 'vitest';
import { recolor, squareViewBox, normalizeSvg } from './normalize.mjs';

describe('normalize', () => {
  it('turns light fills into currentColor and keeps dark lines as ink', () => {
    const { svg, counts } = recolor('<path fill="#f3f3f3"/><path fill="black"/><path style="fill:#fff;stroke:#000"/>');
    expect(svg).toBe('<path fill="currentColor"/><path fill="#141414"/><path style="fill:currentColor;stroke:#141414"/>');
    expect(counts.body).toBe(2);
  });

  it('leaves none and pattern fills alone', () => {
    const { svg } = recolor('<path fill="none"/><path fill="url(#a)"/>');
    expect(svg).toBe('<path fill="none"/><path fill="url(#a)"/>');
  });

  it('squares the viewBox around the drawing', () => {
    expect(squareViewBox('<svg viewBox="0 0 100 50">').svg).toBe('<svg viewBox="0 -25 100 100">');
  });

  it('runs end to end and flags art with nothing to tint', () => {
    const { svg, flags } = normalizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="20" viewBox="0 0 10 20"><title>x</title><path fill="#000" d="M0 0h10v20z"/></svg>',
      'test',
    );
    expect(svg).not.toMatch(/width=|<title>/);
    expect(svg).toMatch(/viewBox="-5 0 20 20"/);
    expect(flags.join()).toMatch(/nothing will take the tincture/);
  });
});
