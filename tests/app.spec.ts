import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { stops } from '../src/journey/stops';
import { worlds } from '../src/worlds';

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test('home leads to the journey and to the worlds', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brahmāṇḍa');
  await expect(page.getByRole('link', { name: 'Explore the worlds' })).toBeVisible();
  await page.getByRole('link', { name: 'Take the journey' }).click();
  await expect(page.getByText(`1 of ${stops.length}`)).toBeVisible();
});

for (const world of worlds) {
  test(`${world.id} loads, responds and shows its sources`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`./#/${world.id}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(world.title);
    await expect(page.locator('.readout')).not.toBeEmpty({ timeout: 30_000 });
    await page.getByText('Hide the guesswork').click();
    await page.getByRole('button', { name: 'Where this comes from' }).click();
    await expect(page.getByRole('heading', { name: 'In the text' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test('controls are kept in the address', async ({ page }) => {
  await page.goto('./#/rings');
  await page.getByRole('radio', { name: 'Viṣṇu' }).check();
  await expect(page).toHaveURL(/text=vishnu/);
  await page.reload();
  await expect(page.locator('.readout')).toContainText('sixth is milk', { timeout: 30_000 });
});

test('nothing scrolls sideways', async ({ page }) => {
  for (const hash of ['#/', '#/rings', '#/journey/1']) {
    await page.goto(`./${hash}`);
    const spill = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(spill).toBeLessThanOrEqual(0);
  }
});

test('the text still works without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('./#/rings');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(worlds[0]!.title);
  await expect(page.getByText(/need WebGL/)).toBeVisible();
});

test('the last world asked for is the one that shows', async ({ page }) => {
  await page.goto('./#/rings');
  await expect(page.locator('.readout')).not.toBeEmpty({ timeout: 30_000 });
  for (const id of ['altar', 'meru', 'samkhya', 'rings', 'mandukya']) {
    await page.evaluate((hash) => (location.hash = hash), `#/${id}`);
    await page.waitForTimeout(150);
  }
  await expect(page.locator('.labels')).toContainText('Vaiśvānara', { timeout: 30_000 });
  await expect(page.locator('.labels')).not.toContainText('Puṣkaradvīpa');
});

test('odd values in the address are cleaned up', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./#/samkhya?stage=2.5&strand=nope');
  await expect(page.locator('.readout')).not.toBeEmpty({ timeout: 30_000 });
  await page.goto('./#/journey/1.5');
  await expect(page.getByText(`1 of ${stops.length}`)).toBeVisible();
  expect(errors).toEqual([]);
});

test('the journey keeps keyboard focus in the text', async ({ page }) => {
  await page.goto('./#/journey/1');
  await page.getByRole('link', { name: 'Next' }).press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});
