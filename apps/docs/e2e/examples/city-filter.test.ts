import { DESKTOP, expect, open, test } from '../site.ts';

test('a keyboard can scroll the list of cities', async ({ page }) => {
  // The full list must be on the screen. Below it, the last city is not visible at the end of the list.
  await page.setViewportSize(DESKTOP);
  await open(page, '/');
  const list = page.getByRole('list', { name: 'Cities' });
  await list.focus();
  // Directly after the load, Firefox can ignore a key that scrolls.
  await expect(async () => {
    await page.keyboard.press('End');
    await expect(list.getByText('Zurich')).toBeInViewport({ timeout: 1000 });
  }).toPass();
});

test('a new filter shows its first result, and says when there is none', async ({ page }) => {
  await open(page, '/');
  const list = page.getByRole('list', { name: 'Cities' });
  await list.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await page.getByLabel('City', { exact: true }).fill('a');
  await expect(list.getByText('Accra')).toBeInViewport();
  const message = () => list.evaluate((element) => getComputedStyle(element, '::before').content);
  expect(await message()).toBe('none');
  await page.getByLabel('City', { exact: true }).fill('zzz');
  await expect.poll(message).toBe('"No city has this name."');
});

test('the script and the server find the same cities', async ({ page, browser }) => {
  await open(page, '/');
  const cities = page.getByRole('list', { name: 'Cities' }).getByRole('listitem');
  const withoutScript = await browser.newContext({ javaScriptEnabled: false });
  const serverPage = await withoutScript.newPage();
  for (const [text, count] of [
    [' OSAK ', 1],
    ['ban', 4],
    ['zzz', 0],
  ] as const) {
    await page.getByLabel('City', { exact: true }).fill(text);
    await expect(cities).toHaveCount(count);
    await serverPage.goto('/');
    await serverPage.getByLabel('City', { exact: true }).fill(text);
    await serverPage.getByRole('main').getByRole('button', { name: 'Search' }).click();
    await expect(serverPage).toHaveURL(/cities\?city=/);
    const found = serverPage.getByRole('list', { name: 'Cities' }).getByRole('listitem');
    await expect(found).toHaveText(await cities.allTextContents());
  }
  await withoutScript.close();
});
