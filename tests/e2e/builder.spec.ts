import { test, expect, type Page } from '@playwright/test';

const blazon = (page: Page) => page.locator('.blazon-text');

/** Press Tab until the focused element matches, like a keyboard user would. */
async function tabTo(page: Page, selector: string, max = 200) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return;
  }
  throw new Error(`Never reached ${selector} by Tab`);
}

test('keyboard only: build arms, read the blazon, keep it in the URL', async ({ page }) => {
  await page.goto('/make');
  await expect(blazon(page)).toHaveText(/Azure, a bend Or/);

  // Shape: Tab into the group, arrow to the next shape.
  await tabTo(page, 'input[name="shape"]');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('input[name="shape"][value="french"]')).toBeChecked();

  // Field: per pale.
  await tabTo(page, 'input[name="division"]');
  await page.keyboard.press('ArrowRight');
  await expect(blazon(page)).toHaveText(/^Per pale Azure and Or, a bend Or/);

  // Ordinary: move from bend to chevron (bend → bend sinister → chevron).
  await tabTo(page, 'input[name="ordinary"]');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(blazon(page)).toHaveText(/a chevron Or$/);

  // Charge: first in the sheet after "None".
  await tabTo(page, 'input[name="charge"]');
  await page.keyboard.press('ArrowRight');
  await expect(blazon(page)).toHaveText(/a chevron (Or )?between two \w+/);

  // State is in the URL and survives a reload.
  await expect(page).toHaveURL(/arms=1_french_per-pale\.az\.or_chevron\.or_/);
  const before = await blazon(page).textContent();
  await page.reload();
  await expect(blazon(page)).toHaveText(before!);
});

test('warns, but does not block, on a breach of the rule of tincture', async ({ page }) => {
  await page.goto('/make?arms=1_heater_az_fess.gu');
  await expect(page.getByText('Colour on colour')).toBeVisible();
  await expect(blazon(page)).toHaveText('Azure, a fess Gules');
});

test('a shared link reproduces the shield', async ({ page }) => {
  await page.goto('/make?arms=1_heater_gu_-_lion-passant.or.3.f.p');
  await expect(blazon(page)).toHaveText('Gules, three lions passant in pale Or');
  await expect(page.locator('.live-shield use')).toHaveCount(3);
});

test('export offers SVG with the blazon and credits inside', async ({ page }) => {
  await page.goto('/make?arms=1_heater_az_bend.or_mullet.ar.2.f.d');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download SVG' }).click();
  const file = await download;
  const svg = await (await file.createReadStream()).toArray().then((c: Buffer[]) => Buffer.concat(c).toString('utf8'));
  expect(file.suggestedFilename()).toBe('azure-a-bend-or-between-two-mullets-argent.svg');
  expect(svg).toContain('<dc:title>Azure, a bend Or between two mullets Argent</dc:title>');
  expect(svg).not.toContain('var(--');
});

test('canting helper suggests a charge from a name', async ({ page }) => {
  await page.goto('/make');
  await page.getByLabel('Your name').fill('Starkey');
  await expect(page.getByRole('button', { name: 'Use mullet' })).toBeVisible();
  await page.getByRole('button', { name: 'Use key' }).click();
  await expect(blazon(page)).toHaveText(/two keys Or$/);
});

test('randomize draws new arms that keep to the rule of tincture', async ({ page }) => {
  await page.goto('/make');
  await expect(blazon(page)).toHaveText('Azure, a bend Or');
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    await page.getByRole('button', { name: 'Randomize' }).click();
    await expect(page).toHaveURL(/arms=1_/);
    seen.add((await blazon(page).textContent())!);
    await expect(page.locator('.warning')).toHaveCount(0);
  }
  expect(seen.size).toBeGreaterThan(1);

  // The random arms are in the URL like any others, so they survive a reload.
  const last = await blazon(page).textContent();
  await page.reload();
  await expect(blazon(page)).toHaveText(last!);
});
