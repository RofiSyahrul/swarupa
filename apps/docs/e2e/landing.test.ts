import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, open, test } from './site.ts';

test('the example filters its list, and the switch stops its script', async ({ page }) => {
  await open(page, '/');
  const example = page.getByRole('region', { name: 'Example' });
  const cities = example.getByRole('listitem');
  const field = example.getByLabel('City');
  const scriptSwitch = example.getByRole('switch', { name: 'Script' });
  await expect(cities).toHaveCount(100);

  await field.fill('band');
  await expect(cities).toHaveText(['Bandung']);

  await scriptSwitch.focus();
  await page.keyboard.press('Space');
  await expect(scriptSwitch).toHaveAttribute('aria-checked', 'false');
  await expect(example.getByRole('status')).toHaveText(
    'Off. The button sends the form to the server.',
  );
  await expect(cities).toHaveCount(100);
  await field.fill('osak');
  await expect(cities).toHaveCount(100);
  await example.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL('/cities?city=osak');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText(['Osaka']);
});

test('the switch starts the script again with the text of the field', async ({ page }) => {
  await open(page, '/');
  const cities = page.getByRole('region', { name: 'Example' }).getByRole('listitem');
  await page.getByRole('switch').click();
  await page.getByLabel('City').fill('lisb');
  await expect(cities).toHaveCount(100);
  await page.getByRole('switch').click();
  await expect(cities).toHaveText(['Lisbon']);
});

test('the browser code has no names of cities', async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') scripts.push(response.text());
  });
  await open(page, '/');
  const code = (await Promise.all(scripts)).join('\n');
  expect(code).toContain('city-filter');
  for (const city of ['Accra', 'Bandung', 'Yogyakarta', 'Zurich']) expect(code).not.toContain(city);
});

test('the page shows the files that it runs', async ({ page }) => {
  await open(page, '/');
  for (const [name, file] of [
    ['Astro', 'city-filter.astro'],
    ['TypeScript', 'city-filter.client.ts'],
  ] as const) {
    const path = join(import.meta.dirname, '../../../examples/city-filter', file);
    const code = page.getByRole('region', { name }).locator('pre');
    expect((await code.innerText()).trim()).toBe(readFileSync(path, 'utf8').trim());
  }
});

test('the page links to the comparison, the benchmarks and the limits', async ({ page }) => {
  await open(page, '/');
  for (const [name, path] of [
    ['Compare libraries', '/more/comparison'],
    ['benchmarks', '/more/benchmarks'],
    ['limits', '/more/limits'],
    ['Known limits', '/more/limits'],
  ] as const) {
    // `pages.test.ts` opens each address. A second navigation can stop a script that still loads.
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', path);
  }
});

test.describe('a part below the first screen', () => {
  const lastPart = (page: Page) => page.locator('[data-reveal]').last();
  const opacityOf = (page: Page) =>
    lastPart(page).evaluate((element) => Number(getComputedStyle(element).opacity));

  test('it rises one time, when the reader scrolls to it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, '/');
    await expect.poll(() => opacityOf(page)).toBe(0);
    await lastPart(page).scrollIntoViewIfNeeded();
    await expect.poll(() => opacityOf(page)).toBe(1);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(200);
    expect(await opacityOf(page)).toBe(1);
  });

  test('it is visible at once for less motion, and on paper', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/');
    await page.waitForTimeout(200);
    expect(await opacityOf(page)).toBe(1);

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.reload();
    await expect.poll(() => opacityOf(page)).toBe(0);
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    expect(await opacityOf(page)).toBe(1);
  });

  test('it is visible when the reader comes back to it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, '/');
    await expect.poll(() => opacityOf(page)).toBe(0);
    await lastPart(page).scrollIntoViewIfNeeded();
    await expect.poll(() => opacityOf(page)).toBe(1);
    // This link does not rise.
    await page.getByRole('link', { name: 'Guide', exact: true }).click();
    await expect(page).toHaveURL('/guide');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guide');
    await page.goBack();
    await expect(lastPart(page)).toBeInViewport();
    await expect.poll(() => opacityOf(page)).toBe(1);
  });

  test('an address of a heading in it goes to the correct position', async ({ page }) => {
    // On a larger screen, the page ends before the heading is at the top.
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, '/');
    await expect.poll(() => opacityOf(page)).toBe(0);
    await page.evaluate(() => {
      location.hash = 'limits';
    });
    const heading = page.getByRole('heading', { name: 'When to use something else' });
    await heading.evaluate(async (element) => {
      const part = element.closest('[data-reveal]');
      while (part && getComputedStyle(part).opacity !== '1') {
        await new Promise(requestAnimationFrame);
      }
    });
    const top = await heading.evaluate((element) => element.getBoundingClientRect().top);
    // The header covers 76 pixels, and there are 16 pixels below it.
    expect(Math.abs(top - 92)).toBeLessThan(2);
  });
});
