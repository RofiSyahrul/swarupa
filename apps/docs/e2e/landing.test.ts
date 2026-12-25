import { expect, open, test } from './site.ts';

test('the example filters its list, and the switch stops its script', async ({ page }) => {
  await open(page, '/');
  const example = page.getByRole('region', { name: 'Example' });
  const cities = example.getByRole('listitem');
  const field = example.getByLabel('City');
  const scriptSwitch = example.getByRole('switch', { name: 'Script' });
  await expect(cities).toHaveCount(5);

  await field.fill('an');
  await expect(cities).toHaveText(['Bandung']);

  await scriptSwitch.focus();
  await page.keyboard.press('Space');
  await expect(scriptSwitch).toHaveAttribute('aria-checked', 'false');
  await expect(example.getByRole('status')).toHaveText(
    'Off. The button sends the form to the server.',
  );
  await expect(cities).toHaveCount(5);
  await field.fill('osa');
  await expect(cities).toHaveCount(5);
  await example.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL('/cities?city=osa');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText(['Osaka']);
});

test('the switch starts the script again with the text of the field', async ({ page }) => {
  await open(page, '/');
  const cities = page.getByRole('region', { name: 'Example' }).getByRole('listitem');
  await page.getByRole('switch').click();
  await page.getByLabel('City').fill('li');
  await expect(cities).toHaveCount(5);
  await page.getByRole('switch').click();
  await expect(cities).toHaveText(['Lisbon']);
});

test('the page shows the script that it runs', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByRole('region', { name: 'TypeScript' })).toContainText(
    "define('city-filter'",
  );
});
