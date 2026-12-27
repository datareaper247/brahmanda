import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

async function checkReport(note: Locator, fragment = '') {
  await expect(note).toContainText('Not yet reviewed');
  const report = note.locator('a.report');
  await expect(report).toHaveText('Something wrong?');
  const url = new URL((await report.getAttribute('href'))!);
  expect(url.origin + url.pathname).toBe('https://github.com/datareaper247/brahmanda/issues/new');
  expect(url.searchParams.get('template')).toBe('correction.yml');
  expect(url.searchParams.get('where')).toBe(
    `https://datareaper247.github.io/brahmanda/rigveda/${fragment}`,
  );
}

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
  await checkReport(page.locator('main > .review-note'));
  await page.getByRole('link', { name: /10\.129/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ṛgveda 10.129');
  await checkReport(page.locator('main > .review-note'), '#/10/129');
  await expect(page.getByRole('link', { name: 'Public log' })).toBeVisible();
  await expect(page.locator('main > .review-note')).toContainText(
    'Reports are public and require a GitHub account.',
  );
  await expect(page.locator('.verses li')).toHaveCount(7);
  await expect(page.locator('.verses .report')).toHaveCount(7);
  await page.getByRole('checkbox', { name: 'English' }).uncheck();
  const third = page.getByRole('link', { name: 'Verse 3', exact: true });
  await third.click();
  await expect(page).toHaveURL(/#\/10\/129\/3$/);
  await expect(third).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('.verses .en').first()).toBeHidden();
  const note = page.locator('.verses li').nth(2).locator('.review-note');
  await checkReport(note, '#/10/129/3');
  await expect(note.locator('.report')).toHaveAccessibleName(
    'Something wrong? Report verse 10.129.3',
  );
  await page.getByRole('link', { name: 'Hymn → 10.130' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ṛgveda 10.130');

  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(sideways).toBe(false);
  expect(errors).toEqual([]);
});

test('verse links focus the passage or fall back to the hymn', async ({ page }) => {
  await page.goto('./rigveda/#/10/129/7');
  const last = page.getByRole('link', { name: 'Verse 7', exact: true });
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport();
  await checkReport(page.locator('.verses li').last().locator('.review-note'), '#/10/129/7');

  await page.goto('./rigveda/#/10/129/8');
  await expect(page.locator('.verses [aria-current]')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(page.locator('.verses li')).toHaveCount(7);
});
