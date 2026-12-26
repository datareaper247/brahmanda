import { expect, test } from '@playwright/test';

test('the Ṛgveda reader filters, opens a hymn and moves on', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto('./rigveda/');
  await expect(page.getByRole('status')).toHaveText('1,028 hymns');
  await page.getByRole('searchbox', { name: 'Find a hymn' }).fill('10.129');
  await expect(page.getByRole('status')).toHaveText('1 hymn');
  await page.getByRole('link', { name: /10\.129/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ṛgveda 10.129');
  await expect(page.locator('.verses li')).toHaveCount(7);
  await page.getByRole('checkbox', { name: 'English' }).uncheck();
  await expect(page.locator('.verses .en').first()).toBeHidden();
  await page.getByRole('link', { name: 'Hymn → 10.130' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ṛgveda 10.130');

  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(sideways).toBe(false);
  expect(errors).toEqual([]);
});
