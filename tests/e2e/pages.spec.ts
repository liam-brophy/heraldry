import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = [
  '/',
  '/zine',
  '/zine/01-what-heraldry-is',
  '/zine/03-grammar-of-blazon',
  '/make',
  '/about',
  '/reading',
  '/free-library',
  '/credits',
  '/styleguide',
];

for (const path of pages) {
  test(`${path} renders, without console errors or axe violations`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main');

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('every zine section is linked from the contents', async ({ page }) => {
  await page.goto('/zine');
  const links = page.locator('ol.toc a');
  await expect(links).toHaveCount(8);
});

test('glossary definitions stay hidden inside their popovers', async ({ page }) => {
  await page.goto('/zine/03-grammar-of-blazon');
  // Every piece of definition text must sit inside a popover. If the popover markup
  // broke the paragraph (e.g. a nested <p>), text would spill out into the prose.
  const leaked = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.querySelector('.prose')!, NodeFilter.SHOW_TEXT);
    const out: string[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (/named first in a blazon/.test(n.textContent ?? '') && !n.parentElement?.closest('.term-pop')) out.push(n.textContent!);
    }
    return out;
  });
  expect(leaked).toEqual([]);
});

test('glossary terms open a definition from the keyboard', async ({ page }) => {
  await page.goto('/zine/03-grammar-of-blazon');
  const term = page.locator('.term-trigger', { hasText: 'bend' }).first();
  await term.focus();
  await page.keyboard.press('Enter');
  const pop = page.locator('.term-pop:popover-open');
  await expect(pop).toBeVisible();
  await expect(pop).toContainText('diagonal band');
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
});

test('credits list every charge in the manifest', async ({ page }) => {
  const manifest = (await import('../../src/data/charges.json', { with: { type: 'json' } })).default;
  await page.goto('/credits');
  await expect(page.locator('.list li')).toHaveCount(manifest.charges.length);
});
