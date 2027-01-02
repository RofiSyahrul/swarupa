import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Page } from '@playwright/test';
import { expect, library, test } from './library.ts';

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

/** Two saved signals. The storage refuses `size`. When the browser shows the page again, it sends its text. */
const PAGE_THAT_COMES_BACK = `<!doctype html>
<html lang="en">
<title>Test</title>
<p></p>
<script type="module">
  import { bindText, savedSignal } from '/swarupa.min.js';
  const refuse = () => {
    throw new Error('The storage is full');
  };
  const theme = savedSignal('theme');
  const size = savedSignal('size', {
    storage: () => ({ getItem: (key) => localStorage.getItem(key), setItem: refuse, removeItem: refuse }),
  });
  theme.value = 'dark';
  size.value = 'large';
  const text = document.querySelector('p');
  bindText(text, () => theme.value + ' ' + size.value);
  addEventListener('pageshow', (event) => {
    if (event.persisted) setTimeout(() => fetch('/text', { method: 'POST', body: text.textContent }));
  });
</script>`;

test('savedSignal has the newest value after the Back button', async ({
  browserName,
  playwright,
}) => {
  test.skip(browserName !== 'firefox', 'Only Firefox can keep a page for the Back button here');
  let sendText: (text: string) => void;
  const textAfterBack = new Promise<string>((resolve) => {
    sendText = resolve;
  });
  let loads = 0;
  // Not with route(), because the browser then loads the page again.
  const server = createServer(async (request, response) => {
    if (request.method === 'POST') {
      sendText(Buffer.concat(await request.toArray()).toString());
      response.end();
    } else if (request.url === '/swarupa.min.js') {
      response.setHeader('Content-Type', 'text/javascript').end(readFileSync(library));
    } else {
      if (request.url === '/' && ++loads > 1) sendText('The browser loaded the page again');
      const html = request.url === '/' ? PAGE_THAT_COMES_BACK : '<title>Later page</title>';
      response.setHeader('Content-Type', 'text/html').end(html);
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  // Playwright turns this cache off. With it, Playwright also loses the page that comes back.
  const browser = await playwright.firefox.launch({
    firefoxUserPrefs: { 'fission.bfcacheInParent': true },
  });
  try {
    const page = await browser.newPage();
    await page.goto(`${origin}/`);
    await expect(page.getByRole('paragraph')).toHaveText('dark large');
    await page.goto(`${origin}/later`);
    await page.evaluate(() => {
      localStorage.setItem('theme', 'light');
      setTimeout(() => history.back());
    });
    expect(await textAfterBack).toBe('light large');
  } finally {
    await browser.close();
    server.closeAllConnections();
    server.close();
  }
});
