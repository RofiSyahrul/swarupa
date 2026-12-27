import { expect, openExample, test } from '../site.ts';

const PATH = '/guide/signals';
const NAME = 'draft-field';

test('the draft is there again after a reload', async ({ page }) => {
  const example = await openExample(page, PATH, NAME, 'Draft field');
  const field = example.getByLabel('Message');
  const status = example.getByRole('status');
  await expect(field).toHaveValue('Dear Ada,');
  // The text of the server is not a draft, so a later text of the server can replace it.
  await expect(status).toHaveText('There is no draft.');
  expect(await page.evaluate(() => localStorage.getItem('draft'))).toBe(null);
  await field.fill('Dear Alan,');
  await expect(status).toHaveText('Saved in this browser: 10 characters.');
  await openExample(page, PATH, NAME, 'Draft field');
  await expect(field).toHaveValue('Dear Alan,');
  await expect(status).toHaveText('Saved in this browser: 10 characters.');
  // An empty draft is a draft too.
  await field.fill('');
  await expect(status).toHaveText('Saved in this browser: 0 characters.');
  await openExample(page, PATH, NAME, 'Draft field');
  await expect(field).toHaveValue('');
  await field.fill('Dear Ada,');
  await expect(status).toHaveText('There is no draft.');
});

test('the field also works when the browser blocks the storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('The storage is blocked.', 'SecurityError');
      },
    });
  });
  const example = await openExample(page, PATH, NAME, 'Draft field');
  const field = example.getByLabel('Message');
  await expect(field).toHaveValue('Dear Ada,');
  await field.fill('Dear Alan,');
  await expect(field).toHaveValue('Dear Alan,');
  await expect(example.getByRole('status')).toHaveText('This browser cannot save the draft.');
});
