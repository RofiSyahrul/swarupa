import { expect, openExample, test } from '../site.ts';

test('both labels follow the theme of the box', async ({ page }) => {
  const example = await openExample(
    page,
    '/api/shared-values/share-with-children',
    'theme-box',
    'Theme box',
  );
  const labels = example.locator('theme-label');
  await expect(labels).toHaveText(['light', 'light']);
  await example.getByRole('button', { name: 'Change the theme' }).click();
  await expect(labels).toHaveText(['dark', 'dark']);
  await expect(example.locator('theme-box')).toHaveCSS('background-color', 'rgb(34, 34, 34)');
});
