import { expect, open, test, waitForExample } from './site.ts';

const DOCS = '/api/setup/read-on-event';
const PATH = '/examples/page-header';

test('the documentation shows the code of the example, and opens its own page', async ({
  page,
}) => {
  const files: Promise<string>[] = [];
  page.on('response', (response) => {
    const isFile = ['script', 'stylesheet'].includes(response.request().resourceType());
    if (isFile) files.push(response.text());
  });
  await open(page, DOCS);
  await waitForExample(page, 'connection-label');
  const example = page.getByRole('region', { name: 'Page header' });
  await expect(example.getByRole('tab')).toHaveText([
    'page-header.ts',
    'index.html',
    'page-header.css',
  ]);
  await expect(
    example.getByText('This example needs the full window. Open it on its own page'),
  ).toBeVisible();
  await expect(example.locator('page-header')).toHaveCount(0);
  await expect(example.getByRole('alert')).toHaveCount(0);
  const code = (await Promise.all(files)).join('\n');
  expect(code).toContain('connection-label');
  expect(code).not.toMatch(/page-header[{.]|`page-header`/);
  await example.getByRole('link', { name: 'Open it on its own page' }).click();
  await expect(page).toHaveURL(PATH);
  await waitForExample(page, 'page-header');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to fold a paper boat');
});

test('the own page has a link back and "noindex", and not the header of the site', async ({
  page,
}) => {
  await open(page, PATH);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to readOnEvent()' }).click();
  await expect(page).toHaveURL(`${DOCS}#example`);
  await expect(page.getByRole('heading', { name: 'Example', exact: true })).toBeInViewport();
  // The header and the menus of the site work again.
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
  // The own page does not load the script of the search, so it comes now.
  await waitForExample(page, 'site-search');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
});

test('the reading page has a link back to its section', async ({ page }) => {
  await open(page, '/examples/reading-page');
  await page.getByRole('link', { name: 'Back to onVisible()' }).click();
  await expect(page).toHaveURL('/api/setup/on-visible#set-the-distance');
  await expect(page.getByRole('heading', { name: 'Set the distance' })).toBeInViewport();
});

test('/examples lists only the examples with their own page', async ({ page }) => {
  await open(page, PATH);
  await page.getByRole('link', { name: 'Full-window examples' }).click();
  await expect(page).toHaveURL('/examples');
  const list = page.getByRole('main').getByRole('listitem');
  await expect(list.getByRole('link')).toHaveText(['Page header', 'Reading page']);
  await list.getByRole('link', { name: 'Page header' }).click();
  await expect(page).toHaveURL(PATH);
});

test('the search finds the list, and not the own page', async ({ page }) => {
  await open(page, '/');
  await page.keyboard.press('ControlOrMeta+k');
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('full-window examples');
  await expect(search.locator('a[href="/examples"]')).toBeVisible();
  await search.getByRole('searchbox').fill('page header scroll');
  await expect(search.getByRole('link').first()).toBeVisible();
  await expect(search.locator(`a[href="${PATH}"]`)).toHaveCount(0);
});
