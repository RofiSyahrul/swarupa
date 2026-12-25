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

test('a keyboard can scroll the list of cities', async ({ page }) => {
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

test('the page shows the script that it runs', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByRole('region', { name: 'TypeScript' })).toContainText(
    "define('city-filter'",
  );
});
