import type { Page } from '@playwright/test';
import { expect, openExample, test } from '../site.ts';

const PATH = '/guide/forms';
const DIFFERENT = 'The two passwords are different.';

/** What the browser says about the second field when the user sends the form. */
const messageOf = (page: Page) =>
  page.getByLabel('Repeat the password').evaluate((field) => {
    if (field instanceof HTMLInputElement) return field.validationMessage;
    throw new Error('the field is not an input');
  });

test('two different passwords show an error, and the form does not accept them', async ({
  page,
}) => {
  const example = await openExample(page, PATH, 'password-fields', 'Password fields');
  const first = example.getByLabel('New password');
  const second = example.getByLabel('Repeat the password');
  const status = example.getByRole('status');
  await first.fill('boat');
  await expect(status).toHaveText('');
  await second.fill('boot');
  await expect(status).toHaveText(DIFFERENT);
  expect(await messageOf(page)).toBe(DIFFERENT);
  await second.press('Enter');
  await expect(second).toBeFocused();
  await second.fill('boat');
  await expect(status).toHaveText('The two passwords are equal.');
  expect(await messageOf(page)).toBe('');
  // A change of the first field also counts.
  await first.fill('boats');
  await expect(status).toHaveText(DIFFERENT);
  await first.fill('boat');
  await second.press('Enter');
  await expect(page).toHaveURL(PATH);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the form does not write a password into the address', async ({ page }) => {
    await page.goto(PATH);
    await page.getByLabel('New password').fill('boat');
    await page.getByLabel('Repeat the password').fill('boat');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page).toHaveURL(/\/guide\/forms\??$/);
  });
});
