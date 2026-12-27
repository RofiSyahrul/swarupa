import { expect, openExample, test } from '../site.ts';

test('the text follows the selected radio button', async ({ page }) => {
  const example = await openExample(page, '/guide/forms', 'size-form', 'Size form');
  const size = example.getByRole('status');
  await expect(example.getByRole('radio', { name: 'Medium' })).toBeChecked();
  await expect(size).toHaveText('medium');
  await example.getByLabel('Large').check();
  await expect(size).toHaveText('large');
  // Safari does not move the focus to a radio button after a click.
  await example.getByLabel('Large').focus();
  await page.keyboard.press('ArrowUp');
  await expect(size).toHaveText('medium');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/guide/forms');
});
