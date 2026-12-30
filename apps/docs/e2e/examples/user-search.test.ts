import type { Page } from '@playwright/test';
import { expect, openExample, test } from '../site.ts';

const ADDRESS = '/examples/user-search/users';

const openSearch = (page: Page) =>
  openExample(page, '/api/setup/get-abort-signal', 'user-search', 'User search');

test('the server finds the users, and nothing stops a single search', async ({ page }) => {
  const example = await openSearch(page);
  const users = example.getByRole('list', { name: 'Users' }).getByRole('listitem');
  await expect(users).toHaveCount(0);
  await example.getByLabel('Search a user').fill('an');
  await expect(example.getByRole('status')).toHaveText('Searching …');
  await expect(users).toHaveText([
    'Shanks',
    'Kuzan Aokiji',
    'Figarland Garling',
    'Figarland Shamrock',
    'Scopper Gaban',
    'Sanji',
    'Franky',
    'Boa Hancock',
  ]);
  await expect(example.getByRole('status')).toHaveText('Users: 8');
  // The last search is complete, so the next one stops nothing.
  await example.getByLabel('Search a user').fill('Nami');
  await expect(users).toHaveText(['Nami']);
  await expect(example.getByText('Stopped requests: 0')).toBeVisible();
});

test('a new search stops the old request, and the page counts it', async ({ page }) => {
  const example = await openSearch(page);
  const stopped: string[] = [];
  page.on('requestfailed', (request) => stopped.push(new URL(request.url()).search));
  const field = example.getByLabel('Search a user');
  await field.fill('a');
  await field.fill('zo');
  await expect(example.getByText('Stopped requests: 1')).toBeVisible();
  await expect(example.getByRole('listitem')).toHaveText(['Roronoa Zoro']);
  expect(stopped).toEqual(['?name=a']);
  await field.fill('');
  await expect(example.getByRole('listitem')).toHaveCount(0);
  await expect(example.getByRole('status')).toHaveText('Type a name, such as “an”.');
});

test('the request stops when the component leaves the page', async ({ page }) => {
  const example = await openSearch(page);
  await example.getByLabel('Search a user').fill('a');
  const failed = page.waitForEvent('requestfailed');
  await example.locator('user-search').evaluate((element) => element.remove());
  expect(new URL((await failed).url()).pathname).toBe(ADDRESS);
});

test('the page says when the search does not work', async ({ page, errors }) => {
  const example = await openSearch(page);
  const field = example.getByLabel('Search a user');
  const status = example.getByRole('status');
  const failed = 'The search does not work now. Try again.';
  await field.fill('zo');
  await expect(example.getByRole('listitem')).toHaveText(['Roronoa Zoro']);
  await page.route(`**${ADDRESS}*`, (route) => route.abort());
  await field.fill('a');
  await expect(status).toHaveText(failed);
  // The names of the search before it are not the result of this one.
  await expect(example.getByRole('listitem')).toHaveCount(0);
  await page.unroute(`**${ADDRESS}*`);
  await field.fill('nami');
  await expect(status).toHaveText('Users: 1');
  await page.route(`**${ADDRESS}*`, (route) =>
    route.fulfill({ status: 500, json: { error: 'a' } }),
  );
  await field.fill('an');
  await expect(status).toHaveText(failed);
  errors.length = 0;
});
