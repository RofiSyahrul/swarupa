import type { Page } from '@playwright/test';
import { expect, open, test, waitForExample } from '../site.ts';

const PATH = '/demos/table';
const START = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];

const namesOf = (page: Page) => page.getByRole('rowheader');
const statusOf = (page: Page) => page.getByRole('main').getByRole('status');
const fieldOf = (page: Page) => page.getByLabel('Planet', { exact: true });

async function openDemo(page: Page, query = '') {
  await open(page, PATH + query);
  await waitForExample(page, 'planet-table');
}

test('a keyboard filters and sorts the table, and the same rows move', async ({ page }) => {
  await openDemo(page);
  await expect(namesOf(page)).toHaveText(START);
  await namesOf(page)
    .filter({ hasText: 'Earth' })
    .evaluate((cell) => cell.setAttribute('data-same', ''));

  await fieldOf(page).focus();
  await page.keyboard.type('ar');
  await expect(namesOf(page)).toHaveText(['Earth', 'Mars']);
  await expect(statusOf(page)).toHaveText('2 planets');
  // The form has nothing to send.
  await page.keyboard.press('Enter');

  const diameter = page.getByRole('columnheader', { name: 'Diameter, km' });
  await diameter.getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(namesOf(page)).toHaveText(['Mars', 'Earth']);
  await expect(diameter).toHaveAttribute('aria-sort', 'ascending');
  await page.keyboard.press('Space');
  await expect(namesOf(page)).toHaveText(['Earth', 'Mars']);
  await expect(diameter).toHaveAttribute('aria-sort', 'descending');
  await expect(diameter.getByRole('button')).toBeFocused();
  await expect(page.locator('[aria-sort]')).toHaveCount(1);
  await expect(page.locator('[data-same]')).toHaveText('Earth');
  await expect(page).toHaveURL(`${PATH}?planet=ar&sort=-diameter`);
});

test('a filter without a result says so, and the rows come back with their values', async ({
  page,
}) => {
  await openDemo(page, '?planet=mars');
  await expect(namesOf(page)).toHaveText(['Mars']);
  await fieldOf(page).fill('pluto');
  await expect(namesOf(page)).toHaveCount(0);
  await expect(page.getByText('No planet has this name.')).toBeVisible();
  await expect(statusOf(page)).toHaveText('0 planets');
  await fieldOf(page).fill('');
  await expect(namesOf(page)).toHaveText(START);
  await expect(page.getByRole('row', { name: 'Jupiter' })).toHaveText(
    /Jupiter\s*142,984\s*778\.5\s*4,331/,
  );
  await expect(page).toHaveURL(PATH);
});

test('a reload keeps the view, and the server renders the same rows', async ({ page, browser }) => {
  await openDemo(page);
  await fieldOf(page).fill('u');
  await page.getByRole('button', { name: 'Year, days' }).click();
  await page.getByRole('button', { name: 'Year, days' }).click();
  await expect(page).toHaveURL(`${PATH}?planet=u&sort=-year`);
  const names = await namesOf(page).allTextContents();
  expect(names).toEqual(['Neptune', 'Uranus', 'Saturn', 'Jupiter', 'Venus', 'Mercury']);

  const withoutScript = await browser.newContext({ javaScriptEnabled: false });
  const serverPage = await withoutScript.newPage();
  await serverPage.goto(page.url());
  await expect(namesOf(serverPage)).toHaveText(names);
  await expect(fieldOf(serverPage)).toHaveValue('u');
  await withoutScript.close();

  await page.reload();
  await expect(namesOf(page)).toHaveText(names);
});

test('the back button returns to the page before the demo', async ({ page }) => {
  await open(page, '/demos');
  await page.getByRole('main').getByRole('link', { name: 'Table with filter and sort' }).click();
  await waitForExample(page, 'planet-table');
  await fieldOf(page).fill('ma');
  await expect(page).toHaveURL(`${PATH}?planet=ma`);
  await page.goBack();
  await expect(page).toHaveURL('/demos');
  await page.goForward();
  await expect(namesOf(page)).toHaveText(['Mars']);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the button and the names of the columns load a new page', async ({ page }) => {
    await page.goto(PATH);
    await expect(namesOf(page)).toHaveText(START);
    await fieldOf(page).fill('ar');
    await fieldOf(page).press('Enter');
    await expect(namesOf(page)).toHaveText(['Earth', 'Mars']);
    await page.getByRole('button', { name: 'Diameter, km' }).click();
    await expect(namesOf(page)).toHaveText(['Mars', 'Earth']);
    await page.getByRole('button', { name: 'Diameter, km' }).click();
    await expect(namesOf(page)).toHaveText(['Earth', 'Mars']);
    await fieldOf(page).fill('');
    await page.getByRole('button', { name: 'Filter' }).click();
    await expect(namesOf(page).first()).toHaveText('Jupiter');
    await expect(statusOf(page)).toHaveText('8 planets');
  });
});
