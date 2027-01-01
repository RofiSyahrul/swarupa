/** The tests of the site that do not belong to one page or one part. Most of them read all pages. */
import {
  BUILT_FILES,
  expect,
  extraWidthOf,
  open,
  PAGE_TYPES,
  PAGES,
  pathnameOf,
  test,
  waitForExample,
} from './site.ts';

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

test('the list with one page of each type has only pages of the build', () => {
  const pathnames = PAGES.map(pathnameOf);
  expect(PAGE_TYPES.filter((path) => !pathnames.includes(path))).toEqual([]);
});

test('the hidden text of a link in a table does not make the page wider', async ({ page }) => {
  // The width of the text is different on each system, so this screen is smaller than a real one.
  await page.setViewportSize({ width: 280, height: 640 });
  await open(page, '/guide/forms');
  await expect(page.locator('td a[target="_blank"]').first()).toBeVisible();
  expect(await extraWidthOf(page)).toBe(0);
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
