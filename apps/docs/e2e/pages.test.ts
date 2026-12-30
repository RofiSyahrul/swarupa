import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import {
  BUILT_FILES,
  DESKTOP,
  expect,
  extraWidthOf,
  OWN_PAGES,
  open,
  PAGES,
  PHONE,
  test,
  waitForExample,
} from './site.ts';

const expectNoHorizontalScroll = async (page: Page) => expect(await extraWidthOf(page)).toBe(0);

test('the build has the pages of the shell and of the Markdown', () => {
  expect(PAGES).toEqual(
    expect.arrayContaining([
      '/',
      '/404',
      '/api',
      '/api/setup/define',
      '/examples',
      '/examples/page-header',
      '/guide',
      '/start/getting-started',
    ]),
  );
});

for (const path of PAGES) {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const viewport of [PHONE, DESKTOP]) {
      test(`${path} is correct in ${colorScheme} at ${viewport.width} px`, async ({
        page,
        browserName,
      }) => {
        await page.emulateMedia({ colorScheme });
        await page.setViewportSize(viewport);
        await open(page, path);
        await expectNoHorizontalScroll(page);
        // This check is slow. A problem that only another browser has is rare, and stays hidden here.
        if (browserName !== 'chromium') return;
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      });
    }
  }

  test(`${path} does not scroll horizontally on a very small phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, path);
    await expectNoHorizontalScroll(page);
  });

  test(`${path} has links that work and complete meta data`, async ({ page, request }) => {
    await open(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);

    const links = await page
      .locator('a[href]')
      .evaluateAll((all) => all.map((link) => link.getAttribute('href') ?? ''));
    const internal = [...new Set(links.filter((link) => link.startsWith('/')))];
    for (const link of internal) {
      const [address = '', hash] = link.split('#');
      expect(address === '/' || !address.endsWith('/'), link).toBe(true);
      const response = await request.get(address, { maxRedirects: 0 });
      expect(response.status(), link).toBe(200);
      if (hash) expect(await response.text(), link).toContain(`id="${hash}"`);
    }

    for (const link of await page.locator('a[href^="http"]').all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
    }

    const content = (name: string) =>
      page.locator(`meta[name="${name}"], meta[property="${name}"]`).getAttribute('content');
    const title = await content('og:title');
    const description = await content('description');
    expect(title).toBeTruthy();
    expect(description?.length).toBeGreaterThan(20);
    expect(await page.title()).toContain(title ?? '');
    expect(await content('og:description')).toBe(description);
    expect(await content('twitter:title')).toBe(title);
    expect(await content('twitter:description')).toBe(description);
    expect(await content('twitter:card')).toBe('summary_large_image');

    const pathname = path.split('?')[0] ?? '';
    const address = await content('og:url');
    expect(new URL(address ?? '').pathname).toBe(pathname);
    if (['/404', ...OWN_PAGES].includes(pathname)) expect(await content('robots')).toBe('noindex');
    else expect(await page.locator('link[rel=canonical]').getAttribute('href')).toBe(address);

    const image = await content('og:image');
    expect(image).toMatch(/^https?:/);
    expect(await content('twitter:image')).toBe(image);
    const response = await request.get(new URL(image ?? '').pathname);
    expect(response.headers()['content-type']).toBe('image/png');
  });
}

test('the hidden text of a link in a table does not make the page wider', async ({ page }) => {
  // The width of the text is different on each system, so this screen is smaller than a real one.
  await page.setViewportSize({ width: 280, height: 640 });
  await open(page, '/guide/forms');
  await expect(page.locator('td a[target="_blank"]').first()).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('each page has its own title and description', async ({ request }) => {
  const heads = await Promise.all(
    PAGES.map(async (path) => {
      const html = await (await request.get(path, { failOnStatusCode: false })).text();
      return [/<title>(.*?)<\/title>/, /name="description" content="(.*?)"/].map(
        (pattern) => pattern.exec(html)?.[1],
      );
    }),
  );
  expect(new Set(heads.map(([title]) => title)).size).toBe(PAGES.length);
  expect(new Set(heads.map(([, description]) => description)).size).toBe(PAGES.length);
});

test('no word touches a link or a code', async ({ page, request, baseURL }) => {
  // The Worker renders the answer to the booking, so it is not in the list of pages.
  const answers = ['bread', 'basket'].map((workshop) =>
    request.post('/demos/form/result', {
      // The server refuses a form from another site.
      headers: { origin: baseURL ?? '' },
      form: { name: 'Luffy', email: 'luffy@example.com', workshop, seats: '2' },
    }),
  );
  const responses = await Promise.all([
    ...PAGES.map((path) => request.get(path, { failOnStatusCode: false })),
    ...answers,
  ]);
  const documents = await Promise.all(responses.map((response) => response.text()));
  expect(documents.filter((html) => html.includes('Answer to your booking'))).toHaveLength(2);

  const touching = await page.evaluate(
    (all) =>
      all.flatMap((html) =>
        [
          ...new DOMParser()
            .parseFromString(html, 'text/html')
            .querySelectorAll(':is(a, code, strong, em):not(pre *)'),
        ]
          .map(({ previousSibling, nextSibling, textContent }) => {
            // Two links in a menu touch only in the HTML.
            const textOf = (node: Node | null) =>
              node instanceof Text ||
              (node instanceof Element &&
                node.matches(':is(p, li, td) > :is(a, code, strong, em):not(page-menu *)'))
                ? (node.textContent ?? '')
                : '';
            return [textOf(previousSibling), textContent ?? '', textOf(nextSibling)] as const;
          })
          .filter(
            ([before, , after]) =>
              /[\p{L}\p{N}.,:;!?)]$/u.test(before) || /^[\p{L}\p{N}(]/u.test(after),
          )
          .map(([before, text, after]) => `${before.slice(-20)}[${text}]${after.slice(0, 20)}`),
      ),
    documents,
  );
  expect(touching).toEqual([]);
});

test('the names of the built files do not show the names of the source files', () => {
  expect(BUILT_FILES.length).toBeGreaterThan(20);
  for (const file of BUILT_FILES) {
    expect(file).toMatch(/^\/_astro\/(?:js\/c?_[\w-]{8}\.js|(\w+)\/[\w-]{8}\.\1)$/);
  }
});

test('the script of the theme is minified', async ({ request }) => {
  const response = await request.get('/theme.js');
  expect(response.headers()['content-type']).toContain('text/javascript');
  expect((await response.text()).trim()).not.toContain('\n');
});

test('the browser loads each font one time', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(request.url());
  });
  await open(page, '/');
  await page.getByRole('link', { name: 'Get started' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Getting started');
  await page.waitForFunction(() => document.fonts.ready);
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts).toEqual([...new Set(fonts)]);
});

test('an address that does not exist shows the page for this case', async ({ page, errors }) => {
  const response = await page.goto('/guide/nothing');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  // The browser reports the status of the page itself.
  errors.length = 0;
});

test('an address with a slash at its end goes to the address without it', async ({ page }) => {
  await page.goto('/start/getting-started/');
  await expect(page).toHaveURL('/start/getting-started');
  await waitForExample(page, 'save-button');
  await page.goto('/cities/?city=an');
  await expect(page).toHaveURL('/cities?city=an');
});
