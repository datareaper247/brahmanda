import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { realms } from '../src/seek/realms';

function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test('every question leads through its realm to the net', async ({ page }) => {
  const errors = watch(page);
  await page.goto('./seek/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What do you seek?');

  for (const realm of realms) {
    await page.goto(`./seek/#${realm.id}`);
    for (const [i, beat] of realm.beats.entries()) {
      await expect(page.locator('.where')).toContainText(`${i + 1} of ${realm.beats.length}`);
      const name = beat.act.kind === 'next' ? beat.act.label : 'Skip this step';
      await page.getByRole('button', { name, exact: true }).click();
    }
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The net of jewels');
  }

  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(sideways).toBe(false);
  expect(errors).toEqual([]);
});

test('breathing, tapping and the source panel work', async ({ page }) => {
  const errors = watch(page);
  await page.goto('./seek/#suffering');
  await page.getByRole('button', { name: 'Go on' }).click();
  const knock = page.getByRole('button', { name: 'Knock at a door' });
  for (let i = 0; i < 5; i++) await knock.click();
  await page.getByRole('button', { name: 'Go on' }).click();

  const press = page.getByRole('button', { name: 'Hold to breathe in' });
  for (let i = 0; i < 3; i++) {
    await press.hover();
    await page.mouse.down();
    await page.waitForTimeout(2600);
    await page.mouse.up();
    await page.waitForTimeout(400);
  }
  await expect(page.locator('.where')).toContainText('4 of 4');

  await page.getByRole('button', { name: 'Source' }).click();
  await expect(page.getByRole('dialog')).toContainText('Not yet reviewed');
  await expect(page.getByRole('link', { name: 'Something wrong? Tell us' })).toHaveAttribute(
    'href',
    /template=correction\.yml&where=/,
  );
  expect(errors).toEqual([]);
});
