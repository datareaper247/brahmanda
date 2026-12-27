import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

const base = 'https://datareaper247.github.io/brahmanda/';

async function check(note: Locator, path: string) {
  await expect(note).toContainText('Not yet reviewed');
  await expect(note.locator('a.report')).toHaveAttribute(
    'href',
    `https://github.com/datareaper247/brahmanda/issues/new?template=correction.yml&where=${encodeURIComponent(base + path)}`,
  );
}

test('atlas reports follow the visible content and omit search strings', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const primary = page.locator('.panel > .review-note');
  await page.goto('./#/e/zero');
  await check(primary, '#/e/zero');
  await check(page.locator('.passage .review-note'), '#/e/zero · passage');
  await page.goto('./#/traditions?find=private');
  await check(primary, '#/traditions');
  await page.goto('./#/compare/advaita+nyaya?q=self&find=private');
  const compare = page.locator('.compare > .review-note');
  await check(compare, '#/compare/advaita+nyaya?q=self');
  await page.locator('.compare-bar select').first().selectOption('real');
  await check(compare, '#/compare/advaita+nyaya?q=real');
  await page.getByRole('button', { name: /^Remove / }).last().click();
  await check(compare, '#/compare/advaita?q=real');
  await page.getByRole('button', { name: /^Remove / }).click();
  await check(compare, '#/compare');
  await expect(page).toHaveURL(/#\/compare$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Good places to begin' })).toBeVisible();
  await check(compare, '#/compare');
  await page.goto('./#/circle');
  const circle = page.locator('.circle .review-note');
  await check(circle, '#/circle');
  await expect(circle).toContainText('Reports are public and require a GitHub account.');
  await expect(circle.getByRole('link', { name: 'Public log' })).toBeVisible();
  await page.getByRole('button', { name: 'Forward one step' }).click();
  await check(circle, '#/circle/2');
});
