import type { Page } from '@playwright/test';
import { expect, fileOf, openExample, test } from '../site.ts';

const PATH = '/guide/load-late';
const SCRIPT = fileOf('size-guide', 'js');
const SIZE_GUIDE = /<size-guide>[\s\S]*?<\/size-guide>/;

/** Opens the example, and returns it with the addresses of all files that the browser requested. */
async function openHatPage(page: Page) {
  const files: string[] = [];
  page.on('request', (request) => files.push(new URL(request.url()).pathname));
  return { files, example: await openExample(page, PATH, 'hat-page', 'Hat page') };
}

test('the sizes work when they are on the page', async ({ page }) => {
  const { files, example } = await openHatPage(page);
  await example.getByRole('button', { name: 'Show inches' }).click();
  await expect(example.getByRole('listitem').first()).toHaveText('Small: 21.7 in');
  await example.getByRole('button', { name: 'Show centimeters' }).click();
  await expect(example.getByRole('listitem').first()).toHaveText('Small: 55 cm');
  expect(files).toContain(SCRIPT);
});

test('the browser does not request the script of the sizes when they are not on the page', async ({
  page,
}) => {
  await page.route(`**${PATH}`, async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    expect(html).toMatch(SIZE_GUIDE);
    await route.fulfill({ response, body: html.replace(SIZE_GUIDE, '') });
  });
  const { files, example } = await openHatPage(page);
  await page.waitForTimeout(500);
  await expect(example.locator('hat-page')).toHaveCount(1);
  await expect(example.locator('size-guide')).toHaveCount(0);
  expect(files).toContain(fileOf('hat-page', 'js'));
  expect(files).not.toContain(SCRIPT);
});
