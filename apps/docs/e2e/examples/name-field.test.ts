import { expect, fileOf, openExample, test } from '../site.ts';

test('the input keeps the value of the server, and a reset gives it back', async ({ page }) => {
  const example = await openExample(page, '/api/page/bind-input', 'name-field', 'Name field');
  const field = example.getByLabel('Name');
  const output = example.getByRole('status');
  await expect(field).toHaveValue('Luffy');
  await expect(output).toHaveText('Luffy');
  await field.fill('Zoro');
  await field.press('Enter');
  await expect(page).toHaveURL('/api/page/bind-input');
  await expect(output).toHaveText('Zoro');
  await field.fill('');
  await expect(output).toHaveText('you');
  await example.getByRole('button', { name: 'Reset' }).click();
  await expect(field).toHaveValue('Luffy');
  await expect(output).toHaveText('Luffy');
});

test('the input keeps a text that the user typed before the script ran', async ({ page }) => {
  await page.route(`**${fileOf('name-field', 'js')}`, async (route) => {
    await page.getByLabel('Name', { exact: true }).fill('Nami');
    await route.continue();
  });
  const example = await openExample(page, '/api/page/bind-input', 'name-field', 'Name field');
  await expect(example.getByRole('status')).toHaveText('Nami');
  await expect(example.getByLabel('Name')).toHaveValue('Nami');
});
