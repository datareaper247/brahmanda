import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('plain pages and passages have separate reports without scripts', async ({ page }) => {
  const paths = ['index.html', 'zero.html', 'traditions/index.html', 'traditions/advaita.html'];
  const form = 'https://github.com/datareaper247/brahmanda/issues/new';
  for (const path of paths) {
    await page.goto(`./read/${path}`);
    const where = `https://datareaper247.github.io/brahmanda/read/${path}`;
    const header = page.getByRole('banner');
    await expect(header).toContainText('Reports are public and require a GitHub account.');
    await expect(header.getByRole('link', { name: 'Correction log' })).toBeVisible();

    const reports = page.getByRole('link', { name: /Something wrong\?/ });
    const targets = path === 'zero.html' ? [where, `${where} · passage`] : [where];
    await expect(reports).toHaveCount(targets.length);
    const labels = page.getByText('Not yet reviewed', { exact: true });
    await expect(labels).toHaveCount(targets.length);
    for (const [i, target] of targets.entries()) {
      await expect(labels.nth(i)).toBeVisible();
      const link = reports.nth(i);
      await expect(link).toBeVisible();
      const url = new URL((await link.getAttribute('href'))!);
      expect(url.origin + url.pathname).toBe(form);
      expect(url.searchParams.get('template')).toBe('correction.yml');
      expect(url.searchParams.get('where')).toBe(target);
    }
  }
});
