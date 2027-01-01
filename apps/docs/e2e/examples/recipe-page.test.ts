import { expect, fileOf, openExample, test } from '../site.ts';

test('the browser requests the script of the amount when the amount comes into view', async ({
  page,
}) => {
  const script = fileOf('rice-amount', 'js');
  const files: string[] = [];
  page.on('request', (request) => files.push(new URL(request.url()).pathname));
  const example = await openExample(page, '/guide/load-late', 'recipe-page', 'Recipe page');
  await example.getByRole('region', { name: 'Recipe' }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  expect(files).toContain(fileOf('recipe-page', 'js'));
  expect(files).not.toContain(script);

  await example.getByText('grams of rice').scrollIntoViewIfNeeded();
  await example.getByRole('button', { name: 'Add one person' }).click();
  await expect(example.getByText('grams of rice')).toHaveText('3 persons need 225 grams of rice.');
  expect(files).toContain(script);
});
