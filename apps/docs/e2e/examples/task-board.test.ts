import type { Page } from '@playwright/test';
import { expect, open, tabTo, test, waitForExample } from '../site.ts';

const PATH = '/demos/tasks';

const listOf = (page: Page) => page.getByRole('list', { name: 'Tasks' });
const toggles = (page: Page) => listOf(page).getByRole('button', { name: /^Done: / });
const toggleOf = (page: Page, name: string) =>
  listOf(page).getByRole('button', { name: `Done: ${name}` });
const removeOf = (page: Page, name: string) =>
  listOf(page).getByRole('button', { name: `Remove ${name}` });
const viewOf = (page: Page, name: string) =>
  page.getByRole('group', { name: 'View' }).getByRole('button', { name });
const statusOf = (page: Page) => page.getByRole('main').getByRole('status');

async function openDemo(page: Page, query = '') {
  await open(page, PATH + query);
  await waitForExample(page, 'task-board');
}

test('a keyboard adds, completes, shows and removes tasks', async ({ page }) => {
  await openDemo(page);
  const field = page.getByLabel('New task');
  await expect(toggles(page)).toHaveText(['Water the plants', 'Repair the lamp', 'Buy bread']);
  await expect(statusOf(page)).toHaveText('Open tasks: 2 of 3.');

  await tabTo(page, field);
  await page.keyboard.type('Call Luffy');
  await page.keyboard.press('Enter');
  await expect(toggles(page).last()).toHaveText('Call Luffy');
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();

  await tabTo(page, toggleOf(page, 'Call Luffy'));
  await page.keyboard.press('Space');
  await expect(toggleOf(page, 'Call Luffy')).toHaveAttribute('aria-pressed', 'true');
  await expect(toggleOf(page, 'Call Luffy')).toBeFocused();
  await expect(statusOf(page)).toHaveText('Open tasks: 2 of 4.');

  await tabTo(page, viewOf(page, 'Open'), 'Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(viewOf(page, 'Open')).toHaveAttribute('aria-pressed', 'true');
  await expect(toggles(page)).toHaveText(['Water the plants', 'Buy bread']);

  // A row that goes away gives the focus to its neighbor, and the last one to the field.
  await tabTo(page, toggleOf(page, 'Water the plants'));
  await page.keyboard.press('Space');
  await expect(toggleOf(page, 'Buy bread')).toBeFocused();
  await tabTo(page, removeOf(page, 'Buy bread'));
  await page.keyboard.press('Enter');
  await expect(toggles(page)).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(page.getByText('This view has no tasks.')).toBeVisible();
  await expect(page).toHaveURL(
    `${PATH}?done=Water+the+plants&done=Repair+the+lamp&done=Call+Luffy&show=open`,
  );
});

test('a reload keeps the tasks, and the server renders the same list', async ({
  page,
  browser,
}) => {
  await openDemo(page, '?task=A+%26+B&done=C');
  await toggleOf(page, 'A & B').click();
  await page.getByLabel('New task').fill('<b>D</b>');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page).toHaveURL(/%3Cb%3ED/);

  const withoutScript = await browser.newContext({ javaScriptEnabled: false });
  const serverPage = await withoutScript.newPage();
  await serverPage.goto(page.url());
  await page.reload();
  for (const view of [page, serverPage]) {
    await expect(toggles(view)).toHaveText(['A & B', 'C', '<b>D</b>']);
    await expect(toggleOf(view, 'A & B')).toHaveAttribute('aria-pressed', 'true');
    await expect(statusOf(view)).toHaveText('Open tasks: 1 of 3.');
  }
  await withoutScript.close();
});

test('a task that comes directly before a reload is not lost', async ({ page }) => {
  await openDemo(page);
  await page.getByLabel('New task').fill('Call Luffy');
  const isReloaded = page.waitForEvent('load');
  await page.evaluate(() => {
    document.querySelector<HTMLFormElement>('task-board form')?.requestSubmit();
    queueMicrotask(() => location.reload());
  });
  await isReloaded;
  await expect(toggles(page).last()).toHaveText('Call Luffy');
});

test('the Enter key can fill the list', async ({ page }) => {
  // In WebKit, a page stopped here when the new rows added controls to the form.
  await openDemo(page);
  await page.getByLabel('New task').focus();
  for (let count = 4; count <= 20; count++) {
    await page.keyboard.type(`T${count}`);
    await page.keyboard.press('Enter');
    await expect(toggles(page)).toHaveCount(count);
  }
});

test('a full list accepts no task, and an empty one stays empty', async ({ page }) => {
  const query = Array.from({ length: 20 }, (_, index) => `task=T${index}`).join('&');
  await openDemo(page, `?${query}`);
  await expect(statusOf(page)).toHaveText('The list is full. Remove a task to add a new one.');
  await page.getByLabel('New task').fill('One more');
  await page.keyboard.press('Enter');
  await expect(toggles(page)).toHaveCount(20);
  // The user can use the text after the removal of a task.
  await expect(page.getByLabel('New task')).toHaveValue('One more');

  await openDemo(page, '?task=A');
  await removeOf(page, 'A').click();
  await expect(page).toHaveURL(`${PATH}?show=all`);
  await page.reload();
  await expect(page.getByText('This view has no tasks.')).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('each button loads the page with the new list', async ({ page }) => {
    await page.goto(PATH);
    const field = page.getByLabel('New task');
    await field.fill('Call Luffy');
    await field.press('Enter');
    await expect(toggles(page)).toHaveText([
      'Water the plants',
      'Repair the lamp',
      'Buy bread',
      'Call Luffy',
    ]);
    await page.reload();
    await expect(toggles(page)).toHaveCount(4);

    await toggleOf(page, 'Water the plants').click();
    await expect(toggleOf(page, 'Water the plants')).toHaveAttribute('aria-pressed', 'true');
    await viewOf(page, 'Open').click();
    await expect(toggles(page)).toHaveText(['Buy bread', 'Call Luffy']);
    await removeOf(page, 'Buy bread').click();
    await expect(toggles(page)).toHaveText(['Call Luffy']);
    await viewOf(page, 'All').click();
    await expect(toggles(page)).toHaveText(['Water the plants', 'Repair the lamp', 'Call Luffy']);
    await expect(statusOf(page)).toHaveText('Open tasks: 1 of 3.');
  });
});
