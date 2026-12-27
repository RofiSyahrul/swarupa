import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import {
  DESKTOP,
  expect,
  extraWidthOf,
  open,
  PHONE,
  tabTo,
  test,
  waitForExample,
} from '../site.ts';

const PATH = '/demos/form';
const RESULT = `${PATH}/result`;
const FULL = 'This workshop is full. Select another one.';

const statusOf = (page: Page) => page.getByRole('main').getByRole('status');
const send = (page: Page) => page.getByRole('button', { name: 'Book' }).click();

async function openDemo(page: Page) {
  await open(page, PATH);
  await waitForExample(page, 'booking-form');
}

async function fill(page: Page, workshop: string, seats = '2') {
  await page.getByLabel('Name').fill('Ada');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Workshop').selectOption(workshop);
  await page.getByLabel('Seats, 1 to 4').fill(seats);
}

test('an error comes when a keyboard user leaves a field, and goes when the value is correct', async ({
  page,
  browserName,
}) => {
  await openDemo(page);
  const name = page.getByLabel('Name');
  const email = page.getByLabel('Email');
  await tabTo(page, name);
  await expect(name).not.toHaveAttribute('aria-invalid');
  await page.keyboard.press('Tab');
  await expect(email).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAccessibleDescription('Write your name.');
  await expect(email).not.toHaveAttribute('aria-invalid');

  await page.keyboard.type('ada');
  await page.keyboard.press('Shift+Tab');
  await expect(email).toHaveAccessibleDescription(/^Write an email address/);
  await page.keyboard.type('Ada');
  await expect(name).not.toHaveAttribute('aria-invalid');
  await expect(name).toHaveAccessibleDescription('');

  // The Enter key sends the form. The focus goes to the first incorrect field.
  await page.keyboard.press('Enter');
  await expect(email).toBeFocused();
  await expect(page.getByLabel('Workshop')).toHaveAccessibleDescription('Select a workshop.');
  await page.keyboard.press('End');
  await page.keyboard.type('@example.com');
  await expect(email).toHaveValue('ada@example.com');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Workshop')).toBeFocused();
  // On a Mac, a letter opens the menu of the system in WebKit.
  if (browserName === 'webkit') await page.getByLabel('Workshop').selectOption('bread');
  else await page.keyboard.type('Br');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(statusOf(page)).toHaveText(
    'Ada, your booking for “Bread baking” with 1 seat is correct.',
  );
  await expect(page).toHaveURL(PATH);
});

test('the server decides last, and its error goes to the field', async ({ page, errors }) => {
  await openDemo(page);
  await fill(page, 'basket');
  await send(page);
  const workshop = page.getByLabel('Workshop');
  await expect(workshop).toHaveAccessibleDescription(FULL);
  await expect(workshop).toBeFocused();
  await expect(statusOf(page)).toHaveText('');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await workshop.selectOption('bread');
  await expect(workshop).toHaveAccessibleDescription('');
  await send(page);
  await expect(statusOf(page)).toHaveText(/with 2 seats is correct/);
  // The answer was for the old values.
  await page.getByLabel('Seats, 1 to 4').fill('3');
  await expect(statusOf(page)).toHaveText('');
  // The browser reports the status 422.
  errors.length = 0;
});

test('the form says when the server does not answer', async ({ page, errors }) => {
  await openDemo(page);
  await page.route(`**${RESULT}`, (route) => route.abort());
  await fill(page, 'bread');
  await send(page);
  await expect(statusOf(page)).toHaveText('The server did not answer. Try again later.');
  await expect(page.getByRole('button', { name: 'Book' })).toBeVisible();
  errors.length = 0;
});

test('a change before the answer comes is not lost, and the form says so', async ({ page }) => {
  await openDemo(page);
  let release = () => {};
  const isReleased = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(`**${RESULT}`, async (route) => {
    await isReleased;
    await route.continue();
  });
  await fill(page, 'bread');
  await send(page);
  await expect(page.getByRole('button', { name: 'Sending …' })).toBeVisible();
  await page.getByLabel('Seats, 1 to 4').fill('3');
  release();
  await expect(statusOf(page)).toHaveText('You changed the form after you sent it. Send it again.');
  await expect(page.getByLabel('Seats, 1 to 4')).toHaveValue('3');
});

test('the browser code does not know that a workshop is full', async ({ page }) => {
  const files: Promise<string>[] = [];
  page.on('response', (response) => {
    if (['document', 'script'].includes(response.request().resourceType())) {
      files.push(response.text());
    }
  });
  await openDemo(page);
  const code = (await Promise.all(files)).join('\n');
  expect(code).toContain('Write your name.');
  expect(code).not.toContain('This workshop is full');
});

for (const workshop of ['bread', 'basket']) {
  test(`the page with the answer for “${workshop}” is correct in each size`, async ({
    page,
    errors,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDemo(page);
    await fill(page, workshop);
    // This call sends the form without the script of the demo.
    await page.evaluate(() =>
      document.querySelector<HTMLFormElement>('booking-form form')?.submit(),
    );
    await expect(page).toHaveURL(RESULT);
    // The address changes before the browser has the full page.
    await page.waitForLoadState('load');
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      for (const viewport of [{ width: 320, height: 640 }, PHONE, DESKTOP]) {
        await page.setViewportSize(viewport);
        expect(await extraWidthOf(page)).toBe(0);
      }
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id }) => id)).toEqual([]);
    }
    // The browser reports the status 422.
    if (workshop === 'basket') errors.length = 0;
  });
}

test('the address of the answer opens the form', async ({ page }) => {
  await page.goto(RESULT);
  await expect(page).toHaveURL(PATH);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the browser checks the fields, and the server confirms the booking', async ({ page }) => {
    await page.goto(PATH);
    await send(page);
    await expect(page).toHaveURL(PATH);
    await fill(page, 'bread');
    await send(page);
    await expect(page).toHaveURL(RESULT);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Answer to your booking');
    await expect(
      page.getByText('with 2 seats is correct. The server stored nothing'),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Back to the form' }).click();
    await expect(page).toHaveURL(PATH);
  });

  test('the server lists the errors that the browser does not find', async ({ page, errors }) => {
    await page.goto(PATH);
    await fill(page, 'basket');
    // This text has only a space, so the browser accepts it.
    await page.getByLabel('Name').fill(' ');
    await send(page);
    await expect(page.getByRole('main').getByRole('listitem')).toHaveText([
      'Write your name.',
      FULL,
    ]);
    await expect(page.getByRole('link', { name: 'start a new booking' })).toBeVisible();
    errors.length = 0;
  });
});
