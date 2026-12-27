import { expect, openExample, test } from '../site.ts';

test('the page shows the color that the field sent', async ({ page }) => {
  const example = await openExample(page, '/guide/events', 'color-page', 'Color page');
  const output = example.getByRole('status');
  const sample = example.locator('.sample');
  await expect(output).toHaveText('none');
  for (const [name, value] of [
    ['Blue', 'rgb(0, 0, 255)'],
    ['Red', 'rgb(255, 0, 0)'],
  ] as const) {
    await example.getByRole('button', { name }).click();
    await expect(output).toHaveText(name.toLowerCase());
    await expect(sample).toHaveCSS('background-color', value);
  }
});
