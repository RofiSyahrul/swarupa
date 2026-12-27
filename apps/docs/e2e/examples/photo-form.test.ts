import { expect, openExample, PHONE, test } from '../site.ts';

test('the text follows the selected file, and the button removes the selection', async ({
  page,
}) => {
  const example = await openExample(page, '/guide/forms', 'photo-form', 'Photo form');
  const field = example.getByLabel('Photo');
  const output = example.getByRole('status');
  await expect(output).toHaveText('No photo');
  await field.setInputFiles({ name: 'cat.png', mimeType: 'image/png', buffer: Buffer.from('cat') });
  await expect(output).toHaveText('cat.png');
  await example.getByRole('button', { name: 'Remove' }).click();
  await expect(output).toHaveText('No photo');
  await expect(field).toHaveValue('');
  // The browser sends "change" again only if the script cleared the input.
  await field.setInputFiles({ name: 'cat.png', mimeType: 'image/png', buffer: Buffer.from('cat') });
  await expect(output).toHaveText('cat.png');
});

test('the input is not wider than the example on a phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  const example = await openExample(page, '/guide/forms', 'photo-form', 'Photo form');
  const extra = await example.evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth);
  expect(extra).toBe(0);
});
