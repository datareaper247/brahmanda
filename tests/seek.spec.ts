import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { BREATH } from '../src/seek/act';
import { doubter, realms } from '../src/seek/realms';
import type { Realm } from '../src/seek/realms';

function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

const acts = (id: Realm['id']) => realms.find((r) => r.id === id)!.beats.map((beat) => beat.act);

async function fits(page: Page, view: string) {
  const spill = await page.evaluate(async () => {
    await document.fonts.ready;
    const excess = [document.documentElement.scrollWidth - innerWidth];
    for (const el of document.querySelectorAll('main, dialog[open]')) {
      const box = el.getBoundingClientRect();
      excess.push(el.scrollWidth - el.clientWidth, -box.left, box.right - innerWidth);
    }
    return Math.max(...excess);
  });
  expect(spill, view).toBeLessThanOrEqual(0);
}

async function checkSources(page: Page, realm?: Realm) {
  await button(page, 'Source').click();
  const dialog = page.getByRole('dialog');
  const net = page.url().endsWith('#net');
  await expect(dialog).toContainText('Not yet reviewed');
  await expect(dialog).toContainText('Corrections are public and require a GitHub account.');
  if (realm) await expect(dialog).toContainText(realm.staging);
  else {
    const name = `Ṛgveda 10.129.${net ? 7 : 3}`;
    const verse = `../rigveda/#/10/129/${net ? 7 : 3}`;
    await expect(dialog.getByRole('link', { name })).toHaveAttribute('href', verse);
  }
  for (const source of realm?.sources ?? (net ? [doubter] : [])) {
    const name = `${source.work} ${source.locus}`;
    const link = dialog.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', source.url);
    await expect(dialog).toContainText(source.words);
  }
  const report = dialog.getByRole('link', { name: 'Something wrong? Tell us' });
  const url = new URL((await report.getAttribute('href'))!);
  expect(url.origin + url.pathname).toBe('https://github.com/datareaper247/brahmanda/issues/new');
  expect(url.searchParams.get('template')).toBe('correction.yml');
  const place = realm ? `#${realm.id} · step 1` : net ? '#net' : '';
  const base = 'https://datareaper247.github.io/brahmanda/seek/';
  expect(url.searchParams.get('where')).toBe(base + place);
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await fits(page, `${page.url()} sources`);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
}

test('the atlas leads to the verses and the Cārvāka view', async ({ page }) => {
  const errors = watch(page);
  await page.goto('./');
  await page.getByRole('link', { name: 'Seek · Five questions' }).click();
  await expect(page).toHaveURL(/\/seek\/$/);
  await checkSources(page);
  await page.getByRole('link', { name: 'Show me the net' }).press('Enter');
  await button(page, 'Cārvāka').press('Enter');
  const answer = page.getByRole('status');
  await expect(answer).toContainText(doubter.words);
  await expect(answer.getByRole('link')).toHaveAttribute('href', doubter.url);
  await fits(page, 'net after opening the Cārvāka view');
  await checkSources(page);
  expect(errors).toEqual([]);
});

test('every journey fits and skipped steps still lead to the net', async ({ page }) => {
  const errors = watch(page);
  await page.goto('./seek/');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('What do you seek?');
  await fits(page, 'questions');

  for (const realm of realms) {
    const question = page.locator(`.questions a[href="#${realm.id}"]`);
    await expect(question).toContainText(realm.question);
    await expect(question).not.toContainText('walked');
    await question.click();
    for (const [i, beat] of realm.beats.entries()) {
      await expect(page.locator('.where')).toContainText(`${i + 1} of ${realm.beats.length}`);
      if (i === 0) await checkSources(page, realm);
      await fits(page, `${realm.id} step ${i + 1}`);
      const name = beat.act.kind === 'next' ? beat.act.label : 'Skip this step';
      await button(page, name).click();
    }
    await expect(heading).toHaveText('The net of jewels');
    await expect(question).toHaveClass(/\bvisited\b/);
    await fits(page, 'net');
    await page.getByRole('link', { name: 'Back to the questions' }).click();
    await expect(heading).toHaveText('What do you seek?');
    await expect(question).toContainText('walked');
    await fits(page, 'questions after walking');
  }
  await page.reload();
  await expect(page.locator('.questions a.visited')).toHaveCount(realms.length);
  expect(errors).toEqual([]);
});

async function openWithClock(page: Page, id: Realm['id']) {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.goto(`./seek/#${id}`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
  await page.clock.pauseAt(now + 60_000);
}

// Each jump fires one animation frame. Keep jumps below the slow-frame limit.
async function elapse(page: Page, seconds: number) {
  for (let ms = seconds * 1000; ms > 0; ms -= 250) {
    await page.clock.fastForward(Math.min(250, ms));
  }
}

test('reading sources pauses stillness and Escape returns focus', async ({ page }) => {
  const errors = watch(page);
  const still = acts('death').find((a) => a.kind === 'still')!;
  await openWithClock(page, 'death');
  await button(page, 'Go on').press('Enter');
  await elapse(page, 1);
  const meter = page.locator('meter');
  const before = (await meter.getAttribute('value'))!;
  expect(Number(before)).toBeGreaterThan(0);
  expect(Number(before)).toBeLessThan(1);

  const source = button(page, 'Source');
  await source.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await elapse(page, still.seconds + 1);
  await page.keyboard.press('Escape');
  await expect(source).toBeFocused();
  await expect(meter).toHaveAttribute('value', before);
  await expect(button(page, 'Skip this step')).toBeVisible();
  await elapse(page, still.seconds);
  await expect(page.locator('.where')).toContainText('2 of');
  await expect(button(page, 'Skip this step')).toBeHidden();
  await button(page, 'Go on').press('Enter');
  await expect(page.locator('.where')).toContainText('3 of');
  expect(errors).toEqual([]);
});

test('Calm follows reduced motion and a keyboard hold waits for Go on', async ({ page }) => {
  const errors = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWithClock(page, 'self');
  await expect(button(page, 'Calm on')).toHaveAttribute('aria-pressed', 'true');
  const drawing = () => page.evaluate(() => document.querySelector('canvas')!.toDataURL());
  const first = await drawing();
  await elapse(page, 1);
  expect((await drawing()) === first).toBe(true);
  await button(page, 'Calm on').press('Space');
  await expect(button(page, 'Calm off')).toHaveAttribute('aria-pressed', 'false');
  await elapse(page, 1);
  expect((await drawing()) === first).toBe(false);

  const hold = acts('self').find((a) => a.kind === 'hold')!;
  await button(page, 'Go on').press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, hold.label)).toBeFocused();
  await page.keyboard.down('Space');
  await elapse(page, hold.seconds + 1);
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect(page.locator('.where')).toContainText('2 of');
  await expect(button(page, 'Skip this step')).toBeHidden();
  await expect(button(page, 'Go on')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.where')).toContainText('3 of');
  expect(errors).toEqual([]);
});

test('each knock reveals an answer and the final breath waits for Go on', async ({ page }) => {
  const errors = watch(page);
  await openWithClock(page, 'suffering');
  const steps = acts('suffering');
  const knock = steps.find((a) => a.kind === 'tap')!;
  const breath = steps.find((a) => a.kind === 'breathe')!;
  await button(page, 'Go on').press('Enter');
  for (const answer of knock.answers) {
    await button(page, knock.label).focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await expect(page.getByText(answer, { exact: true })).toBeVisible();
    await fits(page, answer);
  }
  await button(page, 'Go on').click();

  const press = button(page, 'Hold to breathe in');
  await press.focus();
  await page.keyboard.down('Space');
  await elapse(page, BREATH + 0.5);
  await page.keyboard.press('Tab');
  await page.keyboard.up('Space');
  await elapse(page, 0.25);
  await expect(page.getByRole('status')).toHaveText(`0 of ${breath.cycles} complete`);

  for (let i = 0; i < breath.cycles; i++) {
    await press.hover();
    await page.mouse.down();
    await elapse(page, BREATH + 0.5);
    await expect(page.getByRole('status')).toHaveText('Release now');
    await page.mouse.up();
    await elapse(page, 0.25);
    await expect(page.getByRole('status')).toHaveText(`${i + 1} of ${breath.cycles} complete`);
  }
  await expect(page.locator('.where')).toContainText('3 of');
  await expect(button(page, 'Skip this step')).toBeHidden();
  await button(page, 'Go on').click();
  await expect(page.locator('.where')).toContainText(`4 of ${steps.length}`);
  expect(errors).toEqual([]);
});

test('reading uses a local voice and stops for sources or a new step', async ({ page }) => {
  const errors = watch(page);
  await page.addInitScript(() => {
    const calls: string[] = [];
    const voices = [
      { lang: 'en-US', localService: false },
      { lang: 'hi-IN', localService: true },
    ];
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        calls,
        getVoices: () => voices,
        speak: (line: SpeechSynthesisUtterance) => calls.push(`${line.voice?.lang} ${line.text}`),
        cancel: () => calls.push('cancel'),
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: function (this: SpeechSynthesisUtterance, text: string) {
        this.text = text;
      },
    });
  });
  type Stub = SpeechSynthesis & { calls: string[] };
  const calls = () => page.evaluate(() => (speechSynthesis as Stub).calls);
  await page.goto('./seek/#death');
  await expect(button(page, 'Sound off')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.caption')).toContainText('Sound cue');
  expect(await calls()).toEqual([]);
  await button(page, 'Read aloud').click();
  const retry = button(page, 'No local English voice · Retry');
  await expect(retry).toBeVisible();
  expect(await calls()).toEqual([]);

  await page.evaluate(() => {
    speechSynthesis.getVoices().push({ lang: 'en-GB', localService: true } as SpeechSynthesisVoice);
  });
  const line = `en-GB ${await page.locator('.text').innerText()}`;
  await retry.click();
  await expect(button(page, 'Stop reading')).toBeVisible();
  expect(await calls()).toEqual([line]);
  await button(page, 'Source').click();
  await page.keyboard.press('Escape');
  expect(await calls()).toEqual([line, 'cancel']);
  await button(page, 'Read aloud').click();
  await button(page, 'Go on').click();
  expect(await calls()).toEqual([line, 'cancel', line, 'cancel']);
  expect(errors).toEqual([]);
});

test('denied storage and audio still leave a readable journey', async ({ page }) => {
  const errors = watch(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Disabled', 'SecurityError');
      },
    });
    Object.defineProperty(window, 'AudioContext', { value: undefined });
  });
  await page.goto('./seek/#all');
  await button(page, 'Sound off').click();
  await expect(button(page, 'Sound unavailable')).toHaveAttribute('aria-pressed', 'false');
  for (const act of acts('all')) {
    await button(page, act.kind === 'next' ? act.label : 'Skip this step').click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The net of jewels');
  await expect(page.locator('.questions a.visited')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('capture the illustrated sequence for visual review', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const capture = async (scene: string) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    });
    await page.screenshot({ fullPage: true, path: info.outputPath(`seek-${scene}.png`) });
  };
  await page.goto('./seek/');
  await capture('questions');
  await page.locator('.questions a[href="#death"]').click();
  const story = realms.find((r) => r.id === 'death')!;
  for (const { scene, act, text } of story.beats) {
    await expect(page.locator('.text')).toHaveText(text);
    await capture(scene);
    await button(page, act.kind === 'next' ? act.label : 'Skip this step').click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The net of jewels');
  await capture('net');
});
