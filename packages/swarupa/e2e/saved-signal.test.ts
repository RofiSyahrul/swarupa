import type { Page } from '@playwright/test';
import { expect, test } from './library.ts';

/** Show the value of each signal, or "none". */
const start = (page: Page) =>
  page.evaluate(() => {
    const { bindText, on, savedSignal } = swarupa;
    const signals = {
      theme: savedSignal('theme'),
      names: savedSignal('names', { parse: (saved) => (saved as string[]).join(' and ') }),
      tab: savedSignal('tab', { storage: () => sessionStorage }),
    };
    for (const [name, saved] of Object.entries(signals)) {
      bindText(document.querySelector(`.${name}`) as Element, () => saved.value ?? 'none');
      on(document.querySelector(`[name=${name}]`) as HTMLInputElement, 'input', (event) => {
        saved.value = (event.target as HTMLInputElement).value || null;
      });
    }
  });

const HTML = ['theme', 'names', 'tab']
  .map((name) => `<label>${name} <input name="${name}" /></label> <p class="${name}"></p>`)
  .join('');

test('savedSignal keeps its value after a reload, and follows the other tabs', async ({
  page,
  open,
}) => {
  await open(HTML);
  const other = await page.context().newPage();
  await other.goto(page.url());
  await start(page);
  await start(other);
  await expect(other.locator('.theme')).toHaveText('none');

  await page.getByLabel('theme').fill('dark');
  await expect(page.locator('.theme')).toHaveText('dark');
  await expect(other.locator('.theme')).toHaveText('dark');
  await page.evaluate(() => localStorage.setItem('names', '["Ada","Alan"]'));
  await expect(other.locator('.names')).toHaveText('Ada and Alan');
  // The event does not come to the tab that made the change.
  await expect(page.locator('.names')).toHaveText('none');

  await page.reload();
  await start(page);
  await expect(page.locator('.theme')).toHaveText('dark');
  await expect(page.locator('.names')).toHaveText('Ada and Alan');

  // The field is empty after the reload in some browsers, so an empty text alone sends no event.
  await page.getByLabel('theme').fill('light');
  await page.getByLabel('theme').fill('');
  await expect(other.locator('.theme')).toHaveText('none');
  await page.evaluate(() => localStorage.clear());
  await expect(other.locator('.names')).toHaveText('none');
});

test('savedSignal in the sessionStorage stays in its own tab', async ({ page, open }) => {
  await open(HTML);
  const other = await page.context().newPage();
  await other.goto(page.url());
  await start(page);
  await start(other);
  await page.getByLabel('tab').fill('second');
  await expect(page.locator('.tab')).toHaveText('second');
  // A change that the other tab gets proves that it had the time for the first one.
  await page.getByLabel('theme').fill('dark');
  await expect(other.locator('.theme')).toHaveText('dark');
  await expect(other.locator('.tab')).toHaveText('none');
  await page.reload();
  await start(page);
  await expect(page.locator('.tab')).toHaveText('second');
});
