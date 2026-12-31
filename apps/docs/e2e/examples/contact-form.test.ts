import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { DESKTOP, expect, extraWidthOf, openExample, PHONE, test } from '../site.ts';

const PATH = '/guide/forms';
const RESULT = '/examples/contact-form/result';
const REFUSED = 'The server refused the message.';

const openForm = (page: Page) => openExample(page, PATH, 'contact-form', 'Contact form');
// Another example on this page also has a button with this name.
const send = (page: Page) =>
  page.locator('contact-form').getByRole('button', { name: 'Send' }).click();

async function fill(page: Page, message: string) {
  await page.getByLabel('Email').fill('luffy@example.com');
  await page.getByLabel('Message').fill(message);
}

test('the server accepts a message, and the page stays open', async ({ page }) => {
  const example = await openForm(page);
  await fill(page, 'Hello');
  const answer = page.waitForResponse(`**${RESULT}`);
  await send(page);
  expect((await answer).status()).toBe(200);
  await expect(example.getByRole('status')).toHaveText('Sent.');
  await expect(example.getByRole('button', { name: 'Send' })).toBeEnabled();
  await expect(page).toHaveURL(PATH);
});

test('the server refuses a message of only spaces', async ({ page, errors }) => {
  const example = await openForm(page);
  await fill(page, '   ');
  await send(page);
  await expect(example.getByRole('status')).toHaveText(REFUSED);
  await fill(page, 'Hello');
  await send(page);
  await expect(example.getByRole('status')).toHaveText('Sent.');
  // The browser reports the status 422.
  errors.length = 0;
});

test('the button waits for the answer, and a missing answer permits a new try', async ({
  page,
  errors,
}) => {
  const example = await openForm(page);
  let release = () => {};
  const isReleased = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(`**${RESULT}`, async (route) => {
    await isReleased;
    await route.abort();
  });
  await fill(page, 'Hello');
  await send(page);
  const button = example.getByRole('button', { name: 'Send' });
  await expect(button).toBeDisabled();
  release();
  await expect(example.getByRole('status')).toHaveText('There is no connection. Try again.');
  await expect(button).toBeEnabled();
  errors.length = 0;
});

test('the address of the answer opens the form', async ({ page }) => {
  await page.goto(RESULT);
  await expect(page).toHaveURL(`${PATH}#send-the-form`);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const [message, answer] of [
    ['Hello', 'The server got your message, and stored nothing.'],
    [' ', REFUSED],
  ] as const) {
    test(`the server answers “${message}” with a page`, async ({ page, errors }) => {
      await page.goto(PATH);
      await fill(page, message);
      await send(page);
      await expect(page.getByText(answer)).toBeVisible();
      await expect(page).toHaveURL(RESULT);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Answer to your message');
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await page.getByRole('link', { name: 'Back to the form' }).click();
      await expect(page).toHaveURL(`${PATH}#send-the-form`);
      errors.length = 0;
    });
  }
});

test('the page with the answer is correct in each size and theme', async ({ page }) => {
  await openForm(page);
  await fill(page, 'Hello');
  // This call sends the form without the script of the example.
  await page.evaluate(() => document.querySelector<HTMLFormElement>('contact-form form')?.submit());
  // The address changes before the browser has the full page.
  await expect(page.getByRole('link', { name: 'Back to the form' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    for (const viewport of [{ width: 320, height: 640 }, PHONE, DESKTOP]) {
      await page.setViewportSize(viewport);
      expect(await extraWidthOf(page)).toBe(0);
    }
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
  }
});
