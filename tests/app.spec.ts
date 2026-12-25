import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { entries, entry, sayings, threads, works } from '../src/atlas';
import { steps } from '../src/circle/steps';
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
  await expect(page.getByRole('link', { name: 'Enter the net' })).toBeVisible();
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

test('the Great Circle is stepped through by keyboard and left again', async ({ page }) => {
  const errors = collectErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.getByRole('link', { name: 'Enter the Great Circle' }).click();
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(steps[0]!.title);
  // With reduced motion it waits to be asked.
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  await expect(page.locator('.worlds')).toBeHidden();
  for (let i = 1; i < steps.length; i++) {
    await page.keyboard.press('ArrowRight');
    await expect(heading).toHaveText(steps[i]!.title);
  }
  await page.keyboard.press('ArrowLeft');
  await expect(heading).toHaveText(steps.at(-2)!.title);
  await expect(page).toHaveURL(new RegExp(`circle/${steps.length - 1}$`));
  await expect(page.locator('.labels')).toContainText('Lightning', { timeout: 30_000 });
  await page.getByRole('checkbox', { name: 'Hide the guesswork' }).check();
  await page.keyboard.press('Escape');
  await expect(heading).toHaveText('Brahmāṇḍa');
  await page.goto('./#/rings');
  await expect(page.locator('.readout')).not.toBeEmpty({ timeout: 30_000 });
  await expect(page.getByRole('checkbox', { name: 'Hide the guesswork' })).toBeChecked();
  expect(errors).toEqual([]);
});

test('the Great Circle flies on by itself and can be paused', async ({ page }) => {
  await page.goto('./#/circle');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(steps[1]!.title, { timeout: 45_000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('the Great Circle can be read without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('./#/circle/13');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(steps[12]!.title);
  await expect(page.getByRole('link', { name: steps[12]!.passage!.locus })).toBeVisible();
});

test('controls are kept in the address', async ({ page }) => {
  await page.goto('./#/rings');
  await page.getByRole('radio', { name: 'Viṣṇu' }).check();
  await expect(page).toHaveURL(/text=vishnu/);
  await page.reload();
  await expect(page.locator('.readout')).toContainText('sixth is milk', { timeout: 30_000 });
});

test('nothing scrolls sideways', async ({ page }) => {
  for (const hash of [
    '#/',
    '#/rings',
    '#/journey/1',
    '#/net',
    '#/e/rasa',
    '#/thread',
    '#/sayings',
    '#/library',
    '#/circle/13',
  ]) {
    await page.goto(`./${hash}`);
    const spill = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(spill).toBeLessThanOrEqual(0);
  }
});

test('every header button fits on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/net');
  const about = await page.getByRole('button', { name: 'About' }).boundingBox();
  expect(about!.x + about!.width).toBeLessThanOrEqual(320);
});

test('moving on quickly still ends at the right place', async ({ page }) => {
  await page.goto('./#/rings');
  await expect(page.locator('.readout')).not.toBeEmpty({ timeout: 30_000 });
  await page.evaluate(() => (location.hash = '#/e/zero'));
  await page.waitForTimeout(600);
  await page.evaluate(() => (location.hash = '#/e/panini'));
  await expect(page.locator('.label:not(.is-hidden)', { hasText: 'Pāṇini' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page).toHaveTitle(/Pāṇini/);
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

test('an entry leads on to the next one', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./#/e/zero');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(entry('zero')!.name);
  await expect(page.getByText('Our own line, not a quotation')).toBeVisible();
  const next = page.locator('.ties a').first();
  const name = await next.innerText();
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  expect(errors).toEqual([]);
});

test('search finds an entry without its diacritics', async ({ page }) => {
  await page.goto('./#/net');
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('aryabhatiya');
  await page.getByRole('dialog').getByRole('link').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Āryabhaṭīya');
});

test('a thread can be walked to its end', async ({ page }) => {
  const thread = threads[0]!;
  await page.goto('./#/thread');
  await page.getByRole('link', { name: thread.title }).click();
  for (let i = 1; i < thread.steps.length; i++) {
    await page.getByRole('link', { name: 'Next' }).click();
    await expect(page).toHaveURL(new RegExp(`/${i + 1}$`));
  }
});

test('sayings and the library list everything', async ({ page }) => {
  await page.goto('./#/sayings');
  await expect(page.locator('.saying')).toHaveCount(sayings.length);
  await page.goto('./#/library');
  await expect(page.locator('.shelves li')).toHaveCount(works.length);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('entries can be read as plain pages', async ({ page }) => {
    await page.goto('./read/index.html');
    await expect(page.locator('li')).toHaveCount(entries.length);
    await page.getByRole('link', { name: entry('zero')!.name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(entry('zero')!.name);
  });
});

test('the guesswork switch follows the address on a world already open', async ({ page }) => {
  await page.goto('./#/ocean');
  await expect(page.locator('.readout')).not.toBeEmpty({ timeout: 30_000 });
  await page.goto('./#/ocean?bare=1');
  await expect(page.getByRole('checkbox', { name: 'Hide the guesswork' })).toBeChecked();
});
