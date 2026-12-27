import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { entries, entry, sayings, threads, works } from '../src/atlas';
import { steps } from '../src/circle/steps';
import { stops } from '../src/journey/stops';
import { starters } from '../src/pages/compare';
import { ties, tradition, traditions } from '../src/traditions';
import { questions } from '../src/traditions/types';
import { worlds } from '../src/worlds';

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test('the first screen keeps the atlas, journeys and texts in reach', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('heading', { name: 'Brahmāṇḍa' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const worlds = page.getByRole('button', { name: '3D worlds' });
  await expect(worlds).toBeInViewport({ ratio: 1 });
  for (const [name, href] of [
    ['Enter the Great Circle', '#/circle'],
    ['Seek · Five questions', './seek/'],
    ['The traditions', '#/traditions'],
    ['The whole Ṛgveda', './rigveda/'],
    ['Vedic hymns & passages', './read/index.html#vedic-hymns'],
    ['Compare traditions', '#/compare'],
    ['The grove', '#/grove'],
    ['Take the journey', '#/journey/1'],
    ['Enter the net', '#/net'],
  ] as const) {
    const link = page.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toBeInViewport({ ratio: 1 });
  }
  await worlds.click();
  await expect(page.getByRole('dialog', { name: 'Worlds in 3D' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(worlds).toBeFocused();
  await page.getByRole('link', { name: 'Vedic hymns & passages' }).click();
  await expect(page.getByRole('heading', { name: '22 Vedic hymns and passages' })).toBeInViewport();
  await expect(page.locator('#vedic-hymns + ul a')).toHaveCount(22);
});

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

test('every world is reached from the menu, which says where you are', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./#/library');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Library' })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('button', { name: 'Worlds' }).click();
  const menu = page.getByRole('dialog', { name: 'Worlds in 3D' });
  for (const world of worlds.filter((w) => w.id !== 'net'))
    await expect(menu.getByRole('link', { name: `${world.short} ${world.title}` })).toHaveAttribute(
      'href',
      `#/${world.id}`,
    );
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(nav.getByRole('button', { name: 'Worlds' })).toBeFocused();

  await page.keyboard.press('Enter');
  await menu.getByRole('link', { name: 'Meru' }).click();
  await expect(menu).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await nav.getByRole('button', { name: 'Worlds' }).click();
  await expect(menu.getByRole('link', { name: 'Meru' })).toBeFocused();
  // The page that is already open: nothing to load, but the menu still gives way.
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  expect(errors).toEqual([]);
});

test('the scene rests behind a comparison and wakes afterwards', async ({ page }) => {
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const { drawArrays } = proto;
    Object.assign(window, { draws: 0 });
    proto.drawArrays = function (...args) {
      (window as unknown as { draws: number }).draws++;
      return drawArrays.apply(this, args);
    };
  });
  const drawn = async () => {
    const count = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
    const before = await count();
    await page.waitForTimeout(700);
    return (await count()) - before;
  };
  await page.goto('./#/tradition/advaita');
  await expect.poll(drawn, { timeout: 30_000 }).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Compare with…' }).click();
  await expect.poll(drawn, { timeout: 60_000 }).toBe(0);
  await page.goBack();
  await expect.poll(drawn, { timeout: 30_000 }).toBeGreaterThan(0);
});

test('the Great Circle is stepped through by keyboard and left again', async ({ page }) => {
  const errors = collectErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.getByRole('link', { name: 'Enter the Great Circle' }).click();
  const heading = page.getByRole('heading', { level: 1 });
  // The first stop loads its scene, which is slow without a graphics card.
  await expect(heading).toHaveText(steps[0]!.title, { timeout: 30_000 });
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
    '#/traditions',
    '#/tradition/advaita',
    '#/compare',
    '#/compare/advaita+madhyamaka+digambara+trika',
    '#/compare?q=self&family=all',
  ]) {
    await page.goto(`./${hash}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const spill = await page.evaluate(() => {
      const panel = document.querySelector('.panel')!;
      return Math.max(
        document.documentElement.scrollWidth - innerWidth,
        panel.scrollWidth - panel.clientWidth,
      );
    });
    expect(spill, hash).toBeLessThanOrEqual(0);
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

test('the traditions are filtered, and the address keeps the filter', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./');
  await page.getByRole('link', { name: 'The traditions', exact: true }).click();
  const status = page.locator('.count');
  await expect(status).toHaveText(`${traditions.length} traditions`);
  await expect(page.locator('.rows li')).toHaveCount(traditions.length);

  await page.getByLabel('Family').selectOption('jaina');
  await page.getByRole('radio', { name: 'Past' }).check();
  const past = traditions.filter(
    (t) => (t.family === 'jaina' || t.also?.includes('jaina')) && t.until !== undefined,
  );
  await expect(page.locator('.rows li')).toHaveCount(past.length);
  await expect(page).toHaveURL(/family=jaina&now=past/);
  await page.reload();
  await expect(page.locator('.rows li')).toHaveCount(past.length);

  await page.goto('./#/traditions');
  // The filtered list is still there until the new page is drawn.
  await expect(status).toHaveText(`${traditions.length} traditions`);
  await page.getByLabel('Filter the traditions').fill('zzzz');
  await expect(page.getByText('None match all of that')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a tradition answers the eight questions, with sources', async ({ page }) => {
  const errors = collectErrors(page);
  const t = tradition('advaita')!;
  await page.goto(`./#/tradition/${t.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.name);
  for (const question of Object.values(questions))
    await expect(page.getByRole('heading', { name: question })).toBeVisible();
  await expect(page.locator('.eight .cites a').first()).toHaveAttribute('href', /^https:/);
  await expect(page.locator('.refs li')).toHaveCount(t.sources.length);

  const tie = ties.find((x) => x.from === t.id || x.to === t.id)!;
  const other = tradition(tie.from === t.id ? tie.to : tie.from)!;
  await page.locator('.ties').getByRole('link', { name: other.name, exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(other.name);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  expect(errors).toEqual([]);
});

test('two traditions are chosen, swapped and removed', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('./#/tradition/advaita');
  await page.getByRole('link', { name: 'Compare with…' }).click();
  await page.getByRole('button', { name: 'Choose another' }).click();
  await page.getByLabel('Filter by name').fill('madhyamaka');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/compare\/advaita\+madhyamaka$/);
  await expect(page.locator('.side .answer, .side .silent').first()).toBeVisible();
  // Each answer is under its question and its tradition's name.
  const real = page.locator('.side section').filter({ hasText: questions.real }).first();
  await expect(real.getByRole('heading', { level: 3 })).toHaveCount(2);

  await page.getByLabel('Question').selectOption('self');
  await expect(page.locator('.side section')).toHaveCount(1);
  await expect(page.getByLabel('Question')).toBeFocused();
  await expect(page).toHaveURL(/q=self/);

  const name = tradition('advaita')!.name;
  await page.getByRole('button', { name: `Swap ${name} for another` }).click();
  await page.getByLabel('Filter by name').fill('nyaya');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/compare\/nyaya\+madhyamaka\?q=self/);
  await page.getByRole('button', { name: `Remove ${tradition('nyaya')!.name}` }).click();
  await expect(page.locator('.heads li')).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('.heads li')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('one question can be put to a family or to everyone', async ({ page }) => {
  await page.goto('./#/compare?q=self&family=shaiva');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(questions.self);
  const shaiva = traditions.filter((t) => t.family === 'shaiva' || t.also?.includes('shaiva'));
  await expect(page.locator('.cards li')).toHaveCount(shaiva.filter((t) => t.answers.self).length);
  await page.getByLabel('Asked of').selectOption('all');
  await expect(page.locator('.cards li')).toHaveCount(
    traditions.filter((t) => t.answers.self).length,
  );
});

test('every suggested comparison opens whole', async ({ page }) => {
  for (const { ids, title } of starters) {
    await page.goto('./#/compare');
    await page.getByRole('link', { name: title }).click();
    await expect(page.locator('.heads li')).toHaveCount(ids.length);
  }
});

test('odd comparisons in the address are cleaned up', async ({ page }) => {
  await page.goto('./#/compare/advaita+nobody+advaita?q=nonsense');
  await expect(page.locator('.heads li')).toHaveCount(1);
  await page.goto('./#/compare/nobody');
  await expect(page.getByRole('heading', { name: 'Good places to begin' })).toBeVisible();
  await page.goto('./#/tradition/nobody');
  await expect(page).toHaveURL(/#\/traditions$/);
  await page.goto('./#/compare/nobody+advaita+trika+krama+nyaya+yoga');
  await expect(page.locator('.heads li')).toHaveCount(4);
});

test('taking the last tradition away keeps the focus on the page', async ({ page }) => {
  await page.goto('./#/compare/advaita');
  await page.getByRole('button', { name: /^Remove/ }).click();
  await expect(page.getByRole('heading', { name: 'Good places to begin' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('an entry names its traditions, and search finds them', async ({ page }) => {
  const t = traditions.find((x) => x.entries.length)!;
  await page.goto(`./#/e/${t.entries[0]}`);
  await expect(page.getByRole('heading', { name: 'Traditions it belongs to' })).toBeVisible();
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('ajivika');
  const found = page.getByRole('dialog').getByRole('link', { name: 'Tradition' });
  await found.first().click();
  await expect(page).toHaveURL(/#\/tradition\//);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('entries can be read as plain pages', async ({ page }) => {
    await page.goto('./read/index.html');
    await expect(page.locator('li')).toHaveCount(entries.length);
    await page.getByRole('link', { name: entry('zero')!.name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(entry('zero')!.name);
  });
  test('traditions can be read as plain pages', async ({ page }) => {
    await page.goto('./read/index.html');
    await page.getByRole('link', { name: 'All traditions' }).click();
    await expect(page.locator('li')).toHaveCount(traditions.length);
    const { name } = tradition('advaita')!;
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(8);
  });
});

test('the guesswork switch follows the address on a world already open', async ({ page }) => {
  await page.goto('./#/ocean');
  await expect(page.locator('.readout')).not.toBeEmpty({ timeout: 30_000 });
  await page.goto('./#/ocean?bare=1');
  await expect(page.getByRole('checkbox', { name: 'Hide the guesswork' })).toBeChecked();
});
